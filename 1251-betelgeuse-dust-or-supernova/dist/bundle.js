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
  var ObservatoryAudio = class {
    audio;
    bgmStarted = false;
    lastTickTime = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.55,
        muteStorageKey: "betelgeuse_obs_muted"
      });
    }
    async preload() {
      await this.audio.load({
        bgm: "assets/audio/observatory_bgm.mp3"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 1200 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    getSfxNodes() {
      const ctx = this.audio.context;
      const dest = this.audio.sfxGain;
      if (!ctx || !dest || this.audio.isMuted()) return null;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {
        });
      }
      return { ctx, dest };
    }
    playClick() {
      const nodes = this.getSfxNodes();
      if (!nodes) return;
      const { ctx, dest } = nodes;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.045);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.06);
    }
    playSliderTick(normalizedValue) {
      const nowMs = performance.now();
      if (nowMs - this.lastTickTime < 45) return;
      this.lastTickTime = nowMs;
      const nodes = this.getSfxNodes();
      if (!nodes) return;
      const { ctx, dest } = nodes;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const freq = 280 + normalizedValue * 420;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.035);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.04);
    }
    playLockChime() {
      const nodes = this.getSfxNodes();
      if (!nodes) return;
      const { ctx, dest } = nodes;
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.28);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }
    playCorrectFanfare() {
      const nodes = this.getSfxNodes();
      if (!nodes) return;
      const { ctx, dest } = nodes;
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + idx * 0.08;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.38);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    }
    playAlertBuzz() {
      const nodes = this.getSfxNodes();
      if (!nodes) return;
      const { ctx, dest } = nodes;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.linearRampToValueAtTime(145, now + 0.28);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.3);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.32);
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/data/events.ts
  var OBSERVATION_NIGHTS = [
    {
      id: 1,
      dateLabel: "NOV 2019 \u2022 NIGHT 1",
      title: "The Southern Plume",
      brief: "A huge bright bubble just burst on Betelgeuse's southern face, and visible light is plunging. Match the waveforms to diagnose what is happening!",
      diagnosis: "dust_ejection",
      target: {
        pulsationFreq: 1.15,
        dustOpacity: 62,
        irToVisRatio: 1.95
      },
      visibleLevel: 0.48,
      infraredLevel: 0.94,
      pulsationAmp: 0.08,
      instability: 0.02,
      hasRogueClump: false,
      clumpIsPrimary: false,
      eruptionStrength: 0.85,
      neutrinoSpike: false,
      concept: {
        id: "convection_dust",
        kicker: "CONCEPT 1 \u2022 SURFACE CONVECTION & DUST",
        title: "Giant Boiling Bubbles & Dust Veils",
        body: "Betelgeuse is a Red Supergiant so big that if it sat where our Sun is, it would swallow Jupiter! Its surface boils with giant convection cells\u2014hot plasma bubbles wider than Earth's entire orbit. When a huge bubble erupts and cools in space, it condenses into a dark dust cloud that blocks visible starlight.",
        realWorld: "<strong>Real-World Clue:</strong> Dust blocks short-wavelength <strong>Visible Light</strong> (gold trace), but long-wavelength <strong>Infrared Light</strong> (cyan trace) passes right through the dust! Try clicking the <strong>Infrared (IR)</strong> camera button to peek through the veil."
      },
      correctExplanation: "Spot on! Betelgeuse's southern convection cell ejected a cooling cloud of silicate dust. Visible light plunged while Infrared stayed steady\u2014proving the star itself was healthy behind the veil.",
      wrongExplanation: "Not quite! Look closely at the Cyan Infrared curve\u2014it stayed high and steady even while Visible light dropped. That high IR-to-Visible ratio is the classic fingerprint of a local Giant Dust Ejection.",
      scienceTakeaway: "<strong>Great Dimming Discovery:</strong> In 2020, astronomers using the Very Large Telescope (VLT) photographed this exact darkened southern hemisphere and confirmed dust\u2014not an explosion!"
    },
    {
      id: 2,
      dateLabel: "DEC 2019 \u2022 NIGHT 2",
      title: "The Drifting Shadow",
      brief: "Alert! A sudden dark shadow is crossing the star with no surface eruption. Watch the new Transit Drift sensor and check if this is a false alarm!",
      diagnosis: "rogue_clump",
      target: {
        pulsationFreq: 1,
        dustOpacity: 44,
        irToVisRatio: 1.25
      },
      visibleLevel: 0.62,
      infraredLevel: 0.78,
      pulsationAmp: 0.06,
      instability: 0.03,
      hasRogueClump: true,
      clumpIsPrimary: true,
      eruptionStrength: 0.15,
      neutrinoSpike: false,
      unlockedTool: "drift",
      concept: {
        id: "rogue_clumps",
        kicker: "CONCEPT 2 \u2022 INTERSTELLAR FALSE ALARMS",
        title: "Rogue Interstellar Dust Clumps",
        body: "Space between stars isn't completely empty\u2014tiny drifting clouds of interstellar dust float across our line of sight. When a cold, dense foreground clump sweeps in front of Betelgeuse, it briefly dims BOTH visible and infrared light slightly, mimicking a sudden drop!",
        realWorld: "<strong>New Tool Unlocked \u2014 Transit Drift Tracker:</strong> Watch the bottom telemetry bar and the star viewport. A rogue clump drifts steadily across the disk with no boiling eruption on the star's surface."
      },
      correctExplanation: "Great catch! You avoided a false alarm. The Transit Drift Tracker confirmed a foreground Rogue Interstellar Dust Clump sweeping across our view\u2014not an eruption or core collapse.",
      wrongExplanation: "Watch out for false alarms! Notice there was no big convective eruption and the Transit Drift Tracker flagged a dark foreground clump sliding across Betelgeuse's face.",
      scienceTakeaway: "<strong>Astronomer's Workflow:</strong> Real observatories always cross-check foreground interstellar dust maps before issuing a supernova alert to the global astronomy network."
    },
    {
      id: 3,
      dateLabel: "JAN 2020 \u2022 NIGHT 3",
      title: "Deep Pulsation & Thermal Veil",
      brief: "Betelgeuse's 400-day breathing cycle is hitting its natural low point at the exact same time a thick equatorial dust veil forms.",
      diagnosis: "dust_ejection",
      target: {
        pulsationFreq: 2.15,
        dustOpacity: 78,
        irToVisRatio: 2.25
      },
      visibleLevel: 0.36,
      infraredLevel: 1.02,
      pulsationAmp: 0.16,
      instability: 0.02,
      hasRogueClump: false,
      clumpIsPrimary: false,
      eruptionStrength: 0.92,
      neutrinoSpike: false,
      concept: {
        id: "radial_pulsation",
        kicker: "CONCEPT 3 \u2022 RADIAL PULSATION CYCLES",
        title: "A Breathing Red Supergiant",
        body: "Red supergiants naturally expand and shrink in rhythmic waves called Radial Pulsations (Betelgeuse has a ~400-day heartbeat). When a pulsation minimum lines up with a thick dust ejection, the star looks doubly dim in visible light\u2014yet the warm dust actually glows brightly in Infrared!",
        realWorld: "<strong>Reading the Wave:</strong> Notice the faster, taller wave rhythm on the oscilloscope. Match the <strong>Pulsation Frequency</strong> slider first, then dial up <strong>Dust Veil Opacity</strong> and <strong>IR-to-Visible Ratio</strong>."
      },
      correctExplanation: "Excellent photometry! The strong rhythmic wave came from Betelgeuse's radial pulsation minimum combining with a fresh Giant Dust Ejection\u2014and the glowing IR curve confirmed warm dust!",
      wrongExplanation: "Look at the glowing cyan Infrared trace\u2014it stayed above 100% while Visible light dropped deeply in a smooth rhythmic wave. That means warm dust + normal radial pulsation, not a collapse or rogue clump.",
      scienceTakeaway: "<strong>Double Dip:</strong> In early 2020, Betelgeuse's normal 400-day pulsation dip overlapped with its dust cloud, making the Great Dimming look twice as dramatic to backyard stargazers!"
    },
    {
      id: 4,
      dateLabel: "SIMULATION DRILL \u2022 NIGHT 4",
      title: "Deep-Core Instability Alert",
      brief: "Emergency observatory drill! Both Visible and Infrared light are crashing erratically while the new Neutrino Detector is surging.",
      diagnosis: "core_collapse",
      target: {
        pulsationFreq: 2.65,
        dustOpacity: 85,
        irToVisRatio: 0.55
      },
      visibleLevel: 0.38,
      infraredLevel: 0.34,
      pulsationAmp: 0.18,
      instability: 0.24,
      hasRogueClump: false,
      clumpIsPrimary: false,
      eruptionStrength: 0.6,
      neutrinoSpike: true,
      unlockedTool: "neutrino",
      concept: {
        id: "core_collapse",
        kicker: "CONCEPT 4 \u2022 TRUE SUPERNOVA PRECURSORS",
        title: "How Astronomers Spot a Real Supernova",
        body: "When a massive star truly runs out of fuel, its iron core collapses in less than a second! Hours before the explosion tears the star apart, a massive burst of ghost-like particles called Neutrinos blasts out of the core, and BOTH Visible and Infrared curves turn erratic and plummet together.",
        realWorld: "<strong>New Tool Unlocked \u2014 Neutrino Flux Detector:</strong> Real-world networks like SNEWS (SuperNova Early Warning System) watch for sudden neutrino spikes paired with collapsing light curves."
      },
      correctExplanation: "Red Alert verified! Both Visible and Infrared curves destabilized together (low IR-to-Visible ratio) alongside a massive Neutrino spike\u2014a textbook Core-Collapse Precursor!",
      wrongExplanation: "Check the Neutrino Detector and the Cyan IR trace! Unlike dust events where Infrared stays bright, here BOTH curves crashed erratically with a huge Neutrino spike\u2014meaning a true Core-Collapse Precursor.",
      scienceTakeaway: "<strong>When Will Betelgeuse Actually Explode?</strong> Scientists estimate Betelgeuse still has tens of thousands of years of fuel left\u2014but when it does go supernova, SNEWS neutrino detectors will warn us hours in advance!"
    },
    {
      id: 5,
      dateLabel: "FEB 2020 \u2022 NIGHT 5 (CLIMAX)",
      title: "The Historic 60% Minimum",
      brief: "Betelgeuse hits its lowest brightness in recorded history\u2014AND a rogue interstellar clump briefly sweeps past, trying to trick your sensors! Stay sharp.",
      diagnosis: "dust_ejection",
      target: {
        pulsationFreq: 1.65,
        dustOpacity: 92,
        irToVisRatio: 2.4
      },
      visibleLevel: 0.32,
      infraredLevel: 0.98,
      pulsationAmp: 0.12,
      instability: 0.03,
      hasRogueClump: true,
      clumpIsPrimary: false,
      eruptionStrength: 1,
      neutrinoSpike: false,
      concept: {
        id: "mixed_interference",
        kicker: "FINAL OBSERVATION \u2022 FILTERING INTERFERENCE",
        title: "Separating Signal from Noise",
        body: "During Betelgeuse's historic 60% dimming minimum, real astronomers have to separate the main cause from brief passing noise. A small rogue dust clump will periodically sweep across the star, briefly dipping the IR trace\u2014watch the steady baseline between transits and check the Neutrino sensor!",
        realWorld: "<strong>Pro Tip:</strong> Even when a rogue clump briefly passes by, check whether Neutrinos are normal and whether the Infrared baseline snaps right back to ~98% while Visible stays deeply dimmed."
      },
      correctExplanation: "Masterful astronomy! You saw right through the brief rogue clump interference, verified normal Neutrinos, and confirmed the historic 60% minimum was our 3rd Giant Dust Ejection!",
      wrongExplanation: "That passing rogue clump was a sneaky distraction! Between its brief transits, Infrared snapped right back to ~98% with normal Neutrinos and a massive surface dust veil\u2014confirming a Giant Dust Ejection.",
      scienceTakeaway: "<strong>Case Closed:</strong> By April 2020, the giant dust cloud dispersed into space and Betelgeuse bounced back to its normal brightness\u2014giving humanity a front-row seat to how supergiants seed the galaxy with stardust!"
    }
  ];
  var TUTORIAL_STEPS = [
    {
      title: "Welcome to the Betelgeuse Observatory!",
      body: "In 2019\u20132020, the red supergiant Betelgeuse suddenly dimmed by 60%. Your mission: decode 5 nights of telescope data and separate 3 Giant Dust Ejections from false alarms and supernova warnings.",
      tip: "Click Next to tour your instruments.",
      highlightId: null
    },
    {
      title: "1. Watch the Boiling Red Supergiant",
      body: "On the left is Betelgeuse. Those glowing blobs are Earth-orbit-sized convection bubbles! You can click the Visible (V) / Infrared (IR) toggle at the top-right of the star to peek straight through dark dust clouds.",
      tip: "Tip: Dust hides Visible light, but Infrared shines right through!",
      highlightId: "star-stage"
    },
    {
      title: "2. Read the Optics Wave Oscilloscope",
      body: "The Gold trace shows Visible Light and the Cyan trace shows Infrared Light. When dust blocks the star, Gold plunges while Cyan stays high. When a star's core collapses, BOTH traces crash wildly together.",
      tip: "Watch how the dashed white line moves as you tune your model.",
      highlightId: "card-scope"
    },
    {
      title: "3. Tune Sliders & Submit Diagnosis",
      body: "Slide Pulsation Frequency, Dust Veil Opacity, and IR-to-Visible Ratio until the dashed model matches the live wave (82%+ Signal Lock). Then click your Event Diagnosis below to earn Precision Badges!",
      tip: "You are ready to begin Night 1!",
      highlightId: "card-sliders"
    }
  ];
  var BADGE_DEFS = [
    {
      id: "dust_detective",
      icon: "\u{1F32B}\uFE0F",
      name: "Dust Detective",
      desc: "Correctly identified all 3 Giant Dust Ejection events without a false alarm."
    },
    {
      id: "photometry_ace",
      icon: "\u{1F4E1}",
      name: "Photometry Ace",
      desc: "Achieved 92%+ average oscilloscope Signal Lock across all nights."
    },
    {
      id: "clump_spotter",
      icon: "\u{1F6F0}\uFE0F",
      name: "Clump Spotter",
      desc: "Accurately decoded both Rogue Interstellar Dust Clump encounters."
    },
    {
      id: "supergiant_specialist",
      icon: "\u{1F31F}",
      name: "Supergiant Specialist",
      desc: "Completed all 5 observation nights with 100% diagnosis accuracy."
    }
  ];
  var TOOLTIPS = {
    view_visible: {
      title: "Visible Light Camera (V-Band)",
      body: "Shows what human eyes and optical telescopes see. Dark silicate dust clouds easily block visible starlight."
    },
    view_ir: {
      title: "Infrared Camera (K-Band)",
      body: "Detects longer heat wavelengths that pass right through dust\u2014revealing the glowing supergiant behind the cloud!"
    },
    visible_light: {
      title: "Visible Brightness (%)",
      body: "Percentage of Betelgeuse's normal visible-light brightness. Dropped to ~40% during the Great Dimming."
    },
    infrared_light: {
      title: "Infrared Brightness (%)",
      body: "Long-wavelength heat light. Stays near 95\u2013105% during dust ejections, but drops sharply in a core collapse."
    },
    transit_drift: {
      title: "Transit Drift Tracker",
      body: "Detects foreground interstellar dust clouds drifting across our line of sight between Earth and Betelgeuse."
    },
    neutrino_flux: {
      title: "Neutrino Flux Detector",
      body: "Tracks ghost-like particles from the star's core. A huge spike warns of an imminent core-collapse supernova!"
    },
    oscilloscope: {
      title: "Dual-Trace Optics Oscilloscope",
      body: "Plots live Visible (gold) and Infrared (cyan) light waves over time. Match the dashed model curves to lock the signal."
    },
    slider_freq: {
      title: "Pulsation Frequency (Hz)",
      body: "Matches how fast the light wave oscillates due to the supergiant's radial expansion and contraction."
    },
    slider_opacity: {
      title: "Dust Veil Opacity (%)",
      body: "Matches how deeply the Visible Light wave drops below normal brightness."
    },
    slider_ir: {
      title: "IR-to-Visible Ratio",
      body: "Compares Infrared height to Visible height. High ratio (>1.6\xD7) = dust blocking visible light; low ratio (<0.9\xD7) = both dropping together!"
    },
    diagnosis: {
      title: "Event Classification",
      body: "Once Signal Lock reaches 82%, choose whether the dimming is a Giant Dust Ejection, a Rogue Dust Clump false alarm, or a Core-Collapse Precursor."
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Red Supergiant",
      definition: "An enormous, aging star near the end of its life. Betelgeuse is ~700 times wider than our Sun and glows cool crimson-orange."
    },
    {
      term: "Convection Cells",
      definition: "Giant boiling bubbles of hot plasma rising from inside a star, cooling at the surface, and sinking back down. On Betelgeuse, one bubble can be as wide as Earth's orbit!"
    },
    {
      term: "Visible vs. Infrared Light",
      definition: "Visible light has shorter waves that scatter off tiny dust grains. Infrared light has longer waves that slip right through dust clouds."
    },
    {
      term: "Radial Pulsation",
      definition: "The rhythmic breathing of a giant star as its outer layers slowly expand and contract over hundreds of days, changing its brightness."
    },
    {
      term: "Rogue Interstellar Dust Clump",
      definition: "A drifting patch of cold cosmic dust floating in space between Earth and a star, which can briefly dim starlight and cause false alarms."
    },
    {
      term: "Core-Collapse Supernova & Neutrinos",
      definition: "When a massive star's core collapses under gravity, it blasts out a sudden flood of tiny particles called neutrinos hours before the star explodes."
    }
  ];

  // src/render/oscilloscope.ts
  var OscilloscopeRenderer = class {
    canvas;
    ctx;
    width = 1;
    height = 1;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for oscilloscope canvas");
      }
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, Math.floor(rect.width));
      this.height = Math.max(1, Math.floor(rect.height));
      this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    /**
     * Computes how closely the player's slider model matches the active night's true waveform.
     */
    computeLockPercent(night, player) {
      const freqErr = Math.abs(player.pulsationFreq - night.target.pulsationFreq) / 1.3;
      const opErr = Math.abs(player.dustOpacity - night.target.dustOpacity) / 52;
      const irErr = Math.abs(player.irToVisRatio - night.target.irToVisRatio) / 1.15;
      const weightedErr = freqErr * 0.34 + opErr * 0.33 + irErr * 0.33;
      const score = Math.max(0, Math.min(100, Math.round((1 - weightedErr) * 100)));
      return score;
    }
    sampleLiveCurve(t, night, clumpDip) {
      const omega = night.target.pulsationFreq * Math.PI * 1.45;
      const wave = Math.sin(t * omega);
      const harmonic = 0.25 * Math.sin(t * omega * 2 + 0.7);
      const chaos = night.instability > 0.05 ? (Math.sin(t * 17.3) * 0.55 + Math.cos(t * 29.1) * 0.45) * night.instability : 0;
      const visBase = 1 - night.target.dustOpacity / 100 * 0.74;
      const vis = Math.max(
        0.08,
        Math.min(1.18, visBase + (wave + harmonic) * night.pulsationAmp + chaos - clumpDip * 0.24)
      );
      const irBase = Math.max(0.18, Math.min(1.12, visBase * night.target.irToVisRatio));
      const ir = Math.max(
        0.08,
        Math.min(1.18, irBase + wave * night.pulsationAmp * 0.72 + chaos * 1.15 - clumpDip * 0.26)
      );
      return { vis, ir };
    }
    sampleModelCurve(t, player, night) {
      const omega = player.pulsationFreq * Math.PI * 1.45;
      const wave = Math.sin(t * omega);
      const harmonic = 0.25 * Math.sin(t * omega * 2 + 0.7);
      const visBase = 1 - player.dustOpacity / 100 * 0.74;
      const vis = Math.max(0.08, Math.min(1.18, visBase + (wave + harmonic) * night.pulsationAmp));
      const irBase = Math.max(0.18, Math.min(1.12, visBase * player.irToVisRatio));
      const ir = Math.max(0.08, Math.min(1.18, irBase + wave * night.pulsationAmp * 0.72));
      return { vis, ir };
    }
    render(time, night, player, clumpProgress) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const padL = 34;
      const padR = 10;
      const padT = 12;
      const padB = 14;
      const plotW = Math.max(10, w - padL - padR);
      const plotH = Math.max(10, h - padT - padB);
      ctx.fillStyle = "#060a14";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(56, 232, 255, 0.11)";
      ctx.lineWidth = 1;
      const rows = 4;
      const cols = 8;
      for (let r = 0; r <= rows; r++) {
        const y = padT + plotH * r / rows;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
      }
      for (let c = 0; c <= cols; c++) {
        const x = padL + plotW * c / cols;
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, h - padB);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(166, 180, 212, 0.78)";
      ctx.font = "700 10px SpaceMono, monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const ticks = [
        { val: 1.2, label: "120%" },
        { val: 0.8, label: "80%" },
        { val: 0.4, label: "40%" },
        { val: 0, label: "0%" }
      ];
      const toY = (v) => padT + plotH * (1 - v / 1.25);
      for (const tk of ticks) {
        ctx.fillText(tk.label, padL - 5, toY(tk.val));
      }
      const clumpDist = Math.abs(clumpProgress - 0.5);
      const clumpActive = night.hasRogueClump && clumpDist < 0.28;
      const clumpDipNow = night.hasRogueClump && !night.clumpIsPrimary && clumpDist < 0.32 ? Math.cos(clumpDist / 0.32 * (Math.PI / 2)) : 0;
      const lockPercent = this.computeLockPercent(night, player);
      const samples = 96;
      const windowSec = 4.2;
      const drawTrace = (fn, color, lineWidth, dashed, glow) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        if (dashed) ctx.setLineDash([6, 5]);
        if (glow) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 7;
        }
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const frac = i / samples;
          const x = padL + frac * plotW;
          const sampleT = time - (1 - frac) * windowSec;
          const y = toY(fn(sampleT));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      };
      drawTrace(
        (t) => this.sampleLiveCurve(t, night, clumpDipNow).vis,
        "#ffbe3b",
        2.4,
        false,
        true
      );
      drawTrace(
        (t) => this.sampleLiveCurve(t, night, clumpDipNow).ir,
        "#38e8ff",
        2.4,
        false,
        true
      );
      const modelColorVis = lockPercent >= 82 ? "rgba(56, 242, 156, 0.92)" : "rgba(255, 255, 255, 0.78)";
      const modelColorIr = lockPercent >= 82 ? "rgba(56, 242, 156, 0.92)" : "rgba(210, 248, 255, 0.78)";
      drawTrace((t) => this.sampleModelCurve(t, player, night).vis, modelColorVis, 1.8, true, false);
      drawTrace((t) => this.sampleModelCurve(t, player, night).ir, modelColorIr, 1.8, true, false);
      if (lockPercent >= 82) {
        ctx.strokeStyle = "rgba(56, 242, 156, 0.5)";
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, w - 2, h - 2);
      }
      const latest = this.sampleLiveCurve(time, night, clumpDipNow);
      return {
        visiblePct: Math.round(latest.vis * 100),
        infraredPct: Math.round(latest.ir * 100),
        lockPercent,
        clumpActive
      };
    }
  };

  // src/render/starCanvas.ts
  var StarCanvasRenderer = class {
    canvas;
    ctx;
    width = 1;
    height = 1;
    bgStars = [];
    cells = [];
    dustPuffs = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for star canvas");
      }
      this.ctx = ctx;
      this.initProceduralData();
      this.resize();
    }
    initProceduralData() {
      let seed = 12512019;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };
      const tints = ["#ffffff", "#cfe4ff", "#ffe4c4", "#ffd0d8"];
      for (let i = 0; i < 110; i++) {
        this.bgStars.push({
          x: rand(),
          y: rand(),
          r: 0.6 + rand() * 1.5,
          alpha: 0.25 + rand() * 0.7,
          twinkleSpeed: 0.8 + rand() * 2.4,
          phase: rand() * Math.PI * 2,
          tint: tints[Math.floor(rand() * tints.length)]
        });
      }
      for (let i = 0; i < 26; i++) {
        const ring = Math.sqrt(rand());
        this.cells.push({
          angle: rand() * Math.PI * 2,
          dist: ring * 0.76,
          baseRadius: 0.16 + rand() * 0.14,
          phase: rand() * Math.PI * 2,
          speed: 0.65 + rand() * 0.9,
          heat: 0.55 + rand() * 0.45
        });
      }
      for (let i = 0; i < 18; i++) {
        this.dustPuffs.push({
          angle: 0.35 + rand() * 2.4,
          // concentrated on lower/southern hemisphere
          dist: 0.12 + rand() * 0.72,
          r: 0.22 + rand() * 0.24,
          speed: 0.35 + rand() * 0.45,
          phase: rand() * Math.PI * 2
        });
      }
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, Math.floor(rect.width));
      this.height = Math.max(1, Math.floor(rect.height));
      this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    render(time, night, bandView, clumpProgress, driftToolUnlocked) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.52, 20, w * 0.5, h * 0.52, Math.max(w, h) * 0.78);
      if (bandView === "infrared") {
        bgGrad.addColorStop(0, "#0c1c30");
        bgGrad.addColorStop(0.55, "#070e1d");
        bgGrad.addColorStop(1, "#04060d");
      } else {
        bgGrad.addColorStop(0, "#1e0a14");
        bgGrad.addColorStop(0.5, "#0b0a18");
        bgGrad.addColorStop(1, "#05060e");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      for (const s of this.bgStars) {
        const tw = 0.65 + 0.35 * Math.sin(time * s.twinkleSpeed + s.phase);
        ctx.globalAlpha = s.alpha * tw;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const cx = w * 0.5;
      const cy = h * 0.53;
      const baseR = Math.max(54, Math.min(w, h) * 0.27);
      const pulseWave = Math.sin(time * night.target.pulsationFreq * 2.1);
      const jitter = night.instability > 0.08 ? (Math.sin(time * 13.7) * 0.5 + Math.cos(time * 21.3) * 0.5) * night.instability * 0.14 : 0;
      const starR = baseR * (1 + pulseWave * night.pulsationAmp * 0.32 + jitter);
      const coronaR = starR * 1.85;
      const coronaGrad = ctx.createRadialGradient(cx, cy, starR * 0.75, cx, cy, coronaR);
      if (bandView === "infrared") {
        coronaGrad.addColorStop(0, "rgba(56, 232, 255, 0.45)");
        coronaGrad.addColorStop(0.45, "rgba(30, 130, 220, 0.16)");
        coronaGrad.addColorStop(1, "rgba(10, 30, 60, 0)");
      } else {
        coronaGrad.addColorStop(0, "rgba(255, 110, 45, 0.5)");
        coronaGrad.addColorStop(0.45, "rgba(215, 42, 52, 0.18)");
        coronaGrad.addColorStop(1, "rgba(80, 10, 20, 0)");
      }
      ctx.fillStyle = coronaGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coronaR, 0, Math.PI * 2);
      ctx.fill();
      if (night.neutrinoSpike) {
        for (let i = 0; i < 3; i++) {
          const phase = (time * 0.75 + i * 0.33) % 1;
          const ringR = starR * (0.95 + phase * 1.15);
          ctx.strokeStyle = `rgba(96, 235, 255, ${(1 - phase) * 0.55})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, starR, 0, Math.PI * 2);
      ctx.clip();
      const diskGrad = ctx.createRadialGradient(cx - starR * 0.15, cy - starR * 0.15, starR * 0.1, cx, cy, starR);
      if (bandView === "infrared") {
        diskGrad.addColorStop(0, "#e6ffff");
        diskGrad.addColorStop(0.48, "#38d6f5");
        diskGrad.addColorStop(0.84, "#14629c");
        diskGrad.addColorStop(1, "#08274a");
      } else {
        diskGrad.addColorStop(0, "#ff8e3c");
        diskGrad.addColorStop(0.45, "#df342c");
        diskGrad.addColorStop(0.82, "#8e131e");
        diskGrad.addColorStop(1, "#3d060e");
      }
      ctx.fillStyle = diskGrad;
      ctx.fillRect(cx - starR, cy - starR, starR * 2, starR * 2);
      for (const c of this.cells) {
        const driftAngle = c.angle + Math.sin(time * 0.25 + c.phase) * 0.14;
        const cellX = cx + Math.cos(driftAngle) * c.dist * starR;
        const cellY = cy + Math.sin(driftAngle) * c.dist * starR;
        const boil = 0.82 + 0.26 * Math.sin(time * c.speed + c.phase);
        const cr = c.baseRadius * starR * boil;
        const cellGrad = ctx.createRadialGradient(cellX, cellY, cr * 0.08, cellX, cellY, cr);
        if (bandView === "infrared") {
          cellGrad.addColorStop(0, `rgba(255, 255, 255, ${0.72 * c.heat})`);
          cellGrad.addColorStop(0.55, `rgba(92, 238, 255, ${0.42 * c.heat})`);
          cellGrad.addColorStop(1, "rgba(8, 35, 72, 0)");
        } else {
          cellGrad.addColorStop(0, `rgba(255, 232, 138, ${0.84 * c.heat})`);
          cellGrad.addColorStop(0.5, `rgba(255, 118, 38, ${0.52 * c.heat})`);
          cellGrad.addColorStop(1, "rgba(92, 10, 18, 0)");
        }
        ctx.fillStyle = cellGrad;
        ctx.beginPath();
        ctx.arc(cellX, cellY, cr, 0, Math.PI * 2);
        ctx.fill();
      }
      if (night.eruptionStrength > 0.25 && night.diagnosis === "dust_ejection") {
        const veilAlpha = bandView === "infrared" ? 0.16 * night.eruptionStrength : 0.86 * night.eruptionStrength;
        for (const p of this.dustPuffs) {
          const px = cx + Math.cos(p.angle + Math.sin(time * 0.3 + p.phase) * 0.08) * p.dist * starR * 1.05;
          const py = cy + Math.sin(p.angle) * p.dist * starR * 0.95 + starR * 0.12;
          const pr = p.r * starR * (0.94 + 0.08 * Math.sin(time * p.speed + p.phase));
          const dustGrad = ctx.createRadialGradient(px, py, pr * 0.15, px, py, pr);
          if (bandView === "infrared") {
            dustGrad.addColorStop(0, `rgba(38, 120, 165, ${veilAlpha * 0.7})`);
            dustGrad.addColorStop(0.7, `rgba(56, 232, 255, ${veilAlpha * 0.35})`);
            dustGrad.addColorStop(1, "rgba(10, 20, 40, 0)");
          } else {
            dustGrad.addColorStop(0, `rgba(14, 10, 18, ${veilAlpha})`);
            dustGrad.addColorStop(0.65, `rgba(38, 22, 32, ${veilAlpha * 0.82})`);
            dustGrad.addColorStop(1, "rgba(38, 22, 32, 0)");
          }
          ctx.fillStyle = dustGrad;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const limbGrad = ctx.createRadialGradient(cx, cy, starR * 0.65, cx, cy, starR);
      limbGrad.addColorStop(0, "rgba(0,0,0,0)");
      limbGrad.addColorStop(1, "rgba(5, 3, 12, 0.65)");
      ctx.fillStyle = limbGrad;
      ctx.fillRect(cx - starR, cy - starR, starR * 2, starR * 2);
      ctx.restore();
      if (night.eruptionStrength > 0.25 && night.diagnosis === "dust_ejection") {
        const plumeAlpha = bandView === "infrared" ? 0.18 : 0.72;
        const plumeY = cy + starR * 0.62;
        const plumeGrad = ctx.createRadialGradient(cx + starR * 0.1, plumeY, starR * 0.1, cx + starR * 0.1, plumeY, starR * 0.85);
        plumeGrad.addColorStop(0, `rgba(18, 13, 24, ${plumeAlpha})`);
        plumeGrad.addColorStop(0.6, `rgba(48, 24, 34, ${plumeAlpha * 0.45})`);
        plumeGrad.addColorStop(1, "rgba(18, 13, 24, 0)");
        ctx.fillStyle = plumeGrad;
        ctx.beginPath();
        ctx.ellipse(cx + starR * 0.08, plumeY, starR * 0.92, starR * 0.52, 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      if (night.hasRogueClump && clumpProgress > -0.2 && clumpProgress < 1.2) {
        const clumpX = cx - starR * 2.2 + clumpProgress * starR * 4.4;
        const clumpY = cy - starR * 0.12 + Math.sin(clumpProgress * Math.PI) * starR * 0.18;
        const clumpRx = starR * (night.clumpIsPrimary ? 0.78 : 0.56);
        const clumpRy = starR * (night.clumpIsPrimary ? 0.54 : 0.38);
        const cAlpha = bandView === "infrared" ? 0.45 : 0.88;
        const cg = ctx.createRadialGradient(clumpX, clumpY, clumpRx * 0.12, clumpX, clumpY, clumpRx);
        cg.addColorStop(0, `rgba(10, 12, 22, ${cAlpha})`);
        cg.addColorStop(0.6, `rgba(26, 30, 48, ${cAlpha * 0.78})`);
        cg.addColorStop(1, "rgba(10, 12, 22, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(clumpX, clumpY, clumpRx, clumpRy, -0.2, 0, Math.PI * 2);
        ctx.fill();
        if (driftToolUnlocked) {
          ctx.save();
          ctx.strokeStyle = "rgba(56, 232, 255, 0.82)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.ellipse(clumpX, clumpY, clumpRx * 0.78, clumpRy * 0.78, -0.2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "#38e8ff";
          ctx.font = "700 11px SpaceMono, monospace";
          ctx.textAlign = "center";
          ctx.fillText("DRIFTING CLUMP \u2192", clumpX, clumpY - clumpRy * 0.88);
          ctx.restore();
        }
      }
      ctx.save();
      ctx.strokeStyle = bandView === "infrared" ? "rgba(56, 232, 255, 0.25)" : "rgba(255, 190, 59, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, starR * 1.18, 0, Math.PI * 2);
      ctx.stroke();
      const scaleX = cx + starR * 0.65;
      const scaleY = cy - starR * 1.05;
      const oneAuPx = Math.max(24, starR * 0.28);
      ctx.strokeStyle = "rgba(243, 246, 255, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(scaleX, scaleY);
      ctx.lineTo(scaleX + oneAuPx, scaleY);
      ctx.moveTo(scaleX, scaleY - 4);
      ctx.lineTo(scaleX, scaleY + 4);
      ctx.moveTo(scaleX + oneAuPx, scaleY - 4);
      ctx.lineTo(scaleX + oneAuPx, scaleY + 4);
      ctx.stroke();
      ctx.fillStyle = "rgba(243, 246, 255, 0.78)";
      ctx.font = "700 11px SpaceMono, monospace";
      ctx.textAlign = "left";
      ctx.fillText("1 AU (1 Cell)", scaleX, scaleY - 8);
      ctx.textAlign = "right";
      ctx.fillStyle = bandView === "infrared" ? "#38e8ff" : "#ffbe3b";
      ctx.font = "700 11px SpaceMono, monospace";
      ctx.fillText(
        bandView === "infrared" ? "FILTER: NEAR-IR (2.2 \u03BCm)" : "FILTER: VISIBLE (0.55 \u03BCm)",
        w - 14,
        h - 14
      );
      ctx.restore();
    }
  };

  // src/main.ts
  var LOCK_THRESHOLD = 82;
  var DEFAULT_PROFILE = {
    schemaVersion: 1,
    bestScore: 0,
    earnedBadges: [],
    completedRuns: 0
  };
  var BetelgeuseObservatoryGame = class {
    audio = new ObservatoryAudio();
    starRenderer;
    scopeRenderer;
    // Core simulation state
    screen = "title";
    paused = false;
    simTime = 0;
    nightIndex = 0;
    score = 0;
    dustSolved = 0;
    correctCount = 0;
    clumpCorrectCount = 0;
    lockHistory = [];
    bandView = "visible";
    wasLocked = false;
    lockPercent = 0;
    clumpProgress = -0.35;
    // Player slider model
    playerParams = {
      pulsationFreq: 1,
      dustOpacity: 20,
      irToVisRatio: 1
    };
    // Educational & onboarding state
    tutorialActive = false;
    tutorialStep = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    profile = structuredClone(DEFAULT_PROFILE);
    runEarnedBadges = [];
    driftToolUnlocked = false;
    neutrinoToolUnlocked = false;
    // DOM references
    elValNight = document.getElementById("val-night");
    elValDust = document.getElementById("val-dust");
    elValScore = document.getElementById("val-score");
    elNightDate = document.getElementById("night-date");
    elNightTitle = document.getElementById("night-title");
    elNightBrief = document.getElementById("night-brief");
    elReadoutVis = document.getElementById("readout-vis");
    elReadoutIr = document.getElementById("readout-ir");
    elChipDrift = document.getElementById("chip-drift");
    elReadoutDrift = document.getElementById("readout-drift");
    elChipNeutrino = document.getElementById("chip-neutrino");
    elReadoutNeutrino = document.getElementById("readout-neutrino");
    elClumpAlert = document.getElementById("clump-alert-tag");
    elLockFill = document.getElementById("lock-fill");
    elLockPct = document.getElementById("lock-pct");
    elDiagHint = document.getElementById("diag-hint");
    elSliderFreq = document.getElementById("slider-freq");
    elSliderOpacity = document.getElementById("slider-opacity");
    elSliderIr = document.getElementById("slider-ir");
    elValFreq = document.getElementById("val-freq");
    elValOpacity = document.getElementById("val-opacity");
    elValIr = document.getElementById("val-ir");
    btnDiagDust = document.getElementById("btn-diag-dust");
    btnDiagClump = document.getElementById("btn-diag-clump");
    btnDiagSupernova = document.getElementById("btn-diag-supernova");
    btnViewVis = document.getElementById("btn-view-vis");
    btnViewIr = document.getElementById("btn-view-ir");
    btnMute = document.getElementById("btn-mute");
    titleOverlay = document.getElementById("title-overlay");
    titleRecords = document.getElementById("title-records");
    conceptOverlay = document.getElementById("concept-overlay");
    resultOverlay = document.getElementById("result-overlay");
    summaryOverlay = document.getElementById("summary-overlay");
    glossaryOverlay = document.getElementById("glossary-overlay");
    tutorialCard = document.getElementById("tutorial-card");
    tooltipPop = document.getElementById("tooltip-pop");
    rafId = 0;
    lastTs = 0;
    constructor() {
      const starCanvas = document.getElementById("star-canvas");
      const scopeCanvas = document.getElementById("scope-canvas");
      this.starRenderer = new StarCanvasRenderer(starCanvas);
      this.scopeRenderer = new OscilloscopeRenderer(scopeCanvas);
      this.populateGlossary();
      this.bindEvents();
      this.registerWindowHandle();
      this.hydrateProfile();
      this.audio.preload().catch(() => {
      });
      document.body.classList.add("on-title");
      this.starRenderer.resize();
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    async hydrateProfile() {
      try {
        const saved = await loadState("betelgeuse_profile_v1", DEFAULT_PROFILE);
        this.profile = {
          ...structuredClone(DEFAULT_PROFILE),
          ...saved && typeof saved === "object" ? saved : {},
          bestScore: Number.isFinite(saved?.bestScore) ? saved.bestScore : 0,
          completedRuns: Number.isFinite(saved?.completedRuns) ? saved.completedRuns : 0,
          earnedBadges: Array.isArray(saved?.earnedBadges) ? saved.earnedBadges : []
        };
        if (this.profile.completedRuns > 0 || this.profile.bestScore > 0) {
          this.titleRecords.textContent = `Best Score: ${this.profile.bestScore}  \u2022  Lifetime Badges: ${this.profile.earnedBadges.length}/${BADGE_DEFS.length}`;
        }
      } catch {
      }
    }
    getCurrentNight() {
      return OBSERVATION_NIGHTS[Math.min(this.nightIndex, OBSERVATION_NIGHTS.length - 1)];
    }
    bindEvents() {
      window.addEventListener("resize", () => {
        this.starRenderer.resize();
        this.scopeRenderer.resize();
      });
      document.getElementById("btn-start").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.startNewCampaign(true);
      });
      document.getElementById("btn-play-again").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.startNewCampaign(false);
      });
      this.btnViewVis.addEventListener("click", () => this.setBandView("visible"));
      this.btnViewIr.addEventListener("click", () => this.setBandView("infrared"));
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
      });
      document.getElementById("btn-glossary").addEventListener("click", () => {
        this.audio.playClick();
        this.glossaryOverlay.classList.remove("hidden");
      });
      document.getElementById("btn-review-glossary").addEventListener("click", () => {
        this.audio.playClick();
        this.glossaryOverlay.classList.remove("hidden");
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.audio.playClick();
        this.glossaryOverlay.classList.add("hidden");
      });
      document.getElementById("btn-tutorial").addEventListener("click", () => {
        this.audio.playClick();
        if (this.screen === "playing") {
          this.startTutorial();
        }
      });
      document.getElementById("btn-tut-next").addEventListener("click", () => {
        this.audio.playClick();
        this.advanceTutorial();
      });
      document.getElementById("btn-tut-skip").addEventListener("click", () => {
        this.audio.playClick();
        this.endTutorial(true);
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.audio.playClick();
        this.conceptOverlay.classList.add("hidden");
      });
      document.getElementById("btn-next-night").addEventListener("click", () => {
        this.audio.playClick();
        this.resultOverlay.classList.add("hidden");
        this.advanceToNextNight();
      });
      this.elSliderFreq.addEventListener("input", () => {
        this.playerParams.pulsationFreq = parseFloat(this.elSliderFreq.value);
        this.syncSliderLabels();
        this.audio.playSliderTick((this.playerParams.pulsationFreq - 0.4) / 2.6);
      });
      this.elSliderOpacity.addEventListener("input", () => {
        this.playerParams.dustOpacity = parseFloat(this.elSliderOpacity.value);
        this.syncSliderLabels();
        this.audio.playSliderTick(this.playerParams.dustOpacity / 100);
      });
      this.elSliderIr.addEventListener("input", () => {
        this.playerParams.irToVisRatio = parseFloat(this.elSliderIr.value);
        this.syncSliderLabels();
        this.audio.playSliderTick((this.playerParams.irToVisRatio - 0.3) / 2.3);
      });
      this.btnDiagDust.addEventListener("click", () => this.handleDiagnosis("dust_ejection"));
      this.btnDiagClump.addEventListener("click", () => this.handleDiagnosis("rogue_clump"));
      this.btnDiagSupernova.addEventListener("click", () => this.handleDiagnosis("core_collapse"));
      document.querySelectorAll("[data-tooltip]").forEach((el) => {
        const key = el.dataset.tooltip;
        const show = (ev) => {
          const info = TOOLTIPS[key];
          if (!info) return;
          document.getElementById("tt-title").textContent = info.title;
          document.getElementById("tt-body").textContent = info.body;
          const rect = el.getBoundingClientRect();
          this.tooltipPop.classList.add("visible");
          const popW = this.tooltipPop.offsetWidth || 260;
          const popH = this.tooltipPop.offsetHeight || 80;
          let left = rect.left + rect.width / 2 - popW / 2;
          left = Math.max(10, Math.min(window.innerWidth - popW - 10, left));
          let top = rect.bottom + 8;
          if (top + popH > window.innerHeight - 10) {
            top = Math.max(10, rect.top - popH - 8);
          }
          this.tooltipPop.style.left = `${left}px`;
          this.tooltipPop.style.top = `${top}px`;
          void ev;
        };
        const hide = () => {
          this.tooltipPop.classList.remove("visible");
        };
        el.addEventListener("mouseenter", show);
        el.addEventListener("mouseleave", hide);
        el.addEventListener("focus", show);
        el.addEventListener("blur", hide);
        el.addEventListener("click", (e) => {
          if (el.classList.contains("info-dot")) {
            e.stopPropagation();
            show(e);
          }
        });
      });
      document.addEventListener("click", () => {
        this.tooltipPop.classList.remove("visible");
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startNewCampaign(true);
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === "v" || e.key === "V") {
          this.setBandView(this.bandView === "visible" ? "infrared" : "visible");
        } else if (e.key === "m" || e.key === "M") {
          const muted = this.audio.toggleMute();
          this.btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
        } else if (e.key === "h" || e.key === "H") {
          this.glossaryOverlay.classList.toggle("hidden");
        }
      });
    }
    setBandView(view) {
      this.bandView = view;
      this.audio.playClick();
      this.btnViewVis.classList.toggle("active-vis", view === "visible");
      this.btnViewIr.classList.toggle("active-ir", view === "infrared");
    }
    startNewCampaign(showTutorial) {
      this.screen = "playing";
      document.body.classList.remove("on-title");
      this.nightIndex = 0;
      this.score = 0;
      this.dustSolved = 0;
      this.correctCount = 0;
      this.clumpCorrectCount = 0;
      this.lockHistory = [];
      this.runEarnedBadges = [];
      this.driftToolUnlocked = false;
      this.neutrinoToolUnlocked = false;
      this.seenConcepts.clear();
      this.titleOverlay.classList.add("hidden");
      this.summaryOverlay.classList.add("hidden");
      this.resultOverlay.classList.add("hidden");
      this.conceptOverlay.classList.add("hidden");
      this.loadNight(0, !showTutorial);
      if (showTutorial) {
        this.startTutorial();
      }
      this.starRenderer.resize();
      this.scopeRenderer.resize();
    }
    loadNight(index, triggerConcept) {
      this.nightIndex = index;
      const night = this.getCurrentNight();
      this.wasLocked = false;
      this.clumpProgress = night.hasRogueClump ? 0.12 : -0.35;
      if (night.unlockedTool === "drift") this.driftToolUnlocked = true;
      if (night.unlockedTool === "neutrino") this.neutrinoToolUnlocked = true;
      this.playerParams = {
        pulsationFreq: 1,
        dustOpacity: 20,
        irToVisRatio: 1
      };
      this.elSliderFreq.value = String(this.playerParams.pulsationFreq);
      this.elSliderOpacity.value = String(this.playerParams.dustOpacity);
      this.elSliderIr.value = String(this.playerParams.irToVisRatio);
      this.syncSliderLabels();
      this.elValNight.textContent = `${night.id} / ${OBSERVATION_NIGHTS.length}`;
      this.elValDust.textContent = `${this.dustSolved} / 3`;
      this.elValScore.textContent = String(this.score);
      this.elNightDate.textContent = night.dateLabel;
      this.elNightTitle.textContent = night.title;
      this.elNightBrief.textContent = night.brief;
      this.elChipDrift.style.display = this.driftToolUnlocked ? "flex" : "none";
      this.elChipNeutrino.style.display = this.neutrinoToolUnlocked ? "flex" : "none";
      if (triggerConcept && night.concept && !this.seenConcepts.has(night.concept.id)) {
        this.showConceptPopup(night);
      }
    }
    showConceptPopup(night) {
      if (!night.concept) return;
      this.seenConcepts.add(night.concept.id);
      document.getElementById("concept-kicker").textContent = night.concept.kicker;
      document.getElementById("concept-title").textContent = night.concept.title;
      document.getElementById("concept-body").textContent = night.concept.body;
      document.getElementById("concept-realworld").innerHTML = night.concept.realWorld;
      this.conceptOverlay.classList.remove("hidden");
    }
    startTutorial() {
      this.tutorialActive = true;
      this.tutorialStep = 0;
      this.conceptOverlay.classList.add("hidden");
      this.renderTutorialStep();
    }
    renderTutorialStep() {
      this.clearSpotlights();
      const step = TUTORIAL_STEPS[this.tutorialStep];
      if (!step) {
        this.endTutorial(true);
        return;
      }
      document.getElementById("tut-step").textContent = `STEP ${this.tutorialStep + 1} OF ${TUTORIAL_STEPS.length}`;
      document.getElementById("tut-title").textContent = step.title;
      document.getElementById("tut-body").textContent = step.body;
      document.getElementById("tut-tip").textContent = step.tip;
      document.getElementById("btn-tut-next").textContent = this.tutorialStep === TUTORIAL_STEPS.length - 1 ? "Start Night 1" : "Next";
      if (step.highlightId) {
        document.getElementById(step.highlightId)?.classList.add("spotlight-ring");
      }
      this.tutorialCard.classList.remove("hidden");
      this.starRenderer.resize();
      this.scopeRenderer.resize();
    }
    advanceTutorial() {
      this.tutorialStep += 1;
      if (this.tutorialStep >= TUTORIAL_STEPS.length) {
        this.endTutorial(true);
      } else {
        this.renderTutorialStep();
      }
    }
    endTutorial(showFirstConcept) {
      this.tutorialActive = false;
      this.clearSpotlights();
      this.tutorialCard.classList.add("hidden");
      this.starRenderer.resize();
      this.scopeRenderer.resize();
      if (showFirstConcept) {
        const night = this.getCurrentNight();
        if (night.concept && !this.seenConcepts.has(night.concept.id)) {
          this.showConceptPopup(night);
        }
      }
    }
    clearSpotlights() {
      document.querySelectorAll(".spotlight-ring").forEach((el) => el.classList.remove("spotlight-ring"));
    }
    syncSliderLabels() {
      this.elValFreq.textContent = `${this.playerParams.pulsationFreq.toFixed(2)} Hz`;
      this.elValOpacity.textContent = `${Math.round(this.playerParams.dustOpacity)}%`;
      this.elValIr.textContent = `${this.playerParams.irToVisRatio.toFixed(2)}\xD7`;
    }
    handleDiagnosis(choice) {
      if (this.screen !== "playing" || this.lockPercent < LOCK_THRESHOLD) return;
      const night = this.getCurrentNight();
      const isCorrect = choice === night.diagnosis;
      this.lockHistory.push(this.lockPercent);
      if (isCorrect) {
        this.correctCount += 1;
        const points = 150 + this.lockPercent;
        this.score += points;
        if (night.diagnosis === "dust_ejection") {
          this.dustSolved += 1;
        }
        if (night.hasRogueClump) {
          this.clumpCorrectCount += 1;
        }
        this.audio.playCorrectFanfare();
      } else {
        this.score += Math.round(this.lockPercent * 0.4);
        this.audio.playAlertBuzz();
      }
      this.elValDust.textContent = `${this.dustSolved} / 3`;
      this.elValScore.textContent = String(this.score);
      const verdictEl = document.getElementById("result-verdict");
      verdictEl.textContent = isCorrect ? `ACCURATE DIAGNOSIS \u2022 LOCK ${this.lockPercent}%` : `FALSE ALARM / MISDIAGNOSIS \u2022 LOCK ${this.lockPercent}%`;
      verdictEl.className = `result-verdict ${isCorrect ? "good" : "bad"}`;
      document.getElementById("result-title").textContent = isCorrect ? `${night.title} \u2014 Decoded!` : `Review: ${night.title}`;
      document.getElementById("result-body").textContent = isCorrect ? night.correctExplanation : night.wrongExplanation;
      document.getElementById("result-science").innerHTML = night.scienceTakeaway;
      document.getElementById("btn-next-night").textContent = this.nightIndex === OBSERVATION_NIGHTS.length - 1 ? "View Observatory Report & Badges" : `Proceed to Night ${this.nightIndex + 2}`;
      this.resultOverlay.classList.remove("hidden");
    }
    advanceToNextNight() {
      if (this.nightIndex + 1 < OBSERVATION_NIGHTS.length) {
        this.loadNight(this.nightIndex + 1, true);
      } else {
        this.finishCampaign();
      }
    }
    finishCampaign() {
      this.screen = "summary";
      const avgLock = this.lockHistory.length > 0 ? Math.round(this.lockHistory.reduce((a, b) => a + b, 0) / this.lockHistory.length) : 0;
      const earned = [];
      if (this.dustSolved >= 3) earned.push("dust_detective");
      if (avgLock >= 92) earned.push("photometry_ace");
      if (this.clumpCorrectCount >= 2) earned.push("clump_spotter");
      if (this.correctCount === OBSERVATION_NIGHTS.length) earned.push("supergiant_specialist");
      this.runEarnedBadges = earned;
      const mergedBadges = Array.from(/* @__PURE__ */ new Set([...this.profile.earnedBadges, ...earned]));
      this.profile = {
        schemaVersion: 1,
        bestScore: Math.max(this.profile.bestScore, this.score),
        earnedBadges: mergedBadges,
        completedRuns: this.profile.completedRuns + 1
      };
      saveState("betelgeuse_profile_v1", this.profile).catch(() => {
      });
      document.getElementById("summary-title").textContent = this.correctCount === OBSERVATION_NIGHTS.length ? "Master Supergiant Astronomer!" : "Observatory Shift Complete";
      document.getElementById("summary-sub").textContent = `You decoded ${this.correctCount} of ${OBSERVATION_NIGHTS.length} nights (${this.dustSolved}/3 Giant Dust Ejections separated from false alarms) with ${avgLock}% average Signal Lock and a final score of ${this.score}.`;
      const badgesGrid = document.getElementById("summary-badges");
      badgesGrid.innerHTML = BADGE_DEFS.map((b) => {
        const has = earned.includes(b.id);
        return `
        <div class="badge-item ${has ? "earned" : ""}">
          <div class="badge-icon">${b.icon}</div>
          <div>
            <div class="badge-name">${b.name} ${has ? "\u2713" : ""}</div>
            <div class="badge-desc">${b.desc}</div>
          </div>
        </div>
      `;
      }).join("");
      this.summaryOverlay.classList.remove("hidden");
    }
    populateGlossary() {
      const list = document.getElementById("glossary-list");
      list.innerHTML = GLOSSARY_ENTRIES.map(
        (g) => `
      <div class="glossary-entry">
        <h4>${g.term}</h4>
        <p>${g.definition}</p>
      </div>
    `
      ).join("");
    }
    stepSimulation(dt) {
      this.simTime += dt;
      const night = this.getCurrentNight();
      if (night.hasRogueClump) {
        const speed = night.clumpIsPrimary ? 0.12 : 0.16;
        this.clumpProgress += dt * speed;
        if (this.clumpProgress > 1.45) {
          this.clumpProgress = -0.35;
        }
      } else {
        this.clumpProgress = -0.35;
      }
      this.starRenderer.render(
        this.simTime,
        night,
        this.bandView,
        this.clumpProgress,
        this.driftToolUnlocked
      );
      const reading = this.scopeRenderer.render(
        this.simTime,
        night,
        this.playerParams,
        this.clumpProgress
      );
      this.lockPercent = reading.lockPercent;
      const isLocked = this.lockPercent >= LOCK_THRESHOLD;
      if (isLocked && !this.wasLocked && this.screen === "playing") {
        this.audio.playLockChime();
      }
      this.wasLocked = isLocked;
      this.elReadoutVis.textContent = `${reading.visiblePct}%`;
      this.elReadoutIr.textContent = `${reading.infraredPct}%`;
      this.elLockFill.style.width = `${this.lockPercent}%`;
      this.elLockPct.textContent = isLocked ? `LOCKED: ${this.lockPercent}%` : `LOCK: ${this.lockPercent}%`;
      this.elLockPct.classList.toggle("locked", isLocked);
      const canDiagnose = this.screen === "playing" && isLocked;
      this.btnDiagDust.disabled = !canDiagnose;
      this.btnDiagClump.disabled = !canDiagnose;
      this.btnDiagSupernova.disabled = !canDiagnose;
      this.elDiagHint.innerHTML = isLocked ? '<strong style="color:var(--lock-green);">Signal Locked!</strong> Classify the dimming event below:' : `Reach <strong>${LOCK_THRESHOLD}% Signal Lock</strong> with the sliders to unlock classification.`;
      if (this.driftToolUnlocked) {
        this.elReadoutDrift.textContent = reading.clumpActive ? "DETECTED" : "CLEAR";
        this.elChipDrift.classList.toggle("warn", reading.clumpActive);
      }
      this.elClumpAlert.style.display = reading.clumpActive && this.driftToolUnlocked ? "inline" : "none";
      if (this.neutrinoToolUnlocked) {
        this.elReadoutNeutrino.textContent = night.neutrinoSpike ? "SURGE (9.4\u03C3)!" : "NORMAL (0.2\u03C3)";
        this.elChipNeutrino.classList.toggle("danger", night.neutrinoSpike);
      }
    }
    loop = (ts) => {
      const dt = Math.min(0.05, Math.max(1e-3, (ts - this.lastTs) / 1e3));
      this.lastTs = ts;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.rafId = requestAnimationFrame(this.loop);
    };
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return {
            screen: self.screen === "summary" ? "gameover" : self.screen,
            score: self.score,
            nightIndex: self.nightIndex,
            totalNights: OBSERVATION_NIGHTS.length,
            dustSolved: self.dustSolved,
            lockPercent: self.lockPercent,
            tutorialActive: self.tutorialActive,
            bandView: self.bandView,
            badges: [...self.runEarnedBadges],
            lives: 1,
            player: { ...self.playerParams }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(stepDt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
          self.lastTs = performance.now();
        },
        setSliders(freq, opacity, irRatio) {
          self.playerParams = { pulsationFreq: freq, dustOpacity: opacity, irToVisRatio: irRatio };
          self.elSliderFreq.value = String(freq);
          self.elSliderOpacity.value = String(opacity);
          self.elSliderIr.value = String(irRatio);
          self.syncSliderLabels();
          self.stepSimulation(0.016);
        },
        submitDiagnosis(diag) {
          self.handleDiagnosis(diag);
        },
        skipTutorial() {
          self.endTutorial(false);
        }
      };
    }
  };
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    new BetelgeuseObservatoryGame();
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9ldmVudHMudHMiLCAiLi4vc3JjL3JlbmRlci9vc2NpbGxvc2NvcGUudHMiLCAiLi4vc3JjL3JlbmRlci9zdGFyQ2FudmFzLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBPYnNlcnZhdG9yeUF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0VGlja1RpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNTUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2JldGVsZ2V1c2Vfb2JzX211dGVkJyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vb2JzZXJ2YXRvcnlfYmdtLm1wMycsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogMTIwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTZnhOb2RlcygpOiB7IGN0eDogQXVkaW9Db250ZXh0OyBkZXN0OiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGRlc3QgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWRlc3QgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBjdHgucmVzdW1lKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH1cbiAgICByZXR1cm4geyBjdHgsIGRlc3QgfTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgY29uc3Qgbm9kZXMgPSB0aGlzLmdldFNmeE5vZGVzKCk7XG4gICAgaWYgKCFub2RlcykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBkZXN0IH0gPSBub2RlcztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2MjAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDg4MCwgbm93ICsgMC4wNDUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE0LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA1NSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDYpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTbGlkZXJUaWNrKG5vcm1hbGl6ZWRWYWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgbm93TXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBpZiAobm93TXMgLSB0aGlzLmxhc3RUaWNrVGltZSA8IDQ1KSByZXR1cm47XG4gICAgdGhpcy5sYXN0VGlja1RpbWUgPSBub3dNcztcblxuICAgIGNvbnN0IG5vZGVzID0gdGhpcy5nZXRTZnhOb2RlcygpO1xuICAgIGlmICghbm9kZXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgZGVzdCB9ID0gbm9kZXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgY29uc3QgZnJlcSA9IDI4MCArIG5vcm1hbGl6ZWRWYWx1ZSAqIDQyMDtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDYsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDM1KTtcbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoZGVzdCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wNCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUxvY2tDaGltZSgpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0U2Z4Tm9kZXMoKTtcbiAgICBpZiAoIW5vZGVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGRlc3QgfSA9IG5vZGVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBmcmVxcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5XTtcbiAgICBmcmVxcy5mb3JFYWNoKChmLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDU1O1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjEyLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4yOCk7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChkZXN0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjMpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDb3JyZWN0RmFuZmFyZSgpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0U2Z4Tm9kZXMoKTtcbiAgICBpZiAoIW5vZGVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGRlc3QgfSA9IG5vZGVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBub3RlcyA9IFs0NDAsIDU1NC4zNywgNjU5LjI1LCA4ODBdO1xuICAgIG5vdGVzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDg7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTYsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjM4KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUFsZXJ0QnV6eigpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuZ2V0U2Z4Tm9kZXMoKTtcbiAgICBpZiAoIW5vZGVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIGRlc3QgfSA9IG5vZGVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDIxMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDE0NSwgbm93ICsgMC4yOCk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTIsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMyk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KGRlc3QpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMzIpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEJhZGdlRGVmLCBPYnNlcnZhdGlvbk5pZ2h0LCBUdXRvcmlhbFN0ZXAgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBPQlNFUlZBVElPTl9OSUdIVFM6IE9ic2VydmF0aW9uTmlnaHRbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIGRhdGVMYWJlbDogJ05PViAyMDE5IFx1MjAyMiBOSUdIVCAxJyxcbiAgICB0aXRsZTogJ1RoZSBTb3V0aGVybiBQbHVtZScsXG4gICAgYnJpZWY6XG4gICAgICAnQSBodWdlIGJyaWdodCBidWJibGUganVzdCBidXJzdCBvbiBCZXRlbGdldXNlXFwncyBzb3V0aGVybiBmYWNlLCBhbmQgdmlzaWJsZSBsaWdodCBpcyBwbHVuZ2luZy4gTWF0Y2ggdGhlIHdhdmVmb3JtcyB0byBkaWFnbm9zZSB3aGF0IGlzIGhhcHBlbmluZyEnLFxuICAgIGRpYWdub3NpczogJ2R1c3RfZWplY3Rpb24nLFxuICAgIHRhcmdldDoge1xuICAgICAgcHVsc2F0aW9uRnJlcTogMS4xNSxcbiAgICAgIGR1c3RPcGFjaXR5OiA2MixcbiAgICAgIGlyVG9WaXNSYXRpbzogMS45NSxcbiAgICB9LFxuICAgIHZpc2libGVMZXZlbDogMC40OCxcbiAgICBpbmZyYXJlZExldmVsOiAwLjk0LFxuICAgIHB1bHNhdGlvbkFtcDogMC4wOCxcbiAgICBpbnN0YWJpbGl0eTogMC4wMixcbiAgICBoYXNSb2d1ZUNsdW1wOiBmYWxzZSxcbiAgICBjbHVtcElzUHJpbWFyeTogZmFsc2UsXG4gICAgZXJ1cHRpb25TdHJlbmd0aDogMC44NSxcbiAgICBuZXV0cmlub1NwaWtlOiBmYWxzZSxcbiAgICBjb25jZXB0OiB7XG4gICAgICBpZDogJ2NvbnZlY3Rpb25fZHVzdCcsXG4gICAgICBraWNrZXI6ICdDT05DRVBUIDEgXHUyMDIyIFNVUkZBQ0UgQ09OVkVDVElPTiAmIERVU1QnLFxuICAgICAgdGl0bGU6ICdHaWFudCBCb2lsaW5nIEJ1YmJsZXMgJiBEdXN0IFZlaWxzJyxcbiAgICAgIGJvZHk6XG4gICAgICAgICdCZXRlbGdldXNlIGlzIGEgUmVkIFN1cGVyZ2lhbnQgc28gYmlnIHRoYXQgaWYgaXQgc2F0IHdoZXJlIG91ciBTdW4gaXMsIGl0IHdvdWxkIHN3YWxsb3cgSnVwaXRlciEgSXRzIHN1cmZhY2UgYm9pbHMgd2l0aCBnaWFudCBjb252ZWN0aW9uIGNlbGxzXHUyMDE0aG90IHBsYXNtYSBidWJibGVzIHdpZGVyIHRoYW4gRWFydGhcXCdzIGVudGlyZSBvcmJpdC4gV2hlbiBhIGh1Z2UgYnViYmxlIGVydXB0cyBhbmQgY29vbHMgaW4gc3BhY2UsIGl0IGNvbmRlbnNlcyBpbnRvIGEgZGFyayBkdXN0IGNsb3VkIHRoYXQgYmxvY2tzIHZpc2libGUgc3RhcmxpZ2h0LicsXG4gICAgICByZWFsV29ybGQ6XG4gICAgICAgICc8c3Ryb25nPlJlYWwtV29ybGQgQ2x1ZTo8L3N0cm9uZz4gRHVzdCBibG9ja3Mgc2hvcnQtd2F2ZWxlbmd0aCA8c3Ryb25nPlZpc2libGUgTGlnaHQ8L3N0cm9uZz4gKGdvbGQgdHJhY2UpLCBidXQgbG9uZy13YXZlbGVuZ3RoIDxzdHJvbmc+SW5mcmFyZWQgTGlnaHQ8L3N0cm9uZz4gKGN5YW4gdHJhY2UpIHBhc3NlcyByaWdodCB0aHJvdWdoIHRoZSBkdXN0ISBUcnkgY2xpY2tpbmcgdGhlIDxzdHJvbmc+SW5mcmFyZWQgKElSKTwvc3Ryb25nPiBjYW1lcmEgYnV0dG9uIHRvIHBlZWsgdGhyb3VnaCB0aGUgdmVpbC4nLFxuICAgIH0sXG4gICAgY29ycmVjdEV4cGxhbmF0aW9uOlxuICAgICAgJ1Nwb3Qgb24hIEJldGVsZ2V1c2VcXCdzIHNvdXRoZXJuIGNvbnZlY3Rpb24gY2VsbCBlamVjdGVkIGEgY29vbGluZyBjbG91ZCBvZiBzaWxpY2F0ZSBkdXN0LiBWaXNpYmxlIGxpZ2h0IHBsdW5nZWQgd2hpbGUgSW5mcmFyZWQgc3RheWVkIHN0ZWFkeVx1MjAxNHByb3ZpbmcgdGhlIHN0YXIgaXRzZWxmIHdhcyBoZWFsdGh5IGJlaGluZCB0aGUgdmVpbC4nLFxuICAgIHdyb25nRXhwbGFuYXRpb246XG4gICAgICAnTm90IHF1aXRlISBMb29rIGNsb3NlbHkgYXQgdGhlIEN5YW4gSW5mcmFyZWQgY3VydmVcdTIwMTRpdCBzdGF5ZWQgaGlnaCBhbmQgc3RlYWR5IGV2ZW4gd2hpbGUgVmlzaWJsZSBsaWdodCBkcm9wcGVkLiBUaGF0IGhpZ2ggSVItdG8tVmlzaWJsZSByYXRpbyBpcyB0aGUgY2xhc3NpYyBmaW5nZXJwcmludCBvZiBhIGxvY2FsIEdpYW50IER1c3QgRWplY3Rpb24uJyxcbiAgICBzY2llbmNlVGFrZWF3YXk6XG4gICAgICAnPHN0cm9uZz5HcmVhdCBEaW1taW5nIERpc2NvdmVyeTo8L3N0cm9uZz4gSW4gMjAyMCwgYXN0cm9ub21lcnMgdXNpbmcgdGhlIFZlcnkgTGFyZ2UgVGVsZXNjb3BlIChWTFQpIHBob3RvZ3JhcGhlZCB0aGlzIGV4YWN0IGRhcmtlbmVkIHNvdXRoZXJuIGhlbWlzcGhlcmUgYW5kIGNvbmZpcm1lZCBkdXN0XHUyMDE0bm90IGFuIGV4cGxvc2lvbiEnLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgZGF0ZUxhYmVsOiAnREVDIDIwMTkgXHUyMDIyIE5JR0hUIDInLFxuICAgIHRpdGxlOiAnVGhlIERyaWZ0aW5nIFNoYWRvdycsXG4gICAgYnJpZWY6XG4gICAgICAnQWxlcnQhIEEgc3VkZGVuIGRhcmsgc2hhZG93IGlzIGNyb3NzaW5nIHRoZSBzdGFyIHdpdGggbm8gc3VyZmFjZSBlcnVwdGlvbi4gV2F0Y2ggdGhlIG5ldyBUcmFuc2l0IERyaWZ0IHNlbnNvciBhbmQgY2hlY2sgaWYgdGhpcyBpcyBhIGZhbHNlIGFsYXJtIScsXG4gICAgZGlhZ25vc2lzOiAncm9ndWVfY2x1bXAnLFxuICAgIHRhcmdldDoge1xuICAgICAgcHVsc2F0aW9uRnJlcTogMS4wLFxuICAgICAgZHVzdE9wYWNpdHk6IDQ0LFxuICAgICAgaXJUb1Zpc1JhdGlvOiAxLjI1LFxuICAgIH0sXG4gICAgdmlzaWJsZUxldmVsOiAwLjYyLFxuICAgIGluZnJhcmVkTGV2ZWw6IDAuNzgsXG4gICAgcHVsc2F0aW9uQW1wOiAwLjA2LFxuICAgIGluc3RhYmlsaXR5OiAwLjAzLFxuICAgIGhhc1JvZ3VlQ2x1bXA6IHRydWUsXG4gICAgY2x1bXBJc1ByaW1hcnk6IHRydWUsXG4gICAgZXJ1cHRpb25TdHJlbmd0aDogMC4xNSxcbiAgICBuZXV0cmlub1NwaWtlOiBmYWxzZSxcbiAgICB1bmxvY2tlZFRvb2w6ICdkcmlmdCcsXG4gICAgY29uY2VwdDoge1xuICAgICAgaWQ6ICdyb2d1ZV9jbHVtcHMnLFxuICAgICAga2lja2VyOiAnQ09OQ0VQVCAyIFx1MjAyMiBJTlRFUlNURUxMQVIgRkFMU0UgQUxBUk1TJyxcbiAgICAgIHRpdGxlOiAnUm9ndWUgSW50ZXJzdGVsbGFyIER1c3QgQ2x1bXBzJyxcbiAgICAgIGJvZHk6XG4gICAgICAgICdTcGFjZSBiZXR3ZWVuIHN0YXJzIGlzblxcJ3QgY29tcGxldGVseSBlbXB0eVx1MjAxNHRpbnkgZHJpZnRpbmcgY2xvdWRzIG9mIGludGVyc3RlbGxhciBkdXN0IGZsb2F0IGFjcm9zcyBvdXIgbGluZSBvZiBzaWdodC4gV2hlbiBhIGNvbGQsIGRlbnNlIGZvcmVncm91bmQgY2x1bXAgc3dlZXBzIGluIGZyb250IG9mIEJldGVsZ2V1c2UsIGl0IGJyaWVmbHkgZGltcyBCT1RIIHZpc2libGUgYW5kIGluZnJhcmVkIGxpZ2h0IHNsaWdodGx5LCBtaW1pY2tpbmcgYSBzdWRkZW4gZHJvcCEnLFxuICAgICAgcmVhbFdvcmxkOlxuICAgICAgICAnPHN0cm9uZz5OZXcgVG9vbCBVbmxvY2tlZCBcdTIwMTQgVHJhbnNpdCBEcmlmdCBUcmFja2VyOjwvc3Ryb25nPiBXYXRjaCB0aGUgYm90dG9tIHRlbGVtZXRyeSBiYXIgYW5kIHRoZSBzdGFyIHZpZXdwb3J0LiBBIHJvZ3VlIGNsdW1wIGRyaWZ0cyBzdGVhZGlseSBhY3Jvc3MgdGhlIGRpc2sgd2l0aCBubyBib2lsaW5nIGVydXB0aW9uIG9uIHRoZSBzdGFyXFwncyBzdXJmYWNlLicsXG4gICAgfSxcbiAgICBjb3JyZWN0RXhwbGFuYXRpb246XG4gICAgICAnR3JlYXQgY2F0Y2ghIFlvdSBhdm9pZGVkIGEgZmFsc2UgYWxhcm0uIFRoZSBUcmFuc2l0IERyaWZ0IFRyYWNrZXIgY29uZmlybWVkIGEgZm9yZWdyb3VuZCBSb2d1ZSBJbnRlcnN0ZWxsYXIgRHVzdCBDbHVtcCBzd2VlcGluZyBhY3Jvc3Mgb3VyIHZpZXdcdTIwMTRub3QgYW4gZXJ1cHRpb24gb3IgY29yZSBjb2xsYXBzZS4nLFxuICAgIHdyb25nRXhwbGFuYXRpb246XG4gICAgICAnV2F0Y2ggb3V0IGZvciBmYWxzZSBhbGFybXMhIE5vdGljZSB0aGVyZSB3YXMgbm8gYmlnIGNvbnZlY3RpdmUgZXJ1cHRpb24gYW5kIHRoZSBUcmFuc2l0IERyaWZ0IFRyYWNrZXIgZmxhZ2dlZCBhIGRhcmsgZm9yZWdyb3VuZCBjbHVtcCBzbGlkaW5nIGFjcm9zcyBCZXRlbGdldXNlXFwncyBmYWNlLicsXG4gICAgc2NpZW5jZVRha2Vhd2F5OlxuICAgICAgJzxzdHJvbmc+QXN0cm9ub21lclxcJ3MgV29ya2Zsb3c6PC9zdHJvbmc+IFJlYWwgb2JzZXJ2YXRvcmllcyBhbHdheXMgY3Jvc3MtY2hlY2sgZm9yZWdyb3VuZCBpbnRlcnN0ZWxsYXIgZHVzdCBtYXBzIGJlZm9yZSBpc3N1aW5nIGEgc3VwZXJub3ZhIGFsZXJ0IHRvIHRoZSBnbG9iYWwgYXN0cm9ub215IG5ldHdvcmsuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIGRhdGVMYWJlbDogJ0pBTiAyMDIwIFx1MjAyMiBOSUdIVCAzJyxcbiAgICB0aXRsZTogJ0RlZXAgUHVsc2F0aW9uICYgVGhlcm1hbCBWZWlsJyxcbiAgICBicmllZjpcbiAgICAgICdCZXRlbGdldXNlXFwncyA0MDAtZGF5IGJyZWF0aGluZyBjeWNsZSBpcyBoaXR0aW5nIGl0cyBuYXR1cmFsIGxvdyBwb2ludCBhdCB0aGUgZXhhY3Qgc2FtZSB0aW1lIGEgdGhpY2sgZXF1YXRvcmlhbCBkdXN0IHZlaWwgZm9ybXMuJyxcbiAgICBkaWFnbm9zaXM6ICdkdXN0X2VqZWN0aW9uJyxcbiAgICB0YXJnZXQ6IHtcbiAgICAgIHB1bHNhdGlvbkZyZXE6IDIuMTUsXG4gICAgICBkdXN0T3BhY2l0eTogNzgsXG4gICAgICBpclRvVmlzUmF0aW86IDIuMjUsXG4gICAgfSxcbiAgICB2aXNpYmxlTGV2ZWw6IDAuMzYsXG4gICAgaW5mcmFyZWRMZXZlbDogMS4wMixcbiAgICBwdWxzYXRpb25BbXA6IDAuMTYsXG4gICAgaW5zdGFiaWxpdHk6IDAuMDIsXG4gICAgaGFzUm9ndWVDbHVtcDogZmFsc2UsXG4gICAgY2x1bXBJc1ByaW1hcnk6IGZhbHNlLFxuICAgIGVydXB0aW9uU3RyZW5ndGg6IDAuOTIsXG4gICAgbmV1dHJpbm9TcGlrZTogZmFsc2UsXG4gICAgY29uY2VwdDoge1xuICAgICAgaWQ6ICdyYWRpYWxfcHVsc2F0aW9uJyxcbiAgICAgIGtpY2tlcjogJ0NPTkNFUFQgMyBcdTIwMjIgUkFESUFMIFBVTFNBVElPTiBDWUNMRVMnLFxuICAgICAgdGl0bGU6ICdBIEJyZWF0aGluZyBSZWQgU3VwZXJnaWFudCcsXG4gICAgICBib2R5OlxuICAgICAgICAnUmVkIHN1cGVyZ2lhbnRzIG5hdHVyYWxseSBleHBhbmQgYW5kIHNocmluayBpbiByaHl0aG1pYyB3YXZlcyBjYWxsZWQgUmFkaWFsIFB1bHNhdGlvbnMgKEJldGVsZ2V1c2UgaGFzIGEgfjQwMC1kYXkgaGVhcnRiZWF0KS4gV2hlbiBhIHB1bHNhdGlvbiBtaW5pbXVtIGxpbmVzIHVwIHdpdGggYSB0aGljayBkdXN0IGVqZWN0aW9uLCB0aGUgc3RhciBsb29rcyBkb3VibHkgZGltIGluIHZpc2libGUgbGlnaHRcdTIwMTR5ZXQgdGhlIHdhcm0gZHVzdCBhY3R1YWxseSBnbG93cyBicmlnaHRseSBpbiBJbmZyYXJlZCEnLFxuICAgICAgcmVhbFdvcmxkOlxuICAgICAgICAnPHN0cm9uZz5SZWFkaW5nIHRoZSBXYXZlOjwvc3Ryb25nPiBOb3RpY2UgdGhlIGZhc3RlciwgdGFsbGVyIHdhdmUgcmh5dGhtIG9uIHRoZSBvc2NpbGxvc2NvcGUuIE1hdGNoIHRoZSA8c3Ryb25nPlB1bHNhdGlvbiBGcmVxdWVuY3k8L3N0cm9uZz4gc2xpZGVyIGZpcnN0LCB0aGVuIGRpYWwgdXAgPHN0cm9uZz5EdXN0IFZlaWwgT3BhY2l0eTwvc3Ryb25nPiBhbmQgPHN0cm9uZz5JUi10by1WaXNpYmxlIFJhdGlvPC9zdHJvbmc+LicsXG4gICAgfSxcbiAgICBjb3JyZWN0RXhwbGFuYXRpb246XG4gICAgICAnRXhjZWxsZW50IHBob3RvbWV0cnkhIFRoZSBzdHJvbmcgcmh5dGhtaWMgd2F2ZSBjYW1lIGZyb20gQmV0ZWxnZXVzZVxcJ3MgcmFkaWFsIHB1bHNhdGlvbiBtaW5pbXVtIGNvbWJpbmluZyB3aXRoIGEgZnJlc2ggR2lhbnQgRHVzdCBFamVjdGlvblx1MjAxNGFuZCB0aGUgZ2xvd2luZyBJUiBjdXJ2ZSBjb25maXJtZWQgd2FybSBkdXN0IScsXG4gICAgd3JvbmdFeHBsYW5hdGlvbjpcbiAgICAgICdMb29rIGF0IHRoZSBnbG93aW5nIGN5YW4gSW5mcmFyZWQgdHJhY2VcdTIwMTRpdCBzdGF5ZWQgYWJvdmUgMTAwJSB3aGlsZSBWaXNpYmxlIGxpZ2h0IGRyb3BwZWQgZGVlcGx5IGluIGEgc21vb3RoIHJoeXRobWljIHdhdmUuIFRoYXQgbWVhbnMgd2FybSBkdXN0ICsgbm9ybWFsIHJhZGlhbCBwdWxzYXRpb24sIG5vdCBhIGNvbGxhcHNlIG9yIHJvZ3VlIGNsdW1wLicsXG4gICAgc2NpZW5jZVRha2Vhd2F5OlxuICAgICAgJzxzdHJvbmc+RG91YmxlIERpcDo8L3N0cm9uZz4gSW4gZWFybHkgMjAyMCwgQmV0ZWxnZXVzZVxcJ3Mgbm9ybWFsIDQwMC1kYXkgcHVsc2F0aW9uIGRpcCBvdmVybGFwcGVkIHdpdGggaXRzIGR1c3QgY2xvdWQsIG1ha2luZyB0aGUgR3JlYXQgRGltbWluZyBsb29rIHR3aWNlIGFzIGRyYW1hdGljIHRvIGJhY2t5YXJkIHN0YXJnYXplcnMhJyxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIGRhdGVMYWJlbDogJ1NJTVVMQVRJT04gRFJJTEwgXHUyMDIyIE5JR0hUIDQnLFxuICAgIHRpdGxlOiAnRGVlcC1Db3JlIEluc3RhYmlsaXR5IEFsZXJ0JyxcbiAgICBicmllZjpcbiAgICAgICdFbWVyZ2VuY3kgb2JzZXJ2YXRvcnkgZHJpbGwhIEJvdGggVmlzaWJsZSBhbmQgSW5mcmFyZWQgbGlnaHQgYXJlIGNyYXNoaW5nIGVycmF0aWNhbGx5IHdoaWxlIHRoZSBuZXcgTmV1dHJpbm8gRGV0ZWN0b3IgaXMgc3VyZ2luZy4nLFxuICAgIGRpYWdub3NpczogJ2NvcmVfY29sbGFwc2UnLFxuICAgIHRhcmdldDoge1xuICAgICAgcHVsc2F0aW9uRnJlcTogMi42NSxcbiAgICAgIGR1c3RPcGFjaXR5OiA4NSxcbiAgICAgIGlyVG9WaXNSYXRpbzogMC41NSxcbiAgICB9LFxuICAgIHZpc2libGVMZXZlbDogMC4zOCxcbiAgICBpbmZyYXJlZExldmVsOiAwLjM0LFxuICAgIHB1bHNhdGlvbkFtcDogMC4xOCxcbiAgICBpbnN0YWJpbGl0eTogMC4yNCxcbiAgICBoYXNSb2d1ZUNsdW1wOiBmYWxzZSxcbiAgICBjbHVtcElzUHJpbWFyeTogZmFsc2UsXG4gICAgZXJ1cHRpb25TdHJlbmd0aDogMC42LFxuICAgIG5ldXRyaW5vU3Bpa2U6IHRydWUsXG4gICAgdW5sb2NrZWRUb29sOiAnbmV1dHJpbm8nLFxuICAgIGNvbmNlcHQ6IHtcbiAgICAgIGlkOiAnY29yZV9jb2xsYXBzZScsXG4gICAgICBraWNrZXI6ICdDT05DRVBUIDQgXHUyMDIyIFRSVUUgU1VQRVJOT1ZBIFBSRUNVUlNPUlMnLFxuICAgICAgdGl0bGU6ICdIb3cgQXN0cm9ub21lcnMgU3BvdCBhIFJlYWwgU3VwZXJub3ZhJyxcbiAgICAgIGJvZHk6XG4gICAgICAgICdXaGVuIGEgbWFzc2l2ZSBzdGFyIHRydWx5IHJ1bnMgb3V0IG9mIGZ1ZWwsIGl0cyBpcm9uIGNvcmUgY29sbGFwc2VzIGluIGxlc3MgdGhhbiBhIHNlY29uZCEgSG91cnMgYmVmb3JlIHRoZSBleHBsb3Npb24gdGVhcnMgdGhlIHN0YXIgYXBhcnQsIGEgbWFzc2l2ZSBidXJzdCBvZiBnaG9zdC1saWtlIHBhcnRpY2xlcyBjYWxsZWQgTmV1dHJpbm9zIGJsYXN0cyBvdXQgb2YgdGhlIGNvcmUsIGFuZCBCT1RIIFZpc2libGUgYW5kIEluZnJhcmVkIGN1cnZlcyB0dXJuIGVycmF0aWMgYW5kIHBsdW1tZXQgdG9nZXRoZXIuJyxcbiAgICAgIHJlYWxXb3JsZDpcbiAgICAgICAgJzxzdHJvbmc+TmV3IFRvb2wgVW5sb2NrZWQgXHUyMDE0IE5ldXRyaW5vIEZsdXggRGV0ZWN0b3I6PC9zdHJvbmc+IFJlYWwtd29ybGQgbmV0d29ya3MgbGlrZSBTTkVXUyAoU3VwZXJOb3ZhIEVhcmx5IFdhcm5pbmcgU3lzdGVtKSB3YXRjaCBmb3Igc3VkZGVuIG5ldXRyaW5vIHNwaWtlcyBwYWlyZWQgd2l0aCBjb2xsYXBzaW5nIGxpZ2h0IGN1cnZlcy4nLFxuICAgIH0sXG4gICAgY29ycmVjdEV4cGxhbmF0aW9uOlxuICAgICAgJ1JlZCBBbGVydCB2ZXJpZmllZCEgQm90aCBWaXNpYmxlIGFuZCBJbmZyYXJlZCBjdXJ2ZXMgZGVzdGFiaWxpemVkIHRvZ2V0aGVyIChsb3cgSVItdG8tVmlzaWJsZSByYXRpbykgYWxvbmdzaWRlIGEgbWFzc2l2ZSBOZXV0cmlubyBzcGlrZVx1MjAxNGEgdGV4dGJvb2sgQ29yZS1Db2xsYXBzZSBQcmVjdXJzb3IhJyxcbiAgICB3cm9uZ0V4cGxhbmF0aW9uOlxuICAgICAgJ0NoZWNrIHRoZSBOZXV0cmlubyBEZXRlY3RvciBhbmQgdGhlIEN5YW4gSVIgdHJhY2UhIFVubGlrZSBkdXN0IGV2ZW50cyB3aGVyZSBJbmZyYXJlZCBzdGF5cyBicmlnaHQsIGhlcmUgQk9USCBjdXJ2ZXMgY3Jhc2hlZCBlcnJhdGljYWxseSB3aXRoIGEgaHVnZSBOZXV0cmlubyBzcGlrZVx1MjAxNG1lYW5pbmcgYSB0cnVlIENvcmUtQ29sbGFwc2UgUHJlY3Vyc29yLicsXG4gICAgc2NpZW5jZVRha2Vhd2F5OlxuICAgICAgJzxzdHJvbmc+V2hlbiBXaWxsIEJldGVsZ2V1c2UgQWN0dWFsbHkgRXhwbG9kZT88L3N0cm9uZz4gU2NpZW50aXN0cyBlc3RpbWF0ZSBCZXRlbGdldXNlIHN0aWxsIGhhcyB0ZW5zIG9mIHRob3VzYW5kcyBvZiB5ZWFycyBvZiBmdWVsIGxlZnRcdTIwMTRidXQgd2hlbiBpdCBkb2VzIGdvIHN1cGVybm92YSwgU05FV1MgbmV1dHJpbm8gZGV0ZWN0b3JzIHdpbGwgd2FybiB1cyBob3VycyBpbiBhZHZhbmNlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBkYXRlTGFiZWw6ICdGRUIgMjAyMCBcdTIwMjIgTklHSFQgNSAoQ0xJTUFYKScsXG4gICAgdGl0bGU6ICdUaGUgSGlzdG9yaWMgNjAlIE1pbmltdW0nLFxuICAgIGJyaWVmOlxuICAgICAgJ0JldGVsZ2V1c2UgaGl0cyBpdHMgbG93ZXN0IGJyaWdodG5lc3MgaW4gcmVjb3JkZWQgaGlzdG9yeVx1MjAxNEFORCBhIHJvZ3VlIGludGVyc3RlbGxhciBjbHVtcCBicmllZmx5IHN3ZWVwcyBwYXN0LCB0cnlpbmcgdG8gdHJpY2sgeW91ciBzZW5zb3JzISBTdGF5IHNoYXJwLicsXG4gICAgZGlhZ25vc2lzOiAnZHVzdF9lamVjdGlvbicsXG4gICAgdGFyZ2V0OiB7XG4gICAgICBwdWxzYXRpb25GcmVxOiAxLjY1LFxuICAgICAgZHVzdE9wYWNpdHk6IDkyLFxuICAgICAgaXJUb1Zpc1JhdGlvOiAyLjQsXG4gICAgfSxcbiAgICB2aXNpYmxlTGV2ZWw6IDAuMzIsXG4gICAgaW5mcmFyZWRMZXZlbDogMC45OCxcbiAgICBwdWxzYXRpb25BbXA6IDAuMTIsXG4gICAgaW5zdGFiaWxpdHk6IDAuMDMsXG4gICAgaGFzUm9ndWVDbHVtcDogdHJ1ZSxcbiAgICBjbHVtcElzUHJpbWFyeTogZmFsc2UsXG4gICAgZXJ1cHRpb25TdHJlbmd0aDogMS4wLFxuICAgIG5ldXRyaW5vU3Bpa2U6IGZhbHNlLFxuICAgIGNvbmNlcHQ6IHtcbiAgICAgIGlkOiAnbWl4ZWRfaW50ZXJmZXJlbmNlJyxcbiAgICAgIGtpY2tlcjogJ0ZJTkFMIE9CU0VSVkFUSU9OIFx1MjAyMiBGSUxURVJJTkcgSU5URVJGRVJFTkNFJyxcbiAgICAgIHRpdGxlOiAnU2VwYXJhdGluZyBTaWduYWwgZnJvbSBOb2lzZScsXG4gICAgICBib2R5OlxuICAgICAgICAnRHVyaW5nIEJldGVsZ2V1c2VcXCdzIGhpc3RvcmljIDYwJSBkaW1taW5nIG1pbmltdW0sIHJlYWwgYXN0cm9ub21lcnMgaGF2ZSB0byBzZXBhcmF0ZSB0aGUgbWFpbiBjYXVzZSBmcm9tIGJyaWVmIHBhc3Npbmcgbm9pc2UuIEEgc21hbGwgcm9ndWUgZHVzdCBjbHVtcCB3aWxsIHBlcmlvZGljYWxseSBzd2VlcCBhY3Jvc3MgdGhlIHN0YXIsIGJyaWVmbHkgZGlwcGluZyB0aGUgSVIgdHJhY2VcdTIwMTR3YXRjaCB0aGUgc3RlYWR5IGJhc2VsaW5lIGJldHdlZW4gdHJhbnNpdHMgYW5kIGNoZWNrIHRoZSBOZXV0cmlubyBzZW5zb3IhJyxcbiAgICAgIHJlYWxXb3JsZDpcbiAgICAgICAgJzxzdHJvbmc+UHJvIFRpcDo8L3N0cm9uZz4gRXZlbiB3aGVuIGEgcm9ndWUgY2x1bXAgYnJpZWZseSBwYXNzZXMgYnksIGNoZWNrIHdoZXRoZXIgTmV1dHJpbm9zIGFyZSBub3JtYWwgYW5kIHdoZXRoZXIgdGhlIEluZnJhcmVkIGJhc2VsaW5lIHNuYXBzIHJpZ2h0IGJhY2sgdG8gfjk4JSB3aGlsZSBWaXNpYmxlIHN0YXlzIGRlZXBseSBkaW1tZWQuJyxcbiAgICB9LFxuICAgIGNvcnJlY3RFeHBsYW5hdGlvbjpcbiAgICAgICdNYXN0ZXJmdWwgYXN0cm9ub215ISBZb3Ugc2F3IHJpZ2h0IHRocm91Z2ggdGhlIGJyaWVmIHJvZ3VlIGNsdW1wIGludGVyZmVyZW5jZSwgdmVyaWZpZWQgbm9ybWFsIE5ldXRyaW5vcywgYW5kIGNvbmZpcm1lZCB0aGUgaGlzdG9yaWMgNjAlIG1pbmltdW0gd2FzIG91ciAzcmQgR2lhbnQgRHVzdCBFamVjdGlvbiEnLFxuICAgIHdyb25nRXhwbGFuYXRpb246XG4gICAgICAnVGhhdCBwYXNzaW5nIHJvZ3VlIGNsdW1wIHdhcyBhIHNuZWFreSBkaXN0cmFjdGlvbiEgQmV0d2VlbiBpdHMgYnJpZWYgdHJhbnNpdHMsIEluZnJhcmVkIHNuYXBwZWQgcmlnaHQgYmFjayB0byB+OTglIHdpdGggbm9ybWFsIE5ldXRyaW5vcyBhbmQgYSBtYXNzaXZlIHN1cmZhY2UgZHVzdCB2ZWlsXHUyMDE0Y29uZmlybWluZyBhIEdpYW50IER1c3QgRWplY3Rpb24uJyxcbiAgICBzY2llbmNlVGFrZWF3YXk6XG4gICAgICAnPHN0cm9uZz5DYXNlIENsb3NlZDo8L3N0cm9uZz4gQnkgQXByaWwgMjAyMCwgdGhlIGdpYW50IGR1c3QgY2xvdWQgZGlzcGVyc2VkIGludG8gc3BhY2UgYW5kIEJldGVsZ2V1c2UgYm91bmNlZCBiYWNrIHRvIGl0cyBub3JtYWwgYnJpZ2h0bmVzc1x1MjAxNGdpdmluZyBodW1hbml0eSBhIGZyb250LXJvdyBzZWF0IHRvIGhvdyBzdXBlcmdpYW50cyBzZWVkIHRoZSBnYWxheHkgd2l0aCBzdGFyZHVzdCEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIHRpdGxlOiAnV2VsY29tZSB0byB0aGUgQmV0ZWxnZXVzZSBPYnNlcnZhdG9yeSEnLFxuICAgIGJvZHk6XG4gICAgICAnSW4gMjAxOVx1MjAxMzIwMjAsIHRoZSByZWQgc3VwZXJnaWFudCBCZXRlbGdldXNlIHN1ZGRlbmx5IGRpbW1lZCBieSA2MCUuIFlvdXIgbWlzc2lvbjogZGVjb2RlIDUgbmlnaHRzIG9mIHRlbGVzY29wZSBkYXRhIGFuZCBzZXBhcmF0ZSAzIEdpYW50IER1c3QgRWplY3Rpb25zIGZyb20gZmFsc2UgYWxhcm1zIGFuZCBzdXBlcm5vdmEgd2FybmluZ3MuJyxcbiAgICB0aXA6ICdDbGljayBOZXh0IHRvIHRvdXIgeW91ciBpbnN0cnVtZW50cy4nLFxuICAgIGhpZ2hsaWdodElkOiBudWxsLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICcxLiBXYXRjaCB0aGUgQm9pbGluZyBSZWQgU3VwZXJnaWFudCcsXG4gICAgYm9keTpcbiAgICAgICdPbiB0aGUgbGVmdCBpcyBCZXRlbGdldXNlLiBUaG9zZSBnbG93aW5nIGJsb2JzIGFyZSBFYXJ0aC1vcmJpdC1zaXplZCBjb252ZWN0aW9uIGJ1YmJsZXMhIFlvdSBjYW4gY2xpY2sgdGhlIFZpc2libGUgKFYpIC8gSW5mcmFyZWQgKElSKSB0b2dnbGUgYXQgdGhlIHRvcC1yaWdodCBvZiB0aGUgc3RhciB0byBwZWVrIHN0cmFpZ2h0IHRocm91Z2ggZGFyayBkdXN0IGNsb3Vkcy4nLFxuICAgIHRpcDogJ1RpcDogRHVzdCBoaWRlcyBWaXNpYmxlIGxpZ2h0LCBidXQgSW5mcmFyZWQgc2hpbmVzIHJpZ2h0IHRocm91Z2ghJyxcbiAgICBoaWdobGlnaHRJZDogJ3N0YXItc3RhZ2UnLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICcyLiBSZWFkIHRoZSBPcHRpY3MgV2F2ZSBPc2NpbGxvc2NvcGUnLFxuICAgIGJvZHk6XG4gICAgICAnVGhlIEdvbGQgdHJhY2Ugc2hvd3MgVmlzaWJsZSBMaWdodCBhbmQgdGhlIEN5YW4gdHJhY2Ugc2hvd3MgSW5mcmFyZWQgTGlnaHQuIFdoZW4gZHVzdCBibG9ja3MgdGhlIHN0YXIsIEdvbGQgcGx1bmdlcyB3aGlsZSBDeWFuIHN0YXlzIGhpZ2guIFdoZW4gYSBzdGFyXFwncyBjb3JlIGNvbGxhcHNlcywgQk9USCB0cmFjZXMgY3Jhc2ggd2lsZGx5IHRvZ2V0aGVyLicsXG4gICAgdGlwOiAnV2F0Y2ggaG93IHRoZSBkYXNoZWQgd2hpdGUgbGluZSBtb3ZlcyBhcyB5b3UgdHVuZSB5b3VyIG1vZGVsLicsXG4gICAgaGlnaGxpZ2h0SWQ6ICdjYXJkLXNjb3BlJyxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnMy4gVHVuZSBTbGlkZXJzICYgU3VibWl0IERpYWdub3NpcycsXG4gICAgYm9keTpcbiAgICAgICdTbGlkZSBQdWxzYXRpb24gRnJlcXVlbmN5LCBEdXN0IFZlaWwgT3BhY2l0eSwgYW5kIElSLXRvLVZpc2libGUgUmF0aW8gdW50aWwgdGhlIGRhc2hlZCBtb2RlbCBtYXRjaGVzIHRoZSBsaXZlIHdhdmUgKDgyJSsgU2lnbmFsIExvY2spLiBUaGVuIGNsaWNrIHlvdXIgRXZlbnQgRGlhZ25vc2lzIGJlbG93IHRvIGVhcm4gUHJlY2lzaW9uIEJhZGdlcyEnLFxuICAgIHRpcDogJ1lvdSBhcmUgcmVhZHkgdG8gYmVnaW4gTmlnaHQgMSEnLFxuICAgIGhpZ2hsaWdodElkOiAnY2FyZC1zbGlkZXJzJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBCQURHRV9ERUZTOiBCYWRnZURlZltdID0gW1xuICB7XG4gICAgaWQ6ICdkdXN0X2RldGVjdGl2ZScsXG4gICAgaWNvbjogJ1x1RDgzQ1x1REYyQlx1RkUwRicsXG4gICAgbmFtZTogJ0R1c3QgRGV0ZWN0aXZlJyxcbiAgICBkZXNjOiAnQ29ycmVjdGx5IGlkZW50aWZpZWQgYWxsIDMgR2lhbnQgRHVzdCBFamVjdGlvbiBldmVudHMgd2l0aG91dCBhIGZhbHNlIGFsYXJtLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Bob3RvbWV0cnlfYWNlJyxcbiAgICBpY29uOiAnXHVEODNEXHVEQ0UxJyxcbiAgICBuYW1lOiAnUGhvdG9tZXRyeSBBY2UnLFxuICAgIGRlc2M6ICdBY2hpZXZlZCA5MiUrIGF2ZXJhZ2Ugb3NjaWxsb3Njb3BlIFNpZ25hbCBMb2NrIGFjcm9zcyBhbGwgbmlnaHRzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NsdW1wX3Nwb3R0ZXInLFxuICAgIGljb246ICdcdUQ4M0RcdURFRjBcdUZFMEYnLFxuICAgIG5hbWU6ICdDbHVtcCBTcG90dGVyJyxcbiAgICBkZXNjOiAnQWNjdXJhdGVseSBkZWNvZGVkIGJvdGggUm9ndWUgSW50ZXJzdGVsbGFyIER1c3QgQ2x1bXAgZW5jb3VudGVycy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdXBlcmdpYW50X3NwZWNpYWxpc3QnLFxuICAgIGljb246ICdcdUQ4M0NcdURGMUYnLFxuICAgIG5hbWU6ICdTdXBlcmdpYW50IFNwZWNpYWxpc3QnLFxuICAgIGRlc2M6ICdDb21wbGV0ZWQgYWxsIDUgb2JzZXJ2YXRpb24gbmlnaHRzIHdpdGggMTAwJSBkaWFnbm9zaXMgYWNjdXJhY3kuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBUT09MVElQUzogUmVjb3JkPHN0cmluZywgeyB0aXRsZTogc3RyaW5nOyBib2R5OiBzdHJpbmcgfT4gPSB7XG4gIHZpZXdfdmlzaWJsZToge1xuICAgIHRpdGxlOiAnVmlzaWJsZSBMaWdodCBDYW1lcmEgKFYtQmFuZCknLFxuICAgIGJvZHk6ICdTaG93cyB3aGF0IGh1bWFuIGV5ZXMgYW5kIG9wdGljYWwgdGVsZXNjb3BlcyBzZWUuIERhcmsgc2lsaWNhdGUgZHVzdCBjbG91ZHMgZWFzaWx5IGJsb2NrIHZpc2libGUgc3RhcmxpZ2h0LicsXG4gIH0sXG4gIHZpZXdfaXI6IHtcbiAgICB0aXRsZTogJ0luZnJhcmVkIENhbWVyYSAoSy1CYW5kKScsXG4gICAgYm9keTogJ0RldGVjdHMgbG9uZ2VyIGhlYXQgd2F2ZWxlbmd0aHMgdGhhdCBwYXNzIHJpZ2h0IHRocm91Z2ggZHVzdFx1MjAxNHJldmVhbGluZyB0aGUgZ2xvd2luZyBzdXBlcmdpYW50IGJlaGluZCB0aGUgY2xvdWQhJyxcbiAgfSxcbiAgdmlzaWJsZV9saWdodDoge1xuICAgIHRpdGxlOiAnVmlzaWJsZSBCcmlnaHRuZXNzICglKScsXG4gICAgYm9keTogJ1BlcmNlbnRhZ2Ugb2YgQmV0ZWxnZXVzZVxcJ3Mgbm9ybWFsIHZpc2libGUtbGlnaHQgYnJpZ2h0bmVzcy4gRHJvcHBlZCB0byB+NDAlIGR1cmluZyB0aGUgR3JlYXQgRGltbWluZy4nLFxuICB9LFxuICBpbmZyYXJlZF9saWdodDoge1xuICAgIHRpdGxlOiAnSW5mcmFyZWQgQnJpZ2h0bmVzcyAoJSknLFxuICAgIGJvZHk6ICdMb25nLXdhdmVsZW5ndGggaGVhdCBsaWdodC4gU3RheXMgbmVhciA5NVx1MjAxMzEwNSUgZHVyaW5nIGR1c3QgZWplY3Rpb25zLCBidXQgZHJvcHMgc2hhcnBseSBpbiBhIGNvcmUgY29sbGFwc2UuJyxcbiAgfSxcbiAgdHJhbnNpdF9kcmlmdDoge1xuICAgIHRpdGxlOiAnVHJhbnNpdCBEcmlmdCBUcmFja2VyJyxcbiAgICBib2R5OiAnRGV0ZWN0cyBmb3JlZ3JvdW5kIGludGVyc3RlbGxhciBkdXN0IGNsb3VkcyBkcmlmdGluZyBhY3Jvc3Mgb3VyIGxpbmUgb2Ygc2lnaHQgYmV0d2VlbiBFYXJ0aCBhbmQgQmV0ZWxnZXVzZS4nLFxuICB9LFxuICBuZXV0cmlub19mbHV4OiB7XG4gICAgdGl0bGU6ICdOZXV0cmlubyBGbHV4IERldGVjdG9yJyxcbiAgICBib2R5OiAnVHJhY2tzIGdob3N0LWxpa2UgcGFydGljbGVzIGZyb20gdGhlIHN0YXJcXCdzIGNvcmUuIEEgaHVnZSBzcGlrZSB3YXJucyBvZiBhbiBpbW1pbmVudCBjb3JlLWNvbGxhcHNlIHN1cGVybm92YSEnLFxuICB9LFxuICBvc2NpbGxvc2NvcGU6IHtcbiAgICB0aXRsZTogJ0R1YWwtVHJhY2UgT3B0aWNzIE9zY2lsbG9zY29wZScsXG4gICAgYm9keTogJ1Bsb3RzIGxpdmUgVmlzaWJsZSAoZ29sZCkgYW5kIEluZnJhcmVkIChjeWFuKSBsaWdodCB3YXZlcyBvdmVyIHRpbWUuIE1hdGNoIHRoZSBkYXNoZWQgbW9kZWwgY3VydmVzIHRvIGxvY2sgdGhlIHNpZ25hbC4nLFxuICB9LFxuICBzbGlkZXJfZnJlcToge1xuICAgIHRpdGxlOiAnUHVsc2F0aW9uIEZyZXF1ZW5jeSAoSHopJyxcbiAgICBib2R5OiAnTWF0Y2hlcyBob3cgZmFzdCB0aGUgbGlnaHQgd2F2ZSBvc2NpbGxhdGVzIGR1ZSB0byB0aGUgc3VwZXJnaWFudFxcJ3MgcmFkaWFsIGV4cGFuc2lvbiBhbmQgY29udHJhY3Rpb24uJyxcbiAgfSxcbiAgc2xpZGVyX29wYWNpdHk6IHtcbiAgICB0aXRsZTogJ0R1c3QgVmVpbCBPcGFjaXR5ICglKScsXG4gICAgYm9keTogJ01hdGNoZXMgaG93IGRlZXBseSB0aGUgVmlzaWJsZSBMaWdodCB3YXZlIGRyb3BzIGJlbG93IG5vcm1hbCBicmlnaHRuZXNzLicsXG4gIH0sXG4gIHNsaWRlcl9pcjoge1xuICAgIHRpdGxlOiAnSVItdG8tVmlzaWJsZSBSYXRpbycsXG4gICAgYm9keTogJ0NvbXBhcmVzIEluZnJhcmVkIGhlaWdodCB0byBWaXNpYmxlIGhlaWdodC4gSGlnaCByYXRpbyAoPjEuNlx1MDBENykgPSBkdXN0IGJsb2NraW5nIHZpc2libGUgbGlnaHQ7IGxvdyByYXRpbyAoPDAuOVx1MDBENykgPSBib3RoIGRyb3BwaW5nIHRvZ2V0aGVyIScsXG4gIH0sXG4gIGRpYWdub3Npczoge1xuICAgIHRpdGxlOiAnRXZlbnQgQ2xhc3NpZmljYXRpb24nLFxuICAgIGJvZHk6ICdPbmNlIFNpZ25hbCBMb2NrIHJlYWNoZXMgODIlLCBjaG9vc2Ugd2hldGhlciB0aGUgZGltbWluZyBpcyBhIEdpYW50IER1c3QgRWplY3Rpb24sIGEgUm9ndWUgRHVzdCBDbHVtcCBmYWxzZSBhbGFybSwgb3IgYSBDb3JlLUNvbGxhcHNlIFByZWN1cnNvci4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0VOVFJJRVM6IEFycmF5PHsgdGVybTogc3RyaW5nOyBkZWZpbml0aW9uOiBzdHJpbmcgfT4gPSBbXG4gIHtcbiAgICB0ZXJtOiAnUmVkIFN1cGVyZ2lhbnQnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQW4gZW5vcm1vdXMsIGFnaW5nIHN0YXIgbmVhciB0aGUgZW5kIG9mIGl0cyBsaWZlLiBCZXRlbGdldXNlIGlzIH43MDAgdGltZXMgd2lkZXIgdGhhbiBvdXIgU3VuIGFuZCBnbG93cyBjb29sIGNyaW1zb24tb3JhbmdlLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQ29udmVjdGlvbiBDZWxscycsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdHaWFudCBib2lsaW5nIGJ1YmJsZXMgb2YgaG90IHBsYXNtYSByaXNpbmcgZnJvbSBpbnNpZGUgYSBzdGFyLCBjb29saW5nIGF0IHRoZSBzdXJmYWNlLCBhbmQgc2lua2luZyBiYWNrIGRvd24uIE9uIEJldGVsZ2V1c2UsIG9uZSBidWJibGUgY2FuIGJlIGFzIHdpZGUgYXMgRWFydGhcXCdzIG9yYml0IScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnVmlzaWJsZSB2cy4gSW5mcmFyZWQgTGlnaHQnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnVmlzaWJsZSBsaWdodCBoYXMgc2hvcnRlciB3YXZlcyB0aGF0IHNjYXR0ZXIgb2ZmIHRpbnkgZHVzdCBncmFpbnMuIEluZnJhcmVkIGxpZ2h0IGhhcyBsb25nZXIgd2F2ZXMgdGhhdCBzbGlwIHJpZ2h0IHRocm91Z2ggZHVzdCBjbG91ZHMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSYWRpYWwgUHVsc2F0aW9uJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSByaHl0aG1pYyBicmVhdGhpbmcgb2YgYSBnaWFudCBzdGFyIGFzIGl0cyBvdXRlciBsYXllcnMgc2xvd2x5IGV4cGFuZCBhbmQgY29udHJhY3Qgb3ZlciBodW5kcmVkcyBvZiBkYXlzLCBjaGFuZ2luZyBpdHMgYnJpZ2h0bmVzcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1JvZ3VlIEludGVyc3RlbGxhciBEdXN0IENsdW1wJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgZHJpZnRpbmcgcGF0Y2ggb2YgY29sZCBjb3NtaWMgZHVzdCBmbG9hdGluZyBpbiBzcGFjZSBiZXR3ZWVuIEVhcnRoIGFuZCBhIHN0YXIsIHdoaWNoIGNhbiBicmllZmx5IGRpbSBzdGFybGlnaHQgYW5kIGNhdXNlIGZhbHNlIGFsYXJtcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0NvcmUtQ29sbGFwc2UgU3VwZXJub3ZhICYgTmV1dHJpbm9zJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1doZW4gYSBtYXNzaXZlIHN0YXJcXCdzIGNvcmUgY29sbGFwc2VzIHVuZGVyIGdyYXZpdHksIGl0IGJsYXN0cyBvdXQgYSBzdWRkZW4gZmxvb2Qgb2YgdGlueSBwYXJ0aWNsZXMgY2FsbGVkIG5ldXRyaW5vcyBob3VycyBiZWZvcmUgdGhlIHN0YXIgZXhwbG9kZXMuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUgeyBPYnNlcnZhdGlvbk5pZ2h0LCBUZWxlbWV0cnlQYXJhbXMgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTGl2ZVRlbGVtZXRyeVJlYWRpbmcge1xuICB2aXNpYmxlUGN0OiBudW1iZXI7XG4gIGluZnJhcmVkUGN0OiBudW1iZXI7XG4gIGxvY2tQZXJjZW50OiBudW1iZXI7XG4gIGNsdW1wQWN0aXZlOiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgT3NjaWxsb3Njb3BlUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSAxO1xuICBwcml2YXRlIGhlaWdodCA9IDE7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNvbnRleHQgZm9yIG9zY2lsbG9zY29wZSBjYW52YXMnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHJlY3Qud2lkdGgpKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQpKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy53aWR0aCAqIGRwcikpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiBkcHIpKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgLyoqXG4gICAqIENvbXB1dGVzIGhvdyBjbG9zZWx5IHRoZSBwbGF5ZXIncyBzbGlkZXIgbW9kZWwgbWF0Y2hlcyB0aGUgYWN0aXZlIG5pZ2h0J3MgdHJ1ZSB3YXZlZm9ybS5cbiAgICovXG4gIHB1YmxpYyBjb21wdXRlTG9ja1BlcmNlbnQobmlnaHQ6IE9ic2VydmF0aW9uTmlnaHQsIHBsYXllcjogVGVsZW1ldHJ5UGFyYW1zKTogbnVtYmVyIHtcbiAgICBjb25zdCBmcmVxRXJyID0gTWF0aC5hYnMocGxheWVyLnB1bHNhdGlvbkZyZXEgLSBuaWdodC50YXJnZXQucHVsc2F0aW9uRnJlcSkgLyAxLjM7XG4gICAgY29uc3Qgb3BFcnIgPSBNYXRoLmFicyhwbGF5ZXIuZHVzdE9wYWNpdHkgLSBuaWdodC50YXJnZXQuZHVzdE9wYWNpdHkpIC8gNTI7XG4gICAgY29uc3QgaXJFcnIgPSBNYXRoLmFicyhwbGF5ZXIuaXJUb1Zpc1JhdGlvIC0gbmlnaHQudGFyZ2V0LmlyVG9WaXNSYXRpbykgLyAxLjE1O1xuICAgIGNvbnN0IHdlaWdodGVkRXJyID0gZnJlcUVyciAqIDAuMzQgKyBvcEVyciAqIDAuMzMgKyBpckVyciAqIDAuMzM7XG4gICAgY29uc3Qgc2NvcmUgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKDEgLSB3ZWlnaHRlZEVycikgKiAxMDApKSk7XG4gICAgcmV0dXJuIHNjb3JlO1xuICB9XG5cbiAgcHJpdmF0ZSBzYW1wbGVMaXZlQ3VydmUoXG4gICAgdDogbnVtYmVyLFxuICAgIG5pZ2h0OiBPYnNlcnZhdGlvbk5pZ2h0LFxuICAgIGNsdW1wRGlwOiBudW1iZXIsXG4gICk6IHsgdmlzOiBudW1iZXI7IGlyOiBudW1iZXIgfSB7XG4gICAgY29uc3Qgb21lZ2EgPSBuaWdodC50YXJnZXQucHVsc2F0aW9uRnJlcSAqIE1hdGguUEkgKiAxLjQ1O1xuICAgIGNvbnN0IHdhdmUgPSBNYXRoLnNpbih0ICogb21lZ2EpO1xuICAgIGNvbnN0IGhhcm1vbmljID0gMC4yNSAqIE1hdGguc2luKHQgKiBvbWVnYSAqIDIuMCArIDAuNyk7XG4gICAgY29uc3QgY2hhb3MgPVxuICAgICAgbmlnaHQuaW5zdGFiaWxpdHkgPiAwLjA1XG4gICAgICAgID8gKE1hdGguc2luKHQgKiAxNy4zKSAqIDAuNTUgKyBNYXRoLmNvcyh0ICogMjkuMSkgKiAwLjQ1KSAqIG5pZ2h0Lmluc3RhYmlsaXR5XG4gICAgICAgIDogMDtcblxuICAgIC8vIFZpc2libGUgbGlnaHQgZHJvcHMgc3Ryb25nbHkgd2l0aCBkdXN0IG9wYWNpdHkgKyBjbHVtcCBkaXBcbiAgICBjb25zdCB2aXNCYXNlID0gMSAtIChuaWdodC50YXJnZXQuZHVzdE9wYWNpdHkgLyAxMDApICogMC43NDtcbiAgICBjb25zdCB2aXMgPSBNYXRoLm1heChcbiAgICAgIDAuMDgsXG4gICAgICBNYXRoLm1pbigxLjE4LCB2aXNCYXNlICsgKHdhdmUgKyBoYXJtb25pYykgKiBuaWdodC5wdWxzYXRpb25BbXAgKyBjaGFvcyAtIGNsdW1wRGlwICogMC4yNCksXG4gICAgKTtcblxuICAgIC8vIEluZnJhcmVkIGxpZ2h0IGZvbGxvd3MgSVItdG8tVmlzaWJsZSByYXRpbyAoaGlnaCBkdXJpbmcgZHVzdCwgbG93IGR1cmluZyBjb3JlIGNvbGxhcHNlKVxuICAgIGNvbnN0IGlyQmFzZSA9IE1hdGgubWF4KDAuMTgsIE1hdGgubWluKDEuMTIsIHZpc0Jhc2UgKiBuaWdodC50YXJnZXQuaXJUb1Zpc1JhdGlvKSk7XG4gICAgY29uc3QgaXIgPSBNYXRoLm1heChcbiAgICAgIDAuMDgsXG4gICAgICBNYXRoLm1pbigxLjE4LCBpckJhc2UgKyB3YXZlICogbmlnaHQucHVsc2F0aW9uQW1wICogMC43MiArIGNoYW9zICogMS4xNSAtIGNsdW1wRGlwICogMC4yNiksXG4gICAgKTtcblxuICAgIHJldHVybiB7IHZpcywgaXIgfTtcbiAgfVxuXG4gIHByaXZhdGUgc2FtcGxlTW9kZWxDdXJ2ZShcbiAgICB0OiBudW1iZXIsXG4gICAgcGxheWVyOiBUZWxlbWV0cnlQYXJhbXMsXG4gICAgbmlnaHQ6IE9ic2VydmF0aW9uTmlnaHQsXG4gICk6IHsgdmlzOiBudW1iZXI7IGlyOiBudW1iZXIgfSB7XG4gICAgY29uc3Qgb21lZ2EgPSBwbGF5ZXIucHVsc2F0aW9uRnJlcSAqIE1hdGguUEkgKiAxLjQ1O1xuICAgIGNvbnN0IHdhdmUgPSBNYXRoLnNpbih0ICogb21lZ2EpO1xuICAgIGNvbnN0IGhhcm1vbmljID0gMC4yNSAqIE1hdGguc2luKHQgKiBvbWVnYSAqIDIuMCArIDAuNyk7XG5cbiAgICBjb25zdCB2aXNCYXNlID0gMSAtIChwbGF5ZXIuZHVzdE9wYWNpdHkgLyAxMDApICogMC43NDtcbiAgICBjb25zdCB2aXMgPSBNYXRoLm1heCgwLjA4LCBNYXRoLm1pbigxLjE4LCB2aXNCYXNlICsgKHdhdmUgKyBoYXJtb25pYykgKiBuaWdodC5wdWxzYXRpb25BbXApKTtcbiAgICBjb25zdCBpckJhc2UgPSBNYXRoLm1heCgwLjE4LCBNYXRoLm1pbigxLjEyLCB2aXNCYXNlICogcGxheWVyLmlyVG9WaXNSYXRpbykpO1xuICAgIGNvbnN0IGlyID0gTWF0aC5tYXgoMC4wOCwgTWF0aC5taW4oMS4xOCwgaXJCYXNlICsgd2F2ZSAqIG5pZ2h0LnB1bHNhdGlvbkFtcCAqIDAuNzIpKTtcblxuICAgIHJldHVybiB7IHZpcywgaXIgfTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoXG4gICAgdGltZTogbnVtYmVyLFxuICAgIG5pZ2h0OiBPYnNlcnZhdGlvbk5pZ2h0LFxuICAgIHBsYXllcjogVGVsZW1ldHJ5UGFyYW1zLFxuICAgIGNsdW1wUHJvZ3Jlc3M6IG51bWJlcixcbiAgKTogTGl2ZVRlbGVtZXRyeVJlYWRpbmcge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcbiAgICBjb25zdCBwYWRMID0gMzQ7XG4gICAgY29uc3QgcGFkUiA9IDEwO1xuICAgIGNvbnN0IHBhZFQgPSAxMjtcbiAgICBjb25zdCBwYWRCID0gMTQ7XG4gICAgY29uc3QgcGxvdFcgPSBNYXRoLm1heCgxMCwgdyAtIHBhZEwgLSBwYWRSKTtcbiAgICBjb25zdCBwbG90SCA9IE1hdGgubWF4KDEwLCBoIC0gcGFkVCAtIHBhZEIpO1xuXG4gICAgLy8gQ2xlYXIgcGhvc3Bob3Igc2NyZWVuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDYwYTE0JztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBHcmF0aWN1bGUgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAyMzIsIDI1NSwgMC4xMSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHJvd3MgPSA0O1xuICAgIGNvbnN0IGNvbHMgPSA4O1xuICAgIGZvciAobGV0IHIgPSAwOyByIDw9IHJvd3M7IHIrKykge1xuICAgICAgY29uc3QgeSA9IHBhZFQgKyAocGxvdEggKiByKSAvIHJvd3M7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHBhZEwsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh3IC0gcGFkUiwgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IGMgPSAwOyBjIDw9IGNvbHM7IGMrKykge1xuICAgICAgY29uc3QgeCA9IHBhZEwgKyAocGxvdFcgKiBjKSAvIGNvbHM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIHBhZFQpO1xuICAgICAgY3R4LmxpbmVUbyh4LCBoIC0gcGFkQik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gWS1heGlzIGJyaWdodG5lc3MgbGFiZWxzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE2NiwgMTgwLCAyMTIsIDAuNzgpJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGNvbnN0IHRpY2tzID0gW1xuICAgICAgeyB2YWw6IDEuMiwgbGFiZWw6ICcxMjAlJyB9LFxuICAgICAgeyB2YWw6IDAuOCwgbGFiZWw6ICc4MCUnIH0sXG4gICAgICB7IHZhbDogMC40LCBsYWJlbDogJzQwJScgfSxcbiAgICAgIHsgdmFsOiAwLjAsIGxhYmVsOiAnMCUnIH0sXG4gICAgXTtcbiAgICBjb25zdCB0b1kgPSAodjogbnVtYmVyKTogbnVtYmVyID0+IHBhZFQgKyBwbG90SCAqICgxIC0gdiAvIDEuMjUpO1xuICAgIGZvciAoY29uc3QgdGsgb2YgdGlja3MpIHtcbiAgICAgIGN0eC5maWxsVGV4dCh0ay5sYWJlbCwgcGFkTCAtIDUsIHRvWSh0ay52YWwpKTtcbiAgICB9XG5cbiAgICAvLyBDbHVtcCBkaXAgZW52ZWxvcGUgd2hlbiByb2d1ZSBjbHVtcCB0cmFuc2l0cyBuZWFyIGNlbnRlciBvZiBzdGFyXG4gICAgY29uc3QgY2x1bXBEaXN0ID0gTWF0aC5hYnMoY2x1bXBQcm9ncmVzcyAtIDAuNSk7XG4gICAgY29uc3QgY2x1bXBBY3RpdmUgPSBuaWdodC5oYXNSb2d1ZUNsdW1wICYmIGNsdW1wRGlzdCA8IDAuMjg7XG4gICAgY29uc3QgY2x1bXBEaXBOb3cgPVxuICAgICAgbmlnaHQuaGFzUm9ndWVDbHVtcCAmJiAhbmlnaHQuY2x1bXBJc1ByaW1hcnkgJiYgY2x1bXBEaXN0IDwgMC4zMlxuICAgICAgICA/IE1hdGguY29zKChjbHVtcERpc3QgLyAwLjMyKSAqIChNYXRoLlBJIC8gMikpXG4gICAgICAgIDogMDtcblxuICAgIGNvbnN0IGxvY2tQZXJjZW50ID0gdGhpcy5jb21wdXRlTG9ja1BlcmNlbnQobmlnaHQsIHBsYXllcik7XG4gICAgY29uc3Qgc2FtcGxlcyA9IDk2O1xuICAgIGNvbnN0IHdpbmRvd1NlYyA9IDQuMjtcblxuICAgIC8vIEhlbHBlciB0byBkcmF3IGEgY3VydmVcbiAgICBjb25zdCBkcmF3VHJhY2UgPSAoXG4gICAgICBmbjogKHQ6IG51bWJlcikgPT4gbnVtYmVyLFxuICAgICAgY29sb3I6IHN0cmluZyxcbiAgICAgIGxpbmVXaWR0aDogbnVtYmVyLFxuICAgICAgZGFzaGVkOiBib29sZWFuLFxuICAgICAgZ2xvdzogYm9vbGVhbixcbiAgICApOiB2b2lkID0+IHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBsaW5lV2lkdGg7XG4gICAgICBpZiAoZGFzaGVkKSBjdHguc2V0TGluZURhc2goWzYsIDVdKTtcbiAgICAgIGlmIChnbG93KSB7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDc7XG4gICAgICB9XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzYW1wbGVzOyBpKyspIHtcbiAgICAgICAgY29uc3QgZnJhYyA9IGkgLyBzYW1wbGVzO1xuICAgICAgICBjb25zdCB4ID0gcGFkTCArIGZyYWMgKiBwbG90VztcbiAgICAgICAgY29uc3Qgc2FtcGxlVCA9IHRpbWUgLSAoMSAtIGZyYWMpICogd2luZG93U2VjO1xuICAgICAgICBjb25zdCB5ID0gdG9ZKGZuKHNhbXBsZVQpKTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfTtcblxuICAgIC8vIExpdmUgVmlzaWJsZSAoR29sZCkgJiBMaXZlIEluZnJhcmVkIChDeWFuKVxuICAgIGRyYXdUcmFjZShcbiAgICAgICh0KSA9PiB0aGlzLnNhbXBsZUxpdmVDdXJ2ZSh0LCBuaWdodCwgY2x1bXBEaXBOb3cpLnZpcyxcbiAgICAgICcjZmZiZTNiJyxcbiAgICAgIDIuNCxcbiAgICAgIGZhbHNlLFxuICAgICAgdHJ1ZSxcbiAgICApO1xuICAgIGRyYXdUcmFjZShcbiAgICAgICh0KSA9PiB0aGlzLnNhbXBsZUxpdmVDdXJ2ZSh0LCBuaWdodCwgY2x1bXBEaXBOb3cpLmlyLFxuICAgICAgJyMzOGU4ZmYnLFxuICAgICAgMi40LFxuICAgICAgZmFsc2UsXG4gICAgICB0cnVlLFxuICAgICk7XG5cbiAgICAvLyBQbGF5ZXIgRGFzaGVkIE1vZGVsIFRyYWNlcyAoVmlzaWJsZSAmIEluZnJhcmVkKVxuICAgIGNvbnN0IG1vZGVsQ29sb3JWaXMgPSBsb2NrUGVyY2VudCA+PSA4MiA/ICdyZ2JhKDU2LCAyNDIsIDE1NiwgMC45MiknIDogJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC43OCknO1xuICAgIGNvbnN0IG1vZGVsQ29sb3JJciA9IGxvY2tQZXJjZW50ID49IDgyID8gJ3JnYmEoNTYsIDI0MiwgMTU2LCAwLjkyKScgOiAncmdiYSgyMTAsIDI0OCwgMjU1LCAwLjc4KSc7XG4gICAgZHJhd1RyYWNlKCh0KSA9PiB0aGlzLnNhbXBsZU1vZGVsQ3VydmUodCwgcGxheWVyLCBuaWdodCkudmlzLCBtb2RlbENvbG9yVmlzLCAxLjgsIHRydWUsIGZhbHNlKTtcbiAgICBkcmF3VHJhY2UoKHQpID0+IHRoaXMuc2FtcGxlTW9kZWxDdXJ2ZSh0LCBwbGF5ZXIsIG5pZ2h0KS5pciwgbW9kZWxDb2xvcklyLCAxLjgsIHRydWUsIGZhbHNlKTtcblxuICAgIC8vIFNpZ25hbCBMb2NrIGJvcmRlciBmbGFzaCB3aGVuIGxvY2tlZFxuICAgIGlmIChsb2NrUGVyY2VudCA+PSA4Mikge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDI0MiwgMTU2LCAwLjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnN0cm9rZVJlY3QoMSwgMSwgdyAtIDIsIGggLSAyKTtcbiAgICB9XG5cbiAgICBjb25zdCBsYXRlc3QgPSB0aGlzLnNhbXBsZUxpdmVDdXJ2ZSh0aW1lLCBuaWdodCwgY2x1bXBEaXBOb3cpO1xuICAgIHJldHVybiB7XG4gICAgICB2aXNpYmxlUGN0OiBNYXRoLnJvdW5kKGxhdGVzdC52aXMgKiAxMDApLFxuICAgICAgaW5mcmFyZWRQY3Q6IE1hdGgucm91bmQobGF0ZXN0LmlyICogMTAwKSxcbiAgICAgIGxvY2tQZXJjZW50LFxuICAgICAgY2x1bXBBY3RpdmUsXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQmFuZFZpZXcsIE9ic2VydmF0aW9uTmlnaHQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBCZ1N0YXIge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICB0d2lua2xlU3BlZWQ6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgdGludDogc3RyaW5nO1xufVxuXG5pbnRlcmZhY2UgQ29udmVjdGlvbkNlbGwge1xuICBhbmdsZTogbnVtYmVyO1xuICBkaXN0OiBudW1iZXI7XG4gIGJhc2VSYWRpdXM6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgaGVhdDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRHVzdFB1ZmYge1xuICBhbmdsZTogbnVtYmVyO1xuICBkaXN0OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFN0YXJDYW52YXNSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB3aWR0aCA9IDE7XG4gIHByaXZhdGUgaGVpZ2h0ID0gMTtcbiAgcHJpdmF0ZSBiZ1N0YXJzOiBCZ1N0YXJbXSA9IFtdO1xuICBwcml2YXRlIGNlbGxzOiBDb252ZWN0aW9uQ2VsbFtdID0gW107XG4gIHByaXZhdGUgZHVzdFB1ZmZzOiBEdXN0UHVmZltdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNvbnRleHQgZm9yIHN0YXIgY2FudmFzJyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuaW5pdFByb2NlZHVyYWxEYXRhKCk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFByb2NlZHVyYWxEYXRhKCk6IHZvaWQge1xuICAgIC8vIERldGVybWluaXN0aWMgcHNldWRvLXJhbmRvbSBnZW5lcmF0b3IgZm9yIHN0YWJsZSBzdGFyZmllbGQgJiBjb252ZWN0aW9uIGxheW91dFxuICAgIGxldCBzZWVkID0gMTI1MTIwMTk7XG4gICAgY29uc3QgcmFuZCA9ICgpOiBudW1iZXIgPT4ge1xuICAgICAgc2VlZCA9IChzZWVkICogMTY2NDUyNSArIDEwMTM5MDQyMjMpICUgNDI5NDk2NzI5NjtcbiAgICAgIHJldHVybiBzZWVkIC8gNDI5NDk2NzI5NjtcbiAgICB9O1xuXG4gICAgY29uc3QgdGludHMgPSBbJyNmZmZmZmYnLCAnI2NmZTRmZicsICcjZmZlNGM0JywgJyNmZmQwZDgnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDExMDsgaSsrKSB7XG4gICAgICB0aGlzLmJnU3RhcnMucHVzaCh7XG4gICAgICAgIHg6IHJhbmQoKSxcbiAgICAgICAgeTogcmFuZCgpLFxuICAgICAgICByOiAwLjYgKyByYW5kKCkgKiAxLjUsXG4gICAgICAgIGFscGhhOiAwLjI1ICsgcmFuZCgpICogMC43LFxuICAgICAgICB0d2lua2xlU3BlZWQ6IDAuOCArIHJhbmQoKSAqIDIuNCxcbiAgICAgICAgcGhhc2U6IHJhbmQoKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB0aW50OiB0aW50c1tNYXRoLmZsb29yKHJhbmQoKSAqIHRpbnRzLmxlbmd0aCldLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gMjYgYm9pbGluZyBjb252ZWN0aW9uIGNlbGxzIGFjcm9zcyB0aGUgc3RlbGxhciBkaXNrXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNjsgaSsrKSB7XG4gICAgICBjb25zdCByaW5nID0gTWF0aC5zcXJ0KHJhbmQoKSk7XG4gICAgICB0aGlzLmNlbGxzLnB1c2goe1xuICAgICAgICBhbmdsZTogcmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGRpc3Q6IHJpbmcgKiAwLjc2LFxuICAgICAgICBiYXNlUmFkaXVzOiAwLjE2ICsgcmFuZCgpICogMC4xNCxcbiAgICAgICAgcGhhc2U6IHJhbmQoKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBzcGVlZDogMC42NSArIHJhbmQoKSAqIDAuOSxcbiAgICAgICAgaGVhdDogMC41NSArIHJhbmQoKSAqIDAuNDUsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBTaWxpY2F0ZSBkdXN0IHZlaWwgcHVmZnMgYmlsbG93aW5nIGFjcm9zcyB0aGUgc291dGhlcm4vZXF1YXRvcmlhbCBmYWNlXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxODsgaSsrKSB7XG4gICAgICB0aGlzLmR1c3RQdWZmcy5wdXNoKHtcbiAgICAgICAgYW5nbGU6IDAuMzUgKyByYW5kKCkgKiAyLjQsIC8vIGNvbmNlbnRyYXRlZCBvbiBsb3dlci9zb3V0aGVybiBoZW1pc3BoZXJlXG4gICAgICAgIGRpc3Q6IDAuMTIgKyByYW5kKCkgKiAwLjcyLFxuICAgICAgICByOiAwLjIyICsgcmFuZCgpICogMC4yNCxcbiAgICAgICAgc3BlZWQ6IDAuMzUgKyByYW5kKCkgKiAwLjQ1LFxuICAgICAgICBwaGFzZTogcmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihyZWN0LndpZHRoKSk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHJlY3QuaGVpZ2h0KSk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMud2lkdGggKiBkcHIpKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogZHByKSk7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoXG4gICAgdGltZTogbnVtYmVyLFxuICAgIG5pZ2h0OiBPYnNlcnZhdGlvbk5pZ2h0LFxuICAgIGJhbmRWaWV3OiBCYW5kVmlldyxcbiAgICBjbHVtcFByb2dyZXNzOiBudW1iZXIsIC8vIC0wLjQgdG8gMS40LCBhY3RpdmUgd2hlbiBpbiBbMCwgMV1cbiAgICBkcmlmdFRvb2xVbmxvY2tlZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuXG4gICAgLy8gMS4gRGVlcCBzcGFjZSBncmFkaWVudCBiYWNrZHJvcFxuICAgIGNvbnN0IGJnR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC41LCBoICogMC41MiwgMjAsIHcgKiAwLjUsIGggKiAwLjUyLCBNYXRoLm1heCh3LCBoKSAqIDAuNzgpO1xuICAgIGlmIChiYW5kVmlldyA9PT0gJ2luZnJhcmVkJykge1xuICAgICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzBjMWMzMCcpO1xuICAgICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLjU1LCAnIzA3MGUxZCcpO1xuICAgICAgYmdHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzA0MDYwZCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAsICcjMWUwYTE0Jyk7XG4gICAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJyMwYjBhMTgnKTtcbiAgICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwNTA2MGUnKTtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyAyLiBUd2lua2xpbmcgZGVlcCBzcGFjZSBzdGFyZmllbGRcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5iZ1N0YXJzKSB7XG4gICAgICBjb25zdCB0dyA9IDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGltZSAqIHMudHdpbmtsZVNwZWVkICsgcy5waGFzZSk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBzLmFscGhhICogdHc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcy50aW50O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzLnggKiB3LCBzLnkgKiBoLCBzLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICAvLyBTdGFyIGNlbnRlciAmIGJhc2UgcmFkaXVzXG4gICAgY29uc3QgY3ggPSB3ICogMC41O1xuICAgIGNvbnN0IGN5ID0gaCAqIDAuNTM7XG4gICAgY29uc3QgYmFzZVIgPSBNYXRoLm1heCg1NCwgTWF0aC5taW4odywgaCkgKiAwLjI3KTtcblxuICAgIC8vIFJhZGlhbCBwdWxzYXRpb24gYnJlYXRoaW5nICsgb3B0aW9uYWwgY29yZS1jb2xsYXBzZSBpbnN0YWJpbGl0eVxuICAgIGNvbnN0IHB1bHNlV2F2ZSA9IE1hdGguc2luKHRpbWUgKiBuaWdodC50YXJnZXQucHVsc2F0aW9uRnJlcSAqIDIuMSk7XG4gICAgY29uc3Qgaml0dGVyID1cbiAgICAgIG5pZ2h0Lmluc3RhYmlsaXR5ID4gMC4wOFxuICAgICAgICA/IChNYXRoLnNpbih0aW1lICogMTMuNykgKiAwLjUgKyBNYXRoLmNvcyh0aW1lICogMjEuMykgKiAwLjUpICogbmlnaHQuaW5zdGFiaWxpdHkgKiAwLjE0XG4gICAgICAgIDogMDtcbiAgICBjb25zdCBzdGFyUiA9IGJhc2VSICogKDEgKyBwdWxzZVdhdmUgKiBuaWdodC5wdWxzYXRpb25BbXAgKiAwLjMyICsgaml0dGVyKTtcblxuICAgIC8vIDMuIE91dGVyIGZpZXJ5IGNvcm9uYSAvIGF0bW9zcGhlcmljIGdsb3dcbiAgICBjb25zdCBjb3JvbmFSID0gc3RhclIgKiAxLjg1O1xuICAgIGNvbnN0IGNvcm9uYUdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCBzdGFyUiAqIDAuNzUsIGN4LCBjeSwgY29yb25hUik7XG4gICAgaWYgKGJhbmRWaWV3ID09PSAnaW5mcmFyZWQnKSB7XG4gICAgICBjb3JvbmFHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1NiwgMjMyLCAyNTUsIDAuNDUpJyk7XG4gICAgICBjb3JvbmFHcmFkLmFkZENvbG9yU3RvcCgwLjQ1LCAncmdiYSgzMCwgMTMwLCAyMjAsIDAuMTYpJyk7XG4gICAgICBjb3JvbmFHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxMCwgMzAsIDYwLCAwKScpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb3JvbmFHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDExMCwgNDUsIDAuNSknKTtcbiAgICAgIGNvcm9uYUdyYWQuYWRkQ29sb3JTdG9wKDAuNDUsICdyZ2JhKDIxNSwgNDIsIDUyLCAwLjE4KScpO1xuICAgICAgY29yb25hR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoODAsIDEwLCAyMCwgMCknKTtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvcm9uYUdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCBjb3JvbmFSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIDQuIENvcmUtY29sbGFwc2Ugc2hvY2t3YXZlICYgbmV1dHJpbm8gYnVyc3QgcmluZ3NcbiAgICBpZiAobmlnaHQubmV1dHJpbm9TcGlrZSkge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgICAgY29uc3QgcGhhc2UgPSAodGltZSAqIDAuNzUgKyBpICogMC4zMykgJSAxO1xuICAgICAgICBjb25zdCByaW5nUiA9IHN0YXJSICogKDAuOTUgKyBwaGFzZSAqIDEuMTUpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg5NiwgMjM1LCAyNTUsICR7KDEgLSBwaGFzZSkgKiAwLjU1fSlgO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoY3gsIGN5LCByaW5nUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNS4gU3RhciBwaG90b3NwaGVyZSBkaXNrIChjbGlwcGVkKVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCBzdGFyUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICAvLyBCYXNlIGNyaW1zb24gb3IgSVIgcGhvdG9zcGhlcmUgZ3JhZGllbnRcbiAgICBjb25zdCBkaXNrR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCAtIHN0YXJSICogMC4xNSwgY3kgLSBzdGFyUiAqIDAuMTUsIHN0YXJSICogMC4xLCBjeCwgY3ksIHN0YXJSKTtcbiAgICBpZiAoYmFuZFZpZXcgPT09ICdpbmZyYXJlZCcpIHtcbiAgICAgIGRpc2tHcmFkLmFkZENvbG9yU3RvcCgwLCAnI2U2ZmZmZicpO1xuICAgICAgZGlza0dyYWQuYWRkQ29sb3JTdG9wKDAuNDgsICcjMzhkNmY1Jyk7XG4gICAgICBkaXNrR3JhZC5hZGRDb2xvclN0b3AoMC44NCwgJyMxNDYyOWMnKTtcbiAgICAgIGRpc2tHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzA4Mjc0YScpO1xuICAgIH0gZWxzZSB7XG4gICAgICBkaXNrR3JhZC5hZGRDb2xvclN0b3AoMCwgJyNmZjhlM2MnKTtcbiAgICAgIGRpc2tHcmFkLmFkZENvbG9yU3RvcCgwLjQ1LCAnI2RmMzQyYycpO1xuICAgICAgZGlza0dyYWQuYWRkQ29sb3JTdG9wKDAuODIsICcjOGUxMzFlJyk7XG4gICAgICBkaXNrR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMzZDA2MGUnKTtcbiAgICB9XG4gICAgY3R4LmZpbGxTdHlsZSA9IGRpc2tHcmFkO1xuICAgIGN0eC5maWxsUmVjdChjeCAtIHN0YXJSLCBjeSAtIHN0YXJSLCBzdGFyUiAqIDIsIHN0YXJSICogMik7XG5cbiAgICAvLyA2LiBBbmltYXRlZCBib2lsaW5nIEVhcnRoLW9yYml0LXNpemVkIGNvbnZlY3Rpb24gY2VsbHNcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jZWxscykge1xuICAgICAgY29uc3QgZHJpZnRBbmdsZSA9IGMuYW5nbGUgKyBNYXRoLnNpbih0aW1lICogMC4yNSArIGMucGhhc2UpICogMC4xNDtcbiAgICAgIGNvbnN0IGNlbGxYID0gY3ggKyBNYXRoLmNvcyhkcmlmdEFuZ2xlKSAqIGMuZGlzdCAqIHN0YXJSO1xuICAgICAgY29uc3QgY2VsbFkgPSBjeSArIE1hdGguc2luKGRyaWZ0QW5nbGUpICogYy5kaXN0ICogc3RhclI7XG4gICAgICBjb25zdCBib2lsID0gMC44MiArIDAuMjYgKiBNYXRoLnNpbih0aW1lICogYy5zcGVlZCArIGMucGhhc2UpO1xuICAgICAgY29uc3QgY3IgPSBjLmJhc2VSYWRpdXMgKiBzdGFyUiAqIGJvaWw7XG5cbiAgICAgIGNvbnN0IGNlbGxHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGNlbGxYLCBjZWxsWSwgY3IgKiAwLjA4LCBjZWxsWCwgY2VsbFksIGNyKTtcbiAgICAgIGlmIChiYW5kVmlldyA9PT0gJ2luZnJhcmVkJykge1xuICAgICAgICBjZWxsR3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjU1LCAyNTUsIDI1NSwgJHswLjcyICogYy5oZWF0fSlgKTtcbiAgICAgICAgY2VsbEdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsIGByZ2JhKDkyLCAyMzgsIDI1NSwgJHswLjQyICogYy5oZWF0fSlgKTtcbiAgICAgICAgY2VsbEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDgsIDM1LCA3MiwgMCknKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNlbGxHcmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNTUsIDIzMiwgMTM4LCAkezAuODQgKiBjLmhlYXR9KWApO1xuICAgICAgICBjZWxsR3JhZC5hZGRDb2xvclN0b3AoMC41LCBgcmdiYSgyNTUsIDExOCwgMzgsICR7MC41MiAqIGMuaGVhdH0pYCk7XG4gICAgICAgIGNlbGxHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg5MiwgMTAsIDE4LCAwKScpO1xuICAgICAgfVxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNlbGxHcmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjZWxsWCwgY2VsbFksIGNyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIDcuIEdpYW50IER1c3QgRWplY3Rpb24gdmVpbCBiaWxsb3dpbmcgYWNyb3NzIHRoZSBzb3V0aGVybiBoZW1pc3BoZXJlXG4gICAgaWYgKG5pZ2h0LmVydXB0aW9uU3RyZW5ndGggPiAwLjI1ICYmIG5pZ2h0LmRpYWdub3NpcyA9PT0gJ2R1c3RfZWplY3Rpb24nKSB7XG4gICAgICAvLyBJbiBJbmZyYXJlZCB2aWV3LCBkdXN0IGlzIG1vc3RseSB0cmFuc3BhcmVudCAoa2V5IHNjaWVudGlmaWMgbGVzc29uISlcbiAgICAgIGNvbnN0IHZlaWxBbHBoYSA9IGJhbmRWaWV3ID09PSAnaW5mcmFyZWQnID8gMC4xNiAqIG5pZ2h0LmVydXB0aW9uU3RyZW5ndGggOiAwLjg2ICogbmlnaHQuZXJ1cHRpb25TdHJlbmd0aDtcbiAgICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmR1c3RQdWZmcykge1xuICAgICAgICBjb25zdCBweCA9IGN4ICsgTWF0aC5jb3MocC5hbmdsZSArIE1hdGguc2luKHRpbWUgKiAwLjMgKyBwLnBoYXNlKSAqIDAuMDgpICogcC5kaXN0ICogc3RhclIgKiAxLjA1O1xuICAgICAgICBjb25zdCBweSA9IGN5ICsgTWF0aC5zaW4ocC5hbmdsZSkgKiBwLmRpc3QgKiBzdGFyUiAqIDAuOTUgKyBzdGFyUiAqIDAuMTI7XG4gICAgICAgIGNvbnN0IHByID0gcC5yICogc3RhclIgKiAoMC45NCArIDAuMDggKiBNYXRoLnNpbih0aW1lICogcC5zcGVlZCArIHAucGhhc2UpKTtcblxuICAgICAgICBjb25zdCBkdXN0R3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChweCwgcHksIHByICogMC4xNSwgcHgsIHB5LCBwcik7XG4gICAgICAgIGlmIChiYW5kVmlldyA9PT0gJ2luZnJhcmVkJykge1xuICAgICAgICAgIC8vIFdhcm0gdGhlcm1hbCByZS1yYWRpYXRpb24gb3V0bGluZSBpbiBJUlxuICAgICAgICAgIGR1c3RHcmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgzOCwgMTIwLCAxNjUsICR7dmVpbEFscGhhICogMC43fSlgKTtcbiAgICAgICAgICBkdXN0R3JhZC5hZGRDb2xvclN0b3AoMC43LCBgcmdiYSg1NiwgMjMyLCAyNTUsICR7dmVpbEFscGhhICogMC4zNX0pYCk7XG4gICAgICAgICAgZHVzdEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEwLCAyMCwgNDAsIDApJyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgZHVzdEdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDE0LCAxMCwgMTgsICR7dmVpbEFscGhhfSlgKTtcbiAgICAgICAgICBkdXN0R3JhZC5hZGRDb2xvclN0b3AoMC42NSwgYHJnYmEoMzgsIDIyLCAzMiwgJHt2ZWlsQWxwaGEgKiAwLjgyfSlgKTtcbiAgICAgICAgICBkdXN0R3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMzgsIDIyLCAzMiwgMCknKTtcbiAgICAgICAgfVxuICAgICAgICBjdHguZmlsbFN0eWxlID0gZHVzdEdyYWQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhweCwgcHksIHByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTGltYiBkYXJrZW5pbmcgcmluZyBmb3Igc3BoZXJpY2FsIDNEIGRlcHRoXG4gICAgY29uc3QgbGltYkdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCBzdGFyUiAqIDAuNjUsIGN4LCBjeSwgc3RhclIpO1xuICAgIGxpbWJHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgwLDAsMCwwKScpO1xuICAgIGxpbWJHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1LCAzLCAxMiwgMC42NSknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gbGltYkdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KGN4IC0gc3RhclIsIGN5IC0gc3RhclIsIHN0YXJSICogMiwgc3RhclIgKiAyKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyA4LiBFamVjdGVkIG91dGVyIGR1c3QgcGx1bWUgZXh0ZW5kaW5nIHNsaWdodGx5IHBhc3QgdGhlIHNvdXRoZXJuIHJpbVxuICAgIGlmIChuaWdodC5lcnVwdGlvblN0cmVuZ3RoID4gMC4yNSAmJiBuaWdodC5kaWFnbm9zaXMgPT09ICdkdXN0X2VqZWN0aW9uJykge1xuICAgICAgY29uc3QgcGx1bWVBbHBoYSA9IGJhbmRWaWV3ID09PSAnaW5mcmFyZWQnID8gMC4xOCA6IDAuNzI7XG4gICAgICBjb25zdCBwbHVtZVkgPSBjeSArIHN0YXJSICogMC42MjtcbiAgICAgIGNvbnN0IHBsdW1lR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCArIHN0YXJSICogMC4xLCBwbHVtZVksIHN0YXJSICogMC4xLCBjeCArIHN0YXJSICogMC4xLCBwbHVtZVksIHN0YXJSICogMC44NSk7XG4gICAgICBwbHVtZUdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDE4LCAxMywgMjQsICR7cGx1bWVBbHBoYX0pYCk7XG4gICAgICBwbHVtZUdyYWQuYWRkQ29sb3JTdG9wKDAuNiwgYHJnYmEoNDgsIDI0LCAzNCwgJHtwbHVtZUFscGhhICogMC40NX0pYCk7XG4gICAgICBwbHVtZUdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE4LCAxMywgMjQsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcGx1bWVHcmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmVsbGlwc2UoY3ggKyBzdGFyUiAqIDAuMDgsIHBsdW1lWSwgc3RhclIgKiAwLjkyLCBzdGFyUiAqIDAuNTIsIDAuMTIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gOS4gUm9ndWUgSW50ZXJzdGVsbGFyIER1c3QgQ2x1bXAgZHJpZnRpbmcgYWNyb3NzIHRoZSBmb3JlZ3JvdW5kXG4gICAgaWYgKG5pZ2h0Lmhhc1JvZ3VlQ2x1bXAgJiYgY2x1bXBQcm9ncmVzcyA+IC0wLjIgJiYgY2x1bXBQcm9ncmVzcyA8IDEuMikge1xuICAgICAgY29uc3QgY2x1bXBYID0gY3ggLSBzdGFyUiAqIDIuMiArIGNsdW1wUHJvZ3Jlc3MgKiBzdGFyUiAqIDQuNDtcbiAgICAgIGNvbnN0IGNsdW1wWSA9IGN5IC0gc3RhclIgKiAwLjEyICsgTWF0aC5zaW4oY2x1bXBQcm9ncmVzcyAqIE1hdGguUEkpICogc3RhclIgKiAwLjE4O1xuICAgICAgY29uc3QgY2x1bXBSeCA9IHN0YXJSICogKG5pZ2h0LmNsdW1wSXNQcmltYXJ5ID8gMC43OCA6IDAuNTYpO1xuICAgICAgY29uc3QgY2x1bXBSeSA9IHN0YXJSICogKG5pZ2h0LmNsdW1wSXNQcmltYXJ5ID8gMC41NCA6IDAuMzgpO1xuXG4gICAgICBjb25zdCBjQWxwaGEgPSBiYW5kVmlldyA9PT0gJ2luZnJhcmVkJyA/IDAuNDUgOiAwLjg4O1xuICAgICAgY29uc3QgY2cgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY2x1bXBYLCBjbHVtcFksIGNsdW1wUnggKiAwLjEyLCBjbHVtcFgsIGNsdW1wWSwgY2x1bXBSeCk7XG4gICAgICBjZy5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMTAsIDEyLCAyMiwgJHtjQWxwaGF9KWApO1xuICAgICAgY2cuYWRkQ29sb3JTdG9wKDAuNiwgYHJnYmEoMjYsIDMwLCA0OCwgJHtjQWxwaGEgKiAwLjc4fSlgKTtcbiAgICAgIGNnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxMCwgMTIsIDIyLCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmVsbGlwc2UoY2x1bXBYLCBjbHVtcFksIGNsdW1wUngsIGNsdW1wUnksIC0wLjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIFRyYW5zaXQgRHJpZnQgVHJhY2tlciByZXRpY2xlIHdoZW4gdW5sb2NrZWRcbiAgICAgIGlmIChkcmlmdFRvb2xVbmxvY2tlZCkge1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMjMyLCAyNTUsIDAuODIpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA0XSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmVsbGlwc2UoY2x1bXBYLCBjbHVtcFksIGNsdW1wUnggKiAwLjc4LCBjbHVtcFJ5ICogMC43OCwgLTAuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzM4ZThmZic7XG4gICAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHguZmlsbFRleHQoJ0RSSUZUSU5HIENMVU1QIFx1MjE5MicsIGNsdW1wWCwgY2x1bXBZIC0gY2x1bXBSeSAqIDAuODgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDEwLiBEaWVnZXRpYyBBc3Ryb25vbWljYWwgUmV0aWNsZSAmIDEgQVUgQ29udmVjdGlvbiBTY2FsZSBJbmRpY2F0b3JcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGJhbmRWaWV3ID09PSAnaW5mcmFyZWQnID8gJ3JnYmEoNTYsIDIzMiwgMjU1LCAwLjI1KScgOiAncmdiYSgyNTUsIDE5MCwgNTksIDAuMjIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIHN0YXJSICogMS4xOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN1YnRsZSAxIEFVIChFYXJ0aCBvcmJpdCkgY29tcGFyaXNvbiBiYXIgYXQgdG9wLXJpZ2h0IG9mIHRoZSBzdGFyIHJpbmdcbiAgICBjb25zdCBzY2FsZVggPSBjeCArIHN0YXJSICogMC42NTtcbiAgICBjb25zdCBzY2FsZVkgPSBjeSAtIHN0YXJSICogMS4wNTtcbiAgICBjb25zdCBvbmVBdVB4ID0gTWF0aC5tYXgoMjQsIHN0YXJSICogMC4yOCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQzLCAyNDYsIDI1NSwgMC42NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oc2NhbGVYLCBzY2FsZVkpO1xuICAgIGN0eC5saW5lVG8oc2NhbGVYICsgb25lQXVQeCwgc2NhbGVZKTtcbiAgICBjdHgubW92ZVRvKHNjYWxlWCwgc2NhbGVZIC0gNCk7XG4gICAgY3R4LmxpbmVUbyhzY2FsZVgsIHNjYWxlWSArIDQpO1xuICAgIGN0eC5tb3ZlVG8oc2NhbGVYICsgb25lQXVQeCwgc2NhbGVZIC0gNCk7XG4gICAgY3R4LmxpbmVUbyhzY2FsZVggKyBvbmVBdVB4LCBzY2FsZVkgKyA0KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjQzLCAyNDYsIDI1NSwgMC43OCknO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFNwYWNlTW9ubywgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsVGV4dCgnMSBBVSAoMSBDZWxsKScsIHNjYWxlWCwgc2NhbGVZIC0gOCk7XG5cbiAgICAvLyBXYXZlbGVuZ3RoIG1vZGUgc3RhbXAgaW4gYm90dG9tLXJpZ2h0IG9mIGNhbnZhc1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiYW5kVmlldyA9PT0gJ2luZnJhcmVkJyA/ICcjMzhlOGZmJyA6ICcjZmZiZTNiJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBTcGFjZU1vbm8sIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgYmFuZFZpZXcgPT09ICdpbmZyYXJlZCcgPyAnRklMVEVSOiBORUFSLUlSICgyLjIgXHUwM0JDbSknIDogJ0ZJTFRFUjogVklTSUJMRSAoMC41NSBcdTAzQkNtKScsXG4gICAgICB3IC0gMTQsXG4gICAgICBoIC0gMTQsXG4gICAgKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IE9ic2VydmF0b3J5QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIEJBREdFX0RFRlMsXG4gIEdMT1NTQVJZX0VOVFJJRVMsXG4gIE9CU0VSVkFUSU9OX05JR0hUUyxcbiAgVE9PTFRJUFMsXG4gIFRVVE9SSUFMX1NURVBTLFxufSBmcm9tICcuL2RhdGEvZXZlbnRzJztcbmltcG9ydCB7IE9zY2lsbG9zY29wZVJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXIvb3NjaWxsb3Njb3BlJztcbmltcG9ydCB7IFN0YXJDYW52YXNSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyL3N0YXJDYW52YXMnO1xuaW1wb3J0IHR5cGUge1xuICBCYW5kVmlldyxcbiAgRXZlbnREaWFnbm9zaXMsXG4gIEdhbWVTY3JlZW4sXG4gIE9ic2VydmF0aW9uTmlnaHQsXG4gIFNhdmVkUHJvZmlsZSxcbiAgVGVsZW1ldHJ5UGFyYW1zLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgTE9DS19USFJFU0hPTEQgPSA4MjtcblxuY29uc3QgREVGQVVMVF9QUk9GSUxFOiBTYXZlZFByb2ZpbGUgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGJlc3RTY29yZTogMCxcbiAgZWFybmVkQmFkZ2VzOiBbXSxcbiAgY29tcGxldGVkUnVuczogMCxcbn07XG5cbmNsYXNzIEJldGVsZ2V1c2VPYnNlcnZhdG9yeUdhbWUge1xuICBwcml2YXRlIGF1ZGlvID0gbmV3IE9ic2VydmF0b3J5QXVkaW8oKTtcbiAgcHJpdmF0ZSBzdGFyUmVuZGVyZXI6IFN0YXJDYW52YXNSZW5kZXJlcjtcbiAgcHJpdmF0ZSBzY29wZVJlbmRlcmVyOiBPc2NpbGxvc2NvcGVSZW5kZXJlcjtcblxuICAvLyBDb3JlIHNpbXVsYXRpb24gc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIG5pZ2h0SW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBkdXN0U29sdmVkID0gMDtcbiAgcHJpdmF0ZSBjb3JyZWN0Q291bnQgPSAwO1xuICBwcml2YXRlIGNsdW1wQ29ycmVjdENvdW50ID0gMDtcbiAgcHJpdmF0ZSBsb2NrSGlzdG9yeTogbnVtYmVyW10gPSBbXTtcbiAgcHJpdmF0ZSBiYW5kVmlldzogQmFuZFZpZXcgPSAndmlzaWJsZSc7XG4gIHByaXZhdGUgd2FzTG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9ja1BlcmNlbnQgPSAwO1xuICBwcml2YXRlIGNsdW1wUHJvZ3Jlc3MgPSAtMC4zNTtcblxuICAvLyBQbGF5ZXIgc2xpZGVyIG1vZGVsXG4gIHByaXZhdGUgcGxheWVyUGFyYW1zOiBUZWxlbWV0cnlQYXJhbXMgPSB7XG4gICAgcHVsc2F0aW9uRnJlcTogMS4wLFxuICAgIGR1c3RPcGFjaXR5OiAyMCxcbiAgICBpclRvVmlzUmF0aW86IDEuMCxcbiAgfTtcblxuICAvLyBFZHVjYXRpb25hbCAmIG9uYm9hcmRpbmcgc3RhdGVcbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgcHJvZmlsZTogU2F2ZWRQcm9maWxlID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfUFJPRklMRSk7XG4gIHByaXZhdGUgcnVuRWFybmVkQmFkZ2VzOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIGRyaWZ0VG9vbFVubG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbmV1dHJpbm9Ub29sVW5sb2NrZWQgPSBmYWxzZTtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGVsVmFsTmlnaHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLW5pZ2h0JykhO1xuICBwcml2YXRlIGVsVmFsRHVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZHVzdCcpITtcbiAgcHJpdmF0ZSBlbFZhbFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1zY29yZScpITtcbiAgcHJpdmF0ZSBlbE5pZ2h0RGF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCduaWdodC1kYXRlJykhO1xuICBwcml2YXRlIGVsTmlnaHRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCduaWdodC10aXRsZScpITtcbiAgcHJpdmF0ZSBlbE5pZ2h0QnJpZWYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmlnaHQtYnJpZWYnKSE7XG4gIHByaXZhdGUgZWxSZWFkb3V0VmlzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYWRvdXQtdmlzJykhO1xuICBwcml2YXRlIGVsUmVhZG91dElyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYWRvdXQtaXInKSE7XG4gIHByaXZhdGUgZWxDaGlwRHJpZnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hpcC1kcmlmdCcpITtcbiAgcHJpdmF0ZSBlbFJlYWRvdXREcmlmdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWFkb3V0LWRyaWZ0JykhO1xuICBwcml2YXRlIGVsQ2hpcE5ldXRyaW5vID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoaXAtbmV1dHJpbm8nKSE7XG4gIHByaXZhdGUgZWxSZWFkb3V0TmV1dHJpbm8gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVhZG91dC1uZXV0cmlubycpITtcbiAgcHJpdmF0ZSBlbENsdW1wQWxlcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2x1bXAtYWxlcnQtdGFnJykhO1xuXG4gIHByaXZhdGUgZWxMb2NrRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2NrLWZpbGwnKSE7XG4gIHByaXZhdGUgZWxMb2NrUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xvY2stcGN0JykhO1xuICBwcml2YXRlIGVsRGlhZ0hpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlhZy1oaW50JykhO1xuXG4gIHByaXZhdGUgZWxTbGlkZXJGcmVxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1mcmVxJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbFNsaWRlck9wYWNpdHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLW9wYWNpdHknKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGVsU2xpZGVySXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLWlyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZhbEZyZXEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWZyZXEnKSE7XG4gIHByaXZhdGUgZWxWYWxPcGFjaXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1vcGFjaXR5JykhO1xuICBwcml2YXRlIGVsVmFsSXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWlyJykhO1xuXG4gIHByaXZhdGUgYnRuRGlhZ0R1c3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRpYWctZHVzdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkRpYWdDbHVtcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZGlhZy1jbHVtcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkRpYWdTdXBlcm5vdmEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRpYWctc3VwZXJub3ZhJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVmlld1ZpcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdmlldy12aXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5WaWV3SXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXZpZXctaXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSB0aXRsZVJlY29yZHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtcmVjb3JkcycpITtcbiAgcHJpdmF0ZSBjb25jZXB0T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVzdWx0T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZ2xvc3NhcnlPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdHV0b3JpYWxDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWNhcmQnKSE7XG4gIHByaXZhdGUgdG9vbHRpcFBvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sdGlwLXBvcCcpITtcblxuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0VHMgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IHN0YXJDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3Rhci1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICBjb25zdCBzY29wZUNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY29wZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLnN0YXJSZW5kZXJlciA9IG5ldyBTdGFyQ2FudmFzUmVuZGVyZXIoc3RhckNhbnZhcyk7XG4gICAgdGhpcy5zY29wZVJlbmRlcmVyID0gbmV3IE9zY2lsbG9zY29wZVJlbmRlcmVyKHNjb3BlQ2FudmFzKTtcblxuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLmh5ZHJhdGVQcm9maWxlKCk7XG4gICAgdGhpcy5hdWRpby5wcmVsb2FkKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LmFkZCgnb24tdGl0bGUnKTtcbiAgICB0aGlzLnN0YXJSZW5kZXJlci5yZXNpemUoKTtcblxuICAgIC8vIFN0YXJ0IGxpdmUgYW5pbWF0aW9uIGxvb3AgaW1tZWRpYXRlbHkgc28gQmV0ZWxnZXVzZSBib2lscyBiZWhpbmQgdGhlIHRpdGxlIHNjcmVlblxuICAgIHRoaXMubGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlUHJvZmlsZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRQcm9maWxlPignYmV0ZWxnZXVzZV9wcm9maWxlX3YxJywgREVGQVVMVF9QUk9GSUxFKTtcbiAgICAgIHRoaXMucHJvZmlsZSA9IHtcbiAgICAgICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfUFJPRklMRSksXG4gICAgICAgIC4uLihzYXZlZCAmJiB0eXBlb2Ygc2F2ZWQgPT09ICdvYmplY3QnID8gc2F2ZWQgOiB7fSksXG4gICAgICAgIGJlc3RTY29yZTogTnVtYmVyLmlzRmluaXRlKHNhdmVkPy5iZXN0U2NvcmUpID8gc2F2ZWQuYmVzdFNjb3JlIDogMCxcbiAgICAgICAgY29tcGxldGVkUnVuczogTnVtYmVyLmlzRmluaXRlKHNhdmVkPy5jb21wbGV0ZWRSdW5zKSA/IHNhdmVkLmNvbXBsZXRlZFJ1bnMgOiAwLFxuICAgICAgICBlYXJuZWRCYWRnZXM6IEFycmF5LmlzQXJyYXkoc2F2ZWQ/LmVhcm5lZEJhZGdlcykgPyBzYXZlZC5lYXJuZWRCYWRnZXMgOiBbXSxcbiAgICAgIH07XG4gICAgICBpZiAodGhpcy5wcm9maWxlLmNvbXBsZXRlZFJ1bnMgPiAwIHx8IHRoaXMucHJvZmlsZS5iZXN0U2NvcmUgPiAwKSB7XG4gICAgICAgIHRoaXMudGl0bGVSZWNvcmRzLnRleHRDb250ZW50ID0gYEJlc3QgU2NvcmU6ICR7dGhpcy5wcm9maWxlLmJlc3RTY29yZX0gIFx1MjAyMiAgTGlmZXRpbWUgQmFkZ2VzOiAke3RoaXMucHJvZmlsZS5lYXJuZWRCYWRnZXMubGVuZ3RofS8ke0JBREdFX0RFRlMubGVuZ3RofWA7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBLZWVwIGRlZmF1bHQgcHJvZmlsZSBvbiBzdG9yYWdlIGVycm9yXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50TmlnaHQoKTogT2JzZXJ2YXRpb25OaWdodCB7XG4gICAgcmV0dXJuIE9CU0VSVkFUSU9OX05JR0hUU1tNYXRoLm1pbih0aGlzLm5pZ2h0SW5kZXgsIE9CU0VSVkFUSU9OX05JR0hUUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhclJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgICAgdGhpcy5zY29wZVJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gVGl0bGUgU3RhcnQgQ1RBXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnN0YXJ0TmV3Q2FtcGFpZ24odHJ1ZSk7XG4gICAgfSk7XG5cbiAgICAvLyBQbGF5IEFnYWluIENUQVxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGxheS1hZ2FpbicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnN0YXJ0TmV3Q2FtcGFpZ24oZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgLy8gV2F2ZWxlbmd0aCBDYW1lcmEgVG9nZ2xlXG4gICAgdGhpcy5idG5WaWV3VmlzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zZXRCYW5kVmlldygndmlzaWJsZScpKTtcbiAgICB0aGlzLmJ0blZpZXdJci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2V0QmFuZFZpZXcoJ2luZnJhcmVkJykpO1xuXG4gICAgLy8gTXV0ZSB0b2dnbGVcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU291bmQ6IE9GRicgOiAnU291bmQ6IE9OJztcbiAgICB9KTtcblxuICAgIC8vIEdsb3NzYXJ5ICYgVHV0b3JpYWwgYnV0dG9uc1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5nbG9zc2FyeU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXZpZXctZ2xvc3NhcnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5nbG9zc2FyeU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmdsb3NzYXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuc3RhcnRUdXRvcmlhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gVHV0b3JpYWwgY29udHJvbHNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dC1uZXh0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtc2tpcCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmVuZFR1dG9yaWFsKHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gQ29uY2VwdCBtb2RhbCBkaXNtaXNzXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW9rJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuY29uY2VwdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICAvLyBSZXN1bHQgbW9kYWwgbmV4dCBuaWdodFxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1uaWdodCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmFkdmFuY2VUb05leHROaWdodCgpO1xuICAgIH0pO1xuXG4gICAgLy8gU2xpZGVyc1xuICAgIHRoaXMuZWxTbGlkZXJGcmVxLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5wbGF5ZXJQYXJhbXMucHVsc2F0aW9uRnJlcSA9IHBhcnNlRmxvYXQodGhpcy5lbFNsaWRlckZyZXEudmFsdWUpO1xuICAgICAgdGhpcy5zeW5jU2xpZGVyTGFiZWxzKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTbGlkZXJUaWNrKCh0aGlzLnBsYXllclBhcmFtcy5wdWxzYXRpb25GcmVxIC0gMC40KSAvIDIuNik7XG4gICAgfSk7XG4gICAgdGhpcy5lbFNsaWRlck9wYWNpdHkuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBsYXllclBhcmFtcy5kdXN0T3BhY2l0eSA9IHBhcnNlRmxvYXQodGhpcy5lbFNsaWRlck9wYWNpdHkudmFsdWUpO1xuICAgICAgdGhpcy5zeW5jU2xpZGVyTGFiZWxzKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTbGlkZXJUaWNrKHRoaXMucGxheWVyUGFyYW1zLmR1c3RPcGFjaXR5IC8gMTAwKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsU2xpZGVySXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBsYXllclBhcmFtcy5pclRvVmlzUmF0aW8gPSBwYXJzZUZsb2F0KHRoaXMuZWxTbGlkZXJJci52YWx1ZSk7XG4gICAgICB0aGlzLnN5bmNTbGlkZXJMYWJlbHMoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNsaWRlclRpY2soKHRoaXMucGxheWVyUGFyYW1zLmlyVG9WaXNSYXRpbyAtIDAuMykgLyAyLjMpO1xuICAgIH0pO1xuXG4gICAgLy8gRGlhZ25vc2lzIGJ1dHRvbnNcbiAgICB0aGlzLmJ0bkRpYWdEdXN0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVEaWFnbm9zaXMoJ2R1c3RfZWplY3Rpb24nKSk7XG4gICAgdGhpcy5idG5EaWFnQ2x1bXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZURpYWdub3Npcygncm9ndWVfY2x1bXAnKSk7XG4gICAgdGhpcy5idG5EaWFnU3VwZXJub3ZhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVEaWFnbm9zaXMoJ2NvcmVfY29sbGFwc2UnKSk7XG5cbiAgICAvLyBUb29sdGlwcyAoaG92ZXIgKyB0YXAgZnJpZW5kbHkpXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLXRvb2x0aXBdJykuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGNvbnN0IGtleSA9IGVsLmRhdGFzZXQudG9vbHRpcCE7XG4gICAgICBjb25zdCBzaG93ID0gKGV2OiBNb3VzZUV2ZW50IHwgRm9jdXNFdmVudCk6IHZvaWQgPT4ge1xuICAgICAgICBjb25zdCBpbmZvID0gVE9PTFRJUFNba2V5XTtcbiAgICAgICAgaWYgKCFpbmZvKSByZXR1cm47XG4gICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dC10aXRsZScpIS50ZXh0Q29udGVudCA9IGluZm8udGl0bGU7XG4gICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dC1ib2R5JykhLnRleHRDb250ZW50ID0gaW5mby5ib2R5O1xuICAgICAgICBjb25zdCByZWN0ID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICAgIHRoaXMudG9vbHRpcFBvcC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgICAgIGNvbnN0IHBvcFcgPSB0aGlzLnRvb2x0aXBQb3Aub2Zmc2V0V2lkdGggfHwgMjYwO1xuICAgICAgICBjb25zdCBwb3BIID0gdGhpcy50b29sdGlwUG9wLm9mZnNldEhlaWdodCB8fCA4MDtcbiAgICAgICAgbGV0IGxlZnQgPSByZWN0LmxlZnQgKyByZWN0LndpZHRoIC8gMiAtIHBvcFcgLyAyO1xuICAgICAgICBsZWZ0ID0gTWF0aC5tYXgoMTAsIE1hdGgubWluKHdpbmRvdy5pbm5lcldpZHRoIC0gcG9wVyAtIDEwLCBsZWZ0KSk7XG4gICAgICAgIGxldCB0b3AgPSByZWN0LmJvdHRvbSArIDg7XG4gICAgICAgIGlmICh0b3AgKyBwb3BIID4gd2luZG93LmlubmVySGVpZ2h0IC0gMTApIHtcbiAgICAgICAgICB0b3AgPSBNYXRoLm1heCgxMCwgcmVjdC50b3AgLSBwb3BIIC0gOCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy50b29sdGlwUG9wLnN0eWxlLmxlZnQgPSBgJHtsZWZ0fXB4YDtcbiAgICAgICAgdGhpcy50b29sdGlwUG9wLnN0eWxlLnRvcCA9IGAke3RvcH1weGA7XG4gICAgICAgIHZvaWQgZXY7XG4gICAgICB9O1xuICAgICAgY29uc3QgaGlkZSA9ICgpOiB2b2lkID0+IHtcbiAgICAgICAgdGhpcy50b29sdGlwUG9wLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIH07XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdtb3VzZWVudGVyJywgc2hvdyk7XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdtb3VzZWxlYXZlJywgaGlkZSk7XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdmb2N1cycsIHNob3cpO1xuICAgICAgZWwuYWRkRXZlbnRMaXN0ZW5lcignYmx1cicsIGhpZGUpO1xuICAgICAgZWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBpZiAoZWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdpbmZvLWRvdCcpKSB7XG4gICAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgICBzaG93KGUpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy50b29sdGlwUG9wLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3IgZGVza3RvcCBhY2Nlc3NpYmlsaXR5XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zdGFydE5ld0NhbXBhaWduKHRydWUpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKGUua2V5ID09PSAndicgfHwgZS5rZXkgPT09ICdWJykge1xuICAgICAgICB0aGlzLnNldEJhbmRWaWV3KHRoaXMuYmFuZFZpZXcgPT09ICd2aXNpYmxlJyA/ICdpbmZyYXJlZCcgOiAndmlzaWJsZScpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU291bmQ6IE9GRicgOiAnU291bmQ6IE9OJztcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdoJyB8fCBlLmtleSA9PT0gJ0gnKSB7XG4gICAgICAgIHRoaXMuZ2xvc3NhcnlPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRCYW5kVmlldyh2aWV3OiBCYW5kVmlldyk6IHZvaWQge1xuICAgIHRoaXMuYmFuZFZpZXcgPSB2aWV3O1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5idG5WaWV3VmlzLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS12aXMnLCB2aWV3ID09PSAndmlzaWJsZScpO1xuICAgIHRoaXMuYnRuVmlld0lyLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1pcicsIHZpZXcgPT09ICdpbmZyYXJlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydE5ld0NhbXBhaWduKHNob3dUdXRvcmlhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZSgnb24tdGl0bGUnKTtcbiAgICB0aGlzLm5pZ2h0SW5kZXggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuZHVzdFNvbHZlZCA9IDA7XG4gICAgdGhpcy5jb3JyZWN0Q291bnQgPSAwO1xuICAgIHRoaXMuY2x1bXBDb3JyZWN0Q291bnQgPSAwO1xuICAgIHRoaXMubG9ja0hpc3RvcnkgPSBbXTtcbiAgICB0aGlzLnJ1bkVhcm5lZEJhZGdlcyA9IFtdO1xuICAgIHRoaXMuZHJpZnRUb29sVW5sb2NrZWQgPSBmYWxzZTtcbiAgICB0aGlzLm5ldXRyaW5vVG9vbFVubG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuY2xlYXIoKTtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29uY2VwdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLmxvYWROaWdodCgwLCAhc2hvd1R1dG9yaWFsKTtcbiAgICBpZiAoc2hvd1R1dG9yaWFsKSB7XG4gICAgICB0aGlzLnN0YXJ0VHV0b3JpYWwoKTtcbiAgICB9XG4gICAgdGhpcy5zdGFyUmVuZGVyZXIucmVzaXplKCk7XG4gICAgdGhpcy5zY29wZVJlbmRlcmVyLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkTmlnaHQoaW5kZXg6IG51bWJlciwgdHJpZ2dlckNvbmNlcHQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm5pZ2h0SW5kZXggPSBpbmRleDtcbiAgICBjb25zdCBuaWdodCA9IHRoaXMuZ2V0Q3VycmVudE5pZ2h0KCk7XG4gICAgdGhpcy53YXNMb2NrZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNsdW1wUHJvZ3Jlc3MgPSBuaWdodC5oYXNSb2d1ZUNsdW1wID8gMC4xMiA6IC0wLjM1O1xuXG4gICAgaWYgKG5pZ2h0LnVubG9ja2VkVG9vbCA9PT0gJ2RyaWZ0JykgdGhpcy5kcmlmdFRvb2xVbmxvY2tlZCA9IHRydWU7XG4gICAgaWYgKG5pZ2h0LnVubG9ja2VkVG9vbCA9PT0gJ25ldXRyaW5vJykgdGhpcy5uZXV0cmlub1Rvb2xVbmxvY2tlZCA9IHRydWU7XG5cbiAgICAvLyBSZXNldCBzbGlkZXJzIHRvIGEgbmV1dHJhbCBiYXNlbGluZSBvZmZzZXQgZnJvbSB0YXJnZXQgc28gcGxheWVyIG11c3QgdHVuZSB0aGVtXG4gICAgdGhpcy5wbGF5ZXJQYXJhbXMgPSB7XG4gICAgICBwdWxzYXRpb25GcmVxOiAxLjAsXG4gICAgICBkdXN0T3BhY2l0eTogMjAsXG4gICAgICBpclRvVmlzUmF0aW86IDEuMCxcbiAgICB9O1xuICAgIHRoaXMuZWxTbGlkZXJGcmVxLnZhbHVlID0gU3RyaW5nKHRoaXMucGxheWVyUGFyYW1zLnB1bHNhdGlvbkZyZXEpO1xuICAgIHRoaXMuZWxTbGlkZXJPcGFjaXR5LnZhbHVlID0gU3RyaW5nKHRoaXMucGxheWVyUGFyYW1zLmR1c3RPcGFjaXR5KTtcbiAgICB0aGlzLmVsU2xpZGVySXIudmFsdWUgPSBTdHJpbmcodGhpcy5wbGF5ZXJQYXJhbXMuaXJUb1Zpc1JhdGlvKTtcbiAgICB0aGlzLnN5bmNTbGlkZXJMYWJlbHMoKTtcblxuICAgIC8vIFVwZGF0ZSBIVUQgdGV4dFxuICAgIHRoaXMuZWxWYWxOaWdodC50ZXh0Q29udGVudCA9IGAke25pZ2h0LmlkfSAvICR7T0JTRVJWQVRJT05fTklHSFRTLmxlbmd0aH1gO1xuICAgIHRoaXMuZWxWYWxEdXN0LnRleHRDb250ZW50ID0gYCR7dGhpcy5kdXN0U29sdmVkfSAvIDNgO1xuICAgIHRoaXMuZWxWYWxTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmVsTmlnaHREYXRlLnRleHRDb250ZW50ID0gbmlnaHQuZGF0ZUxhYmVsO1xuICAgIHRoaXMuZWxOaWdodFRpdGxlLnRleHRDb250ZW50ID0gbmlnaHQudGl0bGU7XG4gICAgdGhpcy5lbE5pZ2h0QnJpZWYudGV4dENvbnRlbnQgPSBuaWdodC5icmllZjtcblxuICAgIC8vIFVwZGF0ZSB1bmxvY2tlZCByZWFsLXdvcmxkIG9ic2VydmF0b3J5IHNlbnNvcnNcbiAgICB0aGlzLmVsQ2hpcERyaWZ0LnN0eWxlLmRpc3BsYXkgPSB0aGlzLmRyaWZ0VG9vbFVubG9ja2VkID8gJ2ZsZXgnIDogJ25vbmUnO1xuICAgIHRoaXMuZWxDaGlwTmV1dHJpbm8uc3R5bGUuZGlzcGxheSA9IHRoaXMubmV1dHJpbm9Ub29sVW5sb2NrZWQgPyAnZmxleCcgOiAnbm9uZSc7XG5cbiAgICBpZiAodHJpZ2dlckNvbmNlcHQgJiYgbmlnaHQuY29uY2VwdCAmJiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKG5pZ2h0LmNvbmNlcHQuaWQpKSB7XG4gICAgICB0aGlzLnNob3dDb25jZXB0UG9wdXAobmlnaHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0NvbmNlcHRQb3B1cChuaWdodDogT2JzZXJ2YXRpb25OaWdodCk6IHZvaWQge1xuICAgIGlmICghbmlnaHQuY29uY2VwdCkgcmV0dXJuO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChuaWdodC5jb25jZXB0LmlkKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1raWNrZXInKSEudGV4dENvbnRlbnQgPSBuaWdodC5jb25jZXB0LmtpY2tlcjtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpIS50ZXh0Q29udGVudCA9IG5pZ2h0LmNvbmNlcHQudGl0bGU7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYm9keScpIS50ZXh0Q29udGVudCA9IG5pZ2h0LmNvbmNlcHQuYm9keTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1yZWFsd29ybGQnKSEuaW5uZXJIVE1MID0gbmlnaHQuY29uY2VwdC5yZWFsV29ybGQ7XG4gICAgdGhpcy5jb25jZXB0T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgdGhpcy5jb25jZXB0T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlbmRlclR1dG9yaWFsU3RlcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbFN0ZXAoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhclNwb3RsaWdodHMoKTtcbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdO1xuICAgIGlmICghc3RlcCkge1xuICAgICAgdGhpcy5lbmRUdXRvcmlhbCh0cnVlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1zdGVwJykhLnRleHRDb250ZW50ID0gYFNURVAgJHt0aGlzLnR1dG9yaWFsU3RlcCArIDF9IE9GICR7VFVUT1JJQUxfU1RFUFMubGVuZ3RofWA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC10aXRsZScpIS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dC1ib2R5JykhLnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtdGlwJykhLnRleHRDb250ZW50ID0gc3RlcC50aXA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtbmV4dCcpIS50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdTdGFydCBOaWdodCAxJyA6ICdOZXh0JztcbiAgICBpZiAoc3RlcC5oaWdobGlnaHRJZCkge1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoc3RlcC5oaWdobGlnaHRJZCk/LmNsYXNzTGlzdC5hZGQoJ3Nwb3RsaWdodC1yaW5nJyk7XG4gICAgfVxuICAgIHRoaXMudHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3RhclJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIHRoaXMuc2NvcGVSZW5kZXJlci5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxTdGVwICs9IDE7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID49IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgdGhpcy5lbmRUdXRvcmlhbCh0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbFN0ZXAoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVuZFR1dG9yaWFsKHNob3dGaXJzdENvbmNlcHQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5jbGVhclNwb3RsaWdodHMoKTtcbiAgICB0aGlzLnR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN0YXJSZW5kZXJlci5yZXNpemUoKTtcbiAgICB0aGlzLnNjb3BlUmVuZGVyZXIucmVzaXplKCk7XG4gICAgaWYgKHNob3dGaXJzdENvbmNlcHQpIHtcbiAgICAgIGNvbnN0IG5pZ2h0ID0gdGhpcy5nZXRDdXJyZW50TmlnaHQoKTtcbiAgICAgIGlmIChuaWdodC5jb25jZXB0ICYmICF0aGlzLnNlZW5Db25jZXB0cy5oYXMobmlnaHQuY29uY2VwdC5pZCkpIHtcbiAgICAgICAgdGhpcy5zaG93Q29uY2VwdFBvcHVwKG5pZ2h0KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsZWFyU3BvdGxpZ2h0cygpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcuc3BvdGxpZ2h0LXJpbmcnKS5mb3JFYWNoKChlbCkgPT4gZWwuY2xhc3NMaXN0LnJlbW92ZSgnc3BvdGxpZ2h0LXJpbmcnKSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTbGlkZXJMYWJlbHMoKTogdm9pZCB7XG4gICAgdGhpcy5lbFZhbEZyZXEudGV4dENvbnRlbnQgPSBgJHt0aGlzLnBsYXllclBhcmFtcy5wdWxzYXRpb25GcmVxLnRvRml4ZWQoMil9IEh6YDtcbiAgICB0aGlzLmVsVmFsT3BhY2l0eS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQodGhpcy5wbGF5ZXJQYXJhbXMuZHVzdE9wYWNpdHkpfSVgO1xuICAgIHRoaXMuZWxWYWxJci50ZXh0Q29udGVudCA9IGAke3RoaXMucGxheWVyUGFyYW1zLmlyVG9WaXNSYXRpby50b0ZpeGVkKDIpfVx1MDBEN2A7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZURpYWdub3NpcyhjaG9pY2U6IEV2ZW50RGlhZ25vc2lzKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5sb2NrUGVyY2VudCA8IExPQ0tfVEhSRVNIT0xEKSByZXR1cm47XG4gICAgY29uc3QgbmlnaHQgPSB0aGlzLmdldEN1cnJlbnROaWdodCgpO1xuICAgIGNvbnN0IGlzQ29ycmVjdCA9IGNob2ljZSA9PT0gbmlnaHQuZGlhZ25vc2lzO1xuICAgIHRoaXMubG9ja0hpc3RvcnkucHVzaCh0aGlzLmxvY2tQZXJjZW50KTtcblxuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuY29ycmVjdENvdW50ICs9IDE7XG4gICAgICBjb25zdCBwb2ludHMgPSAxNTAgKyB0aGlzLmxvY2tQZXJjZW50O1xuICAgICAgdGhpcy5zY29yZSArPSBwb2ludHM7XG4gICAgICBpZiAobmlnaHQuZGlhZ25vc2lzID09PSAnZHVzdF9lamVjdGlvbicpIHtcbiAgICAgICAgdGhpcy5kdXN0U29sdmVkICs9IDE7XG4gICAgICB9XG4gICAgICBpZiAobmlnaHQuaGFzUm9ndWVDbHVtcCkge1xuICAgICAgICB0aGlzLmNsdW1wQ29ycmVjdENvdW50ICs9IDE7XG4gICAgICB9XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDb3JyZWN0RmFuZmFyZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjb3JlICs9IE1hdGgucm91bmQodGhpcy5sb2NrUGVyY2VudCAqIDAuNCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlBbGVydEJ1enooKTtcbiAgICB9XG5cbiAgICB0aGlzLmVsVmFsRHVzdC50ZXh0Q29udGVudCA9IGAke3RoaXMuZHVzdFNvbHZlZH0gLyAzYDtcbiAgICB0aGlzLmVsVmFsU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG5cbiAgICBjb25zdCB2ZXJkaWN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXZlcmRpY3QnKSE7XG4gICAgdmVyZGljdEVsLnRleHRDb250ZW50ID0gaXNDb3JyZWN0XG4gICAgICA/IGBBQ0NVUkFURSBESUFHTk9TSVMgXHUyMDIyIExPQ0sgJHt0aGlzLmxvY2tQZXJjZW50fSVgXG4gICAgICA6IGBGQUxTRSBBTEFSTSAvIE1JU0RJQUdOT1NJUyBcdTIwMjIgTE9DSyAke3RoaXMubG9ja1BlcmNlbnR9JWA7XG4gICAgdmVyZGljdEVsLmNsYXNzTmFtZSA9IGByZXN1bHQtdmVyZGljdCAke2lzQ29ycmVjdCA/ICdnb29kJyA6ICdiYWQnfWA7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXRpdGxlJykhLnRleHRDb250ZW50ID0gaXNDb3JyZWN0XG4gICAgICA/IGAke25pZ2h0LnRpdGxlfSBcdTIwMTQgRGVjb2RlZCFgXG4gICAgICA6IGBSZXZpZXc6ICR7bmlnaHQudGl0bGV9YDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWJvZHknKSEudGV4dENvbnRlbnQgPSBpc0NvcnJlY3RcbiAgICAgID8gbmlnaHQuY29ycmVjdEV4cGxhbmF0aW9uXG4gICAgICA6IG5pZ2h0Lndyb25nRXhwbGFuYXRpb247XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1zY2llbmNlJykhLmlubmVySFRNTCA9IG5pZ2h0LnNjaWVuY2VUYWtlYXdheTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1uaWdodCcpIS50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLm5pZ2h0SW5kZXggPT09IE9CU0VSVkFUSU9OX05JR0hUUy5sZW5ndGggLSAxXG4gICAgICAgID8gJ1ZpZXcgT2JzZXJ2YXRvcnkgUmVwb3J0ICYgQmFkZ2VzJ1xuICAgICAgICA6IGBQcm9jZWVkIHRvIE5pZ2h0ICR7dGhpcy5uaWdodEluZGV4ICsgMn1gO1xuXG4gICAgdGhpcy5yZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlVG9OZXh0TmlnaHQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubmlnaHRJbmRleCArIDEgPCBPQlNFUlZBVElPTl9OSUdIVFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxvYWROaWdodCh0aGlzLm5pZ2h0SW5kZXggKyAxLCB0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5maW5pc2hDYW1wYWlnbigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoQ2FtcGFpZ24oKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnc3VtbWFyeSc7XG4gICAgY29uc3QgYXZnTG9jayA9XG4gICAgICB0aGlzLmxvY2tIaXN0b3J5Lmxlbmd0aCA+IDBcbiAgICAgICAgPyBNYXRoLnJvdW5kKHRoaXMubG9ja0hpc3RvcnkucmVkdWNlKChhLCBiKSA9PiBhICsgYiwgMCkgLyB0aGlzLmxvY2tIaXN0b3J5Lmxlbmd0aClcbiAgICAgICAgOiAwO1xuXG4gICAgLy8gRXZhbHVhdGUgUHJlY2lzaW9uIEJhZGdlc1xuICAgIGNvbnN0IGVhcm5lZDogc3RyaW5nW10gPSBbXTtcbiAgICBpZiAodGhpcy5kdXN0U29sdmVkID49IDMpIGVhcm5lZC5wdXNoKCdkdXN0X2RldGVjdGl2ZScpO1xuICAgIGlmIChhdmdMb2NrID49IDkyKSBlYXJuZWQucHVzaCgncGhvdG9tZXRyeV9hY2UnKTtcbiAgICBpZiAodGhpcy5jbHVtcENvcnJlY3RDb3VudCA+PSAyKSBlYXJuZWQucHVzaCgnY2x1bXBfc3BvdHRlcicpO1xuICAgIGlmICh0aGlzLmNvcnJlY3RDb3VudCA9PT0gT0JTRVJWQVRJT05fTklHSFRTLmxlbmd0aCkgZWFybmVkLnB1c2goJ3N1cGVyZ2lhbnRfc3BlY2lhbGlzdCcpO1xuICAgIHRoaXMucnVuRWFybmVkQmFkZ2VzID0gZWFybmVkO1xuXG4gICAgLy8gUGVyc2lzdCBsaWZldGltZSBwcm9maWxlIHZpYSBQaWxsb3dmb3J0IHBsYXRmb3JtIHN0b3JhZ2VcbiAgICBjb25zdCBtZXJnZWRCYWRnZXMgPSBBcnJheS5mcm9tKG5ldyBTZXQoWy4uLnRoaXMucHJvZmlsZS5lYXJuZWRCYWRnZXMsIC4uLmVhcm5lZF0pKTtcbiAgICB0aGlzLnByb2ZpbGUgPSB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLnByb2ZpbGUuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIGVhcm5lZEJhZGdlczogbWVyZ2VkQmFkZ2VzLFxuICAgICAgY29tcGxldGVkUnVuczogdGhpcy5wcm9maWxlLmNvbXBsZXRlZFJ1bnMgKyAxLFxuICAgIH07XG4gICAgc2F2ZVN0YXRlKCdiZXRlbGdldXNlX3Byb2ZpbGVfdjEnLCB0aGlzLnByb2ZpbGUpLmNhdGNoKCgpID0+IHt9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXRpdGxlJykhLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuY29ycmVjdENvdW50ID09PSBPQlNFUlZBVElPTl9OSUdIVFMubGVuZ3RoXG4gICAgICAgID8gJ01hc3RlciBTdXBlcmdpYW50IEFzdHJvbm9tZXIhJ1xuICAgICAgICA6ICdPYnNlcnZhdG9yeSBTaGlmdCBDb21wbGV0ZSc7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc3ViJykhLnRleHRDb250ZW50ID1cbiAgICAgIGBZb3UgZGVjb2RlZCAke3RoaXMuY29ycmVjdENvdW50fSBvZiAke09CU0VSVkFUSU9OX05JR0hUUy5sZW5ndGh9IG5pZ2h0cyAoJHt0aGlzLmR1c3RTb2x2ZWR9LzMgR2lhbnQgRHVzdCBFamVjdGlvbnMgc2VwYXJhdGVkIGZyb20gZmFsc2UgYWxhcm1zKSB3aXRoICR7YXZnTG9ja30lIGF2ZXJhZ2UgU2lnbmFsIExvY2sgYW5kIGEgZmluYWwgc2NvcmUgb2YgJHt0aGlzLnNjb3JlfS5gO1xuXG4gICAgY29uc3QgYmFkZ2VzR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWJhZGdlcycpITtcbiAgICBiYWRnZXNHcmlkLmlubmVySFRNTCA9IEJBREdFX0RFRlMubWFwKChiKSA9PiB7XG4gICAgICBjb25zdCBoYXMgPSBlYXJuZWQuaW5jbHVkZXMoYi5pZCk7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2UtaXRlbSAke2hhcyA/ICdlYXJuZWQnIDogJyd9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLWljb25cIj4ke2IuaWNvbn08L2Rpdj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLW5hbWVcIj4ke2IubmFtZX0gJHtoYXMgPyAnXHUyNzEzJyA6ICcnfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJhZGdlLWRlc2NcIj4ke2IuZGVzY308L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICBjb25zdCBsaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWxpc3QnKSE7XG4gICAgbGlzdC5pbm5lckhUTUwgPSBHTE9TU0FSWV9FTlRSSUVTLm1hcChcbiAgICAgIChnKSA9PiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZW50cnlcIj5cbiAgICAgICAgPGg0PiR7Zy50ZXJtfTwvaDQ+XG4gICAgICAgIDxwPiR7Zy5kZWZpbml0aW9ufTwvcD5cbiAgICAgIDwvZGl2PlxuICAgIGAsXG4gICAgKS5qb2luKCcnKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcbiAgICBjb25zdCBuaWdodCA9IHRoaXMuZ2V0Q3VycmVudE5pZ2h0KCk7XG5cbiAgICAvLyBBZHZhbmNlIHJvZ3VlIGNsdW1wIHRyYW5zaXQgY3ljbGVcbiAgICBpZiAobmlnaHQuaGFzUm9ndWVDbHVtcCkge1xuICAgICAgY29uc3Qgc3BlZWQgPSBuaWdodC5jbHVtcElzUHJpbWFyeSA/IDAuMTIgOiAwLjE2O1xuICAgICAgdGhpcy5jbHVtcFByb2dyZXNzICs9IGR0ICogc3BlZWQ7XG4gICAgICBpZiAodGhpcy5jbHVtcFByb2dyZXNzID4gMS40NSkge1xuICAgICAgICB0aGlzLmNsdW1wUHJvZ3Jlc3MgPSAtMC4zNTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jbHVtcFByb2dyZXNzID0gLTAuMzU7XG4gICAgfVxuXG4gICAgLy8gUmVuZGVyIFN0YXIgQ2FudmFzXG4gICAgdGhpcy5zdGFyUmVuZGVyZXIucmVuZGVyKFxuICAgICAgdGhpcy5zaW1UaW1lLFxuICAgICAgbmlnaHQsXG4gICAgICB0aGlzLmJhbmRWaWV3LFxuICAgICAgdGhpcy5jbHVtcFByb2dyZXNzLFxuICAgICAgdGhpcy5kcmlmdFRvb2xVbmxvY2tlZCxcbiAgICApO1xuXG4gICAgLy8gUmVuZGVyIE9zY2lsbG9zY29wZSAmIHVwZGF0ZSBsaXZlIGxvY2svcmVhZG91dHNcbiAgICBjb25zdCByZWFkaW5nID0gdGhpcy5zY29wZVJlbmRlcmVyLnJlbmRlcihcbiAgICAgIHRoaXMuc2ltVGltZSxcbiAgICAgIG5pZ2h0LFxuICAgICAgdGhpcy5wbGF5ZXJQYXJhbXMsXG4gICAgICB0aGlzLmNsdW1wUHJvZ3Jlc3MsXG4gICAgKTtcblxuICAgIHRoaXMubG9ja1BlcmNlbnQgPSByZWFkaW5nLmxvY2tQZXJjZW50O1xuICAgIGNvbnN0IGlzTG9ja2VkID0gdGhpcy5sb2NrUGVyY2VudCA+PSBMT0NLX1RIUkVTSE9MRDtcbiAgICBpZiAoaXNMb2NrZWQgJiYgIXRoaXMud2FzTG9ja2VkICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUxvY2tDaGltZSgpO1xuICAgIH1cbiAgICB0aGlzLndhc0xvY2tlZCA9IGlzTG9ja2VkO1xuXG4gICAgLy8gVXBkYXRlIGxpdmUgSFVEIHJlYWRvdXRzXG4gICAgdGhpcy5lbFJlYWRvdXRWaXMudGV4dENvbnRlbnQgPSBgJHtyZWFkaW5nLnZpc2libGVQY3R9JWA7XG4gICAgdGhpcy5lbFJlYWRvdXRJci50ZXh0Q29udGVudCA9IGAke3JlYWRpbmcuaW5mcmFyZWRQY3R9JWA7XG5cbiAgICB0aGlzLmVsTG9ja0ZpbGwuc3R5bGUud2lkdGggPSBgJHt0aGlzLmxvY2tQZXJjZW50fSVgO1xuICAgIHRoaXMuZWxMb2NrUGN0LnRleHRDb250ZW50ID0gaXNMb2NrZWQgPyBgTE9DS0VEOiAke3RoaXMubG9ja1BlcmNlbnR9JWAgOiBgTE9DSzogJHt0aGlzLmxvY2tQZXJjZW50fSVgO1xuICAgIHRoaXMuZWxMb2NrUGN0LmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIGlzTG9ja2VkKTtcblxuICAgIC8vIEVuYWJsZS9kaXNhYmxlIGRpYWdub3NpcyBidXR0b25zIGJhc2VkIG9uIFNpZ25hbCBMb2NrXG4gICAgY29uc3QgY2FuRGlhZ25vc2UgPSB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIGlzTG9ja2VkO1xuICAgIHRoaXMuYnRuRGlhZ0R1c3QuZGlzYWJsZWQgPSAhY2FuRGlhZ25vc2U7XG4gICAgdGhpcy5idG5EaWFnQ2x1bXAuZGlzYWJsZWQgPSAhY2FuRGlhZ25vc2U7XG4gICAgdGhpcy5idG5EaWFnU3VwZXJub3ZhLmRpc2FibGVkID0gIWNhbkRpYWdub3NlO1xuICAgIHRoaXMuZWxEaWFnSGludC5pbm5lckhUTUwgPSBpc0xvY2tlZFxuICAgICAgPyAnPHN0cm9uZyBzdHlsZT1cImNvbG9yOnZhcigtLWxvY2stZ3JlZW4pO1wiPlNpZ25hbCBMb2NrZWQhPC9zdHJvbmc+IENsYXNzaWZ5IHRoZSBkaW1taW5nIGV2ZW50IGJlbG93OidcbiAgICAgIDogYFJlYWNoIDxzdHJvbmc+JHtMT0NLX1RIUkVTSE9MRH0lIFNpZ25hbCBMb2NrPC9zdHJvbmc+IHdpdGggdGhlIHNsaWRlcnMgdG8gdW5sb2NrIGNsYXNzaWZpY2F0aW9uLmA7XG5cbiAgICAvLyBUcmFuc2l0IERyaWZ0IHNlbnNvciBzdGF0dXNcbiAgICBpZiAodGhpcy5kcmlmdFRvb2xVbmxvY2tlZCkge1xuICAgICAgdGhpcy5lbFJlYWRvdXREcmlmdC50ZXh0Q29udGVudCA9IHJlYWRpbmcuY2x1bXBBY3RpdmUgPyAnREVURUNURUQnIDogJ0NMRUFSJztcbiAgICAgIHRoaXMuZWxDaGlwRHJpZnQuY2xhc3NMaXN0LnRvZ2dsZSgnd2FybicsIHJlYWRpbmcuY2x1bXBBY3RpdmUpO1xuICAgIH1cblxuICAgIC8vIFJvZ3VlIGNsdW1wIG9zY2lsbG9zY29wZSB3YXJuaW5nIHRhZ1xuICAgIHRoaXMuZWxDbHVtcEFsZXJ0LnN0eWxlLmRpc3BsYXkgPVxuICAgICAgcmVhZGluZy5jbHVtcEFjdGl2ZSAmJiB0aGlzLmRyaWZ0VG9vbFVubG9ja2VkID8gJ2lubGluZScgOiAnbm9uZSc7XG5cbiAgICAvLyBOZXV0cmlubyBmbHV4IHNlbnNvciBzdGF0dXNcbiAgICBpZiAodGhpcy5uZXV0cmlub1Rvb2xVbmxvY2tlZCkge1xuICAgICAgdGhpcy5lbFJlYWRvdXROZXV0cmluby50ZXh0Q29udGVudCA9IG5pZ2h0Lm5ldXRyaW5vU3Bpa2UgPyAnU1VSR0UgKDkuNFx1MDNDMykhJyA6ICdOT1JNQUwgKDAuMlx1MDNDMyknO1xuICAgICAgdGhpcy5lbENoaXBOZXV0cmluby5jbGFzc0xpc3QudG9nZ2xlKCdkYW5nZXInLCBuaWdodC5uZXV0cmlub1NwaWtlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAodHM6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsICh0cyAtIHRoaXMubGFzdFRzKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RUcyA9IHRzO1xuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH07XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IHNlbGYuc2NyZWVuID09PSAnc3VtbWFyeScgPyAnZ2FtZW92ZXInIDogc2VsZi5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IHNlbGYuc2NvcmUsXG4gICAgICAgICAgbmlnaHRJbmRleDogc2VsZi5uaWdodEluZGV4LFxuICAgICAgICAgIHRvdGFsTmlnaHRzOiBPQlNFUlZBVElPTl9OSUdIVFMubGVuZ3RoLFxuICAgICAgICAgIGR1c3RTb2x2ZWQ6IHNlbGYuZHVzdFNvbHZlZCxcbiAgICAgICAgICBsb2NrUGVyY2VudDogc2VsZi5sb2NrUGVyY2VudCxcbiAgICAgICAgICB0dXRvcmlhbEFjdGl2ZTogc2VsZi50dXRvcmlhbEFjdGl2ZSxcbiAgICAgICAgICBiYW5kVmlldzogc2VsZi5iYW5kVmlldyxcbiAgICAgICAgICBiYWRnZXM6IFsuLi5zZWxmLnJ1bkVhcm5lZEJhZGdlc10sXG4gICAgICAgICAgbGl2ZXM6IDEsXG4gICAgICAgICAgcGxheWVyOiB7IC4uLnNlbGYucGxheWVyUGFyYW1zIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihzdGVwRHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHNlbGYubGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICB9LFxuICAgICAgc2V0U2xpZGVycyhmcmVxOiBudW1iZXIsIG9wYWNpdHk6IG51bWJlciwgaXJSYXRpbzogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYucGxheWVyUGFyYW1zID0geyBwdWxzYXRpb25GcmVxOiBmcmVxLCBkdXN0T3BhY2l0eTogb3BhY2l0eSwgaXJUb1Zpc1JhdGlvOiBpclJhdGlvIH07XG4gICAgICAgIHNlbGYuZWxTbGlkZXJGcmVxLnZhbHVlID0gU3RyaW5nKGZyZXEpO1xuICAgICAgICBzZWxmLmVsU2xpZGVyT3BhY2l0eS52YWx1ZSA9IFN0cmluZyhvcGFjaXR5KTtcbiAgICAgICAgc2VsZi5lbFNsaWRlcklyLnZhbHVlID0gU3RyaW5nKGlyUmF0aW8pO1xuICAgICAgICBzZWxmLnN5bmNTbGlkZXJMYWJlbHMoKTtcbiAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbigwLjAxNik7XG4gICAgICB9LFxuICAgICAgc3VibWl0RGlhZ25vc2lzKGRpYWc6IEV2ZW50RGlhZ25vc2lzKSB7XG4gICAgICAgIHNlbGYuaGFuZGxlRGlhZ25vc2lzKGRpYWcpO1xuICAgICAgfSxcbiAgICAgIHNraXBUdXRvcmlhbCgpIHtcbiAgICAgICAgc2VsZi5lbmRUdXRvcmlhbChmYWxzZSk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgQVBJIGlzIHVuYXZhaWxhYmxlXG4gIH1cbiAgbmV3IEJldGVsZ2V1c2VPYnNlcnZhdG9yeUdhbWUoKTtcbn1cblxuYm9vdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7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
