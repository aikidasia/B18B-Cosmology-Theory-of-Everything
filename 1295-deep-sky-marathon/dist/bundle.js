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

  // src/data/messierCatalog.ts
  var TYPE_METADATA = {
    galaxy: {
      id: "galaxy",
      label: "Galaxy",
      shortLabel: "Galaxy",
      keyHint: "1",
      summary: "A vast island of billions of stars, gas, and dust far beyond our Milky Way.",
      visualClue: "Look for a bright oval or glowing core with swirling spiral arms or a smooth elliptical halo.",
      color: "#8fd3ff"
    },
    nebula: {
      id: "nebula",
      label: "Diffuse Nebula",
      shortLabel: "Nebula",
      keyHint: "2",
      summary: "A giant glowing cloud of interstellar gas and dust\u2014often a stellar nursery where new stars form.",
      visualClue: "Look for soft, misty wisps and irregular clouds wrapping around young stars.",
      color: "#ff9ec4"
    },
    open_cluster: {
      id: "open_cluster",
      label: "Open Cluster",
      shortLabel: "Open Cluster",
      keyHint: "3",
      summary: "A loose family of dozens to hundreds of young sibling stars born from the same gas cloud.",
      visualClue: "Look for scattered, crisp pinpoint stars with clear dark sky visible between them.",
      color: "#ffe38f"
    },
    globular_cluster: {
      id: "globular_cluster",
      label: "Globular Cluster",
      shortLabel: "Globular",
      keyHint: "4",
      summary: "An ancient, tightly packed sphere of hundreds of thousands of stars orbiting our galaxy.",
      visualClue: "Look for a dense, round glittering ball of stars that gets much brighter toward the center.",
      color: "#a8f0c6"
    },
    remnant: {
      id: "remnant",
      label: "Planetary Nebula / Remnant",
      shortLabel: "Remnant",
      keyHint: "5",
      summary: "A glowing shell or tangled web of gas left behind by a dying or exploded star.",
      visualClue: "Look for a sharp smoke-ring, hourglass lobes, owl-like disk, or filamentary supernova cloud.",
      color: "#c9a6ff"
    }
  };
  var TYPE_LIST = [
    TYPE_METADATA.galaxy,
    TYPE_METADATA.nebula,
    TYPE_METADATA.open_cluster,
    TYPE_METADATA.globular_cluster,
    TYPE_METADATA.remnant
  ];
  var CONCEPTS = {
    coordinates: {
      id: "coordinates",
      title: "Sky Coordinates: RA & Dec",
      badge: "ASTRONOMY BASICS",
      body: "Just like longitude and latitude map Earth, astronomers map the night sky using Right Ascension (RA, measured in hours 00h\u201324h east\u2013west) and Declination (Dec, measured in degrees north or south of the celestial equator).",
      realWorldTip: "On a real telescope mount, dialing in an object\u2019s RA and Dec points your eyepiece straight to it!"
    },
    horizon: {
      id: "horizon",
      title: "Earth\u2019s Rotation & Horizon Warning",
      badge: "MARATHON STRATEGY",
      body: "Because Earth spins from west to east, stars and deep-sky objects appear to rise in the East and sink toward the Western horizon. When a western target drops below 15\xB0 altitude, it pulses amber\u2014log it before it sets!",
      realWorldTip: "In a real March Messier Marathon, observers start right after sunset chasing low western targets like M77, M74, and M31 before they disappear."
    },
    goto: {
      id: "goto",
      title: "GoTo Computerized Telescope",
      badge: "OBSERVATORY TOOL",
      body: 'Modern backyard telescopes include a GoTo hand controller. Type any Messier catalog number (like M31 or M57) or press "Next Setting" and the mount\u2019s motors automatically slew across the sky to center your target.',
      realWorldTip: "Astronomers still verify targets in the eyepiece\u2014GoTo gets you close, and your eyes make the final discovery!"
    },
    classification: {
      id: "classification",
      title: "Reading the Eyepiece Sketch",
      badge: "ASTROPHYSICS",
      body: "Through a real telescope, deep-sky objects look like delicate silver-gray sketches on black velvet because our eyes\u2019 night-vision rods don\u2019t see faint colors. Study the shape: spiral arms = Galaxy, misty cloud = Nebula, tight starball = Globular Cluster, loose sparkles = Open Cluster, smoke-ring or web = Remnant.",
      realWorldTip: "Many amateur astronomers keep a sketchbook at the eyepiece\u2014drawing helps train your eye to notice faint spiral arms and dust lanes."
    },
    focus: {
      id: "focus",
      title: "Fine-Tuning the Focuser",
      badge: "TELESCOPE SKILL",
      body: "If an eyepiece view looks soft or blurry, turn the Focus knob until background stars shrink into crisp pinpoints. Sharp focus makes faint galaxies and tight star clusters much easier to identify!",
      realWorldTip: "In real observing, temperature changes during the night slightly expand or shrink telescope tubes, so astronomers re-check focus every hour."
    }
  };
  var RAW_MESSIER = [
    [1, "Crab Nebula", "Taurus", "Tau", 5.58, 22.01, 8.4, "remnant", "crab_filaments", 6, 17, "The glowing wreckage of a massive star that exploded in 1054 AD\u2014bright enough that ancient astronomers saw it in daylight!"],
    [2, "Aquarius Globular", "Aquarius", "Aqr", 21.56, -0.82, 6.5, "globular_cluster", "globular_dense", 16, 108, "One of the richest globular clusters in the sky, packing about 150,000 ancient stars into a dazzling 175-light-year ball."],
    [3, "Canes Venatici Globular", "Canes Venatici", "CVn", 13.7, 28.38, 6.2, "globular_cluster", "globular_dense", 18, 67, "Contains half a million stars and more variable pulsing stars than almost any other globular cluster."],
    [4, "Spider Globular", "Scorpius", "Sco", 16.39, -26.53, 5.6, "globular_cluster", "globular_loose", 26, 75, "One of the closest globular clusters to Earth at 7,200 light-years, showing a neat bar of stars across its core."],
    [5, "Serpens Globular", "Serpens", "Ser", 15.31, 2.08, 5.7, "globular_cluster", "globular_dense", 23, 72, "At nearly 13 billion years old, M5 is almost as old as the universe itself and shines like a diamond snowball."],
    [6, "Butterfly Cluster", "Scorpius", "Sco", 17.67, -32.22, 4.2, "open_cluster", "open_rich", 25, 81, "Its brightest blue-white stars form an outline shaped like a butterfly with outstretched wings."],
    [7, "Ptolemy Cluster", "Scorpius", "Sco", 17.9, -34.82, 3.3, "open_cluster", "open_rich", 80, 82, "Known since ancient Greece! Claudius Ptolemy described this glittering star cluster way back in 130 AD."],
    [8, "Lagoon Nebula", "Sagittarius", "Sgr", 18.06, -24.38, 6, "nebula", "diffuse_wisps", 90, 84, "A giant interstellar cloud split by a dark dust lane that looks like a cosmic lagoon in backyard telescopes."],
    [9, "Ophiuchus Globular", "Ophiuchus", "Oph", 17.32, -18.52, 7.7, "globular_cluster", "globular_loose", 12, 78, "Sits near the dusty center of the Milky Way, where dark cosmic clouds partially dim its starlight."],
    [10, "Ophiuchus Cluster", "Ophiuchus", "Oph", 16.95, -4.1, 6.6, "globular_cluster", "globular_dense", 20, 76, "A bright, pear-shaped ball of ancient stars located 14,300 light-years away in Ophiuchus."],
    [11, "Wild Duck Cluster", "Scutum", "Sct", 18.85, -6.27, 6.3, "open_cluster", "open_rich", 14, 92, "Named because its V-shaped fan of nearly 3,000 stars resembles a flock of wild ducks flying across the sky."],
    [12, "Gumball Globular", "Ophiuchus", "Oph", 16.79, -1.95, 6.7, "globular_cluster", "globular_loose", 16, 77, "Surprisingly loose for a globular cluster\u2014scientists think the Milky Way\u2019s gravity stripped away many of its smaller stars."],
    [13, "Great Hercules Cluster", "Hercules", "Her", 16.7, 36.46, 5.8, "globular_cluster", "globular_dense", 20, 74, "The king of northern globular clusters! In 1974, astronomers beamed the famous Arecibo radio message toward its 300,000 stars."],
    [14, "Ophiuchus Deep Globular", "Ophiuchus", "Oph", 17.63, -3.25, 7.6, "globular_cluster", "globular_dense", 11, 80, "Over 30,000 light-years away, its stars are so distant that only large telescopes resolve its misty center."],
    [15, "Great Pegasus Cluster", "Pegasus", "Peg", 21.5, 12.17, 6.2, "globular_cluster", "globular_dense", 18, 107, "One of the densest star clusters known\u2014and the first globular cluster ever found to contain a planetary nebula inside it!"],
    [16, "Eagle Nebula", "Serpens", "Ser", 18.31, -13.78, 6.4, "nebula", "diffuse_wisps", 35, 88, 'Home to the iconic "Pillars of Creation," towering columns of gas and dust where brand-new stars are hatching.'],
    [17, "Omega / Swan Nebula", "Sagittarius", "Sgr", 18.35, -16.18, 6, "nebula", "diffuse_wisps", 46, 87, "Looks like a graceful glowing swan gliding across a dark pond of stars in the summer Milky Way."],
    [18, "Black Swan Cluster", "Sagittarius", "Sgr", 18.33, -17.13, 7.5, "open_cluster", "open_sparse", 9, 86, "A young open cluster only about 32 million years old\u2014tiny compared to our 4.6-billion-year-old Sun."],
    [19, "Oblate Globular", "Ophiuchus", "Oph", 17.04, -26.27, 6.8, "globular_cluster", "globular_dense", 17, 79, "The most flattened, oval-shaped globular cluster in the Messier catalog, stretched by the Milky Way\u2019s gravitational pull."],
    [20, "Trifid Nebula", "Sagittarius", "Sgr", 18.04, -23.03, 6.3, "nebula", "trifid_lanes", 28, 85, 'Three dark lanes of cosmic dust slice this glowing nebula into three petals\u2014"trifid" means divided into three lobes.'],
    [21, "Webb\u2019s Cross Cluster", "Sagittarius", "Sgr", 18.08, -22.5, 6.5, "open_cluster", "open_sparse", 13, 83, "A tightly grouped cluster of baby blue stars sitting right next door to the Trifid Nebula."],
    [22, "Sagittarius Cluster", "Sagittarius", "Sgr", 18.61, -23.9, 5.1, "globular_cluster", "globular_dense", 32, 90, "Even brighter than M13! On a dark night, this sparkling sphere of 70,000 stars is faintly visible to the naked eye."],
    [23, "Sagittarius Open Cluster", "Sagittarius", "Sgr", 17.95, -19.02, 6.9, "open_cluster", "open_rich", 27, 89, "A sweeping fan of about 150 stars that fills a wide-field telescope eyepiece with sparkling jewel dust."],
    [24, "Sagittarius Star Cloud", "Sagittarius", "Sgr", 18.28, -18.55, 4.6, "open_cluster", "open_rich", 90, 91, "Not a single cluster, but a clear window through Milky Way dust letting us peek deep into an inner spiral arm of our galaxy!"],
    [25, "Sagittarius Jewel Cluster", "Sagittarius", "Sgr", 18.53, -19.25, 6.5, "open_cluster", "open_rich", 32, 93, "Contains a famous Cepheid variable star (U Sagittarii) that rhythmically brightens and dims every 6.7 days."],
    [26, "Scutum Cluster", "Scutum", "Sct", 18.75, -9.4, 8, "open_cluster", "open_sparse", 15, 94, "A modest star cluster with a curiously dark patch near its center caused by a cloud of foreground cosmic dust."],
    [27, "Dumbbell Nebula", "Vulpecula", "Vul", 19.99, 22.72, 7.5, "remnant", "dumbbell_nebula", 8, 102, "The very first planetary nebula ever discovered! Its glowing apple-core shape is gas puffed off by a dying sun-like star."],
    [28, "Sagittarius Teapot Globular", "Sagittarius", "Sgr", 18.41, -24.87, 6.8, "globular_cluster", "globular_dense", 11, 95, "Houses the first millisecond pulsar ever found inside a globular cluster, spinning over 300 times per second!"],
    [29, "Cooling Tower Cluster", "Cygnus", "Cyg", 20.4, 38.52, 7.1, "open_cluster", "open_sparse", 7, 103, "Six bright stars form a neat little dipper or cooling-tower outline nestled inside the rich starfields of Cygnus."],
    [30, "Capricornus Globular", "Capricornus", "Cap", 21.67, -23.18, 7.2, "globular_cluster", "globular_dense", 12, 110, "The legendary final trophy of a March Messier Marathon\u2014observers race dawn\u2019s first light to spot it low in the southeast!"],
    [31, "Andromeda Galaxy", "Andromeda", "And", 0.71, 41.27, 3.4, "galaxy", "spiral_tilted", 178, 4, "Our nearest giant spiral neighbor, 2.5 million light-years away, holding roughly one trillion stars!"],
    [32, "Andromeda Satellite", "Andromeda", "And", 0.71, 40.87, 8.1, "galaxy", "elliptical", 8, 5, "A compact dwarf elliptical galaxy orbiting right beside Andromeda\u2014it may be the stripped core of an older spiral galaxy."],
    [33, "Triangulum Galaxy", "Triangulum", "Tri", 1.56, 30.66, 5.7, "galaxy", "spiral_grand", 73, 3, "The third-largest member of our Local Group of galaxies, seen nearly face-on with sweeping, delicate spiral arms."],
    [34, "Spiral Cluster", "Perseus", "Per", 2.7, 42.78, 5.5, "open_cluster", "open_rich", 35, 10, "A cheerful spray of about 100 young stars arranged in curving pairs that sparkle nicely in binoculars."],
    [35, "Shoe-Buckle Cluster", "Gemini", "Gem", 6.15, 24.33, 5.3, "open_cluster", "open_rich", 28, 22, "Hundreds of bright stars spread across a patch of sky as wide as the full Moon, with a much older distant cluster nearby."],
    [36, "Pinwheel Cluster", "Auriga", "Aur", 5.6, 34.13, 6.3, "open_cluster", "open_rich", 12, 19, "The youngest of Auriga\u2019s three famous Messier clusters\u2014many of its hot blue stars spin so fast they bulge at their equators."],
    [37, "Salt & Pepper Cluster", "Auriga", "Aur", 5.87, 32.55, 6.2, "open_cluster", "open_rich", 24, 21, "The richest cluster in Auriga, sprinkling over 500 fine pinpoint stars around a warm orange-red giant at its center."],
    [38, "Starfish Cluster", "Auriga", "Aur", 5.48, 35.85, 7.4, "open_cluster", "open_rich", 21, 20, "Its brighter stars form an X or cross pattern reminiscent of a cosmic starfish floating in the winter Milky Way."],
    [39, "Cygnus Pyramid Cluster", "Cygnus", "Cyg", 21.53, 48.43, 4.6, "open_cluster", "open_sparse", 32, 105, "A wide, triangular gathering of bright blue-white stars only about 800 light-years away."],
    [40, "Winnecke 4 Double Star", "Ursa Major", "UMa", 12.37, 58.08, 8.4, "open_cluster", "double_star", 1, 46, "Messier\u2019s funniest mistake! Searching for a reported nebula, he accidentally logged two unrelated stars lined up by chance."],
    [41, "Little Beehive Cluster", "Canis Major", "CMa", 6.77, -20.73, 4.5, "open_cluster", "open_rich", 38, 24, "Lies just south of Sirius, the brightest star in the night sky, and was already noted by Aristotle around 325 BC!"],
    [42, "Orion Nebula", "Orion", "Ori", 5.59, -5.39, 4, "nebula", "diffuse_orion", 85, 14, "The brightest star-forming nebula in our sky! Inside its glowing wings, four hot young stars called the Trapezium light up the gas."],
    [43, "De Mairan\u2019s Nebula", "Orion", "Ori", 5.59, -5.27, 9, "nebula", "diffuse_wisps", 20, 15, "A comma-shaped companion to the Orion Nebula, separated from M42 by a dramatic dark lane of interstellar dust."],
    [44, "Beehive Cluster", "Cancer", "Cnc", 8.67, 19.67, 3.7, "open_cluster", "open_rich", 95, 31, "Also called Praesepe (the Manger), this nearby swarm of 1,000 stars even has planets orbiting some of its sun-like stars!"],
    [45, "Pleiades (Seven Sisters)", "Taurus", "Tau", 3.79, 24.12, 1.6, "open_cluster", "open_pleiades", 110, 11, "The most famous star cluster on Earth! Its dazzling hot blue stars drift through wispy veils of reflective interstellar dust."],
    [46, "Puppis Nebula Cluster", "Puppis", "Pup", 7.7, -14.82, 6.1, "open_cluster", "open_rich", 27, 27, "A rich spray of 500 stars with a bonus surprise: a tiny glowing planetary nebula floats right in front of it!"],
    [47, "Puppis Bright Cluster", "Puppis", "Pup", 7.61, -14.48, 4.4, "open_cluster", "open_rich", 30, 26, 'Filled with brilliant blue-white giants, M47 went "missing" for over a century because Messier made a tiny sign error in his coordinates.'],
    [48, "Hydra Cluster", "Hydra", "Hya", 8.23, -5.75, 5.5, "open_cluster", "open_rich", 54, 29, "A wide, heart-shaped cluster of about 80 stars visible without a telescope under dark country skies."],
    [49, "Virgo Giant Elliptical", "Virgo", "Vir", 12.5, 8, 8.4, "galaxy", "elliptical", 10, 56, "The brightest galaxy in the giant Virgo Cluster\u2014a colossal golden sphere holding over 200 billion stars and 6,000 globular clusters."],
    [50, "Heart-Shaped Cluster", "Monoceros", "Mon", 7.05, -8.33, 5.9, "open_cluster", "open_rich", 16, 25, "About 200 stars arranged in a gentle heart outline along the faint winter Milky Way."],
    [51, "Whirlpool Galaxy", "Canes Venatici", "CVn", 13.5, 47.2, 8.4, "galaxy", "interacting_pair", 11, 64, "The first galaxy where astronomers ever saw spiral structure\u2014its graceful arms are being tugged by a smaller companion galaxy!"],
    [52, "Scorpion Cluster", "Cassiopeia", "Cas", 23.4, 61.58, 7.3, "open_cluster", "open_rich", 13, 7, "A peppery, fan-shaped star cluster anchored by a bright golden supergiant star at one edge."],
    [53, "Coma Globular", "Coma Berenices", "Com", 13.22, 18.17, 7.6, "globular_cluster", "globular_dense", 13, 62, "One of the most distant Messier globular clusters, orbiting nearly 60,000 light-years out in the Milky Way\u2019s halo."],
    [54, "Sagittarius Dwarf Globular", "Sagittarius", "Sgr", 18.92, -30.48, 7.6, "globular_cluster", "globular_dense", 12, 96, "Surprise! M54 doesn\u2019t belong to the Milky Way\u2014it is the dense core of a smaller neighboring galaxy merging with ours."],
    [55, "Specter Cluster", "Sagittarius", "Sgr", 19.67, -30.96, 6.3, "globular_cluster", "globular_loose", 19, 100, "Large and wonderfully loose, resolving easily into hundreds of faint silvery pinpoints in a backyard telescope."],
    [56, "Lyra Globular", "Lyra", "Lyr", 19.28, 30.18, 8.3, "globular_cluster", "globular_loose", 9, 98, "Tucked halfway along the Milky Way between Albireo and Sulafat, glowing like a soft misty puffball."],
    [57, "Ring Nebula", "Lyra", "Lyr", 18.89, 33.03, 8.8, "remnant", "ring_nebula", 2, 97, "A glowing cosmic smoke ring! It\u2019s actually a barrel-shaped shell of gas shed by a dying star, viewed straight down the barrel."],
    [58, "Virgo Barred Spiral", "Virgo", "Vir", 12.63, 11.82, 9.7, "galaxy", "spiral_barred", 6, 57, "One of the brightest barred spiral galaxies in the Virgo Cluster, shining from 68 million light-years away."],
    [59, "Virgo Elliptical East", "Virgo", "Vir", 12.7, 11.65, 9.6, "galaxy", "elliptical", 5, 58, "A smooth, football-shaped elliptical galaxy whose central supermassive black hole weighs 270 million Suns!"],
    [60, "Virgo Twin Elliptical", "Virgo", "Vir", 12.73, 11.55, 8.8, "galaxy", "elliptical", 7, 59, "A massive elliptical galaxy sitting right beside a smaller spiral galaxy (NGC 4647) in a dramatic cosmic pairing."],
    [61, "Swelling Spiral Galaxy", "Virgo", "Vir", 12.37, 4.47, 9.7, "galaxy", "spiral_grand", 6, 54, "A star-bursting face-on spiral galaxy that has hosted more recorded supernovae than almost any other Messier galaxy!"],
    [62, "Flickering Globular", "Ophiuchus", "Oph", 17.02, -30.11, 6.5, "globular_cluster", "globular_dense", 15, 73, "Noticeably lopsided because it orbits so close to the Milky Way\u2019s center that galactic tides deform its shape."],
    [63, "Sunflower Galaxy", "Canes Venatici", "CVn", 13.26, 42.03, 8.6, "galaxy", "spiral_tilted", 13, 63, "Named for its many short, feathery spiral segments that curl around a bright golden center like sunflower petals."],
    [64, "Black Eye Galaxy", "Coma Berenices", "Com", 12.95, 21.68, 8.5, "galaxy", "spiral_tilted", 10, 61, "Features a striking dark band of dust right across its bright core\u2014and its outer gas spins backward from an ancient galaxy collision!"],
    [65, "Leo Triplet Spiral A", "Leo", "Leo", 11.32, 13.09, 9.3, "galaxy", "spiral_tilted", 10, 39, "Part of the famous Leo Triplet, a tight group of three galaxies gravitationally dancing 35 million light-years away."],
    [66, "Leo Triplet Spiral B", "Leo", "Leo", 11.34, 12.99, 8.9, "galaxy", "spiral_barred", 9, 40, "The largest member of the Leo Triplet, with asymmetric spiral arms warped by the gravity of its two neighbors."],
    [67, "King Cobra Cluster", "Cancer", "Cnc", 8.85, 11.82, 6.1, "open_cluster", "open_rich", 30, 32, "One of the oldest open clusters known at 4 billion years\u2014packed with stars almost identical in age and chemistry to our Sun!"],
    [68, "Hydra Globular", "Hydra", "Hya", 12.66, -26.74, 7.8, "globular_cluster", "globular_loose", 11, 55, "A distant southern globular cluster 33,000 light-years away, home to hundreds of pulsing blue-white stars."],
    [69, "Sagittarius Southern Globular", "Sagittarius", "Sgr", 18.52, -32.35, 7.6, "globular_cluster", "globular_dense", 10, 99, "One of the most metal-rich globular clusters, meaning its stars formed from gas already enriched by earlier supernovae."],
    [70, "Sagittarius Twin Globular", "Sagittarius", "Sgr", 18.72, -32.29, 7.9, "globular_cluster", "globular_dense", 8, 101, "Famous as the exact spot where Comet Hale-Bopp was discovered in 1995 while astronomers were observing M70!"],
    [71, "Angelfish Cluster", "Sagitta", "Sge", 19.9, 18.78, 8.2, "globular_cluster", "globular_loose", 7, 104, "So loose that for decades astronomers argued over whether it was a dense open cluster or a sparse globular cluster (it\u2019s globular!)."],
    [72, "Aquarius Faint Globular", "Aquarius", "Aqr", 20.89, -12.54, 9.3, "globular_cluster", "globular_loose", 7, 106, "A remote, delicate globular cluster 55,000 light-years away on the far side of the Milky Way\u2019s center."],
    [73, "Aquarius Asterism", "Aquarius", "Aqr", 20.98, -12.63, 9, "open_cluster", "open_sparse", 3, 109, "Just four tiny stars arranged in a Y shape! Like M40, it\u2019s a chance alignment rather than a true physical cluster."],
    [74, "Phantom Galaxy", "Pisces", "Psc", 1.61, 15.78, 9.4, "galaxy", "spiral_grand", 10, 2, "A textbook grand-design spiral galaxy seen dead face-on\u2014its faint glow spreads wide, making it one of the trickiest evening targets!"],
    [75, "Sagittarius Compact Globular", "Sagittarius", "Sgr", 20.1, -21.92, 8.5, "globular_cluster", "globular_dense", 7, 105, "One of the most concentrated globular clusters in the catalog, with a dazzlingly bright core 67,500 light-years away."],
    [76, "Little Dumbbell Nebula", "Perseus", "Per", 1.71, 51.57, 10.1, "remnant", "dumbbell_nebula", 3, 9, "Also called the Cork Nebula\u2014a miniature twin of M27 formed by gas streaming off a super-hot dying star."],
    [77, "Cetus A Active Galaxy", "Cetus", "Cet", 2.71, -0.01, 8.9, "galaxy", "spiral_grand", 7, 1, "The very first target in a Messier Marathon! At its heart lurks a supermassive black hole actively devouring gas and blazing brightly."],
    [78, "Casper the Friendly Ghost", "Orion", "Ori", 5.78, 0.05, 8.3, "nebula", "diffuse_wisps", 8, 16, "The brightest reflection nebula in the sky\u2014cosmic dust acting like fog around car headlights, scattering blue starlight!"],
    [79, "Lepus Globular", "Lepus", "Lep", 5.4, -24.52, 7.7, "globular_cluster", "globular_dense", 9, 13, "Unusually located in the winter sky away from the Milky Way\u2019s center; it may have been captured from a swallowed dwarf galaxy."],
    [80, "Scorpius Dense Globular", "Scorpius", "Sco", 16.28, -22.98, 7.3, "globular_cluster", "globular_dense", 10, 71, 'So tightly packed that stars near its core occasionally collide and merge into hot, rejuvenated "blue straggler" stars!'],
    [81, "Bode\u2019s Galaxy", "Ursa Major", "UMa", 9.93, 69.07, 6.9, "galaxy", "spiral_tilted", 27, 34, "One of the brightest galaxies in Earth\u2019s sky, with sweeping logarithmic spiral arms just 12 million light-years away."],
    [82, "Cigar Galaxy", "Ursa Major", "UMa", 9.93, 69.68, 8.4, "galaxy", "spiral_edge", 11, 35, "A fiery starburst galaxy seen edge-on! Gravity from nearby M81 triggers new stars here 10 times faster than in our Milky Way."],
    [83, "Southern Pinwheel", "Hydra", "Hya", 13.62, -29.87, 7.5, "galaxy", "spiral_barred", 13, 68, "A gorgeous barred spiral galaxy where astronomers have spotted six exploding supernovae in the past century."],
    [84, "Markarian\u2019s Chain West", "Virgo", "Vir", 12.42, 12.89, 9.1, "galaxy", "elliptical", 6, 48, 'Anchors the famous "Markarian\u2019s Chain," a curved necklace of galaxies drifting together through the heart of Virgo.'],
    [85, "Coma Lenticular Galaxy", "Coma Berenices", "Com", 12.42, 18.19, 9.1, "galaxy", "elliptical", 7, 47, "A smooth lens-shaped galaxy at the northern edge of the Virgo Cluster with faint outer ripples from an ancient merger."],
    [86, "Markarian\u2019s Chain Core", "Virgo", "Vir", 12.44, 12.95, 8.9, "galaxy", "elliptical", 9, 49, "Zooming toward our Milky Way at over 240 km/s\u2014the highest approach speed of any object in Messier\u2019s catalog!"],
    [87, "Virgo A Supergiant", "Virgo", "Vir", 12.51, 12.39, 8.6, "galaxy", "elliptical", 8, 50, "Home to the first black hole ever photographed! Its supermassive core weighs 6.5 billion Suns and shoots a plasma jet 5,000 light-years long."],
    [88, "Virgo Multi-Arm Spiral", "Coma Berenices", "Com", 12.53, 14.42, 9.6, "galaxy", "spiral_tilted", 7, 51, "A graceful tilted spiral plunging rapidly through the hot gas of the Virgo Cluster, trailing stripped hydrogen gas behind it."],
    [89, "Perfect Sphere Galaxy", "Virgo", "Vir", 12.59, 12.56, 9.8, "galaxy", "elliptical", 5, 52, "Appears almost perfectly circular from Earth, surrounded by faint shells of stars from galaxies it absorbed long ago."],
    [90, "Virgo Blueshift Spiral", "Virgo", "Vir", 12.61, 13.16, 9.5, "galaxy", "spiral_tilted", 10, 53, "One of the largest spiral galaxies in Virgo, moving fast enough toward us that it may be escaping the Virgo Cluster entirely."],
    [91, "Missing Messier Spiral", "Coma Berenices", "Com", 12.59, 14.5, 10.2, "galaxy", "spiral_barred", 5, 60, "Went missing for nearly 200 years until an amateur astronomer solved Messier\u2019s coordinate mix-up in 1969!"],
    [92, "Hercules Second Globular", "Hercules", "Her", 17.29, 43.14, 6.4, "globular_cluster", "globular_dense", 14, 70, "Often overshadowed by nearby M13, yet M92 is one of the oldest and brightest globular clusters in the entire sky."],
    [93, "Critter Cluster", "Puppis", "Pup", 7.74, -23.85, 6, "open_cluster", "open_rich", 22, 28, "A crisp, butterfly- or arrowhead-shaped open cluster of about 80 stars gleaming in the southern winter Milky Way."],
    [94, "Cat\u2019s Eye Galaxy", "Canes Venatici", "CVn", 12.85, 41.12, 8.2, "galaxy", "spiral_grand", 11, 65, "Surrounded by a brilliant inner ring of brand-new blue stars forming in a cosmic wave around its luminous core."],
    [95, "Leo Barred Spiral", "Leo", "Leo", 10.73, 11.7, 9.7, "galaxy", "spiral_barred", 7, 36, "A textbook barred spiral galaxy with a crisp straight bar of stars running across its bright circular core."],
    [96, "Leo Asymmetric Spiral", "Leo", "Leo", 10.78, 11.82, 9.2, "galaxy", "spiral_tilted", 8, 37, "The brightest member of the M96 galaxy group, with dusty, swirling arms slightly off-center from gravitational tugs."],
    [97, "Owl Nebula", "Ursa Major", "UMa", 11.25, 55.02, 9.9, "remnant", "owl_nebula", 3, 41, "A round glowing planetary nebula with two darker circular pockets that look just like a wise owl\u2019s eyes staring back!"],
    [98, "Virgo Edge-On Spiral", "Coma Berenices", "Com", 12.23, 14.9, 10.1, "galaxy", "spiral_edge", 10, 44, "A slender, needle-like spiral galaxy packed with roughly a trillion stars and thick lanes of dark interstellar dust."],
    [99, "Coma Pinwheel", "Coma Berenices", "Com", 12.31, 14.42, 9.9, "galaxy", "spiral_grand", 5, 45, "A sweeping face-on spiral whose one lopsided outer arm was stretched out by a close encounter with a neighboring galaxy."],
    [100, "Mirror Galaxy", "Coma Berenices", "Com", 12.38, 15.82, 9.3, "galaxy", "spiral_grand", 7, 43, "A grand-design spiral galaxy that helped NASA prove the Hubble Space Telescope\u2019s repaired optics worked in 1993!"],
    [101, "Pinwheel Galaxy", "Ursa Major", "UMa", 14.05, 54.35, 7.9, "galaxy", "spiral_grand", 29, 69, "A colossal face-on spiral nearly twice as wide as our Milky Way, containing around one trillion stars!"],
    [102, "Spindle Galaxy", "Draco", "Dra", 15.11, 55.76, 9.9, "galaxy", "spiral_edge", 5, 66, "A razor-sharp edge-on lenticular galaxy bisected by a remarkably thin, straight dark dust lane."],
    [103, "Cassiopeia Arrowhead", "Cassiopeia", "Cas", 1.55, 60.7, 7.4, "open_cluster", "open_sparse", 6, 8, "A neat triangular fan of young stars accented by a glowing red giant star right near its center."],
    [104, "Sombrero Galaxy", "Virgo", "Vir", 12.67, -11.62, 8, "galaxy", "spiral_edge", 9, 42, "Looks unmistakably like a wide-brimmed Mexican sombrero! A dramatic dark dust ring circles its glowing central bulge."],
    [105, "Leo Elliptical", "Leo", "Leo", 10.8, 12.58, 9.3, "galaxy", "elliptical", 5, 38, "A smooth, glowing elliptical galaxy hiding a giant 200-million-solar-mass black hole at its quiet center."],
    [106, "Canes Venatici Spiral", "Canes Venatici", "CVn", 12.32, 47.3, 8.4, "galaxy", "spiral_tilted", 19, 33, 'Famous for two extra "anomalous" glowing arms made of superheated gas rather than stars, powered by its active black hole.'],
    [107, "Crucifix Globular", "Ophiuchus", "Oph", 16.54, -13.05, 7.9, "globular_cluster", "globular_loose", 13, 71, "One of the last objects added to the Messier catalog\u2014contains unusual dark dust patches rarely seen inside globular clusters."],
    [108, "Surfboard Galaxy", "Ursa Major", "UMa", 11.19, 55.67, 10, "galaxy", "spiral_edge", 9, 30, "A mottled edge-on spiral floating in Ursa Major right beside the Owl Nebula (M97)\u2014a favorite telescope duo!"],
    [109, "Vacuum Cleaner Galaxy", "Ursa Major", "UMa", 11.96, 53.37, 9.8, "galaxy", "spiral_barred", 8, 23, "The most distant galaxy in the Messier catalog at 83.5 million light-years\u2014a sweeping barred spiral right next to the Big Dipper\u2019s bowl!"],
    [110, "Andromeda Dwarf", "Andromeda", "And", 0.67, 41.68, 8.5, "galaxy", "elliptical", 22, 6, "The 110th and final entry added to Messier\u2019s catalog! Though a dwarf elliptical, it still hosts young blue stars near its core."]
  ];
  function hintForStyle(style) {
    switch (style) {
      case "spiral_grand":
      case "spiral_tilted":
      case "spiral_barred":
      case "interacting_pair":
        return "Swirling luminous arms curling out from a bright central core.";
      case "spiral_edge":
        return "Elongated spindle glow split by a slender dark equatorial dust lane.";
      case "elliptical":
        return "Smooth, featureless oval haze brightening steadily toward the center.";
      case "diffuse_orion":
      case "diffuse_wisps":
      case "trifid_lanes":
        return "Billowing misty wisps of glowing gas wrapping around young stars.";
      case "ring_nebula":
        return "Delicate luminous smoke-ring halo with a faint pinpoint star inside.";
      case "dumbbell_nebula":
        return "Twin glowing hourglass lobes expanding from a dying star.";
      case "crab_filaments":
        return "Tangled oval web of glowing supernova filaments.";
      case "owl_nebula":
        return 'Soft circular glowing disk marked by two faint dark "eye" pockets.';
      case "globular_dense":
      case "globular_loose":
        return "Tight, round swarm of countless pinpoint stars packed densely at the core.";
      case "open_pleiades":
      case "open_rich":
      case "open_sparse":
        return "Loose gathering of crisp, jewel-like stars with dark sky between them.";
      case "double_star":
        return "Two crisp neighboring stars (Messier\u2019s famous catalog quirk\u2014log as Open Cluster!).";
    }
  }
  var MESSIER_CATALOG = RAW_MESSIER.map(
    ([id, name, constellation, constellationCode, ra, dec, mag, type, sketchStyle, sizeArcmin, marathonOrder, fact]) => ({
      id,
      code: `M${id}`,
      name,
      constellation,
      constellationCode,
      ra,
      dec,
      mag,
      type,
      sketchStyle,
      sizeArcmin,
      marathonOrder,
      fact,
      eyepieceHint: hintForStyle(sketchStyle)
    })
  );
  var MESSIER_BY_ID = new Map(
    MESSIER_CATALOG.map((obj) => [obj.id, obj])
  );

  // src/render/eyepieceRenderer.ts
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var EyepieceRenderer = class {
    canvas;
    ctx;
    offscreen;
    offCtx;
    cachedKey = "";
    size = 240;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Eyepiece 2D context unavailable");
      this.ctx = ctx;
      this.offscreen = document.createElement("canvas");
      this.offscreen.width = 280;
      this.offscreen.height = 280;
      const offCtx = this.offscreen.getContext("2d");
      if (!offCtx) throw new Error("Offscreen 2D context unavailable");
      this.offCtx = offCtx;
    }
    resize(cssSize) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = Math.max(120, Math.round(cssSize * dpr));
      if (this.canvas.width !== px || this.canvas.height !== px) {
        this.canvas.width = px;
        this.canvas.height = px;
        this.size = px;
        this.cachedKey = "";
      }
    }
    /**
     * Render a luminous monochromatic astronomical sketch into the eyepiece canvas.
     * @param target Currently locked/near Messier object (or null for open starfield)
     * @param focusError 0 = razor sharp, 1 = heavily defocused
     * @param skySeed Deterministic seed for open-sky field stars
     * @param timeSec Elapsed seconds for subtle star scintillation
     */
    render(target, focusError, skySeed, timeSec) {
      const ctx = this.ctx;
      const w = this.size;
      const h = this.size;
      const cx = w / 2;
      const cy = h / 2;
      const r = w * 0.485;
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      const bg = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
      bg.addColorStop(0, "#0f1628");
      bg.addColorStop(0.72, "#080c18");
      bg.addColorStop(1, "#03050a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const cacheKey = target ? `M${target.id}` : `sky_${skySeed}`;
      if (this.cachedKey !== cacheKey) {
        this.bakeSketch(target, skySeed);
        this.cachedKey = cacheKey;
      }
      const blurPx = Math.max(0, focusError * (w * 0.032));
      ctx.save();
      if (blurPx > 0.35) {
        ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
      }
      ctx.drawImage(this.offscreen, 0, 0, w, h);
      ctx.restore();
      const rng = mulberry32(target ? target.id * 9973 + 17 : skySeed * 131 + 7);
      const starCount = target ? 18 : 28;
      for (let i = 0; i < starCount; i++) {
        const ang = rng() * Math.PI * 2;
        const dist = Math.sqrt(rng()) * r * 0.92;
        const sx = cx + Math.cos(ang) * dist;
        const sy = cy + Math.sin(ang) * dist;
        const baseR = (0.6 + rng() * 1.1) * (w / 240);
        const twinkle = 0.72 + 0.28 * Math.sin(timeSec * (1.8 + rng() * 2.5) + i * 2.1);
        const defocusSpread = 1 + focusError * 3;
        const alpha = (0.4 + rng() * 0.5) * twinkle / (1 + focusError * 1.3);
        ctx.fillStyle = `rgba(225, 238, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, baseR * defocusSpread, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(130, 185, 230, 0.24)";
      ctx.lineWidth = Math.max(1, w / 260);
      const innerGap = r * 0.36;
      const outerTick = r * 0.94;
      ctx.beginPath();
      ctx.moveTo(cx - outerTick, cy);
      ctx.lineTo(cx - innerGap, cy);
      ctx.moveTo(cx + innerGap, cy);
      ctx.lineTo(cx + outerTick, cy);
      ctx.moveTo(cx, cy - outerTick);
      ctx.lineTo(cx, cy - innerGap);
      ctx.moveTo(cx, cy + innerGap);
      ctx.lineTo(cx, cy + outerTick);
      ctx.stroke();
      const vig = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.68)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = target ? "rgba(143, 211, 255, 0.7)" : "rgba(120, 148, 185, 0.38)";
      ctx.lineWidth = Math.max(1.5, w / 120);
      ctx.stroke();
      ctx.restore();
    }
    bakeSketch(target, skySeed) {
      const ctx = this.offCtx;
      const S = this.offscreen.width;
      const cx = S / 2;
      const cy = S / 2;
      ctx.clearRect(0, 0, S, S);
      if (!target) {
        const rng2 = mulberry32(skySeed * 4099 + 11);
        for (let i = 0; i < 48; i++) {
          const x = rng2() * S;
          const y = rng2() * S;
          const rad = 0.5 + rng2() * 1.1;
          ctx.fillStyle = `rgba(215, 228, 250, ${(0.25 + rng2() * 0.5).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }
      const rng = mulberry32(target.id * 7919 + 42);
      const angle = (rng() - 0.5) * Math.PI;
      const scaleFactor = Math.max(0.72, Math.min(1.18, 0.76 + Math.log10(Math.max(2, target.sizeArcmin)) * 0.24));
      ctx.save();
      ctx.translate(cx, cy);
      switch (target.sketchStyle) {
        case "spiral_grand":
        case "spiral_tilted":
        case "spiral_barred":
        case "interacting_pair":
          this.drawSpiralGalaxy(ctx, S * 0.38 * scaleFactor, target.sketchStyle, angle, rng);
          break;
        case "spiral_edge":
          this.drawEdgeGalaxy(ctx, S * 0.42 * scaleFactor, angle, rng);
          break;
        case "elliptical":
          this.drawEllipticalGalaxy(ctx, S * 0.3 * scaleFactor, angle, rng);
          break;
        case "diffuse_orion":
          this.drawOrionNebula(ctx, S * 0.42, rng);
          break;
        case "diffuse_wisps":
        case "trifid_lanes":
          this.drawDiffuseNebula(ctx, S * 0.38 * scaleFactor, target.sketchStyle === "trifid_lanes", rng);
          break;
        case "ring_nebula":
          this.drawRingNebula(ctx, S * 0.24, angle, rng);
          break;
        case "dumbbell_nebula":
          this.drawDumbbellNebula(ctx, S * 0.31, angle, rng);
          break;
        case "crab_filaments":
          this.drawCrabNebula(ctx, S * 0.32, angle, rng);
          break;
        case "owl_nebula":
          this.drawOwlNebula(ctx, S * 0.28, rng);
          break;
        case "globular_dense":
        case "globular_loose":
          this.drawGlobularCluster(ctx, S * 0.34 * scaleFactor, target.sketchStyle === "globular_dense", rng);
          break;
        case "open_pleiades":
          this.drawOpenCluster(ctx, S * 0.39, 14, true, rng);
          break;
        case "open_rich":
          this.drawOpenCluster(ctx, S * 0.38, 46, false, rng);
          break;
        case "open_sparse":
          this.drawOpenCluster(ctx, S * 0.34, 18, false, rng);
          break;
        case "double_star":
          this.drawDoubleStar(ctx, S * 0.16, angle);
          break;
      }
      ctx.restore();
    }
    drawSpiralGalaxy(ctx, radius, style, angle, rng) {
      const tilt = style === "spiral_tilted" ? 0.42 : style === "spiral_barred" ? 0.72 : 0.86;
      ctx.save();
      ctx.rotate(angle);
      ctx.scale(1, tilt);
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 1.15);
      halo.addColorStop(0, "rgba(245, 250, 255, 0.92)");
      halo.addColorStop(0.2, "rgba(210, 228, 248, 0.55)");
      halo.addColorStop(0.55, "rgba(170, 198, 230, 0.18)");
      halo.addColorStop(1, "rgba(150, 180, 220, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
      ctx.fill();
      if (style === "spiral_barred") {
        ctx.strokeStyle = "rgba(235, 244, 255, 0.55)";
        ctx.lineWidth = radius * 0.16;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-radius * 0.35, 0);
        ctx.lineTo(radius * 0.35, 0);
        ctx.stroke();
      }
      const arms = style === "spiral_grand" || style === "interacting_pair" ? 2 : 2 + Math.floor(rng() * 2);
      for (let a = 0; a < arms; a++) {
        const baseTheta = a * Math.PI * 2 / arms;
        for (let i = 0; i < 85; i++) {
          const t = i / 84;
          const theta = baseTheta + t * Math.PI * 2.15;
          const r = radius * (0.1 + t * 0.92);
          const spread = (1 - t * 0.35) * radius * 0.095;
          const x = Math.cos(theta) * r + (rng() - 0.5) * spread;
          const y = Math.sin(theta) * r + (rng() - 0.5) * spread;
          const knotR = (1.5 + rng() * 5.2) * (1 - t * 0.45);
          const alpha = (0.16 + rng() * 0.22) * (1 - t * 0.65);
          const g = ctx.createRadialGradient(x, y, 0, x, y, knotR * 1.9);
          g.addColorStop(0, `rgba(235, 244, 255, ${alpha.toFixed(3)})`);
          g.addColorStop(1, "rgba(200, 220, 245, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, knotR * 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (style === "interacting_pair") {
        const cx2 = radius * 0.95;
        const cy2 = -radius * 0.38;
        const g2 = ctx.createRadialGradient(cx2, cy2, 1, cx2, cy2, radius * 0.34);
        g2.addColorStop(0, "rgba(248, 252, 255, 0.9)");
        g2.addColorStop(0.45, "rgba(205, 225, 245, 0.35)");
        g2.addColorStop(1, "rgba(180, 200, 230, 0)");
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.arc(cx2, cy2, radius * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      const core = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.24);
      core.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      core.addColorStop(0.5, "rgba(225, 238, 255, 0.55)");
      core.addColorStop(1, "rgba(200, 220, 245, 0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawEdgeGalaxy(ctx, radius, angle, rng) {
      ctx.save();
      ctx.rotate(angle);
      const bulge = ctx.createRadialGradient(0, 0, 1, 0, 0, radius * 0.45);
      bulge.addColorStop(0, "rgba(252, 254, 255, 0.95)");
      bulge.addColorStop(0.4, "rgba(215, 232, 250, 0.45)");
      bulge.addColorStop(1, "rgba(170, 195, 225, 0)");
      ctx.fillStyle = bulge;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.scale(1, 0.16);
      const disk = ctx.createRadialGradient(0, 0, 2, 0, 0, radius);
      disk.addColorStop(0, "rgba(250, 253, 255, 0.95)");
      disk.addColorStop(0.55, "rgba(208, 226, 245, 0.42)");
      disk.addColorStop(1, "rgba(180, 200, 230, 0)");
      ctx.fillStyle = disk;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = "rgba(8, 12, 22, 0.78)";
      ctx.lineWidth = radius * 0.055;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.88, radius * 0.02);
      ctx.quadraticCurveTo(0, radius * 0.06, radius * 0.88, radius * 0.02);
      ctx.stroke();
      for (let i = 0; i < 30; i++) {
        const x = (rng() - 0.5) * radius * 1.5;
        const y = (rng() - 0.5) * radius * 0.14;
        ctx.fillStyle = `rgba(235, 244, 255, ${(0.08 + rng() * 0.14).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, 2 + rng() * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawEllipticalGalaxy(ctx, radius, angle, rng) {
      ctx.save();
      ctx.rotate(angle);
      ctx.scale(1, 0.65 + rng() * 0.28);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, radius);
      g.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      g.addColorStop(0.22, "rgba(230, 240, 252, 0.68)");
      g.addColorStop(0.55, "rgba(190, 212, 238, 0.25)");
      g.addColorStop(1, "rgba(160, 185, 220, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawOrionNebula(ctx, radius, rng) {
      for (let i = 0; i < 55; i++) {
        const t = (rng() - 0.5) * Math.PI * 1.4;
        const wingR = radius * (0.25 + rng() * 0.65);
        const x = Math.sin(t) * wingR * 1.15;
        const y = Math.cos(t) * wingR * 0.55 - radius * 0.12 + (rng() - 0.5) * 24;
        const puffR = 14 + rng() * 28;
        const alpha = 0.08 + rng() * 0.12;
        const g = ctx.createRadialGradient(x, y, 1, x, y, puffR);
        g.addColorStop(0, `rgba(225, 242, 255, ${alpha.toFixed(3)})`);
        g.addColorStop(1, "rgba(170, 205, 240, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, puffR, 0, Math.PI * 2);
        ctx.fill();
      }
      const core = ctx.createRadialGradient(0, -4, 2, 0, -4, radius * 0.45);
      core.addColorStop(0, "rgba(250, 254, 255, 0.85)");
      core.addColorStop(0.45, "rgba(205, 230, 252, 0.35)");
      core.addColorStop(1, "rgba(160, 195, 235, 0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, -4, radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(8, 12, 22, 0.72)";
      ctx.beginPath();
      ctx.moveTo(radius * 0.14, -radius * 0.15);
      ctx.lineTo(radius * 0.65, -radius * 0.48);
      ctx.lineTo(radius * 0.45, -radius * 0.02);
      ctx.closePath();
      ctx.fill();
      const trap = [
        [-4, -3],
        [4, -5],
        [2, 3],
        [-5, 4]
      ];
      for (const [tx, ty] of trap) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(tx, ty, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawDiffuseNebula(ctx, radius, trifid, rng) {
      for (let i = 0; i < 65; i++) {
        const ang = rng() * Math.PI * 2;
        const dist = Math.sqrt(rng()) * radius * 0.72;
        const x = Math.cos(ang) * dist;
        const y = Math.sin(ang) * dist;
        const puffR = 12 + rng() * 30;
        const alpha = 0.07 + rng() * 0.11;
        const g = ctx.createRadialGradient(x, y, 0, x, y, puffR);
        g.addColorStop(0, `rgba(225, 238, 255, ${alpha.toFixed(3)})`);
        g.addColorStop(1, "rgba(170, 198, 235, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, puffR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(8, 12, 22, 0.7)";
      ctx.lineCap = "round";
      if (trifid) {
        ctx.lineWidth = 7;
        for (let k = 0; k < 3; k++) {
          const a = k * Math.PI * 2 / 3 + 0.3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * radius * 0.85, Math.sin(a) * radius * 0.85);
          ctx.stroke();
        }
      } else {
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-radius * 0.65, -radius * 0.25);
        ctx.quadraticCurveTo(0, radius * 0.08, radius * 0.7, radius * 0.3);
        ctx.stroke();
      }
      for (let i = 0; i < 9; i++) {
        const x = (rng() - 0.5) * radius * 1.1;
        const y = (rng() - 0.5) * radius * 1.1;
        ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
        ctx.beginPath();
        ctx.arc(x, y, 1.3 + rng() * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawRingNebula(ctx, radius, angle, rng) {
      ctx.save();
      ctx.rotate(angle);
      ctx.scale(1, 0.78);
      const ring = ctx.createRadialGradient(0, 0, radius * 0.32, 0, 0, radius);
      ring.addColorStop(0, "rgba(180, 210, 240, 0.14)");
      ring.addColorStop(0.45, "rgba(210, 232, 252, 0.32)");
      ring.addColorStop(0.7, "rgba(245, 252, 255, 0.92)");
      ring.addColorStop(0.86, "rgba(205, 228, 250, 0.42)");
      ring.addColorStop(1, "rgba(160, 195, 235, 0)");
      ctx.fillStyle = ring;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2;
        const x = Math.cos(a) * radius * 0.72;
        const y = Math.sin(a) * radius * 0.72;
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.08 + rng() * 0.14).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, 4 + rng() * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.beginPath();
      ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawDumbbellNebula(ctx, radius, angle, rng) {
      ctx.save();
      ctx.rotate(angle);
      const env = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 0.95);
      env.addColorStop(0, "rgba(215, 234, 252, 0.35)");
      env.addColorStop(0.7, "rgba(180, 210, 240, 0.16)");
      env.addColorStop(1, "rgba(150, 185, 225, 0)");
      ctx.fillStyle = env;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.95, 0, Math.PI * 2);
      ctx.fill();
      for (const side of [-1, 1]) {
        const lx = side * radius * 0.34;
        const lobe = ctx.createRadialGradient(lx, 0, 2, lx, 0, radius * 0.56);
        lobe.addColorStop(0, "rgba(248, 253, 255, 0.82)");
        lobe.addColorStop(0.55, "rgba(210, 230, 250, 0.34)");
        lobe.addColorStop(1, "rgba(180, 205, 235, 0)");
        ctx.fillStyle = lobe;
        ctx.beginPath();
        ctx.ellipse(lx, 0, radius * 0.42, radius * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 20; i++) {
        const x = (rng() - 0.5) * radius * 1.1;
        const y = (rng() - 0.5) * radius * 1;
        ctx.fillStyle = `rgba(240, 248, 255, ${(0.06 + rng() * 0.1).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, 5 + rng() * 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawCrabNebula(ctx, radius, angle, rng) {
      ctx.save();
      ctx.rotate(angle);
      ctx.scale(1.15, 0.76);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, radius);
      g.addColorStop(0, "rgba(242, 249, 255, 0.72)");
      g.addColorStop(0.55, "rgba(195, 220, 245, 0.32)");
      g.addColorStop(1, "rgba(160, 190, 230, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(245, 252, 255, 0.42)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 26; i++) {
        const a1 = rng() * Math.PI * 2;
        const r1 = rng() * radius * 0.35;
        const a2 = a1 + (rng() - 0.5) * 1.1;
        const r2 = radius * (0.55 + rng() * 0.42);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
        ctx.quadraticCurveTo(
          Math.cos((a1 + a2) / 2) * r2 * 0.65 + (rng() - 0.5) * 14,
          Math.sin((a1 + a2) / 2) * r2 * 0.65 + (rng() - 0.5) * 14,
          Math.cos(a2) * r2,
          Math.sin(a2) * r2
        );
        ctx.stroke();
      }
      ctx.restore();
    }
    drawOwlNebula(ctx, radius, rng) {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, radius);
      g.addColorStop(0, "rgba(225, 240, 252, 0.68)");
      g.addColorStop(0.76, "rgba(200, 225, 245, 0.48)");
      g.addColorStop(0.92, "rgba(180, 208, 238, 0.14)");
      g.addColorStop(1, "rgba(160, 190, 225, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      for (const side of [-1, 1]) {
        const ex = side * radius * 0.33;
        const ey = -radius * 0.08 + (rng() - 0.5) * 4;
        const eye = ctx.createRadialGradient(ex, ey, 1, ex, ey, radius * 0.25);
        eye.addColorStop(0, "rgba(10, 16, 28, 0.72)");
        eye.addColorStop(1, "rgba(10, 16, 28, 0)");
        ctx.fillStyle = eye;
        ctx.beginPath();
        ctx.arc(ex, ey, radius * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawGlobularCluster(ctx, radius, dense, rng) {
      const core = ctx.createRadialGradient(0, 0, 1, 0, 0, radius * (dense ? 0.78 : 0.68));
      core.addColorStop(0, dense ? "rgba(255, 255, 255, 0.96)" : "rgba(242, 248, 255, 0.75)");
      core.addColorStop(0.28, dense ? "rgba(225, 238, 252, 0.58)" : "rgba(205, 225, 245, 0.36)");
      core.addColorStop(0.65, "rgba(180, 205, 235, 0.12)");
      core.addColorStop(1, "rgba(150, 180, 220, 0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.85, 0, Math.PI * 2);
      ctx.fill();
      const count = dense ? 240 : 150;
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const dist = Math.pow(rng(), dense ? 2.1 : 1.45) * radius * 1.1;
        const x = Math.cos(ang) * dist;
        const y = Math.sin(ang) * dist;
        const rStar = 0.65 + rng() * 1.25;
        const alpha = 0.45 + rng() * 0.55;
        ctx.fillStyle = `rgba(242, 248, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, rStar, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawOpenCluster(ctx, radius, count, withReflectionNebula, rng) {
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const dist = Math.pow(rng(), 0.72) * radius;
        const x = Math.cos(ang) * dist;
        const y = Math.sin(ang) * dist;
        const bright = i < (withReflectionNebula ? 7 : 6);
        const starR = bright ? 2.1 + rng() * 1.5 : 0.8 + rng() * 1.3;
        if (withReflectionNebula && bright) {
          const refl = ctx.createRadialGradient(x, y, 1, x, y, 24 + rng() * 16);
          refl.addColorStop(0, "rgba(200, 228, 255, 0.34)");
          refl.addColorStop(1, "rgba(160, 200, 245, 0)");
          ctx.fillStyle = refl;
          ctx.beginPath();
          ctx.arc(x, y, 40, 0, Math.PI * 2);
          ctx.fill();
        }
        const halo = ctx.createRadialGradient(x, y, 0.5, x, y, starR * 3.4);
        halo.addColorStop(0, "rgba(255, 255, 255, 0.98)");
        halo.addColorStop(0.35, "rgba(220, 238, 255, 0.45)");
        halo.addColorStop(1, "rgba(180, 210, 245, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, starR * 3.4, 0, Math.PI * 2);
        ctx.fill();
        if (bright) {
          ctx.strokeStyle = "rgba(235, 245, 255, 0.55)";
          ctx.lineWidth = 0.9;
          const sp = starR * 4.2;
          ctx.beginPath();
          ctx.moveTo(x - sp, y);
          ctx.lineTo(x + sp, y);
          ctx.moveTo(x, y - sp);
          ctx.lineTo(x, y + sp);
          ctx.stroke();
        }
      }
    }
    drawDoubleStar(ctx, sep, angle) {
      const dx = Math.cos(angle) * sep * 0.5;
      const dy = Math.sin(angle) * sep * 0.5;
      for (const [x, y, r] of [
        [-dx, -dy, 3.2],
        [dx, dy, 2.7]
      ]) {
        const g = ctx.createRadialGradient(x, y, 0.5, x, y, r * 4.5);
        g.addColorStop(0, "rgba(255, 255, 255, 1)");
        g.addColorStop(0.35, "rgba(225, 240, 255, 0.5)");
        g.addColorStop(1, "rgba(180, 210, 245, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  // src/data/constellations.ts
  var BRIGHT_STARS = [
    // Orion
    { name: "Betelgeuse", ra: 5.92, dec: 7.41, mag: 0.4, color: "#ffd4a3" },
    { name: "Rigel", ra: 5.24, dec: -8.2, mag: 0.1, color: "#cfe4ff" },
    { name: "Bellatrix", ra: 5.42, dec: 6.35, mag: 1.6, color: "#dbeaff" },
    { name: "Saiph", ra: 5.8, dec: -9.67, mag: 2.1, color: "#dceaff" },
    { ra: 5.53, dec: -0.3, mag: 2.2, color: "#e6f0ff" },
    // Mintaka
    { ra: 5.6, dec: -1.2, mag: 1.7, color: "#e6f0ff" },
    // Alnilam
    { ra: 5.68, dec: -1.94, mag: 1.7, color: "#e6f0ff" },
    // Alnitak
    // Canis Major & Minor
    { name: "Sirius", ra: 6.75, dec: -16.72, mag: -1.4, color: "#d8ecff" },
    { name: "Procyon", ra: 7.65, dec: 5.22, mag: 0.4, color: "#fff4dc" },
    // Taurus & Auriga
    { name: "Aldebaran", ra: 4.6, dec: 16.51, mag: 0.9, color: "#ffcca0" },
    { name: "Elnath", ra: 5.44, dec: 28.61, mag: 1.7, color: "#dcecff" },
    { name: "Capella", ra: 5.28, dec: 46, mag: 0.1, color: "#fff3c4" },
    // Gemini
    { name: "Castor", ra: 7.58, dec: 31.89, mag: 1.6, color: "#e8f1ff" },
    { name: "Pollux", ra: 7.75, dec: 28.03, mag: 1.1, color: "#ffe1b5" },
    // Leo
    { name: "Regulus", ra: 10.14, dec: 11.97, mag: 1.4, color: "#dcecff" },
    { name: "Denebola", ra: 11.82, dec: 14.57, mag: 2.1, color: "#eef4ff" },
    { ra: 10.33, dec: 19.84, mag: 2, color: "#ffe3b3" },
    // Algieba
    // Virgo & Bootes
    { name: "Spica", ra: 13.42, dec: -11.16, mag: 1, color: "#cfe4ff" },
    { name: "Arcturus", ra: 14.26, dec: 19.18, mag: 0, color: "#ffc98b" },
    // Ursa Major (Big Dipper)
    { name: "Dubhe", ra: 11.06, dec: 61.75, mag: 1.8, color: "#ffe4ba" },
    { ra: 11.03, dec: 56.38, mag: 2.4, color: "#eef5ff" },
    // Merak
    { ra: 11.9, dec: 53.69, mag: 2.4, color: "#eef5ff" },
    // Phecda
    { ra: 12.26, dec: 57.03, mag: 3.3, color: "#eef5ff" },
    // Megrez
    { ra: 12.9, dec: 55.96, mag: 1.8, color: "#eef5ff" },
    // Alioth
    { ra: 13.4, dec: 54.93, mag: 2.2, color: "#eef5ff" },
    // Mizar
    { name: "Alkaid", ra: 13.79, dec: 49.31, mag: 1.9, color: "#dcecff" },
    // Polaris
    { name: "Polaris", ra: 2.53, dec: 89.26, mag: 2, color: "#fff4d6" },
    // Cassiopeia & Perseus & Andromeda
    { ra: 0.15, dec: 59.15, mag: 2.3, color: "#eef4ff" },
    // Caph
    { ra: 0.67, dec: 56.54, mag: 2.2, color: "#ffe3b5" },
    // Schedar
    { ra: 0.94, dec: 60.72, mag: 2.2, color: "#dcecff" },
    // Gamma Cas
    { ra: 1.43, dec: 60.24, mag: 2.7, color: "#eef4ff" },
    // Ruchbah
    { ra: 1.91, dec: 63.67, mag: 3.4, color: "#dcecff" },
    // Segin
    { name: "Mirfak", ra: 3.41, dec: 49.86, mag: 1.8, color: "#fff3d2" },
    { name: "Algol", ra: 3.14, dec: 40.96, mag: 2.1, color: "#dcecff" },
    { name: "Alpheratz", ra: 0.14, dec: 29.09, mag: 2.1, color: "#dcecff" },
    { ra: 1.16, dec: 35.62, mag: 2.1, color: "#ffd3a0" },
    // Mirach
    { ra: 2.06, dec: 42.33, mag: 2.1, color: "#ffd9a8" },
    // Almach
    // Summer Triangle & Scorpius / Sagittarius
    { name: "Vega", ra: 18.62, dec: 38.78, mag: 0, color: "#d8ecff" },
    { name: "Deneb", ra: 20.69, dec: 45.28, mag: 1.3, color: "#e6f1ff" },
    { name: "Altair", ra: 19.85, dec: 8.87, mag: 0.8, color: "#f2f6ff" },
    { name: "Antares", ra: 16.49, dec: -26.43, mag: 1, color: "#ffad78" },
    { name: "Shaula", ra: 17.56, dec: -37.1, mag: 1.6, color: "#dcecff" },
    { ra: 18.4, dec: -34.38, mag: 1.8, color: "#dcecff" },
    // Kaus Australis
    { ra: 18.92, dec: -26.3, mag: 2.1, color: "#dcecff" },
    // Nunki
    { ra: 16.69, dec: 31.6, mag: 2.8, color: "#fff0d0" }
    // Kornephoros (Hercules)
  ];
  var CONSTELLATIONS = [
    {
      name: "Orion",
      code: "ORI",
      labelRa: 5.55,
      labelDec: 2.5,
      lines: [
        [[5.92, 7.41], [5.42, 6.35]],
        [[5.92, 7.41], [5.68, -1.94]],
        [[5.42, 6.35], [5.53, -0.3]],
        [[5.53, -0.3], [5.6, -1.2]],
        [[5.6, -1.2], [5.68, -1.94]],
        [[5.53, -0.3], [5.24, -8.2]],
        [[5.68, -1.94], [5.8, -9.67]],
        [[5.24, -8.2], [5.8, -9.67]]
      ]
    },
    {
      name: "Ursa Major",
      code: "UMA",
      labelRa: 12.1,
      labelDec: 58.8,
      lines: [
        [[11.06, 61.75], [11.03, 56.38]],
        [[11.03, 56.38], [11.9, 53.69]],
        [[11.9, 53.69], [12.26, 57.03]],
        [[12.26, 57.03], [11.06, 61.75]],
        [[12.26, 57.03], [12.9, 55.96]],
        [[12.9, 55.96], [13.4, 54.93]],
        [[13.4, 54.93], [13.79, 49.31]]
      ]
    },
    {
      name: "Cassiopeia",
      code: "CAS",
      labelRa: 1,
      labelDec: 63,
      lines: [
        [[0.15, 59.15], [0.67, 56.54]],
        [[0.67, 56.54], [0.94, 60.72]],
        [[0.94, 60.72], [1.43, 60.24]],
        [[1.43, 60.24], [1.91, 63.67]]
      ]
    },
    {
      name: "Leo",
      code: "LEO",
      labelRa: 10.8,
      labelDec: 16.5,
      lines: [
        [[10.14, 11.97], [10.33, 19.84]],
        [[10.33, 19.84], [10.28, 23.42]],
        [[10.28, 23.42], [9.76, 23.77]],
        [[10.33, 19.84], [11.24, 20.52]],
        [[11.24, 20.52], [11.82, 14.57]],
        [[11.82, 14.57], [11.24, 15.43]],
        [[11.24, 15.43], [10.14, 11.97]]
      ]
    },
    {
      name: "Gemini",
      code: "GEM",
      labelRa: 7.1,
      labelDec: 24.5,
      lines: [
        [[7.58, 31.89], [7.75, 28.03]],
        [[7.58, 31.89], [6.63, 25.13]],
        [[6.63, 25.13], [6.25, 22.51]],
        [[7.75, 28.03], [7.07, 20.57]],
        [[7.07, 20.57], [6.63, 16.4]]
      ]
    },
    {
      name: "Taurus",
      code: "TAU",
      labelRa: 4.7,
      labelDec: 20.5,
      lines: [
        [[5.44, 28.61], [4.6, 16.51]],
        [[4.6, 16.51], [4.33, 15.63]],
        [[4.33, 15.63], [4.48, 19.18]],
        [[4.48, 19.18], [5.63, 21.14]]
      ]
    },
    {
      name: "Virgo",
      code: "VIR",
      labelRa: 13.1,
      labelDec: -3,
      lines: [
        [[13.42, -11.16], [12.69, -1.45]],
        [[12.69, -1.45], [13.04, 10.96]],
        [[12.69, -1.45], [12.33, -0.67]],
        [[13.42, -11.16], [13.58, -0.6]]
      ]
    },
    {
      name: "Scorpius",
      code: "SCO",
      labelRa: 16.8,
      labelDec: -29,
      lines: [
        [[16, -22.62], [16.49, -26.43]],
        [[16.49, -26.43], [16.84, -34.29]],
        [[16.84, -34.29], [17.56, -37.1]]
      ]
    },
    {
      name: "Sagittarius",
      code: "SGR",
      labelRa: 18.6,
      labelDec: -28,
      lines: [
        [[18.4, -34.38], [18.47, -25.42]],
        [[18.47, -25.42], [18.92, -26.3]],
        [[18.92, -26.3], [19.04, -29.88]],
        [[19.04, -29.88], [18.4, -34.38]]
      ]
    },
    {
      name: "Cygnus",
      code: "CYG",
      labelRa: 20.3,
      labelDec: 41,
      lines: [
        [[20.69, 45.28], [20.37, 40.26]],
        [[20.37, 40.26], [19.51, 27.96]],
        [[19.75, 45.13], [20.37, 40.26]],
        [[20.37, 40.26], [20.77, 33.97]]
      ]
    },
    {
      name: "Lyra",
      code: "LYR",
      labelRa: 18.85,
      labelDec: 35.5,
      lines: [
        [[18.62, 38.78], [18.83, 33.36]],
        [[18.83, 33.36], [18.98, 32.69]],
        [[18.98, 32.69], [18.91, 36.9]],
        [[18.91, 36.9], [18.62, 38.78]]
      ]
    },
    {
      name: "Andromeda",
      code: "AND",
      labelRa: 1.2,
      labelDec: 38.5,
      lines: [
        [[0.14, 29.09], [1.16, 35.62]],
        [[1.16, 35.62], [2.06, 42.33]]
      ]
    },
    {
      name: "Hercules",
      code: "HER",
      labelRa: 16.9,
      labelDec: 33,
      lines: [
        [[16.69, 31.6], [16.71, 38.92]],
        [[16.71, 38.92], [17.25, 36.81]],
        [[17.25, 36.81], [17.17, 24.84]],
        [[17.17, 24.84], [16.69, 31.6]]
      ]
    }
  ];

  // src/systems/astronomy.ts
  var OBSERVER_LAT_DEG = 34;
  var DUSK_LST_HOURS = 5.8;
  var DAWN_LST_HOURS = 16.8;
  var LST_SPAN_HOURS = DAWN_LST_HOURS - DUSK_LST_HOURS;
  var DEG2RAD = Math.PI / 180;
  var RAD2DEG = 180 / Math.PI;
  function wrapHours(h) {
    let v = h % 24;
    if (v < 0) v += 24;
    return v;
  }
  function wrapHourAngle(ha) {
    let v = ((ha + 12) % 24 + 24) % 24 - 12;
    return v;
  }
  function raDecToAltAz(raHours, decDeg, lstHours, latDeg = OBSERVER_LAT_DEG) {
    const haHours = wrapHourAngle(lstHours - raHours);
    const ha = haHours * 15 * DEG2RAD;
    const dec = decDeg * DEG2RAD;
    const lat = latDeg * DEG2RAD;
    const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
    const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
    const cosAlt = Math.cos(altRad);
    let azDeg = 0;
    if (Math.abs(cosAlt) > 1e-6) {
      const sinAz = -Math.sin(ha) * Math.cos(dec) / cosAlt;
      const cosAz = (Math.sin(dec) - Math.sin(lat) * sinAlt) / (Math.cos(lat) * cosAlt);
      azDeg = (Math.atan2(sinAz, cosAz) * RAD2DEG + 360) % 360;
    }
    return {
      alt: altRad * RAD2DEG,
      az: azDeg,
      hourAngle: haHours
    };
  }
  function altAzToRaDec(altDeg, azDeg, lstHours, latDeg = OBSERVER_LAT_DEG) {
    const alt = altDeg * DEG2RAD;
    const az = azDeg * DEG2RAD;
    const lat = latDeg * DEG2RAD;
    const sinDec = Math.sin(alt) * Math.sin(lat) + Math.cos(alt) * Math.cos(lat) * Math.cos(az);
    const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));
    const cosDec = Math.cos(decRad);
    let haHours = 0;
    if (Math.abs(cosDec) > 1e-6) {
      const sinHa = -Math.sin(az) * Math.cos(alt) / cosDec;
      const cosHa = (Math.sin(alt) - Math.sin(lat) * sinDec) / (Math.cos(lat) * cosDec);
      haHours = Math.atan2(sinHa, cosHa) * RAD2DEG / 15;
    }
    const ra = wrapHours(lstHours - haHours);
    return { ra, dec: decRad * RAD2DEG };
  }
  function projectAltAzToDome(altDeg, azDeg) {
    const r = (90 - altDeg) / 90;
    const azRad = azDeg * DEG2RAD;
    const nx = -r * Math.sin(azRad);
    const ny = -r * Math.cos(azRad);
    return { nx, ny, r };
  }
  function domeToAltAz(nx, ny) {
    const r = Math.min(1, Math.hypot(nx, ny));
    const alt = Math.max(0, 90 * (1 - r));
    const az = (Math.atan2(-nx, -ny) * RAD2DEG + 360) % 360;
    return { alt, az };
  }
  function formatRA(raHours) {
    const wrapped = wrapHours(raHours);
    const h = Math.floor(wrapped);
    const m = Math.floor((wrapped - h) * 60);
    return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m`;
  }
  function formatDec(decDeg) {
    const sign = decDeg >= 0 ? "+" : "\u2212";
    const abs = Math.abs(decDeg);
    const d = Math.floor(abs);
    const m = Math.floor((abs - d) * 60);
    return `${sign}${String(d).padStart(2, "0")}\xB0 ${String(m).padStart(2, "0")}\u2032`;
  }
  function formatClockTime(nightProgress) {
    const totalHours = (19.5 + nightProgress * 11) % 24;
    const h = Math.floor(totalHours);
    const m = Math.floor((totalHours - h) * 60);
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
  }
  function formatTimer(seconds) {
    const clamped = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  function computeMarathonRank(loggedCount) {
    if (loggedCount >= 110) {
      return {
        title: "Grand Astronomer",
        badgeText: "ALL 110 MESSIER OBJECTS LOGGED",
        subtitle: "You conquered the entire Messier Marathon from dusk to dawn!",
        tier: "grand"
      };
    }
    if (loggedCount >= 80) {
      return {
        title: "Messier Master",
        badgeText: "DEEP-SKY MARATHON VETERAN",
        subtitle: "An extraordinary night of cosmic discovery across the heavens.",
        tier: "master"
      };
    }
    if (loggedCount >= 45) {
      return {
        title: "Celestial Navigator",
        badgeText: "OBSERVATORY NAVIGATOR",
        subtitle: "Skilled with coordinates, star charts, and deep-sky classification.",
        tier: "navigator"
      };
    }
    if (loggedCount >= 15) {
      return {
        title: "Deep-Sky Explorer",
        badgeText: "BACKYARD OBSERVER",
        subtitle: "You charted nebulae, galaxies, and clusters across the rotating sky.",
        tier: "explorer"
      };
    }
    return {
      title: "Novice Stargazer",
      badgeText: "FIRST LIGHT LOGGED",
      subtitle: "Your journey through the Messier Catalog has begun!",
      tier: "stargazer"
    };
  }

  // src/render/skyAtlasRenderer.ts
  var SkyAtlasRenderer = class {
    canvas;
    ctx;
    width = 800;
    height = 600;
    dpr = 1;
    dome = { cx: 400, cy: 300, radius: 260 };
    bgStars = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("SkyAtlas 2D context unavailable");
      this.ctx = ctx;
      let seed = 17740110;
      const rand = () => {
        seed = seed * 1664525 + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < 320; i++) {
        const ra = rand() * 24;
        const u = rand() * 1.65 - 0.65;
        const dec = Math.asin(Math.max(-0.98, Math.min(0.98, u))) * (180 / Math.PI);
        this.bgStars.push({
          ra,
          dec,
          size: 0.6 + rand() * 1.15,
          alpha: 0.22 + rand() * 0.48,
          phase: rand() * Math.PI * 2
        });
      }
    }
    resize(cssWidth, cssHeight, dockRightPx, dockBottomPx, topSafePx) {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(300, Math.round(cssWidth));
      this.height = Math.max(300, Math.round(cssHeight));
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      const availW = Math.max(220, this.width - dockRightPx - 28);
      const availH = Math.max(220, this.height - topSafePx - dockBottomPx - 20);
      const radius = Math.max(105, Math.min(availW, availH) * 0.475);
      const cx = 14 + availW / 2;
      const cy = topSafePx + 10 + availH / 2;
      this.dome = { cx, cy, radius };
      return this.dome;
    }
    getDome() {
      return this.dome;
    }
    screenToNorm(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const nx = (sx - this.dome.cx) / this.dome.radius;
      const ny = (sy - this.dome.cy) / this.dome.radius;
      const dist = Math.hypot(nx, ny);
      return { nx, ny, inside: dist <= 1.04 };
    }
    render(state) {
      const ctx = this.ctx;
      const { cx, cy, radius } = this.dome;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      const duskGlow = Math.max(0, 1 - state.nightProgress * 5.2);
      const dawnGlow = Math.max(0, (state.nightProgress - 0.8) * 5);
      const bgGrad = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, Math.max(this.width, this.height) * 0.85);
      bgGrad.addColorStop(0, "#0a1226");
      bgGrad.addColorStop(0.6, "#070c1a");
      bgGrad.addColorStop(1, "#040710");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);
      if (duskGlow > 0.01) {
        const wg = ctx.createRadialGradient(cx + radius * 0.92, cy, 10, cx + radius * 0.92, cy, radius * 0.7);
        wg.addColorStop(0, `rgba(215, 118, 72, ${(0.22 * duskGlow).toFixed(3)})`);
        wg.addColorStop(0.5, `rgba(110, 68, 130, ${(0.1 * duskGlow).toFixed(3)})`);
        wg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      if (dawnGlow > 0.01) {
        const eg = ctx.createRadialGradient(cx - radius * 0.92, cy, 10, cx - radius * 0.92, cy, radius * 0.7);
        eg.addColorStop(0, `rgba(225, 148, 92, ${(0.24 * dawnGlow).toFixed(3)})`);
        eg.addColorStop(0.5, `rgba(120, 92, 160, ${(0.1 * dawnGlow).toFixed(3)})`);
        eg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = eg;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();
      const domeGrad = ctx.createRadialGradient(cx, cy, radius * 0.02, cx, cy, radius);
      domeGrad.addColorStop(0, "#0d1833");
      domeGrad.addColorStop(0.7, "#091124");
      domeGrad.addColorStop(0.95, "#0c162b");
      domeGrad.addColorStop(1, "#122038");
      ctx.fillStyle = domeGrad;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      if (state.showGrid) {
        this.drawCoordinateGrid(ctx, cx, cy, radius, state.lstHours);
      }
      for (const s of this.bgStars) {
        const sky = raDecToAltAz(s.ra, s.dec, state.lstHours);
        if (sky.alt <= 0.5) continue;
        const p = projectAltAzToDome(sky.alt, sky.az);
        const sx = cx + p.nx * radius;
        const sy = cy + p.ny * radius;
        const tw = 0.72 + 0.28 * Math.sin(state.timeSec * 1.6 + s.phase);
        const horizonFade = Math.min(1, sky.alt / 10);
        ctx.fillStyle = `rgba(205, 224, 255, ${(s.alpha * tw * horizonFade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.showConstellations) {
        this.drawConstellations(ctx, cx, cy, radius, state.lstHours);
      }
      for (const st of BRIGHT_STARS) {
        const sky = raDecToAltAz(st.ra, st.dec, state.lstHours);
        if (sky.alt <= 1) continue;
        const p = projectAltAzToDome(sky.alt, sky.az);
        const sx = cx + p.nx * radius;
        const sy = cy + p.ny * radius;
        const rStar = Math.max(1.3, 3.2 - st.mag * 0.55);
        const horizonFade = Math.min(1, sky.alt / 12);
        ctx.save();
        ctx.globalAlpha = 0.9 * horizonFade;
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(sx, sy, rStar, 0, Math.PI * 2);
        ctx.fill();
        if (st.mag <= 1.2) {
          ctx.globalAlpha = 0.25 * horizonFade;
          ctx.beginPath();
          ctx.arc(sx, sy, rStar * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      this.drawMessierMarkers(ctx, cx, cy, radius, state);
      this.drawTelescopeReticle(ctx, cx, cy, radius, state);
      ctx.restore();
      this.drawHorizonRing(ctx, cx, cy, radius);
      ctx.restore();
    }
    drawCoordinateGrid(ctx, cx, cy, radius, lstHours) {
      ctx.save();
      ctx.strokeStyle = "rgba(95, 138, 195, 0.11)";
      ctx.lineWidth = 0.85;
      for (const dec of [-20, 0, 30, 60]) {
        ctx.beginPath();
        let started = false;
        for (let ra = 0; ra <= 24; ra += 0.4) {
          const sky = raDecToAltAz(ra, dec, lstHours);
          if (sky.alt < 0) {
            started = false;
            continue;
          }
          const p = projectAltAzToDome(sky.alt, sky.az);
          const x = cx + p.nx * radius;
          const y = cy + p.ny * radius;
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }
      for (let ra = 0; ra < 24; ra += 3) {
        ctx.beginPath();
        let started = false;
        for (let dec = -35; dec <= 85; dec += 5) {
          const sky = raDecToAltAz(ra, dec, lstHours);
          if (sky.alt < 0) {
            started = false;
            continue;
          }
          const p = projectAltAzToDome(sky.alt, sky.az);
          const x = cx + p.nx * radius;
          const y = cy + p.ny * radius;
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = "rgba(120, 175, 225, 0.18)";
      ctx.lineWidth = 1;
      for (const alt of [30, 60]) {
        const rr = (90 - alt) / 90 * radius;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      const warnR = (90 - 15) / 90 * radius;
      ctx.strokeStyle = "rgba(245, 172, 88, 0.2)";
      ctx.beginPath();
      ctx.arc(cx, cy, warnR, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(120, 175, 225, 0.12)";
      ctx.beginPath();
      ctx.moveTo(cx - radius, cy);
      ctx.lineTo(cx + radius, cy);
      ctx.moveTo(cx, cy - radius);
      ctx.lineTo(cx, cy + radius);
      ctx.stroke();
      ctx.strokeStyle = "rgba(143, 211, 255, 0.35)";
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy);
      ctx.lineTo(cx + 5, cy);
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx, cy + 5);
      ctx.stroke();
      ctx.restore();
    }
    drawConstellations(ctx, cx, cy, radius, lstHours) {
      ctx.save();
      ctx.strokeStyle = "rgba(125, 168, 220, 0.24)";
      ctx.lineWidth = 1;
      for (const c of CONSTELLATIONS) {
        let visibleSegs = 0;
        for (const [[ra1, dec1], [ra2, dec2]] of c.lines) {
          const s1 = raDecToAltAz(ra1, dec1, lstHours);
          const s2 = raDecToAltAz(ra2, dec2, lstHours);
          if (s1.alt < 1 && s2.alt < 1) continue;
          const p1 = projectAltAzToDome(Math.max(0, s1.alt), s1.az);
          const p2 = projectAltAzToDome(Math.max(0, s2.alt), s2.az);
          ctx.beginPath();
          ctx.moveTo(cx + p1.nx * radius, cy + p1.ny * radius);
          ctx.lineTo(cx + p2.nx * radius, cy + p2.ny * radius);
          ctx.stroke();
          visibleSegs++;
        }
        if (visibleSegs > 0 && radius > 160) {
          const ls = raDecToAltAz(c.labelRa, c.labelDec, lstHours);
          if (ls.alt > 8) {
            const lp = projectAltAzToDome(ls.alt, ls.az);
            ctx.font = '10px "SpaceMono", monospace';
            ctx.fillStyle = "rgba(145, 180, 225, 0.42)";
            ctx.textAlign = "center";
            ctx.fillText(c.name.toUpperCase(), cx + lp.nx * radius, cy + lp.ny * radius);
          }
        }
      }
      ctx.restore();
    }
    drawMessierMarkers(ctx, cx, cy, radius, state) {
      const pulse = 0.5 + 0.5 * Math.sin(state.timeSec * 5.2);
      for (const obj of MESSIER_CATALOG) {
        const sky = raDecToAltAz(obj.ra, obj.dec, state.lstHours);
        if (sky.alt < 0.2) continue;
        const status = state.statuses.get(obj.id) ?? "unlogged";
        const p = projectAltAzToDome(sky.alt, sky.az);
        const sx = cx + p.nx * radius;
        const sy = cy + p.ny * radius;
        const isLocked = state.lockedId === obj.id;
        const isHovered = state.hoveredId === obj.id;
        const isTutorial = state.tutorialTargetId === obj.id;
        const isSettingSoon = status === "unlogged" && sky.hourAngle > 0 && sky.alt < 16;
        ctx.save();
        if (isTutorial && status === "unlogged") {
          const tr = 13 + pulse * 8;
          ctx.strokeStyle = `rgba(120, 230, 255, ${(0.55 + pulse * 0.45).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx, sy, tr, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (isSettingSoon) {
          const wr = 9 + pulse * 6;
          ctx.strokeStyle = `rgba(255, 168, 76, ${(0.45 + pulse * 0.5).toFixed(2)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(sx, sy, wr, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (status === "logged") {
          ctx.fillStyle = "rgba(92, 224, 160, 0.25)";
          ctx.strokeStyle = "#6cf0b0";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          const markerColor = isSettingSoon ? "#ffb35c" : isLocked || isHovered ? "#a8ecff" : "rgba(180, 215, 255, 0.86)";
          ctx.strokeStyle = markerColor;
          ctx.fillStyle = isLocked ? "rgba(143, 211, 255, 0.35)" : "rgba(143, 211, 255, 0.14)";
          ctx.lineWidth = isLocked || isHovered ? 1.8 : 1.15;
          ctx.beginPath();
          ctx.arc(sx, sy, isLocked ? 5.5 : 4.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = markerColor;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        const showLabel = isLocked || isHovered || isTutorial || isSettingSoon || radius > 210 && obj.mag <= 5.2 && status !== "logged";
        if (showLabel) {
          ctx.font = isLocked || isTutorial ? 'bold 11px "SpaceMono", monospace' : '10px "SpaceMono", monospace';
          ctx.textBaseline = "middle";
          const labelText = status === "logged" || isTutorial ? `${obj.code} ${obj.name}` : isLocked ? `${obj.code} \xB7 ${obj.constellationCode}` : obj.code;
          const tw = ctx.measureText(labelText).width;
          const flipLeft = sx + tw + 18 > cx + radius;
          const boxX = flipLeft ? sx - tw - 14 : sx + 7;
          const textX = flipLeft ? sx - tw - 11 : sx + 10;
          ctx.textAlign = "left";
          ctx.fillStyle = "rgba(5, 9, 18, 0.8)";
          ctx.fillRect(boxX, sy - 7, tw + 6, 14);
          ctx.fillStyle = status === "logged" ? TYPE_METADATA[obj.type].color : isSettingSoon ? "#ffc478" : isLocked || isTutorial ? "#e8f7ff" : "rgba(205, 225, 250, 0.85)";
          ctx.fillText(labelText, textX, sy + 0.5);
        }
        ctx.restore();
      }
    }
    drawTelescopeReticle(ctx, cx, cy, radius, state) {
      const rx = cx + state.reticleNx * radius;
      const ry = cy + state.reticleNy * radius;
      ctx.save();
      if (state.slewTargetNx !== null && state.slewTargetNy !== null) {
        const tx = cx + state.slewTargetNx * radius;
        const ty = cy + state.slewTargetNy * radius;
        if (Math.hypot(tx - rx, ty - ry) > 6) {
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = "rgba(130, 215, 255, 0.45)";
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = "rgba(130, 215, 255, 0.65)";
          ctx.beginPath();
          ctx.arc(tx, ty, 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      const locked = state.lockedId !== null;
      const retColor = locked ? "#7ef2ff" : "#d6b778";
      const outerR = locked ? 19 : 22;
      ctx.strokeStyle = retColor;
      ctx.lineWidth = locked ? 1.8 : 1.4;
      ctx.beginPath();
      ctx.arc(rx, ry, outerR, 0, Math.PI * 2);
      ctx.stroke();
      const tickIn = outerR * 0.45;
      const tickOut = outerR + 7;
      ctx.beginPath();
      ctx.moveTo(rx - tickOut, ry);
      ctx.lineTo(rx - tickIn, ry);
      ctx.moveTo(rx + tickIn, ry);
      ctx.lineTo(rx + tickOut, ry);
      ctx.moveTo(rx, ry - tickOut);
      ctx.lineTo(rx, ry - tickIn);
      ctx.moveTo(rx, ry + tickIn);
      ctx.lineTo(rx, ry + tickOut);
      ctx.stroke();
      if (locked) {
        const b = outerR + 4;
        const len = 6;
        ctx.strokeStyle = "rgba(126, 242, 255, 0.85)";
        ctx.lineWidth = 2;
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1]
        ]) {
          ctx.beginPath();
          ctx.moveTo(rx + sx * b, ry + sy * (b - len));
          ctx.lineTo(rx + sx * b, ry + sy * b);
          ctx.lineTo(rx + sx * (b - len), ry + sy * b);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    drawHorizonRing(ctx, cx, cy, radius) {
      ctx.save();
      ctx.strokeStyle = "rgba(155, 198, 240, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(214, 183, 120, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(165, 200, 238, 0.35)";
      ctx.lineWidth = 1;
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = deg * Math.PI / 180;
        const major = deg % 45 === 0;
        const r0 = radius;
        const r1 = radius + (major ? 7 : 4);
        ctx.beginPath();
        ctx.moveTo(cx - Math.sin(rad) * r0, cy - Math.cos(rad) * r0);
        ctx.lineTo(cx - Math.sin(rad) * r1, cy - Math.cos(rad) * r1);
        ctx.stroke();
      }
      const cardinals = [
        ["N", 0, -1, "#9cd4ff"],
        ["E \xB7 RISING", -1, 0, "#8fe8c4"],
        ["S", 0, 1, "#9cd4ff"],
        ["W \xB7 SETTING", 1, 0, "#ffc478"]
      ];
      ctx.font = 'bold 11px "SpaceMono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const [label, dx, dy, color] of cardinals) {
        const offset = radius + 16;
        let tx = cx + dx * offset;
        let ty = cy + dy * offset;
        if (dx === -1) {
          ctx.textAlign = "right";
          tx = cx - radius - 10;
        } else if (dx === 1) {
          ctx.textAlign = "left";
          tx = cx + radius + 10;
        } else {
          ctx.textAlign = "center";
        }
        const text = radius < 175 && label.length > 1 ? label[0] : label;
        ctx.fillStyle = color;
        ctx.fillText(text, tx, ty);
      }
      ctx.restore();
    }
    /**
     * Find the closest visible Messier object to normalized dome coordinates.
     */
    findNearestVisible(nx, ny, lstHours, maxNormDist) {
      let best = null;
      let bestDist = maxNormDist;
      for (const obj of MESSIER_CATALOG) {
        const sky = raDecToAltAz(obj.ra, obj.dec, lstHours);
        if (sky.alt < 0.2) continue;
        const p = projectAltAzToDome(sky.alt, sky.az);
        const d = Math.hypot(p.nx - nx, p.ny - ny);
        if (d < bestDist) {
          bestDist = d;
          best = obj;
        }
      }
      return best;
    }
  };

  // src/ui/hudController.ts
  var HudController = class {
    cb;
    classifyButtons = /* @__PURE__ */ new Map();
    toastTimeout = null;
    activeFilter = "all";
    urgentTargetId = null;
    isCoarsePointer = false;
    // Cached DOM references
    elTitleOverlay;
    elTitleRecord;
    elChkTutorial;
    elSkyClock;
    elNightFill;
    elHudLogged;
    elHudScore;
    elHudTimer;
    elBtnMute;
    elHorizonAlert;
    elHorizonAlertText;
    elToast;
    elTargetCode;
    elTargetSub;
    elCoordReadout;
    elEyepieceClue;
    elEyepieceMag;
    elFocusSlider;
    elBtnSlewMode;
    elClassifyStatus;
    elGoToInput;
    elTutBanner;
    elTutStepLabel;
    elTutTitle;
    elTutBody;
    elTutActionBtn;
    elTutNextBtn;
    elConceptModal;
    elConceptBadge;
    elConceptTitle;
    elConceptBody;
    elConceptTip;
    elLogbookModal;
    elLogbookGrid;
    elLogbookSearch;
    elCertModal;
    constructor(cb) {
      this.cb = cb;
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.elTitleOverlay = this.req("title-overlay");
      this.elTitleRecord = this.req("title-record");
      this.elChkTutorial = this.req("chk-tutorial");
      this.elSkyClock = this.req("sky-clock");
      this.elNightFill = this.req("night-fill");
      this.elHudLogged = this.req("hud-logged");
      this.elHudScore = this.req("hud-score");
      this.elHudTimer = this.req("hud-timer");
      this.elBtnMute = this.req("btn-mute");
      this.elHorizonAlert = this.req("horizon-alert");
      this.elHorizonAlertText = this.req("horizon-alert-text");
      this.elToast = this.req("toast-banner");
      this.elTargetCode = this.req("target-code");
      this.elTargetSub = this.req("target-sub");
      this.elCoordReadout = this.req("coord-readout");
      this.elEyepieceClue = this.req("eyepiece-clue");
      this.elEyepieceMag = this.req("eyepiece-mag");
      this.elFocusSlider = this.req("focus-slider");
      this.elBtnSlewMode = this.req("btn-slew-mode");
      this.elClassifyStatus = this.req("classify-status");
      this.elGoToInput = this.req("goto-input");
      this.elTutBanner = this.req("tutorial-banner");
      this.elTutStepLabel = this.req("tut-step-label");
      this.elTutTitle = this.req("tut-title");
      this.elTutBody = this.req("tut-body");
      this.elTutActionBtn = this.req("btn-tut-action");
      this.elTutNextBtn = this.req("btn-tut-next");
      this.elConceptModal = this.req("concept-modal");
      this.elConceptBadge = this.req("concept-badge");
      this.elConceptTitle = this.req("concept-title");
      this.elConceptBody = this.req("concept-body");
      this.elConceptTip = this.req("concept-tip");
      this.elLogbookModal = this.req("logbook-modal");
      this.elLogbookGrid = this.req("logbook-grid");
      this.elLogbookSearch = this.req("logbook-search");
      this.elCertModal = this.req("cert-modal");
      this.buildClassifyButtons();
      this.wireEvents();
    }
    req(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el;
    }
    buildClassifyButtons() {
      const grid = this.req("classify-grid");
      grid.innerHTML = "";
      for (const meta of TYPE_LIST) {
        const btn = document.createElement("button");
        btn.className = "classify-btn";
        btn.dataset.type = meta.id;
        btn.innerHTML = `
        <div class="classify-top">
          <span style="color:${meta.color}">${meta.label}</span>
          <span class="classify-key">${meta.keyHint}</span>
        </div>
        <div class="classify-tip">${meta.summary}</div>
      `;
        btn.addEventListener("click", () => this.cb.onClassify(meta.id));
        grid.appendChild(btn);
        this.classifyButtons.set(meta.id, btn);
      }
    }
    wireEvents() {
      this.req("btn-start").addEventListener("click", () => {
        this.cb.onStart(this.elChkTutorial.checked);
      });
      this.req("btn-autofocus").addEventListener("click", () => this.cb.onAutoFocus());
      this.elFocusSlider.addEventListener("input", () => {
        this.cb.onFocusChange(Number(this.elFocusSlider.value));
      });
      this.elBtnSlewMode.addEventListener("click", () => this.cb.onToggleSlewMode());
      this.elBtnMute.addEventListener("click", () => this.cb.onToggleMute());
      this.req("btn-next-target").addEventListener("click", () => this.cb.onNextSetting());
      this.req("btn-goto-slew").addEventListener("click", () => this.submitGoTo());
      this.elGoToInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          this.submitGoTo();
        }
      });
      this.elHorizonAlert.addEventListener("click", () => {
        if (this.urgentTargetId !== null) {
          this.cb.onSlewToId(this.urgentTargetId);
        } else {
          this.cb.onNextSetting();
        }
      });
      this.req("btn-tut-skip").addEventListener("click", () => this.cb.onSkipTutorial());
      this.elTutActionBtn.addEventListener("click", () => this.cb.onTutorialAction());
      this.elTutNextBtn.addEventListener("click", () => this.cb.onTutorialFinish());
      this.req("btn-concept-ok").addEventListener("click", () => {
        this.elConceptModal.classList.remove("open");
        this.syncModalPause();
      });
      this.req("btn-guide").addEventListener("click", () => this.cb.onOpenGuide());
      this.req("btn-logbook-close").addEventListener("click", () => {
        this.elLogbookModal.classList.remove("open");
        this.syncModalPause();
      });
      this.elLogbookSearch.addEventListener("input", () => {
        this.elLogbookModal.dispatchEvent(new CustomEvent("refresh-logbook"));
      });
      const filterBtns = this.elLogbookModal.querySelectorAll("[data-filter]");
      filterBtns.forEach((b) => {
        b.addEventListener("click", () => {
          filterBtns.forEach((x) => x.classList.remove("active"));
          b.classList.add("active");
          this.activeFilter = b.dataset.filter ?? "all";
          this.elLogbookModal.dispatchEvent(new CustomEvent("refresh-logbook"));
        });
      });
      this.req("btn-cert-print").addEventListener("click", () => window.print());
      this.req("btn-cert-replay").addEventListener("click", () => {
        this.elCertModal.classList.remove("open");
        this.cb.onReplay();
      });
    }
    submitGoTo() {
      const val = this.elGoToInput.value.trim();
      if (!val) return;
      this.cb.onGoToQuery(val);
      this.elGoToInput.blur();
    }
    bindLogbookOpener(getSnapshot) {
      const open = () => {
        this.renderLogbook(getSnapshot().statuses, getSnapshot().lstHours);
        this.elLogbookModal.classList.add("open");
        this.syncModalPause();
      };
      this.req("btn-logbook").addEventListener("click", open);
      this.req("btn-cert-logbook").addEventListener("click", () => {
        this.elCertModal.classList.remove("open");
        open();
      });
      this.elLogbookModal.addEventListener("refresh-logbook", () => {
        const snap = getSnapshot();
        this.renderLogbook(snap.statuses, snap.lstHours);
      });
    }
    isAnyModalOpen() {
      return this.elConceptModal.classList.contains("open") || this.elLogbookModal.classList.contains("open") || this.elCertModal.classList.contains("open");
    }
    syncModalPause() {
      this.cb.onModalPauseChange(this.isAnyModalOpen());
    }
    updateTitleRecord(save) {
      const badge = save.grandAstronomerUnlocked ? " \xB7 \u2605 Grand Astronomer" : "";
      this.elTitleRecord.textContent = `Best Marathon: ${save.bestLogged} / 110 Logged \xB7 High Score: ${save.highScore}${badge}`;
      this.elChkTutorial.checked = !save.tutorialCompleted;
    }
    setTitleVisible(visible) {
      this.elTitleOverlay.classList.toggle("hidden", !visible);
      document.body.classList.toggle("title-active", visible);
    }
    setMutedLabel(muted) {
      this.elBtnMute.textContent = muted ? "Audio: Off" : "Audio: On";
    }
    setSlewModeLabel(mode) {
      this.elBtnSlewMode.textContent = mode === "fast" ? "Fast" : "Fine";
      this.elBtnSlewMode.classList.toggle("active", mode === "fine");
    }
    setFocusValue(val) {
      this.elFocusSlider.value = String(Math.round(val));
    }
    updateTopBar(nightProgress, loggedCount, score, remainingSeconds) {
      this.elSkyClock.textContent = formatClockTime(nightProgress);
      this.elNightFill.style.width = `${Math.min(100, Math.max(0, nightProgress * 100)).toFixed(1)}%`;
      this.elHudLogged.textContent = `${loggedCount} / 110`;
      this.elHudScore.textContent = String(score);
      this.elHudTimer.textContent = formatTimer(remainingSeconds);
      this.elHudTimer.classList.toggle("warn", remainingSeconds <= 45);
    }
    updateHorizonAlert(urgentObj, altDeg, urgentCount) {
      if (!urgentObj || urgentCount <= 0) {
        this.urgentTargetId = null;
        this.elHorizonAlert.classList.remove("visible");
        return;
      }
      this.urgentTargetId = urgentObj.id;
      const more = urgentCount > 1 ? ` (+${urgentCount - 1})` : "";
      this.elHorizonAlertText.textContent = `Horizon Warning: ${urgentObj.code} setting (${Math.max(1, Math.round(altDeg))}\xB0)${more} \xB7 Tap to Slew`;
      this.elHorizonAlert.classList.add("visible");
    }
    updateEyepiecePanel(target, status, ra, dec, alt, az, focusError) {
      this.elCoordReadout.innerHTML = `RA ${formatRA(ra)} \xB7 Dec ${formatDec(dec)}<br />Alt ${Math.round(alt)}\xB0 \xB7 Az ${String(Math.round(az)).padStart(3, "0")}\xB0`;
      if (!target) {
        this.elTargetCode.textContent = "Open Sky";
        this.elTargetSub.textContent = this.isCoarsePointer ? "Tap or drag star chart to aim reticle" : "Click, drag, or use WASD/Arrows to slew";
        this.elEyepieceClue.textContent = "Scan the star atlas or use the GoTo computer to center any Messier deep-sky marker.";
        this.elEyepieceMag.textContent = "40\xD7";
        this.elClassifyStatus.textContent = "No Target Locked";
        this.classifyButtons.forEach((btn) => btn.disabled = true);
        return;
      }
      const mag = target.sizeArcmin > 40 ? "40\xD7" : target.sizeArcmin > 12 ? "65\xD7" : "120\xD7";
      this.elEyepieceMag.textContent = mag;
      if (status === "logged") {
        this.elTargetCode.textContent = `${target.code} \xB7 ${target.name}`;
        this.elTargetSub.textContent = `${TYPE_METADATA[target.type].label} \xB7 ${target.constellation} \xB7 Mag ${target.mag.toFixed(1)}`;
        this.elEyepieceClue.textContent = `Logged! ${target.fact}`;
        this.elClassifyStatus.textContent = "Already Logged";
        this.classifyButtons.forEach((btn) => btn.disabled = true);
      } else {
        this.elTargetCode.textContent = `${target.code} \xB7 Unclassified`;
        this.elTargetSub.textContent = `Constellation: ${target.constellation} \xB7 Mag ${target.mag.toFixed(1)}`;
        this.elEyepieceClue.textContent = focusError > 0.28 ? "View is slightly soft \u2014 adjust the Focus slider (or tap Sharp) to clarify the sketch!" : `Eyepiece Clue: ${target.eyepieceHint}`;
        this.elClassifyStatus.textContent = "Select Type (1\u20135)";
        this.classifyButtons.forEach((btn) => btn.disabled = false);
      }
    }
    showToast(message, tone = "neutral") {
      this.elToast.textContent = message;
      this.elToast.className = `show ${tone}`;
      if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
      this.toastTimeout = window.setTimeout(() => {
        this.elToast.classList.remove("show");
      }, 3200);
    }
    showConceptModal(id) {
      const info = CONCEPTS[id];
      if (!info) return;
      this.elConceptBadge.textContent = info.badge;
      this.elConceptTitle.textContent = info.title;
      this.elConceptBody.textContent = info.body;
      this.elConceptTip.textContent = `Real-World Astronomy: ${info.realWorldTip}`;
      this.elConceptModal.classList.add("open");
      this.syncModalPause();
    }
    updateTutorialStep(step) {
      if (step < 0) {
        this.elTutBanner.classList.remove("visible");
        return;
      }
      this.elTutBanner.classList.add("visible");
      this.elTutStepLabel.textContent = `TUTORIAL \xB7 STEP ${step + 1} OF 4`;
      if (step === 0) {
        this.elTutTitle.textContent = "1. Slew to the Orion Nebula (M42)";
        this.elTutBody.textContent = this.isCoarsePointer ? 'Tap the pulsing cyan M42 marker on the star chart (or tap "Slew to M42" below) to aim your computerized telescope.' : "Click the pulsing cyan M42 marker on the star chart, drag the reticle, or use WASD/Arrows to aim at M42.";
        this.elTutActionBtn.style.display = "inline-block";
        this.elTutActionBtn.textContent = "Slew to M42";
        this.elTutNextBtn.style.display = "none";
      } else if (step === 1) {
        this.elTutTitle.textContent = "2. Focus the Eyepiece Sketch";
        this.elTutBody.textContent = 'Look at the circular eyepiece! M42 is slightly out of focus. Slide the Focus knob toward center (or tap "Sharp") to bring the glowing gas wisps into crisp focus.';
        this.elTutActionBtn.style.display = "inline-block";
        this.elTutActionBtn.textContent = "Auto-Focus Now";
        this.elTutNextBtn.style.display = "none";
      } else if (step === 2) {
        this.elTutTitle.textContent = "3. Classify What You See";
        this.elTutBody.textContent = 'Notice the billowing misty clouds around young stars! Under "Classify Target", choose "Diffuse Nebula" (or press key 2) to log M42 and earn bonus time.';
        this.elTutActionBtn.style.display = "none";
        this.elTutNextBtn.style.display = "none";
      } else {
        this.elTutTitle.textContent = "4. Beat the Western Horizon!";
        this.elTutBody.textContent = 'Awesome discovery! As Earth rotates from Dusk to Dawn, western targets sink toward the right edge (W \xB7 SETTING) and pulse amber. Use "Next Setting" or GoTo to catch them before they set!';
        this.elTutActionBtn.style.display = "none";
        this.elTutNextBtn.style.display = "inline-block";
        this.elTutNextBtn.textContent = "Start Hunting!";
      }
    }
    renderLogbook(statuses, lstHours) {
      const q = this.elLogbookSearch.value.trim().toLowerCase();
      this.elLogbookGrid.innerHTML = "";
      const frag = document.createDocumentFragment();
      let shown = 0;
      for (const obj of MESSIER_CATALOG) {
        const st = statuses.get(obj.id) ?? "unlogged";
        const sky = raDecToAltAz(obj.ra, obj.dec, lstHours);
        const visible = sky.alt >= 0.5;
        if (this.activeFilter === "logged" && st !== "logged") continue;
        if (this.activeFilter === "missed" && st !== "missed") continue;
        if (this.activeFilter === "visible" && (!visible || st === "logged")) continue;
        if (q) {
          const hay = `${obj.code} ${obj.name} ${obj.constellation} ${TYPE_METADATA[obj.type].label}`.toLowerCase();
          if (!hay.includes(q)) continue;
        }
        const item = document.createElement("button");
        item.className = `log-item ${st}`;
        const statusBadge = st === "logged" ? `<span style="color:#7ef0b5">\u2713 ${TYPE_METADATA[obj.type].shortLabel}</span>` : st === "missed" ? `<span style="color:#ff7b8a">Set Below Horizon</span>` : visible ? `<span style="color:#8fd3ff">Alt ${Math.round(sky.alt)}\xB0 \xB7 GoTo</span>` : `<span style="color:#7389ab">Below Horizon</span>`;
        item.innerHTML = `
        <div class="log-item-head">
          <span>${obj.code} \xB7 ${obj.constellationCode}</span>
          ${statusBadge}
        </div>
        <div class="log-item-name">${st === "logged" ? obj.name : "Unclassified Deep-Sky Object"}</div>
        <div class="log-item-fact">${st === "logged" ? obj.fact : `RA ${formatRA(obj.ra)} \xB7 Dec ${formatDec(obj.dec)} \xB7 Mag ${obj.mag.toFixed(1)}`}</div>
      `;
        item.addEventListener("click", () => {
          if (visible) {
            this.elLogbookModal.classList.remove("open");
            this.syncModalPause();
            this.cb.onSlewToId(obj.id);
          } else {
            this.showToast(`${obj.code} is currently below the horizon.`, "warn");
          }
        });
        frag.appendChild(item);
        shown++;
      }
      if (shown === 0) {
        const empty = document.createElement("div");
        empty.style.gridColumn = "1 / -1";
        empty.style.color = "#9ab2d4";
        empty.style.padding = "16px";
        empty.textContent = "No Messier objects match that filter yet.";
        frag.appendChild(empty);
      }
      this.elLogbookGrid.appendChild(frag);
    }
    showCertificate(loggedCount, missedCount, score, correctAttempts, totalAttempts) {
      const rank = computeMarathonRank(loggedCount);
      const accuracy = totalAttempts > 0 ? Math.round(correctAttempts / totalAttempts * 100) : 100;
      this.req("cert-seal").textContent = rank.tier === "grand" ? "\u2605" : rank.tier === "master" ? "\u2726" : "\u25CE";
      this.req("cert-badge").textContent = rank.badgeText;
      this.req("cert-rank").textContent = rank.title;
      this.req("cert-subtitle").textContent = rank.subtitle;
      this.req("cert-logged").textContent = `${loggedCount} / 110`;
      this.req("cert-score").textContent = String(score);
      this.req("cert-accuracy").textContent = `${accuracy}%`;
      this.req("cert-missed").textContent = String(missedCount);
      this.elCertModal.classList.add("open");
      this.syncModalPause();
    }
  };

  // src/main.ts
  var SAVE_KEY = "deep_sky_marathon_v1";
  var BASE_NIGHT_SECONDS = 600;
  var TIME_BONUS_SECONDS = 8;
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestLogged: 0,
    grandAstronomerUnlocked: false,
    tutorialCompleted: false,
    seenConcepts: [],
    muted: false
  };
  var DeepSkyMarathonGame = class {
    skyCanvas;
    eyepieceCanvas;
    skyRenderer;
    eyepieceRenderer;
    hud;
    audio;
    // Persistent save
    save = { ...DEFAULT_SAVE, seenConcepts: [] };
    audioUnlocked = false;
    audioLoaded = false;
    // Core run state
    screen = "title";
    paused = false;
    modalPaused = false;
    score = 0;
    loggedCount = 0;
    missedCount = 0;
    correctAttempts = 0;
    totalAttempts = 0;
    streak = 0;
    remainingSeconds = BASE_NIGHT_SECONDS;
    totalNightBudget = BASE_NIGHT_SECONDS;
    nightProgress = 0;
    // 0 = dusk, 1 = dawn
    lstHours = DUSK_LST_HOURS;
    elapsedTime = 0;
    // Telescope reticle state (normalized dome coords [-1, 1])
    reticleNx = 0;
    reticleNy = 0;
    slewTargetNx = null;
    slewTargetNy = null;
    slewTargetId = null;
    lockedId = null;
    hoveredId = null;
    focusValue = 50;
    // 0..100, 50 = razor sharp
    slewMode = "fast";
    // Object tracking
    statuses = /* @__PURE__ */ new Map();
    hasBeenVisible = /* @__PURE__ */ new Set();
    lastWarnAlertTime = -99;
    // Tutorial state (-1 inactive, 0..3 active steps)
    tutorialStep = -1;
    tutorialTargetId = 42;
    // M42 Orion Nebula (iconic & high in evening sky!)
    // Input state
    keysDown = /* @__PURE__ */ new Set();
    isDragging = false;
    pointerDownPos = null;
    dragMoved = false;
    // Loop timing
    lastRafMs = 0;
    lastHudSyncMs = 0;
    constructor() {
      this.skyCanvas = document.getElementById("sky-canvas");
      this.eyepieceCanvas = document.getElementById("eyepiece-canvas");
      this.skyRenderer = new SkyAtlasRenderer(this.skyCanvas);
      this.eyepieceRenderer = new EyepieceRenderer(this.eyepieceCanvas);
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.55,
        defaultSfxMinGapMs: 70
      });
      this.hud = new HudController({
        onStart: (withTutorial) => this.startMarathon(!withTutorial),
        onClassify: (type) => this.classifyLocked(type),
        onGoToQuery: (q) => this.handleGoToQuery(q),
        onNextSetting: () => this.slewToNextSettingTarget(),
        onSlewToId: (id) => this.slewToMessier(id),
        onFocusChange: (val) => this.setFocus(val),
        onAutoFocus: () => this.autoFocus(),
        onToggleSlewMode: () => this.toggleSlewMode(),
        onToggleMute: () => this.toggleMute(),
        onSkipTutorial: () => this.finishTutorial(),
        onTutorialAction: () => this.handleTutorialAction(),
        onTutorialFinish: () => this.finishTutorial(),
        onModalPauseChange: (isPaused) => {
          this.modalPaused = isPaused;
        },
        onOpenGuide: () => this.showNextGuideConcept(),
        onReplay: () => this.startMarathon(true)
      });
      this.hud.bindLogbookOpener(() => ({
        statuses: this.statuses,
        lstHours: this.lstHours
      }));
      this.resetCatalogStatuses();
      this.setupInputs();
      this.setupWindowHandle();
      this.handleResize();
      window.addEventListener("resize", () => this.handleResize());
      this.hydrateSave();
      this.preloadAudio();
      document.fonts?.ready?.then(() => {
        this.handleResize();
      });
      this.lastRafMs = performance.now();
      requestAnimationFrame((now) => this.frame(now));
    }
    async hydrateSave() {
      try {
        const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
        this.save = {
          ...DEFAULT_SAVE,
          ...raw,
          highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
          bestLogged: Number.isFinite(raw?.bestLogged) ? Number(raw.bestLogged) : 0,
          grandAstronomerUnlocked: Boolean(raw?.grandAstronomerUnlocked),
          tutorialCompleted: Boolean(raw?.tutorialCompleted),
          seenConcepts: Array.isArray(raw?.seenConcepts) ? raw.seenConcepts : [],
          muted: Boolean(raw?.muted)
        };
        this.audio.setMuted(this.save.muted);
        this.hud.setMutedLabel(this.save.muted);
        this.hud.updateTitleRecord(this.save);
      } catch {
        this.hud.updateTitleRecord(this.save);
      }
      registerAutoSave(() => ({ [SAVE_KEY]: this.buildSavePayload() }), {
        intervalMs: 12e3
      });
    }
    buildSavePayload() {
      return {
        ...this.save,
        highScore: Math.max(this.save.highScore, this.score),
        bestLogged: Math.max(this.save.bestLogged, this.loggedCount),
        grandAstronomerUnlocked: this.save.grandAstronomerUnlocked || this.loggedCount >= 110
      };
    }
    persistSave() {
      this.save = this.buildSavePayload();
      this.hud.updateTitleRecord(this.save);
      void saveState(SAVE_KEY, this.save);
    }
    async preloadAudio() {
      const res = await this.audio.load({
        bgm: "assets/audio/night_sky_bgm.mp3",
        lock: "assets/audio/sfx_lock.wav",
        success: "assets/audio/sfx_success.wav",
        error: "assets/audio/sfx_error.wav",
        warn: "assets/audio/sfx_warn.wav",
        click: "assets/audio/sfx_click.wav",
        slew: "assets/audio/sfx_slew.wav",
        complete: "assets/audio/sfx_complete.wav"
      });
      this.audioLoaded = res.loaded.length > 0;
      if (this.audioUnlocked && this.audioLoaded && !this.save.muted) {
        this.audio.playBgm("bgm", { loop: true, fadeMs: 900 });
      }
    }
    unlockAudioOnGesture() {
      if (this.audioUnlocked) return;
      this.audioUnlocked = true;
      this.audio.unlock();
      if (this.audioLoaded && !this.save.muted) {
        this.audio.playBgm("bgm", { loop: true, fadeMs: 900 });
      }
    }
    playSfx(key, vol = 0.65) {
      if (!this.audioUnlocked || this.save.muted) return;
      this.audio.playSfx(key, { volume: vol });
    }
    toggleMute() {
      this.unlockAudioOnGesture();
      const next = this.audio.toggleMute();
      this.save.muted = next;
      this.hud.setMutedLabel(next);
      if (!next && this.audioLoaded) {
        this.audio.playBgm("bgm", { loop: true, fadeMs: 400 });
      }
      this.persistSave();
    }
    resetCatalogStatuses() {
      this.statuses.clear();
      this.hasBeenVisible.clear();
      for (const obj of MESSIER_CATALOG) {
        this.statuses.set(obj.id, "unlogged");
      }
    }
    startMarathon(skipTutorial = false) {
      this.unlockAudioOnGesture();
      this.playSfx("click", 0.5);
      this.screen = "playing";
      this.paused = false;
      this.modalPaused = false;
      this.score = 0;
      this.loggedCount = 0;
      this.missedCount = 0;
      this.correctAttempts = 0;
      this.totalAttempts = 0;
      this.streak = 0;
      this.remainingSeconds = BASE_NIGHT_SECONDS;
      this.totalNightBudget = BASE_NIGHT_SECONDS;
      this.nightProgress = 0;
      this.lstHours = DUSK_LST_HOURS;
      this.reticleNx = 0;
      this.reticleNy = 0;
      this.slewTargetNx = null;
      this.slewTargetNy = null;
      this.slewTargetId = null;
      this.lockedId = null;
      this.focusValue = 50;
      this.hud.setFocusValue(50);
      this.resetCatalogStatuses();
      for (const obj of MESSIER_CATALOG) {
        const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
        if (sky.alt >= 2) this.hasBeenVisible.add(obj.id);
      }
      this.hud.setTitleVisible(false);
      if (!skipTutorial) {
        this.tutorialStep = 0;
        this.hud.updateTutorialStep(0);
      } else {
        this.tutorialStep = -1;
        this.hud.updateTutorialStep(-1);
        this.hud.showToast("Clear skies! Hunt western targets before they set.", "neutral");
      }
      this.syncHudImmediate();
    }
    handleTutorialAction() {
      this.unlockAudioOnGesture();
      if (this.tutorialStep === 0) {
        this.slewToMessier(this.tutorialTargetId);
      } else if (this.tutorialStep === 1) {
        this.autoFocus();
      }
    }
    finishTutorial() {
      this.tutorialStep = -1;
      this.hud.updateTutorialStep(-1);
      this.save.tutorialCompleted = true;
      this.persistSave();
      this.hud.showToast("Tutorial complete! Watch western targets and log all 110 gems.", "good");
    }
    maybeTriggerConcept(id) {
      if (this.tutorialStep >= 0) return;
      if (this.save.seenConcepts.includes(id)) return;
      this.save.seenConcepts.push(id);
      this.persistSave();
      this.hud.showConceptModal(id);
    }
    showNextGuideConcept() {
      this.unlockAudioOnGesture();
      this.playSfx("click", 0.45);
      const order = ["coordinates", "horizon", "classification", "goto", "focus"];
      const unseen = order.find((c) => !this.save.seenConcepts.includes(c));
      const pick = unseen ?? order[Math.floor(this.elapsedTime) % order.length];
      this.hud.showConceptModal(pick);
    }
    slewToMessier(id) {
      const obj = MESSIER_BY_ID.get(id);
      if (!obj) return;
      const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
      if (sky.alt < 0.2) {
        this.hud.showToast(`${obj.code} is currently below the horizon!`, "warn");
        return;
      }
      const p = projectAltAzToDome(sky.alt, sky.az);
      this.slewTargetNx = p.nx;
      this.slewTargetNy = p.ny;
      this.slewTargetId = obj.id;
      this.playSfx("slew", 0.45);
    }
    handleGoToQuery(query) {
      this.unlockAudioOnGesture();
      const cleaned = query.toUpperCase().replace(/^M\s*/, "").trim();
      const num = Number.parseInt(cleaned, 10);
      if (Number.isFinite(num) && num >= 1 && num <= 110) {
        this.slewToMessier(num);
        this.maybeTriggerConcept("goto");
        return;
      }
      const lower = query.toLowerCase();
      const found = MESSIER_CATALOG.find(
        (m) => m.name.toLowerCase().includes(lower) || m.constellation.toLowerCase().includes(lower)
      );
      if (found) {
        this.slewToMessier(found.id);
        this.maybeTriggerConcept("goto");
      } else {
        this.playSfx("error", 0.45);
        this.hud.showToast(`Target "${query}" not found. Try M1\u2013M110 (e.g. M31, M42, M57).`, "bad");
      }
    }
    slewToNextSettingTarget() {
      this.unlockAudioOnGesture();
      let bestSetting = null;
      let bestOrder = null;
      for (const obj of MESSIER_CATALOG) {
        if (this.statuses.get(obj.id) !== "unlogged") continue;
        const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
        if (sky.alt < 1) continue;
        if (sky.hourAngle > 0 && (!bestSetting || sky.alt < bestSetting.alt)) {
          bestSetting = { obj, alt: sky.alt };
        }
        if (!bestOrder || obj.marathonOrder < bestOrder.order) {
          bestOrder = { obj, order: obj.marathonOrder };
        }
      }
      const pick = bestSetting?.obj ?? bestOrder?.obj ?? null;
      if (pick) {
        this.slewToMessier(pick.id);
        this.hud.showToast(`GoTo slewing to ${pick.code} (${pick.constellation})`, "neutral");
      } else {
        this.hud.showToast("All currently visible Messier targets are logged!", "good");
      }
    }
    setFocus(val) {
      this.focusValue = Math.max(0, Math.min(100, val));
      this.hud.setFocusValue(this.focusValue);
      if (this.tutorialStep === 1 && Math.abs(this.focusValue - 50) <= 10) {
        this.tutorialStep = 2;
        this.hud.updateTutorialStep(2);
        this.playSfx("lock", 0.5);
      }
    }
    autoFocus() {
      this.unlockAudioOnGesture();
      this.playSfx("click", 0.45);
      this.setFocus(50);
    }
    toggleSlewMode() {
      this.unlockAudioOnGesture();
      this.playSfx("click", 0.4);
      this.slewMode = this.slewMode === "fast" ? "fine" : "fast";
      this.hud.setSlewModeLabel(this.slewMode);
    }
    classifyLocked(chosenType) {
      this.unlockAudioOnGesture();
      if (this.screen !== "playing" || this.lockedId === null) return;
      const obj = MESSIER_BY_ID.get(this.lockedId);
      if (!obj) return;
      if (this.statuses.get(obj.id) !== "unlogged") return;
      this.totalAttempts++;
      if (obj.type === chosenType) {
        this.statuses.set(obj.id, "logged");
        this.loggedCount++;
        this.correctAttempts++;
        this.streak++;
        const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
        const lowBonus = sky.hourAngle > 0 && sky.alt < 16 ? 50 : 0;
        const streakBonus = Math.min(100, (this.streak - 1) * 15);
        const pts = 100 + lowBonus + streakBonus;
        this.score += pts;
        this.remainingSeconds = Math.min(this.totalNightBudget + 120, this.remainingSeconds + TIME_BONUS_SECONDS);
        this.totalNightBudget += TIME_BONUS_SECONDS;
        this.playSfx("success", 0.65);
        navigator.vibrate?.(18);
        this.hud.showToast(
          `Logged ${obj.code} ${obj.name}! +${pts} pts \xB7 +${TIME_BONUS_SECONDS}s time`,
          "good"
        );
        if ((this.tutorialStep === 1 || this.tutorialStep === 2) && obj.id === this.tutorialTargetId) {
          this.tutorialStep = 3;
          this.hud.updateTutorialStep(3);
        } else if (this.loggedCount === 2) {
          this.maybeTriggerConcept("coordinates");
        } else if (this.loggedCount === 5) {
          this.maybeTriggerConcept("classification");
        }
        this.persistSave();
        if (this.loggedCount >= 110) {
          this.finishMarathon();
        }
      } else {
        this.streak = 0;
        this.score = Math.max(0, this.score - 25);
        this.playSfx("error", 0.6);
        navigator.vibrate?.([20, 40, 20]);
        const chosenLabel = TYPE_METADATA[chosenType].label;
        this.hud.showToast(
          `Not a ${chosenLabel} (-25 pts). Clue: ${obj.eyepieceHint}`,
          "bad"
        );
      }
      this.syncHudImmediate();
    }
    finishMarathon() {
      if (this.screen === "gameover") return;
      this.screen = "gameover";
      this.playSfx("complete", 0.7);
      this.persistSave();
      this.hud.showCertificate(
        this.loggedCount,
        this.missedCount,
        this.score,
        this.correctAttempts,
        this.totalAttempts
      );
    }
    setupInputs() {
      window.addEventListener("keydown", (e) => {
        if (document.activeElement?.tagName === "INPUT") return;
        const key = e.key.toLowerCase();
        this.keysDown.add(key);
        if (this.screen !== "playing" || this.modalPaused) return;
        this.unlockAudioOnGesture();
        if (key === "1") this.classifyLocked("galaxy");
        else if (key === "2") this.classifyLocked("nebula");
        else if (key === "3") this.classifyLocked("open_cluster");
        else if (key === "4") this.classifyLocked("globular_cluster");
        else if (key === "5") this.classifyLocked("remnant");
        else if (key === "f") this.autoFocus();
        else if (key === " ") {
          e.preventDefault();
          this.slewToNextSettingTarget();
        } else if (key === "g") {
          e.preventDefault();
          const inp = document.getElementById("goto-input");
          inp?.focus();
        } else if (key === "l") {
          e.preventDefault();
          document.getElementById("btn-logbook")?.click();
        }
      });
      window.addEventListener("keyup", (e) => {
        this.keysDown.delete(e.key.toLowerCase());
      });
      this.skyCanvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        this.unlockAudioOnGesture();
        const norm = this.skyRenderer.screenToNorm(e.clientX, e.clientY);
        if (!norm.inside) return;
        this.isDragging = true;
        this.dragMoved = false;
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
        this.skyCanvas.setPointerCapture(e.pointerId);
      });
      this.skyCanvas.addEventListener("pointermove", (e) => {
        const norm = this.skyRenderer.screenToNorm(e.clientX, e.clientY);
        if (this.isDragging && this.screen === "playing") {
          if (this.pointerDownPos && Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 7) {
            this.dragMoved = true;
          }
          if (this.dragMoved) {
            const clamped = this.clampToDome(norm.nx, norm.ny);
            this.reticleNx = clamped.nx;
            this.reticleNy = clamped.ny;
            this.slewTargetNx = null;
            this.slewTargetNy = null;
            this.slewTargetId = null;
          }
          return;
        }
        if (norm.inside) {
          const near = this.skyRenderer.findNearestVisible(norm.nx, norm.ny, this.lstHours, 0.065);
          this.hoveredId = near?.id ?? null;
        } else {
          this.hoveredId = null;
        }
      });
      const endPointer = (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        if (this.skyCanvas.hasPointerCapture(e.pointerId)) {
          this.skyCanvas.releasePointerCapture(e.pointerId);
        }
        if (!this.dragMoved && this.screen === "playing") {
          const norm = this.skyRenderer.screenToNorm(e.clientX, e.clientY);
          if (norm.inside) {
            const near = this.skyRenderer.findNearestVisible(norm.nx, norm.ny, this.lstHours, 0.08);
            if (near) {
              this.slewToMessier(near.id);
            } else {
              const clamped = this.clampToDome(norm.nx, norm.ny);
              this.slewTargetNx = clamped.nx;
              this.slewTargetNy = clamped.ny;
              this.slewTargetId = null;
              this.playSfx("slew", 0.35);
            }
          }
        }
      };
      this.skyCanvas.addEventListener("pointerup", endPointer);
      this.skyCanvas.addEventListener("pointercancel", endPointer);
    }
    clampToDome(nx, ny) {
      const r = Math.hypot(nx, ny);
      if (r > 0.985) {
        return { nx: nx / r * 0.985, ny: ny / r * 0.985 };
      }
      return { nx, ny };
    }
    handleResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isPortraitPhone = w <= 680 && h > w;
      let dockRight = 0;
      let dockBottom = 0;
      let topSafe = 64;
      if (isPortraitPhone) {
        dockBottom = Math.round(h * 0.44);
        topSafe = 60;
      } else if (w <= 860) {
        dockRight = 294;
        topSafe = 62;
      } else {
        dockRight = 336;
        topSafe = 66;
      }
      this.skyRenderer.resize(w, h, dockRight, dockBottom, topSafe);
      const eyeFrame = this.eyepieceCanvas.parentElement;
      const eyeSize = eyeFrame ? Math.min(eyeFrame.clientWidth, eyeFrame.clientHeight) : 132;
      this.eyepieceRenderer.resize(Math.max(88, eyeSize));
    }
    pollGamepad(dt) {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      for (const pad of pads) {
        if (!pad) continue;
        const ax = Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] : 0;
        const ay = Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] : 0;
        if (ax !== 0 || ay !== 0) {
          const speed = this.slewMode === "fine" ? 0.24 : 0.65;
          const c = this.clampToDome(this.reticleNx + ax * speed * dt, this.reticleNy + ay * speed * dt);
          this.reticleNx = c.nx;
          this.reticleNy = c.ny;
          this.slewTargetNx = null;
          this.slewTargetNy = null;
          this.slewTargetId = null;
        }
        break;
      }
    }
    step(dt) {
      this.elapsedTime += dt;
      if (this.screen === "title") {
        this.lstHours = DUSK_LST_HOURS + this.elapsedTime * 0.04 % LST_SPAN_HOURS;
        return;
      }
      if (this.screen !== "playing" || this.paused || this.modalPaused) {
        return;
      }
      if (this.tutorialStep < 0) {
        this.remainingSeconds = Math.max(0, this.remainingSeconds - dt);
        const elapsedNight = this.totalNightBudget - this.remainingSeconds;
        this.nightProgress = Math.max(0, Math.min(1, elapsedNight / this.totalNightBudget));
        this.lstHours = DUSK_LST_HOURS + this.nightProgress * LST_SPAN_HOURS;
        if (this.remainingSeconds <= 0) {
          this.finishMarathon();
          return;
        }
      }
      let vx = 0;
      let vy = 0;
      if (this.keysDown.has("arrowleft") || this.keysDown.has("a")) vx -= 1;
      if (this.keysDown.has("arrowright") || this.keysDown.has("d")) vx += 1;
      if (this.keysDown.has("arrowup") || this.keysDown.has("w")) vy -= 1;
      if (this.keysDown.has("arrowdown") || this.keysDown.has("s")) vy += 1;
      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        const fine = this.slewMode === "fine" || this.keysDown.has("shift");
        const speed = fine ? 0.22 : 0.62;
        const c = this.clampToDome(
          this.reticleNx + vx / len * speed * dt,
          this.reticleNy + vy / len * speed * dt
        );
        this.reticleNx = c.nx;
        this.reticleNy = c.ny;
        this.slewTargetNx = null;
        this.slewTargetNy = null;
        this.slewTargetId = null;
      } else {
        this.pollGamepad(dt);
      }
      if (this.slewTargetId !== null) {
        const obj = MESSIER_BY_ID.get(this.slewTargetId);
        if (obj) {
          const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
          if (sky.alt >= 0.2) {
            const p = projectAltAzToDome(sky.alt, sky.az);
            this.slewTargetNx = p.nx;
            this.slewTargetNy = p.ny;
          }
        }
      }
      if (this.slewTargetNx !== null && this.slewTargetNy !== null) {
        const dx = this.slewTargetNx - this.reticleNx;
        const dy = this.slewTargetNy - this.reticleNy;
        const dist = Math.hypot(dx, dy);
        const stepDist = 1.35 * dt;
        if (dist <= stepDist) {
          this.reticleNx = this.slewTargetNx;
          this.reticleNy = this.slewTargetNy;
          this.slewTargetNx = null;
          this.slewTargetNy = null;
          this.slewTargetId = null;
        } else {
          this.reticleNx += dx / dist * stepDist;
          this.reticleNy += dy / dist * stepDist;
        }
      }
      const prevLocked = this.lockedId;
      const nearest = this.skyRenderer.findNearestVisible(this.reticleNx, this.reticleNy, this.lstHours, 0.055);
      this.lockedId = nearest?.id ?? null;
      if (this.lockedId !== null && this.lockedId !== prevLocked) {
        this.playSfx("lock", 0.55);
        if (this.tutorialStep === 0 && this.lockedId === this.tutorialTargetId) {
          this.focusValue = 22;
          this.hud.setFocusValue(22);
          this.tutorialStep = 1;
          this.hud.updateTutorialStep(1);
        } else if (this.tutorialStep < 0 && this.statuses.get(this.lockedId) === "unlogged") {
          const drift = this.lockedId * 17 % 19 - 9;
          this.focusValue = 50 + drift;
          this.hud.setFocusValue(this.focusValue);
        }
      }
      let urgentObj = null;
      let urgentAlt = 999;
      let urgentCount = 0;
      for (const obj of MESSIER_CATALOG) {
        const status = this.statuses.get(obj.id);
        if (status !== "unlogged") continue;
        const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
        if (sky.alt >= 2) {
          this.hasBeenVisible.add(obj.id);
        }
        if (sky.alt >= 0.2 && sky.alt < 15.5 && sky.hourAngle > 0) {
          urgentCount++;
          if (sky.alt < urgentAlt) {
            urgentAlt = sky.alt;
            urgentObj = obj;
          }
        } else if (sky.alt < 0 && this.hasBeenVisible.has(obj.id) && sky.hourAngle > 0 && this.tutorialStep < 0) {
          this.statuses.set(obj.id, "missed");
          this.missedCount++;
          this.score = Math.max(0, this.score - 50);
          this.playSfx("warn", 0.5);
          this.hud.showToast(`${obj.code} set below the western horizon! (-50 pts)`, "warn");
          if (this.lockedId === obj.id) this.lockedId = null;
        }
      }
      if (urgentObj && this.tutorialStep < 0) {
        if (this.elapsedTime - this.lastWarnAlertTime > 28) {
          this.lastWarnAlertTime = this.elapsedTime;
          this.playSfx("warn", 0.35);
        }
        if (this.loggedCount >= 3) {
          this.maybeTriggerConcept("horizon");
        }
      }
      this.hud.updateHorizonAlert(urgentObj, urgentAlt, urgentCount);
    }
    renderScene() {
      this.skyRenderer.render({
        lstHours: this.lstHours,
        nightProgress: this.nightProgress,
        timeSec: this.elapsedTime,
        reticleNx: this.reticleNx,
        reticleNy: this.reticleNy,
        slewTargetNx: this.slewTargetNx,
        slewTargetNy: this.slewTargetNy,
        lockedId: this.lockedId,
        hoveredId: this.hoveredId,
        tutorialTargetId: this.tutorialStep >= 0 ? this.tutorialTargetId : null,
        statuses: this.statuses,
        showConstellations: true,
        showGrid: true
      });
      const lockedObj = this.lockedId !== null ? MESSIER_BY_ID.get(this.lockedId) ?? null : null;
      const focusError = Math.abs(this.focusValue - 50) / 50;
      const skySeed = Math.floor((this.reticleNx + 2) * 18) * 100 + Math.floor((this.reticleNy + 2) * 18);
      this.eyepieceRenderer.render(lockedObj, focusError, skySeed, this.elapsedTime);
    }
    syncHudImmediate() {
      this.hud.updateTopBar(
        this.nightProgress,
        this.loggedCount,
        this.score,
        this.remainingSeconds
      );
      const { alt, az } = domeToAltAz(this.reticleNx, this.reticleNy);
      const eq = altAzToRaDec(alt, az, this.lstHours);
      const lockedObj = this.lockedId !== null ? MESSIER_BY_ID.get(this.lockedId) ?? null : null;
      const st = lockedObj ? this.statuses.get(lockedObj.id) ?? "unlogged" : null;
      const focusError = Math.abs(this.focusValue - 50) / 50;
      this.hud.updateEyepiecePanel(lockedObj, st, eq.ra, eq.dec, alt, az, focusError);
    }
    frame(now) {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastRafMs) / 1e3));
      this.lastRafMs = now;
      this.step(dt);
      this.renderScene();
      if (now - this.lastHudSyncMs >= 100) {
        this.lastHudSyncMs = now;
        this.syncHudImmediate();
      }
      requestAnimationFrame((t) => this.frame(t));
    }
    getSnapshot() {
      const { alt, az } = domeToAltAz(this.reticleNx, this.reticleNy);
      const eq = altAzToRaDec(alt, az, this.lstHours);
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, 110 - this.missedCount),
        loggedCount: this.loggedCount,
        missedCount: this.missedCount,
        totalObjects: MESSIER_CATALOG.length,
        remainingSeconds: Math.round(this.remainingSeconds),
        nightProgress: Number(this.nightProgress.toFixed(4)),
        lstHours: Number(this.lstHours.toFixed(3)),
        lockedId: this.lockedId,
        tutorialStep: this.tutorialStep,
        focusValue: this.focusValue,
        slewMode: this.slewMode,
        paused: this.paused || this.modalPaused,
        player: {
          x: Number(this.reticleNx.toFixed(3)),
          y: Number(this.reticleNy.toFixed(3)),
          az: Math.round(az),
          alt: Math.round(alt),
          ra: Number(eq.ra.toFixed(2)),
          dec: Number(eq.dec.toFixed(2))
        }
      };
    }
    setupWindowHandle() {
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
          self.renderScene();
          self.syncHudImmediate();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        slewToMessier(id) {
          self.slewToMessier(id);
        },
        classifyLocked(type) {
          self.classifyLocked(type);
        },
        startMarathon(skipTutorial) {
          self.startMarathon(Boolean(skipTutorial));
        }
      };
    }
  };
  new DeepSkyMarathonGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9kYXRhL21lc3NpZXJDYXRhbG9nLnRzIiwgIi4uL3NyYy9yZW5kZXIvZXllcGllY2VSZW5kZXJlci50cyIsICIuLi9zcmMvZGF0YS9jb25zdGVsbGF0aW9ucy50cyIsICIuLi9zcmMvc3lzdGVtcy9hc3Ryb25vbXkudHMiLCAiLi4vc3JjL3JlbmRlci9za3lBdGxhc1JlbmRlcmVyLnRzIiwgIi4uL3NyYy91aS9odWRDb250cm9sbGVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgQ29uY2VwdEluZm8sIE1lc3NpZXJPYmplY3QsIE1lc3NpZXJUeXBlLCBTa2V0Y2hTdHlsZSwgVHlwZU1ldGFkYXRhIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVFlQRV9NRVRBREFUQTogUmVjb3JkPE1lc3NpZXJUeXBlLCBUeXBlTWV0YWRhdGE+ID0ge1xuICBnYWxheHk6IHtcbiAgICBpZDogJ2dhbGF4eScsXG4gICAgbGFiZWw6ICdHYWxheHknLFxuICAgIHNob3J0TGFiZWw6ICdHYWxheHknLFxuICAgIGtleUhpbnQ6ICcxJyxcbiAgICBzdW1tYXJ5OiAnQSB2YXN0IGlzbGFuZCBvZiBiaWxsaW9ucyBvZiBzdGFycywgZ2FzLCBhbmQgZHVzdCBmYXIgYmV5b25kIG91ciBNaWxreSBXYXkuJyxcbiAgICB2aXN1YWxDbHVlOiAnTG9vayBmb3IgYSBicmlnaHQgb3ZhbCBvciBnbG93aW5nIGNvcmUgd2l0aCBzd2lybGluZyBzcGlyYWwgYXJtcyBvciBhIHNtb290aCBlbGxpcHRpY2FsIGhhbG8uJyxcbiAgICBjb2xvcjogJyM4ZmQzZmYnLFxuICB9LFxuICBuZWJ1bGE6IHtcbiAgICBpZDogJ25lYnVsYScsXG4gICAgbGFiZWw6ICdEaWZmdXNlIE5lYnVsYScsXG4gICAgc2hvcnRMYWJlbDogJ05lYnVsYScsXG4gICAga2V5SGludDogJzInLFxuICAgIHN1bW1hcnk6ICdBIGdpYW50IGdsb3dpbmcgY2xvdWQgb2YgaW50ZXJzdGVsbGFyIGdhcyBhbmQgZHVzdFx1MjAxNG9mdGVuIGEgc3RlbGxhciBudXJzZXJ5IHdoZXJlIG5ldyBzdGFycyBmb3JtLicsXG4gICAgdmlzdWFsQ2x1ZTogJ0xvb2sgZm9yIHNvZnQsIG1pc3R5IHdpc3BzIGFuZCBpcnJlZ3VsYXIgY2xvdWRzIHdyYXBwaW5nIGFyb3VuZCB5b3VuZyBzdGFycy4nLFxuICAgIGNvbG9yOiAnI2ZmOWVjNCcsXG4gIH0sXG4gIG9wZW5fY2x1c3Rlcjoge1xuICAgIGlkOiAnb3Blbl9jbHVzdGVyJyxcbiAgICBsYWJlbDogJ09wZW4gQ2x1c3RlcicsXG4gICAgc2hvcnRMYWJlbDogJ09wZW4gQ2x1c3RlcicsXG4gICAga2V5SGludDogJzMnLFxuICAgIHN1bW1hcnk6ICdBIGxvb3NlIGZhbWlseSBvZiBkb3plbnMgdG8gaHVuZHJlZHMgb2YgeW91bmcgc2libGluZyBzdGFycyBib3JuIGZyb20gdGhlIHNhbWUgZ2FzIGNsb3VkLicsXG4gICAgdmlzdWFsQ2x1ZTogJ0xvb2sgZm9yIHNjYXR0ZXJlZCwgY3Jpc3AgcGlucG9pbnQgc3RhcnMgd2l0aCBjbGVhciBkYXJrIHNreSB2aXNpYmxlIGJldHdlZW4gdGhlbS4nLFxuICAgIGNvbG9yOiAnI2ZmZTM4ZicsXG4gIH0sXG4gIGdsb2J1bGFyX2NsdXN0ZXI6IHtcbiAgICBpZDogJ2dsb2J1bGFyX2NsdXN0ZXInLFxuICAgIGxhYmVsOiAnR2xvYnVsYXIgQ2x1c3RlcicsXG4gICAgc2hvcnRMYWJlbDogJ0dsb2J1bGFyJyxcbiAgICBrZXlIaW50OiAnNCcsXG4gICAgc3VtbWFyeTogJ0FuIGFuY2llbnQsIHRpZ2h0bHkgcGFja2VkIHNwaGVyZSBvZiBodW5kcmVkcyBvZiB0aG91c2FuZHMgb2Ygc3RhcnMgb3JiaXRpbmcgb3VyIGdhbGF4eS4nLFxuICAgIHZpc3VhbENsdWU6ICdMb29rIGZvciBhIGRlbnNlLCByb3VuZCBnbGl0dGVyaW5nIGJhbGwgb2Ygc3RhcnMgdGhhdCBnZXRzIG11Y2ggYnJpZ2h0ZXIgdG93YXJkIHRoZSBjZW50ZXIuJyxcbiAgICBjb2xvcjogJyNhOGYwYzYnLFxuICB9LFxuICByZW1uYW50OiB7XG4gICAgaWQ6ICdyZW1uYW50JyxcbiAgICBsYWJlbDogJ1BsYW5ldGFyeSBOZWJ1bGEgLyBSZW1uYW50JyxcbiAgICBzaG9ydExhYmVsOiAnUmVtbmFudCcsXG4gICAga2V5SGludDogJzUnLFxuICAgIHN1bW1hcnk6ICdBIGdsb3dpbmcgc2hlbGwgb3IgdGFuZ2xlZCB3ZWIgb2YgZ2FzIGxlZnQgYmVoaW5kIGJ5IGEgZHlpbmcgb3IgZXhwbG9kZWQgc3Rhci4nLFxuICAgIHZpc3VhbENsdWU6ICdMb29rIGZvciBhIHNoYXJwIHNtb2tlLXJpbmcsIGhvdXJnbGFzcyBsb2Jlcywgb3dsLWxpa2UgZGlzaywgb3IgZmlsYW1lbnRhcnkgc3VwZXJub3ZhIGNsb3VkLicsXG4gICAgY29sb3I6ICcjYzlhNmZmJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBUWVBFX0xJU1Q6IFR5cGVNZXRhZGF0YVtdID0gW1xuICBUWVBFX01FVEFEQVRBLmdhbGF4eSxcbiAgVFlQRV9NRVRBREFUQS5uZWJ1bGEsXG4gIFRZUEVfTUVUQURBVEEub3Blbl9jbHVzdGVyLFxuICBUWVBFX01FVEFEQVRBLmdsb2J1bGFyX2NsdXN0ZXIsXG4gIFRZUEVfTUVUQURBVEEucmVtbmFudCxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdEluZm8+ID0ge1xuICBjb29yZGluYXRlczoge1xuICAgIGlkOiAnY29vcmRpbmF0ZXMnLFxuICAgIHRpdGxlOiAnU2t5IENvb3JkaW5hdGVzOiBSQSAmIERlYycsXG4gICAgYmFkZ2U6ICdBU1RST05PTVkgQkFTSUNTJyxcbiAgICBib2R5OiAnSnVzdCBsaWtlIGxvbmdpdHVkZSBhbmQgbGF0aXR1ZGUgbWFwIEVhcnRoLCBhc3Ryb25vbWVycyBtYXAgdGhlIG5pZ2h0IHNreSB1c2luZyBSaWdodCBBc2NlbnNpb24gKFJBLCBtZWFzdXJlZCBpbiBob3VycyAwMGhcdTIwMTMyNGggZWFzdFx1MjAxM3dlc3QpIGFuZCBEZWNsaW5hdGlvbiAoRGVjLCBtZWFzdXJlZCBpbiBkZWdyZWVzIG5vcnRoIG9yIHNvdXRoIG9mIHRoZSBjZWxlc3RpYWwgZXF1YXRvcikuJyxcbiAgICByZWFsV29ybGRUaXA6ICdPbiBhIHJlYWwgdGVsZXNjb3BlIG1vdW50LCBkaWFsaW5nIGluIGFuIG9iamVjdFx1MjAxOXMgUkEgYW5kIERlYyBwb2ludHMgeW91ciBleWVwaWVjZSBzdHJhaWdodCB0byBpdCEnLFxuICB9LFxuICBob3Jpem9uOiB7XG4gICAgaWQ6ICdob3Jpem9uJyxcbiAgICB0aXRsZTogJ0VhcnRoXHUyMDE5cyBSb3RhdGlvbiAmIEhvcml6b24gV2FybmluZycsXG4gICAgYmFkZ2U6ICdNQVJBVEhPTiBTVFJBVEVHWScsXG4gICAgYm9keTogJ0JlY2F1c2UgRWFydGggc3BpbnMgZnJvbSB3ZXN0IHRvIGVhc3QsIHN0YXJzIGFuZCBkZWVwLXNreSBvYmplY3RzIGFwcGVhciB0byByaXNlIGluIHRoZSBFYXN0IGFuZCBzaW5rIHRvd2FyZCB0aGUgV2VzdGVybiBob3Jpem9uLiBXaGVuIGEgd2VzdGVybiB0YXJnZXQgZHJvcHMgYmVsb3cgMTVcdTAwQjAgYWx0aXR1ZGUsIGl0IHB1bHNlcyBhbWJlclx1MjAxNGxvZyBpdCBiZWZvcmUgaXQgc2V0cyEnLFxuICAgIHJlYWxXb3JsZFRpcDogJ0luIGEgcmVhbCBNYXJjaCBNZXNzaWVyIE1hcmF0aG9uLCBvYnNlcnZlcnMgc3RhcnQgcmlnaHQgYWZ0ZXIgc3Vuc2V0IGNoYXNpbmcgbG93IHdlc3Rlcm4gdGFyZ2V0cyBsaWtlIE03NywgTTc0LCBhbmQgTTMxIGJlZm9yZSB0aGV5IGRpc2FwcGVhci4nLFxuICB9LFxuICBnb3RvOiB7XG4gICAgaWQ6ICdnb3RvJyxcbiAgICB0aXRsZTogJ0dvVG8gQ29tcHV0ZXJpemVkIFRlbGVzY29wZScsXG4gICAgYmFkZ2U6ICdPQlNFUlZBVE9SWSBUT09MJyxcbiAgICBib2R5OiAnTW9kZXJuIGJhY2t5YXJkIHRlbGVzY29wZXMgaW5jbHVkZSBhIEdvVG8gaGFuZCBjb250cm9sbGVyLiBUeXBlIGFueSBNZXNzaWVyIGNhdGFsb2cgbnVtYmVyIChsaWtlIE0zMSBvciBNNTcpIG9yIHByZXNzIFwiTmV4dCBTZXR0aW5nXCIgYW5kIHRoZSBtb3VudFx1MjAxOXMgbW90b3JzIGF1dG9tYXRpY2FsbHkgc2xldyBhY3Jvc3MgdGhlIHNreSB0byBjZW50ZXIgeW91ciB0YXJnZXQuJyxcbiAgICByZWFsV29ybGRUaXA6ICdBc3Ryb25vbWVycyBzdGlsbCB2ZXJpZnkgdGFyZ2V0cyBpbiB0aGUgZXllcGllY2VcdTIwMTRHb1RvIGdldHMgeW91IGNsb3NlLCBhbmQgeW91ciBleWVzIG1ha2UgdGhlIGZpbmFsIGRpc2NvdmVyeSEnLFxuICB9LFxuICBjbGFzc2lmaWNhdGlvbjoge1xuICAgIGlkOiAnY2xhc3NpZmljYXRpb24nLFxuICAgIHRpdGxlOiAnUmVhZGluZyB0aGUgRXllcGllY2UgU2tldGNoJyxcbiAgICBiYWRnZTogJ0FTVFJPUEhZU0lDUycsXG4gICAgYm9keTogJ1Rocm91Z2ggYSByZWFsIHRlbGVzY29wZSwgZGVlcC1za3kgb2JqZWN0cyBsb29rIGxpa2UgZGVsaWNhdGUgc2lsdmVyLWdyYXkgc2tldGNoZXMgb24gYmxhY2sgdmVsdmV0IGJlY2F1c2Ugb3VyIGV5ZXNcdTIwMTkgbmlnaHQtdmlzaW9uIHJvZHMgZG9uXHUyMDE5dCBzZWUgZmFpbnQgY29sb3JzLiBTdHVkeSB0aGUgc2hhcGU6IHNwaXJhbCBhcm1zID0gR2FsYXh5LCBtaXN0eSBjbG91ZCA9IE5lYnVsYSwgdGlnaHQgc3RhcmJhbGwgPSBHbG9idWxhciBDbHVzdGVyLCBsb29zZSBzcGFya2xlcyA9IE9wZW4gQ2x1c3Rlciwgc21va2UtcmluZyBvciB3ZWIgPSBSZW1uYW50LicsXG4gICAgcmVhbFdvcmxkVGlwOiAnTWFueSBhbWF0ZXVyIGFzdHJvbm9tZXJzIGtlZXAgYSBza2V0Y2hib29rIGF0IHRoZSBleWVwaWVjZVx1MjAxNGRyYXdpbmcgaGVscHMgdHJhaW4geW91ciBleWUgdG8gbm90aWNlIGZhaW50IHNwaXJhbCBhcm1zIGFuZCBkdXN0IGxhbmVzLicsXG4gIH0sXG4gIGZvY3VzOiB7XG4gICAgaWQ6ICdmb2N1cycsXG4gICAgdGl0bGU6ICdGaW5lLVR1bmluZyB0aGUgRm9jdXNlcicsXG4gICAgYmFkZ2U6ICdURUxFU0NPUEUgU0tJTEwnLFxuICAgIGJvZHk6ICdJZiBhbiBleWVwaWVjZSB2aWV3IGxvb2tzIHNvZnQgb3IgYmx1cnJ5LCB0dXJuIHRoZSBGb2N1cyBrbm9iIHVudGlsIGJhY2tncm91bmQgc3RhcnMgc2hyaW5rIGludG8gY3Jpc3AgcGlucG9pbnRzLiBTaGFycCBmb2N1cyBtYWtlcyBmYWludCBnYWxheGllcyBhbmQgdGlnaHQgc3RhciBjbHVzdGVycyBtdWNoIGVhc2llciB0byBpZGVudGlmeSEnLFxuICAgIHJlYWxXb3JsZFRpcDogJ0luIHJlYWwgb2JzZXJ2aW5nLCB0ZW1wZXJhdHVyZSBjaGFuZ2VzIGR1cmluZyB0aGUgbmlnaHQgc2xpZ2h0bHkgZXhwYW5kIG9yIHNocmluayB0ZWxlc2NvcGUgdHViZXMsIHNvIGFzdHJvbm9tZXJzIHJlLWNoZWNrIGZvY3VzIGV2ZXJ5IGhvdXIuJyxcbiAgfSxcbn07XG5cbnR5cGUgUmF3RW50cnkgPSBbXG4gIG51bWJlciwgLy8gaWRcbiAgc3RyaW5nLCAvLyBuYW1lXG4gIHN0cmluZywgLy8gY29uc3RlbGxhdGlvblxuICBzdHJpbmcsIC8vIGNvbnN0ZWxsYXRpb25Db2RlXG4gIG51bWJlciwgLy8gcmEgKGhvdXJzKVxuICBudW1iZXIsIC8vIGRlYyAoZGVnKVxuICBudW1iZXIsIC8vIG1hZ1xuICBNZXNzaWVyVHlwZSxcbiAgU2tldGNoU3R5bGUsXG4gIG51bWJlciwgLy8gc2l6ZUFyY21pblxuICBudW1iZXIsIC8vIG1hcmF0aG9uT3JkZXJcbiAgc3RyaW5nIC8vIGZhY3Rcbl07XG5cbmNvbnN0IFJBV19NRVNTSUVSOiBSYXdFbnRyeVtdID0gW1xuICBbMSwgJ0NyYWIgTmVidWxhJywgJ1RhdXJ1cycsICdUYXUnLCA1LjU4LCAyMi4wMSwgOC40LCAncmVtbmFudCcsICdjcmFiX2ZpbGFtZW50cycsIDYsIDE3LCAnVGhlIGdsb3dpbmcgd3JlY2thZ2Ugb2YgYSBtYXNzaXZlIHN0YXIgdGhhdCBleHBsb2RlZCBpbiAxMDU0IEFEXHUyMDE0YnJpZ2h0IGVub3VnaCB0aGF0IGFuY2llbnQgYXN0cm9ub21lcnMgc2F3IGl0IGluIGRheWxpZ2h0ISddLFxuICBbMiwgJ0FxdWFyaXVzIEdsb2J1bGFyJywgJ0FxdWFyaXVzJywgJ0FxcicsIDIxLjU2LCAtMC44MiwgNi41LCAnZ2xvYnVsYXJfY2x1c3RlcicsICdnbG9idWxhcl9kZW5zZScsIDE2LCAxMDgsICdPbmUgb2YgdGhlIHJpY2hlc3QgZ2xvYnVsYXIgY2x1c3RlcnMgaW4gdGhlIHNreSwgcGFja2luZyBhYm91dCAxNTAsMDAwIGFuY2llbnQgc3RhcnMgaW50byBhIGRhenpsaW5nIDE3NS1saWdodC15ZWFyIGJhbGwuJ10sXG4gIFszLCAnQ2FuZXMgVmVuYXRpY2kgR2xvYnVsYXInLCAnQ2FuZXMgVmVuYXRpY2knLCAnQ1ZuJywgMTMuNywgMjguMzgsIDYuMiwgJ2dsb2J1bGFyX2NsdXN0ZXInLCAnZ2xvYnVsYXJfZGVuc2UnLCAxOCwgNjcsICdDb250YWlucyBoYWxmIGEgbWlsbGlvbiBzdGFycyBhbmQgbW9yZSB2YXJpYWJsZSBwdWxzaW5nIHN0YXJzIHRoYW4gYWxtb3N0IGFueSBvdGhlciBnbG9idWxhciBjbHVzdGVyLiddLFxuICBbNCwgJ1NwaWRlciBHbG9idWxhcicsICdTY29ycGl1cycsICdTY28nLCAxNi4zOSwgLTI2LjUzLCA1LjYsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2xvb3NlJywgMjYsIDc1LCAnT25lIG9mIHRoZSBjbG9zZXN0IGdsb2J1bGFyIGNsdXN0ZXJzIHRvIEVhcnRoIGF0IDcsMjAwIGxpZ2h0LXllYXJzLCBzaG93aW5nIGEgbmVhdCBiYXIgb2Ygc3RhcnMgYWNyb3NzIGl0cyBjb3JlLiddLFxuICBbNSwgJ1NlcnBlbnMgR2xvYnVsYXInLCAnU2VycGVucycsICdTZXInLCAxNS4zMSwgMi4wOCwgNS43LCAnZ2xvYnVsYXJfY2x1c3RlcicsICdnbG9idWxhcl9kZW5zZScsIDIzLCA3MiwgJ0F0IG5lYXJseSAxMyBiaWxsaW9uIHllYXJzIG9sZCwgTTUgaXMgYWxtb3N0IGFzIG9sZCBhcyB0aGUgdW5pdmVyc2UgaXRzZWxmIGFuZCBzaGluZXMgbGlrZSBhIGRpYW1vbmQgc25vd2JhbGwuJ10sXG4gIFs2LCAnQnV0dGVyZmx5IENsdXN0ZXInLCAnU2NvcnBpdXMnLCAnU2NvJywgMTcuNjcsIC0zMi4yMiwgNC4yLCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fcmljaCcsIDI1LCA4MSwgJ0l0cyBicmlnaHRlc3QgYmx1ZS13aGl0ZSBzdGFycyBmb3JtIGFuIG91dGxpbmUgc2hhcGVkIGxpa2UgYSBidXR0ZXJmbHkgd2l0aCBvdXRzdHJldGNoZWQgd2luZ3MuJ10sXG4gIFs3LCAnUHRvbGVteSBDbHVzdGVyJywgJ1Njb3JwaXVzJywgJ1NjbycsIDE3LjksIC0zNC44MiwgMy4zLCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fcmljaCcsIDgwLCA4MiwgJ0tub3duIHNpbmNlIGFuY2llbnQgR3JlZWNlISBDbGF1ZGl1cyBQdG9sZW15IGRlc2NyaWJlZCB0aGlzIGdsaXR0ZXJpbmcgc3RhciBjbHVzdGVyIHdheSBiYWNrIGluIDEzMCBBRC4nXSxcbiAgWzgsICdMYWdvb24gTmVidWxhJywgJ1NhZ2l0dGFyaXVzJywgJ1NncicsIDE4LjA2LCAtMjQuMzgsIDYuMCwgJ25lYnVsYScsICdkaWZmdXNlX3dpc3BzJywgOTAsIDg0LCAnQSBnaWFudCBpbnRlcnN0ZWxsYXIgY2xvdWQgc3BsaXQgYnkgYSBkYXJrIGR1c3QgbGFuZSB0aGF0IGxvb2tzIGxpa2UgYSBjb3NtaWMgbGFnb29uIGluIGJhY2t5YXJkIHRlbGVzY29wZXMuJ10sXG4gIFs5LCAnT3BoaXVjaHVzIEdsb2J1bGFyJywgJ09waGl1Y2h1cycsICdPcGgnLCAxNy4zMiwgLTE4LjUyLCA3LjcsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2xvb3NlJywgMTIsIDc4LCAnU2l0cyBuZWFyIHRoZSBkdXN0eSBjZW50ZXIgb2YgdGhlIE1pbGt5IFdheSwgd2hlcmUgZGFyayBjb3NtaWMgY2xvdWRzIHBhcnRpYWxseSBkaW0gaXRzIHN0YXJsaWdodC4nXSxcbiAgWzEwLCAnT3BoaXVjaHVzIENsdXN0ZXInLCAnT3BoaXVjaHVzJywgJ09waCcsIDE2Ljk1LCAtNC4xLCA2LjYsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2RlbnNlJywgMjAsIDc2LCAnQSBicmlnaHQsIHBlYXItc2hhcGVkIGJhbGwgb2YgYW5jaWVudCBzdGFycyBsb2NhdGVkIDE0LDMwMCBsaWdodC15ZWFycyBhd2F5IGluIE9waGl1Y2h1cy4nXSxcbiAgWzExLCAnV2lsZCBEdWNrIENsdXN0ZXInLCAnU2N1dHVtJywgJ1NjdCcsIDE4Ljg1LCAtNi4yNywgNi4zLCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fcmljaCcsIDE0LCA5MiwgJ05hbWVkIGJlY2F1c2UgaXRzIFYtc2hhcGVkIGZhbiBvZiBuZWFybHkgMywwMDAgc3RhcnMgcmVzZW1ibGVzIGEgZmxvY2sgb2Ygd2lsZCBkdWNrcyBmbHlpbmcgYWNyb3NzIHRoZSBza3kuJ10sXG4gIFsxMiwgJ0d1bWJhbGwgR2xvYnVsYXInLCAnT3BoaXVjaHVzJywgJ09waCcsIDE2Ljc5LCAtMS45NSwgNi43LCAnZ2xvYnVsYXJfY2x1c3RlcicsICdnbG9idWxhcl9sb29zZScsIDE2LCA3NywgJ1N1cnByaXNpbmdseSBsb29zZSBmb3IgYSBnbG9idWxhciBjbHVzdGVyXHUyMDE0c2NpZW50aXN0cyB0aGluayB0aGUgTWlsa3kgV2F5XHUyMDE5cyBncmF2aXR5IHN0cmlwcGVkIGF3YXkgbWFueSBvZiBpdHMgc21hbGxlciBzdGFycy4nXSxcbiAgWzEzLCAnR3JlYXQgSGVyY3VsZXMgQ2x1c3RlcicsICdIZXJjdWxlcycsICdIZXInLCAxNi43LCAzNi40NiwgNS44LCAnZ2xvYnVsYXJfY2x1c3RlcicsICdnbG9idWxhcl9kZW5zZScsIDIwLCA3NCwgJ1RoZSBraW5nIG9mIG5vcnRoZXJuIGdsb2J1bGFyIGNsdXN0ZXJzISBJbiAxOTc0LCBhc3Ryb25vbWVycyBiZWFtZWQgdGhlIGZhbW91cyBBcmVjaWJvIHJhZGlvIG1lc3NhZ2UgdG93YXJkIGl0cyAzMDAsMDAwIHN0YXJzLiddLFxuICBbMTQsICdPcGhpdWNodXMgRGVlcCBHbG9idWxhcicsICdPcGhpdWNodXMnLCAnT3BoJywgMTcuNjMsIC0zLjI1LCA3LjYsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2RlbnNlJywgMTEsIDgwLCAnT3ZlciAzMCwwMDAgbGlnaHQteWVhcnMgYXdheSwgaXRzIHN0YXJzIGFyZSBzbyBkaXN0YW50IHRoYXQgb25seSBsYXJnZSB0ZWxlc2NvcGVzIHJlc29sdmUgaXRzIG1pc3R5IGNlbnRlci4nXSxcbiAgWzE1LCAnR3JlYXQgUGVnYXN1cyBDbHVzdGVyJywgJ1BlZ2FzdXMnLCAnUGVnJywgMjEuNSwgMTIuMTcsIDYuMiwgJ2dsb2J1bGFyX2NsdXN0ZXInLCAnZ2xvYnVsYXJfZGVuc2UnLCAxOCwgMTA3LCAnT25lIG9mIHRoZSBkZW5zZXN0IHN0YXIgY2x1c3RlcnMga25vd25cdTIwMTRhbmQgdGhlIGZpcnN0IGdsb2J1bGFyIGNsdXN0ZXIgZXZlciBmb3VuZCB0byBjb250YWluIGEgcGxhbmV0YXJ5IG5lYnVsYSBpbnNpZGUgaXQhJ10sXG4gIFsxNiwgJ0VhZ2xlIE5lYnVsYScsICdTZXJwZW5zJywgJ1NlcicsIDE4LjMxLCAtMTMuNzgsIDYuNCwgJ25lYnVsYScsICdkaWZmdXNlX3dpc3BzJywgMzUsIDg4LCAnSG9tZSB0byB0aGUgaWNvbmljIFwiUGlsbGFycyBvZiBDcmVhdGlvbixcIiB0b3dlcmluZyBjb2x1bW5zIG9mIGdhcyBhbmQgZHVzdCB3aGVyZSBicmFuZC1uZXcgc3RhcnMgYXJlIGhhdGNoaW5nLiddLFxuICBbMTcsICdPbWVnYSAvIFN3YW4gTmVidWxhJywgJ1NhZ2l0dGFyaXVzJywgJ1NncicsIDE4LjM1LCAtMTYuMTgsIDYuMCwgJ25lYnVsYScsICdkaWZmdXNlX3dpc3BzJywgNDYsIDg3LCAnTG9va3MgbGlrZSBhIGdyYWNlZnVsIGdsb3dpbmcgc3dhbiBnbGlkaW5nIGFjcm9zcyBhIGRhcmsgcG9uZCBvZiBzdGFycyBpbiB0aGUgc3VtbWVyIE1pbGt5IFdheS4nXSxcbiAgWzE4LCAnQmxhY2sgU3dhbiBDbHVzdGVyJywgJ1NhZ2l0dGFyaXVzJywgJ1NncicsIDE4LjMzLCAtMTcuMTMsIDcuNSwgJ29wZW5fY2x1c3RlcicsICdvcGVuX3NwYXJzZScsIDksIDg2LCAnQSB5b3VuZyBvcGVuIGNsdXN0ZXIgb25seSBhYm91dCAzMiBtaWxsaW9uIHllYXJzIG9sZFx1MjAxNHRpbnkgY29tcGFyZWQgdG8gb3VyIDQuNi1iaWxsaW9uLXllYXItb2xkIFN1bi4nXSxcbiAgWzE5LCAnT2JsYXRlIEdsb2J1bGFyJywgJ09waGl1Y2h1cycsICdPcGgnLCAxNy4wNCwgLTI2LjI3LCA2LjgsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2RlbnNlJywgMTcsIDc5LCAnVGhlIG1vc3QgZmxhdHRlbmVkLCBvdmFsLXNoYXBlZCBnbG9idWxhciBjbHVzdGVyIGluIHRoZSBNZXNzaWVyIGNhdGFsb2csIHN0cmV0Y2hlZCBieSB0aGUgTWlsa3kgV2F5XHUyMDE5cyBncmF2aXRhdGlvbmFsIHB1bGwuJ10sXG4gIFsyMCwgJ1RyaWZpZCBOZWJ1bGEnLCAnU2FnaXR0YXJpdXMnLCAnU2dyJywgMTguMDQsIC0yMy4wMywgNi4zLCAnbmVidWxhJywgJ3RyaWZpZF9sYW5lcycsIDI4LCA4NSwgJ1RocmVlIGRhcmsgbGFuZXMgb2YgY29zbWljIGR1c3Qgc2xpY2UgdGhpcyBnbG93aW5nIG5lYnVsYSBpbnRvIHRocmVlIHBldGFsc1x1MjAxNFwidHJpZmlkXCIgbWVhbnMgZGl2aWRlZCBpbnRvIHRocmVlIGxvYmVzLiddLFxuICBbMjEsICdXZWJiXHUyMDE5cyBDcm9zcyBDbHVzdGVyJywgJ1NhZ2l0dGFyaXVzJywgJ1NncicsIDE4LjA4LCAtMjIuNSwgNi41LCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fc3BhcnNlJywgMTMsIDgzLCAnQSB0aWdodGx5IGdyb3VwZWQgY2x1c3RlciBvZiBiYWJ5IGJsdWUgc3RhcnMgc2l0dGluZyByaWdodCBuZXh0IGRvb3IgdG8gdGhlIFRyaWZpZCBOZWJ1bGEuJ10sXG4gIFsyMiwgJ1NhZ2l0dGFyaXVzIENsdXN0ZXInLCAnU2FnaXR0YXJpdXMnLCAnU2dyJywgMTguNjEsIC0yMy45LCA1LjEsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2RlbnNlJywgMzIsIDkwLCAnRXZlbiBicmlnaHRlciB0aGFuIE0xMyEgT24gYSBkYXJrIG5pZ2h0LCB0aGlzIHNwYXJrbGluZyBzcGhlcmUgb2YgNzAsMDAwIHN0YXJzIGlzIGZhaW50bHkgdmlzaWJsZSB0byB0aGUgbmFrZWQgZXllLiddLFxuICBbMjMsICdTYWdpdHRhcml1cyBPcGVuIENsdXN0ZXInLCAnU2FnaXR0YXJpdXMnLCAnU2dyJywgMTcuOTUsIC0xOS4wMiwgNi45LCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fcmljaCcsIDI3LCA4OSwgJ0Egc3dlZXBpbmcgZmFuIG9mIGFib3V0IDE1MCBzdGFycyB0aGF0IGZpbGxzIGEgd2lkZS1maWVsZCB0ZWxlc2NvcGUgZXllcGllY2Ugd2l0aCBzcGFya2xpbmcgamV3ZWwgZHVzdC4nXSxcbiAgWzI0LCAnU2FnaXR0YXJpdXMgU3RhciBDbG91ZCcsICdTYWdpdHRhcml1cycsICdTZ3InLCAxOC4yOCwgLTE4LjU1LCA0LjYsICdvcGVuX2NsdXN0ZXInLCAnb3Blbl9yaWNoJywgOTAsIDkxLCAnTm90IGEgc2luZ2xlIGNsdXN0ZXIsIGJ1dCBhIGNsZWFyIHdpbmRvdyB0aHJvdWdoIE1pbGt5IFdheSBkdXN0IGxldHRpbmcgdXMgcGVlayBkZWVwIGludG8gYW4gaW5uZXIgc3BpcmFsIGFybSBvZiBvdXIgZ2FsYXh5ISddLFxuICBbMjUsICdTYWdpdHRhcml1cyBKZXdlbCBDbHVzdGVyJywgJ1NhZ2l0dGFyaXVzJywgJ1NncicsIDE4LjUzLCAtMTkuMjUsIDYuNSwgJ29wZW5fY2x1c3RlcicsICdvcGVuX3JpY2gnLCAzMiwgOTMsICdDb250YWlucyBhIGZhbW91cyBDZXBoZWlkIHZhcmlhYmxlIHN0YXIgKFUgU2FnaXR0YXJpaSkgdGhhdCByaHl0aG1pY2FsbHkgYnJpZ2h0ZW5zIGFuZCBkaW1zIGV2ZXJ5IDYuNyBkYXlzLiddLFxuICBbMjYsICdTY3V0dW0gQ2x1c3RlcicsICdTY3V0dW0nLCAnU2N0JywgMTguNzUsIC05LjQsIDguMCwgJ29wZW5fY2x1c3RlcicsICdvcGVuX3NwYXJzZScsIDE1LCA5NCwgJ0EgbW9kZXN0IHN0YXIgY2x1c3RlciB3aXRoIGEgY3VyaW91c2x5IGRhcmsgcGF0Y2ggbmVhciBpdHMgY2VudGVyIGNhdXNlZCBieSBhIGNsb3VkIG9mIGZvcmVncm91bmQgY29zbWljIGR1c3QuJ10sXG4gIFsyNywgJ0R1bWJiZWxsIE5lYnVsYScsICdWdWxwZWN1bGEnLCAnVnVsJywgMTkuOTksIDIyLjcyLCA3LjUsICdyZW1uYW50JywgJ2R1bWJiZWxsX25lYnVsYScsIDgsIDEwMiwgJ1RoZSB2ZXJ5IGZpcnN0IHBsYW5ldGFyeSBuZWJ1bGEgZXZlciBkaXNjb3ZlcmVkISBJdHMgZ2xvd2luZyBhcHBsZS1jb3JlIHNoYXBlIGlzIGdhcyBwdWZmZWQgb2ZmIGJ5IGEgZHlpbmcgc3VuLWxpa2Ugc3Rhci4nXSxcbiAgWzI4LCAnU2FnaXR0YXJpdXMgVGVhcG90IEdsb2J1bGFyJywgJ1NhZ2l0dGFyaXVzJywgJ1NncicsIDE4LjQxLCAtMjQuODcsIDYuOCwgJ2dsb2J1bGFyX2NsdXN0ZXInLCAnZ2xvYnVsYXJfZGVuc2UnLCAxMSwgOTUsICdIb3VzZXMgdGhlIGZpcnN0IG1pbGxpc2Vjb25kIHB1bHNhciBldmVyIGZvdW5kIGluc2lkZSBhIGdsb2J1bGFyIGNsdXN0ZXIsIHNwaW5uaW5nIG92ZXIgMzAwIHRpbWVzIHBlciBzZWNvbmQhJ10sXG4gIFsyOSwgJ0Nvb2xpbmcgVG93ZXIgQ2x1c3RlcicsICdDeWdudXMnLCAnQ3lnJywgMjAuNCwgMzguNTIsIDcuMSwgJ29wZW5fY2x1c3RlcicsICdvcGVuX3NwYXJzZScsIDcsIDEwMywgJ1NpeCBicmlnaHQgc3RhcnMgZm9ybSBhIG5lYXQgbGl0dGxlIGRpcHBlciBvciBjb29saW5nLXRvd2VyIG91dGxpbmUgbmVzdGxlZCBpbnNpZGUgdGhlIHJpY2ggc3RhcmZpZWxkcyBvZiBDeWdudXMuJ10sXG4gIFszMCwgJ0NhcHJpY29ybnVzIEdsb2J1bGFyJywgJ0NhcHJpY29ybnVzJywgJ0NhcCcsIDIxLjY3LCAtMjMuMTgsIDcuMiwgJ2dsb2J1bGFyX2NsdXN0ZXInLCAnZ2xvYnVsYXJfZGVuc2UnLCAxMiwgMTEwLCAnVGhlIGxlZ2VuZGFyeSBmaW5hbCB0cm9waHkgb2YgYSBNYXJjaCBNZXNzaWVyIE1hcmF0aG9uXHUyMDE0b2JzZXJ2ZXJzIHJhY2UgZGF3blx1MjAxOXMgZmlyc3QgbGlnaHQgdG8gc3BvdCBpdCBsb3cgaW4gdGhlIHNvdXRoZWFzdCEnXSxcbiAgWzMxLCAnQW5kcm9tZWRhIEdhbGF4eScsICdBbmRyb21lZGEnLCAnQW5kJywgMC43MSwgNDEuMjcsIDMuNCwgJ2dhbGF4eScsICdzcGlyYWxfdGlsdGVkJywgMTc4LCA0LCAnT3VyIG5lYXJlc3QgZ2lhbnQgc3BpcmFsIG5laWdoYm9yLCAyLjUgbWlsbGlvbiBsaWdodC15ZWFycyBhd2F5LCBob2xkaW5nIHJvdWdobHkgb25lIHRyaWxsaW9uIHN0YXJzISddLFxuICBbMzIsICdBbmRyb21lZGEgU2F0ZWxsaXRlJywgJ0FuZHJvbWVkYScsICdBbmQnLCAwLjcxLCA0MC44NywgOC4xLCAnZ2FsYXh5JywgJ2VsbGlwdGljYWwnLCA4LCA1LCAnQSBjb21wYWN0IGR3YXJmIGVsbGlwdGljYWwgZ2FsYXh5IG9yYml0aW5nIHJpZ2h0IGJlc2lkZSBBbmRyb21lZGFcdTIwMTRpdCBtYXkgYmUgdGhlIHN0cmlwcGVkIGNvcmUgb2YgYW4gb2xkZXIgc3BpcmFsIGdhbGF4eS4nXSxcbiAgWzMzLCAnVHJpYW5ndWx1bSBHYWxheHknLCAnVHJpYW5ndWx1bScsICdUcmknLCAxLjU2LCAzMC42NiwgNS43LCAnZ2FsYXh5JywgJ3NwaXJhbF9ncmFuZCcsIDczLCAzLCAnVGhlIHRoaXJkLWxhcmdlc3QgbWVtYmVyIG9mIG91ciBMb2NhbCBHcm91cCBvZiBnYWxheGllcywgc2VlbiBuZWFybHkgZmFjZS1vbiB3aXRoIHN3ZWVwaW5nLCBkZWxpY2F0ZSBzcGlyYWwgYXJtcy4nXSxcbiAgWzM0LCAnU3BpcmFsIENsdXN0ZXInLCAnUGVyc2V1cycsICdQZXInLCAyLjcsIDQyLjc4LCA1LjUsICdvcGVuX2NsdXN0ZXInLCAnb3Blbl9yaWNoJywgMzUsIDEwLCAnQSBjaGVlcmZ1bCBzcHJheSBvZiBhYm91dCAxMDAgeW91bmcgc3RhcnMgYXJyYW5nZWQgaW4gY3VydmluZyBwYWlycyB0aGF0IHNwYXJrbGUgbmljZWx5IGluIGJpbm9jdWxhcnMuJ10sXG4gIFszNSwgJ1Nob2UtQnVja2xlIENsdXN0ZXInLCAnR2VtaW5pJywgJ0dlbScsIDYuMTUsIDI0LjMzLCA1LjMsICdvcGVuX2NsdXN0ZXInLCAnb3Blbl9yaWNoJywgMjgsIDIyLCAnSHVuZHJlZHMgb2YgYnJpZ2h0IHN0YXJzIHNwcmVhZCBhY3Jvc3MgYSBwYXRjaCBvZiBza3kgYXMgd2lkZSBhcyB0aGUgZnVsbCBNb29uLCB3aXRoIGEgbXVjaCBvbGRlciBkaXN0YW50IGNsdXN0ZXIgbmVhcmJ5LiddLFxuICBbMzYsICdQaW53aGVlbCBDbHVzdGVyJywgJ0F1cmlnYScsICdBdXInLCA1LjYsIDM0LjEzLCA2LjMsICdvcGVuX2NsdXN0ZXInLCAnb3Blbl9yaWNoJywgMTIsIDE5LCAnVGhlIHlvdW5nZXN0IG9mIEF1cmlnYVx1MjAxOXMgdGhyZWUgZmFtb3VzIE1lc3NpZXIgY2x1c3RlcnNcdTIwMTRtYW55IG9mIGl0cyBob3QgYmx1ZSBzdGFycyBzcGluIHNvIGZhc3QgdGhleSBidWxnZSBhdCB0aGVpciBlcXVhdG9ycy4nXSxcbiAgWzM3LCAnU2FsdCAmIFBlcHBlciBDbHVzdGVyJywgJ0F1cmlnYScsICdBdXInLCA1Ljg3LCAzMi41NSwgNi4yLCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fcmljaCcsIDI0LCAyMSwgJ1RoZSByaWNoZXN0IGNsdXN0ZXIgaW4gQXVyaWdhLCBzcHJpbmtsaW5nIG92ZXIgNTAwIGZpbmUgcGlucG9pbnQgc3RhcnMgYXJvdW5kIGEgd2FybSBvcmFuZ2UtcmVkIGdpYW50IGF0IGl0cyBjZW50ZXIuJ10sXG4gIFszOCwgJ1N0YXJmaXNoIENsdXN0ZXInLCAnQXVyaWdhJywgJ0F1cicsIDUuNDgsIDM1Ljg1LCA3LjQsICdvcGVuX2NsdXN0ZXInLCAnb3Blbl9yaWNoJywgMjEsIDIwLCAnSXRzIGJyaWdodGVyIHN0YXJzIGZvcm0gYW4gWCBvciBjcm9zcyBwYXR0ZXJuIHJlbWluaXNjZW50IG9mIGEgY29zbWljIHN0YXJmaXNoIGZsb2F0aW5nIGluIHRoZSB3aW50ZXIgTWlsa3kgV2F5LiddLFxuICBbMzksICdDeWdudXMgUHlyYW1pZCBDbHVzdGVyJywgJ0N5Z251cycsICdDeWcnLCAyMS41MywgNDguNDMsIDQuNiwgJ29wZW5fY2x1c3RlcicsICdvcGVuX3NwYXJzZScsIDMyLCAxMDUsICdBIHdpZGUsIHRyaWFuZ3VsYXIgZ2F0aGVyaW5nIG9mIGJyaWdodCBibHVlLXdoaXRlIHN0YXJzIG9ubHkgYWJvdXQgODAwIGxpZ2h0LXllYXJzIGF3YXkuJ10sXG4gIFs0MCwgJ1dpbm5lY2tlIDQgRG91YmxlIFN0YXInLCAnVXJzYSBNYWpvcicsICdVTWEnLCAxMi4zNywgNTguMDgsIDguNCwgJ29wZW5fY2x1c3RlcicsICdkb3VibGVfc3RhcicsIDEsIDQ2LCAnTWVzc2llclx1MjAxOXMgZnVubmllc3QgbWlzdGFrZSEgU2VhcmNoaW5nIGZvciBhIHJlcG9ydGVkIG5lYnVsYSwgaGUgYWNjaWRlbnRhbGx5IGxvZ2dlZCB0d28gdW5yZWxhdGVkIHN0YXJzIGxpbmVkIHVwIGJ5IGNoYW5jZS4nXSxcbiAgWzQxLCAnTGl0dGxlIEJlZWhpdmUgQ2x1c3RlcicsICdDYW5pcyBNYWpvcicsICdDTWEnLCA2Ljc3LCAtMjAuNzMsIDQuNSwgJ29wZW5fY2x1c3RlcicsICdvcGVuX3JpY2gnLCAzOCwgMjQsICdMaWVzIGp1c3Qgc291dGggb2YgU2lyaXVzLCB0aGUgYnJpZ2h0ZXN0IHN0YXIgaW4gdGhlIG5pZ2h0IHNreSwgYW5kIHdhcyBhbHJlYWR5IG5vdGVkIGJ5IEFyaXN0b3RsZSBhcm91bmQgMzI1IEJDISddLFxuICBbNDIsICdPcmlvbiBOZWJ1bGEnLCAnT3Jpb24nLCAnT3JpJywgNS41OSwgLTUuMzksIDQuMCwgJ25lYnVsYScsICdkaWZmdXNlX29yaW9uJywgODUsIDE0LCAnVGhlIGJyaWdodGVzdCBzdGFyLWZvcm1pbmcgbmVidWxhIGluIG91ciBza3khIEluc2lkZSBpdHMgZ2xvd2luZyB3aW5ncywgZm91ciBob3QgeW91bmcgc3RhcnMgY2FsbGVkIHRoZSBUcmFwZXppdW0gbGlnaHQgdXAgdGhlIGdhcy4nXSxcbiAgWzQzLCAnRGUgTWFpcmFuXHUyMDE5cyBOZWJ1bGEnLCAnT3Jpb24nLCAnT3JpJywgNS41OSwgLTUuMjcsIDkuMCwgJ25lYnVsYScsICdkaWZmdXNlX3dpc3BzJywgMjAsIDE1LCAnQSBjb21tYS1zaGFwZWQgY29tcGFuaW9uIHRvIHRoZSBPcmlvbiBOZWJ1bGEsIHNlcGFyYXRlZCBmcm9tIE00MiBieSBhIGRyYW1hdGljIGRhcmsgbGFuZSBvZiBpbnRlcnN0ZWxsYXIgZHVzdC4nXSxcbiAgWzQ0LCAnQmVlaGl2ZSBDbHVzdGVyJywgJ0NhbmNlcicsICdDbmMnLCA4LjY3LCAxOS42NywgMy43LCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fcmljaCcsIDk1LCAzMSwgJ0Fsc28gY2FsbGVkIFByYWVzZXBlICh0aGUgTWFuZ2VyKSwgdGhpcyBuZWFyYnkgc3dhcm0gb2YgMSwwMDAgc3RhcnMgZXZlbiBoYXMgcGxhbmV0cyBvcmJpdGluZyBzb21lIG9mIGl0cyBzdW4tbGlrZSBzdGFycyEnXSxcbiAgWzQ1LCAnUGxlaWFkZXMgKFNldmVuIFNpc3RlcnMpJywgJ1RhdXJ1cycsICdUYXUnLCAzLjc5LCAyNC4xMiwgMS42LCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fcGxlaWFkZXMnLCAxMTAsIDExLCAnVGhlIG1vc3QgZmFtb3VzIHN0YXIgY2x1c3RlciBvbiBFYXJ0aCEgSXRzIGRhenpsaW5nIGhvdCBibHVlIHN0YXJzIGRyaWZ0IHRocm91Z2ggd2lzcHkgdmVpbHMgb2YgcmVmbGVjdGl2ZSBpbnRlcnN0ZWxsYXIgZHVzdC4nXSxcbiAgWzQ2LCAnUHVwcGlzIE5lYnVsYSBDbHVzdGVyJywgJ1B1cHBpcycsICdQdXAnLCA3LjcsIC0xNC44MiwgNi4xLCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fcmljaCcsIDI3LCAyNywgJ0EgcmljaCBzcHJheSBvZiA1MDAgc3RhcnMgd2l0aCBhIGJvbnVzIHN1cnByaXNlOiBhIHRpbnkgZ2xvd2luZyBwbGFuZXRhcnkgbmVidWxhIGZsb2F0cyByaWdodCBpbiBmcm9udCBvZiBpdCEnXSxcbiAgWzQ3LCAnUHVwcGlzIEJyaWdodCBDbHVzdGVyJywgJ1B1cHBpcycsICdQdXAnLCA3LjYxLCAtMTQuNDgsIDQuNCwgJ29wZW5fY2x1c3RlcicsICdvcGVuX3JpY2gnLCAzMCwgMjYsICdGaWxsZWQgd2l0aCBicmlsbGlhbnQgYmx1ZS13aGl0ZSBnaWFudHMsIE00NyB3ZW50IFwibWlzc2luZ1wiIGZvciBvdmVyIGEgY2VudHVyeSBiZWNhdXNlIE1lc3NpZXIgbWFkZSBhIHRpbnkgc2lnbiBlcnJvciBpbiBoaXMgY29vcmRpbmF0ZXMuJ10sXG4gIFs0OCwgJ0h5ZHJhIENsdXN0ZXInLCAnSHlkcmEnLCAnSHlhJywgOC4yMywgLTUuNzUsIDUuNSwgJ29wZW5fY2x1c3RlcicsICdvcGVuX3JpY2gnLCA1NCwgMjksICdBIHdpZGUsIGhlYXJ0LXNoYXBlZCBjbHVzdGVyIG9mIGFib3V0IDgwIHN0YXJzIHZpc2libGUgd2l0aG91dCBhIHRlbGVzY29wZSB1bmRlciBkYXJrIGNvdW50cnkgc2tpZXMuJ10sXG4gIFs0OSwgJ1ZpcmdvIEdpYW50IEVsbGlwdGljYWwnLCAnVmlyZ28nLCAnVmlyJywgMTIuNSwgOC4wLCA4LjQsICdnYWxheHknLCAnZWxsaXB0aWNhbCcsIDEwLCA1NiwgJ1RoZSBicmlnaHRlc3QgZ2FsYXh5IGluIHRoZSBnaWFudCBWaXJnbyBDbHVzdGVyXHUyMDE0YSBjb2xvc3NhbCBnb2xkZW4gc3BoZXJlIGhvbGRpbmcgb3ZlciAyMDAgYmlsbGlvbiBzdGFycyBhbmQgNiwwMDAgZ2xvYnVsYXIgY2x1c3RlcnMuJ10sXG4gIFs1MCwgJ0hlYXJ0LVNoYXBlZCBDbHVzdGVyJywgJ01vbm9jZXJvcycsICdNb24nLCA3LjA1LCAtOC4zMywgNS45LCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fcmljaCcsIDE2LCAyNSwgJ0Fib3V0IDIwMCBzdGFycyBhcnJhbmdlZCBpbiBhIGdlbnRsZSBoZWFydCBvdXRsaW5lIGFsb25nIHRoZSBmYWludCB3aW50ZXIgTWlsa3kgV2F5LiddLFxuICBbNTEsICdXaGlybHBvb2wgR2FsYXh5JywgJ0NhbmVzIFZlbmF0aWNpJywgJ0NWbicsIDEzLjUsIDQ3LjIsIDguNCwgJ2dhbGF4eScsICdpbnRlcmFjdGluZ19wYWlyJywgMTEsIDY0LCAnVGhlIGZpcnN0IGdhbGF4eSB3aGVyZSBhc3Ryb25vbWVycyBldmVyIHNhdyBzcGlyYWwgc3RydWN0dXJlXHUyMDE0aXRzIGdyYWNlZnVsIGFybXMgYXJlIGJlaW5nIHR1Z2dlZCBieSBhIHNtYWxsZXIgY29tcGFuaW9uIGdhbGF4eSEnXSxcbiAgWzUyLCAnU2NvcnBpb24gQ2x1c3RlcicsICdDYXNzaW9wZWlhJywgJ0NhcycsIDIzLjQsIDYxLjU4LCA3LjMsICdvcGVuX2NsdXN0ZXInLCAnb3Blbl9yaWNoJywgMTMsIDcsICdBIHBlcHBlcnksIGZhbi1zaGFwZWQgc3RhciBjbHVzdGVyIGFuY2hvcmVkIGJ5IGEgYnJpZ2h0IGdvbGRlbiBzdXBlcmdpYW50IHN0YXIgYXQgb25lIGVkZ2UuJ10sXG4gIFs1MywgJ0NvbWEgR2xvYnVsYXInLCAnQ29tYSBCZXJlbmljZXMnLCAnQ29tJywgMTMuMjIsIDE4LjE3LCA3LjYsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2RlbnNlJywgMTMsIDYyLCAnT25lIG9mIHRoZSBtb3N0IGRpc3RhbnQgTWVzc2llciBnbG9idWxhciBjbHVzdGVycywgb3JiaXRpbmcgbmVhcmx5IDYwLDAwMCBsaWdodC15ZWFycyBvdXQgaW4gdGhlIE1pbGt5IFdheVx1MjAxOXMgaGFsby4nXSxcbiAgWzU0LCAnU2FnaXR0YXJpdXMgRHdhcmYgR2xvYnVsYXInLCAnU2FnaXR0YXJpdXMnLCAnU2dyJywgMTguOTIsIC0zMC40OCwgNy42LCAnZ2xvYnVsYXJfY2x1c3RlcicsICdnbG9idWxhcl9kZW5zZScsIDEyLCA5NiwgJ1N1cnByaXNlISBNNTQgZG9lc25cdTIwMTl0IGJlbG9uZyB0byB0aGUgTWlsa3kgV2F5XHUyMDE0aXQgaXMgdGhlIGRlbnNlIGNvcmUgb2YgYSBzbWFsbGVyIG5laWdoYm9yaW5nIGdhbGF4eSBtZXJnaW5nIHdpdGggb3Vycy4nXSxcbiAgWzU1LCAnU3BlY3RlciBDbHVzdGVyJywgJ1NhZ2l0dGFyaXVzJywgJ1NncicsIDE5LjY3LCAtMzAuOTYsIDYuMywgJ2dsb2J1bGFyX2NsdXN0ZXInLCAnZ2xvYnVsYXJfbG9vc2UnLCAxOSwgMTAwLCAnTGFyZ2UgYW5kIHdvbmRlcmZ1bGx5IGxvb3NlLCByZXNvbHZpbmcgZWFzaWx5IGludG8gaHVuZHJlZHMgb2YgZmFpbnQgc2lsdmVyeSBwaW5wb2ludHMgaW4gYSBiYWNreWFyZCB0ZWxlc2NvcGUuJ10sXG4gIFs1NiwgJ0x5cmEgR2xvYnVsYXInLCAnTHlyYScsICdMeXInLCAxOS4yOCwgMzAuMTgsIDguMywgJ2dsb2J1bGFyX2NsdXN0ZXInLCAnZ2xvYnVsYXJfbG9vc2UnLCA5LCA5OCwgJ1R1Y2tlZCBoYWxmd2F5IGFsb25nIHRoZSBNaWxreSBXYXkgYmV0d2VlbiBBbGJpcmVvIGFuZCBTdWxhZmF0LCBnbG93aW5nIGxpa2UgYSBzb2Z0IG1pc3R5IHB1ZmZiYWxsLiddLFxuICBbNTcsICdSaW5nIE5lYnVsYScsICdMeXJhJywgJ0x5cicsIDE4Ljg5LCAzMy4wMywgOC44LCAncmVtbmFudCcsICdyaW5nX25lYnVsYScsIDIsIDk3LCAnQSBnbG93aW5nIGNvc21pYyBzbW9rZSByaW5nISBJdFx1MjAxOXMgYWN0dWFsbHkgYSBiYXJyZWwtc2hhcGVkIHNoZWxsIG9mIGdhcyBzaGVkIGJ5IGEgZHlpbmcgc3Rhciwgdmlld2VkIHN0cmFpZ2h0IGRvd24gdGhlIGJhcnJlbC4nXSxcbiAgWzU4LCAnVmlyZ28gQmFycmVkIFNwaXJhbCcsICdWaXJnbycsICdWaXInLCAxMi42MywgMTEuODIsIDkuNywgJ2dhbGF4eScsICdzcGlyYWxfYmFycmVkJywgNiwgNTcsICdPbmUgb2YgdGhlIGJyaWdodGVzdCBiYXJyZWQgc3BpcmFsIGdhbGF4aWVzIGluIHRoZSBWaXJnbyBDbHVzdGVyLCBzaGluaW5nIGZyb20gNjggbWlsbGlvbiBsaWdodC15ZWFycyBhd2F5LiddLFxuICBbNTksICdWaXJnbyBFbGxpcHRpY2FsIEVhc3QnLCAnVmlyZ28nLCAnVmlyJywgMTIuNywgMTEuNjUsIDkuNiwgJ2dhbGF4eScsICdlbGxpcHRpY2FsJywgNSwgNTgsICdBIHNtb290aCwgZm9vdGJhbGwtc2hhcGVkIGVsbGlwdGljYWwgZ2FsYXh5IHdob3NlIGNlbnRyYWwgc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGUgd2VpZ2hzIDI3MCBtaWxsaW9uIFN1bnMhJ10sXG4gIFs2MCwgJ1ZpcmdvIFR3aW4gRWxsaXB0aWNhbCcsICdWaXJnbycsICdWaXInLCAxMi43MywgMTEuNTUsIDguOCwgJ2dhbGF4eScsICdlbGxpcHRpY2FsJywgNywgNTksICdBIG1hc3NpdmUgZWxsaXB0aWNhbCBnYWxheHkgc2l0dGluZyByaWdodCBiZXNpZGUgYSBzbWFsbGVyIHNwaXJhbCBnYWxheHkgKE5HQyA0NjQ3KSBpbiBhIGRyYW1hdGljIGNvc21pYyBwYWlyaW5nLiddLFxuICBbNjEsICdTd2VsbGluZyBTcGlyYWwgR2FsYXh5JywgJ1ZpcmdvJywgJ1ZpcicsIDEyLjM3LCA0LjQ3LCA5LjcsICdnYWxheHknLCAnc3BpcmFsX2dyYW5kJywgNiwgNTQsICdBIHN0YXItYnVyc3RpbmcgZmFjZS1vbiBzcGlyYWwgZ2FsYXh5IHRoYXQgaGFzIGhvc3RlZCBtb3JlIHJlY29yZGVkIHN1cGVybm92YWUgdGhhbiBhbG1vc3QgYW55IG90aGVyIE1lc3NpZXIgZ2FsYXh5ISddLFxuICBbNjIsICdGbGlja2VyaW5nIEdsb2J1bGFyJywgJ09waGl1Y2h1cycsICdPcGgnLCAxNy4wMiwgLTMwLjExLCA2LjUsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2RlbnNlJywgMTUsIDczLCAnTm90aWNlYWJseSBsb3BzaWRlZCBiZWNhdXNlIGl0IG9yYml0cyBzbyBjbG9zZSB0byB0aGUgTWlsa3kgV2F5XHUyMDE5cyBjZW50ZXIgdGhhdCBnYWxhY3RpYyB0aWRlcyBkZWZvcm0gaXRzIHNoYXBlLiddLFxuICBbNjMsICdTdW5mbG93ZXIgR2FsYXh5JywgJ0NhbmVzIFZlbmF0aWNpJywgJ0NWbicsIDEzLjI2LCA0Mi4wMywgOC42LCAnZ2FsYXh5JywgJ3NwaXJhbF90aWx0ZWQnLCAxMywgNjMsICdOYW1lZCBmb3IgaXRzIG1hbnkgc2hvcnQsIGZlYXRoZXJ5IHNwaXJhbCBzZWdtZW50cyB0aGF0IGN1cmwgYXJvdW5kIGEgYnJpZ2h0IGdvbGRlbiBjZW50ZXIgbGlrZSBzdW5mbG93ZXIgcGV0YWxzLiddLFxuICBbNjQsICdCbGFjayBFeWUgR2FsYXh5JywgJ0NvbWEgQmVyZW5pY2VzJywgJ0NvbScsIDEyLjk1LCAyMS42OCwgOC41LCAnZ2FsYXh5JywgJ3NwaXJhbF90aWx0ZWQnLCAxMCwgNjEsICdGZWF0dXJlcyBhIHN0cmlraW5nIGRhcmsgYmFuZCBvZiBkdXN0IHJpZ2h0IGFjcm9zcyBpdHMgYnJpZ2h0IGNvcmVcdTIwMTRhbmQgaXRzIG91dGVyIGdhcyBzcGlucyBiYWNrd2FyZCBmcm9tIGFuIGFuY2llbnQgZ2FsYXh5IGNvbGxpc2lvbiEnXSxcbiAgWzY1LCAnTGVvIFRyaXBsZXQgU3BpcmFsIEEnLCAnTGVvJywgJ0xlbycsIDExLjMyLCAxMy4wOSwgOS4zLCAnZ2FsYXh5JywgJ3NwaXJhbF90aWx0ZWQnLCAxMCwgMzksICdQYXJ0IG9mIHRoZSBmYW1vdXMgTGVvIFRyaXBsZXQsIGEgdGlnaHQgZ3JvdXAgb2YgdGhyZWUgZ2FsYXhpZXMgZ3Jhdml0YXRpb25hbGx5IGRhbmNpbmcgMzUgbWlsbGlvbiBsaWdodC15ZWFycyBhd2F5LiddLFxuICBbNjYsICdMZW8gVHJpcGxldCBTcGlyYWwgQicsICdMZW8nLCAnTGVvJywgMTEuMzQsIDEyLjk5LCA4LjksICdnYWxheHknLCAnc3BpcmFsX2JhcnJlZCcsIDksIDQwLCAnVGhlIGxhcmdlc3QgbWVtYmVyIG9mIHRoZSBMZW8gVHJpcGxldCwgd2l0aCBhc3ltbWV0cmljIHNwaXJhbCBhcm1zIHdhcnBlZCBieSB0aGUgZ3Jhdml0eSBvZiBpdHMgdHdvIG5laWdoYm9ycy4nXSxcbiAgWzY3LCAnS2luZyBDb2JyYSBDbHVzdGVyJywgJ0NhbmNlcicsICdDbmMnLCA4Ljg1LCAxMS44MiwgNi4xLCAnb3Blbl9jbHVzdGVyJywgJ29wZW5fcmljaCcsIDMwLCAzMiwgJ09uZSBvZiB0aGUgb2xkZXN0IG9wZW4gY2x1c3RlcnMga25vd24gYXQgNCBiaWxsaW9uIHllYXJzXHUyMDE0cGFja2VkIHdpdGggc3RhcnMgYWxtb3N0IGlkZW50aWNhbCBpbiBhZ2UgYW5kIGNoZW1pc3RyeSB0byBvdXIgU3VuISddLFxuICBbNjgsICdIeWRyYSBHbG9idWxhcicsICdIeWRyYScsICdIeWEnLCAxMi42NiwgLTI2Ljc0LCA3LjgsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2xvb3NlJywgMTEsIDU1LCAnQSBkaXN0YW50IHNvdXRoZXJuIGdsb2J1bGFyIGNsdXN0ZXIgMzMsMDAwIGxpZ2h0LXllYXJzIGF3YXksIGhvbWUgdG8gaHVuZHJlZHMgb2YgcHVsc2luZyBibHVlLXdoaXRlIHN0YXJzLiddLFxuICBbNjksICdTYWdpdHRhcml1cyBTb3V0aGVybiBHbG9idWxhcicsICdTYWdpdHRhcml1cycsICdTZ3InLCAxOC41MiwgLTMyLjM1LCA3LjYsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2RlbnNlJywgMTAsIDk5LCAnT25lIG9mIHRoZSBtb3N0IG1ldGFsLXJpY2ggZ2xvYnVsYXIgY2x1c3RlcnMsIG1lYW5pbmcgaXRzIHN0YXJzIGZvcm1lZCBmcm9tIGdhcyBhbHJlYWR5IGVucmljaGVkIGJ5IGVhcmxpZXIgc3VwZXJub3ZhZS4nXSxcbiAgWzcwLCAnU2FnaXR0YXJpdXMgVHdpbiBHbG9idWxhcicsICdTYWdpdHRhcml1cycsICdTZ3InLCAxOC43MiwgLTMyLjI5LCA3LjksICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2RlbnNlJywgOCwgMTAxLCAnRmFtb3VzIGFzIHRoZSBleGFjdCBzcG90IHdoZXJlIENvbWV0IEhhbGUtQm9wcCB3YXMgZGlzY292ZXJlZCBpbiAxOTk1IHdoaWxlIGFzdHJvbm9tZXJzIHdlcmUgb2JzZXJ2aW5nIE03MCEnXSxcbiAgWzcxLCAnQW5nZWxmaXNoIENsdXN0ZXInLCAnU2FnaXR0YScsICdTZ2UnLCAxOS45LCAxOC43OCwgOC4yLCAnZ2xvYnVsYXJfY2x1c3RlcicsICdnbG9idWxhcl9sb29zZScsIDcsIDEwNCwgJ1NvIGxvb3NlIHRoYXQgZm9yIGRlY2FkZXMgYXN0cm9ub21lcnMgYXJndWVkIG92ZXIgd2hldGhlciBpdCB3YXMgYSBkZW5zZSBvcGVuIGNsdXN0ZXIgb3IgYSBzcGFyc2UgZ2xvYnVsYXIgY2x1c3RlciAoaXRcdTIwMTlzIGdsb2J1bGFyISkuJ10sXG4gIFs3MiwgJ0FxdWFyaXVzIEZhaW50IEdsb2J1bGFyJywgJ0FxdWFyaXVzJywgJ0FxcicsIDIwLjg5LCAtMTIuNTQsIDkuMywgJ2dsb2J1bGFyX2NsdXN0ZXInLCAnZ2xvYnVsYXJfbG9vc2UnLCA3LCAxMDYsICdBIHJlbW90ZSwgZGVsaWNhdGUgZ2xvYnVsYXIgY2x1c3RlciA1NSwwMDAgbGlnaHQteWVhcnMgYXdheSBvbiB0aGUgZmFyIHNpZGUgb2YgdGhlIE1pbGt5IFdheVx1MjAxOXMgY2VudGVyLiddLFxuICBbNzMsICdBcXVhcml1cyBBc3RlcmlzbScsICdBcXVhcml1cycsICdBcXInLCAyMC45OCwgLTEyLjYzLCA5LjAsICdvcGVuX2NsdXN0ZXInLCAnb3Blbl9zcGFyc2UnLCAzLCAxMDksICdKdXN0IGZvdXIgdGlueSBzdGFycyBhcnJhbmdlZCBpbiBhIFkgc2hhcGUhIExpa2UgTTQwLCBpdFx1MjAxOXMgYSBjaGFuY2UgYWxpZ25tZW50IHJhdGhlciB0aGFuIGEgdHJ1ZSBwaHlzaWNhbCBjbHVzdGVyLiddLFxuICBbNzQsICdQaGFudG9tIEdhbGF4eScsICdQaXNjZXMnLCAnUHNjJywgMS42MSwgMTUuNzgsIDkuNCwgJ2dhbGF4eScsICdzcGlyYWxfZ3JhbmQnLCAxMCwgMiwgJ0EgdGV4dGJvb2sgZ3JhbmQtZGVzaWduIHNwaXJhbCBnYWxheHkgc2VlbiBkZWFkIGZhY2Utb25cdTIwMTRpdHMgZmFpbnQgZ2xvdyBzcHJlYWRzIHdpZGUsIG1ha2luZyBpdCBvbmUgb2YgdGhlIHRyaWNraWVzdCBldmVuaW5nIHRhcmdldHMhJ10sXG4gIFs3NSwgJ1NhZ2l0dGFyaXVzIENvbXBhY3QgR2xvYnVsYXInLCAnU2FnaXR0YXJpdXMnLCAnU2dyJywgMjAuMSwgLTIxLjkyLCA4LjUsICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2RlbnNlJywgNywgMTA1LCAnT25lIG9mIHRoZSBtb3N0IGNvbmNlbnRyYXRlZCBnbG9idWxhciBjbHVzdGVycyBpbiB0aGUgY2F0YWxvZywgd2l0aCBhIGRhenpsaW5nbHkgYnJpZ2h0IGNvcmUgNjcsNTAwIGxpZ2h0LXllYXJzIGF3YXkuJ10sXG4gIFs3NiwgJ0xpdHRsZSBEdW1iYmVsbCBOZWJ1bGEnLCAnUGVyc2V1cycsICdQZXInLCAxLjcxLCA1MS41NywgMTAuMSwgJ3JlbW5hbnQnLCAnZHVtYmJlbGxfbmVidWxhJywgMywgOSwgJ0Fsc28gY2FsbGVkIHRoZSBDb3JrIE5lYnVsYVx1MjAxNGEgbWluaWF0dXJlIHR3aW4gb2YgTTI3IGZvcm1lZCBieSBnYXMgc3RyZWFtaW5nIG9mZiBhIHN1cGVyLWhvdCBkeWluZyBzdGFyLiddLFxuICBbNzcsICdDZXR1cyBBIEFjdGl2ZSBHYWxheHknLCAnQ2V0dXMnLCAnQ2V0JywgMi43MSwgLTAuMDEsIDguOSwgJ2dhbGF4eScsICdzcGlyYWxfZ3JhbmQnLCA3LCAxLCAnVGhlIHZlcnkgZmlyc3QgdGFyZ2V0IGluIGEgTWVzc2llciBNYXJhdGhvbiEgQXQgaXRzIGhlYXJ0IGx1cmtzIGEgc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGUgYWN0aXZlbHkgZGV2b3VyaW5nIGdhcyBhbmQgYmxhemluZyBicmlnaHRseS4nXSxcbiAgWzc4LCAnQ2FzcGVyIHRoZSBGcmllbmRseSBHaG9zdCcsICdPcmlvbicsICdPcmknLCA1Ljc4LCAwLjA1LCA4LjMsICduZWJ1bGEnLCAnZGlmZnVzZV93aXNwcycsIDgsIDE2LCAnVGhlIGJyaWdodGVzdCByZWZsZWN0aW9uIG5lYnVsYSBpbiB0aGUgc2t5XHUyMDE0Y29zbWljIGR1c3QgYWN0aW5nIGxpa2UgZm9nIGFyb3VuZCBjYXIgaGVhZGxpZ2h0cywgc2NhdHRlcmluZyBibHVlIHN0YXJsaWdodCEnXSxcbiAgWzc5LCAnTGVwdXMgR2xvYnVsYXInLCAnTGVwdXMnLCAnTGVwJywgNS40LCAtMjQuNTIsIDcuNywgJ2dsb2J1bGFyX2NsdXN0ZXInLCAnZ2xvYnVsYXJfZGVuc2UnLCA5LCAxMywgJ1VudXN1YWxseSBsb2NhdGVkIGluIHRoZSB3aW50ZXIgc2t5IGF3YXkgZnJvbSB0aGUgTWlsa3kgV2F5XHUyMDE5cyBjZW50ZXI7IGl0IG1heSBoYXZlIGJlZW4gY2FwdHVyZWQgZnJvbSBhIHN3YWxsb3dlZCBkd2FyZiBnYWxheHkuJ10sXG4gIFs4MCwgJ1Njb3JwaXVzIERlbnNlIEdsb2J1bGFyJywgJ1Njb3JwaXVzJywgJ1NjbycsIDE2LjI4LCAtMjIuOTgsIDcuMywgJ2dsb2J1bGFyX2NsdXN0ZXInLCAnZ2xvYnVsYXJfZGVuc2UnLCAxMCwgNzEsICdTbyB0aWdodGx5IHBhY2tlZCB0aGF0IHN0YXJzIG5lYXIgaXRzIGNvcmUgb2NjYXNpb25hbGx5IGNvbGxpZGUgYW5kIG1lcmdlIGludG8gaG90LCByZWp1dmVuYXRlZCBcImJsdWUgc3RyYWdnbGVyXCIgc3RhcnMhJ10sXG4gIFs4MSwgJ0JvZGVcdTIwMTlzIEdhbGF4eScsICdVcnNhIE1ham9yJywgJ1VNYScsIDkuOTMsIDY5LjA3LCA2LjksICdnYWxheHknLCAnc3BpcmFsX3RpbHRlZCcsIDI3LCAzNCwgJ09uZSBvZiB0aGUgYnJpZ2h0ZXN0IGdhbGF4aWVzIGluIEVhcnRoXHUyMDE5cyBza3ksIHdpdGggc3dlZXBpbmcgbG9nYXJpdGhtaWMgc3BpcmFsIGFybXMganVzdCAxMiBtaWxsaW9uIGxpZ2h0LXllYXJzIGF3YXkuJ10sXG4gIFs4MiwgJ0NpZ2FyIEdhbGF4eScsICdVcnNhIE1ham9yJywgJ1VNYScsIDkuOTMsIDY5LjY4LCA4LjQsICdnYWxheHknLCAnc3BpcmFsX2VkZ2UnLCAxMSwgMzUsICdBIGZpZXJ5IHN0YXJidXJzdCBnYWxheHkgc2VlbiBlZGdlLW9uISBHcmF2aXR5IGZyb20gbmVhcmJ5IE04MSB0cmlnZ2VycyBuZXcgc3RhcnMgaGVyZSAxMCB0aW1lcyBmYXN0ZXIgdGhhbiBpbiBvdXIgTWlsa3kgV2F5LiddLFxuICBbODMsICdTb3V0aGVybiBQaW53aGVlbCcsICdIeWRyYScsICdIeWEnLCAxMy42MiwgLTI5Ljg3LCA3LjUsICdnYWxheHknLCAnc3BpcmFsX2JhcnJlZCcsIDEzLCA2OCwgJ0EgZ29yZ2VvdXMgYmFycmVkIHNwaXJhbCBnYWxheHkgd2hlcmUgYXN0cm9ub21lcnMgaGF2ZSBzcG90dGVkIHNpeCBleHBsb2Rpbmcgc3VwZXJub3ZhZSBpbiB0aGUgcGFzdCBjZW50dXJ5LiddLFxuICBbODQsICdNYXJrYXJpYW5cdTIwMTlzIENoYWluIFdlc3QnLCAnVmlyZ28nLCAnVmlyJywgMTIuNDIsIDEyLjg5LCA5LjEsICdnYWxheHknLCAnZWxsaXB0aWNhbCcsIDYsIDQ4LCAnQW5jaG9ycyB0aGUgZmFtb3VzIFwiTWFya2FyaWFuXHUyMDE5cyBDaGFpbixcIiBhIGN1cnZlZCBuZWNrbGFjZSBvZiBnYWxheGllcyBkcmlmdGluZyB0b2dldGhlciB0aHJvdWdoIHRoZSBoZWFydCBvZiBWaXJnby4nXSxcbiAgWzg1LCAnQ29tYSBMZW50aWN1bGFyIEdhbGF4eScsICdDb21hIEJlcmVuaWNlcycsICdDb20nLCAxMi40MiwgMTguMTksIDkuMSwgJ2dhbGF4eScsICdlbGxpcHRpY2FsJywgNywgNDcsICdBIHNtb290aCBsZW5zLXNoYXBlZCBnYWxheHkgYXQgdGhlIG5vcnRoZXJuIGVkZ2Ugb2YgdGhlIFZpcmdvIENsdXN0ZXIgd2l0aCBmYWludCBvdXRlciByaXBwbGVzIGZyb20gYW4gYW5jaWVudCBtZXJnZXIuJ10sXG4gIFs4NiwgJ01hcmthcmlhblx1MjAxOXMgQ2hhaW4gQ29yZScsICdWaXJnbycsICdWaXInLCAxMi40NCwgMTIuOTUsIDguOSwgJ2dhbGF4eScsICdlbGxpcHRpY2FsJywgOSwgNDksICdab29taW5nIHRvd2FyZCBvdXIgTWlsa3kgV2F5IGF0IG92ZXIgMjQwIGttL3NcdTIwMTR0aGUgaGlnaGVzdCBhcHByb2FjaCBzcGVlZCBvZiBhbnkgb2JqZWN0IGluIE1lc3NpZXJcdTIwMTlzIGNhdGFsb2chJ10sXG4gIFs4NywgJ1ZpcmdvIEEgU3VwZXJnaWFudCcsICdWaXJnbycsICdWaXInLCAxMi41MSwgMTIuMzksIDguNiwgJ2dhbGF4eScsICdlbGxpcHRpY2FsJywgOCwgNTAsICdIb21lIHRvIHRoZSBmaXJzdCBibGFjayBob2xlIGV2ZXIgcGhvdG9ncmFwaGVkISBJdHMgc3VwZXJtYXNzaXZlIGNvcmUgd2VpZ2hzIDYuNSBiaWxsaW9uIFN1bnMgYW5kIHNob290cyBhIHBsYXNtYSBqZXQgNSwwMDAgbGlnaHQteWVhcnMgbG9uZy4nXSxcbiAgWzg4LCAnVmlyZ28gTXVsdGktQXJtIFNwaXJhbCcsICdDb21hIEJlcmVuaWNlcycsICdDb20nLCAxMi41MywgMTQuNDIsIDkuNiwgJ2dhbGF4eScsICdzcGlyYWxfdGlsdGVkJywgNywgNTEsICdBIGdyYWNlZnVsIHRpbHRlZCBzcGlyYWwgcGx1bmdpbmcgcmFwaWRseSB0aHJvdWdoIHRoZSBob3QgZ2FzIG9mIHRoZSBWaXJnbyBDbHVzdGVyLCB0cmFpbGluZyBzdHJpcHBlZCBoeWRyb2dlbiBnYXMgYmVoaW5kIGl0LiddLFxuICBbODksICdQZXJmZWN0IFNwaGVyZSBHYWxheHknLCAnVmlyZ28nLCAnVmlyJywgMTIuNTksIDEyLjU2LCA5LjgsICdnYWxheHknLCAnZWxsaXB0aWNhbCcsIDUsIDUyLCAnQXBwZWFycyBhbG1vc3QgcGVyZmVjdGx5IGNpcmN1bGFyIGZyb20gRWFydGgsIHN1cnJvdW5kZWQgYnkgZmFpbnQgc2hlbGxzIG9mIHN0YXJzIGZyb20gZ2FsYXhpZXMgaXQgYWJzb3JiZWQgbG9uZyBhZ28uJ10sXG4gIFs5MCwgJ1ZpcmdvIEJsdWVzaGlmdCBTcGlyYWwnLCAnVmlyZ28nLCAnVmlyJywgMTIuNjEsIDEzLjE2LCA5LjUsICdnYWxheHknLCAnc3BpcmFsX3RpbHRlZCcsIDEwLCA1MywgJ09uZSBvZiB0aGUgbGFyZ2VzdCBzcGlyYWwgZ2FsYXhpZXMgaW4gVmlyZ28sIG1vdmluZyBmYXN0IGVub3VnaCB0b3dhcmQgdXMgdGhhdCBpdCBtYXkgYmUgZXNjYXBpbmcgdGhlIFZpcmdvIENsdXN0ZXIgZW50aXJlbHkuJ10sXG4gIFs5MSwgJ01pc3NpbmcgTWVzc2llciBTcGlyYWwnLCAnQ29tYSBCZXJlbmljZXMnLCAnQ29tJywgMTIuNTksIDE0LjUsIDEwLjIsICdnYWxheHknLCAnc3BpcmFsX2JhcnJlZCcsIDUsIDYwLCAnV2VudCBtaXNzaW5nIGZvciBuZWFybHkgMjAwIHllYXJzIHVudGlsIGFuIGFtYXRldXIgYXN0cm9ub21lciBzb2x2ZWQgTWVzc2llclx1MjAxOXMgY29vcmRpbmF0ZSBtaXgtdXAgaW4gMTk2OSEnXSxcbiAgWzkyLCAnSGVyY3VsZXMgU2Vjb25kIEdsb2J1bGFyJywgJ0hlcmN1bGVzJywgJ0hlcicsIDE3LjI5LCA0My4xNCwgNi40LCAnZ2xvYnVsYXJfY2x1c3RlcicsICdnbG9idWxhcl9kZW5zZScsIDE0LCA3MCwgJ09mdGVuIG92ZXJzaGFkb3dlZCBieSBuZWFyYnkgTTEzLCB5ZXQgTTkyIGlzIG9uZSBvZiB0aGUgb2xkZXN0IGFuZCBicmlnaHRlc3QgZ2xvYnVsYXIgY2x1c3RlcnMgaW4gdGhlIGVudGlyZSBza3kuJ10sXG4gIFs5MywgJ0NyaXR0ZXIgQ2x1c3RlcicsICdQdXBwaXMnLCAnUHVwJywgNy43NCwgLTIzLjg1LCA2LjAsICdvcGVuX2NsdXN0ZXInLCAnb3Blbl9yaWNoJywgMjIsIDI4LCAnQSBjcmlzcCwgYnV0dGVyZmx5LSBvciBhcnJvd2hlYWQtc2hhcGVkIG9wZW4gY2x1c3RlciBvZiBhYm91dCA4MCBzdGFycyBnbGVhbWluZyBpbiB0aGUgc291dGhlcm4gd2ludGVyIE1pbGt5IFdheS4nXSxcbiAgWzk0LCAnQ2F0XHUyMDE5cyBFeWUgR2FsYXh5JywgJ0NhbmVzIFZlbmF0aWNpJywgJ0NWbicsIDEyLjg1LCA0MS4xMiwgOC4yLCAnZ2FsYXh5JywgJ3NwaXJhbF9ncmFuZCcsIDExLCA2NSwgJ1N1cnJvdW5kZWQgYnkgYSBicmlsbGlhbnQgaW5uZXIgcmluZyBvZiBicmFuZC1uZXcgYmx1ZSBzdGFycyBmb3JtaW5nIGluIGEgY29zbWljIHdhdmUgYXJvdW5kIGl0cyBsdW1pbm91cyBjb3JlLiddLFxuICBbOTUsICdMZW8gQmFycmVkIFNwaXJhbCcsICdMZW8nLCAnTGVvJywgMTAuNzMsIDExLjcsIDkuNywgJ2dhbGF4eScsICdzcGlyYWxfYmFycmVkJywgNywgMzYsICdBIHRleHRib29rIGJhcnJlZCBzcGlyYWwgZ2FsYXh5IHdpdGggYSBjcmlzcCBzdHJhaWdodCBiYXIgb2Ygc3RhcnMgcnVubmluZyBhY3Jvc3MgaXRzIGJyaWdodCBjaXJjdWxhciBjb3JlLiddLFxuICBbOTYsICdMZW8gQXN5bW1ldHJpYyBTcGlyYWwnLCAnTGVvJywgJ0xlbycsIDEwLjc4LCAxMS44MiwgOS4yLCAnZ2FsYXh5JywgJ3NwaXJhbF90aWx0ZWQnLCA4LCAzNywgJ1RoZSBicmlnaHRlc3QgbWVtYmVyIG9mIHRoZSBNOTYgZ2FsYXh5IGdyb3VwLCB3aXRoIGR1c3R5LCBzd2lybGluZyBhcm1zIHNsaWdodGx5IG9mZi1jZW50ZXIgZnJvbSBncmF2aXRhdGlvbmFsIHR1Z3MuJ10sXG4gIFs5NywgJ093bCBOZWJ1bGEnLCAnVXJzYSBNYWpvcicsICdVTWEnLCAxMS4yNSwgNTUuMDIsIDkuOSwgJ3JlbW5hbnQnLCAnb3dsX25lYnVsYScsIDMsIDQxLCAnQSByb3VuZCBnbG93aW5nIHBsYW5ldGFyeSBuZWJ1bGEgd2l0aCB0d28gZGFya2VyIGNpcmN1bGFyIHBvY2tldHMgdGhhdCBsb29rIGp1c3QgbGlrZSBhIHdpc2Ugb3dsXHUyMDE5cyBleWVzIHN0YXJpbmcgYmFjayEnXSxcbiAgWzk4LCAnVmlyZ28gRWRnZS1PbiBTcGlyYWwnLCAnQ29tYSBCZXJlbmljZXMnLCAnQ29tJywgMTIuMjMsIDE0LjksIDEwLjEsICdnYWxheHknLCAnc3BpcmFsX2VkZ2UnLCAxMCwgNDQsICdBIHNsZW5kZXIsIG5lZWRsZS1saWtlIHNwaXJhbCBnYWxheHkgcGFja2VkIHdpdGggcm91Z2hseSBhIHRyaWxsaW9uIHN0YXJzIGFuZCB0aGljayBsYW5lcyBvZiBkYXJrIGludGVyc3RlbGxhciBkdXN0LiddLFxuICBbOTksICdDb21hIFBpbndoZWVsJywgJ0NvbWEgQmVyZW5pY2VzJywgJ0NvbScsIDEyLjMxLCAxNC40MiwgOS45LCAnZ2FsYXh5JywgJ3NwaXJhbF9ncmFuZCcsIDUsIDQ1LCAnQSBzd2VlcGluZyBmYWNlLW9uIHNwaXJhbCB3aG9zZSBvbmUgbG9wc2lkZWQgb3V0ZXIgYXJtIHdhcyBzdHJldGNoZWQgb3V0IGJ5IGEgY2xvc2UgZW5jb3VudGVyIHdpdGggYSBuZWlnaGJvcmluZyBnYWxheHkuJ10sXG4gIFsxMDAsICdNaXJyb3IgR2FsYXh5JywgJ0NvbWEgQmVyZW5pY2VzJywgJ0NvbScsIDEyLjM4LCAxNS44MiwgOS4zLCAnZ2FsYXh5JywgJ3NwaXJhbF9ncmFuZCcsIDcsIDQzLCAnQSBncmFuZC1kZXNpZ24gc3BpcmFsIGdhbGF4eSB0aGF0IGhlbHBlZCBOQVNBIHByb3ZlIHRoZSBIdWJibGUgU3BhY2UgVGVsZXNjb3BlXHUyMDE5cyByZXBhaXJlZCBvcHRpY3Mgd29ya2VkIGluIDE5OTMhJ10sXG4gIFsxMDEsICdQaW53aGVlbCBHYWxheHknLCAnVXJzYSBNYWpvcicsICdVTWEnLCAxNC4wNSwgNTQuMzUsIDcuOSwgJ2dhbGF4eScsICdzcGlyYWxfZ3JhbmQnLCAyOSwgNjksICdBIGNvbG9zc2FsIGZhY2Utb24gc3BpcmFsIG5lYXJseSB0d2ljZSBhcyB3aWRlIGFzIG91ciBNaWxreSBXYXksIGNvbnRhaW5pbmcgYXJvdW5kIG9uZSB0cmlsbGlvbiBzdGFycyEnXSxcbiAgWzEwMiwgJ1NwaW5kbGUgR2FsYXh5JywgJ0RyYWNvJywgJ0RyYScsIDE1LjExLCA1NS43NiwgOS45LCAnZ2FsYXh5JywgJ3NwaXJhbF9lZGdlJywgNSwgNjYsICdBIHJhem9yLXNoYXJwIGVkZ2Utb24gbGVudGljdWxhciBnYWxheHkgYmlzZWN0ZWQgYnkgYSByZW1hcmthYmx5IHRoaW4sIHN0cmFpZ2h0IGRhcmsgZHVzdCBsYW5lLiddLFxuICBbMTAzLCAnQ2Fzc2lvcGVpYSBBcnJvd2hlYWQnLCAnQ2Fzc2lvcGVpYScsICdDYXMnLCAxLjU1LCA2MC43LCA3LjQsICdvcGVuX2NsdXN0ZXInLCAnb3Blbl9zcGFyc2UnLCA2LCA4LCAnQSBuZWF0IHRyaWFuZ3VsYXIgZmFuIG9mIHlvdW5nIHN0YXJzIGFjY2VudGVkIGJ5IGEgZ2xvd2luZyByZWQgZ2lhbnQgc3RhciByaWdodCBuZWFyIGl0cyBjZW50ZXIuJ10sXG4gIFsxMDQsICdTb21icmVybyBHYWxheHknLCAnVmlyZ28nLCAnVmlyJywgMTIuNjcsIC0xMS42MiwgOC4wLCAnZ2FsYXh5JywgJ3NwaXJhbF9lZGdlJywgOSwgNDIsICdMb29rcyB1bm1pc3Rha2FibHkgbGlrZSBhIHdpZGUtYnJpbW1lZCBNZXhpY2FuIHNvbWJyZXJvISBBIGRyYW1hdGljIGRhcmsgZHVzdCByaW5nIGNpcmNsZXMgaXRzIGdsb3dpbmcgY2VudHJhbCBidWxnZS4nXSxcbiAgWzEwNSwgJ0xlbyBFbGxpcHRpY2FsJywgJ0xlbycsICdMZW8nLCAxMC44LCAxMi41OCwgOS4zLCAnZ2FsYXh5JywgJ2VsbGlwdGljYWwnLCA1LCAzOCwgJ0Egc21vb3RoLCBnbG93aW5nIGVsbGlwdGljYWwgZ2FsYXh5IGhpZGluZyBhIGdpYW50IDIwMC1taWxsaW9uLXNvbGFyLW1hc3MgYmxhY2sgaG9sZSBhdCBpdHMgcXVpZXQgY2VudGVyLiddLFxuICBbMTA2LCAnQ2FuZXMgVmVuYXRpY2kgU3BpcmFsJywgJ0NhbmVzIFZlbmF0aWNpJywgJ0NWbicsIDEyLjMyLCA0Ny4zLCA4LjQsICdnYWxheHknLCAnc3BpcmFsX3RpbHRlZCcsIDE5LCAzMywgJ0ZhbW91cyBmb3IgdHdvIGV4dHJhIFwiYW5vbWFsb3VzXCIgZ2xvd2luZyBhcm1zIG1hZGUgb2Ygc3VwZXJoZWF0ZWQgZ2FzIHJhdGhlciB0aGFuIHN0YXJzLCBwb3dlcmVkIGJ5IGl0cyBhY3RpdmUgYmxhY2sgaG9sZS4nXSxcbiAgWzEwNywgJ0NydWNpZml4IEdsb2J1bGFyJywgJ09waGl1Y2h1cycsICdPcGgnLCAxNi41NCwgLTEzLjA1LCA3LjksICdnbG9idWxhcl9jbHVzdGVyJywgJ2dsb2J1bGFyX2xvb3NlJywgMTMsIDcxLCAnT25lIG9mIHRoZSBsYXN0IG9iamVjdHMgYWRkZWQgdG8gdGhlIE1lc3NpZXIgY2F0YWxvZ1x1MjAxNGNvbnRhaW5zIHVudXN1YWwgZGFyayBkdXN0IHBhdGNoZXMgcmFyZWx5IHNlZW4gaW5zaWRlIGdsb2J1bGFyIGNsdXN0ZXJzLiddLFxuICBbMTA4LCAnU3VyZmJvYXJkIEdhbGF4eScsICdVcnNhIE1ham9yJywgJ1VNYScsIDExLjE5LCA1NS42NywgMTAuMCwgJ2dhbGF4eScsICdzcGlyYWxfZWRnZScsIDksIDMwLCAnQSBtb3R0bGVkIGVkZ2Utb24gc3BpcmFsIGZsb2F0aW5nIGluIFVyc2EgTWFqb3IgcmlnaHQgYmVzaWRlIHRoZSBPd2wgTmVidWxhIChNOTcpXHUyMDE0YSBmYXZvcml0ZSB0ZWxlc2NvcGUgZHVvISddLFxuICBbMTA5LCAnVmFjdXVtIENsZWFuZXIgR2FsYXh5JywgJ1Vyc2EgTWFqb3InLCAnVU1hJywgMTEuOTYsIDUzLjM3LCA5LjgsICdnYWxheHknLCAnc3BpcmFsX2JhcnJlZCcsIDgsIDIzLCAnVGhlIG1vc3QgZGlzdGFudCBnYWxheHkgaW4gdGhlIE1lc3NpZXIgY2F0YWxvZyBhdCA4My41IG1pbGxpb24gbGlnaHQteWVhcnNcdTIwMTRhIHN3ZWVwaW5nIGJhcnJlZCBzcGlyYWwgcmlnaHQgbmV4dCB0byB0aGUgQmlnIERpcHBlclx1MjAxOXMgYm93bCEnXSxcbiAgWzExMCwgJ0FuZHJvbWVkYSBEd2FyZicsICdBbmRyb21lZGEnLCAnQW5kJywgMC42NywgNDEuNjgsIDguNSwgJ2dhbGF4eScsICdlbGxpcHRpY2FsJywgMjIsIDYsICdUaGUgMTEwdGggYW5kIGZpbmFsIGVudHJ5IGFkZGVkIHRvIE1lc3NpZXJcdTIwMTlzIGNhdGFsb2chIFRob3VnaCBhIGR3YXJmIGVsbGlwdGljYWwsIGl0IHN0aWxsIGhvc3RzIHlvdW5nIGJsdWUgc3RhcnMgbmVhciBpdHMgY29yZS4nXSxcbl07XG5cbmZ1bmN0aW9uIGhpbnRGb3JTdHlsZShzdHlsZTogU2tldGNoU3R5bGUpOiBzdHJpbmcge1xuICBzd2l0Y2ggKHN0eWxlKSB7XG4gICAgY2FzZSAnc3BpcmFsX2dyYW5kJzpcbiAgICBjYXNlICdzcGlyYWxfdGlsdGVkJzpcbiAgICBjYXNlICdzcGlyYWxfYmFycmVkJzpcbiAgICBjYXNlICdpbnRlcmFjdGluZ19wYWlyJzpcbiAgICAgIHJldHVybiAnU3dpcmxpbmcgbHVtaW5vdXMgYXJtcyBjdXJsaW5nIG91dCBmcm9tIGEgYnJpZ2h0IGNlbnRyYWwgY29yZS4nO1xuICAgIGNhc2UgJ3NwaXJhbF9lZGdlJzpcbiAgICAgIHJldHVybiAnRWxvbmdhdGVkIHNwaW5kbGUgZ2xvdyBzcGxpdCBieSBhIHNsZW5kZXIgZGFyayBlcXVhdG9yaWFsIGR1c3QgbGFuZS4nO1xuICAgIGNhc2UgJ2VsbGlwdGljYWwnOlxuICAgICAgcmV0dXJuICdTbW9vdGgsIGZlYXR1cmVsZXNzIG92YWwgaGF6ZSBicmlnaHRlbmluZyBzdGVhZGlseSB0b3dhcmQgdGhlIGNlbnRlci4nO1xuICAgIGNhc2UgJ2RpZmZ1c2Vfb3Jpb24nOlxuICAgIGNhc2UgJ2RpZmZ1c2Vfd2lzcHMnOlxuICAgIGNhc2UgJ3RyaWZpZF9sYW5lcyc6XG4gICAgICByZXR1cm4gJ0JpbGxvd2luZyBtaXN0eSB3aXNwcyBvZiBnbG93aW5nIGdhcyB3cmFwcGluZyBhcm91bmQgeW91bmcgc3RhcnMuJztcbiAgICBjYXNlICdyaW5nX25lYnVsYSc6XG4gICAgICByZXR1cm4gJ0RlbGljYXRlIGx1bWlub3VzIHNtb2tlLXJpbmcgaGFsbyB3aXRoIGEgZmFpbnQgcGlucG9pbnQgc3RhciBpbnNpZGUuJztcbiAgICBjYXNlICdkdW1iYmVsbF9uZWJ1bGEnOlxuICAgICAgcmV0dXJuICdUd2luIGdsb3dpbmcgaG91cmdsYXNzIGxvYmVzIGV4cGFuZGluZyBmcm9tIGEgZHlpbmcgc3Rhci4nO1xuICAgIGNhc2UgJ2NyYWJfZmlsYW1lbnRzJzpcbiAgICAgIHJldHVybiAnVGFuZ2xlZCBvdmFsIHdlYiBvZiBnbG93aW5nIHN1cGVybm92YSBmaWxhbWVudHMuJztcbiAgICBjYXNlICdvd2xfbmVidWxhJzpcbiAgICAgIHJldHVybiAnU29mdCBjaXJjdWxhciBnbG93aW5nIGRpc2sgbWFya2VkIGJ5IHR3byBmYWludCBkYXJrIFwiZXllXCIgcG9ja2V0cy4nO1xuICAgIGNhc2UgJ2dsb2J1bGFyX2RlbnNlJzpcbiAgICBjYXNlICdnbG9idWxhcl9sb29zZSc6XG4gICAgICByZXR1cm4gJ1RpZ2h0LCByb3VuZCBzd2FybSBvZiBjb3VudGxlc3MgcGlucG9pbnQgc3RhcnMgcGFja2VkIGRlbnNlbHkgYXQgdGhlIGNvcmUuJztcbiAgICBjYXNlICdvcGVuX3BsZWlhZGVzJzpcbiAgICBjYXNlICdvcGVuX3JpY2gnOlxuICAgIGNhc2UgJ29wZW5fc3BhcnNlJzpcbiAgICAgIHJldHVybiAnTG9vc2UgZ2F0aGVyaW5nIG9mIGNyaXNwLCBqZXdlbC1saWtlIHN0YXJzIHdpdGggZGFyayBza3kgYmV0d2VlbiB0aGVtLic7XG4gICAgY2FzZSAnZG91YmxlX3N0YXInOlxuICAgICAgcmV0dXJuICdUd28gY3Jpc3AgbmVpZ2hib3Jpbmcgc3RhcnMgKE1lc3NpZXJcdTIwMTlzIGZhbW91cyBjYXRhbG9nIHF1aXJrXHUyMDE0bG9nIGFzIE9wZW4gQ2x1c3RlciEpLic7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IE1FU1NJRVJfQ0FUQUxPRzogTWVzc2llck9iamVjdFtdID0gUkFXX01FU1NJRVIubWFwKFxuICAoW2lkLCBuYW1lLCBjb25zdGVsbGF0aW9uLCBjb25zdGVsbGF0aW9uQ29kZSwgcmEsIGRlYywgbWFnLCB0eXBlLCBza2V0Y2hTdHlsZSwgc2l6ZUFyY21pbiwgbWFyYXRob25PcmRlciwgZmFjdF0pID0+ICh7XG4gICAgaWQsXG4gICAgY29kZTogYE0ke2lkfWAsXG4gICAgbmFtZSxcbiAgICBjb25zdGVsbGF0aW9uLFxuICAgIGNvbnN0ZWxsYXRpb25Db2RlLFxuICAgIHJhLFxuICAgIGRlYyxcbiAgICBtYWcsXG4gICAgdHlwZSxcbiAgICBza2V0Y2hTdHlsZSxcbiAgICBzaXplQXJjbWluLFxuICAgIG1hcmF0aG9uT3JkZXIsXG4gICAgZmFjdCxcbiAgICBleWVwaWVjZUhpbnQ6IGhpbnRGb3JTdHlsZShza2V0Y2hTdHlsZSksXG4gIH0pXG4pO1xuXG5leHBvcnQgY29uc3QgTUVTU0lFUl9CWV9JRDogTWFwPG51bWJlciwgTWVzc2llck9iamVjdD4gPSBuZXcgTWFwKFxuICBNRVNTSUVSX0NBVEFMT0cubWFwKChvYmopID0+IFtvYmouaWQsIG9ial0pXG4pO1xuIiwgImltcG9ydCB7IE1lc3NpZXJPYmplY3QgfSBmcm9tICcuLi90eXBlcyc7XG5cbmZ1bmN0aW9uIG11bGJlcnJ5MzIoc2VlZDogbnVtYmVyKTogKCkgPT4gbnVtYmVyIHtcbiAgbGV0IGEgPSBzZWVkID4+PiAwO1xuICByZXR1cm4gKCkgPT4ge1xuICAgIGEgfD0gMDtcbiAgICBhID0gKGEgKyAweDZkMmI3OWY1KSB8IDA7XG4gICAgbGV0IHQgPSBNYXRoLmltdWwoYSBeIChhID4+PiAxNSksIDEgfCBhKTtcbiAgICB0ID0gKHQgKyBNYXRoLmltdWwodCBeICh0ID4+PiA3KSwgNjEgfCB0KSkgXiB0O1xuICAgIHJldHVybiAoKHQgXiAodCA+Pj4gMTQpKSA+Pj4gMCkgLyA0Mjk0OTY3Mjk2O1xuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgRXllcGllY2VSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBvZmZzY3JlZW46IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIG9mZkN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGNhY2hlZEtleSA9ICcnO1xuICBwcml2YXRlIHNpemUgPSAyNDA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0V5ZXBpZWNlIDJEIGNvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMub2Zmc2NyZWVuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgdGhpcy5vZmZzY3JlZW4ud2lkdGggPSAyODA7XG4gICAgdGhpcy5vZmZzY3JlZW4uaGVpZ2h0ID0gMjgwO1xuICAgIGNvbnN0IG9mZkN0eCA9IHRoaXMub2Zmc2NyZWVuLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFvZmZDdHgpIHRocm93IG5ldyBFcnJvcignT2Zmc2NyZWVuIDJEIGNvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICB0aGlzLm9mZkN0eCA9IG9mZkN0eDtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoY3NzU2l6ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgcHggPSBNYXRoLm1heCgxMjAsIE1hdGgucm91bmQoY3NzU2l6ZSAqIGRwcikpO1xuICAgIGlmICh0aGlzLmNhbnZhcy53aWR0aCAhPT0gcHggfHwgdGhpcy5jYW52YXMuaGVpZ2h0ICE9PSBweCkge1xuICAgICAgdGhpcy5jYW52YXMud2lkdGggPSBweDtcbiAgICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IHB4O1xuICAgICAgdGhpcy5zaXplID0gcHg7XG4gICAgICB0aGlzLmNhY2hlZEtleSA9ICcnO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBSZW5kZXIgYSBsdW1pbm91cyBtb25vY2hyb21hdGljIGFzdHJvbm9taWNhbCBza2V0Y2ggaW50byB0aGUgZXllcGllY2UgY2FudmFzLlxuICAgKiBAcGFyYW0gdGFyZ2V0IEN1cnJlbnRseSBsb2NrZWQvbmVhciBNZXNzaWVyIG9iamVjdCAob3IgbnVsbCBmb3Igb3BlbiBzdGFyZmllbGQpXG4gICAqIEBwYXJhbSBmb2N1c0Vycm9yIDAgPSByYXpvciBzaGFycCwgMSA9IGhlYXZpbHkgZGVmb2N1c2VkXG4gICAqIEBwYXJhbSBza3lTZWVkIERldGVybWluaXN0aWMgc2VlZCBmb3Igb3Blbi1za3kgZmllbGQgc3RhcnNcbiAgICogQHBhcmFtIHRpbWVTZWMgRWxhcHNlZCBzZWNvbmRzIGZvciBzdWJ0bGUgc3RhciBzY2ludGlsbGF0aW9uXG4gICAqL1xuICBwdWJsaWMgcmVuZGVyKFxuICAgIHRhcmdldDogTWVzc2llck9iamVjdCB8IG51bGwsXG4gICAgZm9jdXNFcnJvcjogbnVtYmVyLFxuICAgIHNreVNlZWQ6IG51bWJlcixcbiAgICB0aW1lU2VjOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMuc2l6ZTtcbiAgICBjb25zdCBoID0gdGhpcy5zaXplO1xuICAgIGNvbnN0IGN4ID0gdyAvIDI7XG4gICAgY29uc3QgY3kgPSBoIC8gMjtcbiAgICBjb25zdCByID0gdyAqIDAuNDg1O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gQ2lyY3VsYXIgZXllcGllY2UgYXBlcnR1cmUgY2xpcFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICAvLyBEZWVwIGdyYXBoaXRlLWluZGlnbyB2ZWx2ZXQgZXllcGllY2UgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4LCBjeSwgciAqIDAuMDUsIGN4LCBjeSwgcik7XG4gICAgYmcuYWRkQ29sb3JTdG9wKDAsICcjMGYxNjI4Jyk7XG4gICAgYmcuYWRkQ29sb3JTdG9wKDAuNzIsICcjMDgwYzE4Jyk7XG4gICAgYmcuYWRkQ29sb3JTdG9wKDEsICcjMDMwNTBhJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFJlbmRlciB0YXJnZXQgc2tldGNoIG9udG8gY2FjaGVkIG9mZnNjcmVlbiBsYXllciBmb3Igc21vb3RoIDYwZnBzIGZvY3VzIGJsdXJcbiAgICBjb25zdCBjYWNoZUtleSA9IHRhcmdldCA/IGBNJHt0YXJnZXQuaWR9YCA6IGBza3lfJHtza3lTZWVkfWA7XG4gICAgaWYgKHRoaXMuY2FjaGVkS2V5ICE9PSBjYWNoZUtleSkge1xuICAgICAgdGhpcy5iYWtlU2tldGNoKHRhcmdldCwgc2t5U2VlZCk7XG4gICAgICB0aGlzLmNhY2hlZEtleSA9IGNhY2hlS2V5O1xuICAgIH1cblxuICAgIC8vIERyYXcgYmFrZWQgbW9ub2Nocm9tYXRpYyBza2V0Y2ggd2l0aCByZWFsaXN0aWMgZm9jdXMgZGVmb2N1c1xuICAgIGNvbnN0IGJsdXJQeCA9IE1hdGgubWF4KDAsIGZvY3VzRXJyb3IgKiAodyAqIDAuMDMyKSk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBpZiAoYmx1clB4ID4gMC4zNSkge1xuICAgICAgY3R4LmZpbHRlciA9IGBibHVyKCR7Ymx1clB4LnRvRml4ZWQoMSl9cHgpYDtcbiAgICB9XG4gICAgY3R4LmRyYXdJbWFnZSh0aGlzLm9mZnNjcmVlbiwgMCwgMCwgdywgaCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFN1YnRsZSB0d2lua2xpbmcgZm9yZWdyb3VuZCBmaWVsZCBzdGFycyAodW5hZmZlY3RlZCBieSBjYWNoZSlcbiAgICBjb25zdCBybmcgPSBtdWxiZXJyeTMyKHRhcmdldCA/IHRhcmdldC5pZCAqIDk5NzMgKyAxNyA6IHNreVNlZWQgKiAxMzEgKyA3KTtcbiAgICBjb25zdCBzdGFyQ291bnQgPSB0YXJnZXQgPyAxOCA6IDI4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RhckNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IHJuZygpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5zcXJ0KHJuZygpKSAqIHIgKiAwLjkyO1xuICAgICAgY29uc3Qgc3ggPSBjeCArIE1hdGguY29zKGFuZykgKiBkaXN0O1xuICAgICAgY29uc3Qgc3kgPSBjeSArIE1hdGguc2luKGFuZykgKiBkaXN0O1xuICAgICAgY29uc3QgYmFzZVIgPSAoMC42ICsgcm5nKCkgKiAxLjEpICogKHcgLyAyNDApO1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNzIgKyAwLjI4ICogTWF0aC5zaW4odGltZVNlYyAqICgxLjggKyBybmcoKSAqIDIuNSkgKyBpICogMi4xKTtcbiAgICAgIGNvbnN0IGRlZm9jdXNTcHJlYWQgPSAxICsgZm9jdXNFcnJvciAqIDMuMDtcbiAgICAgIGNvbnN0IGFscGhhID0gKDAuNCArIHJuZygpICogMC41KSAqIHR3aW5rbGUgLyAoMSArIGZvY3VzRXJyb3IgKiAxLjMpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjI1LCAyMzgsIDI1NSwgJHthbHBoYS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIGJhc2VSICogZGVmb2N1c1NwcmVhZCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgYXN0cm9ub21pY2FsIGV5ZXBpZWNlIHJldGljbGUgaGFpcmxpbmVzIChicm9rZW4gYXQgY2VudGVyIHNvIHNrZXRjaCBzaGluZXMhKVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEzMCwgMTg1LCAyMzAsIDAuMjQpJztcbiAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoMSwgdyAvIDI2MCk7XG4gICAgY29uc3QgaW5uZXJHYXAgPSByICogMC4zNjtcbiAgICBjb25zdCBvdXRlclRpY2sgPSByICogMC45NDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCAtIG91dGVyVGljaywgY3kpO1xuICAgIGN0eC5saW5lVG8oY3ggLSBpbm5lckdhcCwgY3kpO1xuICAgIGN0eC5tb3ZlVG8oY3ggKyBpbm5lckdhcCwgY3kpO1xuICAgIGN0eC5saW5lVG8oY3ggKyBvdXRlclRpY2ssIGN5KTtcbiAgICBjdHgubW92ZVRvKGN4LCBjeSAtIG91dGVyVGljayk7XG4gICAgY3R4LmxpbmVUbyhjeCwgY3kgLSBpbm5lckdhcCk7XG4gICAgY3R4Lm1vdmVUbyhjeCwgY3kgKyBpbm5lckdhcCk7XG4gICAgY3R4LmxpbmVUbyhjeCwgY3kgKyBvdXRlclRpY2spO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEV5ZXBpZWNlIG9wdGljYWwgdmlnbmV0dGVcbiAgICBjb25zdCB2aWcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCByICogMC43MiwgY3gsIGN5LCByKTtcbiAgICB2aWcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDAsMCwwLDApJyk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLDAsMCwwLjY4KScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB2aWc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEJyYXNzLXNsYXRlIG9wdGljYWwgYmV6ZWwgcmltXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0YXJnZXQgPyAncmdiYSgxNDMsIDIxMSwgMjU1LCAwLjcpJyA6ICdyZ2JhKDEyMCwgMTQ4LCAxODUsIDAuMzgpJztcbiAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoMS41LCB3IC8gMTIwKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmFrZVNrZXRjaCh0YXJnZXQ6IE1lc3NpZXJPYmplY3QgfCBudWxsLCBza3lTZWVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLm9mZkN0eDtcbiAgICBjb25zdCBTID0gdGhpcy5vZmZzY3JlZW4ud2lkdGg7XG4gICAgY29uc3QgY3ggPSBTIC8gMjtcbiAgICBjb25zdCBjeSA9IFMgLyAyO1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgUywgUyk7XG5cbiAgICBpZiAoIXRhcmdldCkge1xuICAgICAgLy8gUXVpZXQgZW1wdHkgc2t5IHN0YXJmaWVsZFxuICAgICAgY29uc3Qgcm5nID0gbXVsYmVycnkzMihza3lTZWVkICogNDA5OSArIDExKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDg7IGkrKykge1xuICAgICAgICBjb25zdCB4ID0gcm5nKCkgKiBTO1xuICAgICAgICBjb25zdCB5ID0gcm5nKCkgKiBTO1xuICAgICAgICBjb25zdCByYWQgPSAwLjUgKyBybmcoKSAqIDEuMTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIxNSwgMjI4LCAyNTAsICR7KDAuMjUgKyBybmcoKSAqIDAuNSkudG9GaXhlZCgyKX0pYDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHgsIHksIHJhZCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHJuZyA9IG11bGJlcnJ5MzIodGFyZ2V0LmlkICogNzkxOSArIDQyKTtcbiAgICBjb25zdCBhbmdsZSA9IChybmcoKSAtIDAuNSkgKiBNYXRoLlBJO1xuICAgIGNvbnN0IHNjYWxlRmFjdG9yID0gTWF0aC5tYXgoMC43MiwgTWF0aC5taW4oMS4xOCwgMC43NiArIE1hdGgubG9nMTAoTWF0aC5tYXgoMiwgdGFyZ2V0LnNpemVBcmNtaW4pKSAqIDAuMjQpKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuXG4gICAgc3dpdGNoICh0YXJnZXQuc2tldGNoU3R5bGUpIHtcbiAgICAgIGNhc2UgJ3NwaXJhbF9ncmFuZCc6XG4gICAgICBjYXNlICdzcGlyYWxfdGlsdGVkJzpcbiAgICAgIGNhc2UgJ3NwaXJhbF9iYXJyZWQnOlxuICAgICAgY2FzZSAnaW50ZXJhY3RpbmdfcGFpcic6XG4gICAgICAgIHRoaXMuZHJhd1NwaXJhbEdhbGF4eShjdHgsIFMgKiAwLjM4ICogc2NhbGVGYWN0b3IsIHRhcmdldC5za2V0Y2hTdHlsZSwgYW5nbGUsIHJuZyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnc3BpcmFsX2VkZ2UnOlxuICAgICAgICB0aGlzLmRyYXdFZGdlR2FsYXh5KGN0eCwgUyAqIDAuNDIgKiBzY2FsZUZhY3RvciwgYW5nbGUsIHJuZyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnZWxsaXB0aWNhbCc6XG4gICAgICAgIHRoaXMuZHJhd0VsbGlwdGljYWxHYWxheHkoY3R4LCBTICogMC4zICogc2NhbGVGYWN0b3IsIGFuZ2xlLCBybmcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2RpZmZ1c2Vfb3Jpb24nOlxuICAgICAgICB0aGlzLmRyYXdPcmlvbk5lYnVsYShjdHgsIFMgKiAwLjQyLCBybmcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2RpZmZ1c2Vfd2lzcHMnOlxuICAgICAgY2FzZSAndHJpZmlkX2xhbmVzJzpcbiAgICAgICAgdGhpcy5kcmF3RGlmZnVzZU5lYnVsYShjdHgsIFMgKiAwLjM4ICogc2NhbGVGYWN0b3IsIHRhcmdldC5za2V0Y2hTdHlsZSA9PT0gJ3RyaWZpZF9sYW5lcycsIHJuZyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAncmluZ19uZWJ1bGEnOlxuICAgICAgICB0aGlzLmRyYXdSaW5nTmVidWxhKGN0eCwgUyAqIDAuMjQsIGFuZ2xlLCBybmcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2R1bWJiZWxsX25lYnVsYSc6XG4gICAgICAgIHRoaXMuZHJhd0R1bWJiZWxsTmVidWxhKGN0eCwgUyAqIDAuMzEsIGFuZ2xlLCBybmcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ2NyYWJfZmlsYW1lbnRzJzpcbiAgICAgICAgdGhpcy5kcmF3Q3JhYk5lYnVsYShjdHgsIFMgKiAwLjMyLCBhbmdsZSwgcm5nKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdvd2xfbmVidWxhJzpcbiAgICAgICAgdGhpcy5kcmF3T3dsTmVidWxhKGN0eCwgUyAqIDAuMjgsIHJuZyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnZ2xvYnVsYXJfZGVuc2UnOlxuICAgICAgY2FzZSAnZ2xvYnVsYXJfbG9vc2UnOlxuICAgICAgICB0aGlzLmRyYXdHbG9idWxhckNsdXN0ZXIoY3R4LCBTICogMC4zNCAqIHNjYWxlRmFjdG9yLCB0YXJnZXQuc2tldGNoU3R5bGUgPT09ICdnbG9idWxhcl9kZW5zZScsIHJuZyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgY2FzZSAnb3Blbl9wbGVpYWRlcyc6XG4gICAgICAgIHRoaXMuZHJhd09wZW5DbHVzdGVyKGN0eCwgUyAqIDAuMzksIDE0LCB0cnVlLCBybmcpO1xuICAgICAgICBicmVhaztcbiAgICAgIGNhc2UgJ29wZW5fcmljaCc6XG4gICAgICAgIHRoaXMuZHJhd09wZW5DbHVzdGVyKGN0eCwgUyAqIDAuMzgsIDQ2LCBmYWxzZSwgcm5nKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdvcGVuX3NwYXJzZSc6XG4gICAgICAgIHRoaXMuZHJhd09wZW5DbHVzdGVyKGN0eCwgUyAqIDAuMzQsIDE4LCBmYWxzZSwgcm5nKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICBjYXNlICdkb3VibGVfc3Rhcic6XG4gICAgICAgIHRoaXMuZHJhd0RvdWJsZVN0YXIoY3R4LCBTICogMC4xNiwgYW5nbGUpO1xuICAgICAgICBicmVhaztcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3BpcmFsR2FsYXh5KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJhZGl1czogbnVtYmVyLFxuICAgIHN0eWxlOiBzdHJpbmcsXG4gICAgYW5nbGU6IG51bWJlcixcbiAgICBybmc6ICgpID0+IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCB0aWx0ID0gc3R5bGUgPT09ICdzcGlyYWxfdGlsdGVkJyA/IDAuNDIgOiBzdHlsZSA9PT0gJ3NwaXJhbF9iYXJyZWQnID8gMC43MiA6IDAuODY7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgucm90YXRlKGFuZ2xlKTtcbiAgICBjdHguc2NhbGUoMSwgdGlsdCk7XG5cbiAgICAvLyBPdXRlciBnYWxhY3RpYyBoYWxvXG4gICAgY29uc3QgaGFsbyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCAyLCAwLCAwLCByYWRpdXMgKiAxLjE1KTtcbiAgICBoYWxvLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDUsIDI1MCwgMjU1LCAwLjkyKScpO1xuICAgIGhhbG8uYWRkQ29sb3JTdG9wKDAuMiwgJ3JnYmEoMjEwLCAyMjgsIDI0OCwgMC41NSknKTtcbiAgICBoYWxvLmFkZENvbG9yU3RvcCgwLjU1LCAncmdiYSgxNzAsIDE5OCwgMjMwLCAwLjE4KScpO1xuICAgIGhhbG8uYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE1MCwgMTgwLCAyMjAsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGhhbG87XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgcmFkaXVzICogMS4xNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDZW50cmFsIGJhciBmb3IgYmFycmVkIHNwaXJhbHNcbiAgICBpZiAoc3R5bGUgPT09ICdzcGlyYWxfYmFycmVkJykge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjM1LCAyNDQsIDI1NSwgMC41NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHJhZGl1cyAqIDAuMTY7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKC1yYWRpdXMgKiAwLjM1LCAwKTtcbiAgICAgIGN0eC5saW5lVG8ocmFkaXVzICogMC4zNSwgMCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gTG9nYXJpdGhtaWMgc3BpcmFsIGFybXMgd2l0aCBzdGlwcGxlZCBwZW5jaWwtc2tldGNoIGtub3RzXG4gICAgY29uc3QgYXJtcyA9IHN0eWxlID09PSAnc3BpcmFsX2dyYW5kJyB8fCBzdHlsZSA9PT0gJ2ludGVyYWN0aW5nX3BhaXInID8gMiA6IDIgKyBNYXRoLmZsb29yKHJuZygpICogMik7XG4gICAgZm9yIChsZXQgYSA9IDA7IGEgPCBhcm1zOyBhKyspIHtcbiAgICAgIGNvbnN0IGJhc2VUaGV0YSA9IChhICogTWF0aC5QSSAqIDIpIC8gYXJtcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODU7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gaSAvIDg0O1xuICAgICAgICBjb25zdCB0aGV0YSA9IGJhc2VUaGV0YSArIHQgKiBNYXRoLlBJICogMi4xNTtcbiAgICAgICAgY29uc3QgciA9IHJhZGl1cyAqICgwLjEgKyB0ICogMC45Mik7XG4gICAgICAgIGNvbnN0IHNwcmVhZCA9ICgxIC0gdCAqIDAuMzUpICogcmFkaXVzICogMC4wOTU7XG4gICAgICAgIGNvbnN0IHggPSBNYXRoLmNvcyh0aGV0YSkgKiByICsgKHJuZygpIC0gMC41KSAqIHNwcmVhZDtcbiAgICAgICAgY29uc3QgeSA9IE1hdGguc2luKHRoZXRhKSAqIHIgKyAocm5nKCkgLSAwLjUpICogc3ByZWFkO1xuICAgICAgICBjb25zdCBrbm90UiA9ICgxLjUgKyBybmcoKSAqIDUuMikgKiAoMSAtIHQgKiAwLjQ1KTtcbiAgICAgICAgY29uc3QgYWxwaGEgPSAoMC4xNiArIHJuZygpICogMC4yMikgKiAoMSAtIHQgKiAwLjY1KTtcblxuICAgICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHgsIHksIDAsIHgsIHksIGtub3RSICogMS45KTtcbiAgICAgICAgZy5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjM1LCAyNDQsIDI1NSwgJHthbHBoYS50b0ZpeGVkKDMpfSlgKTtcbiAgICAgICAgZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjAwLCAyMjAsIDI0NSwgMCknKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyh4LCB5LCBrbm90UiAqIDEuOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENvbXBhbmlvbiBnYWxheHkgKFdoaXJscG9vbCBNNTEhKVxuICAgIGlmIChzdHlsZSA9PT0gJ2ludGVyYWN0aW5nX3BhaXInKSB7XG4gICAgICBjb25zdCBjeDIgPSByYWRpdXMgKiAwLjk1O1xuICAgICAgY29uc3QgY3kyID0gLXJhZGl1cyAqIDAuMzg7XG4gICAgICBjb25zdCBnMiA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeDIsIGN5MiwgMSwgY3gyLCBjeTIsIHJhZGl1cyAqIDAuMzQpO1xuICAgICAgZzIuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0OCwgMjUyLCAyNTUsIDAuOSknKTtcbiAgICAgIGcyLmFkZENvbG9yU3RvcCgwLjQ1LCAncmdiYSgyMDUsIDIyNSwgMjQ1LCAwLjM1KScpO1xuICAgICAgZzIuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE4MCwgMjAwLCAyMzAsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZzI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4MiwgY3kyLCByYWRpdXMgKiAwLjM0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIEJyaWdodCBudWNsZXVzXG4gICAgY29uc3QgY29yZSA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCAwLCAwLCAwLCByYWRpdXMgKiAwLjI0KTtcbiAgICBjb3JlLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjk4KScpO1xuICAgIGNvcmUuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoMjI1LCAyMzgsIDI1NSwgMC41NSknKTtcbiAgICBjb3JlLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyMDAsIDIyMCwgMjQ1LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBjb3JlO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHJhZGl1cyAqIDAuMjQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0VkZ2VHYWxheHkoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgYW5nbGU6IG51bWJlcixcbiAgICBybmc6ICgpID0+IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5yb3RhdGUoYW5nbGUpO1xuXG4gICAgLy8gQ2VudHJhbCBsdW1pbm91cyBidWxnZVxuICAgIGNvbnN0IGJ1bGdlID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIDAsIDEsIDAsIDAsIHJhZGl1cyAqIDAuNDUpO1xuICAgIGJ1bGdlLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTIsIDI1NCwgMjU1LCAwLjk1KScpO1xuICAgIGJ1bGdlLmFkZENvbG9yU3RvcCgwLjQsICdyZ2JhKDIxNSwgMjMyLCAyNTAsIDAuNDUpJyk7XG4gICAgYnVsZ2UuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE3MCwgMTk1LCAyMjUsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJ1bGdlO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHJhZGl1cyAqIDAuNDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gRWxvbmdhdGVkIGRpc2tcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSgxLCAwLjE2KTtcbiAgICBjb25zdCBkaXNrID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIDAsIDIsIDAsIDAsIHJhZGl1cyk7XG4gICAgZGlzay5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjUwLCAyNTMsIDI1NSwgMC45NSknKTtcbiAgICBkaXNrLmFkZENvbG9yU3RvcCgwLjU1LCAncmdiYSgyMDgsIDIyNiwgMjQ1LCAwLjQyKScpO1xuICAgIGRpc2suYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE4MCwgMjAwLCAyMzAsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGRpc2s7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQ3Jpc3AgZGFyayBlcXVhdG9yaWFsIGR1c3QgbGFuZSAoU29tYnJlcm8gLyBDaWdhciAvIFNwaW5kbGUgc2lnbmF0dXJlISlcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg4LCAxMiwgMjIsIDAuNzgpJztcbiAgICBjdHgubGluZVdpZHRoID0gcmFkaXVzICogMC4wNTU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oLXJhZGl1cyAqIDAuODgsIHJhZGl1cyAqIDAuMDIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDAsIHJhZGl1cyAqIDAuMDYsIHJhZGl1cyAqIDAuODgsIHJhZGl1cyAqIDAuMDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN1YnRsZSBjaGFyY29hbCBncmFpbiBtb3R0bGluZyBhbG9uZyBkaXNrXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzMDsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gKHJuZygpIC0gMC41KSAqIHJhZGl1cyAqIDEuNTtcbiAgICAgIGNvbnN0IHkgPSAocm5nKCkgLSAwLjUpICogcmFkaXVzICogMC4xNDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyMzUsIDI0NCwgMjU1LCAkeygwLjA4ICsgcm5nKCkgKiAwLjE0KS50b0ZpeGVkKDIpfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCAyICsgcm5nKCkgKiA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RWxsaXB0aWNhbEdhbGF4eShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByYWRpdXM6IG51bWJlcixcbiAgICBhbmdsZTogbnVtYmVyLFxuICAgIHJuZzogKCkgPT4gbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnJvdGF0ZShhbmdsZSk7XG4gICAgY3R4LnNjYWxlKDEsIDAuNjUgKyBybmcoKSAqIDAuMjgpO1xuICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMCwgMCwgMSwgMCwgMCwgcmFkaXVzKTtcbiAgICBnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjk2KScpO1xuICAgIGcuYWRkQ29sb3JTdG9wKDAuMjIsICdyZ2JhKDIzMCwgMjQwLCAyNTIsIDAuNjgpJyk7XG4gICAgZy5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoMTkwLCAyMTIsIDIzOCwgMC4yNSknKTtcbiAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNjAsIDE4NSwgMjIwLCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd09yaW9uTmVidWxhKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByYWRpdXM6IG51bWJlciwgcm5nOiAoKSA9PiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBTd2VlcGluZyBsdW1pbm91cyBiYXQtd2luZyBhcmNzIG9mIE00MlxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNTU7IGkrKykge1xuICAgICAgY29uc3QgdCA9IChybmcoKSAtIDAuNSkgKiBNYXRoLlBJICogMS40O1xuICAgICAgY29uc3Qgd2luZ1IgPSByYWRpdXMgKiAoMC4yNSArIHJuZygpICogMC42NSk7XG4gICAgICBjb25zdCB4ID0gTWF0aC5zaW4odCkgKiB3aW5nUiAqIDEuMTU7XG4gICAgICBjb25zdCB5ID0gTWF0aC5jb3ModCkgKiB3aW5nUiAqIDAuNTUgLSByYWRpdXMgKiAwLjEyICsgKHJuZygpIC0gMC41KSAqIDI0O1xuICAgICAgY29uc3QgcHVmZlIgPSAxNCArIHJuZygpICogMjg7XG4gICAgICBjb25zdCBhbHBoYSA9IDAuMDggKyBybmcoKSAqIDAuMTI7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHgsIHksIDEsIHgsIHksIHB1ZmZSKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDIyNSwgMjQyLCAyNTUsICR7YWxwaGEudG9GaXhlZCgzKX0pYCk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNzAsIDIwNSwgMjQwLCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHksIHB1ZmZSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIEJyaWdodCBIdXlnZW5zIGNvcmUgcmVnaW9uXG4gICAgY29uc3QgY29yZSA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAtNCwgMiwgMCwgLTQsIHJhZGl1cyAqIDAuNDUpO1xuICAgIGNvcmUuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1MCwgMjU0LCAyNTUsIDAuODUpJyk7XG4gICAgY29yZS5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMjA1LCAyMzAsIDI1MiwgMC4zNSknKTtcbiAgICBjb3JlLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNjAsIDE5NSwgMjM1LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBjb3JlO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIC00LCByYWRpdXMgKiAwLjQ1LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIERhcmsgXCJGaXNoJ3MgTW91dGhcIiBkdXN0IG5vdGNoXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDgsIDEyLCAyMiwgMC43MiknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHJhZGl1cyAqIDAuMTQsIC1yYWRpdXMgKiAwLjE1KTtcbiAgICBjdHgubGluZVRvKHJhZGl1cyAqIDAuNjUsIC1yYWRpdXMgKiAwLjQ4KTtcbiAgICBjdHgubGluZVRvKHJhZGl1cyAqIDAuNDUsIC1yYWRpdXMgKiAwLjAyKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFRoZSA0IFRyYXBleml1bSBiYWJ5IHN0YXJzIGF0IHRoZSBoZWFydCBvZiBPcmlvblxuICAgIGNvbnN0IHRyYXAgPSBbXG4gICAgICBbLTQsIC0zXSxcbiAgICAgIFs0LCAtNV0sXG4gICAgICBbMiwgM10sXG4gICAgICBbLTUsIDRdLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBbdHgsIHR5XSBvZiB0cmFwKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh0eCwgdHksIDEuOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdEaWZmdXNlTmVidWxhKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJhZGl1czogbnVtYmVyLFxuICAgIHRyaWZpZDogYm9vbGVhbixcbiAgICBybmc6ICgpID0+IG51bWJlclxuICApOiB2b2lkIHtcbiAgICAvLyBMYXllcmVkIGNsb3VkeSBnYXMgd2lzcHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY1OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IHJuZygpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5zcXJ0KHJuZygpKSAqIHJhZGl1cyAqIDAuNzI7XG4gICAgICBjb25zdCB4ID0gTWF0aC5jb3MoYW5nKSAqIGRpc3Q7XG4gICAgICBjb25zdCB5ID0gTWF0aC5zaW4oYW5nKSAqIGRpc3Q7XG4gICAgICBjb25zdCBwdWZmUiA9IDEyICsgcm5nKCkgKiAzMDtcbiAgICAgIGNvbnN0IGFscGhhID0gMC4wNyArIHJuZygpICogMC4xMTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoeCwgeSwgMCwgeCwgeSwgcHVmZlIpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjI1LCAyMzgsIDI1NSwgJHthbHBoYS50b0ZpeGVkKDMpfSlgKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE3MCwgMTk4LCAyMzUsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgcHVmZlIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gRGFyayBkdXN0IGxhbmVzICh0aHJlZS13YXkgZm9yIFRyaWZpZCBNMjAsIGRpYWdvbmFsIGZvciBMYWdvb24vb3RoZXJzKVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDgsIDEyLCAyMiwgMC43KSc7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGlmICh0cmlmaWQpIHtcbiAgICAgIGN0eC5saW5lV2lkdGggPSA3O1xuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCAzOyBrKyspIHtcbiAgICAgICAgY29uc3QgYSA9IChrICogTWF0aC5QSSAqIDIpIC8gMyArIDAuMztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgICBjdHgubGluZVRvKE1hdGguY29zKGEpICogcmFkaXVzICogMC44NSwgTWF0aC5zaW4oYSkgKiByYWRpdXMgKiAwLjg1KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjdHgubGluZVdpZHRoID0gNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oLXJhZGl1cyAqIDAuNjUsIC1yYWRpdXMgKiAwLjI1KTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDAsIHJhZGl1cyAqIDAuMDgsIHJhZGl1cyAqIDAuNywgcmFkaXVzICogMC4zKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBFbWJlZGRlZCB5b3VuZyBzdGFyc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgOTsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gKHJuZygpIC0gMC41KSAqIHJhZGl1cyAqIDEuMTtcbiAgICAgIGNvbnN0IHkgPSAocm5nKCkgLSAwLjUpICogcmFkaXVzICogMS4xO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuOSknO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCAxLjMgKyBybmcoKSAqIDEuMSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdSaW5nTmVidWxhKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJhZGl1czogbnVtYmVyLFxuICAgIGFuZ2xlOiBudW1iZXIsXG4gICAgcm5nOiAoKSA9PiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgucm90YXRlKGFuZ2xlKTtcbiAgICBjdHguc2NhbGUoMSwgMC43OCk7XG5cbiAgICAvLyBPdXRlciBsdW1pbm91cyBzbW9rZSByaW5nXG4gICAgY29uc3QgcmluZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCByYWRpdXMgKiAwLjMyLCAwLCAwLCByYWRpdXMpO1xuICAgIHJpbmcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE4MCwgMjEwLCAyNDAsIDAuMTQpJyk7XG4gICAgcmluZy5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMjEwLCAyMzIsIDI1MiwgMC4zMiknKTtcbiAgICByaW5nLmFkZENvbG9yU3RvcCgwLjcsICdyZ2JhKDI0NSwgMjUyLCAyNTUsIDAuOTIpJyk7XG4gICAgcmluZy5hZGRDb2xvclN0b3AoMC44NiwgJ3JnYmEoMjA1LCAyMjgsIDI1MCwgMC40MiknKTtcbiAgICByaW5nLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNjAsIDE5NSwgMjM1LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSByaW5nO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDAsIDAsIHJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBTdWJ0bGUgd2lzcHkga25vdHMgYWxvbmcgdGhlIHJpbmcgcGVyaW1ldGVyXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKGkgLyAyNCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHggPSBNYXRoLmNvcyhhKSAqIHJhZGl1cyAqIDAuNzI7XG4gICAgICBjb25zdCB5ID0gTWF0aC5zaW4oYSkgKiByYWRpdXMgKiAwLjcyO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgMjU1LCAyNTUsICR7KDAuMDggKyBybmcoKSAqIDAuMTQpLnRvRml4ZWQoMil9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHksIDQgKyBybmcoKSAqIDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gRmFpbnQgY2VudHJhbCB3aGl0ZSBkd2FyZiBzdGFyXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuNzUpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCAxLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0R1bWJiZWxsTmVidWxhKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJhZGl1czogbnVtYmVyLFxuICAgIGFuZ2xlOiBudW1iZXIsXG4gICAgcm5nOiAoKSA9PiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgucm90YXRlKGFuZ2xlKTtcblxuICAgIC8vIEZhaW50IHNwaGVyaWNhbCBvdXRlciBlbnZlbG9wZVxuICAgIGNvbnN0IGVudiA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCA0LCAwLCAwLCByYWRpdXMgKiAwLjk1KTtcbiAgICBlbnYuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDIxNSwgMjM0LCAyNTIsIDAuMzUpJyk7XG4gICAgZW52LmFkZENvbG9yU3RvcCgwLjcsICdyZ2JhKDE4MCwgMjEwLCAyNDAsIDAuMTYpJyk7XG4gICAgZW52LmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNTAsIDE4NSwgMjI1LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBlbnY7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgcmFkaXVzICogMC45NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBUd2luIGJyaWdodCBob3VyZ2xhc3MgLyBhcHBsZS1jb3JlIGxvYmVzXG4gICAgZm9yIChjb25zdCBzaWRlIG9mIFstMSwgMV0pIHtcbiAgICAgIGNvbnN0IGx4ID0gc2lkZSAqIHJhZGl1cyAqIDAuMzQ7XG4gICAgICBjb25zdCBsb2JlID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGx4LCAwLCAyLCBseCwgMCwgcmFkaXVzICogMC41Nik7XG4gICAgICBsb2JlLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDgsIDI1MywgMjU1LCAwLjgyKScpO1xuICAgICAgbG9iZS5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoMjEwLCAyMzAsIDI1MCwgMC4zNCknKTtcbiAgICAgIGxvYmUuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE4MCwgMjA1LCAyMzUsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gbG9iZTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKGx4LCAwLCByYWRpdXMgKiAwLjQyLCByYWRpdXMgKiAwLjYyLCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIEZpbmUgZ2FzIHRleHR1cmVcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDIwOyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSAocm5nKCkgLSAwLjUpICogcmFkaXVzICogMS4xO1xuICAgICAgY29uc3QgeSA9IChybmcoKSAtIDAuNSkgKiByYWRpdXMgKiAxLjA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjQwLCAyNDgsIDI1NSwgJHsoMC4wNiArIHJuZygpICogMC4xKS50b0ZpeGVkKDIpfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCA1ICsgcm5nKCkgKiA3LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDcmFiTmVidWxhKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJhZGl1czogbnVtYmVyLFxuICAgIGFuZ2xlOiBudW1iZXIsXG4gICAgcm5nOiAoKSA9PiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgucm90YXRlKGFuZ2xlKTtcbiAgICBjdHguc2NhbGUoMS4xNSwgMC43Nik7XG5cbiAgICAvLyBTeW5jaHJvdHJvbiBnbG93aW5nIG92YWwgY29yZVxuICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMCwgMCwgMiwgMCwgMCwgcmFkaXVzKTtcbiAgICBnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDIsIDI0OSwgMjU1LCAwLjcyKScpO1xuICAgIGcuYWRkQ29sb3JTdG9wKDAuNTUsICdyZ2JhKDE5NSwgMjIwLCAyNDUsIDAuMzIpJyk7XG4gICAgZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTYwLCAxOTAsIDIzMCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gVGFuZ2xlZCBzdXBlcm5vdmEgd2ViIGZpbGFtZW50c1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NSwgMjUyLCAyNTUsIDAuNDIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS40O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjY7IGkrKykge1xuICAgICAgY29uc3QgYTEgPSBybmcoKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgcjEgPSBybmcoKSAqIHJhZGl1cyAqIDAuMzU7XG4gICAgICBjb25zdCBhMiA9IGExICsgKHJuZygpIC0gMC41KSAqIDEuMTtcbiAgICAgIGNvbnN0IHIyID0gcmFkaXVzICogKDAuNTUgKyBybmcoKSAqIDAuNDIpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhNYXRoLmNvcyhhMSkgKiByMSwgTWF0aC5zaW4oYTEpICogcjEpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oXG4gICAgICAgIE1hdGguY29zKChhMSArIGEyKSAvIDIpICogcjIgKiAwLjY1ICsgKHJuZygpIC0gMC41KSAqIDE0LFxuICAgICAgICBNYXRoLnNpbigoYTEgKyBhMikgLyAyKSAqIHIyICogMC42NSArIChybmcoKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgTWF0aC5jb3MoYTIpICogcjIsXG4gICAgICAgIE1hdGguc2luKGEyKSAqIHIyXG4gICAgICApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3T3dsTmVidWxhKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCByYWRpdXM6IG51bWJlciwgcm5nOiAoKSA9PiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIDAsIDIsIDAsIDAsIHJhZGl1cyk7XG4gICAgZy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjI1LCAyNDAsIDI1MiwgMC42OCknKTtcbiAgICBnLmFkZENvbG9yU3RvcCgwLjc2LCAncmdiYSgyMDAsIDIyNSwgMjQ1LCAwLjQ4KScpO1xuICAgIGcuYWRkQ29sb3JTdG9wKDAuOTIsICdyZ2JhKDE4MCwgMjA4LCAyMzgsIDAuMTQpJyk7XG4gICAgZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTYwLCAxOTAsIDIyNSwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYygwLCAwLCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gVHdvIHN1YnRsZSBkYXJrIFwib3dsIGV5ZXNcIlxuICAgIGZvciAoY29uc3Qgc2lkZSBvZiBbLTEsIDFdKSB7XG4gICAgICBjb25zdCBleCA9IHNpZGUgKiByYWRpdXMgKiAwLjMzO1xuICAgICAgY29uc3QgZXkgPSAtcmFkaXVzICogMC4wOCArIChybmcoKSAtIDAuNSkgKiA0O1xuICAgICAgY29uc3QgZXllID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGV4LCBleSwgMSwgZXgsIGV5LCByYWRpdXMgKiAwLjI1KTtcbiAgICAgIGV5ZS5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTAsIDE2LCAyOCwgMC43MiknKTtcbiAgICAgIGV5ZS5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTAsIDE2LCAyOCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBleWU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGV4LCBleSwgcmFkaXVzICogMC4yNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdHbG9idWxhckNsdXN0ZXIoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgZGVuc2U6IGJvb2xlYW4sXG4gICAgcm5nOiAoKSA9PiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgLy8gVW5yZXNvbHZlZCBjb3JlIGdsb3dcbiAgICBjb25zdCBjb3JlID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIDAsIDEsIDAsIDAsIHJhZGl1cyAqIChkZW5zZSA/IDAuNzggOiAwLjY4KSk7XG4gICAgY29yZS5hZGRDb2xvclN0b3AoMCwgZGVuc2UgPyAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjk2KScgOiAncmdiYSgyNDIsIDI0OCwgMjU1LCAwLjc1KScpO1xuICAgIGNvcmUuYWRkQ29sb3JTdG9wKDAuMjgsIGRlbnNlID8gJ3JnYmEoMjI1LCAyMzgsIDI1MiwgMC41OCknIDogJ3JnYmEoMjA1LCAyMjUsIDI0NSwgMC4zNiknKTtcbiAgICBjb3JlLmFkZENvbG9yU3RvcCgwLjY1LCAncmdiYSgxODAsIDIwNSwgMjM1LCAwLjEyKScpO1xuICAgIGNvcmUuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDE1MCwgMTgwLCAyMjAsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvcmU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgcmFkaXVzICogMC44NSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBIdW5kcmVkcyBvZiBnbGl0dGVyaW5nIHJlc29sdmVkIHN0YXJzIGZvbGxvd2luZyBjb25jZW50cmF0ZWQgcmFkaWFsIGRlbnNpdHlcbiAgICBjb25zdCBjb3VudCA9IGRlbnNlID8gMjQwIDogMTUwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gcm5nKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIC8vIFBvd2VyIGRpc3RyaWJ1dGlvbiBjb25jZW50cmF0ZXMgc3RhcnMgc2hhcnBseSBuZWFyIGNvcmVcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLnBvdyhybmcoKSwgZGVuc2UgPyAyLjEgOiAxLjQ1KSAqIHJhZGl1cyAqIDEuMTtcbiAgICAgIGNvbnN0IHggPSBNYXRoLmNvcyhhbmcpICogZGlzdDtcbiAgICAgIGNvbnN0IHkgPSBNYXRoLnNpbihhbmcpICogZGlzdDtcbiAgICAgIGNvbnN0IHJTdGFyID0gMC42NSArIHJuZygpICogMS4yNTtcbiAgICAgIGNvbnN0IGFscGhhID0gMC40NSArIHJuZygpICogMC41NTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNDIsIDI0OCwgMjU1LCAke2FscGhhLnRvRml4ZWQoMil9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHksIHJTdGFyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd09wZW5DbHVzdGVyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHJhZGl1czogbnVtYmVyLFxuICAgIGNvdW50OiBudW1iZXIsXG4gICAgd2l0aFJlZmxlY3Rpb25OZWJ1bGE6IGJvb2xlYW4sXG4gICAgcm5nOiAoKSA9PiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSBybmcoKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGgucG93KHJuZygpLCAwLjcyKSAqIHJhZGl1cztcbiAgICAgIGNvbnN0IHggPSBNYXRoLmNvcyhhbmcpICogZGlzdDtcbiAgICAgIGNvbnN0IHkgPSBNYXRoLnNpbihhbmcpICogZGlzdDtcbiAgICAgIGNvbnN0IGJyaWdodCA9IGkgPCAod2l0aFJlZmxlY3Rpb25OZWJ1bGEgPyA3IDogNik7XG4gICAgICBjb25zdCBzdGFyUiA9IGJyaWdodCA/IDIuMSArIHJuZygpICogMS41IDogMC44ICsgcm5nKCkgKiAxLjM7XG5cbiAgICAgIC8vIFBsZWlhZGVzIGRlbGljYXRlIHJlZmxlY3Rpb24gaGFsbyBhcm91bmQgdGhlIFNldmVuIFNpc3RlcnNcbiAgICAgIGlmICh3aXRoUmVmbGVjdGlvbk5lYnVsYSAmJiBicmlnaHQpIHtcbiAgICAgICAgY29uc3QgcmVmbCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh4LCB5LCAxLCB4LCB5LCAyNCArIHJuZygpICogMTYpO1xuICAgICAgICByZWZsLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyMDAsIDIyOCwgMjU1LCAwLjM0KScpO1xuICAgICAgICByZWZsLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxNjAsIDIwMCwgMjQ1LCAwKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gcmVmbDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHgsIHksIDQwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNvZnQgc3RhciBoYWxvXG4gICAgICBjb25zdCBoYWxvID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHgsIHksIDAuNSwgeCwgeSwgc3RhclIgKiAzLjQpO1xuICAgICAgaGFsby5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC45OCknKTtcbiAgICAgIGhhbG8uYWRkQ29sb3JTdG9wKDAuMzUsICdyZ2JhKDIyMCwgMjM4LCAyNTUsIDAuNDUpJyk7XG4gICAgICBoYWxvLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxODAsIDIxMCwgMjQ1LCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGhhbG87XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHksIHN0YXJSICogMy40LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBTdWJ0bGUgZGlmZnJhY3Rpb24gc3Bpa2VzIG9uIGJyaWdodGVzdCBjbHVzdGVyIGpld2Vsc1xuICAgICAgaWYgKGJyaWdodCkge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMzUsIDI0NSwgMjU1LCAwLjU1KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAwLjk7XG4gICAgICAgIGNvbnN0IHNwID0gc3RhclIgKiA0LjI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyh4IC0gc3AsIHkpO1xuICAgICAgICBjdHgubGluZVRvKHggKyBzcCwgeSk7XG4gICAgICAgIGN0eC5tb3ZlVG8oeCwgeSAtIHNwKTtcbiAgICAgICAgY3R4LmxpbmVUbyh4LCB5ICsgc3ApO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RG91YmxlU3RhcihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2VwOiBudW1iZXIsIGFuZ2xlOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkeCA9IE1hdGguY29zKGFuZ2xlKSAqIHNlcCAqIDAuNTtcbiAgICBjb25zdCBkeSA9IE1hdGguc2luKGFuZ2xlKSAqIHNlcCAqIDAuNTtcbiAgICBmb3IgKGNvbnN0IFt4LCB5LCByXSBvZiBbXG4gICAgICBbLWR4LCAtZHksIDMuMl0sXG4gICAgICBbZHgsIGR5LCAyLjddLFxuICAgIF0pIHtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoeCwgeSwgMC41LCB4LCB5LCByICogNC41KTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDEpJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLjM1LCAncmdiYSgyMjUsIDI0MCwgMjU1LCAwLjUpJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxODAsIDIxMCwgMjQ1LCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHksIHIgKiA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICB9XG59XG4iLCAiZXhwb3J0IGludGVyZmFjZSBTdGFyRW50cnkge1xuICBuYW1lPzogc3RyaW5nO1xuICByYTogbnVtYmVyOyAvLyBob3Vyc1xuICBkZWM6IG51bWJlcjsgLy8gZGVncmVlc1xuICBtYWc6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZzsgLy8gc3VidGxlIHNwZWN0cmFsIHRpbnRcbn1cblxuZXhwb3J0IGludGVyZmFjZSBDb25zdGVsbGF0aW9uRGVmIHtcbiAgbmFtZTogc3RyaW5nO1xuICBjb2RlOiBzdHJpbmc7XG4gIGxhYmVsUmE6IG51bWJlcjtcbiAgbGFiZWxEZWM6IG51bWJlcjtcbiAgbGluZXM6IEFycmF5PFtbbnVtYmVyLCBudW1iZXJdLCBbbnVtYmVyLCBudW1iZXJdXT47IC8vIFtyYSwgZGVjXSBwYWlyc1xufVxuXG4vLyBOb3RhYmxlIGJyaWdodCBzdGFycyBhY3Jvc3MgdGhlIG5vcnRoZXJuICYgZXF1YXRvcmlhbCBNZXNzaWVyIHNreVxuZXhwb3J0IGNvbnN0IEJSSUdIVF9TVEFSUzogU3RhckVudHJ5W10gPSBbXG4gIC8vIE9yaW9uXG4gIHsgbmFtZTogJ0JldGVsZ2V1c2UnLCByYTogNS45MiwgZGVjOiA3LjQxLCBtYWc6IDAuNCwgY29sb3I6ICcjZmZkNGEzJyB9LFxuICB7IG5hbWU6ICdSaWdlbCcsIHJhOiA1LjI0LCBkZWM6IC04LjIsIG1hZzogMC4xLCBjb2xvcjogJyNjZmU0ZmYnIH0sXG4gIHsgbmFtZTogJ0JlbGxhdHJpeCcsIHJhOiA1LjQyLCBkZWM6IDYuMzUsIG1hZzogMS42LCBjb2xvcjogJyNkYmVhZmYnIH0sXG4gIHsgbmFtZTogJ1NhaXBoJywgcmE6IDUuOCwgZGVjOiAtOS42NywgbWFnOiAyLjEsIGNvbG9yOiAnI2RjZWFmZicgfSxcbiAgeyByYTogNS41MywgZGVjOiAtMC4zLCBtYWc6IDIuMiwgY29sb3I6ICcjZTZmMGZmJyB9LCAvLyBNaW50YWthXG4gIHsgcmE6IDUuNiwgZGVjOiAtMS4yLCBtYWc6IDEuNywgY29sb3I6ICcjZTZmMGZmJyB9LCAvLyBBbG5pbGFtXG4gIHsgcmE6IDUuNjgsIGRlYzogLTEuOTQsIG1hZzogMS43LCBjb2xvcjogJyNlNmYwZmYnIH0sIC8vIEFsbml0YWtcblxuICAvLyBDYW5pcyBNYWpvciAmIE1pbm9yXG4gIHsgbmFtZTogJ1Npcml1cycsIHJhOiA2Ljc1LCBkZWM6IC0xNi43MiwgbWFnOiAtMS40LCBjb2xvcjogJyNkOGVjZmYnIH0sXG4gIHsgbmFtZTogJ1Byb2N5b24nLCByYTogNy42NSwgZGVjOiA1LjIyLCBtYWc6IDAuNCwgY29sb3I6ICcjZmZmNGRjJyB9LFxuXG4gIC8vIFRhdXJ1cyAmIEF1cmlnYVxuICB7IG5hbWU6ICdBbGRlYmFyYW4nLCByYTogNC42LCBkZWM6IDE2LjUxLCBtYWc6IDAuOSwgY29sb3I6ICcjZmZjY2EwJyB9LFxuICB7IG5hbWU6ICdFbG5hdGgnLCByYTogNS40NCwgZGVjOiAyOC42MSwgbWFnOiAxLjcsIGNvbG9yOiAnI2RjZWNmZicgfSxcbiAgeyBuYW1lOiAnQ2FwZWxsYScsIHJhOiA1LjI4LCBkZWM6IDQ2LjAsIG1hZzogMC4xLCBjb2xvcjogJyNmZmYzYzQnIH0sXG5cbiAgLy8gR2VtaW5pXG4gIHsgbmFtZTogJ0Nhc3RvcicsIHJhOiA3LjU4LCBkZWM6IDMxLjg5LCBtYWc6IDEuNiwgY29sb3I6ICcjZThmMWZmJyB9LFxuICB7IG5hbWU6ICdQb2xsdXgnLCByYTogNy43NSwgZGVjOiAyOC4wMywgbWFnOiAxLjEsIGNvbG9yOiAnI2ZmZTFiNScgfSxcblxuICAvLyBMZW9cbiAgeyBuYW1lOiAnUmVndWx1cycsIHJhOiAxMC4xNCwgZGVjOiAxMS45NywgbWFnOiAxLjQsIGNvbG9yOiAnI2RjZWNmZicgfSxcbiAgeyBuYW1lOiAnRGVuZWJvbGEnLCByYTogMTEuODIsIGRlYzogMTQuNTcsIG1hZzogMi4xLCBjb2xvcjogJyNlZWY0ZmYnIH0sXG4gIHsgcmE6IDEwLjMzLCBkZWM6IDE5Ljg0LCBtYWc6IDIuMCwgY29sb3I6ICcjZmZlM2IzJyB9LCAvLyBBbGdpZWJhXG5cbiAgLy8gVmlyZ28gJiBCb290ZXNcbiAgeyBuYW1lOiAnU3BpY2EnLCByYTogMTMuNDIsIGRlYzogLTExLjE2LCBtYWc6IDEuMCwgY29sb3I6ICcjY2ZlNGZmJyB9LFxuICB7IG5hbWU6ICdBcmN0dXJ1cycsIHJhOiAxNC4yNiwgZGVjOiAxOS4xOCwgbWFnOiAwLjAsIGNvbG9yOiAnI2ZmYzk4YicgfSxcblxuICAvLyBVcnNhIE1ham9yIChCaWcgRGlwcGVyKVxuICB7IG5hbWU6ICdEdWJoZScsIHJhOiAxMS4wNiwgZGVjOiA2MS43NSwgbWFnOiAxLjgsIGNvbG9yOiAnI2ZmZTRiYScgfSxcbiAgeyByYTogMTEuMDMsIGRlYzogNTYuMzgsIG1hZzogMi40LCBjb2xvcjogJyNlZWY1ZmYnIH0sIC8vIE1lcmFrXG4gIHsgcmE6IDExLjksIGRlYzogNTMuNjksIG1hZzogMi40LCBjb2xvcjogJyNlZWY1ZmYnIH0sIC8vIFBoZWNkYVxuICB7IHJhOiAxMi4yNiwgZGVjOiA1Ny4wMywgbWFnOiAzLjMsIGNvbG9yOiAnI2VlZjVmZicgfSwgLy8gTWVncmV6XG4gIHsgcmE6IDEyLjksIGRlYzogNTUuOTYsIG1hZzogMS44LCBjb2xvcjogJyNlZWY1ZmYnIH0sIC8vIEFsaW90aFxuICB7IHJhOiAxMy40LCBkZWM6IDU0LjkzLCBtYWc6IDIuMiwgY29sb3I6ICcjZWVmNWZmJyB9LCAvLyBNaXphclxuICB7IG5hbWU6ICdBbGthaWQnLCByYTogMTMuNzksIGRlYzogNDkuMzEsIG1hZzogMS45LCBjb2xvcjogJyNkY2VjZmYnIH0sXG5cbiAgLy8gUG9sYXJpc1xuICB7IG5hbWU6ICdQb2xhcmlzJywgcmE6IDIuNTMsIGRlYzogODkuMjYsIG1hZzogMi4wLCBjb2xvcjogJyNmZmY0ZDYnIH0sXG5cbiAgLy8gQ2Fzc2lvcGVpYSAmIFBlcnNldXMgJiBBbmRyb21lZGFcbiAgeyByYTogMC4xNSwgZGVjOiA1OS4xNSwgbWFnOiAyLjMsIGNvbG9yOiAnI2VlZjRmZicgfSwgLy8gQ2FwaFxuICB7IHJhOiAwLjY3LCBkZWM6IDU2LjU0LCBtYWc6IDIuMiwgY29sb3I6ICcjZmZlM2I1JyB9LCAvLyBTY2hlZGFyXG4gIHsgcmE6IDAuOTQsIGRlYzogNjAuNzIsIG1hZzogMi4yLCBjb2xvcjogJyNkY2VjZmYnIH0sIC8vIEdhbW1hIENhc1xuICB7IHJhOiAxLjQzLCBkZWM6IDYwLjI0LCBtYWc6IDIuNywgY29sb3I6ICcjZWVmNGZmJyB9LCAvLyBSdWNoYmFoXG4gIHsgcmE6IDEuOTEsIGRlYzogNjMuNjcsIG1hZzogMy40LCBjb2xvcjogJyNkY2VjZmYnIH0sIC8vIFNlZ2luXG4gIHsgbmFtZTogJ01pcmZhaycsIHJhOiAzLjQxLCBkZWM6IDQ5Ljg2LCBtYWc6IDEuOCwgY29sb3I6ICcjZmZmM2QyJyB9LFxuICB7IG5hbWU6ICdBbGdvbCcsIHJhOiAzLjE0LCBkZWM6IDQwLjk2LCBtYWc6IDIuMSwgY29sb3I6ICcjZGNlY2ZmJyB9LFxuICB7IG5hbWU6ICdBbHBoZXJhdHonLCByYTogMC4xNCwgZGVjOiAyOS4wOSwgbWFnOiAyLjEsIGNvbG9yOiAnI2RjZWNmZicgfSxcbiAgeyByYTogMS4xNiwgZGVjOiAzNS42MiwgbWFnOiAyLjEsIGNvbG9yOiAnI2ZmZDNhMCcgfSwgLy8gTWlyYWNoXG4gIHsgcmE6IDIuMDYsIGRlYzogNDIuMzMsIG1hZzogMi4xLCBjb2xvcjogJyNmZmQ5YTgnIH0sIC8vIEFsbWFjaFxuXG4gIC8vIFN1bW1lciBUcmlhbmdsZSAmIFNjb3JwaXVzIC8gU2FnaXR0YXJpdXNcbiAgeyBuYW1lOiAnVmVnYScsIHJhOiAxOC42MiwgZGVjOiAzOC43OCwgbWFnOiAwLjAsIGNvbG9yOiAnI2Q4ZWNmZicgfSxcbiAgeyBuYW1lOiAnRGVuZWInLCByYTogMjAuNjksIGRlYzogNDUuMjgsIG1hZzogMS4zLCBjb2xvcjogJyNlNmYxZmYnIH0sXG4gIHsgbmFtZTogJ0FsdGFpcicsIHJhOiAxOS44NSwgZGVjOiA4Ljg3LCBtYWc6IDAuOCwgY29sb3I6ICcjZjJmNmZmJyB9LFxuICB7IG5hbWU6ICdBbnRhcmVzJywgcmE6IDE2LjQ5LCBkZWM6IC0yNi40MywgbWFnOiAxLjAsIGNvbG9yOiAnI2ZmYWQ3OCcgfSxcbiAgeyBuYW1lOiAnU2hhdWxhJywgcmE6IDE3LjU2LCBkZWM6IC0zNy4xLCBtYWc6IDEuNiwgY29sb3I6ICcjZGNlY2ZmJyB9LFxuICB7IHJhOiAxOC40LCBkZWM6IC0zNC4zOCwgbWFnOiAxLjgsIGNvbG9yOiAnI2RjZWNmZicgfSwgLy8gS2F1cyBBdXN0cmFsaXNcbiAgeyByYTogMTguOTIsIGRlYzogLTI2LjMsIG1hZzogMi4xLCBjb2xvcjogJyNkY2VjZmYnIH0sIC8vIE51bmtpXG4gIHsgcmE6IDE2LjY5LCBkZWM6IDMxLjYsIG1hZzogMi44LCBjb2xvcjogJyNmZmYwZDAnIH0sIC8vIEtvcm5lcGhvcm9zIChIZXJjdWxlcylcbl07XG5cbmV4cG9ydCBjb25zdCBDT05TVEVMTEFUSU9OUzogQ29uc3RlbGxhdGlvbkRlZltdID0gW1xuICB7XG4gICAgbmFtZTogJ09yaW9uJyxcbiAgICBjb2RlOiAnT1JJJyxcbiAgICBsYWJlbFJhOiA1LjU1LFxuICAgIGxhYmVsRGVjOiAyLjUsXG4gICAgbGluZXM6IFtcbiAgICAgIFtbNS45MiwgNy40MV0sIFs1LjQyLCA2LjM1XV0sXG4gICAgICBbWzUuOTIsIDcuNDFdLCBbNS42OCwgLTEuOTRdXSxcbiAgICAgIFtbNS40MiwgNi4zNV0sIFs1LjUzLCAtMC4zXV0sXG4gICAgICBbWzUuNTMsIC0wLjNdLCBbNS42LCAtMS4yXV0sXG4gICAgICBbWzUuNiwgLTEuMl0sIFs1LjY4LCAtMS45NF1dLFxuICAgICAgW1s1LjUzLCAtMC4zXSwgWzUuMjQsIC04LjJdXSxcbiAgICAgIFtbNS42OCwgLTEuOTRdLCBbNS44LCAtOS42N11dLFxuICAgICAgW1s1LjI0LCAtOC4yXSwgWzUuOCwgLTkuNjddXSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ1Vyc2EgTWFqb3InLFxuICAgIGNvZGU6ICdVTUEnLFxuICAgIGxhYmVsUmE6IDEyLjEsXG4gICAgbGFiZWxEZWM6IDU4LjgsXG4gICAgbGluZXM6IFtcbiAgICAgIFtbMTEuMDYsIDYxLjc1XSwgWzExLjAzLCA1Ni4zOF1dLFxuICAgICAgW1sxMS4wMywgNTYuMzhdLCBbMTEuOSwgNTMuNjldXSxcbiAgICAgIFtbMTEuOSwgNTMuNjldLCBbMTIuMjYsIDU3LjAzXV0sXG4gICAgICBbWzEyLjI2LCA1Ny4wM10sIFsxMS4wNiwgNjEuNzVdXSxcbiAgICAgIFtbMTIuMjYsIDU3LjAzXSwgWzEyLjksIDU1Ljk2XV0sXG4gICAgICBbWzEyLjksIDU1Ljk2XSwgWzEzLjQsIDU0LjkzXV0sXG4gICAgICBbWzEzLjQsIDU0LjkzXSwgWzEzLjc5LCA0OS4zMV1dLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBuYW1lOiAnQ2Fzc2lvcGVpYScsXG4gICAgY29kZTogJ0NBUycsXG4gICAgbGFiZWxSYTogMS4wLFxuICAgIGxhYmVsRGVjOiA2My4wLFxuICAgIGxpbmVzOiBbXG4gICAgICBbWzAuMTUsIDU5LjE1XSwgWzAuNjcsIDU2LjU0XV0sXG4gICAgICBbWzAuNjcsIDU2LjU0XSwgWzAuOTQsIDYwLjcyXV0sXG4gICAgICBbWzAuOTQsIDYwLjcyXSwgWzEuNDMsIDYwLjI0XV0sXG4gICAgICBbWzEuNDMsIDYwLjI0XSwgWzEuOTEsIDYzLjY3XV0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdMZW8nLFxuICAgIGNvZGU6ICdMRU8nLFxuICAgIGxhYmVsUmE6IDEwLjgsXG4gICAgbGFiZWxEZWM6IDE2LjUsXG4gICAgbGluZXM6IFtcbiAgICAgIFtbMTAuMTQsIDExLjk3XSwgWzEwLjMzLCAxOS44NF1dLFxuICAgICAgW1sxMC4zMywgMTkuODRdLCBbMTAuMjgsIDIzLjQyXV0sXG4gICAgICBbWzEwLjI4LCAyMy40Ml0sIFs5Ljc2LCAyMy43N11dLFxuICAgICAgW1sxMC4zMywgMTkuODRdLCBbMTEuMjQsIDIwLjUyXV0sXG4gICAgICBbWzExLjI0LCAyMC41Ml0sIFsxMS44MiwgMTQuNTddXSxcbiAgICAgIFtbMTEuODIsIDE0LjU3XSwgWzExLjI0LCAxNS40M11dLFxuICAgICAgW1sxMS4yNCwgMTUuNDNdLCBbMTAuMTQsIDExLjk3XV0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdHZW1pbmknLFxuICAgIGNvZGU6ICdHRU0nLFxuICAgIGxhYmVsUmE6IDcuMSxcbiAgICBsYWJlbERlYzogMjQuNSxcbiAgICBsaW5lczogW1xuICAgICAgW1s3LjU4LCAzMS44OV0sIFs3Ljc1LCAyOC4wM11dLFxuICAgICAgW1s3LjU4LCAzMS44OV0sIFs2LjYzLCAyNS4xM11dLFxuICAgICAgW1s2LjYzLCAyNS4xM10sIFs2LjI1LCAyMi41MV1dLFxuICAgICAgW1s3Ljc1LCAyOC4wM10sIFs3LjA3LCAyMC41N11dLFxuICAgICAgW1s3LjA3LCAyMC41N10sIFs2LjYzLCAxNi40XV0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdUYXVydXMnLFxuICAgIGNvZGU6ICdUQVUnLFxuICAgIGxhYmVsUmE6IDQuNyxcbiAgICBsYWJlbERlYzogMjAuNSxcbiAgICBsaW5lczogW1xuICAgICAgW1s1LjQ0LCAyOC42MV0sIFs0LjYsIDE2LjUxXV0sXG4gICAgICBbWzQuNiwgMTYuNTFdLCBbNC4zMywgMTUuNjNdXSxcbiAgICAgIFtbNC4zMywgMTUuNjNdLCBbNC40OCwgMTkuMThdXSxcbiAgICAgIFtbNC40OCwgMTkuMThdLCBbNS42MywgMjEuMTRdXSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ1ZpcmdvJyxcbiAgICBjb2RlOiAnVklSJyxcbiAgICBsYWJlbFJhOiAxMy4xLFxuICAgIGxhYmVsRGVjOiAtMy4wLFxuICAgIGxpbmVzOiBbXG4gICAgICBbWzEzLjQyLCAtMTEuMTZdLCBbMTIuNjksIC0xLjQ1XV0sXG4gICAgICBbWzEyLjY5LCAtMS40NV0sIFsxMy4wNCwgMTAuOTZdXSxcbiAgICAgIFtbMTIuNjksIC0xLjQ1XSwgWzEyLjMzLCAtMC42N11dLFxuICAgICAgW1sxMy40MiwgLTExLjE2XSwgWzEzLjU4LCAtMC42XV0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdTY29ycGl1cycsXG4gICAgY29kZTogJ1NDTycsXG4gICAgbGFiZWxSYTogMTYuOCxcbiAgICBsYWJlbERlYzogLTI5LjAsXG4gICAgbGluZXM6IFtcbiAgICAgIFtbMTYuMCwgLTIyLjYyXSwgWzE2LjQ5LCAtMjYuNDNdXSxcbiAgICAgIFtbMTYuNDksIC0yNi40M10sIFsxNi44NCwgLTM0LjI5XV0sXG4gICAgICBbWzE2Ljg0LCAtMzQuMjldLCBbMTcuNTYsIC0zNy4xXV0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdTYWdpdHRhcml1cycsXG4gICAgY29kZTogJ1NHUicsXG4gICAgbGFiZWxSYTogMTguNixcbiAgICBsYWJlbERlYzogLTI4LjAsXG4gICAgbGluZXM6IFtcbiAgICAgIFtbMTguNCwgLTM0LjM4XSwgWzE4LjQ3LCAtMjUuNDJdXSxcbiAgICAgIFtbMTguNDcsIC0yNS40Ml0sIFsxOC45MiwgLTI2LjNdXSxcbiAgICAgIFtbMTguOTIsIC0yNi4zXSwgWzE5LjA0LCAtMjkuODhdXSxcbiAgICAgIFtbMTkuMDQsIC0yOS44OF0sIFsxOC40LCAtMzQuMzhdXSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ0N5Z251cycsXG4gICAgY29kZTogJ0NZRycsXG4gICAgbGFiZWxSYTogMjAuMyxcbiAgICBsYWJlbERlYzogNDEuMCxcbiAgICBsaW5lczogW1xuICAgICAgW1syMC42OSwgNDUuMjhdLCBbMjAuMzcsIDQwLjI2XV0sXG4gICAgICBbWzIwLjM3LCA0MC4yNl0sIFsxOS41MSwgMjcuOTZdXSxcbiAgICAgIFtbMTkuNzUsIDQ1LjEzXSwgWzIwLjM3LCA0MC4yNl1dLFxuICAgICAgW1syMC4zNywgNDAuMjZdLCBbMjAuNzcsIDMzLjk3XV0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIG5hbWU6ICdMeXJhJyxcbiAgICBjb2RlOiAnTFlSJyxcbiAgICBsYWJlbFJhOiAxOC44NSxcbiAgICBsYWJlbERlYzogMzUuNSxcbiAgICBsaW5lczogW1xuICAgICAgW1sxOC42MiwgMzguNzhdLCBbMTguODMsIDMzLjM2XV0sXG4gICAgICBbWzE4LjgzLCAzMy4zNl0sIFsxOC45OCwgMzIuNjldXSxcbiAgICAgIFtbMTguOTgsIDMyLjY5XSwgWzE4LjkxLCAzNi45XV0sXG4gICAgICBbWzE4LjkxLCAzNi45XSwgWzE4LjYyLCAzOC43OF1dLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBuYW1lOiAnQW5kcm9tZWRhJyxcbiAgICBjb2RlOiAnQU5EJyxcbiAgICBsYWJlbFJhOiAxLjIsXG4gICAgbGFiZWxEZWM6IDM4LjUsXG4gICAgbGluZXM6IFtcbiAgICAgIFtbMC4xNCwgMjkuMDldLCBbMS4xNiwgMzUuNjJdXSxcbiAgICAgIFtbMS4xNiwgMzUuNjJdLCBbMi4wNiwgNDIuMzNdXSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgbmFtZTogJ0hlcmN1bGVzJyxcbiAgICBjb2RlOiAnSEVSJyxcbiAgICBsYWJlbFJhOiAxNi45LFxuICAgIGxhYmVsRGVjOiAzMy4wLFxuICAgIGxpbmVzOiBbXG4gICAgICBbWzE2LjY5LCAzMS42XSwgWzE2LjcxLCAzOC45Ml1dLFxuICAgICAgW1sxNi43MSwgMzguOTJdLCBbMTcuMjUsIDM2LjgxXV0sXG4gICAgICBbWzE3LjI1LCAzNi44MV0sIFsxNy4xNywgMjQuODRdXSxcbiAgICAgIFtbMTcuMTcsIDI0Ljg0XSwgWzE2LjY5LCAzMS42XV0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgU2t5Q29vcmRzIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgT0JTRVJWRVJfTEFUX0RFRyA9IDM0LjA7IC8vIElkZWFsIG1pZC1ub3J0aGVybiBNZXNzaWVyIE1hcmF0aG9uIGxhdGl0dWRlXG5leHBvcnQgY29uc3QgRFVTS19MU1RfSE9VUlMgPSA1Ljg7IC8vIExhdGUgTWFyY2ggYXN0cm9ub21pY2FsIGR1c2sgKH4xOTozMCBsb2NhbClcbmV4cG9ydCBjb25zdCBEQVdOX0xTVF9IT1VSUyA9IDE2Ljg7IC8vIExhdGUgTWFyY2ggYXN0cm9ub21pY2FsIGRhd24gKH4wNjozMCBsb2NhbClcbmV4cG9ydCBjb25zdCBMU1RfU1BBTl9IT1VSUyA9IERBV05fTFNUX0hPVVJTIC0gRFVTS19MU1RfSE9VUlM7IC8vIDExIGhvdXJzIG9mIHNreSByb3RhdGlvblxuXG5jb25zdCBERUcyUkFEID0gTWF0aC5QSSAvIDE4MDtcbmNvbnN0IFJBRDJERUcgPSAxODAgLyBNYXRoLlBJO1xuXG5leHBvcnQgZnVuY3Rpb24gd3JhcEhvdXJzKGg6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCB2ID0gaCAlIDI0O1xuICBpZiAodiA8IDApIHYgKz0gMjQ7XG4gIHJldHVybiB2O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gd3JhcEhvdXJBbmdsZShoYTogbnVtYmVyKTogbnVtYmVyIHtcbiAgbGV0IHYgPSAoKGhhICsgMTIpICUgMjQgKyAyNCkgJSAyNCAtIDEyO1xuICByZXR1cm4gdjtcbn1cblxuLyoqXG4gKiBDb252ZXJ0IGVxdWF0b3JpYWwgKFJBIGluIGhvdXJzLCBEZWMgaW4gZGVncmVlcykgdG8gaG9yaXpvbnRhbCAoQWx0LCBBeiBpbiBkZWdyZWVzKVxuICogZm9yIHRoZSBvYnNlcnZlcidzIGxhdGl0dWRlIGFuZCBjdXJyZW50IExvY2FsIFNpZGVyZWFsIFRpbWUgKExTVCBpbiBob3VycykuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByYURlY1RvQWx0QXooXG4gIHJhSG91cnM6IG51bWJlcixcbiAgZGVjRGVnOiBudW1iZXIsXG4gIGxzdEhvdXJzOiBudW1iZXIsXG4gIGxhdERlZzogbnVtYmVyID0gT0JTRVJWRVJfTEFUX0RFR1xuKTogU2t5Q29vcmRzIHtcbiAgY29uc3QgaGFIb3VycyA9IHdyYXBIb3VyQW5nbGUobHN0SG91cnMgLSByYUhvdXJzKTtcbiAgY29uc3QgaGEgPSBoYUhvdXJzICogMTUgKiBERUcyUkFEO1xuICBjb25zdCBkZWMgPSBkZWNEZWcgKiBERUcyUkFEO1xuICBjb25zdCBsYXQgPSBsYXREZWcgKiBERUcyUkFEO1xuXG4gIGNvbnN0IHNpbkFsdCA9IE1hdGguc2luKGRlYykgKiBNYXRoLnNpbihsYXQpICsgTWF0aC5jb3MoZGVjKSAqIE1hdGguY29zKGxhdCkgKiBNYXRoLmNvcyhoYSk7XG4gIGNvbnN0IGFsdFJhZCA9IE1hdGguYXNpbihNYXRoLm1heCgtMSwgTWF0aC5taW4oMSwgc2luQWx0KSkpO1xuXG4gIGNvbnN0IGNvc0FsdCA9IE1hdGguY29zKGFsdFJhZCk7XG4gIGxldCBhekRlZyA9IDA7XG4gIGlmIChNYXRoLmFicyhjb3NBbHQpID4gMWUtNikge1xuICAgIGNvbnN0IHNpbkF6ID0gKC1NYXRoLnNpbihoYSkgKiBNYXRoLmNvcyhkZWMpKSAvIGNvc0FsdDtcbiAgICBjb25zdCBjb3NBeiA9IChNYXRoLnNpbihkZWMpIC0gTWF0aC5zaW4obGF0KSAqIHNpbkFsdCkgLyAoTWF0aC5jb3MobGF0KSAqIGNvc0FsdCk7XG4gICAgYXpEZWcgPSAoTWF0aC5hdGFuMihzaW5BeiwgY29zQXopICogUkFEMkRFRyArIDM2MCkgJSAzNjA7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGFsdDogYWx0UmFkICogUkFEMkRFRyxcbiAgICBhejogYXpEZWcsXG4gICAgaG91ckFuZ2xlOiBoYUhvdXJzLFxuICB9O1xufVxuXG4vKipcbiAqIENvbnZlcnQgaG9yaXpvbnRhbCAoQWx0LCBBeiBpbiBkZWdyZWVzKSBiYWNrIHRvIGVxdWF0b3JpYWwgKFJBIGhvdXJzLCBEZWMgZGVncmVlcykuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBhbHRBelRvUmFEZWMoXG4gIGFsdERlZzogbnVtYmVyLFxuICBhekRlZzogbnVtYmVyLFxuICBsc3RIb3VyczogbnVtYmVyLFxuICBsYXREZWc6IG51bWJlciA9IE9CU0VSVkVSX0xBVF9ERUdcbik6IHsgcmE6IG51bWJlcjsgZGVjOiBudW1iZXIgfSB7XG4gIGNvbnN0IGFsdCA9IGFsdERlZyAqIERFRzJSQUQ7XG4gIGNvbnN0IGF6ID0gYXpEZWcgKiBERUcyUkFEO1xuICBjb25zdCBsYXQgPSBsYXREZWcgKiBERUcyUkFEO1xuXG4gIGNvbnN0IHNpbkRlYyA9IE1hdGguc2luKGFsdCkgKiBNYXRoLnNpbihsYXQpICsgTWF0aC5jb3MoYWx0KSAqIE1hdGguY29zKGxhdCkgKiBNYXRoLmNvcyhheik7XG4gIGNvbnN0IGRlY1JhZCA9IE1hdGguYXNpbihNYXRoLm1heCgtMSwgTWF0aC5taW4oMSwgc2luRGVjKSkpO1xuICBjb25zdCBjb3NEZWMgPSBNYXRoLmNvcyhkZWNSYWQpO1xuXG4gIGxldCBoYUhvdXJzID0gMDtcbiAgaWYgKE1hdGguYWJzKGNvc0RlYykgPiAxZS02KSB7XG4gICAgY29uc3Qgc2luSGEgPSAoLU1hdGguc2luKGF6KSAqIE1hdGguY29zKGFsdCkpIC8gY29zRGVjO1xuICAgIGNvbnN0IGNvc0hhID0gKE1hdGguc2luKGFsdCkgLSBNYXRoLnNpbihsYXQpICogc2luRGVjKSAvIChNYXRoLmNvcyhsYXQpICogY29zRGVjKTtcbiAgICBoYUhvdXJzID0gKE1hdGguYXRhbjIoc2luSGEsIGNvc0hhKSAqIFJBRDJERUcpIC8gMTU7XG4gIH1cblxuICBjb25zdCByYSA9IHdyYXBIb3Vycyhsc3RIb3VycyAtIGhhSG91cnMpO1xuICByZXR1cm4geyByYSwgZGVjOiBkZWNSYWQgKiBSQUQyREVHIH07XG59XG5cbi8qKlxuICogUHJvamVjdCBBbHQvQXogb250byBub3JtYWxpemVkIGFsbC1za3kgZG9tZSBjb29yZGluYXRlcyBbLTEsIDFdLlxuICogU3RhbmRhcmQgc2t5LWF0bGFzIG9yaWVudGF0aW9uOiBOb3J0aCA9IFRvcCAoeSA9IC0xKSwgRWFzdCA9IExlZnQgKHggPSAtMSksXG4gKiBTb3V0aCA9IEJvdHRvbSAoeSA9ICsxKSwgV2VzdCA9IFJpZ2h0ICh4ID0gKzEpIFx1MjAxNCBsb29raW5nIFVQIGF0IHRoZSBuaWdodCBza3khXG4gKiBaZW5pdGggKGFsdCA9IDkwXHUwMEIwKSBpcyBhdCAoMCwgMCk7IEhvcml6b24gKGFsdCA9IDBcdTAwQjApIGlzIGF0IHJhZGl1cyA9IDEuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBwcm9qZWN0QWx0QXpUb0RvbWUoYWx0RGVnOiBudW1iZXIsIGF6RGVnOiBudW1iZXIpOiB7IG54OiBudW1iZXI7IG55OiBudW1iZXI7IHI6IG51bWJlciB9IHtcbiAgY29uc3QgciA9ICg5MCAtIGFsdERlZykgLyA5MDtcbiAgY29uc3QgYXpSYWQgPSBhekRlZyAqIERFRzJSQUQ7XG4gIC8vIEVhc3QgKGF6PTkwKSAtPiBsZWZ0ICgteCksIFdlc3QgKGF6PTI3MCkgLT4gcmlnaHQgKCt4KSwgTm9ydGggKGF6PTApIC0+IHRvcCAoLXkpXG4gIGNvbnN0IG54ID0gLXIgKiBNYXRoLnNpbihhelJhZCk7XG4gIGNvbnN0IG55ID0gLXIgKiBNYXRoLmNvcyhhelJhZCk7XG4gIHJldHVybiB7IG54LCBueSwgciB9O1xufVxuXG4vKipcbiAqIEludmVyc2UgcHJvamVjdGlvbiBmcm9tIG5vcm1hbGl6ZWQgZG9tZSBjb29yZGluYXRlcyBbLTEsIDFdIHRvIEFsdC9Bei5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRvbWVUb0FsdEF6KG54OiBudW1iZXIsIG55OiBudW1iZXIpOiB7IGFsdDogbnVtYmVyOyBhejogbnVtYmVyIH0ge1xuICBjb25zdCByID0gTWF0aC5taW4oMSwgTWF0aC5oeXBvdChueCwgbnkpKTtcbiAgY29uc3QgYWx0ID0gTWF0aC5tYXgoMCwgOTAgKiAoMSAtIHIpKTtcbiAgY29uc3QgYXogPSAoTWF0aC5hdGFuMigtbngsIC1ueSkgKiBSQUQyREVHICsgMzYwKSAlIDM2MDtcbiAgcmV0dXJuIHsgYWx0LCBheiB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0UkEocmFIb3VyczogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3Qgd3JhcHBlZCA9IHdyYXBIb3VycyhyYUhvdXJzKTtcbiAgY29uc3QgaCA9IE1hdGguZmxvb3Iod3JhcHBlZCk7XG4gIGNvbnN0IG0gPSBNYXRoLmZsb29yKCh3cmFwcGVkIC0gaCkgKiA2MCk7XG4gIHJldHVybiBgJHtTdHJpbmcoaCkucGFkU3RhcnQoMiwgJzAnKX1oICR7U3RyaW5nKG0pLnBhZFN0YXJ0KDIsICcwJyl9bWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXREZWMoZGVjRGVnOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBzaWduID0gZGVjRGVnID49IDAgPyAnKycgOiAnXHUyMjEyJztcbiAgY29uc3QgYWJzID0gTWF0aC5hYnMoZGVjRGVnKTtcbiAgY29uc3QgZCA9IE1hdGguZmxvb3IoYWJzKTtcbiAgY29uc3QgbSA9IE1hdGguZmxvb3IoKGFicyAtIGQpICogNjApO1xuICByZXR1cm4gYCR7c2lnbn0ke1N0cmluZyhkKS5wYWRTdGFydCgyLCAnMCcpfVx1MDBCMCAke1N0cmluZyhtKS5wYWRTdGFydCgyLCAnMCcpfVx1MjAzMmA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRDbG9ja1RpbWUobmlnaHRQcm9ncmVzczogbnVtYmVyKTogc3RyaW5nIHtcbiAgLy8gMTk6MzAgKDE5LjUpIGF0IGR1c2sgLT4gMDY6MzAgKDMwLjUgJSAyNCkgYXQgZGF3blxuICBjb25zdCB0b3RhbEhvdXJzID0gKDE5LjUgKyBuaWdodFByb2dyZXNzICogMTEuMCkgJSAyNDtcbiAgY29uc3QgaCA9IE1hdGguZmxvb3IodG90YWxIb3Vycyk7XG4gIGNvbnN0IG0gPSBNYXRoLmZsb29yKCh0b3RhbEhvdXJzIC0gaCkgKiA2MCk7XG4gIGNvbnN0IGFtcG0gPSBoID49IDEyID8gJ1BNJyA6ICdBTSc7XG4gIGNvbnN0IGgxMiA9IGggJSAxMiA9PT0gMCA/IDEyIDogaCAlIDEyO1xuICByZXR1cm4gYCR7aDEyfToke1N0cmluZyhtKS5wYWRTdGFydCgyLCAnMCcpfSAke2FtcG19YDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFRpbWVyKHNlY29uZHM6IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwoc2Vjb25kcykpO1xuICBjb25zdCBtID0gTWF0aC5mbG9vcihjbGFtcGVkIC8gNjApO1xuICBjb25zdCBzID0gY2xhbXBlZCAlIDYwO1xuICByZXR1cm4gYCR7U3RyaW5nKG0pLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKHMpLnBhZFN0YXJ0KDIsICcwJyl9YDtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSYW5rSW5mbyB7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGJhZGdlVGV4dDogc3RyaW5nO1xuICBzdWJ0aXRsZTogc3RyaW5nO1xuICB0aWVyOiAnZ3JhbmQnIHwgJ21hc3RlcicgfCAnbmF2aWdhdG9yJyB8ICdleHBsb3JlcicgfCAnc3RhcmdhemVyJztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVNYXJhdGhvblJhbmsobG9nZ2VkQ291bnQ6IG51bWJlcik6IFJhbmtJbmZvIHtcbiAgaWYgKGxvZ2dlZENvdW50ID49IDExMCkge1xuICAgIHJldHVybiB7XG4gICAgICB0aXRsZTogJ0dyYW5kIEFzdHJvbm9tZXInLFxuICAgICAgYmFkZ2VUZXh0OiAnQUxMIDExMCBNRVNTSUVSIE9CSkVDVFMgTE9HR0VEJyxcbiAgICAgIHN1YnRpdGxlOiAnWW91IGNvbnF1ZXJlZCB0aGUgZW50aXJlIE1lc3NpZXIgTWFyYXRob24gZnJvbSBkdXNrIHRvIGRhd24hJyxcbiAgICAgIHRpZXI6ICdncmFuZCcsXG4gICAgfTtcbiAgfVxuICBpZiAobG9nZ2VkQ291bnQgPj0gODApIHtcbiAgICByZXR1cm4ge1xuICAgICAgdGl0bGU6ICdNZXNzaWVyIE1hc3RlcicsXG4gICAgICBiYWRnZVRleHQ6ICdERUVQLVNLWSBNQVJBVEhPTiBWRVRFUkFOJyxcbiAgICAgIHN1YnRpdGxlOiAnQW4gZXh0cmFvcmRpbmFyeSBuaWdodCBvZiBjb3NtaWMgZGlzY292ZXJ5IGFjcm9zcyB0aGUgaGVhdmVucy4nLFxuICAgICAgdGllcjogJ21hc3RlcicsXG4gICAgfTtcbiAgfVxuICBpZiAobG9nZ2VkQ291bnQgPj0gNDUpIHtcbiAgICByZXR1cm4ge1xuICAgICAgdGl0bGU6ICdDZWxlc3RpYWwgTmF2aWdhdG9yJyxcbiAgICAgIGJhZGdlVGV4dDogJ09CU0VSVkFUT1JZIE5BVklHQVRPUicsXG4gICAgICBzdWJ0aXRsZTogJ1NraWxsZWQgd2l0aCBjb29yZGluYXRlcywgc3RhciBjaGFydHMsIGFuZCBkZWVwLXNreSBjbGFzc2lmaWNhdGlvbi4nLFxuICAgICAgdGllcjogJ25hdmlnYXRvcicsXG4gICAgfTtcbiAgfVxuICBpZiAobG9nZ2VkQ291bnQgPj0gMTUpIHtcbiAgICByZXR1cm4ge1xuICAgICAgdGl0bGU6ICdEZWVwLVNreSBFeHBsb3JlcicsXG4gICAgICBiYWRnZVRleHQ6ICdCQUNLWUFSRCBPQlNFUlZFUicsXG4gICAgICBzdWJ0aXRsZTogJ1lvdSBjaGFydGVkIG5lYnVsYWUsIGdhbGF4aWVzLCBhbmQgY2x1c3RlcnMgYWNyb3NzIHRoZSByb3RhdGluZyBza3kuJyxcbiAgICAgIHRpZXI6ICdleHBsb3JlcicsXG4gICAgfTtcbiAgfVxuICByZXR1cm4ge1xuICAgIHRpdGxlOiAnTm92aWNlIFN0YXJnYXplcicsXG4gICAgYmFkZ2VUZXh0OiAnRklSU1QgTElHSFQgTE9HR0VEJyxcbiAgICBzdWJ0aXRsZTogJ1lvdXIgam91cm5leSB0aHJvdWdoIHRoZSBNZXNzaWVyIENhdGFsb2cgaGFzIGJlZ3VuIScsXG4gICAgdGllcjogJ3N0YXJnYXplcicsXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgQlJJR0hUX1NUQVJTLCBDT05TVEVMTEFUSU9OUyB9IGZyb20gJy4uL2RhdGEvY29uc3RlbGxhdGlvbnMnO1xuaW1wb3J0IHsgTUVTU0lFUl9DQVRBTE9HLCBUWVBFX01FVEFEQVRBIH0gZnJvbSAnLi4vZGF0YS9tZXNzaWVyQ2F0YWxvZyc7XG5pbXBvcnQgeyBwcm9qZWN0QWx0QXpUb0RvbWUsIHJhRGVjVG9BbHRBeiB9IGZyb20gJy4uL3N5c3RlbXMvYXN0cm9ub215JztcbmltcG9ydCB7IE1lc3NpZXJPYmplY3QsIE9iamVjdFN0YXR1cyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBBdGxhc1JlbmRlclN0YXRlIHtcbiAgbHN0SG91cnM6IG51bWJlcjtcbiAgbmlnaHRQcm9ncmVzczogbnVtYmVyO1xuICB0aW1lU2VjOiBudW1iZXI7XG4gIHJldGljbGVOeDogbnVtYmVyO1xuICByZXRpY2xlTnk6IG51bWJlcjtcbiAgc2xld1RhcmdldE54OiBudW1iZXIgfCBudWxsO1xuICBzbGV3VGFyZ2V0Tnk6IG51bWJlciB8IG51bGw7XG4gIGxvY2tlZElkOiBudW1iZXIgfCBudWxsO1xuICBob3ZlcmVkSWQ6IG51bWJlciB8IG51bGw7XG4gIHR1dG9yaWFsVGFyZ2V0SWQ6IG51bWJlciB8IG51bGw7XG4gIHN0YXR1c2VzOiBNYXA8bnVtYmVyLCBPYmplY3RTdGF0dXM+O1xuICBzaG93Q29uc3RlbGxhdGlvbnM6IGJvb2xlYW47XG4gIHNob3dHcmlkOiBib29sZWFuO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIERvbWVHZW9tZXRyeSB7XG4gIGN4OiBudW1iZXI7XG4gIGN5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQmdTdGFyIHtcbiAgcmE6IG51bWJlcjtcbiAgZGVjOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFNreUF0bGFzUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSA4MDA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNjAwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgZG9tZTogRG9tZUdlb21ldHJ5ID0geyBjeDogNDAwLCBjeTogMzAwLCByYWRpdXM6IDI2MCB9O1xuICBwcml2YXRlIGJnU3RhcnM6IEJnU3RhcltdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJ1NreUF0bGFzIDJEIGNvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIC8vIEdlbmVyYXRlIDMyMCBkZXRlcm1pbmlzdGljIGJhY2tncm91bmQgZmllbGQgc3RhcnMgYWNyb3NzIHRoZSBjZWxlc3RpYWwgc3BoZXJlXG4gICAgbGV0IHNlZWQgPSAxNzc0MDExMDtcbiAgICBjb25zdCByYW5kID0gKCkgPT4ge1xuICAgICAgc2VlZCA9IChzZWVkICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgICAgcmV0dXJuIHNlZWQgLyA0Mjk0OTY3Mjk2O1xuICAgIH07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzMjA7IGkrKykge1xuICAgICAgY29uc3QgcmEgPSByYW5kKCkgKiAyNDtcbiAgICAgIC8vIFVuaWZvcm0taXNoIGRpc3RyaWJ1dGlvbiBvbiBub3J0aGVybiArIG1pZC1zb3V0aGVybiBza3lcbiAgICAgIGNvbnN0IHUgPSByYW5kKCkgKiAxLjY1IC0gMC42NTtcbiAgICAgIGNvbnN0IGRlYyA9IE1hdGguYXNpbihNYXRoLm1heCgtMC45OCwgTWF0aC5taW4oMC45OCwgdSkpKSAqICgxODAgLyBNYXRoLlBJKTtcbiAgICAgIHRoaXMuYmdTdGFycy5wdXNoKHtcbiAgICAgICAgcmEsXG4gICAgICAgIGRlYyxcbiAgICAgICAgc2l6ZTogMC42ICsgcmFuZCgpICogMS4xNSxcbiAgICAgICAgYWxwaGE6IDAuMjIgKyByYW5kKCkgKiAwLjQ4LFxuICAgICAgICBwaGFzZTogcmFuZCgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKGNzc1dpZHRoOiBudW1iZXIsIGNzc0hlaWdodDogbnVtYmVyLCBkb2NrUmlnaHRQeDogbnVtYmVyLCBkb2NrQm90dG9tUHg6IG51bWJlciwgdG9wU2FmZVB4OiBudW1iZXIpOiBEb21lR2VvbWV0cnkge1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMwMCwgTWF0aC5yb3VuZChjc3NXaWR0aCkpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMzAwLCBNYXRoLnJvdW5kKGNzc0hlaWdodCkpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG5cbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyMjAsIHRoaXMud2lkdGggLSBkb2NrUmlnaHRQeCAtIDI4KTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgyMjAsIHRoaXMuaGVpZ2h0IC0gdG9wU2FmZVB4IC0gZG9ja0JvdHRvbVB4IC0gMjApO1xuICAgIGNvbnN0IHJhZGl1cyA9IE1hdGgubWF4KDEwNSwgTWF0aC5taW4oYXZhaWxXLCBhdmFpbEgpICogMC40NzUpO1xuICAgIGNvbnN0IGN4ID0gMTQgKyBhdmFpbFcgLyAyO1xuICAgIGNvbnN0IGN5ID0gdG9wU2FmZVB4ICsgMTAgKyBhdmFpbEggLyAyO1xuXG4gICAgdGhpcy5kb21lID0geyBjeCwgY3ksIHJhZGl1cyB9O1xuICAgIHJldHVybiB0aGlzLmRvbWU7XG4gIH1cblxuICBwdWJsaWMgZ2V0RG9tZSgpOiBEb21lR2VvbWV0cnkge1xuICAgIHJldHVybiB0aGlzLmRvbWU7XG4gIH1cblxuICBwdWJsaWMgc2NyZWVuVG9Ob3JtKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogeyBueDogbnVtYmVyOyBueTogbnVtYmVyOyBpbnNpZGU6IGJvb2xlYW4gfSB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHN4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCBzeSA9IGNsaWVudFkgLSByZWN0LnRvcDtcbiAgICBjb25zdCBueCA9IChzeCAtIHRoaXMuZG9tZS5jeCkgLyB0aGlzLmRvbWUucmFkaXVzO1xuICAgIGNvbnN0IG55ID0gKHN5IC0gdGhpcy5kb21lLmN5KSAvIHRoaXMuZG9tZS5yYWRpdXM7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QobngsIG55KTtcbiAgICByZXR1cm4geyBueCwgbnksIGluc2lkZTogZGlzdCA8PSAxLjA0IH07XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHN0YXRlOiBBdGxhc1JlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgeyBjeCwgY3ksIHJhZGl1cyB9ID0gdGhpcy5kb21lO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcblxuICAgIC8vIDEuIERlZXAgYXN0cm9ub21pY2FsIHNsYXRlIGJhY2tkcm9wIHdpdGggc3VidGxlIGR1c2svZGF3biBob3Jpem9uIG1vb2RcbiAgICBjb25zdCBkdXNrR2xvdyA9IE1hdGgubWF4KDAsIDEgLSBzdGF0ZS5uaWdodFByb2dyZXNzICogNS4yKTtcbiAgICBjb25zdCBkYXduR2xvdyA9IE1hdGgubWF4KDAsIChzdGF0ZS5uaWdodFByb2dyZXNzIC0gMC44KSAqIDUuMCk7XG4gICAgY29uc3QgYmdHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4LCBjeSwgcmFkaXVzICogMC4xLCBjeCwgY3ksIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuODUpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwYTEyMjYnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAuNiwgJyMwNzBjMWEnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDQwNzEwJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJnR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIHR3aWxpZ2h0IHJpbSBnbG93IG9uIHdlc3Rlcm4gKGR1c2spIG9yIGVhc3Rlcm4gKGRhd24pIGhvcml6b25cbiAgICBpZiAoZHVza0dsb3cgPiAwLjAxKSB7XG4gICAgICBjb25zdCB3ZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCArIHJhZGl1cyAqIDAuOTIsIGN5LCAxMCwgY3ggKyByYWRpdXMgKiAwLjkyLCBjeSwgcmFkaXVzICogMC43KTtcbiAgICAgIHdnLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyMTUsIDExOCwgNzIsICR7KDAuMjIgKiBkdXNrR2xvdykudG9GaXhlZCgzKX0pYCk7XG4gICAgICB3Zy5hZGRDb2xvclN0b3AoMC41LCBgcmdiYSgxMTAsIDY4LCAxMzAsICR7KDAuMSAqIGR1c2tHbG93KS50b0ZpeGVkKDMpfSlgKTtcbiAgICAgIHdnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLDAsMCwwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHdnO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgICB9XG4gICAgaWYgKGRhd25HbG93ID4gMC4wMSkge1xuICAgICAgY29uc3QgZWcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3ggLSByYWRpdXMgKiAwLjkyLCBjeSwgMTAsIGN4IC0gcmFkaXVzICogMC45MiwgY3ksIHJhZGl1cyAqIDAuNyk7XG4gICAgICBlZy5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjI1LCAxNDgsIDkyLCAkeygwLjI0ICogZGF3bkdsb3cpLnRvRml4ZWQoMyl9KWApO1xuICAgICAgZWcuYWRkQ29sb3JTdG9wKDAuNSwgYHJnYmEoMTIwLCA5MiwgMTYwLCAkeygwLjEgKiBkYXduR2xvdykudG9GaXhlZCgzKX0pYCk7XG4gICAgICBlZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwwLDAsMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBlZztcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgfVxuXG4gICAgLy8gMi4gQ2xpcCBpbnNpZGUgdGhlIGFsbC1za3kgcmFkYXIgZG9tZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgLy8gSW5uZXIgc2t5IGRvbWUgZ3JhZGllbnRcbiAgICBjb25zdCBkb21lR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgY3ksIHJhZGl1cyAqIDAuMDIsIGN4LCBjeSwgcmFkaXVzKTtcbiAgICBkb21lR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwZDE4MzMnKTtcbiAgICBkb21lR3JhZC5hZGRDb2xvclN0b3AoMC43LCAnIzA5MTEyNCcpO1xuICAgIGRvbWVHcmFkLmFkZENvbG9yU3RvcCgwLjk1LCAnIzBjMTYyYicpO1xuICAgIGRvbWVHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzEyMjAzOCcpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBkb21lR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoY3ggLSByYWRpdXMsIGN5IC0gcmFkaXVzLCByYWRpdXMgKiAyLCByYWRpdXMgKiAyKTtcblxuICAgIC8vIDMuIENvb3JkaW5hdGUgZ3JhdGljdWxlIChBbHQvQXogcmFkYXIgcmluZ3MgKyByb3RhdGluZyBSQS9EZWMgZ3JpZClcbiAgICBpZiAoc3RhdGUuc2hvd0dyaWQpIHtcbiAgICAgIHRoaXMuZHJhd0Nvb3JkaW5hdGVHcmlkKGN0eCwgY3gsIGN5LCByYWRpdXMsIHN0YXRlLmxzdEhvdXJzKTtcbiAgICB9XG5cbiAgICAvLyA0LiBUd2lua2xpbmcgYmFja2dyb3VuZCBmaWVsZCBzdGFyc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLmJnU3RhcnMpIHtcbiAgICAgIGNvbnN0IHNreSA9IHJhRGVjVG9BbHRBeihzLnJhLCBzLmRlYywgc3RhdGUubHN0SG91cnMpO1xuICAgICAgaWYgKHNreS5hbHQgPD0gMC41KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHAgPSBwcm9qZWN0QWx0QXpUb0RvbWUoc2t5LmFsdCwgc2t5LmF6KTtcbiAgICAgIGNvbnN0IHN4ID0gY3ggKyBwLm54ICogcmFkaXVzO1xuICAgICAgY29uc3Qgc3kgPSBjeSArIHAubnkgKiByYWRpdXM7XG4gICAgICBjb25zdCB0dyA9IDAuNzIgKyAwLjI4ICogTWF0aC5zaW4oc3RhdGUudGltZVNlYyAqIDEuNiArIHMucGhhc2UpO1xuICAgICAgY29uc3QgaG9yaXpvbkZhZGUgPSBNYXRoLm1pbigxLCBza3kuYWx0IC8gMTApO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIwNSwgMjI0LCAyNTUsICR7KHMuYWxwaGEgKiB0dyAqIGhvcml6b25GYWRlKS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIHMuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyA1LiBDb25zdGVsbGF0aW9uIHN0aWNrIGZpZ3VyZXMgJiBsYWJlbHNcbiAgICBpZiAoc3RhdGUuc2hvd0NvbnN0ZWxsYXRpb25zKSB7XG4gICAgICB0aGlzLmRyYXdDb25zdGVsbGF0aW9ucyhjdHgsIGN4LCBjeSwgcmFkaXVzLCBzdGF0ZS5sc3RIb3Vycyk7XG4gICAgfVxuXG4gICAgLy8gNi4gQnJpZ2h0IG5hbWVkIHN0YXJzXG4gICAgZm9yIChjb25zdCBzdCBvZiBCUklHSFRfU1RBUlMpIHtcbiAgICAgIGNvbnN0IHNreSA9IHJhRGVjVG9BbHRBeihzdC5yYSwgc3QuZGVjLCBzdGF0ZS5sc3RIb3Vycyk7XG4gICAgICBpZiAoc2t5LmFsdCA8PSAxKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHAgPSBwcm9qZWN0QWx0QXpUb0RvbWUoc2t5LmFsdCwgc2t5LmF6KTtcbiAgICAgIGNvbnN0IHN4ID0gY3ggKyBwLm54ICogcmFkaXVzO1xuICAgICAgY29uc3Qgc3kgPSBjeSArIHAubnkgKiByYWRpdXM7XG4gICAgICBjb25zdCByU3RhciA9IE1hdGgubWF4KDEuMywgMy4yIC0gc3QubWFnICogMC41NSk7XG4gICAgICBjb25zdCBob3Jpem9uRmFkZSA9IE1hdGgubWluKDEsIHNreS5hbHQgLyAxMik7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjkgKiBob3Jpem9uRmFkZTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzdC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3gsIHN5LCByU3RhciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gU29mdCBnbG93IG9uIG1hZ25pdHVkZSA8PSAxIHN0YXJzXG4gICAgICBpZiAoc3QubWFnIDw9IDEuMikge1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI1ICogaG9yaXpvbkZhZGU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhzeCwgc3ksIHJTdGFyICogMi44LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDcuIE1lc3NpZXIgMTEwIGRlZXAtc2t5IG1hcmtlcnNcbiAgICB0aGlzLmRyYXdNZXNzaWVyTWFya2VycyhjdHgsIGN4LCBjeSwgcmFkaXVzLCBzdGF0ZSk7XG5cbiAgICAvLyA4LiBHb1RvIHNsZXcgdHJhamVjdG9yeSAmIFRlbGVzY29wZSBSZXRpY2xlXG4gICAgdGhpcy5kcmF3VGVsZXNjb3BlUmV0aWNsZShjdHgsIGN4LCBjeSwgcmFkaXVzLCBzdGF0ZSk7XG5cbiAgICBjdHgucmVzdG9yZSgpOyAvLyBlbmQgZG9tZSBjbGlwXG5cbiAgICAvLyA5LiBPdXRlciBIb3Jpem9uIFJpbmcsIERlZ3JlZSBUaWNrcyAmIENhcmRpbmFsIExhYmVscyAoTiAvIEUgLyBTIC8gVylcbiAgICB0aGlzLmRyYXdIb3Jpem9uUmluZyhjdHgsIGN4LCBjeSwgcmFkaXVzKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb29yZGluYXRlR3JpZChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgbHN0SG91cnM6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gU3VidGxlIHJvdGF0aW5nIGVxdWF0b3JpYWwgRGVjbGluYXRpb24gY2lyY2xlcyAoLTMwLCAwLCArMzAsICs2MClcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg5NSwgMTM4LCAxOTUsIDAuMTEpJztcbiAgICBjdHgubGluZVdpZHRoID0gMC44NTtcbiAgICBmb3IgKGNvbnN0IGRlYyBvZiBbLTIwLCAwLCAzMCwgNjBdKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBsZXQgc3RhcnRlZCA9IGZhbHNlO1xuICAgICAgZm9yIChsZXQgcmEgPSAwOyByYSA8PSAyNDsgcmEgKz0gMC40KSB7XG4gICAgICAgIGNvbnN0IHNreSA9IHJhRGVjVG9BbHRBeihyYSwgZGVjLCBsc3RIb3Vycyk7XG4gICAgICAgIGlmIChza3kuYWx0IDwgMCkge1xuICAgICAgICAgIHN0YXJ0ZWQgPSBmYWxzZTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBwID0gcHJvamVjdEFsdEF6VG9Eb21lKHNreS5hbHQsIHNreS5heik7XG4gICAgICAgIGNvbnN0IHggPSBjeCArIHAubnggKiByYWRpdXM7XG4gICAgICAgIGNvbnN0IHkgPSBjeSArIHAubnkgKiByYWRpdXM7XG4gICAgICAgIGlmICghc3RhcnRlZCkge1xuICAgICAgICAgIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgICAgc3RhcnRlZCA9IHRydWU7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIFJvdGF0aW5nIFJBIGhvdXIgbGluZXMgZXZlcnkgMyBob3Vyc1xuICAgIGZvciAobGV0IHJhID0gMDsgcmEgPCAyNDsgcmEgKz0gMykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgbGV0IHN0YXJ0ZWQgPSBmYWxzZTtcbiAgICAgIGZvciAobGV0IGRlYyA9IC0zNTsgZGVjIDw9IDg1OyBkZWMgKz0gNSkge1xuICAgICAgICBjb25zdCBza3kgPSByYURlY1RvQWx0QXoocmEsIGRlYywgbHN0SG91cnMpO1xuICAgICAgICBpZiAoc2t5LmFsdCA8IDApIHtcbiAgICAgICAgICBzdGFydGVkID0gZmFsc2U7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcCA9IHByb2plY3RBbHRBelRvRG9tZShza3kuYWx0LCBza3kuYXopO1xuICAgICAgICBjb25zdCB4ID0gY3ggKyBwLm54ICogcmFkaXVzO1xuICAgICAgICBjb25zdCB5ID0gY3kgKyBwLm55ICogcmFkaXVzO1xuICAgICAgICBpZiAoIXN0YXJ0ZWQpIHtcbiAgICAgICAgICBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgICAgIHN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBGaXhlZCBSYWRhciBBbHRpdHVkZSBSaW5ncyAoMzBcdTAwQjAgYW5kIDYwXHUwMEIwKSArIFdhcm5pbmcgWm9uZSByaW5nICgxNVx1MDBCMClcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDZdKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMjAsIDE3NSwgMjI1LCAwLjE4KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgZm9yIChjb25zdCBhbHQgb2YgWzMwLCA2MF0pIHtcbiAgICAgIGNvbnN0IHJyID0gKCg5MCAtIGFsdCkgLyA5MCkgKiByYWRpdXM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgcnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyAxNVx1MDBCMCBIb3Jpem9uIFdhcm5pbmcgem9uZSAoc3VidGxlIGFtYmVyIGRhc2hlZCByaW5nIG9uIHRoZSBXZXN0ZXJuIGhhbGYpXG4gICAgY29uc3Qgd2FyblIgPSAoKDkwIC0gMTUpIC8gOTApICogcmFkaXVzO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI0NSwgMTcyLCA4OCwgMC4yKSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCB3YXJuUiwgLU1hdGguUEkgKiAwLjUsIE1hdGguUEkgKiAwLjUpOyAvLyBSaWdodCBoYWxmID0gV2VzdCAoc2V0dGluZylcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gTWVyaWRpYW4gJiBQcmltZSBWZXJ0aWNhbCBjcm9zc2xpbmVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTIwLCAxNzUsIDIyNSwgMC4xMiknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4IC0gcmFkaXVzLCBjeSk7XG4gICAgY3R4LmxpbmVUbyhjeCArIHJhZGl1cywgY3kpO1xuICAgIGN0eC5tb3ZlVG8oY3gsIGN5IC0gcmFkaXVzKTtcbiAgICBjdHgubGluZVRvKGN4LCBjeSArIHJhZGl1cyk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gWmVuaXRoIHNtYWxsIGNyb3NzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTQzLCAyMTEsIDI1NSwgMC4zNSknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4IC0gNSwgY3kpO1xuICAgIGN0eC5saW5lVG8oY3ggKyA1LCBjeSk7XG4gICAgY3R4Lm1vdmVUbyhjeCwgY3kgLSA1KTtcbiAgICBjdHgubGluZVRvKGN4LCBjeSArIDUpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb25zdGVsbGF0aW9ucyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgbHN0SG91cnM6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEyNSwgMTY4LCAyMjAsIDAuMjQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcblxuICAgIGZvciAoY29uc3QgYyBvZiBDT05TVEVMTEFUSU9OUykge1xuICAgICAgbGV0IHZpc2libGVTZWdzID0gMDtcbiAgICAgIGZvciAoY29uc3QgW1tyYTEsIGRlYzFdLCBbcmEyLCBkZWMyXV0gb2YgYy5saW5lcykge1xuICAgICAgICBjb25zdCBzMSA9IHJhRGVjVG9BbHRBeihyYTEsIGRlYzEsIGxzdEhvdXJzKTtcbiAgICAgICAgY29uc3QgczIgPSByYURlY1RvQWx0QXoocmEyLCBkZWMyLCBsc3RIb3Vycyk7XG4gICAgICAgIGlmIChzMS5hbHQgPCAxICYmIHMyLmFsdCA8IDEpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBwMSA9IHByb2plY3RBbHRBelRvRG9tZShNYXRoLm1heCgwLCBzMS5hbHQpLCBzMS5heik7XG4gICAgICAgIGNvbnN0IHAyID0gcHJvamVjdEFsdEF6VG9Eb21lKE1hdGgubWF4KDAsIHMyLmFsdCksIHMyLmF6KTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGN4ICsgcDEubnggKiByYWRpdXMsIGN5ICsgcDEubnkgKiByYWRpdXMpO1xuICAgICAgICBjdHgubGluZVRvKGN4ICsgcDIubnggKiByYWRpdXMsIGN5ICsgcDIubnkgKiByYWRpdXMpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIHZpc2libGVTZWdzKys7XG4gICAgICB9XG5cbiAgICAgIGlmICh2aXNpYmxlU2VncyA+IDAgJiYgcmFkaXVzID4gMTYwKSB7XG4gICAgICAgIGNvbnN0IGxzID0gcmFEZWNUb0FsdEF6KGMubGFiZWxSYSwgYy5sYWJlbERlYywgbHN0SG91cnMpO1xuICAgICAgICBpZiAobHMuYWx0ID4gOCkge1xuICAgICAgICAgIGNvbnN0IGxwID0gcHJvamVjdEFsdEF6VG9Eb21lKGxzLmFsdCwgbHMuYXopO1xuICAgICAgICAgIGN0eC5mb250ID0gJzEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTQ1LCAxODAsIDIyNSwgMC40MiknO1xuICAgICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgICBjdHguZmlsbFRleHQoYy5uYW1lLnRvVXBwZXJDYXNlKCksIGN4ICsgbHAubnggKiByYWRpdXMsIGN5ICsgbHAubnkgKiByYWRpdXMpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdNZXNzaWVyTWFya2VycyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAgc3RhdGU6IEF0bGFzUmVuZGVyU3RhdGVcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbihzdGF0ZS50aW1lU2VjICogNS4yKTtcblxuICAgIGZvciAoY29uc3Qgb2JqIG9mIE1FU1NJRVJfQ0FUQUxPRykge1xuICAgICAgY29uc3Qgc2t5ID0gcmFEZWNUb0FsdEF6KG9iai5yYSwgb2JqLmRlYywgc3RhdGUubHN0SG91cnMpO1xuICAgICAgaWYgKHNreS5hbHQgPCAwLjIpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBzdGF0dXMgPSBzdGF0ZS5zdGF0dXNlcy5nZXQob2JqLmlkKSA/PyAndW5sb2dnZWQnO1xuICAgICAgY29uc3QgcCA9IHByb2plY3RBbHRBelRvRG9tZShza3kuYWx0LCBza3kuYXopO1xuICAgICAgY29uc3Qgc3ggPSBjeCArIHAubnggKiByYWRpdXM7XG4gICAgICBjb25zdCBzeSA9IGN5ICsgcC5ueSAqIHJhZGl1cztcblxuICAgICAgY29uc3QgaXNMb2NrZWQgPSBzdGF0ZS5sb2NrZWRJZCA9PT0gb2JqLmlkO1xuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gc3RhdGUuaG92ZXJlZElkID09PSBvYmouaWQ7XG4gICAgICBjb25zdCBpc1R1dG9yaWFsID0gc3RhdGUudHV0b3JpYWxUYXJnZXRJZCA9PT0gb2JqLmlkO1xuICAgICAgY29uc3QgaXNTZXR0aW5nU29vbiA9IHN0YXR1cyA9PT0gJ3VubG9nZ2VkJyAmJiBza3kuaG91ckFuZ2xlID4gMCAmJiBza3kuYWx0IDwgMTY7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG5cbiAgICAgIC8vIFR1dG9yaWFsIGd1aWRlIGJlYWNvblxuICAgICAgaWYgKGlzVHV0b3JpYWwgJiYgc3RhdHVzID09PSAndW5sb2dnZWQnKSB7XG4gICAgICAgIGNvbnN0IHRyID0gMTMgKyBwdWxzZSAqIDg7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDEyMCwgMjMwLCAyNTUsICR7KDAuNTUgKyBwdWxzZSAqIDAuNDUpLnRvRml4ZWQoMil9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoc3gsIHN5LCB0ciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEhvcml6b24gc2V0dGluZyB3YXJuaW5nIHB1bHNlXG4gICAgICBpZiAoaXNTZXR0aW5nU29vbikge1xuICAgICAgICBjb25zdCB3ciA9IDkgKyBwdWxzZSAqIDY7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgMTY4LCA3NiwgJHsoMC40NSArIHB1bHNlICogMC41KS50b0ZpeGVkKDIpfSlgO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoc3gsIHN5LCB3ciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIE1hcmtlciBzeW1ib2xcbiAgICAgIGlmIChzdGF0dXMgPT09ICdsb2dnZWQnKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5MiwgMjI0LCAxNjAsIDAuMjUpJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM2Y2YwYjAnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS4zO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoc3gsIHN5LCA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gVW5sb2dnZWQgZGVlcC1za3kgdGFyZ2V0IChuZXV0cmFsIGx1bWlub3VzIHNsYXRlLWN5YW4gdW50aWwgY2xhc3NpZmllZCBzbyB3ZSBkb24ndCBzcG9pbCBpdHMgdHlwZSEpXG4gICAgICAgIGNvbnN0IG1hcmtlckNvbG9yID0gaXNTZXR0aW5nU29vblxuICAgICAgICAgID8gJyNmZmIzNWMnXG4gICAgICAgICAgOiBpc0xvY2tlZCB8fCBpc0hvdmVyZWRcbiAgICAgICAgICA/ICcjYThlY2ZmJ1xuICAgICAgICAgIDogJ3JnYmEoMTgwLCAyMTUsIDI1NSwgMC44NiknO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBtYXJrZXJDb2xvcjtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzTG9ja2VkID8gJ3JnYmEoMTQzLCAyMTEsIDI1NSwgMC4zNSknIDogJ3JnYmEoMTQzLCAyMTEsIDI1NSwgMC4xNCknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gaXNMb2NrZWQgfHwgaXNIb3ZlcmVkID8gMS44IDogMS4xNTtcblxuICAgICAgICAvLyBDcmlzcCBzdGFyLWF0bGFzIGRpYW1vbmQvY2lyY2xlIHJldGljbGUgZG90IChkb2Vzbid0IGdpdmUgYXdheSB0aGUgY2xhc3NpZmljYXRpb24hKVxuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoc3gsIHN5LCBpc0xvY2tlZCA/IDUuNSA6IDQuMSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IG1hcmtlckNvbG9yO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoc3gsIHN5LCAxLjQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cblxuICAgICAgLy8gTGFiZWwgZm9yIGxvY2tlZCwgaG92ZXJlZCwgdHV0b3JpYWwsIHNldHRpbmctc29vbiwgb3IgYnJpZ2h0IGljb25pYyBvYmplY3RzXG4gICAgICBjb25zdCBzaG93TGFiZWwgPVxuICAgICAgICBpc0xvY2tlZCB8fFxuICAgICAgICBpc0hvdmVyZWQgfHxcbiAgICAgICAgaXNUdXRvcmlhbCB8fFxuICAgICAgICBpc1NldHRpbmdTb29uIHx8XG4gICAgICAgIChyYWRpdXMgPiAyMTAgJiYgb2JqLm1hZyA8PSA1LjIgJiYgc3RhdHVzICE9PSAnbG9nZ2VkJyk7XG5cbiAgICAgIGlmIChzaG93TGFiZWwpIHtcbiAgICAgICAgY3R4LmZvbnQgPSBpc0xvY2tlZCB8fCBpc1R1dG9yaWFsID8gJ2JvbGQgMTFweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnIDogJzEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjb25zdCBsYWJlbFRleHQgPVxuICAgICAgICAgIHN0YXR1cyA9PT0gJ2xvZ2dlZCcgfHwgaXNUdXRvcmlhbFxuICAgICAgICAgICAgPyBgJHtvYmouY29kZX0gJHtvYmoubmFtZX1gXG4gICAgICAgICAgICA6IGlzTG9ja2VkXG4gICAgICAgICAgICA/IGAke29iai5jb2RlfSBcdTAwQjcgJHtvYmouY29uc3RlbGxhdGlvbkNvZGV9YFxuICAgICAgICAgICAgOiBvYmouY29kZTtcbiAgICAgICAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQobGFiZWxUZXh0KS53aWR0aDtcbiAgICAgICAgY29uc3QgZmxpcExlZnQgPSBzeCArIHR3ICsgMTggPiBjeCArIHJhZGl1cztcbiAgICAgICAgY29uc3QgYm94WCA9IGZsaXBMZWZ0ID8gc3ggLSB0dyAtIDE0IDogc3ggKyA3O1xuICAgICAgICBjb25zdCB0ZXh0WCA9IGZsaXBMZWZ0ID8gc3ggLSB0dyAtIDExIDogc3ggKyAxMDtcblxuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNSwgOSwgMTgsIDAuOCknO1xuICAgICAgICBjdHguZmlsbFJlY3QoYm94WCwgc3kgLSA3LCB0dyArIDYsIDE0KTtcblxuICAgICAgICBjdHguZmlsbFN0eWxlID1cbiAgICAgICAgICBzdGF0dXMgPT09ICdsb2dnZWQnXG4gICAgICAgICAgICA/IFRZUEVfTUVUQURBVEFbb2JqLnR5cGVdLmNvbG9yXG4gICAgICAgICAgICA6IGlzU2V0dGluZ1Nvb25cbiAgICAgICAgICAgID8gJyNmZmM0NzgnXG4gICAgICAgICAgICA6IGlzTG9ja2VkIHx8IGlzVHV0b3JpYWxcbiAgICAgICAgICAgID8gJyNlOGY3ZmYnXG4gICAgICAgICAgICA6ICdyZ2JhKDIwNSwgMjI1LCAyNTAsIDAuODUpJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGxhYmVsVGV4dCwgdGV4dFgsIHN5ICsgMC41KTtcbiAgICAgIH1cblxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdUZWxlc2NvcGVSZXRpY2xlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICByYWRpdXM6IG51bWJlcixcbiAgICBzdGF0ZTogQXRsYXNSZW5kZXJTdGF0ZVxuICApOiB2b2lkIHtcbiAgICBjb25zdCByeCA9IGN4ICsgc3RhdGUucmV0aWNsZU54ICogcmFkaXVzO1xuICAgIGNvbnN0IHJ5ID0gY3kgKyBzdGF0ZS5yZXRpY2xlTnkgKiByYWRpdXM7XG5cbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gRGFzaGVkIEdvVG8gc2xldyBwYXRoIGlmIGFjdGl2ZWx5IHNsZXdpbmdcbiAgICBpZiAoc3RhdGUuc2xld1RhcmdldE54ICE9PSBudWxsICYmIHN0YXRlLnNsZXdUYXJnZXROeSAhPT0gbnVsbCkge1xuICAgICAgY29uc3QgdHggPSBjeCArIHN0YXRlLnNsZXdUYXJnZXROeCAqIHJhZGl1cztcbiAgICAgIGNvbnN0IHR5ID0gY3kgKyBzdGF0ZS5zbGV3VGFyZ2V0TnkgKiByYWRpdXM7XG4gICAgICBpZiAoTWF0aC5oeXBvdCh0eCAtIHJ4LCB0eSAtIHJ5KSA+IDYpIHtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA1XSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEzMCwgMjE1LCAyNTUsIDAuNDUpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhyeCwgcnkpO1xuICAgICAgICBjdHgubGluZVRvKHR4LCB0eSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgICAvLyBEZXN0aW5hdGlvbiBkaWFtb25kXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEzMCwgMjE1LCAyNTUsIDAuNjUpJztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHR4LCB0eSwgNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgbG9ja2VkID0gc3RhdGUubG9ja2VkSWQgIT09IG51bGw7XG4gICAgY29uc3QgcmV0Q29sb3IgPSBsb2NrZWQgPyAnIzdlZjJmZicgOiAnI2Q2Yjc3OCc7XG4gICAgY29uc3Qgb3V0ZXJSID0gbG9ja2VkID8gMTkgOiAyMjtcblxuICAgIC8vIE91dGVyIHJldGljbGUgcmluZ1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHJldENvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSBsb2NrZWQgPyAxLjggOiAxLjQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocngsIHJ5LCBvdXRlclIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBQcmVjaXNpb24gY3Jvc3NoYWlyIHRpY2tzXG4gICAgY29uc3QgdGlja0luID0gb3V0ZXJSICogMC40NTtcbiAgICBjb25zdCB0aWNrT3V0ID0gb3V0ZXJSICsgNztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhyeCAtIHRpY2tPdXQsIHJ5KTtcbiAgICBjdHgubGluZVRvKHJ4IC0gdGlja0luLCByeSk7XG4gICAgY3R4Lm1vdmVUbyhyeCArIHRpY2tJbiwgcnkpO1xuICAgIGN0eC5saW5lVG8ocnggKyB0aWNrT3V0LCByeSk7XG4gICAgY3R4Lm1vdmVUbyhyeCwgcnkgLSB0aWNrT3V0KTtcbiAgICBjdHgubGluZVRvKHJ4LCByeSAtIHRpY2tJbik7XG4gICAgY3R4Lm1vdmVUbyhyeCwgcnkgKyB0aWNrSW4pO1xuICAgIGN0eC5saW5lVG8ocngsIHJ5ICsgdGlja091dCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIGNvcm5lciBsb2NrIGJyYWNrZXRzIHdoZW4gbG9ja2VkIG9udG8gYSBNZXNzaWVyIG9iamVjdFxuICAgIGlmIChsb2NrZWQpIHtcbiAgICAgIGNvbnN0IGIgPSBvdXRlclIgKyA0O1xuICAgICAgY29uc3QgbGVuID0gNjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEyNiwgMjQyLCAyNTUsIDAuODUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgZm9yIChjb25zdCBbc3gsIHN5XSBvZiBbXG4gICAgICAgIFstMSwgLTFdLFxuICAgICAgICBbMSwgLTFdLFxuICAgICAgICBbMSwgMV0sXG4gICAgICAgIFstMSwgMV0sXG4gICAgICBdKSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhyeCArIHN4ICogYiwgcnkgKyBzeSAqIChiIC0gbGVuKSk7XG4gICAgICAgIGN0eC5saW5lVG8ocnggKyBzeCAqIGIsIHJ5ICsgc3kgKiBiKTtcbiAgICAgICAgY3R4LmxpbmVUbyhyeCArIHN4ICogKGIgLSBsZW4pLCByeSArIHN5ICogYik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SG9yaXpvblJpbmcoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHJhZGl1czogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBNYWluIGx1bWlub3VzIGJyYXNzLWN5YW4gaG9yaXpvbiBib3JkZXJcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNTUsIDE5OCwgMjQwLCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBPdXRlciB0aGluIGJlemVsXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjE0LCAxODMsIDEyMCwgMC4yNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgcmFkaXVzICsgNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEF6aW11dGggZGVncmVlIHRpY2tzIGV2ZXJ5IDE1XHUwMEIwXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTY1LCAyMDAsIDIzOCwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAobGV0IGRlZyA9IDA7IGRlZyA8IDM2MDsgZGVnICs9IDE1KSB7XG4gICAgICBjb25zdCByYWQgPSAoZGVnICogTWF0aC5QSSkgLyAxODA7XG4gICAgICBjb25zdCBtYWpvciA9IGRlZyAlIDQ1ID09PSAwO1xuICAgICAgY29uc3QgcjAgPSByYWRpdXM7XG4gICAgICBjb25zdCByMSA9IHJhZGl1cyArIChtYWpvciA/IDcgOiA0KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oY3ggLSBNYXRoLnNpbihyYWQpICogcjAsIGN5IC0gTWF0aC5jb3MocmFkKSAqIHIwKTtcbiAgICAgIGN0eC5saW5lVG8oY3ggLSBNYXRoLnNpbihyYWQpICogcjEsIGN5IC0gTWF0aC5jb3MocmFkKSAqIHIxKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBDYXJkaW5hbCBkaXJlY3Rpb24gYmFkZ2VzIChOIHRvcCwgRSBsZWZ0LCBTIGJvdHRvbSwgVyByaWdodCBcdTIwMTQgc2t5LXZpZXcgb3JpZW50YXRpb24hKVxuICAgIGNvbnN0IGNhcmRpbmFsczogQXJyYXk8W3N0cmluZywgbnVtYmVyLCBudW1iZXIsIHN0cmluZ10+ID0gW1xuICAgICAgWydOJywgMCwgLTEsICcjOWNkNGZmJ10sXG4gICAgICBbJ0UgXHUwMEI3IFJJU0lORycsIC0xLCAwLCAnIzhmZThjNCddLFxuICAgICAgWydTJywgMCwgMSwgJyM5Y2Q0ZmYnXSxcbiAgICAgIFsnVyBcdTAwQjcgU0VUVElORycsIDEsIDAsICcjZmZjNDc4J10sXG4gICAgXTtcbiAgICBjdHguZm9udCA9ICdib2xkIDExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuXG4gICAgZm9yIChjb25zdCBbbGFiZWwsIGR4LCBkeSwgY29sb3JdIG9mIGNhcmRpbmFscykge1xuICAgICAgY29uc3Qgb2Zmc2V0ID0gcmFkaXVzICsgMTY7XG4gICAgICBsZXQgdHggPSBjeCArIGR4ICogb2Zmc2V0O1xuICAgICAgbGV0IHR5ID0gY3kgKyBkeSAqIG9mZnNldDtcbiAgICAgIGlmIChkeCA9PT0gLTEpIHtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICAgIHR4ID0gY3ggLSByYWRpdXMgLSAxMDtcbiAgICAgIH0gZWxzZSBpZiAoZHggPT09IDEpIHtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgICAgdHggPSBjeCArIHJhZGl1cyArIDEwO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgfVxuICAgICAgLy8gT24gdmVyeSBuYXJyb3cgdmlld3BvcnRzLCB1c2Ugc2hvcnQgJ0UnIC8gJ1cnXG4gICAgICBjb25zdCB0ZXh0ID0gcmFkaXVzIDwgMTc1ICYmIGxhYmVsLmxlbmd0aCA+IDEgPyBsYWJlbFswXSA6IGxhYmVsO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LmZpbGxUZXh0KHRleHQsIHR4LCB0eSk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBGaW5kIHRoZSBjbG9zZXN0IHZpc2libGUgTWVzc2llciBvYmplY3QgdG8gbm9ybWFsaXplZCBkb21lIGNvb3JkaW5hdGVzLlxuICAgKi9cbiAgcHVibGljIGZpbmROZWFyZXN0VmlzaWJsZShcbiAgICBueDogbnVtYmVyLFxuICAgIG55OiBudW1iZXIsXG4gICAgbHN0SG91cnM6IG51bWJlcixcbiAgICBtYXhOb3JtRGlzdDogbnVtYmVyXG4gICk6IE1lc3NpZXJPYmplY3QgfCBudWxsIHtcbiAgICBsZXQgYmVzdDogTWVzc2llck9iamVjdCB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IG1heE5vcm1EaXN0O1xuICAgIGZvciAoY29uc3Qgb2JqIG9mIE1FU1NJRVJfQ0FUQUxPRykge1xuICAgICAgY29uc3Qgc2t5ID0gcmFEZWNUb0FsdEF6KG9iai5yYSwgb2JqLmRlYywgbHN0SG91cnMpO1xuICAgICAgaWYgKHNreS5hbHQgPCAwLjIpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcCA9IHByb2plY3RBbHRBelRvRG9tZShza3kuYWx0LCBza3kuYXopO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QocC5ueCAtIG54LCBwLm55IC0gbnkpO1xuICAgICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgIGJlc3QgPSBvYmo7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0O1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVFMsIE1FU1NJRVJfQ0FUQUxPRywgVFlQRV9MSVNULCBUWVBFX01FVEFEQVRBIH0gZnJvbSAnLi4vZGF0YS9tZXNzaWVyQ2F0YWxvZyc7XG5pbXBvcnQge1xuICBjb21wdXRlTWFyYXRob25SYW5rLFxuICBmb3JtYXRDbG9ja1RpbWUsXG4gIGZvcm1hdERlYyxcbiAgZm9ybWF0UkEsXG4gIGZvcm1hdFRpbWVyLFxuICByYURlY1RvQWx0QXosXG59IGZyb20gJy4uL3N5c3RlbXMvYXN0cm9ub215JztcbmltcG9ydCB7IENvbmNlcHRJZCwgTWVzc2llck9iamVjdCwgTWVzc2llclR5cGUsIE9iamVjdFN0YXR1cywgU2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQ2FsbGJhY2tzIHtcbiAgb25TdGFydDogKHdpdGhUdXRvcmlhbDogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25DbGFzc2lmeTogKHR5cGU6IE1lc3NpZXJUeXBlKSA9PiB2b2lkO1xuICBvbkdvVG9RdWVyeTogKHF1ZXJ5OiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uTmV4dFNldHRpbmc6ICgpID0+IHZvaWQ7XG4gIG9uU2xld1RvSWQ6IChpZDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkZvY3VzQ2hhbmdlOiAodmFsdWU6IG51bWJlcikgPT4gdm9pZDtcbiAgb25BdXRvRm9jdXM6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlU2xld01vZGU6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25Ta2lwVHV0b3JpYWw6ICgpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxBY3Rpb246ICgpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxGaW5pc2g6ICgpID0+IHZvaWQ7XG4gIG9uTW9kYWxQYXVzZUNoYW5nZTogKHBhdXNlZDogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25PcGVuR3VpZGU6ICgpID0+IHZvaWQ7XG4gIG9uUmVwbGF5OiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgY2I6IEh1ZENhbGxiYWNrcztcbiAgcHJpdmF0ZSBjbGFzc2lmeUJ1dHRvbnM6IE1hcDxNZXNzaWVyVHlwZSwgSFRNTEJ1dHRvbkVsZW1lbnQ+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIHRvYXN0VGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlRmlsdGVyOiAnYWxsJyB8ICdsb2dnZWQnIHwgJ3Zpc2libGUnIHwgJ21pc3NlZCcgPSAnYWxsJztcbiAgcHJpdmF0ZSB1cmdlbnRUYXJnZXRJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaXNDb2Fyc2VQb2ludGVyID0gZmFsc2U7XG5cbiAgLy8gQ2FjaGVkIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgZWxUaXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVGl0bGVSZWNvcmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ2hrVHV0b3JpYWw6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTa3lDbG9jazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxOaWdodEZpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkTG9nZ2VkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEh1ZFRpbWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsSG9yaXpvbkFsZXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEhvcml6b25BbGVydFRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVG9hc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVGFyZ2V0Q29kZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUYXJnZXRTdWI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29vcmRSZWFkb3V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEV5ZXBpZWNlQ2x1ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxFeWVwaWVjZU1hZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxGb2N1c1NsaWRlcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0blNsZXdNb2RlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENsYXNzaWZ5U3RhdHVzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEdvVG9JbnB1dDogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBlbFR1dEJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUdXRTdGVwTGFiZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVHV0VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVHV0Qm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUdXRBY3Rpb25CdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsVHV0TmV4dEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb25jZXB0TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29uY2VwdEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbmNlcHRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb25jZXB0Qm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDb25jZXB0VGlwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbExvZ2Jvb2tNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxMb2dib29rR3JpZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxMb2dib29rU2VhcmNoOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGVsQ2VydE1vZGFsOiBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcihjYjogSHVkQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYiA9IGNiO1xuICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuXG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheSA9IHRoaXMucmVxKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5lbFRpdGxlUmVjb3JkID0gdGhpcy5yZXEoJ3RpdGxlLXJlY29yZCcpO1xuICAgIHRoaXMuZWxDaGtUdXRvcmlhbCA9IHRoaXMucmVxKCdjaGstdHV0b3JpYWwnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuZWxTa3lDbG9jayA9IHRoaXMucmVxKCdza3ktY2xvY2snKTtcbiAgICB0aGlzLmVsTmlnaHRGaWxsID0gdGhpcy5yZXEoJ25pZ2h0LWZpbGwnKTtcbiAgICB0aGlzLmVsSHVkTG9nZ2VkID0gdGhpcy5yZXEoJ2h1ZC1sb2dnZWQnKTtcbiAgICB0aGlzLmVsSHVkU2NvcmUgPSB0aGlzLnJlcSgnaHVkLXNjb3JlJyk7XG4gICAgdGhpcy5lbEh1ZFRpbWVyID0gdGhpcy5yZXEoJ2h1ZC10aW1lcicpO1xuICAgIHRoaXMuZWxCdG5NdXRlID0gdGhpcy5yZXEoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbEhvcml6b25BbGVydCA9IHRoaXMucmVxKCdob3Jpem9uLWFsZXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbEhvcml6b25BbGVydFRleHQgPSB0aGlzLnJlcSgnaG9yaXpvbi1hbGVydC10ZXh0Jyk7XG4gICAgdGhpcy5lbFRvYXN0ID0gdGhpcy5yZXEoJ3RvYXN0LWJhbm5lcicpO1xuICAgIHRoaXMuZWxUYXJnZXRDb2RlID0gdGhpcy5yZXEoJ3RhcmdldC1jb2RlJyk7XG4gICAgdGhpcy5lbFRhcmdldFN1YiA9IHRoaXMucmVxKCd0YXJnZXQtc3ViJyk7XG4gICAgdGhpcy5lbENvb3JkUmVhZG91dCA9IHRoaXMucmVxKCdjb29yZC1yZWFkb3V0Jyk7XG4gICAgdGhpcy5lbEV5ZXBpZWNlQ2x1ZSA9IHRoaXMucmVxKCdleWVwaWVjZS1jbHVlJyk7XG4gICAgdGhpcy5lbEV5ZXBpZWNlTWFnID0gdGhpcy5yZXEoJ2V5ZXBpZWNlLW1hZycpO1xuICAgIHRoaXMuZWxGb2N1c1NsaWRlciA9IHRoaXMucmVxKCdmb2N1cy1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuZWxCdG5TbGV3TW9kZSA9IHRoaXMucmVxKCdidG4tc2xldy1tb2RlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbENsYXNzaWZ5U3RhdHVzID0gdGhpcy5yZXEoJ2NsYXNzaWZ5LXN0YXR1cycpO1xuICAgIHRoaXMuZWxHb1RvSW5wdXQgPSB0aGlzLnJlcSgnZ290by1pbnB1dCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy5lbFR1dEJhbm5lciA9IHRoaXMucmVxKCd0dXRvcmlhbC1iYW5uZXInKTtcbiAgICB0aGlzLmVsVHV0U3RlcExhYmVsID0gdGhpcy5yZXEoJ3R1dC1zdGVwLWxhYmVsJyk7XG4gICAgdGhpcy5lbFR1dFRpdGxlID0gdGhpcy5yZXEoJ3R1dC10aXRsZScpO1xuICAgIHRoaXMuZWxUdXRCb2R5ID0gdGhpcy5yZXEoJ3R1dC1ib2R5Jyk7XG4gICAgdGhpcy5lbFR1dEFjdGlvbkJ0biA9IHRoaXMucmVxKCdidG4tdHV0LWFjdGlvbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZWxUdXROZXh0QnRuID0gdGhpcy5yZXEoJ2J0bi10dXQtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZWxDb25jZXB0TW9kYWwgPSB0aGlzLnJlcSgnY29uY2VwdC1tb2RhbCcpO1xuICAgIHRoaXMuZWxDb25jZXB0QmFkZ2UgPSB0aGlzLnJlcSgnY29uY2VwdC1iYWRnZScpO1xuICAgIHRoaXMuZWxDb25jZXB0VGl0bGUgPSB0aGlzLnJlcSgnY29uY2VwdC10aXRsZScpO1xuICAgIHRoaXMuZWxDb25jZXB0Qm9keSA9IHRoaXMucmVxKCdjb25jZXB0LWJvZHknKTtcbiAgICB0aGlzLmVsQ29uY2VwdFRpcCA9IHRoaXMucmVxKCdjb25jZXB0LXRpcCcpO1xuICAgIHRoaXMuZWxMb2dib29rTW9kYWwgPSB0aGlzLnJlcSgnbG9nYm9vay1tb2RhbCcpO1xuICAgIHRoaXMuZWxMb2dib29rR3JpZCA9IHRoaXMucmVxKCdsb2dib29rLWdyaWQnKTtcbiAgICB0aGlzLmVsTG9nYm9va1NlYXJjaCA9IHRoaXMucmVxKCdsb2dib29rLXNlYXJjaCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy5lbENlcnRNb2RhbCA9IHRoaXMucmVxKCdjZXJ0LW1vZGFsJyk7XG5cbiAgICB0aGlzLmJ1aWxkQ2xhc3NpZnlCdXR0b25zKCk7XG4gICAgdGhpcy53aXJlRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIHJlcShpZDogc3RyaW5nKTogSFRNTEVsZW1lbnQge1xuICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBET00gZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gZWw7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQ2xhc3NpZnlCdXR0b25zKCk6IHZvaWQge1xuICAgIGNvbnN0IGdyaWQgPSB0aGlzLnJlcSgnY2xhc3NpZnktZ3JpZCcpO1xuICAgIGdyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBtZXRhIG9mIFRZUEVfTElTVCkge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2NsYXNzaWZ5LWJ0bic7XG4gICAgICBidG4uZGF0YXNldC50eXBlID0gbWV0YS5pZDtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjbGFzc2lmeS10b3BcIj5cbiAgICAgICAgICA8c3BhbiBzdHlsZT1cImNvbG9yOiR7bWV0YS5jb2xvcn1cIj4ke21ldGEubGFiZWx9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2xhc3NpZnkta2V5XCI+JHttZXRhLmtleUhpbnR9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNsYXNzaWZ5LXRpcFwiPiR7bWV0YS5zdW1tYXJ5fTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DbGFzc2lmeShtZXRhLmlkKSk7XG4gICAgICBncmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB0aGlzLmNsYXNzaWZ5QnV0dG9ucy5zZXQobWV0YS5pZCwgYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHdpcmVFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5yZXEoJ2J0bi1zdGFydCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblN0YXJ0KHRoaXMuZWxDaGtUdXRvcmlhbC5jaGVja2VkKTtcbiAgICB9KTtcbiAgICB0aGlzLnJlcSgnYnRuLWF1dG9mb2N1cycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkF1dG9Gb2N1cygpKTtcbiAgICB0aGlzLmVsRm9jdXNTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uRm9jdXNDaGFuZ2UoTnVtYmVyKHRoaXMuZWxGb2N1c1NsaWRlci52YWx1ZSkpO1xuICAgIH0pO1xuICAgIHRoaXMuZWxCdG5TbGV3TW9kZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVTbGV3TW9kZSgpKTtcbiAgICB0aGlzLmVsQnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCkpO1xuICAgIHRoaXMucmVxKCdidG4tbmV4dC10YXJnZXQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25OZXh0U2V0dGluZygpKTtcbiAgICB0aGlzLnJlcSgnYnRuLWdvdG8tc2xldycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zdWJtaXRHb1RvKCkpO1xuICAgIHRoaXMuZWxHb1RvSW5wdXQuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN1Ym1pdEdvVG8oKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLmVsSG9yaXpvbkFsZXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMudXJnZW50VGFyZ2V0SWQgIT09IG51bGwpIHtcbiAgICAgICAgdGhpcy5jYi5vblNsZXdUb0lkKHRoaXMudXJnZW50VGFyZ2V0SWQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jYi5vbk5leHRTZXR0aW5nKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlcSgnYnRuLXR1dC1za2lwJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU2tpcFR1dG9yaWFsKCkpO1xuICAgIHRoaXMuZWxUdXRBY3Rpb25CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVHV0b3JpYWxBY3Rpb24oKSk7XG4gICAgdGhpcy5lbFR1dE5leHRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVHV0b3JpYWxGaW5pc2goKSk7XG5cbiAgICB0aGlzLnJlcSgnYnRuLWNvbmNlcHQtb2snKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZWxDb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgdGhpcy5zeW5jTW9kYWxQYXVzZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXEoJ2J0bi1ndWlkZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbk9wZW5HdWlkZSgpKTtcbiAgICB0aGlzLnJlcSgnYnRuLWxvZ2Jvb2stY2xvc2UnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZWxMb2dib29rTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgdGhpcy5zeW5jTW9kYWxQYXVzZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbExvZ2Jvb2tTZWFyY2guYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmVsTG9nYm9va01vZGFsLmRpc3BhdGNoRXZlbnQobmV3IEN1c3RvbUV2ZW50KCdyZWZyZXNoLWxvZ2Jvb2snKSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBmaWx0ZXJCdG5zID0gdGhpcy5lbExvZ2Jvb2tNb2RhbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtZmlsdGVyXScpO1xuICAgIGZpbHRlckJ0bnMuZm9yRWFjaCgoYikgPT4ge1xuICAgICAgYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgZmlsdGVyQnRucy5mb3JFYWNoKCh4KSA9PiB4LmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpKTtcbiAgICAgICAgYi5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgICAgdGhpcy5hY3RpdmVGaWx0ZXIgPSAoYi5kYXRhc2V0LmZpbHRlciBhcyAnYWxsJyB8ICdsb2dnZWQnIHwgJ3Zpc2libGUnIHwgJ21pc3NlZCcpID8/ICdhbGwnO1xuICAgICAgICB0aGlzLmVsTG9nYm9va01vZGFsLmRpc3BhdGNoRXZlbnQobmV3IEN1c3RvbUV2ZW50KCdyZWZyZXNoLWxvZ2Jvb2snKSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVxKCdidG4tY2VydC1wcmludCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gd2luZG93LnByaW50KCkpO1xuICAgIHRoaXMucmVxKCdidG4tY2VydC1yZXBsYXknKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZWxDZXJ0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgdGhpcy5jYi5vblJlcGxheSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdWJtaXRHb1RvKCk6IHZvaWQge1xuICAgIGNvbnN0IHZhbCA9IHRoaXMuZWxHb1RvSW5wdXQudmFsdWUudHJpbSgpO1xuICAgIGlmICghdmFsKSByZXR1cm47XG4gICAgdGhpcy5jYi5vbkdvVG9RdWVyeSh2YWwpO1xuICAgIHRoaXMuZWxHb1RvSW5wdXQuYmx1cigpO1xuICB9XG5cbiAgcHVibGljIGJpbmRMb2dib29rT3BlbmVyKGdldFNuYXBzaG90OiAoKSA9PiB7IHN0YXR1c2VzOiBNYXA8bnVtYmVyLCBPYmplY3RTdGF0dXM+OyBsc3RIb3VyczogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICBjb25zdCBvcGVuID0gKCkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXJMb2dib29rKGdldFNuYXBzaG90KCkuc3RhdHVzZXMsIGdldFNuYXBzaG90KCkubHN0SG91cnMpO1xuICAgICAgdGhpcy5lbExvZ2Jvb2tNb2RhbC5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gICAgICB0aGlzLnN5bmNNb2RhbFBhdXNlKCk7XG4gICAgfTtcbiAgICB0aGlzLnJlcSgnYnRuLWxvZ2Jvb2snKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG9wZW4pO1xuICAgIHRoaXMucmVxKCdidG4tY2VydC1sb2dib29rJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVsQ2VydE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIG9wZW4oKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsTG9nYm9va01vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ3JlZnJlc2gtbG9nYm9vaycsICgpID0+IHtcbiAgICAgIGNvbnN0IHNuYXAgPSBnZXRTbmFwc2hvdCgpO1xuICAgICAgdGhpcy5yZW5kZXJMb2dib29rKHNuYXAuc3RhdHVzZXMsIHNuYXAubHN0SG91cnMpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGlzQW55TW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICB0aGlzLmVsQ29uY2VwdE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnb3BlbicpIHx8XG4gICAgICB0aGlzLmVsTG9nYm9va01vZGFsLmNsYXNzTGlzdC5jb250YWlucygnb3BlbicpIHx8XG4gICAgICB0aGlzLmVsQ2VydE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnb3BlbicpXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY01vZGFsUGF1c2UoKTogdm9pZCB7XG4gICAgdGhpcy5jYi5vbk1vZGFsUGF1c2VDaGFuZ2UodGhpcy5pc0FueU1vZGFsT3BlbigpKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVUaXRsZVJlY29yZChzYXZlOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIGNvbnN0IGJhZGdlID0gc2F2ZS5ncmFuZEFzdHJvbm9tZXJVbmxvY2tlZCA/ICcgXHUwMEI3IFx1MjYwNSBHcmFuZCBBc3Ryb25vbWVyJyA6ICcnO1xuICAgIHRoaXMuZWxUaXRsZVJlY29yZC50ZXh0Q29udGVudCA9IGBCZXN0IE1hcmF0aG9uOiAke3NhdmUuYmVzdExvZ2dlZH0gLyAxMTAgTG9nZ2VkIFx1MDBCNyBIaWdoIFNjb3JlOiAke3NhdmUuaGlnaFNjb3JlfSR7YmFkZ2V9YDtcbiAgICB0aGlzLmVsQ2hrVHV0b3JpYWwuY2hlY2tlZCA9ICFzYXZlLnR1dG9yaWFsQ29tcGxldGVkO1xuICB9XG5cbiAgcHVibGljIHNldFRpdGxlVmlzaWJsZSh2aXNpYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5lbFRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhdmlzaWJsZSk7XG4gICAgZG9jdW1lbnQuYm9keS5jbGFzc0xpc3QudG9nZ2xlKCd0aXRsZS1hY3RpdmUnLCB2aXNpYmxlKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZExhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5lbEJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBdWRpbzogT2ZmJyA6ICdBdWRpbzogT24nO1xuICB9XG5cbiAgcHVibGljIHNldFNsZXdNb2RlTGFiZWwobW9kZTogJ2Zhc3QnIHwgJ2ZpbmUnKTogdm9pZCB7XG4gICAgdGhpcy5lbEJ0blNsZXdNb2RlLnRleHRDb250ZW50ID0gbW9kZSA9PT0gJ2Zhc3QnID8gJ0Zhc3QnIDogJ0ZpbmUnO1xuICAgIHRoaXMuZWxCdG5TbGV3TW9kZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBtb2RlID09PSAnZmluZScpO1xuICB9XG5cbiAgcHVibGljIHNldEZvY3VzVmFsdWUodmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsRm9jdXNTbGlkZXIudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZCh2YWwpKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVUb3BCYXIoXG4gICAgbmlnaHRQcm9ncmVzczogbnVtYmVyLFxuICAgIGxvZ2dlZENvdW50OiBudW1iZXIsXG4gICAgc2NvcmU6IG51bWJlcixcbiAgICByZW1haW5pbmdTZWNvbmRzOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5lbFNreUNsb2NrLnRleHRDb250ZW50ID0gZm9ybWF0Q2xvY2tUaW1lKG5pZ2h0UHJvZ3Jlc3MpO1xuICAgIHRoaXMuZWxOaWdodEZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1pbigxMDAsIE1hdGgubWF4KDAsIG5pZ2h0UHJvZ3Jlc3MgKiAxMDApKS50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuZWxIdWRMb2dnZWQudGV4dENvbnRlbnQgPSBgJHtsb2dnZWRDb3VudH0gLyAxMTBgO1xuICAgIHRoaXMuZWxIdWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzY29yZSk7XG4gICAgdGhpcy5lbEh1ZFRpbWVyLnRleHRDb250ZW50ID0gZm9ybWF0VGltZXIocmVtYWluaW5nU2Vjb25kcyk7XG4gICAgdGhpcy5lbEh1ZFRpbWVyLmNsYXNzTGlzdC50b2dnbGUoJ3dhcm4nLCByZW1haW5pbmdTZWNvbmRzIDw9IDQ1KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVIb3Jpem9uQWxlcnQodXJnZW50T2JqOiBNZXNzaWVyT2JqZWN0IHwgbnVsbCwgYWx0RGVnOiBudW1iZXIsIHVyZ2VudENvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXVyZ2VudE9iaiB8fCB1cmdlbnRDb3VudCA8PSAwKSB7XG4gICAgICB0aGlzLnVyZ2VudFRhcmdldElkID0gbnVsbDtcbiAgICAgIHRoaXMuZWxIb3Jpem9uQWxlcnQuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnVyZ2VudFRhcmdldElkID0gdXJnZW50T2JqLmlkO1xuICAgIGNvbnN0IG1vcmUgPSB1cmdlbnRDb3VudCA+IDEgPyBgICgrJHt1cmdlbnRDb3VudCAtIDF9KWAgOiAnJztcbiAgICB0aGlzLmVsSG9yaXpvbkFsZXJ0VGV4dC50ZXh0Q29udGVudCA9IGBIb3Jpem9uIFdhcm5pbmc6ICR7dXJnZW50T2JqLmNvZGV9IHNldHRpbmcgKCR7TWF0aC5tYXgoMSwgTWF0aC5yb3VuZChhbHREZWcpKX1cdTAwQjApJHttb3JlfSBcdTAwQjcgVGFwIHRvIFNsZXdgO1xuICAgIHRoaXMuZWxIb3Jpem9uQWxlcnQuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUV5ZXBpZWNlUGFuZWwoXG4gICAgdGFyZ2V0OiBNZXNzaWVyT2JqZWN0IHwgbnVsbCxcbiAgICBzdGF0dXM6IE9iamVjdFN0YXR1cyB8IG51bGwsXG4gICAgcmE6IG51bWJlcixcbiAgICBkZWM6IG51bWJlcixcbiAgICBhbHQ6IG51bWJlcixcbiAgICBhejogbnVtYmVyLFxuICAgIGZvY3VzRXJyb3I6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICB0aGlzLmVsQ29vcmRSZWFkb3V0LmlubmVySFRNTCA9IGBSQSAke2Zvcm1hdFJBKHJhKX0gXHUwMEI3IERlYyAke2Zvcm1hdERlYyhkZWMpfTxiciAvPkFsdCAke01hdGgucm91bmQoYWx0KX1cdTAwQjAgXHUwMEI3IEF6ICR7U3RyaW5nKE1hdGgucm91bmQoYXopKS5wYWRTdGFydCgzLCAnMCcpfVx1MDBCMGA7XG5cbiAgICBpZiAoIXRhcmdldCkge1xuICAgICAgdGhpcy5lbFRhcmdldENvZGUudGV4dENvbnRlbnQgPSAnT3BlbiBTa3knO1xuICAgICAgdGhpcy5lbFRhcmdldFN1Yi50ZXh0Q29udGVudCA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICAgID8gJ1RhcCBvciBkcmFnIHN0YXIgY2hhcnQgdG8gYWltIHJldGljbGUnXG4gICAgICAgIDogJ0NsaWNrLCBkcmFnLCBvciB1c2UgV0FTRC9BcnJvd3MgdG8gc2xldyc7XG4gICAgICB0aGlzLmVsRXllcGllY2VDbHVlLnRleHRDb250ZW50ID1cbiAgICAgICAgJ1NjYW4gdGhlIHN0YXIgYXRsYXMgb3IgdXNlIHRoZSBHb1RvIGNvbXB1dGVyIHRvIGNlbnRlciBhbnkgTWVzc2llciBkZWVwLXNreSBtYXJrZXIuJztcbiAgICAgIHRoaXMuZWxFeWVwaWVjZU1hZy50ZXh0Q29udGVudCA9ICc0MFx1MDBENyc7XG4gICAgICB0aGlzLmVsQ2xhc3NpZnlTdGF0dXMudGV4dENvbnRlbnQgPSAnTm8gVGFyZ2V0IExvY2tlZCc7XG4gICAgICB0aGlzLmNsYXNzaWZ5QnV0dG9ucy5mb3JFYWNoKChidG4pID0+IChidG4uZGlzYWJsZWQgPSB0cnVlKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgbWFnID0gdGFyZ2V0LnNpemVBcmNtaW4gPiA0MCA/ICc0MFx1MDBENycgOiB0YXJnZXQuc2l6ZUFyY21pbiA+IDEyID8gJzY1XHUwMEQ3JyA6ICcxMjBcdTAwRDcnO1xuICAgIHRoaXMuZWxFeWVwaWVjZU1hZy50ZXh0Q29udGVudCA9IG1hZztcblxuICAgIGlmIChzdGF0dXMgPT09ICdsb2dnZWQnKSB7XG4gICAgICB0aGlzLmVsVGFyZ2V0Q29kZS50ZXh0Q29udGVudCA9IGAke3RhcmdldC5jb2RlfSBcdTAwQjcgJHt0YXJnZXQubmFtZX1gO1xuICAgICAgdGhpcy5lbFRhcmdldFN1Yi50ZXh0Q29udGVudCA9IGAke1RZUEVfTUVUQURBVEFbdGFyZ2V0LnR5cGVdLmxhYmVsfSBcdTAwQjcgJHt0YXJnZXQuY29uc3RlbGxhdGlvbn0gXHUwMEI3IE1hZyAke3RhcmdldC5tYWcudG9GaXhlZCgxKX1gO1xuICAgICAgdGhpcy5lbEV5ZXBpZWNlQ2x1ZS50ZXh0Q29udGVudCA9IGBMb2dnZWQhICR7dGFyZ2V0LmZhY3R9YDtcbiAgICAgIHRoaXMuZWxDbGFzc2lmeVN0YXR1cy50ZXh0Q29udGVudCA9ICdBbHJlYWR5IExvZ2dlZCc7XG4gICAgICB0aGlzLmNsYXNzaWZ5QnV0dG9ucy5mb3JFYWNoKChidG4pID0+IChidG4uZGlzYWJsZWQgPSB0cnVlKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIERvIG5vdCByZXZlYWwgdGhlIGNvbW1vbiBuYW1lIGlmIGl0IHNwb2lscyB0aGUgYXN0cm9waHlzaWNhbCB0eXBlIChlLmcuIFwiQ3JhYiBOZWJ1bGFcIiAvIFwiV2hpcmxwb29sIEdhbGF4eVwiKSFcbiAgICAgIHRoaXMuZWxUYXJnZXRDb2RlLnRleHRDb250ZW50ID0gYCR7dGFyZ2V0LmNvZGV9IFx1MDBCNyBVbmNsYXNzaWZpZWRgO1xuICAgICAgdGhpcy5lbFRhcmdldFN1Yi50ZXh0Q29udGVudCA9IGBDb25zdGVsbGF0aW9uOiAke3RhcmdldC5jb25zdGVsbGF0aW9ufSBcdTAwQjcgTWFnICR7dGFyZ2V0Lm1hZy50b0ZpeGVkKDEpfWA7XG4gICAgICB0aGlzLmVsRXllcGllY2VDbHVlLnRleHRDb250ZW50ID1cbiAgICAgICAgZm9jdXNFcnJvciA+IDAuMjhcbiAgICAgICAgICA/ICdWaWV3IGlzIHNsaWdodGx5IHNvZnQgXHUyMDE0IGFkanVzdCB0aGUgRm9jdXMgc2xpZGVyIChvciB0YXAgU2hhcnApIHRvIGNsYXJpZnkgdGhlIHNrZXRjaCEnXG4gICAgICAgICAgOiBgRXllcGllY2UgQ2x1ZTogJHt0YXJnZXQuZXllcGllY2VIaW50fWA7XG4gICAgICB0aGlzLmVsQ2xhc3NpZnlTdGF0dXMudGV4dENvbnRlbnQgPSAnU2VsZWN0IFR5cGUgKDFcdTIwMTM1KSc7XG4gICAgICB0aGlzLmNsYXNzaWZ5QnV0dG9ucy5mb3JFYWNoKChidG4pID0+IChidG4uZGlzYWJsZWQgPSBmYWxzZSkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCB0b25lOiAnbmV1dHJhbCcgfCAnZ29vZCcgfCAnYmFkJyB8ICd3YXJuJyA9ICduZXV0cmFsJyk6IHZvaWQge1xuICAgIHRoaXMuZWxUb2FzdC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5lbFRvYXN0LmNsYXNzTmFtZSA9IGBzaG93ICR7dG9uZX1gO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZW91dCAhPT0gbnVsbCkgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZW91dCk7XG4gICAgdGhpcy50b2FzdFRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmVsVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICAgIH0sIDMyMDApO1xuICB9XG5cbiAgcHVibGljIHNob3dDb25jZXB0TW9kYWwoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGNvbnN0IGluZm8gPSBDT05DRVBUU1tpZF07XG4gICAgaWYgKCFpbmZvKSByZXR1cm47XG4gICAgdGhpcy5lbENvbmNlcHRCYWRnZS50ZXh0Q29udGVudCA9IGluZm8uYmFkZ2U7XG4gICAgdGhpcy5lbENvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGluZm8udGl0bGU7XG4gICAgdGhpcy5lbENvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gaW5mby5ib2R5O1xuICAgIHRoaXMuZWxDb25jZXB0VGlwLnRleHRDb250ZW50ID0gYFJlYWwtV29ybGQgQXN0cm9ub215OiAke2luZm8ucmVhbFdvcmxkVGlwfWA7XG4gICAgdGhpcy5lbENvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gICAgdGhpcy5zeW5jTW9kYWxQYXVzZSgpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVR1dG9yaWFsU3RlcChzdGVwOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoc3RlcCA8IDApIHtcbiAgICAgIHRoaXMuZWxUdXRCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmVsVHV0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmVsVHV0U3RlcExhYmVsLnRleHRDb250ZW50ID0gYFRVVE9SSUFMIFx1MDBCNyBTVEVQICR7c3RlcCArIDF9IE9GIDRgO1xuXG4gICAgaWYgKHN0ZXAgPT09IDApIHtcbiAgICAgIHRoaXMuZWxUdXRUaXRsZS50ZXh0Q29udGVudCA9ICcxLiBTbGV3IHRvIHRoZSBPcmlvbiBOZWJ1bGEgKE00MiknO1xuICAgICAgdGhpcy5lbFR1dEJvZHkudGV4dENvbnRlbnQgPSB0aGlzLmlzQ29hcnNlUG9pbnRlclxuICAgICAgICA/ICdUYXAgdGhlIHB1bHNpbmcgY3lhbiBNNDIgbWFya2VyIG9uIHRoZSBzdGFyIGNoYXJ0IChvciB0YXAgXCJTbGV3IHRvIE00MlwiIGJlbG93KSB0byBhaW0geW91ciBjb21wdXRlcml6ZWQgdGVsZXNjb3BlLidcbiAgICAgICAgOiAnQ2xpY2sgdGhlIHB1bHNpbmcgY3lhbiBNNDIgbWFya2VyIG9uIHRoZSBzdGFyIGNoYXJ0LCBkcmFnIHRoZSByZXRpY2xlLCBvciB1c2UgV0FTRC9BcnJvd3MgdG8gYWltIGF0IE00Mi4nO1xuICAgICAgdGhpcy5lbFR1dEFjdGlvbkJ0bi5zdHlsZS5kaXNwbGF5ID0gJ2lubGluZS1ibG9jayc7XG4gICAgICB0aGlzLmVsVHV0QWN0aW9uQnRuLnRleHRDb250ZW50ID0gJ1NsZXcgdG8gTTQyJztcbiAgICAgIHRoaXMuZWxUdXROZXh0QnRuLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgfSBlbHNlIGlmIChzdGVwID09PSAxKSB7XG4gICAgICB0aGlzLmVsVHV0VGl0bGUudGV4dENvbnRlbnQgPSAnMi4gRm9jdXMgdGhlIEV5ZXBpZWNlIFNrZXRjaCc7XG4gICAgICB0aGlzLmVsVHV0Qm9keS50ZXh0Q29udGVudCA9XG4gICAgICAgICdMb29rIGF0IHRoZSBjaXJjdWxhciBleWVwaWVjZSEgTTQyIGlzIHNsaWdodGx5IG91dCBvZiBmb2N1cy4gU2xpZGUgdGhlIEZvY3VzIGtub2IgdG93YXJkIGNlbnRlciAob3IgdGFwIFwiU2hhcnBcIikgdG8gYnJpbmcgdGhlIGdsb3dpbmcgZ2FzIHdpc3BzIGludG8gY3Jpc3AgZm9jdXMuJztcbiAgICAgIHRoaXMuZWxUdXRBY3Rpb25CdG4uc3R5bGUuZGlzcGxheSA9ICdpbmxpbmUtYmxvY2snO1xuICAgICAgdGhpcy5lbFR1dEFjdGlvbkJ0bi50ZXh0Q29udGVudCA9ICdBdXRvLUZvY3VzIE5vdyc7XG4gICAgICB0aGlzLmVsVHV0TmV4dEJ0bi5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgIH0gZWxzZSBpZiAoc3RlcCA9PT0gMikge1xuICAgICAgdGhpcy5lbFR1dFRpdGxlLnRleHRDb250ZW50ID0gJzMuIENsYXNzaWZ5IFdoYXQgWW91IFNlZSc7XG4gICAgICB0aGlzLmVsVHV0Qm9keS50ZXh0Q29udGVudCA9XG4gICAgICAgICdOb3RpY2UgdGhlIGJpbGxvd2luZyBtaXN0eSBjbG91ZHMgYXJvdW5kIHlvdW5nIHN0YXJzISBVbmRlciBcIkNsYXNzaWZ5IFRhcmdldFwiLCBjaG9vc2UgXCJEaWZmdXNlIE5lYnVsYVwiIChvciBwcmVzcyBrZXkgMikgdG8gbG9nIE00MiBhbmQgZWFybiBib251cyB0aW1lLic7XG4gICAgICB0aGlzLmVsVHV0QWN0aW9uQnRuLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgICB0aGlzLmVsVHV0TmV4dEJ0bi5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsVHV0VGl0bGUudGV4dENvbnRlbnQgPSAnNC4gQmVhdCB0aGUgV2VzdGVybiBIb3Jpem9uISc7XG4gICAgICB0aGlzLmVsVHV0Qm9keS50ZXh0Q29udGVudCA9XG4gICAgICAgICdBd2Vzb21lIGRpc2NvdmVyeSEgQXMgRWFydGggcm90YXRlcyBmcm9tIER1c2sgdG8gRGF3biwgd2VzdGVybiB0YXJnZXRzIHNpbmsgdG93YXJkIHRoZSByaWdodCBlZGdlIChXIFx1MDBCNyBTRVRUSU5HKSBhbmQgcHVsc2UgYW1iZXIuIFVzZSBcIk5leHQgU2V0dGluZ1wiIG9yIEdvVG8gdG8gY2F0Y2ggdGhlbSBiZWZvcmUgdGhleSBzZXQhJztcbiAgICAgIHRoaXMuZWxUdXRBY3Rpb25CdG4uc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgIHRoaXMuZWxUdXROZXh0QnRuLnN0eWxlLmRpc3BsYXkgPSAnaW5saW5lLWJsb2NrJztcbiAgICAgIHRoaXMuZWxUdXROZXh0QnRuLnRleHRDb250ZW50ID0gJ1N0YXJ0IEh1bnRpbmchJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyTG9nYm9vayhzdGF0dXNlczogTWFwPG51bWJlciwgT2JqZWN0U3RhdHVzPiwgbHN0SG91cnM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHEgPSB0aGlzLmVsTG9nYm9va1NlYXJjaC52YWx1ZS50cmltKCkudG9Mb3dlckNhc2UoKTtcbiAgICB0aGlzLmVsTG9nYm9va0dyaWQuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBjb25zdCBmcmFnID0gZG9jdW1lbnQuY3JlYXRlRG9jdW1lbnRGcmFnbWVudCgpO1xuICAgIGxldCBzaG93biA9IDA7XG5cbiAgICBmb3IgKGNvbnN0IG9iaiBvZiBNRVNTSUVSX0NBVEFMT0cpIHtcbiAgICAgIGNvbnN0IHN0ID0gc3RhdHVzZXMuZ2V0KG9iai5pZCkgPz8gJ3VubG9nZ2VkJztcbiAgICAgIGNvbnN0IHNreSA9IHJhRGVjVG9BbHRBeihvYmoucmEsIG9iai5kZWMsIGxzdEhvdXJzKTtcbiAgICAgIGNvbnN0IHZpc2libGUgPSBza3kuYWx0ID49IDAuNTtcblxuICAgICAgaWYgKHRoaXMuYWN0aXZlRmlsdGVyID09PSAnbG9nZ2VkJyAmJiBzdCAhPT0gJ2xvZ2dlZCcpIGNvbnRpbnVlO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlRmlsdGVyID09PSAnbWlzc2VkJyAmJiBzdCAhPT0gJ21pc3NlZCcpIGNvbnRpbnVlO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlRmlsdGVyID09PSAndmlzaWJsZScgJiYgKCF2aXNpYmxlIHx8IHN0ID09PSAnbG9nZ2VkJykpIGNvbnRpbnVlO1xuXG4gICAgICBpZiAocSkge1xuICAgICAgICBjb25zdCBoYXkgPSBgJHtvYmouY29kZX0gJHtvYmoubmFtZX0gJHtvYmouY29uc3RlbGxhdGlvbn0gJHtUWVBFX01FVEFEQVRBW29iai50eXBlXS5sYWJlbH1gLnRvTG93ZXJDYXNlKCk7XG4gICAgICAgIGlmICghaGF5LmluY2x1ZGVzKHEpKSBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgaXRlbSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgaXRlbS5jbGFzc05hbWUgPSBgbG9nLWl0ZW0gJHtzdH1gO1xuICAgICAgY29uc3Qgc3RhdHVzQmFkZ2UgPVxuICAgICAgICBzdCA9PT0gJ2xvZ2dlZCdcbiAgICAgICAgICA/IGA8c3BhbiBzdHlsZT1cImNvbG9yOiM3ZWYwYjVcIj5cdTI3MTMgJHtUWVBFX01FVEFEQVRBW29iai50eXBlXS5zaG9ydExhYmVsfTwvc3Bhbj5gXG4gICAgICAgICAgOiBzdCA9PT0gJ21pc3NlZCdcbiAgICAgICAgICA/IGA8c3BhbiBzdHlsZT1cImNvbG9yOiNmZjdiOGFcIj5TZXQgQmVsb3cgSG9yaXpvbjwvc3Bhbj5gXG4gICAgICAgICAgOiB2aXNpYmxlXG4gICAgICAgICAgPyBgPHNwYW4gc3R5bGU9XCJjb2xvcjojOGZkM2ZmXCI+QWx0ICR7TWF0aC5yb3VuZChza3kuYWx0KX1cdTAwQjAgXHUwMEI3IEdvVG88L3NwYW4+YFxuICAgICAgICAgIDogYDxzcGFuIHN0eWxlPVwiY29sb3I6IzczODlhYlwiPkJlbG93IEhvcml6b248L3NwYW4+YDtcblxuICAgICAgaXRlbS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJsb2ctaXRlbS1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4+JHtvYmouY29kZX0gXHUwMEI3ICR7b2JqLmNvbnN0ZWxsYXRpb25Db2RlfTwvc3Bhbj5cbiAgICAgICAgICAke3N0YXR1c0JhZGdlfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1pdGVtLW5hbWVcIj4ke3N0ID09PSAnbG9nZ2VkJyA/IG9iai5uYW1lIDogJ1VuY2xhc3NpZmllZCBEZWVwLVNreSBPYmplY3QnfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibG9nLWl0ZW0tZmFjdFwiPiR7c3QgPT09ICdsb2dnZWQnID8gb2JqLmZhY3QgOiBgUkEgJHtmb3JtYXRSQShvYmoucmEpfSBcdTAwQjcgRGVjICR7Zm9ybWF0RGVjKG9iai5kZWMpfSBcdTAwQjcgTWFnICR7b2JqLm1hZy50b0ZpeGVkKDEpfWB9PC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBpdGVtLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAodmlzaWJsZSkge1xuICAgICAgICAgIHRoaXMuZWxMb2dib29rTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICAgICAgICAgIHRoaXMuc3luY01vZGFsUGF1c2UoKTtcbiAgICAgICAgICB0aGlzLmNiLm9uU2xld1RvSWQob2JqLmlkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdChgJHtvYmouY29kZX0gaXMgY3VycmVudGx5IGJlbG93IHRoZSBob3Jpem9uLmAsICd3YXJuJyk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICBmcmFnLmFwcGVuZENoaWxkKGl0ZW0pO1xuICAgICAgc2hvd24rKztcbiAgICB9XG5cbiAgICBpZiAoc2hvd24gPT09IDApIHtcbiAgICAgIGNvbnN0IGVtcHR5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBlbXB0eS5zdHlsZS5ncmlkQ29sdW1uID0gJzEgLyAtMSc7XG4gICAgICBlbXB0eS5zdHlsZS5jb2xvciA9ICcjOWFiMmQ0JztcbiAgICAgIGVtcHR5LnN0eWxlLnBhZGRpbmcgPSAnMTZweCc7XG4gICAgICBlbXB0eS50ZXh0Q29udGVudCA9ICdObyBNZXNzaWVyIG9iamVjdHMgbWF0Y2ggdGhhdCBmaWx0ZXIgeWV0Lic7XG4gICAgICBmcmFnLmFwcGVuZENoaWxkKGVtcHR5KTtcbiAgICB9XG5cbiAgICB0aGlzLmVsTG9nYm9va0dyaWQuYXBwZW5kQ2hpbGQoZnJhZyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0NlcnRpZmljYXRlKFxuICAgIGxvZ2dlZENvdW50OiBudW1iZXIsXG4gICAgbWlzc2VkQ291bnQ6IG51bWJlcixcbiAgICBzY29yZTogbnVtYmVyLFxuICAgIGNvcnJlY3RBdHRlbXB0czogbnVtYmVyLFxuICAgIHRvdGFsQXR0ZW1wdHM6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCByYW5rID0gY29tcHV0ZU1hcmF0aG9uUmFuayhsb2dnZWRDb3VudCk7XG4gICAgY29uc3QgYWNjdXJhY3kgPSB0b3RhbEF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKGNvcnJlY3RBdHRlbXB0cyAvIHRvdGFsQXR0ZW1wdHMpICogMTAwKSA6IDEwMDtcblxuICAgIHRoaXMucmVxKCdjZXJ0LXNlYWwnKS50ZXh0Q29udGVudCA9IHJhbmsudGllciA9PT0gJ2dyYW5kJyA/ICdcdTI2MDUnIDogcmFuay50aWVyID09PSAnbWFzdGVyJyA/ICdcdTI3MjYnIDogJ1x1MjVDRSc7XG4gICAgdGhpcy5yZXEoJ2NlcnQtYmFkZ2UnKS50ZXh0Q29udGVudCA9IHJhbmsuYmFkZ2VUZXh0O1xuICAgIHRoaXMucmVxKCdjZXJ0LXJhbmsnKS50ZXh0Q29udGVudCA9IHJhbmsudGl0bGU7XG4gICAgdGhpcy5yZXEoJ2NlcnQtc3VidGl0bGUnKS50ZXh0Q29udGVudCA9IHJhbmsuc3VidGl0bGU7XG4gICAgdGhpcy5yZXEoJ2NlcnQtbG9nZ2VkJykudGV4dENvbnRlbnQgPSBgJHtsb2dnZWRDb3VudH0gLyAxMTBgO1xuICAgIHRoaXMucmVxKCdjZXJ0LXNjb3JlJykudGV4dENvbnRlbnQgPSBTdHJpbmcoc2NvcmUpO1xuICAgIHRoaXMucmVxKCdjZXJ0LWFjY3VyYWN5JykudGV4dENvbnRlbnQgPSBgJHthY2N1cmFjeX0lYDtcbiAgICB0aGlzLnJlcSgnY2VydC1taXNzZWQnKS50ZXh0Q29udGVudCA9IFN0cmluZyhtaXNzZWRDb3VudCk7XG5cbiAgICB0aGlzLmVsQ2VydE1vZGFsLmNsYXNzTGlzdC5hZGQoJ29wZW4nKTtcbiAgICB0aGlzLnN5bmNNb2RhbFBhdXNlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBNRVNTSUVSX0JZX0lELCBNRVNTSUVSX0NBVEFMT0csIFRZUEVfTUVUQURBVEEgfSBmcm9tICcuL2RhdGEvbWVzc2llckNhdGFsb2cnO1xuaW1wb3J0IHsgRXllcGllY2VSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyL2V5ZXBpZWNlUmVuZGVyZXInO1xuaW1wb3J0IHsgU2t5QXRsYXNSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyL3NreUF0bGFzUmVuZGVyZXInO1xuaW1wb3J0IHtcbiAgRFVTS19MU1RfSE9VUlMsXG4gIExTVF9TUEFOX0hPVVJTLFxuICBhbHRBelRvUmFEZWMsXG4gIGRvbWVUb0FsdEF6LFxuICBwcm9qZWN0QWx0QXpUb0RvbWUsXG4gIHJhRGVjVG9BbHRBeixcbn0gZnJvbSAnLi9zeXN0ZW1zL2FzdHJvbm9teSc7XG5pbXBvcnQge1xuICBDb25jZXB0SWQsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBNZXNzaWVyT2JqZWN0LFxuICBNZXNzaWVyVHlwZSxcbiAgT2JqZWN0U3RhdHVzLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvaHVkQ29udHJvbGxlcic7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2RlZXBfc2t5X21hcmF0aG9uX3YxJztcbmNvbnN0IEJBU0VfTklHSFRfU0VDT05EUyA9IDYwMDsgLy8gMTAgbWludXRlcyBiYXNlIGR1c2stdG8tZGF3biBtYXJhdGhvbiAoKzhzIHBlciBsb2dnZWQgb2JqZWN0ISlcbmNvbnN0IFRJTUVfQk9OVVNfU0VDT05EUyA9IDg7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdExvZ2dlZDogMCxcbiAgZ3JhbmRBc3Ryb25vbWVyVW5sb2NrZWQ6IGZhbHNlLFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG4gIHNlZW5Db25jZXB0czogW10sXG4gIG11dGVkOiBmYWxzZSxcbn07XG5cbmNsYXNzIERlZXBTa3lNYXJhdGhvbkdhbWUge1xuICBwcml2YXRlIHNreUNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgZXllcGllY2VDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHNreVJlbmRlcmVyOiBTa3lBdGxhc1JlbmRlcmVyO1xuICBwcml2YXRlIGV5ZXBpZWNlUmVuZGVyZXI6IEV5ZXBpZWNlUmVuZGVyZXI7XG4gIHByaXZhdGUgaHVkOiBIdWRDb250cm9sbGVyO1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG5cbiAgLy8gUGVyc2lzdGVudCBzYXZlXG4gIHByaXZhdGUgc2F2ZTogU2F2ZURhdGEgPSB7IC4uLkRFRkFVTFRfU0FWRSwgc2VlbkNvbmNlcHRzOiBbXSB9O1xuICBwcml2YXRlIGF1ZGlvVW5sb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhdWRpb0xvYWRlZCA9IGZhbHNlO1xuXG4gIC8vIENvcmUgcnVuIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbW9kYWxQYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbG9nZ2VkQ291bnQgPSAwO1xuICBwcml2YXRlIG1pc3NlZENvdW50ID0gMDtcbiAgcHJpdmF0ZSBjb3JyZWN0QXR0ZW1wdHMgPSAwO1xuICBwcml2YXRlIHRvdGFsQXR0ZW1wdHMgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgcmVtYWluaW5nU2Vjb25kcyA9IEJBU0VfTklHSFRfU0VDT05EUztcbiAgcHJpdmF0ZSB0b3RhbE5pZ2h0QnVkZ2V0ID0gQkFTRV9OSUdIVF9TRUNPTkRTO1xuICBwcml2YXRlIG5pZ2h0UHJvZ3Jlc3MgPSAwOyAvLyAwID0gZHVzaywgMSA9IGRhd25cbiAgcHJpdmF0ZSBsc3RIb3VycyA9IERVU0tfTFNUX0hPVVJTO1xuICBwcml2YXRlIGVsYXBzZWRUaW1lID0gMDtcblxuICAvLyBUZWxlc2NvcGUgcmV0aWNsZSBzdGF0ZSAobm9ybWFsaXplZCBkb21lIGNvb3JkcyBbLTEsIDFdKVxuICBwcml2YXRlIHJldGljbGVOeCA9IDA7XG4gIHByaXZhdGUgcmV0aWNsZU55ID0gMDtcbiAgcHJpdmF0ZSBzbGV3VGFyZ2V0Tng6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNsZXdUYXJnZXROeTogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2xld1RhcmdldElkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsb2NrZWRJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJlZElkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmb2N1c1ZhbHVlID0gNTA7IC8vIDAuLjEwMCwgNTAgPSByYXpvciBzaGFycFxuICBwcml2YXRlIHNsZXdNb2RlOiAnZmFzdCcgfCAnZmluZScgPSAnZmFzdCc7XG5cbiAgLy8gT2JqZWN0IHRyYWNraW5nXG4gIHByaXZhdGUgc3RhdHVzZXM6IE1hcDxudW1iZXIsIE9iamVjdFN0YXR1cz4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgaGFzQmVlblZpc2libGU6IFNldDxudW1iZXI+ID0gbmV3IFNldCgpO1xuICBwcml2YXRlIGxhc3RXYXJuQWxlcnRUaW1lID0gLTk5O1xuXG4gIC8vIFR1dG9yaWFsIHN0YXRlICgtMSBpbmFjdGl2ZSwgMC4uMyBhY3RpdmUgc3RlcHMpXG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gLTE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdHV0b3JpYWxUYXJnZXRJZCA9IDQyOyAvLyBNNDIgT3Jpb24gTmVidWxhIChpY29uaWMgJiBoaWdoIGluIGV2ZW5pbmcgc2t5ISlcblxuICAvLyBJbnB1dCBzdGF0ZVxuICBwcml2YXRlIGtleXNEb3duOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQoKTtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgcG9pbnRlckRvd25Qb3M6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdNb3ZlZCA9IGZhbHNlO1xuXG4gIC8vIExvb3AgdGltaW5nXG4gIHByaXZhdGUgbGFzdFJhZk1zID0gMDtcbiAgcHJpdmF0ZSBsYXN0SHVkU3luY01zID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnNreUNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdza3ktY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5leWVwaWVjZUNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleWVwaWVjZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcblxuICAgIHRoaXMuc2t5UmVuZGVyZXIgPSBuZXcgU2t5QXRsYXNSZW5kZXJlcih0aGlzLnNreUNhbnZhcyk7XG4gICAgdGhpcy5leWVwaWVjZVJlbmRlcmVyID0gbmV3IEV5ZXBpZWNlUmVuZGVyZXIodGhpcy5leWVwaWVjZUNhbnZhcyk7XG5cbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA3MCxcbiAgICB9KTtcblxuICAgIHRoaXMuaHVkID0gbmV3IEh1ZENvbnRyb2xsZXIoe1xuICAgICAgb25TdGFydDogKHdpdGhUdXRvcmlhbCkgPT4gdGhpcy5zdGFydE1hcmF0aG9uKCF3aXRoVHV0b3JpYWwpLFxuICAgICAgb25DbGFzc2lmeTogKHR5cGUpID0+IHRoaXMuY2xhc3NpZnlMb2NrZWQodHlwZSksXG4gICAgICBvbkdvVG9RdWVyeTogKHEpID0+IHRoaXMuaGFuZGxlR29Ub1F1ZXJ5KHEpLFxuICAgICAgb25OZXh0U2V0dGluZzogKCkgPT4gdGhpcy5zbGV3VG9OZXh0U2V0dGluZ1RhcmdldCgpLFxuICAgICAgb25TbGV3VG9JZDogKGlkKSA9PiB0aGlzLnNsZXdUb01lc3NpZXIoaWQpLFxuICAgICAgb25Gb2N1c0NoYW5nZTogKHZhbCkgPT4gdGhpcy5zZXRGb2N1cyh2YWwpLFxuICAgICAgb25BdXRvRm9jdXM6ICgpID0+IHRoaXMuYXV0b0ZvY3VzKCksXG4gICAgICBvblRvZ2dsZVNsZXdNb2RlOiAoKSA9PiB0aGlzLnRvZ2dsZVNsZXdNb2RlKCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHRoaXMudG9nZ2xlTXV0ZSgpLFxuICAgICAgb25Ta2lwVHV0b3JpYWw6ICgpID0+IHRoaXMuZmluaXNoVHV0b3JpYWwoKSxcbiAgICAgIG9uVHV0b3JpYWxBY3Rpb246ICgpID0+IHRoaXMuaGFuZGxlVHV0b3JpYWxBY3Rpb24oKSxcbiAgICAgIG9uVHV0b3JpYWxGaW5pc2g6ICgpID0+IHRoaXMuZmluaXNoVHV0b3JpYWwoKSxcbiAgICAgIG9uTW9kYWxQYXVzZUNoYW5nZTogKGlzUGF1c2VkKSA9PiB7XG4gICAgICAgIHRoaXMubW9kYWxQYXVzZWQgPSBpc1BhdXNlZDtcbiAgICAgIH0sXG4gICAgICBvbk9wZW5HdWlkZTogKCkgPT4gdGhpcy5zaG93TmV4dEd1aWRlQ29uY2VwdCgpLFxuICAgICAgb25SZXBsYXk6ICgpID0+IHRoaXMuc3RhcnRNYXJhdGhvbih0cnVlKSxcbiAgICB9KTtcblxuICAgIHRoaXMuaHVkLmJpbmRMb2dib29rT3BlbmVyKCgpID0+ICh7XG4gICAgICBzdGF0dXNlczogdGhpcy5zdGF0dXNlcyxcbiAgICAgIGxzdEhvdXJzOiB0aGlzLmxzdEhvdXJzLFxuICAgIH0pKTtcblxuICAgIHRoaXMucmVzZXRDYXRhbG9nU3RhdHVzZXMoKTtcbiAgICB0aGlzLnNldHVwSW5wdXRzKCk7XG4gICAgdGhpcy5zZXR1cFdpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuXG4gICAgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuICAgIHRoaXMucHJlbG9hZEF1ZGlvKCk7XG5cbiAgICAvLyBXYWl0IGJyaWVmbHkgZm9yIG9mZmxpbmUgZm9udHMsIHRoZW4gc3RhcnQgcmVuZGVyIGxvb3BcbiAgICBkb2N1bWVudC5mb250cz8ucmVhZHk/LnRoZW4oKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubGFzdFJhZk1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKChub3cpID0+IHRoaXMuZnJhbWUobm93KSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgICAgdGhpcy5zYXZlID0ge1xuICAgICAgICAuLi5ERUZBVUxUX1NBVkUsXG4gICAgICAgIC4uLnJhdyxcbiAgICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5oaWdoU2NvcmUpID8gTnVtYmVyKHJhdy5oaWdoU2NvcmUpIDogMCxcbiAgICAgICAgYmVzdExvZ2dlZDogTnVtYmVyLmlzRmluaXRlKHJhdz8uYmVzdExvZ2dlZCkgPyBOdW1iZXIocmF3LmJlc3RMb2dnZWQpIDogMCxcbiAgICAgICAgZ3JhbmRBc3Ryb25vbWVyVW5sb2NrZWQ6IEJvb2xlYW4ocmF3Py5ncmFuZEFzdHJvbm9tZXJVbmxvY2tlZCksXG4gICAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKHJhdz8udHV0b3JpYWxDb21wbGV0ZWQpLFxuICAgICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkocmF3Py5zZWVuQ29uY2VwdHMpID8gcmF3LnNlZW5Db25jZXB0cyA6IFtdLFxuICAgICAgICBtdXRlZDogQm9vbGVhbihyYXc/Lm11dGVkKSxcbiAgICAgIH07XG4gICAgICB0aGlzLmF1ZGlvLnNldE11dGVkKHRoaXMuc2F2ZS5tdXRlZCk7XG4gICAgICB0aGlzLmh1ZC5zZXRNdXRlZExhYmVsKHRoaXMuc2F2ZS5tdXRlZCk7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVUaXRsZVJlY29yZCh0aGlzLnNhdmUpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5odWQudXBkYXRlVGl0bGVSZWNvcmQodGhpcy5zYXZlKTtcbiAgICB9XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMuYnVpbGRTYXZlUGF5bG9hZCgpIH0pLCB7XG4gICAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTYXZlUGF5bG9hZCgpOiBTYXZlRGF0YSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIC4uLnRoaXMuc2F2ZSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5zYXZlLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBiZXN0TG9nZ2VkOiBNYXRoLm1heCh0aGlzLnNhdmUuYmVzdExvZ2dlZCwgdGhpcy5sb2dnZWRDb3VudCksXG4gICAgICBncmFuZEFzdHJvbm9tZXJVbmxvY2tlZDogdGhpcy5zYXZlLmdyYW5kQXN0cm9ub21lclVubG9ja2VkIHx8IHRoaXMubG9nZ2VkQ291bnQgPj0gMTEwLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RTYXZlKCk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZSA9IHRoaXMuYnVpbGRTYXZlUGF5bG9hZCgpO1xuICAgIHRoaXMuaHVkLnVwZGF0ZVRpdGxlUmVjb3JkKHRoaXMuc2F2ZSk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIHByZWxvYWRBdWRpbygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCByZXMgPSBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL25pZ2h0X3NreV9iZ20ubXAzJyxcbiAgICAgIGxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2xvY2sud2F2JyxcbiAgICAgIHN1Y2Nlc3M6ICdhc3NldHMvYXVkaW8vc2Z4X3N1Y2Nlc3Mud2F2JyxcbiAgICAgIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3NmeF9lcnJvci53YXYnLFxuICAgICAgd2FybjogJ2Fzc2V0cy9hdWRpby9zZnhfd2Fybi53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBzbGV3OiAnYXNzZXRzL2F1ZGlvL3NmeF9zbGV3LndhdicsXG4gICAgICBjb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfY29tcGxldGUud2F2JyxcbiAgICB9KTtcbiAgICB0aGlzLmF1ZGlvTG9hZGVkID0gcmVzLmxvYWRlZC5sZW5ndGggPiAwO1xuICAgIGlmICh0aGlzLmF1ZGlvVW5sb2NrZWQgJiYgdGhpcy5hdWRpb0xvYWRlZCAmJiAhdGhpcy5zYXZlLm11dGVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1bmxvY2tBdWRpb09uR2VzdHVyZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hdWRpb1VubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpb1VubG9ja2VkID0gdHJ1ZTtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICh0aGlzLmF1ZGlvTG9hZGVkICYmICF0aGlzLnNhdmUubXV0ZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBsYXlTZngoa2V5OiBzdHJpbmcsIHZvbCA9IDAuNjUpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYXVkaW9VbmxvY2tlZCB8fCB0aGlzLnNhdmUubXV0ZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7IHZvbHVtZTogdm9sIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy5zYXZlLm11dGVkID0gbmV4dDtcbiAgICB0aGlzLmh1ZC5zZXRNdXRlZExhYmVsKG5leHQpO1xuICAgIGlmICghbmV4dCAmJiB0aGlzLmF1ZGlvTG9hZGVkKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiA0MDAgfSk7XG4gICAgfVxuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRDYXRhbG9nU3RhdHVzZXMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0dXNlcy5jbGVhcigpO1xuICAgIHRoaXMuaGFzQmVlblZpc2libGUuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IG9iaiBvZiBNRVNTSUVSX0NBVEFMT0cpIHtcbiAgICAgIHRoaXMuc3RhdHVzZXMuc2V0KG9iai5pZCwgJ3VubG9nZ2VkJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0TWFyYXRob24oc2tpcFR1dG9yaWFsID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG4gICAgdGhpcy5wbGF5U2Z4KCdjbGljaycsIDAuNSk7XG5cbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMubW9kYWxQYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxvZ2dlZENvdW50ID0gMDtcbiAgICB0aGlzLm1pc3NlZENvdW50ID0gMDtcbiAgICB0aGlzLmNvcnJlY3RBdHRlbXB0cyA9IDA7XG4gICAgdGhpcy50b3RhbEF0dGVtcHRzID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5yZW1haW5pbmdTZWNvbmRzID0gQkFTRV9OSUdIVF9TRUNPTkRTO1xuICAgIHRoaXMudG90YWxOaWdodEJ1ZGdldCA9IEJBU0VfTklHSFRfU0VDT05EUztcbiAgICB0aGlzLm5pZ2h0UHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMubHN0SG91cnMgPSBEVVNLX0xTVF9IT1VSUztcbiAgICB0aGlzLnJldGljbGVOeCA9IDA7XG4gICAgdGhpcy5yZXRpY2xlTnkgPSAwO1xuICAgIHRoaXMuc2xld1RhcmdldE54ID0gbnVsbDtcbiAgICB0aGlzLnNsZXdUYXJnZXROeSA9IG51bGw7XG4gICAgdGhpcy5zbGV3VGFyZ2V0SWQgPSBudWxsO1xuICAgIHRoaXMubG9ja2VkSWQgPSBudWxsO1xuICAgIHRoaXMuZm9jdXNWYWx1ZSA9IDUwO1xuICAgIHRoaXMuaHVkLnNldEZvY3VzVmFsdWUoNTApO1xuXG4gICAgdGhpcy5yZXNldENhdGFsb2dTdGF0dXNlcygpO1xuICAgIC8vIE1hcmsgb2JqZWN0cyBhbHJlYWR5IGFib3ZlIGhvcml6b24gYXQgRHVza1xuICAgIGZvciAoY29uc3Qgb2JqIG9mIE1FU1NJRVJfQ0FUQUxPRykge1xuICAgICAgY29uc3Qgc2t5ID0gcmFEZWNUb0FsdEF6KG9iai5yYSwgb2JqLmRlYywgdGhpcy5sc3RIb3Vycyk7XG4gICAgICBpZiAoc2t5LmFsdCA+PSAyKSB0aGlzLmhhc0JlZW5WaXNpYmxlLmFkZChvYmouaWQpO1xuICAgIH1cblxuICAgIHRoaXMuaHVkLnNldFRpdGxlVmlzaWJsZShmYWxzZSk7XG5cbiAgICBpZiAoIXNraXBUdXRvcmlhbCkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgICAgdGhpcy5odWQudXBkYXRlVHV0b3JpYWxTdGVwKDApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IC0xO1xuICAgICAgdGhpcy5odWQudXBkYXRlVHV0b3JpYWxTdGVwKC0xKTtcbiAgICAgIHRoaXMuaHVkLnNob3dUb2FzdCgnQ2xlYXIgc2tpZXMhIEh1bnQgd2VzdGVybiB0YXJnZXRzIGJlZm9yZSB0aGV5IHNldC4nLCAnbmV1dHJhbCcpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY0h1ZEltbWVkaWF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVUdXRvcmlhbEFjdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICB0aGlzLnNsZXdUb01lc3NpZXIodGhpcy50dXRvcmlhbFRhcmdldElkKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICB0aGlzLmF1dG9Gb2N1cygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICB0aGlzLmh1ZC51cGRhdGVUdXRvcmlhbFN0ZXAoLTEpO1xuICAgIHRoaXMuc2F2ZS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIHRoaXMuaHVkLnNob3dUb2FzdCgnVHV0b3JpYWwgY29tcGxldGUhIFdhdGNoIHdlc3Rlcm4gdGFyZ2V0cyBhbmQgbG9nIGFsbCAxMTAgZ2Vtcy4nLCAnZ29vZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBtYXliZVRyaWdnZXJDb25jZXB0KGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPj0gMCkgcmV0dXJuOyAvLyBEb24ndCBzdGFjayBtb2RhbHMgb24gdG9wIG9mIHRoZSBpbnRlcmFjdGl2ZSB0dXRvcmlhbFxuICAgIGlmICh0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGlkKSkgcmV0dXJuO1xuICAgIHRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMucHVzaChpZCk7XG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgIHRoaXMuaHVkLnNob3dDb25jZXB0TW9kYWwoaWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93TmV4dEd1aWRlQ29uY2VwdCgpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG4gICAgdGhpcy5wbGF5U2Z4KCdjbGljaycsIDAuNDUpO1xuICAgIGNvbnN0IG9yZGVyOiBDb25jZXB0SWRbXSA9IFsnY29vcmRpbmF0ZXMnLCAnaG9yaXpvbicsICdjbGFzc2lmaWNhdGlvbicsICdnb3RvJywgJ2ZvY3VzJ107XG4gICAgY29uc3QgdW5zZWVuID0gb3JkZXIuZmluZCgoYykgPT4gIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoYykpO1xuICAgIGNvbnN0IHBpY2sgPSB1bnNlZW4gPz8gb3JkZXJbTWF0aC5mbG9vcih0aGlzLmVsYXBzZWRUaW1lKSAlIG9yZGVyLmxlbmd0aF07XG4gICAgdGhpcy5odWQuc2hvd0NvbmNlcHRNb2RhbChwaWNrKTtcbiAgfVxuXG4gIHB1YmxpYyBzbGV3VG9NZXNzaWVyKGlkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBvYmogPSBNRVNTSUVSX0JZX0lELmdldChpZCk7XG4gICAgaWYgKCFvYmopIHJldHVybjtcbiAgICBjb25zdCBza3kgPSByYURlY1RvQWx0QXoob2JqLnJhLCBvYmouZGVjLCB0aGlzLmxzdEhvdXJzKTtcbiAgICBpZiAoc2t5LmFsdCA8IDAuMikge1xuICAgICAgdGhpcy5odWQuc2hvd1RvYXN0KGAke29iai5jb2RlfSBpcyBjdXJyZW50bHkgYmVsb3cgdGhlIGhvcml6b24hYCwgJ3dhcm4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcCA9IHByb2plY3RBbHRBelRvRG9tZShza3kuYWx0LCBza3kuYXopO1xuICAgIHRoaXMuc2xld1RhcmdldE54ID0gcC5ueDtcbiAgICB0aGlzLnNsZXdUYXJnZXROeSA9IHAubnk7XG4gICAgdGhpcy5zbGV3VGFyZ2V0SWQgPSBvYmouaWQ7XG4gICAgdGhpcy5wbGF5U2Z4KCdzbGV3JywgMC40NSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUdvVG9RdWVyeShxdWVyeTogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tBdWRpb09uR2VzdHVyZSgpO1xuICAgIGNvbnN0IGNsZWFuZWQgPSBxdWVyeS50b1VwcGVyQ2FzZSgpLnJlcGxhY2UoL15NXFxzKi8sICcnKS50cmltKCk7XG4gICAgY29uc3QgbnVtID0gTnVtYmVyLnBhcnNlSW50KGNsZWFuZWQsIDEwKTtcbiAgICBpZiAoTnVtYmVyLmlzRmluaXRlKG51bSkgJiYgbnVtID49IDEgJiYgbnVtIDw9IDExMCkge1xuICAgICAgdGhpcy5zbGV3VG9NZXNzaWVyKG51bSk7XG4gICAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ2dvdG8nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgLy8gQWxzbyBzdXBwb3J0IHNlYXJjaGluZyBieSBuYW1lIChlLmcuIFwiQW5kcm9tZWRhXCIsIFwiT3Jpb25cIiwgXCJSaW5nXCIpXG4gICAgY29uc3QgbG93ZXIgPSBxdWVyeS50b0xvd2VyQ2FzZSgpO1xuICAgIGNvbnN0IGZvdW5kID0gTUVTU0lFUl9DQVRBTE9HLmZpbmQoXG4gICAgICAobSkgPT4gbS5uYW1lLnRvTG93ZXJDYXNlKCkuaW5jbHVkZXMobG93ZXIpIHx8IG0uY29uc3RlbGxhdGlvbi50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKGxvd2VyKVxuICAgICk7XG4gICAgaWYgKGZvdW5kKSB7XG4gICAgICB0aGlzLnNsZXdUb01lc3NpZXIoZm91bmQuaWQpO1xuICAgICAgdGhpcy5tYXliZVRyaWdnZXJDb25jZXB0KCdnb3RvJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheVNmeCgnZXJyb3InLCAwLjQ1KTtcbiAgICAgIHRoaXMuaHVkLnNob3dUb2FzdChgVGFyZ2V0IFwiJHtxdWVyeX1cIiBub3QgZm91bmQuIFRyeSBNMVx1MjAxM00xMTAgKGUuZy4gTTMxLCBNNDIsIE01NykuYCwgJ2JhZCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2xld1RvTmV4dFNldHRpbmdUYXJnZXQoKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tBdWRpb09uR2VzdHVyZSgpO1xuICAgIC8vIFBpY2sgdGhlIGxvd2VzdC1hbHRpdHVkZSB1bmxvZ2dlZCB2aXNpYmxlIHRhcmdldCB0aGF0IGlzIHNldHRpbmcgKHdlc3Qgb2YgbWVyaWRpYW4pLFxuICAgIC8vIGZhbGxpbmcgYmFjayB0byB0aGUgbG93ZXN0LW9yZGVyIHZpc2libGUgdW5sb2dnZWQgdGFyZ2V0LlxuICAgIGxldCBiZXN0U2V0dGluZzogeyBvYmo6IE1lc3NpZXJPYmplY3Q7IGFsdDogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdE9yZGVyOiB7IG9iajogTWVzc2llck9iamVjdDsgb3JkZXI6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG5cbiAgICBmb3IgKGNvbnN0IG9iaiBvZiBNRVNTSUVSX0NBVEFMT0cpIHtcbiAgICAgIGlmICh0aGlzLnN0YXR1c2VzLmdldChvYmouaWQpICE9PSAndW5sb2dnZWQnKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHNreSA9IHJhRGVjVG9BbHRBeihvYmoucmEsIG9iai5kZWMsIHRoaXMubHN0SG91cnMpO1xuICAgICAgaWYgKHNreS5hbHQgPCAxLjApIGNvbnRpbnVlO1xuXG4gICAgICBpZiAoc2t5LmhvdXJBbmdsZSA+IDAgJiYgKCFiZXN0U2V0dGluZyB8fCBza3kuYWx0IDwgYmVzdFNldHRpbmcuYWx0KSkge1xuICAgICAgICBiZXN0U2V0dGluZyA9IHsgb2JqLCBhbHQ6IHNreS5hbHQgfTtcbiAgICAgIH1cbiAgICAgIGlmICghYmVzdE9yZGVyIHx8IG9iai5tYXJhdGhvbk9yZGVyIDwgYmVzdE9yZGVyLm9yZGVyKSB7XG4gICAgICAgIGJlc3RPcmRlciA9IHsgb2JqLCBvcmRlcjogb2JqLm1hcmF0aG9uT3JkZXIgfTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBwaWNrID0gYmVzdFNldHRpbmc/Lm9iaiA/PyBiZXN0T3JkZXI/Lm9iaiA/PyBudWxsO1xuICAgIGlmIChwaWNrKSB7XG4gICAgICB0aGlzLnNsZXdUb01lc3NpZXIocGljay5pZCk7XG4gICAgICB0aGlzLmh1ZC5zaG93VG9hc3QoYEdvVG8gc2xld2luZyB0byAke3BpY2suY29kZX0gKCR7cGljay5jb25zdGVsbGF0aW9ufSlgLCAnbmV1dHJhbCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZC5zaG93VG9hc3QoJ0FsbCBjdXJyZW50bHkgdmlzaWJsZSBNZXNzaWVyIHRhcmdldHMgYXJlIGxvZ2dlZCEnLCAnZ29vZCcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2V0Rm9jdXModmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmZvY3VzVmFsdWUgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHZhbCkpO1xuICAgIHRoaXMuaHVkLnNldEZvY3VzVmFsdWUodGhpcy5mb2N1c1ZhbHVlKTtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgJiYgTWF0aC5hYnModGhpcy5mb2N1c1ZhbHVlIC0gNTApIDw9IDEwKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVUdXRvcmlhbFN0ZXAoMik7XG4gICAgICB0aGlzLnBsYXlTZngoJ2xvY2snLCAwLjUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXV0b0ZvY3VzKCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJywgMC40NSk7XG4gICAgdGhpcy5zZXRGb2N1cyg1MCk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZVNsZXdNb2RlKCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQXVkaW9Pbkdlc3R1cmUoKTtcbiAgICB0aGlzLnBsYXlTZngoJ2NsaWNrJywgMC40KTtcbiAgICB0aGlzLnNsZXdNb2RlID0gdGhpcy5zbGV3TW9kZSA9PT0gJ2Zhc3QnID8gJ2ZpbmUnIDogJ2Zhc3QnO1xuICAgIHRoaXMuaHVkLnNldFNsZXdNb2RlTGFiZWwodGhpcy5zbGV3TW9kZSk7XG4gIH1cblxuICBwdWJsaWMgY2xhc3NpZnlMb2NrZWQoY2hvc2VuVHlwZTogTWVzc2llclR5cGUpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5sb2NrZWRJZCA9PT0gbnVsbCkgcmV0dXJuO1xuICAgIGNvbnN0IG9iaiA9IE1FU1NJRVJfQllfSUQuZ2V0KHRoaXMubG9ja2VkSWQpO1xuICAgIGlmICghb2JqKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc3RhdHVzZXMuZ2V0KG9iai5pZCkgIT09ICd1bmxvZ2dlZCcpIHJldHVybjtcblxuICAgIHRoaXMudG90YWxBdHRlbXB0cysrO1xuXG4gICAgaWYgKG9iai50eXBlID09PSBjaG9zZW5UeXBlKSB7XG4gICAgICB0aGlzLnN0YXR1c2VzLnNldChvYmouaWQsICdsb2dnZWQnKTtcbiAgICAgIHRoaXMubG9nZ2VkQ291bnQrKztcbiAgICAgIHRoaXMuY29ycmVjdEF0dGVtcHRzKys7XG4gICAgICB0aGlzLnN0cmVhaysrO1xuXG4gICAgICBjb25zdCBza3kgPSByYURlY1RvQWx0QXoob2JqLnJhLCBvYmouZGVjLCB0aGlzLmxzdEhvdXJzKTtcbiAgICAgIGNvbnN0IGxvd0JvbnVzID0gc2t5LmhvdXJBbmdsZSA+IDAgJiYgc2t5LmFsdCA8IDE2ID8gNTAgOiAwO1xuICAgICAgY29uc3Qgc3RyZWFrQm9udXMgPSBNYXRoLm1pbigxMDAsICh0aGlzLnN0cmVhayAtIDEpICogMTUpO1xuICAgICAgY29uc3QgcHRzID0gMTAwICsgbG93Qm9udXMgKyBzdHJlYWtCb251cztcbiAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuXG4gICAgICAvLyBHcmFudCBleHRyYSBvYnNlcnZpbmcgdGltZSFcbiAgICAgIHRoaXMucmVtYWluaW5nU2Vjb25kcyA9IE1hdGgubWluKHRoaXMudG90YWxOaWdodEJ1ZGdldCArIDEyMCwgdGhpcy5yZW1haW5pbmdTZWNvbmRzICsgVElNRV9CT05VU19TRUNPTkRTKTtcbiAgICAgIHRoaXMudG90YWxOaWdodEJ1ZGdldCArPSBUSU1FX0JPTlVTX1NFQ09ORFM7XG5cbiAgICAgIHRoaXMucGxheVNmeCgnc3VjY2VzcycsIDAuNjUpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxOCk7XG4gICAgICB0aGlzLmh1ZC5zaG93VG9hc3QoXG4gICAgICAgIGBMb2dnZWQgJHtvYmouY29kZX0gJHtvYmoubmFtZX0hICske3B0c30gcHRzIFx1MDBCNyArJHtUSU1FX0JPTlVTX1NFQ09ORFN9cyB0aW1lYCxcbiAgICAgICAgJ2dvb2QnXG4gICAgICApO1xuXG4gICAgICBpZiAoKHRoaXMudHV0b3JpYWxTdGVwID09PSAxIHx8IHRoaXMudHV0b3JpYWxTdGVwID09PSAyKSAmJiBvYmouaWQgPT09IHRoaXMudHV0b3JpYWxUYXJnZXRJZCkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICAgIHRoaXMuaHVkLnVwZGF0ZVR1dG9yaWFsU3RlcCgzKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5sb2dnZWRDb3VudCA9PT0gMikge1xuICAgICAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ2Nvb3JkaW5hdGVzJyk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMubG9nZ2VkQ291bnQgPT09IDUpIHtcbiAgICAgICAgdGhpcy5tYXliZVRyaWdnZXJDb25jZXB0KCdjbGFzc2lmaWNhdGlvbicpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG5cbiAgICAgIGlmICh0aGlzLmxvZ2dlZENvdW50ID49IDExMCkge1xuICAgICAgICB0aGlzLmZpbmlzaE1hcmF0aG9uKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuc2NvcmUgPSBNYXRoLm1heCgwLCB0aGlzLnNjb3JlIC0gMjUpO1xuICAgICAgdGhpcy5wbGF5U2Z4KCdlcnJvcicsIDAuNik7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsyMCwgNDAsIDIwXSk7XG4gICAgICBjb25zdCBjaG9zZW5MYWJlbCA9IFRZUEVfTUVUQURBVEFbY2hvc2VuVHlwZV0ubGFiZWw7XG4gICAgICB0aGlzLmh1ZC5zaG93VG9hc3QoXG4gICAgICAgIGBOb3QgYSAke2Nob3NlbkxhYmVsfSAoLTI1IHB0cykuIENsdWU6ICR7b2JqLmV5ZXBpZWNlSGludH1gLFxuICAgICAgICAnYmFkJ1xuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLnN5bmNIdWRJbW1lZGlhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoTWFyYXRob24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSByZXR1cm47XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMucGxheVNmeCgnY29tcGxldGUnLCAwLjcpO1xuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB0aGlzLmh1ZC5zaG93Q2VydGlmaWNhdGUoXG4gICAgICB0aGlzLmxvZ2dlZENvdW50LFxuICAgICAgdGhpcy5taXNzZWRDb3VudCxcbiAgICAgIHRoaXMuc2NvcmUsXG4gICAgICB0aGlzLmNvcnJlY3RBdHRlbXB0cyxcbiAgICAgIHRoaXMudG90YWxBdHRlbXB0c1xuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwSW5wdXRzKCk6IHZvaWQge1xuICAgIC8vIEtleWJvYXJkXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQ/LnRhZ05hbWUgPT09ICdJTlBVVCcpIHJldHVybjtcbiAgICAgIGNvbnN0IGtleSA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG4gICAgICB0aGlzLmtleXNEb3duLmFkZChrZXkpO1xuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGFsUGF1c2VkKSByZXR1cm47XG4gICAgICB0aGlzLnVubG9ja0F1ZGlvT25HZXN0dXJlKCk7XG5cbiAgICAgIGlmIChrZXkgPT09ICcxJykgdGhpcy5jbGFzc2lmeUxvY2tlZCgnZ2FsYXh5Jyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICcyJykgdGhpcy5jbGFzc2lmeUxvY2tlZCgnbmVidWxhJyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICczJykgdGhpcy5jbGFzc2lmeUxvY2tlZCgnb3Blbl9jbHVzdGVyJyk7XG4gICAgICBlbHNlIGlmIChrZXkgPT09ICc0JykgdGhpcy5jbGFzc2lmeUxvY2tlZCgnZ2xvYnVsYXJfY2x1c3RlcicpO1xuICAgICAgZWxzZSBpZiAoa2V5ID09PSAnNScpIHRoaXMuY2xhc3NpZnlMb2NrZWQoJ3JlbW5hbnQnKTtcbiAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ2YnKSB0aGlzLmF1dG9Gb2N1cygpO1xuICAgICAgZWxzZSBpZiAoa2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNsZXdUb05leHRTZXR0aW5nVGFyZ2V0KCk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ2cnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgY29uc3QgaW5wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvdG8taW5wdXQnKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICAgICAgaW5wPy5mb2N1cygpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdsJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbG9nYm9vaycpPy5jbGljaygpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleXVwJywgKGUpID0+IHtcbiAgICAgIHRoaXMua2V5c0Rvd24uZGVsZXRlKGUua2V5LnRvTG93ZXJDYXNlKCkpO1xuICAgIH0pO1xuXG4gICAgLy8gUG9pbnRlciAvIFRvdWNoIG9uIFNreSBBdGxhcyBDYW52YXNcbiAgICB0aGlzLnNreUNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy51bmxvY2tBdWRpb09uR2VzdHVyZSgpO1xuICAgICAgY29uc3Qgbm9ybSA9IHRoaXMuc2t5UmVuZGVyZXIuc2NyZWVuVG9Ob3JtKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIGlmICghbm9ybS5pbnNpZGUpIHJldHVybjtcblxuICAgICAgdGhpcy5pc0RyYWdnaW5nID0gdHJ1ZTtcbiAgICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gICAgICB0aGlzLnBvaW50ZXJEb3duUG9zID0geyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9O1xuICAgICAgdGhpcy5za3lDYW52YXMuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5za3lDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgY29uc3Qgbm9ybSA9IHRoaXMuc2t5UmVuZGVyZXIuc2NyZWVuVG9Ob3JtKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcblxuICAgICAgaWYgKHRoaXMuaXNEcmFnZ2luZyAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmICh0aGlzLnBvaW50ZXJEb3duUG9zICYmIE1hdGguaHlwb3QoZS5jbGllbnRYIC0gdGhpcy5wb2ludGVyRG93blBvcy54LCBlLmNsaWVudFkgLSB0aGlzLnBvaW50ZXJEb3duUG9zLnkpID4gNykge1xuICAgICAgICAgIHRoaXMuZHJhZ01vdmVkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5kcmFnTW92ZWQpIHtcbiAgICAgICAgICBjb25zdCBjbGFtcGVkID0gdGhpcy5jbGFtcFRvRG9tZShub3JtLm54LCBub3JtLm55KTtcbiAgICAgICAgICB0aGlzLnJldGljbGVOeCA9IGNsYW1wZWQubng7XG4gICAgICAgICAgdGhpcy5yZXRpY2xlTnkgPSBjbGFtcGVkLm55O1xuICAgICAgICAgIHRoaXMuc2xld1RhcmdldE54ID0gbnVsbDtcbiAgICAgICAgICB0aGlzLnNsZXdUYXJnZXROeSA9IG51bGw7XG4gICAgICAgICAgdGhpcy5zbGV3VGFyZ2V0SWQgPSBudWxsO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gSG92ZXIgZGV0ZWN0aW9uIG9uIGRlc2t0b3BcbiAgICAgIGlmIChub3JtLmluc2lkZSkge1xuICAgICAgICBjb25zdCBuZWFyID0gdGhpcy5za3lSZW5kZXJlci5maW5kTmVhcmVzdFZpc2libGUobm9ybS5ueCwgbm9ybS5ueSwgdGhpcy5sc3RIb3VycywgMC4wNjUpO1xuICAgICAgICB0aGlzLmhvdmVyZWRJZCA9IG5lYXI/LmlkID8/IG51bGw7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmhvdmVyZWRJZCA9IG51bGw7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBjb25zdCBlbmRQb2ludGVyID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmcpIHJldHVybjtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgaWYgKHRoaXMuc2t5Q2FudmFzLmhhc1BvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKSkge1xuICAgICAgICB0aGlzLnNreUNhbnZhcy5yZWxlYXNlUG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXRoaXMuZHJhZ01vdmVkICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgLy8gQ2xpY2sgLyB0YXAgdG8gc2xldyBkaXJlY3RseSB0byBjbGlja2VkIG9iamVjdCBvciBza3kgY29vcmRpbmF0ZVxuICAgICAgICBjb25zdCBub3JtID0gdGhpcy5za3lSZW5kZXJlci5zY3JlZW5Ub05vcm0oZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgICBpZiAobm9ybS5pbnNpZGUpIHtcbiAgICAgICAgICBjb25zdCBuZWFyID0gdGhpcy5za3lSZW5kZXJlci5maW5kTmVhcmVzdFZpc2libGUobm9ybS5ueCwgbm9ybS5ueSwgdGhpcy5sc3RIb3VycywgMC4wOCk7XG4gICAgICAgICAgaWYgKG5lYXIpIHtcbiAgICAgICAgICAgIHRoaXMuc2xld1RvTWVzc2llcihuZWFyLmlkKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgY29uc3QgY2xhbXBlZCA9IHRoaXMuY2xhbXBUb0RvbWUobm9ybS5ueCwgbm9ybS5ueSk7XG4gICAgICAgICAgICB0aGlzLnNsZXdUYXJnZXROeCA9IGNsYW1wZWQubng7XG4gICAgICAgICAgICB0aGlzLnNsZXdUYXJnZXROeSA9IGNsYW1wZWQubnk7XG4gICAgICAgICAgICB0aGlzLnNsZXdUYXJnZXRJZCA9IG51bGw7XG4gICAgICAgICAgICB0aGlzLnBsYXlTZngoJ3NsZXcnLCAwLjM1KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGhpcy5za3lDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kUG9pbnRlcik7XG4gICAgdGhpcy5za3lDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZFBvaW50ZXIpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGFtcFRvRG9tZShueDogbnVtYmVyLCBueTogbnVtYmVyKTogeyBueDogbnVtYmVyOyBueTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHIgPSBNYXRoLmh5cG90KG54LCBueSk7XG4gICAgaWYgKHIgPiAwLjk4NSkge1xuICAgICAgcmV0dXJuIHsgbng6IChueCAvIHIpICogMC45ODUsIG55OiAobnkgLyByKSAqIDAuOTg1IH07XG4gICAgfVxuICAgIHJldHVybiB7IG54LCBueSB9O1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGNvbnN0IGggPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgY29uc3QgaXNQb3J0cmFpdFBob25lID0gdyA8PSA2ODAgJiYgaCA+IHc7XG5cbiAgICBsZXQgZG9ja1JpZ2h0ID0gMDtcbiAgICBsZXQgZG9ja0JvdHRvbSA9IDA7XG4gICAgbGV0IHRvcFNhZmUgPSA2NDtcblxuICAgIGlmIChpc1BvcnRyYWl0UGhvbmUpIHtcbiAgICAgIGRvY2tCb3R0b20gPSBNYXRoLnJvdW5kKGggKiAwLjQ0KTtcbiAgICAgIHRvcFNhZmUgPSA2MDtcbiAgICB9IGVsc2UgaWYgKHcgPD0gODYwKSB7XG4gICAgICBkb2NrUmlnaHQgPSAyOTQ7XG4gICAgICB0b3BTYWZlID0gNjI7XG4gICAgfSBlbHNlIHtcbiAgICAgIGRvY2tSaWdodCA9IDMzNjtcbiAgICAgIHRvcFNhZmUgPSA2NjtcbiAgICB9XG5cbiAgICB0aGlzLnNreVJlbmRlcmVyLnJlc2l6ZSh3LCBoLCBkb2NrUmlnaHQsIGRvY2tCb3R0b20sIHRvcFNhZmUpO1xuXG4gICAgY29uc3QgZXllRnJhbWUgPSB0aGlzLmV5ZXBpZWNlQ2FudmFzLnBhcmVudEVsZW1lbnQ7XG4gICAgY29uc3QgZXllU2l6ZSA9IGV5ZUZyYW1lID8gTWF0aC5taW4oZXllRnJhbWUuY2xpZW50V2lkdGgsIGV5ZUZyYW1lLmNsaWVudEhlaWdodCkgOiAxMzI7XG4gICAgdGhpcy5leWVwaWVjZVJlbmRlcmVyLnJlc2l6ZShNYXRoLm1heCg4OCwgZXllU2l6ZSkpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYXggPSBNYXRoLmFicyhwYWQuYXhlc1swXSA/PyAwKSA+IDAuMTggPyBwYWQuYXhlc1swXSA6IDA7XG4gICAgICBjb25zdCBheSA9IE1hdGguYWJzKHBhZC5heGVzWzFdID8/IDApID4gMC4xOCA/IHBhZC5heGVzWzFdIDogMDtcbiAgICAgIGlmIChheCAhPT0gMCB8fCBheSAhPT0gMCkge1xuICAgICAgICBjb25zdCBzcGVlZCA9IHRoaXMuc2xld01vZGUgPT09ICdmaW5lJyA/IDAuMjQgOiAwLjY1O1xuICAgICAgICBjb25zdCBjID0gdGhpcy5jbGFtcFRvRG9tZSh0aGlzLnJldGljbGVOeCArIGF4ICogc3BlZWQgKiBkdCwgdGhpcy5yZXRpY2xlTnkgKyBheSAqIHNwZWVkICogZHQpO1xuICAgICAgICB0aGlzLnJldGljbGVOeCA9IGMubng7XG4gICAgICAgIHRoaXMucmV0aWNsZU55ID0gYy5ueTtcbiAgICAgICAgdGhpcy5zbGV3VGFyZ2V0TnggPSBudWxsO1xuICAgICAgICB0aGlzLnNsZXdUYXJnZXROeSA9IG51bGw7XG4gICAgICAgIHRoaXMuc2xld1RhcmdldElkID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWRUaW1lICs9IGR0O1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAvLyBHZW50bGUgYW1iaWVudCBzdGFyIHJvdGF0aW9uIGJlaGluZCB0aXRsZSBzY3JlZW5cbiAgICAgIHRoaXMubHN0SG91cnMgPSBEVVNLX0xTVF9IT1VSUyArICgodGhpcy5lbGFwc2VkVGltZSAqIDAuMDQpICUgTFNUX1NQQU5fSE9VUlMpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkIHx8IHRoaXMubW9kYWxQYXVzZWQpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyAxLiBBZHZhbmNlIER1c2stdG8tRGF3biBOaWdodCBDbG9jayAocGF1c2VkIGR1cmluZyBpbnRlcmFjdGl2ZSB0dXRvcmlhbCBzbyBsZWFybmVycyBhcmVuJ3QgcnVzaGVkISlcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPCAwKSB7XG4gICAgICB0aGlzLnJlbWFpbmluZ1NlY29uZHMgPSBNYXRoLm1heCgwLCB0aGlzLnJlbWFpbmluZ1NlY29uZHMgLSBkdCk7XG4gICAgICBjb25zdCBlbGFwc2VkTmlnaHQgPSB0aGlzLnRvdGFsTmlnaHRCdWRnZXQgLSB0aGlzLnJlbWFpbmluZ1NlY29uZHM7XG4gICAgICB0aGlzLm5pZ2h0UHJvZ3Jlc3MgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBlbGFwc2VkTmlnaHQgLyB0aGlzLnRvdGFsTmlnaHRCdWRnZXQpKTtcbiAgICAgIHRoaXMubHN0SG91cnMgPSBEVVNLX0xTVF9IT1VSUyArIHRoaXMubmlnaHRQcm9ncmVzcyAqIExTVF9TUEFOX0hPVVJTO1xuXG4gICAgICBpZiAodGhpcy5yZW1haW5pbmdTZWNvbmRzIDw9IDApIHtcbiAgICAgICAgdGhpcy5maW5pc2hNYXJhdGhvbigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMi4gS2V5Ym9hcmQgJiBHYW1lcGFkIFNsZXdpbmdcbiAgICBsZXQgdnggPSAwO1xuICAgIGxldCB2eSA9IDA7XG4gICAgaWYgKHRoaXMua2V5c0Rvd24uaGFzKCdhcnJvd2xlZnQnKSB8fCB0aGlzLmtleXNEb3duLmhhcygnYScpKSB2eCAtPSAxO1xuICAgIGlmICh0aGlzLmtleXNEb3duLmhhcygnYXJyb3dyaWdodCcpIHx8IHRoaXMua2V5c0Rvd24uaGFzKCdkJykpIHZ4ICs9IDE7XG4gICAgaWYgKHRoaXMua2V5c0Rvd24uaGFzKCdhcnJvd3VwJykgfHwgdGhpcy5rZXlzRG93bi5oYXMoJ3cnKSkgdnkgLT0gMTtcbiAgICBpZiAodGhpcy5rZXlzRG93bi5oYXMoJ2Fycm93ZG93bicpIHx8IHRoaXMua2V5c0Rvd24uaGFzKCdzJykpIHZ5ICs9IDE7XG5cbiAgICBpZiAodnggIT09IDAgfHwgdnkgIT09IDApIHtcbiAgICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QodngsIHZ5KTtcbiAgICAgIGNvbnN0IGZpbmUgPSB0aGlzLnNsZXdNb2RlID09PSAnZmluZScgfHwgdGhpcy5rZXlzRG93bi5oYXMoJ3NoaWZ0Jyk7XG4gICAgICBjb25zdCBzcGVlZCA9IGZpbmUgPyAwLjIyIDogMC42MjtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNsYW1wVG9Eb21lKFxuICAgICAgICB0aGlzLnJldGljbGVOeCArICh2eCAvIGxlbikgKiBzcGVlZCAqIGR0LFxuICAgICAgICB0aGlzLnJldGljbGVOeSArICh2eSAvIGxlbikgKiBzcGVlZCAqIGR0XG4gICAgICApO1xuICAgICAgdGhpcy5yZXRpY2xlTnggPSBjLm54O1xuICAgICAgdGhpcy5yZXRpY2xlTnkgPSBjLm55O1xuICAgICAgdGhpcy5zbGV3VGFyZ2V0TnggPSBudWxsO1xuICAgICAgdGhpcy5zbGV3VGFyZ2V0TnkgPSBudWxsO1xuICAgICAgdGhpcy5zbGV3VGFyZ2V0SWQgPSBudWxsO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBvbGxHYW1lcGFkKGR0KTtcbiAgICB9XG5cbiAgICAvLyAzLiBBdXRvbWF0ZWQgR29UbyBTbGV3IEludGVycG9sYXRpb25cbiAgICBpZiAodGhpcy5zbGV3VGFyZ2V0SWQgIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IG9iaiA9IE1FU1NJRVJfQllfSUQuZ2V0KHRoaXMuc2xld1RhcmdldElkKTtcbiAgICAgIGlmIChvYmopIHtcbiAgICAgICAgY29uc3Qgc2t5ID0gcmFEZWNUb0FsdEF6KG9iai5yYSwgb2JqLmRlYywgdGhpcy5sc3RIb3Vycyk7XG4gICAgICAgIGlmIChza3kuYWx0ID49IDAuMikge1xuICAgICAgICAgIGNvbnN0IHAgPSBwcm9qZWN0QWx0QXpUb0RvbWUoc2t5LmFsdCwgc2t5LmF6KTtcbiAgICAgICAgICB0aGlzLnNsZXdUYXJnZXROeCA9IHAubng7XG4gICAgICAgICAgdGhpcy5zbGV3VGFyZ2V0TnkgPSBwLm55O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2xld1RhcmdldE54ICE9PSBudWxsICYmIHRoaXMuc2xld1RhcmdldE55ICE9PSBudWxsKSB7XG4gICAgICBjb25zdCBkeCA9IHRoaXMuc2xld1RhcmdldE54IC0gdGhpcy5yZXRpY2xlTng7XG4gICAgICBjb25zdCBkeSA9IHRoaXMuc2xld1RhcmdldE55IC0gdGhpcy5yZXRpY2xlTnk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgICAgY29uc3Qgc3RlcERpc3QgPSAxLjM1ICogZHQ7XG4gICAgICBpZiAoZGlzdCA8PSBzdGVwRGlzdCkge1xuICAgICAgICB0aGlzLnJldGljbGVOeCA9IHRoaXMuc2xld1RhcmdldE54O1xuICAgICAgICB0aGlzLnJldGljbGVOeSA9IHRoaXMuc2xld1RhcmdldE55O1xuICAgICAgICB0aGlzLnNsZXdUYXJnZXROeCA9IG51bGw7XG4gICAgICAgIHRoaXMuc2xld1RhcmdldE55ID0gbnVsbDtcbiAgICAgICAgdGhpcy5zbGV3VGFyZ2V0SWQgPSBudWxsO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5yZXRpY2xlTnggKz0gKGR4IC8gZGlzdCkgKiBzdGVwRGlzdDtcbiAgICAgICAgdGhpcy5yZXRpY2xlTnkgKz0gKGR5IC8gZGlzdCkgKiBzdGVwRGlzdDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBUYXJnZXQgTG9jay1PbiBEZXRlY3Rpb25cbiAgICBjb25zdCBwcmV2TG9ja2VkID0gdGhpcy5sb2NrZWRJZDtcbiAgICBjb25zdCBuZWFyZXN0ID0gdGhpcy5za3lSZW5kZXJlci5maW5kTmVhcmVzdFZpc2libGUodGhpcy5yZXRpY2xlTngsIHRoaXMucmV0aWNsZU55LCB0aGlzLmxzdEhvdXJzLCAwLjA1NSk7XG4gICAgdGhpcy5sb2NrZWRJZCA9IG5lYXJlc3Q/LmlkID8/IG51bGw7XG5cbiAgICBpZiAodGhpcy5sb2NrZWRJZCAhPT0gbnVsbCAmJiB0aGlzLmxvY2tlZElkICE9PSBwcmV2TG9ja2VkKSB7XG4gICAgICB0aGlzLnBsYXlTZngoJ2xvY2snLCAwLjU1KTtcbiAgICAgIC8vIFNsaWdodCByZWFsaXN0aWMgZGVmb2N1cyBvbiB0dXRvcmlhbCBzdGVwIDEgc28gcGxheWVyIGV4cGVyaWVuY2VzIGZvY3VzaW5nIVxuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwICYmIHRoaXMubG9ja2VkSWQgPT09IHRoaXMudHV0b3JpYWxUYXJnZXRJZCkge1xuICAgICAgICB0aGlzLmZvY3VzVmFsdWUgPSAyMjtcbiAgICAgICAgdGhpcy5odWQuc2V0Rm9jdXNWYWx1ZSgyMik7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgICAgdGhpcy5odWQudXBkYXRlVHV0b3JpYWxTdGVwKDEpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA8IDAgJiYgdGhpcy5zdGF0dXNlcy5nZXQodGhpcy5sb2NrZWRJZCkgPT09ICd1bmxvZ2dlZCcpIHtcbiAgICAgICAgLy8gR2VudGxlIGZvY3VzIGRyaWZ0IG9jY2FzaW9uYWxseSBmb3IgcmVhbGlzbSAoZWFzeSB0byB0d2VhayBvciBhdXRvLWZvY3VzKVxuICAgICAgICBjb25zdCBkcmlmdCA9ICgodGhpcy5sb2NrZWRJZCAqIDE3KSAlIDE5KSAtIDk7IC8vIC05Li4rOSAobW9zdGx5IHNoYXJwLCBzdWJ0bGUgcmVhbGlzbSlcbiAgICAgICAgdGhpcy5mb2N1c1ZhbHVlID0gNTAgKyBkcmlmdDtcbiAgICAgICAgdGhpcy5odWQuc2V0Rm9jdXNWYWx1ZSh0aGlzLmZvY3VzVmFsdWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIENoZWNrIEhvcml6b24gU2V0dGluZyAmIE1pc3NlZCBUYXJnZXRzXG4gICAgbGV0IHVyZ2VudE9iajogTWVzc2llck9iamVjdCB8IG51bGwgPSBudWxsO1xuICAgIGxldCB1cmdlbnRBbHQgPSA5OTk7XG4gICAgbGV0IHVyZ2VudENvdW50ID0gMDtcblxuICAgIGZvciAoY29uc3Qgb2JqIG9mIE1FU1NJRVJfQ0FUQUxPRykge1xuICAgICAgY29uc3Qgc3RhdHVzID0gdGhpcy5zdGF0dXNlcy5nZXQob2JqLmlkKTtcbiAgICAgIGlmIChzdGF0dXMgIT09ICd1bmxvZ2dlZCcpIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBza3kgPSByYURlY1RvQWx0QXoob2JqLnJhLCBvYmouZGVjLCB0aGlzLmxzdEhvdXJzKTtcbiAgICAgIGlmIChza3kuYWx0ID49IDIuMCkge1xuICAgICAgICB0aGlzLmhhc0JlZW5WaXNpYmxlLmFkZChvYmouaWQpO1xuICAgICAgfVxuXG4gICAgICBpZiAoc2t5LmFsdCA+PSAwLjIgJiYgc2t5LmFsdCA8IDE1LjUgJiYgc2t5LmhvdXJBbmdsZSA+IDApIHtcbiAgICAgICAgdXJnZW50Q291bnQrKztcbiAgICAgICAgaWYgKHNreS5hbHQgPCB1cmdlbnRBbHQpIHtcbiAgICAgICAgICB1cmdlbnRBbHQgPSBza3kuYWx0O1xuICAgICAgICAgIHVyZ2VudE9iaiA9IG9iajtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChza3kuYWx0IDwgMCAmJiB0aGlzLmhhc0JlZW5WaXNpYmxlLmhhcyhvYmouaWQpICYmIHNreS5ob3VyQW5nbGUgPiAwICYmIHRoaXMudHV0b3JpYWxTdGVwIDwgMCkge1xuICAgICAgICAvLyBUYXJnZXQgc2V0IGJlbG93IHRoZSB3ZXN0ZXJuIGhvcml6b24hXG4gICAgICAgIHRoaXMuc3RhdHVzZXMuc2V0KG9iai5pZCwgJ21pc3NlZCcpO1xuICAgICAgICB0aGlzLm1pc3NlZENvdW50Kys7XG4gICAgICAgIHRoaXMuc2NvcmUgPSBNYXRoLm1heCgwLCB0aGlzLnNjb3JlIC0gNTApO1xuICAgICAgICB0aGlzLnBsYXlTZngoJ3dhcm4nLCAwLjUpO1xuICAgICAgICB0aGlzLmh1ZC5zaG93VG9hc3QoYCR7b2JqLmNvZGV9IHNldCBiZWxvdyB0aGUgd2VzdGVybiBob3Jpem9uISAoLTUwIHB0cylgLCAnd2FybicpO1xuICAgICAgICBpZiAodGhpcy5sb2NrZWRJZCA9PT0gb2JqLmlkKSB0aGlzLmxvY2tlZElkID0gbnVsbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodXJnZW50T2JqICYmIHRoaXMudHV0b3JpYWxTdGVwIDwgMCkge1xuICAgICAgaWYgKHRoaXMuZWxhcHNlZFRpbWUgLSB0aGlzLmxhc3RXYXJuQWxlcnRUaW1lID4gMjgpIHtcbiAgICAgICAgdGhpcy5sYXN0V2FybkFsZXJ0VGltZSA9IHRoaXMuZWxhcHNlZFRpbWU7XG4gICAgICAgIHRoaXMucGxheVNmeCgnd2FybicsIDAuMzUpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMubG9nZ2VkQ291bnQgPj0gMykge1xuICAgICAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ2hvcml6b24nKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5odWQudXBkYXRlSG9yaXpvbkFsZXJ0KHVyZ2VudE9iaiwgdXJnZW50QWx0LCB1cmdlbnRDb3VudCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNjZW5lKCk6IHZvaWQge1xuICAgIHRoaXMuc2t5UmVuZGVyZXIucmVuZGVyKHtcbiAgICAgIGxzdEhvdXJzOiB0aGlzLmxzdEhvdXJzLFxuICAgICAgbmlnaHRQcm9ncmVzczogdGhpcy5uaWdodFByb2dyZXNzLFxuICAgICAgdGltZVNlYzogdGhpcy5lbGFwc2VkVGltZSxcbiAgICAgIHJldGljbGVOeDogdGhpcy5yZXRpY2xlTngsXG4gICAgICByZXRpY2xlTnk6IHRoaXMucmV0aWNsZU55LFxuICAgICAgc2xld1RhcmdldE54OiB0aGlzLnNsZXdUYXJnZXROeCxcbiAgICAgIHNsZXdUYXJnZXROeTogdGhpcy5zbGV3VGFyZ2V0TnksXG4gICAgICBsb2NrZWRJZDogdGhpcy5sb2NrZWRJZCxcbiAgICAgIGhvdmVyZWRJZDogdGhpcy5ob3ZlcmVkSWQsXG4gICAgICB0dXRvcmlhbFRhcmdldElkOiB0aGlzLnR1dG9yaWFsU3RlcCA+PSAwID8gdGhpcy50dXRvcmlhbFRhcmdldElkIDogbnVsbCxcbiAgICAgIHN0YXR1c2VzOiB0aGlzLnN0YXR1c2VzLFxuICAgICAgc2hvd0NvbnN0ZWxsYXRpb25zOiB0cnVlLFxuICAgICAgc2hvd0dyaWQ6IHRydWUsXG4gICAgfSk7XG5cbiAgICBjb25zdCBsb2NrZWRPYmogPSB0aGlzLmxvY2tlZElkICE9PSBudWxsID8gTUVTU0lFUl9CWV9JRC5nZXQodGhpcy5sb2NrZWRJZCkgPz8gbnVsbCA6IG51bGw7XG4gICAgY29uc3QgZm9jdXNFcnJvciA9IE1hdGguYWJzKHRoaXMuZm9jdXNWYWx1ZSAtIDUwKSAvIDUwO1xuICAgIGNvbnN0IHNreVNlZWQgPSBNYXRoLmZsb29yKCh0aGlzLnJldGljbGVOeCArIDIpICogMTgpICogMTAwICsgTWF0aC5mbG9vcigodGhpcy5yZXRpY2xlTnkgKyAyKSAqIDE4KTtcbiAgICB0aGlzLmV5ZXBpZWNlUmVuZGVyZXIucmVuZGVyKGxvY2tlZE9iaiwgZm9jdXNFcnJvciwgc2t5U2VlZCwgdGhpcy5lbGFwc2VkVGltZSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWRJbW1lZGlhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5odWQudXBkYXRlVG9wQmFyKFxuICAgICAgdGhpcy5uaWdodFByb2dyZXNzLFxuICAgICAgdGhpcy5sb2dnZWRDb3VudCxcbiAgICAgIHRoaXMuc2NvcmUsXG4gICAgICB0aGlzLnJlbWFpbmluZ1NlY29uZHNcbiAgICApO1xuXG4gICAgY29uc3QgeyBhbHQsIGF6IH0gPSBkb21lVG9BbHRBeih0aGlzLnJldGljbGVOeCwgdGhpcy5yZXRpY2xlTnkpO1xuICAgIGNvbnN0IGVxID0gYWx0QXpUb1JhRGVjKGFsdCwgYXosIHRoaXMubHN0SG91cnMpO1xuICAgIGNvbnN0IGxvY2tlZE9iaiA9IHRoaXMubG9ja2VkSWQgIT09IG51bGwgPyBNRVNTSUVSX0JZX0lELmdldCh0aGlzLmxvY2tlZElkKSA/PyBudWxsIDogbnVsbDtcbiAgICBjb25zdCBzdCA9IGxvY2tlZE9iaiA/IHRoaXMuc3RhdHVzZXMuZ2V0KGxvY2tlZE9iai5pZCkgPz8gJ3VubG9nZ2VkJyA6IG51bGw7XG4gICAgY29uc3QgZm9jdXNFcnJvciA9IE1hdGguYWJzKHRoaXMuZm9jdXNWYWx1ZSAtIDUwKSAvIDUwO1xuXG4gICAgdGhpcy5odWQudXBkYXRlRXllcGllY2VQYW5lbChsb2NrZWRPYmosIHN0LCBlcS5yYSwgZXEuZGVjLCBhbHQsIGF6LCBmb2N1c0Vycm9yKTtcbiAgfVxuXG4gIHByaXZhdGUgZnJhbWUobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gdGhpcy5sYXN0UmFmTXMpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdFJhZk1zID0gbm93O1xuXG4gICAgdGhpcy5zdGVwKGR0KTtcbiAgICB0aGlzLnJlbmRlclNjZW5lKCk7XG5cbiAgICBpZiAobm93IC0gdGhpcy5sYXN0SHVkU3luY01zID49IDEwMCkge1xuICAgICAgdGhpcy5sYXN0SHVkU3luY01zID0gbm93O1xuICAgICAgdGhpcy5zeW5jSHVkSW1tZWRpYXRlKCk7XG4gICAgfVxuXG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmZyYW1lKHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IHsgYWx0LCBheiB9ID0gZG9tZVRvQWx0QXoodGhpcy5yZXRpY2xlTngsIHRoaXMucmV0aWNsZU55KTtcbiAgICBjb25zdCBlcSA9IGFsdEF6VG9SYURlYyhhbHQsIGF6LCB0aGlzLmxzdEhvdXJzKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIDExMCAtIHRoaXMubWlzc2VkQ291bnQpLFxuICAgICAgbG9nZ2VkQ291bnQ6IHRoaXMubG9nZ2VkQ291bnQsXG4gICAgICBtaXNzZWRDb3VudDogdGhpcy5taXNzZWRDb3VudCxcbiAgICAgIHRvdGFsT2JqZWN0czogTUVTU0lFUl9DQVRBTE9HLmxlbmd0aCxcbiAgICAgIHJlbWFpbmluZ1NlY29uZHM6IE1hdGgucm91bmQodGhpcy5yZW1haW5pbmdTZWNvbmRzKSxcbiAgICAgIG5pZ2h0UHJvZ3Jlc3M6IE51bWJlcih0aGlzLm5pZ2h0UHJvZ3Jlc3MudG9GaXhlZCg0KSksXG4gICAgICBsc3RIb3VyczogTnVtYmVyKHRoaXMubHN0SG91cnMudG9GaXhlZCgzKSksXG4gICAgICBsb2NrZWRJZDogdGhpcy5sb2NrZWRJZCxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBmb2N1c1ZhbHVlOiB0aGlzLmZvY3VzVmFsdWUsXG4gICAgICBzbGV3TW9kZTogdGhpcy5zbGV3TW9kZSxcbiAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQgfHwgdGhpcy5tb2RhbFBhdXNlZCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBOdW1iZXIodGhpcy5yZXRpY2xlTngudG9GaXhlZCgzKSksXG4gICAgICAgIHk6IE51bWJlcih0aGlzLnJldGljbGVOeS50b0ZpeGVkKDMpKSxcbiAgICAgICAgYXo6IE1hdGgucm91bmQoYXopLFxuICAgICAgICBhbHQ6IE1hdGgucm91bmQoYWx0KSxcbiAgICAgICAgcmE6IE51bWJlcihlcS5yYS50b0ZpeGVkKDIpKSxcbiAgICAgICAgZGVjOiBOdW1iZXIoZXEuZGVjLnRvRml4ZWQoMikpLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cFdpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5yZW5kZXJTY2VuZSgpO1xuICAgICAgICBzZWxmLnN5bmNIdWRJbW1lZGlhdGUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzbGV3VG9NZXNzaWVyKGlkOiBudW1iZXIpIHtcbiAgICAgICAgc2VsZi5zbGV3VG9NZXNzaWVyKGlkKTtcbiAgICAgIH0sXG4gICAgICBjbGFzc2lmeUxvY2tlZCh0eXBlOiBNZXNzaWVyVHlwZSkge1xuICAgICAgICBzZWxmLmNsYXNzaWZ5TG9ja2VkKHR5cGUpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TWFyYXRob24oc2tpcFR1dG9yaWFsPzogYm9vbGVhbikge1xuICAgICAgICBzZWxmLnN0YXJ0TWFyYXRob24oQm9vbGVhbihza2lwVHV0b3JpYWwpKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5uZXcgRGVlcFNreU1hcmF0aG9uR2FtZSgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxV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QUFLLE9BQU8sVUFBVTtBQUFBO0FBQUE7QUFBQSxJQUdwRCxFQUFFLE1BQU0sU0FBUyxJQUFJLE9BQU8sS0FBSyxRQUFRLEtBQUssR0FBSyxPQUFPLFVBQVU7QUFBQSxJQUNwRSxFQUFFLE1BQU0sWUFBWSxJQUFJLE9BQU8sS0FBSyxPQUFPLEtBQUssR0FBSyxPQUFPLFVBQVU7QUFBQTtBQUFBLElBR3RFLEVBQUUsTUFBTSxTQUFTLElBQUksT0FBTyxLQUFLLE9BQU8sS0FBSyxLQUFLLE9BQU8sVUFBVTtBQUFBLElBQ25FLEVBQUUsSUFBSSxPQUFPLEtBQUssT0FBTyxLQUFLLEtBQUssT0FBTyxVQUFVO0FBQUE7QUFBQSxJQUNwRCxFQUFFLElBQUksTUFBTSxLQUFLLE9BQU8sS0FBSyxLQUFLLE9BQU8sVUFBVTtBQUFBO0FBQUEsSUFDbkQsRUFBRSxJQUFJLE9BQU8sS0FBSyxPQUFPLEtBQUssS0FBSyxPQUFPLFVBQVU7QUFBQTtBQUFBLElBQ3BELEVBQUUsSUFBSSxNQUFNLEtBQUssT0FBTyxLQUFLLEtBQUssT0FBTyxVQUFVO0FBQUE7QUFBQSxJQUNuRCxFQUFFLElBQUksTUFBTSxLQUFLLE9BQU8sS0FBSyxLQUFLLE9BQU8sVUFBVTtBQUFBO0FBQUEsSUFDbkQsRUFBRSxNQUFNLFVBQVUsSUFBSSxPQUFPLEtBQUssT0FBTyxLQUFLLEtBQUssT0FBTyxVQUFVO0FBQUE7QUFBQSxJQUdwRSxFQUFFLE1BQU0sV0FBVyxJQUFJLE1BQU0sS0FBSyxPQUFPLEtBQUssR0FBSyxPQUFPLFVBQVU7QUFBQTtBQUFBLElBR3BFLEVBQUUsSUFBSSxNQUFNLEtBQUssT0FBTyxLQUFLLEtBQUssT0FBTyxVQUFVO0FBQUE7QUFBQSxJQUNuRCxFQUFFLElBQUksTUFBTSxLQUFLLE9BQU8sS0FBSyxLQUFLLE9BQU8sVUFBVTtBQUFBO0FBQUEsSUFDbkQsRUFBRSxJQUFJLE1BQU0sS0FBSyxPQUFPLEtBQUssS0FBSyxPQUFPLFVBQVU7QUFBQTtBQUFBLElBQ25ELEVBQUUsSUFBSSxNQUFNLEtBQUssT0FBTyxLQUFLLEtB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
