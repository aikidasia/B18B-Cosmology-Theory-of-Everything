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
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.55,
        muteStorageKey: "quantum_slit_lab_muted",
        defaultSfxMinGapMs: 28
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/lab_ambient.mp3",
        fire: "assets/audio/sfx_fire.wav",
        hit: "assets/audio/sfx_hit.wav",
        burst: "assets/audio/sfx_burst.wav",
        detectorOn: "assets/audio/sfx_detector_on.wav",
        detectorOff: "assets/audio/sfx_detector_off.wav",
        unlock: "assets/audio/sfx_unlock.wav",
        ui: "assets/audio/sfx_ui.wav",
        clear: "assets/audio/sfx_clear.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    playFire() {
      this.manager.playSfx("fire", { volume: 0.45, jitter: 0.08, minGapMs: 45 });
    }
    playHit(collapsed) {
      this.manager.playSfx("hit", {
        volume: 0.35,
        rate: collapsed ? 0.84 : 1.05,
        jitter: 0.12,
        minGapMs: 36
      });
    }
    playBurst() {
      this.manager.playSfx("burst", { volume: 0.55, minGapMs: 120 });
    }
    playDetector(on) {
      this.manager.playSfx(on ? "detectorOn" : "detectorOff", { volume: 0.65, minGapMs: 80 });
    }
    playUnlock() {
      this.manager.playSfx("unlock", { volume: 0.7, minGapMs: 200 });
    }
    playUi() {
      this.manager.playSfx("ui", { volume: 0.4, jitter: 0.05, minGapMs: 30 });
    }
    playClear() {
      this.manager.playSfx("clear", { volume: 0.5, minGapMs: 100 });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/content.ts
  var WIZARD_STEPS = [
    {
      id: "step_emit",
      title: "1. Fire a Single Quantum Particle",
      body: 'This dark optics bench shoots one electron at a time through two microscopic slits. Tap "Fire 1" (or press Space) to fire a single electron and watch it land as one tiny, crisp dot on the phosphor screen.',
      hint: 'Action: Click "Fire 1" to launch an electron.',
      highlightSelector: "#btn-fire-one"
    },
    {
      id: "step_pattern",
      title: "2. Watch Waves Build Dot by Dot",
      body: 'One dot looks random\u2014but what happens after 100+ shots? Tap "Burst \xD750" twice or toggle "Stream" to watch glowing emerald interference stripes appear on the screen and oscilloscope!',
      hint: "Action: Reach 80+ shots on the screen.",
      highlightSelector: "#btn-fire-burst"
    },
    {
      id: "step_optics",
      title: "3. Tune Slit Spacing & Wavelength",
      body: 'Just like water ripples, wave stripes depend on slit spacing and wavelength. Slide "Slit Spacing" or "Wavelength" to see how the emerald interference peaks shift in real time.',
      hint: "Action: Adjust Slit Spacing, Slit Width, or Wavelength.",
      highlightSelector: ".group-optics"
    },
    {
      id: "step_detector",
      title: "4. Flip the Which-Slit Detector",
      body: 'Now for the biggest mystery in quantum physics! Turn ON the "Which-Slit Detector" to peek at which slit each particle passes through. Watch the interference stripes vanish instantly into two simple bands!',
      hint: "Action: Click the Which-Slit Detector toggle.",
      highlightSelector: "#btn-detector"
    },
    {
      id: "step_missions",
      title: "5. Ready for Lab Missions!",
      body: 'Awesome work! Open "Missions" anytime to make predictions, test Photons and Atoms, and unlock all 6 Lab Badges and Quantum Encyclopedia entries.',
      hint: 'Tip: Click "Finish Tour" to explore freely.',
      highlightSelector: "#btn-missions"
    }
  ];
  var ENCYCLOPEDIA_ENTRIES = [
    {
      id: "duality",
      title: "Wave-Particle Duality",
      shortDef: "Tiny quantum objects travel like spread-out waves, yet land like tiny particles.",
      explanation: "Every electron, photon, or atom hits the detector screen at one single pinpoint spot\u2014like a tiny marble. Yet when hundreds of them pass through two slits without being watched, their landing spots line up into bright and dark wave stripes! Even a single electron interferes with itself as a probability wave.",
      realWorld: "Real-World Tech: Electron microscopes use the wave nature of electrons to zoom in 1,000\xD7 closer than ordinary light microscopes, revealing individual viruses and atoms.",
      defaultUnlocked: true
    },
    {
      id: "interference",
      title: "Interference Fringes",
      shortDef: "Bright stripes where waves add together, and dark gaps where waves cancel out.",
      explanation: "When a quantum wave passes through both slits at once, two ripples spread out on the far side. Where two wave peaks meet (constructive interference), particles are very likely to land\u2014forming a glowing emerald stripe. Where a peak meets a valley (destructive interference), the waves cancel and almost no particles land!",
      realWorld: "Real-World Tech: Laser interferometers (like LIGO) use light interference fringes to measure ripples in space-time smaller than the width of a proton."
    },
    {
      id: "collapse",
      title: "Decoherence & Wave Collapse",
      shortDef: "Measuring which slit a particle uses destroys the interference stripes.",
      explanation: "To find out which slit an electron passed through, the Which-Slit Detector has to bounce a tiny probe signal off it. That interaction tangles the electron with the detector (called decoherence), collapsing its spread-out wave into a single path. With no two-slit overlap left, the stripes disappear and only two simple bands remain!",
      realWorld: "Real-World Tech: Quantum computer engineers work hard to shield qubits from stray heat and vibrations so unwanted decoherence does not erase their quantum calculations."
    },
    {
      id: "wavelength",
      title: "Wavelength & Fringe Spacing",
      shortDef: "Longer wavelengths or closer slits spread the interference stripes farther apart.",
      explanation: "The spacing between glowing fringes depends on two simple rules: a longer wavelength stretches the stripes wider apart, while moving the two slits farther apart packs the stripes closer together. Narrowing each slit also widens the overall spread of the beam.",
      realWorld: "Real-World Tech: Microchip factories use ultra-short extreme ultraviolet (EUV) light wavelengths to etch billions of microscopic transistors onto computer chips."
    },
    {
      id: "debroglie",
      title: "de Broglie Matter Waves",
      shortDef: "Heavier or faster particles have shorter wavelengths than light, slow ones.",
      explanation: "In 1924, physicists discovered that even solid matter\u2014like electrons and whole atoms\u2014has a wavelength equal to Planck\u2019s constant divided by momentum (mass \xD7 speed). Because atoms are thousands of times heavier than electrons, their waves are much shorter and produce tightly packed stripes!",
      realWorld: "Real-World Tech: Atom interferometers use ultracold clouds of atoms to build super-accurate navigation sensors and measure tiny changes in Earth\u2019s gravity underground."
    },
    {
      id: "statistics",
      title: "Quantum Probability & Convergence",
      shortDef: "Individual shots are unpredictable, yet 1,000+ shots reveal an exact math curve.",
      explanation: "Quantum mechanics cannot predict the exact pixel where one single electron will hit. Instead, it predicts the exact probability wave curve. After just 10 shots the screen looks messy, but after 1,000 shots the real histogram locks right onto the smooth theoretical curve!",
      realWorld: "Real-World Tech: Quantum random number generators use single-photon detections to create truly unbreakable encryption keys for banking and cybersecurity."
    }
  ];
  var LAB_BADGES = [
    {
      id: "badge_wave",
      name: "Wave Observer",
      icon: "\u{1F30A}",
      description: "Build a clear interference pattern with 150+ electrons (Detector OFF).",
      points: 150
    },
    {
      id: "badge_collapse",
      name: "Quantum Collapser",
      icon: "\u{1F441}\uFE0F",
      description: "Activate the Which-Slit Detector and record 120+ collapsed impacts.",
      points: 150
    },
    {
      id: "badge_photon",
      name: "Photon Tuner",
      icon: "\u2728",
      description: "Switch to Photons, adjust Wavelength or Slit Spacing, and fire 100+ shots.",
      points: 150
    },
    {
      id: "badge_atom",
      name: "Matter-Wave Master",
      icon: "\u269B\uFE0F",
      description: "Test heavy Atoms, tune Mass/Speed, and collect 100+ atom impacts.",
      points: 200
    },
    {
      id: "badge_thousand",
      name: "1,000-Shot Physicist",
      icon: "\u{1F52C}",
      description: "Accumulate 1,000+ particles on the phosphor screen in a single experiment.",
      points: 250
    },
    {
      id: "badge_scholar",
      name: "Quantum Scholar",
      icon: "\u{1F393}",
      description: "Unlock all 6 Quantum Encyclopedia entries.",
      points: 300
    }
  ];
  var LAB_MISSIONS = [
    {
      id: "mission_wave",
      title: "Mission 1: Single-Electron Interference",
      goalText: "Make a prediction, then fire 150+ Electrons with the Which-Slit Detector OFF.",
      predictionQuestion: "Predict: When 150 electrons pass through two slits one by one, what pattern will appear?",
      predictionOptions: [
        { id: "two_bands", label: "Two simple bands behind the slits", correct: false },
        { id: "stripes", label: "Multiple bright & dark wave stripes", correct: true }
      ],
      badgeId: "badge_wave",
      encyclopediaIds: ["duality", "interference"],
      points: 150
    },
    {
      id: "mission_collapse",
      title: "Mission 2: The Observer Effect",
      goalText: "Predict what happens when you watch the slits, then turn Detector ON and fire 120+ shots.",
      predictionQuestion: "Predict: What happens to the pattern when the Which-Slit Detector is turned ON?",
      predictionOptions: [
        { id: "vanish", label: "Stripes vanish into two simple bands", correct: true },
        { id: "brighter", label: "Stripes get even brighter and sharper", correct: false }
      ],
      badgeId: "badge_collapse",
      encyclopediaIds: ["collapse"],
      points: 150
    },
    {
      id: "mission_photon",
      title: "Mission 3: Tuning Light Waves",
      goalText: "Select Photons, adjust Slit Spacing or Wavelength, and fire 100+ photons with Detector OFF.",
      predictionQuestion: "Predict: Increasing the Wavelength makes the interference stripes...",
      predictionOptions: [
        { id: "wider", label: "Spread wider apart", correct: true },
        { id: "narrower", label: "Squeeze closer together", correct: false }
      ],
      badgeId: "badge_photon",
      encyclopediaIds: ["wavelength"],
      points: 150
    },
    {
      id: "mission_atom",
      title: "Mission 4: Heavy Atom Matter Waves",
      goalText: "Select Atoms, adjust the Mass/Speed slider, and record 100+ atom impacts.",
      predictionQuestion: "Predict: Compared to light electrons, heavier atoms have...",
      predictionOptions: [
        { id: "shorter", label: "Shorter wavelengths & tighter stripes", correct: true },
        { id: "longer", label: "Longer wavelengths & wider stripes", correct: false }
      ],
      badgeId: "badge_atom",
      encyclopediaIds: ["debroglie"],
      points: 200
    },
    {
      id: "mission_thousand",
      title: "Mission 5: 1,000-Shot Convergence",
      goalText: "Use Stream or Burst \xD750 to accumulate 1,000+ shots on the screen at once.",
      predictionQuestion: "Predict: As you approach 1,000 shots, the jagged histogram will...",
      predictionOptions: [
        { id: "match", label: "Smooth out to match the wave curve", correct: true },
        { id: "random", label: "Stay completely random with no shape", correct: false }
      ],
      badgeId: "badge_thousand",
      encyclopediaIds: ["statistics"],
      points: 250
    }
  ];
  var CONCEPT_TRIGGERS = {
    interference_seen: {
      id: "interference_seen",
      entryId: "interference",
      title: "Interference Fringes Emerged!",
      body: "Even though each particle landed as one tiny dot, together they formed glowing emerald stripes! Each particle traveled as a wave through both slits at once, adding up in bright zones and canceling out in dark gaps.",
      realWorld: "Real-World Link: Scientists use this exact interference effect in LIGO to detect gravitational waves from colliding black holes."
    },
    detector_activated: {
      id: "detector_activated",
      entryId: "collapse",
      title: "Wave-Function Collapse (Decoherence)!",
      body: "The amber Which-Slit Detector just measured which slit each particle goes through. Measuring forces the wave to collapse into a single path\u2014so the interference stripes vanish immediately, leaving only two simple bands!",
      realWorld: "Real-World Link: Preventing unwanted decoherence is the #1 engineering challenge in building quantum computers."
    },
    optics_tuned: {
      id: "optics_tuned",
      entryId: "wavelength",
      title: "Wavelength & Slit Geometry",
      body: "Changing slit spacing or wavelength shifts where wave peaks overlap! Longer wavelengths spread the stripes farther apart, while wider slit spacing packs them closer together.",
      realWorld: "Real-World Link: Chipmakers use ultra-short wavelengths of light to print microscopic circuits inside phones and laptops."
    },
    atom_selected: {
      id: "atom_selected",
      entryId: "debroglie",
      title: "de Broglie Matter Waves",
      body: "Whole atoms behave like waves too! Because atoms have much more mass than electrons, their de Broglie wavelength is shorter\u2014creating tighter, finer interference stripes. Try speeding them up with the Mass/Speed slider!",
      realWorld: "Real-World Link: Atom interferometers help submarines and spacecraft navigate with pinpoint precision without GPS."
    }
  };

  // src/physics.ts
  var HISTOGRAM_BINS = 80;
  var PARTICLE_BASE_LAMBDA = {
    electron: 1,
    photon: 1.28,
    atom: 0.62
  };
  function computeEffectiveWavelength(params) {
    const base = PARTICLE_BASE_LAMBDA[params.particleType];
    const visualLambda = base * params.wavelengthScale / Math.max(0.35, params.momentumScale);
    if (params.particleType === "photon") {
      const nm2 = Math.round(520 * (visualLambda / 1.28));
      return { visualLambda, displayNm: Math.max(220, Math.min(950, nm2)), unitLabel: "nm" };
    }
    if (params.particleType === "atom") {
      const pm = +(60 * (visualLambda / 0.62)).toFixed(1);
      return { visualLambda, displayNm: pm, unitLabel: "pm" };
    }
    const nm = +(0.12 * visualLambda).toFixed(3);
    return { visualLambda, displayNm: nm, unitLabel: "nm" };
  }
  function sinc(x) {
    if (Math.abs(x) < 1e-6) return 1;
    return Math.sin(x) / x;
  }
  function evaluateProbabilityDensity(y, params) {
    const { visualLambda } = computeEffectiveWavelength(params);
    const lambda = Math.max(0.22, visualLambda);
    if (params.detectorOn) {
      const bandCenter = 0.16 * params.slitSeparation;
      const bandSigma = 0.085 + 0.045 * params.slitWidth + 0.03 * lambda;
      const g1 = Math.exp(-0.5 * Math.pow((y - bandCenter) / bandSigma, 2));
      const g2 = Math.exp(-0.5 * Math.pow((y + bandCenter) / bandSigma, 2));
      return 0.5 * (g1 + g2);
    }
    const sinTheta = y * 0.65;
    const k = Math.PI / (lambda * 0.24);
    const interference = Math.cos(k * params.slitSeparation * sinTheta);
    const diffractionArg = k * params.slitWidth * 0.42 * sinTheta;
    const envelope = sinc(diffractionArg);
    const windowFade = Math.exp(-1.1 * y * y);
    return interference * interference * envelope * envelope * windowFade;
  }
  function buildDistribution(params, bins = 200) {
    const pdf = new Float32Array(bins);
    const cdf = new Float32Array(bins);
    let sum = 0;
    let maxVal = 1e-6;
    for (let i = 0; i < bins; i++) {
      const y = -1 + 2 * (i + 0.5) / bins;
      const val = evaluateProbabilityDensity(y, params);
      pdf[i] = val;
      sum += val;
      if (val > maxVal) maxVal = val;
    }
    let running = 0;
    for (let i = 0; i < bins; i++) {
      running += pdf[i] / (sum || 1);
      cdf[i] = running;
      pdf[i] = pdf[i] / maxVal;
    }
    cdf[bins - 1] = 1;
    return { bins, pdf, cdf };
  }
  function sampleLandingY(dist, rng = Math.random) {
    const u = rng();
    let lo = 0;
    let hi = dist.bins - 1;
    while (lo < hi) {
      const mid = lo + hi >> 1;
      if (dist.cdf[mid] < u) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    const binWidth = 2 / dist.bins;
    const yCenter = -1 + (lo + 0.5) * binWidth;
    return Math.max(-0.98, Math.min(0.98, yCenter + (rng() - 0.5) * binWidth));
  }
  function getSlitGeometry(params) {
    const sep = 0.16 * params.slitSeparation;
    const halfSlitHeight = 0.025 + 0.028 * params.slitWidth;
    return {
      topSlitY: -sep,
      bottomSlitY: sep,
      halfSlitHeight
    };
  }

  // src/renderer.ts
  var PARTICLE_COLORS = {
    electron: { core: "#d1fae5", glow: "#10b981", wave: "rgba(16, 185, 129, 0.36)" },
    photon: { core: "#e0f2fe", glow: "#38bdf8", wave: "rgba(56, 189, 248, 0.34)" },
    atom: { core: "#ccfbf1", glow: "#2dd4bf", wave: "rgba(45, 212, 191, 0.34)" }
  };
  var BenchRenderer = class {
    canvas;
    ctx;
    bgImg;
    emitterImg;
    detectorImg;
    bgReady = false;
    emitterReady = false;
    detectorReady = false;
    cssWidth = 1280;
    cssHeight = 720;
    dpr = 1;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) throw new Error("Could not initialize 2D canvas context");
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgReady = true;
      };
      this.bgImg.src = "assets/bg_optics_bench.png";
      this.emitterImg = new Image();
      this.emitterImg.onload = () => {
        this.emitterReady = true;
      };
      this.emitterImg.src = "assets/emitter_gun.png";
      this.detectorImg = new Image();
      this.detectorImg.onload = () => {
        this.detectorReady = true;
      };
      this.detectorImg.src = "assets/detector_sensor.png";
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.cssWidth = Math.max(320, rect.width || window.innerWidth);
      this.cssHeight = Math.max(240, rect.height || window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.cssWidth * this.dpr);
      this.canvas.height = Math.round(this.cssHeight * this.dpr);
    }
    render(state) {
      const ctx = this.ctx;
      const w = this.cssWidth;
      const h = this.cssHeight;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.drawBackdrop(ctx, w, h);
      const padX = Math.max(14, Math.min(34, w * 0.025));
      const topY = state.isTitleDemo ? 24 : Math.max(58, state.safeTop + 10);
      const botY = state.isTitleDemo ? h - 24 : Math.min(h - 60, state.safeBottom - 10);
      const benchH = Math.max(140, botY - topY);
      const benchW = Math.max(280, w - padX * 2);
      const centerY = topY + benchH * 0.5;
      const halfScreenH = Math.max(62, benchH * 0.42);
      const emitterCenterX = padX + benchW * 0.085;
      const nozzleX = padX + benchW * 0.165;
      const slitX = padX + benchW * 0.44;
      const screenX = padX + benchW * 0.74;
      const screenStripW = Math.max(16, Math.min(28, benchW * 0.024));
      const histLeft = screenX + screenStripW + Math.max(10, benchW * 0.015);
      const histWidth = Math.max(60, padX + benchW - histLeft - 8);
      this.drawBenchMarkings(ctx, {
        padX,
        topY,
        botY,
        benchW,
        benchH,
        centerY,
        nozzleX,
        slitX,
        screenX,
        histLeft,
        histWidth,
        halfScreenH,
        compact: w < 640 || h < 440
      });
      const { topSlitY, bottomSlitY, halfSlitHeight } = getSlitGeometry(state.params);
      const topSlitPx = centerY + topSlitY * halfScreenH;
      const botSlitPx = centerY + bottomSlitY * halfScreenH;
      const slitHalfPx = Math.max(4, halfSlitHeight * halfScreenH);
      this.drawWaveField(ctx, state, {
        nozzleX,
        slitX,
        screenX,
        centerY,
        topSlitPx,
        botSlitPx,
        halfScreenH
      });
      this.drawRipples(ctx, state, nozzleX, slitX, centerY, benchW);
      this.drawActiveParticles(ctx, state, {
        nozzleX,
        slitX,
        screenX,
        centerY,
        topSlitPx,
        botSlitPx,
        halfScreenH
      });
      this.drawSlitBarrier(ctx, state, {
        slitX,
        centerY,
        halfScreenH,
        topSlitPx,
        botSlitPx,
        slitHalfPx
      });
      this.drawDetectorSensor(ctx, state, {
        slitX,
        topSlitPx,
        botSlitPx,
        centerY,
        halfScreenH,
        compact: w < 640 || h < 440
      });
      this.drawEmitter(ctx, state, emitterCenterX, nozzleX, centerY, benchW, benchH);
      this.drawDetectionScreen(ctx, state, {
        screenX,
        screenStripW,
        centerY,
        halfScreenH
      });
      this.drawHistogramPanel(ctx, state, {
        histLeft,
        histWidth,
        centerY,
        halfScreenH,
        compact: w < 640 || h < 440
      });
      ctx.restore();
    }
    drawBackdrop(ctx, w, h) {
      ctx.fillStyle = "#050a0e";
      ctx.fillRect(0, 0, w, h);
      if (this.bgReady) {
        const imgAspect = this.bgImg.width / this.bgImg.height;
        const canvasAspect = w / h;
        let drawW = w;
        let drawH = h;
        let ox = 0;
        let oy = 0;
        if (canvasAspect > imgAspect) {
          drawH = w / imgAspect;
          oy = (h - drawH) * 0.5;
        } else {
          drawW = h * imgAspect;
          ox = (w - drawW) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.58;
        ctx.drawImage(this.bgImg, ox, oy, drawW, drawH);
        ctx.restore();
      }
      const grad = ctx.createRadialGradient(w * 0.52, h * 0.48, Math.min(w, h) * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      grad.addColorStop(0, "rgba(6, 32, 26, 0.16)");
      grad.addColorStop(0.65, "rgba(5, 11, 16, 0.42)");
      grad.addColorStop(1, "rgba(3, 7, 10, 0.82)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
    drawBenchMarkings(ctx, geo) {
      ctx.save();
      ctx.strokeStyle = "rgba(52, 211, 153, 0.16)";
      ctx.lineWidth = 1;
      ctx.strokeRect(geo.padX, geo.topY, geo.benchW, geo.benchH);
      ctx.strokeStyle = "rgba(52, 211, 153, 0.18)";
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(geo.nozzleX, geo.centerY);
      ctx.lineTo(geo.screenX, geo.centerY);
      ctx.stroke();
      ctx.setLineDash([]);
      const tickY = geo.botY - 6;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.24)";
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const tx = geo.padX + geo.benchW * i / steps;
        const major = i % 4 === 0;
        ctx.beginPath();
        ctx.moveTo(tx, tickY);
        ctx.lineTo(tx, tickY - (major ? 7 : 3.5));
        ctx.stroke();
      }
      ctx.font = `700 ${geo.compact ? 10 : 11}px ChakraPetch, sans-serif`;
      ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
      ctx.textAlign = "center";
      const labelY = geo.topY + 15;
      ctx.fillText("EMITTER", geo.padX + geo.benchW * 0.095, labelY);
      ctx.fillText("TWIN SLITS", geo.slitX, labelY);
      ctx.fillText("SCREEN", geo.screenX + 10, labelY);
      ctx.fillText(geo.compact ? "I(y)" : "INTENSITY I(y)", geo.histLeft + geo.histWidth * 0.5, labelY);
      ctx.restore();
    }
    drawWaveField(ctx, state, geo) {
      const { visualLambda } = computeEffectiveWavelength(state.params);
      const waveSpacing = Math.max(12, Math.min(34, 21 * visualLambda));
      const phase = state.time * 48 % waveSpacing;
      const pColor = PARTICLE_COLORS[state.params.particleType];
      ctx.save();
      ctx.beginPath();
      ctx.rect(geo.nozzleX - 4, geo.centerY - geo.halfScreenH - 8, geo.screenX - geo.nozzleX + 6, geo.halfScreenH * 2 + 16);
      ctx.clip();
      const preDist = geo.slitX - geo.nozzleX;
      const postDist = geo.screenX - geo.slitX;
      if (!state.params.detectorOn) {
        ctx.strokeStyle = pColor.wave;
        ctx.lineWidth = 1.6;
        for (let r = phase; r < preDist + waveSpacing; r += waveSpacing) {
          if (r < 8 || r > preDist) continue;
          const alpha = Math.max(0.06, 0.34 * (1 - r / (preDist * 1.15)));
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(geo.nozzleX, geo.centerY, r, -0.52, 0.52);
          ctx.stroke();
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(geo.slitX + 3, geo.centerY - geo.halfScreenH - 8, postDist, geo.halfScreenH * 2 + 16);
        ctx.clip();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineWidth = 1.5;
        for (let r = phase; r < postDist * 1.35; r += waveSpacing) {
          if (r < 6) continue;
          const alpha = Math.max(0.03, 0.25 * (1 - r / (postDist * 1.38)));
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = pColor.glow;
          ctx.beginPath();
          ctx.arc(geo.slitX, geo.topSlitPx, r, -Math.PI * 0.48, Math.PI * 0.48);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(geo.slitX, geo.botSlitPx, r, -Math.PI * 0.48, Math.PI * 0.48);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        ctx.strokeStyle = "rgba(245, 158, 11, 0.2)";
        ctx.fillStyle = "rgba(245, 158, 11, 0.05)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(geo.nozzleX, geo.centerY);
        ctx.lineTo(geo.slitX, geo.topSlitPx);
        ctx.lineTo(geo.slitX, geo.botSlitPx);
        ctx.closePath();
        ctx.fill();
        for (const slitY of [geo.topSlitPx, geo.botSlitPx]) {
          const spread = geo.halfScreenH * (0.14 + 0.05 * state.params.slitWidth);
          ctx.beginPath();
          ctx.moveTo(geo.slitX + 4, slitY);
          ctx.lineTo(geo.screenX, slitY - spread);
          ctx.lineTo(geo.screenX, slitY + spread);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    drawRipples(ctx, state, nozzleX, slitX, centerY, benchW) {
      ctx.save();
      for (const rip of state.ripples) {
        const rx = rip.originX === 0 ? nozzleX : slitX;
        const ry = centerY + rip.originY * 60;
        const radiusPx = rip.radius * benchW;
        ctx.strokeStyle = rip.collapsed ? `rgba(251, 191, 36, ${rip.alpha.toFixed(3)})` : `rgba(52, 211, 153, ${rip.alpha.toFixed(3)})`;
        ctx.lineWidth = rip.collapsed ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.arc(rx, ry, radiusPx, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (state.collapseFlash > 0) {
        const r = (1 - state.collapseFlash) * benchW * 0.28 + 12;
        ctx.strokeStyle = `rgba(251, 191, 36, ${(state.collapseFlash * 0.85).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(slitX, centerY, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawActiveParticles(ctx, state, geo) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const p of state.particles) {
        const palette = PARTICLE_COLORS[p.type];
        const targetPx = geo.centerY + p.targetY * geo.halfScreenH;
        const chosenSlitPx = p.slitIndex === 0 ? geo.topSlitPx : geo.botSlitPx;
        let px;
        let py;
        if (p.progress < 0.5) {
          const t = p.progress / 0.5;
          px = geo.nozzleX + (geo.slitX - geo.nozzleX) * t;
          if (p.collapsed) {
            py = geo.centerY + (chosenSlitPx - geo.centerY) * t;
          } else {
            py = geo.centerY + p.preSlitOffset * geo.halfScreenH * 0.22 * t;
          }
        } else {
          const t = (p.progress - 0.5) / 0.5;
          px = geo.slitX + (geo.screenX - geo.slitX) * t;
          if (p.collapsed) {
            py = chosenSlitPx + (targetPx - chosenSlitPx) * t;
          } else {
            const startY = geo.centerY + (p.targetY > 0 ? 1 : -1) * Math.abs(geo.topSlitPx - geo.centerY) * 0.6;
            py = startY + (targetPx - startY) * t;
          }
        }
        const glowColor = p.collapsed ? "#f59e0b" : palette.glow;
        const coreColor = p.collapsed ? "#fef3c7" : palette.core;
        const radius = p.type === "atom" ? 8 : 6.5;
        const grad = ctx.createRadialGradient(px, py, 0.5, px, py, radius);
        grad.addColorStop(0, coreColor);
        grad.addColorStop(0.4, glowColor);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(px, py, p.type === "atom" ? 2.4 : 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawSlitBarrier(ctx, state, geo) {
      const barW = 10;
      const x0 = geo.slitX - barW * 0.5;
      const topEdge = geo.centerY - geo.halfScreenH - 8;
      const botEdge = geo.centerY + geo.halfScreenH + 8;
      const topSlitTop = geo.topSlitPx - geo.slitHalfPx;
      const topSlitBot = geo.topSlitPx + geo.slitHalfPx;
      const botSlitTop = geo.botSlitPx - geo.slitHalfPx;
      const botSlitBot = geo.botSlitPx + geo.slitHalfPx;
      const drawSegment = (yStart, yEnd) => {
        if (yEnd <= yStart) return;
        const grad = ctx.createLinearGradient(x0, 0, x0 + barW, 0);
        grad.addColorStop(0, "#1e293b");
        grad.addColorStop(0.45, "#475569");
        grad.addColorStop(1, "#0f172a");
        ctx.fillStyle = grad;
        ctx.fillRect(x0, yStart, barW, yEnd - yStart);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x0, yStart, barW, yEnd - yStart);
      };
      ctx.save();
      drawSegment(topEdge, topSlitTop);
      drawSegment(topSlitBot, botSlitTop);
      drawSegment(botSlitBot, botEdge);
      const slitGlow = state.params.detectorOn ? "rgba(251, 191, 36, 0.75)" : "rgba(52, 211, 153, 0.75)";
      ctx.fillStyle = slitGlow;
      ctx.fillRect(x0 + 1, topSlitTop - 1, barW - 2, 2);
      ctx.fillRect(x0 + 1, topSlitBot - 1, barW - 2, 2);
      ctx.fillRect(x0 + 1, botSlitTop - 1, barW - 2, 2);
      ctx.fillRect(x0 + 1, botSlitBot - 1, barW - 2, 2);
      ctx.restore();
    }
    drawDetectorSensor(ctx, state, geo) {
      const sensorSize = geo.compact ? 30 : 40;
      const sensorX = geo.slitX + (geo.compact ? 26 : 34);
      const sensorY = geo.centerY - geo.halfScreenH + sensorSize * 0.45;
      ctx.save();
      if (state.params.detectorOn) {
        const pulse = 0.65 + 0.35 * Math.sin(state.time * 10);
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.55 * pulse).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sensorX, sensorY);
        ctx.lineTo(geo.slitX + 5, geo.topSlitPx);
        ctx.moveTo(sensorX, sensorY);
        ctx.lineTo(geo.slitX + 5, geo.botSlitPx);
        ctx.stroke();
        const halo = ctx.createRadialGradient(sensorX, sensorY, 4, sensorX, sensorY, sensorSize * 0.95);
        halo.addColorStop(0, "rgba(251, 191, 36, 0.45)");
        halo.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sensorX, sensorY, sensorSize * 0.95, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.28;
      }
      if (this.detectorReady) {
        ctx.drawImage(
          this.detectorImg,
          sensorX - sensorSize * 0.5,
          sensorY - sensorSize * 0.5,
          sensorSize,
          sensorSize
        );
      } else {
        ctx.fillStyle = state.params.detectorOn ? "#f59e0b" : "#475569";
        ctx.beginPath();
        ctx.arc(sensorX, sensorY, sensorSize * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.params.detectorOn) {
        ctx.globalAlpha = 1;
        ctx.font = `700 ${geo.compact ? 9 : 10}px ChakraPetch, sans-serif`;
        ctx.fillStyle = "#fbbf24";
        ctx.textAlign = "left";
        ctx.fillText("SENSOR ON", sensorX + sensorSize * 0.52, sensorY + 3);
      }
      ctx.restore();
    }
    drawEmitter(ctx, state, emitterCenterX, nozzleX, centerY, benchW, benchH) {
      const palette = PARTICLE_COLORS[state.params.particleType];
      const targetW = Math.max(76, Math.min(148, benchW * 0.145));
      const targetH = targetW * 0.5;
      const drawX = nozzleX - targetW * 0.92;
      const drawY = centerY - targetH * 0.64;
      ctx.save();
      if (this.emitterReady) {
        ctx.drawImage(this.emitterImg, drawX, drawY, targetW, targetH);
      } else {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(emitterCenterX - 30, centerY - 14, 60, 28);
      }
      const flashBoost = state.muzzleFlash > 0 ? state.muzzleFlash * 0.7 : 0;
      const pulse = 0.28 + 0.12 * Math.sin(state.time * 5) + flashBoost;
      const r = Math.max(10, Math.min(24, benchH * 0.06)) * (1 + flashBoost * 0.7);
      const grad = ctx.createRadialGradient(nozzleX, centerY, 1, nozzleX, centerY, r);
      grad.addColorStop(0, palette.core);
      grad.addColorStop(0.45, palette.glow);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = Math.min(1, pulse);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(nozzleX, centerY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawDetectionScreen(ctx, state, geo) {
      const top = geo.centerY - geo.halfScreenH;
      const height = geo.halfScreenH * 2;
      ctx.save();
      ctx.fillStyle = "#03080b";
      ctx.fillRect(geo.screenX, top, geo.screenStripW, height);
      ctx.strokeStyle = state.params.detectorOn ? "rgba(251, 191, 36, 0.55)" : "rgba(52, 211, 153, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(geo.screenX, top, geo.screenStripW, height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(geo.screenX + 1, top + 1, geo.screenStripW - 2, height - 2);
      ctx.clip();
      const binH = height / HISTOGRAM_BINS;
      const maxCount = Math.max(4, state.histogramMax);
      for (let b = 0; b < HISTOGRAM_BINS; b++) {
        const c = state.histogram[b];
        if (c <= 0) continue;
        const intensity = Math.min(1, c / maxCount);
        ctx.fillStyle = state.params.detectorOn ? `rgba(245, 158, 11, ${(intensity * 0.22).toFixed(3)})` : `rgba(16, 185, 129, ${(intensity * 0.24).toFixed(3)})`;
        ctx.fillRect(geo.screenX + 1, top + b * binH, geo.screenStripW - 2, binH + 0.5);
      }
      const cx = geo.screenX + geo.screenStripW * 0.5;
      const jitterHalf = geo.screenStripW * 0.38;
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < state.hits.length; i++) {
        const hit = state.hits[i];
        const hx = cx + hit.xJitter * jitterHalf;
        const hy = geo.centerY + hit.y * geo.halfScreenH;
        const fresh = hit.age < 0.28 ? 1 - hit.age / 0.28 : 0;
        if (hit.collapsed) {
          ctx.fillStyle = fresh > 0 ? "rgba(254, 243, 199, 0.96)" : "rgba(251, 191, 36, 0.68)";
        } else {
          ctx.fillStyle = fresh > 0 ? "rgba(209, 250, 229, 0.98)" : "rgba(52, 211, 153, 0.68)";
        }
        const dotR = fresh > 0 ? 1.5 + fresh * 2 : 1.2;
        ctx.beginPath();
        ctx.arc(hx, hy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    }
    drawHistogramPanel(ctx, state, geo) {
      const top = geo.centerY - geo.halfScreenH;
      const height = geo.halfScreenH * 2;
      const padInner = 6;
      const usableW = Math.max(24, geo.histWidth - padInner * 2);
      ctx.save();
      ctx.fillStyle = "rgba(4, 11, 16, 0.86)";
      ctx.fillRect(geo.histLeft, top, geo.histWidth, height);
      ctx.strokeStyle = "rgba(52, 211, 153, 0.28)";
      ctx.lineWidth = 1;
      ctx.strokeRect(geo.histLeft, top, geo.histWidth, height);
      ctx.strokeStyle = "rgba(52, 211, 153, 0.09)";
      ctx.beginPath();
      for (let i = 1; i < 4; i++) {
        const gx = geo.histLeft + geo.histWidth * i / 4;
        ctx.moveTo(gx, top);
        ctx.lineTo(gx, top + height);
      }
      for (let j = 1; j < 6; j++) {
        const gy = top + height * j / 6;
        ctx.moveTo(geo.histLeft, gy);
        ctx.lineTo(geo.histLeft + geo.histWidth, gy);
      }
      ctx.stroke();
      const binH = height / HISTOGRAM_BINS;
      const maxCount = Math.max(4, state.histogramMax);
      const barColor = state.params.detectorOn ? "rgba(245, 158, 11, 0.72)" : "rgba(16, 185, 129, 0.75)";
      const barEdge = state.params.detectorOn ? "#fbbf24" : "#34d399";
      ctx.fillStyle = barColor;
      for (let i = 0; i < HISTOGRAM_BINS; i++) {
        const count = state.histogram[i];
        if (count <= 0) continue;
        const frac = Math.min(1, count / maxCount);
        const bw = frac * usableW;
        const by = top + i * binH;
        ctx.fillRect(geo.histLeft + 2, by + 0.5, bw, Math.max(1, binH - 1));
      }
      if (state.hits.length > 0) {
        ctx.strokeStyle = barEdge;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < HISTOGRAM_BINS; i++) {
          const frac = Math.min(1, state.histogram[i] / maxCount);
          const px = geo.histLeft + 2 + frac * usableW;
          const py = top + (i + 0.5) * binH;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      if (state.params.showTheoryCurve) {
        ctx.save();
        ctx.strokeStyle = state.params.detectorOn ? "rgba(253, 224, 71, 0.85)" : "rgba(167, 243, 208, 0.88)";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        const bins = state.dist.bins;
        for (let i = 0; i < bins; i++) {
          const px = geo.histLeft + 2 + state.dist.pdf[i] * usableW * 0.94;
          const py = top + (i + 0.5) / bins * height;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }
      if (!geo.compact) {
        ctx.font = "700 10px ChakraPetch, sans-serif";
        ctx.fillStyle = state.params.detectorOn ? "#fbbf24" : "#34d399";
        ctx.textAlign = "right";
        ctx.fillText(
          state.params.detectorOn ? "2-BAND COLLAPSE" : "INTERFERENCE",
          geo.histLeft + geo.histWidth - 6,
          top + height - 6
        );
      }
      ctx.restore();
    }
  };

  // src/storage.ts
  var SAVE_KEY = "quantum_slit_lab_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    score: 0,
    totalShotsLifetime: 0,
    unlockedBadges: [],
    unlockedEncyclopedia: ["duality"],
    completedMissions: [],
    predictions: {},
    seenConcepts: [],
    tutorialCompleted: false
  };
  async function loadLabSave() {
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (!raw || typeof raw !== "object") {
        return structuredClone(DEFAULT_SAVE);
      }
      return {
        schemaVersion: 1,
        score: Number.isFinite(raw.score) ? Number(raw.score) : 0,
        totalShotsLifetime: Number.isFinite(raw.totalShotsLifetime) ? Number(raw.totalShotsLifetime) : 0,
        unlockedBadges: Array.isArray(raw.unlockedBadges) ? [...raw.unlockedBadges] : [],
        unlockedEncyclopedia: Array.isArray(raw.unlockedEncyclopedia) && raw.unlockedEncyclopedia.length > 0 ? Array.from(/* @__PURE__ */ new Set(["duality", ...raw.unlockedEncyclopedia])) : ["duality"],
        completedMissions: Array.isArray(raw.completedMissions) ? [...raw.completedMissions] : [],
        predictions: raw.predictions && typeof raw.predictions === "object" ? { ...raw.predictions } : {},
        seenConcepts: Array.isArray(raw.seenConcepts) ? [...raw.seenConcepts] : [],
        tutorialCompleted: Boolean(raw.tutorialCompleted)
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }
  async function persistLabSave(data) {
    try {
      await saveState(SAVE_KEY, data);
    } catch {
    }
  }
  function setupLabAutoSave(getSnapshot) {
    return registerAutoSave(
      () => ({ [SAVE_KEY]: getSnapshot() }),
      { intervalMs: 12e3 }
    );
  }

  // src/ui.ts
  var LabUI = class {
    cb;
    titleOverlay;
    hud;
    topBar;
    controlDeck;
    statusDot;
    modeBadge;
    statShots;
    statLambda;
    statScore;
    navMissionsCount;
    navEncycCount;
    navBadgesCount;
    btnMute;
    segBtns;
    labelMomentum;
    sliderMomentum;
    valMomentum;
    sliderSlitWidth;
    valSlitWidth;
    sliderSlitSep;
    valSlitSep;
    sliderWavelength;
    valWavelength;
    btnFireStream;
    btnDetector;
    detStateLabel;
    detSubLabel;
    chkTheory;
    wizardCard;
    wizardStepTag;
    wizardTitle;
    wizardBody;
    wizardHint;
    btnWizardNext;
    conceptPopup;
    conceptTitle;
    conceptBody;
    conceptRealWorld;
    toastBanner;
    toastIcon;
    toastTitle;
    toastSub;
    toastTimer = null;
    modalOverlay;
    modalTitle;
    modalBody;
    activeModal = null;
    highlightedEl = null;
    constructor(cb) {
      this.cb = cb;
      this.titleOverlay = this.byId("title-overlay");
      this.hud = this.byId("hud");
      this.topBar = document.querySelector(".top-bar");
      this.controlDeck = this.byId("control-deck");
      this.statusDot = this.byId("status-dot");
      this.modeBadge = this.byId("mode-badge");
      this.statShots = this.byId("stat-shots");
      this.statLambda = this.byId("stat-lambda");
      this.statScore = this.byId("stat-score");
      this.navMissionsCount = this.byId("nav-missions-count");
      this.navEncycCount = this.byId("nav-encyc-count");
      this.navBadgesCount = this.byId("nav-badges-count");
      this.btnMute = this.byId("btn-mute");
      this.segBtns = Array.from(document.querySelectorAll(".seg-btn"));
      this.labelMomentum = this.byId("label-momentum");
      this.sliderMomentum = this.byId("slider-momentum");
      this.valMomentum = this.byId("val-momentum");
      this.sliderSlitWidth = this.byId("slider-slit-width");
      this.valSlitWidth = this.byId("val-slit-width");
      this.sliderSlitSep = this.byId("slider-slit-sep");
      this.valSlitSep = this.byId("val-slit-sep");
      this.sliderWavelength = this.byId("slider-wavelength");
      this.valWavelength = this.byId("val-wavelength");
      this.btnFireStream = this.byId("btn-fire-stream");
      this.btnDetector = this.byId("btn-detector");
      this.detStateLabel = this.byId("det-state-label");
      this.detSubLabel = this.byId("det-sub-label");
      this.chkTheory = this.byId("chk-theory");
      this.wizardCard = this.byId("wizard-card");
      this.wizardStepTag = this.byId("wizard-step-tag");
      this.wizardTitle = this.byId("wizard-title");
      this.wizardBody = this.byId("wizard-body");
      this.wizardHint = this.byId("wizard-hint");
      this.btnWizardNext = this.byId("btn-wizard-next");
      this.conceptPopup = this.byId("concept-popup");
      this.conceptTitle = this.byId("concept-title");
      this.conceptBody = this.byId("concept-body");
      this.conceptRealWorld = this.byId("concept-realworld");
      this.toastBanner = this.byId("toast-banner");
      this.toastIcon = this.byId("toast-icon");
      this.toastTitle = this.byId("toast-title");
      this.toastSub = this.byId("toast-sub");
      this.modalOverlay = this.byId("modal-overlay");
      this.modalTitle = this.byId("modal-title");
      this.modalBody = this.byId("modal-body");
      this.bindEvents();
    }
    byId(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el;
    }
    bindEvents() {
      this.byId("btn-start").addEventListener("click", () => this.cb.onStart());
      this.segBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const type = btn.dataset.particle;
          this.cb.onParticleChange(type);
        });
      });
      this.sliderMomentum.addEventListener("input", () => {
        this.cb.onMomentumChange(parseFloat(this.sliderMomentum.value));
      });
      this.sliderSlitWidth.addEventListener("input", () => {
        this.cb.onSlitWidthChange(parseFloat(this.sliderSlitWidth.value));
      });
      this.sliderSlitSep.addEventListener("input", () => {
        this.cb.onSlitSepChange(parseFloat(this.sliderSlitSep.value));
      });
      this.sliderWavelength.addEventListener("input", () => {
        this.cb.onWavelengthChange(parseFloat(this.sliderWavelength.value));
      });
      this.byId("btn-fire-one").addEventListener("click", () => this.cb.onFireOne());
      this.byId("btn-fire-burst").addEventListener("click", () => this.cb.onFireBurst());
      this.btnFireStream.addEventListener("click", () => this.cb.onToggleStream());
      this.byId("btn-clear").addEventListener("click", () => this.cb.onClearScreen());
      this.btnDetector.addEventListener("click", () => this.cb.onToggleDetector());
      this.chkTheory.addEventListener("change", () => this.cb.onToggleTheory(this.chkTheory.checked));
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      this.byId("btn-tutorial").addEventListener("click", () => this.cb.onRestartTutorial());
      this.btnWizardNext.addEventListener("click", () => this.cb.onWizardNext());
      this.byId("btn-wizard-skip").addEventListener("click", () => this.cb.onWizardSkip());
      this.byId("btn-concept-close").addEventListener("click", () => this.hideConceptPopup());
      this.byId("btn-concept-ok").addEventListener("click", () => {
        this.cb.onPlayUiClick();
        this.hideConceptPopup();
      });
      this.byId("btn-concept-encyc").addEventListener("click", () => {
        this.cb.onPlayUiClick();
        this.hideConceptPopup();
        this.openModal("encyclopedia");
      });
      this.byId("btn-missions").addEventListener("click", () => {
        this.cb.onPlayUiClick();
        this.openModal("missions");
      });
      this.byId("btn-encyclopedia").addEventListener("click", () => {
        this.cb.onPlayUiClick();
        this.openModal("encyclopedia");
      });
      this.byId("btn-badges").addEventListener("click", () => {
        this.cb.onPlayUiClick();
        this.openModal("badges");
      });
      this.byId("btn-modal-close").addEventListener("click", () => {
        this.cb.onPlayUiClick();
        this.closeModal();
      });
      this.modalOverlay.addEventListener("click", (e) => {
        if (e.target === this.modalOverlay) {
          this.closeModal();
        }
      });
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.hud.classList.remove("hidden");
    }
    getSafeBenchBounds() {
      if (this.hud.classList.contains("hidden")) {
        return { top: 24, bottom: window.innerHeight - 24 };
      }
      const topRect = this.topBar.getBoundingClientRect();
      const deckRect = this.controlDeck.getBoundingClientRect();
      return {
        top: topRect.bottom > 0 ? topRect.bottom : 64,
        bottom: deckRect.top > 0 ? deckRect.top : window.innerHeight - 130
      };
    }
    syncControls(params, shots, save, muted) {
      this.segBtns.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.particle === params.particleType);
      });
      this.labelMomentum.textContent = params.particleType === "photon" ? "Photon Energy" : params.particleType === "atom" ? "Mass / Speed" : "Speed / Energy";
      this.sliderMomentum.value = String(params.momentumScale);
      this.valMomentum.textContent = `${params.momentumScale.toFixed(2)}\xD7`;
      this.sliderSlitWidth.value = String(params.slitWidth);
      this.valSlitWidth.textContent = `${params.slitWidth.toFixed(2)} \u03BCm`;
      this.sliderSlitSep.value = String(params.slitSeparation);
      this.valSlitSep.textContent = `${params.slitSeparation.toFixed(2)} \u03BCm`;
      this.sliderWavelength.value = String(params.wavelengthScale);
      this.valWavelength.textContent = `${params.wavelengthScale.toFixed(2)}\xD7`;
      this.btnFireStream.classList.toggle("active", params.streaming);
      this.btnFireStream.setAttribute("aria-pressed", String(params.streaming));
      this.btnFireStream.textContent = params.streaming ? "Stop Stream" : "Stream";
      this.btnDetector.classList.toggle("active", params.detectorOn);
      this.btnDetector.setAttribute("aria-pressed", String(params.detectorOn));
      this.detStateLabel.textContent = params.detectorOn ? "DETECTOR: ON" : "DETECTOR: OFF";
      this.detSubLabel.textContent = params.detectorOn ? "Wave Collapsed (2 Bands)" : "Wave Interference Active";
      this.statusDot.classList.toggle("collapsed", params.detectorOn);
      this.modeBadge.classList.toggle("collapsed", params.detectorOn);
      this.modeBadge.textContent = params.detectorOn ? "COLLAPSE MODE" : "WAVE MODE";
      this.chkTheory.checked = params.showTheoryCurve;
      const { displayNm, unitLabel } = computeEffectiveWavelength(params);
      this.statShots.textContent = shots.toLocaleString();
      this.statLambda.textContent = `${displayNm} ${unitLabel}`;
      this.statScore.textContent = save.score.toLocaleString();
      this.navMissionsCount.textContent = `${save.completedMissions.length}/${LAB_MISSIONS.length}`;
      this.navEncycCount.textContent = `${save.unlockedEncyclopedia.length}/${ENCYCLOPEDIA_ENTRIES.length}`;
      this.navBadgesCount.textContent = `${save.unlockedBadges.length}/${LAB_BADGES.length}`;
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      if (this.activeModal) {
        this.renderModalContent(save);
      }
    }
    updateWizard(stepIndex) {
      this.clearHighlight();
      if (stepIndex < 0 || stepIndex >= WIZARD_STEPS.length) {
        this.wizardCard.classList.add("hidden");
        return;
      }
      const step = WIZARD_STEPS[stepIndex];
      this.wizardCard.classList.remove("hidden");
      this.wizardStepTag.textContent = `STEP ${stepIndex + 1} OF ${WIZARD_STEPS.length}`;
      this.wizardTitle.textContent = step.title;
      this.wizardBody.textContent = step.body;
      this.wizardHint.textContent = step.hint;
      this.btnWizardNext.textContent = stepIndex === WIZARD_STEPS.length - 1 ? "Finish Tour" : "Next";
      const isPortraitPhone = window.innerWidth <= 600 && window.innerHeight > window.innerWidth;
      if (!isPortraitPhone) {
        const topRect = this.topBar.getBoundingClientRect();
        this.wizardCard.style.top = `${Math.max(54, Math.ceil(topRect.bottom + 8))}px`;
      } else {
        this.wizardCard.style.top = "";
      }
      if (step.highlightSelector) {
        const target = document.querySelector(step.highlightSelector);
        if (target) {
          target.classList.add("wizard-highlight");
          this.highlightedEl = target;
        }
      }
    }
    clearHighlight() {
      if (this.highlightedEl) {
        this.highlightedEl.classList.remove("wizard-highlight");
        this.highlightedEl = null;
      }
    }
    showConceptPopup(trigger) {
      this.conceptTitle.textContent = trigger.title;
      this.conceptBody.textContent = trigger.body;
      this.conceptRealWorld.textContent = trigger.realWorld;
      this.conceptPopup.classList.remove("hidden");
    }
    hideConceptPopup() {
      this.conceptPopup.classList.add("hidden");
    }
    showToast(icon, title, subtitle) {
      this.toastIcon.textContent = icon;
      this.toastTitle.textContent = title;
      this.toastSub.textContent = subtitle;
      this.toastBanner.classList.remove("hidden");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.add("hidden");
        this.toastTimer = null;
      }, 3400);
    }
    openModal(kind, save) {
      this.activeModal = kind;
      this.modalOverlay.classList.remove("hidden");
      if (save) {
        this.renderModalContent(save);
      } else {
        window.dispatchEvent(new CustomEvent("lab-refresh-modal"));
      }
    }
    closeModal() {
      this.activeModal = null;
      this.modalOverlay.classList.add("hidden");
    }
    renderModalContent(save) {
      if (!this.activeModal) return;
      if (this.activeModal === "missions") {
        this.modalTitle.textContent = "Lab Missions & Predictions";
        this.modalBody.innerHTML = "";
        for (const m of LAB_MISSIONS) {
          const done = save.completedMissions.includes(m.id);
          const picked = save.predictions[m.id];
          const card = document.createElement("div");
          card.className = `card-item ${done ? "unlocked" : ""}`;
          const head = document.createElement("div");
          head.className = "card-head";
          head.innerHTML = `
          <span class="card-title">${m.title}</span>
          <span class="status-pill ${done ? "done" : ""}">${done ? "COMPLETED \u2713" : `+${m.points} PTS`}</span>
        `;
          const desc = document.createElement("p");
          desc.className = "card-desc";
          desc.textContent = m.goalText;
          const predBox = document.createElement("div");
          predBox.className = "prediction-box";
          const q = document.createElement("div");
          q.className = "prediction-q";
          q.textContent = m.predictionQuestion;
          predBox.appendChild(q);
          const opts = document.createElement("div");
          opts.className = "prediction-opts";
          for (const opt of m.predictionOptions) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `btn-predict ${picked === opt.id ? "selected" : ""}`;
            let label = opt.label;
            if (done && picked === opt.id) {
              label += opt.correct ? " \u2713 Right!" : " (Surprising, right!)";
            }
            btn.textContent = label;
            btn.addEventListener("click", () => {
              this.cb.onSelectPrediction(m.id, opt.id);
            });
            opts.appendChild(btn);
          }
          predBox.appendChild(opts);
          card.appendChild(head);
          card.appendChild(desc);
          card.appendChild(predBox);
          this.modalBody.appendChild(card);
        }
        return;
      }
      if (this.activeModal === "encyclopedia") {
        this.modalTitle.textContent = "Quantum Optics Encyclopedia";
        this.modalBody.innerHTML = "";
        for (const entry of ENCYCLOPEDIA_ENTRIES) {
          const unlocked = save.unlockedEncyclopedia.includes(entry.id);
          const card = document.createElement("div");
          card.className = `card-item ${unlocked ? "unlocked" : "locked"}`;
          card.innerHTML = `
          <div class="card-head">
            <span class="card-title">${unlocked ? entry.title : "\u{1F512} Undiscovered Concept"}</span>
            <span class="status-pill ${unlocked ? "done" : ""}">${unlocked ? "UNLOCKED" : "LOCKED"}</span>
          </div>
          <p class="card-desc">${unlocked ? entry.explanation : "Experiment with the bench tools and Lab Missions to unlock this encyclopedia entry."}</p>
          ${unlocked ? `<div class="card-extra">${entry.realWorld}</div>` : ""}
        `;
          this.modalBody.appendChild(card);
        }
        return;
      }
      if (this.activeModal === "badges") {
        this.modalTitle.textContent = "Lab Badges & Research Awards";
        this.modalBody.innerHTML = "";
        const grid = document.createElement("div");
        grid.className = "badge-grid";
        for (const badge of LAB_BADGES) {
          const earned = save.unlockedBadges.includes(badge.id);
          const card = document.createElement("div");
          card.className = `badge-card ${earned ? "earned" : ""}`;
          card.innerHTML = `
          <div class="badge-icon">${earned ? badge.icon : "\u{1F512}"}</div>
          <div class="badge-name">${badge.name}</div>
          <div class="badge-req">${badge.description}</div>
        `;
          grid.appendChild(card);
        }
        this.modalBody.appendChild(grid);
      }
    }
  };

  // src/main.ts
  var MAX_RENDERED_HITS = 2600;
  var MAX_ACTIVE_PARTICLES = 180;
  var QuantumSlitLab = class {
    renderer;
    audio;
    ui;
    screen = "title";
    paused = false;
    time = 0;
    lastRafTime = 0;
    params = {
      particleType: "electron",
      momentumScale: 1,
      slitWidth: 1,
      slitSeparation: 1.2,
      wavelengthScale: 1,
      detectorOn: false,
      showTheoryCurve: true,
      streaming: false
    };
    dist;
    particles = [];
    hits = [];
    histogram = new Int32Array(HISTOGRAM_BINS);
    histogramMax = 1;
    totalScreenShots = 0;
    ripples = [];
    nextParticleId = 1;
    streamAccumulator = 0;
    burstQueue = 0;
    burstAccumulator = 0;
    muzzleFlash = 0;
    collapseFlash = 0;
    // Session experiment counters for missions/wizard
    electronWaveShots = 0;
    collapsedShots = 0;
    photonWaveShots = 0;
    atomShots = 0;
    opticsTuned = false;
    momentumTuned = false;
    tutorialStep = -1;
    save = structuredClone(DEFAULT_SAVE);
    unsubscribeAutoSave = null;
    constructor() {
      const canvas = document.getElementById("bench-canvas");
      this.renderer = new BenchRenderer(canvas);
      this.audio = new LabAudio();
      this.dist = buildDistribution(this.params);
      this.ui = new LabUI({
        onStart: () => this.startLab(),
        onParticleChange: (t) => this.setParticleType(t),
        onMomentumChange: (v) => this.setMomentum(v),
        onSlitWidthChange: (v) => this.setSlitWidth(v),
        onSlitSepChange: (v) => this.setSlitSeparation(v),
        onWavelengthChange: (v) => this.setWavelength(v),
        onFireOne: () => this.fireSingle(),
        onFireBurst: () => this.fireBurst(50),
        onToggleStream: () => this.toggleStream(),
        onClearScreen: () => this.clearScreen(true),
        onToggleDetector: () => this.setDetector(!this.params.detectorOn),
        onToggleTheory: (show) => {
          this.params.showTheoryCurve = show;
          this.audio.playUi();
          this.syncUI();
        },
        onToggleMute: () => {
          this.audio.toggleMute();
          this.syncUI();
        },
        onWizardNext: () => this.advanceWizard(),
        onWizardSkip: () => this.finishWizard(),
        onRestartTutorial: () => {
          this.audio.playUi();
          this.tutorialStep = 0;
          this.ui.updateWizard(this.tutorialStep);
        },
        onSelectPrediction: (missionId, optId) => {
          this.audio.playUi();
          this.save.predictions[missionId] = optId;
          this.persist();
          this.syncUI();
        },
        onPlayUiClick: () => this.audio.playUi()
      });
      this.seedTitleDemo();
      this.bindGlobalEvents();
      this.registerGameHandle();
      this.hydrateSave();
      void this.audio.preload();
      this.lastRafTime = performance.now();
      requestAnimationFrame((now) => this.loop(now));
    }
    async hydrateSave() {
      this.save = await loadLabSave();
      this.unsubscribeAutoSave = setupLabAutoSave(() => this.save);
      this.syncUI();
    }
    seedTitleDemo() {
      this.clearScreen(false);
      for (let i = 0; i < 320; i++) {
        this.recordHit(sampleLandingY(this.dist), false, "electron", true);
      }
    }
    bindGlobalEvents() {
      window.addEventListener("resize", () => this.renderer.resize());
      window.addEventListener("lab-refresh-modal", () => this.ui.renderModalContent(this.save));
      window.addEventListener("keydown", (e) => {
        if (this.screen !== "playing") {
          if (e.code === "Enter" || e.code === "Space") {
            e.preventDefault();
            this.startLab();
          }
          return;
        }
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        if (e.code === "Space") {
          e.preventDefault();
          this.fireSingle();
        } else if (e.code === "KeyB") {
          this.fireBurst(50);
        } else if (e.code === "KeyS") {
          this.toggleStream();
        } else if (e.code === "KeyD") {
          this.setDetector(!this.params.detectorOn);
        } else if (e.code === "KeyC") {
          this.clearScreen(true);
        }
      });
    }
    registerGameHandle() {
      const self = this;
      window.game = {
        get state() {
          const { displayNm } = computeEffectiveWavelength(self.params);
          return {
            screen: self.screen,
            score: self.save.score,
            lives: 1,
            shots: self.totalScreenShots,
            detectorOn: self.params.detectorOn,
            particleType: self.params.particleType,
            effectiveLambdaNm: displayNm,
            badgesUnlocked: self.save.unlockedBadges.length,
            missionsCompleted: self.save.completedMissions.length,
            tutorialStep: self.tutorialStep,
            streaming: self.params.streaming,
            player: { x: 0, y: 0 }
          };
        },
        sim(seconds) {
          const dt = 1 / 60;
          const steps = Math.max(1, Math.round(seconds / dt));
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
          self.renderFrame();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        fireBurst(count = 50) {
          self.fireBurst(count);
        },
        setDetector(on) {
          self.setDetector(on);
        }
      };
    }
    startLab() {
      if (this.screen === "playing") return;
      this.screen = "playing";
      this.audio.unlockAndStartBgm();
      this.audio.playUi();
      this.ui.showGameplay();
      this.clearScreen(false);
      this.renderer.resize();
      if (!this.save.tutorialCompleted) {
        this.tutorialStep = 0;
        this.ui.updateWizard(0);
      } else {
        this.tutorialStep = -1;
        this.ui.updateWizard(-1);
      }
      this.syncUI();
    }
    setParticleType(type) {
      if (this.params.particleType === type) return;
      this.audio.unlockAndStartBgm();
      this.audio.playUi();
      this.params.particleType = type;
      this.rebuildPhysics(true);
      if (type === "atom") {
        this.triggerConcept("atom_selected");
      }
      this.syncUI();
    }
    setMomentum(val) {
      this.params.momentumScale = val;
      this.momentumTuned = true;
      this.rebuildPhysics(false);
      if (this.tutorialStep === 2) {
        this.advanceWizard();
      }
      this.syncUI();
    }
    setSlitWidth(val) {
      this.params.slitWidth = val;
      this.opticsTuned = true;
      this.rebuildPhysics(false);
      this.triggerConcept("optics_tuned");
      if (this.tutorialStep === 2) {
        this.advanceWizard();
      }
      this.syncUI();
    }
    setSlitSeparation(val) {
      this.params.slitSeparation = val;
      this.opticsTuned = true;
      this.rebuildPhysics(false);
      this.triggerConcept("optics_tuned");
      if (this.tutorialStep === 2) {
        this.advanceWizard();
      }
      this.syncUI();
    }
    setWavelength(val) {
      this.params.wavelengthScale = val;
      this.opticsTuned = true;
      this.rebuildPhysics(false);
      this.triggerConcept("optics_tuned");
      if (this.tutorialStep === 2) {
        this.advanceWizard();
      }
      this.syncUI();
    }
    setDetector(on) {
      if (this.params.detectorOn === on) return;
      this.audio.unlockAndStartBgm();
      this.params.detectorOn = on;
      this.audio.playDetector(on);
      this.collapseFlash = 1;
      this.clearScreen(false);
      this.rebuildPhysics(false);
      if (on) {
        this.triggerConcept("detector_activated");
        if (this.tutorialStep === 3) {
          this.advanceWizard();
        }
        if (!this.params.streaming) {
          this.burstQueue += 24;
        }
      }
      this.syncUI();
    }
    rebuildPhysics(clearDots) {
      this.dist = buildDistribution(this.params);
      if (clearDots) {
        this.clearScreen(false);
      }
    }
    fireSingle() {
      this.audio.unlockAndStartBgm();
      this.spawnParticle();
      this.audio.playFire();
      this.muzzleFlash = 1;
      if (this.tutorialStep === 0) {
        this.advanceWizard();
      }
    }
    fireBurst(count = 50) {
      this.audio.unlockAndStartBgm();
      this.burstQueue = Math.min(400, this.burstQueue + count);
      this.audio.playBurst();
      this.muzzleFlash = 1;
    }
    toggleStream() {
      this.audio.unlockAndStartBgm();
      this.params.streaming = !this.params.streaming;
      this.audio.playUi();
      this.syncUI();
    }
    clearScreen(withAudio) {
      this.hits = [];
      this.histogram.fill(0);
      this.histogramMax = 1;
      this.totalScreenShots = 0;
      this.particles = [];
      this.burstQueue = 0;
      if (withAudio) {
        this.audio.playClear();
      }
      this.syncUI();
    }
    spawnParticle() {
      if (this.particles.length >= MAX_ACTIVE_PARTICLES) {
        const oldest = this.particles.shift();
        if (oldest) {
          this.recordHit(oldest.targetY, oldest.collapsed, oldest.type, false);
        }
      }
      const targetY = sampleLandingY(this.dist);
      const slitIndex = this.params.detectorOn ? targetY < 0 ? 0 : 1 : Math.random() < 0.5 ? 0 : 1;
      this.particles.push({
        id: this.nextParticleId++,
        progress: 0,
        targetY,
        slitIndex,
        collapsed: this.params.detectorOn,
        speed: 1.7 + Math.random() * 0.45,
        type: this.params.particleType,
        preSlitOffset: (Math.random() - 0.5) * 1.4
      });
      if (this.ripples.length < 10) {
        this.ripples.push({
          originX: 0,
          originY: 0,
          radius: 0.01,
          alpha: 0.42,
          collapsed: this.params.detectorOn
        });
      }
    }
    recordHit(y, collapsed, type, silent) {
      this.totalScreenShots++;
      if (!silent) {
        this.save.totalShotsLifetime++;
      }
      this.hits.push({
        y,
        xJitter: (Math.random() - 0.5) * 2,
        collapsed,
        type,
        age: silent ? 1 : 0
      });
      if (this.hits.length > MAX_RENDERED_HITS) {
        this.hits.shift();
      }
      const bin = Math.max(0, Math.min(HISTOGRAM_BINS - 1, Math.floor((y + 1) * 0.5 * HISTOGRAM_BINS)));
      this.histogram[bin]++;
      if (this.histogram[bin] > this.histogramMax) {
        this.histogramMax = this.histogram[bin];
      }
      if (!silent) {
        this.audio.playHit(collapsed);
        if (collapsed) {
          this.collapsedShots++;
        } else {
          if (type === "electron") this.electronWaveShots++;
          if (type === "photon") this.photonWaveShots++;
        }
        if (type === "atom") this.atomShots++;
        if (!collapsed && this.totalScreenShots >= 65) {
          this.triggerConcept("interference_seen");
        }
        if (this.tutorialStep === 1 && this.totalScreenShots >= 80) {
          this.advanceWizard();
        }
        this.evaluateProgress();
      }
    }
    triggerConcept(key) {
      const trigger = CONCEPT_TRIGGERS[key];
      if (!trigger) return;
      this.unlockEncyclopediaEntry(trigger.entryId, false);
      if (this.save.seenConcepts.includes(key)) return;
      this.save.seenConcepts.push(key);
      this.ui.showConceptPopup(trigger);
      this.persist();
    }
    unlockEncyclopediaEntry(entryId, showToast) {
      if (this.save.unlockedEncyclopedia.includes(entryId)) return;
      this.save.unlockedEncyclopedia.push(entryId);
      const entry = ENCYCLOPEDIA_ENTRIES.find((e) => e.id === entryId);
      if (showToast && entry) {
        this.audio.playUnlock();
        this.ui.showToast("\u{1F4D6}", "Encyclopedia Unlocked", entry.title);
      }
      this.checkScholarBadge();
      this.persist();
    }
    unlockBadge(badgeId) {
      if (this.save.unlockedBadges.includes(badgeId)) return;
      this.save.unlockedBadges.push(badgeId);
      const badge = LAB_BADGES.find((b) => b.id === badgeId);
      if (badge) {
        this.save.score += badge.points;
        this.audio.playUnlock();
        this.ui.showToast(badge.icon, "Lab Badge Earned!", `${badge.name} (+${badge.points})`);
      }
      this.persist();
    }
    completeMission(missionId) {
      if (this.save.completedMissions.includes(missionId)) return;
      const mission = LAB_MISSIONS.find((m) => m.id === missionId);
      if (!mission) return;
      this.save.completedMissions.push(missionId);
      this.save.score += 50;
      for (const eid of mission.encyclopediaIds) {
        this.unlockEncyclopediaEntry(eid, false);
      }
      this.unlockBadge(mission.badgeId);
      this.persist();
    }
    checkScholarBadge() {
      if (this.save.unlockedEncyclopedia.length >= ENCYCLOPEDIA_ENTRIES.length) {
        this.unlockBadge("badge_scholar");
      }
    }
    evaluateProgress() {
      if (this.electronWaveShots >= 150) {
        this.completeMission("mission_wave");
      }
      if (this.collapsedShots >= 120) {
        this.completeMission("mission_collapse");
      }
      if (this.photonWaveShots >= 100 && (this.opticsTuned || this.params.wavelengthScale !== 1)) {
        this.completeMission("mission_photon");
      }
      if (this.atomShots >= 100 && (this.momentumTuned || this.params.momentumScale !== 1)) {
        this.completeMission("mission_atom");
      }
      if (this.totalScreenShots >= 1e3) {
        this.completeMission("mission_thousand");
      }
    }
    advanceWizard() {
      this.audio.playUi();
      if (this.tutorialStep < 0) return;
      this.tutorialStep++;
      if (this.tutorialStep >= WIZARD_STEPS.length) {
        this.finishWizard();
      } else {
        this.ui.updateWizard(this.tutorialStep);
      }
    }
    finishWizard() {
      this.tutorialStep = -1;
      this.save.tutorialCompleted = true;
      this.ui.updateWizard(-1);
      this.persist();
    }
    persist() {
      void persistLabSave(this.save);
    }
    syncUI() {
      this.ui.syncControls(this.params, this.totalScreenShots, this.save, this.audio.isMuted());
    }
    step(dt) {
      this.time += dt;
      this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 4.5);
      this.collapseFlash = Math.max(0, this.collapseFlash - dt * 2.2);
      if (this.screen === "title") {
        this.streamAccumulator += dt * 18;
        while (this.streamAccumulator >= 1) {
          this.streamAccumulator -= 1;
          this.spawnParticle();
        }
      } else {
        if (this.burstQueue > 0) {
          this.burstAccumulator += dt * 85;
          while (this.burstAccumulator >= 1 && this.burstQueue > 0) {
            this.burstAccumulator -= 1;
            this.burstQueue--;
            this.spawnParticle();
            this.muzzleFlash = 0.65;
          }
        }
        if (this.params.streaming) {
          this.streamAccumulator += dt * 48;
          while (this.streamAccumulator >= 1) {
            this.streamAccumulator -= 1;
            this.spawnParticle();
            this.muzzleFlash = 0.5;
          }
        }
      }
      let landedAny = false;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.progress += p.speed * dt;
        if (p.progress >= 1) {
          this.particles.splice(i, 1);
          this.recordHit(p.targetY, p.collapsed, p.type, this.screen === "title");
          landedAny = true;
        }
      }
      for (let i = Math.max(0, this.hits.length - 120); i < this.hits.length; i++) {
        if (this.hits[i].age < 1) {
          this.hits[i].age += dt;
        }
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += dt * 0.42;
        r.alpha -= dt * 0.9;
        if (r.alpha <= 0) {
          this.ripples.splice(i, 1);
        }
      }
      if (landedAny && this.screen === "playing") {
        this.syncUI();
      }
    }
    renderFrame() {
      const safe = this.ui.getSafeBenchBounds();
      this.renderer.render({
        params: this.params,
        dist: this.dist,
        particles: this.particles,
        hits: this.hits,
        histogram: this.histogram,
        histogramMax: this.histogramMax,
        ripples: this.ripples,
        time: this.time,
        muzzleFlash: this.muzzleFlash,
        collapseFlash: this.collapseFlash,
        isTitleDemo: this.screen === "title",
        safeTop: safe.top,
        safeBottom: safe.bottom
      });
    }
    loop(now) {
      const rawDt = Math.min(0.05, Math.max(0, (now - this.lastRafTime) / 1e3));
      this.lastRafTime = now;
      if (!this.paused) {
        this.step(rawDt);
      }
      this.renderFrame();
      requestAnimationFrame((t) => this.loop(t));
    }
  };
  document.fonts.ready.finally(() => {
    new QuantumSlitLab();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29udGVudC50cyIsICIuLi9zcmMvcGh5c2ljcy50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBMYWJBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNTUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3F1YW50dW1fc2xpdF9sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAyOCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vbGFiX2FtYmllbnQubXAzJyxcbiAgICAgIGZpcmU6ICdhc3NldHMvYXVkaW8vc2Z4X2ZpcmUud2F2JyxcbiAgICAgIGhpdDogJ2Fzc2V0cy9hdWRpby9zZnhfaGl0LndhdicsXG4gICAgICBidXJzdDogJ2Fzc2V0cy9hdWRpby9zZnhfYnVyc3Qud2F2JyxcbiAgICAgIGRldGVjdG9yT246ICdhc3NldHMvYXVkaW8vc2Z4X2RldGVjdG9yX29uLndhdicsXG4gICAgICBkZXRlY3Rvck9mZjogJ2Fzc2V0cy9hdWRpby9zZnhfZGV0ZWN0b3Jfb2ZmLndhdicsXG4gICAgICB1bmxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VubG9jay53YXYnLFxuICAgICAgdWk6ICdhc3NldHMvYXVkaW8vc2Z4X3VpLndhdicsXG4gICAgICBjbGVhcjogJ2Fzc2V0cy9hdWRpby9zZnhfY2xlYXIud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5RmlyZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZmlyZScsIHsgdm9sdW1lOiAwLjQ1LCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiA0NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5SGl0KGNvbGxhcHNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdoaXQnLCB7XG4gICAgICB2b2x1bWU6IDAuMzUsXG4gICAgICByYXRlOiBjb2xsYXBzZWQgPyAwLjg0IDogMS4wNSxcbiAgICAgIGppdHRlcjogMC4xMixcbiAgICAgIG1pbkdhcE1zOiAzNixcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QnVyc3QoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2J1cnN0JywgeyB2b2x1bWU6IDAuNTUsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURldGVjdG9yKG9uOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngob24gPyAnZGV0ZWN0b3JPbicgOiAnZGV0ZWN0b3JPZmYnLCB7IHZvbHVtZTogMC42NSwgbWluR2FwTXM6IDgwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlVbmxvY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3VubG9jaycsIHsgdm9sdW1lOiAwLjcsIG1pbkdhcE1zOiAyMDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVpKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd1aScsIHsgdm9sdW1lOiAwLjQsIGppdHRlcjogMC4wNSwgbWluR2FwTXM6IDMwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGVhcigpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnY2xlYXInLCB7IHZvbHVtZTogMC41LCBtaW5HYXBNczogMTAwIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgRW5jeWNsb3BlZGlhRW50cnksIExhYkJhZGdlLCBMYWJNaXNzaW9uLCBXaXphcmRTdGVwIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBXSVpBUkRfU1RFUFM6IFdpemFyZFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAnc3RlcF9lbWl0JyxcbiAgICB0aXRsZTogJzEuIEZpcmUgYSBTaW5nbGUgUXVhbnR1bSBQYXJ0aWNsZScsXG4gICAgYm9keTogJ1RoaXMgZGFyayBvcHRpY3MgYmVuY2ggc2hvb3RzIG9uZSBlbGVjdHJvbiBhdCBhIHRpbWUgdGhyb3VnaCB0d28gbWljcm9zY29waWMgc2xpdHMuIFRhcCBcIkZpcmUgMVwiIChvciBwcmVzcyBTcGFjZSkgdG8gZmlyZSBhIHNpbmdsZSBlbGVjdHJvbiBhbmQgd2F0Y2ggaXQgbGFuZCBhcyBvbmUgdGlueSwgY3Jpc3AgZG90IG9uIHRoZSBwaG9zcGhvciBzY3JlZW4uJyxcbiAgICBoaW50OiAnQWN0aW9uOiBDbGljayBcIkZpcmUgMVwiIHRvIGxhdW5jaCBhbiBlbGVjdHJvbi4nLFxuICAgIGhpZ2hsaWdodFNlbGVjdG9yOiAnI2J0bi1maXJlLW9uZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZXBfcGF0dGVybicsXG4gICAgdGl0bGU6ICcyLiBXYXRjaCBXYXZlcyBCdWlsZCBEb3QgYnkgRG90JyxcbiAgICBib2R5OiAnT25lIGRvdCBsb29rcyByYW5kb21cdTIwMTRidXQgd2hhdCBoYXBwZW5zIGFmdGVyIDEwMCsgc2hvdHM/IFRhcCBcIkJ1cnN0IFx1MDBENzUwXCIgdHdpY2Ugb3IgdG9nZ2xlIFwiU3RyZWFtXCIgdG8gd2F0Y2ggZ2xvd2luZyBlbWVyYWxkIGludGVyZmVyZW5jZSBzdHJpcGVzIGFwcGVhciBvbiB0aGUgc2NyZWVuIGFuZCBvc2NpbGxvc2NvcGUhJyxcbiAgICBoaW50OiAnQWN0aW9uOiBSZWFjaCA4MCsgc2hvdHMgb24gdGhlIHNjcmVlbi4nLFxuICAgIGhpZ2hsaWdodFNlbGVjdG9yOiAnI2J0bi1maXJlLWJ1cnN0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RlcF9vcHRpY3MnLFxuICAgIHRpdGxlOiAnMy4gVHVuZSBTbGl0IFNwYWNpbmcgJiBXYXZlbGVuZ3RoJyxcbiAgICBib2R5OiAnSnVzdCBsaWtlIHdhdGVyIHJpcHBsZXMsIHdhdmUgc3RyaXBlcyBkZXBlbmQgb24gc2xpdCBzcGFjaW5nIGFuZCB3YXZlbGVuZ3RoLiBTbGlkZSBcIlNsaXQgU3BhY2luZ1wiIG9yIFwiV2F2ZWxlbmd0aFwiIHRvIHNlZSBob3cgdGhlIGVtZXJhbGQgaW50ZXJmZXJlbmNlIHBlYWtzIHNoaWZ0IGluIHJlYWwgdGltZS4nLFxuICAgIGhpbnQ6ICdBY3Rpb246IEFkanVzdCBTbGl0IFNwYWNpbmcsIFNsaXQgV2lkdGgsIG9yIFdhdmVsZW5ndGguJyxcbiAgICBoaWdobGlnaHRTZWxlY3RvcjogJy5ncm91cC1vcHRpY3MnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdGVwX2RldGVjdG9yJyxcbiAgICB0aXRsZTogJzQuIEZsaXAgdGhlIFdoaWNoLVNsaXQgRGV0ZWN0b3InLFxuICAgIGJvZHk6ICdOb3cgZm9yIHRoZSBiaWdnZXN0IG15c3RlcnkgaW4gcXVhbnR1bSBwaHlzaWNzISBUdXJuIE9OIHRoZSBcIldoaWNoLVNsaXQgRGV0ZWN0b3JcIiB0byBwZWVrIGF0IHdoaWNoIHNsaXQgZWFjaCBwYXJ0aWNsZSBwYXNzZXMgdGhyb3VnaC4gV2F0Y2ggdGhlIGludGVyZmVyZW5jZSBzdHJpcGVzIHZhbmlzaCBpbnN0YW50bHkgaW50byB0d28gc2ltcGxlIGJhbmRzIScsXG4gICAgaGludDogJ0FjdGlvbjogQ2xpY2sgdGhlIFdoaWNoLVNsaXQgRGV0ZWN0b3IgdG9nZ2xlLicsXG4gICAgaGlnaGxpZ2h0U2VsZWN0b3I6ICcjYnRuLWRldGVjdG9yJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RlcF9taXNzaW9ucycsXG4gICAgdGl0bGU6ICc1LiBSZWFkeSBmb3IgTGFiIE1pc3Npb25zIScsXG4gICAgYm9keTogJ0F3ZXNvbWUgd29yayEgT3BlbiBcIk1pc3Npb25zXCIgYW55dGltZSB0byBtYWtlIHByZWRpY3Rpb25zLCB0ZXN0IFBob3RvbnMgYW5kIEF0b21zLCBhbmQgdW5sb2NrIGFsbCA2IExhYiBCYWRnZXMgYW5kIFF1YW50dW0gRW5jeWNsb3BlZGlhIGVudHJpZXMuJyxcbiAgICBoaW50OiAnVGlwOiBDbGljayBcIkZpbmlzaCBUb3VyXCIgdG8gZXhwbG9yZSBmcmVlbHkuJyxcbiAgICBoaWdobGlnaHRTZWxlY3RvcjogJyNidG4tbWlzc2lvbnMnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEVOQ1lDTE9QRURJQV9FTlRSSUVTOiBFbmN5Y2xvcGVkaWFFbnRyeVtdID0gW1xuICB7XG4gICAgaWQ6ICdkdWFsaXR5JyxcbiAgICB0aXRsZTogJ1dhdmUtUGFydGljbGUgRHVhbGl0eScsXG4gICAgc2hvcnREZWY6ICdUaW55IHF1YW50dW0gb2JqZWN0cyB0cmF2ZWwgbGlrZSBzcHJlYWQtb3V0IHdhdmVzLCB5ZXQgbGFuZCBsaWtlIHRpbnkgcGFydGljbGVzLicsXG4gICAgZXhwbGFuYXRpb246XG4gICAgICAnRXZlcnkgZWxlY3Ryb24sIHBob3Rvbiwgb3IgYXRvbSBoaXRzIHRoZSBkZXRlY3RvciBzY3JlZW4gYXQgb25lIHNpbmdsZSBwaW5wb2ludCBzcG90XHUyMDE0bGlrZSBhIHRpbnkgbWFyYmxlLiBZZXQgd2hlbiBodW5kcmVkcyBvZiB0aGVtIHBhc3MgdGhyb3VnaCB0d28gc2xpdHMgd2l0aG91dCBiZWluZyB3YXRjaGVkLCB0aGVpciBsYW5kaW5nIHNwb3RzIGxpbmUgdXAgaW50byBicmlnaHQgYW5kIGRhcmsgd2F2ZSBzdHJpcGVzISBFdmVuIGEgc2luZ2xlIGVsZWN0cm9uIGludGVyZmVyZXMgd2l0aCBpdHNlbGYgYXMgYSBwcm9iYWJpbGl0eSB3YXZlLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1JlYWwtV29ybGQgVGVjaDogRWxlY3Ryb24gbWljcm9zY29wZXMgdXNlIHRoZSB3YXZlIG5hdHVyZSBvZiBlbGVjdHJvbnMgdG8gem9vbSBpbiAxLDAwMFx1MDBENyBjbG9zZXIgdGhhbiBvcmRpbmFyeSBsaWdodCBtaWNyb3Njb3BlcywgcmV2ZWFsaW5nIGluZGl2aWR1YWwgdmlydXNlcyBhbmQgYXRvbXMuJyxcbiAgICBkZWZhdWx0VW5sb2NrZWQ6IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ludGVyZmVyZW5jZScsXG4gICAgdGl0bGU6ICdJbnRlcmZlcmVuY2UgRnJpbmdlcycsXG4gICAgc2hvcnREZWY6ICdCcmlnaHQgc3RyaXBlcyB3aGVyZSB3YXZlcyBhZGQgdG9nZXRoZXIsIGFuZCBkYXJrIGdhcHMgd2hlcmUgd2F2ZXMgY2FuY2VsIG91dC4nLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ1doZW4gYSBxdWFudHVtIHdhdmUgcGFzc2VzIHRocm91Z2ggYm90aCBzbGl0cyBhdCBvbmNlLCB0d28gcmlwcGxlcyBzcHJlYWQgb3V0IG9uIHRoZSBmYXIgc2lkZS4gV2hlcmUgdHdvIHdhdmUgcGVha3MgbWVldCAoY29uc3RydWN0aXZlIGludGVyZmVyZW5jZSksIHBhcnRpY2xlcyBhcmUgdmVyeSBsaWtlbHkgdG8gbGFuZFx1MjAxNGZvcm1pbmcgYSBnbG93aW5nIGVtZXJhbGQgc3RyaXBlLiBXaGVyZSBhIHBlYWsgbWVldHMgYSB2YWxsZXkgKGRlc3RydWN0aXZlIGludGVyZmVyZW5jZSksIHRoZSB3YXZlcyBjYW5jZWwgYW5kIGFsbW9zdCBubyBwYXJ0aWNsZXMgbGFuZCEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSZWFsLVdvcmxkIFRlY2g6IExhc2VyIGludGVyZmVyb21ldGVycyAobGlrZSBMSUdPKSB1c2UgbGlnaHQgaW50ZXJmZXJlbmNlIGZyaW5nZXMgdG8gbWVhc3VyZSByaXBwbGVzIGluIHNwYWNlLXRpbWUgc21hbGxlciB0aGFuIHRoZSB3aWR0aCBvZiBhIHByb3Rvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb2xsYXBzZScsXG4gICAgdGl0bGU6ICdEZWNvaGVyZW5jZSAmIFdhdmUgQ29sbGFwc2UnLFxuICAgIHNob3J0RGVmOiAnTWVhc3VyaW5nIHdoaWNoIHNsaXQgYSBwYXJ0aWNsZSB1c2VzIGRlc3Ryb3lzIHRoZSBpbnRlcmZlcmVuY2Ugc3RyaXBlcy4nLFxuICAgIGV4cGxhbmF0aW9uOlxuICAgICAgJ1RvIGZpbmQgb3V0IHdoaWNoIHNsaXQgYW4gZWxlY3Ryb24gcGFzc2VkIHRocm91Z2gsIHRoZSBXaGljaC1TbGl0IERldGVjdG9yIGhhcyB0byBib3VuY2UgYSB0aW55IHByb2JlIHNpZ25hbCBvZmYgaXQuIFRoYXQgaW50ZXJhY3Rpb24gdGFuZ2xlcyB0aGUgZWxlY3Ryb24gd2l0aCB0aGUgZGV0ZWN0b3IgKGNhbGxlZCBkZWNvaGVyZW5jZSksIGNvbGxhcHNpbmcgaXRzIHNwcmVhZC1vdXQgd2F2ZSBpbnRvIGEgc2luZ2xlIHBhdGguIFdpdGggbm8gdHdvLXNsaXQgb3ZlcmxhcCBsZWZ0LCB0aGUgc3RyaXBlcyBkaXNhcHBlYXIgYW5kIG9ubHkgdHdvIHNpbXBsZSBiYW5kcyByZW1haW4hJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBUZWNoOiBRdWFudHVtIGNvbXB1dGVyIGVuZ2luZWVycyB3b3JrIGhhcmQgdG8gc2hpZWxkIHF1Yml0cyBmcm9tIHN0cmF5IGhlYXQgYW5kIHZpYnJhdGlvbnMgc28gdW53YW50ZWQgZGVjb2hlcmVuY2UgZG9lcyBub3QgZXJhc2UgdGhlaXIgcXVhbnR1bSBjYWxjdWxhdGlvbnMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnd2F2ZWxlbmd0aCcsXG4gICAgdGl0bGU6ICdXYXZlbGVuZ3RoICYgRnJpbmdlIFNwYWNpbmcnLFxuICAgIHNob3J0RGVmOiAnTG9uZ2VyIHdhdmVsZW5ndGhzIG9yIGNsb3NlciBzbGl0cyBzcHJlYWQgdGhlIGludGVyZmVyZW5jZSBzdHJpcGVzIGZhcnRoZXIgYXBhcnQuJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdUaGUgc3BhY2luZyBiZXR3ZWVuIGdsb3dpbmcgZnJpbmdlcyBkZXBlbmRzIG9uIHR3byBzaW1wbGUgcnVsZXM6IGEgbG9uZ2VyIHdhdmVsZW5ndGggc3RyZXRjaGVzIHRoZSBzdHJpcGVzIHdpZGVyIGFwYXJ0LCB3aGlsZSBtb3ZpbmcgdGhlIHR3byBzbGl0cyBmYXJ0aGVyIGFwYXJ0IHBhY2tzIHRoZSBzdHJpcGVzIGNsb3NlciB0b2dldGhlci4gTmFycm93aW5nIGVhY2ggc2xpdCBhbHNvIHdpZGVucyB0aGUgb3ZlcmFsbCBzcHJlYWQgb2YgdGhlIGJlYW0uJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBUZWNoOiBNaWNyb2NoaXAgZmFjdG9yaWVzIHVzZSB1bHRyYS1zaG9ydCBleHRyZW1lIHVsdHJhdmlvbGV0IChFVVYpIGxpZ2h0IHdhdmVsZW5ndGhzIHRvIGV0Y2ggYmlsbGlvbnMgb2YgbWljcm9zY29waWMgdHJhbnNpc3RvcnMgb250byBjb21wdXRlciBjaGlwcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkZWJyb2dsaWUnLFxuICAgIHRpdGxlOiAnZGUgQnJvZ2xpZSBNYXR0ZXIgV2F2ZXMnLFxuICAgIHNob3J0RGVmOiAnSGVhdmllciBvciBmYXN0ZXIgcGFydGljbGVzIGhhdmUgc2hvcnRlciB3YXZlbGVuZ3RocyB0aGFuIGxpZ2h0LCBzbG93IG9uZXMuJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdJbiAxOTI0LCBwaHlzaWNpc3RzIGRpc2NvdmVyZWQgdGhhdCBldmVuIHNvbGlkIG1hdHRlclx1MjAxNGxpa2UgZWxlY3Ryb25zIGFuZCB3aG9sZSBhdG9tc1x1MjAxNGhhcyBhIHdhdmVsZW5ndGggZXF1YWwgdG8gUGxhbmNrXHUyMDE5cyBjb25zdGFudCBkaXZpZGVkIGJ5IG1vbWVudHVtIChtYXNzIFx1MDBENyBzcGVlZCkuIEJlY2F1c2UgYXRvbXMgYXJlIHRob3VzYW5kcyBvZiB0aW1lcyBoZWF2aWVyIHRoYW4gZWxlY3Ryb25zLCB0aGVpciB3YXZlcyBhcmUgbXVjaCBzaG9ydGVyIGFuZCBwcm9kdWNlIHRpZ2h0bHkgcGFja2VkIHN0cmlwZXMhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBUZWNoOiBBdG9tIGludGVyZmVyb21ldGVycyB1c2UgdWx0cmFjb2xkIGNsb3VkcyBvZiBhdG9tcyB0byBidWlsZCBzdXBlci1hY2N1cmF0ZSBuYXZpZ2F0aW9uIHNlbnNvcnMgYW5kIG1lYXN1cmUgdGlueSBjaGFuZ2VzIGluIEVhcnRoXHUyMDE5cyBncmF2aXR5IHVuZGVyZ3JvdW5kLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0YXRpc3RpY3MnLFxuICAgIHRpdGxlOiAnUXVhbnR1bSBQcm9iYWJpbGl0eSAmIENvbnZlcmdlbmNlJyxcbiAgICBzaG9ydERlZjogJ0luZGl2aWR1YWwgc2hvdHMgYXJlIHVucHJlZGljdGFibGUsIHlldCAxLDAwMCsgc2hvdHMgcmV2ZWFsIGFuIGV4YWN0IG1hdGggY3VydmUuJyxcbiAgICBleHBsYW5hdGlvbjpcbiAgICAgICdRdWFudHVtIG1lY2hhbmljcyBjYW5ub3QgcHJlZGljdCB0aGUgZXhhY3QgcGl4ZWwgd2hlcmUgb25lIHNpbmdsZSBlbGVjdHJvbiB3aWxsIGhpdC4gSW5zdGVhZCwgaXQgcHJlZGljdHMgdGhlIGV4YWN0IHByb2JhYmlsaXR5IHdhdmUgY3VydmUuIEFmdGVyIGp1c3QgMTAgc2hvdHMgdGhlIHNjcmVlbiBsb29rcyBtZXNzeSwgYnV0IGFmdGVyIDEsMDAwIHNob3RzIHRoZSByZWFsIGhpc3RvZ3JhbSBsb2NrcyByaWdodCBvbnRvIHRoZSBzbW9vdGggdGhlb3JldGljYWwgY3VydmUhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbC1Xb3JsZCBUZWNoOiBRdWFudHVtIHJhbmRvbSBudW1iZXIgZ2VuZXJhdG9ycyB1c2Ugc2luZ2xlLXBob3RvbiBkZXRlY3Rpb25zIHRvIGNyZWF0ZSB0cnVseSB1bmJyZWFrYWJsZSBlbmNyeXB0aW9uIGtleXMgZm9yIGJhbmtpbmcgYW5kIGN5YmVyc2VjdXJpdHkuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBMQUJfQkFER0VTOiBMYWJCYWRnZVtdID0gW1xuICB7XG4gICAgaWQ6ICdiYWRnZV93YXZlJyxcbiAgICBuYW1lOiAnV2F2ZSBPYnNlcnZlcicsXG4gICAgaWNvbjogJ1x1RDgzQ1x1REYwQScsXG4gICAgZGVzY3JpcHRpb246ICdCdWlsZCBhIGNsZWFyIGludGVyZmVyZW5jZSBwYXR0ZXJuIHdpdGggMTUwKyBlbGVjdHJvbnMgKERldGVjdG9yIE9GRikuJyxcbiAgICBwb2ludHM6IDE1MCxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmFkZ2VfY29sbGFwc2UnLFxuICAgIG5hbWU6ICdRdWFudHVtIENvbGxhcHNlcicsXG4gICAgaWNvbjogJ1x1RDgzRFx1REM0MVx1RkUwRicsXG4gICAgZGVzY3JpcHRpb246ICdBY3RpdmF0ZSB0aGUgV2hpY2gtU2xpdCBEZXRlY3RvciBhbmQgcmVjb3JkIDEyMCsgY29sbGFwc2VkIGltcGFjdHMuJyxcbiAgICBwb2ludHM6IDE1MCxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmFkZ2VfcGhvdG9uJyxcbiAgICBuYW1lOiAnUGhvdG9uIFR1bmVyJyxcbiAgICBpY29uOiAnXHUyNzI4JyxcbiAgICBkZXNjcmlwdGlvbjogJ1N3aXRjaCB0byBQaG90b25zLCBhZGp1c3QgV2F2ZWxlbmd0aCBvciBTbGl0IFNwYWNpbmcsIGFuZCBmaXJlIDEwMCsgc2hvdHMuJyxcbiAgICBwb2ludHM6IDE1MCxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmFkZ2VfYXRvbScsXG4gICAgbmFtZTogJ01hdHRlci1XYXZlIE1hc3RlcicsXG4gICAgaWNvbjogJ1x1MjY5Qlx1RkUwRicsXG4gICAgZGVzY3JpcHRpb246ICdUZXN0IGhlYXZ5IEF0b21zLCB0dW5lIE1hc3MvU3BlZWQsIGFuZCBjb2xsZWN0IDEwMCsgYXRvbSBpbXBhY3RzLicsXG4gICAgcG9pbnRzOiAyMDAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2JhZGdlX3Rob3VzYW5kJyxcbiAgICBuYW1lOiAnMSwwMDAtU2hvdCBQaHlzaWNpc3QnLFxuICAgIGljb246ICdcdUQ4M0RcdUREMkMnLFxuICAgIGRlc2NyaXB0aW9uOiAnQWNjdW11bGF0ZSAxLDAwMCsgcGFydGljbGVzIG9uIHRoZSBwaG9zcGhvciBzY3JlZW4gaW4gYSBzaW5nbGUgZXhwZXJpbWVudC4nLFxuICAgIHBvaW50czogMjUwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdiYWRnZV9zY2hvbGFyJyxcbiAgICBuYW1lOiAnUXVhbnR1bSBTY2hvbGFyJyxcbiAgICBpY29uOiAnXHVEODNDXHVERjkzJyxcbiAgICBkZXNjcmlwdGlvbjogJ1VubG9jayBhbGwgNiBRdWFudHVtIEVuY3ljbG9wZWRpYSBlbnRyaWVzLicsXG4gICAgcG9pbnRzOiAzMDAsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgTEFCX01JU1NJT05TOiBMYWJNaXNzaW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ21pc3Npb25fd2F2ZScsXG4gICAgdGl0bGU6ICdNaXNzaW9uIDE6IFNpbmdsZS1FbGVjdHJvbiBJbnRlcmZlcmVuY2UnLFxuICAgIGdvYWxUZXh0OiAnTWFrZSBhIHByZWRpY3Rpb24sIHRoZW4gZmlyZSAxNTArIEVsZWN0cm9ucyB3aXRoIHRoZSBXaGljaC1TbGl0IERldGVjdG9yIE9GRi4nLFxuICAgIHByZWRpY3Rpb25RdWVzdGlvbjogJ1ByZWRpY3Q6IFdoZW4gMTUwIGVsZWN0cm9ucyBwYXNzIHRocm91Z2ggdHdvIHNsaXRzIG9uZSBieSBvbmUsIHdoYXQgcGF0dGVybiB3aWxsIGFwcGVhcj8nLFxuICAgIHByZWRpY3Rpb25PcHRpb25zOiBbXG4gICAgICB7IGlkOiAndHdvX2JhbmRzJywgbGFiZWw6ICdUd28gc2ltcGxlIGJhbmRzIGJlaGluZCB0aGUgc2xpdHMnLCBjb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgeyBpZDogJ3N0cmlwZXMnLCBsYWJlbDogJ011bHRpcGxlIGJyaWdodCAmIGRhcmsgd2F2ZSBzdHJpcGVzJywgY29ycmVjdDogdHJ1ZSB9LFxuICAgIF0sXG4gICAgYmFkZ2VJZDogJ2JhZGdlX3dhdmUnLFxuICAgIGVuY3ljbG9wZWRpYUlkczogWydkdWFsaXR5JywgJ2ludGVyZmVyZW5jZSddLFxuICAgIHBvaW50czogMTUwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtaXNzaW9uX2NvbGxhcHNlJyxcbiAgICB0aXRsZTogJ01pc3Npb24gMjogVGhlIE9ic2VydmVyIEVmZmVjdCcsXG4gICAgZ29hbFRleHQ6ICdQcmVkaWN0IHdoYXQgaGFwcGVucyB3aGVuIHlvdSB3YXRjaCB0aGUgc2xpdHMsIHRoZW4gdHVybiBEZXRlY3RvciBPTiBhbmQgZmlyZSAxMjArIHNob3RzLicsXG4gICAgcHJlZGljdGlvblF1ZXN0aW9uOiAnUHJlZGljdDogV2hhdCBoYXBwZW5zIHRvIHRoZSBwYXR0ZXJuIHdoZW4gdGhlIFdoaWNoLVNsaXQgRGV0ZWN0b3IgaXMgdHVybmVkIE9OPycsXG4gICAgcHJlZGljdGlvbk9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICd2YW5pc2gnLCBsYWJlbDogJ1N0cmlwZXMgdmFuaXNoIGludG8gdHdvIHNpbXBsZSBiYW5kcycsIGNvcnJlY3Q6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdicmlnaHRlcicsIGxhYmVsOiAnU3RyaXBlcyBnZXQgZXZlbiBicmlnaHRlciBhbmQgc2hhcnBlcicsIGNvcnJlY3Q6IGZhbHNlIH0sXG4gICAgXSxcbiAgICBiYWRnZUlkOiAnYmFkZ2VfY29sbGFwc2UnLFxuICAgIGVuY3ljbG9wZWRpYUlkczogWydjb2xsYXBzZSddLFxuICAgIHBvaW50czogMTUwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtaXNzaW9uX3Bob3RvbicsXG4gICAgdGl0bGU6ICdNaXNzaW9uIDM6IFR1bmluZyBMaWdodCBXYXZlcycsXG4gICAgZ29hbFRleHQ6ICdTZWxlY3QgUGhvdG9ucywgYWRqdXN0IFNsaXQgU3BhY2luZyBvciBXYXZlbGVuZ3RoLCBhbmQgZmlyZSAxMDArIHBob3RvbnMgd2l0aCBEZXRlY3RvciBPRkYuJyxcbiAgICBwcmVkaWN0aW9uUXVlc3Rpb246ICdQcmVkaWN0OiBJbmNyZWFzaW5nIHRoZSBXYXZlbGVuZ3RoIG1ha2VzIHRoZSBpbnRlcmZlcmVuY2Ugc3RyaXBlcy4uLicsXG4gICAgcHJlZGljdGlvbk9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICd3aWRlcicsIGxhYmVsOiAnU3ByZWFkIHdpZGVyIGFwYXJ0JywgY29ycmVjdDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ25hcnJvd2VyJywgbGFiZWw6ICdTcXVlZXplIGNsb3NlciB0b2dldGhlcicsIGNvcnJlY3Q6IGZhbHNlIH0sXG4gICAgXSxcbiAgICBiYWRnZUlkOiAnYmFkZ2VfcGhvdG9uJyxcbiAgICBlbmN5Y2xvcGVkaWFJZHM6IFsnd2F2ZWxlbmd0aCddLFxuICAgIHBvaW50czogMTUwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtaXNzaW9uX2F0b20nLFxuICAgIHRpdGxlOiAnTWlzc2lvbiA0OiBIZWF2eSBBdG9tIE1hdHRlciBXYXZlcycsXG4gICAgZ29hbFRleHQ6ICdTZWxlY3QgQXRvbXMsIGFkanVzdCB0aGUgTWFzcy9TcGVlZCBzbGlkZXIsIGFuZCByZWNvcmQgMTAwKyBhdG9tIGltcGFjdHMuJyxcbiAgICBwcmVkaWN0aW9uUXVlc3Rpb246ICdQcmVkaWN0OiBDb21wYXJlZCB0byBsaWdodCBlbGVjdHJvbnMsIGhlYXZpZXIgYXRvbXMgaGF2ZS4uLicsXG4gICAgcHJlZGljdGlvbk9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdzaG9ydGVyJywgbGFiZWw6ICdTaG9ydGVyIHdhdmVsZW5ndGhzICYgdGlnaHRlciBzdHJpcGVzJywgY29ycmVjdDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2xvbmdlcicsIGxhYmVsOiAnTG9uZ2VyIHdhdmVsZW5ndGhzICYgd2lkZXIgc3RyaXBlcycsIGNvcnJlY3Q6IGZhbHNlIH0sXG4gICAgXSxcbiAgICBiYWRnZUlkOiAnYmFkZ2VfYXRvbScsXG4gICAgZW5jeWNsb3BlZGlhSWRzOiBbJ2RlYnJvZ2xpZSddLFxuICAgIHBvaW50czogMjAwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtaXNzaW9uX3Rob3VzYW5kJyxcbiAgICB0aXRsZTogJ01pc3Npb24gNTogMSwwMDAtU2hvdCBDb252ZXJnZW5jZScsXG4gICAgZ29hbFRleHQ6ICdVc2UgU3RyZWFtIG9yIEJ1cnN0IFx1MDBENzUwIHRvIGFjY3VtdWxhdGUgMSwwMDArIHNob3RzIG9uIHRoZSBzY3JlZW4gYXQgb25jZS4nLFxuICAgIHByZWRpY3Rpb25RdWVzdGlvbjogJ1ByZWRpY3Q6IEFzIHlvdSBhcHByb2FjaCAxLDAwMCBzaG90cywgdGhlIGphZ2dlZCBoaXN0b2dyYW0gd2lsbC4uLicsXG4gICAgcHJlZGljdGlvbk9wdGlvbnM6IFtcbiAgICAgIHsgaWQ6ICdtYXRjaCcsIGxhYmVsOiAnU21vb3RoIG91dCB0byBtYXRjaCB0aGUgd2F2ZSBjdXJ2ZScsIGNvcnJlY3Q6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdyYW5kb20nLCBsYWJlbDogJ1N0YXkgY29tcGxldGVseSByYW5kb20gd2l0aCBubyBzaGFwZScsIGNvcnJlY3Q6IGZhbHNlIH0sXG4gICAgXSxcbiAgICBiYWRnZUlkOiAnYmFkZ2VfdGhvdXNhbmQnLFxuICAgIGVuY3ljbG9wZWRpYUlkczogWydzdGF0aXN0aWNzJ10sXG4gICAgcG9pbnRzOiAyNTAsXG4gIH0sXG5dO1xuXG5leHBvcnQgaW50ZXJmYWNlIENvbmNlcHRUcmlnZ2VyIHtcbiAgaWQ6IHN0cmluZztcbiAgZW50cnlJZDogc3RyaW5nO1xuICB0aXRsZTogc3RyaW5nO1xuICBib2R5OiBzdHJpbmc7XG4gIHJlYWxXb3JsZDogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9UUklHR0VSUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdFRyaWdnZXI+ID0ge1xuICBpbnRlcmZlcmVuY2Vfc2Vlbjoge1xuICAgIGlkOiAnaW50ZXJmZXJlbmNlX3NlZW4nLFxuICAgIGVudHJ5SWQ6ICdpbnRlcmZlcmVuY2UnLFxuICAgIHRpdGxlOiAnSW50ZXJmZXJlbmNlIEZyaW5nZXMgRW1lcmdlZCEnLFxuICAgIGJvZHk6ICdFdmVuIHRob3VnaCBlYWNoIHBhcnRpY2xlIGxhbmRlZCBhcyBvbmUgdGlueSBkb3QsIHRvZ2V0aGVyIHRoZXkgZm9ybWVkIGdsb3dpbmcgZW1lcmFsZCBzdHJpcGVzISBFYWNoIHBhcnRpY2xlIHRyYXZlbGVkIGFzIGEgd2F2ZSB0aHJvdWdoIGJvdGggc2xpdHMgYXQgb25jZSwgYWRkaW5nIHVwIGluIGJyaWdodCB6b25lcyBhbmQgY2FuY2VsaW5nIG91dCBpbiBkYXJrIGdhcHMuJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIExpbms6IFNjaWVudGlzdHMgdXNlIHRoaXMgZXhhY3QgaW50ZXJmZXJlbmNlIGVmZmVjdCBpbiBMSUdPIHRvIGRldGVjdCBncmF2aXRhdGlvbmFsIHdhdmVzIGZyb20gY29sbGlkaW5nIGJsYWNrIGhvbGVzLicsXG4gIH0sXG4gIGRldGVjdG9yX2FjdGl2YXRlZDoge1xuICAgIGlkOiAnZGV0ZWN0b3JfYWN0aXZhdGVkJyxcbiAgICBlbnRyeUlkOiAnY29sbGFwc2UnLFxuICAgIHRpdGxlOiAnV2F2ZS1GdW5jdGlvbiBDb2xsYXBzZSAoRGVjb2hlcmVuY2UpIScsXG4gICAgYm9keTogJ1RoZSBhbWJlciBXaGljaC1TbGl0IERldGVjdG9yIGp1c3QgbWVhc3VyZWQgd2hpY2ggc2xpdCBlYWNoIHBhcnRpY2xlIGdvZXMgdGhyb3VnaC4gTWVhc3VyaW5nIGZvcmNlcyB0aGUgd2F2ZSB0byBjb2xsYXBzZSBpbnRvIGEgc2luZ2xlIHBhdGhcdTIwMTRzbyB0aGUgaW50ZXJmZXJlbmNlIHN0cmlwZXMgdmFuaXNoIGltbWVkaWF0ZWx5LCBsZWF2aW5nIG9ubHkgdHdvIHNpbXBsZSBiYW5kcyEnLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgTGluazogUHJldmVudGluZyB1bndhbnRlZCBkZWNvaGVyZW5jZSBpcyB0aGUgIzEgZW5naW5lZXJpbmcgY2hhbGxlbmdlIGluIGJ1aWxkaW5nIHF1YW50dW0gY29tcHV0ZXJzLicsXG4gIH0sXG4gIG9wdGljc190dW5lZDoge1xuICAgIGlkOiAnb3B0aWNzX3R1bmVkJyxcbiAgICBlbnRyeUlkOiAnd2F2ZWxlbmd0aCcsXG4gICAgdGl0bGU6ICdXYXZlbGVuZ3RoICYgU2xpdCBHZW9tZXRyeScsXG4gICAgYm9keTogJ0NoYW5naW5nIHNsaXQgc3BhY2luZyBvciB3YXZlbGVuZ3RoIHNoaWZ0cyB3aGVyZSB3YXZlIHBlYWtzIG92ZXJsYXAhIExvbmdlciB3YXZlbGVuZ3RocyBzcHJlYWQgdGhlIHN0cmlwZXMgZmFydGhlciBhcGFydCwgd2hpbGUgd2lkZXIgc2xpdCBzcGFjaW5nIHBhY2tzIHRoZW0gY2xvc2VyIHRvZ2V0aGVyLicsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBMaW5rOiBDaGlwbWFrZXJzIHVzZSB1bHRyYS1zaG9ydCB3YXZlbGVuZ3RocyBvZiBsaWdodCB0byBwcmludCBtaWNyb3Njb3BpYyBjaXJjdWl0cyBpbnNpZGUgcGhvbmVzIGFuZCBsYXB0b3BzLicsXG4gIH0sXG4gIGF0b21fc2VsZWN0ZWQ6IHtcbiAgICBpZDogJ2F0b21fc2VsZWN0ZWQnLFxuICAgIGVudHJ5SWQ6ICdkZWJyb2dsaWUnLFxuICAgIHRpdGxlOiAnZGUgQnJvZ2xpZSBNYXR0ZXIgV2F2ZXMnLFxuICAgIGJvZHk6ICdXaG9sZSBhdG9tcyBiZWhhdmUgbGlrZSB3YXZlcyB0b28hIEJlY2F1c2UgYXRvbXMgaGF2ZSBtdWNoIG1vcmUgbWFzcyB0aGFuIGVsZWN0cm9ucywgdGhlaXIgZGUgQnJvZ2xpZSB3YXZlbGVuZ3RoIGlzIHNob3J0ZXJcdTIwMTRjcmVhdGluZyB0aWdodGVyLCBmaW5lciBpbnRlcmZlcmVuY2Ugc3RyaXBlcy4gVHJ5IHNwZWVkaW5nIHRoZW0gdXAgd2l0aCB0aGUgTWFzcy9TcGVlZCBzbGlkZXIhJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIExpbms6IEF0b20gaW50ZXJmZXJvbWV0ZXJzIGhlbHAgc3VibWFyaW5lcyBhbmQgc3BhY2VjcmFmdCBuYXZpZ2F0ZSB3aXRoIHBpbnBvaW50IHByZWNpc2lvbiB3aXRob3V0IEdQUy4nLFxuICB9LFxufTtcbiIsICJpbXBvcnQgdHlwZSB7IFBhcnRpY2xlVHlwZSwgU2ltUGFyYW1zIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBISVNUT0dSQU1fQklOUyA9IDgwO1xuXG4vKipcbiAqIFJlbGF0aXZlIGJhc2Ugd2F2ZWxlbmd0aCBmYWN0b3IgcGVyIHBhcnRpY2xlIHR5cGUgc28gZWxlY3Ryb25zLCBwaG90b25zLFxuICogYW5kIGhlYXZpZXIgYXRvbXMgcHJvZHVjZSB2aXNpYmx5IGRpc3RpbmN0IGZyaW5nZSBzcGFjaW5ncyBvbiB0aGUgYmVuY2guXG4gKi9cbmNvbnN0IFBBUlRJQ0xFX0JBU0VfTEFNQkRBOiBSZWNvcmQ8UGFydGljbGVUeXBlLCBudW1iZXI+ID0ge1xuICBlbGVjdHJvbjogMS4wLFxuICBwaG90b246IDEuMjgsXG4gIGF0b206IDAuNjIsXG59O1xuXG4vKipcbiAqIENvbXB1dGVzIGVmZmVjdGl2ZSB3YXZlbGVuZ3RoIGluIHZpc3VhbCBiZW5jaCB1bml0cyAobm9ybWFsaXplZCBhcm91bmQgfjEuMClcbiAqIGFuZCBhIHJlYWxpc3RpYyBlZHVjYXRpb25hbCBuYW5vbWV0ZXIgcmVhZG91dC5cbiAqIEZvciBtYXR0ZXIgcGFydGljbGVzIChlbGVjdHJvbiwgYXRvbSksIGhpZ2hlciBtb21lbnR1bVNjYWxlIC0+IHNob3J0ZXIgZGUgQnJvZ2xpZSBcdTAzQkIgPSBoLyhtdikuXG4gKiBGb3IgcGhvdG9ucywgbW9tZW50dW1TY2FsZSByZXByZXNlbnRzIGZyZXF1ZW5jeS9lbmVyZ3kgLT4gaGlnaGVyIGVuZXJneSAtPiBzaG9ydGVyIFx1MDNCQi5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVFZmZlY3RpdmVXYXZlbGVuZ3RoKHBhcmFtczogU2ltUGFyYW1zKToge1xuICB2aXN1YWxMYW1iZGE6IG51bWJlcjtcbiAgZGlzcGxheU5tOiBudW1iZXI7XG4gIHVuaXRMYWJlbDogc3RyaW5nO1xufSB7XG4gIGNvbnN0IGJhc2UgPSBQQVJUSUNMRV9CQVNFX0xBTUJEQVtwYXJhbXMucGFydGljbGVUeXBlXTtcbiAgY29uc3QgdmlzdWFsTGFtYmRhID0gKGJhc2UgKiBwYXJhbXMud2F2ZWxlbmd0aFNjYWxlKSAvIE1hdGgubWF4KDAuMzUsIHBhcmFtcy5tb21lbnR1bVNjYWxlKTtcblxuICBpZiAocGFyYW1zLnBhcnRpY2xlVHlwZSA9PT0gJ3Bob3RvbicpIHtcbiAgICAvLyBWaXNpYmxlL25lYXItVVYgb3B0aWNhbCByYW5nZSB+Mzgwbm0gLSA3MjBubVxuICAgIGNvbnN0IG5tID0gTWF0aC5yb3VuZCg1MjAgKiAodmlzdWFsTGFtYmRhIC8gMS4yOCkpO1xuICAgIHJldHVybiB7IHZpc3VhbExhbWJkYSwgZGlzcGxheU5tOiBNYXRoLm1heCgyMjAsIE1hdGgubWluKDk1MCwgbm0pKSwgdW5pdExhYmVsOiAnbm0nIH07XG4gIH1cbiAgaWYgKHBhcmFtcy5wYXJ0aWNsZVR5cGUgPT09ICdhdG9tJykge1xuICAgIC8vIFVsdHJhY29sZCBoZWxpdW0gYXRvbSBkZSBCcm9nbGllIHdhdmVsZW5ndGggaW4gcGljb21ldGVycyAoMC4wMSAtIDAuMTUgbm0pXG4gICAgY29uc3QgcG0gPSArKDYwICogKHZpc3VhbExhbWJkYSAvIDAuNjIpKS50b0ZpeGVkKDEpO1xuICAgIHJldHVybiB7IHZpc3VhbExhbWJkYSwgZGlzcGxheU5tOiBwbSwgdW5pdExhYmVsOiAncG0nIH07XG4gIH1cbiAgLy8gRWxlY3Ryb24gZGUgQnJvZ2xpZSB3YXZlbGVuZ3RoIH4wLjA1IC0gMC4zMCBubSAoc2NhbGVkIG5pY2VseSBmb3IgSy0xMiByZWFkYWJpbGl0eSlcbiAgY29uc3Qgbm0gPSArKDAuMTIgKiB2aXN1YWxMYW1iZGEpLnRvRml4ZWQoMyk7XG4gIHJldHVybiB7IHZpc3VhbExhbWJkYSwgZGlzcGxheU5tOiBubSwgdW5pdExhYmVsOiAnbm0nIH07XG59XG5cbmZ1bmN0aW9uIHNpbmMoeDogbnVtYmVyKTogbnVtYmVyIHtcbiAgaWYgKE1hdGguYWJzKHgpIDwgMWUtNikgcmV0dXJuIDEuMDtcbiAgcmV0dXJuIE1hdGguc2luKHgpIC8geDtcbn1cblxuLyoqXG4gKiBFdmFsdWF0ZXMgdW5ub3JtYWxpemVkIHF1YW50dW0gcHJvYmFiaWxpdHkgZGVuc2l0eSBQKHkpIGZvciB5IGluIFstMSwgMV0uXG4gKiAtIFdoZW4gZGV0ZWN0b3JPbiBpcyBGQUxTRTogVHJ1ZSBkb3VibGUtc2xpdCB3YXZlIGludGVyZmVyZW5jZTpcbiAqICAgICBJKHkpID0gY29zXjIocGkgKiBkICogc2luKHRoZXRhKSAvIGxhbWJkYSkgKiBzaW5jXjIocGkgKiBhICogc2luKHRoZXRhKSAvIGxhbWJkYSlcbiAqIC0gV2hlbiBkZXRlY3Rvck9uIGlzIFRSVUU6IFdhdmUtZnVuY3Rpb24gY29sbGFwc2UgKGRlY29oZXJlbmNlKTpcbiAqICAgICBUd28gY2xhc3NpY2FsIHNpbmdsZS1zbGl0IEdhdXNzaWFuL2RpZmZyYWN0aW9uIGJhbmRzIGNlbnRlcmVkIGF0ICsvLSBzbGl0T2Zmc2V0LlxuICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVQcm9iYWJpbGl0eURlbnNpdHkoeTogbnVtYmVyLCBwYXJhbXM6IFNpbVBhcmFtcyk6IG51bWJlciB7XG4gIGNvbnN0IHsgdmlzdWFsTGFtYmRhIH0gPSBjb21wdXRlRWZmZWN0aXZlV2F2ZWxlbmd0aChwYXJhbXMpO1xuICBjb25zdCBsYW1iZGEgPSBNYXRoLm1heCgwLjIyLCB2aXN1YWxMYW1iZGEpO1xuXG4gIGlmIChwYXJhbXMuZGV0ZWN0b3JPbikge1xuICAgIC8vIFR3byBkaXN0aW5jdCBjbGFzc2ljYWwgYmFuZHMgYWxpZ25lZCB3aXRoIHRoZSB0d28gc2xpdHNcbiAgICBjb25zdCBiYW5kQ2VudGVyID0gMC4xNiAqIHBhcmFtcy5zbGl0U2VwYXJhdGlvbjtcbiAgICBjb25zdCBiYW5kU2lnbWEgPSAwLjA4NSArIDAuMDQ1ICogcGFyYW1zLnNsaXRXaWR0aCArIDAuMDMgKiBsYW1iZGE7XG4gICAgY29uc3QgZzEgPSBNYXRoLmV4cCgtMC41ICogTWF0aC5wb3coKHkgLSBiYW5kQ2VudGVyKSAvIGJhbmRTaWdtYSwgMikpO1xuICAgIGNvbnN0IGcyID0gTWF0aC5leHAoLTAuNSAqIE1hdGgucG93KCh5ICsgYmFuZENlbnRlcikgLyBiYW5kU2lnbWEsIDIpKTtcbiAgICByZXR1cm4gMC41ICogKGcxICsgZzIpO1xuICB9XG5cbiAgLy8gV2F2ZSBpbnRlcmZlcmVuY2UgbW9kZTpcbiAgLy8gU2NhbGUgY29uc3RhbnRzIGNob3NlbiBzbyBkZWZhdWx0IHNldHRpbmdzIHNob3cgNS03IHVubWlzdGFrYWJsZSBnbG93aW5nIGVtZXJhbGQgZnJpbmdlc1xuICBjb25zdCBzaW5UaGV0YSA9IHkgKiAwLjY1O1xuICBjb25zdCBrID0gTWF0aC5QSSAvIChsYW1iZGEgKiAwLjI0KTtcbiAgY29uc3QgaW50ZXJmZXJlbmNlID0gTWF0aC5jb3MoayAqIHBhcmFtcy5zbGl0U2VwYXJhdGlvbiAqIHNpblRoZXRhKTtcbiAgY29uc3QgZGlmZnJhY3Rpb25BcmcgPSBrICogcGFyYW1zLnNsaXRXaWR0aCAqIDAuNDIgKiBzaW5UaGV0YTtcbiAgY29uc3QgZW52ZWxvcGUgPSBzaW5jKGRpZmZyYWN0aW9uQXJnKTtcbiAgLy8gU3VidGxlIGJyb2FkIEdhdXNzaWFuIHdpbmRvdyBzbyB0YWlscyBzdGF5IGNsZWFubHkgd2l0aGluIHRoZSBzY3JlZW5cbiAgY29uc3Qgd2luZG93RmFkZSA9IE1hdGguZXhwKC0xLjEgKiB5ICogeSk7XG4gIHJldHVybiBpbnRlcmZlcmVuY2UgKiBpbnRlcmZlcmVuY2UgKiBlbnZlbG9wZSAqIGVudmVsb3BlICogd2luZG93RmFkZTtcbn1cblxuLyoqXG4gKiBQcmVjb21wdXRlcyBhIG5vcm1hbGl6ZWQgcHJvYmFiaWxpdHkgY3VydmUgYW5kIGN1bXVsYXRpdmUgZGlzdHJpYnV0aW9uIGZ1bmN0aW9uIChDREYpXG4gKiBvdmVyIE4gYmlucyBpbiBbLTEsIDFdIGZvciBmYXN0LCBleGFjdCBpbnZlcnNlLUNERiBzYW1wbGluZyBhbmQgbGl2ZSBjdXJ2ZSByZW5kZXJpbmcuXG4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgRGlzdHJpYnV0aW9uQ2FjaGUge1xuICBiaW5zOiBudW1iZXI7XG4gIHBkZjogRmxvYXQzMkFycmF5OyAvLyBOb3JtYWxpemVkIHBlYWsgPSAxLjAgZm9yIGRpc3BsYXlcbiAgY2RmOiBGbG9hdDMyQXJyYXk7IC8vIEN1bXVsYXRpdmUgMC4uMSBmb3IgZXhhY3Qgc2FtcGxpbmdcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkRGlzdHJpYnV0aW9uKHBhcmFtczogU2ltUGFyYW1zLCBiaW5zID0gMjAwKTogRGlzdHJpYnV0aW9uQ2FjaGUge1xuICBjb25zdCBwZGYgPSBuZXcgRmxvYXQzMkFycmF5KGJpbnMpO1xuICBjb25zdCBjZGYgPSBuZXcgRmxvYXQzMkFycmF5KGJpbnMpO1xuICBsZXQgc3VtID0gMDtcbiAgbGV0IG1heFZhbCA9IDFlLTY7XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBiaW5zOyBpKyspIHtcbiAgICBjb25zdCB5ID0gLTEgKyAoMiAqIChpICsgMC41KSkgLyBiaW5zO1xuICAgIGNvbnN0IHZhbCA9IGV2YWx1YXRlUHJvYmFiaWxpdHlEZW5zaXR5KHksIHBhcmFtcyk7XG4gICAgcGRmW2ldID0gdmFsO1xuICAgIHN1bSArPSB2YWw7XG4gICAgaWYgKHZhbCA+IG1heFZhbCkgbWF4VmFsID0gdmFsO1xuICB9XG5cbiAgbGV0IHJ1bm5pbmcgPSAwO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGJpbnM7IGkrKykge1xuICAgIHJ1bm5pbmcgKz0gcGRmW2ldIC8gKHN1bSB8fCAxKTtcbiAgICBjZGZbaV0gPSBydW5uaW5nO1xuICAgIHBkZltpXSA9IHBkZltpXSAvIG1heFZhbDtcbiAgfVxuICBjZGZbYmlucyAtIDFdID0gMS4wO1xuXG4gIHJldHVybiB7IGJpbnMsIHBkZiwgY2RmIH07XG59XG5cbi8qKlxuICogU2FtcGxlcyBhIGxhbmRpbmcgcG9zaXRpb24geSBpbiBbLTEsIDFdIGZyb20gdGhlIHF1YW50dW0gcHJvYmFiaWxpdHkgZGlzdHJpYnV0aW9uLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2FtcGxlTGFuZGluZ1koZGlzdDogRGlzdHJpYnV0aW9uQ2FjaGUsIHJuZzogKCkgPT4gbnVtYmVyID0gTWF0aC5yYW5kb20pOiBudW1iZXIge1xuICBjb25zdCB1ID0gcm5nKCk7XG4gIGxldCBsbyA9IDA7XG4gIGxldCBoaSA9IGRpc3QuYmlucyAtIDE7XG4gIHdoaWxlIChsbyA8IGhpKSB7XG4gICAgY29uc3QgbWlkID0gKGxvICsgaGkpID4+IDE7XG4gICAgaWYgKGRpc3QuY2RmW21pZF0gPCB1KSB7XG4gICAgICBsbyA9IG1pZCArIDE7XG4gICAgfSBlbHNlIHtcbiAgICAgIGhpID0gbWlkO1xuICAgIH1cbiAgfVxuICBjb25zdCBiaW5XaWR0aCA9IDIgLyBkaXN0LmJpbnM7XG4gIGNvbnN0IHlDZW50ZXIgPSAtMSArIChsbyArIDAuNSkgKiBiaW5XaWR0aDtcbiAgcmV0dXJuIE1hdGgubWF4KC0wLjk4LCBNYXRoLm1pbigwLjk4LCB5Q2VudGVyICsgKHJuZygpIC0gMC41KSAqIGJpbldpZHRoKSk7XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgbm9ybWFsaXplZCBzbGl0IGNlbnRlcnMgaW4gc2NyZWVuLW5vcm1hbGl6ZWQgWSBjb29yZGluYXRlcyBbLTEsIDFdLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2xpdEdlb21ldHJ5KHBhcmFtczogU2ltUGFyYW1zKToge1xuICB0b3BTbGl0WTogbnVtYmVyO1xuICBib3R0b21TbGl0WTogbnVtYmVyO1xuICBoYWxmU2xpdEhlaWdodDogbnVtYmVyO1xufSB7XG4gIGNvbnN0IHNlcCA9IDAuMTYgKiBwYXJhbXMuc2xpdFNlcGFyYXRpb247XG4gIGNvbnN0IGhhbGZTbGl0SGVpZ2h0ID0gMC4wMjUgKyAwLjAyOCAqIHBhcmFtcy5zbGl0V2lkdGg7XG4gIHJldHVybiB7XG4gICAgdG9wU2xpdFk6IC1zZXAsXG4gICAgYm90dG9tU2xpdFk6IHNlcCxcbiAgICBoYWxmU2xpdEhlaWdodCxcbiAgfTtcbn1cbiIsICJpbXBvcnQge1xuICBjb21wdXRlRWZmZWN0aXZlV2F2ZWxlbmd0aCxcbiAgZ2V0U2xpdEdlb21ldHJ5LFxuICBISVNUT0dSQU1fQklOUyxcbiAgdHlwZSBEaXN0cmlidXRpb25DYWNoZSxcbn0gZnJvbSAnLi9waHlzaWNzJztcbmltcG9ydCB0eXBlIHsgQWN0aXZlUGFydGljbGUsIFBhcnRpY2xlVHlwZSwgU2NyZWVuSGl0LCBTaW1QYXJhbXMsIFdhdmVSaXBwbGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJTdGF0ZSB7XG4gIHBhcmFtczogU2ltUGFyYW1zO1xuICBkaXN0OiBEaXN0cmlidXRpb25DYWNoZTtcbiAgcGFydGljbGVzOiBBY3RpdmVQYXJ0aWNsZVtdO1xuICBoaXRzOiBTY3JlZW5IaXRbXTtcbiAgaGlzdG9ncmFtOiBJbnQzMkFycmF5O1xuICBoaXN0b2dyYW1NYXg6IG51bWJlcjtcbiAgcmlwcGxlczogV2F2ZVJpcHBsZVtdO1xuICB0aW1lOiBudW1iZXI7XG4gIG11enpsZUZsYXNoOiBudW1iZXI7XG4gIGNvbGxhcHNlRmxhc2g6IG51bWJlcjtcbiAgaXNUaXRsZURlbW86IGJvb2xlYW47XG4gIC8qKiBPcHRpb25hbCBzYWZlIGJvdW5kcyBmcm9tIERPTSBsYXlvdXQgKi9cbiAgc2FmZVRvcDogbnVtYmVyO1xuICBzYWZlQm90dG9tOiBudW1iZXI7XG59XG5cbmNvbnN0IFBBUlRJQ0xFX0NPTE9SUzogUmVjb3JkPFBhcnRpY2xlVHlwZSwgeyBjb3JlOiBzdHJpbmc7IGdsb3c6IHN0cmluZzsgd2F2ZTogc3RyaW5nIH0+ID0ge1xuICBlbGVjdHJvbjogeyBjb3JlOiAnI2QxZmFlNScsIGdsb3c6ICcjMTBiOTgxJywgd2F2ZTogJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjM2KScgfSxcbiAgcGhvdG9uOiB7IGNvcmU6ICcjZTBmMmZlJywgZ2xvdzogJyMzOGJkZjgnLCB3YXZlOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMzQpJyB9LFxuICBhdG9tOiB7IGNvcmU6ICcjY2NmYmYxJywgZ2xvdzogJyMyZGQ0YmYnLCB3YXZlOiAncmdiYSg0NSwgMjEyLCAxOTEsIDAuMzQpJyB9LFxufTtcblxuZXhwb3J0IGNsYXNzIEJlbmNoUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgZW1pdHRlckltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBkZXRlY3RvckltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBiZ1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgZW1pdHRlclJlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgZGV0ZWN0b3JSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIGNzc1dpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBjc3NIZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJywgeyBhbHBoYTogZmFsc2UgfSk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuYmdJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1nLm9ubG9hZCA9ICgpID0+IHsgdGhpcy5iZ1JlYWR5ID0gdHJ1ZTsgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmdfb3B0aWNzX2JlbmNoLnBuZyc7XG5cbiAgICB0aGlzLmVtaXR0ZXJJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmVtaXR0ZXJJbWcub25sb2FkID0gKCkgPT4geyB0aGlzLmVtaXR0ZXJSZWFkeSA9IHRydWU7IH07XG4gICAgdGhpcy5lbWl0dGVySW1nLnNyYyA9ICdhc3NldHMvZW1pdHRlcl9ndW4ucG5nJztcblxuICAgIHRoaXMuZGV0ZWN0b3JJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmRldGVjdG9ySW1nLm9ubG9hZCA9ICgpID0+IHsgdGhpcy5kZXRlY3RvclJlYWR5ID0gdHJ1ZTsgfTtcbiAgICB0aGlzLmRldGVjdG9ySW1nLnNyYyA9ICdhc3NldHMvZGV0ZWN0b3Jfc2Vuc29yLnBuZyc7XG5cbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy5jc3NXaWR0aCA9IE1hdGgubWF4KDMyMCwgcmVjdC53aWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5jc3NIZWlnaHQgPSBNYXRoLm1heCgyNDAsIHJlY3QuaGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy5jc3NXaWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuY3NzSGVpZ2h0ICogdGhpcy5kcHIpO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy5jc3NXaWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5jc3NIZWlnaHQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gMS4gRGFyayBPcHRpY3MgQnJlYWRib2FyZCBCYWNrZHJvcFxuICAgIHRoaXMuZHJhd0JhY2tkcm9wKGN0eCwgdywgaCk7XG5cbiAgICAvLyBDb21wdXRlIHVzYWJsZSBvcHRpY2FsIGJlbmNoIHJlZ2lvbiBjbGVhciBvZiB0b3AgYmFyICYgYm90dG9tIGNvbnRyb2wgZGVja1xuICAgIGNvbnN0IHBhZFggPSBNYXRoLm1heCgxNCwgTWF0aC5taW4oMzQsIHcgKiAwLjAyNSkpO1xuICAgIGNvbnN0IHRvcFkgPSBzdGF0ZS5pc1RpdGxlRGVtbyA/IDI0IDogTWF0aC5tYXgoNTgsIHN0YXRlLnNhZmVUb3AgKyAxMCk7XG4gICAgY29uc3QgYm90WSA9IHN0YXRlLmlzVGl0bGVEZW1vID8gaCAtIDI0IDogTWF0aC5taW4oaCAtIDYwLCBzdGF0ZS5zYWZlQm90dG9tIC0gMTApO1xuICAgIGNvbnN0IGJlbmNoSCA9IE1hdGgubWF4KDE0MCwgYm90WSAtIHRvcFkpO1xuICAgIGNvbnN0IGJlbmNoVyA9IE1hdGgubWF4KDI4MCwgdyAtIHBhZFggKiAyKTtcbiAgICBjb25zdCBjZW50ZXJZID0gdG9wWSArIGJlbmNoSCAqIDAuNTtcbiAgICBjb25zdCBoYWxmU2NyZWVuSCA9IE1hdGgubWF4KDYyLCBiZW5jaEggKiAwLjQyKTtcblxuICAgIC8vIEtleSBob3Jpem9udGFsIGNvb3JkaW5hdGVzIGFjcm9zcyB0aGUgb3B0aWNhbCBiZW5jaFxuICAgIGNvbnN0IGVtaXR0ZXJDZW50ZXJYID0gcGFkWCArIGJlbmNoVyAqIDAuMDg1O1xuICAgIGNvbnN0IG5venpsZVggPSBwYWRYICsgYmVuY2hXICogMC4xNjU7XG4gICAgY29uc3Qgc2xpdFggPSBwYWRYICsgYmVuY2hXICogMC40NDtcbiAgICBjb25zdCBzY3JlZW5YID0gcGFkWCArIGJlbmNoVyAqIDAuNzQ7XG4gICAgY29uc3Qgc2NyZWVuU3RyaXBXID0gTWF0aC5tYXgoMTYsIE1hdGgubWluKDI4LCBiZW5jaFcgKiAwLjAyNCkpO1xuICAgIGNvbnN0IGhpc3RMZWZ0ID0gc2NyZWVuWCArIHNjcmVlblN0cmlwVyArIE1hdGgubWF4KDEwLCBiZW5jaFcgKiAwLjAxNSk7XG4gICAgY29uc3QgaGlzdFdpZHRoID0gTWF0aC5tYXgoNjAsIHBhZFggKyBiZW5jaFcgLSBoaXN0TGVmdCAtIDgpO1xuXG4gICAgLy8gMi4gU3VidGxlIE9wdGljYWwgUmFpbCwgQ29vcmRpbmF0ZSBHcmlkICYgTGFiZWxzXG4gICAgdGhpcy5kcmF3QmVuY2hNYXJraW5ncyhjdHgsIHtcbiAgICAgIHBhZFgsXG4gICAgICB0b3BZLFxuICAgICAgYm90WSxcbiAgICAgIGJlbmNoVyxcbiAgICAgIGJlbmNoSCxcbiAgICAgIGNlbnRlclksXG4gICAgICBub3p6bGVYLFxuICAgICAgc2xpdFgsXG4gICAgICBzY3JlZW5YLFxuICAgICAgaGlzdExlZnQsXG4gICAgICBoaXN0V2lkdGgsXG4gICAgICBoYWxmU2NyZWVuSCxcbiAgICAgIGNvbXBhY3Q6IHcgPCA2NDAgfHwgaCA8IDQ0MCxcbiAgICB9KTtcblxuICAgIGNvbnN0IHsgdG9wU2xpdFksIGJvdHRvbVNsaXRZLCBoYWxmU2xpdEhlaWdodCB9ID0gZ2V0U2xpdEdlb21ldHJ5KHN0YXRlLnBhcmFtcyk7XG4gICAgY29uc3QgdG9wU2xpdFB4ID0gY2VudGVyWSArIHRvcFNsaXRZICogaGFsZlNjcmVlbkg7XG4gICAgY29uc3QgYm90U2xpdFB4ID0gY2VudGVyWSArIGJvdHRvbVNsaXRZICogaGFsZlNjcmVlbkg7XG4gICAgY29uc3Qgc2xpdEhhbGZQeCA9IE1hdGgubWF4KDQsIGhhbGZTbGl0SGVpZ2h0ICogaGFsZlNjcmVlbkgpO1xuXG4gICAgLy8gMy4gQW1iaWVudCBRdWFudHVtIFdhdmUgRmllbGQgKHdoZW4gZGV0ZWN0b3IgaXMgT0ZGKSBvciBDbGFzc2ljYWwgQmVhbSBHdWlkZXMgKHdoZW4gT04pXG4gICAgdGhpcy5kcmF3V2F2ZUZpZWxkKGN0eCwgc3RhdGUsIHtcbiAgICAgIG5venpsZVgsXG4gICAgICBzbGl0WCxcbiAgICAgIHNjcmVlblgsXG4gICAgICBjZW50ZXJZLFxuICAgICAgdG9wU2xpdFB4LFxuICAgICAgYm90U2xpdFB4LFxuICAgICAgaGFsZlNjcmVlbkgsXG4gICAgfSk7XG5cbiAgICAvLyA0LiBFeHBhbmRpbmcgV2F2ZSBSaXBwbGVzIC8gQ29sbGFwc2UgU2hvY2t3YXZlXG4gICAgdGhpcy5kcmF3UmlwcGxlcyhjdHgsIHN0YXRlLCBub3p6bGVYLCBzbGl0WCwgY2VudGVyWSwgYmVuY2hXKTtcblxuICAgIC8vIDUuIEZseWluZyBTaW5nbGUgUGFydGljbGVzXG4gICAgdGhpcy5kcmF3QWN0aXZlUGFydGljbGVzKGN0eCwgc3RhdGUsIHtcbiAgICAgIG5venpsZVgsXG4gICAgICBzbGl0WCxcbiAgICAgIHNjcmVlblgsXG4gICAgICBjZW50ZXJZLFxuICAgICAgdG9wU2xpdFB4LFxuICAgICAgYm90U2xpdFB4LFxuICAgICAgaGFsZlNjcmVlbkgsXG4gICAgfSk7XG5cbiAgICAvLyA2LiBUd2luLVNsaXQgT3B0aWNhbCBCYXJyaWVyIFBsYXRlXG4gICAgdGhpcy5kcmF3U2xpdEJhcnJpZXIoY3R4LCBzdGF0ZSwge1xuICAgICAgc2xpdFgsXG4gICAgICBjZW50ZXJZLFxuICAgICAgaGFsZlNjcmVlbkgsXG4gICAgICB0b3BTbGl0UHgsXG4gICAgICBib3RTbGl0UHgsXG4gICAgICBzbGl0SGFsZlB4LFxuICAgIH0pO1xuXG4gICAgLy8gNy4gV2hpY2gtU2xpdCBEZXRlY3RvciBTZW5zb3IgTW9kdWxlICsgTGFzZXIgUHJvYmVcbiAgICB0aGlzLmRyYXdEZXRlY3RvclNlbnNvcihjdHgsIHN0YXRlLCB7XG4gICAgICBzbGl0WCxcbiAgICAgIHRvcFNsaXRQeCxcbiAgICAgIGJvdFNsaXRQeCxcbiAgICAgIGNlbnRlclksXG4gICAgICBoYWxmU2NyZWVuSCxcbiAgICAgIGNvbXBhY3Q6IHcgPCA2NDAgfHwgaCA8IDQ0MCxcbiAgICB9KTtcblxuICAgIC8vIDguIFBhcnRpY2xlIEVtaXR0ZXIgR3VuIFNwcml0ZSArIE11enpsZSBHbG93XG4gICAgdGhpcy5kcmF3RW1pdHRlcihjdHgsIHN0YXRlLCBlbWl0dGVyQ2VudGVyWCwgbm96emxlWCwgY2VudGVyWSwgYmVuY2hXLCBiZW5jaEgpO1xuXG4gICAgLy8gOS4gUmlnaHQtU2lkZSBQaG9zcGhvciBEZXRlY3Rpb24gU2NyZWVuICYgQWNjdW11bGF0ZWQgQ3Jpc3AgRG90c1xuICAgIHRoaXMuZHJhd0RldGVjdGlvblNjcmVlbihjdHgsIHN0YXRlLCB7XG4gICAgICBzY3JlZW5YLFxuICAgICAgc2NyZWVuU3RyaXBXLFxuICAgICAgY2VudGVyWSxcbiAgICAgIGhhbGZTY3JlZW5ILFxuICAgIH0pO1xuXG4gICAgLy8gMTAuIFJlYWwtVGltZSBPc2NpbGxvc2NvcGUgSW50ZW5zaXR5IEhpc3RvZ3JhbSAmIFRoZW9yZXRpY2FsIEN1cnZlXG4gICAgdGhpcy5kcmF3SGlzdG9ncmFtUGFuZWwoY3R4LCBzdGF0ZSwge1xuICAgICAgaGlzdExlZnQsXG4gICAgICBoaXN0V2lkdGgsXG4gICAgICBjZW50ZXJZLFxuICAgICAgaGFsZlNjcmVlbkgsXG4gICAgICBjb21wYWN0OiB3IDwgNjQwIHx8IGggPCA0NDAsXG4gICAgfSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2Ryb3AoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDUwYTBlJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBpZiAodGhpcy5iZ1JlYWR5KSB7XG4gICAgICBjb25zdCBpbWdBc3BlY3QgPSB0aGlzLmJnSW1nLndpZHRoIC8gdGhpcy5iZ0ltZy5oZWlnaHQ7XG4gICAgICBjb25zdCBjYW52YXNBc3BlY3QgPSB3IC8gaDtcbiAgICAgIGxldCBkcmF3VyA9IHc7XG4gICAgICBsZXQgZHJhd0ggPSBoO1xuICAgICAgbGV0IG94ID0gMDtcbiAgICAgIGxldCBveSA9IDA7XG4gICAgICBpZiAoY2FudmFzQXNwZWN0ID4gaW1nQXNwZWN0KSB7XG4gICAgICAgIGRyYXdIID0gdyAvIGltZ0FzcGVjdDtcbiAgICAgICAgb3kgPSAoaCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gaCAqIGltZ0FzcGVjdDtcbiAgICAgICAgb3ggPSAodyAtIGRyYXdXKSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjU4O1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBveCwgb3ksIGRyYXdXLCBkcmF3SCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBlbWVyYWxkIG9wdGljYWwgYmVuY2ggdmlnbmV0dGVcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHcgKiAwLjUyLCBoICogMC40OCwgTWF0aC5taW4odywgaCkgKiAwLjEyLCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzIpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDYsIDMyLCAyNiwgMC4xNiknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjY1LCAncmdiYSg1LCAxMSwgMTYsIDAuNDIpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMywgNywgMTAsIDAuODIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmVuY2hNYXJraW5ncyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBnZW86IHtcbiAgICAgIHBhZFg6IG51bWJlcjtcbiAgICAgIHRvcFk6IG51bWJlcjtcbiAgICAgIGJvdFk6IG51bWJlcjtcbiAgICAgIGJlbmNoVzogbnVtYmVyO1xuICAgICAgYmVuY2hIOiBudW1iZXI7XG4gICAgICBjZW50ZXJZOiBudW1iZXI7XG4gICAgICBub3p6bGVYOiBudW1iZXI7XG4gICAgICBzbGl0WDogbnVtYmVyO1xuICAgICAgc2NyZWVuWDogbnVtYmVyO1xuICAgICAgaGlzdExlZnQ6IG51bWJlcjtcbiAgICAgIGhpc3RXaWR0aDogbnVtYmVyO1xuICAgICAgaGFsZlNjcmVlbkg6IG51bWJlcjtcbiAgICAgIGNvbXBhY3Q6IGJvb2xlYW47XG4gICAgfSxcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIFN1YnRsZSBiZW5jaCBlbmNsb3N1cmUgZnJhbWVcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1MiwgMjExLCAxNTMsIDAuMTYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc3Ryb2tlUmVjdChnZW8ucGFkWCwgZ2VvLnRvcFksIGdlby5iZW5jaFcsIGdlby5iZW5jaEgpO1xuXG4gICAgLy8gT3B0aWNhbCBjZW50ZXIgYXhpcyBkYXNoZWQgbGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4xOCknO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgN10pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGdlby5ub3p6bGVYLCBnZW8uY2VudGVyWSk7XG4gICAgY3R4LmxpbmVUbyhnZW8uc2NyZWVuWCwgZ2VvLmNlbnRlclkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gUHJlY2lzaW9uIG1pbGxpbWV0ZXIgcnVsZXIgdGlja3MgYWxvbmcgYm90dG9tIGVkZ2Ugb2YgYmVuY2hcbiAgICBjb25zdCB0aWNrWSA9IGdlby5ib3RZIC0gNjtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjI0KSc7XG4gICAgY29uc3Qgc3RlcHMgPSAyODtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB0eCA9IGdlby5wYWRYICsgKGdlby5iZW5jaFcgKiBpKSAvIHN0ZXBzO1xuICAgICAgY29uc3QgbWFqb3IgPSBpICUgNCA9PT0gMDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8odHgsIHRpY2tZKTtcbiAgICAgIGN0eC5saW5lVG8odHgsIHRpY2tZIC0gKG1ham9yID8gNyA6IDMuNSkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIERpZWdldGljIHpvbmUgbGFiZWxzIGFsb25nIHRvcCBvZiBiZW5jaFxuICAgIGN0eC5mb250ID0gYDcwMCAke2dlby5jb21wYWN0ID8gMTAgOiAxMX1weCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuNzIpJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY29uc3QgbGFiZWxZID0gZ2VvLnRvcFkgKyAxNTtcbiAgICBjdHguZmlsbFRleHQoJ0VNSVRURVInLCBnZW8ucGFkWCArIGdlby5iZW5jaFcgKiAwLjA5NSwgbGFiZWxZKTtcbiAgICBjdHguZmlsbFRleHQoJ1RXSU4gU0xJVFMnLCBnZW8uc2xpdFgsIGxhYmVsWSk7XG4gICAgY3R4LmZpbGxUZXh0KCdTQ1JFRU4nLCBnZW8uc2NyZWVuWCArIDEwLCBsYWJlbFkpO1xuICAgIGN0eC5maWxsVGV4dChnZW8uY29tcGFjdCA/ICdJKHkpJyA6ICdJTlRFTlNJVFkgSSh5KScsIGdlby5oaXN0TGVmdCArIGdlby5oaXN0V2lkdGggKiAwLjUsIGxhYmVsWSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2F2ZUZpZWxkKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHN0YXRlOiBSZW5kZXJTdGF0ZSxcbiAgICBnZW86IHtcbiAgICAgIG5venpsZVg6IG51bWJlcjtcbiAgICAgIHNsaXRYOiBudW1iZXI7XG4gICAgICBzY3JlZW5YOiBudW1iZXI7XG4gICAgICBjZW50ZXJZOiBudW1iZXI7XG4gICAgICB0b3BTbGl0UHg6IG51bWJlcjtcbiAgICAgIGJvdFNsaXRQeDogbnVtYmVyO1xuICAgICAgaGFsZlNjcmVlbkg6IG51bWJlcjtcbiAgICB9LFxuICApOiB2b2lkIHtcbiAgICBjb25zdCB7IHZpc3VhbExhbWJkYSB9ID0gY29tcHV0ZUVmZmVjdGl2ZVdhdmVsZW5ndGgoc3RhdGUucGFyYW1zKTtcbiAgICBjb25zdCB3YXZlU3BhY2luZyA9IE1hdGgubWF4KDEyLCBNYXRoLm1pbigzNCwgMjEgKiB2aXN1YWxMYW1iZGEpKTtcbiAgICBjb25zdCBwaGFzZSA9IChzdGF0ZS50aW1lICogNDgpICUgd2F2ZVNwYWNpbmc7XG4gICAgY29uc3QgcENvbG9yID0gUEFSVElDTEVfQ09MT1JTW3N0YXRlLnBhcmFtcy5wYXJ0aWNsZVR5cGVdO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBDbGlwIHN0cmljdGx5IHRvIHRoZSBvcHRpY2FsIGNoYW1iZXJcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJlY3QoZ2VvLm5venpsZVggLSA0LCBnZW8uY2VudGVyWSAtIGdlby5oYWxmU2NyZWVuSCAtIDgsIGdlby5zY3JlZW5YIC0gZ2VvLm5venpsZVggKyA2LCBnZW8uaGFsZlNjcmVlbkggKiAyICsgMTYpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICBjb25zdCBwcmVEaXN0ID0gZ2VvLnNsaXRYIC0gZ2VvLm5venpsZVg7XG4gICAgY29uc3QgcG9zdERpc3QgPSBnZW8uc2NyZWVuWCAtIGdlby5zbGl0WDtcblxuICAgIGlmICghc3RhdGUucGFyYW1zLmRldGVjdG9yT24pIHtcbiAgICAgIC8vIFByZS1zbGl0IGNvaGVyZW50IGN5bGluZHJpY2FsIHdhdmVmcm9udHMgZnJvbSBlbWl0dGVyIG5venpsZVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcENvbG9yLndhdmU7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgZm9yIChsZXQgciA9IHBoYXNlOyByIDwgcHJlRGlzdCArIHdhdmVTcGFjaW5nOyByICs9IHdhdmVTcGFjaW5nKSB7XG4gICAgICAgIGlmIChyIDwgOCB8fCByID4gcHJlRGlzdCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMC4wNiwgMC4zNCAqICgxIC0gciAvIChwcmVEaXN0ICogMS4xNSkpKTtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhnZW8ubm96emxlWCwgZ2VvLmNlbnRlclksIHIsIC0wLjUyLCAwLjUyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBQb3N0LXNsaXQgZHVhbC1zb3VyY2UgSHV5Z2VucyBpbnRlcmZlcmluZyB3YXZlbGV0cyFcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgucmVjdChnZW8uc2xpdFggKyAzLCBnZW8uY2VudGVyWSAtIGdlby5oYWxmU2NyZWVuSCAtIDgsIHBvc3REaXN0LCBnZW8uaGFsZlNjcmVlbkggKiAyICsgMTYpO1xuICAgICAgY3R4LmNsaXAoKTtcblxuICAgICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBmb3IgKGxldCByID0gcGhhc2U7IHIgPCBwb3N0RGlzdCAqIDEuMzU7IHIgKz0gd2F2ZVNwYWNpbmcpIHtcbiAgICAgICAgaWYgKHIgPCA2KSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLjAzLCAwLjI1ICogKDEgLSByIC8gKHBvc3REaXN0ICogMS4zOCkpKTtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHBDb2xvci5nbG93O1xuXG4gICAgICAgIC8vIFRvcCBzbGl0IHdhdmVsZXRcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKGdlby5zbGl0WCwgZ2VvLnRvcFNsaXRQeCwgciwgLU1hdGguUEkgKiAwLjQ4LCBNYXRoLlBJICogMC40OCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBCb3R0b20gc2xpdCB3YXZlbGV0XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhnZW8uc2xpdFgsIGdlby5ib3RTbGl0UHgsIHIsIC1NYXRoLlBJICogMC40OCwgTWF0aC5QSSAqIDAuNDgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBEZXRlY3RvciBPTjogQ2xhc3NpY2FsIGxvY2FsaXplZCBwYXJ0aWNsZSBwYXRoIGNvbmVzIChubyBpbnRlcmZlcmVuY2Ugd2F2ZWxldHMpXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDUsIDE1OCwgMTEsIDAuMiknO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC4wNSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcblxuICAgICAgLy8gU3VidGxlIGJlYW0gY29uZSBmcm9tIG5venpsZSB0byBib3RoIHNsaXRzXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGdlby5ub3p6bGVYLCBnZW8uY2VudGVyWSk7XG4gICAgICBjdHgubGluZVRvKGdlby5zbGl0WCwgZ2VvLnRvcFNsaXRQeCk7XG4gICAgICBjdHgubGluZVRvKGdlby5zbGl0WCwgZ2VvLmJvdFNsaXRQeCk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBUd28gc2VwYXJhdGUgY2xhc3NpY2FsIGJhbmQgY29uZXMgYmVoaW5kIHRoZSBzbGl0c1xuICAgICAgZm9yIChjb25zdCBzbGl0WSBvZiBbZ2VvLnRvcFNsaXRQeCwgZ2VvLmJvdFNsaXRQeF0pIHtcbiAgICAgICAgY29uc3Qgc3ByZWFkID0gZ2VvLmhhbGZTY3JlZW5IICogKDAuMTQgKyAwLjA1ICogc3RhdGUucGFyYW1zLnNsaXRXaWR0aCk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhnZW8uc2xpdFggKyA0LCBzbGl0WSk7XG4gICAgICAgIGN0eC5saW5lVG8oZ2VvLnNjcmVlblgsIHNsaXRZIC0gc3ByZWFkKTtcbiAgICAgICAgY3R4LmxpbmVUbyhnZW8uc2NyZWVuWCwgc2xpdFkgKyBzcHJlYWQpO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UmlwcGxlcyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzdGF0ZTogUmVuZGVyU3RhdGUsXG4gICAgbm96emxlWDogbnVtYmVyLFxuICAgIHNsaXRYOiBudW1iZXIsXG4gICAgY2VudGVyWTogbnVtYmVyLFxuICAgIGJlbmNoVzogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAoY29uc3QgcmlwIG9mIHN0YXRlLnJpcHBsZXMpIHtcbiAgICAgIGNvbnN0IHJ4ID0gcmlwLm9yaWdpblggPT09IDAgPyBub3p6bGVYIDogc2xpdFg7XG4gICAgICBjb25zdCByeSA9IGNlbnRlclkgKyByaXAub3JpZ2luWSAqIDYwO1xuICAgICAgY29uc3QgcmFkaXVzUHggPSByaXAucmFkaXVzICogYmVuY2hXO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcmlwLmNvbGxhcHNlZFxuICAgICAgICA/IGByZ2JhKDI1MSwgMTkxLCAzNiwgJHtyaXAuYWxwaGEudG9GaXhlZCgzKX0pYFxuICAgICAgICA6IGByZ2JhKDUyLCAyMTEsIDE1MywgJHtyaXAuYWxwaGEudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSByaXAuY29sbGFwc2VkID8gMi40IDogMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhyeCwgcnksIHJhZGl1c1B4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQ29sbGFwc2UgZmxhc2ggd2F2ZSBmcm9tIHNsaXRzXG4gICAgaWYgKHN0YXRlLmNvbGxhcHNlRmxhc2ggPiAwKSB7XG4gICAgICBjb25zdCByID0gKDEgLSBzdGF0ZS5jb2xsYXBzZUZsYXNoKSAqIGJlbmNoVyAqIDAuMjggKyAxMjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1MSwgMTkxLCAzNiwgJHsoc3RhdGUuY29sbGFwc2VGbGFzaCAqIDAuODUpLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc2xpdFgsIGNlbnRlclksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FjdGl2ZVBhcnRpY2xlcyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzdGF0ZTogUmVuZGVyU3RhdGUsXG4gICAgZ2VvOiB7XG4gICAgICBub3p6bGVYOiBudW1iZXI7XG4gICAgICBzbGl0WDogbnVtYmVyO1xuICAgICAgc2NyZWVuWDogbnVtYmVyO1xuICAgICAgY2VudGVyWTogbnVtYmVyO1xuICAgICAgdG9wU2xpdFB4OiBudW1iZXI7XG4gICAgICBib3RTbGl0UHg6IG51bWJlcjtcbiAgICAgIGhhbGZTY3JlZW5IOiBudW1iZXI7XG4gICAgfSxcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHN0YXRlLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgcGFsZXR0ZSA9IFBBUlRJQ0xFX0NPTE9SU1twLnR5cGVdO1xuICAgICAgY29uc3QgdGFyZ2V0UHggPSBnZW8uY2VudGVyWSArIHAudGFyZ2V0WSAqIGdlby5oYWxmU2NyZWVuSDtcbiAgICAgIGNvbnN0IGNob3NlblNsaXRQeCA9IHAuc2xpdEluZGV4ID09PSAwID8gZ2VvLnRvcFNsaXRQeCA6IGdlby5ib3RTbGl0UHg7XG5cbiAgICAgIGxldCBweDogbnVtYmVyO1xuICAgICAgbGV0IHB5OiBudW1iZXI7XG5cbiAgICAgIGlmIChwLnByb2dyZXNzIDwgMC41KSB7XG4gICAgICAgIGNvbnN0IHQgPSBwLnByb2dyZXNzIC8gMC41O1xuICAgICAgICBweCA9IGdlby5ub3p6bGVYICsgKGdlby5zbGl0WCAtIGdlby5ub3p6bGVYKSAqIHQ7XG4gICAgICAgIGlmIChwLmNvbGxhcHNlZCkge1xuICAgICAgICAgIHB5ID0gZ2VvLmNlbnRlclkgKyAoY2hvc2VuU2xpdFB4IC0gZ2VvLmNlbnRlclkpICogdDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBRdWFudHVtIHdhdmUgcGFja2V0IHRyYXZlbHMgZG93biBjZW50ZXIgd2l0aCBzdWJ0bGUgc3ByZWFkXG4gICAgICAgICAgcHkgPSBnZW8uY2VudGVyWSArIHAucHJlU2xpdE9mZnNldCAqIGdlby5oYWxmU2NyZWVuSCAqIDAuMjIgKiB0O1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCB0ID0gKHAucHJvZ3Jlc3MgLSAwLjUpIC8gMC41O1xuICAgICAgICBweCA9IGdlby5zbGl0WCArIChnZW8uc2NyZWVuWCAtIGdlby5zbGl0WCkgKiB0O1xuICAgICAgICBpZiAocC5jb2xsYXBzZWQpIHtcbiAgICAgICAgICBweSA9IGNob3NlblNsaXRQeCArICh0YXJnZXRQeCAtIGNob3NlblNsaXRQeCkgKiB0O1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFNtb290aGx5IG1hdGVyaWFsaXplcyB0b3dhcmQgdGhlIHByb2JhYmlsaXR5IGxhbmRpbmcgc3BvdFxuICAgICAgICAgIGNvbnN0IHN0YXJ0WSA9IGdlby5jZW50ZXJZICsgKHAudGFyZ2V0WSA+IDAgPyAxIDogLTEpICogTWF0aC5hYnMoZ2VvLnRvcFNsaXRQeCAtIGdlby5jZW50ZXJZKSAqIDAuNjtcbiAgICAgICAgICBweSA9IHN0YXJ0WSArICh0YXJnZXRQeCAtIHN0YXJ0WSkgKiB0O1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGdsb3dDb2xvciA9IHAuY29sbGFwc2VkID8gJyNmNTllMGInIDogcGFsZXR0ZS5nbG93O1xuICAgICAgY29uc3QgY29yZUNvbG9yID0gcC5jb2xsYXBzZWQgPyAnI2ZlZjNjNycgOiBwYWxldHRlLmNvcmU7XG5cbiAgICAgIC8vIFNvZnQgcmFkaWFsIGdsb3dcbiAgICAgIGNvbnN0IHJhZGl1cyA9IHAudHlwZSA9PT0gJ2F0b20nID8gOCA6IDYuNTtcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQocHgsIHB5LCAwLjUsIHB4LCBweSwgcmFkaXVzKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGNvcmVDb2xvcik7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjQsIGdsb3dDb2xvcik7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLDAsMCwwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHB4LCBweSwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBDcmlzcCBjb3JlIGRvdFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvcmVDb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5LCBwLnR5cGUgPT09ICdhdG9tJyA/IDIuNCA6IDEuOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2xpdEJhcnJpZXIoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc3RhdGU6IFJlbmRlclN0YXRlLFxuICAgIGdlbzoge1xuICAgICAgc2xpdFg6IG51bWJlcjtcbiAgICAgIGNlbnRlclk6IG51bWJlcjtcbiAgICAgIGhhbGZTY3JlZW5IOiBudW1iZXI7XG4gICAgICB0b3BTbGl0UHg6IG51bWJlcjtcbiAgICAgIGJvdFNsaXRQeDogbnVtYmVyO1xuICAgICAgc2xpdEhhbGZQeDogbnVtYmVyO1xuICAgIH0sXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGJhclcgPSAxMDtcbiAgICBjb25zdCB4MCA9IGdlby5zbGl0WCAtIGJhclcgKiAwLjU7XG4gICAgY29uc3QgdG9wRWRnZSA9IGdlby5jZW50ZXJZIC0gZ2VvLmhhbGZTY3JlZW5IIC0gODtcbiAgICBjb25zdCBib3RFZGdlID0gZ2VvLmNlbnRlclkgKyBnZW8uaGFsZlNjcmVlbkggKyA4O1xuXG4gICAgY29uc3QgdG9wU2xpdFRvcCA9IGdlby50b3BTbGl0UHggLSBnZW8uc2xpdEhhbGZQeDtcbiAgICBjb25zdCB0b3BTbGl0Qm90ID0gZ2VvLnRvcFNsaXRQeCArIGdlby5zbGl0SGFsZlB4O1xuICAgIGNvbnN0IGJvdFNsaXRUb3AgPSBnZW8uYm90U2xpdFB4IC0gZ2VvLnNsaXRIYWxmUHg7XG4gICAgY29uc3QgYm90U2xpdEJvdCA9IGdlby5ib3RTbGl0UHggKyBnZW8uc2xpdEhhbGZQeDtcblxuICAgIGNvbnN0IGRyYXdTZWdtZW50ID0gKHlTdGFydDogbnVtYmVyLCB5RW5kOiBudW1iZXIpID0+IHtcbiAgICAgIGlmICh5RW5kIDw9IHlTdGFydCkgcmV0dXJuO1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCh4MCwgMCwgeDAgKyBiYXJXLCAwKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMWUyOTNiJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjQ1LCAnIzQ3NTU2OScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwZjE3MmEnKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KHgwLCB5U3RhcnQsIGJhclcsIHlFbmQgLSB5U3RhcnQpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC40NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguc3Ryb2tlUmVjdCh4MCwgeVN0YXJ0LCBiYXJXLCB5RW5kIC0geVN0YXJ0KTtcbiAgICB9O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBkcmF3U2VnbWVudCh0b3BFZGdlLCB0b3BTbGl0VG9wKTtcbiAgICBkcmF3U2VnbWVudCh0b3BTbGl0Qm90LCBib3RTbGl0VG9wKTtcbiAgICBkcmF3U2VnbWVudChib3RTbGl0Qm90LCBib3RFZGdlKTtcblxuICAgIC8vIEdsb3dpbmcgZWRnZXMgaW5zaWRlIHRoZSBzbGl0c1xuICAgIGNvbnN0IHNsaXRHbG93ID0gc3RhdGUucGFyYW1zLmRldGVjdG9yT24gPyAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNzUpJyA6ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC43NSknO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzbGl0R2xvdztcbiAgICBjdHguZmlsbFJlY3QoeDAgKyAxLCB0b3BTbGl0VG9wIC0gMSwgYmFyVyAtIDIsIDIpO1xuICAgIGN0eC5maWxsUmVjdCh4MCArIDEsIHRvcFNsaXRCb3QgLSAxLCBiYXJXIC0gMiwgMik7XG4gICAgY3R4LmZpbGxSZWN0KHgwICsgMSwgYm90U2xpdFRvcCAtIDEsIGJhclcgLSAyLCAyKTtcbiAgICBjdHguZmlsbFJlY3QoeDAgKyAxLCBib3RTbGl0Qm90IC0gMSwgYmFyVyAtIDIsIDIpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEZXRlY3RvclNlbnNvcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzdGF0ZTogUmVuZGVyU3RhdGUsXG4gICAgZ2VvOiB7XG4gICAgICBzbGl0WDogbnVtYmVyO1xuICAgICAgdG9wU2xpdFB4OiBudW1iZXI7XG4gICAgICBib3RTbGl0UHg6IG51bWJlcjtcbiAgICAgIGNlbnRlclk6IG51bWJlcjtcbiAgICAgIGhhbGZTY3JlZW5IOiBudW1iZXI7XG4gICAgICBjb21wYWN0OiBib29sZWFuO1xuICAgIH0sXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHNlbnNvclNpemUgPSBnZW8uY29tcGFjdCA/IDMwIDogNDA7XG4gICAgY29uc3Qgc2Vuc29yWCA9IGdlby5zbGl0WCArIChnZW8uY29tcGFjdCA/IDI2IDogMzQpO1xuICAgIGNvbnN0IHNlbnNvclkgPSBnZW8uY2VudGVyWSAtIGdlby5oYWxmU2NyZWVuSCArIHNlbnNvclNpemUgKiAwLjQ1O1xuXG4gICAgY3R4LnNhdmUoKTtcblxuICAgIGlmIChzdGF0ZS5wYXJhbXMuZGV0ZWN0b3JPbikge1xuICAgICAgLy8gUHVsc2luZyBhbWJlciBzY2FubmluZyBsYXNlciBiZWFtcyBhaW1lZCBhdCBib3RoIHNsaXRzXG4gICAgICBjb25zdCBwdWxzZSA9IDAuNjUgKyAwLjM1ICogTWF0aC5zaW4oc3RhdGUudGltZSAqIDEwKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1MSwgMTkxLCAzNiwgJHsoMC41NSAqIHB1bHNlKS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHNlbnNvclgsIHNlbnNvclkpO1xuICAgICAgY3R4LmxpbmVUbyhnZW8uc2xpdFggKyA1LCBnZW8udG9wU2xpdFB4KTtcbiAgICAgIGN0eC5tb3ZlVG8oc2Vuc29yWCwgc2Vuc29yWSk7XG4gICAgICBjdHgubGluZVRvKGdlby5zbGl0WCArIDUsIGdlby5ib3RTbGl0UHgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBHbG93aW5nIGFtYmVyIHNlbnNvciBoYWxvXG4gICAgICBjb25zdCBoYWxvID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHNlbnNvclgsIHNlbnNvclksIDQsIHNlbnNvclgsIHNlbnNvclksIHNlbnNvclNpemUgKiAwLjk1KTtcbiAgICAgIGhhbG8uYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC40NSknKTtcbiAgICAgIGhhbG8uYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1MSwgMTkxLCAzNiwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBoYWxvO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzZW5zb3JYLCBzZW5zb3JZLCBzZW5zb3JTaXplICogMC45NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC4yODtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5kZXRlY3RvclJlYWR5KSB7XG4gICAgICBjdHguZHJhd0ltYWdlKFxuICAgICAgICB0aGlzLmRldGVjdG9ySW1nLFxuICAgICAgICBzZW5zb3JYIC0gc2Vuc29yU2l6ZSAqIDAuNSxcbiAgICAgICAgc2Vuc29yWSAtIHNlbnNvclNpemUgKiAwLjUsXG4gICAgICAgIHNlbnNvclNpemUsXG4gICAgICAgIHNlbnNvclNpemUsXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUucGFyYW1zLmRldGVjdG9yT24gPyAnI2Y1OWUwYicgOiAnIzQ3NTU2OSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHNlbnNvclgsIHNlbnNvclksIHNlbnNvclNpemUgKiAwLjM1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5wYXJhbXMuZGV0ZWN0b3JPbikge1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke2dlby5jb21wYWN0ID8gOSA6IDEwfXB4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmYDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgY3R4LmZpbGxUZXh0KCdTRU5TT1IgT04nLCBzZW5zb3JYICsgc2Vuc29yU2l6ZSAqIDAuNTIsIHNlbnNvclkgKyAzKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RW1pdHRlcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzdGF0ZTogUmVuZGVyU3RhdGUsXG4gICAgZW1pdHRlckNlbnRlclg6IG51bWJlcixcbiAgICBub3p6bGVYOiBudW1iZXIsXG4gICAgY2VudGVyWTogbnVtYmVyLFxuICAgIGJlbmNoVzogbnVtYmVyLFxuICAgIGJlbmNoSDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBwYWxldHRlID0gUEFSVElDTEVfQ09MT1JTW3N0YXRlLnBhcmFtcy5wYXJ0aWNsZVR5cGVdO1xuICAgIGNvbnN0IHRhcmdldFcgPSBNYXRoLm1heCg3NiwgTWF0aC5taW4oMTQ4LCBiZW5jaFcgKiAwLjE0NSkpO1xuICAgIGNvbnN0IHRhcmdldEggPSB0YXJnZXRXICogMC41O1xuICAgIC8vIEFsaWduIG5venpsZSB0aXAgY2xlYW5seSBhdCBub3p6bGVYIGFuZCBlbWl0dGVyIGF4aXMgYXQgY2VudGVyWVxuICAgIGNvbnN0IGRyYXdYID0gbm96emxlWCAtIHRhcmdldFcgKiAwLjkyO1xuICAgIGNvbnN0IGRyYXdZID0gY2VudGVyWSAtIHRhcmdldEggKiAwLjY0O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBpZiAodGhpcy5lbWl0dGVyUmVhZHkpIHtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5lbWl0dGVySW1nLCBkcmF3WCwgZHJhd1ksIHRhcmdldFcsIHRhcmdldEgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMxZTI5M2InO1xuICAgICAgY3R4LmZpbGxSZWN0KGVtaXR0ZXJDZW50ZXJYIC0gMzAsIGNlbnRlclkgLSAxNCwgNjAsIDI4KTtcbiAgICB9XG5cbiAgICAvLyBHbG93aW5nIG11enpsZSBlbmVyZ3kgaGFsb1xuICAgIGNvbnN0IGZsYXNoQm9vc3QgPSBzdGF0ZS5tdXp6bGVGbGFzaCA+IDAgPyBzdGF0ZS5tdXp6bGVGbGFzaCAqIDAuNyA6IDA7XG4gICAgY29uc3QgcHVsc2UgPSAwLjI4ICsgMC4xMiAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiA1KSArIGZsYXNoQm9vc3Q7XG4gICAgY29uc3QgciA9IE1hdGgubWF4KDEwLCBNYXRoLm1pbigyNCwgYmVuY2hIICogMC4wNikpICogKDEgKyBmbGFzaEJvb3N0ICogMC43KTtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KG5venpsZVgsIGNlbnRlclksIDEsIG5venpsZVgsIGNlbnRlclksIHIpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIHBhbGV0dGUuY29yZSk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC40NSwgcGFsZXR0ZS5nbG93KTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLDAsMCwwKScpO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IE1hdGgubWluKDEsIHB1bHNlKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhub3p6bGVYLCBjZW50ZXJZLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGV0ZWN0aW9uU2NyZWVuKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHN0YXRlOiBSZW5kZXJTdGF0ZSxcbiAgICBnZW86IHtcbiAgICAgIHNjcmVlblg6IG51bWJlcjtcbiAgICAgIHNjcmVlblN0cmlwVzogbnVtYmVyO1xuICAgICAgY2VudGVyWTogbnVtYmVyO1xuICAgICAgaGFsZlNjcmVlbkg6IG51bWJlcjtcbiAgICB9LFxuICApOiB2b2lkIHtcbiAgICBjb25zdCB0b3AgPSBnZW8uY2VudGVyWSAtIGdlby5oYWxmU2NyZWVuSDtcbiAgICBjb25zdCBoZWlnaHQgPSBnZW8uaGFsZlNjcmVlbkggKiAyO1xuXG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIFBob3NwaG9yIHNjcmVlbiBob3VzaW5nXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDMwODBiJztcbiAgICBjdHguZmlsbFJlY3QoZ2VvLnNjcmVlblgsIHRvcCwgZ2VvLnNjcmVlblN0cmlwVywgaGVpZ2h0KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5wYXJhbXMuZGV0ZWN0b3JPblxuICAgICAgPyAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNTUpJ1xuICAgICAgOiAncmdiYSg1MiwgMjExLCAxNTMsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zdHJva2VSZWN0KGdlby5zY3JlZW5YLCB0b3AsIGdlby5zY3JlZW5TdHJpcFcsIGhlaWdodCk7XG5cbiAgICAvLyBTdWJ0bGUgc29mdCBiYWNrZ3JvdW5kIGdsb3cgYWxvbmcgYnJpZ2h0IGludGVyZmVyZW5jZSBmcmluZ2VzIGZyb20gYWNjdW11bGF0ZWQgaGl0c1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yZWN0KGdlby5zY3JlZW5YICsgMSwgdG9wICsgMSwgZ2VvLnNjcmVlblN0cmlwVyAtIDIsIGhlaWdodCAtIDIpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICAvLyBTdWJ0bGUgcGhvc3Bob3IgYWZ0ZXJnbG93IGFsb25nIGRlbnNlIGJpbnMgc28gaW50ZXJmZXJlbmNlIHN0cmlwZXMgZ2xvdyB2aXZpZGx5XG4gICAgY29uc3QgYmluSCA9IGhlaWdodCAvIEhJU1RPR1JBTV9CSU5TO1xuICAgIGNvbnN0IG1heENvdW50ID0gTWF0aC5tYXgoNCwgc3RhdGUuaGlzdG9ncmFtTWF4KTtcbiAgICBmb3IgKGxldCBiID0gMDsgYiA8IEhJU1RPR1JBTV9CSU5TOyBiKyspIHtcbiAgICAgIGNvbnN0IGMgPSBzdGF0ZS5oaXN0b2dyYW1bYl07XG4gICAgICBpZiAoYyA8PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGludGVuc2l0eSA9IE1hdGgubWluKDEsIGMgLyBtYXhDb3VudCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUucGFyYW1zLmRldGVjdG9yT25cbiAgICAgICAgPyBgcmdiYSgyNDUsIDE1OCwgMTEsICR7KGludGVuc2l0eSAqIDAuMjIpLnRvRml4ZWQoMyl9KWBcbiAgICAgICAgOiBgcmdiYSgxNiwgMTg1LCAxMjksICR7KGludGVuc2l0eSAqIDAuMjQpLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguZmlsbFJlY3QoZ2VvLnNjcmVlblggKyAxLCB0b3AgKyBiICogYmluSCwgZ2VvLnNjcmVlblN0cmlwVyAtIDIsIGJpbkggKyAwLjUpO1xuICAgIH1cblxuICAgIC8vIERyYXcgZWFjaCBsYW5kZWQgcGFydGljbGUgYXMgYSBjcmlzcCBnbG93aW5nIHBob3NwaG9yIGRvdFxuICAgIGNvbnN0IGN4ID0gZ2VvLnNjcmVlblggKyBnZW8uc2NyZWVuU3RyaXBXICogMC41O1xuICAgIGNvbnN0IGppdHRlckhhbGYgPSBnZW8uc2NyZWVuU3RyaXBXICogMC4zODtcblxuICAgIGN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnbGlnaHRlcic7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGF0ZS5oaXRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBoaXQgPSBzdGF0ZS5oaXRzW2ldO1xuICAgICAgY29uc3QgaHggPSBjeCArIGhpdC54Sml0dGVyICogaml0dGVySGFsZjtcbiAgICAgIGNvbnN0IGh5ID0gZ2VvLmNlbnRlclkgKyBoaXQueSAqIGdlby5oYWxmU2NyZWVuSDtcbiAgICAgIGNvbnN0IGZyZXNoID0gaGl0LmFnZSA8IDAuMjggPyAxIC0gaGl0LmFnZSAvIDAuMjggOiAwO1xuXG4gICAgICBpZiAoaGl0LmNvbGxhcHNlZCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZnJlc2ggPiAwID8gJ3JnYmEoMjU0LCAyNDMsIDE5OSwgMC45NiknIDogJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjY4KSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZnJlc2ggPiAwID8gJ3JnYmEoMjA5LCAyNTAsIDIyOSwgMC45OCknIDogJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjY4KSc7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGRvdFIgPSBmcmVzaCA+IDAgPyAxLjUgKyBmcmVzaCAqIDIuMCA6IDEuMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoaHgsIGh5LCBkb3RSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hpc3RvZ3JhbVBhbmVsKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHN0YXRlOiBSZW5kZXJTdGF0ZSxcbiAgICBnZW86IHtcbiAgICAgIGhpc3RMZWZ0OiBudW1iZXI7XG4gICAgICBoaXN0V2lkdGg6IG51bWJlcjtcbiAgICAgIGNlbnRlclk6IG51bWJlcjtcbiAgICAgIGhhbGZTY3JlZW5IOiBudW1iZXI7XG4gICAgICBjb21wYWN0OiBib29sZWFuO1xuICAgIH0sXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHRvcCA9IGdlby5jZW50ZXJZIC0gZ2VvLmhhbGZTY3JlZW5IO1xuICAgIGNvbnN0IGhlaWdodCA9IGdlby5oYWxmU2NyZWVuSCAqIDI7XG4gICAgY29uc3QgcGFkSW5uZXIgPSA2O1xuICAgIGNvbnN0IHVzYWJsZVcgPSBNYXRoLm1heCgyNCwgZ2VvLmhpc3RXaWR0aCAtIHBhZElubmVyICogMik7XG5cbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gT3NjaWxsb3Njb3BlIGJhY2tpbmcgcGxhdGVcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNCwgMTEsIDE2LCAwLjg2KSc7XG4gICAgY3R4LmZpbGxSZWN0KGdlby5oaXN0TGVmdCwgdG9wLCBnZW8uaGlzdFdpZHRoLCBoZWlnaHQpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDUyLCAyMTEsIDE1MywgMC4yOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zdHJva2VSZWN0KGdlby5oaXN0TGVmdCwgdG9wLCBnZW8uaGlzdFdpZHRoLCBoZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIG9zY2lsbG9zY29wZSBncmlkbGluZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1MiwgMjExLCAxNTMsIDAuMDkpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IGd4ID0gZ2VvLmhpc3RMZWZ0ICsgKGdlby5oaXN0V2lkdGggKiBpKSAvIDQ7XG4gICAgICBjdHgubW92ZVRvKGd4LCB0b3ApO1xuICAgICAgY3R4LmxpbmVUbyhneCwgdG9wICsgaGVpZ2h0KTtcbiAgICB9XG4gICAgZm9yIChsZXQgaiA9IDE7IGogPCA2OyBqKyspIHtcbiAgICAgIGNvbnN0IGd5ID0gdG9wICsgKGhlaWdodCAqIGopIC8gNjtcbiAgICAgIGN0eC5tb3ZlVG8oZ2VvLmhpc3RMZWZ0LCBneSk7XG4gICAgICBjdHgubGluZVRvKGdlby5oaXN0TGVmdCArIGdlby5oaXN0V2lkdGgsIGd5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTGl2ZSBIaXN0b2dyYW0gQmFycyBmcm9tIHJlYWwgbGFuZGVkIHBhcnRpY2xlc1xuICAgIGNvbnN0IGJpbkggPSBoZWlnaHQgLyBISVNUT0dSQU1fQklOUztcbiAgICBjb25zdCBtYXhDb3VudCA9IE1hdGgubWF4KDQsIHN0YXRlLmhpc3RvZ3JhbU1heCk7XG4gICAgY29uc3QgYmFyQ29sb3IgPSBzdGF0ZS5wYXJhbXMuZGV0ZWN0b3JPblxuICAgICAgPyAncmdiYSgyNDUsIDE1OCwgMTEsIDAuNzIpJ1xuICAgICAgOiAncmdiYSgxNiwgMTg1LCAxMjksIDAuNzUpJztcbiAgICBjb25zdCBiYXJFZGdlID0gc3RhdGUucGFyYW1zLmRldGVjdG9yT24gPyAnI2ZiYmYyNCcgOiAnIzM0ZDM5OSc7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gYmFyQ29sb3I7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBISVNUT0dSQU1fQklOUzsgaSsrKSB7XG4gICAgICBjb25zdCBjb3VudCA9IHN0YXRlLmhpc3RvZ3JhbVtpXTtcbiAgICAgIGlmIChjb3VudCA8PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGZyYWMgPSBNYXRoLm1pbigxLCBjb3VudCAvIG1heENvdW50KTtcbiAgICAgIGNvbnN0IGJ3ID0gZnJhYyAqIHVzYWJsZVc7XG4gICAgICBjb25zdCBieSA9IHRvcCArIGkgKiBiaW5IO1xuICAgICAgY3R4LmZpbGxSZWN0KGdlby5oaXN0TGVmdCArIDIsIGJ5ICsgMC41LCBidywgTWF0aC5tYXgoMSwgYmluSCAtIDEpKTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGggZ2xvd2luZyBwb2x5bGluZSBjb25uZWN0aW5nIGhpc3RvZ3JhbSB0aXBzXG4gICAgaWYgKHN0YXRlLmhpdHMubGVuZ3RoID4gMCkge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYmFyRWRnZTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IEhJU1RPR1JBTV9CSU5TOyBpKyspIHtcbiAgICAgICAgY29uc3QgZnJhYyA9IE1hdGgubWluKDEsIHN0YXRlLmhpc3RvZ3JhbVtpXSAvIG1heENvdW50KTtcbiAgICAgICAgY29uc3QgcHggPSBnZW8uaGlzdExlZnQgKyAyICsgZnJhYyAqIHVzYWJsZVc7XG4gICAgICAgIGNvbnN0IHB5ID0gdG9wICsgKGkgKyAwLjUpICogYmluSDtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gT3B0aW9uYWwgVGhlb3JldGljYWwgUHJvYmFiaWxpdHkgV2F2ZSBDdXJ2ZSBQKHkpXG4gICAgaWYgKHN0YXRlLnBhcmFtcy5zaG93VGhlb3J5Q3VydmUpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5wYXJhbXMuZGV0ZWN0b3JPblxuICAgICAgICA/ICdyZ2JhKDI1MywgMjI0LCA3MSwgMC44NSknXG4gICAgICAgIDogJ3JnYmEoMTY3LCAyNDMsIDIwOCwgMC44OCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY29uc3QgYmlucyA9IHN0YXRlLmRpc3QuYmlucztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYmluczsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHB4ID0gZ2VvLmhpc3RMZWZ0ICsgMiArIHN0YXRlLmRpc3QucGRmW2ldICogdXNhYmxlVyAqIDAuOTQ7XG4gICAgICAgIGNvbnN0IHB5ID0gdG9wICsgKChpICsgMC41KSAvIGJpbnMpICogaGVpZ2h0O1xuICAgICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gU21hbGwgbGVnZW5kIGF0IGJvdHRvbSBvZiBvc2NpbGxvc2NvcGVcbiAgICBpZiAoIWdlby5jb21wYWN0KSB7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUucGFyYW1zLmRldGVjdG9yT24gPyAnI2ZiYmYyNCcgOiAnIzM0ZDM5OSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgIGN0eC5maWxsVGV4dChcbiAgICAgICAgc3RhdGUucGFyYW1zLmRldGVjdG9yT24gPyAnMi1CQU5EIENPTExBUFNFJyA6ICdJTlRFUkZFUkVOQ0UnLFxuICAgICAgICBnZW8uaGlzdExlZnQgKyBnZW8uaGlzdFdpZHRoIC0gNixcbiAgICAgICAgdG9wICsgaGVpZ2h0IC0gNixcbiAgICAgICk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3F1YW50dW1fc2xpdF9sYWJfc2F2ZV92MSc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBzY29yZTogMCxcbiAgdG90YWxTaG90c0xpZmV0aW1lOiAwLFxuICB1bmxvY2tlZEJhZGdlczogW10sXG4gIHVubG9ja2VkRW5jeWNsb3BlZGlhOiBbJ2R1YWxpdHknXSxcbiAgY29tcGxldGVkTWlzc2lvbnM6IFtdLFxuICBwcmVkaWN0aW9uczoge30sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIHR1dG9yaWFsQ29tcGxldGVkOiBmYWxzZSxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkTGFiU2F2ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgICAgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIHNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LnNjb3JlKSA/IE51bWJlcihyYXcuc2NvcmUpIDogMCxcbiAgICAgIHRvdGFsU2hvdHNMaWZldGltZTogTnVtYmVyLmlzRmluaXRlKHJhdy50b3RhbFNob3RzTGlmZXRpbWUpID8gTnVtYmVyKHJhdy50b3RhbFNob3RzTGlmZXRpbWUpIDogMCxcbiAgICAgIHVubG9ja2VkQmFkZ2VzOiBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZEJhZGdlcykgPyBbLi4ucmF3LnVubG9ja2VkQmFkZ2VzXSA6IFtdLFxuICAgICAgdW5sb2NrZWRFbmN5Y2xvcGVkaWE6IEFycmF5LmlzQXJyYXkocmF3LnVubG9ja2VkRW5jeWNsb3BlZGlhKSAmJiByYXcudW5sb2NrZWRFbmN5Y2xvcGVkaWEubGVuZ3RoID4gMFxuICAgICAgICA/IEFycmF5LmZyb20obmV3IFNldChbJ2R1YWxpdHknLCAuLi5yYXcudW5sb2NrZWRFbmN5Y2xvcGVkaWFdKSlcbiAgICAgICAgOiBbJ2R1YWxpdHknXSxcbiAgICAgIGNvbXBsZXRlZE1pc3Npb25zOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRNaXNzaW9ucykgPyBbLi4ucmF3LmNvbXBsZXRlZE1pc3Npb25zXSA6IFtdLFxuICAgICAgcHJlZGljdGlvbnM6IHJhdy5wcmVkaWN0aW9ucyAmJiB0eXBlb2YgcmF3LnByZWRpY3Rpb25zID09PSAnb2JqZWN0JyA/IHsgLi4ucmF3LnByZWRpY3Rpb25zIH0gOiB7fSxcbiAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKSA/IFsuLi5yYXcuc2VlbkNvbmNlcHRzXSA6IFtdLFxuICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4ocmF3LnR1dG9yaWFsQ29tcGxldGVkKSxcbiAgICB9O1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RMYWJTYXZlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBkYXRhKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIHN0b3JhZ2UgcXVvdGEgLyBzYW5kYm94IGVycm9ycyBncmFjZWZ1bGx5XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHNldHVwTGFiQXV0b1NhdmUoZ2V0U25hcHNob3Q6ICgpID0+IFNhdmVEYXRhKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7IFtTQVZFX0tFWV06IGdldFNuYXBzaG90KCkgfSksXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICApO1xufVxuIiwgImltcG9ydCB7XG4gIEVOQ1lDTE9QRURJQV9FTlRSSUVTLFxuICBMQUJfQkFER0VTLFxuICBMQUJfTUlTU0lPTlMsXG4gIFdJWkFSRF9TVEVQUyxcbiAgdHlwZSBDb25jZXB0VHJpZ2dlcixcbn0gZnJvbSAnLi9jb250ZW50JztcbmltcG9ydCB7IGNvbXB1dGVFZmZlY3RpdmVXYXZlbGVuZ3RoIH0gZnJvbSAnLi9waHlzaWNzJztcbmltcG9ydCB0eXBlIHsgUGFydGljbGVUeXBlLCBTYXZlRGF0YSwgU2ltUGFyYW1zIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblBhcnRpY2xlQ2hhbmdlOiAodHlwZTogUGFydGljbGVUeXBlKSA9PiB2b2lkO1xuICBvbk1vbWVudHVtQ2hhbmdlOiAodmFsOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2xpdFdpZHRoQ2hhbmdlOiAodmFsOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2xpdFNlcENoYW5nZTogKHZhbDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbldhdmVsZW5ndGhDaGFuZ2U6ICh2YWw6IG51bWJlcikgPT4gdm9pZDtcbiAgb25GaXJlT25lOiAoKSA9PiB2b2lkO1xuICBvbkZpcmVCdXJzdDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVTdHJlYW06ICgpID0+IHZvaWQ7XG4gIG9uQ2xlYXJTY3JlZW46ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlRGV0ZWN0b3I6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlVGhlb3J5OiAoc2hvdzogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvbldpemFyZE5leHQ6ICgpID0+IHZvaWQ7XG4gIG9uV2l6YXJkU2tpcDogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0VHV0b3JpYWw6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0UHJlZGljdGlvbjogKG1pc3Npb25JZDogc3RyaW5nLCBvcHRpb25JZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvblBsYXlVaUNsaWNrOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiVUkge1xuICBwcml2YXRlIGNiOiBVSUNhbGxiYWNrcztcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b3BCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbnRyb2xEZWNrOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHN0YXR1c0RvdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kZUJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0U2hvdHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRMYW1iZGE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbmF2TWlzc2lvbnNDb3VudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbmF2RW5jeWNDb3VudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbmF2QmFkZ2VzQ291bnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc2VnQnRuczogSFRNTEJ1dHRvbkVsZW1lbnRbXTtcbiAgcHJpdmF0ZSBsYWJlbE1vbWVudHVtOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJNb21lbnR1bTogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxNb21lbnR1bTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVyU2xpdFdpZHRoOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHZhbFNsaXRXaWR0aDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVyU2xpdFNlcDogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxTbGl0U2VwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJXYXZlbGVuZ3RoOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHZhbFdhdmVsZW5ndGg6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuRmlyZVN0cmVhbTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuRGV0ZWN0b3I6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGRldFN0YXRlTGFiZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRldFN1YkxhYmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjaGtUaGVvcnk6IEhUTUxJbnB1dEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB3aXphcmRDYXJkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXphcmRTdGVwVGFnOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXphcmRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkQm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkSGludDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuV2l6YXJkTmV4dDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjb25jZXB0UG9wdXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdEJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRSZWFsV29ybGQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdG9hc3RCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0SWNvbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RTdWI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgbW9kYWxPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFjdGl2ZU1vZGFsOiAnbWlzc2lvbnMnIHwgJ2VuY3ljbG9wZWRpYScgfCAnYmFkZ2VzJyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhpZ2hsaWdodGVkRWw6IEVsZW1lbnQgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihjYjogVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2I7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMuYnlJZCgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuaHVkID0gdGhpcy5ieUlkKCdodWQnKTtcbiAgICB0aGlzLnRvcEJhciA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJy50b3AtYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgdGhpcy5jb250cm9sRGVjayA9IHRoaXMuYnlJZCgnY29udHJvbC1kZWNrJyk7XG5cbiAgICB0aGlzLnN0YXR1c0RvdCA9IHRoaXMuYnlJZCgnc3RhdHVzLWRvdCcpO1xuICAgIHRoaXMubW9kZUJhZGdlID0gdGhpcy5ieUlkKCdtb2RlLWJhZGdlJyk7XG4gICAgdGhpcy5zdGF0U2hvdHMgPSB0aGlzLmJ5SWQoJ3N0YXQtc2hvdHMnKTtcbiAgICB0aGlzLnN0YXRMYW1iZGEgPSB0aGlzLmJ5SWQoJ3N0YXQtbGFtYmRhJyk7XG4gICAgdGhpcy5zdGF0U2NvcmUgPSB0aGlzLmJ5SWQoJ3N0YXQtc2NvcmUnKTtcbiAgICB0aGlzLm5hdk1pc3Npb25zQ291bnQgPSB0aGlzLmJ5SWQoJ25hdi1taXNzaW9ucy1jb3VudCcpO1xuICAgIHRoaXMubmF2RW5jeWNDb3VudCA9IHRoaXMuYnlJZCgnbmF2LWVuY3ljLWNvdW50Jyk7XG4gICAgdGhpcy5uYXZCYWRnZXNDb3VudCA9IHRoaXMuYnlJZCgnbmF2LWJhZGdlcy1jb3VudCcpO1xuICAgIHRoaXMuYnRuTXV0ZSA9IHRoaXMuYnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuc2VnQnRucyA9IEFycmF5LmZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnLnNlZy1idG4nKSk7XG4gICAgdGhpcy5sYWJlbE1vbWVudHVtID0gdGhpcy5ieUlkKCdsYWJlbC1tb21lbnR1bScpO1xuICAgIHRoaXMuc2xpZGVyTW9tZW50dW0gPSB0aGlzLmJ5SWQoJ3NsaWRlci1tb21lbnR1bScpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy52YWxNb21lbnR1bSA9IHRoaXMuYnlJZCgndmFsLW1vbWVudHVtJyk7XG4gICAgdGhpcy5zbGlkZXJTbGl0V2lkdGggPSB0aGlzLmJ5SWQoJ3NsaWRlci1zbGl0LXdpZHRoJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnZhbFNsaXRXaWR0aCA9IHRoaXMuYnlJZCgndmFsLXNsaXQtd2lkdGgnKTtcbiAgICB0aGlzLnNsaWRlclNsaXRTZXAgPSB0aGlzLmJ5SWQoJ3NsaWRlci1zbGl0LXNlcCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy52YWxTbGl0U2VwID0gdGhpcy5ieUlkKCd2YWwtc2xpdC1zZXAnKTtcbiAgICB0aGlzLnNsaWRlcldhdmVsZW5ndGggPSB0aGlzLmJ5SWQoJ3NsaWRlci13YXZlbGVuZ3RoJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnZhbFdhdmVsZW5ndGggPSB0aGlzLmJ5SWQoJ3ZhbC13YXZlbGVuZ3RoJyk7XG5cbiAgICB0aGlzLmJ0bkZpcmVTdHJlYW0gPSB0aGlzLmJ5SWQoJ2J0bi1maXJlLXN0cmVhbScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuRGV0ZWN0b3IgPSB0aGlzLmJ5SWQoJ2J0bi1kZXRlY3RvcicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZGV0U3RhdGVMYWJlbCA9IHRoaXMuYnlJZCgnZGV0LXN0YXRlLWxhYmVsJyk7XG4gICAgdGhpcy5kZXRTdWJMYWJlbCA9IHRoaXMuYnlJZCgnZGV0LXN1Yi1sYWJlbCcpO1xuICAgIHRoaXMuY2hrVGhlb3J5ID0gdGhpcy5ieUlkKCdjaGstdGhlb3J5JykgYXMgSFRNTElucHV0RWxlbWVudDtcblxuICAgIHRoaXMud2l6YXJkQ2FyZCA9IHRoaXMuYnlJZCgnd2l6YXJkLWNhcmQnKTtcbiAgICB0aGlzLndpemFyZFN0ZXBUYWcgPSB0aGlzLmJ5SWQoJ3dpemFyZC1zdGVwLXRhZycpO1xuICAgIHRoaXMud2l6YXJkVGl0bGUgPSB0aGlzLmJ5SWQoJ3dpemFyZC10aXRsZScpO1xuICAgIHRoaXMud2l6YXJkQm9keSA9IHRoaXMuYnlJZCgnd2l6YXJkLWJvZHknKTtcbiAgICB0aGlzLndpemFyZEhpbnQgPSB0aGlzLmJ5SWQoJ3dpemFyZC1oaW50Jyk7XG4gICAgdGhpcy5idG5XaXphcmROZXh0ID0gdGhpcy5ieUlkKCdidG4td2l6YXJkLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuY29uY2VwdFBvcHVwID0gdGhpcy5ieUlkKCdjb25jZXB0LXBvcHVwJyk7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUgPSB0aGlzLmJ5SWQoJ2NvbmNlcHQtdGl0bGUnKTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5ID0gdGhpcy5ieUlkKCdjb25jZXB0LWJvZHknKTtcbiAgICB0aGlzLmNvbmNlcHRSZWFsV29ybGQgPSB0aGlzLmJ5SWQoJ2NvbmNlcHQtcmVhbHdvcmxkJyk7XG5cbiAgICB0aGlzLnRvYXN0QmFubmVyID0gdGhpcy5ieUlkKCd0b2FzdC1iYW5uZXInKTtcbiAgICB0aGlzLnRvYXN0SWNvbiA9IHRoaXMuYnlJZCgndG9hc3QtaWNvbicpO1xuICAgIHRoaXMudG9hc3RUaXRsZSA9IHRoaXMuYnlJZCgndG9hc3QtdGl0bGUnKTtcbiAgICB0aGlzLnRvYXN0U3ViID0gdGhpcy5ieUlkKCd0b2FzdC1zdWInKTtcblxuICAgIHRoaXMubW9kYWxPdmVybGF5ID0gdGhpcy5ieUlkKCdtb2RhbC1vdmVybGF5Jyk7XG4gICAgdGhpcy5tb2RhbFRpdGxlID0gdGhpcy5ieUlkKCdtb2RhbC10aXRsZScpO1xuICAgIHRoaXMubW9kYWxCb2R5ID0gdGhpcy5ieUlkKCdtb2RhbC1ib2R5Jyk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnlJZChpZDogc3RyaW5nKTogSFRNTEVsZW1lbnQge1xuICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gZWw7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5ieUlkKCdidG4tc3RhcnQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGFydCgpKTtcblxuICAgIHRoaXMuc2VnQnRucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgdHlwZSA9IGJ0bi5kYXRhc2V0LnBhcnRpY2xlIGFzIFBhcnRpY2xlVHlwZTtcbiAgICAgICAgdGhpcy5jYi5vblBhcnRpY2xlQ2hhbmdlKHR5cGUpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNsaWRlck1vbWVudHVtLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vbk1vbWVudHVtQ2hhbmdlKHBhcnNlRmxvYXQodGhpcy5zbGlkZXJNb21lbnR1bS52YWx1ZSkpO1xuICAgIH0pO1xuICAgIHRoaXMuc2xpZGVyU2xpdFdpZHRoLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblNsaXRXaWR0aENoYW5nZShwYXJzZUZsb2F0KHRoaXMuc2xpZGVyU2xpdFdpZHRoLnZhbHVlKSk7XG4gICAgfSk7XG4gICAgdGhpcy5zbGlkZXJTbGl0U2VwLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblNsaXRTZXBDaGFuZ2UocGFyc2VGbG9hdCh0aGlzLnNsaWRlclNsaXRTZXAudmFsdWUpKTtcbiAgICB9KTtcbiAgICB0aGlzLnNsaWRlcldhdmVsZW5ndGguYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uV2F2ZWxlbmd0aENoYW5nZShwYXJzZUZsb2F0KHRoaXMuc2xpZGVyV2F2ZWxlbmd0aC52YWx1ZSkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5ieUlkKCdidG4tZmlyZS1vbmUnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25GaXJlT25lKCkpO1xuICAgIHRoaXMuYnlJZCgnYnRuLWZpcmUtYnVyc3QnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25GaXJlQnVyc3QoKSk7XG4gICAgdGhpcy5idG5GaXJlU3RyZWFtLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZVN0cmVhbSgpKTtcbiAgICB0aGlzLmJ5SWQoJ2J0bi1jbGVhcicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNsZWFyU2NyZWVuKCkpO1xuICAgIHRoaXMuYnRuRGV0ZWN0b3IuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlRGV0ZWN0b3IoKSk7XG4gICAgdGhpcy5jaGtUaGVvcnkuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZVRoZW9yeSh0aGlzLmNoa1RoZW9yeS5jaGVja2VkKSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgICB0aGlzLmJ5SWQoJ2J0bi10dXRvcmlhbCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJlc3RhcnRUdXRvcmlhbCgpKTtcblxuICAgIHRoaXMuYnRuV2l6YXJkTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25XaXphcmROZXh0KCkpO1xuICAgIHRoaXMuYnlJZCgnYnRuLXdpemFyZC1za2lwJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uV2l6YXJkU2tpcCgpKTtcblxuICAgIHRoaXMuYnlJZCgnYnRuLWNvbmNlcHQtY2xvc2UnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGlkZUNvbmNlcHRQb3B1cCgpKTtcbiAgICB0aGlzLmJ5SWQoJ2J0bi1jb25jZXB0LW9rJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uUGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuaGlkZUNvbmNlcHRQb3B1cCgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnlJZCgnYnRuLWNvbmNlcHQtZW5jeWMnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5oaWRlQ29uY2VwdFBvcHVwKCk7XG4gICAgICB0aGlzLm9wZW5Nb2RhbCgnZW5jeWNsb3BlZGlhJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ5SWQoJ2J0bi1taXNzaW9ucycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5Nb2RhbCgnbWlzc2lvbnMnKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ5SWQoJ2J0bi1lbmN5Y2xvcGVkaWEnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25QbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuTW9kYWwoJ2VuY3ljbG9wZWRpYScpO1xuICAgIH0pO1xuICAgIHRoaXMuYnlJZCgnYnRuLWJhZGdlcycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5Nb2RhbCgnYmFkZ2VzJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ5SWQoJ2J0bi1tb2RhbC1jbG9zZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgICB0aGlzLm1vZGFsT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMubW9kYWxPdmVybGF5KSB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dHYW1lcGxheSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTYWZlQmVuY2hCb3VuZHMoKTogeyB0b3A6IG51bWJlcjsgYm90dG9tOiBudW1iZXIgfSB7XG4gICAgaWYgKHRoaXMuaHVkLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIHJldHVybiB7IHRvcDogMjQsIGJvdHRvbTogd2luZG93LmlubmVySGVpZ2h0IC0gMjQgfTtcbiAgICB9XG4gICAgY29uc3QgdG9wUmVjdCA9IHRoaXMudG9wQmFyLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGRlY2tSZWN0ID0gdGhpcy5jb250cm9sRGVjay5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICByZXR1cm4ge1xuICAgICAgdG9wOiB0b3BSZWN0LmJvdHRvbSA+IDAgPyB0b3BSZWN0LmJvdHRvbSA6IDY0LFxuICAgICAgYm90dG9tOiBkZWNrUmVjdC50b3AgPiAwID8gZGVja1JlY3QudG9wIDogd2luZG93LmlubmVySGVpZ2h0IC0gMTMwLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc3luY0NvbnRyb2xzKHBhcmFtczogU2ltUGFyYW1zLCBzaG90czogbnVtYmVyLCBzYXZlOiBTYXZlRGF0YSwgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNlZ0J0bnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmRhdGFzZXQucGFydGljbGUgPT09IHBhcmFtcy5wYXJ0aWNsZVR5cGUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYWJlbE1vbWVudHVtLnRleHRDb250ZW50ID1cbiAgICAgIHBhcmFtcy5wYXJ0aWNsZVR5cGUgPT09ICdwaG90b24nID8gJ1Bob3RvbiBFbmVyZ3knIDpcbiAgICAgIHBhcmFtcy5wYXJ0aWNsZVR5cGUgPT09ICdhdG9tJyA/ICdNYXNzIC8gU3BlZWQnIDogJ1NwZWVkIC8gRW5lcmd5JztcblxuICAgIHRoaXMuc2xpZGVyTW9tZW50dW0udmFsdWUgPSBTdHJpbmcocGFyYW1zLm1vbWVudHVtU2NhbGUpO1xuICAgIHRoaXMudmFsTW9tZW50dW0udGV4dENvbnRlbnQgPSBgJHtwYXJhbXMubW9tZW50dW1TY2FsZS50b0ZpeGVkKDIpfVx1MDBEN2A7XG5cbiAgICB0aGlzLnNsaWRlclNsaXRXaWR0aC52YWx1ZSA9IFN0cmluZyhwYXJhbXMuc2xpdFdpZHRoKTtcbiAgICB0aGlzLnZhbFNsaXRXaWR0aC50ZXh0Q29udGVudCA9IGAke3BhcmFtcy5zbGl0V2lkdGgudG9GaXhlZCgyKX0gXHUwM0JDbWA7XG5cbiAgICB0aGlzLnNsaWRlclNsaXRTZXAudmFsdWUgPSBTdHJpbmcocGFyYW1zLnNsaXRTZXBhcmF0aW9uKTtcbiAgICB0aGlzLnZhbFNsaXRTZXAudGV4dENvbnRlbnQgPSBgJHtwYXJhbXMuc2xpdFNlcGFyYXRpb24udG9GaXhlZCgyKX0gXHUwM0JDbWA7XG5cbiAgICB0aGlzLnNsaWRlcldhdmVsZW5ndGgudmFsdWUgPSBTdHJpbmcocGFyYW1zLndhdmVsZW5ndGhTY2FsZSk7XG4gICAgdGhpcy52YWxXYXZlbGVuZ3RoLnRleHRDb250ZW50ID0gYCR7cGFyYW1zLndhdmVsZW5ndGhTY2FsZS50b0ZpeGVkKDIpfVx1MDBEN2A7XG5cbiAgICB0aGlzLmJ0bkZpcmVTdHJlYW0uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcGFyYW1zLnN0cmVhbWluZyk7XG4gICAgdGhpcy5idG5GaXJlU3RyZWFtLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKHBhcmFtcy5zdHJlYW1pbmcpKTtcbiAgICB0aGlzLmJ0bkZpcmVTdHJlYW0udGV4dENvbnRlbnQgPSBwYXJhbXMuc3RyZWFtaW5nID8gJ1N0b3AgU3RyZWFtJyA6ICdTdHJlYW0nO1xuXG4gICAgdGhpcy5idG5EZXRlY3Rvci5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBwYXJhbXMuZGV0ZWN0b3JPbik7XG4gICAgdGhpcy5idG5EZXRlY3Rvci5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhwYXJhbXMuZGV0ZWN0b3JPbikpO1xuICAgIHRoaXMuZGV0U3RhdGVMYWJlbC50ZXh0Q29udGVudCA9IHBhcmFtcy5kZXRlY3Rvck9uID8gJ0RFVEVDVE9SOiBPTicgOiAnREVURUNUT1I6IE9GRic7XG4gICAgdGhpcy5kZXRTdWJMYWJlbC50ZXh0Q29udGVudCA9IHBhcmFtcy5kZXRlY3Rvck9uXG4gICAgICA/ICdXYXZlIENvbGxhcHNlZCAoMiBCYW5kcyknXG4gICAgICA6ICdXYXZlIEludGVyZmVyZW5jZSBBY3RpdmUnO1xuXG4gICAgdGhpcy5zdGF0dXNEb3QuY2xhc3NMaXN0LnRvZ2dsZSgnY29sbGFwc2VkJywgcGFyYW1zLmRldGVjdG9yT24pO1xuICAgIHRoaXMubW9kZUJhZGdlLmNsYXNzTGlzdC50b2dnbGUoJ2NvbGxhcHNlZCcsIHBhcmFtcy5kZXRlY3Rvck9uKTtcbiAgICB0aGlzLm1vZGVCYWRnZS50ZXh0Q29udGVudCA9IHBhcmFtcy5kZXRlY3Rvck9uID8gJ0NPTExBUFNFIE1PREUnIDogJ1dBVkUgTU9ERSc7XG5cbiAgICB0aGlzLmNoa1RoZW9yeS5jaGVja2VkID0gcGFyYW1zLnNob3dUaGVvcnlDdXJ2ZTtcblxuICAgIGNvbnN0IHsgZGlzcGxheU5tLCB1bml0TGFiZWwgfSA9IGNvbXB1dGVFZmZlY3RpdmVXYXZlbGVuZ3RoKHBhcmFtcyk7XG4gICAgdGhpcy5zdGF0U2hvdHMudGV4dENvbnRlbnQgPSBzaG90cy50b0xvY2FsZVN0cmluZygpO1xuICAgIHRoaXMuc3RhdExhbWJkYS50ZXh0Q29udGVudCA9IGAke2Rpc3BsYXlObX0gJHt1bml0TGFiZWx9YDtcbiAgICB0aGlzLnN0YXRTY29yZS50ZXh0Q29udGVudCA9IHNhdmUuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcblxuICAgIHRoaXMubmF2TWlzc2lvbnNDb3VudC50ZXh0Q29udGVudCA9IGAke3NhdmUuY29tcGxldGVkTWlzc2lvbnMubGVuZ3RofS8ke0xBQl9NSVNTSU9OUy5sZW5ndGh9YDtcbiAgICB0aGlzLm5hdkVuY3ljQ291bnQudGV4dENvbnRlbnQgPSBgJHtzYXZlLnVubG9ja2VkRW5jeWNsb3BlZGlhLmxlbmd0aH0vJHtFTkNZQ0xPUEVESUFfRU5UUklFUy5sZW5ndGh9YDtcbiAgICB0aGlzLm5hdkJhZGdlc0NvdW50LnRleHRDb250ZW50ID0gYCR7c2F2ZS51bmxvY2tlZEJhZGdlcy5sZW5ndGh9LyR7TEFCX0JBREdFUy5sZW5ndGh9YDtcblxuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcblxuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsKSB7XG4gICAgICB0aGlzLnJlbmRlck1vZGFsQ29udGVudChzYXZlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlV2l6YXJkKHN0ZXBJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckhpZ2hsaWdodCgpO1xuICAgIGlmIChzdGVwSW5kZXggPCAwIHx8IHN0ZXBJbmRleCA+PSBXSVpBUkRfU1RFUFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLndpemFyZENhcmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3RlcCA9IFdJWkFSRF9TVEVQU1tzdGVwSW5kZXhdO1xuICAgIHRoaXMud2l6YXJkQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLndpemFyZFN0ZXBUYWcudGV4dENvbnRlbnQgPSBgU1RFUCAke3N0ZXBJbmRleCArIDF9IE9GICR7V0laQVJEX1NURVBTLmxlbmd0aH1gO1xuICAgIHRoaXMud2l6YXJkVGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgIHRoaXMud2l6YXJkQm9keS50ZXh0Q29udGVudCA9IHN0ZXAuYm9keTtcbiAgICB0aGlzLndpemFyZEhpbnQudGV4dENvbnRlbnQgPSBzdGVwLmhpbnQ7XG4gICAgdGhpcy5idG5XaXphcmROZXh0LnRleHRDb250ZW50ID0gc3RlcEluZGV4ID09PSBXSVpBUkRfU1RFUFMubGVuZ3RoIC0gMSA/ICdGaW5pc2ggVG91cicgOiAnTmV4dCc7XG5cbiAgICAvLyBLZWVwIHdpemFyZCBjYXJkIHN0cmljdGx5IGJlbG93IHRoZSB0b3AgdGVsZW1ldHJ5IGJhciBvbiBsYW5kc2NhcGUvZGVza3RvcCB2aWV3cG9ydHNcbiAgICBjb25zdCBpc1BvcnRyYWl0UGhvbmUgPSB3aW5kb3cuaW5uZXJXaWR0aCA8PSA2MDAgJiYgd2luZG93LmlubmVySGVpZ2h0ID4gd2luZG93LmlubmVyV2lkdGg7XG4gICAgaWYgKCFpc1BvcnRyYWl0UGhvbmUpIHtcbiAgICAgIGNvbnN0IHRvcFJlY3QgPSB0aGlzLnRvcEJhci5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIHRoaXMud2l6YXJkQ2FyZC5zdHlsZS50b3AgPSBgJHtNYXRoLm1heCg1NCwgTWF0aC5jZWlsKHRvcFJlY3QuYm90dG9tICsgOCkpfXB4YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53aXphcmRDYXJkLnN0eWxlLnRvcCA9ICcnO1xuICAgIH1cblxuICAgIGlmIChzdGVwLmhpZ2hsaWdodFNlbGVjdG9yKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKHN0ZXAuaGlnaGxpZ2h0U2VsZWN0b3IpO1xuICAgICAgaWYgKHRhcmdldCkge1xuICAgICAgICB0YXJnZXQuY2xhc3NMaXN0LmFkZCgnd2l6YXJkLWhpZ2hsaWdodCcpO1xuICAgICAgICB0aGlzLmhpZ2hsaWdodGVkRWwgPSB0YXJnZXQ7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckhpZ2hsaWdodCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5oaWdobGlnaHRlZEVsKSB7XG4gICAgICB0aGlzLmhpZ2hsaWdodGVkRWwuY2xhc3NMaXN0LnJlbW92ZSgnd2l6YXJkLWhpZ2hsaWdodCcpO1xuICAgICAgdGhpcy5oaWdobGlnaHRlZEVsID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0NvbmNlcHRQb3B1cCh0cmlnZ2VyOiBDb25jZXB0VHJpZ2dlcik6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gdHJpZ2dlci50aXRsZTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gdHJpZ2dlci5ib2R5O1xuICAgIHRoaXMuY29uY2VwdFJlYWxXb3JsZC50ZXh0Q29udGVudCA9IHRyaWdnZXIucmVhbFdvcmxkO1xuICAgIHRoaXMuY29uY2VwdFBvcHVwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGhpZGVDb25jZXB0UG9wdXAoKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0UG9wdXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RvYXN0KGljb246IHN0cmluZywgdGl0bGU6IHN0cmluZywgc3VidGl0bGU6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RJY29uLnRleHRDb250ZW50ID0gaWNvbjtcbiAgICB0aGlzLnRvYXN0VGl0bGUudGV4dENvbnRlbnQgPSB0aXRsZTtcbiAgICB0aGlzLnRvYXN0U3ViLnRleHRDb250ZW50ID0gc3VidGl0bGU7XG4gICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy50b2FzdEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudG9hc3RUaW1lciA9IG51bGw7XG4gICAgfSwgMzQwMCk7XG4gIH1cblxuICBwdWJsaWMgb3Blbk1vZGFsKGtpbmQ6ICdtaXNzaW9ucycgfCAnZW5jeWNsb3BlZGlhJyB8ICdiYWRnZXMnLCBzYXZlPzogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0ga2luZDtcbiAgICB0aGlzLm1vZGFsT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBpZiAoc2F2ZSkge1xuICAgICAgdGhpcy5yZW5kZXJNb2RhbENvbnRlbnQoc2F2ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFJlcXVlc3QgcmVmcmVzaCB2aWEgY3VzdG9tIGV2ZW50IG9yIHdhaXQgZm9yIG5leHQgc3luY1xuICAgICAgd2luZG93LmRpc3BhdGNoRXZlbnQobmV3IEN1c3RvbUV2ZW50KCdsYWItcmVmcmVzaC1tb2RhbCcpKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY2xvc2VNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gbnVsbDtcbiAgICB0aGlzLm1vZGFsT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJNb2RhbENvbnRlbnQoc2F2ZTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlTW9kYWwpIHJldHVybjtcblxuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsID09PSAnbWlzc2lvbnMnKSB7XG4gICAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSAnTGFiIE1pc3Npb25zICYgUHJlZGljdGlvbnMnO1xuICAgICAgdGhpcy5tb2RhbEJvZHkuaW5uZXJIVE1MID0gJyc7XG5cbiAgICAgIGZvciAoY29uc3QgbSBvZiBMQUJfTUlTU0lPTlMpIHtcbiAgICAgICAgY29uc3QgZG9uZSA9IHNhdmUuY29tcGxldGVkTWlzc2lvbnMuaW5jbHVkZXMobS5pZCk7XG4gICAgICAgIGNvbnN0IHBpY2tlZCA9IHNhdmUucHJlZGljdGlvbnNbbS5pZF07XG5cbiAgICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBjYXJkLmNsYXNzTmFtZSA9IGBjYXJkLWl0ZW0gJHtkb25lID8gJ3VubG9ja2VkJyA6ICcnfWA7XG5cbiAgICAgICAgY29uc3QgaGVhZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBoZWFkLmNsYXNzTmFtZSA9ICdjYXJkLWhlYWQnO1xuICAgICAgICBoZWFkLmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhcmQtdGl0bGVcIj4ke20udGl0bGV9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdHVzLXBpbGwgJHtkb25lID8gJ2RvbmUnIDogJyd9XCI+JHtkb25lID8gJ0NPTVBMRVRFRCBcdTI3MTMnIDogYCske20ucG9pbnRzfSBQVFNgfTwvc3Bhbj5cbiAgICAgICAgYDtcblxuICAgICAgICBjb25zdCBkZXNjID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgncCcpO1xuICAgICAgICBkZXNjLmNsYXNzTmFtZSA9ICdjYXJkLWRlc2MnO1xuICAgICAgICBkZXNjLnRleHRDb250ZW50ID0gbS5nb2FsVGV4dDtcblxuICAgICAgICBjb25zdCBwcmVkQm94ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIHByZWRCb3guY2xhc3NOYW1lID0gJ3ByZWRpY3Rpb24tYm94JztcblxuICAgICAgICBjb25zdCBxID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIHEuY2xhc3NOYW1lID0gJ3ByZWRpY3Rpb24tcSc7XG4gICAgICAgIHEudGV4dENvbnRlbnQgPSBtLnByZWRpY3Rpb25RdWVzdGlvbjtcbiAgICAgICAgcHJlZEJveC5hcHBlbmRDaGlsZChxKTtcblxuICAgICAgICBjb25zdCBvcHRzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIG9wdHMuY2xhc3NOYW1lID0gJ3ByZWRpY3Rpb24tb3B0cyc7XG5cbiAgICAgICAgZm9yIChjb25zdCBvcHQgb2YgbS5wcmVkaWN0aW9uT3B0aW9ucykge1xuICAgICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgICAgYnRuLmNsYXNzTmFtZSA9IGBidG4tcHJlZGljdCAke3BpY2tlZCA9PT0gb3B0LmlkID8gJ3NlbGVjdGVkJyA6ICcnfWA7XG4gICAgICAgICAgbGV0IGxhYmVsID0gb3B0LmxhYmVsO1xuICAgICAgICAgIGlmIChkb25lICYmIHBpY2tlZCA9PT0gb3B0LmlkKSB7XG4gICAgICAgICAgICBsYWJlbCArPSBvcHQuY29ycmVjdCA/ICcgXHUyNzEzIFJpZ2h0IScgOiAnIChTdXJwcmlzaW5nLCByaWdodCEpJztcbiAgICAgICAgICB9XG4gICAgICAgICAgYnRuLnRleHRDb250ZW50ID0gbGFiZWw7XG4gICAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5jYi5vblNlbGVjdFByZWRpY3Rpb24obS5pZCwgb3B0LmlkKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBvcHRzLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICAgIH1cblxuICAgICAgICBwcmVkQm94LmFwcGVuZENoaWxkKG9wdHMpO1xuICAgICAgICBjYXJkLmFwcGVuZENoaWxkKGhlYWQpO1xuICAgICAgICBjYXJkLmFwcGVuZENoaWxkKGRlc2MpO1xuICAgICAgICBjYXJkLmFwcGVuZENoaWxkKHByZWRCb3gpO1xuICAgICAgICB0aGlzLm1vZGFsQm9keS5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ2VuY3ljbG9wZWRpYScpIHtcbiAgICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9ICdRdWFudHVtIE9wdGljcyBFbmN5Y2xvcGVkaWEnO1xuICAgICAgdGhpcy5tb2RhbEJvZHkuaW5uZXJIVE1MID0gJyc7XG5cbiAgICAgIGZvciAoY29uc3QgZW50cnkgb2YgRU5DWUNMT1BFRElBX0VOVFJJRVMpIHtcbiAgICAgICAgY29uc3QgdW5sb2NrZWQgPSBzYXZlLnVubG9ja2VkRW5jeWNsb3BlZGlhLmluY2x1ZGVzKGVudHJ5LmlkKTtcbiAgICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBjYXJkLmNsYXNzTmFtZSA9IGBjYXJkLWl0ZW0gJHt1bmxvY2tlZCA/ICd1bmxvY2tlZCcgOiAnbG9ja2VkJ31gO1xuXG4gICAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLWhlYWRcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FyZC10aXRsZVwiPiR7dW5sb2NrZWQgPyBlbnRyeS50aXRsZSA6ICdcdUQ4M0RcdUREMTIgVW5kaXNjb3ZlcmVkIENvbmNlcHQnfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhdHVzLXBpbGwgJHt1bmxvY2tlZCA/ICdkb25lJyA6ICcnfVwiPiR7dW5sb2NrZWQgPyAnVU5MT0NLRUQnIDogJ0xPQ0tFRCd9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxwIGNsYXNzPVwiY2FyZC1kZXNjXCI+JHt1bmxvY2tlZCA/IGVudHJ5LmV4cGxhbmF0aW9uIDogJ0V4cGVyaW1lbnQgd2l0aCB0aGUgYmVuY2ggdG9vbHMgYW5kIExhYiBNaXNzaW9ucyB0byB1bmxvY2sgdGhpcyBlbmN5Y2xvcGVkaWEgZW50cnkuJ308L3A+XG4gICAgICAgICAgJHt1bmxvY2tlZCA/IGA8ZGl2IGNsYXNzPVwiY2FyZC1leHRyYVwiPiR7ZW50cnkucmVhbFdvcmxkfTwvZGl2PmAgOiAnJ31cbiAgICAgICAgYDtcbiAgICAgICAgdGhpcy5tb2RhbEJvZHkuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWwgPT09ICdiYWRnZXMnKSB7XG4gICAgICB0aGlzLm1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSAnTGFiIEJhZGdlcyAmIFJlc2VhcmNoIEF3YXJkcyc7XG4gICAgICB0aGlzLm1vZGFsQm9keS5pbm5lckhUTUwgPSAnJztcblxuICAgICAgY29uc3QgZ3JpZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZ3JpZC5jbGFzc05hbWUgPSAnYmFkZ2UtZ3JpZCc7XG5cbiAgICAgIGZvciAoY29uc3QgYmFkZ2Ugb2YgTEFCX0JBREdFUykge1xuICAgICAgICBjb25zdCBlYXJuZWQgPSBzYXZlLnVubG9ja2VkQmFkZ2VzLmluY2x1ZGVzKGJhZGdlLmlkKTtcbiAgICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBjYXJkLmNsYXNzTmFtZSA9IGBiYWRnZS1jYXJkICR7ZWFybmVkID8gJ2Vhcm5lZCcgOiAnJ31gO1xuICAgICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2UtaWNvblwiPiR7ZWFybmVkID8gYmFkZ2UuaWNvbiA6ICdcdUQ4M0RcdUREMTInfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYWRnZS1uYW1lXCI+JHtiYWRnZS5uYW1lfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYWRnZS1yZXFcIj4ke2JhZGdlLmRlc2NyaXB0aW9ufTwvZGl2PlxuICAgICAgICBgO1xuICAgICAgICBncmlkLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLm1vZGFsQm9keS5hcHBlbmRDaGlsZChncmlkKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgQ09OQ0VQVF9UUklHR0VSUyxcbiAgRU5DWUNMT1BFRElBX0VOVFJJRVMsXG4gIExBQl9CQURHRVMsXG4gIExBQl9NSVNTSU9OUyxcbiAgV0laQVJEX1NURVBTLFxufSBmcm9tICcuL2NvbnRlbnQnO1xuaW1wb3J0IHtcbiAgYnVpbGREaXN0cmlidXRpb24sXG4gIGNvbXB1dGVFZmZlY3RpdmVXYXZlbGVuZ3RoLFxuICBISVNUT0dSQU1fQklOUyxcbiAgc2FtcGxlTGFuZGluZ1ksXG4gIHR5cGUgRGlzdHJpYnV0aW9uQ2FjaGUsXG59IGZyb20gJy4vcGh5c2ljcyc7XG5pbXBvcnQgeyBCZW5jaFJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgeyBERUZBVUxUX1NBVkUsIGxvYWRMYWJTYXZlLCBwZXJzaXN0TGFiU2F2ZSwgc2V0dXBMYWJBdXRvU2F2ZSB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7XG4gIEFjdGl2ZVBhcnRpY2xlLFxuICBQYXJ0aWNsZVR5cGUsXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5IaXQsXG4gIFNjcmVlblN0YXRlLFxuICBTaW1QYXJhbXMsXG4gIFdhdmVSaXBwbGUsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgTGFiVUkgfSBmcm9tICcuL3VpJztcblxuY29uc3QgTUFYX1JFTkRFUkVEX0hJVFMgPSAyNjAwO1xuY29uc3QgTUFYX0FDVElWRV9QQVJUSUNMRVMgPSAxODA7XG5cbmNsYXNzIFF1YW50dW1TbGl0TGFiIHtcbiAgcHJpdmF0ZSByZW5kZXJlcjogQmVuY2hSZW5kZXJlcjtcbiAgcHJpdmF0ZSBhdWRpbzogTGFiQXVkaW87XG4gIHByaXZhdGUgdWk6IExhYlVJO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgbGFzdFJhZlRpbWUgPSAwO1xuXG4gIHByaXZhdGUgcGFyYW1zOiBTaW1QYXJhbXMgPSB7XG4gICAgcGFydGljbGVUeXBlOiAnZWxlY3Ryb24nLFxuICAgIG1vbWVudHVtU2NhbGU6IDEuMCxcbiAgICBzbGl0V2lkdGg6IDEuMCxcbiAgICBzbGl0U2VwYXJhdGlvbjogMS4yLFxuICAgIHdhdmVsZW5ndGhTY2FsZTogMS4wLFxuICAgIGRldGVjdG9yT246IGZhbHNlLFxuICAgIHNob3dUaGVvcnlDdXJ2ZTogdHJ1ZSxcbiAgICBzdHJlYW1pbmc6IGZhbHNlLFxuICB9O1xuXG4gIHByaXZhdGUgZGlzdDogRGlzdHJpYnV0aW9uQ2FjaGU7XG4gIHByaXZhdGUgcGFydGljbGVzOiBBY3RpdmVQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgaGl0czogU2NyZWVuSGl0W10gPSBbXTtcbiAgcHJpdmF0ZSBoaXN0b2dyYW0gPSBuZXcgSW50MzJBcnJheShISVNUT0dSQU1fQklOUyk7XG4gIHByaXZhdGUgaGlzdG9ncmFtTWF4ID0gMTtcbiAgcHJpdmF0ZSB0b3RhbFNjcmVlblNob3RzID0gMDtcbiAgcHJpdmF0ZSByaXBwbGVzOiBXYXZlUmlwcGxlW10gPSBbXTtcblxuICBwcml2YXRlIG5leHRQYXJ0aWNsZUlkID0gMTtcbiAgcHJpdmF0ZSBzdHJlYW1BY2N1bXVsYXRvciA9IDA7XG4gIHByaXZhdGUgYnVyc3RRdWV1ZSA9IDA7XG4gIHByaXZhdGUgYnVyc3RBY2N1bXVsYXRvciA9IDA7XG4gIHByaXZhdGUgbXV6emxlRmxhc2ggPSAwO1xuICBwcml2YXRlIGNvbGxhcHNlRmxhc2ggPSAwO1xuXG4gIC8vIFNlc3Npb24gZXhwZXJpbWVudCBjb3VudGVycyBmb3IgbWlzc2lvbnMvd2l6YXJkXG4gIHByaXZhdGUgZWxlY3Ryb25XYXZlU2hvdHMgPSAwO1xuICBwcml2YXRlIGNvbGxhcHNlZFNob3RzID0gMDtcbiAgcHJpdmF0ZSBwaG90b25XYXZlU2hvdHMgPSAwO1xuICBwcml2YXRlIGF0b21TaG90cyA9IDA7XG4gIHByaXZhdGUgb3B0aWNzVHVuZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtb21lbnR1bVR1bmVkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAtMTtcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiZW5jaC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IEJlbmNoUmVuZGVyZXIoY2FudmFzKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gICAgdGhpcy5kaXN0ID0gYnVpbGREaXN0cmlidXRpb24odGhpcy5wYXJhbXMpO1xuXG4gICAgdGhpcy51aSA9IG5ldyBMYWJVSSh7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0TGFiKCksXG4gICAgICBvblBhcnRpY2xlQ2hhbmdlOiAodCkgPT4gdGhpcy5zZXRQYXJ0aWNsZVR5cGUodCksXG4gICAgICBvbk1vbWVudHVtQ2hhbmdlOiAodikgPT4gdGhpcy5zZXRNb21lbnR1bSh2KSxcbiAgICAgIG9uU2xpdFdpZHRoQ2hhbmdlOiAodikgPT4gdGhpcy5zZXRTbGl0V2lkdGgodiksXG4gICAgICBvblNsaXRTZXBDaGFuZ2U6ICh2KSA9PiB0aGlzLnNldFNsaXRTZXBhcmF0aW9uKHYpLFxuICAgICAgb25XYXZlbGVuZ3RoQ2hhbmdlOiAodikgPT4gdGhpcy5zZXRXYXZlbGVuZ3RoKHYpLFxuICAgICAgb25GaXJlT25lOiAoKSA9PiB0aGlzLmZpcmVTaW5nbGUoKSxcbiAgICAgIG9uRmlyZUJ1cnN0OiAoKSA9PiB0aGlzLmZpcmVCdXJzdCg1MCksXG4gICAgICBvblRvZ2dsZVN0cmVhbTogKCkgPT4gdGhpcy50b2dnbGVTdHJlYW0oKSxcbiAgICAgIG9uQ2xlYXJTY3JlZW46ICgpID0+IHRoaXMuY2xlYXJTY3JlZW4odHJ1ZSksXG4gICAgICBvblRvZ2dsZURldGVjdG9yOiAoKSA9PiB0aGlzLnNldERldGVjdG9yKCF0aGlzLnBhcmFtcy5kZXRlY3Rvck9uKSxcbiAgICAgIG9uVG9nZ2xlVGhlb3J5OiAoc2hvdykgPT4ge1xuICAgICAgICB0aGlzLnBhcmFtcy5zaG93VGhlb3J5Q3VydmUgPSBzaG93O1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaSgpO1xuICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgfSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH0sXG4gICAgICBvbldpemFyZE5leHQ6ICgpID0+IHRoaXMuYWR2YW5jZVdpemFyZCgpLFxuICAgICAgb25XaXphcmRTa2lwOiAoKSA9PiB0aGlzLmZpbmlzaFdpemFyZCgpLFxuICAgICAgb25SZXN0YXJ0VHV0b3JpYWw6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VWkoKTtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgICAgICB0aGlzLnVpLnVwZGF0ZVdpemFyZCh0aGlzLnR1dG9yaWFsU3RlcCk7XG4gICAgICB9LFxuICAgICAgb25TZWxlY3RQcmVkaWN0aW9uOiAobWlzc2lvbklkLCBvcHRJZCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaSgpO1xuICAgICAgICB0aGlzLnNhdmUucHJlZGljdGlvbnNbbWlzc2lvbklkXSA9IG9wdElkO1xuICAgICAgICB0aGlzLnBlcnNpc3QoKTtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH0sXG4gICAgICBvblBsYXlVaUNsaWNrOiAoKSA9PiB0aGlzLmF1ZGlvLnBsYXlVaSgpLFxuICAgIH0pO1xuXG4gICAgLy8gUHJlLXNlZWQgdGl0bGUgc2NyZWVuIGJhY2tncm91bmQgd2l0aCBhIHZpdmlkIGVtZXJhbGQgaW50ZXJmZXJlbmNlIHBhdHRlcm5cbiAgICB0aGlzLnNlZWRUaXRsZURlbW8oKTtcbiAgICB0aGlzLmJpbmRHbG9iYWxFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyR2FtZUhhbmRsZSgpO1xuICAgIHRoaXMuaHlkcmF0ZVNhdmUoKTtcblxuICAgIC8vIFByZWxvYWQgYXVkaW8gYXNzZXRzIGFzeW5jaHJvbm91c2x5XG4gICAgdm9pZCB0aGlzLmF1ZGlvLnByZWxvYWQoKTtcblxuICAgIC8vIFN0YXJ0IGFuaW1hdGlvbiBsb29wXG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgobm93KSA9PiB0aGlzLmxvb3Aobm93KSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMuc2F2ZSA9IGF3YWl0IGxvYWRMYWJTYXZlKCk7XG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gc2V0dXBMYWJBdXRvU2F2ZSgoKSA9PiB0aGlzLnNhdmUpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIHNlZWRUaXRsZURlbW8oKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhclNjcmVlbihmYWxzZSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzMjA7IGkrKykge1xuICAgICAgdGhpcy5yZWNvcmRIaXQoc2FtcGxlTGFuZGluZ1kodGhpcy5kaXN0KSwgZmFsc2UsICdlbGVjdHJvbicsIHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEdsb2JhbEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5yZW5kZXJlci5yZXNpemUoKSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2xhYi1yZWZyZXNoLW1vZGFsJywgKCkgPT4gdGhpcy51aS5yZW5kZXJNb2RhbENvbnRlbnQodGhpcy5zYXZlKSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgICBpZiAoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0TGFiKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUudGFyZ2V0IGluc3RhbmNlb2YgSFRNTElucHV0RWxlbWVudCB8fCBlLnRhcmdldCBpbnN0YW5jZW9mIEhUTUxUZXh0QXJlYUVsZW1lbnQpIHJldHVybjtcbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmZpcmVTaW5nbGUoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5QicpIHtcbiAgICAgICAgdGhpcy5maXJlQnVyc3QoNTApO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlTJykge1xuICAgICAgICB0aGlzLnRvZ2dsZVN0cmVhbSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlEJykge1xuICAgICAgICB0aGlzLnNldERldGVjdG9yKCF0aGlzLnBhcmFtcy5kZXRlY3Rvck9uKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5QycpIHtcbiAgICAgICAgdGhpcy5jbGVhclNjcmVlbih0cnVlKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJHYW1lSGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICBjb25zdCB7IGRpc3BsYXlObSB9ID0gY29tcHV0ZUVmZmVjdGl2ZVdhdmVsZW5ndGgoc2VsZi5wYXJhbXMpO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogc2VsZi5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IHNlbGYuc2F2ZS5zY29yZSxcbiAgICAgICAgICBsaXZlczogMSxcbiAgICAgICAgICBzaG90czogc2VsZi50b3RhbFNjcmVlblNob3RzLFxuICAgICAgICAgIGRldGVjdG9yT246IHNlbGYucGFyYW1zLmRldGVjdG9yT24sXG4gICAgICAgICAgcGFydGljbGVUeXBlOiBzZWxmLnBhcmFtcy5wYXJ0aWNsZVR5cGUsXG4gICAgICAgICAgZWZmZWN0aXZlTGFtYmRhTm06IGRpc3BsYXlObSxcbiAgICAgICAgICBiYWRnZXNVbmxvY2tlZDogc2VsZi5zYXZlLnVubG9ja2VkQmFkZ2VzLmxlbmd0aCxcbiAgICAgICAgICBtaXNzaW9uc0NvbXBsZXRlZDogc2VsZi5zYXZlLmNvbXBsZXRlZE1pc3Npb25zLmxlbmd0aCxcbiAgICAgICAgICB0dXRvcmlhbFN0ZXA6IHNlbGYudHV0b3JpYWxTdGVwLFxuICAgICAgICAgIHN0cmVhbWluZzogc2VsZi5wYXJhbXMuc3RyZWFtaW5nLFxuICAgICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBkdCA9IDEgLyA2MDtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyBkdCkpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYucmVuZGVyRnJhbWUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBmaXJlQnVyc3QoY291bnQgPSA1MCkge1xuICAgICAgICBzZWxmLmZpcmVCdXJzdChjb3VudCk7XG4gICAgICB9LFxuICAgICAgc2V0RGV0ZWN0b3Iob246IGJvb2xlYW4pIHtcbiAgICAgICAgc2VsZi5zZXREZXRlY3Rvcihvbik7XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TGFiKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVVpKCk7XG5cbiAgICB0aGlzLnVpLnNob3dHYW1lcGxheSgpO1xuICAgIHRoaXMuY2xlYXJTY3JlZW4oZmFsc2UpO1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG5cbiAgICAvLyBMYXVuY2ggc3RlcC1ieS1zdGVwIHdpemFyZCBmb3IgbmV3IGxlYXJuZXJzXG4gICAgaWYgKCF0aGlzLnNhdmUudHV0b3JpYWxDb21wbGV0ZWQpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMudWkudXBkYXRlV2l6YXJkKDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IC0xO1xuICAgICAgdGhpcy51aS51cGRhdGVXaXphcmQoLTEpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIHNldFBhcnRpY2xlVHlwZSh0eXBlOiBQYXJ0aWNsZVR5cGUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXJhbXMucGFydGljbGVUeXBlID09PSB0eXBlKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVVpKCk7XG4gICAgdGhpcy5wYXJhbXMucGFydGljbGVUeXBlID0gdHlwZTtcbiAgICB0aGlzLnJlYnVpbGRQaHlzaWNzKHRydWUpO1xuXG4gICAgaWYgKHR5cGUgPT09ICdhdG9tJykge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgnYXRvbV9zZWxlY3RlZCcpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRNb21lbnR1bSh2YWw6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucGFyYW1zLm1vbWVudHVtU2NhbGUgPSB2YWw7XG4gICAgdGhpcy5tb21lbnR1bVR1bmVkID0gdHJ1ZTtcbiAgICB0aGlzLnJlYnVpbGRQaHlzaWNzKGZhbHNlKTtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDIpIHtcbiAgICAgIHRoaXMuYWR2YW5jZVdpemFyZCgpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRTbGl0V2lkdGgodmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnBhcmFtcy5zbGl0V2lkdGggPSB2YWw7XG4gICAgdGhpcy5vcHRpY3NUdW5lZCA9IHRydWU7XG4gICAgdGhpcy5yZWJ1aWxkUGh5c2ljcyhmYWxzZSk7XG4gICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgnb3B0aWNzX3R1bmVkJyk7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICB0aGlzLmFkdmFuY2VXaXphcmQoKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0U2xpdFNlcGFyYXRpb24odmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnBhcmFtcy5zbGl0U2VwYXJhdGlvbiA9IHZhbDtcbiAgICB0aGlzLm9wdGljc1R1bmVkID0gdHJ1ZTtcbiAgICB0aGlzLnJlYnVpbGRQaHlzaWNzKGZhbHNlKTtcbiAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCdvcHRpY3NfdHVuZWQnKTtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDIpIHtcbiAgICAgIHRoaXMuYWR2YW5jZVdpemFyZCgpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRXYXZlbGVuZ3RoKHZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wYXJhbXMud2F2ZWxlbmd0aFNjYWxlID0gdmFsO1xuICAgIHRoaXMub3B0aWNzVHVuZWQgPSB0cnVlO1xuICAgIHRoaXMucmVidWlsZFBoeXNpY3MoZmFsc2UpO1xuICAgIHRoaXMudHJpZ2dlckNvbmNlcHQoJ29wdGljc190dW5lZCcpO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgdGhpcy5hZHZhbmNlV2l6YXJkKCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIHNldERldGVjdG9yKG9uOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGFyYW1zLmRldGVjdG9yT24gPT09IG9uKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMucGFyYW1zLmRldGVjdG9yT24gPSBvbjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlEZXRlY3Rvcihvbik7XG4gICAgdGhpcy5jb2xsYXBzZUZsYXNoID0gMS4wO1xuXG4gICAgLy8gQ2xlYXIgb2xkIGluY29tcGF0aWJsZSBoaXRzIHNvIHRoZSBpbnN0YW50IHRyYW5zaXRpb24gdG8gMiBiYW5kcyAob3IgYmFjayB0byBzdHJpcGVzKSBpcyBjcnlzdGFsIGNsZWFyXG4gICAgdGhpcy5jbGVhclNjcmVlbihmYWxzZSk7XG4gICAgdGhpcy5yZWJ1aWxkUGh5c2ljcyhmYWxzZSk7XG5cbiAgICBpZiAob24pIHtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQoJ2RldGVjdG9yX2FjdGl2YXRlZCcpO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAzKSB7XG4gICAgICAgIHRoaXMuYWR2YW5jZVdpemFyZCgpO1xuICAgICAgfVxuICAgICAgLy8gRmlyZSBhIHF1aWNrIGF1dG9tYXRpYyBzYW1wbGUgdm9sbGV5IG9mIDI0IHBhcnRpY2xlcyBpZiBub3Qgc3RyZWFtaW5nIHNvIHBsYXllciBzZWVzIGltbWVkaWF0ZSBjb2xsYXBzZVxuICAgICAgaWYgKCF0aGlzLnBhcmFtcy5zdHJlYW1pbmcpIHtcbiAgICAgICAgdGhpcy5idXJzdFF1ZXVlICs9IDI0O1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRQaHlzaWNzKGNsZWFyRG90czogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuZGlzdCA9IGJ1aWxkRGlzdHJpYnV0aW9uKHRoaXMucGFyYW1zKTtcbiAgICBpZiAoY2xlYXJEb3RzKSB7XG4gICAgICB0aGlzLmNsZWFyU2NyZWVuKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZmlyZVNpbmdsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zcGF3blBhcnRpY2xlKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5RmlyZSgpO1xuICAgIHRoaXMubXV6emxlRmxhc2ggPSAxLjA7XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDApIHtcbiAgICAgIHRoaXMuYWR2YW5jZVdpemFyZCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBmaXJlQnVyc3QoY291bnQgPSA1MCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmJ1cnN0UXVldWUgPSBNYXRoLm1pbig0MDAsIHRoaXMuYnVyc3RRdWV1ZSArIGNvdW50KTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlCdXJzdCgpO1xuICAgIHRoaXMubXV6emxlRmxhc2ggPSAxLjA7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZVN0cmVhbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5wYXJhbXMuc3RyZWFtaW5nID0gIXRoaXMucGFyYW1zLnN0cmVhbWluZztcbiAgICB0aGlzLmF1ZGlvLnBsYXlVaSgpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyU2NyZWVuKHdpdGhBdWRpbzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaGl0cyA9IFtdO1xuICAgIHRoaXMuaGlzdG9ncmFtLmZpbGwoMCk7XG4gICAgdGhpcy5oaXN0b2dyYW1NYXggPSAxO1xuICAgIHRoaXMudG90YWxTY3JlZW5TaG90cyA9IDA7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmJ1cnN0UXVldWUgPSAwO1xuICAgIGlmICh3aXRoQXVkaW8pIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsZWFyKCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduUGFydGljbGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGFydGljbGVzLmxlbmd0aCA+PSBNQVhfQUNUSVZFX1BBUlRJQ0xFUykge1xuICAgICAgLy8gSW1tZWRpYXRlbHkgbGFuZCBvbGRlc3QgcGFydGljbGUgc28gYnVyc3Qvc3RyZWFtIHN0YXlzIGNyaXNwIGFuZCByZXNwb25zaXZlXG4gICAgICBjb25zdCBvbGRlc3QgPSB0aGlzLnBhcnRpY2xlcy5zaGlmdCgpO1xuICAgICAgaWYgKG9sZGVzdCkge1xuICAgICAgICB0aGlzLnJlY29yZEhpdChvbGRlc3QudGFyZ2V0WSwgb2xkZXN0LmNvbGxhcHNlZCwgb2xkZXN0LnR5cGUsIGZhbHNlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCB0YXJnZXRZID0gc2FtcGxlTGFuZGluZ1kodGhpcy5kaXN0KTtcbiAgICBjb25zdCBzbGl0SW5kZXg6IDAgfCAxID0gdGhpcy5wYXJhbXMuZGV0ZWN0b3JPblxuICAgICAgPyAodGFyZ2V0WSA8IDAgPyAwIDogMSlcbiAgICAgIDogKE1hdGgucmFuZG9tKCkgPCAwLjUgPyAwIDogMSk7XG5cbiAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRQYXJ0aWNsZUlkKyssXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIHRhcmdldFksXG4gICAgICBzbGl0SW5kZXgsXG4gICAgICBjb2xsYXBzZWQ6IHRoaXMucGFyYW1zLmRldGVjdG9yT24sXG4gICAgICBzcGVlZDogMS43ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICB0eXBlOiB0aGlzLnBhcmFtcy5wYXJ0aWNsZVR5cGUsXG4gICAgICBwcmVTbGl0T2Zmc2V0OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxLjQsXG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5yaXBwbGVzLmxlbmd0aCA8IDEwKSB7XG4gICAgICB0aGlzLnJpcHBsZXMucHVzaCh7XG4gICAgICAgIG9yaWdpblg6IDAsXG4gICAgICAgIG9yaWdpblk6IDAsXG4gICAgICAgIHJhZGl1czogMC4wMSxcbiAgICAgICAgYWxwaGE6IDAuNDIsXG4gICAgICAgIGNvbGxhcHNlZDogdGhpcy5wYXJhbXMuZGV0ZWN0b3JPbixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVjb3JkSGl0KHk6IG51bWJlciwgY29sbGFwc2VkOiBib29sZWFuLCB0eXBlOiBQYXJ0aWNsZVR5cGUsIHNpbGVudDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudG90YWxTY3JlZW5TaG90cysrO1xuICAgIGlmICghc2lsZW50KSB7XG4gICAgICB0aGlzLnNhdmUudG90YWxTaG90c0xpZmV0aW1lKys7XG4gICAgfVxuXG4gICAgdGhpcy5oaXRzLnB1c2goe1xuICAgICAgeSxcbiAgICAgIHhKaXR0ZXI6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIsXG4gICAgICBjb2xsYXBzZWQsXG4gICAgICB0eXBlLFxuICAgICAgYWdlOiBzaWxlbnQgPyAxLjAgOiAwLFxuICAgIH0pO1xuICAgIGlmICh0aGlzLmhpdHMubGVuZ3RoID4gTUFYX1JFTkRFUkVEX0hJVFMpIHtcbiAgICAgIHRoaXMuaGl0cy5zaGlmdCgpO1xuICAgIH1cblxuICAgIGNvbnN0IGJpbiA9IE1hdGgubWF4KDAsIE1hdGgubWluKEhJU1RPR1JBTV9CSU5TIC0gMSwgTWF0aC5mbG9vcigoKHkgKyAxKSAqIDAuNSkgKiBISVNUT0dSQU1fQklOUykpKTtcbiAgICB0aGlzLmhpc3RvZ3JhbVtiaW5dKys7XG4gICAgaWYgKHRoaXMuaGlzdG9ncmFtW2Jpbl0gPiB0aGlzLmhpc3RvZ3JhbU1heCkge1xuICAgICAgdGhpcy5oaXN0b2dyYW1NYXggPSB0aGlzLmhpc3RvZ3JhbVtiaW5dO1xuICAgIH1cblxuICAgIGlmICghc2lsZW50KSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlIaXQoY29sbGFwc2VkKTtcblxuICAgICAgaWYgKGNvbGxhcHNlZCkge1xuICAgICAgICB0aGlzLmNvbGxhcHNlZFNob3RzKys7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBpZiAodHlwZSA9PT0gJ2VsZWN0cm9uJykgdGhpcy5lbGVjdHJvbldhdmVTaG90cysrO1xuICAgICAgICBpZiAodHlwZSA9PT0gJ3Bob3RvbicpIHRoaXMucGhvdG9uV2F2ZVNob3RzKys7XG4gICAgICB9XG4gICAgICBpZiAodHlwZSA9PT0gJ2F0b20nKSB0aGlzLmF0b21TaG90cysrO1xuXG4gICAgICAvLyBBdXRvbWF0aWMgZWR1Y2F0aW9uYWwgdHJpZ2dlcnMgJiB0dXRvcmlhbCBwcm9ncmVzc2lvblxuICAgICAgaWYgKCFjb2xsYXBzZWQgJiYgdGhpcy50b3RhbFNjcmVlblNob3RzID49IDY1KSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQoJ2ludGVyZmVyZW5jZV9zZWVuJyk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgJiYgdGhpcy50b3RhbFNjcmVlblNob3RzID49IDgwKSB7XG4gICAgICAgIHRoaXMuYWR2YW5jZVdpemFyZCgpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmV2YWx1YXRlUHJvZ3Jlc3MoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJDb25jZXB0KGtleTogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdHJpZ2dlciA9IENPTkNFUFRfVFJJR0dFUlNba2V5XTtcbiAgICBpZiAoIXRyaWdnZXIpIHJldHVybjtcblxuICAgIHRoaXMudW5sb2NrRW5jeWNsb3BlZGlhRW50cnkodHJpZ2dlci5lbnRyeUlkLCBmYWxzZSk7XG5cbiAgICBpZiAodGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhrZXkpKSByZXR1cm47XG4gICAgdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5wdXNoKGtleSk7XG4gICAgdGhpcy51aS5zaG93Q29uY2VwdFBvcHVwKHRyaWdnZXIpO1xuICAgIHRoaXMucGVyc2lzdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1bmxvY2tFbmN5Y2xvcGVkaWFFbnRyeShlbnRyeUlkOiBzdHJpbmcsIHNob3dUb2FzdDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNhdmUudW5sb2NrZWRFbmN5Y2xvcGVkaWEuaW5jbHVkZXMoZW50cnlJZCkpIHJldHVybjtcbiAgICB0aGlzLnNhdmUudW5sb2NrZWRFbmN5Y2xvcGVkaWEucHVzaChlbnRyeUlkKTtcbiAgICBjb25zdCBlbnRyeSA9IEVOQ1lDTE9QRURJQV9FTlRSSUVTLmZpbmQoKGUpID0+IGUuaWQgPT09IGVudHJ5SWQpO1xuICAgIGlmIChzaG93VG9hc3QgJiYgZW50cnkpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVubG9jaygpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ1x1RDgzRFx1RENENicsICdFbmN5Y2xvcGVkaWEgVW5sb2NrZWQnLCBlbnRyeS50aXRsZSk7XG4gICAgfVxuICAgIHRoaXMuY2hlY2tTY2hvbGFyQmFkZ2UoKTtcbiAgICB0aGlzLnBlcnNpc3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgdW5sb2NrQmFkZ2UoYmFkZ2VJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2F2ZS51bmxvY2tlZEJhZGdlcy5pbmNsdWRlcyhiYWRnZUlkKSkgcmV0dXJuO1xuICAgIHRoaXMuc2F2ZS51bmxvY2tlZEJhZGdlcy5wdXNoKGJhZGdlSWQpO1xuICAgIGNvbnN0IGJhZGdlID0gTEFCX0JBREdFUy5maW5kKChiKSA9PiBiLmlkID09PSBiYWRnZUlkKTtcbiAgICBpZiAoYmFkZ2UpIHtcbiAgICAgIHRoaXMuc2F2ZS5zY29yZSArPSBiYWRnZS5wb2ludHM7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVbmxvY2soKTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGJhZGdlLmljb24sICdMYWIgQmFkZ2UgRWFybmVkIScsIGAke2JhZGdlLm5hbWV9ICgrJHtiYWRnZS5wb2ludHN9KWApO1xuICAgIH1cbiAgICB0aGlzLnBlcnNpc3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVNaXNzaW9uKG1pc3Npb25JZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5pbmNsdWRlcyhtaXNzaW9uSWQpKSByZXR1cm47XG4gICAgY29uc3QgbWlzc2lvbiA9IExBQl9NSVNTSU9OUy5maW5kKChtKSA9PiBtLmlkID09PSBtaXNzaW9uSWQpO1xuICAgIGlmICghbWlzc2lvbikgcmV0dXJuO1xuXG4gICAgdGhpcy5zYXZlLmNvbXBsZXRlZE1pc3Npb25zLnB1c2gobWlzc2lvbklkKTtcbiAgICB0aGlzLnNhdmUuc2NvcmUgKz0gNTA7XG4gICAgZm9yIChjb25zdCBlaWQgb2YgbWlzc2lvbi5lbmN5Y2xvcGVkaWFJZHMpIHtcbiAgICAgIHRoaXMudW5sb2NrRW5jeWNsb3BlZGlhRW50cnkoZWlkLCBmYWxzZSk7XG4gICAgfVxuICAgIHRoaXMudW5sb2NrQmFkZ2UobWlzc2lvbi5iYWRnZUlkKTtcbiAgICB0aGlzLnBlcnNpc3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tTY2hvbGFyQmFkZ2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2F2ZS51bmxvY2tlZEVuY3ljbG9wZWRpYS5sZW5ndGggPj0gRU5DWUNMT1BFRElBX0VOVFJJRVMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnVubG9ja0JhZGdlKCdiYWRnZV9zY2hvbGFyJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZVByb2dyZXNzKCk6IHZvaWQge1xuICAgIC8vIE1pc3Npb24gMTogMTUwKyBlbGVjdHJvbnMgd2l0aCBEZXRlY3RvciBPRkZcbiAgICBpZiAodGhpcy5lbGVjdHJvbldhdmVTaG90cyA+PSAxNTApIHtcbiAgICAgIHRoaXMuY29tcGxldGVNaXNzaW9uKCdtaXNzaW9uX3dhdmUnKTtcbiAgICB9XG4gICAgLy8gTWlzc2lvbiAyOiAxMjArIGNvbGxhcHNlZCBpbXBhY3RzIHdpdGggRGV0ZWN0b3IgT05cbiAgICBpZiAodGhpcy5jb2xsYXBzZWRTaG90cyA+PSAxMjApIHtcbiAgICAgIHRoaXMuY29tcGxldGVNaXNzaW9uKCdtaXNzaW9uX2NvbGxhcHNlJyk7XG4gICAgfVxuICAgIC8vIE1pc3Npb24gMzogUGhvdG9ucyArIG9wdGljcyB0dW5lZCArIDEwMCsgc2hvdHNcbiAgICBpZiAodGhpcy5waG90b25XYXZlU2hvdHMgPj0gMTAwICYmICh0aGlzLm9wdGljc1R1bmVkIHx8IHRoaXMucGFyYW1zLndhdmVsZW5ndGhTY2FsZSAhPT0gMS4wKSkge1xuICAgICAgdGhpcy5jb21wbGV0ZU1pc3Npb24oJ21pc3Npb25fcGhvdG9uJyk7XG4gICAgfVxuICAgIC8vIE1pc3Npb24gNDogQXRvbXMgKyBtb21lbnR1bSB0dW5lZCArIDEwMCsgc2hvdHNcbiAgICBpZiAodGhpcy5hdG9tU2hvdHMgPj0gMTAwICYmICh0aGlzLm1vbWVudHVtVHVuZWQgfHwgdGhpcy5wYXJhbXMubW9tZW50dW1TY2FsZSAhPT0gMS4wKSkge1xuICAgICAgdGhpcy5jb21wbGV0ZU1pc3Npb24oJ21pc3Npb25fYXRvbScpO1xuICAgIH1cbiAgICAvLyBNaXNzaW9uIDU6IDEsMDAwKyBzaG90cyBvbiBzY3JlZW4gYXQgb25jZVxuICAgIGlmICh0aGlzLnRvdGFsU2NyZWVuU2hvdHMgPj0gMTAwMCkge1xuICAgICAgdGhpcy5jb21wbGV0ZU1pc3Npb24oJ21pc3Npb25fdGhvdXNhbmQnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VXaXphcmQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5VWkoKTtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPCAwKSByZXR1cm47XG4gICAgdGhpcy50dXRvcmlhbFN0ZXArKztcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPj0gV0laQVJEX1NURVBTLmxlbmd0aCkge1xuICAgICAgdGhpcy5maW5pc2hXaXphcmQoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS51cGRhdGVXaXphcmQodGhpcy50dXRvcmlhbFN0ZXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoV2l6YXJkKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gLTE7XG4gICAgdGhpcy5zYXZlLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICB0aGlzLnVpLnVwZGF0ZVdpemFyZCgtMSk7XG4gICAgdGhpcy5wZXJzaXN0KCk7XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3QoKTogdm9pZCB7XG4gICAgdm9pZCBwZXJzaXN0TGFiU2F2ZSh0aGlzLnNhdmUpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVUkoKTogdm9pZCB7XG4gICAgdGhpcy51aS5zeW5jQ29udHJvbHModGhpcy5wYXJhbXMsIHRoaXMudG90YWxTY3JlZW5TaG90cywgdGhpcy5zYXZlLCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcbiAgICB0aGlzLm11enpsZUZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5tdXp6bGVGbGFzaCAtIGR0ICogNC41KTtcbiAgICB0aGlzLmNvbGxhcHNlRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLmNvbGxhcHNlRmxhc2ggLSBkdCAqIDIuMik7XG5cbiAgICAvLyBUaXRsZSBkZW1vIGZpcmVzIGdlbnRsZSBhbWJpZW50IHBhcnRpY2xlc1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zdHJlYW1BY2N1bXVsYXRvciArPSBkdCAqIDE4O1xuICAgICAgd2hpbGUgKHRoaXMuc3RyZWFtQWNjdW11bGF0b3IgPj0gMSkge1xuICAgICAgICB0aGlzLnN0cmVhbUFjY3VtdWxhdG9yIC09IDE7XG4gICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBHYW1lcGxheSBidXJzdCBxdWV1ZSAofjg1L3NlYylcbiAgICAgIGlmICh0aGlzLmJ1cnN0UXVldWUgPiAwKSB7XG4gICAgICAgIHRoaXMuYnVyc3RBY2N1bXVsYXRvciArPSBkdCAqIDg1O1xuICAgICAgICB3aGlsZSAodGhpcy5idXJzdEFjY3VtdWxhdG9yID49IDEgJiYgdGhpcy5idXJzdFF1ZXVlID4gMCkge1xuICAgICAgICAgIHRoaXMuYnVyc3RBY2N1bXVsYXRvciAtPSAxO1xuICAgICAgICAgIHRoaXMuYnVyc3RRdWV1ZS0tO1xuICAgICAgICAgIHRoaXMuc3Bhd25QYXJ0aWNsZSgpO1xuICAgICAgICAgIHRoaXMubXV6emxlRmxhc2ggPSAwLjY1O1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIEdhbWVwbGF5IGNvbnRpbnVvdXMgc3RyZWFtICh+NDgvc2VjKVxuICAgICAgaWYgKHRoaXMucGFyYW1zLnN0cmVhbWluZykge1xuICAgICAgICB0aGlzLnN0cmVhbUFjY3VtdWxhdG9yICs9IGR0ICogNDg7XG4gICAgICAgIHdoaWxlICh0aGlzLnN0cmVhbUFjY3VtdWxhdG9yID49IDEpIHtcbiAgICAgICAgICB0aGlzLnN0cmVhbUFjY3VtdWxhdG9yIC09IDE7XG4gICAgICAgICAgdGhpcy5zcGF3blBhcnRpY2xlKCk7XG4gICAgICAgICAgdGhpcy5tdXp6bGVGbGFzaCA9IDAuNTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgYWN0aXZlIGZseWluZyBwYXJ0aWNsZXNcbiAgICBsZXQgbGFuZGVkQW55ID0gZmFsc2U7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLnByb2dyZXNzICs9IHAuc3BlZWQgKiBkdDtcbiAgICAgIGlmIChwLnByb2dyZXNzID49IDEuMCkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIHRoaXMucmVjb3JkSGl0KHAudGFyZ2V0WSwgcC5jb2xsYXBzZWQsIHAudHlwZSwgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScpO1xuICAgICAgICBsYW5kZWRBbnkgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFnZSByZWNlbnQgaGl0IHNwYXJrc1xuICAgIGZvciAobGV0IGkgPSBNYXRoLm1heCgwLCB0aGlzLmhpdHMubGVuZ3RoIC0gMTIwKTsgaSA8IHRoaXMuaGl0cy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKHRoaXMuaGl0c1tpXS5hZ2UgPCAxLjApIHtcbiAgICAgICAgdGhpcy5oaXRzW2ldLmFnZSArPSBkdDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBZHZhbmNlIHJpcHBsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaXBwbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yaXBwbGVzW2ldO1xuICAgICAgci5yYWRpdXMgKz0gZHQgKiAwLjQyO1xuICAgICAgci5hbHBoYSAtPSBkdCAqIDAuOTtcbiAgICAgIGlmIChyLmFscGhhIDw9IDApIHtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAobGFuZGVkQW55ICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlID0gdGhpcy51aS5nZXRTYWZlQmVuY2hCb3VuZHMoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih7XG4gICAgICBwYXJhbXM6IHRoaXMucGFyYW1zLFxuICAgICAgZGlzdDogdGhpcy5kaXN0LFxuICAgICAgcGFydGljbGVzOiB0aGlzLnBhcnRpY2xlcyxcbiAgICAgIGhpdHM6IHRoaXMuaGl0cyxcbiAgICAgIGhpc3RvZ3JhbTogdGhpcy5oaXN0b2dyYW0sXG4gICAgICBoaXN0b2dyYW1NYXg6IHRoaXMuaGlzdG9ncmFtTWF4LFxuICAgICAgcmlwcGxlczogdGhpcy5yaXBwbGVzLFxuICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgICAgbXV6emxlRmxhc2g6IHRoaXMubXV6emxlRmxhc2gsXG4gICAgICBjb2xsYXBzZUZsYXNoOiB0aGlzLmNvbGxhcHNlRmxhc2gsXG4gICAgICBpc1RpdGxlRGVtbzogdGhpcy5zY3JlZW4gPT09ICd0aXRsZScsXG4gICAgICBzYWZlVG9wOiBzYWZlLnRvcCxcbiAgICAgIHNhZmVCb3R0b206IHNhZmUuYm90dG9tLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmF3RHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAobm93IC0gdGhpcy5sYXN0UmFmVGltZSkgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IG5vdztcblxuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcChyYXdEdCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyRnJhbWUoKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gIH1cbn1cblxuZG9jdW1lbnQuZm9udHMucmVhZHkuZmluYWxseSgoKSA9PiB7XG4gIG5ldyBRdWFudHVtU2xpdExhYigpO1xufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFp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
