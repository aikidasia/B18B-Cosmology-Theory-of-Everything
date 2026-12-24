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
  var CosmosAudio = class {
    manager;
    bgmLoaded = false;
    bgmStarted = false;
    lastTickTime = 0;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.55,
        muteStorageKey: "cosmic_ladder_muted_v1",
        defaultSfxMinGapMs: 30
      });
    }
    async preload() {
      try {
        const res = await this.manager.load({
          bgm: "assets/audio/cosmos_bgm.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted && this.bgmLoaded) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted && this.bgmLoaded) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
      return muted;
    }
    getSynthNodes() {
      if (this.manager.isMuted()) return null;
      this.manager.unlock();
      const ctx = this.manager.context;
      const out = this.manager.sfxGain;
      if (!ctx || !out) return null;
      return { ctx, out };
    }
    playSliderTick(normalizedPos) {
      const now = performance.now();
      if (now - this.lastTickTime < 45) return;
      this.lastTickTime = now;
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const freq = 260 + normalizedPos * 520;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, t + 0.035);
      gain.gain.setValueAtTime(1e-4, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 6e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, t + 0.045);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.05);
    }
    playRungSelect(rungIndex) {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const t = ctx.currentTime;
      const scale = [261.63, 293.66, 329.63, 392, 440, 523.25];
      const freq = scale[Math.max(0, Math.min(scale.length - 1, rungIndex - 1))];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.02, t + 0.09);
      gain.gain.setValueAtTime(1e-4, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(1e-4, t + 0.14);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.16);
    }
    playCalibrateSuccess(isAnchor) {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const t = ctx.currentTime;
      const chord = isAnchor ? [392, 493.88, 587.33, 783.99] : [329.63, 440, 523.25];
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === chord.length - 1 ? "sine" : "triangle";
        const start = t + i * 0.055;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(1e-4, start);
        gain.gain.linearRampToValueAtTime(0.2, start + 0.018);
        gain.gain.exponentialRampToValueAtTime(1e-4, start + (isAnchor ? 0.52 : 0.36));
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + (isAnchor ? 0.56 : 0.4));
      });
    }
    playErrorCascade() {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const t = ctx.currentTime;
      [220, 155.56].forEach((startFreq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        const start = t + idx * 0.09;
        osc.frequency.setValueAtTime(startFreq, start);
        osc.frequency.exponentialRampToValueAtTime(startFreq * 0.62, start + 0.36);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(900, start);
        filter.frequency.exponentialRampToValueAtTime(240, start + 0.36);
        gain.gain.setValueAtTime(1e-4, start);
        gain.gain.linearRampToValueAtTime(0.2, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-4, start + 0.42);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    }
    playWizardChime() {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const t = ctx.currentTime;
      [523.25, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const start = t + i * 0.07;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(1e-4, start);
        gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-4, start + 0.28);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    }
    playVictoryFanfare() {
      const nodes = this.getSynthNodes();
      if (!nodes) return;
      const { ctx, out } = nodes;
      const t = ctx.currentTime;
      const notes = [261.63, 329.63, 392, 523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const start = t + i * 0.08;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(1e-4, start);
        gain.gain.linearRampToValueAtTime(0.22, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-4, start + 0.7);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.75);
      });
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/data.ts
  var MIN_LOG_LY = -6;
  var MAX_LOG_LY = 10.5;
  var RUNGS = [
    {
      id: 1,
      shortName: "Radar",
      name: "1. Radar Ranging",
      subtitle: "Solar System Planets & Asteroids",
      color: "#38bdf8",
      glowColor: "rgba(56, 189, 248, 0.45)",
      minLogLy: -6,
      maxLogLy: -3.2,
      scaleLabel: "0.1 \u2013 40 AU",
      realWorldTool: "Deep Space Network Radio Dishes",
      quickRule: "Bounce radio waves off nearby worlds and time the echo.",
      wizardSummary: "To start the Cosmic Distance Ladder, astronomers beam radio signals at planets like Venus or Mars and measure how long the echo takes to return. Because radio waves travel at the speed of light, timing the round trip gives an exact distance\u2014locking in the size of Earth\u2019s orbit (1 AU)!",
      interlockNote: "Foundation Rung: Measuring 1 AU (Earth-to-Sun distance) gives us the baseline ruler needed for Rung 2 (Stellar Parallax).",
      vocabTerm: "Astronomical Unit (AU)",
      vocabDefinition: "The average distance from Earth to the Sun\u2014about 93 million miles (150 million km). Light takes 8.3 minutes to travel 1 AU.",
      iconPath: "assets/sprites/icon_planet.png"
    },
    {
      id: 2,
      shortName: "Parallax",
      name: "2. Stellar Parallax",
      subtitle: "Nearby Stars in Our Galaxy",
      color: "#34d399",
      glowColor: "rgba(52, 211, 153, 0.45)",
      minLogLy: -0.2,
      maxLogLy: 3.4,
      scaleLabel: "1 \u2013 2,500 ly",
      realWorldTool: "Gaia Space Observatory",
      quickRule: "Watch a nearby star appear to shift as Earth orbits the Sun.",
      wizardSummary: "Hold your thumb out and blink one eye, then the other\u2014your thumb seems to jump against the background! Astronomers do the same thing using Earth\u2019s orbit: they photograph a star in January and again in July. The tiny apparent shift tells us its distance using basic triangle geometry.",
      interlockNote: "Calibrated by Rung 1: Parallax triangles require knowing the exact width of Earth\u2019s orbit from Radar Ranging.",
      vocabTerm: "Parallax & Light-Year",
      vocabDefinition: "Parallax is the apparent shift of a nearby object when viewed from two positions. A light-year (ly) is how far light travels in one year (~6 trillion miles).",
      iconPath: "assets/sprites/icon_star.png"
    },
    {
      id: 3,
      shortName: "Clusters",
      name: "3. Main-Sequence Fitting",
      subtitle: "Open Star Clusters",
      color: "#a3e635",
      glowColor: "rgba(163, 230, 53, 0.45)",
      minLogLy: 1.9,
      maxLogLy: 4.8,
      scaleLabel: "80 \u2013 60,000 ly",
      realWorldTool: "Optical Survey Telescopes & H-R Diagrams",
      quickRule: "Match a star cluster\u2019s color-brightness curve to a nearby anchor cluster.",
      wizardSummary: "Most stars follow a predictable pattern: bluer stars are naturally much brighter than redder stars. When astronomers plot a whole cluster of stars born together, they can compare its brightness curve to a nearby cluster (like the Hyades) whose distance is already known from Parallax!",
      interlockNote: "Calibrated by Rung 2: Nearby clusters like the Hyades sit inside Gaia\u2019s parallax reach, locking in the true brightness of star colors.",
      vocabTerm: "Main Sequence (H-R Diagram)",
      vocabDefinition: "A star chart comparing star color (temperature) against true brightness. Most adult stars line up neatly along a diagonal band called the Main Sequence.",
      iconPath: "assets/sprites/icon_cluster.png"
    },
    {
      id: 4,
      shortName: "Cepheids",
      name: "4. Cepheid Variables",
      subtitle: "Nearby Galaxies",
      color: "#fbbf24",
      glowColor: "rgba(251, 191, 36, 0.45)",
      minLogLy: 2.7,
      maxLogLy: 8.1,
      scaleLabel: "500 \u2013 120M ly",
      realWorldTool: "Hubble Space Telescope",
      quickRule: "Time a giant star\u2019s steady brightness pulse to find its true wattage.",
      wizardSummary: "Cepheid variables are giant yellow stars that rhythmically swell and pulse in brightness over days or weeks. Astronomer Henrietta Swan Leavitt discovered that slower-pulsing Cepheids are always intrinsically brighter! Comparing their true brightness to how dim they look reveals the distance to whole galaxies.",
      interlockNote: "Calibrated by Rungs 2 & 3: Nearby Cepheids inside our Milky Way (like Delta Cephei) are measured by Parallax and Star Clusters to calibrate the pulse-to-brightness law.",
      vocabTerm: "Standard Candle",
      vocabDefinition: "Any cosmic object whose true brightness we know. Just like a 100-watt bulb looks dimmer when farther away, comparing true vs. apparent brightness gives distance!",
      iconPath: "assets/sprites/icon_cepheid.png"
    },
    {
      id: 5,
      shortName: "Type Ia SN",
      name: "5. Type Ia Supernovae",
      subtitle: "Distant Galaxy Clusters",
      color: "#fb7185",
      glowColor: "rgba(251, 113, 133, 0.45)",
      minLogLy: 7,
      maxLogLy: 9.7,
      scaleLabel: "10M \u2013 5B ly",
      realWorldTool: "Wide-Field Sky Survey Telescopes",
      quickRule: "Measure exploding white dwarfs that blaze at a standard peak brightness.",
      wizardSummary: "Even Cepheid stars become too faint beyond about 100 million light-years. Luckily, Type Ia supernovae\u2014exploding white dwarf stars that hit a critical mass\u2014outshine entire galaxies and always peak at nearly the same true brightness, acting as ultra-bright standard candles across billions of light-years!",
      interlockNote: "Calibrated by Rung 4: We find nearby galaxies that contain BOTH Cepheid variables and a Type Ia supernova, locking in the supernova\u2019s exact peak brightness.",
      vocabTerm: "Type Ia Supernova",
      vocabDefinition: "A runaway thermonuclear explosion of a dense white dwarf star in a binary pair. Because it explodes at a consistent mass limit, its peak brightness is remarkably uniform.",
      iconPath: "assets/sprites/icon_supernova.png"
    },
    {
      id: 6,
      shortName: "Redshift",
      name: "6. Cosmological Redshift",
      subtitle: "Deep Expanding Universe",
      color: "#c084fc",
      glowColor: "rgba(192, 132, 252, 0.45)",
      minLogLy: 8.2,
      maxLogLy: 10.5,
      scaleLabel: "150M \u2013 14B+ ly",
      realWorldTool: "James Webb Space Telescope (JWST) & Spectrographs",
      quickRule: "Measure how much expanding space has stretched a galaxy\u2019s light toward red.",
      wizardSummary: "The universe itself is expanding! As light travels for billions of years from the farthest galaxies and quasars, stretching space elongates the light waves toward the red end of the spectrum. Using Hubble-Lema\xEEtre\u2019s expansion rate calibrated by supernovae, redshift maps the edge of the observable universe!",
      interlockNote: "Calibrated by Rung 5: Galaxy clusters like Coma have both Type Ia supernovae and clear redshift, pinning down the universe\u2019s expansion rate (the Hubble Constant).",
      vocabTerm: "Cosmological Redshift (z)",
      vocabDefinition: "The stretching of light to longer, redder wavelengths caused by the expansion of space while the light travels to our telescopes.",
      iconPath: "assets/sprites/icon_quasar.png"
    }
  ];
  var TARGETS = [
    {
      id: "venus",
      name: "Planet Venus",
      categoryLabel: "Inner Solar System Planet",
      iconKey: "icon_planet",
      validRung: 1,
      trueLogLy: -5.35,
      // ~0.28 AU = 4.4e-6 ly
      sliderToleranceLog: 1.4,
      distanceText: "0.28 AU (2.3 light-minutes)",
      description: "Our closest planetary neighbor, wrapped in thick reflective clouds. We need its exact distance to lock in the scale of Earth\u2019s orbit!",
      clues: [
        "Strong radio pulses bounce cleanly off its surface in under 5 minutes.",
        "Orbits inside our own Solar System (well under 1 AU away)."
      ],
      successInsight: "Radar echo locked! Timing the 4.6-minute radio round trip pins down 1 AU\u2014the foundation ruler for the entire Cosmic Distance Ladder.",
      tooCloseHint: "Check the scale\u2014Venus is right in the Solar System radar zone!",
      tooFarHint: "Way too far! Venus is right next door in our Solar System, reachable by radio echoes in minutes.",
      isAnchor: false,
      workflowNote: "Real Workflow: Goldstone & Arecibo radio dishes bounced radar off Venus in 1961 to measure the Astronomical Unit."
    },
    {
      id: "eros",
      name: "Asteroid 433 Eros",
      categoryLabel: "Near-Earth Asteroid",
      iconKey: "icon_planet",
      validRung: 1,
      trueLogLy: -5.6,
      // ~0.15 AU
      sliderToleranceLog: 1.5,
      distanceText: "0.15 AU (1.2 light-minutes)",
      description: "A peanut-shaped rocky asteroid swinging past Earth\u2019s orbit. Tracking its exact path verifies our Solar System radar ruler.",
      clues: [
        "Direct radio echo returns in just 2.5 minutes.",
        "Nearby Solar System body\u2014no starlight brightness tricks needed."
      ],
      successInsight: "Radar confirmed! Our Solar System baseline (1 AU) is now calibrated with razor-sharp precision, ready to launch into interstellar space.",
      tooCloseHint: "Slide slightly inside the Solar System Radar band.",
      tooFarHint: "Too distant! Eros is a nearby asteroid inside the Solar System, easily pinged by radio waves.",
      isAnchor: false,
      workflowNote: "Real Workflow: Planetary radar measures asteroid distances to within a few meters for planetary defense and orbital metrology."
    },
    {
      id: "proxima",
      name: "Proxima Centauri",
      categoryLabel: "Closest Star Beyond the Sun",
      iconKey: "icon_star",
      validRung: 2,
      trueLogLy: 0.63,
      // 4.24 ly
      sliderToleranceLog: 1.2,
      distanceText: "4.24 light-years",
      description: "A small red dwarf star\u2014our Sun\u2019s nearest stellar neighbor. Too far for radar echoes (an echo would take 8.5 years!), so we need geometry.",
      clues: [
        "Appears to wiggle slightly against distant background stars every 6 months.",
        "Located just a few light-years away in our local Milky Way neighborhood."
      ],
      successInsight: "Parallax triangle solved! Using Earth\u2019s 2-AU orbit as a baseline, Proxima\u2019s tiny 0.77-arcsecond shift reveals its exact 4.24 light-year distance.",
      tooCloseHint: "Radar can\u2019t reach stars\u2014the radio signal would fade to nothing over 8+ years! Slide up to Stellar Parallax.",
      tooFarHint: "Too far out! Proxima Centauri is the very closest star to Earth, right in the nearby Parallax band.",
      isAnchor: false,
      workflowNote: "Real Workflow: ESA\u2019s Gaia spacecraft measures stellar parallax angles smaller than the width of a human hair seen from 1,000 km away."
    },
    {
      id: "hyades",
      name: "Hyades Star Cluster",
      categoryLabel: "ANCHOR BRIDGE \u2022 Nearby Open Cluster",
      iconKey: "icon_cluster",
      validRung: 3,
      bridgeRung: 2,
      trueLogLy: 2.18,
      // 153 ly
      sliderToleranceLog: 1.15,
      distanceText: "153 light-years",
      description: "A V-shaped cluster of hundreds of sibling stars in Taurus. It is close enough for Gaia parallax AND rich enough to calibrate Star Cluster fitting!",
      clues: [
        "OVERLAPPING ANCHOR: Close enough for Stellar Parallax AND has a full star color-brightness curve.",
        "Bridges Rung 2 (Parallax) into Rung 3 (Main-Sequence Fitting) at ~150 ly."
      ],
      successInsight: "Anchor Bridge locked! Because Gaia measures the Hyades directly via parallax, its H-R color-brightness curve becomes our master template for farther clusters!",
      tooCloseHint: "The Hyades is farther than individual nearby stars\u2014slide to the ~150 ly overlap between Parallax and Star Clusters.",
      tooFarHint: "Too far! The Hyades is the closest open star cluster to Earth, right around 153 light-years.",
      isAnchor: true,
      workflowNote: "Real Workflow: Astronomers calibrate the Main-Sequence ruler directly against Gaia\u2019s parallax distances to the Hyades cluster."
    },
    {
      id: "pleiades",
      name: "Pleiades (Seven Sisters)",
      categoryLabel: "Open Star Cluster",
      iconKey: "icon_cluster",
      validRung: 3,
      trueLogLy: 2.65,
      // 444 ly
      sliderToleranceLog: 1.25,
      distanceText: "444 light-years",
      description: "A dazzling blue cluster of young stars wrapped in delicate dust clouds. Match its star brightness curve against our calibrated Hyades template!",
      clues: [
        "Hundreds of sibling stars born together form a crisp Main-Sequence line.",
        "Sits hundreds of light-years away in the Milky Way."
      ],
      successInsight: "Cluster fitted! Comparing the Pleiades\u2019 Main Sequence to the Hyades confirms it sits 444 light-years away\u2014matching Gaia\u2019s independent check!",
      tooCloseHint: "Too close! Slide out to hundreds of light-years in the Star Clusters band.",
      tooFarHint: "Too far! The Pleiades lives inside our own Milky Way, not in another galaxy.",
      isAnchor: false,
      workflowNote: "Real Workflow: Main-Sequence Fitting lets astronomers map star clusters thousands of light-years deep across the Milky Way."
    },
    {
      id: "delta_cephei",
      name: "Delta Cephei",
      categoryLabel: "ANCHOR BRIDGE \u2022 Galactic Cepheid",
      iconKey: "icon_cepheid",
      validRung: 4,
      bridgeRung: 2,
      trueLogLy: 2.95,
      // 887 ly
      sliderToleranceLog: 1.3,
      distanceText: "887 light-years",
      description: "The famous prototype Cepheid variable star! It swells and pulses every 5.37 days\u2014and it is close enough in our galaxy for direct parallax calibration.",
      clues: [
        "OVERLAPPING ANCHOR: Pulses steadily every 5.37 days AND has a known Gaia parallax distance!",
        "Calibrates the Cepheid Period-Luminosity Law at ~900 light-years."
      ],
      successInsight: "Golden Anchor locked! Measuring Delta Cephei directly calibrates Leavitt\u2019s Law\u2014turning pulsing Cepheid stars into cosmic lighthouses across millions of light-years!",
      tooCloseHint: "Delta Cephei is nearly 900 light-years away\u2014slide into the overlap where Parallax/Clusters meet Cepheids.",
      tooFarHint: "Whoa, not another galaxy yet! Delta Cephei is a nearby anchor star right inside our Milky Way (~887 ly).",
      isAnchor: true,
      workflowNote: "Real Workflow: Hubble & Gaia parallax measurements of nearby Milky Way Cepheids anchor the entire extragalactic distance scale."
    },
    {
      id: "andromeda",
      name: "Andromeda Galaxy (M31)",
      categoryLabel: "Nearest Major Spiral Galaxy",
      iconKey: "icon_cepheid",
      validRung: 4,
      trueLogLy: 6.4,
      // 2.5 million ly
      sliderToleranceLog: 1.35,
      distanceText: "2.5 million light-years",
      description: "A majestic spiral galaxy of one trillion stars. Way too far for parallax or open clusters\u2014but we can spot individual pulsing Cepheid stars inside its arms!",
      clues: [
        "Telescopes detect pulsing Cepheid variable stars glowing in its spiral arms.",
        "Located millions of light-years beyond the Milky Way."
      ],
      successInsight: "Andromeda mapped! Edwin Hubble spotted a Cepheid variable here in 1923, proving Andromeda is a separate galaxy 2.5 million light-years away!",
      tooCloseHint: "Parallax and star clusters can\u2019t reach another galaxy! Slide up into the millions-of-light-years Cepheid band.",
      tooFarHint: "Too far! Andromeda is our next-door neighbor galaxy\u2014we don\u2019t need supernovae or deep redshift to measure it.",
      isAnchor: false,
      workflowNote: "Real Workflow: Using Cepheid variables in Andromeda forever expanded humanity\u2019s map beyond the Milky Way."
    },
    {
      id: "ngc4258",
      name: "Galaxy NGC 4258 & Hosts",
      categoryLabel: "ANCHOR BRIDGE \u2022 Cepheid + Supernova Host",
      iconKey: "icon_supernova",
      validRung: 5,
      bridgeRung: 4,
      trueLogLy: 7.38,
      // 24 million ly
      sliderToleranceLog: 1.2,
      distanceText: "24 million light-years",
      description: 'A crucial "anchor galaxy" neighborhood where telescopes can measure BOTH pulsing Cepheid variables AND calibrate Type Ia Supernova explosions!',
      clues: [
        "OVERLAPPING ANCHOR: Bridges Rung 4 (Cepheids) to Rung 5 (Type Ia Supernovae)!",
        "Sits tens of millions of light-years away\u2014close enough for Hubble to spot Cepheids."
      ],
      successInsight: "Anchor Bridge locked! Knowing the exact distance to supernova-hosting galaxies via Cepheids calibrates the true peak brightness of every Type Ia supernova!",
      tooCloseHint: "Slide farther out\u2014this anchor galaxy sits ~24 million light-years away where Cepheids and Supernovae overlap.",
      tooFarHint: "Too distant! Beyond ~100 million light-years, Cepheids become too faint for Hubble to calibrate supernovae.",
      isAnchor: true,
      workflowNote: "Real Workflow: The SH0ES team uses Hubble & JWST to observe Cepheids in ~40 galaxies that also hosted Type Ia supernovae."
    },
    {
      id: "virgo",
      name: "Virgo Cluster (SN 1994D)",
      categoryLabel: "Distant Galaxy Cluster",
      iconKey: "icon_supernova",
      validRung: 5,
      trueLogLy: 7.73,
      // 54 million ly
      sliderToleranceLog: 1.3,
      distanceText: "54 million light-years",
      description: "A massive city of over 1,300 galaxies! A brilliant white dwarf just detonated as Supernova 1994D on the edge of galaxy NGC 4526.",
      clues: [
        "A white dwarf exploded at a standard peak brightness outshining billions of stars.",
        "Tens of millions of light-years away in a rich galaxy cluster."
      ],
      successInsight: "Supernova calibrated! Comparing SN 1994D\u2019s peak brightness to our anchored standard candle confirms the Virgo Cluster lies 54 million light-years away.",
      tooCloseHint: "Too close! The Virgo Cluster is tens of millions of light-years out\u2014use the Type Ia Supernovae rung.",
      tooFarHint: "A bit too far! Virgo is relatively nearby on cosmic scales (~54 million ly), well inside the Supernova band.",
      isAnchor: false,
      workflowNote: "Real Workflow: Wide-field robotic telescopes scan the night sky every few nights to catch Type Ia supernovae right at peak brightness."
    },
    {
      id: "coma",
      name: "Coma Galaxy Cluster",
      categoryLabel: "ANCHOR BRIDGE \u2022 Supernova + Redshift Anchor",
      iconKey: "icon_quasar",
      validRung: 6,
      bridgeRung: 5,
      trueLogLy: 8.51,
      // 320 million ly
      sliderToleranceLog: 1.25,
      distanceText: "320 million light-years",
      description: "A giant distant cluster of over 1,000 galaxies moving steadily with the expanding universe. It hosts Type Ia supernovae AND shows crisp cosmological redshift!",
      clues: [
        "OVERLAPPING ANCHOR: Bridges Rung 5 (Type Ia Supernovae) into Rung 6 (Cosmological Redshift)!",
        "Hundreds of millions of light-years away\u2014far enough that cosmic expansion dominates."
      ],
      successInsight: "Final Anchor Bridge locked! Comparing Coma\u2019s supernova distance to its stretched red light pins down the universe\u2019s expansion rate (Hubble Constant)!",
      tooCloseHint: "Coma is hundreds of millions of light-years away\u2014slide into the overlap between Type Ia Supernovae and Redshift.",
      tooFarHint: "Too far out! Coma sits at ~320 million light-years\u2014close enough to still bridge Supernovae with Redshift.",
      isAnchor: true,
      workflowNote: "Real Workflow: Measuring both supernovae and spectral redshift in clusters like Coma calibrates the Hubble-Lema\xEEtre Law."
    },
    {
      id: "quasar_3c273",
      name: "Quasar 3C 273",
      categoryLabel: "Supermassive Active Galaxy Core",
      iconKey: "icon_quasar",
      validRung: 6,
      trueLogLy: 9.38,
      // 2.4 billion ly
      sliderToleranceLog: 1.2,
      distanceText: "2.4 billion light-years",
      description: "One of the brightest beacons in the cosmos\u2014a supermassive black hole devouring gas. Its hydrogen light lines are stretched noticeably toward red (z = 0.158)!",
      clues: [
        "Spectrograph reveals its light waves are stretched toward the red end of the spectrum.",
        "Billions of light-years away in the deep expanding universe."
      ],
      successInsight: "Redshift decoded! Stretching its spectrum back to rest reveals Quasar 3C 273 shines from 2.4 billion light-years away!",
      tooCloseHint: "Way too close! Billions of light-years out, only Cosmological Redshift can reliably map the deep universe.",
      tooFarHint: "Slide slightly into the Cosmological Redshift band (around 2.4 billion light-years).",
      isAnchor: false,
      workflowNote: "Real Workflow: Astronomer Maarten Schmidt decoded 3C 273\u2019s redshifted hydrogen lines in 1963, unlocking the distant universe."
    },
    {
      id: "gn_z11",
      name: "Early Galaxy GN-z11",
      categoryLabel: "Primordial Universe Galaxy",
      iconKey: "icon_quasar",
      validRung: 6,
      trueLogLy: 10.13,
      // 13.4 billion ly light-travel distance
      sliderToleranceLog: 1.1,
      distanceText: "13.4 billion light-years (light-travel)",
      description: "One of the earliest, most distant galaxies ever confirmed by the James Webb Space Telescope! Its ultraviolet light has been stretched all the way into infrared (z = 10.6).",
      clues: [
        "Extreme cosmological redshift (z = 10.6): light stretched over 11\xD7 longer by expanding space!",
        "At the very top of the Cosmic Distance Ladder\u2014over 13 billion light-years back in time."
      ],
      successInsight: "ALL 6 RUNGS CALIBRATED! From a 4-minute radio echo off Venus to a 13.4-billion-year-old galaxy seen by JWST\u2014you have mapped the observable universe!",
      tooCloseHint: "GN-z11 sits at the extreme top of the ladder (over 13 billion light-years)\u2014slide all the way into Deep Redshift!",
      tooFarHint: "Place GN-z11 right near the top of the Cosmological Redshift band!",
      isAnchor: false,
      workflowNote: "Real Workflow: JWST\u2019s NIRSpec spectrograph measures extreme infrared redshifts to study the very first galaxies after the Big Bang."
    }
  ];
  var TUTORIAL_STEPS = [
    {
      badge: "STEP 1 OF 3 \u2022 THE MISSION",
      title: "Why Build a Distance Ladder?",
      body: "You can\u2019t stretch a tape measure to Andromeda! Instead, astronomers interlock 6 measurement rungs\u2014from bouncing radar off Venus to measuring stretched red light from early galaxies. Each rung calibrates the next.",
      highlight: "ladder"
    },
    {
      badge: "STEP 2 OF 3 \u2022 NUMBER-LINE SLIDER",
      title: "Read Clues & Slide to Calibrate",
      body: "Each cosmic target comes with real observatory clues. Drag the Cosmic Distance Slider at the bottom to place the target at the right distance scale and valid rung, then tap LOCK CALIBRATION.",
      highlight: "slider"
    },
    {
      badge: "STEP 3 OF 3 \u2022 ANCHOR BRIDGES",
      title: "Stop Error Cascades!",
      body: "Special ANCHOR targets sit where two rungs overlap\u2014like a star cluster measurable by both Parallax and Color-Brightness. Calibrate them carefully so tiny measurement errors don\u2019t ripple upward across billions of light-years!",
      highlight: "anchor"
    }
  ];
  var GLOSSARY_TERMS = [
    {
      term: "Astronomical Unit (AU)",
      rungId: 1,
      plainDefinition: "The average distance between Earth and the Sun (~93 million miles / 150 million km).",
      example: "Venus passes as close as 0.28 AU from Earth\u2014close enough for radio echoes!"
    },
    {
      term: "Light-Year (ly)",
      rungId: 2,
      plainDefinition: "A unit of distance (not time!): how far a beam of light travels in one Earth year (~6 trillion miles).",
      example: "Proxima Centauri is 4.24 light-years away, so we see it as it looked 4.24 years ago."
    },
    {
      term: "Stellar Parallax",
      rungId: 2,
      plainDefinition: "The tiny apparent shift of a nearby star against distant background stars as Earth orbits the Sun.",
      example: "The Gaia space telescope measures parallax for over a billion Milky Way stars."
    },
    {
      term: "Main-Sequence Fitting",
      rungId: 3,
      plainDefinition: "Matching a star cluster\u2019s color-vs-brightness pattern to a nearby cluster whose distance we already know.",
      example: "The Hyades cluster calibrates the Pleiades and other open clusters across our galaxy."
    },
    {
      term: "Standard Candle",
      rungId: 4,
      plainDefinition: "Any cosmic object whose true brightness is known\u2014letting us calculate distance from how dim it looks.",
      example: "Both Cepheid variable stars and Type Ia supernovae act as cosmic standard candles."
    },
    {
      term: "Cepheid Variable",
      rungId: 4,
      plainDefinition: "A giant star that pulses brighter and dimmer like clockwork. Slower pulse = brighter true star!",
      example: "Cepheids inside Andromeda proved it is a separate galaxy 2.5 million light-years away."
    },
    {
      term: "Type Ia Supernova",
      rungId: 5,
      plainDefinition: "A white dwarf star explosion that reaches nearly the exact same ultra-bright peak every time.",
      example: "Bright enough to outshine an entire galaxy billions of light-years away."
    },
    {
      term: "Cosmological Redshift",
      rungId: 6,
      plainDefinition: "The stretching of light waves toward red as the space between galaxies expands over billions of years.",
      example: "JWST uses infrared redshift to measure early galaxies over 13 billion light-years away."
    },
    {
      term: "Error Cascade",
      plainDefinition: "When a small measurement error on a lower rung multiplies upward through every rung calibrated on top of it.",
      example: "If 1 AU were off by 10%, every star and galaxy on the entire ladder would be off by 10% too!"
    }
  ];
  function getRungById(id) {
    return RUNGS.find((r) => r.id === id) || RUNGS[0];
  }
  function formatLogLy(logLy) {
    const ly = Math.pow(10, logLy);
    if (logLy < -2.3) {
      const au = ly * 63241.1;
      if (au < 0.1) return `${au.toFixed(2)} AU`;
      if (au < 10) return `${au.toFixed(1)} AU`;
      return `${Math.round(au)} AU`;
    }
    if (logLy < 3) {
      if (ly < 10) return `${ly.toFixed(1)} ly`;
      return `${Math.round(ly).toLocaleString()} ly`;
    }
    if (logLy < 6) {
      const kly = ly / 1e3;
      return `${kly < 10 ? kly.toFixed(1) : Math.round(kly)}k ly`;
    }
    if (logLy < 9) {
      const mly = ly / 1e6;
      return `${mly < 10 ? mly.toFixed(1) : Math.round(mly)}M ly`;
    }
    const bly = ly / 1e9;
    return `${bly < 10 ? bly.toFixed(1) : bly.toFixed(1)}B ly`;
  }
  function inferRungFromLogLy(logLy) {
    if (logLy < -1.5) return 1;
    if (logLy < 2.05) return 2;
    if (logLy < 3.4) return 3;
    if (logLy < 7.2) return 4;
    if (logLy < 8.45) return 5;
    return 6;
  }
  function isLogWithinRung(logLy, rungId) {
    const r = getRungById(rungId);
    return logLy >= r.minLogLy - 0.35 && logLy <= r.maxLogLy + 0.35;
  }

  // src/renderer.ts
  var LadderRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    stars = [];
    bgImage = null;
    sprites = {};
    rungPoints = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
      this.initStars();
      this.resize();
    }
    initStars() {
      this.stars = [];
      for (let i = 0; i < 110; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.7 + Math.random() * 1.7,
          phase: Math.random() * Math.PI * 2,
          speed: 0.8 + Math.random() * 2.2,
          alpha: 0.25 + Math.random() * 0.65
        });
      }
    }
    async loadAssets() {
      const loadImg = (src) => new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
      const [bg, planet, star, cluster, cepheid, supernova, quasar] = await Promise.all([
        loadImg("assets/backgrounds/cosmos_bg.png"),
        loadImg("assets/sprites/icon_planet.png"),
        loadImg("assets/sprites/icon_star.png"),
        loadImg("assets/sprites/icon_cluster.png"),
        loadImg("assets/sprites/icon_cepheid.png"),
        loadImg("assets/sprites/icon_supernova.png"),
        loadImg("assets/sprites/icon_quasar.png")
      ]);
      this.bgImage = bg;
      if (planet) this.sprites["icon_planet"] = planet;
      if (star) this.sprites["icon_star"] = star;
      if (cluster) this.sprites["icon_cluster"] = cluster;
      if (cepheid) this.sprites["icon_cepheid"] = cepheid;
      if (supernova) this.sprites["icon_supernova"] = supernova;
      if (quasar) this.sprites["icon_quasar"] = quasar;
    }
    resize() {
      const rect = this.canvas.parentElement?.getBoundingClientRect();
      this.width = Math.max(320, Math.round(rect?.width || window.innerWidth));
      this.height = Math.max(320, Math.round(rect?.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    getRungPosition(rungId) {
      const pt = this.rungPoints.find((p) => p.rungId === rungId);
      return pt ? { x: pt.x, y: pt.y } : { x: this.width * 0.5, y: this.height * 0.5 };
    }
    hitTestRung(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      for (const pt of this.rungPoints) {
        if (x >= pt.x - pt.width * 0.5 && x <= pt.x + pt.width * 0.5 && y >= pt.y - pt.height * 0.5 && y <= pt.y + pt.height * 0.5) {
          return pt.rungId;
        }
      }
      return null;
    }
    computeLadderGeometry(screen) {
      const isPortrait = this.height > this.width * 1.05;
      const isCompact = this.width < 820;
      let areaLeft;
      let areaRight;
      let areaTop;
      let areaBottom;
      if (screen === "title") {
        areaLeft = this.width * 0.08;
        areaRight = this.width * 0.92;
        areaTop = this.height * 0.14;
        areaBottom = this.height * 0.86;
      } else if (isPortrait) {
        areaLeft = 20;
        areaRight = this.width - 20;
        areaTop = Math.max(198, this.height * 0.25);
        areaBottom = this.height - 178;
      } else if (isCompact) {
        areaLeft = Math.min(285, this.width * 0.36);
        areaRight = this.width - 20;
        areaTop = 66;
        areaBottom = this.height - 134;
      } else {
        areaLeft = Math.min(370, this.width * 0.31);
        areaRight = this.width - 36;
        areaTop = 82;
        areaBottom = this.height - 160;
      }
      const usableW = Math.max(180, areaRight - areaLeft);
      const usableH = Math.max(150, areaBottom - areaTop);
      const rungW = isPortrait ? Math.min(usableW * 0.58, 220) : Math.min(usableW * 0.34, 240);
      const rungH = isPortrait ? Math.max(32, Math.min(48, usableH / 7.2)) : Math.max(38, Math.min(54, usableH / 7));
      this.rungPoints = RUNGS.map((rung, idx) => {
        const t = idx / (RUNGS.length - 1);
        const x = isPortrait ? areaLeft + rungW * 0.5 + t * Math.max(10, usableW - rungW) : areaLeft + rungW * 0.52 + t * Math.max(20, usableW - rungW * 1.04);
        const y = areaBottom - rungH * 0.55 - t * Math.max(20, usableH - rungH * 1.1);
        return {
          rungId: rung.id,
          x,
          y,
          width: rungW,
          height: rungH
        };
      });
    }
    render(state) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      this.computeLadderGeometry(state.screen);
      ctx.fillStyle = "#060a17";
      ctx.fillRect(0, 0, w, h);
      if (this.bgImage) {
        const imgAspect = this.bgImage.width / this.bgImage.height;
        const viewAspect = w / h;
        let drawW = w;
        let drawH = h;
        let drawX = 0;
        let drawY = 0;
        if (viewAspect > imgAspect) {
          drawH = w / imgAspect;
          drawY = (h - drawH) * 0.5;
        } else {
          drawW = h * imgAspect;
          drawX = (w - drawW) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
        ctx.restore();
      }
      const vig = ctx.createRadialGradient(w * 0.58, h * 0.45, Math.min(w, h) * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
      vig.addColorStop(0, "rgba(14, 24, 52, 0.12)");
      vig.addColorStop(1, "rgba(4, 7, 18, 0.72)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      for (const s of this.stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(state.time * s.speed + s.phase);
        ctx.fillStyle = `rgba(215, 235, 255, ${(s.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      this.drawInterlockingConduits(state);
      this.drawErrorCascadeWaves(state);
      this.drawRungs(state);
      if (state.screen === "playing" && state.activeTarget) {
        this.drawSliderBeacon(state);
      }
      this.drawParticles(state.particles);
    }
    drawInterlockingConduits(state) {
      const ctx = this.ctx;
      for (let i = 0; i < this.rungPoints.length - 1; i++) {
        const a = this.rungPoints[i];
        const b = this.rungPoints[i + 1];
        const rungA = getRungById(a.rungId);
        const rungB = getRungById(b.rungId);
        const pairKey = `${a.rungId}-${b.rungId}`;
        const isBridged = state.bridgedPairs.has(pairKey);
        const isUnlocked = state.unlockedRung >= b.rungId || state.screen === "title";
        ctx.save();
        const midX = (a.x + b.x) * 0.5;
        const midY = (a.y + b.y) * 0.5;
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, rungA.color);
        grad.addColorStop(1, rungB.color);
        if (isBridged) {
          ctx.strokeStyle = grad;
          ctx.lineWidth = 4.5;
          ctx.shadowColor = "#fbbf24";
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          const flow = (state.time * 0.65 + i * 0.27) % 1;
          const px = a.x + (b.x - a.x) * flow;
          const py = a.y + (b.y - a.y) * flow;
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 8;
          ctx.fillStyle = "#0f172a";
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(midX, midY - 7);
          ctx.lineTo(midX + 7, midY);
          ctx.lineTo(midX, midY + 7);
          ctx.lineTo(midX - 7, midY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.strokeStyle = isUnlocked ? "rgba(148, 197, 255, 0.35)" : "rgba(100, 116, 139, 0.22)";
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    drawErrorCascadeWaves(state) {
      const ctx = this.ctx;
      for (const wave of state.errorWaves) {
        const startIdx = Math.max(0, wave.fromRung - 1);
        const startPt = this.rungPoints[startIdx];
        const topPt = this.rungPoints[this.rungPoints.length - 1];
        if (!startPt || !topPt) continue;
        const fade = Math.max(0, 1 - wave.progress);
        ctx.save();
        for (let i = startIdx; i < this.rungPoints.length; i++) {
          const pt = this.rungPoints[i];
          const delay = (i - startIdx) * 0.12;
          const localP = Math.max(0, Math.min(1, (wave.progress - delay) / 0.65));
          if (localP <= 0 || localP >= 1) continue;
          const radius = 18 + localP * (54 + (i - startIdx) * 14);
          ctx.strokeStyle = `rgba(244, 63, 94, ${((1 - localP) * 0.85).toFixed(3)})`;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.strokeStyle = `rgba(251, 113, 133, ${(fade * 0.9).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = "#f43f5e";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(startPt.x, startPt.y);
        for (let i = startIdx + 1; i < this.rungPoints.length; i++) {
          const prev = this.rungPoints[i - 1];
          const curr = this.rungPoints[i];
          const jitterX = Math.sin(state.time * 42 + i * 3) * 8 * fade;
          const jitterY = Math.cos(state.time * 36 + i * 2) * 5 * fade;
          ctx.lineTo((prev.x + curr.x) * 0.5 + jitterX, (prev.y + curr.y) * 0.5 + jitterY);
          ctx.lineTo(curr.x, curr.y);
        }
        ctx.stroke();
        ctx.restore();
      }
    }
    drawRungs(state) {
      const ctx = this.ctx;
      const isNarrow = this.width < 640;
      for (const pt of this.rungPoints) {
        const rung = getRungById(pt.rungId);
        const isSelected = state.screen === "playing" && state.selectedRung === rung.id;
        const isTargetBridge = state.screen === "playing" && state.activeTarget?.isAnchor && (state.activeTarget.validRung === rung.id || state.activeTarget.bridgeRung === rung.id) && isSelected;
        const calibratedOnRung = state.calibratedRecords.filter((r) => r.rungId === rung.id);
        const isCalibrated = calibratedOnRung.length > 0;
        const isUnlocked = state.screen === "title" || rung.id <= state.unlockedRung || isSelected;
        const x0 = pt.x - pt.width * 0.5;
        const y0 = pt.y - pt.height * 0.5;
        const radius = 12;
        ctx.save();
        let borderColor = isSelected ? rung.color : isCalibrated ? rung.color : isUnlocked ? "rgba(148, 163, 184, 0.45)" : "rgba(71, 85, 105, 0.35)";
        if (state.pulseFeedback.timer > 0 && state.pulseFeedback.rung === rung.id) {
          if (state.pulseFeedback.type === "error") {
            borderColor = "#f43f5e";
          } else if (state.pulseFeedback.type === "success") {
            borderColor = "#fef08a";
          }
        }
        if (isSelected || isCalibrated || state.screen === "title") {
          ctx.shadowColor = isTargetBridge ? "#fbbf24" : rung.color;
          ctx.shadowBlur = isSelected ? 22 : 10;
        }
        ctx.fillStyle = isSelected ? "rgba(15, 28, 56, 0.94)" : isCalibrated ? "rgba(12, 22, 44, 0.88)" : "rgba(10, 16, 32, 0.78)";
        this.roundRect(ctx, x0, y0, pt.width, pt.height, radius);
        ctx.fill();
        ctx.lineWidth = isSelected ? 2.6 : 1.5;
        ctx.strokeStyle = borderColor;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = rung.color;
        this.roundRect(ctx, x0 + 4, y0 + 5, 4, pt.height - 10, 2);
        ctx.fill();
        const iconKey = rung.iconPath.split("/").pop()?.replace(".png", "") || "";
        const sprite = this.sprites[iconKey];
        const iconSize = Math.min(pt.height - 8, isNarrow ? 30 : 38);
        if (sprite) {
          ctx.save();
          ctx.globalAlpha = isUnlocked ? 1 : 0.45;
          ctx.drawImage(sprite, x0 + 13, pt.y - iconSize * 0.5, iconSize, iconSize);
          ctx.restore();
        }
        const textX = x0 + 18 + iconSize;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = isSelected ? "#ffffff" : isUnlocked ? "#e2e8f0" : "#94a3b8";
        ctx.font = `700 ${isNarrow ? 11.5 : 13}px "Chakra Petch", sans-serif`;
        ctx.fillText(
          `${rung.id}. ${rung.shortName}`,
          textX,
          pt.y - (isNarrow ? 6 : 8)
        );
        ctx.fillStyle = rung.color;
        ctx.font = `600 ${isNarrow ? 9.5 : 10.5}px "Space Mono", monospace`;
        ctx.fillText(rung.scaleLabel, textX, pt.y + (isNarrow ? 8 : 9));
        if (calibratedOnRung.length > 0) {
          const pipX = x0 + pt.width - 14;
          ctx.fillStyle = "#34d399";
          ctx.beginPath();
          ctx.arc(pipX, pt.y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#04121a";
          ctx.font = "700 8px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("\u2713", pipX, pt.y + 0.5);
        }
        if (isSelected && !isNarrow) {
          this.drawRungMicroVisual(rung.id, x0 + pt.width + 14, pt.y, rung.color, state.time);
        }
        ctx.restore();
      }
    }
    drawRungMicroVisual(rungId, cx, cy, color, time) {
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.8;
      if (rungId === 1) {
        for (let i = 0; i < 3; i++) {
          const p = (time * 0.9 + i * 0.33) % 1;
          ctx.globalAlpha = (1 - p) * 0.85;
          ctx.beginPath();
          ctx.arc(cx, cy, 4 + p * 22, -0.7, 0.7);
          ctx.stroke();
        }
      } else if (rungId === 2) {
        const ex = cx + Math.sin(time * 2.4) * 10;
        ctx.beginPath();
        ctx.moveTo(ex, cy + 12);
        ctx.lineTo(cx + 12, cy - 12);
        ctx.lineTo(cx + 12 - (ex - cx) * 0.25, cy - 12);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ex, cy + 12, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (rungId === 3) {
        for (let i = 0; i < 5; i++) {
          const t = i / 4;
          ctx.beginPath();
          ctx.arc(cx + t * 22, cy - 10 + t * 20, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (rungId === 4) {
        const pulse = 5 + Math.sin(time * 4) * 3.5;
        ctx.beginPath();
        ctx.arc(cx + 10, cy, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 10, cy, pulse * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (rungId === 5) {
        const s = 8 + Math.sin(time * 5) * 3;
        for (let a = 0; a < 8; a++) {
          const ang = a * Math.PI / 4 + time * 0.4;
          ctx.beginPath();
          ctx.moveTo(cx + 10, cy);
          ctx.lineTo(cx + 10 + Math.cos(ang) * s, cy + Math.sin(ang) * s);
          ctx.stroke();
        }
      } else if (rungId === 6) {
        ctx.beginPath();
        for (let x = 0; x <= 28; x += 2) {
          const freq = 0.7 - x / 28 * 0.42;
          const y = Math.sin(x * freq - time * 5) * 6;
          if (x === 0) ctx.moveTo(cx + x, cy + y);
          else ctx.lineTo(cx + x, cy + y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    drawSliderBeacon(state) {
      const ctx = this.ctx;
      const norm = Math.max(
        0,
        Math.min(1, (state.sliderLogLy - MIN_LOG_LY) / (MAX_LOG_LY - MIN_LOG_LY))
      );
      const segFloat = norm * (this.rungPoints.length - 1);
      const idx = Math.min(this.rungPoints.length - 2, Math.floor(segFloat));
      const frac = segFloat - idx;
      const a = this.rungPoints[idx];
      const b = this.rungPoints[idx + 1];
      if (!a || !b) return;
      const bx = a.x + (b.x - a.x) * frac;
      const by = a.y + (b.y - a.y) * frac;
      const rung = getRungById(state.selectedRung);
      ctx.save();
      const pulse = 1 + Math.sin(state.time * 6) * 0.14;
      ctx.strokeStyle = "#ffffff";
      ctx.shadowColor = rung.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 10 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = rung.color;
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
      const distLabel = formatLogLy(state.sliderLogLy);
      ctx.shadowBlur = 0;
      ctx.font = '700 11px "Space Mono", monospace';
      const textW = ctx.measureText(distLabel).width;
      const pillW = textW + 14;
      const pillH = 20;
      const pillX = bx - pillW * 0.5;
      const pillY = by - 32;
      ctx.fillStyle = "rgba(7, 12, 28, 0.92)";
      this.roundRect(ctx, pillX, pillY, pillW, pillH, 6);
      ctx.fill();
      ctx.strokeStyle = rung.color;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(distLabel, bx, pillY + pillH * 0.5 + 0.5);
      ctx.restore();
    }
    drawParticles(particles) {
      const ctx = this.ctx;
      ctx.save();
      for (const p of particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  };

  // src/ui.ts
  var GameUI = class {
    titleScreen;
    titleBest;
    btnStart;
    btnTitleMute;
    topHud;
    hudProgress;
    hudScore;
    hudUncertainty;
    hudAnchors;
    btnGlossary;
    btnMute;
    targetCard;
    targetIcon;
    targetBadge;
    targetName;
    targetDesc;
    targetClues;
    feedbackBanner;
    sliderDock;
    sliderInput;
    sliderDistReadout;
    sliderRungReadout;
    rungPillsContainer;
    rungPillButtons = /* @__PURE__ */ new Map();
    btnLock;
    wizardModal;
    wizardEyebrow;
    wizardTitle;
    wizardBody;
    wizardCallouts;
    wizardActions;
    glossaryModal;
    glossaryList;
    btnCloseGlossary;
    summaryModal;
    summaryRank;
    summaryBody;
    sumScore;
    sumUncertainty;
    sumAnchors;
    summaryRungs;
    btnPlayAgain;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.titleScreen = this.req("title-screen");
      this.titleBest = this.req("title-best-record");
      this.btnStart = this.req("btn-start");
      this.btnTitleMute = this.req("btn-title-mute");
      this.topHud = this.req("top-hud");
      this.hudProgress = this.req("hud-progress");
      this.hudScore = this.req("hud-score");
      this.hudUncertainty = this.req("hud-uncertainty");
      this.hudAnchors = this.req("hud-anchors");
      this.btnGlossary = this.req("btn-glossary");
      this.btnMute = this.req("btn-mute");
      this.targetCard = this.req("target-card");
      this.targetIcon = this.req("target-icon");
      this.targetBadge = this.req("target-badge");
      this.targetName = this.req("target-name");
      this.targetDesc = this.req("target-desc");
      this.targetClues = this.req("target-clues");
      this.feedbackBanner = this.req("feedback-banner");
      this.sliderDock = this.req("slider-dock");
      this.sliderInput = this.req("distance-slider");
      this.sliderDistReadout = this.req("slider-distance-readout");
      this.sliderRungReadout = this.req("slider-rung-readout");
      this.rungPillsContainer = this.req("rung-pills");
      this.btnLock = this.req("btn-lock");
      this.wizardModal = this.req("wizard-modal");
      this.wizardEyebrow = this.req("wizard-eyebrow");
      this.wizardTitle = this.req("wizard-title");
      this.wizardBody = this.req("wizard-body");
      this.wizardCallouts = this.req("wizard-callouts");
      this.wizardActions = this.req("wizard-actions");
      this.glossaryModal = this.req("glossary-modal");
      this.glossaryList = this.req("glossary-list");
      this.btnCloseGlossary = this.req("btn-close-glossary");
      this.summaryModal = this.req("summary-modal");
      this.summaryRank = this.req("summary-rank");
      this.summaryBody = this.req("summary-body");
      this.sumScore = this.req("sum-score");
      this.sumUncertainty = this.req("sum-uncertainty");
      this.sumAnchors = this.req("sum-anchors");
      this.summaryRungs = this.req("summary-rungs");
      this.btnPlayAgain = this.req("btn-play-again");
      this.buildRungPills();
      this.buildGlossary();
      this.bindEvents();
    }
    req(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required HUD element: #${id}`);
      return el;
    }
    buildRungPills() {
      this.rungPillsContainer.innerHTML = "";
      for (const rung of RUNGS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "rung-pill-btn";
        btn.textContent = `${rung.id}. ${rung.shortName}`;
        btn.style.borderColor = rung.color;
        btn.addEventListener("click", () => this.callbacks.onSelectRungPill(rung.id));
        this.rungPillsContainer.appendChild(btn);
        this.rungPillButtons.set(rung.id, btn);
      }
    }
    buildGlossary() {
      this.glossaryList.innerHTML = "";
      for (const item of GLOSSARY_TERMS) {
        const div = document.createElement("div");
        div.className = "glossary-item";
        const rungTag = item.rungId ? ` \u2022 Rung ${item.rungId}` : "";
        div.innerHTML = `
        <div class="glossary-term">${item.term}<span style="color:#94a3b8;font-size:11px;font-weight:400">${rungTag}</span></div>
        <div class="glossary-def">${item.plainDefinition}</div>
        <div class="glossary-ex">Example: ${item.example}</div>
      `;
        this.glossaryList.appendChild(div);
      }
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.callbacks.onStart());
      this.btnTitleMute.addEventListener("click", () => this.callbacks.onToggleMute());
      this.btnMute.addEventListener("click", () => this.callbacks.onToggleMute());
      this.btnGlossary.addEventListener("click", () => this.callbacks.onOpenGlossary());
      this.btnCloseGlossary.addEventListener("click", () => this.callbacks.onCloseGlossary());
      this.btnPlayAgain.addEventListener("click", () => this.callbacks.onPlayAgain());
      this.btnLock.addEventListener("click", () => this.callbacks.onLockCalibration());
      this.sliderInput.addEventListener("input", () => {
        const val = parseFloat(this.sliderInput.value);
        this.callbacks.onSliderInput(val);
      });
    }
    showTitle(stats) {
      this.titleScreen.classList.remove("hidden");
      this.topHud.classList.add("hidden");
      this.targetCard.classList.add("hidden");
      this.sliderDock.classList.add("hidden");
      this.wizardModal.classList.add("hidden");
      this.glossaryModal.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      if (stats.completions > 0) {
        this.titleBest.classList.remove("hidden");
        this.titleBest.textContent = `Best Score: ${stats.bestScore} \u2022 Best Cascade Error: \xB1${stats.lowestUncertainty.toFixed(1)}%`;
      } else {
        this.titleBest.classList.add("hidden");
      }
    }
    showPlaying() {
      this.titleScreen.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.targetCard.classList.remove("hidden");
      this.sliderDock.classList.remove("hidden");
    }
    updateMuteButton(muted) {
      this.btnMute.textContent = muted ? "Audio: OFF" : "Audio: ON";
      this.btnTitleMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
    }
    updateTelemetry(targetIndex, totalTargets, score, uncertainty, anchorsBridged, totalAnchors) {
      this.hudProgress.textContent = `${Math.min(targetIndex + 1, totalTargets)} / ${totalTargets}`;
      this.hudScore.textContent = score.toLocaleString();
      this.hudUncertainty.textContent = `\xB1${uncertainty.toFixed(1)}%`;
      this.hudUncertainty.className = uncertainty > 12 ? "stat-value warn" : uncertainty > 5 ? "stat-value gold" : "stat-value good";
      this.hudAnchors.textContent = `${anchorsBridged} / ${totalAnchors}`;
    }
    updateTargetCard(target) {
      this.targetCard.classList.toggle("anchor-mode", target.isAnchor);
      this.targetIcon.src = `assets/sprites/${target.iconKey}.png`;
      this.targetBadge.textContent = target.categoryLabel;
      this.targetName.textContent = target.name;
      this.targetDesc.textContent = target.description;
      this.targetClues.innerHTML = "";
      for (const clue of target.clues) {
        const li = document.createElement("li");
        li.className = "clue-item";
        li.textContent = clue;
        this.targetClues.appendChild(li);
      }
      this.clearFeedback();
      this.btnLock.textContent = target.isAnchor ? "LOCK ANCHOR BRIDGE" : "LOCK CALIBRATION";
    }
    updateSliderReadout(logLy, selectedRung) {
      this.sliderInput.value = logLy.toFixed(2);
      const rung = getRungById(selectedRung);
      this.sliderDistReadout.textContent = formatLogLy(logLy);
      this.sliderRungReadout.textContent = rung.name;
      this.sliderRungReadout.style.color = rung.color;
      for (const [id, btn] of this.rungPillButtons.entries()) {
        const r = getRungById(id);
        const isActive = id === selectedRung;
        btn.classList.toggle("active", isActive);
        btn.style.background = isActive ? r.color : "rgba(15, 23, 42, 0.85)";
        btn.style.borderColor = isActive ? "#ffffff" : r.color;
      }
    }
    showFeedback(type, title, message) {
      this.feedbackBanner.className = `feedback-banner ${type}`;
      this.feedbackBanner.innerHTML = `<strong>${title}</strong>${message}`;
    }
    clearFeedback() {
      this.feedbackBanner.className = "feedback-banner hidden";
      this.feedbackBanner.innerHTML = "";
    }
    setLockButtonMode(mode, isAnchor = false) {
      if (mode === "next") {
        this.btnLock.textContent = "NEXT TARGET \u2192";
      } else {
        this.btnLock.textContent = isAnchor ? "LOCK ANCHOR BRIDGE" : "LOCK CALIBRATION";
      }
    }
    setGameplayHudVisible(visible) {
      this.topHud.classList.toggle("hidden", !visible);
      this.targetCard.classList.toggle("hidden", !visible);
      this.sliderDock.classList.toggle("hidden", !visible);
    }
    showTutorialStep(step, stepIndex, totalSteps, onNext, onSkip) {
      this.setGameplayHudVisible(false);
      this.wizardEyebrow.textContent = step.badge;
      this.wizardTitle.textContent = step.title;
      this.wizardBody.textContent = step.body;
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const controlsTip = isCoarse ? "Touch Controls: Drag the bottom slider or tap any rung on the ladder, then tap LOCK CALIBRATION." : "Controls: Drag the bottom slider, click any rung, or use Left/Right arrows + Space to lock.";
      this.wizardCallouts.innerHTML = `
      <div class="callout-box tool">
        <div class="callout-title">HOW TO PLAY</div>
        <div>${controlsTip}</div>
      </div>
    `;
      this.wizardActions.innerHTML = "";
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "btn-secondary";
      skipBtn.textContent = "Skip Tutorial";
      skipBtn.addEventListener("click", onSkip);
      this.wizardActions.appendChild(skipBtn);
      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "btn-primary";
      nextBtn.textContent = stepIndex + 1 < totalSteps ? "NEXT STEP \u2192" : "BEGIN MISSION";
      nextBtn.addEventListener("click", onNext);
      this.wizardActions.appendChild(nextBtn);
      this.wizardModal.classList.remove("hidden");
    }
    showRungWizard(rung, isAnchorIntro, onContinue) {
      this.setGameplayHudVisible(false);
      this.wizardEyebrow.textContent = isAnchorIntro ? `ANCHOR BRIDGE \u2022 RUNG ${rung.id} UNLOCKED` : `NEW RUNG UNLOCKED \u2022 ${rung.scaleLabel}`;
      this.wizardTitle.textContent = rung.name;
      this.wizardBody.textContent = rung.wizardSummary;
      this.wizardCallouts.innerHTML = `
      <div class="callout-box">
        <div class="callout-title">HOW IT INTERLOCKS</div>
        <div>${rung.interlockNote}</div>
      </div>
      <div class="callout-box tool">
        <div class="callout-title">REAL-WORLD OBSERVATORY TOOL</div>
        <div>${rung.realWorldTool}</div>
      </div>
      <div class="callout-box vocab">
        <div class="callout-title">KEY TERM: ${rung.vocabTerm}</div>
        <div>${rung.vocabDefinition}</div>
      </div>
    `;
      this.wizardActions.innerHTML = "";
      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.className = "btn-primary";
      okBtn.textContent = "GOT IT \u2014 CALIBRATE!";
      okBtn.addEventListener("click", onContinue);
      this.wizardActions.appendChild(okBtn);
      this.wizardModal.classList.remove("hidden");
    }
    hideWizard() {
      this.wizardModal.classList.add("hidden");
      this.setGameplayHudVisible(true);
    }
    showGlossary() {
      this.setGameplayHudVisible(false);
      this.glossaryModal.classList.remove("hidden");
    }
    hideGlossary() {
      this.glossaryModal.classList.add("hidden");
      this.setGameplayHudVisible(true);
    }
    showSummary(score, uncertainty, anchorsBridged, totalAnchors, records) {
      this.topHud.classList.add("hidden");
      this.targetCard.classList.add("hidden");
      this.sliderDock.classList.add("hidden");
      this.wizardModal.classList.add("hidden");
      this.glossaryModal.classList.add("hidden");
      let rank = "Senior Observatory Metrologist";
      if (uncertainty <= 2.5 && score >= 1400) {
        rank = "Master Cosmic Cartographer";
      } else if (uncertainty > 10) {
        rank = "Apprentice Astrometrist";
      }
      this.summaryRank.textContent = rank;
      this.summaryBody.textContent = uncertainty <= 4 ? "Extraordinary precision! You locked every overlapping anchor galaxy and prevented measurement errors from cascading across billions of light-years." : "All 6 rungs of the Cosmic Distance Ladder are calibrated! Recalibrate again to tighten your Cascade Uncertainty even closer to \xB11.0%.";
      this.sumScore.textContent = score.toLocaleString();
      this.sumUncertainty.textContent = `\xB1${uncertainty.toFixed(1)}%`;
      this.sumAnchors.textContent = `${anchorsBridged} / ${totalAnchors}`;
      this.summaryRungs.innerHTML = "";
      for (const rung of RUNGS) {
        const rungRecs = records.filter((r) => r.rungId === rung.id);
        const names = rungRecs.map((r) => r.targetName).join(", ") || rung.subtitle;
        const div = document.createElement("div");
        div.className = "summary-rung-badge";
        div.style.borderLeftColor = rung.color;
        div.innerHTML = `<strong>${rung.name}</strong><br><span style="color:#94a3b8;font-size:11px">${names}</span>`;
        this.summaryRungs.appendChild(div);
      }
      this.summaryModal.classList.remove("hidden");
    }
  };

  // src/main.ts
  var STATS_KEY = "cosmic_distance_ladder_stats_v1";
  var DEFAULT_STATS = {
    bestScore: 0,
    lowestUncertainty: 99,
    completions: 0,
    tutorialSeen: false
  };
  var CosmicDistanceLadderGame = class {
    canvas;
    renderer;
    audio;
    ui;
    screen = "title";
    paused = false;
    rafId = null;
    lastTimestamp = 0;
    time = 0;
    // Gameplay state
    targetIndex = 0;
    score = 0;
    streak = 0;
    cascadeUncertainty = 1;
    // Ideal baseline ±1.0%
    attemptsOnCurrent = 0;
    awaitingNextTarget = false;
    unlockedRung = 1;
    seenRungWizards = /* @__PURE__ */ new Set();
    sliderLogLy = -5;
    selectedRung = 1;
    calibratedRecords = [];
    bridgedPairs = /* @__PURE__ */ new Set();
    errorWaves = [];
    particles = [];
    pulseFeedback = {
      type: "none",
      timer: 0,
      rung: 1
    };
    modalOpen = "none";
    tutorialStepIndex = 0;
    persistentStats = { ...DEFAULT_STATS };
    totalAnchors = TARGETS.filter((t) => t.isAnchor).length;
    // Gamepad polling debounce
    gamepadPrevConfirm = false;
    gamepadPrevGlossary = false;
    constructor() {
      const canvas = document.getElementById("ladder-canvas");
      if (!canvas) throw new Error("Missing #ladder-canvas element");
      this.canvas = canvas;
      this.renderer = new LadderRenderer(this.canvas);
      this.audio = new CosmosAudio();
      this.ui = new GameUI({
        onStart: () => this.startGame(),
        onSliderInput: (val) => this.handleSliderMove(val),
        onSelectRungPill: (rungId) => this.handleSelectRung(rungId),
        onLockCalibration: () => this.handlePrimaryAction(),
        onToggleMute: () => this.handleToggleMute(),
        onOpenGlossary: () => this.openGlossary(),
        onCloseGlossary: () => this.closeGlossary(),
        onPlayAgain: () => this.startGame()
      });
      this.bindGlobalInputs();
      this.registerWindowHandle();
    }
    async init() {
      this.ui.updateMuteButton(this.audio.isMuted());
      const [saved] = await Promise.all([
        loadState(STATS_KEY, DEFAULT_STATS).catch(() => DEFAULT_STATS),
        this.renderer.loadAssets(),
        this.audio.preload(),
        document.fonts?.ready.catch(() => void 0)
      ]);
      this.persistentStats = { ...DEFAULT_STATS, ...saved || {} };
      this.ui.showTitle(this.persistentStats);
      this.startLoop();
    }
    bindGlobalInputs() {
      window.addEventListener("resize", () => this.renderer.resize());
      this.canvas.addEventListener("pointerdown", (ev) => {
        this.audio.unlockAndStartBgm();
        if (this.screen !== "playing" || this.modalOpen !== "none") return;
        const hitRung = this.renderer.hitTestRung(ev.clientX, ev.clientY);
        if (hitRung) {
          this.handleSelectRung(hitRung);
        }
      });
      window.addEventListener("keydown", (ev) => {
        if (this.screen === "title" && (ev.key === "Enter" || ev.key === " ")) {
          ev.preventDefault();
          this.startGame();
          return;
        }
        if (ev.key === "m" || ev.key === "M") {
          this.handleToggleMute();
          return;
        }
        if (this.screen !== "playing") return;
        if (this.modalOpen === "glossary") {
          if (ev.key === "Escape" || ev.key === "g" || ev.key === "G" || ev.key === "Enter") {
            ev.preventDefault();
            this.closeGlossary();
          }
          return;
        }
        if (this.modalOpen === "tutorial" || this.modalOpen === "wizard") {
          if (ev.key === "Enter" || ev.key === " " || ev.key === "Escape") {
            ev.preventDefault();
            this.dismissModal();
          }
          return;
        }
        if (ev.key === "g" || ev.key === "G") {
          ev.preventDefault();
          this.openGlossary();
          return;
        }
        if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
          ev.preventDefault();
          this.handleSliderMove(Math.max(MIN_LOG_LY, this.sliderLogLy - 0.25));
        } else if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") {
          ev.preventDefault();
          this.handleSliderMove(Math.min(MAX_LOG_LY, this.sliderLogLy + 0.25));
        } else if (ev.key >= "1" && ev.key <= "6") {
          ev.preventDefault();
          this.handleSelectRung(parseInt(ev.key, 10));
        } else if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          this.handlePrimaryAction();
        }
      });
    }
    getActiveTarget() {
      if (this.targetIndex < 0 || this.targetIndex >= TARGETS.length) return null;
      return TARGETS[this.targetIndex];
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playWizardChime();
      this.screen = "playing";
      this.targetIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.cascadeUncertainty = 1;
      this.attemptsOnCurrent = 0;
      this.awaitingNextTarget = false;
      this.unlockedRung = 1;
      this.seenRungWizards.clear();
      this.calibratedRecords = [];
      this.bridgedPairs.clear();
      this.errorWaves = [];
      this.particles = [];
      this.sliderLogLy = -5;
      this.selectedRung = 1;
      this.modalOpen = "none";
      this.ui.showPlaying();
      this.syncHUD();
      this.loadCurrentTarget(false);
      if (!this.persistentStats.tutorialSeen) {
        this.tutorialStepIndex = 0;
        this.showCurrentTutorialStep();
      } else {
        this.maybeTriggerRungWizard(1, false);
      }
    }
    showCurrentTutorialStep() {
      this.modalOpen = "tutorial";
      const step = TUTORIAL_STEPS[this.tutorialStepIndex];
      this.ui.showTutorialStep(
        step,
        this.tutorialStepIndex,
        TUTORIAL_STEPS.length,
        () => this.advanceTutorial(),
        () => this.finishTutorial()
      );
    }
    advanceTutorial() {
      this.audio.playWizardChime();
      this.tutorialStepIndex += 1;
      if (this.tutorialStepIndex >= TUTORIAL_STEPS.length) {
        this.finishTutorial();
      } else {
        this.showCurrentTutorialStep();
      }
    }
    finishTutorial() {
      this.persistentStats.tutorialSeen = true;
      saveState(STATS_KEY, this.persistentStats).catch(() => void 0);
      this.ui.hideWizard();
      this.modalOpen = "none";
      this.maybeTriggerRungWizard(1, false);
    }
    maybeTriggerRungWizard(rungId, isAnchor) {
      if (this.seenRungWizards.has(rungId)) return;
      this.seenRungWizards.add(rungId);
      if (rungId > this.unlockedRung) {
        this.unlockedRung = rungId;
      }
      this.modalOpen = "wizard";
      this.audio.playWizardChime();
      const rung = getRungById(rungId);
      this.ui.showRungWizard(rung, isAnchor, () => {
        this.ui.hideWizard();
        this.modalOpen = "none";
        this.audio.playRungSelect(rungId);
      });
    }
    loadCurrentTarget(triggerWizard = true) {
      const target = this.getActiveTarget();
      if (!target) {
        this.completeMission();
        return;
      }
      this.attemptsOnCurrent = 0;
      this.awaitingNextTarget = false;
      if (target.validRung > this.unlockedRung) {
        this.unlockedRung = target.validRung;
      }
      this.ui.updateTargetCard(target);
      this.ui.setLockButtonMode("lock", target.isAnchor);
      this.syncHUD();
      if (triggerWizard) {
        this.maybeTriggerRungWizard(target.validRung, target.isAnchor);
      }
    }
    handleSliderMove(logLy) {
      if (this.screen !== "playing" || this.awaitingNextTarget) return;
      this.audio.unlockAndStartBgm();
      this.sliderLogLy = Math.max(MIN_LOG_LY, Math.min(MAX_LOG_LY, logLy));
      if (!isLogWithinRung(this.sliderLogLy, this.selectedRung)) {
        this.selectedRung = inferRungFromLogLy(this.sliderLogLy);
      }
      const norm = (this.sliderLogLy - MIN_LOG_LY) / (MAX_LOG_LY - MIN_LOG_LY);
      this.audio.playSliderTick(norm);
      this.ui.updateSliderReadout(this.sliderLogLy, this.selectedRung);
    }
    handleSelectRung(rungId) {
      if (this.screen !== "playing" || this.awaitingNextTarget) return;
      this.audio.unlockAndStartBgm();
      this.selectedRung = rungId;
      const rung = getRungById(rungId);
      if (!isLogWithinRung(this.sliderLogLy, rungId)) {
        this.sliderLogLy = (rung.minLogLy + rung.maxLogLy) * 0.5;
      }
      this.audio.playRungSelect(rungId);
      this.ui.updateSliderReadout(this.sliderLogLy, this.selectedRung);
    }
    handlePrimaryAction() {
      if (this.screen !== "playing" || this.modalOpen !== "none") return;
      this.audio.unlockAndStartBgm();
      if (this.awaitingNextTarget) {
        this.targetIndex += 1;
        this.loadCurrentTarget(true);
        return;
      }
      this.evaluateCalibration();
    }
    evaluateCalibration() {
      const target = this.getActiveTarget();
      if (!target) return;
      this.attemptsOnCurrent += 1;
      const rungMatches = this.selectedRung === target.validRung || target.isAnchor && target.bridgeRung === this.selectedRung;
      const logDistError = Math.abs(this.sliderLogLy - target.trueLogLy);
      const distanceMatches = logDistError <= target.sliderToleranceLog;
      if (rungMatches && distanceMatches) {
        this.streak += 1;
        const basePoints = target.isAnchor ? 200 : 120;
        const precisionBonus = Math.round(Math.max(0, 1 - logDistError / target.sliderToleranceLog) * 60);
        const attemptPenalty = Math.min(60, (this.attemptsOnCurrent - 1) * 25);
        const earned = Math.max(50, basePoints + precisionBonus - attemptPenalty);
        this.score += earned;
        if (target.isAnchor) {
          this.cascadeUncertainty = Math.max(1, this.cascadeUncertainty - 2.2);
          const lowRung = Math.min(target.validRung, target.bridgeRung || target.validRung);
          const highRung = Math.max(target.validRung, target.bridgeRung || target.validRung);
          for (let r = lowRung; r < highRung; r++) {
            this.bridgedPairs.add(`${r}-${r + 1}`);
          }
        } else {
          if (this.cascadeUncertainty > 1.2) {
            this.cascadeUncertainty = Math.max(1, this.cascadeUncertainty - 0.5);
          }
          if (target.validRung === 2) {
            this.bridgedPairs.add("1-2");
          }
        }
        this.calibratedRecords.push({
          targetId: target.id,
          targetName: target.name,
          rungId: target.validRung,
          bridgeRung: target.bridgeRung,
          isAnchor: target.isAnchor,
          attempts: this.attemptsOnCurrent,
          errorDelta: logDistError,
          distanceText: target.distanceText
        });
        this.pulseFeedback = { type: "success", timer: 0.9, rung: target.validRung };
        this.spawnCalibrationParticles(target.validRung, target.isAnchor);
        this.audio.playCalibrateSuccess(target.isAnchor);
        navigator.vibrate?.(target.isAnchor ? [15, 30, 20] : 15);
        const title = target.isAnchor ? `ANCHOR BRIDGE LOCKED! (${target.distanceText}) +${earned} pts` : `CALIBRATED! (${target.distanceText}) +${earned} pts`;
        this.ui.showFeedback(
          "success",
          title,
          `${target.successInsight} <div style="margin-top:4px;color:#93c5fd;font-size:11.5px">${target.workflowNote}</div>`
        );
        this.awaitingNextTarget = true;
        this.ui.setLockButtonMode("next");
        this.syncHUD();
      } else {
        this.streak = 0;
        const rungMultiplier = 1 + (6 - Math.min(this.selectedRung, target.validRung)) * 0.45;
        const addedError = +(1.6 * rungMultiplier).toFixed(1);
        this.cascadeUncertainty = Math.min(48, +(this.cascadeUncertainty + addedError).toFixed(1));
        this.errorWaves.push({
          fromRung: this.selectedRung,
          progress: 0,
          intensity: 1,
          message: "ERROR CASCADE"
        });
        this.pulseFeedback = { type: "error", timer: 0.9, rung: this.selectedRung };
        this.audio.playErrorCascade();
        navigator.vibrate?.([35, 25, 35]);
        const hint = this.sliderLogLy < target.trueLogLy ? target.tooCloseHint : target.tooFarHint;
        this.ui.showFeedback(
          "error",
          `ERROR CASCADE (+${addedError.toFixed(1)}% Uncertainty!)`,
          `${hint} Recalibrate the slider and try again!`
        );
        this.syncHUD();
      }
    }
    spawnCalibrationParticles(rungId, isAnchor) {
      const pos = this.renderer.getRungPosition(rungId);
      const rung = getRungById(rungId);
      const count = isAnchor ? 34 : 22;
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.3;
        const spd = 45 + Math.random() * 145;
        this.particles.push({
          x: pos.x,
          y: pos.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.65 + Math.random() * 0.45,
          maxLife: 1.1,
          size: isAnchor ? 3.5 + Math.random() * 3 : 2.5 + Math.random() * 2.5,
          color: isAnchor && i % 2 === 0 ? "#fbbf24" : rung.color
        });
      }
    }
    completeMission() {
      this.screen = "gameover";
      this.audio.playVictoryFanfare();
      const anchorsBridged = this.calibratedRecords.filter((r) => r.isAnchor).length;
      this.persistentStats.completions += 1;
      this.persistentStats.bestScore = Math.max(this.persistentStats.bestScore, this.score);
      this.persistentStats.lowestUncertainty = Math.min(
        this.persistentStats.lowestUncertainty,
        this.cascadeUncertainty
      );
      saveState(STATS_KEY, this.persistentStats).catch(() => void 0);
      this.ui.showSummary(
        this.score,
        this.cascadeUncertainty,
        anchorsBridged,
        this.totalAnchors,
        this.calibratedRecords
      );
    }
    openGlossary() {
      if (this.screen !== "playing") return;
      this.modalOpen = "glossary";
      this.ui.showGlossary();
    }
    closeGlossary() {
      this.ui.hideGlossary();
      this.modalOpen = "none";
    }
    handleToggleMute() {
      const muted = this.audio.toggleMute();
      this.ui.updateMuteButton(muted);
    }
    dismissModal() {
      if (this.modalOpen === "tutorial") {
        this.advanceTutorial();
      } else if (this.modalOpen === "wizard") {
        this.ui.hideWizard();
        this.modalOpen = "none";
      } else if (this.modalOpen === "glossary") {
        this.closeGlossary();
      }
    }
    syncHUD() {
      const anchorsBridged = this.calibratedRecords.filter((r) => r.isAnchor).length;
      this.ui.updateTelemetry(
        this.targetIndex,
        TARGETS.length,
        this.score,
        this.cascadeUncertainty,
        anchorsBridged,
        this.totalAnchors
      );
      this.ui.updateSliderReadout(this.sliderLogLy, this.selectedRung);
    }
    pollGamepad(dt) {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const axisX = Math.abs(pad.axes[0] || 0) > 0.2 ? pad.axes[0] : 0;
      const dpadLeft = pad.buttons[14]?.pressed;
      const dpadRight = pad.buttons[15]?.pressed;
      const confirm = !!pad.buttons[0]?.pressed;
      const glossaryBtn = !!pad.buttons[3]?.pressed;
      if (this.screen === "playing" && this.modalOpen === "none") {
        const dir = axisX !== 0 ? axisX : dpadRight ? 1 : dpadLeft ? -1 : 0;
        if (dir !== 0) {
          this.handleSliderMove(this.sliderLogLy + dir * 4.5 * dt);
        }
      }
      if (confirm && !this.gamepadPrevConfirm) {
        if (this.screen === "title" || this.screen === "gameover") {
          this.startGame();
        } else if (this.modalOpen !== "none") {
          this.dismissModal();
        } else {
          this.handlePrimaryAction();
        }
      }
      if (glossaryBtn && !this.gamepadPrevGlossary && this.screen === "playing") {
        if (this.modalOpen === "glossary") this.closeGlossary();
        else if (this.modalOpen === "none") this.openGlossary();
      }
      this.gamepadPrevConfirm = confirm;
      this.gamepadPrevGlossary = glossaryBtn;
    }
    step(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(0.05, Math.max(0, dt));
      this.time += clampedDt;
      this.pollGamepad(clampedDt);
      for (let i = this.errorWaves.length - 1; i >= 0; i--) {
        this.errorWaves[i].progress += clampedDt * 0.72;
        if (this.errorWaves[i].progress >= 1.35) {
          this.errorWaves.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= clampedDt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
      if (this.pulseFeedback.timer > 0) {
        this.pulseFeedback.timer = Math.max(0, this.pulseFeedback.timer - clampedDt);
      }
      this.renderer.render({
        screen: this.screen,
        time: this.time,
        sliderLogLy: this.sliderLogLy,
        selectedRung: this.selectedRung,
        unlockedRung: this.unlockedRung,
        activeTarget: this.getActiveTarget(),
        calibratedRecords: this.calibratedRecords,
        bridgedPairs: this.bridgedPairs,
        errorWaves: this.errorWaves,
        particles: this.particles,
        cascadeUncertainty: this.cascadeUncertainty,
        pulseFeedback: this.pulseFeedback
      });
    }
    startLoop() {
      const tick = (now) => {
        if (!this.lastTimestamp) this.lastTimestamp = now;
        const dt = (now - this.lastTimestamp) / 1e3;
        this.lastTimestamp = now;
        this.step(dt);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    getSnapshot() {
      const pos = this.renderer.getRungPosition(this.selectedRung);
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, Math.round(100 - this.cascadeUncertainty)),
        targetIndex: this.targetIndex,
        totalTargets: TARGETS.length,
        currentRungUnlocked: this.unlockedRung,
        sliderLogLy: Number(this.sliderLogLy.toFixed(2)),
        selectedRung: this.selectedRung,
        cascadeUncertainty: this.cascadeUncertainty,
        anchorsBridged: this.calibratedRecords.filter((r) => r.isAnchor).length,
        totalAnchors: this.totalAnchors,
        streak: this.streak,
        modalOpen: this.modalOpen,
        player: {
          x: Math.round(pos.x),
          y: Math.round(pos.y),
          rung: this.selectedRung
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startGame() {
          self.startGame();
        },
        selectSliderLog(logLy, rung) {
          self.handleSliderMove(logLy);
          if (rung) self.handleSelectRung(rung);
        },
        lockCalibration() {
          self.handlePrimaryAction();
        },
        dismissModal() {
          self.dismissModal();
        }
      };
    }
    dispose() {
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
      this.audio.dispose();
    }
  };
  var game = new CosmicDistanceLadderGame();
  game.init().catch((err) => console.error("Cosmic Distance Ladder init failed:", err));
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBDb3Ntb3NBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbUxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0VGlja1RpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC41NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY29zbWljX2xhZGRlcl9tdXRlZF92MScsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDMwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2Nvc21vc19iZ20ubXAzJyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSByZXMubG9hZGVkLmluY2x1ZGVzKCdiZ20nKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCAmJiB0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCAmJiB0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U3ludGhOb2RlcygpOiB7IGN0eDogQXVkaW9Db250ZXh0OyBvdXQ6IEdhaW5Ob2RlIH0gfCBudWxsIHtcbiAgICBpZiAodGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuIG51bGw7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IGN0eCwgb3V0IH07XG4gIH1cblxuICBwdWJsaWMgcGxheVNsaWRlclRpY2sobm9ybWFsaXplZFBvczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgbm93ID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgaWYgKG5vdyAtIHRoaXMubGFzdFRpY2tUaW1lIDwgNDUpIHJldHVybjtcbiAgICB0aGlzLmxhc3RUaWNrVGltZSA9IG5vdztcblxuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRTeW50aE5vZGVzKCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IG5vZGVzO1xuICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIGNvbnN0IGZyZXEgPSAyNjAgKyBub3JtYWxpemVkUG9zICogNTIwO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGZyZXEgKiAxLjA4LCB0ICsgMC4wMzUpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgdCk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTEsIHQgKyAwLjAwNik7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCB0ICsgMC4wNDUpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KHQpO1xuICAgIG9zYy5zdG9wKHQgKyAwLjA1KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UnVuZ1NlbGVjdChydW5nSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRTeW50aE5vZGVzKCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IG5vZGVzO1xuICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBQZW50YXRvbmljIGFzY2VuZGluZyBzY2FsZSBwZXIgcnVuZ1xuICAgIGNvbnN0IHNjYWxlID0gWzI2MS42MywgMjkzLjY2LCAzMjkuNjMsIDM5Mi4wLCA0NDAuMCwgNTIzLjI1XTtcbiAgICBjb25zdCBmcmVxID0gc2NhbGVbTWF0aC5tYXgoMCwgTWF0aC5taW4oc2NhbGUubGVuZ3RoIC0gMSwgcnVuZ0luZGV4IC0gMSkpXTtcblxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGZyZXEgKiAxLjAyLCB0ICsgMC4wOSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCB0KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xOCwgdCArIDAuMDEpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgdCArIDAuMTQpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KHQpO1xuICAgIG9zYy5zdG9wKHQgKyAwLjE2KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2FsaWJyYXRlU3VjY2Vzcyhpc0FuY2hvcjogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRTeW50aE5vZGVzKCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IG5vZGVzO1xuICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBjaG9yZCA9IGlzQW5jaG9yXG4gICAgICA/IFszOTIuMCwgNDkzLjg4LCA1ODcuMzMsIDc4My45OV0gLy8gQnJpZ2h0IGdvbGRlbiBHIG1ham9yIDcvb2N0YXZlXG4gICAgICA6IFszMjkuNjMsIDQ0MC4wLCA1MjMuMjVdOyAvLyBDcmlzcCBoYXJtb25pYyB0cmlhZFxuXG4gICAgY2hvcmQuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSBpID09PSBjaG9yZC5sZW5ndGggLSAxID8gJ3NpbmUnIDogJ3RyaWFuZ2xlJztcbiAgICAgIGNvbnN0IHN0YXJ0ID0gdCArIGkgKiAwLjA1NTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgc3RhcnQpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCBzdGFydCArIDAuMDE4KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgc3RhcnQgKyAoaXNBbmNob3IgPyAwLjUyIDogMC4zNikpO1xuXG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHN0YXJ0KTtcbiAgICAgIG9zYy5zdG9wKHN0YXJ0ICsgKGlzQW5jaG9yID8gMC41NiA6IDAuNCkpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlFcnJvckNhc2NhZGUoKTogdm9pZCB7XG4gICAgY29uc3Qgbm9kZXMgPSB0aGlzLmdldFN5bnRoTm9kZXMoKTtcbiAgICBpZiAoIW5vZGVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gbm9kZXM7XG4gICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIFR3byBkaXNzb25hbnQgcHVsc2luZyB3YXJuaW5nIHRvbmVzIHN3ZWVwaW5nIGRvd253YXJkXG4gICAgWzIyMCwgMTU1LjU2XS5mb3JFYWNoKChzdGFydEZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuXG4gICAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICBjb25zdCBzdGFydCA9IHQgKyBpZHggKiAwLjA5O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShzdGFydEZyZXEsIHN0YXJ0KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShzdGFydEZyZXEgKiAwLjYyLCBzdGFydCArIDAuMzYpO1xuXG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoOTAwLCBzdGFydCk7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMjQwLCBzdGFydCArIDAuMzYpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCBzdGFydCArIDAuMDIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCArIDAuNDIpO1xuXG4gICAgICBvc2MuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydChzdGFydCk7XG4gICAgICBvc2Muc3RvcChzdGFydCArIDAuNDUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlXaXphcmRDaGltZSgpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0U3ludGhOb2RlcygpO1xuICAgIGlmICghbm9kZXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBub2RlcztcbiAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgWzUyMy4yNSwgNjU5LjI1XS5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIGNvbnN0IHN0YXJ0ID0gdCArIGkgKiAwLjA3O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBzdGFydCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgc3RhcnQgKyAwLjAxNSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIHN0YXJ0ICsgMC4yOCk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHN0YXJ0KTtcbiAgICAgIG9zYy5zdG9wKHN0YXJ0ICsgMC4zKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VmljdG9yeUZhbmZhcmUoKTogdm9pZCB7XG4gICAgY29uc3Qgbm9kZXMgPSB0aGlzLmdldFN5bnRoTm9kZXMoKTtcbiAgICBpZiAoIW5vZGVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gbm9kZXM7XG4gICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IG5vdGVzID0gWzI2MS42MywgMzI5LjYzLCAzOTIuMCwgNTIzLjI1LCA2NTkuMjUsIDc4My45OV07XG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaSkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgY29uc3Qgc3RhcnQgPSB0ICsgaSAqIDAuMDg7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHN0YXJ0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIHN0YXJ0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjIyLCBzdGFydCArIDAuMDIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBzdGFydCArIDAuNyk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHN0YXJ0KTtcbiAgICAgIG9zYy5zdG9wKHN0YXJ0ICsgMC43NSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ29zbWljVGFyZ2V0LCBHbG9zc2FyeVRlcm0sIFJ1bmdEZWZpbml0aW9uLCBSdW5nSWQsIFR1dG9yaWFsU3RlcCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUlOX0xPR19MWSA9IC02LjA7IC8vIH4wLjA2IEFVIChpbm5lciBTb2xhciBTeXN0ZW0pXG5leHBvcnQgY29uc3QgTUFYX0xPR19MWSA9IDEwLjU7IC8vIH4zMSBiaWxsaW9uIGx5IChlZGdlIG9mIG9ic2VydmFibGUgdW5pdmVyc2UpXG5cbmV4cG9ydCBjb25zdCBSVU5HUzogUnVuZ0RlZmluaXRpb25bXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIHNob3J0TmFtZTogJ1JhZGFyJyxcbiAgICBuYW1lOiAnMS4gUmFkYXIgUmFuZ2luZycsXG4gICAgc3VidGl0bGU6ICdTb2xhciBTeXN0ZW0gUGxhbmV0cyAmIEFzdGVyb2lkcycsXG4gICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICBnbG93Q29sb3I6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC40NSknLFxuICAgIG1pbkxvZ0x5OiAtNi4wLFxuICAgIG1heExvZ0x5OiAtMy4yLFxuICAgIHNjYWxlTGFiZWw6ICcwLjEgXHUyMDEzIDQwIEFVJyxcbiAgICByZWFsV29ybGRUb29sOiAnRGVlcCBTcGFjZSBOZXR3b3JrIFJhZGlvIERpc2hlcycsXG4gICAgcXVpY2tSdWxlOiAnQm91bmNlIHJhZGlvIHdhdmVzIG9mZiBuZWFyYnkgd29ybGRzIGFuZCB0aW1lIHRoZSBlY2hvLicsXG4gICAgd2l6YXJkU3VtbWFyeTpcbiAgICAgICdUbyBzdGFydCB0aGUgQ29zbWljIERpc3RhbmNlIExhZGRlciwgYXN0cm9ub21lcnMgYmVhbSByYWRpbyBzaWduYWxzIGF0IHBsYW5ldHMgbGlrZSBWZW51cyBvciBNYXJzIGFuZCBtZWFzdXJlIGhvdyBsb25nIHRoZSBlY2hvIHRha2VzIHRvIHJldHVybi4gQmVjYXVzZSByYWRpbyB3YXZlcyB0cmF2ZWwgYXQgdGhlIHNwZWVkIG9mIGxpZ2h0LCB0aW1pbmcgdGhlIHJvdW5kIHRyaXAgZ2l2ZXMgYW4gZXhhY3QgZGlzdGFuY2VcdTIwMTRsb2NraW5nIGluIHRoZSBzaXplIG9mIEVhcnRoXHUyMDE5cyBvcmJpdCAoMSBBVSkhJyxcbiAgICBpbnRlcmxvY2tOb3RlOlxuICAgICAgJ0ZvdW5kYXRpb24gUnVuZzogTWVhc3VyaW5nIDEgQVUgKEVhcnRoLXRvLVN1biBkaXN0YW5jZSkgZ2l2ZXMgdXMgdGhlIGJhc2VsaW5lIHJ1bGVyIG5lZWRlZCBmb3IgUnVuZyAyIChTdGVsbGFyIFBhcmFsbGF4KS4nLFxuICAgIHZvY2FiVGVybTogJ0FzdHJvbm9taWNhbCBVbml0IChBVSknLFxuICAgIHZvY2FiRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgYXZlcmFnZSBkaXN0YW5jZSBmcm9tIEVhcnRoIHRvIHRoZSBTdW5cdTIwMTRhYm91dCA5MyBtaWxsaW9uIG1pbGVzICgxNTAgbWlsbGlvbiBrbSkuIExpZ2h0IHRha2VzIDguMyBtaW51dGVzIHRvIHRyYXZlbCAxIEFVLicsXG4gICAgaWNvblBhdGg6ICdhc3NldHMvc3ByaXRlcy9pY29uX3BsYW5ldC5wbmcnLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgc2hvcnROYW1lOiAnUGFyYWxsYXgnLFxuICAgIG5hbWU6ICcyLiBTdGVsbGFyIFBhcmFsbGF4JyxcbiAgICBzdWJ0aXRsZTogJ05lYXJieSBTdGFycyBpbiBPdXIgR2FsYXh5JyxcbiAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgIGdsb3dDb2xvcjogJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjQ1KScsXG4gICAgbWluTG9nTHk6IC0wLjIsXG4gICAgbWF4TG9nTHk6IDMuNCxcbiAgICBzY2FsZUxhYmVsOiAnMSBcdTIwMTMgMiw1MDAgbHknLFxuICAgIHJlYWxXb3JsZFRvb2w6ICdHYWlhIFNwYWNlIE9ic2VydmF0b3J5JyxcbiAgICBxdWlja1J1bGU6ICdXYXRjaCBhIG5lYXJieSBzdGFyIGFwcGVhciB0byBzaGlmdCBhcyBFYXJ0aCBvcmJpdHMgdGhlIFN1bi4nLFxuICAgIHdpemFyZFN1bW1hcnk6XG4gICAgICAnSG9sZCB5b3VyIHRodW1iIG91dCBhbmQgYmxpbmsgb25lIGV5ZSwgdGhlbiB0aGUgb3RoZXJcdTIwMTR5b3VyIHRodW1iIHNlZW1zIHRvIGp1bXAgYWdhaW5zdCB0aGUgYmFja2dyb3VuZCEgQXN0cm9ub21lcnMgZG8gdGhlIHNhbWUgdGhpbmcgdXNpbmcgRWFydGhcdTIwMTlzIG9yYml0OiB0aGV5IHBob3RvZ3JhcGggYSBzdGFyIGluIEphbnVhcnkgYW5kIGFnYWluIGluIEp1bHkuIFRoZSB0aW55IGFwcGFyZW50IHNoaWZ0IHRlbGxzIHVzIGl0cyBkaXN0YW5jZSB1c2luZyBiYXNpYyB0cmlhbmdsZSBnZW9tZXRyeS4nLFxuICAgIGludGVybG9ja05vdGU6XG4gICAgICAnQ2FsaWJyYXRlZCBieSBSdW5nIDE6IFBhcmFsbGF4IHRyaWFuZ2xlcyByZXF1aXJlIGtub3dpbmcgdGhlIGV4YWN0IHdpZHRoIG9mIEVhcnRoXHUyMDE5cyBvcmJpdCBmcm9tIFJhZGFyIFJhbmdpbmcuJyxcbiAgICB2b2NhYlRlcm06ICdQYXJhbGxheCAmIExpZ2h0LVllYXInLFxuICAgIHZvY2FiRGVmaW5pdGlvbjpcbiAgICAgICdQYXJhbGxheCBpcyB0aGUgYXBwYXJlbnQgc2hpZnQgb2YgYSBuZWFyYnkgb2JqZWN0IHdoZW4gdmlld2VkIGZyb20gdHdvIHBvc2l0aW9ucy4gQSBsaWdodC15ZWFyIChseSkgaXMgaG93IGZhciBsaWdodCB0cmF2ZWxzIGluIG9uZSB5ZWFyICh+NiB0cmlsbGlvbiBtaWxlcykuJyxcbiAgICBpY29uUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2ljb25fc3Rhci5wbmcnLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgc2hvcnROYW1lOiAnQ2x1c3RlcnMnLFxuICAgIG5hbWU6ICczLiBNYWluLVNlcXVlbmNlIEZpdHRpbmcnLFxuICAgIHN1YnRpdGxlOiAnT3BlbiBTdGFyIENsdXN0ZXJzJyxcbiAgICBjb2xvcjogJyNhM2U2MzUnLFxuICAgIGdsb3dDb2xvcjogJ3JnYmEoMTYzLCAyMzAsIDUzLCAwLjQ1KScsXG4gICAgbWluTG9nTHk6IDEuOSxcbiAgICBtYXhMb2dMeTogNC44LFxuICAgIHNjYWxlTGFiZWw6ICc4MCBcdTIwMTMgNjAsMDAwIGx5JyxcbiAgICByZWFsV29ybGRUb29sOiAnT3B0aWNhbCBTdXJ2ZXkgVGVsZXNjb3BlcyAmIEgtUiBEaWFncmFtcycsXG4gICAgcXVpY2tSdWxlOiAnTWF0Y2ggYSBzdGFyIGNsdXN0ZXJcdTIwMTlzIGNvbG9yLWJyaWdodG5lc3MgY3VydmUgdG8gYSBuZWFyYnkgYW5jaG9yIGNsdXN0ZXIuJyxcbiAgICB3aXphcmRTdW1tYXJ5OlxuICAgICAgJ01vc3Qgc3RhcnMgZm9sbG93IGEgcHJlZGljdGFibGUgcGF0dGVybjogYmx1ZXIgc3RhcnMgYXJlIG5hdHVyYWxseSBtdWNoIGJyaWdodGVyIHRoYW4gcmVkZGVyIHN0YXJzLiBXaGVuIGFzdHJvbm9tZXJzIHBsb3QgYSB3aG9sZSBjbHVzdGVyIG9mIHN0YXJzIGJvcm4gdG9nZXRoZXIsIHRoZXkgY2FuIGNvbXBhcmUgaXRzIGJyaWdodG5lc3MgY3VydmUgdG8gYSBuZWFyYnkgY2x1c3RlciAobGlrZSB0aGUgSHlhZGVzKSB3aG9zZSBkaXN0YW5jZSBpcyBhbHJlYWR5IGtub3duIGZyb20gUGFyYWxsYXghJyxcbiAgICBpbnRlcmxvY2tOb3RlOlxuICAgICAgJ0NhbGlicmF0ZWQgYnkgUnVuZyAyOiBOZWFyYnkgY2x1c3RlcnMgbGlrZSB0aGUgSHlhZGVzIHNpdCBpbnNpZGUgR2FpYVx1MjAxOXMgcGFyYWxsYXggcmVhY2gsIGxvY2tpbmcgaW4gdGhlIHRydWUgYnJpZ2h0bmVzcyBvZiBzdGFyIGNvbG9ycy4nLFxuICAgIHZvY2FiVGVybTogJ01haW4gU2VxdWVuY2UgKEgtUiBEaWFncmFtKScsXG4gICAgdm9jYWJEZWZpbml0aW9uOlxuICAgICAgJ0Egc3RhciBjaGFydCBjb21wYXJpbmcgc3RhciBjb2xvciAodGVtcGVyYXR1cmUpIGFnYWluc3QgdHJ1ZSBicmlnaHRuZXNzLiBNb3N0IGFkdWx0IHN0YXJzIGxpbmUgdXAgbmVhdGx5IGFsb25nIGEgZGlhZ29uYWwgYmFuZCBjYWxsZWQgdGhlIE1haW4gU2VxdWVuY2UuJyxcbiAgICBpY29uUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2ljb25fY2x1c3Rlci5wbmcnLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgc2hvcnROYW1lOiAnQ2VwaGVpZHMnLFxuICAgIG5hbWU6ICc0LiBDZXBoZWlkIFZhcmlhYmxlcycsXG4gICAgc3VidGl0bGU6ICdOZWFyYnkgR2FsYXhpZXMnLFxuICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgZ2xvd0NvbG9yOiAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNDUpJyxcbiAgICBtaW5Mb2dMeTogMi43LFxuICAgIG1heExvZ0x5OiA4LjEsXG4gICAgc2NhbGVMYWJlbDogJzUwMCBcdTIwMTMgMTIwTSBseScsXG4gICAgcmVhbFdvcmxkVG9vbDogJ0h1YmJsZSBTcGFjZSBUZWxlc2NvcGUnLFxuICAgIHF1aWNrUnVsZTogJ1RpbWUgYSBnaWFudCBzdGFyXHUyMDE5cyBzdGVhZHkgYnJpZ2h0bmVzcyBwdWxzZSB0byBmaW5kIGl0cyB0cnVlIHdhdHRhZ2UuJyxcbiAgICB3aXphcmRTdW1tYXJ5OlxuICAgICAgJ0NlcGhlaWQgdmFyaWFibGVzIGFyZSBnaWFudCB5ZWxsb3cgc3RhcnMgdGhhdCByaHl0aG1pY2FsbHkgc3dlbGwgYW5kIHB1bHNlIGluIGJyaWdodG5lc3Mgb3ZlciBkYXlzIG9yIHdlZWtzLiBBc3Ryb25vbWVyIEhlbnJpZXR0YSBTd2FuIExlYXZpdHQgZGlzY292ZXJlZCB0aGF0IHNsb3dlci1wdWxzaW5nIENlcGhlaWRzIGFyZSBhbHdheXMgaW50cmluc2ljYWxseSBicmlnaHRlciEgQ29tcGFyaW5nIHRoZWlyIHRydWUgYnJpZ2h0bmVzcyB0byBob3cgZGltIHRoZXkgbG9vayByZXZlYWxzIHRoZSBkaXN0YW5jZSB0byB3aG9sZSBnYWxheGllcy4nLFxuICAgIGludGVybG9ja05vdGU6XG4gICAgICAnQ2FsaWJyYXRlZCBieSBSdW5ncyAyICYgMzogTmVhcmJ5IENlcGhlaWRzIGluc2lkZSBvdXIgTWlsa3kgV2F5IChsaWtlIERlbHRhIENlcGhlaSkgYXJlIG1lYXN1cmVkIGJ5IFBhcmFsbGF4IGFuZCBTdGFyIENsdXN0ZXJzIHRvIGNhbGlicmF0ZSB0aGUgcHVsc2UtdG8tYnJpZ2h0bmVzcyBsYXcuJyxcbiAgICB2b2NhYlRlcm06ICdTdGFuZGFyZCBDYW5kbGUnLFxuICAgIHZvY2FiRGVmaW5pdGlvbjpcbiAgICAgICdBbnkgY29zbWljIG9iamVjdCB3aG9zZSB0cnVlIGJyaWdodG5lc3Mgd2Uga25vdy4gSnVzdCBsaWtlIGEgMTAwLXdhdHQgYnVsYiBsb29rcyBkaW1tZXIgd2hlbiBmYXJ0aGVyIGF3YXksIGNvbXBhcmluZyB0cnVlIHZzLiBhcHBhcmVudCBicmlnaHRuZXNzIGdpdmVzIGRpc3RhbmNlIScsXG4gICAgaWNvblBhdGg6ICdhc3NldHMvc3ByaXRlcy9pY29uX2NlcGhlaWQucG5nJyxcbiAgfSxcbiAge1xuICAgIGlkOiA1LFxuICAgIHNob3J0TmFtZTogJ1R5cGUgSWEgU04nLFxuICAgIG5hbWU6ICc1LiBUeXBlIElhIFN1cGVybm92YWUnLFxuICAgIHN1YnRpdGxlOiAnRGlzdGFudCBHYWxheHkgQ2x1c3RlcnMnLFxuICAgIGNvbG9yOiAnI2ZiNzE4NScsXG4gICAgZ2xvd0NvbG9yOiAncmdiYSgyNTEsIDExMywgMTMzLCAwLjQ1KScsXG4gICAgbWluTG9nTHk6IDcuMCxcbiAgICBtYXhMb2dMeTogOS43LFxuICAgIHNjYWxlTGFiZWw6ICcxME0gXHUyMDEzIDVCIGx5JyxcbiAgICByZWFsV29ybGRUb29sOiAnV2lkZS1GaWVsZCBTa3kgU3VydmV5IFRlbGVzY29wZXMnLFxuICAgIHF1aWNrUnVsZTogJ01lYXN1cmUgZXhwbG9kaW5nIHdoaXRlIGR3YXJmcyB0aGF0IGJsYXplIGF0IGEgc3RhbmRhcmQgcGVhayBicmlnaHRuZXNzLicsXG4gICAgd2l6YXJkU3VtbWFyeTpcbiAgICAgICdFdmVuIENlcGhlaWQgc3RhcnMgYmVjb21lIHRvbyBmYWludCBiZXlvbmQgYWJvdXQgMTAwIG1pbGxpb24gbGlnaHQteWVhcnMuIEx1Y2tpbHksIFR5cGUgSWEgc3VwZXJub3ZhZVx1MjAxNGV4cGxvZGluZyB3aGl0ZSBkd2FyZiBzdGFycyB0aGF0IGhpdCBhIGNyaXRpY2FsIG1hc3NcdTIwMTRvdXRzaGluZSBlbnRpcmUgZ2FsYXhpZXMgYW5kIGFsd2F5cyBwZWFrIGF0IG5lYXJseSB0aGUgc2FtZSB0cnVlIGJyaWdodG5lc3MsIGFjdGluZyBhcyB1bHRyYS1icmlnaHQgc3RhbmRhcmQgY2FuZGxlcyBhY3Jvc3MgYmlsbGlvbnMgb2YgbGlnaHQteWVhcnMhJyxcbiAgICBpbnRlcmxvY2tOb3RlOlxuICAgICAgJ0NhbGlicmF0ZWQgYnkgUnVuZyA0OiBXZSBmaW5kIG5lYXJieSBnYWxheGllcyB0aGF0IGNvbnRhaW4gQk9USCBDZXBoZWlkIHZhcmlhYmxlcyBhbmQgYSBUeXBlIElhIHN1cGVybm92YSwgbG9ja2luZyBpbiB0aGUgc3VwZXJub3ZhXHUyMDE5cyBleGFjdCBwZWFrIGJyaWdodG5lc3MuJyxcbiAgICB2b2NhYlRlcm06ICdUeXBlIElhIFN1cGVybm92YScsXG4gICAgdm9jYWJEZWZpbml0aW9uOlxuICAgICAgJ0EgcnVuYXdheSB0aGVybW9udWNsZWFyIGV4cGxvc2lvbiBvZiBhIGRlbnNlIHdoaXRlIGR3YXJmIHN0YXIgaW4gYSBiaW5hcnkgcGFpci4gQmVjYXVzZSBpdCBleHBsb2RlcyBhdCBhIGNvbnNpc3RlbnQgbWFzcyBsaW1pdCwgaXRzIHBlYWsgYnJpZ2h0bmVzcyBpcyByZW1hcmthYmx5IHVuaWZvcm0uJyxcbiAgICBpY29uUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2ljb25fc3VwZXJub3ZhLnBuZycsXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICBzaG9ydE5hbWU6ICdSZWRzaGlmdCcsXG4gICAgbmFtZTogJzYuIENvc21vbG9naWNhbCBSZWRzaGlmdCcsXG4gICAgc3VidGl0bGU6ICdEZWVwIEV4cGFuZGluZyBVbml2ZXJzZScsXG4gICAgY29sb3I6ICcjYzA4NGZjJyxcbiAgICBnbG93Q29sb3I6ICdyZ2JhKDE5MiwgMTMyLCAyNTIsIDAuNDUpJyxcbiAgICBtaW5Mb2dMeTogOC4yLFxuICAgIG1heExvZ0x5OiAxMC41LFxuICAgIHNjYWxlTGFiZWw6ICcxNTBNIFx1MjAxMyAxNEIrIGx5JyxcbiAgICByZWFsV29ybGRUb29sOiAnSmFtZXMgV2ViYiBTcGFjZSBUZWxlc2NvcGUgKEpXU1QpICYgU3BlY3Ryb2dyYXBocycsXG4gICAgcXVpY2tSdWxlOiAnTWVhc3VyZSBob3cgbXVjaCBleHBhbmRpbmcgc3BhY2UgaGFzIHN0cmV0Y2hlZCBhIGdhbGF4eVx1MjAxOXMgbGlnaHQgdG93YXJkIHJlZC4nLFxuICAgIHdpemFyZFN1bW1hcnk6XG4gICAgICAnVGhlIHVuaXZlcnNlIGl0c2VsZiBpcyBleHBhbmRpbmchIEFzIGxpZ2h0IHRyYXZlbHMgZm9yIGJpbGxpb25zIG9mIHllYXJzIGZyb20gdGhlIGZhcnRoZXN0IGdhbGF4aWVzIGFuZCBxdWFzYXJzLCBzdHJldGNoaW5nIHNwYWNlIGVsb25nYXRlcyB0aGUgbGlnaHQgd2F2ZXMgdG93YXJkIHRoZSByZWQgZW5kIG9mIHRoZSBzcGVjdHJ1bS4gVXNpbmcgSHViYmxlLUxlbWFcdTAwRUV0cmVcdTIwMTlzIGV4cGFuc2lvbiByYXRlIGNhbGlicmF0ZWQgYnkgc3VwZXJub3ZhZSwgcmVkc2hpZnQgbWFwcyB0aGUgZWRnZSBvZiB0aGUgb2JzZXJ2YWJsZSB1bml2ZXJzZSEnLFxuICAgIGludGVybG9ja05vdGU6XG4gICAgICAnQ2FsaWJyYXRlZCBieSBSdW5nIDU6IEdhbGF4eSBjbHVzdGVycyBsaWtlIENvbWEgaGF2ZSBib3RoIFR5cGUgSWEgc3VwZXJub3ZhZSBhbmQgY2xlYXIgcmVkc2hpZnQsIHBpbm5pbmcgZG93biB0aGUgdW5pdmVyc2VcdTIwMTlzIGV4cGFuc2lvbiByYXRlICh0aGUgSHViYmxlIENvbnN0YW50KS4nLFxuICAgIHZvY2FiVGVybTogJ0Nvc21vbG9naWNhbCBSZWRzaGlmdCAoeiknLFxuICAgIHZvY2FiRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgc3RyZXRjaGluZyBvZiBsaWdodCB0byBsb25nZXIsIHJlZGRlciB3YXZlbGVuZ3RocyBjYXVzZWQgYnkgdGhlIGV4cGFuc2lvbiBvZiBzcGFjZSB3aGlsZSB0aGUgbGlnaHQgdHJhdmVscyB0byBvdXIgdGVsZXNjb3Blcy4nLFxuICAgIGljb25QYXRoOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9xdWFzYXIucG5nJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBUQVJHRVRTOiBDb3NtaWNUYXJnZXRbXSA9IFtcbiAge1xuICAgIGlkOiAndmVudXMnLFxuICAgIG5hbWU6ICdQbGFuZXQgVmVudXMnLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdJbm5lciBTb2xhciBTeXN0ZW0gUGxhbmV0JyxcbiAgICBpY29uS2V5OiAnaWNvbl9wbGFuZXQnLFxuICAgIHZhbGlkUnVuZzogMSxcbiAgICB0cnVlTG9nTHk6IC01LjM1LCAvLyB+MC4yOCBBVSA9IDQuNGUtNiBseVxuICAgIHNsaWRlclRvbGVyYW5jZUxvZzogMS40LFxuICAgIGRpc3RhbmNlVGV4dDogJzAuMjggQVUgKDIuMyBsaWdodC1taW51dGVzKScsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnT3VyIGNsb3Nlc3QgcGxhbmV0YXJ5IG5laWdoYm9yLCB3cmFwcGVkIGluIHRoaWNrIHJlZmxlY3RpdmUgY2xvdWRzLiBXZSBuZWVkIGl0cyBleGFjdCBkaXN0YW5jZSB0byBsb2NrIGluIHRoZSBzY2FsZSBvZiBFYXJ0aFx1MjAxOXMgb3JiaXQhJyxcbiAgICBjbHVlczogW1xuICAgICAgJ1N0cm9uZyByYWRpbyBwdWxzZXMgYm91bmNlIGNsZWFubHkgb2ZmIGl0cyBzdXJmYWNlIGluIHVuZGVyIDUgbWludXRlcy4nLFxuICAgICAgJ09yYml0cyBpbnNpZGUgb3VyIG93biBTb2xhciBTeXN0ZW0gKHdlbGwgdW5kZXIgMSBBVSBhd2F5KS4nLFxuICAgIF0sXG4gICAgc3VjY2Vzc0luc2lnaHQ6XG4gICAgICAnUmFkYXIgZWNobyBsb2NrZWQhIFRpbWluZyB0aGUgNC42LW1pbnV0ZSByYWRpbyByb3VuZCB0cmlwIHBpbnMgZG93biAxIEFVXHUyMDE0dGhlIGZvdW5kYXRpb24gcnVsZXIgZm9yIHRoZSBlbnRpcmUgQ29zbWljIERpc3RhbmNlIExhZGRlci4nLFxuICAgIHRvb0Nsb3NlSGludDogJ0NoZWNrIHRoZSBzY2FsZVx1MjAxNFZlbnVzIGlzIHJpZ2h0IGluIHRoZSBTb2xhciBTeXN0ZW0gcmFkYXIgem9uZSEnLFxuICAgIHRvb0ZhckhpbnQ6ICdXYXkgdG9vIGZhciEgVmVudXMgaXMgcmlnaHQgbmV4dCBkb29yIGluIG91ciBTb2xhciBTeXN0ZW0sIHJlYWNoYWJsZSBieSByYWRpbyBlY2hvZXMgaW4gbWludXRlcy4nLFxuICAgIGlzQW5jaG9yOiBmYWxzZSxcbiAgICB3b3JrZmxvd05vdGU6ICdSZWFsIFdvcmtmbG93OiBHb2xkc3RvbmUgJiBBcmVjaWJvIHJhZGlvIGRpc2hlcyBib3VuY2VkIHJhZGFyIG9mZiBWZW51cyBpbiAxOTYxIHRvIG1lYXN1cmUgdGhlIEFzdHJvbm9taWNhbCBVbml0LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Vyb3MnLFxuICAgIG5hbWU6ICdBc3Rlcm9pZCA0MzMgRXJvcycsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ05lYXItRWFydGggQXN0ZXJvaWQnLFxuICAgIGljb25LZXk6ICdpY29uX3BsYW5ldCcsXG4gICAgdmFsaWRSdW5nOiAxLFxuICAgIHRydWVMb2dMeTogLTUuNiwgLy8gfjAuMTUgQVVcbiAgICBzbGlkZXJUb2xlcmFuY2VMb2c6IDEuNSxcbiAgICBkaXN0YW5jZVRleHQ6ICcwLjE1IEFVICgxLjIgbGlnaHQtbWludXRlcyknLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ0EgcGVhbnV0LXNoYXBlZCByb2NreSBhc3Rlcm9pZCBzd2luZ2luZyBwYXN0IEVhcnRoXHUyMDE5cyBvcmJpdC4gVHJhY2tpbmcgaXRzIGV4YWN0IHBhdGggdmVyaWZpZXMgb3VyIFNvbGFyIFN5c3RlbSByYWRhciBydWxlci4nLFxuICAgIGNsdWVzOiBbXG4gICAgICAnRGlyZWN0IHJhZGlvIGVjaG8gcmV0dXJucyBpbiBqdXN0IDIuNSBtaW51dGVzLicsXG4gICAgICAnTmVhcmJ5IFNvbGFyIFN5c3RlbSBib2R5XHUyMDE0bm8gc3RhcmxpZ2h0IGJyaWdodG5lc3MgdHJpY2tzIG5lZWRlZC4nLFxuICAgIF0sXG4gICAgc3VjY2Vzc0luc2lnaHQ6XG4gICAgICAnUmFkYXIgY29uZmlybWVkISBPdXIgU29sYXIgU3lzdGVtIGJhc2VsaW5lICgxIEFVKSBpcyBub3cgY2FsaWJyYXRlZCB3aXRoIHJhem9yLXNoYXJwIHByZWNpc2lvbiwgcmVhZHkgdG8gbGF1bmNoIGludG8gaW50ZXJzdGVsbGFyIHNwYWNlLicsXG4gICAgdG9vQ2xvc2VIaW50OiAnU2xpZGUgc2xpZ2h0bHkgaW5zaWRlIHRoZSBTb2xhciBTeXN0ZW0gUmFkYXIgYmFuZC4nLFxuICAgIHRvb0ZhckhpbnQ6ICdUb28gZGlzdGFudCEgRXJvcyBpcyBhIG5lYXJieSBhc3Rlcm9pZCBpbnNpZGUgdGhlIFNvbGFyIFN5c3RlbSwgZWFzaWx5IHBpbmdlZCBieSByYWRpbyB3YXZlcy4nLFxuICAgIGlzQW5jaG9yOiBmYWxzZSxcbiAgICB3b3JrZmxvd05vdGU6ICdSZWFsIFdvcmtmbG93OiBQbGFuZXRhcnkgcmFkYXIgbWVhc3VyZXMgYXN0ZXJvaWQgZGlzdGFuY2VzIHRvIHdpdGhpbiBhIGZldyBtZXRlcnMgZm9yIHBsYW5ldGFyeSBkZWZlbnNlIGFuZCBvcmJpdGFsIG1ldHJvbG9neS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwcm94aW1hJyxcbiAgICBuYW1lOiAnUHJveGltYSBDZW50YXVyaScsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ0Nsb3Nlc3QgU3RhciBCZXlvbmQgdGhlIFN1bicsXG4gICAgaWNvbktleTogJ2ljb25fc3RhcicsXG4gICAgdmFsaWRSdW5nOiAyLFxuICAgIHRydWVMb2dMeTogMC42MywgLy8gNC4yNCBseVxuICAgIHNsaWRlclRvbGVyYW5jZUxvZzogMS4yLFxuICAgIGRpc3RhbmNlVGV4dDogJzQuMjQgbGlnaHQteWVhcnMnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ0Egc21hbGwgcmVkIGR3YXJmIHN0YXJcdTIwMTRvdXIgU3VuXHUyMDE5cyBuZWFyZXN0IHN0ZWxsYXIgbmVpZ2hib3IuIFRvbyBmYXIgZm9yIHJhZGFyIGVjaG9lcyAoYW4gZWNobyB3b3VsZCB0YWtlIDguNSB5ZWFycyEpLCBzbyB3ZSBuZWVkIGdlb21ldHJ5LicsXG4gICAgY2x1ZXM6IFtcbiAgICAgICdBcHBlYXJzIHRvIHdpZ2dsZSBzbGlnaHRseSBhZ2FpbnN0IGRpc3RhbnQgYmFja2dyb3VuZCBzdGFycyBldmVyeSA2IG1vbnRocy4nLFxuICAgICAgJ0xvY2F0ZWQganVzdCBhIGZldyBsaWdodC15ZWFycyBhd2F5IGluIG91ciBsb2NhbCBNaWxreSBXYXkgbmVpZ2hib3Job29kLicsXG4gICAgXSxcbiAgICBzdWNjZXNzSW5zaWdodDpcbiAgICAgICdQYXJhbGxheCB0cmlhbmdsZSBzb2x2ZWQhIFVzaW5nIEVhcnRoXHUyMDE5cyAyLUFVIG9yYml0IGFzIGEgYmFzZWxpbmUsIFByb3hpbWFcdTIwMTlzIHRpbnkgMC43Ny1hcmNzZWNvbmQgc2hpZnQgcmV2ZWFscyBpdHMgZXhhY3QgNC4yNCBsaWdodC15ZWFyIGRpc3RhbmNlLicsXG4gICAgdG9vQ2xvc2VIaW50OiAnUmFkYXIgY2FuXHUyMDE5dCByZWFjaCBzdGFyc1x1MjAxNHRoZSByYWRpbyBzaWduYWwgd291bGQgZmFkZSB0byBub3RoaW5nIG92ZXIgOCsgeWVhcnMhIFNsaWRlIHVwIHRvIFN0ZWxsYXIgUGFyYWxsYXguJyxcbiAgICB0b29GYXJIaW50OiAnVG9vIGZhciBvdXQhIFByb3hpbWEgQ2VudGF1cmkgaXMgdGhlIHZlcnkgY2xvc2VzdCBzdGFyIHRvIEVhcnRoLCByaWdodCBpbiB0aGUgbmVhcmJ5IFBhcmFsbGF4IGJhbmQuJyxcbiAgICBpc0FuY2hvcjogZmFsc2UsXG4gICAgd29ya2Zsb3dOb3RlOiAnUmVhbCBXb3JrZmxvdzogRVNBXHUyMDE5cyBHYWlhIHNwYWNlY3JhZnQgbWVhc3VyZXMgc3RlbGxhciBwYXJhbGxheCBhbmdsZXMgc21hbGxlciB0aGFuIHRoZSB3aWR0aCBvZiBhIGh1bWFuIGhhaXIgc2VlbiBmcm9tIDEsMDAwIGttIGF3YXkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaHlhZGVzJyxcbiAgICBuYW1lOiAnSHlhZGVzIFN0YXIgQ2x1c3RlcicsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ0FOQ0hPUiBCUklER0UgXHUyMDIyIE5lYXJieSBPcGVuIENsdXN0ZXInLFxuICAgIGljb25LZXk6ICdpY29uX2NsdXN0ZXInLFxuICAgIHZhbGlkUnVuZzogMyxcbiAgICBicmlkZ2VSdW5nOiAyLFxuICAgIHRydWVMb2dMeTogMi4xOCwgLy8gMTUzIGx5XG4gICAgc2xpZGVyVG9sZXJhbmNlTG9nOiAxLjE1LFxuICAgIGRpc3RhbmNlVGV4dDogJzE1MyBsaWdodC15ZWFycycsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnQSBWLXNoYXBlZCBjbHVzdGVyIG9mIGh1bmRyZWRzIG9mIHNpYmxpbmcgc3RhcnMgaW4gVGF1cnVzLiBJdCBpcyBjbG9zZSBlbm91Z2ggZm9yIEdhaWEgcGFyYWxsYXggQU5EIHJpY2ggZW5vdWdoIHRvIGNhbGlicmF0ZSBTdGFyIENsdXN0ZXIgZml0dGluZyEnLFxuICAgIGNsdWVzOiBbXG4gICAgICAnT1ZFUkxBUFBJTkcgQU5DSE9SOiBDbG9zZSBlbm91Z2ggZm9yIFN0ZWxsYXIgUGFyYWxsYXggQU5EIGhhcyBhIGZ1bGwgc3RhciBjb2xvci1icmlnaHRuZXNzIGN1cnZlLicsXG4gICAgICAnQnJpZGdlcyBSdW5nIDIgKFBhcmFsbGF4KSBpbnRvIFJ1bmcgMyAoTWFpbi1TZXF1ZW5jZSBGaXR0aW5nKSBhdCB+MTUwIGx5LicsXG4gICAgXSxcbiAgICBzdWNjZXNzSW5zaWdodDpcbiAgICAgICdBbmNob3IgQnJpZGdlIGxvY2tlZCEgQmVjYXVzZSBHYWlhIG1lYXN1cmVzIHRoZSBIeWFkZXMgZGlyZWN0bHkgdmlhIHBhcmFsbGF4LCBpdHMgSC1SIGNvbG9yLWJyaWdodG5lc3MgY3VydmUgYmVjb21lcyBvdXIgbWFzdGVyIHRlbXBsYXRlIGZvciBmYXJ0aGVyIGNsdXN0ZXJzIScsXG4gICAgdG9vQ2xvc2VIaW50OiAnVGhlIEh5YWRlcyBpcyBmYXJ0aGVyIHRoYW4gaW5kaXZpZHVhbCBuZWFyYnkgc3RhcnNcdTIwMTRzbGlkZSB0byB0aGUgfjE1MCBseSBvdmVybGFwIGJldHdlZW4gUGFyYWxsYXggYW5kIFN0YXIgQ2x1c3RlcnMuJyxcbiAgICB0b29GYXJIaW50OiAnVG9vIGZhciEgVGhlIEh5YWRlcyBpcyB0aGUgY2xvc2VzdCBvcGVuIHN0YXIgY2x1c3RlciB0byBFYXJ0aCwgcmlnaHQgYXJvdW5kIDE1MyBsaWdodC15ZWFycy4nLFxuICAgIGlzQW5jaG9yOiB0cnVlLFxuICAgIHdvcmtmbG93Tm90ZTogJ1JlYWwgV29ya2Zsb3c6IEFzdHJvbm9tZXJzIGNhbGlicmF0ZSB0aGUgTWFpbi1TZXF1ZW5jZSBydWxlciBkaXJlY3RseSBhZ2FpbnN0IEdhaWFcdTIwMTlzIHBhcmFsbGF4IGRpc3RhbmNlcyB0byB0aGUgSHlhZGVzIGNsdXN0ZXIuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncGxlaWFkZXMnLFxuICAgIG5hbWU6ICdQbGVpYWRlcyAoU2V2ZW4gU2lzdGVycyknLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdPcGVuIFN0YXIgQ2x1c3RlcicsXG4gICAgaWNvbktleTogJ2ljb25fY2x1c3RlcicsXG4gICAgdmFsaWRSdW5nOiAzLFxuICAgIHRydWVMb2dMeTogMi42NSwgLy8gNDQ0IGx5XG4gICAgc2xpZGVyVG9sZXJhbmNlTG9nOiAxLjI1LFxuICAgIGRpc3RhbmNlVGV4dDogJzQ0NCBsaWdodC15ZWFycycsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnQSBkYXp6bGluZyBibHVlIGNsdXN0ZXIgb2YgeW91bmcgc3RhcnMgd3JhcHBlZCBpbiBkZWxpY2F0ZSBkdXN0IGNsb3Vkcy4gTWF0Y2ggaXRzIHN0YXIgYnJpZ2h0bmVzcyBjdXJ2ZSBhZ2FpbnN0IG91ciBjYWxpYnJhdGVkIEh5YWRlcyB0ZW1wbGF0ZSEnLFxuICAgIGNsdWVzOiBbXG4gICAgICAnSHVuZHJlZHMgb2Ygc2libGluZyBzdGFycyBib3JuIHRvZ2V0aGVyIGZvcm0gYSBjcmlzcCBNYWluLVNlcXVlbmNlIGxpbmUuJyxcbiAgICAgICdTaXRzIGh1bmRyZWRzIG9mIGxpZ2h0LXllYXJzIGF3YXkgaW4gdGhlIE1pbGt5IFdheS4nLFxuICAgIF0sXG4gICAgc3VjY2Vzc0luc2lnaHQ6XG4gICAgICAnQ2x1c3RlciBmaXR0ZWQhIENvbXBhcmluZyB0aGUgUGxlaWFkZXNcdTIwMTkgTWFpbiBTZXF1ZW5jZSB0byB0aGUgSHlhZGVzIGNvbmZpcm1zIGl0IHNpdHMgNDQ0IGxpZ2h0LXllYXJzIGF3YXlcdTIwMTRtYXRjaGluZyBHYWlhXHUyMDE5cyBpbmRlcGVuZGVudCBjaGVjayEnLFxuICAgIHRvb0Nsb3NlSGludDogJ1RvbyBjbG9zZSEgU2xpZGUgb3V0IHRvIGh1bmRyZWRzIG9mIGxpZ2h0LXllYXJzIGluIHRoZSBTdGFyIENsdXN0ZXJzIGJhbmQuJyxcbiAgICB0b29GYXJIaW50OiAnVG9vIGZhciEgVGhlIFBsZWlhZGVzIGxpdmVzIGluc2lkZSBvdXIgb3duIE1pbGt5IFdheSwgbm90IGluIGFub3RoZXIgZ2FsYXh5LicsXG4gICAgaXNBbmNob3I6IGZhbHNlLFxuICAgIHdvcmtmbG93Tm90ZTogJ1JlYWwgV29ya2Zsb3c6IE1haW4tU2VxdWVuY2UgRml0dGluZyBsZXRzIGFzdHJvbm9tZXJzIG1hcCBzdGFyIGNsdXN0ZXJzIHRob3VzYW5kcyBvZiBsaWdodC15ZWFycyBkZWVwIGFjcm9zcyB0aGUgTWlsa3kgV2F5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RlbHRhX2NlcGhlaScsXG4gICAgbmFtZTogJ0RlbHRhIENlcGhlaScsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ0FOQ0hPUiBCUklER0UgXHUyMDIyIEdhbGFjdGljIENlcGhlaWQnLFxuICAgIGljb25LZXk6ICdpY29uX2NlcGhlaWQnLFxuICAgIHZhbGlkUnVuZzogNCxcbiAgICBicmlkZ2VSdW5nOiAyLFxuICAgIHRydWVMb2dMeTogMi45NSwgLy8gODg3IGx5XG4gICAgc2xpZGVyVG9sZXJhbmNlTG9nOiAxLjMsXG4gICAgZGlzdGFuY2VUZXh0OiAnODg3IGxpZ2h0LXllYXJzJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdUaGUgZmFtb3VzIHByb3RvdHlwZSBDZXBoZWlkIHZhcmlhYmxlIHN0YXIhIEl0IHN3ZWxscyBhbmQgcHVsc2VzIGV2ZXJ5IDUuMzcgZGF5c1x1MjAxNGFuZCBpdCBpcyBjbG9zZSBlbm91Z2ggaW4gb3VyIGdhbGF4eSBmb3IgZGlyZWN0IHBhcmFsbGF4IGNhbGlicmF0aW9uLicsXG4gICAgY2x1ZXM6IFtcbiAgICAgICdPVkVSTEFQUElORyBBTkNIT1I6IFB1bHNlcyBzdGVhZGlseSBldmVyeSA1LjM3IGRheXMgQU5EIGhhcyBhIGtub3duIEdhaWEgcGFyYWxsYXggZGlzdGFuY2UhJyxcbiAgICAgICdDYWxpYnJhdGVzIHRoZSBDZXBoZWlkIFBlcmlvZC1MdW1pbm9zaXR5IExhdyBhdCB+OTAwIGxpZ2h0LXllYXJzLicsXG4gICAgXSxcbiAgICBzdWNjZXNzSW5zaWdodDpcbiAgICAgICdHb2xkZW4gQW5jaG9yIGxvY2tlZCEgTWVhc3VyaW5nIERlbHRhIENlcGhlaSBkaXJlY3RseSBjYWxpYnJhdGVzIExlYXZpdHRcdTIwMTlzIExhd1x1MjAxNHR1cm5pbmcgcHVsc2luZyBDZXBoZWlkIHN0YXJzIGludG8gY29zbWljIGxpZ2h0aG91c2VzIGFjcm9zcyBtaWxsaW9ucyBvZiBsaWdodC15ZWFycyEnLFxuICAgIHRvb0Nsb3NlSGludDogJ0RlbHRhIENlcGhlaSBpcyBuZWFybHkgOTAwIGxpZ2h0LXllYXJzIGF3YXlcdTIwMTRzbGlkZSBpbnRvIHRoZSBvdmVybGFwIHdoZXJlIFBhcmFsbGF4L0NsdXN0ZXJzIG1lZXQgQ2VwaGVpZHMuJyxcbiAgICB0b29GYXJIaW50OiAnV2hvYSwgbm90IGFub3RoZXIgZ2FsYXh5IHlldCEgRGVsdGEgQ2VwaGVpIGlzIGEgbmVhcmJ5IGFuY2hvciBzdGFyIHJpZ2h0IGluc2lkZSBvdXIgTWlsa3kgV2F5ICh+ODg3IGx5KS4nLFxuICAgIGlzQW5jaG9yOiB0cnVlLFxuICAgIHdvcmtmbG93Tm90ZTogJ1JlYWwgV29ya2Zsb3c6IEh1YmJsZSAmIEdhaWEgcGFyYWxsYXggbWVhc3VyZW1lbnRzIG9mIG5lYXJieSBNaWxreSBXYXkgQ2VwaGVpZHMgYW5jaG9yIHRoZSBlbnRpcmUgZXh0cmFnYWxhY3RpYyBkaXN0YW5jZSBzY2FsZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhbmRyb21lZGEnLFxuICAgIG5hbWU6ICdBbmRyb21lZGEgR2FsYXh5IChNMzEpJyxcbiAgICBjYXRlZ29yeUxhYmVsOiAnTmVhcmVzdCBNYWpvciBTcGlyYWwgR2FsYXh5JyxcbiAgICBpY29uS2V5OiAnaWNvbl9jZXBoZWlkJyxcbiAgICB2YWxpZFJ1bmc6IDQsXG4gICAgdHJ1ZUxvZ0x5OiA2LjQsIC8vIDIuNSBtaWxsaW9uIGx5XG4gICAgc2xpZGVyVG9sZXJhbmNlTG9nOiAxLjM1LFxuICAgIGRpc3RhbmNlVGV4dDogJzIuNSBtaWxsaW9uIGxpZ2h0LXllYXJzJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdBIG1hamVzdGljIHNwaXJhbCBnYWxheHkgb2Ygb25lIHRyaWxsaW9uIHN0YXJzLiBXYXkgdG9vIGZhciBmb3IgcGFyYWxsYXggb3Igb3BlbiBjbHVzdGVyc1x1MjAxNGJ1dCB3ZSBjYW4gc3BvdCBpbmRpdmlkdWFsIHB1bHNpbmcgQ2VwaGVpZCBzdGFycyBpbnNpZGUgaXRzIGFybXMhJyxcbiAgICBjbHVlczogW1xuICAgICAgJ1RlbGVzY29wZXMgZGV0ZWN0IHB1bHNpbmcgQ2VwaGVpZCB2YXJpYWJsZSBzdGFycyBnbG93aW5nIGluIGl0cyBzcGlyYWwgYXJtcy4nLFxuICAgICAgJ0xvY2F0ZWQgbWlsbGlvbnMgb2YgbGlnaHQteWVhcnMgYmV5b25kIHRoZSBNaWxreSBXYXkuJyxcbiAgICBdLFxuICAgIHN1Y2Nlc3NJbnNpZ2h0OlxuICAgICAgJ0FuZHJvbWVkYSBtYXBwZWQhIEVkd2luIEh1YmJsZSBzcG90dGVkIGEgQ2VwaGVpZCB2YXJpYWJsZSBoZXJlIGluIDE5MjMsIHByb3ZpbmcgQW5kcm9tZWRhIGlzIGEgc2VwYXJhdGUgZ2FsYXh5IDIuNSBtaWxsaW9uIGxpZ2h0LXllYXJzIGF3YXkhJyxcbiAgICB0b29DbG9zZUhpbnQ6ICdQYXJhbGxheCBhbmQgc3RhciBjbHVzdGVycyBjYW5cdTIwMTl0IHJlYWNoIGFub3RoZXIgZ2FsYXh5ISBTbGlkZSB1cCBpbnRvIHRoZSBtaWxsaW9ucy1vZi1saWdodC15ZWFycyBDZXBoZWlkIGJhbmQuJyxcbiAgICB0b29GYXJIaW50OiAnVG9vIGZhciEgQW5kcm9tZWRhIGlzIG91ciBuZXh0LWRvb3IgbmVpZ2hib3IgZ2FsYXh5XHUyMDE0d2UgZG9uXHUyMDE5dCBuZWVkIHN1cGVybm92YWUgb3IgZGVlcCByZWRzaGlmdCB0byBtZWFzdXJlIGl0LicsXG4gICAgaXNBbmNob3I6IGZhbHNlLFxuICAgIHdvcmtmbG93Tm90ZTogJ1JlYWwgV29ya2Zsb3c6IFVzaW5nIENlcGhlaWQgdmFyaWFibGVzIGluIEFuZHJvbWVkYSBmb3JldmVyIGV4cGFuZGVkIGh1bWFuaXR5XHUyMDE5cyBtYXAgYmV5b25kIHRoZSBNaWxreSBXYXkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbmdjNDI1OCcsXG4gICAgbmFtZTogJ0dhbGF4eSBOR0MgNDI1OCAmIEhvc3RzJyxcbiAgICBjYXRlZ29yeUxhYmVsOiAnQU5DSE9SIEJSSURHRSBcdTIwMjIgQ2VwaGVpZCArIFN1cGVybm92YSBIb3N0JyxcbiAgICBpY29uS2V5OiAnaWNvbl9zdXBlcm5vdmEnLFxuICAgIHZhbGlkUnVuZzogNSxcbiAgICBicmlkZ2VSdW5nOiA0LFxuICAgIHRydWVMb2dMeTogNy4zOCwgLy8gMjQgbWlsbGlvbiBseVxuICAgIHNsaWRlclRvbGVyYW5jZUxvZzogMS4yLFxuICAgIGRpc3RhbmNlVGV4dDogJzI0IG1pbGxpb24gbGlnaHQteWVhcnMnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ0EgY3J1Y2lhbCBcImFuY2hvciBnYWxheHlcIiBuZWlnaGJvcmhvb2Qgd2hlcmUgdGVsZXNjb3BlcyBjYW4gbWVhc3VyZSBCT1RIIHB1bHNpbmcgQ2VwaGVpZCB2YXJpYWJsZXMgQU5EIGNhbGlicmF0ZSBUeXBlIElhIFN1cGVybm92YSBleHBsb3Npb25zIScsXG4gICAgY2x1ZXM6IFtcbiAgICAgICdPVkVSTEFQUElORyBBTkNIT1I6IEJyaWRnZXMgUnVuZyA0IChDZXBoZWlkcykgdG8gUnVuZyA1IChUeXBlIElhIFN1cGVybm92YWUpIScsXG4gICAgICAnU2l0cyB0ZW5zIG9mIG1pbGxpb25zIG9mIGxpZ2h0LXllYXJzIGF3YXlcdTIwMTRjbG9zZSBlbm91Z2ggZm9yIEh1YmJsZSB0byBzcG90IENlcGhlaWRzLicsXG4gICAgXSxcbiAgICBzdWNjZXNzSW5zaWdodDpcbiAgICAgICdBbmNob3IgQnJpZGdlIGxvY2tlZCEgS25vd2luZyB0aGUgZXhhY3QgZGlzdGFuY2UgdG8gc3VwZXJub3ZhLWhvc3RpbmcgZ2FsYXhpZXMgdmlhIENlcGhlaWRzIGNhbGlicmF0ZXMgdGhlIHRydWUgcGVhayBicmlnaHRuZXNzIG9mIGV2ZXJ5IFR5cGUgSWEgc3VwZXJub3ZhIScsXG4gICAgdG9vQ2xvc2VIaW50OiAnU2xpZGUgZmFydGhlciBvdXRcdTIwMTR0aGlzIGFuY2hvciBnYWxheHkgc2l0cyB+MjQgbWlsbGlvbiBsaWdodC15ZWFycyBhd2F5IHdoZXJlIENlcGhlaWRzIGFuZCBTdXBlcm5vdmFlIG92ZXJsYXAuJyxcbiAgICB0b29GYXJIaW50OiAnVG9vIGRpc3RhbnQhIEJleW9uZCB+MTAwIG1pbGxpb24gbGlnaHQteWVhcnMsIENlcGhlaWRzIGJlY29tZSB0b28gZmFpbnQgZm9yIEh1YmJsZSB0byBjYWxpYnJhdGUgc3VwZXJub3ZhZS4nLFxuICAgIGlzQW5jaG9yOiB0cnVlLFxuICAgIHdvcmtmbG93Tm90ZTogJ1JlYWwgV29ya2Zsb3c6IFRoZSBTSDBFUyB0ZWFtIHVzZXMgSHViYmxlICYgSldTVCB0byBvYnNlcnZlIENlcGhlaWRzIGluIH40MCBnYWxheGllcyB0aGF0IGFsc28gaG9zdGVkIFR5cGUgSWEgc3VwZXJub3ZhZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd2aXJnbycsXG4gICAgbmFtZTogJ1ZpcmdvIENsdXN0ZXIgKFNOIDE5OTREKScsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ0Rpc3RhbnQgR2FsYXh5IENsdXN0ZXInLFxuICAgIGljb25LZXk6ICdpY29uX3N1cGVybm92YScsXG4gICAgdmFsaWRSdW5nOiA1LFxuICAgIHRydWVMb2dMeTogNy43MywgLy8gNTQgbWlsbGlvbiBseVxuICAgIHNsaWRlclRvbGVyYW5jZUxvZzogMS4zLFxuICAgIGRpc3RhbmNlVGV4dDogJzU0IG1pbGxpb24gbGlnaHQteWVhcnMnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ0EgbWFzc2l2ZSBjaXR5IG9mIG92ZXIgMSwzMDAgZ2FsYXhpZXMhIEEgYnJpbGxpYW50IHdoaXRlIGR3YXJmIGp1c3QgZGV0b25hdGVkIGFzIFN1cGVybm92YSAxOTk0RCBvbiB0aGUgZWRnZSBvZiBnYWxheHkgTkdDIDQ1MjYuJyxcbiAgICBjbHVlczogW1xuICAgICAgJ0Egd2hpdGUgZHdhcmYgZXhwbG9kZWQgYXQgYSBzdGFuZGFyZCBwZWFrIGJyaWdodG5lc3Mgb3V0c2hpbmluZyBiaWxsaW9ucyBvZiBzdGFycy4nLFxuICAgICAgJ1RlbnMgb2YgbWlsbGlvbnMgb2YgbGlnaHQteWVhcnMgYXdheSBpbiBhIHJpY2ggZ2FsYXh5IGNsdXN0ZXIuJyxcbiAgICBdLFxuICAgIHN1Y2Nlc3NJbnNpZ2h0OlxuICAgICAgJ1N1cGVybm92YSBjYWxpYnJhdGVkISBDb21wYXJpbmcgU04gMTk5NERcdTIwMTlzIHBlYWsgYnJpZ2h0bmVzcyB0byBvdXIgYW5jaG9yZWQgc3RhbmRhcmQgY2FuZGxlIGNvbmZpcm1zIHRoZSBWaXJnbyBDbHVzdGVyIGxpZXMgNTQgbWlsbGlvbiBsaWdodC15ZWFycyBhd2F5LicsXG4gICAgdG9vQ2xvc2VIaW50OiAnVG9vIGNsb3NlISBUaGUgVmlyZ28gQ2x1c3RlciBpcyB0ZW5zIG9mIG1pbGxpb25zIG9mIGxpZ2h0LXllYXJzIG91dFx1MjAxNHVzZSB0aGUgVHlwZSBJYSBTdXBlcm5vdmFlIHJ1bmcuJyxcbiAgICB0b29GYXJIaW50OiAnQSBiaXQgdG9vIGZhciEgVmlyZ28gaXMgcmVsYXRpdmVseSBuZWFyYnkgb24gY29zbWljIHNjYWxlcyAofjU0IG1pbGxpb24gbHkpLCB3ZWxsIGluc2lkZSB0aGUgU3VwZXJub3ZhIGJhbmQuJyxcbiAgICBpc0FuY2hvcjogZmFsc2UsXG4gICAgd29ya2Zsb3dOb3RlOiAnUmVhbCBXb3JrZmxvdzogV2lkZS1maWVsZCByb2JvdGljIHRlbGVzY29wZXMgc2NhbiB0aGUgbmlnaHQgc2t5IGV2ZXJ5IGZldyBuaWdodHMgdG8gY2F0Y2ggVHlwZSBJYSBzdXBlcm5vdmFlIHJpZ2h0IGF0IHBlYWsgYnJpZ2h0bmVzcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb21hJyxcbiAgICBuYW1lOiAnQ29tYSBHYWxheHkgQ2x1c3RlcicsXG4gICAgY2F0ZWdvcnlMYWJlbDogJ0FOQ0hPUiBCUklER0UgXHUyMDIyIFN1cGVybm92YSArIFJlZHNoaWZ0IEFuY2hvcicsXG4gICAgaWNvbktleTogJ2ljb25fcXVhc2FyJyxcbiAgICB2YWxpZFJ1bmc6IDYsXG4gICAgYnJpZGdlUnVuZzogNSxcbiAgICB0cnVlTG9nTHk6IDguNTEsIC8vIDMyMCBtaWxsaW9uIGx5XG4gICAgc2xpZGVyVG9sZXJhbmNlTG9nOiAxLjI1LFxuICAgIGRpc3RhbmNlVGV4dDogJzMyMCBtaWxsaW9uIGxpZ2h0LXllYXJzJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdBIGdpYW50IGRpc3RhbnQgY2x1c3RlciBvZiBvdmVyIDEsMDAwIGdhbGF4aWVzIG1vdmluZyBzdGVhZGlseSB3aXRoIHRoZSBleHBhbmRpbmcgdW5pdmVyc2UuIEl0IGhvc3RzIFR5cGUgSWEgc3VwZXJub3ZhZSBBTkQgc2hvd3MgY3Jpc3AgY29zbW9sb2dpY2FsIHJlZHNoaWZ0IScsXG4gICAgY2x1ZXM6IFtcbiAgICAgICdPVkVSTEFQUElORyBBTkNIT1I6IEJyaWRnZXMgUnVuZyA1IChUeXBlIElhIFN1cGVybm92YWUpIGludG8gUnVuZyA2IChDb3Ntb2xvZ2ljYWwgUmVkc2hpZnQpIScsXG4gICAgICAnSHVuZHJlZHMgb2YgbWlsbGlvbnMgb2YgbGlnaHQteWVhcnMgYXdheVx1MjAxNGZhciBlbm91Z2ggdGhhdCBjb3NtaWMgZXhwYW5zaW9uIGRvbWluYXRlcy4nLFxuICAgIF0sXG4gICAgc3VjY2Vzc0luc2lnaHQ6XG4gICAgICAnRmluYWwgQW5jaG9yIEJyaWRnZSBsb2NrZWQhIENvbXBhcmluZyBDb21hXHUyMDE5cyBzdXBlcm5vdmEgZGlzdGFuY2UgdG8gaXRzIHN0cmV0Y2hlZCByZWQgbGlnaHQgcGlucyBkb3duIHRoZSB1bml2ZXJzZVx1MjAxOXMgZXhwYW5zaW9uIHJhdGUgKEh1YmJsZSBDb25zdGFudCkhJyxcbiAgICB0b29DbG9zZUhpbnQ6ICdDb21hIGlzIGh1bmRyZWRzIG9mIG1pbGxpb25zIG9mIGxpZ2h0LXllYXJzIGF3YXlcdTIwMTRzbGlkZSBpbnRvIHRoZSBvdmVybGFwIGJldHdlZW4gVHlwZSBJYSBTdXBlcm5vdmFlIGFuZCBSZWRzaGlmdC4nLFxuICAgIHRvb0ZhckhpbnQ6ICdUb28gZmFyIG91dCEgQ29tYSBzaXRzIGF0IH4zMjAgbWlsbGlvbiBsaWdodC15ZWFyc1x1MjAxNGNsb3NlIGVub3VnaCB0byBzdGlsbCBicmlkZ2UgU3VwZXJub3ZhZSB3aXRoIFJlZHNoaWZ0LicsXG4gICAgaXNBbmNob3I6IHRydWUsXG4gICAgd29ya2Zsb3dOb3RlOiAnUmVhbCBXb3JrZmxvdzogTWVhc3VyaW5nIGJvdGggc3VwZXJub3ZhZSBhbmQgc3BlY3RyYWwgcmVkc2hpZnQgaW4gY2x1c3RlcnMgbGlrZSBDb21hIGNhbGlicmF0ZXMgdGhlIEh1YmJsZS1MZW1hXHUwMEVFdHJlIExhdy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdxdWFzYXJfM2MyNzMnLFxuICAgIG5hbWU6ICdRdWFzYXIgM0MgMjczJyxcbiAgICBjYXRlZ29yeUxhYmVsOiAnU3VwZXJtYXNzaXZlIEFjdGl2ZSBHYWxheHkgQ29yZScsXG4gICAgaWNvbktleTogJ2ljb25fcXVhc2FyJyxcbiAgICB2YWxpZFJ1bmc6IDYsXG4gICAgdHJ1ZUxvZ0x5OiA5LjM4LCAvLyAyLjQgYmlsbGlvbiBseVxuICAgIHNsaWRlclRvbGVyYW5jZUxvZzogMS4yLFxuICAgIGRpc3RhbmNlVGV4dDogJzIuNCBiaWxsaW9uIGxpZ2h0LXllYXJzJyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdPbmUgb2YgdGhlIGJyaWdodGVzdCBiZWFjb25zIGluIHRoZSBjb3Ntb3NcdTIwMTRhIHN1cGVybWFzc2l2ZSBibGFjayBob2xlIGRldm91cmluZyBnYXMuIEl0cyBoeWRyb2dlbiBsaWdodCBsaW5lcyBhcmUgc3RyZXRjaGVkIG5vdGljZWFibHkgdG93YXJkIHJlZCAoeiA9IDAuMTU4KSEnLFxuICAgIGNsdWVzOiBbXG4gICAgICAnU3BlY3Ryb2dyYXBoIHJldmVhbHMgaXRzIGxpZ2h0IHdhdmVzIGFyZSBzdHJldGNoZWQgdG93YXJkIHRoZSByZWQgZW5kIG9mIHRoZSBzcGVjdHJ1bS4nLFxuICAgICAgJ0JpbGxpb25zIG9mIGxpZ2h0LXllYXJzIGF3YXkgaW4gdGhlIGRlZXAgZXhwYW5kaW5nIHVuaXZlcnNlLicsXG4gICAgXSxcbiAgICBzdWNjZXNzSW5zaWdodDpcbiAgICAgICdSZWRzaGlmdCBkZWNvZGVkISBTdHJldGNoaW5nIGl0cyBzcGVjdHJ1bSBiYWNrIHRvIHJlc3QgcmV2ZWFscyBRdWFzYXIgM0MgMjczIHNoaW5lcyBmcm9tIDIuNCBiaWxsaW9uIGxpZ2h0LXllYXJzIGF3YXkhJyxcbiAgICB0b29DbG9zZUhpbnQ6ICdXYXkgdG9vIGNsb3NlISBCaWxsaW9ucyBvZiBsaWdodC15ZWFycyBvdXQsIG9ubHkgQ29zbW9sb2dpY2FsIFJlZHNoaWZ0IGNhbiByZWxpYWJseSBtYXAgdGhlIGRlZXAgdW5pdmVyc2UuJyxcbiAgICB0b29GYXJIaW50OiAnU2xpZGUgc2xpZ2h0bHkgaW50byB0aGUgQ29zbW9sb2dpY2FsIFJlZHNoaWZ0IGJhbmQgKGFyb3VuZCAyLjQgYmlsbGlvbiBsaWdodC15ZWFycykuJyxcbiAgICBpc0FuY2hvcjogZmFsc2UsXG4gICAgd29ya2Zsb3dOb3RlOiAnUmVhbCBXb3JrZmxvdzogQXN0cm9ub21lciBNYWFydGVuIFNjaG1pZHQgZGVjb2RlZCAzQyAyNzNcdTIwMTlzIHJlZHNoaWZ0ZWQgaHlkcm9nZW4gbGluZXMgaW4gMTk2MywgdW5sb2NraW5nIHRoZSBkaXN0YW50IHVuaXZlcnNlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2duX3oxMScsXG4gICAgbmFtZTogJ0Vhcmx5IEdhbGF4eSBHTi16MTEnLFxuICAgIGNhdGVnb3J5TGFiZWw6ICdQcmltb3JkaWFsIFVuaXZlcnNlIEdhbGF4eScsXG4gICAgaWNvbktleTogJ2ljb25fcXVhc2FyJyxcbiAgICB2YWxpZFJ1bmc6IDYsXG4gICAgdHJ1ZUxvZ0x5OiAxMC4xMywgLy8gMTMuNCBiaWxsaW9uIGx5IGxpZ2h0LXRyYXZlbCBkaXN0YW5jZVxuICAgIHNsaWRlclRvbGVyYW5jZUxvZzogMS4xLFxuICAgIGRpc3RhbmNlVGV4dDogJzEzLjQgYmlsbGlvbiBsaWdodC15ZWFycyAobGlnaHQtdHJhdmVsKScsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnT25lIG9mIHRoZSBlYXJsaWVzdCwgbW9zdCBkaXN0YW50IGdhbGF4aWVzIGV2ZXIgY29uZmlybWVkIGJ5IHRoZSBKYW1lcyBXZWJiIFNwYWNlIFRlbGVzY29wZSEgSXRzIHVsdHJhdmlvbGV0IGxpZ2h0IGhhcyBiZWVuIHN0cmV0Y2hlZCBhbGwgdGhlIHdheSBpbnRvIGluZnJhcmVkICh6ID0gMTAuNikuJyxcbiAgICBjbHVlczogW1xuICAgICAgJ0V4dHJlbWUgY29zbW9sb2dpY2FsIHJlZHNoaWZ0ICh6ID0gMTAuNik6IGxpZ2h0IHN0cmV0Y2hlZCBvdmVyIDExXHUwMEQ3IGxvbmdlciBieSBleHBhbmRpbmcgc3BhY2UhJyxcbiAgICAgICdBdCB0aGUgdmVyeSB0b3Agb2YgdGhlIENvc21pYyBEaXN0YW5jZSBMYWRkZXJcdTIwMTRvdmVyIDEzIGJpbGxpb24gbGlnaHQteWVhcnMgYmFjayBpbiB0aW1lLicsXG4gICAgXSxcbiAgICBzdWNjZXNzSW5zaWdodDpcbiAgICAgICdBTEwgNiBSVU5HUyBDQUxJQlJBVEVEISBGcm9tIGEgNC1taW51dGUgcmFkaW8gZWNobyBvZmYgVmVudXMgdG8gYSAxMy40LWJpbGxpb24teWVhci1vbGQgZ2FsYXh5IHNlZW4gYnkgSldTVFx1MjAxNHlvdSBoYXZlIG1hcHBlZCB0aGUgb2JzZXJ2YWJsZSB1bml2ZXJzZSEnLFxuICAgIHRvb0Nsb3NlSGludDogJ0dOLXoxMSBzaXRzIGF0IHRoZSBleHRyZW1lIHRvcCBvZiB0aGUgbGFkZGVyIChvdmVyIDEzIGJpbGxpb24gbGlnaHQteWVhcnMpXHUyMDE0c2xpZGUgYWxsIHRoZSB3YXkgaW50byBEZWVwIFJlZHNoaWZ0IScsXG4gICAgdG9vRmFySGludDogJ1BsYWNlIEdOLXoxMSByaWdodCBuZWFyIHRoZSB0b3Agb2YgdGhlIENvc21vbG9naWNhbCBSZWRzaGlmdCBiYW5kIScsXG4gICAgaXNBbmNob3I6IGZhbHNlLFxuICAgIHdvcmtmbG93Tm90ZTogJ1JlYWwgV29ya2Zsb3c6IEpXU1RcdTIwMTlzIE5JUlNwZWMgc3BlY3Ryb2dyYXBoIG1lYXN1cmVzIGV4dHJlbWUgaW5mcmFyZWQgcmVkc2hpZnRzIHRvIHN0dWR5IHRoZSB2ZXJ5IGZpcnN0IGdhbGF4aWVzIGFmdGVyIHRoZSBCaWcgQmFuZy4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGJhZGdlOiAnU1RFUCAxIE9GIDMgXHUyMDIyIFRIRSBNSVNTSU9OJyxcbiAgICB0aXRsZTogJ1doeSBCdWlsZCBhIERpc3RhbmNlIExhZGRlcj8nLFxuICAgIGJvZHk6ICdZb3UgY2FuXHUyMDE5dCBzdHJldGNoIGEgdGFwZSBtZWFzdXJlIHRvIEFuZHJvbWVkYSEgSW5zdGVhZCwgYXN0cm9ub21lcnMgaW50ZXJsb2NrIDYgbWVhc3VyZW1lbnQgcnVuZ3NcdTIwMTRmcm9tIGJvdW5jaW5nIHJhZGFyIG9mZiBWZW51cyB0byBtZWFzdXJpbmcgc3RyZXRjaGVkIHJlZCBsaWdodCBmcm9tIGVhcmx5IGdhbGF4aWVzLiBFYWNoIHJ1bmcgY2FsaWJyYXRlcyB0aGUgbmV4dC4nLFxuICAgIGhpZ2hsaWdodDogJ2xhZGRlcicsXG4gIH0sXG4gIHtcbiAgICBiYWRnZTogJ1NURVAgMiBPRiAzIFx1MjAyMiBOVU1CRVItTElORSBTTElERVInLFxuICAgIHRpdGxlOiAnUmVhZCBDbHVlcyAmIFNsaWRlIHRvIENhbGlicmF0ZScsXG4gICAgYm9keTogJ0VhY2ggY29zbWljIHRhcmdldCBjb21lcyB3aXRoIHJlYWwgb2JzZXJ2YXRvcnkgY2x1ZXMuIERyYWcgdGhlIENvc21pYyBEaXN0YW5jZSBTbGlkZXIgYXQgdGhlIGJvdHRvbSB0byBwbGFjZSB0aGUgdGFyZ2V0IGF0IHRoZSByaWdodCBkaXN0YW5jZSBzY2FsZSBhbmQgdmFsaWQgcnVuZywgdGhlbiB0YXAgTE9DSyBDQUxJQlJBVElPTi4nLFxuICAgIGhpZ2hsaWdodDogJ3NsaWRlcicsXG4gIH0sXG4gIHtcbiAgICBiYWRnZTogJ1NURVAgMyBPRiAzIFx1MjAyMiBBTkNIT1IgQlJJREdFUycsXG4gICAgdGl0bGU6ICdTdG9wIEVycm9yIENhc2NhZGVzIScsXG4gICAgYm9keTogJ1NwZWNpYWwgQU5DSE9SIHRhcmdldHMgc2l0IHdoZXJlIHR3byBydW5ncyBvdmVybGFwXHUyMDE0bGlrZSBhIHN0YXIgY2x1c3RlciBtZWFzdXJhYmxlIGJ5IGJvdGggUGFyYWxsYXggYW5kIENvbG9yLUJyaWdodG5lc3MuIENhbGlicmF0ZSB0aGVtIGNhcmVmdWxseSBzbyB0aW55IG1lYXN1cmVtZW50IGVycm9ycyBkb25cdTIwMTl0IHJpcHBsZSB1cHdhcmQgYWNyb3NzIGJpbGxpb25zIG9mIGxpZ2h0LXllYXJzIScsXG4gICAgaGlnaGxpZ2h0OiAnYW5jaG9yJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9URVJNUzogR2xvc3NhcnlUZXJtW10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnQXN0cm9ub21pY2FsIFVuaXQgKEFVKScsXG4gICAgcnVuZ0lkOiAxLFxuICAgIHBsYWluRGVmaW5pdGlvbjogJ1RoZSBhdmVyYWdlIGRpc3RhbmNlIGJldHdlZW4gRWFydGggYW5kIHRoZSBTdW4gKH45MyBtaWxsaW9uIG1pbGVzIC8gMTUwIG1pbGxpb24ga20pLicsXG4gICAgZXhhbXBsZTogJ1ZlbnVzIHBhc3NlcyBhcyBjbG9zZSBhcyAwLjI4IEFVIGZyb20gRWFydGhcdTIwMTRjbG9zZSBlbm91Z2ggZm9yIHJhZGlvIGVjaG9lcyEnLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0xpZ2h0LVllYXIgKGx5KScsXG4gICAgcnVuZ0lkOiAyLFxuICAgIHBsYWluRGVmaW5pdGlvbjogJ0EgdW5pdCBvZiBkaXN0YW5jZSAobm90IHRpbWUhKTogaG93IGZhciBhIGJlYW0gb2YgbGlnaHQgdHJhdmVscyBpbiBvbmUgRWFydGggeWVhciAofjYgdHJpbGxpb24gbWlsZXMpLicsXG4gICAgZXhhbXBsZTogJ1Byb3hpbWEgQ2VudGF1cmkgaXMgNC4yNCBsaWdodC15ZWFycyBhd2F5LCBzbyB3ZSBzZWUgaXQgYXMgaXQgbG9va2VkIDQuMjQgeWVhcnMgYWdvLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnU3RlbGxhciBQYXJhbGxheCcsXG4gICAgcnVuZ0lkOiAyLFxuICAgIHBsYWluRGVmaW5pdGlvbjogJ1RoZSB0aW55IGFwcGFyZW50IHNoaWZ0IG9mIGEgbmVhcmJ5IHN0YXIgYWdhaW5zdCBkaXN0YW50IGJhY2tncm91bmQgc3RhcnMgYXMgRWFydGggb3JiaXRzIHRoZSBTdW4uJyxcbiAgICBleGFtcGxlOiAnVGhlIEdhaWEgc3BhY2UgdGVsZXNjb3BlIG1lYXN1cmVzIHBhcmFsbGF4IGZvciBvdmVyIGEgYmlsbGlvbiBNaWxreSBXYXkgc3RhcnMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdNYWluLVNlcXVlbmNlIEZpdHRpbmcnLFxuICAgIHJ1bmdJZDogMyxcbiAgICBwbGFpbkRlZmluaXRpb246ICdNYXRjaGluZyBhIHN0YXIgY2x1c3Rlclx1MjAxOXMgY29sb3ItdnMtYnJpZ2h0bmVzcyBwYXR0ZXJuIHRvIGEgbmVhcmJ5IGNsdXN0ZXIgd2hvc2UgZGlzdGFuY2Ugd2UgYWxyZWFkeSBrbm93LicsXG4gICAgZXhhbXBsZTogJ1RoZSBIeWFkZXMgY2x1c3RlciBjYWxpYnJhdGVzIHRoZSBQbGVpYWRlcyBhbmQgb3RoZXIgb3BlbiBjbHVzdGVycyBhY3Jvc3Mgb3VyIGdhbGF4eS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1N0YW5kYXJkIENhbmRsZScsXG4gICAgcnVuZ0lkOiA0LFxuICAgIHBsYWluRGVmaW5pdGlvbjogJ0FueSBjb3NtaWMgb2JqZWN0IHdob3NlIHRydWUgYnJpZ2h0bmVzcyBpcyBrbm93blx1MjAxNGxldHRpbmcgdXMgY2FsY3VsYXRlIGRpc3RhbmNlIGZyb20gaG93IGRpbSBpdCBsb29rcy4nLFxuICAgIGV4YW1wbGU6ICdCb3RoIENlcGhlaWQgdmFyaWFibGUgc3RhcnMgYW5kIFR5cGUgSWEgc3VwZXJub3ZhZSBhY3QgYXMgY29zbWljIHN0YW5kYXJkIGNhbmRsZXMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdDZXBoZWlkIFZhcmlhYmxlJyxcbiAgICBydW5nSWQ6IDQsXG4gICAgcGxhaW5EZWZpbml0aW9uOiAnQSBnaWFudCBzdGFyIHRoYXQgcHVsc2VzIGJyaWdodGVyIGFuZCBkaW1tZXIgbGlrZSBjbG9ja3dvcmsuIFNsb3dlciBwdWxzZSA9IGJyaWdodGVyIHRydWUgc3RhciEnLFxuICAgIGV4YW1wbGU6ICdDZXBoZWlkcyBpbnNpZGUgQW5kcm9tZWRhIHByb3ZlZCBpdCBpcyBhIHNlcGFyYXRlIGdhbGF4eSAyLjUgbWlsbGlvbiBsaWdodC15ZWFycyBhd2F5LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnVHlwZSBJYSBTdXBlcm5vdmEnLFxuICAgIHJ1bmdJZDogNSxcbiAgICBwbGFpbkRlZmluaXRpb246ICdBIHdoaXRlIGR3YXJmIHN0YXIgZXhwbG9zaW9uIHRoYXQgcmVhY2hlcyBuZWFybHkgdGhlIGV4YWN0IHNhbWUgdWx0cmEtYnJpZ2h0IHBlYWsgZXZlcnkgdGltZS4nLFxuICAgIGV4YW1wbGU6ICdCcmlnaHQgZW5vdWdoIHRvIG91dHNoaW5lIGFuIGVudGlyZSBnYWxheHkgYmlsbGlvbnMgb2YgbGlnaHQteWVhcnMgYXdheS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0Nvc21vbG9naWNhbCBSZWRzaGlmdCcsXG4gICAgcnVuZ0lkOiA2LFxuICAgIHBsYWluRGVmaW5pdGlvbjogJ1RoZSBzdHJldGNoaW5nIG9mIGxpZ2h0IHdhdmVzIHRvd2FyZCByZWQgYXMgdGhlIHNwYWNlIGJldHdlZW4gZ2FsYXhpZXMgZXhwYW5kcyBvdmVyIGJpbGxpb25zIG9mIHllYXJzLicsXG4gICAgZXhhbXBsZTogJ0pXU1QgdXNlcyBpbmZyYXJlZCByZWRzaGlmdCB0byBtZWFzdXJlIGVhcmx5IGdhbGF4aWVzIG92ZXIgMTMgYmlsbGlvbiBsaWdodC15ZWFycyBhd2F5LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRXJyb3IgQ2FzY2FkZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOiAnV2hlbiBhIHNtYWxsIG1lYXN1cmVtZW50IGVycm9yIG9uIGEgbG93ZXIgcnVuZyBtdWx0aXBsaWVzIHVwd2FyZCB0aHJvdWdoIGV2ZXJ5IHJ1bmcgY2FsaWJyYXRlZCBvbiB0b3Agb2YgaXQuJyxcbiAgICBleGFtcGxlOiAnSWYgMSBBVSB3ZXJlIG9mZiBieSAxMCUsIGV2ZXJ5IHN0YXIgYW5kIGdhbGF4eSBvbiB0aGUgZW50aXJlIGxhZGRlciB3b3VsZCBiZSBvZmYgYnkgMTAlIHRvbyEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFJ1bmdCeUlkKGlkOiBSdW5nSWQpOiBSdW5nRGVmaW5pdGlvbiB7XG4gIHJldHVybiBSVU5HUy5maW5kKChyKSA9PiByLmlkID09PSBpZCkgfHwgUlVOR1NbMF07XG59XG5cbi8qKiBGb3JtYXQgYSBsb2cxMChsaWdodC15ZWFycykgdmFsdWUgaW50byBhIGZyaWVuZGx5IEstMTIgcmVhZGFibGUgZGlzdGFuY2UgbGFiZWwgKi9cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRMb2dMeShsb2dMeTogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgbHkgPSBNYXRoLnBvdygxMCwgbG9nTHkpO1xuICAvLyAxIGx5ID0gNjMsMjQxIEFVXG4gIGlmIChsb2dMeSA8IC0yLjMpIHtcbiAgICBjb25zdCBhdSA9IGx5ICogNjMyNDEuMTtcbiAgICBpZiAoYXUgPCAwLjEpIHJldHVybiBgJHthdS50b0ZpeGVkKDIpfSBBVWA7XG4gICAgaWYgKGF1IDwgMTApIHJldHVybiBgJHthdS50b0ZpeGVkKDEpfSBBVWA7XG4gICAgcmV0dXJuIGAke01hdGgucm91bmQoYXUpfSBBVWA7XG4gIH1cbiAgaWYgKGxvZ0x5IDwgMykge1xuICAgIGlmIChseSA8IDEwKSByZXR1cm4gYCR7bHkudG9GaXhlZCgxKX0gbHlgO1xuICAgIHJldHVybiBgJHtNYXRoLnJvdW5kKGx5KS50b0xvY2FsZVN0cmluZygpfSBseWA7XG4gIH1cbiAgaWYgKGxvZ0x5IDwgNikge1xuICAgIGNvbnN0IGtseSA9IGx5IC8gMWUzO1xuICAgIHJldHVybiBgJHtrbHkgPCAxMCA/IGtseS50b0ZpeGVkKDEpIDogTWF0aC5yb3VuZChrbHkpfWsgbHlgO1xuICB9XG4gIGlmIChsb2dMeSA8IDkpIHtcbiAgICBjb25zdCBtbHkgPSBseSAvIDFlNjtcbiAgICByZXR1cm4gYCR7bWx5IDwgMTAgPyBtbHkudG9GaXhlZCgxKSA6IE1hdGgucm91bmQobWx5KX1NIGx5YDtcbiAgfVxuICBjb25zdCBibHkgPSBseSAvIDFlOTtcbiAgcmV0dXJuIGAke2JseSA8IDEwID8gYmx5LnRvRml4ZWQoMSkgOiBibHkudG9GaXhlZCgxKX1CIGx5YDtcbn1cblxuLyoqIERldGVybWluZSB0aGUgcHJpbWFyeSBkZWZhdWx0IHJ1bmcgZm9yIGEgZ2l2ZW4gbG9nMTAobHkpIHNsaWRlciBwb3NpdGlvbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGluZmVyUnVuZ0Zyb21Mb2dMeShsb2dMeTogbnVtYmVyKTogUnVuZ0lkIHtcbiAgaWYgKGxvZ0x5IDwgLTEuNSkgcmV0dXJuIDE7XG4gIGlmIChsb2dMeSA8IDIuMDUpIHJldHVybiAyO1xuICBpZiAobG9nTHkgPCAzLjQpIHJldHVybiAzO1xuICBpZiAobG9nTHkgPCA3LjIpIHJldHVybiA0O1xuICBpZiAobG9nTHkgPCA4LjQ1KSByZXR1cm4gNTtcbiAgcmV0dXJuIDY7XG59XG5cbi8qKiBDaGVjayBpZiBhIGdpdmVuIGxvZzEwKGx5KSBmYWxscyB3aXRoaW4gYSBydW5nJ3MgdmFsaWQgcmFuZ2UgKHdpdGggZ2VuZXJvdXMgdmlzdWFsIG92ZXJsYXApICovXG5leHBvcnQgZnVuY3Rpb24gaXNMb2dXaXRoaW5SdW5nKGxvZ0x5OiBudW1iZXIsIHJ1bmdJZDogUnVuZ0lkKTogYm9vbGVhbiB7XG4gIGNvbnN0IHIgPSBnZXRSdW5nQnlJZChydW5nSWQpO1xuICByZXR1cm4gbG9nTHkgPj0gci5taW5Mb2dMeSAtIDAuMzUgJiYgbG9nTHkgPD0gci5tYXhMb2dMeSArIDAuMzU7XG59XG4iLCAiaW1wb3J0IHsgTUFYX0xPR19MWSwgTUlOX0xPR19MWSwgUlVOR1MsIGZvcm1hdExvZ0x5LCBnZXRSdW5nQnlJZCB9IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQge1xuICBDYWxpYnJhdGlvblJlY29yZCxcbiAgQ29zbWljVGFyZ2V0LFxuICBFcnJvckNhc2NhZGVXYXZlLFxuICBHYW1lU2NyZWVuLFxuICBQYXJ0aWNsZSxcbiAgUnVuZ0lkLFxufSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFN0YXJEb3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIExhZGRlclJlbmRlclN0YXRlIHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuO1xuICB0aW1lOiBudW1iZXI7XG4gIHNsaWRlckxvZ0x5OiBudW1iZXI7XG4gIHNlbGVjdGVkUnVuZzogUnVuZ0lkO1xuICB1bmxvY2tlZFJ1bmc6IFJ1bmdJZDtcbiAgYWN0aXZlVGFyZ2V0OiBDb3NtaWNUYXJnZXQgfCBudWxsO1xuICBjYWxpYnJhdGVkUmVjb3JkczogQ2FsaWJyYXRpb25SZWNvcmRbXTtcbiAgYnJpZGdlZFBhaXJzOiBTZXQ8c3RyaW5nPjtcbiAgZXJyb3JXYXZlczogRXJyb3JDYXNjYWRlV2F2ZVtdO1xuICBwYXJ0aWNsZXM6IFBhcnRpY2xlW107XG4gIGNhc2NhZGVVbmNlcnRhaW50eTogbnVtYmVyO1xuICBwdWxzZUZlZWRiYWNrOiB7IHR5cGU6ICdub25lJyB8ICdzdWNjZXNzJyB8ICdlcnJvcic7IHRpbWVyOiBudW1iZXI7IHJ1bmc6IFJ1bmdJZCB9O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFJ1bmdBbmNob3JQb2ludCB7XG4gIHJ1bmdJZDogUnVuZ0lkO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBMYWRkZXJSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgc3RhcnM6IFN0YXJEb3RbXSA9IFtdO1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzcHJpdGVzOiBSZWNvcmQ8c3RyaW5nLCBIVE1MSW1hZ2VFbGVtZW50PiA9IHt9O1xuICBwdWJsaWMgcnVuZ1BvaW50czogUnVuZ0FuY2hvclBvaW50W10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLmluaXRTdGFycygpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRTdGFycygpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMTA7IGkrKykge1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgcjogMC43ICsgTWF0aC5yYW5kb20oKSAqIDEuNyxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc3BlZWQ6IDAuOCArIE1hdGgucmFuZG9tKCkgKiAyLjIsXG4gICAgICAgIGFscGhhOiAwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuNjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgbG9hZEFzc2V0cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCBsb2FkSW1nID0gKHNyYzogc3RyaW5nKTogUHJvbWlzZTxIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbD4gPT5cbiAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB7XG4gICAgICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgICAgICBpbWcub25sb2FkID0gKCkgPT4gcmVzb2x2ZShpbWcpO1xuICAgICAgICBpbWcub25lcnJvciA9ICgpID0+IHJlc29sdmUobnVsbCk7XG4gICAgICAgIGltZy5zcmMgPSBzcmM7XG4gICAgICB9KTtcblxuICAgIGNvbnN0IFtiZywgcGxhbmV0LCBzdGFyLCBjbHVzdGVyLCBjZXBoZWlkLCBzdXBlcm5vdmEsIHF1YXNhcl0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICBsb2FkSW1nKCdhc3NldHMvYmFja2dyb3VuZHMvY29zbW9zX2JnLnBuZycpLFxuICAgICAgbG9hZEltZygnYXNzZXRzL3Nwcml0ZXMvaWNvbl9wbGFuZXQucG5nJyksXG4gICAgICBsb2FkSW1nKCdhc3NldHMvc3ByaXRlcy9pY29uX3N0YXIucG5nJyksXG4gICAgICBsb2FkSW1nKCdhc3NldHMvc3ByaXRlcy9pY29uX2NsdXN0ZXIucG5nJyksXG4gICAgICBsb2FkSW1nKCdhc3NldHMvc3ByaXRlcy9pY29uX2NlcGhlaWQucG5nJyksXG4gICAgICBsb2FkSW1nKCdhc3NldHMvc3ByaXRlcy9pY29uX3N1cGVybm92YS5wbmcnKSxcbiAgICAgIGxvYWRJbWcoJ2Fzc2V0cy9zcHJpdGVzL2ljb25fcXVhc2FyLnBuZycpLFxuICAgIF0pO1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gYmc7XG4gICAgaWYgKHBsYW5ldCkgdGhpcy5zcHJpdGVzWydpY29uX3BsYW5ldCddID0gcGxhbmV0O1xuICAgIGlmIChzdGFyKSB0aGlzLnNwcml0ZXNbJ2ljb25fc3RhciddID0gc3RhcjtcbiAgICBpZiAoY2x1c3RlcikgdGhpcy5zcHJpdGVzWydpY29uX2NsdXN0ZXInXSA9IGNsdXN0ZXI7XG4gICAgaWYgKGNlcGhlaWQpIHRoaXMuc3ByaXRlc1snaWNvbl9jZXBoZWlkJ10gPSBjZXBoZWlkO1xuICAgIGlmIChzdXBlcm5vdmEpIHRoaXMuc3ByaXRlc1snaWNvbl9zdXBlcm5vdmEnXSA9IHN1cGVybm92YTtcbiAgICBpZiAocXVhc2FyKSB0aGlzLnNwcml0ZXNbJ2ljb25fcXVhc2FyJ10gPSBxdWFzYXI7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5wYXJlbnRFbGVtZW50Py5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCBNYXRoLnJvdW5kKHJlY3Q/LndpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoKSk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgzMjAsIE1hdGgucm91bmQocmVjdD8uaGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodCkpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG5cbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuICB9XG5cbiAgcHVibGljIGdldFJ1bmdQb3NpdGlvbihydW5nSWQ6IFJ1bmdJZCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgcHQgPSB0aGlzLnJ1bmdQb2ludHMuZmluZCgocCkgPT4gcC5ydW5nSWQgPT09IHJ1bmdJZCk7XG4gICAgcmV0dXJuIHB0ID8geyB4OiBwdC54LCB5OiBwdC55IH0gOiB7IHg6IHRoaXMud2lkdGggKiAwLjUsIHk6IHRoaXMuaGVpZ2h0ICogMC41IH07XG4gIH1cblxuICBwdWJsaWMgaGl0VGVzdFJ1bmcoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiBSdW5nSWQgfCBudWxsIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgeCA9IGNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgeSA9IGNsaWVudFkgLSByZWN0LnRvcDtcbiAgICBmb3IgKGNvbnN0IHB0IG9mIHRoaXMucnVuZ1BvaW50cykge1xuICAgICAgaWYgKFxuICAgICAgICB4ID49IHB0LnggLSBwdC53aWR0aCAqIDAuNSAmJlxuICAgICAgICB4IDw9IHB0LnggKyBwdC53aWR0aCAqIDAuNSAmJlxuICAgICAgICB5ID49IHB0LnkgLSBwdC5oZWlnaHQgKiAwLjUgJiZcbiAgICAgICAgeSA8PSBwdC55ICsgcHQuaGVpZ2h0ICogMC41XG4gICAgICApIHtcbiAgICAgICAgcmV0dXJuIHB0LnJ1bmdJZDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVMYWRkZXJHZW9tZXRyeShzY3JlZW46IEdhbWVTY3JlZW4pOiB2b2lkIHtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gdGhpcy5oZWlnaHQgPiB0aGlzLndpZHRoICogMS4wNTtcbiAgICBjb25zdCBpc0NvbXBhY3QgPSB0aGlzLndpZHRoIDwgODIwO1xuXG4gICAgLy8gUmVzZXJ2ZSBzYWZlIGFyZWEgZm9yIEhVRDogdG9wIGJhciAofjY0cHgpLCBib3R0b20gc2xpZGVyIGRvY2sgKH4xNTJweCksIGxlZnQgZG9zc2llciBjYXJkIG9uIGRlc2t0b3BcbiAgICBsZXQgYXJlYUxlZnQ6IG51bWJlcjtcbiAgICBsZXQgYXJlYVJpZ2h0OiBudW1iZXI7XG4gICAgbGV0IGFyZWFUb3A6IG51bWJlcjtcbiAgICBsZXQgYXJlYUJvdHRvbTogbnVtYmVyO1xuXG4gICAgaWYgKHNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgYXJlYUxlZnQgPSB0aGlzLndpZHRoICogMC4wODtcbiAgICAgIGFyZWFSaWdodCA9IHRoaXMud2lkdGggKiAwLjkyO1xuICAgICAgYXJlYVRvcCA9IHRoaXMuaGVpZ2h0ICogMC4xNDtcbiAgICAgIGFyZWFCb3R0b20gPSB0aGlzLmhlaWdodCAqIDAuODY7XG4gICAgfSBlbHNlIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICAvLyBQb3J0cmFpdCBtb2JpbGU6IGNvbXBhY3QgZG9zc2llciBzaXRzIHVuZGVyIHRvcCBiYXIsIGxhZGRlciBpbiBtaWRkbGUsIHNsaWRlciBkb2NrIGF0IGJvdHRvbVxuICAgICAgYXJlYUxlZnQgPSAyMDtcbiAgICAgIGFyZWFSaWdodCA9IHRoaXMud2lkdGggLSAyMDtcbiAgICAgIGFyZWFUb3AgPSBNYXRoLm1heCgxOTgsIHRoaXMuaGVpZ2h0ICogMC4yNSk7XG4gICAgICBhcmVhQm90dG9tID0gdGhpcy5oZWlnaHQgLSAxNzg7XG4gICAgfSBlbHNlIGlmIChpc0NvbXBhY3QpIHtcbiAgICAgIC8vIExhbmRzY2FwZSBwaG9uZSBvciBuYXJyb3cgZWRpdG9yIHBhbmVcbiAgICAgIGFyZWFMZWZ0ID0gTWF0aC5taW4oMjg1LCB0aGlzLndpZHRoICogMC4zNik7XG4gICAgICBhcmVhUmlnaHQgPSB0aGlzLndpZHRoIC0gMjA7XG4gICAgICBhcmVhVG9wID0gNjY7XG4gICAgICBhcmVhQm90dG9tID0gdGhpcy5oZWlnaHQgLSAxMzQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIERlc2t0b3Agd2lkZXNjcmVlblxuICAgICAgYXJlYUxlZnQgPSBNYXRoLm1pbigzNzAsIHRoaXMud2lkdGggKiAwLjMxKTtcbiAgICAgIGFyZWFSaWdodCA9IHRoaXMud2lkdGggLSAzNjtcbiAgICAgIGFyZWFUb3AgPSA4MjtcbiAgICAgIGFyZWFCb3R0b20gPSB0aGlzLmhlaWdodCAtIDE2MDtcbiAgICB9XG5cbiAgICBjb25zdCB1c2FibGVXID0gTWF0aC5tYXgoMTgwLCBhcmVhUmlnaHQgLSBhcmVhTGVmdCk7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDE1MCwgYXJlYUJvdHRvbSAtIGFyZWFUb3ApO1xuXG4gICAgY29uc3QgcnVuZ1cgPSBpc1BvcnRyYWl0XG4gICAgICA/IE1hdGgubWluKHVzYWJsZVcgKiAwLjU4LCAyMjApXG4gICAgICA6IE1hdGgubWluKHVzYWJsZVcgKiAwLjM0LCAyNDApO1xuICAgIGNvbnN0IHJ1bmdIID0gaXNQb3J0cmFpdFxuICAgICAgPyBNYXRoLm1heCgzMiwgTWF0aC5taW4oNDgsIHVzYWJsZUggLyA3LjIpKVxuICAgICAgOiBNYXRoLm1heCgzOCwgTWF0aC5taW4oNTQsIHVzYWJsZUggLyA3LjApKTtcblxuICAgIHRoaXMucnVuZ1BvaW50cyA9IFJVTkdTLm1hcCgocnVuZywgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gaWR4IC8gKFJVTkdTLmxlbmd0aCAtIDEpOyAvLyAwID0gUnVuZyAxIChib3R0b20tbGVmdCksIDEgPSBSdW5nIDYgKHRvcC1yaWdodClcbiAgICAgIGNvbnN0IHggPSBpc1BvcnRyYWl0XG4gICAgICAgID8gYXJlYUxlZnQgKyBydW5nVyAqIDAuNSArIHQgKiBNYXRoLm1heCgxMCwgdXNhYmxlVyAtIHJ1bmdXKVxuICAgICAgICA6IGFyZWFMZWZ0ICsgcnVuZ1cgKiAwLjUyICsgdCAqIE1hdGgubWF4KDIwLCB1c2FibGVXIC0gcnVuZ1cgKiAxLjA0KTtcbiAgICAgIGNvbnN0IHkgPSBhcmVhQm90dG9tIC0gcnVuZ0ggKiAwLjU1IC0gdCAqIE1hdGgubWF4KDIwLCB1c2FibGVIIC0gcnVuZ0ggKiAxLjEpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgcnVuZ0lkOiBydW5nLmlkLFxuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB3aWR0aDogcnVuZ1csXG4gICAgICAgIGhlaWdodDogcnVuZ0gsXG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogTGFkZGVyUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICB0aGlzLmNvbXB1dGVMYWRkZXJHZW9tZXRyeShzdGF0ZS5zY3JlZW4pO1xuXG4gICAgLy8gMS4gRGVlcCBzcGFjZSBiYWNrZHJvcFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA2MGExNyc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgaWYgKHRoaXMuYmdJbWFnZSkge1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltYWdlLndpZHRoIC8gdGhpcy5iZ0ltYWdlLmhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdBc3BlY3QgPSB3IC8gaDtcbiAgICAgIGxldCBkcmF3VyA9IHc7XG4gICAgICBsZXQgZHJhd0ggPSBoO1xuICAgICAgbGV0IGRyYXdYID0gMDtcbiAgICAgIGxldCBkcmF3WSA9IDA7XG4gICAgICBpZiAodmlld0FzcGVjdCA+IGltZ0FzcGVjdCkge1xuICAgICAgICBkcmF3SCA9IHcgLyBpbWdBc3BlY3Q7XG4gICAgICAgIGRyYXdZID0gKGggLSBkcmF3SCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkcmF3VyA9IGggKiBpbWdBc3BlY3Q7XG4gICAgICAgIGRyYXdYID0gKHcgLSBkcmF3VykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC43MjtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltYWdlLCBkcmF3WCwgZHJhd1ksIGRyYXdXLCBkcmF3SCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSByYWRpYWwgdmlnbmV0dGUgZm9yIGNyaXNwIGNvbnRyYXN0XG4gICAgY29uc3QgdmlnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHcgKiAwLjU4LCBoICogMC40NSwgTWF0aC5taW4odywgaCkgKiAwLjEyLCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuOCk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgxNCwgMjQsIDUyLCAwLjEyKScpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNCwgNywgMTgsIDAuNzIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHZpZztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyAyLiBUd2lua2xpbmcgc3RhcmZpZWxkXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RhcnMpIHtcbiAgICAgIGNvbnN0IHR3aW5rbGUgPSAwLjQ1ICsgMC41NSAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiBzLnNwZWVkICsgcy5waGFzZSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjE1LCAyMzUsIDI1NSwgJHsocy5hbHBoYSAqIHR3aW5rbGUpLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMueCAqIHcsIHMueSAqIGgsIHMuciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyAzLiBEcmF3IGludGVybG9ja2luZyBjYWxpYnJhdGlvbiBjb25kdWl0cyBiZXR3ZWVuIGNvbnNlY3V0aXZlIHJ1bmdzXG4gICAgdGhpcy5kcmF3SW50ZXJsb2NraW5nQ29uZHVpdHMoc3RhdGUpO1xuXG4gICAgLy8gNC4gRHJhdyBFcnJvciBDYXNjYWRlIHNob2Nrd2F2ZXMgcmlwcGxpbmcgdXB3YXJkIVxuICAgIHRoaXMuZHJhd0Vycm9yQ2FzY2FkZVdhdmVzKHN0YXRlKTtcblxuICAgIC8vIDUuIERyYXcgdGhlIDYgTHVtaW5vdXMgQXNjZW5kaW5nIFJ1bmdzXG4gICAgdGhpcy5kcmF3UnVuZ3Moc3RhdGUpO1xuXG4gICAgLy8gNi4gRHJhdyBMaXZlIFNsaWRlciBCZWFjb24gYWxvbmcgdGhlIGxhZGRlciAoZHVyaW5nIGdhbWVwbGF5KVxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzdGF0ZS5hY3RpdmVUYXJnZXQpIHtcbiAgICAgIHRoaXMuZHJhd1NsaWRlckJlYWNvbihzdGF0ZSk7XG4gICAgfVxuXG4gICAgLy8gNy4gRHJhdyBjZWxlYnJhdG9yeSBwYXJ0aWNsZXNcbiAgICB0aGlzLmRyYXdQYXJ0aWNsZXMoc3RhdGUucGFydGljbGVzKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0ludGVybG9ja2luZ0NvbmR1aXRzKHN0YXRlOiBMYWRkZXJSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnJ1bmdQb2ludHMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5ydW5nUG9pbnRzW2ldO1xuICAgICAgY29uc3QgYiA9IHRoaXMucnVuZ1BvaW50c1tpICsgMV07XG4gICAgICBjb25zdCBydW5nQSA9IGdldFJ1bmdCeUlkKGEucnVuZ0lkKTtcbiAgICAgIGNvbnN0IHJ1bmdCID0gZ2V0UnVuZ0J5SWQoYi5ydW5nSWQpO1xuXG4gICAgICBjb25zdCBwYWlyS2V5ID0gYCR7YS5ydW5nSWR9LSR7Yi5ydW5nSWR9YDtcbiAgICAgIGNvbnN0IGlzQnJpZGdlZCA9IHN0YXRlLmJyaWRnZWRQYWlycy5oYXMocGFpcktleSk7XG4gICAgICBjb25zdCBpc1VubG9ja2VkID0gc3RhdGUudW5sb2NrZWRSdW5nID49IGIucnVuZ0lkIHx8IHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJztcblxuICAgICAgY3R4LnNhdmUoKTtcblxuICAgICAgLy8gQ3VydmVkIGFzY2VuZGluZyBlbmVyZ3kgcmFpbCBjb25uZWN0aW5nIHJ1bmcgaSB0byBydW5nIGkrMVxuICAgICAgY29uc3QgbWlkWCA9IChhLnggKyBiLngpICogMC41O1xuICAgICAgY29uc3QgbWlkWSA9IChhLnkgKyBiLnkpICogMC41O1xuXG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KGEueCwgYS55LCBiLngsIGIueSk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBydW5nQS5jb2xvcik7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCBydW5nQi5jb2xvcik7XG5cbiAgICAgIGlmIChpc0JyaWRnZWQpIHtcbiAgICAgICAgLy8gR29sZGVuL2x1bWlub3VzIGNhbGlicmF0ZWQgYnJpZGdlXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGdyYWQ7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSA0LjU7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjZmJiZjI0JztcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGEueCwgYS55KTtcbiAgICAgICAgY3R4LmxpbmVUbyhiLngsIGIueSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBGbG93aW5nIGNhbGlicmF0aW9uIHBob3RvbnMgYWxvbmcgdGhlIGJyaWRnZVxuICAgICAgICBjb25zdCBmbG93ID0gKHN0YXRlLnRpbWUgKiAwLjY1ICsgaSAqIDAuMjcpICUgMTtcbiAgICAgICAgY29uc3QgcHggPSBhLnggKyAoYi54IC0gYS54KSAqIGZsb3c7XG4gICAgICAgIGNvbnN0IHB5ID0gYS55ICsgKGIueSAtIGEueSkgKiBmbG93O1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZWYwOGEnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocHgsIHB5LCAzLjYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgICAvLyBTbWFsbCBBbmNob3IgbG9jayBkaWFtb25kIGF0IG1pZHBvaW50XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gODtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMGYxNzJhJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmYmJmMjQnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKG1pZFgsIG1pZFkgLSA3KTtcbiAgICAgICAgY3R4LmxpbmVUbyhtaWRYICsgNywgbWlkWSk7XG4gICAgICAgIGN0eC5saW5lVG8obWlkWCwgbWlkWSArIDcpO1xuICAgICAgICBjdHgubGluZVRvKG1pZFggLSA3LCBtaWRZKTtcbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBEYXNoZWQgdW5jYWxpYnJhdGVkIGNvbmR1aXRcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNVbmxvY2tlZCA/ICdyZ2JhKDE0OCwgMTk3LCAyNTUsIDAuMzUpJyA6ICdyZ2JhKDEwMCwgMTE2LCAxMzksIDAuMjIpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNl0pO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgICBjdHgubGluZVRvKGIueCwgYi55KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuXG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Vycm9yQ2FzY2FkZVdhdmVzKHN0YXRlOiBMYWRkZXJSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGZvciAoY29uc3Qgd2F2ZSBvZiBzdGF0ZS5lcnJvcldhdmVzKSB7XG4gICAgICBjb25zdCBzdGFydElkeCA9IE1hdGgubWF4KDAsIHdhdmUuZnJvbVJ1bmcgLSAxKTtcbiAgICAgIGNvbnN0IHN0YXJ0UHQgPSB0aGlzLnJ1bmdQb2ludHNbc3RhcnRJZHhdO1xuICAgICAgY29uc3QgdG9wUHQgPSB0aGlzLnJ1bmdQb2ludHNbdGhpcy5ydW5nUG9pbnRzLmxlbmd0aCAtIDFdO1xuICAgICAgaWYgKCFzdGFydFB0IHx8ICF0b3BQdCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGZhZGUgPSBNYXRoLm1heCgwLCAxIC0gd2F2ZS5wcm9ncmVzcyk7XG4gICAgICBjdHguc2F2ZSgpO1xuXG4gICAgICAvLyBSaXBwbGUgY3JpbXNvbi9hbWJlciBzaG9ja3dhdmUgcmluZ3MgZXhwYW5kaW5nIGZyb20gbWlzY2FsaWJyYXRlZCBydW5nIHVwd2FyZFxuICAgICAgZm9yIChsZXQgaSA9IHN0YXJ0SWR4OyBpIDwgdGhpcy5ydW5nUG9pbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHB0ID0gdGhpcy5ydW5nUG9pbnRzW2ldO1xuICAgICAgICBjb25zdCBkZWxheSA9IChpIC0gc3RhcnRJZHgpICogMC4xMjtcbiAgICAgICAgY29uc3QgbG9jYWxQID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKHdhdmUucHJvZ3Jlc3MgLSBkZWxheSkgLyAwLjY1KSk7XG4gICAgICAgIGlmIChsb2NhbFAgPD0gMCB8fCBsb2NhbFAgPj0gMSkgY29udGludWU7XG5cbiAgICAgICAgY29uc3QgcmFkaXVzID0gMTggKyBsb2NhbFAgKiAoNTQgKyAoaSAtIHN0YXJ0SWR4KSAqIDE0KTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjQ0LCA2MywgOTQsICR7KCgxIC0gbG9jYWxQKSAqIDAuODUpLnRvRml4ZWQoMyl9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwdC54LCBwdC55LCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBKYWdnZWQgZXJyb3IgY2FzY2FkZSBib2x0IHNob290aW5nIHVwd2FyZCB0byB0aGUgdG9wIG9mIHRoZSBsYWRkZXJcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1MSwgMTEzLCAxMzMsICR7KGZhZGUgKiAwLjkpLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjZjQzZjVlJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTY7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHN0YXJ0UHQueCwgc3RhcnRQdC55KTtcbiAgICAgIGZvciAobGV0IGkgPSBzdGFydElkeCArIDE7IGkgPCB0aGlzLnJ1bmdQb2ludHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgcHJldiA9IHRoaXMucnVuZ1BvaW50c1tpIC0gMV07XG4gICAgICAgIGNvbnN0IGN1cnIgPSB0aGlzLnJ1bmdQb2ludHNbaV07XG4gICAgICAgIGNvbnN0IGppdHRlclggPSBNYXRoLnNpbihzdGF0ZS50aW1lICogNDIgKyBpICogMykgKiA4ICogZmFkZTtcbiAgICAgICAgY29uc3Qgaml0dGVyWSA9IE1hdGguY29zKHN0YXRlLnRpbWUgKiAzNiArIGkgKiAyKSAqIDUgKiBmYWRlO1xuICAgICAgICBjdHgubGluZVRvKChwcmV2LnggKyBjdXJyLngpICogMC41ICsgaml0dGVyWCwgKHByZXYueSArIGN1cnIueSkgKiAwLjUgKyBqaXR0ZXJZKTtcbiAgICAgICAgY3R4LmxpbmVUbyhjdXJyLngsIGN1cnIueSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1J1bmdzKHN0YXRlOiBMYWRkZXJSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IGlzTmFycm93ID0gdGhpcy53aWR0aCA8IDY0MDtcblxuICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5ydW5nUG9pbnRzKSB7XG4gICAgICBjb25zdCBydW5nID0gZ2V0UnVuZ0J5SWQocHQucnVuZ0lkKTtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzdGF0ZS5zZWxlY3RlZFJ1bmcgPT09IHJ1bmcuaWQ7XG4gICAgICBjb25zdCBpc1RhcmdldEJyaWRnZSA9XG4gICAgICAgIHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmXG4gICAgICAgIHN0YXRlLmFjdGl2ZVRhcmdldD8uaXNBbmNob3IgJiZcbiAgICAgICAgKHN0YXRlLmFjdGl2ZVRhcmdldC52YWxpZFJ1bmcgPT09IHJ1bmcuaWQgfHwgc3RhdGUuYWN0aXZlVGFyZ2V0LmJyaWRnZVJ1bmcgPT09IHJ1bmcuaWQpICYmXG4gICAgICAgIGlzU2VsZWN0ZWQ7XG4gICAgICBjb25zdCBjYWxpYnJhdGVkT25SdW5nID0gc3RhdGUuY2FsaWJyYXRlZFJlY29yZHMuZmlsdGVyKChyKSA9PiByLnJ1bmdJZCA9PT0gcnVuZy5pZCk7XG4gICAgICBjb25zdCBpc0NhbGlicmF0ZWQgPSBjYWxpYnJhdGVkT25SdW5nLmxlbmd0aCA+IDA7XG4gICAgICBjb25zdCBpc1VubG9ja2VkID0gc3RhdGUuc2NyZWVuID09PSAndGl0bGUnIHx8IHJ1bmcuaWQgPD0gc3RhdGUudW5sb2NrZWRSdW5nIHx8IGlzU2VsZWN0ZWQ7XG5cbiAgICAgIGNvbnN0IHgwID0gcHQueCAtIHB0LndpZHRoICogMC41O1xuICAgICAgY29uc3QgeTAgPSBwdC55IC0gcHQuaGVpZ2h0ICogMC41O1xuICAgICAgY29uc3QgcmFkaXVzID0gMTI7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG5cbiAgICAgIC8vIEZlZWRiYWNrIGdsb3cgaWYgdGhpcyBydW5nIGp1c3Qgc3VjY2VlZGVkIG9yIGVycm9yZWRcbiAgICAgIGxldCBib3JkZXJDb2xvciA9IGlzU2VsZWN0ZWRcbiAgICAgICAgPyBydW5nLmNvbG9yXG4gICAgICAgIDogaXNDYWxpYnJhdGVkXG4gICAgICAgICAgPyBydW5nLmNvbG9yXG4gICAgICAgICAgOiBpc1VubG9ja2VkXG4gICAgICAgICAgICA/ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuNDUpJ1xuICAgICAgICAgICAgOiAncmdiYSg3MSwgODUsIDEwNSwgMC4zNSknO1xuXG4gICAgICBpZiAoc3RhdGUucHVsc2VGZWVkYmFjay50aW1lciA+IDAgJiYgc3RhdGUucHVsc2VGZWVkYmFjay5ydW5nID09PSBydW5nLmlkKSB7XG4gICAgICAgIGlmIChzdGF0ZS5wdWxzZUZlZWRiYWNrLnR5cGUgPT09ICdlcnJvcicpIHtcbiAgICAgICAgICBib3JkZXJDb2xvciA9ICcjZjQzZjVlJztcbiAgICAgICAgfSBlbHNlIGlmIChzdGF0ZS5wdWxzZUZlZWRiYWNrLnR5cGUgPT09ICdzdWNjZXNzJykge1xuICAgICAgICAgIGJvcmRlckNvbG9yID0gJyNmZWYwOGEnO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEx1bWlub3VzIGhhbG8gZm9yIHNlbGVjdGVkIG9yIGNhbGlicmF0ZWQgcnVuZ3NcbiAgICAgIGlmIChpc1NlbGVjdGVkIHx8IGlzQ2FsaWJyYXRlZCB8fCBzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gaXNUYXJnZXRCcmlkZ2UgPyAnI2ZiYmYyNCcgOiBydW5nLmNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IGlzU2VsZWN0ZWQgPyAyMiA6IDEwO1xuICAgICAgfVxuXG4gICAgICAvLyBDYXJkIGJvZHlcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc1NlbGVjdGVkXG4gICAgICAgID8gJ3JnYmEoMTUsIDI4LCA1NiwgMC45NCknXG4gICAgICAgIDogaXNDYWxpYnJhdGVkXG4gICAgICAgICAgPyAncmdiYSgxMiwgMjIsIDQ0LCAwLjg4KSdcbiAgICAgICAgICA6ICdyZ2JhKDEwLCAxNiwgMzIsIDAuNzgpJztcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeDAsIHkwLCBwdC53aWR0aCwgcHQuaGVpZ2h0LCByYWRpdXMpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzU2VsZWN0ZWQgPyAyLjYgOiAxLjU7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBib3JkZXJDb2xvcjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgICAgLy8gTGVmdCBjb2xvciBhY2NlbnQgYmFyXG4gICAgICBjdHguZmlsbFN0eWxlID0gcnVuZy5jb2xvcjtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeDAgKyA0LCB5MCArIDUsIDQsIHB0LmhlaWdodCAtIDEwLCAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIFJ1bmcgaWNvbiBzcHJpdGVcbiAgICAgIGNvbnN0IGljb25LZXkgPSBydW5nLmljb25QYXRoLnNwbGl0KCcvJykucG9wKCk/LnJlcGxhY2UoJy5wbmcnLCAnJykgfHwgJyc7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLnNwcml0ZXNbaWNvbktleV07XG4gICAgICBjb25zdCBpY29uU2l6ZSA9IE1hdGgubWluKHB0LmhlaWdodCAtIDgsIGlzTmFycm93ID8gMzAgOiAzOCk7XG4gICAgICBpZiAoc3ByaXRlKSB7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGlzVW5sb2NrZWQgPyAxIDogMC40NTtcbiAgICAgICAgY3R4LmRyYXdJbWFnZShzcHJpdGUsIHgwICsgMTMsIHB0LnkgLSBpY29uU2l6ZSAqIDAuNSwgaWNvblNpemUsIGljb25TaXplKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gVGV4dCBsYWJlbHMgaW5zaWRlIHJ1bmcgcGxhdGVcbiAgICAgIGNvbnN0IHRleHRYID0geDAgKyAxOCArIGljb25TaXplO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzU2VsZWN0ZWQgPyAnI2ZmZmZmZicgOiBpc1VubG9ja2VkID8gJyNlMmU4ZjAnIDogJyM5NGEzYjgnO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7aXNOYXJyb3cgPyAxMS41IDogMTN9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgICBjdHguZmlsbFRleHQoXG4gICAgICAgIGAke3J1bmcuaWR9LiAke3J1bmcuc2hvcnROYW1lfWAsXG4gICAgICAgIHRleHRYLFxuICAgICAgICBwdC55IC0gKGlzTmFycm93ID8gNiA6IDgpXG4gICAgICApO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gcnVuZy5jb2xvcjtcbiAgICAgIGN0eC5mb250ID0gYDYwMCAke2lzTmFycm93ID8gOS41IDogMTAuNX1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgIGN0eC5maWxsVGV4dChydW5nLnNjYWxlTGFiZWwsIHRleHRYLCBwdC55ICsgKGlzTmFycm93ID8gOCA6IDkpKTtcblxuICAgICAgLy8gQ2FsaWJyYXRlZCBjaGVjayBwaXBzIG9uIHJpZ2h0IGVkZ2VcbiAgICAgIGlmIChjYWxpYnJhdGVkT25SdW5nLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgcGlwWCA9IHgwICsgcHQud2lkdGggLSAxNDtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMzRkMzk5JztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHBpcFgsIHB0LnksIDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMDQxMjFhJztcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDhweCBzYW5zLXNlcmlmJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHguZmlsbFRleHQoJ1x1MjcxMycsIHBpcFgsIHB0LnkgKyAwLjUpO1xuICAgICAgfVxuXG4gICAgICAvLyBNaWNyby1waHlzaWNzIHZpc3VhbGl6YXRpb24gb24gdGhlIHJpZ2h0IHNpZGUgb2YgdGhlIHNlbGVjdGVkIHJ1bmcgKGRlc2t0b3ApXG4gICAgICBpZiAoaXNTZWxlY3RlZCAmJiAhaXNOYXJyb3cpIHtcbiAgICAgICAgdGhpcy5kcmF3UnVuZ01pY3JvVmlzdWFsKHJ1bmcuaWQsIHgwICsgcHQud2lkdGggKyAxNCwgcHQueSwgcnVuZy5jb2xvciwgc3RhdGUudGltZSk7XG4gICAgICB9XG5cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UnVuZ01pY3JvVmlzdWFsKFxuICAgIHJ1bmdJZDogUnVuZ0lkLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIHRpbWU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5maWxsU3R5bGUgPSBjb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuODtcblxuICAgIGlmIChydW5nSWQgPT09IDEpIHtcbiAgICAgIC8vIEV4cGFuZGluZyByYWRhciBwaW5nIGFyY3NcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHAgPSAodGltZSAqIDAuOSArIGkgKiAwLjMzKSAlIDE7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9ICgxIC0gcCkgKiAwLjg1O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoY3gsIGN5LCA0ICsgcCAqIDIyLCAtMC43LCAwLjcpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChydW5nSWQgPT09IDIpIHtcbiAgICAgIC8vIFBhcmFsbGF4IHRyaWFuZ2xlIHdpdGggb3NjaWxsYXRpbmcgRWFydGggb3JiaXRcbiAgICAgIGNvbnN0IGV4ID0gY3ggKyBNYXRoLnNpbih0aW1lICogMi40KSAqIDEwO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhleCwgY3kgKyAxMik7XG4gICAgICBjdHgubGluZVRvKGN4ICsgMTIsIGN5IC0gMTIpO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIDEyIC0gKGV4IC0gY3gpICogMC4yNSwgY3kgLSAxMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGV4LCBjeSArIDEyLCAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH0gZWxzZSBpZiAocnVuZ0lkID09PSAzKSB7XG4gICAgICAvLyBNYWluIHNlcXVlbmNlIGRpYWdvbmFsIHN0YXIgZG90c1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA1OyBpKyspIHtcbiAgICAgICAgY29uc3QgdCA9IGkgLyA0O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoY3ggKyB0ICogMjIsIGN5IC0gMTAgKyB0ICogMjAsIDIuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocnVuZ0lkID09PSA0KSB7XG4gICAgICAvLyBQdWxzYXRpbmcgQ2VwaGVpZCBsaWdodCBjdXJ2ZVxuICAgICAgY29uc3QgcHVsc2UgPSA1ICsgTWF0aC5zaW4odGltZSAqIDQpICogMy41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCArIDEwLCBjeSwgcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3ggKyAxMCwgY3ksIHB1bHNlICogMC40NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2UgaWYgKHJ1bmdJZCA9PT0gNSkge1xuICAgICAgLy8gU3VwZXJub3ZhIHN0YXJidXJzdCByYXlzXG4gICAgICBjb25zdCBzID0gOCArIE1hdGguc2luKHRpbWUgKiA1KSAqIDM7XG4gICAgICBmb3IgKGxldCBhID0gMDsgYSA8IDg7IGErKykge1xuICAgICAgICBjb25zdCBhbmcgPSAoYSAqIE1hdGguUEkpIC8gNCArIHRpbWUgKiAwLjQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhjeCArIDEwLCBjeSk7XG4gICAgICAgIGN0eC5saW5lVG8oY3ggKyAxMCArIE1hdGguY29zKGFuZykgKiBzLCBjeSArIE1hdGguc2luKGFuZykgKiBzKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocnVuZ0lkID09PSA2KSB7XG4gICAgICAvLyBTdHJldGNoaW5nIHJlZHNoaWZ0ZWQgbGlnaHQgd2F2ZVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgeCA9IDA7IHggPD0gMjg7IHggKz0gMikge1xuICAgICAgICBjb25zdCBmcmVxID0gMC43IC0gKHggLyAyOCkgKiAwLjQyO1xuICAgICAgICBjb25zdCB5ID0gTWF0aC5zaW4oeCAqIGZyZXEgLSB0aW1lICogNSkgKiA2O1xuICAgICAgICBpZiAoeCA9PT0gMCkgY3R4Lm1vdmVUbyhjeCArIHgsIGN5ICsgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhjeCArIHgsIGN5ICsgeSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NsaWRlckJlYWNvbihzdGF0ZTogTGFkZGVyUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBub3JtID0gTWF0aC5tYXgoXG4gICAgICAwLFxuICAgICAgTWF0aC5taW4oMSwgKHN0YXRlLnNsaWRlckxvZ0x5IC0gTUlOX0xPR19MWSkgLyAoTUFYX0xPR19MWSAtIE1JTl9MT0dfTFkpKVxuICAgICk7XG5cbiAgICAvLyBJbnRlcnBvbGF0ZSBiZWFjb24gcG9zaXRpb24gc21vb3RobHkgYWxvbmcgdGhlIGxhZGRlciBzcGluZVxuICAgIGNvbnN0IHNlZ0Zsb2F0ID0gbm9ybSAqICh0aGlzLnJ1bmdQb2ludHMubGVuZ3RoIC0gMSk7XG4gICAgY29uc3QgaWR4ID0gTWF0aC5taW4odGhpcy5ydW5nUG9pbnRzLmxlbmd0aCAtIDIsIE1hdGguZmxvb3Ioc2VnRmxvYXQpKTtcbiAgICBjb25zdCBmcmFjID0gc2VnRmxvYXQgLSBpZHg7XG4gICAgY29uc3QgYSA9IHRoaXMucnVuZ1BvaW50c1tpZHhdO1xuICAgIGNvbnN0IGIgPSB0aGlzLnJ1bmdQb2ludHNbaWR4ICsgMV07XG4gICAgaWYgKCFhIHx8ICFiKSByZXR1cm47XG5cbiAgICBjb25zdCBieCA9IGEueCArIChiLnggLSBhLngpICogZnJhYztcbiAgICBjb25zdCBieSA9IGEueSArIChiLnkgLSBhLnkpICogZnJhYztcbiAgICBjb25zdCBydW5nID0gZ2V0UnVuZ0J5SWQoc3RhdGUuc2VsZWN0ZWRSdW5nKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gUHVsc2luZyBjcm9zc2hhaXIgcmV0aWNsZSBzaG93aW5nIGV4YWN0IHNsaWRlciBwb3NpdGlvbiBvbiB0aGUgbGFkZGVyXG4gICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4oc3RhdGUudGltZSAqIDYpICogMC4xNDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gcnVuZy5jb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGJ4LCBieSwgMTAgKiBwdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBydW5nLmNvbG9yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGJ4LCBieSwgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBTbWFsbCBjcmlzcCBkaXN0YW5jZSBwaWxsIGZsb2F0aW5nIGFib3ZlIGJlYWNvblxuICAgIGNvbnN0IGRpc3RMYWJlbCA9IGZvcm1hdExvZ0x5KHN0YXRlLnNsaWRlckxvZ0x5KTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY29uc3QgdGV4dFcgPSBjdHgubWVhc3VyZVRleHQoZGlzdExhYmVsKS53aWR0aDtcbiAgICBjb25zdCBwaWxsVyA9IHRleHRXICsgMTQ7XG4gICAgY29uc3QgcGlsbEggPSAyMDtcbiAgICBjb25zdCBwaWxsWCA9IGJ4IC0gcGlsbFcgKiAwLjU7XG4gICAgY29uc3QgcGlsbFkgPSBieSAtIDMyO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDcsIDEyLCAyOCwgMC45MiknO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgcGlsbFgsIHBpbGxZLCBwaWxsVywgcGlsbEgsIDYpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gcnVuZy5jb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoZGlzdExhYmVsLCBieCwgcGlsbFkgKyBwaWxsSCAqIDAuNSArIDAuNSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFydGljbGVzKHBhcnRpY2xlczogUGFydGljbGVbXSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBwIG9mIHBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSAqIGFscGhhLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHI6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCByYWQgPSBNYXRoLm1pbihyLCB3ICogMC41LCBoICogMC41KTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgcmFkLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcmFkKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcmFkKTtcbiAgICBjdHguYXJjVG8oeCwgeSArIGgsIHgsIHksIHJhZCk7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByYWQpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEdMT1NTQVJZX1RFUk1TLCBSVU5HUywgZm9ybWF0TG9nTHksIGdldFJ1bmdCeUlkIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7XG4gIENhbGlicmF0aW9uUmVjb3JkLFxuICBDb3NtaWNUYXJnZXQsXG4gIFBlcnNpc3RlbnRTdGF0cyxcbiAgUnVuZ0RlZmluaXRpb24sXG4gIFJ1bmdJZCxcbiAgVHV0b3JpYWxTdGVwLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2xpZGVySW5wdXQ6IChsb2dMeTogbnVtYmVyKSA9PiB2b2lkO1xuICBvblNlbGVjdFJ1bmdQaWxsOiAocnVuZ0lkOiBSdW5nSWQpID0+IHZvaWQ7XG4gIG9uTG9ja0NhbGlicmF0aW9uOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uT3Blbkdsb3NzYXJ5OiAoKSA9PiB2b2lkO1xuICBvbkNsb3NlR2xvc3Nhcnk6ICgpID0+IHZvaWQ7XG4gIG9uUGxheUFnYWluOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVVJIHtcbiAgcHJpdmF0ZSB0aXRsZVNjcmVlbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVCZXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVGl0bGVNdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvcEh1ZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUHJvZ3Jlc3M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRVbmNlcnRhaW50eTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQW5jaG9yczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3Nhcnk6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdGFyZ2V0Q2FyZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGFyZ2V0SWNvbjogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSB0YXJnZXRCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGFyZ2V0TmFtZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGFyZ2V0RGVzYzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGFyZ2V0Q2x1ZXM6IEhUTUxVTGlzdEVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tCYW5uZXI6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc2xpZGVyRG9jazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVySW5wdXQ6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVyRGlzdFJlYWRvdXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlclJ1bmdSZWFkb3V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBydW5nUGlsbHNDb250YWluZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJ1bmdQaWxsQnV0dG9uczogTWFwPFJ1bmdJZCwgSFRNTEJ1dHRvbkVsZW1lbnQ+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIGJ0bkxvY2s6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgd2l6YXJkTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpemFyZEV5ZWJyb3c6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpemFyZFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXphcmRCb2R5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXphcmRDYWxsb3V0czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkQWN0aW9uczogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnbG9zc2FyeUxpc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkNsb3NlR2xvc3Nhcnk6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc3VtbWFyeU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5UmFuazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeUJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1VbmNlcnRhaW50eTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtQW5jaG9yczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVJ1bmdzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QbGF5QWdhaW46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY2FsbGJhY2tzOiBVSUNhbGxiYWNrcztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFVJQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG5cbiAgICB0aGlzLnRpdGxlU2NyZWVuID0gdGhpcy5yZXEoJ3RpdGxlLXNjcmVlbicpO1xuICAgIHRoaXMudGl0bGVCZXN0ID0gdGhpcy5yZXEoJ3RpdGxlLWJlc3QtcmVjb3JkJyk7XG4gICAgdGhpcy5idG5TdGFydCA9IHRoaXMucmVxKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blRpdGxlTXV0ZSA9IHRoaXMucmVxKCdidG4tdGl0bGUtbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy50b3BIdWQgPSB0aGlzLnJlcSgndG9wLWh1ZCcpO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3MgPSB0aGlzLnJlcSgnaHVkLXByb2dyZXNzJyk7XG4gICAgdGhpcy5odWRTY29yZSA9IHRoaXMucmVxKCdodWQtc2NvcmUnKTtcbiAgICB0aGlzLmh1ZFVuY2VydGFpbnR5ID0gdGhpcy5yZXEoJ2h1ZC11bmNlcnRhaW50eScpO1xuICAgIHRoaXMuaHVkQW5jaG9ycyA9IHRoaXMucmVxKCdodWQtYW5jaG9ycycpO1xuICAgIHRoaXMuYnRuR2xvc3NhcnkgPSB0aGlzLnJlcSgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5NdXRlID0gdGhpcy5yZXEoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnRhcmdldENhcmQgPSB0aGlzLnJlcSgndGFyZ2V0LWNhcmQnKTtcbiAgICB0aGlzLnRhcmdldEljb24gPSB0aGlzLnJlcSgndGFyZ2V0LWljb24nKSBhcyBIVE1MSW1hZ2VFbGVtZW50O1xuICAgIHRoaXMudGFyZ2V0QmFkZ2UgPSB0aGlzLnJlcSgndGFyZ2V0LWJhZGdlJyk7XG4gICAgdGhpcy50YXJnZXROYW1lID0gdGhpcy5yZXEoJ3RhcmdldC1uYW1lJyk7XG4gICAgdGhpcy50YXJnZXREZXNjID0gdGhpcy5yZXEoJ3RhcmdldC1kZXNjJyk7XG4gICAgdGhpcy50YXJnZXRDbHVlcyA9IHRoaXMucmVxKCd0YXJnZXQtY2x1ZXMnKSBhcyBIVE1MVUxpc3RFbGVtZW50O1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIgPSB0aGlzLnJlcSgnZmVlZGJhY2stYmFubmVyJyk7XG5cbiAgICB0aGlzLnNsaWRlckRvY2sgPSB0aGlzLnJlcSgnc2xpZGVyLWRvY2snKTtcbiAgICB0aGlzLnNsaWRlcklucHV0ID0gdGhpcy5yZXEoJ2Rpc3RhbmNlLXNsaWRlcicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy5zbGlkZXJEaXN0UmVhZG91dCA9IHRoaXMucmVxKCdzbGlkZXItZGlzdGFuY2UtcmVhZG91dCcpO1xuICAgIHRoaXMuc2xpZGVyUnVuZ1JlYWRvdXQgPSB0aGlzLnJlcSgnc2xpZGVyLXJ1bmctcmVhZG91dCcpO1xuICAgIHRoaXMucnVuZ1BpbGxzQ29udGFpbmVyID0gdGhpcy5yZXEoJ3J1bmctcGlsbHMnKTtcbiAgICB0aGlzLmJ0bkxvY2sgPSB0aGlzLnJlcSgnYnRuLWxvY2snKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMud2l6YXJkTW9kYWwgPSB0aGlzLnJlcSgnd2l6YXJkLW1vZGFsJyk7XG4gICAgdGhpcy53aXphcmRFeWVicm93ID0gdGhpcy5yZXEoJ3dpemFyZC1leWVicm93Jyk7XG4gICAgdGhpcy53aXphcmRUaXRsZSA9IHRoaXMucmVxKCd3aXphcmQtdGl0bGUnKTtcbiAgICB0aGlzLndpemFyZEJvZHkgPSB0aGlzLnJlcSgnd2l6YXJkLWJvZHknKTtcbiAgICB0aGlzLndpemFyZENhbGxvdXRzID0gdGhpcy5yZXEoJ3dpemFyZC1jYWxsb3V0cycpO1xuICAgIHRoaXMud2l6YXJkQWN0aW9ucyA9IHRoaXMucmVxKCd3aXphcmQtYWN0aW9ucycpO1xuXG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsID0gdGhpcy5yZXEoJ2dsb3NzYXJ5LW1vZGFsJyk7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QgPSB0aGlzLnJlcSgnZ2xvc3NhcnktbGlzdCcpO1xuICAgIHRoaXMuYnRuQ2xvc2VHbG9zc2FyeSA9IHRoaXMucmVxKCdidG4tY2xvc2UtZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuc3VtbWFyeU1vZGFsID0gdGhpcy5yZXEoJ3N1bW1hcnktbW9kYWwnKTtcbiAgICB0aGlzLnN1bW1hcnlSYW5rID0gdGhpcy5yZXEoJ3N1bW1hcnktcmFuaycpO1xuICAgIHRoaXMuc3VtbWFyeUJvZHkgPSB0aGlzLnJlcSgnc3VtbWFyeS1ib2R5Jyk7XG4gICAgdGhpcy5zdW1TY29yZSA9IHRoaXMucmVxKCdzdW0tc2NvcmUnKTtcbiAgICB0aGlzLnN1bVVuY2VydGFpbnR5ID0gdGhpcy5yZXEoJ3N1bS11bmNlcnRhaW50eScpO1xuICAgIHRoaXMuc3VtQW5jaG9ycyA9IHRoaXMucmVxKCdzdW0tYW5jaG9ycycpO1xuICAgIHRoaXMuc3VtbWFyeVJ1bmdzID0gdGhpcy5yZXEoJ3N1bW1hcnktcnVuZ3MnKTtcbiAgICB0aGlzLmJ0blBsYXlBZ2FpbiA9IHRoaXMucmVxKCdidG4tcGxheS1hZ2FpbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5idWlsZFJ1bmdQaWxscygpO1xuICAgIHRoaXMuYnVpbGRHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXEoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgcmVxdWlyZWQgSFVEIGVsZW1lbnQ6ICMke2lkfWApO1xuICAgIHJldHVybiBlbDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRSdW5nUGlsbHMoKTogdm9pZCB7XG4gICAgdGhpcy5ydW5nUGlsbHNDb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBydW5nIG9mIFJVTkdTKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3J1bmctcGlsbC1idG4nO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYCR7cnVuZy5pZH0uICR7cnVuZy5zaG9ydE5hbWV9YDtcbiAgICAgIGJ0bi5zdHlsZS5ib3JkZXJDb2xvciA9IHJ1bmcuY29sb3I7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdFJ1bmdQaWxsKHJ1bmcuaWQpKTtcbiAgICAgIHRoaXMucnVuZ1BpbGxzQ29udGFpbmVyLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB0aGlzLnJ1bmdQaWxsQnV0dG9ucy5zZXQocnVuZy5pZCwgYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIEdMT1NTQVJZX1RFUk1TKSB7XG4gICAgICBjb25zdCBkaXYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGRpdi5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbSc7XG4gICAgICBjb25zdCBydW5nVGFnID0gaXRlbS5ydW5nSWQgPyBgIFx1MjAyMiBSdW5nICR7aXRlbS5ydW5nSWR9YCA6ICcnO1xuICAgICAgZGl2LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2l0ZW0udGVybX08c3BhbiBzdHlsZT1cImNvbG9yOiM5NGEzYjg7Zm9udC1zaXplOjExcHg7Zm9udC13ZWlnaHQ6NDAwXCI+JHtydW5nVGFnfTwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7aXRlbS5wbGFpbkRlZmluaXRpb259PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1leFwiPkV4YW1wbGU6ICR7aXRlbS5leGFtcGxlfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmFwcGVuZENoaWxkKGRpdik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuVGl0bGVNdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVNdXRlKCkpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgICB0aGlzLmJ0bkdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25PcGVuR2xvc3NhcnkoKSk7XG4gICAgdGhpcy5idG5DbG9zZUdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25DbG9zZUdsb3NzYXJ5KCkpO1xuICAgIHRoaXMuYnRuUGxheUFnYWluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25QbGF5QWdhaW4oKSk7XG4gICAgdGhpcy5idG5Mb2NrLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25Mb2NrQ2FsaWJyYXRpb24oKSk7XG5cbiAgICB0aGlzLnNsaWRlcklucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgdmFsID0gcGFyc2VGbG9hdCh0aGlzLnNsaWRlcklucHV0LnZhbHVlKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2xpZGVySW5wdXQodmFsKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93VGl0bGUoc3RhdHM6IFBlcnNpc3RlbnRTdGF0cyk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50YXJnZXRDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2xpZGVyRG9jay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLndpemFyZE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIGlmIChzdGF0cy5jb21wbGV0aW9ucyA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50aXRsZUJlc3QudGV4dENvbnRlbnQgPSBgQmVzdCBTY29yZTogJHtzdGF0cy5iZXN0U2NvcmV9IFx1MjAyMiBCZXN0IENhc2NhZGUgRXJyb3I6IFx1MDBCMSR7c3RhdHMubG93ZXN0VW5jZXJ0YWludHkudG9GaXhlZCgxKX0lYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aXRsZUJlc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNob3dQbGF5aW5nKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50YXJnZXRDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2xpZGVyRG9jay5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVNdXRlQnV0dG9uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQXVkaW86IE9GRicgOiAnQXVkaW86IE9OJztcbiAgICB0aGlzLmJ0blRpdGxlTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kOiBPRkYnIDogJ1NvdW5kOiBPTic7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlVGVsZW1ldHJ5KFxuICAgIHRhcmdldEluZGV4OiBudW1iZXIsXG4gICAgdG90YWxUYXJnZXRzOiBudW1iZXIsXG4gICAgc2NvcmU6IG51bWJlcixcbiAgICB1bmNlcnRhaW50eTogbnVtYmVyLFxuICAgIGFuY2hvcnNCcmlkZ2VkOiBudW1iZXIsXG4gICAgdG90YWxBbmNob3JzOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5odWRQcm9ncmVzcy50ZXh0Q29udGVudCA9IGAke01hdGgubWluKHRhcmdldEluZGV4ICsgMSwgdG90YWxUYXJnZXRzKX0gLyAke3RvdGFsVGFyZ2V0c31gO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBzY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMuaHVkVW5jZXJ0YWludHkudGV4dENvbnRlbnQgPSBgXHUwMEIxJHt1bmNlcnRhaW50eS50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuaHVkVW5jZXJ0YWludHkuY2xhc3NOYW1lID1cbiAgICAgIHVuY2VydGFpbnR5ID4gMTJcbiAgICAgICAgPyAnc3RhdC12YWx1ZSB3YXJuJ1xuICAgICAgICA6IHVuY2VydGFpbnR5ID4gNVxuICAgICAgICAgID8gJ3N0YXQtdmFsdWUgZ29sZCdcbiAgICAgICAgICA6ICdzdGF0LXZhbHVlIGdvb2QnO1xuICAgIHRoaXMuaHVkQW5jaG9ycy50ZXh0Q29udGVudCA9IGAke2FuY2hvcnNCcmlkZ2VkfSAvICR7dG90YWxBbmNob3JzfWA7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlVGFyZ2V0Q2FyZCh0YXJnZXQ6IENvc21pY1RhcmdldCk6IHZvaWQge1xuICAgIHRoaXMudGFyZ2V0Q2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdhbmNob3ItbW9kZScsIHRhcmdldC5pc0FuY2hvcik7XG4gICAgdGhpcy50YXJnZXRJY29uLnNyYyA9IGBhc3NldHMvc3ByaXRlcy8ke3RhcmdldC5pY29uS2V5fS5wbmdgO1xuICAgIHRoaXMudGFyZ2V0QmFkZ2UudGV4dENvbnRlbnQgPSB0YXJnZXQuY2F0ZWdvcnlMYWJlbDtcbiAgICB0aGlzLnRhcmdldE5hbWUudGV4dENvbnRlbnQgPSB0YXJnZXQubmFtZTtcbiAgICB0aGlzLnRhcmdldERlc2MudGV4dENvbnRlbnQgPSB0YXJnZXQuZGVzY3JpcHRpb247XG5cbiAgICB0aGlzLnRhcmdldENsdWVzLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgY2x1ZSBvZiB0YXJnZXQuY2x1ZXMpIHtcbiAgICAgIGNvbnN0IGxpID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnbGknKTtcbiAgICAgIGxpLmNsYXNzTmFtZSA9ICdjbHVlLWl0ZW0nO1xuICAgICAgbGkudGV4dENvbnRlbnQgPSBjbHVlO1xuICAgICAgdGhpcy50YXJnZXRDbHVlcy5hcHBlbmRDaGlsZChsaSk7XG4gICAgfVxuXG4gICAgdGhpcy5jbGVhckZlZWRiYWNrKCk7XG4gICAgdGhpcy5idG5Mb2NrLnRleHRDb250ZW50ID0gdGFyZ2V0LmlzQW5jaG9yID8gJ0xPQ0sgQU5DSE9SIEJSSURHRScgOiAnTE9DSyBDQUxJQlJBVElPTic7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlU2xpZGVyUmVhZG91dChsb2dMeTogbnVtYmVyLCBzZWxlY3RlZFJ1bmc6IFJ1bmdJZCk6IHZvaWQge1xuICAgIHRoaXMuc2xpZGVySW5wdXQudmFsdWUgPSBsb2dMeS50b0ZpeGVkKDIpO1xuICAgIGNvbnN0IHJ1bmcgPSBnZXRSdW5nQnlJZChzZWxlY3RlZFJ1bmcpO1xuICAgIHRoaXMuc2xpZGVyRGlzdFJlYWRvdXQudGV4dENvbnRlbnQgPSBmb3JtYXRMb2dMeShsb2dMeSk7XG4gICAgdGhpcy5zbGlkZXJSdW5nUmVhZG91dC50ZXh0Q29udGVudCA9IHJ1bmcubmFtZTtcbiAgICB0aGlzLnNsaWRlclJ1bmdSZWFkb3V0LnN0eWxlLmNvbG9yID0gcnVuZy5jb2xvcjtcblxuICAgIGZvciAoY29uc3QgW2lkLCBidG5dIG9mIHRoaXMucnVuZ1BpbGxCdXR0b25zLmVudHJpZXMoKSkge1xuICAgICAgY29uc3QgciA9IGdldFJ1bmdCeUlkKGlkKTtcbiAgICAgIGNvbnN0IGlzQWN0aXZlID0gaWQgPT09IHNlbGVjdGVkUnVuZztcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBpc0FjdGl2ZSk7XG4gICAgICBidG4uc3R5bGUuYmFja2dyb3VuZCA9IGlzQWN0aXZlID8gci5jb2xvciA6ICdyZ2JhKDE1LCAyMywgNDIsIDAuODUpJztcbiAgICAgIGJ0bi5zdHlsZS5ib3JkZXJDb2xvciA9IGlzQWN0aXZlID8gJyNmZmZmZmYnIDogci5jb2xvcjtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0ZlZWRiYWNrKHR5cGU6ICdzdWNjZXNzJyB8ICdlcnJvcicsIHRpdGxlOiBzdHJpbmcsIG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NOYW1lID0gYGZlZWRiYWNrLWJhbm5lciAke3R5cGV9YDtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmlubmVySFRNTCA9IGA8c3Ryb25nPiR7dGl0bGV9PC9zdHJvbmc+JHttZXNzYWdlfWA7XG4gIH1cblxuICBwdWJsaWMgY2xlYXJGZWVkYmFjaygpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTmFtZSA9ICdmZWVkYmFjay1iYW5uZXIgaGlkZGVuJztcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmlubmVySFRNTCA9ICcnO1xuICB9XG5cbiAgcHVibGljIHNldExvY2tCdXR0b25Nb2RlKG1vZGU6ICdsb2NrJyB8ICduZXh0JywgaXNBbmNob3IgPSBmYWxzZSk6IHZvaWQge1xuICAgIGlmIChtb2RlID09PSAnbmV4dCcpIHtcbiAgICAgIHRoaXMuYnRuTG9jay50ZXh0Q29udGVudCA9ICdORVhUIFRBUkdFVCBcdTIxOTInO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJ0bkxvY2sudGV4dENvbnRlbnQgPSBpc0FuY2hvciA/ICdMT0NLIEFOQ0hPUiBCUklER0UnIDogJ0xPQ0sgQ0FMSUJSQVRJT04nO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2V0R2FtZXBsYXlIdWRWaXNpYmxlKHZpc2libGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRvcEh1ZC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhdmlzaWJsZSk7XG4gICAgdGhpcy50YXJnZXRDYXJkLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF2aXNpYmxlKTtcbiAgICB0aGlzLnNsaWRlckRvY2suY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXZpc2libGUpO1xuICB9XG5cbiAgcHVibGljIHNob3dUdXRvcmlhbFN0ZXAoXG4gICAgc3RlcDogVHV0b3JpYWxTdGVwLFxuICAgIHN0ZXBJbmRleDogbnVtYmVyLFxuICAgIHRvdGFsU3RlcHM6IG51bWJlcixcbiAgICBvbk5leHQ6ICgpID0+IHZvaWQsXG4gICAgb25Ta2lwOiAoKSA9PiB2b2lkXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc2V0R2FtZXBsYXlIdWRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLndpemFyZEV5ZWJyb3cudGV4dENvbnRlbnQgPSBzdGVwLmJhZGdlO1xuICAgIHRoaXMud2l6YXJkVGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgIHRoaXMud2l6YXJkQm9keS50ZXh0Q29udGVudCA9IHN0ZXAuYm9keTtcblxuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGNvbnN0IGNvbnRyb2xzVGlwID0gaXNDb2Fyc2VcbiAgICAgID8gJ1RvdWNoIENvbnRyb2xzOiBEcmFnIHRoZSBib3R0b20gc2xpZGVyIG9yIHRhcCBhbnkgcnVuZyBvbiB0aGUgbGFkZGVyLCB0aGVuIHRhcCBMT0NLIENBTElCUkFUSU9OLidcbiAgICAgIDogJ0NvbnRyb2xzOiBEcmFnIHRoZSBib3R0b20gc2xpZGVyLCBjbGljayBhbnkgcnVuZywgb3IgdXNlIExlZnQvUmlnaHQgYXJyb3dzICsgU3BhY2UgdG8gbG9jay4nO1xuXG4gICAgdGhpcy53aXphcmRDYWxsb3V0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiY2FsbG91dC1ib3ggdG9vbFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsbG91dC10aXRsZVwiPkhPVyBUTyBQTEFZPC9kaXY+XG4gICAgICAgIDxkaXY+JHtjb250cm9sc1RpcH08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLndpemFyZEFjdGlvbnMuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBjb25zdCBza2lwQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgc2tpcEJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgc2tpcEJ0bi5jbGFzc05hbWUgPSAnYnRuLXNlY29uZGFyeSc7XG4gICAgc2tpcEJ0bi50ZXh0Q29udGVudCA9ICdTa2lwIFR1dG9yaWFsJztcbiAgICBza2lwQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb25Ta2lwKTtcbiAgICB0aGlzLndpemFyZEFjdGlvbnMuYXBwZW5kQ2hpbGQoc2tpcEJ0bik7XG5cbiAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgbmV4dEJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgbmV4dEJ0bi5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSBzdGVwSW5kZXggKyAxIDwgdG90YWxTdGVwcyA/ICdORVhUIFNURVAgXHUyMTkyJyA6ICdCRUdJTiBNSVNTSU9OJztcbiAgICBuZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgb25OZXh0KTtcbiAgICB0aGlzLndpemFyZEFjdGlvbnMuYXBwZW5kQ2hpbGQobmV4dEJ0bik7XG5cbiAgICB0aGlzLndpemFyZE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dSdW5nV2l6YXJkKHJ1bmc6IFJ1bmdEZWZpbml0aW9uLCBpc0FuY2hvckludHJvOiBib29sZWFuLCBvbkNvbnRpbnVlOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5zZXRHYW1lcGxheUh1ZFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMud2l6YXJkRXllYnJvdy50ZXh0Q29udGVudCA9IGlzQW5jaG9ySW50cm9cbiAgICAgID8gYEFOQ0hPUiBCUklER0UgXHUyMDIyIFJVTkcgJHtydW5nLmlkfSBVTkxPQ0tFRGBcbiAgICAgIDogYE5FVyBSVU5HIFVOTE9DS0VEIFx1MjAyMiAke3J1bmcuc2NhbGVMYWJlbH1gO1xuICAgIHRoaXMud2l6YXJkVGl0bGUudGV4dENvbnRlbnQgPSBydW5nLm5hbWU7XG4gICAgdGhpcy53aXphcmRCb2R5LnRleHRDb250ZW50ID0gcnVuZy53aXphcmRTdW1tYXJ5O1xuXG4gICAgdGhpcy53aXphcmRDYWxsb3V0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiY2FsbG91dC1ib3hcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbGxvdXQtdGl0bGVcIj5IT1cgSVQgSU5URVJMT0NLUzwvZGl2PlxuICAgICAgICA8ZGl2PiR7cnVuZy5pbnRlcmxvY2tOb3RlfTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2FsbG91dC1ib3ggdG9vbFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FsbG91dC10aXRsZVwiPlJFQUwtV09STEQgT0JTRVJWQVRPUlkgVE9PTDwvZGl2PlxuICAgICAgICA8ZGl2PiR7cnVuZy5yZWFsV29ybGRUb29sfTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2FsbG91dC1ib3ggdm9jYWJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhbGxvdXQtdGl0bGVcIj5LRVkgVEVSTTogJHtydW5nLnZvY2FiVGVybX08L2Rpdj5cbiAgICAgICAgPGRpdj4ke3J1bmcudm9jYWJEZWZpbml0aW9ufTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMud2l6YXJkQWN0aW9ucy5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBva0J0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIG9rQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICBva0J0bi5jbGFzc05hbWUgPSAnYnRuLXByaW1hcnknO1xuICAgIG9rQnRuLnRleHRDb250ZW50ID0gJ0dPVCBJVCBcdTIwMTQgQ0FMSUJSQVRFISc7XG4gICAgb2tCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBvbkNvbnRpbnVlKTtcbiAgICB0aGlzLndpemFyZEFjdGlvbnMuYXBwZW5kQ2hpbGQob2tCdG4pO1xuXG4gICAgdGhpcy53aXphcmRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlV2l6YXJkKCk6IHZvaWQge1xuICAgIHRoaXMud2l6YXJkTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zZXRHYW1lcGxheUh1ZFZpc2libGUodHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0dsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuc2V0R2FtZXBsYXlIdWRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgaGlkZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNldEdhbWVwbGF5SHVkVmlzaWJsZSh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93U3VtbWFyeShcbiAgICBzY29yZTogbnVtYmVyLFxuICAgIHVuY2VydGFpbnR5OiBudW1iZXIsXG4gICAgYW5jaG9yc0JyaWRnZWQ6IG51bWJlcixcbiAgICB0b3RhbEFuY2hvcnM6IG51bWJlcixcbiAgICByZWNvcmRzOiBDYWxpYnJhdGlvblJlY29yZFtdXG4gICk6IHZvaWQge1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudGFyZ2V0Q2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNsaWRlckRvY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy53aXphcmRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICBsZXQgcmFuayA9ICdTZW5pb3IgT2JzZXJ2YXRvcnkgTWV0cm9sb2dpc3QnO1xuICAgIGlmICh1bmNlcnRhaW50eSA8PSAyLjUgJiYgc2NvcmUgPj0gMTQwMCkge1xuICAgICAgcmFuayA9ICdNYXN0ZXIgQ29zbWljIENhcnRvZ3JhcGhlcic7XG4gICAgfSBlbHNlIGlmICh1bmNlcnRhaW50eSA+IDEwKSB7XG4gICAgICByYW5rID0gJ0FwcHJlbnRpY2UgQXN0cm9tZXRyaXN0JztcbiAgICB9XG5cbiAgICB0aGlzLnN1bW1hcnlSYW5rLnRleHRDb250ZW50ID0gcmFuaztcbiAgICB0aGlzLnN1bW1hcnlCb2R5LnRleHRDb250ZW50ID1cbiAgICAgIHVuY2VydGFpbnR5IDw9IDRcbiAgICAgICAgPyAnRXh0cmFvcmRpbmFyeSBwcmVjaXNpb24hIFlvdSBsb2NrZWQgZXZlcnkgb3ZlcmxhcHBpbmcgYW5jaG9yIGdhbGF4eSBhbmQgcHJldmVudGVkIG1lYXN1cmVtZW50IGVycm9ycyBmcm9tIGNhc2NhZGluZyBhY3Jvc3MgYmlsbGlvbnMgb2YgbGlnaHQteWVhcnMuJ1xuICAgICAgICA6ICdBbGwgNiBydW5ncyBvZiB0aGUgQ29zbWljIERpc3RhbmNlIExhZGRlciBhcmUgY2FsaWJyYXRlZCEgUmVjYWxpYnJhdGUgYWdhaW4gdG8gdGlnaHRlbiB5b3VyIENhc2NhZGUgVW5jZXJ0YWludHkgZXZlbiBjbG9zZXIgdG8gXHUwMEIxMS4wJS4nO1xuXG4gICAgdGhpcy5zdW1TY29yZS50ZXh0Q29udGVudCA9IHNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgdGhpcy5zdW1VbmNlcnRhaW50eS50ZXh0Q29udGVudCA9IGBcdTAwQjEke3VuY2VydGFpbnR5LnRvRml4ZWQoMSl9JWA7XG4gICAgdGhpcy5zdW1BbmNob3JzLnRleHRDb250ZW50ID0gYCR7YW5jaG9yc0JyaWRnZWR9IC8gJHt0b3RhbEFuY2hvcnN9YDtcblxuICAgIHRoaXMuc3VtbWFyeVJ1bmdzLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgcnVuZyBvZiBSVU5HUykge1xuICAgICAgY29uc3QgcnVuZ1JlY3MgPSByZWNvcmRzLmZpbHRlcigocikgPT4gci5ydW5nSWQgPT09IHJ1bmcuaWQpO1xuICAgICAgY29uc3QgbmFtZXMgPSBydW5nUmVjcy5tYXAoKHIpID0+IHIudGFyZ2V0TmFtZSkuam9pbignLCAnKSB8fCBydW5nLnN1YnRpdGxlO1xuICAgICAgY29uc3QgZGl2ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBkaXYuY2xhc3NOYW1lID0gJ3N1bW1hcnktcnVuZy1iYWRnZSc7XG4gICAgICBkaXYuc3R5bGUuYm9yZGVyTGVmdENvbG9yID0gcnVuZy5jb2xvcjtcbiAgICAgIGRpdi5pbm5lckhUTUwgPSBgPHN0cm9uZz4ke3J1bmcubmFtZX08L3N0cm9uZz48YnI+PHNwYW4gc3R5bGU9XCJjb2xvcjojOTRhM2I4O2ZvbnQtc2l6ZToxMXB4XCI+JHtuYW1lc308L3NwYW4+YDtcbiAgICAgIHRoaXMuc3VtbWFyeVJ1bmdzLmFwcGVuZENoaWxkKGRpdik7XG4gICAgfVxuXG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ29zbW9zQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIE1BWF9MT0dfTFksXG4gIE1JTl9MT0dfTFksXG4gIFJVTkdTLFxuICBUQVJHRVRTLFxuICBUVVRPUklBTF9TVEVQUyxcbiAgZ2V0UnVuZ0J5SWQsXG4gIGluZmVyUnVuZ0Zyb21Mb2dMeSxcbiAgaXNMb2dXaXRoaW5SdW5nLFxufSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgTGFkZGVyUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7XG4gIENhbGlicmF0aW9uUmVjb3JkLFxuICBDb3NtaWNUYXJnZXQsXG4gIEVycm9yQ2FzY2FkZVdhdmUsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBQYXJ0aWNsZSxcbiAgUGVyc2lzdGVudFN0YXRzLFxuICBSdW5nSWQsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IFNUQVRTX0tFWSA9ICdjb3NtaWNfZGlzdGFuY2VfbGFkZGVyX3N0YXRzX3YxJztcbmNvbnN0IERFRkFVTFRfU1RBVFM6IFBlcnNpc3RlbnRTdGF0cyA9IHtcbiAgYmVzdFNjb3JlOiAwLFxuICBsb3dlc3RVbmNlcnRhaW50eTogOTksXG4gIGNvbXBsZXRpb25zOiAwLFxuICB0dXRvcmlhbFNlZW46IGZhbHNlLFxufTtcblxuY2xhc3MgQ29zbWljRGlzdGFuY2VMYWRkZXJHYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBMYWRkZXJSZW5kZXJlcjtcbiAgcHJpdmF0ZSBhdWRpbzogQ29zbW9zQXVkaW87XG4gIHByaXZhdGUgdWk6IEdhbWVVSTtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcmFmSWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RUaW1lc3RhbXAgPSAwO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIC8vIEdhbWVwbGF5IHN0YXRlXG4gIHByaXZhdGUgdGFyZ2V0SW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGNhc2NhZGVVbmNlcnRhaW50eSA9IDEuMDsgLy8gSWRlYWwgYmFzZWxpbmUgXHUwMEIxMS4wJVxuICBwcml2YXRlIGF0dGVtcHRzT25DdXJyZW50ID0gMDtcbiAgcHJpdmF0ZSBhd2FpdGluZ05leHRUYXJnZXQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZFJ1bmc6IFJ1bmdJZCA9IDE7XG4gIHByaXZhdGUgc2VlblJ1bmdXaXphcmRzOiBTZXQ8UnVuZ0lkPiA9IG5ldyBTZXQoKTtcblxuICBwcml2YXRlIHNsaWRlckxvZ0x5ID0gLTUuMDtcbiAgcHJpdmF0ZSBzZWxlY3RlZFJ1bmc6IFJ1bmdJZCA9IDE7XG5cbiAgcHJpdmF0ZSBjYWxpYnJhdGVkUmVjb3JkczogQ2FsaWJyYXRpb25SZWNvcmRbXSA9IFtdO1xuICBwcml2YXRlIGJyaWRnZWRQYWlyczogU2V0PHN0cmluZz4gPSBuZXcgU2V0KCk7XG4gIHByaXZhdGUgZXJyb3JXYXZlczogRXJyb3JDYXNjYWRlV2F2ZVtdID0gW107XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcHVsc2VGZWVkYmFjazogeyB0eXBlOiAnbm9uZScgfCAnc3VjY2VzcycgfCAnZXJyb3InOyB0aW1lcjogbnVtYmVyOyBydW5nOiBSdW5nSWQgfSA9IHtcbiAgICB0eXBlOiAnbm9uZScsXG4gICAgdGltZXI6IDAsXG4gICAgcnVuZzogMSxcbiAgfTtcblxuICBwcml2YXRlIG1vZGFsT3BlbjogJ25vbmUnIHwgJ3R1dG9yaWFsJyB8ICd3aXphcmQnIHwgJ2dsb3NzYXJ5JyA9ICdub25lJztcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gIHByaXZhdGUgcGVyc2lzdGVudFN0YXRzOiBQZXJzaXN0ZW50U3RhdHMgPSB7IC4uLkRFRkFVTFRfU1RBVFMgfTtcbiAgcHJpdmF0ZSB0b3RhbEFuY2hvcnMgPSBUQVJHRVRTLmZpbHRlcigodCkgPT4gdC5pc0FuY2hvcikubGVuZ3RoO1xuXG4gIC8vIEdhbWVwYWQgcG9sbGluZyBkZWJvdW5jZVxuICBwcml2YXRlIGdhbWVwYWRQcmV2Q29uZmlybSA9IGZhbHNlO1xuICBwcml2YXRlIGdhbWVwYWRQcmV2R2xvc3NhcnkgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGFkZGVyLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgICBpZiAoIWNhbnZhcykgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNsYWRkZXItY2FudmFzIGVsZW1lbnQnKTtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcblxuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgTGFkZGVyUmVuZGVyZXIodGhpcy5jYW52YXMpO1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgQ29zbW9zQXVkaW8oKTtcbiAgICB0aGlzLnVpID0gbmV3IEdhbWVVSSh7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25TbGlkZXJJbnB1dDogKHZhbCkgPT4gdGhpcy5oYW5kbGVTbGlkZXJNb3ZlKHZhbCksXG4gICAgICBvblNlbGVjdFJ1bmdQaWxsOiAocnVuZ0lkKSA9PiB0aGlzLmhhbmRsZVNlbGVjdFJ1bmcocnVuZ0lkKSxcbiAgICAgIG9uTG9ja0NhbGlicmF0aW9uOiAoKSA9PiB0aGlzLmhhbmRsZVByaW1hcnlBY3Rpb24oKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy5oYW5kbGVUb2dnbGVNdXRlKCksXG4gICAgICBvbk9wZW5HbG9zc2FyeTogKCkgPT4gdGhpcy5vcGVuR2xvc3NhcnkoKSxcbiAgICAgIG9uQ2xvc2VHbG9zc2FyeTogKCkgPT4gdGhpcy5jbG9zZUdsb3NzYXJ5KCksXG4gICAgICBvblBsYXlBZ2FpbjogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZEdsb2JhbElucHV0cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMudWkudXBkYXRlTXV0ZUJ1dHRvbih0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgICAvLyBMb2FkIHNhdmVkIHN0YXRzLCBmb250cywgc3ByaXRlcywgYW5kIEJHTSBjb25jdXJyZW50bHlcbiAgICBjb25zdCBbc2F2ZWRdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbG9hZFN0YXRlPFBlcnNpc3RlbnRTdGF0cz4oU1RBVFNfS0VZLCBERUZBVUxUX1NUQVRTKS5jYXRjaCgoKSA9PiBERUZBVUxUX1NUQVRTKSxcbiAgICAgIHRoaXMucmVuZGVyZXIubG9hZEFzc2V0cygpLFxuICAgICAgdGhpcy5hdWRpby5wcmVsb2FkKCksXG4gICAgICBkb2N1bWVudC5mb250cz8ucmVhZHkuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKSxcbiAgICBdKTtcblxuICAgIHRoaXMucGVyc2lzdGVudFN0YXRzID0geyAuLi5ERUZBVUxUX1NUQVRTLCAuLi4oc2F2ZWQgfHwge30pIH07XG4gICAgdGhpcy51aS5zaG93VGl0bGUodGhpcy5wZXJzaXN0ZW50U3RhdHMpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRHbG9iYWxJbnB1dHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMucmVuZGVyZXIucmVzaXplKCkpO1xuXG4gICAgLy8gRGlyZWN0IHRhcC9jbGljayBvbiBhbnkgcnVuZyBvbiB0aGUgQ2FudmFzIGp1bXBzIHJpZ2h0IHRvIGl0XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZXYpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kYWxPcGVuICE9PSAnbm9uZScpIHJldHVybjtcbiAgICAgIGNvbnN0IGhpdFJ1bmcgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3RSdW5nKGV2LmNsaWVudFgsIGV2LmNsaWVudFkpO1xuICAgICAgaWYgKGhpdFJ1bmcpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVTZWxlY3RSdW5nKGhpdFJ1bmcpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXYpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZXYua2V5ID09PSAnRW50ZXInIHx8IGV2LmtleSA9PT0gJyAnKSkge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChldi5rZXkgPT09ICdtJyB8fCBldi5rZXkgPT09ICdNJykge1xuICAgICAgICB0aGlzLmhhbmRsZVRvZ2dsZU11dGUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgICBpZiAodGhpcy5tb2RhbE9wZW4gPT09ICdnbG9zc2FyeScpIHtcbiAgICAgICAgaWYgKGV2LmtleSA9PT0gJ0VzY2FwZScgfHwgZXYua2V5ID09PSAnZycgfHwgZXYua2V5ID09PSAnRycgfHwgZXYua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLm1vZGFsT3BlbiA9PT0gJ3R1dG9yaWFsJyB8fCB0aGlzLm1vZGFsT3BlbiA9PT0gJ3dpemFyZCcpIHtcbiAgICAgICAgaWYgKGV2LmtleSA9PT0gJ0VudGVyJyB8fCBldi5rZXkgPT09ICcgJyB8fCBldi5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmRpc21pc3NNb2RhbCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGV2LmtleSA9PT0gJ2cnIHx8IGV2LmtleSA9PT0gJ0cnKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKGV2LmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZXYua2V5ID09PSAnYScgfHwgZXYua2V5ID09PSAnQScpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5oYW5kbGVTbGlkZXJNb3ZlKE1hdGgubWF4KE1JTl9MT0dfTFksIHRoaXMuc2xpZGVyTG9nTHkgLSAwLjI1KSk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGV2LmtleSA9PT0gJ2QnIHx8IGV2LmtleSA9PT0gJ0QnKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuaGFuZGxlU2xpZGVyTW92ZShNYXRoLm1pbihNQVhfTE9HX0xZLCB0aGlzLnNsaWRlckxvZ0x5ICsgMC4yNSkpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPj0gJzEnICYmIGV2LmtleSA8PSAnNicpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5oYW5kbGVTZWxlY3RSdW5nKHBhcnNlSW50KGV2LmtleSwgMTApIGFzIFJ1bmdJZCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0VudGVyJyB8fCBldi5rZXkgPT09ICcgJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmhhbmRsZVByaW1hcnlBY3Rpb24oKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QWN0aXZlVGFyZ2V0KCk6IENvc21pY1RhcmdldCB8IG51bGwge1xuICAgIGlmICh0aGlzLnRhcmdldEluZGV4IDwgMCB8fCB0aGlzLnRhcmdldEluZGV4ID49IFRBUkdFVFMubGVuZ3RoKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gVEFSR0VUU1t0aGlzLnRhcmdldEluZGV4XTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVdpemFyZENoaW1lKCk7XG5cbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnRhcmdldEluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5jYXNjYWRlVW5jZXJ0YWludHkgPSAxLjA7XG4gICAgdGhpcy5hdHRlbXB0c09uQ3VycmVudCA9IDA7XG4gICAgdGhpcy5hd2FpdGluZ05leHRUYXJnZXQgPSBmYWxzZTtcbiAgICB0aGlzLnVubG9ja2VkUnVuZyA9IDE7XG4gICAgdGhpcy5zZWVuUnVuZ1dpemFyZHMuY2xlYXIoKTtcbiAgICB0aGlzLmNhbGlicmF0ZWRSZWNvcmRzID0gW107XG4gICAgdGhpcy5icmlkZ2VkUGFpcnMuY2xlYXIoKTtcbiAgICB0aGlzLmVycm9yV2F2ZXMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuc2xpZGVyTG9nTHkgPSAtNS4wO1xuICAgIHRoaXMuc2VsZWN0ZWRSdW5nID0gMTtcbiAgICB0aGlzLm1vZGFsT3BlbiA9ICdub25lJztcblxuICAgIHRoaXMudWkuc2hvd1BsYXlpbmcoKTtcbiAgICB0aGlzLnN5bmNIVUQoKTtcbiAgICB0aGlzLmxvYWRDdXJyZW50VGFyZ2V0KGZhbHNlKTtcblxuICAgIC8vIEJlZ2luIHdpdGggaW50ZXJhY3RpdmUgMy1zdGVwIG9uYm9hcmRpbmcgdHV0b3JpYWwgb24gZmlyc3QgdmlzaXQgKG9yIHN0YXJ0IHdpdGggUnVuZyAxIHdpemFyZClcbiAgICBpZiAoIXRoaXMucGVyc2lzdGVudFN0YXRzLnR1dG9yaWFsU2Vlbikge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gICAgICB0aGlzLnNob3dDdXJyZW50VHV0b3JpYWxTdGVwKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubWF5YmVUcmlnZ2VyUnVuZ1dpemFyZCgxLCBmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93Q3VycmVudFR1dG9yaWFsU3RlcCgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsT3BlbiA9ICd0dXRvcmlhbCc7XG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgIHRoaXMudWkuc2hvd1R1dG9yaWFsU3RlcChcbiAgICAgIHN0ZXAsXG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4LFxuICAgICAgVFVUT1JJQUxfU1RFUFMubGVuZ3RoLFxuICAgICAgKCkgPT4gdGhpcy5hZHZhbmNlVHV0b3JpYWwoKSxcbiAgICAgICgpID0+IHRoaXMuZmluaXNoVHV0b3JpYWwoKVxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlXaXphcmRDaGltZSgpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggKz0gMTtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJbmRleCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zaG93Q3VycmVudFR1dG9yaWFsU3RlcCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy5wZXJzaXN0ZW50U3RhdHMudHV0b3JpYWxTZWVuID0gdHJ1ZTtcbiAgICBzYXZlU3RhdGUoU1RBVFNfS0VZLCB0aGlzLnBlcnNpc3RlbnRTdGF0cykuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcbiAgICB0aGlzLnVpLmhpZGVXaXphcmQoKTtcbiAgICB0aGlzLm1vZGFsT3BlbiA9ICdub25lJztcbiAgICAvLyBJbW1lZGlhdGVseSBpbnRyb2R1Y2UgUnVuZyAxIChSYWRhciBSYW5naW5nKVxuICAgIHRoaXMubWF5YmVUcmlnZ2VyUnVuZ1dpemFyZCgxLCBmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIG1heWJlVHJpZ2dlclJ1bmdXaXphcmQocnVuZ0lkOiBSdW5nSWQsIGlzQW5jaG9yOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2VlblJ1bmdXaXphcmRzLmhhcyhydW5nSWQpKSByZXR1cm47XG4gICAgdGhpcy5zZWVuUnVuZ1dpemFyZHMuYWRkKHJ1bmdJZCk7XG4gICAgaWYgKHJ1bmdJZCA+IHRoaXMudW5sb2NrZWRSdW5nKSB7XG4gICAgICB0aGlzLnVubG9ja2VkUnVuZyA9IHJ1bmdJZDtcbiAgICB9XG4gICAgdGhpcy5tb2RhbE9wZW4gPSAnd2l6YXJkJztcbiAgICB0aGlzLmF1ZGlvLnBsYXlXaXphcmRDaGltZSgpO1xuICAgIGNvbnN0IHJ1bmcgPSBnZXRSdW5nQnlJZChydW5nSWQpO1xuICAgIHRoaXMudWkuc2hvd1J1bmdXaXphcmQocnVuZywgaXNBbmNob3IsICgpID0+IHtcbiAgICAgIHRoaXMudWkuaGlkZVdpemFyZCgpO1xuICAgICAgdGhpcy5tb2RhbE9wZW4gPSAnbm9uZSc7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlSdW5nU2VsZWN0KHJ1bmdJZCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRDdXJyZW50VGFyZ2V0KHRyaWdnZXJXaXphcmQgPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5nZXRBY3RpdmVUYXJnZXQoKTtcbiAgICBpZiAoIXRhcmdldCkge1xuICAgICAgdGhpcy5jb21wbGV0ZU1pc3Npb24oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5hdHRlbXB0c09uQ3VycmVudCA9IDA7XG4gICAgdGhpcy5hd2FpdGluZ05leHRUYXJnZXQgPSBmYWxzZTtcbiAgICBpZiAodGFyZ2V0LnZhbGlkUnVuZyA+IHRoaXMudW5sb2NrZWRSdW5nKSB7XG4gICAgICB0aGlzLnVubG9ja2VkUnVuZyA9IHRhcmdldC52YWxpZFJ1bmc7XG4gICAgfVxuICAgIHRoaXMudWkudXBkYXRlVGFyZ2V0Q2FyZCh0YXJnZXQpO1xuICAgIHRoaXMudWkuc2V0TG9ja0J1dHRvbk1vZGUoJ2xvY2snLCB0YXJnZXQuaXNBbmNob3IpO1xuICAgIHRoaXMuc3luY0hVRCgpO1xuXG4gICAgaWYgKHRyaWdnZXJXaXphcmQpIHtcbiAgICAgIHRoaXMubWF5YmVUcmlnZ2VyUnVuZ1dpemFyZCh0YXJnZXQudmFsaWRSdW5nLCB0YXJnZXQuaXNBbmNob3IpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlU2xpZGVyTW92ZShsb2dMeTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hd2FpdGluZ05leHRUYXJnZXQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zbGlkZXJMb2dMeSA9IE1hdGgubWF4KE1JTl9MT0dfTFksIE1hdGgubWluKE1BWF9MT0dfTFksIGxvZ0x5KSk7XG5cbiAgICAvLyBLZWVwIGN1cnJlbnQgc2VsZWN0ZWRSdW5nIGlmIHRoZSBzbGlkZXIgaXMgc3RpbGwgaW5zaWRlIGl0cyB2YWxpZCBvdmVybGFwcGluZyBiYW5kOyBvdGhlcndpc2UgaW5mZXJcbiAgICBpZiAoIWlzTG9nV2l0aGluUnVuZyh0aGlzLnNsaWRlckxvZ0x5LCB0aGlzLnNlbGVjdGVkUnVuZykpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRSdW5nID0gaW5mZXJSdW5nRnJvbUxvZ0x5KHRoaXMuc2xpZGVyTG9nTHkpO1xuICAgIH1cblxuICAgIGNvbnN0IG5vcm0gPSAodGhpcy5zbGlkZXJMb2dMeSAtIE1JTl9MT0dfTFkpIC8gKE1BWF9MT0dfTFkgLSBNSU5fTE9HX0xZKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTbGlkZXJUaWNrKG5vcm0pO1xuICAgIHRoaXMudWkudXBkYXRlU2xpZGVyUmVhZG91dCh0aGlzLnNsaWRlckxvZ0x5LCB0aGlzLnNlbGVjdGVkUnVuZyk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVNlbGVjdFJ1bmcocnVuZ0lkOiBSdW5nSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmF3YWl0aW5nTmV4dFRhcmdldCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNlbGVjdGVkUnVuZyA9IHJ1bmdJZDtcbiAgICBjb25zdCBydW5nID0gZ2V0UnVuZ0J5SWQocnVuZ0lkKTtcblxuICAgIC8vIElmIHNsaWRlciBpcyBvdXRzaWRlIHRoaXMgcnVuZydzIHZhbGlkIHJhbmdlLCBzbW9vdGhseSBqdW1wIGl0IHRvIHRoZSBtaWRwb2ludCBvZiB0aGF0IHJ1bmdcbiAgICBpZiAoIWlzTG9nV2l0aGluUnVuZyh0aGlzLnNsaWRlckxvZ0x5LCBydW5nSWQpKSB7XG4gICAgICB0aGlzLnNsaWRlckxvZ0x5ID0gKHJ1bmcubWluTG9nTHkgKyBydW5nLm1heExvZ0x5KSAqIDAuNTtcbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlSdW5nU2VsZWN0KHJ1bmdJZCk7XG4gICAgdGhpcy51aS51cGRhdGVTbGlkZXJSZWFkb3V0KHRoaXMuc2xpZGVyTG9nTHksIHRoaXMuc2VsZWN0ZWRSdW5nKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUHJpbWFyeUFjdGlvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGFsT3BlbiAhPT0gJ25vbmUnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgaWYgKHRoaXMuYXdhaXRpbmdOZXh0VGFyZ2V0KSB7XG4gICAgICB0aGlzLnRhcmdldEluZGV4ICs9IDE7XG4gICAgICB0aGlzLmxvYWRDdXJyZW50VGFyZ2V0KHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZXZhbHVhdGVDYWxpYnJhdGlvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZUNhbGlicmF0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZ2V0QWN0aXZlVGFyZ2V0KCk7XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybjtcblxuICAgIHRoaXMuYXR0ZW1wdHNPbkN1cnJlbnQgKz0gMTtcblxuICAgIGNvbnN0IHJ1bmdNYXRjaGVzID1cbiAgICAgIHRoaXMuc2VsZWN0ZWRSdW5nID09PSB0YXJnZXQudmFsaWRSdW5nIHx8XG4gICAgICAodGFyZ2V0LmlzQW5jaG9yICYmIHRhcmdldC5icmlkZ2VSdW5nID09PSB0aGlzLnNlbGVjdGVkUnVuZyk7XG5cbiAgICBjb25zdCBsb2dEaXN0RXJyb3IgPSBNYXRoLmFicyh0aGlzLnNsaWRlckxvZ0x5IC0gdGFyZ2V0LnRydWVMb2dMeSk7XG4gICAgY29uc3QgZGlzdGFuY2VNYXRjaGVzID0gbG9nRGlzdEVycm9yIDw9IHRhcmdldC5zbGlkZXJUb2xlcmFuY2VMb2c7XG5cbiAgICBpZiAocnVuZ01hdGNoZXMgJiYgZGlzdGFuY2VNYXRjaGVzKSB7XG4gICAgICAvLyBTVUNDRVNTRlVMIENBTElCUkFUSU9OIVxuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIGNvbnN0IGJhc2VQb2ludHMgPSB0YXJnZXQuaXNBbmNob3IgPyAyMDAgOiAxMjA7XG4gICAgICBjb25zdCBwcmVjaXNpb25Cb251cyA9IE1hdGgucm91bmQoTWF0aC5tYXgoMCwgMSAtIGxvZ0Rpc3RFcnJvciAvIHRhcmdldC5zbGlkZXJUb2xlcmFuY2VMb2cpICogNjApO1xuICAgICAgY29uc3QgYXR0ZW1wdFBlbmFsdHkgPSBNYXRoLm1pbig2MCwgKHRoaXMuYXR0ZW1wdHNPbkN1cnJlbnQgLSAxKSAqIDI1KTtcbiAgICAgIGNvbnN0IGVhcm5lZCA9IE1hdGgubWF4KDUwLCBiYXNlUG9pbnRzICsgcHJlY2lzaW9uQm9udXMgLSBhdHRlbXB0UGVuYWx0eSk7XG4gICAgICB0aGlzLnNjb3JlICs9IGVhcm5lZDtcblxuICAgICAgLy8gQW5jaG9yIGJyaWRnZXMgYWN0aXZlbHkgcmVkdWNlIENhc2NhZGUgVW5jZXJ0YWludHkhXG4gICAgICBpZiAodGFyZ2V0LmlzQW5jaG9yKSB7XG4gICAgICAgIHRoaXMuY2FzY2FkZVVuY2VydGFpbnR5ID0gTWF0aC5tYXgoMS4wLCB0aGlzLmNhc2NhZGVVbmNlcnRhaW50eSAtIDIuMik7XG4gICAgICAgIGNvbnN0IGxvd1J1bmcgPSBNYXRoLm1pbih0YXJnZXQudmFsaWRSdW5nLCB0YXJnZXQuYnJpZGdlUnVuZyB8fCB0YXJnZXQudmFsaWRSdW5nKTtcbiAgICAgICAgY29uc3QgaGlnaFJ1bmcgPSBNYXRoLm1heCh0YXJnZXQudmFsaWRSdW5nLCB0YXJnZXQuYnJpZGdlUnVuZyB8fCB0YXJnZXQudmFsaWRSdW5nKTtcbiAgICAgICAgZm9yIChsZXQgciA9IGxvd1J1bmc7IHIgPCBoaWdoUnVuZzsgcisrKSB7XG4gICAgICAgICAgdGhpcy5icmlkZ2VkUGFpcnMuYWRkKGAke3J9LSR7ciArIDF9YCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFJlZ3VsYXIgYWNjdXJhdGUgbG9jayBzbGlnaHRseSB0aWdodGVucyB1bmNlcnRhaW50eSBpZiBlbGV2YXRlZFxuICAgICAgICBpZiAodGhpcy5jYXNjYWRlVW5jZXJ0YWludHkgPiAxLjIpIHtcbiAgICAgICAgICB0aGlzLmNhc2NhZGVVbmNlcnRhaW50eSA9IE1hdGgubWF4KDEuMCwgdGhpcy5jYXNjYWRlVW5jZXJ0YWludHkgLSAwLjUpO1xuICAgICAgICB9XG4gICAgICAgIC8vIEFsc28gYnJpZGdlIFJ1bmcgMSAtPiAyIG9uY2UgUnVuZyAyIGlzIGNhbGlicmF0ZWRcbiAgICAgICAgaWYgKHRhcmdldC52YWxpZFJ1bmcgPT09IDIpIHtcbiAgICAgICAgICB0aGlzLmJyaWRnZWRQYWlycy5hZGQoJzEtMicpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMuY2FsaWJyYXRlZFJlY29yZHMucHVzaCh7XG4gICAgICAgIHRhcmdldElkOiB0YXJnZXQuaWQsXG4gICAgICAgIHRhcmdldE5hbWU6IHRhcmdldC5uYW1lLFxuICAgICAgICBydW5nSWQ6IHRhcmdldC52YWxpZFJ1bmcsXG4gICAgICAgIGJyaWRnZVJ1bmc6IHRhcmdldC5icmlkZ2VSdW5nLFxuICAgICAgICBpc0FuY2hvcjogdGFyZ2V0LmlzQW5jaG9yLFxuICAgICAgICBhdHRlbXB0czogdGhpcy5hdHRlbXB0c09uQ3VycmVudCxcbiAgICAgICAgZXJyb3JEZWx0YTogbG9nRGlzdEVycm9yLFxuICAgICAgICBkaXN0YW5jZVRleHQ6IHRhcmdldC5kaXN0YW5jZVRleHQsXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5wdWxzZUZlZWRiYWNrID0geyB0eXBlOiAnc3VjY2VzcycsIHRpbWVyOiAwLjksIHJ1bmc6IHRhcmdldC52YWxpZFJ1bmcgfTtcbiAgICAgIHRoaXMuc3Bhd25DYWxpYnJhdGlvblBhcnRpY2xlcyh0YXJnZXQudmFsaWRSdW5nLCB0YXJnZXQuaXNBbmNob3IpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2FsaWJyYXRlU3VjY2Vzcyh0YXJnZXQuaXNBbmNob3IpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/Lih0YXJnZXQuaXNBbmNob3IgPyBbMTUsIDMwLCAyMF0gOiAxNSk7XG5cbiAgICAgIGNvbnN0IHRpdGxlID0gdGFyZ2V0LmlzQW5jaG9yXG4gICAgICAgID8gYEFOQ0hPUiBCUklER0UgTE9DS0VEISAoJHt0YXJnZXQuZGlzdGFuY2VUZXh0fSkgKyR7ZWFybmVkfSBwdHNgXG4gICAgICAgIDogYENBTElCUkFURUQhICgke3RhcmdldC5kaXN0YW5jZVRleHR9KSArJHtlYXJuZWR9IHB0c2A7XG4gICAgICB0aGlzLnVpLnNob3dGZWVkYmFjayhcbiAgICAgICAgJ3N1Y2Nlc3MnLFxuICAgICAgICB0aXRsZSxcbiAgICAgICAgYCR7dGFyZ2V0LnN1Y2Nlc3NJbnNpZ2h0fSA8ZGl2IHN0eWxlPVwibWFyZ2luLXRvcDo0cHg7Y29sb3I6IzkzYzVmZDtmb250LXNpemU6MTEuNXB4XCI+JHt0YXJnZXQud29ya2Zsb3dOb3RlfTwvZGl2PmBcbiAgICAgICk7XG5cbiAgICAgIHRoaXMuYXdhaXRpbmdOZXh0VGFyZ2V0ID0gdHJ1ZTtcbiAgICAgIHRoaXMudWkuc2V0TG9ja0J1dHRvbk1vZGUoJ25leHQnKTtcbiAgICAgIHRoaXMuc3luY0hVRCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBNSVNDQUxJQlJBVElPTiAtPiBFUlJPUiBDQVNDQURFIVxuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgLy8gTG93ZXItcnVuZyBlcnJvcnMgY2FzY2FkZSBtb3JlIHN0cm9uZ2x5IHVwd2FyZCFcbiAgICAgIGNvbnN0IHJ1bmdNdWx0aXBsaWVyID0gMSArICg2IC0gTWF0aC5taW4odGhpcy5zZWxlY3RlZFJ1bmcsIHRhcmdldC52YWxpZFJ1bmcpKSAqIDAuNDU7XG4gICAgICBjb25zdCBhZGRlZEVycm9yID0gKygxLjYgKiBydW5nTXVsdGlwbGllcikudG9GaXhlZCgxKTtcbiAgICAgIHRoaXMuY2FzY2FkZVVuY2VydGFpbnR5ID0gTWF0aC5taW4oNDguMCwgKyh0aGlzLmNhc2NhZGVVbmNlcnRhaW50eSArIGFkZGVkRXJyb3IpLnRvRml4ZWQoMSkpO1xuXG4gICAgICB0aGlzLmVycm9yV2F2ZXMucHVzaCh7XG4gICAgICAgIGZyb21SdW5nOiB0aGlzLnNlbGVjdGVkUnVuZyxcbiAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgIGludGVuc2l0eTogMSxcbiAgICAgICAgbWVzc2FnZTogJ0VSUk9SIENBU0NBREUnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLnB1bHNlRmVlZGJhY2sgPSB7IHR5cGU6ICdlcnJvcicsIHRpbWVyOiAwLjksIHJ1bmc6IHRoaXMuc2VsZWN0ZWRSdW5nIH07XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlFcnJvckNhc2NhZGUoKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzM1LCAyNSwgMzVdKTtcblxuICAgICAgY29uc3QgaGludCA9XG4gICAgICAgIHRoaXMuc2xpZGVyTG9nTHkgPCB0YXJnZXQudHJ1ZUxvZ0x5XG4gICAgICAgICAgPyB0YXJnZXQudG9vQ2xvc2VIaW50XG4gICAgICAgICAgOiB0YXJnZXQudG9vRmFySGludDtcblxuICAgICAgdGhpcy51aS5zaG93RmVlZGJhY2soXG4gICAgICAgICdlcnJvcicsXG4gICAgICAgIGBFUlJPUiBDQVNDQURFICgrJHthZGRlZEVycm9yLnRvRml4ZWQoMSl9JSBVbmNlcnRhaW50eSEpYCxcbiAgICAgICAgYCR7aGludH0gUmVjYWxpYnJhdGUgdGhlIHNsaWRlciBhbmQgdHJ5IGFnYWluIWBcbiAgICAgICk7XG4gICAgICB0aGlzLnN5bmNIVUQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ2FsaWJyYXRpb25QYXJ0aWNsZXMocnVuZ0lkOiBSdW5nSWQsIGlzQW5jaG9yOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgcG9zID0gdGhpcy5yZW5kZXJlci5nZXRSdW5nUG9zaXRpb24ocnVuZ0lkKTtcbiAgICBjb25zdCBydW5nID0gZ2V0UnVuZ0J5SWQocnVuZ0lkKTtcbiAgICBjb25zdCBjb3VudCA9IGlzQW5jaG9yID8gMzQgOiAyMjtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMztcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDE0NTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBwb3MueCxcbiAgICAgICAgeTogcG9zLnksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMC42NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgICBtYXhMaWZlOiAxLjEsXG4gICAgICAgIHNpemU6IGlzQW5jaG9yID8gMy41ICsgTWF0aC5yYW5kb20oKSAqIDMgOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBjb2xvcjogaXNBbmNob3IgJiYgaSAlIDIgPT09IDAgPyAnI2ZiYmYyNCcgOiBydW5nLmNvbG9yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZU1pc3Npb24oKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYXVkaW8ucGxheVZpY3RvcnlGYW5mYXJlKCk7XG5cbiAgICBjb25zdCBhbmNob3JzQnJpZGdlZCA9IHRoaXMuY2FsaWJyYXRlZFJlY29yZHMuZmlsdGVyKChyKSA9PiByLmlzQW5jaG9yKS5sZW5ndGg7XG5cbiAgICAvLyBTYXZlIGxpZmV0aW1lIHN0YXRzXG4gICAgdGhpcy5wZXJzaXN0ZW50U3RhdHMuY29tcGxldGlvbnMgKz0gMTtcbiAgICB0aGlzLnBlcnNpc3RlbnRTdGF0cy5iZXN0U2NvcmUgPSBNYXRoLm1heCh0aGlzLnBlcnNpc3RlbnRTdGF0cy5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMucGVyc2lzdGVudFN0YXRzLmxvd2VzdFVuY2VydGFpbnR5ID0gTWF0aC5taW4oXG4gICAgICB0aGlzLnBlcnNpc3RlbnRTdGF0cy5sb3dlc3RVbmNlcnRhaW50eSxcbiAgICAgIHRoaXMuY2FzY2FkZVVuY2VydGFpbnR5XG4gICAgKTtcbiAgICBzYXZlU3RhdGUoU1RBVFNfS0VZLCB0aGlzLnBlcnNpc3RlbnRTdGF0cykuY2F0Y2goKCkgPT4gdW5kZWZpbmVkKTtcblxuICAgIHRoaXMudWkuc2hvd1N1bW1hcnkoXG4gICAgICB0aGlzLnNjb3JlLFxuICAgICAgdGhpcy5jYXNjYWRlVW5jZXJ0YWludHksXG4gICAgICBhbmNob3JzQnJpZGdlZCxcbiAgICAgIHRoaXMudG90YWxBbmNob3JzLFxuICAgICAgdGhpcy5jYWxpYnJhdGVkUmVjb3Jkc1xuICAgICk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMubW9kYWxPcGVuID0gJ2dsb3NzYXJ5JztcbiAgICB0aGlzLnVpLnNob3dHbG9zc2FyeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbG9zZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMudWkuaGlkZUdsb3NzYXJ5KCk7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSAnbm9uZSc7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZU11dGVCdXR0b24obXV0ZWQpO1xuICB9XG5cbiAgcHVibGljIGRpc21pc3NNb2RhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RhbE9wZW4gPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGFsT3BlbiA9PT0gJ3dpemFyZCcpIHtcbiAgICAgIHRoaXMudWkuaGlkZVdpemFyZCgpO1xuICAgICAgdGhpcy5tb2RhbE9wZW4gPSAnbm9uZSc7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGFsT3BlbiA9PT0gJ2dsb3NzYXJ5Jykge1xuICAgICAgdGhpcy5jbG9zZUdsb3NzYXJ5KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSFVEKCk6IHZvaWQge1xuICAgIGNvbnN0IGFuY2hvcnNCcmlkZ2VkID0gdGhpcy5jYWxpYnJhdGVkUmVjb3Jkcy5maWx0ZXIoKHIpID0+IHIuaXNBbmNob3IpLmxlbmd0aDtcbiAgICB0aGlzLnVpLnVwZGF0ZVRlbGVtZXRyeShcbiAgICAgIHRoaXMudGFyZ2V0SW5kZXgsXG4gICAgICBUQVJHRVRTLmxlbmd0aCxcbiAgICAgIHRoaXMuc2NvcmUsXG4gICAgICB0aGlzLmNhc2NhZGVVbmNlcnRhaW50eSxcbiAgICAgIGFuY2hvcnNCcmlkZ2VkLFxuICAgICAgdGhpcy50b3RhbEFuY2hvcnNcbiAgICApO1xuICAgIHRoaXMudWkudXBkYXRlU2xpZGVyUmVhZG91dCh0aGlzLnNsaWRlckxvZ0x5LCB0aGlzLnNlbGVjdGVkUnVuZyk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBheGlzWCA9IE1hdGguYWJzKHBhZC5heGVzWzBdIHx8IDApID4gMC4yID8gcGFkLmF4ZXNbMF0gOiAwO1xuICAgIGNvbnN0IGRwYWRMZWZ0ID0gcGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkO1xuICAgIGNvbnN0IGRwYWRSaWdodCA9IHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZDtcbiAgICBjb25zdCBjb25maXJtID0gISFwYWQuYnV0dG9uc1swXT8ucHJlc3NlZDtcbiAgICBjb25zdCBnbG9zc2FyeUJ0biA9ICEhcGFkLmJ1dHRvbnNbM10/LnByZXNzZWQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLm1vZGFsT3BlbiA9PT0gJ25vbmUnKSB7XG4gICAgICBjb25zdCBkaXIgPSBheGlzWCAhPT0gMCA/IGF4aXNYIDogZHBhZFJpZ2h0ID8gMSA6IGRwYWRMZWZ0ID8gLTEgOiAwO1xuICAgICAgaWYgKGRpciAhPT0gMCkge1xuICAgICAgICB0aGlzLmhhbmRsZVNsaWRlck1vdmUodGhpcy5zbGlkZXJMb2dMeSArIGRpciAqIDQuNSAqIGR0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoY29uZmlybSAmJiAhdGhpcy5nYW1lcGFkUHJldkNvbmZpcm0pIHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLm1vZGFsT3BlbiAhPT0gJ25vbmUnKSB7XG4gICAgICAgIHRoaXMuZGlzbWlzc01vZGFsKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmhhbmRsZVByaW1hcnlBY3Rpb24oKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoZ2xvc3NhcnlCdG4gJiYgIXRoaXMuZ2FtZXBhZFByZXZHbG9zc2FyeSAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAodGhpcy5tb2RhbE9wZW4gPT09ICdnbG9zc2FyeScpIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgICAgZWxzZSBpZiAodGhpcy5tb2RhbE9wZW4gPT09ICdub25lJykgdGhpcy5vcGVuR2xvc3NhcnkoKTtcbiAgICB9XG5cbiAgICB0aGlzLmdhbWVwYWRQcmV2Q29uZmlybSA9IGNvbmZpcm07XG4gICAgdGhpcy5nYW1lcGFkUHJldkdsb3NzYXJ5ID0gZ2xvc3NhcnlCdG47XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZER0O1xuXG4gICAgdGhpcy5wb2xsR2FtZXBhZChjbGFtcGVkRHQpO1xuXG4gICAgLy8gVXBkYXRlIEVycm9yIENhc2NhZGUgc2hvY2t3YXZlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmVycm9yV2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIHRoaXMuZXJyb3JXYXZlc1tpXS5wcm9ncmVzcyArPSBjbGFtcGVkRHQgKiAwLjcyO1xuICAgICAgaWYgKHRoaXMuZXJyb3JXYXZlc1tpXS5wcm9ncmVzcyA+PSAxLjM1KSB7XG4gICAgICAgIHRoaXMuZXJyb3JXYXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGNlbGVicmF0aW9uIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcbiAgICAgIHAudnggKj0gMC45NjtcbiAgICAgIHAudnkgKj0gMC45NjtcbiAgICAgIHAubGlmZSAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnB1bHNlRmVlZGJhY2sudGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnB1bHNlRmVlZGJhY2sudGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnB1bHNlRmVlZGJhY2sudGltZXIgLSBjbGFtcGVkRHQpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICB0aW1lOiB0aGlzLnRpbWUsXG4gICAgICBzbGlkZXJMb2dMeTogdGhpcy5zbGlkZXJMb2dMeSxcbiAgICAgIHNlbGVjdGVkUnVuZzogdGhpcy5zZWxlY3RlZFJ1bmcsXG4gICAgICB1bmxvY2tlZFJ1bmc6IHRoaXMudW5sb2NrZWRSdW5nLFxuICAgICAgYWN0aXZlVGFyZ2V0OiB0aGlzLmdldEFjdGl2ZVRhcmdldCgpLFxuICAgICAgY2FsaWJyYXRlZFJlY29yZHM6IHRoaXMuY2FsaWJyYXRlZFJlY29yZHMsXG4gICAgICBicmlkZ2VkUGFpcnM6IHRoaXMuYnJpZGdlZFBhaXJzLFxuICAgICAgZXJyb3JXYXZlczogdGhpcy5lcnJvcldhdmVzLFxuICAgICAgcGFydGljbGVzOiB0aGlzLnBhcnRpY2xlcyxcbiAgICAgIGNhc2NhZGVVbmNlcnRhaW50eTogdGhpcy5jYXNjYWRlVW5jZXJ0YWludHksXG4gICAgICBwdWxzZUZlZWRiYWNrOiB0aGlzLnB1bHNlRmVlZGJhY2ssXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TG9vcCgpOiB2b2lkIHtcbiAgICBjb25zdCB0aWNrID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBpZiAoIXRoaXMubGFzdFRpbWVzdGFtcCkgdGhpcy5sYXN0VGltZXN0YW1wID0gbm93O1xuICAgICAgY29uc3QgZHQgPSAobm93IC0gdGhpcy5sYXN0VGltZXN0YW1wKSAvIDEwMDA7XG4gICAgICB0aGlzLmxhc3RUaW1lc3RhbXAgPSBub3c7XG4gICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBwcml2YXRlIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBwb3MgPSB0aGlzLnJlbmRlcmVyLmdldFJ1bmdQb3NpdGlvbih0aGlzLnNlbGVjdGVkUnVuZyk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKDEwMCAtIHRoaXMuY2FzY2FkZVVuY2VydGFpbnR5KSksXG4gICAgICB0YXJnZXRJbmRleDogdGhpcy50YXJnZXRJbmRleCxcbiAgICAgIHRvdGFsVGFyZ2V0czogVEFSR0VUUy5sZW5ndGgsXG4gICAgICBjdXJyZW50UnVuZ1VubG9ja2VkOiB0aGlzLnVubG9ja2VkUnVuZyxcbiAgICAgIHNsaWRlckxvZ0x5OiBOdW1iZXIodGhpcy5zbGlkZXJMb2dMeS50b0ZpeGVkKDIpKSxcbiAgICAgIHNlbGVjdGVkUnVuZzogdGhpcy5zZWxlY3RlZFJ1bmcsXG4gICAgICBjYXNjYWRlVW5jZXJ0YWludHk6IHRoaXMuY2FzY2FkZVVuY2VydGFpbnR5LFxuICAgICAgYW5jaG9yc0JyaWRnZWQ6IHRoaXMuY2FsaWJyYXRlZFJlY29yZHMuZmlsdGVyKChyKSA9PiByLmlzQW5jaG9yKS5sZW5ndGgsXG4gICAgICB0b3RhbEFuY2hvcnM6IHRoaXMudG90YWxBbmNob3JzLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIG1vZGFsT3BlbjogdGhpcy5tb2RhbE9wZW4sXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZChwb3MueCksXG4gICAgICAgIHk6IE1hdGgucm91bmQocG9zLnkpLFxuICAgICAgICBydW5nOiB0aGlzLnNlbGVjdGVkUnVuZyxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lKCkge1xuICAgICAgICBzZWxmLnN0YXJ0R2FtZSgpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdFNsaWRlckxvZyhsb2dMeTogbnVtYmVyLCBydW5nPzogUnVuZ0lkKSB7XG4gICAgICAgIHNlbGYuaGFuZGxlU2xpZGVyTW92ZShsb2dMeSk7XG4gICAgICAgIGlmIChydW5nKSBzZWxmLmhhbmRsZVNlbGVjdFJ1bmcocnVuZyk7XG4gICAgICB9LFxuICAgICAgbG9ja0NhbGlicmF0aW9uKCkge1xuICAgICAgICBzZWxmLmhhbmRsZVByaW1hcnlBY3Rpb24oKTtcbiAgICAgIH0sXG4gICAgICBkaXNtaXNzTW9kYWwoKSB7XG4gICAgICAgIHNlbGYuZGlzbWlzc01vZGFsKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yYWZJZCAhPT0gbnVsbCkgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cblxuY29uc3QgZ2FtZSA9IG5ldyBDb3NtaWNEaXN0YW5jZUxhZGRlckdhbWUoKTtcbmdhbWUuaW5pdCgpLmNhdGNoKChlcnIpID0+IGNvbnNvbGUuZXJyb3IoJ0Nvc21pYyBEaXN0YW5jZSBMYWRkZXIgaW5pdCBmYWlsZWQ6JywgZXJyKSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVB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TixVQUFVO0FBQUEsTUFDVixPQUFPO0FBQUEsTUFDUCxXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixXQUFXO0FBQUEsTUFDWCxlQUNFO0FBQUEsTUFDRixlQUNFO0FBQUEsTUFDRixXQUFXO0FBQUEsTUFDWCxpQkFDRTtBQUFBLE1BQ0YsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixPQUFPO0FBQUEsTUFDUCxXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixXQUFXO0FBQUEsTUFDWCxlQUNFO0FBQUEsTUFDRixlQUNFO0FBQUEsTUFDRixXQUFXO0FBQUEsTUFDWCxpQkFDRTtBQUFBLE1BQ0YsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixPQUFPO0FBQUEsTUFDUCxXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixXQUFXO0FBQUEsTUFDWCxlQUNFO0FBQUEsTUFDRixlQUNFO0FBQUEsTUFDRixXQUFXO0FBQUEsTUFDWCxpQkFDRTtBQUFBLE1BQ0YsVUFBVTtBQUFBLElBQ1o7QUFBQSxFQUNGO0FBRU8sTUFBTSxVQUEwQjtBQUFBLElBQ3JDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUE7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLGNBQWM7QUFBQSxNQUNkLGFBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsTUFDZCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUE7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLGNBQWM7QUFBQSxNQUNkLGFBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsTUFDZCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUE7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLGNBQWM7QUFBQSxNQUNkLGFBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsTUFDZCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUE7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLGNBQWM7QUFBQSxNQUNkLGFBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsTUFDZCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUE7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLGNBQWM7QUFBQSxNQUNkLGFBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsTUFDZCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUE7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLGNBQWM7QUFBQSxNQUNkLGFBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsTUFDZCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUE7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLGNBQWM7QUFBQSxNQUNkLGFBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsTUFDZCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUE7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLGNBQWM7QUFBQSxNQUNkLGFBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsTUFDZCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUE7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLGNBQWM7QUFBQSxNQUNkLGFBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUNFO0FBQUEsTUFDRixjQUFjO0FBQUEsTUFDZCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUE7QUFBQSxNQUNYLG9CQUFvQjtBQUFBLE1BQ3BCLGNBQWM7QUFBQSxNQUNkLGFBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGdCQUNFO0FBQUEsTUFDRixjQUFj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
