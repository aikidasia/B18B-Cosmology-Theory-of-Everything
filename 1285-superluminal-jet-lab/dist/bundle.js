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

  // src/content.ts
  var TUTORIAL_STEPS = [
    {
      id: 0,
      title: "Step 1 of 3 \xB7 Aim the Quasar Jet",
      instruction: "Drag the glowing amber jet arrow on the left\u2014or slide the Viewing Angle control\u2014to tilt the jet below 45\xB0 toward Earth.",
      hint: "Smaller angle \u03B8 points the jet more directly toward Earth\u2019s telescope."
    },
    {
      id: 1,
      title: "Step 2 of 3 \xB7 Launch a Plasma Blob",
      instruction: "Press LAUNCH BLOB (or Spacebar) to fire a 0.98c plasma knot and watch its circular light wavefronts expand at light speed (1.00c).",
      hint: "Notice how the plasma blob NEVER overtakes its own light rings!"
    },
    {
      id: 2,
      title: "Step 3 of 3 \xB7 Observe the Illusion",
      instruction: "Watch the wavefronts hit the Earth Telescope on the right. Because the blob chases its own light, later flashes arrive closely behind earlier ones\u2014making sideways motion look faster than light!",
      hint: "Click FINISH TUTORIAL to begin your first Observatory Research Mission."
    }
  ];
  var MISSIONS = [
    {
      id: 1,
      code: "MISSION 01",
      title: "Perpendicular Baseline",
      objective: "Set angle \u03B8 between 82\xB0 and 90\xB0 at 0.98c, then launch a blob.",
      brief: "First, establish a control measurement! When a jet moves straight sideways across the sky (near 90\xB0), light from every point travels nearly the same distance to Earth\u2014so no superluminal illusion occurs.",
      requiredBeta: 0.98,
      targetAngleRange: [82, 90],
      unlockTool: "skyPlane",
      unlockLabel: "Sky-Plane Projection",
      rewardPoints: 150
    },
    {
      id: 2,
      code: "MISSION 02",
      title: "Breaking the 2.5c Illusion",
      objective: "Tilt the 0.98c jet to reach 2.5c\u20133.6c apparent speed, then launch.",
      brief: "Aim the jet closer to Earth so the plasma chases its own emitted light. Watch the wavefront rings bunch up on the right side!",
      requiredBeta: 0.98,
      targetApparentRange: [2.5, 3.6],
      unlockTool: "wavefrontRuler",
      unlockLabel: "VLBI Wavefront Ruler",
      rewardPoints: 250
    },
    {
      id: 3,
      code: "MISSION 03",
      title: "The 5.0c Quasar Illusion",
      objective: "Switch to 0.99c and tune \u03B8 to match 5.0c apparent speed (4.7c\u20135.3c).",
      brief: "Real radio observatories regularly clock quasar plasma blobs sliding sideways at 5\xD7 light speed! Switch to 0.99c and find the exact geometry that recreates a 5.0c measurement.",
      requiredBeta: 0.99,
      targetApparentRange: [4.7, 5.3],
      unlockTool: "beamingMeter",
      unlockLabel: "Relativistic Beaming Meter",
      rewardPoints: 350
    },
    {
      id: 4,
      code: "MISSION 04",
      title: "Peak Geometry Angle",
      objective: "At 0.98c, locate the peak apparent speed angle (10.5\xB0\u201313.5\xB0).",
      brief: "Pointing closer to Earth compresses time more, yet pointing straight at 0\xB0 leaves zero sideways motion! Find the sweet-spot angle where 0.98c peaks near 4.92c.",
      requiredBeta: 0.98,
      targetAngleRange: [10.5, 13.5],
      unlockLabel: "Relativistic Analyst Rank",
      rewardPoints: 400
    },
    {
      id: 5,
      code: "MISSION 05",
      title: "Speed Limit Verification",
      objective: "Launch a 0.99c jet at 10\xB0\u201312\xB0 (>6.5c apparent) and verify v < 1.00c.",
      brief: "Push the optical illusion to nearly 7\xD7 light speed! Observe the live light-cone rings to confirm the plasma blob stays strictly inside every photon ring it emits.",
      requiredBeta: 0.99,
      targetAngleRange: [10, 12],
      targetApparentRange: [6.4, 7.2],
      requireTrueSubluminalCheck: true,
      unlockLabel: "Open Observatory Sandbox",
      rewardPoints: 500
    }
  ];
  var CONCEPT_CARDS = {
    superluminal: {
      id: "superluminal",
      title: "Apparent Superluminal Motion",
      tag: "OPTICAL ILLUSION DISCOVERED",
      summary: "Your telescope just clocked the plasma blob moving faster than 1.00c across the sky\u2014even though the blob itself never exceeded 0.98c\u20130.99c!",
      analogy: "Everyday analogy: If a friend sprints nearly straight toward you while clapping every 1 second, each clap starts closer to your ears, so the claps reach you much faster than once per second.",
      formulaLabel: "Apparent Sky Speed Formula",
      formulaText: "\u03B2_app = (\u03B2 \xB7 sin \u03B8) / (1 \u2212 \u03B2 \xB7 cos \u03B8)"
    },
    compression: {
      id: "compression",
      title: "Light-Travel Time Compression",
      tag: "GEOMETRY MECHANISM",
      summary: "Because the blob moves almost as fast as the light it emits, it rides right behind its own earlier light rings. Later flashes have a much shorter trip to Earth, squishing the arrival time \u0394t_obs.",
      analogy: "Dividing normal sideways distance by a much smaller arrival time makes the calculated speed skyrocket\u2014pure geometry, zero broken physics!",
      formulaLabel: "Observed Time Interval",
      formulaText: "\u0394t_obs = \u0394t_emit \xB7 (1 \u2212 \u03B2 \xB7 cos \u03B8)"
    },
    beaming: {
      id: "beaming",
      title: "Relativistic Beaming (Headlight Effect)",
      tag: "ASTROPHYSICS WORKFLOW",
      summary: "When a plasma jet points nearly straight toward Earth, relativity concentrates its light into a bright forward beam\u2014like a cosmic searchlight aimed right at our telescopes.",
      analogy: "That is why Earth\u2019s observatories disproportionately spot jets aimed nearly at us, making superluminal illusions surprisingly common in quasar surveys!",
      formulaLabel: "Doppler Brightness Boost",
      formulaText: "Boost \u221D \u03B4\xB3,  where \u03B4 = 1 / [\u03B3 \xB7 (1 \u2212 \u03B2 \xB7 cos \u03B8)]"
    },
    peakAngle: {
      id: "peakAngle",
      title: "The Peak Apparent Speed Trade-Off",
      tag: "TRIGONOMETRY INSIGHT",
      summary: "Two competing effects fight as \u03B8 shrinks: time compression (1 \u2212 \u03B2 cos \u03B8) gets stronger, but the sideways sky projection (sin \u03B8) gets smaller. They peak at cos \u03B8 = \u03B2!",
      analogy: "For a 0.98c jet, arccos(0.98) \u2248 11.5\xB0, producing a maximum apparent speed of ~4.92c. Tilt even closer to 0\xB0 and sideways motion drops back toward zero.",
      formulaLabel: "Critical Peak Angle",
      formulaText: "\u03B8_peak = arccos(\u03B2)   \u2192   \u03B2_app,max = \u03B2 \xB7 \u03B3"
    }
  };
  var GLOSSARY_ITEMS = [
    {
      term: "Quasar",
      plainDefinition: "An ultra-bright galactic core powered by a supermassive black hole feeding on swirling gas.",
      example: "Quasars can outshine entire galaxies of hundreds of billions of stars from across the universe."
    },
    {
      term: "Relativistic Jet",
      symbol: "v \u2248 0.98c\u20130.99c",
      plainDefinition: "A narrow beam of glowing plasma shot outward from near a black hole at nearly the speed of light.",
      example: "Magnetic fields twist around the spinning black hole and fling plasma blobs outward like a cosmic slingshot."
    },
    {
      term: "Speed of Light",
      symbol: "c",
      plainDefinition: "The universal speed limit: about 300,000 kilometers per second (186,000 miles per second).",
      example: "No matter or plasma blob can ever travel faster than 1.00c through space\u2014notice every blob stays inside its own light circles."
    },
    {
      term: "Apparent Sky Speed",
      symbol: "\u03B2_app",
      plainDefinition: "How fast a blob looks like it is sliding sideways across the sky when measured by an Earth telescope.",
      example: "At 0.99c and 16.2\xB0, a blob appears to slide sideways at 5.0c even though its true speed is still 0.99c."
    },
    {
      term: "Light-Travel Time Compression",
      symbol: "1 \u2212 \u03B2 cos \u03B8",
      plainDefinition: "The shortening of the gap between light flashes because the moving emitter gets closer to Earth between each flash.",
      example: "If a blob emits two flashes 1 year apart while moving toward Earth, the second flash has a head start and may arrive only 1 month after the first!"
    },
    {
      term: "Viewing Angle",
      symbol: "\u03B8",
      plainDefinition: "The angle between the direction the jet points and the straight line from the quasar to Earth.",
      example: "90\xB0 means straight across our view (no illusion); 10\xB0 means aimed almost straight at our telescope."
    },
    {
      term: "Relativistic Beaming",
      symbol: "\u03B4\xB3",
      plainDefinition: 'A relativistic "headlight effect" that makes fast-moving jets aimed toward us appear dramatically brighter.',
      example: "Even if two opposite jets are identical, the one pointing toward Earth can shine thousands of times brighter."
    },
    {
      term: "VLBI Radio Telescope",
      plainDefinition: "Very Long Baseline Interferometry: linking radio dishes across Earth to act like one giant planet-sized telescope.",
      example: "Astronomers use VLBI snapshots taken months apart to measure the apparent sideways motion of quasar plasma blobs."
    }
  ];

  // src/physics.ts
  var MIN_ANGLE_DEG = 10;
  var MAX_ANGLE_DEG = 90;
  function clampAngle(deg) {
    if (!Number.isFinite(deg)) return 45;
    return Math.max(MIN_ANGLE_DEG, Math.min(MAX_ANGLE_DEG, deg));
  }
  function clampBeta(beta) {
    if (!Number.isFinite(beta)) return 0.98;
    return Math.max(0.5, Math.min(0.995, beta));
  }
  function computeMetrics(betaInput, thetaDegInput) {
    const beta = clampBeta(betaInput);
    const thetaDeg = clampAngle(thetaDegInput);
    const thetaRad = thetaDeg * Math.PI / 180;
    const sinT = Math.sin(thetaRad);
    const cosT = Math.cos(thetaRad);
    const gamma = 1 / Math.sqrt(1 - beta * beta);
    const betaTransverse = beta * sinT;
    const betaLineOfSight = beta * cosT;
    const timeFactor = Math.max(1e-6, 1 - betaLineOfSight);
    const compression = 1 / timeFactor;
    const betaApparent = betaTransverse / timeFactor;
    const dopplerFactor = 1 / (gamma * timeFactor);
    const brightnessBoost = Math.pow(dopplerFactor, 3);
    const peakAngleDeg = Math.acos(beta) * 180 / Math.PI;
    const peakBetaApparent = beta * gamma;
    return {
      beta,
      thetaDeg,
      thetaRad,
      gamma,
      betaTransverse,
      betaLineOfSight,
      timeFactor,
      compression,
      betaApparent,
      dopplerFactor,
      brightnessBoost,
      peakAngleDeg,
      peakBetaApparent,
      isSuperluminal: betaApparent > 1
    };
  }
  function evaluateMission(mission, metrics) {
    if (mission.requiredBeta !== void 0) {
      if (Math.abs(metrics.beta - mission.requiredBeta) > 4e-3) {
        return {
          passed: false,
          hint: `Switch Jet Speed to ${mission.requiredBeta.toFixed(2)}c for this experiment (currently ${metrics.beta.toFixed(2)}c).`
        };
      }
    }
    if (mission.targetAngleRange) {
      const [minA, maxA] = mission.targetAngleRange;
      if (metrics.thetaDeg < minA) {
        return {
          passed: false,
          hint: `Angle ${metrics.thetaDeg.toFixed(1)}\xB0 is too shallow! Because light-travel compression is ${metrics.compression.toFixed(1)}\xD7 here, tilt the jet upward toward ${minA}\xB0\u2013${maxA}\xB0.`
        };
      }
      if (metrics.thetaDeg > maxA) {
        return {
          passed: false,
          hint: `Angle ${metrics.thetaDeg.toFixed(1)}\xB0 is too wide (compression only ${metrics.compression.toFixed(1)}\xD7). Rotate the jet closer to Earth (${minA}\xB0\u2013${maxA}\xB0) so later wavefronts catch up!`
        };
      }
    }
    if (mission.targetApparentRange) {
      const [minApp, maxApp] = mission.targetApparentRange;
      if (metrics.betaApparent < minApp) {
        if (metrics.thetaDeg < metrics.peakAngleDeg) {
          return {
            passed: false,
            hint: `Apparent speed is ${metrics.betaApparent.toFixed(2)}c (below ${minApp.toFixed(1)}c). You rotated past the peak angle\u2014tilt slightly up to increase the sideways sky projection!`
          };
        }
        return {
          passed: false,
          hint: `Apparent speed is ${metrics.betaApparent.toFixed(2)}c (need ${minApp.toFixed(1)}c\u2013${maxApp.toFixed(1)}c). Light-travel time is only compressed ${metrics.compression.toFixed(1)}\xD7\u2014aim closer to Earth (smaller \u03B8)!`
        };
      }
      if (metrics.betaApparent > maxApp) {
        return {
          passed: false,
          hint: `Apparent speed is ${metrics.betaApparent.toFixed(2)}c\u2014too fast for the ${minApp.toFixed(1)}c\u2013${maxApp.toFixed(1)}c target! Light-travel compression (${metrics.compression.toFixed(1)}\xD7) is too extreme; increase \u03B8 slightly.`
        };
      }
    }
    if (mission.requireTrueSubluminalCheck && metrics.beta >= 1) {
      return {
        passed: false,
        hint: "True plasma velocity must remain strictly below 1.00c!"
      };
    }
    return {
      passed: true,
      hint: `Verified! True speed stayed at ${metrics.beta.toFixed(2)}c while light-travel compression (${metrics.compression.toFixed(1)}\xD7) produced ${metrics.betaApparent.toFixed(2)}c across the sky.`
    };
  }

  // src/simulation.ts
  var WORLD_EARTH_X = 4.6;
  var EMIT_INTERVAL = 0.44;
  var MAX_EMISSIONS_PER_BLOB = 6;
  var MAX_ACTIVE_BLOBS = 4;
  var JetSimulation = class {
    simTime = 0;
    beta = 0.98;
    thetaDeg = 60;
    timeScale = 0.72;
    // Comfortable visual speed for observing wavefronts
    paused = false;
    blobs = [];
    wavefronts = [];
    skyBlips = [];
    stars = [];
    telescopeFlash = 0;
    // 0..1 pulse on wavefront arrival
    quasarPulse = 0;
    // 0..1 pulse on blob launch
    lastDemoLaunch = -2;
    // Reference 1.0c marker on the sky plane for the latest blob
    refPhotonStart = null;
    refPhotonBaseY = 0;
    latestApparentY = 0;
    latestArrivalCount = 0;
    nextBlobId = 1;
    nextWavefrontId = 1;
    callbacks;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.initStars();
    }
    initStars() {
      let seed = 128542;
      const rand = () => {
        seed = seed * 1664525 + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      this.stars = [];
      for (let i = 0; i < 95; i++) {
        this.stars.push({
          x: rand(),
          y: rand(),
          r: 0.6 + rand() * 1.4,
          alpha: 0.18 + rand() * 0.55,
          twinklePhase: rand() * Math.PI * 2,
          twinkleSpeed: 0.7 + rand() * 1.6
        });
      }
    }
    getMetrics() {
      return computeMetrics(this.beta, this.thetaDeg);
    }
    setAngle(deg) {
      this.thetaDeg = clampAngle(deg);
    }
    setBeta(beta) {
      this.beta = clampBeta(beta);
    }
    clearActiveRun() {
      this.blobs = [];
      this.wavefronts = [];
      this.skyBlips = [];
      this.refPhotonStart = null;
      this.latestApparentY = 0;
      this.latestArrivalCount = 0;
    }
    launchBlob(isDemo = false) {
      const metrics = this.getMetrics();
      if (this.blobs.length >= MAX_ACTIVE_BLOBS) {
        const oldest = this.blobs.shift();
        if (oldest) {
          this.wavefronts = this.wavefronts.filter((w) => w.blobId !== oldest.id);
        }
      }
      const blob = {
        id: this.nextBlobId++,
        x: 0,
        y: 0,
        vx: metrics.betaLineOfSight,
        vy: metrics.betaTransverse,
        beta: metrics.beta,
        thetaDeg: metrics.thetaDeg,
        launchedAt: this.simTime,
        age: 0,
        maxAge: 3.1,
        emitTimer: 0,
        emitCount: 0,
        active: true,
        trail: [{ x: 0, y: 0 }],
        arrivedWavefronts: [],
        measuredBetaApp: null,
        evaluatedForMission: isDemo
      };
      this.blobs.push(blob);
      this.quasarPulse = 1;
      this.refPhotonStart = null;
      this.latestArrivalCount = 0;
      this.emitWavefront(blob);
      return blob;
    }
    emitWavefront(blob) {
      if (blob.emitCount >= MAX_EMISSIONS_PER_BLOB) return;
      const isEven = blob.emitCount % 2 === 0;
      const wf = {
        id: this.nextWavefrontId++,
        blobId: blob.id,
        indexInBlob: blob.emitCount,
        originX: blob.x,
        originY: blob.y,
        emittedAt: this.simTime,
        radius: 1e-3,
        arrivedAtEarth: false,
        arrivalTime: null,
        color: isEven ? "#22d3ee" : "#f472b6"
      };
      blob.emitCount++;
      this.wavefronts.push(wf);
    }
    step(realDt, autoDemo = false) {
      const clampedRealDt = Math.min(Math.max(realDt, 0), 0.1);
      if (this.paused && !autoDemo) return;
      const dt = clampedRealDt * (autoDemo ? 0.65 : this.timeScale);
      this.simTime += dt;
      this.telescopeFlash = Math.max(0, this.telescopeFlash - clampedRealDt * 2.8);
      this.quasarPulse = Math.max(0, this.quasarPulse - clampedRealDt * 2.4);
      if (autoDemo) {
        this.thetaDeg = 28 + Math.sin(this.simTime * 0.25) * 14;
        if (this.simTime - this.lastDemoLaunch > 3.6) {
          this.lastDemoLaunch = this.simTime;
          this.launchBlob(true);
        }
      }
      for (const blob of this.blobs) {
        if (!blob.active) continue;
        blob.age += dt;
        blob.x += blob.vx * dt;
        blob.y += blob.vy * dt;
        const lastPt = blob.trail[blob.trail.length - 1];
        if (!lastPt || Math.hypot(blob.x - lastPt.x, blob.y - lastPt.y) > 0.04) {
          blob.trail.push({ x: blob.x, y: blob.y });
          if (blob.trail.length > 60) blob.trail.shift();
        }
        blob.emitTimer += dt;
        while (blob.emitTimer >= EMIT_INTERVAL && blob.emitCount < MAX_EMISSIONS_PER_BLOB) {
          blob.emitTimer -= EMIT_INTERVAL;
          if (blob.x < WORLD_EARTH_X - 0.5 && blob.y < 3) {
            this.emitWavefront(blob);
          }
        }
        if (blob.age >= blob.maxAge || blob.x >= WORLD_EARTH_X - 0.35 || blob.y >= 3.2) {
          blob.active = false;
        }
      }
      for (const wf of this.wavefronts) {
        wf.radius += 1 * dt;
        if (!wf.arrivedAtEarth && wf.originX + wf.radius >= WORLD_EARTH_X) {
          wf.arrivedAtEarth = true;
          wf.arrivalTime = this.simTime;
          this.telescopeFlash = 1;
          const blob = this.blobs.find((b) => b.id === wf.blobId);
          if (blob) {
            blob.arrivedWavefronts.push({
              emitIndex: wf.indexInBlob,
              arrivalTime: this.simTime,
              skyY: wf.originY
            });
            this.skyBlips.push({
              y: wf.originY,
              time: this.simTime,
              alpha: 1,
              blobId: blob.id
            });
            if (this.skyBlips.length > 20) this.skyBlips.shift();
            if (wf.indexInBlob === 0) {
              this.refPhotonStart = this.simTime;
              this.refPhotonBaseY = wf.originY;
            }
            this.latestApparentY = wf.originY;
            this.latestArrivalCount = blob.arrivedWavefronts.length;
            if (blob.arrivedWavefronts.length >= 2) {
              const first = blob.arrivedWavefronts[0];
              const latest = blob.arrivedWavefronts[blob.arrivedWavefronts.length - 1];
              const dtObs = Math.max(1e-4, latest.arrivalTime - first.arrivalTime);
              const dySky = latest.skyY - first.skyY;
              blob.measuredBetaApp = dySky / dtObs;
              if (!blob.evaluatedForMission && blob.arrivedWavefronts.length >= 2) {
                blob.evaluatedForMission = true;
                const blobMetrics = computeMetrics(blob.beta, blob.thetaDeg);
                this.callbacks.onBlobEvaluated?.(blob, blobMetrics);
              }
            }
            if (!autoDemo) {
              this.callbacks.onWavefrontArrive?.(blob, wf);
            }
          }
        }
      }
      for (const blip of this.skyBlips) {
        const age = this.simTime - blip.time;
        blip.alpha = Math.max(0, 1 - age / 4.2);
      }
      this.skyBlips = this.skyBlips.filter((b) => b.alpha > 0.02);
      this.wavefronts = this.wavefronts.filter((wf) => wf.radius < WORLD_EARTH_X + 2.8);
      this.blobs = this.blobs.filter(
        (b) => b.active || this.wavefronts.some((w) => w.blobId === b.id)
      );
    }
  };

  // src/renderer.ts
  var LabRenderer = class {
    canvas;
    ctx;
    transform;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.transform = {
        width: 1280,
        height: 720,
        originX: 180,
        originY: 480,
        scale: 160,
        earthPxX: 960,
        handlePxX: 320,
        handlePxY: 320,
        isCompact: false
      };
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(320, window.innerWidth);
      const height = Math.max(320, window.innerHeight);
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${height}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const isCompact = width < 720 || height < 500;
      const isPortrait = height > width * 1.05;
      const topEl = document.querySelector(".hud-top-group");
      const dockEl = document.querySelector(".control-dock");
      const measuredTop = topEl ? topEl.getBoundingClientRect().bottom : 0;
      const measuredDockH = dockEl ? dockEl.getBoundingClientRect().height : 0;
      const leftPad = isPortrait ? Math.max(42, width * 0.12) : Math.max(64, width * 0.11);
      const rightPad = isPortrait ? Math.max(58, width * 0.16) : Math.max(105, width * 0.13);
      const usableW = Math.max(160, width - leftPad - rightPad);
      const topPad = Math.max(
        isPortrait ? 240 : isCompact ? 82 : 112,
        measuredTop > 40 ? measuredTop + 18 : 0
      );
      const bottomPad = Math.max(
        isPortrait ? 210 : isCompact ? 112 : 138,
        measuredDockH > 40 ? measuredDockH + 46 : 0
      );
      const usableH = Math.max(120, height - topPad - bottomPad);
      const scaleX = usableW / WORLD_EARTH_X;
      const scaleY = usableH / (isPortrait ? 2.1 : 2.75);
      const scale = Math.max(36, Math.min(scaleX, scaleY));
      const totalWorldW = WORLD_EARTH_X * scale;
      const originX = leftPad + Math.max(0, (usableW - totalWorldW) * 0.35);
      const originY = height - bottomPad - Math.min(24, usableH * 0.1);
      const earthPxX = originX + WORLD_EARTH_X * scale;
      this.transform = {
        width,
        height,
        originX,
        originY,
        scale,
        earthPxX,
        handlePxX: originX,
        handlePxY: originY,
        isCompact
      };
    }
    worldToScreen(wx, wy) {
      return {
        x: this.transform.originX + wx * this.transform.scale,
        y: this.transform.originY - wy * this.transform.scale
      };
    }
    screenToWorld(px, py) {
      return {
        x: (px - this.transform.originX) / this.transform.scale,
        y: (this.transform.originY - py) / this.transform.scale
      };
    }
    render(sim, activeTools, isDraggingHandle, highlightJet) {
      const ctx = this.ctx;
      const { width, height, originX, originY, scale, earthPxX, isCompact } = this.transform;
      const metrics = sim.getMetrics();
      const bgGrad = ctx.createRadialGradient(
        originX,
        originY,
        10,
        originX + width * 0.25,
        originY - height * 0.15,
        Math.max(width, height) * 0.95
      );
      bgGrad.addColorStop(0, "#0d1b38");
      bgGrad.addColorStop(0.42, "#070f22");
      bgGrad.addColorStop(1, "#03060f");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
      for (const s of sim.stars) {
        const twinkle = 0.65 + 0.35 * Math.sin(sim.simTime * s.twinkleSpeed + s.twinklePhase);
        ctx.fillStyle = `rgba(186, 230, 253, ${(s.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      this.drawVectorGrid(ctx, originX, originY, scale, width, height);
      if (activeTools.has("beamingMeter")) {
        this.drawBeamingCone(ctx, originX, originY, scale, metrics.thetaRad, metrics.brightnessBoost);
      }
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(earthPxX, originY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `600 ${isCompact ? 11 : 12}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = "rgba(148, 163, 184, 0.78)";
      ctx.textAlign = "center";
      ctx.fillText(
        "LINE OF SIGHT TO EARTH (\u03B8 = 0\xB0)",
        originX + (earthPxX - originX) * 0.5,
        originY + 20
      );
      ctx.restore();
      this.drawAngleGeometry(ctx, originX, originY, scale, metrics.thetaRad, metrics.thetaDeg, isCompact);
      this.drawWavefronts(ctx, sim, originX, originY, scale, earthPxX);
      if (activeTools.has("wavefrontRuler")) {
        this.drawWavefrontRuler(ctx, sim, originX, originY, scale, earthPxX, metrics.compression, isCompact);
      }
      this.drawJetVector(ctx, originX, originY, scale, metrics.thetaRad, isDraggingHandle, highlightJet, sim.simTime);
      this.drawPlasmaBlobs(ctx, sim, originX, originY, scale, activeTools.has("skyPlane"), earthPxX);
      this.drawQuasarCore(ctx, originX, originY, sim.simTime, sim.quasarPulse, isCompact);
      this.drawTelescopeStation(
        ctx,
        sim,
        earthPxX,
        originY,
        scale,
        activeTools.has("skyPlane"),
        metrics.betaApparent,
        isCompact
      );
    }
    drawVectorGrid(ctx, originX, originY, scale, width, height) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
      ctx.lineWidth = 1;
      for (let r = 1; r <= 5; r++) {
        ctx.beginPath();
        ctx.arc(originX, originY, r * scale, -Math.PI * 0.58, Math.PI * 0.14);
        ctx.stroke();
      }
      for (let deg = 15; deg <= 90; deg += 15) {
        const rad = deg * Math.PI / 180;
        const len = 5 * scale;
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(originX + Math.cos(rad) * len, originY - Math.sin(rad) * len);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
      for (let x = originX; x < width; x += scale) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawBeamingCone(ctx, originX, originY, scale, thetaRad, brightnessBoost) {
      ctx.save();
      const coneLen = 3.2 * scale;
      const halfSpread = 0.24;
      const intensity = Math.min(0.45, 0.08 + Math.log10(Math.max(1, brightnessBoost)) * 0.11);
      const grad = ctx.createRadialGradient(originX, originY, 12, originX, originY, coneLen);
      grad.addColorStop(0, `rgba(251, 191, 36, ${(intensity * 1.4).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(244, 114, 182, ${(intensity * 0.65).toFixed(3)})`);
      grad.addColorStop(1, "rgba(244, 114, 182, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.arc(originX, originY, coneLen, -(thetaRad + halfSpread), -(thetaRad - halfSpread));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    drawAngleGeometry(ctx, originX, originY, scale, thetaRad, thetaDeg, isCompact) {
      ctx.save();
      const arcRadius = Math.max(42, Math.min(84, scale * 0.56));
      ctx.fillStyle = "rgba(251, 191, 36, 0.10)";
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.arc(originX, originY, arcRadius, -thetaRad, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(originX, originY, arcRadius, -thetaRad, 0, false);
      ctx.stroke();
      const midAngle = thetaRad * 0.5;
      const labelR = arcRadius + (isCompact ? 20 : 24);
      const lx = originX + Math.cos(midAngle) * labelR;
      const ly = originY - Math.sin(midAngle) * labelR;
      ctx.font = `700 ${isCompact ? 13 : 14}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = "#fde68a";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`\u03B8 = ${thetaDeg.toFixed(1)}\xB0`, lx, ly);
      ctx.restore();
    }
    drawWavefronts(ctx, sim, originX, originY, scale, earthPxX) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, earthPxX + 2, this.transform.height);
      ctx.clip();
      for (const wf of sim.wavefronts) {
        const cx = originX + wf.originX * scale;
        const cy = originY - wf.originY * scale;
        const r = wf.radius * scale;
        const alpha = Math.max(0.08, Math.min(0.82, 1 - wf.radius / (WORLD_EARTH_X + 2.2)));
        ctx.strokeStyle = wf.color === "#22d3ee" ? `rgba(34, 211, 238, ${alpha.toFixed(3)})` : `rgba(244, 114, 182, ${alpha.toFixed(3)})`;
        ctx.lineWidth = wf.arrivedAtEarth ? 1.5 : 2.1;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(226, 232, 240, ${(alpha * 0.7).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawWavefrontRuler(ctx, sim, originX, originY, scale, earthPxX, compression, isCompact) {
      if (sim.blobs.length === 0) return;
      const latestBlob = sim.blobs[sim.blobs.length - 1];
      const wfs = sim.wavefronts.filter((w) => w.blobId === latestBlob.id).sort((a, b) => a.indexInBlob - b.indexInBlob);
      if (wfs.length < 2) return;
      const wf1 = wfs[0];
      const wf2 = wfs[1];
      const x1 = originX + (wf1.originX + wf1.radius) * scale;
      const x2 = originX + (wf2.originX + wf2.radius) * scale;
      if (x1 > earthPxX + 20 || x2 < originX) return;
      const clampedX1 = Math.min(earthPxX, x1);
      const clampedX2 = Math.max(originX, x2);
      const rulerY = originY + 42;
      ctx.save();
      ctx.strokeStyle = "#34d399";
      ctx.fillStyle = "#34d399";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(clampedX2, rulerY - 7);
      ctx.lineTo(clampedX2, rulerY + 7);
      ctx.moveTo(clampedX2, rulerY);
      ctx.lineTo(clampedX1, rulerY);
      ctx.moveTo(clampedX1, rulerY - 7);
      ctx.lineTo(clampedX1, rulerY + 7);
      ctx.stroke();
      const midX = (clampedX1 + clampedX2) * 0.5;
      ctx.font = `700 ${isCompact ? 11 : 12}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(
        `VLBI GAP: \u0394t_obs = ${(1 / compression).toFixed(2)} \u0394t_emit (${compression.toFixed(1)}\xD7 compressed)`,
        Math.max(originX + 115, Math.min(earthPxX - 115, midX)),
        rulerY + 20
      );
      ctx.restore();
    }
    drawJetVector(ctx, originX, originY, scale, thetaRad, isDraggingHandle, highlightJet, simTime) {
      const guideLen = Math.max(95, Math.min(220, scale * 1.45));
      const tipX = originX + Math.cos(thetaRad) * guideLen;
      const tipY = originY - Math.sin(thetaRad) * guideLen;
      this.transform.handlePxX = tipX;
      this.transform.handlePxY = tipY;
      ctx.save();
      ctx.strokeStyle = isDraggingHandle ? "#fde047" : "#f59e0b";
      ctx.lineWidth = isDraggingHandle ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.strokeStyle = "rgba(245, 158, 11, 0.22)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(
        originX + Math.cos(thetaRad) * (scale * 3.8),
        originY - Math.sin(thetaRad) * (scale * 3.8)
      );
      ctx.stroke();
      ctx.setLineDash([]);
      const headLen = 11;
      const angleCanvas = -thetaRad;
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(
        tipX - headLen * Math.cos(angleCanvas - 0.38),
        tipY - headLen * Math.sin(angleCanvas - 0.38)
      );
      ctx.lineTo(
        tipX - headLen * Math.cos(angleCanvas + 0.38),
        tipY - headLen * Math.sin(angleCanvas + 0.38)
      );
      ctx.closePath();
      ctx.fill();
      const pulse = highlightJet ? 1 + 0.28 * Math.sin(simTime * 5.5) : 1;
      const ringR = (isDraggingHandle ? 19 : 15) * pulse;
      ctx.strokeStyle = isDraggingHandle ? "#fef08a" : highlightJet ? "#38bdf8" : "rgba(251, 191, 36, 0.85)";
      ctx.lineWidth = highlightJet || isDraggingHandle ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.arc(tipX, tipY, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(251, 191, 36, 0.22)";
      ctx.beginPath();
      ctx.arc(tipX, tipY, ringR * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawPlasmaBlobs(ctx, sim, originX, originY, scale, showSkyProjection, earthPxX) {
      for (const blob of sim.blobs) {
        if (blob.trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = blob.active ? "rgba(251, 191, 36, 0.55)" : "rgba(251, 191, 36, 0.20)";
          ctx.lineWidth = blob.active ? 3 : 1.8;
          ctx.beginPath();
          for (let i = 0; i < blob.trail.length; i++) {
            const p = blob.trail[i];
            const sx = originX + p.x * scale;
            const sy = originY - p.y * scale;
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
          ctx.restore();
        }
        if (!blob.active) continue;
        const bx = originX + blob.x * scale;
        const by = originY - blob.y * scale;
        if (showSkyProjection) {
          ctx.save();
          ctx.strokeStyle = "rgba(34, 211, 238, 0.32)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(earthPxX, by);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        ctx.save();
        const glow = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
        glow.addColorStop(0, "#ffffff");
        glow.addColorStop(0.28, "#fde047");
        glow.addColorStop(0.65, "rgba(244, 114, 182, 0.65)");
        glow.addColorStop(1, "rgba(244, 114, 182, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 11px "Chakra Petch", sans-serif';
        ctx.fillStyle = "#fef08a";
        ctx.textAlign = "left";
        ctx.fillText(`v = ${blob.beta.toFixed(2)}c`, bx + 12, by - 10);
        ctx.restore();
      }
    }
    drawQuasarCore(ctx, originX, originY, simTime, quasarPulse, isCompact) {
      ctx.save();
      const baseR = isCompact ? 16 : 20;
      const coronaR = baseR * (2.2 + 0.12 * Math.sin(simTime * 3.2) + quasarPulse * 0.7);
      const grad = ctx.createRadialGradient(originX, originY, 3, originX, originY, coronaR);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.22, "#38bdf8");
      grad.addColorStop(0.52, "rgba(168, 85, 247, 0.45)");
      grad.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(originX, originY, coronaR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.78)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(originX, originY, baseR * 1.45, baseR * 0.42, -0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(originX, originY, baseR * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = `700 ${isCompact ? 11 : 12}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = "#bae6fd";
      ctx.textAlign = "center";
      ctx.fillText("QUASAR CORE", originX, originY + baseR + 20);
      ctx.restore();
    }
    drawTelescopeStation(ctx, sim, earthPxX, originY, scale, showSkyProjection, betaApparent, isCompact) {
      ctx.save();
      const stripTop = Math.max(54, originY - scale * 2.55);
      const stripBottom = originY + 14;
      ctx.strokeStyle = sim.telescopeFlash > 0.1 ? `rgba(34, 211, 238, ${(0.55 + sim.telescopeFlash * 0.45).toFixed(2)})` : "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(earthPxX, stripTop);
      ctx.lineTo(earthPxX, stripBottom);
      ctx.stroke();
      const colW = isCompact ? 18 : 24;
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
      ctx.lineWidth = 1;
      ctx.fillRect(earthPxX + 6, stripTop, colW, stripBottom - stripTop);
      ctx.strokeRect(earthPxX + 6, stripTop, colW, stripBottom - stripTop);
      for (const blip of sim.skyBlips) {
        const py = originY - blip.y * scale;
        if (py < stripTop || py > stripBottom) continue;
        ctx.fillStyle = `rgba(244, 114, 182, ${blip.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(earthPxX + 6 + colW * 0.5, py, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (showSkyProjection && sim.refPhotonStart !== null) {
        const elapsed = sim.simTime - sim.refPhotonStart;
        if (elapsed >= 0 && elapsed < 2.6) {
          const refY = originY - (sim.refPhotonBaseY + elapsed * 1) * scale;
          if (refY >= stripTop && refY <= stripBottom) {
            ctx.fillStyle = "#22d3ee";
            ctx.beginPath();
            ctx.arc(earthPxX + 6 + colW * 0.5, refY, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '700 10px "Chakra Petch", sans-serif';
            ctx.fillStyle = "#67e8f9";
            ctx.textAlign = "left";
            ctx.fillText("1.0c", earthPxX + colW + 10, refY + 3);
          }
        }
      }
      const earthR = isCompact ? 11 : 14;
      const earthGrad = ctx.createRadialGradient(
        earthPxX - 3,
        originY - 3,
        2,
        earthPxX,
        originY,
        earthR * 1.6
      );
      earthGrad.addColorStop(0, "#60a5fa");
      earthGrad.addColorStop(0.65, "#1d4ed8");
      earthGrad.addColorStop(1, "rgba(29, 78, 216, 0)");
      ctx.fillStyle = earthGrad;
      ctx.beginPath();
      ctx.arc(earthPxX, originY, earthR * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2563eb";
      ctx.strokeStyle = sim.telescopeFlash > 0.15 ? "#67e8f9" : "#93c5fd";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(earthPxX, originY, earthR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(earthPxX - earthR - 6, originY, 7, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      if (sim.telescopeFlash > 0.05) {
        ctx.strokeStyle = `rgba(34, 211, 238, ${sim.telescopeFlash.toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(earthPxX, originY, earthR + (1 - sim.telescopeFlash) * 24, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = `700 ${isCompact ? 11 : 12}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = "#93c5fd";
      ctx.textAlign = "center";
      ctx.fillText("EARTH", earthPxX, originY + earthR + 18);
      ctx.font = `600 ${isCompact ? 10 : 11}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = betaApparent > 1 ? "#f472b6" : "#67e8f9";
      ctx.fillText("SKY PLANE", earthPxX + 6 + colW * 0.5, stripTop - 8);
      ctx.restore();
    }
  };

  // src/ui.ts
  var LabUI = class {
    hudLayer;
    titleOverlay;
    conceptModal;
    glossaryModal;
    toastEl;
    toastTitle;
    toastMsg;
    valTrueSpeed;
    valAngle;
    valApparent;
    subApparent;
    valCompression;
    subCompression;
    angleSlider;
    sliderAngleReadout;
    btnBeta98;
    btnBeta99;
    btnLaunch;
    btnSlowMo;
    btnMute;
    missionBanner;
    missionTag;
    missionText;
    missionHint;
    scoreBadge;
    btnTutorialAction;
    toolButtons;
    toastTimeout = null;
    constructor(callbacks) {
      this.hudLayer = this.req("hud-layer");
      this.titleOverlay = this.req("title-overlay");
      this.conceptModal = this.req("concept-modal");
      this.glossaryModal = this.req("glossary-modal");
      this.toastEl = this.req("milestone-toast");
      this.toastTitle = this.req("toast-title");
      this.toastMsg = this.req("toast-msg");
      this.valTrueSpeed = this.req("val-true-speed");
      this.valAngle = this.req("val-angle");
      this.valApparent = this.req("val-apparent");
      this.subApparent = this.req("sub-apparent");
      this.valCompression = this.req("val-compression");
      this.subCompression = this.req("sub-compression");
      this.angleSlider = this.req("angle-slider");
      this.sliderAngleReadout = this.req("slider-angle-readout");
      this.btnBeta98 = this.req("btn-beta-98");
      this.btnBeta99 = this.req("btn-beta-99");
      this.btnLaunch = this.req("btn-launch");
      this.btnSlowMo = this.req("btn-slowmo");
      this.btnMute = this.req("btn-mute");
      this.missionBanner = this.req("mission-banner");
      this.missionTag = this.req("mission-tag");
      this.missionText = this.req("mission-text");
      this.missionHint = this.req("mission-hint");
      this.scoreBadge = this.req("score-badge");
      this.btnTutorialAction = this.req("btn-tutorial-action");
      this.toolButtons = {
        skyPlane: this.req("tool-skyPlane"),
        wavefrontRuler: this.req("tool-wavefrontRuler"),
        beamingMeter: this.req("tool-beamingMeter")
      };
      this.renderGlossary();
      this.req("btn-start-lab").addEventListener("click", () => callbacks.onStartLab());
      this.angleSlider.addEventListener("input", () => {
        callbacks.onAngleInput(parseFloat(this.angleSlider.value));
      });
      this.btnBeta98.addEventListener("click", () => callbacks.onBetaSelect(0.98));
      this.btnBeta99.addEventListener("click", () => callbacks.onBetaSelect(0.99));
      this.btnLaunch.addEventListener("click", () => callbacks.onLaunch());
      this.btnSlowMo.addEventListener("click", () => callbacks.onToggleSlowMo());
      this.btnMute.addEventListener("click", () => callbacks.onToggleMute());
      this.btnTutorialAction.addEventListener("click", () => callbacks.onTutorialAction());
      this.req("btn-glossary").addEventListener("click", () => callbacks.onOpenGlossary());
      this.req("btn-glossary-close").addEventListener("click", () => callbacks.onCloseGlossary());
      this.req("btn-concept-close").addEventListener("click", () => callbacks.onCloseConcept());
      for (const id of ["skyPlane", "wavefrontRuler", "beamingMeter"]) {
        this.toolButtons[id].addEventListener("click", () => callbacks.onToggleTool(id));
      }
      this.glossaryModal.addEventListener("click", (e) => {
        if (e.target === this.glossaryModal) callbacks.onCloseGlossary();
      });
    }
    req(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required UI element #${id}`);
      return el;
    }
    renderGlossary() {
      const container = this.req("glossary-list");
      container.innerHTML = "";
      for (const item of GLOSSARY_ITEMS) {
        const card = document.createElement("div");
        card.className = "glossary-entry";
        const termRow = document.createElement("div");
        termRow.className = "glossary-term";
        const termName = document.createElement("span");
        termName.textContent = item.term;
        termRow.appendChild(termName);
        if (item.symbol) {
          const sym = document.createElement("span");
          sym.className = "glossary-symbol";
          sym.textContent = item.symbol;
          termRow.appendChild(sym);
        }
        const def = document.createElement("div");
        def.className = "glossary-def";
        def.textContent = item.plainDefinition;
        const ex = document.createElement("div");
        ex.className = "glossary-ex";
        ex.textContent = `Example: ${item.example}`;
        card.appendChild(termRow);
        card.appendChild(def);
        card.appendChild(ex);
        container.appendChild(card);
      }
    }
    showTitle(hasSavedProgress) {
      this.titleOverlay.classList.remove("hidden");
      this.hudLayer.classList.add("hidden");
      const startBtn = this.req("btn-start-lab");
      startBtn.textContent = hasSavedProgress ? "CONTINUE LAB" : "START LAB";
    }
    showGameplay() {
      this.titleOverlay.classList.add("hidden");
      this.hudLayer.classList.remove("hidden");
    }
    updateTelemetry(metrics) {
      this.valTrueSpeed.textContent = `${metrics.beta.toFixed(2)}c`;
      this.valAngle.textContent = `${metrics.thetaDeg.toFixed(1)}\xB0`;
      this.sliderAngleReadout.textContent = `${metrics.thetaDeg.toFixed(1)}\xB0`;
      if (document.activeElement !== this.angleSlider) {
        this.angleSlider.value = metrics.thetaDeg.toFixed(1);
      }
      this.valApparent.textContent = `${metrics.betaApparent.toFixed(2)}c`;
      if (metrics.isSuperluminal) {
        this.valApparent.classList.add("superluminal");
        this.subApparent.textContent = "Superluminal Illusion!";
      } else {
        this.valApparent.classList.remove("superluminal");
        this.subApparent.textContent = "Subluminal (Normal)";
      }
      this.valCompression.textContent = `${metrics.compression.toFixed(1)}\xD7`;
      this.subCompression.textContent = `\u0394t_obs = ${metrics.timeFactor.toFixed(2)} \u0394t_emit`;
      this.btnBeta98.classList.toggle("active", Math.abs(metrics.beta - 0.98) < 4e-3);
      this.btnBeta99.classList.toggle("active", Math.abs(metrics.beta - 0.99) < 4e-3);
    }
    updateScore(score) {
      this.scoreBadge.textContent = `${score} PTS`;
    }
    updateSlowMo(isSlow) {
      this.btnSlowMo.classList.toggle("active", isSlow);
      this.btnSlowMo.textContent = isSlow ? "Slow-Mo: On" : "Slow-Mo";
    }
    updateMute(muted) {
      this.btnMute.textContent = muted ? "Audio: Off" : "Audio: On";
    }
    updateTools(unlocked, active) {
      const labels = {
        skyPlane: "Sky-Plane",
        wavefrontRuler: "VLBI Ruler",
        beamingMeter: "Beaming"
      };
      for (const id of ["skyPlane", "wavefrontRuler", "beamingMeter"]) {
        const btn = this.toolButtons[id];
        const isUnlocked = unlocked.has(id);
        const isActive = active.has(id);
        btn.classList.toggle("locked", !isUnlocked);
        btn.classList.toggle("active", isUnlocked && isActive);
        btn.textContent = isUnlocked ? labels[id] : `\u{1F512} ${labels[id]}`;
      }
    }
    showTutorialStep(stepIndex) {
      const step = TUTORIAL_STEPS[Math.min(stepIndex, TUTORIAL_STEPS.length - 1)];
      this.missionBanner.className = "mission-banner tutorial";
      this.missionTag.textContent = step.title;
      this.missionText.textContent = step.instruction;
      this.missionHint.textContent = step.hint;
      this.missionHint.className = "mission-hint";
      this.btnTutorialAction.classList.remove("hidden");
      this.btnTutorialAction.textContent = stepIndex >= TUTORIAL_STEPS.length - 1 ? "Finish Tutorial" : "Skip";
    }
    showMission(missionIndex, completedCount) {
      this.btnTutorialAction.classList.add("hidden");
      if (missionIndex >= MISSIONS.length) {
        this.missionBanner.className = "mission-banner complete";
        this.missionTag.textContent = `ALL ${MISSIONS.length} MISSIONS COMPLETE \xB7 FREE OBSERVATORY`;
        this.missionText.textContent = "Experiment freely! Compare 0.98c vs. 0.99c jets, toggle all observatory tools, and explore how light-cone geometry creates apparent superluminal motion.";
        this.missionHint.classList.add("hidden");
        return;
      }
      const m = MISSIONS[missionIndex];
      this.missionBanner.className = "mission-banner";
      this.missionTag.textContent = `${m.code} (${completedCount}/${MISSIONS.length}) \xB7 ${m.title}`;
      this.missionText.textContent = m.objective;
      this.missionHint.textContent = m.brief;
      this.missionHint.className = "mission-hint";
    }
    showMissionFeedback(message, isSuccess) {
      this.missionHint.textContent = message;
      this.missionHint.className = isSuccess ? "mission-hint success" : "mission-hint";
    }
    showConcept(card) {
      this.req("concept-tag").textContent = card.tag;
      this.req("concept-title").textContent = card.title;
      this.req("concept-summary").textContent = card.summary;
      this.req("concept-analogy").textContent = card.analogy;
      this.req("concept-formula-label").textContent = card.formulaLabel;
      this.req("concept-formula-text").textContent = card.formulaText;
      this.conceptModal.classList.remove("hidden");
    }
    hideConcept() {
      this.conceptModal.classList.add("hidden");
    }
    isConceptOpen() {
      return !this.conceptModal.classList.contains("hidden");
    }
    showGlossary() {
      this.glossaryModal.classList.remove("hidden");
    }
    hideGlossary() {
      this.glossaryModal.classList.add("hidden");
    }
    showToast(title, message) {
      this.toastTitle.textContent = title;
      this.toastMsg.textContent = message;
      this.toastEl.classList.add("visible");
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
      }
      this.toastTimeout = window.setTimeout(() => {
        this.toastEl.classList.remove("visible");
        this.toastTimeout = null;
      }, 3600);
    }
  };

  // src/main.ts
  var SAVE_KEY = "superluminal_jet_lab_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedMissions: [],
    unlockedTools: [],
    seenConcepts: [],
    tutorialDone: false,
    score: 0,
    bestApparent: 0
  };
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") {
      return {
        ...DEFAULT_SAVE,
        completedMissions: [],
        unlockedTools: [],
        seenConcepts: []
      };
    }
    const obj = raw;
    const validTools = /* @__PURE__ */ new Set(["skyPlane", "wavefrontRuler", "beamingMeter"]);
    const validConcepts = /* @__PURE__ */ new Set(["superluminal", "compression", "beaming", "peakAngle"]);
    return {
      schemaVersion: 1,
      completedMissions: Array.isArray(obj.completedMissions) ? obj.completedMissions.filter((n) => Number.isFinite(n)) : [],
      unlockedTools: Array.isArray(obj.unlockedTools) ? obj.unlockedTools.filter((t) => validTools.has(t)) : [],
      seenConcepts: Array.isArray(obj.seenConcepts) ? obj.seenConcepts.filter((c) => validConcepts.has(c)) : [],
      tutorialDone: Boolean(obj.tutorialDone),
      score: Number.isFinite(obj.score) ? Number(obj.score) : 0,
      bestApparent: Number.isFinite(obj.bestApparent) ? Number(obj.bestApparent) : 0
    };
  }
  var SuperluminalJetLabApp = class {
    canvas;
    renderer;
    sim;
    ui;
    audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: "superluminal_jet_lab_mute",
      defaultSfxMinGapMs: 55
    });
    screen = "title";
    save = hydrateSave(null);
    unlockedTools = /* @__PURE__ */ new Set();
    activeTools = /* @__PURE__ */ new Set();
    seenConcepts = /* @__PURE__ */ new Set();
    tutorialStep = 0;
    missionIndex = 0;
    isSlowMo = false;
    isDraggingJet = false;
    audioLoaded = false;
    bgmStarted = false;
    lastAngleTickDeg = 60;
    lastRafTime = 0;
    rafId = 0;
    constructor() {
      const canvas = document.getElementById("lab-canvas");
      if (!canvas) throw new Error("Missing #lab-canvas");
      this.canvas = canvas;
      this.renderer = new LabRenderer(canvas);
      this.sim = new JetSimulation({
        onWavefrontArrive: () => {
          this.playSfxSafe("ping", 0.45);
          if (this.screen === "playing" && !this.save.tutorialDone && this.tutorialStep === 1) {
            this.tutorialStep = 2;
            this.ui.showTutorialStep(2);
            this.maybeTriggerConcept("superluminal");
          }
        },
        onBlobEvaluated: (blob, metrics) => {
          this.handleBlobEvaluated(blob, metrics);
        }
      });
      this.ui = new LabUI({
        onStartLab: () => this.startLab(),
        onAngleInput: (deg) => this.handleAngleChange(deg),
        onBetaSelect: (beta) => this.handleBetaChange(beta),
        onLaunch: () => this.launchBlob(),
        onToggleSlowMo: () => this.toggleSlowMo(),
        onToggleTool: (tool) => this.toggleTool(tool),
        onToggleMute: () => this.toggleMute(),
        onTutorialAction: () => this.finishTutorial(),
        onOpenGlossary: () => {
          this.playSfxSafe("click", 0.5);
          this.ui.showGlossary();
        },
        onCloseGlossary: () => {
          this.playSfxSafe("click", 0.4);
          this.ui.hideGlossary();
        },
        onCloseConcept: () => {
          this.playSfxSafe("click", 0.5);
          this.ui.hideConcept();
        }
      });
      this.bindInputEvents();
      this.exposeWindowHandle();
    }
    async init() {
      try {
        await document.fonts.ready;
      } catch {
      }
      try {
        const raw = await loadState(SAVE_KEY, null);
        this.save = hydrateSave(raw);
      } catch {
        this.save = hydrateSave(null);
      }
      this.unlockedTools = new Set(this.save.unlockedTools);
      this.activeTools = new Set(this.save.unlockedTools);
      this.seenConcepts = new Set(this.save.seenConcepts);
      this.missionIndex = this.computeNextMissionIndex();
      registerAutoSave(() => ({ [SAVE_KEY]: this.buildSaveSnapshot() }), {
        intervalMs: 12e3
      });
      this.renderer.resize();
      window.addEventListener("resize", () => this.renderer.resize());
      this.audio.load({
        bgm: "assets/audio/ambient_space_lab.mp3",
        launch: "assets/audio/launch.wav",
        ping: "assets/audio/wavefront_ping.wav",
        tick: "assets/audio/angle_tick.wav",
        milestone: "assets/audio/milestone.wav",
        hint: "assets/audio/hint.wav",
        click: "assets/audio/ui_click.wav"
      }).then(() => {
        this.audioLoaded = true;
        if (this.screen === "playing" && !this.bgmStarted) {
          this.startBgmIfReady();
        }
      }).catch(() => {
      });
      this.ui.updateMute(this.audio.isMuted());
      this.ui.updateScore(this.save.score);
      this.ui.updateTools(this.unlockedTools, this.activeTools);
      this.ui.showTitle(this.save.completedMissions.length > 0 || this.save.tutorialDone);
      this.sim.setAngle(22);
      this.sim.launchBlob(true);
      this.lastRafTime = performance.now();
      this.loop(this.lastRafTime);
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        completedMissions: [...this.save.completedMissions],
        unlockedTools: [...this.unlockedTools],
        seenConcepts: [...this.seenConcepts],
        tutorialDone: this.save.tutorialDone,
        score: this.save.score,
        bestApparent: this.save.bestApparent
      };
    }
    persistSave() {
      saveState(SAVE_KEY, this.buildSaveSnapshot()).catch(() => {
      });
    }
    computeNextMissionIndex() {
      for (let i = 0; i < MISSIONS.length; i++) {
        if (!this.save.completedMissions.includes(MISSIONS[i].id)) {
          return i;
        }
      }
      return MISSIONS.length;
    }
    unlockAndStartAudio() {
      this.audio.unlock();
      this.startBgmIfReady();
    }
    startBgmIfReady() {
      if (this.bgmStarted || !this.audioLoaded) return;
      this.bgmStarted = true;
      this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
    }
    playSfxSafe(key, volume = 0.7) {
      if (!this.audioLoaded) return;
      this.audio.playSfx(key, { volume });
    }
    startLab() {
      this.unlockAndStartAudio();
      this.playSfxSafe("click", 0.65);
      this.screen = "playing";
      this.sim.clearActiveRun();
      this.sim.setBeta(0.98);
      this.sim.setAngle(this.save.tutorialDone ? 60 : 65);
      this.lastAngleTickDeg = this.sim.thetaDeg;
      this.ui.showGameplay();
      this.renderer.resize();
      this.ui.updateTelemetry(this.sim.getMetrics());
      this.ui.updateTools(this.unlockedTools, this.activeTools);
      this.ui.updateScore(this.save.score);
      if (!this.save.tutorialDone) {
        this.tutorialStep = 0;
        this.ui.showTutorialStep(0);
      } else {
        this.ui.showMission(this.missionIndex, this.save.completedMissions.length);
      }
    }
    handleAngleChange(deg) {
      const clamped = clampAngle(deg);
      this.sim.setAngle(clamped);
      const metrics = this.sim.getMetrics();
      this.ui.updateTelemetry(metrics);
      if (Math.abs(clamped - this.lastAngleTickDeg) >= 3.5) {
        this.lastAngleTickDeg = clamped;
        this.playSfxSafe("tick", 0.32);
      }
      if (this.screen === "playing" && !this.save.tutorialDone && this.tutorialStep === 0 && clamped <= 45) {
        this.tutorialStep = 1;
        this.ui.showTutorialStep(1);
      }
    }
    handleBetaChange(beta) {
      this.unlockAndStartAudio();
      this.playSfxSafe("click", 0.55);
      this.sim.setBeta(beta);
      this.ui.updateTelemetry(this.sim.getMetrics());
    }
    launchBlob() {
      if (this.screen !== "playing") return;
      this.unlockAndStartAudio();
      this.playSfxSafe("launch", 0.72);
      this.sim.launchBlob(false);
      const metrics = this.sim.getMetrics();
      if (metrics.betaApparent > this.save.bestApparent) {
        this.save.bestApparent = Math.round(metrics.betaApparent * 100) / 100;
      }
      if (metrics.thetaDeg <= 22 && this.save.tutorialDone) {
        this.maybeTriggerConcept("beaming");
      }
    }
    handleBlobEvaluated(_blob, metrics) {
      if (this.screen !== "playing") return;
      if (metrics.isSuperluminal) {
        this.maybeTriggerConcept("superluminal");
      }
      if (metrics.compression >= 3 && this.save.tutorialDone) {
        this.maybeTriggerConcept("compression");
      }
      if (!this.save.tutorialDone) {
        return;
      }
      if (this.missionIndex >= MISSIONS.length) {
        return;
      }
      const mission = MISSIONS[this.missionIndex];
      const check = evaluateMission(mission, metrics);
      if (check.passed) {
        this.completeMission(mission.id, check.hint);
      } else {
        this.playSfxSafe("hint", 0.5);
        this.ui.showMissionFeedback(check.hint, false);
      }
    }
    completeMission(missionId, successMsg) {
      const mission = MISSIONS.find((m) => m.id === missionId);
      if (!mission) return;
      if (!this.save.completedMissions.includes(missionId)) {
        this.save.completedMissions.push(missionId);
        this.save.score += mission.rewardPoints;
      }
      if (mission.unlockTool && !this.unlockedTools.has(mission.unlockTool)) {
        this.unlockedTools.add(mission.unlockTool);
        this.activeTools.add(mission.unlockTool);
      }
      this.playSfxSafe("milestone", 0.78);
      this.ui.updateScore(this.save.score);
      this.ui.updateTools(this.unlockedTools, this.activeTools);
      this.ui.showMissionFeedback(successMsg, true);
      this.ui.showToast(`${mission.code} COMPLETE (+${mission.rewardPoints} PTS)`, `Unlocked: ${mission.unlockLabel}`);
      this.missionIndex = this.computeNextMissionIndex();
      this.persistSave();
      window.setTimeout(() => {
        if (this.screen === "playing" && this.save.tutorialDone) {
          this.ui.showMission(this.missionIndex, this.save.completedMissions.length);
          if (this.missionIndex === 3) {
            this.maybeTriggerConcept("peakAngle");
          }
        }
      }, 2400);
    }
    finishTutorial() {
      this.unlockAndStartAudio();
      this.playSfxSafe("milestone", 0.65);
      this.save.tutorialDone = true;
      this.tutorialStep = 3;
      this.ui.showMission(this.missionIndex, this.save.completedMissions.length);
      this.ui.showToast("TUTORIAL COMPLETE", "Research Mission 01 Ready!");
      this.persistSave();
    }
    maybeTriggerConcept(id) {
      if (this.seenConcepts.has(id) || this.ui.isConceptOpen()) return;
      const card = CONCEPT_CARDS[id];
      if (!card) return;
      this.seenConcepts.add(id);
      this.ui.showConcept(card);
      this.persistSave();
    }
    toggleSlowMo() {
      this.playSfxSafe("click", 0.5);
      this.isSlowMo = !this.isSlowMo;
      this.sim.timeScale = this.isSlowMo ? 0.3 : 0.72;
      this.ui.updateSlowMo(this.isSlowMo);
    }
    toggleTool(tool) {
      if (!this.unlockedTools.has(tool)) {
        this.playSfxSafe("hint", 0.4);
        this.ui.showToast("TOOL LOCKED", "Complete Research Missions to unlock this observatory tool.");
        return;
      }
      this.playSfxSafe("click", 0.55);
      if (this.activeTools.has(tool)) {
        this.activeTools.delete(tool);
      } else {
        this.activeTools.add(tool);
      }
      this.ui.updateTools(this.unlockedTools, this.activeTools);
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      this.ui.updateMute(muted);
    }
    bindInputEvents() {
      const updateAngleFromPointer = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        const px = clientX - rect.left;
        const py = clientY - rect.top;
        const world = this.renderer.screenToWorld(px, py);
        const rad = Math.atan2(world.y, Math.max(1e-3, world.x));
        const deg = rad * 180 / Math.PI;
        this.handleAngleChange(Math.round(deg * 2) / 2);
      };
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        this.unlockAndStartAudio();
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const t = this.renderer.transform;
        const distToHandle = Math.hypot(px - t.handlePxX, py - t.handlePxY);
        const distToOrigin = Math.hypot(px - t.originX, py - t.originY);
        if (distToHandle < 64 || distToOrigin > 24 && distToOrigin < t.scale * 3.2 && px > t.originX - 20) {
          this.isDraggingJet = true;
          this.canvas.classList.add("dragging");
          this.canvas.setPointerCapture(e.pointerId);
          updateAngleFromPointer(e.clientX, e.clientY);
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.isDraggingJet) return;
        updateAngleFromPointer(e.clientX, e.clientY);
      });
      const endDrag = (e) => {
        if (!this.isDraggingJet) return;
        this.isDraggingJet = false;
        this.canvas.classList.remove("dragging");
        try {
          this.canvas.releasePointerCapture(e.pointerId);
        } catch {
        }
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title") {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            this.startLab();
          }
          return;
        }
        if (this.screen !== "playing") return;
        if (e.code === "Space" || e.code === "Enter") {
          if (this.ui.isConceptOpen()) {
            e.preventDefault();
            this.ui.hideConcept();
            return;
          }
          if (document.activeElement?.tagName !== "BUTTON") {
            e.preventDefault();
            this.launchBlob();
          }
        } else if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "ArrowLeft" || e.code === "KeyA") {
          e.preventDefault();
          this.handleAngleChange(this.sim.thetaDeg + 1.5);
        } else if (e.code === "ArrowDown" || e.code === "KeyS" || e.code === "ArrowRight" || e.code === "KeyD") {
          e.preventDefault();
          this.handleAngleChange(this.sim.thetaDeg - 1.5);
        } else if (e.code === "KeyM") {
          this.toggleMute();
        } else if (e.code === "KeyG") {
          this.ui.showGlossary();
        } else if (e.code === "Escape") {
          this.ui.hideGlossary();
          this.ui.hideConcept();
        }
      });
    }
    loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastRafTime) / 1e3));
      this.lastRafTime = now;
      this.sim.step(dt, this.screen === "title");
      this.renderer.render(
        this.sim,
        this.activeTools,
        this.isDraggingJet,
        this.screen === "playing" && !this.save.tutorialDone && this.tutorialStep === 0
      );
      this.rafId = window.requestAnimationFrame(this.loop);
    };
    exposeWindowHandle() {
      const app2 = this;
      window.game = {
        get state() {
          const m = app2.sim.getMetrics();
          return {
            screen: app2.screen,
            score: app2.save.score,
            lives: 3,
            thetaDeg: Number(m.thetaDeg.toFixed(2)),
            beta: m.beta,
            apparentSpeed: Number(m.betaApparent.toFixed(3)),
            compression: Number(m.compression.toFixed(3)),
            missionIndex: app2.missionIndex,
            completedMissions: [...app2.save.completedMissions],
            tutorialStep: app2.tutorialStep,
            tutorialDone: app2.save.tutorialDone,
            activeBlobs: app2.sim.blobs.length,
            activeWavefronts: app2.sim.wavefronts.length,
            unlockedTools: [...app2.unlockedTools],
            player: {
              x: 0,
              y: 0,
              angleDeg: Number(m.thetaDeg.toFixed(2)),
              beta: m.beta
            }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            app2.sim.step(stepDt, app2.screen === "title");
          }
          app2.renderer.render(
            app2.sim,
            app2.activeTools,
            app2.isDraggingJet,
            app2.screen === "playing" && !app2.save.tutorialDone && app2.tutorialStep === 0
          );
        },
        pause() {
          app2.sim.paused = true;
        },
        resume() {
          app2.sim.paused = false;
        },
        startLab() {
          app2.startLab();
        },
        launchBlob() {
          app2.launchBlob();
        },
        setAngle(deg) {
          app2.handleAngleChange(deg);
        },
        setBeta(beta) {
          app2.handleBetaChange(beta);
        }
      };
    }
    dispose() {
      if (this.rafId) window.cancelAnimationFrame(this.rafId);
      this.audio.dispose();
    }
  };
  var app = new SuperluminalJetLabApp();
  app.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9jb250ZW50LnRzIiwgIi4uL3NyYy9waHlzaWNzLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IENvbmNlcHRDYXJkLCBHbG9zc2FyeUl0ZW0sIE1pc3Npb25EZWYsIFR1dG9yaWFsU3RlcCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6IDAsXG4gICAgdGl0bGU6ICdTdGVwIDEgb2YgMyBcdTAwQjcgQWltIHRoZSBRdWFzYXIgSmV0JyxcbiAgICBpbnN0cnVjdGlvbjpcbiAgICAgICdEcmFnIHRoZSBnbG93aW5nIGFtYmVyIGpldCBhcnJvdyBvbiB0aGUgbGVmdFx1MjAxNG9yIHNsaWRlIHRoZSBWaWV3aW5nIEFuZ2xlIGNvbnRyb2xcdTIwMTR0byB0aWx0IHRoZSBqZXQgYmVsb3cgNDVcdTAwQjAgdG93YXJkIEVhcnRoLicsXG4gICAgaGludDogJ1NtYWxsZXIgYW5nbGUgXHUwM0I4IHBvaW50cyB0aGUgamV0IG1vcmUgZGlyZWN0bHkgdG93YXJkIEVhcnRoXHUyMDE5cyB0ZWxlc2NvcGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAxLFxuICAgIHRpdGxlOiAnU3RlcCAyIG9mIDMgXHUwMEI3IExhdW5jaCBhIFBsYXNtYSBCbG9iJyxcbiAgICBpbnN0cnVjdGlvbjpcbiAgICAgICdQcmVzcyBMQVVOQ0ggQkxPQiAob3IgU3BhY2ViYXIpIHRvIGZpcmUgYSAwLjk4YyBwbGFzbWEga25vdCBhbmQgd2F0Y2ggaXRzIGNpcmN1bGFyIGxpZ2h0IHdhdmVmcm9udHMgZXhwYW5kIGF0IGxpZ2h0IHNwZWVkICgxLjAwYykuJyxcbiAgICBoaW50OiAnTm90aWNlIGhvdyB0aGUgcGxhc21hIGJsb2IgTkVWRVIgb3ZlcnRha2VzIGl0cyBvd24gbGlnaHQgcmluZ3MhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIHRpdGxlOiAnU3RlcCAzIG9mIDMgXHUwMEI3IE9ic2VydmUgdGhlIElsbHVzaW9uJyxcbiAgICBpbnN0cnVjdGlvbjpcbiAgICAgICdXYXRjaCB0aGUgd2F2ZWZyb250cyBoaXQgdGhlIEVhcnRoIFRlbGVzY29wZSBvbiB0aGUgcmlnaHQuIEJlY2F1c2UgdGhlIGJsb2IgY2hhc2VzIGl0cyBvd24gbGlnaHQsIGxhdGVyIGZsYXNoZXMgYXJyaXZlIGNsb3NlbHkgYmVoaW5kIGVhcmxpZXIgb25lc1x1MjAxNG1ha2luZyBzaWRld2F5cyBtb3Rpb24gbG9vayBmYXN0ZXIgdGhhbiBsaWdodCEnLFxuICAgIGhpbnQ6ICdDbGljayBGSU5JU0ggVFVUT1JJQUwgdG8gYmVnaW4geW91ciBmaXJzdCBPYnNlcnZhdG9yeSBSZXNlYXJjaCBNaXNzaW9uLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgTUlTU0lPTlM6IE1pc3Npb25EZWZbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIGNvZGU6ICdNSVNTSU9OIDAxJyxcbiAgICB0aXRsZTogJ1BlcnBlbmRpY3VsYXIgQmFzZWxpbmUnLFxuICAgIG9iamVjdGl2ZTogJ1NldCBhbmdsZSBcdTAzQjggYmV0d2VlbiA4Mlx1MDBCMCBhbmQgOTBcdTAwQjAgYXQgMC45OGMsIHRoZW4gbGF1bmNoIGEgYmxvYi4nLFxuICAgIGJyaWVmOlxuICAgICAgJ0ZpcnN0LCBlc3RhYmxpc2ggYSBjb250cm9sIG1lYXN1cmVtZW50ISBXaGVuIGEgamV0IG1vdmVzIHN0cmFpZ2h0IHNpZGV3YXlzIGFjcm9zcyB0aGUgc2t5IChuZWFyIDkwXHUwMEIwKSwgbGlnaHQgZnJvbSBldmVyeSBwb2ludCB0cmF2ZWxzIG5lYXJseSB0aGUgc2FtZSBkaXN0YW5jZSB0byBFYXJ0aFx1MjAxNHNvIG5vIHN1cGVybHVtaW5hbCBpbGx1c2lvbiBvY2N1cnMuJyxcbiAgICByZXF1aXJlZEJldGE6IDAuOTgsXG4gICAgdGFyZ2V0QW5nbGVSYW5nZTogWzgyLCA5MF0sXG4gICAgdW5sb2NrVG9vbDogJ3NreVBsYW5lJyxcbiAgICB1bmxvY2tMYWJlbDogJ1NreS1QbGFuZSBQcm9qZWN0aW9uJyxcbiAgICByZXdhcmRQb2ludHM6IDE1MCxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIGNvZGU6ICdNSVNTSU9OIDAyJyxcbiAgICB0aXRsZTogJ0JyZWFraW5nIHRoZSAyLjVjIElsbHVzaW9uJyxcbiAgICBvYmplY3RpdmU6ICdUaWx0IHRoZSAwLjk4YyBqZXQgdG8gcmVhY2ggMi41Y1x1MjAxMzMuNmMgYXBwYXJlbnQgc3BlZWQsIHRoZW4gbGF1bmNoLicsXG4gICAgYnJpZWY6XG4gICAgICAnQWltIHRoZSBqZXQgY2xvc2VyIHRvIEVhcnRoIHNvIHRoZSBwbGFzbWEgY2hhc2VzIGl0cyBvd24gZW1pdHRlZCBsaWdodC4gV2F0Y2ggdGhlIHdhdmVmcm9udCByaW5ncyBidW5jaCB1cCBvbiB0aGUgcmlnaHQgc2lkZSEnLFxuICAgIHJlcXVpcmVkQmV0YTogMC45OCxcbiAgICB0YXJnZXRBcHBhcmVudFJhbmdlOiBbMi41LCAzLjZdLFxuICAgIHVubG9ja1Rvb2w6ICd3YXZlZnJvbnRSdWxlcicsXG4gICAgdW5sb2NrTGFiZWw6ICdWTEJJIFdhdmVmcm9udCBSdWxlcicsXG4gICAgcmV3YXJkUG9pbnRzOiAyNTAsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBjb2RlOiAnTUlTU0lPTiAwMycsXG4gICAgdGl0bGU6ICdUaGUgNS4wYyBRdWFzYXIgSWxsdXNpb24nLFxuICAgIG9iamVjdGl2ZTogJ1N3aXRjaCB0byAwLjk5YyBhbmQgdHVuZSBcdTAzQjggdG8gbWF0Y2ggNS4wYyBhcHBhcmVudCBzcGVlZCAoNC43Y1x1MjAxMzUuM2MpLicsXG4gICAgYnJpZWY6XG4gICAgICAnUmVhbCByYWRpbyBvYnNlcnZhdG9yaWVzIHJlZ3VsYXJseSBjbG9jayBxdWFzYXIgcGxhc21hIGJsb2JzIHNsaWRpbmcgc2lkZXdheXMgYXQgNVx1MDBENyBsaWdodCBzcGVlZCEgU3dpdGNoIHRvIDAuOTljIGFuZCBmaW5kIHRoZSBleGFjdCBnZW9tZXRyeSB0aGF0IHJlY3JlYXRlcyBhIDUuMGMgbWVhc3VyZW1lbnQuJyxcbiAgICByZXF1aXJlZEJldGE6IDAuOTksXG4gICAgdGFyZ2V0QXBwYXJlbnRSYW5nZTogWzQuNywgNS4zXSxcbiAgICB1bmxvY2tUb29sOiAnYmVhbWluZ01ldGVyJyxcbiAgICB1bmxvY2tMYWJlbDogJ1JlbGF0aXZpc3RpYyBCZWFtaW5nIE1ldGVyJyxcbiAgICByZXdhcmRQb2ludHM6IDM1MCxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIGNvZGU6ICdNSVNTSU9OIDA0JyxcbiAgICB0aXRsZTogJ1BlYWsgR2VvbWV0cnkgQW5nbGUnLFxuICAgIG9iamVjdGl2ZTogJ0F0IDAuOThjLCBsb2NhdGUgdGhlIHBlYWsgYXBwYXJlbnQgc3BlZWQgYW5nbGUgKDEwLjVcdTAwQjBcdTIwMTMxMy41XHUwMEIwKS4nLFxuICAgIGJyaWVmOlxuICAgICAgJ1BvaW50aW5nIGNsb3NlciB0byBFYXJ0aCBjb21wcmVzc2VzIHRpbWUgbW9yZSwgeWV0IHBvaW50aW5nIHN0cmFpZ2h0IGF0IDBcdTAwQjAgbGVhdmVzIHplcm8gc2lkZXdheXMgbW90aW9uISBGaW5kIHRoZSBzd2VldC1zcG90IGFuZ2xlIHdoZXJlIDAuOThjIHBlYWtzIG5lYXIgNC45MmMuJyxcbiAgICByZXF1aXJlZEJldGE6IDAuOTgsXG4gICAgdGFyZ2V0QW5nbGVSYW5nZTogWzEwLjUsIDEzLjVdLFxuICAgIHVubG9ja0xhYmVsOiAnUmVsYXRpdmlzdGljIEFuYWx5c3QgUmFuaycsXG4gICAgcmV3YXJkUG9pbnRzOiA0MDAsXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBjb2RlOiAnTUlTU0lPTiAwNScsXG4gICAgdGl0bGU6ICdTcGVlZCBMaW1pdCBWZXJpZmljYXRpb24nLFxuICAgIG9iamVjdGl2ZTogJ0xhdW5jaCBhIDAuOTljIGpldCBhdCAxMFx1MDBCMFx1MjAxMzEyXHUwMEIwICg+Ni41YyBhcHBhcmVudCkgYW5kIHZlcmlmeSB2IDwgMS4wMGMuJyxcbiAgICBicmllZjpcbiAgICAgICdQdXNoIHRoZSBvcHRpY2FsIGlsbHVzaW9uIHRvIG5lYXJseSA3XHUwMEQ3IGxpZ2h0IHNwZWVkISBPYnNlcnZlIHRoZSBsaXZlIGxpZ2h0LWNvbmUgcmluZ3MgdG8gY29uZmlybSB0aGUgcGxhc21hIGJsb2Igc3RheXMgc3RyaWN0bHkgaW5zaWRlIGV2ZXJ5IHBob3RvbiByaW5nIGl0IGVtaXRzLicsXG4gICAgcmVxdWlyZWRCZXRhOiAwLjk5LFxuICAgIHRhcmdldEFuZ2xlUmFuZ2U6IFsxMCwgMTJdLFxuICAgIHRhcmdldEFwcGFyZW50UmFuZ2U6IFs2LjQsIDcuMl0sXG4gICAgcmVxdWlyZVRydWVTdWJsdW1pbmFsQ2hlY2s6IHRydWUsXG4gICAgdW5sb2NrTGFiZWw6ICdPcGVuIE9ic2VydmF0b3J5IFNhbmRib3gnLFxuICAgIHJld2FyZFBvaW50czogNTAwLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfQ0FSRFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRDYXJkPiA9IHtcbiAgc3VwZXJsdW1pbmFsOiB7XG4gICAgaWQ6ICdzdXBlcmx1bWluYWwnLFxuICAgIHRpdGxlOiAnQXBwYXJlbnQgU3VwZXJsdW1pbmFsIE1vdGlvbicsXG4gICAgdGFnOiAnT1BUSUNBTCBJTExVU0lPTiBESVNDT1ZFUkVEJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1lvdXIgdGVsZXNjb3BlIGp1c3QgY2xvY2tlZCB0aGUgcGxhc21hIGJsb2IgbW92aW5nIGZhc3RlciB0aGFuIDEuMDBjIGFjcm9zcyB0aGUgc2t5XHUyMDE0ZXZlbiB0aG91Z2ggdGhlIGJsb2IgaXRzZWxmIG5ldmVyIGV4Y2VlZGVkIDAuOThjXHUyMDEzMC45OWMhJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0V2ZXJ5ZGF5IGFuYWxvZ3k6IElmIGEgZnJpZW5kIHNwcmludHMgbmVhcmx5IHN0cmFpZ2h0IHRvd2FyZCB5b3Ugd2hpbGUgY2xhcHBpbmcgZXZlcnkgMSBzZWNvbmQsIGVhY2ggY2xhcCBzdGFydHMgY2xvc2VyIHRvIHlvdXIgZWFycywgc28gdGhlIGNsYXBzIHJlYWNoIHlvdSBtdWNoIGZhc3RlciB0aGFuIG9uY2UgcGVyIHNlY29uZC4nLFxuICAgIGZvcm11bGFMYWJlbDogJ0FwcGFyZW50IFNreSBTcGVlZCBGb3JtdWxhJyxcbiAgICBmb3JtdWxhVGV4dDogJ1x1MDNCMl9hcHAgPSAoXHUwM0IyIFx1MDBCNyBzaW4gXHUwM0I4KSAvICgxIFx1MjIxMiBcdTAzQjIgXHUwMEI3IGNvcyBcdTAzQjgpJyxcbiAgfSxcbiAgY29tcHJlc3Npb246IHtcbiAgICBpZDogJ2NvbXByZXNzaW9uJyxcbiAgICB0aXRsZTogJ0xpZ2h0LVRyYXZlbCBUaW1lIENvbXByZXNzaW9uJyxcbiAgICB0YWc6ICdHRU9NRVRSWSBNRUNIQU5JU00nLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQmVjYXVzZSB0aGUgYmxvYiBtb3ZlcyBhbG1vc3QgYXMgZmFzdCBhcyB0aGUgbGlnaHQgaXQgZW1pdHMsIGl0IHJpZGVzIHJpZ2h0IGJlaGluZCBpdHMgb3duIGVhcmxpZXIgbGlnaHQgcmluZ3MuIExhdGVyIGZsYXNoZXMgaGF2ZSBhIG11Y2ggc2hvcnRlciB0cmlwIHRvIEVhcnRoLCBzcXVpc2hpbmcgdGhlIGFycml2YWwgdGltZSBcdTAzOTR0X29icy4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnRGl2aWRpbmcgbm9ybWFsIHNpZGV3YXlzIGRpc3RhbmNlIGJ5IGEgbXVjaCBzbWFsbGVyIGFycml2YWwgdGltZSBtYWtlcyB0aGUgY2FsY3VsYXRlZCBzcGVlZCBza3lyb2NrZXRcdTIwMTRwdXJlIGdlb21ldHJ5LCB6ZXJvIGJyb2tlbiBwaHlzaWNzIScsXG4gICAgZm9ybXVsYUxhYmVsOiAnT2JzZXJ2ZWQgVGltZSBJbnRlcnZhbCcsXG4gICAgZm9ybXVsYVRleHQ6ICdcdTAzOTR0X29icyA9IFx1MDM5NHRfZW1pdCBcdTAwQjcgKDEgXHUyMjEyIFx1MDNCMiBcdTAwQjcgY29zIFx1MDNCOCknLFxuICB9LFxuICBiZWFtaW5nOiB7XG4gICAgaWQ6ICdiZWFtaW5nJyxcbiAgICB0aXRsZTogJ1JlbGF0aXZpc3RpYyBCZWFtaW5nIChIZWFkbGlnaHQgRWZmZWN0KScsXG4gICAgdGFnOiAnQVNUUk9QSFlTSUNTIFdPUktGTE9XJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1doZW4gYSBwbGFzbWEgamV0IHBvaW50cyBuZWFybHkgc3RyYWlnaHQgdG93YXJkIEVhcnRoLCByZWxhdGl2aXR5IGNvbmNlbnRyYXRlcyBpdHMgbGlnaHQgaW50byBhIGJyaWdodCBmb3J3YXJkIGJlYW1cdTIwMTRsaWtlIGEgY29zbWljIHNlYXJjaGxpZ2h0IGFpbWVkIHJpZ2h0IGF0IG91ciB0ZWxlc2NvcGVzLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdUaGF0IGlzIHdoeSBFYXJ0aFx1MjAxOXMgb2JzZXJ2YXRvcmllcyBkaXNwcm9wb3J0aW9uYXRlbHkgc3BvdCBqZXRzIGFpbWVkIG5lYXJseSBhdCB1cywgbWFraW5nIHN1cGVybHVtaW5hbCBpbGx1c2lvbnMgc3VycHJpc2luZ2x5IGNvbW1vbiBpbiBxdWFzYXIgc3VydmV5cyEnLFxuICAgIGZvcm11bGFMYWJlbDogJ0RvcHBsZXIgQnJpZ2h0bmVzcyBCb29zdCcsXG4gICAgZm9ybXVsYVRleHQ6ICdCb29zdCBcdTIyMUQgXHUwM0I0XHUwMEIzLCAgd2hlcmUgXHUwM0I0ID0gMSAvIFtcdTAzQjMgXHUwMEI3ICgxIFx1MjIxMiBcdTAzQjIgXHUwMEI3IGNvcyBcdTAzQjgpXScsXG4gIH0sXG4gIHBlYWtBbmdsZToge1xuICAgIGlkOiAncGVha0FuZ2xlJyxcbiAgICB0aXRsZTogJ1RoZSBQZWFrIEFwcGFyZW50IFNwZWVkIFRyYWRlLU9mZicsXG4gICAgdGFnOiAnVFJJR09OT01FVFJZIElOU0lHSFQnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnVHdvIGNvbXBldGluZyBlZmZlY3RzIGZpZ2h0IGFzIFx1MDNCOCBzaHJpbmtzOiB0aW1lIGNvbXByZXNzaW9uICgxIFx1MjIxMiBcdTAzQjIgY29zIFx1MDNCOCkgZ2V0cyBzdHJvbmdlciwgYnV0IHRoZSBzaWRld2F5cyBza3kgcHJvamVjdGlvbiAoc2luIFx1MDNCOCkgZ2V0cyBzbWFsbGVyLiBUaGV5IHBlYWsgYXQgY29zIFx1MDNCOCA9IFx1MDNCMiEnLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnRm9yIGEgMC45OGMgamV0LCBhcmNjb3MoMC45OCkgXHUyMjQ4IDExLjVcdTAwQjAsIHByb2R1Y2luZyBhIG1heGltdW0gYXBwYXJlbnQgc3BlZWQgb2YgfjQuOTJjLiBUaWx0IGV2ZW4gY2xvc2VyIHRvIDBcdTAwQjAgYW5kIHNpZGV3YXlzIG1vdGlvbiBkcm9wcyBiYWNrIHRvd2FyZCB6ZXJvLicsXG4gICAgZm9ybXVsYUxhYmVsOiAnQ3JpdGljYWwgUGVhayBBbmdsZScsXG4gICAgZm9ybXVsYVRleHQ6ICdcdTAzQjhfcGVhayA9IGFyY2NvcyhcdTAzQjIpICAgXHUyMTkyICAgXHUwM0IyX2FwcCxtYXggPSBcdTAzQjIgXHUwMEI3IFx1MDNCMycsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfSVRFTVM6IEdsb3NzYXJ5SXRlbVtdID0gW1xuICB7XG4gICAgdGVybTogJ1F1YXNhcicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0FuIHVsdHJhLWJyaWdodCBnYWxhY3RpYyBjb3JlIHBvd2VyZWQgYnkgYSBzdXBlcm1hc3NpdmUgYmxhY2sgaG9sZSBmZWVkaW5nIG9uIHN3aXJsaW5nIGdhcy4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnUXVhc2FycyBjYW4gb3V0c2hpbmUgZW50aXJlIGdhbGF4aWVzIG9mIGh1bmRyZWRzIG9mIGJpbGxpb25zIG9mIHN0YXJzIGZyb20gYWNyb3NzIHRoZSB1bml2ZXJzZS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1JlbGF0aXZpc3RpYyBKZXQnLFxuICAgIHN5bWJvbDogJ3YgXHUyMjQ4IDAuOThjXHUyMDEzMC45OWMnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIG5hcnJvdyBiZWFtIG9mIGdsb3dpbmcgcGxhc21hIHNob3Qgb3V0d2FyZCBmcm9tIG5lYXIgYSBibGFjayBob2xlIGF0IG5lYXJseSB0aGUgc3BlZWQgb2YgbGlnaHQuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ01hZ25ldGljIGZpZWxkcyB0d2lzdCBhcm91bmQgdGhlIHNwaW5uaW5nIGJsYWNrIGhvbGUgYW5kIGZsaW5nIHBsYXNtYSBibG9icyBvdXR3YXJkIGxpa2UgYSBjb3NtaWMgc2xpbmdzaG90LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnU3BlZWQgb2YgTGlnaHQnLFxuICAgIHN5bWJvbDogJ2MnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgdW5pdmVyc2FsIHNwZWVkIGxpbWl0OiBhYm91dCAzMDAsMDAwIGtpbG9tZXRlcnMgcGVyIHNlY29uZCAoMTg2LDAwMCBtaWxlcyBwZXIgc2Vjb25kKS4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnTm8gbWF0dGVyIG9yIHBsYXNtYSBibG9iIGNhbiBldmVyIHRyYXZlbCBmYXN0ZXIgdGhhbiAxLjAwYyB0aHJvdWdoIHNwYWNlXHUyMDE0bm90aWNlIGV2ZXJ5IGJsb2Igc3RheXMgaW5zaWRlIGl0cyBvd24gbGlnaHQgY2lyY2xlcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0FwcGFyZW50IFNreSBTcGVlZCcsXG4gICAgc3ltYm9sOiAnXHUwM0IyX2FwcCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0hvdyBmYXN0IGEgYmxvYiBsb29rcyBsaWtlIGl0IGlzIHNsaWRpbmcgc2lkZXdheXMgYWNyb3NzIHRoZSBza3kgd2hlbiBtZWFzdXJlZCBieSBhbiBFYXJ0aCB0ZWxlc2NvcGUuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0F0IDAuOTljIGFuZCAxNi4yXHUwMEIwLCBhIGJsb2IgYXBwZWFycyB0byBzbGlkZSBzaWRld2F5cyBhdCA1LjBjIGV2ZW4gdGhvdWdoIGl0cyB0cnVlIHNwZWVkIGlzIHN0aWxsIDAuOTljLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnTGlnaHQtVHJhdmVsIFRpbWUgQ29tcHJlc3Npb24nLFxuICAgIHN5bWJvbDogJzEgXHUyMjEyIFx1MDNCMiBjb3MgXHUwM0I4JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlIHNob3J0ZW5pbmcgb2YgdGhlIGdhcCBiZXR3ZWVuIGxpZ2h0IGZsYXNoZXMgYmVjYXVzZSB0aGUgbW92aW5nIGVtaXR0ZXIgZ2V0cyBjbG9zZXIgdG8gRWFydGggYmV0d2VlbiBlYWNoIGZsYXNoLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdJZiBhIGJsb2IgZW1pdHMgdHdvIGZsYXNoZXMgMSB5ZWFyIGFwYXJ0IHdoaWxlIG1vdmluZyB0b3dhcmQgRWFydGgsIHRoZSBzZWNvbmQgZmxhc2ggaGFzIGEgaGVhZCBzdGFydCBhbmQgbWF5IGFycml2ZSBvbmx5IDEgbW9udGggYWZ0ZXIgdGhlIGZpcnN0IScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnVmlld2luZyBBbmdsZScsXG4gICAgc3ltYm9sOiAnXHUwM0I4JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlIGFuZ2xlIGJldHdlZW4gdGhlIGRpcmVjdGlvbiB0aGUgamV0IHBvaW50cyBhbmQgdGhlIHN0cmFpZ2h0IGxpbmUgZnJvbSB0aGUgcXVhc2FyIHRvIEVhcnRoLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICc5MFx1MDBCMCBtZWFucyBzdHJhaWdodCBhY3Jvc3Mgb3VyIHZpZXcgKG5vIGlsbHVzaW9uKTsgMTBcdTAwQjAgbWVhbnMgYWltZWQgYWxtb3N0IHN0cmFpZ2h0IGF0IG91ciB0ZWxlc2NvcGUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSZWxhdGl2aXN0aWMgQmVhbWluZycsXG4gICAgc3ltYm9sOiAnXHUwM0I0XHUwMEIzJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSByZWxhdGl2aXN0aWMgXCJoZWFkbGlnaHQgZWZmZWN0XCIgdGhhdCBtYWtlcyBmYXN0LW1vdmluZyBqZXRzIGFpbWVkIHRvd2FyZCB1cyBhcHBlYXIgZHJhbWF0aWNhbGx5IGJyaWdodGVyLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdFdmVuIGlmIHR3byBvcHBvc2l0ZSBqZXRzIGFyZSBpZGVudGljYWwsIHRoZSBvbmUgcG9pbnRpbmcgdG93YXJkIEVhcnRoIGNhbiBzaGluZSB0aG91c2FuZHMgb2YgdGltZXMgYnJpZ2h0ZXIuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdWTEJJIFJhZGlvIFRlbGVzY29wZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1ZlcnkgTG9uZyBCYXNlbGluZSBJbnRlcmZlcm9tZXRyeTogbGlua2luZyByYWRpbyBkaXNoZXMgYWNyb3NzIEVhcnRoIHRvIGFjdCBsaWtlIG9uZSBnaWFudCBwbGFuZXQtc2l6ZWQgdGVsZXNjb3BlLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdBc3Ryb25vbWVycyB1c2UgVkxCSSBzbmFwc2hvdHMgdGFrZW4gbW9udGhzIGFwYXJ0IHRvIG1lYXN1cmUgdGhlIGFwcGFyZW50IHNpZGV3YXlzIG1vdGlvbiBvZiBxdWFzYXIgcGxhc21hIGJsb2JzLicsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB0eXBlIHsgTWlzc2lvbkRlZiwgUmVsYXRpdmlzdGljTWV0cmljcyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUlOX0FOR0xFX0RFRyA9IDEwO1xuZXhwb3J0IGNvbnN0IE1BWF9BTkdMRV9ERUcgPSA5MDtcbmV4cG9ydCBjb25zdCBTUEVFRF9QUkVTRVRTID0gWzAuOTgsIDAuOTldIGFzIGNvbnN0O1xuXG5leHBvcnQgZnVuY3Rpb24gY2xhbXBBbmdsZShkZWc6IG51bWJlcik6IG51bWJlciB7XG4gIGlmICghTnVtYmVyLmlzRmluaXRlKGRlZykpIHJldHVybiA0NTtcbiAgcmV0dXJuIE1hdGgubWF4KE1JTl9BTkdMRV9ERUcsIE1hdGgubWluKE1BWF9BTkdMRV9ERUcsIGRlZykpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2xhbXBCZXRhKGJldGE6IG51bWJlcik6IG51bWJlciB7XG4gIGlmICghTnVtYmVyLmlzRmluaXRlKGJldGEpKSByZXR1cm4gMC45ODtcbiAgcmV0dXJuIE1hdGgubWF4KDAuNSwgTWF0aC5taW4oMC45OTUsIGJldGEpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVNZXRyaWNzKGJldGFJbnB1dDogbnVtYmVyLCB0aGV0YURlZ0lucHV0OiBudW1iZXIpOiBSZWxhdGl2aXN0aWNNZXRyaWNzIHtcbiAgY29uc3QgYmV0YSA9IGNsYW1wQmV0YShiZXRhSW5wdXQpO1xuICBjb25zdCB0aGV0YURlZyA9IGNsYW1wQW5nbGUodGhldGFEZWdJbnB1dCk7XG4gIGNvbnN0IHRoZXRhUmFkID0gKHRoZXRhRGVnICogTWF0aC5QSSkgLyAxODA7XG5cbiAgY29uc3Qgc2luVCA9IE1hdGguc2luKHRoZXRhUmFkKTtcbiAgY29uc3QgY29zVCA9IE1hdGguY29zKHRoZXRhUmFkKTtcblxuICBjb25zdCBnYW1tYSA9IDEgLyBNYXRoLnNxcnQoMSAtIGJldGEgKiBiZXRhKTtcbiAgY29uc3QgYmV0YVRyYW5zdmVyc2UgPSBiZXRhICogc2luVDtcbiAgY29uc3QgYmV0YUxpbmVPZlNpZ2h0ID0gYmV0YSAqIGNvc1Q7XG4gIGNvbnN0IHRpbWVGYWN0b3IgPSBNYXRoLm1heCgxZS02LCAxIC0gYmV0YUxpbmVPZlNpZ2h0KTtcbiAgY29uc3QgY29tcHJlc3Npb24gPSAxIC8gdGltZUZhY3RvcjtcbiAgY29uc3QgYmV0YUFwcGFyZW50ID0gYmV0YVRyYW5zdmVyc2UgLyB0aW1lRmFjdG9yO1xuXG4gIGNvbnN0IGRvcHBsZXJGYWN0b3IgPSAxIC8gKGdhbW1hICogdGltZUZhY3Rvcik7XG4gIGNvbnN0IGJyaWdodG5lc3NCb29zdCA9IE1hdGgucG93KGRvcHBsZXJGYWN0b3IsIDMpO1xuXG4gIGNvbnN0IHBlYWtBbmdsZURlZyA9IChNYXRoLmFjb3MoYmV0YSkgKiAxODApIC8gTWF0aC5QSTtcbiAgY29uc3QgcGVha0JldGFBcHBhcmVudCA9IGJldGEgKiBnYW1tYTtcblxuICByZXR1cm4ge1xuICAgIGJldGEsXG4gICAgdGhldGFEZWcsXG4gICAgdGhldGFSYWQsXG4gICAgZ2FtbWEsXG4gICAgYmV0YVRyYW5zdmVyc2UsXG4gICAgYmV0YUxpbmVPZlNpZ2h0LFxuICAgIHRpbWVGYWN0b3IsXG4gICAgY29tcHJlc3Npb24sXG4gICAgYmV0YUFwcGFyZW50LFxuICAgIGRvcHBsZXJGYWN0b3IsXG4gICAgYnJpZ2h0bmVzc0Jvb3N0LFxuICAgIHBlYWtBbmdsZURlZyxcbiAgICBwZWFrQmV0YUFwcGFyZW50LFxuICAgIGlzU3VwZXJsdW1pbmFsOiBiZXRhQXBwYXJlbnQgPiAxLjAsXG4gIH07XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgTWlzc2lvbkNoZWNrUmVzdWx0IHtcbiAgcGFzc2VkOiBib29sZWFuO1xuICBoaW50OiBzdHJpbmc7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZU1pc3Npb24oXG4gIG1pc3Npb246IE1pc3Npb25EZWYsXG4gIG1ldHJpY3M6IFJlbGF0aXZpc3RpY01ldHJpY3Ncbik6IE1pc3Npb25DaGVja1Jlc3VsdCB7XG4gIC8vIENoZWNrIHNwZWVkIHJlcXVpcmVtZW50IGZpcnN0IGlmIG1pc3Npb24gc3BlY2lmaWVzIGEgcHJlc2V0XG4gIGlmIChtaXNzaW9uLnJlcXVpcmVkQmV0YSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgaWYgKE1hdGguYWJzKG1ldHJpY3MuYmV0YSAtIG1pc3Npb24ucmVxdWlyZWRCZXRhKSA+IDAuMDA0KSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBwYXNzZWQ6IGZhbHNlLFxuICAgICAgICBoaW50OiBgU3dpdGNoIEpldCBTcGVlZCB0byAke21pc3Npb24ucmVxdWlyZWRCZXRhLnRvRml4ZWQoMil9YyBmb3IgdGhpcyBleHBlcmltZW50IChjdXJyZW50bHkgJHttZXRyaWNzLmJldGEudG9GaXhlZCgyKX1jKS5gLFxuICAgICAgfTtcbiAgICB9XG4gIH1cblxuICAvLyBDaGVjayBhbmdsZSByYW5nZSBpZiBzcGVjaWZpZWRcbiAgaWYgKG1pc3Npb24udGFyZ2V0QW5nbGVSYW5nZSkge1xuICAgIGNvbnN0IFttaW5BLCBtYXhBXSA9IG1pc3Npb24udGFyZ2V0QW5nbGVSYW5nZTtcbiAgICBpZiAobWV0cmljcy50aGV0YURlZyA8IG1pbkEpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHBhc3NlZDogZmFsc2UsXG4gICAgICAgIGhpbnQ6IGBBbmdsZSAke21ldHJpY3MudGhldGFEZWcudG9GaXhlZCgxKX1cdTAwQjAgaXMgdG9vIHNoYWxsb3chIEJlY2F1c2UgbGlnaHQtdHJhdmVsIGNvbXByZXNzaW9uIGlzICR7bWV0cmljcy5jb21wcmVzc2lvbi50b0ZpeGVkKDEpfVx1MDBENyBoZXJlLCB0aWx0IHRoZSBqZXQgdXB3YXJkIHRvd2FyZCAke21pbkF9XHUwMEIwXHUyMDEzJHttYXhBfVx1MDBCMC5gLFxuICAgICAgfTtcbiAgICB9XG4gICAgaWYgKG1ldHJpY3MudGhldGFEZWcgPiBtYXhBKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBwYXNzZWQ6IGZhbHNlLFxuICAgICAgICBoaW50OiBgQW5nbGUgJHttZXRyaWNzLnRoZXRhRGVnLnRvRml4ZWQoMSl9XHUwMEIwIGlzIHRvbyB3aWRlIChjb21wcmVzc2lvbiBvbmx5ICR7bWV0cmljcy5jb21wcmVzc2lvbi50b0ZpeGVkKDEpfVx1MDBENykuIFJvdGF0ZSB0aGUgamV0IGNsb3NlciB0byBFYXJ0aCAoJHttaW5BfVx1MDBCMFx1MjAxMyR7bWF4QX1cdTAwQjApIHNvIGxhdGVyIHdhdmVmcm9udHMgY2F0Y2ggdXAhYCxcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgLy8gQ2hlY2sgYXBwYXJlbnQgc3BlZWQgcmFuZ2UgaWYgc3BlY2lmaWVkXG4gIGlmIChtaXNzaW9uLnRhcmdldEFwcGFyZW50UmFuZ2UpIHtcbiAgICBjb25zdCBbbWluQXBwLCBtYXhBcHBdID0gbWlzc2lvbi50YXJnZXRBcHBhcmVudFJhbmdlO1xuICAgIGlmIChtZXRyaWNzLmJldGFBcHBhcmVudCA8IG1pbkFwcCkge1xuICAgICAgaWYgKG1ldHJpY3MudGhldGFEZWcgPCBtZXRyaWNzLnBlYWtBbmdsZURlZykge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHBhc3NlZDogZmFsc2UsXG4gICAgICAgICAgaGludDogYEFwcGFyZW50IHNwZWVkIGlzICR7bWV0cmljcy5iZXRhQXBwYXJlbnQudG9GaXhlZCgyKX1jIChiZWxvdyAke21pbkFwcC50b0ZpeGVkKDEpfWMpLiBZb3Ugcm90YXRlZCBwYXN0IHRoZSBwZWFrIGFuZ2xlXHUyMDE0dGlsdCBzbGlnaHRseSB1cCB0byBpbmNyZWFzZSB0aGUgc2lkZXdheXMgc2t5IHByb2plY3Rpb24hYCxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB7XG4gICAgICAgIHBhc3NlZDogZmFsc2UsXG4gICAgICAgIGhpbnQ6IGBBcHBhcmVudCBzcGVlZCBpcyAke21ldHJpY3MuYmV0YUFwcGFyZW50LnRvRml4ZWQoMil9YyAobmVlZCAke21pbkFwcC50b0ZpeGVkKDEpfWNcdTIwMTMke21heEFwcC50b0ZpeGVkKDEpfWMpLiBMaWdodC10cmF2ZWwgdGltZSBpcyBvbmx5IGNvbXByZXNzZWQgJHttZXRyaWNzLmNvbXByZXNzaW9uLnRvRml4ZWQoMSl9XHUwMEQ3XHUyMDE0YWltIGNsb3NlciB0byBFYXJ0aCAoc21hbGxlciBcdTAzQjgpIWAsXG4gICAgICB9O1xuICAgIH1cbiAgICBpZiAobWV0cmljcy5iZXRhQXBwYXJlbnQgPiBtYXhBcHApIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHBhc3NlZDogZmFsc2UsXG4gICAgICAgIGhpbnQ6IGBBcHBhcmVudCBzcGVlZCBpcyAke21ldHJpY3MuYmV0YUFwcGFyZW50LnRvRml4ZWQoMil9Y1x1MjAxNHRvbyBmYXN0IGZvciB0aGUgJHttaW5BcHAudG9GaXhlZCgxKX1jXHUyMDEzJHttYXhBcHAudG9GaXhlZCgxKX1jIHRhcmdldCEgTGlnaHQtdHJhdmVsIGNvbXByZXNzaW9uICgke21ldHJpY3MuY29tcHJlc3Npb24udG9GaXhlZCgxKX1cdTAwRDcpIGlzIHRvbyBleHRyZW1lOyBpbmNyZWFzZSBcdTAzQjggc2xpZ2h0bHkuYCxcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgaWYgKG1pc3Npb24ucmVxdWlyZVRydWVTdWJsdW1pbmFsQ2hlY2sgJiYgbWV0cmljcy5iZXRhID49IDEuMCkge1xuICAgIHJldHVybiB7XG4gICAgICBwYXNzZWQ6IGZhbHNlLFxuICAgICAgaGludDogJ1RydWUgcGxhc21hIHZlbG9jaXR5IG11c3QgcmVtYWluIHN0cmljdGx5IGJlbG93IDEuMDBjIScsXG4gICAgfTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgcGFzc2VkOiB0cnVlLFxuICAgIGhpbnQ6IGBWZXJpZmllZCEgVHJ1ZSBzcGVlZCBzdGF5ZWQgYXQgJHttZXRyaWNzLmJldGEudG9GaXhlZCgyKX1jIHdoaWxlIGxpZ2h0LXRyYXZlbCBjb21wcmVzc2lvbiAoJHttZXRyaWNzLmNvbXByZXNzaW9uLnRvRml4ZWQoMSl9XHUwMEQ3KSBwcm9kdWNlZCAke21ldHJpY3MuYmV0YUFwcGFyZW50LnRvRml4ZWQoMil9YyBhY3Jvc3MgdGhlIHNreS5gLFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNsYW1wQW5nbGUsIGNsYW1wQmV0YSwgY29tcHV0ZU1ldHJpY3MgfSBmcm9tICcuL3BoeXNpY3MnO1xuaW1wb3J0IHR5cGUgeyBQbGFzbWFCbG9iLCBSZWxhdGl2aXN0aWNNZXRyaWNzLCBTa3lCbGlwLCBXYXZlZnJvbnQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFdPUkxEX0VBUlRIX1ggPSA0LjY7XG5leHBvcnQgY29uc3QgRU1JVF9JTlRFUlZBTCA9IDAuNDQ7XG5leHBvcnQgY29uc3QgTUFYX0VNSVNTSU9OU19QRVJfQkxPQiA9IDY7XG5leHBvcnQgY29uc3QgTUFYX0FDVElWRV9CTE9CUyA9IDQ7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RhciB7XG4gIHg6IG51bWJlcjsgLy8gMC4uMSBub3JtYWxpemVkXG4gIHk6IG51bWJlcjsgLy8gMC4uMSBub3JtYWxpemVkXG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgdHdpbmtsZVBoYXNlOiBudW1iZXI7XG4gIHR3aW5rbGVTcGVlZDogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNpbXVsYXRpb25DYWxsYmFja3Mge1xuICBvbldhdmVmcm9udEFycml2ZT86IChibG9iOiBQbGFzbWFCbG9iLCB3ZjogV2F2ZWZyb250KSA9PiB2b2lkO1xuICBvbkJsb2JFdmFsdWF0ZWQ/OiAoYmxvYjogUGxhc21hQmxvYiwgbWV0cmljczogUmVsYXRpdmlzdGljTWV0cmljcykgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEpldFNpbXVsYXRpb24ge1xuICBwdWJsaWMgc2ltVGltZSA9IDA7XG4gIHB1YmxpYyBiZXRhID0gMC45ODtcbiAgcHVibGljIHRoZXRhRGVnID0gNjA7XG4gIHB1YmxpYyB0aW1lU2NhbGUgPSAwLjcyOyAvLyBDb21mb3J0YWJsZSB2aXN1YWwgc3BlZWQgZm9yIG9ic2VydmluZyB3YXZlZnJvbnRzXG4gIHB1YmxpYyBwYXVzZWQgPSBmYWxzZTtcblxuICBwdWJsaWMgYmxvYnM6IFBsYXNtYUJsb2JbXSA9IFtdO1xuICBwdWJsaWMgd2F2ZWZyb250czogV2F2ZWZyb250W10gPSBbXTtcbiAgcHVibGljIHNreUJsaXBzOiBTa3lCbGlwW10gPSBbXTtcbiAgcHVibGljIHN0YXJzOiBTdGFyW10gPSBbXTtcblxuICBwdWJsaWMgdGVsZXNjb3BlRmxhc2ggPSAwOyAvLyAwLi4xIHB1bHNlIG9uIHdhdmVmcm9udCBhcnJpdmFsXG4gIHB1YmxpYyBxdWFzYXJQdWxzZSA9IDA7ICAgIC8vIDAuLjEgcHVsc2Ugb24gYmxvYiBsYXVuY2hcbiAgcHVibGljIGxhc3REZW1vTGF1bmNoID0gLTIuMDtcblxuICAvLyBSZWZlcmVuY2UgMS4wYyBtYXJrZXIgb24gdGhlIHNreSBwbGFuZSBmb3IgdGhlIGxhdGVzdCBibG9iXG4gIHB1YmxpYyByZWZQaG90b25TdGFydDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyByZWZQaG90b25CYXNlWSA9IDA7XG4gIHB1YmxpYyBsYXRlc3RBcHBhcmVudFkgPSAwO1xuICBwdWJsaWMgbGF0ZXN0QXJyaXZhbENvdW50ID0gMDtcblxuICBwcml2YXRlIG5leHRCbG9iSWQgPSAxO1xuICBwcml2YXRlIG5leHRXYXZlZnJvbnRJZCA9IDE7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTaW11bGF0aW9uQ2FsbGJhY2tzO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogU2ltdWxhdGlvbkNhbGxiYWNrcyA9IHt9KSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5pbml0U3RhcnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFN0YXJzKCk6IHZvaWQge1xuICAgIC8vIERldGVybWluaXN0aWMgc2VlZGVkIFBSTkcgZm9yIGNyaXNwIHN0YXJmaWVsZFxuICAgIGxldCBzZWVkID0gMTI4NTQyO1xuICAgIGNvbnN0IHJhbmQgPSAoKSA9PiB7XG4gICAgICBzZWVkID0gKHNlZWQgKiAxNjY0NTI1ICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgICByZXR1cm4gc2VlZCAvIDQyOTQ5NjcyOTY7XG4gICAgfTtcbiAgICB0aGlzLnN0YXJzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA5NTsgaSsrKSB7XG4gICAgICB0aGlzLnN0YXJzLnB1c2goe1xuICAgICAgICB4OiByYW5kKCksXG4gICAgICAgIHk6IHJhbmQoKSxcbiAgICAgICAgcjogMC42ICsgcmFuZCgpICogMS40LFxuICAgICAgICBhbHBoYTogMC4xOCArIHJhbmQoKSAqIDAuNTUsXG4gICAgICAgIHR3aW5rbGVQaGFzZTogcmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHR3aW5rbGVTcGVlZDogMC43ICsgcmFuZCgpICogMS42LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldE1ldHJpY3MoKTogUmVsYXRpdmlzdGljTWV0cmljcyB7XG4gICAgcmV0dXJuIGNvbXB1dGVNZXRyaWNzKHRoaXMuYmV0YSwgdGhpcy50aGV0YURlZyk7XG4gIH1cblxuICBwdWJsaWMgc2V0QW5nbGUoZGVnOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRoZXRhRGVnID0gY2xhbXBBbmdsZShkZWcpO1xuICB9XG5cbiAgcHVibGljIHNldEJldGEoYmV0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5iZXRhID0gY2xhbXBCZXRhKGJldGEpO1xuICB9XG5cbiAgcHVibGljIGNsZWFyQWN0aXZlUnVuKCk6IHZvaWQge1xuICAgIHRoaXMuYmxvYnMgPSBbXTtcbiAgICB0aGlzLndhdmVmcm9udHMgPSBbXTtcbiAgICB0aGlzLnNreUJsaXBzID0gW107XG4gICAgdGhpcy5yZWZQaG90b25TdGFydCA9IG51bGw7XG4gICAgdGhpcy5sYXRlc3RBcHBhcmVudFkgPSAwO1xuICAgIHRoaXMubGF0ZXN0QXJyaXZhbENvdW50ID0gMDtcbiAgfVxuXG4gIHB1YmxpYyBsYXVuY2hCbG9iKGlzRGVtbyA9IGZhbHNlKTogUGxhc21hQmxvYiB7XG4gICAgY29uc3QgbWV0cmljcyA9IHRoaXMuZ2V0TWV0cmljcygpO1xuICAgIC8vIEtlZXAgYXQgbW9zdCBNQVhfQUNUSVZFX0JMT0JTIGZvciBjbGVhbiByZWFkYWJpbGl0eVxuICAgIGlmICh0aGlzLmJsb2JzLmxlbmd0aCA+PSBNQVhfQUNUSVZFX0JMT0JTKSB7XG4gICAgICBjb25zdCBvbGRlc3QgPSB0aGlzLmJsb2JzLnNoaWZ0KCk7XG4gICAgICBpZiAob2xkZXN0KSB7XG4gICAgICAgIHRoaXMud2F2ZWZyb250cyA9IHRoaXMud2F2ZWZyb250cy5maWx0ZXIoKHcpID0+IHcuYmxvYklkICE9PSBvbGRlc3QuaWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGJsb2I6IFBsYXNtYUJsb2IgPSB7XG4gICAgICBpZDogdGhpcy5uZXh0QmxvYklkKyssXG4gICAgICB4OiAwLFxuICAgICAgeTogMCxcbiAgICAgIHZ4OiBtZXRyaWNzLmJldGFMaW5lT2ZTaWdodCxcbiAgICAgIHZ5OiBtZXRyaWNzLmJldGFUcmFuc3ZlcnNlLFxuICAgICAgYmV0YTogbWV0cmljcy5iZXRhLFxuICAgICAgdGhldGFEZWc6IG1ldHJpY3MudGhldGFEZWcsXG4gICAgICBsYXVuY2hlZEF0OiB0aGlzLnNpbVRpbWUsXG4gICAgICBhZ2U6IDAsXG4gICAgICBtYXhBZ2U6IDMuMSxcbiAgICAgIGVtaXRUaW1lcjogMCxcbiAgICAgIGVtaXRDb3VudDogMCxcbiAgICAgIGFjdGl2ZTogdHJ1ZSxcbiAgICAgIHRyYWlsOiBbeyB4OiAwLCB5OiAwIH1dLFxuICAgICAgYXJyaXZlZFdhdmVmcm9udHM6IFtdLFxuICAgICAgbWVhc3VyZWRCZXRhQXBwOiBudWxsLFxuICAgICAgZXZhbHVhdGVkRm9yTWlzc2lvbjogaXNEZW1vLFxuICAgIH07XG5cbiAgICB0aGlzLmJsb2JzLnB1c2goYmxvYik7XG4gICAgdGhpcy5xdWFzYXJQdWxzZSA9IDEuMDtcbiAgICB0aGlzLnJlZlBob3RvblN0YXJ0ID0gbnVsbDtcbiAgICB0aGlzLmxhdGVzdEFycml2YWxDb3VudCA9IDA7XG4gICAgdGhpcy5lbWl0V2F2ZWZyb250KGJsb2IpO1xuICAgIHJldHVybiBibG9iO1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0V2F2ZWZyb250KGJsb2I6IFBsYXNtYUJsb2IpOiB2b2lkIHtcbiAgICBpZiAoYmxvYi5lbWl0Q291bnQgPj0gTUFYX0VNSVNTSU9OU19QRVJfQkxPQikgcmV0dXJuO1xuICAgIGNvbnN0IGlzRXZlbiA9IGJsb2IuZW1pdENvdW50ICUgMiA9PT0gMDtcbiAgICBjb25zdCB3ZjogV2F2ZWZyb250ID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dFdhdmVmcm9udElkKyssXG4gICAgICBibG9iSWQ6IGJsb2IuaWQsXG4gICAgICBpbmRleEluQmxvYjogYmxvYi5lbWl0Q291bnQsXG4gICAgICBvcmlnaW5YOiBibG9iLngsXG4gICAgICBvcmlnaW5ZOiBibG9iLnksXG4gICAgICBlbWl0dGVkQXQ6IHRoaXMuc2ltVGltZSxcbiAgICAgIHJhZGl1czogMC4wMDEsXG4gICAgICBhcnJpdmVkQXRFYXJ0aDogZmFsc2UsXG4gICAgICBhcnJpdmFsVGltZTogbnVsbCxcbiAgICAgIGNvbG9yOiBpc0V2ZW4gPyAnIzIyZDNlZScgOiAnI2Y0NzJiNicsXG4gICAgfTtcbiAgICBibG9iLmVtaXRDb3VudCsrO1xuICAgIHRoaXMud2F2ZWZyb250cy5wdXNoKHdmKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKHJlYWxEdDogbnVtYmVyLCBhdXRvRGVtbyA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZFJlYWxEdCA9IE1hdGgubWluKE1hdGgubWF4KHJlYWxEdCwgMCksIDAuMSk7XG4gICAgaWYgKHRoaXMucGF1c2VkICYmICFhdXRvRGVtbykgcmV0dXJuO1xuXG4gICAgY29uc3QgZHQgPSBjbGFtcGVkUmVhbER0ICogKGF1dG9EZW1vID8gMC42NSA6IHRoaXMudGltZVNjYWxlKTtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG5cbiAgICAvLyBEZWNheSB2aXN1YWwgcHVsc2VzXG4gICAgdGhpcy50ZWxlc2NvcGVGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMudGVsZXNjb3BlRmxhc2ggLSBjbGFtcGVkUmVhbER0ICogMi44KTtcbiAgICB0aGlzLnF1YXNhclB1bHNlID0gTWF0aC5tYXgoMCwgdGhpcy5xdWFzYXJQdWxzZSAtIGNsYW1wZWRSZWFsRHQgKiAyLjQpO1xuXG4gICAgLy8gQmFja2dyb3VuZCBhdHRyYWN0LW1vZGUgZGVtbyBvbiB0aXRsZSBzY3JlZW5cbiAgICBpZiAoYXV0b0RlbW8pIHtcbiAgICAgIC8vIEdlbnRseSBzd2VlcCBhbmdsZSBiZXR3ZWVuIDE2IGRlZyBhbmQgNDUgZGVnXG4gICAgICB0aGlzLnRoZXRhRGVnID0gMjggKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAwLjI1KSAqIDE0O1xuICAgICAgaWYgKHRoaXMuc2ltVGltZSAtIHRoaXMubGFzdERlbW9MYXVuY2ggPiAzLjYpIHtcbiAgICAgICAgdGhpcy5sYXN0RGVtb0xhdW5jaCA9IHRoaXMuc2ltVGltZTtcbiAgICAgICAgdGhpcy5sYXVuY2hCbG9iKHRydWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwbGFzbWEgYmxvYnNcbiAgICBmb3IgKGNvbnN0IGJsb2Igb2YgdGhpcy5ibG9icykge1xuICAgICAgaWYgKCFibG9iLmFjdGl2ZSkgY29udGludWU7XG4gICAgICBibG9iLmFnZSArPSBkdDtcbiAgICAgIGJsb2IueCArPSBibG9iLnZ4ICogZHQ7XG4gICAgICBibG9iLnkgKz0gYmxvYi52eSAqIGR0O1xuXG4gICAgICAvLyBSZWNvcmQgdHJhaWxcbiAgICAgIGNvbnN0IGxhc3RQdCA9IGJsb2IudHJhaWxbYmxvYi50cmFpbC5sZW5ndGggLSAxXTtcbiAgICAgIGlmICghbGFzdFB0IHx8IE1hdGguaHlwb3QoYmxvYi54IC0gbGFzdFB0LngsIGJsb2IueSAtIGxhc3RQdC55KSA+IDAuMDQpIHtcbiAgICAgICAgYmxvYi50cmFpbC5wdXNoKHsgeDogYmxvYi54LCB5OiBibG9iLnkgfSk7XG4gICAgICAgIGlmIChibG9iLnRyYWlsLmxlbmd0aCA+IDYwKSBibG9iLnRyYWlsLnNoaWZ0KCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEVtaXQgcGVyaW9kaWMgbGlnaHQgd2F2ZWZyb250c1xuICAgICAgYmxvYi5lbWl0VGltZXIgKz0gZHQ7XG4gICAgICB3aGlsZSAoYmxvYi5lbWl0VGltZXIgPj0gRU1JVF9JTlRFUlZBTCAmJiBibG9iLmVtaXRDb3VudCA8IE1BWF9FTUlTU0lPTlNfUEVSX0JMT0IpIHtcbiAgICAgICAgYmxvYi5lbWl0VGltZXIgLT0gRU1JVF9JTlRFUlZBTDtcbiAgICAgICAgaWYgKGJsb2IueCA8IFdPUkxEX0VBUlRIX1ggLSAwLjUgJiYgYmxvYi55IDwgMy4wKSB7XG4gICAgICAgICAgdGhpcy5lbWl0V2F2ZWZyb250KGJsb2IpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChibG9iLmFnZSA+PSBibG9iLm1heEFnZSB8fCBibG9iLnggPj0gV09STERfRUFSVEhfWCAtIDAuMzUgfHwgYmxvYi55ID49IDMuMikge1xuICAgICAgICBibG9iLmFjdGl2ZSA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSB3YXZlZnJvbnRzIChleHBhbmRpbmcgYXQgZXhhY3QgYyA9IDEuMCB3b3JsZCB1bml0cyAvIHNpbS1zZWMpXG4gICAgZm9yIChjb25zdCB3ZiBvZiB0aGlzLndhdmVmcm9udHMpIHtcbiAgICAgIHdmLnJhZGl1cyArPSAxLjAgKiBkdDtcblxuICAgICAgLy8gUGxhbmUtd2F2ZSBkaXN0YW50IG9ic2VydmVyIGFycml2YWw6IHJpZ2h0LW1vc3QgdGFuZ2VudCByZWFjaGVzIFdPUkxEX0VBUlRIX1hcbiAgICAgIGlmICghd2YuYXJyaXZlZEF0RWFydGggJiYgd2Yub3JpZ2luWCArIHdmLnJhZGl1cyA+PSBXT1JMRF9FQVJUSF9YKSB7XG4gICAgICAgIHdmLmFycml2ZWRBdEVhcnRoID0gdHJ1ZTtcbiAgICAgICAgd2YuYXJyaXZhbFRpbWUgPSB0aGlzLnNpbVRpbWU7XG4gICAgICAgIHRoaXMudGVsZXNjb3BlRmxhc2ggPSAxLjA7XG5cbiAgICAgICAgY29uc3QgYmxvYiA9IHRoaXMuYmxvYnMuZmluZCgoYikgPT4gYi5pZCA9PT0gd2YuYmxvYklkKTtcbiAgICAgICAgaWYgKGJsb2IpIHtcbiAgICAgICAgICBibG9iLmFycml2ZWRXYXZlZnJvbnRzLnB1c2goe1xuICAgICAgICAgICAgZW1pdEluZGV4OiB3Zi5pbmRleEluQmxvYixcbiAgICAgICAgICAgIGFycml2YWxUaW1lOiB0aGlzLnNpbVRpbWUsXG4gICAgICAgICAgICBza3lZOiB3Zi5vcmlnaW5ZLFxuICAgICAgICAgIH0pO1xuXG4gICAgICAgICAgdGhpcy5za3lCbGlwcy5wdXNoKHtcbiAgICAgICAgICAgIHk6IHdmLm9yaWdpblksXG4gICAgICAgICAgICB0aW1lOiB0aGlzLnNpbVRpbWUsXG4gICAgICAgICAgICBhbHBoYTogMS4wLFxuICAgICAgICAgICAgYmxvYklkOiBibG9iLmlkLFxuICAgICAgICAgIH0pO1xuICAgICAgICAgIGlmICh0aGlzLnNreUJsaXBzLmxlbmd0aCA+IDIwKSB0aGlzLnNreUJsaXBzLnNoaWZ0KCk7XG5cbiAgICAgICAgICBpZiAod2YuaW5kZXhJbkJsb2IgPT09IDApIHtcbiAgICAgICAgICAgIHRoaXMucmVmUGhvdG9uU3RhcnQgPSB0aGlzLnNpbVRpbWU7XG4gICAgICAgICAgICB0aGlzLnJlZlBob3RvbkJhc2VZID0gd2Yub3JpZ2luWTtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5sYXRlc3RBcHBhcmVudFkgPSB3Zi5vcmlnaW5ZO1xuICAgICAgICAgIHRoaXMubGF0ZXN0QXJyaXZhbENvdW50ID0gYmxvYi5hcnJpdmVkV2F2ZWZyb250cy5sZW5ndGg7XG5cbiAgICAgICAgICAvLyBDb21wdXRlIGxpdmUgbWVhc3VyZWQgYXBwYXJlbnQgc3BlZWQgZnJvbSBhcnJpdmVkIHdhdmVmcm9udHNcbiAgICAgICAgICBpZiAoYmxvYi5hcnJpdmVkV2F2ZWZyb250cy5sZW5ndGggPj0gMikge1xuICAgICAgICAgICAgY29uc3QgZmlyc3QgPSBibG9iLmFycml2ZWRXYXZlZnJvbnRzWzBdO1xuICAgICAgICAgICAgY29uc3QgbGF0ZXN0ID0gYmxvYi5hcnJpdmVkV2F2ZWZyb250c1tibG9iLmFycml2ZWRXYXZlZnJvbnRzLmxlbmd0aCAtIDFdO1xuICAgICAgICAgICAgY29uc3QgZHRPYnMgPSBNYXRoLm1heCgxZS00LCBsYXRlc3QuYXJyaXZhbFRpbWUgLSBmaXJzdC5hcnJpdmFsVGltZSk7XG4gICAgICAgICAgICBjb25zdCBkeVNreSA9IGxhdGVzdC5za3lZIC0gZmlyc3Quc2t5WTtcbiAgICAgICAgICAgIGJsb2IubWVhc3VyZWRCZXRhQXBwID0gZHlTa3kgLyBkdE9icztcblxuICAgICAgICAgICAgaWYgKCFibG9iLmV2YWx1YXRlZEZvck1pc3Npb24gJiYgYmxvYi5hcnJpdmVkV2F2ZWZyb250cy5sZW5ndGggPj0gMikge1xuICAgICAgICAgICAgICBibG9iLmV2YWx1YXRlZEZvck1pc3Npb24gPSB0cnVlO1xuICAgICAgICAgICAgICBjb25zdCBibG9iTWV0cmljcyA9IGNvbXB1dGVNZXRyaWNzKGJsb2IuYmV0YSwgYmxvYi50aGV0YURlZyk7XG4gICAgICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQmxvYkV2YWx1YXRlZD8uKGJsb2IsIGJsb2JNZXRyaWNzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoIWF1dG9EZW1vKSB7XG4gICAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbldhdmVmcm9udEFycml2ZT8uKGJsb2IsIHdmKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBGYWRlIHNreSBibGlwc1xuICAgIGZvciAoY29uc3QgYmxpcCBvZiB0aGlzLnNreUJsaXBzKSB7XG4gICAgICBjb25zdCBhZ2UgPSB0aGlzLnNpbVRpbWUgLSBibGlwLnRpbWU7XG4gICAgICBibGlwLmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIGFnZSAvIDQuMik7XG4gICAgfVxuICAgIHRoaXMuc2t5QmxpcHMgPSB0aGlzLnNreUJsaXBzLmZpbHRlcigoYikgPT4gYi5hbHBoYSA+IDAuMDIpO1xuXG4gICAgLy8gUHJ1bmUgb2xkIHdhdmVmcm9udHMgdGhhdCBoYXZlIGV4cGFuZGVkIGZhciBwYXN0IEVhcnRoXG4gICAgdGhpcy53YXZlZnJvbnRzID0gdGhpcy53YXZlZnJvbnRzLmZpbHRlcigod2YpID0+IHdmLnJhZGl1cyA8IFdPUkxEX0VBUlRIX1ggKyAyLjgpO1xuXG4gICAgLy8gUHJ1bmUgZmluaXNoZWQgYmxvYnMgd2l0aCBubyByZW1haW5pbmcgd2F2ZWZyb250c1xuICAgIHRoaXMuYmxvYnMgPSB0aGlzLmJsb2JzLmZpbHRlcihcbiAgICAgIChiKSA9PiBiLmFjdGl2ZSB8fCB0aGlzLndhdmVmcm9udHMuc29tZSgodykgPT4gdy5ibG9iSWQgPT09IGIuaWQpXG4gICAgKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEpldFNpbXVsYXRpb24sIFdPUkxEX0VBUlRIX1ggfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBUb29sSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBWaWV3cG9ydFRyYW5zZm9ybSB7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xuICBvcmlnaW5YOiBudW1iZXI7IC8vIENhbnZhcyBwaXhlbCBYIG9mIHF1YXNhciAod29ybGQgMCwwKVxuICBvcmlnaW5ZOiBudW1iZXI7IC8vIENhbnZhcyBwaXhlbCBZIG9mIHF1YXNhciAod29ybGQgMCwwKVxuICBzY2FsZTogbnVtYmVyOyAgIC8vIFBpeGVscyBwZXIgd29ybGQgdW5pdFxuICBlYXJ0aFB4WDogbnVtYmVyO1xuICBoYW5kbGVQeFg6IG51bWJlcjtcbiAgaGFuZGxlUHhZOiBudW1iZXI7XG4gIGlzQ29tcGFjdDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwdWJsaWMgdHJhbnNmb3JtOiBWaWV3cG9ydFRyYW5zZm9ybTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy50cmFuc2Zvcm0gPSB7XG4gICAgICB3aWR0aDogMTI4MCxcbiAgICAgIGhlaWdodDogNzIwLFxuICAgICAgb3JpZ2luWDogMTgwLFxuICAgICAgb3JpZ2luWTogNDgwLFxuICAgICAgc2NhbGU6IDE2MCxcbiAgICAgIGVhcnRoUHhYOiA5NjAsXG4gICAgICBoYW5kbGVQeFg6IDMyMCxcbiAgICAgIGhhbmRsZVB4WTogMzIwLFxuICAgICAgaXNDb21wYWN0OiBmYWxzZSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB3aWR0aCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIGNvbnN0IGhlaWdodCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVySGVpZ2h0KTtcblxuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh3aWR0aCAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoZWlnaHQgKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7d2lkdGh9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke2hlaWdodH1weGA7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcblxuICAgIGNvbnN0IGlzQ29tcGFjdCA9IHdpZHRoIDwgNzIwIHx8IGhlaWdodCA8IDUwMDtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaGVpZ2h0ID4gd2lkdGggKiAxLjA1O1xuXG4gICAgLy8gTWVhc3VyZSBsaXZlIEhVRCBlbGVtZW50cyBpZiB2aXNpYmxlIHNvIHNpbXVsYXRpb24gc3RhZ2UgYWx3YXlzIHNpdHMgY2xlYW5seSBiZXR3ZWVuIHRoZW1cbiAgICBjb25zdCB0b3BFbCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJy5odWQtdG9wLWdyb3VwJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgIGNvbnN0IGRvY2tFbCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJy5jb250cm9sLWRvY2snKSBhcyBIVE1MRWxlbWVudCB8IG51bGw7XG4gICAgY29uc3QgbWVhc3VyZWRUb3AgPSB0b3BFbCA/IHRvcEVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLmJvdHRvbSA6IDA7XG4gICAgY29uc3QgbWVhc3VyZWREb2NrSCA9IGRvY2tFbCA/IGRvY2tFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKS5oZWlnaHQgOiAwO1xuXG4gICAgLy8gUmVzZXJ2ZSBzYWZlIG1hcmdpbnMgZm9yIHRvcCBIVUQgYW5kIGJvdHRvbSBjb250cm9sIGRvY2tcbiAgICBjb25zdCBsZWZ0UGFkID0gaXNQb3J0cmFpdCA/IE1hdGgubWF4KDQyLCB3aWR0aCAqIDAuMTIpIDogTWF0aC5tYXgoNjQsIHdpZHRoICogMC4xMSk7XG4gICAgY29uc3QgcmlnaHRQYWQgPSBpc1BvcnRyYWl0ID8gTWF0aC5tYXgoNTgsIHdpZHRoICogMC4xNikgOiBNYXRoLm1heCgxMDUsIHdpZHRoICogMC4xMyk7XG4gICAgY29uc3QgdXNhYmxlVyA9IE1hdGgubWF4KDE2MCwgd2lkdGggLSBsZWZ0UGFkIC0gcmlnaHRQYWQpO1xuXG4gICAgY29uc3QgdG9wUGFkID0gTWF0aC5tYXgoXG4gICAgICBpc1BvcnRyYWl0ID8gMjQwIDogaXNDb21wYWN0ID8gODIgOiAxMTIsXG4gICAgICBtZWFzdXJlZFRvcCA+IDQwID8gbWVhc3VyZWRUb3AgKyAxOCA6IDBcbiAgICApO1xuICAgIGNvbnN0IGJvdHRvbVBhZCA9IE1hdGgubWF4KFxuICAgICAgaXNQb3J0cmFpdCA/IDIxMCA6IGlzQ29tcGFjdCA/IDExMiA6IDEzOCxcbiAgICAgIG1lYXN1cmVkRG9ja0ggPiA0MCA/IG1lYXN1cmVkRG9ja0ggKyA0NiA6IDBcbiAgICApO1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxMjAsIGhlaWdodCAtIHRvcFBhZCAtIGJvdHRvbVBhZCk7XG5cbiAgICBjb25zdCBzY2FsZVggPSB1c2FibGVXIC8gV09STERfRUFSVEhfWDtcbiAgICBjb25zdCBzY2FsZVkgPSB1c2FibGVIIC8gKGlzUG9ydHJhaXQgPyAyLjEgOiAyLjc1KTtcbiAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KDM2LCBNYXRoLm1pbihzY2FsZVgsIHNjYWxlWSkpO1xuXG4gICAgY29uc3QgdG90YWxXb3JsZFcgPSBXT1JMRF9FQVJUSF9YICogc2NhbGU7XG4gICAgY29uc3Qgb3JpZ2luWCA9IGxlZnRQYWQgKyBNYXRoLm1heCgwLCAodXNhYmxlVyAtIHRvdGFsV29ybGRXKSAqIDAuMzUpO1xuICAgIGNvbnN0IG9yaWdpblkgPSBoZWlnaHQgLSBib3R0b21QYWQgLSBNYXRoLm1pbigyNCwgdXNhYmxlSCAqIDAuMSk7XG4gICAgY29uc3QgZWFydGhQeFggPSBvcmlnaW5YICsgV09STERfRUFSVEhfWCAqIHNjYWxlO1xuXG4gICAgdGhpcy50cmFuc2Zvcm0gPSB7XG4gICAgICB3aWR0aCxcbiAgICAgIGhlaWdodCxcbiAgICAgIG9yaWdpblgsXG4gICAgICBvcmlnaW5ZLFxuICAgICAgc2NhbGUsXG4gICAgICBlYXJ0aFB4WCxcbiAgICAgIGhhbmRsZVB4WDogb3JpZ2luWCxcbiAgICAgIGhhbmRsZVB4WTogb3JpZ2luWSxcbiAgICAgIGlzQ29tcGFjdCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHdvcmxkVG9TY3JlZW4od3g6IG51bWJlciwgd3k6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMudHJhbnNmb3JtLm9yaWdpblggKyB3eCAqIHRoaXMudHJhbnNmb3JtLnNjYWxlLFxuICAgICAgeTogdGhpcy50cmFuc2Zvcm0ub3JpZ2luWSAtIHd5ICogdGhpcy50cmFuc2Zvcm0uc2NhbGUsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzY3JlZW5Ub1dvcmxkKHB4OiBudW1iZXIsIHB5OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiAocHggLSB0aGlzLnRyYW5zZm9ybS5vcmlnaW5YKSAvIHRoaXMudHJhbnNmb3JtLnNjYWxlLFxuICAgICAgeTogKHRoaXMudHJhbnNmb3JtLm9yaWdpblkgLSBweSkgLyB0aGlzLnRyYW5zZm9ybS5zY2FsZSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihcbiAgICBzaW06IEpldFNpbXVsYXRpb24sXG4gICAgYWN0aXZlVG9vbHM6IFNldDxUb29sSWQ+LFxuICAgIGlzRHJhZ2dpbmdIYW5kbGU6IGJvb2xlYW4sXG4gICAgaGlnaGxpZ2h0SmV0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHsgd2lkdGgsIGhlaWdodCwgb3JpZ2luWCwgb3JpZ2luWSwgc2NhbGUsIGVhcnRoUHhYLCBpc0NvbXBhY3QgfSA9IHRoaXMudHJhbnNmb3JtO1xuICAgIGNvbnN0IG1ldHJpY3MgPSBzaW0uZ2V0TWV0cmljcygpO1xuXG4gICAgLy8gMS4gRGVlcCBzcGFjZSBiYWNrZHJvcFxuICAgIGNvbnN0IGJnR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIG9yaWdpblgsXG4gICAgICBvcmlnaW5ZLFxuICAgICAgMTAsXG4gICAgICBvcmlnaW5YICsgd2lkdGggKiAwLjI1LFxuICAgICAgb3JpZ2luWSAtIGhlaWdodCAqIDAuMTUsXG4gICAgICBNYXRoLm1heCh3aWR0aCwgaGVpZ2h0KSAqIDAuOTVcbiAgICApO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwZDFiMzgnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAuNDIsICcjMDcwZjIyJyk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzAzMDYwZicpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZ0dyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgLy8gMi4gU3RhcmZpZWxkXG4gICAgZm9yIChjb25zdCBzIG9mIHNpbS5zdGFycykge1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNjUgKyAwLjM1ICogTWF0aC5zaW4oc2ltLnNpbVRpbWUgKiBzLnR3aW5rbGVTcGVlZCArIHMudHdpbmtsZVBoYXNlKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxODYsIDIzMCwgMjUzLCAkeyhzLmFscGhhICogdHdpbmtsZSkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocy54ICogd2lkdGgsIHMueSAqIGhlaWdodCwgcy5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIDMuIFN1YnRsZSB0cmlnb25vbWV0cmljIHZlY3RvciBncmlkXG4gICAgdGhpcy5kcmF3VmVjdG9yR3JpZChjdHgsIG9yaWdpblgsIG9yaWdpblksIHNjYWxlLCB3aWR0aCwgaGVpZ2h0KTtcblxuICAgIC8vIDQuIFJlbGF0aXZpc3RpYyBCZWFtaW5nIENvbmUgKHdoZW4gdW5sb2NrZWQgJiBhY3RpdmUpXG4gICAgaWYgKGFjdGl2ZVRvb2xzLmhhcygnYmVhbWluZ01ldGVyJykpIHtcbiAgICAgIHRoaXMuZHJhd0JlYW1pbmdDb25lKGN0eCwgb3JpZ2luWCwgb3JpZ2luWSwgc2NhbGUsIG1ldHJpY3MudGhldGFSYWQsIG1ldHJpY3MuYnJpZ2h0bmVzc0Jvb3N0KTtcbiAgICB9XG5cbiAgICAvLyA1LiBMaW5lIG9mIHNpZ2h0IHRvIEVhcnRoICgreCBheGlzKVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC40MiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnNldExpbmVEYXNoKFs3LCA2XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ob3JpZ2luWCwgb3JpZ2luWSk7XG4gICAgY3R4LmxpbmVUbyhlYXJ0aFB4WCwgb3JpZ2luWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBMaW5lLW9mLXNpZ2h0IGxhYmVsXG4gICAgY3R4LmZvbnQgPSBgNjAwICR7aXNDb21wYWN0ID8gMTEgOiAxMn1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC43OCknO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICAnTElORSBPRiBTSUdIVCBUTyBFQVJUSCAoXHUwM0I4ID0gMFx1MDBCMCknLFxuICAgICAgb3JpZ2luWCArIChlYXJ0aFB4WCAtIG9yaWdpblgpICogMC41LFxuICAgICAgb3JpZ2luWSArIDIwXG4gICAgKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNi4gQW5nbGUgYXJjICYgdHJpZyBwcm9qZWN0aW9uIHRyaWFuZ2xlXG4gICAgdGhpcy5kcmF3QW5nbGVHZW9tZXRyeShjdHgsIG9yaWdpblgsIG9yaWdpblksIHNjYWxlLCBtZXRyaWNzLnRoZXRhUmFkLCBtZXRyaWNzLnRoZXRhRGVnLCBpc0NvbXBhY3QpO1xuXG4gICAgLy8gNy4gRXhwYW5kaW5nIENpcmN1bGFyIExpZ2h0IFdhdmVmcm9udHMgKGNsaXBwZWQgY2xlYW5seSBsZWZ0IG9mIEVhcnRoIHNreS1wbGFuZSlcbiAgICB0aGlzLmRyYXdXYXZlZnJvbnRzKGN0eCwgc2ltLCBvcmlnaW5YLCBvcmlnaW5ZLCBzY2FsZSwgZWFydGhQeFgpO1xuXG4gICAgLy8gOC4gV2F2ZWZyb250IFJ1bGVyIChWTEJJIEludGVyZmVyb21ldGVyIHRvb2wpXG4gICAgaWYgKGFjdGl2ZVRvb2xzLmhhcygnd2F2ZWZyb250UnVsZXInKSkge1xuICAgICAgdGhpcy5kcmF3V2F2ZWZyb250UnVsZXIoY3R4LCBzaW0sIG9yaWdpblgsIG9yaWdpblksIHNjYWxlLCBlYXJ0aFB4WCwgbWV0cmljcy5jb21wcmVzc2lvbiwgaXNDb21wYWN0KTtcbiAgICB9XG5cbiAgICAvLyA5LiBKZXQgR3VpZGUgVmVjdG9yICYgSW50ZXJhY3RpdmUgRHJhZ2dhYmxlIEhhbmRsZVxuICAgIHRoaXMuZHJhd0pldFZlY3RvcihjdHgsIG9yaWdpblgsIG9yaWdpblksIHNjYWxlLCBtZXRyaWNzLnRoZXRhUmFkLCBpc0RyYWdnaW5nSGFuZGxlLCBoaWdobGlnaHRKZXQsIHNpbS5zaW1UaW1lKTtcblxuICAgIC8vIDEwLiBBY3RpdmUgUGxhc21hIEJsb2JzICYgVHJhaWxzXG4gICAgdGhpcy5kcmF3UGxhc21hQmxvYnMoY3R4LCBzaW0sIG9yaWdpblgsIG9yaWdpblksIHNjYWxlLCBhY3RpdmVUb29scy5oYXMoJ3NreVBsYW5lJyksIGVhcnRoUHhYKTtcblxuICAgIC8vIDExLiBRdWFzYXIgQ29yZSAoc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGUgKyBhY2NyZXRpb24gZGlzaylcbiAgICB0aGlzLmRyYXdRdWFzYXJDb3JlKGN0eCwgb3JpZ2luWCwgb3JpZ2luWSwgc2ltLnNpbVRpbWUsIHNpbS5xdWFzYXJQdWxzZSwgaXNDb21wYWN0KTtcblxuICAgIC8vIDEyLiBFYXJ0aCAmIFJhZGlvIFRlbGVzY29wZSBTa3ktUGxhbmUgRGV0ZWN0b3JcbiAgICB0aGlzLmRyYXdUZWxlc2NvcGVTdGF0aW9uKFxuICAgICAgY3R4LFxuICAgICAgc2ltLFxuICAgICAgZWFydGhQeFgsXG4gICAgICBvcmlnaW5ZLFxuICAgICAgc2NhbGUsXG4gICAgICBhY3RpdmVUb29scy5oYXMoJ3NreVBsYW5lJyksXG4gICAgICBtZXRyaWNzLmJldGFBcHBhcmVudCxcbiAgICAgIGlzQ29tcGFjdFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdWZWN0b3JHcmlkKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIG9yaWdpblg6IG51bWJlcixcbiAgICBvcmlnaW5ZOiBudW1iZXIsXG4gICAgc2NhbGU6IG51bWJlcixcbiAgICB3aWR0aDogbnVtYmVyLFxuICAgIGhlaWdodDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gQ29uY2VudHJpYyBwb2xhciByYW5nZSByaW5ncyBhcm91bmQgcXVhc2FyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjA4KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgZm9yIChsZXQgciA9IDE7IHIgPD0gNTsgcisrKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKG9yaWdpblgsIG9yaWdpblksIHIgKiBzY2FsZSwgLU1hdGguUEkgKiAwLjU4LCBNYXRoLlBJICogMC4xNCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gUmFkaWFsIHNwb2tlcyBldmVyeSAxNSBkZWdyZWVzXG4gICAgZm9yIChsZXQgZGVnID0gMTU7IGRlZyA8PSA5MDsgZGVnICs9IDE1KSB7XG4gICAgICBjb25zdCByYWQgPSAoZGVnICogTWF0aC5QSSkgLyAxODA7XG4gICAgICBjb25zdCBsZW4gPSA1LjAgKiBzY2FsZTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ob3JpZ2luWCwgb3JpZ2luWSk7XG4gICAgICBjdHgubGluZVRvKG9yaWdpblggKyBNYXRoLmNvcyhyYWQpICogbGVuLCBvcmlnaW5ZIC0gTWF0aC5zaW4ocmFkKSAqIGxlbik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIHZlcnRpY2FsIHNreS1kaXN0YW5jZSB0aWNrc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMDYpJztcbiAgICBmb3IgKGxldCB4ID0gb3JpZ2luWDsgeCA8IHdpZHRoOyB4ICs9IHNjYWxlKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4LCBoZWlnaHQpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmVhbWluZ0NvbmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgb3JpZ2luWDogbnVtYmVyLFxuICAgIG9yaWdpblk6IG51bWJlcixcbiAgICBzY2FsZTogbnVtYmVyLFxuICAgIHRoZXRhUmFkOiBudW1iZXIsXG4gICAgYnJpZ2h0bmVzc0Jvb3N0OiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCBjb25lTGVuID0gMy4yICogc2NhbGU7XG4gICAgY29uc3QgaGFsZlNwcmVhZCA9IDAuMjQ7IC8vIH4xNCBkZWcgcmVsYXRpdmlzdGljIGJlYW1pbmcgaGFsZi1hbmdsZVxuICAgIGNvbnN0IGludGVuc2l0eSA9IE1hdGgubWluKDAuNDUsIDAuMDggKyBNYXRoLmxvZzEwKE1hdGgubWF4KDEsIGJyaWdodG5lc3NCb29zdCkpICogMC4xMSk7XG5cbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KG9yaWdpblgsIG9yaWdpblksIDEyLCBvcmlnaW5YLCBvcmlnaW5ZLCBjb25lTGVuKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNTEsIDE5MSwgMzYsICR7KGludGVuc2l0eSAqIDEuNCkudG9GaXhlZCgzKX0pYCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41NSwgYHJnYmEoMjQ0LCAxMTQsIDE4MiwgJHsoaW50ZW5zaXR5ICogMC42NSkudG9GaXhlZCgzKX0pYCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMCknKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKG9yaWdpblgsIG9yaWdpblkpO1xuICAgIGN0eC5hcmMob3JpZ2luWCwgb3JpZ2luWSwgY29uZUxlbiwgLSh0aGV0YVJhZCArIGhhbGZTcHJlYWQpLCAtKHRoZXRhUmFkIC0gaGFsZlNwcmVhZCkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdBbmdsZUdlb21ldHJ5KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIG9yaWdpblg6IG51bWJlcixcbiAgICBvcmlnaW5ZOiBudW1iZXIsXG4gICAgc2NhbGU6IG51bWJlcixcbiAgICB0aGV0YVJhZDogbnVtYmVyLFxuICAgIHRoZXRhRGVnOiBudW1iZXIsXG4gICAgaXNDb21wYWN0OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgYXJjUmFkaXVzID0gTWF0aC5tYXgoNDIsIE1hdGgubWluKDg0LCBzY2FsZSAqIDAuNTYpKTtcblxuICAgIC8vIEZpbGxlZCB3ZWRnZVxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuMTApJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhvcmlnaW5YLCBvcmlnaW5ZKTtcbiAgICBjdHguYXJjKG9yaWdpblgsIG9yaWdpblksIGFyY1JhZGl1cywgLXRoZXRhUmFkLCAwLCBmYWxzZSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDcmlzcCBhcmNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMob3JpZ2luWCwgb3JpZ2luWSwgYXJjUmFkaXVzLCAtdGhldGFSYWQsIDAsIGZhbHNlKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBUaGV0YSBsYWJlbFxuICAgIGNvbnN0IG1pZEFuZ2xlID0gdGhldGFSYWQgKiAwLjU7XG4gICAgY29uc3QgbGFiZWxSID0gYXJjUmFkaXVzICsgKGlzQ29tcGFjdCA/IDIwIDogMjQpO1xuICAgIGNvbnN0IGx4ID0gb3JpZ2luWCArIE1hdGguY29zKG1pZEFuZ2xlKSAqIGxhYmVsUjtcbiAgICBjb25zdCBseSA9IG9yaWdpblkgLSBNYXRoLnNpbihtaWRBbmdsZSkgKiBsYWJlbFI7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7aXNDb21wYWN0ID8gMTMgOiAxNH1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZGU2OGEnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChgXHUwM0I4ID0gJHt0aGV0YURlZy50b0ZpeGVkKDEpfVx1MDBCMGAsIGx4LCBseSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dhdmVmcm9udHMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc2ltOiBKZXRTaW11bGF0aW9uLFxuICAgIG9yaWdpblg6IG51bWJlcixcbiAgICBvcmlnaW5ZOiBudW1iZXIsXG4gICAgc2NhbGU6IG51bWJlcixcbiAgICBlYXJ0aFB4WDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gQ2xpcCB3YXZlZnJvbnQgY2lyY2xlcyBhdCB0aGUgdGVsZXNjb3BlIGRldGVjdG9yIHBsYW5lIHNvIHRoZXkgdGVybWluYXRlIGNsZWFubHkgYXQgRWFydGhcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJlY3QoMCwgMCwgZWFydGhQeFggKyAyLCB0aGlzLnRyYW5zZm9ybS5oZWlnaHQpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICBmb3IgKGNvbnN0IHdmIG9mIHNpbS53YXZlZnJvbnRzKSB7XG4gICAgICBjb25zdCBjeCA9IG9yaWdpblggKyB3Zi5vcmlnaW5YICogc2NhbGU7XG4gICAgICBjb25zdCBjeSA9IG9yaWdpblkgLSB3Zi5vcmlnaW5ZICogc2NhbGU7XG4gICAgICBjb25zdCByID0gd2YucmFkaXVzICogc2NhbGU7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAuMDgsIE1hdGgubWluKDAuODIsIDEuMCAtIHdmLnJhZGl1cyAvIChXT1JMRF9FQVJUSF9YICsgMi4yKSkpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSB3Zi5jb2xvciA9PT0gJyMyMmQzZWUnXG4gICAgICAgID8gYHJnYmEoMzQsIDIxMSwgMjM4LCAke2FscGhhLnRvRml4ZWQoMyl9KWBcbiAgICAgICAgOiBgcmdiYSgyNDQsIDExNCwgMTgyLCAke2FscGhhLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gd2YuYXJyaXZlZEF0RWFydGggPyAxLjUgOiAyLjE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBTdWJ0bGUgZW1pc3Npb24gb3JpZ2luIHRpY2tcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyMjYsIDIzMiwgMjQwLCAkeyhhbHBoYSAqIDAuNykudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIGN5LCAyLjYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdXYXZlZnJvbnRSdWxlcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzaW06IEpldFNpbXVsYXRpb24sXG4gICAgb3JpZ2luWDogbnVtYmVyLFxuICAgIG9yaWdpblk6IG51bWJlcixcbiAgICBzY2FsZTogbnVtYmVyLFxuICAgIGVhcnRoUHhYOiBudW1iZXIsXG4gICAgY29tcHJlc3Npb246IG51bWJlcixcbiAgICBpc0NvbXBhY3Q6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgLy8gRmluZCB0aGUgdHdvIG1vc3QgcmVjZW50IHdhdmVmcm9udHMgZnJvbSB0aGUgbGF0ZXN0IGJsb2IgdGhhdCBhcmUgc3RpbGwgYXBwcm9hY2hpbmcgRWFydGhcbiAgICBpZiAoc2ltLmJsb2JzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IGxhdGVzdEJsb2IgPSBzaW0uYmxvYnNbc2ltLmJsb2JzLmxlbmd0aCAtIDFdO1xuICAgIGNvbnN0IHdmcyA9IHNpbS53YXZlZnJvbnRzXG4gICAgICAuZmlsdGVyKCh3KSA9PiB3LmJsb2JJZCA9PT0gbGF0ZXN0QmxvYi5pZClcbiAgICAgIC5zb3J0KChhLCBiKSA9PiBhLmluZGV4SW5CbG9iIC0gYi5pbmRleEluQmxvYik7XG5cbiAgICBpZiAod2ZzLmxlbmd0aCA8IDIpIHJldHVybjtcbiAgICBjb25zdCB3ZjEgPSB3ZnNbMF07XG4gICAgY29uc3Qgd2YyID0gd2ZzWzFdO1xuICAgIGNvbnN0IHgxID0gb3JpZ2luWCArICh3ZjEub3JpZ2luWCArIHdmMS5yYWRpdXMpICogc2NhbGU7XG4gICAgY29uc3QgeDIgPSBvcmlnaW5YICsgKHdmMi5vcmlnaW5YICsgd2YyLnJhZGl1cykgKiBzY2FsZTtcblxuICAgIGlmICh4MSA+IGVhcnRoUHhYICsgMjAgfHwgeDIgPCBvcmlnaW5YKSByZXR1cm47XG5cbiAgICBjb25zdCBjbGFtcGVkWDEgPSBNYXRoLm1pbihlYXJ0aFB4WCwgeDEpO1xuICAgIGNvbnN0IGNsYW1wZWRYMiA9IE1hdGgubWF4KG9yaWdpblgsIHgyKTtcbiAgICBjb25zdCBydWxlclkgPSBvcmlnaW5ZICsgNDI7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMzRkMzk5JztcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzNGQzOTknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuXG4gICAgLy8gQnJhY2tldCBiZXR3ZWVuIGNvbnNlY3V0aXZlIHdhdmVmcm9udCBsZWFkaW5nIGVkZ2VzXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY2xhbXBlZFgyLCBydWxlclkgLSA3KTtcbiAgICBjdHgubGluZVRvKGNsYW1wZWRYMiwgcnVsZXJZICsgNyk7XG4gICAgY3R4Lm1vdmVUbyhjbGFtcGVkWDIsIHJ1bGVyWSk7XG4gICAgY3R4LmxpbmVUbyhjbGFtcGVkWDEsIHJ1bGVyWSk7XG4gICAgY3R4Lm1vdmVUbyhjbGFtcGVkWDEsIHJ1bGVyWSAtIDcpO1xuICAgIGN0eC5saW5lVG8oY2xhbXBlZFgxLCBydWxlclkgKyA3KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjb25zdCBtaWRYID0gKGNsYW1wZWRYMSArIGNsYW1wZWRYMikgKiAwLjU7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7aXNDb21wYWN0ID8gMTEgOiAxMn1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgYFZMQkkgR0FQOiBcdTAzOTR0X29icyA9ICR7KDEgLyBjb21wcmVzc2lvbikudG9GaXhlZCgyKX0gXHUwMzk0dF9lbWl0ICgke2NvbXByZXNzaW9uLnRvRml4ZWQoMSl9XHUwMEQ3IGNvbXByZXNzZWQpYCxcbiAgICAgIE1hdGgubWF4KG9yaWdpblggKyAxMTUsIE1hdGgubWluKGVhcnRoUHhYIC0gMTE1LCBtaWRYKSksXG4gICAgICBydWxlclkgKyAyMFxuICAgICk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0pldFZlY3RvcihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBvcmlnaW5YOiBudW1iZXIsXG4gICAgb3JpZ2luWTogbnVtYmVyLFxuICAgIHNjYWxlOiBudW1iZXIsXG4gICAgdGhldGFSYWQ6IG51bWJlcixcbiAgICBpc0RyYWdnaW5nSGFuZGxlOiBib29sZWFuLFxuICAgIGhpZ2hsaWdodEpldDogYm9vbGVhbixcbiAgICBzaW1UaW1lOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZ3VpZGVMZW4gPSBNYXRoLm1heCg5NSwgTWF0aC5taW4oMjIwLCBzY2FsZSAqIDEuNDUpKTtcbiAgICBjb25zdCB0aXBYID0gb3JpZ2luWCArIE1hdGguY29zKHRoZXRhUmFkKSAqIGd1aWRlTGVuO1xuICAgIGNvbnN0IHRpcFkgPSBvcmlnaW5ZIC0gTWF0aC5zaW4odGhldGFSYWQpICogZ3VpZGVMZW47XG5cbiAgICB0aGlzLnRyYW5zZm9ybS5oYW5kbGVQeFggPSB0aXBYO1xuICAgIHRoaXMudHJhbnNmb3JtLmhhbmRsZVB4WSA9IHRpcFk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIEdsb3dpbmcgZ3VpZGUgdmVjdG9yXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gaXNEcmFnZ2luZ0hhbmRsZSA/ICcjZmRlMDQ3JyA6ICcjZjU5ZTBiJztcbiAgICBjdHgubGluZVdpZHRoID0gaXNEcmFnZ2luZ0hhbmRsZSA/IDMuNSA6IDIuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhvcmlnaW5YLCBvcmlnaW5ZKTtcbiAgICBjdHgubGluZVRvKHRpcFgsIHRpcFkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEV4dGVuZGVkIGZhaW50IHRyYWplY3RvcnkgcmF5XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjIyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDZdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh0aXBYLCB0aXBZKTtcbiAgICBjdHgubGluZVRvKFxuICAgICAgb3JpZ2luWCArIE1hdGguY29zKHRoZXRhUmFkKSAqIChzY2FsZSAqIDMuOCksXG4gICAgICBvcmlnaW5ZIC0gTWF0aC5zaW4odGhldGFSYWQpICogKHNjYWxlICogMy44KVxuICAgICk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBBcnJvd2hlYWRcbiAgICBjb25zdCBoZWFkTGVuID0gMTE7XG4gICAgY29uc3QgYW5nbGVDYW52YXMgPSAtdGhldGFSYWQ7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh0aXBYLCB0aXBZKTtcbiAgICBjdHgubGluZVRvKFxuICAgICAgdGlwWCAtIGhlYWRMZW4gKiBNYXRoLmNvcyhhbmdsZUNhbnZhcyAtIDAuMzgpLFxuICAgICAgdGlwWSAtIGhlYWRMZW4gKiBNYXRoLnNpbihhbmdsZUNhbnZhcyAtIDAuMzgpXG4gICAgKTtcbiAgICBjdHgubGluZVRvKFxuICAgICAgdGlwWCAtIGhlYWRMZW4gKiBNYXRoLmNvcyhhbmdsZUNhbnZhcyArIDAuMzgpLFxuICAgICAgdGlwWSAtIGhlYWRMZW4gKiBNYXRoLnNpbihhbmdsZUNhbnZhcyArIDAuMzgpXG4gICAgKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEludGVyYWN0aXZlIGRyYWcgcmV0aWNsZSByaW5nXG4gICAgY29uc3QgcHVsc2UgPSBoaWdobGlnaHRKZXQgPyAxICsgMC4yOCAqIE1hdGguc2luKHNpbVRpbWUgKiA1LjUpIDogMTtcbiAgICBjb25zdCByaW5nUiA9IChpc0RyYWdnaW5nSGFuZGxlID8gMTkgOiAxNSkgKiBwdWxzZTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0RyYWdnaW5nSGFuZGxlXG4gICAgICA/ICcjZmVmMDhhJ1xuICAgICAgOiBoaWdobGlnaHRKZXRcbiAgICAgID8gJyMzOGJkZjgnXG4gICAgICA6ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC44NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSBoaWdobGlnaHRKZXQgfHwgaXNEcmFnZ2luZ0hhbmRsZSA/IDIuNSA6IDEuODtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0aXBYLCB0aXBZLCByaW5nUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuMjIpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0aXBYLCB0aXBZLCByaW5nUiAqIDAuNjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQbGFzbWFCbG9icyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzaW06IEpldFNpbXVsYXRpb24sXG4gICAgb3JpZ2luWDogbnVtYmVyLFxuICAgIG9yaWdpblk6IG51bWJlcixcbiAgICBzY2FsZTogbnVtYmVyLFxuICAgIHNob3dTa3lQcm9qZWN0aW9uOiBib29sZWFuLFxuICAgIGVhcnRoUHhYOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBibG9iIG9mIHNpbS5ibG9icykge1xuICAgICAgLy8gUGxhc21hIHRyYWlsXG4gICAgICBpZiAoYmxvYi50cmFpbC5sZW5ndGggPiAxKSB7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGJsb2IuYWN0aXZlXG4gICAgICAgICAgPyAncmdiYSgyNTEsIDE5MSwgMzYsIDAuNTUpJ1xuICAgICAgICAgIDogJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjIwKSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBibG9iLmFjdGl2ZSA/IDMgOiAxLjg7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBibG9iLnRyYWlsLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgcCA9IGJsb2IudHJhaWxbaV07XG4gICAgICAgICAgY29uc3Qgc3ggPSBvcmlnaW5YICsgcC54ICogc2NhbGU7XG4gICAgICAgICAgY29uc3Qgc3kgPSBvcmlnaW5ZIC0gcC55ICogc2NhbGU7XG4gICAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oc3gsIHN5KTtcbiAgICAgICAgICBlbHNlIGN0eC5saW5lVG8oc3gsIHN5KTtcbiAgICAgICAgfVxuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG5cbiAgICAgIGlmICghYmxvYi5hY3RpdmUpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBieCA9IG9yaWdpblggKyBibG9iLnggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGJ5ID0gb3JpZ2luWSAtIGJsb2IueSAqIHNjYWxlO1xuXG4gICAgICAvLyBPcHRpb25hbCBTa3ktUGxhbmUgUHJvamVjdGlvbiBsaW5lIHRvIHRlbGVzY29wZSBzY3JlZW5cbiAgICAgIGlmIChzaG93U2t5UHJvamVjdGlvbikge1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgzNCwgMjExLCAyMzgsIDAuMzIpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs0LCA0XSk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhieCwgYnkpO1xuICAgICAgICBjdHgubGluZVRvKGVhcnRoUHhYLCBieSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gR2xvd2luZyBwbGFzbWEga25vdFxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGNvbnN0IGdsb3cgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoYngsIGJ5LCAxLCBieCwgYnksIDE4KTtcbiAgICAgIGdsb3cuYWRkQ29sb3JTdG9wKDAsICcjZmZmZmZmJyk7XG4gICAgICBnbG93LmFkZENvbG9yU3RvcCgwLjI4LCAnI2ZkZTA0NycpO1xuICAgICAgZ2xvdy5hZGRDb2xvclN0b3AoMC42NSwgJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMC42NSknKTtcbiAgICAgIGdsb3cuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI0NCwgMTE0LCAxODIsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ2xvdztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYngsIGJ5LCAxOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gQ29yZSBsYWJlbCBzaG93aW5nIHRydWUgc3BlZWQgPCBjXG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZlZjA4YSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgY3R4LmZpbGxUZXh0KGB2ID0gJHtibG9iLmJldGEudG9GaXhlZCgyKX1jYCwgYnggKyAxMiwgYnkgLSAxMCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1F1YXNhckNvcmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgb3JpZ2luWDogbnVtYmVyLFxuICAgIG9yaWdpblk6IG51bWJlcixcbiAgICBzaW1UaW1lOiBudW1iZXIsXG4gICAgcXVhc2FyUHVsc2U6IG51bWJlcixcbiAgICBpc0NvbXBhY3Q6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCBiYXNlUiA9IGlzQ29tcGFjdCA/IDE2IDogMjA7XG4gICAgY29uc3QgY29yb25hUiA9IGJhc2VSICogKDIuMiArIDAuMTIgKiBNYXRoLnNpbihzaW1UaW1lICogMy4yKSArIHF1YXNhclB1bHNlICogMC43KTtcblxuICAgIC8vIE91dGVyIGFjY3JldGlvbiBnbG93XG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChvcmlnaW5YLCBvcmlnaW5ZLCAzLCBvcmlnaW5YLCBvcmlnaW5ZLCBjb3JvbmFSKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnI2ZmZmZmZicpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuMjIsICcjMzhiZGY4Jyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41MiwgJ3JnYmEoMTY4LCA4NSwgMjQ3LCAwLjQ1KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE1LCAyMywgNDIsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMob3JpZ2luWCwgb3JpZ2luWSwgY29yb25hUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBUaWx0ZWQgYWNjcmV0aW9uIGRpc2sgZWxsaXBzZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC43OCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKG9yaWdpblgsIG9yaWdpblksIGJhc2VSICogMS40NSwgYmFzZVIgKiAwLjQyLCAtMC40NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEV2ZW50IGhvcml6b24gY2VudGVyXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDIwNjE3JztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM4YmRmOCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhvcmlnaW5YLCBvcmlnaW5ZLCBiYXNlUiAqIDAuNDIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIExhYmVsXG4gICAgY3R4LmZvbnQgPSBgNzAwICR7aXNDb21wYWN0ID8gMTEgOiAxMn1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNiYWU2ZmQnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ1FVQVNBUiBDT1JFJywgb3JpZ2luWCwgb3JpZ2luWSArIGJhc2VSICsgMjApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUZWxlc2NvcGVTdGF0aW9uKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHNpbTogSmV0U2ltdWxhdGlvbixcbiAgICBlYXJ0aFB4WDogbnVtYmVyLFxuICAgIG9yaWdpblk6IG51bWJlcixcbiAgICBzY2FsZTogbnVtYmVyLFxuICAgIHNob3dTa3lQcm9qZWN0aW9uOiBib29sZWFuLFxuICAgIGJldGFBcHBhcmVudDogbnVtYmVyLFxuICAgIGlzQ29tcGFjdDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IHN0cmlwVG9wID0gTWF0aC5tYXgoNTQsIG9yaWdpblkgLSBzY2FsZSAqIDIuNTUpO1xuICAgIGNvbnN0IHN0cmlwQm90dG9tID0gb3JpZ2luWSArIDE0O1xuXG4gICAgLy8gVmVydGljYWwgU2t5LVBsYW5lIFRlbGVzY29wZSBEZXRlY3RvciBsaW5lXG4gICAgY3R4LnN0cm9rZVN0eWxlID1cbiAgICAgIHNpbS50ZWxlc2NvcGVGbGFzaCA+IDAuMVxuICAgICAgICA/IGByZ2JhKDM0LCAyMTEsIDIzOCwgJHsoMC41NSArIHNpbS50ZWxlc2NvcGVGbGFzaCAqIDAuNDUpLnRvRml4ZWQoMil9KWBcbiAgICAgICAgOiAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGVhcnRoUHhYLCBzdHJpcFRvcCk7XG4gICAgY3R4LmxpbmVUbyhlYXJ0aFB4WCwgc3RyaXBCb3R0b20pO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFNreS1wbGFuZSBiYWNrZHJvcCBjb2x1bW5cbiAgICBjb25zdCBjb2xXID0gaXNDb21wYWN0ID8gMTggOiAyNDtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDIzLCA0MiwgMC43MiknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5maWxsUmVjdChlYXJ0aFB4WCArIDYsIHN0cmlwVG9wLCBjb2xXLCBzdHJpcEJvdHRvbSAtIHN0cmlwVG9wKTtcbiAgICBjdHguc3Ryb2tlUmVjdChlYXJ0aFB4WCArIDYsIHN0cmlwVG9wLCBjb2xXLCBzdHJpcEJvdHRvbSAtIHN0cmlwVG9wKTtcblxuICAgIC8vIERyYXcgb2JzZXJ2ZWQgc2t5IGJsaXBzIG9uIHRoZSBUZWxlc2NvcGUgU2t5LVBsYW5lIFN0cmlwXG4gICAgZm9yIChjb25zdCBibGlwIG9mIHNpbS5za3lCbGlwcykge1xuICAgICAgY29uc3QgcHkgPSBvcmlnaW5ZIC0gYmxpcC55ICogc2NhbGU7XG4gICAgICBpZiAocHkgPCBzdHJpcFRvcCB8fCBweSA+IHN0cmlwQm90dG9tKSBjb250aW51ZTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNDQsIDExNCwgMTgyLCAke2JsaXAuYWxwaGEudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoZWFydGhQeFggKyA2ICsgY29sVyAqIDAuNSwgcHksIDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gUmVmZXJlbmNlIDEuMGMgcGhvdG9uIG1hcmtlciB2cyBBcHBhcmVudCBCbG9iIHdoZW4gU2t5LVBsYW5lIFByb2plY3Rpb24gaXMgYWN0aXZlXG4gICAgaWYgKHNob3dTa3lQcm9qZWN0aW9uICYmIHNpbS5yZWZQaG90b25TdGFydCAhPT0gbnVsbCkge1xuICAgICAgY29uc3QgZWxhcHNlZCA9IHNpbS5zaW1UaW1lIC0gc2ltLnJlZlBob3RvblN0YXJ0O1xuICAgICAgaWYgKGVsYXBzZWQgPj0gMCAmJiBlbGFwc2VkIDwgMi42KSB7XG4gICAgICAgIGNvbnN0IHJlZlkgPSBvcmlnaW5ZIC0gKHNpbS5yZWZQaG90b25CYXNlWSArIGVsYXBzZWQgKiAxLjApICogc2NhbGU7XG4gICAgICAgIGlmIChyZWZZID49IHN0cmlwVG9wICYmIHJlZlkgPD0gc3RyaXBCb3R0b20pIHtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMyMmQzZWUnO1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHguYXJjKGVhcnRoUHhYICsgNiArIGNvbFcgKiAwLjUsIHJlZlksIDQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNjdlOGY5JztcbiAgICAgICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgICAgIGN0eC5maWxsVGV4dCgnMS4wYycsIGVhcnRoUHhYICsgY29sVyArIDEwLCByZWZZICsgMyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBFYXJ0aCAmIFJhZGlvIERpc2ggSWNvbiBhdCAoZWFydGhQeFgsIG9yaWdpblkpXG4gICAgY29uc3QgZWFydGhSID0gaXNDb21wYWN0ID8gMTEgOiAxNDtcbiAgICBjb25zdCBlYXJ0aEdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICBlYXJ0aFB4WCAtIDMsXG4gICAgICBvcmlnaW5ZIC0gMyxcbiAgICAgIDIsXG4gICAgICBlYXJ0aFB4WCxcbiAgICAgIG9yaWdpblksXG4gICAgICBlYXJ0aFIgKiAxLjZcbiAgICApO1xuICAgIGVhcnRoR3JhZC5hZGRDb2xvclN0b3AoMCwgJyM2MGE1ZmEnKTtcbiAgICBlYXJ0aEdyYWQuYWRkQ29sb3JTdG9wKDAuNjUsICcjMWQ0ZWQ4Jyk7XG4gICAgZWFydGhHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyOSwgNzgsIDIxNiwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZWFydGhHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGVhcnRoUHhYLCBvcmlnaW5ZLCBlYXJ0aFIgKiAxLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gRWFydGggZGlza1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzI1NjNlYic7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc2ltLnRlbGVzY29wZUZsYXNoID4gMC4xNSA/ICcjNjdlOGY5JyA6ICcjOTNjNWZkJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhlYXJ0aFB4WCwgb3JpZ2luWSwgZWFydGhSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBNaW5pIHRlbGVzY29wZSBkaXNoIHBvaW50aW5nIGxlZnRcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2UyZThmMCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoZWFydGhQeFggLSBlYXJ0aFIgLSA2LCBvcmlnaW5ZLCA3LCAtTWF0aC5QSSAqIDAuNDIsIE1hdGguUEkgKiAwLjQyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBcnJpdmFsIGZsYXNoIHJpbmdcbiAgICBpZiAoc2ltLnRlbGVzY29wZUZsYXNoID4gMC4wNSkge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMzQsIDIxMSwgMjM4LCAke3NpbS50ZWxlc2NvcGVGbGFzaC50b0ZpeGVkKDIpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoZWFydGhQeFgsIG9yaWdpblksIGVhcnRoUiArICgxIC0gc2ltLnRlbGVzY29wZUZsYXNoKSAqIDI0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gTGFiZWxzXG4gICAgY3R4LmZvbnQgPSBgNzAwICR7aXNDb21wYWN0ID8gMTEgOiAxMn1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5M2M1ZmQnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ0VBUlRIJywgZWFydGhQeFgsIG9yaWdpblkgKyBlYXJ0aFIgKyAxOCk7XG4gICAgY3R4LmZvbnQgPSBgNjAwICR7aXNDb21wYWN0ID8gMTAgOiAxMX1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gYmV0YUFwcGFyZW50ID4gMS4wID8gJyNmNDcyYjYnIDogJyM2N2U4ZjknO1xuICAgIGN0eC5maWxsVGV4dCgnU0tZIFBMQU5FJywgZWFydGhQeFggKyA2ICsgY29sVyAqIDAuNSwgc3RyaXBUb3AgLSA4KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgR0xPU1NBUllfSVRFTVMsIE1JU1NJT05TLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vY29udGVudCc7XG5pbXBvcnQgdHlwZSB7IENvbmNlcHRDYXJkLCBSZWxhdGl2aXN0aWNNZXRyaWNzLCBUb29sSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnRMYWI6ICgpID0+IHZvaWQ7XG4gIG9uQW5nbGVJbnB1dDogKGRlZzogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkJldGFTZWxlY3Q6IChiZXRhOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uTGF1bmNoOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZVNsb3dNbzogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVUb29sOiAodG9vbDogVG9vbElkKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxBY3Rpb246ICgpID0+IHZvaWQ7XG4gIG9uT3Blbkdsb3NzYXJ5OiAoKSA9PiB2b2lkO1xuICBvbkNsb3NlR2xvc3Nhcnk6ICgpID0+IHZvaWQ7XG4gIG9uQ2xvc2VDb25jZXB0OiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiVUkge1xuICBwcml2YXRlIGh1ZExheWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9hc3RNc2c6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdmFsVHJ1ZVNwZWVkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxBbmdsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsQXBwYXJlbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1YkFwcGFyZW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxDb21wcmVzc2lvbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3ViQ29tcHJlc3Npb246IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYW5nbGVTbGlkZXI6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVyQW5nbGVSZWFkb3V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5CZXRhOTg6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkJldGE5OTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTGF1bmNoOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TbG93TW86IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgbWlzc2lvbkJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWlzc2lvblRhZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWlzc2lvblRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1pc3Npb25IaW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY29yZUJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5UdXRvcmlhbEFjdGlvbjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0b29sQnV0dG9uczogUmVjb3JkPFRvb2xJZCwgSFRNTEJ1dHRvbkVsZW1lbnQ+O1xuICBwcml2YXRlIHRvYXN0VGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuaHVkTGF5ZXIgPSB0aGlzLnJlcSgnaHVkLWxheWVyJyk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLnJlcSgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsID0gdGhpcy5yZXEoJ2NvbmNlcHQtbW9kYWwnKTtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwgPSB0aGlzLnJlcSgnZ2xvc3NhcnktbW9kYWwnKTtcbiAgICB0aGlzLnRvYXN0RWwgPSB0aGlzLnJlcSgnbWlsZXN0b25lLXRvYXN0Jyk7XG4gICAgdGhpcy50b2FzdFRpdGxlID0gdGhpcy5yZXEoJ3RvYXN0LXRpdGxlJyk7XG4gICAgdGhpcy50b2FzdE1zZyA9IHRoaXMucmVxKCd0b2FzdC1tc2cnKTtcblxuICAgIHRoaXMudmFsVHJ1ZVNwZWVkID0gdGhpcy5yZXEoJ3ZhbC10cnVlLXNwZWVkJyk7XG4gICAgdGhpcy52YWxBbmdsZSA9IHRoaXMucmVxKCd2YWwtYW5nbGUnKTtcbiAgICB0aGlzLnZhbEFwcGFyZW50ID0gdGhpcy5yZXEoJ3ZhbC1hcHBhcmVudCcpO1xuICAgIHRoaXMuc3ViQXBwYXJlbnQgPSB0aGlzLnJlcSgnc3ViLWFwcGFyZW50Jyk7XG4gICAgdGhpcy52YWxDb21wcmVzc2lvbiA9IHRoaXMucmVxKCd2YWwtY29tcHJlc3Npb24nKTtcbiAgICB0aGlzLnN1YkNvbXByZXNzaW9uID0gdGhpcy5yZXEoJ3N1Yi1jb21wcmVzc2lvbicpO1xuXG4gICAgdGhpcy5hbmdsZVNsaWRlciA9IHRoaXMucmVxKCdhbmdsZS1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuc2xpZGVyQW5nbGVSZWFkb3V0ID0gdGhpcy5yZXEoJ3NsaWRlci1hbmdsZS1yZWFkb3V0Jyk7XG4gICAgdGhpcy5idG5CZXRhOTggPSB0aGlzLnJlcSgnYnRuLWJldGEtOTgnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkJldGE5OSA9IHRoaXMucmVxKCdidG4tYmV0YS05OScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTGF1bmNoID0gdGhpcy5yZXEoJ2J0bi1sYXVuY2gnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blNsb3dNbyA9IHRoaXMucmVxKCdidG4tc2xvd21vJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5NdXRlID0gdGhpcy5yZXEoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLm1pc3Npb25CYW5uZXIgPSB0aGlzLnJlcSgnbWlzc2lvbi1iYW5uZXInKTtcbiAgICB0aGlzLm1pc3Npb25UYWcgPSB0aGlzLnJlcSgnbWlzc2lvbi10YWcnKTtcbiAgICB0aGlzLm1pc3Npb25UZXh0ID0gdGhpcy5yZXEoJ21pc3Npb24tdGV4dCcpO1xuICAgIHRoaXMubWlzc2lvbkhpbnQgPSB0aGlzLnJlcSgnbWlzc2lvbi1oaW50Jyk7XG4gICAgdGhpcy5zY29yZUJhZGdlID0gdGhpcy5yZXEoJ3Njb3JlLWJhZGdlJyk7XG4gICAgdGhpcy5idG5UdXRvcmlhbEFjdGlvbiA9IHRoaXMucmVxKCdidG4tdHV0b3JpYWwtYWN0aW9uJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnRvb2xCdXR0b25zID0ge1xuICAgICAgc2t5UGxhbmU6IHRoaXMucmVxKCd0b29sLXNreVBsYW5lJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICB3YXZlZnJvbnRSdWxlcjogdGhpcy5yZXEoJ3Rvb2wtd2F2ZWZyb250UnVsZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIGJlYW1pbmdNZXRlcjogdGhpcy5yZXEoJ3Rvb2wtYmVhbWluZ01ldGVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgfTtcblxuICAgIC8vIFBvcHVsYXRlIGdsb3NzYXJ5IG9uY2VcbiAgICB0aGlzLnJlbmRlckdsb3NzYXJ5KCk7XG5cbiAgICAvLyBXaXJlIGV2ZW50c1xuICAgIHRoaXMucmVxKCdidG4tc3RhcnQtbGFiJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25TdGFydExhYigpKTtcbiAgICB0aGlzLmFuZ2xlU2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY2FsbGJhY2tzLm9uQW5nbGVJbnB1dChwYXJzZUZsb2F0KHRoaXMuYW5nbGVTbGlkZXIudmFsdWUpKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bkJldGE5OC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGNhbGxiYWNrcy5vbkJldGFTZWxlY3QoMC45OCkpO1xuICAgIHRoaXMuYnRuQmV0YTk5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gY2FsbGJhY2tzLm9uQmV0YVNlbGVjdCgwLjk5KSk7XG4gICAgdGhpcy5idG5MYXVuY2guYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25MYXVuY2goKSk7XG4gICAgdGhpcy5idG5TbG93TW8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25Ub2dnbGVTbG93TW8oKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgICB0aGlzLmJ0blR1dG9yaWFsQWN0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gY2FsbGJhY2tzLm9uVHV0b3JpYWxBY3Rpb24oKSk7XG5cbiAgICB0aGlzLnJlcSgnYnRuLWdsb3NzYXJ5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25PcGVuR2xvc3NhcnkoKSk7XG4gICAgdGhpcy5yZXEoJ2J0bi1nbG9zc2FyeS1jbG9zZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gY2FsbGJhY2tzLm9uQ2xvc2VHbG9zc2FyeSgpKTtcbiAgICB0aGlzLnJlcSgnYnRuLWNvbmNlcHQtY2xvc2UnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGNhbGxiYWNrcy5vbkNsb3NlQ29uY2VwdCgpKTtcblxuICAgIGZvciAoY29uc3QgaWQgb2YgWydza3lQbGFuZScsICd3YXZlZnJvbnRSdWxlcicsICdiZWFtaW5nTWV0ZXInXSBhcyBUb29sSWRbXSkge1xuICAgICAgdGhpcy50b29sQnV0dG9uc1tpZF0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25Ub2dnbGVUb29sKGlkKSk7XG4gICAgfVxuXG4gICAgLy8gQ2xvc2UgbW9kYWxzIHdoZW4gdGFwcGluZyBiYWNrZHJvcFxuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMuZ2xvc3NhcnlNb2RhbCkgY2FsbGJhY2tzLm9uQ2xvc2VHbG9zc2FyeSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZXEoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgcmVxdWlyZWQgVUkgZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gZWw7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMucmVxKCdnbG9zc2FyeS1saXN0Jyk7XG4gICAgY29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBHTE9TU0FSWV9JVEVNUykge1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnZ2xvc3NhcnktZW50cnknO1xuXG4gICAgICBjb25zdCB0ZXJtUm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICB0ZXJtUm93LmNsYXNzTmFtZSA9ICdnbG9zc2FyeS10ZXJtJztcbiAgICAgIGNvbnN0IHRlcm1OYW1lID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgdGVybU5hbWUudGV4dENvbnRlbnQgPSBpdGVtLnRlcm07XG4gICAgICB0ZXJtUm93LmFwcGVuZENoaWxkKHRlcm1OYW1lKTtcblxuICAgICAgaWYgKGl0ZW0uc3ltYm9sKSB7XG4gICAgICAgIGNvbnN0IHN5bSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgc3ltLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1zeW1ib2wnO1xuICAgICAgICBzeW0udGV4dENvbnRlbnQgPSBpdGVtLnN5bWJvbDtcbiAgICAgICAgdGVybVJvdy5hcHBlbmRDaGlsZChzeW0pO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBkZWYgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGRlZi5jbGFzc05hbWUgPSAnZ2xvc3NhcnktZGVmJztcbiAgICAgIGRlZi50ZXh0Q29udGVudCA9IGl0ZW0ucGxhaW5EZWZpbml0aW9uO1xuXG4gICAgICBjb25zdCBleCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZXguY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWV4JztcbiAgICAgIGV4LnRleHRDb250ZW50ID0gYEV4YW1wbGU6ICR7aXRlbS5leGFtcGxlfWA7XG5cbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQodGVybVJvdyk7XG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGRlZik7XG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGV4KTtcbiAgICAgIGNvbnRhaW5lci5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlKGhhc1NhdmVkUHJvZ3Jlc3M6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZExheWVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGNvbnN0IHN0YXJ0QnRuID0gdGhpcy5yZXEoJ2J0bi1zdGFydC1sYWInKTtcbiAgICBzdGFydEJ0bi50ZXh0Q29udGVudCA9IGhhc1NhdmVkUHJvZ3Jlc3MgPyAnQ09OVElOVUUgTEFCJyA6ICdTVEFSVCBMQUInO1xuICB9XG5cbiAgcHVibGljIHNob3dHYW1lcGxheSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZExheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVRlbGVtZXRyeShtZXRyaWNzOiBSZWxhdGl2aXN0aWNNZXRyaWNzKTogdm9pZCB7XG4gICAgdGhpcy52YWxUcnVlU3BlZWQudGV4dENvbnRlbnQgPSBgJHttZXRyaWNzLmJldGEudG9GaXhlZCgyKX1jYDtcbiAgICB0aGlzLnZhbEFuZ2xlLnRleHRDb250ZW50ID0gYCR7bWV0cmljcy50aGV0YURlZy50b0ZpeGVkKDEpfVx1MDBCMGA7XG4gICAgdGhpcy5zbGlkZXJBbmdsZVJlYWRvdXQudGV4dENvbnRlbnQgPSBgJHttZXRyaWNzLnRoZXRhRGVnLnRvRml4ZWQoMSl9XHUwMEIwYDtcbiAgICBpZiAoZG9jdW1lbnQuYWN0aXZlRWxlbWVudCAhPT0gdGhpcy5hbmdsZVNsaWRlcikge1xuICAgICAgdGhpcy5hbmdsZVNsaWRlci52YWx1ZSA9IG1ldHJpY3MudGhldGFEZWcudG9GaXhlZCgxKTtcbiAgICB9XG5cbiAgICB0aGlzLnZhbEFwcGFyZW50LnRleHRDb250ZW50ID0gYCR7bWV0cmljcy5iZXRhQXBwYXJlbnQudG9GaXhlZCgyKX1jYDtcbiAgICBpZiAobWV0cmljcy5pc1N1cGVybHVtaW5hbCkge1xuICAgICAgdGhpcy52YWxBcHBhcmVudC5jbGFzc0xpc3QuYWRkKCdzdXBlcmx1bWluYWwnKTtcbiAgICAgIHRoaXMuc3ViQXBwYXJlbnQudGV4dENvbnRlbnQgPSAnU3VwZXJsdW1pbmFsIElsbHVzaW9uISc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudmFsQXBwYXJlbnQuY2xhc3NMaXN0LnJlbW92ZSgnc3VwZXJsdW1pbmFsJyk7XG4gICAgICB0aGlzLnN1YkFwcGFyZW50LnRleHRDb250ZW50ID0gJ1N1Ymx1bWluYWwgKE5vcm1hbCknO1xuICAgIH1cblxuICAgIHRoaXMudmFsQ29tcHJlc3Npb24udGV4dENvbnRlbnQgPSBgJHttZXRyaWNzLmNvbXByZXNzaW9uLnRvRml4ZWQoMSl9XHUwMEQ3YDtcbiAgICB0aGlzLnN1YkNvbXByZXNzaW9uLnRleHRDb250ZW50ID0gYFx1MDM5NHRfb2JzID0gJHttZXRyaWNzLnRpbWVGYWN0b3IudG9GaXhlZCgyKX0gXHUwMzk0dF9lbWl0YDtcblxuICAgIHRoaXMuYnRuQmV0YTk4LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIE1hdGguYWJzKG1ldHJpY3MuYmV0YSAtIDAuOTgpIDwgMC4wMDQpO1xuICAgIHRoaXMuYnRuQmV0YTk5LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIE1hdGguYWJzKG1ldHJpY3MuYmV0YSAtIDAuOTkpIDwgMC4wMDQpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVNjb3JlKHNjb3JlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNjb3JlQmFkZ2UudGV4dENvbnRlbnQgPSBgJHtzY29yZX0gUFRTYDtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVTbG93TW8oaXNTbG93OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5TbG93TW8uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaXNTbG93KTtcbiAgICB0aGlzLmJ0blNsb3dNby50ZXh0Q29udGVudCA9IGlzU2xvdyA/ICdTbG93LU1vOiBPbicgOiAnU2xvdy1Nbyc7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlTXV0ZShtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ0F1ZGlvOiBPZmYnIDogJ0F1ZGlvOiBPbic7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlVG9vbHModW5sb2NrZWQ6IFNldDxUb29sSWQ+LCBhY3RpdmU6IFNldDxUb29sSWQ+KTogdm9pZCB7XG4gICAgY29uc3QgbGFiZWxzOiBSZWNvcmQ8VG9vbElkLCBzdHJpbmc+ID0ge1xuICAgICAgc2t5UGxhbmU6ICdTa3ktUGxhbmUnLFxuICAgICAgd2F2ZWZyb250UnVsZXI6ICdWTEJJIFJ1bGVyJyxcbiAgICAgIGJlYW1pbmdNZXRlcjogJ0JlYW1pbmcnLFxuICAgIH07XG4gICAgZm9yIChjb25zdCBpZCBvZiBbJ3NreVBsYW5lJywgJ3dhdmVmcm9udFJ1bGVyJywgJ2JlYW1pbmdNZXRlciddIGFzIFRvb2xJZFtdKSB7XG4gICAgICBjb25zdCBidG4gPSB0aGlzLnRvb2xCdXR0b25zW2lkXTtcbiAgICAgIGNvbnN0IGlzVW5sb2NrZWQgPSB1bmxvY2tlZC5oYXMoaWQpO1xuICAgICAgY29uc3QgaXNBY3RpdmUgPSBhY3RpdmUuaGFzKGlkKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdsb2NrZWQnLCAhaXNVbmxvY2tlZCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaXNVbmxvY2tlZCAmJiBpc0FjdGl2ZSk7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBpc1VubG9ja2VkID8gbGFiZWxzW2lkXSA6IGBcdUQ4M0RcdUREMTIgJHtsYWJlbHNbaWRdfWA7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNob3dUdXRvcmlhbFN0ZXAoc3RlcEluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbTWF0aC5taW4oc3RlcEluZGV4LCBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKV07XG4gICAgdGhpcy5taXNzaW9uQmFubmVyLmNsYXNzTmFtZSA9ICdtaXNzaW9uLWJhbm5lciB0dXRvcmlhbCc7XG4gICAgdGhpcy5taXNzaW9uVGFnLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICB0aGlzLm1pc3Npb25UZXh0LnRleHRDb250ZW50ID0gc3RlcC5pbnN0cnVjdGlvbjtcbiAgICB0aGlzLm1pc3Npb25IaW50LnRleHRDb250ZW50ID0gc3RlcC5oaW50O1xuICAgIHRoaXMubWlzc2lvbkhpbnQuY2xhc3NOYW1lID0gJ21pc3Npb24taGludCc7XG4gICAgdGhpcy5idG5UdXRvcmlhbEFjdGlvbi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0blR1dG9yaWFsQWN0aW9uLnRleHRDb250ZW50ID1cbiAgICAgIHN0ZXBJbmRleCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxID8gJ0ZpbmlzaCBUdXRvcmlhbCcgOiAnU2tpcCc7XG4gIH1cblxuICBwdWJsaWMgc2hvd01pc3Npb24obWlzc2lvbkluZGV4OiBudW1iZXIsIGNvbXBsZXRlZENvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blR1dG9yaWFsQWN0aW9uLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGlmIChtaXNzaW9uSW5kZXggPj0gTUlTU0lPTlMubGVuZ3RoKSB7XG4gICAgICB0aGlzLm1pc3Npb25CYW5uZXIuY2xhc3NOYW1lID0gJ21pc3Npb24tYmFubmVyIGNvbXBsZXRlJztcbiAgICAgIHRoaXMubWlzc2lvblRhZy50ZXh0Q29udGVudCA9IGBBTEwgJHtNSVNTSU9OUy5sZW5ndGh9IE1JU1NJT05TIENPTVBMRVRFIFx1MDBCNyBGUkVFIE9CU0VSVkFUT1JZYDtcbiAgICAgIHRoaXMubWlzc2lvblRleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAnRXhwZXJpbWVudCBmcmVlbHkhIENvbXBhcmUgMC45OGMgdnMuIDAuOTljIGpldHMsIHRvZ2dsZSBhbGwgb2JzZXJ2YXRvcnkgdG9vbHMsIGFuZCBleHBsb3JlIGhvdyBsaWdodC1jb25lIGdlb21ldHJ5IGNyZWF0ZXMgYXBwYXJlbnQgc3VwZXJsdW1pbmFsIG1vdGlvbi4nO1xuICAgICAgdGhpcy5taXNzaW9uSGludC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBtID0gTUlTU0lPTlNbbWlzc2lvbkluZGV4XTtcbiAgICB0aGlzLm1pc3Npb25CYW5uZXIuY2xhc3NOYW1lID0gJ21pc3Npb24tYmFubmVyJztcbiAgICB0aGlzLm1pc3Npb25UYWcudGV4dENvbnRlbnQgPSBgJHttLmNvZGV9ICgke2NvbXBsZXRlZENvdW50fS8ke01JU1NJT05TLmxlbmd0aH0pIFx1MDBCNyAke20udGl0bGV9YDtcbiAgICB0aGlzLm1pc3Npb25UZXh0LnRleHRDb250ZW50ID0gbS5vYmplY3RpdmU7XG4gICAgdGhpcy5taXNzaW9uSGludC50ZXh0Q29udGVudCA9IG0uYnJpZWY7XG4gICAgdGhpcy5taXNzaW9uSGludC5jbGFzc05hbWUgPSAnbWlzc2lvbi1oaW50JztcbiAgfVxuXG4gIHB1YmxpYyBzaG93TWlzc2lvbkZlZWRiYWNrKG1lc3NhZ2U6IHN0cmluZywgaXNTdWNjZXNzOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uSGludC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5taXNzaW9uSGludC5jbGFzc05hbWUgPSBpc1N1Y2Nlc3MgPyAnbWlzc2lvbi1oaW50IHN1Y2Nlc3MnIDogJ21pc3Npb24taGludCc7XG4gIH1cblxuICBwdWJsaWMgc2hvd0NvbmNlcHQoY2FyZDogQ29uY2VwdENhcmQpOiB2b2lkIHtcbiAgICB0aGlzLnJlcSgnY29uY2VwdC10YWcnKS50ZXh0Q29udGVudCA9IGNhcmQudGFnO1xuICAgIHRoaXMucmVxKCdjb25jZXB0LXRpdGxlJykudGV4dENvbnRlbnQgPSBjYXJkLnRpdGxlO1xuICAgIHRoaXMucmVxKCdjb25jZXB0LXN1bW1hcnknKS50ZXh0Q29udGVudCA9IGNhcmQuc3VtbWFyeTtcbiAgICB0aGlzLnJlcSgnY29uY2VwdC1hbmFsb2d5JykudGV4dENvbnRlbnQgPSBjYXJkLmFuYWxvZ3k7XG4gICAgdGhpcy5yZXEoJ2NvbmNlcHQtZm9ybXVsYS1sYWJlbCcpLnRleHRDb250ZW50ID0gY2FyZC5mb3JtdWxhTGFiZWw7XG4gICAgdGhpcy5yZXEoJ2NvbmNlcHQtZm9ybXVsYS10ZXh0JykudGV4dENvbnRlbnQgPSBjYXJkLmZvcm11bGFUZXh0O1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGhpZGVDb25jZXB0KCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIGlzQ29uY2VwdE9wZW4oKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuICF0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgaGlkZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QodGl0bGU6IHN0cmluZywgbWVzc2FnZTogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdFRpdGxlLnRleHRDb250ZW50ID0gdGl0bGU7XG4gICAgdGhpcy50b2FzdE1zZy50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVvdXQpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICB0aGlzLnRvYXN0VGltZW91dCA9IG51bGw7XG4gICAgfSwgMzYwMCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENPTkNFUFRfQ0FSRFMsIE1JU1NJT05TIH0gZnJvbSAnLi9jb250ZW50JztcbmltcG9ydCB7IGNsYW1wQW5nbGUsIGV2YWx1YXRlTWlzc2lvbiB9IGZyb20gJy4vcGh5c2ljcyc7XG5pbXBvcnQgeyBMYWJSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHsgSmV0U2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IENvbmNlcHRJZCwgUGxhc21hQmxvYiwgUmVsYXRpdmlzdGljTWV0cmljcywgU2F2ZURhdGEsIFNjcmVlblN0YXRlLCBUb29sSWQgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IExhYlVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3N1cGVybHVtaW5hbF9qZXRfbGFiX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgY29tcGxldGVkTWlzc2lvbnM6IFtdLFxuICB1bmxvY2tlZFRvb2xzOiBbXSxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdHV0b3JpYWxEb25lOiBmYWxzZSxcbiAgc2NvcmU6IDAsXG4gIGJlc3RBcHBhcmVudDogMCxcbn07XG5cbmZ1bmN0aW9uIGh5ZHJhdGVTYXZlKHJhdzogdW5rbm93bik6IFNhdmVEYXRhIHtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4ge1xuICAgICAgLi4uREVGQVVMVF9TQVZFLFxuICAgICAgY29tcGxldGVkTWlzc2lvbnM6IFtdLFxuICAgICAgdW5sb2NrZWRUb29sczogW10sXG4gICAgICBzZWVuQ29uY2VwdHM6IFtdLFxuICAgIH07XG4gIH1cbiAgY29uc3Qgb2JqID0gcmF3IGFzIFBhcnRpYWw8U2F2ZURhdGE+O1xuICBjb25zdCB2YWxpZFRvb2xzID0gbmV3IFNldDxUb29sSWQ+KFsnc2t5UGxhbmUnLCAnd2F2ZWZyb250UnVsZXInLCAnYmVhbWluZ01ldGVyJ10pO1xuICBjb25zdCB2YWxpZENvbmNlcHRzID0gbmV3IFNldDxDb25jZXB0SWQ+KFsnc3VwZXJsdW1pbmFsJywgJ2NvbXByZXNzaW9uJywgJ2JlYW1pbmcnLCAncGVha0FuZ2xlJ10pO1xuXG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBjb21wbGV0ZWRNaXNzaW9uczogQXJyYXkuaXNBcnJheShvYmouY29tcGxldGVkTWlzc2lvbnMpXG4gICAgICA/IG9iai5jb21wbGV0ZWRNaXNzaW9ucy5maWx0ZXIoKG4pOiBuIGlzIG51bWJlciA9PiBOdW1iZXIuaXNGaW5pdGUobikpXG4gICAgICA6IFtdLFxuICAgIHVubG9ja2VkVG9vbHM6IEFycmF5LmlzQXJyYXkob2JqLnVubG9ja2VkVG9vbHMpXG4gICAgICA/IG9iai51bmxvY2tlZFRvb2xzLmZpbHRlcigodCk6IHQgaXMgVG9vbElkID0+IHZhbGlkVG9vbHMuaGFzKHQgYXMgVG9vbElkKSlcbiAgICAgIDogW10sXG4gICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KG9iai5zZWVuQ29uY2VwdHMpXG4gICAgICA/IG9iai5zZWVuQ29uY2VwdHMuZmlsdGVyKChjKTogYyBpcyBDb25jZXB0SWQgPT4gdmFsaWRDb25jZXB0cy5oYXMoYyBhcyBDb25jZXB0SWQpKVxuICAgICAgOiBbXSxcbiAgICB0dXRvcmlhbERvbmU6IEJvb2xlYW4ob2JqLnR1dG9yaWFsRG9uZSksXG4gICAgc2NvcmU6IE51bWJlci5pc0Zpbml0ZShvYmouc2NvcmUpID8gTnVtYmVyKG9iai5zY29yZSkgOiAwLFxuICAgIGJlc3RBcHBhcmVudDogTnVtYmVyLmlzRmluaXRlKG9iai5iZXN0QXBwYXJlbnQpID8gTnVtYmVyKG9iai5iZXN0QXBwYXJlbnQpIDogMCxcbiAgfTtcbn1cblxuY2xhc3MgU3VwZXJsdW1pbmFsSmV0TGFiQXBwIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBMYWJSZW5kZXJlcjtcbiAgcHJpdmF0ZSBzaW06IEpldFNpbXVsYXRpb247XG4gIHByaXZhdGUgdWk6IExhYlVJO1xuICBwcml2YXRlIGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgbXV0ZVN0b3JhZ2VLZXk6ICdzdXBlcmx1bWluYWxfamV0X2xhYl9tdXRlJyxcbiAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICB9KTtcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHNhdmU6IFNhdmVEYXRhID0gaHlkcmF0ZVNhdmUobnVsbCk7XG4gIHByaXZhdGUgdW5sb2NrZWRUb29scyA9IG5ldyBTZXQ8VG9vbElkPigpO1xuICBwcml2YXRlIGFjdGl2ZVRvb2xzID0gbmV3IFNldDxUb29sSWQ+KCk7XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxDb25jZXB0SWQ+KCk7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuICBwcml2YXRlIG1pc3Npb25JbmRleCA9IDA7XG4gIHByaXZhdGUgaXNTbG93TW8gPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nSmV0ID0gZmFsc2U7XG4gIHByaXZhdGUgYXVkaW9Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdEFuZ2xlVGlja0RlZyA9IDYwO1xuICBwcml2YXRlIGxhc3RSYWZUaW1lID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYi1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gICAgaWYgKCFjYW52YXMpIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjbGFiLWNhbnZhcycpO1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuXG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBMYWJSZW5kZXJlcihjYW52YXMpO1xuICAgIHRoaXMuc2ltID0gbmV3IEpldFNpbXVsYXRpb24oe1xuICAgICAgb25XYXZlZnJvbnRBcnJpdmU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wbGF5U2Z4U2FmZSgncGluZycsIDAuNDUpO1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMSkge1xuICAgICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgICAgICB0aGlzLnVpLnNob3dUdXRvcmlhbFN0ZXAoMik7XG4gICAgICAgICAgdGhpcy5tYXliZVRyaWdnZXJDb25jZXB0KCdzdXBlcmx1bWluYWwnKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIG9uQmxvYkV2YWx1YXRlZDogKGJsb2IsIG1ldHJpY3MpID0+IHtcbiAgICAgICAgdGhpcy5oYW5kbGVCbG9iRXZhbHVhdGVkKGJsb2IsIG1ldHJpY3MpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHRoaXMudWkgPSBuZXcgTGFiVUkoe1xuICAgICAgb25TdGFydExhYjogKCkgPT4gdGhpcy5zdGFydExhYigpLFxuICAgICAgb25BbmdsZUlucHV0OiAoZGVnKSA9PiB0aGlzLmhhbmRsZUFuZ2xlQ2hhbmdlKGRlZyksXG4gICAgICBvbkJldGFTZWxlY3Q6IChiZXRhKSA9PiB0aGlzLmhhbmRsZUJldGFDaGFuZ2UoYmV0YSksXG4gICAgICBvbkxhdW5jaDogKCkgPT4gdGhpcy5sYXVuY2hCbG9iKCksXG4gICAgICBvblRvZ2dsZVNsb3dNbzogKCkgPT4gdGhpcy50b2dnbGVTbG93TW8oKSxcbiAgICAgIG9uVG9nZ2xlVG9vbDogKHRvb2wpID0+IHRoaXMudG9nZ2xlVG9vbCh0b29sKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy50b2dnbGVNdXRlKCksXG4gICAgICBvblR1dG9yaWFsQWN0aW9uOiAoKSA9PiB0aGlzLmZpbmlzaFR1dG9yaWFsKCksXG4gICAgICBvbk9wZW5HbG9zc2FyeTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBsYXlTZnhTYWZlKCdjbGljaycsIDAuNSk7XG4gICAgICAgIHRoaXMudWkuc2hvd0dsb3NzYXJ5KCk7XG4gICAgICB9LFxuICAgICAgb25DbG9zZUdsb3NzYXJ5OiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGxheVNmeFNhZmUoJ2NsaWNrJywgMC40KTtcbiAgICAgICAgdGhpcy51aS5oaWRlR2xvc3NhcnkoKTtcbiAgICAgIH0sXG4gICAgICBvbkNsb3NlQ29uY2VwdDogKCkgPT4ge1xuICAgICAgICB0aGlzLnBsYXlTZnhTYWZlKCdjbGljaycsIDAuNSk7XG4gICAgICAgIHRoaXMudWkuaGlkZUNvbmNlcHQoKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRJbnB1dEV2ZW50cygpO1xuICAgIHRoaXMuZXhwb3NlV2luZG93SGFuZGxlKCk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICAvLyBMb2FkIGZvbnRzIGlmIGF2YWlsYWJsZSBiZWZvcmUgZmlyc3QgY2FudmFzIHRleHQgZHJhd1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIGlnbm9yZSBmb250IGxvYWRpbmcgZmFsbGJhY2tcbiAgICB9XG5cbiAgICAvLyBMb2FkIHNhdmVkIHByb2dyZXNzaW9uXG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YSB8IG51bGw+KFNBVkVfS0VZLCBudWxsKTtcbiAgICAgIHRoaXMuc2F2ZSA9IGh5ZHJhdGVTYXZlKHJhdyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLnNhdmUgPSBoeWRyYXRlU2F2ZShudWxsKTtcbiAgICB9XG5cbiAgICB0aGlzLnVubG9ja2VkVG9vbHMgPSBuZXcgU2V0KHRoaXMuc2F2ZS51bmxvY2tlZFRvb2xzKTtcbiAgICB0aGlzLmFjdGl2ZVRvb2xzID0gbmV3IFNldCh0aGlzLnNhdmUudW5sb2NrZWRUb29scyk7XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMgPSBuZXcgU2V0KHRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMpO1xuICAgIHRoaXMubWlzc2lvbkluZGV4ID0gdGhpcy5jb21wdXRlTmV4dE1pc3Npb25JbmRleCgpO1xuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9LRVldOiB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCkgfSksIHtcbiAgICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgIH0pO1xuXG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5yZW5kZXJlci5yZXNpemUoKSk7XG5cbiAgICAvLyBQcmVsb2FkIGF1ZGlvIGJ1ZmZlcnNcbiAgICB0aGlzLmF1ZGlvXG4gICAgICAubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9hbWJpZW50X3NwYWNlX2xhYi5tcDMnLFxuICAgICAgICBsYXVuY2g6ICdhc3NldHMvYXVkaW8vbGF1bmNoLndhdicsXG4gICAgICAgIHBpbmc6ICdhc3NldHMvYXVkaW8vd2F2ZWZyb250X3Bpbmcud2F2JyxcbiAgICAgICAgdGljazogJ2Fzc2V0cy9hdWRpby9hbmdsZV90aWNrLndhdicsXG4gICAgICAgIG1pbGVzdG9uZTogJ2Fzc2V0cy9hdWRpby9taWxlc3RvbmUud2F2JyxcbiAgICAgICAgaGludDogJ2Fzc2V0cy9hdWRpby9oaW50LndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG4gICAgICB9KVxuICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvTG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICAgIHRoaXMuc3RhcnRCZ21JZlJlYWR5KCk7XG4gICAgICAgIH1cbiAgICAgIH0pXG4gICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAvLyBBdWRpbyBvcHRpb25hbCBpZiBibG9ja2VkXG4gICAgICB9KTtcblxuICAgIHRoaXMudWkudXBkYXRlTXV0ZSh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG4gICAgdGhpcy51aS51cGRhdGVTY29yZSh0aGlzLnNhdmUuc2NvcmUpO1xuICAgIHRoaXMudWkudXBkYXRlVG9vbHModGhpcy51bmxvY2tlZFRvb2xzLCB0aGlzLmFjdGl2ZVRvb2xzKTtcbiAgICB0aGlzLnVpLnNob3dUaXRsZSh0aGlzLnNhdmUuY29tcGxldGVkTWlzc2lvbnMubGVuZ3RoID4gMCB8fCB0aGlzLnNhdmUudHV0b3JpYWxEb25lKTtcblxuICAgIC8vIFNlZWQgYW4gaW5pdGlhbCBkZW1vIGJsb2IgZm9yIHRoZSBsaXZlIHRpdGxlIGJhY2tkcm9wXG4gICAgdGhpcy5zaW0uc2V0QW5nbGUoMjIpO1xuICAgIHRoaXMuc2ltLmxhdW5jaEJsb2IodHJ1ZSk7XG5cbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5sb29wKHRoaXMubGFzdFJhZlRpbWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBTYXZlRGF0YSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBjb21wbGV0ZWRNaXNzaW9uczogWy4uLnRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9uc10sXG4gICAgICB1bmxvY2tlZFRvb2xzOiBbLi4udGhpcy51bmxvY2tlZFRvb2xzXSxcbiAgICAgIHNlZW5Db25jZXB0czogWy4uLnRoaXMuc2VlbkNvbmNlcHRzXSxcbiAgICAgIHR1dG9yaWFsRG9uZTogdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSxcbiAgICAgIHNjb3JlOiB0aGlzLnNhdmUuc2NvcmUsXG4gICAgICBiZXN0QXBwYXJlbnQ6IHRoaXMuc2F2ZS5iZXN0QXBwYXJlbnQsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCkpLmNhdGNoKCgpID0+IHt9KTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZU5leHRNaXNzaW9uSW5kZXgoKTogbnVtYmVyIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IE1JU1NJT05TLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoIXRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5pbmNsdWRlcyhNSVNTSU9OU1tpXS5pZCkpIHtcbiAgICAgICAgcmV0dXJuIGk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBNSVNTSU9OUy5sZW5ndGg7XG4gIH1cblxuICBwcml2YXRlIHVubG9ja0FuZFN0YXJ0QXVkaW8oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLnN0YXJ0QmdtSWZSZWFkeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydEJnbUlmUmVhZHkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYmdtU3RhcnRlZCB8fCAhdGhpcy5hdWRpb0xvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBsYXlTZnhTYWZlKGtleTogc3RyaW5nLCB2b2x1bWUgPSAwLjcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYXVkaW9Mb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7IHZvbHVtZSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydExhYigpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QXVkaW8oKTtcbiAgICB0aGlzLnBsYXlTZnhTYWZlKCdjbGljaycsIDAuNjUpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zaW0uY2xlYXJBY3RpdmVSdW4oKTtcbiAgICB0aGlzLnNpbS5zZXRCZXRhKDAuOTgpO1xuICAgIHRoaXMuc2ltLnNldEFuZ2xlKHRoaXMuc2F2ZS50dXRvcmlhbERvbmUgPyA2MCA6IDY1KTtcbiAgICB0aGlzLmxhc3RBbmdsZVRpY2tEZWcgPSB0aGlzLnNpbS50aGV0YURlZztcblxuICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5KCk7XG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVRlbGVtZXRyeSh0aGlzLnNpbS5nZXRNZXRyaWNzKCkpO1xuICAgIHRoaXMudWkudXBkYXRlVG9vbHModGhpcy51bmxvY2tlZFRvb2xzLCB0aGlzLmFjdGl2ZVRvb2xzKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVNjb3JlKHRoaXMuc2F2ZS5zY29yZSk7XG5cbiAgICBpZiAoIXRoaXMuc2F2ZS50dXRvcmlhbERvbmUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMudWkuc2hvd1R1dG9yaWFsU3RlcCgwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS5zaG93TWlzc2lvbih0aGlzLm1pc3Npb25JbmRleCwgdGhpcy5zYXZlLmNvbXBsZXRlZE1pc3Npb25zLmxlbmd0aCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhhbmRsZUFuZ2xlQ2hhbmdlKGRlZzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IGNsYW1wQW5nbGUoZGVnKTtcbiAgICB0aGlzLnNpbS5zZXRBbmdsZShjbGFtcGVkKTtcbiAgICBjb25zdCBtZXRyaWNzID0gdGhpcy5zaW0uZ2V0TWV0cmljcygpO1xuICAgIHRoaXMudWkudXBkYXRlVGVsZW1ldHJ5KG1ldHJpY3MpO1xuXG4gICAgaWYgKE1hdGguYWJzKGNsYW1wZWQgLSB0aGlzLmxhc3RBbmdsZVRpY2tEZWcpID49IDMuNSkge1xuICAgICAgdGhpcy5sYXN0QW5nbGVUaWNrRGVnID0gY2xhbXBlZDtcbiAgICAgIHRoaXMucGxheVNmeFNhZmUoJ3RpY2snLCAwLjMyKTtcbiAgICB9XG5cbiAgICAvLyBUdXRvcmlhbCBzdGVwIDAgY29tcGxldGlvbjogdGlsdCBqZXQgYmVsb3cgNDUgZGVncmVlc1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnNhdmUudHV0b3JpYWxEb25lICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAwICYmIGNsYW1wZWQgPD0gNDUpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgIHRoaXMudWkuc2hvd1R1dG9yaWFsU3RlcCgxKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlQmV0YUNoYW5nZShiZXRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QXVkaW8oKTtcbiAgICB0aGlzLnBsYXlTZnhTYWZlKCdjbGljaycsIDAuNTUpO1xuICAgIHRoaXMuc2ltLnNldEJldGEoYmV0YSk7XG4gICAgdGhpcy51aS51cGRhdGVUZWxlbWV0cnkodGhpcy5zaW0uZ2V0TWV0cmljcygpKTtcbiAgfVxuXG4gIHB1YmxpYyBsYXVuY2hCbG9iKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy51bmxvY2tBbmRTdGFydEF1ZGlvKCk7XG4gICAgdGhpcy5wbGF5U2Z4U2FmZSgnbGF1bmNoJywgMC43Mik7XG4gICAgdGhpcy5zaW0ubGF1bmNoQmxvYihmYWxzZSk7XG5cbiAgICBjb25zdCBtZXRyaWNzID0gdGhpcy5zaW0uZ2V0TWV0cmljcygpO1xuICAgIGlmIChtZXRyaWNzLmJldGFBcHBhcmVudCA+IHRoaXMuc2F2ZS5iZXN0QXBwYXJlbnQpIHtcbiAgICAgIHRoaXMuc2F2ZS5iZXN0QXBwYXJlbnQgPSBNYXRoLnJvdW5kKG1ldHJpY3MuYmV0YUFwcGFyZW50ICogMTAwKSAvIDEwMDtcbiAgICB9XG5cbiAgICAvLyBUcmlnZ2VyIGJlYW1pbmcgY29uY2VwdCBpZiBhaW1pbmcgdmVyeSBzaGFsbG93XG4gICAgaWYgKG1ldHJpY3MudGhldGFEZWcgPD0gMjIgJiYgdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSkge1xuICAgICAgdGhpcy5tYXliZVRyaWdnZXJDb25jZXB0KCdiZWFtaW5nJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVCbG9iRXZhbHVhdGVkKF9ibG9iOiBQbGFzbWFCbG9iLCBtZXRyaWNzOiBSZWxhdGl2aXN0aWNNZXRyaWNzKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIFRyaWdnZXIgZWR1Y2F0aW9uYWwgY29uY2VwdHMgb24gZmlyc3QgZW5jb3VudGVyXG4gICAgaWYgKG1ldHJpY3MuaXNTdXBlcmx1bWluYWwpIHtcbiAgICAgIHRoaXMubWF5YmVUcmlnZ2VyQ29uY2VwdCgnc3VwZXJsdW1pbmFsJyk7XG4gICAgfVxuICAgIGlmIChtZXRyaWNzLmNvbXByZXNzaW9uID49IDMuMCAmJiB0aGlzLnNhdmUudHV0b3JpYWxEb25lKSB7XG4gICAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ2NvbXByZXNzaW9uJyk7XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnNhdmUudHV0b3JpYWxEb25lKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubWlzc2lvbkluZGV4ID49IE1JU1NJT05TLmxlbmd0aCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG1pc3Npb24gPSBNSVNTSU9OU1t0aGlzLm1pc3Npb25JbmRleF07XG4gICAgY29uc3QgY2hlY2sgPSBldmFsdWF0ZU1pc3Npb24obWlzc2lvbiwgbWV0cmljcyk7XG4gICAgaWYgKGNoZWNrLnBhc3NlZCkge1xuICAgICAgdGhpcy5jb21wbGV0ZU1pc3Npb24obWlzc2lvbi5pZCwgY2hlY2suaGludCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheVNmeFNhZmUoJ2hpbnQnLCAwLjUpO1xuICAgICAgdGhpcy51aS5zaG93TWlzc2lvbkZlZWRiYWNrKGNoZWNrLmhpbnQsIGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlTWlzc2lvbihtaXNzaW9uSWQ6IG51bWJlciwgc3VjY2Vzc01zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgbWlzc2lvbiA9IE1JU1NJT05TLmZpbmQoKG0pID0+IG0uaWQgPT09IG1pc3Npb25JZCk7XG4gICAgaWYgKCFtaXNzaW9uKSByZXR1cm47XG5cbiAgICBpZiAoIXRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5pbmNsdWRlcyhtaXNzaW9uSWQpKSB7XG4gICAgICB0aGlzLnNhdmUuY29tcGxldGVkTWlzc2lvbnMucHVzaChtaXNzaW9uSWQpO1xuICAgICAgdGhpcy5zYXZlLnNjb3JlICs9IG1pc3Npb24ucmV3YXJkUG9pbnRzO1xuICAgIH1cblxuICAgIGlmIChtaXNzaW9uLnVubG9ja1Rvb2wgJiYgIXRoaXMudW5sb2NrZWRUb29scy5oYXMobWlzc2lvbi51bmxvY2tUb29sKSkge1xuICAgICAgdGhpcy51bmxvY2tlZFRvb2xzLmFkZChtaXNzaW9uLnVubG9ja1Rvb2wpO1xuICAgICAgdGhpcy5hY3RpdmVUb29scy5hZGQobWlzc2lvbi51bmxvY2tUb29sKTtcbiAgICB9XG5cbiAgICB0aGlzLnBsYXlTZnhTYWZlKCdtaWxlc3RvbmUnLCAwLjc4KTtcbiAgICB0aGlzLnVpLnVwZGF0ZVNjb3JlKHRoaXMuc2F2ZS5zY29yZSk7XG4gICAgdGhpcy51aS51cGRhdGVUb29scyh0aGlzLnVubG9ja2VkVG9vbHMsIHRoaXMuYWN0aXZlVG9vbHMpO1xuICAgIHRoaXMudWkuc2hvd01pc3Npb25GZWVkYmFjayhzdWNjZXNzTXNnLCB0cnVlKTtcbiAgICB0aGlzLnVpLnNob3dUb2FzdChgJHttaXNzaW9uLmNvZGV9IENPTVBMRVRFICgrJHttaXNzaW9uLnJld2FyZFBvaW50c30gUFRTKWAsIGBVbmxvY2tlZDogJHttaXNzaW9uLnVubG9ja0xhYmVsfWApO1xuXG4gICAgdGhpcy5taXNzaW9uSW5kZXggPSB0aGlzLmNvbXB1dGVOZXh0TWlzc2lvbkluZGV4KCk7XG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuXG4gICAgLy8gQWR2YW5jZSBiYW5uZXIgdG8gbmV4dCBtaXNzaW9uIGFmdGVyIGEgYnJpZWYgbW9tZW50IHRvIHJlYWQgdGhlIHN1Y2Nlc3Mgbm90ZVxuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuc2F2ZS50dXRvcmlhbERvbmUpIHtcbiAgICAgICAgdGhpcy51aS5zaG93TWlzc2lvbih0aGlzLm1pc3Npb25JbmRleCwgdGhpcy5zYXZlLmNvbXBsZXRlZE1pc3Npb25zLmxlbmd0aCk7XG4gICAgICAgIGlmICh0aGlzLm1pc3Npb25JbmRleCA9PT0gMykge1xuICAgICAgICAgIHRoaXMubWF5YmVUcmlnZ2VyQ29uY2VwdCgncGVha0FuZ2xlJyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9LCAyNDAwKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tBbmRTdGFydEF1ZGlvKCk7XG4gICAgdGhpcy5wbGF5U2Z4U2FmZSgnbWlsZXN0b25lJywgMC42NSk7XG4gICAgdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSA9IHRydWU7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgIHRoaXMudWkuc2hvd01pc3Npb24odGhpcy5taXNzaW9uSW5kZXgsIHRoaXMuc2F2ZS5jb21wbGV0ZWRNaXNzaW9ucy5sZW5ndGgpO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KCdUVVRPUklBTCBDT01QTEVURScsICdSZXNlYXJjaCBNaXNzaW9uIDAxIFJlYWR5IScpO1xuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgbWF5YmVUcmlnZ2VyQ29uY2VwdChpZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2VlbkNvbmNlcHRzLmhhcyhpZCkgfHwgdGhpcy51aS5pc0NvbmNlcHRPcGVuKCkpIHJldHVybjtcbiAgICBjb25zdCBjYXJkID0gQ09OQ0VQVF9DQVJEU1tpZF07XG4gICAgaWYgKCFjYXJkKSByZXR1cm47XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGlkKTtcbiAgICB0aGlzLnVpLnNob3dDb25jZXB0KGNhcmQpO1xuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlU2xvd01vKCk6IHZvaWQge1xuICAgIHRoaXMucGxheVNmeFNhZmUoJ2NsaWNrJywgMC41KTtcbiAgICB0aGlzLmlzU2xvd01vID0gIXRoaXMuaXNTbG93TW87XG4gICAgdGhpcy5zaW0udGltZVNjYWxlID0gdGhpcy5pc1Nsb3dNbyA/IDAuMyA6IDAuNzI7XG4gICAgdGhpcy51aS51cGRhdGVTbG93TW8odGhpcy5pc1Nsb3dNbyk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZVRvb2wodG9vbDogVG9vbElkKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkVG9vbHMuaGFzKHRvb2wpKSB7XG4gICAgICB0aGlzLnBsYXlTZnhTYWZlKCdoaW50JywgMC40KTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdUT09MIExPQ0tFRCcsICdDb21wbGV0ZSBSZXNlYXJjaCBNaXNzaW9ucyB0byB1bmxvY2sgdGhpcyBvYnNlcnZhdG9yeSB0b29sLicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnBsYXlTZnhTYWZlKCdjbGljaycsIDAuNTUpO1xuICAgIGlmICh0aGlzLmFjdGl2ZVRvb2xzLmhhcyh0b29sKSkge1xuICAgICAgdGhpcy5hY3RpdmVUb29scy5kZWxldGUodG9vbCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWN0aXZlVG9vbHMuYWRkKHRvb2wpO1xuICAgIH1cbiAgICB0aGlzLnVpLnVwZGF0ZVRvb2xzKHRoaXMudW5sb2NrZWRUb29scywgdGhpcy5hY3RpdmVUb29scyk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMudWkudXBkYXRlTXV0ZShtdXRlZCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRJbnB1dEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCB1cGRhdGVBbmdsZUZyb21Qb2ludGVyID0gKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBweCA9IGNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgICBjb25zdCBweSA9IGNsaWVudFkgLSByZWN0LnRvcDtcbiAgICAgIGNvbnN0IHdvcmxkID0gdGhpcy5yZW5kZXJlci5zY3JlZW5Ub1dvcmxkKHB4LCBweSk7XG4gICAgICBjb25zdCByYWQgPSBNYXRoLmF0YW4yKHdvcmxkLnksIE1hdGgubWF4KDAuMDAxLCB3b3JsZC54KSk7XG4gICAgICBjb25zdCBkZWcgPSAocmFkICogMTgwKSAvIE1hdGguUEk7XG4gICAgICB0aGlzLmhhbmRsZUFuZ2xlQ2hhbmdlKE1hdGgucm91bmQoZGVnICogMikgLyAyKTtcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRBdWRpbygpO1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgY29uc3QgcHggPSBlLmNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgICBjb25zdCBweSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuICAgICAgY29uc3QgdCA9IHRoaXMucmVuZGVyZXIudHJhbnNmb3JtO1xuXG4gICAgICAvLyBBbGxvdyBkcmFnZ2luZyBmcm9tIGFueXdoZXJlIGluIHRoZSBsZWZ0L2NlbnRlciBqZXQgcXVhZHJhbnQgZm9yIGVmZm9ydGxlc3MgdG91Y2ggY29udHJvbFxuICAgICAgY29uc3QgZGlzdFRvSGFuZGxlID0gTWF0aC5oeXBvdChweCAtIHQuaGFuZGxlUHhYLCBweSAtIHQuaGFuZGxlUHhZKTtcbiAgICAgIGNvbnN0IGRpc3RUb09yaWdpbiA9IE1hdGguaHlwb3QocHggLSB0Lm9yaWdpblgsIHB5IC0gdC5vcmlnaW5ZKTtcbiAgICAgIGlmIChkaXN0VG9IYW5kbGUgPCA2NCB8fCAoZGlzdFRvT3JpZ2luID4gMjQgJiYgZGlzdFRvT3JpZ2luIDwgdC5zY2FsZSAqIDMuMiAmJiBweCA+IHQub3JpZ2luWCAtIDIwKSkge1xuICAgICAgICB0aGlzLmlzRHJhZ2dpbmdKZXQgPSB0cnVlO1xuICAgICAgICB0aGlzLmNhbnZhcy5jbGFzc0xpc3QuYWRkKCdkcmFnZ2luZycpO1xuICAgICAgICB0aGlzLmNhbnZhcy5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG4gICAgICAgIHVwZGF0ZUFuZ2xlRnJvbVBvaW50ZXIoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmdKZXQpIHJldHVybjtcbiAgICAgIHVwZGF0ZUFuZ2xlRnJvbVBvaW50ZXIoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgZW5kRHJhZyA9IChlOiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nSmV0KSByZXR1cm47XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdKZXQgPSBmYWxzZTtcbiAgICAgIHRoaXMuY2FudmFzLmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWdnaW5nJyk7XG4gICAgICB0cnkge1xuICAgICAgICB0aGlzLmNhbnZhcy5yZWxlYXNlUG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZVxuICAgICAgfVxuICAgIH07XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBlbmREcmFnKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZW5kRHJhZyk7XG5cbiAgICAvLyBLZXlib2FyZCBjb250cm9sc1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0TGFiKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgaWYgKHRoaXMudWkuaXNDb25jZXB0T3BlbigpKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMudWkuaGlkZUNvbmNlcHQoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQ/LnRhZ05hbWUgIT09ICdCVVRUT04nKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMubGF1bmNoQmxvYigpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93VXAnIHx8IGUuY29kZSA9PT0gJ0tleVcnIHx8IGUuY29kZSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5jb2RlID09PSAnS2V5QScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmhhbmRsZUFuZ2xlQ2hhbmdlKHRoaXMuc2ltLnRoZXRhRGVnICsgMS41KTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dEb3duJyB8fCBlLmNvZGUgPT09ICdLZXlTJyB8fCBlLmNvZGUgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmNvZGUgPT09ICdLZXlEJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuaGFuZGxlQW5nbGVDaGFuZ2UodGhpcy5zaW0udGhldGFEZWcgLSAxLjUpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICB0aGlzLnRvZ2dsZU11dGUoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5RycpIHtcbiAgICAgICAgdGhpcy51aS5zaG93R2xvc3NhcnkoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLnVpLmhpZGVHbG9zc2FyeSgpO1xuICAgICAgICB0aGlzLnVpLmhpZGVDb25jZXB0KCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAobm93OiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIChub3cgLSB0aGlzLmxhc3RSYWZUaW1lKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gbm93O1xuXG4gICAgdGhpcy5zaW0uc3RlcChkdCwgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScpO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKFxuICAgICAgdGhpcy5zaW0sXG4gICAgICB0aGlzLmFjdGl2ZVRvb2xzLFxuICAgICAgdGhpcy5pc0RyYWdnaW5nSmV0LFxuICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5zYXZlLnR1dG9yaWFsRG9uZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMFxuICAgICk7XG5cbiAgICB0aGlzLnJhZklkID0gd2luZG93LnJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHByaXZhdGUgZXhwb3NlV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGFwcCA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIGNvbnN0IG0gPSBhcHAuc2ltLmdldE1ldHJpY3MoKTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46IGFwcC5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IGFwcC5zYXZlLnNjb3JlLFxuICAgICAgICAgIGxpdmVzOiAzLFxuICAgICAgICAgIHRoZXRhRGVnOiBOdW1iZXIobS50aGV0YURlZy50b0ZpeGVkKDIpKSxcbiAgICAgICAgICBiZXRhOiBtLmJldGEsXG4gICAgICAgICAgYXBwYXJlbnRTcGVlZDogTnVtYmVyKG0uYmV0YUFwcGFyZW50LnRvRml4ZWQoMykpLFxuICAgICAgICAgIGNvbXByZXNzaW9uOiBOdW1iZXIobS5jb21wcmVzc2lvbi50b0ZpeGVkKDMpKSxcbiAgICAgICAgICBtaXNzaW9uSW5kZXg6IGFwcC5taXNzaW9uSW5kZXgsXG4gICAgICAgICAgY29tcGxldGVkTWlzc2lvbnM6IFsuLi5hcHAuc2F2ZS5jb21wbGV0ZWRNaXNzaW9uc10sXG4gICAgICAgICAgdHV0b3JpYWxTdGVwOiBhcHAudHV0b3JpYWxTdGVwLFxuICAgICAgICAgIHR1dG9yaWFsRG9uZTogYXBwLnNhdmUudHV0b3JpYWxEb25lLFxuICAgICAgICAgIGFjdGl2ZUJsb2JzOiBhcHAuc2ltLmJsb2JzLmxlbmd0aCxcbiAgICAgICAgICBhY3RpdmVXYXZlZnJvbnRzOiBhcHAuc2ltLndhdmVmcm9udHMubGVuZ3RoLFxuICAgICAgICAgIHVubG9ja2VkVG9vbHM6IFsuLi5hcHAudW5sb2NrZWRUb29sc10sXG4gICAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgICB4OiAwLFxuICAgICAgICAgICAgeTogMCxcbiAgICAgICAgICAgIGFuZ2xlRGVnOiBOdW1iZXIobS50aGV0YURlZy50b0ZpeGVkKDIpKSxcbiAgICAgICAgICAgIGJldGE6IG0uYmV0YSxcbiAgICAgICAgICB9LFxuICAgICAgICB9O1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgYXBwLnNpbS5zdGVwKHN0ZXBEdCwgYXBwLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgICAgIH1cbiAgICAgICAgYXBwLnJlbmRlcmVyLnJlbmRlcihcbiAgICAgICAgICBhcHAuc2ltLFxuICAgICAgICAgIGFwcC5hY3RpdmVUb29scyxcbiAgICAgICAgICBhcHAuaXNEcmFnZ2luZ0pldCxcbiAgICAgICAgICBhcHAuc2NyZWVuID09PSAncGxheWluZycgJiYgIWFwcC5zYXZlLnR1dG9yaWFsRG9uZSAmJiBhcHAudHV0b3JpYWxTdGVwID09PSAwXG4gICAgICAgICk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIGFwcC5zaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIGFwcC5zaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRMYWIoKSB7XG4gICAgICAgIGFwcC5zdGFydExhYigpO1xuICAgICAgfSxcbiAgICAgIGxhdW5jaEJsb2IoKSB7XG4gICAgICAgIGFwcC5sYXVuY2hCbG9iKCk7XG4gICAgICB9LFxuICAgICAgc2V0QW5nbGUoZGVnOiBudW1iZXIpIHtcbiAgICAgICAgYXBwLmhhbmRsZUFuZ2xlQ2hhbmdlKGRlZyk7XG4gICAgICB9LFxuICAgICAgc2V0QmV0YShiZXRhOiBudW1iZXIpIHtcbiAgICAgICAgYXBwLmhhbmRsZUJldGFDaGFuZ2UoYmV0YSk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5yYWZJZCkgd2luZG93LmNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG5cbmNvbnN0IGFwcCA9IG5ldyBTdXBlcmx1bWluYWxKZXRMYWJBcHAoKTtcbmFwcC5pbml0KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFNLE1BQU0sV0FBVyxjQUFjLFFBQVEsR0FBRztBQUNoRCxVQUFJLFFBQVEsUUFBUSxRQUFRLE9BQVcsUUFBTztBQUM5Qyxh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
