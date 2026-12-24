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
  var SFX_TRACKS = {
    bgm: "assets/audio/tribunal_bgm.mp3",
    click: "assets/audio/click.wav",
    toggle: "assets/audio/toggle.wav",
    scan: "assets/audio/scan.wav",
    score_up: "assets/audio/score_up.wav",
    alarm: "assets/audio/alarm.wav",
    debunk: "assets/audio/debunk.wav",
    penalty: "assets/audio/penalty.wav",
    gavel: "assets/audio/gavel.wav"
  };
  var TribunalAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "dmt_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStart() {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.manager.load(SFX_TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.manager.unlock();
      if (!this.loaded) {
        this.loaded = true;
        void this.manager.load(SFX_TRACKS).then(() => {
          this.manager.playSfx(key, opts);
        });
        return;
      }
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/backdrop.ts
  var CosmicBackdrop = class {
    canvas;
    ctx;
    bgImage;
    bgLoaded = false;
    width = 1280;
    height = 720;
    time = 0;
    motes = [];
    bursts = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not acquire 2D canvas context for backdrop");
      }
      this.ctx = ctx;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImage.src = "assets/backgrounds/courtroom_desk.png";
      this.initMotes();
      this.resize();
      window.addEventListener("resize", this.handleResize);
    }
    handleResize = () => {
      this.resize();
    };
    initMotes() {
      const colors = ["#7dd3fc", "#fbbf24", "#f472b6", "#93c5fd", "#e2e8f0"];
      this.motes = [];
      for (let i = 0; i < 42; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          r: 1 + Math.random() * 2.2,
          vx: (Math.random() - 0.5) * 8e-3,
          vy: -4e-3 - Math.random() * 8e-3,
          alpha: 0.25 + Math.random() * 0.55,
          color: colors[i % colors.length]
        });
      }
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth || 1280;
      this.height = window.innerHeight || 720;
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    spawnBurst(color = "#fbbf24") {
      const cx = this.width * 0.5;
      const cy = this.height * 0.45;
      for (let i = 0; i < 36; i++) {
        const angle = Math.PI * 2 * i / 36 + (Math.random() - 0.5) * 0.2;
        const speed = 90 + Math.random() * 220;
        this.bursts.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.5,
          size: 2.5 + Math.random() * 3.5,
          color: i % 3 === 0 ? "#38bdf8" : i % 3 === 1 ? "#f43f8e" : color
        });
      }
    }
    update(dt) {
      const clamped = Math.min(Math.max(dt, 0), 0.1);
      this.time += clamped;
      for (const m of this.motes) {
        m.x = (m.x + m.vx * clamped + 1) % 1;
        m.y = (m.y + m.vy * clamped + 1) % 1;
      }
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const b = this.bursts[i];
        b.life += clamped;
        b.x += b.vx * clamped;
        b.y += b.vy * clamped;
        b.vx *= 0.96;
        b.vy *= 0.96;
        if (b.life >= b.maxLife) {
          this.bursts.splice(i, 1);
        }
      }
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#070b18";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImage.naturalWidth > 0) {
        const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
        const viewAspect = w / h;
        let drawW = w;
        let drawH = h;
        let offsetX = 0;
        let offsetY = 0;
        const zoom = 1.03 + Math.sin(this.time * 0.22) * 0.015;
        if (viewAspect > imgAspect) {
          drawW = w * zoom;
          drawH = w / imgAspect * zoom;
        } else {
          drawH = h * zoom;
          drawW = h * imgAspect * zoom;
        }
        offsetX = (w - drawW) * 0.5;
        offsetY = (h - drawH) * 0.5;
        ctx.drawImage(this.bgImage, offsetX, offsetY, drawW, drawH);
      }
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      grad.addColorStop(0, "rgba(7, 11, 24, 0.16)");
      grad.addColorStop(1, "rgba(4, 7, 18, 0.68)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 0.9);
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.06 + pulse * 0.05})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.34, Math.min(w, h) * (0.16 + pulse * 0.015), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(244, 63, 142, ${0.05 + (1 - pulse) * 0.05})`;
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.34, Math.min(w, h) * (0.21 + (1 - pulse) * 0.012), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      for (const m of this.motes) {
        const twinkle = 0.55 + 0.45 * Math.sin(this.time * 2.1 + m.x * 20);
        ctx.globalAlpha = m.alpha * twinkle;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const b of this.bursts) {
        const remain = 1 - b.life / b.maxLife;
        ctx.globalAlpha = remain;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * remain, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    destroy() {
      window.removeEventListener("resize", this.handleResize);
    }
  };

  // src/data.ts
  var TARGET_THRESHOLD = 75;
  var CANDIDATES = [
    {
      id: "wimps",
      name: "WIMPs",
      shortName: "WIMPs",
      tagline: "Heavy Invisible Particles",
      plainSummary: "Weakly Interacting Massive Particles: slow, heavy invisible particles that pass straight through normal matter without colliding.",
      realWorldNote: "Scientists hunt for WIMPs deep underground inside giant liquid xenon tanks (like LUX-ZEPLIN) shielded from cosmic rays.",
      spritePath: "assets/sprites/cand_wimp.png",
      accentColor: "#a78bfa"
    },
    {
      id: "axions",
      name: "Ultralight Axions",
      shortName: "Axions",
      tagline: "Quantum Wave Particles",
      plainSummary: "Extremely lightweight particles that behave like overlapping invisible waves, forming smooth cosmic halos around galaxies.",
      realWorldNote: "Detected in microwave cavity labs (like ADMX) using powerful magnets to coax axions into tiny flashes of radio light.",
      spritePath: "assets/sprites/cand_axion.png",
      accentColor: "#38bdf8"
    },
    {
      id: "pbh",
      name: "Primordial Black Holes",
      shortName: "PBHs (+Sterile \u03BD)",
      tagline: "Ancient Mini Black Holes",
      plainSummary: "Tiny black holes forged moments after the Big Bang. Related candidate: Sterile Neutrinos (warm ghost particles) face similar small-scale limits.",
      realWorldNote: "Astronomers watch distant stars for brief brightness blips (microlensing) to check if hidden black holes drift past them.",
      spritePath: "assets/sprites/cand_pbh.png",
      accentColor: "#fbbf24"
    },
    {
      id: "mond",
      name: "MOND",
      shortName: "MOND",
      tagline: "Modified Gravity Law",
      plainSummary: "Modified Newtonian Dynamics: proposes NO dark matter at all\u2014instead, gravity gets slightly stronger than Newton predicted at huge distances.",
      realWorldNote: "Works remarkably well for individual spinning spiral galaxies, but faces tough tests when galaxy clusters smash together.",
      spritePath: "assets/sprites/cand_mond.png",
      accentColor: "#f59e0b"
    }
  ];
  var EXHIBITS = [
    {
      id: "rotation",
      code: "EXHIBIT A",
      title: "Galaxy Rotation Curves",
      instrument: "Radio Telescope Doppler Analyzer (21-cm Hydrogen Line)",
      summary: "Outer stars orbit way too fast! If only visible stars and gas existed, outer stars should slow down and fly off into space.",
      introTitle: "Exhibit A: Why Don\u2019t Spinning Galaxies Fly Apart?",
      introBody: "When astronomers measure how fast stars orbit a spiral galaxy using radio telescopes, they expect outer stars to move slower\u2014just like Neptune orbits slower than Mercury. Instead, outer stars race just as fast as inner stars!",
      introKeyClue: "Slide the Distance Scanner outward to 20\u201328 kpc and compare each theory against the glowing cyan Observed Speed curve.",
      glossaryKeys: ["rotation_curve", "dark_halo", "baryonic_matter"],
      candidateClues: {
        wimps: "A giant invisible halo of heavy WIMPs adds steady outer gravity, keeping the curve flat.",
        axions: "A smooth wave-like axion halo also flattens outer speeds nicely across spiral galaxies.",
        pbh: "Adds extra mass, but star-blinking (microlensing) surveys limit how many PBHs can hide in the halo.",
        mond: "Tweaking gravity at low acceleration matches single-galaxy rotation curves almost effortlessly!"
      },
      truthRatings: {
        wimps: 3,
        axions: 3,
        pbh: 2,
        mond: 3
      }
    },
    {
      id: "cmb",
      code: "EXHIBIT B",
      title: "CMB Acoustic Peaks",
      instrument: "Space Microwave Observatory Spectrum Analyzer",
      summary: "Ancient sound waves frozen in the Cosmic Microwave Background reveal how much invisible matter existed 380,000 years after the Big Bang.",
      introTitle: "Exhibit B: Echoes of the Baby Universe",
      introBody: "The Cosmic Microwave Background (CMB) is the oldest light in the universe. Its temperature ripples act like frozen sound waves with three key peaks. Peak 1 shows geometry, Peak 2 tracks normal matter, and Peak 3 reveals invisible dark matter!",
      introKeyClue: "Inspect Peak 3 and toggle between Cold Dark Matter and MOND. Watch what happens to the 3rd peak without real dark matter!",
      glossaryKeys: ["cmb_peaks", "baryonic_matter", "sterile_neutrinos"],
      candidateClues: {
        wimps: "Cold, non-glowing WIMPs stay inside gravity wells, matching Peaks 1, 2, and 3 with precision.",
        axions: "Ultralight axions act like cold dark matter on cosmic scales, matching all three CMB peaks.",
        pbh: "Fits large-scale peaks if formed early, though radiation limits restrict how much mass PBHs can explain.",
        mond: "Without real dark matter pulling gas back in, the 3rd acoustic peak collapses far below observations."
      },
      truthRatings: {
        wimps: 3,
        axions: 3,
        pbh: 2,
        mond: 1
      }
    },
    {
      id: "bullet",
      code: "EXHIBIT C",
      title: "Bullet Cluster Collision Map",
      instrument: "Chandra X-Ray (Pink) + Hubble Lensing (Blue) Composite Desk",
      summary: "Two giant galaxy clusters slammed together! Hot normal gas (pink) got stuck in the middle, while most gravity (blue) flew straight through!",
      introTitle: "Exhibit C: The Cosmic Smoking Gun",
      introBody: "In the Bullet Cluster, two massive galaxy clusters collided at millions of miles per hour. Most of their normal matter is hot X-ray gas (shown in PINK). Yet gravitational lensing (shown in BLUE) proves the strongest gravity is far out on the left and right edges!",
      introKeyClue: "Toggle the Pink X-Ray and Blue Lensing layers and drag the Cross-Section Scanner! If gravity only followed normal pink gas, MOND would peak in the center\u2014not on the flanks.",
      glossaryKeys: ["gravitational_lensing", "xray_gas", "modified_gravity", "xenon_tank"],
      candidateClues: {
        wimps: "Collisionless WIMPs sail straight past the gas crash, matching the separated blue lensing halos!",
        axions: "Wave-like axions barely feel friction, passing cleanly through to match the blue mass peaks.",
        pbh: "Compact black holes pass through too, though microlensing still caps them to a partial role.",
        mond: "Major trouble! Gravity should follow the heavy pink gas in the center, yet lensing sits out on the sides."
      },
      truthRatings: {
        wimps: 3,
        axions: 3,
        pbh: 2,
        mond: 1
      }
    }
  ];
  var GLOSSARY = {
    rotation_curve: {
      key: "rotation_curve",
      term: "Rotation Curve",
      plainDefinition: "A graph showing how fast stars and gas orbit a galaxy at different distances from its center.",
      everydayAnalogy: "Like measuring how fast kids move on the inside vs. outside of a spinning merry-go-round."
    },
    gravitational_lensing: {
      key: "gravitational_lensing",
      term: "Gravitational Lensing",
      plainDefinition: "Heavy invisible mass bends light from distant galaxies behind it, letting astronomers map where gravity lives.",
      everydayAnalogy: "Like looking at distant streetlights through the curved bottom of a clear glass mug."
    },
    cmb_peaks: {
      key: "cmb_peaks",
      term: "CMB Acoustic Peaks",
      plainDefinition: "Bright and dim ripple patterns in the oldest light of the universe, caused by giant sound waves in early space.",
      everydayAnalogy: "Like reading the rings on a pond to tell how big the pebbles were that splashed in."
    },
    xray_gas: {
      key: "xray_gas",
      term: "X-Ray Gas (Pink Layer)",
      plainDefinition: "Super-hot clouds of normal hydrogen and helium between galaxies that glow brightly in X-ray telescopes.",
      everydayAnalogy: "When two fog banks slam together, the droplets collide and slow down in the middle."
    },
    baryonic_matter: {
      key: "baryonic_matter",
      term: "Baryonic Matter",
      plainDefinition: "Ordinary matter made of atoms\u2014everything we can see or touch, including stars, planets, gas, and you!",
      everydayAnalogy: "All the regular ingredients in the cosmic recipe that shine, reflect light, or bump into each other."
    },
    dark_halo: {
      key: "dark_halo",
      term: "Dark Matter Halo",
      plainDefinition: "A huge, invisible sphere of dark matter surrounding a galaxy whose gravity holds fast-moving outer stars in place.",
      everydayAnalogy: "Like an invisible cosmic cushion holding a spinning snow globe together."
    },
    modified_gravity: {
      key: "modified_gravity",
      term: "Modified Gravity (MOND)",
      plainDefinition: "The idea that there is no hidden matter\u2014instead, Newton\u2019s rule for gravity changes where pulls are very weak.",
      everydayAnalogy: "Changing the rules of the game instead of adding invisible players to the field."
    },
    xenon_tank: {
      key: "xenon_tank",
      term: "Underground Xenon Tank",
      plainDefinition: "A super-pure tank of cold liquid xenon buried deep underground to catch rare flashes if a WIMP bumps an atom.",
      everydayAnalogy: "A whisper-quiet cosmic listening room buried a mile underground so outside noise can\u2019t get in."
    },
    sterile_neutrinos: {
      key: "sterile_neutrinos",
      term: "Sterile Neutrinos",
      plainDefinition: "A proposed lighter, warmer ghost-particle cousin to normal neutrinos that barely interacts with anything except gravity.",
      everydayAnalogy: "Faster-moving invisible marbles that smooth out tiny clumps in the early universe."
    }
  };
  var DATA_LEAKS = [
    {
      id: "leak_ghost_spike",
      title: "Sensor Glitch: Ghost Mass Spike",
      source: "Telemetry Feed #409 \u2014 Telescope CCD Detector",
      claim: "Raw pixel readout shows a sudden 1-frame bright streak across the lensing field right after a satellite passed overhead.",
      correctAction: "reclassify",
      explanation: "Good catch! A 1-frame satellite streak is telescope instrument noise\u2014Re-classify it out of the scientific dataset.",
      durationSec: 15
    },
    {
      id: "leak_mond_fit",
      title: "Unverified MOND Cluster Fit",
      source: "Leaked Preprint Memo \u2014 Anonymous",
      claim: "Memo claims MOND explains the Bullet Cluster completely\u2014but its math accidentally left out 80% of the central hot pink X-ray gas!",
      correctAction: "debunk",
      explanation: "Debunked! Leaving out the main X-ray gas mass invalidates the claim\u2014real science must account for all observed matter.",
      durationSec: 15
    },
    {
      id: "leak_xenon_drift",
      title: "Underground Xenon Tank: Calibration Drift",
      source: "Deep-Mine Detector Log \u2014 Sector 3",
      claim: "Liquid xenon temperature drifted by 0.4\xB0C during a power switch, creating tiny false electronic baseline blips.",
      correctAction: "reclassify",
      explanation: "Spot on! Temperature drift in a detector is hardware noise\u2014Re-classify it for engineering calibration.",
      durationSec: 15
    },
    {
      id: "leak_tabloid",
      title: 'Viral Claim: "One Star Disproves Dark Matter!"',
      source: "Social Feed Rumor \u2014 Unpeer-reviewed",
      claim: "Headline claims a single fast runaway star near a supernova proves dark matter halos don\u2019t exist anywhere in space.",
      correctAction: "debunk",
      explanation: "Debunked! One star kicked by a supernova doesn\u2019t overturn rotation curves, CMB peaks, and galaxy cluster lensing.",
      durationSec: 15
    },
    {
      id: "leak_thermal_jitter",
      title: "Mirror Thermal Jitter on Lensing Arc",
      source: "Observatory Optics Telemetry",
      claim: "Nighttime cooling flexed the secondary mirror slightly, blurring background galaxy shapes for 12 seconds before auto-focus fixed it.",
      correctAction: "reclassify",
      explanation: "Correct! Temporary mirror flex is an instrument artifact\u2014Re-classify as calibration noise.",
      durationSec: 15
    }
  ];
  var TUTORIAL_STEPS = [
    {
      stepNumber: 1,
      title: "Welcome to the Dark Matter Tribunal!",
      body: "You are the Astrophysics Judge! Four competing theories are on trial to explain missing gravity in the universe: WIMPs, Ultralight Axions, Primordial Black Holes, and MOND.",
      tip: `Goal: Examine all 3 cosmic exhibits, score each theory fairly, and finish with at least ${TARGET_THRESHOLD} Tribunal Credibility to pass the case!`
    },
    {
      stepNumber: 2,
      title: "Use Real-World Evidence Scanners",
      body: "Each exhibit gives you an interactive astrophysics tool\u2014a Galaxy Rotation Scanner, a CMB Peak Inspector, and the pink/blue Bullet Cluster Layer Overlay.",
      tip: "See an unfamiliar science word? Tap any glowing blue Glossary chip for a plain-English definition!"
    },
    {
      stepNumber: 3,
      title: "Score Each Candidate Transparently",
      body: "On the right side of your evidence desk, rate how well each theory explains the current exhibit: Weak, Partial, or Strong. Once all four are rated, lock in your exhibit scores.",
      tip: "Some theories ace one exhibit (like MOND on single galaxies) but stumble on others (like the Bullet Cluster!)."
    },
    {
      stepNumber: 4,
      title: "Stop Sudden Mid-Trial Data Leaks!",
      body: "Watch out! Noisy telemetry and flawed claims will occasionally interrupt the trial with a ticking countdown.",
      tip: "Click DEBUNK for bad scientific claims, or RE-CLASSIFY for telescope/detector glitches\u2014before time runs out!"
    }
  ];

  // src/exhibits.ts
  function setupHiDpiCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || 640));
    const h = Math.max(180, Math.round(rect.height || 360));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }
  function observedVelocity(r) {
    if (r <= 0.1) return 0;
    return 225 * (1 - Math.exp(-r / 3.4));
  }
  function newtonianVisibleVelocity(r) {
    if (r <= 0.1) return 0;
    const peak = 215 * Math.sqrt(r / 4.2) * Math.exp(-0.18 * (r - 4.2));
    const kepler = 240 / Math.sqrt(Math.max(r, 4.2) / 3.2);
    return r < 4.8 ? Math.min(210, 215 * (1 - Math.exp(-r / 2.2))) : Math.min(peak, kepler);
  }
  function candidateRotationVelocity(r, cand) {
    const obs = observedVelocity(r);
    const newt = newtonianVisibleVelocity(r);
    switch (cand) {
      case "wimps":
        return obs + (r < 4 ? 10 * Math.sin(r) : 3);
      case "axions":
        return obs - (r < 3 ? 8 : 2);
      case "pbh":
        return newt + (obs - newt) * 0.62;
      case "mond":
        return obs + 2 * Math.cos(r * 0.3);
    }
  }
  function drawRotationCurve(canvas, controls) {
    const setup = setupHiDpiCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#070d1f");
    bg.addColorStop(1, "#0b1530");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const padL = 54;
    const padR = 18;
    const padT = 26;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const toX = (r) => padL + r / 30 * plotW;
    const toY = (v) => padT + plotH - v / 280 * plotH;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.15)";
    ctx.lineWidth = 1;
    for (let v = 0; v <= 250; v += 50) {
      const y = toY(v);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 11px SpaceMono, monospace";
      ctx.textAlign = "right";
      ctx.fillText(`${v}`, padL - 7, y + 4);
    }
    for (let r = 0; r <= 30; r += 5) {
      const x = toX(r);
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 11px SpaceMono, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${r}`, x, h - 14);
    }
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 12px ChakraPetch, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Distance from Galactic Center (kpc)", padL + plotW * 0.5, h - 2);
    ctx.save();
    ctx.translate(14, padT + plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Speed (km/s)", 0, 0);
    ctx.restore();
    ctx.beginPath();
    for (let r = 0; r <= 30; r += 0.5) {
      const x = toX(r);
      const y = toY(observedVelocity(r));
      if (r === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let r = 30; r >= 0; r -= 0.5) {
      ctx.lineTo(toX(r), toY(newtonianVisibleVelocity(r)));
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(244, 63, 142, 0.14)";
    ctx.fill();
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = "#f43f8e";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let r = 0; r <= 30; r += 0.4) {
      const x = toX(r);
      const y = toY(newtonianVisibleVelocity(r));
      if (r === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
    const candColors = {
      wimps: "#a78bfa",
      axions: "#34d399",
      pbh: "#fbbf24",
      mond: "#fb923c"
    };
    const curvesToDraw = controls.selectedCurve === "all" ? ["wimps", "pbh", "mond"] : [controls.selectedCurve];
    for (const cid of curvesToDraw) {
      ctx.strokeStyle = candColors[cid];
      ctx.lineWidth = controls.selectedCurve === cid ? 3 : 2;
      ctx.beginPath();
      for (let r = 0; r <= 30; r += 0.4) {
        const x = toX(r);
        const y = toY(candidateRotationVelocity(r, cid));
        if (r === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let r = 0; r <= 30; r += 0.4) {
      const x = toX(r);
      const y = toY(observedVelocity(r));
      if (r === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let r = 3; r <= 28; r += 3.5) {
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(toX(r), toY(observedVelocity(r)), 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    const scanX = toX(controls.radiusKpc);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(scanX, padT);
    ctx.lineTo(scanX, padT + plotH);
    ctx.stroke();
    const vObs = Math.round(observedVelocity(controls.radiusKpc));
    const vNewt = Math.round(newtonianVisibleVelocity(controls.radiusKpc));
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(scanX, toY(vObs), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f43f8e";
    ctx.beginPath();
    ctx.arc(scanX, toY(vNewt), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "700 11px ChakraPetch, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#38bdf8";
    ctx.fillText("\u25CF Observed Stars (Flat)", padL + 4, 16);
    ctx.fillStyle = "#f43f8e";
    ctx.fillText("-- Visible Matter Only (Drops)", padL + 150, 16);
  }
  function cmbObserved(x) {
    const p1 = 1 * Math.exp(-Math.pow((x - 0.24) / 0.1, 2));
    const p2 = 0.48 * Math.exp(-Math.pow((x - 0.55) / 0.085, 2));
    const p3 = 0.45 * Math.exp(-Math.pow((x - 0.82) / 0.08, 2));
    const base = 0.08 + 0.06 * Math.exp(-x * 2);
    return base + p1 + p2 + p3;
  }
  function cmbMond(x) {
    const p1 = 0.96 * Math.exp(-Math.pow((x - 0.24) / 0.105, 2));
    const p2 = 0.55 * Math.exp(-Math.pow((x - 0.54) / 0.09, 2));
    const p3 = 0.14 * Math.exp(-Math.pow((x - 0.82) / 0.08, 2));
    const base = 0.06 + 0.05 * Math.exp(-x * 2);
    return base + p1 + p2 + p3;
  }
  function drawCmbSpectrum(canvas, controls) {
    const setup = setupHiDpiCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#070b1a");
    bg.addColorStop(1, "#101630");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const padL = 46;
    const padR = 18;
    const padT = 26;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const toX = (t) => padL + t * plotW;
    const toY = (val) => padT + plotH - val / 1.25 * plotH;
    const peakCenters = { 1: 0.24, 2: 0.55, 3: 0.82 };
    const activeCenter = peakCenters[controls.multipolePeak];
    ctx.fillStyle = "rgba(251, 191, 36, 0.13)";
    ctx.fillRect(toX(activeCenter - 0.09), padT, plotW * 0.18, plotH);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(toX(activeCenter - 0.09), padT, plotW * 0.18, plotH);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + plotH * i / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }
    const labels = [
      { peak: 1, x: 0.24, text: "Peak 1 (Geometry)" },
      { peak: 2, x: 0.55, text: "Peak 2 (Normal Matter)" },
      { peak: 3, x: 0.82, text: "Peak 3 (Dark Matter!)" }
    ];
    for (const lb of labels) {
      ctx.fillStyle = controls.multipolePeak === lb.peak ? "#fde68a" : "#94a3b8";
      ctx.font = "700 11px ChakraPetch, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(lb.text, toX(lb.x), h - 14);
    }
    if (controls.cmbCompare === "mond") {
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = "#f43f8e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const t = i / 100;
        const x = toX(t);
        const y = toY(cmbMond(t));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const t = i / 100;
        const x = toX(t);
        const y = toY(cmbObserved(t));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 4; i <= 96; i += 4) {
      const t = i / 100;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(toX(t), toY(cmbObserved(t)), 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (controls.cmbCompare === "mond") {
      const px = toX(0.82);
      const yObs = toY(cmbObserved(0.82));
      const yMond = toY(cmbMond(0.82));
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, yObs);
      ctx.lineTo(px, yMond);
      ctx.stroke();
      ctx.fillStyle = "#fde68a";
      ctx.font = "700 11px ChakraPetch, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Peak 3 Fails!", px, yObs - 8);
    }
    ctx.font = "700 11px ChakraPetch, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#38bdf8";
    ctx.fillText("\u25CF Observed CMB Data", padL + 4, 16);
    if (controls.cmbCompare === "cdm") {
      ctx.fillStyle = "#34d399";
      ctx.fillText("\u2014 Cold Dark Matter Fit (Exact Match)", padL + 145, 16);
    } else {
      ctx.fillStyle = "#f43f8e";
      ctx.fillText("-- MOND Prediction (3rd Peak Drops)", padL + 145, 16);
    }
  }
  function getBulletScanReadout(scanXPercent) {
    const gasCenter = Math.exp(-Math.pow((scanXPercent - 50) / 16, 2));
    const gravLeft = Math.exp(-Math.pow((scanXPercent - 18) / 11, 2));
    const gravRight = Math.exp(-Math.pow((scanXPercent - 82) / 11, 2));
    const pinkGasPct = Math.round(gasCenter * 96);
    const blueGravityPct = Math.round(Math.max(gravLeft, gravRight) * 95 + gasCenter * 12);
    if (scanXPercent < 32) {
      return {
        zoneLabel: "Left Outer Flank (Blue Lensing Peak)",
        pinkGasPct,
        blueGravityPct: Math.min(100, blueGravityPct),
        insight: "Strong BLUE gravity here with almost NO pink normal gas! Invisible dark matter sailed cleanly past the crash."
      };
    }
    if (scanXPercent > 68) {
      return {
        zoneLabel: "Right Outer Flank (Blue Lensing Peak)",
        pinkGasPct,
        blueGravityPct: Math.min(100, blueGravityPct),
        insight: "Strong BLUE gravity on the leading flank! Collisionless dark matter passed straight through while gas lagged behind."
      };
    }
    return {
      zoneLabel: "Central Collision Zone (Pink X-Ray Gas)",
      pinkGasPct,
      blueGravityPct: Math.min(100, blueGravityPct),
      insight: "Huge shock-heated PINK normal gas stuck in the center\u2014yet gravity is weak here! This breaks pure MOND."
    };
  }

  // src/main.ts
  var DarkMatterTribunalGame = class {
    root;
    backdrop;
    audio;
    screen = "title";
    credibility = 60;
    // Starts at 60; accurate exhibit scores + debunking leaks push up to 100+
    bestScore = 0;
    tutorialSeen = false;
    currentExhibit = "rotation";
    seenExhibits = /* @__PURE__ */ new Set();
    lockedExhibits = /* @__PURE__ */ new Set();
    // Player ratings per exhibit per candidate (0 = unscored, 1 = Weak, 2 = Partial, 3 = Strong)
    ratings = {
      rotation: { wimps: 0, axions: 0, pbh: 0, mond: 0 },
      cmb: { wimps: 0, axions: 0, pbh: 0, mond: 0 },
      bullet: { wimps: 0, axions: 0, pbh: 0, mond: 0 }
    };
    controls = {
      radiusKpc: 22,
      selectedCurve: "all",
      multipolePeak: 3,
      cmbCompare: "mond",
      xrayOpacity: 85,
      lensingOpacity: 90,
      scanXPercent: 50
    };
    // Modals & Popups
    tutorialStepIndex = null;
    activeIntroExhibit = null;
    activeGlossaryKey = null;
    // Mid-trial Data Leaks
    activeLeak = null;
    leakQueueIndex = 0;
    nextLeakTimer = 18;
    leaksResolved = 0;
    leaksMissed = 0;
    // Toast feedback
    toastMessage = "";
    toastKind = "info";
    toastTimer = 0;
    // Verdict result
    finalScore = 0;
    passedCase = null;
    // Loop state
    paused = false;
    rafId = 0;
    lastTimestamp = 0;
    leakDomTimerEl = null;
    leakDomFillEl = null;
    constructor() {
      const appEl = document.getElementById("app");
      const bgCanvas = document.getElementById("bg-canvas");
      if (!appEl || !bgCanvas) {
        throw new Error("Missing #app or #bg-canvas elements");
      }
      this.root = appEl;
      this.backdrop = new CosmicBackdrop(bgCanvas);
      this.audio = new TribunalAudio();
      this.registerWindowHandle();
      this.bindKeyboardShortcuts();
      void this.hydrateProgress();
      document.fonts?.ready.then(() => {
        this.redrawActiveCanvas();
      });
      this.render();
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    async hydrateProgress() {
      try {
        const saved = await loadState("dmt_progress_v1", {
          bestScore: 0,
          tutorialSeen: false
        });
        this.bestScore = saved.bestScore || 0;
        this.tutorialSeen = Boolean(saved.tutorialSeen);
        if (this.screen === "title") {
          this.render();
        }
      } catch {
      }
    }
    persistProgress() {
      void saveState("dmt_progress_v1", {
        bestScore: this.bestScore,
        tutorialSeen: this.tutorialSeen
      });
    }
    getStateSnapshot() {
      const score = this.screen === "gameover" ? this.finalScore : this.credibility;
      return {
        screen: this.screen,
        score,
        lives: Math.max(0, 3 - this.leaksMissed),
        targetThreshold: TARGET_THRESHOLD,
        currentExhibit: this.currentExhibit,
        completedExhibits: Array.from(this.lockedExhibits),
        leaksResolved: this.leaksResolved,
        leaksMissed: this.leaksMissed,
        passedCase: this.passedCase,
        player: {
          credibility: this.credibility,
          exhibitsLocked: this.lockedExhibits.size
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.backdrop.render();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        triggerLeakNow() {
          if (self.screen === "playing" && !self.activeLeak) {
            self.spawnNextLeak();
          }
        }
      };
    }
    bindKeyboardShortcuts() {
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing") return;
        if (e.code === "ArrowRight" || e.code === "KeyD") {
          if (this.currentExhibit === "rotation") {
            this.controls.radiusKpc = Math.min(29, this.controls.radiusKpc + 2);
          } else if (this.currentExhibit === "cmb") {
            this.controls.multipolePeak = this.controls.multipolePeak === 3 ? 1 : this.controls.multipolePeak + 1;
          } else {
            this.controls.scanXPercent = Math.min(90, this.controls.scanXPercent + 8);
          }
          this.audio.play("scan", { volume: 0.25 });
          this.render();
        } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
          if (this.currentExhibit === "rotation") {
            this.controls.radiusKpc = Math.max(2, this.controls.radiusKpc - 2);
          } else if (this.currentExhibit === "cmb") {
            this.controls.multipolePeak = this.controls.multipolePeak === 1 ? 3 : this.controls.multipolePeak - 1;
          } else {
            this.controls.scanXPercent = Math.max(10, this.controls.scanXPercent - 8);
          }
          this.audio.play("scan", { volume: 0.25 });
          this.render();
        } else if (e.code === "Digit1") {
          this.openExhibit("rotation");
        } else if (e.code === "Digit2") {
          this.openExhibit("cmb");
        } else if (e.code === "Digit3") {
          this.openExhibit("bullet");
        } else if (e.code === "Space") {
          if (this.activeGlossaryKey !== null) {
            this.activeGlossaryKey = null;
            this.render();
          } else if (this.tutorialStepIndex !== null) {
            if (this.tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
              this.tutorialStepIndex++;
            } else {
              this.tutorialStepIndex = null;
              this.tutorialSeen = true;
              this.persistProgress();
            }
            this.render();
          } else if (this.activeIntroExhibit !== null) {
            this.activeIntroExhibit = null;
            this.render();
          }
        }
      });
    }
    loop = (now) => {
      const dt = Math.min((now - this.lastTimestamp) / 1e3, 0.1);
      this.lastTimestamp = now;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.backdrop.render();
      this.rafId = requestAnimationFrame(this.loop);
    };
    stepSimulation(dt) {
      this.backdrop.update(dt);
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.toastTimer = 0;
          this.toastMessage = "";
          this.updateToastDom();
        }
      }
      if (this.screen !== "playing") return;
      const modalOpen = this.tutorialStepIndex !== null || this.activeIntroExhibit !== null || this.activeGlossaryKey !== null;
      if (modalOpen) return;
      if (this.activeLeak) {
        this.activeLeak.remainingSec -= dt;
        if (this.leakDomTimerEl) {
          this.leakDomTimerEl.textContent = `${Math.max(0, this.activeLeak.remainingSec).toFixed(1)}s`;
        }
        if (this.leakDomFillEl) {
          const pct = Math.max(
            0,
            this.activeLeak.remainingSec / this.activeLeak.event.durationSec * 100
          );
          this.leakDomFillEl.style.width = `${pct}%`;
        }
        if (this.activeLeak.remainingSec <= 0) {
          this.handleLeakTimeout();
        }
      } else if (this.leakQueueIndex < DATA_LEAKS.length) {
        this.nextLeakTimer -= dt;
        if (this.nextLeakTimer <= 0) {
          this.spawnNextLeak();
        }
      }
    }
    spawnNextLeak() {
      if (this.leakQueueIndex >= DATA_LEAKS.length) return;
      const ev = DATA_LEAKS[this.leakQueueIndex];
      this.leakQueueIndex++;
      this.activeLeak = {
        event: ev,
        remainingSec: ev.durationSec
      };
      this.audio.play("alarm");
      this.render();
    }
    handleLeakTimeout() {
      const ev = this.activeLeak?.event;
      this.activeLeak = null;
      this.leaksMissed++;
      this.credibility = Math.max(0, this.credibility - 15);
      this.nextLeakTimer = 22;
      this.audio.play("penalty");
      this.showToast(
        `Data Leak Unchecked! -15 Credibility (${ev?.title ?? "Telemetry Error"})`,
        "bad",
        4.2
      );
      this.render();
    }
    handleLeakAction(action) {
      if (!this.activeLeak) return;
      const ev = this.activeLeak.event;
      this.activeLeak = null;
      this.nextLeakTimer = 24;
      if (action === ev.correctAction) {
        this.leaksResolved++;
        this.credibility = Math.min(100, this.credibility + 12);
        this.audio.play("debunk");
        this.showToast(`+12 Credibility! ${ev.explanation}`, "good", 4.5);
      } else {
        this.leaksMissed++;
        this.credibility = Math.max(0, this.credibility - 10);
        this.audio.play("penalty");
        const expected = ev.correctAction === "debunk" ? "DEBUNK" : "RE-CLASSIFY";
        this.showToast(`Wrong call (-10). Best action: ${expected}. ${ev.explanation}`, "bad", 5);
      }
      this.render();
    }
    showToast(msg, kind, durationSec = 3.2) {
      this.toastMessage = msg;
      this.toastKind = kind;
      this.toastTimer = durationSec;
      this.updateToastDom();
    }
    updateToastDom() {
      let el = document.getElementById("dmt-toast");
      if (!this.toastMessage) {
        if (el) el.remove();
        return;
      }
      if (!el) {
        el = document.createElement("div");
        el.id = "dmt-toast";
        document.body.appendChild(el);
      }
      el.className = `toast ${this.toastKind}`;
      el.textContent = this.toastMessage;
    }
    startNewTrial(openTutorial = false) {
      void this.audio.unlockAndStart();
      this.audio.play("click");
      this.screen = "playing";
      this.credibility = 60;
      this.currentExhibit = "rotation";
      this.seenExhibits.clear();
      this.lockedExhibits.clear();
      this.ratings = {
        rotation: { wimps: 0, axions: 0, pbh: 0, mond: 0 },
        cmb: { wimps: 0, axions: 0, pbh: 0, mond: 0 },
        bullet: { wimps: 0, axions: 0, pbh: 0, mond: 0 }
      };
      this.controls = {
        radiusKpc: 22,
        selectedCurve: "all",
        multipolePeak: 3,
        cmbCompare: "mond",
        xrayOpacity: 85,
        lensingOpacity: 90,
        scanXPercent: 50
      };
      this.activeLeak = null;
      this.leakQueueIndex = 0;
      this.nextLeakTimer = 17;
      this.leaksResolved = 0;
      this.leaksMissed = 0;
      this.passedCase = null;
      this.finalScore = 0;
      this.activeGlossaryKey = null;
      if (openTutorial || !this.tutorialSeen) {
        this.tutorialStepIndex = 0;
        this.activeIntroExhibit = null;
      } else {
        this.tutorialStepIndex = null;
        this.openExhibit("rotation", false);
        return;
      }
      this.render();
    }
    openExhibit(id, playSound = true) {
      if (playSound) this.audio.play("toggle");
      this.currentExhibit = id;
      if (!this.seenExhibits.has(id)) {
        this.seenExhibits.add(id);
        this.activeIntroExhibit = id;
      }
      this.render();
    }
    setCandidateRating(candId, rating) {
      if (this.lockedExhibits.has(this.currentExhibit)) return;
      this.ratings[this.currentExhibit][candId] = rating;
      this.audio.play("click", { rate: 0.92 + rating * 0.08 });
      this.render();
    }
    lockCurrentExhibit() {
      const ex = EXHIBITS.find((e) => e.id === this.currentExhibit);
      if (!ex || this.lockedExhibits.has(ex.id)) return;
      const currentRatings = this.ratings[ex.id];
      const allRated = CANDIDATES.every((c) => currentRatings[c.id] > 0);
      if (!allRated) {
        this.audio.play("penalty");
        this.showToast("Rate all 4 candidates before locking this exhibit!", "bad", 2.8);
        return;
      }
      let exactMatches = 0;
      let closeMatches = 0;
      for (const c of CANDIDATES) {
        const diff = Math.abs(currentRatings[c.id] - ex.truthRatings[c.id]);
        if (diff === 0) exactMatches++;
        else if (diff === 1) closeMatches++;
      }
      const delta = exactMatches * 4 + closeMatches * 1 - (4 - exactMatches - closeMatches) * 3;
      this.credibility = Math.max(0, Math.min(100, this.credibility + delta));
      this.lockedExhibits.add(ex.id);
      this.audio.play("score_up");
      const sign = delta >= 0 ? `+${delta}` : `${delta}`;
      this.showToast(
        `${ex.code} Locked! ${exactMatches}/4 exact evidence matches (${sign} Credibility).`,
        delta >= 6 ? "good" : "info",
        3.8
      );
      const nextEx = EXHIBITS.find((e) => !this.lockedExhibits.has(e.id));
      if (nextEx) {
        this.currentExhibit = nextEx.id;
        if (!this.seenExhibits.has(nextEx.id)) {
          this.seenExhibits.add(nextEx.id);
          this.activeIntroExhibit = nextEx.id;
        }
      }
      this.render();
    }
    deliverVerdict() {
      if (this.lockedExhibits.size < EXHIBITS.length) return;
      this.activeLeak = null;
      this.audio.play("gavel");
      let totalDiff = 0;
      const maxDiff = EXHIBITS.length * CANDIDATES.length * 2;
      for (const ex of EXHIBITS) {
        for (const c of CANDIDATES) {
          totalDiff += Math.abs(this.ratings[ex.id][c.id] - ex.truthRatings[c.id]);
        }
      }
      const accuracyPct = Math.round((maxDiff - totalDiff) / maxDiff * 100);
      this.finalScore = Math.max(0, Math.min(100, Math.round(accuracyPct * 0.65 + this.credibility * 0.35)));
      this.passedCase = this.finalScore >= TARGET_THRESHOLD;
      if (this.finalScore > this.bestScore) {
        this.bestScore = this.finalScore;
        this.persistProgress();
      }
      if (this.passedCase) {
        this.backdrop.spawnBurst("#34d399");
      }
      this.screen = "gameover";
      this.render();
    }
    redrawActiveCanvas() {
      if (this.screen !== "playing") return;
      if (this.currentExhibit === "rotation") {
        const canvas = document.getElementById("rotation-canvas");
        if (canvas) drawRotationCurve(canvas, this.controls);
      } else if (this.currentExhibit === "cmb") {
        const canvas = document.getElementById("cmb-canvas");
        if (canvas) drawCmbSpectrum(canvas, this.controls);
      }
    }
    render() {
      this.leakDomTimerEl = null;
      this.leakDomFillEl = null;
      if (this.screen === "title") {
        this.renderTitleScreen();
        return;
      }
      if (this.screen === "gameover") {
        this.renderVerdictScreen();
        return;
      }
      this.renderPlayingScreen();
      requestAnimationFrame(() => this.redrawActiveCanvas());
    }
    renderTitleScreen() {
      const bestBadge = this.bestScore > 0 ? `<div class="stat-pill good">Best Tribunal Score: ${this.bestScore}%</div>` : "";
      this.root.innerHTML = `
      <div class="title-screen">
        <div class="title-badge">Astrophysics Courtroom Simulation</div>
        <h1 class="title-heading">DARK MATTER TRIBUNAL</h1>
        <p class="title-sub">
          Preside as Astrophysics Judge! Cross-examine galaxy rotation curves, early-universe CMB peaks,
          and the colliding <strong>Bullet Cluster</strong> to decide which theory best explains missing galactic gravity.
        </p>
        <div class="title-candidates">
          ${CANDIDATES.map(
        (c) => `
            <div class="title-cand-card">
              <img src="${c.spritePath}" alt="${c.name}" />
              <div class="title-cand-name">${c.name}</div>
              <div class="title-cand-tag">${c.tagline}</div>
            </div>
          `
      ).join("")}
        </div>
        ${bestBadge}
        <div class="title-actions">
          <button id="btn-start-game" class="btn btn-primary">Start Tribunal</button>
          <button id="btn-start-tutorial" class="btn">Interactive Tutorial</button>
        </div>
      </div>
    `;
      document.getElementById("btn-start-game")?.addEventListener("click", () => {
        this.startNewTrial(false);
      });
      document.getElementById("btn-start-tutorial")?.addEventListener("click", () => {
        this.startNewTrial(true);
      });
    }
    renderPlayingScreen() {
      const ex = EXHIBITS.find((e) => e.id === this.currentExhibit) ?? EXHIBITS[0];
      const exRatings = this.ratings[ex.id];
      const isLocked = this.lockedExhibits.has(ex.id);
      const allCurrentRated = CANDIDATES.every((c) => exRatings[c.id] > 0);
      const allExhibitsLocked = this.lockedExhibits.size === EXHIBITS.length;
      const credClass = this.credibility >= TARGET_THRESHOLD ? "good" : this.credibility < 45 ? "warn" : "";
      const glossaryOpen = this.activeGlossaryKey !== null;
      this.root.innerHTML = `
      <div class="hud-shell" style="${glossaryOpen ? "display:none;" : ""}">
        <header class="top-bar">
          <div class="top-brand">
            <span class="top-title">DARK MATTER TRIBUNAL</span>
          </div>
          <nav class="exhibit-tabs" aria-label="Evidence Exhibits">
            ${EXHIBITS.map((item) => {
        const done = this.lockedExhibits.has(item.id);
        const active = item.id === this.currentExhibit;
        return `
                <button class="exhibit-tab ${active ? "active" : ""} ${done ? "done" : ""}" data-exhibit="${item.id}">
                  ${done ? "\u2713 " : ""}${item.code}
                </button>
              `;
      }).join("")}
          </nav>
          <div class="top-stats">
            <span class="stat-pill ${credClass}">Credibility: ${this.credibility} / ${TARGET_THRESHOLD}+</span>
            <button id="btn-help" class="btn btn-sm" title="Tutorial">? Guide</button>
            <button id="btn-mute" class="btn btn-sm" title="Toggle Audio">${this.audio.isMuted() ? "Audio: Off" : "Audio: On"}</button>
          </div>
        </header>

        ${this.renderWizardBannerMarkup()}

        <main class="desk-grid">
          <section class="desk-panel">
            <div class="panel-header">
              <div class="panel-title-wrap">
                <span class="panel-kicker">${ex.code} \xB7 ${ex.instrument}</span>
                <h2 class="panel-title">${ex.title}</h2>
              </div>
              <button id="btn-exhibit-info" class="btn btn-sm">Explain Exhibit</button>
            </div>
            <div class="panel-body">
              ${this.renderExhibitBody(ex.id)}
              <div class="glossary-strip">
                <span style="font-size:12px;color:#94a3b8;font-weight:700;">Tap to define:</span>
                ${ex.glossaryKeys.map((k) => {
        const g = GLOSSARY[k];
        return g ? `<button class="glossary-chip" data-glossary="${k}">${g.term}</button>` : "";
      }).join("")}
              </div>
            </div>
          </section>

          <section class="desk-panel">
            <div class="panel-header">
              <div class="panel-title-wrap">
                <span class="panel-kicker">Judge's Evidence Desk</span>
                <h2 class="panel-title">Score the 4 Candidates</h2>
              </div>
              <span class="stat-pill">${this.lockedExhibits.size}/3 Exhibits Locked</span>
            </div>
            <div class="panel-body">
              <div class="cand-list">
                ${CANDIDATES.map((cand) => {
        const val = exRatings[cand.id];
        return `
                    <div class="cand-row ${val > 0 ? "scored" : ""}">
                      <div class="cand-top">
                        <img class="cand-icon" src="${cand.spritePath}" alt="${cand.name}" />
                        <div class="cand-meta">
                          <div class="cand-name">${cand.name}</div>
                          <div class="cand-desc">${cand.tagline}</div>
                        </div>
                      </div>
                      <div class="cand-clue"><strong>${ex.code}:</strong> ${ex.candidateClues[cand.id]}</div>
                      <div class="rating-group">
                        <button class="rate-btn ${val === 1 ? "selected-1" : ""}" data-cand="${cand.id}" data-rate="1" ${isLocked ? "disabled" : ""}>1 \xB7 Weak</button>
                        <button class="rate-btn ${val === 2 ? "selected-2" : ""}" data-cand="${cand.id}" data-rate="2" ${isLocked ? "disabled" : ""}>2 \xB7 Partial</button>
                        <button class="rate-btn ${val === 3 ? "selected-3" : ""}" data-cand="${cand.id}" data-rate="3" ${isLocked ? "disabled" : ""}>3 \xB7 Strong</button>
                      </div>
                    </div>
                  `;
      }).join("")}
              </div>
            </div>
            <div class="desk-footer">
              ${allExhibitsLocked ? `<button id="btn-deliver-verdict" class="btn btn-gold" style="width:100%;">Deliver Final Verdict</button>` : isLocked ? `<span style="font-size:14px;color:#34d399;font-weight:700;">\u2713 ${ex.code} Locked! Switch tabs to finish remaining exhibits.</span>` : `<button id="btn-lock-exhibit" class="btn btn-primary" style="width:100%;" ${allCurrentRated ? "" : "disabled"}>
                      ${allCurrentRated ? `Confirm & Lock ${ex.code} Scores` : "Rate all 4 candidates to lock exhibit"}
                    </button>`}
            </div>
          </section>
        </main>
      </div>
      ${glossaryOpen ? "" : this.renderActiveLeakMarkup()}
      ${this.renderModalMarkup()}
    `;
      this.bindPlayingEvents();
    }
    renderWizardBannerMarkup() {
      if (this.tutorialStepIndex !== null) {
        const step = TUTORIAL_STEPS[this.tutorialStepIndex];
        const isLast = this.tutorialStepIndex === TUTORIAL_STEPS.length - 1;
        return `
        <section class="wizard-banner" aria-label="Interactive Tutorial">
          <div class="wizard-copy">
            <span class="wizard-kicker">Interactive Tutorial \xB7 Step ${step.stepNumber} of ${TUTORIAL_STEPS.length}</span>
            <div class="wizard-title">${step.title}</div>
            <div class="wizard-body">${step.body} <strong>${step.tip}</strong></div>
          </div>
          <div class="wizard-actions">
            <button id="btn-tut-skip" class="btn btn-sm">Skip</button>
            ${this.tutorialStepIndex > 0 ? `<button id="btn-tut-prev" class="btn btn-sm">Back</button>` : ""}
            <button id="btn-tut-next" class="btn btn-gold btn-sm">${isLast ? "Start Trial" : "Next"}</button>
          </div>
        </section>
      `;
      }
      if (this.activeIntroExhibit !== null) {
        const ex = EXHIBITS.find((e) => e.id === this.activeIntroExhibit);
        if (!ex) return "";
        return `
        <section class="wizard-banner" aria-label="Exhibit Explanation">
          <div class="wizard-copy">
            <span class="wizard-kicker">${ex.code} Auto-Briefing \xB7 ${ex.instrument}</span>
            <div class="wizard-title">${ex.introTitle}</div>
            <div class="wizard-body">${ex.introBody} <strong>Tip:</strong> ${ex.introKeyClue}</div>
          </div>
          <div class="wizard-actions">
            <button id="btn-close-intro" class="btn btn-primary btn-sm">Got It</button>
          </div>
        </section>
      `;
      }
      return "";
    }
    renderExhibitBody(id) {
      if (id === "rotation") {
        const r = this.controls.radiusKpc;
        const obsV = Math.round(observedVelocity(r));
        const newtV = Math.round(newtonianVisibleVelocity(r));
        const gap = Math.max(0, obsV - newtV);
        const selectedNote = this.controls.selectedCurve === "all" ? "Comparing WIMPs, PBHs, and MOND curves against real telescope data." : `${CANDIDATES.find((c) => c.id === this.controls.selectedCurve)?.name}: predicts ${Math.round(
          candidateRotationVelocity(r, this.controls.selectedCurve)
        )} km/s at ${r} kpc.`;
        return `
        <div class="exhibit-stage">
          <canvas id="rotation-canvas" class="exhibit-canvas"></canvas>
        </div>
        <div class="controls-box">
          <div class="control-row">
            <span class="control-label">Galactic Radius Scanner</span>
            <span class="control-value">${r} kpc \xB7 Observed ${obsV} km/s vs Visible ${newtV} km/s</span>
          </div>
          <input id="slider-radius" type="range" min="2" max="29" step="1" value="${r}" />
          <div class="control-row">
            <span class="control-label">Overlay Model Curve:</span>
            <div class="pill-group">
              ${["all", "wimps", "axions", "pbh", "mond"].map(
          (key) => `
                  <button class="pill-btn ${this.controls.selectedCurve === key ? "active" : ""}" data-curve="${key}">
                    ${key === "all" ? "All" : CANDIDATES.find((c) => c.id === key)?.shortName}
                  </button>
                `
        ).join("")}
            </div>
          </div>
        </div>
        <div class="readout-box">
          <strong>Missing Gravity Gap at ${r} kpc: +${gap} km/s.</strong> ${selectedNote}
        </div>
      `;
      }
      if (id === "cmb") {
        const peak = this.controls.multipolePeak;
        const peakNotes = {
          1: "Peak 1 measures the overall shape (flatness) of space\u2014both models can roughly match Peak 1.",
          2: "Peak 2 measures how much ordinary atomic (baryonic) matter bounced back from light pressure.",
          3: "Peak 3 is the clincher! Only real non-glowing dark matter (WIMPs / Axions) keeps Peak 3 tall. MOND collapses here!"
        };
        return `
        <div class="exhibit-stage">
          <canvas id="cmb-canvas" class="exhibit-canvas"></canvas>
        </div>
        <div class="controls-box">
          <div class="control-row">
            <span class="control-label">Inspect Acoustic Peak:</span>
            <div class="pill-group">
              ${[1, 2, 3].map(
          (p) => `
                  <button class="pill-btn ${peak === p ? "active" : ""}" data-peak="${p}">Peak ${p}</button>
                `
        ).join("")}
            </div>
          </div>
          <div class="control-row">
            <span class="control-label">Compare Theoretical Fit:</span>
            <div class="pill-group">
              <button class="pill-btn ${this.controls.cmbCompare === "cdm" ? "active" : ""}" data-cmb-fit="cdm">Cold Dark Matter (WIMPs/Axions)</button>
              <button class="pill-btn pink ${this.controls.cmbCompare === "mond" ? "active" : ""}" data-cmb-fit="mond">MOND (No Dark Matter)</button>
            </div>
          </div>
        </div>
        <div class="readout-box">
          <strong>Peak ${peak} Inspector:</strong> ${peakNotes[peak]}
        </div>
      `;
      }
      const scan = getBulletScanReadout(this.controls.scanXPercent);
      return `
      <div class="exhibit-stage">
        <div class="bullet-wrap">
          <img
            class="bullet-img xray"
            src="assets/exhibits/bullet_cluster_xray.png"
            alt="Bullet Cluster Pink X-Ray Gas"
            style="opacity: ${this.controls.xrayOpacity / 100};"
          />
          <img
            class="bullet-img lensing"
            src="assets/exhibits/bullet_cluster_lensing.png"
            alt="Bullet Cluster Blue Gravitational Lensing"
            style="opacity: ${this.controls.lensingOpacity / 100};"
          />
          <div class="bullet-scanline" style="left: ${this.controls.scanXPercent}%;"></div>
          <div class="bullet-overlay-badges">
            <span class="layer-tag pink">PINK: Hot Normal Gas (${this.controls.xrayOpacity}%)</span>
            <span class="layer-tag blue">BLUE: Gravity Lensing (${this.controls.lensingOpacity}%)</span>
          </div>
        </div>
      </div>
      <div class="controls-box">
        <div class="control-row">
          <span class="control-label">Spectrum Overlay Layers:</span>
          <div class="pill-group">
            <button id="btn-xray-toggle" class="pill-btn pink ${this.controls.xrayOpacity > 0 ? "active" : ""}">
              ${this.controls.xrayOpacity > 0 ? "Hide Pink" : "Show Pink"}
            </button>
            <button id="btn-lens-toggle" class="pill-btn blue ${this.controls.lensingOpacity > 0 ? "active" : ""}">
              ${this.controls.lensingOpacity > 0 ? "Hide Blue" : "Show Blue"}
            </button>
          </div>
        </div>
        <div class="control-row">
          <span class="control-label">Cross-Section Mass Scanner</span>
          <span class="control-value">Pink Gas ${scan.pinkGasPct}% \xB7 Blue Gravity ${scan.blueGravityPct}%</span>
        </div>
        <input id="slider-bullet-scan" class="gold-slider" type="range" min="10" max="90" step="1" value="${this.controls.scanXPercent}" />
      </div>
      <div class="readout-box">
        <strong>${scan.zoneLabel}:</strong> ${scan.insight}
      </div>
    `;
    }
    renderActiveLeakMarkup() {
      if (!this.activeLeak) return "";
      const { event, remainingSec } = this.activeLeak;
      const pct = Math.max(0, remainingSec / event.durationSec * 100);
      return `
      <aside class="leak-overlay" role="alertdialog" aria-label="Sudden Data Leak Alert">
        <div class="leak-top">
          <span class="leak-badge">\u26A0 Sudden Data Leak \xB7 ${event.source}</span>
          <span id="leak-timer-text" class="leak-timer">${remainingSec.toFixed(1)}s</span>
        </div>
        <div class="leak-bar-track">
          <div id="leak-bar-fill" class="leak-bar-fill" style="width:${pct}%;"></div>
        </div>
        <div class="leak-title">${event.title}</div>
        <div class="leak-body">${event.claim}</div>
        <div class="leak-actions">
          <button id="btn-leak-debunk" class="btn btn-pink">Debunk (Bad Claim)</button>
          <button id="btn-leak-reclassify" class="btn btn-primary">Re-classify (Sensor Noise)</button>
        </div>
      </aside>
    `;
    }
    renderModalMarkup() {
      if (this.activeGlossaryKey !== null) {
        const g = GLOSSARY[this.activeGlossaryKey];
        if (!g) return "";
        return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <span class="modal-kicker">Plain-Language Science Glossary</span>
            <h2 class="modal-title">${g.term}</h2>
            <p class="modal-text">${g.plainDefinition}</p>
            <div class="modal-callout"><strong>Everyday Analogy:</strong> ${g.everydayAnalogy}</div>
            <div class="modal-actions" style="justify-content:flex-end;">
              <button id="btn-close-glossary" class="btn btn-primary">Got It</button>
            </div>
          </div>
        </div>
      `;
      }
      return "";
    }
    renderVerdictScreen() {
      const totals = CANDIDATES.map((c) => {
        const playerSum = EXHIBITS.reduce((acc, ex) => acc + this.ratings[ex.id][c.id], 0);
        const truthSum = EXHIBITS.reduce((acc, ex) => acc + ex.truthRatings[c.id], 0);
        return { cand: c, playerSum, truthSum };
      }).sort((a, b) => b.truthSum - a.truthSum);
      const passed = Boolean(this.passedCase);
      this.root.innerHTML = `
      <div class="modal-backdrop" style="background: rgba(4, 7, 18, 0.58);">
        <div class="modal-card" style="width: min(740px, 100%);">
          <span class="modal-kicker">Final Astrophysics Tribunal Verdict</span>
          <h2 class="modal-title">${passed ? "Case Passed \u2014 Evidence Upheld!" : "Case Needs Review \u2014 Below Threshold"}</h2>

          <div class="verdict-score-banner">
            <div>
              <div style="font-size:13px;color:#94a3b8;">Final Tribunal Score (Target: ${TARGET_THRESHOLD}%)</div>
              <div class="verdict-score-big">${this.finalScore}%</div>
            </div>
            <div style="text-align:right;">
              <div class="${passed ? "verdict-status-pass" : "verdict-status-fail"}">
                ${passed ? "\u2713 TRIBUNAL CERTIFIED" : "\u2715 RETRIAL RECOMMENDED"}
              </div>
              <div style="font-size:13px;color:#cbd5e1;">
                Leaks Handled: ${this.leaksResolved} \xB7 Missed: ${this.leaksMissed}
              </div>
            </div>
          </div>

          <div class="modal-callout">
            <strong>Why Particle Dark Matter Won:</strong> While MOND matches single galaxy rotation curves nicely,
            it struggles with the <strong>3rd CMB Acoustic Peak</strong> and breaks down in the <strong>Bullet Cluster</strong>,
            where blue gravitational lensing sailed cleanly past the pink hot normal gas. Real collisionless particles
            (like <strong>WIMPs</strong> and <strong>Ultralight Axions</strong>) explain all three exhibits together!
          </div>

          <div class="verdict-grid">
            ${totals.map(
        (t) => `
              <div class="verdict-card ${t.truthSum >= 9 ? "winner" : ""}">
                <img src="${t.cand.spritePath}" alt="${t.cand.name}" />
                <div>
                  <div class="cand-name">${t.cand.name}</div>
                  <div style="font-size:13px;color:#cbd5e1;">
                    Your Score: <strong>${t.playerSum}/9</strong> \xB7 Evidence Consensus: <strong>${t.truthSum}/9</strong>
                  </div>
                  <div style="font-size:12px;color:#94a3b8;margin-top:2px;">${t.cand.realWorldNote}</div>
                </div>
              </div>
            `
      ).join("")}
          </div>

          <div class="modal-actions">
            <button id="btn-back-title" class="btn">Main Title</button>
            <button id="btn-play-again" class="btn btn-gold">Preside Over New Trial</button>
          </div>
        </div>
      </div>
    `;
      document.getElementById("btn-back-title")?.addEventListener("click", () => {
        this.audio.play("click");
        this.screen = "title";
        this.render();
      });
      document.getElementById("btn-play-again")?.addEventListener("click", () => {
        this.startNewTrial(false);
      });
    }
    bindPlayingEvents() {
      this.root.querySelectorAll("[data-exhibit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.exhibit;
          if (id) this.openExhibit(id);
        });
      });
      document.getElementById("btn-help")?.addEventListener("click", () => {
        this.audio.play("click");
        this.tutorialStepIndex = 0;
        this.render();
      });
      document.getElementById("btn-mute")?.addEventListener("click", () => {
        this.audio.toggleMute();
        this.render();
      });
      document.getElementById("btn-exhibit-info")?.addEventListener("click", () => {
        this.audio.play("click");
        this.activeIntroExhibit = this.currentExhibit;
        this.render();
      });
      this.root.querySelectorAll("[data-glossary]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.play("click");
          this.activeGlossaryKey = btn.dataset.glossary ?? null;
          this.render();
        });
      });
      this.root.querySelectorAll("[data-cand]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const cand = btn.dataset.cand;
          const rate = Number(btn.dataset.rate);
          if (cand && rate) this.setCandidateRating(cand, rate);
        });
      });
      const radiusSlider = document.getElementById("slider-radius");
      radiusSlider?.addEventListener("input", () => {
        this.controls.radiusKpc = Number(radiusSlider.value);
        this.audio.play("scan", { volume: 0.22 });
        this.render();
      });
      this.root.querySelectorAll("[data-curve]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.controls.selectedCurve = btn.dataset.curve || "all";
          this.audio.play("toggle");
          this.render();
        });
      });
      this.root.querySelectorAll("[data-peak]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.controls.multipolePeak = Number(btn.dataset.peak);
          this.audio.play("scan", { volume: 0.35 });
          this.render();
        });
      });
      this.root.querySelectorAll("[data-cmb-fit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.controls.cmbCompare = btn.dataset.cmbFit === "cdm" ? "cdm" : "mond";
          this.audio.play("toggle");
          this.render();
        });
      });
      document.getElementById("btn-xray-toggle")?.addEventListener("click", () => {
        this.controls.xrayOpacity = this.controls.xrayOpacity > 0 ? 0 : 88;
        this.audio.play("toggle");
        this.render();
      });
      document.getElementById("btn-lens-toggle")?.addEventListener("click", () => {
        this.controls.lensingOpacity = this.controls.lensingOpacity > 0 ? 0 : 92;
        this.audio.play("toggle");
        this.render();
      });
      const bulletSlider = document.getElementById("slider-bullet-scan");
      bulletSlider?.addEventListener("input", () => {
        this.controls.scanXPercent = Number(bulletSlider.value);
        this.audio.play("scan", { volume: 0.22 });
        this.render();
      });
      document.getElementById("btn-lock-exhibit")?.addEventListener("click", () => {
        this.lockCurrentExhibit();
      });
      document.getElementById("btn-deliver-verdict")?.addEventListener("click", () => {
        this.deliverVerdict();
      });
      this.leakDomTimerEl = document.getElementById("leak-timer-text");
      this.leakDomFillEl = document.getElementById("leak-bar-fill");
      document.getElementById("btn-leak-debunk")?.addEventListener("click", () => {
        this.handleLeakAction("debunk");
      });
      document.getElementById("btn-leak-reclassify")?.addEventListener("click", () => {
        this.handleLeakAction("reclassify");
      });
      document.getElementById("btn-tut-skip")?.addEventListener("click", () => {
        this.audio.play("click");
        this.tutorialStepIndex = null;
        this.tutorialSeen = true;
        this.persistProgress();
        if (!this.seenExhibits.has(this.currentExhibit)) {
          this.seenExhibits.add(this.currentExhibit);
          this.activeIntroExhibit = this.currentExhibit;
        }
        this.render();
      });
      document.getElementById("btn-tut-prev")?.addEventListener("click", () => {
        this.audio.play("click");
        if (this.tutorialStepIndex !== null && this.tutorialStepIndex > 0) {
          this.tutorialStepIndex--;
          this.render();
        }
      });
      document.getElementById("btn-tut-next")?.addEventListener("click", () => {
        this.audio.play("click");
        if (this.tutorialStepIndex === null) return;
        if (this.tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
          this.tutorialStepIndex++;
          this.render();
        } else {
          this.tutorialStepIndex = null;
          this.tutorialSeen = true;
          this.persistProgress();
          if (!this.seenExhibits.has(this.currentExhibit)) {
            this.seenExhibits.add(this.currentExhibit);
            this.activeIntroExhibit = this.currentExhibit;
          }
          this.render();
        }
      });
      document.getElementById("btn-close-intro")?.addEventListener("click", () => {
        this.audio.play("click");
        this.activeIntroExhibit = null;
        this.render();
      });
      document.getElementById("btn-close-glossary")?.addEventListener("click", () => {
        this.audio.play("click");
        this.activeGlossaryKey = null;
        this.render();
      });
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new DarkMatterTribunalGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvYmFja2Ryb3AudHMiLCAiLi4vc3JjL2RhdGEudHMiLCAiLi4vc3JjL2V4aGliaXRzLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFNGWF9UUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby90cmlidW5hbF9iZ20ubXAzJyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vY2xpY2sud2F2JyxcbiAgdG9nZ2xlOiAnYXNzZXRzL2F1ZGlvL3RvZ2dsZS53YXYnLFxuICBzY2FuOiAnYXNzZXRzL2F1ZGlvL3NjYW4ud2F2JyxcbiAgc2NvcmVfdXA6ICdhc3NldHMvYXVkaW8vc2NvcmVfdXAud2F2JyxcbiAgYWxhcm06ICdhc3NldHMvYXVkaW8vYWxhcm0ud2F2JyxcbiAgZGVidW5rOiAnYXNzZXRzL2F1ZGlvL2RlYnVuay53YXYnLFxuICBwZW5hbHR5OiAnYXNzZXRzL2F1ZGlvL3BlbmFsdHkud2F2JyxcbiAgZ2F2ZWw6ICdhc3NldHMvYXVkaW8vZ2F2ZWwud2F2Jyxcbn07XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9IEV4Y2x1ZGU8a2V5b2YgdHlwZW9mIFNGWF9UUkFDS1MsICdiZ20nPjtcblxuZXhwb3J0IGNsYXNzIFRyaWJ1bmFsQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdkbXRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChTRlhfVFJBQ0tTKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHJhdGU/OiBudW1iZXI7IHZvbHVtZT86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgdGhpcy5tYW5hZ2VyLmxvYWQoU0ZYX1RSQUNLUykudGhlbigoKSA9PiB7XG4gICAgICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gICAgICB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImludGVyZmFjZSBEdXN0TW90ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG59XG5cbmludGVyZmFjZSBCdXJzdFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjbGFzcyBDb3NtaWNCYWNrZHJvcCB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBiZ0ltYWdlOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGJnTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcbiAgcHJpdmF0ZSBtb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIGJ1cnN0czogQnVyc3RQYXJ0aWNsZVtdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBhY3F1aXJlIDJEIGNhbnZhcyBjb250ZXh0IGZvciBiYWNrZHJvcCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuYmdJbWFnZSA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuYmdJbWFnZS5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuYmdJbWFnZS5zcmMgPSAnYXNzZXRzL2JhY2tncm91bmRzL2NvdXJ0cm9vbV9kZXNrLnBuZyc7XG5cbiAgICB0aGlzLmluaXRNb3RlcygpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplID0gKCk6IHZvaWQgPT4ge1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBpbml0TW90ZXMoKTogdm9pZCB7XG4gICAgY29uc3QgY29sb3JzID0gWycjN2RkM2ZjJywgJyNmYmJmMjQnLCAnI2Y0NzJiNicsICcjOTNjNWZkJywgJyNlMmU4ZjAnXTtcbiAgICB0aGlzLm1vdGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0MjsgaSsrKSB7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICByOiAxICsgTWF0aC5yYW5kb20oKSAqIDIuMixcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDA4LFxuICAgICAgICB2eTogLTAuMDA0IC0gTWF0aC5yYW5kb20oKSAqIDAuMDA4LFxuICAgICAgICBhbHBoYTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjU1LFxuICAgICAgICBjb2xvcjogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gd2luZG93LmlubmVyV2lkdGggfHwgMTI4MDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodCB8fCA3MjA7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiBkcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH1cblxuICBzcGF3bkJ1cnN0KGNvbG9yID0gJyNmYmJmMjQnKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5oZWlnaHQgKiAwLjQ1O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzY7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDM2ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4yO1xuICAgICAgY29uc3Qgc3BlZWQgPSA5MCArIE1hdGgucmFuZG9tKCkgKiAyMjA7XG4gICAgICB0aGlzLmJ1cnN0cy5wdXNoKHtcbiAgICAgICAgeDogY3gsXG4gICAgICAgIHk6IGN5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC43ICsgTWF0aC5yYW5kb20oKSAqIDAuNSxcbiAgICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gJyMzOGJkZjgnIDogaSAlIDMgPT09IDEgPyAnI2Y0M2Y4ZScgOiBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWluKE1hdGgubWF4KGR0LCAwKSwgMC4xKTtcbiAgICB0aGlzLnRpbWUgKz0gY2xhbXBlZDtcblxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBtLnggPSAobS54ICsgbS52eCAqIGNsYW1wZWQgKyAxKSAlIDE7XG4gICAgICBtLnkgPSAobS55ICsgbS52eSAqIGNsYW1wZWQgKyAxKSAlIDE7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYnVyc3RzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBiID0gdGhpcy5idXJzdHNbaV07XG4gICAgICBiLmxpZmUgKz0gY2xhbXBlZDtcbiAgICAgIGIueCArPSBiLnZ4ICogY2xhbXBlZDtcbiAgICAgIGIueSArPSBiLnZ5ICogY2xhbXBlZDtcbiAgICAgIGIudnggKj0gMC45NjtcbiAgICAgIGIudnkgKj0gMC45NjtcbiAgICAgIGlmIChiLmxpZmUgPj0gYi5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuYnVyc3RzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDcwYjE4JztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBpZiAodGhpcy5iZ0xvYWRlZCAmJiB0aGlzLmJnSW1hZ2UubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltYWdlLm5hdHVyYWxXaWR0aCAvIHRoaXMuYmdJbWFnZS5uYXR1cmFsSGVpZ2h0O1xuICAgICAgY29uc3Qgdmlld0FzcGVjdCA9IHcgLyBoO1xuICAgICAgbGV0IGRyYXdXID0gdztcbiAgICAgIGxldCBkcmF3SCA9IGg7XG4gICAgICBsZXQgb2Zmc2V0WCA9IDA7XG4gICAgICBsZXQgb2Zmc2V0WSA9IDA7XG4gICAgICAvLyBTdWJ0bGUgc2xvdyBicmVhdGhpbmcgem9vbVxuICAgICAgY29uc3Qgem9vbSA9IDEuMDMgKyBNYXRoLnNpbih0aGlzLnRpbWUgKiAwLjIyKSAqIDAuMDE1O1xuICAgICAgaWYgKHZpZXdBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgICAgZHJhd1cgPSB3ICogem9vbTtcbiAgICAgICAgZHJhd0ggPSAodyAvIGltZ0FzcGVjdCkgKiB6b29tO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZHJhd0ggPSBoICogem9vbTtcbiAgICAgICAgZHJhd1cgPSBoICogaW1nQXNwZWN0ICogem9vbTtcbiAgICAgIH1cbiAgICAgIG9mZnNldFggPSAodyAtIGRyYXdXKSAqIDAuNTtcbiAgICAgIG9mZnNldFkgPSAoaCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltYWdlLCBvZmZzZXRYLCBvZmZzZXRZLCBkcmF3VywgZHJhd0gpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBkYXJrIHZpZ25ldHRlIGZvciBVSSBsZWdpYmlsaXR5XG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC41LCBoICogMC40NSwgTWF0aC5taW4odywgaCkgKiAwLjE1LCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzgpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDcsIDExLCAyNCwgMC4xNiknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg0LCA3LCAxOCwgMC42OCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBTdWJ0bGUgcHVsc2luZyBjb3NtaWMgbGVuc2luZyByaW5nc1xuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy50aW1lICogMC45KTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDU2LCAxODksIDI0OCwgJHswLjA2ICsgcHVsc2UgKiAwLjA1fSlgO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmModyAqIDAuNzIsIGggKiAwLjM0LCBNYXRoLm1pbih3LCBoKSAqICgwLjE2ICsgcHVsc2UgKiAwLjAxNSksIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNDQsIDYzLCAxNDIsICR7MC4wNSArICgxIC0gcHVsc2UpICogMC4wNX0pYDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh3ICogMC43MiwgaCAqIDAuMzQsIE1hdGgubWluKHcsIGgpICogKDAuMjEgKyAoMSAtIHB1bHNlKSAqIDAuMDEyKSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRmxvYXRpbmcgc3RhcmR1c3QgbW90ZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy50aW1lICogMi4xICsgbS54ICogMjApO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gbS5hbHBoYSAqIHR3aW5rbGU7XG4gICAgICBjdHguZmlsbFN0eWxlID0gbS5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobS54ICogdywgbS55ICogaCwgbS5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuXG4gICAgLy8gQ2VsZWJyYXRpb24gYnVyc3RzXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnVyc3RzKSB7XG4gICAgICBjb25zdCByZW1haW4gPSAxIC0gYi5saWZlIC8gYi5tYXhMaWZlO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gcmVtYWluO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGIuY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGIueCwgYi55LCBiLnNpemUgKiByZW1haW4sIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gIH1cblxuICBkZXN0cm95KCk6IHZvaWQge1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIENhbmRpZGF0ZUluZm8sXG4gIERhdGFMZWFrRXZlbnQsXG4gIEV4aGliaXREYXRhLFxuICBHbG9zc2FyeVRlcm0sXG4gIFR1dG9yaWFsU3RlcCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBUQVJHRVRfVEhSRVNIT0xEID0gNzU7XG5cbmV4cG9ydCBjb25zdCBDQU5ESURBVEVTOiBDYW5kaWRhdGVJbmZvW10gPSBbXG4gIHtcbiAgICBpZDogJ3dpbXBzJyxcbiAgICBuYW1lOiAnV0lNUHMnLFxuICAgIHNob3J0TmFtZTogJ1dJTVBzJyxcbiAgICB0YWdsaW5lOiAnSGVhdnkgSW52aXNpYmxlIFBhcnRpY2xlcycsXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ1dlYWtseSBJbnRlcmFjdGluZyBNYXNzaXZlIFBhcnRpY2xlczogc2xvdywgaGVhdnkgaW52aXNpYmxlIHBhcnRpY2xlcyB0aGF0IHBhc3Mgc3RyYWlnaHQgdGhyb3VnaCBub3JtYWwgbWF0dGVyIHdpdGhvdXQgY29sbGlkaW5nLicsXG4gICAgcmVhbFdvcmxkTm90ZTpcbiAgICAgICdTY2llbnRpc3RzIGh1bnQgZm9yIFdJTVBzIGRlZXAgdW5kZXJncm91bmQgaW5zaWRlIGdpYW50IGxpcXVpZCB4ZW5vbiB0YW5rcyAobGlrZSBMVVgtWkVQTElOKSBzaGllbGRlZCBmcm9tIGNvc21pYyByYXlzLicsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NhbmRfd2ltcC5wbmcnLFxuICAgIGFjY2VudENvbG9yOiAnI2E3OGJmYScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2F4aW9ucycsXG4gICAgbmFtZTogJ1VsdHJhbGlnaHQgQXhpb25zJyxcbiAgICBzaG9ydE5hbWU6ICdBeGlvbnMnLFxuICAgIHRhZ2xpbmU6ICdRdWFudHVtIFdhdmUgUGFydGljbGVzJyxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnRXh0cmVtZWx5IGxpZ2h0d2VpZ2h0IHBhcnRpY2xlcyB0aGF0IGJlaGF2ZSBsaWtlIG92ZXJsYXBwaW5nIGludmlzaWJsZSB3YXZlcywgZm9ybWluZyBzbW9vdGggY29zbWljIGhhbG9zIGFyb3VuZCBnYWxheGllcy4nLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnRGV0ZWN0ZWQgaW4gbWljcm93YXZlIGNhdml0eSBsYWJzIChsaWtlIEFETVgpIHVzaW5nIHBvd2VyZnVsIG1hZ25ldHMgdG8gY29heCBheGlvbnMgaW50byB0aW55IGZsYXNoZXMgb2YgcmFkaW8gbGlnaHQuJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvY2FuZF9heGlvbi5wbmcnLFxuICAgIGFjY2VudENvbG9yOiAnIzM4YmRmOCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BiaCcsXG4gICAgbmFtZTogJ1ByaW1vcmRpYWwgQmxhY2sgSG9sZXMnLFxuICAgIHNob3J0TmFtZTogJ1BCSHMgKCtTdGVyaWxlIFx1MDNCRCknLFxuICAgIHRhZ2xpbmU6ICdBbmNpZW50IE1pbmkgQmxhY2sgSG9sZXMnLFxuICAgIHBsYWluU3VtbWFyeTpcbiAgICAgICdUaW55IGJsYWNrIGhvbGVzIGZvcmdlZCBtb21lbnRzIGFmdGVyIHRoZSBCaWcgQmFuZy4gUmVsYXRlZCBjYW5kaWRhdGU6IFN0ZXJpbGUgTmV1dHJpbm9zICh3YXJtIGdob3N0IHBhcnRpY2xlcykgZmFjZSBzaW1pbGFyIHNtYWxsLXNjYWxlIGxpbWl0cy4nLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnQXN0cm9ub21lcnMgd2F0Y2ggZGlzdGFudCBzdGFycyBmb3IgYnJpZWYgYnJpZ2h0bmVzcyBibGlwcyAobWljcm9sZW5zaW5nKSB0byBjaGVjayBpZiBoaWRkZW4gYmxhY2sgaG9sZXMgZHJpZnQgcGFzdCB0aGVtLicsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NhbmRfcGJoLnBuZycsXG4gICAgYWNjZW50Q29sb3I6ICcjZmJiZjI0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbW9uZCcsXG4gICAgbmFtZTogJ01PTkQnLFxuICAgIHNob3J0TmFtZTogJ01PTkQnLFxuICAgIHRhZ2xpbmU6ICdNb2RpZmllZCBHcmF2aXR5IExhdycsXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ01vZGlmaWVkIE5ld3RvbmlhbiBEeW5hbWljczogcHJvcG9zZXMgTk8gZGFyayBtYXR0ZXIgYXQgYWxsXHUyMDE0aW5zdGVhZCwgZ3Jhdml0eSBnZXRzIHNsaWdodGx5IHN0cm9uZ2VyIHRoYW4gTmV3dG9uIHByZWRpY3RlZCBhdCBodWdlIGRpc3RhbmNlcy4nLFxuICAgIHJlYWxXb3JsZE5vdGU6XG4gICAgICAnV29ya3MgcmVtYXJrYWJseSB3ZWxsIGZvciBpbmRpdmlkdWFsIHNwaW5uaW5nIHNwaXJhbCBnYWxheGllcywgYnV0IGZhY2VzIHRvdWdoIHRlc3RzIHdoZW4gZ2FsYXh5IGNsdXN0ZXJzIHNtYXNoIHRvZ2V0aGVyLicsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NhbmRfbW9uZC5wbmcnLFxuICAgIGFjY2VudENvbG9yOiAnI2Y1OWUwYicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgRVhISUJJVFM6IEV4aGliaXREYXRhW10gPSBbXG4gIHtcbiAgICBpZDogJ3JvdGF0aW9uJyxcbiAgICBjb2RlOiAnRVhISUJJVCBBJyxcbiAgICB0aXRsZTogJ0dhbGF4eSBSb3RhdGlvbiBDdXJ2ZXMnLFxuICAgIGluc3RydW1lbnQ6ICdSYWRpbyBUZWxlc2NvcGUgRG9wcGxlciBBbmFseXplciAoMjEtY20gSHlkcm9nZW4gTGluZSknLFxuICAgIHN1bW1hcnk6XG4gICAgICAnT3V0ZXIgc3RhcnMgb3JiaXQgd2F5IHRvbyBmYXN0ISBJZiBvbmx5IHZpc2libGUgc3RhcnMgYW5kIGdhcyBleGlzdGVkLCBvdXRlciBzdGFycyBzaG91bGQgc2xvdyBkb3duIGFuZCBmbHkgb2ZmIGludG8gc3BhY2UuJyxcbiAgICBpbnRyb1RpdGxlOiAnRXhoaWJpdCBBOiBXaHkgRG9uXHUyMDE5dCBTcGlubmluZyBHYWxheGllcyBGbHkgQXBhcnQ/JyxcbiAgICBpbnRyb0JvZHk6XG4gICAgICAnV2hlbiBhc3Ryb25vbWVycyBtZWFzdXJlIGhvdyBmYXN0IHN0YXJzIG9yYml0IGEgc3BpcmFsIGdhbGF4eSB1c2luZyByYWRpbyB0ZWxlc2NvcGVzLCB0aGV5IGV4cGVjdCBvdXRlciBzdGFycyB0byBtb3ZlIHNsb3dlclx1MjAxNGp1c3QgbGlrZSBOZXB0dW5lIG9yYml0cyBzbG93ZXIgdGhhbiBNZXJjdXJ5LiBJbnN0ZWFkLCBvdXRlciBzdGFycyByYWNlIGp1c3QgYXMgZmFzdCBhcyBpbm5lciBzdGFycyEnLFxuICAgIGludHJvS2V5Q2x1ZTpcbiAgICAgICdTbGlkZSB0aGUgRGlzdGFuY2UgU2Nhbm5lciBvdXR3YXJkIHRvIDIwXHUyMDEzMjgga3BjIGFuZCBjb21wYXJlIGVhY2ggdGhlb3J5IGFnYWluc3QgdGhlIGdsb3dpbmcgY3lhbiBPYnNlcnZlZCBTcGVlZCBjdXJ2ZS4nLFxuICAgIGdsb3NzYXJ5S2V5czogWydyb3RhdGlvbl9jdXJ2ZScsICdkYXJrX2hhbG8nLCAnYmFyeW9uaWNfbWF0dGVyJ10sXG4gICAgY2FuZGlkYXRlQ2x1ZXM6IHtcbiAgICAgIHdpbXBzOiAnQSBnaWFudCBpbnZpc2libGUgaGFsbyBvZiBoZWF2eSBXSU1QcyBhZGRzIHN0ZWFkeSBvdXRlciBncmF2aXR5LCBrZWVwaW5nIHRoZSBjdXJ2ZSBmbGF0LicsXG4gICAgICBheGlvbnM6ICdBIHNtb290aCB3YXZlLWxpa2UgYXhpb24gaGFsbyBhbHNvIGZsYXR0ZW5zIG91dGVyIHNwZWVkcyBuaWNlbHkgYWNyb3NzIHNwaXJhbCBnYWxheGllcy4nLFxuICAgICAgcGJoOiAnQWRkcyBleHRyYSBtYXNzLCBidXQgc3Rhci1ibGlua2luZyAobWljcm9sZW5zaW5nKSBzdXJ2ZXlzIGxpbWl0IGhvdyBtYW55IFBCSHMgY2FuIGhpZGUgaW4gdGhlIGhhbG8uJyxcbiAgICAgIG1vbmQ6ICdUd2Vha2luZyBncmF2aXR5IGF0IGxvdyBhY2NlbGVyYXRpb24gbWF0Y2hlcyBzaW5nbGUtZ2FsYXh5IHJvdGF0aW9uIGN1cnZlcyBhbG1vc3QgZWZmb3J0bGVzc2x5IScsXG4gICAgfSxcbiAgICB0cnV0aFJhdGluZ3M6IHtcbiAgICAgIHdpbXBzOiAzLFxuICAgICAgYXhpb25zOiAzLFxuICAgICAgcGJoOiAyLFxuICAgICAgbW9uZDogMyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdjbWInLFxuICAgIGNvZGU6ICdFWEhJQklUIEInLFxuICAgIHRpdGxlOiAnQ01CIEFjb3VzdGljIFBlYWtzJyxcbiAgICBpbnN0cnVtZW50OiAnU3BhY2UgTWljcm93YXZlIE9ic2VydmF0b3J5IFNwZWN0cnVtIEFuYWx5emVyJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0FuY2llbnQgc291bmQgd2F2ZXMgZnJvemVuIGluIHRoZSBDb3NtaWMgTWljcm93YXZlIEJhY2tncm91bmQgcmV2ZWFsIGhvdyBtdWNoIGludmlzaWJsZSBtYXR0ZXIgZXhpc3RlZCAzODAsMDAwIHllYXJzIGFmdGVyIHRoZSBCaWcgQmFuZy4nLFxuICAgIGludHJvVGl0bGU6ICdFeGhpYml0IEI6IEVjaG9lcyBvZiB0aGUgQmFieSBVbml2ZXJzZScsXG4gICAgaW50cm9Cb2R5OlxuICAgICAgJ1RoZSBDb3NtaWMgTWljcm93YXZlIEJhY2tncm91bmQgKENNQikgaXMgdGhlIG9sZGVzdCBsaWdodCBpbiB0aGUgdW5pdmVyc2UuIEl0cyB0ZW1wZXJhdHVyZSByaXBwbGVzIGFjdCBsaWtlIGZyb3plbiBzb3VuZCB3YXZlcyB3aXRoIHRocmVlIGtleSBwZWFrcy4gUGVhayAxIHNob3dzIGdlb21ldHJ5LCBQZWFrIDIgdHJhY2tzIG5vcm1hbCBtYXR0ZXIsIGFuZCBQZWFrIDMgcmV2ZWFscyBpbnZpc2libGUgZGFyayBtYXR0ZXIhJyxcbiAgICBpbnRyb0tleUNsdWU6XG4gICAgICAnSW5zcGVjdCBQZWFrIDMgYW5kIHRvZ2dsZSBiZXR3ZWVuIENvbGQgRGFyayBNYXR0ZXIgYW5kIE1PTkQuIFdhdGNoIHdoYXQgaGFwcGVucyB0byB0aGUgM3JkIHBlYWsgd2l0aG91dCByZWFsIGRhcmsgbWF0dGVyIScsXG4gICAgZ2xvc3NhcnlLZXlzOiBbJ2NtYl9wZWFrcycsICdiYXJ5b25pY19tYXR0ZXInLCAnc3RlcmlsZV9uZXV0cmlub3MnXSxcbiAgICBjYW5kaWRhdGVDbHVlczoge1xuICAgICAgd2ltcHM6ICdDb2xkLCBub24tZ2xvd2luZyBXSU1QcyBzdGF5IGluc2lkZSBncmF2aXR5IHdlbGxzLCBtYXRjaGluZyBQZWFrcyAxLCAyLCBhbmQgMyB3aXRoIHByZWNpc2lvbi4nLFxuICAgICAgYXhpb25zOiAnVWx0cmFsaWdodCBheGlvbnMgYWN0IGxpa2UgY29sZCBkYXJrIG1hdHRlciBvbiBjb3NtaWMgc2NhbGVzLCBtYXRjaGluZyBhbGwgdGhyZWUgQ01CIHBlYWtzLicsXG4gICAgICBwYmg6ICdGaXRzIGxhcmdlLXNjYWxlIHBlYWtzIGlmIGZvcm1lZCBlYXJseSwgdGhvdWdoIHJhZGlhdGlvbiBsaW1pdHMgcmVzdHJpY3QgaG93IG11Y2ggbWFzcyBQQkhzIGNhbiBleHBsYWluLicsXG4gICAgICBtb25kOiAnV2l0aG91dCByZWFsIGRhcmsgbWF0dGVyIHB1bGxpbmcgZ2FzIGJhY2sgaW4sIHRoZSAzcmQgYWNvdXN0aWMgcGVhayBjb2xsYXBzZXMgZmFyIGJlbG93IG9ic2VydmF0aW9ucy4nLFxuICAgIH0sXG4gICAgdHJ1dGhSYXRpbmdzOiB7XG4gICAgICB3aW1wczogMyxcbiAgICAgIGF4aW9uczogMyxcbiAgICAgIHBiaDogMixcbiAgICAgIG1vbmQ6IDEsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnVsbGV0JyxcbiAgICBjb2RlOiAnRVhISUJJVCBDJyxcbiAgICB0aXRsZTogJ0J1bGxldCBDbHVzdGVyIENvbGxpc2lvbiBNYXAnLFxuICAgIGluc3RydW1lbnQ6ICdDaGFuZHJhIFgtUmF5IChQaW5rKSArIEh1YmJsZSBMZW5zaW5nIChCbHVlKSBDb21wb3NpdGUgRGVzaycsXG4gICAgc3VtbWFyeTpcbiAgICAgICdUd28gZ2lhbnQgZ2FsYXh5IGNsdXN0ZXJzIHNsYW1tZWQgdG9nZXRoZXIhIEhvdCBub3JtYWwgZ2FzIChwaW5rKSBnb3Qgc3R1Y2sgaW4gdGhlIG1pZGRsZSwgd2hpbGUgbW9zdCBncmF2aXR5IChibHVlKSBmbGV3IHN0cmFpZ2h0IHRocm91Z2ghJyxcbiAgICBpbnRyb1RpdGxlOiAnRXhoaWJpdCBDOiBUaGUgQ29zbWljIFNtb2tpbmcgR3VuJyxcbiAgICBpbnRyb0JvZHk6XG4gICAgICAnSW4gdGhlIEJ1bGxldCBDbHVzdGVyLCB0d28gbWFzc2l2ZSBnYWxheHkgY2x1c3RlcnMgY29sbGlkZWQgYXQgbWlsbGlvbnMgb2YgbWlsZXMgcGVyIGhvdXIuIE1vc3Qgb2YgdGhlaXIgbm9ybWFsIG1hdHRlciBpcyBob3QgWC1yYXkgZ2FzIChzaG93biBpbiBQSU5LKS4gWWV0IGdyYXZpdGF0aW9uYWwgbGVuc2luZyAoc2hvd24gaW4gQkxVRSkgcHJvdmVzIHRoZSBzdHJvbmdlc3QgZ3Jhdml0eSBpcyBmYXIgb3V0IG9uIHRoZSBsZWZ0IGFuZCByaWdodCBlZGdlcyEnLFxuICAgIGludHJvS2V5Q2x1ZTpcbiAgICAgICdUb2dnbGUgdGhlIFBpbmsgWC1SYXkgYW5kIEJsdWUgTGVuc2luZyBsYXllcnMgYW5kIGRyYWcgdGhlIENyb3NzLVNlY3Rpb24gU2Nhbm5lciEgSWYgZ3Jhdml0eSBvbmx5IGZvbGxvd2VkIG5vcm1hbCBwaW5rIGdhcywgTU9ORCB3b3VsZCBwZWFrIGluIHRoZSBjZW50ZXJcdTIwMTRub3Qgb24gdGhlIGZsYW5rcy4nLFxuICAgIGdsb3NzYXJ5S2V5czogWydncmF2aXRhdGlvbmFsX2xlbnNpbmcnLCAneHJheV9nYXMnLCAnbW9kaWZpZWRfZ3Jhdml0eScsICd4ZW5vbl90YW5rJ10sXG4gICAgY2FuZGlkYXRlQ2x1ZXM6IHtcbiAgICAgIHdpbXBzOiAnQ29sbGlzaW9ubGVzcyBXSU1QcyBzYWlsIHN0cmFpZ2h0IHBhc3QgdGhlIGdhcyBjcmFzaCwgbWF0Y2hpbmcgdGhlIHNlcGFyYXRlZCBibHVlIGxlbnNpbmcgaGFsb3MhJyxcbiAgICAgIGF4aW9uczogJ1dhdmUtbGlrZSBheGlvbnMgYmFyZWx5IGZlZWwgZnJpY3Rpb24sIHBhc3NpbmcgY2xlYW5seSB0aHJvdWdoIHRvIG1hdGNoIHRoZSBibHVlIG1hc3MgcGVha3MuJyxcbiAgICAgIHBiaDogJ0NvbXBhY3QgYmxhY2sgaG9sZXMgcGFzcyB0aHJvdWdoIHRvbywgdGhvdWdoIG1pY3JvbGVuc2luZyBzdGlsbCBjYXBzIHRoZW0gdG8gYSBwYXJ0aWFsIHJvbGUuJyxcbiAgICAgIG1vbmQ6ICdNYWpvciB0cm91YmxlISBHcmF2aXR5IHNob3VsZCBmb2xsb3cgdGhlIGhlYXZ5IHBpbmsgZ2FzIGluIHRoZSBjZW50ZXIsIHlldCBsZW5zaW5nIHNpdHMgb3V0IG9uIHRoZSBzaWRlcy4nLFxuICAgIH0sXG4gICAgdHJ1dGhSYXRpbmdzOiB7XG4gICAgICB3aW1wczogMyxcbiAgICAgIGF4aW9uczogMyxcbiAgICAgIHBiaDogMixcbiAgICAgIG1vbmQ6IDEsXG4gICAgfSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWTogUmVjb3JkPHN0cmluZywgR2xvc3NhcnlUZXJtPiA9IHtcbiAgcm90YXRpb25fY3VydmU6IHtcbiAgICBrZXk6ICdyb3RhdGlvbl9jdXJ2ZScsXG4gICAgdGVybTogJ1JvdGF0aW9uIEN1cnZlJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBncmFwaCBzaG93aW5nIGhvdyBmYXN0IHN0YXJzIGFuZCBnYXMgb3JiaXQgYSBnYWxheHkgYXQgZGlmZmVyZW50IGRpc3RhbmNlcyBmcm9tIGl0cyBjZW50ZXIuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnTGlrZSBtZWFzdXJpbmcgaG93IGZhc3Qga2lkcyBtb3ZlIG9uIHRoZSBpbnNpZGUgdnMuIG91dHNpZGUgb2YgYSBzcGlubmluZyBtZXJyeS1nby1yb3VuZC4nLFxuICB9LFxuICBncmF2aXRhdGlvbmFsX2xlbnNpbmc6IHtcbiAgICBrZXk6ICdncmF2aXRhdGlvbmFsX2xlbnNpbmcnLFxuICAgIHRlcm06ICdHcmF2aXRhdGlvbmFsIExlbnNpbmcnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdIZWF2eSBpbnZpc2libGUgbWFzcyBiZW5kcyBsaWdodCBmcm9tIGRpc3RhbnQgZ2FsYXhpZXMgYmVoaW5kIGl0LCBsZXR0aW5nIGFzdHJvbm9tZXJzIG1hcCB3aGVyZSBncmF2aXR5IGxpdmVzLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OlxuICAgICAgJ0xpa2UgbG9va2luZyBhdCBkaXN0YW50IHN0cmVldGxpZ2h0cyB0aHJvdWdoIHRoZSBjdXJ2ZWQgYm90dG9tIG9mIGEgY2xlYXIgZ2xhc3MgbXVnLicsXG4gIH0sXG4gIGNtYl9wZWFrczoge1xuICAgIGtleTogJ2NtYl9wZWFrcycsXG4gICAgdGVybTogJ0NNQiBBY291c3RpYyBQZWFrcycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0JyaWdodCBhbmQgZGltIHJpcHBsZSBwYXR0ZXJucyBpbiB0aGUgb2xkZXN0IGxpZ2h0IG9mIHRoZSB1bml2ZXJzZSwgY2F1c2VkIGJ5IGdpYW50IHNvdW5kIHdhdmVzIGluIGVhcmx5IHNwYWNlLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OlxuICAgICAgJ0xpa2UgcmVhZGluZyB0aGUgcmluZ3Mgb24gYSBwb25kIHRvIHRlbGwgaG93IGJpZyB0aGUgcGViYmxlcyB3ZXJlIHRoYXQgc3BsYXNoZWQgaW4uJyxcbiAgfSxcbiAgeHJheV9nYXM6IHtcbiAgICBrZXk6ICd4cmF5X2dhcycsXG4gICAgdGVybTogJ1gtUmF5IEdhcyAoUGluayBMYXllciknLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdTdXBlci1ob3QgY2xvdWRzIG9mIG5vcm1hbCBoeWRyb2dlbiBhbmQgaGVsaXVtIGJldHdlZW4gZ2FsYXhpZXMgdGhhdCBnbG93IGJyaWdodGx5IGluIFgtcmF5IHRlbGVzY29wZXMuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnV2hlbiB0d28gZm9nIGJhbmtzIHNsYW0gdG9nZXRoZXIsIHRoZSBkcm9wbGV0cyBjb2xsaWRlIGFuZCBzbG93IGRvd24gaW4gdGhlIG1pZGRsZS4nLFxuICB9LFxuICBiYXJ5b25pY19tYXR0ZXI6IHtcbiAgICBrZXk6ICdiYXJ5b25pY19tYXR0ZXInLFxuICAgIHRlcm06ICdCYXJ5b25pYyBNYXR0ZXInLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdPcmRpbmFyeSBtYXR0ZXIgbWFkZSBvZiBhdG9tc1x1MjAxNGV2ZXJ5dGhpbmcgd2UgY2FuIHNlZSBvciB0b3VjaCwgaW5jbHVkaW5nIHN0YXJzLCBwbGFuZXRzLCBnYXMsIGFuZCB5b3UhJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnQWxsIHRoZSByZWd1bGFyIGluZ3JlZGllbnRzIGluIHRoZSBjb3NtaWMgcmVjaXBlIHRoYXQgc2hpbmUsIHJlZmxlY3QgbGlnaHQsIG9yIGJ1bXAgaW50byBlYWNoIG90aGVyLicsXG4gIH0sXG4gIGRhcmtfaGFsbzoge1xuICAgIGtleTogJ2RhcmtfaGFsbycsXG4gICAgdGVybTogJ0RhcmsgTWF0dGVyIEhhbG8nLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIGh1Z2UsIGludmlzaWJsZSBzcGhlcmUgb2YgZGFyayBtYXR0ZXIgc3Vycm91bmRpbmcgYSBnYWxheHkgd2hvc2UgZ3Jhdml0eSBob2xkcyBmYXN0LW1vdmluZyBvdXRlciBzdGFycyBpbiBwbGFjZS4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTpcbiAgICAgICdMaWtlIGFuIGludmlzaWJsZSBjb3NtaWMgY3VzaGlvbiBob2xkaW5nIGEgc3Bpbm5pbmcgc25vdyBnbG9iZSB0b2dldGhlci4nLFxuICB9LFxuICBtb2RpZmllZF9ncmF2aXR5OiB7XG4gICAga2V5OiAnbW9kaWZpZWRfZ3Jhdml0eScsXG4gICAgdGVybTogJ01vZGlmaWVkIEdyYXZpdHkgKE1PTkQpJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlIGlkZWEgdGhhdCB0aGVyZSBpcyBubyBoaWRkZW4gbWF0dGVyXHUyMDE0aW5zdGVhZCwgTmV3dG9uXHUyMDE5cyBydWxlIGZvciBncmF2aXR5IGNoYW5nZXMgd2hlcmUgcHVsbHMgYXJlIHZlcnkgd2Vhay4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTpcbiAgICAgICdDaGFuZ2luZyB0aGUgcnVsZXMgb2YgdGhlIGdhbWUgaW5zdGVhZCBvZiBhZGRpbmcgaW52aXNpYmxlIHBsYXllcnMgdG8gdGhlIGZpZWxkLicsXG4gIH0sXG4gIHhlbm9uX3Rhbms6IHtcbiAgICBrZXk6ICd4ZW5vbl90YW5rJyxcbiAgICB0ZXJtOiAnVW5kZXJncm91bmQgWGVub24gVGFuaycsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0Egc3VwZXItcHVyZSB0YW5rIG9mIGNvbGQgbGlxdWlkIHhlbm9uIGJ1cmllZCBkZWVwIHVuZGVyZ3JvdW5kIHRvIGNhdGNoIHJhcmUgZmxhc2hlcyBpZiBhIFdJTVAgYnVtcHMgYW4gYXRvbS4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTpcbiAgICAgICdBIHdoaXNwZXItcXVpZXQgY29zbWljIGxpc3RlbmluZyByb29tIGJ1cmllZCBhIG1pbGUgdW5kZXJncm91bmQgc28gb3V0c2lkZSBub2lzZSBjYW5cdTIwMTl0IGdldCBpbi4nLFxuICB9LFxuICBzdGVyaWxlX25ldXRyaW5vczoge1xuICAgIGtleTogJ3N0ZXJpbGVfbmV1dHJpbm9zJyxcbiAgICB0ZXJtOiAnU3RlcmlsZSBOZXV0cmlub3MnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIHByb3Bvc2VkIGxpZ2h0ZXIsIHdhcm1lciBnaG9zdC1wYXJ0aWNsZSBjb3VzaW4gdG8gbm9ybWFsIG5ldXRyaW5vcyB0aGF0IGJhcmVseSBpbnRlcmFjdHMgd2l0aCBhbnl0aGluZyBleGNlcHQgZ3Jhdml0eS4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTpcbiAgICAgICdGYXN0ZXItbW92aW5nIGludmlzaWJsZSBtYXJibGVzIHRoYXQgc21vb3RoIG91dCB0aW55IGNsdW1wcyBpbiB0aGUgZWFybHkgdW5pdmVyc2UuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBEQVRBX0xFQUtTOiBEYXRhTGVha0V2ZW50W10gPSBbXG4gIHtcbiAgICBpZDogJ2xlYWtfZ2hvc3Rfc3Bpa2UnLFxuICAgIHRpdGxlOiAnU2Vuc29yIEdsaXRjaDogR2hvc3QgTWFzcyBTcGlrZScsXG4gICAgc291cmNlOiAnVGVsZW1ldHJ5IEZlZWQgIzQwOSBcdTIwMTQgVGVsZXNjb3BlIENDRCBEZXRlY3RvcicsXG4gICAgY2xhaW06XG4gICAgICAnUmF3IHBpeGVsIHJlYWRvdXQgc2hvd3MgYSBzdWRkZW4gMS1mcmFtZSBicmlnaHQgc3RyZWFrIGFjcm9zcyB0aGUgbGVuc2luZyBmaWVsZCByaWdodCBhZnRlciBhIHNhdGVsbGl0ZSBwYXNzZWQgb3ZlcmhlYWQuJyxcbiAgICBjb3JyZWN0QWN0aW9uOiAncmVjbGFzc2lmeScsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnR29vZCBjYXRjaCEgQSAxLWZyYW1lIHNhdGVsbGl0ZSBzdHJlYWsgaXMgdGVsZXNjb3BlIGluc3RydW1lbnQgbm9pc2VcdTIwMTRSZS1jbGFzc2lmeSBpdCBvdXQgb2YgdGhlIHNjaWVudGlmaWMgZGF0YXNldC4nLFxuICAgIGR1cmF0aW9uU2VjOiAxNSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGVha19tb25kX2ZpdCcsXG4gICAgdGl0bGU6ICdVbnZlcmlmaWVkIE1PTkQgQ2x1c3RlciBGaXQnLFxuICAgIHNvdXJjZTogJ0xlYWtlZCBQcmVwcmludCBNZW1vIFx1MjAxNCBBbm9ueW1vdXMnLFxuICAgIGNsYWltOlxuICAgICAgJ01lbW8gY2xhaW1zIE1PTkQgZXhwbGFpbnMgdGhlIEJ1bGxldCBDbHVzdGVyIGNvbXBsZXRlbHlcdTIwMTRidXQgaXRzIG1hdGggYWNjaWRlbnRhbGx5IGxlZnQgb3V0IDgwJSBvZiB0aGUgY2VudHJhbCBob3QgcGluayBYLXJheSBnYXMhJyxcbiAgICBjb3JyZWN0QWN0aW9uOiAnZGVidW5rJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdEZWJ1bmtlZCEgTGVhdmluZyBvdXQgdGhlIG1haW4gWC1yYXkgZ2FzIG1hc3MgaW52YWxpZGF0ZXMgdGhlIGNsYWltXHUyMDE0cmVhbCBzY2llbmNlIG11c3QgYWNjb3VudCBmb3IgYWxsIG9ic2VydmVkIG1hdHRlci4nLFxuICAgIGR1cmF0aW9uU2VjOiAxNSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGVha194ZW5vbl9kcmlmdCcsXG4gICAgdGl0bGU6ICdVbmRlcmdyb3VuZCBYZW5vbiBUYW5rOiBDYWxpYnJhdGlvbiBEcmlmdCcsXG4gICAgc291cmNlOiAnRGVlcC1NaW5lIERldGVjdG9yIExvZyBcdTIwMTQgU2VjdG9yIDMnLFxuICAgIGNsYWltOlxuICAgICAgJ0xpcXVpZCB4ZW5vbiB0ZW1wZXJhdHVyZSBkcmlmdGVkIGJ5IDAuNFx1MDBCMEMgZHVyaW5nIGEgcG93ZXIgc3dpdGNoLCBjcmVhdGluZyB0aW55IGZhbHNlIGVsZWN0cm9uaWMgYmFzZWxpbmUgYmxpcHMuJyxcbiAgICBjb3JyZWN0QWN0aW9uOiAncmVjbGFzc2lmeScsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnU3BvdCBvbiEgVGVtcGVyYXR1cmUgZHJpZnQgaW4gYSBkZXRlY3RvciBpcyBoYXJkd2FyZSBub2lzZVx1MjAxNFJlLWNsYXNzaWZ5IGl0IGZvciBlbmdpbmVlcmluZyBjYWxpYnJhdGlvbi4nLFxuICAgIGR1cmF0aW9uU2VjOiAxNSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGVha190YWJsb2lkJyxcbiAgICB0aXRsZTogJ1ZpcmFsIENsYWltOiBcIk9uZSBTdGFyIERpc3Byb3ZlcyBEYXJrIE1hdHRlciFcIicsXG4gICAgc291cmNlOiAnU29jaWFsIEZlZWQgUnVtb3IgXHUyMDE0IFVucGVlci1yZXZpZXdlZCcsXG4gICAgY2xhaW06XG4gICAgICAnSGVhZGxpbmUgY2xhaW1zIGEgc2luZ2xlIGZhc3QgcnVuYXdheSBzdGFyIG5lYXIgYSBzdXBlcm5vdmEgcHJvdmVzIGRhcmsgbWF0dGVyIGhhbG9zIGRvblx1MjAxOXQgZXhpc3QgYW55d2hlcmUgaW4gc3BhY2UuJyxcbiAgICBjb3JyZWN0QWN0aW9uOiAnZGVidW5rJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdEZWJ1bmtlZCEgT25lIHN0YXIga2lja2VkIGJ5IGEgc3VwZXJub3ZhIGRvZXNuXHUyMDE5dCBvdmVydHVybiByb3RhdGlvbiBjdXJ2ZXMsIENNQiBwZWFrcywgYW5kIGdhbGF4eSBjbHVzdGVyIGxlbnNpbmcuJyxcbiAgICBkdXJhdGlvblNlYzogMTUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xlYWtfdGhlcm1hbF9qaXR0ZXInLFxuICAgIHRpdGxlOiAnTWlycm9yIFRoZXJtYWwgSml0dGVyIG9uIExlbnNpbmcgQXJjJyxcbiAgICBzb3VyY2U6ICdPYnNlcnZhdG9yeSBPcHRpY3MgVGVsZW1ldHJ5JyxcbiAgICBjbGFpbTpcbiAgICAgICdOaWdodHRpbWUgY29vbGluZyBmbGV4ZWQgdGhlIHNlY29uZGFyeSBtaXJyb3Igc2xpZ2h0bHksIGJsdXJyaW5nIGJhY2tncm91bmQgZ2FsYXh5IHNoYXBlcyBmb3IgMTIgc2Vjb25kcyBiZWZvcmUgYXV0by1mb2N1cyBmaXhlZCBpdC4nLFxuICAgIGNvcnJlY3RBY3Rpb246ICdyZWNsYXNzaWZ5JyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdDb3JyZWN0ISBUZW1wb3JhcnkgbWlycm9yIGZsZXggaXMgYW4gaW5zdHJ1bWVudCBhcnRpZmFjdFx1MjAxNFJlLWNsYXNzaWZ5IGFzIGNhbGlicmF0aW9uIG5vaXNlLicsXG4gICAgZHVyYXRpb25TZWM6IDE1LFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIHN0ZXBOdW1iZXI6IDEsXG4gICAgdGl0bGU6ICdXZWxjb21lIHRvIHRoZSBEYXJrIE1hdHRlciBUcmlidW5hbCEnLFxuICAgIGJvZHk6ICdZb3UgYXJlIHRoZSBBc3Ryb3BoeXNpY3MgSnVkZ2UhIEZvdXIgY29tcGV0aW5nIHRoZW9yaWVzIGFyZSBvbiB0cmlhbCB0byBleHBsYWluIG1pc3NpbmcgZ3Jhdml0eSBpbiB0aGUgdW5pdmVyc2U6IFdJTVBzLCBVbHRyYWxpZ2h0IEF4aW9ucywgUHJpbW9yZGlhbCBCbGFjayBIb2xlcywgYW5kIE1PTkQuJyxcbiAgICB0aXA6IGBHb2FsOiBFeGFtaW5lIGFsbCAzIGNvc21pYyBleGhpYml0cywgc2NvcmUgZWFjaCB0aGVvcnkgZmFpcmx5LCBhbmQgZmluaXNoIHdpdGggYXQgbGVhc3QgJHtUQVJHRVRfVEhSRVNIT0xEfSBUcmlidW5hbCBDcmVkaWJpbGl0eSB0byBwYXNzIHRoZSBjYXNlIWAsXG4gIH0sXG4gIHtcbiAgICBzdGVwTnVtYmVyOiAyLFxuICAgIHRpdGxlOiAnVXNlIFJlYWwtV29ybGQgRXZpZGVuY2UgU2Nhbm5lcnMnLFxuICAgIGJvZHk6ICdFYWNoIGV4aGliaXQgZ2l2ZXMgeW91IGFuIGludGVyYWN0aXZlIGFzdHJvcGh5c2ljcyB0b29sXHUyMDE0YSBHYWxheHkgUm90YXRpb24gU2Nhbm5lciwgYSBDTUIgUGVhayBJbnNwZWN0b3IsIGFuZCB0aGUgcGluay9ibHVlIEJ1bGxldCBDbHVzdGVyIExheWVyIE92ZXJsYXkuJyxcbiAgICB0aXA6ICdTZWUgYW4gdW5mYW1pbGlhciBzY2llbmNlIHdvcmQ/IFRhcCBhbnkgZ2xvd2luZyBibHVlIEdsb3NzYXJ5IGNoaXAgZm9yIGEgcGxhaW4tRW5nbGlzaCBkZWZpbml0aW9uIScsXG4gIH0sXG4gIHtcbiAgICBzdGVwTnVtYmVyOiAzLFxuICAgIHRpdGxlOiAnU2NvcmUgRWFjaCBDYW5kaWRhdGUgVHJhbnNwYXJlbnRseScsXG4gICAgYm9keTogJ09uIHRoZSByaWdodCBzaWRlIG9mIHlvdXIgZXZpZGVuY2UgZGVzaywgcmF0ZSBob3cgd2VsbCBlYWNoIHRoZW9yeSBleHBsYWlucyB0aGUgY3VycmVudCBleGhpYml0OiBXZWFrLCBQYXJ0aWFsLCBvciBTdHJvbmcuIE9uY2UgYWxsIGZvdXIgYXJlIHJhdGVkLCBsb2NrIGluIHlvdXIgZXhoaWJpdCBzY29yZXMuJyxcbiAgICB0aXA6ICdTb21lIHRoZW9yaWVzIGFjZSBvbmUgZXhoaWJpdCAobGlrZSBNT05EIG9uIHNpbmdsZSBnYWxheGllcykgYnV0IHN0dW1ibGUgb24gb3RoZXJzIChsaWtlIHRoZSBCdWxsZXQgQ2x1c3RlciEpLicsXG4gIH0sXG4gIHtcbiAgICBzdGVwTnVtYmVyOiA0LFxuICAgIHRpdGxlOiAnU3RvcCBTdWRkZW4gTWlkLVRyaWFsIERhdGEgTGVha3MhJyxcbiAgICBib2R5OiAnV2F0Y2ggb3V0ISBOb2lzeSB0ZWxlbWV0cnkgYW5kIGZsYXdlZCBjbGFpbXMgd2lsbCBvY2Nhc2lvbmFsbHkgaW50ZXJydXB0IHRoZSB0cmlhbCB3aXRoIGEgdGlja2luZyBjb3VudGRvd24uJyxcbiAgICB0aXA6ICdDbGljayBERUJVTksgZm9yIGJhZCBzY2llbnRpZmljIGNsYWltcywgb3IgUkUtQ0xBU1NJRlkgZm9yIHRlbGVzY29wZS9kZXRlY3RvciBnbGl0Y2hlc1x1MjAxNGJlZm9yZSB0aW1lIHJ1bnMgb3V0IScsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB0eXBlIHsgQ2FuZGlkYXRlSWQsIEV4aGliaXRDb250cm9sc1N0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIHNldHVwSGlEcGlDYW52YXMoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCk6IHsgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7IHc6IG51bWJlcjsgaDogbnVtYmVyIH0gfCBudWxsIHtcbiAgY29uc3QgcmVjdCA9IGNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgTWF0aC5yb3VuZChyZWN0LndpZHRoIHx8IDY0MCkpO1xuICBjb25zdCBoID0gTWF0aC5tYXgoMTgwLCBNYXRoLnJvdW5kKHJlY3QuaGVpZ2h0IHx8IDM2MCkpO1xuICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgaWYgKGNhbnZhcy53aWR0aCAhPT0gTWF0aC5yb3VuZCh3ICogZHByKSB8fCBjYW52YXMuaGVpZ2h0ICE9PSBNYXRoLnJvdW5kKGggKiBkcHIpKSB7XG4gICAgY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh3ICogZHByKTtcbiAgICBjYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoICogZHByKTtcbiAgfVxuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgaWYgKCFjdHgpIHJldHVybiBudWxsO1xuICBjdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgcmV0dXJuIHsgY3R4LCB3LCBoIH07XG59XG5cbi8vIFNjaWVudGlmaWMgbW9kZWwgY3VydmVzIGZvciBFeGhpYml0IEEgKGttL3MgYXMgYSBmdW5jdGlvbiBvZiByYWRpdXMgciBpbiBrcGMpXG5leHBvcnQgZnVuY3Rpb24gb2JzZXJ2ZWRWZWxvY2l0eShyOiBudW1iZXIpOiBudW1iZXIge1xuICBpZiAociA8PSAwLjEpIHJldHVybiAwO1xuICByZXR1cm4gMjI1ICogKDEgLSBNYXRoLmV4cCgtciAvIDMuNCkpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gbmV3dG9uaWFuVmlzaWJsZVZlbG9jaXR5KHI6IG51bWJlcik6IG51bWJlciB7XG4gIGlmIChyIDw9IDAuMSkgcmV0dXJuIDA7XG4gIGNvbnN0IHBlYWsgPSAyMTUgKiBNYXRoLnNxcnQociAvIDQuMikgKiBNYXRoLmV4cCgtMC4xOCAqIChyIC0gNC4yKSk7XG4gIGNvbnN0IGtlcGxlciA9IDI0MCAvIE1hdGguc3FydChNYXRoLm1heChyLCA0LjIpIC8gMy4yKTtcbiAgcmV0dXJuIHIgPCA0LjggPyBNYXRoLm1pbigyMTAsIDIxNSAqICgxIC0gTWF0aC5leHAoLXIgLyAyLjIpKSkgOiBNYXRoLm1pbihwZWFrLCBrZXBsZXIpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2FuZGlkYXRlUm90YXRpb25WZWxvY2l0eShyOiBudW1iZXIsIGNhbmQ6IENhbmRpZGF0ZUlkKTogbnVtYmVyIHtcbiAgY29uc3Qgb2JzID0gb2JzZXJ2ZWRWZWxvY2l0eShyKTtcbiAgY29uc3QgbmV3dCA9IG5ld3RvbmlhblZpc2libGVWZWxvY2l0eShyKTtcbiAgc3dpdGNoIChjYW5kKSB7XG4gICAgY2FzZSAnd2ltcHMnOlxuICAgICAgcmV0dXJuIG9icyArIChyIDwgNCA/IDEwICogTWF0aC5zaW4ocikgOiAzKTtcbiAgICBjYXNlICdheGlvbnMnOlxuICAgICAgcmV0dXJuIG9icyAtIChyIDwgMyA/IDggOiAyKTtcbiAgICBjYXNlICdwYmgnOlxuICAgICAgcmV0dXJuIG5ld3QgKyAob2JzIC0gbmV3dCkgKiAwLjYyO1xuICAgIGNhc2UgJ21vbmQnOlxuICAgICAgcmV0dXJuIG9icyArIDIgKiBNYXRoLmNvcyhyICogMC4zKTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZHJhd1JvdGF0aW9uQ3VydmUoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgY29udHJvbHM6IEV4aGliaXRDb250cm9sc1N0YXRlKTogdm9pZCB7XG4gIGNvbnN0IHNldHVwID0gc2V0dXBIaURwaUNhbnZhcyhjYW52YXMpO1xuICBpZiAoIXNldHVwKSByZXR1cm47XG4gIGNvbnN0IHsgY3R4LCB3LCBoIH0gPSBzZXR1cDtcblxuICAvLyBEZWVwIHNwYWNlIGdyYXBoIGJhY2tkcm9wXG4gIGNvbnN0IGJnID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICBiZy5hZGRDb2xvclN0b3AoMCwgJyMwNzBkMWYnKTtcbiAgYmcuYWRkQ29sb3JTdG9wKDEsICcjMGIxNTMwJyk7XG4gIGN0eC5maWxsU3R5bGUgPSBiZztcbiAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gIGNvbnN0IHBhZEwgPSA1NDtcbiAgY29uc3QgcGFkUiA9IDE4O1xuICBjb25zdCBwYWRUID0gMjY7XG4gIGNvbnN0IHBhZEIgPSAzNDtcbiAgY29uc3QgcGxvdFcgPSB3IC0gcGFkTCAtIHBhZFI7XG4gIGNvbnN0IHBsb3RIID0gaCAtIHBhZFQgLSBwYWRCO1xuXG4gIGNvbnN0IHRvWCA9IChyOiBudW1iZXIpID0+IHBhZEwgKyAociAvIDMwKSAqIHBsb3RXO1xuICBjb25zdCB0b1kgPSAodjogbnVtYmVyKSA9PiBwYWRUICsgcGxvdEggLSAodiAvIDI4MCkgKiBwbG90SDtcblxuICAvLyBHcmlkIGxpbmVzXG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMTUpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gIGZvciAobGV0IHYgPSAwOyB2IDw9IDI1MDsgdiArPSA1MCkge1xuICAgIGNvbnN0IHkgPSB0b1kodik7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocGFkTCwgeSk7XG4gICAgY3R4LmxpbmVUbyh3IC0gcGFkUiwgeSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LmZpbGxUZXh0KGAke3Z9YCwgcGFkTCAtIDcsIHkgKyA0KTtcbiAgfVxuICBmb3IgKGxldCByID0gMDsgciA8PSAzMDsgciArPSA1KSB7XG4gICAgY29uc3QgeCA9IHRvWChyKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4LCBwYWRUKTtcbiAgICBjdHgubGluZVRvKHgsIHBhZFQgKyBwbG90SCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dChgJHtyfWAsIHgsIGggLSAxNCk7XG4gIH1cblxuICAvLyBBeGlzIHRpdGxlc1xuICBjdHguZmlsbFN0eWxlID0gJyNjYmQ1ZTEnO1xuICBjdHguZm9udCA9ICc3MDAgMTJweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZic7XG4gIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgY3R4LmZpbGxUZXh0KCdEaXN0YW5jZSBmcm9tIEdhbGFjdGljIENlbnRlciAoa3BjKScsIHBhZEwgKyBwbG90VyAqIDAuNSwgaCAtIDIpO1xuICBjdHguc2F2ZSgpO1xuICBjdHgudHJhbnNsYXRlKDE0LCBwYWRUICsgcGxvdEggKiAwLjUpO1xuICBjdHgucm90YXRlKC1NYXRoLlBJIC8gMik7XG4gIGN0eC5maWxsVGV4dCgnU3BlZWQgKGttL3MpJywgMCwgMCk7XG4gIGN0eC5yZXN0b3JlKCk7XG5cbiAgLy8gU2hhZGVkIFwiTWlzc2luZyBHcmF2aXR5IEdhcFwiIGJldHdlZW4gT2JzZXJ2ZWQgYW5kIE5ld3RvbmlhblxuICBjdHguYmVnaW5QYXRoKCk7XG4gIGZvciAobGV0IHIgPSAwOyByIDw9IDMwOyByICs9IDAuNSkge1xuICAgIGNvbnN0IHggPSB0b1gocik7XG4gICAgY29uc3QgeSA9IHRvWShvYnNlcnZlZFZlbG9jaXR5KHIpKTtcbiAgICBpZiAociA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gIH1cbiAgZm9yIChsZXQgciA9IDMwOyByID49IDA7IHIgLT0gMC41KSB7XG4gICAgY3R4LmxpbmVUbyh0b1gociksIHRvWShuZXd0b25pYW5WaXNpYmxlVmVsb2NpdHkocikpKTtcbiAgfVxuICBjdHguY2xvc2VQYXRoKCk7XG4gIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNDQsIDYzLCAxNDIsIDAuMTQpJztcbiAgY3R4LmZpbGwoKTtcblxuICAvLyBOZXd0b25pYW4gdmlzaWJsZS1vbmx5IGN1cnZlIChkYXNoZWQgcGluaylcbiAgY3R4LnNhdmUoKTtcbiAgY3R4LnNldExpbmVEYXNoKFs2LCA1XSk7XG4gIGN0eC5zdHJva2VTdHlsZSA9ICcjZjQzZjhlJztcbiAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBmb3IgKGxldCByID0gMDsgciA8PSAzMDsgciArPSAwLjQpIHtcbiAgICBjb25zdCB4ID0gdG9YKHIpO1xuICAgIGNvbnN0IHkgPSB0b1kobmV3dG9uaWFuVmlzaWJsZVZlbG9jaXR5KHIpKTtcbiAgICBpZiAociA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gIH1cbiAgY3R4LnN0cm9rZSgpO1xuICBjdHgucmVzdG9yZSgpO1xuXG4gIC8vIENhbmRpZGF0ZSBvdmVybGF5IGN1cnZlc1xuICBjb25zdCBjYW5kQ29sb3JzOiBSZWNvcmQ8Q2FuZGlkYXRlSWQsIHN0cmluZz4gPSB7XG4gICAgd2ltcHM6ICcjYTc4YmZhJyxcbiAgICBheGlvbnM6ICcjMzRkMzk5JyxcbiAgICBwYmg6ICcjZmJiZjI0JyxcbiAgICBtb25kOiAnI2ZiOTIzYycsXG4gIH07XG4gIGNvbnN0IGN1cnZlc1RvRHJhdzogQ2FuZGlkYXRlSWRbXSA9XG4gICAgY29udHJvbHMuc2VsZWN0ZWRDdXJ2ZSA9PT0gJ2FsbCcgPyBbJ3dpbXBzJywgJ3BiaCcsICdtb25kJ10gOiBbY29udHJvbHMuc2VsZWN0ZWRDdXJ2ZV07XG5cbiAgZm9yIChjb25zdCBjaWQgb2YgY3VydmVzVG9EcmF3KSB7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gY2FuZENvbG9yc1tjaWRdO1xuICAgIGN0eC5saW5lV2lkdGggPSBjb250cm9scy5zZWxlY3RlZEN1cnZlID09PSBjaWQgPyAzIDogMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPD0gMzA7IHIgKz0gMC40KSB7XG4gICAgICBjb25zdCB4ID0gdG9YKHIpO1xuICAgICAgY29uc3QgeSA9IHRvWShjYW5kaWRhdGVSb3RhdGlvblZlbG9jaXR5KHIsIGNpZCkpO1xuICAgICAgaWYgKHIgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIC8vIE9ic2VydmVkIHJlYWwgdGVsZXNjb3BlIGRhdGEgKGdsb3dpbmcgY3lhbiArIGRvdHMpXG4gIGN0eC5zdHJva2VTdHlsZSA9ICcjMzhiZGY4JztcbiAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgZm9yIChsZXQgciA9IDA7IHIgPD0gMzA7IHIgKz0gMC40KSB7XG4gICAgY29uc3QgeCA9IHRvWChyKTtcbiAgICBjb25zdCB5ID0gdG9ZKG9ic2VydmVkVmVsb2NpdHkocikpO1xuICAgIGlmIChyID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgfVxuICBjdHguc3Ryb2tlKCk7XG5cbiAgZm9yIChsZXQgciA9IDM7IHIgPD0gMjg7IHIgKz0gMy41KSB7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTBmMmZlJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0b1gociksIHRvWShvYnNlcnZlZFZlbG9jaXR5KHIpKSwgMy4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgfVxuXG4gIC8vIEludGVyYWN0aXZlIFJhZGl1cyBTY2FubmVyIGxpbmVcbiAgY29uc3Qgc2NhblggPSB0b1goY29udHJvbHMucmFkaXVzS3BjKTtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJyNmYmJmMjQnO1xuICBjdHgubGluZVdpZHRoID0gMjtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKHNjYW5YLCBwYWRUKTtcbiAgY3R4LmxpbmVUbyhzY2FuWCwgcGFkVCArIHBsb3RIKTtcbiAgY3R4LnN0cm9rZSgpO1xuXG4gIGNvbnN0IHZPYnMgPSBNYXRoLnJvdW5kKG9ic2VydmVkVmVsb2NpdHkoY29udHJvbHMucmFkaXVzS3BjKSk7XG4gIGNvbnN0IHZOZXd0ID0gTWF0aC5yb3VuZChuZXd0b25pYW5WaXNpYmxlVmVsb2NpdHkoY29udHJvbHMucmFkaXVzS3BjKSk7XG4gIGN0eC5maWxsU3R5bGUgPSAnIzM4YmRmOCc7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4LmFyYyhzY2FuWCwgdG9ZKHZPYnMpLCA1LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgY3R4LmZpbGwoKTtcbiAgY3R4LmZpbGxTdHlsZSA9ICcjZjQzZjhlJztcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHguYXJjKHNjYW5YLCB0b1kodk5ld3QpLCA1LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgY3R4LmZpbGwoKTtcblxuICAvLyBUb3AgbGVnZW5kIHBpbGxzXG4gIGN0eC5mb250ID0gJzcwMCAxMXB4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmJztcbiAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgY3R4LmZpbGxTdHlsZSA9ICcjMzhiZGY4JztcbiAgY3R4LmZpbGxUZXh0KCdcdTI1Q0YgT2JzZXJ2ZWQgU3RhcnMgKEZsYXQpJywgcGFkTCArIDQsIDE2KTtcbiAgY3R4LmZpbGxTdHlsZSA9ICcjZjQzZjhlJztcbiAgY3R4LmZpbGxUZXh0KCctLSBWaXNpYmxlIE1hdHRlciBPbmx5IChEcm9wcyknLCBwYWRMICsgMTUwLCAxNik7XG59XG5cbi8vIFNjaWVudGlmaWMgbW9kZWwgY3VydmVzIGZvciBFeGhpYml0IEIgKENNQiBhY291c3RpYyBwb3dlciBzcGVjdHJ1bSlcbmZ1bmN0aW9uIGNtYk9ic2VydmVkKHg6IG51bWJlcik6IG51bWJlciB7XG4gIC8vIHggaW4gWzAsIDFdIHJlcHJlc2VudGluZyBtdWx0aXBvbGUgbCBmcm9tIDUwIHRvIDEyMDBcbiAgY29uc3QgcDEgPSAxLjAgKiBNYXRoLmV4cCgtTWF0aC5wb3coKHggLSAwLjI0KSAvIDAuMSwgMikpO1xuICBjb25zdCBwMiA9IDAuNDggKiBNYXRoLmV4cCgtTWF0aC5wb3coKHggLSAwLjU1KSAvIDAuMDg1LCAyKSk7XG4gIGNvbnN0IHAzID0gMC40NSAqIE1hdGguZXhwKC1NYXRoLnBvdygoeCAtIDAuODIpIC8gMC4wOCwgMikpO1xuICBjb25zdCBiYXNlID0gMC4wOCArIDAuMDYgKiBNYXRoLmV4cCgteCAqIDIpO1xuICByZXR1cm4gYmFzZSArIHAxICsgcDIgKyBwMztcbn1cblxuZnVuY3Rpb24gY21iTW9uZCh4OiBudW1iZXIpOiBudW1iZXIge1xuICAvLyBNT05EIG1hdGNoZXMgUGVhayAxIHJvdWdobHksIG92ZXIvdW5kZXItc2hvb3RzIFBlYWsgMiwgYW5kIGNvbGxhcHNlcyBvbiBQZWFrIDMhXG4gIGNvbnN0IHAxID0gMC45NiAqIE1hdGguZXhwKC1NYXRoLnBvdygoeCAtIDAuMjQpIC8gMC4xMDUsIDIpKTtcbiAgY29uc3QgcDIgPSAwLjU1ICogTWF0aC5leHAoLU1hdGgucG93KCh4IC0gMC41NCkgLyAwLjA5LCAyKSk7XG4gIGNvbnN0IHAzID0gMC4xNCAqIE1hdGguZXhwKC1NYXRoLnBvdygoeCAtIDAuODIpIC8gMC4wOCwgMikpOyAvLyBDb2xsYXBzZXMgd2l0aG91dCBkYXJrIG1hdHRlciFcbiAgY29uc3QgYmFzZSA9IDAuMDYgKyAwLjA1ICogTWF0aC5leHAoLXggKiAyKTtcbiAgcmV0dXJuIGJhc2UgKyBwMSArIHAyICsgcDM7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBkcmF3Q21iU3BlY3RydW0oY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgY29udHJvbHM6IEV4aGliaXRDb250cm9sc1N0YXRlKTogdm9pZCB7XG4gIGNvbnN0IHNldHVwID0gc2V0dXBIaURwaUNhbnZhcyhjYW52YXMpO1xuICBpZiAoIXNldHVwKSByZXR1cm47XG4gIGNvbnN0IHsgY3R4LCB3LCBoIH0gPSBzZXR1cDtcblxuICBjb25zdCBiZyA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAwLCAwLCBoKTtcbiAgYmcuYWRkQ29sb3JTdG9wKDAsICcjMDcwYjFhJyk7XG4gIGJnLmFkZENvbG9yU3RvcCgxLCAnIzEwMTYzMCcpO1xuICBjdHguZmlsbFN0eWxlID0gYmc7XG4gIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICBjb25zdCBwYWRMID0gNDY7XG4gIGNvbnN0IHBhZFIgPSAxODtcbiAgY29uc3QgcGFkVCA9IDI2O1xuICBjb25zdCBwYWRCID0gMzQ7XG4gIGNvbnN0IHBsb3RXID0gdyAtIHBhZEwgLSBwYWRSO1xuICBjb25zdCBwbG90SCA9IGggLSBwYWRUIC0gcGFkQjtcblxuICBjb25zdCB0b1ggPSAodDogbnVtYmVyKSA9PiBwYWRMICsgdCAqIHBsb3RXO1xuICBjb25zdCB0b1kgPSAodmFsOiBudW1iZXIpID0+IHBhZFQgKyBwbG90SCAtICh2YWwgLyAxLjI1KSAqIHBsb3RIO1xuXG4gIC8vIEhpZ2hsaWdodCBhY3RpdmUgcGVhayB6b25lXG4gIGNvbnN0IHBlYWtDZW50ZXJzOiBSZWNvcmQ8MSB8IDIgfCAzLCBudW1iZXI+ID0geyAxOiAwLjI0LCAyOiAwLjU1LCAzOiAwLjgyIH07XG4gIGNvbnN0IGFjdGl2ZUNlbnRlciA9IHBlYWtDZW50ZXJzW2NvbnRyb2xzLm11bHRpcG9sZVBlYWtdO1xuICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjEzKSc7XG4gIGN0eC5maWxsUmVjdCh0b1goYWN0aXZlQ2VudGVyIC0gMC4wOSksIHBhZFQsIHBsb3RXICogMC4xOCwgcGxvdEgpO1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNTUpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgY3R4LnN0cm9rZVJlY3QodG9YKGFjdGl2ZUNlbnRlciAtIDAuMDkpLCBwYWRULCBwbG90VyAqIDAuMTgsIHBsb3RIKTtcblxuICAvLyBTdWJ0bGUgaG9yaXpvbnRhbCBncmlkXG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMTQpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gIGZvciAobGV0IGkgPSAwOyBpIDw9IDQ7IGkrKykge1xuICAgIGNvbnN0IHkgPSBwYWRUICsgKHBsb3RIICogaSkgLyA0O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHBhZEwsIHkpO1xuICAgIGN0eC5saW5lVG8odyAtIHBhZFIsIHkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIC8vIFBlYWsgbGFiZWxzXG4gIGNvbnN0IGxhYmVsczogQXJyYXk8eyBwZWFrOiAxIHwgMiB8IDM7IHg6IG51bWJlcjsgdGV4dDogc3RyaW5nIH0+ID0gW1xuICAgIHsgcGVhazogMSwgeDogMC4yNCwgdGV4dDogJ1BlYWsgMSAoR2VvbWV0cnkpJyB9LFxuICAgIHsgcGVhazogMiwgeDogMC41NSwgdGV4dDogJ1BlYWsgMiAoTm9ybWFsIE1hdHRlciknIH0sXG4gICAgeyBwZWFrOiAzLCB4OiAwLjgyLCB0ZXh0OiAnUGVhayAzIChEYXJrIE1hdHRlciEpJyB9LFxuICBdO1xuICBmb3IgKGNvbnN0IGxiIG9mIGxhYmVscykge1xuICAgIGN0eC5maWxsU3R5bGUgPSBjb250cm9scy5tdWx0aXBvbGVQZWFrID09PSBsYi5wZWFrID8gJyNmZGU2OGEnIDogJyM5NGEzYjgnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KGxiLnRleHQsIHRvWChsYi54KSwgaCAtIDE0KTtcbiAgfVxuXG4gIC8vIE1PTkQgY3VydmUgKGRhc2hlZCBvcmFuZ2UvcGluaylcbiAgaWYgKGNvbnRyb2xzLmNtYkNvbXBhcmUgPT09ICdtb25kJykge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFs2LCA0XSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmNDNmOGUnO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSAxMDA7IGkrKykge1xuICAgICAgY29uc3QgdCA9IGkgLyAxMDA7XG4gICAgICBjb25zdCB4ID0gdG9YKHQpO1xuICAgICAgY29uc3QgeSA9IHRvWShjbWJNb25kKHQpKTtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfSBlbHNlIHtcbiAgICAvLyBDb2xkIERhcmsgTWF0dGVyIChXSU1QcyAvIEF4aW9ucykgcHJlY2lzaW9uIGZpdCAoZW1lcmFsZCBnbG93KVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzRkMzk5JztcbiAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gMTAwOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gMTAwO1xuICAgICAgY29uc3QgeCA9IHRvWCh0KTtcbiAgICAgIGNvbnN0IHkgPSB0b1koY21iT2JzZXJ2ZWQodCkpO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIC8vIE9ic2VydmVkIFBsYW5jayBkYXRhIGRvdHMgKGJyaWdodCBjeWFuKVxuICBmb3IgKGxldCBpID0gNDsgaSA8PSA5NjsgaSArPSA0KSB7XG4gICAgY29uc3QgdCA9IGkgLyAxMDA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhiZGY4JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0b1godCksIHRvWShjbWJPYnNlcnZlZCh0KSksIDMuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gIH1cblxuICAvLyBHYXAgaW5kaWNhdG9yIG9uIFBlYWsgMyB3aGVuIHZpZXdpbmcgTU9ORFxuICBpZiAoY29udHJvbHMuY21iQ29tcGFyZSA9PT0gJ21vbmQnKSB7XG4gICAgY29uc3QgcHggPSB0b1goMC44Mik7XG4gICAgY29uc3QgeU9icyA9IHRvWShjbWJPYnNlcnZlZCgwLjgyKSk7XG4gICAgY29uc3QgeU1vbmQgPSB0b1koY21iTW9uZCgwLjgyKSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmYmJmMjQnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHB4LCB5T2JzKTtcbiAgICBjdHgubGluZVRvKHB4LCB5TW9uZCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZkZTY4YSc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ1BlYWsgMyBGYWlscyEnLCBweCwgeU9icyAtIDgpO1xuICB9XG5cbiAgLy8gTGVnZW5kXG4gIGN0eC5mb250ID0gJzcwMCAxMXB4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmJztcbiAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgY3R4LmZpbGxTdHlsZSA9ICcjMzhiZGY4JztcbiAgY3R4LmZpbGxUZXh0KCdcdTI1Q0YgT2JzZXJ2ZWQgQ01CIERhdGEnLCBwYWRMICsgNCwgMTYpO1xuICBpZiAoY29udHJvbHMuY21iQ29tcGFyZSA9PT0gJ2NkbScpIHtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzNGQzOTknO1xuICAgIGN0eC5maWxsVGV4dCgnXHUyMDE0IENvbGQgRGFyayBNYXR0ZXIgRml0IChFeGFjdCBNYXRjaCknLCBwYWRMICsgMTQ1LCAxNik7XG4gIH0gZWxzZSB7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZjQzZjhlJztcbiAgICBjdHguZmlsbFRleHQoJy0tIE1PTkQgUHJlZGljdGlvbiAoM3JkIFBlYWsgRHJvcHMpJywgcGFkTCArIDE0NSwgMTYpO1xuICB9XG59XG5cbi8vIEV4aGliaXQgQyBCdWxsZXQgQ2x1c3RlciBjcm9zcy1zZWN0aW9uIHJlYWRvdXQgaGVscGVyXG5leHBvcnQgZnVuY3Rpb24gZ2V0QnVsbGV0U2NhblJlYWRvdXQoc2NhblhQZXJjZW50OiBudW1iZXIpOiB7XG4gIHpvbmVMYWJlbDogc3RyaW5nO1xuICBwaW5rR2FzUGN0OiBudW1iZXI7XG4gIGJsdWVHcmF2aXR5UGN0OiBudW1iZXI7XG4gIGluc2lnaHQ6IHN0cmluZztcbn0ge1xuICAvLyBQaW5rIFgtcmF5IGdhcyBwZWFrcyBpbiB0aGUgY2VudGVyICh+NDglKSwgYmx1ZSBsZW5zaW5nIGdyYXZpdHkgcGVha3Mgb24gbGVmdCAofjE4JSkgYW5kIHJpZ2h0ICh+ODIlKSBmbGFua3MhXG4gIGNvbnN0IGdhc0NlbnRlciA9IE1hdGguZXhwKC1NYXRoLnBvdygoc2NhblhQZXJjZW50IC0gNTApIC8gMTYsIDIpKTtcbiAgY29uc3QgZ3JhdkxlZnQgPSBNYXRoLmV4cCgtTWF0aC5wb3coKHNjYW5YUGVyY2VudCAtIDE4KSAvIDExLCAyKSk7XG4gIGNvbnN0IGdyYXZSaWdodCA9IE1hdGguZXhwKC1NYXRoLnBvdygoc2NhblhQZXJjZW50IC0gODIpIC8gMTEsIDIpKTtcblxuICBjb25zdCBwaW5rR2FzUGN0ID0gTWF0aC5yb3VuZChnYXNDZW50ZXIgKiA5Nik7XG4gIGNvbnN0IGJsdWVHcmF2aXR5UGN0ID0gTWF0aC5yb3VuZChNYXRoLm1heChncmF2TGVmdCwgZ3JhdlJpZ2h0KSAqIDk1ICsgZ2FzQ2VudGVyICogMTIpO1xuXG4gIGlmIChzY2FuWFBlcmNlbnQgPCAzMikge1xuICAgIHJldHVybiB7XG4gICAgICB6b25lTGFiZWw6ICdMZWZ0IE91dGVyIEZsYW5rIChCbHVlIExlbnNpbmcgUGVhayknLFxuICAgICAgcGlua0dhc1BjdCxcbiAgICAgIGJsdWVHcmF2aXR5UGN0OiBNYXRoLm1pbigxMDAsIGJsdWVHcmF2aXR5UGN0KSxcbiAgICAgIGluc2lnaHQ6XG4gICAgICAgICdTdHJvbmcgQkxVRSBncmF2aXR5IGhlcmUgd2l0aCBhbG1vc3QgTk8gcGluayBub3JtYWwgZ2FzISBJbnZpc2libGUgZGFyayBtYXR0ZXIgc2FpbGVkIGNsZWFubHkgcGFzdCB0aGUgY3Jhc2guJyxcbiAgICB9O1xuICB9XG4gIGlmIChzY2FuWFBlcmNlbnQgPiA2OCkge1xuICAgIHJldHVybiB7XG4gICAgICB6b25lTGFiZWw6ICdSaWdodCBPdXRlciBGbGFuayAoQmx1ZSBMZW5zaW5nIFBlYWspJyxcbiAgICAgIHBpbmtHYXNQY3QsXG4gICAgICBibHVlR3Jhdml0eVBjdDogTWF0aC5taW4oMTAwLCBibHVlR3Jhdml0eVBjdCksXG4gICAgICBpbnNpZ2h0OlxuICAgICAgICAnU3Ryb25nIEJMVUUgZ3Jhdml0eSBvbiB0aGUgbGVhZGluZyBmbGFuayEgQ29sbGlzaW9ubGVzcyBkYXJrIG1hdHRlciBwYXNzZWQgc3RyYWlnaHQgdGhyb3VnaCB3aGlsZSBnYXMgbGFnZ2VkIGJlaGluZC4nLFxuICAgIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICB6b25lTGFiZWw6ICdDZW50cmFsIENvbGxpc2lvbiBab25lIChQaW5rIFgtUmF5IEdhcyknLFxuICAgIHBpbmtHYXNQY3QsXG4gICAgYmx1ZUdyYXZpdHlQY3Q6IE1hdGgubWluKDEwMCwgYmx1ZUdyYXZpdHlQY3QpLFxuICAgIGluc2lnaHQ6XG4gICAgICAnSHVnZSBzaG9jay1oZWF0ZWQgUElOSyBub3JtYWwgZ2FzIHN0dWNrIGluIHRoZSBjZW50ZXJcdTIwMTR5ZXQgZ3Jhdml0eSBpcyB3ZWFrIGhlcmUhIFRoaXMgYnJlYWtzIHB1cmUgTU9ORC4nLFxuICB9O1xufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBUcmlidW5hbEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDb3NtaWNCYWNrZHJvcCB9IGZyb20gJy4vYmFja2Ryb3AnO1xuaW1wb3J0IHtcbiAgQ0FORElEQVRFUyxcbiAgREFUQV9MRUFLUyxcbiAgRVhISUJJVFMsXG4gIEdMT1NTQVJZLFxuICBUQVJHRVRfVEhSRVNIT0xELFxuICBUVVRPUklBTF9TVEVQUyxcbn0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB7XG4gIGNhbmRpZGF0ZVJvdGF0aW9uVmVsb2NpdHksXG4gIGRyYXdDbWJTcGVjdHJ1bSxcbiAgZHJhd1JvdGF0aW9uQ3VydmUsXG4gIGdldEJ1bGxldFNjYW5SZWFkb3V0LFxuICBuZXd0b25pYW5WaXNpYmxlVmVsb2NpdHksXG4gIG9ic2VydmVkVmVsb2NpdHksXG59IGZyb20gJy4vZXhoaWJpdHMnO1xuaW1wb3J0IHR5cGUge1xuICBBY3RpdmVMZWFrU3RhdGUsXG4gIENhbmRpZGF0ZUlkLFxuICBFeGhpYml0Q29udHJvbHNTdGF0ZSxcbiAgRXhoaWJpdElkLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgU2NvcmVSYXRpbmcsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgU2F2ZWRQcm9ncmVzcyB7XG4gIGJlc3RTY29yZTogbnVtYmVyO1xuICB0dXRvcmlhbFNlZW46IGJvb2xlYW47XG59XG5cbmNsYXNzIERhcmtNYXR0ZXJUcmlidW5hbEdhbWUge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJhY2tkcm9wOiBDb3NtaWNCYWNrZHJvcDtcbiAgcHJpdmF0ZSBhdWRpbzogVHJpYnVuYWxBdWRpbztcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgY3JlZGliaWxpdHkgPSA2MDsgLy8gU3RhcnRzIGF0IDYwOyBhY2N1cmF0ZSBleGhpYml0IHNjb3JlcyArIGRlYnVua2luZyBsZWFrcyBwdXNoIHVwIHRvIDEwMCtcbiAgcHJpdmF0ZSBiZXN0U2NvcmUgPSAwO1xuICBwcml2YXRlIHR1dG9yaWFsU2VlbiA9IGZhbHNlO1xuXG4gIHByaXZhdGUgY3VycmVudEV4aGliaXQ6IEV4aGliaXRJZCA9ICdyb3RhdGlvbic7XG4gIHByaXZhdGUgc2VlbkV4aGliaXRzID0gbmV3IFNldDxFeGhpYml0SWQ+KCk7XG4gIHByaXZhdGUgbG9ja2VkRXhoaWJpdHMgPSBuZXcgU2V0PEV4aGliaXRJZD4oKTtcblxuICAvLyBQbGF5ZXIgcmF0aW5ncyBwZXIgZXhoaWJpdCBwZXIgY2FuZGlkYXRlICgwID0gdW5zY29yZWQsIDEgPSBXZWFrLCAyID0gUGFydGlhbCwgMyA9IFN0cm9uZylcbiAgcHJpdmF0ZSByYXRpbmdzOiBSZWNvcmQ8RXhoaWJpdElkLCBSZWNvcmQ8Q2FuZGlkYXRlSWQsIFNjb3JlUmF0aW5nPj4gPSB7XG4gICAgcm90YXRpb246IHsgd2ltcHM6IDAsIGF4aW9uczogMCwgcGJoOiAwLCBtb25kOiAwIH0sXG4gICAgY21iOiB7IHdpbXBzOiAwLCBheGlvbnM6IDAsIHBiaDogMCwgbW9uZDogMCB9LFxuICAgIGJ1bGxldDogeyB3aW1wczogMCwgYXhpb25zOiAwLCBwYmg6IDAsIG1vbmQ6IDAgfSxcbiAgfTtcblxuICBwcml2YXRlIGNvbnRyb2xzOiBFeGhpYml0Q29udHJvbHNTdGF0ZSA9IHtcbiAgICByYWRpdXNLcGM6IDIyLFxuICAgIHNlbGVjdGVkQ3VydmU6ICdhbGwnLFxuICAgIG11bHRpcG9sZVBlYWs6IDMsXG4gICAgY21iQ29tcGFyZTogJ21vbmQnLFxuICAgIHhyYXlPcGFjaXR5OiA4NSxcbiAgICBsZW5zaW5nT3BhY2l0eTogOTAsXG4gICAgc2NhblhQZXJjZW50OiA1MCxcbiAgfTtcblxuICAvLyBNb2RhbHMgJiBQb3B1cHNcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXBJbmRleDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlSW50cm9FeGhpYml0OiBFeGhpYml0SWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhY3RpdmVHbG9zc2FyeUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gTWlkLXRyaWFsIERhdGEgTGVha3NcbiAgcHJpdmF0ZSBhY3RpdmVMZWFrOiBBY3RpdmVMZWFrU3RhdGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsZWFrUXVldWVJbmRleCA9IDA7XG4gIHByaXZhdGUgbmV4dExlYWtUaW1lciA9IDE4O1xuICBwcml2YXRlIGxlYWtzUmVzb2x2ZWQgPSAwO1xuICBwcml2YXRlIGxlYWtzTWlzc2VkID0gMDtcblxuICAvLyBUb2FzdCBmZWVkYmFja1xuICBwcml2YXRlIHRvYXN0TWVzc2FnZSA9ICcnO1xuICBwcml2YXRlIHRvYXN0S2luZDogJ2luZm8nIHwgJ2dvb2QnIHwgJ2JhZCcgPSAnaW5mbyc7XG4gIHByaXZhdGUgdG9hc3RUaW1lciA9IDA7XG5cbiAgLy8gVmVyZGljdCByZXN1bHRcbiAgcHJpdmF0ZSBmaW5hbFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBwYXNzZWRDYXNlOiBib29sZWFuIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gTG9vcCBzdGF0ZVxuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0VGltZXN0YW1wID0gMDtcbiAgcHJpdmF0ZSBsZWFrRG9tVGltZXJFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsZWFrRG9tRmlsbEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGFwcEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FwcCcpO1xuICAgIGNvbnN0IGJnQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JnLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgICBpZiAoIWFwcEVsIHx8ICFiZ0NhbnZhcykge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNhcHAgb3IgI2JnLWNhbnZhcyBlbGVtZW50cycpO1xuICAgIH1cbiAgICB0aGlzLnJvb3QgPSBhcHBFbDtcbiAgICB0aGlzLmJhY2tkcm9wID0gbmV3IENvc21pY0JhY2tkcm9wKGJnQ2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IFRyaWJ1bmFsQXVkaW8oKTtcblxuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLmJpbmRLZXlib2FyZFNob3J0Y3V0cygpO1xuICAgIHZvaWQgdGhpcy5oeWRyYXRlUHJvZ3Jlc3MoKTtcblxuICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeS50aGVuKCgpID0+IHtcbiAgICAgIHRoaXMucmVkcmF3QWN0aXZlQ2FudmFzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlbmRlcigpO1xuICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVByb2dyZXNzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPignZG10X3Byb2dyZXNzX3YxJywge1xuICAgICAgICBiZXN0U2NvcmU6IDAsXG4gICAgICAgIHR1dG9yaWFsU2VlbjogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gc2F2ZWQuYmVzdFNjb3JlIHx8IDA7XG4gICAgICB0aGlzLnR1dG9yaWFsU2VlbiA9IEJvb2xlYW4oc2F2ZWQudHV0b3JpYWxTZWVuKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHN0b3JhZ2UgZXJyb3JzOyBmYWxsYmFjayBkZWZhdWx0cyByZW1haW4gYWN0aXZlXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdm9pZCBzYXZlU3RhdGU8U2F2ZWRQcm9ncmVzcz4oJ2RtdF9wcm9ncmVzc192MScsIHtcbiAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICB0dXRvcmlhbFNlZW46IHRoaXMudHV0b3JpYWxTZWVuLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzY29yZSA9IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInID8gdGhpcy5maW5hbFNjb3JlIDogdGhpcy5jcmVkaWJpbGl0eTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIDMgLSB0aGlzLmxlYWtzTWlzc2VkKSxcbiAgICAgIHRhcmdldFRocmVzaG9sZDogVEFSR0VUX1RIUkVTSE9MRCxcbiAgICAgIGN1cnJlbnRFeGhpYml0OiB0aGlzLmN1cnJlbnRFeGhpYml0LFxuICAgICAgY29tcGxldGVkRXhoaWJpdHM6IEFycmF5LmZyb20odGhpcy5sb2NrZWRFeGhpYml0cyksXG4gICAgICBsZWFrc1Jlc29sdmVkOiB0aGlzLmxlYWtzUmVzb2x2ZWQsXG4gICAgICBsZWFrc01pc3NlZDogdGhpcy5sZWFrc01pc3NlZCxcbiAgICAgIHBhc3NlZENhc2U6IHRoaXMucGFzc2VkQ2FzZSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBjcmVkaWJpbGl0eTogdGhpcy5jcmVkaWJpbGl0eSxcbiAgICAgICAgZXhoaWJpdHNMb2NrZWQ6IHRoaXMubG9ja2VkRXhoaWJpdHMuc2l6ZSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5iYWNrZHJvcC5yZW5kZXIoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICB0cmlnZ2VyTGVha05vdygpIHtcbiAgICAgICAgaWYgKHNlbGYuc2NyZWVuID09PSAncGxheWluZycgJiYgIXNlbGYuYWN0aXZlTGVhaykge1xuICAgICAgICAgIHNlbGYuc3Bhd25OZXh0TGVhaygpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZFNob3J0Y3V0cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUuY29kZSA9PT0gJ0tleUQnKSB7XG4gICAgICAgIGlmICh0aGlzLmN1cnJlbnRFeGhpYml0ID09PSAncm90YXRpb24nKSB7XG4gICAgICAgICAgdGhpcy5jb250cm9scy5yYWRpdXNLcGMgPSBNYXRoLm1pbigyOSwgdGhpcy5jb250cm9scy5yYWRpdXNLcGMgKyAyKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmN1cnJlbnRFeGhpYml0ID09PSAnY21iJykge1xuICAgICAgICAgIHRoaXMuY29udHJvbHMubXVsdGlwb2xlUGVhayA9IHRoaXMuY29udHJvbHMubXVsdGlwb2xlUGVhayA9PT0gMyA/IDEgOiAoKHRoaXMuY29udHJvbHMubXVsdGlwb2xlUGVhayArIDEpIGFzIDEgfCAyIHwgMyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jb250cm9scy5zY2FuWFBlcmNlbnQgPSBNYXRoLm1pbig5MCwgdGhpcy5jb250cm9scy5zY2FuWFBlcmNlbnQgKyA4KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NjYW4nLCB7IHZvbHVtZTogMC4yNSB9KTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dMZWZ0JyB8fCBlLmNvZGUgPT09ICdLZXlBJykge1xuICAgICAgICBpZiAodGhpcy5jdXJyZW50RXhoaWJpdCA9PT0gJ3JvdGF0aW9uJykge1xuICAgICAgICAgIHRoaXMuY29udHJvbHMucmFkaXVzS3BjID0gTWF0aC5tYXgoMiwgdGhpcy5jb250cm9scy5yYWRpdXNLcGMgLSAyKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmN1cnJlbnRFeGhpYml0ID09PSAnY21iJykge1xuICAgICAgICAgIHRoaXMuY29udHJvbHMubXVsdGlwb2xlUGVhayA9IHRoaXMuY29udHJvbHMubXVsdGlwb2xlUGVhayA9PT0gMSA/IDMgOiAoKHRoaXMuY29udHJvbHMubXVsdGlwb2xlUGVhayAtIDEpIGFzIDEgfCAyIHwgMyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jb250cm9scy5zY2FuWFBlcmNlbnQgPSBNYXRoLm1heCgxMCwgdGhpcy5jb250cm9scy5zY2FuWFBlcmNlbnQgLSA4KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NjYW4nLCB7IHZvbHVtZTogMC4yNSB9KTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQxJykge1xuICAgICAgICB0aGlzLm9wZW5FeGhpYml0KCdyb3RhdGlvbicpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDInKSB7XG4gICAgICAgIHRoaXMub3BlbkV4aGliaXQoJ2NtYicpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDMnKSB7XG4gICAgICAgIHRoaXMub3BlbkV4aGliaXQoJ2J1bGxldCcpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlR2xvc3NhcnlLZXkgIT09IG51bGwpIHtcbiAgICAgICAgICB0aGlzLmFjdGl2ZUdsb3NzYXJ5S2V5ID0gbnVsbDtcbiAgICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwSW5kZXggIT09IG51bGwpIHtcbiAgICAgICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJbmRleCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXgrKztcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IG51bGw7XG4gICAgICAgICAgICB0aGlzLnR1dG9yaWFsU2VlbiA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlSW50cm9FeGhpYml0ICE9PSBudWxsKSB7XG4gICAgICAgICAgdGhpcy5hY3RpdmVJbnRyb0V4aGliaXQgPSBudWxsO1xuICAgICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCA9IChub3c6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oKG5vdyAtIHRoaXMubGFzdFRpbWVzdGFtcCkgLyAxMDAwLCAwLjEpO1xuICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IG5vdztcbiAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9XG4gICAgdGhpcy5iYWNrZHJvcC5yZW5kZXIoKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5iYWNrZHJvcC51cGRhdGUoZHQpO1xuXG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciA+IDApIHtcbiAgICAgIHRoaXMudG9hc3RUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnRvYXN0VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnRvYXN0VGltZXIgPSAwO1xuICAgICAgICB0aGlzLnRvYXN0TWVzc2FnZSA9ICcnO1xuICAgICAgICB0aGlzLnVwZGF0ZVRvYXN0RG9tKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIERvIG5vdCB0aWNrIGxlYWsgdGltZXJzIHdoaWxlIHBsYXllciBpcyByZWFkaW5nIHR1dG9yaWFsLCBleGhpYml0IGludHJvLCBvciBnbG9zc2FyeVxuICAgIGNvbnN0IG1vZGFsT3BlbiA9XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ICE9PSBudWxsIHx8XG4gICAgICB0aGlzLmFjdGl2ZUludHJvRXhoaWJpdCAhPT0gbnVsbCB8fFxuICAgICAgdGhpcy5hY3RpdmVHbG9zc2FyeUtleSAhPT0gbnVsbDtcblxuICAgIGlmIChtb2RhbE9wZW4pIHJldHVybjtcblxuICAgIGlmICh0aGlzLmFjdGl2ZUxlYWspIHtcbiAgICAgIHRoaXMuYWN0aXZlTGVhay5yZW1haW5pbmdTZWMgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5sZWFrRG9tVGltZXJFbCkge1xuICAgICAgICB0aGlzLmxlYWtEb21UaW1lckVsLnRleHRDb250ZW50ID0gYCR7TWF0aC5tYXgoMCwgdGhpcy5hY3RpdmVMZWFrLnJlbWFpbmluZ1NlYykudG9GaXhlZCgxKX1zYDtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmxlYWtEb21GaWxsRWwpIHtcbiAgICAgICAgY29uc3QgcGN0ID0gTWF0aC5tYXgoXG4gICAgICAgICAgMCxcbiAgICAgICAgICAodGhpcy5hY3RpdmVMZWFrLnJlbWFpbmluZ1NlYyAvIHRoaXMuYWN0aXZlTGVhay5ldmVudC5kdXJhdGlvblNlYykgKiAxMDBcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5sZWFrRG9tRmlsbEVsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuYWN0aXZlTGVhay5yZW1haW5pbmdTZWMgPD0gMCkge1xuICAgICAgICB0aGlzLmhhbmRsZUxlYWtUaW1lb3V0KCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLmxlYWtRdWV1ZUluZGV4IDwgREFUQV9MRUFLUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMubmV4dExlYWtUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLm5leHRMZWFrVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnNwYXduTmV4dExlYWsoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduTmV4dExlYWsoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubGVha1F1ZXVlSW5kZXggPj0gREFUQV9MRUFLUy5sZW5ndGgpIHJldHVybjtcbiAgICBjb25zdCBldiA9IERBVEFfTEVBS1NbdGhpcy5sZWFrUXVldWVJbmRleF07XG4gICAgdGhpcy5sZWFrUXVldWVJbmRleCsrO1xuICAgIHRoaXMuYWN0aXZlTGVhayA9IHtcbiAgICAgIGV2ZW50OiBldixcbiAgICAgIHJlbWFpbmluZ1NlYzogZXYuZHVyYXRpb25TZWMsXG4gICAgfTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2FsYXJtJyk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlTGVha1RpbWVvdXQoKTogdm9pZCB7XG4gICAgY29uc3QgZXYgPSB0aGlzLmFjdGl2ZUxlYWs/LmV2ZW50O1xuICAgIHRoaXMuYWN0aXZlTGVhayA9IG51bGw7XG4gICAgdGhpcy5sZWFrc01pc3NlZCsrO1xuICAgIHRoaXMuY3JlZGliaWxpdHkgPSBNYXRoLm1heCgwLCB0aGlzLmNyZWRpYmlsaXR5IC0gMTUpO1xuICAgIHRoaXMubmV4dExlYWtUaW1lciA9IDIyO1xuICAgIHRoaXMuYXVkaW8ucGxheSgncGVuYWx0eScpO1xuICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgYERhdGEgTGVhayBVbmNoZWNrZWQhIC0xNSBDcmVkaWJpbGl0eSAoJHtldj8udGl0bGUgPz8gJ1RlbGVtZXRyeSBFcnJvcid9KWAsXG4gICAgICAnYmFkJyxcbiAgICAgIDQuMlxuICAgICk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlTGVha0FjdGlvbihhY3Rpb246ICdkZWJ1bmsnIHwgJ3JlY2xhc3NpZnknKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZUxlYWspIHJldHVybjtcbiAgICBjb25zdCBldiA9IHRoaXMuYWN0aXZlTGVhay5ldmVudDtcbiAgICB0aGlzLmFjdGl2ZUxlYWsgPSBudWxsO1xuICAgIHRoaXMubmV4dExlYWtUaW1lciA9IDI0O1xuXG4gICAgaWYgKGFjdGlvbiA9PT0gZXYuY29ycmVjdEFjdGlvbikge1xuICAgICAgdGhpcy5sZWFrc1Jlc29sdmVkKys7XG4gICAgICB0aGlzLmNyZWRpYmlsaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmNyZWRpYmlsaXR5ICsgMTIpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdkZWJ1bmsnKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGArMTIgQ3JlZGliaWxpdHkhICR7ZXYuZXhwbGFuYXRpb259YCwgJ2dvb2QnLCA0LjUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxlYWtzTWlzc2VkKys7XG4gICAgICB0aGlzLmNyZWRpYmlsaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5jcmVkaWJpbGl0eSAtIDEwKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncGVuYWx0eScpO1xuICAgICAgY29uc3QgZXhwZWN0ZWQgPSBldi5jb3JyZWN0QWN0aW9uID09PSAnZGVidW5rJyA/ICdERUJVTksnIDogJ1JFLUNMQVNTSUZZJztcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGBXcm9uZyBjYWxsICgtMTApLiBCZXN0IGFjdGlvbjogJHtleHBlY3RlZH0uICR7ZXYuZXhwbGFuYXRpb259YCwgJ2JhZCcsIDUuMCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdChtc2c6IHN0cmluZywga2luZDogJ2luZm8nIHwgJ2dvb2QnIHwgJ2JhZCcsIGR1cmF0aW9uU2VjID0gMy4yKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdE1lc3NhZ2UgPSBtc2c7XG4gICAgdGhpcy50b2FzdEtpbmQgPSBraW5kO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IGR1cmF0aW9uU2VjO1xuICAgIHRoaXMudXBkYXRlVG9hc3REb20oKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVG9hc3REb20oKTogdm9pZCB7XG4gICAgbGV0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RtdC10b2FzdCcpO1xuICAgIGlmICghdGhpcy50b2FzdE1lc3NhZ2UpIHtcbiAgICAgIGlmIChlbCkgZWwucmVtb3ZlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICghZWwpIHtcbiAgICAgIGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBlbC5pZCA9ICdkbXQtdG9hc3QnO1xuICAgICAgZG9jdW1lbnQuYm9keS5hcHBlbmRDaGlsZChlbCk7XG4gICAgfVxuICAgIGVsLmNsYXNzTmFtZSA9IGB0b2FzdCAke3RoaXMudG9hc3RLaW5kfWA7XG4gICAgZWwudGV4dENvbnRlbnQgPSB0aGlzLnRvYXN0TWVzc2FnZTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnROZXdUcmlhbChvcGVuVHV0b3JpYWwgPSBmYWxzZSk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuY3JlZGliaWxpdHkgPSA2MDtcbiAgICB0aGlzLmN1cnJlbnRFeGhpYml0ID0gJ3JvdGF0aW9uJztcbiAgICB0aGlzLnNlZW5FeGhpYml0cy5jbGVhcigpO1xuICAgIHRoaXMubG9ja2VkRXhoaWJpdHMuY2xlYXIoKTtcbiAgICB0aGlzLnJhdGluZ3MgPSB7XG4gICAgICByb3RhdGlvbjogeyB3aW1wczogMCwgYXhpb25zOiAwLCBwYmg6IDAsIG1vbmQ6IDAgfSxcbiAgICAgIGNtYjogeyB3aW1wczogMCwgYXhpb25zOiAwLCBwYmg6IDAsIG1vbmQ6IDAgfSxcbiAgICAgIGJ1bGxldDogeyB3aW1wczogMCwgYXhpb25zOiAwLCBwYmg6IDAsIG1vbmQ6IDAgfSxcbiAgICB9O1xuICAgIHRoaXMuY29udHJvbHMgPSB7XG4gICAgICByYWRpdXNLcGM6IDIyLFxuICAgICAgc2VsZWN0ZWRDdXJ2ZTogJ2FsbCcsXG4gICAgICBtdWx0aXBvbGVQZWFrOiAzLFxuICAgICAgY21iQ29tcGFyZTogJ21vbmQnLFxuICAgICAgeHJheU9wYWNpdHk6IDg1LFxuICAgICAgbGVuc2luZ09wYWNpdHk6IDkwLFxuICAgICAgc2NhblhQZXJjZW50OiA1MCxcbiAgICB9O1xuICAgIHRoaXMuYWN0aXZlTGVhayA9IG51bGw7XG4gICAgdGhpcy5sZWFrUXVldWVJbmRleCA9IDA7XG4gICAgdGhpcy5uZXh0TGVha1RpbWVyID0gMTc7XG4gICAgdGhpcy5sZWFrc1Jlc29sdmVkID0gMDtcbiAgICB0aGlzLmxlYWtzTWlzc2VkID0gMDtcbiAgICB0aGlzLnBhc3NlZENhc2UgPSBudWxsO1xuICAgIHRoaXMuZmluYWxTY29yZSA9IDA7XG4gICAgdGhpcy5hY3RpdmVHbG9zc2FyeUtleSA9IG51bGw7XG5cbiAgICBpZiAob3BlblR1dG9yaWFsIHx8ICF0aGlzLnR1dG9yaWFsU2Vlbikge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gICAgICB0aGlzLmFjdGl2ZUludHJvRXhoaWJpdCA9IG51bGw7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSBudWxsO1xuICAgICAgdGhpcy5vcGVuRXhoaWJpdCgncm90YXRpb24nLCBmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkV4aGliaXQoaWQ6IEV4aGliaXRJZCwgcGxheVNvdW5kID0gdHJ1ZSk6IHZvaWQge1xuICAgIGlmIChwbGF5U291bmQpIHRoaXMuYXVkaW8ucGxheSgndG9nZ2xlJyk7XG4gICAgdGhpcy5jdXJyZW50RXhoaWJpdCA9IGlkO1xuICAgIGlmICghdGhpcy5zZWVuRXhoaWJpdHMuaGFzKGlkKSkge1xuICAgICAgdGhpcy5zZWVuRXhoaWJpdHMuYWRkKGlkKTtcbiAgICAgIHRoaXMuYWN0aXZlSW50cm9FeGhpYml0ID0gaWQ7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHNldENhbmRpZGF0ZVJhdGluZyhjYW5kSWQ6IENhbmRpZGF0ZUlkLCByYXRpbmc6IFNjb3JlUmF0aW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubG9ja2VkRXhoaWJpdHMuaGFzKHRoaXMuY3VycmVudEV4aGliaXQpKSByZXR1cm47XG4gICAgdGhpcy5yYXRpbmdzW3RoaXMuY3VycmVudEV4aGliaXRdW2NhbmRJZF0gPSByYXRpbmc7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycsIHsgcmF0ZTogMC45MiArIHJhdGluZyAqIDAuMDggfSk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9ja0N1cnJlbnRFeGhpYml0KCk6IHZvaWQge1xuICAgIGNvbnN0IGV4ID0gRVhISUJJVFMuZmluZCgoZSkgPT4gZS5pZCA9PT0gdGhpcy5jdXJyZW50RXhoaWJpdCk7XG4gICAgaWYgKCFleCB8fCB0aGlzLmxvY2tlZEV4aGliaXRzLmhhcyhleC5pZCkpIHJldHVybjtcblxuICAgIGNvbnN0IGN1cnJlbnRSYXRpbmdzID0gdGhpcy5yYXRpbmdzW2V4LmlkXTtcbiAgICBjb25zdCBhbGxSYXRlZCA9IENBTkRJREFURVMuZXZlcnkoKGMpID0+IGN1cnJlbnRSYXRpbmdzW2MuaWRdID4gMCk7XG4gICAgaWYgKCFhbGxSYXRlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdwZW5hbHR5Jyk7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnUmF0ZSBhbGwgNCBjYW5kaWRhdGVzIGJlZm9yZSBsb2NraW5nIHRoaXMgZXhoaWJpdCEnLCAnYmFkJywgMi44KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTY29yZSBhY2N1cmFjeSBmb3IgdGhpcyBleGhpYml0ICh1cCB0byArMTQgY3JlZGliaWxpdHkgcGVyIGV4aGliaXQpXG4gICAgbGV0IGV4YWN0TWF0Y2hlcyA9IDA7XG4gICAgbGV0IGNsb3NlTWF0Y2hlcyA9IDA7XG4gICAgZm9yIChjb25zdCBjIG9mIENBTkRJREFURVMpIHtcbiAgICAgIGNvbnN0IGRpZmYgPSBNYXRoLmFicyhjdXJyZW50UmF0aW5nc1tjLmlkXSAtIGV4LnRydXRoUmF0aW5nc1tjLmlkXSk7XG4gICAgICBpZiAoZGlmZiA9PT0gMCkgZXhhY3RNYXRjaGVzKys7XG4gICAgICBlbHNlIGlmIChkaWZmID09PSAxKSBjbG9zZU1hdGNoZXMrKztcbiAgICB9XG4gICAgY29uc3QgZGVsdGEgPSBleGFjdE1hdGNoZXMgKiA0ICsgY2xvc2VNYXRjaGVzICogMSAtICg0IC0gZXhhY3RNYXRjaGVzIC0gY2xvc2VNYXRjaGVzKSAqIDM7XG4gICAgdGhpcy5jcmVkaWJpbGl0eSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdGhpcy5jcmVkaWJpbGl0eSArIGRlbHRhKSk7XG4gICAgdGhpcy5sb2NrZWRFeGhpYml0cy5hZGQoZXguaWQpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnc2NvcmVfdXAnKTtcblxuICAgIGNvbnN0IHNpZ24gPSBkZWx0YSA+PSAwID8gYCske2RlbHRhfWAgOiBgJHtkZWx0YX1gO1xuICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgYCR7ZXguY29kZX0gTG9ja2VkISAke2V4YWN0TWF0Y2hlc30vNCBleGFjdCBldmlkZW5jZSBtYXRjaGVzICgke3NpZ259IENyZWRpYmlsaXR5KS5gLFxuICAgICAgZGVsdGEgPj0gNiA/ICdnb29kJyA6ICdpbmZvJyxcbiAgICAgIDMuOFxuICAgICk7XG5cbiAgICAvLyBBZHZhbmNlIHRvIG5leHQgdW5sb2NrZWQgZXhoaWJpdCBhdXRvbWF0aWNhbGx5IGlmIGFueSByZW1haW5cbiAgICBjb25zdCBuZXh0RXggPSBFWEhJQklUUy5maW5kKChlKSA9PiAhdGhpcy5sb2NrZWRFeGhpYml0cy5oYXMoZS5pZCkpO1xuICAgIGlmIChuZXh0RXgpIHtcbiAgICAgIHRoaXMuY3VycmVudEV4aGliaXQgPSBuZXh0RXguaWQ7XG4gICAgICBpZiAoIXRoaXMuc2VlbkV4aGliaXRzLmhhcyhuZXh0RXguaWQpKSB7XG4gICAgICAgIHRoaXMuc2VlbkV4aGliaXRzLmFkZChuZXh0RXguaWQpO1xuICAgICAgICB0aGlzLmFjdGl2ZUludHJvRXhoaWJpdCA9IG5leHRFeC5pZDtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgZGVsaXZlclZlcmRpY3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubG9ja2VkRXhoaWJpdHMuc2l6ZSA8IEVYSElCSVRTLmxlbmd0aCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlTGVhayA9IG51bGw7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdnYXZlbCcpO1xuXG4gICAgLy8gQ29tcHV0ZSBmaW5hbCBzY29yZSAoMC4uMTAwKSBjb21iaW5pbmcgZXhoaWJpdCBhY2N1cmFjeSArIGNyZWRpYmlsaXR5XG4gICAgbGV0IHRvdGFsRGlmZiA9IDA7XG4gICAgY29uc3QgbWF4RGlmZiA9IEVYSElCSVRTLmxlbmd0aCAqIENBTkRJREFURVMubGVuZ3RoICogMjtcbiAgICBmb3IgKGNvbnN0IGV4IG9mIEVYSElCSVRTKSB7XG4gICAgICBmb3IgKGNvbnN0IGMgb2YgQ0FORElEQVRFUykge1xuICAgICAgICB0b3RhbERpZmYgKz0gTWF0aC5hYnModGhpcy5yYXRpbmdzW2V4LmlkXVtjLmlkXSAtIGV4LnRydXRoUmF0aW5nc1tjLmlkXSk7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IGFjY3VyYWN5UGN0ID0gTWF0aC5yb3VuZCgoKG1heERpZmYgLSB0b3RhbERpZmYpIC8gbWF4RGlmZikgKiAxMDApO1xuICAgIC8vIEJsZW5kIDY1JSBldmlkZW5jZSBhY2N1cmFjeSArIDM1JSB0cmlidW5hbCBjcmVkaWJpbGl0eSAoZnJvbSBoYW5kbGluZyBkYXRhIGxlYWtzKVxuICAgIHRoaXMuZmluYWxTY29yZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZChhY2N1cmFjeVBjdCAqIDAuNjUgKyB0aGlzLmNyZWRpYmlsaXR5ICogMC4zNSkpKTtcbiAgICB0aGlzLnBhc3NlZENhc2UgPSB0aGlzLmZpbmFsU2NvcmUgPj0gVEFSR0VUX1RIUkVTSE9MRDtcblxuICAgIGlmICh0aGlzLmZpbmFsU2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLmZpbmFsU2NvcmU7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBhc3NlZENhc2UpIHtcbiAgICAgIHRoaXMuYmFja2Ryb3Auc3Bhd25CdXJzdCgnIzM0ZDM5OScpO1xuICAgIH1cblxuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdBY3RpdmVDYW52YXMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAodGhpcy5jdXJyZW50RXhoaWJpdCA9PT0gJ3JvdGF0aW9uJykge1xuICAgICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JvdGF0aW9uLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgICAgIGlmIChjYW52YXMpIGRyYXdSb3RhdGlvbkN1cnZlKGNhbnZhcywgdGhpcy5jb250cm9scyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmN1cnJlbnRFeGhpYml0ID09PSAnY21iJykge1xuICAgICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NtYi1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gICAgICBpZiAoY2FudmFzKSBkcmF3Q21iU3BlY3RydW0oY2FudmFzLCB0aGlzLmNvbnRyb2xzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICB0aGlzLmxlYWtEb21UaW1lckVsID0gbnVsbDtcbiAgICB0aGlzLmxlYWtEb21GaWxsRWwgPSBudWxsO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnJlbmRlclRpdGxlU2NyZWVuKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLnJlbmRlclZlcmRpY3RTY3JlZW4oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlclBsYXlpbmdTY3JlZW4oKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5yZWRyYXdBY3RpdmVDYW52YXMoKSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlU2NyZWVuKCk6IHZvaWQge1xuICAgIGNvbnN0IGJlc3RCYWRnZSA9XG4gICAgICB0aGlzLmJlc3RTY29yZSA+IDAgPyBgPGRpdiBjbGFzcz1cInN0YXQtcGlsbCBnb29kXCI+QmVzdCBUcmlidW5hbCBTY29yZTogJHt0aGlzLmJlc3RTY29yZX0lPC9kaXY+YCA6ICcnO1xuXG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1zY3JlZW5cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWJhZGdlXCI+QXN0cm9waHlzaWNzIENvdXJ0cm9vbSBTaW11bGF0aW9uPC9kaXY+XG4gICAgICAgIDxoMSBjbGFzcz1cInRpdGxlLWhlYWRpbmdcIj5EQVJLIE1BVFRFUiBUUklCVU5BTDwvaDE+XG4gICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3ViXCI+XG4gICAgICAgICAgUHJlc2lkZSBhcyBBc3Ryb3BoeXNpY3MgSnVkZ2UhIENyb3NzLWV4YW1pbmUgZ2FsYXh5IHJvdGF0aW9uIGN1cnZlcywgZWFybHktdW5pdmVyc2UgQ01CIHBlYWtzLFxuICAgICAgICAgIGFuZCB0aGUgY29sbGlkaW5nIDxzdHJvbmc+QnVsbGV0IENsdXN0ZXI8L3N0cm9uZz4gdG8gZGVjaWRlIHdoaWNoIHRoZW9yeSBiZXN0IGV4cGxhaW5zIG1pc3NpbmcgZ2FsYWN0aWMgZ3Jhdml0eS5cbiAgICAgICAgPC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtY2FuZGlkYXRlc1wiPlxuICAgICAgICAgICR7Q0FORElEQVRFUy5tYXAoXG4gICAgICAgICAgICAoYykgPT4gYFxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWNhbmQtY2FyZFwiPlxuICAgICAgICAgICAgICA8aW1nIHNyYz1cIiR7Yy5zcHJpdGVQYXRofVwiIGFsdD1cIiR7Yy5uYW1lfVwiIC8+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYW5kLW5hbWVcIj4ke2MubmFtZX08L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWNhbmQtdGFnXCI+JHtjLnRhZ2xpbmV9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICBgXG4gICAgICAgICAgKS5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgICR7YmVzdEJhZGdlfVxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tc3RhcnQtZ2FtZVwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCI+U3RhcnQgVHJpYnVuYWw8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXN0YXJ0LXR1dG9yaWFsXCIgY2xhc3M9XCJidG5cIj5JbnRlcmFjdGl2ZSBUdXRvcmlhbDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0TmV3VHJpYWwoZmFsc2UpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtdHV0b3JpYWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0TmV3VHJpYWwodHJ1ZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBsYXlpbmdTY3JlZW4oKTogdm9pZCB7XG4gICAgY29uc3QgZXggPSBFWEhJQklUUy5maW5kKChlKSA9PiBlLmlkID09PSB0aGlzLmN1cnJlbnRFeGhpYml0KSA/PyBFWEhJQklUU1swXTtcbiAgICBjb25zdCBleFJhdGluZ3MgPSB0aGlzLnJhdGluZ3NbZXguaWRdO1xuICAgIGNvbnN0IGlzTG9ja2VkID0gdGhpcy5sb2NrZWRFeGhpYml0cy5oYXMoZXguaWQpO1xuICAgIGNvbnN0IGFsbEN1cnJlbnRSYXRlZCA9IENBTkRJREFURVMuZXZlcnkoKGMpID0+IGV4UmF0aW5nc1tjLmlkXSA+IDApO1xuICAgIGNvbnN0IGFsbEV4aGliaXRzTG9ja2VkID0gdGhpcy5sb2NrZWRFeGhpYml0cy5zaXplID09PSBFWEhJQklUUy5sZW5ndGg7XG4gICAgY29uc3QgY3JlZENsYXNzID0gdGhpcy5jcmVkaWJpbGl0eSA+PSBUQVJHRVRfVEhSRVNIT0xEID8gJ2dvb2QnIDogdGhpcy5jcmVkaWJpbGl0eSA8IDQ1ID8gJ3dhcm4nIDogJyc7XG5cbiAgICBjb25zdCBnbG9zc2FyeU9wZW4gPSB0aGlzLmFjdGl2ZUdsb3NzYXJ5S2V5ICE9PSBudWxsO1xuXG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtc2hlbGxcIiBzdHlsZT1cIiR7Z2xvc3NhcnlPcGVuID8gJ2Rpc3BsYXk6bm9uZTsnIDogJyd9XCI+XG4gICAgICAgIDxoZWFkZXIgY2xhc3M9XCJ0b3AtYmFyXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRvcC1icmFuZFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0b3AtdGl0bGVcIj5EQVJLIE1BVFRFUiBUUklCVU5BTDwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8bmF2IGNsYXNzPVwiZXhoaWJpdC10YWJzXCIgYXJpYS1sYWJlbD1cIkV2aWRlbmNlIEV4aGliaXRzXCI+XG4gICAgICAgICAgICAke0VYSElCSVRTLm1hcCgoaXRlbSkgPT4ge1xuICAgICAgICAgICAgICBjb25zdCBkb25lID0gdGhpcy5sb2NrZWRFeGhpYml0cy5oYXMoaXRlbS5pZCk7XG4gICAgICAgICAgICAgIGNvbnN0IGFjdGl2ZSA9IGl0ZW0uaWQgPT09IHRoaXMuY3VycmVudEV4aGliaXQ7XG4gICAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImV4aGliaXQtdGFiICR7YWN0aXZlID8gJ2FjdGl2ZScgOiAnJ30gJHtkb25lID8gJ2RvbmUnIDogJyd9XCIgZGF0YS1leGhpYml0PVwiJHtpdGVtLmlkfVwiPlxuICAgICAgICAgICAgICAgICAgJHtkb25lID8gJ1x1MjcxMyAnIDogJyd9JHtpdGVtLmNvZGV9XG4gICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIGA7XG4gICAgICAgICAgICB9KS5qb2luKCcnKX1cbiAgICAgICAgICA8L25hdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9wLXN0YXRzXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQtcGlsbCAke2NyZWRDbGFzc31cIj5DcmVkaWJpbGl0eTogJHt0aGlzLmNyZWRpYmlsaXR5fSAvICR7VEFSR0VUX1RIUkVTSE9MRH0rPC9zcGFuPlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1oZWxwXCIgY2xhc3M9XCJidG4gYnRuLXNtXCIgdGl0bGU9XCJUdXRvcmlhbFwiPj8gR3VpZGU8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tbXV0ZVwiIGNsYXNzPVwiYnRuIGJ0bi1zbVwiIHRpdGxlPVwiVG9nZ2xlIEF1ZGlvXCI+JHt0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdBdWRpbzogT2ZmJyA6ICdBdWRpbzogT24nfTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2hlYWRlcj5cblxuICAgICAgICAke3RoaXMucmVuZGVyV2l6YXJkQmFubmVyTWFya3VwKCl9XG5cbiAgICAgICAgPG1haW4gY2xhc3M9XCJkZXNrLWdyaWRcIj5cbiAgICAgICAgICA8c2VjdGlvbiBjbGFzcz1cImRlc2stcGFuZWxcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLXRpdGxlLXdyYXBcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBhbmVsLWtpY2tlclwiPiR7ZXguY29kZX0gXHUwMEI3ICR7ZXguaW5zdHJ1bWVudH08L3NwYW4+XG4gICAgICAgICAgICAgICAgPGgyIGNsYXNzPVwicGFuZWwtdGl0bGVcIj4ke2V4LnRpdGxlfTwvaDI+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWV4aGliaXQtaW5mb1wiIGNsYXNzPVwiYnRuIGJ0bi1zbVwiPkV4cGxhaW4gRXhoaWJpdDwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtYm9keVwiPlxuICAgICAgICAgICAgICAke3RoaXMucmVuZGVyRXhoaWJpdEJvZHkoZXguaWQpfVxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3Nhcnktc3RyaXBcIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiM5NGEzYjg7Zm9udC13ZWlnaHQ6NzAwO1wiPlRhcCB0byBkZWZpbmU6PC9zcGFuPlxuICAgICAgICAgICAgICAgICR7ZXguZ2xvc3NhcnlLZXlzXG4gICAgICAgICAgICAgICAgICAubWFwKChrKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGcgPSBHTE9TU0FSWVtrXTtcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGcgPyBgPGJ1dHRvbiBjbGFzcz1cImdsb3NzYXJ5LWNoaXBcIiBkYXRhLWdsb3NzYXJ5PVwiJHtrfVwiPiR7Zy50ZXJtfTwvYnV0dG9uPmAgOiAnJztcbiAgICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9zZWN0aW9uPlxuXG4gICAgICAgICAgPHNlY3Rpb24gY2xhc3M9XCJkZXNrLXBhbmVsXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtaGVhZGVyXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC10aXRsZS13cmFwXCI+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC1raWNrZXJcIj5KdWRnZSdzIEV2aWRlbmNlIERlc2s8L3NwYW4+XG4gICAgICAgICAgICAgICAgPGgyIGNsYXNzPVwicGFuZWwtdGl0bGVcIj5TY29yZSB0aGUgNCBDYW5kaWRhdGVzPC9oMj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdC1waWxsXCI+JHt0aGlzLmxvY2tlZEV4aGliaXRzLnNpemV9LzMgRXhoaWJpdHMgTG9ja2VkPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtYm9keVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FuZC1saXN0XCI+XG4gICAgICAgICAgICAgICAgJHtDQU5ESURBVEVTLm1hcCgoY2FuZCkgPT4ge1xuICAgICAgICAgICAgICAgICAgY29uc3QgdmFsID0gZXhSYXRpbmdzW2NhbmQuaWRdO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbmQtcm93ICR7dmFsID4gMCA/ICdzY29yZWQnIDogJyd9XCI+XG4gICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbmQtdG9wXCI+XG4gICAgICAgICAgICAgICAgICAgICAgICA8aW1nIGNsYXNzPVwiY2FuZC1pY29uXCIgc3JjPVwiJHtjYW5kLnNwcml0ZVBhdGh9XCIgYWx0PVwiJHtjYW5kLm5hbWV9XCIgLz5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYW5kLW1ldGFcIj5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbmQtbmFtZVwiPiR7Y2FuZC5uYW1lfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FuZC1kZXNjXCI+JHtjYW5kLnRhZ2xpbmV9PC9kaXY+XG4gICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FuZC1jbHVlXCI+PHN0cm9uZz4ke2V4LmNvZGV9Ojwvc3Ryb25nPiAke2V4LmNhbmRpZGF0ZUNsdWVzW2NhbmQuaWRdfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyYXRpbmctZ3JvdXBcIj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJyYXRlLWJ0biAke3ZhbCA9PT0gMSA/ICdzZWxlY3RlZC0xJyA6ICcnfVwiIGRhdGEtY2FuZD1cIiR7Y2FuZC5pZH1cIiBkYXRhLXJhdGU9XCIxXCIgJHtpc0xvY2tlZCA/ICdkaXNhYmxlZCcgOiAnJ30+MSBcdTAwQjcgV2VhazwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInJhdGUtYnRuICR7dmFsID09PSAyID8gJ3NlbGVjdGVkLTInIDogJyd9XCIgZGF0YS1jYW5kPVwiJHtjYW5kLmlkfVwiIGRhdGEtcmF0ZT1cIjJcIiAke2lzTG9ja2VkID8gJ2Rpc2FibGVkJyA6ICcnfT4yIFx1MDBCNyBQYXJ0aWFsPC9idXR0b24+XG4gICAgICAgICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicmF0ZS1idG4gJHt2YWwgPT09IDMgPyAnc2VsZWN0ZWQtMycgOiAnJ31cIiBkYXRhLWNhbmQ9XCIke2NhbmQuaWR9XCIgZGF0YS1yYXRlPVwiM1wiICR7aXNMb2NrZWQgPyAnZGlzYWJsZWQnIDogJyd9PjMgXHUwMEI3IFN0cm9uZzwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIGA7XG4gICAgICAgICAgICAgICAgfSkuam9pbignJyl9XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVzay1mb290ZXJcIj5cbiAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICBhbGxFeGhpYml0c0xvY2tlZFxuICAgICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBpZD1cImJ0bi1kZWxpdmVyLXZlcmRpY3RcIiBjbGFzcz1cImJ0biBidG4tZ29sZFwiIHN0eWxlPVwid2lkdGg6MTAwJTtcIj5EZWxpdmVyIEZpbmFsIFZlcmRpY3Q8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgICA6IGlzTG9ja2VkXG4gICAgICAgICAgICAgICAgICA/IGA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O2NvbG9yOiMzNGQzOTk7Zm9udC13ZWlnaHQ6NzAwO1wiPlx1MjcxMyAke2V4LmNvZGV9IExvY2tlZCEgU3dpdGNoIHRhYnMgdG8gZmluaXNoIHJlbWFpbmluZyBleGhpYml0cy48L3NwYW4+YFxuICAgICAgICAgICAgICAgICAgOiBgPGJ1dHRvbiBpZD1cImJ0bi1sb2NrLWV4aGliaXRcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIHN0eWxlPVwid2lkdGg6MTAwJTtcIiAke2FsbEN1cnJlbnRSYXRlZCA/ICcnIDogJ2Rpc2FibGVkJ30+XG4gICAgICAgICAgICAgICAgICAgICAgJHthbGxDdXJyZW50UmF0ZWQgPyBgQ29uZmlybSAmIExvY2sgJHtleC5jb2RlfSBTY29yZXNgIDogJ1JhdGUgYWxsIDQgY2FuZGlkYXRlcyB0byBsb2NrIGV4aGliaXQnfVxuICAgICAgICAgICAgICAgICAgICA8L2J1dHRvbj5gXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvc2VjdGlvbj5cbiAgICAgICAgPC9tYWluPlxuICAgICAgPC9kaXY+XG4gICAgICAke2dsb3NzYXJ5T3BlbiA/ICcnIDogdGhpcy5yZW5kZXJBY3RpdmVMZWFrTWFya3VwKCl9XG4gICAgICAke3RoaXMucmVuZGVyTW9kYWxNYXJrdXAoKX1cbiAgICBgO1xuXG4gICAgdGhpcy5iaW5kUGxheWluZ0V2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJXaXphcmRCYW5uZXJNYXJrdXAoKTogc3RyaW5nIHtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJbmRleCAhPT0gbnVsbCkge1xuICAgICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgICAgY29uc3QgaXNMYXN0ID0gdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMTtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxzZWN0aW9uIGNsYXNzPVwid2l6YXJkLWJhbm5lclwiIGFyaWEtbGFiZWw9XCJJbnRlcmFjdGl2ZSBUdXRvcmlhbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXphcmQtY29weVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ3aXphcmQta2lja2VyXCI+SW50ZXJhY3RpdmUgVHV0b3JpYWwgXHUwMEI3IFN0ZXAgJHtzdGVwLnN0ZXBOdW1iZXJ9IG9mICR7VFVUT1JJQUxfU1RFUFMubGVuZ3RofTwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXphcmQtdGl0bGVcIj4ke3N0ZXAudGl0bGV9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwid2l6YXJkLWJvZHlcIj4ke3N0ZXAuYm9keX0gPHN0cm9uZz4ke3N0ZXAudGlwfTwvc3Ryb25nPjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXphcmQtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi10dXQtc2tpcFwiIGNsYXNzPVwiYnRuIGJ0bi1zbVwiPlNraXA8L2J1dHRvbj5cbiAgICAgICAgICAgICR7dGhpcy50dXRvcmlhbFN0ZXBJbmRleCA+IDAgPyBgPGJ1dHRvbiBpZD1cImJ0bi10dXQtcHJldlwiIGNsYXNzPVwiYnRuIGJ0bi1zbVwiPkJhY2s8L2J1dHRvbj5gIDogJyd9XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXR1dC1uZXh0XCIgY2xhc3M9XCJidG4gYnRuLWdvbGQgYnRuLXNtXCI+JHtpc0xhc3QgPyAnU3RhcnQgVHJpYWwnIDogJ05leHQnfTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L3NlY3Rpb24+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFjdGl2ZUludHJvRXhoaWJpdCAhPT0gbnVsbCkge1xuICAgICAgY29uc3QgZXggPSBFWEhJQklUUy5maW5kKChlKSA9PiBlLmlkID09PSB0aGlzLmFjdGl2ZUludHJvRXhoaWJpdCk7XG4gICAgICBpZiAoIWV4KSByZXR1cm4gJyc7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8c2VjdGlvbiBjbGFzcz1cIndpemFyZC1iYW5uZXJcIiBhcmlhLWxhYmVsPVwiRXhoaWJpdCBFeHBsYW5hdGlvblwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXphcmQtY29weVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ3aXphcmQta2lja2VyXCI+JHtleC5jb2RlfSBBdXRvLUJyaWVmaW5nIFx1MDBCNyAke2V4Lmluc3RydW1lbnR9PC9zcGFuPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIndpemFyZC10aXRsZVwiPiR7ZXguaW50cm9UaXRsZX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3aXphcmQtYm9keVwiPiR7ZXguaW50cm9Cb2R5fSA8c3Ryb25nPlRpcDo8L3N0cm9uZz4gJHtleC5pbnRyb0tleUNsdWV9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIndpemFyZC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWNsb3NlLWludHJvXCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnkgYnRuLXNtXCI+R290IEl0PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvc2VjdGlvbj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgcmV0dXJuICcnO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJFeGhpYml0Qm9keShpZDogRXhoaWJpdElkKTogc3RyaW5nIHtcbiAgICBpZiAoaWQgPT09ICdyb3RhdGlvbicpIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLmNvbnRyb2xzLnJhZGl1c0twYztcbiAgICAgIGNvbnN0IG9ic1YgPSBNYXRoLnJvdW5kKG9ic2VydmVkVmVsb2NpdHkocikpO1xuICAgICAgY29uc3QgbmV3dFYgPSBNYXRoLnJvdW5kKG5ld3RvbmlhblZpc2libGVWZWxvY2l0eShyKSk7XG4gICAgICBjb25zdCBnYXAgPSBNYXRoLm1heCgwLCBvYnNWIC0gbmV3dFYpO1xuICAgICAgY29uc3Qgc2VsZWN0ZWROb3RlID1cbiAgICAgICAgdGhpcy5jb250cm9scy5zZWxlY3RlZEN1cnZlID09PSAnYWxsJ1xuICAgICAgICAgID8gJ0NvbXBhcmluZyBXSU1QcywgUEJIcywgYW5kIE1PTkQgY3VydmVzIGFnYWluc3QgcmVhbCB0ZWxlc2NvcGUgZGF0YS4nXG4gICAgICAgICAgOiBgJHtDQU5ESURBVEVTLmZpbmQoKGMpID0+IGMuaWQgPT09IHRoaXMuY29udHJvbHMuc2VsZWN0ZWRDdXJ2ZSk/Lm5hbWV9OiBwcmVkaWN0cyAke01hdGgucm91bmQoXG4gICAgICAgICAgICAgIGNhbmRpZGF0ZVJvdGF0aW9uVmVsb2NpdHkociwgdGhpcy5jb250cm9scy5zZWxlY3RlZEN1cnZlKVxuICAgICAgICAgICAgKX0ga20vcyBhdCAke3J9IGtwYy5gO1xuXG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZXhoaWJpdC1zdGFnZVwiPlxuICAgICAgICAgIDxjYW52YXMgaWQ9XCJyb3RhdGlvbi1jYW52YXNcIiBjbGFzcz1cImV4aGliaXQtY2FudmFzXCI+PC9jYW52YXM+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbHMtYm94XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtcm93XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnRyb2wtbGFiZWxcIj5HYWxhY3RpYyBSYWRpdXMgU2Nhbm5lcjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29udHJvbC12YWx1ZVwiPiR7cn0ga3BjIFx1MDBCNyBPYnNlcnZlZCAke29ic1Z9IGttL3MgdnMgVmlzaWJsZSAke25ld3RWfSBrbS9zPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxpbnB1dCBpZD1cInNsaWRlci1yYWRpdXNcIiB0eXBlPVwicmFuZ2VcIiBtaW49XCIyXCIgbWF4PVwiMjlcIiBzdGVwPVwiMVwiIHZhbHVlPVwiJHtyfVwiIC8+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtcm93XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnRyb2wtbGFiZWxcIj5PdmVybGF5IE1vZGVsIEN1cnZlOjwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaWxsLWdyb3VwXCI+XG4gICAgICAgICAgICAgICR7KFsnYWxsJywgJ3dpbXBzJywgJ2F4aW9ucycsICdwYmgnLCAnbW9uZCddIGFzIGNvbnN0KVxuICAgICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgICAoa2V5KSA9PiBgXG4gICAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicGlsbC1idG4gJHt0aGlzLmNvbnRyb2xzLnNlbGVjdGVkQ3VydmUgPT09IGtleSA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1jdXJ2ZT1cIiR7a2V5fVwiPlxuICAgICAgICAgICAgICAgICAgICAke2tleSA9PT0gJ2FsbCcgPyAnQWxsJyA6IENBTkRJREFURVMuZmluZCgoYykgPT4gYy5pZCA9PT0ga2V5KT8uc2hvcnROYW1lfVxuICAgICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgICAgYFxuICAgICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZWFkb3V0LWJveFwiPlxuICAgICAgICAgIDxzdHJvbmc+TWlzc2luZyBHcmF2aXR5IEdhcCBhdCAke3J9IGtwYzogKyR7Z2FwfSBrbS9zLjwvc3Ryb25nPiAke3NlbGVjdGVkTm90ZX1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGlmIChpZCA9PT0gJ2NtYicpIHtcbiAgICAgIGNvbnN0IHBlYWsgPSB0aGlzLmNvbnRyb2xzLm11bHRpcG9sZVBlYWs7XG4gICAgICBjb25zdCBwZWFrTm90ZXM6IFJlY29yZDwxIHwgMiB8IDMsIHN0cmluZz4gPSB7XG4gICAgICAgIDE6ICdQZWFrIDEgbWVhc3VyZXMgdGhlIG92ZXJhbGwgc2hhcGUgKGZsYXRuZXNzKSBvZiBzcGFjZVx1MjAxNGJvdGggbW9kZWxzIGNhbiByb3VnaGx5IG1hdGNoIFBlYWsgMS4nLFxuICAgICAgICAyOiAnUGVhayAyIG1lYXN1cmVzIGhvdyBtdWNoIG9yZGluYXJ5IGF0b21pYyAoYmFyeW9uaWMpIG1hdHRlciBib3VuY2VkIGJhY2sgZnJvbSBsaWdodCBwcmVzc3VyZS4nLFxuICAgICAgICAzOiAnUGVhayAzIGlzIHRoZSBjbGluY2hlciEgT25seSByZWFsIG5vbi1nbG93aW5nIGRhcmsgbWF0dGVyIChXSU1QcyAvIEF4aW9ucykga2VlcHMgUGVhayAzIHRhbGwuIE1PTkQgY29sbGFwc2VzIGhlcmUhJyxcbiAgICAgIH07XG5cbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJleGhpYml0LXN0YWdlXCI+XG4gICAgICAgICAgPGNhbnZhcyBpZD1cImNtYi1jYW52YXNcIiBjbGFzcz1cImV4aGliaXQtY2FudmFzXCI+PC9jYW52YXM+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbHMtYm94XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtcm93XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnRyb2wtbGFiZWxcIj5JbnNwZWN0IEFjb3VzdGljIFBlYWs6PC9zcGFuPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGwtZ3JvdXBcIj5cbiAgICAgICAgICAgICAgJHsoWzEsIDIsIDNdIGFzIGNvbnN0KVxuICAgICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgICAocCkgPT4gYFxuICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInBpbGwtYnRuICR7cGVhayA9PT0gcCA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1wZWFrPVwiJHtwfVwiPlBlYWsgJHtwfTwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIGBcbiAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtcm93XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnRyb2wtbGFiZWxcIj5Db21wYXJlIFRoZW9yZXRpY2FsIEZpdDo8L3NwYW4+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbC1ncm91cFwiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwicGlsbC1idG4gJHt0aGlzLmNvbnRyb2xzLmNtYkNvbXBhcmUgPT09ICdjZG0nID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLWNtYi1maXQ9XCJjZG1cIj5Db2xkIERhcmsgTWF0dGVyIChXSU1Qcy9BeGlvbnMpPC9idXR0b24+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJwaWxsLWJ0biBwaW5rICR7dGhpcy5jb250cm9scy5jbWJDb21wYXJlID09PSAnbW9uZCcgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtY21iLWZpdD1cIm1vbmRcIj5NT05EIChObyBEYXJrIE1hdHRlcik8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlYWRvdXQtYm94XCI+XG4gICAgICAgICAgPHN0cm9uZz5QZWFrICR7cGVha30gSW5zcGVjdG9yOjwvc3Ryb25nPiAke3BlYWtOb3Rlc1twZWFrXX1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIC8vIEV4aGliaXQgQzogQnVsbGV0IENsdXN0ZXIgaW50ZXJhY3RpdmUgUGluayBYLVJheSB2cyBCbHVlIExlbnNpbmcgbWFwXG4gICAgY29uc3Qgc2NhbiA9IGdldEJ1bGxldFNjYW5SZWFkb3V0KHRoaXMuY29udHJvbHMuc2NhblhQZXJjZW50KTtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cImV4aGliaXQtc3RhZ2VcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJ1bGxldC13cmFwXCI+XG4gICAgICAgICAgPGltZ1xuICAgICAgICAgICAgY2xhc3M9XCJidWxsZXQtaW1nIHhyYXlcIlxuICAgICAgICAgICAgc3JjPVwiYXNzZXRzL2V4aGliaXRzL2J1bGxldF9jbHVzdGVyX3hyYXkucG5nXCJcbiAgICAgICAgICAgIGFsdD1cIkJ1bGxldCBDbHVzdGVyIFBpbmsgWC1SYXkgR2FzXCJcbiAgICAgICAgICAgIHN0eWxlPVwib3BhY2l0eTogJHt0aGlzLmNvbnRyb2xzLnhyYXlPcGFjaXR5IC8gMTAwfTtcIlxuICAgICAgICAgIC8+XG4gICAgICAgICAgPGltZ1xuICAgICAgICAgICAgY2xhc3M9XCJidWxsZXQtaW1nIGxlbnNpbmdcIlxuICAgICAgICAgICAgc3JjPVwiYXNzZXRzL2V4aGliaXRzL2J1bGxldF9jbHVzdGVyX2xlbnNpbmcucG5nXCJcbiAgICAgICAgICAgIGFsdD1cIkJ1bGxldCBDbHVzdGVyIEJsdWUgR3Jhdml0YXRpb25hbCBMZW5zaW5nXCJcbiAgICAgICAgICAgIHN0eWxlPVwib3BhY2l0eTogJHt0aGlzLmNvbnRyb2xzLmxlbnNpbmdPcGFjaXR5IC8gMTAwfTtcIlxuICAgICAgICAgIC8+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJ1bGxldC1zY2FubGluZVwiIHN0eWxlPVwibGVmdDogJHt0aGlzLmNvbnRyb2xzLnNjYW5YUGVyY2VudH0lO1wiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJidWxsZXQtb3ZlcmxheS1iYWRnZXNcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGF5ZXItdGFnIHBpbmtcIj5QSU5LOiBIb3QgTm9ybWFsIEdhcyAoJHt0aGlzLmNvbnRyb2xzLnhyYXlPcGFjaXR5fSUpPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsYXllci10YWcgYmx1ZVwiPkJMVUU6IEdyYXZpdHkgTGVuc2luZyAoJHt0aGlzLmNvbnRyb2xzLmxlbnNpbmdPcGFjaXR5fSUpPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2xzLWJveFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC1yb3dcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnRyb2wtbGFiZWxcIj5TcGVjdHJ1bSBPdmVybGF5IExheWVyczo8L3NwYW4+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGwtZ3JvdXBcIj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4teHJheS10b2dnbGVcIiBjbGFzcz1cInBpbGwtYnRuIHBpbmsgJHt0aGlzLmNvbnRyb2xzLnhyYXlPcGFjaXR5ID4gMCA/ICdhY3RpdmUnIDogJyd9XCI+XG4gICAgICAgICAgICAgICR7dGhpcy5jb250cm9scy54cmF5T3BhY2l0eSA+IDAgPyAnSGlkZSBQaW5rJyA6ICdTaG93IFBpbmsnfVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWxlbnMtdG9nZ2xlXCIgY2xhc3M9XCJwaWxsLWJ0biBibHVlICR7dGhpcy5jb250cm9scy5sZW5zaW5nT3BhY2l0eSA+IDAgPyAnYWN0aXZlJyA6ICcnfVwiPlxuICAgICAgICAgICAgICAke3RoaXMuY29udHJvbHMubGVuc2luZ09wYWNpdHkgPiAwID8gJ0hpZGUgQmx1ZScgOiAnU2hvdyBCbHVlJ31cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtcm93XCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjb250cm9sLWxhYmVsXCI+Q3Jvc3MtU2VjdGlvbiBNYXNzIFNjYW5uZXI8L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjb250cm9sLXZhbHVlXCI+UGluayBHYXMgJHtzY2FuLnBpbmtHYXNQY3R9JSBcdTAwQjcgQmx1ZSBHcmF2aXR5ICR7c2Nhbi5ibHVlR3Jhdml0eVBjdH0lPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGlucHV0IGlkPVwic2xpZGVyLWJ1bGxldC1zY2FuXCIgY2xhc3M9XCJnb2xkLXNsaWRlclwiIHR5cGU9XCJyYW5nZVwiIG1pbj1cIjEwXCIgbWF4PVwiOTBcIiBzdGVwPVwiMVwiIHZhbHVlPVwiJHt0aGlzLmNvbnRyb2xzLnNjYW5YUGVyY2VudH1cIiAvPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwicmVhZG91dC1ib3hcIj5cbiAgICAgICAgPHN0cm9uZz4ke3NjYW4uem9uZUxhYmVsfTo8L3N0cm9uZz4gJHtzY2FuLmluc2lnaHR9XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJBY3RpdmVMZWFrTWFya3VwKCk6IHN0cmluZyB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZUxlYWspIHJldHVybiAnJztcbiAgICBjb25zdCB7IGV2ZW50LCByZW1haW5pbmdTZWMgfSA9IHRoaXMuYWN0aXZlTGVhaztcbiAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCAocmVtYWluaW5nU2VjIC8gZXZlbnQuZHVyYXRpb25TZWMpICogMTAwKTtcbiAgICByZXR1cm4gYFxuICAgICAgPGFzaWRlIGNsYXNzPVwibGVhay1vdmVybGF5XCIgcm9sZT1cImFsZXJ0ZGlhbG9nXCIgYXJpYS1sYWJlbD1cIlN1ZGRlbiBEYXRhIExlYWsgQWxlcnRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImxlYWstdG9wXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJsZWFrLWJhZGdlXCI+XHUyNkEwIFN1ZGRlbiBEYXRhIExlYWsgXHUwMEI3ICR7ZXZlbnQuc291cmNlfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBpZD1cImxlYWstdGltZXItdGV4dFwiIGNsYXNzPVwibGVhay10aW1lclwiPiR7cmVtYWluaW5nU2VjLnRvRml4ZWQoMSl9czwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJsZWFrLWJhci10cmFja1wiPlxuICAgICAgICAgIDxkaXYgaWQ9XCJsZWFrLWJhci1maWxsXCIgY2xhc3M9XCJsZWFrLWJhci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke3BjdH0lO1wiPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImxlYWstdGl0bGVcIj4ke2V2ZW50LnRpdGxlfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibGVhay1ib2R5XCI+JHtldmVudC5jbGFpbX08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImxlYWstYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tbGVhay1kZWJ1bmtcIiBjbGFzcz1cImJ0biBidG4tcGlua1wiPkRlYnVuayAoQmFkIENsYWltKTwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tbGVhay1yZWNsYXNzaWZ5XCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIj5SZS1jbGFzc2lmeSAoU2Vuc29yIE5vaXNlKTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvYXNpZGU+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTW9kYWxNYXJrdXAoKTogc3RyaW5nIHtcbiAgICBpZiAodGhpcy5hY3RpdmVHbG9zc2FyeUtleSAhPT0gbnVsbCkge1xuICAgICAgY29uc3QgZyA9IEdMT1NTQVJZW3RoaXMuYWN0aXZlR2xvc3NhcnlLZXldO1xuICAgICAgaWYgKCFnKSByZXR1cm4gJyc7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5QbGFpbi1MYW5ndWFnZSBTY2llbmNlIEdsb3NzYXJ5PC9zcGFuPlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2cudGVybX08L2gyPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC10ZXh0XCI+JHtnLnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FsbG91dFwiPjxzdHJvbmc+RXZlcnlkYXkgQW5hbG9neTo8L3N0cm9uZz4gJHtnLmV2ZXJ5ZGF5QW5hbG9neX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCIgc3R5bGU9XCJqdXN0aWZ5LWNvbnRlbnQ6ZmxleC1lbmQ7XCI+XG4gICAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tY2xvc2UtZ2xvc3NhcnlcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiPkdvdCBJdDwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICByZXR1cm4gJyc7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclZlcmRpY3RTY3JlZW4oKTogdm9pZCB7XG4gICAgY29uc3QgdG90YWxzID0gQ0FORElEQVRFUy5tYXAoKGMpID0+IHtcbiAgICAgIGNvbnN0IHBsYXllclN1bSA9IEVYSElCSVRTLnJlZHVjZSgoYWNjLCBleCkgPT4gYWNjICsgdGhpcy5yYXRpbmdzW2V4LmlkXVtjLmlkXSwgMCk7XG4gICAgICBjb25zdCB0cnV0aFN1bSA9IEVYSElCSVRTLnJlZHVjZSgoYWNjLCBleCkgPT4gYWNjICsgZXgudHJ1dGhSYXRpbmdzW2MuaWRdLCAwKTtcbiAgICAgIHJldHVybiB7IGNhbmQ6IGMsIHBsYXllclN1bSwgdHJ1dGhTdW0gfTtcbiAgICB9KS5zb3J0KChhLCBiKSA9PiBiLnRydXRoU3VtIC0gYS50cnV0aFN1bSk7XG5cbiAgICBjb25zdCBwYXNzZWQgPSBCb29sZWFuKHRoaXMucGFzc2VkQ2FzZSk7XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiByZ2JhKDQsIDcsIDE4LCAwLjU4KTtcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIiBzdHlsZT1cIndpZHRoOiBtaW4oNzQwcHgsIDEwMCUpO1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibW9kYWwta2lja2VyXCI+RmluYWwgQXN0cm9waHlzaWNzIFRyaWJ1bmFsIFZlcmRpY3Q8L3NwYW4+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3Bhc3NlZCA/ICdDYXNlIFBhc3NlZCBcdTIwMTQgRXZpZGVuY2UgVXBoZWxkIScgOiAnQ2FzZSBOZWVkcyBSZXZpZXcgXHUyMDE0IEJlbG93IFRocmVzaG9sZCd9PC9oMj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2ZXJkaWN0LXNjb3JlLWJhbm5lclwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOiM5NGEzYjg7XCI+RmluYWwgVHJpYnVuYWwgU2NvcmUgKFRhcmdldDogJHtUQVJHRVRfVEhSRVNIT0xEfSUpPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2ZXJkaWN0LXNjb3JlLWJpZ1wiPiR7dGhpcy5maW5hbFNjb3JlfSU8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cInRleHQtYWxpZ246cmlnaHQ7XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCIke3Bhc3NlZCA/ICd2ZXJkaWN0LXN0YXR1cy1wYXNzJyA6ICd2ZXJkaWN0LXN0YXR1cy1mYWlsJ31cIj5cbiAgICAgICAgICAgICAgICAke3Bhc3NlZCA/ICdcdTI3MTMgVFJJQlVOQUwgQ0VSVElGSUVEJyA6ICdcdTI3MTUgUkVUUklBTCBSRUNPTU1FTkRFRCd9XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEzcHg7Y29sb3I6I2NiZDVlMTtcIj5cbiAgICAgICAgICAgICAgICBMZWFrcyBIYW5kbGVkOiAke3RoaXMubGVha3NSZXNvbHZlZH0gXHUwMEI3IE1pc3NlZDogJHt0aGlzLmxlYWtzTWlzc2VkfVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhbGxvdXRcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+V2h5IFBhcnRpY2xlIERhcmsgTWF0dGVyIFdvbjo8L3N0cm9uZz4gV2hpbGUgTU9ORCBtYXRjaGVzIHNpbmdsZSBnYWxheHkgcm90YXRpb24gY3VydmVzIG5pY2VseSxcbiAgICAgICAgICAgIGl0IHN0cnVnZ2xlcyB3aXRoIHRoZSA8c3Ryb25nPjNyZCBDTUIgQWNvdXN0aWMgUGVhazwvc3Ryb25nPiBhbmQgYnJlYWtzIGRvd24gaW4gdGhlIDxzdHJvbmc+QnVsbGV0IENsdXN0ZXI8L3N0cm9uZz4sXG4gICAgICAgICAgICB3aGVyZSBibHVlIGdyYXZpdGF0aW9uYWwgbGVuc2luZyBzYWlsZWQgY2xlYW5seSBwYXN0IHRoZSBwaW5rIGhvdCBub3JtYWwgZ2FzLiBSZWFsIGNvbGxpc2lvbmxlc3MgcGFydGljbGVzXG4gICAgICAgICAgICAobGlrZSA8c3Ryb25nPldJTVBzPC9zdHJvbmc+IGFuZCA8c3Ryb25nPlVsdHJhbGlnaHQgQXhpb25zPC9zdHJvbmc+KSBleHBsYWluIGFsbCB0aHJlZSBleGhpYml0cyB0b2dldGhlciFcbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2ZXJkaWN0LWdyaWRcIj5cbiAgICAgICAgICAgICR7dG90YWxzXG4gICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgKHQpID0+IGBcbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInZlcmRpY3QtY2FyZCAke3QudHJ1dGhTdW0gPj0gOSA/ICd3aW5uZXInIDogJyd9XCI+XG4gICAgICAgICAgICAgICAgPGltZyBzcmM9XCIke3QuY2FuZC5zcHJpdGVQYXRofVwiIGFsdD1cIiR7dC5jYW5kLm5hbWV9XCIgLz5cbiAgICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhbmQtbmFtZVwiPiR7dC5jYW5kLm5hbWV9PC9kaXY+XG4gICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEzcHg7Y29sb3I6I2NiZDVlMTtcIj5cbiAgICAgICAgICAgICAgICAgICAgWW91ciBTY29yZTogPHN0cm9uZz4ke3QucGxheWVyU3VtfS85PC9zdHJvbmc+IFx1MDBCNyBFdmlkZW5jZSBDb25zZW5zdXM6IDxzdHJvbmc+JHt0LnRydXRoU3VtfS85PC9zdHJvbmc+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjojOTRhM2I4O21hcmdpbi10b3A6MnB4O1wiPiR7dC5jYW5kLnJlYWxXb3JsZE5vdGV9PC9kaXY+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgYFxuICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWJhY2stdGl0bGVcIiBjbGFzcz1cImJ0blwiPk1haW4gVGl0bGU8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tcGxheS1hZ2FpblwiIGNsYXNzPVwiYnRuIGJ0bi1nb2xkXCI+UHJlc2lkZSBPdmVyIE5ldyBUcmlhbDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJhY2stdGl0bGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnROZXdUcmlhbChmYWxzZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRQbGF5aW5nRXZlbnRzKCk6IHZvaWQge1xuICAgIC8vIEV4aGliaXQgdGFic1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtZXhoaWJpdF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWQgPSBidG4uZGF0YXNldC5leGhpYml0IGFzIEV4aGliaXRJZDtcbiAgICAgICAgaWYgKGlkKSB0aGlzLm9wZW5FeGhpYml0KGlkKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIGNvbnRyb2xzXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oZWxwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWV4aGliaXQtaW5mbycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuYWN0aXZlSW50cm9FeGhpYml0ID0gdGhpcy5jdXJyZW50RXhoaWJpdDtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICAvLyBHbG9zc2FyeSBjaGlwc1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtZ2xvc3NhcnldJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5hY3RpdmVHbG9zc2FyeUtleSA9IGJ0bi5kYXRhc2V0Lmdsb3NzYXJ5ID8/IG51bGw7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIENhbmRpZGF0ZSByYXRpbmcgYnV0dG9uc1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtY2FuZF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgY2FuZCA9IGJ0bi5kYXRhc2V0LmNhbmQgYXMgQ2FuZGlkYXRlSWQ7XG4gICAgICAgIGNvbnN0IHJhdGUgPSBOdW1iZXIoYnRuLmRhdGFzZXQucmF0ZSkgYXMgU2NvcmVSYXRpbmc7XG4gICAgICAgIGlmIChjYW5kICYmIHJhdGUpIHRoaXMuc2V0Q2FuZGlkYXRlUmF0aW5nKGNhbmQsIHJhdGUpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBFeGhpYml0IEEgY29udHJvbHNcbiAgICBjb25zdCByYWRpdXNTbGlkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXJhZGl1cycpIGFzIEhUTUxJbnB1dEVsZW1lbnQgfCBudWxsO1xuICAgIHJhZGl1c1NsaWRlcj8uYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xzLnJhZGl1c0twYyA9IE51bWJlcihyYWRpdXNTbGlkZXIudmFsdWUpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzY2FuJywgeyB2b2x1bWU6IDAuMjIgfSk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtY3VydmVdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY29udHJvbHMuc2VsZWN0ZWRDdXJ2ZSA9IChidG4uZGF0YXNldC5jdXJ2ZSBhcyBDYW5kaWRhdGVJZCB8ICdhbGwnKSB8fCAnYWxsJztcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd0b2dnbGUnKTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gRXhoaWJpdCBCIGNvbnRyb2xzXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1wZWFrXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNvbnRyb2xzLm11bHRpcG9sZVBlYWsgPSBOdW1iZXIoYnRuLmRhdGFzZXQucGVhaykgYXMgMSB8IDIgfCAzO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NjYW4nLCB7IHZvbHVtZTogMC4zNSB9KTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtY21iLWZpdF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jb250cm9scy5jbWJDb21wYXJlID0gYnRuLmRhdGFzZXQuY21iRml0ID09PSAnY2RtJyA/ICdjZG0nIDogJ21vbmQnO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RvZ2dsZScpO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBFeGhpYml0IEMgY29udHJvbHNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXhyYXktdG9nZ2xlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9scy54cmF5T3BhY2l0eSA9IHRoaXMuY29udHJvbHMueHJheU9wYWNpdHkgPiAwID8gMCA6IDg4O1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd0b2dnbGUnKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sZW5zLXRvZ2dsZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29udHJvbHMubGVuc2luZ09wYWNpdHkgPSB0aGlzLmNvbnRyb2xzLmxlbnNpbmdPcGFjaXR5ID4gMCA/IDAgOiA5MjtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndG9nZ2xlJyk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuICAgIGNvbnN0IGJ1bGxldFNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItYnVsbGV0LXNjYW4nKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICBidWxsZXRTbGlkZXI/LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9scy5zY2FuWFBlcmNlbnQgPSBOdW1iZXIoYnVsbGV0U2xpZGVyLnZhbHVlKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc2NhbicsIHsgdm9sdW1lOiAwLjIyIH0pO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcblxuICAgIC8vIExvY2sgLyBWZXJkaWN0IGJ1dHRvbnNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxvY2stZXhoaWJpdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMubG9ja0N1cnJlbnRFeGhpYml0KCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1kZWxpdmVyLXZlcmRpY3QnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmRlbGl2ZXJWZXJkaWN0KCk7XG4gICAgfSk7XG5cbiAgICAvLyBEYXRhIExlYWsgY29udHJvbHNcbiAgICB0aGlzLmxlYWtEb21UaW1lckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlYWstdGltZXItdGV4dCcpO1xuICAgIHRoaXMubGVha0RvbUZpbGxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZWFrLWJhci1maWxsJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sZWFrLWRlYnVuaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlTGVha0FjdGlvbignZGVidW5rJyk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sZWFrLXJlY2xhc3NpZnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZUxlYWtBY3Rpb24oJ3JlY2xhc3NpZnknKTtcbiAgICB9KTtcblxuICAgIC8vIE1vZGFsIGNvbnRyb2xzXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtc2tpcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSBudWxsO1xuICAgICAgdGhpcy50dXRvcmlhbFNlZW4gPSB0cnVlO1xuICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgIGlmICghdGhpcy5zZWVuRXhoaWJpdHMuaGFzKHRoaXMuY3VycmVudEV4aGliaXQpKSB7XG4gICAgICAgIHRoaXMuc2VlbkV4aGliaXRzLmFkZCh0aGlzLmN1cnJlbnRFeGhpYml0KTtcbiAgICAgICAgdGhpcy5hY3RpdmVJbnRyb0V4aGliaXQgPSB0aGlzLmN1cnJlbnRFeGhpYml0O1xuICAgICAgfVxuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dC1wcmV2Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwSW5kZXggIT09IG51bGwgJiYgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA+IDApIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleC0tO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9PT0gbnVsbCkgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPCBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXgrKztcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSBudWxsO1xuICAgICAgICB0aGlzLnR1dG9yaWFsU2VlbiA9IHRydWU7XG4gICAgICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgICAgIGlmICghdGhpcy5zZWVuRXhoaWJpdHMuaGFzKHRoaXMuY3VycmVudEV4aGliaXQpKSB7XG4gICAgICAgICAgdGhpcy5zZWVuRXhoaWJpdHMuYWRkKHRoaXMuY3VycmVudEV4aGliaXQpO1xuICAgICAgICAgIHRoaXMuYWN0aXZlSW50cm9FeGhpYml0ID0gdGhpcy5jdXJyZW50RXhoaWJpdDtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtaW50cm8nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmFjdGl2ZUludHJvRXhoaWJpdCA9IG51bGw7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmFjdGl2ZUdsb3NzYXJ5S2V5ID0gbnVsbDtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG4gIH1cbn1cblxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBEYXJrTWF0dGVyVHJpYnVuYWxHYW1lKCk7XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xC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
