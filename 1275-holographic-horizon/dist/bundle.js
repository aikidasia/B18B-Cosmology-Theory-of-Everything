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

  // ../tmp/pf-build-phaser-shim-YAnnZc/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-YAnnZc/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // ../home/sandbox/node_modules/eventemitter3/index.js
  var require_eventemitter3 = __commonJS({
    "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
      "use strict";
      var has = Object.prototype.hasOwnProperty;
      var prefix = "~";
      function Events() {
      }
      if (Object.create) {
        Events.prototype = /* @__PURE__ */ Object.create(null);
        if (!new Events().__proto__) prefix = false;
      }
      function EE(fn, context, once) {
        this.fn = fn;
        this.context = context;
        this.once = once || false;
      }
      function addListener(emitter, event, fn, context, once) {
        if (typeof fn !== "function") {
          throw new TypeError("The listener must be a function");
        }
        var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
        if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
        else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
        else emitter._events[evt] = [emitter._events[evt], listener];
        return emitter;
      }
      function clearEvent(emitter, evt) {
        if (--emitter._eventsCount === 0) emitter._events = new Events();
        else delete emitter._events[evt];
      }
      function EventEmitter2() {
        this._events = new Events();
        this._eventsCount = 0;
      }
      EventEmitter2.prototype.eventNames = function eventNames() {
        var names = [], events, name;
        if (this._eventsCount === 0) return names;
        for (name in events = this._events) {
          if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
        }
        if (Object.getOwnPropertySymbols) {
          return names.concat(Object.getOwnPropertySymbols(events));
        }
        return names;
      };
      EventEmitter2.prototype.listeners = function listeners(event) {
        var evt = prefix ? prefix + event : event, handlers = this._events[evt];
        if (!handlers) return [];
        if (handlers.fn) return [handlers.fn];
        for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
          ee[i] = handlers[i].fn;
        }
        return ee;
      };
      EventEmitter2.prototype.listenerCount = function listenerCount(event) {
        var evt = prefix ? prefix + event : event, listeners = this._events[evt];
        if (!listeners) return 0;
        if (listeners.fn) return 1;
        return listeners.length;
      };
      EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return false;
        var listeners = this._events[evt], len = arguments.length, args, i;
        if (listeners.fn) {
          if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
          switch (len) {
            case 1:
              return listeners.fn.call(listeners.context), true;
            case 2:
              return listeners.fn.call(listeners.context, a1), true;
            case 3:
              return listeners.fn.call(listeners.context, a1, a2), true;
            case 4:
              return listeners.fn.call(listeners.context, a1, a2, a3), true;
            case 5:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
            case 6:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
          }
          for (i = 1, args = new Array(len - 1); i < len; i++) {
            args[i - 1] = arguments[i];
          }
          listeners.fn.apply(listeners.context, args);
        } else {
          var length = listeners.length, j;
          for (i = 0; i < length; i++) {
            if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
            switch (len) {
              case 1:
                listeners[i].fn.call(listeners[i].context);
                break;
              case 2:
                listeners[i].fn.call(listeners[i].context, a1);
                break;
              case 3:
                listeners[i].fn.call(listeners[i].context, a1, a2);
                break;
              case 4:
                listeners[i].fn.call(listeners[i].context, a1, a2, a3);
                break;
              default:
                if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                  args[j - 1] = arguments[j];
                }
                listeners[i].fn.apply(listeners[i].context, args);
            }
          }
        }
        return true;
      };
      EventEmitter2.prototype.on = function on(event, fn, context) {
        return addListener(this, event, fn, context, false);
      };
      EventEmitter2.prototype.once = function once(event, fn, context) {
        return addListener(this, event, fn, context, true);
      };
      EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return this;
        if (!fn) {
          clearEvent(this, evt);
          return this;
        }
        var listeners = this._events[evt];
        if (listeners.fn) {
          if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
            clearEvent(this, evt);
          }
        } else {
          for (var i = 0, events = [], length = listeners.length; i < length; i++) {
            if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
              events.push(listeners[i]);
            }
          }
          if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
          else clearEvent(this, evt);
        }
        return this;
      };
      EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
        var evt;
        if (event) {
          evt = prefix ? prefix + event : event;
          if (this._events[evt]) clearEvent(this, evt);
        } else {
          this._events = new Events();
          this._eventsCount = 0;
        }
        return this;
      };
      EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
      EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
      EventEmitter2.prefixed = prefix;
      EventEmitter2.EventEmitter = EventEmitter2;
      if ("undefined" !== typeof module) {
        module.exports = EventEmitter2;
      }
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/HorizonScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/education.ts
  var BIT_METADATA = {
    amber: {
      kind: "amber",
      name: "Spin-Up Bit",
      symbol: "\u2191",
      colorHex: "#ffb703",
      colorNum: 16758531,
      textureKey: "bit_amber"
    },
    magenta: {
      kind: "magenta",
      name: "Spin-Down Bit",
      symbol: "\u2193",
      colorHex: "#ff006e",
      colorNum: 16711790,
      textureKey: "bit_magenta"
    },
    cyan: {
      kind: "cyan",
      name: "Phase-Plus Bit",
      symbol: "+",
      colorHex: "#00f0ff",
      colorNum: 61695,
      textureKey: "bit_cyan"
    },
    violet: {
      kind: "violet",
      name: "Phase-Minus Bit",
      symbol: "\u2212",
      colorHex: "#a855f7",
      colorNum: 11032055,
      textureKey: "bit_violet"
    }
  };
  var BIT_KINDS = ["amber", "magenta", "cyan", "violet"];
  var TUTORIAL_STEPS = [
    {
      title: "1. The 2D Holographic Horizon",
      bodyDesktop: "Watch glowing 3D quantum information bits fall into the black hole and imprint onto this 2D holographic grid. According to the Holographic Principle, every bit is encoded right on the boundary surface!",
      bodyTouch: "Watch glowing 3D quantum information bits fall into the black hole and imprint onto this 2D holographic grid. Every bit is encoded right on the boundary surface!",
      highlight: "grid"
    },
    {
      title: "2. Tracking the Page Curve",
      bodyDesktop: "The glowing graph tracks Entanglement Entropy (S) over evaporation time. Classical physics predicted entropy rises forever (dashed line)\u2014losing information. The quantum Page Curve peaks at Page Time, then falls back to zero!",
      bodyTouch: "The glowing graph tracks Entanglement Entropy (S) over time. Classical physics predicted entropy rises forever (dashed line). The quantum Page Curve peaks at Page Time, then falls back to zero!",
      highlight: "curve"
    },
    {
      title: "3. Log & Link Hawking Photons",
      bodyDesktop: "In Early Evaporation, click random (?) Hawking photons to log rising entropy. After Page Time, late photons carry matching color/symbol correlations\u2014click a photon and its matching grid bit before the shrinking horizon fades!",
      bodyTouch: "In Early Evaporation, tap random (?) Hawking photons to log rising entropy. After Page Time, late photons carry matching color/symbol correlations\u2014tap a photon and its matching grid bit before the horizon shrinks!",
      highlight: "photons"
    }
  ];
  var PHASE_POPUPS = {
    page_time: {
      kicker: "Phase Transition \u2022 Page Time Reached",
      title: "Entropy Peaks \u2014 Correlations Emerge!",
      body: "Half of the black hole\u2019s initial entropy has now radiated away. At this turning point\u2014called Page Time\u2014the black hole can no longer hide new entanglement inside. Newly emitted Hawking photons now carry subtle quantum correlations tied to earlier radiation!",
      callout: "New Objective: Select a glowing color-coded Hawking photon orbiting the rim, then select its matching imprinted bit (\u2191, \u2193, +, or \u2212) on the 2D grid to recover it and pull the Page Curve downward!"
    },
    late: {
      kicker: "Final Stage \u2022 Late Evaporation",
      title: "The Horizon Shrinks \u2014 Decode Faster!",
      body: "As the black hole loses mass, its 2D Event Horizon boundary contracts inward and radiates Hawking photons faster. Every late photon you link with its matching imprinted bit recovers quantum information and drives Entanglement Entropy back toward zero.",
      callout: "Watch the glowing cyan Page Curve diverge from the classical dashed line! Recover at least 12 of 16 bits before evaporation reaches 100% to confirm information preservation."
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Event Horizon",
      definition: "The invisible boundary around a black hole where gravity becomes so strong that nothing\u2014not even light\u2014can escape directly. In our simulation, it is the shrinking glowing cyan ring."
    },
    {
      term: "Black Hole Information Paradox",
      definition: "A famous puzzle in physics: quantum mechanics says information about what fell into a black hole can never be truly erased, yet early calculations suggested Hawking radiation was completely random."
    },
    {
      term: "Hawking Radiation",
      definition: "Faint quantum particles (like photons) slowly emitted near a black hole\u2019s event horizon, causing the black hole to lose energy and gradually evaporate over cosmic time."
    },
    {
      term: "Entanglement Entropy (S)",
      definition: "A measure of how much quantum information is shared (or hidden) between the escaping Hawking radiation and the remaining black hole interior."
    },
    {
      term: "Page Curve & Page Time",
      definition: "Physicist Don Page showed that if information is preserved, entanglement entropy rises during early evaporation, peaks at the halfway mark (Page Time), and then drops all the way back to zero as the black hole finishes evaporating."
    },
    {
      term: "Holographic Principle",
      definition: "The mind-bending idea that all the 3D information inside a region of space\u2014including a black hole\u2014can be completely encoded on its 2D outer boundary surface, just like a 2D hologram stores a 3D image."
    },
    {
      term: "Quantum Correlation",
      definition: "Subtle hidden links between particles emitted at different times. Individually, each late Hawking photon looks noisy, but together their correlations reconstruct every bit that fell in."
    }
  ];

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/systems/simulation.ts
  var GRID_DIM = 6;
  var TOTAL_BITS = 16;
  var WIN_MIN_BITS = 12;
  var TOTAL_SIM_DURATION_S = 84;
  var PAGE_TIME_T = 0.36;
  var LATE_PHASE_T = 0.56;
  var HorizonSimulation = class extends eventemitter3_default {
    screen = "title";
    phase = "early";
    paused = false;
    evaporationT = 0;
    elapsedActiveS = 0;
    tiles = [];
    fallingBits = [];
    photons = [];
    ripples = [];
    beams = [];
    callouts = [];
    curveSamples = [];
    bitsScheduled = 0;
    bitsImprinted = 0;
    bitsRecovered = 0;
    earlyPhotonsLogged = 0;
    score = 0;
    streak = 0;
    attempts = 0;
    hits = 0;
    victory = false;
    selectedPhotonId = null;
    selectedTileId = null;
    tutorialHighlight = null;
    nextBitId = 1;
    nextPhotonId = 1;
    bitSpawnTimer = 0.5;
    photonSpawnTimer = 1.1;
    curveSampleTimer = 0;
    shrinkTier = 0;
    pageTimeAnnounced = false;
    latePhaseAnnounced = false;
    rngSeed = 1337;
    constructor() {
      super();
      this.initGrid();
      this.seedTitleAmbient();
    }
    rand() {
      this.rngSeed |= 0;
      this.rngSeed = this.rngSeed + 1831565813 | 0;
      let t = Math.imul(this.rngSeed ^ this.rngSeed >>> 15, 1 | this.rngSeed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    initGrid() {
      this.tiles = [];
      const center = (GRID_DIM - 1) / 2;
      let id = 0;
      for (let r = 0; r < GRID_DIM; r++) {
        for (let c = 0; c < GRID_DIM; c++) {
          const dx = c - center;
          const dy = r - center;
          const distFromCenter = Math.hypot(dx, dy);
          this.tiles.push({
            id: id++,
            row: r,
            col: c,
            distFromCenter,
            active: true,
            bitKind: null,
            bitId: null,
            imprintedAt: 0,
            recovered: false,
            recoveredAt: 0,
            pulseEnergy: 0,
            warningPulse: 0
          });
        }
      }
    }
    seedTitleAmbient() {
      const previewIndices = [8, 10, 14, 15, 20, 21, 26];
      previewIndices.forEach((idx, i) => {
        const tile = this.tiles[idx];
        if (tile) {
          tile.bitKind = BIT_KINDS[i % BIT_KINDS.length];
          tile.bitId = this.nextBitId++;
          tile.pulseEnergy = 0.6;
        }
      });
      this.curveSamples = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        this.curveSamples.push({
          t,
          classicalS: this.computeClassicalEntropy(t),
          idealS: this.computeIdealPageEntropy(t),
          playerS: this.computeIdealPageEntropy(t)
        });
      }
    }
    startNewRun() {
      this.rngSeed = (Date.now() ^ 1597463007) >>> 0;
      this.screen = "playing";
      this.phase = "early";
      this.paused = false;
      this.evaporationT = 0;
      this.elapsedActiveS = 0;
      this.bitsScheduled = 0;
      this.bitsImprinted = 0;
      this.bitsRecovered = 0;
      this.earlyPhotonsLogged = 0;
      this.score = 0;
      this.streak = 0;
      this.attempts = 0;
      this.hits = 0;
      this.victory = false;
      this.selectedPhotonId = null;
      this.selectedTileId = null;
      this.fallingBits = [];
      this.photons = [];
      this.ripples = [];
      this.beams = [];
      this.callouts = [];
      this.curveSamples = [
        { t: 0, classicalS: 0, playerS: 0, idealS: 0 }
      ];
      this.nextBitId = 1;
      this.nextPhotonId = 1;
      this.bitSpawnTimer = 0.45;
      this.photonSpawnTimer = 1.25;
      this.curveSampleTimer = 0;
      this.shrinkTier = 0;
      this.pageTimeAnnounced = false;
      this.latePhaseAnnounced = false;
      this.initGrid();
      this.spawnFallingBit();
      this.spawnFallingBit();
      this.emitState();
    }
    getHorizonRadiusNorm() {
      if (this.evaporationT <= PAGE_TIME_T) {
        return 1;
      }
      const lateRatio = (this.evaporationT - PAGE_TIME_T) / (1 - PAGE_TIME_T);
      return Math.max(0.56, 1 - lateRatio * 0.44);
    }
    computeClassicalEntropy(t) {
      return Math.min(1, Math.pow(t, 0.88) * 1.02);
    }
    computeIdealPageEntropy(t) {
      const peakT = 0.42;
      const peakS = 0.86;
      if (t <= peakT) {
        return peakS * Math.sin(t / peakT * (Math.PI / 2));
      }
      const rem = (t - peakT) / (1 - peakT);
      return Math.max(0, peakS * Math.cos(rem * (Math.PI / 2)));
    }
    computeCurrentPlayerEntropy() {
      if (this.screen === "title") return 0.5;
      const peakS = 0.86;
      if (this.evaporationT < PAGE_TIME_T) {
        const timeRise = this.evaporationT / PAGE_TIME_T * 0.72;
        const bitRise = this.bitsImprinted / TOTAL_BITS * 0.25;
        const logBonus = Math.min(0.08, this.earlyPhotonsLogged * 0.02);
        return Math.min(peakS, timeRise + bitRise * 0.6 + logBonus);
      }
      const unrecovered = Math.max(0, TOTAL_BITS - this.bitsRecovered);
      const remainingRatio = unrecovered / TOTAL_BITS;
      return Math.max(0, Math.min(0.92, remainingRatio * peakS));
    }
    step(dt) {
      const clampedDt = Math.min(dt, 0.1);
      this.updateVisualEffects(clampedDt);
      if (this.screen !== "playing" || this.paused) {
        return;
      }
      this.elapsedActiveS += clampedDt;
      this.evaporationT = Math.min(1, this.elapsedActiveS / TOTAL_SIM_DURATION_S);
      if (this.evaporationT >= PAGE_TIME_T && !this.pageTimeAnnounced) {
        this.pageTimeAnnounced = true;
        this.phase = "page_time";
        this.photons = this.photons.filter((p) => p.correlated);
        this.spawnCorrelatedPhoton();
        this.spawnCorrelatedPhoton();
        this.emit("phaseReached", "page_time");
        this.emitState();
      } else if (this.evaporationT >= LATE_PHASE_T && !this.latePhaseAnnounced) {
        this.latePhaseAnnounced = true;
        this.phase = "late";
        this.emit("phaseReached", "late");
        this.emitState();
      }
      this.updateHorizonShrinkage();
      if (this.bitsScheduled < TOTAL_BITS) {
        this.bitSpawnTimer -= clampedDt;
        if (this.bitSpawnTimer <= 0) {
          this.spawnFallingBit();
          this.bitSpawnTimer = this.evaporationT < PAGE_TIME_T ? 2.1 : 1.7;
        }
      }
      for (let i = this.fallingBits.length - 1; i >= 0; i--) {
        const fb = this.fallingBits[i];
        fb.progress += clampedDt / fb.duration;
        if (fb.progress >= 1) {
          const tile = this.tiles[fb.targetTileId];
          if (tile) {
            tile.bitKind = fb.kind;
            tile.bitId = fb.id;
            tile.imprintedAt = this.elapsedActiveS;
            tile.pulseEnergy = 1;
            this.bitsImprinted++;
            this.emit("bitImprinted", tile.id, fb.kind);
          }
          this.fallingBits.splice(i, 1);
        }
      }
      this.photonSpawnTimer -= clampedDt;
      const maxPhotons = this.phase === "early" ? 4 : this.phase === "page_time" ? 5 : 6;
      if (this.photonSpawnTimer <= 0 && this.photons.length < maxPhotons) {
        if (this.phase === "early") {
          this.spawnThermalPhoton();
          this.photonSpawnTimer = 2.6;
        } else {
          const unrecovered = this.getUnrecoveredImprintedTiles();
          if (unrecovered.length > 0) {
            this.spawnCorrelatedPhoton();
            this.photonSpawnTimer = this.phase === "late" ? 1.55 : 1.95;
          } else {
            this.photonSpawnTimer = 0.8;
          }
        }
      }
      if (this.phase !== "early") {
        const unrecovered = this.getUnrecoveredImprintedTiles();
        const correlatedCount = this.photons.filter((p) => p.correlated).length;
        if (unrecovered.length > 0 && correlatedCount < Math.min(2, unrecovered.length)) {
          this.spawnCorrelatedPhoton();
        }
      }
      for (let i = this.photons.length - 1; i >= 0; i--) {
        const p = this.photons[i];
        p.age += clampedDt;
        p.angle += p.angularSpeed * clampedDt;
        p.orbitNorm += p.radialSpeed * clampedDt;
        if (p.age >= p.maxAge || p.orbitNorm > 1.72) {
          if (this.selectedPhotonId === p.id) {
            this.selectedPhotonId = null;
          }
          this.photons.splice(i, 1);
        }
      }
      this.curveSampleTimer += clampedDt;
      if (this.curveSampleTimer >= 0.35) {
        this.curveSampleTimer = 0;
        this.pushCurveSample();
        this.emitState();
      }
      if (this.bitsRecovered >= TOTAL_BITS) {
        this.finishSimulation(true);
      } else if (this.evaporationT >= 1) {
        this.finishSimulation(this.bitsRecovered >= WIN_MIN_BITS);
      }
    }
    updateVisualEffects(dt) {
      for (const tile of this.tiles) {
        if (tile.pulseEnergy > 0) {
          tile.pulseEnergy = Math.max(0, tile.pulseEnergy - dt * 1.6);
        }
        if (tile.warningPulse > 0) {
          tile.warningPulse = Math.max(0, tile.warningPulse - dt * 0.9);
        }
      }
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += dt * (r.maxRadius * 1.85);
        r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
        if (r.radius >= r.maxRadius) {
          this.ripples.splice(i, 1);
        }
      }
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.life -= dt;
        if (b.life <= 0) {
          this.beams.splice(i, 1);
        }
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life -= dt;
        c.y -= dt * 36;
        if (c.life <= 0) {
          this.callouts.splice(i, 1);
        }
      }
    }
    updateHorizonShrinkage() {
      let targetTier = 0;
      if (this.evaporationT >= 0.8) targetTier = 3;
      else if (this.evaporationT >= 0.62) targetTier = 2;
      else if (this.evaporationT >= 0.44) targetTier = 1;
      if (targetTier > this.shrinkTier) {
        this.shrinkTier = targetTier;
        const maxDist = targetTier === 1 ? 3.2 : targetTier === 2 ? 2.65 : 2.15;
        for (const tile of this.tiles) {
          if (tile.active && tile.distFromCenter > maxDist) {
            if (tile.bitKind && !tile.recovered) {
              const innerOpen = this.tiles.find(
                (t) => t.active && t.distFromCenter <= maxDist && !t.bitKind && !this.isTileTargeted(t.id)
              );
              if (innerOpen) {
                innerOpen.bitKind = tile.bitKind;
                innerOpen.bitId = tile.bitId;
                innerOpen.imprintedAt = tile.imprintedAt;
                innerOpen.warningPulse = 1;
                tile.bitKind = null;
                tile.bitId = null;
              }
            }
            tile.active = false;
          } else if (tile.active && tile.bitKind && !tile.recovered && tile.distFromCenter > maxDist - 0.65) {
            tile.warningPulse = 1;
          }
        }
        this.emit("horizonShrink", targetTier);
        this.emitState();
      }
    }
    isTileTargeted(tileId) {
      return this.fallingBits.some((fb) => fb.targetTileId === tileId);
    }
    spawnFallingBit() {
      if (this.bitsScheduled >= TOTAL_BITS) return;
      const candidates = this.tiles.filter(
        (t) => t.active && !t.bitKind && !this.isTileTargeted(t.id)
      );
      if (candidates.length === 0) return;
      candidates.sort((a, b) => a.distFromCenter - b.distFromCenter);
      const poolSize = Math.min(candidates.length, 12);
      const pick = candidates[Math.floor(this.rand() * poolSize)];
      const kind = BIT_KINDS[this.bitsScheduled % BIT_KINDS.length];
      const angle = this.rand() * Math.PI * 2;
      this.bitsScheduled++;
      this.fallingBits.push({
        id: this.nextBitId++,
        kind,
        targetTileId: pick.id,
        startX: Math.cos(angle) * 1.9,
        // normalized offsets from grid center
        startY: Math.sin(angle) * 1.9,
        progress: 0,
        duration: 1.35
      });
    }
    spawnThermalPhoton() {
      const angle = this.rand() * Math.PI * 2;
      const dir = this.rand() > 0.5 ? 1 : -1;
      this.photons.push({
        id: this.nextPhotonId++,
        correlated: false,
        bitKind: null,
        angle,
        orbitNorm: 1.08,
        angularSpeed: dir * (0.36 + this.rand() * 0.24),
        radialSpeed: 0.042,
        age: 0,
        maxAge: 11.5,
        logged: false,
        screenX: 0,
        screenY: 0
      });
    }
    spawnCorrelatedPhoton() {
      const unrecovered = this.getUnrecoveredImprintedTiles();
      if (unrecovered.length === 0) return;
      const activeKindCounts = /* @__PURE__ */ new Map();
      for (const p of this.photons) {
        if (p.correlated && p.bitKind) {
          activeKindCounts.set(p.bitKind, (activeKindCounts.get(p.bitKind) ?? 0) + 1);
        }
      }
      const sorted = [...unrecovered].sort((a, b) => {
        const ca = activeKindCounts.get(a.bitKind) ?? 0;
        const cb = activeKindCounts.get(b.bitKind) ?? 0;
        return ca - cb;
      });
      const chosenTile = sorted[Math.floor(this.rand() * Math.min(sorted.length, 3))];
      const angle = this.rand() * Math.PI * 2;
      const dir = this.rand() > 0.5 ? 1 : -1;
      const speedBoost = this.phase === "late" ? 1.2 : 1;
      this.photons.push({
        id: this.nextPhotonId++,
        correlated: true,
        bitKind: chosenTile.bitKind,
        angle,
        orbitNorm: Math.max(0.82, this.getHorizonRadiusNorm() + 0.14),
        angularSpeed: dir * (0.32 + this.rand() * 0.22) * speedBoost,
        radialSpeed: 0.036 * speedBoost,
        age: 0,
        maxAge: this.phase === "late" ? 11.5 : 13.5,
        logged: false,
        screenX: 0,
        screenY: 0
      });
    }
    getUnrecoveredImprintedTiles() {
      return this.tiles.filter((t) => t.bitKind !== null && !t.recovered);
    }
    handlePhotonClick(photonId, tileScreenPos) {
      if (this.screen !== "playing" || this.paused) return false;
      const idx = this.photons.findIndex((p) => p.id === photonId);
      if (idx === -1) return false;
      const photon = this.photons[idx];
      if (!photon.correlated) {
        this.photons.splice(idx, 1);
        this.earlyPhotonsLogged++;
        this.score += 50;
        this.attempts++;
        this.hits++;
        this.addRipple(photon.screenX, photon.screenY, 61695, 78);
        this.addCallout(photon.screenX, photon.screenY - 12, "+50 THERMAL LOGGED", "#00f0ff");
        this.pushCurveSample();
        this.emit("photonLogged", photonId);
        this.emitState();
        return true;
      }
      if (this.selectedTileId !== null) {
        return this.attemptLink(photon.id, this.selectedTileId, tileScreenPos);
      }
      this.selectedPhotonId = this.selectedPhotonId === photon.id ? null : photon.id;
      this.emit("photonLogged", photonId);
      this.emitState();
      return true;
    }
    handleTileClick(tileId, tileScreenPos) {
      if (this.screen !== "playing" || this.paused) return false;
      const tile = this.tiles[tileId];
      if (!tile || !tile.bitKind || tile.recovered) return false;
      if (this.phase === "early") {
        const pos = tileScreenPos?.(tileId) ?? { x: 0, y: 0 };
        this.addCallout(pos.x, pos.y - 14, "LOCKED UNTIL PAGE TIME", "#ffb703");
        this.emit("mismatch");
        return false;
      }
      if (this.selectedPhotonId !== null) {
        return this.attemptLink(this.selectedPhotonId, tileId, tileScreenPos);
      }
      this.selectedTileId = this.selectedTileId === tileId ? null : tileId;
      this.emit("photonLogged", tileId);
      this.emitState();
      return true;
    }
    attemptLink(photonId, tileId, tileScreenPos) {
      const pIdx = this.photons.findIndex((p) => p.id === photonId);
      const tile = this.tiles[tileId];
      if (pIdx === -1 || !tile || !tile.bitKind || tile.recovered) {
        this.selectedPhotonId = null;
        this.selectedTileId = null;
        return false;
      }
      const photon = this.photons[pIdx];
      const tPos = tileScreenPos?.(tileId) ?? { x: photon.screenX, y: photon.screenY };
      this.attempts++;
      if (photon.correlated && photon.bitKind === tile.bitKind) {
        const kind = tile.bitKind;
        const meta = BIT_METADATA[kind];
        tile.recovered = true;
        tile.recoveredAt = this.elapsedActiveS;
        tile.pulseEnergy = 1;
        this.photons.splice(pIdx, 1);
        this.selectedPhotonId = null;
        this.selectedTileId = null;
        this.bitsRecovered++;
        this.hits++;
        this.streak++;
        const gained = 150 + Math.min(150, (this.streak - 1) * 25);
        this.score += gained;
        this.beams.push({
          x1: photon.screenX,
          y1: photon.screenY,
          x2: tPos.x,
          y2: tPos.y,
          colorNum: meta.colorNum,
          life: 0.48,
          maxLife: 0.48
        });
        this.addRipple(tPos.x, tPos.y, meta.colorNum, 220);
        this.addRipple(tPos.x, tPos.y, 61695, 150);
        this.addCallout(tPos.x, tPos.y - 18, `+${gained} BIT RECOVERED!`, meta.colorHex);
        for (const other of this.tiles) {
          const d = Math.hypot(other.row - tile.row, other.col - tile.col);
          if (d <= 2.2) {
            other.pulseEnergy = Math.max(other.pulseEnergy, 0.85 - d * 0.25);
          }
        }
        this.pushCurveSample();
        this.emit("bitLinked", tile.id, kind, this.streak);
        this.emitState();
        if (this.bitsRecovered >= TOTAL_BITS) {
          this.finishSimulation(true);
        }
        return true;
      } else {
        this.streak = 0;
        this.selectedPhotonId = null;
        this.selectedTileId = null;
        this.addCallout(tPos.x, tPos.y - 16, "CORRELATION MISMATCH", "#ff4d6d");
        this.emit("mismatch");
        this.emitState();
        return false;
      }
    }
    addRipple(x, y, colorNum, maxRadius) {
      this.ripples.push({ x, y, colorNum, radius: 10, maxRadius, alpha: 1 });
    }
    addCallout(x, y, text, colorHex) {
      this.callouts.push({ x, y, text, colorHex, life: 1.15, maxLife: 1.15 });
    }
    pushCurveSample() {
      const t = this.evaporationT;
      this.curveSamples.push({
        t,
        classicalS: this.computeClassicalEntropy(t),
        idealS: this.computeIdealPageEntropy(t),
        playerS: this.computeCurrentPlayerEntropy()
      });
      if (this.curveSamples.length > 260) {
        this.curveSamples.shift();
      }
    }
    finishSimulation(victory) {
      if (this.screen === "gameover") return;
      this.screen = "gameover";
      this.victory = victory;
      this.selectedPhotonId = null;
      this.selectedTileId = null;
      if (victory && this.bitsRecovered >= TOTAL_BITS) {
        this.score += 500;
      }
      this.pushCurveSample();
      const snap = this.getSnapshot();
      this.emit("simFinished", snap);
      this.emitState();
    }
    getSnapshot() {
      const accuracy = this.attempts === 0 ? 100 : Math.round(this.hits / this.attempts * 100);
      return {
        screen: this.screen,
        phase: this.phase,
        evaporationT: this.evaporationT,
        horizonRadiusNorm: this.getHorizonRadiusNorm(),
        totalBits: TOTAL_BITS,
        bitsImprinted: this.bitsImprinted,
        bitsRecovered: this.bitsRecovered,
        earlyPhotonsLogged: this.earlyPhotonsLogged,
        score: this.score,
        streak: this.streak,
        attempts: this.attempts,
        hits: this.hits,
        accuracy,
        currentEntropy: this.computeCurrentPlayerEntropy(),
        classicalEntropy: this.computeClassicalEntropy(this.evaporationT),
        selectedPhotonId: this.selectedPhotonId,
        selectedTileId: this.selectedTileId,
        victory: this.victory,
        paused: this.paused
      };
    }
    emitState() {
      this.emit("stateChange", this.getSnapshot());
    }
  };

  // src/scenes/HorizonScene.ts
  var HorizonScene = class extends import_phaser.default.Scene {
    sim;
    audio;
    onReadyCallback;
    bgImage;
    gridGfx;
    fxGfx;
    curveGfx;
    tileSprites = /* @__PURE__ */ new Map();
    tileBadges = /* @__PURE__ */ new Map();
    photonSprites = /* @__PURE__ */ new Map();
    photonBadges = /* @__PURE__ */ new Map();
    fallingSprites = /* @__PURE__ */ new Map();
    calloutTexts = [];
    // Page Curve static & dynamic labels
    curveTitleText;
    curveYAxisText;
    curveXAxisText;
    curvePageTimeText;
    curveLegendClassical;
    curveLegendQuantum;
    curveTelemetryText;
    gridCaptionText;
    layout;
    animTime = 0;
    pointerX = 0;
    pointerY = 0;
    resizeHandler;
    constructor() {
      super("HorizonScene");
    }
    bindExternal(sim, audio, onReady) {
      this.sim = sim;
      this.audio = audio;
      this.onReadyCallback = onReady;
    }
    preload() {
      this.load.image("cosmic_bg", "assets/backgrounds/cosmic_horizon_bg.png");
      this.load.image("bit_amber", "assets/sprites/bit_amber.png");
      this.load.image("bit_magenta", "assets/sprites/bit_magenta.png");
      this.load.image("bit_cyan", "assets/sprites/bit_cyan.png");
      this.load.image("bit_violet", "assets/sprites/bit_violet.png");
      this.load.image("photon_hawking", "assets/sprites/photon_hawking.png");
    }
    create() {
      this.pointerX = 0;
      this.pointerY = 0;
      this.animTime = 0;
      this.tileSprites.clear();
      this.tileBadges.clear();
      this.photonSprites.clear();
      this.photonBadges.clear();
      this.fallingSprites.clear();
      this.calloutTexts = [];
      this.bgImage = this.add.image(0, 0, "cosmic_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.fxGfx = this.add.graphics().setDepth(8);
      this.curveGfx = this.add.graphics().setDepth(4);
      this.gridCaptionText = this.add.text(0, 0, "2D HOLOGRAPHIC EVENT HORIZON", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#7eeeff",
        letterSpacing: 2
      }).setOrigin(0.5, 0.5).setDepth(6);
      this.curveTitleText = this.add.text(0, 0, "LIVE PAGE CURVE  \u2022  ENTANGLEMENT ENTROPY", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#00f0ff"
      }).setOrigin(0, 0).setDepth(6);
      this.curveYAxisText = this.add.text(0, 0, "Entropy (S)", {
        fontFamily: "Space Mono, monospace",
        fontSize: "11px",
        color: "#9db6d3"
      }).setOrigin(0.5, 0.5).setRotation(-Math.PI / 2).setDepth(6);
      this.curveXAxisText = this.add.text(0, 0, "Evaporation Time (t)  \u2192", {
        fontFamily: "Space Mono, monospace",
        fontSize: "11px",
        color: "#9db6d3"
      }).setOrigin(0.5, 0).setDepth(6);
      this.curvePageTimeText = this.add.text(0, 0, "PAGE TIME", {
        fontFamily: "Space Mono, monospace",
        fontSize: "10px",
        fontStyle: "bold",
        color: "#ffb703"
      }).setOrigin(0.5, 0).setDepth(6);
      this.curveLegendClassical = this.add.text(0, 0, "--- Classical Hawking", {
        fontFamily: "Space Mono, monospace",
        fontSize: "11px",
        color: "#ff6ba9"
      }).setOrigin(0, 0).setDepth(6);
      this.curveLegendQuantum = this.add.text(0, 0, "\u2500\u2500\u2500 Quantum Page Curve", {
        fontFamily: "Space Mono, monospace",
        fontSize: "11px",
        color: "#00f0ff"
      }).setOrigin(0, 0).setDepth(6);
      this.curveTelemetryText = this.add.text(0, 0, "S = 0.00   |   t = 0%   |   R = 100%", {
        fontFamily: "Space Mono, monospace",
        fontSize: "12px",
        color: "#e6f6ff"
      }).setOrigin(0, 0).setDepth(6);
      this.computeLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.computeLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.input.on("pointermove", (pointer) => {
        this.pointerX = pointer.x;
        this.pointerY = pointer.y;
      });
      this.input.on("pointerdown", (pointer) => {
        this.audio.unlockAndStartBgm();
        this.pointerX = pointer.x;
        this.pointerY = pointer.y;
        this.handleCanvasTap(pointer.x, pointer.y);
      });
      this.onReadyCallback?.();
    }
    computeLayout(width, height) {
      const isPortrait = height > width * 1.05;
      const topSafe = width < 720 ? 96 : 86;
      const pad = isPortrait ? 14 : 22;
      const usableH = Math.max(240, height - topSafe - pad);
      let gridCx;
      let gridCy;
      let gridSize;
      let curveX;
      let curveY;
      let curveW;
      let curveH;
      if (isPortrait) {
        const gridZoneH = usableH * 0.58;
        gridSize = Math.min(width * 0.64, gridZoneH * 0.68, 310);
        gridCx = width * 0.5;
        gridCy = topSafe + gridZoneH * 0.48;
        curveW = width - pad * 2;
        curveH = Math.max(150, usableH * 0.37);
        curveX = pad;
        curveY = height - curveH - pad;
      } else {
        const leftZoneW = width * 0.58;
        gridSize = Math.min(leftZoneW * 0.56, usableH * 0.66, 380);
        gridCx = leftZoneW * 0.5;
        gridCy = topSafe + usableH * 0.5;
        curveW = Math.min(460, Math.max(260, width * 0.37));
        curveH = Math.min(420, Math.max(220, usableH * 0.78));
        curveX = width - curveW - pad;
        curveY = topSafe + (usableH - curveH) * 0.5;
      }
      this.layout = {
        width,
        height,
        isPortrait,
        topSafe,
        gridCx,
        gridCy,
        gridSize,
        tileSize: gridSize / GRID_DIM,
        curveX,
        curveY,
        curveW,
        curveH
      };
      if (this.bgImage) {
        this.bgImage.setPosition(width * 0.5, height * 0.5);
        const texW = this.bgImage.width || 2048;
        const texH = this.bgImage.height || 1024;
        const coverScale = Math.max(width / texW, height / texH) * 1.18;
        this.bgImage.setScale(coverScale);
      }
      const captionY = gridCy + gridSize * 0.5 + (isPortrait ? 20 : 28);
      this.gridCaptionText.setPosition(gridCx, Math.min(captionY, isPortrait ? curveY - 14 : height - 16));
      this.gridCaptionText.setFontSize(isPortrait ? "11px" : "13px");
    }
    getTileCenter(tileId) {
      const row = Math.floor(tileId / GRID_DIM);
      const col = tileId % GRID_DIM;
      const { gridCx, gridCy, gridSize, tileSize } = this.layout;
      const left = gridCx - gridSize / 2;
      const top = gridCy - gridSize / 2;
      return {
        x: left + (col + 0.5) * tileSize,
        y: top + (row + 0.5) * tileSize
      };
    }
    handleCanvasTap(px, py) {
      if (this.sim.screen !== "playing" || this.sim.paused) return;
      let closestPhotonId = null;
      let closestDist = 38;
      for (const p of this.sim.photons) {
        const d = Math.hypot(px - p.screenX, py - p.screenY);
        if (d < closestDist) {
          closestDist = d;
          closestPhotonId = p.id;
        }
      }
      if (closestPhotonId !== null) {
        this.sim.handlePhotonClick(closestPhotonId, (tid) => this.getTileCenter(tid));
        return;
      }
      const { gridCx, gridCy, gridSize, tileSize } = this.layout;
      const left = gridCx - gridSize / 2;
      const top = gridCy - gridSize / 2;
      if (px >= left && px <= left + gridSize && py >= top && py <= top + gridSize) {
        const col = Math.floor((px - left) / tileSize);
        const row = Math.floor((py - top) / tileSize);
        if (row >= 0 && row < GRID_DIM && col >= 0 && col < GRID_DIM) {
          const tileId = row * GRID_DIM + col;
          this.sim.handleTileClick(tileId, (tid) => this.getTileCenter(tid));
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.animTime += dt;
      if (this.bgImage) {
        this.bgImage.setRotation(Math.sin(this.animTime * 0.08) * 0.04);
      }
      this.sim.step(dt);
      this.fxGfx.clear();
      this.renderHorizonGrid();
      this.renderFallingBits();
      this.renderPhotons();
      this.renderEffects();
      this.renderPageCurve();
    }
    renderHorizonGrid() {
      const g = this.gridGfx;
      g.clear();
      const { gridCx, gridCy, gridSize, tileSize } = this.layout;
      const left = gridCx - gridSize / 2;
      const top = gridCy - gridSize / 2;
      const radiusNorm = this.sim.getHorizonRadiusNorm();
      const horizonPx = gridSize * 0.56 * radiusNorm;
      if (this.sim.tutorialHighlight === "grid") {
        const pulse = 0.55 + 0.35 * Math.sin(this.animTime * 5);
        g.lineStyle(3, 61695, pulse);
        g.strokeRoundedRect(left - 14, top - 14, gridSize + 28, gridSize + 28, 14);
      }
      g.fillStyle(263954, 0.72);
      g.fillCircle(gridCx, gridCy, horizonPx);
      const ringPulse = 0.72 + 0.25 * Math.sin(this.animTime * 3.2);
      const ringColor = this.sim.phase === "late" ? 16731540 : this.sim.phase === "page_time" ? 16758531 : 61695;
      g.lineStyle(6, ringColor, 0.14 * ringPulse);
      g.strokeCircle(gridCx, gridCy, horizonPx + 5);
      g.lineStyle(2.2, ringColor, 0.85 * ringPulse);
      g.strokeCircle(gridCx, gridCy, horizonPx);
      g.lineStyle(1, 61695, 0.16);
      g.strokeCircle(gridCx, gridCy, gridSize * 0.66);
      const activeTileIds = /* @__PURE__ */ new Set();
      const selectedPhoton = this.sim.photons.find((p) => p.id === this.sim.selectedPhotonId);
      for (const tile of this.sim.tiles) {
        const tx = left + tile.col * tileSize;
        const ty = top + tile.row * tileSize;
        const cx = tx + tileSize / 2;
        const cy = ty + tileSize / 2;
        const inset = 2.5;
        const w = tileSize - inset * 2;
        if (!tile.active && !tile.bitKind) {
          g.lineStyle(1, 1716306, 0.18);
          g.strokeRoundedRect(tx + inset, ty + inset, w, w, 5);
        } else {
          let fillAlpha = 0.36;
          let fillColor = 529964;
          let borderColor = 61695;
          let borderAlpha = tile.active ? 0.34 : 0.15;
          if (tile.recovered) {
            fillColor = 732470;
            fillAlpha = 0.5;
            borderColor = 3462041;
            borderAlpha = 0.55;
          } else if (tile.bitKind) {
            const meta = BIT_METADATA[tile.bitKind];
            fillColor = meta.colorNum;
            fillAlpha = 0.14 + tile.pulseEnergy * 0.28;
            borderColor = meta.colorNum;
            borderAlpha = 0.72;
          }
          const isMatchHint = selectedPhoton?.correlated && selectedPhoton.bitKind === tile.bitKind && !tile.recovered;
          if (tile.id === this.sim.selectedTileId || isMatchHint) {
            const glow = 0.65 + 0.35 * Math.sin(this.animTime * 8);
            g.lineStyle(2.8, 16777215, glow);
            g.strokeRoundedRect(tx + inset - 1, ty + inset - 1, w + 2, w + 2, 6);
          }
          if (tile.warningPulse > 0) {
            g.lineStyle(2.5, 16731501, tile.warningPulse * 0.85);
            g.strokeRoundedRect(tx + inset - 2, ty + inset - 2, w + 4, w + 4, 6);
          }
          g.fillStyle(fillColor, fillAlpha);
          g.fillRoundedRect(tx + inset, ty + inset, w, w, 5);
          g.lineStyle(1.3, borderColor, borderAlpha + tile.pulseEnergy * 0.3);
          g.strokeRoundedRect(tx + inset, ty + inset, w, w, 5);
        }
        if (tile.bitKind) {
          activeTileIds.add(tile.id);
          const meta = BIT_METADATA[tile.bitKind];
          let sprite = this.tileSprites.get(tile.id);
          if (!sprite) {
            sprite = this.add.image(cx, cy, meta.textureKey).setDepth(5);
            this.tileSprites.set(tile.id, sprite);
          } else if (sprite.texture.key !== meta.textureKey) {
            sprite.setTexture(meta.textureKey);
          }
          const bob = Math.sin(this.animTime * 2.8 + tile.id * 0.7) * 1.4;
          const targetDisplay = tileSize * (tile.recovered ? 0.42 : 0.68);
          const scale = targetDisplay / 256;
          sprite.setPosition(cx, cy + bob);
          sprite.setScale(scale * (1 + tile.pulseEnergy * 0.16));
          sprite.setAlpha(tile.recovered ? 0.38 : 0.96);
          let badge = this.tileBadges.get(tile.id);
          if (!badge) {
            badge = this.add.text(cx, cy, meta.symbol, {
              fontFamily: "Space Mono, monospace",
              fontSize: "12px",
              fontStyle: "bold",
              color: "#ffffff",
              stroke: "#040814",
              strokeThickness: 3
            }).setOrigin(0.5, 0.5).setDepth(6);
            this.tileBadges.set(tile.id, badge);
          }
          badge.setText(tile.recovered ? "\u2713" : meta.symbol);
          badge.setColor(tile.recovered ? "#34d399" : "#ffffff");
          badge.setPosition(cx + tileSize * 0.25, cy - tileSize * 0.25);
          badge.setAlpha(tile.recovered ? 0.9 : 0.95);
        }
      }
      for (const [tid, sp] of this.tileSprites.entries()) {
        if (!activeTileIds.has(tid)) {
          sp.destroy();
          this.tileSprites.delete(tid);
          this.tileBadges.get(tid)?.destroy();
          this.tileBadges.delete(tid);
        }
      }
    }
    renderFallingBits() {
      const activeIds = /* @__PURE__ */ new Set();
      const { gridCx, gridCy, gridSize, tileSize } = this.layout;
      for (const fb of this.sim.fallingBits) {
        activeIds.add(fb.id);
        const target = this.getTileCenter(fb.targetTileId);
        const sx = gridCx + fb.startX * (gridSize * 0.55);
        const sy = gridCy + fb.startY * (gridSize * 0.55);
        const t = import_phaser.default.Math.Easing.Cubic.InOut(Math.min(1, fb.progress));
        const x = import_phaser.default.Math.Linear(sx, target.x, t);
        const y = import_phaser.default.Math.Linear(sy, target.y, t);
        const meta = BIT_METADATA[fb.kind];
        this.fxGfx.lineStyle(2, meta.colorNum, 0.45 * (1 - t * 0.5));
        this.fxGfx.lineBetween(x, y, import_phaser.default.Math.Linear(sx, target.x, Math.max(0, t - 0.18)), import_phaser.default.Math.Linear(sy, target.y, Math.max(0, t - 0.18)));
        let sprite = this.fallingSprites.get(fb.id);
        if (!sprite) {
          sprite = this.add.image(x, y, meta.textureKey).setDepth(7);
          this.fallingSprites.set(fb.id, sprite);
        }
        sprite.setPosition(x, y);
        const sc = tileSize * (0.95 - t * 0.28) / 256;
        sprite.setScale(sc);
        sprite.setRotation(t * Math.PI * 0.5);
      }
      for (const [id, sp] of this.fallingSprites.entries()) {
        if (!activeIds.has(id)) {
          sp.destroy();
          this.fallingSprites.delete(id);
        }
      }
    }
    renderPhotons() {
      const activeIds = /* @__PURE__ */ new Set();
      const { gridCx, gridCy, gridSize, isPortrait } = this.layout;
      const baseRadius = gridSize * 0.52;
      const photonDisplay = isPortrait ? 38 : 44;
      for (const p of this.sim.photons) {
        activeIds.add(p.id);
        const r = baseRadius * p.orbitNorm;
        p.screenX = gridCx + Math.cos(p.angle) * r;
        p.screenY = gridCy + Math.sin(p.angle) * r;
        const isSelected = this.sim.selectedPhotonId === p.id;
        const ringColor = p.correlated && p.bitKind ? BIT_METADATA[p.bitKind].colorNum : 61695;
        if (this.sim.tutorialHighlight === "photons") {
          const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 6);
          this.fxGfx.lineStyle(2.5, 16758531, pulse);
          this.fxGfx.strokeCircle(p.screenX, p.screenY, photonDisplay * 0.72);
        }
        const haloPulse = 1 + 0.12 * Math.sin(this.animTime * 5 + p.id);
        this.fxGfx.fillStyle(ringColor, isSelected ? 0.34 : 0.16);
        this.fxGfx.fillCircle(p.screenX, p.screenY, photonDisplay * 0.56 * haloPulse);
        this.fxGfx.lineStyle(isSelected ? 3 : 1.8, isSelected ? 16777215 : ringColor, 0.92);
        this.fxGfx.strokeCircle(p.screenX, p.screenY, photonDisplay * 0.5 * haloPulse);
        if (isSelected) {
          this.fxGfx.lineStyle(2, ringColor, 0.65);
          this.fxGfx.lineBetween(p.screenX, p.screenY, this.pointerX, this.pointerY);
        }
        let sprite = this.photonSprites.get(p.id);
        if (!sprite) {
          sprite = this.add.image(p.screenX, p.screenY, "photon_hawking").setDepth(7);
          this.photonSprites.set(p.id, sprite);
        }
        sprite.setPosition(p.screenX, p.screenY);
        sprite.setScale(photonDisplay / 256 * (isSelected ? 1.15 : 1));
        sprite.setRotation(this.animTime * 1.4 + p.id);
        if (p.correlated && p.bitKind) {
          sprite.setTint(BIT_METADATA[p.bitKind].colorNum);
        } else {
          sprite.clearTint();
        }
        const label = p.correlated && p.bitKind ? BIT_METADATA[p.bitKind].symbol : "?";
        let badge = this.photonBadges.get(p.id);
        if (!badge) {
          badge = this.add.text(p.screenX, p.screenY, label, {
            fontFamily: "Space Mono, monospace",
            fontSize: "15px",
            fontStyle: "bold",
            color: "#ffffff",
            stroke: "#040814",
            strokeThickness: 4
          }).setOrigin(0.5, 0.5).setDepth(9);
          this.photonBadges.set(p.id, badge);
        }
        badge.setText(label);
        badge.setPosition(p.screenX, p.screenY);
      }
      for (const [id, sp] of this.photonSprites.entries()) {
        if (!activeIds.has(id)) {
          sp.destroy();
          this.photonSprites.delete(id);
          this.photonBadges.get(id)?.destroy();
          this.photonBadges.delete(id);
        }
      }
    }
    renderEffects() {
      const fx = this.fxGfx;
      for (const r of this.sim.ripples) {
        fx.lineStyle(3 * r.alpha + 0.6, r.colorNum, r.alpha * 0.88);
        fx.strokeCircle(r.x, r.y, r.radius);
      }
      for (const b of this.sim.beams) {
        const a = Math.max(0, b.life / b.maxLife);
        fx.lineStyle(7 * a, b.colorNum, a * 0.35);
        fx.lineBetween(b.x1, b.y1, b.x2, b.y2);
        fx.lineStyle(2.4, 16777215, a * 0.95);
        fx.lineBetween(b.x1, b.y1, b.x2, b.y2);
      }
      while (this.calloutTexts.length < this.sim.callouts.length) {
        const txt = this.add.text(0, 0, "", {
          fontFamily: "Chakra Petch, sans-serif",
          fontSize: "14px",
          fontStyle: "bold",
          color: "#ffffff",
          stroke: "#040814",
          strokeThickness: 4
        }).setOrigin(0.5, 0.5).setDepth(12);
        this.calloutTexts.push(txt);
      }
      for (let i = 0; i < this.calloutTexts.length; i++) {
        const txt = this.calloutTexts[i];
        const c = this.sim.callouts[i];
        if (c) {
          txt.setVisible(true);
          txt.setPosition(c.x, c.y);
          txt.setText(c.text);
          txt.setColor(c.colorHex);
          txt.setAlpha(Math.min(1, c.life / c.maxLife * 1.4));
        } else {
          txt.setVisible(false);
        }
      }
    }
    renderPageCurve() {
      const g = this.curveGfx;
      g.clear();
      const { curveX, curveY, curveW, curveH, isPortrait } = this.layout;
      g.fillStyle(462110, 0.86);
      g.fillRoundedRect(curveX, curveY, curveW, curveH, 14);
      if (this.sim.tutorialHighlight === "curve") {
        const pulse = 0.55 + 0.4 * Math.sin(this.animTime * 5);
        g.lineStyle(3, 61695, pulse);
        g.strokeRoundedRect(curveX - 4, curveY - 4, curveW + 8, curveH + 8, 16);
      } else {
        g.lineStyle(1.4, 61695, 0.36);
        g.strokeRoundedRect(curveX, curveY, curveW, curveH, 14);
      }
      const padL = isPortrait ? 38 : 44;
      const padR = 18;
      const padT = isPortrait ? 32 : 44;
      const padB = isPortrait ? 46 : 64;
      const plotX = curveX + padL;
      const plotY = curveY + padT;
      const plotW = Math.max(80, curveW - padL - padR);
      const plotH = Math.max(60, curveH - padT - padB);
      this.curveTitleText.setText(curveW < 360 ? "PAGE CURVE \u2022 ENTROPY (S)" : "LIVE PAGE CURVE  \u2022  ENTANGLEMENT ENTROPY").setPosition(curveX + 14, curveY + (isPortrait ? 8 : 12)).setFontSize(isPortrait || curveW < 360 ? "12px" : "14px");
      this.curveYAxisText.setPosition(curveX + 14, plotY + plotH * 0.5);
      this.curveXAxisText.setPosition(plotX + plotW * 0.5, plotY + plotH + 6);
      g.lineStyle(1, 1717079, 0.45);
      for (let i = 0; i <= 4; i++) {
        const gy = plotY + plotH * i / 4;
        g.lineBetween(plotX, gy, plotX + plotW, gy);
      }
      for (let i = 0; i <= 4; i++) {
        const gx = plotX + plotW * i / 4;
        g.lineBetween(gx, plotY, gx, plotY + plotH);
      }
      g.lineStyle(1.6, 8037580, 0.7);
      g.lineBetween(plotX, plotY, plotX, plotY + plotH);
      g.lineBetween(plotX, plotY + plotH, plotX + plotW, plotY + plotH);
      const ptX = plotX + PAGE_TIME_T * plotW;
      g.lineStyle(1.4, 16758531, 0.6);
      for (let y = plotY; y < plotY + plotH; y += 9) {
        g.lineBetween(ptX, y, ptX, Math.min(plotY + plotH, y + 5));
      }
      this.curvePageTimeText.setPosition(ptX, plotY + 2);
      g.lineStyle(1.6, 16711790, 0.45);
      const steps = 36;
      for (let i = 0; i < steps; i += 2) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const x0 = plotX + t0 * plotW;
        const y0 = plotY + (1 - this.sim.computeClassicalEntropy(t0)) * plotH;
        const x1 = plotX + t1 * plotW;
        const y1 = plotY + (1 - this.sim.computeClassicalEntropy(t1)) * plotH;
        g.lineBetween(x0, y0, x1, y1);
      }
      g.lineStyle(1.2, 61695, 0.2);
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = plotX + t * plotW;
        const y = plotY + (1 - this.sim.computeIdealPageEntropy(t)) * plotH;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
      const samples = this.sim.curveSamples;
      if (samples.length >= 2) {
        g.fillStyle(61695, 0.14);
        g.beginPath();
        g.moveTo(plotX + samples[0].t * plotW, plotY + plotH);
        for (const s of samples) {
          g.lineTo(plotX + s.t * plotW, plotY + (1 - s.playerS) * plotH);
        }
        const last = samples[samples.length - 1];
        g.lineTo(plotX + last.t * plotW, plotY + plotH);
        g.closePath();
        g.fillPath();
        g.lineStyle(5, 61695, 0.25);
        g.beginPath();
        samples.forEach((s, idx) => {
          const sx = plotX + s.t * plotW;
          const sy = plotY + (1 - s.playerS) * plotH;
          if (idx === 0) g.moveTo(sx, sy);
          else g.lineTo(sx, sy);
        });
        g.strokePath();
        g.lineStyle(2.4, 8321535, 0.98);
        g.beginPath();
        samples.forEach((s, idx) => {
          const sx = plotX + s.t * plotW;
          const sy = plotY + (1 - s.playerS) * plotH;
          if (idx === 0) g.moveTo(sx, sy);
          else g.lineTo(sx, sy);
        });
        g.strokePath();
        const lx = plotX + last.t * plotW;
        const ly = plotY + (1 - last.playerS) * plotH;
        const dotR = 4.5 + Math.sin(this.animTime * 6) * 1.4;
        g.fillStyle(61695, 0.35);
        g.fillCircle(lx, ly, dotR + 4);
        g.fillStyle(16777215, 1);
        g.fillCircle(lx, ly, dotR);
      }
      const legendY = isPortrait ? curveY + curveH - 18 : curveY + curveH - 22;
      this.curveLegendQuantum.setPosition(curveX + 14, legendY - (isPortrait ? 0 : 16));
      this.curveLegendClassical.setPosition(
        isPortrait ? curveX + curveW * 0.5 : curveX + 14,
        legendY
      );
      const entropyStr = this.sim.computeCurrentPlayerEntropy().toFixed(2);
      const evapPct = Math.round(this.sim.evaporationT * 100);
      const radiusPct = Math.round(this.sim.getHorizonRadiusNorm() * 100);
      this.curveTelemetryText.setText(`S=${entropyStr}  t=${evapPct}%  R=${radiusPct}%`).setPosition(
        isPortrait ? curveX + curveW - 14 : curveX + curveW - 14,
        isPortrait ? curveY + 9 : legendY - 8
      ).setOrigin(1, 0).setFontSize(isPortrait ? "10px" : "11.5px");
    }
  };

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

  // src/systems/audio.ts
  var AudioController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "holographic_horizon_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      await this.audio.load({
        bgm: "assets/audio/cosmic_bgm.mp3",
        link: "assets/audio/sfx_link.wav",
        imprint: "assets/audio/sfx_imprint.wav",
        photon: "assets/audio/sfx_photon.wav",
        shrink: "assets/audio/sfx_shrink.wav",
        error: "assets/audio/sfx_error.wav",
        phase: "assets/audio/sfx_phase.wav",
        victory: "assets/audio/sfx_victory.wav",
        click: "assets/audio/sfx_click.wav"
      });
      this.loaded = true;
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 900 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playLink(streak = 1) {
      const rate = Math.min(1.28, 1 + (streak - 1) * 0.05);
      this.audio.playSfx("link", { volume: 0.78, rate });
    }
    playImprint() {
      this.audio.playSfx("imprint", { volume: 0.42, jitter: 0.08 });
    }
    playPhoton() {
      this.audio.playSfx("photon", { volume: 0.56, jitter: 0.06 });
    }
    playShrink() {
      this.audio.playSfx("shrink", { volume: 0.55 });
    }
    playError() {
      this.audio.playSfx("error", { volume: 0.6 });
    }
    playPhase() {
      this.audio.playSfx("phase", { volume: 0.72 });
    }
    playVictory() {
      this.audio.playSfx("victory", { volume: 0.8 });
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.45 });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/ui/OverlayController.ts
  var OverlayController = class {
    sim;
    audio;
    isTouch;
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    topHud = document.getElementById("top-hud");
    hintStrip = document.getElementById("hint-strip");
    phasePill = document.getElementById("phase-pill");
    phaseLabel = document.getElementById("phase-label");
    bitsCounter = document.getElementById("bits-counter");
    scoreCounter = document.getElementById("score-counter");
    accuracyCounter = document.getElementById("accuracy-counter");
    btnGlossary = document.getElementById("btn-glossary");
    btnTutorial = document.getElementById("btn-tutorial");
    btnMute = document.getElementById("btn-mute");
    tutorialCard = document.getElementById("tutorial-card");
    tutorialStepBadge = document.getElementById("tutorial-step-badge");
    tutorialTitle = document.getElementById("tutorial-title");
    tutorialBody = document.getElementById("tutorial-body");
    btnTutorialNext = document.getElementById("btn-tutorial-next");
    btnTutorialSkip = document.getElementById("btn-tutorial-skip");
    phaseModal = document.getElementById("phase-modal");
    phaseModalKicker = document.getElementById("phase-modal-kicker");
    phaseModalTitle = document.getElementById("phase-modal-title");
    phaseModalBody = document.getElementById("phase-modal-body");
    phaseModalCallout = document.getElementById("phase-modal-callout");
    btnPhaseContinue = document.getElementById("btn-phase-continue");
    summaryModal = document.getElementById("summary-modal");
    summaryKicker = document.getElementById("summary-kicker");
    summaryTitle = document.getElementById("summary-title");
    summaryBody = document.getElementById("summary-body");
    summaryBits = document.getElementById("summary-bits");
    summaryEntropy = document.getElementById("summary-entropy");
    summaryAccuracy = document.getElementById("summary-accuracy");
    summaryScore = document.getElementById("summary-score");
    summaryTakeaway = document.getElementById("summary-takeaway");
    btnSummaryGlossary = document.getElementById("btn-summary-glossary");
    btnRestart = document.getElementById("btn-restart");
    glossaryBackdrop = document.getElementById("glossary-backdrop");
    glossaryList = document.getElementById("glossary-list");
    btnGlossaryClose = document.getElementById("btn-glossary-close");
    tutorialStepIdx = -1;
    hasSeenTutorial = false;
    pauseReasons = /* @__PURE__ */ new Set();
    constructor(sim, audio) {
      this.sim = sim;
      this.audio = audio;
      this.isTouch = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      this.populateGlossary();
      this.bindEvents();
      this.updateMuteLabel();
    }
    markSceneReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "Start Simulation";
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const entry of GLOSSARY_ENTRIES) {
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `<div class="glossary-term">${entry.term}</div><p class="glossary-def">${entry.definition}</p>`;
        this.glossaryList.appendChild(item);
      }
    }
    addPauseReason(reason) {
      this.pauseReasons.add(reason);
      this.sim.paused = this.pauseReasons.size > 0;
    }
    removePauseReason(reason) {
      this.pauseReasons.delete(reason);
      this.sim.paused = this.pauseReasons.size > 0;
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.startSimulation();
      });
      this.btnGlossary.addEventListener("click", () => {
        this.audio.playClick();
        this.openGlossary();
      });
      this.btnGlossaryClose.addEventListener("click", () => {
        this.audio.playClick();
        this.closeGlossary();
      });
      this.glossaryBackdrop.addEventListener("click", (e) => {
        if (e.target === this.glossaryBackdrop) {
          this.audio.playClick();
          this.closeGlossary();
        }
      });
      this.btnTutorial.addEventListener("click", () => {
        this.audio.playClick();
        this.openTutorial();
      });
      this.btnTutorialNext.addEventListener("click", () => {
        this.audio.playClick();
        this.advanceTutorial();
      });
      this.btnTutorialSkip.addEventListener("click", () => {
        this.audio.playClick();
        this.closeTutorial();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      this.btnPhaseContinue.addEventListener("click", () => {
        this.audio.playClick();
        this.phaseModal.classList.add("hidden");
        this.removePauseReason("phase_popup");
      });
      this.btnSummaryGlossary.addEventListener("click", () => {
        this.audio.playClick();
        this.openGlossary();
      });
      this.btnRestart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.summaryModal.classList.add("hidden");
        this.pauseReasons.clear();
        this.sim.startNewRun();
        this.topHud.classList.remove("hidden");
        this.hintStrip.classList.remove("hidden");
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (!this.glossaryBackdrop.classList.contains("hidden")) {
            this.closeGlossary();
          } else if (this.tutorialStepIdx >= 0) {
            this.closeTutorial();
          } else {
            this.sim.selectedPhotonId = null;
            this.sim.selectedTileId = null;
            this.sim.emitState();
          }
        } else if (e.key === "g" || e.key === "G") {
          if (this.sim.screen !== "title") {
            if (this.glossaryBackdrop.classList.contains("hidden")) this.openGlossary();
            else this.closeGlossary();
          }
        } else if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.updateMuteLabel();
        }
      });
      this.sim.on("stateChange", (snap) => this.syncHud(snap));
      this.sim.on("bitImprinted", () => this.audio.playImprint());
      this.sim.on("photonLogged", () => this.audio.playPhoton());
      this.sim.on("bitLinked", (_tid, _kind, streak) => {
        this.audio.playLink(streak);
        navigator.vibrate?.(15);
      });
      this.sim.on("mismatch", () => this.audio.playError());
      this.sim.on("horizonShrink", () => this.audio.playShrink());
      this.sim.on("phaseReached", (phase) => this.showPhasePopup(phase));
      this.sim.on("simFinished", (snap) => this.showSummary(snap));
    }
    startSimulation() {
      this.titleOverlay.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.topHud.classList.remove("hidden");
      this.hintStrip.classList.remove("hidden");
      this.pauseReasons.clear();
      this.sim.startNewRun();
      if (!this.hasSeenTutorial) {
        this.hasSeenTutorial = true;
        this.openTutorial();
      }
    }
    openTutorial() {
      this.tutorialStepIdx = 0;
      this.addPauseReason("tutorial");
      this.renderTutorialStep();
      this.tutorialCard.classList.remove("hidden");
    }
    advanceTutorial() {
      this.tutorialStepIdx++;
      if (this.tutorialStepIdx >= TUTORIAL_STEPS.length) {
        this.closeTutorial();
      } else {
        this.renderTutorialStep();
      }
    }
    renderTutorialStep() {
      const step = TUTORIAL_STEPS[this.tutorialStepIdx];
      this.tutorialStepBadge.textContent = `Step ${this.tutorialStepIdx + 1} of ${TUTORIAL_STEPS.length}`;
      this.tutorialTitle.textContent = step.title;
      this.tutorialBody.textContent = this.isTouch ? step.bodyTouch : step.bodyDesktop;
      this.btnTutorialNext.textContent = this.tutorialStepIdx === TUTORIAL_STEPS.length - 1 ? "Start Lab" : "Next";
      this.sim.tutorialHighlight = step.highlight;
    }
    closeTutorial() {
      this.tutorialStepIdx = -1;
      this.sim.tutorialHighlight = null;
      this.tutorialCard.classList.add("hidden");
      this.removePauseReason("tutorial");
    }
    showPhasePopup(phase) {
      const content = PHASE_POPUPS[phase];
      this.audio.playPhase();
      this.addPauseReason("phase_popup");
      this.phaseModalKicker.textContent = content.kicker;
      this.phaseModalTitle.textContent = content.title;
      this.phaseModalBody.textContent = content.body;
      this.phaseModalCallout.textContent = content.callout;
      this.phaseModal.classList.remove("hidden");
    }
    openGlossary() {
      this.addPauseReason("glossary");
      this.glossaryBackdrop.classList.remove("hidden");
    }
    closeGlossary() {
      this.glossaryBackdrop.classList.add("hidden");
      this.removePauseReason("glossary");
    }
    showSummary(snap) {
      this.phaseModal.classList.add("hidden");
      this.tutorialCard.classList.add("hidden");
      this.sim.tutorialHighlight = null;
      if (snap.victory) {
        this.audio.playVictory();
        this.summaryKicker.textContent = "Quantum Information Preserved!";
        this.summaryTitle.textContent = "Page Curve Verified";
        this.summaryBody.textContent = "Outstanding cosmology! By linking late-stage Hawking photons to the bits imprinted on the shrinking 2D event horizon, you proved that quantum information escaped rather than vanishing forever.";
        this.summaryTakeaway.textContent = "Key Takeaway: Instead of rising forever like classical physics predicted, your Entanglement Entropy peaked at Page Time and fell back down\u2014matching the Holographic Principle and Don Page\u2019s quantum curve!";
      } else {
        this.audio.playShrink();
        this.summaryKicker.textContent = "Evaporation Complete \u2022 Residual Entropy";
        this.summaryTitle.textContent = "Horizon Faded Before Full Recovery";
        this.summaryBody.textContent = `The black hole finished evaporating with ${snap.bitsRecovered} of ${snap.totalBits} bits decoded (goal: ${WIN_MIN_BITS}+ bits). Because the shrinking horizon faded before enough correlations were matched, entropy remained unrecovered.`;
        this.summaryTakeaway.textContent = "Tip: As soon as Page Time hits, watch for color-and-symbol-coded Hawking photons (\u2191, \u2193, +, \u2212) around the rim and quickly pair each one with its matching imprinted tile on the 2D grid!";
      }
      this.summaryBits.textContent = `${snap.bitsRecovered} / ${snap.totalBits}`;
      this.summaryEntropy.textContent = snap.currentEntropy.toFixed(2);
      this.summaryAccuracy.textContent = `${snap.accuracy}%`;
      this.summaryScore.textContent = `${snap.score}`;
      this.summaryModal.classList.remove("hidden");
    }
    syncHud(snap) {
      this.bitsCounter.textContent = `${snap.bitsRecovered} / ${snap.totalBits} bits`;
      this.scoreCounter.textContent = `${snap.score}`;
      this.accuracyCounter.textContent = `${snap.accuracy}%`;
      this.phasePill.className = `phase-pill phase-${snap.phase}`;
      const actionWord = this.isTouch ? "Tap" : "Click";
      if (snap.phase === "early") {
        this.phaseLabel.textContent = "Early Evaporation";
        this.hintStrip.textContent = `Early Stage: ${actionWord} random (?) Hawking photons to log rising entropy while bits imprint on the 2D horizon.`;
      } else if (snap.phase === "page_time") {
        this.phaseLabel.textContent = "Page Time";
        this.hintStrip.textContent = snap.selectedPhotonId !== null ? `Photon selected! Now ${actionWord.toLowerCase()} its matching symbol bit on the 2D grid.` : `Page Time! ${actionWord} a correlated Hawking photon (\u2191 \u2193 + \u2212), then its matching imprinted bit on the grid!`;
      } else {
        this.phaseLabel.textContent = "Late Evaporation";
        this.hintStrip.textContent = snap.selectedPhotonId !== null ? `Link active! ${actionWord} the matching imprinted bit before the horizon shrinks!` : `Late Stage: Horizon shrinking! Rapidly link correlated photons to matching grid bits to drive entropy to zero!`;
      }
    }
    updateMuteLabel() {
      this.btnMute.textContent = this.audio.isMuted() ? "Sound: Off" : "Sound: On";
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const sim = new HorizonSimulation();
    const audio = new AudioController();
    const overlay = new OverlayController(sim, audio);
    const scene = new HorizonScene();
    audio.preload().catch(() => {
    });
    scene.bindExternal(sim, audio, () => {
      overlay.markSceneReady();
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      backgroundColor: "#070913",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        roundPixels: false
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const buildState = () => {
      const snap = sim.getSnapshot();
      return {
        screen: snap.screen,
        score: snap.score,
        lives: Math.max(0, snap.totalBits - (snap.totalBits - snap.bitsRecovered)),
        phase: snap.phase,
        evaporationT: Number(snap.evaporationT.toFixed(3)),
        bitsRecovered: snap.bitsRecovered,
        totalBits: snap.totalBits,
        accuracy: snap.accuracy,
        currentEntropy: Number(snap.currentEntropy.toFixed(3)),
        paused: snap.paused,
        player: { x: Math.round(window.innerWidth * 0.3), y: Math.round(window.innerHeight * 0.5) }
      };
    };
    window.game = {
      get state() {
        return buildState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
      },
      pause() {
        sim.paused = true;
        sim.emitState();
      },
      resume() {
        sim.paused = false;
        sim.emitState();
      },
      startSimulation() {
        overlay.startSimulation();
      },
      restart() {
        sim.startNewRun();
      }
    };
  }
  bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVlBbm5aYy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL0hvcml6b25TY2VuZS50cyIsICIuLi9zcmMvZGF0YS9lZHVjYXRpb24udHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvc3lzdGVtcy9zaW11bGF0aW9uLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvc3lzdGVtcy9hdWRpby50cyIsICIuLi9zcmMvdWkvT3ZlcmxheUNvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEhvcml6b25TY2VuZSB9IGZyb20gJy4vc2NlbmVzL0hvcml6b25TY2VuZSc7XG5pbXBvcnQgeyBBdWRpb0NvbnRyb2xsZXIgfSBmcm9tICcuL3N5c3RlbXMvYXVkaW8nO1xuaW1wb3J0IHsgSG9yaXpvblNpbXVsYXRpb24gfSBmcm9tICcuL3N5c3RlbXMvc2ltdWxhdGlvbic7XG5pbXBvcnQgeyBPdmVybGF5Q29udHJvbGxlciB9IGZyb20gJy4vdWkvT3ZlcmxheUNvbnRyb2xsZXInO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEVuc3VyZSBvZmZsaW5lIE9GTCBmb250cyBhcmUgcmVhZHkgYmVmb3JlIGRyYXdpbmcgQ2FudmFzL1dlYkdMIHR5cG9ncmFwaHlcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZ3JhY2VmdWxseSBpZiBmb250IGxvYWRpbmcgcHJvbWlzZSByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3Qgc2ltID0gbmV3IEhvcml6b25TaW11bGF0aW9uKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IEF1ZGlvQ29udHJvbGxlcigpO1xuICBjb25zdCBvdmVybGF5ID0gbmV3IE92ZXJsYXlDb250cm9sbGVyKHNpbSwgYXVkaW8pO1xuICBjb25zdCBzY2VuZSA9IG5ldyBIb3Jpem9uU2NlbmUoKTtcblxuICAvLyBQcmVsb2FkIGF1ZGlvIGluIHBhcmFsbGVsIHdpdGggUGhhc2VyIGJvb3RcbiAgYXVkaW8ucHJlbG9hZCgpLmNhdGNoKCgpID0+IHtcbiAgICAvLyBBdWRpbyBwcmVsb2FkIGZhaWx1cmUgc2hvdWxkIG5ldmVyIGJsb2NrIGdhbWVwbGF5XG4gIH0pO1xuXG4gIHNjZW5lLmJpbmRFeHRlcm5hbChzaW0sIGF1ZGlvLCAoKSA9PiB7XG4gICAgb3ZlcmxheS5tYXJrU2NlbmVSZWFkeSgpO1xuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzA5MTMnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICByb3VuZFBpeGVsczogZmFsc2UsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIC8vIFJlZ2lzdGVyIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgZGVidWcgJiBwbGF5dGVzdCBoYW5kbGVcbiAgY29uc3QgYnVpbGRTdGF0ZSA9ICgpID0+IHtcbiAgICBjb25zdCBzbmFwID0gc2ltLmdldFNuYXBzaG90KCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogc25hcC5zY3JlZW4sXG4gICAgICBzY29yZTogc25hcC5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBzbmFwLnRvdGFsQml0cyAtIChzbmFwLnRvdGFsQml0cyAtIHNuYXAuYml0c1JlY292ZXJlZCkpLFxuICAgICAgcGhhc2U6IHNuYXAucGhhc2UsXG4gICAgICBldmFwb3JhdGlvblQ6IE51bWJlcihzbmFwLmV2YXBvcmF0aW9uVC50b0ZpeGVkKDMpKSxcbiAgICAgIGJpdHNSZWNvdmVyZWQ6IHNuYXAuYml0c1JlY292ZXJlZCxcbiAgICAgIHRvdGFsQml0czogc25hcC50b3RhbEJpdHMsXG4gICAgICBhY2N1cmFjeTogc25hcC5hY2N1cmFjeSxcbiAgICAgIGN1cnJlbnRFbnRyb3B5OiBOdW1iZXIoc25hcC5jdXJyZW50RW50cm9weS50b0ZpeGVkKDMpKSxcbiAgICAgIHBhdXNlZDogc25hcC5wYXVzZWQsXG4gICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZCh3aW5kb3cuaW5uZXJXaWR0aCAqIDAuMyksIHk6IE1hdGgucm91bmQod2luZG93LmlubmVySGVpZ2h0ICogMC41KSB9LFxuICAgIH07XG4gIH07XG5cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGJ1aWxkU3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNpbS5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IHRydWU7XG4gICAgICBzaW0uZW1pdFN0YXRlKCk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgICBzaW0uZW1pdFN0YXRlKCk7XG4gICAgfSxcbiAgICBzdGFydFNpbXVsYXRpb24oKSB7XG4gICAgICBvdmVybGF5LnN0YXJ0U2ltdWxhdGlvbigpO1xuICAgIH0sXG4gICAgcmVzdGFydCgpIHtcbiAgICAgIHNpbS5zdGFydE5ld1J1bigpO1xuICAgIH0sXG4gIH07XG59XG5cbmJvb3RzdHJhcCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEJJVF9NRVRBREFUQSB9IGZyb20gJy4uL2RhdGEvZWR1Y2F0aW9uJztcbmltcG9ydCB7IEF1ZGlvQ29udHJvbGxlciB9IGZyb20gJy4uL3N5c3RlbXMvYXVkaW8nO1xuaW1wb3J0IHsgR1JJRF9ESU0sIEhvcml6b25TaW11bGF0aW9uLCBQQUdFX1RJTUVfVCB9IGZyb20gJy4uL3N5c3RlbXMvc2ltdWxhdGlvbic7XG5cbmludGVyZmFjZSBMYXlvdXRNZXRyaWNzIHtcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG4gIGlzUG9ydHJhaXQ6IGJvb2xlYW47XG4gIHRvcFNhZmU6IG51bWJlcjtcbiAgZ3JpZEN4OiBudW1iZXI7XG4gIGdyaWRDeTogbnVtYmVyO1xuICBncmlkU2l6ZTogbnVtYmVyO1xuICB0aWxlU2l6ZTogbnVtYmVyO1xuICBjdXJ2ZVg6IG51bWJlcjtcbiAgY3VydmVZOiBudW1iZXI7XG4gIGN1cnZlVzogbnVtYmVyO1xuICBjdXJ2ZUg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEhvcml6b25TY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgc2ltITogSG9yaXpvblNpbXVsYXRpb247XG4gIHByaXZhdGUgYXVkaW8hOiBBdWRpb0NvbnRyb2xsZXI7XG4gIHByaXZhdGUgb25SZWFkeUNhbGxiYWNrPzogKCkgPT4gdm9pZDtcblxuICBwcml2YXRlIGJnSW1hZ2U/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZ3JpZEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjdXJ2ZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHRpbGVTcHJpdGVzOiBNYXA8bnVtYmVyLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIHRpbGVCYWRnZXM6IE1hcDxudW1iZXIsIFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0PiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBwaG90b25TcHJpdGVzOiBNYXA8bnVtYmVyLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIHBob3RvbkJhZGdlczogTWFwPG51bWJlciwgUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIGZhbGxpbmdTcHJpdGVzOiBNYXA8bnVtYmVyLCBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U+ID0gbmV3IE1hcCgpO1xuICBwcml2YXRlIGNhbGxvdXRUZXh0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuXG4gIC8vIFBhZ2UgQ3VydmUgc3RhdGljICYgZHluYW1pYyBsYWJlbHNcbiAgcHJpdmF0ZSBjdXJ2ZVRpdGxlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGN1cnZlWUF4aXNUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY3VydmVYQXhpc1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBjdXJ2ZVBhZ2VUaW1lVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGN1cnZlTGVnZW5kQ2xhc3NpY2FsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY3VydmVMZWdlbmRRdWFudHVtITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY3VydmVUZWxlbWV0cnlUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZ3JpZENhcHRpb25UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBsYXlvdXQhOiBMYXlvdXRNZXRyaWNzO1xuICBwcml2YXRlIGFuaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBwb2ludGVyWCA9IDA7XG4gIHByaXZhdGUgcG9pbnRlclkgPSAwO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ0hvcml6b25TY2VuZScpO1xuICB9XG5cbiAgcHVibGljIGJpbmRFeHRlcm5hbChcbiAgICBzaW06IEhvcml6b25TaW11bGF0aW9uLFxuICAgIGF1ZGlvOiBBdWRpb0NvbnRyb2xsZXIsXG4gICAgb25SZWFkeT86ICgpID0+IHZvaWQsXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IG9uUmVhZHk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29zbWljX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb3NtaWNfaG9yaXpvbl9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JpdF9hbWJlcicsICdhc3NldHMvc3ByaXRlcy9iaXRfYW1iZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiaXRfbWFnZW50YScsICdhc3NldHMvc3ByaXRlcy9iaXRfbWFnZW50YS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JpdF9jeWFuJywgJ2Fzc2V0cy9zcHJpdGVzL2JpdF9jeWFuLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYml0X3Zpb2xldCcsICdhc3NldHMvc3ByaXRlcy9iaXRfdmlvbGV0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGhvdG9uX2hhd2tpbmcnLCAnYXNzZXRzL3Nwcml0ZXMvcGhvdG9uX2hhd2tpbmcucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5wb2ludGVyWCA9IDA7XG4gICAgdGhpcy5wb2ludGVyWSA9IDA7XG4gICAgdGhpcy5hbmltVGltZSA9IDA7XG4gICAgdGhpcy50aWxlU3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMudGlsZUJhZGdlcy5jbGVhcigpO1xuICAgIHRoaXMucGhvdG9uU3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMucGhvdG9uQmFkZ2VzLmNsZWFyKCk7XG4gICAgdGhpcy5mYWxsaW5nU3ByaXRlcy5jbGVhcigpO1xuICAgIHRoaXMuY2FsbG91dFRleHRzID0gW107XG5cbiAgICAvLyBDb3NtaWMgYmFja2dyb3VuZFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjb3NtaWNfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gTGF5ZXJlZCBncmFwaGljc1xuICAgIHRoaXMuZ3JpZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5jdXJ2ZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyBDYXB0aW9uIHVuZGVyIHRoZSAyRCBIb3Jpem9uIEdyaWRcbiAgICB0aGlzLmdyaWRDYXB0aW9uVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnMkQgSE9MT0dSQVBISUMgRVZFTlQgSE9SSVpPTicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyM3ZWVlZmYnLFxuICAgICAgICBsZXR0ZXJTcGFjaW5nOiAyLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICAvLyBQYWdlIEN1cnZlIHRleHQgbGFiZWxzXG4gICAgdGhpcy5jdXJ2ZVRpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnTElWRSBQQUdFIENVUlZFICBcdTIwMjIgIEVOVEFOR0xFTUVOVCBFTlRST1BZJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzAwZjBmZicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy5jdXJ2ZVlBeGlzVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnRW50cm9weSAoUyknLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZSBNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBjb2xvcjogJyM5ZGI2ZDMnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0Um90YXRpb24oLU1hdGguUEkgLyAyKVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy5jdXJ2ZVhBeGlzVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnRXZhcG9yYXRpb24gVGltZSAodCkgIFx1MjE5MicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnIzlkYjZkMycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDApXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICB0aGlzLmN1cnZlUGFnZVRpbWVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdQQUdFIFRJTUUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZSBNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEwcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZiNzAzJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIHRoaXMuY3VydmVMZWdlbmRDbGFzc2ljYWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJy0tLSBDbGFzc2ljYWwgSGF3a2luZycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmNmJhOScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy5jdXJ2ZUxlZ2VuZFF1YW50dW0gPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1x1MjUwMFx1MjUwMFx1MjUwMCBRdWFudHVtIFBhZ2UgQ3VydmUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZSBNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBjb2xvcjogJyMwMGYwZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIHRoaXMuY3VydmVUZWxlbWV0cnlUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTID0gMC4wMCAgIHwgICB0ID0gMCUgICB8ICAgUiA9IDEwMCUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZSBNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyNlNmY2ZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIC8vIENvbXB1dGUgaW5pdGlhbCBsYXlvdXRcbiAgICB0aGlzLmNvbXB1dGVMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgLy8gU3Vic2NyaWJlIHRvIFBoYXNlciBTY2FsZU1hbmFnZXIgcmVzaXplIGFuZCB1bnN1YnNjcmliZSBjbGVhbmx5IG9uIHNodXRkb3duXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmNvbXB1dGVMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFBvaW50ZXIgLyB0b3VjaCBpbnB1dFxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcG9pbnRlci54O1xuICAgICAgdGhpcy5wb2ludGVyWSA9IHBvaW50ZXIueTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcG9pbnRlci54O1xuICAgICAgdGhpcy5wb2ludGVyWSA9IHBvaW50ZXIueTtcbiAgICAgIHRoaXMuaGFuZGxlQ2FudmFzVGFwKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICB9KTtcblxuICAgIC8vIE5vdGlmeSBib290c3RyYXAgdGhhdCBzY2VuZSBpcyByZWFkeSBzbyBTdGFydCBDVEEgdW5sb2NrcyBjbGVhbmx5XG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGhlaWdodCA+IHdpZHRoICogMS4wNTtcbiAgICBjb25zdCB0b3BTYWZlID0gd2lkdGggPCA3MjAgPyA5NiA6IDg2OyAvLyBSb29tIGZvciBUb3AgSFVEICsgSGludCBzdHJpcFxuICAgIGNvbnN0IHBhZCA9IGlzUG9ydHJhaXQgPyAxNCA6IDIyO1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgyNDAsIGhlaWdodCAtIHRvcFNhZmUgLSBwYWQpO1xuXG4gICAgbGV0IGdyaWRDeDogbnVtYmVyO1xuICAgIGxldCBncmlkQ3k6IG51bWJlcjtcbiAgICBsZXQgZ3JpZFNpemU6IG51bWJlcjtcbiAgICBsZXQgY3VydmVYOiBudW1iZXI7XG4gICAgbGV0IGN1cnZlWTogbnVtYmVyO1xuICAgIGxldCBjdXJ2ZVc6IG51bWJlcjtcbiAgICBsZXQgY3VydmVIOiBudW1iZXI7XG5cbiAgICBpZiAoaXNQb3J0cmFpdCkge1xuICAgICAgLy8gVG9wIH41NyU6IDJEIEhvcml6b24gR3JpZDsgQm90dG9tIH4zNyU6IExpdmUgUGFnZSBDdXJ2ZSBQYW5lbFxuICAgICAgY29uc3QgZ3JpZFpvbmVIID0gdXNhYmxlSCAqIDAuNTg7XG4gICAgICBncmlkU2l6ZSA9IE1hdGgubWluKHdpZHRoICogMC42NCwgZ3JpZFpvbmVIICogMC42OCwgMzEwKTtcbiAgICAgIGdyaWRDeCA9IHdpZHRoICogMC41O1xuICAgICAgZ3JpZEN5ID0gdG9wU2FmZSArIGdyaWRab25lSCAqIDAuNDg7XG5cbiAgICAgIGN1cnZlVyA9IHdpZHRoIC0gcGFkICogMjtcbiAgICAgIGN1cnZlSCA9IE1hdGgubWF4KDE1MCwgdXNhYmxlSCAqIDAuMzcpO1xuICAgICAgY3VydmVYID0gcGFkO1xuICAgICAgY3VydmVZID0gaGVpZ2h0IC0gY3VydmVIIC0gcGFkO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBMYW5kc2NhcGUgLyBEZXNrdG9wOiBMZWZ0LUNlbnRlciA1OCUgR3JpZDsgUmlnaHQgMzglIFBhZ2UgQ3VydmVcbiAgICAgIGNvbnN0IGxlZnRab25lVyA9IHdpZHRoICogMC41ODtcbiAgICAgIGdyaWRTaXplID0gTWF0aC5taW4obGVmdFpvbmVXICogMC41NiwgdXNhYmxlSCAqIDAuNjYsIDM4MCk7XG4gICAgICBncmlkQ3ggPSBsZWZ0Wm9uZVcgKiAwLjU7XG4gICAgICBncmlkQ3kgPSB0b3BTYWZlICsgdXNhYmxlSCAqIDAuNTtcblxuICAgICAgY3VydmVXID0gTWF0aC5taW4oNDYwLCBNYXRoLm1heCgyNjAsIHdpZHRoICogMC4zNykpO1xuICAgICAgY3VydmVIID0gTWF0aC5taW4oNDIwLCBNYXRoLm1heCgyMjAsIHVzYWJsZUggKiAwLjc4KSk7XG4gICAgICBjdXJ2ZVggPSB3aWR0aCAtIGN1cnZlVyAtIHBhZDtcbiAgICAgIGN1cnZlWSA9IHRvcFNhZmUgKyAodXNhYmxlSCAtIGN1cnZlSCkgKiAwLjU7XG4gICAgfVxuXG4gICAgdGhpcy5sYXlvdXQgPSB7XG4gICAgICB3aWR0aCxcbiAgICAgIGhlaWdodCxcbiAgICAgIGlzUG9ydHJhaXQsXG4gICAgICB0b3BTYWZlLFxuICAgICAgZ3JpZEN4LFxuICAgICAgZ3JpZEN5LFxuICAgICAgZ3JpZFNpemUsXG4gICAgICB0aWxlU2l6ZTogZ3JpZFNpemUgLyBHUklEX0RJTSxcbiAgICAgIGN1cnZlWCxcbiAgICAgIGN1cnZlWSxcbiAgICAgIGN1cnZlVyxcbiAgICAgIGN1cnZlSCxcbiAgICB9O1xuXG4gICAgLy8gU2NhbGUgY29zbWljIGJhY2tkcm9wIHRvIGNvdmVyIHZpZXdwb3J0IGNsZWFubHkgZnJvbSB2aWV3cG9ydCBjZW50ZXJcbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24od2lkdGggKiAwLjUsIGhlaWdodCAqIDAuNSk7XG4gICAgICBjb25zdCB0ZXhXID0gdGhpcy5iZ0ltYWdlLndpZHRoIHx8IDIwNDg7XG4gICAgICBjb25zdCB0ZXhIID0gdGhpcy5iZ0ltYWdlLmhlaWdodCB8fCAxMDI0O1xuICAgICAgY29uc3QgY292ZXJTY2FsZSA9IE1hdGgubWF4KHdpZHRoIC8gdGV4VywgaGVpZ2h0IC8gdGV4SCkgKiAxLjE4O1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFNjYWxlKGNvdmVyU2NhbGUpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIGdyaWQgY2FwdGlvblxuICAgIGNvbnN0IGNhcHRpb25ZID0gZ3JpZEN5ICsgZ3JpZFNpemUgKiAwLjUgKyAoaXNQb3J0cmFpdCA/IDIwIDogMjgpO1xuICAgIHRoaXMuZ3JpZENhcHRpb25UZXh0LnNldFBvc2l0aW9uKGdyaWRDeCwgTWF0aC5taW4oY2FwdGlvblksIGlzUG9ydHJhaXQgPyBjdXJ2ZVkgLSAxNCA6IGhlaWdodCAtIDE2KSk7XG4gICAgdGhpcy5ncmlkQ2FwdGlvblRleHQuc2V0Rm9udFNpemUoaXNQb3J0cmFpdCA/ICcxMXB4JyA6ICcxM3B4Jyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0VGlsZUNlbnRlcih0aWxlSWQ6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcih0aWxlSWQgLyBHUklEX0RJTSk7XG4gICAgY29uc3QgY29sID0gdGlsZUlkICUgR1JJRF9ESU07XG4gICAgY29uc3QgeyBncmlkQ3gsIGdyaWRDeSwgZ3JpZFNpemUsIHRpbGVTaXplIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBsZWZ0ID0gZ3JpZEN4IC0gZ3JpZFNpemUgLyAyO1xuICAgIGNvbnN0IHRvcCA9IGdyaWRDeSAtIGdyaWRTaXplIC8gMjtcbiAgICByZXR1cm4ge1xuICAgICAgeDogbGVmdCArIChjb2wgKyAwLjUpICogdGlsZVNpemUsXG4gICAgICB5OiB0b3AgKyAocm93ICsgMC41KSAqIHRpbGVTaXplLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNhbnZhc1RhcChweDogbnVtYmVyLCBweTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2ltLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgLy8gMS4gQ2hlY2sgSGF3a2luZyBwaG90b25zIGZpcnN0IChnZW5lcm91cyAzNnB4IHRvdWNoLWZyaWVuZGx5IGhpdCByYWRpdXMpXG4gICAgbGV0IGNsb3Nlc3RQaG90b25JZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGNsb3Nlc3REaXN0ID0gMzg7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuc2ltLnBob3RvbnMpIHtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KHB4IC0gcC5zY3JlZW5YLCBweSAtIHAuc2NyZWVuWSk7XG4gICAgICBpZiAoZCA8IGNsb3Nlc3REaXN0KSB7XG4gICAgICAgIGNsb3Nlc3REaXN0ID0gZDtcbiAgICAgICAgY2xvc2VzdFBob3RvbklkID0gcC5pZDtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGNsb3Nlc3RQaG90b25JZCAhPT0gbnVsbCkge1xuICAgICAgdGhpcy5zaW0uaGFuZGxlUGhvdG9uQ2xpY2soY2xvc2VzdFBob3RvbklkLCAodGlkKSA9PiB0aGlzLmdldFRpbGVDZW50ZXIodGlkKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgMkQgSG9sb2dyYXBoaWMgR3JpZCB0aWxlc1xuICAgIGNvbnN0IHsgZ3JpZEN4LCBncmlkQ3ksIGdyaWRTaXplLCB0aWxlU2l6ZSB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgbGVmdCA9IGdyaWRDeCAtIGdyaWRTaXplIC8gMjtcbiAgICBjb25zdCB0b3AgPSBncmlkQ3kgLSBncmlkU2l6ZSAvIDI7XG4gICAgaWYgKHB4ID49IGxlZnQgJiYgcHggPD0gbGVmdCArIGdyaWRTaXplICYmIHB5ID49IHRvcCAmJiBweSA8PSB0b3AgKyBncmlkU2l6ZSkge1xuICAgICAgY29uc3QgY29sID0gTWF0aC5mbG9vcigocHggLSBsZWZ0KSAvIHRpbGVTaXplKTtcbiAgICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoKHB5IC0gdG9wKSAvIHRpbGVTaXplKTtcbiAgICAgIGlmIChyb3cgPj0gMCAmJiByb3cgPCBHUklEX0RJTSAmJiBjb2wgPj0gMCAmJiBjb2wgPCBHUklEX0RJTSkge1xuICAgICAgICBjb25zdCB0aWxlSWQgPSByb3cgKiBHUklEX0RJTSArIGNvbDtcbiAgICAgICAgdGhpcy5zaW0uaGFuZGxlVGlsZUNsaWNrKHRpbGVJZCwgKHRpZCkgPT4gdGhpcy5nZXRUaWxlQ2VudGVyKHRpZCkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG5cbiAgICAvLyBTdWJ0bGUgY29zbWljIGJhY2tkcm9wIGJyZWF0aGluZ1xuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRSb3RhdGlvbihNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogMC4wOCkgKiAwLjA0KTtcbiAgICB9XG5cbiAgICAvLyBTdGVwIHNpbXVsYXRpb25cbiAgICB0aGlzLnNpbS5zdGVwKGR0KTtcblxuICAgIC8vIFJlbmRlciBhbGwgZHluYW1pYyB2aXN1YWwgbGF5ZXJzXG4gICAgdGhpcy5meEdmeC5jbGVhcigpO1xuICAgIHRoaXMucmVuZGVySG9yaXpvbkdyaWQoKTtcbiAgICB0aGlzLnJlbmRlckZhbGxpbmdCaXRzKCk7XG4gICAgdGhpcy5yZW5kZXJQaG90b25zKCk7XG4gICAgdGhpcy5yZW5kZXJFZmZlY3RzKCk7XG4gICAgdGhpcy5yZW5kZXJQYWdlQ3VydmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySG9yaXpvbkdyaWQoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ3JpZEdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCB7IGdyaWRDeCwgZ3JpZEN5LCBncmlkU2l6ZSwgdGlsZVNpemUgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGxlZnQgPSBncmlkQ3ggLSBncmlkU2l6ZSAvIDI7XG4gICAgY29uc3QgdG9wID0gZ3JpZEN5IC0gZ3JpZFNpemUgLyAyO1xuICAgIGNvbnN0IHJhZGl1c05vcm0gPSB0aGlzLnNpbS5nZXRIb3Jpem9uUmFkaXVzTm9ybSgpO1xuICAgIGNvbnN0IGhvcml6b25QeCA9IChncmlkU2l6ZSAqIDAuNTYpICogcmFkaXVzTm9ybTtcblxuICAgIC8vIFR1dG9yaWFsIHNwb3RsaWdodCBnbG93IG9uIGdyaWRcbiAgICBpZiAodGhpcy5zaW0udHV0b3JpYWxIaWdobGlnaHQgPT09ICdncmlkJykge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA1KTtcbiAgICAgIGcubGluZVN0eWxlKDMsIDB4MDBmMGZmLCBwdWxzZSk7XG4gICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGxlZnQgLSAxNCwgdG9wIC0gMTQsIGdyaWRTaXplICsgMjgsIGdyaWRTaXplICsgMjgsIDE0KTtcbiAgICB9XG5cbiAgICAvLyBEYXJrIHRyYW5zbHVjZW50IGV2ZW50IGhvcml6b24gY29yZSBkaXNjXG4gICAgZy5maWxsU3R5bGUoMHgwNDA3MTIsIDAuNzIpO1xuICAgIGcuZmlsbENpcmNsZShncmlkQ3gsIGdyaWRDeSwgaG9yaXpvblB4KTtcblxuICAgIC8vIFNocmlua2luZyBFdmVudCBIb3Jpem9uIGdsb3dpbmcgYm91bmRhcnkgcmluZ3NcbiAgICBjb25zdCByaW5nUHVsc2UgPSAwLjcyICsgMC4yNSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAzLjIpO1xuICAgIGNvbnN0IHJpbmdDb2xvciA9IHRoaXMuc2ltLnBoYXNlID09PSAnbGF0ZScgPyAweGZmNGQ5NCA6IHRoaXMuc2ltLnBoYXNlID09PSAncGFnZV90aW1lJyA/IDB4ZmZiNzAzIDogMHgwMGYwZmY7XG4gICAgZy5saW5lU3R5bGUoNiwgcmluZ0NvbG9yLCAwLjE0ICogcmluZ1B1bHNlKTtcbiAgICBnLnN0cm9rZUNpcmNsZShncmlkQ3gsIGdyaWRDeSwgaG9yaXpvblB4ICsgNSk7XG4gICAgZy5saW5lU3R5bGUoMi4yLCByaW5nQ29sb3IsIDAuODUgKiByaW5nUHVsc2UpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGdyaWRDeCwgZ3JpZEN5LCBob3Jpem9uUHgpO1xuXG4gICAgLy8gU3VidGxlIG9yYml0YWwgZ3VpZGUgcmluZyB3aGVyZSBIYXdraW5nIHBob3RvbnMgZW1lcmdlXG4gICAgZy5saW5lU3R5bGUoMSwgMHgwMGYwZmYsIDAuMTYpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGdyaWRDeCwgZ3JpZEN5LCBncmlkU2l6ZSAqIDAuNjYpO1xuXG4gICAgLy8gRHJhdyA2eDYgaG9sb2dyYXBoaWMgdGlsZXMgJiBzeW5jIHNwcml0ZXNcbiAgICBjb25zdCBhY3RpdmVUaWxlSWRzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gICAgY29uc3Qgc2VsZWN0ZWRQaG90b24gPSB0aGlzLnNpbS5waG90b25zLmZpbmQoKHApID0+IHAuaWQgPT09IHRoaXMuc2ltLnNlbGVjdGVkUGhvdG9uSWQpO1xuXG4gICAgZm9yIChjb25zdCB0aWxlIG9mIHRoaXMuc2ltLnRpbGVzKSB7XG4gICAgICBjb25zdCB0eCA9IGxlZnQgKyB0aWxlLmNvbCAqIHRpbGVTaXplO1xuICAgICAgY29uc3QgdHkgPSB0b3AgKyB0aWxlLnJvdyAqIHRpbGVTaXplO1xuICAgICAgY29uc3QgY3ggPSB0eCArIHRpbGVTaXplIC8gMjtcbiAgICAgIGNvbnN0IGN5ID0gdHkgKyB0aWxlU2l6ZSAvIDI7XG4gICAgICBjb25zdCBpbnNldCA9IDIuNTtcbiAgICAgIGNvbnN0IHcgPSB0aWxlU2l6ZSAtIGluc2V0ICogMjtcblxuICAgICAgaWYgKCF0aWxlLmFjdGl2ZSAmJiAhdGlsZS5iaXRLaW5kKSB7XG4gICAgICAgIC8vIEV2YXBvcmF0ZWQgb3V0ZXIgdGlsZTogdmVyeSBmYWludCBnaG9zdCBvdXRsaW5lXG4gICAgICAgIGcubGluZVN0eWxlKDEsIDB4MWEzMDUyLCAwLjE4KTtcbiAgICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0eCArIGluc2V0LCB0eSArIGluc2V0LCB3LCB3LCA1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEFjdGl2ZSBob2xvZ3JhcGhpYyBzdXJmYWNlIHRpbGVcbiAgICAgICAgbGV0IGZpbGxBbHBoYSA9IDAuMzY7XG4gICAgICAgIGxldCBmaWxsQ29sb3IgPSAweDA4MTYyYztcbiAgICAgICAgbGV0IGJvcmRlckNvbG9yID0gMHgwMGYwZmY7XG4gICAgICAgIGxldCBib3JkZXJBbHBoYSA9IHRpbGUuYWN0aXZlID8gMC4zNCA6IDAuMTU7XG5cbiAgICAgICAgaWYgKHRpbGUucmVjb3ZlcmVkKSB7XG4gICAgICAgICAgZmlsbENvbG9yID0gMHgwYjJkMzY7XG4gICAgICAgICAgZmlsbEFscGhhID0gMC41O1xuICAgICAgICAgIGJvcmRlckNvbG9yID0gMHgzNGQzOTk7XG4gICAgICAgICAgYm9yZGVyQWxwaGEgPSAwLjU1O1xuICAgICAgICB9IGVsc2UgaWYgKHRpbGUuYml0S2luZCkge1xuICAgICAgICAgIGNvbnN0IG1ldGEgPSBCSVRfTUVUQURBVEFbdGlsZS5iaXRLaW5kXTtcbiAgICAgICAgICBmaWxsQ29sb3IgPSBtZXRhLmNvbG9yTnVtO1xuICAgICAgICAgIGZpbGxBbHBoYSA9IDAuMTQgKyB0aWxlLnB1bHNlRW5lcmd5ICogMC4yODtcbiAgICAgICAgICBib3JkZXJDb2xvciA9IG1ldGEuY29sb3JOdW07XG4gICAgICAgICAgYm9yZGVyQWxwaGEgPSAwLjcyO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gSGlnaGxpZ2h0IG1hdGNoaW5nIHRpbGVzIHdoZW4gYSBjb3JyZWxhdGVkIHBob3RvbiBpcyBzZWxlY3RlZCFcbiAgICAgICAgY29uc3QgaXNNYXRjaEhpbnQgPVxuICAgICAgICAgIHNlbGVjdGVkUGhvdG9uPy5jb3JyZWxhdGVkICYmXG4gICAgICAgICAgc2VsZWN0ZWRQaG90b24uYml0S2luZCA9PT0gdGlsZS5iaXRLaW5kICYmXG4gICAgICAgICAgIXRpbGUucmVjb3ZlcmVkO1xuXG4gICAgICAgIGlmICh0aWxlLmlkID09PSB0aGlzLnNpbS5zZWxlY3RlZFRpbGVJZCB8fCBpc01hdGNoSGludCkge1xuICAgICAgICAgIGNvbnN0IGdsb3cgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA4KTtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgyLjgsIDB4ZmZmZmZmLCBnbG93KTtcbiAgICAgICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHR4ICsgaW5zZXQgLSAxLCB0eSArIGluc2V0IC0gMSwgdyArIDIsIHcgKyAyLCA2KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0aWxlLndhcm5pbmdQdWxzZSA+IDApIHtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgyLjUsIDB4ZmY0ZDZkLCB0aWxlLndhcm5pbmdQdWxzZSAqIDAuODUpO1xuICAgICAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodHggKyBpbnNldCAtIDIsIHR5ICsgaW5zZXQgLSAyLCB3ICsgNCwgdyArIDQsIDYpO1xuICAgICAgICB9XG5cbiAgICAgICAgZy5maWxsU3R5bGUoZmlsbENvbG9yLCBmaWxsQWxwaGEpO1xuICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdCh0eCArIGluc2V0LCB0eSArIGluc2V0LCB3LCB3LCA1KTtcbiAgICAgICAgZy5saW5lU3R5bGUoMS4zLCBib3JkZXJDb2xvciwgYm9yZGVyQWxwaGEgKyB0aWxlLnB1bHNlRW5lcmd5ICogMC4zKTtcbiAgICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0eCArIGluc2V0LCB0eSArIGluc2V0LCB3LCB3LCA1KTtcbiAgICAgIH1cblxuICAgICAgLy8gU3luYyBpbXByaW50ZWQgcXVhbnR1bSBiaXQgc3ByaXRlIG9uIHRpbGVcbiAgICAgIGlmICh0aWxlLmJpdEtpbmQpIHtcbiAgICAgICAgYWN0aXZlVGlsZUlkcy5hZGQodGlsZS5pZCk7XG4gICAgICAgIGNvbnN0IG1ldGEgPSBCSVRfTUVUQURBVEFbdGlsZS5iaXRLaW5kXTtcbiAgICAgICAgbGV0IHNwcml0ZSA9IHRoaXMudGlsZVNwcml0ZXMuZ2V0KHRpbGUuaWQpO1xuICAgICAgICBpZiAoIXNwcml0ZSkge1xuICAgICAgICAgIHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKGN4LCBjeSwgbWV0YS50ZXh0dXJlS2V5KS5zZXREZXB0aCg1KTtcbiAgICAgICAgICB0aGlzLnRpbGVTcHJpdGVzLnNldCh0aWxlLmlkLCBzcHJpdGUpO1xuICAgICAgICB9IGVsc2UgaWYgKHNwcml0ZS50ZXh0dXJlLmtleSAhPT0gbWV0YS50ZXh0dXJlS2V5KSB7XG4gICAgICAgICAgc3ByaXRlLnNldFRleHR1cmUobWV0YS50ZXh0dXJlS2V5KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IGJvYiA9IE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAyLjggKyB0aWxlLmlkICogMC43KSAqIDEuNDtcbiAgICAgICAgY29uc3QgdGFyZ2V0RGlzcGxheSA9IHRpbGVTaXplICogKHRpbGUucmVjb3ZlcmVkID8gMC40MiA6IDAuNjgpO1xuICAgICAgICBjb25zdCBzY2FsZSA9IHRhcmdldERpc3BsYXkgLyAyNTY7XG4gICAgICAgIHNwcml0ZS5zZXRQb3NpdGlvbihjeCwgY3kgKyBib2IpO1xuICAgICAgICBzcHJpdGUuc2V0U2NhbGUoc2NhbGUgKiAoMSArIHRpbGUucHVsc2VFbmVyZ3kgKiAwLjE2KSk7XG4gICAgICAgIHNwcml0ZS5zZXRBbHBoYSh0aWxlLnJlY292ZXJlZCA/IDAuMzggOiAwLjk2KTtcblxuICAgICAgICAvLyBDcmlzcCBzeW1ib2wgYmFkZ2UgZm9yIGhpZ2ggcmVhZGFiaWxpdHkgJiBjb2xvcmJsaW5kIGFjY2Vzc2liaWxpdHlcbiAgICAgICAgbGV0IGJhZGdlID0gdGhpcy50aWxlQmFkZ2VzLmdldCh0aWxlLmlkKTtcbiAgICAgICAgaWYgKCFiYWRnZSkge1xuICAgICAgICAgIGJhZGdlID0gdGhpcy5hZGRcbiAgICAgICAgICAgIC50ZXh0KGN4LCBjeSwgbWV0YS5zeW1ib2wsIHtcbiAgICAgICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICAgICAgICBzdHJva2U6ICcjMDQwODE0JyxcbiAgICAgICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgICAgICAuc2V0RGVwdGgoNik7XG4gICAgICAgICAgdGhpcy50aWxlQmFkZ2VzLnNldCh0aWxlLmlkLCBiYWRnZSk7XG4gICAgICAgIH1cbiAgICAgICAgYmFkZ2Uuc2V0VGV4dCh0aWxlLnJlY292ZXJlZCA/ICdcdTI3MTMnIDogbWV0YS5zeW1ib2wpO1xuICAgICAgICBiYWRnZS5zZXRDb2xvcih0aWxlLnJlY292ZXJlZCA/ICcjMzRkMzk5JyA6ICcjZmZmZmZmJyk7XG4gICAgICAgIGJhZGdlLnNldFBvc2l0aW9uKGN4ICsgdGlsZVNpemUgKiAwLjI1LCBjeSAtIHRpbGVTaXplICogMC4yNSk7XG4gICAgICAgIGJhZGdlLnNldEFscGhhKHRpbGUucmVjb3ZlcmVkID8gMC45IDogMC45NSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2xlYW51cCBzcHJpdGVzIGZvciB0aWxlcyBubyBsb25nZXIgaG9sZGluZyBhIGJpdFxuICAgIGZvciAoY29uc3QgW3RpZCwgc3BdIG9mIHRoaXMudGlsZVNwcml0ZXMuZW50cmllcygpKSB7XG4gICAgICBpZiAoIWFjdGl2ZVRpbGVJZHMuaGFzKHRpZCkpIHtcbiAgICAgICAgc3AuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnRpbGVTcHJpdGVzLmRlbGV0ZSh0aWQpO1xuICAgICAgICB0aGlzLnRpbGVCYWRnZXMuZ2V0KHRpZCk/LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy50aWxlQmFkZ2VzLmRlbGV0ZSh0aWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRmFsbGluZ0JpdHMoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlSWRzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gICAgY29uc3QgeyBncmlkQ3gsIGdyaWRDeSwgZ3JpZFNpemUsIHRpbGVTaXplIH0gPSB0aGlzLmxheW91dDtcblxuICAgIGZvciAoY29uc3QgZmIgb2YgdGhpcy5zaW0uZmFsbGluZ0JpdHMpIHtcbiAgICAgIGFjdGl2ZUlkcy5hZGQoZmIuaWQpO1xuICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5nZXRUaWxlQ2VudGVyKGZiLnRhcmdldFRpbGVJZCk7XG4gICAgICBjb25zdCBzeCA9IGdyaWRDeCArIGZiLnN0YXJ0WCAqIChncmlkU2l6ZSAqIDAuNTUpO1xuICAgICAgY29uc3Qgc3kgPSBncmlkQ3kgKyBmYi5zdGFydFkgKiAoZ3JpZFNpemUgKiAwLjU1KTtcbiAgICAgIGNvbnN0IHQgPSBQaGFzZXIuTWF0aC5FYXNpbmcuQ3ViaWMuSW5PdXQoTWF0aC5taW4oMSwgZmIucHJvZ3Jlc3MpKTtcbiAgICAgIGNvbnN0IHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc3gsIHRhcmdldC54LCB0KTtcbiAgICAgIGNvbnN0IHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoc3ksIHRhcmdldC55LCB0KTtcblxuICAgICAgY29uc3QgbWV0YSA9IEJJVF9NRVRBREFUQVtmYi5raW5kXTtcbiAgICAgIC8vIFN1YnRsZSBpbmZhbGwgdHJhaWxcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIsIG1ldGEuY29sb3JOdW0sIDAuNDUgKiAoMSAtIHQgKiAwLjUpKTtcbiAgICAgIHRoaXMuZnhHZngubGluZUJldHdlZW4oeCwgeSwgUGhhc2VyLk1hdGguTGluZWFyKHN4LCB0YXJnZXQueCwgTWF0aC5tYXgoMCwgdCAtIDAuMTgpKSwgUGhhc2VyLk1hdGguTGluZWFyKHN5LCB0YXJnZXQueSwgTWF0aC5tYXgoMCwgdCAtIDAuMTgpKSk7XG5cbiAgICAgIGxldCBzcHJpdGUgPSB0aGlzLmZhbGxpbmdTcHJpdGVzLmdldChmYi5pZCk7XG4gICAgICBpZiAoIXNwcml0ZSkge1xuICAgICAgICBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh4LCB5LCBtZXRhLnRleHR1cmVLZXkpLnNldERlcHRoKDcpO1xuICAgICAgICB0aGlzLmZhbGxpbmdTcHJpdGVzLnNldChmYi5pZCwgc3ByaXRlKTtcbiAgICAgIH1cbiAgICAgIHNwcml0ZS5zZXRQb3NpdGlvbih4LCB5KTtcbiAgICAgIGNvbnN0IHNjID0gKHRpbGVTaXplICogKDAuOTUgLSB0ICogMC4yOCkpIC8gMjU2O1xuICAgICAgc3ByaXRlLnNldFNjYWxlKHNjKTtcbiAgICAgIHNwcml0ZS5zZXRSb3RhdGlvbih0ICogTWF0aC5QSSAqIDAuNSk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBbaWQsIHNwXSBvZiB0aGlzLmZhbGxpbmdTcHJpdGVzLmVudHJpZXMoKSkge1xuICAgICAgaWYgKCFhY3RpdmVJZHMuaGFzKGlkKSkge1xuICAgICAgICBzcC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZmFsbGluZ1Nwcml0ZXMuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBob3RvbnMoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlSWRzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gICAgY29uc3QgeyBncmlkQ3gsIGdyaWRDeSwgZ3JpZFNpemUsIGlzUG9ydHJhaXQgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGJhc2VSYWRpdXMgPSBncmlkU2l6ZSAqIDAuNTI7XG4gICAgY29uc3QgcGhvdG9uRGlzcGxheSA9IGlzUG9ydHJhaXQgPyAzOCA6IDQ0O1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuc2ltLnBob3RvbnMpIHtcbiAgICAgIGFjdGl2ZUlkcy5hZGQocC5pZCk7XG4gICAgICBjb25zdCByID0gYmFzZVJhZGl1cyAqIHAub3JiaXROb3JtO1xuICAgICAgcC5zY3JlZW5YID0gZ3JpZEN4ICsgTWF0aC5jb3MocC5hbmdsZSkgKiByO1xuICAgICAgcC5zY3JlZW5ZID0gZ3JpZEN5ICsgTWF0aC5zaW4ocC5hbmdsZSkgKiByO1xuXG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gdGhpcy5zaW0uc2VsZWN0ZWRQaG90b25JZCA9PT0gcC5pZDtcbiAgICAgIGNvbnN0IHJpbmdDb2xvciA9XG4gICAgICAgIHAuY29ycmVsYXRlZCAmJiBwLmJpdEtpbmQgPyBCSVRfTUVUQURBVEFbcC5iaXRLaW5kXS5jb2xvck51bSA6IDB4MDBmMGZmO1xuXG4gICAgICAvLyBUdXRvcmlhbCBoaWdobGlnaHQgcmluZyBvbiBwaG90b25zXG4gICAgICBpZiAodGhpcy5zaW0udHV0b3JpYWxIaWdobGlnaHQgPT09ICdwaG90b25zJykge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA2KTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMi41LCAweGZmYjcwMywgcHVsc2UpO1xuICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShwLnNjcmVlblgsIHAuc2NyZWVuWSwgcGhvdG9uRGlzcGxheSAqIDAuNzIpO1xuICAgICAgfVxuXG4gICAgICAvLyBMdW1pbm91cyBjb3JyZWxhdGlvbiBoYWxvIGFyb3VuZCBIYXdraW5nIHBob3RvblxuICAgICAgY29uc3QgaGFsb1B1bHNlID0gMSArIDAuMTIgKiBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNSArIHAuaWQpO1xuICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUocmluZ0NvbG9yLCBpc1NlbGVjdGVkID8gMC4zNCA6IDAuMTYpO1xuICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHAuc2NyZWVuWCwgcC5zY3JlZW5ZLCBwaG90b25EaXNwbGF5ICogMC41NiAqIGhhbG9QdWxzZSk7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZShpc1NlbGVjdGVkID8gMyA6IDEuOCwgaXNTZWxlY3RlZCA/IDB4ZmZmZmZmIDogcmluZ0NvbG9yLCAwLjkyKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHAuc2NyZWVuWCwgcC5zY3JlZW5ZLCBwaG90b25EaXNwbGF5ICogMC41ICogaGFsb1B1bHNlKTtcblxuICAgICAgLy8gU2VsZWN0ZWQgdGV0aGVyIGxpbmUgdG93YXJkIHBvaW50ZXJcbiAgICAgIGlmIChpc1NlbGVjdGVkKSB7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIsIHJpbmdDb2xvciwgMC42NSk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZUJldHdlZW4ocC5zY3JlZW5YLCBwLnNjcmVlblksIHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclkpO1xuICAgICAgfVxuXG4gICAgICBsZXQgc3ByaXRlID0gdGhpcy5waG90b25TcHJpdGVzLmdldChwLmlkKTtcbiAgICAgIGlmICghc3ByaXRlKSB7XG4gICAgICAgIHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHAuc2NyZWVuWCwgcC5zY3JlZW5ZLCAncGhvdG9uX2hhd2tpbmcnKS5zZXREZXB0aCg3KTtcbiAgICAgICAgdGhpcy5waG90b25TcHJpdGVzLnNldChwLmlkLCBzcHJpdGUpO1xuICAgICAgfVxuICAgICAgc3ByaXRlLnNldFBvc2l0aW9uKHAuc2NyZWVuWCwgcC5zY3JlZW5ZKTtcbiAgICAgIHNwcml0ZS5zZXRTY2FsZSgocGhvdG9uRGlzcGxheSAvIDI1NikgKiAoaXNTZWxlY3RlZCA/IDEuMTUgOiAxLjApKTtcbiAgICAgIHNwcml0ZS5zZXRSb3RhdGlvbih0aGlzLmFuaW1UaW1lICogMS40ICsgcC5pZCk7XG4gICAgICBpZiAocC5jb3JyZWxhdGVkICYmIHAuYml0S2luZCkge1xuICAgICAgICBzcHJpdGUuc2V0VGludChCSVRfTUVUQURBVEFbcC5iaXRLaW5kXS5jb2xvck51bSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzcHJpdGUuY2xlYXJUaW50KCk7XG4gICAgICB9XG5cbiAgICAgIC8vIENyaXNwIHN5bWJvbCBiYWRnZSAoPywgXHUyMTkxLCBcdTIxOTMsICssIFx1MjIxMilcbiAgICAgIGNvbnN0IGxhYmVsID0gcC5jb3JyZWxhdGVkICYmIHAuYml0S2luZCA/IEJJVF9NRVRBREFUQVtwLmJpdEtpbmRdLnN5bWJvbCA6ICc/JztcbiAgICAgIGxldCBiYWRnZSA9IHRoaXMucGhvdG9uQmFkZ2VzLmdldChwLmlkKTtcbiAgICAgIGlmICghYmFkZ2UpIHtcbiAgICAgICAgYmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgICAgIC50ZXh0KHAuc2NyZWVuWCwgcC5zY3JlZW5ZLCBsYWJlbCwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICAgICAgc3Ryb2tlOiAnIzA0MDgxNCcsXG4gICAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAgIC5zZXREZXB0aCg5KTtcbiAgICAgICAgdGhpcy5waG90b25CYWRnZXMuc2V0KHAuaWQsIGJhZGdlKTtcbiAgICAgIH1cbiAgICAgIGJhZGdlLnNldFRleHQobGFiZWwpO1xuICAgICAgYmFkZ2Uuc2V0UG9zaXRpb24ocC5zY3JlZW5YLCBwLnNjcmVlblkpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgW2lkLCBzcF0gb2YgdGhpcy5waG90b25TcHJpdGVzLmVudHJpZXMoKSkge1xuICAgICAgaWYgKCFhY3RpdmVJZHMuaGFzKGlkKSkge1xuICAgICAgICBzcC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucGhvdG9uU3ByaXRlcy5kZWxldGUoaWQpO1xuICAgICAgICB0aGlzLnBob3RvbkJhZGdlcy5nZXQoaWQpPy5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucGhvdG9uQmFkZ2VzLmRlbGV0ZShpZCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJFZmZlY3RzKCk6IHZvaWQge1xuICAgIGNvbnN0IGZ4ID0gdGhpcy5meEdmeDtcbiAgICAvLyBOb3RlOiBmeC5jbGVhcigpIGlzIGNhbGxlZCBhdCBzdGFydCBvZiBmcmFtZT8gV2FpdFx1MjAxNHJlbmRlckZhbGxpbmdCaXRzICYgcmVuZGVyUGhvdG9ucyBhbHJlYWR5IGRyZXcgb250byBmeCFcbiAgICAvLyBMZXQncyBjbGVhciBmeEdmeCBhdCB0aGUgdmVyeSBiZWdpbm5pbmcgb2YgdXBkYXRlPyBCZXR0ZXI6IGNsZWFyIGZ4R2Z4IGluIHJlbmRlckhvcml6b25HcmlkIG9yIHJpZ2h0IGJlZm9yZSByZW5kZXJGYWxsaW5nQml0cyFcbiAgICAvLyBXYWl0OiBsZXQncyBmaXggdGhhdCBjbGVhbmx5XHUyMDE0d2UnbGwgY2xlYXIgZnhHZnggYXQgdGhlIHN0YXJ0IG9mIHJlbmRlckZhbGxpbmdCaXRzIVxuICAgIC8vIERyYXcgcmlwcGxlc1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnNpbS5yaXBwbGVzKSB7XG4gICAgICBmeC5saW5lU3R5bGUoMyAqIHIuYWxwaGEgKyAwLjYsIHIuY29sb3JOdW0sIHIuYWxwaGEgKiAwLjg4KTtcbiAgICAgIGZ4LnN0cm9rZUNpcmNsZShyLngsIHIueSwgci5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIERyYXcgZW5lcmd5IGxpbmsgYmVhbXNcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5zaW0uYmVhbXMpIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLm1heCgwLCBiLmxpZmUgLyBiLm1heExpZmUpO1xuICAgICAgZngubGluZVN0eWxlKDcgKiBhLCBiLmNvbG9yTnVtLCBhICogMC4zNSk7XG4gICAgICBmeC5saW5lQmV0d2VlbihiLngxLCBiLnkxLCBiLngyLCBiLnkyKTtcbiAgICAgIGZ4LmxpbmVTdHlsZSgyLjQsIDB4ZmZmZmZmLCBhICogMC45NSk7XG4gICAgICBmeC5saW5lQmV0d2VlbihiLngxLCBiLnkxLCBiLngyLCBiLnkyKTtcbiAgICB9XG5cbiAgICAvLyBSZW5kZXIgZmxvYXRpbmcgY2FsbG91dCB0ZXh0c1xuICAgIHdoaWxlICh0aGlzLmNhbGxvdXRUZXh0cy5sZW5ndGggPCB0aGlzLnNpbS5jYWxsb3V0cy5sZW5ndGgpIHtcbiAgICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICAgIHN0cm9rZTogJyMwNDA4MTQnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDEyKTtcbiAgICAgIHRoaXMuY2FsbG91dFRleHRzLnB1c2godHh0KTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuY2FsbG91dFRleHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCB0eHQgPSB0aGlzLmNhbGxvdXRUZXh0c1tpXTtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLnNpbS5jYWxsb3V0c1tpXTtcbiAgICAgIGlmIChjKSB7XG4gICAgICAgIHR4dC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICB0eHQuc2V0UG9zaXRpb24oYy54LCBjLnkpO1xuICAgICAgICB0eHQuc2V0VGV4dChjLnRleHQpO1xuICAgICAgICB0eHQuc2V0Q29sb3IoYy5jb2xvckhleCk7XG4gICAgICAgIHR4dC5zZXRBbHBoYShNYXRoLm1pbigxLCAoYy5saWZlIC8gYy5tYXhMaWZlKSAqIDEuNCkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdHh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUGFnZUN1cnZlKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmN1cnZlR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICAvLyBBbHNvIGNsZWFyIGZ4R2Z4IGF0IHRoZSBlbmQ/IE5vLCBjbGVhciBmeEdmeCBCRUZPUkUgcmVuZGVyRmFsbGluZ0JpdHMhIExldCdzIGVuc3VyZSB1cGRhdGUoKSBjbGVhcnMgZnhHZnggZmlyc3QuXG5cbiAgICBjb25zdCB7IGN1cnZlWCwgY3VydmVZLCBjdXJ2ZVcsIGN1cnZlSCwgaXNQb3J0cmFpdCB9ID0gdGhpcy5sYXlvdXQ7XG5cbiAgICAvLyBQYW5lbCBiYWNrZHJvcFxuICAgIGcuZmlsbFN0eWxlKDB4MDcwZDFlLCAwLjg2KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjdXJ2ZVgsIGN1cnZlWSwgY3VydmVXLCBjdXJ2ZUgsIDE0KTtcblxuICAgIC8vIFR1dG9yaWFsIHNwb3RsaWdodCBoaWdobGlnaHQgb24gUGFnZSBDdXJ2ZVxuICAgIGlmICh0aGlzLnNpbS50dXRvcmlhbEhpZ2hsaWdodCA9PT0gJ2N1cnZlJykge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40ICogTWF0aC5zaW4odGhpcy5hbmltVGltZSAqIDUpO1xuICAgICAgZy5saW5lU3R5bGUoMywgMHgwMGYwZmYsIHB1bHNlKTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoY3VydmVYIC0gNCwgY3VydmVZIC0gNCwgY3VydmVXICsgOCwgY3VydmVIICsgOCwgMTYpO1xuICAgIH0gZWxzZSB7XG4gICAgICBnLmxpbmVTdHlsZSgxLjQsIDB4MDBmMGZmLCAwLjM2KTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoY3VydmVYLCBjdXJ2ZVksIGN1cnZlVywgY3VydmVILCAxNCk7XG4gICAgfVxuXG4gICAgY29uc3QgcGFkTCA9IGlzUG9ydHJhaXQgPyAzOCA6IDQ0O1xuICAgIGNvbnN0IHBhZFIgPSAxODtcbiAgICBjb25zdCBwYWRUID0gaXNQb3J0cmFpdCA/IDMyIDogNDQ7XG4gICAgY29uc3QgcGFkQiA9IGlzUG9ydHJhaXQgPyA0NiA6IDY0O1xuXG4gICAgY29uc3QgcGxvdFggPSBjdXJ2ZVggKyBwYWRMO1xuICAgIGNvbnN0IHBsb3RZID0gY3VydmVZICsgcGFkVDtcbiAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDgwLCBjdXJ2ZVcgLSBwYWRMIC0gcGFkUik7XG4gICAgY29uc3QgcGxvdEggPSBNYXRoLm1heCg2MCwgY3VydmVIIC0gcGFkVCAtIHBhZEIpO1xuXG4gICAgLy8gUG9zaXRpb24gcGFuZWwgdHlwb2dyYXBoeVxuICAgIHRoaXMuY3VydmVUaXRsZVRleHRcbiAgICAgIC5zZXRUZXh0KGN1cnZlVyA8IDM2MCA/ICdQQUdFIENVUlZFIFx1MjAyMiBFTlRST1BZIChTKScgOiAnTElWRSBQQUdFIENVUlZFICBcdTIwMjIgIEVOVEFOR0xFTUVOVCBFTlRST1BZJylcbiAgICAgIC5zZXRQb3NpdGlvbihjdXJ2ZVggKyAxNCwgY3VydmVZICsgKGlzUG9ydHJhaXQgPyA4IDogMTIpKVxuICAgICAgLnNldEZvbnRTaXplKGlzUG9ydHJhaXQgfHwgY3VydmVXIDwgMzYwID8gJzEycHgnIDogJzE0cHgnKTtcblxuICAgIHRoaXMuY3VydmVZQXhpc1RleHQuc2V0UG9zaXRpb24oY3VydmVYICsgMTQsIHBsb3RZICsgcGxvdEggKiAwLjUpO1xuICAgIHRoaXMuY3VydmVYQXhpc1RleHQuc2V0UG9zaXRpb24ocGxvdFggKyBwbG90VyAqIDAuNSwgcGxvdFkgKyBwbG90SCArIDYpO1xuXG4gICAgLy8gU3VidGxlIGhvcml6b250YWwgJiB2ZXJ0aWNhbCBncmFwaCBncmlkbGluZXNcbiAgICBnLmxpbmVTdHlsZSgxLCAweDFhMzM1NywgMC40NSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gNDsgaSsrKSB7XG4gICAgICBjb25zdCBneSA9IHBsb3RZICsgKHBsb3RIICogaSkgLyA0O1xuICAgICAgZy5saW5lQmV0d2VlbihwbG90WCwgZ3ksIHBsb3RYICsgcGxvdFcsIGd5KTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gNDsgaSsrKSB7XG4gICAgICBjb25zdCBneCA9IHBsb3RYICsgKHBsb3RXICogaSkgLyA0O1xuICAgICAgZy5saW5lQmV0d2VlbihneCwgcGxvdFksIGd4LCBwbG90WSArIHBsb3RIKTtcbiAgICB9XG5cbiAgICAvLyBBeGVzXG4gICAgZy5saW5lU3R5bGUoMS42LCAweDdhYTRjYywgMC43KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHBsb3RYLCBwbG90WSwgcGxvdFgsIHBsb3RZICsgcGxvdEgpO1xuICAgIGcubGluZUJldHdlZW4ocGxvdFgsIHBsb3RZICsgcGxvdEgsIHBsb3RYICsgcGxvdFcsIHBsb3RZICsgcGxvdEgpO1xuXG4gICAgLy8gVmVydGljYWwgUGFnZSBUaW1lIG1hcmtlciBsaW5lIChkYXNoZWQgYW1iZXIpXG4gICAgY29uc3QgcHRYID0gcGxvdFggKyBQQUdFX1RJTUVfVCAqIHBsb3RXO1xuICAgIGcubGluZVN0eWxlKDEuNCwgMHhmZmI3MDMsIDAuNik7XG4gICAgZm9yIChsZXQgeSA9IHBsb3RZOyB5IDwgcGxvdFkgKyBwbG90SDsgeSArPSA5KSB7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHB0WCwgeSwgcHRYLCBNYXRoLm1pbihwbG90WSArIHBsb3RILCB5ICsgNSkpO1xuICAgIH1cbiAgICB0aGlzLmN1cnZlUGFnZVRpbWVUZXh0LnNldFBvc2l0aW9uKHB0WCwgcGxvdFkgKyAyKTtcblxuICAgIC8vIFJlZmVyZW5jZSBmYWludCBkYXNoZWQgQ2xhc3NpY2FsIEhhd2tpbmcgQ3VydmUgYWNyb3NzIGVudGlyZSBkb21haW4gKHByZWRpY3RzIHBhcmFkb3gpXG4gICAgZy5saW5lU3R5bGUoMS42LCAweGZmMDA2ZSwgMC40NSk7XG4gICAgY29uc3Qgc3RlcHMgPSAzNjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpICs9IDIpIHtcbiAgICAgIGNvbnN0IHQwID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3QgdDEgPSAoaSArIDEpIC8gc3RlcHM7XG4gICAgICBjb25zdCB4MCA9IHBsb3RYICsgdDAgKiBwbG90VztcbiAgICAgIGNvbnN0IHkwID0gcGxvdFkgKyAoMSAtIHRoaXMuc2ltLmNvbXB1dGVDbGFzc2ljYWxFbnRyb3B5KHQwKSkgKiBwbG90SDtcbiAgICAgIGNvbnN0IHgxID0gcGxvdFggKyB0MSAqIHBsb3RXO1xuICAgICAgY29uc3QgeTEgPSBwbG90WSArICgxIC0gdGhpcy5zaW0uY29tcHV0ZUNsYXNzaWNhbEVudHJvcHkodDEpKSAqIHBsb3RIO1xuICAgICAgZy5saW5lQmV0d2Vlbih4MCwgeTAsIHgxLCB5MSk7XG4gICAgfVxuXG4gICAgLy8gUmVmZXJlbmNlIGZhaW50IGlkZWFsIFF1YW50dW0gUGFnZSBDdXJ2ZSBndWlkZVxuICAgIGcubGluZVN0eWxlKDEuMiwgMHgwMGYwZmYsIDAuMik7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3QgeCA9IHBsb3RYICsgdCAqIHBsb3RXO1xuICAgICAgY29uc3QgeSA9IHBsb3RZICsgKDEgLSB0aGlzLnNpbS5jb21wdXRlSWRlYWxQYWdlRW50cm9weSh0KSkgKiBwbG90SDtcbiAgICAgIGlmIChpID09PSAwKSBnLm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgZy5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gTGl2ZSBnbG93aW5nIFBsYXllciBRdWFudHVtIFBhZ2UgQ3VydmVcbiAgICBjb25zdCBzYW1wbGVzID0gdGhpcy5zaW0uY3VydmVTYW1wbGVzO1xuICAgIGlmIChzYW1wbGVzLmxlbmd0aCA+PSAyKSB7XG4gICAgICAvLyBUcmFuc2x1Y2VudCBjeWFuIGZpbGwgdW5kZXIgbGl2ZSBjdXJ2ZVxuICAgICAgZy5maWxsU3R5bGUoMHgwMGYwZmYsIDAuMTQpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHBsb3RYICsgc2FtcGxlc1swXS50ICogcGxvdFcsIHBsb3RZICsgcGxvdEgpO1xuICAgICAgZm9yIChjb25zdCBzIG9mIHNhbXBsZXMpIHtcbiAgICAgICAgZy5saW5lVG8ocGxvdFggKyBzLnQgKiBwbG90VywgcGxvdFkgKyAoMSAtIHMucGxheWVyUykgKiBwbG90SCk7XG4gICAgICB9XG4gICAgICBjb25zdCBsYXN0ID0gc2FtcGxlc1tzYW1wbGVzLmxlbmd0aCAtIDFdO1xuICAgICAgZy5saW5lVG8ocGxvdFggKyBsYXN0LnQgKiBwbG90VywgcGxvdFkgKyBwbG90SCk7XG4gICAgICBnLmNsb3NlUGF0aCgpO1xuICAgICAgZy5maWxsUGF0aCgpO1xuXG4gICAgICAvLyBPdXRlciBnbG93IHN0cm9rZVxuICAgICAgZy5saW5lU3R5bGUoNSwgMHgwMGYwZmYsIDAuMjUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIHNhbXBsZXMuZm9yRWFjaCgocywgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IHN4ID0gcGxvdFggKyBzLnQgKiBwbG90VztcbiAgICAgICAgY29uc3Qgc3kgPSBwbG90WSArICgxIC0gcy5wbGF5ZXJTKSAqIHBsb3RIO1xuICAgICAgICBpZiAoaWR4ID09PSAwKSBnLm1vdmVUbyhzeCwgc3kpO1xuICAgICAgICBlbHNlIGcubGluZVRvKHN4LCBzeSk7XG4gICAgICB9KTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAvLyBDcmlzcCBjb3JlIHN0cm9rZVxuICAgICAgZy5saW5lU3R5bGUoMi40LCAweDdlZjlmZiwgMC45OCk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgc2FtcGxlcy5mb3JFYWNoKChzLCBpZHgpID0+IHtcbiAgICAgICAgY29uc3Qgc3ggPSBwbG90WCArIHMudCAqIHBsb3RXO1xuICAgICAgICBjb25zdCBzeSA9IHBsb3RZICsgKDEgLSBzLnBsYXllclMpICogcGxvdEg7XG4gICAgICAgIGlmIChpZHggPT09IDApIGcubW92ZVRvKHN4LCBzeSk7XG4gICAgICAgIGVsc2UgZy5saW5lVG8oc3gsIHN5KTtcbiAgICAgIH0pO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIFB1bHNpbmcgbGl2ZSBkb3QgYXQgY3VycmVudCAodCwgUylcbiAgICAgIGNvbnN0IGx4ID0gcGxvdFggKyBsYXN0LnQgKiBwbG90VztcbiAgICAgIGNvbnN0IGx5ID0gcGxvdFkgKyAoMSAtIGxhc3QucGxheWVyUykgKiBwbG90SDtcbiAgICAgIGNvbnN0IGRvdFIgPSA0LjUgKyBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNikgKiAxLjQ7XG4gICAgICBnLmZpbGxTdHlsZSgweDAwZjBmZiwgMC4zNSk7XG4gICAgICBnLmZpbGxDaXJjbGUobHgsIGx5LCBkb3RSICsgNCk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUobHgsIGx5LCBkb3RSKTtcbiAgICB9XG5cbiAgICAvLyBMZWdlbmQgJiBsaXZlIHRlbGVtZXRyeVxuICAgIGNvbnN0IGxlZ2VuZFkgPSBpc1BvcnRyYWl0ID8gY3VydmVZICsgY3VydmVIIC0gMTggOiBjdXJ2ZVkgKyBjdXJ2ZUggLSAyMjtcbiAgICB0aGlzLmN1cnZlTGVnZW5kUXVhbnR1bS5zZXRQb3NpdGlvbihjdXJ2ZVggKyAxNCwgbGVnZW5kWSAtIChpc1BvcnRyYWl0ID8gMCA6IDE2KSk7XG4gICAgdGhpcy5jdXJ2ZUxlZ2VuZENsYXNzaWNhbC5zZXRQb3NpdGlvbihcbiAgICAgIGlzUG9ydHJhaXQgPyBjdXJ2ZVggKyBjdXJ2ZVcgKiAwLjUgOiBjdXJ2ZVggKyAxNCxcbiAgICAgIGxlZ2VuZFksXG4gICAgKTtcblxuICAgIGNvbnN0IGVudHJvcHlTdHIgPSB0aGlzLnNpbS5jb21wdXRlQ3VycmVudFBsYXllckVudHJvcHkoKS50b0ZpeGVkKDIpO1xuICAgIGNvbnN0IGV2YXBQY3QgPSBNYXRoLnJvdW5kKHRoaXMuc2ltLmV2YXBvcmF0aW9uVCAqIDEwMCk7XG4gICAgY29uc3QgcmFkaXVzUGN0ID0gTWF0aC5yb3VuZCh0aGlzLnNpbS5nZXRIb3Jpem9uUmFkaXVzTm9ybSgpICogMTAwKTtcbiAgICB0aGlzLmN1cnZlVGVsZW1ldHJ5VGV4dFxuICAgICAgLnNldFRleHQoYFM9JHtlbnRyb3B5U3RyfSAgdD0ke2V2YXBQY3R9JSAgUj0ke3JhZGl1c1BjdH0lYClcbiAgICAgIC5zZXRQb3NpdGlvbihcbiAgICAgICAgaXNQb3J0cmFpdCA/IGN1cnZlWCArIGN1cnZlVyAtIDE0IDogY3VydmVYICsgY3VydmVXIC0gMTQsXG4gICAgICAgIGlzUG9ydHJhaXQgPyBjdXJ2ZVkgKyA5IDogbGVnZW5kWSAtIDgsXG4gICAgICApXG4gICAgICAuc2V0T3JpZ2luKDEsIDApXG4gICAgICAuc2V0Rm9udFNpemUoaXNQb3J0cmFpdCA/ICcxMHB4JyA6ICcxMS41cHgnKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEJpdEtpbmQsIEJpdE1ldGFkYXRhLCBTaW1QaGFzZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEJJVF9NRVRBREFUQTogUmVjb3JkPEJpdEtpbmQsIEJpdE1ldGFkYXRhPiA9IHtcbiAgYW1iZXI6IHtcbiAgICBraW5kOiAnYW1iZXInLFxuICAgIG5hbWU6ICdTcGluLVVwIEJpdCcsXG4gICAgc3ltYm9sOiAnXHUyMTkxJyxcbiAgICBjb2xvckhleDogJyNmZmI3MDMnLFxuICAgIGNvbG9yTnVtOiAweGZmYjcwMyxcbiAgICB0ZXh0dXJlS2V5OiAnYml0X2FtYmVyJyxcbiAgfSxcbiAgbWFnZW50YToge1xuICAgIGtpbmQ6ICdtYWdlbnRhJyxcbiAgICBuYW1lOiAnU3Bpbi1Eb3duIEJpdCcsXG4gICAgc3ltYm9sOiAnXHUyMTkzJyxcbiAgICBjb2xvckhleDogJyNmZjAwNmUnLFxuICAgIGNvbG9yTnVtOiAweGZmMDA2ZSxcbiAgICB0ZXh0dXJlS2V5OiAnYml0X21hZ2VudGEnLFxuICB9LFxuICBjeWFuOiB7XG4gICAga2luZDogJ2N5YW4nLFxuICAgIG5hbWU6ICdQaGFzZS1QbHVzIEJpdCcsXG4gICAgc3ltYm9sOiAnKycsXG4gICAgY29sb3JIZXg6ICcjMDBmMGZmJyxcbiAgICBjb2xvck51bTogMHgwMGYwZmYsXG4gICAgdGV4dHVyZUtleTogJ2JpdF9jeWFuJyxcbiAgfSxcbiAgdmlvbGV0OiB7XG4gICAga2luZDogJ3Zpb2xldCcsXG4gICAgbmFtZTogJ1BoYXNlLU1pbnVzIEJpdCcsXG4gICAgc3ltYm9sOiAnXHUyMjEyJyxcbiAgICBjb2xvckhleDogJyNhODU1ZjcnLFxuICAgIGNvbG9yTnVtOiAweGE4NTVmNyxcbiAgICB0ZXh0dXJlS2V5OiAnYml0X3Zpb2xldCcsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQklUX0tJTkRTOiBCaXRLaW5kW10gPSBbJ2FtYmVyJywgJ21hZ2VudGEnLCAnY3lhbicsICd2aW9sZXQnXTtcblxuZXhwb3J0IGludGVyZmFjZSBUdXRvcmlhbFN0ZXAge1xuICB0aXRsZTogc3RyaW5nO1xuICBib2R5RGVza3RvcDogc3RyaW5nO1xuICBib2R5VG91Y2g6IHN0cmluZztcbiAgaGlnaGxpZ2h0OiAnZ3JpZCcgfCAnY3VydmUnIHwgJ3Bob3RvbnMnO1xufVxuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgdGl0bGU6ICcxLiBUaGUgMkQgSG9sb2dyYXBoaWMgSG9yaXpvbicsXG4gICAgYm9keURlc2t0b3A6XG4gICAgICAnV2F0Y2ggZ2xvd2luZyAzRCBxdWFudHVtIGluZm9ybWF0aW9uIGJpdHMgZmFsbCBpbnRvIHRoZSBibGFjayBob2xlIGFuZCBpbXByaW50IG9udG8gdGhpcyAyRCBob2xvZ3JhcGhpYyBncmlkLiBBY2NvcmRpbmcgdG8gdGhlIEhvbG9ncmFwaGljIFByaW5jaXBsZSwgZXZlcnkgYml0IGlzIGVuY29kZWQgcmlnaHQgb24gdGhlIGJvdW5kYXJ5IHN1cmZhY2UhJyxcbiAgICBib2R5VG91Y2g6XG4gICAgICAnV2F0Y2ggZ2xvd2luZyAzRCBxdWFudHVtIGluZm9ybWF0aW9uIGJpdHMgZmFsbCBpbnRvIHRoZSBibGFjayBob2xlIGFuZCBpbXByaW50IG9udG8gdGhpcyAyRCBob2xvZ3JhcGhpYyBncmlkLiBFdmVyeSBiaXQgaXMgZW5jb2RlZCByaWdodCBvbiB0aGUgYm91bmRhcnkgc3VyZmFjZSEnLFxuICAgIGhpZ2hsaWdodDogJ2dyaWQnLFxuICB9LFxuICB7XG4gICAgdGl0bGU6ICcyLiBUcmFja2luZyB0aGUgUGFnZSBDdXJ2ZScsXG4gICAgYm9keURlc2t0b3A6XG4gICAgICAnVGhlIGdsb3dpbmcgZ3JhcGggdHJhY2tzIEVudGFuZ2xlbWVudCBFbnRyb3B5IChTKSBvdmVyIGV2YXBvcmF0aW9uIHRpbWUuIENsYXNzaWNhbCBwaHlzaWNzIHByZWRpY3RlZCBlbnRyb3B5IHJpc2VzIGZvcmV2ZXIgKGRhc2hlZCBsaW5lKVx1MjAxNGxvc2luZyBpbmZvcm1hdGlvbi4gVGhlIHF1YW50dW0gUGFnZSBDdXJ2ZSBwZWFrcyBhdCBQYWdlIFRpbWUsIHRoZW4gZmFsbHMgYmFjayB0byB6ZXJvIScsXG4gICAgYm9keVRvdWNoOlxuICAgICAgJ1RoZSBnbG93aW5nIGdyYXBoIHRyYWNrcyBFbnRhbmdsZW1lbnQgRW50cm9weSAoUykgb3ZlciB0aW1lLiBDbGFzc2ljYWwgcGh5c2ljcyBwcmVkaWN0ZWQgZW50cm9weSByaXNlcyBmb3JldmVyIChkYXNoZWQgbGluZSkuIFRoZSBxdWFudHVtIFBhZ2UgQ3VydmUgcGVha3MgYXQgUGFnZSBUaW1lLCB0aGVuIGZhbGxzIGJhY2sgdG8gemVybyEnLFxuICAgIGhpZ2hsaWdodDogJ2N1cnZlJyxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnMy4gTG9nICYgTGluayBIYXdraW5nIFBob3RvbnMnLFxuICAgIGJvZHlEZXNrdG9wOlxuICAgICAgJ0luIEVhcmx5IEV2YXBvcmF0aW9uLCBjbGljayByYW5kb20gKD8pIEhhd2tpbmcgcGhvdG9ucyB0byBsb2cgcmlzaW5nIGVudHJvcHkuIEFmdGVyIFBhZ2UgVGltZSwgbGF0ZSBwaG90b25zIGNhcnJ5IG1hdGNoaW5nIGNvbG9yL3N5bWJvbCBjb3JyZWxhdGlvbnNcdTIwMTRjbGljayBhIHBob3RvbiBhbmQgaXRzIG1hdGNoaW5nIGdyaWQgYml0IGJlZm9yZSB0aGUgc2hyaW5raW5nIGhvcml6b24gZmFkZXMhJyxcbiAgICBib2R5VG91Y2g6XG4gICAgICAnSW4gRWFybHkgRXZhcG9yYXRpb24sIHRhcCByYW5kb20gKD8pIEhhd2tpbmcgcGhvdG9ucyB0byBsb2cgcmlzaW5nIGVudHJvcHkuIEFmdGVyIFBhZ2UgVGltZSwgbGF0ZSBwaG90b25zIGNhcnJ5IG1hdGNoaW5nIGNvbG9yL3N5bWJvbCBjb3JyZWxhdGlvbnNcdTIwMTR0YXAgYSBwaG90b24gYW5kIGl0cyBtYXRjaGluZyBncmlkIGJpdCBiZWZvcmUgdGhlIGhvcml6b24gc2hyaW5rcyEnLFxuICAgIGhpZ2hsaWdodDogJ3Bob3RvbnMnLFxuICB9LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBQaGFzZVBvcHVwQ29udGVudCB7XG4gIGtpY2tlcjogc3RyaW5nO1xuICB0aXRsZTogc3RyaW5nO1xuICBib2R5OiBzdHJpbmc7XG4gIGNhbGxvdXQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IFBIQVNFX1BPUFVQUzogUmVjb3JkPEV4Y2x1ZGU8U2ltUGhhc2UsICdlYXJseSc+LCBQaGFzZVBvcHVwQ29udGVudD4gPSB7XG4gIHBhZ2VfdGltZToge1xuICAgIGtpY2tlcjogJ1BoYXNlIFRyYW5zaXRpb24gXHUyMDIyIFBhZ2UgVGltZSBSZWFjaGVkJyxcbiAgICB0aXRsZTogJ0VudHJvcHkgUGVha3MgXHUyMDE0IENvcnJlbGF0aW9ucyBFbWVyZ2UhJyxcbiAgICBib2R5OiAnSGFsZiBvZiB0aGUgYmxhY2sgaG9sZVx1MjAxOXMgaW5pdGlhbCBlbnRyb3B5IGhhcyBub3cgcmFkaWF0ZWQgYXdheS4gQXQgdGhpcyB0dXJuaW5nIHBvaW50XHUyMDE0Y2FsbGVkIFBhZ2UgVGltZVx1MjAxNHRoZSBibGFjayBob2xlIGNhbiBubyBsb25nZXIgaGlkZSBuZXcgZW50YW5nbGVtZW50IGluc2lkZS4gTmV3bHkgZW1pdHRlZCBIYXdraW5nIHBob3RvbnMgbm93IGNhcnJ5IHN1YnRsZSBxdWFudHVtIGNvcnJlbGF0aW9ucyB0aWVkIHRvIGVhcmxpZXIgcmFkaWF0aW9uIScsXG4gICAgY2FsbG91dDpcbiAgICAgICdOZXcgT2JqZWN0aXZlOiBTZWxlY3QgYSBnbG93aW5nIGNvbG9yLWNvZGVkIEhhd2tpbmcgcGhvdG9uIG9yYml0aW5nIHRoZSByaW0sIHRoZW4gc2VsZWN0IGl0cyBtYXRjaGluZyBpbXByaW50ZWQgYml0IChcdTIxOTEsIFx1MjE5MywgKywgb3IgXHUyMjEyKSBvbiB0aGUgMkQgZ3JpZCB0byByZWNvdmVyIGl0IGFuZCBwdWxsIHRoZSBQYWdlIEN1cnZlIGRvd253YXJkIScsXG4gIH0sXG4gIGxhdGU6IHtcbiAgICBraWNrZXI6ICdGaW5hbCBTdGFnZSBcdTIwMjIgTGF0ZSBFdmFwb3JhdGlvbicsXG4gICAgdGl0bGU6ICdUaGUgSG9yaXpvbiBTaHJpbmtzIFx1MjAxNCBEZWNvZGUgRmFzdGVyIScsXG4gICAgYm9keTogJ0FzIHRoZSBibGFjayBob2xlIGxvc2VzIG1hc3MsIGl0cyAyRCBFdmVudCBIb3Jpem9uIGJvdW5kYXJ5IGNvbnRyYWN0cyBpbndhcmQgYW5kIHJhZGlhdGVzIEhhd2tpbmcgcGhvdG9ucyBmYXN0ZXIuIEV2ZXJ5IGxhdGUgcGhvdG9uIHlvdSBsaW5rIHdpdGggaXRzIG1hdGNoaW5nIGltcHJpbnRlZCBiaXQgcmVjb3ZlcnMgcXVhbnR1bSBpbmZvcm1hdGlvbiBhbmQgZHJpdmVzIEVudGFuZ2xlbWVudCBFbnRyb3B5IGJhY2sgdG93YXJkIHplcm8uJyxcbiAgICBjYWxsb3V0OlxuICAgICAgJ1dhdGNoIHRoZSBnbG93aW5nIGN5YW4gUGFnZSBDdXJ2ZSBkaXZlcmdlIGZyb20gdGhlIGNsYXNzaWNhbCBkYXNoZWQgbGluZSEgUmVjb3ZlciBhdCBsZWFzdCAxMiBvZiAxNiBiaXRzIGJlZm9yZSBldmFwb3JhdGlvbiByZWFjaGVzIDEwMCUgdG8gY29uZmlybSBpbmZvcm1hdGlvbiBwcmVzZXJ2YXRpb24uJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2xvc3NhcnlFbnRyeSB7XG4gIHRlcm06IHN0cmluZztcbiAgZGVmaW5pdGlvbjogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfRU5UUklFUzogR2xvc3NhcnlFbnRyeVtdID0gW1xuICB7XG4gICAgdGVybTogJ0V2ZW50IEhvcml6b24nLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnVGhlIGludmlzaWJsZSBib3VuZGFyeSBhcm91bmQgYSBibGFjayBob2xlIHdoZXJlIGdyYXZpdHkgYmVjb21lcyBzbyBzdHJvbmcgdGhhdCBub3RoaW5nXHUyMDE0bm90IGV2ZW4gbGlnaHRcdTIwMTRjYW4gZXNjYXBlIGRpcmVjdGx5LiBJbiBvdXIgc2ltdWxhdGlvbiwgaXQgaXMgdGhlIHNocmlua2luZyBnbG93aW5nIGN5YW4gcmluZy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0JsYWNrIEhvbGUgSW5mb3JtYXRpb24gUGFyYWRveCcsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIGZhbW91cyBwdXp6bGUgaW4gcGh5c2ljczogcXVhbnR1bSBtZWNoYW5pY3Mgc2F5cyBpbmZvcm1hdGlvbiBhYm91dCB3aGF0IGZlbGwgaW50byBhIGJsYWNrIGhvbGUgY2FuIG5ldmVyIGJlIHRydWx5IGVyYXNlZCwgeWV0IGVhcmx5IGNhbGN1bGF0aW9ucyBzdWdnZXN0ZWQgSGF3a2luZyByYWRpYXRpb24gd2FzIGNvbXBsZXRlbHkgcmFuZG9tLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnSGF3a2luZyBSYWRpYXRpb24nLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnRmFpbnQgcXVhbnR1bSBwYXJ0aWNsZXMgKGxpa2UgcGhvdG9ucykgc2xvd2x5IGVtaXR0ZWQgbmVhciBhIGJsYWNrIGhvbGVcdTIwMTlzIGV2ZW50IGhvcml6b24sIGNhdXNpbmcgdGhlIGJsYWNrIGhvbGUgdG8gbG9zZSBlbmVyZ3kgYW5kIGdyYWR1YWxseSBldmFwb3JhdGUgb3ZlciBjb3NtaWMgdGltZS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0VudGFuZ2xlbWVudCBFbnRyb3B5IChTKScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIG1lYXN1cmUgb2YgaG93IG11Y2ggcXVhbnR1bSBpbmZvcm1hdGlvbiBpcyBzaGFyZWQgKG9yIGhpZGRlbikgYmV0d2VlbiB0aGUgZXNjYXBpbmcgSGF3a2luZyByYWRpYXRpb24gYW5kIHRoZSByZW1haW5pbmcgYmxhY2sgaG9sZSBpbnRlcmlvci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1BhZ2UgQ3VydmUgJiBQYWdlIFRpbWUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnUGh5c2ljaXN0IERvbiBQYWdlIHNob3dlZCB0aGF0IGlmIGluZm9ybWF0aW9uIGlzIHByZXNlcnZlZCwgZW50YW5nbGVtZW50IGVudHJvcHkgcmlzZXMgZHVyaW5nIGVhcmx5IGV2YXBvcmF0aW9uLCBwZWFrcyBhdCB0aGUgaGFsZndheSBtYXJrIChQYWdlIFRpbWUpLCBhbmQgdGhlbiBkcm9wcyBhbGwgdGhlIHdheSBiYWNrIHRvIHplcm8gYXMgdGhlIGJsYWNrIGhvbGUgZmluaXNoZXMgZXZhcG9yYXRpbmcuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdIb2xvZ3JhcGhpYyBQcmluY2lwbGUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnVGhlIG1pbmQtYmVuZGluZyBpZGVhIHRoYXQgYWxsIHRoZSAzRCBpbmZvcm1hdGlvbiBpbnNpZGUgYSByZWdpb24gb2Ygc3BhY2VcdTIwMTRpbmNsdWRpbmcgYSBibGFjayBob2xlXHUyMDE0Y2FuIGJlIGNvbXBsZXRlbHkgZW5jb2RlZCBvbiBpdHMgMkQgb3V0ZXIgYm91bmRhcnkgc3VyZmFjZSwganVzdCBsaWtlIGEgMkQgaG9sb2dyYW0gc3RvcmVzIGEgM0QgaW1hZ2UuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdRdWFudHVtIENvcnJlbGF0aW9uJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1N1YnRsZSBoaWRkZW4gbGlua3MgYmV0d2VlbiBwYXJ0aWNsZXMgZW1pdHRlZCBhdCBkaWZmZXJlbnQgdGltZXMuIEluZGl2aWR1YWxseSwgZWFjaCBsYXRlIEhhd2tpbmcgcGhvdG9uIGxvb2tzIG5vaXN5LCBidXQgdG9nZXRoZXIgdGhlaXIgY29ycmVsYXRpb25zIHJlY29uc3RydWN0IGV2ZXJ5IGJpdCB0aGF0IGZlbGwgaW4uJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7XG4gIEJpdEtpbmQsXG4gIEVuZXJneUJlYW0sXG4gIEZhbGxpbmdCaXQsXG4gIEZsb2F0aW5nQ2FsbG91dCxcbiAgR3JpZFRpbGUsXG4gIEhhd2tpbmdQaG90b24sXG4gIFBhZ2VDdXJ2ZVNhbXBsZSxcbiAgUHVsc2VSaXBwbGUsXG4gIFNjcmVlbk1vZGUsXG4gIFNpbVBoYXNlLFxuICBTaW1TbmFwc2hvdCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgQklUX0tJTkRTLCBCSVRfTUVUQURBVEEgfSBmcm9tICcuLi9kYXRhL2VkdWNhdGlvbic7XG5cbmV4cG9ydCBjb25zdCBHUklEX0RJTSA9IDY7XG5leHBvcnQgY29uc3QgVE9UQUxfQklUUyA9IDE2O1xuZXhwb3J0IGNvbnN0IFdJTl9NSU5fQklUUyA9IDEyO1xuZXhwb3J0IGNvbnN0IFRPVEFMX1NJTV9EVVJBVElPTl9TID0gODQ7IC8vIEZ1bGwgZXZhcG9yYXRpb24gbGlmZWN5Y2xlIGluIGFjdGl2ZSBzZWNvbmRzXG5leHBvcnQgY29uc3QgUEFHRV9USU1FX1QgPSAwLjM2O1xuZXhwb3J0IGNvbnN0IExBVEVfUEhBU0VfVCA9IDAuNTY7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltRXZlbnRzIHtcbiAgc3RhdGVDaGFuZ2U6IChzbmFwOiBTaW1TbmFwc2hvdCkgPT4gdm9pZDtcbiAgcGhhc2VSZWFjaGVkOiAocGhhc2U6IEV4Y2x1ZGU8U2ltUGhhc2UsICdlYXJseSc+KSA9PiB2b2lkO1xuICBiaXRJbXByaW50ZWQ6ICh0aWxlSWQ6IG51bWJlciwga2luZDogQml0S2luZCkgPT4gdm9pZDtcbiAgcGhvdG9uTG9nZ2VkOiAocGhvdG9uSWQ6IG51bWJlcikgPT4gdm9pZDtcbiAgYml0TGlua2VkOiAodGlsZUlkOiBudW1iZXIsIGtpbmQ6IEJpdEtpbmQsIHN0cmVhazogbnVtYmVyKSA9PiB2b2lkO1xuICBtaXNtYXRjaDogKCkgPT4gdm9pZDtcbiAgaG9yaXpvblNocmluazogKHRpZXI6IG51bWJlcikgPT4gdm9pZDtcbiAgc2ltRmluaXNoZWQ6IChzbmFwOiBTaW1TbmFwc2hvdCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEhvcml6b25TaW11bGF0aW9uIGV4dGVuZHMgRXZlbnRFbWl0dGVyPFNpbUV2ZW50cz4ge1xuICBwdWJsaWMgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHVibGljIHBoYXNlOiBTaW1QaGFzZSA9ICdlYXJseSc7XG4gIHB1YmxpYyBwYXVzZWQgPSBmYWxzZTtcbiAgcHVibGljIGV2YXBvcmF0aW9uVCA9IDA7XG4gIHB1YmxpYyBlbGFwc2VkQWN0aXZlUyA9IDA7XG5cbiAgcHVibGljIHRpbGVzOiBHcmlkVGlsZVtdID0gW107XG4gIHB1YmxpYyBmYWxsaW5nQml0czogRmFsbGluZ0JpdFtdID0gW107XG4gIHB1YmxpYyBwaG90b25zOiBIYXdraW5nUGhvdG9uW10gPSBbXTtcbiAgcHVibGljIHJpcHBsZXM6IFB1bHNlUmlwcGxlW10gPSBbXTtcbiAgcHVibGljIGJlYW1zOiBFbmVyZ3lCZWFtW10gPSBbXTtcbiAgcHVibGljIGNhbGxvdXRzOiBGbG9hdGluZ0NhbGxvdXRbXSA9IFtdO1xuICBwdWJsaWMgY3VydmVTYW1wbGVzOiBQYWdlQ3VydmVTYW1wbGVbXSA9IFtdO1xuXG4gIHB1YmxpYyBiaXRzU2NoZWR1bGVkID0gMDtcbiAgcHVibGljIGJpdHNJbXByaW50ZWQgPSAwO1xuICBwdWJsaWMgYml0c1JlY292ZXJlZCA9IDA7XG4gIHB1YmxpYyBlYXJseVBob3RvbnNMb2dnZWQgPSAwO1xuICBwdWJsaWMgc2NvcmUgPSAwO1xuICBwdWJsaWMgc3RyZWFrID0gMDtcbiAgcHVibGljIGF0dGVtcHRzID0gMDtcbiAgcHVibGljIGhpdHMgPSAwO1xuICBwdWJsaWMgdmljdG9yeSA9IGZhbHNlO1xuXG4gIHB1YmxpYyBzZWxlY3RlZFBob3RvbklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHVibGljIHNlbGVjdGVkVGlsZUlkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHVibGljIHR1dG9yaWFsSGlnaGxpZ2h0OiAnZ3JpZCcgfCAnY3VydmUnIHwgJ3Bob3RvbnMnIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBuZXh0Qml0SWQgPSAxO1xuICBwcml2YXRlIG5leHRQaG90b25JZCA9IDE7XG4gIHByaXZhdGUgYml0U3Bhd25UaW1lciA9IDAuNTtcbiAgcHJpdmF0ZSBwaG90b25TcGF3blRpbWVyID0gMS4xO1xuICBwcml2YXRlIGN1cnZlU2FtcGxlVGltZXIgPSAwO1xuICBwcml2YXRlIHNocmlua1RpZXIgPSAwO1xuICBwcml2YXRlIHBhZ2VUaW1lQW5ub3VuY2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbGF0ZVBoYXNlQW5ub3VuY2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcm5nU2VlZCA9IDEzMzc7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLmluaXRHcmlkKCk7XG4gICAgdGhpcy5zZWVkVGl0bGVBbWJpZW50KCk7XG4gIH1cblxuICBwcml2YXRlIHJhbmQoKTogbnVtYmVyIHtcbiAgICAvLyBNdWxiZXJyeTMyIGRldGVybWluaXN0aWMgUFJORyBmb3IgcmVwcm9kdWNpYmxlIHBsYXl0ZXN0cyAmIHNtb290aCBnYW1lcGxheVxuICAgIHRoaXMucm5nU2VlZCB8PSAwO1xuICAgIHRoaXMucm5nU2VlZCA9ICh0aGlzLnJuZ1NlZWQgKyAweDZkMmI3OWY1KSB8IDA7XG4gICAgbGV0IHQgPSBNYXRoLmltdWwodGhpcy5ybmdTZWVkIF4gKHRoaXMucm5nU2VlZCA+Pj4gMTUpLCAxIHwgdGhpcy5ybmdTZWVkKTtcbiAgICB0ID0gKHQgKyBNYXRoLmltdWwodCBeICh0ID4+PiA3KSwgNjEgfCB0KSkgXiB0O1xuICAgIHJldHVybiAoKHQgXiAodCA+Pj4gMTQpKSA+Pj4gMCkgLyA0Mjk0OTY3Mjk2O1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0R3JpZCgpOiB2b2lkIHtcbiAgICB0aGlzLnRpbGVzID0gW107XG4gICAgY29uc3QgY2VudGVyID0gKEdSSURfRElNIC0gMSkgLyAyO1xuICAgIGxldCBpZCA9IDA7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX0RJTTsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfRElNOyBjKyspIHtcbiAgICAgICAgY29uc3QgZHggPSBjIC0gY2VudGVyO1xuICAgICAgICBjb25zdCBkeSA9IHIgLSBjZW50ZXI7XG4gICAgICAgIGNvbnN0IGRpc3RGcm9tQ2VudGVyID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgICAgICB0aGlzLnRpbGVzLnB1c2goe1xuICAgICAgICAgIGlkOiBpZCsrLFxuICAgICAgICAgIHJvdzogcixcbiAgICAgICAgICBjb2w6IGMsXG4gICAgICAgICAgZGlzdEZyb21DZW50ZXIsXG4gICAgICAgICAgYWN0aXZlOiB0cnVlLFxuICAgICAgICAgIGJpdEtpbmQ6IG51bGwsXG4gICAgICAgICAgYml0SWQ6IG51bGwsXG4gICAgICAgICAgaW1wcmludGVkQXQ6IDAsXG4gICAgICAgICAgcmVjb3ZlcmVkOiBmYWxzZSxcbiAgICAgICAgICByZWNvdmVyZWRBdDogMCxcbiAgICAgICAgICBwdWxzZUVuZXJneTogMCxcbiAgICAgICAgICB3YXJuaW5nUHVsc2U6IDAsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2VlZFRpdGxlQW1iaWVudCgpOiB2b2lkIHtcbiAgICAvLyBQb3B1bGF0ZSBhIGZldyBhbWJpZW50IHByZXZpZXcgYml0cyBzbyB0aGUgdGl0bGUgc2NyZWVuIGxvb2tzIGFsaXZlIG92ZXIgdGhlIGdyaWRcbiAgICBjb25zdCBwcmV2aWV3SW5kaWNlcyA9IFs4LCAxMCwgMTQsIDE1LCAyMCwgMjEsIDI2XTtcbiAgICBwcmV2aWV3SW5kaWNlcy5mb3JFYWNoKChpZHgsIGkpID0+IHtcbiAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLnRpbGVzW2lkeF07XG4gICAgICBpZiAodGlsZSkge1xuICAgICAgICB0aWxlLmJpdEtpbmQgPSBCSVRfS0lORFNbaSAlIEJJVF9LSU5EUy5sZW5ndGhdO1xuICAgICAgICB0aWxlLmJpdElkID0gdGhpcy5uZXh0Qml0SWQrKztcbiAgICAgICAgdGlsZS5wdWxzZUVuZXJneSA9IDAuNjtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLmN1cnZlU2FtcGxlcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDI0OyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gMjQ7XG4gICAgICB0aGlzLmN1cnZlU2FtcGxlcy5wdXNoKHtcbiAgICAgICAgdCxcbiAgICAgICAgY2xhc3NpY2FsUzogdGhpcy5jb21wdXRlQ2xhc3NpY2FsRW50cm9weSh0KSxcbiAgICAgICAgaWRlYWxTOiB0aGlzLmNvbXB1dGVJZGVhbFBhZ2VFbnRyb3B5KHQpLFxuICAgICAgICBwbGF5ZXJTOiB0aGlzLmNvbXB1dGVJZGVhbFBhZ2VFbnRyb3B5KHQpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMucm5nU2VlZCA9IChEYXRlLm5vdygpIF4gMHg1ZjM3NTlkZikgPj4+IDA7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5waGFzZSA9ICdlYXJseSc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmV2YXBvcmF0aW9uVCA9IDA7XG4gICAgdGhpcy5lbGFwc2VkQWN0aXZlUyA9IDA7XG4gICAgdGhpcy5iaXRzU2NoZWR1bGVkID0gMDtcbiAgICB0aGlzLmJpdHNJbXByaW50ZWQgPSAwO1xuICAgIHRoaXMuYml0c1JlY292ZXJlZCA9IDA7XG4gICAgdGhpcy5lYXJseVBob3RvbnNMb2dnZWQgPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmF0dGVtcHRzID0gMDtcbiAgICB0aGlzLmhpdHMgPSAwO1xuICAgIHRoaXMudmljdG9yeSA9IGZhbHNlO1xuICAgIHRoaXMuc2VsZWN0ZWRQaG90b25JZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFRpbGVJZCA9IG51bGw7XG4gICAgdGhpcy5mYWxsaW5nQml0cyA9IFtdO1xuICAgIHRoaXMucGhvdG9ucyA9IFtdO1xuICAgIHRoaXMucmlwcGxlcyA9IFtdO1xuICAgIHRoaXMuYmVhbXMgPSBbXTtcbiAgICB0aGlzLmNhbGxvdXRzID0gW107XG4gICAgdGhpcy5jdXJ2ZVNhbXBsZXMgPSBbXG4gICAgICB7IHQ6IDAsIGNsYXNzaWNhbFM6IDAsIHBsYXllclM6IDAsIGlkZWFsUzogMCB9LFxuICAgIF07XG4gICAgdGhpcy5uZXh0Qml0SWQgPSAxO1xuICAgIHRoaXMubmV4dFBob3RvbklkID0gMTtcbiAgICB0aGlzLmJpdFNwYXduVGltZXIgPSAwLjQ1O1xuICAgIHRoaXMucGhvdG9uU3Bhd25UaW1lciA9IDEuMjU7XG4gICAgdGhpcy5jdXJ2ZVNhbXBsZVRpbWVyID0gMDtcbiAgICB0aGlzLnNocmlua1RpZXIgPSAwO1xuICAgIHRoaXMucGFnZVRpbWVBbm5vdW5jZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxhdGVQaGFzZUFubm91bmNlZCA9IGZhbHNlO1xuXG4gICAgdGhpcy5pbml0R3JpZCgpO1xuXG4gICAgLy8gSW1tZWRpYXRlbHkgbGF1bmNoIDIgaW5pdGlhbCBpbmZhbGxpbmcgYml0cyBzbyBnYW1lcGxheSBmZWVscyBkeW5hbWljIHJpZ2h0IGF3YXlcbiAgICB0aGlzLnNwYXduRmFsbGluZ0JpdCgpO1xuICAgIHRoaXMuc3Bhd25GYWxsaW5nQml0KCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRIb3Jpem9uUmFkaXVzTm9ybSgpOiBudW1iZXIge1xuICAgIC8vIDEuMCBkdXJpbmcgRWFybHkgU3RhZ2UsIHRoZW4gc2hyaW5rcyBzbW9vdGhseSBmcm9tIDEuMCBkb3duIHRvIDAuNTYgZHVyaW5nIFBhZ2UgVGltZSAmIExhdGUgU3RhZ2VcbiAgICBpZiAodGhpcy5ldmFwb3JhdGlvblQgPD0gUEFHRV9USU1FX1QpIHtcbiAgICAgIHJldHVybiAxLjA7XG4gICAgfVxuICAgIGNvbnN0IGxhdGVSYXRpbyA9ICh0aGlzLmV2YXBvcmF0aW9uVCAtIFBBR0VfVElNRV9UKSAvICgxIC0gUEFHRV9USU1FX1QpO1xuICAgIHJldHVybiBNYXRoLm1heCgwLjU2LCAxLjAgLSBsYXRlUmF0aW8gKiAwLjQ0KTtcbiAgfVxuXG4gIHB1YmxpYyBjb21wdXRlQ2xhc3NpY2FsRW50cm9weSh0OiBudW1iZXIpOiBudW1iZXIge1xuICAgIC8vIE1vbm90b25pY2FsbHkgcmlzaW5nIGNsYXNzaWNhbCBIYXdraW5nIHJhZGlhdGlvbiBlbnRyb3B5ICh0aGUgSW5mb3JtYXRpb24gUGFyYWRveCEpXG4gICAgcmV0dXJuIE1hdGgubWluKDEuMCwgTWF0aC5wb3codCwgMC44OCkgKiAxLjAyKTtcbiAgfVxuXG4gIHB1YmxpYyBjb21wdXRlSWRlYWxQYWdlRW50cm9weSh0OiBudW1iZXIpOiBudW1iZXIge1xuICAgIC8vIEljb25pYyBQYWdlIEN1cnZlOiByaXNlcyBsaW5lYXJseS1zbW9vdGhseSB0byBQYWdlIFRpbWUgcGVhayAofjAuODYpLCB0aGVuIGN1cnZlcyBkb3duIHRvIDBcbiAgICBjb25zdCBwZWFrVCA9IDAuNDI7XG4gICAgY29uc3QgcGVha1MgPSAwLjg2O1xuICAgIGlmICh0IDw9IHBlYWtUKSB7XG4gICAgICByZXR1cm4gcGVha1MgKiBNYXRoLnNpbigodCAvIHBlYWtUKSAqIChNYXRoLlBJIC8gMikpO1xuICAgIH1cbiAgICBjb25zdCByZW0gPSAodCAtIHBlYWtUKSAvICgxIC0gcGVha1QpO1xuICAgIHJldHVybiBNYXRoLm1heCgwLCBwZWFrUyAqIE1hdGguY29zKHJlbSAqIChNYXRoLlBJIC8gMikpKTtcbiAgfVxuXG4gIHB1YmxpYyBjb21wdXRlQ3VycmVudFBsYXllckVudHJvcHkoKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHJldHVybiAwLjU7XG4gICAgY29uc3QgcGVha1MgPSAwLjg2O1xuICAgIGlmICh0aGlzLmV2YXBvcmF0aW9uVCA8IFBBR0VfVElNRV9UKSB7XG4gICAgICAvLyBFYXJseSBzdGFnZTogcmlzZXMgc21vb3RobHkgd2l0aCBpbXByaW50ZWQgYml0cyAmIGxvZ2dlZCBwaG90b25zXG4gICAgICBjb25zdCB0aW1lUmlzZSA9ICh0aGlzLmV2YXBvcmF0aW9uVCAvIFBBR0VfVElNRV9UKSAqIDAuNzI7XG4gICAgICBjb25zdCBiaXRSaXNlID0gKHRoaXMuYml0c0ltcHJpbnRlZCAvIFRPVEFMX0JJVFMpICogMC4yNTtcbiAgICAgIGNvbnN0IGxvZ0JvbnVzID0gTWF0aC5taW4oMC4wOCwgdGhpcy5lYXJseVBob3RvbnNMb2dnZWQgKiAwLjAyKTtcbiAgICAgIHJldHVybiBNYXRoLm1pbihwZWFrUywgdGltZVJpc2UgKyBiaXRSaXNlICogMC42ICsgbG9nQm9udXMpO1xuICAgIH1cbiAgICAvLyBBZnRlciBQYWdlIFRpbWU6IGRpcmVjdGx5IHJlZmxlY3RzIGhvdyBtYW55IGJpdHMgcmVtYWluIHVucmVjb3ZlcmVkIVxuICAgIGNvbnN0IHVucmVjb3ZlcmVkID0gTWF0aC5tYXgoMCwgVE9UQUxfQklUUyAtIHRoaXMuYml0c1JlY292ZXJlZCk7XG4gICAgY29uc3QgcmVtYWluaW5nUmF0aW8gPSB1bnJlY292ZXJlZCAvIFRPVEFMX0JJVFM7XG4gICAgLy8gU2xpZ2h0IGJhc2VsaW5lIGxpZnQgaWYgcGxheWVyIGhhc24ndCBzdGFydGVkIHJlY292ZXJpbmcgeWV0LCBwdWxsaW5nIHN0cmFpZ2h0IGRvd24gdG8gMCBhcyBiaXRzIGFyZSByZWNvdmVyZWRcbiAgICByZXR1cm4gTWF0aC5tYXgoMCwgTWF0aC5taW4oMC45MiwgcmVtYWluaW5nUmF0aW8gKiBwZWFrUykpO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKGR0LCAwLjEpO1xuXG4gICAgLy8gVmlzdWFsIGVmZmVjdHMgYWx3YXlzIGFuaW1hdGUgc21vb3RobHkgZXZlbiBvbiB0aXRsZSBzY3JlZW5cbiAgICB0aGlzLnVwZGF0ZVZpc3VhbEVmZmVjdHMoY2xhbXBlZER0KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5lbGFwc2VkQWN0aXZlUyArPSBjbGFtcGVkRHQ7XG4gICAgdGhpcy5ldmFwb3JhdGlvblQgPSBNYXRoLm1pbigxLjAsIHRoaXMuZWxhcHNlZEFjdGl2ZVMgLyBUT1RBTF9TSU1fRFVSQVRJT05fUyk7XG5cbiAgICAvLyBQaGFzZSB0cmFuc2l0aW9uc1xuICAgIGlmICh0aGlzLmV2YXBvcmF0aW9uVCA+PSBQQUdFX1RJTUVfVCAmJiAhdGhpcy5wYWdlVGltZUFubm91bmNlZCkge1xuICAgICAgdGhpcy5wYWdlVGltZUFubm91bmNlZCA9IHRydWU7XG4gICAgICB0aGlzLnBoYXNlID0gJ3BhZ2VfdGltZSc7XG4gICAgICAvLyBVcGdyYWRlIGFueSByZW1haW5pbmcgdW5sb2dnZWQgZWFybHkgcGhvdG9ucyBvciBjbGVhciB0aGVtIHNvIGNvcnJlbGF0ZWQgcGhvdG9ucyB0YWtlIGZvY3VzXG4gICAgICB0aGlzLnBob3RvbnMgPSB0aGlzLnBob3RvbnMuZmlsdGVyKChwKSA9PiBwLmNvcnJlbGF0ZWQpO1xuICAgICAgdGhpcy5zcGF3bkNvcnJlbGF0ZWRQaG90b24oKTtcbiAgICAgIHRoaXMuc3Bhd25Db3JyZWxhdGVkUGhvdG9uKCk7XG4gICAgICB0aGlzLmVtaXQoJ3BoYXNlUmVhY2hlZCcsICdwYWdlX3RpbWUnKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmV2YXBvcmF0aW9uVCA+PSBMQVRFX1BIQVNFX1QgJiYgIXRoaXMubGF0ZVBoYXNlQW5ub3VuY2VkKSB7XG4gICAgICB0aGlzLmxhdGVQaGFzZUFubm91bmNlZCA9IHRydWU7XG4gICAgICB0aGlzLnBoYXNlID0gJ2xhdGUnO1xuICAgICAgdGhpcy5lbWl0KCdwaGFzZVJlYWNoZWQnLCAnbGF0ZScpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9XG5cbiAgICAvLyBIb3Jpem9uIGJvdW5kYXJ5IHNocmlua2FnZSBjaGVja1xuICAgIHRoaXMudXBkYXRlSG9yaXpvblNocmlua2FnZSgpO1xuXG4gICAgLy8gU3Bhd24gaW5mYWxsaW5nIGJpdHMgdW50aWwgYWxsIDE2IGFyZSBzY2hlZHVsZWRcbiAgICBpZiAodGhpcy5iaXRzU2NoZWR1bGVkIDwgVE9UQUxfQklUUykge1xuICAgICAgdGhpcy5iaXRTcGF3blRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmJpdFNwYXduVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnNwYXduRmFsbGluZ0JpdCgpO1xuICAgICAgICAvLyBGYXN0ZXIgZWFybHkgaW1wcmludGluZyBzbyB+MTIgYml0cyBhcmUgb24gZ3JpZCBieSBQYWdlIFRpbWUgYW5kIGFsbCAxNiBieSB0PTAuNTVcbiAgICAgICAgdGhpcy5iaXRTcGF3blRpbWVyID0gdGhpcy5ldmFwb3JhdGlvblQgPCBQQUdFX1RJTUVfVCA/IDIuMSA6IDEuNztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZmFsbGluZyBiaXRzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmFsbGluZ0JpdHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGZiID0gdGhpcy5mYWxsaW5nQml0c1tpXTtcbiAgICAgIGZiLnByb2dyZXNzICs9IGNsYW1wZWREdCAvIGZiLmR1cmF0aW9uO1xuICAgICAgaWYgKGZiLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMudGlsZXNbZmIudGFyZ2V0VGlsZUlkXTtcbiAgICAgICAgaWYgKHRpbGUpIHtcbiAgICAgICAgICB0aWxlLmJpdEtpbmQgPSBmYi5raW5kO1xuICAgICAgICAgIHRpbGUuYml0SWQgPSBmYi5pZDtcbiAgICAgICAgICB0aWxlLmltcHJpbnRlZEF0ID0gdGhpcy5lbGFwc2VkQWN0aXZlUztcbiAgICAgICAgICB0aWxlLnB1bHNlRW5lcmd5ID0gMS4wO1xuICAgICAgICAgIHRoaXMuYml0c0ltcHJpbnRlZCsrO1xuICAgICAgICAgIHRoaXMuZW1pdCgnYml0SW1wcmludGVkJywgdGlsZS5pZCwgZmIua2luZCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5mYWxsaW5nQml0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gSGF3a2luZyByYWRpYXRpb24gcGhvdG9uc1xuICAgIHRoaXMucGhvdG9uU3Bhd25UaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgY29uc3QgbWF4UGhvdG9ucyA9IHRoaXMucGhhc2UgPT09ICdlYXJseScgPyA0IDogdGhpcy5waGFzZSA9PT0gJ3BhZ2VfdGltZScgPyA1IDogNjtcbiAgICBpZiAodGhpcy5waG90b25TcGF3blRpbWVyIDw9IDAgJiYgdGhpcy5waG90b25zLmxlbmd0aCA8IG1heFBob3RvbnMpIHtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnZWFybHknKSB7XG4gICAgICAgIHRoaXMuc3Bhd25UaGVybWFsUGhvdG9uKCk7XG4gICAgICAgIHRoaXMucGhvdG9uU3Bhd25UaW1lciA9IDIuNjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHVucmVjb3ZlcmVkID0gdGhpcy5nZXRVbnJlY292ZXJlZEltcHJpbnRlZFRpbGVzKCk7XG4gICAgICAgIGlmICh1bnJlY292ZXJlZC5sZW5ndGggPiAwKSB7XG4gICAgICAgICAgdGhpcy5zcGF3bkNvcnJlbGF0ZWRQaG90b24oKTtcbiAgICAgICAgICB0aGlzLnBob3RvblNwYXduVGltZXIgPSB0aGlzLnBoYXNlID09PSAnbGF0ZScgPyAxLjU1IDogMS45NTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnBob3RvblNwYXduVGltZXIgPSAwLjg7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBFbnN1cmUgYXQgbGVhc3QgMiBjb3JyZWxhdGVkIHBob3RvbnMgZXhpc3QgYWZ0ZXIgUGFnZSBUaW1lIGlmIHVucmVjb3ZlcmVkIGJpdHMgcmVtYWluXG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdlYXJseScpIHtcbiAgICAgIGNvbnN0IHVucmVjb3ZlcmVkID0gdGhpcy5nZXRVbnJlY292ZXJlZEltcHJpbnRlZFRpbGVzKCk7XG4gICAgICBjb25zdCBjb3JyZWxhdGVkQ291bnQgPSB0aGlzLnBob3RvbnMuZmlsdGVyKChwKSA9PiBwLmNvcnJlbGF0ZWQpLmxlbmd0aDtcbiAgICAgIGlmICh1bnJlY292ZXJlZC5sZW5ndGggPiAwICYmIGNvcnJlbGF0ZWRDb3VudCA8IE1hdGgubWluKDIsIHVucmVjb3ZlcmVkLmxlbmd0aCkpIHtcbiAgICAgICAgdGhpcy5zcGF3bkNvcnJlbGF0ZWRQaG90b24oKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgb3JiaXRpbmcgSGF3a2luZyBwaG90b25zXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGhvdG9ucy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGhvdG9uc1tpXTtcbiAgICAgIHAuYWdlICs9IGNsYW1wZWREdDtcbiAgICAgIHAuYW5nbGUgKz0gcC5hbmd1bGFyU3BlZWQgKiBjbGFtcGVkRHQ7XG4gICAgICBwLm9yYml0Tm9ybSArPSBwLnJhZGlhbFNwZWVkICogY2xhbXBlZER0O1xuXG4gICAgICAvLyBSZW1vdmUgZXhwaXJlZCBwaG90b25zIHRoYXQgZHJpZnRlZCB0b28gZmFyIGludG8gZGVlcCBzcGFjZVxuICAgICAgaWYgKHAuYWdlID49IHAubWF4QWdlIHx8IHAub3JiaXROb3JtID4gMS43Mikge1xuICAgICAgICBpZiAodGhpcy5zZWxlY3RlZFBob3RvbklkID09PSBwLmlkKSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFBob3RvbklkID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnBob3RvbnMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNhbXBsZSBsaXZlIFBhZ2UgQ3VydmUgZXZlcnkgMC4zNXNcbiAgICB0aGlzLmN1cnZlU2FtcGxlVGltZXIgKz0gY2xhbXBlZER0O1xuICAgIGlmICh0aGlzLmN1cnZlU2FtcGxlVGltZXIgPj0gMC4zNSkge1xuICAgICAgdGhpcy5jdXJ2ZVNhbXBsZVRpbWVyID0gMDtcbiAgICAgIHRoaXMucHVzaEN1cnZlU2FtcGxlKCk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGVhcmx5IHZpY3RvcnkgKGFsbCAxNiBiaXRzIHJlY292ZXJlZCEpIG9yIGVuZCBvZiBldmFwb3JhdGlvblxuICAgIGlmICh0aGlzLmJpdHNSZWNvdmVyZWQgPj0gVE9UQUxfQklUUykge1xuICAgICAgdGhpcy5maW5pc2hTaW11bGF0aW9uKHRydWUpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5ldmFwb3JhdGlvblQgPj0gMS4wKSB7XG4gICAgICB0aGlzLmZpbmlzaFNpbXVsYXRpb24odGhpcy5iaXRzUmVjb3ZlcmVkID49IFdJTl9NSU5fQklUUyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVWaXN1YWxFZmZlY3RzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHRpbGUgb2YgdGhpcy50aWxlcykge1xuICAgICAgaWYgKHRpbGUucHVsc2VFbmVyZ3kgPiAwKSB7XG4gICAgICAgIHRpbGUucHVsc2VFbmVyZ3kgPSBNYXRoLm1heCgwLCB0aWxlLnB1bHNlRW5lcmd5IC0gZHQgKiAxLjYpO1xuICAgICAgfVxuICAgICAgaWYgKHRpbGUud2FybmluZ1B1bHNlID4gMCkge1xuICAgICAgICB0aWxlLndhcm5pbmdQdWxzZSA9IE1hdGgubWF4KDAsIHRpbGUud2FybmluZ1B1bHNlIC0gZHQgKiAwLjkpO1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaXBwbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yaXBwbGVzW2ldO1xuICAgICAgci5yYWRpdXMgKz0gZHQgKiAoci5tYXhSYWRpdXMgKiAxLjg1KTtcbiAgICAgIHIuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gci5yYWRpdXMgLyByLm1heFJhZGl1cyk7XG4gICAgICBpZiAoci5yYWRpdXMgPj0gci5tYXhSYWRpdXMpIHtcbiAgICAgICAgdGhpcy5yaXBwbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYmVhbXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmJlYW1zW2ldO1xuICAgICAgYi5saWZlIC09IGR0O1xuICAgICAgaWYgKGIubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuYmVhbXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGxldCBpID0gdGhpcy5jYWxsb3V0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY2FsbG91dHNbaV07XG4gICAgICBjLmxpZmUgLT0gZHQ7XG4gICAgICBjLnkgLT0gZHQgKiAzNjtcbiAgICAgIGlmIChjLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLmNhbGxvdXRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUhvcml6b25TaHJpbmthZ2UoKTogdm9pZCB7XG4gICAgLy8gMyB2aXN1YWwgc2hyaW5rYWdlIG1pbGVzdG9uZXMgYXMgdGhlIGV2ZW50IGhvcml6b24gY29udHJhY3RzIGlud2FyZFxuICAgIGxldCB0YXJnZXRUaWVyID0gMDtcbiAgICBpZiAodGhpcy5ldmFwb3JhdGlvblQgPj0gMC44MCkgdGFyZ2V0VGllciA9IDM7XG4gICAgZWxzZSBpZiAodGhpcy5ldmFwb3JhdGlvblQgPj0gMC42MikgdGFyZ2V0VGllciA9IDI7XG4gICAgZWxzZSBpZiAodGhpcy5ldmFwb3JhdGlvblQgPj0gMC40NCkgdGFyZ2V0VGllciA9IDE7XG5cbiAgICBpZiAodGFyZ2V0VGllciA+IHRoaXMuc2hyaW5rVGllcikge1xuICAgICAgdGhpcy5zaHJpbmtUaWVyID0gdGFyZ2V0VGllcjtcbiAgICAgIGNvbnN0IG1heERpc3QgPSB0YXJnZXRUaWVyID09PSAxID8gMy4yIDogdGFyZ2V0VGllciA9PT0gMiA/IDIuNjUgOiAyLjE1O1xuXG4gICAgICBmb3IgKGNvbnN0IHRpbGUgb2YgdGhpcy50aWxlcykge1xuICAgICAgICBpZiAodGlsZS5hY3RpdmUgJiYgdGlsZS5kaXN0RnJvbUNlbnRlciA+IG1heERpc3QpIHtcbiAgICAgICAgICAvLyBJZiBhbiB1bnJlY292ZXJlZCBiaXQgaXMgc2l0dGluZyBvbiBhbiBldmFwb3JhdGluZyBvdXRlciB0aWxlLCBtaWdyYXRlIGl0IGlud2FyZCBpZiBwb3NzaWJsZSFcbiAgICAgICAgICBpZiAodGlsZS5iaXRLaW5kICYmICF0aWxlLnJlY292ZXJlZCkge1xuICAgICAgICAgICAgY29uc3QgaW5uZXJPcGVuID0gdGhpcy50aWxlcy5maW5kKFxuICAgICAgICAgICAgICAodCkgPT4gdC5hY3RpdmUgJiYgdC5kaXN0RnJvbUNlbnRlciA8PSBtYXhEaXN0ICYmICF0LmJpdEtpbmQgJiYgIXRoaXMuaXNUaWxlVGFyZ2V0ZWQodC5pZCksXG4gICAgICAgICAgICApO1xuICAgICAgICAgICAgaWYgKGlubmVyT3Blbikge1xuICAgICAgICAgICAgICBpbm5lck9wZW4uYml0S2luZCA9IHRpbGUuYml0S2luZDtcbiAgICAgICAgICAgICAgaW5uZXJPcGVuLmJpdElkID0gdGlsZS5iaXRJZDtcbiAgICAgICAgICAgICAgaW5uZXJPcGVuLmltcHJpbnRlZEF0ID0gdGlsZS5pbXByaW50ZWRBdDtcbiAgICAgICAgICAgICAgaW5uZXJPcGVuLndhcm5pbmdQdWxzZSA9IDEuMDtcbiAgICAgICAgICAgICAgdGlsZS5iaXRLaW5kID0gbnVsbDtcbiAgICAgICAgICAgICAgdGlsZS5iaXRJZCA9IG51bGw7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICAgIHRpbGUuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgIH0gZWxzZSBpZiAodGlsZS5hY3RpdmUgJiYgdGlsZS5iaXRLaW5kICYmICF0aWxlLnJlY292ZXJlZCAmJiB0aWxlLmRpc3RGcm9tQ2VudGVyID4gbWF4RGlzdCAtIDAuNjUpIHtcbiAgICAgICAgICB0aWxlLndhcm5pbmdQdWxzZSA9IDEuMDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5lbWl0KCdob3Jpem9uU2hyaW5rJywgdGFyZ2V0VGllcik7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaXNUaWxlVGFyZ2V0ZWQodGlsZUlkOiBudW1iZXIpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5mYWxsaW5nQml0cy5zb21lKChmYikgPT4gZmIudGFyZ2V0VGlsZUlkID09PSB0aWxlSWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZhbGxpbmdCaXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYml0c1NjaGVkdWxlZCA+PSBUT1RBTF9CSVRTKSByZXR1cm47XG5cbiAgICAvLyBQcmVmZXIgYWN0aXZlIHRpbGVzIGNsb3NlciB0byB0aGUgY2VudGVyIGFzIHRoZSBob3Jpem9uIHNocmlua3NcbiAgICBjb25zdCBjYW5kaWRhdGVzID0gdGhpcy50aWxlcy5maWx0ZXIoXG4gICAgICAodCkgPT4gdC5hY3RpdmUgJiYgIXQuYml0S2luZCAmJiAhdGhpcy5pc1RpbGVUYXJnZXRlZCh0LmlkKSxcbiAgICApO1xuICAgIGlmIChjYW5kaWRhdGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgLy8gV2VpZ2h0IHNsaWdodGx5IHRvd2FyZCBpbm5lciB0aWxlcyBzbyBsYXRlIGJpdHMgc3RheSBpbnNpZGUgdGhlIHNocmlua2luZyBob3Jpem9uXG4gICAgY2FuZGlkYXRlcy5zb3J0KChhLCBiKSA9PiBhLmRpc3RGcm9tQ2VudGVyIC0gYi5kaXN0RnJvbUNlbnRlcik7XG4gICAgY29uc3QgcG9vbFNpemUgPSBNYXRoLm1pbihjYW5kaWRhdGVzLmxlbmd0aCwgMTIpO1xuICAgIGNvbnN0IHBpY2sgPSBjYW5kaWRhdGVzW01hdGguZmxvb3IodGhpcy5yYW5kKCkgKiBwb29sU2l6ZSldO1xuXG4gICAgLy8gQmFsYW5jZWQgZGlzdHJpYnV0aW9uIGFjcm9zcyB0aGUgNCBxdWFudHVtIGJpdCB0eXBlc1xuICAgIGNvbnN0IGtpbmQgPSBCSVRfS0lORFNbdGhpcy5iaXRzU2NoZWR1bGVkICUgQklUX0tJTkRTLmxlbmd0aF07XG4gICAgY29uc3QgYW5nbGUgPSB0aGlzLnJhbmQoKSAqIE1hdGguUEkgKiAyO1xuXG4gICAgdGhpcy5iaXRzU2NoZWR1bGVkKys7XG4gICAgdGhpcy5mYWxsaW5nQml0cy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRCaXRJZCsrLFxuICAgICAga2luZCxcbiAgICAgIHRhcmdldFRpbGVJZDogcGljay5pZCxcbiAgICAgIHN0YXJ0WDogTWF0aC5jb3MoYW5nbGUpICogMS45LCAvLyBub3JtYWxpemVkIG9mZnNldHMgZnJvbSBncmlkIGNlbnRlclxuICAgICAgc3RhcnRZOiBNYXRoLnNpbihhbmdsZSkgKiAxLjksXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIGR1cmF0aW9uOiAxLjM1LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blRoZXJtYWxQaG90b24oKTogdm9pZCB7XG4gICAgY29uc3QgYW5nbGUgPSB0aGlzLnJhbmQoKSAqIE1hdGguUEkgKiAyO1xuICAgIGNvbnN0IGRpciA9IHRoaXMucmFuZCgpID4gMC41ID8gMSA6IC0xO1xuICAgIHRoaXMucGhvdG9ucy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRQaG90b25JZCsrLFxuICAgICAgY29ycmVsYXRlZDogZmFsc2UsXG4gICAgICBiaXRLaW5kOiBudWxsLFxuICAgICAgYW5nbGUsXG4gICAgICBvcmJpdE5vcm06IDEuMDgsXG4gICAgICBhbmd1bGFyU3BlZWQ6IGRpciAqICgwLjM2ICsgdGhpcy5yYW5kKCkgKiAwLjI0KSxcbiAgICAgIHJhZGlhbFNwZWVkOiAwLjA0MixcbiAgICAgIGFnZTogMCxcbiAgICAgIG1heEFnZTogMTEuNSxcbiAgICAgIGxvZ2dlZDogZmFsc2UsXG4gICAgICBzY3JlZW5YOiAwLFxuICAgICAgc2NyZWVuWTogMCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Db3JyZWxhdGVkUGhvdG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHVucmVjb3ZlcmVkID0gdGhpcy5nZXRVbnJlY292ZXJlZEltcHJpbnRlZFRpbGVzKCk7XG4gICAgaWYgKHVucmVjb3ZlcmVkLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgLy8gUGljayBhIGJpdCBraW5kIHRoYXQgZXhpc3RzIG9uIHRoZSBncmlkIGFuZCBpc24ndCBvdmVyLXJlcHJlc2VudGVkIGFtb25nIGFjdGl2ZSBwaG90b25zXG4gICAgY29uc3QgYWN0aXZlS2luZENvdW50cyA9IG5ldyBNYXA8Qml0S2luZCwgbnVtYmVyPigpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBob3RvbnMpIHtcbiAgICAgIGlmIChwLmNvcnJlbGF0ZWQgJiYgcC5iaXRLaW5kKSB7XG4gICAgICAgIGFjdGl2ZUtpbmRDb3VudHMuc2V0KHAuYml0S2luZCwgKGFjdGl2ZUtpbmRDb3VudHMuZ2V0KHAuYml0S2luZCkgPz8gMCkgKyAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBzb3J0ZWQgPSBbLi4udW5yZWNvdmVyZWRdLnNvcnQoKGEsIGIpID0+IHtcbiAgICAgIGNvbnN0IGNhID0gYWN0aXZlS2luZENvdW50cy5nZXQoYS5iaXRLaW5kISkgPz8gMDtcbiAgICAgIGNvbnN0IGNiID0gYWN0aXZlS2luZENvdW50cy5nZXQoYi5iaXRLaW5kISkgPz8gMDtcbiAgICAgIHJldHVybiBjYSAtIGNiO1xuICAgIH0pO1xuXG4gICAgY29uc3QgY2hvc2VuVGlsZSA9IHNvcnRlZFtNYXRoLmZsb29yKHRoaXMucmFuZCgpICogTWF0aC5taW4oc29ydGVkLmxlbmd0aCwgMykpXTtcbiAgICBjb25zdCBhbmdsZSA9IHRoaXMucmFuZCgpICogTWF0aC5QSSAqIDI7XG4gICAgY29uc3QgZGlyID0gdGhpcy5yYW5kKCkgPiAwLjUgPyAxIDogLTE7XG4gICAgY29uc3Qgc3BlZWRCb29zdCA9IHRoaXMucGhhc2UgPT09ICdsYXRlJyA/IDEuMiA6IDEuMDtcblxuICAgIHRoaXMucGhvdG9ucy5wdXNoKHtcbiAgICAgIGlkOiB0aGlzLm5leHRQaG90b25JZCsrLFxuICAgICAgY29ycmVsYXRlZDogdHJ1ZSxcbiAgICAgIGJpdEtpbmQ6IGNob3NlblRpbGUuYml0S2luZCxcbiAgICAgIGFuZ2xlLFxuICAgICAgb3JiaXROb3JtOiBNYXRoLm1heCgwLjgyLCB0aGlzLmdldEhvcml6b25SYWRpdXNOb3JtKCkgKyAwLjE0KSxcbiAgICAgIGFuZ3VsYXJTcGVlZDogZGlyICogKDAuMzIgKyB0aGlzLnJhbmQoKSAqIDAuMjIpICogc3BlZWRCb29zdCxcbiAgICAgIHJhZGlhbFNwZWVkOiAwLjAzNiAqIHNwZWVkQm9vc3QsXG4gICAgICBhZ2U6IDAsXG4gICAgICBtYXhBZ2U6IHRoaXMucGhhc2UgPT09ICdsYXRlJyA/IDExLjUgOiAxMy41LFxuICAgICAgbG9nZ2VkOiBmYWxzZSxcbiAgICAgIHNjcmVlblg6IDAsXG4gICAgICBzY3JlZW5ZOiAwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGdldFVucmVjb3ZlcmVkSW1wcmludGVkVGlsZXMoKTogR3JpZFRpbGVbXSB7XG4gICAgcmV0dXJuIHRoaXMudGlsZXMuZmlsdGVyKCh0KSA9PiB0LmJpdEtpbmQgIT09IG51bGwgJiYgIXQucmVjb3ZlcmVkKTtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVQaG90b25DbGljayhcbiAgICBwaG90b25JZDogbnVtYmVyLFxuICAgIHRpbGVTY3JlZW5Qb3M/OiAodGlsZUlkOiBudW1iZXIpID0+IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSxcbiAgKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBpZHggPSB0aGlzLnBob3RvbnMuZmluZEluZGV4KChwKSA9PiBwLmlkID09PSBwaG90b25JZCk7XG4gICAgaWYgKGlkeCA9PT0gLTEpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBwaG90b24gPSB0aGlzLnBob3RvbnNbaWR4XTtcblxuICAgIC8vIEVhcmx5IFN0YWdlIHVuY29ycmVsYXRlZCB0aGVybWFsIHBob3RvbiAtPiBMb2cgaXQgaW1tZWRpYXRlbHkhXG4gICAgaWYgKCFwaG90b24uY29ycmVsYXRlZCkge1xuICAgICAgdGhpcy5waG90b25zLnNwbGljZShpZHgsIDEpO1xuICAgICAgdGhpcy5lYXJseVBob3RvbnNMb2dnZWQrKztcbiAgICAgIHRoaXMuc2NvcmUgKz0gNTA7XG4gICAgICB0aGlzLmF0dGVtcHRzKys7XG4gICAgICB0aGlzLmhpdHMrKztcbiAgICAgIHRoaXMuYWRkUmlwcGxlKHBob3Rvbi5zY3JlZW5YLCBwaG90b24uc2NyZWVuWSwgMHgwMGYwZmYsIDc4KTtcbiAgICAgIHRoaXMuYWRkQ2FsbG91dChwaG90b24uc2NyZWVuWCwgcGhvdG9uLnNjcmVlblkgLSAxMiwgJys1MCBUSEVSTUFMIExPR0dFRCcsICcjMDBmMGZmJyk7XG4gICAgICB0aGlzLnB1c2hDdXJ2ZVNhbXBsZSgpO1xuICAgICAgdGhpcy5lbWl0KCdwaG90b25Mb2dnZWQnLCBwaG90b25JZCk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgLy8gQ29ycmVsYXRlZCBwaG90b246IGlmIGEgdGlsZSBpcyBhbHJlYWR5IHNlbGVjdGVkLCBhdHRlbXB0IHRvIGxpbmshXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRUaWxlSWQgIT09IG51bGwpIHtcbiAgICAgIHJldHVybiB0aGlzLmF0dGVtcHRMaW5rKHBob3Rvbi5pZCwgdGhpcy5zZWxlY3RlZFRpbGVJZCwgdGlsZVNjcmVlblBvcyk7XG4gICAgfVxuXG4gICAgLy8gT3RoZXJ3aXNlIHNlbGVjdCAob3IgdG9nZ2xlIG9mZikgdGhpcyBjb3JyZWxhdGVkIHBob3RvblxuICAgIHRoaXMuc2VsZWN0ZWRQaG90b25JZCA9IHRoaXMuc2VsZWN0ZWRQaG90b25JZCA9PT0gcGhvdG9uLmlkID8gbnVsbCA6IHBob3Rvbi5pZDtcbiAgICB0aGlzLmVtaXQoJ3Bob3RvbkxvZ2dlZCcsIHBob3RvbklkKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGhhbmRsZVRpbGVDbGljayhcbiAgICB0aWxlSWQ6IG51bWJlcixcbiAgICB0aWxlU2NyZWVuUG9zPzogKHRpbGVJZDogbnVtYmVyKSA9PiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0sXG4gICk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgdGlsZSA9IHRoaXMudGlsZXNbdGlsZUlkXTtcbiAgICBpZiAoIXRpbGUgfHwgIXRpbGUuYml0S2luZCB8fCB0aWxlLnJlY292ZXJlZCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgLy8gQmVmb3JlIFBhZ2UgVGltZSwgZXhwbGFpbiBnZW50bHkgdGhhdCBiaXRzIGNhbiBvbmx5IGJlIGRlY29kZWQgYWZ0ZXIgUGFnZSBUaW1lXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdlYXJseScpIHtcbiAgICAgIGNvbnN0IHBvcyA9IHRpbGVTY3JlZW5Qb3M/Lih0aWxlSWQpID8/IHsgeDogMCwgeTogMCB9O1xuICAgICAgdGhpcy5hZGRDYWxsb3V0KHBvcy54LCBwb3MueSAtIDE0LCAnTE9DS0VEIFVOVElMIFBBR0UgVElNRScsICcjZmZiNzAzJyk7XG4gICAgICB0aGlzLmVtaXQoJ21pc21hdGNoJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gSWYgYSBjb3JyZWxhdGVkIHBob3RvbiBpcyBzZWxlY3RlZCwgYXR0ZW1wdCB0byBsaW5rIVxuICAgIGlmICh0aGlzLnNlbGVjdGVkUGhvdG9uSWQgIT09IG51bGwpIHtcbiAgICAgIHJldHVybiB0aGlzLmF0dGVtcHRMaW5rKHRoaXMuc2VsZWN0ZWRQaG90b25JZCwgdGlsZUlkLCB0aWxlU2NyZWVuUG9zKTtcbiAgICB9XG5cbiAgICAvLyBPdGhlcndpc2Ugc2VsZWN0IChvciB0b2dnbGUpIHRoaXMgaW1wcmludGVkIGJpdCB0aWxlXG4gICAgdGhpcy5zZWxlY3RlZFRpbGVJZCA9IHRoaXMuc2VsZWN0ZWRUaWxlSWQgPT09IHRpbGVJZCA/IG51bGwgOiB0aWxlSWQ7XG4gICAgdGhpcy5lbWl0KCdwaG90b25Mb2dnZWQnLCB0aWxlSWQpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIGF0dGVtcHRMaW5rKFxuICAgIHBob3RvbklkOiBudW1iZXIsXG4gICAgdGlsZUlkOiBudW1iZXIsXG4gICAgdGlsZVNjcmVlblBvcz86ICh0aWxlSWQ6IG51bWJlcikgPT4geyB4OiBudW1iZXI7IHk6IG51bWJlciB9LFxuICApOiBib29sZWFuIHtcbiAgICBjb25zdCBwSWR4ID0gdGhpcy5waG90b25zLmZpbmRJbmRleCgocCkgPT4gcC5pZCA9PT0gcGhvdG9uSWQpO1xuICAgIGNvbnN0IHRpbGUgPSB0aGlzLnRpbGVzW3RpbGVJZF07XG4gICAgaWYgKHBJZHggPT09IC0xIHx8ICF0aWxlIHx8ICF0aWxlLmJpdEtpbmQgfHwgdGlsZS5yZWNvdmVyZWQpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRQaG90b25JZCA9IG51bGw7XG4gICAgICB0aGlzLnNlbGVjdGVkVGlsZUlkID0gbnVsbDtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBjb25zdCBwaG90b24gPSB0aGlzLnBob3RvbnNbcElkeF07XG4gICAgY29uc3QgdFBvcyA9IHRpbGVTY3JlZW5Qb3M/Lih0aWxlSWQpID8/IHsgeDogcGhvdG9uLnNjcmVlblgsIHk6IHBob3Rvbi5zY3JlZW5ZIH07XG4gICAgdGhpcy5hdHRlbXB0cysrO1xuXG4gICAgaWYgKHBob3Rvbi5jb3JyZWxhdGVkICYmIHBob3Rvbi5iaXRLaW5kID09PSB0aWxlLmJpdEtpbmQpIHtcbiAgICAgIC8vIFN1Y2Nlc3NmdWwgY29ycmVsYXRpb24gbWF0Y2ghXG4gICAgICBjb25zdCBraW5kID0gdGlsZS5iaXRLaW5kO1xuICAgICAgY29uc3QgbWV0YSA9IEJJVF9NRVRBREFUQVtraW5kXTtcblxuICAgICAgdGlsZS5yZWNvdmVyZWQgPSB0cnVlO1xuICAgICAgdGlsZS5yZWNvdmVyZWRBdCA9IHRoaXMuZWxhcHNlZEFjdGl2ZVM7XG4gICAgICB0aWxlLnB1bHNlRW5lcmd5ID0gMS4wO1xuICAgICAgdGhpcy5waG90b25zLnNwbGljZShwSWR4LCAxKTtcbiAgICAgIHRoaXMuc2VsZWN0ZWRQaG90b25JZCA9IG51bGw7XG4gICAgICB0aGlzLnNlbGVjdGVkVGlsZUlkID0gbnVsbDtcblxuICAgICAgdGhpcy5iaXRzUmVjb3ZlcmVkKys7XG4gICAgICB0aGlzLmhpdHMrKztcbiAgICAgIHRoaXMuc3RyZWFrKys7XG4gICAgICBjb25zdCBnYWluZWQgPSAxNTAgKyBNYXRoLm1pbigxNTAsICh0aGlzLnN0cmVhayAtIDEpICogMjUpO1xuICAgICAgdGhpcy5zY29yZSArPSBnYWluZWQ7XG5cbiAgICAgIC8vIEVuZXJneSBiZWFtICsgc3dlZXBpbmcgaG9sb2dyYXBoaWMgZ3JpZCBwdWxzZSByaXBwbGUhXG4gICAgICB0aGlzLmJlYW1zLnB1c2goe1xuICAgICAgICB4MTogcGhvdG9uLnNjcmVlblgsXG4gICAgICAgIHkxOiBwaG90b24uc2NyZWVuWSxcbiAgICAgICAgeDI6IHRQb3MueCxcbiAgICAgICAgeTI6IHRQb3MueSxcbiAgICAgICAgY29sb3JOdW06IG1ldGEuY29sb3JOdW0sXG4gICAgICAgIGxpZmU6IDAuNDgsXG4gICAgICAgIG1heExpZmU6IDAuNDgsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYWRkUmlwcGxlKHRQb3MueCwgdFBvcy55LCBtZXRhLmNvbG9yTnVtLCAyMjApO1xuICAgICAgdGhpcy5hZGRSaXBwbGUodFBvcy54LCB0UG9zLnksIDB4MDBmMGZmLCAxNTApO1xuICAgICAgdGhpcy5hZGRDYWxsb3V0KHRQb3MueCwgdFBvcy55IC0gMTgsIGArJHtnYWluZWR9IEJJVCBSRUNPVkVSRUQhYCwgbWV0YS5jb2xvckhleCk7XG5cbiAgICAgIC8vIFdhdmUgcHVsc2UgYWNyb3NzIG5laWdoYm9yaW5nIGdyaWQgdGlsZXNcbiAgICAgIGZvciAoY29uc3Qgb3RoZXIgb2YgdGhpcy50aWxlcykge1xuICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChvdGhlci5yb3cgLSB0aWxlLnJvdywgb3RoZXIuY29sIC0gdGlsZS5jb2wpO1xuICAgICAgICBpZiAoZCA8PSAyLjIpIHtcbiAgICAgICAgICBvdGhlci5wdWxzZUVuZXJneSA9IE1hdGgubWF4KG90aGVyLnB1bHNlRW5lcmd5LCAwLjg1IC0gZCAqIDAuMjUpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMucHVzaEN1cnZlU2FtcGxlKCk7XG4gICAgICB0aGlzLmVtaXQoJ2JpdExpbmtlZCcsIHRpbGUuaWQsIGtpbmQsIHRoaXMuc3RyZWFrKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG5cbiAgICAgIGlmICh0aGlzLmJpdHNSZWNvdmVyZWQgPj0gVE9UQUxfQklUUykge1xuICAgICAgICB0aGlzLmZpbmlzaFNpbXVsYXRpb24odHJ1ZSk7XG4gICAgICB9XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTWlzbWF0Y2hcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuc2VsZWN0ZWRQaG90b25JZCA9IG51bGw7XG4gICAgICB0aGlzLnNlbGVjdGVkVGlsZUlkID0gbnVsbDtcbiAgICAgIHRoaXMuYWRkQ2FsbG91dCh0UG9zLngsIHRQb3MueSAtIDE2LCAnQ09SUkVMQVRJT04gTUlTTUFUQ0gnLCAnI2ZmNGQ2ZCcpO1xuICAgICAgdGhpcy5lbWl0KCdtaXNtYXRjaCcpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYWRkUmlwcGxlKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvck51bTogbnVtYmVyLCBtYXhSYWRpdXM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucmlwcGxlcy5wdXNoKHsgeCwgeSwgY29sb3JOdW0sIHJhZGl1czogMTAsIG1heFJhZGl1cywgYWxwaGE6IDEgfSk7XG4gIH1cblxuICBwdWJsaWMgYWRkQ2FsbG91dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvckhleDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsb3V0cy5wdXNoKHsgeCwgeSwgdGV4dCwgY29sb3JIZXgsIGxpZmU6IDEuMTUsIG1heExpZmU6IDEuMTUgfSk7XG4gIH1cblxuICBwcml2YXRlIHB1c2hDdXJ2ZVNhbXBsZSgpOiB2b2lkIHtcbiAgICBjb25zdCB0ID0gdGhpcy5ldmFwb3JhdGlvblQ7XG4gICAgdGhpcy5jdXJ2ZVNhbXBsZXMucHVzaCh7XG4gICAgICB0LFxuICAgICAgY2xhc3NpY2FsUzogdGhpcy5jb21wdXRlQ2xhc3NpY2FsRW50cm9weSh0KSxcbiAgICAgIGlkZWFsUzogdGhpcy5jb21wdXRlSWRlYWxQYWdlRW50cm9weSh0KSxcbiAgICAgIHBsYXllclM6IHRoaXMuY29tcHV0ZUN1cnJlbnRQbGF5ZXJFbnRyb3B5KCksXG4gICAgfSk7XG4gICAgaWYgKHRoaXMuY3VydmVTYW1wbGVzLmxlbmd0aCA+IDI2MCkge1xuICAgICAgdGhpcy5jdXJ2ZVNhbXBsZXMuc2hpZnQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFNpbXVsYXRpb24odmljdG9yeTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykgcmV0dXJuO1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnZpY3RvcnkgPSB2aWN0b3J5O1xuICAgIHRoaXMuc2VsZWN0ZWRQaG90b25JZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFRpbGVJZCA9IG51bGw7XG4gICAgaWYgKHZpY3RvcnkgJiYgdGhpcy5iaXRzUmVjb3ZlcmVkID49IFRPVEFMX0JJVFMpIHtcbiAgICAgIC8vIEJvbnVzIGZvciBmdWxsIDE2LzE2IHJlY292ZXJ5XG4gICAgICB0aGlzLnNjb3JlICs9IDUwMDtcbiAgICB9XG4gICAgdGhpcy5wdXNoQ3VydmVTYW1wbGUoKTtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5nZXRTbmFwc2hvdCgpO1xuICAgIHRoaXMuZW1pdCgnc2ltRmluaXNoZWQnLCBzbmFwKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IFNpbVNuYXBzaG90IHtcbiAgICBjb25zdCBhY2N1cmFjeSA9IHRoaXMuYXR0ZW1wdHMgPT09IDAgPyAxMDAgOiBNYXRoLnJvdW5kKCh0aGlzLmhpdHMgLyB0aGlzLmF0dGVtcHRzKSAqIDEwMCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIGV2YXBvcmF0aW9uVDogdGhpcy5ldmFwb3JhdGlvblQsXG4gICAgICBob3Jpem9uUmFkaXVzTm9ybTogdGhpcy5nZXRIb3Jpem9uUmFkaXVzTm9ybSgpLFxuICAgICAgdG90YWxCaXRzOiBUT1RBTF9CSVRTLFxuICAgICAgYml0c0ltcHJpbnRlZDogdGhpcy5iaXRzSW1wcmludGVkLFxuICAgICAgYml0c1JlY292ZXJlZDogdGhpcy5iaXRzUmVjb3ZlcmVkLFxuICAgICAgZWFybHlQaG90b25zTG9nZ2VkOiB0aGlzLmVhcmx5UGhvdG9uc0xvZ2dlZCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGF0dGVtcHRzOiB0aGlzLmF0dGVtcHRzLFxuICAgICAgaGl0czogdGhpcy5oaXRzLFxuICAgICAgYWNjdXJhY3ksXG4gICAgICBjdXJyZW50RW50cm9weTogdGhpcy5jb21wdXRlQ3VycmVudFBsYXllckVudHJvcHkoKSxcbiAgICAgIGNsYXNzaWNhbEVudHJvcHk6IHRoaXMuY29tcHV0ZUNsYXNzaWNhbEVudHJvcHkodGhpcy5ldmFwb3JhdGlvblQpLFxuICAgICAgc2VsZWN0ZWRQaG90b25JZDogdGhpcy5zZWxlY3RlZFBob3RvbklkLFxuICAgICAgc2VsZWN0ZWRUaWxlSWQ6IHRoaXMuc2VsZWN0ZWRUaWxlSWQsXG4gICAgICB2aWN0b3J5OiB0aGlzLnZpY3RvcnksXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZW1pdFN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZW1pdCgnc3RhdGVDaGFuZ2UnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgQXVkaW9Db250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM2LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdob2xvZ3JhcGhpY19ob3Jpem9uX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vY29zbWljX2JnbS5tcDMnLFxuICAgICAgbGluazogJ2Fzc2V0cy9hdWRpby9zZnhfbGluay53YXYnLFxuICAgICAgaW1wcmludDogJ2Fzc2V0cy9hdWRpby9zZnhfaW1wcmludC53YXYnLFxuICAgICAgcGhvdG9uOiAnYXNzZXRzL2F1ZGlvL3NmeF9waG90b24ud2F2JyxcbiAgICAgIHNocmluazogJ2Fzc2V0cy9hdWRpby9zZnhfc2hyaW5rLndhdicsXG4gICAgICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgICAgIHBoYXNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9waGFzZS53YXYnLFxuICAgICAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby9zZnhfdmljdG9yeS53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgfSk7XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogOTAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHBsYXlMaW5rKHN0cmVhayA9IDEpOiB2b2lkIHtcbiAgICBjb25zdCByYXRlID0gTWF0aC5taW4oMS4yOCwgMS4wICsgKHN0cmVhayAtIDEpICogMC4wNSk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdsaW5rJywgeyB2b2x1bWU6IDAuNzgsIHJhdGUgfSk7XG4gIH1cblxuICBwbGF5SW1wcmludCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2ltcHJpbnQnLCB7IHZvbHVtZTogMC40Miwgaml0dGVyOiAwLjA4IH0pO1xuICB9XG5cbiAgcGxheVBob3RvbigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Bob3RvbicsIHsgdm9sdW1lOiAwLjU2LCBqaXR0ZXI6IDAuMDYgfSk7XG4gIH1cblxuICBwbGF5U2hyaW5rKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2hyaW5rJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gIH1cblxuICBwbGF5RXJyb3IoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdlcnJvcicsIHsgdm9sdW1lOiAwLjYgfSk7XG4gIH1cblxuICBwbGF5UGhhc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwaGFzZScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICB9XG5cbiAgcGxheVZpY3RvcnkoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd2aWN0b3J5JywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgR0xPU1NBUllfRU5UUklFUyxcbiAgUEhBU0VfUE9QVVBTLFxuICBUVVRPUklBTF9TVEVQUyxcbn0gZnJvbSAnLi4vZGF0YS9lZHVjYXRpb24nO1xuaW1wb3J0IHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBIb3Jpem9uU2ltdWxhdGlvbiwgV0lOX01JTl9CSVRTIH0gZnJvbSAnLi4vc3lzdGVtcy9zaW11bGF0aW9uJztcbmltcG9ydCB7IFNpbVBoYXNlLCBTaW1TbmFwc2hvdCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIE92ZXJsYXlDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBzaW06IEhvcml6b25TaW11bGF0aW9uO1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb0NvbnRyb2xsZXI7XG4gIHByaXZhdGUgaXNUb3VjaDogYm9vbGVhbjtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdG9wSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1odWQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBoaW50U3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC1zdHJpcCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcGhhc2VQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLXBpbGwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwaGFzZUxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLWxhYmVsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYml0c0NvdW50ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYml0cy1jb3VudGVyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NvcmVDb3VudGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Njb3JlLWNvdW50ZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhY2N1cmFjeUNvdW50ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWNjdXJhY3ktY291bnRlcicpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0b3JpYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdHV0b3JpYWxDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWNhcmQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXBCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1zdGVwLWJhZGdlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1ib2R5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0b3JpYWxOZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXRvcmlhbC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVHV0b3JpYWxTa2lwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXRvcmlhbC1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBwaGFzZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLW1vZGFsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGhhc2VNb2RhbEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaGFzZS1tb2RhbC1raWNrZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwaGFzZU1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhhc2UtbW9kYWwtdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwaGFzZU1vZGFsQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaGFzZS1tb2RhbC1ib2R5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGhhc2VNb2RhbENhbGxvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhhc2UtbW9kYWwtY2FsbG91dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blBoYXNlQ29udGludWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBoYXNlLWNvbnRpbnVlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1tb2RhbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1raWNrZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktYm9keScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlCaXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktYml0cycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlFbnRyb3B5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktZW50cm9weScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlBY2N1cmFjeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWFjY3VyYWN5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGFrZWF3YXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10YWtlYXdheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN1bW1hcnlHbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VtbWFyeS1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGdsb3NzYXJ5QmFja2Ryb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktYmFja2Ryb3AnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5Q2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXBJZHggPSAtMTtcbiAgcHJpdmF0ZSBoYXNTZWVuVHV0b3JpYWwgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYXVzZVJlYXNvbnM6IFNldDxzdHJpbmc+ID0gbmV3IFNldCgpO1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogSG9yaXpvblNpbXVsYXRpb24sIGF1ZGlvOiBBdWRpb0NvbnRyb2xsZXIpIHtcbiAgICB0aGlzLnNpbSA9IHNpbTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5pc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKT8ubWF0Y2hlcyA/PyBmYWxzZTtcblxuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gIH1cblxuICBwdWJsaWMgbWFya1NjZW5lUmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSAnU3RhcnQgU2ltdWxhdGlvbic7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBHTE9TU0FSWV9FTlRSSUVTKSB7XG4gICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpdGVtLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtlbnRyeS50ZXJtfTwvZGl2PjxwIGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtlbnRyeS5kZWZpbml0aW9ufTwvcD5gO1xuICAgICAgdGhpcy5nbG9zc2FyeUxpc3QuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZGRQYXVzZVJlYXNvbihyZWFzb246IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMucGF1c2VSZWFzb25zLmFkZChyZWFzb24pO1xuICAgIHRoaXMuc2ltLnBhdXNlZCA9IHRoaXMucGF1c2VSZWFzb25zLnNpemUgPiAwO1xuICB9XG5cbiAgcHJpdmF0ZSByZW1vdmVQYXVzZVJlYXNvbihyZWFzb246IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMucGF1c2VSZWFzb25zLmRlbGV0ZShyZWFzb24pO1xuICAgIHRoaXMuc2ltLnBhdXNlZCA9IHRoaXMucGF1c2VSZWFzb25zLnNpemUgPiAwO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zdGFydFNpbXVsYXRpb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuR2xvc3NhcnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnlDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZ2xvc3NhcnlCYWNrZHJvcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMuZ2xvc3NhcnlCYWNrZHJvcCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHV0b3JpYWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHV0b3JpYWxOZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blR1dG9yaWFsU2tpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlVHV0b3JpYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGhhc2VDb250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnBoYXNlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJlbW92ZVBhdXNlUmVhc29uKCdwaGFzZV9wb3B1cCcpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdW1tYXJ5R2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuR2xvc3NhcnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMucGF1c2VSZWFzb25zLmNsZWFyKCk7XG4gICAgICB0aGlzLnNpbS5zdGFydE5ld1J1bigpO1xuICAgICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmhpbnRTdHJpcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKCF0aGlzLmdsb3NzYXJ5QmFja2Ryb3AuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIHRoaXMuY2xvc2VHbG9zc2FyeSgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwSWR4ID49IDApIHtcbiAgICAgICAgICB0aGlzLmNsb3NlVHV0b3JpYWwoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNpbS5zZWxlY3RlZFBob3RvbklkID0gbnVsbDtcbiAgICAgICAgICB0aGlzLnNpbS5zZWxlY3RlZFRpbGVJZCA9IG51bGw7XG4gICAgICAgICAgdGhpcy5zaW0uZW1pdFN0YXRlKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdnJyB8fCBlLmtleSA9PT0gJ0cnKSB7XG4gICAgICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICd0aXRsZScpIHtcbiAgICAgICAgICBpZiAodGhpcy5nbG9zc2FyeUJhY2tkcm9wLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgICAgICAgZWxzZSB0aGlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBTdWJzY3JpYmUgdG8gc2ltdWxhdGlvbiBldmVudHNcbiAgICB0aGlzLnNpbS5vbignc3RhdGVDaGFuZ2UnLCAoc25hcCkgPT4gdGhpcy5zeW5jSHVkKHNuYXApKTtcbiAgICB0aGlzLnNpbS5vbignYml0SW1wcmludGVkJywgKCkgPT4gdGhpcy5hdWRpby5wbGF5SW1wcmludCgpKTtcbiAgICB0aGlzLnNpbS5vbigncGhvdG9uTG9nZ2VkJywgKCkgPT4gdGhpcy5hdWRpby5wbGF5UGhvdG9uKCkpO1xuICAgIHRoaXMuc2ltLm9uKCdiaXRMaW5rZWQnLCAoX3RpZCwgX2tpbmQsIHN0cmVhaykgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5TGluayhzdHJlYWspO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNSk7XG4gICAgfSk7XG4gICAgdGhpcy5zaW0ub24oJ21pc21hdGNoJywgKCkgPT4gdGhpcy5hdWRpby5wbGF5RXJyb3IoKSk7XG4gICAgdGhpcy5zaW0ub24oJ2hvcml6b25TaHJpbmsnLCAoKSA9PiB0aGlzLmF1ZGlvLnBsYXlTaHJpbmsoKSk7XG4gICAgdGhpcy5zaW0ub24oJ3BoYXNlUmVhY2hlZCcsIChwaGFzZSkgPT4gdGhpcy5zaG93UGhhc2VQb3B1cChwaGFzZSkpO1xuICAgIHRoaXMuc2ltLm9uKCdzaW1GaW5pc2hlZCcsIChzbmFwKSA9PiB0aGlzLnNob3dTdW1tYXJ5KHNuYXApKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNpbXVsYXRpb24oKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5oaW50U3RyaXAuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5wYXVzZVJlYXNvbnMuY2xlYXIoKTtcbiAgICB0aGlzLnNpbS5zdGFydE5ld1J1bigpO1xuXG4gICAgaWYgKCF0aGlzLmhhc1NlZW5UdXRvcmlhbCkge1xuICAgICAgdGhpcy5oYXNTZWVuVHV0b3JpYWwgPSB0cnVlO1xuICAgICAgdGhpcy5vcGVuVHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9wZW5UdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcElkeCA9IDA7XG4gICAgdGhpcy5hZGRQYXVzZVJlYXNvbigndHV0b3JpYWwnKTtcbiAgICB0aGlzLnJlbmRlclR1dG9yaWFsU3RlcCgpO1xuICAgIHRoaXMudHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBJZHgrKztcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXBJZHggPj0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmNsb3NlVHV0b3JpYWwoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJUdXRvcmlhbFN0ZXAoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsU3RlcCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBJZHhdO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwQmFkZ2UudGV4dENvbnRlbnQgPSBgU3RlcCAke3RoaXMudHV0b3JpYWxTdGVwSWR4ICsgMX0gb2YgJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICB0aGlzLnR1dG9yaWFsVGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgIHRoaXMudHV0b3JpYWxCb2R5LnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoID8gc3RlcC5ib2R5VG91Y2ggOiBzdGVwLmJvZHlEZXNrdG9wO1xuICAgIHRoaXMuYnRuVHV0b3JpYWxOZXh0LnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSWR4ID09PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxID8gJ1N0YXJ0IExhYicgOiAnTmV4dCc7XG4gICAgdGhpcy5zaW0udHV0b3JpYWxIaWdobGlnaHQgPSBzdGVwLmhpZ2hsaWdodDtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcElkeCA9IC0xO1xuICAgIHRoaXMuc2ltLnR1dG9yaWFsSGlnaGxpZ2h0ID0gbnVsbDtcbiAgICB0aGlzLnR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlbW92ZVBhdXNlUmVhc29uKCd0dXRvcmlhbCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93UGhhc2VQb3B1cChwaGFzZTogRXhjbHVkZTxTaW1QaGFzZSwgJ2Vhcmx5Jz4pOiB2b2lkIHtcbiAgICBjb25zdCBjb250ZW50ID0gUEhBU0VfUE9QVVBTW3BoYXNlXTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQaGFzZSgpO1xuICAgIHRoaXMuYWRkUGF1c2VSZWFzb24oJ3BoYXNlX3BvcHVwJyk7XG4gICAgdGhpcy5waGFzZU1vZGFsS2lja2VyLnRleHRDb250ZW50ID0gY29udGVudC5raWNrZXI7XG4gICAgdGhpcy5waGFzZU1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSBjb250ZW50LnRpdGxlO1xuICAgIHRoaXMucGhhc2VNb2RhbEJvZHkudGV4dENvbnRlbnQgPSBjb250ZW50LmJvZHk7XG4gICAgdGhpcy5waGFzZU1vZGFsQ2FsbG91dC50ZXh0Q29udGVudCA9IGNvbnRlbnQuY2FsbG91dDtcbiAgICB0aGlzLnBoYXNlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmFkZFBhdXNlUmVhc29uKCdnbG9zc2FyeScpO1xuICAgIHRoaXMuZ2xvc3NhcnlCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5QmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZW1vdmVQYXVzZVJlYXNvbignZ2xvc3NhcnknKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1N1bW1hcnkoc25hcDogU2ltU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50dXRvcmlhbENhcmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zaW0udHV0b3JpYWxIaWdobGlnaHQgPSBudWxsO1xuXG4gICAgaWYgKHNuYXAudmljdG9yeSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VmljdG9yeSgpO1xuICAgICAgdGhpcy5zdW1tYXJ5S2lja2VyLnRleHRDb250ZW50ID0gJ1F1YW50dW0gSW5mb3JtYXRpb24gUHJlc2VydmVkISc7XG4gICAgICB0aGlzLnN1bW1hcnlUaXRsZS50ZXh0Q29udGVudCA9ICdQYWdlIEN1cnZlIFZlcmlmaWVkJztcbiAgICAgIHRoaXMuc3VtbWFyeUJvZHkudGV4dENvbnRlbnQgPVxuICAgICAgICAnT3V0c3RhbmRpbmcgY29zbW9sb2d5ISBCeSBsaW5raW5nIGxhdGUtc3RhZ2UgSGF3a2luZyBwaG90b25zIHRvIHRoZSBiaXRzIGltcHJpbnRlZCBvbiB0aGUgc2hyaW5raW5nIDJEIGV2ZW50IGhvcml6b24sIHlvdSBwcm92ZWQgdGhhdCBxdWFudHVtIGluZm9ybWF0aW9uIGVzY2FwZWQgcmF0aGVyIHRoYW4gdmFuaXNoaW5nIGZvcmV2ZXIuJztcbiAgICAgIHRoaXMuc3VtbWFyeVRha2Vhd2F5LnRleHRDb250ZW50ID1cbiAgICAgICAgJ0tleSBUYWtlYXdheTogSW5zdGVhZCBvZiByaXNpbmcgZm9yZXZlciBsaWtlIGNsYXNzaWNhbCBwaHlzaWNzIHByZWRpY3RlZCwgeW91ciBFbnRhbmdsZW1lbnQgRW50cm9weSBwZWFrZWQgYXQgUGFnZSBUaW1lIGFuZCBmZWxsIGJhY2sgZG93blx1MjAxNG1hdGNoaW5nIHRoZSBIb2xvZ3JhcGhpYyBQcmluY2lwbGUgYW5kIERvbiBQYWdlXHUyMDE5cyBxdWFudHVtIGN1cnZlISc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNocmluaygpO1xuICAgICAgdGhpcy5zdW1tYXJ5S2lja2VyLnRleHRDb250ZW50ID0gJ0V2YXBvcmF0aW9uIENvbXBsZXRlIFx1MjAyMiBSZXNpZHVhbCBFbnRyb3B5JztcbiAgICAgIHRoaXMuc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID0gJ0hvcml6b24gRmFkZWQgQmVmb3JlIEZ1bGwgUmVjb3ZlcnknO1xuICAgICAgdGhpcy5zdW1tYXJ5Qm9keS50ZXh0Q29udGVudCA9IGBUaGUgYmxhY2sgaG9sZSBmaW5pc2hlZCBldmFwb3JhdGluZyB3aXRoICR7c25hcC5iaXRzUmVjb3ZlcmVkfSBvZiAke3NuYXAudG90YWxCaXRzfSBiaXRzIGRlY29kZWQgKGdvYWw6ICR7V0lOX01JTl9CSVRTfSsgYml0cykuIEJlY2F1c2UgdGhlIHNocmlua2luZyBob3Jpem9uIGZhZGVkIGJlZm9yZSBlbm91Z2ggY29ycmVsYXRpb25zIHdlcmUgbWF0Y2hlZCwgZW50cm9weSByZW1haW5lZCB1bnJlY292ZXJlZC5gO1xuICAgICAgdGhpcy5zdW1tYXJ5VGFrZWF3YXkudGV4dENvbnRlbnQgPVxuICAgICAgICAnVGlwOiBBcyBzb29uIGFzIFBhZ2UgVGltZSBoaXRzLCB3YXRjaCBmb3IgY29sb3ItYW5kLXN5bWJvbC1jb2RlZCBIYXdraW5nIHBob3RvbnMgKFx1MjE5MSwgXHUyMTkzLCArLCBcdTIyMTIpIGFyb3VuZCB0aGUgcmltIGFuZCBxdWlja2x5IHBhaXIgZWFjaCBvbmUgd2l0aCBpdHMgbWF0Y2hpbmcgaW1wcmludGVkIHRpbGUgb24gdGhlIDJEIGdyaWQhJztcbiAgICB9XG5cbiAgICB0aGlzLnN1bW1hcnlCaXRzLnRleHRDb250ZW50ID0gYCR7c25hcC5iaXRzUmVjb3ZlcmVkfSAvICR7c25hcC50b3RhbEJpdHN9YDtcbiAgICB0aGlzLnN1bW1hcnlFbnRyb3B5LnRleHRDb250ZW50ID0gc25hcC5jdXJyZW50RW50cm9weS50b0ZpeGVkKDIpO1xuICAgIHRoaXMuc3VtbWFyeUFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7c25hcC5hY2N1cmFjeX0lYDtcbiAgICB0aGlzLnN1bW1hcnlTY29yZS50ZXh0Q29udGVudCA9IGAke3NuYXAuc2NvcmV9YDtcbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZChzbmFwOiBTaW1TbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMuYml0c0NvdW50ZXIudGV4dENvbnRlbnQgPSBgJHtzbmFwLmJpdHNSZWNvdmVyZWR9IC8gJHtzbmFwLnRvdGFsQml0c30gYml0c2A7XG4gICAgdGhpcy5zY29yZUNvdW50ZXIudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNjb3JlfWA7XG4gICAgdGhpcy5hY2N1cmFjeUNvdW50ZXIudGV4dENvbnRlbnQgPSBgJHtzbmFwLmFjY3VyYWN5fSVgO1xuXG4gICAgdGhpcy5waGFzZVBpbGwuY2xhc3NOYW1lID0gYHBoYXNlLXBpbGwgcGhhc2UtJHtzbmFwLnBoYXNlfWA7XG4gICAgY29uc3QgYWN0aW9uV29yZCA9IHRoaXMuaXNUb3VjaCA/ICdUYXAnIDogJ0NsaWNrJztcblxuICAgIGlmIChzbmFwLnBoYXNlID09PSAnZWFybHknKSB7XG4gICAgICB0aGlzLnBoYXNlTGFiZWwudGV4dENvbnRlbnQgPSAnRWFybHkgRXZhcG9yYXRpb24nO1xuICAgICAgdGhpcy5oaW50U3RyaXAudGV4dENvbnRlbnQgPSBgRWFybHkgU3RhZ2U6ICR7YWN0aW9uV29yZH0gcmFuZG9tICg/KSBIYXdraW5nIHBob3RvbnMgdG8gbG9nIHJpc2luZyBlbnRyb3B5IHdoaWxlIGJpdHMgaW1wcmludCBvbiB0aGUgMkQgaG9yaXpvbi5gO1xuICAgIH0gZWxzZSBpZiAoc25hcC5waGFzZSA9PT0gJ3BhZ2VfdGltZScpIHtcbiAgICAgIHRoaXMucGhhc2VMYWJlbC50ZXh0Q29udGVudCA9ICdQYWdlIFRpbWUnO1xuICAgICAgdGhpcy5oaW50U3RyaXAudGV4dENvbnRlbnQgPVxuICAgICAgICBzbmFwLnNlbGVjdGVkUGhvdG9uSWQgIT09IG51bGxcbiAgICAgICAgICA/IGBQaG90b24gc2VsZWN0ZWQhIE5vdyAke2FjdGlvbldvcmQudG9Mb3dlckNhc2UoKX0gaXRzIG1hdGNoaW5nIHN5bWJvbCBiaXQgb24gdGhlIDJEIGdyaWQuYFxuICAgICAgICAgIDogYFBhZ2UgVGltZSEgJHthY3Rpb25Xb3JkfSBhIGNvcnJlbGF0ZWQgSGF3a2luZyBwaG90b24gKFx1MjE5MSBcdTIxOTMgKyBcdTIyMTIpLCB0aGVuIGl0cyBtYXRjaGluZyBpbXByaW50ZWQgYml0IG9uIHRoZSBncmlkIWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGhhc2VMYWJlbC50ZXh0Q29udGVudCA9ICdMYXRlIEV2YXBvcmF0aW9uJztcbiAgICAgIHRoaXMuaGludFN0cmlwLnRleHRDb250ZW50ID1cbiAgICAgICAgc25hcC5zZWxlY3RlZFBob3RvbklkICE9PSBudWxsXG4gICAgICAgICAgPyBgTGluayBhY3RpdmUhICR7YWN0aW9uV29yZH0gdGhlIG1hdGNoaW5nIGltcHJpbnRlZCBiaXQgYmVmb3JlIHRoZSBob3Jpem9uIHNocmlua3MhYFxuICAgICAgICAgIDogYExhdGUgU3RhZ2U6IEhvcml6b24gc2hyaW5raW5nISBSYXBpZGx5IGxpbmsgY29ycmVsYXRlZCBwaG90b25zIHRvIG1hdGNoaW5nIGdyaWQgYml0cyB0byBkcml2ZSBlbnRyb3B5IHRvIHplcm8hYDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVMYWJlbCgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdTb3VuZDogT2ZmJyA6ICdTb3VuZDogT24nO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FBVyxTQUFTLElBQUksR0FDOUMsTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRyxTQUFRLFFBQVEsR0FBRyxJQUFJLFVBQVUsUUFBUTtBQUFBLGlCQUMzRCxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUUsR0FBSSxTQUFRLFFBQVEsR0FBRyxFQUFFLEtBQUssUUFBUTtBQUFBLFlBQ2hFLFNBQVEsUUFBUSxHQUFHLElBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxHQUFHLFFBQVE7QUFFM0QsZUFBTztBQUFBLE1BQ1Q7QUFTQSxlQUFTLFdBQVcsU0FBUyxLQUFLO0FBQ2hDLFlBQUksRUFBRSxRQUFRLGlCQUFpQixFQUFHLFNBQVEsVUFBVSxJQUFJLE9BQU87QUFBQSxZQUMxRCxRQUFPLFFBQVEsUUFBUSxHQUFHO0FBQUEsTUFDakM7QUFTQSxlQUFTQSxnQkFBZTtBQUN0QixhQUFLLFVBQVUsSUFBSSxPQUFPO0FBQzFCLGFBQUssZUFBZTtBQUFBLE1BQ3RCO0FBU0EsTUFBQUEsY0FBYSxVQUFVLGFBQWEsU0FBUyxhQUFhO0FBQ3hELFlBQUksUUFBUSxDQUFDLEdBQ1QsUUFDQTtBQUVKLFlBQUksS0FBSyxpQkFBaUIsRUFBRyxRQUFPO0FBRXBDLGFBQUssUUFBUyxTQUFTLEtBQUssU0FBVTtBQUNwQyxjQUFJLElBQUksS0FBSyxRQUFRLElBQUksRUFBRyxPQUFNLEtBQUssU0FBUyxLQUFLLE1BQU0sQ0FBQyxJQUFJLElBQUk7QUFBQSxRQUN0RTtBQUVBLFlBQUksT0FBTyx1QkFBdUI7QUFDaEMsaUJBQU8sTUFBTSxPQUFPLE9BQU8sc0JBQXNCLE1BQU0sQ0FBQztBQUFBLFFBQzFEO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFTQSxNQUFBQSxjQUFhLFVBQVUsWUFBWSxTQUFTLFVBQVUsT0FBTztBQUMzRCxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVEsT0FDaEMsV0FBVyxLQUFLLFFBQVEsR0FBRztBQUUvQixZQUFJLENBQUMsU0FBVSxRQUFPLENBQUM7QUFDdkIsWUFBSSxTQUFTLEdBQUksUUFBTyxDQUFDLFNBQVMsRUFBRTtBQUVwQyxpQkFBUyxJQUFJLEdBQUcsSUFBSSxTQUFTLFFBQVEsS0FBSyxJQUFJLE1BQU0sQ0FBQyxHQUFHLElBQUksR0FBRyxLQUFLO0FBQ2xFLGFBQUcsQ0FBQyxJQUFJLFNBQVMsQ0FBQyxFQUFFO0FBQUEsUUFDdEI7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVNBLE1BQUFBLGNBQWEsVUFBVSxnQkFBZ0IsU0FBUyxjQUFjLE9BQU87QUFDbkUsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRLE9BQ2hDLFlBQVksS0FBSyxRQUFRLEdBQUc7QUFFaEMsWUFBSSxDQUFDLFVBQVcsUUFBTztBQUN2QixZQUFJLFVBQVUsR0FBSSxRQUFPO0FBQ3pCLGVBQU8sVUFBVTtBQUFBLE1BQ25CO0FBU0EsTUFBQUEsY0FBYSxVQUFVLE9BQU8sU0FBUyxLQUFLLE9BQU8sSUFBSSxJQUFJLElBQUksSUFBSSxJQUFJO0FBQ3JFLFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsS0FBSyxRQUFRLEdBQUcsRUFBRyxRQUFPO0FBRS9CLFlBQUksWUFBWSxLQUFLLFFBQVEsR0FBRyxHQUM1QixNQUFNLFVBQVUsUUFDaEIsTUFDQTtBQUVKLFlBQUksVUFBVSxJQUFJO0FBQ2hCLGNBQUksVUFBVSxLQUFNLE1BQUssZUFBZSxPQUFPLFVBQVUsSUFBSSxRQUFXLElBQUk7QUFFNUUsa0JBQVEsS0FBSztBQUFBLFlBQ1gsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsT0FBTyxHQUFHO0FBQUEsWUFDckQsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxFQUFFLEdBQUc7QUFBQSxZQUN6RCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksRUFBRSxHQUFHO0FBQUEsWUFDN0QsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxJQUFJLElBQUksRUFBRSxHQUFHO0FBQUEsWUFDakUsS0FBSztBQUFHLHFCQUFPLFVBQVUsR0FBRyxLQUFLLFVBQVUsU0FBUyxJQUFJLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUNyRSxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxJQUFJLElBQUksRUFBRSxHQUFHO0FBQUEsVUFDM0U7QUFFQSxlQUFLLElBQUksR0FBRyxPQUFPLElBQUksTUFBTSxNQUFLLENBQUMsR0FBRyxJQUFJLEtBQUssS0FBSztBQUNsRCxpQkFBSyxJQUFJLENBQUMsSUFBSSxVQUFVLENBQUM7QUFBQSxVQUMzQjtBQUVBLG9CQUFVLEdBQUcsTUFBTSxVQUFVLFNBQVMsSUFBSTtBQUFBLFFBQzVDLE9BQU87QUFDTCxjQUFJLFNBQVMsVUFBVSxRQUNuQjtBQUVKLGVBQUssSUFBSSxHQUFHLElBQUksUUFBUSxLQUFLO0FBQzNCLGdCQUFJLFVBQVUsQ0FBQyxFQUFFLEtBQU0sTUFBSyxlQUFlLE9BQU8sVUFBVSxDQUFDLEVBQUUsSUFBSSxRQUFXLElBQUk7QUFFbEYsb0JBQVEsS0FBSztBQUFBLGNBQ1gsS0FBSztBQUFHLDBCQUFVLENBQUMsRUFBRSxHQUFHLEtBQUssVUFBVSxDQUFDLEVBQUUsT0FBTztBQUFHO0FBQUEsY0FDcEQsS0FBSztBQUFHLDBCQUFVLENBQUMsRUFBRSxHQUFHLEtBQUssVUFBVSxDQUFDLEVBQUUsU0FBUyxFQUFFO0FBQUc7QUFBQSxjQUN4RCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLElBQUksRUFBRTtBQUFHO0FBQUEsY0FDNUQsS0FBSztBQUFHLDBCQUFVLENBQUMsRUFBRSxHQUFHLEtBQUssVUFBVSxDQUFDLEVBQUUsU0FBUyxJQUFJLElBQUksRUFBRTtBQUFHO0FBQUEsY0FDaEU7QUFDRSxvQkFBSSxDQUFDLEtBQU0sTUFBSyxJQUFJLEdBQUcsT0FBTyxJQUFJLE1BQU0sTUFBSyxDQUFDLEdBQUcsSUFBSSxLQUFLLEtBQUs7QUFDN0QsdUJBQUssSUFBSSxDQUFDLElBQUksVUFBVSxDQUFDO0FBQUEsZ0JBQzNCO0FBRUEsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsTUFBTSxVQUFVLENBQUMsRUFBRSxTQUFTLElBQUk7QUFBQSxZQUNwRDtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBRUEsZUFBTztBQUFBLE1BQ1Q7QUFXQSxNQUFBQSxjQUFhLFVBQVUsS0FBSyxTQUFTLEdBQUcsT0FBTyxJQUFJLFNBQVM7QUFDMUQsZUFBTyxZQUFZLE1BQU0sT0FBTyxJQUFJLFNBQVMsS0FBSztBQUFBLE1BQ3BEO0FBV0EsTUFBQUEsY0FBYSxVQUFVLE9BQU8sU0FBUyxLQUFLLE9BQU8sSUFBSSxTQUFTO0FBQzlELGVBQU8sWUFBWSxNQUFNLE9BQU8sSUFBSSxTQUFTLElBQUk7QUFBQSxNQUNuRDtBQVlBLE1BQUFBLGNBQWEsVUFBVSxpQkFBaUIsU0FBUyxlQUFlLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDeEYsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxLQUFLLFFBQVEsR0FBRyxFQUFHLFFBQU87QUFDL0IsWUFBSSxDQUFDLElBQUk7QUFDUCxxQkFBVyxNQUFNLEdBQUc7QUFDcEIsaUJBQU87QUFBQSxRQUNUO0FBRUEsWUFBSSxZQUFZLEtBQUssUUFBUSxHQUFHO0FBRWhDLFlBQUksVUFBVSxJQUFJO0FBQ2hCLGNBQ0UsVUFBVSxPQUFPLE9BQ2hCLENBQUMsUUFBUSxVQUFVLFVBQ25CLENBQUMsV0FBVyxVQUFVLFlBQVksVUFDbkM7QUFDQSx1QkFBVyxNQUFNLEdBQUc7QUFBQSxVQUN0QjtBQUFBLFFBQ0YsT0FBTztBQUNMLG1CQUFTLElBQUksR0FBRyxTQUFTLENBQUMsR0FBRyxTQUFTLFVBQVUsUUFBUSxJQUFJLFFBQVEsS0FBSztBQUN2RSxnQkFDRSxVQUFVLENBQUMsRUFBRSxPQUFPLE1BQ25CLFFBQVEsQ0FBQyxVQUFVLENBQUMsRUFBRSxRQUN0QixXQUFXLFVBQVUsQ0FBQyxFQUFFLFlBQVksU0FDckM7QUFDQSxxQkFBTyxLQUFLLFVBQVUsQ0FBQyxDQUFDO0FBQUEsWUFDMUI7QUFBQSxVQUNGO0FBS0EsY0FBSSxPQUFPLE9BQVEsTUFBSyxRQUFRLEdBQUcsSUFBSSxPQUFPLFdBQVcsSUFBSSxPQUFPLENBQUMsSUFBSTtBQUFBLGNBQ3BFLFlBQVcsTUFBTSxHQUFHO0FBQUEsUUFDM0I7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVNBLE1BQUFBLGNBQWEsVUFBVSxxQkFBcUIsU0FBUyxtQkFBbUIsT0FBTztBQUM3RSxZQUFJO0FBRUosWUFBSSxPQUFPO0FBQ1QsZ0JBQU0sU0FBUyxTQUFTLFFBQVE7QUFDaEMsY0FBSSxLQUFLLFFBQVEsR0FBRyxFQUFHLFlBQVcsTUFBTSxHQUFHO0FBQUEsUUFDN0MsT0FBTztBQUNMLGVBQUssVUFBVSxJQUFJLE9BQU87QUFDMUIsZUFBSyxlQUFlO0FBQUEsUUFDdEI7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQUtBLE1BQUFBLGNBQWEsVUFBVSxNQUFNQSxjQUFhLFVBQVU7QUFDcEQsTUFBQUEsY0FBYSxVQUFVLGNBQWNBLGNBQWEsVUFBVTtBQUs1RCxNQUFBQSxjQUFhLFdBQVc7QUFLeEIsTUFBQUEsY0FBYSxlQUFlQTtBQUs1QixVQUFJLGdCQUFnQixPQUFPLFFBQVE7QUFDakMsZUFBTyxVQUFVQTtBQUFBLE1BQ25CO0FBQUE7QUFBQTs7O0FDL1VBLE1BQUFDLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDRVosTUFBTSxlQUE2QztBQUFBLElBQ3hELE9BQU87QUFBQSxNQUNMLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQSxTQUFTO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0EsTUFBTTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxJQUNkO0FBQUEsRUFDRjtBQUVPLE1BQU0sWUFBdUIsQ0FBQyxTQUFTLFdBQVcsUUFBUSxRQUFRO0FBU2xFLE1BQU0saUJBQWlDO0FBQUEsSUFDNUM7QUFBQSxNQUNFLE9BQU87QUFBQSxNQUNQLGFBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQTtBQUFBLE1BQ0UsT0FBTztBQUFBLE1BQ1AsYUFDRTtBQUFBLE1BQ0YsV0FDRTtBQUFBLE1BQ0YsV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBO0FBQUEsTUFDRSxPQUFPO0FBQUEsTUFDUCxhQUNFO0FBQUEsTUFDRixXQUNFO0FBQUEsTUFDRixXQUFXO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFTTyxNQUFNLGVBQXNFO0FBQUEsSUFDakYsV0FBVztBQUFBLE1BQ1QsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sU0FDRTtBQUFBLElBQ0o7QUFBQSxJQUNBLE1BQU07QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFNBQ0U7QUFBQSxJQUNKO0FBQUEsRUFDRjtBQU9PLE1BQU0sbUJBQW9DO0FBQUEsSUFDL0M7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sWUFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sWUFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQ0U7QUFBQSxJQUNKO0FBQUEsRUFDRjs7O0FDMUlBLHFCQUF5QjtBQUd6QixNQUFPLHdCQUFRLGFBQUFDOzs7QUNhUixNQUFNLFdBQVc7QUFDakIsTUFBTSxhQUFhO0FBQ25CLE1BQU0sZUFBZTtBQUNyQixNQUFNLHVCQUF1QjtBQUM3QixNQUFNLGNBQWM7QUFDcEIsTUFBTSxlQUFlO0FBYXJCLE1BQU0sb0JBQU4sY0FBZ0Msc0JBQXdCO0FBQUEsSUFDdEQsU0FBcUI7QUFBQSxJQUNyQixRQUFrQjtBQUFBLElBQ2xCLFNBQVM7QUFBQSxJQUNULGVBQWU7QUFBQSxJQUNmLGlCQUFpQjtBQUFBLElBRWpCLFFBQW9CLENBQUM7QUFBQSxJQUNyQixjQUE0QixDQUFDO0FBQUEsSUFDN0IsVUFBMkIsQ0FBQztBQUFBLElBQzVCLFVBQXlCLENBQUM7QUFBQSxJQUMxQixRQUFzQixDQUFDO0FBQUEsSUFDdkIsV0FBOEIsQ0FBQztBQUFBLElBQy9CLGVBQWtDLENBQUM7QUFBQSxJQUVuQyxnQkFBZ0I7QUFBQSxJQUNoQixnQkFBZ0I7QUFBQSxJQUNoQixnQkFBZ0I7QUFBQSxJQUNoQixxQkFBcUI7QUFBQSxJQUNyQixRQUFRO0FBQUEsSUFDUixTQUFTO0FBQUEsSUFDVCxXQUFXO0FBQUEsSUFDWCxPQUFPO0FBQUEsSUFDUCxVQUFVO0FBQUEsSUFFVixtQkFBa0M7QUFBQSxJQUNsQyxpQkFBZ0M7QUFBQSxJQUNoQyxvQkFBeUQ7QUFBQSxJQUV4RCxZQUFZO0FBQUEsSUFDWixlQUFlO0FBQUEsSUFDZixnQkFBZ0I7QUFBQSxJQUNoQixtQkFBbUI7QUFBQSxJQUNuQixtQkFBbUI7QUFBQSxJQUNuQixhQUFhO0FBQUEsSUFDYixvQkFBb0I7QUFBQSxJQUNwQixxQkFBcUI7QUFBQSxJQUNyQixVQUFVO0FBQUEsSUFFbEIsY0FBYztBQUNaLFlBQU07QUFDTixXQUFLLFNBQVM7QUFDZCxXQUFLLGlCQUFpQjtBQUFBLElBQ3hCO0FBQUEsSUFFUSxPQUFlO0FBRXJCLFdBQUssV0FBVztBQUNoQixXQUFLLFVBQVcsS0FBSyxVQUFVLGFBQWM7QUFDN0MsVUFBSSxJQUFJLEtBQUssS0FBSyxLQUFLLFVBQVcsS0FBSyxZQUFZLElBQUssSUFBSSxLQUFLLE9BQU87QUFDeEUsVUFBSyxJQUFJLEtBQUssS0FBSyxJQUFLLE1BQU0sR0FBSSxLQUFLLENBQUMsSUFBSztBQUM3QyxlQUFTLElBQUssTUFBTSxRQUFTLEtBQUs7QUFBQSxJQUNwQztBQUFBLElBRVEsV0FBaUI7QUFDdkIsV0FBSyxRQUFRLENBQUM7QUFDZCxZQUFNLFVBQVUsV0FBVyxLQUFLO0FBQ2hDLFVBQUksS0FBSztBQUNULGVBQVMsSUFBSSxHQUFHLElBQUksVUFBVSxLQUFLO0FBQ2pDLGlCQUFTLElBQUksR0FBRyxJQUFJLFVBQVUsS0FBSztBQUNqQyxnQkFBTSxLQUFLLElBQUk7QUFDZixnQkFBTSxLQUFLLElBQUk7QUFDZixnQkFBTSxpQkFBaUIsS0FBSyxNQUFNLElBQUksRUFBRTtBQUN4QyxlQUFLLE1BQU0sS0FBSztBQUFBLFlBQ2QsSUFBSTtBQUFBLFlBQ0osS0FBSztBQUFBLFlBQ0wsS0FBSztBQUFBLFlBQ0w7QUFBQSxZQUNBLFFBQVE7QUFBQSxZQUNSLFNBQVM7QUFBQSxZQUNULE9BQU87QUFBQSxZQUNQLGFBQWE7QUFBQSxZQUNiLFdBQVc7QUFBQSxZQUNYLGFBQWE7QUFBQSxZQUNiLGFBQWE7QUFBQSxZQUNiLGNBQWM7QUFBQSxVQUNoQixDQUFDO0FBQUEsUUFDSDtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxtQkFBeUI7QUFFL0IsWUFBTSxpQkFBaUIsQ0FBQyxHQUFHLElBQUksSUFBSSxJQUFJLElBQUksSUFBSSxFQUFFO0FBQ2pELHFCQUFlLFFBQVEsQ0FBQyxLQUFLLE1BQU07QUFDakMsY0FBTSxPQUFPLEtBQUssTUFBTSxHQUFHO0FBQzNCLFlBQUksTUFBTTtBQUNSLGVBQUssVUFBVSxVQUFVLElBQUksVUFBVSxNQUFNO0FBQzdDLGVBQUssUUFBUSxLQUFLO0FBQ2xCLGVBQUssY0FBYztBQUFBLFFBQ3JCO0FBQUEsTUFDRixDQUFDO0FBQ0QsV0FBSyxlQUFlLENBQUM7QUFDckIsZUFBUyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUs7QUFDNUIsY0FBTSxJQUFJLElBQUk7QUFDZCxhQUFLLGFBQWEsS0FBSztBQUFBLFVBQ3JCO0FBQUEsVUFDQSxZQUFZLEtBQUssd0JBQXdCLENBQUM7QUFBQSxVQUMxQyxRQUFRLEtBQUssd0JBQXdCLENBQUM7QUFBQSxVQUN0QyxTQUFTLEtBQUssd0JBQXdCLENBQUM7QUFBQSxRQUN6QyxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVPLGNBQW9CO0FBQ3pCLFdBQUssV0FBVyxLQUFLLElBQUksSUFBSSxnQkFBZ0I7QUFDN0MsV0FBSyxTQUFTO0FBQ2QsV0FBSyxRQUFRO0FBQ2IsV0FBSyxTQUFTO0FBQ2QsV0FBSyxlQUFlO0FBQ3BCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUsscUJBQXFCO0FBQzFCLFdBQUssUUFBUTtBQUNiLFdBQUssU0FBUztBQUNkLFdBQUssV0FBVztBQUNoQixXQUFLLE9BQU87QUFDWixXQUFLLFVBQVU7QUFDZixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLGlCQUFpQjtBQUN0QixXQUFLLGNBQWMsQ0FBQztBQUNwQixXQUFLLFVBQVUsQ0FBQztBQUNoQixXQUFLLFVBQVUsQ0FBQztBQUNoQixXQUFLLFFBQVEsQ0FBQztBQUNkLFdBQUssV0FBVyxDQUFDO0FBQ2pCLFdBQUssZUFBZTtBQUFBLFFBQ2xCLEVBQUUsR0FBRyxHQUFHLFlBQVksR0FBRyxTQUFTLEdBQUcsUUFBUSxFQUFFO0FBQUEsTUFDL0M7QUFDQSxXQUFLLFlBQVk7QUFDakIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUssYUFBYTtBQUNsQixXQUFLLG9CQUFvQjtBQUN6QixXQUFLLHFCQUFxQjtBQUUxQixXQUFLLFNBQVM7QUFHZCxXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRU8sdUJBQStCO0FBRXBDLFVBQUksS0FBSyxnQkFBZ0IsYUFBYTtBQUNwQyxlQUFPO0FBQUEsTUFDVDtBQUNBLFlBQU0sYUFBYSxLQUFLLGVBQWUsZ0JBQWdCLElBQUk7QUFDM0QsYUFBTyxLQUFLLElBQUksTUFBTSxJQUFNLFlBQVksSUFBSTtBQUFBLElBQzlDO0FBQUEsSUFFTyx3QkFBd0IsR0FBbUI7QUFFaEQsYUFBTyxLQUFLLElBQUksR0FBSyxLQUFLLElBQUksR0FBRyxJQUFJLElBQUksSUFBSTtBQUFBLElBQy9DO0FBQUEsSUFFTyx3QkFBd0IsR0FBbUI7QUFFaEQsWUFBTSxRQUFRO0FBQ2QsWUFBTSxRQUFRO0FBQ2QsVUFBSSxLQUFLLE9BQU87QUFDZCxlQUFPLFFBQVEsS0FBSyxJQUFLLElBQUksU0FBVSxLQUFLLEtBQUssRUFBRTtBQUFBLE1BQ3JEO0FBQ0EsWUFBTSxPQUFPLElBQUksVUFBVSxJQUFJO0FBQy9CLGFBQU8sS0FBSyxJQUFJLEdBQUcsUUFBUSxLQUFLLElBQUksT0FBTyxLQUFLLEtBQUssRUFBRSxDQUFDO0FBQUEsSUFDMUQ7QUFBQSxJQUVPLDhCQUFzQztBQUMzQyxVQUFJLEtBQUssV0FBVyxRQUFTLFFBQU87QUFDcEMsWUFBTSxRQUFRO0FBQ2QsVUFBSSxLQUFLLGVBQWUsYUFBYTtBQUVuQyxjQUFNLFdBQVksS0FBSyxlQUFlLGNBQWU7QUFDckQsY0FBTSxVQUFXLEtBQUssZ0JBQWdCLGFBQWM7QUFDcEQsY0FBTSxXQUFXLEtBQUssSUFBSSxNQUFNLEtBQUsscUJBQXFCLElBQUk7QUFDOUQsZUFBTyxLQUFLLElBQUksT0FBTyxXQUFXLFVBQVUsTUFBTSxRQUFRO0FBQUEsTUFDNUQ7QUFFQSxZQUFNLGNBQWMsS0FBSyxJQUFJLEdBQUcsYUFBYSxLQUFLLGFBQWE7QUFDL0QsWUFBTSxpQkFBaUIsY0FBYztBQUVyQyxhQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxNQUFNLGlCQUFpQixLQUFLLENBQUM7QUFBQSxJQUMzRDtBQUFBLElBRU8sS0FBSyxJQUFrQjtBQUM1QixZQUFNLFlBQVksS0FBSyxJQUFJLElBQUksR0FBRztBQUdsQyxXQUFLLG9CQUFvQixTQUFTO0FBRWxDLFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxRQUFRO0FBQzVDO0FBQUEsTUFDRjtBQUVBLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssZUFBZSxLQUFLLElBQUksR0FBSyxLQUFLLGlCQUFpQixvQkFBb0I7QUFHNUUsVUFBSSxLQUFLLGdCQUFnQixlQUFlLENBQUMsS0FBSyxtQkFBbUI7QUFDL0QsYUFBSyxvQkFBb0I7QUFDekIsYUFBSyxRQUFRO0FBRWIsYUFBSyxVQUFVLEtBQUssUUFBUSxPQUFPLENBQUMsTUFBTSxFQUFFLFVBQVU7QUFDdEQsYUFBSyxzQkFBc0I7QUFDM0IsYUFBSyxzQkFBc0I7QUFDM0IsYUFBSyxLQUFLLGdCQUFnQixXQUFXO0FBQ3JDLGFBQUssVUFBVTtBQUFBLE1BQ2pCLFdBQVcsS0FBSyxnQkFBZ0IsZ0JBQWdCLENBQUMsS0FBSyxvQkFBb0I7QUFDeEUsYUFBSyxxQkFBcUI7QUFDMUIsYUFBSyxRQUFRO0FBQ2IsYUFBSyxLQUFLLGdCQUFnQixNQUFNO0FBQ2hDLGFBQUssVUFBVTtBQUFBLE1BQ2pCO0FBR0EsV0FBSyx1QkFBdUI7QUFHNUIsVUFBSSxLQUFLLGdCQUFnQixZQUFZO0FBQ25DLGFBQUssaUJBQWlCO0FBQ3RCLFlBQUksS0FBSyxpQkFBaUIsR0FBRztBQUMzQixlQUFLLGdCQUFnQjtBQUVyQixlQUFLLGdCQUFnQixLQUFLLGVBQWUsY0FBYyxNQUFNO0FBQUEsUUFDL0Q7QUFBQSxNQUNGO0FBR0EsZUFBUyxJQUFJLEtBQUssWUFBWSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDckQsY0FBTSxLQUFLLEtBQUssWUFBWSxDQUFDO0FBQzdCLFdBQUcsWUFBWSxZQUFZLEdBQUc7QUFDOUIsWUFBSSxHQUFHLFlBQVksR0FBRztBQUNwQixnQkFBTSxPQUFPLEtBQUssTUFBTSxHQUFHLFlBQVk7QUFDdkMsY0FBSSxNQUFNO0FBQ1IsaUJBQUssVUFBVSxHQUFHO0FBQ2xCLGlCQUFLLFFBQVEsR0FBRztBQUNoQixpQkFBSyxjQUFjLEtBQUs7QUFDeEIsaUJBQUssY0FBYztBQUNuQixpQkFBSztBQUNMLGlCQUFLLEtBQUssZ0JBQWdCLEtBQUssSUFBSSxHQUFHLElBQUk7QUFBQSxVQUM1QztBQUNBLGVBQUssWUFBWSxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQzlCO0FBQUEsTUFDRjtBQUdBLFdBQUssb0JBQW9CO0FBQ3pCLFlBQU0sYUFBYSxLQUFLLFVBQVUsVUFBVSxJQUFJLEtBQUssVUFBVSxjQUFjLElBQUk7QUFDakYsVUFBSSxLQUFLLG9CQUFvQixLQUFLLEtBQUssUUFBUSxTQUFTLFlBQVk7QUFDbEUsWUFBSSxLQUFLLFVBQVUsU0FBUztBQUMxQixlQUFLLG1CQUFtQjtBQUN4QixlQUFLLG1CQUFtQjtBQUFBLFFBQzFCLE9BQU87QUFDTCxnQkFBTSxjQUFjLEtBQUssNkJBQTZCO0FBQ3RELGNBQUksWUFBWSxTQUFTLEdBQUc7QUFDMUIsaUJBQUssc0JBQXNCO0FBQzNCLGlCQUFLLG1CQUFtQixLQUFLLFVBQVUsU0FBUyxPQUFPO0FBQUEsVUFDekQsT0FBTztBQUNMLGlCQUFLLG1CQUFtQjtBQUFBLFVBQzFCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUssVUFBVSxTQUFTO0FBQzFCLGNBQU0sY0FBYyxLQUFLLDZCQUE2QjtBQUN0RCxjQUFNLGtCQUFrQixLQUFLLFFBQVEsT0FBTyxDQUFDLE1BQU0sRUFBRSxVQUFVLEVBQUU7QUFDakUsWUFBSSxZQUFZLFNBQVMsS0FBSyxrQkFBa0IsS0FBSyxJQUFJLEdBQUcsWUFBWSxNQUFNLEdBQUc7QUFDL0UsZUFBSyxzQkFBc0I7QUFBQSxRQUM3QjtBQUFBLE1BQ0Y7QUFHQSxlQUFTLElBQUksS0FBSyxRQUFRLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNqRCxjQUFNLElBQUksS0FBSyxRQUFRLENBQUM7QUFDeEIsVUFBRSxPQUFPO0FBQ1QsVUFBRSxTQUFTLEVBQUUsZUFBZTtBQUM1QixVQUFFLGFBQWEsRUFBRSxjQUFjO0FBRy9CLFlBQUksRUFBRSxPQUFPLEVBQUUsVUFBVSxFQUFFLFlBQVksTUFBTTtBQUMzQyxjQUFJLEtBQUsscUJBQXFCLEVBQUUsSUFBSTtBQUNsQyxpQkFBSyxtQkFBbUI7QUFBQSxVQUMxQjtBQUNBLGVBQUssUUFBUSxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQzFCO0FBQUEsTUFDRjtBQUdBLFdBQUssb0JBQW9CO0FBQ3pCLFVBQUksS0FBSyxvQkFBb0IsTUFBTTtBQUNqQyxhQUFLLG1CQUFtQjtBQUN4QixhQUFLLGdCQUFnQjtBQUNyQixhQUFLLFVBQVU7QUFBQSxNQUNqQjtBQUdBLFVBQUksS0FBSyxpQkFBaUIsWUFBWTtBQUNwQyxhQUFLLGlCQUFpQixJQUFJO0FBQUEsTUFDNUIsV0FBVyxLQUFLLGdCQUFnQixHQUFLO0FBQ25DLGFBQUssaUJBQWlCLEtBQUssaUJBQWlCLFlBQVk7QUFBQSxNQUMxRDtBQUFBLElBQ0Y7QUFBQSxJQUVRLG9CQUFvQixJQUFrQjtBQUM1QyxpQkFBVyxRQUFRLEtBQUssT0FBTztBQUM3QixZQUFJLEtBQUssY0FBYyxHQUFHO0FBQ3hCLGVBQUssY0FBYyxLQUFLLElBQUksR0FBRyxLQUFLLGNBQWMsS0FBSyxHQUFHO0FBQUEsUUFDNUQ7QUFDQSxZQUFJLEtBQUssZUFBZSxHQUFHO0FBQ3pCLGVBQUssZUFBZSxLQUFLLElBQUksR0FBRyxLQUFLLGVBQWUsS0FBSyxHQUFHO0FBQUEsUUFDOUQ7QUFBQSxNQUNGO0FBQ0EsZUFBUyxJQUFJLEtBQUssUUFBUSxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDakQsY0FBTSxJQUFJLEtBQUssUUFBUSxDQUFDO0FBQ3hCLFVBQUUsVUFBVSxNQUFNLEVBQUUsWUFBWTtBQUNoQyxVQUFFLFFBQVEsS0FBSyxJQUFJLEdBQUcsSUFBSSxFQUFFLFNBQVMsRUFBRSxTQUFTO0FBQ2hELFlBQUksRUFBRSxVQUFVLEVBQUUsV0FBVztBQUMzQixlQUFLLFFBQVEsT0FBTyxHQUFHLENBQUM7QUFBQSxRQUMxQjtBQUFBLE1BQ0Y7QUFDQSxlQUFTLElBQUksS0FBSyxNQUFNLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUMvQyxjQUFNLElBQUksS0FBSyxNQUFNLENBQUM7QUFDdEIsVUFBRSxRQUFRO0FBQ1YsWUFBSSxFQUFFLFFBQVEsR0FBRztBQUNmLGVBQUssTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQ3hCO0FBQUEsTUFDRjtBQUNBLGVBQVMsSUFBSSxLQUFLLFNBQVMsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ2xELGNBQU0sSUFBSSxLQUFLLFNBQVMsQ0FBQztBQUN6QixVQUFFLFFBQVE7QUFDVixVQUFFLEtBQUssS0FBSztBQUNaLFlBQUksRUFBRSxRQUFRLEdBQUc7QUFDZixlQUFLLFNBQVMsT0FBTyxHQUFHLENBQUM7QUFBQSxRQUMzQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSx5QkFBK0I7QUFFckMsVUFBSSxhQUFhO0FBQ2pCLFVBQUksS0FBSyxnQkFBZ0IsSUFBTSxjQUFhO0FBQUEsZUFDbkMsS0FBSyxnQkFBZ0IsS0FBTSxjQUFhO0FBQUEsZUFDeEMsS0FBSyxnQkFBZ0IsS0FBTSxjQUFhO0FBRWpELFVBQUksYUFBYSxLQUFLLFlBQVk7QUFDaEMsYUFBSyxhQUFhO0FBQ2xCLGNBQU0sVUFBVSxlQUFlLElBQUksTUFBTSxlQUFlLElBQUksT0FBTztBQUVuRSxtQkFBVyxRQUFRLEtBQUssT0FBTztBQUM3QixjQUFJLEtBQUssVUFBVSxLQUFLLGlCQUFpQixTQUFTO0FBRWhELGdCQUFJLEtBQUssV0FBVyxDQUFDLEtBQUssV0FBVztBQUNuQyxvQkFBTSxZQUFZLEtBQUssTUFBTTtBQUFBLGdCQUMzQixDQUFDLE1BQU0sRUFBRSxVQUFVLEVBQUUsa0JBQWtCLFdBQVcsQ0FBQyxFQUFFLFdBQVcsQ0FBQyxLQUFLLGVBQWUsRUFBRSxFQUFFO0FBQUEsY0FDM0Y7QUFDQSxrQkFBSSxXQUFXO0FBQ2IsMEJBQVUsVUFBVSxLQUFLO0FBQ3pCLDBCQUFVLFFBQVEsS0FBSztBQUN2QiwwQkFBVSxjQUFjLEtBQUs7QUFDN0IsMEJBQVUsZUFBZTtBQUN6QixxQkFBSyxVQUFVO0FBQ2YscUJBQUssUUFBUTtBQUFBLGNBQ2Y7QUFBQSxZQUNGO0FBQ0EsaUJBQUssU0FBUztBQUFBLFVBQ2hCLFdBQVcsS0FBSyxVQUFVLEtBQUssV0FBVyxDQUFDLEtBQUssYUFBYSxLQUFLLGlCQUFpQixVQUFVLE1BQU07QUFDakcsaUJBQUssZUFBZTtBQUFBLFVBQ3RCO0FBQUEsUUFDRjtBQUNBLGFBQUssS0FBSyxpQkFBaUIsVUFBVTtBQUNyQyxhQUFLLFVBQVU7QUFBQSxNQUNqQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGVBQWUsUUFBeUI7QUFDOUMsYUFBTyxLQUFLLFlBQVksS0FBSyxDQUFDLE9BQU8sR0FBRyxpQkFBaUIsTUFBTTtBQUFBLElBQ2pFO0FBQUEsSUFFUSxrQkFBd0I7QUFDOUIsVUFBSSxLQUFLLGlCQUFpQixXQUFZO0FBR3RDLFlBQU0sYUFBYSxLQUFLLE1BQU07QUFBQSxRQUM1QixDQUFDLE1BQU0sRUFBRSxVQUFVLENBQUMsRUFBRSxXQUFXLENBQUMsS0FBSyxlQUFlLEVBQUUsRUFBRTtBQUFBLE1BQzVEO0FBQ0EsVUFBSSxXQUFXLFdBQVcsRUFBRztBQUc3QixpQkFBVyxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsaUJBQWlCLEVBQUUsY0FBYztBQUM3RCxZQUFNLFdBQVcsS0FBSyxJQUFJLFdBQVcsUUFBUSxFQUFFO0FBQy9DLFlBQU0sT0FBTyxXQUFXLEtBQUssTUFBTSxLQUFLLEtBQUssSUFBSSxRQUFRLENBQUM7QUFHMUQsWUFBTSxPQUFPLFVBQVUsS0FBSyxnQkFBZ0IsVUFBVSxNQUFNO0FBQzVELFlBQU0sUUFBUSxLQUFLLEtBQUssSUFBSSxLQUFLLEtBQUs7QUFFdEMsV0FBSztBQUNMLFdBQUssWUFBWSxLQUFLO0FBQUEsUUFDcEIsSUFBSSxLQUFLO0FBQUEsUUFDVDtBQUFBLFFBQ0EsY0FBYyxLQUFLO0FBQUEsUUFDbkIsUUFBUSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUE7QUFBQSxRQUMxQixRQUFRLEtBQUssSUFBSSxLQUFLLElBQUk7QUFBQSxRQUMxQixVQUFVO0FBQUEsUUFDVixVQUFVO0FBQUEsTUFDWixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEscUJBQTJCO0FBQ2pDLFlBQU0sUUFBUSxLQUFLLEtBQUssSUFBSSxLQUFLLEtBQUs7QUFDdEMsWUFBTSxNQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sSUFBSTtBQUNwQyxXQUFLLFFBQVEsS0FBSztBQUFBLFFBQ2hCLElBQUksS0FBSztBQUFBLFFBQ1QsWUFBWTtBQUFBLFFBQ1osU0FBUztBQUFBLFFBQ1Q7QUFBQSxRQUNBLFdBQVc7QUFBQSxRQUNYLGNBQWMsT0FBTyxPQUFPLEtBQUssS0FBSyxJQUFJO0FBQUEsUUFDMUMsYUFBYTtBQUFBLFFBQ2IsS0FBSztBQUFBLFFBQ0wsUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLFFBQ1IsU0FBUztBQUFBLFFBQ1QsU0FBUztBQUFBLE1BQ1gsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLHdCQUE4QjtBQUNwQyxZQUFNLGNBQWMsS0FBSyw2QkFBNkI7QUFDdEQsVUFBSSxZQUFZLFdBQVcsRUFBRztBQUc5QixZQUFNLG1CQUFtQixvQkFBSSxJQUFxQjtBQUNsRCxpQkFBVyxLQUFLLEtBQUssU0FBUztBQUM1QixZQUFJLEVBQUUsY0FBYyxFQUFFLFNBQVM7QUFDN0IsMkJBQWlCLElBQUksRUFBRSxVQUFVLGlCQUFpQixJQUFJLEVBQUUsT0FBTyxLQUFLLEtBQUssQ0FBQztBQUFBLFFBQzVFO0FBQUEsTUFDRjtBQUVBLFlBQU0sU0FBUyxDQUFDLEdBQUcsV0FBVyxFQUFFLEtBQUssQ0FBQyxHQUFHLE1BQU07QUFDN0MsY0FBTSxLQUFLLGlCQUFpQixJQUFJLEVBQUUsT0FBUSxLQUFLO0FBQy9DLGNBQU0sS0FBSyxpQkFBaUIsSUFBSSxFQUFFLE9BQVEsS0FBSztBQUMvQyxlQUFPLEtBQUs7QUFBQSxNQUNkLENBQUM7QUFFRCxZQUFNLGFBQWEsT0FBTyxLQUFLLE1BQU0sS0FBSyxLQUFLLElBQUksS0FBSyxJQUFJLE9BQU8sUUFBUSxDQUFDLENBQUMsQ0FBQztBQUM5RSxZQUFNLFFBQVEsS0FBSyxLQUFLLElBQUksS0FBSyxLQUFLO0FBQ3RDLFlBQU0sTUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLElBQUk7QUFDcEMsWUFBTSxhQUFhLEtBQUssVUFBVSxTQUFTLE1BQU07QUFFakQsV0FBSyxRQUFRLEtBQUs7QUFBQSxRQUNoQixJQUFJLEtBQUs7QUFBQSxRQUNULFlBQVk7QUFBQSxRQUNaLFNBQVMsV0FBVztBQUFBLFFBQ3BCO0FBQUEsUUFDQSxXQUFXLEtBQUssSUFBSSxNQUFNLEtBQUsscUJBQXFCLElBQUksSUFBSTtBQUFBLFFBQzVELGNBQWMsT0FBTyxPQUFPLEtBQUssS0FBSyxJQUFJLFFBQVE7QUFBQSxRQUNsRCxhQUFhLFFBQVE7QUFBQSxRQUNyQixLQUFLO0FBQUEsUUFDTCxRQUFRLEtBQUssVUFBVSxTQUFTLE9BQU87QUFBQSxRQUN2QyxRQUFRO0FBQUEsUUFDUixTQUFTO0FBQUEsUUFDVCxTQUFTO0FBQUEsTUFDWCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sK0JBQTJDO0FBQ2hELGFBQU8sS0FBSyxNQUFNLE9BQU8sQ0FBQyxNQUFNLEVBQUUsWUFBWSxRQUFRLENBQUMsRUFBRSxTQUFTO0FBQUEsSUFDcEU7QUFBQSxJQUVPLGtCQUNMLFVBQ0EsZUFDUztBQUNULFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxPQUFRLFFBQU87QUFDckQsWUFBTSxNQUFNLEtBQUssUUFBUSxVQUFVLENBQUMsTUFBTSxFQUFFLE9BQU8sUUFBUTtBQUMzRCxVQUFJLFFBQVEsR0FBSSxRQUFPO0FBQ3ZCLFlBQU0sU0FBUyxLQUFLLFFBQVEsR0FBRztBQUcvQixVQUFJLENBQUMsT0FBTyxZQUFZO0FBQ3RCLGFBQUssUUFBUSxPQUFPLEtBQUssQ0FBQztBQUMxQixhQUFLO0FBQ0wsYUFBSyxTQUFTO0FBQ2QsYUFBSztBQUNMLGFBQUs7QUFDTCxhQUFLLFVBQVUsT0FBTyxTQUFTLE9BQU8sU0FBUyxPQUFVLEVBQUU7QUFDM0QsYUFBSyxXQUFXLE9BQU8sU0FBUyxPQUFPLFVBQVUsSUFBSSxzQkFBc0IsU0FBUztBQUNwRixhQUFLLGdCQUFnQjtBQUNyQixhQUFLLEtBQUssZ0JBQWdCLFFBQVE7QUFDbEMsYUFBSyxVQUFVO0FBQ2YsZUFBTztBQUFBLE1BQ1Q7QUFHQSxVQUFJLEtBQUssbUJBQW1CLE1BQU07QUFDaEMsZUFBTyxLQUFLLFlBQVksT0FBTyxJQUFJLEtBQUssZ0JBQWdCLGFBQWE7QUFBQSxNQUN2RTtBQUdBLFdBQUssbUJBQW1CLEtBQUsscUJBQXFCLE9BQU8sS0FBSyxPQUFPLE9BQU87QUFDNUUsV0FBSyxLQUFLLGdCQUFnQixRQUFRO0FBQ2xDLFdBQUssVUFBVTtBQUNmLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxnQkFDTCxRQUNBLGVBQ1M7QUFDVCxVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssT0FBUSxRQUFPO0FBQ3JELFlBQU0sT0FBTyxLQUFLLE1BQU0sTUFBTTtBQUM5QixVQUFJLENBQUMsUUFBUSxDQUFDLEtBQUssV0FBVyxLQUFLLFVBQVcsUUFBTztBQUdyRCxVQUFJLEtBQUssVUFBVSxTQUFTO0FBQzFCLGNBQU0sTUFBTSxnQkFBZ0IsTUFBTSxLQUFLLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUNwRCxhQUFLLFdBQVcsSUFBSSxHQUFHLElBQUksSUFBSSxJQUFJLDBCQUEwQixTQUFTO0FBQ3RFLGFBQUssS0FBSyxVQUFVO0FBQ3BCLGVBQU87QUFBQSxNQUNUO0FBR0EsVUFBSSxLQUFLLHFCQUFxQixNQUFNO0FBQ2xDLGVBQU8sS0FBSyxZQUFZLEtBQUssa0JBQWtCLFFBQVEsYUFBYTtBQUFBLE1BQ3RFO0FBR0EsV0FBSyxpQkFBaUIsS0FBSyxtQkFBbUIsU0FBUyxPQUFPO0FBQzlELFdBQUssS0FBSyxnQkFBZ0IsTUFBTTtBQUNoQyxXQUFLLFVBQVU7QUFDZixhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsWUFDTixVQUNBLFFBQ0EsZUFDUztBQUNULFlBQU0sT0FBTyxLQUFLLFFBQVEsVUFBVSxDQUFDLE1BQU0sRUFBRSxPQUFPLFFBQVE7QUFDNUQsWUFBTSxPQUFPLEtBQUssTUFBTSxNQUFNO0FBQzlCLFVBQUksU0FBUyxNQUFNLENBQUMsUUFBUSxDQUFDLEtBQUssV0FBVyxLQUFLLFdBQVc7QUFDM0QsYUFBSyxtQkFBbUI7QUFDeEIsYUFBSyxpQkFBaUI7QUFDdEIsZUFBTztBQUFBLE1BQ1Q7QUFFQSxZQUFNLFNBQVMsS0FBSyxRQUFRLElBQUk7QUFDaEMsWUFBTSxPQUFPLGdCQUFnQixNQUFNLEtBQUssRUFBRSxHQUFHLE9BQU8sU0FBUyxHQUFHLE9BQU8sUUFBUTtBQUMvRSxXQUFLO0FBRUwsVUFBSSxPQUFPLGNBQWMsT0FBTyxZQUFZLEtBQUssU0FBUztBQUV4RCxjQUFNLE9BQU8sS0FBSztBQUNsQixjQUFNLE9BQU8sYUFBYSxJQUFJO0FBRTlCLGFBQUssWUFBWTtBQUNqQixhQUFLLGNBQWMsS0FBSztBQUN4QixhQUFLLGNBQWM7QUFDbkIsYUFBSyxRQUFRLE9BQU8sTUFBTSxDQUFDO0FBQzNCLGFBQUssbUJBQW1CO0FBQ3hCLGFBQUssaUJBQWlCO0FBRXRCLGFBQUs7QUFDTCxhQUFLO0FBQ0wsYUFBSztBQUNMLGNBQU0sU0FBUyxNQUFNLEtBQUssSUFBSSxNQUFNLEtBQUssU0FBUyxLQUFLLEVBQUU7QUFDekQsYUFBSyxTQUFTO0FBR2QsYUFBSyxNQUFNLEtBQUs7QUFBQSxVQUNkLElBQUksT0FBTztBQUFBLFVBQ1gsSUFBSSxPQUFPO0FBQUEsVUFDWCxJQUFJLEtBQUs7QUFBQSxVQUNULElBQUksS0FBSztBQUFBLFVBQ1QsVUFBVSxLQUFLO0FBQUEsVUFDZixNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsUUFDWCxDQUFDO0FBQ0QsYUFBSyxVQUFVLEtBQUssR0FBRyxLQUFLLEdBQUcsS0FBSyxVQUFVLEdBQUc7QUFDakQsYUFBSyxVQUFVLEtBQUssR0FBRyxLQUFLLEdBQUcsT0FBVSxHQUFHO0FBQzVDLGFBQUssV0FBVyxLQUFLLEdBQUcsS0FBSyxJQUFJLElBQUksSUFBSSxNQUFNLG1CQUFtQixLQUFLLFFBQVE7QUFHL0UsbUJBQVcsU0FBUyxLQUFLLE9BQU87QUFDOUIsZ0JBQU0sSUFBSSxLQUFLLE1BQU0sTUFBTSxNQUFNLEtBQUssS0FBSyxNQUFNLE1BQU0sS0FBSyxHQUFHO0FBQy9ELGNBQUksS0FBSyxLQUFLO0FBQ1osa0JBQU0sY0FBYyxLQUFLLElBQUksTUFBTSxhQUFhLE9BQU8sSUFBSSxJQUFJO0FBQUEsVUFDakU7QUFBQSxRQUNGO0FBRUEsYUFBSyxnQkFBZ0I7QUFDckIsYUFBSyxLQUFLLGFBQWEsS0FBSyxJQUFJLE1BQU0sS0FBSyxNQUFNO0FBQ2pELGFBQUssVUFBVTtBQUVmLFlBQUksS0FBSyxpQkFBaUIsWUFBWTtBQUNwQyxlQUFLLGlCQUFpQixJQUFJO0FBQUEsUUFDNUI7QUFDQSxlQUFPO0FBQUEsTUFDVCxPQUFPO0FBRUwsYUFBSyxTQUFTO0FBQ2QsYUFBSyxtQkFBbUI7QUFDeEIsYUFBSyxpQkFBaUI7QUFDdEIsYUFBSyxXQUFXLEtBQUssR0FBRyxLQUFLLElBQUksSUFBSSx3QkFBd0IsU0FBUztBQUN0RSxhQUFLLEtBQUssVUFBVTtBQUNwQixhQUFLLFVBQVU7QUFDZixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFBQSxJQUVPLFVBQVUsR0FBVyxHQUFXLFVBQWtCLFdBQXlCO0FBQ2hGLFdBQUssUUFBUSxLQUFLLEVBQUUsR0FBRyxHQUFHLFVBQVUsUUFBUSxJQUFJLFdBQVcsT0FBTyxFQUFFLENBQUM7QUFBQSxJQUN2RTtBQUFBLElBRU8sV0FBVyxHQUFXLEdBQVcsTUFBYyxVQUF3QjtBQUM1RSxXQUFLLFNBQVMsS0FBSyxFQUFFLEdBQUcsR0FBRyxNQUFNLFVBQVUsTUFBTSxNQUFNLFNBQVMsS0FBSyxDQUFDO0FBQUEsSUFDeEU7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixZQUFNLElBQUksS0FBSztBQUNmLFdBQUssYUFBYSxLQUFLO0FBQUEsUUFDckI7QUFBQSxRQUNBLFlBQVksS0FBSyx3QkFBd0IsQ0FBQztBQUFBLFFBQzFDLFFBQVEsS0FBSyx3QkFBd0IsQ0FBQztBQUFBLFFBQ3RDLFNBQVMsS0FBSyw0QkFBNEI7QUFBQSxNQUM1QyxDQUFDO0FBQ0QsVUFBSSxLQUFLLGFBQWEsU0FBUyxLQUFLO0FBQ2xDLGFBQUssYUFBYSxNQUFNO0FBQUEsTUFDMUI7QUFBQSxJQUNGO0FBQUEsSUFFUSxpQkFBaUIsU0FBd0I7QUFDL0MsVUFBSSxLQUFLLFdBQVcsV0FBWTtBQUNoQyxXQUFLLFNBQVM7QUFDZCxXQUFLLFVBQVU7QUFDZixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLGlCQUFpQjtBQUN0QixVQUFJLFdBQVcsS0FBSyxpQkFBaUIsWUFBWTtBQUUvQyxhQUFLLFNBQVM7QUFBQSxNQUNoQjtBQUNBLFdBQUssZ0JBQWdCO0FBQ3JCLFlBQU0sT0FBTyxLQUFLLFlBQVk7QUFDOUIsV0FBSyxLQUFLLGVBQWUsSUFBSTtBQUM3QixXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRU8sY0FBMkI7QUFDaEMsWUFBTSxXQUFXLEtBQUssYUFBYSxJQUFJLE1BQU0sS0FBSyxNQUFPLEtBQUssT0FBTyxLQUFLLFdBQVksR0FBRztBQUN6RixhQUFPO0FBQUEsUUFDTCxRQUFRLEtBQUs7QUFBQSxRQUNiLE9BQU8sS0FBSztBQUFBLFFBQ1osY0FBYyxLQUFLO0FBQUEsUUFDbkIsbUJBQW1CLEtBQUsscUJBQXFCO0FBQUEsUUFDN0MsV0FBVztBQUFBLFFBQ1gsZUFBZSxLQUFLO0FBQUEsUUFDcEIsZUFBZSxLQUFLO0FBQUEsUUFDcEIsb0JBQW9CLEtBQUs7QUFBQSxRQUN6QixPQUFPLEtBQUs7QUFBQSxRQUNaLFFBQVEsS0FBSztBQUFBLFFBQ2IsVUFBVSxLQUFLO0FBQUEsUUFDZixNQUFNLEtBQUs7QUFBQSxRQUNYO0FBQUEsUUFDQSxnQkFBZ0IsS0FBSyw0QkFBNEI7QUFBQSxRQUNqRCxrQkFBa0IsS0FBSyx3QkFBd0IsS0FBSyxZQUFZO0FBQUEsUUFDaEUsa0JBQWtCLEtBQUs7QUFBQSxRQUN2QixnQkFBZ0IsS0FBSztBQUFBLFFBQ3JCLFNBQVMsS0FBSztBQUFBLFFBQ2QsUUFBUSxLQUFLO0FBQUEsTUFDZjtBQUFBLElBQ0Y7QUFBQSxJQUVPLFlBQWtCO0FBQ3ZCLFdBQUssS0FBSyxlQUFlLEtBQUssWUFBWSxDQUFDO0FBQUEsSUFDN0M7QUFBQSxFQUNGOzs7QUh4ckJPLE1BQU0sZUFBTixjQUEyQixjQUFBQyxRQUFPLE1BQU07QUFBQSxJQUNyQztBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsY0FBcUQsb0JBQUksSUFBSTtBQUFBLElBQzdELGFBQW1ELG9CQUFJLElBQUk7QUFBQSxJQUMzRCxnQkFBdUQsb0JBQUksSUFBSTtBQUFBLElBQy9ELGVBQXFELG9CQUFJLElBQUk7QUFBQSxJQUM3RCxpQkFBd0Qsb0JBQUksSUFBSTtBQUFBLElBQ2hFLGVBQTBDLENBQUM7QUFBQTtBQUFBLElBRzNDO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBLFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxJQUNYO0FBQUEsSUFFUixjQUFjO0FBQ1osWUFBTSxjQUFjO0FBQUEsSUFDdEI7QUFBQSxJQUVPLGFBQ0wsS0FDQSxPQUNBLFNBQ007QUFDTixXQUFLLE1BQU07QUFDWCxXQUFLLFFBQVE7QUFDYixXQUFLLGtCQUFrQjtBQUFBLElBQ3pCO0FBQUEsSUFFQSxVQUFnQjtBQUNkLFdBQUssS0FBSyxNQUFNLGFBQWEsMENBQTBDO0FBQ3ZFLFdBQUssS0FBSyxNQUFNLGFBQWEsOEJBQThCO0FBQzNELFdBQUssS0FBSyxNQUFNLGVBQWUsZ0NBQWdDO0FBQy9ELFdBQUssS0FBSyxNQUFNLFlBQVksNkJBQTZCO0FBQ3pELFdBQUssS0FBSyxNQUFNLGNBQWMsK0JBQStCO0FBQzdELFdBQUssS0FBSyxNQUFNLGtCQUFrQixtQ0FBbUM7QUFBQSxJQUN2RTtBQUFBLElBRUEsU0FBZTtBQUNiLFdBQUssV0FBVztBQUNoQixXQUFLLFdBQVc7QUFDaEIsV0FBSyxXQUFXO0FBQ2hCLFdBQUssWUFBWSxNQUFNO0FBQ3ZCLFdBQUssV0FBVyxNQUFNO0FBQ3RCLFdBQUssY0FBYyxNQUFNO0FBQ3pCLFdBQUssYUFBYSxNQUFNO0FBQ3hCLFdBQUssZUFBZSxNQUFNO0FBQzFCLFdBQUssZUFBZSxDQUFDO0FBR3JCLFdBQUssVUFBVSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsV0FBVyxFQUFFLFVBQVUsS0FBSyxHQUFHLEVBQUUsU0FBUyxDQUFDO0FBRy9FLFdBQUssVUFBVSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUM3QyxXQUFLLFFBQVEsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFDM0MsV0FBSyxXQUFXLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBRzlDLFdBQUssa0JBQWtCLEtBQUssSUFDekIsS0FBSyxHQUFHLEdBQUcsZ0NBQWdDO0FBQUEsUUFDMUMsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLFFBQ1AsZUFBZTtBQUFBLE1BQ2pCLENBQUMsRUFDQSxVQUFVLEtBQUssR0FBRyxFQUNsQixTQUFTLENBQUM7QUFHYixXQUFLLGlCQUFpQixLQUFLLElBQ3hCLEtBQUssR0FBRyxHQUFHLGlEQUE0QztBQUFBLFFBQ3RELFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLFdBQVc7QUFBQSxRQUNYLE9BQU87QUFBQSxNQUNULENBQUMsRUFDQSxVQUFVLEdBQUcsQ0FBQyxFQUNkLFNBQVMsQ0FBQztBQUViLFdBQUssaUJBQWlCLEtBQUssSUFDeEIsS0FBSyxHQUFHLEdBQUcsZUFBZTtBQUFBLFFBQ3pCLFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLE9BQU87QUFBQSxNQUNULENBQUMsRUFDQSxVQUFVLEtBQUssR0FBRyxFQUNsQixZQUFZLENBQUMsS0FBSyxLQUFLLENBQUMsRUFDeEIsU0FBUyxDQUFDO0FBRWIsV0FBSyxpQkFBaUIsS0FBSyxJQUN4QixLQUFLLEdBQUcsR0FBRyxnQ0FBMkI7QUFBQSxRQUNyQyxZQUFZO0FBQUEsUUFDWixVQUFVO0FBQUEsUUFDVixPQUFPO0FBQUEsTUFDVCxDQUFDLEVBQ0EsVUFBVSxLQUFLLENBQUMsRUFDaEIsU0FBUyxDQUFDO0FBRWIsV0FBSyxvQkFBb0IsS0FBSyxJQUMzQixLQUFLLEdBQUcsR0FBRyxhQUFhO0FBQUEsUUFDdkIsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLE1BQ1QsQ0FBQyxFQUNBLFVBQVUsS0FBSyxDQUFDLEVBQ2hCLFNBQVMsQ0FBQztBQUViLFdBQUssdUJBQXVCLEtBQUssSUFDOUIsS0FBSyxHQUFHLEdBQUcseUJBQXlCO0FBQUEsUUFDbkMsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLE1BQ1QsQ0FBQyxFQUNBLFVBQVUsR0FBRyxDQUFDLEVBQ2QsU0FBUyxDQUFDO0FBRWIsV0FBSyxxQkFBcUIsS0FBSyxJQUM1QixLQUFLLEdBQUcsR0FBRyx5Q0FBMEI7QUFBQSxRQUNwQyxZQUFZO0FBQUEsUUFDWixVQUFVO0FBQUEsUUFDVixPQUFPO0FBQUEsTUFDVCxDQUFDLEVBQ0EsVUFBVSxHQUFHLENBQUMsRUFDZCxTQUFTLENBQUM7QUFFYixXQUFLLHFCQUFxQixLQUFLLElBQzVCLEtBQUssR0FBRyxHQUFHLHdDQUF3QztBQUFBLFFBQ2xELFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLE9BQU87QUFBQSxNQUNULENBQUMsRUFDQSxVQUFVLEdBQUcsQ0FBQyxFQUNkLFNBQVMsQ0FBQztBQUdiLFdBQUssY0FBYyxLQUFLLE1BQU0sT0FBTyxLQUFLLE1BQU0sTUFBTTtBQUd0RCxXQUFLLGdCQUFnQixDQUFDLGFBQWtDO0FBQ3RELGFBQUssY0FBYyxTQUFTLE9BQU8sU0FBUyxNQUFNO0FBQUEsTUFDcEQ7QUFDQSxXQUFLLE1BQU0sR0FBRyxVQUFVLEtBQUssYUFBYTtBQUMxQyxXQUFLLE9BQU8sS0FBSyxZQUFZLE1BQU07QUFDakMsWUFBSSxLQUFLLGVBQWU7QUFDdEIsZUFBSyxNQUFNLElBQUksVUFBVSxLQUFLLGFBQWE7QUFBQSxRQUM3QztBQUFBLE1BQ0YsQ0FBQztBQUdELFdBQUssTUFBTSxHQUFHLGVBQWUsQ0FBQyxZQUFrQztBQUM5RCxhQUFLLFdBQVcsUUFBUTtBQUN4QixhQUFLLFdBQVcsUUFBUTtBQUFBLE1BQzFCLENBQUM7QUFFRCxXQUFLLE1BQU0sR0FBRyxlQUFlLENBQUMsWUFBa0M7QUFDOUQsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLFdBQVcsUUFBUTtBQUN4QixhQUFLLFdBQVcsUUFBUTtBQUN4QixhQUFLLGdCQUFnQixRQUFRLEdBQUcsUUFBUSxDQUFDO0FBQUEsTUFDM0MsQ0FBQztBQUdELFdBQUssa0JBQWtCO0FBQUEsSUFDekI7QUFBQSxJQUVRLGNBQWMsT0FBZSxRQUFzQjtBQUN6RCxZQUFNLGFBQWEsU0FBUyxRQUFRO0FBQ3BDLFlBQU0sVUFBVSxRQUFRLE1BQU0sS0FBSztBQUNuQyxZQUFNLE1BQU0sYUFBYSxLQUFLO0FBQzlCLFlBQU0sVUFBVSxLQUFLLElBQUksS0FBSyxTQUFTLFVBQVUsR0FBRztBQUVwRCxVQUFJO0FBQ0osVUFBSTtBQUNKLFVBQUk7QUFDSixVQUFJO0FBQ0osVUFBSTtBQUNKLFVBQUk7QUFDSixVQUFJO0FBRUosVUFBSSxZQUFZO0FBRWQsY0FBTSxZQUFZLFVBQVU7QUFDNUIsbUJBQVcsS0FBSyxJQUFJLFFBQVEsTUFBTSxZQUFZLE1BQU0sR0FBRztBQUN2RCxpQkFBUyxRQUFRO0FBQ2pCLGlCQUFTLFVBQVUsWUFBWTtBQUUvQixpQkFBUyxRQUFRLE1BQU07QUFDdkIsaUJBQVMsS0FBSyxJQUFJLEtBQUssVUFBVSxJQUFJO0FBQ3JDLGlCQUFTO0FBQ1QsaUJBQVMsU0FBUyxTQUFTO0FBQUEsTUFDN0IsT0FBTztBQUVMLGNBQU0sWUFBWSxRQUFRO0FBQzFCLG1CQUFXLEtBQUssSUFBSSxZQUFZLE1BQU0sVUFBVSxNQUFNLEdBQUc7QUFDekQsaUJBQVMsWUFBWTtBQUNyQixpQkFBUyxVQUFVLFVBQVU7QUFFN0IsaUJBQVMsS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssUUFBUSxJQUFJLENBQUM7QUFDbEQsaUJBQVMsS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssVUFBVSxJQUFJLENBQUM7QUFDcEQsaUJBQVMsUUFBUSxTQUFTO0FBQzFCLGlCQUFTLFdBQVcsVUFBVSxVQUFVO0FBQUEsTUFDMUM7QUFFQSxXQUFLLFNBQVM7QUFBQSxRQUNaO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQSxVQUFVLFdBQVc7QUFBQSxRQUNyQjtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUssU0FBUztBQUNoQixhQUFLLFFBQVEsWUFBWSxRQUFRLEtBQUssU0FBUyxHQUFHO0FBQ2xELGNBQU0sT0FBTyxLQUFLLFFBQVEsU0FBUztBQUNuQyxjQUFNLE9BQU8sS0FBSyxRQUFRLFVBQVU7QUFDcEMsY0FBTSxhQUFhLEtBQUssSUFBSSxRQUFRLE1BQU0sU0FBUyxJQUFJLElBQUk7QUFDM0QsYUFBSyxRQUFRLFNBQVMsVUFBVTtBQUFBLE1BQ2xDO0FBR0EsWUFBTSxXQUFXLFNBQVMsV0FBVyxPQUFPLGFBQWEsS0FBSztBQUM5RCxXQUFLLGdCQUFnQixZQUFZLFFBQVEsS0FBSyxJQUFJLFVBQVUsYUFBYSxTQUFTLEtBQUssU0FBUyxFQUFFLENBQUM7QUFDbkcsV0FBSyxnQkFBZ0IsWUFBWSxhQUFhLFNBQVMsTUFBTTtBQUFBLElBQy9EO0FBQUEsSUFFTyxjQUFjLFFBQTBDO0FBQzdELFlBQU0sTUFBTSxLQUFLLE1BQU0sU0FBUyxRQUFRO0FBQ3hDLFlBQU0sTUFBTSxTQUFTO0FBQ3JCLFlBQU0sRUFBRSxRQUFRLFFBQVEsVUFBVSxTQUFTLElBQUksS0FBSztBQUNwRCxZQUFNLE9BQU8sU0FBUyxXQUFXO0FBQ2pDLFlBQU0sTUFBTSxTQUFTLFdBQVc7QUFDaEMsYUFBTztBQUFBLFFBQ0wsR0FBRyxRQUFRLE1BQU0sT0FBTztBQUFBLFFBQ3hCLEdBQUcsT0FBTyxNQUFNLE9BQU87QUFBQSxNQUN6QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGdCQUFnQixJQUFZLElBQWtCO0FBQ3BELFVBQUksS0FBSyxJQUFJLFdBQVcsYUFBYSxLQUFLLElBQUksT0FBUTtBQUd0RCxVQUFJLGtCQUFpQztBQUNyQyxVQUFJLGNBQWM7QUFDbEIsaUJBQVcsS0FBSyxLQUFLLElBQUksU0FBUztBQUNoQyxjQUFNLElBQUksS0FBSyxNQUFNLEtBQUssRUFBRSxTQUFTLEtBQUssRUFBRSxPQUFPO0FBQ25ELFlBQUksSUFBSSxhQUFhO0FBQ25CLHdCQUFjO0FBQ2QsNEJBQWtCLEVBQUU7QUFBQSxRQUN0QjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLG9CQUFvQixNQUFNO0FBQzVCLGFBQUssSUFBSSxrQkFBa0IsaUJBQWlCLENBQUMsUUFBUSxLQUFLLGNBQWMsR0FBRyxDQUFDO0FBQzVFO0FBQUEsTUFDRjtBQUdBLFlBQU0sRUFBRSxRQUFRLFFBQVEsVUFBVSxTQUFTLElBQUksS0FBSztBQUNwRCxZQUFNLE9BQU8sU0FBUyxXQUFXO0FBQ2pDLFlBQU0sTUFBTSxTQUFTLFdBQVc7QUFDaEMsVUFBSSxNQUFNLFFBQVEsTUFBTSxPQUFPLFlBQVksTUFBTSxPQUFPLE1BQU0sTUFBTSxVQUFVO0FBQzVFLGNBQU0sTUFBTSxLQUFLLE9BQU8sS0FBSyxRQUFRLFFBQVE7QUFDN0MsY0FBTSxNQUFNLEtBQUssT0FBTyxLQUFLLE9BQU8sUUFBUTtBQUM1QyxZQUFJLE9BQU8sS0FBSyxNQUFNLFlBQVksT0FBTyxLQUFLLE1BQU0sVUFBVTtBQUM1RCxnQkFBTSxTQUFTLE1BQU0sV0FBVztBQUNoQyxlQUFLLElBQUksZ0JBQWdCLFFBQVEsQ0FBQyxRQUFRLEtBQUssY0FBYyxHQUFHLENBQUM7QUFBQSxRQUNuRTtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFQSxPQUFPLE9BQWUsT0FBcUI7QUFDekMsWUFBTSxLQUFLLEtBQUssSUFBSSxRQUFRLEtBQU0sSUFBSTtBQUN0QyxXQUFLLFlBQVk7QUFHakIsVUFBSSxLQUFLLFNBQVM7QUFDaEIsYUFBSyxRQUFRLFlBQVksS0FBSyxJQUFJLEtBQUssV0FBVyxJQUFJLElBQUksSUFBSTtBQUFBLE1BQ2hFO0FBR0EsV0FBSyxJQUFJLEtBQUssRUFBRTtBQUdoQixXQUFLLE1BQU0sTUFBTTtBQUNqQixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLGNBQWM7QUFDbkIsV0FBSyxjQUFjO0FBQ25CLFdBQUssZ0JBQWdCO0FBQUEsSUFDdkI7QUFBQSxJQUVRLG9CQUEwQjtBQUNoQyxZQUFNLElBQUksS0FBSztBQUNmLFFBQUUsTUFBTTtBQUVSLFlBQU0sRUFBRSxRQUFRLFFBQVEsVUFBVSxTQUFTLElBQUksS0FBSztBQUNwRCxZQUFNLE9BQU8sU0FBUyxXQUFXO0FBQ2pDLFlBQU0sTUFBTSxTQUFTLFdBQVc7QUFDaEMsWUFBTSxhQUFhLEtBQUssSUFBSSxxQkFBcUI7QUFDakQsWUFBTSxZQUFhLFdBQVcsT0FBUTtBQUd0QyxVQUFJLEtBQUssSUFBSSxzQkFBc0IsUUFBUTtBQUN6QyxjQUFNLFFBQVEsT0FBTyxPQUFPLEtBQUssSUFBSSxLQUFLLFdBQVcsQ0FBQztBQUN0RCxVQUFFLFVBQVUsR0FBRyxPQUFVLEtBQUs7QUFDOUIsVUFBRSxrQkFBa0IsT0FBTyxJQUFJLE1BQU0sSUFBSSxXQUFXLElBQUksV0FBVyxJQUFJLEVBQUU7QUFBQSxNQUMzRTtBQUdBLFFBQUUsVUFBVSxRQUFVLElBQUk7QUFDMUIsUUFBRSxXQUFXLFFBQVEsUUFBUSxTQUFTO0FBR3RDLFlBQU0sWUFBWSxPQUFPLE9BQU8sS0FBSyxJQUFJLEtBQUssV0FBVyxHQUFHO0FBQzVELFlBQU0sWUFBWSxLQUFLLElBQUksVUFBVSxTQUFTLFdBQVcsS0FBSyxJQUFJLFVBQVUsY0FBYyxXQUFXO0FBQ3JHLFFBQUUsVUFBVSxHQUFHLFdBQVcsT0FBTyxTQUFTO0FBQzFDLFFBQUUsYUFBYSxRQUFRLFFBQVEsWUFBWSxDQUFDO0FBQzVDLFFBQUUsVUFBVSxLQUFLLFdBQVcsT0FBTyxTQUFTO0FBQzVDLFFBQUUsYUFBYSxRQUFRLFFBQVEsU0FBUztBQUd4QyxRQUFFLFVBQVUsR0FBRyxPQUFVLElBQUk7QUFDN0IsUUFBRSxhQUFhLFFBQVEsUUFBUSxXQUFXLElBQUk7QUFHOUMsWUFBTSxnQkFBZ0Isb0JBQUksSUFBWTtBQUN0QyxZQUFNLGlCQUFpQixLQUFLLElBQUksUUFBUSxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sS0FBSyxJQUFJLGdCQUFnQjtBQUV0RixpQkFBVyxRQUFRLEtBQUssSUFBSSxPQUFPO0FBQ2pDLGNBQU0sS0FBSyxPQUFPLEtBQUssTUFBTTtBQUM3QixjQUFNLEtBQUssTUFBTSxLQUFLLE1BQU07QUFDNUIsY0FBTSxLQUFLLEtBQUssV0FBVztBQUMzQixjQUFNLEtBQUssS0FBSyxXQUFXO0FBQzNCLGNBQU0sUUFBUTtBQUNkLGNBQU0sSUFBSSxXQUFXLFFBQVE7QUFFN0IsWUFBSSxDQUFDLEtBQUssVUFBVSxDQUFDLEtBQUssU0FBUztBQUVqQyxZQUFFLFVBQVUsR0FBRyxTQUFVLElBQUk7QUFDN0IsWUFBRSxrQkFBa0IsS0FBSyxPQUFPLEtBQUssT0FBTyxHQUFHLEdBQUcsQ0FBQztBQUFBLFFBQ3JELE9BQU87QUFFTCxjQUFJLFlBQVk7QUFDaEIsY0FBSSxZQUFZO0FBQ2hCLGNBQUksY0FBYztBQUNsQixjQUFJLGNBQWMsS0FBSyxTQUFTLE9BQU87QUFFdkMsY0FBSSxLQUFLLFdBQVc7QUFDbEIsd0JBQVk7QUFDWix3QkFBWTtBQUNaLDBCQUFjO0FBQ2QsMEJBQWM7QUFBQSxVQUNoQixXQUFXLEtBQUssU0FBUztBQUN2QixrQkFBTSxPQUFPLGFBQWEsS0FBSyxPQUFPO0FBQ3RDLHdCQUFZLEtBQUs7QUFDakIsd0JBQVksT0FBTyxLQUFLLGNBQWM7QUFDdEMsMEJBQWMsS0FBSztBQUNuQiwwQkFBYztBQUFBLFVBQ2hCO0FBR0EsZ0JBQU0sY0FDSixnQkFBZ0IsY0FDaEIsZUFBZSxZQUFZLEtBQUssV0FDaEMsQ0FBQyxLQUFLO0FBRVIsY0FBSSxLQUFLLE9BQU8sS0FBSyxJQUFJLGtCQUFrQixhQUFhO0FBQ3RELGtCQUFNLE9BQU8sT0FBTyxPQUFPLEtBQUssSUFBSSxLQUFLLFdBQVcsQ0FBQztBQUNyRCxjQUFFLFVBQVUsS0FBSyxVQUFVLElBQUk7QUFDL0IsY0FBRSxrQkFBa0IsS0FBSyxRQUFRLEdBQUcsS0FBSyxRQUFRLEdBQUcsSUFBSSxHQUFHLElBQUksR0FBRyxDQUFDO0FBQUEsVUFDckU7QUFFQSxjQUFJLEtBQUssZUFBZSxHQUFHO0FBQ3pCLGNBQUUsVUFBVSxLQUFLLFVBQVUsS0FBSyxlQUFlLElBQUk7QUFDbkQsY0FBRSxrQkFBa0IsS0FBSyxRQUFRLEdBQUcsS0FBSyxRQUFRLEdBQUcsSUFBSSxHQUFHLElBQUksR0FBRyxDQUFDO0FBQUEsVUFDckU7QUFFQSxZQUFFLFVBQVUsV0FBVyxTQUFTO0FBQ2hDLFlBQUUsZ0JBQWdCLEtBQUssT0FBTyxLQUFLLE9BQU8sR0FBRyxHQUFHLENBQUM7QUFDakQsWUFBRSxVQUFVLEtBQUssYUFBYSxjQUFjLEtBQUssY0FBYyxHQUFHO0FBQ2xFLFlBQUUsa0JBQWtCLEtBQUssT0FBTyxLQUFLLE9BQU8sR0FBRyxHQUFHLENBQUM7QUFBQSxRQUNyRDtBQUdBLFlBQUksS0FBSyxTQUFTO0FBQ2hCLHdCQUFjLElBQUksS0FBSyxFQUFFO0FBQ3pCLGdCQUFNLE9BQU8sYUFBYSxLQUFLLE9BQU87QUFDdEMsY0FBSSxTQUFTLEtBQUssWUFBWSxJQUFJLEtBQUssRUFBRTtBQUN6QyxjQUFJLENBQUMsUUFBUTtBQUNYLHFCQUFTLEtBQUssSUFBSSxNQUFNLElBQUksSUFBSSxLQUFLLFVBQVUsRUFBRSxTQUFTLENBQUM7QUFDM0QsaUJBQUssWUFBWSxJQUFJLEtBQUssSUFBSSxNQUFNO0FBQUEsVUFDdEMsV0FBVyxPQUFPLFFBQVEsUUFBUSxLQUFLLFlBQVk7QUFDakQsbUJBQU8sV0FBVyxLQUFLLFVBQVU7QUFBQSxVQUNuQztBQUVBLGdCQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssV0FBVyxNQUFNLEtBQUssS0FBSyxHQUFHLElBQUk7QUFDNUQsZ0JBQU0sZ0JBQWdCLFlBQVksS0FBSyxZQUFZLE9BQU87QUFDMUQsZ0JBQU0sUUFBUSxnQkFBZ0I7QUFDOUIsaUJBQU8sWUFBWSxJQUFJLEtBQUssR0FBRztBQUMvQixpQkFBTyxTQUFTLFNBQVMsSUFBSSxLQUFLLGNBQWMsS0FBSztBQUNyRCxpQkFBTyxTQUFTLEtBQUssWUFBWSxPQUFPLElBQUk7QUFHNUMsY0FBSSxRQUFRLEtBQUssV0FBVyxJQUFJLEtBQUssRUFBRTtBQUN2QyxjQUFJLENBQUMsT0FBTztBQUNWLG9CQUFRLEtBQUssSUFDVixLQUFLLElBQUksSUFBSSxLQUFLLFFBQVE7QUFBQSxjQUN6QixZQUFZO0FBQUEsY0FDWixVQUFVO0FBQUEsY0FDVixXQUFXO0FBQUEsY0FDWCxPQUFPO0FBQUEsY0FDUCxRQUFRO0FBQUEsY0FDUixpQkFBaUI7QUFBQSxZQUNuQixDQUFDLEVBQ0EsVUFBVSxLQUFLLEdBQUcsRUFDbEIsU0FBUyxDQUFDO0FBQ2IsaUJBQUssV0FBVyxJQUFJLEtBQUssSUFBSSxLQUFLO0FBQUEsVUFDcEM7QUFDQSxnQkFBTSxRQUFRLEtBQUssWUFBWSxXQUFNLEtBQUssTUFBTTtBQUNoRCxnQkFBTSxTQUFTLEtBQUssWUFBWSxZQUFZLFNBQVM7QUFDckQsZ0JBQU0sWUFBWSxLQUFLLFdBQVcsTUFBTSxLQUFLLFdBQVcsSUFBSTtBQUM1RCxnQkFBTSxTQUFTLEtBQUssWUFBWSxNQUFNLElBQUk7QUFBQSxRQUM1QztBQUFBLE1BQ0Y7QUFHQSxpQkFBVyxDQUFDLEtBQUssRUFBRSxLQUFLLEtBQUssWUFBWSxRQUFRLEdBQUc7QUFDbEQsWUFBSSxDQUFDLGNBQWMsSUFBSSxHQUFHLEdBQUc7QUFDM0IsYUFBRyxRQUFRO0FBQ1gsZUFBSyxZQUFZLE9BQU8sR0FBRztBQUMzQixlQUFLLFdBQVcsSUFBSSxHQUFHLEdBQUcsUUFBUTtBQUNsQyxlQUFLLFdBQVcsT0FBTyxHQUFHO0FBQUEsUUFDNUI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsb0JBQTBCO0FBQ2hDLFlBQU0sWUFBWSxvQkFBSSxJQUFZO0FBQ2xDLFlBQU0sRUFBRSxRQUFRLFFBQVEsVUFBVSxTQUFTLElBQUksS0FBSztBQUVwRCxpQkFBVyxNQUFNLEtBQUssSUFBSSxhQUFhO0FBQ3JDLGtCQUFVLElBQUksR0FBRyxFQUFFO0FBQ25CLGNBQU0sU0FBUyxLQUFLLGNBQWMsR0FBRyxZQUFZO0FBQ2pELGNBQU0sS0FBSyxTQUFTLEdBQUcsVUFBVSxXQUFXO0FBQzVDLGNBQU0sS0FBSyxTQUFTLEdBQUcsVUFBVSxXQUFXO0FBQzVDLGNBQU0sSUFBSSxjQUFBQSxRQUFPLEtBQUssT0FBTyxNQUFNLE1BQU0sS0FBSyxJQUFJLEdBQUcsR0FBRyxRQUFRLENBQUM7QUFDakUsY0FBTSxJQUFJLGNBQUFBLFFBQU8sS0FBSyxPQUFPLElBQUksT0FBTyxHQUFHLENBQUM7QUFDNUMsY0FBTSxJQUFJLGNBQUFBLFFBQU8sS0FBSyxPQUFPLElBQUksT0FBTyxHQUFHLENBQUM7QUFFNUMsY0FBTSxPQUFPLGFBQWEsR0FBRyxJQUFJO0FBRWpDLGFBQUssTUFBTSxVQUFVLEdBQUcsS0FBSyxVQUFVLFFBQVEsSUFBSSxJQUFJLElBQUk7QUFDM0QsYUFBSyxNQUFNLFlBQVksR0FBRyxHQUFHLGNBQUFBLFFBQU8sS0FBSyxPQUFPLElBQUksT0FBTyxHQUFHLEtBQUssSUFBSSxHQUFHLElBQUksSUFBSSxDQUFDLEdBQUcsY0FBQUEsUUFBTyxLQUFLLE9BQU8sSUFBSSxPQUFPLEdBQUcsS0FBSyxJQUFJLEdBQUcsSUFBSSxJQUFJLENBQUMsQ0FBQztBQUU3SSxZQUFJLFNBQVMsS0FBSyxlQUFlLElBQUksR0FBRyxFQUFFO0FBQzFDLFlBQUksQ0FBQyxRQUFRO0FBQ1gsbUJBQVMsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLEtBQUssVUFBVSxFQUFFLFNBQVMsQ0FBQztBQUN6RCxlQUFLLGVBQWUsSUFBSSxHQUFHLElBQUksTUFBTTtBQUFBLFFBQ3ZDO0FBQ0EsZUFBTyxZQUFZLEdBQUcsQ0FBQztBQUN2QixjQUFNLEtBQU0sWUFBWSxPQUFPLElBQUksUUFBUztBQUM1QyxlQUFPLFNBQVMsRUFBRTtBQUNsQixlQUFPLFlBQVksSUFBSSxLQUFLLEtBQUssR0FBRztBQUFBLE1BQ3RDO0FBRUEsaUJBQVcsQ0FBQyxJQUFJLEVBQUUsS0FBSyxLQUFLLGVBQWUsUUFBUSxHQUFHO0FBQ3BELFlBQUksQ0FBQyxVQUFVLElBQUksRUFBRSxHQUFHO0FBQ3RCLGFBQUcsUUFBUTtBQUNYLGVBQUssZUFBZSxPQUFPLEVBQUU7QUFBQSxRQUMvQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxnQkFBc0I7QUFDNUIsWUFBTSxZQUFZLG9CQUFJLElBQVk7QUFDbEMsWUFBTSxFQUFFLFFBQVEsUUFBUSxVQUFVLFdBQVcsSUFBSSxLQUFLO0FBQ3RELFlBQU0sYUFBYSxXQUFXO0FBQzlCLFlBQU0sZ0JBQWdCLGFBQWEsS0FBSztBQUV4QyxpQkFBVyxLQUFLLEtBQUssSUFBSSxTQUFTO0FBQ2hDLGtCQUFVLElBQUksRUFBRSxFQUFFO0FBQ2xCLGNBQU0sSUFBSSxhQUFhLEVBQUU7QUFDekIsVUFBRSxVQUFVLFNBQVMsS0FBSyxJQUFJLEVBQUUsS0FBSyxJQUFJO0FBQ3pDLFVBQUUsVUFBVSxTQUFTLEtBQUssSUFBSSxFQUFFLEtBQUssSUFBSTtBQUV6QyxjQUFNLGFBQWEsS0FBSyxJQUFJLHFCQUFxQixFQUFFO0FBQ25ELGNBQU0sWUFDSixFQUFFLGNBQWMsRUFBRSxVQUFVLGFBQWEsRUFBRSxPQUFPLEVBQUUsV0FBVztBQUdqRSxZQUFJLEtBQUssSUFBSSxzQkFBc0IsV0FBVztBQUM1QyxnQkFBTSxRQUFRLE1BQU0sTUFBTSxLQUFLLElBQUksS0FBSyxXQUFXLENBQUM7QUFDcEQsZUFBSyxNQUFNLFVBQVUsS0FBSyxVQUFVLEtBQUs7QUFDekMsZUFBSyxNQUFNLGFBQWEsRUFBRSxTQUFTLEVBQUUsU0FBUyxnQkFBZ0IsSUFBSTtBQUFBLFFBQ3BFO0FBR0EsY0FBTSxZQUFZLElBQUksT0FBTyxLQUFLLElBQUksS0FBSyxXQUFXLElBQUksRUFBRSxFQUFFO0FBQzlELGFBQUssTUFBTSxVQUFVLFdBQVcsYUFBYSxPQUFPLElBQUk7QUFDeEQsYUFBSyxNQUFNLFdBQVcsRUFBRSxTQUFTLEVBQUUsU0FBUyxnQkFBZ0IsT0FBTyxTQUFTO0FBQzVFLGFBQUssTUFBTSxVQUFVLGFBQWEsSUFBSSxLQUFLLGFBQWEsV0FBVyxXQUFXLElBQUk7QUFDbEYsYUFBSyxNQUFNLGFBQWEsRUFBRSxTQUFTLEVBQUUsU0FBUyxnQkFBZ0IsTUFBTSxTQUFTO0FBRzdFLFlBQUksWUFBWTtBQUNkLGVBQUssTUFBTSxVQUFVLEdBQUcsV0FBVyxJQUFJO0FBQ3ZDLGVBQUssTUFBTSxZQUFZLEVBQUUsU0FBUyxFQUFFLFNBQVMsS0FBSyxVQUFVLEtBQUssUUFBUTtBQUFBLFFBQzNFO0FBRUEsWUFBSSxTQUFTLEtBQUssY0FBYyxJQUFJLEVBQUUsRUFBRTtBQUN4QyxZQUFJLENBQUMsUUFBUTtBQUNYLG1CQUFTLEtBQUssSUFBSSxNQUFNLEVBQUUsU0FBUyxFQUFFLFNBQVMsZ0JBQWdCLEVBQUUsU0FBUyxDQUFDO0FBQzFFLGVBQUssY0FBYyxJQUFJLEVBQUUsSUFBSSxNQUFNO0FBQUEsUUFDckM7QUFDQSxlQUFPLFlBQVksRUFBRSxTQUFTLEVBQUUsT0FBTztBQUN2QyxlQUFPLFNBQVUsZ0JBQWdCLE9BQVEsYUFBYSxPQUFPLEVBQUk7QUFDakUsZUFBTyxZQUFZLEtBQUssV0FBVyxNQUFNLEVBQUUsRUFBRTtBQUM3QyxZQUFJLEVBQUUsY0FBYyxFQUFFLFNBQVM7QUFDN0IsaUJBQU8sUUFBUSxhQUFhLEVBQUUsT0FBTyxFQUFFLFFBQVE7QUFBQSxRQUNqRCxPQUFPO0FBQ0wsaUJBQU8sVUFBVTtBQUFBLFFBQ25CO0FBR0EsY0FBTSxRQUFRLEVBQUUsY0FBYyxFQUFFLFVBQVUsYUFBYSxFQUFFLE9BQU8sRUFBRSxTQUFTO0FBQzNFLFlBQUksUUFBUSxLQUFLLGFBQWEsSUFBSSxFQUFFLEVBQUU7QUFDdEMsWUFBSSxDQUFDLE9BQU87QUFDVixrQkFBUSxLQUFLLElBQ1YsS0FBSyxFQUFFLFNBQVMsRUFBRSxTQUFTLE9BQU87QUFBQSxZQUNqQyxZQUFZO0FBQUEsWUFDWixVQUFVO0FBQUEsWUFDVixXQUFXO0FBQUEsWUFDWCxPQUFPO0FBQUEsWUFDUCxRQUFRO0FBQUEsWUFDUixpQkFBaUI7QUFBQSxVQUNuQixDQUFDLEVBQ0EsVUFBVSxLQUFLLEdBQUcsRUFDbEIsU0FBUyxDQUFDO0FBQ2IsZUFBSyxhQUFhLElBQUksRUFBRSxJQUFJLEtBQUs7QUFBQSxRQUNuQztBQUNBLGNBQU0sUUFBUSxLQUFLO0FBQ25CLGNBQU0sWUFBWSxFQUFFLFNBQVMsRUFBRSxPQUFPO0FBQUEsTUFDeEM7QUFFQSxpQkFBVyxDQUFDLElBQUksRUFBRSxLQUFLLEtBQUssY0FBYyxRQUFRLEdBQUc7QUFDbkQsWUFBSSxDQUFDLFVBQVUsSUFBSSxFQUFFLEdBQUc7QUFDdEIsYUFBRyxRQUFRO0FBQ1gsZUFBSyxjQUFjLE9BQU8sRUFBRTtBQUM1QixlQUFLLGFBQWEsSUFBSSxFQUFFLEdBQUcsUUFBUTtBQUNuQyxlQUFLLGFBQWEsT0FBTyxFQUFFO0FBQUEsUUFDN0I7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsZ0JBQXNCO0FBQzVCLFlBQU0sS0FBSyxLQUFLO0FBS2hCLGlCQUFXLEtBQUssS0FBSyxJQUFJLFNBQVM7QUFDaEMsV0FBRyxVQUFVLElBQUksRUFBRSxRQUFRLEtBQUssRUFBRSxVQUFVLEVBQUUsUUFBUSxJQUFJO0FBQzFELFdBQUcsYUFBYSxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsTUFBTTtBQUFBLE1BQ3BDO0FBR0EsaUJBQVcsS0FBSyxLQUFLLElBQUksT0FBTztBQUM5QixjQUFNLElBQUksS0FBSyxJQUFJLEdBQUcsRUFBRSxPQUFPLEVBQUUsT0FBTztBQUN4QyxXQUFHLFVBQVUsSUFBSSxHQUFHLEVBQUUsVUFBVSxJQUFJLElBQUk7QUFDeEMsV0FBRyxZQUFZLEVBQUUsSUFBSSxFQUFFLElBQUksRUFBRSxJQUFJLEVBQUUsRUFBRTtBQUNyQyxXQUFHLFVBQVUsS0FBSyxVQUFVLElBQUksSUFBSTtBQUNwQyxXQUFHLFlBQVksRUFBRSxJQUFJLEVBQUUsSUFBSSxFQUFFLElBQUksRUFBRSxFQUFFO0FBQUEsTUFDdkM7QUFHQSxhQUFPLEtBQUssYUFBYSxTQUFTLEtBQUssSUFBSSxTQUFTLFFBQVE7QUFDMUQsY0FBTSxNQUFNLEtBQUssSUFDZCxLQUFLLEdBQUcsR0FBRyxJQUFJO0FBQUEsVUFDZCxZQUFZO0FBQUEsVUFDWixVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsVUFDWCxPQUFPO0FBQUEsVUFDUCxRQUFRO0FBQUEsVUFDUixpQkFBaUI7QUFBQSxRQUNuQixDQUFDLEVBQ0EsVUFBVSxLQUFLLEdBQUcsRUFDbEIsU0FBUyxFQUFFO0FBQ2QsYUFBSyxhQUFhLEtBQUssR0FBRztBQUFBLE1BQzVCO0FBRUEsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLGFBQWEsUUFBUSxLQUFLO0FBQ2pELGNBQU0sTUFBTSxLQUFLLGFBQWEsQ0FBQztBQUMvQixjQUFNLElBQUksS0FBSyxJQUFJLFNBQVMsQ0FBQztBQUM3QixZQUFJLEdBQUc7QUFDTCxjQUFJLFdBQVcsSUFBSTtBQUNuQixjQUFJLFlBQVksRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUN4QixjQUFJLFFBQVEsRUFBRSxJQUFJO0FBQ2xCLGNBQUksU0FBUyxFQUFFLFFBQVE7QUFDdkIsY0FBSSxTQUFTLEtBQUssSUFBSSxHQUFJLEVBQUUsT0FBTyxFQUFFLFVBQVcsR0FBRyxDQUFDO0FBQUEsUUFDdEQsT0FBTztBQUNMLGNBQUksV0FBVyxLQUFLO0FBQUEsUUFDdEI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFlBQU0sSUFBSSxLQUFLO0FBQ2YsUUFBRSxNQUFNO0FBR1IsWUFBTSxFQUFFLFFBQVEsUUFBUSxRQUFRLFFBQVEsV0FBVyxJQUFJLEtBQUs7QUFHNUQsUUFBRSxVQUFVLFFBQVUsSUFBSTtBQUMxQixRQUFFLGdCQUFnQixRQUFRLFFBQVEsUUFBUSxRQUFRLEVBQUU7QUFHcEQsVUFBSSxLQUFLLElBQUksc0JBQXNCLFNBQVM7QUFDMUMsY0FBTSxRQUFRLE9BQU8sTUFBTSxLQUFLLElBQUksS0FBSyxXQUFXLENBQUM7QUFDckQsVUFBRSxVQUFVLEdBQUcsT0FBVSxLQUFLO0FBQzlCLFVBQUUsa0JBQWtCLFNBQVMsR0FBRyxTQUFTLEdBQUcsU0FBUyxHQUFHLFNBQVMsR0FBRyxFQUFFO0FBQUEsTUFDeEUsT0FBTztBQUNMLFVBQUUsVUFBVSxLQUFLLE9BQVUsSUFBSTtBQUMvQixVQUFFLGtCQUFrQixRQUFRLFFBQVEsUUFBUSxRQUFRLEVBQUU7QUFBQSxNQUN4RDtBQUVBLFlBQU0sT0FBTyxhQUFhLEtBQUs7QUFDL0IsWUFBTSxPQUFPO0FBQ2IsWUFBTSxPQUFPLGFBQWEsS0FBSztBQUMvQixZQUFNLE9BQU8sYUFBYSxLQUFLO0FBRS9CLFlBQU0sUUFBUSxTQUFTO0FBQ3ZCLFlBQU0sUUFBUSxTQUFTO0FBQ3ZCLFlBQU0sUUFBUSxLQUFLLElBQUksSUFBSSxTQUFTLE9BQU8sSUFBSTtBQUMvQyxZQUFNLFFBQVEsS0FBSyxJQUFJLElBQUksU0FBUyxPQUFPLElBQUk7QUFHL0MsV0FBSyxlQUNGLFFBQVEsU0FBUyxNQUFNLGtDQUE2QiwrQ0FBMEMsRUFDOUYsWUFBWSxTQUFTLElBQUksVUFBVSxhQUFhLElBQUksR0FBRyxFQUN2RCxZQUFZLGNBQWMsU0FBUyxNQUFNLFNBQVMsTUFBTTtBQUUzRCxXQUFLLGVBQWUsWUFBWSxTQUFTLElBQUksUUFBUSxRQUFRLEdBQUc7QUFDaEUsV0FBSyxlQUFlLFlBQVksUUFBUSxRQUFRLEtBQUssUUFBUSxRQUFRLENBQUM7QUFHdEUsUUFBRSxVQUFVLEdBQUcsU0FBVSxJQUFJO0FBQzdCLGVBQVMsSUFBSSxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQzNCLGNBQU0sS0FBSyxRQUFTLFFBQVEsSUFBSztBQUNqQyxVQUFFLFlBQVksT0FBTyxJQUFJLFFBQVEsT0FBTyxFQUFFO0FBQUEsTUFDNUM7QUFDQSxlQUFTLElBQUksR0FBRyxLQUFLLEdBQUcsS0FBSztBQUMzQixjQUFNLEtBQUssUUFBUyxRQUFRLElBQUs7QUFDakMsVUFBRSxZQUFZLElBQUksT0FBTyxJQUFJLFFBQVEsS0FBSztBQUFBLE1BQzVDO0FBR0EsUUFBRSxVQUFVLEtBQUssU0FBVSxHQUFHO0FBQzlCLFFBQUUsWUFBWSxPQUFPLE9BQU8sT0FBTyxRQUFRLEtBQUs7QUFDaEQsUUFBRSxZQUFZLE9BQU8sUUFBUSxPQUFPLFFBQVEsT0FBTyxRQUFRLEtBQUs7QUFHaEUsWUFBTSxNQUFNLFFBQVEsY0FBYztBQUNsQyxRQUFFLFVBQVUsS0FBSyxVQUFVLEdBQUc7QUFDOUIsZUFBUyxJQUFJLE9BQU8sSUFBSSxRQUFRLE9BQU8sS0FBSyxHQUFHO0FBQzdDLFVBQUUsWUFBWSxLQUFLLEdBQUcsS0FBSyxLQUFLLElBQUksUUFBUSxPQUFPLElBQUksQ0FBQyxDQUFDO0FBQUEsTUFDM0Q7QUFDQSxXQUFLLGtCQUFrQixZQUFZLEtBQUssUUFBUSxDQUFDO0FBR2pELFFBQUUsVUFBVSxLQUFLLFVBQVUsSUFBSTtBQUMvQixZQUFNLFFBQVE7QUFDZCxlQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSyxHQUFHO0FBQ2pDLGNBQU0sS0FBSyxJQUFJO0FBQ2YsY0FBTSxNQUFNLElBQUksS0FBSztBQUNyQixjQUFNLEtBQUssUUFBUSxLQUFLO0FBQ3hCLGNBQU0sS0FBSyxTQUFTLElBQUksS0FBSyxJQUFJLHdCQUF3QixFQUFFLEtBQUs7QUFDaEUsY0FBTSxLQUFLLFFBQVEsS0FBSztBQUN4QixjQUFNLEtBQUssU0FBUyxJQUFJLEtBQUssSUFBSSx3QkFBd0IsRUFBRSxLQUFLO0FBQ2hFLFVBQUUsWUFBWSxJQUFJLElBQUksSUFBSSxFQUFFO0FBQUEsTUFDOUI7QUFHQSxRQUFFLFVBQVUsS0FBSyxPQUFVLEdBQUc7QUFDOUIsUUFBRSxVQUFVO0FBQ1osZUFBUyxJQUFJLEdBQUcsS0FBSyxPQUFPLEtBQUs7QUFDL0IsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLElBQUksUUFBUSxJQUFJO0FBQ3RCLGNBQU0sSUFBSSxTQUFTLElBQUksS0FBSyxJQUFJLHdCQUF3QixDQUFDLEtBQUs7QUFDOUQsWUFBSSxNQUFNLEVBQUcsR0FBRSxPQUFPLEdBQUcsQ0FBQztBQUFBLFlBQ3JCLEdBQUUsT0FBTyxHQUFHLENBQUM7QUFBQSxNQUNwQjtBQUNBLFFBQUUsV0FBVztBQUdiLFlBQU0sVUFBVSxLQUFLLElBQUk7QUFDekIsVUFBSSxRQUFRLFVBQVUsR0FBRztBQUV2QixVQUFFLFVBQVUsT0FBVSxJQUFJO0FBQzFCLFVBQUUsVUFBVTtBQUNaLFVBQUUsT0FBTyxRQUFRLFFBQVEsQ0FBQyxFQUFFLElBQUksT0FBTyxRQUFRLEtBQUs7QUFDcEQsbUJBQVcsS0FBSyxTQUFTO0FBQ3ZCLFlBQUUsT0FBTyxRQUFRLEVBQUUsSUFBSSxPQUFPLFNBQVMsSUFBSSxFQUFFLFdBQVcsS0FBSztBQUFBLFFBQy9EO0FBQ0EsY0FBTSxPQUFPLFFBQVEsUUFBUSxTQUFTLENBQUM7QUFDdkMsVUFBRSxPQUFPLFFBQVEsS0FBSyxJQUFJLE9BQU8sUUFBUSxLQUFLO0FBQzlDLFVBQUUsVUFBVTtBQUNaLFVBQUUsU0FBUztBQUdYLFVBQUUsVUFBVSxHQUFHLE9BQVUsSUFBSTtBQUM3QixVQUFFLFVBQVU7QUFDWixnQkFBUSxRQUFRLENBQUMsR0FBRyxRQUFRO0FBQzFCLGdCQUFNLEtBQUssUUFBUSxFQUFFLElBQUk7QUFDekIsZ0JBQU0sS0FBSyxTQUFTLElBQUksRUFBRSxXQUFXO0FBQ3JDLGNBQUksUUFBUSxFQUFHLEdBQUUsT0FBTyxJQUFJLEVBQUU7QUFBQSxjQUN6QixHQUFFLE9BQU8sSUFBSSxFQUFFO0FBQUEsUUFDdEIsQ0FBQztBQUNELFVBQUUsV0FBVztBQUdiLFVBQUUsVUFBVSxLQUFLLFNBQVUsSUFBSTtBQUMvQixVQUFFLFVBQVU7QUFDWixnQkFBUSxRQUFRLENBQUMsR0FBRyxRQUFRO0FBQzFCLGdCQUFNLEtBQUssUUFBUSxFQUFFLElBQUk7QUFDekIsZ0JBQU0sS0FBSyxTQUFTLElBQUksRUFBRSxXQUFXO0FBQ3JDLGNBQUksUUFBUSxFQUFHLEdBQUUsT0FBTyxJQUFJLEVBQUU7QUFBQSxjQUN6QixHQUFFLE9BQU8sSUFBSSxFQUFFO0FBQUEsUUFDdEIsQ0FBQztBQUNELFVBQUUsV0FBVztBQUdiLGNBQU0sS0FBSyxRQUFRLEtBQUssSUFBSTtBQUM1QixjQUFNLEtBQUssU0FBUyxJQUFJLEtBQUssV0FBVztBQUN4QyxjQUFNLE9BQU8sTUFBTSxLQUFLLElBQUksS0FBSyxXQUFXLENBQUMsSUFBSTtBQUNqRCxVQUFFLFVBQVUsT0FBVSxJQUFJO0FBQzFCLFVBQUUsV0FBVyxJQUFJLElBQUksT0FBTyxDQUFDO0FBQzdCLFVBQUUsVUFBVSxVQUFVLENBQUM7QUFDdkIsVUFBRSxXQUFXLElBQUksSUFBSSxJQUFJO0FBQUEsTUFDM0I7QUFHQSxZQUFNLFVBQVUsYUFBYSxTQUFTLFNBQVMsS0FBSyxTQUFTLFNBQVM7QUFDdEUsV0FBSyxtQkFBbUIsWUFBWSxTQUFTLElBQUksV0FBVyxhQUFhLElBQUksR0FBRztBQUNoRixXQUFLLHFCQUFxQjtBQUFBLFFBQ3hCLGFBQWEsU0FBUyxTQUFTLE1BQU0sU0FBUztBQUFBLFFBQzlDO0FBQUEsTUFDRjtBQUVBLFlBQU0sYUFBYSxLQUFLLElBQUksNEJBQTRCLEVBQUUsUUFBUSxDQUFDO0FBQ25FLFlBQU0sVUFBVSxLQUFLLE1BQU0sS0FBSyxJQUFJLGVBQWUsR0FBRztBQUN0RCxZQUFNLFlBQVksS0FBSyxNQUFNLEtBQUssSUFBSSxxQkFBcUIsSUFBSSxHQUFHO0FBQ2xFLFdBQUssbUJBQ0YsUUFBUSxLQUFLLFVBQVUsT0FBTyxPQUFPLFFBQVEsU0FBUyxHQUFHLEVBQ3pEO0FBQUEsUUFDQyxhQUFhLFNBQVMsU0FBUyxLQUFLLFNBQVMsU0FBUztBQUFBLFFBQ3RELGFBQWEsU0FBUyxJQUFJLFVBQVU7QUFBQSxNQUN0QyxFQUNDLFVBQVUsR0FBRyxDQUFDLEVBQ2QsWUFBWSxhQUFhLFNBQVMsUUFBUTtBQUFBLElBQy9DO0FBQUEsRUFDRjs7O0FJNXVCQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFNLE1BQU0sV0FBVyxjQUFjLFFBQVEsR0FBRztBQUNoRCxVQUFJLFFBQVEsUUFBUSxRQUFRLE9BQVcsUUFBTztBQUM5QyxhQUFPLEtBQUssTUFBTSxHQUFHO0FBQUEsSUFDdkIsUUFBUTtBQUNOLGFBQU87QUFBQSxJQUNUO0FBQUEsRUFDRjtBQUVBLFdBQVMsa0JBQWtCLEtBQWEsT0FBc0I7QUFDNUQsUUFBSTtBQUNGLFVBQUksVUFBVSxRQUFXO0FBQ3ZCLG1CQUFXLGNBQWMsV0FBVyxHQUFHO0FBQ3ZDO0FBQUEsTUFDRjtBQUNBLFlBQU0sYUFBYSxLQUFLLFVBQVUsS0FBSztBQUN2QyxVQUFJLGVBQWUsUUFBVztBQUM1QixtQkFBVyxjQUFjLFFBQVEsS0FBSyxVQUFVO0FBQUEsTUFDbEQ7QUFBQSxJQUNGLFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjtBQU1BLGlCQUFzQixVQUFhLEtBQWEsY0FBNkI7QUFDM0UsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsY0FBTSxRQUFRLE1BQU07QUFBQSxVQUFnQjtBQUFBLFVBQVMsTUFDM0MsUUFBUSxJQUFPLEtBQUssWUFBWTtBQUFBLFFBQ2xDO0FBQ0EsZUFBTyxVQUFVLFFBQVEsVUFBVSxTQUFZLGVBQWU7QUFBQSxNQUNoRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxXQUFPLGlCQUFpQixLQUFLLFlBQVk7QUFBQSxFQUMzQztBQU1BLGlCQUFzQixVQUFhLEtBQWEsT0FBc0I7QUFDcEUsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsZUFBTyxNQUFNLGdCQUFnQixTQUFTLE1BQU0sUUFBUSxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQUEsTUFDckUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0Esc0JBQWtCLEtBQUssS0FBSztBQUM1QixXQUFPO0FBQUEsRUFDVDs7O0FDeEZBLFdBQVMsUUFBUSxHQUFtQjtBQUNsQyxXQUFPLE9BQU8sU0FBUyxDQUFDLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxDQUFDLElBQUk7QUFBQSxFQUM1RDtBQUVBLGlCQUFlLGNBQWMsS0FBc0M7QUFDakUsVUFBTSxNQUFNLE1BQU0sVUFBMEIsS0FBSyxJQUFJO0FBQ3JELFdBQU8sT0FBTyxRQUFRLFlBQVksTUFBTTtBQUFBLEVBQzFDO0FBRUEsV0FBUyxlQUFlLEtBQWEsT0FBc0I7QUFDekQsU0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLEVBQzNCO0FBR08sV0FBUyxZQUFZLFVBQXdCLENBQUMsR0FBaUI7QUFDcEUsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxRQUFRLFFBQVEsUUFBUSxTQUFTLEtBQUs7QUFDMUMsVUFBTSxpQkFBaUIsUUFBUTtBQUMvQixVQUFNLHFCQUFxQixLQUFLLElBQUksR0FBRyxRQUFRLHNCQUFzQixFQUFFO0FBQ3ZFLFVBQU0sTUFBTSxRQUFRLFFBQVEsTUFBTSxZQUFZLElBQUk7QUFFbEQsUUFBSSxNQUEyQjtBQUMvQixRQUFJLGFBQThCO0FBQ2xDLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFdBQVc7QUFDZixRQUFJLG9CQUFvQjtBQUV4QixVQUFNLFdBQVcsb0JBQUksSUFBeUI7QUFDOUMsVUFBTSxVQUFVLG9CQUFJLElBQXlCO0FBQzdDLFVBQU0sZUFBZSxvQkFBSSxJQUEyQjtBQUNwRCxVQUFNLGlCQUFpQixvQkFBSSxJQUFZO0FBQ3ZDLFVBQU0saUJBQWlCLG9CQUFJLElBQXlDO0FBQ3BFLFVBQU0sWUFBWSxvQkFBSSxJQUFvQjtBQUUxQyxRQUFJLGFBSU87QUFDWCxRQUFJLGFBQXlEO0FBQzdELFFBQUksZ0JBQStCO0FBQ25DLFFBQUksZ0JBQWdCO0FBRXBCLFFBQUksZ0JBQWdCO0FBQ2xCLFdBQUssY0FBYyxjQUFjLEVBQUUsS0FBSyxDQUFDLFVBQVU7QUFDakQsWUFBSSxDQUFDLFlBQVksQ0FBQyxxQkFBcUIsVUFBVSxNQUFNO0FBQ3JELGtCQUFRO0FBQ1Isb0JBQVU7QUFBQSxRQUNaO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsWUFBa0I7QUFDekIsVUFBSSxXQUFZLFlBQVcsS0FBSyxRQUFRLFFBQVEsSUFBSTtBQUNwRCxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFDbEMsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQUEsSUFDcEM7QUFFQSxhQUFTLGdCQUFxQztBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUNyQixVQUFJLElBQUssUUFBTztBQUNoQixZQUFNLE9BQ0osUUFBUSxrQkFDUCxNQUFNO0FBQ0wsY0FBTSxXQUNKLFdBQVcsZ0JBQ1YsV0FDRTtBQUNMLFlBQUksQ0FBQyxTQUFVLE9BQU0sSUFBSSxNQUFNLDBCQUEwQjtBQUN6RCxlQUFPLElBQUksU0FBUztBQUFBLE1BQ3RCO0FBQ0YsVUFBSTtBQUNGLGNBQU0sS0FBSztBQUNYLHFCQUFhLElBQUksV0FBVztBQUM1QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsbUJBQVcsUUFBUSxJQUFJLFdBQVc7QUFDbEMsa0JBQVU7QUFDVixlQUFPO0FBQUEsTUFDVCxRQUFRO0FBQ04sY0FBTTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLFdBQVcsS0FBZ0Q7QUFDeEUsVUFBSTtBQUVGLGNBQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxHQUFHLENBQUM7QUFDbkMsWUFBSSxDQUFDLElBQUksR0FBSSxRQUFPO0FBQ3BCLGVBQU8sTUFBTSxJQUFJLFlBQVk7QUFBQSxNQUMvQixRQUFRO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsY0FBYyxVQUErQztBQUMxRSxVQUFJLFNBQVUsUUFBTztBQUNyQixZQUFNLFNBQVMsUUFBUSxJQUFJLFFBQVE7QUFDbkMsVUFBSSxPQUFRLFFBQU87QUFDbkIsWUFBTSxXQUFXLGVBQWUsSUFBSSxRQUFRO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBRXJCLFlBQU0sUUFBUSxZQUFZO0FBQ3hCLFlBQUk7QUFDRixnQkFBTSxjQUFjLGFBQWEsSUFBSSxRQUFRO0FBQzdDLGNBQUksYUFBYTtBQUNmLGtCQUFNO0FBQ04sZ0JBQUksU0FBVSxRQUFPO0FBQ3JCLGtCQUFNLFlBQVksUUFBUSxJQUFJLFFBQVE7QUFDdEMsZ0JBQUksVUFBVyxRQUFPO0FBQUEsVUFDeEI7QUFDQSxnQkFBTSxXQUFXLGNBQWM7QUFDL0IsY0FBSSxDQUFDLFNBQVUsUUFBTztBQUN0QixjQUFJLFFBQVEsU0FBUyxJQUFJLFFBQVE7QUFDakMsY0FBSSxDQUFDLE9BQU87QUFDVixnQkFBSSxlQUFlLElBQUksUUFBUSxFQUFHLFFBQU87QUFDekMsa0JBQU0sVUFBVSxNQUFNLFdBQVcsUUFBUTtBQUN6QyxnQkFBSSxDQUFDLFdBQVcsU0FBVSxRQUFPO0FBQ2pDLG9CQUFRO0FBQUEsVUFDVjtBQUVBLGdCQUFNLE1BQU0sTUFBTSxTQUFTLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3pELGNBQUksU0FBVSxRQUFPO0FBQ3JCLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixrQkFBUSxJQUFJLFVBQVUsR0FBRztBQUN6QixpQkFBTztBQUFBLFFBQ1QsUUFBUTtBQUNOLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixpQkFBTztBQUFBLFFBQ1QsVUFBRTtBQUNBLHlCQUFlLE9BQU8sUUFBUTtBQUFBLFFBQ2hDO0FBQUEsTUFDRixHQUFHO0FBQ0gscUJBQWUsSUFBSSxVQUFVLElBQUk7QUFDakMsYUFBTztBQUFBLElBQ1Q7QUFFQSxhQUFTLFFBQVEsU0FBUyxHQUFTO0FBQ2pDO0FBQ0EsbUJBQWE7QUFDYixzQkFBZ0I7QUFDaEIsVUFBSSxDQUFDLFdBQVk7QUFDakIsWUFBTSxTQUFTO0FBQ2YsbUJBQWE7QUFDYixVQUFJO0FBQ0YsWUFBSSxTQUFTLEtBQUssT0FBTyxPQUFPLEtBQUssS0FBSyx5QkFBeUI7QUFDakUsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixDQUFDO0FBQzFDLGlCQUFPLEtBQUssS0FBSyxpQkFBaUIsT0FBTyxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQzNELGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsR0FBRyxJQUFJLFNBQVMsR0FBSTtBQUM3RCxpQkFBTyxPQUFPLEtBQUssSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUN0QyxPQUFPO0FBQ0wsaUJBQU8sT0FBTyxLQUFLO0FBQUEsUUFDckI7QUFBQSxNQUNGLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLGFBQVMsWUFBWSxLQUFhLE1BQXNCLEtBQW1CO0FBQ3pFLHNCQUFnQjtBQUNoQixXQUFLLGNBQWMsR0FBRyxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQ3ZDLFlBQUksUUFBUSxpQkFBaUIsa0JBQWtCLEtBQUs7QUFDbEQsMEJBQWdCO0FBQUEsUUFDbEI7QUFDQSxZQUFJLFlBQVksUUFBUSxpQkFBaUIsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFNBQVM7QUFDcEU7QUFBQSxRQUNGO0FBQ0EsWUFBSSxJQUFJLFVBQVUsYUFBYTtBQUM3Qix1QkFBYSxFQUFDLEtBQUssS0FBSTtBQUN2QjtBQUFBLFFBQ0Y7QUFDQSxjQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFNLFlBQVksUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxlQUFPLFNBQVM7QUFDaEIsZUFBTyxPQUFPLEtBQUssUUFBUTtBQUMzQixlQUFPLFFBQVEsSUFBSTtBQUNuQixhQUFLLFFBQVEsT0FBTztBQUNwQixjQUFNLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxVQUFVLENBQUM7QUFDM0MsWUFBSSxTQUFTLEtBQUssS0FBSyxLQUFLLHlCQUF5QjtBQUNuRCxnQkFBTSxJQUFJLElBQUk7QUFDZCxlQUFLLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUMvQixlQUFLLEtBQUssd0JBQXdCLFdBQVcsSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUNoRSxPQUFPO0FBQ0wsZUFBSyxLQUFLLFFBQVE7QUFBQSxRQUNwQjtBQUNBLGVBQU8sVUFBVSxNQUFNO0FBQ3JCLGNBQUksWUFBWSxXQUFXLFFBQVE7QUFDakMseUJBQWE7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUNBLGVBQU8sTUFBTTtBQUNiLHFCQUFhLEVBQUMsS0FBSyxRQUFRLEtBQUk7QUFBQSxNQUNqQyxDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsUUFBUSxVQUFrQixPQUF1QixDQUFDLEdBQVM7QUFDbEUsVUFBSSxTQUFVO0FBQ2QsVUFBSSxZQUFZLFFBQVEsWUFBWSxrQkFBa0IsU0FBVTtBQUNoRSxjQUFRLEtBQUssVUFBVSxDQUFDO0FBQ3hCLFlBQU0sTUFBTSxFQUFFO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGFBQWE7QUFDL0MscUJBQWEsRUFBQyxLQUFLLFVBQVUsS0FBSTtBQUNqQztBQUFBLE1BQ0Y7QUFDQSxrQkFBWSxVQUFVLE1BQU0sR0FBRztBQUFBLElBQ2pDO0FBRUEsbUJBQWUsU0FBd0I7QUFDckMsVUFBSSxTQUFVO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFNBQVU7QUFDZixVQUFJLFNBQVMsVUFBVSxhQUFhO0FBQ2xDLFlBQUk7QUFDRixnQkFBTSxTQUFTLE9BQU87QUFBQSxRQUN4QixRQUFRO0FBQ047QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFVBQUksU0FBUyxVQUFVLFdBQVc7QUFDaEMsY0FBTSxNQUFNO0FBQ1osWUFBSSxjQUFjLENBQUMsVUFBVTtBQUMzQixnQkFBTSxFQUFDLEtBQUssS0FBSSxJQUFJO0FBQ3BCLHVCQUFhO0FBQ2Isc0JBQVksS0FBSyxNQUFNLGFBQWE7QUFBQSxRQUN0QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sTUFBTyxXQUFpQztBQUM5QyxRQUFJLEtBQUssa0JBQWtCO0FBQ3pCLFlBQU0sWUFBWSxNQUFNO0FBQ3RCLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFDQSxVQUFJLGlCQUFpQixlQUFlLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQ3JFLFVBQUksaUJBQWlCLFdBQVcsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFBQSxJQUNuRTtBQUVBLFdBQU87QUFBQSxNQUNMLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBO0FBQUEsTUFDQSxNQUFNLEtBQUssUUFBUTtBQUNqQixZQUFJLFNBQVUsUUFBTyxFQUFDLFFBQVEsQ0FBQyxHQUFHLFFBQVEsT0FBTyxLQUFLLE1BQU0sRUFBQztBQUM3RCxjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sUUFBUTtBQUFBLFVBQ1osT0FBTyxRQUFRLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQyxLQUFLLEdBQUcsTUFBTTtBQUN6QywyQkFBZSxJQUFJLEdBQUc7QUFDdEIsa0JBQU0sUUFBUSxZQUFZO0FBQ3hCLG9CQUFNLFFBQVEsTUFBTSxXQUFXLEdBQUc7QUFDbEMsa0JBQUksQ0FBQyxTQUFTLFVBQVU7QUFDdEIsdUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxjQUNGO0FBQ0Esa0JBQUksS0FBSztBQUNQLG9CQUFJO0FBQ0Ysd0JBQU0sTUFBTSxNQUFNLElBQUksZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDcEQsc0JBQUksVUFBVTtBQUNaLDJCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsa0JBQ0Y7QUFDQSwwQkFBUSxJQUFJLEtBQUssR0FBRztBQUNwQix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGLFFBQVE7QUFDTix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGO0FBQUEsY0FDRjtBQUNBLHVCQUFTLElBQUksS0FBSyxLQUFLO0FBQ3ZCLHFCQUFPLEtBQUssR0FBRztBQUFBLFlBQ2pCLEdBQUc7QUFDSCxrQkFBTSxVQUFVLEtBQUssUUFBUSxNQUFNO0FBQ2pDLGtCQUFJLGFBQWEsSUFBSSxHQUFHLE1BQU0sU0FBUztBQUNyQyw2QkFBYSxPQUFPLEdBQUc7QUFBQSxjQUN6QjtBQUFBLFlBQ0YsQ0FBQztBQUNELHlCQUFhLElBQUksS0FBSyxPQUFPO0FBQzdCLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSDtBQUNBLGVBQU8sRUFBQyxRQUFRLE9BQU07QUFBQSxNQUN4QjtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxRQUFRLFVBQVUsT0FBTyxDQUFDLEdBQUc7QUFDM0IsWUFBSSxZQUFZLE1BQU87QUFDdkIsY0FBTSxXQUFXLGNBQWM7QUFDL0IsWUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGVBQWUsQ0FBQyxRQUFTO0FBQzdELGNBQU0sU0FBUyxLQUFLLFlBQVk7QUFDaEMsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLE9BQU8sVUFBVSxJQUFJLFFBQVE7QUFDbkMsWUFBSSxTQUFTLEtBQUssU0FBUyxVQUFhLElBQUksT0FBTyxPQUFRO0FBQzNELGtCQUFVLElBQUksVUFBVSxDQUFDO0FBRXpCLGFBQUssY0FBYyxRQUFRLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDNUMsY0FBSSxZQUFZLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFFBQVM7QUFDdEQsZ0JBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxnQkFBTSxPQUFPLElBQUksV0FBVztBQUM1QixpQkFBTyxTQUFTO0FBQ2hCLGdCQUFNLFdBQVcsS0FBSyxRQUFRO0FBQzlCLGdCQUFNLFNBQVMsS0FBSyxVQUFVO0FBQzlCLGNBQUksT0FBTyxjQUFjO0FBQ3ZCLG1CQUFPLGFBQWEsUUFDbEIsU0FBUyxJQUNMLEtBQUssSUFBSSxNQUFNLFlBQVksS0FBSyxPQUFPLElBQUksSUFBSSxLQUFLLE1BQU0sSUFDMUQ7QUFBQSxVQUNSO0FBQ0EsZUFBSyxLQUFLLFFBQVEsUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxpQkFBTyxRQUFRLElBQUk7QUFDbkIsZUFBSyxRQUFRLE9BQU87QUFDcEIsaUJBQU8sTUFBTTtBQUFBLFFBQ2YsQ0FBQztBQUFBLE1BQ0g7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUNiLDRCQUFvQjtBQUNwQixnQkFBUSxRQUFRLElBQUk7QUFDcEIsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQUEsTUFDMUQ7QUFBQSxNQUNBLGFBQWE7QUFDWCw0QkFBb0I7QUFDcEIsZ0JBQVEsQ0FBQztBQUNULGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUN4RCxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQUEsTUFDZixhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLFVBQVU7QUFDUixtQkFBVztBQUNYLGdCQUFRO0FBQ1IsY0FBTSxNQUFNO0FBQ1osY0FBTSxVQUFVO0FBQ2hCLGNBQU07QUFDTixxQkFBYTtBQUNiLGtCQUFVO0FBQ1Ysa0JBQVU7QUFDVixhQUFLLFNBQVMsUUFBUSxFQUFFLE1BQU0sTUFBTTtBQUFBLFFBQUMsQ0FBQztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQzFiTyxNQUFNLGtCQUFOLE1BQXNCO0FBQUEsSUFDbkI7QUFBQSxJQUNBLFNBQVM7QUFBQSxJQUNULGFBQWE7QUFBQSxJQUVyQixjQUFjO0FBQ1osV0FBSyxRQUFRLFlBQVk7QUFBQSxRQUN2QixXQUFXO0FBQUEsUUFDWCxXQUFXO0FBQUEsUUFDWCxnQkFBZ0I7QUFBQSxRQUNoQixvQkFBb0I7QUFBQSxNQUN0QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsTUFBTSxVQUF5QjtBQUM3QixVQUFJLEtBQUssT0FBUTtBQUNqQixZQUFNLEtBQUssTUFBTSxLQUFLO0FBQUEsUUFDcEIsS0FBSztBQUFBLFFBQ0wsTUFBTTtBQUFBLFFBQ04sU0FBUztBQUFBLFFBQ1QsUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLFFBQ1IsT0FBTztBQUFBLFFBQ1AsT0FBTztBQUFBLFFBQ1AsU0FBUztBQUFBLFFBQ1QsT0FBTztBQUFBLE1BQ1QsQ0FBQztBQUNELFdBQUssU0FBUztBQUFBLElBQ2hCO0FBQUEsSUFFQSxvQkFBMEI7QUFDeEIsV0FBSyxNQUFNLE9BQU87QUFDbEIsVUFBSSxDQUFDLEtBQUssWUFBWTtBQUNwQixhQUFLLGFBQWE7QUFDbEIsYUFBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNyRTtBQUFBLElBQ0Y7QUFBQSxJQUVBLGFBQXNCO0FBQ3BCLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFlBQU0sUUFBUSxLQUFLLE1BQU0sV0FBVztBQUNwQyxVQUFJLENBQUMsU0FBUyxDQUFDLEtBQUssWUFBWTtBQUM5QixhQUFLLGFBQWE7QUFDbEIsYUFBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNyRTtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxVQUFtQjtBQUNqQixhQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsSUFDNUI7QUFBQSxJQUVBLFNBQVMsU0FBUyxHQUFTO0FBQ3pCLFlBQU0sT0FBTyxLQUFLLElBQUksTUFBTSxLQUFPLFNBQVMsS0FBSyxJQUFJO0FBQ3JELFdBQUssTUFBTSxRQUFRLFFBQVEsRUFBRSxRQUFRLE1BQU0sS0FBSyxDQUFDO0FBQUEsSUFDbkQ7QUFBQSxJQUVBLGNBQW9CO0FBQ2xCLFdBQUssTUFBTSxRQUFRLFdBQVcsRUFBRSxRQUFRLE1BQU0sUUFBUSxLQUFLLENBQUM7QUFBQSxJQUM5RDtBQUFBLElBRUEsYUFBbUI7QUFDakIsV0FBSyxNQUFNLFFBQVEsVUFBVSxFQUFFLFFBQVEsTUFBTSxRQUFRLEtBQUssQ0FBQztBQUFBLElBQzdEO0FBQUEsSUFFQSxhQUFtQjtBQUNqQixXQUFLLE1BQU0sUUFBUSxVQUFVLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFBQSxJQUMvQztBQUFBLElBRUEsWUFBa0I7QUFDaEIsV0FBSyxNQUFNLFFBQVEsU0FBUyxFQUFFLFFBQVEsSUFBSSxDQUFDO0FBQUEsSUFDN0M7QUFBQSxJQUVBLFlBQWtCO0FBQ2hCLFdBQUssTUFBTSxRQUFRLFNBQVMsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUFBLElBQzlDO0FBQUEsSUFFQSxjQUFvQjtBQUNsQixXQUFLLE1BQU0sUUFBUSxXQUFXLEVBQUUsUUFBUSxJQUFJLENBQUM7QUFBQSxJQUMvQztBQUFBLElBRUEsWUFBa0I7QUFDaEIsV0FBSyxNQUFNLFFBQVEsU0FBUyxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQUEsSUFDOUM7QUFBQSxJQUVBLFVBQWdCO0FBQ2QsV0FBSyxNQUFNLFFBQVE7QUFBQSxJQUNyQjtBQUFBLEVBQ0Y7OztBQ2pGTyxNQUFNLG9CQUFOLE1BQXdCO0FBQUEsSUFDckI7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxTQUFTLFNBQVMsZUFBZSxTQUFTO0FBQUEsSUFDMUMsWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUFBLElBRWhELFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUNoRCxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDbEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxrQkFBa0IsU0FBUyxlQUFlLGtCQUFrQjtBQUFBLElBRTVELGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBRTVDLGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxvQkFBb0IsU0FBUyxlQUFlLHFCQUFxQjtBQUFBLElBQ2pFLGdCQUFnQixTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFDeEQsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELGtCQUFrQixTQUFTLGVBQWUsbUJBQW1CO0FBQUEsSUFDN0Qsa0JBQWtCLFNBQVMsZUFBZSxtQkFBbUI7QUFBQSxJQUU3RCxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDbEQsbUJBQW1CLFNBQVMsZUFBZSxvQkFBb0I7QUFBQSxJQUMvRCxrQkFBa0IsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLElBQzdELGlCQUFpQixTQUFTLGVBQWUsa0JBQWtCO0FBQUEsSUFDM0Qsb0JBQW9CLFNBQVMsZUFBZSxxQkFBcUI7QUFBQSxJQUNqRSxtQkFBbUIsU0FBUyxlQUFlLG9CQUFvQjtBQUFBLElBRS9ELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxnQkFBZ0IsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3hELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFDMUQsa0JBQWtCLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxJQUM1RCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsa0JBQWtCLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxJQUM1RCxxQkFBcUIsU0FBUyxlQUFlLHNCQUFzQjtBQUFBLElBQ25FLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUVsRCxtQkFBbUIsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLElBQzlELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxtQkFBbUIsU0FBUyxlQUFlLG9CQUFvQjtBQUFBLElBRS9ELGtCQUFrQjtBQUFBLElBQ2xCLGtCQUFrQjtBQUFBLElBQ2xCLGVBQTRCLG9CQUFJLElBQUk7QUFBQSxJQUU1QyxZQUFZLEtBQXdCLE9BQXdCO0FBQzFELFdBQUssTUFBTTtBQUNYLFdBQUssUUFBUTtBQUNiLFdBQUssVUFBVSxPQUFPLGFBQWEsbUJBQW1CLEdBQUcsV0FBVztBQUVwRSxXQUFLLGlCQUFpQjtBQUN0QixXQUFLLFdBQVc7QUFDaEIsV0FBSyxnQkFBZ0I7QUFBQSxJQUN2QjtBQUFBLElBRU8saUJBQXVCO0FBQzVCLFdBQUssU0FBUyxXQUFXO0FBQ3pCLFdBQUssU0FBUyxjQUFjO0FBQUEsSUFDOUI7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixXQUFLLGFBQWEsWUFBWTtBQUM5QixpQkFBVyxTQUFTLGtCQUFrQjtBQUNwQyxjQUFNLE9BQU8sU0FBUyxjQUFjLEtBQUs7QUFDekMsYUFBSyxZQUFZO0FBQ2pCLGFBQUssWUFBWSw4QkFBOEIsTUFBTSxJQUFJLGlDQUFpQyxNQUFNLFVBQVU7QUFDMUcsYUFBSyxhQUFhLFlBQVksSUFBSTtBQUFBLE1BQ3BDO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBZSxRQUFzQjtBQUMzQyxXQUFLLGFBQWEsSUFBSSxNQUFNO0FBQzVCLFdBQUssSUFBSSxTQUFTLEtBQUssYUFBYSxPQUFPO0FBQUEsSUFDN0M7QUFBQSxJQUVRLGtCQUFrQixRQUFzQjtBQUM5QyxXQUFLLGFBQWEsT0FBTyxNQUFNO0FBQy9CLFdBQUssSUFBSSxTQUFTLEtBQUssYUFBYSxPQUFPO0FBQUEsSUFDN0M7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFdBQUssU0FBUyxpQkFBaUIsU0FBUyxNQUFNO0FBQzVDLGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxnQkFBZ0I7QUFBQSxNQUN2QixDQUFDO0FBRUQsV0FBSyxZQUFZLGlCQUFpQixTQUFTLE1BQU07QUFDL0MsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxhQUFhO0FBQUEsTUFDcEIsQ0FBQztBQUVELFdBQUssaUJBQWlCLGlCQUFpQixTQUFTLE1BQU07QUFDcEQsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxjQUFjO0FBQUEsTUFDckIsQ0FBQztBQUVELFdBQUssaUJBQWlCLGlCQUFpQixTQUFTLENBQUMsTUFBTTtBQUNyRCxZQUFJLEVBQUUsV0FBVyxLQUFLLGtCQUFrQjtBQUN0QyxlQUFLLE1BQU0sVUFBVTtBQUNyQixlQUFLLGNBQWM7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssWUFBWSxpQkFBaUIsU0FBUyxNQUFNO0FBQy9DLGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssYUFBYTtBQUFBLE1BQ3BCLENBQUM7QUFFRCxXQUFLLGdCQUFnQixpQkFBaUIsU0FBUyxNQUFNO0FBQ25ELGFBQUssTUFBTSxVQUFVO0FBQ3JCLGFBQUssZ0JBQWdCO0FBQUEsTUFDdkIsQ0FBQztBQUVELFdBQUssZ0JBQWdCLGlCQUFpQixTQUFTLE1BQU07QUFDbkQsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxjQUFjO0FBQUEsTUFDckIsQ0FBQztBQUVELFdBQUssUUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNDLGFBQUssTUFBTSxXQUFXO0FBQ3RCLGFBQUssZ0JBQWdCO0FBQUEsTUFDdkIsQ0FBQztBQUVELFdBQUssaUJBQWlCLGlCQUFpQixTQUFTLE1BQU07QUFDcEQsYUFBSyxNQUFNLFVBQVU7QUFDckIsYUFBSyxXQUFXLFVBQVUsSUFBSSxRQUFRO0FBQ3RDLGFBQUssa0JBQWtCLGFBQWE7QUFBQSxNQUN0QyxDQUFDO0FBRUQsV0FBSyxtQkFBbUIsaUJBQWlCLFNBQVMsTUFBTTtBQUN0RCxhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLGFBQWE7QUFBQSxNQUNwQixDQUFDO0FBRUQsV0FBSyxXQUFXLGlCQUFpQixTQUFTLE1BQU07QUFDOUMsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLE1BQU0sVUFBVTtBQUNyQixhQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsYUFBSyxhQUFhLE1BQU07QUFDeEIsYUFBSyxJQUFJLFlBQVk7QUFDckIsYUFBSyxPQUFPLFVBQVUsT0FBTyxRQUFRO0FBQ3JDLGFBQUssVUFBVSxVQUFVLE9BQU8sUUFBUTtBQUFBLE1BQzFDLENBQUM7QUFHRCxhQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxZQUFJLEVBQUUsUUFBUSxVQUFVO0FBQ3RCLGNBQUksQ0FBQyxLQUFLLGlCQUFpQixVQUFVLFNBQVMsUUFBUSxHQUFHO0FBQ3ZELGlCQUFLLGNBQWM7QUFBQSxVQUNyQixXQUFXLEtBQUssbUJBQW1CLEdBQUc7QUFDcEMsaUJBQUssY0FBYztBQUFBLFVBQ3JCLE9BQU87QUFDTCxpQkFBSyxJQUFJLG1CQUFtQjtBQUM1QixpQkFBSyxJQUFJLGlCQUFpQjtBQUMxQixpQkFBSyxJQUFJLFVBQVU7QUFBQSxVQUNyQjtBQUFBLFFBQ0YsV0FBVyxFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsS0FBSztBQUN6QyxjQUFJLEtBQUssSUFBSSxXQUFXLFNBQVM7QUFDL0IsZ0JBQUksS0FBSyxpQkFBaUIsVUFBVSxTQUFTLFFBQVEsRUFBRyxNQUFLLGFBQWE7QUFBQSxnQkFDckUsTUFBSyxjQUFjO0FBQUEsVUFDMUI7QUFBQSxRQUNGLFdBQVcsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDekMsZUFBSyxNQUFNLFdBQVc7QUFDdEIsZUFBSyxnQkFBZ0I7QUFBQSxRQUN2QjtBQUFBLE1BQ0YsQ0FBQztBQUdELFdBQUssSUFBSSxHQUFHLGVBQWUsQ0FBQyxTQUFTLEtBQUssUUFBUSxJQUFJLENBQUM7QUFDdkQsV0FBSyxJQUFJLEdBQUcsZ0JBQWdCLE1BQU0sS0FBSyxNQUFNLFlBQVksQ0FBQztBQUMxRCxXQUFLLElBQUksR0FBRyxnQkFBZ0IsTUFBTSxLQUFLLE1BQU0sV0FBVyxDQUFDO0FBQ3pELFdBQUssSUFBSSxHQUFHLGFBQWEsQ0FBQyxNQUFNLE9BQU8sV0FBVztBQUNoRCxhQUFLLE1BQU0sU0FBUyxNQUFNO0FBQzFCLGtCQUFVLFVBQVUsRUFBRTtBQUFBLE1BQ3hCLENBQUM7QUFDRCxXQUFLLElBQUksR0FBRyxZQUFZLE1BQU0sS0FBSyxNQUFNLFVBQVUsQ0FBQztBQUNwRCxXQUFLLElBQUksR0FBRyxpQkFBaUIsTUFBTSxLQUFLLE1BQU0sV0FBVyxDQUFDO0FBQzFELFdBQUssSUFBSSxHQUFHLGdCQUFnQixDQUFDLFVBQVUsS0FBSyxlQUFlLEtBQUssQ0FBQztBQUNqRSxXQUFLLElBQUksR0FBRyxlQUFlLENBQUMsU0FBUyxLQUFLLFlBQVksSUFBSSxDQUFDO0FBQUEsSUFDN0Q7QUFBQSxJQUVPLGtCQUF3QjtBQUM3QixXQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsV0FBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLFdBQUssT0FBTyxVQUFVLE9BQU8sUUFBUTtBQUNyQyxXQUFLLFVBQVUsVUFBVSxPQUFPLFFBQVE7QUFDeEMsV0FBSyxhQUFhLE1BQU07QUFDeEIsV0FBSyxJQUFJLFlBQVk7QUFFckIsVUFBSSxDQUFDLEtBQUssaUJBQWlCO0FBQ3pCLGFBQUssa0JBQWtCO0FBQ3ZCLGFBQUssYUFBYTtBQUFBLE1BQ3BCO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBcUI7QUFDM0IsV0FBSyxrQkFBa0I7QUFDdkIsV0FBSyxlQUFlLFVBQVU7QUFDOUIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDN0M7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixXQUFLO0FBQ0wsVUFBSSxLQUFLLG1CQUFtQixlQUFlLFFBQVE7QUFDakQsYUFBSyxjQUFjO0FBQUEsTUFDckIsT0FBTztBQUNMLGFBQUssbUJBQW1CO0FBQUEsTUFDMUI7QUFBQSxJQUNGO0FBQUEsSUFFUSxxQkFBMkI7QUFDakMsWUFBTSxPQUFPLGVBQWUsS0FBSyxlQUFlO0FBQ2hELFdBQUssa0JBQWtCLGNBQWMsUUFBUSxLQUFLLGtCQUFrQixDQUFDLE9BQU8sZUFBZSxNQUFNO0FBQ2pHLFdBQUssY0FBYyxjQUFjLEtBQUs7QUFDdEMsV0FBSyxhQUFhLGNBQWMsS0FBSyxVQUFVLEtBQUssWUFBWSxLQUFLO0FBQ3JFLFdBQUssZ0JBQWdCLGNBQ25CLEtBQUssb0JBQW9CLGVBQWUsU0FBUyxJQUFJLGNBQWM7QUFDckUsV0FBSyxJQUFJLG9CQUFvQixLQUFLO0FBQUEsSUFDcEM7QUFBQSxJQUVRLGdCQUFzQjtBQUM1QixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLElBQUksb0JBQW9CO0FBQzdCLFdBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUN4QyxXQUFLLGtCQUFrQixVQUFVO0FBQUEsSUFDbkM7QUFBQSxJQUVRLGVBQWUsT0FBeUM7QUFDOUQsWUFBTSxVQUFVLGFBQWEsS0FBSztBQUNsQyxXQUFLLE1BQU0sVUFBVTtBQUNyQixXQUFLLGVBQWUsYUFBYTtBQUNqQyxXQUFLLGlCQUFpQixjQUFjLFFBQVE7QUFDNUMsV0FBSyxnQkFBZ0IsY0FBYyxRQUFRO0FBQzNDLFdBQUssZUFBZSxjQUFjLFFBQVE7QUFDMUMsV0FBSyxrQkFBa0IsY0FBYyxRQUFRO0FBQzdDLFdBQUssV0FBVyxVQUFVLE9BQU8sUUFBUTtBQUFBLElBQzNDO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixXQUFLLGVBQWUsVUFBVTtBQUM5QixXQUFLLGlCQUFpQixVQUFVLE9BQU8sUUFBUTtBQUFBLElBQ2pEO0FBQUEsSUFFUSxnQkFBc0I7QUFDNUIsV0FBSyxpQkFBaUIsVUFBVSxJQUFJLFFBQVE7QUFDNUMsV0FBSyxrQkFBa0IsVUFBVTtBQUFBLElBQ25DO0FBQUEsSUFFUSxZQUFZLE1BQXlCO0FBQzNDLFdBQUssV0FBVyxVQUFVLElBQUksUUFBUTtBQUN0QyxXQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsV0FBSyxJQUFJLG9CQUFvQjtBQUU3QixVQUFJLEtBQUssU0FBUztBQUNoQixhQUFLLE1BQU0sWUFBWTtBQUN2QixhQUFLLGNBQWMsY0FBYztBQUNqQyxhQUFLLGFBQWEsY0FBYztBQUNoQyxhQUFLLFlBQVksY0FDZjtBQUNGLGFBQUssZ0JBQWdCLGNBQ25CO0FBQUEsTUFDSixPQUFPO0FBQ0wsYUFBSyxNQUFNLFdBQVc7QUFDdEIsYUFBSyxjQUFjLGNBQWM7QUFDakMsYUFBSyxhQUFhLGNBQWM7QUFDaEMsYUFBSyxZQUFZLGNBQWMsNENBQTRDLEtBQUssYUFBYSxPQUFPLEtBQUssU0FBUyx3QkFBd0IsWUFBWTtBQUN0SixhQUFLLGdCQUFnQixjQUNuQjtBQUFBLE1BQ0o7QUFFQSxXQUFLLFlBQVksY0FBYyxHQUFHLEtBQUssYUFBYSxNQUFNLEtBQUssU0FBUztBQUN4RSxXQUFLLGVBQWUsY0FBYyxLQUFLLGVBQWUsUUFBUSxDQUFDO0FBQy9ELFdBQUssZ0JBQWdCLGNBQWMsR0FBRyxLQUFLLFFBQVE7QUFDbkQsV0FBSyxhQUFhLGNBQWMsR0FBRyxLQUFLLEtBQUs7QUFDN0MsV0FBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQUEsSUFDN0M7QUFBQSxJQUVRLFFBQVEsTUFBeUI7QUFDdkMsV0FBSyxZQUFZLGNBQWMsR0FBRyxLQUFLLGFBQWEsTUFBTSxLQUFLLFNBQVM7QUFDeEUsV0FBSyxhQUFhLGNBQWMsR0FBRyxLQUFLLEtBQUs7QUFDN0MsV0FBSyxnQkFBZ0IsY0FBYyxHQUFHLEtBQUssUUFBUTtBQUVuRCxXQUFLLFVBQVUsWUFBWSxvQkFBb0IsS0FBSyxLQUFLO0FBQ3pELFlBQU0sYUFBYSxLQUFLLFVBQVUsUUFBUTtBQUUxQyxVQUFJLEtBQUssVUFBVSxTQUFTO0FBQzFCLGFBQUssV0FBVyxjQUFjO0FBQzlCLGFBQUssVUFBVSxjQUFjLGdCQUFnQixVQUFVO0FBQUEsTUFDekQsV0FBVyxLQUFLLFVBQVUsYUFBYTtBQUNyQyxhQUFLLFdBQVcsY0FBYztBQUM5QixhQUFLLFVBQVUsY0FDYixLQUFLLHFCQUFxQixPQUN0Qix3QkFBd0IsV0FBVyxZQUFZLENBQUMsNkNBQ2hELGNBQWMsVUFBVTtBQUFBLE1BQ2hDLE9BQU87QUFDTCxhQUFLLFdBQVcsY0FBYztBQUM5QixhQUFLLFVBQVUsY0FDYixLQUFLLHFCQUFxQixPQUN0QixnQkFBZ0IsVUFBVSw0REFDMUI7QUFBQSxNQUNSO0FBQUEsSUFDRjtBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFdBQUssUUFBUSxjQUFjLEtBQUssTUFBTSxRQUFRLElBQUksZUFBZTtBQUFBLElBQ25FO0FBQUEsRUFDRjs7O0FSaFVBLGlCQUFlLFlBQTJCO0FBRXhDLFFBQUksU0FBUyxPQUFPLE9BQU87QUFDekIsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsVUFBTSxNQUFNLElBQUksa0JBQWtCO0FBQ2xDLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLFVBQVUsSUFBSSxrQkFBa0IsS0FBSyxLQUFLO0FBQ2hELFVBQU0sUUFBUSxJQUFJLGFBQWE7QUFHL0IsVUFBTSxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsSUFFNUIsQ0FBQztBQUVELFVBQU0sYUFBYSxLQUFLLE9BQU8sTUFBTTtBQUNuQyxjQUFRLGVBQWU7QUFBQSxJQUN6QixDQUFDO0FBRUQsVUFBTSxPQUFPLElBQUksZUFBQUMsUUFBTyxLQUFLO0FBQUEsTUFDM0IsTUFBTSxlQUFBQSxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLE9BQU8sT0FBTztBQUFBLFFBQ2QsUUFBUSxPQUFPO0FBQUEsUUFDZixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsUUFDZCxhQUFhO0FBQUEsTUFDZjtBQUFBLE1BQ0EsT0FBTyxDQUFDLEtBQUs7QUFBQSxJQUNmLENBQUM7QUFHRCxTQUFLLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDdkQsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUdELFVBQU0sYUFBYSxNQUFNO0FBQ3ZCLFlBQU0sT0FBTyxJQUFJLFlBQVk7QUFDN0IsYUFBTztBQUFBLFFBQ0wsUUFBUSxLQUFLO0FBQUEsUUFDYixPQUFPLEtBQUs7QUFBQSxRQUNaLE9BQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxhQUFhLEtBQUssWUFBWSxLQUFLLGNBQWM7QUFBQSxRQUN6RSxPQUFPLEtBQUs7QUFBQSxRQUNaLGNBQWMsT0FBTyxLQUFLLGFBQWEsUUFBUSxDQUFDLENBQUM7QUFBQSxRQUNqRCxlQUFlLEtBQUs7QUFBQSxRQUNwQixXQUFXLEtBQUs7QUFBQSxRQUNoQixVQUFVLEtBQUs7QUFBQSxRQUNmLGdCQUFnQixPQUFPLEtBQUssZUFBZSxRQUFRLENBQUMsQ0FBQztBQUFBLFFBQ3JELFFBQVEsS0FBSztBQUFBLFFBQ2IsUUFBUSxFQUFFLEdBQUcsS0FBSyxNQUFNLE9BQU8sYUFBYSxHQUFHLEdBQUcsR0FBRyxLQUFLLE1BQU0sT0FBTyxjQUFjLEdBQUcsRUFBRTtBQUFBLE1BQzVGO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxXQUFXO0FBQUEsTUFDcEI7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBSSxLQUFLLEVBQUU7QUFBQSxRQUNiO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLFlBQUksU0FBUztBQUNiLFlBQUksVUFBVTtBQUFBLE1BQ2hCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsWUFBSSxTQUFTO0FBQ2IsWUFBSSxVQUFVO0FBQUEsTUFDaEI7QUFBQSxNQUNBLGtCQUFrQjtBQUNoQixnQkFBUSxnQkFBZ0I7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsVUFBVTtBQUNSLFlBQUksWUFBWTtBQUFBLE1BQ2xCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxZQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
