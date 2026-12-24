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
  async function deleteState(key) {
    const storage = getPillowfort()?.storage;
    if (storage?.delete) {
      try {
        await callHostStorage(storage, () => storage.delete(key));
        return;
      } catch {
      }
    }
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
    }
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
  var CosmicAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    lastTickExp = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.38,
        sfxVolume: 0.65,
        muteStorageKey: "cosmic_scale_zoomer_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/cosmic_ambient.mp3",
        tick: "assets/audio/tick.wav",
        click: "assets/audio/ui_click.wav",
        match: "assets/audio/match_chime.wav",
        retry: "assets/audio/retry_chime.wav",
        unlock: "assets/audio/tool_unlock.wav"
      });
    }
    unlockAndStartBgm() {
      void this.audio.unlock().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 900 });
        }
      });
    }
    playTick(exp) {
      const integerStep = Math.floor(exp);
      if (integerStep !== this.lastTickExp) {
        this.lastTickExp = integerStep;
        const norm = (exp + 35) / 61;
        const rate = 0.8 + norm * 0.5;
        this.audio.playSfx("tick", { volume: 0.25, rate, minGapMs: 55 });
      }
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.45, jitter: 0.04, minGapMs: 50 });
    }
    playMatch() {
      this.audio.playSfx("match", { volume: 0.75, minGapMs: 120 });
    }
    playRetry() {
      this.audio.playSfx("retry", { volume: 0.55, minGapMs: 120 });
    }
    playToolUnlock() {
      this.audio.playSfx("unlock", { volume: 0.72, minGapMs: 150 });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/data.ts
  var MIN_EXP = -35;
  var MAX_EXP = 26;
  var SPRITE_MANIFEST = {
    backdrop: "assets/backgrounds/cosmic_backdrop.png",
    planck_foam: "assets/sprites/planck_foam.png",
    proton_quarks: "assets/sprites/proton_quarks.png",
    dna_helix: "assets/sprites/dna_helix.png",
    human_explorer: "assets/sprites/human_explorer.png",
    earth_planet: "assets/sprites/earth_planet.png",
    milky_way: "assets/sprites/milky_way.png",
    cosmic_web: "assets/sprites/cosmic_web.png"
  };
  var MILESTONES = [
    {
      id: "planck",
      name: "Planck Length",
      exp: -35,
      displaySize: "1.6 \xD7 10\u207B\xB3\u2075 m",
      plainCompare: "Smallest meaningful pixel of space-time itself",
      spriteKey: "planck_foam",
      color: "#c084fc",
      regimeId: "planck_regime",
      showOnRuler: true,
      shortLabel: "Planck"
    },
    {
      id: "quark_range",
      name: "Quark & Weak Field",
      exp: -17.5,
      displaySize: "~10\u207B\xB9\u2078 m",
      plainCompare: "Tiny zone where particles transform during radioactive decay",
      vectorType: "quark_range",
      color: "#f472b6",
      regimeId: "subatomic_regime"
    },
    {
      id: "proton",
      name: "Proton",
      exp: -15,
      displaySize: "1.7 \xD7 10\u207B\xB9\u2075 m",
      plainCompare: "Heart of an atom: 3 quarks bound tight by gluons",
      spriteKey: "proton_quarks",
      color: "#fb7185",
      regimeId: "subatomic_regime",
      showOnRuler: true,
      shortLabel: "Proton"
    },
    {
      id: "atom",
      name: "Hydrogen Atom",
      exp: -10,
      displaySize: "1.0 \xD7 10\u207B\xB9\u2070 m",
      plainCompare: "A million times thinner than a single sheet of paper",
      vectorType: "atom",
      color: "#38bdf8",
      regimeId: "molecular_regime"
    },
    {
      id: "dna",
      name: "DNA Double Helix",
      exp: -8.6,
      displaySize: "2.5 \xD7 10\u207B\u2079 m",
      plainCompare: "Width of the twisted instruction code inside every living cell",
      spriteKey: "dna_helix",
      color: "#22d3ee",
      regimeId: "molecular_regime",
      showOnRuler: true,
      shortLabel: "DNA"
    },
    {
      id: "cell",
      name: "Human Blood Cell",
      exp: -5.1,
      displaySize: "8 \xD7 10\u207B\u2076 m",
      plainCompare: "About one-tenth the width of a human hair",
      vectorType: "cell",
      color: "#34d399",
      regimeId: "molecular_regime"
    },
    {
      id: "human",
      name: "Human Explorer",
      exp: 0.2,
      displaySize: "1.7 \xD7 10\u2070 m",
      plainCompare: "Our everyday world \u2014 about 1.7 meters tall",
      spriteKey: "human_explorer",
      color: "#60a5fa",
      regimeId: "human_regime",
      showOnRuler: true,
      shortLabel: "Human"
    },
    {
      id: "earth",
      name: "Planet Earth",
      exp: 7.1,
      displaySize: "1.27 \xD7 10\u2077 m",
      plainCompare: "12,742 km wide \u2014 our home world held round by gravity",
      spriteKey: "earth_planet",
      color: "#38bdf8",
      regimeId: "planetary_regime",
      showOnRuler: true,
      shortLabel: "Earth"
    },
    {
      id: "solar_system",
      name: "Inner Solar System",
      exp: 11.4,
      displaySize: "3 \xD7 10\xB9\xB9 m",
      plainCompare: "Earth\u2019s orbital path sweeping around the Sun",
      vectorType: "solar_system",
      color: "#fbbf24",
      regimeId: "planetary_regime",
      showOnRuler: true,
      shortLabel: "Solar Sys"
    },
    {
      id: "oort_cloud",
      name: "Oort Cloud",
      exp: 15.5,
      displaySize: "~3 \xD7 10\xB9\u2075 m",
      plainCompare: "Giant icy shell of comets surrounding our Sun",
      vectorType: "oort_cloud",
      color: "#67e8f9",
      regimeId: "stellar_regime",
      showOnRuler: true,
      shortLabel: "Oort"
    },
    {
      id: "milky_way",
      name: "Milky Way Galaxy",
      exp: 21,
      displaySize: "1.0 \xD7 10\xB2\xB9 m",
      plainCompare: "100,000 light-years across \u2014 over 100 billion stars",
      spriteKey: "milky_way",
      color: "#a78bfa",
      regimeId: "galactic_regime",
      showOnRuler: true,
      shortLabel: "Milky Way"
    },
    {
      id: "laniakea",
      name: "Laniakea Supercluster",
      exp: 24.4,
      displaySize: "2.5 \xD7 10\xB2\u2074 m",
      plainCompare: "Home supercluster of 100,000 galaxies flowing like rivers",
      vectorType: "laniakea",
      color: "#f59e0b",
      regimeId: "cosmic_regime",
      showOnRuler: false,
      shortLabel: "Laniakea"
    },
    {
      id: "universe",
      name: "Observable Universe",
      exp: 26,
      displaySize: "8.8 \xD7 10\xB2\u2076 m",
      plainCompare: "93 billion light-years wide \u2014 everything light can reach us from",
      spriteKey: "cosmic_web",
      color: "#e879f9",
      regimeId: "cosmic_regime",
      showOnRuler: true,
      shortLabel: "Universe"
    }
  ];
  var FORCE_CHALLENGES = [
    {
      id: "planck_foam",
      name: "Quantum Spacetime",
      shortName: "Planck Foam",
      icon: "\u269B",
      color: "#c084fc",
      minExp: -35,
      maxExp: -28,
      idealExp: -35,
      clue: "Where space and time themselves ripple like frothy foam at the tiniest possible distance.",
      plainTerm: "Quantum Gravity \u2014 where Einstein\u2019s gravity and quantum physics collide.",
      discoveryFact: "At 10\u207B\xB3\u2075 m (the Planck Length), smooth space breaks down into turbulent quantum fluctuations. No microscope on Earth can peek this deep yet!",
      realWorldLink: "Theoretical physicists use math and cosmic background clues to search for a unified theory of quantum gravity."
    },
    {
      id: "weak_nuclear",
      name: "Weak Nuclear Force",
      shortName: "Weak Force",
      icon: "\u2622",
      color: "#f472b6",
      minExp: -20,
      maxExp: -16.2,
      idealExp: -17.5,
      clue: "Ultra-short-range force inside particles that turns neutrons into protons and helps power the Sun.",
      plainTerm: "Particle Transformer \u2014 swaps quark flavors during radioactive beta decay.",
      discoveryFact: "The Weak Nuclear Force only reaches ~10\u207B\xB9\u2078 m, yet without it, hydrogen in the Sun could never fuse into helium to warm Earth!",
      realWorldLink: "Used in carbon-14 dating of fossils and medical PET scans that image inside the human body.",
      unlocksToolId: "collider"
    },
    {
      id: "strong_nuclear",
      name: "Strong Nuclear Force",
      shortName: "Strong Force",
      icon: "\u2756",
      color: "#fb7185",
      minExp: -16.2,
      maxExp: -13,
      idealExp: -15,
      clue: "Nature\u2019s mightiest glue \u2014 locks quarks inside protons and holds atomic nuclei together.",
      plainTerm: "Atomic Glue \u2014 100\xD7 stronger than electricity, but only across a proton\u2019s width.",
      discoveryFact: "Protons carry positive charge and want to push apart. The Strong Force overpowers that push at 10\u207B\xB9\u2075 m, keeping every atom in your body intact!",
      realWorldLink: "Particle colliders smash protons at near-light speed to study the quarks and gluons bound by the Strong Force.",
      unlocksToolId: "collider"
    },
    {
      id: "electromagnetic",
      name: "Electromagnetic Force",
      shortName: "Electromag.",
      icon: "\u26A1",
      color: "#22d3ee",
      minExp: -11.5,
      maxExp: 2.5,
      idealExp: -8.6,
      clue: "Shapes atoms, zips DNA together, makes magnets stick, and lets light reach your eyes.",
      plainTerm: "Force of Light & Chemistry \u2014 attracts opposite charges and powers electronics.",
      discoveryFact: "From 10\u207B\xB9\u2070 m atoms and 10\u207B\u2079 m DNA up to everyday 10\u2070 m humans, Electromagnetism drives chemistry, sunlight, friction, and every smartphone!",
      realWorldLink: "Electron microscopes steer beams of electrons with magnetic lenses to photograph viruses and DNA.",
      unlocksToolId: "electron"
    },
    {
      id: "gravity",
      name: "Gravity",
      shortName: "Gravity",
      icon: "\u{1FA90}",
      color: "#fbbf24",
      minExp: 5.5,
      maxExp: 22.8,
      idealExp: 11.4,
      clue: "Pulls planets into spheres, keeps Earth orbiting the Sun, and spins billions of stars in galaxies.",
      plainTerm: "Cosmic Architect \u2014 every bit of mass gently pulls on every other mass.",
      discoveryFact: "Gravity is actually the weakest force per atom, but because it only attracts and never cancels out, it commands planets (10\u2077 m), solar systems (10\xB9\xB9 m), and the Milky Way (10\xB2\xB9 m)!",
      realWorldLink: "Astronomers pair optical telescopes and radio interferometers to track orbits, exoplanets, and black holes.",
      unlocksToolId: "radio"
    },
    {
      id: "dark_energy",
      name: "Dark Energy",
      shortName: "Dark Energy",
      icon: "\u2726",
      color: "#e879f9",
      minExp: 23,
      maxExp: 26,
      idealExp: 25.5,
      clue: "Mysterious cosmic push stretching empty space itself and speeding up the expansion of the universe.",
      plainTerm: "Cosmic Accelerator \u2014 pushes superclusters apart across billions of light-years.",
      discoveryFact: "Beyond 10\xB2\xB3 m, across Laniakea (10\xB2\u2074 m) and the Observable Universe (10\xB2\u2076 m), Dark Energy outweighs gravity and accelerates cosmic expansion!",
      realWorldLink: "Deep-sky space observatories map millions of distant galaxies to measure how fast space is stretching.",
      unlocksToolId: "cosmic_survey"
    }
  ];
  var SCIENCE_TOOLS = [
    {
      id: "optical",
      name: "Optical Telescope & Magnifier",
      shortName: "Optical",
      icon: "\u{1F52D}",
      scaleRange: "10\u207B\u2076 m \u2192 10\xB2\xB9 m",
      unlockRequirement: "Unlocked at Start",
      description: "Collects visible light with glass lenses and mirrors to inspect cells, planets, and distant stars.",
      workflowTip: "Active by default \u2014 clean visible-light view of the cosmic ruler.",
      accentColor: "#38bdf8"
    },
    {
      id: "collider",
      name: "Particle Accelerator",
      shortName: "Collider",
      icon: "\u269B",
      scaleRange: "10\u207B\xB9\u2078 m \u2192 10\u207B\xB9\u2074 m",
      unlockRequirement: "Lock Strong or Weak Nuclear Force",
      description: "Speeds up subatomic particles inside giant underground rings to reveal quarks and nuclear forces.",
      workflowTip: "Adds high-energy subatomic collision grid & energy readouts.",
      accentColor: "#fb7185"
    },
    {
      id: "electron",
      name: "Electron Microscope",
      shortName: "Electron",
      icon: "\u{1F52C}",
      scaleRange: "10\u207B\xB9\u2070 m \u2192 10\u207B\u2076 m",
      unlockRequirement: "Lock Electromagnetic Force",
      description: "Uses beams of electrons instead of light to resolve DNA strands, viruses, and crystal lattices.",
      workflowTip: "Activates crisp cyan nanometer scan-lines and atomic scale crosshair.",
      accentColor: "#22d3ee"
    },
    {
      id: "radio",
      name: "Radio Interferometer Array",
      shortName: "Radio Array",
      icon: "\u{1F4E1}",
      scaleRange: "10\xB9\xB9 m \u2192 10\xB2\xB2 m",
      unlockRequirement: "Lock Gravity",
      description: "Links dish antennas across continents to act like one Earth-sized telescope mapping galaxies.",
      workflowTip: "Activates golden orbital sweep arcs and radio frequency telemetry.",
      accentColor: "#fbbf24"
    },
    {
      id: "cosmic_survey",
      name: "Deep-Space Cosmic Survey",
      shortName: "Cosmic Web",
      icon: "\u{1F6F0}",
      scaleRange: "10\xB2\xB3 m \u2192 10\xB2\u2076 m",
      unlockRequirement: "Lock Dark Energy",
      description: "Space-based infrared and microwave observatories charting galaxy superclusters and cosmic expansion.",
      workflowTip: "Highlights large-scale filament telemetry and redshift contour rings.",
      accentColor: "#e879f9"
    }
  ];
  var REGIME_GUIDES = [
    {
      id: "planck_regime",
      title: "The Planck Frontier (10\u207B\xB3\u2075 m)",
      minExp: -35,
      maxExp: -24,
      accentColor: "#c084fc",
      vocabTerm: "Order of Magnitude",
      vocabDef: "Each step of 1 in the exponent means 10 times bigger (or smaller). Moving from 10\u2070 to 10\u207B\xB3\u2075 shrinks by 35 powers of ten!",
      summary: "You have reached the ultimate basement of size. Here, space itself may be grainy like digital pixels."
    },
    {
      id: "subatomic_regime",
      title: "Subatomic Realm (10\u207B\xB9\u2078 m \u2013 10\u207B\xB9\xB3 m)",
      minExp: -23.99,
      maxExp: -12.5,
      accentColor: "#fb7185",
      vocabTerm: "Quarks & Gluons",
      vocabDef: "Tiny building blocks inside protons and neutrons, stitched together by the Strong Nuclear Force.",
      summary: "Atoms are mostly empty space \u2014 their dense nucleus sits down here, 100,000 times smaller than the whole atom!"
    },
    {
      id: "molecular_regime",
      title: "Atoms & Molecules (10\u207B\xB9\xB9 m \u2013 10\u207B\u2074 m)",
      minExp: -12.49,
      maxExp: -3.5,
      accentColor: "#22d3ee",
      vocabTerm: "Nanometer (10\u207B\u2079 m)",
      vocabDef: "One billionth of a meter \u2014 about the width of a DNA strand or a tiny computer transistor.",
      summary: "Electric charges attract and bond atoms into water, crystals, DNA, and living cells."
    },
    {
      id: "human_regime",
      title: "Everyday Human Scale (10\u207B\xB3 m \u2013 10\u2074 m)",
      minExp: -3.49,
      maxExp: 4.5,
      accentColor: "#60a5fa",
      vocabTerm: "Meter (10\u2070 m)",
      vocabDef: "Our everyday measuring stick \u2014 roughly the length of a guitar or one big stride.",
      summary: "Right near the middle of the cosmic ruler! Here we feel Earth\u2019s gravity while electromagnetic bonds keep floors solid beneath our feet."
    },
    {
      id: "planetary_regime",
      title: "Worlds & Orbits (10\u2075 m \u2013 10\xB9\u2074 m)",
      minExp: 4.51,
      maxExp: 14.5,
      accentColor: "#fbbf24",
      vocabTerm: "Astronomical Unit (AU)",
      vocabDef: "The average distance from Earth to the Sun \u2014 about 150 million kilometers (1.5 \xD7 10\xB9\xB9 m).",
      summary: "Gravity pulls rocky worlds into spheres and keeps planets sweeping smoothly around stars."
    },
    {
      id: "galactic_regime",
      title: "Stars & Galaxies (10\xB9\u2075 m \u2013 10\xB2\xB2 m)",
      minExp: 14.51,
      maxExp: 22.8,
      accentColor: "#a78bfa",
      vocabTerm: "Light-Year (~10\xB9\u2076 m)",
      vocabDef: "The distance a beam of light travels in one whole year \u2014 nearly 9.5 trillion kilometers!",
      summary: "From the icy Oort Cloud out to the swirling Milky Way, gravity binds hundreds of billions of stars together."
    },
    {
      id: "cosmic_regime",
      title: "The Cosmic Web (10\xB2\xB3 m \u2013 10\xB2\u2076 m)",
      minExp: 22.81,
      maxExp: 26.5,
      accentColor: "#e879f9",
      vocabTerm: "Observable Universe",
      vocabDef: "The farthest region of space whose light has had enough time (13.8 billion years) to reach Earth.",
      summary: "Galaxies cluster into Laniakea and giant cosmic filaments while Dark Energy stretches the voids between them."
    }
  ];
  function formatSciExponent(exp) {
    const rounded = Math.round(exp * 10) / 10;
    const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.05;
    const str = isWhole ? String(Math.round(rounded)) : rounded.toFixed(1);
    return str;
  }
  function getRegimeForExp(exp) {
    for (const r of REGIME_GUIDES) {
      if (exp >= r.minExp && exp <= r.maxExp) return r;
    }
    return exp < 0 ? REGIME_GUIDES[0] : REGIME_GUIDES[REGIME_GUIDES.length - 1];
  }
  function getNearestMilestone(exp) {
    let best = MILESTONES[0];
    let bestDist = Math.abs(exp - best.exp);
    for (const m of MILESTONES) {
      const d = Math.abs(exp - m.exp);
      if (d < bestDist) {
        best = m;
        bestDist = d;
      }
    }
    return best;
  }

  // src/renderer.ts
  var CosmicRenderer = class {
    canvas;
    ctx;
    sprites = /* @__PURE__ */ new Map();
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    stars = [];
    rings = [];
    sparkles = [];
    amberFlash = 0;
    successGlow = 0;
    successColor = "#22d3ee";
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = context;
      let seed = 4219;
      const rand = () => {
        seed = seed * 16807 % 2147483647;
        return (seed - 1) / 2147483646;
      };
      const hues = ["#e0f2fe", "#c4b5fd", "#fde68a", "#67e8f9", "#f5d0fe"];
      for (let i = 0; i < 110; i++) {
        this.stars.push({
          angle: rand() * Math.PI * 2,
          dist: 0.08 + rand() * 0.92,
          size: 0.9 + rand() * 2.1,
          twinklePhase: rand() * Math.PI * 2,
          hue: hues[Math.floor(rand() * hues.length)]
        });
      }
    }
    async loadAssets() {
      const entries = Object.entries(SPRITE_MANIFEST);
      await Promise.all(
        entries.map(
          ([key, src]) => new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              this.sprites.set(key, img);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = src;
          })
        )
      );
    }
    resize(width, height) {
      this.width = Math.max(320, width);
      this.height = Math.max(320, height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
    }
    getCenter() {
      const isPortrait = this.height > this.width;
      const cx = this.width * 0.5;
      const cy = isPortrait ? this.height * 0.42 : this.height * 0.45;
      const minDim = Math.min(this.width, this.height);
      const heroRadius = Math.max(68, Math.min(148, minDim * (isPortrait ? 0.24 : 0.21)));
      return { cx, cy, heroRadius };
    }
    triggerMatchEffect(color) {
      const { cx, cy, heroRadius } = this.getCenter();
      this.successGlow = 1;
      this.successColor = color;
      for (let i = 0; i < 4; i++) {
        this.rings.push({
          x: cx,
          y: cy,
          radius: heroRadius * (0.45 + i * 0.14),
          maxRadius: Math.max(this.width, this.height) * (0.42 + i * 0.1),
          alpha: 0.95 - i * 0.12,
          color: i % 2 === 0 ? color : "#38bdf8",
          lineWidth: 4.5 - i * 0.7,
          isAmber: false
        });
      }
      for (let i = 0; i < 36; i++) {
        const a = Math.PI * 2 * i / 36 + (Math.random() - 0.5) * 0.2;
        const spd = 90 + Math.random() * 210;
        this.sparkles.push({
          x: cx + Math.cos(a) * heroRadius * 0.7,
          y: cy + Math.sin(a) * heroRadius * 0.7,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.55,
          size: 2.5 + Math.random() * 3.5,
          color: i % 3 === 0 ? "#ffffff" : color
        });
      }
    }
    triggerRetryEffect() {
      const { cx, cy, heroRadius } = this.getCenter();
      this.amberFlash = 1;
      this.rings.push({
        x: cx,
        y: cy,
        radius: heroRadius * 1.15,
        maxRadius: heroRadius * 1.65,
        alpha: 0.85,
        color: "#f59e0b",
        lineWidth: 4,
        isAmber: true
      });
    }
    update(dt) {
      this.time += dt;
      if (this.amberFlash > 0) {
        this.amberFlash = Math.max(0, this.amberFlash - dt * 1.9);
      }
      if (this.successGlow > 0) {
        this.successGlow = Math.max(0, this.successGlow - dt * 1.1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        const speed = r.isAmber ? 180 : 340;
        r.radius += speed * dt;
        r.alpha -= (r.isAmber ? 1.55 : 0.95) * dt;
        if (r.alpha <= 0.01 || r.radius >= r.maxRadius) {
          this.rings.splice(i, 1);
        }
      }
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const p = this.sparkles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        if (p.life >= p.maxLife) {
          this.sparkles.splice(i, 1);
        }
      }
    }
    render(opts) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      const { cx, cy, heroRadius } = this.getCenter();
      const regime = getRegimeForExp(opts.currentExp);
      this.drawBackdrop(ctx, opts.currentExp, regime.accentColor);
      this.drawScaleField(ctx, cx, cy, opts.currentExp, opts.activeTool);
      this.drawCosmicRulerRings(ctx, cx, cy, heroRadius, opts.currentExp, opts.lockedForceIds);
      this.drawMilestones(ctx, cx, cy, heroRadius, opts.currentExp, Boolean(opts.hideMilestoneLabel));
      this.drawTargetReticle(
        ctx,
        cx,
        cy,
        heroRadius,
        opts.isDraggingCard,
        opts.hasSelectedForce,
        regime.accentColor,
        opts.activeTool
      );
      this.drawInstrumentOverlay(ctx, cx, cy, heroRadius, opts.activeTool, opts.currentExp);
      this.drawVfx(ctx, cx, cy, heroRadius);
      ctx.restore();
    }
    drawBackdrop(ctx, currentExp, accentColor) {
      ctx.fillStyle = "#060814";
      ctx.fillRect(0, 0, this.width, this.height);
      const bg = this.sprites.get("backdrop");
      if (bg) {
        const scale = Math.max(this.width / bg.width, this.height / bg.height) * 1.05;
        const bw = bg.width * scale;
        const bh = bg.height * scale;
        const driftX = Math.sin(this.time * 0.12 + currentExp * 0.08) * 14;
        const driftY = Math.cos(this.time * 0.09) * 10;
        ctx.globalAlpha = 0.86;
        ctx.drawImage(bg, (this.width - bw) / 2 + driftX, (this.height - bh) / 2 + driftY, bw, bh);
        ctx.globalAlpha = 1;
      }
      const { cx, cy } = this.getCenter();
      const grad = ctx.createRadialGradient(
        cx,
        cy,
        20,
        cx,
        cy,
        Math.max(this.width, this.height) * 0.65
      );
      grad.addColorStop(0, `${accentColor}22`);
      grad.addColorStop(0.55, `${accentColor}09`);
      grad.addColorStop(1, "rgba(4, 6, 16, 0.55)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    drawScaleField(ctx, cx, cy, currentExp, activeTool) {
      const maxDim = Math.max(this.width, this.height);
      if (currentExp < -8) {
        const strength = Math.min(1, (-8 - currentExp) / 14);
        ctx.save();
        ctx.strokeStyle = `rgba(192, 132, 252, ${0.09 * strength})`;
        ctx.lineWidth = 1;
        const spacing = 46;
        const phase = (currentExp % 1 + 1) % 1;
        const gridScale = 0.8 + phase * 0.4;
        const step = spacing * gridScale;
        for (let x = cx % step; x < this.width; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, this.height);
          ctx.stroke();
        }
        for (let y = cy % step; y < this.height; y += step) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(this.width, y);
          ctx.stroke();
        }
        ctx.restore();
      }
      const zoomPhase = currentExp * 0.35;
      for (const s of this.stars) {
        const radialNorm = ((s.dist - zoomPhase) % 1 + 1) % 1;
        const radius = radialNorm * maxDim * 0.68;
        const x = cx + Math.cos(s.angle) * radius;
        const y = cy + Math.sin(s.angle) * radius;
        const twinkle = 0.45 + 0.55 * Math.sin(this.time * 2.1 + s.twinklePhase);
        const edgeFade = Math.sin(radialNorm * Math.PI);
        ctx.fillStyle = s.hue;
        ctx.globalAlpha = twinkle * edgeFade * (activeTool === "cosmic_survey" ? 0.85 : 0.55);
        ctx.beginPath();
        ctx.arc(x, y, s.size * (0.6 + radialNorm * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    drawCosmicRulerRings(ctx, cx, cy, heroRadius, currentExp, lockedForceIds) {
      const minVisibleExp = Math.floor(currentExp) - 2;
      const maxVisibleExp = Math.ceil(currentExp) + 2;
      ctx.save();
      ctx.font = '700 12px "Space Mono", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let e = minVisibleExp; e <= maxVisibleExp; e++) {
        if (e < -35 || e > 26) continue;
        const delta = e - currentExp;
        const ringRadius = heroRadius * Math.pow(2.45, delta);
        if (ringRadius < 18 || ringRadius > Math.max(this.width, this.height) * 0.9) continue;
        const distFade = Math.max(0, 1 - Math.abs(delta) / 1.85);
        const lockedForce = FORCE_CHALLENGES.find(
          (f) => lockedForceIds.includes(f.id) && e >= f.minExp && e <= f.maxExp
        );
        ctx.strokeStyle = lockedForce ? `${lockedForce.color}` : "rgba(148, 163, 184, 0.45)";
        ctx.globalAlpha = (lockedForce ? 0.52 : 0.28) * distFade;
        ctx.lineWidth = Math.abs(delta) < 0.35 ? 1.8 : 1.1;
        ctx.setLineDash(lockedForce ? [] : [5, 7]);
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        if (ringRadius > 48 && ringRadius < Math.min(this.width, this.height) * 0.46) {
          const labelAngle = -Math.PI * 0.25;
          const lx = cx + Math.cos(labelAngle) * ringRadius;
          const ly = cy + Math.sin(labelAngle) * ringRadius;
          const label = `10^${e} m`;
          ctx.setLineDash([]);
          ctx.globalAlpha = 0.85 * distFade;
          const tw = ctx.measureText(label).width;
          ctx.fillStyle = "rgba(7, 11, 26, 0.82)";
          ctx.fillRect(lx + 4, ly - 10, tw + 10, 20);
          ctx.fillStyle = lockedForce ? lockedForce.color : "#cbd5e1";
          ctx.fillText(label, lx + 9, ly);
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawMilestones(ctx, cx, cy, heroRadius, currentExp, hideLabel) {
      const visible = [];
      for (const m of MILESTONES) {
        const delta = m.exp - currentExp;
        if (delta < -2.3 || delta > 2.3) continue;
        const radius = heroRadius * Math.pow(2.45, delta);
        if (radius < 6 || radius > Math.max(this.width, this.height) * 1.4) continue;
        const alpha = Math.max(0, Math.min(1, 1 - Math.pow(Math.abs(delta) / 2.25, 1.8)));
        visible.push({ m, delta, radius, alpha });
      }
      visible.sort((a, b) => b.radius - a.radius);
      for (const item of visible) {
        const { m, delta, radius, alpha } = item;
        ctx.save();
        ctx.globalAlpha = alpha;
        const gentleSpin = m.id === "milky_way" ? this.time * 0.08 : m.id === "planck" || m.id === "proton" || m.id === "universe" ? Math.sin(this.time * 0.45 + m.exp) * 0.08 : 0;
        ctx.translate(cx, cy);
        ctx.rotate(gentleSpin);
        if (m.spriteKey && this.sprites.has(m.spriteKey)) {
          const img = this.sprites.get(m.spriteKey);
          const aspect = img.width / img.height;
          let drawH = radius * 2.05;
          let drawW = drawH * aspect;
          if (aspect > 1) {
            drawW = radius * 2.05;
            drawH = drawW / aspect;
          }
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        } else if (m.vectorType) {
          this.drawVectorMilestone(ctx, m.vectorType, radius, m.color);
        }
        ctx.restore();
        if (!hideLabel && Math.abs(delta) < 0.72) {
          const badgeAlpha = Math.max(0, 1 - Math.abs(delta) / 0.72);
          this.drawMilestoneLabel(
            ctx,
            cx,
            Math.max(104, cy - Math.min(radius, heroRadius * 1.1) - 34),
            m,
            badgeAlpha
          );
        }
      }
    }
    drawVectorMilestone(ctx, type, r, color) {
      ctx.save();
      if (type === "quark_range") {
        const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
        grad.addColorStop(0, "rgba(244, 114, 182, 0.65)");
        grad.addColorStop(0.6, "rgba(168, 85, 247, 0.25)");
        grad.addColorStop(1, "rgba(244, 114, 182, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#f9a8d4";
        ctx.lineWidth = Math.max(2, r * 0.035);
        ctx.beginPath();
        for (let i = -20; i <= 20; i++) {
          const t = i / 20;
          const x = t * r * 0.55;
          const y = Math.sin(t * Math.PI * 5 + this.time * 5) * r * 0.12;
          if (i === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        for (const sx of [-r * 0.55, r * 0.55]) {
          ctx.fillStyle = "#fdf4ff";
          ctx.beginPath();
          ctx.arc(sx, 0, r * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (type === "atom") {
        const grad = ctx.createRadialGradient(0, 0, r * 0.05, 0, 0, r);
        grad.addColorStop(0, "rgba(56, 189, 248, 0.55)");
        grad.addColorStop(0.55, "rgba(56, 189, 248, 0.14)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(125, 211, 252, 0.72)";
        ctx.lineWidth = Math.max(1.5, r * 0.02);
        for (let k = 0; k < 3; k++) {
          ctx.save();
          ctx.rotate(k * Math.PI / 3 + this.time * 0.25);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.88, r * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
          const eAngle = this.time * 2.2 + k * 2.1;
          ctx.fillStyle = "#e0f2fe";
          ctx.beginPath();
          ctx.arc(Math.cos(eAngle) * r * 0.88, Math.sin(eAngle) * r * 0.34, r * 0.055, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = "#fb7185";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.09, 0, Math.PI * 2);
        ctx.fill();
      } else if (type === "cell") {
        const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
        grad.addColorStop(0, "rgba(52, 211, 153, 0.35)");
        grad.addColorStop(0.75, "rgba(16, 185, 129, 0.45)");
        grad.addColorStop(1, "rgba(110, 231, 183, 0.8)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#6ee7b7";
        ctx.lineWidth = Math.max(2, r * 0.04);
        ctx.stroke();
        ctx.fillStyle = "rgba(167, 243, 208, 0.45)";
        ctx.beginPath();
        ctx.arc(r * 0.12, -r * 0.06, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (type === "solar_system") {
        const sunGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.32);
        sunGrad.addColorStop(0, "#fef9c3");
        sunGrad.addColorStop(0.45, "#fbbf24");
        sunGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
        const orbits = [
          { rad: 0.35, speed: 1.5, size: 0.03, col: "#cbd5e1" },
          { rad: 0.54, speed: 1, size: 0.042, col: "#fde68a" },
          { rad: 0.74, speed: 0.7, size: 0.048, col: "#38bdf8" },
          { rad: 0.94, speed: 0.48, size: 0.038, col: "#fb7185" }
        ];
        for (let i = 0; i < orbits.length; i++) {
          const o = orbits[i];
          ctx.strokeStyle = "rgba(251, 191, 36, 0.38)";
          ctx.lineWidth = Math.max(1.2, r * 0.014);
          ctx.beginPath();
          ctx.arc(0, 0, r * o.rad, 0, Math.PI * 2);
          ctx.stroke();
          const a = this.time * o.speed + i * 1.4;
          ctx.fillStyle = o.col;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * o.rad, Math.sin(a) * r * o.rad, r * o.size, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (type === "oort_cloud") {
        const grad = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r);
        grad.addColorStop(0, "rgba(103, 232, 249, 0.04)");
        grad.addColorStop(0.7, "rgba(103, 232, 249, 0.25)");
        grad.addColorStop(1, "rgba(103, 232, 249, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#cffafe";
        for (let i = 0; i < 42; i++) {
          const a = i / 42 * Math.PI * 2 + this.time * 0.06;
          const rr = r * (0.64 + i * 37 % 100 / 340);
          ctx.beginPath();
          ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, Math.max(1.5, r * 0.018), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(3, r * 0.05), 0, Math.PI * 2);
        ctx.fill();
      } else if (type === "laniakea") {
        ctx.strokeStyle = color;
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2;
          ctx.lineWidth = Math.max(1.5, r * 0.022);
          ctx.globalAlpha *= 0.92;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(
            Math.cos(a + 0.35) * r * 0.55,
            Math.sin(a + 0.35) * r * 0.55,
            Math.cos(a) * r * 0.94,
            Math.sin(a) * r * 0.94
          );
          ctx.stroke();
        }
        const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.45);
        coreGrad.addColorStop(0, "#fef3c7");
        coreGrad.addColorStop(0.5, "rgba(245, 158, 11, 0.55)");
        coreGrad.addColorStop(1, "rgba(245, 158, 11, 0)");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    drawMilestoneLabel(ctx, x, y, m, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const title = m.name.toUpperCase();
      const sub = `${m.displaySize}  \u2022  ${m.plainCompare}`;
      ctx.font = '700 15px "Chakra Petch", sans-serif';
      const titleW = ctx.measureText(title).width;
      ctx.font = '400 13px "Chakra Petch", sans-serif';
      const subW = Math.min(this.width - 40, ctx.measureText(sub).width);
      const boxW = Math.min(this.width - 28, Math.max(titleW, subW) + 28);
      const boxH = 48;
      const clampedY = Math.min(y, this.height - 210);
      ctx.fillStyle = "rgba(7, 11, 26, 0.84)";
      ctx.strokeStyle = `${m.color}aa`;
      ctx.lineWidth = 1.4;
      this.roundRect(ctx, x - boxW / 2, clampedY - boxH / 2, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 15px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(title, x, clampedY - 9);
      ctx.font = '400 12.5px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText(sub, x, clampedY + 10, boxW - 20);
      ctx.restore();
    }
    drawTargetReticle(ctx, cx, cy, heroRadius, isDraggingCard, hasSelectedForce, accentColor, activeTool) {
      const r = heroRadius * 1.12;
      const active = isDraggingCard || hasSelectedForce;
      const pulse = 1 + Math.sin(this.time * 4.2) * (active ? 0.035 : 0.01);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = this.amberFlash > 0.05 ? "#f59e0b" : active ? "#38bdf8" : `${accentColor}88`;
      ctx.lineWidth = active ? 2.5 : 1.5;
      ctx.globalAlpha = active ? 0.92 : 0.48;
      const rScaled = r * pulse;
      for (let i = 0; i < 4; i++) {
        const startA = i * (Math.PI / 2) + 0.25;
        const endA = startA + Math.PI / 2 - 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, rScaled, startA, endA);
        ctx.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const inner = rScaled - (i % 3 === 0 ? 10 : 5);
        const outer = rScaled + 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
      if (isDraggingCard) {
        const grad = ctx.createRadialGradient(0, 0, rScaled * 0.5, 0, 0, rScaled * 1.2);
        grad.addColorStop(0, "rgba(56, 189, 248, 0.04)");
        grad.addColorStop(0.75, "rgba(56, 189, 248, 0.22)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = grad;
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(0, 0, rScaled * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (activeTool === "radio") {
        const sweepA = this.time * 0.9;
        ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(sweepA) * rScaled, Math.sin(sweepA) * rScaled);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawInstrumentOverlay(ctx, cx, cy, heroRadius, activeTool, currentExp) {
      if (activeTool === "optical") return;
      ctx.save();
      if (activeTool === "electron") {
        ctx.fillStyle = "rgba(34, 211, 238, 0.035)";
        for (let y = 0; y < this.height; y += 6) {
          ctx.fillRect(0, y, this.width, 1);
        }
      } else if (activeTool === "collider") {
        ctx.strokeStyle = "rgba(251, 113, 133, 0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - heroRadius * 1.8, cy);
        ctx.lineTo(cx + heroRadius * 1.8, cy);
        ctx.moveTo(cx, cy - heroRadius * 1.5);
        ctx.lineTo(cx, cy + heroRadius * 1.5);
        ctx.stroke();
      } else if (activeTool === "cosmic_survey") {
        ctx.font = '700 11px "Space Mono", monospace';
        ctx.fillStyle = "rgba(232, 121, 249, 0.65)";
        ctx.textAlign = "right";
        ctx.fillText(
          `SURVEY TELEMETRY // 10^${formatSciExponent(currentExp)} m`,
          this.width - 20,
          92
        );
      }
      ctx.restore();
    }
    drawVfx(ctx, cx, cy, heroRadius) {
      if (this.successGlow > 0.01) {
        const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, heroRadius * 2.2);
        grad.addColorStop(0, `${this.successColor}44`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.globalAlpha = this.successGlow;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, heroRadius * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (this.amberFlash > 0.01) {
        ctx.save();
        ctx.globalAlpha = this.amberFlash * 0.28;
        const grad = ctx.createRadialGradient(
          cx,
          cy,
          heroRadius * 0.7,
          cx,
          cy,
          Math.max(this.width, this.height) * 0.65
        );
        grad.addColorStop(0, "rgba(245, 158, 11, 0)");
        grad.addColorStop(1, "rgba(245, 158, 11, 0.85)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
      }
      for (const r of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth;
        ctx.shadowBlur = r.isAmber ? 10 : 18;
        ctx.shadowColor = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const p of this.sparkles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    lockedForceIds: [],
    unlockedToolIds: ["optical"],
    seenGuideIds: [],
    tutorialCompleted: false,
    lastExp: 0.2
  };
  var TUTORIAL_STEPS = [
    {
      title: "Step 1: Glide Across 61 Powers of Ten",
      body: "Drag the Cosmic Ruler slider at the bottom (or scroll / pinch / press Arrow keys) to zoom seamlessly from the microscopic Planck Length (10\u207B\xB3\u2075 m) all the way out to the Observable Universe (10\xB2\u2076 m).",
      vocab: "<strong>Scientific Notation:</strong> Every +1 step in the exponent makes things <strong>10 times bigger</strong>! 10\u2070 m is 1 meter (human scale), while 10\u2077 m is 10 million meters (Earth).",
      demoExp: 0.2
    },
    {
      title: "Step 2: Match Dominant Forces to Their Scale",
      body: "Select any Mystery Force card in the bottom deck to read its clue, glide to the scale where that force takes command, and either <strong>drag the card onto the glowing center ring</strong> or press <strong>LOCK FORCE HERE</strong>.",
      vocab: "<strong>Instant Feedback:</strong> A correct lock triggers expanding quantum rings and a science discovery. A misplacement gives a gentle amber hint so you can glide and retry right away!",
      demoExp: -15
    },
    {
      title: "Step 3: Unlock Real-World Science Tools",
      body: "As you lock forces across nature, you unlock realistic scientific instruments \u2014 Particle Accelerators, Electron Microscopes, Radio Arrays, and Cosmic Surveys \u2014 inside the <strong>\u{1F52D} Tools</strong> panel.",
      vocab: "<strong>Ready to Pilot!</strong> Start by locking any force card \u2014 try gliding to the Proton (10\u207B\xB9\u2075 m), DNA (10\u207B\u2079 m), or Planet Earth (10\u2077 m)!",
      demoExp: 7.1
    }
  ];
  var CosmicScaleGame = class {
    canvas;
    renderer;
    audio;
    screen = "title";
    paused = false;
    currentExp = 0.2;
    targetExp = 0.2;
    score = 0;
    streak = 0;
    lives = 99;
    // Gentle educational mode — retries never kick you out
    lockedForceIds = /* @__PURE__ */ new Set();
    unlockedToolIds = /* @__PURE__ */ new Set(["optical"]);
    seenGuideIds = /* @__PURE__ */ new Set();
    activeTool = "optical";
    selectedForceId = null;
    tutorialCompleted = false;
    tutorialStep = -1;
    bestScore = 0;
    // Drag state
    draggingForce = null;
    isDraggingSlider = false;
    toastTimer = 0;
    guideTimer = 0;
    lastRegimeId = "";
    lastFrameTime = 0;
    rafId = 0;
    // Touch pinch zoom state
    activePointers = /* @__PURE__ */ new Map();
    lastPinchDist = 0;
    // DOM refs
    elTitleOverlay;
    elUiLayer;
    elBtnStart;
    elBtnContinue;
    elSciValue;
    elRegimeBadge;
    elNearestLabel;
    elForcesProgress;
    elScoreValue;
    elBtnTools;
    elBtnTutorial;
    elBtnMute;
    elRulerWrap;
    elRulerFill;
    elRulerBands;
    elRulerThumb;
    elRulerTicks;
    elBtnZoomIn;
    elBtnZoomOut;
    elForceDeck;
    elClueBar;
    elClueTitle;
    elClueDesc;
    elBtnLockForce;
    elFeedbackToast;
    elDragGhost;
    elGuidePopup;
    elGuideTitle;
    elGuideBody;
    elGuideVocab;
    elBtnCloseGuide;
    elTutorialModal;
    elTutTitle;
    elTutBody;
    elTutVocab;
    elTutDots;
    elBtnTutBack;
    elBtnTutNext;
    elBtnTutSkip;
    elToolsModal;
    elToolsList;
    elBtnCloseTools;
    elVictoryModal;
    elVictorySummary;
    elBtnFreeExplore;
    elBtnPlayAgain;
    constructor() {
      this.canvas = document.getElementById("cosmic-canvas");
      this.renderer = new CosmicRenderer(this.canvas);
      this.audio = new CosmicAudio();
      this.bindDom();
      this.buildRulerTicks();
      this.buildForceDeck();
      this.bindEvents();
      this.registerWindowHandle();
    }
    bindDom() {
      const byId = (id) => document.getElementById(id);
      this.elTitleOverlay = byId("title-overlay");
      this.elUiLayer = byId("ui-layer");
      this.elBtnStart = byId("btn-start");
      this.elBtnContinue = byId("btn-continue");
      this.elSciValue = byId("sci-value");
      this.elRegimeBadge = byId("regime-badge");
      this.elNearestLabel = byId("nearest-label");
      this.elForcesProgress = byId("forces-progress");
      this.elScoreValue = byId("score-value");
      this.elBtnTools = byId("btn-tools");
      this.elBtnTutorial = byId("btn-tutorial");
      this.elBtnMute = byId("btn-mute");
      this.elRulerWrap = byId("ruler-track-wrap");
      this.elRulerFill = byId("ruler-fill");
      this.elRulerBands = byId("ruler-bands");
      this.elRulerThumb = byId("ruler-thumb");
      this.elRulerTicks = byId("ruler-ticks");
      this.elBtnZoomIn = byId("btn-zoom-in");
      this.elBtnZoomOut = byId("btn-zoom-out");
      this.elForceDeck = byId("force-deck");
      this.elClueBar = byId("clue-bar");
      this.elClueTitle = byId("clue-title");
      this.elClueDesc = byId("clue-desc");
      this.elBtnLockForce = byId("btn-lock-force");
      this.elFeedbackToast = byId("feedback-toast");
      this.elDragGhost = byId("drag-ghost");
      this.elGuidePopup = byId("guide-popup");
      this.elGuideTitle = byId("guide-popup-title");
      this.elGuideBody = byId("guide-popup-body");
      this.elGuideVocab = byId("guide-popup-vocab");
      this.elBtnCloseGuide = byId("btn-close-guide");
      this.elTutorialModal = byId("tutorial-modal");
      this.elTutTitle = byId("tut-title");
      this.elTutBody = byId("tut-body");
      this.elTutVocab = byId("tut-vocab");
      this.elTutDots = byId("tut-dots");
      this.elBtnTutBack = byId("btn-tut-back");
      this.elBtnTutNext = byId("btn-tut-next");
      this.elBtnTutSkip = byId("btn-tut-skip");
      this.elToolsModal = byId("tools-modal");
      this.elToolsList = byId("tools-list");
      this.elBtnCloseTools = byId("btn-close-tools");
      this.elVictoryModal = byId("victory-modal");
      this.elVictorySummary = byId("victory-summary");
      this.elBtnFreeExplore = byId("btn-free-explore");
      this.elBtnPlayAgain = byId("btn-play-again");
    }
    async init() {
      this.handleResize();
      window.addEventListener("resize", () => this.handleResize());
      await Promise.all([
        document.fonts?.ready ?? Promise.resolve(),
        this.renderer.loadAssets(),
        this.audio.preload(),
        this.hydrateSave()
      ]);
      this.updateMuteButton();
      this.renderRulerBands();
      this.updateHud();
      registerAutoSave(() => ({ cosmic_scale_save: this.buildSaveSnapshot() }), {
        intervalMs: 12e3
      });
      this.lastFrameTime = performance.now();
      this.rafId = requestAnimationFrame((now) => this.loop(now));
    }
    async hydrateSave() {
      const raw = await loadState("cosmic_scale_save", DEFAULT_SAVE);
      if (!raw || typeof raw !== "object") return;
      this.bestScore = Number.isFinite(raw.bestScore) ? raw.bestScore : 0;
      this.tutorialCompleted = Boolean(raw.tutorialCompleted);
      if (Array.isArray(raw.lockedForceIds) && raw.lockedForceIds.length > 0) {
        for (const id of raw.lockedForceIds) {
          if (FORCE_CHALLENGES.some((f) => f.id === id)) {
            this.lockedForceIds.add(id);
          }
        }
        if (Array.isArray(raw.unlockedToolIds)) {
          for (const t of raw.unlockedToolIds) {
            if (SCIENCE_TOOLS.some((tool) => tool.id === t)) {
              this.unlockedToolIds.add(t);
            }
          }
        }
        if (Array.isArray(raw.seenGuideIds)) {
          for (const g of raw.seenGuideIds) this.seenGuideIds.add(g);
        }
        if (Number.isFinite(raw.lastExp)) {
          this.currentExp = this.clampExp(raw.lastExp);
          this.targetExp = this.currentExp;
        }
        if (this.lockedForceIds.size > 0 && this.lockedForceIds.size < FORCE_CHALLENGES.length) {
          this.elBtnContinue.classList.remove("hidden");
        }
      }
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        bestScore: Math.max(this.bestScore, this.score),
        lockedForceIds: Array.from(this.lockedForceIds),
        unlockedToolIds: Array.from(this.unlockedToolIds),
        seenGuideIds: Array.from(this.seenGuideIds),
        tutorialCompleted: this.tutorialCompleted,
        lastExp: Math.round(this.targetExp * 100) / 100
      };
    }
    persistSave() {
      void saveState("cosmic_scale_save", this.buildSaveSnapshot());
    }
    handleResize() {
      this.renderer.resize(window.innerWidth, window.innerHeight);
    }
    expToPercent(exp) {
      return (exp - MIN_EXP) / (MAX_EXP - MIN_EXP) * 100;
    }
    clampExp(exp) {
      return Math.max(MIN_EXP, Math.min(MAX_EXP, exp));
    }
    buildRulerTicks() {
      this.elRulerTicks.innerHTML = "";
      const keepAlways = /* @__PURE__ */ new Set(["planck", "proton", "human", "earth", "milky_way", "universe"]);
      for (const m of MILESTONES) {
        if (!m.showOnRuler) continue;
        const tick = document.createElement("button");
        tick.type = "button";
        tick.className = "ruler-tick" + (keepAlways.has(m.id) ? "" : " hide-narrow");
        tick.style.left = `${this.expToPercent(m.exp)}%`;
        if (m.exp <= MIN_EXP + 0.5) {
          tick.style.transform = "translateX(0%)";
        } else if (m.exp >= MAX_EXP - 0.5) {
          tick.style.transform = "translateX(-100%)";
        }
        tick.innerHTML = `10<sup>${Math.round(m.exp)}</sup>`;
        tick.title = `${m.name} (${m.displaySize})`;
        tick.addEventListener("click", (e) => {
          e.stopPropagation();
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          this.setTargetExp(m.exp);
        });
        this.elRulerTicks.appendChild(tick);
      }
    }
    renderRulerBands() {
      this.elRulerBands.innerHTML = "";
      for (const f of FORCE_CHALLENGES) {
        if (!this.lockedForceIds.has(f.id)) continue;
        const band = document.createElement("div");
        band.className = "ruler-band";
        const left = this.expToPercent(f.minExp);
        const right = this.expToPercent(f.maxExp);
        band.style.left = `${left}%`;
        band.style.width = `${Math.max(1.5, right - left)}%`;
        band.style.background = f.color;
        this.elRulerBands.appendChild(band);
      }
    }
    buildForceDeck() {
      this.elForceDeck.innerHTML = "";
      for (const f of FORCE_CHALLENGES) {
        const card = document.createElement("div");
        card.className = "force-card";
        card.dataset.forceId = f.id;
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        const icon = document.createElement("div");
        icon.className = "force-icon";
        icon.style.color = f.color;
        icon.textContent = f.icon;
        const info = document.createElement("div");
        info.className = "force-card-info";
        const name = document.createElement("div");
        name.className = "force-card-name";
        name.textContent = f.shortName;
        const status = document.createElement("div");
        status.className = "force-card-status";
        status.textContent = "Drag or Tap";
        info.appendChild(name);
        info.appendChild(status);
        card.appendChild(icon);
        card.appendChild(info);
        this.wireForceCard(card, f);
        this.elForceDeck.appendChild(card);
      }
      this.refreshForceDeckStyles();
    }
    wireForceCard(card, force) {
      let startX = 0;
      let startY = 0;
      let moved = false;
      card.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        this.audio.unlockAndStartBgm();
        startX = e.clientX;
        startY = e.clientY;
        moved = false;
        if (this.lockedForceIds.has(force.id)) {
          this.audio.playClick();
          this.setTargetExp(force.idealExp);
          this.showToast(`\u2713 ${force.name}: ${force.discoveryFact}`, "success", 5.5);
          return;
        }
        card.setPointerCapture(e.pointerId);
        const onMove = (ev) => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (!moved && Math.hypot(dx, dy) > 10 && Math.abs(dy) > Math.abs(dx) * 0.6) {
            moved = true;
            this.draggingForce = force;
            this.selectForce(force.id);
            this.elDragGhost.innerHTML = `<span style="color:${force.color}">${force.icon}</span> ${force.name}`;
            this.elDragGhost.classList.remove("hidden");
          }
          if (this.draggingForce) {
            this.elDragGhost.style.left = `${ev.clientX}px`;
            this.elDragGhost.style.top = `${ev.clientY}px`;
          }
        };
        const onUp = (ev) => {
          card.removeEventListener("pointermove", onMove);
          card.removeEventListener("pointerup", onUp);
          card.removeEventListener("pointercancel", onUp);
          if (this.draggingForce) {
            this.elDragGhost.classList.add("hidden");
            const dropForce = this.draggingForce;
            this.draggingForce = null;
            const dockRect = document.getElementById("bottom-dock").getBoundingClientRect();
            if (ev.clientY < dockRect.top - 10) {
              this.tryMatchForce(dropForce.id);
            }
          } else {
            this.audio.playClick();
            this.selectForce(this.selectedForceId === force.id ? null : force.id);
          }
        };
        card.addEventListener("pointermove", onMove);
        card.addEventListener("pointerup", onUp);
        card.addEventListener("pointercancel", onUp);
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.selectForce(force.id);
        }
      });
    }
    refreshForceDeckStyles() {
      const cards = this.elForceDeck.querySelectorAll(".force-card");
      cards.forEach((card) => {
        const id = card.dataset.forceId || "";
        const locked = this.lockedForceIds.has(id);
        const selected = this.selectedForceId === id;
        card.classList.toggle("locked", locked);
        card.classList.toggle("selected", selected && !locked);
        const status = card.querySelector(".force-card-status");
        if (status) {
          status.textContent = locked ? "\u2713 Locked" : selected ? "Ready to Lock" : "Drag or Tap";
        }
      });
    }
    selectForce(forceId) {
      this.selectedForceId = forceId;
      this.refreshForceDeckStyles();
      if (!forceId) {
        this.elClueBar.classList.add("hidden");
        return;
      }
      const force = FORCE_CHALLENGES.find((f) => f.id === forceId);
      if (!force || this.lockedForceIds.has(force.id)) {
        this.elClueBar.classList.add("hidden");
        return;
      }
      this.elClueTitle.innerHTML = `<span style="color:${force.color}">${force.icon} ${force.name}</span> \u2014 ${force.plainTerm}`;
      this.elClueDesc.textContent = `Mystery Clue: ${force.clue}`;
      this.elClueBar.style.borderColor = force.color;
      this.elClueBar.classList.remove("hidden");
    }
    bindEvents() {
      this.elBtnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.startMission(true);
      });
      this.elBtnContinue.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.startMission(false);
      });
      this.elBtnLockForce.addEventListener("click", () => {
        if (!this.selectedForceId) return;
        this.audio.unlockAndStartBgm();
        this.tryMatchForce(this.selectedForceId);
      });
      this.canvas.addEventListener("click", (e) => {
        if (this.screen !== "playing" || !this.selectedForceId) return;
        const { cx, cy, heroRadius } = this.renderer.getCenter();
        const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
        if (dist <= heroRadius * 1.35) {
          this.audio.unlockAndStartBgm();
          this.tryMatchForce(this.selectedForceId);
        }
      });
      const updateSliderFromPointer = (clientX) => {
        const rect = this.elRulerWrap.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
        const exp = MIN_EXP + ratio * (MAX_EXP - MIN_EXP);
        this.setTargetExp(exp);
      };
      this.elRulerWrap.addEventListener("pointerdown", (e) => {
        if (e.target.classList.contains("ruler-tick")) return;
        this.audio.unlockAndStartBgm();
        this.isDraggingSlider = true;
        this.elRulerWrap.setPointerCapture(e.pointerId);
        updateSliderFromPointer(e.clientX);
      });
      this.elRulerWrap.addEventListener("pointermove", (e) => {
        if (!this.isDraggingSlider) return;
        updateSliderFromPointer(e.clientX);
      });
      const endSliderDrag = () => {
        this.isDraggingSlider = false;
      };
      this.elRulerWrap.addEventListener("pointerup", endSliderDrag);
      this.elRulerWrap.addEventListener("pointercancel", endSliderDrag);
      this.elBtnZoomIn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.setTargetExp(this.targetExp - 1.5);
      });
      this.elBtnZoomOut.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.setTargetExp(this.targetExp + 1.5);
      });
      this.canvas.addEventListener(
        "wheel",
        (e) => {
          if (this.screen !== "playing") return;
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          const delta = Math.sign(e.deltaY) * 0.85;
          this.setTargetExp(this.targetExp + delta);
        },
        { passive: false }
      );
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        this.audio.unlockAndStartBgm();
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activePointers.size === 2) {
          const pts = Array.from(this.activePointers.values());
          this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.activePointers.has(e.pointerId)) return;
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activePointers.size === 2) {
          const pts = Array.from(this.activePointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this.lastPinchDist > 0) {
            const delta = (this.lastPinchDist - dist) * 0.04;
            this.setTargetExp(this.targetExp + delta);
          }
          this.lastPinchDist = dist;
        }
      });
      const releaseCanvasPointer = (e) => {
        this.activePointers.delete(e.pointerId);
        if (this.activePointers.size < 2) this.lastPinchDist = 0;
      };
      this.canvas.addEventListener("pointerup", releaseCanvasPointer);
      this.canvas.addEventListener("pointercancel", releaseCanvasPointer);
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startMission(true);
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "+" || e.key === "=") {
          e.preventDefault();
          this.setTargetExp(this.targetExp + 1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "-") {
          e.preventDefault();
          this.setTargetExp(this.targetExp - 1);
        } else if (e.key >= "1" && e.key <= "6") {
          const idx = Number(e.key) - 1;
          const f = FORCE_CHALLENGES[idx];
          if (f && !this.lockedForceIds.has(f.id)) {
            this.audio.playClick();
            this.selectForce(f.id);
          }
        } else if ((e.key === "Enter" || e.key === " ") && this.selectedForceId && this.tutorialStep < 0) {
          e.preventDefault();
          this.tryMatchForce(this.selectedForceId);
        } else if (e.key === "Escape") {
          this.closeAllModals();
        }
      });
      this.elBtnMute.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.elBtnTutorial.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.openTutorial(0);
      });
      this.elBtnTools.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.elBtnTools.classList.remove("highlight");
        this.openToolsModal();
      });
      this.elBtnCloseGuide.addEventListener("click", () => {
        this.elGuidePopup.classList.add("hidden");
      });
      this.elBtnTutSkip.addEventListener("click", () => {
        this.audio.playClick();
        this.finishTutorial();
      });
      this.elBtnTutBack.addEventListener("click", () => {
        this.audio.playClick();
        if (this.tutorialStep > 0) this.openTutorial(this.tutorialStep - 1);
      });
      this.elBtnTutNext.addEventListener("click", () => {
        this.audio.playClick();
        if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
          this.openTutorial(this.tutorialStep + 1);
        } else {
          this.finishTutorial();
        }
      });
      this.elBtnCloseTools.addEventListener("click", () => {
        this.audio.playClick();
        this.elToolsModal.classList.add("hidden");
      });
      this.elToolsModal.addEventListener("click", (e) => {
        if (e.target === this.elToolsModal) this.elToolsModal.classList.add("hidden");
      });
      this.elBtnFreeExplore.addEventListener("click", () => {
        this.audio.playClick();
        this.screen = "playing";
        this.elVictoryModal.classList.add("hidden");
      });
      this.elBtnPlayAgain.addEventListener("click", () => {
        this.audio.playClick();
        this.resetRun();
      });
    }
    closeAllModals() {
      this.elToolsModal.classList.add("hidden");
      this.elGuidePopup.classList.add("hidden");
      if (this.tutorialStep >= 0) this.finishTutorial();
    }
    startMission(fresh = false) {
      if (fresh) {
        this.lockedForceIds.clear();
        this.unlockedToolIds = /* @__PURE__ */ new Set(["optical"]);
        this.seenGuideIds.clear();
        this.activeTool = "optical";
        this.score = 0;
        this.streak = 0;
        this.currentExp = 0.2;
        this.targetExp = 0.2;
        void deleteState("cosmic_scale_save");
      }
      this.screen = "playing";
      this.elTitleOverlay.classList.add("hidden");
      this.elUiLayer.classList.remove("hidden");
      this.elVictoryModal.classList.add("hidden");
      this.renderRulerBands();
      this.refreshForceDeckStyles();
      this.updateHud();
      const nextForce = FORCE_CHALLENGES.find((f) => !this.lockedForceIds.has(f.id));
      if (nextForce) this.selectForce(nextForce.id);
      if (!this.tutorialCompleted && fresh) {
        this.openTutorial(0);
      }
    }
    resetRun() {
      this.tutorialCompleted = true;
      this.startMission(true);
    }
    openTutorial(step) {
      this.tutorialStep = step;
      const data = TUTORIAL_STEPS[step];
      this.elTutTitle.textContent = data.title;
      this.elTutBody.innerHTML = data.body;
      this.elTutVocab.innerHTML = data.vocab;
      this.setTargetExp(data.demoExp);
      this.elTutDots.innerHTML = "";
      for (let i = 0; i < TUTORIAL_STEPS.length; i++) {
        const dot = document.createElement("div");
        dot.className = "step-dot" + (i === step ? " active" : "");
        this.elTutDots.appendChild(dot);
      }
      this.elBtnTutBack.classList.toggle("hidden", step === 0);
      this.elBtnTutNext.textContent = step === TUTORIAL_STEPS.length - 1 ? "Start Exploring! \u2192" : "Next Step \u2192";
      this.elClueBar.classList.add("hidden");
      this.elTutorialModal.classList.remove("hidden");
    }
    finishTutorial() {
      this.tutorialStep = -1;
      this.tutorialCompleted = true;
      this.elTutorialModal.classList.add("hidden");
      if (this.selectedForceId) {
        this.selectForce(this.selectedForceId);
      }
      this.persistSave();
    }
    openToolsModal() {
      this.elToolsList.innerHTML = "";
      for (const tool of SCIENCE_TOOLS) {
        const unlocked = this.unlockedToolIds.has(tool.id);
        const isActive = this.activeTool === tool.id;
        const row = document.createElement("div");
        row.className = "tool-row" + (unlocked ? "" : " locked-tool") + (isActive ? " active-tool" : "");
        const info = document.createElement("div");
        info.innerHTML = `
        <div class="tool-scale">${tool.scaleRange}</div>
        <h4>${tool.icon} ${tool.name}</h4>
        <p>${unlocked ? tool.description : `\u{1F512} ${tool.unlockRequirement}`}</p>
        ${unlocked ? `<p style="color:#7dd3fc;margin-top:4px;font-size:12px;">${tool.workflowTip}</p>` : ""}
      `;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = isActive ? "primary-btn" : "secondary-btn";
        btn.style.minHeight = "38px";
        btn.style.padding = "6px 12px";
        btn.style.fontSize = "13px";
        btn.disabled = !unlocked;
        btn.textContent = isActive ? "Active" : unlocked ? "Use Tool" : "Locked";
        btn.addEventListener("click", () => {
          if (!unlocked) return;
          this.audio.playClick();
          this.activeTool = tool.id;
          this.openToolsModal();
          this.showToast(`${tool.icon} ${tool.name} HUD overlay activated!`, "info", 3.2);
        });
        row.appendChild(info);
        row.appendChild(btn);
        this.elToolsList.appendChild(row);
      }
      this.elToolsModal.classList.remove("hidden");
    }
    setTargetExp(exp) {
      this.targetExp = this.clampExp(exp);
    }
    tryMatchForce(forceId) {
      const force = FORCE_CHALLENGES.find((f) => f.id === forceId);
      if (!force || this.lockedForceIds.has(force.id)) return false;
      const exp = this.currentExp;
      const isCorrect = exp >= force.minExp && exp <= force.maxExp;
      if (isCorrect) {
        this.lockedForceIds.add(force.id);
        this.streak += 1;
        this.score += 150 + this.streak * 25;
        this.bestScore = Math.max(this.bestScore, this.score);
        this.renderer.triggerMatchEffect(force.color);
        this.audio.playMatch();
        let unlockMsg = "";
        if (force.unlocksToolId && !this.unlockedToolIds.has(force.unlocksToolId)) {
          this.unlockedToolIds.add(force.unlocksToolId);
          const tool = SCIENCE_TOOLS.find((t) => t.id === force.unlocksToolId);
          if (tool) {
            this.activeTool = tool.id;
            this.elBtnTools.classList.add("highlight");
            this.audio.playToolUnlock();
            unlockMsg = ` Unlocked Tool: ${tool.icon} ${tool.name}!`;
          }
        }
        this.showToast(
          `\u2726 ${force.name} Locked! ${force.discoveryFact}${unlockMsg}`,
          "success",
          6.5
        );
        this.renderRulerBands();
        this.refreshForceDeckStyles();
        this.updateHud();
        this.persistSave();
        const nextForce = FORCE_CHALLENGES.find((f) => !this.lockedForceIds.has(f.id));
        if (nextForce) {
          this.selectForce(nextForce.id);
        } else {
          this.selectForce(null);
          this.triggerVictory();
        }
        return true;
      } else {
        this.streak = 0;
        this.renderer.triggerRetryEffect();
        this.audio.playRetry();
        const direction = exp < force.minExp ? "Zoom OUT (larger, slide right \u2192)" : "Zoom IN (smaller, slide left \u2190)";
        this.showToast(
          `Not quite! ${force.name} commands a different scale. Hint: ${direction}. ${force.clue}`,
          "amber",
          5
        );
        return false;
      }
    }
    triggerVictory() {
      this.screen = "gameover";
      this.elVictorySummary.innerHTML = `You locked all <strong>${FORCE_CHALLENGES.length} fundamental forces</strong> across 61 orders of magnitude with a score of <strong>${this.score}</strong> and unlocked all <strong>${this.unlockedToolIds.size} real-world scientific tools</strong>!`;
      this.elVictoryModal.classList.remove("hidden");
    }
    showToast(text, kind, durationSec) {
      this.elFeedbackToast.textContent = text;
      this.elFeedbackToast.className = kind === "info" ? "" : kind;
      this.elFeedbackToast.classList.remove("hidden");
      this.toastTimer = durationSec;
    }
    checkRegimeDiscovery() {
      if (this.screen !== "playing" || this.tutorialStep >= 0) return;
      const regime = getRegimeForExp(this.currentExp);
      if (regime.id === this.lastRegimeId) return;
      this.lastRegimeId = regime.id;
      if (!this.seenGuideIds.has(regime.id)) {
        this.seenGuideIds.add(regime.id);
        this.elGuideTitle.textContent = regime.title;
        this.elGuideTitle.style.color = regime.accentColor;
        this.elGuidePopup.style.borderColor = regime.accentColor;
        this.elGuideBody.textContent = regime.summary;
        this.elGuideVocab.innerHTML = `<strong>${regime.vocabTerm}:</strong> ${regime.vocabDef}`;
        this.elGuidePopup.classList.remove("hidden");
        this.guideTimer = 8.5;
      }
    }
    updateHud() {
      const expStr = formatSciExponent(this.currentExp);
      this.elSciValue.innerHTML = `10<sup>${expStr}</sup> m`;
      const regime = getRegimeForExp(this.currentExp);
      this.elRegimeBadge.textContent = regime.title.split("(")[0].trim();
      this.elRegimeBadge.style.color = regime.accentColor;
      const nearest = getNearestMilestone(this.currentExp);
      this.elNearestLabel.textContent = `Near: ${nearest.name} (${nearest.displaySize})`;
      this.elForcesProgress.textContent = `${this.lockedForceIds.size}/${FORCE_CHALLENGES.length}`;
      this.elScoreValue.textContent = String(this.score);
      const pct = this.expToPercent(this.currentExp);
      this.elRulerThumb.style.left = `${pct}%`;
      this.elRulerFill.style.width = `${pct}%`;
      this.elRulerWrap.setAttribute("aria-valuenow", String(Math.round(this.currentExp * 10) / 10));
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.elBtnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      this.elBtnMute.title = muted ? "Unmute Audio" : "Mute Audio";
    }
    stepSimulation(dt) {
      const clampedDt = Math.min(0.05, Math.max(1e-3, dt));
      if (this.screen === "title") {
        const t = performance.now() * 22e-5;
        this.targetExp = Math.sin(t) * 18 + 2;
        this.currentExp += (this.targetExp - this.currentExp) * Math.min(1, clampedDt * 2.5);
      } else {
        const diff = this.targetExp - this.currentExp;
        if (Math.abs(diff) > 2e-3) {
          this.currentExp += diff * Math.min(1, clampedDt * 11.5);
          this.audio.playTick(this.currentExp);
        } else {
          this.currentExp = this.targetExp;
        }
        this.checkRegimeDiscovery();
      }
      if (this.toastTimer > 0) {
        this.toastTimer -= clampedDt;
        if (this.toastTimer <= 0) {
          this.elFeedbackToast.classList.add("hidden");
        }
      }
      if (this.guideTimer > 0) {
        this.guideTimer -= clampedDt;
        if (this.guideTimer <= 0) {
          this.elGuidePopup.classList.add("hidden");
        }
      }
      this.renderer.update(clampedDt);
      if (this.screen !== "title") {
        this.updateHud();
      }
    }
    renderFrame() {
      this.renderer.render({
        currentExp: this.currentExp,
        activeTool: this.activeTool,
        isDraggingCard: this.draggingForce !== null,
        hasSelectedForce: this.selectedForceId !== null,
        lockedForceIds: Array.from(this.lockedForceIds),
        hideMilestoneLabel: this.toastTimer > 0
      });
    }
    loop(now) {
      const dt = (now - this.lastFrameTime) / 1e3;
      this.lastFrameTime = now;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
    getSnapshot() {
      const regime = getRegimeForExp(this.currentExp);
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        streak: this.streak,
        currentExp: Math.round(this.currentExp * 100) / 100,
        targetExp: Math.round(this.targetExp * 100) / 100,
        lockedCount: this.lockedForceIds.size,
        totalForces: FORCE_CHALLENGES.length,
        lockedForceIds: Array.from(this.lockedForceIds),
        unlockedToolIds: Array.from(this.unlockedToolIds),
        activeTool: this.activeTool,
        selectedForceId: this.selectedForceId,
        tutorialStep: this.tutorialStep,
        player: {
          exp: Math.round(this.currentExp * 100) / 100,
          regime: regime.id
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
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(stepDt);
          }
          self.renderFrame();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
          self.lastFrameTime = performance.now();
        },
        setScale(exp) {
          const clamped = self.clampExp(exp);
          self.targetExp = clamped;
          self.currentExp = clamped;
          self.updateHud();
          self.renderFrame();
        },
        tryMatchForce(forceId) {
          return self.tryMatchForce(forceId);
        },
        startMission() {
          self.startMission(true);
        }
      };
    }
  };
  var game = new CosmicScaleGame();
  void game.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIENvc21pY0F1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0VGlja0V4cCA9IDA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zOCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY29zbWljX3NjYWxlX3pvb21lcl9tdXRlJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2Nvc21pY19hbWJpZW50Lm1wMycsXG4gICAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3RpY2sud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG4gICAgICBtYXRjaDogJ2Fzc2V0cy9hdWRpby9tYXRjaF9jaGltZS53YXYnLFxuICAgICAgcmV0cnk6ICdhc3NldHMvYXVkaW8vcmV0cnlfY2hpbWUud2F2JyxcbiAgICAgIHVubG9jazogJ2Fzc2V0cy9hdWRpby90b29sX3VubG9jay53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9jaygpLnRoZW4oKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA5MDAgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwbGF5VGljayhleHA6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGludGVnZXJTdGVwID0gTWF0aC5mbG9vcihleHApO1xuICAgIGlmIChpbnRlZ2VyU3RlcCAhPT0gdGhpcy5sYXN0VGlja0V4cCkge1xuICAgICAgdGhpcy5sYXN0VGlja0V4cCA9IGludGVnZXJTdGVwO1xuICAgICAgLy8gUGl0Y2ggZ2VudGx5IHJpc2VzIGZyb20gbWljcm9zY29waWMgKC0zNSkgdG8gY29zbWljICgrMjYpXG4gICAgICBjb25zdCBub3JtID0gKGV4cCArIDM1KSAvIDYxO1xuICAgICAgY29uc3QgcmF0ZSA9IDAuOCArIG5vcm0gKiAwLjU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7IHZvbHVtZTogMC4yNSwgcmF0ZSwgbWluR2FwTXM6IDU1IH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNDUsIGppdHRlcjogMC4wNCwgbWluR2FwTXM6IDUwIH0pO1xuICB9XG5cbiAgcGxheU1hdGNoKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbWF0Y2gnLCB7IHZvbHVtZTogMC43NSwgbWluR2FwTXM6IDEyMCB9KTtcbiAgfVxuXG4gIHBsYXlSZXRyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3JldHJ5JywgeyB2b2x1bWU6IDAuNTUsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwbGF5VG9vbFVubG9jaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VubG9jaycsIHsgdm9sdW1lOiAwLjcyLCBtaW5HYXBNczogMTUwIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBGb3JjZUNoYWxsZW5nZSwgTWlsZXN0b25lLCBSZWdpbWVHdWlkZSwgU2NpZW5jZVRvb2wgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE1JTl9FWFAgPSAtMzU7XG5leHBvcnQgY29uc3QgTUFYX0VYUCA9IDI2O1xuXG5leHBvcnQgY29uc3QgU1BSSVRFX01BTklGRVNUOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiYWNrZHJvcDogJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb3NtaWNfYmFja2Ryb3AucG5nJyxcbiAgcGxhbmNrX2ZvYW06ICdhc3NldHMvc3ByaXRlcy9wbGFuY2tfZm9hbS5wbmcnLFxuICBwcm90b25fcXVhcmtzOiAnYXNzZXRzL3Nwcml0ZXMvcHJvdG9uX3F1YXJrcy5wbmcnLFxuICBkbmFfaGVsaXg6ICdhc3NldHMvc3ByaXRlcy9kbmFfaGVsaXgucG5nJyxcbiAgaHVtYW5fZXhwbG9yZXI6ICdhc3NldHMvc3ByaXRlcy9odW1hbl9leHBsb3Jlci5wbmcnLFxuICBlYXJ0aF9wbGFuZXQ6ICdhc3NldHMvc3ByaXRlcy9lYXJ0aF9wbGFuZXQucG5nJyxcbiAgbWlsa3lfd2F5OiAnYXNzZXRzL3Nwcml0ZXMvbWlsa3lfd2F5LnBuZycsXG4gIGNvc21pY193ZWI6ICdhc3NldHMvc3ByaXRlcy9jb3NtaWNfd2ViLnBuZycsXG59O1xuXG5leHBvcnQgY29uc3QgTUlMRVNUT05FUzogTWlsZXN0b25lW10gPSBbXG4gIHtcbiAgICBpZDogJ3BsYW5jaycsXG4gICAgbmFtZTogJ1BsYW5jayBMZW5ndGgnLFxuICAgIGV4cDogLTM1LFxuICAgIGRpc3BsYXlTaXplOiAnMS42IFx1MDBENyAxMFx1MjA3Qlx1MDBCM1x1MjA3NSBtJyxcbiAgICBwbGFpbkNvbXBhcmU6ICdTbWFsbGVzdCBtZWFuaW5nZnVsIHBpeGVsIG9mIHNwYWNlLXRpbWUgaXRzZWxmJyxcbiAgICBzcHJpdGVLZXk6ICdwbGFuY2tfZm9hbScsXG4gICAgY29sb3I6ICcjYzA4NGZjJyxcbiAgICByZWdpbWVJZDogJ3BsYW5ja19yZWdpbWUnLFxuICAgIHNob3dPblJ1bGVyOiB0cnVlLFxuICAgIHNob3J0TGFiZWw6ICdQbGFuY2snLFxuICB9LFxuICB7XG4gICAgaWQ6ICdxdWFya19yYW5nZScsXG4gICAgbmFtZTogJ1F1YXJrICYgV2VhayBGaWVsZCcsXG4gICAgZXhwOiAtMTcuNSxcbiAgICBkaXNwbGF5U2l6ZTogJ34xMFx1MjA3Qlx1MDBCOVx1MjA3OCBtJyxcbiAgICBwbGFpbkNvbXBhcmU6ICdUaW55IHpvbmUgd2hlcmUgcGFydGljbGVzIHRyYW5zZm9ybSBkdXJpbmcgcmFkaW9hY3RpdmUgZGVjYXknLFxuICAgIHZlY3RvclR5cGU6ICdxdWFya19yYW5nZScsXG4gICAgY29sb3I6ICcjZjQ3MmI2JyxcbiAgICByZWdpbWVJZDogJ3N1YmF0b21pY19yZWdpbWUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwcm90b24nLFxuICAgIG5hbWU6ICdQcm90b24nLFxuICAgIGV4cDogLTE1LFxuICAgIGRpc3BsYXlTaXplOiAnMS43IFx1MDBENyAxMFx1MjA3Qlx1MDBCOVx1MjA3NSBtJyxcbiAgICBwbGFpbkNvbXBhcmU6ICdIZWFydCBvZiBhbiBhdG9tOiAzIHF1YXJrcyBib3VuZCB0aWdodCBieSBnbHVvbnMnLFxuICAgIHNwcml0ZUtleTogJ3Byb3Rvbl9xdWFya3MnLFxuICAgIGNvbG9yOiAnI2ZiNzE4NScsXG4gICAgcmVnaW1lSWQ6ICdzdWJhdG9taWNfcmVnaW1lJyxcbiAgICBzaG93T25SdWxlcjogdHJ1ZSxcbiAgICBzaG9ydExhYmVsOiAnUHJvdG9uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYXRvbScsXG4gICAgbmFtZTogJ0h5ZHJvZ2VuIEF0b20nLFxuICAgIGV4cDogLTEwLFxuICAgIGRpc3BsYXlTaXplOiAnMS4wIFx1MDBENyAxMFx1MjA3Qlx1MDBCOVx1MjA3MCBtJyxcbiAgICBwbGFpbkNvbXBhcmU6ICdBIG1pbGxpb24gdGltZXMgdGhpbm5lciB0aGFuIGEgc2luZ2xlIHNoZWV0IG9mIHBhcGVyJyxcbiAgICB2ZWN0b3JUeXBlOiAnYXRvbScsXG4gICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICByZWdpbWVJZDogJ21vbGVjdWxhcl9yZWdpbWUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkbmEnLFxuICAgIG5hbWU6ICdETkEgRG91YmxlIEhlbGl4JyxcbiAgICBleHA6IC04LjYsXG4gICAgZGlzcGxheVNpemU6ICcyLjUgXHUwMEQ3IDEwXHUyMDdCXHUyMDc5IG0nLFxuICAgIHBsYWluQ29tcGFyZTogJ1dpZHRoIG9mIHRoZSB0d2lzdGVkIGluc3RydWN0aW9uIGNvZGUgaW5zaWRlIGV2ZXJ5IGxpdmluZyBjZWxsJyxcbiAgICBzcHJpdGVLZXk6ICdkbmFfaGVsaXgnLFxuICAgIGNvbG9yOiAnIzIyZDNlZScsXG4gICAgcmVnaW1lSWQ6ICdtb2xlY3VsYXJfcmVnaW1lJyxcbiAgICBzaG93T25SdWxlcjogdHJ1ZSxcbiAgICBzaG9ydExhYmVsOiAnRE5BJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2VsbCcsXG4gICAgbmFtZTogJ0h1bWFuIEJsb29kIENlbGwnLFxuICAgIGV4cDogLTUuMSxcbiAgICBkaXNwbGF5U2l6ZTogJzggXHUwMEQ3IDEwXHUyMDdCXHUyMDc2IG0nLFxuICAgIHBsYWluQ29tcGFyZTogJ0Fib3V0IG9uZS10ZW50aCB0aGUgd2lkdGggb2YgYSBodW1hbiBoYWlyJyxcbiAgICB2ZWN0b3JUeXBlOiAnY2VsbCcsXG4gICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICByZWdpbWVJZDogJ21vbGVjdWxhcl9yZWdpbWUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdodW1hbicsXG4gICAgbmFtZTogJ0h1bWFuIEV4cGxvcmVyJyxcbiAgICBleHA6IDAuMixcbiAgICBkaXNwbGF5U2l6ZTogJzEuNyBcdTAwRDcgMTBcdTIwNzAgbScsXG4gICAgcGxhaW5Db21wYXJlOiAnT3VyIGV2ZXJ5ZGF5IHdvcmxkIFx1MjAxNCBhYm91dCAxLjcgbWV0ZXJzIHRhbGwnLFxuICAgIHNwcml0ZUtleTogJ2h1bWFuX2V4cGxvcmVyJyxcbiAgICBjb2xvcjogJyM2MGE1ZmEnLFxuICAgIHJlZ2ltZUlkOiAnaHVtYW5fcmVnaW1lJyxcbiAgICBzaG93T25SdWxlcjogdHJ1ZSxcbiAgICBzaG9ydExhYmVsOiAnSHVtYW4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlYXJ0aCcsXG4gICAgbmFtZTogJ1BsYW5ldCBFYXJ0aCcsXG4gICAgZXhwOiA3LjEsXG4gICAgZGlzcGxheVNpemU6ICcxLjI3IFx1MDBENyAxMFx1MjA3NyBtJyxcbiAgICBwbGFpbkNvbXBhcmU6ICcxMiw3NDIga20gd2lkZSBcdTIwMTQgb3VyIGhvbWUgd29ybGQgaGVsZCByb3VuZCBieSBncmF2aXR5JyxcbiAgICBzcHJpdGVLZXk6ICdlYXJ0aF9wbGFuZXQnLFxuICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgcmVnaW1lSWQ6ICdwbGFuZXRhcnlfcmVnaW1lJyxcbiAgICBzaG93T25SdWxlcjogdHJ1ZSxcbiAgICBzaG9ydExhYmVsOiAnRWFydGgnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzb2xhcl9zeXN0ZW0nLFxuICAgIG5hbWU6ICdJbm5lciBTb2xhciBTeXN0ZW0nLFxuICAgIGV4cDogMTEuNCxcbiAgICBkaXNwbGF5U2l6ZTogJzMgXHUwMEQ3IDEwXHUwMEI5XHUwMEI5IG0nLFxuICAgIHBsYWluQ29tcGFyZTogJ0VhcnRoXHUyMDE5cyBvcmJpdGFsIHBhdGggc3dlZXBpbmcgYXJvdW5kIHRoZSBTdW4nLFxuICAgIHZlY3RvclR5cGU6ICdzb2xhcl9zeXN0ZW0nLFxuICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgcmVnaW1lSWQ6ICdwbGFuZXRhcnlfcmVnaW1lJyxcbiAgICBzaG93T25SdWxlcjogdHJ1ZSxcbiAgICBzaG9ydExhYmVsOiAnU29sYXIgU3lzJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnb29ydF9jbG91ZCcsXG4gICAgbmFtZTogJ09vcnQgQ2xvdWQnLFxuICAgIGV4cDogMTUuNSxcbiAgICBkaXNwbGF5U2l6ZTogJ34zIFx1MDBENyAxMFx1MDBCOVx1MjA3NSBtJyxcbiAgICBwbGFpbkNvbXBhcmU6ICdHaWFudCBpY3kgc2hlbGwgb2YgY29tZXRzIHN1cnJvdW5kaW5nIG91ciBTdW4nLFxuICAgIHZlY3RvclR5cGU6ICdvb3J0X2Nsb3VkJyxcbiAgICBjb2xvcjogJyM2N2U4ZjknLFxuICAgIHJlZ2ltZUlkOiAnc3RlbGxhcl9yZWdpbWUnLFxuICAgIHNob3dPblJ1bGVyOiB0cnVlLFxuICAgIHNob3J0TGFiZWw6ICdPb3J0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWlsa3lfd2F5JyxcbiAgICBuYW1lOiAnTWlsa3kgV2F5IEdhbGF4eScsXG4gICAgZXhwOiAyMS4wLFxuICAgIGRpc3BsYXlTaXplOiAnMS4wIFx1MDBENyAxMFx1MDBCMlx1MDBCOSBtJyxcbiAgICBwbGFpbkNvbXBhcmU6ICcxMDAsMDAwIGxpZ2h0LXllYXJzIGFjcm9zcyBcdTIwMTQgb3ZlciAxMDAgYmlsbGlvbiBzdGFycycsXG4gICAgc3ByaXRlS2V5OiAnbWlsa3lfd2F5JyxcbiAgICBjb2xvcjogJyNhNzhiZmEnLFxuICAgIHJlZ2ltZUlkOiAnZ2FsYWN0aWNfcmVnaW1lJyxcbiAgICBzaG93T25SdWxlcjogdHJ1ZSxcbiAgICBzaG9ydExhYmVsOiAnTWlsa3kgV2F5JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGFuaWFrZWEnLFxuICAgIG5hbWU6ICdMYW5pYWtlYSBTdXBlcmNsdXN0ZXInLFxuICAgIGV4cDogMjQuNCxcbiAgICBkaXNwbGF5U2l6ZTogJzIuNSBcdTAwRDcgMTBcdTAwQjJcdTIwNzQgbScsXG4gICAgcGxhaW5Db21wYXJlOiAnSG9tZSBzdXBlcmNsdXN0ZXIgb2YgMTAwLDAwMCBnYWxheGllcyBmbG93aW5nIGxpa2Ugcml2ZXJzJyxcbiAgICB2ZWN0b3JUeXBlOiAnbGFuaWFrZWEnLFxuICAgIGNvbG9yOiAnI2Y1OWUwYicsXG4gICAgcmVnaW1lSWQ6ICdjb3NtaWNfcmVnaW1lJyxcbiAgICBzaG93T25SdWxlcjogZmFsc2UsXG4gICAgc2hvcnRMYWJlbDogJ0xhbmlha2VhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndW5pdmVyc2UnLFxuICAgIG5hbWU6ICdPYnNlcnZhYmxlIFVuaXZlcnNlJyxcbiAgICBleHA6IDI2LjAsXG4gICAgZGlzcGxheVNpemU6ICc4LjggXHUwMEQ3IDEwXHUwMEIyXHUyMDc2IG0nLFxuICAgIHBsYWluQ29tcGFyZTogJzkzIGJpbGxpb24gbGlnaHQteWVhcnMgd2lkZSBcdTIwMTQgZXZlcnl0aGluZyBsaWdodCBjYW4gcmVhY2ggdXMgZnJvbScsXG4gICAgc3ByaXRlS2V5OiAnY29zbWljX3dlYicsXG4gICAgY29sb3I6ICcjZTg3OWY5JyxcbiAgICByZWdpbWVJZDogJ2Nvc21pY19yZWdpbWUnLFxuICAgIHNob3dPblJ1bGVyOiB0cnVlLFxuICAgIHNob3J0TGFiZWw6ICdVbml2ZXJzZScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgRk9SQ0VfQ0hBTExFTkdFUzogRm9yY2VDaGFsbGVuZ2VbXSA9IFtcbiAge1xuICAgIGlkOiAncGxhbmNrX2ZvYW0nLFxuICAgIG5hbWU6ICdRdWFudHVtIFNwYWNldGltZScsXG4gICAgc2hvcnROYW1lOiAnUGxhbmNrIEZvYW0nLFxuICAgIGljb246ICdcdTI2OUInLFxuICAgIGNvbG9yOiAnI2MwODRmYycsXG4gICAgbWluRXhwOiAtMzUsXG4gICAgbWF4RXhwOiAtMjgsXG4gICAgaWRlYWxFeHA6IC0zNSxcbiAgICBjbHVlOiAnV2hlcmUgc3BhY2UgYW5kIHRpbWUgdGhlbXNlbHZlcyByaXBwbGUgbGlrZSBmcm90aHkgZm9hbSBhdCB0aGUgdGluaWVzdCBwb3NzaWJsZSBkaXN0YW5jZS4nLFxuICAgIHBsYWluVGVybTogJ1F1YW50dW0gR3Jhdml0eSBcdTIwMTQgd2hlcmUgRWluc3RlaW5cdTIwMTlzIGdyYXZpdHkgYW5kIHF1YW50dW0gcGh5c2ljcyBjb2xsaWRlLicsXG4gICAgZGlzY292ZXJ5RmFjdDpcbiAgICAgICdBdCAxMFx1MjA3Qlx1MDBCM1x1MjA3NSBtICh0aGUgUGxhbmNrIExlbmd0aCksIHNtb290aCBzcGFjZSBicmVha3MgZG93biBpbnRvIHR1cmJ1bGVudCBxdWFudHVtIGZsdWN0dWF0aW9ucy4gTm8gbWljcm9zY29wZSBvbiBFYXJ0aCBjYW4gcGVlayB0aGlzIGRlZXAgeWV0IScsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdUaGVvcmV0aWNhbCBwaHlzaWNpc3RzIHVzZSBtYXRoIGFuZCBjb3NtaWMgYmFja2dyb3VuZCBjbHVlcyB0byBzZWFyY2ggZm9yIGEgdW5pZmllZCB0aGVvcnkgb2YgcXVhbnR1bSBncmF2aXR5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3dlYWtfbnVjbGVhcicsXG4gICAgbmFtZTogJ1dlYWsgTnVjbGVhciBGb3JjZScsXG4gICAgc2hvcnROYW1lOiAnV2VhayBGb3JjZScsXG4gICAgaWNvbjogJ1x1MjYyMicsXG4gICAgY29sb3I6ICcjZjQ3MmI2JyxcbiAgICBtaW5FeHA6IC0yMCxcbiAgICBtYXhFeHA6IC0xNi4yLFxuICAgIGlkZWFsRXhwOiAtMTcuNSxcbiAgICBjbHVlOiAnVWx0cmEtc2hvcnQtcmFuZ2UgZm9yY2UgaW5zaWRlIHBhcnRpY2xlcyB0aGF0IHR1cm5zIG5ldXRyb25zIGludG8gcHJvdG9ucyBhbmQgaGVscHMgcG93ZXIgdGhlIFN1bi4nLFxuICAgIHBsYWluVGVybTogJ1BhcnRpY2xlIFRyYW5zZm9ybWVyIFx1MjAxNCBzd2FwcyBxdWFyayBmbGF2b3JzIGR1cmluZyByYWRpb2FjdGl2ZSBiZXRhIGRlY2F5LicsXG4gICAgZGlzY292ZXJ5RmFjdDpcbiAgICAgICdUaGUgV2VhayBOdWNsZWFyIEZvcmNlIG9ubHkgcmVhY2hlcyB+MTBcdTIwN0JcdTAwQjlcdTIwNzggbSwgeWV0IHdpdGhvdXQgaXQsIGh5ZHJvZ2VuIGluIHRoZSBTdW4gY291bGQgbmV2ZXIgZnVzZSBpbnRvIGhlbGl1bSB0byB3YXJtIEVhcnRoIScsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdVc2VkIGluIGNhcmJvbi0xNCBkYXRpbmcgb2YgZm9zc2lscyBhbmQgbWVkaWNhbCBQRVQgc2NhbnMgdGhhdCBpbWFnZSBpbnNpZGUgdGhlIGh1bWFuIGJvZHkuJyxcbiAgICB1bmxvY2tzVG9vbElkOiAnY29sbGlkZXInLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdHJvbmdfbnVjbGVhcicsXG4gICAgbmFtZTogJ1N0cm9uZyBOdWNsZWFyIEZvcmNlJyxcbiAgICBzaG9ydE5hbWU6ICdTdHJvbmcgRm9yY2UnLFxuICAgIGljb246ICdcdTI3NTYnLFxuICAgIGNvbG9yOiAnI2ZiNzE4NScsXG4gICAgbWluRXhwOiAtMTYuMixcbiAgICBtYXhFeHA6IC0xMy4wLFxuICAgIGlkZWFsRXhwOiAtMTUsXG4gICAgY2x1ZTogJ05hdHVyZVx1MjAxOXMgbWlnaHRpZXN0IGdsdWUgXHUyMDE0IGxvY2tzIHF1YXJrcyBpbnNpZGUgcHJvdG9ucyBhbmQgaG9sZHMgYXRvbWljIG51Y2xlaSB0b2dldGhlci4nLFxuICAgIHBsYWluVGVybTogJ0F0b21pYyBHbHVlIFx1MjAxNCAxMDBcdTAwRDcgc3Ryb25nZXIgdGhhbiBlbGVjdHJpY2l0eSwgYnV0IG9ubHkgYWNyb3NzIGEgcHJvdG9uXHUyMDE5cyB3aWR0aC4nLFxuICAgIGRpc2NvdmVyeUZhY3Q6XG4gICAgICAnUHJvdG9ucyBjYXJyeSBwb3NpdGl2ZSBjaGFyZ2UgYW5kIHdhbnQgdG8gcHVzaCBhcGFydC4gVGhlIFN0cm9uZyBGb3JjZSBvdmVycG93ZXJzIHRoYXQgcHVzaCBhdCAxMFx1MjA3Qlx1MDBCOVx1MjA3NSBtLCBrZWVwaW5nIGV2ZXJ5IGF0b20gaW4geW91ciBib2R5IGludGFjdCEnLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnUGFydGljbGUgY29sbGlkZXJzIHNtYXNoIHByb3RvbnMgYXQgbmVhci1saWdodCBzcGVlZCB0byBzdHVkeSB0aGUgcXVhcmtzIGFuZCBnbHVvbnMgYm91bmQgYnkgdGhlIFN0cm9uZyBGb3JjZS4nLFxuICAgIHVubG9ja3NUb29sSWQ6ICdjb2xsaWRlcicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2VsZWN0cm9tYWduZXRpYycsXG4gICAgbmFtZTogJ0VsZWN0cm9tYWduZXRpYyBGb3JjZScsXG4gICAgc2hvcnROYW1lOiAnRWxlY3Ryb21hZy4nLFxuICAgIGljb246ICdcdTI2QTEnLFxuICAgIGNvbG9yOiAnIzIyZDNlZScsXG4gICAgbWluRXhwOiAtMTEuNSxcbiAgICBtYXhFeHA6IDIuNSxcbiAgICBpZGVhbEV4cDogLTguNixcbiAgICBjbHVlOiAnU2hhcGVzIGF0b21zLCB6aXBzIEROQSB0b2dldGhlciwgbWFrZXMgbWFnbmV0cyBzdGljaywgYW5kIGxldHMgbGlnaHQgcmVhY2ggeW91ciBleWVzLicsXG4gICAgcGxhaW5UZXJtOiAnRm9yY2Ugb2YgTGlnaHQgJiBDaGVtaXN0cnkgXHUyMDE0IGF0dHJhY3RzIG9wcG9zaXRlIGNoYXJnZXMgYW5kIHBvd2VycyBlbGVjdHJvbmljcy4nLFxuICAgIGRpc2NvdmVyeUZhY3Q6XG4gICAgICAnRnJvbSAxMFx1MjA3Qlx1MDBCOVx1MjA3MCBtIGF0b21zIGFuZCAxMFx1MjA3Qlx1MjA3OSBtIEROQSB1cCB0byBldmVyeWRheSAxMFx1MjA3MCBtIGh1bWFucywgRWxlY3Ryb21hZ25ldGlzbSBkcml2ZXMgY2hlbWlzdHJ5LCBzdW5saWdodCwgZnJpY3Rpb24sIGFuZCBldmVyeSBzbWFydHBob25lIScsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdFbGVjdHJvbiBtaWNyb3Njb3BlcyBzdGVlciBiZWFtcyBvZiBlbGVjdHJvbnMgd2l0aCBtYWduZXRpYyBsZW5zZXMgdG8gcGhvdG9ncmFwaCB2aXJ1c2VzIGFuZCBETkEuJyxcbiAgICB1bmxvY2tzVG9vbElkOiAnZWxlY3Ryb24nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdncmF2aXR5JyxcbiAgICBuYW1lOiAnR3Jhdml0eScsXG4gICAgc2hvcnROYW1lOiAnR3Jhdml0eScsXG4gICAgaWNvbjogJ1x1RDgzRVx1REU5MCcsXG4gICAgY29sb3I6ICcjZmJiZjI0JyxcbiAgICBtaW5FeHA6IDUuNSxcbiAgICBtYXhFeHA6IDIyLjgsXG4gICAgaWRlYWxFeHA6IDExLjQsXG4gICAgY2x1ZTogJ1B1bGxzIHBsYW5ldHMgaW50byBzcGhlcmVzLCBrZWVwcyBFYXJ0aCBvcmJpdGluZyB0aGUgU3VuLCBhbmQgc3BpbnMgYmlsbGlvbnMgb2Ygc3RhcnMgaW4gZ2FsYXhpZXMuJyxcbiAgICBwbGFpblRlcm06ICdDb3NtaWMgQXJjaGl0ZWN0IFx1MjAxNCBldmVyeSBiaXQgb2YgbWFzcyBnZW50bHkgcHVsbHMgb24gZXZlcnkgb3RoZXIgbWFzcy4nLFxuICAgIGRpc2NvdmVyeUZhY3Q6XG4gICAgICAnR3Jhdml0eSBpcyBhY3R1YWxseSB0aGUgd2Vha2VzdCBmb3JjZSBwZXIgYXRvbSwgYnV0IGJlY2F1c2UgaXQgb25seSBhdHRyYWN0cyBhbmQgbmV2ZXIgY2FuY2VscyBvdXQsIGl0IGNvbW1hbmRzIHBsYW5ldHMgKDEwXHUyMDc3IG0pLCBzb2xhciBzeXN0ZW1zICgxMFx1MDBCOVx1MDBCOSBtKSwgYW5kIHRoZSBNaWxreSBXYXkgKDEwXHUwMEIyXHUwMEI5IG0pIScsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdBc3Ryb25vbWVycyBwYWlyIG9wdGljYWwgdGVsZXNjb3BlcyBhbmQgcmFkaW8gaW50ZXJmZXJvbWV0ZXJzIHRvIHRyYWNrIG9yYml0cywgZXhvcGxhbmV0cywgYW5kIGJsYWNrIGhvbGVzLicsXG4gICAgdW5sb2Nrc1Rvb2xJZDogJ3JhZGlvJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZGFya19lbmVyZ3knLFxuICAgIG5hbWU6ICdEYXJrIEVuZXJneScsXG4gICAgc2hvcnROYW1lOiAnRGFyayBFbmVyZ3knLFxuICAgIGljb246ICdcdTI3MjYnLFxuICAgIGNvbG9yOiAnI2U4NzlmOScsXG4gICAgbWluRXhwOiAyMy4wLFxuICAgIG1heEV4cDogMjYuMCxcbiAgICBpZGVhbEV4cDogMjUuNSxcbiAgICBjbHVlOiAnTXlzdGVyaW91cyBjb3NtaWMgcHVzaCBzdHJldGNoaW5nIGVtcHR5IHNwYWNlIGl0c2VsZiBhbmQgc3BlZWRpbmcgdXAgdGhlIGV4cGFuc2lvbiBvZiB0aGUgdW5pdmVyc2UuJyxcbiAgICBwbGFpblRlcm06ICdDb3NtaWMgQWNjZWxlcmF0b3IgXHUyMDE0IHB1c2hlcyBzdXBlcmNsdXN0ZXJzIGFwYXJ0IGFjcm9zcyBiaWxsaW9ucyBvZiBsaWdodC15ZWFycy4nLFxuICAgIGRpc2NvdmVyeUZhY3Q6XG4gICAgICAnQmV5b25kIDEwXHUwMEIyXHUwMEIzIG0sIGFjcm9zcyBMYW5pYWtlYSAoMTBcdTAwQjJcdTIwNzQgbSkgYW5kIHRoZSBPYnNlcnZhYmxlIFVuaXZlcnNlICgxMFx1MDBCMlx1MjA3NiBtKSwgRGFyayBFbmVyZ3kgb3V0d2VpZ2hzIGdyYXZpdHkgYW5kIGFjY2VsZXJhdGVzIGNvc21pYyBleHBhbnNpb24hJyxcbiAgICByZWFsV29ybGRMaW5rOlxuICAgICAgJ0RlZXAtc2t5IHNwYWNlIG9ic2VydmF0b3JpZXMgbWFwIG1pbGxpb25zIG9mIGRpc3RhbnQgZ2FsYXhpZXMgdG8gbWVhc3VyZSBob3cgZmFzdCBzcGFjZSBpcyBzdHJldGNoaW5nLicsXG4gICAgdW5sb2Nrc1Rvb2xJZDogJ2Nvc21pY19zdXJ2ZXknLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFNDSUVOQ0VfVE9PTFM6IFNjaWVuY2VUb29sW10gPSBbXG4gIHtcbiAgICBpZDogJ29wdGljYWwnLFxuICAgIG5hbWU6ICdPcHRpY2FsIFRlbGVzY29wZSAmIE1hZ25pZmllcicsXG4gICAgc2hvcnROYW1lOiAnT3B0aWNhbCcsXG4gICAgaWNvbjogJ1x1RDgzRFx1REQyRCcsXG4gICAgc2NhbGVSYW5nZTogJzEwXHUyMDdCXHUyMDc2IG0gXHUyMTkyIDEwXHUwMEIyXHUwMEI5IG0nLFxuICAgIHVubG9ja1JlcXVpcmVtZW50OiAnVW5sb2NrZWQgYXQgU3RhcnQnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ0NvbGxlY3RzIHZpc2libGUgbGlnaHQgd2l0aCBnbGFzcyBsZW5zZXMgYW5kIG1pcnJvcnMgdG8gaW5zcGVjdCBjZWxscywgcGxhbmV0cywgYW5kIGRpc3RhbnQgc3RhcnMuJyxcbiAgICB3b3JrZmxvd1RpcDogJ0FjdGl2ZSBieSBkZWZhdWx0IFx1MjAxNCBjbGVhbiB2aXNpYmxlLWxpZ2h0IHZpZXcgb2YgdGhlIGNvc21pYyBydWxlci4nLFxuICAgIGFjY2VudENvbG9yOiAnIzM4YmRmOCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbGxpZGVyJyxcbiAgICBuYW1lOiAnUGFydGljbGUgQWNjZWxlcmF0b3InLFxuICAgIHNob3J0TmFtZTogJ0NvbGxpZGVyJyxcbiAgICBpY29uOiAnXHUyNjlCJyxcbiAgICBzY2FsZVJhbmdlOiAnMTBcdTIwN0JcdTAwQjlcdTIwNzggbSBcdTIxOTIgMTBcdTIwN0JcdTAwQjlcdTIwNzQgbScsXG4gICAgdW5sb2NrUmVxdWlyZW1lbnQ6ICdMb2NrIFN0cm9uZyBvciBXZWFrIE51Y2xlYXIgRm9yY2UnLFxuICAgIGRlc2NyaXB0aW9uOlxuICAgICAgJ1NwZWVkcyB1cCBzdWJhdG9taWMgcGFydGljbGVzIGluc2lkZSBnaWFudCB1bmRlcmdyb3VuZCByaW5ncyB0byByZXZlYWwgcXVhcmtzIGFuZCBudWNsZWFyIGZvcmNlcy4nLFxuICAgIHdvcmtmbG93VGlwOiAnQWRkcyBoaWdoLWVuZXJneSBzdWJhdG9taWMgY29sbGlzaW9uIGdyaWQgJiBlbmVyZ3kgcmVhZG91dHMuJyxcbiAgICBhY2NlbnRDb2xvcjogJyNmYjcxODUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlbGVjdHJvbicsXG4gICAgbmFtZTogJ0VsZWN0cm9uIE1pY3Jvc2NvcGUnLFxuICAgIHNob3J0TmFtZTogJ0VsZWN0cm9uJyxcbiAgICBpY29uOiAnXHVEODNEXHVERDJDJyxcbiAgICBzY2FsZVJhbmdlOiAnMTBcdTIwN0JcdTAwQjlcdTIwNzAgbSBcdTIxOTIgMTBcdTIwN0JcdTIwNzYgbScsXG4gICAgdW5sb2NrUmVxdWlyZW1lbnQ6ICdMb2NrIEVsZWN0cm9tYWduZXRpYyBGb3JjZScsXG4gICAgZGVzY3JpcHRpb246XG4gICAgICAnVXNlcyBiZWFtcyBvZiBlbGVjdHJvbnMgaW5zdGVhZCBvZiBsaWdodCB0byByZXNvbHZlIEROQSBzdHJhbmRzLCB2aXJ1c2VzLCBhbmQgY3J5c3RhbCBsYXR0aWNlcy4nLFxuICAgIHdvcmtmbG93VGlwOiAnQWN0aXZhdGVzIGNyaXNwIGN5YW4gbmFub21ldGVyIHNjYW4tbGluZXMgYW5kIGF0b21pYyBzY2FsZSBjcm9zc2hhaXIuJyxcbiAgICBhY2NlbnRDb2xvcjogJyMyMmQzZWUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyYWRpbycsXG4gICAgbmFtZTogJ1JhZGlvIEludGVyZmVyb21ldGVyIEFycmF5JyxcbiAgICBzaG9ydE5hbWU6ICdSYWRpbyBBcnJheScsXG4gICAgaWNvbjogJ1x1RDgzRFx1RENFMScsXG4gICAgc2NhbGVSYW5nZTogJzEwXHUwMEI5XHUwMEI5IG0gXHUyMTkyIDEwXHUwMEIyXHUwMEIyIG0nLFxuICAgIHVubG9ja1JlcXVpcmVtZW50OiAnTG9jayBHcmF2aXR5JyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdMaW5rcyBkaXNoIGFudGVubmFzIGFjcm9zcyBjb250aW5lbnRzIHRvIGFjdCBsaWtlIG9uZSBFYXJ0aC1zaXplZCB0ZWxlc2NvcGUgbWFwcGluZyBnYWxheGllcy4nLFxuICAgIHdvcmtmbG93VGlwOiAnQWN0aXZhdGVzIGdvbGRlbiBvcmJpdGFsIHN3ZWVwIGFyY3MgYW5kIHJhZGlvIGZyZXF1ZW5jeSB0ZWxlbWV0cnkuJyxcbiAgICBhY2NlbnRDb2xvcjogJyNmYmJmMjQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb3NtaWNfc3VydmV5JyxcbiAgICBuYW1lOiAnRGVlcC1TcGFjZSBDb3NtaWMgU3VydmV5JyxcbiAgICBzaG9ydE5hbWU6ICdDb3NtaWMgV2ViJyxcbiAgICBpY29uOiAnXHVEODNEXHVERUYwJyxcbiAgICBzY2FsZVJhbmdlOiAnMTBcdTAwQjJcdTAwQjMgbSBcdTIxOTIgMTBcdTAwQjJcdTIwNzYgbScsXG4gICAgdW5sb2NrUmVxdWlyZW1lbnQ6ICdMb2NrIERhcmsgRW5lcmd5JyxcbiAgICBkZXNjcmlwdGlvbjpcbiAgICAgICdTcGFjZS1iYXNlZCBpbmZyYXJlZCBhbmQgbWljcm93YXZlIG9ic2VydmF0b3JpZXMgY2hhcnRpbmcgZ2FsYXh5IHN1cGVyY2x1c3RlcnMgYW5kIGNvc21pYyBleHBhbnNpb24uJyxcbiAgICB3b3JrZmxvd1RpcDogJ0hpZ2hsaWdodHMgbGFyZ2Utc2NhbGUgZmlsYW1lbnQgdGVsZW1ldHJ5IGFuZCByZWRzaGlmdCBjb250b3VyIHJpbmdzLicsXG4gICAgYWNjZW50Q29sb3I6ICcjZTg3OWY5JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBSRUdJTUVfR1VJREVTOiBSZWdpbWVHdWlkZVtdID0gW1xuICB7XG4gICAgaWQ6ICdwbGFuY2tfcmVnaW1lJyxcbiAgICB0aXRsZTogJ1RoZSBQbGFuY2sgRnJvbnRpZXIgKDEwXHUyMDdCXHUwMEIzXHUyMDc1IG0pJyxcbiAgICBtaW5FeHA6IC0zNSxcbiAgICBtYXhFeHA6IC0yNCxcbiAgICBhY2NlbnRDb2xvcjogJyNjMDg0ZmMnLFxuICAgIHZvY2FiVGVybTogJ09yZGVyIG9mIE1hZ25pdHVkZScsXG4gICAgdm9jYWJEZWY6XG4gICAgICAnRWFjaCBzdGVwIG9mIDEgaW4gdGhlIGV4cG9uZW50IG1lYW5zIDEwIHRpbWVzIGJpZ2dlciAob3Igc21hbGxlcikuIE1vdmluZyBmcm9tIDEwXHUyMDcwIHRvIDEwXHUyMDdCXHUwMEIzXHUyMDc1IHNocmlua3MgYnkgMzUgcG93ZXJzIG9mIHRlbiEnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnWW91IGhhdmUgcmVhY2hlZCB0aGUgdWx0aW1hdGUgYmFzZW1lbnQgb2Ygc2l6ZS4gSGVyZSwgc3BhY2UgaXRzZWxmIG1heSBiZSBncmFpbnkgbGlrZSBkaWdpdGFsIHBpeGVscy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdWJhdG9taWNfcmVnaW1lJyxcbiAgICB0aXRsZTogJ1N1YmF0b21pYyBSZWFsbSAoMTBcdTIwN0JcdTAwQjlcdTIwNzggbSBcdTIwMTMgMTBcdTIwN0JcdTAwQjlcdTAwQjMgbSknLFxuICAgIG1pbkV4cDogLTIzLjk5LFxuICAgIG1heEV4cDogLTEyLjUsXG4gICAgYWNjZW50Q29sb3I6ICcjZmI3MTg1JyxcbiAgICB2b2NhYlRlcm06ICdRdWFya3MgJiBHbHVvbnMnLFxuICAgIHZvY2FiRGVmOlxuICAgICAgJ1RpbnkgYnVpbGRpbmcgYmxvY2tzIGluc2lkZSBwcm90b25zIGFuZCBuZXV0cm9ucywgc3RpdGNoZWQgdG9nZXRoZXIgYnkgdGhlIFN0cm9uZyBOdWNsZWFyIEZvcmNlLicsXG4gICAgc3VtbWFyeTpcbiAgICAgICdBdG9tcyBhcmUgbW9zdGx5IGVtcHR5IHNwYWNlIFx1MjAxNCB0aGVpciBkZW5zZSBudWNsZXVzIHNpdHMgZG93biBoZXJlLCAxMDAsMDAwIHRpbWVzIHNtYWxsZXIgdGhhbiB0aGUgd2hvbGUgYXRvbSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtb2xlY3VsYXJfcmVnaW1lJyxcbiAgICB0aXRsZTogJ0F0b21zICYgTW9sZWN1bGVzICgxMFx1MjA3Qlx1MDBCOVx1MDBCOSBtIFx1MjAxMyAxMFx1MjA3Qlx1MjA3NCBtKScsXG4gICAgbWluRXhwOiAtMTIuNDksXG4gICAgbWF4RXhwOiAtMy41LFxuICAgIGFjY2VudENvbG9yOiAnIzIyZDNlZScsXG4gICAgdm9jYWJUZXJtOiAnTmFub21ldGVyICgxMFx1MjA3Qlx1MjA3OSBtKScsXG4gICAgdm9jYWJEZWY6XG4gICAgICAnT25lIGJpbGxpb250aCBvZiBhIG1ldGVyIFx1MjAxNCBhYm91dCB0aGUgd2lkdGggb2YgYSBETkEgc3RyYW5kIG9yIGEgdGlueSBjb21wdXRlciB0cmFuc2lzdG9yLicsXG4gICAgc3VtbWFyeTpcbiAgICAgICdFbGVjdHJpYyBjaGFyZ2VzIGF0dHJhY3QgYW5kIGJvbmQgYXRvbXMgaW50byB3YXRlciwgY3J5c3RhbHMsIEROQSwgYW5kIGxpdmluZyBjZWxscy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdodW1hbl9yZWdpbWUnLFxuICAgIHRpdGxlOiAnRXZlcnlkYXkgSHVtYW4gU2NhbGUgKDEwXHUyMDdCXHUwMEIzIG0gXHUyMDEzIDEwXHUyMDc0IG0pJyxcbiAgICBtaW5FeHA6IC0zLjQ5LFxuICAgIG1heEV4cDogNC41LFxuICAgIGFjY2VudENvbG9yOiAnIzYwYTVmYScsXG4gICAgdm9jYWJUZXJtOiAnTWV0ZXIgKDEwXHUyMDcwIG0pJyxcbiAgICB2b2NhYkRlZjpcbiAgICAgICdPdXIgZXZlcnlkYXkgbWVhc3VyaW5nIHN0aWNrIFx1MjAxNCByb3VnaGx5IHRoZSBsZW5ndGggb2YgYSBndWl0YXIgb3Igb25lIGJpZyBzdHJpZGUuJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1JpZ2h0IG5lYXIgdGhlIG1pZGRsZSBvZiB0aGUgY29zbWljIHJ1bGVyISBIZXJlIHdlIGZlZWwgRWFydGhcdTIwMTlzIGdyYXZpdHkgd2hpbGUgZWxlY3Ryb21hZ25ldGljIGJvbmRzIGtlZXAgZmxvb3JzIHNvbGlkIGJlbmVhdGggb3VyIGZlZXQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncGxhbmV0YXJ5X3JlZ2ltZScsXG4gICAgdGl0bGU6ICdXb3JsZHMgJiBPcmJpdHMgKDEwXHUyMDc1IG0gXHUyMDEzIDEwXHUwMEI5XHUyMDc0IG0pJyxcbiAgICBtaW5FeHA6IDQuNTEsXG4gICAgbWF4RXhwOiAxNC41LFxuICAgIGFjY2VudENvbG9yOiAnI2ZiYmYyNCcsXG4gICAgdm9jYWJUZXJtOiAnQXN0cm9ub21pY2FsIFVuaXQgKEFVKScsXG4gICAgdm9jYWJEZWY6XG4gICAgICAnVGhlIGF2ZXJhZ2UgZGlzdGFuY2UgZnJvbSBFYXJ0aCB0byB0aGUgU3VuIFx1MjAxNCBhYm91dCAxNTAgbWlsbGlvbiBraWxvbWV0ZXJzICgxLjUgXHUwMEQ3IDEwXHUwMEI5XHUwMEI5IG0pLicsXG4gICAgc3VtbWFyeTpcbiAgICAgICdHcmF2aXR5IHB1bGxzIHJvY2t5IHdvcmxkcyBpbnRvIHNwaGVyZXMgYW5kIGtlZXBzIHBsYW5ldHMgc3dlZXBpbmcgc21vb3RobHkgYXJvdW5kIHN0YXJzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dhbGFjdGljX3JlZ2ltZScsXG4gICAgdGl0bGU6ICdTdGFycyAmIEdhbGF4aWVzICgxMFx1MDBCOVx1MjA3NSBtIFx1MjAxMyAxMFx1MDBCMlx1MDBCMiBtKScsXG4gICAgbWluRXhwOiAxNC41MSxcbiAgICBtYXhFeHA6IDIyLjgsXG4gICAgYWNjZW50Q29sb3I6ICcjYTc4YmZhJyxcbiAgICB2b2NhYlRlcm06ICdMaWdodC1ZZWFyICh+MTBcdTAwQjlcdTIwNzYgbSknLFxuICAgIHZvY2FiRGVmOlxuICAgICAgJ1RoZSBkaXN0YW5jZSBhIGJlYW0gb2YgbGlnaHQgdHJhdmVscyBpbiBvbmUgd2hvbGUgeWVhciBcdTIwMTQgbmVhcmx5IDkuNSB0cmlsbGlvbiBraWxvbWV0ZXJzIScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdGcm9tIHRoZSBpY3kgT29ydCBDbG91ZCBvdXQgdG8gdGhlIHN3aXJsaW5nIE1pbGt5IFdheSwgZ3Jhdml0eSBiaW5kcyBodW5kcmVkcyBvZiBiaWxsaW9ucyBvZiBzdGFycyB0b2dldGhlci4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb3NtaWNfcmVnaW1lJyxcbiAgICB0aXRsZTogJ1RoZSBDb3NtaWMgV2ViICgxMFx1MDBCMlx1MDBCMyBtIFx1MjAxMyAxMFx1MDBCMlx1MjA3NiBtKScsXG4gICAgbWluRXhwOiAyMi44MSxcbiAgICBtYXhFeHA6IDI2LjUsXG4gICAgYWNjZW50Q29sb3I6ICcjZTg3OWY5JyxcbiAgICB2b2NhYlRlcm06ICdPYnNlcnZhYmxlIFVuaXZlcnNlJyxcbiAgICB2b2NhYkRlZjpcbiAgICAgICdUaGUgZmFydGhlc3QgcmVnaW9uIG9mIHNwYWNlIHdob3NlIGxpZ2h0IGhhcyBoYWQgZW5vdWdoIHRpbWUgKDEzLjggYmlsbGlvbiB5ZWFycykgdG8gcmVhY2ggRWFydGguJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0dhbGF4aWVzIGNsdXN0ZXIgaW50byBMYW5pYWtlYSBhbmQgZ2lhbnQgY29zbWljIGZpbGFtZW50cyB3aGlsZSBEYXJrIEVuZXJneSBzdHJldGNoZXMgdGhlIHZvaWRzIGJldHdlZW4gdGhlbS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFNjaUV4cG9uZW50KGV4cDogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3Qgcm91bmRlZCA9IE1hdGgucm91bmQoZXhwICogMTApIC8gMTA7XG4gIGNvbnN0IGlzV2hvbGUgPSBNYXRoLmFicyhyb3VuZGVkIC0gTWF0aC5yb3VuZChyb3VuZGVkKSkgPCAwLjA1O1xuICBjb25zdCBzdHIgPSBpc1dob2xlID8gU3RyaW5nKE1hdGgucm91bmQocm91bmRlZCkpIDogcm91bmRlZC50b0ZpeGVkKDEpO1xuICByZXR1cm4gc3RyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UmVnaW1lRm9yRXhwKGV4cDogbnVtYmVyKTogUmVnaW1lR3VpZGUge1xuICBmb3IgKGNvbnN0IHIgb2YgUkVHSU1FX0dVSURFUykge1xuICAgIGlmIChleHAgPj0gci5taW5FeHAgJiYgZXhwIDw9IHIubWF4RXhwKSByZXR1cm4gcjtcbiAgfVxuICByZXR1cm4gZXhwIDwgMCA/IFJFR0lNRV9HVUlERVNbMF0gOiBSRUdJTUVfR1VJREVTW1JFR0lNRV9HVUlERVMubGVuZ3RoIC0gMV07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXROZWFyZXN0TWlsZXN0b25lKGV4cDogbnVtYmVyKTogTWlsZXN0b25lIHtcbiAgbGV0IGJlc3QgPSBNSUxFU1RPTkVTWzBdO1xuICBsZXQgYmVzdERpc3QgPSBNYXRoLmFicyhleHAgLSBiZXN0LmV4cCk7XG4gIGZvciAoY29uc3QgbSBvZiBNSUxFU1RPTkVTKSB7XG4gICAgY29uc3QgZCA9IE1hdGguYWJzKGV4cCAtIG0uZXhwKTtcbiAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICBiZXN0ID0gbTtcbiAgICAgIGJlc3REaXN0ID0gZDtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIGJlc3Q7XG59XG4iLCAiaW1wb3J0IHtcbiAgRk9SQ0VfQ0hBTExFTkdFUyxcbiAgTUlMRVNUT05FUyxcbiAgU1BSSVRFX01BTklGRVNULFxuICBmb3JtYXRTY2lFeHBvbmVudCxcbiAgZ2V0UmVnaW1lRm9yRXhwLFxufSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHR5cGUge1xuICBJbnN0cnVtZW50TW9kZSxcbiAgTWlsZXN0b25lLFxuICBRdWFudHVtUmluZyxcbiAgU3BhcmtsZVBhcnRpY2xlLFxufSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFN0YXJQb2ludCB7XG4gIGFuZ2xlOiBudW1iZXI7XG4gIGRpc3Q6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICB0d2lua2xlUGhhc2U6IG51bWJlcjtcbiAgaHVlOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjbGFzcyBDb3NtaWNSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBzcHJpdGVzOiBNYXA8c3RyaW5nLCBIVE1MSW1hZ2VFbGVtZW50PiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgdGltZSA9IDA7XG5cbiAgcHJpdmF0ZSBzdGFyczogU3RhclBvaW50W10gPSBbXTtcbiAgcHJpdmF0ZSByaW5nczogUXVhbnR1bVJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrbGVzOiBTcGFya2xlUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGFtYmVyRmxhc2ggPSAwO1xuICBwcml2YXRlIHN1Y2Nlc3NHbG93ID0gMDtcbiAgcHJpdmF0ZSBzdWNjZXNzQ29sb3IgPSAnIzIyZDNlZSc7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGNvbnRleHQgPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWNvbnRleHQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjb250ZXh0O1xuXG4gICAgLy8gU2VlZCBkZXRlcm1pbmlzdGljIHN0YXJmaWVsZFxuICAgIGxldCBzZWVkID0gNDIxOTtcbiAgICBjb25zdCByYW5kID0gKCkgPT4ge1xuICAgICAgc2VlZCA9IChzZWVkICogMTY4MDcpICUgMjE0NzQ4MzY0NztcbiAgICAgIHJldHVybiAoc2VlZCAtIDEpIC8gMjE0NzQ4MzY0NjtcbiAgICB9O1xuICAgIGNvbnN0IGh1ZXMgPSBbJyNlMGYyZmUnLCAnI2M0YjVmZCcsICcjZmRlNjhhJywgJyM2N2U4ZjknLCAnI2Y1ZDBmZSddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTEwOyBpKyspIHtcbiAgICAgIHRoaXMuc3RhcnMucHVzaCh7XG4gICAgICAgIGFuZ2xlOiByYW5kKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgZGlzdDogMC4wOCArIHJhbmQoKSAqIDAuOTIsXG4gICAgICAgIHNpemU6IDAuOSArIHJhbmQoKSAqIDIuMSxcbiAgICAgICAgdHdpbmtsZVBoYXNlOiByYW5kKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgaHVlOiBodWVzW01hdGguZmxvb3IocmFuZCgpICogaHVlcy5sZW5ndGgpXSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGxvYWRBc3NldHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgZW50cmllcyA9IE9iamVjdC5lbnRyaWVzKFNQUklURV9NQU5JRkVTVCk7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBlbnRyaWVzLm1hcChcbiAgICAgICAgKFtrZXksIHNyY10pID0+XG4gICAgICAgICAgbmV3IFByb21pc2U8dm9pZD4oKHJlc29sdmUpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgICAgICAgICAgaW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgICAgICAgICAgdGhpcy5zcHJpdGVzLnNldChrZXksIGltZyk7XG4gICAgICAgICAgICAgIHJlc29sdmUoKTtcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICBpbWcub25lcnJvciA9ICgpID0+IHJlc29sdmUoKTtcbiAgICAgICAgICAgIGltZy5zcmMgPSBzcmM7XG4gICAgICAgICAgfSksXG4gICAgICApLFxuICAgICk7XG4gIH1cblxuICByZXNpemUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCB3aWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgzMjAsIGhlaWdodCk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICB9XG5cbiAgZ2V0Q2VudGVyKCk6IHsgY3g6IG51bWJlcjsgY3k6IG51bWJlcjsgaGVyb1JhZGl1czogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSB0aGlzLmhlaWdodCA+IHRoaXMud2lkdGg7XG4gICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41O1xuICAgIC8vIE9mZnNldCBzbGlnaHRseSB1cHdhcmQgdG8gY2xlYXIgdGhlIGJvdHRvbSBydWxlciArIGZvcmNlIGRlY2sgY2xlYW5seVxuICAgIGNvbnN0IGN5ID0gaXNQb3J0cmFpdCA/IHRoaXMuaGVpZ2h0ICogMC40MiA6IHRoaXMuaGVpZ2h0ICogMC40NTtcbiAgICBjb25zdCBtaW5EaW0gPSBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgY29uc3QgaGVyb1JhZGl1cyA9IE1hdGgubWF4KDY4LCBNYXRoLm1pbigxNDgsIG1pbkRpbSAqIChpc1BvcnRyYWl0ID8gMC4yNCA6IDAuMjEpKSk7XG4gICAgcmV0dXJuIHsgY3gsIGN5LCBoZXJvUmFkaXVzIH07XG4gIH1cblxuICB0cmlnZ2VyTWF0Y2hFZmZlY3QoY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3gsIGN5LCBoZXJvUmFkaXVzIH0gPSB0aGlzLmdldENlbnRlcigpO1xuICAgIHRoaXMuc3VjY2Vzc0dsb3cgPSAxLjA7XG4gICAgdGhpcy5zdWNjZXNzQ29sb3IgPSBjb2xvcjtcblxuICAgIC8vIFNwYXduIDQgbGF5ZXJlZCBleHBhbmRpbmcgdmlicmFudCBxdWFudHVtIHJpbmdzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgcmFkaXVzOiBoZXJvUmFkaXVzICogKDAuNDUgKyBpICogMC4xNCksXG4gICAgICAgIG1heFJhZGl1czogTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogKDAuNDIgKyBpICogMC4xKSxcbiAgICAgICAgYWxwaGE6IDAuOTUgLSBpICogMC4xMixcbiAgICAgICAgY29sb3I6IGkgJSAyID09PSAwID8gY29sb3IgOiAnIzM4YmRmOCcsXG4gICAgICAgIGxpbmVXaWR0aDogNC41IC0gaSAqIDAuNyxcbiAgICAgICAgaXNBbWJlcjogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBTcGF3biBjZWxlYnJhdG9yeSBxdWFudHVtIHNwYXJrbGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyAzNiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMjtcbiAgICAgIGNvbnN0IHNwZCA9IDkwICsgTWF0aC5yYW5kb20oKSAqIDIxMDtcbiAgICAgIHRoaXMuc3BhcmtsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4ICsgTWF0aC5jb3MoYSkgKiBoZXJvUmFkaXVzICogMC43LFxuICAgICAgICB5OiBjeSArIE1hdGguc2luKGEpICogaGVyb1JhZGl1cyAqIDAuNyxcbiAgICAgICAgdng6IE1hdGguY29zKGEpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNjUgKyBNYXRoLnJhbmRvbSgpICogMC41NSxcbiAgICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gJyNmZmZmZmYnIDogY29sb3IsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICB0cmlnZ2VyUmV0cnlFZmZlY3QoKTogdm9pZCB7XG4gICAgY29uc3QgeyBjeCwgY3ksIGhlcm9SYWRpdXMgfSA9IHRoaXMuZ2V0Q2VudGVyKCk7XG4gICAgdGhpcy5hbWJlckZsYXNoID0gMS4wO1xuXG4gICAgLy8gR2VudGxlIGNvcnJlY3RpdmUgYW1iZXIgcmluZ1xuICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICB4OiBjeCxcbiAgICAgIHk6IGN5LFxuICAgICAgcmFkaXVzOiBoZXJvUmFkaXVzICogMS4xNSxcbiAgICAgIG1heFJhZGl1czogaGVyb1JhZGl1cyAqIDEuNjUsXG4gICAgICBhbHBoYTogMC44NSxcbiAgICAgIGNvbG9yOiAnI2Y1OWUwYicsXG4gICAgICBsaW5lV2lkdGg6IDQsXG4gICAgICBpc0FtYmVyOiB0cnVlLFxuICAgIH0pO1xuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5hbWJlckZsYXNoID4gMCkge1xuICAgICAgdGhpcy5hbWJlckZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5hbWJlckZsYXNoIC0gZHQgKiAxLjkpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdWNjZXNzR2xvdyA+IDApIHtcbiAgICAgIHRoaXMuc3VjY2Vzc0dsb3cgPSBNYXRoLm1heCgwLCB0aGlzLnN1Y2Nlc3NHbG93IC0gZHQgKiAxLjEpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpbmdzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yaW5nc1tpXTtcbiAgICAgIGNvbnN0IHNwZWVkID0gci5pc0FtYmVyID8gMTgwIDogMzQwO1xuICAgICAgci5yYWRpdXMgKz0gc3BlZWQgKiBkdDtcbiAgICAgIHIuYWxwaGEgLT0gKHIuaXNBbWJlciA/IDEuNTUgOiAwLjk1KSAqIGR0O1xuICAgICAgaWYgKHIuYWxwaGEgPD0gMC4wMSB8fCByLnJhZGl1cyA+PSByLm1heFJhZGl1cykge1xuICAgICAgICB0aGlzLnJpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc3BhcmtsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAudnggKj0gMC45NjtcbiAgICAgIHAudnkgKj0gMC45NjtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJlbmRlcihvcHRzOiB7XG4gICAgY3VycmVudEV4cDogbnVtYmVyO1xuICAgIGFjdGl2ZVRvb2w6IEluc3RydW1lbnRNb2RlO1xuICAgIGlzRHJhZ2dpbmdDYXJkOiBib29sZWFuO1xuICAgIGhhc1NlbGVjdGVkRm9yY2U6IGJvb2xlYW47XG4gICAgbG9ja2VkRm9yY2VJZHM6IHN0cmluZ1tdO1xuICAgIGhpZGVNaWxlc3RvbmVMYWJlbD86IGJvb2xlYW47XG4gIH0pOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgY29uc3QgeyBjeCwgY3ksIGhlcm9SYWRpdXMgfSA9IHRoaXMuZ2V0Q2VudGVyKCk7XG4gICAgY29uc3QgcmVnaW1lID0gZ2V0UmVnaW1lRm9yRXhwKG9wdHMuY3VycmVudEV4cCk7XG5cbiAgICAvLyAxLiBEZWVwIHNwYWNlIGJhY2tkcm9wXG4gICAgdGhpcy5kcmF3QmFja2Ryb3AoY3R4LCBvcHRzLmN1cnJlbnRFeHAsIHJlZ2ltZS5hY2NlbnRDb2xvcik7XG5cbiAgICAvLyAyLiBQYXJhbGxheCBzdGFycyAvIHF1YW50dW0gbGF0dGljZSBkZXBlbmRpbmcgb24gc2NhbGVcbiAgICB0aGlzLmRyYXdTY2FsZUZpZWxkKGN0eCwgY3gsIGN5LCBvcHRzLmN1cnJlbnRFeHAsIG9wdHMuYWN0aXZlVG9vbCk7XG5cbiAgICAvLyAzLiBTZWFtbGVzcyBsb2dhcml0aG1pYyBjb3NtaWMgcnVsZXIgcmluZ3NcbiAgICB0aGlzLmRyYXdDb3NtaWNSdWxlclJpbmdzKGN0eCwgY3gsIGN5LCBoZXJvUmFkaXVzLCBvcHRzLmN1cnJlbnRFeHAsIG9wdHMubG9ja2VkRm9yY2VJZHMpO1xuXG4gICAgLy8gNC4gTWlsZXN0b25lcyBzbW9vdGhseSB6b29taW5nIGFjcm9zcyBhbGwgNjEgb3JkZXJzIG9mIG1hZ25pdHVkZVxuICAgIHRoaXMuZHJhd01pbGVzdG9uZXMoY3R4LCBjeCwgY3ksIGhlcm9SYWRpdXMsIG9wdHMuY3VycmVudEV4cCwgQm9vbGVhbihvcHRzLmhpZGVNaWxlc3RvbmVMYWJlbCkpO1xuXG4gICAgLy8gNS4gQ2VudHJhbCBTY2FsZSBUYXJnZXQgUmV0aWNsZSAmIERyb3AgWm9uZVxuICAgIHRoaXMuZHJhd1RhcmdldFJldGljbGUoXG4gICAgICBjdHgsXG4gICAgICBjeCxcbiAgICAgIGN5LFxuICAgICAgaGVyb1JhZGl1cyxcbiAgICAgIG9wdHMuaXNEcmFnZ2luZ0NhcmQsXG4gICAgICBvcHRzLmhhc1NlbGVjdGVkRm9yY2UsXG4gICAgICByZWdpbWUuYWNjZW50Q29sb3IsXG4gICAgICBvcHRzLmFjdGl2ZVRvb2wsXG4gICAgKTtcblxuICAgIC8vIDYuIEFjdGl2ZSBpbnN0cnVtZW50IHRlbGVtZXRyeSBvdmVybGF5XG4gICAgdGhpcy5kcmF3SW5zdHJ1bWVudE92ZXJsYXkoY3R4LCBjeCwgY3ksIGhlcm9SYWRpdXMsIG9wdHMuYWN0aXZlVG9vbCwgb3B0cy5jdXJyZW50RXhwKTtcblxuICAgIC8vIDcuIFF1YW50dW0gcmluZ3MgJiBzcGFya2xlc1xuICAgIHRoaXMuZHJhd1ZmeChjdHgsIGN4LCBjeSwgaGVyb1JhZGl1cyk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFja2Ryb3AoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3VycmVudEV4cDogbnVtYmVyLFxuICAgIGFjY2VudENvbG9yOiBzdHJpbmcsXG4gICk6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA2MDgxNCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGNvbnN0IGJnID0gdGhpcy5zcHJpdGVzLmdldCgnYmFja2Ryb3AnKTtcbiAgICBpZiAoYmcpIHtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodGhpcy53aWR0aCAvIGJnLndpZHRoLCB0aGlzLmhlaWdodCAvIGJnLmhlaWdodCkgKiAxLjA1O1xuICAgICAgY29uc3QgYncgPSBiZy53aWR0aCAqIHNjYWxlO1xuICAgICAgY29uc3QgYmggPSBiZy5oZWlnaHQgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRyaWZ0WCA9IE1hdGguc2luKHRoaXMudGltZSAqIDAuMTIgKyBjdXJyZW50RXhwICogMC4wOCkgKiAxNDtcbiAgICAgIGNvbnN0IGRyaWZ0WSA9IE1hdGguY29zKHRoaXMudGltZSAqIDAuMDkpICogMTA7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjg2O1xuICAgICAgY3R4LmRyYXdJbWFnZShiZywgKHRoaXMud2lkdGggLSBidykgLyAyICsgZHJpZnRYLCAodGhpcy5oZWlnaHQgLSBiaCkgLyAyICsgZHJpZnRZLCBidywgYmgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgcmVnaW1lIGNvbG9yIGF1cmFcbiAgICBjb25zdCB7IGN4LCBjeSB9ID0gdGhpcy5nZXRDZW50ZXIoKTtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgY3gsXG4gICAgICBjeSxcbiAgICAgIDIwLFxuICAgICAgY3gsXG4gICAgICBjeSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNjUsXG4gICAgKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBgJHthY2NlbnRDb2xvcn0yMmApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsIGAke2FjY2VudENvbG9yfTA5YCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNCwgNiwgMTYsIDAuNTUpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NjYWxlRmllbGQoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIGN1cnJlbnRFeHA6IG51bWJlcixcbiAgICBhY3RpdmVUb29sOiBJbnN0cnVtZW50TW9kZSxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbWF4RGltID0gTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gUXVhbnR1bSBmb2FtIGdyaWQgYXQgc3ViYXRvbWljIHNjYWxlcyAoZXhwIDwgLTEwKVxuICAgIGlmIChjdXJyZW50RXhwIDwgLTgpIHtcbiAgICAgIGNvbnN0IHN0cmVuZ3RoID0gTWF0aC5taW4oMSwgKC04IC0gY3VycmVudEV4cCkgLyAxNCk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMTkyLCAxMzIsIDI1MiwgJHswLjA5ICogc3RyZW5ndGh9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGNvbnN0IHNwYWNpbmcgPSA0NjtcbiAgICAgIGNvbnN0IHBoYXNlID0gKChjdXJyZW50RXhwICUgMSkgKyAxKSAlIDE7XG4gICAgICBjb25zdCBncmlkU2NhbGUgPSAwLjggKyBwaGFzZSAqIDAuNDtcbiAgICAgIGNvbnN0IHN0ZXAgPSBzcGFjaW5nICogZ3JpZFNjYWxlO1xuICAgICAgZm9yIChsZXQgeCA9IGN4ICUgc3RlcDsgeCA8IHRoaXMud2lkdGg7IHggKz0gc3RlcCkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICAgIGN0eC5saW5lVG8oeCwgdGhpcy5oZWlnaHQpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICBmb3IgKGxldCB5ID0gY3kgJSBzdGVwOyB5IDwgdGhpcy5oZWlnaHQ7IHkgKz0gc3RlcCkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICAgIGN0eC5saW5lVG8odGhpcy53aWR0aCwgeSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIHJhZGlhbCBzdGFyZmllbGQgdGhhdCBzdWJ0bHkgc3RyZWFtcyBvdXR3YXJkL2lud2FyZCBhcyB5b3Ugem9vbVxuICAgIGNvbnN0IHpvb21QaGFzZSA9IGN1cnJlbnRFeHAgKiAwLjM1O1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0YXJzKSB7XG4gICAgICBjb25zdCByYWRpYWxOb3JtID0gKCgocy5kaXN0IC0gem9vbVBoYXNlKSAlIDEpICsgMSkgJSAxO1xuICAgICAgY29uc3QgcmFkaXVzID0gcmFkaWFsTm9ybSAqIG1heERpbSAqIDAuNjg7XG4gICAgICBjb25zdCB4ID0gY3ggKyBNYXRoLmNvcyhzLmFuZ2xlKSAqIHJhZGl1cztcbiAgICAgIGNvbnN0IHkgPSBjeSArIE1hdGguc2luKHMuYW5nbGUpICogcmFkaXVzO1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNDUgKyAwLjU1ICogTWF0aC5zaW4odGhpcy50aW1lICogMi4xICsgcy50d2lua2xlUGhhc2UpO1xuICAgICAgY29uc3QgZWRnZUZhZGUgPSBNYXRoLnNpbihyYWRpYWxOb3JtICogTWF0aC5QSSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcy5odWU7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSB0d2lua2xlICogZWRnZUZhZGUgKiAoYWN0aXZlVG9vbCA9PT0gJ2Nvc21pY19zdXJ2ZXknID8gMC44NSA6IDAuNTUpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCBzLnNpemUgKiAoMC42ICsgcmFkaWFsTm9ybSAqIDAuNyksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb3NtaWNSdWxlclJpbmdzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBoZXJvUmFkaXVzOiBudW1iZXIsXG4gICAgY3VycmVudEV4cDogbnVtYmVyLFxuICAgIGxvY2tlZEZvcmNlSWRzOiBzdHJpbmdbXSxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbWluVmlzaWJsZUV4cCA9IE1hdGguZmxvb3IoY3VycmVudEV4cCkgLSAyO1xuICAgIGNvbnN0IG1heFZpc2libGVFeHAgPSBNYXRoLmNlaWwoY3VycmVudEV4cCkgKyAyO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcblxuICAgIGZvciAobGV0IGUgPSBtaW5WaXNpYmxlRXhwOyBlIDw9IG1heFZpc2libGVFeHA7IGUrKykge1xuICAgICAgaWYgKGUgPCAtMzUgfHwgZSA+IDI2KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGRlbHRhID0gZSAtIGN1cnJlbnRFeHA7XG4gICAgICAvLyBMb2dhcml0aG1pYyByaW5nIHJhZGl1czogZXZlcnkgKzEgb3JkZXIgb2YgbWFnbml0dWRlIG11bHRpcGxpZXMgcmFkaXVzIGJ5IDIuNDUgdmlzdWFsbHlcbiAgICAgIGNvbnN0IHJpbmdSYWRpdXMgPSBoZXJvUmFkaXVzICogTWF0aC5wb3coMi40NSwgZGVsdGEpO1xuICAgICAgaWYgKHJpbmdSYWRpdXMgPCAxOCB8fCByaW5nUmFkaXVzID4gTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC45KSBjb250aW51ZTtcblxuICAgICAgY29uc3QgZGlzdEZhZGUgPSBNYXRoLm1heCgwLCAxIC0gTWF0aC5hYnMoZGVsdGEpIC8gMS44NSk7XG5cbiAgICAgIC8vIEhpZ2hsaWdodCByaW5nIGNvbG9yIGlmIHRoaXMgZXhwb25lbnQgYmVsb25ncyB0byBhIGxvY2tlZCBmb3JjZSByZWdpbWVcbiAgICAgIGNvbnN0IGxvY2tlZEZvcmNlID0gRk9SQ0VfQ0hBTExFTkdFUy5maW5kKFxuICAgICAgICAoZikgPT4gbG9ja2VkRm9yY2VJZHMuaW5jbHVkZXMoZi5pZCkgJiYgZSA+PSBmLm1pbkV4cCAmJiBlIDw9IGYubWF4RXhwLFxuICAgICAgKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gbG9ja2VkRm9yY2VcbiAgICAgICAgPyBgJHtsb2NrZWRGb3JjZS5jb2xvcn1gXG4gICAgICAgIDogJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC40NSknO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gKGxvY2tlZEZvcmNlID8gMC41MiA6IDAuMjgpICogZGlzdEZhZGU7XG4gICAgICBjdHgubGluZVdpZHRoID0gTWF0aC5hYnMoZGVsdGEpIDwgMC4zNSA/IDEuOCA6IDEuMTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChsb2NrZWRGb3JjZSA/IFtdIDogWzUsIDddKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIGN5LCByaW5nUmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFNjaWVudGlmaWMgbm90YXRpb24gbGFiZWwgYWxvbmcgdXBwZXItcmlnaHQgZGlhZ29uYWwgb2YgZWFjaCByaW5nXG4gICAgICBpZiAocmluZ1JhZGl1cyA+IDQ4ICYmIHJpbmdSYWRpdXMgPCBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjQ2KSB7XG4gICAgICAgIGNvbnN0IGxhYmVsQW5nbGUgPSAtTWF0aC5QSSAqIDAuMjU7XG4gICAgICAgIGNvbnN0IGx4ID0gY3ggKyBNYXRoLmNvcyhsYWJlbEFuZ2xlKSAqIHJpbmdSYWRpdXM7XG4gICAgICAgIGNvbnN0IGx5ID0gY3kgKyBNYXRoLnNpbihsYWJlbEFuZ2xlKSAqIHJpbmdSYWRpdXM7XG4gICAgICAgIGNvbnN0IGxhYmVsID0gYDEwXiR7ZX0gbWA7XG5cbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC44NSAqIGRpc3RGYWRlO1xuICAgICAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dChsYWJlbCkud2lkdGg7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3LCAxMSwgMjYsIDAuODIpJztcbiAgICAgICAgY3R4LmZpbGxSZWN0KGx4ICsgNCwgbHkgLSAxMCwgdHcgKyAxMCwgMjApO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gbG9ja2VkRm9yY2UgPyBsb2NrZWRGb3JjZS5jb2xvciA6ICcjY2JkNWUxJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGxhYmVsLCBseCArIDksIGx5KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdNaWxlc3RvbmVzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBoZXJvUmFkaXVzOiBudW1iZXIsXG4gICAgY3VycmVudEV4cDogbnVtYmVyLFxuICAgIGhpZGVMYWJlbDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgLy8gRHJhdyBmcm9tIGxhcmdlc3QgKGZhcnRoZXN0IGJhY2tncm91bmQpIHRvIHNtYWxsZXN0IChmb3JlZ3JvdW5kKVxuICAgIGNvbnN0IHZpc2libGU6IEFycmF5PHsgbTogTWlsZXN0b25lOyBkZWx0YTogbnVtYmVyOyByYWRpdXM6IG51bWJlcjsgYWxwaGE6IG51bWJlciB9PiA9IFtdO1xuXG4gICAgZm9yIChjb25zdCBtIG9mIE1JTEVTVE9ORVMpIHtcbiAgICAgIGNvbnN0IGRlbHRhID0gbS5leHAgLSBjdXJyZW50RXhwO1xuICAgICAgaWYgKGRlbHRhIDwgLTIuMyB8fCBkZWx0YSA+IDIuMykgY29udGludWU7XG4gICAgICBjb25zdCByYWRpdXMgPSBoZXJvUmFkaXVzICogTWF0aC5wb3coMi40NSwgZGVsdGEpO1xuICAgICAgaWYgKHJhZGl1cyA8IDYgfHwgcmFkaXVzID4gTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMS40KSBjb250aW51ZTtcblxuICAgICAgLy8gU21vb3RoIGJlbGwtY3VydmUgb3BhY2l0eSBzbyBvYmplY3RzIGdsaWRlIGluIGNsZWFubHkgYW5kIGRpc3NvbHZlIGFzIHlvdSBwYXNzIHRocm91Z2ggdGhlbVxuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAxIC0gTWF0aC5wb3coTWF0aC5hYnMoZGVsdGEpIC8gMi4yNSwgMS44KSkpO1xuICAgICAgdmlzaWJsZS5wdXNoKHsgbSwgZGVsdGEsIHJhZGl1cywgYWxwaGEgfSk7XG4gICAgfVxuXG4gICAgdmlzaWJsZS5zb3J0KChhLCBiKSA9PiBiLnJhZGl1cyAtIGEucmFkaXVzKTtcblxuICAgIGZvciAoY29uc3QgaXRlbSBvZiB2aXNpYmxlKSB7XG4gICAgICBjb25zdCB7IG0sIGRlbHRhLCByYWRpdXMsIGFscGhhIH0gPSBpdGVtO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuXG4gICAgICAvLyBTdWJ0bGUgZmxvYXRpbmcgcm90YXRpb24gZm9yIGNvc21pYy9xdWFudHVtIG9iamVjdHNcbiAgICAgIGNvbnN0IGdlbnRsZVNwaW4gPVxuICAgICAgICBtLmlkID09PSAnbWlsa3lfd2F5J1xuICAgICAgICAgID8gdGhpcy50aW1lICogMC4wOFxuICAgICAgICAgIDogbS5pZCA9PT0gJ3BsYW5jaycgfHwgbS5pZCA9PT0gJ3Byb3RvbicgfHwgbS5pZCA9PT0gJ3VuaXZlcnNlJ1xuICAgICAgICAgICAgPyBNYXRoLnNpbih0aGlzLnRpbWUgKiAwLjQ1ICsgbS5leHApICogMC4wOFxuICAgICAgICAgICAgOiAwO1xuXG4gICAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgICBjdHgucm90YXRlKGdlbnRsZVNwaW4pO1xuXG4gICAgICBpZiAobS5zcHJpdGVLZXkgJiYgdGhpcy5zcHJpdGVzLmhhcyhtLnNwcml0ZUtleSkpIHtcbiAgICAgICAgY29uc3QgaW1nID0gdGhpcy5zcHJpdGVzLmdldChtLnNwcml0ZUtleSkhO1xuICAgICAgICBjb25zdCBhc3BlY3QgPSBpbWcud2lkdGggLyBpbWcuaGVpZ2h0O1xuICAgICAgICBsZXQgZHJhd0ggPSByYWRpdXMgKiAyLjA1O1xuICAgICAgICBsZXQgZHJhd1cgPSBkcmF3SCAqIGFzcGVjdDtcbiAgICAgICAgaWYgKGFzcGVjdCA+IDEpIHtcbiAgICAgICAgICBkcmF3VyA9IHJhZGl1cyAqIDIuMDU7XG4gICAgICAgICAgZHJhd0ggPSBkcmF3VyAvIGFzcGVjdDtcbiAgICAgICAgfVxuICAgICAgICBjdHguZHJhd0ltYWdlKGltZywgLWRyYXdXIC8gMiwgLWRyYXdIIC8gMiwgZHJhd1csIGRyYXdIKTtcbiAgICAgIH0gZWxzZSBpZiAobS52ZWN0b3JUeXBlKSB7XG4gICAgICAgIHRoaXMuZHJhd1ZlY3Rvck1pbGVzdG9uZShjdHgsIG0udmVjdG9yVHlwZSwgcmFkaXVzLCBtLmNvbG9yKTtcbiAgICAgIH1cblxuICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgLy8gRHJhdyBjcmlzcCBtaWxlc3RvbmUgY2FsbG91dCBiYWRnZSBhYm92ZSBmb2N1cyBzcGVjaW1lbiB3aGVuIHRvYXN0IGlzbid0IG9jY3VweWluZyB0aGF0IHNwYWNlXG4gICAgICBpZiAoIWhpZGVMYWJlbCAmJiBNYXRoLmFicyhkZWx0YSkgPCAwLjcyKSB7XG4gICAgICAgIGNvbnN0IGJhZGdlQWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gTWF0aC5hYnMoZGVsdGEpIC8gMC43Mik7XG4gICAgICAgIHRoaXMuZHJhd01pbGVzdG9uZUxhYmVsKFxuICAgICAgICAgIGN0eCxcbiAgICAgICAgICBjeCxcbiAgICAgICAgICBNYXRoLm1heCgxMDQsIGN5IC0gTWF0aC5taW4ocmFkaXVzLCBoZXJvUmFkaXVzICogMS4xKSAtIDM0KSxcbiAgICAgICAgICBtLFxuICAgICAgICAgIGJhZGdlQWxwaGEsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VmVjdG9yTWlsZXN0b25lKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHR5cGU6IE5vbk51bGxhYmxlPE1pbGVzdG9uZVsndmVjdG9yVHlwZSddPixcbiAgICByOiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBpZiAodHlwZSA9PT0gJ3F1YXJrX3JhbmdlJykge1xuICAgICAgLy8gR2xvd2luZyB3ZWFrIGJvc29uIGV4Y2hhbmdlIGZpZWxkXG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDAsIDAsIHIgKiAwLjEsIDAsIDAsIHIpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMC42NSknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNiwgJ3JnYmEoMTY4LCA4NSwgMjQ3LCAwLjI1KScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjQ0LCAxMTQsIDE4MiwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBXYXZ5IGJvc29uIGV4Y2hhbmdlIGxpbmUgYmV0d2VlbiB0d28gZ2xvd2luZyBub2Rlc1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmOWE4ZDQnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDIsIHIgKiAwLjAzNSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gLTIwOyBpIDw9IDIwOyBpKyspIHtcbiAgICAgICAgY29uc3QgdCA9IGkgLyAyMDtcbiAgICAgICAgY29uc3QgeCA9IHQgKiByICogMC41NTtcbiAgICAgICAgY29uc3QgeSA9IE1hdGguc2luKHQgKiBNYXRoLlBJICogNSArIHRoaXMudGltZSAqIDUpICogciAqIDAuMTI7XG4gICAgICAgIGlmIChpID09PSAtMjApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgZm9yIChjb25zdCBzeCBvZiBbLXIgKiAwLjU1LCByICogMC41NV0pIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmRmNGZmJztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHN4LCAwLCByICogMC4xMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodHlwZSA9PT0gJ2F0b20nKSB7XG4gICAgICAvLyBIeWRyb2dlbiBlbGVjdHJvbiBwcm9iYWJpbGl0eSBjbG91ZCArIDMgb3JiaXRhbCByaW5nc1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCByICogMC4wNSwgMCwgMCwgcik7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNTUpJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjU1LCAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMTQpJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMTg5LCAyNDgsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTI1LCAyMTEsIDI1MiwgMC43MiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDEuNSwgciAqIDAuMDIpO1xuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCAzOyBrKyspIHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnJvdGF0ZSgoayAqIE1hdGguUEkpIC8gMyArIHRoaXMudGltZSAqIDAuMjUpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5lbGxpcHNlKDAsIDAsIHIgKiAwLjg4LCByICogMC4zNCwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGNvbnN0IGVBbmdsZSA9IHRoaXMudGltZSAqIDIuMiArIGsgKiAyLjE7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2UwZjJmZSc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhNYXRoLmNvcyhlQW5nbGUpICogciAqIDAuODgsIE1hdGguc2luKGVBbmdsZSkgKiByICogMC4zNCwgciAqIDAuMDU1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmYjcxODUnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByICogMC4wOSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2UgaWYgKHR5cGUgPT09ICdjZWxsJykge1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgtciAqIDAuMiwgLXIgKiAwLjIsIHIgKiAwLjEsIDAsIDAsIHIpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjM1KScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC43NSwgJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjQ1KScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTEwLCAyMzEsIDE4MywgMC44KScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIHIgKiAwLjg4LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyM2ZWU3YjcnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDIsIHIgKiAwLjA0KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gSW5uZXIgbnVjbGV1c1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE2NywgMjQzLCAyMDgsIDAuNDUpJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMociAqIDAuMTIsIC1yICogMC4wNiwgciAqIDAuMywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2UgaWYgKHR5cGUgPT09ICdzb2xhcl9zeXN0ZW0nKSB7XG4gICAgICAvLyBSYWRpYW50IFN1biArIDQgaW5uZXIgcGxhbmV0IG9yYml0c1xuICAgICAgY29uc3Qgc3VuR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCAyLCAwLCAwLCByICogMC4zMik7XG4gICAgICBzdW5HcmFkLmFkZENvbG9yU3RvcCgwLCAnI2ZlZjljMycpO1xuICAgICAgc3VuR3JhZC5hZGRDb2xvclN0b3AoMC40NSwgJyNmYmJmMjQnKTtcbiAgICAgIHN1bkdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1MSwgMTkxLCAzNiwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzdW5HcmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByICogMC4zMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY29uc3Qgb3JiaXRzID0gW1xuICAgICAgICB7IHJhZDogMC4zNSwgc3BlZWQ6IDEuNSwgc2l6ZTogMC4wMywgY29sOiAnI2NiZDVlMScgfSxcbiAgICAgICAgeyByYWQ6IDAuNTQsIHNwZWVkOiAxLjAsIHNpemU6IDAuMDQyLCBjb2w6ICcjZmRlNjhhJyB9LFxuICAgICAgICB7IHJhZDogMC43NCwgc3BlZWQ6IDAuNywgc2l6ZTogMC4wNDgsIGNvbDogJyMzOGJkZjgnIH0sXG4gICAgICAgIHsgcmFkOiAwLjk0LCBzcGVlZDogMC40OCwgc2l6ZTogMC4wMzgsIGNvbDogJyNmYjcxODUnIH0sXG4gICAgICBdO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBvcmJpdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgbyA9IG9yYml0c1tpXTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjM4KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSBNYXRoLm1heCgxLjIsIHIgKiAwLjAxNCk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCByICogby5yYWQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAgIGNvbnN0IGEgPSB0aGlzLnRpbWUgKiBvLnNwZWVkICsgaSAqIDEuNDtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IG8uY29sO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoTWF0aC5jb3MoYSkgKiByICogby5yYWQsIE1hdGguc2luKGEpICogciAqIG8ucmFkLCByICogby5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0eXBlID09PSAnb29ydF9jbG91ZCcpIHtcbiAgICAgIC8vIFNoaW1tZXJpbmcgc3BoZXJpY2FsIGljeSBjb21ldCBzaGVsbFxuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCByICogMC41NSwgMCwgMCwgcik7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgxMDMsIDIzMiwgMjQ5LCAwLjA0KScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC43LCAncmdiYSgxMDMsIDIzMiwgMjQ5LCAwLjI1KScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTAzLCAyMzIsIDI0OSwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNjZmZhZmUnO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0MjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSAoaSAvIDQyKSAqIE1hdGguUEkgKiAyICsgdGhpcy50aW1lICogMC4wNjtcbiAgICAgICAgY29uc3QgcnIgPSByICogKDAuNjQgKyAoKGkgKiAzNykgJSAxMDApIC8gMzQwKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKE1hdGguY29zKGEpICogcnIsIE1hdGguc2luKGEpICogcnIsIE1hdGgubWF4KDEuNSwgciAqIDAuMDE4KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgICAgLy8gVGlueSBnbG93aW5nIFN1biBhdCBjZW50ZXJcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZkZTY4YSc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIE1hdGgubWF4KDMsIHIgKiAwLjA1KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9IGVsc2UgaWYgKHR5cGUgPT09ICdsYW5pYWtlYScpIHtcbiAgICAgIC8vIEZsb3dpbmcgcml2ZXItbGlrZSBzdXBlcmNsdXN0ZXIgZmlsYW1lbnRzXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTQ7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gKGkgLyAxNCkgKiBNYXRoLlBJICogMjtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDEuNSwgciAqIDAuMDIyKTtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhICo9IDAuOTI7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygwLCAwKTtcbiAgICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oXG4gICAgICAgICAgTWF0aC5jb3MoYSArIDAuMzUpICogciAqIDAuNTUsXG4gICAgICAgICAgTWF0aC5zaW4oYSArIDAuMzUpICogciAqIDAuNTUsXG4gICAgICAgICAgTWF0aC5jb3MoYSkgKiByICogMC45NCxcbiAgICAgICAgICBNYXRoLnNpbihhKSAqIHIgKiAwLjk0LFxuICAgICAgICApO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICBjb25zdCBjb3JlR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCAyLCAwLCAwLCByICogMC40NSk7XG4gICAgICBjb3JlR3JhZC5hZGRDb2xvclN0b3AoMCwgJyNmZWYzYzcnKTtcbiAgICAgIGNvcmVHcmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDI0NSwgMTU4LCAxMSwgMC41NSknKTtcbiAgICAgIGNvcmVHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDUsIDE1OCwgMTEsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gY29yZUdyYWQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIHIgKiAwLjQ1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWlsZXN0b25lTGFiZWwoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBtOiBNaWxlc3RvbmUsXG4gICAgYWxwaGE6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuXG4gICAgY29uc3QgdGl0bGUgPSBtLm5hbWUudG9VcHBlckNhc2UoKTtcbiAgICBjb25zdCBzdWIgPSBgJHttLmRpc3BsYXlTaXplfSAgXHUyMDIyICAke20ucGxhaW5Db21wYXJlfWA7XG5cbiAgICBjdHguZm9udCA9ICc3MDAgMTVweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjb25zdCB0aXRsZVcgPSBjdHgubWVhc3VyZVRleHQodGl0bGUpLndpZHRoO1xuICAgIGN0eC5mb250ID0gJzQwMCAxM3B4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGNvbnN0IHN1YlcgPSBNYXRoLm1pbih0aGlzLndpZHRoIC0gNDAsIGN0eC5tZWFzdXJlVGV4dChzdWIpLndpZHRoKTtcblxuICAgIGNvbnN0IGJveFcgPSBNYXRoLm1pbih0aGlzLndpZHRoIC0gMjgsIE1hdGgubWF4KHRpdGxlVywgc3ViVykgKyAyOCk7XG4gICAgY29uc3QgYm94SCA9IDQ4O1xuICAgIGNvbnN0IGNsYW1wZWRZID0gTWF0aC5taW4oeSwgdGhpcy5oZWlnaHQgLSAyMTApO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDcsIDExLCAyNiwgMC44NCknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGAke20uY29sb3J9YWFgO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4IC0gYm94VyAvIDIsIGNsYW1wZWRZIC0gYm94SCAvIDIsIGJveFcsIGJveEgsIDEyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5mb250ID0gJzcwMCAxNXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgY3R4LmZpbGxUZXh0KHRpdGxlLCB4LCBjbGFtcGVkWSAtIDkpO1xuXG4gICAgY3R4LmZvbnQgPSAnNDAwIDEyLjVweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyNjYmQ1ZTEnO1xuICAgIGN0eC5maWxsVGV4dChzdWIsIHgsIGNsYW1wZWRZICsgMTAsIGJveFcgLSAyMCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RhcmdldFJldGljbGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIGhlcm9SYWRpdXM6IG51bWJlcixcbiAgICBpc0RyYWdnaW5nQ2FyZDogYm9vbGVhbixcbiAgICBoYXNTZWxlY3RlZEZvcmNlOiBib29sZWFuLFxuICAgIGFjY2VudENvbG9yOiBzdHJpbmcsXG4gICAgYWN0aXZlVG9vbDogSW5zdHJ1bWVudE1vZGUsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHIgPSBoZXJvUmFkaXVzICogMS4xMjtcbiAgICBjb25zdCBhY3RpdmUgPSBpc0RyYWdnaW5nQ2FyZCB8fCBoYXNTZWxlY3RlZEZvcmNlO1xuICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHRoaXMudGltZSAqIDQuMikgKiAoYWN0aXZlID8gMC4wMzUgOiAwLjAxKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjeCwgY3kpO1xuXG4gICAgLy8gT3V0ZXIgcHJlY2lzaW9uIHJldGljbGUgdGlja3NcbiAgICBjdHguc3Ryb2tlU3R5bGUgPVxuICAgICAgdGhpcy5hbWJlckZsYXNoID4gMC4wNVxuICAgICAgICA/ICcjZjU5ZTBiJ1xuICAgICAgICA6IGFjdGl2ZVxuICAgICAgICAgID8gJyMzOGJkZjgnXG4gICAgICAgICAgOiBgJHthY2NlbnRDb2xvcn04OGA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGFjdGl2ZSA/IDIuNSA6IDEuNTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBhY3RpdmUgPyAwLjkyIDogMC40ODtcblxuICAgIGNvbnN0IHJTY2FsZWQgPSByICogcHVsc2U7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IHN0YXJ0QSA9IGkgKiAoTWF0aC5QSSAvIDIpICsgMC4yNTtcbiAgICAgIGNvbnN0IGVuZEEgPSBzdGFydEEgKyBNYXRoLlBJIC8gMiAtIDAuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgclNjYWxlZCwgc3RhcnRBLCBlbmRBKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBQcmVjaXNpb24gY2FyZGluYWwgcnVsZXIgdGlja3NcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEyOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoaSAvIDEyKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgaW5uZXIgPSByU2NhbGVkIC0gKGkgJSAzID09PSAwID8gMTAgOiA1KTtcbiAgICAgIGNvbnN0IG91dGVyID0gclNjYWxlZCArIDQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKE1hdGguY29zKGEpICogaW5uZXIsIE1hdGguc2luKGEpICogaW5uZXIpO1xuICAgICAgY3R4LmxpbmVUbyhNYXRoLmNvcyhhKSAqIG91dGVyLCBNYXRoLnNpbihhKSAqIG91dGVyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgZHJvcC1wcm9tcHQgaGFsbyB3aGVuIGRyYWdnaW5nIGEgZm9yY2UgY2FyZFxuICAgIGlmIChpc0RyYWdnaW5nQ2FyZCkge1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgwLCAwLCByU2NhbGVkICogMC41LCAwLCAwLCByU2NhbGVkICogMS4yKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4wNCknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNzUsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yMiknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LCAxODksIDI0OCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoMCwgMCwgclNjYWxlZCAqIDEuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBSYWRpbyBzd2VlcCBhcm0gd2hlbiBSYWRpbyBJbnRlcmZlcm9tZXRlciBpcyBhY3RpdmVcbiAgICBpZiAoYWN0aXZlVG9vbCA9PT0gJ3JhZGlvJykge1xuICAgICAgY29uc3Qgc3dlZXBBID0gdGhpcy50aW1lICogMC45O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUxLCAxOTEsIDM2LCAwLjU1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgMCk7XG4gICAgICBjdHgubGluZVRvKE1hdGguY29zKHN3ZWVwQSkgKiByU2NhbGVkLCBNYXRoLnNpbihzd2VlcEEpICogclNjYWxlZCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0luc3RydW1lbnRPdmVybGF5KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBoZXJvUmFkaXVzOiBudW1iZXIsXG4gICAgYWN0aXZlVG9vbDogSW5zdHJ1bWVudE1vZGUsXG4gICAgY3VycmVudEV4cDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBpZiAoYWN0aXZlVG9vbCA9PT0gJ29wdGljYWwnKSByZXR1cm47XG4gICAgY3R4LnNhdmUoKTtcbiAgICBpZiAoYWN0aXZlVG9vbCA9PT0gJ2VsZWN0cm9uJykge1xuICAgICAgLy8gQ3Jpc3AgY3lhbiBlbGVjdHJvbiBzY2FubGluZXMgYWNyb3NzIHZpZXdwb3J0XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjAzNSknO1xuICAgICAgZm9yIChsZXQgeSA9IDA7IHkgPCB0aGlzLmhlaWdodDsgeSArPSA2KSB7XG4gICAgICAgIGN0eC5maWxsUmVjdCgwLCB5LCB0aGlzLndpZHRoLCAxKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGFjdGl2ZVRvb2wgPT09ICdjb2xsaWRlcicpIHtcbiAgICAgIC8vIEhpZ2gtZW5lcmd5IHBhcnRpY2xlIGNvbGxpc2lvbiBjcm9zc2hhaXJzXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDExMywgMTMzLCAwLjIyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oY3ggLSBoZXJvUmFkaXVzICogMS44LCBjeSk7XG4gICAgICBjdHgubGluZVRvKGN4ICsgaGVyb1JhZGl1cyAqIDEuOCwgY3kpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCwgY3kgLSBoZXJvUmFkaXVzICogMS41KTtcbiAgICAgIGN0eC5saW5lVG8oY3gsIGN5ICsgaGVyb1JhZGl1cyAqIDEuNSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfSBlbHNlIGlmIChhY3RpdmVUb29sID09PSAnY29zbWljX3N1cnZleScpIHtcbiAgICAgIC8vIFN1YnRsZSByZWRzaGlmdCBjb250b3VyIGxhYmVsXG4gICAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMzIsIDEyMSwgMjQ5LCAwLjY1KSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgIGN0eC5maWxsVGV4dChcbiAgICAgICAgYFNVUlZFWSBURUxFTUVUUlkgLy8gMTBeJHtmb3JtYXRTY2lFeHBvbmVudChjdXJyZW50RXhwKX0gbWAsXG4gICAgICAgIHRoaXMud2lkdGggLSAyMCxcbiAgICAgICAgOTIsXG4gICAgICApO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VmZ4KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBoZXJvUmFkaXVzOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIC8vIENlbGVicmF0b3J5IHJhZGlhbCBnbG93XG4gICAgaWYgKHRoaXMuc3VjY2Vzc0dsb3cgPiAwLjAxKSB7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGN4LCBjeSwgMTAsIGN4LCBjeSwgaGVyb1JhZGl1cyAqIDIuMik7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBgJHt0aGlzLnN1Y2Nlc3NDb2xvcn00NGApO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwwLDAsMCknKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSB0aGlzLnN1Y2Nlc3NHbG93O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgaGVyb1JhZGl1cyAqIDIuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gR2VudGxlIGNvcnJlY3RpdmUgYW1iZXIgZWRnZSBwdWxzZSBvbiBtaXNwbGFjZW1lbnRcbiAgICBpZiAodGhpcy5hbWJlckZsYXNoID4gMC4wMSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHRoaXMuYW1iZXJGbGFzaCAqIDAuMjg7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgICBjeCxcbiAgICAgICAgY3ksXG4gICAgICAgIGhlcm9SYWRpdXMgKiAwLjcsXG4gICAgICAgIGN4LFxuICAgICAgICBjeSxcbiAgICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC42NSxcbiAgICAgICk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDUsIDE1OCwgMTEsIDApJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDUsIDE1OCwgMTEsIDAuODUpJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIEV4cGFuZGluZyBxdWFudHVtIHJpbmdzXG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucmluZ3MpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCByLmFscGhhKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHIuY29sb3I7XG4gICAgICBjdHgubGluZVdpZHRoID0gci5saW5lV2lkdGg7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IHIuaXNBbWJlciA/IDEwIDogMTg7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSByLmNvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhyLngsIHIueSwgci5yYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gU3BhcmtsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zcGFya2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5zaXplICogYWxwaGEsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBkZWxldGVTdGF0ZSxcbiAgbG9hZFN0YXRlLFxuICByZWdpc3RlckF1dG9TYXZlLFxuICBzYXZlU3RhdGUsXG59IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQ29zbWljQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7XG4gIEZPUkNFX0NIQUxMRU5HRVMsXG4gIE1BWF9FWFAsXG4gIE1JTEVTVE9ORVMsXG4gIE1JTl9FWFAsXG4gIFNDSUVOQ0VfVE9PTFMsXG4gIGZvcm1hdFNjaUV4cG9uZW50LFxuICBnZXROZWFyZXN0TWlsZXN0b25lLFxuICBnZXRSZWdpbWVGb3JFeHAsXG59IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBDb3NtaWNSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHR5cGUge1xuICBGb3JjZUNoYWxsZW5nZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEluc3RydW1lbnRNb2RlLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIGxvY2tlZEZvcmNlSWRzOiBbXSxcbiAgdW5sb2NrZWRUb29sSWRzOiBbJ29wdGljYWwnXSxcbiAgc2Vlbkd1aWRlSWRzOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICBsYXN0RXhwOiAwLjIsXG59O1xuXG5pbnRlcmZhY2UgVHV0b3JpYWxTdGVwIHtcbiAgdGl0bGU6IHN0cmluZztcbiAgYm9keTogc3RyaW5nO1xuICB2b2NhYjogc3RyaW5nO1xuICBkZW1vRXhwOiBudW1iZXI7XG59XG5cbmNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIHRpdGxlOiAnU3RlcCAxOiBHbGlkZSBBY3Jvc3MgNjEgUG93ZXJzIG9mIFRlbicsXG4gICAgYm9keTogJ0RyYWcgdGhlIENvc21pYyBSdWxlciBzbGlkZXIgYXQgdGhlIGJvdHRvbSAob3Igc2Nyb2xsIC8gcGluY2ggLyBwcmVzcyBBcnJvdyBrZXlzKSB0byB6b29tIHNlYW1sZXNzbHkgZnJvbSB0aGUgbWljcm9zY29waWMgUGxhbmNrIExlbmd0aCAoMTBcdTIwN0JcdTAwQjNcdTIwNzUgbSkgYWxsIHRoZSB3YXkgb3V0IHRvIHRoZSBPYnNlcnZhYmxlIFVuaXZlcnNlICgxMFx1MDBCMlx1MjA3NiBtKS4nLFxuICAgIHZvY2FiOlxuICAgICAgJzxzdHJvbmc+U2NpZW50aWZpYyBOb3RhdGlvbjo8L3N0cm9uZz4gRXZlcnkgKzEgc3RlcCBpbiB0aGUgZXhwb25lbnQgbWFrZXMgdGhpbmdzIDxzdHJvbmc+MTAgdGltZXMgYmlnZ2VyPC9zdHJvbmc+ISAxMFx1MjA3MCBtIGlzIDEgbWV0ZXIgKGh1bWFuIHNjYWxlKSwgd2hpbGUgMTBcdTIwNzcgbSBpcyAxMCBtaWxsaW9uIG1ldGVycyAoRWFydGgpLicsXG4gICAgZGVtb0V4cDogMC4yLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICdTdGVwIDI6IE1hdGNoIERvbWluYW50IEZvcmNlcyB0byBUaGVpciBTY2FsZScsXG4gICAgYm9keTogJ1NlbGVjdCBhbnkgTXlzdGVyeSBGb3JjZSBjYXJkIGluIHRoZSBib3R0b20gZGVjayB0byByZWFkIGl0cyBjbHVlLCBnbGlkZSB0byB0aGUgc2NhbGUgd2hlcmUgdGhhdCBmb3JjZSB0YWtlcyBjb21tYW5kLCBhbmQgZWl0aGVyIDxzdHJvbmc+ZHJhZyB0aGUgY2FyZCBvbnRvIHRoZSBnbG93aW5nIGNlbnRlciByaW5nPC9zdHJvbmc+IG9yIHByZXNzIDxzdHJvbmc+TE9DSyBGT1JDRSBIRVJFPC9zdHJvbmc+LicsXG4gICAgdm9jYWI6XG4gICAgICAnPHN0cm9uZz5JbnN0YW50IEZlZWRiYWNrOjwvc3Ryb25nPiBBIGNvcnJlY3QgbG9jayB0cmlnZ2VycyBleHBhbmRpbmcgcXVhbnR1bSByaW5ncyBhbmQgYSBzY2llbmNlIGRpc2NvdmVyeS4gQSBtaXNwbGFjZW1lbnQgZ2l2ZXMgYSBnZW50bGUgYW1iZXIgaGludCBzbyB5b3UgY2FuIGdsaWRlIGFuZCByZXRyeSByaWdodCBhd2F5IScsXG4gICAgZGVtb0V4cDogLTE1LjAsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ1N0ZXAgMzogVW5sb2NrIFJlYWwtV29ybGQgU2NpZW5jZSBUb29scycsXG4gICAgYm9keTogJ0FzIHlvdSBsb2NrIGZvcmNlcyBhY3Jvc3MgbmF0dXJlLCB5b3UgdW5sb2NrIHJlYWxpc3RpYyBzY2llbnRpZmljIGluc3RydW1lbnRzIFx1MjAxNCBQYXJ0aWNsZSBBY2NlbGVyYXRvcnMsIEVsZWN0cm9uIE1pY3Jvc2NvcGVzLCBSYWRpbyBBcnJheXMsIGFuZCBDb3NtaWMgU3VydmV5cyBcdTIwMTQgaW5zaWRlIHRoZSA8c3Ryb25nPlx1RDgzRFx1REQyRCBUb29sczwvc3Ryb25nPiBwYW5lbC4nLFxuICAgIHZvY2FiOlxuICAgICAgJzxzdHJvbmc+UmVhZHkgdG8gUGlsb3QhPC9zdHJvbmc+IFN0YXJ0IGJ5IGxvY2tpbmcgYW55IGZvcmNlIGNhcmQgXHUyMDE0IHRyeSBnbGlkaW5nIHRvIHRoZSBQcm90b24gKDEwXHUyMDdCXHUwMEI5XHUyMDc1IG0pLCBETkEgKDEwXHUyMDdCXHUyMDc5IG0pLCBvciBQbGFuZXQgRWFydGggKDEwXHUyMDc3IG0pIScsXG4gICAgZGVtb0V4cDogNy4xLFxuICB9LFxuXTtcblxuY2xhc3MgQ29zbWljU2NhbGVHYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBDb3NtaWNSZW5kZXJlcjtcbiAgcHJpdmF0ZSBhdWRpbzogQ29zbWljQXVkaW87XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjdXJyZW50RXhwID0gMC4yO1xuICBwcml2YXRlIHRhcmdldEV4cCA9IDAuMjtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDk5OyAvLyBHZW50bGUgZWR1Y2F0aW9uYWwgbW9kZSBcdTIwMTQgcmV0cmllcyBuZXZlciBraWNrIHlvdSBvdXRcblxuICBwcml2YXRlIGxvY2tlZEZvcmNlSWRzOiBTZXQ8c3RyaW5nPiA9IG5ldyBTZXQoKTtcbiAgcHJpdmF0ZSB1bmxvY2tlZFRvb2xJZHM6IFNldDxJbnN0cnVtZW50TW9kZT4gPSBuZXcgU2V0KFsnb3B0aWNhbCddKTtcbiAgcHJpdmF0ZSBzZWVuR3VpZGVJZHM6IFNldDxzdHJpbmc+ID0gbmV3IFNldCgpO1xuICBwcml2YXRlIGFjdGl2ZVRvb2w6IEluc3RydW1lbnRNb2RlID0gJ29wdGljYWwnO1xuICBwcml2YXRlIHNlbGVjdGVkRm9yY2VJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHV0b3JpYWxDb21wbGV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAtMTtcbiAgcHJpdmF0ZSBiZXN0U2NvcmUgPSAwO1xuXG4gIC8vIERyYWcgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnZ2luZ0ZvcmNlOiBGb3JjZUNoYWxsZW5nZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzRHJhZ2dpbmdTbGlkZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBndWlkZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBsYXN0UmVnaW1lSWQgPSAnJztcbiAgcHJpdmF0ZSBsYXN0RnJhbWVUaW1lID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG5cbiAgLy8gVG91Y2ggcGluY2ggem9vbSBzdGF0ZVxuICBwcml2YXRlIGFjdGl2ZVBvaW50ZXJzOiBNYXA8bnVtYmVyLCB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIGxhc3RQaW5jaERpc3QgPSAwO1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgZWxUaXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFVpTGF5ZXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0blN0YXJ0ITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5Db250aW51ZSE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsU2NpVmFsdWUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFJlZ2ltZUJhZGdlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxOZWFyZXN0TGFiZWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEZvcmNlc1Byb2dyZXNzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTY29yZVZhbHVlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5Ub29scyE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuVHV0b3JpYWwhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bk11dGUhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFJ1bGVyV3JhcCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsUnVsZXJGaWxsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSdWxlckJhbmRzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSdWxlclRodW1iITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSdWxlclRpY2tzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5ab29tSW4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0blpvb21PdXQhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEZvcmNlRGVjayE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ2x1ZUJhciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ2x1ZVRpdGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxDbHVlRGVzYyE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuTG9ja0ZvcmNlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxGZWVkYmFja1RvYXN0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxEcmFnR2hvc3QhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEd1aWRlUG9wdXAhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEd1aWRlVGl0bGUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEd1aWRlQm9keSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsR3VpZGVWb2NhYiE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuQ2xvc2VHdWlkZSE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsVHV0b3JpYWxNb2RhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVHV0VGl0bGUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFR1dEJvZHkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFR1dFZvY2FiITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUdXREb3RzITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5UdXRCYWNrITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5UdXROZXh0ITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5UdXRTa2lwITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUb29sc01vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUb29sc0xpc3QhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkNsb3NlVG9vbHMhOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFZpY3RvcnlNb2RhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVmljdG9yeVN1bW1hcnkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkZyZWVFeHBsb3JlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5QbGF5QWdhaW4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb3NtaWMtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBDb3NtaWNSZW5kZXJlcih0aGlzLmNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBDb3NtaWNBdWRpbygpO1xuXG4gICAgdGhpcy5iaW5kRG9tKCk7XG4gICAgdGhpcy5idWlsZFJ1bGVyVGlja3MoKTtcbiAgICB0aGlzLmJ1aWxkRm9yY2VEZWNrKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRG9tKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ5SWQgPSA8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKSA9PiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCkgYXMgVDtcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5ID0gYnlJZCgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuZWxVaUxheWVyID0gYnlJZCgndWktbGF5ZXInKTtcbiAgICB0aGlzLmVsQnRuU3RhcnQgPSBieUlkKCdidG4tc3RhcnQnKTtcbiAgICB0aGlzLmVsQnRuQ29udGludWUgPSBieUlkKCdidG4tY29udGludWUnKTtcbiAgICB0aGlzLmVsU2NpVmFsdWUgPSBieUlkKCdzY2ktdmFsdWUnKTtcbiAgICB0aGlzLmVsUmVnaW1lQmFkZ2UgPSBieUlkKCdyZWdpbWUtYmFkZ2UnKTtcbiAgICB0aGlzLmVsTmVhcmVzdExhYmVsID0gYnlJZCgnbmVhcmVzdC1sYWJlbCcpO1xuICAgIHRoaXMuZWxGb3JjZXNQcm9ncmVzcyA9IGJ5SWQoJ2ZvcmNlcy1wcm9ncmVzcycpO1xuICAgIHRoaXMuZWxTY29yZVZhbHVlID0gYnlJZCgnc2NvcmUtdmFsdWUnKTtcbiAgICB0aGlzLmVsQnRuVG9vbHMgPSBieUlkKCdidG4tdG9vbHMnKTtcbiAgICB0aGlzLmVsQnRuVHV0b3JpYWwgPSBieUlkKCdidG4tdHV0b3JpYWwnKTtcbiAgICB0aGlzLmVsQnRuTXV0ZSA9IGJ5SWQoJ2J0bi1tdXRlJyk7XG4gICAgdGhpcy5lbFJ1bGVyV3JhcCA9IGJ5SWQoJ3J1bGVyLXRyYWNrLXdyYXAnKTtcbiAgICB0aGlzLmVsUnVsZXJGaWxsID0gYnlJZCgncnVsZXItZmlsbCcpO1xuICAgIHRoaXMuZWxSdWxlckJhbmRzID0gYnlJZCgncnVsZXItYmFuZHMnKTtcbiAgICB0aGlzLmVsUnVsZXJUaHVtYiA9IGJ5SWQoJ3J1bGVyLXRodW1iJyk7XG4gICAgdGhpcy5lbFJ1bGVyVGlja3MgPSBieUlkKCdydWxlci10aWNrcycpO1xuICAgIHRoaXMuZWxCdG5ab29tSW4gPSBieUlkKCdidG4tem9vbS1pbicpO1xuICAgIHRoaXMuZWxCdG5ab29tT3V0ID0gYnlJZCgnYnRuLXpvb20tb3V0Jyk7XG4gICAgdGhpcy5lbEZvcmNlRGVjayA9IGJ5SWQoJ2ZvcmNlLWRlY2snKTtcbiAgICB0aGlzLmVsQ2x1ZUJhciA9IGJ5SWQoJ2NsdWUtYmFyJyk7XG4gICAgdGhpcy5lbENsdWVUaXRsZSA9IGJ5SWQoJ2NsdWUtdGl0bGUnKTtcbiAgICB0aGlzLmVsQ2x1ZURlc2MgPSBieUlkKCdjbHVlLWRlc2MnKTtcbiAgICB0aGlzLmVsQnRuTG9ja0ZvcmNlID0gYnlJZCgnYnRuLWxvY2stZm9yY2UnKTtcbiAgICB0aGlzLmVsRmVlZGJhY2tUb2FzdCA9IGJ5SWQoJ2ZlZWRiYWNrLXRvYXN0Jyk7XG4gICAgdGhpcy5lbERyYWdHaG9zdCA9IGJ5SWQoJ2RyYWctZ2hvc3QnKTtcbiAgICB0aGlzLmVsR3VpZGVQb3B1cCA9IGJ5SWQoJ2d1aWRlLXBvcHVwJyk7XG4gICAgdGhpcy5lbEd1aWRlVGl0bGUgPSBieUlkKCdndWlkZS1wb3B1cC10aXRsZScpO1xuICAgIHRoaXMuZWxHdWlkZUJvZHkgPSBieUlkKCdndWlkZS1wb3B1cC1ib2R5Jyk7XG4gICAgdGhpcy5lbEd1aWRlVm9jYWIgPSBieUlkKCdndWlkZS1wb3B1cC12b2NhYicpO1xuICAgIHRoaXMuZWxCdG5DbG9zZUd1aWRlID0gYnlJZCgnYnRuLWNsb3NlLWd1aWRlJyk7XG4gICAgdGhpcy5lbFR1dG9yaWFsTW9kYWwgPSBieUlkKCd0dXRvcmlhbC1tb2RhbCcpO1xuICAgIHRoaXMuZWxUdXRUaXRsZSA9IGJ5SWQoJ3R1dC10aXRsZScpO1xuICAgIHRoaXMuZWxUdXRCb2R5ID0gYnlJZCgndHV0LWJvZHknKTtcbiAgICB0aGlzLmVsVHV0Vm9jYWIgPSBieUlkKCd0dXQtdm9jYWInKTtcbiAgICB0aGlzLmVsVHV0RG90cyA9IGJ5SWQoJ3R1dC1kb3RzJyk7XG4gICAgdGhpcy5lbEJ0blR1dEJhY2sgPSBieUlkKCdidG4tdHV0LWJhY2snKTtcbiAgICB0aGlzLmVsQnRuVHV0TmV4dCA9IGJ5SWQoJ2J0bi10dXQtbmV4dCcpO1xuICAgIHRoaXMuZWxCdG5UdXRTa2lwID0gYnlJZCgnYnRuLXR1dC1za2lwJyk7XG4gICAgdGhpcy5lbFRvb2xzTW9kYWwgPSBieUlkKCd0b29scy1tb2RhbCcpO1xuICAgIHRoaXMuZWxUb29sc0xpc3QgPSBieUlkKCd0b29scy1saXN0Jyk7XG4gICAgdGhpcy5lbEJ0bkNsb3NlVG9vbHMgPSBieUlkKCdidG4tY2xvc2UtdG9vbHMnKTtcbiAgICB0aGlzLmVsVmljdG9yeU1vZGFsID0gYnlJZCgndmljdG9yeS1tb2RhbCcpO1xuICAgIHRoaXMuZWxWaWN0b3J5U3VtbWFyeSA9IGJ5SWQoJ3ZpY3Rvcnktc3VtbWFyeScpO1xuICAgIHRoaXMuZWxCdG5GcmVlRXhwbG9yZSA9IGJ5SWQoJ2J0bi1mcmVlLWV4cGxvcmUnKTtcbiAgICB0aGlzLmVsQnRuUGxheUFnYWluID0gYnlJZCgnYnRuLXBsYXktYWdhaW4nKTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKSk7XG5cbiAgICAvLyBXYWl0IGZvciBmb250cyAmIGxvYWQgc3ByaXRlcy9hdWRpby9zYXZlIGluIHBhcmFsbGVsXG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgZG9jdW1lbnQuZm9udHM/LnJlYWR5ID8/IFByb21pc2UucmVzb2x2ZSgpLFxuICAgICAgdGhpcy5yZW5kZXJlci5sb2FkQXNzZXRzKCksXG4gICAgICB0aGlzLmF1ZGlvLnByZWxvYWQoKSxcbiAgICAgIHRoaXMuaHlkcmF0ZVNhdmUoKSxcbiAgICBdKTtcblxuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHRoaXMucmVuZGVyUnVsZXJCYW5kcygpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IGNvc21pY19zY2FsZV9zYXZlOiB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCkgfSksIHtcbiAgICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgIH0pO1xuXG4gICAgdGhpcy5sYXN0RnJhbWVUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgobm93KSA9PiB0aGlzLmxvb3Aobm93KSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oJ2Nvc21pY19zY2FsZV9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0JykgcmV0dXJuO1xuICAgIHRoaXMuYmVzdFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHJhdy5iZXN0U2NvcmUpID8gcmF3LmJlc3RTY29yZSA6IDA7XG4gICAgdGhpcy50dXRvcmlhbENvbXBsZXRlZCA9IEJvb2xlYW4ocmF3LnR1dG9yaWFsQ29tcGxldGVkKTtcblxuICAgIGlmIChBcnJheS5pc0FycmF5KHJhdy5sb2NrZWRGb3JjZUlkcykgJiYgcmF3LmxvY2tlZEZvcmNlSWRzLmxlbmd0aCA+IDApIHtcbiAgICAgIGZvciAoY29uc3QgaWQgb2YgcmF3LmxvY2tlZEZvcmNlSWRzKSB7XG4gICAgICAgIGlmIChGT1JDRV9DSEFMTEVOR0VTLnNvbWUoKGYpID0+IGYuaWQgPT09IGlkKSkge1xuICAgICAgICAgIHRoaXMubG9ja2VkRm9yY2VJZHMuYWRkKGlkKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKEFycmF5LmlzQXJyYXkocmF3LnVubG9ja2VkVG9vbElkcykpIHtcbiAgICAgICAgZm9yIChjb25zdCB0IG9mIHJhdy51bmxvY2tlZFRvb2xJZHMpIHtcbiAgICAgICAgICBpZiAoU0NJRU5DRV9UT09MUy5zb21lKCh0b29sKSA9PiB0b29sLmlkID09PSB0KSkge1xuICAgICAgICAgICAgdGhpcy51bmxvY2tlZFRvb2xJZHMuYWRkKHQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgaWYgKEFycmF5LmlzQXJyYXkocmF3LnNlZW5HdWlkZUlkcykpIHtcbiAgICAgICAgZm9yIChjb25zdCBnIG9mIHJhdy5zZWVuR3VpZGVJZHMpIHRoaXMuc2Vlbkd1aWRlSWRzLmFkZChnKTtcbiAgICAgIH1cbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3Lmxhc3RFeHApKSB7XG4gICAgICAgIHRoaXMuY3VycmVudEV4cCA9IHRoaXMuY2xhbXBFeHAocmF3Lmxhc3RFeHApO1xuICAgICAgICB0aGlzLnRhcmdldEV4cCA9IHRoaXMuY3VycmVudEV4cDtcbiAgICAgIH1cbiAgICAgIC8vIFNob3cgUmVzdW1lIGJ1dHRvbiBpZiBwbGF5ZXIgaGFzIHBhcnRpYWwgcHJvZ3Jlc3NcbiAgICAgIGlmICh0aGlzLmxvY2tlZEZvcmNlSWRzLnNpemUgPiAwICYmIHRoaXMubG9ja2VkRm9yY2VJZHMuc2l6ZSA8IEZPUkNFX0NIQUxMRU5HRVMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMuZWxCdG5Db250aW51ZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2F2ZVNuYXBzaG90KCk6IFNhdmVEYXRhIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGJlc3RTY29yZTogTWF0aC5tYXgodGhpcy5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgbG9ja2VkRm9yY2VJZHM6IEFycmF5LmZyb20odGhpcy5sb2NrZWRGb3JjZUlkcyksXG4gICAgICB1bmxvY2tlZFRvb2xJZHM6IEFycmF5LmZyb20odGhpcy51bmxvY2tlZFRvb2xJZHMpLFxuICAgICAgc2Vlbkd1aWRlSWRzOiBBcnJheS5mcm9tKHRoaXMuc2Vlbkd1aWRlSWRzKSxcbiAgICAgIHR1dG9yaWFsQ29tcGxldGVkOiB0aGlzLnR1dG9yaWFsQ29tcGxldGVkLFxuICAgICAgbGFzdEV4cDogTWF0aC5yb3VuZCh0aGlzLnRhcmdldEV4cCAqIDEwMCkgLyAxMDAsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ2Nvc21pY19zY2FsZV9zYXZlJywgdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKHdpbmRvdy5pbm5lcldpZHRoLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBleHBUb1BlcmNlbnQoZXhwOiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiAoKGV4cCAtIE1JTl9FWFApIC8gKE1BWF9FWFAgLSBNSU5fRVhQKSkgKiAxMDA7XG4gIH1cblxuICBwcml2YXRlIGNsYW1wRXhwKGV4cDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgoTUlOX0VYUCwgTWF0aC5taW4oTUFYX0VYUCwgZXhwKSk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUnVsZXJUaWNrcygpOiB2b2lkIHtcbiAgICB0aGlzLmVsUnVsZXJUaWNrcy5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBrZWVwQWx3YXlzID0gbmV3IFNldChbJ3BsYW5jaycsICdwcm90b24nLCAnaHVtYW4nLCAnZWFydGgnLCAnbWlsa3lfd2F5JywgJ3VuaXZlcnNlJ10pO1xuICAgIGZvciAoY29uc3QgbSBvZiBNSUxFU1RPTkVTKSB7XG4gICAgICBpZiAoIW0uc2hvd09uUnVsZXIpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgdGljayA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgdGljay50eXBlID0gJ2J1dHRvbic7XG4gICAgICB0aWNrLmNsYXNzTmFtZSA9ICdydWxlci10aWNrJyArIChrZWVwQWx3YXlzLmhhcyhtLmlkKSA/ICcnIDogJyBoaWRlLW5hcnJvdycpO1xuICAgICAgdGljay5zdHlsZS5sZWZ0ID0gYCR7dGhpcy5leHBUb1BlcmNlbnQobS5leHApfSVgO1xuICAgICAgaWYgKG0uZXhwIDw9IE1JTl9FWFAgKyAwLjUpIHtcbiAgICAgICAgdGljay5zdHlsZS50cmFuc2Zvcm0gPSAndHJhbnNsYXRlWCgwJSknO1xuICAgICAgfSBlbHNlIGlmIChtLmV4cCA+PSBNQVhfRVhQIC0gMC41KSB7XG4gICAgICAgIHRpY2suc3R5bGUudHJhbnNmb3JtID0gJ3RyYW5zbGF0ZVgoLTEwMCUpJztcbiAgICAgIH1cbiAgICAgIHRpY2suaW5uZXJIVE1MID0gYDEwPHN1cD4ke01hdGgucm91bmQobS5leHApfTwvc3VwPmA7XG4gICAgICB0aWNrLnRpdGxlID0gYCR7bS5uYW1lfSAoJHttLmRpc3BsYXlTaXplfSlgO1xuICAgICAgdGljay5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5zZXRUYXJnZXRFeHAobS5leHApO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmVsUnVsZXJUaWNrcy5hcHBlbmRDaGlsZCh0aWNrKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclJ1bGVyQmFuZHMoKTogdm9pZCB7XG4gICAgdGhpcy5lbFJ1bGVyQmFuZHMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBmIG9mIEZPUkNFX0NIQUxMRU5HRVMpIHtcbiAgICAgIGlmICghdGhpcy5sb2NrZWRGb3JjZUlkcy5oYXMoZi5pZCkpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYmFuZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYmFuZC5jbGFzc05hbWUgPSAncnVsZXItYmFuZCc7XG4gICAgICBjb25zdCBsZWZ0ID0gdGhpcy5leHBUb1BlcmNlbnQoZi5taW5FeHApO1xuICAgICAgY29uc3QgcmlnaHQgPSB0aGlzLmV4cFRvUGVyY2VudChmLm1heEV4cCk7XG4gICAgICBiYW5kLnN0eWxlLmxlZnQgPSBgJHtsZWZ0fSVgO1xuICAgICAgYmFuZC5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDEuNSwgcmlnaHQgLSBsZWZ0KX0lYDtcbiAgICAgIGJhbmQuc3R5bGUuYmFja2dyb3VuZCA9IGYuY29sb3I7XG4gICAgICB0aGlzLmVsUnVsZXJCYW5kcy5hcHBlbmRDaGlsZChiYW5kKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkRm9yY2VEZWNrKCk6IHZvaWQge1xuICAgIHRoaXMuZWxGb3JjZURlY2suaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBmIG9mIEZPUkNFX0NIQUxMRU5HRVMpIHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2ZvcmNlLWNhcmQnO1xuICAgICAgY2FyZC5kYXRhc2V0LmZvcmNlSWQgPSBmLmlkO1xuICAgICAgY2FyZC5zZXRBdHRyaWJ1dGUoJ3JvbGUnLCAnYnV0dG9uJyk7XG4gICAgICBjYXJkLnNldEF0dHJpYnV0ZSgndGFiaW5kZXgnLCAnMCcpO1xuXG4gICAgICBjb25zdCBpY29uID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpY29uLmNsYXNzTmFtZSA9ICdmb3JjZS1pY29uJztcbiAgICAgIGljb24uc3R5bGUuY29sb3IgPSBmLmNvbG9yO1xuICAgICAgaWNvbi50ZXh0Q29udGVudCA9IGYuaWNvbjtcblxuICAgICAgY29uc3QgaW5mbyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaW5mby5jbGFzc05hbWUgPSAnZm9yY2UtY2FyZC1pbmZvJztcblxuICAgICAgY29uc3QgbmFtZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbmFtZS5jbGFzc05hbWUgPSAnZm9yY2UtY2FyZC1uYW1lJztcbiAgICAgIG5hbWUudGV4dENvbnRlbnQgPSBmLnNob3J0TmFtZTtcblxuICAgICAgY29uc3Qgc3RhdHVzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBzdGF0dXMuY2xhc3NOYW1lID0gJ2ZvcmNlLWNhcmQtc3RhdHVzJztcbiAgICAgIHN0YXR1cy50ZXh0Q29udGVudCA9ICdEcmFnIG9yIFRhcCc7XG5cbiAgICAgIGluZm8uYXBwZW5kQ2hpbGQobmFtZSk7XG4gICAgICBpbmZvLmFwcGVuZENoaWxkKHN0YXR1cyk7XG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGljb24pO1xuICAgICAgY2FyZC5hcHBlbmRDaGlsZChpbmZvKTtcblxuICAgICAgdGhpcy53aXJlRm9yY2VDYXJkKGNhcmQsIGYpO1xuICAgICAgdGhpcy5lbEZvcmNlRGVjay5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gICAgdGhpcy5yZWZyZXNoRm9yY2VEZWNrU3R5bGVzKCk7XG4gIH1cblxuICBwcml2YXRlIHdpcmVGb3JjZUNhcmQoY2FyZDogSFRNTEVsZW1lbnQsIGZvcmNlOiBGb3JjZUNoYWxsZW5nZSk6IHZvaWQge1xuICAgIGxldCBzdGFydFggPSAwO1xuICAgIGxldCBzdGFydFkgPSAwO1xuICAgIGxldCBtb3ZlZCA9IGZhbHNlO1xuXG4gICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc3RhcnRYID0gZS5jbGllbnRYO1xuICAgICAgc3RhcnRZID0gZS5jbGllbnRZO1xuICAgICAgbW92ZWQgPSBmYWxzZTtcblxuICAgICAgaWYgKHRoaXMubG9ja2VkRm9yY2VJZHMuaGFzKGZvcmNlLmlkKSkge1xuICAgICAgICAvLyBDbGlja2luZyBhIGxvY2tlZCBmb3JjZSBnbGlkZXMgdG8gaXRzIHJlZ2ltZSBhbmQgc2hvd3MgaXRzIGZhY3QhXG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuc2V0VGFyZ2V0RXhwKGZvcmNlLmlkZWFsRXhwKTtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoYFx1MjcxMyAke2ZvcmNlLm5hbWV9OiAke2ZvcmNlLmRpc2NvdmVyeUZhY3R9YCwgJ3N1Y2Nlc3MnLCA1LjUpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGNhcmQuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuXG4gICAgICBjb25zdCBvbk1vdmUgPSAoZXY6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgICBjb25zdCBkeCA9IGV2LmNsaWVudFggLSBzdGFydFg7XG4gICAgICAgIGNvbnN0IGR5ID0gZXYuY2xpZW50WSAtIHN0YXJ0WTtcbiAgICAgICAgaWYgKCFtb3ZlZCAmJiBNYXRoLmh5cG90KGR4LCBkeSkgPiAxMCAmJiBNYXRoLmFicyhkeSkgPiBNYXRoLmFicyhkeCkgKiAwLjYpIHtcbiAgICAgICAgICBtb3ZlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5kcmFnZ2luZ0ZvcmNlID0gZm9yY2U7XG4gICAgICAgICAgdGhpcy5zZWxlY3RGb3JjZShmb3JjZS5pZCk7XG4gICAgICAgICAgdGhpcy5lbERyYWdHaG9zdC5pbm5lckhUTUwgPSBgPHNwYW4gc3R5bGU9XCJjb2xvcjoke2ZvcmNlLmNvbG9yfVwiPiR7Zm9yY2UuaWNvbn08L3NwYW4+ICR7Zm9yY2UubmFtZX1gO1xuICAgICAgICAgIHRoaXMuZWxEcmFnR2hvc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuZHJhZ2dpbmdGb3JjZSkge1xuICAgICAgICAgIHRoaXMuZWxEcmFnR2hvc3Quc3R5bGUubGVmdCA9IGAke2V2LmNsaWVudFh9cHhgO1xuICAgICAgICAgIHRoaXMuZWxEcmFnR2hvc3Quc3R5bGUudG9wID0gYCR7ZXYuY2xpZW50WX1weGA7XG4gICAgICAgIH1cbiAgICAgIH07XG5cbiAgICAgIGNvbnN0IG9uVXAgPSAoZXY6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgICBjYXJkLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgb25Nb3ZlKTtcbiAgICAgICAgY2FyZC5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBvblVwKTtcbiAgICAgICAgY2FyZC5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgb25VcCk7XG5cbiAgICAgICAgaWYgKHRoaXMuZHJhZ2dpbmdGb3JjZSkge1xuICAgICAgICAgIHRoaXMuZWxEcmFnR2hvc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgY29uc3QgZHJvcEZvcmNlID0gdGhpcy5kcmFnZ2luZ0ZvcmNlO1xuICAgICAgICAgIHRoaXMuZHJhZ2dpbmdGb3JjZSA9IG51bGw7XG4gICAgICAgICAgLy8gSWYgZHJvcHBlZCBhYm92ZSB0aGUgYm90dG9tIGRvY2sgKGluIHRoZSBjb3NtaWMgdmlld3BvcnQpLCBhdHRlbXB0IG1hdGNoIVxuICAgICAgICAgIGNvbnN0IGRvY2tSZWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvdHRvbS1kb2NrJykhLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgICAgIGlmIChldi5jbGllbnRZIDwgZG9ja1JlY3QudG9wIC0gMTApIHtcbiAgICAgICAgICAgIHRoaXMudHJ5TWF0Y2hGb3JjZShkcm9wRm9yY2UuaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBTaW1wbGUgdGFwL2NsaWNrIHNlbGVjdHMgdGhlIGZvcmNlIGNhcmRcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0Rm9yY2UodGhpcy5zZWxlY3RlZEZvcmNlSWQgPT09IGZvcmNlLmlkID8gbnVsbCA6IGZvcmNlLmlkKTtcbiAgICAgICAgfVxuICAgICAgfTtcblxuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIG9uTW92ZSk7XG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIG9uVXApO1xuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgb25VcCk7XG4gICAgfSk7XG5cbiAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNlbGVjdEZvcmNlKGZvcmNlLmlkKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaEZvcmNlRGVja1N0eWxlcygpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkcyA9IHRoaXMuZWxGb3JjZURlY2sucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5mb3JjZS1jYXJkJyk7XG4gICAgY2FyZHMuZm9yRWFjaCgoY2FyZCkgPT4ge1xuICAgICAgY29uc3QgaWQgPSBjYXJkLmRhdGFzZXQuZm9yY2VJZCB8fCAnJztcbiAgICAgIGNvbnN0IGxvY2tlZCA9IHRoaXMubG9ja2VkRm9yY2VJZHMuaGFzKGlkKTtcbiAgICAgIGNvbnN0IHNlbGVjdGVkID0gdGhpcy5zZWxlY3RlZEZvcmNlSWQgPT09IGlkO1xuICAgICAgY2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdsb2NrZWQnLCBsb2NrZWQpO1xuICAgICAgY2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIHNlbGVjdGVkICYmICFsb2NrZWQpO1xuICAgICAgY29uc3Qgc3RhdHVzID0gY2FyZC5xdWVyeVNlbGVjdG9yKCcuZm9yY2UtY2FyZC1zdGF0dXMnKTtcbiAgICAgIGlmIChzdGF0dXMpIHtcbiAgICAgICAgc3RhdHVzLnRleHRDb250ZW50ID0gbG9ja2VkID8gJ1x1MjcxMyBMb2NrZWQnIDogc2VsZWN0ZWQgPyAnUmVhZHkgdG8gTG9jaycgOiAnRHJhZyBvciBUYXAnO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RGb3JjZShmb3JjZUlkOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZEZvcmNlSWQgPSBmb3JjZUlkO1xuICAgIHRoaXMucmVmcmVzaEZvcmNlRGVja1N0eWxlcygpO1xuXG4gICAgaWYgKCFmb3JjZUlkKSB7XG4gICAgICB0aGlzLmVsQ2x1ZUJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBmb3JjZSA9IEZPUkNFX0NIQUxMRU5HRVMuZmluZCgoZikgPT4gZi5pZCA9PT0gZm9yY2VJZCk7XG4gICAgaWYgKCFmb3JjZSB8fCB0aGlzLmxvY2tlZEZvcmNlSWRzLmhhcyhmb3JjZS5pZCkpIHtcbiAgICAgIHRoaXMuZWxDbHVlQmFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZWxDbHVlVGl0bGUuaW5uZXJIVE1MID0gYDxzcGFuIHN0eWxlPVwiY29sb3I6JHtmb3JjZS5jb2xvcn1cIj4ke2ZvcmNlLmljb259ICR7Zm9yY2UubmFtZX08L3NwYW4+IFx1MjAxNCAke2ZvcmNlLnBsYWluVGVybX1gO1xuICAgIHRoaXMuZWxDbHVlRGVzYy50ZXh0Q29udGVudCA9IGBNeXN0ZXJ5IENsdWU6ICR7Zm9yY2UuY2x1ZX1gO1xuICAgIHRoaXMuZWxDbHVlQmFyLnN0eWxlLmJvcmRlckNvbG9yID0gZm9yY2UuY29sb3I7XG4gICAgdGhpcy5lbENsdWVCYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgLy8gVGl0bGUgQ1RBXG4gICAgdGhpcy5lbEJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnRNaXNzaW9uKHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bkNvbnRpbnVlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnRNaXNzaW9uKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIC8vIExvY2sgRm9yY2UgYnV0dG9uXG4gICAgdGhpcy5lbEJ0bkxvY2tGb3JjZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5zZWxlY3RlZEZvcmNlSWQpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudHJ5TWF0Y2hGb3JjZSh0aGlzLnNlbGVjdGVkRm9yY2VJZCk7XG4gICAgfSk7XG5cbiAgICAvLyBDbGlja2luZyB0aGUgY2VudGVyIHJldGljbGUgb24gY2FudmFzIGxvY2tzIHNlbGVjdGVkIGZvcmNlIVxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLnNlbGVjdGVkRm9yY2VJZCkgcmV0dXJuO1xuICAgICAgY29uc3QgeyBjeCwgY3ksIGhlcm9SYWRpdXMgfSA9IHRoaXMucmVuZGVyZXIuZ2V0Q2VudGVyKCk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChlLmNsaWVudFggLSBjeCwgZS5jbGllbnRZIC0gY3kpO1xuICAgICAgaWYgKGRpc3QgPD0gaGVyb1JhZGl1cyAqIDEuMzUpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnRyeU1hdGNoRm9yY2UodGhpcy5zZWxlY3RlZEZvcmNlSWQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gU2xpZGVyIHBvaW50ZXIgZHJhZ1xuICAgIGNvbnN0IHVwZGF0ZVNsaWRlckZyb21Qb2ludGVyID0gKGNsaWVudFg6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuZWxSdWxlcldyYXAuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCByYXRpbyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIChjbGllbnRYIC0gcmVjdC5sZWZ0KSAvIE1hdGgubWF4KDEsIHJlY3Qud2lkdGgpKSk7XG4gICAgICBjb25zdCBleHAgPSBNSU5fRVhQICsgcmF0aW8gKiAoTUFYX0VYUCAtIE1JTl9FWFApO1xuICAgICAgdGhpcy5zZXRUYXJnZXRFeHAoZXhwKTtcbiAgICB9O1xuXG4gICAgdGhpcy5lbFJ1bGVyV3JhcC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5jbGFzc0xpc3QuY29udGFpbnMoJ3J1bGVyLXRpY2snKSkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5pc0RyYWdnaW5nU2xpZGVyID0gdHJ1ZTtcbiAgICAgIHRoaXMuZWxSdWxlcldyYXAuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgdXBkYXRlU2xpZGVyRnJvbVBvaW50ZXIoZS5jbGllbnRYKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxSdWxlcldyYXAuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmdTbGlkZXIpIHJldHVybjtcbiAgICAgIHVwZGF0ZVNsaWRlckZyb21Qb2ludGVyKGUuY2xpZW50WCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBlbmRTbGlkZXJEcmFnID0gKCkgPT4ge1xuICAgICAgdGhpcy5pc0RyYWdnaW5nU2xpZGVyID0gZmFsc2U7XG4gICAgfTtcbiAgICB0aGlzLmVsUnVsZXJXcmFwLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZFNsaWRlckRyYWcpO1xuICAgIHRoaXMuZWxSdWxlcldyYXAuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZFNsaWRlckRyYWcpO1xuXG4gICAgLy8gRmluZSB6b29tIG51ZGdlIGJ1dHRvbnNcbiAgICB0aGlzLmVsQnRuWm9vbUluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2V0VGFyZ2V0RXhwKHRoaXMudGFyZ2V0RXhwIC0gMS41KTtcbiAgICB9KTtcbiAgICB0aGlzLmVsQnRuWm9vbU91dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNldFRhcmdldEV4cCh0aGlzLnRhcmdldEV4cCArIDEuNSk7XG4gICAgfSk7XG5cbiAgICAvLyBNb3VzZSB3aGVlbCB6b29tIG9uIGNhbnZhc1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgICAnd2hlZWwnLFxuICAgICAgKGUpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gTWF0aC5zaWduKGUuZGVsdGFZKSAqIDAuODU7XG4gICAgICAgIHRoaXMuc2V0VGFyZ2V0RXhwKHRoaXMudGFyZ2V0RXhwICsgZGVsdGEpO1xuICAgICAgfSxcbiAgICAgIHsgcGFzc2l2ZTogZmFsc2UgfSxcbiAgICApO1xuXG4gICAgLy8gVHdvLWZpbmdlciBwaW5jaCB6b29tICYgdmVydGljYWwgZHJhZyB6b29tIG9uIGNhbnZhc1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJzLnNldChlLnBvaW50ZXJJZCwgeyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9KTtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZVBvaW50ZXJzLnNpemUgPT09IDIpIHtcbiAgICAgICAgY29uc3QgcHRzID0gQXJyYXkuZnJvbSh0aGlzLmFjdGl2ZVBvaW50ZXJzLnZhbHVlcygpKTtcbiAgICAgICAgdGhpcy5sYXN0UGluY2hEaXN0ID0gTWF0aC5oeXBvdChwdHNbMF0ueCAtIHB0c1sxXS54LCBwdHNbMF0ueSAtIHB0c1sxXS55KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5hY3RpdmVQb2ludGVycy5oYXMoZS5wb2ludGVySWQpKSByZXR1cm47XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJzLnNldChlLnBvaW50ZXJJZCwgeyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9KTtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZVBvaW50ZXJzLnNpemUgPT09IDIpIHtcbiAgICAgICAgY29uc3QgcHRzID0gQXJyYXkuZnJvbSh0aGlzLmFjdGl2ZVBvaW50ZXJzLnZhbHVlcygpKTtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QocHRzWzBdLnggLSBwdHNbMV0ueCwgcHRzWzBdLnkgLSBwdHNbMV0ueSk7XG4gICAgICAgIGlmICh0aGlzLmxhc3RQaW5jaERpc3QgPiAwKSB7XG4gICAgICAgICAgY29uc3QgZGVsdGEgPSAodGhpcy5sYXN0UGluY2hEaXN0IC0gZGlzdCkgKiAwLjA0O1xuICAgICAgICAgIHRoaXMuc2V0VGFyZ2V0RXhwKHRoaXMudGFyZ2V0RXhwICsgZGVsdGEpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMubGFzdFBpbmNoRGlzdCA9IGRpc3Q7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBjb25zdCByZWxlYXNlQ2FudmFzUG9pbnRlciA9IChlOiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgIHRoaXMuYWN0aXZlUG9pbnRlcnMuZGVsZXRlKGUucG9pbnRlcklkKTtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZVBvaW50ZXJzLnNpemUgPCAyKSB0aGlzLmxhc3RQaW5jaERpc3QgPSAwO1xuICAgIH07XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgcmVsZWFzZUNhbnZhc1BvaW50ZXIpO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCByZWxlYXNlQ2FudmFzUG9pbnRlcik7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXJ0TWlzc2lvbih0cnVlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdBcnJvd1VwJyB8fCBlLmtleSA9PT0gJysnIHx8IGUua2V5ID09PSAnPScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNldFRhcmdldEV4cCh0aGlzLnRhcmdldEV4cCArIDEuMCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICctJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2V0VGFyZ2V0RXhwKHRoaXMudGFyZ2V0RXhwIC0gMS4wKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPj0gJzEnICYmIGUua2V5IDw9ICc2Jykge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoZS5rZXkpIC0gMTtcbiAgICAgICAgY29uc3QgZiA9IEZPUkNFX0NIQUxMRU5HRVNbaWR4XTtcbiAgICAgICAgaWYgKGYgJiYgIXRoaXMubG9ja2VkRm9yY2VJZHMuaGFzKGYuaWQpKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdEZvcmNlKGYuaWQpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSAmJiB0aGlzLnNlbGVjdGVkRm9yY2VJZCAmJiB0aGlzLnR1dG9yaWFsU3RlcCA8IDApIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnRyeU1hdGNoRm9yY2UodGhpcy5zZWxlY3RlZEZvcmNlSWQpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5jbG9zZUFsbE1vZGFscygpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gVG9wIEhVRCBidXR0b25zXG4gICAgdGhpcy5lbEJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blR1dG9yaWFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3BlblR1dG9yaWFsKDApO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blRvb2xzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZWxCdG5Ub29scy5jbGFzc0xpc3QucmVtb3ZlKCdoaWdobGlnaHQnKTtcbiAgICAgIHRoaXMub3BlblRvb2xzTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5DbG9zZUd1aWRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbEd1aWRlUG9wdXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICAvLyBUdXRvcmlhbCBidXR0b25zXG4gICAgdGhpcy5lbEJ0blR1dFNraXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMuZWxCdG5UdXRCYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA+IDApIHRoaXMub3BlblR1dG9yaWFsKHRoaXMudHV0b3JpYWxTdGVwIC0gMSk7XG4gICAgfSk7XG4gICAgdGhpcy5lbEJ0blR1dE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSkge1xuICAgICAgICB0aGlzLm9wZW5UdXRvcmlhbCh0aGlzLnR1dG9yaWFsU3RlcCArIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gVG9vbHMgbW9kYWwgY2xvc2VcbiAgICB0aGlzLmVsQnRuQ2xvc2VUb29scy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmVsVG9vbHNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsVG9vbHNNb2RhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMuZWxUb29sc01vZGFsKSB0aGlzLmVsVG9vbHNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIC8vIFZpY3RvcnkgbW9kYWwgYnV0dG9uc1xuICAgIHRoaXMuZWxCdG5GcmVlRXhwbG9yZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMuZWxWaWN0b3J5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuUGxheUFnYWluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMucmVzZXRSdW4oKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VBbGxNb2RhbHMoKTogdm9pZCB7XG4gICAgdGhpcy5lbFRvb2xzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbEd1aWRlUG9wdXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID49IDApIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgfVxuXG4gIHN0YXJ0TWlzc2lvbihmcmVzaCA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKGZyZXNoKSB7XG4gICAgICB0aGlzLmxvY2tlZEZvcmNlSWRzLmNsZWFyKCk7XG4gICAgICB0aGlzLnVubG9ja2VkVG9vbElkcyA9IG5ldyBTZXQoWydvcHRpY2FsJ10pO1xuICAgICAgdGhpcy5zZWVuR3VpZGVJZHMuY2xlYXIoKTtcbiAgICAgIHRoaXMuYWN0aXZlVG9vbCA9ICdvcHRpY2FsJztcbiAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgdGhpcy5jdXJyZW50RXhwID0gMC4yO1xuICAgICAgdGhpcy50YXJnZXRFeHAgPSAwLjI7XG4gICAgICB2b2lkIGRlbGV0ZVN0YXRlKCdjb3NtaWNfc2NhbGVfc2F2ZScpO1xuICAgIH1cblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuZWxUaXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFVpTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFZpY3RvcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIHRoaXMucmVuZGVyUnVsZXJCYW5kcygpO1xuICAgIHRoaXMucmVmcmVzaEZvcmNlRGVja1N0eWxlcygpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICAvLyBBdXRvLXNlbGVjdCBmaXJzdCB1bmxvY2tlZCBmb3JjZSBzbyBwbGF5ZXIgaW1tZWRpYXRlbHkgc2VlcyBhbiBhY3Rpb25hYmxlIG9iamVjdGl2ZVxuICAgIGNvbnN0IG5leHRGb3JjZSA9IEZPUkNFX0NIQUxMRU5HRVMuZmluZCgoZikgPT4gIXRoaXMubG9ja2VkRm9yY2VJZHMuaGFzKGYuaWQpKTtcbiAgICBpZiAobmV4dEZvcmNlKSB0aGlzLnNlbGVjdEZvcmNlKG5leHRGb3JjZS5pZCk7XG5cbiAgICBpZiAoIXRoaXMudHV0b3JpYWxDb21wbGV0ZWQgJiYgZnJlc2gpIHtcbiAgICAgIHRoaXMub3BlblR1dG9yaWFsKDApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRSdW4oKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdGhpcy5zdGFydE1pc3Npb24odHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5UdXRvcmlhbChzdGVwOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IHN0ZXA7XG4gICAgY29uc3QgZGF0YSA9IFRVVE9SSUFMX1NURVBTW3N0ZXBdO1xuICAgIHRoaXMuZWxUdXRUaXRsZS50ZXh0Q29udGVudCA9IGRhdGEudGl0bGU7XG4gICAgdGhpcy5lbFR1dEJvZHkuaW5uZXJIVE1MID0gZGF0YS5ib2R5O1xuICAgIHRoaXMuZWxUdXRWb2NhYi5pbm5lckhUTUwgPSBkYXRhLnZvY2FiO1xuICAgIHRoaXMuc2V0VGFyZ2V0RXhwKGRhdGEuZGVtb0V4cCk7XG5cbiAgICB0aGlzLmVsVHV0RG90cy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBkb3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGRvdC5jbGFzc05hbWUgPSAnc3RlcC1kb3QnICsgKGkgPT09IHN0ZXAgPyAnIGFjdGl2ZScgOiAnJyk7XG4gICAgICB0aGlzLmVsVHV0RG90cy5hcHBlbmRDaGlsZChkb3QpO1xuICAgIH1cblxuICAgIHRoaXMuZWxCdG5UdXRCYWNrLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHN0ZXAgPT09IDApO1xuICAgIHRoaXMuZWxCdG5UdXROZXh0LnRleHRDb250ZW50ID1cbiAgICAgIHN0ZXAgPT09IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAtIDEgPyAnU3RhcnQgRXhwbG9yaW5nISBcdTIxOTInIDogJ05leHQgU3RlcCBcdTIxOTInO1xuICAgIHRoaXMuZWxDbHVlQmFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxUdXRvcmlhbE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IC0xO1xuICAgIHRoaXMudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgIHRoaXMuZWxUdXRvcmlhbE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkRm9yY2VJZCkge1xuICAgICAgdGhpcy5zZWxlY3RGb3JjZSh0aGlzLnNlbGVjdGVkRm9yY2VJZCk7XG4gICAgfVxuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlblRvb2xzTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5lbFRvb2xzTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHRvb2wgb2YgU0NJRU5DRV9UT09MUykge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnVubG9ja2VkVG9vbElkcy5oYXModG9vbC5pZCk7XG4gICAgICBjb25zdCBpc0FjdGl2ZSA9IHRoaXMuYWN0aXZlVG9vbCA9PT0gdG9vbC5pZDtcbiAgICAgIGNvbnN0IHJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcm93LmNsYXNzTmFtZSA9XG4gICAgICAgICd0b29sLXJvdycgKyAodW5sb2NrZWQgPyAnJyA6ICcgbG9ja2VkLXRvb2wnKSArIChpc0FjdGl2ZSA/ICcgYWN0aXZlLXRvb2wnIDogJycpO1xuXG4gICAgICBjb25zdCBpbmZvID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpbmZvLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInRvb2wtc2NhbGVcIj4ke3Rvb2wuc2NhbGVSYW5nZX08L2Rpdj5cbiAgICAgICAgPGg0PiR7dG9vbC5pY29ufSAke3Rvb2wubmFtZX08L2g0PlxuICAgICAgICA8cD4ke3VubG9ja2VkID8gdG9vbC5kZXNjcmlwdGlvbiA6IGBcdUQ4M0RcdUREMTIgJHt0b29sLnVubG9ja1JlcXVpcmVtZW50fWB9PC9wPlxuICAgICAgICAke3VubG9ja2VkID8gYDxwIHN0eWxlPVwiY29sb3I6IzdkZDNmYzttYXJnaW4tdG9wOjRweDtmb250LXNpemU6MTJweDtcIj4ke3Rvb2wud29ya2Zsb3dUaXB9PC9wPmAgOiAnJ31cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBpc0FjdGl2ZSA/ICdwcmltYXJ5LWJ0bicgOiAnc2Vjb25kYXJ5LWJ0bic7XG4gICAgICBidG4uc3R5bGUubWluSGVpZ2h0ID0gJzM4cHgnO1xuICAgICAgYnRuLnN0eWxlLnBhZGRpbmcgPSAnNnB4IDEycHgnO1xuICAgICAgYnRuLnN0eWxlLmZvbnRTaXplID0gJzEzcHgnO1xuICAgICAgYnRuLmRpc2FibGVkID0gIXVubG9ja2VkO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gaXNBY3RpdmUgPyAnQWN0aXZlJyA6IHVubG9ja2VkID8gJ1VzZSBUb29sJyA6ICdMb2NrZWQnO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXVubG9ja2VkKSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuYWN0aXZlVG9vbCA9IHRvb2wuaWQ7XG4gICAgICAgIHRoaXMub3BlblRvb2xzTW9kYWwoKTtcbiAgICAgICAgdGhpcy5zaG93VG9hc3QoYCR7dG9vbC5pY29ufSAke3Rvb2wubmFtZX0gSFVEIG92ZXJsYXkgYWN0aXZhdGVkIWAsICdpbmZvJywgMy4yKTtcbiAgICAgIH0pO1xuXG4gICAgICByb3cuYXBwZW5kQ2hpbGQoaW5mbyk7XG4gICAgICByb3cuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHRoaXMuZWxUb29sc0xpc3QuYXBwZW5kQ2hpbGQocm93KTtcbiAgICB9XG4gICAgdGhpcy5lbFRvb2xzTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBzZXRUYXJnZXRFeHAoZXhwOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRhcmdldEV4cCA9IHRoaXMuY2xhbXBFeHAoZXhwKTtcbiAgfVxuXG4gIHRyeU1hdGNoRm9yY2UoZm9yY2VJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZm9yY2UgPSBGT1JDRV9DSEFMTEVOR0VTLmZpbmQoKGYpID0+IGYuaWQgPT09IGZvcmNlSWQpO1xuICAgIGlmICghZm9yY2UgfHwgdGhpcy5sb2NrZWRGb3JjZUlkcy5oYXMoZm9yY2UuaWQpKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBleHAgPSB0aGlzLmN1cnJlbnRFeHA7XG4gICAgY29uc3QgaXNDb3JyZWN0ID0gZXhwID49IGZvcmNlLm1pbkV4cCAmJiBleHAgPD0gZm9yY2UubWF4RXhwO1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgdGhpcy5sb2NrZWRGb3JjZUlkcy5hZGQoZm9yY2UuaWQpO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTUwICsgdGhpcy5zdHJlYWsgKiAyNTtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuXG4gICAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJNYXRjaEVmZmVjdChmb3JjZS5jb2xvcik7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlNYXRjaCgpO1xuXG4gICAgICAvLyBDaGVjayByZWFsLXdvcmxkIHNjaWVudGlmaWMgdG9vbCB1bmxvY2shXG4gICAgICBsZXQgdW5sb2NrTXNnID0gJyc7XG4gICAgICBpZiAoZm9yY2UudW5sb2Nrc1Rvb2xJZCAmJiAhdGhpcy51bmxvY2tlZFRvb2xJZHMuaGFzKGZvcmNlLnVubG9ja3NUb29sSWQpKSB7XG4gICAgICAgIHRoaXMudW5sb2NrZWRUb29sSWRzLmFkZChmb3JjZS51bmxvY2tzVG9vbElkKTtcbiAgICAgICAgY29uc3QgdG9vbCA9IFNDSUVOQ0VfVE9PTFMuZmluZCgodCkgPT4gdC5pZCA9PT0gZm9yY2UudW5sb2Nrc1Rvb2xJZCk7XG4gICAgICAgIGlmICh0b29sKSB7XG4gICAgICAgICAgdGhpcy5hY3RpdmVUb29sID0gdG9vbC5pZDtcbiAgICAgICAgICB0aGlzLmVsQnRuVG9vbHMuY2xhc3NMaXN0LmFkZCgnaGlnaGxpZ2h0Jyk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5VG9vbFVubG9jaygpO1xuICAgICAgICAgIHVubG9ja01zZyA9IGAgVW5sb2NrZWQgVG9vbDogJHt0b29sLmljb259ICR7dG9vbC5uYW1lfSFgO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgICBgXHUyNzI2ICR7Zm9yY2UubmFtZX0gTG9ja2VkISAke2ZvcmNlLmRpc2NvdmVyeUZhY3R9JHt1bmxvY2tNc2d9YCxcbiAgICAgICAgJ3N1Y2Nlc3MnLFxuICAgICAgICA2LjUsXG4gICAgICApO1xuXG4gICAgICB0aGlzLnJlbmRlclJ1bGVyQmFuZHMoKTtcbiAgICAgIHRoaXMucmVmcmVzaEZvcmNlRGVja1N0eWxlcygpO1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcblxuICAgICAgLy8gU2VsZWN0IG5leHQgdW5sb2NrZWQgZm9yY2UgYXV0b21hdGljYWxseVxuICAgICAgY29uc3QgbmV4dEZvcmNlID0gRk9SQ0VfQ0hBTExFTkdFUy5maW5kKChmKSA9PiAhdGhpcy5sb2NrZWRGb3JjZUlkcy5oYXMoZi5pZCkpO1xuICAgICAgaWYgKG5leHRGb3JjZSkge1xuICAgICAgICB0aGlzLnNlbGVjdEZvcmNlKG5leHRGb3JjZS5pZCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNlbGVjdEZvcmNlKG51bGwpO1xuICAgICAgICB0aGlzLnRyaWdnZXJWaWN0b3J5KCk7XG4gICAgICB9XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gR2VudGxlIGNvcnJlY3RpdmUgYW1iZXIgZmxhc2ggKyBkaXJlY3Rpb25hbCBoaW50XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJSZXRyeUVmZmVjdCgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5UmV0cnkoKTtcblxuICAgICAgY29uc3QgZGlyZWN0aW9uID1cbiAgICAgICAgZXhwIDwgZm9yY2UubWluRXhwXG4gICAgICAgICAgPyAnWm9vbSBPVVQgKGxhcmdlciwgc2xpZGUgcmlnaHQgXHUyMTkyKSdcbiAgICAgICAgICA6ICdab29tIElOIChzbWFsbGVyLCBzbGlkZSBsZWZ0IFx1MjE5MCknO1xuICAgICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICAgIGBOb3QgcXVpdGUhICR7Zm9yY2UubmFtZX0gY29tbWFuZHMgYSBkaWZmZXJlbnQgc2NhbGUuIEhpbnQ6ICR7ZGlyZWN0aW9ufS4gJHtmb3JjZS5jbHVlfWAsXG4gICAgICAgICdhbWJlcicsXG4gICAgICAgIDUuMCxcbiAgICAgICk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyVmljdG9yeSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5lbFZpY3RvcnlTdW1tYXJ5LmlubmVySFRNTCA9IGBZb3UgbG9ja2VkIGFsbCA8c3Ryb25nPiR7Rk9SQ0VfQ0hBTExFTkdFUy5sZW5ndGh9IGZ1bmRhbWVudGFsIGZvcmNlczwvc3Ryb25nPiBhY3Jvc3MgNjEgb3JkZXJzIG9mIG1hZ25pdHVkZSB3aXRoIGEgc2NvcmUgb2YgPHN0cm9uZz4ke3RoaXMuc2NvcmV9PC9zdHJvbmc+IGFuZCB1bmxvY2tlZCBhbGwgPHN0cm9uZz4ke3RoaXMudW5sb2NrZWRUb29sSWRzLnNpemV9IHJlYWwtd29ybGQgc2NpZW50aWZpYyB0b29sczwvc3Ryb25nPiFgO1xuICAgIHRoaXMuZWxWaWN0b3J5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdChcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAga2luZDogJ2luZm8nIHwgJ3N1Y2Nlc3MnIHwgJ2FtYmVyJyxcbiAgICBkdXJhdGlvblNlYzogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmVsRmVlZGJhY2tUb2FzdC50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy5lbEZlZWRiYWNrVG9hc3QuY2xhc3NOYW1lID0ga2luZCA9PT0gJ2luZm8nID8gJycgOiBraW5kO1xuICAgIHRoaXMuZWxGZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IGR1cmF0aW9uU2VjO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1JlZ2ltZURpc2NvdmVyeSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnR1dG9yaWFsU3RlcCA+PSAwKSByZXR1cm47XG4gICAgY29uc3QgcmVnaW1lID0gZ2V0UmVnaW1lRm9yRXhwKHRoaXMuY3VycmVudEV4cCk7XG4gICAgaWYgKHJlZ2ltZS5pZCA9PT0gdGhpcy5sYXN0UmVnaW1lSWQpIHJldHVybjtcbiAgICB0aGlzLmxhc3RSZWdpbWVJZCA9IHJlZ2ltZS5pZDtcblxuICAgIGlmICghdGhpcy5zZWVuR3VpZGVJZHMuaGFzKHJlZ2ltZS5pZCkpIHtcbiAgICAgIHRoaXMuc2Vlbkd1aWRlSWRzLmFkZChyZWdpbWUuaWQpO1xuICAgICAgdGhpcy5lbEd1aWRlVGl0bGUudGV4dENvbnRlbnQgPSByZWdpbWUudGl0bGU7XG4gICAgICB0aGlzLmVsR3VpZGVUaXRsZS5zdHlsZS5jb2xvciA9IHJlZ2ltZS5hY2NlbnRDb2xvcjtcbiAgICAgIHRoaXMuZWxHdWlkZVBvcHVwLnN0eWxlLmJvcmRlckNvbG9yID0gcmVnaW1lLmFjY2VudENvbG9yO1xuICAgICAgdGhpcy5lbEd1aWRlQm9keS50ZXh0Q29udGVudCA9IHJlZ2ltZS5zdW1tYXJ5O1xuICAgICAgdGhpcy5lbEd1aWRlVm9jYWIuaW5uZXJIVE1MID0gYDxzdHJvbmc+JHtyZWdpbWUudm9jYWJUZXJtfTo8L3N0cm9uZz4gJHtyZWdpbWUudm9jYWJEZWZ9YDtcbiAgICAgIHRoaXMuZWxHdWlkZVBvcHVwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5ndWlkZVRpbWVyID0gOC41O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGV4cFN0ciA9IGZvcm1hdFNjaUV4cG9uZW50KHRoaXMuY3VycmVudEV4cCk7XG4gICAgdGhpcy5lbFNjaVZhbHVlLmlubmVySFRNTCA9IGAxMDxzdXA+JHtleHBTdHJ9PC9zdXA+IG1gO1xuXG4gICAgY29uc3QgcmVnaW1lID0gZ2V0UmVnaW1lRm9yRXhwKHRoaXMuY3VycmVudEV4cCk7XG4gICAgdGhpcy5lbFJlZ2ltZUJhZGdlLnRleHRDb250ZW50ID0gcmVnaW1lLnRpdGxlLnNwbGl0KCcoJylbMF0udHJpbSgpO1xuICAgIHRoaXMuZWxSZWdpbWVCYWRnZS5zdHlsZS5jb2xvciA9IHJlZ2ltZS5hY2NlbnRDb2xvcjtcblxuICAgIGNvbnN0IG5lYXJlc3QgPSBnZXROZWFyZXN0TWlsZXN0b25lKHRoaXMuY3VycmVudEV4cCk7XG4gICAgdGhpcy5lbE5lYXJlc3RMYWJlbC50ZXh0Q29udGVudCA9IGBOZWFyOiAke25lYXJlc3QubmFtZX0gKCR7bmVhcmVzdC5kaXNwbGF5U2l6ZX0pYDtcblxuICAgIHRoaXMuZWxGb3JjZXNQcm9ncmVzcy50ZXh0Q29udGVudCA9IGAke3RoaXMubG9ja2VkRm9yY2VJZHMuc2l6ZX0vJHtGT1JDRV9DSEFMTEVOR0VTLmxlbmd0aH1gO1xuICAgIHRoaXMuZWxTY29yZVZhbHVlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuXG4gICAgY29uc3QgcGN0ID0gdGhpcy5leHBUb1BlcmNlbnQodGhpcy5jdXJyZW50RXhwKTtcbiAgICB0aGlzLmVsUnVsZXJUaHVtYi5zdHlsZS5sZWZ0ID0gYCR7cGN0fSVgO1xuICAgIHRoaXMuZWxSdWxlckZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG4gICAgdGhpcy5lbFJ1bGVyV3JhcC5zZXRBdHRyaWJ1dGUoJ2FyaWEtdmFsdWVub3cnLCBTdHJpbmcoTWF0aC5yb3VuZCh0aGlzLmN1cnJlbnRFeHAgKiAxMCkgLyAxMCkpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5lbEJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgdGhpcy5lbEJ0bk11dGUudGl0bGUgPSBtdXRlZCA/ICdVbm11dGUgQXVkaW8nIDogJ011dGUgQXVkaW8nO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIGR0KSk7XG5cbiAgICAvLyBHZW50bGUgYXV0b25vbW91cyBjb3NtaWMgZHJpZnQgb24gdGl0bGUgc2NyZWVuIHNvIGxpdmUgd29ybGQgZmVlbHMgYWxpdmVcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGNvbnN0IHQgPSBwZXJmb3JtYW5jZS5ub3coKSAqIDAuMDAwMjI7XG4gICAgICB0aGlzLnRhcmdldEV4cCA9IE1hdGguc2luKHQpICogMTggKyAyO1xuICAgICAgdGhpcy5jdXJyZW50RXhwICs9ICh0aGlzLnRhcmdldEV4cCAtIHRoaXMuY3VycmVudEV4cCkgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiAyLjUpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBkaWZmID0gdGhpcy50YXJnZXRFeHAgLSB0aGlzLmN1cnJlbnRFeHA7XG4gICAgICBpZiAoTWF0aC5hYnMoZGlmZikgPiAwLjAwMikge1xuICAgICAgICB0aGlzLmN1cnJlbnRFeHAgKz0gZGlmZiAqIE1hdGgubWluKDEsIGNsYW1wZWREdCAqIDExLjUpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKHRoaXMuY3VycmVudEV4cCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmN1cnJlbnRFeHAgPSB0aGlzLnRhcmdldEV4cDtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2hlY2tSZWdpbWVEaXNjb3ZlcnkoKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50b2FzdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy50b2FzdFRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLnRvYXN0VGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmVsRmVlZGJhY2tUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5ndWlkZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5ndWlkZVRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmd1aWRlVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmVsR3VpZGVQb3B1cC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlcmVyLnVwZGF0ZShjbGFtcGVkRHQpO1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZyYW1lKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHtcbiAgICAgIGN1cnJlbnRFeHA6IHRoaXMuY3VycmVudEV4cCxcbiAgICAgIGFjdGl2ZVRvb2w6IHRoaXMuYWN0aXZlVG9vbCxcbiAgICAgIGlzRHJhZ2dpbmdDYXJkOiB0aGlzLmRyYWdnaW5nRm9yY2UgIT09IG51bGwsXG4gICAgICBoYXNTZWxlY3RlZEZvcmNlOiB0aGlzLnNlbGVjdGVkRm9yY2VJZCAhPT0gbnVsbCxcbiAgICAgIGxvY2tlZEZvcmNlSWRzOiBBcnJheS5mcm9tKHRoaXMubG9ja2VkRm9yY2VJZHMpLFxuICAgICAgaGlkZU1pbGVzdG9uZUxhYmVsOiB0aGlzLnRvYXN0VGltZXIgPiAwLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSAobm93IC0gdGhpcy5sYXN0RnJhbWVUaW1lKSAvIDEwMDA7XG4gICAgdGhpcy5sYXN0RnJhbWVUaW1lID0gbm93O1xuXG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyRnJhbWUoKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgcmVnaW1lID0gZ2V0UmVnaW1lRm9yRXhwKHRoaXMuY3VycmVudEV4cCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGN1cnJlbnRFeHA6IE1hdGgucm91bmQodGhpcy5jdXJyZW50RXhwICogMTAwKSAvIDEwMCxcbiAgICAgIHRhcmdldEV4cDogTWF0aC5yb3VuZCh0aGlzLnRhcmdldEV4cCAqIDEwMCkgLyAxMDAsXG4gICAgICBsb2NrZWRDb3VudDogdGhpcy5sb2NrZWRGb3JjZUlkcy5zaXplLFxuICAgICAgdG90YWxGb3JjZXM6IEZPUkNFX0NIQUxMRU5HRVMubGVuZ3RoLFxuICAgICAgbG9ja2VkRm9yY2VJZHM6IEFycmF5LmZyb20odGhpcy5sb2NrZWRGb3JjZUlkcyksXG4gICAgICB1bmxvY2tlZFRvb2xJZHM6IEFycmF5LmZyb20odGhpcy51bmxvY2tlZFRvb2xJZHMpLFxuICAgICAgYWN0aXZlVG9vbDogdGhpcy5hY3RpdmVUb29sLFxuICAgICAgc2VsZWN0ZWRGb3JjZUlkOiB0aGlzLnNlbGVjdGVkRm9yY2VJZCxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgZXhwOiBNYXRoLnJvdW5kKHRoaXMuY3VycmVudEV4cCAqIDEwMCkgLyAxMDAsXG4gICAgICAgIHJlZ2ltZTogcmVnaW1lLmlkLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3Qgc3RlcER0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXBTaW11bGF0aW9uKHN0ZXBEdCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5yZW5kZXJGcmFtZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICBzZWxmLmxhc3RGcmFtZVRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIH0sXG4gICAgICBzZXRTY2FsZShleHA6IG51bWJlcikge1xuICAgICAgICBjb25zdCBjbGFtcGVkID0gc2VsZi5jbGFtcEV4cChleHApO1xuICAgICAgICBzZWxmLnRhcmdldEV4cCA9IGNsYW1wZWQ7XG4gICAgICAgIHNlbGYuY3VycmVudEV4cCA9IGNsYW1wZWQ7XG4gICAgICAgIHNlbGYudXBkYXRlSHVkKCk7XG4gICAgICAgIHNlbGYucmVuZGVyRnJhbWUoKTtcbiAgICAgIH0sXG4gICAgICB0cnlNYXRjaEZvcmNlKGZvcmNlSWQ6IHN0cmluZykge1xuICAgICAgICByZXR1cm4gc2VsZi50cnlNYXRjaEZvcmNlKGZvcmNlSWQpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TWlzc2lvbigpIHtcbiAgICAgICAgc2VsZi5zdGFydE1pc3Npb24odHJ1ZSk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxuY29uc3QgZ2FtZSA9IG5ldyBDb3NtaWNTY2FsZUdhbWUoKTtcbnZvaWQgZ2FtZS5pbml0KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FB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
