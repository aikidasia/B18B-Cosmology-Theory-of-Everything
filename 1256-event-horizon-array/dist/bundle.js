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

  // src/data.ts
  var OBSERVATORIES = [
    {
      id: "alma",
      code: "ALMA",
      name: "Atacama Large Millimeter Array",
      location: "Atacama Desert, Chile",
      elevationM: 5e3,
      lat: -23.02,
      lon: -67.75,
      shortPairId: "apex",
      description: "66 linked radio dishes high in the dry Chilean Andes \u2014 the powerhouse anchor of the array."
    },
    {
      id: "apex",
      code: "APEX",
      name: "Atacama Pathfinder Experiment",
      location: "Atacama Desert, Chile",
      elevationM: 5100,
      lat: -17.5,
      lon: -55,
      shortPairId: "alma",
      description: "Neighbor to ALMA. Linking APEX + ALMA stitches overlapping feeds to calibrate signal brightness."
    },
    {
      id: "spt",
      code: "SPT",
      name: "South Pole Telescope",
      location: "Amundsen-Scott Station, Antarctica",
      elevationM: 2835,
      lat: -79.5,
      lon: -35,
      description: "Freezing polar air has almost zero water vapor, creating crystal-clear north-south baselines."
    },
    {
      id: "lmt",
      code: "LMT",
      name: "Large Millimeter Telescope",
      location: "Sierra Negra Volcano, Mexico",
      elevationM: 4600,
      lat: 18.98,
      lon: -97.31,
      description: "A giant 50-meter dish perched atop an extinct Mexican volcano, bridging North and South America."
    },
    {
      id: "smt",
      code: "SMT",
      name: "Submillimeter Telescope",
      location: "Mount Graham, Arizona",
      elevationM: 3185,
      lat: 33.5,
      lon: -110.5,
      description: "High-altitude desert observatory in Arizona providing mid-length western baselines."
    },
    {
      id: "sma",
      code: "SMA",
      name: "Submillimeter Array",
      location: "Maunakea, Hawaii",
      elevationM: 4080,
      lat: 16.5,
      lon: -156.5,
      shortPairId: "jcmt",
      description: "Eight mountain-top dishes in the mid-Pacific that stretch the virtual lens westward."
    },
    {
      id: "jcmt",
      code: "JCMT",
      name: "James Clerk Maxwell Telescope",
      location: "Maunakea, Hawaii",
      elevationM: 4092,
      lat: 27.5,
      lon: -144.5,
      shortPairId: "sma",
      description: "Sits beside SMA on Maunakea. Linking SMA + JCMT stitches short-baseline Pacific feeds."
    },
    {
      id: "pv",
      code: "PV",
      name: "IRAM 30-Meter Telescope",
      location: "Pico Veleta, Spain",
      elevationM: 2850,
      lat: 37.07,
      lon: -3.39,
      description: "European mountain observatory creating massive trans-Atlantic baselines across the globe."
    }
  ];
  var TARGETS = {
    m87: {
      id: "m87",
      name: "M87*",
      subtitle: "Messier 87 Galaxy Core",
      distanceLabel: "55 Million Light-Years",
      massLabel: "6.5 Billion Suns",
      targetCoverage: 85,
      targetClarity: 80,
      requiredStitches: 1,
      ringTiltRad: 0.28,
      dopplerAngleRad: Math.PI * 0.58,
      // Bright bottom-left Doppler beaming like real M87*
      flickerSpeed: 0,
      scatteringStrength: 0.08,
      baseOptimalFreq: 230,
      freqDriftRange: 22,
      freqDriftSpeed: 0.22,
      baseNoiseLevel: 38,
      facts: [
        {
          label: "Coin on the Moon",
          text: "Photographing M87* from 55 million light-years away takes the same sharpness as reading the date on a coin sitting on the Moon!"
        },
        {
          label: "Doppler Beaming",
          text: "The bottom of the glowing amber ring looks brighter because superheated gas is swirling toward Earth at nearly the speed of light."
        },
        {
          label: "Earth-Sized Lens",
          text: "By syncing atomic clocks at observatories from Antarctica to Hawaii and Spain, scientists turned the entire planet into one virtual telescope."
        }
      ]
    },
    sgra: {
      id: "sgra",
      name: "Sagittarius A*",
      subtitle: "Heart of Our Milky Way",
      distanceLabel: "27,000 Light-Years",
      massLabel: "4 Million Suns",
      targetCoverage: 90,
      targetClarity: 84,
      requiredStitches: 2,
      ringTiltRad: -0.22,
      dopplerAngleRad: Math.PI * 0.2,
      flickerSpeed: 1.85,
      // Fast-orbiting glowing hot-spots!
      scatteringStrength: 0.34,
      // Interstellar plasma haze toward Galactic Center
      baseOptimalFreq: 305,
      // Higher frequency cuts through interstellar scattering
      freqDriftRange: 38,
      freqDriftSpeed: 0.42,
      baseNoiseLevel: 54,
      facts: [
        {
          label: "Fast-Flickering Giant",
          text: "Because Sgr A* is 1,500\xD7 smaller than M87*, glowing gas zips around it in just minutes \u2014 like trying to take a crisp photo of a puppy chasing its tail!"
        },
        {
          label: "Galactic Haze",
          text: "Looking through our Milky Way disk means peering through turbulent interstellar gas. Tuning to higher radio frequencies (230\u2013345 GHz) cuts through the fog."
        },
        {
          label: "Our Cosmic Anchor",
          text: "Sagittarius A* sits 27,000 light-years away at the center of our home galaxy, proving that even the Milky Way harbors a supermassive black hole."
        }
      ]
    }
  };
  var CONCEPT_CARDS = {
    welcome: {
      id: "welcome",
      badge: "MISSION BRIEFING",
      title: "Turn Earth Into a Giant Telescope",
      summary: "A single radio dish is too small to see a black hole shadow. As EHT Director, you will link mountain-top radio telescopes across Earth using atomic clocks.",
      analogy: "Think of each pair of dishes as two tiny pieces of a planet-sized camera lens. The farther apart they are, the sharper the photo!",
      actionHint: "Tap or drag between two glowing dishes on Earth to link your first baseline."
    },
    vlbi: {
      id: "vlbi",
      badge: "NEW CONCEPT: VLBI BASELINE",
      title: "Very Long Baseline Interferometry",
      summary: "You just linked a VLBI baseline! Atomic clocks timestamp incoming radio waves to a trillionth of a second so two distant dishes act like one huge lens.",
      analogy: "Two eyes give you depth perception; two radio dishes thousands of miles apart give astronomers super-sharp vision across the universe.",
      actionHint: "Link more dishes across Earth, then rotate Earth to sweep your virtual lens!"
    },
    earth_rotation: {
      id: "earth_rotation",
      badge: "NEW CONCEPT: UV COVERAGE",
      title: "Earth Rotation Aperture Synthesis",
      summary: "As Earth spins, each baseline sweeps a curved arc across the virtual lens (shown on the black hole scope). More arcs mean more UV Coverage!",
      analogy: "Imagine painting a circular portrait on a spinning pottery wheel \u2014 each dish pair is a paintbrush filling in another ring of detail.",
      actionHint: "Keep Earth spinning (or scrub the rotation dial) and add baselines at different angles."
    },
    phase_noise: {
      id: "phase_noise",
      badge: "ALERT: ATMOSPHERIC NOISE",
      title: "Phase Noise & Signal Blur",
      summary: "Water vapor in Earth\u2019s atmosphere slows down radio waves randomly. When phase noise spikes, the oscilloscope jitters and the black hole image turns fuzzy!",
      analogy: "It is like looking at a coin at the bottom of a rippling swimming pool \u2014 the ripples scramble the image until you filter them out.",
      actionHint: "Adjust the Spectral Filter slider to match the glowing green Clean Window."
    },
    spectral_filter: {
      id: "spectral_filter",
      badge: "TOOL: SPECTRAL FILTER",
      title: "Isolating Clean Radio Frequencies",
      summary: "Radio waves at different frequencies pass through clouds differently. Tuning your Spectral Filter locks onto the clearest radio band and sharpens Signal Clarity.",
      analogy: "Just like tuning a car radio away from static to hear a crystal-clear music station!",
      actionHint: "Keep your tuner centered on the green Clean Window as weather shifts."
    },
    baseline_stitching: {
      id: "baseline_stitching",
      badge: "TECHNIQUE: BASELINE STITCHING",
      title: "Closure-Phase Triangles & Overlapping Feeds",
      summary: "You stitched a baseline! Connecting 3 dishes into a closed triangle (or linking close neighbors like ALMA+APEX or SMA+JCMT) bridges coverage gaps and cancels atmospheric wobble.",
      analogy: "If three friends compare notes on the same shaky photo, they can cancel out the camera shake and stitch one crisp panorama.",
      actionHint: "Build golden stitched triangles to boost both UV Coverage and Signal Clarity!"
    },
    doppler_beaming: {
      id: "doppler_beaming",
      badge: "ASTROPHYSICS: DOPPLER BEAMING",
      title: "Why One Side Glows Brighter",
      summary: "Notice the bright golden crescent on one side of the ring? Superheated plasma orbits at near light-speed \u2014 the side rushing toward Earth beams brighter!",
      analogy: "Just like an ambulance siren sounds higher-pitched as it races toward you, fast-moving light looks brighter when racing toward our telescopes.",
      actionHint: "Reach target UV Coverage and Signal Clarity to snap the ring into sharp focus!"
    },
    sgra_flicker: {
      id: "sgra_flicker",
      badge: "TARGET 2: SAGITTARIUS A*",
      title: "Fast Flickering & Galactic Haze",
      summary: "Sagittarius A* sits at the center of our Milky Way. It is much smaller than M87*, so glowing hot-spots whip around its ring in minutes, and thick interstellar gas scatters the waves!",
      analogy: "Imaging M87* was like photographing a mountain; imaging Sgr A* is like snapping a sharp photo of a puppy chasing its tail through fog!",
      actionHint: "Tune toward higher frequencies (280\u2013345 GHz) and stitch 2+ triangles to lock focus."
    }
  };
  var FREQUENCY_PRESETS = [
    { label: "215 GHz", value: 215 },
    { label: "230 GHz", value: 230 },
    { label: "260 GHz", value: 260 },
    { label: "310 GHz", value: 310 },
    { label: "345 GHz", value: 345 }
  ];
  var CONTINENT_POLYGONS = [
    // North America
    [
      [60, -140],
      [64, -120],
      [55, -95],
      [50, -65],
      [40, -72],
      [28, -82],
      [20, -90],
      [14, -86],
      [19, -104],
      [32, -117],
      [48, -125],
      [58, -138]
    ],
    // South America
    [
      [10, -76],
      [8, -60],
      [-5, -36],
      [-22, -41],
      [-38, -58],
      [-54, -68],
      [-46, -75],
      [-20, -71],
      [-4, -81],
      [6, -78]
    ],
    // Europe
    [
      [36, -9],
      [43, -9],
      [48, -4],
      [54, 8],
      [62, 10],
      [66, 28],
      [56, 36],
      [46, 30],
      [40, 22],
      [38, 12],
      [36, -5]
    ],
    // Africa
    [
      [35, -6],
      [33, 12],
      [30, 32],
      [12, 46],
      [-10, 40],
      [-34, 24],
      [-33, 18],
      [-15, 12],
      [5, 5],
      [14, -16],
      [28, -12]
    ],
    // Antarctica
    [
      [-70, -170],
      [-68, -120],
      [-65, -60],
      [-70, 0],
      [-68, 60],
      [-72, 120],
      [-74, 175]
    ],
    // Greenland
    [
      [60, -45],
      [72, -55],
      [80, -35],
      [74, -20],
      [64, -38]
    ]
  ];

  // src/renderer.ts
  var ObservatoryRenderer = class {
    canvas;
    ctx;
    bgImg = null;
    dishImg = null;
    bhCanvas;
    bhCtx;
    layout;
    projected = [];
    // Pointer drag-to-link visual state
    dragFromObsId = null;
    dragPointerX = 0;
    dragPointerY = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D canvas context");
      this.ctx = ctx;
      this.bhCanvas = document.createElement("canvas");
      this.bhCanvas.width = 240;
      this.bhCanvas.height = 240;
      const bhCtx = this.bhCanvas.getContext("2d");
      if (!bhCtx) throw new Error("Could not initialize offscreen black hole canvas");
      this.bhCtx = bhCtx;
      this.layout = {
        width: 1280,
        height: 720,
        isPortrait: false,
        globeX: 340,
        globeY: 360,
        globeR: 200,
        scopeX: 930,
        scopeY: 260,
        scopeR: 150,
        oscX: 730,
        oscY: 450,
        oscW: 400,
        oscH: 110
      };
      this.loadAssets();
      this.resize();
    }
    loadAssets() {
      const bg = new Image();
      bg.src = "assets/images/deep_space_bg.png";
      bg.onload = () => {
        this.bgImg = bg;
      };
      const dish = new Image();
      dish.src = "assets/images/dish_icon.png";
      dish.onload = () => {
        this.dishImg = dish;
      };
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, window.innerWidth);
      const h = Math.max(320, window.innerHeight);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const isPortrait = h > w * 1.05 || w < 660;
      const isShortLandscape = !isPortrait && h < 480;
      const topSafe = isShortLandscape ? 94 : isPortrait ? 214 : 108;
      const bottomSafe = isShortLandscape ? 72 : isPortrait ? 196 : 114;
      const playH = Math.max(150, h - topSafe - bottomSafe);
      if (isPortrait) {
        const padX = 14;
        const globeZoneH = playH * 0.45;
        const scopeZoneH = playH * 0.35;
        const oscZoneH = Math.max(62, playH * 0.18);
        const globeR = Math.max(58, Math.min((w - padX * 2) * 0.38, globeZoneH * 0.45));
        const globeX = w * 0.5;
        const globeY = topSafe + globeZoneH * 0.5;
        const scopeR = Math.max(48, Math.min((w - padX * 2) * 0.32, scopeZoneH * 0.44));
        const scopeX = w * 0.5;
        const scopeY = topSafe + globeZoneH + scopeZoneH * 0.5;
        const oscW = Math.min(w - padX * 2, 460);
        const oscX = (w - oscW) * 0.5;
        const oscY = topSafe + globeZoneH + scopeZoneH + 4;
        this.layout = {
          width: w,
          height: h,
          isPortrait: true,
          globeX,
          globeY,
          globeR,
          scopeX,
          scopeY,
          scopeR,
          oscX,
          oscY,
          oscW,
          oscH: Math.min(78, oscZoneH)
        };
      } else {
        const leftW = w * 0.51;
        const rightW = w - leftW;
        const globeR = Math.max(76, Math.min(leftW * 0.4, playH * 0.43));
        const globeX = leftW * 0.5 + 8;
        const globeY = topSafe + playH * 0.5;
        const oscH = isShortLandscape ? Math.min(72, playH * 0.28) : Math.min(114, playH * 0.24);
        const oscW = Math.min(rightW - 44, 480);
        const scopeZoneH = playH - oscH - 18;
        const scopeR = Math.max(62, Math.min(rightW * 0.38, scopeZoneH * 0.45));
        const scopeX = leftW + rightW * 0.5 - 6;
        const scopeY = topSafe + scopeZoneH * 0.5;
        const oscX = scopeX - oscW * 0.5;
        const oscY = topSafe + scopeZoneH + 12;
        this.layout = {
          width: w,
          height: h,
          isPortrait: false,
          globeX,
          globeY,
          globeR,
          scopeX,
          scopeY,
          scopeR,
          oscX,
          oscY,
          oscW,
          oscH
        };
      }
    }
    hitTestObservatory(px, py) {
      let best = null;
      let bestDist = 30;
      for (const p of this.projected) {
        if (!p.visible) continue;
        const d = Math.hypot(px - p.x, py - p.y);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      return best;
    }
    isInsideGlobe(px, py) {
      const d = Math.hypot(px - this.layout.globeX, py - this.layout.globeY);
      return d <= this.layout.globeR * 1.08;
    }
    render(sim) {
      const ctx = this.ctx;
      const { width, height } = this.layout;
      ctx.fillStyle = "#04060a";
      ctx.fillRect(0, 0, width, height);
      if (this.bgImg) {
        const imgRatio = this.bgImg.width / this.bgImg.height;
        const viewRatio = width / height;
        let dw = width;
        let dh = height;
        let dx = 0;
        let dy = 0;
        if (viewRatio > imgRatio) {
          dh = width / imgRatio;
          dy = (height - dh) * 0.5;
        } else {
          dw = height * imgRatio;
          dx = (width - dw) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.62;
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
        ctx.restore();
      }
      this.drawBackgroundGraticule(ctx, width, height);
      this.projected = sim.projectObservatories(this.layout.globeX, this.layout.globeY, this.layout.globeR);
      this.drawEarthArray(ctx, sim);
      this.drawBlackHoleScope(ctx, sim);
      if (sim.screen !== "title") {
        this.drawOscilloscope(ctx, sim);
      }
    }
    drawBackgroundGraticule(ctx, w, h) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 174, 66, 0.045)";
      ctx.lineWidth = 1;
      const step = 48;
      ctx.beginPath();
      for (let x = w % step * 0.5; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = h % step * 0.5; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      ctx.restore();
    }
    drawEarthArray(ctx, sim) {
      const { globeX: cx, globeY: cy, globeR: r } = this.layout;
      ctx.save();
      const halo = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.22);
      halo.addColorStop(0, "rgba(56, 232, 255, 0.14)");
      halo.addColorStop(0.55, "rgba(255, 148, 36, 0.06)");
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.22, 0, Math.PI * 2);
      ctx.fill();
      const sphereGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      sphereGrad.addColorStop(0, "#101d2e");
      sphereGrad.addColorStop(0.65, "#070f1a");
      sphereGrad.addColorStop(1, "#03060c");
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = "rgba(56, 232, 255, 0.11)";
      ctx.lineWidth = 1;
      for (let lat = -60; lat <= 60; lat += 30) {
        const y = cy - Math.sin(lat * Math.PI / 180) * r;
        const halfW = Math.cos(lat * Math.PI / 180) * r;
        ctx.beginPath();
        ctx.moveTo(cx - halfW, y);
        ctx.lineTo(cx + halfW, y);
        ctx.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const lon = i * Math.PI / 6 + sim.earthAngle;
        const cosL = Math.cos(lon);
        ctx.strokeStyle = cosL > 0 ? "rgba(56, 232, 255, 0.13)" : "rgba(56, 232, 255, 0.04)";
        ctx.beginPath();
        for (let latDeg = -85; latDeg <= 85; latDeg += 10) {
          const latR = latDeg * Math.PI / 180;
          const px = cx + Math.cos(latR) * Math.sin(lon) * r;
          const py = cy - Math.sin(latR) * r;
          if (latDeg === -85) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      const toRad = Math.PI / 180;
      ctx.fillStyle = "rgba(255, 165, 64, 0.12)";
      ctx.strokeStyle = "rgba(255, 180, 78, 0.34)";
      ctx.lineWidth = 1.25;
      for (const poly of CONTINENT_POLYGONS) {
        let visibleCount = 0;
        const pts = [];
        for (const [lat, lon] of poly) {
          const latR = lat * toRad;
          const lonR = lon * toRad + sim.earthAngle;
          const z = Math.cos(latR) * Math.cos(lonR);
          if (z > -0.05) visibleCount++;
          pts.push({
            x: cx + Math.cos(latR) * Math.sin(lonR) * r,
            y: cy - Math.sin(latR) * r,
            z
          });
        }
        if (visibleCount < 2) continue;
        ctx.beginPath();
        let started = false;
        for (const pt of pts) {
          if (pt.z < -0.15) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(pt.x, pt.y);
            started = true;
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        }
        if (started) {
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      const projMap = new Map(this.projected.map((p) => [p.obs.id, p]));
      for (const [idA, idB, idC] of sim.stitchedTriangles) {
        const pA = projMap.get(idA);
        const pB = projMap.get(idB);
        const pC = projMap.get(idC);
        if (!pA || !pB || !pC || !pA.visible || !pB.visible || !pC.visible) continue;
        ctx.fillStyle = "rgba(255, 196, 68, 0.13)";
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.lineTo(pC.x, pC.y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(255, 178, 72, 0.42)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      const pulseT = sim.elapsedTime * 0.75 % 1;
      for (const link of sim.links) {
        const pA = projMap.get(link.a);
        const pB = projMap.get(link.b);
        if (!pA || !pB) continue;
        const bothVisible = pA.visible && pB.visible;
        const alpha = bothVisible ? 0.92 : 0.25;
        const midX = (pA.x + pB.x) * 0.5;
        const midY = (pA.y + pB.y) * 0.5;
        const dx = midX - cx;
        const dy = midY - cy;
        const ctrlX = midX + dx * 0.18;
        const ctrlY = midY + dy * 0.18;
        ctx.save();
        ctx.strokeStyle = link.stitched ? `rgba(255, 200, 70, ${alpha})` : `rgba(56, 232, 255, ${alpha})`;
        ctx.lineWidth = link.stitched ? 2.8 : 2;
        ctx.shadowColor = link.stitched ? "#ffb732" : "#38e8ff";
        ctx.shadowBlur = bothVisible ? 10 : 0;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.quadraticCurveTo(ctrlX, ctrlY, pB.x, pB.y);
        ctx.stroke();
        if (bothVisible) {
          const inv = 1 - pulseT;
          const px = inv * inv * pA.x + 2 * inv * pulseT * ctrlX + pulseT * pulseT * pB.x;
          const py = inv * inv * pA.y + 2 * inv * pulseT * ctrlY + pulseT * pulseT * pB.y;
          ctx.fillStyle = link.stitched ? "#fff5cc" : "#c6fbff";
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (this.dragFromObsId) {
        const from = projMap.get(this.dragFromObsId);
        if (from) {
          ctx.save();
          ctx.strokeStyle = "rgba(255, 210, 100, 0.85)";
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(this.dragPointerX, this.dragPointerY);
          ctx.stroke();
          ctx.restore();
        }
      }
      const linkedIds = /* @__PURE__ */ new Set();
      for (const l of sim.links) {
        linkedIds.add(l.a);
        linkedIds.add(l.b);
      }
      for (const p of this.projected) {
        if (!p.visible) continue;
        const isSelected = sim.selectedObsId === p.obs.id || this.dragFromObsId === p.obs.id;
        const isHovered = sim.hoveredObsId === p.obs.id;
        const isLinked = linkedIds.has(p.obs.id);
        const isTutorialTarget = sim.screen === "playing" && sim.tutorial.active && sim.tutorial.step === 0 && (p.obs.id === "alma" || p.obs.id === "lmt");
        const nodeR = isSelected || isHovered ? 13 : 10;
        ctx.save();
        if (isTutorialTarget || isSelected) {
          const pulseR = nodeR + 6 + Math.sin(sim.elapsedTime * 6) * 4;
          ctx.strokeStyle = isSelected ? "#38e8ff" : "#ffb838";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, pulseR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = isSelected ? "#15374a" : isLinked ? "#2a1d0b" : "#0b1524";
        ctx.strokeStyle = isSelected ? "#38e8ff" : isLinked ? "#ffb838" : "#7ac8e0";
        ctx.lineWidth = isSelected || isHovered ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, nodeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (this.dishImg) {
          const iconSize = nodeR * 1.65;
          ctx.drawImage(this.dishImg, p.x - iconSize * 0.5, p.y - iconSize * 0.5, iconSize, iconSize);
        } else {
          ctx.fillStyle = "#ffb838";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = '700 11px "ChakraPetch", monospace';
        const label = p.obs.code;
        const tw = ctx.measureText(label).width;
        const lx = p.x - tw * 0.5 - 4;
        const ly = p.y + nodeR + 4;
        ctx.fillStyle = "rgba(4, 7, 14, 0.84)";
        ctx.strokeStyle = isLinked ? "rgba(255, 184, 56, 0.65)" : "rgba(122, 200, 224, 0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(lx, ly, tw + 8, 15, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isLinked ? "#ffd27a" : "#d6f4ff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, p.x, ly + 8);
        ctx.restore();
      }
      if (!this.layout.isPortrait && this.layout.height >= 450) {
        ctx.save();
        ctx.font = '700 12px "ChakraPetch", sans-serif';
        ctx.fillStyle = "rgba(255, 204, 120, 0.85)";
        ctx.textAlign = "center";
        ctx.fillText("GLOBAL OBSERVATORY ARRAY (VLBI)", cx, cy - r - 12);
        ctx.restore();
      }
      ctx.restore();
    }
    drawBlackHoleScope(ctx, sim) {
      const { scopeX: cx, scopeY: cy, scopeR: r } = this.layout;
      const cfg = sim.getTarget();
      const covNorm = sim.screen === "title" ? 1 : sim.uvCoverage / 100;
      const clarityNorm = sim.screen === "title" ? 1 : sim.signalClarity / 100;
      const noiseNorm = sim.screen === "title" ? 0 : sim.phaseNoise / 100;
      this.renderBlackHoleBuffer(sim, covNorm, clarityNorm, noiseNorm);
      ctx.save();
      ctx.fillStyle = "#030407";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
      ctx.clip();
      const blurPx = sim.focusLocked || sim.screen === "title" ? 0.5 : Math.max(0.8, (1 - covNorm) * 11 + noiseNorm * 9);
      ctx.save();
      ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
      const jitterX = noiseNorm > 0.25 ? Math.sin(sim.elapsedTime * 37) * noiseNorm * 5 : 0;
      const jitterY = noiseNorm > 0.25 ? Math.cos(sim.elapsedTime * 29) * noiseNorm * 4 : 0;
      ctx.drawImage(this.bhCanvas, cx - r + jitterX, cy - r + jitterY, r * 2, r * 2);
      if (noiseNorm > 0.22 && !sim.focusLocked && sim.screen !== "title") {
        ctx.globalAlpha = Math.min(0.45, noiseNorm * 0.5);
        const offset = noiseNorm * 14;
        ctx.drawImage(
          this.bhCanvas,
          cx - r + Math.cos(sim.elapsedTime * 6) * offset,
          cy - r + Math.sin(sim.elapsedTime * 5) * offset,
          r * 2,
          r * 2
        );
      }
      ctx.restore();
      if (sim.showUvOverlay && sim.screen !== "title") {
        ctx.save();
        ctx.strokeStyle = "rgba(56, 232, 255, 0.14)";
        ctx.lineWidth = 1;
        for (const ringFrac of [0.35, 0.65, 0.92]) {
          ctx.beginPath();
          ctx.arc(cx, cy, r * ringFrac, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let i = 0; i < sim.uvPoints.length; i++) {
          const pt = sim.uvPoints[i];
          ctx.fillStyle = pt.stitched ? "rgba(255, 206, 84, 0.45)" : "rgba(56, 232, 255, 0.36)";
          ctx.fillRect(cx + pt.u * r * 0.9 - 1.2, cy - pt.v * r * 0.9 - 1.2, 2.4, 2.4);
        }
        ctx.restore();
      }
      if (sim.focusFlashTimer > 0) {
        ctx.fillStyle = `rgba(255, 224, 150, ${sim.focusFlashTimer / 1.4 * 0.45})`;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      ctx.restore();
      ctx.strokeStyle = sim.focusLocked ? "#34f59a" : "rgba(255, 178, 72, 0.55)";
      ctx.lineWidth = sim.focusLocked ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 178, 72, 0.35)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI * 2 / 24;
        const inner = i % 6 === 0 ? r - 8 : r - 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3));
        ctx.stroke();
      }
      if (!this.layout.isPortrait && this.layout.height >= 450) {
        ctx.font = '700 12px "ChakraPetch", sans-serif';
        ctx.fillStyle = sim.focusLocked ? "#34f59a" : "rgba(255, 204, 120, 0.85)";
        ctx.textAlign = "center";
        const statusText = sim.screen === "title" ? "EVENT HORIZON INTERFEROMETRY" : sim.focusLocked ? `${cfg.name} \u2014 SHARP FOCUS LOCKED` : `${cfg.name} RECONSTRUCTION (${cfg.distanceLabel})`;
        ctx.fillText(statusText, cx, cy - r - 12);
      }
      ctx.restore();
    }
    renderBlackHoleBuffer(sim, covNorm, clarityNorm, noiseNorm) {
      const bctx = this.bhCtx;
      const size = this.bhCanvas.width;
      const half = size * 0.5;
      const cfg = sim.getTarget();
      bctx.clearRect(0, 0, size, size);
      bctx.fillStyle = "#020306";
      bctx.fillRect(0, 0, size, size);
      const ringStrength = 0.25 + covNorm * 0.75;
      const ringR = size * 0.255;
      const outerGlow = bctx.createRadialGradient(half, half, ringR * 0.55, half, half, ringR * 1.9);
      outerGlow.addColorStop(0, `rgba(255, 118, 18, ${0.42 * ringStrength})`);
      outerGlow.addColorStop(0.5, `rgba(210, 68, 8, ${0.22 * ringStrength})`);
      outerGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      bctx.fillStyle = outerGlow;
      bctx.beginPath();
      bctx.arc(half, half, ringR * 1.9, 0, Math.PI * 2);
      bctx.fill();
      bctx.save();
      bctx.globalCompositeOperation = "lighter";
      const segments = 72;
      for (let i = 0; i < segments; i++) {
        const a = i / segments * Math.PI * 2;
        const doppler = 0.42 + 0.58 * (0.5 + 0.5 * Math.cos(a - cfg.dopplerAngleRad));
        let hotspot = 0;
        if (cfg.flickerSpeed > 0) {
          const orbit = sim.elapsedTime * cfg.flickerSpeed;
          const h1 = Math.max(0, Math.cos(a - orbit)) ** 6;
          const h2 = Math.max(0, Math.cos(a - orbit * 0.72 + 2.1)) ** 5;
          const h3 = Math.max(0, Math.cos(a - orbit * 1.15 + 4.3)) ** 7;
          hotspot = (h1 * 0.7 + h2 * 0.55 + h3 * 0.5) * (0.6 + 0.4 * clarityNorm);
        }
        const gapMask = covNorm >= 0.85 ? 1 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(a * 3 + sim.earthAngle * 2));
        const intensity = Math.min(1.35, (doppler * 0.78 + hotspot) * ringStrength * gapMask);
        const px = half + Math.cos(a) * ringR;
        const py = half + Math.sin(a) * ringR;
        const puffR = size * (0.095 + (1 - clarityNorm) * 0.045);
        const g = bctx.createRadialGradient(px, py, 0, px, py, puffR);
        g.addColorStop(0, `rgba(255, 240, 195, ${Math.min(1, intensity * 0.55)})`);
        g.addColorStop(0.4, `rgba(255, 146, 26, ${Math.min(1, intensity * 0.42)})`);
        g.addColorStop(1, "rgba(180, 42, 0, 0)");
        bctx.fillStyle = g;
        bctx.beginPath();
        bctx.arc(px, py, puffR, 0, Math.PI * 2);
        bctx.fill();
      }
      const photonAlpha = Math.max(0, (covNorm * clarityNorm - 0.35) * 1.15);
      if (photonAlpha > 0.02) {
        bctx.strokeStyle = `rgba(255, 242, 200, ${Math.min(0.95, photonAlpha)})`;
        bctx.lineWidth = 2.2;
        bctx.beginPath();
        bctx.arc(half, half, ringR * 0.84, 0, Math.PI * 2);
        bctx.stroke();
      }
      bctx.restore();
      const shadowR = ringR * 0.76;
      const shadowGrad = bctx.createRadialGradient(half, half, shadowR * 0.68, half, half, shadowR * 1.08);
      shadowGrad.addColorStop(0, "#010103");
      shadowGrad.addColorStop(0.82, "rgba(2, 2, 5, 0.96)");
      shadowGrad.addColorStop(1, "rgba(2, 2, 5, 0)");
      bctx.fillStyle = shadowGrad;
      bctx.beginPath();
      bctx.arc(half, half, shadowR * 1.08, 0, Math.PI * 2);
      bctx.fill();
      if (noiseNorm > 0.3 && !sim.focusLocked && sim.screen !== "title") {
        bctx.fillStyle = `rgba(255, 170, 60, ${noiseNorm * 0.16})`;
        const speckCount = Math.floor(noiseNorm * 35);
        for (let i = 0; i < speckCount; i++) {
          const sx = (Math.sin(i * 78.23 + sim.elapsedTime * 19) * 0.5 + 0.5) * size | 0;
          const sy = (Math.cos(i * 45.17 + sim.elapsedTime * 23) * 0.5 + 0.5) * size | 0;
          bctx.fillRect(sx, sy, 3, 2);
        }
      }
    }
    drawOscilloscope(ctx, sim) {
      const { oscX: x, oscY: y, oscW: w, oscH: h } = this.layout;
      const noiseNorm = sim.phaseNoise / 100;
      ctx.save();
      ctx.fillStyle = "rgba(5, 9, 16, 0.88)";
      ctx.strokeStyle = "rgba(255, 178, 72, 0.38)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();
      const waveW = w * 0.57;
      const specX = x + waveW + 8;
      const specW = w - waveW - 14;
      ctx.strokeStyle = "rgba(255, 178, 72, 0.1)";
      ctx.lineWidth = 1;
      const midY = y + h * 0.54;
      ctx.beginPath();
      ctx.moveTo(x + 8, midY);
      ctx.lineTo(x + waveW - 4, midY);
      ctx.moveTo(x + waveW + 2, y + 6);
      ctx.lineTo(x + waveW + 2, y + h - 6);
      ctx.stroke();
      ctx.save();
      ctx.strokeStyle = "rgba(255, 196, 86, 0.3)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      const amp = h * 0.27;
      for (let px = 0; px <= waveW - 14; px += 4) {
        const t = px / (waveW - 14) * Math.PI * 4 - sim.elapsedTime * 3.8;
        const wy = midY + Math.sin(t) * amp;
        if (px === 0) ctx.moveTo(x + 8 + px, wy);
        else ctx.lineTo(x + 8 + px, wy);
      }
      ctx.stroke();
      ctx.restore();
      ctx.save();
      const isClean = sim.signalClarity >= sim.getTarget().targetClarity;
      ctx.strokeStyle = isClean ? "#34f59a" : noiseNorm > 0.55 ? "#ff5e3a" : "#ffb838";
      ctx.lineWidth = 2;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      for (let px = 0; px <= waveW - 14; px += 3) {
        const frac = px / (waveW - 14);
        const t = frac * Math.PI * 4 - sim.elapsedTime * 3.8;
        const phaseJitter = Math.sin(frac * 29 + sim.elapsedTime * 17) * noiseNorm * 1.45;
        const staticBump = Math.sin(frac * 73 - sim.elapsedTime * 41) * noiseNorm * amp * 0.62;
        const wy = midY + Math.sin(t + phaseJitter) * amp + staticBump;
        if (px === 0) ctx.moveTo(x + 8 + px, wy);
        else ctx.lineTo(x + 8 + px, wy);
      }
      ctx.stroke();
      ctx.restore();
      ctx.font = '700 10px "ChakraPetch", sans-serif';
      ctx.fillStyle = "rgba(255, 210, 140, 0.82)";
      ctx.textAlign = "left";
      ctx.fillText("PHASE OSCILLOSCOPE", x + 10, y + 14);
      ctx.fillStyle = "rgba(56, 232, 255, 0.85)";
      ctx.fillText("SPECTRAL WINDOW (GHz)", specX + 2, y + 14);
      const barTop = y + 22;
      const barH = h - 32;
      const minF = 200;
      const maxF = 360;
      const optNorm = (sim.optimalFreq - minF) / (maxF - minF);
      const tuneNorm = (sim.tunedFreq - minF) / (maxF - minF);
      const winCenter = specX + optNorm * specW;
      const winW = Math.max(16, specW * 0.16);
      ctx.fillStyle = "rgba(52, 245, 154, 0.22)";
      ctx.strokeStyle = "rgba(52, 245, 154, 0.7)";
      ctx.lineWidth = 1;
      ctx.fillRect(Math.max(specX, winCenter - winW * 0.5), barTop, winW, barH);
      ctx.strokeRect(Math.max(specX, winCenter - winW * 0.5), barTop, winW, barH);
      const bins = 18;
      const binW = specW / bins;
      for (let i = 0; i < bins; i++) {
        const f = minF + (i + 0.5) / bins * (maxF - minF);
        const dist = Math.abs(f - sim.optimalFreq);
        const barFrac = Math.min(0.95, 0.14 + dist / 65 * 0.72 + Math.sin(i * 2.1 + sim.elapsedTime * 3) * 0.08);
        const bh = barFrac * barH;
        ctx.fillStyle = dist < 14 ? "rgba(52, 245, 154, 0.65)" : "rgba(255, 120, 48, 0.45)";
        ctx.fillRect(specX + i * binW + 1, barTop + barH - bh, Math.max(2, binW - 2), bh);
      }
      const tuneX = specX + Math.max(0, Math.min(1, tuneNorm)) * specW;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tuneX, barTop - 2);
      ctx.lineTo(tuneX, barTop + barH + 2);
      ctx.stroke();
      ctx.restore();
    }
  };

  // src/simulation.ts
  var UV_GRID_SIZE = 20;
  var EventHorizonSim = class {
    screen = "title";
    targetId = "m87";
    score = 0;
    lives = 3;
    // Compatibility with standard GameHandle contract
    completedTargets = /* @__PURE__ */ new Set();
    seenConcepts = /* @__PURE__ */ new Set();
    earthAngle = 1.35;
    // Radians — starts showing Americas + Hawaii + Spain + Antarctica
    spinSpeed = 1;
    // 0 = paused, 1 = normal, 2 = fast
    paused = false;
    elapsedTime = 0;
    links = [];
    selectedObsId = null;
    hoveredObsId = null;
    tunedFreq = 230;
    // GHz (range 200 to 360)
    optimalFreq = 230;
    // GHz
    stormPulse = 0;
    // 0..1 temporary atmospheric gust
    uvCoverage = 0;
    // 0..100
    signalClarity = 62;
    // 0..100
    phaseNoise = 38;
    // 0..100
    stitchedCount = 0;
    stitchedTriangles = [];
    uvPoints = [];
    uvBins = new Uint8Array(UV_GRID_SIZE * UV_GRID_SIZE);
    totalCircularBins = 0;
    focusLocked = false;
    focusFlashTimer = 0;
    focusHoldTimer = 0;
    showUvOverlay = true;
    tutorial = { active: true, step: 0 };
    noiseAlertTimer = 0;
    dopplerAlertSent = false;
    earthRotationAccum = 0;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.computeTotalCircularBins();
      this.resetTarget("m87", false);
    }
    computeTotalCircularBins() {
      let count = 0;
      const half = UV_GRID_SIZE / 2;
      for (let y = 0; y < UV_GRID_SIZE; y++) {
        for (let x = 0; x < UV_GRID_SIZE; x++) {
          const dx = (x + 0.5 - half) / half;
          const dy = (y + 0.5 - half) / half;
          const r2 = dx * dx + dy * dy;
          if (r2 <= 0.96 && r2 >= 0.04) {
            count++;
          }
        }
      }
      this.totalCircularBins = Math.max(1, count);
    }
    getTarget() {
      return TARGETS[this.targetId];
    }
    startGame() {
      this.screen = "playing";
      this.paused = false;
      this.resetTarget(this.targetId, false);
      this.callbacks.onStateChange();
    }
    selectTarget(id, triggerIntro = true) {
      this.targetId = id;
      this.resetTarget(id, triggerIntro);
      this.callbacks.onStateChange();
    }
    resetTarget(id, triggerIntro) {
      this.targetId = id;
      const cfg = TARGETS[id];
      this.links = [];
      this.selectedObsId = null;
      this.uvPoints = [];
      this.uvBins.fill(0);
      this.uvCoverage = 0;
      this.stitchedCount = 0;
      this.stitchedTriangles = [];
      this.focusLocked = false;
      this.focusFlashTimer = 0;
      this.focusHoldTimer = 0;
      this.earthAngle = 1.42;
      this.spinSpeed = 1;
      this.tunedFreq = id === "m87" ? 215 : 235;
      this.optimalFreq = cfg.baseOptimalFreq;
      this.phaseNoise = cfg.baseNoiseLevel;
      this.signalClarity = Math.max(20, 100 - this.phaseNoise);
      this.stormPulse = 0;
      this.noiseAlertTimer = 0;
      this.earthRotationAccum = 0;
      this.dopplerAlertSent = false;
      if (id === "m87" && !this.completedTargets.has("m87")) {
        this.tutorial = { active: true, step: 0 };
      } else {
        this.tutorial = { active: false, step: 4 };
      }
      if (triggerIntro && this.screen === "playing" && id === "sgra") {
        this.triggerConcept("sgra_flicker");
      }
    }
    triggerConcept(id) {
      if (this.seenConcepts.has(id)) return;
      this.seenConcepts.add(id);
      this.callbacks.onConceptTrigger(id);
    }
    setSpinSpeed(speed) {
      this.spinSpeed = Math.max(0, Math.min(2, speed));
      this.callbacks.onSfx("click");
      this.callbacks.onStateChange();
    }
    nudgeEarth(deltaRad) {
      this.earthAngle = (this.earthAngle + deltaRad + Math.PI * 2) % (Math.PI * 2);
      this.earthRotationAccum += Math.abs(deltaRad);
      if (this.links.length > 0) {
        this.sampleUVCoverage();
        if (this.tutorial.active && this.tutorial.step === 1 && this.earthRotationAccum > 0.35) {
          this.tutorial.step = 2;
          this.triggerConcept("phase_noise");
        }
      }
      this.callbacks.onStateChange();
    }
    setTunedFreq(freqGHz) {
      const clamped = Math.max(200, Math.min(360, Math.round(freqGHz)));
      if (clamped !== this.tunedFreq) {
        this.tunedFreq = clamped;
        const dist = Math.abs(this.tunedFreq - this.optimalFreq);
        if (dist <= 10) {
          this.callbacks.onSfx("filter");
          if (this.tutorial.active && this.tutorial.step === 2) {
            this.tutorial.step = 3;
            this.triggerConcept("spectral_filter");
          }
        }
        this.callbacks.onStateChange();
      }
    }
    clearLinks() {
      this.links = [];
      this.selectedObsId = null;
      this.recomputeStitches();
      this.callbacks.onSfx("click");
      this.callbacks.onStateChange();
    }
    toggleBaseline(obsAId, obsBId) {
      if (obsAId === obsBId) return false;
      const [a, b] = obsAId < obsBId ? [obsAId, obsBId] : [obsBId, obsAId];
      const id = `${a}__${b}`;
      const existingIdx = this.links.findIndex((l) => l.id === id);
      if (existingIdx >= 0) {
        this.links.splice(existingIdx, 1);
        this.recomputeStitches();
        this.callbacks.onSfx("click");
        this.callbacks.onStateChange();
        return false;
      }
      const obsA = OBSERVATORIES.find((o) => o.id === a);
      const obsB = OBSERVATORIES.find((o) => o.id === b);
      if (!obsA || !obsB) return false;
      const isShortPair = obsA.shortPairId === obsB.id || obsB.shortPairId === obsA.id;
      const lengthKm = this.computeGreatCircleKm(obsA, obsB);
      const prevStitched = this.stitchedCount;
      this.links.push({
        id,
        a,
        b,
        isShortPair,
        stitched: isShortPair,
        lengthKm
      });
      this.recomputeStitches();
      this.sampleUVCoverage();
      if (this.stitchedCount > prevStitched) {
        this.callbacks.onSfx("stitch");
        this.triggerConcept("baseline_stitching");
        if (this.tutorial.active && this.tutorial.step <= 3) {
          this.tutorial.step = 4;
          this.tutorial.active = false;
        }
      } else {
        this.callbacks.onSfx("link");
      }
      if (this.links.length === 1) {
        this.triggerConcept("vlbi");
        if (this.tutorial.active && this.tutorial.step === 0) {
          this.tutorial.step = 1;
        }
      }
      this.callbacks.onStateChange();
      return true;
    }
    recomputeStitches() {
      const adj = /* @__PURE__ */ new Map();
      for (const link of this.links) {
        link.stitched = link.isShortPair;
        if (!adj.has(link.a)) adj.set(link.a, /* @__PURE__ */ new Set());
        if (!adj.has(link.b)) adj.set(link.b, /* @__PURE__ */ new Set());
        adj.get(link.a).add(link.b);
        adj.get(link.b).add(link.a);
      }
      const triangles = [];
      const seenTri = /* @__PURE__ */ new Set();
      for (const link of this.links) {
        const neighborsA = adj.get(link.a);
        const neighborsB = adj.get(link.b);
        if (!neighborsA || !neighborsB) continue;
        for (const c of neighborsA) {
          if (neighborsB.has(c)) {
            const sorted = [link.a, link.b, c].sort();
            const key = sorted.join("|");
            if (!seenTri.has(key)) {
              seenTri.add(key);
              triangles.push(sorted);
            }
            link.stitched = true;
          }
        }
      }
      this.stitchedTriangles = triangles;
      const shortPairsCount = this.links.filter((l) => l.isShortPair).length;
      this.stitchedCount = triangles.length + shortPairsCount;
    }
    computeGreatCircleKm(a, b) {
      const toRad = Math.PI / 180;
      const dLat = (b.lat - a.lat) * toRad;
      const dLon = (b.lon - a.lon) * toRad;
      const lat1 = a.lat * toRad;
      const lat2 = b.lat * toRad;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
      return Math.round(2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h))));
    }
    projectObservatories(cx, cy, radius) {
      const toRad = Math.PI / 180;
      return OBSERVATORIES.map((obs) => {
        const latR = obs.lat * toRad;
        const lonR = obs.lon * toRad + this.earthAngle;
        const x3 = Math.cos(latR) * Math.sin(lonR);
        const y3 = -Math.sin(latR);
        const z3 = Math.cos(latR) * Math.cos(lonR);
        return {
          obs,
          x: cx + x3 * radius,
          y: cy + y3 * radius,
          z: z3,
          visible: z3 > -0.18
          // Slight limb tolerance so mountain-top dishes stay clickable smoothly
        };
      });
    }
    sampleUVCoverage() {
      const toRad = Math.PI / 180;
      const half = UV_GRID_SIZE / 2;
      for (const link of this.links) {
        const obsA = OBSERVATORIES.find((o) => o.id === link.a);
        const obsB = OBSERVATORIES.find((o) => o.id === link.b);
        if (!obsA || !obsB) continue;
        const latA = obsA.lat * toRad;
        const lonA = obsA.lon * toRad + this.earthAngle;
        const latB = obsB.lat * toRad;
        const lonB = obsB.lon * toRad + this.earthAngle;
        const ax = Math.cos(latA) * Math.sin(lonA);
        const ay = Math.sin(latA);
        const bx = Math.cos(latB) * Math.sin(lonB);
        const by = Math.sin(latB);
        const u = Math.max(-0.96, Math.min(0.96, (bx - ax) * 0.56));
        const v = Math.max(-0.96, Math.min(0.96, (by - ay) * 0.56));
        const brushRadius = link.stitched ? 2 : 1;
        this.stampUvBin(u, v, brushRadius, half);
        this.stampUvBin(-u, -v, brushRadius, half);
        if (this.uvPoints.length > 900) {
          this.uvPoints.splice(0, 2);
        }
        this.uvPoints.push({ u, v, stitched: link.stitched });
        this.uvPoints.push({ u: -u, v: -v, stitched: link.stitched });
      }
      let filled = 0;
      for (let y = 0; y < UV_GRID_SIZE; y++) {
        for (let x = 0; x < UV_GRID_SIZE; x++) {
          const dx = (x + 0.5 - half) / half;
          const dy = (y + 0.5 - half) / half;
          const r2 = dx * dx + dy * dy;
          if (r2 <= 0.96 && r2 >= 0.04 && this.uvBins[y * UV_GRID_SIZE + x] > 0) {
            filled++;
          }
        }
      }
      const stitchBridgeBonus = Math.min(14, this.stitchedCount * 5.5);
      const rawPct = filled / this.totalCircularBins * 100;
      this.uvCoverage = Math.min(100, Math.round(rawPct * 1.18 + (this.links.length > 0 ? stitchBridgeBonus : 0)));
    }
    stampUvBin(u, v, radius, half) {
      const gx = Math.floor((u + 1) * half);
      const gy = Math.floor((v + 1) * half);
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > radius * radius) continue;
          const nx = gx + dx;
          const ny = gy + dy;
          if (nx >= 0 && nx < UV_GRID_SIZE && ny >= 0 && ny < UV_GRID_SIZE) {
            this.uvBins[ny * UV_GRID_SIZE + nx] = 1;
          }
        }
      }
    }
    step(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.elapsedTime += clampedDt;
      if (this.screen === "title") {
        this.earthAngle = (this.earthAngle + clampedDt * 0.16) % (Math.PI * 2);
        return;
      }
      if (this.paused) return;
      const cfg = this.getTarget();
      const angularVel = this.spinSpeed === 0 ? 0 : this.spinSpeed === 1 ? 0.24 : 0.55;
      if (angularVel > 0) {
        const dTheta = angularVel * clampedDt;
        this.earthAngle = (this.earthAngle + dTheta) % (Math.PI * 2);
        if (this.links.length > 0) {
          this.earthRotationAccum += dTheta;
          this.sampleUVCoverage();
        }
      }
      if (this.tutorial.active && this.tutorial.step === 1 && this.earthRotationAccum > 0.55) {
        this.tutorial.step = 2;
        this.triggerConcept("earth_rotation");
      }
      this.optimalFreq = cfg.baseOptimalFreq + Math.sin(this.elapsedTime * cfg.freqDriftSpeed) * cfg.freqDriftRange + Math.cos(this.elapsedTime * cfg.freqDriftSpeed * 0.53) * (cfg.freqDriftRange * 0.35);
      const gustWave = Math.max(0, Math.sin(this.elapsedTime * (this.targetId === "sgra" ? 0.65 : 0.35) - 1.1));
      this.stormPulse = gustWave * gustWave;
      const freqError = Math.abs(this.tunedFreq - this.optimalFreq);
      const spectralNoise = Math.min(68, freqError * (this.targetId === "sgra" ? 1.15 : 0.95));
      const gustNoise = this.stormPulse * (this.targetId === "sgra" ? 22 : 14);
      const stitchReduction = Math.min(34, this.stitchedCount * 12);
      const linkPenalty = this.links.length === 0 ? 25 : 0;
      const targetNoise = Math.max(
        4,
        Math.min(96, cfg.baseNoiseLevel * 0.35 + spectralNoise + gustNoise + linkPenalty - stitchReduction)
      );
      this.phaseNoise += (targetNoise - this.phaseNoise) * Math.min(1, clampedDt * 3.5);
      this.signalClarity = Math.max(0, Math.min(100, Math.round(100 - this.phaseNoise)));
      if (this.links.length >= 1 && this.phaseNoise > 42) {
        this.noiseAlertTimer += clampedDt;
        if (this.noiseAlertTimer > 2.2 && !this.seenConcepts.has("phase_noise")) {
          this.callbacks.onSfx("noise");
          this.triggerConcept("phase_noise");
        }
      }
      if (this.targetId === "m87" && this.uvCoverage >= 45 && !this.dopplerAlertSent) {
        this.dopplerAlertSent = true;
        this.triggerConcept("doppler_beaming");
      }
      if (this.focusFlashTimer > 0) {
        this.focusFlashTimer = Math.max(0, this.focusFlashTimer - clampedDt);
      }
      if (!this.focusLocked) {
        const meetsCoverage = this.uvCoverage >= cfg.targetCoverage;
        const meetsClarity = this.signalClarity >= cfg.targetClarity;
        const meetsStitches = this.stitchedCount >= cfg.requiredStitches;
        if (meetsCoverage && meetsClarity && meetsStitches) {
          this.focusHoldTimer += clampedDt;
          if (this.focusHoldTimer >= 0.45) {
            this.focusLocked = true;
            this.focusFlashTimer = 1.4;
            const award = Math.round(500 + this.uvCoverage * 3 + this.signalClarity * 4 + this.stitchedCount * 120);
            this.score += award;
            this.completedTargets.add(this.targetId);
            this.callbacks.onSfx("focus");
            this.callbacks.onFocusLocked(cfg, award);
            this.callbacks.onStateChange();
          }
        } else {
          this.focusHoldTimer = Math.max(0, this.focusHoldTimer - clampedDt * 2);
        }
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    completedTargets: [],
    seenConcepts: [],
    muted: false
  };
  function getEl(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required DOM element #${id}`);
    return el;
  }
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
    }
    const canvas = getEl("game-canvas");
    const titleOverlay = getEl("title-overlay");
    const startBtn = getEl("btn-start");
    const hudRoot = getEl("hud-root");
    const targetBadge = getEl("btn-target-switch");
    const covVal = getEl("hud-cov-val");
    const covFill = getEl("hud-cov-fill");
    const clarVal = getEl("hud-clar-val");
    const clarFill = getEl("hud-clar-fill");
    const stitchVal = getEl("hud-stitch-val");
    const scoreVal = getEl("hud-score-val");
    const muteBtn = getEl("btn-mute");
    const glossaryBtn = getEl("btn-glossary");
    const tutorialBanner = getEl("tutorial-banner");
    const tutorialText = getEl("tutorial-text");
    const spinToggleBtn = getEl("btn-spin-toggle");
    const spinLeftBtn = getEl("btn-spin-left");
    const spinRightBtn = getEl("btn-spin-right");
    const freqSlider = getEl("freq-slider");
    const freqReadout = getEl("freq-readout");
    const freqPresetsRow = getEl("freq-presets");
    const clearLinksBtn = getEl("btn-clear-links");
    const uvToggleBtn = getEl("btn-uv-toggle");
    const obsInfoPill = getEl("obs-info-pill");
    const conceptModal = getEl("concept-modal");
    const conceptBadge = getEl("concept-badge");
    const conceptTitle = getEl("concept-title");
    const conceptSummary = getEl("concept-summary");
    const conceptAnalogy = getEl("concept-analogy");
    const conceptHint = getEl("concept-hint");
    const conceptCloseBtn = getEl("btn-concept-close");
    const focusModal = getEl("focus-modal");
    const focusTitle = getEl("focus-title");
    const focusSubtitle = getEl("focus-subtitle");
    const focusScoreLine = getEl("focus-score-line");
    const focusFactsList = getEl("focus-facts-list");
    const focusNextBtn = getEl("btn-focus-next");
    const focusStayBtn = getEl("btn-focus-stay");
    const glossaryModal = getEl("glossary-modal");
    const glossaryList = getEl("glossary-list");
    const glossaryCloseBtn = getEl("btn-glossary-close");
    const audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.65,
      muteStorageKey: "eht_array_muted",
      defaultSfxMinGapMs: 45
    });
    let audioUnlocked = false;
    let audioLoaded = false;
    const ensureAudio = () => {
      if (!audioUnlocked) {
        audioUnlocked = true;
        audio.unlock();
      }
      if (audioLoaded && !audio.isMuted()) {
        audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    };
    void audio.load({
      bgm: "assets/audio/ambient_observatory.mp3",
      click: "assets/audio/sfx_click.wav",
      link: "assets/audio/sfx_link.wav",
      stitch: "assets/audio/sfx_stitch.wav",
      filter: "assets/audio/sfx_filter.wav",
      noise: "assets/audio/sfx_noise.wav",
      focus: "assets/audio/sfx_focus.wav"
    }).then(() => {
      audioLoaded = true;
      if (audioUnlocked && !audio.isMuted()) {
        audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    });
    const conceptQueue = [];
    let activeConcept = null;
    const setModalOpenState = (open) => {
      if (sim.screen === "playing") {
        hudRoot.classList.toggle("hidden", open);
      }
      sim.paused = open;
    };
    const showNextConcept = () => {
      if (activeConcept || conceptQueue.length === 0) return;
      if (!focusModal.classList.contains("hidden")) return;
      const nextId = conceptQueue.shift();
      const card = CONCEPT_CARDS[nextId];
      if (!card) return;
      activeConcept = nextId;
      conceptBadge.textContent = card.badge;
      conceptTitle.textContent = card.title;
      conceptSummary.textContent = card.summary;
      conceptAnalogy.textContent = `Analogy: ${card.analogy}`;
      conceptHint.textContent = `Next Step: ${card.actionHint}`;
      conceptModal.classList.remove("hidden");
      setModalOpenState(true);
    };
    const closeConceptModal = () => {
      activeConcept = null;
      conceptModal.classList.add("hidden");
      if (conceptQueue.length > 0) {
        showNextConcept();
      } else if (focusModal.classList.contains("hidden") && glossaryModal.classList.contains("hidden")) {
        setModalOpenState(false);
      }
    };
    const openFocusModal = (cfg, award) => {
      conceptModal.classList.add("hidden");
      activeConcept = null;
      focusTitle.textContent = `${cfg.name} \u2014 FOCUS LOCKED!`;
      focusSubtitle.textContent = `${cfg.subtitle} \u2022 ${cfg.distanceLabel} \u2022 ${cfg.massLabel}`;
      focusScoreLine.textContent = `+${award} Director Points  |  Total Score: ${sim.score}`;
      focusFactsList.innerHTML = "";
      for (const fact of cfg.facts) {
        const item = document.createElement("div");
        item.className = "fact-card";
        item.innerHTML = `<div class="fact-label">${fact.label}</div><div class="fact-text">${fact.text}</div>`;
        focusFactsList.appendChild(item);
      }
      if (cfg.id === "m87") {
        focusNextBtn.textContent = "NEXT TARGET: SAGITTARIUS A*";
        focusNextBtn.dataset.next = "sgra";
      } else {
        focusNextBtn.textContent = "REPLAY M87* MISSION";
        focusNextBtn.dataset.next = "m87";
      }
      focusModal.classList.remove("hidden");
      setModalOpenState(true);
    };
    const sim = new EventHorizonSim({
      onConceptTrigger: (id) => {
        conceptQueue.push(id);
        showNextConcept();
      },
      onFocusLocked: (cfg, award) => {
        void persistProgress();
        openFocusModal(cfg, award);
      },
      onSfx: (name) => {
        if (audioUnlocked && audioLoaded) {
          audio.playSfx(name);
        }
      },
      onStateChange: () => {
        syncHud();
      }
    });
    const renderer = new ObservatoryRenderer(canvas);
    let highScore = 0;
    const saved = await loadState("eht_save_v1", DEFAULT_SAVE);
    if (saved && typeof saved === "object") {
      highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
      if (Array.isArray(saved.completedTargets)) {
        for (const t of saved.completedTargets) {
          if (t === "m87" || t === "sgra") sim.completedTargets.add(t);
        }
      }
      if (saved.muted) {
        audio.setMuted(true);
      }
    }
    const buildSavePayload = () => ({
      schemaVersion: 1,
      highScore: Math.max(highScore, sim.score),
      completedTargets: Array.from(sim.completedTargets),
      seenConcepts: Array.from(sim.seenConcepts),
      muted: audio.isMuted()
    });
    const persistProgress = async () => {
      highScore = Math.max(highScore, sim.score);
      await saveState("eht_save_v1", buildSavePayload());
    };
    registerAutoSave(() => buildSavePayload(), { intervalMs: 12e3, key: "eht_save_v1" });
    for (const preset of FREQUENCY_PRESETS) {
      const btn = document.createElement("button");
      btn.className = "freq-preset-btn";
      btn.type = "button";
      btn.textContent = preset.label;
      btn.dataset.freq = String(preset.value);
      btn.addEventListener("click", () => {
        ensureAudio();
        sim.setTunedFreq(preset.value);
        freqSlider.value = String(preset.value);
        syncHud();
      });
      freqPresetsRow.appendChild(btn);
    }
    const populateGlossary = () => {
      glossaryList.innerHTML = "";
      for (const card of Object.values(CONCEPT_CARDS)) {
        const el = document.createElement("div");
        el.className = "glossary-item";
        el.innerHTML = `<div class="glossary-item-title">${card.title}</div><div class="glossary-item-body">${card.summary}</div><div class="glossary-item-analogy">${card.analogy}</div>`;
        glossaryList.appendChild(el);
      }
    };
    populateGlossary();
    const isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const syncHud = () => {
      const cfg = sim.getTarget();
      targetBadge.textContent = sim.targetId === "m87" ? "TARGET 1: M87*  \u25BE" : "TARGET 2: SAGITTARIUS A*  \u25BE";
      covVal.textContent = `${sim.uvCoverage}% / ${cfg.targetCoverage}%`;
      covFill.style.width = `${Math.min(100, sim.uvCoverage / cfg.targetCoverage * 100)}%`;
      covFill.classList.toggle("ready", sim.uvCoverage >= cfg.targetCoverage);
      clarVal.textContent = `${sim.signalClarity}% / ${cfg.targetClarity}%`;
      clarFill.style.width = `${Math.min(100, sim.signalClarity / cfg.targetClarity * 100)}%`;
      clarFill.classList.toggle("ready", sim.signalClarity >= cfg.targetClarity);
      stitchVal.textContent = `${sim.stitchedCount} / ${cfg.requiredStitches}`;
      stitchVal.classList.toggle("ready", sim.stitchedCount >= cfg.requiredStitches);
      scoreVal.textContent = String(sim.score);
      muteBtn.textContent = audio.isMuted() ? "AUDIO: OFF" : "AUDIO: ON";
      spinToggleBtn.textContent = sim.spinSpeed === 0 ? "SPIN: PAUSED" : sim.spinSpeed === 1 ? "SPIN: 1\xD7" : "SPIN: 2\xD7";
      freqSlider.value = String(sim.tunedFreq);
      const freqDiff = Math.abs(sim.tunedFreq - sim.optimalFreq);
      const lockTag = freqDiff <= 12 ? "LOCKED" : sim.tunedFreq < sim.optimalFreq ? "TUNE UP \u25B2" : "TUNE DOWN \u25BC";
      freqReadout.textContent = `${sim.tunedFreq} GHz (${lockTag})`;
      freqReadout.classList.toggle("locked", freqDiff <= 12);
      uvToggleBtn.textContent = sim.showUvOverlay ? "UV LENS: ON" : "UV LENS: OFF";
      if (sim.screen === "playing" && !sim.focusLocked) {
        tutorialBanner.classList.remove("hidden");
        const actionVerb = isCoarsePointer ? "Tap" : "Click or drag";
        if (sim.links.length === 0) {
          tutorialText.textContent = `STEP 1: ${actionVerb} between two glowing dishes (e.g. ALMA & LMT) to link your first VLBI baseline.`;
        } else if (sim.uvCoverage < 28) {
          tutorialText.textContent = `STEP 2: Link more dishes & let Earth spin (or press \u25C0 / \u25B6) to sweep your virtual lens and raise UV Coverage.`;
        } else if (sim.signalClarity < cfg.targetClarity) {
          tutorialText.textContent = `STEP 3: Atmospheric phase noise! Slide the Spectral Filter into the green Clean Window to sharpen Signal Clarity.`;
        } else if (sim.stitchedCount < cfg.requiredStitches) {
          tutorialText.textContent = `STEP 4: Stitch a baseline! Close a 3-dish triangle (e.g. ALMA\u2013LMT\u2013SMT) or link neighbors (ALMA+APEX) to bridge gaps.`;
        } else {
          tutorialText.textContent = `FINAL LOCK: Keep UV Coverage \u2265 ${cfg.targetCoverage}% and Signal Clarity \u2265 ${cfg.targetClarity}% to snap ${cfg.name} into focus!`;
        }
      } else {
        tutorialBanner.classList.add("hidden");
      }
      const activeObsId = sim.selectedObsId ?? sim.hoveredObsId;
      if (activeObsId && sim.screen === "playing") {
        const obs = OBSERVATORIES.find((o) => o.id === activeObsId);
        if (obs) {
          obsInfoPill.textContent = `${obs.code} \u2014 ${obs.name} (${obs.location}, ${obs.elevationM.toLocaleString()}m): ${obs.description}`;
          obsInfoPill.classList.remove("hidden");
        }
      } else {
        obsInfoPill.classList.add("hidden");
      }
    };
    const startGame = () => {
      ensureAudio();
      titleOverlay.classList.add("hidden");
      hudRoot.classList.remove("hidden");
      sim.startGame();
      syncHud();
    };
    startBtn.addEventListener("click", startGame);
    titleOverlay.addEventListener("click", (e) => {
      if (e.target === titleOverlay) startGame();
    });
    targetBadge.addEventListener("click", () => {
      ensureAudio();
      const nextId = sim.targetId === "m87" ? "sgra" : "m87";
      sim.selectTarget(nextId, true);
      syncHud();
    });
    muteBtn.addEventListener("click", () => {
      ensureAudio();
      audio.toggleMute();
      if (!audio.isMuted() && audioLoaded) {
        audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      void persistProgress();
      syncHud();
    });
    glossaryBtn.addEventListener("click", () => {
      ensureAudio();
      glossaryModal.classList.remove("hidden");
      setModalOpenState(true);
    });
    glossaryCloseBtn.addEventListener("click", () => {
      glossaryModal.classList.add("hidden");
      if (!activeConcept && focusModal.classList.contains("hidden")) {
        setModalOpenState(false);
      }
    });
    spinToggleBtn.addEventListener("click", () => {
      ensureAudio();
      const next = sim.spinSpeed === 0 ? 1 : sim.spinSpeed === 1 ? 2 : 0;
      sim.setSpinSpeed(next);
    });
    spinLeftBtn.addEventListener("click", () => {
      ensureAudio();
      sim.nudgeEarth(-0.32);
    });
    spinRightBtn.addEventListener("click", () => {
      ensureAudio();
      sim.nudgeEarth(0.32);
    });
    freqSlider.addEventListener("input", () => {
      ensureAudio();
      sim.setTunedFreq(Number(freqSlider.value));
    });
    clearLinksBtn.addEventListener("click", () => {
      ensureAudio();
      sim.clearLinks();
    });
    uvToggleBtn.addEventListener("click", () => {
      ensureAudio();
      sim.showUvOverlay = !sim.showUvOverlay;
      syncHud();
    });
    conceptCloseBtn.addEventListener("click", () => {
      ensureAudio();
      closeConceptModal();
    });
    focusNextBtn.addEventListener("click", () => {
      ensureAudio();
      focusModal.classList.add("hidden");
      const nextTarget = focusNextBtn.dataset.next || "sgra";
      setModalOpenState(false);
      sim.selectTarget(nextTarget, true);
      syncHud();
    });
    focusStayBtn.addEventListener("click", () => {
      ensureAudio();
      focusModal.classList.add("hidden");
      setModalOpenState(false);
    });
    let draggingGlobe = false;
    let lastDragX = 0;
    const getCanvasPoint = (e) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    canvas.addEventListener("pointerdown", (e) => {
      ensureAudio();
      if (sim.screen !== "playing" || sim.paused) return;
      const pt = getCanvasPoint(e);
      const hit = renderer.hitTestObservatory(pt.x, pt.y);
      if (hit) {
        if (sim.selectedObsId && sim.selectedObsId !== hit.obs.id) {
          sim.toggleBaseline(sim.selectedObsId, hit.obs.id);
          sim.selectedObsId = null;
          renderer.dragFromObsId = null;
        } else {
          sim.selectedObsId = hit.obs.id;
          renderer.dragFromObsId = hit.obs.id;
          renderer.dragPointerX = pt.x;
          renderer.dragPointerY = pt.y;
        }
        canvas.setPointerCapture(e.pointerId);
        syncHud();
        return;
      }
      if (renderer.isInsideGlobe(pt.x, pt.y)) {
        sim.selectedObsId = null;
        draggingGlobe = true;
        lastDragX = pt.x;
        canvas.setPointerCapture(e.pointerId);
        syncHud();
      } else {
        sim.selectedObsId = null;
        syncHud();
      }
    });
    canvas.addEventListener("pointermove", (e) => {
      if (sim.screen !== "playing") return;
      const pt = getCanvasPoint(e);
      if (renderer.dragFromObsId) {
        renderer.dragPointerX = pt.x;
        renderer.dragPointerY = pt.y;
        const hoverHit2 = renderer.hitTestObservatory(pt.x, pt.y);
        sim.hoveredObsId = hoverHit2 ? hoverHit2.obs.id : null;
        return;
      }
      if (draggingGlobe) {
        const dx = pt.x - lastDragX;
        lastDragX = pt.x;
        sim.nudgeEarth(dx * 0.011);
        return;
      }
      const hoverHit = renderer.hitTestObservatory(pt.x, pt.y);
      const nextHover = hoverHit ? hoverHit.obs.id : null;
      if (nextHover !== sim.hoveredObsId) {
        sim.hoveredObsId = nextHover;
        canvas.style.cursor = nextHover ? "pointer" : renderer.isInsideGlobe(pt.x, pt.y) ? "grab" : "default";
        syncHud();
      }
    });
    canvas.addEventListener("pointerup", (e) => {
      const pt = getCanvasPoint(e);
      if (renderer.dragFromObsId) {
        const dropHit = renderer.hitTestObservatory(pt.x, pt.y);
        if (dropHit && dropHit.obs.id !== renderer.dragFromObsId) {
          sim.toggleBaseline(renderer.dragFromObsId, dropHit.obs.id);
          sim.selectedObsId = null;
        }
        renderer.dragFromObsId = null;
      }
      draggingGlobe = false;
      syncHud();
    });
    canvas.addEventListener("pointercancel", () => {
      renderer.dragFromObsId = null;
      draggingGlobe = false;
    });
    window.addEventListener("keydown", (e) => {
      if (sim.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        startGame();
        return;
      }
      if (sim.screen !== "playing") return;
      if (e.key === "Escape") {
        if (activeConcept) closeConceptModal();
        else if (!glossaryModal.classList.contains("hidden")) glossaryCloseBtn.click();
        return;
      }
      if (sim.paused) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        sim.nudgeEarth(-0.22);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        sim.nudgeEarth(0.22);
      } else if (e.key === "ArrowUp" || e.key === "e" || e.key === "E") {
        sim.setTunedFreq(sim.tunedFreq + 5);
      } else if (e.key === "ArrowDown" || e.key === "q" || e.key === "Q") {
        sim.setTunedFreq(sim.tunedFreq - 5);
      } else if (e.key === " ") {
        e.preventDefault();
        sim.setSpinSpeed(sim.spinSpeed === 0 ? 1 : 0);
      } else if (e.key === "m" || e.key === "M") {
        muteBtn.click();
      }
    });
    window.addEventListener("resize", () => {
      renderer.resize();
    });
    let lastTime = performance.now();
    let hudTimer = 0;
    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      sim.step(dt);
      renderer.render(sim);
      hudTimer += dt;
      if (hudTimer >= 0.15) {
        hudTimer = 0;
        if (sim.screen === "playing") syncHud();
      }
      requestAnimationFrame(frame);
    };
    window.game = {
      get state() {
        return {
          screen: sim.screen,
          score: sim.score,
          lives: sim.lives,
          targetId: sim.targetId,
          uvCoverage: sim.uvCoverage,
          signalClarity: sim.signalClarity,
          phaseNoise: Math.round(sim.phaseNoise),
          linkCount: sim.links.length,
          stitchedCount: sim.stitchedCount,
          tunedFreq: sim.tunedFreq,
          optimalFreq: Math.round(sim.optimalFreq),
          earthAngleDeg: Math.round(sim.earthAngle * 180 / Math.PI),
          focusLocked: sim.focusLocked,
          tutorialStep: sim.tutorial.step,
          player: {
            selectedObs: sim.selectedObsId,
            tunedFreq: sim.tunedFreq,
            spinSpeed: sim.spinSpeed
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        renderer.render(sim);
        syncHud();
      },
      pause() {
        sim.paused = true;
      },
      resume() {
        sim.paused = false;
      },
      selectTarget(id) {
        sim.selectTarget(id, false);
        syncHud();
      },
      startGame
    };
    syncHud();
    requestAnimationFrame(frame);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB0eXBlIHsgQ29uY2VwdENhcmQsIENvbmNlcHRJZCwgT2JzZXJ2YXRvcnksIFRhcmdldENvbmZpZywgVGFyZ2V0SWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE9CU0VSVkFUT1JJRVM6IE9ic2VydmF0b3J5W10gPSBbXG4gIHtcbiAgICBpZDogJ2FsbWEnLFxuICAgIGNvZGU6ICdBTE1BJyxcbiAgICBuYW1lOiAnQXRhY2FtYSBMYXJnZSBNaWxsaW1ldGVyIEFycmF5JyxcbiAgICBsb2NhdGlvbjogJ0F0YWNhbWEgRGVzZXJ0LCBDaGlsZScsXG4gICAgZWxldmF0aW9uTTogNTAwMCxcbiAgICBsYXQ6IC0yMy4wMixcbiAgICBsb246IC02Ny43NSxcbiAgICBzaG9ydFBhaXJJZDogJ2FwZXgnLFxuICAgIGRlc2NyaXB0aW9uOiAnNjYgbGlua2VkIHJhZGlvIGRpc2hlcyBoaWdoIGluIHRoZSBkcnkgQ2hpbGVhbiBBbmRlcyBcdTIwMTQgdGhlIHBvd2VyaG91c2UgYW5jaG9yIG9mIHRoZSBhcnJheS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcGV4JyxcbiAgICBjb2RlOiAnQVBFWCcsXG4gICAgbmFtZTogJ0F0YWNhbWEgUGF0aGZpbmRlciBFeHBlcmltZW50JyxcbiAgICBsb2NhdGlvbjogJ0F0YWNhbWEgRGVzZXJ0LCBDaGlsZScsXG4gICAgZWxldmF0aW9uTTogNTEwMCxcbiAgICBsYXQ6IC0xNy41LFxuICAgIGxvbjogLTU1LjAsXG4gICAgc2hvcnRQYWlySWQ6ICdhbG1hJyxcbiAgICBkZXNjcmlwdGlvbjogJ05laWdoYm9yIHRvIEFMTUEuIExpbmtpbmcgQVBFWCArIEFMTUEgc3RpdGNoZXMgb3ZlcmxhcHBpbmcgZmVlZHMgdG8gY2FsaWJyYXRlIHNpZ25hbCBicmlnaHRuZXNzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NwdCcsXG4gICAgY29kZTogJ1NQVCcsXG4gICAgbmFtZTogJ1NvdXRoIFBvbGUgVGVsZXNjb3BlJyxcbiAgICBsb2NhdGlvbjogJ0FtdW5kc2VuLVNjb3R0IFN0YXRpb24sIEFudGFyY3RpY2EnLFxuICAgIGVsZXZhdGlvbk06IDI4MzUsXG4gICAgbGF0OiAtNzkuNSxcbiAgICBsb246IC0zNS4wLFxuICAgIGRlc2NyaXB0aW9uOiAnRnJlZXppbmcgcG9sYXIgYWlyIGhhcyBhbG1vc3QgemVybyB3YXRlciB2YXBvciwgY3JlYXRpbmcgY3J5c3RhbC1jbGVhciBub3J0aC1zb3V0aCBiYXNlbGluZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbG10JyxcbiAgICBjb2RlOiAnTE1UJyxcbiAgICBuYW1lOiAnTGFyZ2UgTWlsbGltZXRlciBUZWxlc2NvcGUnLFxuICAgIGxvY2F0aW9uOiAnU2llcnJhIE5lZ3JhIFZvbGNhbm8sIE1leGljbycsXG4gICAgZWxldmF0aW9uTTogNDYwMCxcbiAgICBsYXQ6IDE4Ljk4LFxuICAgIGxvbjogLTk3LjMxLFxuICAgIGRlc2NyaXB0aW9uOiAnQSBnaWFudCA1MC1tZXRlciBkaXNoIHBlcmNoZWQgYXRvcCBhbiBleHRpbmN0IE1leGljYW4gdm9sY2FubywgYnJpZGdpbmcgTm9ydGggYW5kIFNvdXRoIEFtZXJpY2EuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc210JyxcbiAgICBjb2RlOiAnU01UJyxcbiAgICBuYW1lOiAnU3VibWlsbGltZXRlciBUZWxlc2NvcGUnLFxuICAgIGxvY2F0aW9uOiAnTW91bnQgR3JhaGFtLCBBcml6b25hJyxcbiAgICBlbGV2YXRpb25NOiAzMTg1LFxuICAgIGxhdDogMzMuNSxcbiAgICBsb246IC0xMTAuNSxcbiAgICBkZXNjcmlwdGlvbjogJ0hpZ2gtYWx0aXR1ZGUgZGVzZXJ0IG9ic2VydmF0b3J5IGluIEFyaXpvbmEgcHJvdmlkaW5nIG1pZC1sZW5ndGggd2VzdGVybiBiYXNlbGluZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc21hJyxcbiAgICBjb2RlOiAnU01BJyxcbiAgICBuYW1lOiAnU3VibWlsbGltZXRlciBBcnJheScsXG4gICAgbG9jYXRpb246ICdNYXVuYWtlYSwgSGF3YWlpJyxcbiAgICBlbGV2YXRpb25NOiA0MDgwLFxuICAgIGxhdDogMTYuNSxcbiAgICBsb246IC0xNTYuNSxcbiAgICBzaG9ydFBhaXJJZDogJ2pjbXQnLFxuICAgIGRlc2NyaXB0aW9uOiAnRWlnaHQgbW91bnRhaW4tdG9wIGRpc2hlcyBpbiB0aGUgbWlkLVBhY2lmaWMgdGhhdCBzdHJldGNoIHRoZSB2aXJ0dWFsIGxlbnMgd2VzdHdhcmQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnamNtdCcsXG4gICAgY29kZTogJ0pDTVQnLFxuICAgIG5hbWU6ICdKYW1lcyBDbGVyayBNYXh3ZWxsIFRlbGVzY29wZScsXG4gICAgbG9jYXRpb246ICdNYXVuYWtlYSwgSGF3YWlpJyxcbiAgICBlbGV2YXRpb25NOiA0MDkyLFxuICAgIGxhdDogMjcuNSxcbiAgICBsb246IC0xNDQuNSxcbiAgICBzaG9ydFBhaXJJZDogJ3NtYScsXG4gICAgZGVzY3JpcHRpb246ICdTaXRzIGJlc2lkZSBTTUEgb24gTWF1bmFrZWEuIExpbmtpbmcgU01BICsgSkNNVCBzdGl0Y2hlcyBzaG9ydC1iYXNlbGluZSBQYWNpZmljIGZlZWRzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3B2JyxcbiAgICBjb2RlOiAnUFYnLFxuICAgIG5hbWU6ICdJUkFNIDMwLU1ldGVyIFRlbGVzY29wZScsXG4gICAgbG9jYXRpb246ICdQaWNvIFZlbGV0YSwgU3BhaW4nLFxuICAgIGVsZXZhdGlvbk06IDI4NTAsXG4gICAgbGF0OiAzNy4wNyxcbiAgICBsb246IC0zLjM5LFxuICAgIGRlc2NyaXB0aW9uOiAnRXVyb3BlYW4gbW91bnRhaW4gb2JzZXJ2YXRvcnkgY3JlYXRpbmcgbWFzc2l2ZSB0cmFucy1BdGxhbnRpYyBiYXNlbGluZXMgYWNyb3NzIHRoZSBnbG9iZS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRBUkdFVFM6IFJlY29yZDxUYXJnZXRJZCwgVGFyZ2V0Q29uZmlnPiA9IHtcbiAgbTg3OiB7XG4gICAgaWQ6ICdtODcnLFxuICAgIG5hbWU6ICdNODcqJyxcbiAgICBzdWJ0aXRsZTogJ01lc3NpZXIgODcgR2FsYXh5IENvcmUnLFxuICAgIGRpc3RhbmNlTGFiZWw6ICc1NSBNaWxsaW9uIExpZ2h0LVllYXJzJyxcbiAgICBtYXNzTGFiZWw6ICc2LjUgQmlsbGlvbiBTdW5zJyxcbiAgICB0YXJnZXRDb3ZlcmFnZTogODUsXG4gICAgdGFyZ2V0Q2xhcml0eTogODAsXG4gICAgcmVxdWlyZWRTdGl0Y2hlczogMSxcbiAgICByaW5nVGlsdFJhZDogMC4yOCxcbiAgICBkb3BwbGVyQW5nbGVSYWQ6IE1hdGguUEkgKiAwLjU4LCAvLyBCcmlnaHQgYm90dG9tLWxlZnQgRG9wcGxlciBiZWFtaW5nIGxpa2UgcmVhbCBNODcqXG4gICAgZmxpY2tlclNwZWVkOiAwLFxuICAgIHNjYXR0ZXJpbmdTdHJlbmd0aDogMC4wOCxcbiAgICBiYXNlT3B0aW1hbEZyZXE6IDIzMCxcbiAgICBmcmVxRHJpZnRSYW5nZTogMjIsXG4gICAgZnJlcURyaWZ0U3BlZWQ6IDAuMjIsXG4gICAgYmFzZU5vaXNlTGV2ZWw6IDM4LFxuICAgIGZhY3RzOiBbXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnQ29pbiBvbiB0aGUgTW9vbicsXG4gICAgICAgIHRleHQ6ICdQaG90b2dyYXBoaW5nIE04NyogZnJvbSA1NSBtaWxsaW9uIGxpZ2h0LXllYXJzIGF3YXkgdGFrZXMgdGhlIHNhbWUgc2hhcnBuZXNzIGFzIHJlYWRpbmcgdGhlIGRhdGUgb24gYSBjb2luIHNpdHRpbmcgb24gdGhlIE1vb24hJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnRG9wcGxlciBCZWFtaW5nJyxcbiAgICAgICAgdGV4dDogJ1RoZSBib3R0b20gb2YgdGhlIGdsb3dpbmcgYW1iZXIgcmluZyBsb29rcyBicmlnaHRlciBiZWNhdXNlIHN1cGVyaGVhdGVkIGdhcyBpcyBzd2lybGluZyB0b3dhcmQgRWFydGggYXQgbmVhcmx5IHRoZSBzcGVlZCBvZiBsaWdodC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICdFYXJ0aC1TaXplZCBMZW5zJyxcbiAgICAgICAgdGV4dDogJ0J5IHN5bmNpbmcgYXRvbWljIGNsb2NrcyBhdCBvYnNlcnZhdG9yaWVzIGZyb20gQW50YXJjdGljYSB0byBIYXdhaWkgYW5kIFNwYWluLCBzY2llbnRpc3RzIHR1cm5lZCB0aGUgZW50aXJlIHBsYW5ldCBpbnRvIG9uZSB2aXJ0dWFsIHRlbGVzY29wZS4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICBzZ3JhOiB7XG4gICAgaWQ6ICdzZ3JhJyxcbiAgICBuYW1lOiAnU2FnaXR0YXJpdXMgQSonLFxuICAgIHN1YnRpdGxlOiAnSGVhcnQgb2YgT3VyIE1pbGt5IFdheScsXG4gICAgZGlzdGFuY2VMYWJlbDogJzI3LDAwMCBMaWdodC1ZZWFycycsXG4gICAgbWFzc0xhYmVsOiAnNCBNaWxsaW9uIFN1bnMnLFxuICAgIHRhcmdldENvdmVyYWdlOiA5MCxcbiAgICB0YXJnZXRDbGFyaXR5OiA4NCxcbiAgICByZXF1aXJlZFN0aXRjaGVzOiAyLFxuICAgIHJpbmdUaWx0UmFkOiAtMC4yMixcbiAgICBkb3BwbGVyQW5nbGVSYWQ6IE1hdGguUEkgKiAwLjIsXG4gICAgZmxpY2tlclNwZWVkOiAxLjg1LCAvLyBGYXN0LW9yYml0aW5nIGdsb3dpbmcgaG90LXNwb3RzIVxuICAgIHNjYXR0ZXJpbmdTdHJlbmd0aDogMC4zNCwgLy8gSW50ZXJzdGVsbGFyIHBsYXNtYSBoYXplIHRvd2FyZCBHYWxhY3RpYyBDZW50ZXJcbiAgICBiYXNlT3B0aW1hbEZyZXE6IDMwNSwgLy8gSGlnaGVyIGZyZXF1ZW5jeSBjdXRzIHRocm91Z2ggaW50ZXJzdGVsbGFyIHNjYXR0ZXJpbmdcbiAgICBmcmVxRHJpZnRSYW5nZTogMzgsXG4gICAgZnJlcURyaWZ0U3BlZWQ6IDAuNDIsXG4gICAgYmFzZU5vaXNlTGV2ZWw6IDU0LFxuICAgIGZhY3RzOiBbXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnRmFzdC1GbGlja2VyaW5nIEdpYW50JyxcbiAgICAgICAgdGV4dDogJ0JlY2F1c2UgU2dyIEEqIGlzIDEsNTAwXHUwMEQ3IHNtYWxsZXIgdGhhbiBNODcqLCBnbG93aW5nIGdhcyB6aXBzIGFyb3VuZCBpdCBpbiBqdXN0IG1pbnV0ZXMgXHUyMDE0IGxpa2UgdHJ5aW5nIHRvIHRha2UgYSBjcmlzcCBwaG90byBvZiBhIHB1cHB5IGNoYXNpbmcgaXRzIHRhaWwhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnR2FsYWN0aWMgSGF6ZScsXG4gICAgICAgIHRleHQ6ICdMb29raW5nIHRocm91Z2ggb3VyIE1pbGt5IFdheSBkaXNrIG1lYW5zIHBlZXJpbmcgdGhyb3VnaCB0dXJidWxlbnQgaW50ZXJzdGVsbGFyIGdhcy4gVHVuaW5nIHRvIGhpZ2hlciByYWRpbyBmcmVxdWVuY2llcyAoMjMwXHUyMDEzMzQ1IEdIeikgY3V0cyB0aHJvdWdoIHRoZSBmb2cuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnT3VyIENvc21pYyBBbmNob3InLFxuICAgICAgICB0ZXh0OiAnU2FnaXR0YXJpdXMgQSogc2l0cyAyNywwMDAgbGlnaHQteWVhcnMgYXdheSBhdCB0aGUgY2VudGVyIG9mIG91ciBob21lIGdhbGF4eSwgcHJvdmluZyB0aGF0IGV2ZW4gdGhlIE1pbGt5IFdheSBoYXJib3JzIGEgc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGUuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX0NBUkRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0Q2FyZD4gPSB7XG4gIHdlbGNvbWU6IHtcbiAgICBpZDogJ3dlbGNvbWUnLFxuICAgIGJhZGdlOiAnTUlTU0lPTiBCUklFRklORycsXG4gICAgdGl0bGU6ICdUdXJuIEVhcnRoIEludG8gYSBHaWFudCBUZWxlc2NvcGUnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQSBzaW5nbGUgcmFkaW8gZGlzaCBpcyB0b28gc21hbGwgdG8gc2VlIGEgYmxhY2sgaG9sZSBzaGFkb3cuIEFzIEVIVCBEaXJlY3RvciwgeW91IHdpbGwgbGluayBtb3VudGFpbi10b3AgcmFkaW8gdGVsZXNjb3BlcyBhY3Jvc3MgRWFydGggdXNpbmcgYXRvbWljIGNsb2Nrcy4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnVGhpbmsgb2YgZWFjaCBwYWlyIG9mIGRpc2hlcyBhcyB0d28gdGlueSBwaWVjZXMgb2YgYSBwbGFuZXQtc2l6ZWQgY2FtZXJhIGxlbnMuIFRoZSBmYXJ0aGVyIGFwYXJ0IHRoZXkgYXJlLCB0aGUgc2hhcnBlciB0aGUgcGhvdG8hJyxcbiAgICBhY3Rpb25IaW50OiAnVGFwIG9yIGRyYWcgYmV0d2VlbiB0d28gZ2xvd2luZyBkaXNoZXMgb24gRWFydGggdG8gbGluayB5b3VyIGZpcnN0IGJhc2VsaW5lLicsXG4gIH0sXG4gIHZsYmk6IHtcbiAgICBpZDogJ3ZsYmknLFxuICAgIGJhZGdlOiAnTkVXIENPTkNFUFQ6IFZMQkkgQkFTRUxJTkUnLFxuICAgIHRpdGxlOiAnVmVyeSBMb25nIEJhc2VsaW5lIEludGVyZmVyb21ldHJ5JyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1lvdSBqdXN0IGxpbmtlZCBhIFZMQkkgYmFzZWxpbmUhIEF0b21pYyBjbG9ja3MgdGltZXN0YW1wIGluY29taW5nIHJhZGlvIHdhdmVzIHRvIGEgdHJpbGxpb250aCBvZiBhIHNlY29uZCBzbyB0d28gZGlzdGFudCBkaXNoZXMgYWN0IGxpa2Ugb25lIGh1Z2UgbGVucy4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnVHdvIGV5ZXMgZ2l2ZSB5b3UgZGVwdGggcGVyY2VwdGlvbjsgdHdvIHJhZGlvIGRpc2hlcyB0aG91c2FuZHMgb2YgbWlsZXMgYXBhcnQgZ2l2ZSBhc3Ryb25vbWVycyBzdXBlci1zaGFycCB2aXNpb24gYWNyb3NzIHRoZSB1bml2ZXJzZS4nLFxuICAgIGFjdGlvbkhpbnQ6ICdMaW5rIG1vcmUgZGlzaGVzIGFjcm9zcyBFYXJ0aCwgdGhlbiByb3RhdGUgRWFydGggdG8gc3dlZXAgeW91ciB2aXJ0dWFsIGxlbnMhJyxcbiAgfSxcbiAgZWFydGhfcm90YXRpb246IHtcbiAgICBpZDogJ2VhcnRoX3JvdGF0aW9uJyxcbiAgICBiYWRnZTogJ05FVyBDT05DRVBUOiBVViBDT1ZFUkFHRScsXG4gICAgdGl0bGU6ICdFYXJ0aCBSb3RhdGlvbiBBcGVydHVyZSBTeW50aGVzaXMnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQXMgRWFydGggc3BpbnMsIGVhY2ggYmFzZWxpbmUgc3dlZXBzIGEgY3VydmVkIGFyYyBhY3Jvc3MgdGhlIHZpcnR1YWwgbGVucyAoc2hvd24gb24gdGhlIGJsYWNrIGhvbGUgc2NvcGUpLiBNb3JlIGFyY3MgbWVhbiBtb3JlIFVWIENvdmVyYWdlIScsXG4gICAgYW5hbG9neTpcbiAgICAgICdJbWFnaW5lIHBhaW50aW5nIGEgY2lyY3VsYXIgcG9ydHJhaXQgb24gYSBzcGlubmluZyBwb3R0ZXJ5IHdoZWVsIFx1MjAxNCBlYWNoIGRpc2ggcGFpciBpcyBhIHBhaW50YnJ1c2ggZmlsbGluZyBpbiBhbm90aGVyIHJpbmcgb2YgZGV0YWlsLicsXG4gICAgYWN0aW9uSGludDogJ0tlZXAgRWFydGggc3Bpbm5pbmcgKG9yIHNjcnViIHRoZSByb3RhdGlvbiBkaWFsKSBhbmQgYWRkIGJhc2VsaW5lcyBhdCBkaWZmZXJlbnQgYW5nbGVzLicsXG4gIH0sXG4gIHBoYXNlX25vaXNlOiB7XG4gICAgaWQ6ICdwaGFzZV9ub2lzZScsXG4gICAgYmFkZ2U6ICdBTEVSVDogQVRNT1NQSEVSSUMgTk9JU0UnLFxuICAgIHRpdGxlOiAnUGhhc2UgTm9pc2UgJiBTaWduYWwgQmx1cicsXG4gICAgc3VtbWFyeTpcbiAgICAgICdXYXRlciB2YXBvciBpbiBFYXJ0aFx1MjAxOXMgYXRtb3NwaGVyZSBzbG93cyBkb3duIHJhZGlvIHdhdmVzIHJhbmRvbWx5LiBXaGVuIHBoYXNlIG5vaXNlIHNwaWtlcywgdGhlIG9zY2lsbG9zY29wZSBqaXR0ZXJzIGFuZCB0aGUgYmxhY2sgaG9sZSBpbWFnZSB0dXJucyBmdXp6eSEnLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnSXQgaXMgbGlrZSBsb29raW5nIGF0IGEgY29pbiBhdCB0aGUgYm90dG9tIG9mIGEgcmlwcGxpbmcgc3dpbW1pbmcgcG9vbCBcdTIwMTQgdGhlIHJpcHBsZXMgc2NyYW1ibGUgdGhlIGltYWdlIHVudGlsIHlvdSBmaWx0ZXIgdGhlbSBvdXQuJyxcbiAgICBhY3Rpb25IaW50OiAnQWRqdXN0IHRoZSBTcGVjdHJhbCBGaWx0ZXIgc2xpZGVyIHRvIG1hdGNoIHRoZSBnbG93aW5nIGdyZWVuIENsZWFuIFdpbmRvdy4nLFxuICB9LFxuICBzcGVjdHJhbF9maWx0ZXI6IHtcbiAgICBpZDogJ3NwZWN0cmFsX2ZpbHRlcicsXG4gICAgYmFkZ2U6ICdUT09MOiBTUEVDVFJBTCBGSUxURVInLFxuICAgIHRpdGxlOiAnSXNvbGF0aW5nIENsZWFuIFJhZGlvIEZyZXF1ZW5jaWVzJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1JhZGlvIHdhdmVzIGF0IGRpZmZlcmVudCBmcmVxdWVuY2llcyBwYXNzIHRocm91Z2ggY2xvdWRzIGRpZmZlcmVudGx5LiBUdW5pbmcgeW91ciBTcGVjdHJhbCBGaWx0ZXIgbG9ja3Mgb250byB0aGUgY2xlYXJlc3QgcmFkaW8gYmFuZCBhbmQgc2hhcnBlbnMgU2lnbmFsIENsYXJpdHkuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0p1c3QgbGlrZSB0dW5pbmcgYSBjYXIgcmFkaW8gYXdheSBmcm9tIHN0YXRpYyB0byBoZWFyIGEgY3J5c3RhbC1jbGVhciBtdXNpYyBzdGF0aW9uIScsXG4gICAgYWN0aW9uSGludDogJ0tlZXAgeW91ciB0dW5lciBjZW50ZXJlZCBvbiB0aGUgZ3JlZW4gQ2xlYW4gV2luZG93IGFzIHdlYXRoZXIgc2hpZnRzLicsXG4gIH0sXG4gIGJhc2VsaW5lX3N0aXRjaGluZzoge1xuICAgIGlkOiAnYmFzZWxpbmVfc3RpdGNoaW5nJyxcbiAgICBiYWRnZTogJ1RFQ0hOSVFVRTogQkFTRUxJTkUgU1RJVENISU5HJyxcbiAgICB0aXRsZTogJ0Nsb3N1cmUtUGhhc2UgVHJpYW5nbGVzICYgT3ZlcmxhcHBpbmcgRmVlZHMnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnWW91IHN0aXRjaGVkIGEgYmFzZWxpbmUhIENvbm5lY3RpbmcgMyBkaXNoZXMgaW50byBhIGNsb3NlZCB0cmlhbmdsZSAob3IgbGlua2luZyBjbG9zZSBuZWlnaGJvcnMgbGlrZSBBTE1BK0FQRVggb3IgU01BK0pDTVQpIGJyaWRnZXMgY292ZXJhZ2UgZ2FwcyBhbmQgY2FuY2VscyBhdG1vc3BoZXJpYyB3b2JibGUuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0lmIHRocmVlIGZyaWVuZHMgY29tcGFyZSBub3RlcyBvbiB0aGUgc2FtZSBzaGFreSBwaG90bywgdGhleSBjYW4gY2FuY2VsIG91dCB0aGUgY2FtZXJhIHNoYWtlIGFuZCBzdGl0Y2ggb25lIGNyaXNwIHBhbm9yYW1hLicsXG4gICAgYWN0aW9uSGludDogJ0J1aWxkIGdvbGRlbiBzdGl0Y2hlZCB0cmlhbmdsZXMgdG8gYm9vc3QgYm90aCBVViBDb3ZlcmFnZSBhbmQgU2lnbmFsIENsYXJpdHkhJyxcbiAgfSxcbiAgZG9wcGxlcl9iZWFtaW5nOiB7XG4gICAgaWQ6ICdkb3BwbGVyX2JlYW1pbmcnLFxuICAgIGJhZGdlOiAnQVNUUk9QSFlTSUNTOiBET1BQTEVSIEJFQU1JTkcnLFxuICAgIHRpdGxlOiAnV2h5IE9uZSBTaWRlIEdsb3dzIEJyaWdodGVyJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ05vdGljZSB0aGUgYnJpZ2h0IGdvbGRlbiBjcmVzY2VudCBvbiBvbmUgc2lkZSBvZiB0aGUgcmluZz8gU3VwZXJoZWF0ZWQgcGxhc21hIG9yYml0cyBhdCBuZWFyIGxpZ2h0LXNwZWVkIFx1MjAxNCB0aGUgc2lkZSBydXNoaW5nIHRvd2FyZCBFYXJ0aCBiZWFtcyBicmlnaHRlciEnLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnSnVzdCBsaWtlIGFuIGFtYnVsYW5jZSBzaXJlbiBzb3VuZHMgaGlnaGVyLXBpdGNoZWQgYXMgaXQgcmFjZXMgdG93YXJkIHlvdSwgZmFzdC1tb3ZpbmcgbGlnaHQgbG9va3MgYnJpZ2h0ZXIgd2hlbiByYWNpbmcgdG93YXJkIG91ciB0ZWxlc2NvcGVzLicsXG4gICAgYWN0aW9uSGludDogJ1JlYWNoIHRhcmdldCBVViBDb3ZlcmFnZSBhbmQgU2lnbmFsIENsYXJpdHkgdG8gc25hcCB0aGUgcmluZyBpbnRvIHNoYXJwIGZvY3VzIScsXG4gIH0sXG4gIHNncmFfZmxpY2tlcjoge1xuICAgIGlkOiAnc2dyYV9mbGlja2VyJyxcbiAgICBiYWRnZTogJ1RBUkdFVCAyOiBTQUdJVFRBUklVUyBBKicsXG4gICAgdGl0bGU6ICdGYXN0IEZsaWNrZXJpbmcgJiBHYWxhY3RpYyBIYXplJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1NhZ2l0dGFyaXVzIEEqIHNpdHMgYXQgdGhlIGNlbnRlciBvZiBvdXIgTWlsa3kgV2F5LiBJdCBpcyBtdWNoIHNtYWxsZXIgdGhhbiBNODcqLCBzbyBnbG93aW5nIGhvdC1zcG90cyB3aGlwIGFyb3VuZCBpdHMgcmluZyBpbiBtaW51dGVzLCBhbmQgdGhpY2sgaW50ZXJzdGVsbGFyIGdhcyBzY2F0dGVycyB0aGUgd2F2ZXMhJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0ltYWdpbmcgTTg3KiB3YXMgbGlrZSBwaG90b2dyYXBoaW5nIGEgbW91bnRhaW47IGltYWdpbmcgU2dyIEEqIGlzIGxpa2Ugc25hcHBpbmcgYSBzaGFycCBwaG90byBvZiBhIHB1cHB5IGNoYXNpbmcgaXRzIHRhaWwgdGhyb3VnaCBmb2chJyxcbiAgICBhY3Rpb25IaW50OiAnVHVuZSB0b3dhcmQgaGlnaGVyIGZyZXF1ZW5jaWVzICgyODBcdTIwMTMzNDUgR0h6KSBhbmQgc3RpdGNoIDIrIHRyaWFuZ2xlcyB0byBsb2NrIGZvY3VzLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgRlJFUVVFTkNZX1BSRVNFVFMgPSBbXG4gIHsgbGFiZWw6ICcyMTUgR0h6JywgdmFsdWU6IDIxNSB9LFxuICB7IGxhYmVsOiAnMjMwIEdIeicsIHZhbHVlOiAyMzAgfSxcbiAgeyBsYWJlbDogJzI2MCBHSHonLCB2YWx1ZTogMjYwIH0sXG4gIHsgbGFiZWw6ICczMTAgR0h6JywgdmFsdWU6IDMxMCB9LFxuICB7IGxhYmVsOiAnMzQ1IEdIeicsIHZhbHVlOiAzNDUgfSxcbl07XG5cbi8vIExpZ2h0d2VpZ2h0IHN0eWxpemVkIGNvbnRpbmVudCBvdXRsaW5lcyBbbGF0LCBsb25dIHBhaXJzIGZvciB0aGUgMkQgb3J0aG9ncmFwaGljIEVhcnRoIGdsb2JlXG5leHBvcnQgY29uc3QgQ09OVElORU5UX1BPTFlHT05TOiBBcnJheTxBcnJheTxbbnVtYmVyLCBudW1iZXJdPj4gPSBbXG4gIC8vIE5vcnRoIEFtZXJpY2FcbiAgW1xuICAgIFs2MCwgLTE0MF0sIFs2NCwgLTEyMF0sIFs1NSwgLTk1XSwgWzUwLCAtNjVdLCBbNDAsIC03Ml0sIFsyOCwgLTgyXSxcbiAgICBbMjAsIC05MF0sIFsxNCwgLTg2XSwgWzE5LCAtMTA0XSwgWzMyLCAtMTE3XSwgWzQ4LCAtMTI1XSwgWzU4LCAtMTM4XSxcbiAgXSxcbiAgLy8gU291dGggQW1lcmljYVxuICBbXG4gICAgWzEwLCAtNzZdLCBbOCwgLTYwXSwgWy01LCAtMzZdLCBbLTIyLCAtNDFdLCBbLTM4LCAtNThdLCBbLTU0LCAtNjhdLFxuICAgIFstNDYsIC03NV0sIFstMjAsIC03MV0sIFstNCwgLTgxXSwgWzYsIC03OF0sXG4gIF0sXG4gIC8vIEV1cm9wZVxuICBbXG4gICAgWzM2LCAtOV0sIFs0MywgLTldLCBbNDgsIC00XSwgWzU0LCA4XSwgWzYyLCAxMF0sIFs2NiwgMjhdLFxuICAgIFs1NiwgMzZdLCBbNDYsIDMwXSwgWzQwLCAyMl0sIFszOCwgMTJdLCBbMzYsIC01XSxcbiAgXSxcbiAgLy8gQWZyaWNhXG4gIFtcbiAgICBbMzUsIC02XSwgWzMzLCAxMl0sIFszMCwgMzJdLCBbMTIsIDQ2XSwgWy0xMCwgNDBdLCBbLTM0LCAyNF0sXG4gICAgWy0zMywgMThdLCBbLTE1LCAxMl0sIFs1LCA1XSwgWzE0LCAtMTZdLCBbMjgsIC0xMl0sXG4gIF0sXG4gIC8vIEFudGFyY3RpY2FcbiAgW1xuICAgIFstNzAsIC0xNzBdLCBbLTY4LCAtMTIwXSwgWy02NSwgLTYwXSwgWy03MCwgMF0sIFstNjgsIDYwXSwgWy03MiwgMTIwXSwgWy03NCwgMTc1XSxcbiAgXSxcbiAgLy8gR3JlZW5sYW5kXG4gIFtcbiAgICBbNjAsIC00NV0sIFs3MiwgLTU1XSwgWzgwLCAtMzVdLCBbNzQsIC0yMF0sIFs2NCwgLTM4XSxcbiAgXSxcbl07XG4iLCAiaW1wb3J0IHsgQ09OVElORU5UX1BPTFlHT05TIH0gZnJvbSAnLi9kYXRhJztcbmltcG9ydCB0eXBlIHsgRXZlbnRIb3Jpem9uU2ltIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgUHJvamVjdGVkT2JzZXJ2YXRvcnkgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBMYXlvdXRNZXRyaWNzIHtcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG4gIGlzUG9ydHJhaXQ6IGJvb2xlYW47XG4gIGdsb2JlWDogbnVtYmVyO1xuICBnbG9iZVk6IG51bWJlcjtcbiAgZ2xvYmVSOiBudW1iZXI7XG4gIHNjb3BlWDogbnVtYmVyO1xuICBzY29wZVk6IG51bWJlcjtcbiAgc2NvcGVSOiBudW1iZXI7XG4gIG9zY1g6IG51bWJlcjtcbiAgb3NjWTogbnVtYmVyO1xuICBvc2NXOiBudW1iZXI7XG4gIG9zY0g6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5UmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkaXNoSW1nOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmhDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGJoQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG5cbiAgcHVibGljIGxheW91dDogTGF5b3V0TWV0cmljcztcbiAgcHVibGljIHByb2plY3RlZDogUHJvamVjdGVkT2JzZXJ2YXRvcnlbXSA9IFtdO1xuXG4gIC8vIFBvaW50ZXIgZHJhZy10by1saW5rIHZpc3VhbCBzdGF0ZVxuICBwdWJsaWMgZHJhZ0Zyb21PYnNJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBkcmFnUG9pbnRlclggPSAwO1xuICBwdWJsaWMgZHJhZ1BvaW50ZXJZID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuYmhDYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICB0aGlzLmJoQ2FudmFzLndpZHRoID0gMjQwO1xuICAgIHRoaXMuYmhDYW52YXMuaGVpZ2h0ID0gMjQwO1xuICAgIGNvbnN0IGJoQ3R4ID0gdGhpcy5iaENhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghYmhDdHgpIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgb2Zmc2NyZWVuIGJsYWNrIGhvbGUgY2FudmFzJyk7XG4gICAgdGhpcy5iaEN0eCA9IGJoQ3R4O1xuXG4gICAgdGhpcy5sYXlvdXQgPSB7XG4gICAgICB3aWR0aDogMTI4MCxcbiAgICAgIGhlaWdodDogNzIwLFxuICAgICAgaXNQb3J0cmFpdDogZmFsc2UsXG4gICAgICBnbG9iZVg6IDM0MCxcbiAgICAgIGdsb2JlWTogMzYwLFxuICAgICAgZ2xvYmVSOiAyMDAsXG4gICAgICBzY29wZVg6IDkzMCxcbiAgICAgIHNjb3BlWTogMjYwLFxuICAgICAgc2NvcGVSOiAxNTAsXG4gICAgICBvc2NYOiA3MzAsXG4gICAgICBvc2NZOiA0NTAsXG4gICAgICBvc2NXOiA0MDAsXG4gICAgICBvc2NIOiAxMTAsXG4gICAgfTtcblxuICAgIHRoaXMubG9hZEFzc2V0cygpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRBc3NldHMoKTogdm9pZCB7XG4gICAgY29uc3QgYmcgPSBuZXcgSW1hZ2UoKTtcbiAgICBiZy5zcmMgPSAnYXNzZXRzL2ltYWdlcy9kZWVwX3NwYWNlX2JnLnBuZyc7XG4gICAgYmcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iZ0ltZyA9IGJnO1xuICAgIH07XG5cbiAgICBjb25zdCBkaXNoID0gbmV3IEltYWdlKCk7XG4gICAgZGlzaC5zcmMgPSAnYXNzZXRzL2ltYWdlcy9kaXNoX2ljb24ucG5nJztcbiAgICBkaXNoLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuZGlzaEltZyA9IGRpc2g7XG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lckhlaWdodCk7XG5cbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodyAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3d9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke2h9cHhgO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG5cbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaCA+IHcgKiAxLjA1IHx8IHcgPCA2NjA7XG4gICAgY29uc3QgaXNTaG9ydExhbmRzY2FwZSA9ICFpc1BvcnRyYWl0ICYmIGggPCA0ODA7XG5cbiAgICAvLyBSZXNlcnZlIHNhZmUgbWFyZ2lucyBmb3IgVG9wIEhVRCBiYXIgKyBUdXRvcmlhbCBiYW5uZXIgYW5kIEJvdHRvbSBDb250cm9sIERvY2tcbiAgICBjb25zdCB0b3BTYWZlID0gaXNTaG9ydExhbmRzY2FwZSA/IDk0IDogaXNQb3J0cmFpdCA/IDIxNCA6IDEwODtcbiAgICBjb25zdCBib3R0b21TYWZlID0gaXNTaG9ydExhbmRzY2FwZSA/IDcyIDogaXNQb3J0cmFpdCA/IDE5NiA6IDExNDtcbiAgICBjb25zdCBwbGF5SCA9IE1hdGgubWF4KDE1MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICBjb25zdCBwYWRYID0gMTQ7XG4gICAgICBjb25zdCBnbG9iZVpvbmVIID0gcGxheUggKiAwLjQ1O1xuICAgICAgY29uc3Qgc2NvcGVab25lSCA9IHBsYXlIICogMC4zNTtcbiAgICAgIGNvbnN0IG9zY1pvbmVIID0gTWF0aC5tYXgoNjIsIHBsYXlIICogMC4xOCk7XG5cbiAgICAgIGNvbnN0IGdsb2JlUiA9IE1hdGgubWF4KDU4LCBNYXRoLm1pbigodyAtIHBhZFggKiAyKSAqIDAuMzgsIGdsb2JlWm9uZUggKiAwLjQ1KSk7XG4gICAgICBjb25zdCBnbG9iZVggPSB3ICogMC41O1xuICAgICAgY29uc3QgZ2xvYmVZID0gdG9wU2FmZSArIGdsb2JlWm9uZUggKiAwLjU7XG5cbiAgICAgIGNvbnN0IHNjb3BlUiA9IE1hdGgubWF4KDQ4LCBNYXRoLm1pbigodyAtIHBhZFggKiAyKSAqIDAuMzIsIHNjb3BlWm9uZUggKiAwLjQ0KSk7XG4gICAgICBjb25zdCBzY29wZVggPSB3ICogMC41O1xuICAgICAgY29uc3Qgc2NvcGVZID0gdG9wU2FmZSArIGdsb2JlWm9uZUggKyBzY29wZVpvbmVIICogMC41O1xuXG4gICAgICBjb25zdCBvc2NXID0gTWF0aC5taW4odyAtIHBhZFggKiAyLCA0NjApO1xuICAgICAgY29uc3Qgb3NjWCA9ICh3IC0gb3NjVykgKiAwLjU7XG4gICAgICBjb25zdCBvc2NZID0gdG9wU2FmZSArIGdsb2JlWm9uZUggKyBzY29wZVpvbmVIICsgNDtcblxuICAgICAgdGhpcy5sYXlvdXQgPSB7XG4gICAgICAgIHdpZHRoOiB3LFxuICAgICAgICBoZWlnaHQ6IGgsXG4gICAgICAgIGlzUG9ydHJhaXQ6IHRydWUsXG4gICAgICAgIGdsb2JlWCxcbiAgICAgICAgZ2xvYmVZLFxuICAgICAgICBnbG9iZVIsXG4gICAgICAgIHNjb3BlWCxcbiAgICAgICAgc2NvcGVZLFxuICAgICAgICBzY29wZVIsXG4gICAgICAgIG9zY1gsXG4gICAgICAgIG9zY1ksXG4gICAgICAgIG9zY1csXG4gICAgICAgIG9zY0g6IE1hdGgubWluKDc4LCBvc2Nab25lSCksXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBsZWZ0VyA9IHcgKiAwLjUxO1xuICAgICAgY29uc3QgcmlnaHRXID0gdyAtIGxlZnRXO1xuICAgICAgY29uc3QgZ2xvYmVSID0gTWF0aC5tYXgoNzYsIE1hdGgubWluKGxlZnRXICogMC40LCBwbGF5SCAqIDAuNDMpKTtcbiAgICAgIGNvbnN0IGdsb2JlWCA9IGxlZnRXICogMC41ICsgODtcbiAgICAgIGNvbnN0IGdsb2JlWSA9IHRvcFNhZmUgKyBwbGF5SCAqIDAuNTtcblxuICAgICAgY29uc3Qgb3NjSCA9IGlzU2hvcnRMYW5kc2NhcGUgPyBNYXRoLm1pbig3MiwgcGxheUggKiAwLjI4KSA6IE1hdGgubWluKDExNCwgcGxheUggKiAwLjI0KTtcbiAgICAgIGNvbnN0IG9zY1cgPSBNYXRoLm1pbihyaWdodFcgLSA0NCwgNDgwKTtcbiAgICAgIGNvbnN0IHNjb3BlWm9uZUggPSBwbGF5SCAtIG9zY0ggLSAxODtcbiAgICAgIGNvbnN0IHNjb3BlUiA9IE1hdGgubWF4KDYyLCBNYXRoLm1pbihyaWdodFcgKiAwLjM4LCBzY29wZVpvbmVIICogMC40NSkpO1xuICAgICAgY29uc3Qgc2NvcGVYID0gbGVmdFcgKyByaWdodFcgKiAwLjUgLSA2O1xuICAgICAgY29uc3Qgc2NvcGVZID0gdG9wU2FmZSArIHNjb3BlWm9uZUggKiAwLjU7XG4gICAgICBjb25zdCBvc2NYID0gc2NvcGVYIC0gb3NjVyAqIDAuNTtcbiAgICAgIGNvbnN0IG9zY1kgPSB0b3BTYWZlICsgc2NvcGVab25lSCArIDEyO1xuXG4gICAgICB0aGlzLmxheW91dCA9IHtcbiAgICAgICAgd2lkdGg6IHcsXG4gICAgICAgIGhlaWdodDogaCxcbiAgICAgICAgaXNQb3J0cmFpdDogZmFsc2UsXG4gICAgICAgIGdsb2JlWCxcbiAgICAgICAgZ2xvYmVZLFxuICAgICAgICBnbG9iZVIsXG4gICAgICAgIHNjb3BlWCxcbiAgICAgICAgc2NvcGVZLFxuICAgICAgICBzY29wZVIsXG4gICAgICAgIG9zY1gsXG4gICAgICAgIG9zY1ksXG4gICAgICAgIG9zY1csXG4gICAgICAgIG9zY0gsXG4gICAgICB9O1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBoaXRUZXN0T2JzZXJ2YXRvcnkocHg6IG51bWJlciwgcHk6IG51bWJlcik6IFByb2plY3RlZE9ic2VydmF0b3J5IHwgbnVsbCB7XG4gICAgbGV0IGJlc3Q6IFByb2plY3RlZE9ic2VydmF0b3J5IHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gMzA7IC8vIEdlbmVyb3VzIDMwcHggaGl0IHJhZGl1cyBmb3IgdG91Y2ggJiBtb3VzZVxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnByb2plY3RlZCkge1xuICAgICAgaWYgKCFwLnZpc2libGUpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QocHggLSBwLngsIHB5IC0gcC55KTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0ID0gcDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG4gIH1cblxuICBwdWJsaWMgaXNJbnNpZGVHbG9iZShweDogbnVtYmVyLCBweTogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZCA9IE1hdGguaHlwb3QocHggLSB0aGlzLmxheW91dC5nbG9iZVgsIHB5IC0gdGhpcy5sYXlvdXQuZ2xvYmVZKTtcbiAgICByZXR1cm4gZCA8PSB0aGlzLmxheW91dC5nbG9iZVIgKiAxLjA4O1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihzaW06IEV2ZW50SG9yaXpvblNpbSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHsgd2lkdGgsIGhlaWdodCB9ID0gdGhpcy5sYXlvdXQ7XG5cbiAgICAvLyAxLiBQaXRjaC1ibGFjayBkZWVwIHNwYWNlIGJhY2tncm91bmRcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwNDA2MGEnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3aWR0aCwgaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLmJnSW1nKSB7XG4gICAgICBjb25zdCBpbWdSYXRpbyA9IHRoaXMuYmdJbWcud2lkdGggLyB0aGlzLmJnSW1nLmhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdSYXRpbyA9IHdpZHRoIC8gaGVpZ2h0O1xuICAgICAgbGV0IGR3ID0gd2lkdGg7XG4gICAgICBsZXQgZGggPSBoZWlnaHQ7XG4gICAgICBsZXQgZHggPSAwO1xuICAgICAgbGV0IGR5ID0gMDtcbiAgICAgIGlmICh2aWV3UmF0aW8gPiBpbWdSYXRpbykge1xuICAgICAgICBkaCA9IHdpZHRoIC8gaW1nUmF0aW87XG4gICAgICAgIGR5ID0gKGhlaWdodCAtIGRoKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGR3ID0gaGVpZ2h0ICogaW1nUmF0aW87XG4gICAgICAgIGR4ID0gKHdpZHRoIC0gZHcpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNjI7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWcsIGR4LCBkeSwgZHcsIGRoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIG9zY2lsbG9zY29wZSBiYWNrZ3JvdW5kIGdyYXRpY3VsZVxuICAgIHRoaXMuZHJhd0JhY2tncm91bmRHcmF0aWN1bGUoY3R4LCB3aWR0aCwgaGVpZ2h0KTtcblxuICAgIC8vIDIuIEdsb2JhbCBPYnNlcnZhdG9yeSBBcnJheSAoUm90YXRpbmcgRWFydGgpXG4gICAgdGhpcy5wcm9qZWN0ZWQgPSBzaW0ucHJvamVjdE9ic2VydmF0b3JpZXModGhpcy5sYXlvdXQuZ2xvYmVYLCB0aGlzLmxheW91dC5nbG9iZVksIHRoaXMubGF5b3V0Lmdsb2JlUik7XG4gICAgdGhpcy5kcmF3RWFydGhBcnJheShjdHgsIHNpbSk7XG5cbiAgICAvLyAzLiBJbnRlcmZlcm9tZXRyeSBCbGFjayBIb2xlIFNjb3BlXG4gICAgdGhpcy5kcmF3QmxhY2tIb2xlU2NvcGUoY3R4LCBzaW0pO1xuXG4gICAgLy8gNC4gTGl2ZSBPcHRpY3MgV2F2ZSBPc2NpbGxvc2NvcGVcbiAgICBpZiAoc2ltLnNjcmVlbiAhPT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5kcmF3T3NjaWxsb3Njb3BlKGN0eCwgc2ltKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWNrZ3JvdW5kR3JhdGljdWxlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAxNzQsIDY2LCAwLjA0NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHN0ZXAgPSA0ODtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9ICh3ICUgc3RlcCkgKiAwLjU7IHggPCB3OyB4ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gKGggJSBzdGVwKSAqIDAuNTsgeSA8IGg7IHkgKz0gc3RlcCkge1xuICAgICAgY3R4Lm1vdmVUbygwLCB5KTtcbiAgICAgIGN0eC5saW5lVG8odywgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RWFydGhBcnJheShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBFdmVudEhvcml6b25TaW0pOiB2b2lkIHtcbiAgICBjb25zdCB7IGdsb2JlWDogY3gsIGdsb2JlWTogY3ksIGdsb2JlUjogciB9ID0gdGhpcy5sYXlvdXQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gT3V0ZXIgYXRtb3NwaGVyaWMgaGFsb1xuICAgIGNvbnN0IGhhbG8gPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCByICogMC44NSwgY3gsIGN5LCByICogMS4yMik7XG4gICAgaGFsby5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNTYsIDIzMiwgMjU1LCAwLjE0KScpO1xuICAgIGhhbG8uYWRkQ29sb3JTdG9wKDAuNTUsICdyZ2JhKDI1NSwgMTQ4LCAzNiwgMC4wNiknKTtcbiAgICBoYWxvLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLCAwLCAwLCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBoYWxvO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgciAqIDEuMjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gRWFydGggc3BoZXJlIGJhc2UgZmlsbFxuICAgIGNvbnN0IHNwaGVyZUdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3ggLSByICogMC4zLCBjeSAtIHIgKiAwLjMsIHIgKiAwLjEsIGN4LCBjeSwgcik7XG4gICAgc3BoZXJlR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMxMDFkMmUnKTtcbiAgICBzcGhlcmVHcmFkLmFkZENvbG9yU3RvcCgwLjY1LCAnIzA3MGYxYScpO1xuICAgIHNwaGVyZUdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDMwNjBjJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHNwaGVyZUdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENsaXAgaW50ZXJpb3IgZm9yIGdyYXRpY3VsZSAmIGNvbnRpbmVudHNcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgciAtIDEsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgLy8gTGF0aXR1ZGUgbGluZXNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMjMyLCAyNTUsIDAuMTEpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBmb3IgKGxldCBsYXQgPSAtNjA7IGxhdCA8PSA2MDsgbGF0ICs9IDMwKSB7XG4gICAgICBjb25zdCB5ID0gY3kgLSBNYXRoLnNpbigobGF0ICogTWF0aC5QSSkgLyAxODApICogcjtcbiAgICAgIGNvbnN0IGhhbGZXID0gTWF0aC5jb3MoKGxhdCAqIE1hdGguUEkpIC8gMTgwKSAqIHI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGN4IC0gaGFsZlcsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIGhhbGZXLCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBMb25naXR1ZGUgbWVyaWRpYW5zIHJvdGF0aW5nIHdpdGggZWFydGhBbmdsZVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTI7IGkrKykge1xuICAgICAgY29uc3QgbG9uID0gKGkgKiBNYXRoLlBJKSAvIDYgKyBzaW0uZWFydGhBbmdsZTtcbiAgICAgIGNvbnN0IGNvc0wgPSBNYXRoLmNvcyhsb24pO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gY29zTCA+IDAgPyAncmdiYSg1NiwgMjMyLCAyNTUsIDAuMTMpJyA6ICdyZ2JhKDU2LCAyMzIsIDI1NSwgMC4wNCknO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgbGF0RGVnID0gLTg1OyBsYXREZWcgPD0gODU7IGxhdERlZyArPSAxMCkge1xuICAgICAgICBjb25zdCBsYXRSID0gKGxhdERlZyAqIE1hdGguUEkpIC8gMTgwO1xuICAgICAgICBjb25zdCBweCA9IGN4ICsgTWF0aC5jb3MobGF0UikgKiBNYXRoLnNpbihsb24pICogcjtcbiAgICAgICAgY29uc3QgcHkgPSBjeSAtIE1hdGguc2luKGxhdFIpICogcjtcbiAgICAgICAgaWYgKGxhdERlZyA9PT0gLTg1KSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIENvbnRpbmVudCBwb2x5Z29uc1xuICAgIGNvbnN0IHRvUmFkID0gTWF0aC5QSSAvIDE4MDtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAxNjUsIDY0LCAwLjEyKSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAxODAsIDc4LCAwLjM0KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgZm9yIChjb25zdCBwb2x5IG9mIENPTlRJTkVOVF9QT0xZR09OUykge1xuICAgICAgbGV0IHZpc2libGVDb3VudCA9IDA7XG4gICAgICBjb25zdCBwdHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHo6IG51bWJlciB9PiA9IFtdO1xuICAgICAgZm9yIChjb25zdCBbbGF0LCBsb25dIG9mIHBvbHkpIHtcbiAgICAgICAgY29uc3QgbGF0UiA9IGxhdCAqIHRvUmFkO1xuICAgICAgICBjb25zdCBsb25SID0gbG9uICogdG9SYWQgKyBzaW0uZWFydGhBbmdsZTtcbiAgICAgICAgY29uc3QgeiA9IE1hdGguY29zKGxhdFIpICogTWF0aC5jb3MobG9uUik7XG4gICAgICAgIGlmICh6ID4gLTAuMDUpIHZpc2libGVDb3VudCsrO1xuICAgICAgICBwdHMucHVzaCh7XG4gICAgICAgICAgeDogY3ggKyBNYXRoLmNvcyhsYXRSKSAqIE1hdGguc2luKGxvblIpICogcixcbiAgICAgICAgICB5OiBjeSAtIE1hdGguc2luKGxhdFIpICogcixcbiAgICAgICAgICB6LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIGlmICh2aXNpYmxlQ291bnQgPCAyKSBjb250aW51ZTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGxldCBzdGFydGVkID0gZmFsc2U7XG4gICAgICBmb3IgKGNvbnN0IHB0IG9mIHB0cykge1xuICAgICAgICBpZiAocHQueiA8IC0wLjE1KSB7XG4gICAgICAgICAgc3RhcnRlZCA9IGZhbHNlO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIGlmICghc3RhcnRlZCkge1xuICAgICAgICAgIGN0eC5tb3ZlVG8ocHQueCwgcHQueSk7XG4gICAgICAgICAgc3RhcnRlZCA9IHRydWU7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY3R4LmxpbmVUbyhwdC54LCBwdC55KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKHN0YXJ0ZWQpIHtcbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RpdGNoZWQgY2xvc3VyZS1waGFzZSB0cmlhbmdsZSBmaWxsc1xuICAgIGNvbnN0IHByb2pNYXAgPSBuZXcgTWFwKHRoaXMucHJvamVjdGVkLm1hcCgocCkgPT4gW3Aub2JzLmlkLCBwXSkpO1xuICAgIGZvciAoY29uc3QgW2lkQSwgaWRCLCBpZENdIG9mIHNpbS5zdGl0Y2hlZFRyaWFuZ2xlcykge1xuICAgICAgY29uc3QgcEEgPSBwcm9qTWFwLmdldChpZEEpO1xuICAgICAgY29uc3QgcEIgPSBwcm9qTWFwLmdldChpZEIpO1xuICAgICAgY29uc3QgcEMgPSBwcm9qTWFwLmdldChpZEMpO1xuICAgICAgaWYgKCFwQSB8fCAhcEIgfHwgIXBDIHx8ICFwQS52aXNpYmxlIHx8ICFwQi52aXNpYmxlIHx8ICFwQy52aXNpYmxlKSBjb250aW51ZTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDE5NiwgNjgsIDAuMTMpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocEEueCwgcEEueSk7XG4gICAgICBjdHgubGluZVRvKHBCLngsIHBCLnkpO1xuICAgICAgY3R4LmxpbmVUbyhwQy54LCBwQy55KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTsgLy8gRW5kIGdsb2JlIGNsaXBcblxuICAgIC8vIENyaXNwIHJpbSByaW5nIHdpdGggZGVncmVlIHRpY2sgbWFya3NcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDE3OCwgNzIsIDAuNDIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIERyYXcgQWN0aXZlIFZMQkkgQmFzZWxpbmVzXG4gICAgY29uc3QgcHVsc2VUID0gKHNpbS5lbGFwc2VkVGltZSAqIDAuNzUpICUgMTtcbiAgICBmb3IgKGNvbnN0IGxpbmsgb2Ygc2ltLmxpbmtzKSB7XG4gICAgICBjb25zdCBwQSA9IHByb2pNYXAuZ2V0KGxpbmsuYSk7XG4gICAgICBjb25zdCBwQiA9IHByb2pNYXAuZ2V0KGxpbmsuYik7XG4gICAgICBpZiAoIXBBIHx8ICFwQikgY29udGludWU7XG4gICAgICBjb25zdCBib3RoVmlzaWJsZSA9IHBBLnZpc2libGUgJiYgcEIudmlzaWJsZTtcbiAgICAgIGNvbnN0IGFscGhhID0gYm90aFZpc2libGUgPyAwLjkyIDogMC4yNTtcblxuICAgICAgLy8gU2xpZ2h0IG91dHdhcmQgZ2VvZGVzaWMgYXJjIGN1cnZhdHVyZVxuICAgICAgY29uc3QgbWlkWCA9IChwQS54ICsgcEIueCkgKiAwLjU7XG4gICAgICBjb25zdCBtaWRZID0gKHBBLnkgKyBwQi55KSAqIDAuNTtcbiAgICAgIGNvbnN0IGR4ID0gbWlkWCAtIGN4O1xuICAgICAgY29uc3QgZHkgPSBtaWRZIC0gY3k7XG4gICAgICBjb25zdCBjdHJsWCA9IG1pZFggKyBkeCAqIDAuMTg7XG4gICAgICBjb25zdCBjdHJsWSA9IG1pZFkgKyBkeSAqIDAuMTg7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBsaW5rLnN0aXRjaGVkXG4gICAgICAgID8gYHJnYmEoMjU1LCAyMDAsIDcwLCAke2FscGhhfSlgXG4gICAgICAgIDogYHJnYmEoNTYsIDIzMiwgMjU1LCAke2FscGhhfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGxpbmsuc3RpdGNoZWQgPyAyLjggOiAyLjA7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBsaW5rLnN0aXRjaGVkID8gJyNmZmI3MzInIDogJyMzOGU4ZmYnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSBib3RoVmlzaWJsZSA/IDEwIDogMDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocEEueCwgcEEueSk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhjdHJsWCwgY3RybFksIHBCLngsIHBCLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBBdG9taWMtY2xvY2sgc3luYyBwdWxzZSB0cmF2ZWxpbmcgYWxvbmcgYmFzZWxpbmVcbiAgICAgIGlmIChib3RoVmlzaWJsZSkge1xuICAgICAgICBjb25zdCBpbnYgPSAxIC0gcHVsc2VUO1xuICAgICAgICBjb25zdCBweCA9IGludiAqIGludiAqIHBBLnggKyAyICogaW52ICogcHVsc2VUICogY3RybFggKyBwdWxzZVQgKiBwdWxzZVQgKiBwQi54O1xuICAgICAgICBjb25zdCBweSA9IGludiAqIGludiAqIHBBLnkgKyAyICogaW52ICogcHVsc2VUICogY3RybFkgKyBwdWxzZVQgKiBwdWxzZVQgKiBwQi55O1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gbGluay5zdGl0Y2hlZCA/ICcjZmZmNWNjJyA6ICcjYzZmYmZmJztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHB4LCBweSwgMy4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBkcmFnLXRvLWxpbmsgcnViYmVyYmFuZCBsaW5lXG4gICAgaWYgKHRoaXMuZHJhZ0Zyb21PYnNJZCkge1xuICAgICAgY29uc3QgZnJvbSA9IHByb2pNYXAuZ2V0KHRoaXMuZHJhZ0Zyb21PYnNJZCk7XG4gICAgICBpZiAoZnJvbSkge1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDIxMCwgMTAwLCAwLjg1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzYsIDVdKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGZyb20ueCwgZnJvbS55KTtcbiAgICAgICAgY3R4LmxpbmVUbyh0aGlzLmRyYWdQb2ludGVyWCwgdGhpcy5kcmFnUG9pbnRlclkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBPYnNlcnZhdG9yeSBOb2Rlc1xuICAgIGNvbnN0IGxpbmtlZElkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIGZvciAoY29uc3QgbCBvZiBzaW0ubGlua3MpIHtcbiAgICAgIGxpbmtlZElkcy5hZGQobC5hKTtcbiAgICAgIGxpbmtlZElkcy5hZGQobC5iKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wcm9qZWN0ZWQpIHtcbiAgICAgIGlmICghcC52aXNpYmxlKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzaW0uc2VsZWN0ZWRPYnNJZCA9PT0gcC5vYnMuaWQgfHwgdGhpcy5kcmFnRnJvbU9ic0lkID09PSBwLm9icy5pZDtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHNpbS5ob3ZlcmVkT2JzSWQgPT09IHAub2JzLmlkO1xuICAgICAgY29uc3QgaXNMaW5rZWQgPSBsaW5rZWRJZHMuaGFzKHAub2JzLmlkKTtcblxuICAgICAgLy8gVHV0b3JpYWwgcHVsc2Ugc3BvdGxpZ2h0IG9uIEFMTUEgJiBMTVQgZm9yIHN0ZXAgMFxuICAgICAgY29uc3QgaXNUdXRvcmlhbFRhcmdldCA9XG4gICAgICAgIHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgICBzaW0udHV0b3JpYWwuYWN0aXZlICYmXG4gICAgICAgIHNpbS50dXRvcmlhbC5zdGVwID09PSAwICYmXG4gICAgICAgIChwLm9icy5pZCA9PT0gJ2FsbWEnIHx8IHAub2JzLmlkID09PSAnbG10Jyk7XG5cbiAgICAgIGNvbnN0IG5vZGVSID0gaXNTZWxlY3RlZCB8fCBpc0hvdmVyZWQgPyAxMyA6IDEwO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgaWYgKGlzVHV0b3JpYWxUYXJnZXQgfHwgaXNTZWxlY3RlZCkge1xuICAgICAgICBjb25zdCBwdWxzZVIgPSBub2RlUiArIDYgKyBNYXRoLnNpbihzaW0uZWxhcHNlZFRpbWUgKiA2KSAqIDQ7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzU2VsZWN0ZWQgPyAnIzM4ZThmZicgOiAnI2ZmYjgzOCc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocC54LCBwLnksIHB1bHNlUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIE5vZGUgYmFja2Ryb3AgY2lyY2xlXG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNTZWxlY3RlZCA/ICcjMTUzNzRhJyA6IGlzTGlua2VkID8gJyMyYTFkMGInIDogJyMwYjE1MjQnO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNTZWxlY3RlZCA/ICcjMzhlOGZmJyA6IGlzTGlua2VkID8gJyNmZmI4MzgnIDogJyM3YWM4ZTAnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzU2VsZWN0ZWQgfHwgaXNIb3ZlcmVkID8gMi40IDogMS42O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgbm9kZVIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIERpc2ggaWNvbiBpbnNpZGUgbm9kZVxuICAgICAgaWYgKHRoaXMuZGlzaEltZykge1xuICAgICAgICBjb25zdCBpY29uU2l6ZSA9IG5vZGVSICogMS42NTtcbiAgICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmRpc2hJbWcsIHAueCAtIGljb25TaXplICogMC41LCBwLnkgLSBpY29uU2l6ZSAqIDAuNSwgaWNvblNpemUsIGljb25TaXplKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmYjgzOCc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwLngsIHAueSwgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDcmlzcCBzdGF0aW9uIGNvZGUgbGFiZWwgcGlsbFxuICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJDaGFrcmFQZXRjaFwiLCBtb25vc3BhY2UnO1xuICAgICAgY29uc3QgbGFiZWwgPSBwLm9icy5jb2RlO1xuICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQobGFiZWwpLndpZHRoO1xuICAgICAgY29uc3QgbHggPSBwLnggLSB0dyAqIDAuNSAtIDQ7XG4gICAgICBjb25zdCBseSA9IHAueSArIG5vZGVSICsgNDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg0LCA3LCAxNCwgMC44NCknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNMaW5rZWQgPyAncmdiYSgyNTUsIDE4NCwgNTYsIDAuNjUpJyA6ICdyZ2JhKDEyMiwgMjAwLCAyMjQsIDAuNCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgucm91bmRSZWN0KGx4LCBseSwgdHcgKyA4LCAxNSwgMyk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNMaW5rZWQgPyAnI2ZmZDI3YScgOiAnI2Q2ZjRmZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWwsIHAueCwgbHkgKyA4KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gR2xvYmUgdGl0bGUgY2FwdGlvbiAob21pdCBvbiB1bHRyYS1zaG9ydCBsYW5kc2NhcGUgb3IgY29tcGFjdCBwb3J0cmFpdCB2aWV3cG9ydHMpXG4gICAgaWYgKCF0aGlzLmxheW91dC5pc1BvcnRyYWl0ICYmIHRoaXMubGF5b3V0LmhlaWdodCA+PSA0NTApIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjA0LCAxMjAsIDAuODUpJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsVGV4dCgnR0xPQkFMIE9CU0VSVkFUT1JZIEFSUkFZIChWTEJJKScsIGN4LCBjeSAtIHIgLSAxMik7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCbGFja0hvbGVTY29wZShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBFdmVudEhvcml6b25TaW0pOiB2b2lkIHtcbiAgICBjb25zdCB7IHNjb3BlWDogY3gsIHNjb3BlWTogY3ksIHNjb3BlUjogciB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgY2ZnID0gc2ltLmdldFRhcmdldCgpO1xuXG4gICAgLy8gT24gdGl0bGUgc2NyZWVuLCBzaG93Y2FzZSBjcmlzcCBpY29uaWMgZ2xvd2luZyBhbWJlciByaW5nIVxuICAgIGNvbnN0IGNvdk5vcm0gPSBzaW0uc2NyZWVuID09PSAndGl0bGUnID8gMSA6IHNpbS51dkNvdmVyYWdlIC8gMTAwO1xuICAgIGNvbnN0IGNsYXJpdHlOb3JtID0gc2ltLnNjcmVlbiA9PT0gJ3RpdGxlJyA/IDEgOiBzaW0uc2lnbmFsQ2xhcml0eSAvIDEwMDtcbiAgICBjb25zdCBub2lzZU5vcm0gPSBzaW0uc2NyZWVuID09PSAndGl0bGUnID8gMCA6IHNpbS5waGFzZU5vaXNlIC8gMTAwO1xuXG4gICAgLy8gMS4gUmVuZGVyIGJsYWNrIGhvbGUgYWNjcmV0aW9uIHJpbmcgb250byBvZmZzY3JlZW4gMjQweDI0MCBidWZmZXJcbiAgICB0aGlzLnJlbmRlckJsYWNrSG9sZUJ1ZmZlcihzaW0sIGNvdk5vcm0sIGNsYXJpdHlOb3JtLCBub2lzZU5vcm0pO1xuXG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIFNjb3BlIGNpcmN1bGFyIGhvdXNpbmdcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwMzA0MDcnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDbGlwIHRvIHNjb3BlIGNpcmNsZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByIC0gMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICAvLyBEeW5hbWljIGF0bW9zcGhlcmljIGJsdXIgJiBwaGFzZSBqaXR0ZXJcbiAgICBjb25zdCBibHVyUHggPVxuICAgICAgc2ltLmZvY3VzTG9ja2VkIHx8IHNpbS5zY3JlZW4gPT09ICd0aXRsZSdcbiAgICAgICAgPyAwLjVcbiAgICAgICAgOiBNYXRoLm1heCgwLjgsICgxIC0gY292Tm9ybSkgKiAxMSArIG5vaXNlTm9ybSAqIDkpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsdGVyID0gYGJsdXIoJHtibHVyUHgudG9GaXhlZCgxKX1weClgO1xuXG4gICAgLy8gTWFpbiByZWNvbnN0cnVjdGVkIGJsYWNrIGhvbGUgaW1hZ2VcbiAgICBjb25zdCBqaXR0ZXJYID0gbm9pc2VOb3JtID4gMC4yNSA/IE1hdGguc2luKHNpbS5lbGFwc2VkVGltZSAqIDM3KSAqIG5vaXNlTm9ybSAqIDUgOiAwO1xuICAgIGNvbnN0IGppdHRlclkgPSBub2lzZU5vcm0gPiAwLjI1ID8gTWF0aC5jb3Moc2ltLmVsYXBzZWRUaW1lICogMjkpICogbm9pc2VOb3JtICogNCA6IDA7XG4gICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJoQ2FudmFzLCBjeCAtIHIgKyBqaXR0ZXJYLCBjeSAtIHIgKyBqaXR0ZXJZLCByICogMiwgciAqIDIpO1xuXG4gICAgLy8gUGhhc2Utbm9pc2UgZ2hvc3RpbmcgKGRvdWJsZS12aXNpb24gaW50ZXJmZXJvbWV0cnkgcGhhc2UgZXJyb3IhKVxuICAgIGlmIChub2lzZU5vcm0gPiAwLjIyICYmICFzaW0uZm9jdXNMb2NrZWQgJiYgc2ltLnNjcmVlbiAhPT0gJ3RpdGxlJykge1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5taW4oMC40NSwgbm9pc2VOb3JtICogMC41KTtcbiAgICAgIGNvbnN0IG9mZnNldCA9IG5vaXNlTm9ybSAqIDE0O1xuICAgICAgY3R4LmRyYXdJbWFnZShcbiAgICAgICAgdGhpcy5iaENhbnZhcyxcbiAgICAgICAgY3ggLSByICsgTWF0aC5jb3Moc2ltLmVsYXBzZWRUaW1lICogNikgKiBvZmZzZXQsXG4gICAgICAgIGN5IC0gciArIE1hdGguc2luKHNpbS5lbGFwc2VkVGltZSAqIDUpICogb2Zmc2V0LFxuICAgICAgICByICogMixcbiAgICAgICAgciAqIDJcbiAgICAgICk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBTdWJ0bGUgVVYtQ292ZXJhZ2UgdmlydHVhbCBsZW5zIG92ZXJsYXkgdHJhY2tzXG4gICAgaWYgKHNpbS5zaG93VXZPdmVybGF5ICYmIHNpbS5zY3JlZW4gIT09ICd0aXRsZScpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMjMyLCAyNTUsIDAuMTQpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgZm9yIChjb25zdCByaW5nRnJhYyBvZiBbMC4zNSwgMC42NSwgMC45Ml0pIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKGN4LCBjeSwgciAqIHJpbmdGcmFjLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIC8vIFBsb3Qgc3dlcHQgVVYgcG9pbnRzXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNpbS51dlBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBwdCA9IHNpbS51dlBvaW50c1tpXTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHB0LnN0aXRjaGVkXG4gICAgICAgICAgPyAncmdiYSgyNTUsIDIwNiwgODQsIDAuNDUpJ1xuICAgICAgICAgIDogJ3JnYmEoNTYsIDIzMiwgMjU1LCAwLjM2KSc7XG4gICAgICAgIGN0eC5maWxsUmVjdChjeCArIHB0LnUgKiByICogMC45IC0gMS4yLCBjeSAtIHB0LnYgKiByICogMC45IC0gMS4yLCAyLjQsIDIuNCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIEZvY3VzIExvY2sgd2hpdGUtZ29sZCBzbmFwIGZsYXNoXG4gICAgaWYgKHNpbS5mb2N1c0ZsYXNoVGltZXIgPiAwKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCAyMjQsIDE1MCwgJHsoc2ltLmZvY3VzRmxhc2hUaW1lciAvIDEuNCkgKiAwLjQ1fSlgO1xuICAgICAgY3R4LmZpbGxSZWN0KGN4IC0gciwgY3kgLSByLCByICogMiwgciAqIDIpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7IC8vIEVuZCBzY29wZSBjbGlwXG5cbiAgICAvLyBPc2NpbGxvc2NvcGUgcmV0aWNsZSByaW0gJiBjcm9zc2hhaXIgdGlja3NcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzaW0uZm9jdXNMb2NrZWRcbiAgICAgID8gJyMzNGY1OWEnXG4gICAgICA6ICdyZ2JhKDI1NSwgMTc4LCA3MiwgMC41NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSBzaW0uZm9jdXNMb2NrZWQgPyAyLjUgOiAxLjg7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gT3V0ZXIgY29tcGFzcyB0aWNrc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMTc4LCA3MiwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKGkgKiBNYXRoLlBJICogMikgLyAyNDtcbiAgICAgIGNvbnN0IGlubmVyID0gaSAlIDYgPT09IDAgPyByIC0gOCA6IHIgLSA0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCArIE1hdGguY29zKGEpICogaW5uZXIsIGN5ICsgTWF0aC5zaW4oYSkgKiBpbm5lcik7XG4gICAgICBjdHgubGluZVRvKGN4ICsgTWF0aC5jb3MoYSkgKiAociArIDMpLCBjeSArIE1hdGguc2luKGEpICogKHIgKyAzKSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gU2NvcGUgY2FwdGlvblxuICAgIGlmICghdGhpcy5sYXlvdXQuaXNQb3J0cmFpdCAmJiB0aGlzLmxheW91dC5oZWlnaHQgPj0gNDUwKSB7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHNpbS5mb2N1c0xvY2tlZCA/ICcjMzRmNTlhJyA6ICdyZ2JhKDI1NSwgMjA0LCAxMjAsIDAuODUpJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGNvbnN0IHN0YXR1c1RleHQgPVxuICAgICAgICBzaW0uc2NyZWVuID09PSAndGl0bGUnXG4gICAgICAgICAgPyAnRVZFTlQgSE9SSVpPTiBJTlRFUkZFUk9NRVRSWSdcbiAgICAgICAgICA6IHNpbS5mb2N1c0xvY2tlZFxuICAgICAgICAgICAgPyBgJHtjZmcubmFtZX0gXHUyMDE0IFNIQVJQIEZPQ1VTIExPQ0tFRGBcbiAgICAgICAgICAgIDogYCR7Y2ZnLm5hbWV9IFJFQ09OU1RSVUNUSU9OICgke2NmZy5kaXN0YW5jZUxhYmVsfSlgO1xuICAgICAgY3R4LmZpbGxUZXh0KHN0YXR1c1RleHQsIGN4LCBjeSAtIHIgLSAxMik7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQmxhY2tIb2xlQnVmZmVyKFxuICAgIHNpbTogRXZlbnRIb3Jpem9uU2ltLFxuICAgIGNvdk5vcm06IG51bWJlcixcbiAgICBjbGFyaXR5Tm9ybTogbnVtYmVyLFxuICAgIG5vaXNlTm9ybTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGJjdHggPSB0aGlzLmJoQ3R4O1xuICAgIGNvbnN0IHNpemUgPSB0aGlzLmJoQ2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGhhbGYgPSBzaXplICogMC41O1xuICAgIGNvbnN0IGNmZyA9IHNpbS5nZXRUYXJnZXQoKTtcblxuICAgIGJjdHguY2xlYXJSZWN0KDAsIDAsIHNpemUsIHNpemUpO1xuICAgIGJjdHguZmlsbFN0eWxlID0gJyMwMjAzMDYnO1xuICAgIGJjdHguZmlsbFJlY3QoMCwgMCwgc2l6ZSwgc2l6ZSk7XG5cbiAgICAvLyBPdmVyYWxsIHZpc2liaWxpdHkgcmlzZXMgYXMgYmFzZWxpbmVzIGNvbGxlY3QgVVYgc2FtcGxlcyAoa2VlcCBmYWludCBnbG93IGF0IDAlIHNvIHBsYXllciBzZWVzIHRhcmdldCEpXG4gICAgY29uc3QgcmluZ1N0cmVuZ3RoID0gMC4yNSArIGNvdk5vcm0gKiAwLjc1O1xuICAgIGNvbnN0IHJpbmdSID0gc2l6ZSAqIDAuMjU1O1xuXG4gICAgLy8gMS4gU29mdCBvdXRlciBhbWJlciBwbGFzbWEgaGFsb1xuICAgIGNvbnN0IG91dGVyR2xvdyA9IGJjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoaGFsZiwgaGFsZiwgcmluZ1IgKiAwLjU1LCBoYWxmLCBoYWxmLCByaW5nUiAqIDEuOSk7XG4gICAgb3V0ZXJHbG93LmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNTUsIDExOCwgMTgsICR7MC40MiAqIHJpbmdTdHJlbmd0aH0pYCk7XG4gICAgb3V0ZXJHbG93LmFkZENvbG9yU3RvcCgwLjUsIGByZ2JhKDIxMCwgNjgsIDgsICR7MC4yMiAqIHJpbmdTdHJlbmd0aH0pYCk7XG4gICAgb3V0ZXJHbG93LmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLCAwLCAwLCAwKScpO1xuICAgIGJjdHguZmlsbFN0eWxlID0gb3V0ZXJHbG93O1xuICAgIGJjdHguYmVnaW5QYXRoKCk7XG4gICAgYmN0eC5hcmMoaGFsZiwgaGFsZiwgcmluZ1IgKiAxLjksIDAsIE1hdGguUEkgKiAyKTtcbiAgICBiY3R4LmZpbGwoKTtcblxuICAgIC8vIDIuIERvcHBsZXItYmVhbWVkIGFjY3JldGlvbiByaW5nIHNlZ21lbnRzICg3MiBzbW9vdGggbHVtaW5vdXMgcGxhc21hIHB1ZmZzKVxuICAgIGJjdHguc2F2ZSgpO1xuICAgIGJjdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2xpZ2h0ZXInO1xuICAgIGNvbnN0IHNlZ21lbnRzID0gNzI7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZWdtZW50czsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKGkgLyBzZWdtZW50cykgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IGRvcHBsZXIgPSAwLjQyICsgMC41OCAqICgwLjUgKyAwLjUgKiBNYXRoLmNvcyhhIC0gY2ZnLmRvcHBsZXJBbmdsZVJhZCkpO1xuXG4gICAgICAvLyBTZ3IgQSogZmFzdC1vcmJpdGluZyBwbGFzbWEgaG90LXNwb3RzIVxuICAgICAgbGV0IGhvdHNwb3QgPSAwO1xuICAgICAgaWYgKGNmZy5mbGlja2VyU3BlZWQgPiAwKSB7XG4gICAgICAgIGNvbnN0IG9yYml0ID0gc2ltLmVsYXBzZWRUaW1lICogY2ZnLmZsaWNrZXJTcGVlZDtcbiAgICAgICAgY29uc3QgaDEgPSBNYXRoLm1heCgwLCBNYXRoLmNvcyhhIC0gb3JiaXQpKSAqKiA2O1xuICAgICAgICBjb25zdCBoMiA9IE1hdGgubWF4KDAsIE1hdGguY29zKGEgLSBvcmJpdCAqIDAuNzIgKyAyLjEpKSAqKiA1O1xuICAgICAgICBjb25zdCBoMyA9IE1hdGgubWF4KDAsIE1hdGguY29zKGEgLSBvcmJpdCAqIDEuMTUgKyA0LjMpKSAqKiA3O1xuICAgICAgICBob3RzcG90ID0gKGgxICogMC43ICsgaDIgKiAwLjU1ICsgaDMgKiAwLjUpICogKDAuNiArIDAuNCAqIGNsYXJpdHlOb3JtKTtcbiAgICAgIH1cblxuICAgICAgLy8gTG93LVVWIGNvdmVyYWdlIGNyZWF0ZXMgdW5ldmVuIHBhdGNoeSBnYXBzIGFyb3VuZCB0aGUgcmluZ1xuICAgICAgY29uc3QgZ2FwTWFzayA9XG4gICAgICAgIGNvdk5vcm0gPj0gMC44NVxuICAgICAgICAgID8gMVxuICAgICAgICAgIDogMC40NSArIDAuNTUgKiAoMC41ICsgMC41ICogTWF0aC5zaW4oYSAqIDMgKyBzaW0uZWFydGhBbmdsZSAqIDIpKTtcblxuICAgICAgY29uc3QgaW50ZW5zaXR5ID0gTWF0aC5taW4oMS4zNSwgKGRvcHBsZXIgKiAwLjc4ICsgaG90c3BvdCkgKiByaW5nU3RyZW5ndGggKiBnYXBNYXNrKTtcbiAgICAgIGNvbnN0IHB4ID0gaGFsZiArIE1hdGguY29zKGEpICogcmluZ1I7XG4gICAgICBjb25zdCBweSA9IGhhbGYgKyBNYXRoLnNpbihhKSAqIHJpbmdSO1xuICAgICAgY29uc3QgcHVmZlIgPSBzaXplICogKDAuMDk1ICsgKDEgLSBjbGFyaXR5Tm9ybSkgKiAwLjA0NSk7XG5cbiAgICAgIGNvbnN0IGcgPSBiY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHB4LCBweSwgMCwgcHgsIHB5LCBwdWZmUik7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNTUsIDI0MCwgMTk1LCAke01hdGgubWluKDEsIGludGVuc2l0eSAqIDAuNTUpfSlgKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAuNCwgYHJnYmEoMjU1LCAxNDYsIDI2LCAke01hdGgubWluKDEsIGludGVuc2l0eSAqIDAuNDIpfSlgKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE4MCwgNDIsIDAsIDApJyk7XG4gICAgICBiY3R4LmZpbGxTdHlsZSA9IGc7XG4gICAgICBiY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgYmN0eC5hcmMocHgsIHB5LCBwdWZmUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgYmN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gQ3Jpc3AgaW5uZXIgcGhvdG9uIHJpbmcgd2hlbiBjbGFyaXR5ICYgY292ZXJhZ2UgYXJlIGhpZ2hcbiAgICBjb25zdCBwaG90b25BbHBoYSA9IE1hdGgubWF4KDAsIChjb3ZOb3JtICogY2xhcml0eU5vcm0gLSAwLjM1KSAqIDEuMTUpO1xuICAgIGlmIChwaG90b25BbHBoYSA+IDAuMDIpIHtcbiAgICAgIGJjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNTUsIDI0MiwgMjAwLCAke01hdGgubWluKDAuOTUsIHBob3RvbkFscGhhKX0pYDtcbiAgICAgIGJjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgYmN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGJjdHguYXJjKGhhbGYsIGhhbGYsIHJpbmdSICogMC44NCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgYmN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgYmN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAzLiBQaXRjaC1ibGFjayBFdmVudCBIb3Jpem9uIFNoYWRvdyBpbiB0aGUgY2VudGVyXG4gICAgY29uc3Qgc2hhZG93UiA9IHJpbmdSICogMC43NjtcbiAgICBjb25zdCBzaGFkb3dHcmFkID0gYmN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChoYWxmLCBoYWxmLCBzaGFkb3dSICogMC42OCwgaGFsZiwgaGFsZiwgc2hhZG93UiAqIDEuMDgpO1xuICAgIHNoYWRvd0dyYWQuYWRkQ29sb3JTdG9wKDAsICcjMDEwMTAzJyk7XG4gICAgc2hhZG93R3JhZC5hZGRDb2xvclN0b3AoMC44MiwgJ3JnYmEoMiwgMiwgNSwgMC45NiknKTtcbiAgICBzaGFkb3dHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyLCAyLCA1LCAwKScpO1xuICAgIGJjdHguZmlsbFN0eWxlID0gc2hhZG93R3JhZDtcbiAgICBiY3R4LmJlZ2luUGF0aCgpO1xuICAgIGJjdHguYXJjKGhhbGYsIGhhbGYsIHNoYWRvd1IgKiAxLjA4LCAwLCBNYXRoLlBJICogMik7XG4gICAgYmN0eC5maWxsKCk7XG5cbiAgICAvLyA0LiBBdG1vc3BoZXJpYyBzdGF0aWMgc3BlY2tsZSBpZiBub2lzZSBpcyBoaWdoXG4gICAgaWYgKG5vaXNlTm9ybSA+IDAuMyAmJiAhc2ltLmZvY3VzTG9ja2VkICYmIHNpbS5zY3JlZW4gIT09ICd0aXRsZScpIHtcbiAgICAgIGJjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCAxNzAsIDYwLCAke25vaXNlTm9ybSAqIDAuMTZ9KWA7XG4gICAgICBjb25zdCBzcGVja0NvdW50ID0gTWF0aC5mbG9vcihub2lzZU5vcm0gKiAzNSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNwZWNrQ291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCBzeCA9ICgoTWF0aC5zaW4oaSAqIDc4LjIzICsgc2ltLmVsYXBzZWRUaW1lICogMTkpICogMC41ICsgMC41KSAqIHNpemUpIHwgMDtcbiAgICAgICAgY29uc3Qgc3kgPSAoKE1hdGguY29zKGkgKiA0NS4xNyArIHNpbS5lbGFwc2VkVGltZSAqIDIzKSAqIDAuNSArIDAuNSkgKiBzaXplKSB8IDA7XG4gICAgICAgIGJjdHguZmlsbFJlY3Qoc3gsIHN5LCAzLCAyKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdPc2NpbGxvc2NvcGUoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogRXZlbnRIb3Jpem9uU2ltKTogdm9pZCB7XG4gICAgY29uc3QgeyBvc2NYOiB4LCBvc2NZOiB5LCBvc2NXOiB3LCBvc2NIOiBoIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBub2lzZU5vcm0gPSBzaW0ucGhhc2VOb2lzZSAvIDEwMDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gRGFyayBvc2NpbGxvc2NvcGUgZnJhbWVcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNSwgOSwgMTYsIDAuODgpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDE3OCwgNzIsIDAuMzgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHgsIHksIHcsIGgsIDgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3BsaXQgb3NjaWxsb3Njb3BlIGludG8gbGVmdCA1OCUgUGhhc2UgV2F2ZWZvcm0gYW5kIHJpZ2h0IDQyJSBTcGVjdHJhbCBCYW5kIFdpbmRvd1xuICAgIGNvbnN0IHdhdmVXID0gdyAqIDAuNTc7XG4gICAgY29uc3Qgc3BlY1ggPSB4ICsgd2F2ZVcgKyA4O1xuICAgIGNvbnN0IHNwZWNXID0gdyAtIHdhdmVXIC0gMTQ7XG5cbiAgICAvLyBHcmF0aWN1bGUgbGluZXMgaW5zaWRlIHdhdmVmb3JtIHBhbmVsXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAxNzgsIDcyLCAwLjEpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBtaWRZID0geSArIGggKiAwLjU0O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyA4LCBtaWRZKTtcbiAgICBjdHgubGluZVRvKHggKyB3YXZlVyAtIDQsIG1pZFkpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHdhdmVXICsgMiwgeSArIDYpO1xuICAgIGN0eC5saW5lVG8oeCArIHdhdmVXICsgMiwgeSArIGggLSA2KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBJZGVhbCByZWZlcmVuY2UgY2FycmllciB3YXZlIChmYWludCBhbWJlciBkYXNoZWQpXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDE5NiwgODYsIDAuMyknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA0XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGNvbnN0IGFtcCA9IGggKiAwLjI3O1xuICAgIGZvciAobGV0IHB4ID0gMDsgcHggPD0gd2F2ZVcgLSAxNDsgcHggKz0gNCkge1xuICAgICAgY29uc3QgdCA9IChweCAvICh3YXZlVyAtIDE0KSkgKiBNYXRoLlBJICogNCAtIHNpbS5lbGFwc2VkVGltZSAqIDMuODtcbiAgICAgIGNvbnN0IHd5ID0gbWlkWSArIE1hdGguc2luKHQpICogYW1wO1xuICAgICAgaWYgKHB4ID09PSAwKSBjdHgubW92ZVRvKHggKyA4ICsgcHgsIHd5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4ICsgOCArIHB4LCB3eSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gTGl2ZSBpbmNvbWluZyByYWRpbyBzaWduYWwgd2F2ZSAoaml0dGVyZWQgYnkgYXRtb3NwaGVyaWMgcGhhc2Ugbm9pc2UpXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCBpc0NsZWFuID0gc2ltLnNpZ25hbENsYXJpdHkgPj0gc2ltLmdldFRhcmdldCgpLnRhcmdldENsYXJpdHk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gaXNDbGVhbiA/ICcjMzRmNTlhJyA6IG5vaXNlTm9ybSA+IDAuNTUgPyAnI2ZmNWUzYScgOiAnI2ZmYjgzOCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMDtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBjdHguc3Ryb2tlU3R5bGU7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSA2O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBweCA9IDA7IHB4IDw9IHdhdmVXIC0gMTQ7IHB4ICs9IDMpIHtcbiAgICAgIGNvbnN0IGZyYWMgPSBweCAvICh3YXZlVyAtIDE0KTtcbiAgICAgIGNvbnN0IHQgPSBmcmFjICogTWF0aC5QSSAqIDQgLSBzaW0uZWxhcHNlZFRpbWUgKiAzLjg7XG4gICAgICBjb25zdCBwaGFzZUppdHRlciA9IE1hdGguc2luKGZyYWMgKiAyOSArIHNpbS5lbGFwc2VkVGltZSAqIDE3KSAqIG5vaXNlTm9ybSAqIDEuNDU7XG4gICAgICBjb25zdCBzdGF0aWNCdW1wID0gTWF0aC5zaW4oZnJhYyAqIDczIC0gc2ltLmVsYXBzZWRUaW1lICogNDEpICogbm9pc2VOb3JtICogYW1wICogMC42MjtcbiAgICAgIGNvbnN0IHd5ID0gbWlkWSArIE1hdGguc2luKHQgKyBwaGFzZUppdHRlcikgKiBhbXAgKyBzdGF0aWNCdW1wO1xuICAgICAgaWYgKHB4ID09PSAwKSBjdHgubW92ZVRvKHggKyA4ICsgcHgsIHd5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4ICsgOCArIHB4LCB3eSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gV2F2ZWZvcm0gaGVhZGVyXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmFQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyMTAsIDE0MCwgMC44MiknO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxUZXh0KCdQSEFTRSBPU0NJTExPU0NPUEUnLCB4ICsgMTAsIHkgKyAxNCk7XG5cbiAgICAvLyBSaWdodCBzaWRlOiBTcGVjdHJhbCBCYW5kIEF0bW9zcGhlcmljIFdpbmRvdyBBbmFseXplciAoMjAwIC0gMzYwIEdIeilcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNTYsIDIzMiwgMjU1LCAwLjg1KSc7XG4gICAgY3R4LmZpbGxUZXh0KCdTUEVDVFJBTCBXSU5ET1cgKEdIeiknLCBzcGVjWCArIDIsIHkgKyAxNCk7XG5cbiAgICBjb25zdCBiYXJUb3AgPSB5ICsgMjI7XG4gICAgY29uc3QgYmFySCA9IGggLSAzMjtcbiAgICBjb25zdCBtaW5GID0gMjAwO1xuICAgIGNvbnN0IG1heEYgPSAzNjA7XG4gICAgY29uc3Qgb3B0Tm9ybSA9IChzaW0ub3B0aW1hbEZyZXEgLSBtaW5GKSAvIChtYXhGIC0gbWluRik7XG4gICAgY29uc3QgdHVuZU5vcm0gPSAoc2ltLnR1bmVkRnJlcSAtIG1pbkYpIC8gKG1heEYgLSBtaW5GKTtcblxuICAgIC8vIERyYXcgY2xlYW4gZ3JlZW4gYXRtb3NwaGVyaWMgd2luZG93IHpvbmVcbiAgICBjb25zdCB3aW5DZW50ZXIgPSBzcGVjWCArIG9wdE5vcm0gKiBzcGVjVztcbiAgICBjb25zdCB3aW5XID0gTWF0aC5tYXgoMTYsIHNwZWNXICogMC4xNik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDUyLCAyNDUsIDE1NCwgMC4yMiknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDUyLCAyNDUsIDE1NCwgMC43KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY3R4LmZpbGxSZWN0KE1hdGgubWF4KHNwZWNYLCB3aW5DZW50ZXIgLSB3aW5XICogMC41KSwgYmFyVG9wLCB3aW5XLCBiYXJIKTtcbiAgICBjdHguc3Ryb2tlUmVjdChNYXRoLm1heChzcGVjWCwgd2luQ2VudGVyIC0gd2luVyAqIDAuNSksIGJhclRvcCwgd2luVywgYmFySCk7XG5cbiAgICAvLyBBdG1vc3BoZXJpYyBub2lzZSBiYXJzIGFjcm9zcyBmcmVxdWVuY2llc1xuICAgIGNvbnN0IGJpbnMgPSAxODtcbiAgICBjb25zdCBiaW5XID0gc3BlY1cgLyBiaW5zO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYmluczsgaSsrKSB7XG4gICAgICBjb25zdCBmID0gbWluRiArICgoaSArIDAuNSkgLyBiaW5zKSAqIChtYXhGIC0gbWluRik7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5hYnMoZiAtIHNpbS5vcHRpbWFsRnJlcSk7XG4gICAgICBjb25zdCBiYXJGcmFjID0gTWF0aC5taW4oMC45NSwgMC4xNCArIChkaXN0IC8gNjUpICogMC43MiArIE1hdGguc2luKGkgKiAyLjEgKyBzaW0uZWxhcHNlZFRpbWUgKiAzKSAqIDAuMDgpO1xuICAgICAgY29uc3QgYmggPSBiYXJGcmFjICogYmFySDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBkaXN0IDwgMTQgPyAncmdiYSg1MiwgMjQ1LCAxNTQsIDAuNjUpJyA6ICdyZ2JhKDI1NSwgMTIwLCA0OCwgMC40NSknO1xuICAgICAgY3R4LmZpbGxSZWN0KHNwZWNYICsgaSAqIGJpblcgKyAxLCBiYXJUb3AgKyBiYXJIIC0gYmgsIE1hdGgubWF4KDIsIGJpblcgLSAyKSwgYmgpO1xuICAgIH1cblxuICAgIC8vIFBsYXllcidzIGN1cnJlbnQgdHVuZWQgZnJlcXVlbmN5IG5lZWRsZVxuICAgIGNvbnN0IHR1bmVYID0gc3BlY1ggKyBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0dW5lTm9ybSkpICogc3BlY1c7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHR1bmVYLCBiYXJUb3AgLSAyKTtcbiAgICBjdHgubGluZVRvKHR1bmVYLCBiYXJUb3AgKyBiYXJIICsgMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IE9CU0VSVkFUT1JJRVMsIFRBUkdFVFMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHR5cGUge1xuICBCYXNlbGluZUxpbmssXG4gIENvbmNlcHRJZCxcbiAgR2FtZVNjcmVlbixcbiAgT2JzZXJ2YXRvcnksXG4gIFByb2plY3RlZE9ic2VydmF0b3J5LFxuICBUYXJnZXRDb25maWcsXG4gIFRhcmdldElkLFxuICBUdXRvcmlhbFN0YXRlLFxuICBVVlBvaW50LFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTaW1DYWxsYmFja3Mge1xuICBvbkNvbmNlcHRUcmlnZ2VyOiAoaWQ6IENvbmNlcHRJZCkgPT4gdm9pZDtcbiAgb25Gb2N1c0xvY2tlZDogKHRhcmdldDogVGFyZ2V0Q29uZmlnLCBzY29yZUF3YXJkZWQ6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TZng6IChuYW1lOiAnY2xpY2snIHwgJ2xpbmsnIHwgJ3N0aXRjaCcgfCAnZmlsdGVyJyB8ICdub2lzZScgfCAnZm9jdXMnKSA9PiB2b2lkO1xuICBvblN0YXRlQ2hhbmdlOiAoKSA9PiB2b2lkO1xufVxuXG5jb25zdCBVVl9HUklEX1NJWkUgPSAyMDsgLy8gMjB4MjAgdmlydHVhbCBsZW5zIGdyaWQgKGNpcmN1bGFyIG1hc2spXG5cbmV4cG9ydCBjbGFzcyBFdmVudEhvcml6b25TaW0ge1xuICBwdWJsaWMgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHVibGljIHRhcmdldElkOiBUYXJnZXRJZCA9ICdtODcnO1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgbGl2ZXMgPSAzOyAvLyBDb21wYXRpYmlsaXR5IHdpdGggc3RhbmRhcmQgR2FtZUhhbmRsZSBjb250cmFjdFxuICBwdWJsaWMgY29tcGxldGVkVGFyZ2V0cyA9IG5ldyBTZXQ8VGFyZ2V0SWQ+KCk7XG4gIHB1YmxpYyBzZWVuQ29uY2VwdHMgPSBuZXcgU2V0PENvbmNlcHRJZD4oKTtcblxuICBwdWJsaWMgZWFydGhBbmdsZSA9IDEuMzU7IC8vIFJhZGlhbnMgXHUyMDE0IHN0YXJ0cyBzaG93aW5nIEFtZXJpY2FzICsgSGF3YWlpICsgU3BhaW4gKyBBbnRhcmN0aWNhXG4gIHB1YmxpYyBzcGluU3BlZWQgPSAxOyAvLyAwID0gcGF1c2VkLCAxID0gbm9ybWFsLCAyID0gZmFzdFxuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG4gIHB1YmxpYyBlbGFwc2VkVGltZSA9IDA7XG5cbiAgcHVibGljIGxpbmtzOiBCYXNlbGluZUxpbmtbXSA9IFtdO1xuICBwdWJsaWMgc2VsZWN0ZWRPYnNJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBob3ZlcmVkT2JzSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIHB1YmxpYyB0dW5lZEZyZXEgPSAyMzA7IC8vIEdIeiAocmFuZ2UgMjAwIHRvIDM2MClcbiAgcHVibGljIG9wdGltYWxGcmVxID0gMjMwOyAvLyBHSHpcbiAgcHVibGljIHN0b3JtUHVsc2UgPSAwOyAvLyAwLi4xIHRlbXBvcmFyeSBhdG1vc3BoZXJpYyBndXN0XG5cbiAgcHVibGljIHV2Q292ZXJhZ2UgPSAwOyAvLyAwLi4xMDBcbiAgcHVibGljIHNpZ25hbENsYXJpdHkgPSA2MjsgLy8gMC4uMTAwXG4gIHB1YmxpYyBwaGFzZU5vaXNlID0gMzg7IC8vIDAuLjEwMFxuICBwdWJsaWMgc3RpdGNoZWRDb3VudCA9IDA7XG4gIHB1YmxpYyBzdGl0Y2hlZFRyaWFuZ2xlczogQXJyYXk8W3N0cmluZywgc3RyaW5nLCBzdHJpbmddPiA9IFtdO1xuXG4gIHB1YmxpYyB1dlBvaW50czogVVZQb2ludFtdID0gW107XG4gIHByaXZhdGUgdXZCaW5zID0gbmV3IFVpbnQ4QXJyYXkoVVZfR1JJRF9TSVpFICogVVZfR1JJRF9TSVpFKTtcbiAgcHJpdmF0ZSB0b3RhbENpcmN1bGFyQmlucyA9IDA7XG5cbiAgcHVibGljIGZvY3VzTG9ja2VkID0gZmFsc2U7XG4gIHB1YmxpYyBmb2N1c0ZsYXNoVGltZXIgPSAwO1xuICBwdWJsaWMgZm9jdXNIb2xkVGltZXIgPSAwO1xuICBwdWJsaWMgc2hvd1V2T3ZlcmxheSA9IHRydWU7XG5cbiAgcHVibGljIHR1dG9yaWFsOiBUdXRvcmlhbFN0YXRlID0geyBhY3RpdmU6IHRydWUsIHN0ZXA6IDAgfTtcbiAgcHJpdmF0ZSBub2lzZUFsZXJ0VGltZXIgPSAwO1xuICBwcml2YXRlIGRvcHBsZXJBbGVydFNlbnQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBlYXJ0aFJvdGF0aW9uQWNjdW0gPSAwO1xuXG4gIHB1YmxpYyBjYWxsYmFja3M6IFNpbUNhbGxiYWNrcztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFNpbUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuY29tcHV0ZVRvdGFsQ2lyY3VsYXJCaW5zKCk7XG4gICAgdGhpcy5yZXNldFRhcmdldCgnbTg3JywgZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlVG90YWxDaXJjdWxhckJpbnMoKTogdm9pZCB7XG4gICAgbGV0IGNvdW50ID0gMDtcbiAgICBjb25zdCBoYWxmID0gVVZfR1JJRF9TSVpFIC8gMjtcbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IFVWX0dSSURfU0laRTsgeSsrKSB7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IFVWX0dSSURfU0laRTsgeCsrKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gKHggKyAwLjUgLSBoYWxmKSAvIGhhbGY7XG4gICAgICAgIGNvbnN0IGR5ID0gKHkgKyAwLjUgLSBoYWxmKSAvIGhhbGY7XG4gICAgICAgIGNvbnN0IHIyID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICAgIGlmIChyMiA8PSAwLjk2ICYmIHIyID49IDAuMDQpIHtcbiAgICAgICAgICBjb3VudCsrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMudG90YWxDaXJjdWxhckJpbnMgPSBNYXRoLm1heCgxLCBjb3VudCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0VGFyZ2V0KCk6IFRhcmdldENvbmZpZyB7XG4gICAgcmV0dXJuIFRBUkdFVFNbdGhpcy50YXJnZXRJZF07XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5yZXNldFRhcmdldCh0aGlzLnRhcmdldElkLCBmYWxzZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFRhcmdldChpZDogVGFyZ2V0SWQsIHRyaWdnZXJJbnRybyA9IHRydWUpOiB2b2lkIHtcbiAgICB0aGlzLnRhcmdldElkID0gaWQ7XG4gICAgdGhpcy5yZXNldFRhcmdldChpZCwgdHJpZ2dlckludHJvKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXRlQ2hhbmdlKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzZXRUYXJnZXQoaWQ6IFRhcmdldElkLCB0cmlnZ2VySW50cm86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRhcmdldElkID0gaWQ7XG4gICAgY29uc3QgY2ZnID0gVEFSR0VUU1tpZF07XG4gICAgdGhpcy5saW5rcyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRPYnNJZCA9IG51bGw7XG4gICAgdGhpcy51dlBvaW50cyA9IFtdO1xuICAgIHRoaXMudXZCaW5zLmZpbGwoMCk7XG4gICAgdGhpcy51dkNvdmVyYWdlID0gMDtcbiAgICB0aGlzLnN0aXRjaGVkQ291bnQgPSAwO1xuICAgIHRoaXMuc3RpdGNoZWRUcmlhbmdsZXMgPSBbXTtcbiAgICB0aGlzLmZvY3VzTG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5mb2N1c0ZsYXNoVGltZXIgPSAwO1xuICAgIHRoaXMuZm9jdXNIb2xkVGltZXIgPSAwO1xuICAgIHRoaXMuZWFydGhBbmdsZSA9IDEuNDI7IC8vIEFtZXJpY2FzIGNlbnRlcmVkIG5pY2VseVxuICAgIHRoaXMuc3BpblNwZWVkID0gMTtcbiAgICB0aGlzLnR1bmVkRnJlcSA9IGlkID09PSAnbTg3JyA/IDIxNSA6IDIzNTsgLy8gU3RhcnQgc2xpZ2h0bHkgb2ZmIHNvIHBsYXllciB0dW5lcyBTcGVjdHJhbCBGaWx0ZXIhXG4gICAgdGhpcy5vcHRpbWFsRnJlcSA9IGNmZy5iYXNlT3B0aW1hbEZyZXE7XG4gICAgdGhpcy5waGFzZU5vaXNlID0gY2ZnLmJhc2VOb2lzZUxldmVsO1xuICAgIHRoaXMuc2lnbmFsQ2xhcml0eSA9IE1hdGgubWF4KDIwLCAxMDAgLSB0aGlzLnBoYXNlTm9pc2UpO1xuICAgIHRoaXMuc3Rvcm1QdWxzZSA9IDA7XG4gICAgdGhpcy5ub2lzZUFsZXJ0VGltZXIgPSAwO1xuICAgIHRoaXMuZWFydGhSb3RhdGlvbkFjY3VtID0gMDtcbiAgICB0aGlzLmRvcHBsZXJBbGVydFNlbnQgPSBmYWxzZTtcblxuICAgIGlmIChpZCA9PT0gJ204NycgJiYgIXRoaXMuY29tcGxldGVkVGFyZ2V0cy5oYXMoJ204NycpKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsID0geyBhY3RpdmU6IHRydWUsIHN0ZXA6IDAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbCA9IHsgYWN0aXZlOiBmYWxzZSwgc3RlcDogNCB9O1xuICAgIH1cblxuICAgIGlmICh0cmlnZ2VySW50cm8gJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBpZCA9PT0gJ3NncmEnKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCdzZ3JhX2ZsaWNrZXInKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckNvbmNlcHQoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNlZW5Db25jZXB0cy5oYXMoaWQpKSByZXR1cm47XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGlkKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbmNlcHRUcmlnZ2VyKGlkKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRTcGluU3BlZWQoc3BlZWQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3BpblNwZWVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMiwgc3BlZWQpKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblNmeCgnY2xpY2snKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXRlQ2hhbmdlKCk7XG4gIH1cblxuICBwdWJsaWMgbnVkZ2VFYXJ0aChkZWx0YVJhZDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lYXJ0aEFuZ2xlID0gKHRoaXMuZWFydGhBbmdsZSArIGRlbHRhUmFkICsgTWF0aC5QSSAqIDIpICUgKE1hdGguUEkgKiAyKTtcbiAgICB0aGlzLmVhcnRoUm90YXRpb25BY2N1bSArPSBNYXRoLmFicyhkZWx0YVJhZCk7XG4gICAgaWYgKHRoaXMubGlua3MubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5zYW1wbGVVVkNvdmVyYWdlKCk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbC5hY3RpdmUgJiYgdGhpcy50dXRvcmlhbC5zdGVwID09PSAxICYmIHRoaXMuZWFydGhSb3RhdGlvbkFjY3VtID4gMC4zNSkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsLnN0ZXAgPSAyO1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCdwaGFzZV9ub2lzZScpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXRlQ2hhbmdlKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0VHVuZWRGcmVxKGZyZXFHSHo6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgyMDAsIE1hdGgubWluKDM2MCwgTWF0aC5yb3VuZChmcmVxR0h6KSkpO1xuICAgIGlmIChjbGFtcGVkICE9PSB0aGlzLnR1bmVkRnJlcSkge1xuICAgICAgdGhpcy50dW5lZEZyZXEgPSBjbGFtcGVkO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguYWJzKHRoaXMudHVuZWRGcmVxIC0gdGhpcy5vcHRpbWFsRnJlcSk7XG4gICAgICBpZiAoZGlzdCA8PSAxMCkge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblNmeCgnZmlsdGVyJyk7XG4gICAgICAgIGlmICh0aGlzLnR1dG9yaWFsLmFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsLnN0ZXAgPT09IDIpIHtcbiAgICAgICAgICB0aGlzLnR1dG9yaWFsLnN0ZXAgPSAzO1xuICAgICAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQoJ3NwZWN0cmFsX2ZpbHRlcicpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXRlQ2hhbmdlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGNsZWFyTGlua3MoKTogdm9pZCB7XG4gICAgdGhpcy5saW5rcyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRPYnNJZCA9IG51bGw7XG4gICAgdGhpcy5yZWNvbXB1dGVTdGl0Y2hlcygpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4KCdjbGljaycpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhdGVDaGFuZ2UoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVCYXNlbGluZShvYnNBSWQ6IHN0cmluZywgb2JzQklkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAob2JzQUlkID09PSBvYnNCSWQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBbYSwgYl0gPSBvYnNBSWQgPCBvYnNCSWQgPyBbb2JzQUlkLCBvYnNCSWRdIDogW29ic0JJZCwgb2JzQUlkXTtcbiAgICBjb25zdCBpZCA9IGAke2F9X18ke2J9YDtcbiAgICBjb25zdCBleGlzdGluZ0lkeCA9IHRoaXMubGlua3MuZmluZEluZGV4KChsKSA9PiBsLmlkID09PSBpZCk7XG4gICAgaWYgKGV4aXN0aW5nSWR4ID49IDApIHtcbiAgICAgIHRoaXMubGlua3Muc3BsaWNlKGV4aXN0aW5nSWR4LCAxKTtcbiAgICAgIHRoaXMucmVjb21wdXRlU3RpdGNoZXMoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZSgpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IG9ic0EgPSBPQlNFUlZBVE9SSUVTLmZpbmQoKG8pID0+IG8uaWQgPT09IGEpO1xuICAgIGNvbnN0IG9ic0IgPSBPQlNFUlZBVE9SSUVTLmZpbmQoKG8pID0+IG8uaWQgPT09IGIpO1xuICAgIGlmICghb2JzQSB8fCAhb2JzQikgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgaXNTaG9ydFBhaXIgPSBvYnNBLnNob3J0UGFpcklkID09PSBvYnNCLmlkIHx8IG9ic0Iuc2hvcnRQYWlySWQgPT09IG9ic0EuaWQ7XG4gICAgY29uc3QgbGVuZ3RoS20gPSB0aGlzLmNvbXB1dGVHcmVhdENpcmNsZUttKG9ic0EsIG9ic0IpO1xuXG4gICAgY29uc3QgcHJldlN0aXRjaGVkID0gdGhpcy5zdGl0Y2hlZENvdW50O1xuICAgIHRoaXMubGlua3MucHVzaCh7XG4gICAgICBpZCxcbiAgICAgIGEsXG4gICAgICBiLFxuICAgICAgaXNTaG9ydFBhaXIsXG4gICAgICBzdGl0Y2hlZDogaXNTaG9ydFBhaXIsXG4gICAgICBsZW5ndGhLbSxcbiAgICB9KTtcblxuICAgIHRoaXMucmVjb21wdXRlU3RpdGNoZXMoKTtcbiAgICB0aGlzLnNhbXBsZVVWQ292ZXJhZ2UoKTtcblxuICAgIGlmICh0aGlzLnN0aXRjaGVkQ291bnQgPiBwcmV2U3RpdGNoZWQpIHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4KCdzdGl0Y2gnKTtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQoJ2Jhc2VsaW5lX3N0aXRjaGluZycpO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWwuYWN0aXZlICYmIHRoaXMudHV0b3JpYWwuc3RlcCA8PSAzKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWwuc3RlcCA9IDQ7XG4gICAgICAgIHRoaXMudHV0b3JpYWwuYWN0aXZlID0gZmFsc2U7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4KCdsaW5rJyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubGlua3MubGVuZ3RoID09PSAxKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCd2bGJpJyk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbC5hY3RpdmUgJiYgdGhpcy50dXRvcmlhbC5zdGVwID09PSAwKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWwuc3RlcCA9IDE7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVTdGl0Y2hlcygpOiB2b2lkIHtcbiAgICBjb25zdCBhZGogPSBuZXcgTWFwPHN0cmluZywgU2V0PHN0cmluZz4+KCk7XG4gICAgZm9yIChjb25zdCBsaW5rIG9mIHRoaXMubGlua3MpIHtcbiAgICAgIGxpbmsuc3RpdGNoZWQgPSBsaW5rLmlzU2hvcnRQYWlyO1xuICAgICAgaWYgKCFhZGouaGFzKGxpbmsuYSkpIGFkai5zZXQobGluay5hLCBuZXcgU2V0KCkpO1xuICAgICAgaWYgKCFhZGouaGFzKGxpbmsuYikpIGFkai5zZXQobGluay5iLCBuZXcgU2V0KCkpO1xuICAgICAgYWRqLmdldChsaW5rLmEpIS5hZGQobGluay5iKTtcbiAgICAgIGFkai5nZXQobGluay5iKSEuYWRkKGxpbmsuYSk7XG4gICAgfVxuXG4gICAgY29uc3QgdHJpYW5nbGVzOiBBcnJheTxbc3RyaW5nLCBzdHJpbmcsIHN0cmluZ10+ID0gW107XG4gICAgY29uc3Qgc2VlblRyaSA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIGZvciAoY29uc3QgbGluayBvZiB0aGlzLmxpbmtzKSB7XG4gICAgICBjb25zdCBuZWlnaGJvcnNBID0gYWRqLmdldChsaW5rLmEpO1xuICAgICAgY29uc3QgbmVpZ2hib3JzQiA9IGFkai5nZXQobGluay5iKTtcbiAgICAgIGlmICghbmVpZ2hib3JzQSB8fCAhbmVpZ2hib3JzQikgY29udGludWU7XG4gICAgICBmb3IgKGNvbnN0IGMgb2YgbmVpZ2hib3JzQSkge1xuICAgICAgICBpZiAobmVpZ2hib3JzQi5oYXMoYykpIHtcbiAgICAgICAgICBjb25zdCBzb3J0ZWQgPSBbbGluay5hLCBsaW5rLmIsIGNdLnNvcnQoKSBhcyBbc3RyaW5nLCBzdHJpbmcsIHN0cmluZ107XG4gICAgICAgICAgY29uc3Qga2V5ID0gc29ydGVkLmpvaW4oJ3wnKTtcbiAgICAgICAgICBpZiAoIXNlZW5UcmkuaGFzKGtleSkpIHtcbiAgICAgICAgICAgIHNlZW5UcmkuYWRkKGtleSk7XG4gICAgICAgICAgICB0cmlhbmdsZXMucHVzaChzb3J0ZWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBsaW5rLnN0aXRjaGVkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3RpdGNoZWRUcmlhbmdsZXMgPSB0cmlhbmdsZXM7XG4gICAgY29uc3Qgc2hvcnRQYWlyc0NvdW50ID0gdGhpcy5saW5rcy5maWx0ZXIoKGwpID0+IGwuaXNTaG9ydFBhaXIpLmxlbmd0aDtcbiAgICB0aGlzLnN0aXRjaGVkQ291bnQgPSB0cmlhbmdsZXMubGVuZ3RoICsgc2hvcnRQYWlyc0NvdW50O1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlR3JlYXRDaXJjbGVLbShhOiBPYnNlcnZhdG9yeSwgYjogT2JzZXJ2YXRvcnkpOiBudW1iZXIge1xuICAgIGNvbnN0IHRvUmFkID0gTWF0aC5QSSAvIDE4MDtcbiAgICBjb25zdCBkTGF0ID0gKGIubGF0IC0gYS5sYXQpICogdG9SYWQ7XG4gICAgY29uc3QgZExvbiA9IChiLmxvbiAtIGEubG9uKSAqIHRvUmFkO1xuICAgIGNvbnN0IGxhdDEgPSBhLmxhdCAqIHRvUmFkO1xuICAgIGNvbnN0IGxhdDIgPSBiLmxhdCAqIHRvUmFkO1xuICAgIGNvbnN0IGggPVxuICAgICAgTWF0aC5zaW4oZExhdCAvIDIpICoqIDIgK1xuICAgICAgTWF0aC5jb3MobGF0MSkgKiBNYXRoLmNvcyhsYXQyKSAqIE1hdGguc2luKGRMb24gLyAyKSAqKiAyO1xuICAgIHJldHVybiBNYXRoLnJvdW5kKDIgKiA2MzcxICogTWF0aC5hc2luKE1hdGgubWluKDEsIE1hdGguc3FydChoKSkpKTtcbiAgfVxuXG4gIHB1YmxpYyBwcm9qZWN0T2JzZXJ2YXRvcmllcyhjeDogbnVtYmVyLCBjeTogbnVtYmVyLCByYWRpdXM6IG51bWJlcik6IFByb2plY3RlZE9ic2VydmF0b3J5W10ge1xuICAgIGNvbnN0IHRvUmFkID0gTWF0aC5QSSAvIDE4MDtcbiAgICByZXR1cm4gT0JTRVJWQVRPUklFUy5tYXAoKG9icykgPT4ge1xuICAgICAgY29uc3QgbGF0UiA9IG9icy5sYXQgKiB0b1JhZDtcbiAgICAgIGNvbnN0IGxvblIgPSBvYnMubG9uICogdG9SYWQgKyB0aGlzLmVhcnRoQW5nbGU7XG4gICAgICBjb25zdCB4MyA9IE1hdGguY29zKGxhdFIpICogTWF0aC5zaW4obG9uUik7XG4gICAgICBjb25zdCB5MyA9IC1NYXRoLnNpbihsYXRSKTtcbiAgICAgIGNvbnN0IHozID0gTWF0aC5jb3MobGF0UikgKiBNYXRoLmNvcyhsb25SKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG9icyxcbiAgICAgICAgeDogY3ggKyB4MyAqIHJhZGl1cyxcbiAgICAgICAgeTogY3kgKyB5MyAqIHJhZGl1cyxcbiAgICAgICAgejogejMsXG4gICAgICAgIHZpc2libGU6IHozID4gLTAuMTgsIC8vIFNsaWdodCBsaW1iIHRvbGVyYW5jZSBzbyBtb3VudGFpbi10b3AgZGlzaGVzIHN0YXkgY2xpY2thYmxlIHNtb290aGx5XG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzYW1wbGVVVkNvdmVyYWdlKCk6IHZvaWQge1xuICAgIGNvbnN0IHRvUmFkID0gTWF0aC5QSSAvIDE4MDtcbiAgICBjb25zdCBoYWxmID0gVVZfR1JJRF9TSVpFIC8gMjtcblxuICAgIGZvciAoY29uc3QgbGluayBvZiB0aGlzLmxpbmtzKSB7XG4gICAgICBjb25zdCBvYnNBID0gT0JTRVJWQVRPUklFUy5maW5kKChvKSA9PiBvLmlkID09PSBsaW5rLmEpO1xuICAgICAgY29uc3Qgb2JzQiA9IE9CU0VSVkFUT1JJRVMuZmluZCgobykgPT4gby5pZCA9PT0gbGluay5iKTtcbiAgICAgIGlmICghb2JzQSB8fCAhb2JzQikgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGxhdEEgPSBvYnNBLmxhdCAqIHRvUmFkO1xuICAgICAgY29uc3QgbG9uQSA9IG9ic0EubG9uICogdG9SYWQgKyB0aGlzLmVhcnRoQW5nbGU7XG4gICAgICBjb25zdCBsYXRCID0gb2JzQi5sYXQgKiB0b1JhZDtcbiAgICAgIGNvbnN0IGxvbkIgPSBvYnNCLmxvbiAqIHRvUmFkICsgdGhpcy5lYXJ0aEFuZ2xlO1xuXG4gICAgICAvLyAzRCBiYXNlbGluZSB2ZWN0b3IgcHJvamVjdGVkIG9udG8gY2VsZXN0aWFsIFVWIHBsYW5lXG4gICAgICBjb25zdCBheCA9IE1hdGguY29zKGxhdEEpICogTWF0aC5zaW4obG9uQSk7XG4gICAgICBjb25zdCBheSA9IE1hdGguc2luKGxhdEEpO1xuICAgICAgY29uc3QgYnggPSBNYXRoLmNvcyhsYXRCKSAqIE1hdGguc2luKGxvbkIpO1xuICAgICAgY29uc3QgYnkgPSBNYXRoLnNpbihsYXRCKTtcblxuICAgICAgY29uc3QgdSA9IE1hdGgubWF4KC0wLjk2LCBNYXRoLm1pbigwLjk2LCAoYnggLSBheCkgKiAwLjU2KSk7XG4gICAgICBjb25zdCB2ID0gTWF0aC5tYXgoLTAuOTYsIE1hdGgubWluKDAuOTYsIChieSAtIGF5KSAqIDAuNTYpKTtcblxuICAgICAgLy8gUmVjb3JkIGJvdGggY29uanVnYXRlIHBvaW50cyAodSwgdikgYW5kICgtdSwgLXYpIFx1MjAxNCByZWFsIHJhZGlvIGludGVyZmVyb21ldHJ5IEhlcm1pdGlhbiBzeW1tZXRyeSFcbiAgICAgIGNvbnN0IGJydXNoUmFkaXVzID0gbGluay5zdGl0Y2hlZCA/IDIgOiAxO1xuICAgICAgdGhpcy5zdGFtcFV2QmluKHUsIHYsIGJydXNoUmFkaXVzLCBoYWxmKTtcbiAgICAgIHRoaXMuc3RhbXBVdkJpbigtdSwgLXYsIGJydXNoUmFkaXVzLCBoYWxmKTtcblxuICAgICAgaWYgKHRoaXMudXZQb2ludHMubGVuZ3RoID4gOTAwKSB7XG4gICAgICAgIHRoaXMudXZQb2ludHMuc3BsaWNlKDAsIDIpO1xuICAgICAgfVxuICAgICAgdGhpcy51dlBvaW50cy5wdXNoKHsgdSwgdiwgc3RpdGNoZWQ6IGxpbmsuc3RpdGNoZWQgfSk7XG4gICAgICB0aGlzLnV2UG9pbnRzLnB1c2goeyB1OiAtdSwgdjogLXYsIHN0aXRjaGVkOiBsaW5rLnN0aXRjaGVkIH0pO1xuICAgIH1cblxuICAgIC8vIFJlY2FsY3VsYXRlIGNvdmVyYWdlIHBlcmNlbnRhZ2VcbiAgICBsZXQgZmlsbGVkID0gMDtcbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IFVWX0dSSURfU0laRTsgeSsrKSB7XG4gICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IFVWX0dSSURfU0laRTsgeCsrKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gKHggKyAwLjUgLSBoYWxmKSAvIGhhbGY7XG4gICAgICAgIGNvbnN0IGR5ID0gKHkgKyAwLjUgLSBoYWxmKSAvIGhhbGY7XG4gICAgICAgIGNvbnN0IHIyID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICAgIGlmIChyMiA8PSAwLjk2ICYmIHIyID49IDAuMDQgJiYgdGhpcy51dkJpbnNbeSAqIFVWX0dSSURfU0laRSArIHhdID4gMCkge1xuICAgICAgICAgIGZpbGxlZCsrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RpdGNoZWQgYmFzZWxpbmVzIGhlbHAgYnJpZGdlIHJlbWFpbmluZyBkaWZmcmFjdGlvbiBnYXBzIGNsZWFubHlcbiAgICBjb25zdCBzdGl0Y2hCcmlkZ2VCb251cyA9IE1hdGgubWluKDE0LCB0aGlzLnN0aXRjaGVkQ291bnQgKiA1LjUpO1xuICAgIGNvbnN0IHJhd1BjdCA9IChmaWxsZWQgLyB0aGlzLnRvdGFsQ2lyY3VsYXJCaW5zKSAqIDEwMDtcbiAgICB0aGlzLnV2Q292ZXJhZ2UgPSBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQocmF3UGN0ICogMS4xOCArICh0aGlzLmxpbmtzLmxlbmd0aCA+IDAgPyBzdGl0Y2hCcmlkZ2VCb251cyA6IDApKSk7XG4gIH1cblxuICBwcml2YXRlIHN0YW1wVXZCaW4odTogbnVtYmVyLCB2OiBudW1iZXIsIHJhZGl1czogbnVtYmVyLCBoYWxmOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBneCA9IE1hdGguZmxvb3IoKHUgKyAxKSAqIGhhbGYpO1xuICAgIGNvbnN0IGd5ID0gTWF0aC5mbG9vcigodiArIDEpICogaGFsZik7XG4gICAgZm9yIChsZXQgZHkgPSAtcmFkaXVzOyBkeSA8PSByYWRpdXM7IGR5KyspIHtcbiAgICAgIGZvciAobGV0IGR4ID0gLXJhZGl1czsgZHggPD0gcmFkaXVzOyBkeCsrKSB7XG4gICAgICAgIGlmIChkeCAqIGR4ICsgZHkgKiBkeSA+IHJhZGl1cyAqIHJhZGl1cykgY29udGludWU7XG4gICAgICAgIGNvbnN0IG54ID0gZ3ggKyBkeDtcbiAgICAgICAgY29uc3QgbnkgPSBneSArIGR5O1xuICAgICAgICBpZiAobnggPj0gMCAmJiBueCA8IFVWX0dSSURfU0laRSAmJiBueSA+PSAwICYmIG55IDwgVVZfR1JJRF9TSVpFKSB7XG4gICAgICAgICAgdGhpcy51dkJpbnNbbnkgKiBVVl9HUklEX1NJWkUgKyBueF0gPSAxO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLmVsYXBzZWRUaW1lICs9IGNsYW1wZWREdDtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gR2VudGxlIHNob3djYXNlIHJvdGF0aW9uIG9uIHRpdGxlIHNjcmVlblxuICAgICAgdGhpcy5lYXJ0aEFuZ2xlID0gKHRoaXMuZWFydGhBbmdsZSArIGNsYW1wZWREdCAqIDAuMTYpICUgKE1hdGguUEkgKiAyKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIGNvbnN0IGNmZyA9IHRoaXMuZ2V0VGFyZ2V0KCk7XG5cbiAgICAvLyBSb3RhdGUgRWFydGggc21vb3RobHkgYmFzZWQgb24gc3BpblNwZWVkXG4gICAgY29uc3QgYW5ndWxhclZlbCA9IHRoaXMuc3BpblNwZWVkID09PSAwID8gMCA6IHRoaXMuc3BpblNwZWVkID09PSAxID8gMC4yNCA6IDAuNTU7XG4gICAgaWYgKGFuZ3VsYXJWZWwgPiAwKSB7XG4gICAgICBjb25zdCBkVGhldGEgPSBhbmd1bGFyVmVsICogY2xhbXBlZER0O1xuICAgICAgdGhpcy5lYXJ0aEFuZ2xlID0gKHRoaXMuZWFydGhBbmdsZSArIGRUaGV0YSkgJSAoTWF0aC5QSSAqIDIpO1xuICAgICAgaWYgKHRoaXMubGlua3MubGVuZ3RoID4gMCkge1xuICAgICAgICB0aGlzLmVhcnRoUm90YXRpb25BY2N1bSArPSBkVGhldGE7XG4gICAgICAgIHRoaXMuc2FtcGxlVVZDb3ZlcmFnZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgdHV0b3JpYWwgc3RlcCAxIC0+IDIgb25jZSBFYXJ0aCBoYXMgcm90YXRlZCB3aXRoIGFjdGl2ZSBsaW5rc1xuICAgIGlmICh0aGlzLnR1dG9yaWFsLmFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsLnN0ZXAgPT09IDEgJiYgdGhpcy5lYXJ0aFJvdGF0aW9uQWNjdW0gPiAwLjU1KSB7XG4gICAgICB0aGlzLnR1dG9yaWFsLnN0ZXAgPSAyO1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgnZWFydGhfcm90YXRpb24nKTtcbiAgICB9XG5cbiAgICAvLyBEcmlmdCBvcHRpbWFsIGF0bW9zcGhlcmljIGZyZXF1ZW5jeSB3aW5kb3cgc21vb3RobHlcbiAgICB0aGlzLm9wdGltYWxGcmVxID1cbiAgICAgIGNmZy5iYXNlT3B0aW1hbEZyZXEgK1xuICAgICAgTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIGNmZy5mcmVxRHJpZnRTcGVlZCkgKiBjZmcuZnJlcURyaWZ0UmFuZ2UgK1xuICAgICAgTWF0aC5jb3ModGhpcy5lbGFwc2VkVGltZSAqIGNmZy5mcmVxRHJpZnRTcGVlZCAqIDAuNTMpICogKGNmZy5mcmVxRHJpZnRSYW5nZSAqIDAuMzUpO1xuXG4gICAgLy8gUGVyaW9kaWMgZ2VudGxlIGF0bW9zcGhlcmljIHdlYXRoZXIgZ3VzdHNcbiAgICBjb25zdCBndXN0V2F2ZSA9IE1hdGgubWF4KDAsIE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiAodGhpcy50YXJnZXRJZCA9PT0gJ3NncmEnID8gMC42NSA6IDAuMzUpIC0gMS4xKSk7XG4gICAgdGhpcy5zdG9ybVB1bHNlID0gZ3VzdFdhdmUgKiBndXN0V2F2ZTtcblxuICAgIC8vIENhbGN1bGF0ZSBBdG1vc3BoZXJpYyBQaGFzZSBOb2lzZSAmIFNpZ25hbCBDbGFyaXR5XG4gICAgY29uc3QgZnJlcUVycm9yID0gTWF0aC5hYnModGhpcy50dW5lZEZyZXEgLSB0aGlzLm9wdGltYWxGcmVxKTtcbiAgICBjb25zdCBzcGVjdHJhbE5vaXNlID0gTWF0aC5taW4oNjgsIGZyZXFFcnJvciAqICh0aGlzLnRhcmdldElkID09PSAnc2dyYScgPyAxLjE1IDogMC45NSkpO1xuICAgIGNvbnN0IGd1c3ROb2lzZSA9IHRoaXMuc3Rvcm1QdWxzZSAqICh0aGlzLnRhcmdldElkID09PSAnc2dyYScgPyAyMiA6IDE0KTtcbiAgICBjb25zdCBzdGl0Y2hSZWR1Y3Rpb24gPSBNYXRoLm1pbigzNCwgdGhpcy5zdGl0Y2hlZENvdW50ICogMTIpO1xuICAgIGNvbnN0IGxpbmtQZW5hbHR5ID0gdGhpcy5saW5rcy5sZW5ndGggPT09IDAgPyAyNSA6IDA7XG5cbiAgICBjb25zdCB0YXJnZXROb2lzZSA9IE1hdGgubWF4KFxuICAgICAgNCxcbiAgICAgIE1hdGgubWluKDk2LCBjZmcuYmFzZU5vaXNlTGV2ZWwgKiAwLjM1ICsgc3BlY3RyYWxOb2lzZSArIGd1c3ROb2lzZSArIGxpbmtQZW5hbHR5IC0gc3RpdGNoUmVkdWN0aW9uKVxuICAgICk7XG4gICAgdGhpcy5waGFzZU5vaXNlICs9ICh0YXJnZXROb2lzZSAtIHRoaXMucGhhc2VOb2lzZSkgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiAzLjUpO1xuICAgIHRoaXMuc2lnbmFsQ2xhcml0eSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgxMDAgLSB0aGlzLnBoYXNlTm9pc2UpKSk7XG5cbiAgICAvLyBUcmlnZ2VyIFBoYXNlIE5vaXNlIGV4cGxhbmF0aW9uIGlmIG5vaXNlIGlzIGhpZ2ggYWZ0ZXIgZmlyc3QgbGlua1xuICAgIGlmICh0aGlzLmxpbmtzLmxlbmd0aCA+PSAxICYmIHRoaXMucGhhc2VOb2lzZSA+IDQyKSB7XG4gICAgICB0aGlzLm5vaXNlQWxlcnRUaW1lciArPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5ub2lzZUFsZXJ0VGltZXIgPiAyLjIgJiYgIXRoaXMuc2VlbkNvbmNlcHRzLmhhcygncGhhc2Vfbm9pc2UnKSkge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblNmeCgnbm9pc2UnKTtcbiAgICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgncGhhc2Vfbm9pc2UnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBUcmlnZ2VyIERvcHBsZXIgQmVhbWluZyBmYWN0IG9uY2UgY292ZXJhZ2UgY3Jvc3NlcyA0NSUgb24gTTg3KlxuICAgIGlmICh0aGlzLnRhcmdldElkID09PSAnbTg3JyAmJiB0aGlzLnV2Q292ZXJhZ2UgPj0gNDUgJiYgIXRoaXMuZG9wcGxlckFsZXJ0U2VudCkge1xuICAgICAgdGhpcy5kb3BwbGVyQWxlcnRTZW50ID0gdHJ1ZTtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHQoJ2RvcHBsZXJfYmVhbWluZycpO1xuICAgIH1cblxuICAgIC8vIENoZWNrIEZvY3VzIExvY2sgY29uZGl0aW9uXG4gICAgaWYgKHRoaXMuZm9jdXNGbGFzaFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5mb2N1c0ZsYXNoVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmZvY3VzRmxhc2hUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLmZvY3VzTG9ja2VkKSB7XG4gICAgICBjb25zdCBtZWV0c0NvdmVyYWdlID0gdGhpcy51dkNvdmVyYWdlID49IGNmZy50YXJnZXRDb3ZlcmFnZTtcbiAgICAgIGNvbnN0IG1lZXRzQ2xhcml0eSA9IHRoaXMuc2lnbmFsQ2xhcml0eSA+PSBjZmcudGFyZ2V0Q2xhcml0eTtcbiAgICAgIGNvbnN0IG1lZXRzU3RpdGNoZXMgPSB0aGlzLnN0aXRjaGVkQ291bnQgPj0gY2ZnLnJlcXVpcmVkU3RpdGNoZXM7XG4gICAgICBpZiAobWVldHNDb3ZlcmFnZSAmJiBtZWV0c0NsYXJpdHkgJiYgbWVldHNTdGl0Y2hlcykge1xuICAgICAgICB0aGlzLmZvY3VzSG9sZFRpbWVyICs9IGNsYW1wZWREdDtcbiAgICAgICAgaWYgKHRoaXMuZm9jdXNIb2xkVGltZXIgPj0gMC40NSkge1xuICAgICAgICAgIHRoaXMuZm9jdXNMb2NrZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuZm9jdXNGbGFzaFRpbWVyID0gMS40O1xuICAgICAgICAgIGNvbnN0IGF3YXJkID0gTWF0aC5yb3VuZCg1MDAgKyB0aGlzLnV2Q292ZXJhZ2UgKiAzICsgdGhpcy5zaWduYWxDbGFyaXR5ICogNCArIHRoaXMuc3RpdGNoZWRDb3VudCAqIDEyMCk7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSBhd2FyZDtcbiAgICAgICAgICB0aGlzLmNvbXBsZXRlZFRhcmdldHMuYWRkKHRoaXMudGFyZ2V0SWQpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4KCdmb2N1cycpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRm9jdXNMb2NrZWQoY2ZnLCBhd2FyZCk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZSgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmZvY3VzSG9sZFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5mb2N1c0hvbGRUaW1lciAtIGNsYW1wZWREdCAqIDIpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ09OQ0VQVF9DQVJEUywgRlJFUVVFTkNZX1BSRVNFVFMsIE9CU0VSVkFUT1JJRVMsIFRBUkdFVFMgfSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgT2JzZXJ2YXRvcnlSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHsgRXZlbnRIb3Jpem9uU2ltIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgQ29uY2VwdElkLCBTYXZlRGF0YSwgVGFyZ2V0Q29uZmlnLCBUYXJnZXRJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGNvbXBsZXRlZFRhcmdldHM6IFtdLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICBtdXRlZDogZmFsc2UsXG59O1xuXG5mdW5jdGlvbiBnZXRFbDxUIGV4dGVuZHMgSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUIHtcbiAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyByZXF1aXJlZCBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgcmV0dXJuIGVsIGFzIFQ7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIENoYWtyYVBldGNoIGZvbnRzIHRvIHNldHRsZVxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW2RvY3VtZW50LmZvbnRzLnJlYWR5LCBuZXcgUHJvbWlzZSgocikgPT4gc2V0VGltZW91dChyLCA0MDApKV0pO1xuICB9XG5cbiAgY29uc3QgY2FudmFzID0gZ2V0RWw8SFRNTENhbnZhc0VsZW1lbnQ+KCdnYW1lLWNhbnZhcycpO1xuICBjb25zdCB0aXRsZU92ZXJsYXkgPSBnZXRFbDxIVE1MRGl2RWxlbWVudD4oJ3RpdGxlLW92ZXJsYXknKTtcbiAgY29uc3Qgc3RhcnRCdG4gPSBnZXRFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFydCcpO1xuICBjb25zdCBodWRSb290ID0gZ2V0RWw8SFRNTERpdkVsZW1lbnQ+KCdodWQtcm9vdCcpO1xuXG4gIC8vIFRvcCBIVUQgZWxlbWVudHNcbiAgY29uc3QgdGFyZ2V0QmFkZ2UgPSBnZXRFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi10YXJnZXQtc3dpdGNoJyk7XG4gIGNvbnN0IGNvdlZhbCA9IGdldEVsPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1jb3YtdmFsJyk7XG4gIGNvbnN0IGNvdkZpbGwgPSBnZXRFbDxIVE1MRGl2RWxlbWVudD4oJ2h1ZC1jb3YtZmlsbCcpO1xuICBjb25zdCBjbGFyVmFsID0gZ2V0RWw8SFRNTFNwYW5FbGVtZW50PignaHVkLWNsYXItdmFsJyk7XG4gIGNvbnN0IGNsYXJGaWxsID0gZ2V0RWw8SFRNTERpdkVsZW1lbnQ+KCdodWQtY2xhci1maWxsJyk7XG4gIGNvbnN0IHN0aXRjaFZhbCA9IGdldEVsPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1zdGl0Y2gtdmFsJyk7XG4gIGNvbnN0IHNjb3JlVmFsID0gZ2V0RWw8SFRNTFNwYW5FbGVtZW50PignaHVkLXNjb3JlLXZhbCcpO1xuICBjb25zdCBtdXRlQnRuID0gZ2V0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbXV0ZScpO1xuICBjb25zdCBnbG9zc2FyeUJ0biA9IGdldEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWdsb3NzYXJ5Jyk7XG5cbiAgLy8gVHV0b3JpYWwgYmFubmVyXG4gIGNvbnN0IHR1dG9yaWFsQmFubmVyID0gZ2V0RWw8SFRNTERpdkVsZW1lbnQ+KCd0dXRvcmlhbC1iYW5uZXInKTtcbiAgY29uc3QgdHV0b3JpYWxUZXh0ID0gZ2V0RWw8SFRNTFNwYW5FbGVtZW50PigndHV0b3JpYWwtdGV4dCcpO1xuXG4gIC8vIEJvdHRvbSBDb250cm9sIERvY2tcbiAgY29uc3Qgc3BpblRvZ2dsZUJ0biA9IGdldEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXNwaW4tdG9nZ2xlJyk7XG4gIGNvbnN0IHNwaW5MZWZ0QnRuID0gZ2V0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3Bpbi1sZWZ0Jyk7XG4gIGNvbnN0IHNwaW5SaWdodEJ0biA9IGdldEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXNwaW4tcmlnaHQnKTtcbiAgY29uc3QgZnJlcVNsaWRlciA9IGdldEVsPEhUTUxJbnB1dEVsZW1lbnQ+KCdmcmVxLXNsaWRlcicpO1xuICBjb25zdCBmcmVxUmVhZG91dCA9IGdldEVsPEhUTUxTcGFuRWxlbWVudD4oJ2ZyZXEtcmVhZG91dCcpO1xuICBjb25zdCBmcmVxUHJlc2V0c1JvdyA9IGdldEVsPEhUTUxEaXZFbGVtZW50PignZnJlcS1wcmVzZXRzJyk7XG4gIGNvbnN0IGNsZWFyTGlua3NCdG4gPSBnZXRFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1jbGVhci1saW5rcycpO1xuICBjb25zdCB1dlRvZ2dsZUJ0biA9IGdldEVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXV2LXRvZ2dsZScpO1xuXG4gIC8vIE9ic2VydmF0b3J5IHRvb2x0aXAgcGlsbFxuICBjb25zdCBvYnNJbmZvUGlsbCA9IGdldEVsPEhUTUxEaXZFbGVtZW50Pignb2JzLWluZm8tcGlsbCcpO1xuXG4gIC8vIENvbmNlcHQgRWR1Y2F0aW9uYWwgUG9wLVVwIE1vZGFsXG4gIGNvbnN0IGNvbmNlcHRNb2RhbCA9IGdldEVsPEhUTUxEaXZFbGVtZW50PignY29uY2VwdC1tb2RhbCcpO1xuICBjb25zdCBjb25jZXB0QmFkZ2UgPSBnZXRFbDxIVE1MRGl2RWxlbWVudD4oJ2NvbmNlcHQtYmFkZ2UnKTtcbiAgY29uc3QgY29uY2VwdFRpdGxlID0gZ2V0RWw8SFRNTEhlYWRpbmdFbGVtZW50PignY29uY2VwdC10aXRsZScpO1xuICBjb25zdCBjb25jZXB0U3VtbWFyeSA9IGdldEVsPEhUTUxQYXJhZ3JhcGhFbGVtZW50PignY29uY2VwdC1zdW1tYXJ5Jyk7XG4gIGNvbnN0IGNvbmNlcHRBbmFsb2d5ID0gZ2V0RWw8SFRNTFBhcmFncmFwaEVsZW1lbnQ+KCdjb25jZXB0LWFuYWxvZ3knKTtcbiAgY29uc3QgY29uY2VwdEhpbnQgPSBnZXRFbDxIVE1MRGl2RWxlbWVudD4oJ2NvbmNlcHQtaGludCcpO1xuICBjb25zdCBjb25jZXB0Q2xvc2VCdG4gPSBnZXRFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1jb25jZXB0LWNsb3NlJyk7XG5cbiAgLy8gRm9jdXMgTG9jayBDZWxlYnJhdGlvbiBNb2RhbFxuICBjb25zdCBmb2N1c01vZGFsID0gZ2V0RWw8SFRNTERpdkVsZW1lbnQ+KCdmb2N1cy1tb2RhbCcpO1xuICBjb25zdCBmb2N1c1RpdGxlID0gZ2V0RWw8SFRNTEhlYWRpbmdFbGVtZW50PignZm9jdXMtdGl0bGUnKTtcbiAgY29uc3QgZm9jdXNTdWJ0aXRsZSA9IGdldEVsPEhUTUxQYXJhZ3JhcGhFbGVtZW50PignZm9jdXMtc3VidGl0bGUnKTtcbiAgY29uc3QgZm9jdXNTY29yZUxpbmUgPSBnZXRFbDxIVE1MRGl2RWxlbWVudD4oJ2ZvY3VzLXNjb3JlLWxpbmUnKTtcbiAgY29uc3QgZm9jdXNGYWN0c0xpc3QgPSBnZXRFbDxIVE1MRGl2RWxlbWVudD4oJ2ZvY3VzLWZhY3RzLWxpc3QnKTtcbiAgY29uc3QgZm9jdXNOZXh0QnRuID0gZ2V0RWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tZm9jdXMtbmV4dCcpO1xuICBjb25zdCBmb2N1c1N0YXlCdG4gPSBnZXRFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1mb2N1cy1zdGF5Jyk7XG5cbiAgLy8gR2xvc3NhcnkgTW9kYWxcbiAgY29uc3QgZ2xvc3NhcnlNb2RhbCA9IGdldEVsPEhUTUxEaXZFbGVtZW50PignZ2xvc3NhcnktbW9kYWwnKTtcbiAgY29uc3QgZ2xvc3NhcnlMaXN0ID0gZ2V0RWw8SFRNTERpdkVsZW1lbnQ+KCdnbG9zc2FyeS1saXN0Jyk7XG4gIGNvbnN0IGdsb3NzYXJ5Q2xvc2VCdG4gPSBnZXRFbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1nbG9zc2FyeS1jbG9zZScpO1xuXG4gIC8vIEF1ZGlvIHNldHVwIHZpYSBAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvXG4gIGNvbnN0IGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgbXV0ZVN0b3JhZ2VLZXk6ICdlaHRfYXJyYXlfbXV0ZWQnLFxuICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gIH0pO1xuXG4gIGxldCBhdWRpb1VubG9ja2VkID0gZmFsc2U7XG4gIGxldCBhdWRpb0xvYWRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0IGVuc3VyZUF1ZGlvID0gKCk6IHZvaWQgPT4ge1xuICAgIGlmICghYXVkaW9VbmxvY2tlZCkge1xuICAgICAgYXVkaW9VbmxvY2tlZCA9IHRydWU7XG4gICAgICBhdWRpby51bmxvY2soKTtcbiAgICB9XG4gICAgaWYgKGF1ZGlvTG9hZGVkICYmICFhdWRpby5pc011dGVkKCkpIHtcbiAgICAgIGF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH07XG5cbiAgdm9pZCBhdWRpb1xuICAgIC5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9hbWJpZW50X29ic2VydmF0b3J5Lm1wMycsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgIGxpbms6ICdhc3NldHMvYXVkaW8vc2Z4X2xpbmsud2F2JyxcbiAgICAgIHN0aXRjaDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RpdGNoLndhdicsXG4gICAgICBmaWx0ZXI6ICdhc3NldHMvYXVkaW8vc2Z4X2ZpbHRlci53YXYnLFxuICAgICAgbm9pc2U6ICdhc3NldHMvYXVkaW8vc2Z4X25vaXNlLndhdicsXG4gICAgICBmb2N1czogJ2Fzc2V0cy9hdWRpby9zZnhfZm9jdXMud2F2JyxcbiAgICB9KVxuICAgIC50aGVuKCgpID0+IHtcbiAgICAgIGF1ZGlvTG9hZGVkID0gdHJ1ZTtcbiAgICAgIGlmIChhdWRpb1VubG9ja2VkICYmICFhdWRpby5pc011dGVkKCkpIHtcbiAgICAgICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfVxuICAgIH0pO1xuXG4gIC8vIENvbmNlcHQgcXVldWUgc28gbW9kYWxzIG5ldmVyIGNvbGxpZGVcbiAgY29uc3QgY29uY2VwdFF1ZXVlOiBDb25jZXB0SWRbXSA9IFtdO1xuICBsZXQgYWN0aXZlQ29uY2VwdDogQ29uY2VwdElkIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3Qgc2V0TW9kYWxPcGVuU3RhdGUgPSAob3BlbjogYm9vbGVhbik6IHZvaWQgPT4ge1xuICAgIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGh1ZFJvb3QuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgb3Blbik7XG4gICAgfVxuICAgIHNpbS5wYXVzZWQgPSBvcGVuO1xuICB9O1xuXG4gIGNvbnN0IHNob3dOZXh0Q29uY2VwdCA9ICgpOiB2b2lkID0+IHtcbiAgICBpZiAoYWN0aXZlQ29uY2VwdCB8fCBjb25jZXB0UXVldWUubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgaWYgKCFmb2N1c01vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHJldHVybjtcbiAgICBjb25zdCBuZXh0SWQgPSBjb25jZXB0UXVldWUuc2hpZnQoKSE7XG4gICAgY29uc3QgY2FyZCA9IENPTkNFUFRfQ0FSRFNbbmV4dElkXTtcbiAgICBpZiAoIWNhcmQpIHJldHVybjtcbiAgICBhY3RpdmVDb25jZXB0ID0gbmV4dElkO1xuICAgIGNvbmNlcHRCYWRnZS50ZXh0Q29udGVudCA9IGNhcmQuYmFkZ2U7XG4gICAgY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gY2FyZC50aXRsZTtcbiAgICBjb25jZXB0U3VtbWFyeS50ZXh0Q29udGVudCA9IGNhcmQuc3VtbWFyeTtcbiAgICBjb25jZXB0QW5hbG9neS50ZXh0Q29udGVudCA9IGBBbmFsb2d5OiAke2NhcmQuYW5hbG9neX1gO1xuICAgIGNvbmNlcHRIaW50LnRleHRDb250ZW50ID0gYE5leHQgU3RlcDogJHtjYXJkLmFjdGlvbkhpbnR9YDtcbiAgICBjb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgc2V0TW9kYWxPcGVuU3RhdGUodHJ1ZSk7XG4gIH07XG5cbiAgY29uc3QgY2xvc2VDb25jZXB0TW9kYWwgPSAoKTogdm9pZCA9PiB7XG4gICAgYWN0aXZlQ29uY2VwdCA9IG51bGw7XG4gICAgY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGlmIChjb25jZXB0UXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgc2hvd05leHRDb25jZXB0KCk7XG4gICAgfSBlbHNlIGlmIChmb2N1c01vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgJiYgZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICBzZXRNb2RhbE9wZW5TdGF0ZShmYWxzZSk7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IG9wZW5Gb2N1c01vZGFsID0gKGNmZzogVGFyZ2V0Q29uZmlnLCBhd2FyZDogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuXG4gICAgZm9jdXNUaXRsZS50ZXh0Q29udGVudCA9IGAke2NmZy5uYW1lfSBcdTIwMTQgRk9DVVMgTE9DS0VEIWA7XG4gICAgZm9jdXNTdWJ0aXRsZS50ZXh0Q29udGVudCA9IGAke2NmZy5zdWJ0aXRsZX0gXHUyMDIyICR7Y2ZnLmRpc3RhbmNlTGFiZWx9IFx1MjAyMiAke2NmZy5tYXNzTGFiZWx9YDtcbiAgICBmb2N1c1Njb3JlTGluZS50ZXh0Q29udGVudCA9IGArJHthd2FyZH0gRGlyZWN0b3IgUG9pbnRzICB8ICBUb3RhbCBTY29yZTogJHtzaW0uc2NvcmV9YDtcblxuICAgIGZvY3VzRmFjdHNMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZmFjdCBvZiBjZmcuZmFjdHMpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gJ2ZhY3QtY2FyZCc7XG4gICAgICBpdGVtLmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPVwiZmFjdC1sYWJlbFwiPiR7ZmFjdC5sYWJlbH08L2Rpdj48ZGl2IGNsYXNzPVwiZmFjdC10ZXh0XCI+JHtmYWN0LnRleHR9PC9kaXY+YDtcbiAgICAgIGZvY3VzRmFjdHNMaXN0LmFwcGVuZENoaWxkKGl0ZW0pO1xuICAgIH1cblxuICAgIGlmIChjZmcuaWQgPT09ICdtODcnKSB7XG4gICAgICBmb2N1c05leHRCdG4udGV4dENvbnRlbnQgPSAnTkVYVCBUQVJHRVQ6IFNBR0lUVEFSSVVTIEEqJztcbiAgICAgIGZvY3VzTmV4dEJ0bi5kYXRhc2V0Lm5leHQgPSAnc2dyYSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGZvY3VzTmV4dEJ0bi50ZXh0Q29udGVudCA9ICdSRVBMQVkgTTg3KiBNSVNTSU9OJztcbiAgICAgIGZvY3VzTmV4dEJ0bi5kYXRhc2V0Lm5leHQgPSAnbTg3JztcbiAgICB9XG4gICAgZm9jdXNNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBzZXRNb2RhbE9wZW5TdGF0ZSh0cnVlKTtcbiAgfTtcblxuICAvLyBJbml0aWFsaXplIFNpbXVsYXRpb24gJiBSZW5kZXJlclxuICBjb25zdCBzaW0gPSBuZXcgRXZlbnRIb3Jpem9uU2ltKHtcbiAgICBvbkNvbmNlcHRUcmlnZ2VyOiAoaWQpID0+IHtcbiAgICAgIGNvbmNlcHRRdWV1ZS5wdXNoKGlkKTtcbiAgICAgIHNob3dOZXh0Q29uY2VwdCgpO1xuICAgIH0sXG4gICAgb25Gb2N1c0xvY2tlZDogKGNmZywgYXdhcmQpID0+IHtcbiAgICAgIHZvaWQgcGVyc2lzdFByb2dyZXNzKCk7XG4gICAgICBvcGVuRm9jdXNNb2RhbChjZmcsIGF3YXJkKTtcbiAgICB9LFxuICAgIG9uU2Z4OiAobmFtZSkgPT4ge1xuICAgICAgaWYgKGF1ZGlvVW5sb2NrZWQgJiYgYXVkaW9Mb2FkZWQpIHtcbiAgICAgICAgYXVkaW8ucGxheVNmeChuYW1lKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uU3RhdGVDaGFuZ2U6ICgpID0+IHtcbiAgICAgIHN5bmNIdWQoKTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCByZW5kZXJlciA9IG5ldyBPYnNlcnZhdG9yeVJlbmRlcmVyKGNhbnZhcyk7XG5cbiAgLy8gSHlkcmF0ZSBwZXJzaXN0ZW50IHNhdmUgZGF0YSBzYWZlbHlcbiAgbGV0IGhpZ2hTY29yZSA9IDA7XG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPignZWh0X3NhdmVfdjEnLCBERUZBVUxUX1NBVkUpO1xuICBpZiAoc2F2ZWQgJiYgdHlwZW9mIHNhdmVkID09PSAnb2JqZWN0Jykge1xuICAgIGhpZ2hTY29yZSA9IE51bWJlci5pc0Zpbml0ZShzYXZlZC5oaWdoU2NvcmUpID8gc2F2ZWQuaGlnaFNjb3JlIDogMDtcbiAgICBpZiAoQXJyYXkuaXNBcnJheShzYXZlZC5jb21wbGV0ZWRUYXJnZXRzKSkge1xuICAgICAgZm9yIChjb25zdCB0IG9mIHNhdmVkLmNvbXBsZXRlZFRhcmdldHMpIHtcbiAgICAgICAgaWYgKHQgPT09ICdtODcnIHx8IHQgPT09ICdzZ3JhJykgc2ltLmNvbXBsZXRlZFRhcmdldHMuYWRkKHQpO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoc2F2ZWQubXV0ZWQpIHtcbiAgICAgIGF1ZGlvLnNldE11dGVkKHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGJ1aWxkU2F2ZVBheWxvYWQgPSAoKTogU2F2ZURhdGEgPT4gKHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogTWF0aC5tYXgoaGlnaFNjb3JlLCBzaW0uc2NvcmUpLFxuICAgIGNvbXBsZXRlZFRhcmdldHM6IEFycmF5LmZyb20oc2ltLmNvbXBsZXRlZFRhcmdldHMpLFxuICAgIHNlZW5Db25jZXB0czogQXJyYXkuZnJvbShzaW0uc2VlbkNvbmNlcHRzKSxcbiAgICBtdXRlZDogYXVkaW8uaXNNdXRlZCgpLFxuICB9KTtcblxuICBjb25zdCBwZXJzaXN0UHJvZ3Jlc3MgPSBhc3luYyAoKTogUHJvbWlzZTx2b2lkPiA9PiB7XG4gICAgaGlnaFNjb3JlID0gTWF0aC5tYXgoaGlnaFNjb3JlLCBzaW0uc2NvcmUpO1xuICAgIGF3YWl0IHNhdmVTdGF0ZSgnZWh0X3NhdmVfdjEnLCBidWlsZFNhdmVQYXlsb2FkKCkpO1xuICB9O1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gYnVpbGRTYXZlUGF5bG9hZCgpLCB7IGludGVydmFsTXM6IDEyMDAwLCBrZXk6ICdlaHRfc2F2ZV92MScgfSk7XG5cbiAgLy8gQnVpbGQgZnJlcXVlbmN5IHByZXNldCBidXR0b25zXG4gIGZvciAoY29uc3QgcHJlc2V0IG9mIEZSRVFVRU5DWV9QUkVTRVRTKSB7XG4gICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgYnRuLmNsYXNzTmFtZSA9ICdmcmVxLXByZXNldC1idG4nO1xuICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgYnRuLnRleHRDb250ZW50ID0gcHJlc2V0LmxhYmVsO1xuICAgIGJ0bi5kYXRhc2V0LmZyZXEgPSBTdHJpbmcocHJlc2V0LnZhbHVlKTtcbiAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBlbnN1cmVBdWRpbygpO1xuICAgICAgc2ltLnNldFR1bmVkRnJlcShwcmVzZXQudmFsdWUpO1xuICAgICAgZnJlcVNsaWRlci52YWx1ZSA9IFN0cmluZyhwcmVzZXQudmFsdWUpO1xuICAgICAgc3luY0h1ZCgpO1xuICAgIH0pO1xuICAgIGZyZXFQcmVzZXRzUm93LmFwcGVuZENoaWxkKGJ0bik7XG4gIH1cblxuICAvLyBQb3B1bGF0ZSBHbG9zc2FyeSBtb2RhbFxuICBjb25zdCBwb3B1bGF0ZUdsb3NzYXJ5ID0gKCk6IHZvaWQgPT4ge1xuICAgIGdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGNhcmQgb2YgT2JqZWN0LnZhbHVlcyhDT05DRVBUX0NBUkRTKSkge1xuICAgICAgY29uc3QgZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGVsLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcbiAgICAgIGVsLmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbS10aXRsZVwiPiR7Y2FyZC50aXRsZX08L2Rpdj48ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbS1ib2R5XCI+JHtjYXJkLnN1bW1hcnl9PC9kaXY+PGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0tYW5hbG9neVwiPiR7Y2FyZC5hbmFsb2d5fTwvZGl2PmA7XG4gICAgICBnbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoZWwpO1xuICAgIH1cbiAgfTtcbiAgcG9wdWxhdGVHbG9zc2FyeSgpO1xuXG4gIC8vIEhVRCBTeW5jXG4gIGNvbnN0IGlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcblxuICBjb25zdCBzeW5jSHVkID0gKCk6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGNmZyA9IHNpbS5nZXRUYXJnZXQoKTtcbiAgICB0YXJnZXRCYWRnZS50ZXh0Q29udGVudCA9XG4gICAgICBzaW0udGFyZ2V0SWQgPT09ICdtODcnXG4gICAgICAgID8gJ1RBUkdFVCAxOiBNODcqICBcdTI1QkUnXG4gICAgICAgIDogJ1RBUkdFVCAyOiBTQUdJVFRBUklVUyBBKiAgXHUyNUJFJztcblxuICAgIGNvdlZhbC50ZXh0Q29udGVudCA9IGAke3NpbS51dkNvdmVyYWdlfSUgLyAke2NmZy50YXJnZXRDb3ZlcmFnZX0lYDtcbiAgICBjb3ZGaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCAoc2ltLnV2Q292ZXJhZ2UgLyBjZmcudGFyZ2V0Q292ZXJhZ2UpICogMTAwKX0lYDtcbiAgICBjb3ZGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ3JlYWR5Jywgc2ltLnV2Q292ZXJhZ2UgPj0gY2ZnLnRhcmdldENvdmVyYWdlKTtcblxuICAgIGNsYXJWYWwudGV4dENvbnRlbnQgPSBgJHtzaW0uc2lnbmFsQ2xhcml0eX0lIC8gJHtjZmcudGFyZ2V0Q2xhcml0eX0lYDtcbiAgICBjbGFyRmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWluKDEwMCwgKHNpbS5zaWduYWxDbGFyaXR5IC8gY2ZnLnRhcmdldENsYXJpdHkpICogMTAwKX0lYDtcbiAgICBjbGFyRmlsbC5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeScsIHNpbS5zaWduYWxDbGFyaXR5ID49IGNmZy50YXJnZXRDbGFyaXR5KTtcblxuICAgIHN0aXRjaFZhbC50ZXh0Q29udGVudCA9IGAke3NpbS5zdGl0Y2hlZENvdW50fSAvICR7Y2ZnLnJlcXVpcmVkU3RpdGNoZXN9YDtcbiAgICBzdGl0Y2hWYWwuY2xhc3NMaXN0LnRvZ2dsZSgncmVhZHknLCBzaW0uc3RpdGNoZWRDb3VudCA+PSBjZmcucmVxdWlyZWRTdGl0Y2hlcyk7XG5cbiAgICBzY29yZVZhbC50ZXh0Q29udGVudCA9IFN0cmluZyhzaW0uc2NvcmUpO1xuICAgIG11dGVCdG4udGV4dENvbnRlbnQgPSBhdWRpby5pc011dGVkKCkgPyAnQVVESU86IE9GRicgOiAnQVVESU86IE9OJztcblxuICAgIHNwaW5Ub2dnbGVCdG4udGV4dENvbnRlbnQgPVxuICAgICAgc2ltLnNwaW5TcGVlZCA9PT0gMCA/ICdTUElOOiBQQVVTRUQnIDogc2ltLnNwaW5TcGVlZCA9PT0gMSA/ICdTUElOOiAxXHUwMEQ3JyA6ICdTUElOOiAyXHUwMEQ3JztcblxuICAgIGZyZXFTbGlkZXIudmFsdWUgPSBTdHJpbmcoc2ltLnR1bmVkRnJlcSk7XG4gICAgY29uc3QgZnJlcURpZmYgPSBNYXRoLmFicyhzaW0udHVuZWRGcmVxIC0gc2ltLm9wdGltYWxGcmVxKTtcbiAgICBjb25zdCBsb2NrVGFnID0gZnJlcURpZmYgPD0gMTIgPyAnTE9DS0VEJyA6IHNpbS50dW5lZEZyZXEgPCBzaW0ub3B0aW1hbEZyZXEgPyAnVFVORSBVUCBcdTI1QjInIDogJ1RVTkUgRE9XTiBcdTI1QkMnO1xuICAgIGZyZXFSZWFkb3V0LnRleHRDb250ZW50ID0gYCR7c2ltLnR1bmVkRnJlcX0gR0h6ICgke2xvY2tUYWd9KWA7XG4gICAgZnJlcVJlYWRvdXQuY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgZnJlcURpZmYgPD0gMTIpO1xuXG4gICAgdXZUb2dnbGVCdG4udGV4dENvbnRlbnQgPSBzaW0uc2hvd1V2T3ZlcmxheSA/ICdVViBMRU5TOiBPTicgOiAnVVYgTEVOUzogT0ZGJztcblxuICAgIC8vIEludGVyYWN0aXZlIFR1dG9yaWFsIEd1aWRlIEJhbm5lclxuICAgIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycgJiYgIXNpbS5mb2N1c0xvY2tlZCkge1xuICAgICAgdHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBjb25zdCBhY3Rpb25WZXJiID0gaXNDb2Fyc2VQb2ludGVyID8gJ1RhcCcgOiAnQ2xpY2sgb3IgZHJhZyc7XG4gICAgICBpZiAoc2ltLmxpbmtzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICB0dXRvcmlhbFRleHQudGV4dENvbnRlbnQgPSBgU1RFUCAxOiAke2FjdGlvblZlcmJ9IGJldHdlZW4gdHdvIGdsb3dpbmcgZGlzaGVzIChlLmcuIEFMTUEgJiBMTVQpIHRvIGxpbmsgeW91ciBmaXJzdCBWTEJJIGJhc2VsaW5lLmA7XG4gICAgICB9IGVsc2UgaWYgKHNpbS51dkNvdmVyYWdlIDwgMjgpIHtcbiAgICAgICAgdHV0b3JpYWxUZXh0LnRleHRDb250ZW50ID0gYFNURVAgMjogTGluayBtb3JlIGRpc2hlcyAmIGxldCBFYXJ0aCBzcGluIChvciBwcmVzcyBcdTI1QzAgLyBcdTI1QjYpIHRvIHN3ZWVwIHlvdXIgdmlydHVhbCBsZW5zIGFuZCByYWlzZSBVViBDb3ZlcmFnZS5gO1xuICAgICAgfSBlbHNlIGlmIChzaW0uc2lnbmFsQ2xhcml0eSA8IGNmZy50YXJnZXRDbGFyaXR5KSB7XG4gICAgICAgIHR1dG9yaWFsVGV4dC50ZXh0Q29udGVudCA9IGBTVEVQIDM6IEF0bW9zcGhlcmljIHBoYXNlIG5vaXNlISBTbGlkZSB0aGUgU3BlY3RyYWwgRmlsdGVyIGludG8gdGhlIGdyZWVuIENsZWFuIFdpbmRvdyB0byBzaGFycGVuIFNpZ25hbCBDbGFyaXR5LmA7XG4gICAgICB9IGVsc2UgaWYgKHNpbS5zdGl0Y2hlZENvdW50IDwgY2ZnLnJlcXVpcmVkU3RpdGNoZXMpIHtcbiAgICAgICAgdHV0b3JpYWxUZXh0LnRleHRDb250ZW50ID0gYFNURVAgNDogU3RpdGNoIGEgYmFzZWxpbmUhIENsb3NlIGEgMy1kaXNoIHRyaWFuZ2xlIChlLmcuIEFMTUFcdTIwMTNMTVRcdTIwMTNTTVQpIG9yIGxpbmsgbmVpZ2hib3JzIChBTE1BK0FQRVgpIHRvIGJyaWRnZSBnYXBzLmA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0dXRvcmlhbFRleHQudGV4dENvbnRlbnQgPSBgRklOQUwgTE9DSzogS2VlcCBVViBDb3ZlcmFnZSBcdTIyNjUgJHtjZmcudGFyZ2V0Q292ZXJhZ2V9JSBhbmQgU2lnbmFsIENsYXJpdHkgXHUyMjY1ICR7Y2ZnLnRhcmdldENsYXJpdHl9JSB0byBzbmFwICR7Y2ZnLm5hbWV9IGludG8gZm9jdXMhYDtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gT2JzZXJ2YXRvcnkgaW5mbyBwaWxsIHdoZW4gaG92ZXJpbmcgb3Igc2VsZWN0aW5nIGEgZGlzaFxuICAgIGNvbnN0IGFjdGl2ZU9ic0lkID0gc2ltLnNlbGVjdGVkT2JzSWQgPz8gc2ltLmhvdmVyZWRPYnNJZDtcbiAgICBpZiAoYWN0aXZlT2JzSWQgJiYgc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBvYnMgPSBPQlNFUlZBVE9SSUVTLmZpbmQoKG8pID0+IG8uaWQgPT09IGFjdGl2ZU9ic0lkKTtcbiAgICAgIGlmIChvYnMpIHtcbiAgICAgICAgb2JzSW5mb1BpbGwudGV4dENvbnRlbnQgPSBgJHtvYnMuY29kZX0gXHUyMDE0ICR7b2JzLm5hbWV9ICgke29icy5sb2NhdGlvbn0sICR7b2JzLmVsZXZhdGlvbk0udG9Mb2NhbGVTdHJpbmcoKX1tKTogJHtvYnMuZGVzY3JpcHRpb259YDtcbiAgICAgICAgb2JzSW5mb1BpbGwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIG9ic0luZm9QaWxsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfTtcblxuICAvLyBTdGFydCBHYW1lIGhhbmRsZXJcbiAgY29uc3Qgc3RhcnRHYW1lID0gKCk6IHZvaWQgPT4ge1xuICAgIGVuc3VyZUF1ZGlvKCk7XG4gICAgdGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGh1ZFJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgc2ltLnN0YXJ0R2FtZSgpO1xuICAgIHN5bmNIdWQoKTtcbiAgfTtcblxuICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHN0YXJ0R2FtZSk7XG4gIHRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgaWYgKGUudGFyZ2V0ID09PSB0aXRsZU92ZXJsYXkpIHN0YXJ0R2FtZSgpO1xuICB9KTtcblxuICAvLyBUb3AgSFVEIENvbnRyb2xzXG4gIHRhcmdldEJhZGdlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGVuc3VyZUF1ZGlvKCk7XG4gICAgY29uc3QgbmV4dElkOiBUYXJnZXRJZCA9IHNpbS50YXJnZXRJZCA9PT0gJ204NycgPyAnc2dyYScgOiAnbTg3JztcbiAgICBzaW0uc2VsZWN0VGFyZ2V0KG5leHRJZCwgdHJ1ZSk7XG4gICAgc3luY0h1ZCgpO1xuICB9KTtcblxuICBtdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGVuc3VyZUF1ZGlvKCk7XG4gICAgYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghYXVkaW8uaXNNdXRlZCgpICYmIGF1ZGlvTG9hZGVkKSB7XG4gICAgICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiAzMDAgfSk7XG4gICAgfVxuICAgIHZvaWQgcGVyc2lzdFByb2dyZXNzKCk7XG4gICAgc3luY0h1ZCgpO1xuICB9KTtcblxuICBnbG9zc2FyeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBlbnN1cmVBdWRpbygpO1xuICAgIGdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgc2V0TW9kYWxPcGVuU3RhdGUodHJ1ZSk7XG4gIH0pO1xuXG4gIGdsb3NzYXJ5Q2xvc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBpZiAoIWFjdGl2ZUNvbmNlcHQgJiYgZm9jdXNNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICBzZXRNb2RhbE9wZW5TdGF0ZShmYWxzZSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBCb3R0b20gQ29udHJvbCBEb2NrIGxpc3RlbmVyc1xuICBzcGluVG9nZ2xlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGVuc3VyZUF1ZGlvKCk7XG4gICAgY29uc3QgbmV4dCA9IHNpbS5zcGluU3BlZWQgPT09IDAgPyAxIDogc2ltLnNwaW5TcGVlZCA9PT0gMSA/IDIgOiAwO1xuICAgIHNpbS5zZXRTcGluU3BlZWQobmV4dCk7XG4gIH0pO1xuXG4gIHNwaW5MZWZ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGVuc3VyZUF1ZGlvKCk7XG4gICAgc2ltLm51ZGdlRWFydGgoLTAuMzIpO1xuICB9KTtcblxuICBzcGluUmlnaHRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgZW5zdXJlQXVkaW8oKTtcbiAgICBzaW0ubnVkZ2VFYXJ0aCgwLjMyKTtcbiAgfSk7XG5cbiAgZnJlcVNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICBlbnN1cmVBdWRpbygpO1xuICAgIHNpbS5zZXRUdW5lZEZyZXEoTnVtYmVyKGZyZXFTbGlkZXIudmFsdWUpKTtcbiAgfSk7XG5cbiAgY2xlYXJMaW5rc0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBlbnN1cmVBdWRpbygpO1xuICAgIHNpbS5jbGVhckxpbmtzKCk7XG4gIH0pO1xuXG4gIHV2VG9nZ2xlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGVuc3VyZUF1ZGlvKCk7XG4gICAgc2ltLnNob3dVdk92ZXJsYXkgPSAhc2ltLnNob3dVdk92ZXJsYXk7XG4gICAgc3luY0h1ZCgpO1xuICB9KTtcblxuICAvLyBNb2RhbCBjbG9zZSBidXR0b25zXG4gIGNvbmNlcHRDbG9zZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBlbnN1cmVBdWRpbygpO1xuICAgIGNsb3NlQ29uY2VwdE1vZGFsKCk7XG4gIH0pO1xuXG4gIGZvY3VzTmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBlbnN1cmVBdWRpbygpO1xuICAgIGZvY3VzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgY29uc3QgbmV4dFRhcmdldCA9IChmb2N1c05leHRCdG4uZGF0YXNldC5uZXh0IGFzIFRhcmdldElkKSB8fCAnc2dyYSc7XG4gICAgc2V0TW9kYWxPcGVuU3RhdGUoZmFsc2UpO1xuICAgIHNpbS5zZWxlY3RUYXJnZXQobmV4dFRhcmdldCwgdHJ1ZSk7XG4gICAgc3luY0h1ZCgpO1xuICB9KTtcblxuICBmb2N1c1N0YXlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgZW5zdXJlQXVkaW8oKTtcbiAgICBmb2N1c01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHNldE1vZGFsT3BlblN0YXRlKGZhbHNlKTtcbiAgfSk7XG5cbiAgLy8gQ2FudmFzIFBvaW50ZXIgLyBUb3VjaCBDb250cm9scyAoVGFwLXRvLWxpbmssIERyYWctdG8tbGluaywgRHJhZyBnbG9iZSB0byByb3RhdGUhKVxuICBsZXQgZHJhZ2dpbmdHbG9iZSA9IGZhbHNlO1xuICBsZXQgbGFzdERyYWdYID0gMDtcblxuICBjb25zdCBnZXRDYW52YXNQb2ludCA9IChlOiBQb2ludGVyRXZlbnQpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gPT4ge1xuICAgIGNvbnN0IHJlY3QgPSBjYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgcmV0dXJuIHsgeDogZS5jbGllbnRYIC0gcmVjdC5sZWZ0LCB5OiBlLmNsaWVudFkgLSByZWN0LnRvcCB9O1xuICB9O1xuXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgZW5zdXJlQXVkaW8oKTtcbiAgICBpZiAoc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHNpbS5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBwdCA9IGdldENhbnZhc1BvaW50KGUpO1xuICAgIGNvbnN0IGhpdCA9IHJlbmRlcmVyLmhpdFRlc3RPYnNlcnZhdG9yeShwdC54LCBwdC55KTtcblxuICAgIGlmIChoaXQpIHtcbiAgICAgIGlmIChzaW0uc2VsZWN0ZWRPYnNJZCAmJiBzaW0uc2VsZWN0ZWRPYnNJZCAhPT0gaGl0Lm9icy5pZCkge1xuICAgICAgICBzaW0udG9nZ2xlQmFzZWxpbmUoc2ltLnNlbGVjdGVkT2JzSWQsIGhpdC5vYnMuaWQpO1xuICAgICAgICBzaW0uc2VsZWN0ZWRPYnNJZCA9IG51bGw7XG4gICAgICAgIHJlbmRlcmVyLmRyYWdGcm9tT2JzSWQgPSBudWxsO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2ltLnNlbGVjdGVkT2JzSWQgPSBoaXQub2JzLmlkO1xuICAgICAgICByZW5kZXJlci5kcmFnRnJvbU9ic0lkID0gaGl0Lm9icy5pZDtcbiAgICAgICAgcmVuZGVyZXIuZHJhZ1BvaW50ZXJYID0gcHQueDtcbiAgICAgICAgcmVuZGVyZXIuZHJhZ1BvaW50ZXJZID0gcHQueTtcbiAgICAgIH1cbiAgICAgIGNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICBzeW5jSHVkKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHJlbmRlcmVyLmlzSW5zaWRlR2xvYmUocHQueCwgcHQueSkpIHtcbiAgICAgIHNpbS5zZWxlY3RlZE9ic0lkID0gbnVsbDtcbiAgICAgIGRyYWdnaW5nR2xvYmUgPSB0cnVlO1xuICAgICAgbGFzdERyYWdYID0gcHQueDtcbiAgICAgIGNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICBzeW5jSHVkKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNpbS5zZWxlY3RlZE9ic0lkID0gbnVsbDtcbiAgICAgIHN5bmNIdWQoKTtcbiAgICB9XG4gIH0pO1xuXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgaWYgKHNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHB0ID0gZ2V0Q2FudmFzUG9pbnQoZSk7XG5cbiAgICBpZiAocmVuZGVyZXIuZHJhZ0Zyb21PYnNJZCkge1xuICAgICAgcmVuZGVyZXIuZHJhZ1BvaW50ZXJYID0gcHQueDtcbiAgICAgIHJlbmRlcmVyLmRyYWdQb2ludGVyWSA9IHB0Lnk7XG4gICAgICBjb25zdCBob3ZlckhpdCA9IHJlbmRlcmVyLmhpdFRlc3RPYnNlcnZhdG9yeShwdC54LCBwdC55KTtcbiAgICAgIHNpbS5ob3ZlcmVkT2JzSWQgPSBob3ZlckhpdCA/IGhvdmVySGl0Lm9icy5pZCA6IG51bGw7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGRyYWdnaW5nR2xvYmUpIHtcbiAgICAgIGNvbnN0IGR4ID0gcHQueCAtIGxhc3REcmFnWDtcbiAgICAgIGxhc3REcmFnWCA9IHB0Lng7XG4gICAgICBzaW0ubnVkZ2VFYXJ0aChkeCAqIDAuMDExKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBob3ZlckhpdCA9IHJlbmRlcmVyLmhpdFRlc3RPYnNlcnZhdG9yeShwdC54LCBwdC55KTtcbiAgICBjb25zdCBuZXh0SG92ZXIgPSBob3ZlckhpdCA/IGhvdmVySGl0Lm9icy5pZCA6IG51bGw7XG4gICAgaWYgKG5leHRIb3ZlciAhPT0gc2ltLmhvdmVyZWRPYnNJZCkge1xuICAgICAgc2ltLmhvdmVyZWRPYnNJZCA9IG5leHRIb3ZlcjtcbiAgICAgIGNhbnZhcy5zdHlsZS5jdXJzb3IgPSBuZXh0SG92ZXIgPyAncG9pbnRlcicgOiByZW5kZXJlci5pc0luc2lkZUdsb2JlKHB0LngsIHB0LnkpID8gJ2dyYWInIDogJ2RlZmF1bHQnO1xuICAgICAgc3luY0h1ZCgpO1xuICAgIH1cbiAgfSk7XG5cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIChlKSA9PiB7XG4gICAgY29uc3QgcHQgPSBnZXRDYW52YXNQb2ludChlKTtcbiAgICBpZiAocmVuZGVyZXIuZHJhZ0Zyb21PYnNJZCkge1xuICAgICAgY29uc3QgZHJvcEhpdCA9IHJlbmRlcmVyLmhpdFRlc3RPYnNlcnZhdG9yeShwdC54LCBwdC55KTtcbiAgICAgIGlmIChkcm9wSGl0ICYmIGRyb3BIaXQub2JzLmlkICE9PSByZW5kZXJlci5kcmFnRnJvbU9ic0lkKSB7XG4gICAgICAgIHNpbS50b2dnbGVCYXNlbGluZShyZW5kZXJlci5kcmFnRnJvbU9ic0lkLCBkcm9wSGl0Lm9icy5pZCk7XG4gICAgICAgIHNpbS5zZWxlY3RlZE9ic0lkID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIHJlbmRlcmVyLmRyYWdGcm9tT2JzSWQgPSBudWxsO1xuICAgIH1cbiAgICBkcmFnZ2luZ0dsb2JlID0gZmFsc2U7XG4gICAgc3luY0h1ZCgpO1xuICB9KTtcblxuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsICgpID0+IHtcbiAgICByZW5kZXJlci5kcmFnRnJvbU9ic0lkID0gbnVsbDtcbiAgICBkcmFnZ2luZ0dsb2JlID0gZmFsc2U7XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgaWYgKHNpbS5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzdGFydEdhbWUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgIGlmIChhY3RpdmVDb25jZXB0KSBjbG9zZUNvbmNlcHRNb2RhbCgpO1xuICAgICAgZWxzZSBpZiAoIWdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkgZ2xvc3NhcnlDbG9zZUJ0bi5jbGljaygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoc2ltLnBhdXNlZCkgcmV0dXJuO1xuICAgIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5rZXkgPT09ICdhJyB8fCBlLmtleSA9PT0gJ0EnKSB7XG4gICAgICBzaW0ubnVkZ2VFYXJ0aCgtMC4yMik7XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgc2ltLm51ZGdlRWFydGgoMC4yMik7XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAnZScgfHwgZS5rZXkgPT09ICdFJykge1xuICAgICAgc2ltLnNldFR1bmVkRnJlcShzaW0udHVuZWRGcmVxICsgNSk7XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdxJyB8fCBlLmtleSA9PT0gJ1EnKSB7XG4gICAgICBzaW0uc2V0VHVuZWRGcmVxKHNpbS50dW5lZEZyZXEgLSA1KTtcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnICcpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHNpbS5zZXRTcGluU3BlZWQoc2ltLnNwaW5TcGVlZCA9PT0gMCA/IDEgOiAwKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgbXV0ZUJ0bi5jbGljaygpO1xuICAgIH1cbiAgfSk7XG5cbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICByZW5kZXJlci5yZXNpemUoKTtcbiAgfSk7XG5cbiAgLy8gTWFpbiBBbmltYXRpb24gTG9vcFxuICBsZXQgbGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgbGV0IGh1ZFRpbWVyID0gMDtcblxuICBjb25zdCBmcmFtZSA9IChub3c6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKG5vdyAtIGxhc3RUaW1lKSAvIDEwMDApKTtcbiAgICBsYXN0VGltZSA9IG5vdztcblxuICAgIHNpbS5zdGVwKGR0KTtcbiAgICByZW5kZXJlci5yZW5kZXIoc2ltKTtcblxuICAgIGh1ZFRpbWVyICs9IGR0O1xuICAgIGlmIChodWRUaW1lciA+PSAwLjE1KSB7XG4gICAgICBodWRUaW1lciA9IDA7XG4gICAgICBpZiAoc2ltLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSBzeW5jSHVkKCk7XG4gICAgfVxuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGZyYW1lKTtcbiAgfTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBmLWluc3BlY3QgJiBwZi1wbGF5dGVzdFxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHNpbS5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzaW0uc2NvcmUsXG4gICAgICAgIGxpdmVzOiBzaW0ubGl2ZXMsXG4gICAgICAgIHRhcmdldElkOiBzaW0udGFyZ2V0SWQsXG4gICAgICAgIHV2Q292ZXJhZ2U6IHNpbS51dkNvdmVyYWdlLFxuICAgICAgICBzaWduYWxDbGFyaXR5OiBzaW0uc2lnbmFsQ2xhcml0eSxcbiAgICAgICAgcGhhc2VOb2lzZTogTWF0aC5yb3VuZChzaW0ucGhhc2VOb2lzZSksXG4gICAgICAgIGxpbmtDb3VudDogc2ltLmxpbmtzLmxlbmd0aCxcbiAgICAgICAgc3RpdGNoZWRDb3VudDogc2ltLnN0aXRjaGVkQ291bnQsXG4gICAgICAgIHR1bmVkRnJlcTogc2ltLnR1bmVkRnJlcSxcbiAgICAgICAgb3B0aW1hbEZyZXE6IE1hdGgucm91bmQoc2ltLm9wdGltYWxGcmVxKSxcbiAgICAgICAgZWFydGhBbmdsZURlZzogTWF0aC5yb3VuZCgoc2ltLmVhcnRoQW5nbGUgKiAxODApIC8gTWF0aC5QSSksXG4gICAgICAgIGZvY3VzTG9ja2VkOiBzaW0uZm9jdXNMb2NrZWQsXG4gICAgICAgIHR1dG9yaWFsU3RlcDogc2ltLnR1dG9yaWFsLnN0ZXAsXG4gICAgICAgIHBsYXllcjoge1xuICAgICAgICAgIHNlbGVjdGVkT2JzOiBzaW0uc2VsZWN0ZWRPYnNJZCxcbiAgICAgICAgICB0dW5lZEZyZXE6IHNpbS50dW5lZEZyZXEsXG4gICAgICAgICAgc3BpblNwZWVkOiBzaW0uc3BpblNwZWVkLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgcmVuZGVyZXIucmVuZGVyKHNpbSk7XG4gICAgICBzeW5jSHVkKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgc2VsZWN0VGFyZ2V0KGlkOiBUYXJnZXRJZCkge1xuICAgICAgc2ltLnNlbGVjdFRhcmdldChpZCwgZmFsc2UpO1xuICAgICAgc3luY0h1ZCgpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lLFxuICB9O1xuXG4gIHN5bmNIdWQoKTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGZyYW1lKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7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SSxJQUFJO0FBQUEsSUFDckU7QUFBQTtBQUFBLElBRUE7QUFBQSxNQUNFLENBQUMsSUFBSSxHQUFHO0FBQUEsTUFBRyxDQUFDLEdBQUcsR0FBRztBQUFBLE1BQUcsQ0FBQyxJQUFJLEdBQUc7QUFBQSxNQUFHLENBQUMsS0FBSyxHQUFHO0FBQUEsTUFBRyxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUNqRSxDQUFDLEtBQUssR0FBRztBQUFBLE1BQUcsQ0FBQyxLQUFLLEdBQUc7QUFBQSxNQUFHLENBQUMsSUFBSSxHQUFHO0FBQUEsTUFBRyxDQUFDLEdBQUcsR0FBRztBQUFBLElBQzVDO0FBQUE7QUFBQSxJQUVBO0FBQUEsTUFDRSxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksQ0FBQztBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFDeEQsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsSUFDakQ7QUFBQTtBQUFBLElBRUE7QUFBQSxNQUNFLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLElBQUksRUFBRTtBQUFBLE1BQUcsQ0FBQyxJQUFJLEVBQUU7QUFBQSxNQUFHLENBQUMsSUFBSSxFQUFFO0FBQUEsTUFBRyxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUMzRCxDQUFDLEtBQUssRUFBRTtBQUFBLE1BQUcsQ0FBQyxLQUFLLEVBQUU7QUFBQSxNQUFHLENBQUMsR0FBRyxDQUFDO0FBQUEsTUFBRyxDQUFDLElBQUksR0FBRztBQUFBLE1BQUcsQ0FBQyxJQUFJLEdBQUc7QUFBQSxJQUNuRDtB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
