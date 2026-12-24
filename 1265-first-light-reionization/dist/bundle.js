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
  var SOURCE_SPECS = {
    pop3: {
      id: "pop3",
      name: "Pop III Star Nursery",
      shortName: "Star Nursery",
      cost: 25,
      targetRadius: 2.15,
      expandSpeed: 1.05,
      uvPower: 0.42,
      energyRate: 2.6,
      accentColor: "#56e0ff",
      tagline: "Fast burst of first-generation giant stars.",
      unlockHint: "Available from the Cosmic Dark Ages"
    },
    dwarf: {
      id: "dwarf",
      name: "Early Dwarf Galaxy",
      shortName: "Dwarf Galaxy",
      cost: 55,
      targetRadius: 3.15,
      expandSpeed: 0.72,
      uvPower: 0.48,
      energyRate: 5.5,
      accentColor: "#4895ff",
      tagline: "Millions of young stars emitting steady UV light.",
      unlockHint: "Unlocks at 16% Transparency (or 2 Star Nurseries)"
    },
    quasar: {
      id: "quasar",
      name: "Quasar Beacon",
      shortName: "Quasar Beacon",
      cost: 105,
      targetRadius: 4.3,
      expandSpeed: 0.85,
      uvPower: 0.78,
      energyRate: 9.5,
      accentColor: "#b58cff",
      tagline: "Supermassive black hole jets piercing dense fog.",
      unlockHint: "Unlocks at 45% Transparency"
    }
  };
  var SECTORS = [
    {
      index: 0,
      id: "first_dawn",
      name: "Sector I: First Dawn",
      subtitle: "Ignite the first stars and merge your opening ionization bubbles.",
      cols: 10,
      rows: 7,
      startingEnergy: 75,
      passiveEnergyRate: 2.4,
      seed: 104729,
      denseCount: 5,
      filamentCount: 6,
      unlockAllAtStart: false,
      completionFact: "Around 150\u2013400 million years after the Big Bang, the first Population III stars and tiny dwarf galaxies carved out glowing bubbles of transparent space across the dark cosmos."
    },
    {
      index: 1,
      id: "filament_web",
      name: "Sector II: Cosmic Web",
      subtitle: "Break through thick neutral hydrogen clouds along primordial gas filaments.",
      cols: 12,
      rows: 8,
      startingEnergy: 85,
      passiveEnergyRate: 2.2,
      seed: 229403,
      denseCount: 11,
      filamentCount: 9,
      unlockAllAtStart: true,
      completionFact: "Gravity pulled hydrogen gas into giant cosmic filaments. Galaxies clustered along these webs, causing their ionization bubbles to overlap and merge rapidly\u2014a phase called percolation."
    },
    {
      index: 2,
      id: "cosmic_reionization",
      name: "Sector III: Dawn of Starlight",
      subtitle: "Clear the final dense fog pockets with Quasar Beacons to make the universe transparent.",
      cols: 14,
      rows: 9,
      startingEnergy: 95,
      passiveEnergyRate: 2,
      seed: 391847,
      denseCount: 17,
      filamentCount: 12,
      unlockAllAtStart: true,
      completionFact: "By 1 billion years after the Big Bang, almost all neutral hydrogen between galaxies was ionized. Starlight could finally travel billions of light-years unhindered to reach our telescopes today!"
    }
  ];
  var TUTORIAL_STEPS = [
    {
      id: "place_first",
      title: "Step 1 of 4: Ignite First Light",
      body: "The universe is trapped in opaque Neutral Hydrogen fog. Click the highlighted tile to ignite your first Pop III Star Nursery.",
      touchBody: "The universe is trapped in opaque Neutral Hydrogen fog. Tap the highlighted tile to ignite your first Pop III Star Nursery.",
      actionHint: "Place a Star Nursery on the glowing tile"
    },
    {
      id: "merge_bubbles",
      title: "Step 2 of 4: Merge Ionization Bubbles",
      body: "Watch the sapphire bubble clear the fog! Now click the second highlighted tile nearby so the two bubbles overlap and trigger a Percolation Boost.",
      touchBody: "Watch the sapphire bubble clear the fog! Now tap the second highlighted tile nearby so the two bubbles overlap and trigger a Percolation Boost.",
      actionHint: "Place a second Star Nursery to merge bubbles"
    },
    {
      id: "use_scanner",
      title: "Step 3 of 4: Use the Spectrometer",
      body: "Real astrophysicists measure fog density and Redshift with a Spectrometer. Select the Spectrometer tool below and click any tile to inspect it.",
      touchBody: "Real astrophysicists measure fog density and Redshift with a Spectrometer. Tap Spectrometer below, then tap any tile to inspect it.",
      actionHint: "Select Spectrometer and scan a tile"
    },
    {
      id: "finish_era",
      title: "Step 4 of 4: Lift the Cosmic Fog",
      body: "Great work! Keep igniting Star Nurseries, Early Dwarf Galaxies, and Quasar Beacons until Universe Transparency reaches 100%.",
      touchBody: "Great work! Keep igniting Star Nurseries, Early Dwarf Galaxies, and Quasar Beacons until Universe Transparency reaches 100%.",
      actionHint: "Reach 100% Transparency to complete the era"
    }
  ];
  var CONCEPTS = {
    neutral_hydrogen: {
      id: "neutral_hydrogen",
      badge: "Cosmology Concept",
      title: "Neutral Hydrogen Fog (H I)",
      plainLanguage: "After the Big Bang cooled down, protons and electrons paired up into neutral hydrogen atoms. Like thick mist on a foggy night, neutral hydrogen absorbs ultraviolet starlight\u2014plunging the young universe into the Cosmic Dark Ages.",
      realSpaceFact: "The Cosmic Dark Ages lasted roughly 150 million years before the very first stars switched on!"
    },
    bubble_merge: {
      id: "bubble_merge",
      badge: "Reionization Physics",
      title: "Ionization Bubble Merging",
      plainLanguage: "High-energy ultraviolet (UV) light knocks electrons off hydrogen atoms\u2014turning opaque fog into crystal-clear ionized gas. When two bubbles overlap, their UV light combines and clears the fog 45% faster!",
      realSpaceFact: 'Astrophysicists call this phase "percolation"\u2014like bubbles in simmering water joining together until the whole universe becomes transparent.'
    },
    dwarf_galaxy: {
      id: "dwarf_galaxy",
      badge: "New Light Source Unlocked",
      title: "Early Dwarf Galaxy",
      plainLanguage: "Unlike single giant stars that burn out quickly, Early Dwarf Galaxies pack millions of young stars together. They carve out wider, steady ionization bubbles and generate more Cosmic Energy over time.",
      realSpaceFact: "Modern infrared space telescopes have spotted tiny galaxies from just 300 million years after the Big Bang\u2014likely the main engines of cosmic reionization!"
    },
    quasar_beacon: {
      id: "quasar_beacon",
      badge: "New Light Source Unlocked",
      title: "Quasar Beacon",
      plainLanguage: "A Quasar is a supermassive black hole actively swallowing swirling gas at the heart of a young galaxy. It blasts blazing ultraviolet and X-ray jets that rapidly pierce even the thickest Dense Hydrogen Clouds!",
      realSpaceFact: "Quasars are among the brightest objects in the entire cosmos, acting like distant lighthouses that let astronomers measure ancient fog along their sightlines."
    },
    spectrometer_redshift: {
      id: "spectrometer_redshift",
      badge: "Astrophysics Instrument",
      title: "Spectrometer & Redshift (z)",
      plainLanguage: 'A Spectrometer splits starlight into a rainbow of wavelengths. Because space is expanding, light from the early universe stretches toward redder wavelengths\u2014a shift astronomers measure with the number "z" (Redshift).',
      realSpaceFact: "Higher Redshift (z) means looking farther back in time! Reionization happened mostly between z = 15 and z = 6."
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Cosmic Dark Ages",
      shortTag: "Era (~380K \u2013 150M yrs)",
      definition: "The pitch-black era after the Cosmic Microwave Background glow faded and before the first stars ignited. The universe was filled with cold, opaque neutral hydrogen gas."
    },
    {
      term: "Neutral Hydrogen (H I)",
      shortTag: "Opaque Gas",
      definition: "Hydrogen atoms that still have their electron attached. Neutral hydrogen easily absorbs ultraviolet light, acting like a dense cosmic fog."
    },
    {
      term: "Ionization",
      shortTag: "Physics Process",
      definition: "When energetic ultraviolet light knocks an electron away from an atom. Ionized hydrogen (H II) lets starlight pass straight through, making space transparent."
    },
    {
      term: "Reionization",
      shortTag: "Cosmic Milestone",
      definition: "The universe-wide transformation (150M to 1 billion years after the Big Bang) when the first stars, dwarf galaxies, and quasars ionized the neutral fog forever."
    },
    {
      term: "Population III Stars",
      shortTag: "First Stars",
      definition: "The very first generation of stars\u2014massive, blazing-hot giants made purely of primordial hydrogen and helium. They lived fast and sparked the first ionization bubbles."
    },
    {
      term: "Early Dwarf Galaxy",
      shortTag: "UV Engine",
      definition: "A compact, star-forming early galaxy containing millions of bright young stars. Together, dwarf galaxies supplied most of the UV photons that cleared the universe."
    },
    {
      term: "Quasar",
      shortTag: "Black Hole Beacon",
      definition: "An intensely bright galactic core powered by a feeding supermassive black hole, firing powerful jets of radiation across vast stretches of space."
    },
    {
      term: "Redshift (z)",
      shortTag: "Cosmic Clock",
      definition: "The stretching of light wavelengths as the universe expands. Astronomers use Redshift (z) like a time machine\u2014larger z means older, more distant light."
    },
    {
      term: "Spectrometer",
      shortTag: "Science Tool",
      definition: "An instrument attached to telescopes that separates light into wavelengths, revealing what gases are present and how much neutral hydrogen fog lies in the way."
    },
    {
      term: "Cosmic Microwave Background",
      shortTag: "CMB Glow",
      definition: "The faint afterglow of the hot early universe released 380,000 years after the Big Bang\u2014right before space cooled into the Cosmic Dark Ages."
    }
  ];
  var OBSERVATION_LOG_ENTRIES = [
    {
      id: "obs_first_star",
      title: "First Light Detected",
      instrument: "Deep-Field Infrared Imager",
      epochLabel: "z \u2248 20 (180M yrs)",
      summary: "Primordial Population III stars ignite inside dark-matter halos, carving the earliest pockets of transparent ionized hydrogen.",
      unlockHint: "Ignite your first Pop III Star Nursery"
    },
    {
      id: "obs_percolation",
      title: "Ionized Bubble Percolation",
      instrument: "21-cm Radio Interferometer Array",
      epochLabel: "z \u2248 12 (370M yrs)",
      summary: "Radio astronomers track the faint 21-cm hum of neutral hydrogen. Gaps in that signal show expanding ionized bubbles overlapping and merging!",
      unlockHint: "Overlap two ionization bubbles"
    },
    {
      id: "obs_spectrometer",
      title: "Lyman-Alpha Absorption Trough",
      instrument: "Near-Infrared Spectrograph",
      epochLabel: "z \u2248 10 (480M yrs)",
      summary: "By splitting distant starlight into a spectrum, scientists spot missing ultraviolet wavelengths\u2014proof that neutral hydrogen fog still surrounds young galaxies.",
      unlockHint: "Scan any cosmic tile with the Spectrometer"
    },
    {
      id: "obs_dwarf_galaxy",
      title: "Ultra-Faint Dwarf Galaxies",
      instrument: "Space Infrared Observatory",
      epochLabel: "z \u2248 9 (550M yrs)",
      summary: "Deep-space exposures reveal swarms of tiny, energetic dwarf galaxies. Their steady ultraviolet output does the heavy lifting of cosmic reionization.",
      unlockHint: "Place an Early Dwarf Galaxy"
    },
    {
      id: "obs_quasar",
      title: "Distant Quasar Sightline",
      instrument: "Optical / IR Quasar Survey",
      epochLabel: "z \u2248 7 (770M yrs)",
      summary: "Blazing light from an ancient supermassive black hole pierces dense hydrogen clouds, illuminating the final patches of cosmic fog.",
      unlockHint: "Place a Quasar Beacon"
    },
    {
      id: "obs_transparent",
      title: "Dawn of Starlight",
      instrument: "All-Sky Cosmology Archive",
      epochLabel: "z \u2248 5.5 (1.0B yrs)",
      summary: "Reionization is complete! With the neutral hydrogen fog lifted, starlight and galaxy clusters shine freely across billions of light-years.",
      unlockHint: "Reach 100% Universe Transparency in any sector"
    }
  ];

  // src/renderer.ts
  var CosmosRenderer = class {
    canvas;
    ctx;
    fogCanvas;
    fogCtx;
    width = 1280;
    height = 720;
    dpr = 1;
    bgImage;
    bgLoaded = false;
    fogParticles = [];
    twinkleStars = [];
    gridView = { x: 0, y: 0, tileSize: 64, width: 640, height: 448 };
    hoveredTile = null;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D canvas context unavailable");
      this.ctx = ctx;
      this.fogCanvas = document.createElement("canvas");
      const fCtx = this.fogCanvas.getContext("2d");
      if (!fCtx) throw new Error("Offscreen 2D canvas context unavailable");
      this.fogCtx = fCtx;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImage.src = "assets/bg_deep_cosmos.png";
      for (let i = 0; i < 65; i++) {
        this.fogParticles.push({
          x: Math.random(),
          y: Math.random(),
          r: 22 + Math.random() * 58,
          vx: (Math.random() - 0.5) * 0.012,
          vy: (Math.random() - 0.5) * 9e-3,
          alpha: 0.08 + Math.random() * 0.12
        });
      }
      const hues = ["#ffffff", "#a8e6ff", "#7ac8ff", "#ffe9b8", "#c6b8ff"];
      for (let i = 0; i < 90; i++) {
        this.twinkleStars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.7 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          speed: 1.2 + Math.random() * 2.4,
          hue: hues[i % hues.length]
        });
      }
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(240, window.innerHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      const fogScale = 0.5;
      this.fogCanvas.width = Math.max(160, Math.round(this.width * fogScale));
      this.fogCanvas.height = Math.max(120, Math.round(this.height * fogScale));
    }
    computeGridViewport(sim) {
      const isShort = this.height < 480;
      const isNarrow = this.width < 600;
      const topMargin = isShort ? sim.tutorialActive ? 114 : 56 : sim.tutorialActive ? 148 : 74;
      const bottomMargin = isShort ? 74 : isNarrow ? 112 : 102;
      const sideMargin = isNarrow ? 14 : 28;
      const availW = Math.max(200, this.width - sideMargin * 2);
      const availH = Math.max(150, this.height - topMargin - bottomMargin);
      const tileSize = Math.floor(Math.min(availW / sim.sector.cols, availH / sim.sector.rows));
      const clampedTile = Math.max(24, Math.min(82, tileSize));
      const gridW = clampedTile * sim.sector.cols;
      const gridH = clampedTile * sim.sector.rows;
      const x = Math.round((this.width - gridW) * 0.5);
      const y = Math.round(topMargin + (availH - gridH) * 0.5);
      this.gridView = { x, y, tileSize: clampedTile, width: gridW, height: gridH };
      return this.gridView;
    }
    screenToTile(clientX, clientY, sim) {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const gv = this.gridView;
      const col = Math.floor((px - gv.x) / gv.tileSize);
      const row = Math.floor((py - gv.y) / gv.tileSize);
      if (col < 0 || row < 0 || col >= sim.sector.cols || row >= sim.sector.rows) {
        return null;
      }
      return { col, row };
    }
    render(sim, screen, dt) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      this.computeGridViewport(sim);
      for (const p of this.fogParticles) {
        p.x = (p.x + p.vx * dt + 1) % 1;
        p.y = (p.y + p.vy * dt + 1) % 1;
      }
      this.drawDeepCosmos(ctx, sim.time);
      if (screen === "title") {
        this.renderAmbientTitle(ctx, sim);
        ctx.restore();
        return;
      }
      this.drawGridUnderlay(ctx, sim);
      this.drawFogAndCutouts(ctx, sim);
      this.drawBubbleRimsAndBridges(ctx, sim.sources, sim.time);
      this.drawGridOverlay(ctx, sim);
      for (const src of sim.sources) {
        this.drawLightSource(ctx, src, sim.time);
      }
      this.drawFloatingFX(ctx, sim);
      ctx.restore();
    }
    drawDeepCosmos(ctx, time) {
      const bgGrad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        40,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.85
      );
      bgGrad.addColorStop(0, "#0d2248");
      bgGrad.addColorStop(0.55, "#07132c");
      bgGrad.addColorStop(1, "#030816");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgLoaded && this.bgImage.naturalWidth > 0) {
        const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
        const viewAspect = this.width / this.height;
        let drawW = this.width;
        let drawH = this.height;
        let ox = 0;
        let oy = 0;
        if (viewAspect > imgAspect) {
          drawH = this.width / imgAspect;
          oy = (this.height - drawH) * 0.5;
        } else {
          drawW = this.height * imgAspect;
          ox = (this.width - drawW) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.92;
        ctx.drawImage(this.bgImage, ox, oy, drawW, drawH);
        ctx.restore();
      }
      for (const st of this.twinkleStars) {
        const tw = 0.45 + 0.55 * Math.sin(time * st.speed + st.phase);
        ctx.fillStyle = st.hue;
        ctx.globalAlpha = tw * 0.85;
        ctx.beginPath();
        ctx.arc(st.x * this.width, st.y * this.height, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    renderAmbientTitle(ctx, sim) {
      const fCtx = this.fogCtx;
      const fw = this.fogCanvas.width;
      const fh = this.fogCanvas.height;
      const sx = fw / this.width;
      const sy = fh / this.height;
      fCtx.save();
      fCtx.globalCompositeOperation = "source-over";
      fCtx.fillStyle = "rgba(5, 7, 16, 0.90)";
      fCtx.fillRect(0, 0, fw, fh);
      for (const p of this.fogParticles) {
        const g = fCtx.createRadialGradient(
          p.x * fw,
          p.y * fh,
          1,
          p.x * fw,
          p.y * fh,
          p.r * sx
        );
        g.addColorStop(0, `rgba(20, 26, 52, ${p.alpha})`);
        g.addColorStop(1, "rgba(5, 7, 16, 0)");
        fCtx.fillStyle = g;
        fCtx.beginPath();
        fCtx.arc(p.x * fw, p.y * fh, p.r * sx, 0, Math.PI * 2);
        fCtx.fill();
      }
      fCtx.globalCompositeOperation = "destination-out";
      const gv = this.gridView;
      for (const s of sim.ambientSources) {
        const cx = (gv.x + (s.col + 0.5) * gv.tileSize) * sx;
        const cy = (gv.y + (s.row + 0.5) * gv.tileSize) * sy;
        const rad = s.currentRadius * gv.tileSize * sx;
        const g = fCtx.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(0.65, "rgba(0,0,0,0.88)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        fCtx.fillStyle = g;
        fCtx.beginPath();
        fCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        fCtx.fill();
      }
      fCtx.restore();
      ctx.drawImage(this.fogCanvas, 0, 0, this.width, this.height);
      this.drawBubbleRimsAndBridges(ctx, sim.ambientSources, sim.time);
      for (const s of sim.ambientSources) {
        this.drawLightSource(ctx, s, sim.time);
      }
    }
    drawGridUnderlay(ctx, sim) {
      const gv = this.gridView;
      for (const tile of sim.tiles) {
        const cleared = 1 - Math.min(1, tile.neutralH / tile.initialNeutralH);
        if (cleared > 0.05) {
          const tx = gv.x + tile.col * gv.tileSize;
          const ty = gv.y + tile.row * gv.tileSize;
          ctx.fillStyle = tile.overlapCount >= 2 ? `rgba(74, 210, 255, ${0.14 * cleared})` : `rgba(48, 145, 255, ${0.09 * cleared})`;
          ctx.fillRect(tx, ty, gv.tileSize, gv.tileSize);
        }
      }
    }
    drawFogAndCutouts(ctx, sim) {
      const fCtx = this.fogCtx;
      const fw = this.fogCanvas.width;
      const fh = this.fogCanvas.height;
      const sx = fw / this.width;
      const sy = fh / this.height;
      const gv = this.gridView;
      fCtx.save();
      fCtx.globalCompositeOperation = "source-over";
      fCtx.clearRect(0, 0, fw, fh);
      const globalFogAlpha = Math.max(0.06, 0.94 - sim.transparency / 100 * 0.88);
      fCtx.fillStyle = `rgba(6, 8, 18, ${globalFogAlpha.toFixed(3)})`;
      fCtx.fillRect(0, 0, fw, fh);
      for (const tile of sim.tiles) {
        const fogRatio = Math.max(0, Math.min(1, tile.neutralH / tile.initialNeutralH));
        if (fogRatio <= 0.01) continue;
        const cx = (gv.x + (tile.col + 0.5) * gv.tileSize) * sx;
        const cy = (gv.y + (tile.row + 0.5) * gv.tileSize) * sy;
        const rad = gv.tileSize * 0.92 * sx;
        const g = fCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
        if (tile.terrain === "dense") {
          g.addColorStop(0, `rgba(18, 13, 38, ${(0.95 * fogRatio).toFixed(3)})`);
          g.addColorStop(0.7, `rgba(11, 10, 26, ${(0.72 * fogRatio).toFixed(3)})`);
          g.addColorStop(1, "rgba(6, 8, 18, 0)");
        } else {
          g.addColorStop(0, `rgba(7, 10, 22, ${(0.88 * fogRatio).toFixed(3)})`);
          g.addColorStop(1, "rgba(6, 8, 18, 0)");
        }
        fCtx.fillStyle = g;
        fCtx.beginPath();
        fCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        fCtx.fill();
      }
      for (const p of this.fogParticles) {
        const g = fCtx.createRadialGradient(
          p.x * fw,
          p.y * fh,
          1,
          p.x * fw,
          p.y * fh,
          p.r * sx
        );
        g.addColorStop(0, `rgba(22, 28, 56, ${(p.alpha * globalFogAlpha).toFixed(3)})`);
        g.addColorStop(1, "rgba(6, 8, 18, 0)");
        fCtx.fillStyle = g;
        fCtx.beginPath();
        fCtx.arc(p.x * fw, p.y * fh, p.r * sx, 0, Math.PI * 2);
        fCtx.fill();
      }
      fCtx.globalCompositeOperation = "destination-out";
      for (const tile of sim.tiles) {
        const cleared = 1 - Math.max(0, Math.min(1, tile.neutralH / tile.initialNeutralH));
        if (cleared <= 0.04) continue;
        const cx = (gv.x + (tile.col + 0.5) * gv.tileSize) * sx;
        const cy = (gv.y + (tile.row + 0.5) * gv.tileSize) * sy;
        const rad = gv.tileSize * (0.72 + cleared * 0.42) * sx;
        const g = fCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
        g.addColorStop(0, `rgba(0, 0, 0, ${Math.min(1, cleared * 1.15).toFixed(3)})`);
        g.addColorStop(0.7, `rgba(0, 0, 0, ${(cleared * 0.72).toFixed(3)})`);
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        fCtx.fillStyle = g;
        fCtx.beginPath();
        fCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        fCtx.fill();
      }
      for (const src of sim.sources) {
        const cx = (gv.x + (src.col + 0.5) * gv.tileSize) * sx;
        const cy = (gv.y + (src.row + 0.5) * gv.tileSize) * sy;
        const rad = src.currentRadius * gv.tileSize * sx;
        const g = fCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
        g.addColorStop(0, "rgba(0,0,0,0.96)");
        g.addColorStop(0.65, "rgba(0,0,0,0.68)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        fCtx.fillStyle = g;
        fCtx.beginPath();
        fCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        fCtx.fill();
      }
      fCtx.restore();
      ctx.drawImage(this.fogCanvas, 0, 0, this.width, this.height);
    }
    drawBubbleRimsAndBridges(ctx, sources, time) {
      const gv = this.gridView;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const src of sources) {
        const cx = gv.x + (src.col + 0.5) * gv.tileSize;
        const cy = gv.y + (src.row + 0.5) * gv.tileSize;
        const rad = src.currentRadius * gv.tileSize;
        const pulse = 1 + Math.sin(time * 2.2 + src.id) * 0.025;
        const innerGrad = ctx.createRadialGradient(cx, cy, rad * 0.55, cx, cy, rad * pulse);
        if (src.type === "quasar") {
          innerGrad.addColorStop(0, "rgba(130, 95, 255, 0)");
          innerGrad.addColorStop(0.82, "rgba(120, 160, 255, 0.12)");
          innerGrad.addColorStop(0.95, "rgba(165, 130, 255, 0.34)");
          innerGrad.addColorStop(1, "rgba(80, 210, 255, 0)");
        } else if (src.type === "dwarf") {
          innerGrad.addColorStop(0, "rgba(40, 140, 255, 0)");
          innerGrad.addColorStop(0.82, "rgba(56, 175, 255, 0.11)");
          innerGrad.addColorStop(0.95, "rgba(82, 214, 255, 0.30)");
          innerGrad.addColorStop(1, "rgba(40, 140, 255, 0)");
        } else {
          innerGrad.addColorStop(0, "rgba(55, 215, 255, 0)");
          innerGrad.addColorStop(0.8, "rgba(72, 224, 255, 0.12)");
          innerGrad.addColorStop(0.95, "rgba(120, 240, 255, 0.32)");
          innerGrad.addColorStop(1, "rgba(55, 215, 255, 0)");
        }
        ctx.fillStyle = innerGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, rad * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = src.type === "quasar" ? "rgba(182, 148, 255, 0.45)" : src.type === "dwarf" ? "rgba(92, 185, 255, 0.42)" : "rgba(105, 232, 255, 0.48)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, rad * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const a of sources) {
        for (const bId of a.mergedWith) {
          if (bId <= a.id) continue;
          const b = sources.find((s) => s.id === bId);
          if (!b) continue;
          const ax = gv.x + (a.col + 0.5) * gv.tileSize;
          const ay = gv.y + (a.row + 0.5) * gv.tileSize;
          const bx = gv.x + (b.col + 0.5) * gv.tileSize;
          const by = gv.y + (b.row + 0.5) * gv.tileSize;
          const g = ctx.createLinearGradient(ax, ay, bx, by);
          g.addColorStop(0, "rgba(96, 230, 255, 0.18)");
          g.addColorStop(0.5, "rgba(150, 245, 255, 0.38)");
          g.addColorStop(1, "rgba(96, 230, 255, 0.18)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.lineDashOffset = -time * 18;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawGridOverlay(ctx, sim) {
      const gv = this.gridView;
      ctx.strokeStyle = "rgba(110, 195, 255, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gv.x - 1, gv.y - 1, gv.width + 2, gv.height + 2);
      ctx.strokeStyle = "rgba(110, 195, 255, 0.11)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 1; c < sim.sector.cols; c++) {
        const x = gv.x + c * gv.tileSize + 0.5;
        ctx.moveTo(x, gv.y);
        ctx.lineTo(x, gv.y + gv.height);
      }
      for (let r = 1; r < sim.sector.rows; r++) {
        const y = gv.y + r * gv.tileSize + 0.5;
        ctx.moveTo(gv.x, y);
        ctx.lineTo(gv.x + gv.width, y);
      }
      ctx.stroke();
      for (const tile of sim.tiles) {
        const cx = gv.x + (tile.col + 0.5) * gv.tileSize;
        const cy = gv.y + (tile.row + 0.5) * gv.tileSize;
        const fogRatio = Math.max(0, Math.min(1, tile.neutralH / tile.initialNeutralH));
        if (tile.terrain === "dense" && fogRatio > 0.12) {
          ctx.save();
          ctx.strokeStyle = `rgba(155, 118, 255, ${(0.42 * fogRatio).toFixed(3)})`;
          ctx.fillStyle = `rgba(92, 62, 185, ${(0.22 * fogRatio).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          const r = gv.tileSize * 0.28;
          ctx.beginPath();
          ctx.arc(cx - r * 0.3, cy, r * 0.72, 0, Math.PI * 2);
          ctx.arc(cx + r * 0.32, cy + r * 0.1, r * 0.62, 0, Math.PI * 2);
          ctx.arc(cx, cy - r * 0.25, r * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (tile.terrain === "filament" && tile.sourceId === null) {
          const pulse = 0.55 + 0.45 * Math.sin(sim.time * 2.5 + tile.col + tile.row);
          ctx.save();
          ctx.strokeStyle = `rgba(112, 245, 200, ${(0.55 * pulse).toFixed(3)})`;
          ctx.fillStyle = `rgba(112, 245, 200, ${(0.18 * pulse).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          const r = gv.tileSize * 0.17;
          ctx.beginPath();
          ctx.moveTo(cx, cy - r);
          ctx.lineTo(cx + r, cy);
          ctx.lineTo(cx, cy + r);
          ctx.lineTo(cx - r, cy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      if (sim.tutorialActive && (sim.tutorialStep === 0 || sim.tutorialStep === 1)) {
        const target = sim.tutorialTargets[sim.tutorialStep];
        if (target) {
          const tx = gv.x + target.col * gv.tileSize;
          const ty = gv.y + target.row * gv.tileSize;
          const pulse = 0.5 + 0.5 * Math.sin(sim.time * 5.2);
          ctx.save();
          ctx.strokeStyle = `rgba(102, 242, 255, ${(0.65 + 0.35 * pulse).toFixed(3)})`;
          ctx.fillStyle = `rgba(86, 224, 255, ${(0.14 + 0.12 * pulse).toFixed(3)})`;
          ctx.lineWidth = 2.5;
          ctx.fillRect(tx + 2, ty + 2, gv.tileSize - 4, gv.tileSize - 4);
          ctx.strokeRect(tx + 2, ty + 2, gv.tileSize - 4, gv.tileSize - 4);
          ctx.beginPath();
          ctx.arc(
            tx + gv.tileSize * 0.5,
            ty + gv.tileSize * 0.5,
            gv.tileSize * (0.28 + pulse * 0.18),
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }
      }
      if (this.hoveredTile && !sim.sectorComplete) {
        const { col, row } = this.hoveredTile;
        const tx = gv.x + col * gv.tileSize;
        const ty = gv.y + row * gv.tileSize;
        const cx = tx + gv.tileSize * 0.5;
        const cy = ty + gv.tileSize * 0.5;
        if (sim.selectedTool === "scanner") {
          ctx.save();
          ctx.strokeStyle = "#70f5c8";
          ctx.lineWidth = 2;
          ctx.strokeRect(tx + 2, ty + 2, gv.tileSize - 4, gv.tileSize - 4);
          const tick = gv.tileSize * 0.18;
          ctx.beginPath();
          ctx.moveTo(cx - tick, cy);
          ctx.lineTo(cx + tick, cy);
          ctx.moveTo(cx, cy - tick);
          ctx.lineTo(cx, cy + tick);
          ctx.stroke();
          ctx.restore();
        } else {
          const check = sim.canPlace(sim.selectedTool, col, row);
          const spec = SOURCE_SPECS[sim.selectedTool];
          ctx.save();
          ctx.strokeStyle = check.ok ? spec.accentColor : "rgba(255, 110, 125, 0.8)";
          ctx.fillStyle = check.ok ? "rgba(86, 224, 255, 0.12)" : "rgba(255, 90, 110, 0.12)";
          ctx.lineWidth = 2;
          ctx.fillRect(tx + 2, ty + 2, gv.tileSize - 4, gv.tileSize - 4);
          ctx.strokeRect(tx + 2, ty + 2, gv.tileSize - 4, gv.tileSize - 4);
          ctx.setLineDash([6, 5]);
          ctx.globalAlpha = check.ok ? 0.55 : 0.25;
          ctx.beginPath();
          ctx.arc(cx, cy, spec.targetRadius * gv.tileSize, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }
      if (sim.lastScan) {
        const tx = gv.x + sim.lastScan.col * gv.tileSize;
        const ty = gv.y + sim.lastScan.row * gv.tileSize;
        ctx.save();
        ctx.strokeStyle = "rgba(112, 245, 200, 0.85)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(tx + 3, ty + 3, gv.tileSize - 6, gv.tileSize - 6);
        ctx.setLineDash([]);
        ctx.restore();
      }
    }
    drawLightSource(ctx, src, time) {
      const gv = this.gridView;
      const cx = gv.x + (src.col + 0.5) * gv.tileSize;
      const cy = gv.y + (src.row + 0.5) * gv.tileSize;
      const s = gv.tileSize;
      ctx.save();
      ctx.translate(cx, cy);
      if (src.type === "pop3") {
        const pulse = 1 + Math.sin(time * 4 + src.id) * 0.1;
        const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.45 * pulse);
        glow.addColorStop(0, "rgba(255, 255, 255, 1)");
        glow.addColorStop(0.35, "rgba(118, 240, 255, 0.85)");
        glow.addColorStop(1, "rgba(40, 160, 255, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.45 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e8fbff";
        const spike = s * 0.34 * pulse;
        const thick = s * 0.055;
        ctx.beginPath();
        ctx.moveTo(0, -spike);
        ctx.quadraticCurveTo(thick, -thick, spike, 0);
        ctx.quadraticCurveTo(thick, thick, 0, spike);
        ctx.quadraticCurveTo(-thick, thick, -spike, 0);
        ctx.quadraticCurveTo(-thick, -thick, 0, -spike);
        ctx.fill();
        ctx.fillStyle = "#fff5cc";
        ctx.beginPath();
        ctx.arc(s * 0.16, -s * 0.13, s * 0.045, 0, Math.PI * 2);
        ctx.arc(-s * 0.17, s * 0.14, s * 0.038, 0, Math.PI * 2);
        ctx.fill();
      } else if (src.type === "dwarf") {
        const rot = time * 0.55 + src.id;
        const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.5);
        glow.addColorStop(0, "rgba(235, 248, 255, 0.98)");
        glow.addColorStop(0.35, "rgba(72, 162, 255, 0.72)");
        glow.addColorStop(1, "rgba(35, 95, 255, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(rot);
        ctx.strokeStyle = "rgba(130, 215, 255, 0.85)";
        ctx.lineWidth = Math.max(1.8, s * 0.045);
        for (let arm = 0; arm < 2; arm++) {
          ctx.save();
          ctx.rotate(arm * Math.PI);
          ctx.beginPath();
          for (let t = 0; t <= 12; t++) {
            const frac = t / 12;
            const angle = frac * 2.5;
            const rad = frac * s * 0.34;
            const px = Math.cos(angle) * rad;
            const py = Math.sin(angle) * rad * 0.78;
            if (t === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.09, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.rotate(src.jetAngle);
        const jetLen = s * 0.85;
        const jetGrad = ctx.createLinearGradient(0, -jetLen, 0, jetLen);
        jetGrad.addColorStop(0, "rgba(130, 235, 255, 0)");
        jetGrad.addColorStop(0.42, "rgba(182, 148, 255, 0.85)");
        jetGrad.addColorStop(0.5, "rgba(255, 255, 255, 1)");
        jetGrad.addColorStop(0.58, "rgba(182, 148, 255, 0.85)");
        jetGrad.addColorStop(1, "rgba(130, 235, 255, 0)");
        ctx.strokeStyle = jetGrad;
        ctx.lineWidth = Math.max(2.5, s * 0.07);
        ctx.beginPath();
        ctx.moveTo(0, -jetLen);
        ctx.lineTo(0, jetLen);
        ctx.stroke();
        ctx.strokeStyle = "rgba(128, 232, 255, 0.92)";
        ctx.lineWidth = Math.max(2, s * 0.055);
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.28, s * 0.11, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#120826";
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.085, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    drawFloatingFX(ctx, sim) {
      const gv = this.gridView;
      ctx.save();
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      for (const fx of sim.floatingFx) {
        const progress = fx.age / fx.duration;
        const alpha = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8);
        const px = gv.x + fx.x * gv.tileSize;
        const py = gv.y + fx.y * gv.tileSize - progress * 28;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "rgba(4, 9, 24, 0.82)";
        ctx.fillText(fx.text, px + 1, py + 1);
        ctx.fillStyle = fx.color;
        ctx.fillText(fx.text, px, py);
      }
      ctx.restore();
    }
  };

  // src/simulation.ts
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
  var ReionizationSimulation = class {
    sector = SECTORS[0];
    tiles = [];
    sources = [];
    floatingFx = [];
    energy = 75;
    score = 0;
    transparency = 0;
    // 0..100
    epochMyr = 150;
    // 150M -> 1000M yrs
    redshift = 25;
    // z ≈ 25 -> 5.5
    selectedTool = "pop3";
    unlockedSources = /* @__PURE__ */ new Set(["pop3"]);
    sectorComplete = false;
    time = 0;
    // Tutorial state
    tutorialActive = false;
    tutorialStep = 0;
    tutorialTargets = [
      { col: 3, row: 3 },
      { col: 5, row: 3 }
    ];
    // Telemetry & tracking
    lastScan = null;
    scannedTerrainBonus = /* @__PURE__ */ new Set();
    mergeCount = 0;
    nextSourceId = 1;
    seenConcepts = /* @__PURE__ */ new Set();
    unlockedObservations = /* @__PURE__ */ new Set();
    callbacks;
    // Ambient title-screen simulation sources
    ambientSources = [];
    ambientTimer = 0;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.initAmbientDemo();
      this.loadSector(0, false);
    }
    hydrateProgress(seenConcepts, unlockedObservations) {
      this.seenConcepts = new Set(seenConcepts);
      this.unlockedObservations = new Set(unlockedObservations);
    }
    getSeenConcepts() {
      return Array.from(this.seenConcepts);
    }
    getUnlockedObservations() {
      return Array.from(this.unlockedObservations);
    }
    initAmbientDemo() {
      this.ambientSources = [
        {
          id: 1,
          type: "pop3",
          col: 1.2,
          row: 1.4,
          age: 3,
          currentRadius: 2.3,
          targetRadius: 2.6,
          energyRate: 0,
          uvPower: 0.4,
          jetAngle: 0.6,
          mergedWith: [2]
        },
        {
          id: 2,
          type: "dwarf",
          col: 8.4,
          row: 5.2,
          age: 6,
          currentRadius: 3,
          targetRadius: 3.4,
          energyRate: 0,
          uvPower: 0.5,
          jetAngle: 1.4,
          mergedWith: [1, 3]
        },
        {
          id: 3,
          type: "quasar",
          col: 8.6,
          row: 1.5,
          age: 4,
          currentRadius: 2.8,
          targetRadius: 3.6,
          energyRate: 0,
          uvPower: 0.7,
          jetAngle: 0.85,
          mergedWith: [2]
        }
      ];
    }
    updateAmbient(dt) {
      this.time += dt;
      this.ambientTimer += dt;
      for (let i = 0; i < this.ambientSources.length; i++) {
        const s = this.ambientSources[i];
        s.age += dt;
        s.jetAngle += dt * 0.25;
        const pulse = Math.sin(this.ambientTimer * 0.7 + i * 2.1) * 0.35;
        s.currentRadius = Math.max(1.4, s.targetRadius * 0.82 + pulse);
      }
    }
    loadSector(sectorIndex, startTutorial) {
      const safeIdx = Math.max(0, Math.min(SECTORS.length - 1, sectorIndex));
      this.sector = SECTORS[safeIdx];
      this.tiles = [];
      this.sources = [];
      this.floatingFx = [];
      this.energy = this.sector.startingEnergy;
      this.transparency = 0;
      this.epochMyr = 150;
      this.redshift = 25;
      this.sectorComplete = false;
      this.lastScan = null;
      this.scannedTerrainBonus.clear();
      this.mergeCount = 0;
      this.nextSourceId = 1;
      this.selectedTool = "pop3";
      this.unlockedSources = this.sector.unlockAllAtStart ? /* @__PURE__ */ new Set(["pop3", "dwarf", "quasar"]) : /* @__PURE__ */ new Set(["pop3"]);
      this.tutorialActive = startTutorial && safeIdx === 0;
      this.tutorialStep = 0;
      this.tutorialTargets = [
        { col: Math.floor(this.sector.cols * 0.32), row: Math.floor(this.sector.rows * 0.5) },
        { col: Math.floor(this.sector.cols * 0.52), row: Math.floor(this.sector.rows * 0.5) }
      ];
      const rng = mulberry32(this.sector.seed);
      const total = this.sector.cols * this.sector.rows;
      for (let row = 0; row < this.sector.rows; row++) {
        for (let col = 0; col < this.sector.cols; col++) {
          const baseFog = 0.8 + rng() * 0.22;
          this.tiles.push({
            col,
            row,
            terrain: "normal",
            initialNeutralH: baseFog,
            neutralH: baseFog,
            uvFlux: 0,
            overlapCount: 0,
            scanned: false,
            sourceId: null
          });
        }
      }
      const isReserved = (c, r) => this.tutorialTargets.some((t) => t.col === c && t.row === r);
      let placedDense = 0;
      let guard = 0;
      while (placedDense < this.sector.denseCount && guard < 200) {
        guard++;
        const idx = Math.floor(rng() * total);
        const tile = this.tiles[idx];
        if (tile.terrain !== "normal" || isReserved(tile.col, tile.row)) continue;
        tile.terrain = "dense";
        tile.initialNeutralH = 1.35 + rng() * 0.25;
        tile.neutralH = tile.initialNeutralH;
        placedDense++;
      }
      let placedFil = 0;
      guard = 0;
      while (placedFil < this.sector.filamentCount && guard < 200) {
        guard++;
        const idx = Math.floor(rng() * total);
        const tile = this.tiles[idx];
        if (tile.terrain !== "normal" || isReserved(tile.col, tile.row)) continue;
        tile.terrain = "filament";
        tile.initialNeutralH = 0.85 + rng() * 0.15;
        tile.neutralH = tile.initialNeutralH;
        placedFil++;
      }
    }
    getTile(col, row) {
      if (col < 0 || row < 0 || col >= this.sector.cols || row >= this.sector.rows) {
        return null;
      }
      return this.tiles[row * this.sector.cols + col] ?? null;
    }
    canPlace(type, col, row) {
      if (this.sectorComplete) return { ok: false, reason: "Sector already transparent" };
      if (!this.unlockedSources.has(type)) {
        return { ok: false, reason: SOURCE_SPECS[type].unlockHint };
      }
      const tile = this.getTile(col, row);
      if (!tile) return { ok: false, reason: "Out of bounds" };
      if (tile.sourceId !== null) return { ok: false, reason: "Tile already occupied" };
      const spec = SOURCE_SPECS[type];
      if (this.energy < spec.cost) {
        return { ok: false, reason: `Need ${spec.cost} Cosmic Energy` };
      }
      return { ok: true };
    }
    placeSource(type, col, row) {
      const check = this.canPlace(type, col, row);
      if (!check.ok) return false;
      const tile = this.getTile(col, row);
      const spec = SOURCE_SPECS[type];
      this.energy -= spec.cost;
      const filamentMult = tile.terrain === "filament" ? 1.35 : 1;
      const source = {
        id: this.nextSourceId++,
        type,
        col,
        row,
        age: 0,
        currentRadius: 0.45,
        targetRadius: spec.targetRadius,
        energyRate: spec.energyRate * filamentMult,
        uvPower: spec.uvPower,
        jetAngle: (col * 1.1 + row * 0.7) % Math.PI,
        mergedWith: []
      };
      tile.sourceId = source.id;
      this.sources.push(source);
      this.score += spec.cost * 2;
      if (tile.terrain === "filament") {
        this.spawnFX(col + 0.5, row + 0.3, "+35% Filament Yield!", "#7af5ff");
      } else {
        this.spawnFX(col + 0.5, row + 0.35, `${spec.shortName} Ignited`, spec.accentColor);
      }
      if (type === "pop3") this.triggerObservation("obs_first_star");
      if (type === "dwarf") this.triggerObservation("obs_dwarf_galaxy");
      if (type === "quasar") this.triggerObservation("obs_quasar");
      if (this.sources.length === 1) {
        this.triggerConcept("neutral_hydrogen");
      }
      if (this.tutorialActive) {
        if (this.tutorialStep === 0) {
          this.tutorialStep = 1;
          this.callbacks.onTutorialAdvance?.(1);
        } else if (this.tutorialStep === 1 && this.sources.length >= 2) {
          this.tutorialStep = 2;
          this.callbacks.onTutorialAdvance?.(2);
        }
      }
      if (!this.unlockedSources.has("dwarf") && this.sources.length >= 2) {
        this.unlockSource("dwarf");
      }
      return true;
    }
    scanTile(col, row) {
      const tile = this.getTile(col, row);
      if (!tile) return null;
      const neutralRatio = Math.max(0, Math.min(1, tile.neutralH / tile.initialNeutralH));
      const neutralPercent = Math.round(neutralRatio * 100);
      const ionizedPercent = 100 - neutralPercent;
      const fluxVal = (tile.uvFlux * 4.2).toFixed(1);
      const source = tile.sourceId !== null ? this.sources.find((s) => s.id === tile.sourceId)?.type ?? null : null;
      const reading = {
        col,
        row,
        terrain: tile.terrain,
        neutralPercent,
        ionizedPercent,
        uvFluxDisplay: tile.uvFlux > 0.02 ? `${fluxVal}e50 /s` : "0.0 (Dark)",
        redshift: Number(this.redshift.toFixed(1)),
        epochMyr: Math.round(this.epochMyr),
        lymanTransmission: Math.max(0.04, 1 - neutralRatio * 0.94),
        hasSource: source,
        inOverlap: tile.overlapCount >= 2
      };
      this.lastScan = reading;
      tile.scanned = true;
      const bonusKey = tile.overlapCount >= 2 ? "overlap" : tile.terrain;
      if (!this.scannedTerrainBonus.has(bonusKey)) {
        this.scannedTerrainBonus.add(bonusKey);
        this.energy += 12;
        this.score += 30;
        this.spawnFX(col + 0.5, row + 0.25, "+12 Energy (Scan Data)", "#70f5c8");
      }
      this.triggerObservation("obs_spectrometer");
      this.triggerConcept("spectrometer_redshift");
      if (this.tutorialActive && this.tutorialStep === 2) {
        this.tutorialStep = 3;
        this.callbacks.onTutorialAdvance?.(3);
      }
      return reading;
    }
    skipTutorial() {
      this.tutorialActive = false;
    }
    step(dt) {
      if (dt <= 0) return;
      const clampedDt = Math.min(dt, 0.1);
      this.time += clampedDt;
      for (let i = this.floatingFx.length - 1; i >= 0; i--) {
        this.floatingFx[i].age += clampedDt;
        if (this.floatingFx[i].age >= this.floatingFx[i].duration) {
          this.floatingFx.splice(i, 1);
        }
      }
      if (this.sectorComplete) return;
      let totalEnergyRate = this.sector.passiveEnergyRate;
      for (const s of this.sources) {
        s.age += clampedDt;
        s.jetAngle += clampedDt * 0.45;
        const spec = SOURCE_SPECS[s.type];
        if (s.currentRadius < s.targetRadius) {
          s.currentRadius = Math.min(s.targetRadius, s.currentRadius + spec.expandSpeed * clampedDt);
        }
        totalEnergyRate += s.energyRate;
      }
      this.energy = Math.min(999, this.energy + totalEnergyRate * clampedDt);
      for (let i = 0; i < this.sources.length; i++) {
        const a = this.sources[i];
        for (let j = i + 1; j < this.sources.length; j++) {
          const b = this.sources[j];
          const dist = Math.hypot(a.col - b.col, a.row - b.row);
          if (dist <= a.currentRadius + b.currentRadius - 0.15) {
            if (!a.mergedWith.includes(b.id)) {
              a.mergedWith.push(b.id);
              b.mergedWith.push(a.id);
              this.mergeCount++;
              this.energy += 8;
              this.score += 50;
              const midCol = (a.col + b.col) * 0.5 + 0.5;
              const midRow = (a.row + b.row) * 0.5 + 0.5;
              this.spawnFX(midCol, midRow, "Bubbles Merged! +45% UV", "#66f0ff");
              this.callbacks.onBubbleMerge?.(midCol, midRow);
              this.triggerObservation("obs_percolation");
              this.triggerConcept("bubble_merge");
            }
          }
        }
      }
      let sumInitial = 0;
      let sumRemaining = 0;
      for (const tile of this.tiles) {
        let flux = 0;
        let coverCount = 0;
        for (const s of this.sources) {
          const dx = tile.col - s.col;
          const dy = tile.row - s.row;
          const dist = Math.hypot(dx, dy);
          if (dist <= s.currentRadius) {
            coverCount++;
            const falloff = Math.max(0.22, 1 - dist / (s.currentRadius * 1.15));
            const burst = s.type === "pop3" && s.age < 5 ? 1.35 : 1;
            const denseFactor = tile.terrain === "dense" ? s.type === "quasar" ? 1.15 : 0.45 : 1;
            flux += s.uvPower * falloff * burst * denseFactor;
          }
        }
        if (coverCount >= 2) {
          flux *= 1.45;
        }
        tile.uvFlux = flux;
        tile.overlapCount = coverCount;
        if (flux > 0 && tile.neutralH > 0) {
          tile.neutralH = Math.max(0, tile.neutralH - flux * clampedDt);
        }
        sumInitial += tile.initialNeutralH;
        sumRemaining += tile.neutralH;
      }
      const rawTransparency = sumInitial > 0 ? (1 - sumRemaining / sumInitial) * 100 : 0;
      this.transparency = rawTransparency >= 99.4 ? 100 : Math.max(0, Math.min(100, rawTransparency));
      const frac = this.transparency / 100;
      this.epochMyr = 150 + frac * 850;
      this.redshift = 25 - frac * 19.5;
      if (this.lastScan) {
        const t = this.getTile(this.lastScan.col, this.lastScan.row);
        if (t) {
          const neutralRatio = Math.max(0, Math.min(1, t.neutralH / t.initialNeutralH));
          this.lastScan.neutralPercent = Math.round(neutralRatio * 100);
          this.lastScan.ionizedPercent = 100 - this.lastScan.neutralPercent;
          this.lastScan.uvFluxDisplay = t.uvFlux > 0.02 ? `${(t.uvFlux * 4.2).toFixed(1)}e50 /s` : "0.0 (Dark)";
          this.lastScan.redshift = Number(this.redshift.toFixed(1));
          this.lastScan.epochMyr = Math.round(this.epochMyr);
          this.lastScan.lymanTransmission = Math.max(0.04, 1 - neutralRatio * 0.94);
          this.lastScan.inOverlap = t.overlapCount >= 2;
        }
      }
      if (!this.unlockedSources.has("dwarf") && this.transparency >= 16) {
        this.unlockSource("dwarf");
      }
      if (!this.unlockedSources.has("quasar") && this.transparency >= 45) {
        this.unlockSource("quasar");
      }
      if (this.transparency >= 100 && !this.sectorComplete) {
        this.sectorComplete = true;
        this.tutorialActive = false;
        this.score += 500 + Math.round(this.energy * 2);
        this.triggerObservation("obs_transparent");
        this.callbacks.onSectorComplete?.();
      }
    }
    unlockSource(type) {
      this.unlockedSources.add(type);
      this.callbacks.onSourceUnlock?.(type);
      if (type === "dwarf") {
        this.triggerConcept("dwarf_galaxy");
      } else if (type === "quasar") {
        this.triggerConcept("quasar_beacon");
      }
    }
    triggerConcept(conceptId) {
      if (this.seenConcepts.has(conceptId)) return;
      this.seenConcepts.add(conceptId);
      this.callbacks.onConceptTrigger?.(conceptId);
    }
    triggerObservation(obsId) {
      if (this.unlockedObservations.has(obsId)) return;
      this.unlockedObservations.add(obsId);
      this.callbacks.onObservationUnlock?.(obsId);
    }
    spawnFX(col, row, text, color) {
      this.floatingFx.push({
        x: col,
        y: row,
        text,
        color,
        age: 0,
        duration: 1.7
      });
    }
  };

  // src/ui.ts
  var GameUI = class {
    handlers;
    isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    activeModal = "none";
    conceptQueue = [];
    // Cached DOM references
    titleOverlay;
    hudRoot;
    sectorNameEl;
    transparencyValEl;
    transparencyBarEl;
    epochValEl;
    energyValEl;
    muteBtn;
    logBadgeEl;
    tutorialBanner;
    tutorialTitleEl;
    tutorialBodyEl;
    scanCard;
    toolButtons;
    // Modals
    modalBackdrop;
    conceptModal;
    glossaryModal;
    logModal;
    victoryModal;
    toastEl;
    toastTimer = 0;
    constructor(handlers) {
      this.handlers = handlers;
      this.titleOverlay = this.byId("title-overlay");
      this.hudRoot = this.byId("hud-root");
      this.sectorNameEl = this.byId("hud-sector-name");
      this.transparencyValEl = this.byId("hud-transparency-val");
      this.transparencyBarEl = this.byId("hud-transparency-bar");
      this.epochValEl = this.byId("hud-epoch-val");
      this.energyValEl = this.byId("hud-energy-val");
      this.muteBtn = this.byId("btn-mute");
      this.logBadgeEl = this.byId("log-badge");
      this.tutorialBanner = this.byId("tutorial-banner");
      this.tutorialTitleEl = this.byId("tutorial-title");
      this.tutorialBodyEl = this.byId("tutorial-body");
      this.scanCard = this.byId("scanner-card");
      this.toolButtons = {
        pop3: this.byId("tool-pop3"),
        dwarf: this.byId("tool-dwarf"),
        quasar: this.byId("tool-quasar"),
        scanner: this.byId("tool-scanner")
      };
      this.modalBackdrop = this.byId("modal-backdrop");
      this.conceptModal = this.byId("modal-concept");
      this.glossaryModal = this.byId("modal-glossary");
      this.logModal = this.byId("modal-log");
      this.victoryModal = this.byId("modal-victory");
      this.toastEl = this.byId("status-toast");
      this.populateGlossary();
      this.bindEvents();
    }
    byId(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing UI element #${id}`);
      return el;
    }
    bindEvents() {
      this.byId("btn-start-game").addEventListener("click", () => {
        this.handlers.onUiClick();
        this.handlers.onStartGame(0);
      });
      document.querySelectorAll("[data-start-sector]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.startSector ?? "0");
          this.handlers.onUiClick();
          this.handlers.onStartGame(Number.isFinite(idx) ? idx : 0);
        });
      });
      Object.keys(this.toolButtons).forEach((toolId) => {
        this.toolButtons[toolId].addEventListener("click", () => {
          this.handlers.onUiClick();
          this.handlers.onSelectTool(toolId);
        });
      });
      this.byId("btn-glossary").addEventListener("click", () => {
        this.handlers.onUiClick();
        this.openGlossary();
      });
      this.byId("btn-log").addEventListener("click", () => {
        this.handlers.onUiClick();
        this.openObservationLog();
      });
      this.muteBtn.addEventListener("click", () => {
        this.handlers.onToggleMute();
      });
      this.byId("btn-skip-tutorial").addEventListener("click", () => {
        this.handlers.onUiClick();
        this.handlers.onSkipTutorial();
      });
      this.byId("btn-close-scan").addEventListener("click", () => {
        this.handlers.onUiClick();
        this.scanCard.classList.add("hidden");
      });
      this.byId("btn-concept-ok").addEventListener("click", () => {
        this.handlers.onUiClick();
        this.closeCurrentModal();
      });
      this.byId("btn-glossary-close").addEventListener("click", () => {
        this.handlers.onUiClick();
        this.closeCurrentModal();
      });
      this.byId("btn-log-close").addEventListener("click", () => {
        this.handlers.onUiClick();
        this.closeCurrentModal();
      });
      this.byId("btn-victory-next").addEventListener("click", () => {
        this.handlers.onUiClick();
        const nextIdx = Number(this.byId("btn-victory-next").dataset.nextSector ?? "0");
        this.closeCurrentModal();
        this.handlers.onSelectSector(nextIdx);
      });
      this.byId("btn-victory-replay").addEventListener("click", () => {
        this.handlers.onUiClick();
        this.closeCurrentModal();
        this.handlers.onReplaySector();
      });
      this.modalBackdrop.addEventListener("click", (e) => {
        if (e.target === this.modalBackdrop && (this.activeModal === "glossary" || this.activeModal === "log")) {
          this.handlers.onUiClick();
          this.closeCurrentModal();
        }
      });
    }
    setTouchMode(touch) {
      this.isTouch = touch;
    }
    setScreen(screen) {
      if (screen === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.hudRoot.classList.add("hidden");
        this.closeAllModals();
      } else {
        this.titleOverlay.classList.add("hidden");
        this.hudRoot.classList.remove("hidden");
      }
    }
    setMuted(muted) {
      this.muteBtn.textContent = muted ? "Muted" : "Audio";
      this.muteBtn.setAttribute("aria-pressed", String(muted));
    }
    isModalOpen() {
      return this.activeModal !== "none";
    }
    updateHUD(sim, dt) {
      this.sectorNameEl.textContent = sim.sector.name;
      const pct = Math.round(sim.transparency);
      this.transparencyValEl.textContent = `${pct}%`;
      this.transparencyBarEl.style.width = `${Math.min(100, sim.transparency).toFixed(1)}%`;
      const epochStr = sim.epochMyr >= 995 ? "1.0B yrs" : `${Math.round(sim.epochMyr)}M yrs`;
      this.epochValEl.textContent = `${epochStr} \xB7 z=${sim.redshift.toFixed(1)}`;
      this.energyValEl.textContent = `${Math.floor(sim.energy)}`;
      const unlockedCount = sim.getUnlockedObservations().length;
      this.logBadgeEl.textContent = `${unlockedCount}/${OBSERVATION_LOG_ENTRIES.length}`;
      ["pop3", "dwarf", "quasar"].forEach((id) => {
        const btn = this.toolButtons[id];
        const spec = SOURCE_SPECS[id];
        const unlocked = sim.unlockedSources.has(id);
        const affordable = sim.energy >= spec.cost;
        btn.classList.toggle("active", sim.selectedTool === id);
        btn.classList.toggle("locked", !unlocked);
        btn.classList.toggle("unaffordable", unlocked && !affordable);
        btn.disabled = !unlocked;
        const costEl = btn.querySelector(".tool-cost");
        if (costEl) {
          costEl.textContent = unlocked ? `${spec.cost} Energy` : "Locked";
        }
      });
      this.toolButtons.scanner.classList.toggle("active", sim.selectedTool === "scanner");
      this.toolButtons.scanner.classList.toggle(
        "pulse-highlight",
        sim.tutorialActive && sim.tutorialStep === 2 && sim.selectedTool !== "scanner"
      );
      if (sim.tutorialActive && sim.tutorialStep < TUTORIAL_STEPS.length) {
        const step = TUTORIAL_STEPS[sim.tutorialStep];
        this.tutorialBanner.classList.remove("hidden");
        this.tutorialTitleEl.textContent = step.title;
        this.tutorialBodyEl.textContent = this.isTouch ? step.touchBody : step.body;
      } else {
        this.tutorialBanner.classList.add("hidden");
      }
      if (sim.lastScan) {
        this.renderScanCard(sim.lastScan);
      }
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.toastEl.classList.add("hidden");
        }
      }
    }
    showToast(msg, duration = 2.6) {
      this.toastEl.textContent = msg;
      this.toastEl.classList.remove("hidden");
      this.toastTimer = duration;
    }
    renderScanCard(scan) {
      this.scanCard.classList.remove("hidden");
      this.byId("scan-coords").textContent = `Tile (${scan.col + 1}, ${scan.row + 1})`;
      const terrainLabel = scan.terrain === "dense" ? "Dense Hydrogen Cloud" : scan.terrain === "filament" ? "Primordial Gas Filament (+35% Yield)" : "Intergalactic Medium";
      this.byId("scan-terrain").textContent = terrainLabel;
      this.byId("scan-hi").textContent = `${scan.neutralPercent}% Opaque`;
      this.byId("scan-hii").textContent = `${scan.ionizedPercent}% Clear`;
      this.byId("scan-flux").textContent = scan.inOverlap ? `${scan.uvFluxDisplay} (+45%)` : scan.uvFluxDisplay;
      this.byId("scan-redshift").textContent = `z = ${scan.redshift} (${scan.epochMyr}M yrs)`;
      const spectrumFill = this.byId("scan-spectrum-fill");
      spectrumFill.style.width = `${Math.round(scan.lymanTransmission * 100)}%`;
    }
    hideScanCard() {
      this.scanCard.classList.add("hidden");
    }
    queueConceptModal(conceptId) {
      if (!CONCEPTS[conceptId]) return;
      if (this.activeModal === "none") {
        this.showConceptModal(conceptId);
      } else {
        if (!this.conceptQueue.includes(conceptId)) {
          this.conceptQueue.push(conceptId);
        }
      }
    }
    showConceptModal(conceptId) {
      const c = CONCEPTS[conceptId];
      if (!c) return;
      this.byId("concept-badge").textContent = c.badge;
      this.byId("concept-title").textContent = c.title;
      this.byId("concept-plain").textContent = c.plainLanguage;
      this.byId("concept-fact").textContent = c.realSpaceFact;
      this.openModal("concept");
    }
    openGlossary() {
      this.openModal("glossary");
    }
    openObservationLog(unlockedIds) {
      if (unlockedIds) {
        this.populateObservationLog(unlockedIds);
      }
      this.openModal("log");
    }
    populateObservationLog(unlockedIds) {
      const set = new Set(unlockedIds);
      const list = this.byId("log-list");
      list.innerHTML = "";
      for (const entry of OBSERVATION_LOG_ENTRIES) {
        const unlocked = set.has(entry.id);
        const card = document.createElement("div");
        card.className = `log-card ${unlocked ? "unlocked" : "locked"}`;
        card.innerHTML = unlocked ? `
          <div class="log-card-top">
            <span class="log-title">${entry.title}</span>
            <span class="log-epoch">${entry.epochLabel}</span>
          </div>
          <div class="log-instrument">Instrument: ${entry.instrument}</div>
          <p class="log-summary">${entry.summary}</p>
        ` : `
          <div class="log-card-top">
            <span class="log-title">Undiscovered Observation</span>
            <span class="log-epoch">Locked</span>
          </div>
          <p class="log-summary">How to unlock: ${entry.unlockHint}</p>
        `;
        list.appendChild(card);
      }
    }
    showVictoryModal(sim) {
      this.byId("victory-sector-title").textContent = `${sim.sector.name} Cleared!`;
      this.byId("victory-fact").textContent = sim.sector.completionFact;
      this.byId("victory-sources").textContent = `${sim.sources.length}`;
      this.byId("victory-merges").textContent = `${sim.mergeCount}`;
      this.byId("victory-score").textContent = `${sim.score}`;
      const nextBtn = this.byId("btn-victory-next");
      const hasNext = sim.sector.index + 1 < SECTORS.length;
      if (hasNext) {
        const nextSector = SECTORS[sim.sector.index + 1];
        nextBtn.textContent = `Next: ${nextSector.name}`;
        nextBtn.dataset.nextSector = String(nextSector.index);
      } else {
        nextBtn.textContent = "Play Sector I Again";
        nextBtn.dataset.nextSector = "0";
      }
      this.openModal("victory");
    }
    openModal(type) {
      this.activeModal = type;
      this.modalBackdrop.classList.remove("hidden");
      this.conceptModal.classList.toggle("hidden", type !== "concept");
      this.glossaryModal.classList.toggle("hidden", type !== "glossary");
      this.logModal.classList.toggle("hidden", type !== "log");
      this.victoryModal.classList.toggle("hidden", type !== "victory");
      this.handlers.onModalStateChange(true);
    }
    closeCurrentModal() {
      if (this.activeModal === "concept" && this.conceptQueue.length > 0) {
        const nextId = this.conceptQueue.shift();
        this.showConceptModal(nextId);
        return;
      }
      this.closeAllModals();
    }
    closeAllModals() {
      this.activeModal = "none";
      this.modalBackdrop.classList.add("hidden");
      this.conceptModal.classList.add("hidden");
      this.glossaryModal.classList.add("hidden");
      this.logModal.classList.add("hidden");
      this.victoryModal.classList.add("hidden");
      this.handlers.onModalStateChange(false);
    }
    populateGlossary() {
      const list = this.byId("glossary-list");
      list.innerHTML = "";
      for (const item of GLOSSARY_ENTRIES) {
        const card = document.createElement("div");
        card.className = "glossary-card";
        card.innerHTML = `
        <div class="glossary-head">
          <span class="glossary-term">${item.term}</span>
          <span class="glossary-tag">${item.shortTag}</span>
        </div>
        <p class="glossary-def">${item.definition}</p>
      `;
        list.appendChild(card);
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedSectors: [],
    unlockedObservations: [],
    seenConcepts: [],
    tutorialCompleted: false,
    highScore: 0
  };
  var SAVE_KEY = "reionization_save_v1";
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
      } catch {
      }
    }
    const canvas = document.getElementById("cosmos-canvas");
    if (!canvas) throw new Error("Missing #cosmos-canvas");
    let screen = "title";
    let paused = false;
    let audioUnlocked = false;
    let saveData = structuredClone(DEFAULT_SAVE);
    const audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: "first_light_muted",
      defaultSfxMinGapMs: 55
    });
    const audioLoadPromise = audio.load({
      bgm: "assets/audio/cosmic_ambient.mp3",
      ignite_star: "assets/audio/sfx_ignite_star.wav",
      ignite_galaxy: "assets/audio/sfx_ignite_galaxy.wav",
      ignite_quasar: "assets/audio/sfx_ignite_quasar.wav",
      merge: "assets/audio/sfx_bubble_merge.wav",
      scan: "assets/audio/sfx_scan.wav",
      milestone: "assets/audio/sfx_milestone.wav",
      click: "assets/audio/sfx_ui_click.wav",
      error: "assets/audio/sfx_error.wav"
    });
    const ensureAudioUnlocked = () => {
      if (audioUnlocked) return;
      audioUnlocked = true;
      audio.unlock();
      void audioLoadPromise.then(() => {
        audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 900 });
      });
    };
    const renderer = new CosmosRenderer(canvas);
    let ui;
    const persistProgress = () => {
      saveData = {
        schemaVersion: 1,
        completedSectors: Array.from(new Set(saveData.completedSectors)),
        unlockedObservations: sim.getUnlockedObservations(),
        seenConcepts: sim.getSeenConcepts(),
        tutorialCompleted: saveData.tutorialCompleted || !sim.tutorialActive,
        highScore: Math.max(saveData.highScore, sim.score)
      };
      void saveState(SAVE_KEY, saveData);
    };
    const sim = new ReionizationSimulation({
      onConceptTrigger: (conceptId) => {
        ui.queueConceptModal(conceptId);
        persistProgress();
      },
      onObservationUnlock: () => {
        ui.populateObservationLog(sim.getUnlockedObservations());
        ui.showToast("New Telescope Observation Logged!", 2.8);
        audio.playSfx("milestone", { volume: 0.55 });
        persistProgress();
      },
      onBubbleMerge: () => {
        audio.playSfx("merge", { volume: 0.65, jitter: 0.06 });
      },
      onSourceUnlock: (type) => {
        const spec = SOURCE_SPECS[type];
        ui.showToast(`Unlocked: ${spec.name}!`, 3.2);
        audio.playSfx("milestone", { volume: 0.7 });
      },
      onSectorComplete: () => {
        if (!saveData.completedSectors.includes(sim.sector.index)) {
          saveData.completedSectors.push(sim.sector.index);
        }
        saveData.tutorialCompleted = true;
        persistProgress();
        audio.playSfx("milestone", { volume: 0.85 });
        ui.showVictoryModal(sim);
      },
      onTutorialAdvance: (step) => {
        if (step === 3) {
          saveData.tutorialCompleted = true;
          persistProgress();
        }
      }
    });
    const startSector = (sectorIndex) => {
      ensureAudioUnlocked();
      screen = "playing";
      const runTutorial = sectorIndex === 0 && !saveData.tutorialCompleted;
      sim.loadSector(sectorIndex, runTutorial);
      ui.hideScanCard();
      ui.setScreen("playing");
      ui.populateObservationLog(sim.getUnlockedObservations());
      ui.updateHUD(sim, 0);
    };
    ui = new GameUI({
      onStartGame: (sectorIndex) => startSector(sectorIndex),
      onSelectTool: (tool) => {
        ensureAudioUnlocked();
        sim.selectedTool = tool;
        if (tool !== "scanner") {
          ui.hideScanCard();
        }
      },
      onSkipTutorial: () => {
        sim.skipTutorial();
        saveData.tutorialCompleted = true;
        persistProgress();
      },
      onToggleMute: () => {
        ensureAudioUnlocked();
        const nextMuted = audio.toggleMute();
        ui.setMuted(nextMuted);
      },
      onSelectSector: (sectorIndex) => startSector(sectorIndex),
      onReplaySector: () => startSector(sim.sector.index),
      onModalStateChange: (open) => {
        paused = open;
        if (open) {
          ui.populateObservationLog(sim.getUnlockedObservations());
        }
      },
      onUiClick: () => {
        ensureAudioUnlocked();
        audio.playSfx("click", { volume: 0.55 });
      }
    });
    ui.setMuted(audio.isMuted());
    ui.setScreen("title");
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === "object") {
        saveData = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          completedSectors: Array.isArray(raw.completedSectors) ? raw.completedSectors : [],
          unlockedObservations: Array.isArray(raw.unlockedObservations) ? raw.unlockedObservations : [],
          seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
          tutorialCompleted: Boolean(raw.tutorialCompleted),
          highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0
        };
        sim.hydrateProgress(saveData.seenConcepts, saveData.unlockedObservations);
        ui.populateObservationLog(saveData.unlockedObservations);
      }
    } catch {
    }
    registerAutoSave(
      () => ({
        [SAVE_KEY]: {
          ...saveData,
          unlockedObservations: sim.getUnlockedObservations(),
          seenConcepts: sim.getSeenConcepts(),
          highScore: Math.max(saveData.highScore, sim.score)
        }
      }),
      { intervalMs: 12e3 }
    );
    const interactAtTile = (col, row) => {
      if (screen !== "playing" || paused) return false;
      ensureAudioUnlocked();
      if (sim.selectedTool === "scanner") {
        const reading = sim.scanTile(col, row);
        if (reading) {
          audio.playSfx("scan", { volume: 0.72 });
          ui.renderScanCard(reading);
          return true;
        }
        return false;
      }
      const check = sim.canPlace(sim.selectedTool, col, row);
      if (!check.ok) {
        audio.playSfx("error", { volume: 0.5 });
        if (check.reason) ui.showToast(check.reason, 1.8);
        return false;
      }
      const placed = sim.placeSource(sim.selectedTool, col, row);
      if (placed) {
        if (sim.selectedTool === "pop3") audio.playSfx("ignite_star", { volume: 0.72, jitter: 0.05 });
        else if (sim.selectedTool === "dwarf") audio.playSfx("ignite_galaxy", { volume: 0.75, jitter: 0.04 });
        else audio.playSfx("ignite_quasar", { volume: 0.78, jitter: 0.03 });
        navigator.vibrate?.(12);
      }
      return placed;
    };
    canvas.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") {
        ui.setTouchMode(true);
        return;
      }
      if (screen !== "playing" || paused) {
        renderer.hoveredTile = null;
        return;
      }
      renderer.hoveredTile = renderer.screenToTile(e.clientX, e.clientY, sim);
    });
    canvas.addEventListener("pointerleave", () => {
      renderer.hoveredTile = null;
    });
    canvas.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") ui.setTouchMode(true);
      ensureAudioUnlocked();
      if (screen !== "playing" || paused) return;
      const hit = renderer.screenToTile(e.clientX, e.clientY, sim);
      if (!hit) return;
      renderer.hoveredTile = hit;
      interactAtTile(hit.col, hit.row);
    });
    window.addEventListener("keydown", (e) => {
      if (screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        startSector(0);
        return;
      }
      if (screen !== "playing") return;
      if (e.key === "Escape" && ui.isModalOpen()) {
        ui.closeCurrentModal();
        return;
      }
      if (ui.isModalOpen()) return;
      if (e.key === "1") sim.selectedTool = "pop3";
      else if (e.key === "2" && sim.unlockedSources.has("dwarf")) sim.selectedTool = "dwarf";
      else if (e.key === "3" && sim.unlockedSources.has("quasar")) sim.selectedTool = "quasar";
      else if (e.key.toLowerCase() === "s") sim.selectedTool = "scanner";
      else if (e.key.toLowerCase() === "g") ui.openGlossary();
      else if (e.key.toLowerCase() === "l") ui.openObservationLog(sim.getUnlockedObservations());
      else if (e.key.toLowerCase() === "m") {
        ensureAudioUnlocked();
        ui.setMuted(audio.toggleMute());
      }
    });
    let gpCursor = { col: 0, row: 0 };
    let gpCooldown = 0;
    let gpPrevA = false;
    const pollGamepad = (dt) => {
      if (screen !== "playing" || paused) return;
      const pads = navigator.getGamepads?.();
      const gp = pads?.[0];
      if (!gp) return;
      gpCooldown = Math.max(0, gpCooldown - dt);
      const ax = gp.axes[0] ?? 0;
      const ay = gp.axes[1] ?? 0;
      if (gpCooldown <= 0 && (Math.abs(ax) > 0.45 || Math.abs(ay) > 0.45)) {
        gpCursor.col = Math.max(0, Math.min(sim.sector.cols - 1, gpCursor.col + Math.sign(ax)));
        gpCursor.row = Math.max(0, Math.min(sim.sector.rows - 1, gpCursor.row + Math.sign(ay)));
        renderer.hoveredTile = { ...gpCursor };
        gpCooldown = 0.18;
      }
      const pressedA = Boolean(gp.buttons[0]?.pressed);
      if (pressedA && !gpPrevA) {
        interactAtTile(gpCursor.col, gpCursor.row);
      }
      gpPrevA = pressedA;
    };
    window.addEventListener("resize", () => renderer.resize());
    const syncWindowState = () => {
      if (!window.game) return;
      window.game.state = {
        screen,
        score: sim.score,
        lives: 1,
        player: {
          sectorIndex: sim.sector.index,
          energy: Math.round(sim.energy * 10) / 10,
          selectedTool: sim.selectedTool,
          sourcesPlaced: sim.sources.length
        },
        transparency: Math.round(sim.transparency * 10) / 10,
        epochMyr: Math.round(sim.epochMyr),
        redshift: Number(sim.redshift.toFixed(1)),
        tutorialStep: sim.tutorialStep,
        tutorialActive: sim.tutorialActive,
        unlockedSources: Array.from(sim.unlockedSources),
        sectorComplete: sim.sectorComplete
      };
    };
    window.game = {
      state: {
        screen: "title",
        score: 0,
        lives: 1,
        player: { sectorIndex: 0, energy: 75, selectedTool: "pop3", sourcesPlaced: 0 },
        transparency: 0,
        epochMyr: 150,
        redshift: 25,
        tutorialStep: 0,
        tutorialActive: false,
        unlockedSources: ["pop3"],
        sectorComplete: false
      },
      sim: (seconds) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          if (screen === "title") sim.updateAmbient(dt);
          else sim.step(dt);
        }
        ui.updateHUD(sim, dt);
        renderer.render(sim, screen, dt);
        syncWindowState();
      },
      pause: () => {
        paused = true;
      },
      resume: () => {
        paused = false;
      },
      startGame: (sectorIndex = 0) => {
        startSector(sectorIndex);
        syncWindowState();
      },
      placeAt: (col, row) => {
        const ok = interactAtTile(col, row);
        syncWindowState();
        return ok;
      },
      selectTool: (tool) => {
        sim.selectedTool = tool;
        syncWindowState();
      }
    };
    let lastTs = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(1e-3, (now - lastTs) / 1e3));
      lastTs = now;
      if (screen === "title") {
        sim.updateAmbient(dt);
      } else if (!paused) {
        pollGamepad(dt);
        sim.step(dt);
      }
      if (screen === "playing") {
        ui.updateHUD(sim, dt);
      }
      renderer.render(sim, screen, dt);
      syncWindowState();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9jb250ZW50LnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIENvbmNlcHRFbnRyeSxcbiAgR2xvc3NhcnlFbnRyeSxcbiAgT2JzZXJ2YXRpb25FbnRyeSxcbiAgU2VjdG9yQ29uZmlnLFxuICBTb3VyY2VTcGVjLFxuICBTb3VyY2VUeXBlLFxuICBUdXRvcmlhbFN0ZXAsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU09VUkNFX1NQRUNTOiBSZWNvcmQ8U291cmNlVHlwZSwgU291cmNlU3BlYz4gPSB7XG4gIHBvcDM6IHtcbiAgICBpZDogJ3BvcDMnLFxuICAgIG5hbWU6ICdQb3AgSUlJIFN0YXIgTnVyc2VyeScsXG4gICAgc2hvcnROYW1lOiAnU3RhciBOdXJzZXJ5JyxcbiAgICBjb3N0OiAyNSxcbiAgICB0YXJnZXRSYWRpdXM6IDIuMTUsXG4gICAgZXhwYW5kU3BlZWQ6IDEuMDUsXG4gICAgdXZQb3dlcjogMC40MixcbiAgICBlbmVyZ3lSYXRlOiAyLjYsXG4gICAgYWNjZW50Q29sb3I6ICcjNTZlMGZmJyxcbiAgICB0YWdsaW5lOiAnRmFzdCBidXJzdCBvZiBmaXJzdC1nZW5lcmF0aW9uIGdpYW50IHN0YXJzLicsXG4gICAgdW5sb2NrSGludDogJ0F2YWlsYWJsZSBmcm9tIHRoZSBDb3NtaWMgRGFyayBBZ2VzJyxcbiAgfSxcbiAgZHdhcmY6IHtcbiAgICBpZDogJ2R3YXJmJyxcbiAgICBuYW1lOiAnRWFybHkgRHdhcmYgR2FsYXh5JyxcbiAgICBzaG9ydE5hbWU6ICdEd2FyZiBHYWxheHknLFxuICAgIGNvc3Q6IDU1LFxuICAgIHRhcmdldFJhZGl1czogMy4xNSxcbiAgICBleHBhbmRTcGVlZDogMC43MixcbiAgICB1dlBvd2VyOiAwLjQ4LFxuICAgIGVuZXJneVJhdGU6IDUuNSxcbiAgICBhY2NlbnRDb2xvcjogJyM0ODk1ZmYnLFxuICAgIHRhZ2xpbmU6ICdNaWxsaW9ucyBvZiB5b3VuZyBzdGFycyBlbWl0dGluZyBzdGVhZHkgVVYgbGlnaHQuJyxcbiAgICB1bmxvY2tIaW50OiAnVW5sb2NrcyBhdCAxNiUgVHJhbnNwYXJlbmN5IChvciAyIFN0YXIgTnVyc2VyaWVzKScsXG4gIH0sXG4gIHF1YXNhcjoge1xuICAgIGlkOiAncXVhc2FyJyxcbiAgICBuYW1lOiAnUXVhc2FyIEJlYWNvbicsXG4gICAgc2hvcnROYW1lOiAnUXVhc2FyIEJlYWNvbicsXG4gICAgY29zdDogMTA1LFxuICAgIHRhcmdldFJhZGl1czogNC4zLFxuICAgIGV4cGFuZFNwZWVkOiAwLjg1LFxuICAgIHV2UG93ZXI6IDAuNzgsXG4gICAgZW5lcmd5UmF0ZTogOS41LFxuICAgIGFjY2VudENvbG9yOiAnI2I1OGNmZicsXG4gICAgdGFnbGluZTogJ1N1cGVybWFzc2l2ZSBibGFjayBob2xlIGpldHMgcGllcmNpbmcgZGVuc2UgZm9nLicsXG4gICAgdW5sb2NrSGludDogJ1VubG9ja3MgYXQgNDUlIFRyYW5zcGFyZW5jeScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgU0VDVE9SUzogU2VjdG9yQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpbmRleDogMCxcbiAgICBpZDogJ2ZpcnN0X2Rhd24nLFxuICAgIG5hbWU6ICdTZWN0b3IgSTogRmlyc3QgRGF3bicsXG4gICAgc3VidGl0bGU6ICdJZ25pdGUgdGhlIGZpcnN0IHN0YXJzIGFuZCBtZXJnZSB5b3VyIG9wZW5pbmcgaW9uaXphdGlvbiBidWJibGVzLicsXG4gICAgY29sczogMTAsXG4gICAgcm93czogNyxcbiAgICBzdGFydGluZ0VuZXJneTogNzUsXG4gICAgcGFzc2l2ZUVuZXJneVJhdGU6IDIuNCxcbiAgICBzZWVkOiAxMDQ3MjksXG4gICAgZGVuc2VDb3VudDogNSxcbiAgICBmaWxhbWVudENvdW50OiA2LFxuICAgIHVubG9ja0FsbEF0U3RhcnQ6IGZhbHNlLFxuICAgIGNvbXBsZXRpb25GYWN0OlxuICAgICAgJ0Fyb3VuZCAxNTBcdTIwMTM0MDAgbWlsbGlvbiB5ZWFycyBhZnRlciB0aGUgQmlnIEJhbmcsIHRoZSBmaXJzdCBQb3B1bGF0aW9uIElJSSBzdGFycyBhbmQgdGlueSBkd2FyZiBnYWxheGllcyBjYXJ2ZWQgb3V0IGdsb3dpbmcgYnViYmxlcyBvZiB0cmFuc3BhcmVudCBzcGFjZSBhY3Jvc3MgdGhlIGRhcmsgY29zbW9zLicsXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMSxcbiAgICBpZDogJ2ZpbGFtZW50X3dlYicsXG4gICAgbmFtZTogJ1NlY3RvciBJSTogQ29zbWljIFdlYicsXG4gICAgc3VidGl0bGU6ICdCcmVhayB0aHJvdWdoIHRoaWNrIG5ldXRyYWwgaHlkcm9nZW4gY2xvdWRzIGFsb25nIHByaW1vcmRpYWwgZ2FzIGZpbGFtZW50cy4nLFxuICAgIGNvbHM6IDEyLFxuICAgIHJvd3M6IDgsXG4gICAgc3RhcnRpbmdFbmVyZ3k6IDg1LFxuICAgIHBhc3NpdmVFbmVyZ3lSYXRlOiAyLjIsXG4gICAgc2VlZDogMjI5NDAzLFxuICAgIGRlbnNlQ291bnQ6IDExLFxuICAgIGZpbGFtZW50Q291bnQ6IDksXG4gICAgdW5sb2NrQWxsQXRTdGFydDogdHJ1ZSxcbiAgICBjb21wbGV0aW9uRmFjdDpcbiAgICAgICdHcmF2aXR5IHB1bGxlZCBoeWRyb2dlbiBnYXMgaW50byBnaWFudCBjb3NtaWMgZmlsYW1lbnRzLiBHYWxheGllcyBjbHVzdGVyZWQgYWxvbmcgdGhlc2Ugd2VicywgY2F1c2luZyB0aGVpciBpb25pemF0aW9uIGJ1YmJsZXMgdG8gb3ZlcmxhcCBhbmQgbWVyZ2UgcmFwaWRseVx1MjAxNGEgcGhhc2UgY2FsbGVkIHBlcmNvbGF0aW9uLicsXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMixcbiAgICBpZDogJ2Nvc21pY19yZWlvbml6YXRpb24nLFxuICAgIG5hbWU6ICdTZWN0b3IgSUlJOiBEYXduIG9mIFN0YXJsaWdodCcsXG4gICAgc3VidGl0bGU6ICdDbGVhciB0aGUgZmluYWwgZGVuc2UgZm9nIHBvY2tldHMgd2l0aCBRdWFzYXIgQmVhY29ucyB0byBtYWtlIHRoZSB1bml2ZXJzZSB0cmFuc3BhcmVudC4nLFxuICAgIGNvbHM6IDE0LFxuICAgIHJvd3M6IDksXG4gICAgc3RhcnRpbmdFbmVyZ3k6IDk1LFxuICAgIHBhc3NpdmVFbmVyZ3lSYXRlOiAyLjAsXG4gICAgc2VlZDogMzkxODQ3LFxuICAgIGRlbnNlQ291bnQ6IDE3LFxuICAgIGZpbGFtZW50Q291bnQ6IDEyLFxuICAgIHVubG9ja0FsbEF0U3RhcnQ6IHRydWUsXG4gICAgY29tcGxldGlvbkZhY3Q6XG4gICAgICAnQnkgMSBiaWxsaW9uIHllYXJzIGFmdGVyIHRoZSBCaWcgQmFuZywgYWxtb3N0IGFsbCBuZXV0cmFsIGh5ZHJvZ2VuIGJldHdlZW4gZ2FsYXhpZXMgd2FzIGlvbml6ZWQuIFN0YXJsaWdodCBjb3VsZCBmaW5hbGx5IHRyYXZlbCBiaWxsaW9ucyBvZiBsaWdodC15ZWFycyB1bmhpbmRlcmVkIHRvIHJlYWNoIG91ciB0ZWxlc2NvcGVzIHRvZGF5IScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgaWQ6ICdwbGFjZV9maXJzdCcsXG4gICAgdGl0bGU6ICdTdGVwIDEgb2YgNDogSWduaXRlIEZpcnN0IExpZ2h0JyxcbiAgICBib2R5OiAnVGhlIHVuaXZlcnNlIGlzIHRyYXBwZWQgaW4gb3BhcXVlIE5ldXRyYWwgSHlkcm9nZW4gZm9nLiBDbGljayB0aGUgaGlnaGxpZ2h0ZWQgdGlsZSB0byBpZ25pdGUgeW91ciBmaXJzdCBQb3AgSUlJIFN0YXIgTnVyc2VyeS4nLFxuICAgIHRvdWNoQm9keTpcbiAgICAgICdUaGUgdW5pdmVyc2UgaXMgdHJhcHBlZCBpbiBvcGFxdWUgTmV1dHJhbCBIeWRyb2dlbiBmb2cuIFRhcCB0aGUgaGlnaGxpZ2h0ZWQgdGlsZSB0byBpZ25pdGUgeW91ciBmaXJzdCBQb3AgSUlJIFN0YXIgTnVyc2VyeS4nLFxuICAgIGFjdGlvbkhpbnQ6ICdQbGFjZSBhIFN0YXIgTnVyc2VyeSBvbiB0aGUgZ2xvd2luZyB0aWxlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWVyZ2VfYnViYmxlcycsXG4gICAgdGl0bGU6ICdTdGVwIDIgb2YgNDogTWVyZ2UgSW9uaXphdGlvbiBCdWJibGVzJyxcbiAgICBib2R5OiAnV2F0Y2ggdGhlIHNhcHBoaXJlIGJ1YmJsZSBjbGVhciB0aGUgZm9nISBOb3cgY2xpY2sgdGhlIHNlY29uZCBoaWdobGlnaHRlZCB0aWxlIG5lYXJieSBzbyB0aGUgdHdvIGJ1YmJsZXMgb3ZlcmxhcCBhbmQgdHJpZ2dlciBhIFBlcmNvbGF0aW9uIEJvb3N0LicsXG4gICAgdG91Y2hCb2R5OlxuICAgICAgJ1dhdGNoIHRoZSBzYXBwaGlyZSBidWJibGUgY2xlYXIgdGhlIGZvZyEgTm93IHRhcCB0aGUgc2Vjb25kIGhpZ2hsaWdodGVkIHRpbGUgbmVhcmJ5IHNvIHRoZSB0d28gYnViYmxlcyBvdmVybGFwIGFuZCB0cmlnZ2VyIGEgUGVyY29sYXRpb24gQm9vc3QuJyxcbiAgICBhY3Rpb25IaW50OiAnUGxhY2UgYSBzZWNvbmQgU3RhciBOdXJzZXJ5IHRvIG1lcmdlIGJ1YmJsZXMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICd1c2Vfc2Nhbm5lcicsXG4gICAgdGl0bGU6ICdTdGVwIDMgb2YgNDogVXNlIHRoZSBTcGVjdHJvbWV0ZXInLFxuICAgIGJvZHk6ICdSZWFsIGFzdHJvcGh5c2ljaXN0cyBtZWFzdXJlIGZvZyBkZW5zaXR5IGFuZCBSZWRzaGlmdCB3aXRoIGEgU3BlY3Ryb21ldGVyLiBTZWxlY3QgdGhlIFNwZWN0cm9tZXRlciB0b29sIGJlbG93IGFuZCBjbGljayBhbnkgdGlsZSB0byBpbnNwZWN0IGl0LicsXG4gICAgdG91Y2hCb2R5OlxuICAgICAgJ1JlYWwgYXN0cm9waHlzaWNpc3RzIG1lYXN1cmUgZm9nIGRlbnNpdHkgYW5kIFJlZHNoaWZ0IHdpdGggYSBTcGVjdHJvbWV0ZXIuIFRhcCBTcGVjdHJvbWV0ZXIgYmVsb3csIHRoZW4gdGFwIGFueSB0aWxlIHRvIGluc3BlY3QgaXQuJyxcbiAgICBhY3Rpb25IaW50OiAnU2VsZWN0IFNwZWN0cm9tZXRlciBhbmQgc2NhbiBhIHRpbGUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmaW5pc2hfZXJhJyxcbiAgICB0aXRsZTogJ1N0ZXAgNCBvZiA0OiBMaWZ0IHRoZSBDb3NtaWMgRm9nJyxcbiAgICBib2R5OiAnR3JlYXQgd29yayEgS2VlcCBpZ25pdGluZyBTdGFyIE51cnNlcmllcywgRWFybHkgRHdhcmYgR2FsYXhpZXMsIGFuZCBRdWFzYXIgQmVhY29ucyB1bnRpbCBVbml2ZXJzZSBUcmFuc3BhcmVuY3kgcmVhY2hlcyAxMDAlLicsXG4gICAgdG91Y2hCb2R5OlxuICAgICAgJ0dyZWF0IHdvcmshIEtlZXAgaWduaXRpbmcgU3RhciBOdXJzZXJpZXMsIEVhcmx5IER3YXJmIEdhbGF4aWVzLCBhbmQgUXVhc2FyIEJlYWNvbnMgdW50aWwgVW5pdmVyc2UgVHJhbnNwYXJlbmN5IHJlYWNoZXMgMTAwJS4nLFxuICAgIGFjdGlvbkhpbnQ6ICdSZWFjaCAxMDAlIFRyYW5zcGFyZW5jeSB0byBjb21wbGV0ZSB0aGUgZXJhJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdEVudHJ5PiA9IHtcbiAgbmV1dHJhbF9oeWRyb2dlbjoge1xuICAgIGlkOiAnbmV1dHJhbF9oeWRyb2dlbicsXG4gICAgYmFkZ2U6ICdDb3Ntb2xvZ3kgQ29uY2VwdCcsXG4gICAgdGl0bGU6ICdOZXV0cmFsIEh5ZHJvZ2VuIEZvZyAoSCBJKScsXG4gICAgcGxhaW5MYW5ndWFnZTpcbiAgICAgICdBZnRlciB0aGUgQmlnIEJhbmcgY29vbGVkIGRvd24sIHByb3RvbnMgYW5kIGVsZWN0cm9ucyBwYWlyZWQgdXAgaW50byBuZXV0cmFsIGh5ZHJvZ2VuIGF0b21zLiBMaWtlIHRoaWNrIG1pc3Qgb24gYSBmb2dneSBuaWdodCwgbmV1dHJhbCBoeWRyb2dlbiBhYnNvcmJzIHVsdHJhdmlvbGV0IHN0YXJsaWdodFx1MjAxNHBsdW5naW5nIHRoZSB5b3VuZyB1bml2ZXJzZSBpbnRvIHRoZSBDb3NtaWMgRGFyayBBZ2VzLicsXG4gICAgcmVhbFNwYWNlRmFjdDpcbiAgICAgICdUaGUgQ29zbWljIERhcmsgQWdlcyBsYXN0ZWQgcm91Z2hseSAxNTAgbWlsbGlvbiB5ZWFycyBiZWZvcmUgdGhlIHZlcnkgZmlyc3Qgc3RhcnMgc3dpdGNoZWQgb24hJyxcbiAgfSxcbiAgYnViYmxlX21lcmdlOiB7XG4gICAgaWQ6ICdidWJibGVfbWVyZ2UnLFxuICAgIGJhZGdlOiAnUmVpb25pemF0aW9uIFBoeXNpY3MnLFxuICAgIHRpdGxlOiAnSW9uaXphdGlvbiBCdWJibGUgTWVyZ2luZycsXG4gICAgcGxhaW5MYW5ndWFnZTpcbiAgICAgICdIaWdoLWVuZXJneSB1bHRyYXZpb2xldCAoVVYpIGxpZ2h0IGtub2NrcyBlbGVjdHJvbnMgb2ZmIGh5ZHJvZ2VuIGF0b21zXHUyMDE0dHVybmluZyBvcGFxdWUgZm9nIGludG8gY3J5c3RhbC1jbGVhciBpb25pemVkIGdhcy4gV2hlbiB0d28gYnViYmxlcyBvdmVybGFwLCB0aGVpciBVViBsaWdodCBjb21iaW5lcyBhbmQgY2xlYXJzIHRoZSBmb2cgNDUlIGZhc3RlciEnLFxuICAgIHJlYWxTcGFjZUZhY3Q6XG4gICAgICAnQXN0cm9waHlzaWNpc3RzIGNhbGwgdGhpcyBwaGFzZSBcInBlcmNvbGF0aW9uXCJcdTIwMTRsaWtlIGJ1YmJsZXMgaW4gc2ltbWVyaW5nIHdhdGVyIGpvaW5pbmcgdG9nZXRoZXIgdW50aWwgdGhlIHdob2xlIHVuaXZlcnNlIGJlY29tZXMgdHJhbnNwYXJlbnQuJyxcbiAgfSxcbiAgZHdhcmZfZ2FsYXh5OiB7XG4gICAgaWQ6ICdkd2FyZl9nYWxheHknLFxuICAgIGJhZGdlOiAnTmV3IExpZ2h0IFNvdXJjZSBVbmxvY2tlZCcsXG4gICAgdGl0bGU6ICdFYXJseSBEd2FyZiBHYWxheHknLFxuICAgIHBsYWluTGFuZ3VhZ2U6XG4gICAgICAnVW5saWtlIHNpbmdsZSBnaWFudCBzdGFycyB0aGF0IGJ1cm4gb3V0IHF1aWNrbHksIEVhcmx5IER3YXJmIEdhbGF4aWVzIHBhY2sgbWlsbGlvbnMgb2YgeW91bmcgc3RhcnMgdG9nZXRoZXIuIFRoZXkgY2FydmUgb3V0IHdpZGVyLCBzdGVhZHkgaW9uaXphdGlvbiBidWJibGVzIGFuZCBnZW5lcmF0ZSBtb3JlIENvc21pYyBFbmVyZ3kgb3ZlciB0aW1lLicsXG4gICAgcmVhbFNwYWNlRmFjdDpcbiAgICAgICdNb2Rlcm4gaW5mcmFyZWQgc3BhY2UgdGVsZXNjb3BlcyBoYXZlIHNwb3R0ZWQgdGlueSBnYWxheGllcyBmcm9tIGp1c3QgMzAwIG1pbGxpb24geWVhcnMgYWZ0ZXIgdGhlIEJpZyBCYW5nXHUyMDE0bGlrZWx5IHRoZSBtYWluIGVuZ2luZXMgb2YgY29zbWljIHJlaW9uaXphdGlvbiEnLFxuICB9LFxuICBxdWFzYXJfYmVhY29uOiB7XG4gICAgaWQ6ICdxdWFzYXJfYmVhY29uJyxcbiAgICBiYWRnZTogJ05ldyBMaWdodCBTb3VyY2UgVW5sb2NrZWQnLFxuICAgIHRpdGxlOiAnUXVhc2FyIEJlYWNvbicsXG4gICAgcGxhaW5MYW5ndWFnZTpcbiAgICAgICdBIFF1YXNhciBpcyBhIHN1cGVybWFzc2l2ZSBibGFjayBob2xlIGFjdGl2ZWx5IHN3YWxsb3dpbmcgc3dpcmxpbmcgZ2FzIGF0IHRoZSBoZWFydCBvZiBhIHlvdW5nIGdhbGF4eS4gSXQgYmxhc3RzIGJsYXppbmcgdWx0cmF2aW9sZXQgYW5kIFgtcmF5IGpldHMgdGhhdCByYXBpZGx5IHBpZXJjZSBldmVuIHRoZSB0aGlja2VzdCBEZW5zZSBIeWRyb2dlbiBDbG91ZHMhJyxcbiAgICByZWFsU3BhY2VGYWN0OlxuICAgICAgJ1F1YXNhcnMgYXJlIGFtb25nIHRoZSBicmlnaHRlc3Qgb2JqZWN0cyBpbiB0aGUgZW50aXJlIGNvc21vcywgYWN0aW5nIGxpa2UgZGlzdGFudCBsaWdodGhvdXNlcyB0aGF0IGxldCBhc3Ryb25vbWVycyBtZWFzdXJlIGFuY2llbnQgZm9nIGFsb25nIHRoZWlyIHNpZ2h0bGluZXMuJyxcbiAgfSxcbiAgc3BlY3Ryb21ldGVyX3JlZHNoaWZ0OiB7XG4gICAgaWQ6ICdzcGVjdHJvbWV0ZXJfcmVkc2hpZnQnLFxuICAgIGJhZGdlOiAnQXN0cm9waHlzaWNzIEluc3RydW1lbnQnLFxuICAgIHRpdGxlOiAnU3BlY3Ryb21ldGVyICYgUmVkc2hpZnQgKHopJyxcbiAgICBwbGFpbkxhbmd1YWdlOlxuICAgICAgJ0EgU3BlY3Ryb21ldGVyIHNwbGl0cyBzdGFybGlnaHQgaW50byBhIHJhaW5ib3cgb2Ygd2F2ZWxlbmd0aHMuIEJlY2F1c2Ugc3BhY2UgaXMgZXhwYW5kaW5nLCBsaWdodCBmcm9tIHRoZSBlYXJseSB1bml2ZXJzZSBzdHJldGNoZXMgdG93YXJkIHJlZGRlciB3YXZlbGVuZ3Roc1x1MjAxNGEgc2hpZnQgYXN0cm9ub21lcnMgbWVhc3VyZSB3aXRoIHRoZSBudW1iZXIgXCJ6XCIgKFJlZHNoaWZ0KS4nLFxuICAgIHJlYWxTcGFjZUZhY3Q6XG4gICAgICAnSGlnaGVyIFJlZHNoaWZ0ICh6KSBtZWFucyBsb29raW5nIGZhcnRoZXIgYmFjayBpbiB0aW1lISBSZWlvbml6YXRpb24gaGFwcGVuZWQgbW9zdGx5IGJldHdlZW4geiA9IDE1IGFuZCB6ID0gNi4nLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX0VOVFJJRVM6IEdsb3NzYXJ5RW50cnlbXSA9IFtcbiAge1xuICAgIHRlcm06ICdDb3NtaWMgRGFyayBBZ2VzJyxcbiAgICBzaG9ydFRhZzogJ0VyYSAofjM4MEsgXHUyMDEzIDE1ME0geXJzKScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgcGl0Y2gtYmxhY2sgZXJhIGFmdGVyIHRoZSBDb3NtaWMgTWljcm93YXZlIEJhY2tncm91bmQgZ2xvdyBmYWRlZCBhbmQgYmVmb3JlIHRoZSBmaXJzdCBzdGFycyBpZ25pdGVkLiBUaGUgdW5pdmVyc2Ugd2FzIGZpbGxlZCB3aXRoIGNvbGQsIG9wYXF1ZSBuZXV0cmFsIGh5ZHJvZ2VuIGdhcy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ05ldXRyYWwgSHlkcm9nZW4gKEggSSknLFxuICAgIHNob3J0VGFnOiAnT3BhcXVlIEdhcycsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdIeWRyb2dlbiBhdG9tcyB0aGF0IHN0aWxsIGhhdmUgdGhlaXIgZWxlY3Ryb24gYXR0YWNoZWQuIE5ldXRyYWwgaHlkcm9nZW4gZWFzaWx5IGFic29yYnMgdWx0cmF2aW9sZXQgbGlnaHQsIGFjdGluZyBsaWtlIGEgZGVuc2UgY29zbWljIGZvZy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0lvbml6YXRpb24nLFxuICAgIHNob3J0VGFnOiAnUGh5c2ljcyBQcm9jZXNzJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1doZW4gZW5lcmdldGljIHVsdHJhdmlvbGV0IGxpZ2h0IGtub2NrcyBhbiBlbGVjdHJvbiBhd2F5IGZyb20gYW4gYXRvbS4gSW9uaXplZCBoeWRyb2dlbiAoSCBJSSkgbGV0cyBzdGFybGlnaHQgcGFzcyBzdHJhaWdodCB0aHJvdWdoLCBtYWtpbmcgc3BhY2UgdHJhbnNwYXJlbnQuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSZWlvbml6YXRpb24nLFxuICAgIHNob3J0VGFnOiAnQ29zbWljIE1pbGVzdG9uZScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgdW5pdmVyc2Utd2lkZSB0cmFuc2Zvcm1hdGlvbiAoMTUwTSB0byAxIGJpbGxpb24geWVhcnMgYWZ0ZXIgdGhlIEJpZyBCYW5nKSB3aGVuIHRoZSBmaXJzdCBzdGFycywgZHdhcmYgZ2FsYXhpZXMsIGFuZCBxdWFzYXJzIGlvbml6ZWQgdGhlIG5ldXRyYWwgZm9nIGZvcmV2ZXIuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdQb3B1bGF0aW9uIElJSSBTdGFycycsXG4gICAgc2hvcnRUYWc6ICdGaXJzdCBTdGFycycsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgdmVyeSBmaXJzdCBnZW5lcmF0aW9uIG9mIHN0YXJzXHUyMDE0bWFzc2l2ZSwgYmxhemluZy1ob3QgZ2lhbnRzIG1hZGUgcHVyZWx5IG9mIHByaW1vcmRpYWwgaHlkcm9nZW4gYW5kIGhlbGl1bS4gVGhleSBsaXZlZCBmYXN0IGFuZCBzcGFya2VkIHRoZSBmaXJzdCBpb25pemF0aW9uIGJ1YmJsZXMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdFYXJseSBEd2FyZiBHYWxheHknLFxuICAgIHNob3J0VGFnOiAnVVYgRW5naW5lJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgY29tcGFjdCwgc3Rhci1mb3JtaW5nIGVhcmx5IGdhbGF4eSBjb250YWluaW5nIG1pbGxpb25zIG9mIGJyaWdodCB5b3VuZyBzdGFycy4gVG9nZXRoZXIsIGR3YXJmIGdhbGF4aWVzIHN1cHBsaWVkIG1vc3Qgb2YgdGhlIFVWIHBob3RvbnMgdGhhdCBjbGVhcmVkIHRoZSB1bml2ZXJzZS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1F1YXNhcicsXG4gICAgc2hvcnRUYWc6ICdCbGFjayBIb2xlIEJlYWNvbicsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBbiBpbnRlbnNlbHkgYnJpZ2h0IGdhbGFjdGljIGNvcmUgcG93ZXJlZCBieSBhIGZlZWRpbmcgc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGUsIGZpcmluZyBwb3dlcmZ1bCBqZXRzIG9mIHJhZGlhdGlvbiBhY3Jvc3MgdmFzdCBzdHJldGNoZXMgb2Ygc3BhY2UuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSZWRzaGlmdCAoeiknLFxuICAgIHNob3J0VGFnOiAnQ29zbWljIENsb2NrJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBzdHJldGNoaW5nIG9mIGxpZ2h0IHdhdmVsZW5ndGhzIGFzIHRoZSB1bml2ZXJzZSBleHBhbmRzLiBBc3Ryb25vbWVycyB1c2UgUmVkc2hpZnQgKHopIGxpa2UgYSB0aW1lIG1hY2hpbmVcdTIwMTRsYXJnZXIgeiBtZWFucyBvbGRlciwgbW9yZSBkaXN0YW50IGxpZ2h0LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnU3BlY3Ryb21ldGVyJyxcbiAgICBzaG9ydFRhZzogJ1NjaWVuY2UgVG9vbCcsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBbiBpbnN0cnVtZW50IGF0dGFjaGVkIHRvIHRlbGVzY29wZXMgdGhhdCBzZXBhcmF0ZXMgbGlnaHQgaW50byB3YXZlbGVuZ3RocywgcmV2ZWFsaW5nIHdoYXQgZ2FzZXMgYXJlIHByZXNlbnQgYW5kIGhvdyBtdWNoIG5ldXRyYWwgaHlkcm9nZW4gZm9nIGxpZXMgaW4gdGhlIHdheS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0Nvc21pYyBNaWNyb3dhdmUgQmFja2dyb3VuZCcsXG4gICAgc2hvcnRUYWc6ICdDTUIgR2xvdycsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgZmFpbnQgYWZ0ZXJnbG93IG9mIHRoZSBob3QgZWFybHkgdW5pdmVyc2UgcmVsZWFzZWQgMzgwLDAwMCB5ZWFycyBhZnRlciB0aGUgQmlnIEJhbmdcdTIwMTRyaWdodCBiZWZvcmUgc3BhY2UgY29vbGVkIGludG8gdGhlIENvc21pYyBEYXJrIEFnZXMuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBPQlNFUlZBVElPTl9MT0dfRU5UUklFUzogT2JzZXJ2YXRpb25FbnRyeVtdID0gW1xuICB7XG4gICAgaWQ6ICdvYnNfZmlyc3Rfc3RhcicsXG4gICAgdGl0bGU6ICdGaXJzdCBMaWdodCBEZXRlY3RlZCcsXG4gICAgaW5zdHJ1bWVudDogJ0RlZXAtRmllbGQgSW5mcmFyZWQgSW1hZ2VyJyxcbiAgICBlcG9jaExhYmVsOiAneiBcdTIyNDggMjAgKDE4ME0geXJzKScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdQcmltb3JkaWFsIFBvcHVsYXRpb24gSUlJIHN0YXJzIGlnbml0ZSBpbnNpZGUgZGFyay1tYXR0ZXIgaGFsb3MsIGNhcnZpbmcgdGhlIGVhcmxpZXN0IHBvY2tldHMgb2YgdHJhbnNwYXJlbnQgaW9uaXplZCBoeWRyb2dlbi4nLFxuICAgIHVubG9ja0hpbnQ6ICdJZ25pdGUgeW91ciBmaXJzdCBQb3AgSUlJIFN0YXIgTnVyc2VyeScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ29ic19wZXJjb2xhdGlvbicsXG4gICAgdGl0bGU6ICdJb25pemVkIEJ1YmJsZSBQZXJjb2xhdGlvbicsXG4gICAgaW5zdHJ1bWVudDogJzIxLWNtIFJhZGlvIEludGVyZmVyb21ldGVyIEFycmF5JyxcbiAgICBlcG9jaExhYmVsOiAneiBcdTIyNDggMTIgKDM3ME0geXJzKScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdSYWRpbyBhc3Ryb25vbWVycyB0cmFjayB0aGUgZmFpbnQgMjEtY20gaHVtIG9mIG5ldXRyYWwgaHlkcm9nZW4uIEdhcHMgaW4gdGhhdCBzaWduYWwgc2hvdyBleHBhbmRpbmcgaW9uaXplZCBidWJibGVzIG92ZXJsYXBwaW5nIGFuZCBtZXJnaW5nIScsXG4gICAgdW5sb2NrSGludDogJ092ZXJsYXAgdHdvIGlvbml6YXRpb24gYnViYmxlcycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ29ic19zcGVjdHJvbWV0ZXInLFxuICAgIHRpdGxlOiAnTHltYW4tQWxwaGEgQWJzb3JwdGlvbiBUcm91Z2gnLFxuICAgIGluc3RydW1lbnQ6ICdOZWFyLUluZnJhcmVkIFNwZWN0cm9ncmFwaCcsXG4gICAgZXBvY2hMYWJlbDogJ3ogXHUyMjQ4IDEwICg0ODBNIHlycyknLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQnkgc3BsaXR0aW5nIGRpc3RhbnQgc3RhcmxpZ2h0IGludG8gYSBzcGVjdHJ1bSwgc2NpZW50aXN0cyBzcG90IG1pc3NpbmcgdWx0cmF2aW9sZXQgd2F2ZWxlbmd0aHNcdTIwMTRwcm9vZiB0aGF0IG5ldXRyYWwgaHlkcm9nZW4gZm9nIHN0aWxsIHN1cnJvdW5kcyB5b3VuZyBnYWxheGllcy4nLFxuICAgIHVubG9ja0hpbnQ6ICdTY2FuIGFueSBjb3NtaWMgdGlsZSB3aXRoIHRoZSBTcGVjdHJvbWV0ZXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdvYnNfZHdhcmZfZ2FsYXh5JyxcbiAgICB0aXRsZTogJ1VsdHJhLUZhaW50IER3YXJmIEdhbGF4aWVzJyxcbiAgICBpbnN0cnVtZW50OiAnU3BhY2UgSW5mcmFyZWQgT2JzZXJ2YXRvcnknLFxuICAgIGVwb2NoTGFiZWw6ICd6IFx1MjI0OCA5ICg1NTBNIHlycyknLFxuICAgIHN1bW1hcnk6XG4gICAgICAnRGVlcC1zcGFjZSBleHBvc3VyZXMgcmV2ZWFsIHN3YXJtcyBvZiB0aW55LCBlbmVyZ2V0aWMgZHdhcmYgZ2FsYXhpZXMuIFRoZWlyIHN0ZWFkeSB1bHRyYXZpb2xldCBvdXRwdXQgZG9lcyB0aGUgaGVhdnkgbGlmdGluZyBvZiBjb3NtaWMgcmVpb25pemF0aW9uLicsXG4gICAgdW5sb2NrSGludDogJ1BsYWNlIGFuIEVhcmx5IER3YXJmIEdhbGF4eScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ29ic19xdWFzYXInLFxuICAgIHRpdGxlOiAnRGlzdGFudCBRdWFzYXIgU2lnaHRsaW5lJyxcbiAgICBpbnN0cnVtZW50OiAnT3B0aWNhbCAvIElSIFF1YXNhciBTdXJ2ZXknLFxuICAgIGVwb2NoTGFiZWw6ICd6IFx1MjI0OCA3ICg3NzBNIHlycyknLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQmxhemluZyBsaWdodCBmcm9tIGFuIGFuY2llbnQgc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGUgcGllcmNlcyBkZW5zZSBoeWRyb2dlbiBjbG91ZHMsIGlsbHVtaW5hdGluZyB0aGUgZmluYWwgcGF0Y2hlcyBvZiBjb3NtaWMgZm9nLicsXG4gICAgdW5sb2NrSGludDogJ1BsYWNlIGEgUXVhc2FyIEJlYWNvbicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ29ic190cmFuc3BhcmVudCcsXG4gICAgdGl0bGU6ICdEYXduIG9mIFN0YXJsaWdodCcsXG4gICAgaW5zdHJ1bWVudDogJ0FsbC1Ta3kgQ29zbW9sb2d5IEFyY2hpdmUnLFxuICAgIGVwb2NoTGFiZWw6ICd6IFx1MjI0OCA1LjUgKDEuMEIgeXJzKScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdSZWlvbml6YXRpb24gaXMgY29tcGxldGUhIFdpdGggdGhlIG5ldXRyYWwgaHlkcm9nZW4gZm9nIGxpZnRlZCwgc3RhcmxpZ2h0IGFuZCBnYWxheHkgY2x1c3RlcnMgc2hpbmUgZnJlZWx5IGFjcm9zcyBiaWxsaW9ucyBvZiBsaWdodC15ZWFycy4nLFxuICAgIHVubG9ja0hpbnQ6ICdSZWFjaCAxMDAlIFVuaXZlcnNlIFRyYW5zcGFyZW5jeSBpbiBhbnkgc2VjdG9yJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgU09VUkNFX1NQRUNTIH0gZnJvbSAnLi9jb250ZW50JztcbmltcG9ydCB0eXBlIHsgUmVpb25pemF0aW9uU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IExpZ2h0U291cmNlLCBTY3JlZW5TdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRm9nUGFydGljbGUge1xuICB4OiBudW1iZXI7IC8vIG5vcm1hbGl6ZWQgMC4uMVxuICB5OiBudW1iZXI7IC8vIG5vcm1hbGl6ZWQgMC4uMVxuICByOiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBUd2lua2xlU3RhciB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGh1ZTogc3RyaW5nO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdyaWRWaWV3cG9ydCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB0aWxlU2l6ZTogbnVtYmVyO1xuICB3aWR0aDogbnVtYmVyO1xuICBoZWlnaHQ6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIENvc21vc1JlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGZvZ0NhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgZm9nQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG5cbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG5cbiAgcHJpdmF0ZSBiZ0ltYWdlOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGJnTG9hZGVkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBmb2dQYXJ0aWNsZXM6IEZvZ1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSB0d2lua2xlU3RhcnM6IFR3aW5rbGVTdGFyW10gPSBbXTtcblxuICBwdWJsaWMgZ3JpZFZpZXc6IEdyaWRWaWV3cG9ydCA9IHsgeDogMCwgeTogMCwgdGlsZVNpemU6IDY0LCB3aWR0aDogNjQwLCBoZWlnaHQ6IDQ0OCB9O1xuICBwdWJsaWMgaG92ZXJlZFRpbGU6IHsgY29sOiBudW1iZXI7IHJvdzogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignMkQgY2FudmFzIGNvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuZm9nQ2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgY29uc3QgZkN0eCA9IHRoaXMuZm9nQ2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFmQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ09mZnNjcmVlbiAyRCBjYW52YXMgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIHRoaXMuZm9nQ3R4ID0gZkN0eDtcblxuICAgIHRoaXMuYmdJbWFnZSA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuYmdJbWFnZS5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuYmdJbWFnZS5zcmMgPSAnYXNzZXRzL2JnX2RlZXBfY29zbW9zLnBuZyc7XG5cbiAgICAvLyBTZWVkIGFtYmllbnQgZHJpZnRpbmcgZm9nIHdpc3BzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2NTsgaSsrKSB7XG4gICAgICB0aGlzLmZvZ1BhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgcjogMjIgKyBNYXRoLnJhbmRvbSgpICogNTgsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjAxMixcbiAgICAgICAgdnk6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDA5LFxuICAgICAgICBhbHBoYTogMC4wOCArIE1hdGgucmFuZG9tKCkgKiAwLjEyLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gU2VlZCBjcmlzcCB0d2lua2xpbmcgYmFja2dyb3VuZCBzdGFyc1xuICAgIGNvbnN0IGh1ZXMgPSBbJyNmZmZmZmYnLCAnI2E4ZTZmZicsICcjN2FjOGZmJywgJyNmZmU5YjgnLCAnI2M2YjhmZiddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgOTA7IGkrKykge1xuICAgICAgdGhpcy50d2lua2xlU3RhcnMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCksXG4gICAgICAgIHI6IDAuNyArIE1hdGgucmFuZG9tKCkgKiAxLjYsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHNwZWVkOiAxLjIgKyBNYXRoLnJhbmRvbSgpICogMi40LFxuICAgICAgICBodWU6IGh1ZXNbaSAlIGh1ZXMubGVuZ3RoXSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMjQwLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuXG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3RoaXMud2lkdGh9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke3RoaXMuaGVpZ2h0fXB4YDtcblxuICAgIC8vIEZvZyBjYW52YXMgYXQgaGFsZi1yZXMgZm9yIHNpbGt5IHNtb290aCBncmFkaWVudHMgYW5kIGNyaXNwIDYwZnBzIG9uIG1vYmlsZVxuICAgIGNvbnN0IGZvZ1NjYWxlID0gMC41O1xuICAgIHRoaXMuZm9nQ2FudmFzLndpZHRoID0gTWF0aC5tYXgoMTYwLCBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiBmb2dTY2FsZSkpO1xuICAgIHRoaXMuZm9nQ2FudmFzLmhlaWdodCA9IE1hdGgubWF4KDEyMCwgTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIGZvZ1NjYWxlKSk7XG4gIH1cblxuICBwdWJsaWMgY29tcHV0ZUdyaWRWaWV3cG9ydChzaW06IFJlaW9uaXphdGlvblNpbXVsYXRpb24pOiBHcmlkVmlld3BvcnQge1xuICAgIGNvbnN0IGlzU2hvcnQgPSB0aGlzLmhlaWdodCA8IDQ4MDtcbiAgICBjb25zdCBpc05hcnJvdyA9IHRoaXMud2lkdGggPCA2MDA7XG5cbiAgICAvLyBSZXNlcnZlIHNhZmUgbWFyZ2lucyBmb3IgVG9wIEhVRCBiYXIgKyBvcHRpb25hbCB0dXRvcmlhbCBiYW5uZXIgKyBCb3R0b20gVG9vbCBEb2NrXG4gICAgY29uc3QgdG9wTWFyZ2luID0gaXNTaG9ydFxuICAgICAgPyBzaW0udHV0b3JpYWxBY3RpdmVcbiAgICAgICAgPyAxMTRcbiAgICAgICAgOiA1NlxuICAgICAgOiBzaW0udHV0b3JpYWxBY3RpdmVcbiAgICAgICAgPyAxNDhcbiAgICAgICAgOiA3NDtcbiAgICBjb25zdCBib3R0b21NYXJnaW4gPSBpc1Nob3J0ID8gNzQgOiBpc05hcnJvdyA/IDExMiA6IDEwMjtcbiAgICBjb25zdCBzaWRlTWFyZ2luID0gaXNOYXJyb3cgPyAxNCA6IDI4O1xuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjAwLCB0aGlzLndpZHRoIC0gc2lkZU1hcmdpbiAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDE1MCwgdGhpcy5oZWlnaHQgLSB0b3BNYXJnaW4gLSBib3R0b21NYXJnaW4pO1xuXG4gICAgY29uc3QgdGlsZVNpemUgPSBNYXRoLmZsb29yKE1hdGgubWluKGF2YWlsVyAvIHNpbS5zZWN0b3IuY29scywgYXZhaWxIIC8gc2ltLnNlY3Rvci5yb3dzKSk7XG4gICAgY29uc3QgY2xhbXBlZFRpbGUgPSBNYXRoLm1heCgyNCwgTWF0aC5taW4oODIsIHRpbGVTaXplKSk7XG4gICAgY29uc3QgZ3JpZFcgPSBjbGFtcGVkVGlsZSAqIHNpbS5zZWN0b3IuY29scztcbiAgICBjb25zdCBncmlkSCA9IGNsYW1wZWRUaWxlICogc2ltLnNlY3Rvci5yb3dzO1xuXG4gICAgY29uc3QgeCA9IE1hdGgucm91bmQoKHRoaXMud2lkdGggLSBncmlkVykgKiAwLjUpO1xuICAgIGNvbnN0IHkgPSBNYXRoLnJvdW5kKHRvcE1hcmdpbiArIChhdmFpbEggLSBncmlkSCkgKiAwLjUpO1xuXG4gICAgdGhpcy5ncmlkVmlldyA9IHsgeCwgeSwgdGlsZVNpemU6IGNsYW1wZWRUaWxlLCB3aWR0aDogZ3JpZFcsIGhlaWdodDogZ3JpZEggfTtcbiAgICByZXR1cm4gdGhpcy5ncmlkVmlldztcbiAgfVxuXG4gIHB1YmxpYyBzY3JlZW5Ub1RpbGUoXG4gICAgY2xpZW50WDogbnVtYmVyLFxuICAgIGNsaWVudFk6IG51bWJlcixcbiAgICBzaW06IFJlaW9uaXphdGlvblNpbXVsYXRpb25cbiAgKTogeyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfSB8IG51bGwge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBweCA9IGNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgcHkgPSBjbGllbnRZIC0gcmVjdC50b3A7XG4gICAgY29uc3QgZ3YgPSB0aGlzLmdyaWRWaWV3O1xuICAgIGNvbnN0IGNvbCA9IE1hdGguZmxvb3IoKHB4IC0gZ3YueCkgLyBndi50aWxlU2l6ZSk7XG4gICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcigocHkgLSBndi55KSAvIGd2LnRpbGVTaXplKTtcbiAgICBpZiAoY29sIDwgMCB8fCByb3cgPCAwIHx8IGNvbCA+PSBzaW0uc2VjdG9yLmNvbHMgfHwgcm93ID49IHNpbS5zZWN0b3Iucm93cykge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICAgIHJldHVybiB7IGNvbCwgcm93IH07XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHNpbTogUmVpb25pemF0aW9uU2ltdWxhdGlvbiwgc2NyZWVuOiBTY3JlZW5TdGF0ZSwgZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG5cbiAgICB0aGlzLmNvbXB1dGVHcmlkVmlld3BvcnQoc2ltKTtcblxuICAgIC8vIFVwZGF0ZSBkcmlmdGluZyBmb2cgd2lzcHNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5mb2dQYXJ0aWNsZXMpIHtcbiAgICAgIHAueCA9IChwLnggKyBwLnZ4ICogZHQgKyAxKSAlIDE7XG4gICAgICBwLnkgPSAocC55ICsgcC52eSAqIGR0ICsgMSkgJSAxO1xuICAgIH1cblxuICAgIC8vIDEuIERlZXAgc3BhY2Ugc3RhcmxpZ2h0IGJhY2tkcm9wICh3aGF0IGdldHMgcmV2ZWFsZWQgYmVuZWF0aCB0aGUgZm9nISlcbiAgICB0aGlzLmRyYXdEZWVwQ29zbW9zKGN0eCwgc2ltLnRpbWUpO1xuXG4gICAgaWYgKHNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yZW5kZXJBbWJpZW50VGl0bGUoY3R4LCBzaW0pO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyAyLiBSZW5kZXIgc3VidGxlIGNvc21pYyB3ZWIgZmlsYW1lbnRzICYgZ3JpZCBmcmFtZSBiZW5lYXRoIHRoZSBmb2dcbiAgICB0aGlzLmRyYXdHcmlkVW5kZXJsYXkoY3R4LCBzaW0pO1xuXG4gICAgLy8gMy4gUmVuZGVyIE5ldXRyYWwgSHlkcm9nZW4gRm9nIGxheWVyIHdpdGggc21vb3RoIG1lcmdlZCBpb25pemF0aW9uIGJ1YmJsZSBjdXRvdXRzXG4gICAgdGhpcy5kcmF3Rm9nQW5kQ3V0b3V0cyhjdHgsIHNpbSk7XG5cbiAgICAvLyA0LiBEcmF3IGdsb3dpbmcgc2FwcGhpcmUvY3lhbiBidWJibGUgcmltcyAmIHBlcmNvbGF0aW9uIGJyaWRnZXNcbiAgICB0aGlzLmRyYXdCdWJibGVSaW1zQW5kQnJpZGdlcyhjdHgsIHNpbS5zb3VyY2VzLCBzaW0udGltZSk7XG5cbiAgICAvLyA1LiBEcmF3IGNyaXNwIGdyaWQgb3ZlcmxheSwgdGVycmFpbiBoaW50cywgJiBob3Zlci90dXRvcmlhbCBoaWdobGlnaHRzXG4gICAgdGhpcy5kcmF3R3JpZE92ZXJsYXkoY3R4LCBzaW0pO1xuXG4gICAgLy8gNi4gRHJhdyBwbGFjZWQgcHJpbW9yZGlhbCBsaWdodCBzb3VyY2VzICh2ZWN0b3IgYW5pbWF0aW9ucylcbiAgICBmb3IgKGNvbnN0IHNyYyBvZiBzaW0uc291cmNlcykge1xuICAgICAgdGhpcy5kcmF3TGlnaHRTb3VyY2UoY3R4LCBzcmMsIHNpbS50aW1lKTtcbiAgICB9XG5cbiAgICAvLyA3LiBEcmF3IGZsb2F0aW5nIHNjaWVudGlmaWMgZmVlZGJhY2sgcG9wdXBzXG4gICAgdGhpcy5kcmF3RmxvYXRpbmdGWChjdHgsIHNpbSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGVlcENvc21vcyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gQmFzZSBkZWVwIGluZGlnby1uYXZ5IGZpbGxcbiAgICBjb25zdCBiZ0dyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjQ1LFxuICAgICAgNDAsXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjUsXG4gICAgICBNYXRoLm1heCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjg1XG4gICAgKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAsICcjMGQyMjQ4Jyk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLjU1LCAnIzA3MTMyYycpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwMzA4MTYnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmdHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyBEcmF3IGdlbmVyYXRlZCBkZWVwLXNwYWNlIGNvc21vcyBiYWNrZHJvcCB3aXRoIGNvdmVyIHNjYWxpbmdcbiAgICBpZiAodGhpcy5iZ0xvYWRlZCAmJiB0aGlzLmJnSW1hZ2UubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltYWdlLm5hdHVyYWxXaWR0aCAvIHRoaXMuYmdJbWFnZS5uYXR1cmFsSGVpZ2h0O1xuICAgICAgY29uc3Qgdmlld0FzcGVjdCA9IHRoaXMud2lkdGggLyB0aGlzLmhlaWdodDtcbiAgICAgIGxldCBkcmF3VyA9IHRoaXMud2lkdGg7XG4gICAgICBsZXQgZHJhd0ggPSB0aGlzLmhlaWdodDtcbiAgICAgIGxldCBveCA9IDA7XG4gICAgICBsZXQgb3kgPSAwO1xuICAgICAgaWYgKHZpZXdBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgICAgZHJhd0ggPSB0aGlzLndpZHRoIC8gaW1nQXNwZWN0O1xuICAgICAgICBveSA9ICh0aGlzLmhlaWdodCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gdGhpcy5oZWlnaHQgKiBpbWdBc3BlY3Q7XG4gICAgICAgIG94ID0gKHRoaXMud2lkdGggLSBkcmF3VykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC45MjtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltYWdlLCBveCwgb3ksIGRyYXdXLCBkcmF3SCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSB0d2lua2xpbmcgc3RhcnMgbGF5ZXJlZCBvbiB0b3BcbiAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMudHdpbmtsZVN0YXJzKSB7XG4gICAgICBjb25zdCB0dyA9IDAuNDUgKyAwLjU1ICogTWF0aC5zaW4odGltZSAqIHN0LnNwZWVkICsgc3QucGhhc2UpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHN0Lmh1ZTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHR3ICogMC44NTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3QueCAqIHRoaXMud2lkdGgsIHN0LnkgKiB0aGlzLmhlaWdodCwgc3QuciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQW1iaWVudFRpdGxlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaW06IFJlaW9uaXphdGlvblNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBmQ3R4ID0gdGhpcy5mb2dDdHg7XG4gICAgY29uc3QgZncgPSB0aGlzLmZvZ0NhbnZhcy53aWR0aDtcbiAgICBjb25zdCBmaCA9IHRoaXMuZm9nQ2FudmFzLmhlaWdodDtcbiAgICBjb25zdCBzeCA9IGZ3IC8gdGhpcy53aWR0aDtcbiAgICBjb25zdCBzeSA9IGZoIC8gdGhpcy5oZWlnaHQ7XG5cbiAgICBmQ3R4LnNhdmUoKTtcbiAgICBmQ3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdzb3VyY2Utb3Zlcic7XG4gICAgZkN0eC5maWxsU3R5bGUgPSAncmdiYSg1LCA3LCAxNiwgMC45MCknO1xuICAgIGZDdHguZmlsbFJlY3QoMCwgMCwgZncsIGZoKTtcblxuICAgIC8vIERyaWZ0aW5nIGZvZyB3aXNwc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmZvZ1BhcnRpY2xlcykge1xuICAgICAgY29uc3QgZyA9IGZDdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICAgIHAueCAqIGZ3LFxuICAgICAgICBwLnkgKiBmaCxcbiAgICAgICAgMSxcbiAgICAgICAgcC54ICogZncsXG4gICAgICAgIHAueSAqIGZoLFxuICAgICAgICBwLnIgKiBzeFxuICAgICAgKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDIwLCAyNiwgNTIsICR7cC5hbHBoYX0pYCk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1LCA3LCAxNiwgMCknKTtcbiAgICAgIGZDdHguZmlsbFN0eWxlID0gZztcbiAgICAgIGZDdHguYmVnaW5QYXRoKCk7XG4gICAgICBmQ3R4LmFyYyhwLnggKiBmdywgcC55ICogZmgsIHAuciAqIHN4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBmQ3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBDdXQgb3V0IGFtYmllbnQgYnViYmxlc1xuICAgIGZDdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ2Rlc3RpbmF0aW9uLW91dCc7XG4gICAgY29uc3QgZ3YgPSB0aGlzLmdyaWRWaWV3O1xuICAgIGZvciAoY29uc3QgcyBvZiBzaW0uYW1iaWVudFNvdXJjZXMpIHtcbiAgICAgIGNvbnN0IGN4ID0gKGd2LnggKyAocy5jb2wgKyAwLjUpICogZ3YudGlsZVNpemUpICogc3g7XG4gICAgICBjb25zdCBjeSA9IChndi55ICsgKHMucm93ICsgMC41KSAqIGd2LnRpbGVTaXplKSAqIHN5O1xuICAgICAgY29uc3QgcmFkID0gcy5jdXJyZW50UmFkaXVzICogZ3YudGlsZVNpemUgKiBzeDtcbiAgICAgIGNvbnN0IGcgPSBmQ3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4LCBjeSwgcmFkICogMC4xNSwgY3gsIGN5LCByYWQpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMCwwLDAsMSknKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAuNjUsICdyZ2JhKDAsMCwwLDAuODgpJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLDAsMCwwKScpO1xuICAgICAgZkN0eC5maWxsU3R5bGUgPSBnO1xuICAgICAgZkN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZDdHguYXJjKGN4LCBjeSwgcmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBmQ3R4LmZpbGwoKTtcbiAgICB9XG4gICAgZkN0eC5yZXN0b3JlKCk7XG5cbiAgICBjdHguZHJhd0ltYWdlKHRoaXMuZm9nQ2FudmFzLCAwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgdGhpcy5kcmF3QnViYmxlUmltc0FuZEJyaWRnZXMoY3R4LCBzaW0uYW1iaWVudFNvdXJjZXMsIHNpbS50aW1lKTtcbiAgICBmb3IgKGNvbnN0IHMgb2Ygc2ltLmFtYmllbnRTb3VyY2VzKSB7XG4gICAgICB0aGlzLmRyYXdMaWdodFNvdXJjZShjdHgsIHMsIHNpbS50aW1lKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdHcmlkVW5kZXJsYXkoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogUmVpb25pemF0aW9uU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IGd2ID0gdGhpcy5ncmlkVmlldztcbiAgICAvLyBTb2Z0IGx1bWlub3VzIHNhcHBoaXJlIHRpbnQgb24gaW9uaXplZCB0aWxlc1xuICAgIGZvciAoY29uc3QgdGlsZSBvZiBzaW0udGlsZXMpIHtcbiAgICAgIGNvbnN0IGNsZWFyZWQgPSAxIC0gTWF0aC5taW4oMSwgdGlsZS5uZXV0cmFsSCAvIHRpbGUuaW5pdGlhbE5ldXRyYWxIKTtcbiAgICAgIGlmIChjbGVhcmVkID4gMC4wNSkge1xuICAgICAgICBjb25zdCB0eCA9IGd2LnggKyB0aWxlLmNvbCAqIGd2LnRpbGVTaXplO1xuICAgICAgICBjb25zdCB0eSA9IGd2LnkgKyB0aWxlLnJvdyAqIGd2LnRpbGVTaXplO1xuICAgICAgICBjdHguZmlsbFN0eWxlID1cbiAgICAgICAgICB0aWxlLm92ZXJsYXBDb3VudCA+PSAyXG4gICAgICAgICAgICA/IGByZ2JhKDc0LCAyMTAsIDI1NSwgJHswLjE0ICogY2xlYXJlZH0pYFxuICAgICAgICAgICAgOiBgcmdiYSg0OCwgMTQ1LCAyNTUsICR7MC4wOSAqIGNsZWFyZWR9KWA7XG4gICAgICAgIGN0eC5maWxsUmVjdCh0eCwgdHksIGd2LnRpbGVTaXplLCBndi50aWxlU2l6ZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Rm9nQW5kQ3V0b3V0cyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBSZWlvbml6YXRpb25TaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgZkN0eCA9IHRoaXMuZm9nQ3R4O1xuICAgIGNvbnN0IGZ3ID0gdGhpcy5mb2dDYW52YXMud2lkdGg7XG4gICAgY29uc3QgZmggPSB0aGlzLmZvZ0NhbnZhcy5oZWlnaHQ7XG4gICAgY29uc3Qgc3ggPSBmdyAvIHRoaXMud2lkdGg7XG4gICAgY29uc3Qgc3kgPSBmaCAvIHRoaXMuaGVpZ2h0O1xuICAgIGNvbnN0IGd2ID0gdGhpcy5ncmlkVmlldztcblxuICAgIGZDdHguc2F2ZSgpO1xuICAgIGZDdHguZ2xvYmFsQ29tcG9zaXRlT3BlcmF0aW9uID0gJ3NvdXJjZS1vdmVyJztcbiAgICBmQ3R4LmNsZWFyUmVjdCgwLCAwLCBmdywgZmgpO1xuXG4gICAgLy8gT3V0ZXIgdW5pdmVyc2UgZm9nIG9wYWNpdHkgZHJvcHMgY2xlYW5seSBhcyBVbml2ZXJzZSBUcmFuc3BhcmVuY3kgYXBwcm9hY2hlcyAxMDAlXG4gICAgY29uc3QgZ2xvYmFsRm9nQWxwaGEgPSBNYXRoLm1heCgwLjA2LCAwLjk0IC0gKHNpbS50cmFuc3BhcmVuY3kgLyAxMDApICogMC44OCk7XG4gICAgZkN0eC5maWxsU3R5bGUgPSBgcmdiYSg2LCA4LCAxOCwgJHtnbG9iYWxGb2dBbHBoYS50b0ZpeGVkKDMpfSlgO1xuICAgIGZDdHguZmlsbFJlY3QoMCwgMCwgZncsIGZoKTtcblxuICAgIC8vIERyYXcgcGVyLXRpbGUgb3BhcXVlIE5ldXRyYWwgSHlkcm9nZW4gZm9nIGluc2lkZSB0aGUgZ3JpZFxuICAgIGZvciAoY29uc3QgdGlsZSBvZiBzaW0udGlsZXMpIHtcbiAgICAgIGNvbnN0IGZvZ1JhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdGlsZS5uZXV0cmFsSCAvIHRpbGUuaW5pdGlhbE5ldXRyYWxIKSk7XG4gICAgICBpZiAoZm9nUmF0aW8gPD0gMC4wMSkgY29udGludWU7XG4gICAgICBjb25zdCBjeCA9IChndi54ICsgKHRpbGUuY29sICsgMC41KSAqIGd2LnRpbGVTaXplKSAqIHN4O1xuICAgICAgY29uc3QgY3kgPSAoZ3YueSArICh0aWxlLnJvdyArIDAuNSkgKiBndi50aWxlU2l6ZSkgKiBzeTtcbiAgICAgIGNvbnN0IHJhZCA9IGd2LnRpbGVTaXplICogMC45MiAqIHN4O1xuICAgICAgY29uc3QgZyA9IGZDdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCByYWQgKiAwLjEsIGN4LCBjeSwgcmFkKTtcbiAgICAgIGlmICh0aWxlLnRlcnJhaW4gPT09ICdkZW5zZScpIHtcbiAgICAgICAgZy5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMTgsIDEzLCAzOCwgJHsoMC45NSAqIGZvZ1JhdGlvKS50b0ZpeGVkKDMpfSlgKTtcbiAgICAgICAgZy5hZGRDb2xvclN0b3AoMC43LCBgcmdiYSgxMSwgMTAsIDI2LCAkeygwLjcyICogZm9nUmF0aW8pLnRvRml4ZWQoMyl9KWApO1xuICAgICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSg2LCA4LCAxOCwgMCknKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGcuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDcsIDEwLCAyMiwgJHsoMC44OCAqIGZvZ1JhdGlvKS50b0ZpeGVkKDMpfSlgKTtcbiAgICAgICAgZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNiwgOCwgMTgsIDApJyk7XG4gICAgICB9XG4gICAgICBmQ3R4LmZpbGxTdHlsZSA9IGc7XG4gICAgICBmQ3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZkN0eC5hcmMoY3gsIGN5LCByYWQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGZDdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIERyaWZ0aW5nIGNoYXJjb2FsLWluZGlnbyBuZXV0cmFsLWh5ZHJvZ2VuIHdpc3BzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuZm9nUGFydGljbGVzKSB7XG4gICAgICBjb25zdCBnID0gZkN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgICAgcC54ICogZncsXG4gICAgICAgIHAueSAqIGZoLFxuICAgICAgICAxLFxuICAgICAgICBwLnggKiBmdyxcbiAgICAgICAgcC55ICogZmgsXG4gICAgICAgIHAuciAqIHN4XG4gICAgICApO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjIsIDI4LCA1NiwgJHsocC5hbHBoYSAqIGdsb2JhbEZvZ0FscGhhKS50b0ZpeGVkKDMpfSlgKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDYsIDgsIDE4LCAwKScpO1xuICAgICAgZkN0eC5maWxsU3R5bGUgPSBnO1xuICAgICAgZkN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZDdHguYXJjKHAueCAqIGZ3LCBwLnkgKiBmaCwgcC5yICogc3gsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGZDdHguZmlsbCgpO1xuICAgIH1cblxuICAgIC8vIEN1dCBvdXQgaW9uaXplZCB0aWxlcyAmIGV4cGFuZGluZyBpb25pemF0aW9uIGJ1YmJsZXMgc21vb3RobHkhXG4gICAgZkN0eC5nbG9iYWxDb21wb3NpdGVPcGVyYXRpb24gPSAnZGVzdGluYXRpb24tb3V0JztcblxuICAgIGZvciAoY29uc3QgdGlsZSBvZiBzaW0udGlsZXMpIHtcbiAgICAgIGNvbnN0IGNsZWFyZWQgPSAxIC0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdGlsZS5uZXV0cmFsSCAvIHRpbGUuaW5pdGlhbE5ldXRyYWxIKSk7XG4gICAgICBpZiAoY2xlYXJlZCA8PSAwLjA0KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGN4ID0gKGd2LnggKyAodGlsZS5jb2wgKyAwLjUpICogZ3YudGlsZVNpemUpICogc3g7XG4gICAgICBjb25zdCBjeSA9IChndi55ICsgKHRpbGUucm93ICsgMC41KSAqIGd2LnRpbGVTaXplKSAqIHN5O1xuICAgICAgY29uc3QgcmFkID0gZ3YudGlsZVNpemUgKiAoMC43MiArIGNsZWFyZWQgKiAwLjQyKSAqIHN4O1xuICAgICAgY29uc3QgZyA9IGZDdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCByYWQgKiAwLjEsIGN4LCBjeSwgcmFkKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDAsIDAsIDAsICR7TWF0aC5taW4oMSwgY2xlYXJlZCAqIDEuMTUpLnRvRml4ZWQoMyl9KWApO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMC43LCBgcmdiYSgwLCAwLCAwLCAkeyhjbGVhcmVkICogMC43MikudG9GaXhlZCgzKX0pYCk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLCAwLCAwLCAwKScpO1xuICAgICAgZkN0eC5maWxsU3R5bGUgPSBnO1xuICAgICAgZkN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZDdHguYXJjKGN4LCBjeSwgcmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBmQ3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IHNyYyBvZiBzaW0uc291cmNlcykge1xuICAgICAgY29uc3QgY3ggPSAoZ3YueCArIChzcmMuY29sICsgMC41KSAqIGd2LnRpbGVTaXplKSAqIHN4O1xuICAgICAgY29uc3QgY3kgPSAoZ3YueSArIChzcmMucm93ICsgMC41KSAqIGd2LnRpbGVTaXplKSAqIHN5O1xuICAgICAgY29uc3QgcmFkID0gc3JjLmN1cnJlbnRSYWRpdXMgKiBndi50aWxlU2l6ZSAqIHN4O1xuICAgICAgY29uc3QgZyA9IGZDdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY3gsIGN5LCByYWQgKiAwLjEsIGN4LCBjeSwgcmFkKTtcbiAgICAgIGcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDAsMCwwLDAuOTYpJyk7XG4gICAgICBnLmFkZENvbG9yU3RvcCgwLjY1LCAncmdiYSgwLDAsMCwwLjY4KScpO1xuICAgICAgZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwwLDAsMCknKTtcbiAgICAgIGZDdHguZmlsbFN0eWxlID0gZztcbiAgICAgIGZDdHguYmVnaW5QYXRoKCk7XG4gICAgICBmQ3R4LmFyYyhjeCwgY3ksIHJhZCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgZkN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgZkN0eC5yZXN0b3JlKCk7XG4gICAgY3R4LmRyYXdJbWFnZSh0aGlzLmZvZ0NhbnZhcywgMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QnViYmxlUmltc0FuZEJyaWRnZXMoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc291cmNlczogTGlnaHRTb3VyY2VbXSxcbiAgICB0aW1lOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZ3YgPSB0aGlzLmdyaWRWaWV3O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4Lmdsb2JhbENvbXBvc2l0ZU9wZXJhdGlvbiA9ICdsaWdodGVyJztcblxuICAgIC8vIEx1bWlub3VzIHNhcHBoaXJlLWN5YW4gaW9uaXphdGlvbiBidWJibGUgaGFsb3NcbiAgICBmb3IgKGNvbnN0IHNyYyBvZiBzb3VyY2VzKSB7XG4gICAgICBjb25zdCBjeCA9IGd2LnggKyAoc3JjLmNvbCArIDAuNSkgKiBndi50aWxlU2l6ZTtcbiAgICAgIGNvbnN0IGN5ID0gZ3YueSArIChzcmMucm93ICsgMC41KSAqIGd2LnRpbGVTaXplO1xuICAgICAgY29uc3QgcmFkID0gc3JjLmN1cnJlbnRSYWRpdXMgKiBndi50aWxlU2l6ZTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHRpbWUgKiAyLjIgKyBzcmMuaWQpICogMC4wMjU7XG5cbiAgICAgIGNvbnN0IGlubmVyR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgY3ksIHJhZCAqIDAuNTUsIGN4LCBjeSwgcmFkICogcHVsc2UpO1xuICAgICAgaWYgKHNyYy50eXBlID09PSAncXVhc2FyJykge1xuICAgICAgICBpbm5lckdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDEzMCwgOTUsIDI1NSwgMCknKTtcbiAgICAgICAgaW5uZXJHcmFkLmFkZENvbG9yU3RvcCgwLjgyLCAncmdiYSgxMjAsIDE2MCwgMjU1LCAwLjEyKScpO1xuICAgICAgICBpbm5lckdyYWQuYWRkQ29sb3JTdG9wKDAuOTUsICdyZ2JhKDE2NSwgMTMwLCAyNTUsIDAuMzQpJyk7XG4gICAgICAgIGlubmVyR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoODAsIDIxMCwgMjU1LCAwKScpO1xuICAgICAgfSBlbHNlIGlmIChzcmMudHlwZSA9PT0gJ2R3YXJmJykge1xuICAgICAgICBpbm5lckdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDQwLCAxNDAsIDI1NSwgMCknKTtcbiAgICAgICAgaW5uZXJHcmFkLmFkZENvbG9yU3RvcCgwLjgyLCAncmdiYSg1NiwgMTc1LCAyNTUsIDAuMTEpJyk7XG4gICAgICAgIGlubmVyR3JhZC5hZGRDb2xvclN0b3AoMC45NSwgJ3JnYmEoODIsIDIxNCwgMjU1LCAwLjMwKScpO1xuICAgICAgICBpbm5lckdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDQwLCAxNDAsIDI1NSwgMCknKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGlubmVyR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNTUsIDIxNSwgMjU1LCAwKScpO1xuICAgICAgICBpbm5lckdyYWQuYWRkQ29sb3JTdG9wKDAuOCwgJ3JnYmEoNzIsIDIyNCwgMjU1LCAwLjEyKScpO1xuICAgICAgICBpbm5lckdyYWQuYWRkQ29sb3JTdG9wKDAuOTUsICdyZ2JhKDEyMCwgMjQwLCAyNTUsIDAuMzIpJyk7XG4gICAgICAgIGlubmVyR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNTUsIDIxNSwgMjU1LCAwKScpO1xuICAgICAgfVxuXG4gICAgICBjdHguZmlsbFN0eWxlID0gaW5uZXJHcmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIHJhZCAqIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBDcmlzcCB0aGluIGdsb3dpbmcgdmVjdG9yIHJpbmdcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9XG4gICAgICAgIHNyYy50eXBlID09PSAncXVhc2FyJ1xuICAgICAgICAgID8gJ3JnYmEoMTgyLCAxNDgsIDI1NSwgMC40NSknXG4gICAgICAgICAgOiBzcmMudHlwZSA9PT0gJ2R3YXJmJ1xuICAgICAgICAgICAgPyAncmdiYSg5MiwgMTg1LCAyNTUsIDAuNDIpJ1xuICAgICAgICAgICAgOiAncmdiYSgxMDUsIDIzMiwgMjU1LCAwLjQ4KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIHJhZCAqIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gUGVyY29sYXRpb24gZW5lcmd5IGJyaWRnZXMgYmV0d2VlbiBtZXJnZWQgYnViYmxlc1xuICAgIGZvciAoY29uc3QgYSBvZiBzb3VyY2VzKSB7XG4gICAgICBmb3IgKGNvbnN0IGJJZCBvZiBhLm1lcmdlZFdpdGgpIHtcbiAgICAgICAgaWYgKGJJZCA8PSBhLmlkKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgYiA9IHNvdXJjZXMuZmluZCgocykgPT4gcy5pZCA9PT0gYklkKTtcbiAgICAgICAgaWYgKCFiKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgYXggPSBndi54ICsgKGEuY29sICsgMC41KSAqIGd2LnRpbGVTaXplO1xuICAgICAgICBjb25zdCBheSA9IGd2LnkgKyAoYS5yb3cgKyAwLjUpICogZ3YudGlsZVNpemU7XG4gICAgICAgIGNvbnN0IGJ4ID0gZ3YueCArIChiLmNvbCArIDAuNSkgKiBndi50aWxlU2l6ZTtcbiAgICAgICAgY29uc3QgYnkgPSBndi55ICsgKGIucm93ICsgMC41KSAqIGd2LnRpbGVTaXplO1xuXG4gICAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoYXgsIGF5LCBieCwgYnkpO1xuICAgICAgICBnLmFkZENvbG9yU3RvcCgwLCAncmdiYSg5NiwgMjMwLCAyNTUsIDAuMTgpJyk7XG4gICAgICAgIGcuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoMTUwLCAyNDUsIDI1NSwgMC4zOCknKTtcbiAgICAgICAgZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoOTYsIDIzMCwgMjU1LCAwLjE4KScpO1xuXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzYsIDZdKTtcbiAgICAgICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXRpbWUgKiAxODtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKGF4LCBheSk7XG4gICAgICAgIGN0eC5saW5lVG8oYngsIGJ5KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdHcmlkT3ZlcmxheShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc2ltOiBSZWlvbml6YXRpb25TaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgZ3YgPSB0aGlzLmdyaWRWaWV3O1xuXG4gICAgLy8gT3V0ZXIgc2VjdG9yIGZyYW1lXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTEwLCAxOTUsIDI1NSwgMC4yOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZVJlY3QoZ3YueCAtIDEsIGd2LnkgLSAxLCBndi53aWR0aCArIDIsIGd2LmhlaWdodCArIDIpO1xuXG4gICAgLy8gU3VidGxlIGNvc21pYyBncmlkIGhhaXJsaW5lc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDExMCwgMTk1LCAyNTUsIDAuMTEpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgYyA9IDE7IGMgPCBzaW0uc2VjdG9yLmNvbHM7IGMrKykge1xuICAgICAgY29uc3QgeCA9IGd2LnggKyBjICogZ3YudGlsZVNpemUgKyAwLjU7XG4gICAgICBjdHgubW92ZVRvKHgsIGd2LnkpO1xuICAgICAgY3R4LmxpbmVUbyh4LCBndi55ICsgZ3YuaGVpZ2h0KTtcbiAgICB9XG4gICAgZm9yIChsZXQgciA9IDE7IHIgPCBzaW0uc2VjdG9yLnJvd3M7IHIrKykge1xuICAgICAgY29uc3QgeSA9IGd2LnkgKyByICogZ3YudGlsZVNpemUgKyAwLjU7XG4gICAgICBjdHgubW92ZVRvKGd2LngsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhndi54ICsgZ3Yud2lkdGgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBUZXJyYWluIGluZGljYXRvcnM6IERlbnNlIEh5ZHJvZ2VuIENsb3VkcyAmIFByaW1vcmRpYWwgR2FzIEZpbGFtZW50c1xuICAgIGZvciAoY29uc3QgdGlsZSBvZiBzaW0udGlsZXMpIHtcbiAgICAgIGNvbnN0IGN4ID0gZ3YueCArICh0aWxlLmNvbCArIDAuNSkgKiBndi50aWxlU2l6ZTtcbiAgICAgIGNvbnN0IGN5ID0gZ3YueSArICh0aWxlLnJvdyArIDAuNSkgKiBndi50aWxlU2l6ZTtcbiAgICAgIGNvbnN0IGZvZ1JhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdGlsZS5uZXV0cmFsSCAvIHRpbGUuaW5pdGlhbE5ldXRyYWxIKSk7XG5cbiAgICAgIGlmICh0aWxlLnRlcnJhaW4gPT09ICdkZW5zZScgJiYgZm9nUmF0aW8gPiAwLjEyKSB7XG4gICAgICAgIC8vIFN1YnRsZSBzd2lybGluZyB2aW9sZXQtaW5kaWdvIGNsb3VkIHBvY2tldCBpY29uXG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDE1NSwgMTE4LCAyNTUsICR7KDAuNDIgKiBmb2dSYXRpbykudG9GaXhlZCgzKX0pYDtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDkyLCA2MiwgMTg1LCAkeygwLjIyICogZm9nUmF0aW8pLnRvRml4ZWQoMyl9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgICAgIGNvbnN0IHIgPSBndi50aWxlU2l6ZSAqIDAuMjg7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhjeCAtIHIgKiAwLjMsIGN5LCByICogMC43MiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguYXJjKGN4ICsgciAqIDAuMzIsIGN5ICsgciAqIDAuMSwgciAqIDAuNjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmFyYyhjeCwgY3kgLSByICogMC4yNSwgciAqIDAuNjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfSBlbHNlIGlmICh0aWxlLnRlcnJhaW4gPT09ICdmaWxhbWVudCcgJiYgdGlsZS5zb3VyY2VJZCA9PT0gbnVsbCkge1xuICAgICAgICAvLyBEZWxpY2F0ZSBnbG93aW5nIHRlYWwtZ29sZCBkaWFtb25kIG1hcmtlciBpbmRpY2F0aW5nICszNSUgRW5lcmd5IHlpZWxkXG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbihzaW0udGltZSAqIDIuNSArIHRpbGUuY29sICsgdGlsZS5yb3cpO1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgxMTIsIDI0NSwgMjAwLCAkeygwLjU1ICogcHVsc2UpLnRvRml4ZWQoMyl9KWA7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxMTIsIDI0NSwgMjAwLCAkeygwLjE4ICogcHVsc2UpLnRvRml4ZWQoMyl9KWA7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI1O1xuICAgICAgICBjb25zdCByID0gZ3YudGlsZVNpemUgKiAwLjE3O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oY3gsIGN5IC0gcik7XG4gICAgICAgIGN0eC5saW5lVG8oY3ggKyByLCBjeSk7XG4gICAgICAgIGN0eC5saW5lVG8oY3gsIGN5ICsgcik7XG4gICAgICAgIGN0eC5saW5lVG8oY3ggLSByLCBjeSk7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFR1dG9yaWFsIHRhcmdldCBwdWxzaW5nIGJlYWNvblxuICAgIGlmIChzaW0udHV0b3JpYWxBY3RpdmUgJiYgKHNpbS50dXRvcmlhbFN0ZXAgPT09IDAgfHwgc2ltLnR1dG9yaWFsU3RlcCA9PT0gMSkpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHNpbS50dXRvcmlhbFRhcmdldHNbc2ltLnR1dG9yaWFsU3RlcF07XG4gICAgICBpZiAodGFyZ2V0KSB7XG4gICAgICAgIGNvbnN0IHR4ID0gZ3YueCArIHRhcmdldC5jb2wgKiBndi50aWxlU2l6ZTtcbiAgICAgICAgY29uc3QgdHkgPSBndi55ICsgdGFyZ2V0LnJvdyAqIGd2LnRpbGVTaXplO1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHNpbS50aW1lICogNS4yKTtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTAyLCAyNDIsIDI1NSwgJHsoMC42NSArIDAuMzUgKiBwdWxzZSkudG9GaXhlZCgzKX0pYDtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDg2LCAyMjQsIDI1NSwgJHsoMC4xNCArIDAuMTIgKiBwdWxzZSkudG9GaXhlZCgzKX0pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgICAgY3R4LmZpbGxSZWN0KHR4ICsgMiwgdHkgKyAyLCBndi50aWxlU2l6ZSAtIDQsIGd2LnRpbGVTaXplIC0gNCk7XG4gICAgICAgIGN0eC5zdHJva2VSZWN0KHR4ICsgMiwgdHkgKyAyLCBndi50aWxlU2l6ZSAtIDQsIGd2LnRpbGVTaXplIC0gNCk7XG5cbiAgICAgICAgLy8gRXhwYW5kaW5nIHRhcmdldCByaW5nXG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhcbiAgICAgICAgICB0eCArIGd2LnRpbGVTaXplICogMC41LFxuICAgICAgICAgIHR5ICsgZ3YudGlsZVNpemUgKiAwLjUsXG4gICAgICAgICAgZ3YudGlsZVNpemUgKiAoMC4yOCArIHB1bHNlICogMC4xOCksXG4gICAgICAgICAgMCxcbiAgICAgICAgICBNYXRoLlBJICogMlxuICAgICAgICApO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSG92ZXIgcmV0aWNsZSAmIHBsYWNlbWVudCByYWRpdXMgcHJldmlld1xuICAgIGlmICh0aGlzLmhvdmVyZWRUaWxlICYmICFzaW0uc2VjdG9yQ29tcGxldGUpIHtcbiAgICAgIGNvbnN0IHsgY29sLCByb3cgfSA9IHRoaXMuaG92ZXJlZFRpbGU7XG4gICAgICBjb25zdCB0eCA9IGd2LnggKyBjb2wgKiBndi50aWxlU2l6ZTtcbiAgICAgIGNvbnN0IHR5ID0gZ3YueSArIHJvdyAqIGd2LnRpbGVTaXplO1xuICAgICAgY29uc3QgY3ggPSB0eCArIGd2LnRpbGVTaXplICogMC41O1xuICAgICAgY29uc3QgY3kgPSB0eSArIGd2LnRpbGVTaXplICogMC41O1xuXG4gICAgICBpZiAoc2ltLnNlbGVjdGVkVG9vbCA9PT0gJ3NjYW5uZXInKSB7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNzBmNWM4JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5zdHJva2VSZWN0KHR4ICsgMiwgdHkgKyAyLCBndi50aWxlU2l6ZSAtIDQsIGd2LnRpbGVTaXplIC0gNCk7XG4gICAgICAgIC8vIENyb3NzaGFpciB0aWNrc1xuICAgICAgICBjb25zdCB0aWNrID0gZ3YudGlsZVNpemUgKiAwLjE4O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oY3ggLSB0aWNrLCBjeSk7XG4gICAgICAgIGN0eC5saW5lVG8oY3ggKyB0aWNrLCBjeSk7XG4gICAgICAgIGN0eC5tb3ZlVG8oY3gsIGN5IC0gdGljayk7XG4gICAgICAgIGN0eC5saW5lVG8oY3gsIGN5ICsgdGljayk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGNoZWNrID0gc2ltLmNhblBsYWNlKHNpbS5zZWxlY3RlZFRvb2wsIGNvbCwgcm93KTtcbiAgICAgICAgY29uc3Qgc3BlYyA9IFNPVVJDRV9TUEVDU1tzaW0uc2VsZWN0ZWRUb29sXTtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gY2hlY2sub2sgPyBzcGVjLmFjY2VudENvbG9yIDogJ3JnYmEoMjU1LCAxMTAsIDEyNSwgMC44KSc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBjaGVjay5vayA/ICdyZ2JhKDg2LCAyMjQsIDI1NSwgMC4xMiknIDogJ3JnYmEoMjU1LCA5MCwgMTEwLCAwLjEyKSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgICBjdHguZmlsbFJlY3QodHggKyAyLCB0eSArIDIsIGd2LnRpbGVTaXplIC0gNCwgZ3YudGlsZVNpemUgLSA0KTtcbiAgICAgICAgY3R4LnN0cm9rZVJlY3QodHggKyAyLCB0eSArIDIsIGd2LnRpbGVTaXplIC0gNCwgZ3YudGlsZVNpemUgLSA0KTtcblxuICAgICAgICAvLyBQcmV2aWV3IHRhcmdldCBidWJibGUgcmFkaXVzXG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNV0pO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSBjaGVjay5vayA/IDAuNTUgOiAwLjI1O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoY3gsIGN5LCBzcGVjLnRhcmdldFJhZGl1cyAqIGd2LnRpbGVTaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgc3BlY3Ryb21ldGVyIHNjYW5uZWQgdGlsZSBoaWdobGlnaHRcbiAgICBpZiAoc2ltLmxhc3RTY2FuKSB7XG4gICAgICBjb25zdCB0eCA9IGd2LnggKyBzaW0ubGFzdFNjYW4uY29sICogZ3YudGlsZVNpemU7XG4gICAgICBjb25zdCB0eSA9IGd2LnkgKyBzaW0ubGFzdFNjYW4ucm93ICogZ3YudGlsZVNpemU7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTEyLCAyNDUsIDIwMCwgMC44NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgIGN0eC5zdHJva2VSZWN0KHR4ICsgMywgdHkgKyAzLCBndi50aWxlU2l6ZSAtIDYsIGd2LnRpbGVTaXplIC0gNik7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdMaWdodFNvdXJjZShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgc3JjOiBMaWdodFNvdXJjZSwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZ3YgPSB0aGlzLmdyaWRWaWV3O1xuICAgIGNvbnN0IGN4ID0gZ3YueCArIChzcmMuY29sICsgMC41KSAqIGd2LnRpbGVTaXplO1xuICAgIGNvbnN0IGN5ID0gZ3YueSArIChzcmMucm93ICsgMC41KSAqIGd2LnRpbGVTaXplO1xuICAgIGNvbnN0IHMgPSBndi50aWxlU2l6ZTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuXG4gICAgaWYgKHNyYy50eXBlID09PSAncG9wMycpIHtcbiAgICAgIC8vIFBvcHVsYXRpb24gSUlJIFN0YXIgTnVyc2VyeTogcmFkaWFudCBjeWFuLXdoaXRlIGdpYW50IHN0YXIgY2x1c3RlciB3aXRoIDQtcHQgc3Bpa2VzXG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aW1lICogNC4wICsgc3JjLmlkKSAqIDAuMTtcbiAgICAgIGNvbnN0IGdsb3cgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMCwgMCwgMSwgMCwgMCwgcyAqIDAuNDUgKiBwdWxzZSk7XG4gICAgICBnbG93LmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI1NSwgMjU1LCAxKScpO1xuICAgICAgZ2xvdy5hZGRDb2xvclN0b3AoMC4zNSwgJ3JnYmEoMTE4LCAyNDAsIDI1NSwgMC44NSknKTtcbiAgICAgIGdsb3cuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDQwLCAxNjAsIDI1NSwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBnbG93O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBzICogMC40NSAqIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyA0LXBvaW50IGRpZmZyYWN0aW9uIHN0YXIgc3Bpa2VzXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNlOGZiZmYnO1xuICAgICAgY29uc3Qgc3Bpa2UgPSBzICogMC4zNCAqIHB1bHNlO1xuICAgICAgY29uc3QgdGhpY2sgPSBzICogMC4wNTU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIC1zcGlrZSk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh0aGljaywgLXRoaWNrLCBzcGlrZSwgMCk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh0aGljaywgdGhpY2ssIDAsIHNwaWtlKTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKC10aGljaywgdGhpY2ssIC1zcGlrZSwgMCk7XG4gICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygtdGhpY2ssIC10aGljaywgMCwgLXNwaWtlKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIENvbXBhbmlvbiB5b3VuZyBzdGFyc1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmNWNjJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocyAqIDAuMTYsIC1zICogMC4xMywgcyAqIDAuMDQ1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguYXJjKC1zICogMC4xNywgcyAqIDAuMTQsIHMgKiAwLjAzOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2UgaWYgKHNyYy50eXBlID09PSAnZHdhcmYnKSB7XG4gICAgICAvLyBFYXJseSBEd2FyZiBHYWxheHk6IGx1bWlub3VzIHJvdGF0aW5nIHNhcHBoaXJlIHNwaXJhbCBnYWxheHlcbiAgICAgIGNvbnN0IHJvdCA9IHRpbWUgKiAwLjU1ICsgc3JjLmlkO1xuICAgICAgY29uc3QgZ2xvdyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCAxLCAwLCAwLCBzICogMC41KTtcbiAgICAgIGdsb3cuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDIzNSwgMjQ4LCAyNTUsIDAuOTgpJyk7XG4gICAgICBnbG93LmFkZENvbG9yU3RvcCgwLjM1LCAncmdiYSg3MiwgMTYyLCAyNTUsIDAuNzIpJyk7XG4gICAgICBnbG93LmFkZENvbG9yU3RvcCgxLCAncmdiYSgzNSwgOTUsIDI1NSwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBnbG93O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBzICogMC41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHgucm90YXRlKHJvdCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMzAsIDIxNSwgMjU1LCAwLjg1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoMS44LCBzICogMC4wNDUpO1xuICAgICAgZm9yIChsZXQgYXJtID0gMDsgYXJtIDwgMjsgYXJtKyspIHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnJvdGF0ZShhcm0gKiBNYXRoLlBJKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBmb3IgKGxldCB0ID0gMDsgdCA8PSAxMjsgdCsrKSB7XG4gICAgICAgICAgY29uc3QgZnJhYyA9IHQgLyAxMjtcbiAgICAgICAgICBjb25zdCBhbmdsZSA9IGZyYWMgKiAyLjU7XG4gICAgICAgICAgY29uc3QgcmFkID0gZnJhYyAqIHMgKiAwLjM0O1xuICAgICAgICAgIGNvbnN0IHB4ID0gTWF0aC5jb3MoYW5nbGUpICogcmFkO1xuICAgICAgICAgIGNvbnN0IHB5ID0gTWF0aC5zaW4oYW5nbGUpICogcmFkICogMC43ODtcbiAgICAgICAgICBpZiAodCA9PT0gMCkgY3R4Lm1vdmVUbyhweCwgcHkpO1xuICAgICAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgICB9XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cbiAgICAgIC8vIEJyaWdodCBnYWxhY3RpYyBjb3JlXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBzICogMC4wOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gUXVhc2FyIEJlYWNvbjogYmxhemluZyByZWxhdGl2aXN0aWMgVVYgamV0cyArIHZpb2xldC1zYXBwaGlyZSBhY2NyZXRpb24gZGlza1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5yb3RhdGUoc3JjLmpldEFuZ2xlKTtcbiAgICAgIGNvbnN0IGpldExlbiA9IHMgKiAwLjg1O1xuICAgICAgY29uc3QgamV0R3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAtamV0TGVuLCAwLCBqZXRMZW4pO1xuICAgICAgamV0R3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTMwLCAyMzUsIDI1NSwgMCknKTtcbiAgICAgIGpldEdyYWQuYWRkQ29sb3JTdG9wKDAuNDIsICdyZ2JhKDE4MiwgMTQ4LCAyNTUsIDAuODUpJyk7XG4gICAgICBqZXRHcmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDEpJyk7XG4gICAgICBqZXRHcmFkLmFkZENvbG9yU3RvcCgwLjU4LCAncmdiYSgxODIsIDE0OCwgMjU1LCAwLjg1KScpO1xuICAgICAgamV0R3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTMwLCAyMzUsIDI1NSwgMCknKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGpldEdyYWQ7XG4gICAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoMi41LCBzICogMC4wNyk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIC1qZXRMZW4pO1xuICAgICAgY3R4LmxpbmVUbygwLCBqZXRMZW4pO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBUaWx0ZWQgZ2xvd2luZyBhY2NyZXRpb24gcmluZ1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTI4LCAyMzIsIDI1NSwgMC45MiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDIsIHMgKiAwLjA1NSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguZWxsaXBzZSgwLCAwLCBzICogMC4yOCwgcyAqIDAuMTEsIDAsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gRGFyayBldmVudCBob3Jpem9uIGNvcmUgd2l0aCB3aGl0ZSBwaG90b24gcmluZ1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMTIwODI2JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgcyAqIDAuMDg1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Zsb2F0aW5nRlgoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpbTogUmVpb25pemF0aW9uU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IGd2ID0gdGhpcy5ncmlkVmlldztcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzcwMCAxM3B4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBmb3IgKGNvbnN0IGZ4IG9mIHNpbS5mbG9hdGluZ0Z4KSB7XG4gICAgICBjb25zdCBwcm9ncmVzcyA9IGZ4LmFnZSAvIGZ4LmR1cmF0aW9uO1xuICAgICAgY29uc3QgYWxwaGEgPSBwcm9ncmVzcyA8IDAuMiA/IHByb2dyZXNzIC8gMC4yIDogTWF0aC5tYXgoMCwgMSAtIChwcm9ncmVzcyAtIDAuMikgLyAwLjgpO1xuICAgICAgY29uc3QgcHggPSBndi54ICsgZngueCAqIGd2LnRpbGVTaXplO1xuICAgICAgY29uc3QgcHkgPSBndi55ICsgZngueSAqIGd2LnRpbGVTaXplIC0gcHJvZ3Jlc3MgKiAyODtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDQsIDksIDI0LCAwLjgyKSc7XG4gICAgICBjdHguZmlsbFRleHQoZngudGV4dCwgcHggKyAxLCBweSArIDEpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGZ4LmNvbG9yO1xuICAgICAgY3R4LmZpbGxUZXh0KGZ4LnRleHQsIHB4LCBweSk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBTRUNUT1JTLCBTT1VSQ0VfU1BFQ1MgfSBmcm9tICcuL2NvbnRlbnQnO1xuaW1wb3J0IHR5cGUge1xuICBGbG9hdGluZ0ZYLFxuICBMaWdodFNvdXJjZSxcbiAgU2NhblJlYWRpbmcsXG4gIFNlY3RvckNvbmZpZyxcbiAgU291cmNlVHlwZSxcbiAgVGlsZURhdGEsXG4gIFRvb2xJZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIG11bGJlcnJ5MzIoc2VlZDogbnVtYmVyKTogKCkgPT4gbnVtYmVyIHtcbiAgbGV0IGEgPSBzZWVkID4+PiAwO1xuICByZXR1cm4gKCkgPT4ge1xuICAgIGEgfD0gMDtcbiAgICBhID0gKGEgKyAweDZkMmI3OWY1KSB8IDA7XG4gICAgbGV0IHQgPSBNYXRoLmltdWwoYSBeIChhID4+PiAxNSksIDEgfCBhKTtcbiAgICB0ID0gKHQgKyBNYXRoLmltdWwodCBeICh0ID4+PiA3KSwgNjEgfCB0KSkgXiB0O1xuICAgIHJldHVybiAoKHQgXiAodCA+Pj4gMTQpKSA+Pj4gMCkgLyA0Mjk0OTY3Mjk2O1xuICB9O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNpbXVsYXRpb25DYWxsYmFja3Mge1xuICBvbkNvbmNlcHRUcmlnZ2VyPzogKGNvbmNlcHRJZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvbk9ic2VydmF0aW9uVW5sb2NrPzogKG9ic0lkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uQnViYmxlTWVyZ2U/OiAoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKSA9PiB2b2lkO1xuICBvblNvdXJjZVVubG9jaz86ICh0eXBlOiBTb3VyY2VUeXBlKSA9PiB2b2lkO1xuICBvblNlY3RvckNvbXBsZXRlPzogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbEFkdmFuY2U/OiAobmV3U3RlcDogbnVtYmVyKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgUmVpb25pemF0aW9uU2ltdWxhdGlvbiB7XG4gIHB1YmxpYyBzZWN0b3I6IFNlY3RvckNvbmZpZyA9IFNFQ1RPUlNbMF07XG4gIHB1YmxpYyB0aWxlczogVGlsZURhdGFbXSA9IFtdO1xuICBwdWJsaWMgc291cmNlczogTGlnaHRTb3VyY2VbXSA9IFtdO1xuICBwdWJsaWMgZmxvYXRpbmdGeDogRmxvYXRpbmdGWFtdID0gW107XG5cbiAgcHVibGljIGVuZXJneSA9IDc1O1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgdHJhbnNwYXJlbmN5ID0gMDsgLy8gMC4uMTAwXG4gIHB1YmxpYyBlcG9jaE15ciA9IDE1MDsgLy8gMTUwTSAtPiAxMDAwTSB5cnNcbiAgcHVibGljIHJlZHNoaWZ0ID0gMjU7IC8vIHogXHUyMjQ4IDI1IC0+IDUuNVxuICBwdWJsaWMgc2VsZWN0ZWRUb29sOiBUb29sSWQgPSAncG9wMyc7XG4gIHB1YmxpYyB1bmxvY2tlZFNvdXJjZXM6IFNldDxTb3VyY2VUeXBlPiA9IG5ldyBTZXQoWydwb3AzJ10pO1xuICBwdWJsaWMgc2VjdG9yQ29tcGxldGUgPSBmYWxzZTtcbiAgcHVibGljIHRpbWUgPSAwO1xuXG4gIC8vIFR1dG9yaWFsIHN0YXRlXG4gIHB1YmxpYyB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwdWJsaWMgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHVibGljIHR1dG9yaWFsVGFyZ2V0czogQXJyYXk8eyBjb2w6IG51bWJlcjsgcm93OiBudW1iZXIgfT4gPSBbXG4gICAgeyBjb2w6IDMsIHJvdzogMyB9LFxuICAgIHsgY29sOiA1LCByb3c6IDMgfSxcbiAgXTtcblxuICAvLyBUZWxlbWV0cnkgJiB0cmFja2luZ1xuICBwdWJsaWMgbGFzdFNjYW46IFNjYW5SZWFkaW5nIHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBzY2FubmVkVGVycmFpbkJvbnVzOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQoKTtcbiAgcHVibGljIG1lcmdlQ291bnQgPSAwO1xuICBwcml2YXRlIG5leHRTb3VyY2VJZCA9IDE7XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQoKTtcbiAgcHJpdmF0ZSB1bmxvY2tlZE9ic2VydmF0aW9uczogU2V0PHN0cmluZz4gPSBuZXcgU2V0KCk7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTaW11bGF0aW9uQ2FsbGJhY2tzO1xuXG4gIC8vIEFtYmllbnQgdGl0bGUtc2NyZWVuIHNpbXVsYXRpb24gc291cmNlc1xuICBwdWJsaWMgYW1iaWVudFNvdXJjZXM6IExpZ2h0U291cmNlW10gPSBbXTtcbiAgcHJpdmF0ZSBhbWJpZW50VGltZXIgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogU2ltdWxhdGlvbkNhbGxiYWNrcyA9IHt9KSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5pbml0QW1iaWVudERlbW8oKTtcbiAgICB0aGlzLmxvYWRTZWN0b3IoMCwgZmFsc2UpO1xuICB9XG5cbiAgcHVibGljIGh5ZHJhdGVQcm9ncmVzcyhzZWVuQ29uY2VwdHM6IHN0cmluZ1tdLCB1bmxvY2tlZE9ic2VydmF0aW9uczogc3RyaW5nW10pOiB2b2lkIHtcbiAgICB0aGlzLnNlZW5Db25jZXB0cyA9IG5ldyBTZXQoc2VlbkNvbmNlcHRzKTtcbiAgICB0aGlzLnVubG9ja2VkT2JzZXJ2YXRpb25zID0gbmV3IFNldCh1bmxvY2tlZE9ic2VydmF0aW9ucyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U2VlbkNvbmNlcHRzKCk6IHN0cmluZ1tdIHtcbiAgICByZXR1cm4gQXJyYXkuZnJvbSh0aGlzLnNlZW5Db25jZXB0cyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0VW5sb2NrZWRPYnNlcnZhdGlvbnMoKTogc3RyaW5nW10ge1xuICAgIHJldHVybiBBcnJheS5mcm9tKHRoaXMudW5sb2NrZWRPYnNlcnZhdGlvbnMpO1xuICB9XG5cbiAgcHVibGljIGluaXRBbWJpZW50RGVtbygpOiB2b2lkIHtcbiAgICB0aGlzLmFtYmllbnRTb3VyY2VzID0gW1xuICAgICAge1xuICAgICAgICBpZDogMSxcbiAgICAgICAgdHlwZTogJ3BvcDMnLFxuICAgICAgICBjb2w6IDEuMixcbiAgICAgICAgcm93OiAxLjQsXG4gICAgICAgIGFnZTogMyxcbiAgICAgICAgY3VycmVudFJhZGl1czogMi4zLFxuICAgICAgICB0YXJnZXRSYWRpdXM6IDIuNixcbiAgICAgICAgZW5lcmd5UmF0ZTogMCxcbiAgICAgICAgdXZQb3dlcjogMC40LFxuICAgICAgICBqZXRBbmdsZTogMC42LFxuICAgICAgICBtZXJnZWRXaXRoOiBbMl0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogMixcbiAgICAgICAgdHlwZTogJ2R3YXJmJyxcbiAgICAgICAgY29sOiA4LjQsXG4gICAgICAgIHJvdzogNS4yLFxuICAgICAgICBhZ2U6IDYsXG4gICAgICAgIGN1cnJlbnRSYWRpdXM6IDMuMCxcbiAgICAgICAgdGFyZ2V0UmFkaXVzOiAzLjQsXG4gICAgICAgIGVuZXJneVJhdGU6IDAsXG4gICAgICAgIHV2UG93ZXI6IDAuNSxcbiAgICAgICAgamV0QW5nbGU6IDEuNCxcbiAgICAgICAgbWVyZ2VkV2l0aDogWzEsIDNdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6IDMsXG4gICAgICAgIHR5cGU6ICdxdWFzYXInLFxuICAgICAgICBjb2w6IDguNixcbiAgICAgICAgcm93OiAxLjUsXG4gICAgICAgIGFnZTogNCxcbiAgICAgICAgY3VycmVudFJhZGl1czogMi44LFxuICAgICAgICB0YXJnZXRSYWRpdXM6IDMuNixcbiAgICAgICAgZW5lcmd5UmF0ZTogMCxcbiAgICAgICAgdXZQb3dlcjogMC43LFxuICAgICAgICBqZXRBbmdsZTogMC44NSxcbiAgICAgICAgbWVyZ2VkV2l0aDogWzJdLFxuICAgICAgfSxcbiAgICBdO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUFtYmllbnQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcbiAgICB0aGlzLmFtYmllbnRUaW1lciArPSBkdDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuYW1iaWVudFNvdXJjZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLmFtYmllbnRTb3VyY2VzW2ldO1xuICAgICAgcy5hZ2UgKz0gZHQ7XG4gICAgICBzLmpldEFuZ2xlICs9IGR0ICogMC4yNTtcbiAgICAgIGNvbnN0IHB1bHNlID0gTWF0aC5zaW4odGhpcy5hbWJpZW50VGltZXIgKiAwLjcgKyBpICogMi4xKSAqIDAuMzU7XG4gICAgICBzLmN1cnJlbnRSYWRpdXMgPSBNYXRoLm1heCgxLjQsIHMudGFyZ2V0UmFkaXVzICogMC44MiArIHB1bHNlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgbG9hZFNlY3RvcihzZWN0b3JJbmRleDogbnVtYmVyLCBzdGFydFR1dG9yaWFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZUlkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKFNFQ1RPUlMubGVuZ3RoIC0gMSwgc2VjdG9ySW5kZXgpKTtcbiAgICB0aGlzLnNlY3RvciA9IFNFQ1RPUlNbc2FmZUlkeF07XG4gICAgdGhpcy50aWxlcyA9IFtdO1xuICAgIHRoaXMuc291cmNlcyA9IFtdO1xuICAgIHRoaXMuZmxvYXRpbmdGeCA9IFtdO1xuICAgIHRoaXMuZW5lcmd5ID0gdGhpcy5zZWN0b3Iuc3RhcnRpbmdFbmVyZ3k7XG4gICAgdGhpcy50cmFuc3BhcmVuY3kgPSAwO1xuICAgIHRoaXMuZXBvY2hNeXIgPSAxNTA7XG4gICAgdGhpcy5yZWRzaGlmdCA9IDI1O1xuICAgIHRoaXMuc2VjdG9yQ29tcGxldGUgPSBmYWxzZTtcbiAgICB0aGlzLmxhc3RTY2FuID0gbnVsbDtcbiAgICB0aGlzLnNjYW5uZWRUZXJyYWluQm9udXMuY2xlYXIoKTtcbiAgICB0aGlzLm1lcmdlQ291bnQgPSAwO1xuICAgIHRoaXMubmV4dFNvdXJjZUlkID0gMTtcbiAgICB0aGlzLnNlbGVjdGVkVG9vbCA9ICdwb3AzJztcblxuICAgIHRoaXMudW5sb2NrZWRTb3VyY2VzID0gdGhpcy5zZWN0b3IudW5sb2NrQWxsQXRTdGFydFxuICAgICAgPyBuZXcgU2V0KFsncG9wMycsICdkd2FyZicsICdxdWFzYXInXSlcbiAgICAgIDogbmV3IFNldChbJ3BvcDMnXSk7XG5cbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gc3RhcnRUdXRvcmlhbCAmJiBzYWZlSWR4ID09PSAwO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLnR1dG9yaWFsVGFyZ2V0cyA9IFtcbiAgICAgIHsgY29sOiBNYXRoLmZsb29yKHRoaXMuc2VjdG9yLmNvbHMgKiAwLjMyKSwgcm93OiBNYXRoLmZsb29yKHRoaXMuc2VjdG9yLnJvd3MgKiAwLjUpIH0sXG4gICAgICB7IGNvbDogTWF0aC5mbG9vcih0aGlzLnNlY3Rvci5jb2xzICogMC41MiksIHJvdzogTWF0aC5mbG9vcih0aGlzLnNlY3Rvci5yb3dzICogMC41KSB9LFxuICAgIF07XG5cbiAgICBjb25zdCBybmcgPSBtdWxiZXJyeTMyKHRoaXMuc2VjdG9yLnNlZWQpO1xuICAgIGNvbnN0IHRvdGFsID0gdGhpcy5zZWN0b3IuY29scyAqIHRoaXMuc2VjdG9yLnJvd3M7XG5cbiAgICBmb3IgKGxldCByb3cgPSAwOyByb3cgPCB0aGlzLnNlY3Rvci5yb3dzOyByb3crKykge1xuICAgICAgZm9yIChsZXQgY29sID0gMDsgY29sIDwgdGhpcy5zZWN0b3IuY29sczsgY29sKyspIHtcbiAgICAgICAgY29uc3QgYmFzZUZvZyA9IDAuOCArIHJuZygpICogMC4yMjtcbiAgICAgICAgdGhpcy50aWxlcy5wdXNoKHtcbiAgICAgICAgICBjb2wsXG4gICAgICAgICAgcm93LFxuICAgICAgICAgIHRlcnJhaW46ICdub3JtYWwnLFxuICAgICAgICAgIGluaXRpYWxOZXV0cmFsSDogYmFzZUZvZyxcbiAgICAgICAgICBuZXV0cmFsSDogYmFzZUZvZyxcbiAgICAgICAgICB1dkZsdXg6IDAsXG4gICAgICAgICAgb3ZlcmxhcENvdW50OiAwLFxuICAgICAgICAgIHNjYW5uZWQ6IGZhbHNlLFxuICAgICAgICAgIHNvdXJjZUlkOiBudWxsLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSZXNlcnZlIHR1dG9yaWFsIHRpbGVzIGFzIG5vcm1hbCBzbyBvbmJvYXJkaW5nIGlzIGNyaXNwIGFuZCBwcmVkaWN0YWJsZVxuICAgIGNvbnN0IGlzUmVzZXJ2ZWQgPSAoYzogbnVtYmVyLCByOiBudW1iZXIpOiBib29sZWFuID0+XG4gICAgICB0aGlzLnR1dG9yaWFsVGFyZ2V0cy5zb21lKCh0KSA9PiB0LmNvbCA9PT0gYyAmJiB0LnJvdyA9PT0gcik7XG5cbiAgICAvLyBQbGFjZSBkZW5zZSBuZXV0cmFsIGh5ZHJvZ2VuIGNsb3Vkc1xuICAgIGxldCBwbGFjZWREZW5zZSA9IDA7XG4gICAgbGV0IGd1YXJkID0gMDtcbiAgICB3aGlsZSAocGxhY2VkRGVuc2UgPCB0aGlzLnNlY3Rvci5kZW5zZUNvdW50ICYmIGd1YXJkIDwgMjAwKSB7XG4gICAgICBndWFyZCsrO1xuICAgICAgY29uc3QgaWR4ID0gTWF0aC5mbG9vcihybmcoKSAqIHRvdGFsKTtcbiAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLnRpbGVzW2lkeF07XG4gICAgICBpZiAodGlsZS50ZXJyYWluICE9PSAnbm9ybWFsJyB8fCBpc1Jlc2VydmVkKHRpbGUuY29sLCB0aWxlLnJvdykpIGNvbnRpbnVlO1xuICAgICAgdGlsZS50ZXJyYWluID0gJ2RlbnNlJztcbiAgICAgIHRpbGUuaW5pdGlhbE5ldXRyYWxIID0gMS4zNSArIHJuZygpICogMC4yNTtcbiAgICAgIHRpbGUubmV1dHJhbEggPSB0aWxlLmluaXRpYWxOZXV0cmFsSDtcbiAgICAgIHBsYWNlZERlbnNlKys7XG4gICAgfVxuXG4gICAgLy8gUGxhY2UgcHJpbW9yZGlhbCBnYXMgZmlsYW1lbnRzIChib251cyBlbmVyZ3kgd2hlbiBpbGx1bWluYXRlZClcbiAgICBsZXQgcGxhY2VkRmlsID0gMDtcbiAgICBndWFyZCA9IDA7XG4gICAgd2hpbGUgKHBsYWNlZEZpbCA8IHRoaXMuc2VjdG9yLmZpbGFtZW50Q291bnQgJiYgZ3VhcmQgPCAyMDApIHtcbiAgICAgIGd1YXJkKys7XG4gICAgICBjb25zdCBpZHggPSBNYXRoLmZsb29yKHJuZygpICogdG90YWwpO1xuICAgICAgY29uc3QgdGlsZSA9IHRoaXMudGlsZXNbaWR4XTtcbiAgICAgIGlmICh0aWxlLnRlcnJhaW4gIT09ICdub3JtYWwnIHx8IGlzUmVzZXJ2ZWQodGlsZS5jb2wsIHRpbGUucm93KSkgY29udGludWU7XG4gICAgICB0aWxlLnRlcnJhaW4gPSAnZmlsYW1lbnQnO1xuICAgICAgdGlsZS5pbml0aWFsTmV1dHJhbEggPSAwLjg1ICsgcm5nKCkgKiAwLjE1O1xuICAgICAgdGlsZS5uZXV0cmFsSCA9IHRpbGUuaW5pdGlhbE5ldXRyYWxIO1xuICAgICAgcGxhY2VkRmlsKys7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFRpbGUoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogVGlsZURhdGEgfCBudWxsIHtcbiAgICBpZiAoY29sIDwgMCB8fCByb3cgPCAwIHx8IGNvbCA+PSB0aGlzLnNlY3Rvci5jb2xzIHx8IHJvdyA+PSB0aGlzLnNlY3Rvci5yb3dzKSB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gICAgcmV0dXJuIHRoaXMudGlsZXNbcm93ICogdGhpcy5zZWN0b3IuY29scyArIGNvbF0gPz8gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyBjYW5QbGFjZSh0eXBlOiBTb3VyY2VUeXBlLCBjb2w6IG51bWJlciwgcm93OiBudW1iZXIpOiB7IG9rOiBib29sZWFuOyByZWFzb24/OiBzdHJpbmcgfSB7XG4gICAgaWYgKHRoaXMuc2VjdG9yQ29tcGxldGUpIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiAnU2VjdG9yIGFscmVhZHkgdHJhbnNwYXJlbnQnIH07XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkU291cmNlcy5oYXModHlwZSkpIHtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiBTT1VSQ0VfU1BFQ1NbdHlwZV0udW5sb2NrSGludCB9O1xuICAgIH1cbiAgICBjb25zdCB0aWxlID0gdGhpcy5nZXRUaWxlKGNvbCwgcm93KTtcbiAgICBpZiAoIXRpbGUpIHJldHVybiB7IG9rOiBmYWxzZSwgcmVhc29uOiAnT3V0IG9mIGJvdW5kcycgfTtcbiAgICBpZiAodGlsZS5zb3VyY2VJZCAhPT0gbnVsbCkgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246ICdUaWxlIGFscmVhZHkgb2NjdXBpZWQnIH07XG5cbiAgICBjb25zdCBzcGVjID0gU09VUkNFX1NQRUNTW3R5cGVdO1xuICAgIGlmICh0aGlzLmVuZXJneSA8IHNwZWMuY29zdCkge1xuICAgICAgcmV0dXJuIHsgb2s6IGZhbHNlLCByZWFzb246IGBOZWVkICR7c3BlYy5jb3N0fSBDb3NtaWMgRW5lcmd5YCB9O1xuICAgIH1cbiAgICByZXR1cm4geyBvazogdHJ1ZSB9O1xuICB9XG5cbiAgcHVibGljIHBsYWNlU291cmNlKHR5cGU6IFNvdXJjZVR5cGUsIGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGNoZWNrID0gdGhpcy5jYW5QbGFjZSh0eXBlLCBjb2wsIHJvdyk7XG4gICAgaWYgKCFjaGVjay5vaykgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgdGlsZSA9IHRoaXMuZ2V0VGlsZShjb2wsIHJvdykhO1xuICAgIGNvbnN0IHNwZWMgPSBTT1VSQ0VfU1BFQ1NbdHlwZV07XG4gICAgdGhpcy5lbmVyZ3kgLT0gc3BlYy5jb3N0O1xuXG4gICAgLy8gRmlsYW1lbnQgYm9udXM6ICsyNSUgZW5lcmd5IGdlbmVyYXRpb24gaWYgcGxhY2VkIGRpcmVjdGx5IG9uIGEgcHJpbW9yZGlhbCBnYXMgZmlsYW1lbnRcbiAgICBjb25zdCBmaWxhbWVudE11bHQgPSB0aWxlLnRlcnJhaW4gPT09ICdmaWxhbWVudCcgPyAxLjM1IDogMS4wO1xuXG4gICAgY29uc3Qgc291cmNlOiBMaWdodFNvdXJjZSA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRTb3VyY2VJZCsrLFxuICAgICAgdHlwZSxcbiAgICAgIGNvbCxcbiAgICAgIHJvdyxcbiAgICAgIGFnZTogMCxcbiAgICAgIGN1cnJlbnRSYWRpdXM6IDAuNDUsXG4gICAgICB0YXJnZXRSYWRpdXM6IHNwZWMudGFyZ2V0UmFkaXVzLFxuICAgICAgZW5lcmd5UmF0ZTogc3BlYy5lbmVyZ3lSYXRlICogZmlsYW1lbnRNdWx0LFxuICAgICAgdXZQb3dlcjogc3BlYy51dlBvd2VyLFxuICAgICAgamV0QW5nbGU6IChjb2wgKiAxLjEgKyByb3cgKiAwLjcpICUgTWF0aC5QSSxcbiAgICAgIG1lcmdlZFdpdGg6IFtdLFxuICAgIH07XG5cbiAgICB0aWxlLnNvdXJjZUlkID0gc291cmNlLmlkO1xuICAgIHRoaXMuc291cmNlcy5wdXNoKHNvdXJjZSk7XG4gICAgdGhpcy5zY29yZSArPSBzcGVjLmNvc3QgKiAyO1xuXG4gICAgaWYgKHRpbGUudGVycmFpbiA9PT0gJ2ZpbGFtZW50Jykge1xuICAgICAgdGhpcy5zcGF3bkZYKGNvbCArIDAuNSwgcm93ICsgMC4zLCAnKzM1JSBGaWxhbWVudCBZaWVsZCEnLCAnIzdhZjVmZicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNwYXduRlgoY29sICsgMC41LCByb3cgKyAwLjM1LCBgJHtzcGVjLnNob3J0TmFtZX0gSWduaXRlZGAsIHNwZWMuYWNjZW50Q29sb3IpO1xuICAgIH1cblxuICAgIC8vIFVubG9jayBvYnNlcnZhdGlvbiBsb2dzXG4gICAgaWYgKHR5cGUgPT09ICdwb3AzJykgdGhpcy50cmlnZ2VyT2JzZXJ2YXRpb24oJ29ic19maXJzdF9zdGFyJyk7XG4gICAgaWYgKHR5cGUgPT09ICdkd2FyZicpIHRoaXMudHJpZ2dlck9ic2VydmF0aW9uKCdvYnNfZHdhcmZfZ2FsYXh5Jyk7XG4gICAgaWYgKHR5cGUgPT09ICdxdWFzYXInKSB0aGlzLnRyaWdnZXJPYnNlcnZhdGlvbignb2JzX3F1YXNhcicpO1xuXG4gICAgLy8gRmlyc3Qgc3RhciBjb25jZXB0IHBvcC11cCAoYWZ0ZXIgcGxhY2luZyBmaXJzdCBzdGFyKVxuICAgIGlmICh0aGlzLnNvdXJjZXMubGVuZ3RoID09PSAxKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0KCduZXV0cmFsX2h5ZHJvZ2VuJyk7XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSB0dXRvcmlhbCBzdGVwcyBjbGVhbmx5XG4gICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVHV0b3JpYWxBZHZhbmNlPy4oMSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAxICYmIHRoaXMuc291cmNlcy5sZW5ndGggPj0gMikge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVHV0b3JpYWxBZHZhbmNlPy4oMik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVW5sb2NrIEVhcmx5IER3YXJmIEdhbGF4eSBhZnRlciBwbGFjaW5nIDIgUG9wIElJSSBzdGFyc1xuICAgIGlmICghdGhpcy51bmxvY2tlZFNvdXJjZXMuaGFzKCdkd2FyZicpICYmIHRoaXMuc291cmNlcy5sZW5ndGggPj0gMikge1xuICAgICAgdGhpcy51bmxvY2tTb3VyY2UoJ2R3YXJmJyk7XG4gICAgfVxuXG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgc2NhblRpbGUoY29sOiBudW1iZXIsIHJvdzogbnVtYmVyKTogU2NhblJlYWRpbmcgfCBudWxsIHtcbiAgICBjb25zdCB0aWxlID0gdGhpcy5nZXRUaWxlKGNvbCwgcm93KTtcbiAgICBpZiAoIXRpbGUpIHJldHVybiBudWxsO1xuXG4gICAgY29uc3QgbmV1dHJhbFJhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdGlsZS5uZXV0cmFsSCAvIHRpbGUuaW5pdGlhbE5ldXRyYWxIKSk7XG4gICAgY29uc3QgbmV1dHJhbFBlcmNlbnQgPSBNYXRoLnJvdW5kKG5ldXRyYWxSYXRpbyAqIDEwMCk7XG4gICAgY29uc3QgaW9uaXplZFBlcmNlbnQgPSAxMDAgLSBuZXV0cmFsUGVyY2VudDtcbiAgICBjb25zdCBmbHV4VmFsID0gKHRpbGUudXZGbHV4ICogNC4yKS50b0ZpeGVkKDEpO1xuICAgIGNvbnN0IHNvdXJjZSA9IHRpbGUuc291cmNlSWQgIT09IG51bGxcbiAgICAgID8gdGhpcy5zb3VyY2VzLmZpbmQoKHMpID0+IHMuaWQgPT09IHRpbGUuc291cmNlSWQpPy50eXBlID8/IG51bGxcbiAgICAgIDogbnVsbDtcblxuICAgIGNvbnN0IHJlYWRpbmc6IFNjYW5SZWFkaW5nID0ge1xuICAgICAgY29sLFxuICAgICAgcm93LFxuICAgICAgdGVycmFpbjogdGlsZS50ZXJyYWluLFxuICAgICAgbmV1dHJhbFBlcmNlbnQsXG4gICAgICBpb25pemVkUGVyY2VudCxcbiAgICAgIHV2Rmx1eERpc3BsYXk6IHRpbGUudXZGbHV4ID4gMC4wMiA/IGAke2ZsdXhWYWx9ZTUwIC9zYCA6ICcwLjAgKERhcmspJyxcbiAgICAgIHJlZHNoaWZ0OiBOdW1iZXIodGhpcy5yZWRzaGlmdC50b0ZpeGVkKDEpKSxcbiAgICAgIGVwb2NoTXlyOiBNYXRoLnJvdW5kKHRoaXMuZXBvY2hNeXIpLFxuICAgICAgbHltYW5UcmFuc21pc3Npb246IE1hdGgubWF4KDAuMDQsIDEgLSBuZXV0cmFsUmF0aW8gKiAwLjk0KSxcbiAgICAgIGhhc1NvdXJjZTogc291cmNlLFxuICAgICAgaW5PdmVybGFwOiB0aWxlLm92ZXJsYXBDb3VudCA+PSAyLFxuICAgIH07XG5cbiAgICB0aGlzLmxhc3RTY2FuID0gcmVhZGluZztcbiAgICB0aWxlLnNjYW5uZWQgPSB0cnVlO1xuXG4gICAgLy8gUmV3YXJkIGZpcnN0IHNjYW4gb2YgZWFjaCB0ZXJyYWluIHR5cGUgd2l0aCBhIHJlc2VhcmNoIGdyYW50XG4gICAgY29uc3QgYm9udXNLZXkgPSB0aWxlLm92ZXJsYXBDb3VudCA+PSAyID8gJ292ZXJsYXAnIDogdGlsZS50ZXJyYWluO1xuICAgIGlmICghdGhpcy5zY2FubmVkVGVycmFpbkJvbnVzLmhhcyhib251c0tleSkpIHtcbiAgICAgIHRoaXMuc2Nhbm5lZFRlcnJhaW5Cb251cy5hZGQoYm9udXNLZXkpO1xuICAgICAgdGhpcy5lbmVyZ3kgKz0gMTI7XG4gICAgICB0aGlzLnNjb3JlICs9IDMwO1xuICAgICAgdGhpcy5zcGF3bkZYKGNvbCArIDAuNSwgcm93ICsgMC4yNSwgJysxMiBFbmVyZ3kgKFNjYW4gRGF0YSknLCAnIzcwZjVjOCcpO1xuICAgIH1cblxuICAgIHRoaXMudHJpZ2dlck9ic2VydmF0aW9uKCdvYnNfc3BlY3Ryb21ldGVyJyk7XG4gICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgnc3BlY3Ryb21ldGVyX3JlZHNoaWZ0Jyk7XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25UdXRvcmlhbEFkdmFuY2U/LigzKTtcbiAgICB9XG5cbiAgICByZXR1cm4gcmVhZGluZztcbiAgfVxuXG4gIHB1YmxpYyBza2lwVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChkdCA8PSAwKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgdGhpcy50aW1lICs9IGNsYW1wZWREdDtcblxuICAgIC8vIFVwZGF0ZSBmbG9hdGluZyB0ZXh0IEZYXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmxvYXRpbmdGeC5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy5mbG9hdGluZ0Z4W2ldLmFnZSArPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5mbG9hdGluZ0Z4W2ldLmFnZSA+PSB0aGlzLmZsb2F0aW5nRnhbaV0uZHVyYXRpb24pIHtcbiAgICAgICAgdGhpcy5mbG9hdGluZ0Z4LnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5zZWN0b3JDb21wbGV0ZSkgcmV0dXJuO1xuXG4gICAgLy8gMS4gRXhwYW5kIGJ1YmJsZXMgJiBhY2N1bXVsYXRlIGVuZXJneVxuICAgIGxldCB0b3RhbEVuZXJneVJhdGUgPSB0aGlzLnNlY3Rvci5wYXNzaXZlRW5lcmd5UmF0ZTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zb3VyY2VzKSB7XG4gICAgICBzLmFnZSArPSBjbGFtcGVkRHQ7XG4gICAgICBzLmpldEFuZ2xlICs9IGNsYW1wZWREdCAqIDAuNDU7XG4gICAgICBjb25zdCBzcGVjID0gU09VUkNFX1NQRUNTW3MudHlwZV07XG4gICAgICBpZiAocy5jdXJyZW50UmFkaXVzIDwgcy50YXJnZXRSYWRpdXMpIHtcbiAgICAgICAgcy5jdXJyZW50UmFkaXVzID0gTWF0aC5taW4ocy50YXJnZXRSYWRpdXMsIHMuY3VycmVudFJhZGl1cyArIHNwZWMuZXhwYW5kU3BlZWQgKiBjbGFtcGVkRHQpO1xuICAgICAgfVxuICAgICAgdG90YWxFbmVyZ3lSYXRlICs9IHMuZW5lcmd5UmF0ZTtcbiAgICB9XG4gICAgdGhpcy5lbmVyZ3kgPSBNYXRoLm1pbig5OTksIHRoaXMuZW5lcmd5ICsgdG90YWxFbmVyZ3lSYXRlICogY2xhbXBlZER0KTtcblxuICAgIC8vIDIuIERldGVjdCBidWJibGUgbWVyZ2VzIChwZXJjb2xhdGlvbiEpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNvdXJjZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLnNvdXJjZXNbaV07XG4gICAgICBmb3IgKGxldCBqID0gaSArIDE7IGogPCB0aGlzLnNvdXJjZXMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgY29uc3QgYiA9IHRoaXMuc291cmNlc1tqXTtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoYS5jb2wgLSBiLmNvbCwgYS5yb3cgLSBiLnJvdyk7XG4gICAgICAgIGlmIChkaXN0IDw9IGEuY3VycmVudFJhZGl1cyArIGIuY3VycmVudFJhZGl1cyAtIDAuMTUpIHtcbiAgICAgICAgICBpZiAoIWEubWVyZ2VkV2l0aC5pbmNsdWRlcyhiLmlkKSkge1xuICAgICAgICAgICAgYS5tZXJnZWRXaXRoLnB1c2goYi5pZCk7XG4gICAgICAgICAgICBiLm1lcmdlZFdpdGgucHVzaChhLmlkKTtcbiAgICAgICAgICAgIHRoaXMubWVyZ2VDb3VudCsrO1xuICAgICAgICAgICAgdGhpcy5lbmVyZ3kgKz0gODtcbiAgICAgICAgICAgIHRoaXMuc2NvcmUgKz0gNTA7XG4gICAgICAgICAgICBjb25zdCBtaWRDb2wgPSAoYS5jb2wgKyBiLmNvbCkgKiAwLjUgKyAwLjU7XG4gICAgICAgICAgICBjb25zdCBtaWRSb3cgPSAoYS5yb3cgKyBiLnJvdykgKiAwLjUgKyAwLjU7XG4gICAgICAgICAgICB0aGlzLnNwYXduRlgobWlkQ29sLCBtaWRSb3csICdCdWJibGVzIE1lcmdlZCEgKzQ1JSBVVicsICcjNjZmMGZmJyk7XG4gICAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkJ1YmJsZU1lcmdlPy4obWlkQ29sLCBtaWRSb3cpO1xuICAgICAgICAgICAgdGhpcy50cmlnZ2VyT2JzZXJ2YXRpb24oJ29ic19wZXJjb2xhdGlvbicpO1xuICAgICAgICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgnYnViYmxlX21lcmdlJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gQXBwbHkgVVYgaW9uaXphdGlvbiBmbHV4IHRvIGV2ZXJ5IHRpbGVcbiAgICBsZXQgc3VtSW5pdGlhbCA9IDA7XG4gICAgbGV0IHN1bVJlbWFpbmluZyA9IDA7XG5cbiAgICBmb3IgKGNvbnN0IHRpbGUgb2YgdGhpcy50aWxlcykge1xuICAgICAgbGV0IGZsdXggPSAwO1xuICAgICAgbGV0IGNvdmVyQ291bnQgPSAwO1xuXG4gICAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zb3VyY2VzKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gdGlsZS5jb2wgLSBzLmNvbDtcbiAgICAgICAgY29uc3QgZHkgPSB0aWxlLnJvdyAtIHMucm93O1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuXG4gICAgICAgIGlmIChkaXN0IDw9IHMuY3VycmVudFJhZGl1cykge1xuICAgICAgICAgIGNvdmVyQ291bnQrKztcbiAgICAgICAgICBjb25zdCBmYWxsb2ZmID0gTWF0aC5tYXgoMC4yMiwgMSAtIGRpc3QgLyAocy5jdXJyZW50UmFkaXVzICogMS4xNSkpO1xuICAgICAgICAgIC8vIFBvcCBJSUkgc3RhcnMgZ2V0IGFuIGluaXRpYWwgYnJpZ2h0IGJ1cnN0IGluIHRoZWlyIGZpcnN0IDUgc2Vjb25kc1xuICAgICAgICAgIGNvbnN0IGJ1cnN0ID0gcy50eXBlID09PSAncG9wMycgJiYgcy5hZ2UgPCA1ID8gMS4zNSA6IDEuMDtcbiAgICAgICAgICAvLyBRdWFzYXJzIHBpZXJjZSBkZW5zZSBjbG91ZHMgbXVjaCBtb3JlIGVmZmVjdGl2ZWx5XG4gICAgICAgICAgY29uc3QgZGVuc2VGYWN0b3IgPVxuICAgICAgICAgICAgdGlsZS50ZXJyYWluID09PSAnZGVuc2UnID8gKHMudHlwZSA9PT0gJ3F1YXNhcicgPyAxLjE1IDogMC40NSkgOiAxLjA7XG4gICAgICAgICAgZmx1eCArPSBzLnV2UG93ZXIgKiBmYWxsb2ZmICogYnVyc3QgKiBkZW5zZUZhY3RvcjtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBQZXJjb2xhdGlvbiBzeW5lcmd5IGJvb3N0IHdoZW4gMisgYnViYmxlcyBvdmVybGFwIG9uIGEgdGlsZSFcbiAgICAgIGlmIChjb3ZlckNvdW50ID49IDIpIHtcbiAgICAgICAgZmx1eCAqPSAxLjQ1O1xuICAgICAgfVxuXG4gICAgICB0aWxlLnV2Rmx1eCA9IGZsdXg7XG4gICAgICB0aWxlLm92ZXJsYXBDb3VudCA9IGNvdmVyQ291bnQ7XG5cbiAgICAgIGlmIChmbHV4ID4gMCAmJiB0aWxlLm5ldXRyYWxIID4gMCkge1xuICAgICAgICB0aWxlLm5ldXRyYWxIID0gTWF0aC5tYXgoMCwgdGlsZS5uZXV0cmFsSCAtIGZsdXggKiBjbGFtcGVkRHQpO1xuICAgICAgfVxuXG4gICAgICBzdW1Jbml0aWFsICs9IHRpbGUuaW5pdGlhbE5ldXRyYWxIO1xuICAgICAgc3VtUmVtYWluaW5nICs9IHRpbGUubmV1dHJhbEg7XG4gICAgfVxuXG4gICAgLy8gNC4gQ29tcHV0ZSBVbml2ZXJzZSBUcmFuc3BhcmVuY3kgJSwgQ29zbWljIEVwb2NoLCAmIFJlZHNoaWZ0XG4gICAgY29uc3QgcmF3VHJhbnNwYXJlbmN5ID0gc3VtSW5pdGlhbCA+IDAgPyAoMSAtIHN1bVJlbWFpbmluZyAvIHN1bUluaXRpYWwpICogMTAwIDogMDtcbiAgICB0aGlzLnRyYW5zcGFyZW5jeSA9IHJhd1RyYW5zcGFyZW5jeSA+PSA5OS40ID8gMTAwIDogTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCByYXdUcmFuc3BhcmVuY3kpKTtcblxuICAgIGNvbnN0IGZyYWMgPSB0aGlzLnRyYW5zcGFyZW5jeSAvIDEwMDtcbiAgICB0aGlzLmVwb2NoTXlyID0gMTUwICsgZnJhYyAqIDg1MDsgLy8gMTUwTSAtPiAxMDAwTSB5cnMgKDFCIHlycylcbiAgICB0aGlzLnJlZHNoaWZ0ID0gMjUgLSBmcmFjICogMTkuNTsgLy8gej0yNSAtPiB6PTUuNVxuXG4gICAgLy8gUmVmcmVzaCBsaXZlIHNjYW4gcmVhZGluZyBpZiBvbmUgaXMgYWN0aXZlXG4gICAgaWYgKHRoaXMubGFzdFNjYW4pIHtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLmdldFRpbGUodGhpcy5sYXN0U2Nhbi5jb2wsIHRoaXMubGFzdFNjYW4ucm93KTtcbiAgICAgIGlmICh0KSB7XG4gICAgICAgIGNvbnN0IG5ldXRyYWxSYXRpbyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHQubmV1dHJhbEggLyB0LmluaXRpYWxOZXV0cmFsSCkpO1xuICAgICAgICB0aGlzLmxhc3RTY2FuLm5ldXRyYWxQZXJjZW50ID0gTWF0aC5yb3VuZChuZXV0cmFsUmF0aW8gKiAxMDApO1xuICAgICAgICB0aGlzLmxhc3RTY2FuLmlvbml6ZWRQZXJjZW50ID0gMTAwIC0gdGhpcy5sYXN0U2Nhbi5uZXV0cmFsUGVyY2VudDtcbiAgICAgICAgdGhpcy5sYXN0U2Nhbi51dkZsdXhEaXNwbGF5ID1cbiAgICAgICAgICB0LnV2Rmx1eCA+IDAuMDIgPyBgJHsodC51dkZsdXggKiA0LjIpLnRvRml4ZWQoMSl9ZTUwIC9zYCA6ICcwLjAgKERhcmspJztcbiAgICAgICAgdGhpcy5sYXN0U2Nhbi5yZWRzaGlmdCA9IE51bWJlcih0aGlzLnJlZHNoaWZ0LnRvRml4ZWQoMSkpO1xuICAgICAgICB0aGlzLmxhc3RTY2FuLmVwb2NoTXlyID0gTWF0aC5yb3VuZCh0aGlzLmVwb2NoTXlyKTtcbiAgICAgICAgdGhpcy5sYXN0U2Nhbi5seW1hblRyYW5zbWlzc2lvbiA9IE1hdGgubWF4KDAuMDQsIDEgLSBuZXV0cmFsUmF0aW8gKiAwLjk0KTtcbiAgICAgICAgdGhpcy5sYXN0U2Nhbi5pbk92ZXJsYXAgPSB0Lm92ZXJsYXBDb3VudCA+PSAyO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDUuIFByb2dyZXNzaXZlIHVubG9ja3MgaW4gU2VjdG9yIDFcbiAgICBpZiAoIXRoaXMudW5sb2NrZWRTb3VyY2VzLmhhcygnZHdhcmYnKSAmJiB0aGlzLnRyYW5zcGFyZW5jeSA+PSAxNikge1xuICAgICAgdGhpcy51bmxvY2tTb3VyY2UoJ2R3YXJmJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy51bmxvY2tlZFNvdXJjZXMuaGFzKCdxdWFzYXInKSAmJiB0aGlzLnRyYW5zcGFyZW5jeSA+PSA0NSkge1xuICAgICAgdGhpcy51bmxvY2tTb3VyY2UoJ3F1YXNhcicpO1xuICAgIH1cblxuICAgIC8vIDYuIFZpY3RvcnkgY29uZGl0aW9uXG4gICAgaWYgKHRoaXMudHJhbnNwYXJlbmN5ID49IDEwMCAmJiAhdGhpcy5zZWN0b3JDb21wbGV0ZSkge1xuICAgICAgdGhpcy5zZWN0b3JDb21wbGV0ZSA9IHRydWU7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnNjb3JlICs9IDUwMCArIE1hdGgucm91bmQodGhpcy5lbmVyZ3kgKiAyKTtcbiAgICAgIHRoaXMudHJpZ2dlck9ic2VydmF0aW9uKCdvYnNfdHJhbnNwYXJlbnQnKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2VjdG9yQ29tcGxldGU/LigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdW5sb2NrU291cmNlKHR5cGU6IFNvdXJjZVR5cGUpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja2VkU291cmNlcy5hZGQodHlwZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25Tb3VyY2VVbmxvY2s/Lih0eXBlKTtcbiAgICBpZiAodHlwZSA9PT0gJ2R3YXJmJykge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgnZHdhcmZfZ2FsYXh5Jyk7XG4gICAgfSBlbHNlIGlmICh0eXBlID09PSAncXVhc2FyJykge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdCgncXVhc2FyX2JlYWNvbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNvbmNlcHQoY29uY2VwdElkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWVuQ29uY2VwdHMuaGFzKGNvbmNlcHRJZCkpIHJldHVybjtcbiAgICB0aGlzLnNlZW5Db25jZXB0cy5hZGQoY29uY2VwdElkKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbmNlcHRUcmlnZ2VyPy4oY29uY2VwdElkKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlck9ic2VydmF0aW9uKG9ic0lkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51bmxvY2tlZE9ic2VydmF0aW9ucy5oYXMob2JzSWQpKSByZXR1cm47XG4gICAgdGhpcy51bmxvY2tlZE9ic2VydmF0aW9ucy5hZGQob2JzSWQpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uT2JzZXJ2YXRpb25VbmxvY2s/LihvYnNJZCk7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25GWChjb2w6IG51bWJlciwgcm93OiBudW1iZXIsIHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZmxvYXRpbmdGeC5wdXNoKHtcbiAgICAgIHg6IGNvbCxcbiAgICAgIHk6IHJvdyxcbiAgICAgIHRleHQsXG4gICAgICBjb2xvcixcbiAgICAgIGFnZTogMCxcbiAgICAgIGR1cmF0aW9uOiAxLjcsXG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBDT05DRVBUUyxcbiAgR0xPU1NBUllfRU5UUklFUyxcbiAgT0JTRVJWQVRJT05fTE9HX0VOVFJJRVMsXG4gIFNFQ1RPUlMsXG4gIFNPVVJDRV9TUEVDUyxcbiAgVFVUT1JJQUxfU1RFUFMsXG59IGZyb20gJy4vY29udGVudCc7XG5pbXBvcnQgdHlwZSB7IFJlaW9uaXphdGlvblNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBTY2FuUmVhZGluZywgU2NyZWVuU3RhdGUsIFNvdXJjZVR5cGUsIFRvb2xJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJSGFuZGxlcnMge1xuICBvblN0YXJ0R2FtZTogKHNlY3RvckluZGV4OiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2VsZWN0VG9vbDogKHRvb2w6IFRvb2xJZCkgPT4gdm9pZDtcbiAgb25Ta2lwVHV0b3JpYWw6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RTZWN0b3I6IChzZWN0b3JJbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblJlcGxheVNlY3RvcjogKCkgPT4gdm9pZDtcbiAgb25Nb2RhbFN0YXRlQ2hhbmdlOiAob3BlbjogYm9vbGVhbikgPT4gdm9pZDtcbiAgb25VaUNsaWNrOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVVJIHtcbiAgcHJpdmF0ZSBoYW5kbGVyczogVUlIYW5kbGVycztcbiAgcHJpdmF0ZSBpc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICBwcml2YXRlIGFjdGl2ZU1vZGFsOiAnbm9uZScgfCAnY29uY2VwdCcgfCAnZ2xvc3NhcnknIHwgJ2xvZycgfCAndmljdG9yeScgPSAnbm9uZSc7XG4gIHByaXZhdGUgY29uY2VwdFF1ZXVlOiBzdHJpbmdbXSA9IFtdO1xuXG4gIC8vIENhY2hlZCBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2VjdG9yTmFtZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0cmFuc3BhcmVuY3lWYWxFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHJhbnNwYXJlbmN5QmFyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVwb2NoVmFsRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZXJneVZhbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBsb2dCYWRnZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEJhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxUaXRsZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEJvZHlFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NhbkNhcmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvb2xCdXR0b25zOiBSZWNvcmQ8VG9vbElkLCBIVE1MQnV0dG9uRWxlbWVudD47XG5cbiAgLy8gTW9kYWxzXG4gIHByaXZhdGUgbW9kYWxCYWNrZHJvcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdE1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsb2dNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmljdG9yeU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b2FzdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyID0gMDtcblxuICBjb25zdHJ1Y3RvcihoYW5kbGVyczogVUlIYW5kbGVycykge1xuICAgIHRoaXMuaGFuZGxlcnMgPSBoYW5kbGVycztcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5ieUlkKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5odWRSb290ID0gdGhpcy5ieUlkKCdodWQtcm9vdCcpO1xuICAgIHRoaXMuc2VjdG9yTmFtZUVsID0gdGhpcy5ieUlkKCdodWQtc2VjdG9yLW5hbWUnKTtcbiAgICB0aGlzLnRyYW5zcGFyZW5jeVZhbEVsID0gdGhpcy5ieUlkKCdodWQtdHJhbnNwYXJlbmN5LXZhbCcpO1xuICAgIHRoaXMudHJhbnNwYXJlbmN5QmFyRWwgPSB0aGlzLmJ5SWQoJ2h1ZC10cmFuc3BhcmVuY3ktYmFyJyk7XG4gICAgdGhpcy5lcG9jaFZhbEVsID0gdGhpcy5ieUlkKCdodWQtZXBvY2gtdmFsJyk7XG4gICAgdGhpcy5lbmVyZ3lWYWxFbCA9IHRoaXMuYnlJZCgnaHVkLWVuZXJneS12YWwnKTtcbiAgICB0aGlzLm11dGVCdG4gPSB0aGlzLmJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5sb2dCYWRnZUVsID0gdGhpcy5ieUlkKCdsb2ctYmFkZ2UnKTtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyID0gdGhpcy5ieUlkKCd0dXRvcmlhbC1iYW5uZXInKTtcbiAgICB0aGlzLnR1dG9yaWFsVGl0bGVFbCA9IHRoaXMuYnlJZCgndHV0b3JpYWwtdGl0bGUnKTtcbiAgICB0aGlzLnR1dG9yaWFsQm9keUVsID0gdGhpcy5ieUlkKCd0dXRvcmlhbC1ib2R5Jyk7XG4gICAgdGhpcy5zY2FuQ2FyZCA9IHRoaXMuYnlJZCgnc2Nhbm5lci1jYXJkJyk7XG5cbiAgICB0aGlzLnRvb2xCdXR0b25zID0ge1xuICAgICAgcG9wMzogdGhpcy5ieUlkKCd0b29sLXBvcDMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIGR3YXJmOiB0aGlzLmJ5SWQoJ3Rvb2wtZHdhcmYnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIHF1YXNhcjogdGhpcy5ieUlkKCd0b29sLXF1YXNhcicpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgICAgc2Nhbm5lcjogdGhpcy5ieUlkKCd0b29sLXNjYW5uZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICB9O1xuXG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wID0gdGhpcy5ieUlkKCdtb2RhbC1iYWNrZHJvcCcpO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsID0gdGhpcy5ieUlkKCdtb2RhbC1jb25jZXB0Jyk7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsID0gdGhpcy5ieUlkKCdtb2RhbC1nbG9zc2FyeScpO1xuICAgIHRoaXMubG9nTW9kYWwgPSB0aGlzLmJ5SWQoJ21vZGFsLWxvZycpO1xuICAgIHRoaXMudmljdG9yeU1vZGFsID0gdGhpcy5ieUlkKCdtb2RhbC12aWN0b3J5Jyk7XG4gICAgdGhpcy50b2FzdEVsID0gdGhpcy5ieUlkKCdzdGF0dXMtdG9hc3QnKTtcblxuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBieUlkKGlkOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIFVJIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgcmV0dXJuIGVsO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIC8vIFByaW1hcnkgU3RhcnQgQ1RBIG9uIFRpdGxlIFNjcmVlblxuICAgIHRoaXMuYnlJZCgnYnRuLXN0YXJ0LWdhbWUnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uU3RhcnRHYW1lKDApO1xuICAgIH0pO1xuXG4gICAgLy8gU2VjdG9yIHF1aWNrLXNlbGVjdCBwaWxscyBvbiBUaXRsZSBTY3JlZW5cbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtc3RhcnQtc2VjdG9yXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoYnRuLmRhdGFzZXQuc3RhcnRTZWN0b3IgPz8gJzAnKTtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgICAgdGhpcy5oYW5kbGVycy5vblN0YXJ0R2FtZShOdW1iZXIuaXNGaW5pdGUoaWR4KSA/IGlkeCA6IDApO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBUb29sIGRvY2sgYnV0dG9uc1xuICAgIChPYmplY3Qua2V5cyh0aGlzLnRvb2xCdXR0b25zKSBhcyBUb29sSWRbXSkuZm9yRWFjaCgodG9vbElkKSA9PiB7XG4gICAgICB0aGlzLnRvb2xCdXR0b25zW3Rvb2xJZF0uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICAgIHRoaXMuaGFuZGxlcnMub25TZWxlY3RUb29sKHRvb2xJZCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEhVRCBidXR0b25zXG4gICAgdGhpcy5ieUlkKCdidG4tZ2xvc3NhcnknKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeSgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnlJZCgnYnRuLWxvZycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMub3Blbk9ic2VydmF0aW9uTG9nKCk7XG4gICAgfSk7XG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblRvZ2dsZU11dGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ5SWQoJ2J0bi1za2lwLXR1dG9yaWFsJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vblNraXBUdXRvcmlhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnlJZCgnYnRuLWNsb3NlLXNjYW4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLnNjYW5DYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgLy8gTW9kYWwgY2xvc2UgYnV0dG9uc1xuICAgIHRoaXMuYnlJZCgnYnRuLWNvbmNlcHQtb2snKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlQ3VycmVudE1vZGFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5ieUlkKCdidG4tZ2xvc3NhcnktY2xvc2UnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlQ3VycmVudE1vZGFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5ieUlkKCdidG4tbG9nLWNsb3NlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZUN1cnJlbnRNb2RhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnlJZCgnYnRuLXZpY3RvcnktbmV4dCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblVpQ2xpY2soKTtcbiAgICAgIGNvbnN0IG5leHRJZHggPSBOdW1iZXIodGhpcy5ieUlkKCdidG4tdmljdG9yeS1uZXh0JykuZGF0YXNldC5uZXh0U2VjdG9yID8/ICcwJyk7XG4gICAgICB0aGlzLmNsb3NlQ3VycmVudE1vZGFsKCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uU2VsZWN0U2VjdG9yKG5leHRJZHgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnlJZCgnYnRuLXZpY3RvcnktcmVwbGF5JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZUN1cnJlbnRNb2RhbCgpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vblJlcGxheVNlY3RvcigpO1xuICAgIH0pO1xuXG4gICAgLy8gQ2xpY2sgYmFja2Ryb3AgdG8gY2xvc2UgZ2xvc3NhcnkvbG9nXG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5tb2RhbEJhY2tkcm9wICYmICh0aGlzLmFjdGl2ZU1vZGFsID09PSAnZ2xvc3NhcnknIHx8IHRoaXMuYWN0aXZlTW9kYWwgPT09ICdsb2cnKSkge1xuICAgICAgICB0aGlzLmhhbmRsZXJzLm9uVWlDbGljaygpO1xuICAgICAgICB0aGlzLmNsb3NlQ3VycmVudE1vZGFsKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0VG91Y2hNb2RlKHRvdWNoOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5pc1RvdWNoID0gdG91Y2g7XG4gIH1cblxuICBwdWJsaWMgc2V0U2NyZWVuKHNjcmVlbjogU2NyZWVuU3RhdGUpOiB2b2lkIHtcbiAgICBpZiAoc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2xvc2VBbGxNb2RhbHMoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZFJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ0F1ZGlvJztcbiAgICB0aGlzLm11dGVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgfVxuXG4gIHB1YmxpYyBpc01vZGFsT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hY3RpdmVNb2RhbCAhPT0gJ25vbmUnO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUhVRChzaW06IFJlaW9uaXphdGlvblNpbXVsYXRpb24sIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNlY3Rvck5hbWVFbC50ZXh0Q29udGVudCA9IHNpbS5zZWN0b3IubmFtZTtcbiAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKHNpbS50cmFuc3BhcmVuY3kpO1xuICAgIHRoaXMudHJhbnNwYXJlbmN5VmFsRWwudGV4dENvbnRlbnQgPSBgJHtwY3R9JWA7XG4gICAgdGhpcy50cmFuc3BhcmVuY3lCYXJFbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWluKDEwMCwgc2ltLnRyYW5zcGFyZW5jeSkudG9GaXhlZCgxKX0lYDtcblxuICAgIGNvbnN0IGVwb2NoU3RyID1cbiAgICAgIHNpbS5lcG9jaE15ciA+PSA5OTVcbiAgICAgICAgPyAnMS4wQiB5cnMnXG4gICAgICAgIDogYCR7TWF0aC5yb3VuZChzaW0uZXBvY2hNeXIpfU0geXJzYDtcbiAgICB0aGlzLmVwb2NoVmFsRWwudGV4dENvbnRlbnQgPSBgJHtlcG9jaFN0cn0gXHUwMEI3IHo9JHtzaW0ucmVkc2hpZnQudG9GaXhlZCgxKX1gO1xuICAgIHRoaXMuZW5lcmd5VmFsRWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLmZsb29yKHNpbS5lbmVyZ3kpfWA7XG5cbiAgICAvLyBPYnNlcnZhdGlvbiBsb2cgYmFkZ2UgY291bnRcbiAgICBjb25zdCB1bmxvY2tlZENvdW50ID0gc2ltLmdldFVubG9ja2VkT2JzZXJ2YXRpb25zKCkubGVuZ3RoO1xuICAgIHRoaXMubG9nQmFkZ2VFbC50ZXh0Q29udGVudCA9IGAke3VubG9ja2VkQ291bnR9LyR7T0JTRVJWQVRJT05fTE9HX0VOVFJJRVMubGVuZ3RofWA7XG5cbiAgICAvLyBVcGRhdGUgdG9vbCBkb2NrIGJ1dHRvbnNcbiAgICAoWydwb3AzJywgJ2R3YXJmJywgJ3F1YXNhciddIGFzIFNvdXJjZVR5cGVbXSkuZm9yRWFjaCgoaWQpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IHRoaXMudG9vbEJ1dHRvbnNbaWRdO1xuICAgICAgY29uc3Qgc3BlYyA9IFNPVVJDRV9TUEVDU1tpZF07XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHNpbS51bmxvY2tlZFNvdXJjZXMuaGFzKGlkKTtcbiAgICAgIGNvbnN0IGFmZm9yZGFibGUgPSBzaW0uZW5lcmd5ID49IHNwZWMuY29zdDtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzaW0uc2VsZWN0ZWRUb29sID09PSBpZCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgIXVubG9ja2VkKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCd1bmFmZm9yZGFibGUnLCB1bmxvY2tlZCAmJiAhYWZmb3JkYWJsZSk7XG4gICAgICBidG4uZGlzYWJsZWQgPSAhdW5sb2NrZWQ7XG4gICAgICBjb25zdCBjb3N0RWwgPSBidG4ucXVlcnlTZWxlY3RvcignLnRvb2wtY29zdCcpO1xuICAgICAgaWYgKGNvc3RFbCkge1xuICAgICAgICBjb3N0RWwudGV4dENvbnRlbnQgPSB1bmxvY2tlZCA/IGAke3NwZWMuY29zdH0gRW5lcmd5YCA6ICdMb2NrZWQnO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy50b29sQnV0dG9ucy5zY2FubmVyLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHNpbS5zZWxlY3RlZFRvb2wgPT09ICdzY2FubmVyJyk7XG4gICAgdGhpcy50b29sQnV0dG9ucy5zY2FubmVyLmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAncHVsc2UtaGlnaGxpZ2h0JyxcbiAgICAgIHNpbS50dXRvcmlhbEFjdGl2ZSAmJiBzaW0udHV0b3JpYWxTdGVwID09PSAyICYmIHNpbS5zZWxlY3RlZFRvb2wgIT09ICdzY2FubmVyJ1xuICAgICk7XG5cbiAgICAvLyBUdXRvcmlhbCBiYW5uZXJcbiAgICBpZiAoc2ltLnR1dG9yaWFsQWN0aXZlICYmIHNpbS50dXRvcmlhbFN0ZXAgPCBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tzaW0udHV0b3JpYWxTdGVwXTtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnR1dG9yaWFsVGl0bGVFbC50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgICB0aGlzLnR1dG9yaWFsQm9keUVsLnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoID8gc3RlcC50b3VjaEJvZHkgOiBzdGVwLmJvZHk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gTGl2ZSBzcGVjdHJvbWV0ZXIgcmVhZG91dCBjYXJkXG4gICAgaWYgKHNpbS5sYXN0U2Nhbikge1xuICAgICAgdGhpcy5yZW5kZXJTY2FuQ2FyZChzaW0ubGFzdFNjYW4pO1xuICAgIH1cblxuICAgIC8vIFN0YXR1cyB0b2FzdCBhdXRvLWhpZGVcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy50b2FzdFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMudG9hc3RUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd1RvYXN0KG1zZzogc3RyaW5nLCBkdXJhdGlvbiA9IDIuNik6IHZvaWQge1xuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1zZztcbiAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gZHVyYXRpb247XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyU2NhbkNhcmQoc2NhbjogU2NhblJlYWRpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnNjYW5DYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuYnlJZCgnc2Nhbi1jb29yZHMnKS50ZXh0Q29udGVudCA9IGBUaWxlICgke3NjYW4uY29sICsgMX0sICR7c2Nhbi5yb3cgKyAxfSlgO1xuXG4gICAgY29uc3QgdGVycmFpbkxhYmVsID1cbiAgICAgIHNjYW4udGVycmFpbiA9PT0gJ2RlbnNlJ1xuICAgICAgICA/ICdEZW5zZSBIeWRyb2dlbiBDbG91ZCdcbiAgICAgICAgOiBzY2FuLnRlcnJhaW4gPT09ICdmaWxhbWVudCdcbiAgICAgICAgICA/ICdQcmltb3JkaWFsIEdhcyBGaWxhbWVudCAoKzM1JSBZaWVsZCknXG4gICAgICAgICAgOiAnSW50ZXJnYWxhY3RpYyBNZWRpdW0nO1xuICAgIHRoaXMuYnlJZCgnc2Nhbi10ZXJyYWluJykudGV4dENvbnRlbnQgPSB0ZXJyYWluTGFiZWw7XG4gICAgdGhpcy5ieUlkKCdzY2FuLWhpJykudGV4dENvbnRlbnQgPSBgJHtzY2FuLm5ldXRyYWxQZXJjZW50fSUgT3BhcXVlYDtcbiAgICB0aGlzLmJ5SWQoJ3NjYW4taGlpJykudGV4dENvbnRlbnQgPSBgJHtzY2FuLmlvbml6ZWRQZXJjZW50fSUgQ2xlYXJgO1xuICAgIHRoaXMuYnlJZCgnc2Nhbi1mbHV4JykudGV4dENvbnRlbnQgPSBzY2FuLmluT3ZlcmxhcFxuICAgICAgPyBgJHtzY2FuLnV2Rmx1eERpc3BsYXl9ICgrNDUlKWBcbiAgICAgIDogc2Nhbi51dkZsdXhEaXNwbGF5O1xuICAgIHRoaXMuYnlJZCgnc2Nhbi1yZWRzaGlmdCcpLnRleHRDb250ZW50ID0gYHogPSAke3NjYW4ucmVkc2hpZnR9ICgke3NjYW4uZXBvY2hNeXJ9TSB5cnMpYDtcblxuICAgIGNvbnN0IHNwZWN0cnVtRmlsbCA9IHRoaXMuYnlJZCgnc2Nhbi1zcGVjdHJ1bS1maWxsJyk7XG4gICAgc3BlY3RydW1GaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5yb3VuZChzY2FuLmx5bWFuVHJhbnNtaXNzaW9uICogMTAwKX0lYDtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlU2NhbkNhcmQoKTogdm9pZCB7XG4gICAgdGhpcy5zY2FuQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBxdWV1ZUNvbmNlcHRNb2RhbChjb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICghQ09OQ0VQVFNbY29uY2VwdElkXSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmFjdGl2ZU1vZGFsID09PSAnbm9uZScpIHtcbiAgICAgIHRoaXMuc2hvd0NvbmNlcHRNb2RhbChjb25jZXB0SWQpO1xuICAgIH0gZWxzZSB7XG4gICAgICBpZiAoIXRoaXMuY29uY2VwdFF1ZXVlLmluY2x1ZGVzKGNvbmNlcHRJZCkpIHtcbiAgICAgICAgdGhpcy5jb25jZXB0UXVldWUucHVzaChjb25jZXB0SWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0NvbmNlcHRNb2RhbChjb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSBDT05DRVBUU1tjb25jZXB0SWRdO1xuICAgIGlmICghYykgcmV0dXJuO1xuICAgIHRoaXMuYnlJZCgnY29uY2VwdC1iYWRnZScpLnRleHRDb250ZW50ID0gYy5iYWRnZTtcbiAgICB0aGlzLmJ5SWQoJ2NvbmNlcHQtdGl0bGUnKS50ZXh0Q29udGVudCA9IGMudGl0bGU7XG4gICAgdGhpcy5ieUlkKCdjb25jZXB0LXBsYWluJykudGV4dENvbnRlbnQgPSBjLnBsYWluTGFuZ3VhZ2U7XG4gICAgdGhpcy5ieUlkKCdjb25jZXB0LWZhY3QnKS50ZXh0Q29udGVudCA9IGMucmVhbFNwYWNlRmFjdDtcbiAgICB0aGlzLm9wZW5Nb2RhbCgnY29uY2VwdCcpO1xuICB9XG5cbiAgcHVibGljIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLm9wZW5Nb2RhbCgnZ2xvc3NhcnknKTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuT2JzZXJ2YXRpb25Mb2codW5sb2NrZWRJZHM/OiBzdHJpbmdbXSk6IHZvaWQge1xuICAgIGlmICh1bmxvY2tlZElkcykge1xuICAgICAgdGhpcy5wb3B1bGF0ZU9ic2VydmF0aW9uTG9nKHVubG9ja2VkSWRzKTtcbiAgICB9XG4gICAgdGhpcy5vcGVuTW9kYWwoJ2xvZycpO1xuICB9XG5cbiAgcHVibGljIHBvcHVsYXRlT2JzZXJ2YXRpb25Mb2codW5sb2NrZWRJZHM6IHN0cmluZ1tdKTogdm9pZCB7XG4gICAgY29uc3Qgc2V0ID0gbmV3IFNldCh1bmxvY2tlZElkcyk7XG4gICAgY29uc3QgbGlzdCA9IHRoaXMuYnlJZCgnbG9nLWxpc3QnKTtcbiAgICBsaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZW50cnkgb2YgT0JTRVJWQVRJT05fTE9HX0VOVFJJRVMpIHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gc2V0LmhhcyhlbnRyeS5pZCk7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBsb2ctY2FyZCAke3VubG9ja2VkID8gJ3VubG9ja2VkJyA6ICdsb2NrZWQnfWA7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IHVubG9ja2VkXG4gICAgICAgID8gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2ctY2FyZC10b3BcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibG9nLXRpdGxlXCI+JHtlbnRyeS50aXRsZX08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxvZy1lcG9jaFwiPiR7ZW50cnkuZXBvY2hMYWJlbH08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImxvZy1pbnN0cnVtZW50XCI+SW5zdHJ1bWVudDogJHtlbnRyeS5pbnN0cnVtZW50fTwvZGl2PlxuICAgICAgICAgIDxwIGNsYXNzPVwibG9nLXN1bW1hcnlcIj4ke2VudHJ5LnN1bW1hcnl9PC9wPlxuICAgICAgICBgXG4gICAgICAgIDogYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2ctY2FyZC10b3BcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibG9nLXRpdGxlXCI+VW5kaXNjb3ZlcmVkIE9ic2VydmF0aW9uPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsb2ctZXBvY2hcIj5Mb2NrZWQ8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJsb2ctc3VtbWFyeVwiPkhvdyB0byB1bmxvY2s6ICR7ZW50cnkudW5sb2NrSGludH08L3A+XG4gICAgICAgIGA7XG4gICAgICBsaXN0LmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93VmljdG9yeU1vZGFsKHNpbTogUmVpb25pemF0aW9uU2ltdWxhdGlvbik6IHZvaWQge1xuICAgIHRoaXMuYnlJZCgndmljdG9yeS1zZWN0b3ItdGl0bGUnKS50ZXh0Q29udGVudCA9IGAke3NpbS5zZWN0b3IubmFtZX0gQ2xlYXJlZCFgO1xuICAgIHRoaXMuYnlJZCgndmljdG9yeS1mYWN0JykudGV4dENvbnRlbnQgPSBzaW0uc2VjdG9yLmNvbXBsZXRpb25GYWN0O1xuICAgIHRoaXMuYnlJZCgndmljdG9yeS1zb3VyY2VzJykudGV4dENvbnRlbnQgPSBgJHtzaW0uc291cmNlcy5sZW5ndGh9YDtcbiAgICB0aGlzLmJ5SWQoJ3ZpY3RvcnktbWVyZ2VzJykudGV4dENvbnRlbnQgPSBgJHtzaW0ubWVyZ2VDb3VudH1gO1xuICAgIHRoaXMuYnlJZCgndmljdG9yeS1zY29yZScpLnRleHRDb250ZW50ID0gYCR7c2ltLnNjb3JlfWA7XG5cbiAgICBjb25zdCBuZXh0QnRuID0gdGhpcy5ieUlkKCdidG4tdmljdG9yeS1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgY29uc3QgaGFzTmV4dCA9IHNpbS5zZWN0b3IuaW5kZXggKyAxIDwgU0VDVE9SUy5sZW5ndGg7XG4gICAgaWYgKGhhc05leHQpIHtcbiAgICAgIGNvbnN0IG5leHRTZWN0b3IgPSBTRUNUT1JTW3NpbS5zZWN0b3IuaW5kZXggKyAxXTtcbiAgICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSBgTmV4dDogJHtuZXh0U2VjdG9yLm5hbWV9YDtcbiAgICAgIG5leHRCdG4uZGF0YXNldC5uZXh0U2VjdG9yID0gU3RyaW5nKG5leHRTZWN0b3IuaW5kZXgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBuZXh0QnRuLnRleHRDb250ZW50ID0gJ1BsYXkgU2VjdG9yIEkgQWdhaW4nO1xuICAgICAgbmV4dEJ0bi5kYXRhc2V0Lm5leHRTZWN0b3IgPSAnMCc7XG4gICAgfVxuICAgIHRoaXMub3Blbk1vZGFsKCd2aWN0b3J5Jyk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Nb2RhbCh0eXBlOiAnY29uY2VwdCcgfCAnZ2xvc3NhcnknIHwgJ2xvZycgfCAndmljdG9yeScpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gdHlwZTtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdHlwZSAhPT0gJ2NvbmNlcHQnKTtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdHlwZSAhPT0gJ2dsb3NzYXJ5Jyk7XG4gICAgdGhpcy5sb2dNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0eXBlICE9PSAnbG9nJyk7XG4gICAgdGhpcy52aWN0b3J5TW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgdHlwZSAhPT0gJ3ZpY3RvcnknKTtcbiAgICB0aGlzLmhhbmRsZXJzLm9uTW9kYWxTdGF0ZUNoYW5nZSh0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZUN1cnJlbnRNb2RhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVNb2RhbCA9PT0gJ2NvbmNlcHQnICYmIHRoaXMuY29uY2VwdFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IG5leHRJZCA9IHRoaXMuY29uY2VwdFF1ZXVlLnNoaWZ0KCkhO1xuICAgICAgdGhpcy5zaG93Q29uY2VwdE1vZGFsKG5leHRJZCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuY2xvc2VBbGxNb2RhbHMoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZUFsbE1vZGFscygpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gJ25vbmUnO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5sb2dNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnZpY3RvcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmhhbmRsZXJzLm9uTW9kYWxTdGF0ZUNoYW5nZShmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdCA9IHRoaXMuYnlJZCgnZ2xvc3NhcnktbGlzdCcpO1xuICAgIGxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIEdMT1NTQVJZX0VOVFJJRVMpIHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWNhcmQnO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtpdGVtLnRlcm19PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktdGFnXCI+JHtpdGVtLnNob3J0VGFnfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtpdGVtLmRlZmluaXRpb259PC9wPlxuICAgICAgYDtcbiAgICAgIGxpc3QuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTT1VSQ0VfU1BFQ1MgfSBmcm9tICcuL2NvbnRlbnQnO1xuaW1wb3J0IHsgQ29zbW9zUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IFJlaW9uaXphdGlvblNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBTYXZlRGF0YSwgU2NyZWVuU3RhdGUsIFRvb2xJZCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGNvbXBsZXRlZFNlY3RvcnM6IFtdLFxuICB1bmxvY2tlZE9ic2VydmF0aW9uczogW10sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIHR1dG9yaWFsQ29tcGxldGVkOiBmYWxzZSxcbiAgaGlnaFNjb3JlOiAwLFxufTtcblxuY29uc3QgU0FWRV9LRVkgPSAncmVpb25pemF0aW9uX3NhdmVfdjEnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGxvY2FsIE9GTCBmb250cyBzbyBjYW52YXMgdGV4dCB1c2VzIENoYWtyYSBQZXRjaCBjbGVhbmx5XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgUHJvbWlzZS5yYWNlKFtkb2N1bWVudC5mb250cy5yZWFkeSwgbmV3IFByb21pc2UoKHIpID0+IHNldFRpbWVvdXQociwgODAwKSldKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZ3JhY2VmdWxseSBpZiBmb250IGNoZWNrIGZhaWxzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nvc21vcy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gIGlmICghY2FudmFzKSB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2Nvc21vcy1jYW52YXMnKTtcblxuICBsZXQgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIGxldCBwYXVzZWQgPSBmYWxzZTtcbiAgbGV0IGF1ZGlvVW5sb2NrZWQgPSBmYWxzZTtcbiAgbGV0IHNhdmVEYXRhOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuXG4gIGNvbnN0IGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgbXV0ZVN0b3JhZ2VLZXk6ICdmaXJzdF9saWdodF9tdXRlZCcsXG4gICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgfSk7XG5cbiAgLy8gTG9hZCBhdWRpbyBhc3NldHMgaW4gYmFja2dyb3VuZFxuICBjb25zdCBhdWRpb0xvYWRQcm9taXNlID0gYXVkaW8ubG9hZCh7XG4gICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2Nvc21pY19hbWJpZW50Lm1wMycsXG4gICAgaWduaXRlX3N0YXI6ICdhc3NldHMvYXVkaW8vc2Z4X2lnbml0ZV9zdGFyLndhdicsXG4gICAgaWduaXRlX2dhbGF4eTogJ2Fzc2V0cy9hdWRpby9zZnhfaWduaXRlX2dhbGF4eS53YXYnLFxuICAgIGlnbml0ZV9xdWFzYXI6ICdhc3NldHMvYXVkaW8vc2Z4X2lnbml0ZV9xdWFzYXIud2F2JyxcbiAgICBtZXJnZTogJ2Fzc2V0cy9hdWRpby9zZnhfYnViYmxlX21lcmdlLndhdicsXG4gICAgc2NhbjogJ2Fzc2V0cy9hdWRpby9zZnhfc2Nhbi53YXYnLFxuICAgIG1pbGVzdG9uZTogJ2Fzc2V0cy9hdWRpby9zZnhfbWlsZXN0b25lLndhdicsXG4gICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VpX2NsaWNrLndhdicsXG4gICAgZXJyb3I6ICdhc3NldHMvYXVkaW8vc2Z4X2Vycm9yLndhdicsXG4gIH0pO1xuXG4gIGNvbnN0IGVuc3VyZUF1ZGlvVW5sb2NrZWQgPSAoKTogdm9pZCA9PiB7XG4gICAgaWYgKGF1ZGlvVW5sb2NrZWQpIHJldHVybjtcbiAgICBhdWRpb1VubG9ja2VkID0gdHJ1ZTtcbiAgICBhdWRpby51bmxvY2soKTtcbiAgICB2b2lkIGF1ZGlvTG9hZFByb21pc2UudGhlbigoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfSk7XG4gIH07XG5cbiAgY29uc3QgcmVuZGVyZXIgPSBuZXcgQ29zbW9zUmVuZGVyZXIoY2FudmFzKTtcbiAgbGV0IHVpITogR2FtZVVJO1xuXG4gIGNvbnN0IHBlcnNpc3RQcm9ncmVzcyA9ICgpOiB2b2lkID0+IHtcbiAgICBzYXZlRGF0YSA9IHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBjb21wbGV0ZWRTZWN0b3JzOiBBcnJheS5mcm9tKG5ldyBTZXQoc2F2ZURhdGEuY29tcGxldGVkU2VjdG9ycykpLFxuICAgICAgdW5sb2NrZWRPYnNlcnZhdGlvbnM6IHNpbS5nZXRVbmxvY2tlZE9ic2VydmF0aW9ucygpLFxuICAgICAgc2VlbkNvbmNlcHRzOiBzaW0uZ2V0U2VlbkNvbmNlcHRzKCksXG4gICAgICB0dXRvcmlhbENvbXBsZXRlZDogc2F2ZURhdGEudHV0b3JpYWxDb21wbGV0ZWQgfHwgIXNpbS50dXRvcmlhbEFjdGl2ZSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgoc2F2ZURhdGEuaGlnaFNjb3JlLCBzaW0uc2NvcmUpLFxuICAgIH07XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHNhdmVEYXRhKTtcbiAgfTtcblxuICBjb25zdCBzaW0gPSBuZXcgUmVpb25pemF0aW9uU2ltdWxhdGlvbih7XG4gICAgb25Db25jZXB0VHJpZ2dlcjogKGNvbmNlcHRJZCkgPT4ge1xuICAgICAgdWkucXVldWVDb25jZXB0TW9kYWwoY29uY2VwdElkKTtcbiAgICAgIHBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH0sXG4gICAgb25PYnNlcnZhdGlvblVubG9jazogKCkgPT4ge1xuICAgICAgdWkucG9wdWxhdGVPYnNlcnZhdGlvbkxvZyhzaW0uZ2V0VW5sb2NrZWRPYnNlcnZhdGlvbnMoKSk7XG4gICAgICB1aS5zaG93VG9hc3QoJ05ldyBUZWxlc2NvcGUgT2JzZXJ2YXRpb24gTG9nZ2VkIScsIDIuOCk7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdtaWxlc3RvbmUnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgIHBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH0sXG4gICAgb25CdWJibGVNZXJnZTogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheVNmeCgnbWVyZ2UnLCB7IHZvbHVtZTogMC42NSwgaml0dGVyOiAwLjA2IH0pO1xuICAgIH0sXG4gICAgb25Tb3VyY2VVbmxvY2s6ICh0eXBlKSA9PiB7XG4gICAgICBjb25zdCBzcGVjID0gU09VUkNFX1NQRUNTW3R5cGVdO1xuICAgICAgdWkuc2hvd1RvYXN0KGBVbmxvY2tlZDogJHtzcGVjLm5hbWV9IWAsIDMuMik7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdtaWxlc3RvbmUnLCB7IHZvbHVtZTogMC43IH0pO1xuICAgIH0sXG4gICAgb25TZWN0b3JDb21wbGV0ZTogKCkgPT4ge1xuICAgICAgaWYgKCFzYXZlRGF0YS5jb21wbGV0ZWRTZWN0b3JzLmluY2x1ZGVzKHNpbS5zZWN0b3IuaW5kZXgpKSB7XG4gICAgICAgIHNhdmVEYXRhLmNvbXBsZXRlZFNlY3RvcnMucHVzaChzaW0uc2VjdG9yLmluZGV4KTtcbiAgICAgIH1cbiAgICAgIHNhdmVEYXRhLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgYXVkaW8ucGxheVNmeCgnbWlsZXN0b25lJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICB1aS5zaG93VmljdG9yeU1vZGFsKHNpbSk7XG4gICAgfSxcbiAgICBvblR1dG9yaWFsQWR2YW5jZTogKHN0ZXApID0+IHtcbiAgICAgIGlmIChzdGVwID09PSAzKSB7XG4gICAgICAgIHNhdmVEYXRhLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgICAgcGVyc2lzdFByb2dyZXNzKCk7XG4gICAgICB9XG4gICAgfSxcbiAgfSk7XG5cbiAgY29uc3Qgc3RhcnRTZWN0b3IgPSAoc2VjdG9ySW5kZXg6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICBzY3JlZW4gPSAncGxheWluZyc7XG4gICAgY29uc3QgcnVuVHV0b3JpYWwgPSBzZWN0b3JJbmRleCA9PT0gMCAmJiAhc2F2ZURhdGEudHV0b3JpYWxDb21wbGV0ZWQ7XG4gICAgc2ltLmxvYWRTZWN0b3Ioc2VjdG9ySW5kZXgsIHJ1blR1dG9yaWFsKTtcbiAgICB1aS5oaWRlU2NhbkNhcmQoKTtcbiAgICB1aS5zZXRTY3JlZW4oJ3BsYXlpbmcnKTtcbiAgICB1aS5wb3B1bGF0ZU9ic2VydmF0aW9uTG9nKHNpbS5nZXRVbmxvY2tlZE9ic2VydmF0aW9ucygpKTtcbiAgICB1aS51cGRhdGVIVUQoc2ltLCAwKTtcbiAgfTtcblxuICB1aSA9IG5ldyBHYW1lVUkoe1xuICAgIG9uU3RhcnRHYW1lOiAoc2VjdG9ySW5kZXgpID0+IHN0YXJ0U2VjdG9yKHNlY3RvckluZGV4KSxcbiAgICBvblNlbGVjdFRvb2w6ICh0b29sKSA9PiB7XG4gICAgICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gICAgICBzaW0uc2VsZWN0ZWRUb29sID0gdG9vbDtcbiAgICAgIGlmICh0b29sICE9PSAnc2Nhbm5lcicpIHtcbiAgICAgICAgdWkuaGlkZVNjYW5DYXJkKCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBvblNraXBUdXRvcmlhbDogKCkgPT4ge1xuICAgICAgc2ltLnNraXBUdXRvcmlhbCgpO1xuICAgICAgc2F2ZURhdGEudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgcGVyc2lzdFByb2dyZXNzKCk7XG4gICAgfSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgIGNvbnN0IG5leHRNdXRlZCA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHVpLnNldE11dGVkKG5leHRNdXRlZCk7XG4gICAgfSxcbiAgICBvblNlbGVjdFNlY3RvcjogKHNlY3RvckluZGV4KSA9PiBzdGFydFNlY3RvcihzZWN0b3JJbmRleCksXG4gICAgb25SZXBsYXlTZWN0b3I6ICgpID0+IHN0YXJ0U2VjdG9yKHNpbS5zZWN0b3IuaW5kZXgpLFxuICAgIG9uTW9kYWxTdGF0ZUNoYW5nZTogKG9wZW4pID0+IHtcbiAgICAgIHBhdXNlZCA9IG9wZW47XG4gICAgICBpZiAob3Blbikge1xuICAgICAgICB1aS5wb3B1bGF0ZU9ic2VydmF0aW9uTG9nKHNpbS5nZXRVbmxvY2tlZE9ic2VydmF0aW9ucygpKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uVWlDbGljazogKCkgPT4ge1xuICAgICAgZW5zdXJlQXVkaW9VbmxvY2tlZCgpO1xuICAgICAgYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB9LFxuICB9KTtcblxuICB1aS5zZXRNdXRlZChhdWRpby5pc011dGVkKCkpO1xuICB1aS5zZXRTY3JlZW4oJ3RpdGxlJyk7XG5cbiAgLy8gSHlkcmF0ZSBzYXZlZCBzdGF0ZSBzYWZlbHlcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgIHNhdmVEYXRhID0ge1xuICAgICAgICAuLi5zdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKSxcbiAgICAgICAgLi4ucmF3LFxuICAgICAgICBjb21wbGV0ZWRTZWN0b3JzOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRTZWN0b3JzKSA/IHJhdy5jb21wbGV0ZWRTZWN0b3JzIDogW10sXG4gICAgICAgIHVubG9ja2VkT2JzZXJ2YXRpb25zOiBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZE9ic2VydmF0aW9ucylcbiAgICAgICAgICA/IHJhdy51bmxvY2tlZE9ic2VydmF0aW9uc1xuICAgICAgICAgIDogW10sXG4gICAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKSA/IHJhdy5zZWVuQ29uY2VwdHMgOiBbXSxcbiAgICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4ocmF3LnR1dG9yaWFsQ29tcGxldGVkKSxcbiAgICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3LmhpZ2hTY29yZSkgOiAwLFxuICAgICAgfTtcbiAgICAgIHNpbS5oeWRyYXRlUHJvZ3Jlc3Moc2F2ZURhdGEuc2VlbkNvbmNlcHRzLCBzYXZlRGF0YS51bmxvY2tlZE9ic2VydmF0aW9ucyk7XG4gICAgICB1aS5wb3B1bGF0ZU9ic2VydmF0aW9uTG9nKHNhdmVEYXRhLnVubG9ja2VkT2JzZXJ2YXRpb25zKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIEtlZXAgZGVmYXVsdHNcbiAgfVxuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4gKHtcbiAgICAgIFtTQVZFX0tFWV06IHtcbiAgICAgICAgLi4uc2F2ZURhdGEsXG4gICAgICAgIHVubG9ja2VkT2JzZXJ2YXRpb25zOiBzaW0uZ2V0VW5sb2NrZWRPYnNlcnZhdGlvbnMoKSxcbiAgICAgICAgc2VlbkNvbmNlcHRzOiBzaW0uZ2V0U2VlbkNvbmNlcHRzKCksXG4gICAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgoc2F2ZURhdGEuaGlnaFNjb3JlLCBzaW0uc2NvcmUpLFxuICAgICAgfSxcbiAgICB9KSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgKTtcblxuICAvLyBJbnRlcmFjdGlvbiBvbiBjYW52YXMgKG1vdXNlICsgdG91Y2gpXG4gIGNvbnN0IGludGVyYWN0QXRUaWxlID0gKGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IGJvb2xlYW4gPT4ge1xuICAgIGlmIChzY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBwYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG5cbiAgICBpZiAoc2ltLnNlbGVjdGVkVG9vbCA9PT0gJ3NjYW5uZXInKSB7XG4gICAgICBjb25zdCByZWFkaW5nID0gc2ltLnNjYW5UaWxlKGNvbCwgcm93KTtcbiAgICAgIGlmIChyZWFkaW5nKSB7XG4gICAgICAgIGF1ZGlvLnBsYXlTZngoJ3NjYW4nLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgICAgICAgdWkucmVuZGVyU2NhbkNhcmQocmVhZGluZyk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IGNoZWNrID0gc2ltLmNhblBsYWNlKHNpbS5zZWxlY3RlZFRvb2wsIGNvbCwgcm93KTtcbiAgICBpZiAoIWNoZWNrLm9rKSB7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdlcnJvcicsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgICBpZiAoY2hlY2sucmVhc29uKSB1aS5zaG93VG9hc3QoY2hlY2sucmVhc29uLCAxLjgpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IHBsYWNlZCA9IHNpbS5wbGFjZVNvdXJjZShzaW0uc2VsZWN0ZWRUb29sLCBjb2wsIHJvdyk7XG4gICAgaWYgKHBsYWNlZCkge1xuICAgICAgaWYgKHNpbS5zZWxlY3RlZFRvb2wgPT09ICdwb3AzJykgYXVkaW8ucGxheVNmeCgnaWduaXRlX3N0YXInLCB7IHZvbHVtZTogMC43Miwgaml0dGVyOiAwLjA1IH0pO1xuICAgICAgZWxzZSBpZiAoc2ltLnNlbGVjdGVkVG9vbCA9PT0gJ2R3YXJmJykgYXVkaW8ucGxheVNmeCgnaWduaXRlX2dhbGF4eScsIHsgdm9sdW1lOiAwLjc1LCBqaXR0ZXI6IDAuMDQgfSk7XG4gICAgICBlbHNlIGF1ZGlvLnBsYXlTZngoJ2lnbml0ZV9xdWFzYXInLCB7IHZvbHVtZTogMC43OCwgaml0dGVyOiAwLjAzIH0pO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMik7XG4gICAgfVxuICAgIHJldHVybiBwbGFjZWQ7XG4gIH07XG5cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICBpZiAoZS5wb2ludGVyVHlwZSA9PT0gJ3RvdWNoJykge1xuICAgICAgdWkuc2V0VG91Y2hNb2RlKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycgfHwgcGF1c2VkKSB7XG4gICAgICByZW5kZXJlci5ob3ZlcmVkVGlsZSA9IG51bGw7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHJlbmRlcmVyLmhvdmVyZWRUaWxlID0gcmVuZGVyZXIuc2NyZWVuVG9UaWxlKGUuY2xpZW50WCwgZS5jbGllbnRZLCBzaW0pO1xuICB9KTtcblxuICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xuICAgIHJlbmRlcmVyLmhvdmVyZWRUaWxlID0gbnVsbDtcbiAgfSk7XG5cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5wb2ludGVyVHlwZSA9PT0gJ3RvdWNoJykgdWkuc2V0VG91Y2hNb2RlKHRydWUpO1xuICAgIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycgfHwgcGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgaGl0ID0gcmVuZGVyZXIuc2NyZWVuVG9UaWxlKGUuY2xpZW50WCwgZS5jbGllbnRZLCBzaW0pO1xuICAgIGlmICghaGl0KSByZXR1cm47XG4gICAgcmVuZGVyZXIuaG92ZXJlZFRpbGUgPSBoaXQ7XG4gICAgaW50ZXJhY3RBdFRpbGUoaGl0LmNvbCwgaGl0LnJvdyk7XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3IgZGVza3RvcCBhY2Nlc3NpYmlsaXR5XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc3RhcnRTZWN0b3IoMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChzY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScgJiYgdWkuaXNNb2RhbE9wZW4oKSkge1xuICAgICAgdWkuY2xvc2VDdXJyZW50TW9kYWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHVpLmlzTW9kYWxPcGVuKCkpIHJldHVybjtcbiAgICBpZiAoZS5rZXkgPT09ICcxJykgc2ltLnNlbGVjdGVkVG9vbCA9ICdwb3AzJztcbiAgICBlbHNlIGlmIChlLmtleSA9PT0gJzInICYmIHNpbS51bmxvY2tlZFNvdXJjZXMuaGFzKCdkd2FyZicpKSBzaW0uc2VsZWN0ZWRUb29sID0gJ2R3YXJmJztcbiAgICBlbHNlIGlmIChlLmtleSA9PT0gJzMnICYmIHNpbS51bmxvY2tlZFNvdXJjZXMuaGFzKCdxdWFzYXInKSkgc2ltLnNlbGVjdGVkVG9vbCA9ICdxdWFzYXInO1xuICAgIGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdzJykgc2ltLnNlbGVjdGVkVG9vbCA9ICdzY2FubmVyJztcbiAgICBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnZycpIHVpLm9wZW5HbG9zc2FyeSgpO1xuICAgIGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdsJykgdWkub3Blbk9ic2VydmF0aW9uTG9nKHNpbS5nZXRVbmxvY2tlZE9ic2VydmF0aW9ucygpKTtcbiAgICBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnbScpIHtcbiAgICAgIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICAgIHVpLnNldE11dGVkKGF1ZGlvLnRvZ2dsZU11dGUoKSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBIYXJkd2FyZSBnYW1lcGFkIGN1cnNvciBuYXZpZ2F0aW9uICYgcGxhY2VtZW50IHN1cHBvcnRcbiAgbGV0IGdwQ3Vyc29yID0geyBjb2w6IDAsIHJvdzogMCB9O1xuICBsZXQgZ3BDb29sZG93biA9IDA7XG4gIGxldCBncFByZXZBID0gZmFsc2U7XG4gIGNvbnN0IHBvbGxHYW1lcGFkID0gKGR0OiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycgfHwgcGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgY29uc3QgZ3AgPSBwYWRzPy5bMF07XG4gICAgaWYgKCFncCkgcmV0dXJuO1xuICAgIGdwQ29vbGRvd24gPSBNYXRoLm1heCgwLCBncENvb2xkb3duIC0gZHQpO1xuICAgIGNvbnN0IGF4ID0gZ3AuYXhlc1swXSA/PyAwO1xuICAgIGNvbnN0IGF5ID0gZ3AuYXhlc1sxXSA/PyAwO1xuICAgIGlmIChncENvb2xkb3duIDw9IDAgJiYgKE1hdGguYWJzKGF4KSA+IDAuNDUgfHwgTWF0aC5hYnMoYXkpID4gMC40NSkpIHtcbiAgICAgIGdwQ3Vyc29yLmNvbCA9IE1hdGgubWF4KDAsIE1hdGgubWluKHNpbS5zZWN0b3IuY29scyAtIDEsIGdwQ3Vyc29yLmNvbCArIE1hdGguc2lnbihheCkpKTtcbiAgICAgIGdwQ3Vyc29yLnJvdyA9IE1hdGgubWF4KDAsIE1hdGgubWluKHNpbS5zZWN0b3Iucm93cyAtIDEsIGdwQ3Vyc29yLnJvdyArIE1hdGguc2lnbihheSkpKTtcbiAgICAgIHJlbmRlcmVyLmhvdmVyZWRUaWxlID0geyAuLi5ncEN1cnNvciB9O1xuICAgICAgZ3BDb29sZG93biA9IDAuMTg7XG4gICAgfVxuICAgIGNvbnN0IHByZXNzZWRBID0gQm9vbGVhbihncC5idXR0b25zWzBdPy5wcmVzc2VkKTtcbiAgICBpZiAocHJlc3NlZEEgJiYgIWdwUHJldkEpIHtcbiAgICAgIGludGVyYWN0QXRUaWxlKGdwQ3Vyc29yLmNvbCwgZ3BDdXJzb3Iucm93KTtcbiAgICB9XG4gICAgZ3BQcmV2QSA9IHByZXNzZWRBO1xuICB9O1xuXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiByZW5kZXJlci5yZXNpemUoKSk7XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgc3RhdGUgaW5zcGVjdGlvblxuICBjb25zdCBzeW5jV2luZG93U3RhdGUgPSAoKTogdm9pZCA9PiB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlID0ge1xuICAgICAgc2NyZWVuLFxuICAgICAgc2NvcmU6IHNpbS5zY29yZSxcbiAgICAgIGxpdmVzOiAxLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHNlY3RvckluZGV4OiBzaW0uc2VjdG9yLmluZGV4LFxuICAgICAgICBlbmVyZ3k6IE1hdGgucm91bmQoc2ltLmVuZXJneSAqIDEwKSAvIDEwLFxuICAgICAgICBzZWxlY3RlZFRvb2w6IHNpbS5zZWxlY3RlZFRvb2wsXG4gICAgICAgIHNvdXJjZXNQbGFjZWQ6IHNpbS5zb3VyY2VzLmxlbmd0aCxcbiAgICAgIH0sXG4gICAgICB0cmFuc3BhcmVuY3k6IE1hdGgucm91bmQoc2ltLnRyYW5zcGFyZW5jeSAqIDEwKSAvIDEwLFxuICAgICAgZXBvY2hNeXI6IE1hdGgucm91bmQoc2ltLmVwb2NoTXlyKSxcbiAgICAgIHJlZHNoaWZ0OiBOdW1iZXIoc2ltLnJlZHNoaWZ0LnRvRml4ZWQoMSkpLFxuICAgICAgdHV0b3JpYWxTdGVwOiBzaW0udHV0b3JpYWxTdGVwLFxuICAgICAgdHV0b3JpYWxBY3RpdmU6IHNpbS50dXRvcmlhbEFjdGl2ZSxcbiAgICAgIHVubG9ja2VkU291cmNlczogQXJyYXkuZnJvbShzaW0udW5sb2NrZWRTb3VyY2VzKSxcbiAgICAgIHNlY3RvckNvbXBsZXRlOiBzaW0uc2VjdG9yQ29tcGxldGUsXG4gICAgfTtcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBzdGF0ZToge1xuICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgc2NvcmU6IDAsXG4gICAgICBsaXZlczogMSxcbiAgICAgIHBsYXllcjogeyBzZWN0b3JJbmRleDogMCwgZW5lcmd5OiA3NSwgc2VsZWN0ZWRUb29sOiAncG9wMycsIHNvdXJjZXNQbGFjZWQ6IDAgfSxcbiAgICAgIHRyYW5zcGFyZW5jeTogMCxcbiAgICAgIGVwb2NoTXlyOiAxNTAsXG4gICAgICByZWRzaGlmdDogMjUsXG4gICAgICB0dXRvcmlhbFN0ZXA6IDAsXG4gICAgICB0dXRvcmlhbEFjdGl2ZTogZmFsc2UsXG4gICAgICB1bmxvY2tlZFNvdXJjZXM6IFsncG9wMyddLFxuICAgICAgc2VjdG9yQ29tcGxldGU6IGZhbHNlLFxuICAgIH0sXG4gICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gMC4wNSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgaWYgKHNjcmVlbiA9PT0gJ3RpdGxlJykgc2ltLnVwZGF0ZUFtYmllbnQoZHQpO1xuICAgICAgICBlbHNlIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIHVpLnVwZGF0ZUhVRChzaW0sIGR0KTtcbiAgICAgIHJlbmRlcmVyLnJlbmRlcihzaW0sIHNjcmVlbiwgZHQpO1xuICAgICAgc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgfSxcbiAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgcGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgcGF1c2VkID0gZmFsc2U7XG4gICAgfSxcbiAgICBzdGFydEdhbWU6IChzZWN0b3JJbmRleCA9IDApID0+IHtcbiAgICAgIHN0YXJ0U2VjdG9yKHNlY3RvckluZGV4KTtcbiAgICAgIHN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIH0sXG4gICAgcGxhY2VBdDogKGNvbDogbnVtYmVyLCByb3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3Qgb2sgPSBpbnRlcmFjdEF0VGlsZShjb2wsIHJvdyk7XG4gICAgICBzeW5jV2luZG93U3RhdGUoKTtcbiAgICAgIHJldHVybiBvaztcbiAgICB9LFxuICAgIHNlbGVjdFRvb2w6ICh0b29sOiBUb29sSWQpID0+IHtcbiAgICAgIHNpbS5zZWxlY3RlZFRvb2wgPSB0b29sO1xuICAgICAgc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgfSxcbiAgfTtcblxuICAvLyBNYWluIGFuaW1hdGlvbiBsb29wXG4gIGxldCBsYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgY29uc3QgbG9vcCA9IChub3c6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3cgLSBsYXN0VHMpIC8gMTAwMCkpO1xuICAgIGxhc3RUcyA9IG5vdztcblxuICAgIGlmIChzY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHNpbS51cGRhdGVBbWJpZW50KGR0KTtcbiAgICB9IGVsc2UgaWYgKCFwYXVzZWQpIHtcbiAgICAgIHBvbGxHYW1lcGFkKGR0KTtcbiAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICB9XG5cbiAgICBpZiAoc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHVpLnVwZGF0ZUhVRChzaW0sIGR0KTtcbiAgICB9XG4gICAgcmVuZGVyZXIucmVuZGVyKHNpbSwgc2NyZWVuLCBkdCk7XG4gICAgc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICB9O1xuXG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1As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
