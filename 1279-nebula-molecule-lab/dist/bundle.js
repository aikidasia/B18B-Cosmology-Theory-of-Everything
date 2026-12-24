(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-1shkny/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-1shkny/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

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

  // src/data/molecules.ts
  function makeHexRing(cx, cy, r) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i - Math.PI / 6;
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return pts;
  }
  var benzRing = makeHexRing(0, 0, 0.54);
  var naphLeft = makeHexRing(-0.36, 0, 0.42);
  var naphRight = makeHexRing(0.36, 0, 0.42);
  var MOLECULES = [
    // =========================================================================
    // TIER 1: COLD CLOUD ICE & GAS (8 molecules)
    // =========================================================================
    {
      id: "h2",
      name: "Molecular Hydrogen",
      formula: "H\u2082",
      tier: 1,
      tierLabel: "Tier 1 \u2022 Cold Cloud Ice & Gas",
      category: "Primordial Gas",
      diskColor: "#7dd3fc",
      diskColorHex: 8246268,
      peaks: [
        { freq: 112, intensity: 0.95, label: "HD proxy" },
        { freq: 224, intensity: 0.58, label: "Harmonic" },
        { freq: 318.5, intensity: 0.42, label: "Rotational" }
      ],
      atoms: [
        { x: -0.42, y: 0, el: "H" },
        { x: 0.42, y: 0, el: "H" }
      ],
      bonds: [{ a: 0, b: 1, order: 1 }],
      plainSummary: "The most abundant molecule in the entire universe! Two hydrogen atoms meet on cold interstellar dust grains to pair up into H\u2082.",
      realWorldLink: "Molecular clouds are mostly H\u2082 gas; astronomers trace it alongside deuterium (HD) and CO to weigh entire star nurseries.",
      hintClue: "Look for a tall primary spike near 112 GHz paired with a secondary peak at 224 GHz.",
      terms: ["molecular-cloud", "dust-grain", "catalysis"]
    },
    {
      id: "h2o",
      name: "Water Ice",
      formula: "H\u2082O",
      tier: 1,
      tierLabel: "Tier 1 \u2022 Cold Cloud Ice & Gas",
      category: "Icy Mantle",
      diskColor: "#38bdf8",
      diskColorHex: 3718648,
      peaks: [
        { freq: 183.3, intensity: 1, label: "3\u2081\u2083\u21922\u2082\u2080" },
        { freq: 325.1, intensity: 0.78, label: "5\u2081\u2085\u21924\u2082\u2082" },
        { freq: 138.6, intensity: 0.35, label: "H\u2082\xB9\u2078O" }
      ],
      atoms: [
        { x: 0, y: -0.22, el: "O" },
        { x: -0.52, y: 0.32, el: "H" },
        { x: 0.52, y: 0.32, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 0, b: 2, order: 1 }
      ],
      plainSummary: "Space is full of frozen water! Hydrogen and oxygen atoms freeze onto cosmic dust grains, forming glistening water-ice coats long before Earth ever existed.",
      realWorldLink: "Radio telescopes detect the bright 183.3 GHz water line in star-forming clouds\u2014proving Earth\u2019s oceans began as interstellar ice.",
      hintClue: "Water has a famous towering emission peak right at 183.3 GHz and another strong line at 325.1 GHz.",
      terms: ["dust-grain", "radio-spectrum", "protoplanetary-disk"]
    },
    {
      id: "co",
      name: "Carbon Monoxide",
      formula: "CO",
      tier: 1,
      tierLabel: "Tier 1 \u2022 Cold Cloud Ice & Gas",
      category: "Cloud Tracer",
      diskColor: "#a78bfa",
      diskColorHex: 10980346,
      peaks: [
        { freq: 115.3, intensity: 1, label: "J=1\u21920" },
        { freq: 230.5, intensity: 0.92, label: "J=2\u21921" },
        { freq: 345.8, intensity: 0.84, label: "J=3\u21922" }
      ],
      atoms: [
        { x: -0.44, y: 0, el: "C" },
        { x: 0.44, y: 0, el: "O" }
      ],
      bonds: [{ a: 0, b: 1, order: 3 }],
      plainSummary: "A super-sturdy carbon-oxygen pair that glows brightly in millimeter radio waves, acting like a cosmic lighthouse that maps dark nebulae.",
      realWorldLink: "CO\u2019s evenly spaced ladder of peaks (115.3, 230.5, 345.8 GHz) is the #1 tool astrochemists use to map galaxies.",
      hintClue: 'Notice the perfectly even "ladder" of three tall peaks at 115.3, 230.5, and 345.8 GHz!',
      terms: ["millimeter-wave", "rotation-fingerprint", "radio-telescope"]
    },
    {
      id: "nh3",
      name: "Ammonia",
      formula: "NH\u2083",
      tier: 1,
      tierLabel: "Tier 1 \u2022 Cold Cloud Ice & Gas",
      category: "Nitrogen Ice",
      diskColor: "#818cf8",
      diskColorHex: 8490232,
      peaks: [
        { freq: 94.8, intensity: 0.62, label: "NH\u2082D" },
        { freq: 162.4, intensity: 0.94, label: "Inversion" },
        { freq: 268.1, intensity: 0.72, label: "Rotational" }
      ],
      atoms: [
        { x: 0, y: -0.25, el: "N" },
        { x: -0.56, y: 0.3, el: "H" },
        { x: 0, y: 0.45, el: "H" },
        { x: 0.56, y: 0.3, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 0, b: 2, order: 1 },
        { a: 0, b: 3, order: 1 }
      ],
      plainSummary: "A pyramid-shaped nitrogen molecule that acts like a cosmic thermometer\u2014helping astronomers measure how freezing cold a dark cloud core is.",
      realWorldLink: "Ammonia supplies the nitrogen atoms needed to build amino acids and DNA bases later in cosmic chemistry.",
      hintClue: "Look for a strong central peak near 162.4 GHz flanked by lines at 94.8 and 268.1 GHz.",
      terms: ["astrochemist", "molecular-cloud", "amino-acid"]
    },
    {
      id: "ch4",
      name: "Methane",
      formula: "CH\u2084",
      tier: 1,
      tierLabel: "Tier 1 \u2022 Cold Cloud Ice & Gas",
      category: "Simple Hydrocarbon",
      diskColor: "#5eead4",
      diskColorHex: 6220500,
      peaks: [
        { freq: 128.4, intensity: 0.56, label: "CH\u2083D" },
        { freq: 232.6, intensity: 0.96, label: "J=1\u21920" },
        { freq: 304.2, intensity: 0.64, label: "Overtones" }
      ],
      atoms: [
        { x: 0, y: 0, el: "C" },
        { x: 0, y: -0.62, el: "H" },
        { x: 0, y: 0.62, el: "H" },
        { x: -0.62, y: 0, el: "H" },
        { x: 0.62, y: 0, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 0, b: 2, order: 1 },
        { a: 0, b: 3, order: 1 },
        { a: 0, b: 4, order: 1 }
      ],
      plainSummary: "The simplest hydrocarbon\u2014one carbon atom holding hands with four hydrogens. It freezes into icy crusts on dust grains and distant moons like Titan.",
      realWorldLink: "Because symmetric CH\u2084 is radio-quiet, astrochemists detect its slightly heavier twin CH\u2083D at 232.6 GHz!",
      hintClue: "Watch for the tallest peak right at 232.6 GHz with a smaller line near 128.4 GHz.",
      terms: ["organic-molecule", "dust-grain", "radio-spectrum"]
    },
    {
      id: "h2co",
      name: "Formaldehyde",
      formula: "H\u2082CO",
      tier: 1,
      tierLabel: "Tier 1 \u2022 Cold Cloud Ice & Gas",
      category: "Catalyzed Organic",
      diskColor: "#c084fc",
      diskColorHex: 12616956,
      peaks: [
        { freq: 140.8, intensity: 0.92, label: "2\u2081\u2082\u21921\u2081\u2081" },
        { freq: 218.2, intensity: 1, label: "3\u2080\u2083\u21922\u2080\u2082" },
        { freq: 290.6, intensity: 0.76, label: "4\u2080\u2084\u21923\u2080\u2083" }
      ],
      atoms: [
        { x: -0.1, y: 0, el: "C" },
        { x: 0.56, y: 0, el: "O" },
        { x: -0.58, y: -0.45, el: "H" },
        { x: -0.58, y: 0.45, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 2 },
        { a: 0, b: 2, order: 1 },
        { a: 0, b: 3, order: 1 }
      ],
      plainSummary: "Built right on icy dust grains when two hydrogen atoms attach to carbon monoxide! Formaldehyde is a crucial stepping stone toward space sugars.",
      realWorldLink: "Formaldehyde was the very first multi-atom organic molecule ever discovered in interstellar space (1969).",
      hintClue: "Look for three stepped peaks at 140.8, 218.2 (tallest), and 290.6 GHz.",
      terms: ["catalysis", "dust-grain", "organic-molecule"]
    },
    {
      id: "ch3oh",
      name: "Methanol",
      formula: "CH\u2083OH",
      tier: 1,
      tierLabel: "Tier 1 \u2022 Cold Cloud Ice & Gas",
      category: "Interstellar Alcohol",
      diskColor: "#f472b6",
      diskColorHex: 16020150,
      peaks: [
        { freq: 96.7, intensity: 0.88, label: "2\u2096\u21921\u2096" },
        { freq: 157.2, intensity: 0.72, label: "J\u2080\u2192J\u208B\u2081" },
        { freq: 241.8, intensity: 1, label: "5\u2096\u21924\u2096" },
        { freq: 338.4, intensity: 0.82, label: "7\u2096\u21926\u2096" }
      ],
      atoms: [
        { x: -0.32, y: 0, el: "C" },
        { x: 0.34, y: 0, el: "O" },
        { x: 0.72, y: -0.36, el: "H" },
        { x: -0.68, y: -0.44, el: "H" },
        { x: -0.68, y: 0.44, el: "H" },
        { x: -0.32, y: 0.56, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 1, b: 2, order: 1 },
        { a: 0, b: 3, order: 1 },
        { a: 0, b: 4, order: 1 },
        { a: 0, b: 5, order: 1 }
      ],
      plainSummary: "Adding two more hydrogens to formaldehyde on a cold dust grain creates methanol\u2014a cosmic alcohol that fuels complex organic chemistry.",
      realWorldLink: 'Methanol produces rich "forests" of radio lines around 96.7 and 241.8 GHz inside baby star nurseries.',
      hintClue: "Methanol has four distinct peaks, starting at 96.7 GHz and peaking strongest at 241.8 GHz.",
      terms: ["catalysis", "organic-molecule", "radio-spectrum"]
    },
    {
      id: "hcn",
      name: "Hydrogen Cyanide",
      formula: "HCN",
      tier: 1,
      tierLabel: "Tier 1 \u2022 Cold Cloud Ice & Gas",
      category: "Prebiotic Linker",
      diskColor: "#fbbf24",
      diskColorHex: 16498468,
      peaks: [
        { freq: 88.6, intensity: 1, label: "J=1\u21920" },
        { freq: 177.3, intensity: 0.9, label: "J=2\u21921" },
        { freq: 265.9, intensity: 0.85, label: "J=3\u21922" }
      ],
      atoms: [
        { x: -0.66, y: 0, el: "H" },
        { x: -0.05, y: 0, el: "C" },
        { x: 0.62, y: 0, el: "N" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 1, b: 2, order: 3 }
      ],
      plainSummary: "Though toxic to breathe on Earth, in freezing space HCN is a VIP! Its carbon-nitrogen triple bond helps assemble amino acids and DNA letters.",
      realWorldLink: "ALMA mapped huge rings of HCN at 88.6 and 265.9 GHz inside young planet-forming disks.",
      hintClue: "Look for a bright low-frequency peak at 88.6 GHz that doubles to 177.3 and triples to 265.9 GHz.",
      terms: ["prebiotic", "protoplanetary-disk", "radio-telescope"]
    },
    // =========================================================================
    // TIER 2: COMPLEX ORGANICS & POLYCYCLIC AROMATICS (7 molecules)
    // =========================================================================
    {
      id: "ethanol",
      name: "Ethanol",
      formula: "C\u2082H\u2085OH",
      tier: 2,
      tierLabel: "Tier 2 \u2022 Complex Organics & PAHs",
      category: "Complex Alcohol",
      diskColor: "#34d399",
      diskColorHex: 3462041,
      peaks: [
        { freq: 104.8, intensity: 0.72, label: "5\u2081\u2085\u21924\u2080\u2084" },
        { freq: 195.4, intensity: 0.96, label: "11\u2082\u2089\u219210\u2081\u2089" },
        { freq: 274.6, intensity: 0.84, label: "15\u2083\u2081\u2082\u219214\u2082\u2081\u2082" },
        { freq: 331.2, intensity: 0.62, label: "19\u2081\u2081\u2088\u219218\u2080\u2081\u2088" }
      ],
      atoms: [
        { x: -0.58, y: 0.12, el: "C" },
        { x: 0.04, y: -0.14, el: "C" },
        { x: 0.6, y: 0.14, el: "O" },
        { x: 0.84, y: -0.22, el: "H" },
        { x: -0.84, y: -0.24, el: "H" },
        { x: -0.62, y: 0.56, el: "H" },
        { x: 0.04, y: -0.58, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 1, b: 2, order: 1 },
        { a: 2, b: 3, order: 1 },
        { a: 0, b: 4, order: 1 },
        { a: 0, b: 5, order: 1 },
        { a: 1, b: 6, order: 1 }
      ],
      plainSummary: "Giant clouds near the center of our Milky Way hold enough ethanol to fill trillions of oceans\u2014all brewed naturally by cosmic chemistry!",
      realWorldLink: "Astronomers spotted huge clouds of ethanol in Sagittarius B2, a massive star-forming nebula near the galactic core.",
      hintClue: "Check for a tall spike near 195.4 GHz paired with peaks at 104.8 and 274.6 GHz.",
      terms: ["organic-molecule", "molecular-cloud", "astrochemist"]
    },
    {
      id: "acetic-acid",
      name: "Acetic Acid",
      formula: "CH\u2083COOH",
      tier: 2,
      tierLabel: "Tier 2 \u2022 Complex Organics & PAHs",
      category: "Carboxylic Acid",
      diskColor: "#fb7185",
      diskColorHex: 16478597,
      peaks: [
        { freq: 90.2, intensity: 0.68, label: "8\u2080\u2088\u21927\u2080\u2087" },
        { freq: 148.9, intensity: 0.9, label: "13\u2081\u2081\u2082\u219212\u2081\u2081\u2081" },
        { freq: 226.4, intensity: 1, label: "20\u2080\u2082\u2080\u219219\u2080\u2081\u2089" },
        { freq: 312, intensity: 0.58, label: "27\u2082\u2082\u2085\u219226\u2082\u2082\u2084" }
      ],
      atoms: [
        { x: -0.58, y: 0.08, el: "C" },
        { x: 0.08, y: 0.08, el: "C" },
        { x: 0.42, y: -0.46, el: "O" },
        { x: 0.58, y: 0.42, el: "O" },
        { x: 0.88, y: 0.22, el: "H" },
        { x: -0.84, y: -0.32, el: "H" },
        { x: -0.68, y: 0.52, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 1, b: 2, order: 2 },
        { a: 1, b: 3, order: 1 },
        { a: 3, b: 4, order: 1 },
        { a: 0, b: 5, order: 1 },
        { a: 0, b: 6, order: 1 }
      ],
      plainSummary: "The same tangy molecule that gives vinegar its zing on Earth! In space, it shares the exact carboxyl tail found in every amino acid.",
      realWorldLink: "Acetic acid is only one nitrogen-group away from glycine, making it a prized target for astrochemists.",
      hintClue: "Look for a sharp main peak at 226.4 GHz with a strong partner at 148.9 GHz.",
      terms: ["organic-molecule", "amino-acid", "prebiotic"]
    },
    {
      id: "glycolaldehyde",
      name: "Glycolaldehyde",
      formula: "CH\u2082OHCHO",
      tier: 2,
      tierLabel: "Tier 2 \u2022 Complex Organics & PAHs",
      category: "Space Sugar",
      diskColor: "#f9a8d4",
      diskColorHex: 16361684,
      peaks: [
        { freq: 118.4, intensity: 0.74, label: "11\u2082\u2089\u219210\u2081\u2081\u2080" },
        { freq: 207.8, intensity: 0.86, label: "19\u2083\u2081\u2086\u219218\u2082\u2081\u2087" },
        { freq: 256.3, intensity: 1, label: "24\u2081\u2082\u2083\u219223\u2082\u2082\u2082" },
        { freq: 341.9, intensity: 0.78, label: "31\u2082\u2082\u2089\u219230\u2081\u2083\u2080" }
      ],
      atoms: [
        { x: -0.62, y: 0.22, el: "O" },
        { x: -0.18, y: -0.16, el: "C" },
        { x: 0.34, y: 0.16, el: "C" },
        { x: 0.76, y: -0.22, el: "O" },
        { x: -0.84, y: -0.14, el: "H" },
        { x: -0.18, y: -0.6, el: "H" },
        { x: 0.36, y: 0.6, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 1, b: 2, order: 1 },
        { a: 2, b: 3, order: 2 },
        { a: 0, b: 4, order: 1 },
        { a: 1, b: 5, order: 1 },
        { a: 2, b: 6, order: 1 }
      ],
      plainSummary: "A genuine space sugar! Glycolaldehyde is the simplest sugar-related molecule and can react with other sugars to help build ribose\u2014the backbone of RNA.",
      realWorldLink: "ALMA discovered glycolaldehyde falling inward toward a Sun-like baby star (IRAS 16293-2422) right where planets form.",
      hintClue: "Spot the towering sugar peak at 256.3 GHz with companion peaks at 207.8 and 341.9 GHz.",
      terms: ["organic-molecule", "prebiotic", "protoplanetary-disk"]
    },
    {
      id: "benzene",
      name: "Benzene",
      formula: "C\u2086H\u2086",
      tier: 2,
      tierLabel: "Tier 2 \u2022 Complex Organics & PAHs",
      category: "Aromatic Ring",
      diskColor: "#22d3ee",
      diskColorHex: 2282478,
      peaks: [
        { freq: 132.7, intensity: 0.85, label: "C\u2086H\u2085CN" },
        { freq: 211.5, intensity: 0.98, label: "Ring Mode" },
        { freq: 298.4, intensity: 0.66, label: "Harmonic" }
      ],
      atoms: benzRing.map((p) => ({ x: p.x, y: p.y, el: "C" })),
      bonds: [
        { a: 0, b: 1, aromatic: true },
        { a: 1, b: 2, aromatic: true },
        { a: 2, b: 3, aromatic: true },
        { a: 3, b: 4, aromatic: true },
        { a: 4, b: 5, aromatic: true },
        { a: 5, b: 0, aromatic: true }
      ],
      plainSummary: "A sleek hexagonal ring of six carbon atoms! Benzene is the foundational brick that snaps together to build giant honeycomb PAHs across the cosmos.",
      realWorldLink: "Astrochemists trace benzene in cold clouds via its radio-bright cousin benzonitrile (C\u2086H\u2085CN).",
      hintClue: "Look for a clean three-peak aromatic pattern centered on 211.5 GHz (with 132.7 and 298.4 GHz).",
      terms: ["pah", "organic-molecule", "rotation-fingerprint"]
    },
    {
      id: "naphthalene",
      name: "Naphthalene",
      formula: "C\u2081\u2080H\u2088",
      tier: 2,
      tierLabel: "Tier 2 \u2022 Complex Organics & PAHs",
      category: "Double-Ring PAH",
      diskColor: "#38bdf8",
      diskColorHex: 3718648,
      peaks: [
        { freq: 98.4, intensity: 0.82, label: "1-CNN" },
        { freq: 168.9, intensity: 0.96, label: "Ring J-band" },
        { freq: 249.2, intensity: 0.74, label: "2-CNN" },
        { freq: 318, intensity: 0.52, label: "Upper" }
      ],
      atoms: [
        ...naphLeft.map((p) => ({ x: p.x, y: p.y, el: "C" })),
        { x: naphRight[0].x, y: naphRight[0].y, el: "C" },
        { x: naphRight[1].x, y: naphRight[1].y, el: "C" },
        { x: naphRight[4].x, y: naphRight[4].y, el: "C" },
        { x: naphRight[5].x, y: naphRight[5].y, el: "C" }
      ],
      bonds: [
        { a: 0, b: 1, aromatic: true },
        { a: 1, b: 2, aromatic: true },
        { a: 2, b: 3, aromatic: true },
        { a: 3, b: 4, aromatic: true },
        { a: 4, b: 5, aromatic: true },
        { a: 5, b: 0, aromatic: true },
        { a: 0, b: 9, aromatic: true },
        { a: 9, b: 6, aromatic: true },
        { a: 6, b: 7, aromatic: true },
        { a: 7, b: 8, aromatic: true },
        { a: 8, b: 1, aromatic: true }
      ],
      plainSummary: "Two benzene rings fused side by side! Naphthalene is the smallest Polycyclic Aromatic Hydrocarbon (PAH) ever confirmed in a cold molecular cloud.",
      realWorldLink: "Detected in the Taurus Molecular Cloud (TMC-1) by the Green Bank Telescope\u2014proving complex carbon rings grow even in freezing darkness.",
      hintClue: "Look for a dominant peak at 168.9 GHz with companion lines at 98.4 and 249.2 GHz.",
      terms: ["pah", "molecular-cloud", "radio-telescope"]
    },
    {
      id: "pyrene",
      name: "Pyrene (PAH)",
      formula: "C\u2081\u2086H\u2081\u2080",
      tier: 2,
      tierLabel: "Tier 2 \u2022 Complex Organics & PAHs",
      category: "4-Ring PAH Sheet",
      diskColor: "#a855f7",
      diskColorHex: 11032055,
      peaks: [
        { freq: 86.2, intensity: 0.78, label: "Cyanopyrene" },
        { freq: 144.6, intensity: 0.94, label: "PAH Band A" },
        { freq: 202.1, intensity: 0.88, label: "PAH Band B" },
        { freq: 282.5, intensity: 0.68, label: "PAH Band C" }
      ],
      atoms: [
        // Compact 4-ring PAH honeycomb cluster
        { x: -0.34, y: -0.62, el: "C" },
        { x: 0.34, y: -0.62, el: "C" },
        { x: -0.68, y: -0.22, el: "C" },
        { x: 0, y: -0.22, el: "C" },
        { x: 0.68, y: -0.22, el: "C" },
        { x: -0.68, y: 0.22, el: "C" },
        { x: 0, y: 0.22, el: "C" },
        { x: 0.68, y: 0.22, el: "C" },
        { x: -0.34, y: 0.62, el: "C" },
        { x: 0.34, y: 0.62, el: "C" }
      ],
      bonds: [
        { a: 0, b: 1, aromatic: true },
        { a: 0, b: 2, aromatic: true },
        { a: 0, b: 3, aromatic: true },
        { a: 1, b: 3, aromatic: true },
        { a: 1, b: 4, aromatic: true },
        { a: 2, b: 5, aromatic: true },
        { a: 3, b: 6, aromatic: true },
        { a: 4, b: 7, aromatic: true },
        { a: 5, b: 6, aromatic: true },
        { a: 6, b: 7, aromatic: true },
        { a: 5, b: 8, aromatic: true },
        { a: 6, b: 8, aromatic: true },
        { a: 6, b: 9, aromatic: true },
        { a: 7, b: 9, aromatic: true },
        { a: 8, b: 9, aromatic: true }
      ],
      plainSummary: "Four fused carbon honeycombs forming a miniature sheet of cosmic graphene! Pyrene is a super-resilient PAH found in both star nurseries and asteroid samples.",
      realWorldLink: "Scientists found abundant pyrene inside samples brought back from asteroid Ryugu\u2014matching radio detections in TMC-1!",
      hintClue: "Pyrene shows a steady four-peak PAH comb peaking highest at 144.6 and 202.1 GHz.",
      terms: ["pah", "dust-grain", "astrochemist"]
    },
    {
      id: "buckyball",
      name: "Buckyball",
      formula: "C\u2086\u2080",
      tier: 2,
      tierLabel: "Tier 2 \u2022 Complex Organics & PAHs",
      category: "Carbon Fullerene",
      diskColor: "#f59e0b",
      diskColorHex: 16096779,
      isBuckyball: true,
      peaks: [
        { freq: 121.5, intensity: 0.72, label: "Cage Mode 1" },
        { freq: 189, intensity: 0.92, label: "Cage Mode 2" },
        { freq: 261.4, intensity: 1, label: "Icosahedral" },
        { freq: 334.8, intensity: 0.88, label: "Shell Harm." }
      ],
      atoms: [
        // Stylized geodesic outer ring + inner pentagon
        ...Array.from({ length: 10 }, (_, i) => {
          const a = Math.PI * 2 * i / 10 - Math.PI / 2;
          return { x: Math.cos(a) * 0.74, y: Math.sin(a) * 0.74, el: "C" };
        }),
        ...Array.from({ length: 5 }, (_, i) => {
          const a = Math.PI * 2 * i / 5 - Math.PI / 2;
          return { x: Math.cos(a) * 0.34, y: Math.sin(a) * 0.34, el: "C" };
        })
      ],
      bonds: [
        // outer decagon
        ...Array.from({ length: 10 }, (_, i) => ({ a: i, b: (i + 1) % 10, aromatic: true })),
        // inner pentagon
        ...Array.from({ length: 5 }, (_, i) => ({ a: 10 + i, b: 10 + (i + 1) % 5, aromatic: true })),
        // spokes connecting inner pentagon to outer shell
        ...Array.from({ length: 5 }, (_, i) => ({ a: 10 + i, b: i * 2, aromatic: true }))
      ],
      plainSummary: "Buckminsterfullerene\u2014a hollow geodesic soccer ball woven from 60 carbon atoms! It can trap smaller atoms inside its cage like a microscopic treasure chest.",
      realWorldLink: "Detected in planetary nebulae and diffuse clouds, C\u2086\u2080 is one of the largest molecules ever identified in space.",
      hintClue: "Look for four rising cage-resonance spikes peaking at 261.4 GHz and 334.8 GHz.",
      terms: ["buckyball", "pah", "molecular-cloud"]
    },
    // =========================================================================
    // TIER 3: PREBIOTIC & AMINO PRECURSORS (6 molecules)
    // =========================================================================
    {
      id: "formamide",
      name: "Formamide",
      formula: "NH\u2082CHO",
      tier: 3,
      tierLabel: "Tier 3 \u2022 Prebiotic Disk Seeding",
      category: "Prebiotic Hub",
      diskColor: "#e879f9",
      diskColorHex: 15235577,
      peaks: [
        { freq: 105.5, intensity: 0.86, label: "5\u2080\u2085\u21924\u2080\u2084" },
        { freq: 173.1, intensity: 0.74, label: "8\u2081\u2087\u21927\u2081\u2086" },
        { freq: 212, intensity: 1, label: "10\u2080\u2081\u2080\u21929\u2080\u2089" },
        { freq: 294.8, intensity: 0.82, label: "14\u2080\u2081\u2084\u219213\u2080\u2081\u2083" }
      ],
      atoms: [
        { x: -0.46, y: 0.14, el: "N" },
        { x: 0.14, y: -0.1, el: "C" },
        { x: 0.68, y: 0.18, el: "O" },
        { x: -0.82, y: -0.22, el: "H" },
        { x: -0.5, y: 0.58, el: "H" },
        { x: 0.16, y: -0.58, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 1, b: 2, order: 2 },
        { a: 0, b: 3, order: 1 },
        { a: 0, b: 4, order: 1 },
        { a: 1, b: 5, order: 1 }
      ],
      plainSummary: "A superstar prebiotic molecule containing all four key elements of life\u2014C, H, O, and N! Heating formamide with mineral dust can produce DNA bases and amino acids.",
      realWorldLink: "Detected in comets like Hale-Bopp and around sun-like baby stars, formamide is a prime seed for habitable planets.",
      hintClue: "Formamide shines brightest at 212.0 GHz, supported by peaks at 105.5 and 294.8 GHz.",
      terms: ["prebiotic", "amino-acid", "protoplanetary-disk"]
    },
    {
      id: "aminoacetonitrile",
      name: "Aminoacetonitrile",
      formula: "NH\u2082CH\u2082CN",
      tier: 3,
      tierLabel: "Tier 3 \u2022 Prebiotic Disk Seeding",
      category: "Glycine Precursor",
      diskColor: "#c084fc",
      diskColorHex: 12616956,
      peaks: [
        { freq: 92.4, intensity: 0.7, label: "10\u2081\u2089\u21929\u2081\u2088" },
        { freq: 154.7, intensity: 0.92, label: "17\u2080\u2081\u2087\u219216\u2080\u2081\u2086" },
        { freq: 236.2, intensity: 1, label: "26\u2081\u2082\u2085\u219225\u2081\u2082\u2084" },
        { freq: 316.5, intensity: 0.76, label: "35\u2080\u2083\u2085\u219234\u2080\u2083\u2084" }
      ],
      atoms: [
        { x: -0.72, y: 0.14, el: "N" },
        { x: -0.22, y: -0.14, el: "C" },
        { x: 0.32, y: 0.12, el: "C" },
        { x: 0.82, y: 0.12, el: "N" },
        { x: -0.88, y: -0.28, el: "H" },
        { x: -0.22, y: -0.58, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 1, b: 2, order: 1 },
        { a: 2, b: 3, order: 3 },
        { a: 0, b: 4, order: 1 },
        { a: 1, b: 5, order: 1 }
      ],
      plainSummary: "The direct chemical parent of glycine! Just add liquid water on a young wet planet, and aminoacetonitrile naturally transforms into an amino acid.",
      realWorldLink: 'Discovered in the giant "Large Molecule Heimat" cloud using the IRAM 30m millimeter radio telescope.',
      hintClue: "Look for its tallest peak at 236.2 GHz alongside a strong line at 154.7 GHz.",
      terms: ["prebiotic", "amino-acid", "radio-telescope"]
    },
    {
      id: "glycine",
      name: "Glycine",
      formula: "NH\u2082CH\u2082COOH",
      tier: 3,
      tierLabel: "Tier 3 \u2022 Prebiotic Disk Seeding",
      category: "Simplest Amino Acid",
      diskColor: "#fde047",
      diskColorHex: 16638023,
      peaks: [
        { freq: 110.6, intensity: 0.8, label: "Conf. I" },
        { freq: 186.4, intensity: 0.94, label: "Conf. II" },
        { freq: 247.9, intensity: 1, label: "Main Band" },
        { freq: 329, intensity: 0.86, label: "High-J" }
      ],
      atoms: [
        { x: -0.76, y: 0.16, el: "N" },
        { x: -0.26, y: -0.14, el: "C" },
        { x: 0.28, y: 0.12, el: "C" },
        { x: 0.56, y: -0.44, el: "O" },
        { x: 0.72, y: 0.44, el: "O" },
        { x: -0.84, y: -0.28, el: "H" },
        { x: -0.26, y: -0.58, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 1, b: 2, order: 1 },
        { a: 2, b: 3, order: 2 },
        { a: 2, b: 4, order: 1 },
        { a: 0, b: 5, order: 1 },
        { a: 1, b: 6, order: 1 }
      ],
      plainSummary: "The simplest amino acid used by all life on Earth to build proteins! Lab experiments prove glycine can form on freezing dark interstellar dust grains\u2014even without starlight.",
      realWorldLink: "NASA\u2019s Stardust mission and ESA\u2019s Rosetta spacecraft both detected real glycine inside comets!",
      hintClue: "Glycine\u2019s golden fingerprint climbs smoothly to a main peak at 247.9 GHz and stays strong at 329.0 GHz.",
      terms: ["amino-acid", "prebiotic", "dust-grain"]
    },
    {
      id: "urea",
      name: "Urea",
      formula: "CO(NH\u2082)\u2082",
      tier: 3,
      tierLabel: "Tier 3 \u2022 Prebiotic Disk Seeding",
      category: "Nitrogen Precursor",
      diskColor: "#67e8f9",
      diskColorHex: 6809849,
      peaks: [
        { freq: 101.2, intensity: 0.78, label: "9\u2081\u2089\u21928\u2080\u2088" },
        { freq: 166.5, intensity: 0.88, label: "15\u2080\u2081\u2085\u219214\u2081\u2081\u2084" },
        { freq: 221.8, intensity: 1, label: "20\u2081\u2082\u2080\u219219\u2080\u2081\u2089" },
        { freq: 307.4, intensity: 0.72, label: "28\u2080\u2082\u2088\u219227\u2081\u2082\u2087" }
      ],
      atoms: [
        { x: 0, y: 0.08, el: "C" },
        { x: 0, y: -0.52, el: "O" },
        { x: -0.56, y: 0.42, el: "N" },
        { x: 0.56, y: 0.42, el: "N" },
        { x: -0.84, y: 0.14, el: "H" },
        { x: 0.84, y: 0.14, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 2 },
        { a: 0, b: 2, order: 1 },
        { a: 0, b: 3, order: 1 },
        { a: 2, b: 4, order: 1 },
        { a: 3, b: 5, order: 1 }
      ],
      plainSummary: "A symmetric Y-shaped molecule packed with nitrogen! On early planets, warm pools containing urea can help assemble cytosine and uracil\u2014key letters of RNA.",
      realWorldLink: "Confirmed in space with ALMA by matching dozens of its millimeter-wave rotational lines around 221.8 GHz.",
      hintClue: "Look for a bright central spike at 221.8 GHz paired with 166.5 and 307.4 GHz.",
      terms: ["prebiotic", "radio-telescope", "protoplanetary-disk"]
    },
    {
      id: "cyanamide",
      name: "Cyanamide",
      formula: "NH\u2082CN",
      tier: 3,
      tierLabel: "Tier 3 \u2022 Prebiotic Disk Seeding",
      category: "Peptide Builder",
      diskColor: "#86efac",
      diskColorHex: 8843180,
      peaks: [
        { freq: 99.9, intensity: 0.94, label: "5\u2080\u2085\u21924\u2080\u2084" },
        { freq: 199.8, intensity: 1, label: "10\u2080\u2081\u2080\u21929\u2080\u2089" },
        { freq: 299.7, intensity: 0.88, label: "15\u2080\u2081\u2085\u219214\u2080\u2081\u2084" }
      ],
      atoms: [
        { x: -0.62, y: 0, el: "N" },
        { x: -0.02, y: 0, el: "C" },
        { x: 0.62, y: 0, el: "N" },
        { x: -0.86, y: -0.42, el: "H" },
        { x: -0.86, y: 0.42, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 1, b: 2, order: 3 },
        { a: 0, b: 3, order: 1 },
        { a: 0, b: 4, order: 1 }
      ],
      plainSummary: "A sleek chemical stapler! Cyanamide helps stitch small amino acids together into longer protein chains and can react with water to form urea.",
      realWorldLink: "Cyanamide\u2019s crisp 100 / 200 / 300 GHz harmonic ladder makes it an unmistakable beacon in warm protostellar cores.",
      hintClue: "Spot the ultra-clean ~100, ~200, and ~300 GHz three-peak ladder (99.9, 199.8, 299.7 GHz)!",
      terms: ["prebiotic", "rotation-fingerprint", "millimeter-wave"]
    },
    {
      id: "ethyl-formate",
      name: "Ethyl Formate",
      formula: "C\u2082H\u2085OCHO",
      tier: 3,
      tierLabel: "Tier 3 \u2022 Prebiotic Disk Seeding",
      category: "Cosmic Ester",
      diskColor: "#fda4af",
      diskColorHex: 16622767,
      peaks: [
        { freq: 114.2, intensity: 0.72, label: "21\u2082\u2081\u2089\u219220\u2082\u2081\u2088" },
        { freq: 179.6, intensity: 0.88, label: "33\u2081\u2083\u2082\u219232\u2081\u2083\u2081" },
        { freq: 263.4, intensity: 1, label: "48\u2083\u2084\u2085\u219247\u2083\u2084\u2084" },
        { freq: 348.2, intensity: 0.8, label: "64\u2080\u2086\u2084\u219263\u2080\u2086\u2083" }
      ],
      atoms: [
        { x: -0.78, y: 0.14, el: "C" },
        { x: -0.34, y: -0.16, el: "C" },
        { x: 0.12, y: 0.14, el: "O" },
        { x: 0.56, y: -0.14, el: "C" },
        { x: 0.84, y: 0.34, el: "O" },
        { x: 0.64, y: -0.58, el: "H" }
      ],
      bonds: [
        { a: 0, b: 1, order: 1 },
        { a: 1, b: 2, order: 1 },
        { a: 2, b: 3, order: 1 },
        { a: 3, b: 4, order: 2 },
        { a: 3, b: 5, order: 1 }
      ],
      plainSummary: "The molecule that gives fresh raspberries their fruity scent on Earth! Finding it in giant dust clouds shows how amazingly rich cosmic chemistry can become.",
      realWorldLink: "Spotted in Sagittarius B2 right alongside aminoacetonitrile, proving star-forming clouds are bursting with complex organics.",
      hintClue: "Look for four rising peaks culminating at 263.4 GHz and a high-frequency peak at 348.2 GHz.",
      terms: ["organic-molecule", "astrochemist", "protoplanetary-disk"]
    }
  ];
  var MOLECULE_MAP = Object.fromEntries(
    MOLECULES.map((m) => [m.id, m])
  );

  // src/scenes/NebulaLabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var NebulaLabScene = class extends import_phaser.default.Scene {
    bgImage;
    diskSprite;
    grainSprite;
    starGfx;
    constellationGfx;
    bloomGfx;
    dustMotes = [];
    bloomSeeds = [];
    activeBlooms = [];
    catalogedIds = [];
    elapsedSec = 0;
    diskViewMode = false;
    diskCenterX = 640;
    diskCenterY = 260;
    diskBaseRadius = 110;
    paused = false;
    onReadyCallback;
    resizeHandler;
    constructor() {
      super({ key: "NebulaLabScene" });
    }
    setReadyCallback(cb) {
      this.onReadyCallback = cb;
    }
    preload() {
      this.load.image("nebula_bg", "assets/backgrounds/nebula_lab_bg.png");
      this.load.image("proto_disk", "assets/sprites/protoplanetary_disk.png");
      this.load.image("dust_grain", "assets/sprites/dust_grain_bench.png");
    }
    create() {
      this.elapsedSec = 0;
      this.bloomSeeds = [];
      this.activeBlooms = [];
      this.bgImage = this.add.image(0, 0, "nebula_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.starGfx = this.add.graphics().setDepth(1);
      this.initDustMotes(this.scale.width, this.scale.height);
      this.constellationGfx = this.add.graphics().setDepth(2);
      this.diskSprite = this.add.image(0, 0, "proto_disk").setOrigin(0.5, 0.5).setDepth(3).setAlpha(0.86);
      this.grainSprite = this.add.image(0, 0, "dust_grain").setOrigin(0.5, 0.5).setDepth(3).setAlpha(0.82);
      this.bloomGfx = this.add.graphics().setDepth(4);
      this.layoutScene(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.onReadyCallback?.();
    }
    initDustMotes(w, h) {
      this.dustMotes = [];
      const palette = [15324671, 8246268, 15772668, 16639626, 12891645];
      const count = 64;
      for (let i = 0; i < count; i++) {
        this.dustMotes.push({
          x: Math.random() * Math.max(w, 800),
          y: Math.random() * Math.max(h, 600),
          r: 1 + Math.random() * 2.2,
          vx: (Math.random() - 0.5) * 9,
          vy: -2 - Math.random() * 6,
          alpha: 0.22 + Math.random() * 0.58,
          phase: Math.random() * Math.PI * 2,
          color: palette[i % palette.length]
        });
      }
    }
    setCatalogedMolecules(ids) {
      this.catalogedIds = [...ids];
    }
    setDiskViewMode(expanded) {
      this.diskViewMode = expanded;
      this.layoutScene(this.scale.width, this.scale.height);
    }
    setPaused(p) {
      this.paused = p;
    }
    triggerConstellationBloom(mol) {
      if (!this.catalogedIds.includes(mol.id)) {
        this.catalogedIds.push(mol.id);
      }
      const idx = Math.max(0, this.catalogedIds.indexOf(mol.id));
      const targetAngle = idx / 21 * Math.PI * 2 - Math.PI / 2;
      this.activeBlooms.push({
        mol,
        elapsed: 0,
        duration: 2.8,
        cx: this.diskCenterX,
        cy: this.diskCenterY,
        targetAngle
      });
      const seedCount = 16;
      const spawnDist = this.diskBaseRadius * 1.45;
      for (let i = 0; i < seedCount; i++) {
        const a = targetAngle + i / seedCount * Math.PI * 2;
        const sx = this.diskCenterX + Math.cos(a) * spawnDist;
        const sy = this.diskCenterY + Math.sin(a) * spawnDist;
        const perp = a + Math.PI * 0.45;
        this.bloomSeeds.push({
          x: sx,
          y: sy,
          startX: sx,
          startY: sy,
          ctrlX: this.diskCenterX + Math.cos(perp) * spawnDist * 0.72,
          ctrlY: this.diskCenterY + Math.sin(perp) * spawnDist * 0.72,
          t: 0,
          duration: 1.05 + i % 5 * 0.16,
          color: mol.diskColorHex,
          size: 2.6 + i % 3 * 1.1
        });
      }
    }
    layoutScene(w, h) {
      if (!this.bgImage || !this.diskSprite || !this.grainSprite) return;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const isPortrait = h > w * 1.05;
      const minDim = Math.min(w, h);
      if (this.diskViewMode) {
        this.diskCenterX = w * 0.5;
        this.diskCenterY = h * 0.48;
        this.diskBaseRadius = Math.max(90, Math.min(185, minDim * 0.27));
      } else if (isPortrait) {
        this.diskCenterX = w * 0.5;
        this.diskCenterY = Math.max(130, h * 0.22);
        this.diskBaseRadius = Math.max(60, Math.min(108, minDim * 0.2));
      } else {
        this.diskCenterX = w * 0.5;
        this.diskCenterY = h * 0.45;
        this.diskBaseRadius = Math.max(82, Math.min(155, minDim * 0.22));
      }
      const diskScale = this.diskBaseRadius * 2 / 512;
      this.diskSprite.setPosition(this.diskCenterX, this.diskCenterY).setScale(diskScale);
      const grainScale = Math.max(0.18, Math.min(0.36, diskScale * 0.62));
      const grainOffsetX = isPortrait ? -this.diskBaseRadius * 1.25 : -this.diskBaseRadius * 1.65;
      const grainOffsetY = isPortrait ? -this.diskBaseRadius * 0.35 : -this.diskBaseRadius * 0.68;
      this.grainSprite.setPosition(
        Math.max(46, this.diskCenterX + grainOffsetX),
        Math.max(84, this.diskCenterY + grainOffsetY)
      ).setScale(grainScale);
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.1);
      this.stepSim(dt);
    }
    stepSim(dt) {
      this.elapsedSec += dt;
      const w = this.scale.width;
      const h = this.scale.height;
      const seedRatio = this.catalogedIds.length / 21;
      if (this.diskSprite) {
        this.diskSprite.rotation += dt * (0.08 + seedRatio * 0.08);
        const pulse = 1 + Math.sin(this.elapsedSec * 1.4) * 0.018;
        const baseScale = this.diskBaseRadius * 2 / 512;
        this.diskSprite.setScale(baseScale * pulse);
        this.diskSprite.setAlpha(0.72 + seedRatio * 0.26);
      }
      if (this.grainSprite) {
        this.grainSprite.rotation -= dt * 0.06;
      }
      this.starGfx.clear();
      for (const m of this.dustMotes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < -8) m.x = w + 8;
        if (m.x > w + 8) m.x = -8;
        if (m.y < -8) m.y = h + 8;
        if (m.y > h + 8) m.y = -8;
        const twinkle = 0.55 + 0.45 * Math.sin(this.elapsedSec * 1.8 + m.phase);
        this.starGfx.fillStyle(m.color, m.alpha * twinkle);
        this.starGfx.fillCircle(m.x, m.y, m.r);
      }
      this.constellationGfx.clear();
      const outerRingR = this.diskBaseRadius * 1.38;
      this.constellationGfx.lineStyle(1.2, 10980346, 0.16 + seedRatio * 0.16);
      this.constellationGfx.strokeCircle(this.diskCenterX, this.diskCenterY, outerRingR);
      if (this.catalogedIds.length > 0) {
        const nodePositions = [];
        for (let i = 0; i < this.catalogedIds.length; i++) {
          const mol = MOLECULE_MAP[this.catalogedIds[i]];
          if (!mol) continue;
          const angle = i / 21 * Math.PI * 2 - Math.PI / 2 + this.elapsedSec * 0.035;
          const r = outerRingR + (i % 2 === 0 ? 12 : -8);
          const nx = this.diskCenterX + Math.cos(angle) * r;
          const ny = this.diskCenterY + Math.sin(angle) * r;
          nodePositions.push({ x: nx, y: ny, color: mol.diskColorHex });
        }
        this.constellationGfx.lineStyle(1.4, 12891645, 0.34);
        for (let i = 0; i < nodePositions.length - 1; i++) {
          const a = nodePositions[i];
          const b = nodePositions[i + 1];
          this.constellationGfx.beginPath();
          this.constellationGfx.moveTo(a.x, a.y);
          this.constellationGfx.lineTo(b.x, b.y);
          this.constellationGfx.strokePath();
        }
        if (nodePositions.length >= 21) {
          const first = nodePositions[0];
          const last = nodePositions[nodePositions.length - 1];
          this.constellationGfx.beginPath();
          this.constellationGfx.moveTo(last.x, last.y);
          this.constellationGfx.lineTo(first.x, first.y);
          this.constellationGfx.strokePath();
        }
        for (let i = 0; i < nodePositions.length; i++) {
          const n = nodePositions[i];
          const glowPulse = 0.7 + 0.3 * Math.sin(this.elapsedSec * 2.4 + i);
          this.constellationGfx.fillStyle(n.color, 0.24 * glowPulse);
          this.constellationGfx.fillCircle(n.x, n.y, 9);
          this.constellationGfx.fillStyle(n.color, 0.92);
          this.constellationGfx.fillCircle(n.x, n.y, 3.6);
          this.constellationGfx.fillStyle(16777215, 0.88);
          this.constellationGfx.fillCircle(n.x, n.y, 1.5);
        }
      }
      this.bloomGfx.clear();
      for (let i = this.activeBlooms.length - 1; i >= 0; i--) {
        const b = this.activeBlooms[i];
        b.elapsed += dt;
        const p = b.elapsed / b.duration;
        if (p >= 1) {
          this.activeBlooms.splice(i, 1);
          continue;
        }
        const easeOut = 1 - Math.pow(1 - Math.min(1, p * 1.4), 3);
        const fade = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;
        const ringR = this.diskBaseRadius * (0.45 + easeOut * 1.3);
        this.bloomGfx.lineStyle(2.5 * fade, b.mol.diskColorHex, 0.65 * fade);
        this.bloomGfx.strokeCircle(this.diskCenterX, this.diskCenterY, ringR);
        const molR = this.diskBaseRadius * (0.35 + easeOut * 0.42);
        const rot = this.elapsedSec * 0.45;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        const pts = b.mol.atoms.map((a) => {
          const rx = a.x * cosR - a.y * sinR;
          const ry = a.x * sinR + a.y * cosR;
          return {
            x: this.diskCenterX + rx * molR,
            y: this.diskCenterY + ry * molR
          };
        });
        this.bloomGfx.lineStyle(2.2, b.mol.diskColorHex, 0.85 * fade);
        for (const bond of b.mol.bonds) {
          const p1 = pts[bond.a];
          const p2 = pts[bond.b];
          if (!p1 || !p2) continue;
          this.bloomGfx.beginPath();
          this.bloomGfx.moveTo(p1.x, p1.y);
          this.bloomGfx.lineTo(p2.x, p2.y);
          this.bloomGfx.strokePath();
        }
        for (const pt of pts) {
          this.bloomGfx.fillStyle(b.mol.diskColorHex, 0.35 * fade);
          this.bloomGfx.fillCircle(pt.x, pt.y, 9.5);
          this.bloomGfx.fillStyle(16777215, 0.95 * fade);
          this.bloomGfx.fillCircle(pt.x, pt.y, 3.8);
        }
      }
      for (let i = this.bloomSeeds.length - 1; i >= 0; i--) {
        const s = this.bloomSeeds[i];
        s.t += dt / s.duration;
        if (s.t >= 1) {
          this.bloomSeeds.splice(i, 1);
          continue;
        }
        const u = 1 - s.t;
        s.x = u * u * s.startX + 2 * u * s.t * s.ctrlX + s.t * s.t * this.diskCenterX;
        s.y = u * u * s.startY + 2 * u * s.t * s.ctrlY + s.t * s.t * this.diskCenterY;
        const alpha = Math.sin(s.t * Math.PI);
        this.bloomGfx.fillStyle(s.color, 0.32 * alpha);
        this.bloomGfx.fillCircle(s.x, s.y, s.size * 2.2);
        this.bloomGfx.fillStyle(16777215, 0.92 * alpha);
        this.bloomGfx.fillCircle(s.x, s.y, s.size);
      }
    }
  };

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

  // src/audio/soundscape.ts
  var LabSoundscape = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    constructor(initialMuted = false) {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.55,
        muted: initialMuted,
        muteStorageKey: "nebula_molecule_lab_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      try {
        const res = await this.audio.load({
          ambient: "assets/audio/nebula_ambient.mp3"
        });
        this.bgmLoaded = res.loaded.includes("ambient");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("ambient", { loop: true, volume: 0.34, fadeMs: 1200 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("ambient", { loop: true, volume: 0.34, fadeMs: 800 });
      }
      return muted;
    }
    setMuted(muted) {
      this.audio.setMuted(muted);
    }
    playTone(freq, duration, type = "sine", gainPeak = 0.16, delay = 0, slideToFreq) {
      if (this.audio.isMuted()) return;
      this.audio.unlock();
      const ctx = this.audio.context;
      const bus = this.audio.sfxGain;
      if (!ctx || !bus) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
      }
      env.gain.setValueAtTime(1e-4, now);
      env.gain.linearRampToValueAtTime(gainPeak, now + 0.018);
      env.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(env);
      env.connect(bus);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playClick() {
      this.playTone(540, 0.075, "triangle", 0.11, 0, 680);
    }
    playSelectCandidate(index) {
      const scale = [392, 440, 523.25, 587.33];
      const base = scale[index % scale.length];
      this.playTone(base, 0.16, "sine", 0.12, 0);
      this.playTone(base * 1.5, 0.2, "triangle", 0.06, 0.03);
    }
    playHintChime() {
      this.playTone(659.25, 0.28, "sine", 0.14, 0);
      this.playTone(880, 0.36, "sine", 0.12, 0.1);
    }
    playGentleMismatch() {
      this.playTone(311.13, 0.18, "sine", 0.11, 0, 277.18);
      this.playTone(261.63, 0.22, "triangle", 0.08, 0.1);
    }
    playConstellationBloom() {
      const notes = [392, 493.88, 587.33, 739.99, 783.99, 987.77];
      notes.forEach((n, i) => {
        this.playTone(n, 0.62, "sine", 0.13, i * 0.075);
        this.playTone(n * 2, 0.45, "triangle", 0.04, i * 0.075 + 0.02);
      });
    }
    playTierUnlock() {
      const chord = [261.63, 329.63, 392, 523.25, 659.25, 783.99];
      chord.forEach((n, i) => {
        this.playTone(n, 0.85, "sine", 0.11, i * 0.06);
      });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/data/glossary.ts
  var GLOSSARY_TERMS = [
    {
      id: "astrochemist",
      term: "Astrochemist",
      pronunciation: "AS-troh-KEM-ist",
      shortDef: "A scientist who studies the atoms and molecules floating in outer space\u2014inside nebulae, comets, and newborn solar systems.",
      example: "Astrochemists use giant radio telescopes to discover ingredients for water and life light-years away."
    },
    {
      id: "radio-spectrum",
      term: "Radio Spectrum",
      pronunciation: "RAY-dee-oh SPEK-trum",
      shortDef: "A graph showing the strength of invisible radio waves coming from space at different frequencies, like tuning a cosmic radio dial.",
      example: "Every spike on the radio spectrum graph is a glowing clue pointing to a specific molecule."
    },
    {
      id: "millimeter-wave",
      term: "Millimeter-Wave",
      pronunciation: "MIL-ih-mee-ter wayv",
      shortDef: "High-frequency radio waves (around 30 to 300 GHz) whose wavelengths are only a few millimeters long\u2014perfect for spotting cold molecules in dark space clouds.",
      example: "Unlike visible light, millimeter-waves pass right through thick cosmic dust so telescopes can peer inside star nurseries."
    },
    {
      id: "rotation-fingerprint",
      term: "Rotation Fingerprint",
      pronunciation: "roh-TAY-shun FING-ger-print",
      shortDef: "The unique set of radio frequencies a molecule emits as it tumbles and spins in space. No two molecules share the exact same pattern!",
      example: "Just like a barcode at a grocery store, a molecule\u2019s rotation fingerprint tells scientists exactly what it is."
    },
    {
      id: "molecular-cloud",
      term: "Molecular Cloud",
      pronunciation: "moh-LEK-yoo-ler klowd",
      shortDef: "A vast, freezing-cold nebula of gas and microscopic dust (often -260\xB0C) where new stars and planets are born.",
      example: "The Orion Nebula and Taurus Molecular Cloud are famous star-forming molecular clouds packed with cosmic chemistry."
    },
    {
      id: "dust-grain",
      term: "Interstellar Dust Grain",
      pronunciation: "in-ter-STEL-er dust grayn",
      shortDef: "A tiny speck of rocky silicate or carbon\u2014smaller than a grain of smoke\u2014coated in frozen ice that acts like a microscopic chemistry workbench in space.",
      example: "Atoms land on a cold dust grain, bump into neighbors, and link up into water ice, methanol, and complex organics."
    },
    {
      id: "catalysis",
      term: "Catalysis",
      pronunciation: "kuh-TAL-ih-sis",
      shortDef: "Speeding up a chemical reaction by giving atoms a helpful surface to meet on, without using up the surface itself.",
      example: "Cold dust grains catalyze hydrogen and oxygen atoms into water ice even in the freezing vacuum of space."
    },
    {
      id: "organic-molecule",
      term: "Organic Molecule",
      pronunciation: "or-GAN-ik MOL-uh-kyool",
      shortDef: "A carbon-based molecule\u2014often combined with hydrogen, oxygen, or nitrogen\u2014that forms the chemical framework for complex chemistry and living things.",
      example: "Methanol, ethanol, and simple sugars are organic molecules astronomers have detected drifting between stars."
    },
    {
      id: "pah",
      term: "PAH (Polycyclic Aromatic Hydrocarbon)",
      pronunciation: "pol-ee-SY-klik air-oh-MAT-ik",
      shortDef: "Sturdy, flat honeycomb rings made of carbon and hydrogen atoms. PAHs hold up to 15% of all carbon in our galaxy!",
      example: "Naphthalene and pyrene are PAHs\u2014tough molecular building blocks that survive harsh starlight in space."
    },
    {
      id: "buckyball",
      term: "Buckyball (C60)",
      pronunciation: "BUK-ee-bawl",
      shortDef: "A hollow soccer-ball-shaped cage made of 60 carbon atoms linked in pentagons and hexagons\u2014officially named Buckminsterfullerene.",
      example: "Buckyballs are among the largest single molecules ever detected floating in interstellar space."
    },
    {
      id: "prebiotic",
      term: "Prebiotic Chemistry",
      pronunciation: "pree-by-OT-ik KEM-ih-stree",
      shortDef: 'The natural "before-life" chemical recipes that create the building blocks of proteins, RNA, and cell membranes before life even begins.',
      example: "Formamide and aminoacetonitrile are prebiotic molecules that help build amino acids."
    },
    {
      id: "amino-acid",
      term: "Amino Acid",
      pronunciation: "uh-MEE-noh AS-id",
      shortDef: "Small organic building blocks that snap together like beads on a string to build the proteins inside every living organism.",
      example: "Glycine is the simplest amino acid\u2014and scientists have found it in comets and meteorites!"
    },
    {
      id: "protoplanetary-disk",
      term: "Protoplanetary Disk",
      pronunciation: "proh-toh-PLAN-ih-tair-ee disk",
      shortDef: "A swirling pancake of gas, ice, and dust orbiting a newborn star, where pebbles slowly clump together to build planets, moons, and comets.",
      example: "Molecules made in the cold cloud rain down into the protoplanetary disk, seeding baby planets with water and organics."
    },
    {
      id: "radio-telescope",
      term: "Radio Telescope",
      pronunciation: "RAY-dee-oh TEL-uh-skohp",
      shortDef: "A sensitive dish antenna (or array of dishes like ALMA in Chile) that collects faint radio waves from space instead of visible light.",
      example: "By linking 66 radio dishes together, ALMA can map tiny glowing molecules inside distant planet-forming disks."
    }
  ];
  var GLOSSARY_MAP = Object.fromEntries(
    GLOSSARY_TERMS.map((g) => [g.id, g])
  );

  // src/data/concepts.ts
  var TUTORIAL_STEPS = [
    {
      badge: "Step 1 of 3 \u2022 Welcome",
      title: "Welcome, Astrochemist!",
      body: "Deep inside freezing star-forming clouds, microscopic dust grains act like tiny chemistry benches\u2014building water ice, sugars, and even the ingredients for life long before planets form. Your job is to listen to the cosmos and catalog over 20 real interstellar molecules at your own relaxed pace.",
      highlightTarget: "disk"
    },
    {
      badge: "Step 2 of 3 \u2022 Radio Spectra",
      title: "Reading a Radio Fingerprint",
      body: "Molecules tumbling in space broadcast faint millimeter-wave radio signals at exact frequencies (measured in GHz). The glowing violet peaks on the Radio Spectrometer show the mystery signal arriving from the cloud.",
      highlightTarget: "spectrum"
    },
    {
      badge: "Step 3 of 3 \u2022 Compare & Bloom",
      title: "Compare, Match & Seed the Disk",
      body: "Tap any candidate molecule to overlay its dashed cyan peaks onto the graph. When the peaks line up, tap Confirm Match! Every match triggers a Constellation Bloom that weaves the molecule into the sky and seeds your newborn protoplanetary disk. Need help? Gentle Hint is always free.",
      highlightTarget: "candidates"
    }
  ];
  var CONCEPT_POPUPS = {
    spectroscopy: {
      id: "spectroscopy",
      badge: "New System \u2022 Millimeter-Wave Spectroscopy",
      title: "Listening to Spinning Molecules",
      body: 'In a dark nebula, visible light is blocked by dust\u2014but millimeter-wave radio waves shine right through! Each molecule spins at its own exact speeds, creating a unique "radio barcode" of frequency peaks in gigahertz (GHz).',
      realWorldFact: "Real astrochemists at observatories like ALMA (in the Atacama Desert, Chile) match these exact GHz spikes to identify molecules hundreds of light-years away.",
      terms: ["radio-spectrum", "millimeter-wave", "rotation-fingerprint", "radio-telescope"]
    },
    catalysis: {
      id: "catalysis",
      badge: "New Concept \u2022 Dust Grain Catalysis",
      title: "Microscopic Chemistry Benches",
      body: "Empty space is so spread out that two atoms rarely collide on their own. Instead, atoms stick to the icy surface of microscopic interstellar dust grains! There, they hop across the frost and link into formaldehyde, methanol, and larger organics.",
      realWorldFact: "Without icy dust grains acting as catalysts, molecular clouds could never build the water and carbon-rich ices that later coat comets.",
      terms: ["dust-grain", "catalysis", "molecular-cloud"]
    },
    aromatics: {
      id: "aromatics",
      badge: "Tier 2 Unlocked \u2022 Complex Organics & PAHs",
      title: "Carbon Rings & Cosmic Buckyballs",
      body: "As a molecular cloud warms near newborn stars, simple ices react into complex organic molecules\u2014including alcohols, sugars, honeycomb-shaped PAHs (Polycyclic Aromatic Hydrocarbons), and giant 60-carbon Buckyballs!",
      realWorldFact: "Scientists estimate that sturdy carbon rings called PAHs lock up nearly 15% of all carbon in the Milky Way galaxy.",
      terms: ["organic-molecule", "pah", "buckyball"]
    },
    seeding: {
      id: "seeding",
      badge: "Tier 3 Unlocked \u2022 Prebiotic Disk Seeding",
      title: "Seeding a Newborn Solar System",
      body: "Gravity pulls the enriched cloud into a swirling protoplanetary disk around a baby star. Prebiotic molecules\u2014including amino-acid precursors like formamide, aminoacetonitrile, and glycine\u2014rain down onto forming comets and young worlds!",
      realWorldFact: "Space missions like Rosetta and OSIRIS-REx found glycine and organic precursors preserved inside real comets and asteroids.",
      terms: ["prebiotic", "amino-acid", "protoplanetary-disk"]
    }
  };

  // src/render/moleculeCanvas.ts
  var ELEMENT_STYLE = {
    H: { fill: "#e8f6ff", glow: "#7dd3fc", radius: 6.5, textColor: "#120824" },
    C: { fill: "#5ce1e6", glow: "#22d3ee", radius: 9.5, textColor: "#0c1624" },
    O: { fill: "#ff6b9d", glow: "#f43f5e", radius: 9.2, textColor: "#1a0614" },
    N: { fill: "#9b8cff", glow: "#818cf8", radius: 9.2, textColor: "#120824" }
  };
  function drawMoleculeToCanvas(canvas, mol, opts = {}) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || canvas.width || 120;
    const cssH = canvas.clientHeight || canvas.height || 84;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;
    const radius = Math.min(cssW, cssH) * 0.39 * (opts.scale ?? 1);
    const showLabels = opts.showLabels ?? true;
    const accent = opts.accentColor ?? mol.diskColor;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.35);
    grad.addColorStop(0, `${accent}36`);
    grad.addColorStop(1, "rgba(18, 8, 36, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
    const pts = mol.atoms.map((a) => ({
      x: cx + a.x * radius,
      y: cy + a.y * radius,
      el: a.el
    }));
    for (const bond of mol.bonds) {
      const p1 = pts[bond.a];
      const p2 = pts[bond.b];
      if (!p1 || !p2) continue;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      ctx.save();
      ctx.lineCap = "round";
      ctx.shadowColor = accent;
      ctx.shadowBlur = opts.highlight ? 10 : 6;
      ctx.strokeStyle = bond.aromatic ? `${accent}dd` : "rgba(224, 212, 255, 0.82)";
      const order = bond.order ?? 1;
      if (order === 1) {
        ctx.lineWidth = bond.aromatic ? 2.1 : 2.3;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else if (order === 2) {
        ctx.lineWidth = 1.9;
        for (const off of [-2.6, 2.6]) {
          ctx.beginPath();
          ctx.moveTo(p1.x + nx * off, p1.y + ny * off);
          ctx.lineTo(p2.x + nx * off, p2.y + ny * off);
          ctx.stroke();
        }
      } else if (order === 3) {
        ctx.lineWidth = 1.6;
        for (const off of [-3.4, 0, 3.4]) {
          ctx.beginPath();
          ctx.moveTo(p1.x + nx * off, p1.y + ny * off);
          ctx.lineTo(p2.x + nx * off, p2.y + ny * off);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    if (mol.isBuckyball) {
      ctx.save();
      ctx.strokeStyle = `${accent}66`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const atomScale = Math.max(0.65, Math.min(1.05, Math.min(cssW, cssH) / 96));
    const compact = mol.atoms.length > 9;
    for (const p of pts) {
      const st = ELEMENT_STYLE[p.el];
      const r = st.radius * atomScale * (compact ? 0.68 : 1);
      ctx.save();
      ctx.shadowColor = st.glow;
      ctx.shadowBlur = opts.highlight ? 12 : 8;
      ctx.fillStyle = st.fill;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.arc(p.x - r * 0.28, p.y - r * 0.28, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      if (showLabels && !compact && r >= 6) {
        ctx.fillStyle = st.textColor;
        ctx.font = `700 ${Math.max(8, Math.round(r * 1.15))}px "Chakra Petch", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.el, p.x, p.y + 0.5);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // src/render/spectrumCanvas.ts
  var FREQ_MIN = 75;
  var FREQ_MAX = 365;
  function freqToX(freq, padL, plotW) {
    const t = (freq - FREQ_MIN) / (FREQ_MAX - FREQ_MIN);
    return padL + Math.max(0, Math.min(1, t)) * plotW;
  }
  function drawSpectrumToCanvas(canvas, state) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || canvas.width || 460;
    const cssH = canvas.clientHeight || canvas.height || 170;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);
    const padL = 36;
    const padR = 14;
    const padT = 22;
    const padB = 28;
    const plotW = Math.max(80, cssW - padL - padR);
    const plotH = Math.max(50, cssH - padT - padB);
    const baseY = padT + plotH;
    const bgGrad = ctx.createLinearGradient(0, padT, 0, baseY);
    bgGrad.addColorStop(0, "rgba(30, 16, 56, 0.85)");
    bgGrad.addColorStop(1, "rgba(18, 8, 36, 0.96)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(padL, padT, plotW, plotH);
    ctx.strokeStyle = "rgba(167, 139, 250, 0.14)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + plotH * i / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
    }
    ctx.font = '400 10px "Space Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let f = 100; f <= 350; f += 50) {
      const x = freqToX(f, padL, plotW);
      ctx.strokeStyle = "rgba(167, 139, 250, 0.15)";
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, baseY);
      ctx.stroke();
      ctx.fillStyle = "rgba(216, 204, 255, 0.72)";
      ctx.fillText(`${f}`, x, baseY + 6);
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(196, 181, 253, 0.68)";
    ctx.fillText("GHz", padL + plotW, baseY + 15);
    ctx.save();
    ctx.translate(12, padT + plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(196, 181, 253, 0.6)";
    ctx.fillText("SIGNAL", 0, 0);
    ctx.restore();
    const scanX = padL + state.scanPhase * plotW;
    const scanGrad = ctx.createLinearGradient(scanX - 28, 0, scanX + 4, 0);
    scanGrad.addColorStop(0, "rgba(192, 132, 252, 0)");
    scanGrad.addColorStop(1, "rgba(192, 132, 252, 0.14)");
    ctx.fillStyle = scanGrad;
    ctx.fillRect(Math.max(padL, scanX - 28), padT, Math.min(32, scanX - padL + 4), plotH);
    ctx.strokeStyle = "rgba(192, 132, 252, 0.52)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= plotW; i += 3) {
      const x = padL + i;
      const n = Math.sin(i * 0.27 + state.scanPhase * Math.PI * 2) * 1.4 + Math.cos(i * 0.63) * 0.9;
      const y = baseY - 3 - Math.abs(n);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    const targetColor = state.matched ? "#4ade80" : "#e879f9";
    const drawPeaks = (peaks, strokeColor, fillRgba, dashed, showFreqTag) => {
      for (let idx = 0; idx < peaks.length; idx++) {
        const p = peaks[idx];
        const px = freqToX(p.freq, padL, plotW);
        const peakH = p.intensity * (plotH - 14);
        const topY = baseY - peakH;
        const halfW = dashed ? 7 : 9;
        ctx.save();
        if (dashed) {
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 2;
          ctx.strokeStyle = strokeColor;
          ctx.shadowColor = strokeColor;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.moveTo(px, baseY);
          ctx.lineTo(px, topY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = strokeColor;
          ctx.beginPath();
          ctx.moveTo(px, topY - 4);
          ctx.lineTo(px + 4, topY);
          ctx.lineTo(px, topY + 4);
          ctx.lineTo(px - 4, topY);
          ctx.closePath();
          ctx.fill();
        } else {
          const fillGrad = ctx.createLinearGradient(0, topY, 0, baseY);
          fillGrad.addColorStop(0, fillRgba);
          fillGrad.addColorStop(1, "rgba(232, 121, 249, 0.02)");
          ctx.fillStyle = fillGrad;
          ctx.beginPath();
          ctx.moveTo(px - halfW, baseY);
          ctx.quadraticCurveTo(px - halfW * 0.32, baseY - peakH * 0.15, px, topY);
          ctx.quadraticCurveTo(px + halfW * 0.32, baseY - peakH * 0.15, px + halfW, baseY);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = 2.1;
          ctx.shadowColor = strokeColor;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(px - halfW, baseY);
          ctx.quadraticCurveTo(px - halfW * 0.32, baseY - peakH * 0.15, px, topY);
          ctx.quadraticCurveTo(px + halfW * 0.32, baseY - peakH * 0.15, px + halfW, baseY);
          ctx.stroke();
        }
        if (showFreqTag) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = state.matched ? "#bbf7d0" : "#f5d0fe";
          ctx.font = '700 10px "Space Mono", monospace';
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText(`${p.freq.toFixed(1)}`, px, Math.max(padT + 10, topY - 4));
        }
        ctx.restore();
      }
    };
    drawPeaks(
      state.target.peaks,
      targetColor,
      state.matched ? "rgba(74, 222, 128, 0.48)" : "rgba(232, 121, 249, 0.45)",
      false,
      true
    );
    if (state.overlay && !state.matched) {
      drawPeaks(state.overlay.peaks, "#38bdf8", "rgba(56, 189, 248, 0.25)", true, false);
    }
    if (state.hintPeakIndex !== null && state.target.peaks[state.hintPeakIndex] && !state.matched) {
      const hp = state.target.peaks[state.hintPeakIndex];
      const hx = freqToX(hp.freq, padL, plotW);
      const hy = baseY - hp.intensity * (plotH - 14);
      const pulse = 0.5 + 0.5 * Math.sin(state.scanPhase * Math.PI * 6);
      ctx.save();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(hx, hy, 8 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(167, 139, 250, 0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, plotW, plotH);
    ctx.restore();
  }

  // src/ui/LabUI.ts
  var LabUI = class {
    scene;
    sound;
    callbacks;
    screen = "title";
    save;
    currentTarget = MOLECULES[0];
    candidates = [];
    selectedCandidateId = null;
    eliminatedIds = /* @__PURE__ */ new Set();
    hintLevel = 0;
    // 0 = none, 1 = peak highlighted + clue, 2 = dim one distractor
    matchedCurrent = false;
    tutorialActive = false;
    tutorialStep = 0;
    activeConcept = null;
    glossaryOpen = false;
    atlasOpen = false;
    diskFocusMode = false;
    scanPhase = 0;
    // DOM references
    titleOverlay;
    hudRoot;
    startBtn;
    catalogCountEl;
    seedingPctEl;
    seedingBarFill;
    tierBadgeEl;
    muteBtn;
    diskViewBtn;
    glossaryBtn;
    atlasBtn;
    mainPanelsEl;
    spectrumCanvas;
    spectrumTitleEl;
    spectrumOverlayLabel;
    feedbackBanner;
    hintBtn;
    confirmBtn;
    candidateGrid;
    discoveryOverlay;
    discoveryCanvas;
    discoveryNameEl;
    discoveryFormulaEl;
    discoveryCategoryEl;
    discoverySummaryEl;
    discoveryRealWorldEl;
    discoveryTermsEl;
    nextSignalBtn;
    tutorialOverlay;
    tutorialBadgeEl;
    tutorialTitleEl;
    tutorialBodyEl;
    tutorialNextBtn;
    tutorialSkipBtn;
    conceptOverlay;
    conceptBadgeEl;
    conceptTitleEl;
    conceptBodyEl;
    conceptFactEl;
    conceptTermsEl;
    conceptCloseBtn;
    glossaryDrawer;
    glossaryListEl;
    glossaryCloseBtn;
    atlasModal;
    atlasGridEl;
    atlasCloseBtn;
    victoryOverlay;
    victoryRestartBtn;
    victoryAtlasBtn;
    rafHandle = 0;
    constructor(scene, sound, initialSave, callbacks) {
      this.scene = scene;
      this.sound = sound;
      this.save = initialSave;
      this.callbacks = callbacks;
      this.bindDOM();
      this.populateGlossary();
      this.updateMuteButton();
      this.scene.setCatalogedMolecules(this.save.catalogedIds);
      this.scene.setDiskViewMode(true);
      this.startCanvasLoop();
    }
    q(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required UI element #${id}`);
      return el;
    }
    bindDOM() {
      this.titleOverlay = this.q("title-overlay");
      this.hudRoot = this.q("hud-root");
      this.startBtn = this.q("start-btn");
      this.catalogCountEl = this.q("catalog-count");
      this.seedingPctEl = this.q("seeding-pct");
      this.seedingBarFill = this.q("seeding-bar-fill");
      this.tierBadgeEl = this.q("tier-badge");
      this.muteBtn = this.q("mute-btn");
      this.diskViewBtn = this.q("disk-view-btn");
      this.glossaryBtn = this.q("glossary-btn");
      this.atlasBtn = this.q("atlas-btn");
      this.mainPanelsEl = this.q("lab-panels");
      this.spectrumCanvas = this.q("spectrum-canvas");
      this.spectrumTitleEl = this.q("spectrum-title");
      this.spectrumOverlayLabel = this.q("spectrum-overlay-label");
      this.feedbackBanner = this.q("feedback-banner");
      this.hintBtn = this.q("hint-btn");
      this.confirmBtn = this.q("confirm-btn");
      this.candidateGrid = this.q("candidate-grid");
      this.discoveryOverlay = this.q("discovery-card");
      this.discoveryCanvas = this.q("discovery-mol-canvas");
      this.discoveryNameEl = this.q("discovery-name");
      this.discoveryFormulaEl = this.q("discovery-formula");
      this.discoveryCategoryEl = this.q("discovery-category");
      this.discoverySummaryEl = this.q("discovery-summary");
      this.discoveryRealWorldEl = this.q("discovery-realworld");
      this.discoveryTermsEl = this.q("discovery-terms");
      this.nextSignalBtn = this.q("next-signal-btn");
      this.tutorialOverlay = this.q("tutorial-overlay");
      this.tutorialBadgeEl = this.q("tutorial-badge");
      this.tutorialTitleEl = this.q("tutorial-title");
      this.tutorialBodyEl = this.q("tutorial-body");
      this.tutorialNextBtn = this.q("tutorial-next-btn");
      this.tutorialSkipBtn = this.q("tutorial-skip-btn");
      this.conceptOverlay = this.q("concept-overlay");
      this.conceptBadgeEl = this.q("concept-badge");
      this.conceptTitleEl = this.q("concept-title");
      this.conceptBodyEl = this.q("concept-body");
      this.conceptFactEl = this.q("concept-fact");
      this.conceptTermsEl = this.q("concept-terms");
      this.conceptCloseBtn = this.q("concept-close-btn");
      this.glossaryDrawer = this.q("glossary-drawer");
      this.glossaryListEl = this.q("glossary-list");
      this.glossaryCloseBtn = this.q("glossary-close-btn");
      this.atlasModal = this.q("atlas-modal");
      this.atlasGridEl = this.q("atlas-grid");
      this.atlasCloseBtn = this.q("atlas-close-btn");
      this.victoryOverlay = this.q("victory-overlay");
      this.victoryRestartBtn = this.q("victory-restart-btn");
      this.victoryAtlasBtn = this.q("victory-atlas-btn");
      this.startBtn.addEventListener("click", () => this.startGame());
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) this.startGame();
      });
      this.hintBtn.addEventListener("click", () => this.triggerHint());
      this.confirmBtn.addEventListener("click", () => this.submitMatch());
      this.nextSignalBtn.addEventListener("click", () => this.advanceToNextSignal());
      this.muteBtn.addEventListener("click", () => {
        const muted = this.sound.toggleMute();
        this.save.muted = muted;
        this.updateMuteButton();
        this.callbacks.onSaveRequested(this.save);
      });
      this.diskViewBtn.addEventListener("click", () => {
        this.sound.playClick();
        this.diskFocusMode = !this.diskFocusMode;
        this.scene.setDiskViewMode(this.diskFocusMode);
        this.mainPanelsEl.classList.toggle("is-hidden", this.diskFocusMode);
        this.diskViewBtn.textContent = this.diskFocusMode ? "Lab Bench" : "Disk View";
      });
      this.glossaryBtn.addEventListener("click", () => {
        this.sound.playClick();
        this.openGlossary();
      });
      this.glossaryCloseBtn.addEventListener("click", () => {
        this.sound.playClick();
        this.closeGlossary();
      });
      this.atlasBtn.addEventListener("click", () => {
        this.sound.playClick();
        this.openAtlas();
      });
      this.atlasCloseBtn.addEventListener("click", () => {
        this.sound.playClick();
        this.closeAtlas();
      });
      this.tutorialNextBtn.addEventListener("click", () => {
        this.sound.playClick();
        this.tutorialStep++;
        if (this.tutorialStep >= TUTORIAL_STEPS.length) {
          this.finishTutorial();
        } else {
          this.renderTutorialStep();
        }
      });
      this.tutorialSkipBtn.addEventListener("click", () => {
        this.sound.playClick();
        this.finishTutorial();
      });
      this.conceptCloseBtn.addEventListener("click", () => {
        this.sound.playClick();
        this.dismissConceptPopup();
      });
      this.victoryRestartBtn.addEventListener("click", () => {
        this.sound.playClick();
        this.resetProgressForNewRun();
      });
      this.victoryAtlasBtn.addEventListener("click", () => {
        this.sound.playClick();
        this.victoryOverlay.classList.add("is-hidden");
        this.openAtlas();
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startGame();
          return;
        }
        if (this.screen !== "playing") return;
        if (this.activeConcept || this.glossaryOpen || this.atlasOpen) {
          if (e.key === "Escape") {
            this.closeGlossary();
            this.closeAtlas();
            if (this.activeConcept) this.dismissConceptPopup();
          }
          return;
        }
        if (this.matchedCurrent && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.advanceToNextSignal();
          return;
        }
        if (["1", "2", "3", "4"].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (this.candidates[idx]) this.selectCandidate(this.candidates[idx].id, idx);
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "d" || e.key === "D") {
          const curIdx = this.candidates.findIndex((c) => c.id === this.selectedCandidateId);
          const nextIdx = (curIdx + 1) % this.candidates.length;
          if (this.candidates[nextIdx]) this.selectCandidate(this.candidates[nextIdx].id, nextIdx);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "a" || e.key === "A") {
          const curIdx = this.candidates.findIndex((c) => c.id === this.selectedCandidateId);
          const prevIdx = curIdx <= 0 ? this.candidates.length - 1 : curIdx - 1;
          if (this.candidates[prevIdx]) this.selectCandidate(this.candidates[prevIdx].id, prevIdx);
        } else if ((e.key === "Enter" || e.key === " ") && this.selectedCandidateId) {
          e.preventDefault();
          this.submitMatch();
        } else if (e.key.toLowerCase() === "h") {
          this.triggerHint();
        }
      });
    }
    enableStartButton() {
      this.startBtn.disabled = false;
      this.startBtn.textContent = this.save.catalogedIds.length > 0 && this.save.catalogedIds.length < MOLECULES.length ? `Continue Lab (${this.save.catalogedIds.length}/${MOLECULES.length})` : "Enter Nebula Lab";
    }
    startGame() {
      if (this.screen === "playing") return;
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.screen = "playing";
      this.titleOverlay.classList.add("is-hidden");
      this.hudRoot.classList.remove("is-hidden");
      this.diskFocusMode = false;
      this.scene.setDiskViewMode(false);
      this.mainPanelsEl.classList.remove("is-hidden");
      this.diskViewBtn.textContent = "Disk View";
      this.loadNextUncatalogedMolecule();
      this.updateTopBar();
      if (!this.save.tutorialDone) {
        this.tutorialActive = true;
        this.tutorialStep = 0;
        this.renderTutorialStep();
        this.tutorialOverlay.classList.remove("is-hidden");
      } else {
        this.checkConceptPopups();
      }
    }
    renderTutorialStep() {
      const step = TUTORIAL_STEPS[this.tutorialStep];
      if (!step) return;
      this.tutorialBadgeEl.textContent = step.badge;
      this.tutorialTitleEl.textContent = step.title;
      this.tutorialBodyEl.textContent = step.body;
      this.tutorialNextBtn.textContent = this.tutorialStep === TUTORIAL_STEPS.length - 1 ? "Start Cataloging" : "Next";
    }
    finishTutorial() {
      this.tutorialActive = false;
      this.save.tutorialDone = true;
      this.tutorialOverlay.classList.add("is-hidden");
      this.callbacks.onSaveRequested(this.save);
      this.checkConceptPopups();
    }
    checkConceptPopups() {
      const count = this.save.catalogedIds.length;
      const tier = this.currentTarget.tier;
      let toShow = null;
      if (!this.save.seenConcepts.includes("spectroscopy")) {
        toShow = "spectroscopy";
      } else if (count >= 3 && !this.save.seenConcepts.includes("catalysis")) {
        toShow = "catalysis";
      } else if (tier >= 2 && !this.save.seenConcepts.includes("aromatics")) {
        toShow = "aromatics";
      } else if (tier >= 3 && !this.save.seenConcepts.includes("seeding")) {
        toShow = "seeding";
      }
      if (toShow && CONCEPT_POPUPS[toShow]) {
        this.showConceptPopup(CONCEPT_POPUPS[toShow]);
      }
    }
    showConceptPopup(popup) {
      this.activeConcept = popup;
      this.conceptBadgeEl.textContent = popup.badge;
      this.conceptTitleEl.textContent = popup.title;
      this.conceptBodyEl.textContent = popup.body;
      this.conceptFactEl.textContent = popup.realWorldFact;
      this.renderTermPills(this.conceptTermsEl, popup.terms);
      this.mainPanelsEl.classList.add("is-hidden");
      this.conceptOverlay.classList.remove("is-hidden");
      this.sound.playTierUnlock();
    }
    dismissConceptPopup() {
      if (!this.activeConcept) return;
      if (!this.save.seenConcepts.includes(this.activeConcept.id)) {
        this.save.seenConcepts.push(this.activeConcept.id);
        this.callbacks.onSaveRequested(this.save);
      }
      this.activeConcept = null;
      this.conceptOverlay.classList.add("is-hidden");
      if (!this.diskFocusMode && this.screen === "playing") {
        this.mainPanelsEl.classList.remove("is-hidden");
      }
    }
    loadNextUncatalogedMolecule() {
      const remaining = MOLECULES.filter((m) => !this.save.catalogedIds.includes(m.id));
      if (remaining.length === 0) {
        this.showVictoryScreen();
        return;
      }
      this.currentTarget = remaining[0];
      this.selectedCandidateId = null;
      this.eliminatedIds.clear();
      this.hintLevel = 0;
      this.matchedCurrent = false;
      this.discoveryOverlay.classList.add("is-hidden");
      const pool = MOLECULES.filter(
        (m) => m.id !== this.currentTarget.id && Math.abs(m.tier - this.currentTarget.tier) <= 1
      );
      const shuffled = [...pool].sort((a, b) => {
        const ha = this.hashStr(this.currentTarget.id + a.id);
        const hb = this.hashStr(this.currentTarget.id + b.id);
        return ha - hb;
      });
      const distractors = shuffled.slice(0, 3);
      this.candidates = [this.currentTarget, ...distractors].sort((a, b) => {
        const ha = this.hashStr(a.id + this.currentTarget.formula);
        const hb = this.hashStr(b.id + this.currentTarget.formula);
        return ha - hb;
      });
      this.spectrumTitleEl.textContent = `Incoming Cloud Signal \u2022 ${this.currentTarget.tierLabel}`;
      this.spectrumOverlayLabel.textContent = "Select a candidate molecule to overlay its peaks";
      this.setFeedback(
        "Tap a molecule below to compare its dashed cyan radio peaks against the cloud signal.",
        "neutral"
      );
      this.confirmBtn.disabled = true;
      this.hintBtn.disabled = false;
      this.hintBtn.textContent = "Gentle Hint";
      this.renderCandidateCards();
      this.updateTopBar();
    }
    hashStr(s) {
      let h = 2166136261;
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    }
    renderCandidateCards() {
      this.candidateGrid.innerHTML = "";
      this.candidates.forEach((mol, idx) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "mol-card";
        card.dataset.molId = mol.id;
        if (this.selectedCandidateId === mol.id) card.classList.add("is-selected");
        if (this.eliminatedIds.has(mol.id)) card.classList.add("is-dimmed");
        const canvas = document.createElement("canvas");
        canvas.className = "mol-card-canvas";
        canvas.width = 128;
        canvas.height = 76;
        const meta = document.createElement("div");
        meta.className = "mol-card-meta";
        meta.innerHTML = `
        <div class="mol-card-name">${mol.name}</div>
        <div class="mol-card-formula">${mol.formula}</div>
      `;
        card.appendChild(canvas);
        card.appendChild(meta);
        card.addEventListener("click", () => this.selectCandidate(mol.id, idx));
        this.candidateGrid.appendChild(card);
        drawMoleculeToCanvas(canvas, mol, {
          showLabels: true,
          highlight: this.selectedCandidateId === mol.id
        });
      });
    }
    selectCandidate(id, index = 0) {
      if (this.matchedCurrent) return;
      const mol = MOLECULE_MAP[id];
      if (!mol) return;
      this.selectedCandidateId = id;
      this.sound.playSelectCandidate(index);
      this.confirmBtn.disabled = false;
      this.spectrumOverlayLabel.textContent = `Comparing: ${mol.name} (${mol.formula}) \u2014 cyan dashed peaks`;
      const cards = this.candidateGrid.querySelectorAll(".mol-card");
      cards.forEach((c) => {
        const isSel = c.dataset.molId === id;
        c.classList.toggle("is-selected", isSel);
        const cMol = c.dataset.molId ? MOLECULE_MAP[c.dataset.molId] : void 0;
        const cv = c.querySelector("canvas");
        if (cv && cMol) {
          drawMoleculeToCanvas(cv, cMol, { showLabels: true, highlight: isSel });
        }
      });
    }
    triggerHint() {
      if (this.matchedCurrent) return;
      this.sound.playHintChime();
      if (this.hintLevel === 0) {
        this.hintLevel = 1;
        this.setFeedback(`Gentle Hint: ${this.currentTarget.hintClue}`, "hint");
        this.hintBtn.textContent = "Narrow Down";
      } else {
        const remainingDistractors = this.candidates.filter(
          (m) => m.id !== this.currentTarget.id && !this.eliminatedIds.has(m.id)
        );
        if (remainingDistractors.length > 0) {
          this.eliminatedIds.add(remainingDistractors[0].id);
          this.renderCandidateCards();
          this.setFeedback(
            `Gentle Hint: ${remainingDistractors[0].name} doesn\u2019t match the main peak\u2014narrowed down! ${this.currentTarget.hintClue}`,
            "hint"
          );
        } else {
          this.setFeedback(
            `Gentle Hint: Try selecting ${this.currentTarget.name} (${this.currentTarget.formula}) to see its peaks align!`,
            "hint"
          );
        }
        this.hintLevel = 2;
      }
    }
    submitMatch() {
      if (this.matchedCurrent || !this.selectedCandidateId) return false;
      if (this.selectedCandidateId === this.currentTarget.id) {
        this.matchedCurrent = true;
        if (!this.save.catalogedIds.includes(this.currentTarget.id)) {
          this.save.catalogedIds.push(this.currentTarget.id);
          this.save.score += 100 * this.currentTarget.tier;
        }
        this.callbacks.onSaveRequested(this.save);
        this.updateTopBar();
        this.scene.triggerConstellationBloom(this.currentTarget);
        this.sound.playConstellationBloom();
        navigator.vibrate?.(18);
        this.setFeedback(
          `Spectrum matched! ${this.currentTarget.name} (${this.currentTarget.formula}) is weaving into the constellation canopy and seeding the protoplanetary disk.`,
          "success"
        );
        this.showDiscoveryCard(this.currentTarget);
        return true;
      } else {
        const picked = MOLECULE_MAP[this.selectedCandidateId];
        this.sound.playGentleMismatch();
        const mainPeak = this.getStrongestPeak(this.currentTarget);
        this.setFeedback(
          `Not quite ${picked?.name ?? "that one"}\u2014compare the brightest cloud peak near ${mainPeak.freq.toFixed(1)} GHz, or tap Gentle Hint anytime!`,
          "warn"
        );
        return false;
      }
    }
    getStrongestPeak(mol) {
      return mol.peaks.reduce((best, p) => p.intensity > best.intensity ? p : best, mol.peaks[0]);
    }
    showDiscoveryCard(mol) {
      this.discoveryNameEl.textContent = mol.name;
      this.discoveryFormulaEl.textContent = mol.formula;
      this.discoveryCategoryEl.textContent = `${mol.category} \u2022 Seeded into Disk`;
      this.discoverySummaryEl.textContent = mol.plainSummary;
      this.discoveryRealWorldEl.textContent = mol.realWorldLink;
      this.renderTermPills(this.discoveryTermsEl, mol.terms);
      const remaining = MOLECULES.length - this.save.catalogedIds.length;
      this.nextSignalBtn.textContent = remaining === 0 ? "Complete Disk Seeding" : `Next Cloud Signal (${remaining} left)`;
      this.discoveryOverlay.classList.remove("is-hidden");
      drawMoleculeToCanvas(this.discoveryCanvas, mol, {
        showLabels: true,
        highlight: true,
        scale: 1.05
      });
    }
    advanceToNextSignal() {
      this.sound.playClick();
      this.discoveryOverlay.classList.add("is-hidden");
      this.loadNextUncatalogedMolecule();
      if (this.screen === "playing") {
        this.checkConceptPopups();
      }
    }
    showVictoryScreen() {
      this.screen = "gameover";
      this.scene.setDiskViewMode(true);
      this.mainPanelsEl.classList.add("is-hidden");
      this.victoryOverlay.classList.remove("is-hidden");
      this.sound.playTierUnlock();
    }
    resetProgressForNewRun() {
      this.save.catalogedIds = [];
      this.save.score = 0;
      this.callbacks.onSaveRequested(this.save);
      this.scene.setCatalogedMolecules([]);
      this.victoryOverlay.classList.add("is-hidden");
      this.screen = "playing";
      this.diskFocusMode = false;
      this.scene.setDiskViewMode(false);
      this.mainPanelsEl.classList.remove("is-hidden");
      this.diskViewBtn.textContent = "Disk View";
      this.loadNextUncatalogedMolecule();
    }
    renderTermPills(container, termIds) {
      container.innerHTML = "";
      for (const id of termIds) {
        const term = GLOSSARY_MAP[id];
        if (!term) continue;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "term-pill";
        btn.textContent = `? ${term.term}`;
        btn.addEventListener("click", () => {
          this.sound.playClick();
          this.openGlossary(id);
        });
        container.appendChild(btn);
      }
    }
    populateGlossary() {
      this.glossaryListEl.innerHTML = "";
      for (const item of GLOSSARY_TERMS) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.id = `gloss-${item.id}`;
        card.innerHTML = `
        <div class="glossary-term-row">
          <span class="glossary-term">${item.term}</span>
          ${item.pronunciation ? `<span class="glossary-pron">${item.pronunciation}</span>` : ""}
        </div>
        <p class="glossary-def">${item.shortDef}</p>
        <p class="glossary-ex"><strong>In Space:</strong> ${item.example}</p>
      `;
        this.glossaryListEl.appendChild(card);
      }
    }
    openGlossary(focusTermId) {
      this.glossaryOpen = true;
      this.glossaryDrawer.classList.remove("is-hidden");
      this.glossaryListEl.querySelectorAll(".glossary-item.is-highlighted").forEach((el) => el.classList.remove("is-highlighted"));
      if (focusTermId) {
        const target = document.getElementById(`gloss-${focusTermId}`);
        if (target) {
          target.classList.add("is-highlighted");
          target.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    }
    closeGlossary() {
      this.glossaryOpen = false;
      this.glossaryDrawer.classList.add("is-hidden");
    }
    openAtlas() {
      this.atlasOpen = true;
      this.atlasGridEl.innerHTML = "";
      for (const mol of MOLECULES) {
        const unlocked = this.save.catalogedIds.includes(mol.id);
        const cell = document.createElement("div");
        cell.className = `atlas-card ${unlocked ? "is-unlocked" : "is-locked"}`;
        const cv = document.createElement("canvas");
        cv.className = "atlas-canvas";
        cv.width = 110;
        cv.height = 68;
        const info = document.createElement("div");
        info.className = "atlas-info";
        info.innerHTML = `
        <div class="atlas-name">${unlocked ? mol.name : "Uncharted Signal"}</div>
        <div class="atlas-formula">${unlocked ? mol.formula : `Tier ${mol.tier} \u2022 ???`}</div>
        <div class="atlas-cat">${unlocked ? mol.category : "Catalog in Lab"}</div>
      `;
        cell.appendChild(cv);
        cell.appendChild(info);
        this.atlasGridEl.appendChild(cell);
        if (unlocked) {
          drawMoleculeToCanvas(cv, mol, { showLabels: false, highlight: true });
        }
      }
      this.atlasModal.classList.remove("is-hidden");
    }
    closeAtlas() {
      this.atlasOpen = false;
      this.atlasModal.classList.add("is-hidden");
    }
    setFeedback(msg, tone) {
      this.feedbackBanner.textContent = msg;
      this.feedbackBanner.dataset.tone = tone;
    }
    updateTopBar() {
      const count = this.save.catalogedIds.length;
      const total = MOLECULES.length;
      const pct = Math.round(count / total * 100);
      this.catalogCountEl.textContent = `${count} / ${total}`;
      this.seedingPctEl.textContent = `${pct}%`;
      this.seedingBarFill.style.width = `${pct}%`;
      this.tierBadgeEl.textContent = this.currentTarget.tierLabel;
    }
    updateMuteButton() {
      const muted = this.sound.isMuted();
      this.muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
      this.muteBtn.setAttribute("aria-pressed", String(!muted));
    }
    startCanvasLoop() {
      const tick = () => {
        this.scanPhase = (this.scanPhase + 4e-3) % 1;
        if (this.screen === "playing" && !this.diskFocusMode) {
          const overlayMol = this.selectedCandidateId ? MOLECULE_MAP[this.selectedCandidateId] ?? null : null;
          let strongestIdx = 0;
          this.currentTarget.peaks.forEach((p, idx) => {
            if (p.intensity > this.currentTarget.peaks[strongestIdx].intensity) {
              strongestIdx = idx;
            }
          });
          drawSpectrumToCanvas(this.spectrumCanvas, {
            target: this.currentTarget,
            overlay: overlayMol,
            hintPeakIndex: this.hintLevel > 0 ? strongestIdx : null,
            matched: this.matchedCurrent,
            scanPhase: this.scanPhase
          });
        }
        this.rafHandle = requestAnimationFrame(tick);
      };
      this.rafHandle = requestAnimationFrame(tick);
    }
    getStateSnapshot() {
      const count = this.save.catalogedIds.length;
      const rank = count >= 21 ? "Master Astrochemist" : count >= 15 ? "Prebiotic Specialist" : count >= 8 ? "Organic Spectroscopist" : "Nebula Observer";
      return {
        screen: this.screen,
        score: this.save.score,
        lives: 99,
        catalogedCount: count,
        totalMolecules: MOLECULES.length,
        seedingPercent: Math.round(count / MOLECULES.length * 100),
        currentTier: this.currentTarget.tier,
        currentMoleculeId: this.currentTarget.id,
        selectedCandidateId: this.selectedCandidateId,
        tutorialActive: this.tutorialActive,
        player: {
          rank,
          catalogedCount: count
        }
      };
    }
    dispose() {
      cancelAnimationFrame(this.rafHandle);
    }
  };

  // src/main.ts
  var SAVE_KEY = "nebula_molecule_lab_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    catalogedIds: [],
    seenConcepts: [],
    tutorialDone: false,
    muted: false,
    score: 0
  };
  async function hydrateSave() {
    try {
      const raw = await loadState(SAVE_KEY, null);
      if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
      const validIds = Array.isArray(raw.catalogedIds) ? raw.catalogedIds.filter((id) => typeof id === "string" && Boolean(MOLECULE_MAP[id])) : [];
      const validConcepts = Array.isArray(raw.seenConcepts) ? raw.seenConcepts.filter((c) => typeof c === "string") : [];
      return {
        schemaVersion: 1,
        catalogedIds: Array.from(new Set(validIds)),
        seenConcepts: Array.from(new Set(validConcepts)),
        tutorialDone: Boolean(raw.tutorialDone),
        muted: Boolean(raw.muted),
        score: Number.isFinite(raw.score) ? Number(raw.score) : validIds.length * 100
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const saveData = await hydrateSave();
    const sound = new LabSoundscape(saveData.muted);
    void sound.preload();
    const labScene = new NebulaLabScene();
    let ui = null;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-canvas-host",
      backgroundColor: "#120824",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "default"
      },
      scene: [labScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    labScene.setReadyCallback(() => {
      if (!ui) {
        ui = new LabUI(labScene, sound, saveData, {
          onSaveRequested: (nextSave) => {
            void saveState(SAVE_KEY, nextSave);
          }
        });
      }
      ui.enableStartButton();
    });
    registerAutoSave(() => ({ [SAVE_KEY]: saveData }), {
      intervalMs: 12e3
    });
    window.game = {
      get state() {
        if (ui) return ui.getStateSnapshot();
        return {
          screen: "title",
          score: saveData.score,
          lives: 99,
          catalogedCount: saveData.catalogedIds.length,
          totalMolecules: 21,
          seedingPercent: Math.round(saveData.catalogedIds.length / 21 * 100),
          currentTier: 1,
          currentMoleculeId: null,
          selectedCandidateId: null,
          tutorialActive: false,
          player: {
            rank: "Nebula Observer",
            catalogedCount: saveData.catalogedIds.length
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          labScene.stepSim(dt);
        }
      },
      pause() {
        labScene.setPaused(true);
      },
      resume() {
        labScene.setPaused(false);
      },
      startGame() {
        ui?.startGame();
      },
      selectCandidate(id) {
        ui?.selectCandidate(id);
      },
      submitMatch() {
        return ui ? ui.submitMatch() : false;
      },
      triggerHint() {
        ui?.triggerHint();
      },
      skipTutorial() {
        ui?.finishTutorial();
      },
      dismissPopup() {
        ui?.dismissConceptPopup();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTFzaGtueS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvbW9sZWN1bGVzLnRzIiwgIi4uL3NyYy9zY2VuZXMvTmVidWxhTGFiU2NlbmUudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc291bmRzY2FwZS50cyIsICIuLi9zcmMvZGF0YS9nbG9zc2FyeS50cyIsICIuLi9zcmMvZGF0YS9jb25jZXB0cy50cyIsICIuLi9zcmMvcmVuZGVyL21vbGVjdWxlQ2FudmFzLnRzIiwgIi4uL3NyYy9yZW5kZXIvc3BlY3RydW1DYW52YXMudHMiLCAiLi4vc3JjL3VpL0xhYlVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7XG4gIGxvYWRTdGF0ZSxcbiAgcmVnaXN0ZXJBdXRvU2F2ZSxcbiAgc2F2ZVN0YXRlLFxufSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHsgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IE1PTEVDVUxFX01BUCB9IGZyb20gJy4vZGF0YS9tb2xlY3VsZXMnO1xuaW1wb3J0IHsgTmVidWxhTGFiU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9OZWJ1bGFMYWJTY2VuZSc7XG5pbXBvcnQgeyBMYWJTb3VuZHNjYXBlIH0gZnJvbSAnLi9hdWRpby9zb3VuZHNjYXBlJztcbmltcG9ydCB7IExhYlVJIH0gZnJvbSAnLi91aS9MYWJVSSc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ25lYnVsYV9tb2xlY3VsZV9sYWJfc2F2ZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGNhdGFsb2dlZElkczogW10sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIHR1dG9yaWFsRG9uZTogZmFsc2UsXG4gIG11dGVkOiBmYWxzZSxcbiAgc2NvcmU6IDAsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+IHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICAgIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gICAgY29uc3QgdmFsaWRJZHMgPSBBcnJheS5pc0FycmF5KHJhdy5jYXRhbG9nZWRJZHMpXG4gICAgICA/IHJhdy5jYXRhbG9nZWRJZHMuZmlsdGVyKChpZCk6IGlkIGlzIHN0cmluZyA9PiB0eXBlb2YgaWQgPT09ICdzdHJpbmcnICYmIEJvb2xlYW4oTU9MRUNVTEVfTUFQW2lkXSkpXG4gICAgICA6IFtdO1xuICAgIGNvbnN0IHZhbGlkQ29uY2VwdHMgPSBBcnJheS5pc0FycmF5KHJhdy5zZWVuQ29uY2VwdHMpXG4gICAgICA/IHJhdy5zZWVuQ29uY2VwdHMuZmlsdGVyKChjKTogYyBpcyBzdHJpbmcgPT4gdHlwZW9mIGMgPT09ICdzdHJpbmcnKVxuICAgICAgOiBbXTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGNhdGFsb2dlZElkczogQXJyYXkuZnJvbShuZXcgU2V0KHZhbGlkSWRzKSksXG4gICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmZyb20obmV3IFNldCh2YWxpZENvbmNlcHRzKSksXG4gICAgICB0dXRvcmlhbERvbmU6IEJvb2xlYW4ocmF3LnR1dG9yaWFsRG9uZSksXG4gICAgICBtdXRlZDogQm9vbGVhbihyYXcubXV0ZWQpLFxuICAgICAgc2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuc2NvcmUpID8gTnVtYmVyKHJhdy5zY29yZSkgOiB2YWxpZElkcy5sZW5ndGggKiAxMDAsXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEVuc3VyZSBvZmZsaW5lIGZvbnRzIGFyZSByZWFkeSBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgZm9udCBsb2FkIHJlamVjdGlvbnNcbiAgICB9XG4gIH1cblxuICBjb25zdCBzYXZlRGF0YSA9IGF3YWl0IGh5ZHJhdGVTYXZlKCk7XG4gIGNvbnN0IHNvdW5kID0gbmV3IExhYlNvdW5kc2NhcGUoc2F2ZURhdGEubXV0ZWQpO1xuICB2b2lkIHNvdW5kLnByZWxvYWQoKTtcblxuICBjb25zdCBsYWJTY2VuZSA9IG5ldyBOZWJ1bGFMYWJTY2VuZSgpO1xuICBsZXQgdWk6IExhYlVJIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jYW52YXMtaG9zdCcsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzEyMDgyNCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgcG93ZXJQcmVmZXJlbmNlOiAnZGVmYXVsdCcsXG4gICAgfSxcbiAgICBzY2VuZTogW2xhYlNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIGxhYlNjZW5lLnNldFJlYWR5Q2FsbGJhY2soKCkgPT4ge1xuICAgIGlmICghdWkpIHtcbiAgICAgIHVpID0gbmV3IExhYlVJKGxhYlNjZW5lLCBzb3VuZCwgc2F2ZURhdGEsIHtcbiAgICAgICAgb25TYXZlUmVxdWVzdGVkOiAobmV4dFNhdmUpID0+IHtcbiAgICAgICAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgbmV4dFNhdmUpO1xuICAgICAgICB9LFxuICAgICAgfSk7XG4gICAgfVxuICAgIHVpLmVuYWJsZVN0YXJ0QnV0dG9uKCk7XG4gIH0pO1xuXG4gIC8vIEF1dG8tc2F2ZSBvbiB0YWIgY2xvc2UgLyBwZXJpb2RpYyBjaGVja3BvaW50c1xuICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHNhdmVEYXRhIH0pLCB7XG4gICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgYW5kIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgaWYgKHVpKSByZXR1cm4gdWkuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgc2NyZWVuOiAndGl0bGUnIGFzIGNvbnN0LFxuICAgICAgICBzY29yZTogc2F2ZURhdGEuc2NvcmUsXG4gICAgICAgIGxpdmVzOiA5OSxcbiAgICAgICAgY2F0YWxvZ2VkQ291bnQ6IHNhdmVEYXRhLmNhdGFsb2dlZElkcy5sZW5ndGgsXG4gICAgICAgIHRvdGFsTW9sZWN1bGVzOiAyMSxcbiAgICAgICAgc2VlZGluZ1BlcmNlbnQ6IE1hdGgucm91bmQoKHNhdmVEYXRhLmNhdGFsb2dlZElkcy5sZW5ndGggLyAyMSkgKiAxMDApLFxuICAgICAgICBjdXJyZW50VGllcjogMSxcbiAgICAgICAgY3VycmVudE1vbGVjdWxlSWQ6IG51bGwsXG4gICAgICAgIHNlbGVjdGVkQ2FuZGlkYXRlSWQ6IG51bGwsXG4gICAgICAgIHR1dG9yaWFsQWN0aXZlOiBmYWxzZSxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgcmFuazogJ05lYnVsYSBPYnNlcnZlcicsXG4gICAgICAgICAgY2F0YWxvZ2VkQ291bnQ6IHNhdmVEYXRhLmNhdGFsb2dlZElkcy5sZW5ndGgsXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgbGFiU2NlbmUuc3RlcFNpbShkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGxhYlNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGxhYlNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICB1aT8uc3RhcnRHYW1lKCk7XG4gICAgfSxcbiAgICBzZWxlY3RDYW5kaWRhdGUoaWQ6IHN0cmluZykge1xuICAgICAgdWk/LnNlbGVjdENhbmRpZGF0ZShpZCk7XG4gICAgfSxcbiAgICBzdWJtaXRNYXRjaCgpIHtcbiAgICAgIHJldHVybiB1aSA/IHVpLnN1Ym1pdE1hdGNoKCkgOiBmYWxzZTtcbiAgICB9LFxuICAgIHRyaWdnZXJIaW50KCkge1xuICAgICAgdWk/LnRyaWdnZXJIaW50KCk7XG4gICAgfSxcbiAgICBza2lwVHV0b3JpYWwoKSB7XG4gICAgICB1aT8uZmluaXNoVHV0b3JpYWwoKTtcbiAgICB9LFxuICAgIGRpc21pc3NQb3B1cCgpIHtcbiAgICAgIHVpPy5kaXNtaXNzQ29uY2VwdFBvcHVwKCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBNb2xlY3VsZURlZiB9IGZyb20gJy4uL3R5cGVzJztcblxuZnVuY3Rpb24gbWFrZUhleFJpbmcoY3g6IG51bWJlciwgY3k6IG51bWJlciwgcjogbnVtYmVyKTogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiB7XG4gIGNvbnN0IHB0czogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IFtdO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAvIDMpICogaSAtIE1hdGguUEkgLyA2O1xuICAgIHB0cy5wdXNoKHsgeDogY3ggKyBNYXRoLmNvcyhhKSAqIHIsIHk6IGN5ICsgTWF0aC5zaW4oYSkgKiByIH0pO1xuICB9XG4gIHJldHVybiBwdHM7XG59XG5cbmNvbnN0IGJlbnpSaW5nID0gbWFrZUhleFJpbmcoMCwgMCwgMC41NCk7XG5jb25zdCBuYXBoTGVmdCA9IG1ha2VIZXhSaW5nKC0wLjM2LCAwLCAwLjQyKTtcbmNvbnN0IG5hcGhSaWdodCA9IG1ha2VIZXhSaW5nKDAuMzYsIDAsIDAuNDIpO1xuXG5leHBvcnQgY29uc3QgTU9MRUNVTEVTOiBNb2xlY3VsZURlZltdID0gW1xuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFRJRVIgMTogQ09MRCBDTE9VRCBJQ0UgJiBHQVMgKDggbW9sZWN1bGVzKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2gyJyxcbiAgICBuYW1lOiAnTW9sZWN1bGFyIEh5ZHJvZ2VuJyxcbiAgICBmb3JtdWxhOiAnSFx1MjA4MicsXG4gICAgdGllcjogMSxcbiAgICB0aWVyTGFiZWw6ICdUaWVyIDEgXHUyMDIyIENvbGQgQ2xvdWQgSWNlICYgR2FzJyxcbiAgICBjYXRlZ29yeTogJ1ByaW1vcmRpYWwgR2FzJyxcbiAgICBkaXNrQ29sb3I6ICcjN2RkM2ZjJyxcbiAgICBkaXNrQ29sb3JIZXg6IDB4N2RkM2ZjLFxuICAgIHBlYWtzOiBbXG4gICAgICB7IGZyZXE6IDExMi4wLCBpbnRlbnNpdHk6IDAuOTUsIGxhYmVsOiAnSEQgcHJveHknIH0sXG4gICAgICB7IGZyZXE6IDIyNC4wLCBpbnRlbnNpdHk6IDAuNTgsIGxhYmVsOiAnSGFybW9uaWMnIH0sXG4gICAgICB7IGZyZXE6IDMxOC41LCBpbnRlbnNpdHk6IDAuNDIsIGxhYmVsOiAnUm90YXRpb25hbCcgfSxcbiAgICBdLFxuICAgIGF0b21zOiBbXG4gICAgICB7IHg6IC0wLjQyLCB5OiAwLCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IDAuNDIsIHk6IDAsIGVsOiAnSCcgfSxcbiAgICBdLFxuICAgIGJvbmRzOiBbeyBhOiAwLCBiOiAxLCBvcmRlcjogMSB9XSxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnVGhlIG1vc3QgYWJ1bmRhbnQgbW9sZWN1bGUgaW4gdGhlIGVudGlyZSB1bml2ZXJzZSEgVHdvIGh5ZHJvZ2VuIGF0b21zIG1lZXQgb24gY29sZCBpbnRlcnN0ZWxsYXIgZHVzdCBncmFpbnMgdG8gcGFpciB1cCBpbnRvIEhcdTIwODIuJyxcbiAgICByZWFsV29ybGRMaW5rOlxuICAgICAgJ01vbGVjdWxhciBjbG91ZHMgYXJlIG1vc3RseSBIXHUyMDgyIGdhczsgYXN0cm9ub21lcnMgdHJhY2UgaXQgYWxvbmdzaWRlIGRldXRlcml1bSAoSEQpIGFuZCBDTyB0byB3ZWlnaCBlbnRpcmUgc3RhciBudXJzZXJpZXMuJyxcbiAgICBoaW50Q2x1ZTogJ0xvb2sgZm9yIGEgdGFsbCBwcmltYXJ5IHNwaWtlIG5lYXIgMTEyIEdIeiBwYWlyZWQgd2l0aCBhIHNlY29uZGFyeSBwZWFrIGF0IDIyNCBHSHouJyxcbiAgICB0ZXJtczogWydtb2xlY3VsYXItY2xvdWQnLCAnZHVzdC1ncmFpbicsICdjYXRhbHlzaXMnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnaDJvJyxcbiAgICBuYW1lOiAnV2F0ZXIgSWNlJyxcbiAgICBmb3JtdWxhOiAnSFx1MjA4Mk8nLFxuICAgIHRpZXI6IDEsXG4gICAgdGllckxhYmVsOiAnVGllciAxIFx1MjAyMiBDb2xkIENsb3VkIEljZSAmIEdhcycsXG4gICAgY2F0ZWdvcnk6ICdJY3kgTWFudGxlJyxcbiAgICBkaXNrQ29sb3I6ICcjMzhiZGY4JyxcbiAgICBkaXNrQ29sb3JIZXg6IDB4MzhiZGY4LFxuICAgIHBlYWtzOiBbXG4gICAgICB7IGZyZXE6IDE4My4zLCBpbnRlbnNpdHk6IDEuMCwgbGFiZWw6ICczXHUyMDgxXHUyMDgzXHUyMTkyMlx1MjA4Mlx1MjA4MCcgfSxcbiAgICAgIHsgZnJlcTogMzI1LjEsIGludGVuc2l0eTogMC43OCwgbGFiZWw6ICc1XHUyMDgxXHUyMDg1XHUyMTkyNFx1MjA4Mlx1MjA4MicgfSxcbiAgICAgIHsgZnJlcTogMTM4LjYsIGludGVuc2l0eTogMC4zNSwgbGFiZWw6ICdIXHUyMDgyXHUwMEI5XHUyMDc4TycgfSxcbiAgICBdLFxuICAgIGF0b21zOiBbXG4gICAgICB7IHg6IDAsIHk6IC0wLjIyLCBlbDogJ08nIH0sXG4gICAgICB7IHg6IC0wLjUyLCB5OiAwLjMyLCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IDAuNTIsIHk6IDAuMzIsIGVsOiAnSCcgfSxcbiAgICBdLFxuICAgIGJvbmRzOiBbXG4gICAgICB7IGE6IDAsIGI6IDEsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDAsIGI6IDIsIG9yZGVyOiAxIH0sXG4gICAgXSxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnU3BhY2UgaXMgZnVsbCBvZiBmcm96ZW4gd2F0ZXIhIEh5ZHJvZ2VuIGFuZCBveHlnZW4gYXRvbXMgZnJlZXplIG9udG8gY29zbWljIGR1c3QgZ3JhaW5zLCBmb3JtaW5nIGdsaXN0ZW5pbmcgd2F0ZXItaWNlIGNvYXRzIGxvbmcgYmVmb3JlIEVhcnRoIGV2ZXIgZXhpc3RlZC4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnUmFkaW8gdGVsZXNjb3BlcyBkZXRlY3QgdGhlIGJyaWdodCAxODMuMyBHSHogd2F0ZXIgbGluZSBpbiBzdGFyLWZvcm1pbmcgY2xvdWRzXHUyMDE0cHJvdmluZyBFYXJ0aFx1MjAxOXMgb2NlYW5zIGJlZ2FuIGFzIGludGVyc3RlbGxhciBpY2UuJyxcbiAgICBoaW50Q2x1ZTogJ1dhdGVyIGhhcyBhIGZhbW91cyB0b3dlcmluZyBlbWlzc2lvbiBwZWFrIHJpZ2h0IGF0IDE4My4zIEdIeiBhbmQgYW5vdGhlciBzdHJvbmcgbGluZSBhdCAzMjUuMSBHSHouJyxcbiAgICB0ZXJtczogWydkdXN0LWdyYWluJywgJ3JhZGlvLXNwZWN0cnVtJywgJ3Byb3RvcGxhbmV0YXJ5LWRpc2snXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY28nLFxuICAgIG5hbWU6ICdDYXJib24gTW9ub3hpZGUnLFxuICAgIGZvcm11bGE6ICdDTycsXG4gICAgdGllcjogMSxcbiAgICB0aWVyTGFiZWw6ICdUaWVyIDEgXHUyMDIyIENvbGQgQ2xvdWQgSWNlICYgR2FzJyxcbiAgICBjYXRlZ29yeTogJ0Nsb3VkIFRyYWNlcicsXG4gICAgZGlza0NvbG9yOiAnI2E3OGJmYScsXG4gICAgZGlza0NvbG9ySGV4OiAweGE3OGJmYSxcbiAgICBwZWFrczogW1xuICAgICAgeyBmcmVxOiAxMTUuMywgaW50ZW5zaXR5OiAxLjAsIGxhYmVsOiAnSj0xXHUyMTkyMCcgfSxcbiAgICAgIHsgZnJlcTogMjMwLjUsIGludGVuc2l0eTogMC45MiwgbGFiZWw6ICdKPTJcdTIxOTIxJyB9LFxuICAgICAgeyBmcmVxOiAzNDUuOCwgaW50ZW5zaXR5OiAwLjg0LCBsYWJlbDogJ0o9M1x1MjE5MjInIH0sXG4gICAgXSxcbiAgICBhdG9tczogW1xuICAgICAgeyB4OiAtMC40NCwgeTogMCwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLjQ0LCB5OiAwLCBlbDogJ08nIH0sXG4gICAgXSxcbiAgICBib25kczogW3sgYTogMCwgYjogMSwgb3JkZXI6IDMgfV0sXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ0Egc3VwZXItc3R1cmR5IGNhcmJvbi1veHlnZW4gcGFpciB0aGF0IGdsb3dzIGJyaWdodGx5IGluIG1pbGxpbWV0ZXIgcmFkaW8gd2F2ZXMsIGFjdGluZyBsaWtlIGEgY29zbWljIGxpZ2h0aG91c2UgdGhhdCBtYXBzIGRhcmsgbmVidWxhZS4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnQ09cdTIwMTlzIGV2ZW5seSBzcGFjZWQgbGFkZGVyIG9mIHBlYWtzICgxMTUuMywgMjMwLjUsIDM0NS44IEdIeikgaXMgdGhlICMxIHRvb2wgYXN0cm9jaGVtaXN0cyB1c2UgdG8gbWFwIGdhbGF4aWVzLicsXG4gICAgaGludENsdWU6ICdOb3RpY2UgdGhlIHBlcmZlY3RseSBldmVuIFwibGFkZGVyXCIgb2YgdGhyZWUgdGFsbCBwZWFrcyBhdCAxMTUuMywgMjMwLjUsIGFuZCAzNDUuOCBHSHohJyxcbiAgICB0ZXJtczogWydtaWxsaW1ldGVyLXdhdmUnLCAncm90YXRpb24tZmluZ2VycHJpbnQnLCAncmFkaW8tdGVsZXNjb3BlJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ25oMycsXG4gICAgbmFtZTogJ0FtbW9uaWEnLFxuICAgIGZvcm11bGE6ICdOSFx1MjA4MycsXG4gICAgdGllcjogMSxcbiAgICB0aWVyTGFiZWw6ICdUaWVyIDEgXHUyMDIyIENvbGQgQ2xvdWQgSWNlICYgR2FzJyxcbiAgICBjYXRlZ29yeTogJ05pdHJvZ2VuIEljZScsXG4gICAgZGlza0NvbG9yOiAnIzgxOGNmOCcsXG4gICAgZGlza0NvbG9ySGV4OiAweDgxOGNmOCxcbiAgICBwZWFrczogW1xuICAgICAgeyBmcmVxOiA5NC44LCBpbnRlbnNpdHk6IDAuNjIsIGxhYmVsOiAnTkhcdTIwODJEJyB9LFxuICAgICAgeyBmcmVxOiAxNjIuNCwgaW50ZW5zaXR5OiAwLjk0LCBsYWJlbDogJ0ludmVyc2lvbicgfSxcbiAgICAgIHsgZnJlcTogMjY4LjEsIGludGVuc2l0eTogMC43MiwgbGFiZWw6ICdSb3RhdGlvbmFsJyB9LFxuICAgIF0sXG4gICAgYXRvbXM6IFtcbiAgICAgIHsgeDogMCwgeTogLTAuMjUsIGVsOiAnTicgfSxcbiAgICAgIHsgeDogLTAuNTYsIHk6IDAuMywgZWw6ICdIJyB9LFxuICAgICAgeyB4OiAwLCB5OiAwLjQ1LCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IDAuNTYsIHk6IDAuMywgZWw6ICdIJyB9LFxuICAgIF0sXG4gICAgYm9uZHM6IFtcbiAgICAgIHsgYTogMCwgYjogMSwgb3JkZXI6IDEgfSxcbiAgICAgIHsgYTogMCwgYjogMiwgb3JkZXI6IDEgfSxcbiAgICAgIHsgYTogMCwgYjogMywgb3JkZXI6IDEgfSxcbiAgICBdLFxuICAgIHBsYWluU3VtbWFyeTpcbiAgICAgICdBIHB5cmFtaWQtc2hhcGVkIG5pdHJvZ2VuIG1vbGVjdWxlIHRoYXQgYWN0cyBsaWtlIGEgY29zbWljIHRoZXJtb21ldGVyXHUyMDE0aGVscGluZyBhc3Ryb25vbWVycyBtZWFzdXJlIGhvdyBmcmVlemluZyBjb2xkIGEgZGFyayBjbG91ZCBjb3JlIGlzLicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdBbW1vbmlhIHN1cHBsaWVzIHRoZSBuaXRyb2dlbiBhdG9tcyBuZWVkZWQgdG8gYnVpbGQgYW1pbm8gYWNpZHMgYW5kIEROQSBiYXNlcyBsYXRlciBpbiBjb3NtaWMgY2hlbWlzdHJ5LicsXG4gICAgaGludENsdWU6ICdMb29rIGZvciBhIHN0cm9uZyBjZW50cmFsIHBlYWsgbmVhciAxNjIuNCBHSHogZmxhbmtlZCBieSBsaW5lcyBhdCA5NC44IGFuZCAyNjguMSBHSHouJyxcbiAgICB0ZXJtczogWydhc3Ryb2NoZW1pc3QnLCAnbW9sZWN1bGFyLWNsb3VkJywgJ2FtaW5vLWFjaWQnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2g0JyxcbiAgICBuYW1lOiAnTWV0aGFuZScsXG4gICAgZm9ybXVsYTogJ0NIXHUyMDg0JyxcbiAgICB0aWVyOiAxLFxuICAgIHRpZXJMYWJlbDogJ1RpZXIgMSBcdTIwMjIgQ29sZCBDbG91ZCBJY2UgJiBHYXMnLFxuICAgIGNhdGVnb3J5OiAnU2ltcGxlIEh5ZHJvY2FyYm9uJyxcbiAgICBkaXNrQ29sb3I6ICcjNWVlYWQ0JyxcbiAgICBkaXNrQ29sb3JIZXg6IDB4NWVlYWQ0LFxuICAgIHBlYWtzOiBbXG4gICAgICB7IGZyZXE6IDEyOC40LCBpbnRlbnNpdHk6IDAuNTYsIGxhYmVsOiAnQ0hcdTIwODNEJyB9LFxuICAgICAgeyBmcmVxOiAyMzIuNiwgaW50ZW5zaXR5OiAwLjk2LCBsYWJlbDogJ0o9MVx1MjE5MjAnIH0sXG4gICAgICB7IGZyZXE6IDMwNC4yLCBpbnRlbnNpdHk6IDAuNjQsIGxhYmVsOiAnT3ZlcnRvbmVzJyB9LFxuICAgIF0sXG4gICAgYXRvbXM6IFtcbiAgICAgIHsgeDogMCwgeTogMCwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLCB5OiAtMC42MiwgZWw6ICdIJyB9LFxuICAgICAgeyB4OiAwLCB5OiAwLjYyLCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IC0wLjYyLCB5OiAwLCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IDAuNjIsIHk6IDAsIGVsOiAnSCcgfSxcbiAgICBdLFxuICAgIGJvbmRzOiBbXG4gICAgICB7IGE6IDAsIGI6IDEsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDAsIGI6IDIsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDAsIGI6IDMsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDAsIGI6IDQsIG9yZGVyOiAxIH0sXG4gICAgXSxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnVGhlIHNpbXBsZXN0IGh5ZHJvY2FyYm9uXHUyMDE0b25lIGNhcmJvbiBhdG9tIGhvbGRpbmcgaGFuZHMgd2l0aCBmb3VyIGh5ZHJvZ2Vucy4gSXQgZnJlZXplcyBpbnRvIGljeSBjcnVzdHMgb24gZHVzdCBncmFpbnMgYW5kIGRpc3RhbnQgbW9vbnMgbGlrZSBUaXRhbi4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnQmVjYXVzZSBzeW1tZXRyaWMgQ0hcdTIwODQgaXMgcmFkaW8tcXVpZXQsIGFzdHJvY2hlbWlzdHMgZGV0ZWN0IGl0cyBzbGlnaHRseSBoZWF2aWVyIHR3aW4gQ0hcdTIwODNEIGF0IDIzMi42IEdIeiEnLFxuICAgIGhpbnRDbHVlOiAnV2F0Y2ggZm9yIHRoZSB0YWxsZXN0IHBlYWsgcmlnaHQgYXQgMjMyLjYgR0h6IHdpdGggYSBzbWFsbGVyIGxpbmUgbmVhciAxMjguNCBHSHouJyxcbiAgICB0ZXJtczogWydvcmdhbmljLW1vbGVjdWxlJywgJ2R1c3QtZ3JhaW4nLCAncmFkaW8tc3BlY3RydW0nXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnaDJjbycsXG4gICAgbmFtZTogJ0Zvcm1hbGRlaHlkZScsXG4gICAgZm9ybXVsYTogJ0hcdTIwODJDTycsXG4gICAgdGllcjogMSxcbiAgICB0aWVyTGFiZWw6ICdUaWVyIDEgXHUyMDIyIENvbGQgQ2xvdWQgSWNlICYgR2FzJyxcbiAgICBjYXRlZ29yeTogJ0NhdGFseXplZCBPcmdhbmljJyxcbiAgICBkaXNrQ29sb3I6ICcjYzA4NGZjJyxcbiAgICBkaXNrQ29sb3JIZXg6IDB4YzA4NGZjLFxuICAgIHBlYWtzOiBbXG4gICAgICB7IGZyZXE6IDE0MC44LCBpbnRlbnNpdHk6IDAuOTIsIGxhYmVsOiAnMlx1MjA4MVx1MjA4Mlx1MjE5MjFcdTIwODFcdTIwODEnIH0sXG4gICAgICB7IGZyZXE6IDIxOC4yLCBpbnRlbnNpdHk6IDEuMCwgbGFiZWw6ICczXHUyMDgwXHUyMDgzXHUyMTkyMlx1MjA4MFx1MjA4MicgfSxcbiAgICAgIHsgZnJlcTogMjkwLjYsIGludGVuc2l0eTogMC43NiwgbGFiZWw6ICc0XHUyMDgwXHUyMDg0XHUyMTkyM1x1MjA4MFx1MjA4MycgfSxcbiAgICBdLFxuICAgIGF0b21zOiBbXG4gICAgICB7IHg6IC0wLjEsIHk6IDAsIGVsOiAnQycgfSxcbiAgICAgIHsgeDogMC41NiwgeTogMCwgZWw6ICdPJyB9LFxuICAgICAgeyB4OiAtMC41OCwgeTogLTAuNDUsIGVsOiAnSCcgfSxcbiAgICAgIHsgeDogLTAuNTgsIHk6IDAuNDUsIGVsOiAnSCcgfSxcbiAgICBdLFxuICAgIGJvbmRzOiBbXG4gICAgICB7IGE6IDAsIGI6IDEsIG9yZGVyOiAyIH0sXG4gICAgICB7IGE6IDAsIGI6IDIsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDAsIGI6IDMsIG9yZGVyOiAxIH0sXG4gICAgXSxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnQnVpbHQgcmlnaHQgb24gaWN5IGR1c3QgZ3JhaW5zIHdoZW4gdHdvIGh5ZHJvZ2VuIGF0b21zIGF0dGFjaCB0byBjYXJib24gbW9ub3hpZGUhIEZvcm1hbGRlaHlkZSBpcyBhIGNydWNpYWwgc3RlcHBpbmcgc3RvbmUgdG93YXJkIHNwYWNlIHN1Z2Fycy4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnRm9ybWFsZGVoeWRlIHdhcyB0aGUgdmVyeSBmaXJzdCBtdWx0aS1hdG9tIG9yZ2FuaWMgbW9sZWN1bGUgZXZlciBkaXNjb3ZlcmVkIGluIGludGVyc3RlbGxhciBzcGFjZSAoMTk2OSkuJyxcbiAgICBoaW50Q2x1ZTogJ0xvb2sgZm9yIHRocmVlIHN0ZXBwZWQgcGVha3MgYXQgMTQwLjgsIDIxOC4yICh0YWxsZXN0KSwgYW5kIDI5MC42IEdIei4nLFxuICAgIHRlcm1zOiBbJ2NhdGFseXNpcycsICdkdXN0LWdyYWluJywgJ29yZ2FuaWMtbW9sZWN1bGUnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2gzb2gnLFxuICAgIG5hbWU6ICdNZXRoYW5vbCcsXG4gICAgZm9ybXVsYTogJ0NIXHUyMDgzT0gnLFxuICAgIHRpZXI6IDEsXG4gICAgdGllckxhYmVsOiAnVGllciAxIFx1MjAyMiBDb2xkIENsb3VkIEljZSAmIEdhcycsXG4gICAgY2F0ZWdvcnk6ICdJbnRlcnN0ZWxsYXIgQWxjb2hvbCcsXG4gICAgZGlza0NvbG9yOiAnI2Y0NzJiNicsXG4gICAgZGlza0NvbG9ySGV4OiAweGY0NzJiNixcbiAgICBwZWFrczogW1xuICAgICAgeyBmcmVxOiA5Ni43LCBpbnRlbnNpdHk6IDAuODgsIGxhYmVsOiAnMlx1MjA5Nlx1MjE5MjFcdTIwOTYnIH0sXG4gICAgICB7IGZyZXE6IDE1Ny4yLCBpbnRlbnNpdHk6IDAuNzIsIGxhYmVsOiAnSlx1MjA4MFx1MjE5MkpcdTIwOEJcdTIwODEnIH0sXG4gICAgICB7IGZyZXE6IDI0MS44LCBpbnRlbnNpdHk6IDEuMCwgbGFiZWw6ICc1XHUyMDk2XHUyMTkyNFx1MjA5NicgfSxcbiAgICAgIHsgZnJlcTogMzM4LjQsIGludGVuc2l0eTogMC44MiwgbGFiZWw6ICc3XHUyMDk2XHUyMTkyNlx1MjA5NicgfSxcbiAgICBdLFxuICAgIGF0b21zOiBbXG4gICAgICB7IHg6IC0wLjMyLCB5OiAwLCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuMzQsIHk6IDAsIGVsOiAnTycgfSxcbiAgICAgIHsgeDogMC43MiwgeTogLTAuMzYsIGVsOiAnSCcgfSxcbiAgICAgIHsgeDogLTAuNjgsIHk6IC0wLjQ0LCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IC0wLjY4LCB5OiAwLjQ0LCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IC0wLjMyLCB5OiAwLjU2LCBlbDogJ0gnIH0sXG4gICAgXSxcbiAgICBib25kczogW1xuICAgICAgeyBhOiAwLCBiOiAxLCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAxLCBiOiAyLCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAwLCBiOiAzLCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAwLCBiOiA0LCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAwLCBiOiA1LCBvcmRlcjogMSB9LFxuICAgIF0sXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ0FkZGluZyB0d28gbW9yZSBoeWRyb2dlbnMgdG8gZm9ybWFsZGVoeWRlIG9uIGEgY29sZCBkdXN0IGdyYWluIGNyZWF0ZXMgbWV0aGFub2xcdTIwMTRhIGNvc21pYyBhbGNvaG9sIHRoYXQgZnVlbHMgY29tcGxleCBvcmdhbmljIGNoZW1pc3RyeS4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnTWV0aGFub2wgcHJvZHVjZXMgcmljaCBcImZvcmVzdHNcIiBvZiByYWRpbyBsaW5lcyBhcm91bmQgOTYuNyBhbmQgMjQxLjggR0h6IGluc2lkZSBiYWJ5IHN0YXIgbnVyc2VyaWVzLicsXG4gICAgaGludENsdWU6ICdNZXRoYW5vbCBoYXMgZm91ciBkaXN0aW5jdCBwZWFrcywgc3RhcnRpbmcgYXQgOTYuNyBHSHogYW5kIHBlYWtpbmcgc3Ryb25nZXN0IGF0IDI0MS44IEdIei4nLFxuICAgIHRlcm1zOiBbJ2NhdGFseXNpcycsICdvcmdhbmljLW1vbGVjdWxlJywgJ3JhZGlvLXNwZWN0cnVtJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2hjbicsXG4gICAgbmFtZTogJ0h5ZHJvZ2VuIEN5YW5pZGUnLFxuICAgIGZvcm11bGE6ICdIQ04nLFxuICAgIHRpZXI6IDEsXG4gICAgdGllckxhYmVsOiAnVGllciAxIFx1MjAyMiBDb2xkIENsb3VkIEljZSAmIEdhcycsXG4gICAgY2F0ZWdvcnk6ICdQcmViaW90aWMgTGlua2VyJyxcbiAgICBkaXNrQ29sb3I6ICcjZmJiZjI0JyxcbiAgICBkaXNrQ29sb3JIZXg6IDB4ZmJiZjI0LFxuICAgIHBlYWtzOiBbXG4gICAgICB7IGZyZXE6IDg4LjYsIGludGVuc2l0eTogMS4wLCBsYWJlbDogJ0o9MVx1MjE5MjAnIH0sXG4gICAgICB7IGZyZXE6IDE3Ny4zLCBpbnRlbnNpdHk6IDAuOSwgbGFiZWw6ICdKPTJcdTIxOTIxJyB9LFxuICAgICAgeyBmcmVxOiAyNjUuOSwgaW50ZW5zaXR5OiAwLjg1LCBsYWJlbDogJ0o9M1x1MjE5MjInIH0sXG4gICAgXSxcbiAgICBhdG9tczogW1xuICAgICAgeyB4OiAtMC42NiwgeTogMCwgZWw6ICdIJyB9LFxuICAgICAgeyB4OiAtMC4wNSwgeTogMCwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLjYyLCB5OiAwLCBlbDogJ04nIH0sXG4gICAgXSxcbiAgICBib25kczogW1xuICAgICAgeyBhOiAwLCBiOiAxLCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAxLCBiOiAyLCBvcmRlcjogMyB9LFxuICAgIF0sXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ1Rob3VnaCB0b3hpYyB0byBicmVhdGhlIG9uIEVhcnRoLCBpbiBmcmVlemluZyBzcGFjZSBIQ04gaXMgYSBWSVAhIEl0cyBjYXJib24tbml0cm9nZW4gdHJpcGxlIGJvbmQgaGVscHMgYXNzZW1ibGUgYW1pbm8gYWNpZHMgYW5kIEROQSBsZXR0ZXJzLicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdBTE1BIG1hcHBlZCBodWdlIHJpbmdzIG9mIEhDTiBhdCA4OC42IGFuZCAyNjUuOSBHSHogaW5zaWRlIHlvdW5nIHBsYW5ldC1mb3JtaW5nIGRpc2tzLicsXG4gICAgaGludENsdWU6ICdMb29rIGZvciBhIGJyaWdodCBsb3ctZnJlcXVlbmN5IHBlYWsgYXQgODguNiBHSHogdGhhdCBkb3VibGVzIHRvIDE3Ny4zIGFuZCB0cmlwbGVzIHRvIDI2NS45IEdIei4nLFxuICAgIHRlcm1zOiBbJ3ByZWJpb3RpYycsICdwcm90b3BsYW5ldGFyeS1kaXNrJywgJ3JhZGlvLXRlbGVzY29wZSddLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gVElFUiAyOiBDT01QTEVYIE9SR0FOSUNTICYgUE9MWUNZQ0xJQyBBUk9NQVRJQ1MgKDcgbW9sZWN1bGVzKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2V0aGFub2wnLFxuICAgIG5hbWU6ICdFdGhhbm9sJyxcbiAgICBmb3JtdWxhOiAnQ1x1MjA4MkhcdTIwODVPSCcsXG4gICAgdGllcjogMixcbiAgICB0aWVyTGFiZWw6ICdUaWVyIDIgXHUyMDIyIENvbXBsZXggT3JnYW5pY3MgJiBQQUhzJyxcbiAgICBjYXRlZ29yeTogJ0NvbXBsZXggQWxjb2hvbCcsXG4gICAgZGlza0NvbG9yOiAnIzM0ZDM5OScsXG4gICAgZGlza0NvbG9ySGV4OiAweDM0ZDM5OSxcbiAgICBwZWFrczogW1xuICAgICAgeyBmcmVxOiAxMDQuOCwgaW50ZW5zaXR5OiAwLjcyLCBsYWJlbDogJzVcdTIwODFcdTIwODVcdTIxOTI0XHUyMDgwXHUyMDg0JyB9LFxuICAgICAgeyBmcmVxOiAxOTUuNCwgaW50ZW5zaXR5OiAwLjk2LCBsYWJlbDogJzExXHUyMDgyXHUyMDg5XHUyMTkyMTBcdTIwODFcdTIwODknIH0sXG4gICAgICB7IGZyZXE6IDI3NC42LCBpbnRlbnNpdHk6IDAuODQsIGxhYmVsOiAnMTVcdTIwODNcdTIwODFcdTIwODJcdTIxOTIxNFx1MjA4Mlx1MjA4MVx1MjA4MicgfSxcbiAgICAgIHsgZnJlcTogMzMxLjIsIGludGVuc2l0eTogMC42MiwgbGFiZWw6ICcxOVx1MjA4MVx1MjA4MVx1MjA4OFx1MjE5MjE4XHUyMDgwXHUyMDgxXHUyMDg4JyB9LFxuICAgIF0sXG4gICAgYXRvbXM6IFtcbiAgICAgIHsgeDogLTAuNTgsIHk6IDAuMTIsIGVsOiAnQycgfSxcbiAgICAgIHsgeDogMC4wNCwgeTogLTAuMTQsIGVsOiAnQycgfSxcbiAgICAgIHsgeDogMC42LCB5OiAwLjE0LCBlbDogJ08nIH0sXG4gICAgICB7IHg6IDAuODQsIHk6IC0wLjIyLCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IC0wLjg0LCB5OiAtMC4yNCwgZWw6ICdIJyB9LFxuICAgICAgeyB4OiAtMC42MiwgeTogMC41NiwgZWw6ICdIJyB9LFxuICAgICAgeyB4OiAwLjA0LCB5OiAtMC41OCwgZWw6ICdIJyB9LFxuICAgIF0sXG4gICAgYm9uZHM6IFtcbiAgICAgIHsgYTogMCwgYjogMSwgb3JkZXI6IDEgfSxcbiAgICAgIHsgYTogMSwgYjogMiwgb3JkZXI6IDEgfSxcbiAgICAgIHsgYTogMiwgYjogMywgb3JkZXI6IDEgfSxcbiAgICAgIHsgYTogMCwgYjogNCwgb3JkZXI6IDEgfSxcbiAgICAgIHsgYTogMCwgYjogNSwgb3JkZXI6IDEgfSxcbiAgICAgIHsgYTogMSwgYjogNiwgb3JkZXI6IDEgfSxcbiAgICBdLFxuICAgIHBsYWluU3VtbWFyeTpcbiAgICAgICdHaWFudCBjbG91ZHMgbmVhciB0aGUgY2VudGVyIG9mIG91ciBNaWxreSBXYXkgaG9sZCBlbm91Z2ggZXRoYW5vbCB0byBmaWxsIHRyaWxsaW9ucyBvZiBvY2VhbnNcdTIwMTRhbGwgYnJld2VkIG5hdHVyYWxseSBieSBjb3NtaWMgY2hlbWlzdHJ5IScsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdBc3Ryb25vbWVycyBzcG90dGVkIGh1Z2UgY2xvdWRzIG9mIGV0aGFub2wgaW4gU2FnaXR0YXJpdXMgQjIsIGEgbWFzc2l2ZSBzdGFyLWZvcm1pbmcgbmVidWxhIG5lYXIgdGhlIGdhbGFjdGljIGNvcmUuJyxcbiAgICBoaW50Q2x1ZTogJ0NoZWNrIGZvciBhIHRhbGwgc3Bpa2UgbmVhciAxOTUuNCBHSHogcGFpcmVkIHdpdGggcGVha3MgYXQgMTA0LjggYW5kIDI3NC42IEdIei4nLFxuICAgIHRlcm1zOiBbJ29yZ2FuaWMtbW9sZWN1bGUnLCAnbW9sZWN1bGFyLWNsb3VkJywgJ2FzdHJvY2hlbWlzdCddLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhY2V0aWMtYWNpZCcsXG4gICAgbmFtZTogJ0FjZXRpYyBBY2lkJyxcbiAgICBmb3JtdWxhOiAnQ0hcdTIwODNDT09IJyxcbiAgICB0aWVyOiAyLFxuICAgIHRpZXJMYWJlbDogJ1RpZXIgMiBcdTIwMjIgQ29tcGxleCBPcmdhbmljcyAmIFBBSHMnLFxuICAgIGNhdGVnb3J5OiAnQ2FyYm94eWxpYyBBY2lkJyxcbiAgICBkaXNrQ29sb3I6ICcjZmI3MTg1JyxcbiAgICBkaXNrQ29sb3JIZXg6IDB4ZmI3MTg1LFxuICAgIHBlYWtzOiBbXG4gICAgICB7IGZyZXE6IDkwLjIsIGludGVuc2l0eTogMC42OCwgbGFiZWw6ICc4XHUyMDgwXHUyMDg4XHUyMTkyN1x1MjA4MFx1MjA4NycgfSxcbiAgICAgIHsgZnJlcTogMTQ4LjksIGludGVuc2l0eTogMC45LCBsYWJlbDogJzEzXHUyMDgxXHUyMDgxXHUyMDgyXHUyMTkyMTJcdTIwODFcdTIwODFcdTIwODEnIH0sXG4gICAgICB7IGZyZXE6IDIyNi40LCBpbnRlbnNpdHk6IDEuMCwgbGFiZWw6ICcyMFx1MjA4MFx1MjA4Mlx1MjA4MFx1MjE5MjE5XHUyMDgwXHUyMDgxXHUyMDg5JyB9LFxuICAgICAgeyBmcmVxOiAzMTIuMCwgaW50ZW5zaXR5OiAwLjU4LCBsYWJlbDogJzI3XHUyMDgyXHUyMDgyXHUyMDg1XHUyMTkyMjZcdTIwODJcdTIwODJcdTIwODQnIH0sXG4gICAgXSxcbiAgICBhdG9tczogW1xuICAgICAgeyB4OiAtMC41OCwgeTogMC4wOCwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLjA4LCB5OiAwLjA4LCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuNDIsIHk6IC0wLjQ2LCBlbDogJ08nIH0sXG4gICAgICB7IHg6IDAuNTgsIHk6IDAuNDIsIGVsOiAnTycgfSxcbiAgICAgIHsgeDogMC44OCwgeTogMC4yMiwgZWw6ICdIJyB9LFxuICAgICAgeyB4OiAtMC44NCwgeTogLTAuMzIsIGVsOiAnSCcgfSxcbiAgICAgIHsgeDogLTAuNjgsIHk6IDAuNTIsIGVsOiAnSCcgfSxcbiAgICBdLFxuICAgIGJvbmRzOiBbXG4gICAgICB7IGE6IDAsIGI6IDEsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDEsIGI6IDIsIG9yZGVyOiAyIH0sXG4gICAgICB7IGE6IDEsIGI6IDMsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDMsIGI6IDQsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDAsIGI6IDUsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDAsIGI6IDYsIG9yZGVyOiAxIH0sXG4gICAgXSxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnVGhlIHNhbWUgdGFuZ3kgbW9sZWN1bGUgdGhhdCBnaXZlcyB2aW5lZ2FyIGl0cyB6aW5nIG9uIEVhcnRoISBJbiBzcGFjZSwgaXQgc2hhcmVzIHRoZSBleGFjdCBjYXJib3h5bCB0YWlsIGZvdW5kIGluIGV2ZXJ5IGFtaW5vIGFjaWQuJyxcbiAgICByZWFsV29ybGRMaW5rOlxuICAgICAgJ0FjZXRpYyBhY2lkIGlzIG9ubHkgb25lIG5pdHJvZ2VuLWdyb3VwIGF3YXkgZnJvbSBnbHljaW5lLCBtYWtpbmcgaXQgYSBwcml6ZWQgdGFyZ2V0IGZvciBhc3Ryb2NoZW1pc3RzLicsXG4gICAgaGludENsdWU6ICdMb29rIGZvciBhIHNoYXJwIG1haW4gcGVhayBhdCAyMjYuNCBHSHogd2l0aCBhIHN0cm9uZyBwYXJ0bmVyIGF0IDE0OC45IEdIei4nLFxuICAgIHRlcm1zOiBbJ29yZ2FuaWMtbW9sZWN1bGUnLCAnYW1pbm8tYWNpZCcsICdwcmViaW90aWMnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ2x5Y29sYWxkZWh5ZGUnLFxuICAgIG5hbWU6ICdHbHljb2xhbGRlaHlkZScsXG4gICAgZm9ybXVsYTogJ0NIXHUyMDgyT0hDSE8nLFxuICAgIHRpZXI6IDIsXG4gICAgdGllckxhYmVsOiAnVGllciAyIFx1MjAyMiBDb21wbGV4IE9yZ2FuaWNzICYgUEFIcycsXG4gICAgY2F0ZWdvcnk6ICdTcGFjZSBTdWdhcicsXG4gICAgZGlza0NvbG9yOiAnI2Y5YThkNCcsXG4gICAgZGlza0NvbG9ySGV4OiAweGY5YThkNCxcbiAgICBwZWFrczogW1xuICAgICAgeyBmcmVxOiAxMTguNCwgaW50ZW5zaXR5OiAwLjc0LCBsYWJlbDogJzExXHUyMDgyXHUyMDg5XHUyMTkyMTBcdTIwODFcdTIwODFcdTIwODAnIH0sXG4gICAgICB7IGZyZXE6IDIwNy44LCBpbnRlbnNpdHk6IDAuODYsIGxhYmVsOiAnMTlcdTIwODNcdTIwODFcdTIwODZcdTIxOTIxOFx1MjA4Mlx1MjA4MVx1MjA4NycgfSxcbiAgICAgIHsgZnJlcTogMjU2LjMsIGludGVuc2l0eTogMS4wLCBsYWJlbDogJzI0XHUyMDgxXHUyMDgyXHUyMDgzXHUyMTkyMjNcdTIwODJcdTIwODJcdTIwODInIH0sXG4gICAgICB7IGZyZXE6IDM0MS45LCBpbnRlbnNpdHk6IDAuNzgsIGxhYmVsOiAnMzFcdTIwODJcdTIwODJcdTIwODlcdTIxOTIzMFx1MjA4MVx1MjA4M1x1MjA4MCcgfSxcbiAgICBdLFxuICAgIGF0b21zOiBbXG4gICAgICB7IHg6IC0wLjYyLCB5OiAwLjIyLCBlbDogJ08nIH0sXG4gICAgICB7IHg6IC0wLjE4LCB5OiAtMC4xNiwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLjM0LCB5OiAwLjE2LCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuNzYsIHk6IC0wLjIyLCBlbDogJ08nIH0sXG4gICAgICB7IHg6IC0wLjg0LCB5OiAtMC4xNCwgZWw6ICdIJyB9LFxuICAgICAgeyB4OiAtMC4xOCwgeTogLTAuNiwgZWw6ICdIJyB9LFxuICAgICAgeyB4OiAwLjM2LCB5OiAwLjYsIGVsOiAnSCcgfSxcbiAgICBdLFxuICAgIGJvbmRzOiBbXG4gICAgICB7IGE6IDAsIGI6IDEsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDEsIGI6IDIsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDIsIGI6IDMsIG9yZGVyOiAyIH0sXG4gICAgICB7IGE6IDAsIGI6IDQsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDEsIGI6IDUsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDIsIGI6IDYsIG9yZGVyOiAxIH0sXG4gICAgXSxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnQSBnZW51aW5lIHNwYWNlIHN1Z2FyISBHbHljb2xhbGRlaHlkZSBpcyB0aGUgc2ltcGxlc3Qgc3VnYXItcmVsYXRlZCBtb2xlY3VsZSBhbmQgY2FuIHJlYWN0IHdpdGggb3RoZXIgc3VnYXJzIHRvIGhlbHAgYnVpbGQgcmlib3NlXHUyMDE0dGhlIGJhY2tib25lIG9mIFJOQS4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnQUxNQSBkaXNjb3ZlcmVkIGdseWNvbGFsZGVoeWRlIGZhbGxpbmcgaW53YXJkIHRvd2FyZCBhIFN1bi1saWtlIGJhYnkgc3RhciAoSVJBUyAxNjI5My0yNDIyKSByaWdodCB3aGVyZSBwbGFuZXRzIGZvcm0uJyxcbiAgICBoaW50Q2x1ZTogJ1Nwb3QgdGhlIHRvd2VyaW5nIHN1Z2FyIHBlYWsgYXQgMjU2LjMgR0h6IHdpdGggY29tcGFuaW9uIHBlYWtzIGF0IDIwNy44IGFuZCAzNDEuOSBHSHouJyxcbiAgICB0ZXJtczogWydvcmdhbmljLW1vbGVjdWxlJywgJ3ByZWJpb3RpYycsICdwcm90b3BsYW5ldGFyeS1kaXNrJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2JlbnplbmUnLFxuICAgIG5hbWU6ICdCZW56ZW5lJyxcbiAgICBmb3JtdWxhOiAnQ1x1MjA4NkhcdTIwODYnLFxuICAgIHRpZXI6IDIsXG4gICAgdGllckxhYmVsOiAnVGllciAyIFx1MjAyMiBDb21wbGV4IE9yZ2FuaWNzICYgUEFIcycsXG4gICAgY2F0ZWdvcnk6ICdBcm9tYXRpYyBSaW5nJyxcbiAgICBkaXNrQ29sb3I6ICcjMjJkM2VlJyxcbiAgICBkaXNrQ29sb3JIZXg6IDB4MjJkM2VlLFxuICAgIHBlYWtzOiBbXG4gICAgICB7IGZyZXE6IDEzMi43LCBpbnRlbnNpdHk6IDAuODUsIGxhYmVsOiAnQ1x1MjA4NkhcdTIwODVDTicgfSxcbiAgICAgIHsgZnJlcTogMjExLjUsIGludGVuc2l0eTogMC45OCwgbGFiZWw6ICdSaW5nIE1vZGUnIH0sXG4gICAgICB7IGZyZXE6IDI5OC40LCBpbnRlbnNpdHk6IDAuNjYsIGxhYmVsOiAnSGFybW9uaWMnIH0sXG4gICAgXSxcbiAgICBhdG9tczogYmVuelJpbmcubWFwKChwKSA9PiAoeyB4OiBwLngsIHk6IHAueSwgZWw6ICdDJyBhcyBjb25zdCB9KSksXG4gICAgYm9uZHM6IFtcbiAgICAgIHsgYTogMCwgYjogMSwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogMSwgYjogMiwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogMiwgYjogMywgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogMywgYjogNCwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogNCwgYjogNSwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogNSwgYjogMCwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICBdLFxuICAgIHBsYWluU3VtbWFyeTpcbiAgICAgICdBIHNsZWVrIGhleGFnb25hbCByaW5nIG9mIHNpeCBjYXJib24gYXRvbXMhIEJlbnplbmUgaXMgdGhlIGZvdW5kYXRpb25hbCBicmljayB0aGF0IHNuYXBzIHRvZ2V0aGVyIHRvIGJ1aWxkIGdpYW50IGhvbmV5Y29tYiBQQUhzIGFjcm9zcyB0aGUgY29zbW9zLicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdBc3Ryb2NoZW1pc3RzIHRyYWNlIGJlbnplbmUgaW4gY29sZCBjbG91ZHMgdmlhIGl0cyByYWRpby1icmlnaHQgY291c2luIGJlbnpvbml0cmlsZSAoQ1x1MjA4NkhcdTIwODVDTikuJyxcbiAgICBoaW50Q2x1ZTogJ0xvb2sgZm9yIGEgY2xlYW4gdGhyZWUtcGVhayBhcm9tYXRpYyBwYXR0ZXJuIGNlbnRlcmVkIG9uIDIxMS41IEdIeiAod2l0aCAxMzIuNyBhbmQgMjk4LjQgR0h6KS4nLFxuICAgIHRlcm1zOiBbJ3BhaCcsICdvcmdhbmljLW1vbGVjdWxlJywgJ3JvdGF0aW9uLWZpbmdlcnByaW50J10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ25hcGh0aGFsZW5lJyxcbiAgICBuYW1lOiAnTmFwaHRoYWxlbmUnLFxuICAgIGZvcm11bGE6ICdDXHUyMDgxXHUyMDgwSFx1MjA4OCcsXG4gICAgdGllcjogMixcbiAgICB0aWVyTGFiZWw6ICdUaWVyIDIgXHUyMDIyIENvbXBsZXggT3JnYW5pY3MgJiBQQUhzJyxcbiAgICBjYXRlZ29yeTogJ0RvdWJsZS1SaW5nIFBBSCcsXG4gICAgZGlza0NvbG9yOiAnIzM4YmRmOCcsXG4gICAgZGlza0NvbG9ySGV4OiAweDM4YmRmOCxcbiAgICBwZWFrczogW1xuICAgICAgeyBmcmVxOiA5OC40LCBpbnRlbnNpdHk6IDAuODIsIGxhYmVsOiAnMS1DTk4nIH0sXG4gICAgICB7IGZyZXE6IDE2OC45LCBpbnRlbnNpdHk6IDAuOTYsIGxhYmVsOiAnUmluZyBKLWJhbmQnIH0sXG4gICAgICB7IGZyZXE6IDI0OS4yLCBpbnRlbnNpdHk6IDAuNzQsIGxhYmVsOiAnMi1DTk4nIH0sXG4gICAgICB7IGZyZXE6IDMxOC4wLCBpbnRlbnNpdHk6IDAuNTIsIGxhYmVsOiAnVXBwZXInIH0sXG4gICAgXSxcbiAgICBhdG9tczogW1xuICAgICAgLi4ubmFwaExlZnQubWFwKChwKSA9PiAoeyB4OiBwLngsIHk6IHAueSwgZWw6ICdDJyBhcyBjb25zdCB9KSksXG4gICAgICB7IHg6IG5hcGhSaWdodFswXS54LCB5OiBuYXBoUmlnaHRbMF0ueSwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiBuYXBoUmlnaHRbMV0ueCwgeTogbmFwaFJpZ2h0WzFdLnksIGVsOiAnQycgfSxcbiAgICAgIHsgeDogbmFwaFJpZ2h0WzRdLngsIHk6IG5hcGhSaWdodFs0XS55LCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IG5hcGhSaWdodFs1XS54LCB5OiBuYXBoUmlnaHRbNV0ueSwgZWw6ICdDJyB9LFxuICAgIF0sXG4gICAgYm9uZHM6IFtcbiAgICAgIHsgYTogMCwgYjogMSwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogMSwgYjogMiwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogMiwgYjogMywgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogMywgYjogNCwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogNCwgYjogNSwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogNSwgYjogMCwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogMCwgYjogOSwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogOSwgYjogNiwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogNiwgYjogNywgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogNywgYjogOCwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICAgIHsgYTogOCwgYjogMSwgYXJvbWF0aWM6IHRydWUgfSxcbiAgICBdLFxuICAgIHBsYWluU3VtbWFyeTpcbiAgICAgICdUd28gYmVuemVuZSByaW5ncyBmdXNlZCBzaWRlIGJ5IHNpZGUhIE5hcGh0aGFsZW5lIGlzIHRoZSBzbWFsbGVzdCBQb2x5Y3ljbGljIEFyb21hdGljIEh5ZHJvY2FyYm9uIChQQUgpIGV2ZXIgY29uZmlybWVkIGluIGEgY29sZCBtb2xlY3VsYXIgY2xvdWQuJyxcbiAgICByZWFsV29ybGRMaW5rOlxuICAgICAgJ0RldGVjdGVkIGluIHRoZSBUYXVydXMgTW9sZWN1bGFyIENsb3VkIChUTUMtMSkgYnkgdGhlIEdyZWVuIEJhbmsgVGVsZXNjb3BlXHUyMDE0cHJvdmluZyBjb21wbGV4IGNhcmJvbiByaW5ncyBncm93IGV2ZW4gaW4gZnJlZXppbmcgZGFya25lc3MuJyxcbiAgICBoaW50Q2x1ZTogJ0xvb2sgZm9yIGEgZG9taW5hbnQgcGVhayBhdCAxNjguOSBHSHogd2l0aCBjb21wYW5pb24gbGluZXMgYXQgOTguNCBhbmQgMjQ5LjIgR0h6LicsXG4gICAgdGVybXM6IFsncGFoJywgJ21vbGVjdWxhci1jbG91ZCcsICdyYWRpby10ZWxlc2NvcGUnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAncHlyZW5lJyxcbiAgICBuYW1lOiAnUHlyZW5lIChQQUgpJyxcbiAgICBmb3JtdWxhOiAnQ1x1MjA4MVx1MjA4NkhcdTIwODFcdTIwODAnLFxuICAgIHRpZXI6IDIsXG4gICAgdGllckxhYmVsOiAnVGllciAyIFx1MjAyMiBDb21wbGV4IE9yZ2FuaWNzICYgUEFIcycsXG4gICAgY2F0ZWdvcnk6ICc0LVJpbmcgUEFIIFNoZWV0JyxcbiAgICBkaXNrQ29sb3I6ICcjYTg1NWY3JyxcbiAgICBkaXNrQ29sb3JIZXg6IDB4YTg1NWY3LFxuICAgIHBlYWtzOiBbXG4gICAgICB7IGZyZXE6IDg2LjIsIGludGVuc2l0eTogMC43OCwgbGFiZWw6ICdDeWFub3B5cmVuZScgfSxcbiAgICAgIHsgZnJlcTogMTQ0LjYsIGludGVuc2l0eTogMC45NCwgbGFiZWw6ICdQQUggQmFuZCBBJyB9LFxuICAgICAgeyBmcmVxOiAyMDIuMSwgaW50ZW5zaXR5OiAwLjg4LCBsYWJlbDogJ1BBSCBCYW5kIEInIH0sXG4gICAgICB7IGZyZXE6IDI4Mi41LCBpbnRlbnNpdHk6IDAuNjgsIGxhYmVsOiAnUEFIIEJhbmQgQycgfSxcbiAgICBdLFxuICAgIGF0b21zOiBbXG4gICAgICAvLyBDb21wYWN0IDQtcmluZyBQQUggaG9uZXljb21iIGNsdXN0ZXJcbiAgICAgIHsgeDogLTAuMzQsIHk6IC0wLjYyLCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuMzQsIHk6IC0wLjYyLCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IC0wLjY4LCB5OiAtMC4yMiwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLjAsIHk6IC0wLjIyLCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuNjgsIHk6IC0wLjIyLCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IC0wLjY4LCB5OiAwLjIyLCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuMCwgeTogMC4yMiwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLjY4LCB5OiAwLjIyLCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IC0wLjM0LCB5OiAwLjYyLCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuMzQsIHk6IDAuNjIsIGVsOiAnQycgfSxcbiAgICBdLFxuICAgIGJvbmRzOiBbXG4gICAgICB7IGE6IDAsIGI6IDEsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDAsIGI6IDIsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDAsIGI6IDMsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDEsIGI6IDMsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDEsIGI6IDQsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDIsIGI6IDUsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDMsIGI6IDYsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDQsIGI6IDcsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDUsIGI6IDYsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDYsIGI6IDcsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDUsIGI6IDgsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDYsIGI6IDgsIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDYsIGI6IDksIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDcsIGI6IDksIGFyb21hdGljOiB0cnVlIH0sXG4gICAgICB7IGE6IDgsIGI6IDksIGFyb21hdGljOiB0cnVlIH0sXG4gICAgXSxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnRm91ciBmdXNlZCBjYXJib24gaG9uZXljb21icyBmb3JtaW5nIGEgbWluaWF0dXJlIHNoZWV0IG9mIGNvc21pYyBncmFwaGVuZSEgUHlyZW5lIGlzIGEgc3VwZXItcmVzaWxpZW50IFBBSCBmb3VuZCBpbiBib3RoIHN0YXIgbnVyc2VyaWVzIGFuZCBhc3Rlcm9pZCBzYW1wbGVzLicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdTY2llbnRpc3RzIGZvdW5kIGFidW5kYW50IHB5cmVuZSBpbnNpZGUgc2FtcGxlcyBicm91Z2h0IGJhY2sgZnJvbSBhc3Rlcm9pZCBSeXVndVx1MjAxNG1hdGNoaW5nIHJhZGlvIGRldGVjdGlvbnMgaW4gVE1DLTEhJyxcbiAgICBoaW50Q2x1ZTogJ1B5cmVuZSBzaG93cyBhIHN0ZWFkeSBmb3VyLXBlYWsgUEFIIGNvbWIgcGVha2luZyBoaWdoZXN0IGF0IDE0NC42IGFuZCAyMDIuMSBHSHouJyxcbiAgICB0ZXJtczogWydwYWgnLCAnZHVzdC1ncmFpbicsICdhc3Ryb2NoZW1pc3QnXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnVja3liYWxsJyxcbiAgICBuYW1lOiAnQnVja3liYWxsJyxcbiAgICBmb3JtdWxhOiAnQ1x1MjA4Nlx1MjA4MCcsXG4gICAgdGllcjogMixcbiAgICB0aWVyTGFiZWw6ICdUaWVyIDIgXHUyMDIyIENvbXBsZXggT3JnYW5pY3MgJiBQQUhzJyxcbiAgICBjYXRlZ29yeTogJ0NhcmJvbiBGdWxsZXJlbmUnLFxuICAgIGRpc2tDb2xvcjogJyNmNTllMGInLFxuICAgIGRpc2tDb2xvckhleDogMHhmNTllMGIsXG4gICAgaXNCdWNreWJhbGw6IHRydWUsXG4gICAgcGVha3M6IFtcbiAgICAgIHsgZnJlcTogMTIxLjUsIGludGVuc2l0eTogMC43MiwgbGFiZWw6ICdDYWdlIE1vZGUgMScgfSxcbiAgICAgIHsgZnJlcTogMTg5LjAsIGludGVuc2l0eTogMC45MiwgbGFiZWw6ICdDYWdlIE1vZGUgMicgfSxcbiAgICAgIHsgZnJlcTogMjYxLjQsIGludGVuc2l0eTogMS4wLCBsYWJlbDogJ0ljb3NhaGVkcmFsJyB9LFxuICAgICAgeyBmcmVxOiAzMzQuOCwgaW50ZW5zaXR5OiAwLjg4LCBsYWJlbDogJ1NoZWxsIEhhcm0uJyB9LFxuICAgIF0sXG4gICAgYXRvbXM6IFtcbiAgICAgIC8vIFN0eWxpemVkIGdlb2Rlc2ljIG91dGVyIHJpbmcgKyBpbm5lciBwZW50YWdvblxuICAgICAgLi4uQXJyYXkuZnJvbSh7IGxlbmd0aDogMTAgfSwgKF8sIGkpID0+IHtcbiAgICAgICAgY29uc3QgYSA9IChNYXRoLlBJICogMiAqIGkpIC8gMTAgLSBNYXRoLlBJIC8gMjtcbiAgICAgICAgcmV0dXJuIHsgeDogTWF0aC5jb3MoYSkgKiAwLjc0LCB5OiBNYXRoLnNpbihhKSAqIDAuNzQsIGVsOiAnQycgYXMgY29uc3QgfTtcbiAgICAgIH0pLFxuICAgICAgLi4uQXJyYXkuZnJvbSh7IGxlbmd0aDogNSB9LCAoXywgaSkgPT4ge1xuICAgICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyA1IC0gTWF0aC5QSSAvIDI7XG4gICAgICAgIHJldHVybiB7IHg6IE1hdGguY29zKGEpICogMC4zNCwgeTogTWF0aC5zaW4oYSkgKiAwLjM0LCBlbDogJ0MnIGFzIGNvbnN0IH07XG4gICAgICB9KSxcbiAgICBdLFxuICAgIGJvbmRzOiBbXG4gICAgICAvLyBvdXRlciBkZWNhZ29uXG4gICAgICAuLi5BcnJheS5mcm9tKHsgbGVuZ3RoOiAxMCB9LCAoXywgaSkgPT4gKHsgYTogaSwgYjogKGkgKyAxKSAlIDEwLCBhcm9tYXRpYzogdHJ1ZSB9KSksXG4gICAgICAvLyBpbm5lciBwZW50YWdvblxuICAgICAgLi4uQXJyYXkuZnJvbSh7IGxlbmd0aDogNSB9LCAoXywgaSkgPT4gKHsgYTogMTAgKyBpLCBiOiAxMCArICgoaSArIDEpICUgNSksIGFyb21hdGljOiB0cnVlIH0pKSxcbiAgICAgIC8vIHNwb2tlcyBjb25uZWN0aW5nIGlubmVyIHBlbnRhZ29uIHRvIG91dGVyIHNoZWxsXG4gICAgICAuLi5BcnJheS5mcm9tKHsgbGVuZ3RoOiA1IH0sIChfLCBpKSA9PiAoeyBhOiAxMCArIGksIGI6IGkgKiAyLCBhcm9tYXRpYzogdHJ1ZSB9KSksXG4gICAgXSxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnQnVja21pbnN0ZXJmdWxsZXJlbmVcdTIwMTRhIGhvbGxvdyBnZW9kZXNpYyBzb2NjZXIgYmFsbCB3b3ZlbiBmcm9tIDYwIGNhcmJvbiBhdG9tcyEgSXQgY2FuIHRyYXAgc21hbGxlciBhdG9tcyBpbnNpZGUgaXRzIGNhZ2UgbGlrZSBhIG1pY3Jvc2NvcGljIHRyZWFzdXJlIGNoZXN0LicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdEZXRlY3RlZCBpbiBwbGFuZXRhcnkgbmVidWxhZSBhbmQgZGlmZnVzZSBjbG91ZHMsIENcdTIwODZcdTIwODAgaXMgb25lIG9mIHRoZSBsYXJnZXN0IG1vbGVjdWxlcyBldmVyIGlkZW50aWZpZWQgaW4gc3BhY2UuJyxcbiAgICBoaW50Q2x1ZTogJ0xvb2sgZm9yIGZvdXIgcmlzaW5nIGNhZ2UtcmVzb25hbmNlIHNwaWtlcyBwZWFraW5nIGF0IDI2MS40IEdIeiBhbmQgMzM0LjggR0h6LicsXG4gICAgdGVybXM6IFsnYnVja3liYWxsJywgJ3BhaCcsICdtb2xlY3VsYXItY2xvdWQnXSxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFRJRVIgMzogUFJFQklPVElDICYgQU1JTk8gUFJFQ1VSU09SUyAoNiBtb2xlY3VsZXMpXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnZm9ybWFtaWRlJyxcbiAgICBuYW1lOiAnRm9ybWFtaWRlJyxcbiAgICBmb3JtdWxhOiAnTkhcdTIwODJDSE8nLFxuICAgIHRpZXI6IDMsXG4gICAgdGllckxhYmVsOiAnVGllciAzIFx1MjAyMiBQcmViaW90aWMgRGlzayBTZWVkaW5nJyxcbiAgICBjYXRlZ29yeTogJ1ByZWJpb3RpYyBIdWInLFxuICAgIGRpc2tDb2xvcjogJyNlODc5ZjknLFxuICAgIGRpc2tDb2xvckhleDogMHhlODc5ZjksXG4gICAgcGVha3M6IFtcbiAgICAgIHsgZnJlcTogMTA1LjUsIGludGVuc2l0eTogMC44NiwgbGFiZWw6ICc1XHUyMDgwXHUyMDg1XHUyMTkyNFx1MjA4MFx1MjA4NCcgfSxcbiAgICAgIHsgZnJlcTogMTczLjEsIGludGVuc2l0eTogMC43NCwgbGFiZWw6ICc4XHUyMDgxXHUyMDg3XHUyMTkyN1x1MjA4MVx1MjA4NicgfSxcbiAgICAgIHsgZnJlcTogMjEyLjAsIGludGVuc2l0eTogMS4wLCBsYWJlbDogJzEwXHUyMDgwXHUyMDgxXHUyMDgwXHUyMTkyOVx1MjA4MFx1MjA4OScgfSxcbiAgICAgIHsgZnJlcTogMjk0LjgsIGludGVuc2l0eTogMC44MiwgbGFiZWw6ICcxNFx1MjA4MFx1MjA4MVx1MjA4NFx1MjE5MjEzXHUyMDgwXHUyMDgxXHUyMDgzJyB9LFxuICAgIF0sXG4gICAgYXRvbXM6IFtcbiAgICAgIHsgeDogLTAuNDYsIHk6IDAuMTQsIGVsOiAnTicgfSxcbiAgICAgIHsgeDogMC4xNCwgeTogLTAuMSwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLjY4LCB5OiAwLjE4LCBlbDogJ08nIH0sXG4gICAgICB7IHg6IC0wLjgyLCB5OiAtMC4yMiwgZWw6ICdIJyB9LFxuICAgICAgeyB4OiAtMC41LCB5OiAwLjU4LCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IDAuMTYsIHk6IC0wLjU4LCBlbDogJ0gnIH0sXG4gICAgXSxcbiAgICBib25kczogW1xuICAgICAgeyBhOiAwLCBiOiAxLCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAxLCBiOiAyLCBvcmRlcjogMiB9LFxuICAgICAgeyBhOiAwLCBiOiAzLCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAwLCBiOiA0LCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAxLCBiOiA1LCBvcmRlcjogMSB9LFxuICAgIF0sXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ0Egc3VwZXJzdGFyIHByZWJpb3RpYyBtb2xlY3VsZSBjb250YWluaW5nIGFsbCBmb3VyIGtleSBlbGVtZW50cyBvZiBsaWZlXHUyMDE0QywgSCwgTywgYW5kIE4hIEhlYXRpbmcgZm9ybWFtaWRlIHdpdGggbWluZXJhbCBkdXN0IGNhbiBwcm9kdWNlIEROQSBiYXNlcyBhbmQgYW1pbm8gYWNpZHMuJyxcbiAgICByZWFsV29ybGRMaW5rOlxuICAgICAgJ0RldGVjdGVkIGluIGNvbWV0cyBsaWtlIEhhbGUtQm9wcCBhbmQgYXJvdW5kIHN1bi1saWtlIGJhYnkgc3RhcnMsIGZvcm1hbWlkZSBpcyBhIHByaW1lIHNlZWQgZm9yIGhhYml0YWJsZSBwbGFuZXRzLicsXG4gICAgaGludENsdWU6ICdGb3JtYW1pZGUgc2hpbmVzIGJyaWdodGVzdCBhdCAyMTIuMCBHSHosIHN1cHBvcnRlZCBieSBwZWFrcyBhdCAxMDUuNSBhbmQgMjk0LjggR0h6LicsXG4gICAgdGVybXM6IFsncHJlYmlvdGljJywgJ2FtaW5vLWFjaWQnLCAncHJvdG9wbGFuZXRhcnktZGlzayddLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhbWlub2FjZXRvbml0cmlsZScsXG4gICAgbmFtZTogJ0FtaW5vYWNldG9uaXRyaWxlJyxcbiAgICBmb3JtdWxhOiAnTkhcdTIwODJDSFx1MjA4MkNOJyxcbiAgICB0aWVyOiAzLFxuICAgIHRpZXJMYWJlbDogJ1RpZXIgMyBcdTIwMjIgUHJlYmlvdGljIERpc2sgU2VlZGluZycsXG4gICAgY2F0ZWdvcnk6ICdHbHljaW5lIFByZWN1cnNvcicsXG4gICAgZGlza0NvbG9yOiAnI2MwODRmYycsXG4gICAgZGlza0NvbG9ySGV4OiAweGMwODRmYyxcbiAgICBwZWFrczogW1xuICAgICAgeyBmcmVxOiA5Mi40LCBpbnRlbnNpdHk6IDAuNywgbGFiZWw6ICcxMFx1MjA4MVx1MjA4OVx1MjE5MjlcdTIwODFcdTIwODgnIH0sXG4gICAgICB7IGZyZXE6IDE1NC43LCBpbnRlbnNpdHk6IDAuOTIsIGxhYmVsOiAnMTdcdTIwODBcdTIwODFcdTIwODdcdTIxOTIxNlx1MjA4MFx1MjA4MVx1MjA4NicgfSxcbiAgICAgIHsgZnJlcTogMjM2LjIsIGludGVuc2l0eTogMS4wLCBsYWJlbDogJzI2XHUyMDgxXHUyMDgyXHUyMDg1XHUyMTkyMjVcdTIwODFcdTIwODJcdTIwODQnIH0sXG4gICAgICB7IGZyZXE6IDMxNi41LCBpbnRlbnNpdHk6IDAuNzYsIGxhYmVsOiAnMzVcdTIwODBcdTIwODNcdTIwODVcdTIxOTIzNFx1MjA4MFx1MjA4M1x1MjA4NCcgfSxcbiAgICBdLFxuICAgIGF0b21zOiBbXG4gICAgICB7IHg6IC0wLjcyLCB5OiAwLjE0LCBlbDogJ04nIH0sXG4gICAgICB7IHg6IC0wLjIyLCB5OiAtMC4xNCwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLjMyLCB5OiAwLjEyLCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuODIsIHk6IDAuMTIsIGVsOiAnTicgfSxcbiAgICAgIHsgeDogLTAuODgsIHk6IC0wLjI4LCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IC0wLjIyLCB5OiAtMC41OCwgZWw6ICdIJyB9LFxuICAgIF0sXG4gICAgYm9uZHM6IFtcbiAgICAgIHsgYTogMCwgYjogMSwgb3JkZXI6IDEgfSxcbiAgICAgIHsgYTogMSwgYjogMiwgb3JkZXI6IDEgfSxcbiAgICAgIHsgYTogMiwgYjogMywgb3JkZXI6IDMgfSxcbiAgICAgIHsgYTogMCwgYjogNCwgb3JkZXI6IDEgfSxcbiAgICAgIHsgYTogMSwgYjogNSwgb3JkZXI6IDEgfSxcbiAgICBdLFxuICAgIHBsYWluU3VtbWFyeTpcbiAgICAgICdUaGUgZGlyZWN0IGNoZW1pY2FsIHBhcmVudCBvZiBnbHljaW5lISBKdXN0IGFkZCBsaXF1aWQgd2F0ZXIgb24gYSB5b3VuZyB3ZXQgcGxhbmV0LCBhbmQgYW1pbm9hY2V0b25pdHJpbGUgbmF0dXJhbGx5IHRyYW5zZm9ybXMgaW50byBhbiBhbWlubyBhY2lkLicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdEaXNjb3ZlcmVkIGluIHRoZSBnaWFudCBcIkxhcmdlIE1vbGVjdWxlIEhlaW1hdFwiIGNsb3VkIHVzaW5nIHRoZSBJUkFNIDMwbSBtaWxsaW1ldGVyIHJhZGlvIHRlbGVzY29wZS4nLFxuICAgIGhpbnRDbHVlOiAnTG9vayBmb3IgaXRzIHRhbGxlc3QgcGVhayBhdCAyMzYuMiBHSHogYWxvbmdzaWRlIGEgc3Ryb25nIGxpbmUgYXQgMTU0LjcgR0h6LicsXG4gICAgdGVybXM6IFsncHJlYmlvdGljJywgJ2FtaW5vLWFjaWQnLCAncmFkaW8tdGVsZXNjb3BlJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dseWNpbmUnLFxuICAgIG5hbWU6ICdHbHljaW5lJyxcbiAgICBmb3JtdWxhOiAnTkhcdTIwODJDSFx1MjA4MkNPT0gnLFxuICAgIHRpZXI6IDMsXG4gICAgdGllckxhYmVsOiAnVGllciAzIFx1MjAyMiBQcmViaW90aWMgRGlzayBTZWVkaW5nJyxcbiAgICBjYXRlZ29yeTogJ1NpbXBsZXN0IEFtaW5vIEFjaWQnLFxuICAgIGRpc2tDb2xvcjogJyNmZGUwNDcnLFxuICAgIGRpc2tDb2xvckhleDogMHhmZGUwNDcsXG4gICAgcGVha3M6IFtcbiAgICAgIHsgZnJlcTogMTEwLjYsIGludGVuc2l0eTogMC44LCBsYWJlbDogJ0NvbmYuIEknIH0sXG4gICAgICB7IGZyZXE6IDE4Ni40LCBpbnRlbnNpdHk6IDAuOTQsIGxhYmVsOiAnQ29uZi4gSUknIH0sXG4gICAgICB7IGZyZXE6IDI0Ny45LCBpbnRlbnNpdHk6IDEuMCwgbGFiZWw6ICdNYWluIEJhbmQnIH0sXG4gICAgICB7IGZyZXE6IDMyOS4wLCBpbnRlbnNpdHk6IDAuODYsIGxhYmVsOiAnSGlnaC1KJyB9LFxuICAgIF0sXG4gICAgYXRvbXM6IFtcbiAgICAgIHsgeDogLTAuNzYsIHk6IDAuMTYsIGVsOiAnTicgfSxcbiAgICAgIHsgeDogLTAuMjYsIHk6IC0wLjE0LCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuMjgsIHk6IDAuMTIsIGVsOiAnQycgfSxcbiAgICAgIHsgeDogMC41NiwgeTogLTAuNDQsIGVsOiAnTycgfSxcbiAgICAgIHsgeDogMC43MiwgeTogMC40NCwgZWw6ICdPJyB9LFxuICAgICAgeyB4OiAtMC44NCwgeTogLTAuMjgsIGVsOiAnSCcgfSxcbiAgICAgIHsgeDogLTAuMjYsIHk6IC0wLjU4LCBlbDogJ0gnIH0sXG4gICAgXSxcbiAgICBib25kczogW1xuICAgICAgeyBhOiAwLCBiOiAxLCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAxLCBiOiAyLCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAyLCBiOiAzLCBvcmRlcjogMiB9LFxuICAgICAgeyBhOiAyLCBiOiA0LCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAwLCBiOiA1LCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAxLCBiOiA2LCBvcmRlcjogMSB9LFxuICAgIF0sXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ1RoZSBzaW1wbGVzdCBhbWlubyBhY2lkIHVzZWQgYnkgYWxsIGxpZmUgb24gRWFydGggdG8gYnVpbGQgcHJvdGVpbnMhIExhYiBleHBlcmltZW50cyBwcm92ZSBnbHljaW5lIGNhbiBmb3JtIG9uIGZyZWV6aW5nIGRhcmsgaW50ZXJzdGVsbGFyIGR1c3QgZ3JhaW5zXHUyMDE0ZXZlbiB3aXRob3V0IHN0YXJsaWdodC4nLFxuICAgIHJlYWxXb3JsZExpbms6XG4gICAgICAnTkFTQVx1MjAxOXMgU3RhcmR1c3QgbWlzc2lvbiBhbmQgRVNBXHUyMDE5cyBSb3NldHRhIHNwYWNlY3JhZnQgYm90aCBkZXRlY3RlZCByZWFsIGdseWNpbmUgaW5zaWRlIGNvbWV0cyEnLFxuICAgIGhpbnRDbHVlOiAnR2x5Y2luZVx1MjAxOXMgZ29sZGVuIGZpbmdlcnByaW50IGNsaW1icyBzbW9vdGhseSB0byBhIG1haW4gcGVhayBhdCAyNDcuOSBHSHogYW5kIHN0YXlzIHN0cm9uZyBhdCAzMjkuMCBHSHouJyxcbiAgICB0ZXJtczogWydhbWluby1hY2lkJywgJ3ByZWJpb3RpYycsICdkdXN0LWdyYWluJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3VyZWEnLFxuICAgIG5hbWU6ICdVcmVhJyxcbiAgICBmb3JtdWxhOiAnQ08oTkhcdTIwODIpXHUyMDgyJyxcbiAgICB0aWVyOiAzLFxuICAgIHRpZXJMYWJlbDogJ1RpZXIgMyBcdTIwMjIgUHJlYmlvdGljIERpc2sgU2VlZGluZycsXG4gICAgY2F0ZWdvcnk6ICdOaXRyb2dlbiBQcmVjdXJzb3InLFxuICAgIGRpc2tDb2xvcjogJyM2N2U4ZjknLFxuICAgIGRpc2tDb2xvckhleDogMHg2N2U4ZjksXG4gICAgcGVha3M6IFtcbiAgICAgIHsgZnJlcTogMTAxLjIsIGludGVuc2l0eTogMC43OCwgbGFiZWw6ICc5XHUyMDgxXHUyMDg5XHUyMTkyOFx1MjA4MFx1MjA4OCcgfSxcbiAgICAgIHsgZnJlcTogMTY2LjUsIGludGVuc2l0eTogMC44OCwgbGFiZWw6ICcxNVx1MjA4MFx1MjA4MVx1MjA4NVx1MjE5MjE0XHUyMDgxXHUyMDgxXHUyMDg0JyB9LFxuICAgICAgeyBmcmVxOiAyMjEuOCwgaW50ZW5zaXR5OiAxLjAsIGxhYmVsOiAnMjBcdTIwODFcdTIwODJcdTIwODBcdTIxOTIxOVx1MjA4MFx1MjA4MVx1MjA4OScgfSxcbiAgICAgIHsgZnJlcTogMzA3LjQsIGludGVuc2l0eTogMC43MiwgbGFiZWw6ICcyOFx1MjA4MFx1MjA4Mlx1MjA4OFx1MjE5MjI3XHUyMDgxXHUyMDgyXHUyMDg3JyB9LFxuICAgIF0sXG4gICAgYXRvbXM6IFtcbiAgICAgIHsgeDogMCwgeTogMC4wOCwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLCB5OiAtMC41MiwgZWw6ICdPJyB9LFxuICAgICAgeyB4OiAtMC41NiwgeTogMC40MiwgZWw6ICdOJyB9LFxuICAgICAgeyB4OiAwLjU2LCB5OiAwLjQyLCBlbDogJ04nIH0sXG4gICAgICB7IHg6IC0wLjg0LCB5OiAwLjE0LCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IDAuODQsIHk6IDAuMTQsIGVsOiAnSCcgfSxcbiAgICBdLFxuICAgIGJvbmRzOiBbXG4gICAgICB7IGE6IDAsIGI6IDEsIG9yZGVyOiAyIH0sXG4gICAgICB7IGE6IDAsIGI6IDIsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDAsIGI6IDMsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDIsIGI6IDQsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDMsIGI6IDUsIG9yZGVyOiAxIH0sXG4gICAgXSxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnQSBzeW1tZXRyaWMgWS1zaGFwZWQgbW9sZWN1bGUgcGFja2VkIHdpdGggbml0cm9nZW4hIE9uIGVhcmx5IHBsYW5ldHMsIHdhcm0gcG9vbHMgY29udGFpbmluZyB1cmVhIGNhbiBoZWxwIGFzc2VtYmxlIGN5dG9zaW5lIGFuZCB1cmFjaWxcdTIwMTRrZXkgbGV0dGVycyBvZiBSTkEuJyxcbiAgICByZWFsV29ybGRMaW5rOlxuICAgICAgJ0NvbmZpcm1lZCBpbiBzcGFjZSB3aXRoIEFMTUEgYnkgbWF0Y2hpbmcgZG96ZW5zIG9mIGl0cyBtaWxsaW1ldGVyLXdhdmUgcm90YXRpb25hbCBsaW5lcyBhcm91bmQgMjIxLjggR0h6LicsXG4gICAgaGludENsdWU6ICdMb29rIGZvciBhIGJyaWdodCBjZW50cmFsIHNwaWtlIGF0IDIyMS44IEdIeiBwYWlyZWQgd2l0aCAxNjYuNSBhbmQgMzA3LjQgR0h6LicsXG4gICAgdGVybXM6IFsncHJlYmlvdGljJywgJ3JhZGlvLXRlbGVzY29wZScsICdwcm90b3BsYW5ldGFyeS1kaXNrJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2N5YW5hbWlkZScsXG4gICAgbmFtZTogJ0N5YW5hbWlkZScsXG4gICAgZm9ybXVsYTogJ05IXHUyMDgyQ04nLFxuICAgIHRpZXI6IDMsXG4gICAgdGllckxhYmVsOiAnVGllciAzIFx1MjAyMiBQcmViaW90aWMgRGlzayBTZWVkaW5nJyxcbiAgICBjYXRlZ29yeTogJ1BlcHRpZGUgQnVpbGRlcicsXG4gICAgZGlza0NvbG9yOiAnIzg2ZWZhYycsXG4gICAgZGlza0NvbG9ySGV4OiAweDg2ZWZhYyxcbiAgICBwZWFrczogW1xuICAgICAgeyBmcmVxOiA5OS45LCBpbnRlbnNpdHk6IDAuOTQsIGxhYmVsOiAnNVx1MjA4MFx1MjA4NVx1MjE5MjRcdTIwODBcdTIwODQnIH0sXG4gICAgICB7IGZyZXE6IDE5OS44LCBpbnRlbnNpdHk6IDEuMCwgbGFiZWw6ICcxMFx1MjA4MFx1MjA4MVx1MjA4MFx1MjE5MjlcdTIwODBcdTIwODknIH0sXG4gICAgICB7IGZyZXE6IDI5OS43LCBpbnRlbnNpdHk6IDAuODgsIGxhYmVsOiAnMTVcdTIwODBcdTIwODFcdTIwODVcdTIxOTIxNFx1MjA4MFx1MjA4MVx1MjA4NCcgfSxcbiAgICBdLFxuICAgIGF0b21zOiBbXG4gICAgICB7IHg6IC0wLjYyLCB5OiAwLCBlbDogJ04nIH0sXG4gICAgICB7IHg6IC0wLjAyLCB5OiAwLCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuNjIsIHk6IDAsIGVsOiAnTicgfSxcbiAgICAgIHsgeDogLTAuODYsIHk6IC0wLjQyLCBlbDogJ0gnIH0sXG4gICAgICB7IHg6IC0wLjg2LCB5OiAwLjQyLCBlbDogJ0gnIH0sXG4gICAgXSxcbiAgICBib25kczogW1xuICAgICAgeyBhOiAwLCBiOiAxLCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAxLCBiOiAyLCBvcmRlcjogMyB9LFxuICAgICAgeyBhOiAwLCBiOiAzLCBvcmRlcjogMSB9LFxuICAgICAgeyBhOiAwLCBiOiA0LCBvcmRlcjogMSB9LFxuICAgIF0sXG4gICAgcGxhaW5TdW1tYXJ5OlxuICAgICAgJ0Egc2xlZWsgY2hlbWljYWwgc3RhcGxlciEgQ3lhbmFtaWRlIGhlbHBzIHN0aXRjaCBzbWFsbCBhbWlubyBhY2lkcyB0b2dldGhlciBpbnRvIGxvbmdlciBwcm90ZWluIGNoYWlucyBhbmQgY2FuIHJlYWN0IHdpdGggd2F0ZXIgdG8gZm9ybSB1cmVhLicsXG4gICAgcmVhbFdvcmxkTGluazpcbiAgICAgICdDeWFuYW1pZGVcdTIwMTlzIGNyaXNwIDEwMCAvIDIwMCAvIDMwMCBHSHogaGFybW9uaWMgbGFkZGVyIG1ha2VzIGl0IGFuIHVubWlzdGFrYWJsZSBiZWFjb24gaW4gd2FybSBwcm90b3N0ZWxsYXIgY29yZXMuJyxcbiAgICBoaW50Q2x1ZTogJ1Nwb3QgdGhlIHVsdHJhLWNsZWFuIH4xMDAsIH4yMDAsIGFuZCB+MzAwIEdIeiB0aHJlZS1wZWFrIGxhZGRlciAoOTkuOSwgMTk5LjgsIDI5OS43IEdIeikhJyxcbiAgICB0ZXJtczogWydwcmViaW90aWMnLCAncm90YXRpb24tZmluZ2VycHJpbnQnLCAnbWlsbGltZXRlci13YXZlJ10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2V0aHlsLWZvcm1hdGUnLFxuICAgIG5hbWU6ICdFdGh5bCBGb3JtYXRlJyxcbiAgICBmb3JtdWxhOiAnQ1x1MjA4MkhcdTIwODVPQ0hPJyxcbiAgICB0aWVyOiAzLFxuICAgIHRpZXJMYWJlbDogJ1RpZXIgMyBcdTIwMjIgUHJlYmlvdGljIERpc2sgU2VlZGluZycsXG4gICAgY2F0ZWdvcnk6ICdDb3NtaWMgRXN0ZXInLFxuICAgIGRpc2tDb2xvcjogJyNmZGE0YWYnLFxuICAgIGRpc2tDb2xvckhleDogMHhmZGE0YWYsXG4gICAgcGVha3M6IFtcbiAgICAgIHsgZnJlcTogMTE0LjIsIGludGVuc2l0eTogMC43MiwgbGFiZWw6ICcyMVx1MjA4Mlx1MjA4MVx1MjA4OVx1MjE5MjIwXHUyMDgyXHUyMDgxXHUyMDg4JyB9LFxuICAgICAgeyBmcmVxOiAxNzkuNiwgaW50ZW5zaXR5OiAwLjg4LCBsYWJlbDogJzMzXHUyMDgxXHUyMDgzXHUyMDgyXHUyMTkyMzJcdTIwODFcdTIwODNcdTIwODEnIH0sXG4gICAgICB7IGZyZXE6IDI2My40LCBpbnRlbnNpdHk6IDEuMCwgbGFiZWw6ICc0OFx1MjA4M1x1MjA4NFx1MjA4NVx1MjE5MjQ3XHUyMDgzXHUyMDg0XHUyMDg0JyB9LFxuICAgICAgeyBmcmVxOiAzNDguMiwgaW50ZW5zaXR5OiAwLjgsIGxhYmVsOiAnNjRcdTIwODBcdTIwODZcdTIwODRcdTIxOTI2M1x1MjA4MFx1MjA4Nlx1MjA4MycgfSxcbiAgICBdLFxuICAgIGF0b21zOiBbXG4gICAgICB7IHg6IC0wLjc4LCB5OiAwLjE0LCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IC0wLjM0LCB5OiAtMC4xNiwgZWw6ICdDJyB9LFxuICAgICAgeyB4OiAwLjEyLCB5OiAwLjE0LCBlbDogJ08nIH0sXG4gICAgICB7IHg6IDAuNTYsIHk6IC0wLjE0LCBlbDogJ0MnIH0sXG4gICAgICB7IHg6IDAuODQsIHk6IDAuMzQsIGVsOiAnTycgfSxcbiAgICAgIHsgeDogMC42NCwgeTogLTAuNTgsIGVsOiAnSCcgfSxcbiAgICBdLFxuICAgIGJvbmRzOiBbXG4gICAgICB7IGE6IDAsIGI6IDEsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDEsIGI6IDIsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDIsIGI6IDMsIG9yZGVyOiAxIH0sXG4gICAgICB7IGE6IDMsIGI6IDQsIG9yZGVyOiAyIH0sXG4gICAgICB7IGE6IDMsIGI6IDUsIG9yZGVyOiAxIH0sXG4gICAgXSxcbiAgICBwbGFpblN1bW1hcnk6XG4gICAgICAnVGhlIG1vbGVjdWxlIHRoYXQgZ2l2ZXMgZnJlc2ggcmFzcGJlcnJpZXMgdGhlaXIgZnJ1aXR5IHNjZW50IG9uIEVhcnRoISBGaW5kaW5nIGl0IGluIGdpYW50IGR1c3QgY2xvdWRzIHNob3dzIGhvdyBhbWF6aW5nbHkgcmljaCBjb3NtaWMgY2hlbWlzdHJ5IGNhbiBiZWNvbWUuJyxcbiAgICByZWFsV29ybGRMaW5rOlxuICAgICAgJ1Nwb3R0ZWQgaW4gU2FnaXR0YXJpdXMgQjIgcmlnaHQgYWxvbmdzaWRlIGFtaW5vYWNldG9uaXRyaWxlLCBwcm92aW5nIHN0YXItZm9ybWluZyBjbG91ZHMgYXJlIGJ1cnN0aW5nIHdpdGggY29tcGxleCBvcmdhbmljcy4nLFxuICAgIGhpbnRDbHVlOiAnTG9vayBmb3IgZm91ciByaXNpbmcgcGVha3MgY3VsbWluYXRpbmcgYXQgMjYzLjQgR0h6IGFuZCBhIGhpZ2gtZnJlcXVlbmN5IHBlYWsgYXQgMzQ4LjIgR0h6LicsXG4gICAgdGVybXM6IFsnb3JnYW5pYy1tb2xlY3VsZScsICdhc3Ryb2NoZW1pc3QnLCAncHJvdG9wbGFuZXRhcnktZGlzayddLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IE1PTEVDVUxFX01BUDogUmVjb3JkPHN0cmluZywgTW9sZWN1bGVEZWY+ID0gT2JqZWN0LmZyb21FbnRyaWVzKFxuICBNT0xFQ1VMRVMubWFwKChtKSA9PiBbbS5pZCwgbV0pLFxuKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSB7IE1vbGVjdWxlRGVmIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgTU9MRUNVTEVfTUFQIH0gZnJvbSAnLi4vZGF0YS9tb2xlY3VsZXMnO1xuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQmxvb21TZWVkIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHN0YXJ0WDogbnVtYmVyO1xuICBzdGFydFk6IG51bWJlcjtcbiAgY3RybFg6IG51bWJlcjtcbiAgY3RybFk6IG51bWJlcjtcbiAgdDogbnVtYmVyO1xuICBkdXJhdGlvbjogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBBY3RpdmVCbG9vbSB7XG4gIG1vbDogTW9sZWN1bGVEZWY7XG4gIGVsYXBzZWQ6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbiAgY3g6IG51bWJlcjtcbiAgY3k6IG51bWJlcjtcbiAgdGFyZ2V0QW5nbGU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIE5lYnVsYUxhYlNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGRpc2tTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZ3JhaW5TcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc3RhckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjb25zdGVsbGF0aW9uR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJsb29tR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgZHVzdE1vdGVzOiBEdXN0TW90ZVtdID0gW107XG4gIHByaXZhdGUgYmxvb21TZWVkczogQmxvb21TZWVkW10gPSBbXTtcbiAgcHJpdmF0ZSBhY3RpdmVCbG9vbXM6IEFjdGl2ZUJsb29tW10gPSBbXTtcbiAgcHJpdmF0ZSBjYXRhbG9nZWRJZHM6IHN0cmluZ1tdID0gW107XG5cbiAgcHJpdmF0ZSBlbGFwc2VkU2VjID0gMDtcbiAgcHJpdmF0ZSBkaXNrVmlld01vZGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkaXNrQ2VudGVyWCA9IDY0MDtcbiAgcHJpdmF0ZSBkaXNrQ2VudGVyWSA9IDI2MDtcbiAgcHJpdmF0ZSBkaXNrQmFzZVJhZGl1cyA9IDExMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBvblJlYWR5Q2FsbGJhY2s/OiAoKSA9PiB2b2lkO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ05lYnVsYUxhYlNjZW5lJyB9KTtcbiAgfVxuXG4gIHNldFJlYWR5Q2FsbGJhY2soY2I6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IGNiO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ25lYnVsYV9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvbmVidWxhX2xhYl9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Byb3RvX2Rpc2snLCAnYXNzZXRzL3Nwcml0ZXMvcHJvdG9wbGFuZXRhcnlfZGlzay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2R1c3RfZ3JhaW4nLCAnYXNzZXRzL3Nwcml0ZXMvZHVzdF9ncmFpbl9iZW5jaC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWRTZWMgPSAwO1xuICAgIHRoaXMuYmxvb21TZWVkcyA9IFtdO1xuICAgIHRoaXMuYWN0aXZlQmxvb21zID0gW107XG5cbiAgICAvLyAxLiBEZWVwLW5lYnVsYS1wdXJwbGUgYmFja2dyb3VuZFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICduZWJ1bGFfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gVHdpbmtsaW5nIHN0YXJzICYgZHJpZnRpbmcgZHVzdCBtb3Rlc1xuICAgIHRoaXMuc3RhckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG4gICAgdGhpcy5pbml0RHVzdE1vdGVzKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIDMuIFBlcnNpc3RlbnQgY29uc3RlbGxhdGlvbiBjYW5vcHkgJiBwcmViaW90aWMgZGlzayByaW5nc1xuICAgIHRoaXMuY29uc3RlbGxhdGlvbkdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyA0LiBOZXdib3JuIFByb3RvcGxhbmV0YXJ5IERpc2tcbiAgICB0aGlzLmRpc2tTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdwcm90b19kaXNrJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMylcbiAgICAgIC5zZXRBbHBoYSgwLjg2KTtcblxuICAgIC8vIDUuIE1pY3Jvc2NvcGljIEludGVyc3RlbGxhciBEdXN0IEdyYWluIENoZW1pc3RyeSBCZW5jaFxuICAgIHRoaXMuZ3JhaW5TcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdkdXN0X2dyYWluJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMylcbiAgICAgIC5zZXRBbHBoYSgwLjgyKTtcblxuICAgIC8vIDYuIEFjdGl2ZSBDb25zdGVsbGF0aW9uIEJsb29tICYgU2VlZGluZyBwYXJ0aWNsZXMgbGF5ZXJcbiAgICB0aGlzLmJsb29tR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgICAgdGhpcy5yZXNpemVIYW5kbGVyID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0RHVzdE1vdGVzKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5kdXN0TW90ZXMgPSBbXTtcbiAgICBjb25zdCBwYWxldHRlID0gWzB4ZTlkNWZmLCAweDdkZDNmYywgMHhmMGFiZmMsIDB4ZmRlNjhhLCAweGM0YjVmZF07XG4gICAgY29uc3QgY291bnQgPSA2NDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIHRoaXMuZHVzdE1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogTWF0aC5tYXgodywgODAwKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIE1hdGgubWF4KGgsIDYwMCksXG4gICAgICAgIHI6IDEuMCArIE1hdGgucmFuZG9tKCkgKiAyLjIsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA5LFxuICAgICAgICB2eTogLTIgLSBNYXRoLnJhbmRvbSgpICogNixcbiAgICAgICAgYWxwaGE6IDAuMjIgKyBNYXRoLnJhbmRvbSgpICogMC41OCxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgY29sb3I6IHBhbGV0dGVbaSAlIHBhbGV0dGUubGVuZ3RoXSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHNldENhdGFsb2dlZE1vbGVjdWxlcyhpZHM6IHN0cmluZ1tdKTogdm9pZCB7XG4gICAgdGhpcy5jYXRhbG9nZWRJZHMgPSBbLi4uaWRzXTtcbiAgfVxuXG4gIHNldERpc2tWaWV3TW9kZShleHBhbmRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuZGlza1ZpZXdNb2RlID0gZXhwYW5kZWQ7XG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gIH1cblxuICBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgfVxuXG4gIHRyaWdnZXJDb25zdGVsbGF0aW9uQmxvb20obW9sOiBNb2xlY3VsZURlZik6IHZvaWQge1xuICAgIGlmICghdGhpcy5jYXRhbG9nZWRJZHMuaW5jbHVkZXMobW9sLmlkKSkge1xuICAgICAgdGhpcy5jYXRhbG9nZWRJZHMucHVzaChtb2wuaWQpO1xuICAgIH1cblxuICAgIGNvbnN0IGlkeCA9IE1hdGgubWF4KDAsIHRoaXMuY2F0YWxvZ2VkSWRzLmluZGV4T2YobW9sLmlkKSk7XG4gICAgY29uc3QgdGFyZ2V0QW5nbGUgPSAoaWR4IC8gMjEpICogTWF0aC5QSSAqIDIgLSBNYXRoLlBJIC8gMjtcblxuICAgIHRoaXMuYWN0aXZlQmxvb21zLnB1c2goe1xuICAgICAgbW9sLFxuICAgICAgZWxhcHNlZDogMCxcbiAgICAgIGR1cmF0aW9uOiAyLjgsXG4gICAgICBjeDogdGhpcy5kaXNrQ2VudGVyWCxcbiAgICAgIGN5OiB0aGlzLmRpc2tDZW50ZXJZLFxuICAgICAgdGFyZ2V0QW5nbGUsXG4gICAgfSk7XG5cbiAgICAvLyBMYXVuY2ggZ2xvd2luZyBvcmdhbmljIHNlZWRzIHNwaXJhbGluZyB0b3dhcmQgdGhlIHByb3RvcGxhbmV0YXJ5IGRpc2sgY29yZVxuICAgIGNvbnN0IHNlZWRDb3VudCA9IDE2O1xuICAgIGNvbnN0IHNwYXduRGlzdCA9IHRoaXMuZGlza0Jhc2VSYWRpdXMgKiAxLjQ1O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2VlZENvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSB0YXJnZXRBbmdsZSArIChpIC8gc2VlZENvdW50KSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3ggPSB0aGlzLmRpc2tDZW50ZXJYICsgTWF0aC5jb3MoYSkgKiBzcGF3bkRpc3Q7XG4gICAgICBjb25zdCBzeSA9IHRoaXMuZGlza0NlbnRlclkgKyBNYXRoLnNpbihhKSAqIHNwYXduRGlzdDtcbiAgICAgIGNvbnN0IHBlcnAgPSBhICsgTWF0aC5QSSAqIDAuNDU7XG4gICAgICB0aGlzLmJsb29tU2VlZHMucHVzaCh7XG4gICAgICAgIHg6IHN4LFxuICAgICAgICB5OiBzeSxcbiAgICAgICAgc3RhcnRYOiBzeCxcbiAgICAgICAgc3RhcnRZOiBzeSxcbiAgICAgICAgY3RybFg6IHRoaXMuZGlza0NlbnRlclggKyBNYXRoLmNvcyhwZXJwKSAqIHNwYXduRGlzdCAqIDAuNzIsXG4gICAgICAgIGN0cmxZOiB0aGlzLmRpc2tDZW50ZXJZICsgTWF0aC5zaW4ocGVycCkgKiBzcGF3bkRpc3QgKiAwLjcyLFxuICAgICAgICB0OiAwLFxuICAgICAgICBkdXJhdGlvbjogMS4wNSArIChpICUgNSkgKiAwLjE2LFxuICAgICAgICBjb2xvcjogbW9sLmRpc2tDb2xvckhleCxcbiAgICAgICAgc2l6ZTogMi42ICsgKGkgJSAzKSAqIDEuMSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCAhdGhpcy5kaXNrU3ByaXRlIHx8ICF0aGlzLmdyYWluU3ByaXRlKSByZXR1cm47XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGNsZWFubHkgb24gYW55IGFzcGVjdCByYXRpb1xuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gMjA0OCwgaCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBoID4gdyAqIDEuMDU7XG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odywgaCk7XG5cbiAgICBpZiAodGhpcy5kaXNrVmlld01vZGUpIHtcbiAgICAgIHRoaXMuZGlza0NlbnRlclggPSB3ICogMC41O1xuICAgICAgdGhpcy5kaXNrQ2VudGVyWSA9IGggKiAwLjQ4O1xuICAgICAgdGhpcy5kaXNrQmFzZVJhZGl1cyA9IE1hdGgubWF4KDkwLCBNYXRoLm1pbigxODUsIG1pbkRpbSAqIDAuMjcpKTtcbiAgICB9IGVsc2UgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIHRoaXMuZGlza0NlbnRlclggPSB3ICogMC41O1xuICAgICAgdGhpcy5kaXNrQ2VudGVyWSA9IE1hdGgubWF4KDEzMCwgaCAqIDAuMjIpO1xuICAgICAgdGhpcy5kaXNrQmFzZVJhZGl1cyA9IE1hdGgubWF4KDYwLCBNYXRoLm1pbigxMDgsIG1pbkRpbSAqIDAuMikpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRpc2tDZW50ZXJYID0gdyAqIDAuNTtcbiAgICAgIHRoaXMuZGlza0NlbnRlclkgPSBoICogMC40NTtcbiAgICAgIHRoaXMuZGlza0Jhc2VSYWRpdXMgPSBNYXRoLm1heCg4MiwgTWF0aC5taW4oMTU1LCBtaW5EaW0gKiAwLjIyKSk7XG4gICAgfVxuXG4gICAgY29uc3QgZGlza1NjYWxlID0gKHRoaXMuZGlza0Jhc2VSYWRpdXMgKiAyKSAvIDUxMjtcbiAgICB0aGlzLmRpc2tTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5kaXNrQ2VudGVyWCwgdGhpcy5kaXNrQ2VudGVyWSkuc2V0U2NhbGUoZGlza1NjYWxlKTtcblxuICAgIC8vIFBvc2l0aW9uIHRoZSBpY3kgaW50ZXJzdGVsbGFyIGR1c3QgZ3JhaW4gZ2VudGx5IHRvIHRoZSB1cHBlci1sZWZ0IG9mIHRoZSBkaXNrXG4gICAgY29uc3QgZ3JhaW5TY2FsZSA9IE1hdGgubWF4KDAuMTgsIE1hdGgubWluKDAuMzYsIGRpc2tTY2FsZSAqIDAuNjIpKTtcbiAgICBjb25zdCBncmFpbk9mZnNldFggPSBpc1BvcnRyYWl0ID8gLXRoaXMuZGlza0Jhc2VSYWRpdXMgKiAxLjI1IDogLXRoaXMuZGlza0Jhc2VSYWRpdXMgKiAxLjY1O1xuICAgIGNvbnN0IGdyYWluT2Zmc2V0WSA9IGlzUG9ydHJhaXQgPyAtdGhpcy5kaXNrQmFzZVJhZGl1cyAqIDAuMzUgOiAtdGhpcy5kaXNrQmFzZVJhZGl1cyAqIDAuNjg7XG4gICAgdGhpcy5ncmFpblNwcml0ZVxuICAgICAgLnNldFBvc2l0aW9uKFxuICAgICAgICBNYXRoLm1heCg0NiwgdGhpcy5kaXNrQ2VudGVyWCArIGdyYWluT2Zmc2V0WCksXG4gICAgICAgIE1hdGgubWF4KDg0LCB0aGlzLmRpc2tDZW50ZXJZICsgZ3JhaW5PZmZzZXRZKSxcbiAgICAgIClcbiAgICAgIC5zZXRTY2FsZShncmFpblNjYWxlKTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMSk7XG4gICAgdGhpcy5zdGVwU2ltKGR0KTtcbiAgfVxuXG4gIHN0ZXBTaW0oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZFNlYyArPSBkdDtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyBHZW50bGUgZGlzayByb3RhdGlvbiBhbmQgYnJlYXRoaW5nIGdsb3cgYXMgc2VlZGluZyBncm93c1xuICAgIGNvbnN0IHNlZWRSYXRpbyA9IHRoaXMuY2F0YWxvZ2VkSWRzLmxlbmd0aCAvIDIxO1xuICAgIGlmICh0aGlzLmRpc2tTcHJpdGUpIHtcbiAgICAgIHRoaXMuZGlza1Nwcml0ZS5yb3RhdGlvbiArPSBkdCAqICgwLjA4ICsgc2VlZFJhdGlvICogMC4wOCk7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiAxLjQpICogMC4wMTg7XG4gICAgICBjb25zdCBiYXNlU2NhbGUgPSAodGhpcy5kaXNrQmFzZVJhZGl1cyAqIDIpIC8gNTEyO1xuICAgICAgdGhpcy5kaXNrU3ByaXRlLnNldFNjYWxlKGJhc2VTY2FsZSAqIHB1bHNlKTtcbiAgICAgIHRoaXMuZGlza1Nwcml0ZS5zZXRBbHBoYSgwLjcyICsgc2VlZFJhdGlvICogMC4yNik7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZ3JhaW5TcHJpdGUpIHtcbiAgICAgIHRoaXMuZ3JhaW5TcHJpdGUucm90YXRpb24gLT0gZHQgKiAwLjA2O1xuICAgIH1cblxuICAgIC8vIDEuIERyYXcgc3RhcnMgJiBkcmlmdGluZyBkdXN0IG1vdGVzXG4gICAgdGhpcy5zdGFyR2Z4LmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuZHVzdE1vdGVzKSB7XG4gICAgICBtLnggKz0gbS52eCAqIGR0O1xuICAgICAgbS55ICs9IG0udnkgKiBkdDtcbiAgICAgIGlmIChtLnggPCAtOCkgbS54ID0gdyArIDg7XG4gICAgICBpZiAobS54ID4gdyArIDgpIG0ueCA9IC04O1xuICAgICAgaWYgKG0ueSA8IC04KSBtLnkgPSBoICsgODtcbiAgICAgIGlmIChtLnkgPiBoICsgOCkgbS55ID0gLTg7XG5cbiAgICAgIGNvbnN0IHR3aW5rbGUgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDEuOCArIG0ucGhhc2UpO1xuICAgICAgdGhpcy5zdGFyR2Z4LmZpbGxTdHlsZShtLmNvbG9yLCBtLmFscGhhICogdHdpbmtsZSk7XG4gICAgICB0aGlzLnN0YXJHZnguZmlsbENpcmNsZShtLngsIG0ueSwgbS5yKTtcbiAgICB9XG5cbiAgICAvLyAyLiBEcmF3IHBlcnNpc3RlbnQgc2VlZGVkIGNvbnN0ZWxsYXRpb24gY2Fub3B5IGFyb3VuZCBwcm90b3BsYW5ldGFyeSBkaXNrXG4gICAgdGhpcy5jb25zdGVsbGF0aW9uR2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgY29uY2VudHJpYyBwcm90b3BsYW5ldGFyeSBvcmJpdCByaW5nc1xuICAgIGNvbnN0IG91dGVyUmluZ1IgPSB0aGlzLmRpc2tCYXNlUmFkaXVzICogMS4zODtcbiAgICB0aGlzLmNvbnN0ZWxsYXRpb25HZngubGluZVN0eWxlKDEuMiwgMHhhNzhiZmEsIDAuMTYgKyBzZWVkUmF0aW8gKiAwLjE2KTtcbiAgICB0aGlzLmNvbnN0ZWxsYXRpb25HZnguc3Ryb2tlQ2lyY2xlKHRoaXMuZGlza0NlbnRlclgsIHRoaXMuZGlza0NlbnRlclksIG91dGVyUmluZ1IpO1xuXG4gICAgaWYgKHRoaXMuY2F0YWxvZ2VkSWRzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IG5vZGVQb3NpdGlvbnM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IGNvbG9yOiBudW1iZXIgfT4gPSBbXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5jYXRhbG9nZWRJZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgbW9sID0gTU9MRUNVTEVfTUFQW3RoaXMuY2F0YWxvZ2VkSWRzW2ldXTtcbiAgICAgICAgaWYgKCFtb2wpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBhbmdsZSA9XG4gICAgICAgICAgKGkgLyAyMSkgKiBNYXRoLlBJICogMiAtIE1hdGguUEkgLyAyICsgdGhpcy5lbGFwc2VkU2VjICogMC4wMzU7XG4gICAgICAgIGNvbnN0IHIgPSBvdXRlclJpbmdSICsgKGkgJSAyID09PSAwID8gMTIgOiAtOCk7XG4gICAgICAgIGNvbnN0IG54ID0gdGhpcy5kaXNrQ2VudGVyWCArIE1hdGguY29zKGFuZ2xlKSAqIHI7XG4gICAgICAgIGNvbnN0IG55ID0gdGhpcy5kaXNrQ2VudGVyWSArIE1hdGguc2luKGFuZ2xlKSAqIHI7XG4gICAgICAgIG5vZGVQb3NpdGlvbnMucHVzaCh7IHg6IG54LCB5OiBueSwgY29sb3I6IG1vbC5kaXNrQ29sb3JIZXggfSk7XG4gICAgICB9XG5cbiAgICAgIC8vIENvbm5lY3QgYWRqYWNlbnQgc2VlZGVkIG5vZGVzIHdpdGggbHVtaW5vdXMgY29uc3RlbGxhdGlvbiB0aHJlYWRzXG4gICAgICB0aGlzLmNvbnN0ZWxsYXRpb25HZngubGluZVN0eWxlKDEuNCwgMHhjNGI1ZmQsIDAuMzQpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBub2RlUG9zaXRpb25zLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gbm9kZVBvc2l0aW9uc1tpXTtcbiAgICAgICAgY29uc3QgYiA9IG5vZGVQb3NpdGlvbnNbaSArIDFdO1xuICAgICAgICB0aGlzLmNvbnN0ZWxsYXRpb25HZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMuY29uc3RlbGxhdGlvbkdmeC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgICB0aGlzLmNvbnN0ZWxsYXRpb25HZngubGluZVRvKGIueCwgYi55KTtcbiAgICAgICAgdGhpcy5jb25zdGVsbGF0aW9uR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICAgIGlmIChub2RlUG9zaXRpb25zLmxlbmd0aCA+PSAyMSkge1xuICAgICAgICBjb25zdCBmaXJzdCA9IG5vZGVQb3NpdGlvbnNbMF07XG4gICAgICAgIGNvbnN0IGxhc3QgPSBub2RlUG9zaXRpb25zW25vZGVQb3NpdGlvbnMubGVuZ3RoIC0gMV07XG4gICAgICAgIHRoaXMuY29uc3RlbGxhdGlvbkdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5jb25zdGVsbGF0aW9uR2Z4Lm1vdmVUbyhsYXN0LngsIGxhc3QueSk7XG4gICAgICAgIHRoaXMuY29uc3RlbGxhdGlvbkdmeC5saW5lVG8oZmlyc3QueCwgZmlyc3QueSk7XG4gICAgICAgIHRoaXMuY29uc3RlbGxhdGlvbkdmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEdsb3dpbmcgc3RhciBub2Rlc1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBub2RlUG9zaXRpb25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IG4gPSBub2RlUG9zaXRpb25zW2ldO1xuICAgICAgICBjb25zdCBnbG93UHVsc2UgPSAwLjcgKyAwLjMgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiAyLjQgKyBpKTtcbiAgICAgICAgdGhpcy5jb25zdGVsbGF0aW9uR2Z4LmZpbGxTdHlsZShuLmNvbG9yLCAwLjI0ICogZ2xvd1B1bHNlKTtcbiAgICAgICAgdGhpcy5jb25zdGVsbGF0aW9uR2Z4LmZpbGxDaXJjbGUobi54LCBuLnksIDkpO1xuICAgICAgICB0aGlzLmNvbnN0ZWxsYXRpb25HZnguZmlsbFN0eWxlKG4uY29sb3IsIDAuOTIpO1xuICAgICAgICB0aGlzLmNvbnN0ZWxsYXRpb25HZnguZmlsbENpcmNsZShuLngsIG4ueSwgMy42KTtcbiAgICAgICAgdGhpcy5jb25zdGVsbGF0aW9uR2Z4LmZpbGxTdHlsZSgweGZmZmZmZiwgMC44OCk7XG4gICAgICAgIHRoaXMuY29uc3RlbGxhdGlvbkdmeC5maWxsQ2lyY2xlKG4ueCwgbi55LCAxLjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIERyYXcgYWN0aXZlIENvbnN0ZWxsYXRpb24gQmxvb21zICYgc3BpcmFsaW5nIHByZWJpb3RpYyBzZWVkc1xuICAgIHRoaXMuYmxvb21HZnguY2xlYXIoKTtcblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmFjdGl2ZUJsb29tcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYWN0aXZlQmxvb21zW2ldO1xuICAgICAgYi5lbGFwc2VkICs9IGR0O1xuICAgICAgY29uc3QgcCA9IGIuZWxhcHNlZCAvIGIuZHVyYXRpb247XG4gICAgICBpZiAocCA+PSAxKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlQmxvb21zLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGVhc2VPdXQgPSAxIC0gTWF0aC5wb3coMSAtIE1hdGgubWluKDEsIHAgKiAxLjQpLCAzKTtcbiAgICAgIGNvbnN0IGZhZGUgPSBwIDwgMC43MiA/IDEgOiAxIC0gKHAgLSAwLjcyKSAvIDAuMjg7XG5cbiAgICAgIC8vIEV4cGFuZGluZyBoYXJtb25pYyBuZWJ1bGEgcmluZ1xuICAgICAgY29uc3QgcmluZ1IgPSB0aGlzLmRpc2tCYXNlUmFkaXVzICogKDAuNDUgKyBlYXNlT3V0ICogMS4zKTtcbiAgICAgIHRoaXMuYmxvb21HZngubGluZVN0eWxlKDIuNSAqIGZhZGUsIGIubW9sLmRpc2tDb2xvckhleCwgMC42NSAqIGZhZGUpO1xuICAgICAgdGhpcy5ibG9vbUdmeC5zdHJva2VDaXJjbGUodGhpcy5kaXNrQ2VudGVyWCwgdGhpcy5kaXNrQ2VudGVyWSwgcmluZ1IpO1xuXG4gICAgICAvLyBEcmF3IHRoZSBtb2xlY3VsZSdzIGdlb21ldHJpYyBjb25zdGVsbGF0aW9uIGZsb2F0aW5nICYgd2VhdmluZyBvdmVyIHRoZSBkaXNrXG4gICAgICBjb25zdCBtb2xSID0gdGhpcy5kaXNrQmFzZVJhZGl1cyAqICgwLjM1ICsgZWFzZU91dCAqIDAuNDIpO1xuICAgICAgY29uc3Qgcm90ID0gdGhpcy5lbGFwc2VkU2VjICogMC40NTtcbiAgICAgIGNvbnN0IGNvc1IgPSBNYXRoLmNvcyhyb3QpO1xuICAgICAgY29uc3Qgc2luUiA9IE1hdGguc2luKHJvdCk7XG5cbiAgICAgIGNvbnN0IHB0cyA9IGIubW9sLmF0b21zLm1hcCgoYSkgPT4ge1xuICAgICAgICBjb25zdCByeCA9IGEueCAqIGNvc1IgLSBhLnkgKiBzaW5SO1xuICAgICAgICBjb25zdCByeSA9IGEueCAqIHNpblIgKyBhLnkgKiBjb3NSO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHg6IHRoaXMuZGlza0NlbnRlclggKyByeCAqIG1vbFIsXG4gICAgICAgICAgeTogdGhpcy5kaXNrQ2VudGVyWSArIHJ5ICogbW9sUixcbiAgICAgICAgfTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmJsb29tR2Z4LmxpbmVTdHlsZSgyLjIsIGIubW9sLmRpc2tDb2xvckhleCwgMC44NSAqIGZhZGUpO1xuICAgICAgZm9yIChjb25zdCBib25kIG9mIGIubW9sLmJvbmRzKSB7XG4gICAgICAgIGNvbnN0IHAxID0gcHRzW2JvbmQuYV07XG4gICAgICAgIGNvbnN0IHAyID0gcHRzW2JvbmQuYl07XG4gICAgICAgIGlmICghcDEgfHwgIXAyKSBjb250aW51ZTtcbiAgICAgICAgdGhpcy5ibG9vbUdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5ibG9vbUdmeC5tb3ZlVG8ocDEueCwgcDEueSk7XG4gICAgICAgIHRoaXMuYmxvb21HZngubGluZVRvKHAyLngsIHAyLnkpO1xuICAgICAgICB0aGlzLmJsb29tR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cblxuICAgICAgZm9yIChjb25zdCBwdCBvZiBwdHMpIHtcbiAgICAgICAgdGhpcy5ibG9vbUdmeC5maWxsU3R5bGUoYi5tb2wuZGlza0NvbG9ySGV4LCAwLjM1ICogZmFkZSk7XG4gICAgICAgIHRoaXMuYmxvb21HZnguZmlsbENpcmNsZShwdC54LCBwdC55LCA5LjUpO1xuICAgICAgICB0aGlzLmJsb29tR2Z4LmZpbGxTdHlsZSgweGZmZmZmZiwgMC45NSAqIGZhZGUpO1xuICAgICAgICB0aGlzLmJsb29tR2Z4LmZpbGxDaXJjbGUocHQueCwgcHQueSwgMy44KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgc3BpcmFsaW5nIHNlZWRzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYmxvb21TZWVkcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuYmxvb21TZWVkc1tpXTtcbiAgICAgIHMudCArPSBkdCAvIHMuZHVyYXRpb247XG4gICAgICBpZiAocy50ID49IDEpIHtcbiAgICAgICAgdGhpcy5ibG9vbVNlZWRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCB1ID0gMSAtIHMudDtcbiAgICAgIHMueCA9IHUgKiB1ICogcy5zdGFydFggKyAyICogdSAqIHMudCAqIHMuY3RybFggKyBzLnQgKiBzLnQgKiB0aGlzLmRpc2tDZW50ZXJYO1xuICAgICAgcy55ID0gdSAqIHUgKiBzLnN0YXJ0WSArIDIgKiB1ICogcy50ICogcy5jdHJsWSArIHMudCAqIHMudCAqIHRoaXMuZGlza0NlbnRlclk7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGguc2luKHMudCAqIE1hdGguUEkpO1xuICAgICAgdGhpcy5ibG9vbUdmeC5maWxsU3R5bGUocy5jb2xvciwgMC4zMiAqIGFscGhhKTtcbiAgICAgIHRoaXMuYmxvb21HZnguZmlsbENpcmNsZShzLngsIHMueSwgcy5zaXplICogMi4yKTtcbiAgICAgIHRoaXMuYmxvb21HZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjkyICogYWxwaGEpO1xuICAgICAgdGhpcy5ibG9vbUdmeC5maWxsQ2lyY2xlKHMueCwgcy55LCBzLnNpemUpO1xuICAgIH1cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIExhYlNvdW5kc2NhcGUge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGluaXRpYWxNdXRlZCA9IGZhbHNlKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC41NSxcbiAgICAgIG11dGVkOiBpbml0aWFsTXV0ZWQsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ25lYnVsYV9tb2xlY3VsZV9sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGFtYmllbnQ6ICdhc3NldHMvYXVkaW8vbmVidWxhX2FtYmllbnQubXAzJyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSByZXMubG9hZGVkLmluY2x1ZGVzKCdhbWJpZW50Jyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2FtYmllbnQnLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiAxMjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiB0aGlzLmJnbUxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdhbWJpZW50JywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogODAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uc2V0TXV0ZWQobXV0ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGF5VG9uZShcbiAgICBmcmVxOiBudW1iZXIsXG4gICAgZHVyYXRpb246IG51bWJlcixcbiAgICB0eXBlOiBPc2NpbGxhdG9yVHlwZSA9ICdzaW5lJyxcbiAgICBnYWluUGVhayA9IDAuMTYsXG4gICAgZGVsYXkgPSAwLFxuICAgIHNsaWRlVG9GcmVxPzogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBidXMgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIWJ1cykgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lICsgZGVsYXk7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBlbnYgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gdHlwZTtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyk7XG4gICAgaWYgKHNsaWRlVG9GcmVxKSB7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoc2xpZGVUb0ZyZXEsIG5vdyArIGR1cmF0aW9uKTtcbiAgICB9XG5cbiAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgZW52LmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoZ2FpblBlYWssIG5vdyArIDAuMDE4KTtcbiAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZHVyYXRpb24pO1xuXG4gICAgb3NjLmNvbm5lY3QoZW52KTtcbiAgICBlbnYuY29ubmVjdChidXMpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIGR1cmF0aW9uICsgMC4wMik7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg1NDAsIDAuMDc1LCAndHJpYW5nbGUnLCAwLjExLCAwLCA2ODApO1xuICB9XG5cbiAgcGxheVNlbGVjdENhbmRpZGF0ZShpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2NhbGUgPSBbMzkyLjAsIDQ0MC4wLCA1MjMuMjUsIDU4Ny4zM107XG4gICAgY29uc3QgYmFzZSA9IHNjYWxlW2luZGV4ICUgc2NhbGUubGVuZ3RoXTtcbiAgICB0aGlzLnBsYXlUb25lKGJhc2UsIDAuMTYsICdzaW5lJywgMC4xMiwgMCk7XG4gICAgdGhpcy5wbGF5VG9uZShiYXNlICogMS41LCAwLjIsICd0cmlhbmdsZScsIDAuMDYsIDAuMDMpO1xuICB9XG5cbiAgcGxheUhpbnRDaGltZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDY1OS4yNSwgMC4yOCwgJ3NpbmUnLCAwLjE0LCAwKTtcbiAgICB0aGlzLnBsYXlUb25lKDg4MC4wLCAwLjM2LCAnc2luZScsIDAuMTIsIDAuMSk7XG4gIH1cblxuICBwbGF5R2VudGxlTWlzbWF0Y2goKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSgzMTEuMTMsIDAuMTgsICdzaW5lJywgMC4xMSwgMCwgMjc3LjE4KTtcbiAgICB0aGlzLnBsYXlUb25lKDI2MS42MywgMC4yMiwgJ3RyaWFuZ2xlJywgMC4wOCwgMC4xKTtcbiAgfVxuXG4gIHBsYXlDb25zdGVsbGF0aW9uQmxvb20oKTogdm9pZCB7XG4gICAgLy8gRHJlYW15IEx5ZGlhbi9wZW50YXRvbmljIGFzY2VuZGluZyBjb3NtaWMgY2hpbWUgYXJwZWdnaW9cbiAgICBjb25zdCBub3RlcyA9IFszOTIuMCwgNDkzLjg4LCA1ODcuMzMsIDczOS45OSwgNzgzLjk5LCA5ODcuNzddO1xuICAgIG5vdGVzLmZvckVhY2goKG4sIGkpID0+IHtcbiAgICAgIHRoaXMucGxheVRvbmUobiwgMC42MiwgJ3NpbmUnLCAwLjEzLCBpICogMC4wNzUpO1xuICAgICAgdGhpcy5wbGF5VG9uZShuICogMiwgMC40NSwgJ3RyaWFuZ2xlJywgMC4wNCwgaSAqIDAuMDc1ICsgMC4wMik7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5VGllclVubG9jaygpOiB2b2lkIHtcbiAgICBjb25zdCBjaG9yZCA9IFsyNjEuNjMsIDMyOS42MywgMzkyLjAsIDUyMy4yNSwgNjU5LjI1LCA3ODMuOTldO1xuICAgIGNob3JkLmZvckVhY2goKG4sIGkpID0+IHtcbiAgICAgIHRoaXMucGxheVRvbmUobiwgMC44NSwgJ3NpbmUnLCAwLjExLCBpICogMC4wNik7XG4gICAgfSk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBHbG9zc2FyeVRlcm0gfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9URVJNUzogR2xvc3NhcnlUZXJtW10gPSBbXG4gIHtcbiAgICBpZDogJ2FzdHJvY2hlbWlzdCcsXG4gICAgdGVybTogJ0FzdHJvY2hlbWlzdCcsXG4gICAgcHJvbnVuY2lhdGlvbjogJ0FTLXRyb2gtS0VNLWlzdCcsXG4gICAgc2hvcnREZWY6XG4gICAgICAnQSBzY2llbnRpc3Qgd2hvIHN0dWRpZXMgdGhlIGF0b21zIGFuZCBtb2xlY3VsZXMgZmxvYXRpbmcgaW4gb3V0ZXIgc3BhY2VcdTIwMTRpbnNpZGUgbmVidWxhZSwgY29tZXRzLCBhbmQgbmV3Ym9ybiBzb2xhciBzeXN0ZW1zLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdBc3Ryb2NoZW1pc3RzIHVzZSBnaWFudCByYWRpbyB0ZWxlc2NvcGVzIHRvIGRpc2NvdmVyIGluZ3JlZGllbnRzIGZvciB3YXRlciBhbmQgbGlmZSBsaWdodC15ZWFycyBhd2F5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JhZGlvLXNwZWN0cnVtJyxcbiAgICB0ZXJtOiAnUmFkaW8gU3BlY3RydW0nLFxuICAgIHByb251bmNpYXRpb246ICdSQVktZGVlLW9oIFNQRUstdHJ1bScsXG4gICAgc2hvcnREZWY6XG4gICAgICAnQSBncmFwaCBzaG93aW5nIHRoZSBzdHJlbmd0aCBvZiBpbnZpc2libGUgcmFkaW8gd2F2ZXMgY29taW5nIGZyb20gc3BhY2UgYXQgZGlmZmVyZW50IGZyZXF1ZW5jaWVzLCBsaWtlIHR1bmluZyBhIGNvc21pYyByYWRpbyBkaWFsLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdFdmVyeSBzcGlrZSBvbiB0aGUgcmFkaW8gc3BlY3RydW0gZ3JhcGggaXMgYSBnbG93aW5nIGNsdWUgcG9pbnRpbmcgdG8gYSBzcGVjaWZpYyBtb2xlY3VsZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtaWxsaW1ldGVyLXdhdmUnLFxuICAgIHRlcm06ICdNaWxsaW1ldGVyLVdhdmUnLFxuICAgIHByb251bmNpYXRpb246ICdNSUwtaWgtbWVlLXRlciB3YXl2JyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdIaWdoLWZyZXF1ZW5jeSByYWRpbyB3YXZlcyAoYXJvdW5kIDMwIHRvIDMwMCBHSHopIHdob3NlIHdhdmVsZW5ndGhzIGFyZSBvbmx5IGEgZmV3IG1pbGxpbWV0ZXJzIGxvbmdcdTIwMTRwZXJmZWN0IGZvciBzcG90dGluZyBjb2xkIG1vbGVjdWxlcyBpbiBkYXJrIHNwYWNlIGNsb3Vkcy4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnVW5saWtlIHZpc2libGUgbGlnaHQsIG1pbGxpbWV0ZXItd2F2ZXMgcGFzcyByaWdodCB0aHJvdWdoIHRoaWNrIGNvc21pYyBkdXN0IHNvIHRlbGVzY29wZXMgY2FuIHBlZXIgaW5zaWRlIHN0YXIgbnVyc2VyaWVzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JvdGF0aW9uLWZpbmdlcnByaW50JyxcbiAgICB0ZXJtOiAnUm90YXRpb24gRmluZ2VycHJpbnQnLFxuICAgIHByb251bmNpYXRpb246ICdyb2gtVEFZLXNodW4gRklORy1nZXItcHJpbnQnLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ1RoZSB1bmlxdWUgc2V0IG9mIHJhZGlvIGZyZXF1ZW5jaWVzIGEgbW9sZWN1bGUgZW1pdHMgYXMgaXQgdHVtYmxlcyBhbmQgc3BpbnMgaW4gc3BhY2UuIE5vIHR3byBtb2xlY3VsZXMgc2hhcmUgdGhlIGV4YWN0IHNhbWUgcGF0dGVybiEnLFxuICAgIGV4YW1wbGU6XG4gICAgICAnSnVzdCBsaWtlIGEgYmFyY29kZSBhdCBhIGdyb2Nlcnkgc3RvcmUsIGEgbW9sZWN1bGVcdTIwMTlzIHJvdGF0aW9uIGZpbmdlcnByaW50IHRlbGxzIHNjaWVudGlzdHMgZXhhY3RseSB3aGF0IGl0IGlzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21vbGVjdWxhci1jbG91ZCcsXG4gICAgdGVybTogJ01vbGVjdWxhciBDbG91ZCcsXG4gICAgcHJvbnVuY2lhdGlvbjogJ21vaC1MRUsteW9vLWxlciBrbG93ZCcsXG4gICAgc2hvcnREZWY6XG4gICAgICAnQSB2YXN0LCBmcmVlemluZy1jb2xkIG5lYnVsYSBvZiBnYXMgYW5kIG1pY3Jvc2NvcGljIGR1c3QgKG9mdGVuIC0yNjBcdTAwQjBDKSB3aGVyZSBuZXcgc3RhcnMgYW5kIHBsYW5ldHMgYXJlIGJvcm4uJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ1RoZSBPcmlvbiBOZWJ1bGEgYW5kIFRhdXJ1cyBNb2xlY3VsYXIgQ2xvdWQgYXJlIGZhbW91cyBzdGFyLWZvcm1pbmcgbW9sZWN1bGFyIGNsb3VkcyBwYWNrZWQgd2l0aCBjb3NtaWMgY2hlbWlzdHJ5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2R1c3QtZ3JhaW4nLFxuICAgIHRlcm06ICdJbnRlcnN0ZWxsYXIgRHVzdCBHcmFpbicsXG4gICAgcHJvbnVuY2lhdGlvbjogJ2luLXRlci1TVEVMLWVyIGR1c3QgZ3JheW4nLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ0EgdGlueSBzcGVjayBvZiByb2NreSBzaWxpY2F0ZSBvciBjYXJib25cdTIwMTRzbWFsbGVyIHRoYW4gYSBncmFpbiBvZiBzbW9rZVx1MjAxNGNvYXRlZCBpbiBmcm96ZW4gaWNlIHRoYXQgYWN0cyBsaWtlIGEgbWljcm9zY29waWMgY2hlbWlzdHJ5IHdvcmtiZW5jaCBpbiBzcGFjZS4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnQXRvbXMgbGFuZCBvbiBhIGNvbGQgZHVzdCBncmFpbiwgYnVtcCBpbnRvIG5laWdoYm9ycywgYW5kIGxpbmsgdXAgaW50byB3YXRlciBpY2UsIG1ldGhhbm9sLCBhbmQgY29tcGxleCBvcmdhbmljcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXRhbHlzaXMnLFxuICAgIHRlcm06ICdDYXRhbHlzaXMnLFxuICAgIHByb251bmNpYXRpb246ICdrdWgtVEFMLWloLXNpcycsXG4gICAgc2hvcnREZWY6XG4gICAgICAnU3BlZWRpbmcgdXAgYSBjaGVtaWNhbCByZWFjdGlvbiBieSBnaXZpbmcgYXRvbXMgYSBoZWxwZnVsIHN1cmZhY2UgdG8gbWVldCBvbiwgd2l0aG91dCB1c2luZyB1cCB0aGUgc3VyZmFjZSBpdHNlbGYuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0NvbGQgZHVzdCBncmFpbnMgY2F0YWx5emUgaHlkcm9nZW4gYW5kIG94eWdlbiBhdG9tcyBpbnRvIHdhdGVyIGljZSBldmVuIGluIHRoZSBmcmVlemluZyB2YWN1dW0gb2Ygc3BhY2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnb3JnYW5pYy1tb2xlY3VsZScsXG4gICAgdGVybTogJ09yZ2FuaWMgTW9sZWN1bGUnLFxuICAgIHByb251bmNpYXRpb246ICdvci1HQU4taWsgTU9MLXVoLWt5b29sJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdBIGNhcmJvbi1iYXNlZCBtb2xlY3VsZVx1MjAxNG9mdGVuIGNvbWJpbmVkIHdpdGggaHlkcm9nZW4sIG94eWdlbiwgb3Igbml0cm9nZW5cdTIwMTR0aGF0IGZvcm1zIHRoZSBjaGVtaWNhbCBmcmFtZXdvcmsgZm9yIGNvbXBsZXggY2hlbWlzdHJ5IGFuZCBsaXZpbmcgdGhpbmdzLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdNZXRoYW5vbCwgZXRoYW5vbCwgYW5kIHNpbXBsZSBzdWdhcnMgYXJlIG9yZ2FuaWMgbW9sZWN1bGVzIGFzdHJvbm9tZXJzIGhhdmUgZGV0ZWN0ZWQgZHJpZnRpbmcgYmV0d2VlbiBzdGFycy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwYWgnLFxuICAgIHRlcm06ICdQQUggKFBvbHljeWNsaWMgQXJvbWF0aWMgSHlkcm9jYXJib24pJyxcbiAgICBwcm9udW5jaWF0aW9uOiAncG9sLWVlLVNZLWtsaWsgYWlyLW9oLU1BVC1paycsXG4gICAgc2hvcnREZWY6XG4gICAgICAnU3R1cmR5LCBmbGF0IGhvbmV5Y29tYiByaW5ncyBtYWRlIG9mIGNhcmJvbiBhbmQgaHlkcm9nZW4gYXRvbXMuIFBBSHMgaG9sZCB1cCB0byAxNSUgb2YgYWxsIGNhcmJvbiBpbiBvdXIgZ2FsYXh5IScsXG4gICAgZXhhbXBsZTpcbiAgICAgICdOYXBodGhhbGVuZSBhbmQgcHlyZW5lIGFyZSBQQUhzXHUyMDE0dG91Z2ggbW9sZWN1bGFyIGJ1aWxkaW5nIGJsb2NrcyB0aGF0IHN1cnZpdmUgaGFyc2ggc3RhcmxpZ2h0IGluIHNwYWNlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2J1Y2t5YmFsbCcsXG4gICAgdGVybTogJ0J1Y2t5YmFsbCAoQzYwKScsXG4gICAgcHJvbnVuY2lhdGlvbjogJ0JVSy1lZS1iYXdsJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdBIGhvbGxvdyBzb2NjZXItYmFsbC1zaGFwZWQgY2FnZSBtYWRlIG9mIDYwIGNhcmJvbiBhdG9tcyBsaW5rZWQgaW4gcGVudGFnb25zIGFuZCBoZXhhZ29uc1x1MjAxNG9mZmljaWFsbHkgbmFtZWQgQnVja21pbnN0ZXJmdWxsZXJlbmUuJyxcbiAgICBleGFtcGxlOlxuICAgICAgJ0J1Y2t5YmFsbHMgYXJlIGFtb25nIHRoZSBsYXJnZXN0IHNpbmdsZSBtb2xlY3VsZXMgZXZlciBkZXRlY3RlZCBmbG9hdGluZyBpbiBpbnRlcnN0ZWxsYXIgc3BhY2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncHJlYmlvdGljJyxcbiAgICB0ZXJtOiAnUHJlYmlvdGljIENoZW1pc3RyeScsXG4gICAgcHJvbnVuY2lhdGlvbjogJ3ByZWUtYnktT1QtaWsgS0VNLWloLXN0cmVlJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdUaGUgbmF0dXJhbCBcImJlZm9yZS1saWZlXCIgY2hlbWljYWwgcmVjaXBlcyB0aGF0IGNyZWF0ZSB0aGUgYnVpbGRpbmcgYmxvY2tzIG9mIHByb3RlaW5zLCBSTkEsIGFuZCBjZWxsIG1lbWJyYW5lcyBiZWZvcmUgbGlmZSBldmVuIGJlZ2lucy4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnRm9ybWFtaWRlIGFuZCBhbWlub2FjZXRvbml0cmlsZSBhcmUgcHJlYmlvdGljIG1vbGVjdWxlcyB0aGF0IGhlbHAgYnVpbGQgYW1pbm8gYWNpZHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYW1pbm8tYWNpZCcsXG4gICAgdGVybTogJ0FtaW5vIEFjaWQnLFxuICAgIHByb251bmNpYXRpb246ICd1aC1NRUUtbm9oIEFTLWlkJyxcbiAgICBzaG9ydERlZjpcbiAgICAgICdTbWFsbCBvcmdhbmljIGJ1aWxkaW5nIGJsb2NrcyB0aGF0IHNuYXAgdG9nZXRoZXIgbGlrZSBiZWFkcyBvbiBhIHN0cmluZyB0byBidWlsZCB0aGUgcHJvdGVpbnMgaW5zaWRlIGV2ZXJ5IGxpdmluZyBvcmdhbmlzbS4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnR2x5Y2luZSBpcyB0aGUgc2ltcGxlc3QgYW1pbm8gYWNpZFx1MjAxNGFuZCBzY2llbnRpc3RzIGhhdmUgZm91bmQgaXQgaW4gY29tZXRzIGFuZCBtZXRlb3JpdGVzIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Byb3RvcGxhbmV0YXJ5LWRpc2snLFxuICAgIHRlcm06ICdQcm90b3BsYW5ldGFyeSBEaXNrJyxcbiAgICBwcm9udW5jaWF0aW9uOiAncHJvaC10b2gtUExBTi1paC10YWlyLWVlIGRpc2snLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ0Egc3dpcmxpbmcgcGFuY2FrZSBvZiBnYXMsIGljZSwgYW5kIGR1c3Qgb3JiaXRpbmcgYSBuZXdib3JuIHN0YXIsIHdoZXJlIHBlYmJsZXMgc2xvd2x5IGNsdW1wIHRvZ2V0aGVyIHRvIGJ1aWxkIHBsYW5ldHMsIG1vb25zLCBhbmQgY29tZXRzLicsXG4gICAgZXhhbXBsZTpcbiAgICAgICdNb2xlY3VsZXMgbWFkZSBpbiB0aGUgY29sZCBjbG91ZCByYWluIGRvd24gaW50byB0aGUgcHJvdG9wbGFuZXRhcnkgZGlzaywgc2VlZGluZyBiYWJ5IHBsYW5ldHMgd2l0aCB3YXRlciBhbmQgb3JnYW5pY3MuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmFkaW8tdGVsZXNjb3BlJyxcbiAgICB0ZXJtOiAnUmFkaW8gVGVsZXNjb3BlJyxcbiAgICBwcm9udW5jaWF0aW9uOiAnUkFZLWRlZS1vaCBURUwtdWgtc2tvaHAnLFxuICAgIHNob3J0RGVmOlxuICAgICAgJ0Egc2Vuc2l0aXZlIGRpc2ggYW50ZW5uYSAob3IgYXJyYXkgb2YgZGlzaGVzIGxpa2UgQUxNQSBpbiBDaGlsZSkgdGhhdCBjb2xsZWN0cyBmYWludCByYWRpbyB3YXZlcyBmcm9tIHNwYWNlIGluc3RlYWQgb2YgdmlzaWJsZSBsaWdodC4nLFxuICAgIGV4YW1wbGU6XG4gICAgICAnQnkgbGlua2luZyA2NiByYWRpbyBkaXNoZXMgdG9nZXRoZXIsIEFMTUEgY2FuIG1hcCB0aW55IGdsb3dpbmcgbW9sZWN1bGVzIGluc2lkZSBkaXN0YW50IHBsYW5ldC1mb3JtaW5nIGRpc2tzLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfTUFQOiBSZWNvcmQ8c3RyaW5nLCBHbG9zc2FyeVRlcm0+ID0gT2JqZWN0LmZyb21FbnRyaWVzKFxuICBHTE9TU0FSWV9URVJNUy5tYXAoKGcpID0+IFtnLmlkLCBnXSksXG4pO1xuIiwgImltcG9ydCB0eXBlIHsgQ29uY2VwdFBvcHVwLCBUdXRvcmlhbFN0ZXAgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICBiYWRnZTogJ1N0ZXAgMSBvZiAzIFx1MjAyMiBXZWxjb21lJyxcbiAgICB0aXRsZTogJ1dlbGNvbWUsIEFzdHJvY2hlbWlzdCEnLFxuICAgIGJvZHk6ICdEZWVwIGluc2lkZSBmcmVlemluZyBzdGFyLWZvcm1pbmcgY2xvdWRzLCBtaWNyb3Njb3BpYyBkdXN0IGdyYWlucyBhY3QgbGlrZSB0aW55IGNoZW1pc3RyeSBiZW5jaGVzXHUyMDE0YnVpbGRpbmcgd2F0ZXIgaWNlLCBzdWdhcnMsIGFuZCBldmVuIHRoZSBpbmdyZWRpZW50cyBmb3IgbGlmZSBsb25nIGJlZm9yZSBwbGFuZXRzIGZvcm0uIFlvdXIgam9iIGlzIHRvIGxpc3RlbiB0byB0aGUgY29zbW9zIGFuZCBjYXRhbG9nIG92ZXIgMjAgcmVhbCBpbnRlcnN0ZWxsYXIgbW9sZWN1bGVzIGF0IHlvdXIgb3duIHJlbGF4ZWQgcGFjZS4nLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ2Rpc2snLFxuICB9LFxuICB7XG4gICAgYmFkZ2U6ICdTdGVwIDIgb2YgMyBcdTIwMjIgUmFkaW8gU3BlY3RyYScsXG4gICAgdGl0bGU6ICdSZWFkaW5nIGEgUmFkaW8gRmluZ2VycHJpbnQnLFxuICAgIGJvZHk6ICdNb2xlY3VsZXMgdHVtYmxpbmcgaW4gc3BhY2UgYnJvYWRjYXN0IGZhaW50IG1pbGxpbWV0ZXItd2F2ZSByYWRpbyBzaWduYWxzIGF0IGV4YWN0IGZyZXF1ZW5jaWVzIChtZWFzdXJlZCBpbiBHSHopLiBUaGUgZ2xvd2luZyB2aW9sZXQgcGVha3Mgb24gdGhlIFJhZGlvIFNwZWN0cm9tZXRlciBzaG93IHRoZSBteXN0ZXJ5IHNpZ25hbCBhcnJpdmluZyBmcm9tIHRoZSBjbG91ZC4nLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ3NwZWN0cnVtJyxcbiAgfSxcbiAge1xuICAgIGJhZGdlOiAnU3RlcCAzIG9mIDMgXHUyMDIyIENvbXBhcmUgJiBCbG9vbScsXG4gICAgdGl0bGU6ICdDb21wYXJlLCBNYXRjaCAmIFNlZWQgdGhlIERpc2snLFxuICAgIGJvZHk6ICdUYXAgYW55IGNhbmRpZGF0ZSBtb2xlY3VsZSB0byBvdmVybGF5IGl0cyBkYXNoZWQgY3lhbiBwZWFrcyBvbnRvIHRoZSBncmFwaC4gV2hlbiB0aGUgcGVha3MgbGluZSB1cCwgdGFwIENvbmZpcm0gTWF0Y2ghIEV2ZXJ5IG1hdGNoIHRyaWdnZXJzIGEgQ29uc3RlbGxhdGlvbiBCbG9vbSB0aGF0IHdlYXZlcyB0aGUgbW9sZWN1bGUgaW50byB0aGUgc2t5IGFuZCBzZWVkcyB5b3VyIG5ld2Jvcm4gcHJvdG9wbGFuZXRhcnkgZGlzay4gTmVlZCBoZWxwPyBHZW50bGUgSGludCBpcyBhbHdheXMgZnJlZS4nLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ2NhbmRpZGF0ZXMnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfUE9QVVBTOiBSZWNvcmQ8c3RyaW5nLCBDb25jZXB0UG9wdXA+ID0ge1xuICBzcGVjdHJvc2NvcHk6IHtcbiAgICBpZDogJ3NwZWN0cm9zY29weScsXG4gICAgYmFkZ2U6ICdOZXcgU3lzdGVtIFx1MjAyMiBNaWxsaW1ldGVyLVdhdmUgU3BlY3Ryb3Njb3B5JyxcbiAgICB0aXRsZTogJ0xpc3RlbmluZyB0byBTcGlubmluZyBNb2xlY3VsZXMnLFxuICAgIGJvZHk6ICdJbiBhIGRhcmsgbmVidWxhLCB2aXNpYmxlIGxpZ2h0IGlzIGJsb2NrZWQgYnkgZHVzdFx1MjAxNGJ1dCBtaWxsaW1ldGVyLXdhdmUgcmFkaW8gd2F2ZXMgc2hpbmUgcmlnaHQgdGhyb3VnaCEgRWFjaCBtb2xlY3VsZSBzcGlucyBhdCBpdHMgb3duIGV4YWN0IHNwZWVkcywgY3JlYXRpbmcgYSB1bmlxdWUgXCJyYWRpbyBiYXJjb2RlXCIgb2YgZnJlcXVlbmN5IHBlYWtzIGluIGdpZ2FoZXJ0eiAoR0h6KS4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnUmVhbCBhc3Ryb2NoZW1pc3RzIGF0IG9ic2VydmF0b3JpZXMgbGlrZSBBTE1BIChpbiB0aGUgQXRhY2FtYSBEZXNlcnQsIENoaWxlKSBtYXRjaCB0aGVzZSBleGFjdCBHSHogc3Bpa2VzIHRvIGlkZW50aWZ5IG1vbGVjdWxlcyBodW5kcmVkcyBvZiBsaWdodC15ZWFycyBhd2F5LicsXG4gICAgdGVybXM6IFsncmFkaW8tc3BlY3RydW0nLCAnbWlsbGltZXRlci13YXZlJywgJ3JvdGF0aW9uLWZpbmdlcnByaW50JywgJ3JhZGlvLXRlbGVzY29wZSddLFxuICB9LFxuICBjYXRhbHlzaXM6IHtcbiAgICBpZDogJ2NhdGFseXNpcycsXG4gICAgYmFkZ2U6ICdOZXcgQ29uY2VwdCBcdTIwMjIgRHVzdCBHcmFpbiBDYXRhbHlzaXMnLFxuICAgIHRpdGxlOiAnTWljcm9zY29waWMgQ2hlbWlzdHJ5IEJlbmNoZXMnLFxuICAgIGJvZHk6ICdFbXB0eSBzcGFjZSBpcyBzbyBzcHJlYWQgb3V0IHRoYXQgdHdvIGF0b21zIHJhcmVseSBjb2xsaWRlIG9uIHRoZWlyIG93bi4gSW5zdGVhZCwgYXRvbXMgc3RpY2sgdG8gdGhlIGljeSBzdXJmYWNlIG9mIG1pY3Jvc2NvcGljIGludGVyc3RlbGxhciBkdXN0IGdyYWlucyEgVGhlcmUsIHRoZXkgaG9wIGFjcm9zcyB0aGUgZnJvc3QgYW5kIGxpbmsgaW50byBmb3JtYWxkZWh5ZGUsIG1ldGhhbm9sLCBhbmQgbGFyZ2VyIG9yZ2FuaWNzLicsXG4gICAgcmVhbFdvcmxkRmFjdDpcbiAgICAgICdXaXRob3V0IGljeSBkdXN0IGdyYWlucyBhY3RpbmcgYXMgY2F0YWx5c3RzLCBtb2xlY3VsYXIgY2xvdWRzIGNvdWxkIG5ldmVyIGJ1aWxkIHRoZSB3YXRlciBhbmQgY2FyYm9uLXJpY2ggaWNlcyB0aGF0IGxhdGVyIGNvYXQgY29tZXRzLicsXG4gICAgdGVybXM6IFsnZHVzdC1ncmFpbicsICdjYXRhbHlzaXMnLCAnbW9sZWN1bGFyLWNsb3VkJ10sXG4gIH0sXG4gIGFyb21hdGljczoge1xuICAgIGlkOiAnYXJvbWF0aWNzJyxcbiAgICBiYWRnZTogJ1RpZXIgMiBVbmxvY2tlZCBcdTIwMjIgQ29tcGxleCBPcmdhbmljcyAmIFBBSHMnLFxuICAgIHRpdGxlOiAnQ2FyYm9uIFJpbmdzICYgQ29zbWljIEJ1Y2t5YmFsbHMnLFxuICAgIGJvZHk6ICdBcyBhIG1vbGVjdWxhciBjbG91ZCB3YXJtcyBuZWFyIG5ld2Jvcm4gc3RhcnMsIHNpbXBsZSBpY2VzIHJlYWN0IGludG8gY29tcGxleCBvcmdhbmljIG1vbGVjdWxlc1x1MjAxNGluY2x1ZGluZyBhbGNvaG9scywgc3VnYXJzLCBob25leWNvbWItc2hhcGVkIFBBSHMgKFBvbHljeWNsaWMgQXJvbWF0aWMgSHlkcm9jYXJib25zKSwgYW5kIGdpYW50IDYwLWNhcmJvbiBCdWNreWJhbGxzIScsXG4gICAgcmVhbFdvcmxkRmFjdDpcbiAgICAgICdTY2llbnRpc3RzIGVzdGltYXRlIHRoYXQgc3R1cmR5IGNhcmJvbiByaW5ncyBjYWxsZWQgUEFIcyBsb2NrIHVwIG5lYXJseSAxNSUgb2YgYWxsIGNhcmJvbiBpbiB0aGUgTWlsa3kgV2F5IGdhbGF4eS4nLFxuICAgIHRlcm1zOiBbJ29yZ2FuaWMtbW9sZWN1bGUnLCAncGFoJywgJ2J1Y2t5YmFsbCddLFxuICB9LFxuICBzZWVkaW5nOiB7XG4gICAgaWQ6ICdzZWVkaW5nJyxcbiAgICBiYWRnZTogJ1RpZXIgMyBVbmxvY2tlZCBcdTIwMjIgUHJlYmlvdGljIERpc2sgU2VlZGluZycsXG4gICAgdGl0bGU6ICdTZWVkaW5nIGEgTmV3Ym9ybiBTb2xhciBTeXN0ZW0nLFxuICAgIGJvZHk6ICdHcmF2aXR5IHB1bGxzIHRoZSBlbnJpY2hlZCBjbG91ZCBpbnRvIGEgc3dpcmxpbmcgcHJvdG9wbGFuZXRhcnkgZGlzayBhcm91bmQgYSBiYWJ5IHN0YXIuIFByZWJpb3RpYyBtb2xlY3VsZXNcdTIwMTRpbmNsdWRpbmcgYW1pbm8tYWNpZCBwcmVjdXJzb3JzIGxpa2UgZm9ybWFtaWRlLCBhbWlub2FjZXRvbml0cmlsZSwgYW5kIGdseWNpbmVcdTIwMTRyYWluIGRvd24gb250byBmb3JtaW5nIGNvbWV0cyBhbmQgeW91bmcgd29ybGRzIScsXG4gICAgcmVhbFdvcmxkRmFjdDpcbiAgICAgICdTcGFjZSBtaXNzaW9ucyBsaWtlIFJvc2V0dGEgYW5kIE9TSVJJUy1SRXggZm91bmQgZ2x5Y2luZSBhbmQgb3JnYW5pYyBwcmVjdXJzb3JzIHByZXNlcnZlZCBpbnNpZGUgcmVhbCBjb21ldHMgYW5kIGFzdGVyb2lkcy4nLFxuICAgIHRlcm1zOiBbJ3ByZWJpb3RpYycsICdhbWluby1hY2lkJywgJ3Byb3RvcGxhbmV0YXJ5LWRpc2snXSxcbiAgfSxcbn07XG4iLCAiaW1wb3J0IHR5cGUgeyBFbGVtZW50U3ltYm9sLCBNb2xlY3VsZURlZiB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEVMRU1FTlRfU1RZTEU6IFJlY29yZDxcbiAgRWxlbWVudFN5bWJvbCxcbiAgeyBmaWxsOiBzdHJpbmc7IGdsb3c6IHN0cmluZzsgcmFkaXVzOiBudW1iZXI7IHRleHRDb2xvcjogc3RyaW5nIH1cbj4gPSB7XG4gIEg6IHsgZmlsbDogJyNlOGY2ZmYnLCBnbG93OiAnIzdkZDNmYycsIHJhZGl1czogNi41LCB0ZXh0Q29sb3I6ICcjMTIwODI0JyB9LFxuICBDOiB7IGZpbGw6ICcjNWNlMWU2JywgZ2xvdzogJyMyMmQzZWUnLCByYWRpdXM6IDkuNSwgdGV4dENvbG9yOiAnIzBjMTYyNCcgfSxcbiAgTzogeyBmaWxsOiAnI2ZmNmI5ZCcsIGdsb3c6ICcjZjQzZjVlJywgcmFkaXVzOiA5LjIsIHRleHRDb2xvcjogJyMxYTA2MTQnIH0sXG4gIE46IHsgZmlsbDogJyM5YjhjZmYnLCBnbG93OiAnIzgxOGNmOCcsIHJhZGl1czogOS4yLCB0ZXh0Q29sb3I6ICcjMTIwODI0JyB9LFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBNb2xlY3VsZVJlbmRlck9wdHMge1xuICBzaG93TGFiZWxzPzogYm9vbGVhbjtcbiAgc2NhbGU/OiBudW1iZXI7XG4gIGhpZ2hsaWdodD86IGJvb2xlYW47XG4gIGFjY2VudENvbG9yPzogc3RyaW5nO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZHJhd01vbGVjdWxlVG9DYW52YXMoXG4gIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsXG4gIG1vbDogTW9sZWN1bGVEZWYsXG4gIG9wdHM6IE1vbGVjdWxlUmVuZGVyT3B0cyA9IHt9LFxuKTogdm9pZCB7XG4gIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICBpZiAoIWN0eCkgcmV0dXJuO1xuXG4gIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICBjb25zdCBjc3NXID0gY2FudmFzLmNsaWVudFdpZHRoIHx8IGNhbnZhcy53aWR0aCB8fCAxMjA7XG4gIGNvbnN0IGNzc0ggPSBjYW52YXMuY2xpZW50SGVpZ2h0IHx8IGNhbnZhcy5oZWlnaHQgfHwgODQ7XG4gIGlmIChjYW52YXMud2lkdGggIT09IE1hdGgucm91bmQoY3NzVyAqIGRwcikgfHwgY2FudmFzLmhlaWdodCAhPT0gTWF0aC5yb3VuZChjc3NIICogZHByKSkge1xuICAgIGNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQoY3NzVyAqIGRwcik7XG4gICAgY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQoY3NzSCAqIGRwcik7XG4gIH1cblxuICBjdHguc2F2ZSgpO1xuICBjdHguc2NhbGUoZHByLCBkcHIpO1xuICBjdHguY2xlYXJSZWN0KDAsIDAsIGNzc1csIGNzc0gpO1xuXG4gIGNvbnN0IGN4ID0gY3NzVyAqIDAuNTtcbiAgY29uc3QgY3kgPSBjc3NIICogMC41O1xuICBjb25zdCByYWRpdXMgPSBNYXRoLm1pbihjc3NXLCBjc3NIKSAqIDAuMzkgKiAob3B0cy5zY2FsZSA/PyAxKTtcbiAgY29uc3Qgc2hvd0xhYmVscyA9IG9wdHMuc2hvd0xhYmVscyA/PyB0cnVlO1xuICBjb25zdCBhY2NlbnQgPSBvcHRzLmFjY2VudENvbG9yID8/IG1vbC5kaXNrQ29sb3I7XG5cbiAgLy8gU29mdCBuZWJ1bGEgaGFsbyBiZWhpbmQgbW9sZWN1bGVcbiAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgY3ksIDQsIGN4LCBjeSwgcmFkaXVzICogMS4zNSk7XG4gIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGAke2FjY2VudH0zNmApO1xuICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxOCwgOCwgMzYsIDApJyk7XG4gIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICBjdHguZmlsbFJlY3QoMCwgMCwgY3NzVywgY3NzSCk7XG5cbiAgY29uc3QgcHRzID0gbW9sLmF0b21zLm1hcCgoYSkgPT4gKHtcbiAgICB4OiBjeCArIGEueCAqIHJhZGl1cyxcbiAgICB5OiBjeSArIGEueSAqIHJhZGl1cyxcbiAgICBlbDogYS5lbCxcbiAgfSkpO1xuXG4gIC8vIERyYXcgYm9uZHNcbiAgZm9yIChjb25zdCBib25kIG9mIG1vbC5ib25kcykge1xuICAgIGNvbnN0IHAxID0gcHRzW2JvbmQuYV07XG4gICAgY29uc3QgcDIgPSBwdHNbYm9uZC5iXTtcbiAgICBpZiAoIXAxIHx8ICFwMikgY29udGludWU7XG5cbiAgICBjb25zdCBkeCA9IHAyLnggLSBwMS54O1xuICAgIGNvbnN0IGR5ID0gcDIueSAtIHAxLnk7XG4gICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgY29uc3QgbnggPSAtZHkgLyBsZW47XG4gICAgY29uc3QgbnkgPSBkeCAvIGxlbjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGFjY2VudDtcbiAgICBjdHguc2hhZG93Qmx1ciA9IG9wdHMuaGlnaGxpZ2h0ID8gMTAgOiA2O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGJvbmQuYXJvbWF0aWMgPyBgJHthY2NlbnR9ZGRgIDogJ3JnYmEoMjI0LCAyMTIsIDI1NSwgMC44MiknO1xuXG4gICAgY29uc3Qgb3JkZXIgPSBib25kLm9yZGVyID8/IDE7XG4gICAgaWYgKG9yZGVyID09PSAxKSB7XG4gICAgICBjdHgubGluZVdpZHRoID0gYm9uZC5hcm9tYXRpYyA/IDIuMSA6IDIuMztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocDEueCwgcDEueSk7XG4gICAgICBjdHgubGluZVRvKHAyLngsIHAyLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH0gZWxzZSBpZiAob3JkZXIgPT09IDIpIHtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjk7XG4gICAgICBmb3IgKGNvbnN0IG9mZiBvZiBbLTIuNiwgMi42XSkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocDEueCArIG54ICogb2ZmLCBwMS55ICsgbnkgKiBvZmYpO1xuICAgICAgICBjdHgubGluZVRvKHAyLnggKyBueCAqIG9mZiwgcDIueSArIG55ICogb2ZmKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAob3JkZXIgPT09IDMpIHtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICBmb3IgKGNvbnN0IG9mZiBvZiBbLTMuNCwgMCwgMy40XSkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocDEueCArIG54ICogb2ZmLCBwMS55ICsgbnkgKiBvZmYpO1xuICAgICAgICBjdHgubGluZVRvKHAyLnggKyBueCAqIG9mZiwgcDIueSArIG55ICogb2ZmKTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgLy8gU3VidGxlIGFyb21hdGljIGlubmVyIGdsb3cgY2lyY2xlIGZvciBDNjAgLyBiZW56ZW5lXG4gIGlmIChtb2wuaXNCdWNreWJhbGwpIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGAke2FjY2VudH02NmA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguc2V0TGluZURhc2goWzMsIDNdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIHJhZGl1cyAqIDAuNTQsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8vIERyYXcgYXRvbXNcbiAgY29uc3QgYXRvbVNjYWxlID0gTWF0aC5tYXgoMC42NSwgTWF0aC5taW4oMS4wNSwgTWF0aC5taW4oY3NzVywgY3NzSCkgLyA5NikpO1xuICBjb25zdCBjb21wYWN0ID0gbW9sLmF0b21zLmxlbmd0aCA+IDk7XG5cbiAgZm9yIChjb25zdCBwIG9mIHB0cykge1xuICAgIGNvbnN0IHN0ID0gRUxFTUVOVF9TVFlMRVtwLmVsXTtcbiAgICBjb25zdCByID0gc3QucmFkaXVzICogYXRvbVNjYWxlICogKGNvbXBhY3QgPyAwLjY4IDogMSk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IHN0Lmdsb3c7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSBvcHRzLmhpZ2hsaWdodCA/IDEyIDogODtcbiAgICBjdHguZmlsbFN0eWxlID0gc3QuZmlsbDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhwLngsIHAueSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBJbm5lciBzcGVjdWxhciBoaWdobGlnaHRcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwyNTUsMjU1LDAuNDUpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhwLnggLSByICogMC4yOCwgcC55IC0gciAqIDAuMjgsIHIgKiAwLjI4LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGlmIChzaG93TGFiZWxzICYmICFjb21wYWN0ICYmIHIgPj0gNikge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHN0LnRleHRDb2xvcjtcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDgsIE1hdGgucm91bmQociAqIDEuMTUpKX1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChwLmVsLCBwLngsIHAueSArIDAuNSk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBjdHgucmVzdG9yZSgpO1xufVxuIiwgImltcG9ydCB0eXBlIHsgTW9sZWN1bGVEZWYsIFNwZWN0cmFsUGVhayB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgRlJFUV9NSU4gPSA3NTtcbmNvbnN0IEZSRVFfTUFYID0gMzY1O1xuXG5leHBvcnQgaW50ZXJmYWNlIFNwZWN0cnVtUmVuZGVyU3RhdGUge1xuICB0YXJnZXQ6IE1vbGVjdWxlRGVmO1xuICBvdmVybGF5OiBNb2xlY3VsZURlZiB8IG51bGw7XG4gIGhpbnRQZWFrSW5kZXg6IG51bWJlciB8IG51bGw7XG4gIG1hdGNoZWQ6IGJvb2xlYW47XG4gIHNjYW5QaGFzZTogbnVtYmVyOyAvLyAwLi4xIGFuaW1hdGVkIHNjYW5saW5lXG59XG5cbmZ1bmN0aW9uIGZyZXFUb1goZnJlcTogbnVtYmVyLCBwYWRMOiBudW1iZXIsIHBsb3RXOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCB0ID0gKGZyZXEgLSBGUkVRX01JTikgLyAoRlJFUV9NQVggLSBGUkVRX01JTik7XG4gIHJldHVybiBwYWRMICsgTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdCkpICogcGxvdFc7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBkcmF3U3BlY3RydW1Ub0NhbnZhcyhcbiAgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCxcbiAgc3RhdGU6IFNwZWN0cnVtUmVuZGVyU3RhdGUsXG4pOiB2b2lkIHtcbiAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gIGlmICghY3R4KSByZXR1cm47XG5cbiAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gIGNvbnN0IGNzc1cgPSBjYW52YXMuY2xpZW50V2lkdGggfHwgY2FudmFzLndpZHRoIHx8IDQ2MDtcbiAgY29uc3QgY3NzSCA9IGNhbnZhcy5jbGllbnRIZWlnaHQgfHwgY2FudmFzLmhlaWdodCB8fCAxNzA7XG4gIGlmIChjYW52YXMud2lkdGggIT09IE1hdGgucm91bmQoY3NzVyAqIGRwcikgfHwgY2FudmFzLmhlaWdodCAhPT0gTWF0aC5yb3VuZChjc3NIICogZHByKSkge1xuICAgIGNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQoY3NzVyAqIGRwcik7XG4gICAgY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQoY3NzSCAqIGRwcik7XG4gIH1cblxuICBjdHguc2F2ZSgpO1xuICBjdHguc2NhbGUoZHByLCBkcHIpO1xuICBjdHguY2xlYXJSZWN0KDAsIDAsIGNzc1csIGNzc0gpO1xuXG4gIGNvbnN0IHBhZEwgPSAzNjtcbiAgY29uc3QgcGFkUiA9IDE0O1xuICBjb25zdCBwYWRUID0gMjI7XG4gIGNvbnN0IHBhZEIgPSAyODtcbiAgY29uc3QgcGxvdFcgPSBNYXRoLm1heCg4MCwgY3NzVyAtIHBhZEwgLSBwYWRSKTtcbiAgY29uc3QgcGxvdEggPSBNYXRoLm1heCg1MCwgY3NzSCAtIHBhZFQgLSBwYWRCKTtcbiAgY29uc3QgYmFzZVkgPSBwYWRUICsgcGxvdEg7XG5cbiAgLy8gRGVlcCBuZWJ1bGEgc3BlY3Ryb21ldGVyIGJhY2tkcm9wXG4gIGNvbnN0IGJnR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCBwYWRULCAwLCBiYXNlWSk7XG4gIGJnR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMzAsIDE2LCA1NiwgMC44NSknKTtcbiAgYmdHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxOCwgOCwgMzYsIDAuOTYpJyk7XG4gIGN0eC5maWxsU3R5bGUgPSBiZ0dyYWQ7XG4gIGN0eC5maWxsUmVjdChwYWRMLCBwYWRULCBwbG90VywgcGxvdEgpO1xuXG4gIC8vIFN1YnRsZSBob3Jpem9udGFsIGdyaWRsaW5lc1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNjcsIDEzOSwgMjUwLCAwLjE0KSc7XG4gIGN0eC5saW5lV2lkdGggPSAxO1xuICBmb3IgKGxldCBpID0gMDsgaSA8PSA0OyBpKyspIHtcbiAgICBjb25zdCB5ID0gcGFkVCArIChwbG90SCAqIGkpIC8gNDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwYWRMLCB5KTtcbiAgICBjdHgubGluZVRvKHBhZEwgKyBwbG90VywgeSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gVmVydGljYWwgZnJlcXVlbmN5IHRpY2tzICgxMDAsIDE1MCwgMjAwLCAyNTAsIDMwMCwgMzUwIEdIeilcbiAgY3R4LmZvbnQgPSAnNDAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICBmb3IgKGxldCBmID0gMTAwOyBmIDw9IDM1MDsgZiArPSA1MCkge1xuICAgIGNvbnN0IHggPSBmcmVxVG9YKGYsIHBhZEwsIHBsb3RXKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNjcsIDEzOSwgMjUwLCAwLjE1KSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCwgcGFkVCk7XG4gICAgY3R4LmxpbmVUbyh4LCBiYXNlWSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIxNiwgMjA0LCAyNTUsIDAuNzIpJztcbiAgICBjdHguZmlsbFRleHQoYCR7Zn1gLCB4LCBiYXNlWSArIDYpO1xuICB9XG5cbiAgLy8gQXhpcyB1bml0IGxhYmVsXG4gIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTk2LCAxODEsIDI1MywgMC42OCknO1xuICBjdHguZmlsbFRleHQoJ0dIeicsIHBhZEwgKyBwbG90VywgYmFzZVkgKyAxNSk7XG5cbiAgLy8gWS1heGlzIGxhYmVsXG4gIGN0eC5zYXZlKCk7XG4gIGN0eC50cmFuc2xhdGUoMTIsIHBhZFQgKyBwbG90SCAqIDAuNSk7XG4gIGN0eC5yb3RhdGUoLU1hdGguUEkgLyAyKTtcbiAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTk2LCAxODEsIDI1MywgMC42KSc7XG4gIGN0eC5maWxsVGV4dCgnU0lHTkFMJywgMCwgMCk7XG4gIGN0eC5yZXN0b3JlKCk7XG5cbiAgLy8gQW5pbWF0ZWQgc3VidGxlIHJhZGlvIHNjYW4gYmVhbVxuICBjb25zdCBzY2FuWCA9IHBhZEwgKyBzdGF0ZS5zY2FuUGhhc2UgKiBwbG90VztcbiAgY29uc3Qgc2NhbkdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoc2NhblggLSAyOCwgMCwgc2NhblggKyA0LCAwKTtcbiAgc2NhbkdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE5MiwgMTMyLCAyNTIsIDApJyk7XG4gIHNjYW5HcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxOTIsIDEzMiwgMjUyLCAwLjE0KScpO1xuICBjdHguZmlsbFN0eWxlID0gc2NhbkdyYWQ7XG4gIGN0eC5maWxsUmVjdChNYXRoLm1heChwYWRMLCBzY2FuWCAtIDI4KSwgcGFkVCwgTWF0aC5taW4oMzIsIHNjYW5YIC0gcGFkTCArIDQpLCBwbG90SCk7XG5cbiAgLy8gQmFzZWxpbmUgY29zbWljIG5vaXNlIGZsb29yIChnZW50bGUgZGV0ZXJtaW5pc3RpYyByaXBwbGUpXG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE5MiwgMTMyLCAyNTIsIDAuNTIpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBmb3IgKGxldCBpID0gMDsgaSA8PSBwbG90VzsgaSArPSAzKSB7XG4gICAgY29uc3QgeCA9IHBhZEwgKyBpO1xuICAgIGNvbnN0IG4gPVxuICAgICAgTWF0aC5zaW4oaSAqIDAuMjcgKyBzdGF0ZS5zY2FuUGhhc2UgKiBNYXRoLlBJICogMikgKiAxLjQgK1xuICAgICAgTWF0aC5jb3MoaSAqIDAuNjMpICogMC45O1xuICAgIGNvbnN0IHkgPSBiYXNlWSAtIDMgLSBNYXRoLmFicyhuKTtcbiAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gIH1cbiAgY3R4LnN0cm9rZSgpO1xuXG4gIC8vIERyYXcgVEFSR0VUIGVtaXNzaW9uIHBlYWtzIChsdW1pbm91cyBtYWdlbnRhLWxhdmVuZGVyIEdhdXNzaWFuIHNwaWtlcylcbiAgY29uc3QgdGFyZ2V0Q29sb3IgPSBzdGF0ZS5tYXRjaGVkID8gJyM0YWRlODAnIDogJyNlODc5ZjknO1xuICBjb25zdCBkcmF3UGVha3MgPSAoXG4gICAgcGVha3M6IFNwZWN0cmFsUGVha1tdLFxuICAgIHN0cm9rZUNvbG9yOiBzdHJpbmcsXG4gICAgZmlsbFJnYmE6IHN0cmluZyxcbiAgICBkYXNoZWQ6IGJvb2xlYW4sXG4gICAgc2hvd0ZyZXFUYWc6IGJvb2xlYW4sXG4gICkgPT4ge1xuICAgIGZvciAobGV0IGlkeCA9IDA7IGlkeCA8IHBlYWtzLmxlbmd0aDsgaWR4KyspIHtcbiAgICAgIGNvbnN0IHAgPSBwZWFrc1tpZHhdO1xuICAgICAgY29uc3QgcHggPSBmcmVxVG9YKHAuZnJlcSwgcGFkTCwgcGxvdFcpO1xuICAgICAgY29uc3QgcGVha0ggPSBwLmludGVuc2l0eSAqIChwbG90SCAtIDE0KTtcbiAgICAgIGNvbnN0IHRvcFkgPSBiYXNlWSAtIHBlYWtIO1xuICAgICAgY29uc3QgaGFsZlcgPSBkYXNoZWQgPyA3IDogOTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGlmIChkYXNoZWQpIHtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFs0LCAzXSk7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjA7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0cm9rZUNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSBzdHJva2VDb2xvcjtcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSA4O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocHgsIGJhc2VZKTtcbiAgICAgICAgY3R4LmxpbmVUbyhweCwgdG9wWSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBTbWFsbCBkaWFtb25kIGNhcCBhdCBwZWFrIHRpcFxuICAgICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gc3Ryb2tlQ29sb3I7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhweCwgdG9wWSAtIDQpO1xuICAgICAgICBjdHgubGluZVRvKHB4ICsgNCwgdG9wWSk7XG4gICAgICAgIGN0eC5saW5lVG8ocHgsIHRvcFkgKyA0KTtcbiAgICAgICAgY3R4LmxpbmVUbyhweCAtIDQsIHRvcFkpO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBGaWxsZWQgZ2xvd2luZyBHYXVzc2lhbiBjdXJ2ZVxuICAgICAgICBjb25zdCBmaWxsR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCB0b3BZLCAwLCBiYXNlWSk7XG4gICAgICAgIGZpbGxHcmFkLmFkZENvbG9yU3RvcCgwLCBmaWxsUmdiYSk7XG4gICAgICAgIGZpbGxHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyMzIsIDEyMSwgMjQ5LCAwLjAyKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZmlsbEdyYWQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhweCAtIGhhbGZXLCBiYXNlWSk7XG4gICAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHB4IC0gaGFsZlcgKiAwLjMyLCBiYXNlWSAtIHBlYWtIICogMC4xNSwgcHgsIHRvcFkpO1xuICAgICAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhweCArIGhhbGZXICogMC4zMiwgYmFzZVkgLSBwZWFrSCAqIDAuMTUsIHB4ICsgaGFsZlcsIGJhc2VZKTtcbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0cm9rZUNvbG9yO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi4xO1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSBzdHJva2VDb2xvcjtcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHB4IC0gaGFsZlcsIGJhc2VZKTtcbiAgICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8ocHggLSBoYWxmVyAqIDAuMzIsIGJhc2VZIC0gcGVha0ggKiAwLjE1LCBweCwgdG9wWSk7XG4gICAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHB4ICsgaGFsZlcgKiAwLjMyLCBiYXNlWSAtIHBlYWtIICogMC4xNSwgcHggKyBoYWxmVywgYmFzZVkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIGlmIChzaG93RnJlcVRhZykge1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5tYXRjaGVkID8gJyNiYmY3ZDAnIDogJyNmNWQwZmUnO1xuICAgICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChgJHtwLmZyZXEudG9GaXhlZCgxKX1gLCBweCwgTWF0aC5tYXgocGFkVCArIDEwLCB0b3BZIC0gNCkpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH07XG5cbiAgZHJhd1BlYWtzKFxuICAgIHN0YXRlLnRhcmdldC5wZWFrcyxcbiAgICB0YXJnZXRDb2xvcixcbiAgICBzdGF0ZS5tYXRjaGVkID8gJ3JnYmEoNzQsIDIyMiwgMTI4LCAwLjQ4KScgOiAncmdiYSgyMzIsIDEyMSwgMjQ5LCAwLjQ1KScsXG4gICAgZmFsc2UsXG4gICAgdHJ1ZSxcbiAgKTtcblxuICAvLyBEcmF3IENBTkRJREFURSBvdmVybGF5IHBlYWtzIChkYXNoZWQgY3lhbikgc28gcGxheWVycyBjYW4gY29tcGFyZSBkaXJlY3RseVxuICBpZiAoc3RhdGUub3ZlcmxheSAmJiAhc3RhdGUubWF0Y2hlZCkge1xuICAgIGRyYXdQZWFrcyhzdGF0ZS5vdmVybGF5LnBlYWtzLCAnIzM4YmRmOCcsICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yNSknLCB0cnVlLCBmYWxzZSk7XG4gIH1cblxuICAvLyBEcmF3IEdlbnRsZSBIaW50IGhpZ2hsaWdodCBoYWxvIGFyb3VuZCB0aGUgaGludGVkIHRhcmdldCBwZWFrXG4gIGlmIChcbiAgICBzdGF0ZS5oaW50UGVha0luZGV4ICE9PSBudWxsICYmXG4gICAgc3RhdGUudGFyZ2V0LnBlYWtzW3N0YXRlLmhpbnRQZWFrSW5kZXhdICYmXG4gICAgIXN0YXRlLm1hdGNoZWRcbiAgKSB7XG4gICAgY29uc3QgaHAgPSBzdGF0ZS50YXJnZXQucGVha3Nbc3RhdGUuaGludFBlYWtJbmRleF07XG4gICAgY29uc3QgaHggPSBmcmVxVG9YKGhwLmZyZXEsIHBhZEwsIHBsb3RXKTtcbiAgICBjb25zdCBoeSA9IGJhc2VZIC0gaHAuaW50ZW5zaXR5ICogKHBsb3RIIC0gMTQpO1xuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4oc3RhdGUuc2NhblBoYXNlICogTWF0aC5QSSAqIDYpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZiYmYyNCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmYmJmMjQnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoaHgsIGh5LCA4ICsgcHVsc2UgKiA1LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICAvLyBCb3JkZXIgZnJhbWVcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTY3LCAxMzksIDI1MCwgMC4zNSknO1xuICBjdHgubGluZVdpZHRoID0gMTtcbiAgY3R4LnN0cm9rZVJlY3QocGFkTCwgcGFkVCwgcGxvdFcsIHBsb3RIKTtcblxuICBjdHgucmVzdG9yZSgpO1xufVxuIiwgImltcG9ydCB0eXBlIHtcbiAgQ29uY2VwdFBvcHVwLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgTW9sZWN1bGVEZWYsXG4gIFNhdmVEYXRhLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBNT0xFQ1VMRVMsIE1PTEVDVUxFX01BUCB9IGZyb20gJy4uL2RhdGEvbW9sZWN1bGVzJztcbmltcG9ydCB7IEdMT1NTQVJZX01BUCwgR0xPU1NBUllfVEVSTVMgfSBmcm9tICcuLi9kYXRhL2dsb3NzYXJ5JztcbmltcG9ydCB7IENPTkNFUFRfUE9QVVBTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4uL2RhdGEvY29uY2VwdHMnO1xuaW1wb3J0IHsgZHJhd01vbGVjdWxlVG9DYW52YXMgfSBmcm9tICcuLi9yZW5kZXIvbW9sZWN1bGVDYW52YXMnO1xuaW1wb3J0IHsgZHJhd1NwZWN0cnVtVG9DYW52YXMgfSBmcm9tICcuLi9yZW5kZXIvc3BlY3RydW1DYW52YXMnO1xuaW1wb3J0IHR5cGUgeyBOZWJ1bGFMYWJTY2VuZSB9IGZyb20gJy4uL3NjZW5lcy9OZWJ1bGFMYWJTY2VuZSc7XG5pbXBvcnQgdHlwZSB7IExhYlNvdW5kc2NhcGUgfSBmcm9tICcuLi9hdWRpby9zb3VuZHNjYXBlJztcblxuZXhwb3J0IGludGVyZmFjZSBMYWJVSUNhbGxiYWNrcyB7XG4gIG9uU2F2ZVJlcXVlc3RlZDogKGRhdGE6IFNhdmVEYXRhKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiVUkge1xuICBwcml2YXRlIHNjZW5lOiBOZWJ1bGFMYWJTY2VuZTtcbiAgcHJpdmF0ZSBzb3VuZDogTGFiU291bmRzY2FwZTtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IExhYlVJQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YTtcblxuICBwcml2YXRlIGN1cnJlbnRUYXJnZXQ6IE1vbGVjdWxlRGVmID0gTU9MRUNVTEVTWzBdO1xuICBwcml2YXRlIGNhbmRpZGF0ZXM6IE1vbGVjdWxlRGVmW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWxlY3RlZENhbmRpZGF0ZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBlbGltaW5hdGVkSWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgaGludExldmVsID0gMDsgLy8gMCA9IG5vbmUsIDEgPSBwZWFrIGhpZ2hsaWdodGVkICsgY2x1ZSwgMiA9IGRpbSBvbmUgZGlzdHJhY3RvclxuICBwcml2YXRlIG1hdGNoZWRDdXJyZW50ID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgYWN0aXZlQ29uY2VwdDogQ29uY2VwdFBvcHVwIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgYXRsYXNPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgZGlza0ZvY3VzTW9kZSA9IGZhbHNlO1xuICBwcml2YXRlIHNjYW5QaGFzZSA9IDA7XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRSb290ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXRhbG9nQ291bnRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNlZWRpbmdQY3RFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNlZWRpbmdCYXJGaWxsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGllckJhZGdlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZGlza1ZpZXdCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBnbG9zc2FyeUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGF0bGFzQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtYWluUGFuZWxzRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzcGVjdHJ1bUNhbnZhcyE6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHNwZWN0cnVtVGl0bGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNwZWN0cnVtT3ZlcmxheUxhYmVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tCYW5uZXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoaW50QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgY29uZmlybUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGNhbmRpZGF0ZUdyaWQhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGRpc2NvdmVyeU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXNjb3ZlcnlDYW52YXMhOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXNjb3ZlcnlOYW1lRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXNjb3ZlcnlGb3JtdWxhRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXNjb3ZlcnlDYXRlZ29yeUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGlzY292ZXJ5U3VtbWFyeUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGlzY292ZXJ5UmVhbFdvcmxkRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXNjb3ZlcnlUZXJtc0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbmV4dFNpZ25hbEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxCYWRnZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxUaXRsZUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxCb2R5RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbE5leHRCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFNraXBCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGNvbmNlcHRPdmVybGF5ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdEJhZGdlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRCb2R5RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0RmFjdEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdFRlcm1zRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0Q2xvc2VCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGdsb3NzYXJ5RHJhd2VyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2xvc3NhcnlMaXN0RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnbG9zc2FyeUNsb3NlQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBhdGxhc01vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYXRsYXNHcmlkRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhdGxhc0Nsb3NlQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB2aWN0b3J5T3ZlcmxheSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZpY3RvcnlSZXN0YXJ0QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdmljdG9yeUF0bGFzQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByYWZIYW5kbGUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHNjZW5lOiBOZWJ1bGFMYWJTY2VuZSxcbiAgICBzb3VuZDogTGFiU291bmRzY2FwZSxcbiAgICBpbml0aWFsU2F2ZTogU2F2ZURhdGEsXG4gICAgY2FsbGJhY2tzOiBMYWJVSUNhbGxiYWNrcyxcbiAgKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuc291bmQgPSBzb3VuZDtcbiAgICB0aGlzLnNhdmUgPSBpbml0aWFsU2F2ZTtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcblxuICAgIHRoaXMuYmluZERPTSgpO1xuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHRoaXMuc2NlbmUuc2V0Q2F0YWxvZ2VkTW9sZWN1bGVzKHRoaXMuc2F2ZS5jYXRhbG9nZWRJZHMpO1xuICAgIHRoaXMuc2NlbmUuc2V0RGlza1ZpZXdNb2RlKHRydWUpO1xuICAgIHRoaXMuc3RhcnRDYW52YXNMb29wKCk7XG4gIH1cblxuICBwcml2YXRlIHE8VCBleHRlbmRzIEhUTUxFbGVtZW50PihpZDogc3RyaW5nKTogVCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIHJlcXVpcmVkIFVJIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgcmV0dXJuIGVsIGFzIFQ7XG4gIH1cblxuICBwcml2YXRlIGJpbmRET00oKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLnEoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmh1ZFJvb3QgPSB0aGlzLnEoJ2h1ZC1yb290Jyk7XG4gICAgdGhpcy5zdGFydEJ0biA9IHRoaXMucSgnc3RhcnQtYnRuJyk7XG5cbiAgICB0aGlzLmNhdGFsb2dDb3VudEVsID0gdGhpcy5xKCdjYXRhbG9nLWNvdW50Jyk7XG4gICAgdGhpcy5zZWVkaW5nUGN0RWwgPSB0aGlzLnEoJ3NlZWRpbmctcGN0Jyk7XG4gICAgdGhpcy5zZWVkaW5nQmFyRmlsbCA9IHRoaXMucSgnc2VlZGluZy1iYXItZmlsbCcpO1xuICAgIHRoaXMudGllckJhZGdlRWwgPSB0aGlzLnEoJ3RpZXItYmFkZ2UnKTtcbiAgICB0aGlzLm11dGVCdG4gPSB0aGlzLnEoJ211dGUtYnRuJyk7XG4gICAgdGhpcy5kaXNrVmlld0J0biA9IHRoaXMucSgnZGlzay12aWV3LWJ0bicpO1xuICAgIHRoaXMuZ2xvc3NhcnlCdG4gPSB0aGlzLnEoJ2dsb3NzYXJ5LWJ0bicpO1xuICAgIHRoaXMuYXRsYXNCdG4gPSB0aGlzLnEoJ2F0bGFzLWJ0bicpO1xuXG4gICAgdGhpcy5tYWluUGFuZWxzRWwgPSB0aGlzLnEoJ2xhYi1wYW5lbHMnKTtcbiAgICB0aGlzLnNwZWN0cnVtQ2FudmFzID0gdGhpcy5xKCdzcGVjdHJ1bS1jYW52YXMnKTtcbiAgICB0aGlzLnNwZWN0cnVtVGl0bGVFbCA9IHRoaXMucSgnc3BlY3RydW0tdGl0bGUnKTtcbiAgICB0aGlzLnNwZWN0cnVtT3ZlcmxheUxhYmVsID0gdGhpcy5xKCdzcGVjdHJ1bS1vdmVybGF5LWxhYmVsJyk7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lciA9IHRoaXMucSgnZmVlZGJhY2stYmFubmVyJyk7XG4gICAgdGhpcy5oaW50QnRuID0gdGhpcy5xKCdoaW50LWJ0bicpO1xuICAgIHRoaXMuY29uZmlybUJ0biA9IHRoaXMucSgnY29uZmlybS1idG4nKTtcbiAgICB0aGlzLmNhbmRpZGF0ZUdyaWQgPSB0aGlzLnEoJ2NhbmRpZGF0ZS1ncmlkJyk7XG5cbiAgICB0aGlzLmRpc2NvdmVyeU92ZXJsYXkgPSB0aGlzLnEoJ2Rpc2NvdmVyeS1jYXJkJyk7XG4gICAgdGhpcy5kaXNjb3ZlcnlDYW52YXMgPSB0aGlzLnEoJ2Rpc2NvdmVyeS1tb2wtY2FudmFzJyk7XG4gICAgdGhpcy5kaXNjb3ZlcnlOYW1lRWwgPSB0aGlzLnEoJ2Rpc2NvdmVyeS1uYW1lJyk7XG4gICAgdGhpcy5kaXNjb3ZlcnlGb3JtdWxhRWwgPSB0aGlzLnEoJ2Rpc2NvdmVyeS1mb3JtdWxhJyk7XG4gICAgdGhpcy5kaXNjb3ZlcnlDYXRlZ29yeUVsID0gdGhpcy5xKCdkaXNjb3ZlcnktY2F0ZWdvcnknKTtcbiAgICB0aGlzLmRpc2NvdmVyeVN1bW1hcnlFbCA9IHRoaXMucSgnZGlzY292ZXJ5LXN1bW1hcnknKTtcbiAgICB0aGlzLmRpc2NvdmVyeVJlYWxXb3JsZEVsID0gdGhpcy5xKCdkaXNjb3ZlcnktcmVhbHdvcmxkJyk7XG4gICAgdGhpcy5kaXNjb3ZlcnlUZXJtc0VsID0gdGhpcy5xKCdkaXNjb3ZlcnktdGVybXMnKTtcbiAgICB0aGlzLm5leHRTaWduYWxCdG4gPSB0aGlzLnEoJ25leHQtc2lnbmFsLWJ0bicpO1xuXG4gICAgdGhpcy50dXRvcmlhbE92ZXJsYXkgPSB0aGlzLnEoJ3R1dG9yaWFsLW92ZXJsYXknKTtcbiAgICB0aGlzLnR1dG9yaWFsQmFkZ2VFbCA9IHRoaXMucSgndHV0b3JpYWwtYmFkZ2UnKTtcbiAgICB0aGlzLnR1dG9yaWFsVGl0bGVFbCA9IHRoaXMucSgndHV0b3JpYWwtdGl0bGUnKTtcbiAgICB0aGlzLnR1dG9yaWFsQm9keUVsID0gdGhpcy5xKCd0dXRvcmlhbC1ib2R5Jyk7XG4gICAgdGhpcy50dXRvcmlhbE5leHRCdG4gPSB0aGlzLnEoJ3R1dG9yaWFsLW5leHQtYnRuJyk7XG4gICAgdGhpcy50dXRvcmlhbFNraXBCdG4gPSB0aGlzLnEoJ3R1dG9yaWFsLXNraXAtYnRuJyk7XG5cbiAgICB0aGlzLmNvbmNlcHRPdmVybGF5ID0gdGhpcy5xKCdjb25jZXB0LW92ZXJsYXknKTtcbiAgICB0aGlzLmNvbmNlcHRCYWRnZUVsID0gdGhpcy5xKCdjb25jZXB0LWJhZGdlJyk7XG4gICAgdGhpcy5jb25jZXB0VGl0bGVFbCA9IHRoaXMucSgnY29uY2VwdC10aXRsZScpO1xuICAgIHRoaXMuY29uY2VwdEJvZHlFbCA9IHRoaXMucSgnY29uY2VwdC1ib2R5Jyk7XG4gICAgdGhpcy5jb25jZXB0RmFjdEVsID0gdGhpcy5xKCdjb25jZXB0LWZhY3QnKTtcbiAgICB0aGlzLmNvbmNlcHRUZXJtc0VsID0gdGhpcy5xKCdjb25jZXB0LXRlcm1zJyk7XG4gICAgdGhpcy5jb25jZXB0Q2xvc2VCdG4gPSB0aGlzLnEoJ2NvbmNlcHQtY2xvc2UtYnRuJyk7XG5cbiAgICB0aGlzLmdsb3NzYXJ5RHJhd2VyID0gdGhpcy5xKCdnbG9zc2FyeS1kcmF3ZXInKTtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdEVsID0gdGhpcy5xKCdnbG9zc2FyeS1saXN0Jyk7XG4gICAgdGhpcy5nbG9zc2FyeUNsb3NlQnRuID0gdGhpcy5xKCdnbG9zc2FyeS1jbG9zZS1idG4nKTtcblxuICAgIHRoaXMuYXRsYXNNb2RhbCA9IHRoaXMucSgnYXRsYXMtbW9kYWwnKTtcbiAgICB0aGlzLmF0bGFzR3JpZEVsID0gdGhpcy5xKCdhdGxhcy1ncmlkJyk7XG4gICAgdGhpcy5hdGxhc0Nsb3NlQnRuID0gdGhpcy5xKCdhdGxhcy1jbG9zZS1idG4nKTtcblxuICAgIHRoaXMudmljdG9yeU92ZXJsYXkgPSB0aGlzLnEoJ3ZpY3Rvcnktb3ZlcmxheScpO1xuICAgIHRoaXMudmljdG9yeVJlc3RhcnRCdG4gPSB0aGlzLnEoJ3ZpY3RvcnktcmVzdGFydC1idG4nKTtcbiAgICB0aGlzLnZpY3RvcnlBdGxhc0J0biA9IHRoaXMucSgndmljdG9yeS1hdGxhcy1idG4nKTtcblxuICAgIC8vIEV2ZW50IGJpbmRpbmdzXG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3RhcnRHYW1lKCkpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy50aXRsZU92ZXJsYXkpIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmhpbnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnRyaWdnZXJIaW50KCkpO1xuICAgIHRoaXMuY29uZmlybUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3VibWl0TWF0Y2goKSk7XG4gICAgdGhpcy5uZXh0U2lnbmFsQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hZHZhbmNlVG9OZXh0U2lnbmFsKCkpO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2F2ZS5tdXRlZCA9IG11dGVkO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNhdmVSZXF1ZXN0ZWQodGhpcy5zYXZlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZGlza1ZpZXdCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5kaXNrRm9jdXNNb2RlID0gIXRoaXMuZGlza0ZvY3VzTW9kZTtcbiAgICAgIHRoaXMuc2NlbmUuc2V0RGlza1ZpZXdNb2RlKHRoaXMuZGlza0ZvY3VzTW9kZSk7XG4gICAgICB0aGlzLm1haW5QYW5lbHNFbC5jbGFzc0xpc3QudG9nZ2xlKCdpcy1oaWRkZW4nLCB0aGlzLmRpc2tGb2N1c01vZGUpO1xuICAgICAgdGhpcy5kaXNrVmlld0J0bi50ZXh0Q29udGVudCA9IHRoaXMuZGlza0ZvY3VzTW9kZSA/ICdMYWIgQmVuY2gnIDogJ0Rpc2sgVmlldyc7XG4gICAgfSk7XG5cbiAgICB0aGlzLmdsb3NzYXJ5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgfSk7XG4gICAgdGhpcy5nbG9zc2FyeUNsb3NlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5hdGxhc0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5BdGxhcygpO1xuICAgIH0pO1xuICAgIHRoaXMuYXRsYXNDbG9zZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlQXRsYXMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMudHV0b3JpYWxOZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwKys7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPj0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxTdGVwKCk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy50dXRvcmlhbFNraXBCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jb25jZXB0Q2xvc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5kaXNtaXNzQ29uY2VwdFBvcHVwKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnZpY3RvcnlSZXN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMucmVzZXRQcm9ncmVzc0Zvck5ld1J1bigpO1xuICAgIH0pO1xuICAgIHRoaXMudmljdG9yeUF0bGFzQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudmljdG9yeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaXMtaGlkZGVuJyk7XG4gICAgICB0aGlzLm9wZW5BdGxhcygpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIChkZXNrdG9wIGNvbnZlbmllbmNlOyB0b3VjaCB3b3JrcyBkaXJlY3RseSlcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZUNvbmNlcHQgfHwgdGhpcy5nbG9zc2FyeU9wZW4gfHwgdGhpcy5hdGxhc09wZW4pIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICAgIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgICAgICAgIHRoaXMuY2xvc2VBdGxhcygpO1xuICAgICAgICAgIGlmICh0aGlzLmFjdGl2ZUNvbmNlcHQpIHRoaXMuZGlzbWlzc0NvbmNlcHRQb3B1cCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLm1hdGNoZWRDdXJyZW50ICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYWR2YW5jZVRvTmV4dFNpZ25hbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoWycxJywgJzInLCAnMycsICc0J10uaW5jbHVkZXMoZS5rZXkpKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihlLmtleSkgLSAxO1xuICAgICAgICBpZiAodGhpcy5jYW5kaWRhdGVzW2lkeF0pIHRoaXMuc2VsZWN0Q2FuZGlkYXRlKHRoaXMuY2FuZGlkYXRlc1tpZHhdLmlkLCBpZHgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleSA9PT0gJ2QnIHx8IGUua2V5ID09PSAnRCcpIHtcbiAgICAgICAgY29uc3QgY3VySWR4ID0gdGhpcy5jYW5kaWRhdGVzLmZpbmRJbmRleCgoYykgPT4gYy5pZCA9PT0gdGhpcy5zZWxlY3RlZENhbmRpZGF0ZUlkKTtcbiAgICAgICAgY29uc3QgbmV4dElkeCA9IChjdXJJZHggKyAxKSAlIHRoaXMuY2FuZGlkYXRlcy5sZW5ndGg7XG4gICAgICAgIGlmICh0aGlzLmNhbmRpZGF0ZXNbbmV4dElkeF0pIHRoaXMuc2VsZWN0Q2FuZGlkYXRlKHRoaXMuY2FuZGlkYXRlc1tuZXh0SWR4XS5pZCwgbmV4dElkeCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgICBjb25zdCBjdXJJZHggPSB0aGlzLmNhbmRpZGF0ZXMuZmluZEluZGV4KChjKSA9PiBjLmlkID09PSB0aGlzLnNlbGVjdGVkQ2FuZGlkYXRlSWQpO1xuICAgICAgICBjb25zdCBwcmV2SWR4ID0gKGN1cklkeCA8PSAwID8gdGhpcy5jYW5kaWRhdGVzLmxlbmd0aCAtIDEgOiBjdXJJZHggLSAxKTtcbiAgICAgICAgaWYgKHRoaXMuY2FuZGlkYXRlc1twcmV2SWR4XSkgdGhpcy5zZWxlY3RDYW5kaWRhdGUodGhpcy5jYW5kaWRhdGVzW3ByZXZJZHhdLmlkLCBwcmV2SWR4KTtcbiAgICAgIH0gZWxzZSBpZiAoKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpICYmIHRoaXMuc2VsZWN0ZWRDYW5kaWRhdGVJZCkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3VibWl0TWF0Y2goKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ2gnKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckhpbnQoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGVuYWJsZVN0YXJ0QnV0dG9uKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0YXJ0QnRuLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuc2F2ZS5jYXRhbG9nZWRJZHMubGVuZ3RoID4gMCAmJiB0aGlzLnNhdmUuY2F0YWxvZ2VkSWRzLmxlbmd0aCA8IE1PTEVDVUxFUy5sZW5ndGhcbiAgICAgICAgPyBgQ29udGludWUgTGFiICgke3RoaXMuc2F2ZS5jYXRhbG9nZWRJZHMubGVuZ3RofS8ke01PTEVDVUxFUy5sZW5ndGh9KWBcbiAgICAgICAgOiAnRW50ZXIgTmVidWxhIExhYic7XG4gIH1cblxuICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2lzLWhpZGRlbicpO1xuICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdpcy1oaWRkZW4nKTtcbiAgICB0aGlzLmRpc2tGb2N1c01vZGUgPSBmYWxzZTtcbiAgICB0aGlzLnNjZW5lLnNldERpc2tWaWV3TW9kZShmYWxzZSk7XG4gICAgdGhpcy5tYWluUGFuZWxzRWwuY2xhc3NMaXN0LnJlbW92ZSgnaXMtaGlkZGVuJyk7XG4gICAgdGhpcy5kaXNrVmlld0J0bi50ZXh0Q29udGVudCA9ICdEaXNrIFZpZXcnO1xuXG4gICAgdGhpcy5sb2FkTmV4dFVuY2F0YWxvZ2VkTW9sZWN1bGUoKTtcbiAgICB0aGlzLnVwZGF0ZVRvcEJhcigpO1xuXG4gICAgaWYgKCF0aGlzLnNhdmUudHV0b3JpYWxEb25lKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gdHJ1ZTtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxTdGVwKCk7XG4gICAgICB0aGlzLnR1dG9yaWFsT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdpcy1oaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jaGVja0NvbmNlcHRQb3B1cHMoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsU3RlcCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdO1xuICAgIGlmICghc3RlcCkgcmV0dXJuO1xuICAgIHRoaXMudHV0b3JpYWxCYWRnZUVsLnRleHRDb250ZW50ID0gc3RlcC5iYWRnZTtcbiAgICB0aGlzLnR1dG9yaWFsVGl0bGVFbC50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgdGhpcy50dXRvcmlhbEJvZHlFbC50ZXh0Q29udGVudCA9IHN0ZXAuYm9keTtcbiAgICB0aGlzLnR1dG9yaWFsTmV4dEJ0bi50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdTdGFydCBDYXRhbG9naW5nJyA6ICdOZXh0JztcbiAgfVxuXG4gIGZpbmlzaFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnNhdmUudHV0b3JpYWxEb25lID0gdHJ1ZTtcbiAgICB0aGlzLnR1dG9yaWFsT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdpcy1oaWRkZW4nKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblNhdmVSZXF1ZXN0ZWQodGhpcy5zYXZlKTtcbiAgICB0aGlzLmNoZWNrQ29uY2VwdFBvcHVwcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0NvbmNlcHRQb3B1cHMoKTogdm9pZCB7XG4gICAgY29uc3QgY291bnQgPSB0aGlzLnNhdmUuY2F0YWxvZ2VkSWRzLmxlbmd0aDtcbiAgICBjb25zdCB0aWVyID0gdGhpcy5jdXJyZW50VGFyZ2V0LnRpZXI7XG4gICAgbGV0IHRvU2hvdzogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgICBpZiAoIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ3NwZWN0cm9zY29weScpKSB7XG4gICAgICB0b1Nob3cgPSAnc3BlY3Ryb3Njb3B5JztcbiAgICB9IGVsc2UgaWYgKGNvdW50ID49IDMgJiYgIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ2NhdGFseXNpcycpKSB7XG4gICAgICB0b1Nob3cgPSAnY2F0YWx5c2lzJztcbiAgICB9IGVsc2UgaWYgKHRpZXIgPj0gMiAmJiAhdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcygnYXJvbWF0aWNzJykpIHtcbiAgICAgIHRvU2hvdyA9ICdhcm9tYXRpY3MnO1xuICAgIH0gZWxzZSBpZiAodGllciA+PSAzICYmICF0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdzZWVkaW5nJykpIHtcbiAgICAgIHRvU2hvdyA9ICdzZWVkaW5nJztcbiAgICB9XG5cbiAgICBpZiAodG9TaG93ICYmIENPTkNFUFRfUE9QVVBTW3RvU2hvd10pIHtcbiAgICAgIHRoaXMuc2hvd0NvbmNlcHRQb3B1cChDT05DRVBUX1BPUFVQU1t0b1Nob3ddKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dDb25jZXB0UG9wdXAocG9wdXA6IENvbmNlcHRQb3B1cCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IHBvcHVwO1xuICAgIHRoaXMuY29uY2VwdEJhZGdlRWwudGV4dENvbnRlbnQgPSBwb3B1cC5iYWRnZTtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZUVsLnRleHRDb250ZW50ID0gcG9wdXAudGl0bGU7XG4gICAgdGhpcy5jb25jZXB0Qm9keUVsLnRleHRDb250ZW50ID0gcG9wdXAuYm9keTtcbiAgICB0aGlzLmNvbmNlcHRGYWN0RWwudGV4dENvbnRlbnQgPSBwb3B1cC5yZWFsV29ybGRGYWN0O1xuICAgIHRoaXMucmVuZGVyVGVybVBpbGxzKHRoaXMuY29uY2VwdFRlcm1zRWwsIHBvcHVwLnRlcm1zKTtcbiAgICB0aGlzLm1haW5QYW5lbHNFbC5jbGFzc0xpc3QuYWRkKCdpcy1oaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWhpZGRlbicpO1xuICAgIHRoaXMuc291bmQucGxheVRpZXJVbmxvY2soKTtcbiAgfVxuXG4gIGRpc21pc3NDb25jZXB0UG9wdXAoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZUNvbmNlcHQpIHJldHVybjtcbiAgICBpZiAoIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXModGhpcy5hY3RpdmVDb25jZXB0LmlkKSkge1xuICAgICAgdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5wdXNoKHRoaXMuYWN0aXZlQ29uY2VwdC5pZCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNhdmVSZXF1ZXN0ZWQodGhpcy5zYXZlKTtcbiAgICB9XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gbnVsbDtcbiAgICB0aGlzLmNvbmNlcHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2lzLWhpZGRlbicpO1xuICAgIGlmICghdGhpcy5kaXNrRm9jdXNNb2RlICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMubWFpblBhbmVsc0VsLmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWhpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9hZE5leHRVbmNhdGFsb2dlZE1vbGVjdWxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlbWFpbmluZyA9IE1PTEVDVUxFUy5maWx0ZXIoKG0pID0+ICF0aGlzLnNhdmUuY2F0YWxvZ2VkSWRzLmluY2x1ZGVzKG0uaWQpKTtcbiAgICBpZiAocmVtYWluaW5nLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5zaG93VmljdG9yeVNjcmVlbigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuY3VycmVudFRhcmdldCA9IHJlbWFpbmluZ1swXTtcbiAgICB0aGlzLnNlbGVjdGVkQ2FuZGlkYXRlSWQgPSBudWxsO1xuICAgIHRoaXMuZWxpbWluYXRlZElkcy5jbGVhcigpO1xuICAgIHRoaXMuaGludExldmVsID0gMDtcbiAgICB0aGlzLm1hdGNoZWRDdXJyZW50ID0gZmFsc2U7XG4gICAgdGhpcy5kaXNjb3ZlcnlPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2lzLWhpZGRlbicpO1xuXG4gICAgLy8gQ2hvb3NlIDMgZGlzdHJhY3RvcnMgZnJvbSBzYW1lIG9yIGFkamFjZW50IHRpZXIgZm9yIGZhaXIsIGVkdWNhdGlvbmFsIGNvbXBhcmlzb25cbiAgICBjb25zdCBwb29sID0gTU9MRUNVTEVTLmZpbHRlcihcbiAgICAgIChtKSA9PiBtLmlkICE9PSB0aGlzLmN1cnJlbnRUYXJnZXQuaWQgJiYgTWF0aC5hYnMobS50aWVyIC0gdGhpcy5jdXJyZW50VGFyZ2V0LnRpZXIpIDw9IDEsXG4gICAgKTtcbiAgICAvLyBEZXRlcm1pbmlzdGljLWZyaWVuZGx5IHNodWZmbGUgc2VlZGVkIHNsaWdodGx5IGJ5IHRhcmdldCBpbmRleFxuICAgIGNvbnN0IHNodWZmbGVkID0gWy4uLnBvb2xdLnNvcnQoKGEsIGIpID0+IHtcbiAgICAgIGNvbnN0IGhhID0gdGhpcy5oYXNoU3RyKHRoaXMuY3VycmVudFRhcmdldC5pZCArIGEuaWQpO1xuICAgICAgY29uc3QgaGIgPSB0aGlzLmhhc2hTdHIodGhpcy5jdXJyZW50VGFyZ2V0LmlkICsgYi5pZCk7XG4gICAgICByZXR1cm4gaGEgLSBoYjtcbiAgICB9KTtcbiAgICBjb25zdCBkaXN0cmFjdG9ycyA9IHNodWZmbGVkLnNsaWNlKDAsIDMpO1xuICAgIHRoaXMuY2FuZGlkYXRlcyA9IFt0aGlzLmN1cnJlbnRUYXJnZXQsIC4uLmRpc3RyYWN0b3JzXS5zb3J0KChhLCBiKSA9PiB7XG4gICAgICBjb25zdCBoYSA9IHRoaXMuaGFzaFN0cihhLmlkICsgdGhpcy5jdXJyZW50VGFyZ2V0LmZvcm11bGEpO1xuICAgICAgY29uc3QgaGIgPSB0aGlzLmhhc2hTdHIoYi5pZCArIHRoaXMuY3VycmVudFRhcmdldC5mb3JtdWxhKTtcbiAgICAgIHJldHVybiBoYSAtIGhiO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zcGVjdHJ1bVRpdGxlRWwudGV4dENvbnRlbnQgPSBgSW5jb21pbmcgQ2xvdWQgU2lnbmFsIFx1MjAyMiAke3RoaXMuY3VycmVudFRhcmdldC50aWVyTGFiZWx9YDtcbiAgICB0aGlzLnNwZWN0cnVtT3ZlcmxheUxhYmVsLnRleHRDb250ZW50ID0gJ1NlbGVjdCBhIGNhbmRpZGF0ZSBtb2xlY3VsZSB0byBvdmVybGF5IGl0cyBwZWFrcyc7XG4gICAgdGhpcy5zZXRGZWVkYmFjayhcbiAgICAgICdUYXAgYSBtb2xlY3VsZSBiZWxvdyB0byBjb21wYXJlIGl0cyBkYXNoZWQgY3lhbiByYWRpbyBwZWFrcyBhZ2FpbnN0IHRoZSBjbG91ZCBzaWduYWwuJyxcbiAgICAgICduZXV0cmFsJyxcbiAgICApO1xuICAgIHRoaXMuY29uZmlybUJ0bi5kaXNhYmxlZCA9IHRydWU7XG4gICAgdGhpcy5oaW50QnRuLmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5oaW50QnRuLnRleHRDb250ZW50ID0gJ0dlbnRsZSBIaW50JztcblxuICAgIHRoaXMucmVuZGVyQ2FuZGlkYXRlQ2FyZHMoKTtcbiAgICB0aGlzLnVwZGF0ZVRvcEJhcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYXNoU3RyKHM6IHN0cmluZyk6IG51bWJlciB7XG4gICAgbGV0IGggPSAyMTY2MTM2MjYxO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcy5sZW5ndGg7IGkrKykge1xuICAgICAgaCBePSBzLmNoYXJDb2RlQXQoaSk7XG4gICAgICBoID0gTWF0aC5pbXVsKGgsIDE2Nzc3NjE5KTtcbiAgICB9XG4gICAgcmV0dXJuIGggPj4+IDA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNhbmRpZGF0ZUNhcmRzKCk6IHZvaWQge1xuICAgIHRoaXMuY2FuZGlkYXRlR3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmNhbmRpZGF0ZXMuZm9yRWFjaCgobW9sLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNhcmQudHlwZSA9ICdidXR0b24nO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnbW9sLWNhcmQnO1xuICAgICAgY2FyZC5kYXRhc2V0Lm1vbElkID0gbW9sLmlkO1xuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRDYW5kaWRhdGVJZCA9PT0gbW9sLmlkKSBjYXJkLmNsYXNzTGlzdC5hZGQoJ2lzLXNlbGVjdGVkJyk7XG4gICAgICBpZiAodGhpcy5lbGltaW5hdGVkSWRzLmhhcyhtb2wuaWQpKSBjYXJkLmNsYXNzTGlzdC5hZGQoJ2lzLWRpbW1lZCcpO1xuXG4gICAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICAgIGNhbnZhcy5jbGFzc05hbWUgPSAnbW9sLWNhcmQtY2FudmFzJztcbiAgICAgIGNhbnZhcy53aWR0aCA9IDEyODtcbiAgICAgIGNhbnZhcy5oZWlnaHQgPSA3NjtcblxuICAgICAgY29uc3QgbWV0YSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbWV0YS5jbGFzc05hbWUgPSAnbW9sLWNhcmQtbWV0YSc7XG4gICAgICBtZXRhLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vbC1jYXJkLW5hbWVcIj4ke21vbC5uYW1lfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9sLWNhcmQtZm9ybXVsYVwiPiR7bW9sLmZvcm11bGF9PC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGNhbnZhcyk7XG4gICAgICBjYXJkLmFwcGVuZENoaWxkKG1ldGEpO1xuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2VsZWN0Q2FuZGlkYXRlKG1vbC5pZCwgaWR4KSk7XG4gICAgICB0aGlzLmNhbmRpZGF0ZUdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG5cbiAgICAgIC8vIERyYXcgbW9sZWN1bGUgc3RydWN0dXJlIG9udG8gdGhlIGNhcmQgY2FudmFzXG4gICAgICBkcmF3TW9sZWN1bGVUb0NhbnZhcyhjYW52YXMsIG1vbCwge1xuICAgICAgICBzaG93TGFiZWxzOiB0cnVlLFxuICAgICAgICBoaWdobGlnaHQ6IHRoaXMuc2VsZWN0ZWRDYW5kaWRhdGVJZCA9PT0gbW9sLmlkLFxuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBzZWxlY3RDYW5kaWRhdGUoaWQ6IHN0cmluZywgaW5kZXggPSAwKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWF0Y2hlZEN1cnJlbnQpIHJldHVybjtcbiAgICBjb25zdCBtb2wgPSBNT0xFQ1VMRV9NQVBbaWRdO1xuICAgIGlmICghbW9sKSByZXR1cm47XG5cbiAgICB0aGlzLnNlbGVjdGVkQ2FuZGlkYXRlSWQgPSBpZDtcbiAgICB0aGlzLnNvdW5kLnBsYXlTZWxlY3RDYW5kaWRhdGUoaW5kZXgpO1xuICAgIHRoaXMuY29uZmlybUJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3BlY3RydW1PdmVybGF5TGFiZWwudGV4dENvbnRlbnQgPSBgQ29tcGFyaW5nOiAke21vbC5uYW1lfSAoJHttb2wuZm9ybXVsYX0pIFx1MjAxNCBjeWFuIGRhc2hlZCBwZWFrc2A7XG5cbiAgICAvLyBVcGRhdGUgY2FyZCBzZWxlY3Rpb24gc3R5bGluZ1xuICAgIGNvbnN0IGNhcmRzID0gdGhpcy5jYW5kaWRhdGVHcmlkLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcubW9sLWNhcmQnKTtcbiAgICBjYXJkcy5mb3JFYWNoKChjKSA9PiB7XG4gICAgICBjb25zdCBpc1NlbCA9IGMuZGF0YXNldC5tb2xJZCA9PT0gaWQ7XG4gICAgICBjLmNsYXNzTGlzdC50b2dnbGUoJ2lzLXNlbGVjdGVkJywgaXNTZWwpO1xuICAgICAgY29uc3QgY01vbCA9IGMuZGF0YXNldC5tb2xJZCA/IE1PTEVDVUxFX01BUFtjLmRhdGFzZXQubW9sSWRdIDogdW5kZWZpbmVkO1xuICAgICAgY29uc3QgY3YgPSBjLnF1ZXJ5U2VsZWN0b3IoJ2NhbnZhcycpO1xuICAgICAgaWYgKGN2ICYmIGNNb2wpIHtcbiAgICAgICAgZHJhd01vbGVjdWxlVG9DYW52YXMoY3YsIGNNb2wsIHsgc2hvd0xhYmVsczogdHJ1ZSwgaGlnaGxpZ2h0OiBpc1NlbCB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHRyaWdnZXJIaW50KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1hdGNoZWRDdXJyZW50KSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC5wbGF5SGludENoaW1lKCk7XG5cbiAgICBpZiAodGhpcy5oaW50TGV2ZWwgPT09IDApIHtcbiAgICAgIHRoaXMuaGludExldmVsID0gMTtcbiAgICAgIHRoaXMuc2V0RmVlZGJhY2soYEdlbnRsZSBIaW50OiAke3RoaXMuY3VycmVudFRhcmdldC5oaW50Q2x1ZX1gLCAnaGludCcpO1xuICAgICAgdGhpcy5oaW50QnRuLnRleHRDb250ZW50ID0gJ05hcnJvdyBEb3duJztcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gR2VudGx5IGRpbSBvbmUgbm9uLXRhcmdldCBkaXN0cmFjdG9yIHdpdGhvdXQgcGVuYWx0eVxuICAgICAgY29uc3QgcmVtYWluaW5nRGlzdHJhY3RvcnMgPSB0aGlzLmNhbmRpZGF0ZXMuZmlsdGVyKFxuICAgICAgICAobSkgPT4gbS5pZCAhPT0gdGhpcy5jdXJyZW50VGFyZ2V0LmlkICYmICF0aGlzLmVsaW1pbmF0ZWRJZHMuaGFzKG0uaWQpLFxuICAgICAgKTtcbiAgICAgIGlmIChyZW1haW5pbmdEaXN0cmFjdG9ycy5sZW5ndGggPiAwKSB7XG4gICAgICAgIHRoaXMuZWxpbWluYXRlZElkcy5hZGQocmVtYWluaW5nRGlzdHJhY3RvcnNbMF0uaWQpO1xuICAgICAgICB0aGlzLnJlbmRlckNhbmRpZGF0ZUNhcmRzKCk7XG4gICAgICAgIHRoaXMuc2V0RmVlZGJhY2soXG4gICAgICAgICAgYEdlbnRsZSBIaW50OiAke3JlbWFpbmluZ0Rpc3RyYWN0b3JzWzBdLm5hbWV9IGRvZXNuXHUyMDE5dCBtYXRjaCB0aGUgbWFpbiBwZWFrXHUyMDE0bmFycm93ZWQgZG93biEgJHt0aGlzLmN1cnJlbnRUYXJnZXQuaGludENsdWV9YCxcbiAgICAgICAgICAnaGludCcsXG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNldEZlZWRiYWNrKFxuICAgICAgICAgIGBHZW50bGUgSGludDogVHJ5IHNlbGVjdGluZyAke3RoaXMuY3VycmVudFRhcmdldC5uYW1lfSAoJHt0aGlzLmN1cnJlbnRUYXJnZXQuZm9ybXVsYX0pIHRvIHNlZSBpdHMgcGVha3MgYWxpZ24hYCxcbiAgICAgICAgICAnaGludCcsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgICB0aGlzLmhpbnRMZXZlbCA9IDI7XG4gICAgfVxuICB9XG5cbiAgc3VibWl0TWF0Y2goKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMubWF0Y2hlZEN1cnJlbnQgfHwgIXRoaXMuc2VsZWN0ZWRDYW5kaWRhdGVJZCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRDYW5kaWRhdGVJZCA9PT0gdGhpcy5jdXJyZW50VGFyZ2V0LmlkKSB7XG4gICAgICB0aGlzLm1hdGNoZWRDdXJyZW50ID0gdHJ1ZTtcbiAgICAgIGlmICghdGhpcy5zYXZlLmNhdGFsb2dlZElkcy5pbmNsdWRlcyh0aGlzLmN1cnJlbnRUYXJnZXQuaWQpKSB7XG4gICAgICAgIHRoaXMuc2F2ZS5jYXRhbG9nZWRJZHMucHVzaCh0aGlzLmN1cnJlbnRUYXJnZXQuaWQpO1xuICAgICAgICB0aGlzLnNhdmUuc2NvcmUgKz0gMTAwICogdGhpcy5jdXJyZW50VGFyZ2V0LnRpZXI7XG4gICAgICB9XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNhdmVSZXF1ZXN0ZWQodGhpcy5zYXZlKTtcbiAgICAgIHRoaXMudXBkYXRlVG9wQmFyKCk7XG5cbiAgICAgIC8vIFRyaWdnZXIgUGhhc2VyIENvbnN0ZWxsYXRpb24gQmxvb20gJiBEaXNrIFNlZWRpbmcgYW5pbWF0aW9uIVxuICAgICAgdGhpcy5zY2VuZS50cmlnZ2VyQ29uc3RlbGxhdGlvbkJsb29tKHRoaXMuY3VycmVudFRhcmdldCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDb25zdGVsbGF0aW9uQmxvb20oKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTgpO1xuXG4gICAgICB0aGlzLnNldEZlZWRiYWNrKFxuICAgICAgICBgU3BlY3RydW0gbWF0Y2hlZCEgJHt0aGlzLmN1cnJlbnRUYXJnZXQubmFtZX0gKCR7dGhpcy5jdXJyZW50VGFyZ2V0LmZvcm11bGF9KSBpcyB3ZWF2aW5nIGludG8gdGhlIGNvbnN0ZWxsYXRpb24gY2Fub3B5IGFuZCBzZWVkaW5nIHRoZSBwcm90b3BsYW5ldGFyeSBkaXNrLmAsXG4gICAgICAgICdzdWNjZXNzJyxcbiAgICAgICk7XG4gICAgICB0aGlzLnNob3dEaXNjb3ZlcnlDYXJkKHRoaXMuY3VycmVudFRhcmdldCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgcGlja2VkID0gTU9MRUNVTEVfTUFQW3RoaXMuc2VsZWN0ZWRDYW5kaWRhdGVJZF07XG4gICAgICB0aGlzLnNvdW5kLnBsYXlHZW50bGVNaXNtYXRjaCgpO1xuICAgICAgY29uc3QgbWFpblBlYWsgPSB0aGlzLmdldFN0cm9uZ2VzdFBlYWsodGhpcy5jdXJyZW50VGFyZ2V0KTtcbiAgICAgIHRoaXMuc2V0RmVlZGJhY2soXG4gICAgICAgIGBOb3QgcXVpdGUgJHtwaWNrZWQ/Lm5hbWUgPz8gJ3RoYXQgb25lJ31cdTIwMTRjb21wYXJlIHRoZSBicmlnaHRlc3QgY2xvdWQgcGVhayBuZWFyICR7bWFpblBlYWsuZnJlcS50b0ZpeGVkKDEpfSBHSHosIG9yIHRhcCBHZW50bGUgSGludCBhbnl0aW1lIWAsXG4gICAgICAgICd3YXJuJyxcbiAgICAgICk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRTdHJvbmdlc3RQZWFrKG1vbDogTW9sZWN1bGVEZWYpIHtcbiAgICByZXR1cm4gbW9sLnBlYWtzLnJlZHVjZSgoYmVzdCwgcCkgPT4gKHAuaW50ZW5zaXR5ID4gYmVzdC5pbnRlbnNpdHkgPyBwIDogYmVzdCksIG1vbC5wZWFrc1swXSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dEaXNjb3ZlcnlDYXJkKG1vbDogTW9sZWN1bGVEZWYpOiB2b2lkIHtcbiAgICB0aGlzLmRpc2NvdmVyeU5hbWVFbC50ZXh0Q29udGVudCA9IG1vbC5uYW1lO1xuICAgIHRoaXMuZGlzY292ZXJ5Rm9ybXVsYUVsLnRleHRDb250ZW50ID0gbW9sLmZvcm11bGE7XG4gICAgdGhpcy5kaXNjb3ZlcnlDYXRlZ29yeUVsLnRleHRDb250ZW50ID0gYCR7bW9sLmNhdGVnb3J5fSBcdTIwMjIgU2VlZGVkIGludG8gRGlza2A7XG4gICAgdGhpcy5kaXNjb3ZlcnlTdW1tYXJ5RWwudGV4dENvbnRlbnQgPSBtb2wucGxhaW5TdW1tYXJ5O1xuICAgIHRoaXMuZGlzY292ZXJ5UmVhbFdvcmxkRWwudGV4dENvbnRlbnQgPSBtb2wucmVhbFdvcmxkTGluaztcbiAgICB0aGlzLnJlbmRlclRlcm1QaWxscyh0aGlzLmRpc2NvdmVyeVRlcm1zRWwsIG1vbC50ZXJtcyk7XG5cbiAgICBjb25zdCByZW1haW5pbmcgPSBNT0xFQ1VMRVMubGVuZ3RoIC0gdGhpcy5zYXZlLmNhdGFsb2dlZElkcy5sZW5ndGg7XG4gICAgdGhpcy5uZXh0U2lnbmFsQnRuLnRleHRDb250ZW50ID1cbiAgICAgIHJlbWFpbmluZyA9PT0gMCA/ICdDb21wbGV0ZSBEaXNrIFNlZWRpbmcnIDogYE5leHQgQ2xvdWQgU2lnbmFsICgke3JlbWFpbmluZ30gbGVmdClgO1xuXG4gICAgdGhpcy5kaXNjb3ZlcnlPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWhpZGRlbicpO1xuICAgIGRyYXdNb2xlY3VsZVRvQ2FudmFzKHRoaXMuZGlzY292ZXJ5Q2FudmFzLCBtb2wsIHtcbiAgICAgIHNob3dMYWJlbHM6IHRydWUsXG4gICAgICBoaWdobGlnaHQ6IHRydWUsXG4gICAgICBzY2FsZTogMS4wNSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVRvTmV4dFNpZ25hbCgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgIHRoaXMuZGlzY292ZXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdpcy1oaWRkZW4nKTtcbiAgICB0aGlzLmxvYWROZXh0VW5jYXRhbG9nZWRNb2xlY3VsZSgpO1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmNoZWNrQ29uY2VwdFBvcHVwcygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd1ZpY3RvcnlTY3JlZW4oKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuc2NlbmUuc2V0RGlza1ZpZXdNb2RlKHRydWUpO1xuICAgIHRoaXMubWFpblBhbmVsc0VsLmNsYXNzTGlzdC5hZGQoJ2lzLWhpZGRlbicpO1xuICAgIHRoaXMudmljdG9yeU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaXMtaGlkZGVuJyk7XG4gICAgdGhpcy5zb3VuZC5wbGF5VGllclVubG9jaygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldFByb2dyZXNzRm9yTmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZS5jYXRhbG9nZWRJZHMgPSBbXTtcbiAgICB0aGlzLnNhdmUuc2NvcmUgPSAwO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU2F2ZVJlcXVlc3RlZCh0aGlzLnNhdmUpO1xuICAgIHRoaXMuc2NlbmUuc2V0Q2F0YWxvZ2VkTW9sZWN1bGVzKFtdKTtcbiAgICB0aGlzLnZpY3RvcnlPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2lzLWhpZGRlbicpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuZGlza0ZvY3VzTW9kZSA9IGZhbHNlO1xuICAgIHRoaXMuc2NlbmUuc2V0RGlza1ZpZXdNb2RlKGZhbHNlKTtcbiAgICB0aGlzLm1haW5QYW5lbHNFbC5jbGFzc0xpc3QucmVtb3ZlKCdpcy1oaWRkZW4nKTtcbiAgICB0aGlzLmRpc2tWaWV3QnRuLnRleHRDb250ZW50ID0gJ0Rpc2sgVmlldyc7XG4gICAgdGhpcy5sb2FkTmV4dFVuY2F0YWxvZ2VkTW9sZWN1bGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGVybVBpbGxzKGNvbnRhaW5lcjogSFRNTEVsZW1lbnQsIHRlcm1JZHM6IHN0cmluZ1tdKTogdm9pZCB7XG4gICAgY29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaWQgb2YgdGVybUlkcykge1xuICAgICAgY29uc3QgdGVybSA9IEdMT1NTQVJZX01BUFtpZF07XG4gICAgICBpZiAoIXRlcm0pIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICd0ZXJtLXBpbGwnO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYD8gJHt0ZXJtLnRlcm19YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5vcGVuR2xvc3NhcnkoaWQpO1xuICAgICAgfSk7XG4gICAgICBjb250YWluZXIuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3RFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgR0xPU1NBUllfVEVSTVMpIHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWl0ZW0nO1xuICAgICAgY2FyZC5pZCA9IGBnbG9zcy0ke2l0ZW0uaWR9YDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktdGVybS1yb3dcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2l0ZW0udGVybX08L3NwYW4+XG4gICAgICAgICAgJHtpdGVtLnByb251bmNpYXRpb24gPyBgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS1wcm9uXCI+JHtpdGVtLnByb251bmNpYXRpb259PC9zcGFuPmAgOiAnJ31cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtpdGVtLnNob3J0RGVmfTwvcD5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1leFwiPjxzdHJvbmc+SW4gU3BhY2U6PC9zdHJvbmc+ICR7aXRlbS5leGFtcGxlfTwvcD5cbiAgICAgIGA7XG4gICAgICB0aGlzLmdsb3NzYXJ5TGlzdEVsLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIG9wZW5HbG9zc2FyeShmb2N1c1Rlcm1JZD86IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmdsb3NzYXJ5RHJhd2VyLmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWhpZGRlbicpO1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0RWxcbiAgICAgIC5xdWVyeVNlbGVjdG9yQWxsKCcuZ2xvc3NhcnktaXRlbS5pcy1oaWdobGlnaHRlZCcpXG4gICAgICAuZm9yRWFjaCgoZWwpID0+IGVsLmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWhpZ2hsaWdodGVkJykpO1xuXG4gICAgaWYgKGZvY3VzVGVybUlkKSB7XG4gICAgICBjb25zdCB0YXJnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgZ2xvc3MtJHtmb2N1c1Rlcm1JZH1gKTtcbiAgICAgIGlmICh0YXJnZXQpIHtcbiAgICAgICAgdGFyZ2V0LmNsYXNzTGlzdC5hZGQoJ2lzLWhpZ2hsaWdodGVkJyk7XG4gICAgICAgIHRhcmdldC5zY3JvbGxJbnRvVmlldyh7IGJlaGF2aW9yOiAnc21vb3RoJywgYmxvY2s6ICdjZW50ZXInIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNsb3NlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmdsb3NzYXJ5RHJhd2VyLmNsYXNzTGlzdC5hZGQoJ2lzLWhpZGRlbicpO1xuICB9XG5cbiAgb3BlbkF0bGFzKCk6IHZvaWQge1xuICAgIHRoaXMuYXRsYXNPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmF0bGFzR3JpZEVsLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgbW9sIG9mIE1PTEVDVUxFUykge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB0aGlzLnNhdmUuY2F0YWxvZ2VkSWRzLmluY2x1ZGVzKG1vbC5pZCk7XG4gICAgICBjb25zdCBjZWxsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjZWxsLmNsYXNzTmFtZSA9IGBhdGxhcy1jYXJkICR7dW5sb2NrZWQgPyAnaXMtdW5sb2NrZWQnIDogJ2lzLWxvY2tlZCd9YDtcblxuICAgICAgY29uc3QgY3YgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICAgIGN2LmNsYXNzTmFtZSA9ICdhdGxhcy1jYW52YXMnO1xuICAgICAgY3Yud2lkdGggPSAxMTA7XG4gICAgICBjdi5oZWlnaHQgPSA2ODtcblxuICAgICAgY29uc3QgaW5mbyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaW5mby5jbGFzc05hbWUgPSAnYXRsYXMtaW5mbyc7XG4gICAgICBpbmZvLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImF0bGFzLW5hbWVcIj4ke3VubG9ja2VkID8gbW9sLm5hbWUgOiAnVW5jaGFydGVkIFNpZ25hbCd9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJhdGxhcy1mb3JtdWxhXCI+JHt1bmxvY2tlZCA/IG1vbC5mb3JtdWxhIDogYFRpZXIgJHttb2wudGllcn0gXHUyMDIyID8/P2B9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJhdGxhcy1jYXRcIj4ke3VubG9ja2VkID8gbW9sLmNhdGVnb3J5IDogJ0NhdGFsb2cgaW4gTGFiJ308L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNlbGwuYXBwZW5kQ2hpbGQoY3YpO1xuICAgICAgY2VsbC5hcHBlbmRDaGlsZChpbmZvKTtcbiAgICAgIHRoaXMuYXRsYXNHcmlkRWwuYXBwZW5kQ2hpbGQoY2VsbCk7XG5cbiAgICAgIGlmICh1bmxvY2tlZCkge1xuICAgICAgICBkcmF3TW9sZWN1bGVUb0NhbnZhcyhjdiwgbW9sLCB7IHNob3dMYWJlbHM6IGZhbHNlLCBoaWdobGlnaHQ6IHRydWUgfSk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuYXRsYXNNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdpcy1oaWRkZW4nKTtcbiAgfVxuXG4gIGNsb3NlQXRsYXMoKTogdm9pZCB7XG4gICAgdGhpcy5hdGxhc09wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmF0bGFzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaXMtaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHNldEZlZWRiYWNrKG1zZzogc3RyaW5nLCB0b25lOiAnbmV1dHJhbCcgfCAnaGludCcgfCAnd2FybicgfCAnc3VjY2VzcycpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuZGF0YXNldC50b25lID0gdG9uZTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVG9wQmFyKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5zYXZlLmNhdGFsb2dlZElkcy5sZW5ndGg7XG4gICAgY29uc3QgdG90YWwgPSBNT0xFQ1VMRVMubGVuZ3RoO1xuICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQoKGNvdW50IC8gdG90YWwpICogMTAwKTtcbiAgICB0aGlzLmNhdGFsb2dDb3VudEVsLnRleHRDb250ZW50ID0gYCR7Y291bnR9IC8gJHt0b3RhbH1gO1xuICAgIHRoaXMuc2VlZGluZ1BjdEVsLnRleHRDb250ZW50ID0gYCR7cGN0fSVgO1xuICAgIHRoaXMuc2VlZGluZ0JhckZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG4gICAgdGhpcy50aWVyQmFkZ2VFbC50ZXh0Q29udGVudCA9IHRoaXMuY3VycmVudFRhcmdldC50aWVyTGFiZWw7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLmlzTXV0ZWQoKTtcbiAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTb3VuZDogT2ZmJyA6ICdTb3VuZDogT24nO1xuICAgIHRoaXMubXV0ZUJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyghbXV0ZWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRDYW52YXNMb29wKCk6IHZvaWQge1xuICAgIGNvbnN0IHRpY2sgPSAoKSA9PiB7XG4gICAgICB0aGlzLnNjYW5QaGFzZSA9ICh0aGlzLnNjYW5QaGFzZSArIDAuMDA0KSAlIDE7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5kaXNrRm9jdXNNb2RlKSB7XG4gICAgICAgIGNvbnN0IG92ZXJsYXlNb2wgPSB0aGlzLnNlbGVjdGVkQ2FuZGlkYXRlSWRcbiAgICAgICAgICA/IE1PTEVDVUxFX01BUFt0aGlzLnNlbGVjdGVkQ2FuZGlkYXRlSWRdID8/IG51bGxcbiAgICAgICAgICA6IG51bGw7XG4gICAgICAgIGxldCBzdHJvbmdlc3RJZHggPSAwO1xuICAgICAgICB0aGlzLmN1cnJlbnRUYXJnZXQucGVha3MuZm9yRWFjaCgocCwgaWR4KSA9PiB7XG4gICAgICAgICAgaWYgKHAuaW50ZW5zaXR5ID4gdGhpcy5jdXJyZW50VGFyZ2V0LnBlYWtzW3N0cm9uZ2VzdElkeF0uaW50ZW5zaXR5KSB7XG4gICAgICAgICAgICBzdHJvbmdlc3RJZHggPSBpZHg7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgZHJhd1NwZWN0cnVtVG9DYW52YXModGhpcy5zcGVjdHJ1bUNhbnZhcywge1xuICAgICAgICAgIHRhcmdldDogdGhpcy5jdXJyZW50VGFyZ2V0LFxuICAgICAgICAgIG92ZXJsYXk6IG92ZXJsYXlNb2wsXG4gICAgICAgICAgaGludFBlYWtJbmRleDogdGhpcy5oaW50TGV2ZWwgPiAwID8gc3Ryb25nZXN0SWR4IDogbnVsbCxcbiAgICAgICAgICBtYXRjaGVkOiB0aGlzLm1hdGNoZWRDdXJyZW50LFxuICAgICAgICAgIHNjYW5QaGFzZTogdGhpcy5zY2FuUGhhc2UsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5yYWZIYW5kbGUgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICB0aGlzLnJhZkhhbmRsZSA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGNvdW50ID0gdGhpcy5zYXZlLmNhdGFsb2dlZElkcy5sZW5ndGg7XG4gICAgY29uc3QgcmFuayA9XG4gICAgICBjb3VudCA+PSAyMVxuICAgICAgICA/ICdNYXN0ZXIgQXN0cm9jaGVtaXN0J1xuICAgICAgICA6IGNvdW50ID49IDE1XG4gICAgICAgICAgPyAnUHJlYmlvdGljIFNwZWNpYWxpc3QnXG4gICAgICAgICAgOiBjb3VudCA+PSA4XG4gICAgICAgICAgICA/ICdPcmdhbmljIFNwZWN0cm9zY29waXN0J1xuICAgICAgICAgICAgOiAnTmVidWxhIE9ic2VydmVyJztcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2F2ZS5zY29yZSxcbiAgICAgIGxpdmVzOiA5OSxcbiAgICAgIGNhdGFsb2dlZENvdW50OiBjb3VudCxcbiAgICAgIHRvdGFsTW9sZWN1bGVzOiBNT0xFQ1VMRVMubGVuZ3RoLFxuICAgICAgc2VlZGluZ1BlcmNlbnQ6IE1hdGgucm91bmQoKGNvdW50IC8gTU9MRUNVTEVTLmxlbmd0aCkgKiAxMDApLFxuICAgICAgY3VycmVudFRpZXI6IHRoaXMuY3VycmVudFRhcmdldC50aWVyLFxuICAgICAgY3VycmVudE1vbGVjdWxlSWQ6IHRoaXMuY3VycmVudFRhcmdldC5pZCxcbiAgICAgIHNlbGVjdGVkQ2FuZGlkYXRlSWQ6IHRoaXMuc2VsZWN0ZWRDYW5kaWRhdGVJZCxcbiAgICAgIHR1dG9yaWFsQWN0aXZlOiB0aGlzLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJhbmssXG4gICAgICAgIGNhdGFsb2dlZENvdW50OiBjb3VudCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZIYW5kbGUpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JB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SSxJQUFJO0FBQUEsUUFDNUIsRUFBRSxHQUFHLE1BQU0sR0FBRyxPQUFPLElBQUksSUFBSTtBQUFBLFFBQzdCLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTSxJQUFJLElBQUk7QUFBQSxRQUM3QixFQUFFLEdBQUcsR0FBSyxHQUFHLE1BQU0sSUFBSSxJQUFJO0FBQUEsUUFDM0IsRUFBRSxHQUFHLE1BQU0sR0FBRyxNQUFNLElBQUksSUFBSTtBQUFBLFFBQzVCLEVBQUUsR0FBRyxPQUFPLEdBQUcsTUFBTSxJQUFJLElBQUk7QUFBQSxRQUM3QixFQUFFLEdBQUcsTUFBTSxHQUFHLE1BQU0sSUFBSSxJQUFJO0FBQUEsTUFDOUI7QUFBQSxNQUNBLE9BQU87QUFBQSxRQUNMLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxVQUFVLEtBQUs7QUFBQSxRQUM3QixFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsVUFBVSxLQUFLO0FBQUEsUUFDN0IsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLFVBQVUsS0FBSztBQUFBLFFBQzdCLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxVQUFVLEtBQUs7QUFBQSxRQUM3QixFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsVUFBVSxLQUFLO0FBQUEsUUFDN0IsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLFVBQVUsS0FBSztBQUFBLFFBQzdCLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxVQUFVLEtBQUs7QUFBQSxRQUM3QixFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsVUFBVSxLQUFLO0FBQUEsUUFDN0IsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLFVBQVUsS0FBSztBQUFBLFFBQzdCLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxVQUFVLEtBQUs7QUFBQSxRQUM3QixFQUFFLEdBQUcsR0FBRyxHQUFHLEdBQUcsVUFBVSxLQUFLO0FBQUEsUUFDN0IsRUFBRSxHQUFHLEdBQUcsR0FBRyxHQUFHLFVBQVUsS0FBSztBQUFBLFFBQzdCLEVBQUUsR0FBRyxHQUFHLEdBQUcsR0FBRyxVQUFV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QTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sZUFBZTtBQUFBLE1BQ2YsVUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixVQUNFO0FBQUEsTUFDRixTQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLGVBQWU7QUFBQSxNQUNmLFVBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sZUFBZTtBQUFBLE1BQ2YsVUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixVQUNFO0FBQUEsTUFDRixTQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLGVBQWU7QUFBQSxNQUNmLFVBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sZUFBZTtBQUFBLE1BQ2YsVUFDRTtBQUFBLE1BQ0YsU0FDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixlQUFlO0FBQUEsTUFDZixVQUNFO0FBQUEsTUFDRixTQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLGVBQWU7QUFBQSxNQUNmLFVBQ0U7QUFBQSxNQUNGLFNBQ0U7QUFBQSxJQUNKO0FBQUEsRUFDRjtBQUVPLE1BQU0sZUFBNkMsT0FBTztBQUFBLElBQy9ELGVBQWUsSUFBSSxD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QUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixtQkFBUyxRQUFRLEVBQUU7QUFBQSxRQUNyQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixpQkFBUyxVQUFVLElBQUk7QUFBQSxNQUN6QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGlCQUFTLFVBQVUsS0FBSztBQUFBLE1BQzFCO0FBQUEsTUFDQSxZQUFZO0FBQ1YsWUFBSSxVQUFVO0FBQUEsTUFDaEI7QUFBQSxNQUNBLGdCQUFnQixJQUFZO0FBQzFCLFlBQUksZ0JBQWdCLEVBQUU7QUFBQSxNQUN4QjtBQUFBLE1BQ0EsY0FBYztBQUNaLGVBQU8sS0FBSyxHQUFHLFlBQVksSUFBSTtBQUFBLE1BQ2pDO0FBQUEsTUFDQSxjQUFjO0FBQ1osWUFBSSxZQUFZO0FBQUEsTUFDbEI7QUFBQSxNQUNBLGVBQWU7QUFDYixZQUFJLGVBQWU7QUFBQSxNQUNyQjtBQUFBLE1BQ0EsZUFBZTtBQUNiLFlBQUksb0JBQW9CO0FBQUEsTUFDMUI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
