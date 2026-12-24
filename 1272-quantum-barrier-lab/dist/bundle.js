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

  // ../tmp/pf-build-phaser-shim-2MZ8e6/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-2MZ8e6/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/physics/quantumMath.ts
  function computeMomentumSpread(positionDeltaX) {
    const dx = Math.max(0.15, Math.min(1, positionDeltaX));
    return 1 / dx;
  }
  function computeTunnelingProbability(params) {
    const L = Math.max(0.15, Math.min(1, params.barrierThickness));
    const E = Math.max(0.15, Math.min(0.92, params.particleEnergy));
    const dx = Math.max(0.18, Math.min(1, params.positionDeltaX));
    const deltaP = computeMomentumSpread(dx);
    const uncertaintyBoost = Math.min(0.28, (deltaP - 1) * 0.058);
    const effectiveE = Math.min(0.975, E + uncertaintyBoost);
    const deficit = Math.max(0.025, 1 - effectiveE);
    const kappa = Math.sqrt(deficit) * 5.2;
    const kl = kappa * L;
    const sinhKl = Math.sinh(kl);
    const denom = 1 + sinhKl * sinhKl / (4 * effectiveE * deficit + 0.12);
    const prob = 1 / denom;
    return Math.max(0.02, Math.min(0.94, prob));
  }
  function sampleOscilloscopeWave(u, time, params, barrierLeft, barrierRight, transmissionProb) {
    const deltaP = computeMomentumSpread(params.positionDeltaX);
    const k = 26 + params.particleEnergy * 34;
    const omega = 5.2 + params.particleEnergy * 4.5;
    const tAmp = Math.sqrt(transmissionProb);
    const rAmp = Math.sqrt(Math.max(0, 1 - transmissionProb));
    const spreadMix = Math.min(0.42, (deltaP - 1) * 0.09);
    if (u < barrierLeft) {
      const incident = Math.sin(k * u - omega * time) * (1 - spreadMix) + Math.sin(k * 1.65 * u - omega * 1.45 * time) * spreadMix;
      const reflected = rAmp * 0.55 * Math.sin(-k * u - omega * time + 1.1);
      const val = (incident + reflected) * 0.72;
      const env2 = Math.min(1, 0.72 + rAmp * 0.25);
      return { yNorm: val, envelope: env2, region: "incident" };
    }
    if (u <= barrierRight) {
      const frac = (u - barrierLeft) / Math.max(1e-3, barrierRight - barrierLeft);
      const startAmp = 0.75;
      const endAmp = Math.max(0.1, tAmp * 0.85);
      const decayRate = Math.log(startAmp / endAmp);
      const env2 = startAmp * Math.exp(-decayRate * frac);
      const phase = k * barrierLeft - omega * time + frac * 1.4;
      const val = env2 * Math.sin(phase);
      return { yNorm: val, envelope: env2, region: "barrier" };
    }
    const localU = u - barrierRight;
    const wave = Math.sin(k * localU - omega * time + 0.6) * (1 - spreadMix * 0.5) + Math.sin(k * 1.5 * localU - omega * 1.3 * time) * (spreadMix * 0.5);
    const env = Math.max(0.08, tAmp * 0.88);
    return { yNorm: wave * env, envelope: env, region: "tunneled" };
  }

  // src/data/education.ts
  var TUTORIAL_STEPS = [
    {
      id: 0,
      title: "Launch a Quantum Wave Packet",
      bodyDesktop: 'Click "Launch Wave" (or press Space) to fire a glowing proton probability wave at the energy barrier.',
      bodyTouch: 'Tap "Launch Wave" to fire a glowing proton probability wave at the energy barrier.'
    },
    {
      id: 1,
      title: "Tune the Barrier & Energy",
      bodyDesktop: "Drag Barrier Thickness narrower or raise Particle Energy until Tunnel Prob rises above 30%.",
      bodyTouch: "Slide Barrier Thickness narrower or raise Particle Energy until Tunnel Prob rises above 30%."
    },
    {
      id: 2,
      title: "Use Heisenberg Uncertainty (\u0394x)",
      bodyDesktop: "Slide Position Pin (\u0394x) left to squeeze the wave packet. Tighter position spreads momentum (\u0394p) wide, helping it leak through!",
      bodyTouch: "Slide Position Pin (\u0394x) left to squeeze the wave packet and spread its momentum (\u0394p) wide!"
    },
    {
      id: 3,
      title: "Contain a Thermal Surge",
      bodyDesktop: "Fusion heats the chamber! Move your mouse or WASD/Arrow keys to sweep the cyan Magnetic Ring over stray plasma packets.",
      bodyTouch: "Fusion heats the chamber! Drag anywhere in the chamber to sweep the cyan Magnetic Ring over stray plasma packets."
    }
  ];
  var CONCEPT_EXPLANATIONS = {
    heisenberg: {
      id: "heisenberg",
      kicker: "Heisenberg Uncertainty Principle",
      title: "Pin Position (\u0394x), Spread Momentum (\u0394p)",
      body: "In quantum physics, you cannot know a particle\u2019s exact position and exact momentum at the same time (\u0394x \xB7 \u0394p \u2265 \u0127/2). When you squeeze a wave packet into a tiny spot, its momentum spreads out\u2014giving part of the wave enough punch to slip past the barrier!",
      realWorld: "Real-World Link: This isn\u2019t a flaw in our rulers\u2014it is a fundamental rule of nature that keeps atoms from collapsing and lets quantum waves explore beyond solid walls."
    },
    tunneling: {
      id: "tunneling",
      kicker: "Quantum Tunneling Achieved!",
      title: "Waves Leak Through Solid Barriers",
      body: "Even though the particle has less energy (E) than the barrier wall (V\u2080), its probability wave decays smoothly inside the barrier instead of dropping to zero\u2014and re-emerges on the far side!",
      realWorld: "Real-World Link: Every solid-state flash memory drive (SSD and phone storage) traps and moves electrons through microscopic insulating walls using quantum tunneling."
    },
    fusion: {
      id: "fusion",
      kicker: "Stellar Core Astrophysics",
      title: "Why the Sun Shines!",
      body: "Inside the Sun, protons repel each other like strong magnets\u2014creating a huge energy barrier. The Sun\u2019s core actually isn\u2019t hot enough for protons to climb over that wall classically. Instead, they tunnel straight through it and fuse into helium, releasing sunlight!",
      realWorld: "Real-World Link: Without quantum tunneling, our Sun would never have ignited, and Earth would have no sunlight or warmth."
    },
    thermal_surge: {
      id: "thermal_surge",
      kicker: "Chamber Alert: Thermal Surge",
      title: "Sweep the Magnetic Containment Field",
      body: "Rapid quantum fusion releases intense heat and stray plasma packets. If left uncollected, they strain the chamber walls and drain your Containment Meter.",
      realWorld: "Real-World Link: Real fusion reactors (like tokamaks) use powerful superconducting magnetic fields to steer hot plasma safely away from the reactor walls."
    },
    microchip_stm: {
      id: "microchip_stm",
      kicker: "Unlocked: Nano-Engineering Lab",
      title: "Scanning Tunneling Microscope & Microchips",
      body: "Welcome to the Microchip & STM Chamber! Here, electrons tunnel across a nanometer vacuum gap between a sharp metal tip and a silicon surface. Even a tiny change in gap thickness changes the tunneling current dramatically!",
      realWorld: "Real-World Link: Engineers use Scanning Tunneling Microscopes (STMs) to image individual atoms\u2014and must carefully control tunneling in modern smartphone chips so electrons don\u2019t leak between tiny transistors."
    }
  };
  var GLOSSARY_ENTRIES = [
    {
      term: "Quantum Tunneling",
      plain: "When a tiny particle passes straight through an energy barrier it doesn\u2019t have enough energy to climb over\u2014like a ghost walking through a wall.",
      example: "Powers nuclear fusion in the Sun and stores bits in smartphone flash memory."
    },
    {
      term: "Heisenberg Uncertainty (\u0394x \xB7 \u0394p \u2265 \u0127/2)",
      plain: "A rule of nature saying the more tightly you pin down WHERE a particle is (\u0394x), the wider and less certain its SPEED/MOMENTUM (\u0394p) becomes.",
      example: "Squeezing a wave packet creates high-momentum ripples that boost tunneling."
    },
    {
      term: "Wave Function (\u03C8)",
      plain: "A glowing ripple that describes where a quantum particle is likely to be found. Taller waves mean a higher chance of finding the particle there.",
      example: "On the oscilloscope, the bright wave shows the particle\u2019s probability cloud."
    },
    {
      term: "Energy Barrier (V\u2080)",
      plain: "An invisible force wall\u2014like the electric push between two positively charged protons, or an insulating layer inside a microchip.",
      example: "Narrowing the barrier makes tunneling exponentially more likely."
    },
    {
      term: "Evanescent Decay",
      plain: "The rapid shrinking of a probability wave inside a classically forbidden barrier. If the wall is thin enough, the wave survives to reach the other side.",
      example: "Seen as the magenta fading curve right inside the barrier wall."
    },
    {
      term: "Proton-Proton Fusion",
      plain: "When two hydrogen nuclei (protons) tunnel past their electric repulsion and lock together, releasing huge amounts of clean stellar energy.",
      example: "This exact reaction powers our Sun for billions of years."
    },
    {
      term: "Magnetic Containment",
      plain: "Shaped magnetic fields that guide and trap electrically charged plasma so super-hot energy doesn\u2019t damage chamber walls.",
      example: "Used in experimental fusion reactors on Earth to keep plasma stable."
    },
    {
      term: "Scanning Tunneling Microscope (STM)",
      plain: "A super-precise nano-sensor that measures electrons tunneling across an atom-sized gap to map individual atoms on a surface.",
      example: "Lets scientists literally see and move single atoms on silicon wafers."
    }
  ];
  var MODE_CONFIG = {
    stellar: {
      name: "Stellar Core Chamber",
      shortBadge: "STELLAR CORE",
      outputLabel: "Fusion",
      thicknessUnit: "fm",
      thicknessScale: 5,
      particleLabel: "Proton Wave",
      targetLabel: "Fusion Core",
      outputPerTunnel: 8.5
    },
    microchip: {
      name: "Microchip & STM Lab",
      shortBadge: "STM / CHIP LAB",
      outputLabel: "STM Scan",
      thicknessUnit: "nm",
      thicknessScale: 2,
      particleLabel: "Electron Wave",
      targetLabel: "STM Probe",
      outputPerTunnel: 7.5
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/systems/events.ts
  var gameEvents = new eventemitter3_default();

  // src/scenes/LabScene.ts
  var LabScene = class extends import_phaser.default.Scene {
    audio;
    // Screen & simulation state
    screen = "title";
    mode = "stellar";
    params = {
      barrierThickness: 0.62,
      particleEnergy: 0.55,
      positionDeltaX: 0.55
    };
    score = 0;
    containment = 100;
    output = 0;
    strain = 0;
    surgeActive = false;
    autoPulse = false;
    microchipUnlocked = false;
    tunneledCount = 0;
    packetsCollected = 0;
    tutorialStep = 0;
    // 0..3, -1 when done/skipped
    simTime = 0;
    modalPaused = false;
    autoPulseTimer = 0;
    attractPulseTimer = 0;
    alarmTimer = 0;
    surgeHeat = 0;
    nextSurgeThreshold = 26;
    tunnelChanceAccum = 0;
    telemetryTimer = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    hasAdjustedBarrierOrEnergy = false;
    hasAdjustedDeltaX = false;
    surgeAlertFlash = 0;
    // Layout bounds (updated on resize)
    chamberLeft = 90;
    chamberRight = 1190;
    chamberTop = 100;
    chamberBottom = 560;
    chamberCenterY = 330;
    // Display objects
    bgStellar;
    bgMicrochip;
    darkVeil;
    gridGfx;
    barrierGfx;
    waveGfx;
    fxGfx;
    emitterSprite;
    fusionTargetSprite;
    stmProbeSprite;
    collectorSprite;
    labelEmitter;
    labelBarrier;
    labelTarget;
    labelEnergyLine;
    labelV0Line;
    // Dynamic entities
    packets = [];
    strays = [];
    sparks = [];
    callouts = [];
    // Magnetic collector position & controls
    collectorX = 640;
    collectorY = 330;
    targetCollectorX = 640;
    targetCollectorY = 330;
    pointerActive = false;
    cursors;
    wasd;
    resizeHandler;
    constructor(audio) {
      super({ key: "LabScene" });
      this.audio = audio;
    }
    preload() {
      this.load.image("bg_stellar", "assets/backgrounds/stellar_chamber.png");
      this.load.image("bg_microchip", "assets/backgrounds/microchip_chamber.png");
      this.load.image("emitter", "assets/sprites/emitter_nozzle.png");
      this.load.image("fusion_target", "assets/sprites/fusion_target.png");
      this.load.image("stm_probe", "assets/sprites/stm_probe.png");
      this.load.image("collector", "assets/sprites/magnetic_collector.png");
      this.load.image("stray_packet", "assets/sprites/stray_packet.png");
    }
    create() {
      this.packets = [];
      this.strays = [];
      this.sparks = [];
      this.callouts = [];
      this.bgStellar = this.add.image(0, 0, "bg_stellar").setOrigin(0.5);
      this.bgMicrochip = this.add.image(0, 0, "bg_microchip").setOrigin(0.5).setVisible(false);
      this.darkVeil = this.add.rectangle(0, 0, 1280, 720, 264215, 0.56).setOrigin(0);
      this.gridGfx = this.add.graphics();
      this.barrierGfx = this.add.graphics();
      this.waveGfx = this.add.graphics();
      this.fxGfx = this.add.graphics();
      this.emitterSprite = this.add.image(0, 0, "emitter").setOrigin(0.5);
      this.fusionTargetSprite = this.add.image(0, 0, "fusion_target").setOrigin(0.5);
      this.stmProbeSprite = this.add.image(0, 0, "stm_probe").setOrigin(0.5).setVisible(false);
      this.collectorSprite = this.add.image(0, 0, "collector").setOrigin(0.5).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.72).setDepth(15);
      const labelStyle = {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#9cb3d1",
        backgroundColor: "rgba(6, 12, 28, 0.72)",
        padding: { x: 6, y: 3 }
      };
      this.labelEmitter = this.add.text(0, 0, "EMITTER", labelStyle).setOrigin(0.5).setDepth(12);
      this.labelBarrier = this.add.text(0, 0, "ENERGY BARRIER", { ...labelStyle, color: "#f472ff" }).setOrigin(0.5).setDepth(12);
      this.labelTarget = this.add.text(0, 0, "FUSION CORE", { ...labelStyle, color: "#ffd166" }).setOrigin(0.5).setDepth(12);
      this.labelV0Line = this.add.text(0, 0, "V\u2080 BARRIER", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#f472ff"
      }).setOrigin(0, 0.5).setDepth(12);
      this.labelEnergyLine = this.add.text(0, 0, "E PARTICLE", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#ffd166"
      }).setOrigin(0, 0.5).setDepth(12);
      this.layoutChamber();
      this.collectorX = (this.chamberLeft + this.chamberRight) * 0.5;
      this.collectorY = this.chamberCenterY;
      this.targetCollectorX = this.collectorX;
      this.targetCollectorY = this.collectorY;
      this.collectorSprite.setPosition(this.collectorX, this.collectorY);
      this.input.on("pointerdown", (pointer) => {
        this.audio.unlockAndStartBgm();
        this.pointerActive = true;
        this.updateCollectorTargetFromPointer(pointer.x, pointer.y);
      });
      this.input.on("pointermove", (pointer) => {
        if (pointer.isDown || !pointer.wasTouch) {
          this.pointerActive = true;
          this.updateCollectorTargetFromPointer(pointer.x, pointer.y);
        }
      });
      this.input.on("pointerup", () => {
        this.pointerActive = false;
      });
      if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = {
          W: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          A: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A),
          S: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          D: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D),
          SPACE: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE)
        };
        this.wasd.SPACE.on("down", () => {
          if (this.screen === "playing" && !this.modalPaused) {
            this.launchWave();
          }
        });
      }
      this.resizeHandler = () => this.layoutChamber();
      this.scale.on("resize", this.resizeHandler);
      this.bindUiEvents();
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.unbindUiEvents();
      });
      this.spawnWavePacket();
      this.emitTelemetry();
    }
    onUiStart = () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      this.startGame();
    };
    onUiParams = (partial) => {
      this.setParams(partial);
    };
    onUiLaunch = () => {
      this.audio.unlockAndStartBgm();
      if (this.screen === "playing" && !this.modalPaused) {
        this.launchWave();
      }
    };
    onUiToggleAuto = () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      this.autoPulse = !this.autoPulse;
      this.emitTelemetry();
    };
    onUiSwitchMode = (nextMode) => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      this.setMode(nextMode);
    };
    onUiReplay = () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      this.resetChamber(this.mode);
    };
    onUiPauseModal = (paused) => {
      this.modalPaused = paused;
    };
    onUiSkipTutorial = () => {
      this.audio.playSfx("click");
      this.tutorialStep = -1;
      this.emitTelemetry();
    };
    onUiToggleMute = () => {
      const muted = this.audio.toggleMute();
      gameEvents.emit("sim:mute-changed", muted);
    };
    bindUiEvents() {
      gameEvents.on("ui:start", this.onUiStart);
      gameEvents.on("ui:params", this.onUiParams);
      gameEvents.on("ui:launch", this.onUiLaunch);
      gameEvents.on("ui:toggle-auto", this.onUiToggleAuto);
      gameEvents.on("ui:switch-mode", this.onUiSwitchMode);
      gameEvents.on("ui:replay", this.onUiReplay);
      gameEvents.on("ui:pause-modal", this.onUiPauseModal);
      gameEvents.on("ui:skip-tutorial", this.onUiSkipTutorial);
      gameEvents.on("ui:toggle-mute", this.onUiToggleMute);
    }
    unbindUiEvents() {
      gameEvents.off("ui:start", this.onUiStart);
      gameEvents.off("ui:params", this.onUiParams);
      gameEvents.off("ui:launch", this.onUiLaunch);
      gameEvents.off("ui:toggle-auto", this.onUiToggleAuto);
      gameEvents.off("ui:switch-mode", this.onUiSwitchMode);
      gameEvents.off("ui:replay", this.onUiReplay);
      gameEvents.off("ui:pause-modal", this.onUiPauseModal);
      gameEvents.off("ui:skip-tutorial", this.onUiSkipTutorial);
      gameEvents.off("ui:toggle-mute", this.onUiToggleMute);
    }
    startGame() {
      this.resetChamber("stellar");
    }
    resetChamber(mode) {
      this.mode = mode;
      this.screen = "playing";
      this.modalPaused = false;
      this.score = mode === "stellar" ? 0 : this.score;
      this.containment = 100;
      this.output = 0;
      this.strain = 0;
      this.surgeActive = false;
      this.surgeHeat = 0;
      this.nextSurgeThreshold = 24;
      this.tunnelChanceAccum = 0;
      this.tunneledCount = 0;
      this.packetsCollected = 0;
      this.autoPulseTimer = 0;
      this.alarmTimer = 0;
      this.surgeAlertFlash = 0;
      this.packets = [];
      for (const s of this.strays) s.sprite.destroy();
      this.strays = [];
      for (const c of this.callouts) c.text.destroy();
      this.callouts = [];
      this.sparks = [];
      this.applyModeVisuals();
      this.layoutChamber();
      if (mode === "microchip") {
        this.tutorialStep = -1;
        this.triggerConceptOnce("microchip_stm");
      }
      this.emitTelemetry();
    }
    setMode(mode) {
      if (mode === "microchip") {
        this.microchipUnlocked = true;
      }
      this.resetChamber(mode);
    }
    setParams(partial) {
      const prevDx = this.params.positionDeltaX;
      const prevL = this.params.barrierThickness;
      const prevE = this.params.particleEnergy;
      if (typeof partial.barrierThickness === "number") {
        this.params.barrierThickness = import_phaser.default.Math.Clamp(partial.barrierThickness, 0.15, 1);
      }
      if (typeof partial.particleEnergy === "number") {
        this.params.particleEnergy = import_phaser.default.Math.Clamp(partial.particleEnergy, 0.18, 0.9);
      }
      if (typeof partial.positionDeltaX === "number") {
        this.params.positionDeltaX = import_phaser.default.Math.Clamp(partial.positionDeltaX, 0.18, 1);
      }
      if (Math.abs(this.params.barrierThickness - prevL) > 0.03 || Math.abs(this.params.particleEnergy - prevE) > 0.03) {
        this.hasAdjustedBarrierOrEnergy = true;
      }
      if (Math.abs(this.params.positionDeltaX - prevDx) > 0.04) {
        this.hasAdjustedDeltaX = true;
        if (this.screen === "playing" && this.params.positionDeltaX < 0.42) {
          this.triggerConceptOnce("heisenberg");
        }
      }
      const prob = computeTunnelingProbability(this.params);
      if (this.screen === "playing") {
        if (this.tutorialStep === 1 && this.hasAdjustedBarrierOrEnergy && prob >= 0.3) {
          this.tutorialStep = 2;
        } else if (this.tutorialStep === 2 && this.hasAdjustedDeltaX && this.params.positionDeltaX <= 0.42) {
          this.tutorialStep = 3;
          if (!this.surgeActive) {
            this.triggerThermalSurge();
          }
        }
      }
      this.emitTelemetry();
    }
    launchWave() {
      if (this.screen !== "playing") return;
      this.spawnWavePacket();
      this.audio.playSfx("launch", {
        volume: 0.48,
        rate: 0.9 + this.params.particleEnergy * 0.35,
        jitter: 0.05
      });
      if (this.tutorialStep === 0) {
        this.tutorialStep = 1;
        this.emitTelemetry();
      }
    }
    spawnWavePacket() {
      const prob = computeTunnelingProbability(this.params);
      const deltaP = computeMomentumSpread(this.params.positionDeltaX);
      this.packets.push({
        x: 0.06,
        vx: 0.36 + this.params.particleEnergy * 0.22,
        width: 0.035 + this.params.positionDeltaX * 0.09,
        freq: 22 + deltaP * 9,
        amplitude: 1,
        kind: "incident",
        hasSplit: false,
        probSnapshot: prob,
        alive: true
      });
    }
    triggerThermalSurge() {
      if (this.screen !== "playing" || this.surgeActive) return;
      this.surgeActive = true;
      this.surgeAlertFlash = 1;
      this.alarmTimer = 0;
      this.audio.playSfx("alarm", { volume: 0.52 });
      const count = this.mode === "stellar" ? 5 : 6;
      const cx = (this.chamberLeft + this.chamberRight) * 0.5;
      const cy = this.chamberCenterY;
      const spanX = this.chamberRight - this.chamberLeft;
      const spanY = this.chamberBottom - this.chamberTop;
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + Math.random() * 0.5;
        const dist = 60 + Math.random() * Math.min(spanX, spanY) * 0.24;
        const sx = import_phaser.default.Math.Clamp(cx + Math.cos(angle) * dist, this.chamberLeft + 44, this.chamberRight - 44);
        const sy = import_phaser.default.Math.Clamp(cy + Math.sin(angle) * dist, this.chamberTop + 44, this.chamberBottom - 44);
        const speed = 55 + Math.random() * 65;
        const sprite = this.add.image(sx, sy, "stray_packet").setOrigin(0.5).setScale(this.getStrayScale()).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(14);
        this.strays.push({
          x: sx,
          y: sy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          sprite,
          pulsePhase: Math.random() * Math.PI * 2,
          beingPulled: false
        });
      }
      this.spawnCallout(cx, this.chamberTop + 42, "THERMAL SURGE!", "#ff4d6d");
      this.triggerConceptOnce("thermal_surge");
      this.emitTelemetry();
    }
    triggerConceptOnce(id) {
      if (this.seenConcepts.has(id)) return;
      this.seenConcepts.add(id);
      gameEvents.emit("sim:concept", id);
    }
    applyModeVisuals() {
      const isStellar = this.mode === "stellar";
      this.bgStellar.setVisible(isStellar);
      this.bgMicrochip.setVisible(!isStellar);
      this.fusionTargetSprite.setVisible(isStellar);
      this.stmProbeSprite.setVisible(!isStellar);
      this.labelTarget.setText(isStellar ? "FUSION CORE" : "STM PROBE");
      this.labelTarget.setColor(isStellar ? "#ffd166" : "#38f6ff");
    }
    getStrayScale() {
      const minDim = Math.min(this.scale.width, this.scale.height);
      return import_phaser.default.Math.Clamp(minDim * 0.075 / 1024, 0.036, 0.068);
    }
    layoutChamber() {
      const w = this.scale.width;
      const h = this.scale.height;
      const isCompactH = h < 450;
      const isPortrait = w < 560;
      for (const bg of [this.bgStellar, this.bgMicrochip]) {
        const scale = Math.max(w / bg.width, h / bg.height);
        bg.setPosition(w * 0.5, h * 0.5).setScale(scale);
      }
      this.darkVeil.setSize(w, h);
      const topReserve = isCompactH ? 56 : isPortrait ? 156 : 82;
      const bottomReserve = isCompactH ? 76 : isPortrait ? 225 : 118;
      const sideReserve = isPortrait ? 20 : Math.max(36, w * 0.045);
      this.chamberLeft = sideReserve;
      this.chamberRight = Math.max(this.chamberLeft + 240, w - sideReserve);
      this.chamberTop = topReserve;
      this.chamberBottom = Math.max(this.chamberTop + 140, h - bottomReserve);
      this.chamberCenterY = (this.chamberTop + this.chamberBottom) * 0.5;
      const chamberH = this.chamberBottom - this.chamberTop;
      const propSize = import_phaser.default.Math.Clamp(Math.min(w * 0.13, chamberH * 0.42), 54, 128);
      const propScale = propSize / 1024;
      this.emitterSprite.setPosition(this.chamberLeft + propSize * 0.45, this.chamberCenterY).setScale(propScale);
      const targetX = this.chamberRight - propSize * 0.48;
      this.fusionTargetSprite.setPosition(targetX, this.chamberCenterY).setScale(propScale * 1.12);
      this.stmProbeSprite.setPosition(targetX, this.chamberCenterY).setScale(propScale * 1.05);
      const collectorSize = import_phaser.default.Math.Clamp(Math.min(w, chamberH) * 0.25, 68, 124);
      this.collectorSprite.setScale(collectorSize / 1024);
      this.collectorX = import_phaser.default.Math.Clamp(this.collectorX, this.chamberLeft + 30, this.chamberRight - 30);
      this.collectorY = import_phaser.default.Math.Clamp(this.collectorY, this.chamberTop + 30, this.chamberBottom - 30);
      this.targetCollectorX = import_phaser.default.Math.Clamp(
        this.targetCollectorX,
        this.chamberLeft + 30,
        this.chamberRight - 30
      );
      this.targetCollectorY = import_phaser.default.Math.Clamp(
        this.targetCollectorY,
        this.chamberTop + 30,
        this.chamberBottom - 30
      );
      const labelY = this.chamberTop + 14;
      this.labelEmitter.setPosition(this.chamberLeft + propSize * 0.55, labelY);
      this.labelBarrier.setPosition((this.chamberLeft + this.chamberRight) * 0.5, labelY);
      this.labelTarget.setPosition(this.chamberRight - propSize * 0.55, labelY);
      for (const s of this.strays) {
        s.sprite.setScale(this.getStrayScale());
      }
    }
    updateCollectorTargetFromPointer(px, py) {
      this.targetCollectorX = import_phaser.default.Math.Clamp(px, this.chamberLeft + 24, this.chamberRight - 24);
      this.targetCollectorY = import_phaser.default.Math.Clamp(py, this.chamberTop + 24, this.chamberBottom - 24);
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.simTime += dt;
      this.fusionTargetSprite.rotation += dt * 0.28;
      this.collectorSprite.rotation -= dt * (this.surgeActive ? 1.8 : 0.45);
      if (this.screen === "title") {
        this.attractPulseTimer += dt;
        if (this.attractPulseTimer >= 1.7) {
          this.attractPulseTimer = 0;
          this.spawnWavePacket();
        }
        this.updatePackets(dt, true);
        this.updateSparks(dt);
        this.renderChamber();
        return;
      }
      if (this.screen !== "playing") {
        this.updateSparks(dt);
        this.updateCallouts(dt);
        this.renderChamber();
        return;
      }
      if (this.modalPaused) {
        this.renderChamber();
        return;
      }
      if (this.autoPulse) {
        this.autoPulseTimer += dt;
        if (this.autoPulseTimer >= 1.05) {
          this.autoPulseTimer = 0;
          this.launchWave();
        }
      }
      this.updateCollectorMovement(dt);
      this.updatePackets(dt, false);
      this.updateStrayPackets(dt);
      this.updateSparks(dt);
      this.updateCallouts(dt);
      if (this.surgeActive) {
        this.surgeAlertFlash = 0.5 + 0.5 * Math.sin(this.simTime * 7.5);
        this.alarmTimer += dt;
        if (this.alarmTimer >= 2.2) {
          this.alarmTimer = 0;
          this.audio.playSfx("alarm", { volume: 0.35 });
        }
        const strainRate = 2.6 + this.strays.length * 1.15;
        this.strain = Math.min(100, this.strain + strainRate * dt);
        const drainRate = 2.2 + this.strain / 100 * 5.2;
        this.containment = Math.max(0, this.containment - drainRate * dt);
        if (this.containment <= 0) {
          this.containment = 0;
          this.screen = "gameover";
          this.emitTelemetry();
          gameEvents.emit("sim:gameover", this.getTelemetry());
        }
      } else {
        this.surgeAlertFlash = Math.max(0, this.surgeAlertFlash - dt * 2.5);
        this.strain = Math.max(0, this.strain - 6.5 * dt);
        this.containment = Math.min(100, this.containment + 1.4 * dt);
      }
      this.telemetryTimer += dt;
      if (this.telemetryTimer >= 0.08) {
        this.telemetryTimer = 0;
        this.emitTelemetry();
      }
      this.renderChamber();
    }
    updateCollectorMovement(dt) {
      const moveSpeed = 480;
      let kx = 0;
      let ky = 0;
      if (this.cursors?.left.isDown || this.wasd?.A.isDown) kx -= 1;
      if (this.cursors?.right.isDown || this.wasd?.D.isDown) kx += 1;
      if (this.cursors?.up.isDown || this.wasd?.W.isDown) ky -= 1;
      if (this.cursors?.down.isDown || this.wasd?.S.isDown) ky += 1;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (pad) {
        if (Math.abs(pad.axes[0] || 0) > 0.2) kx += pad.axes[0];
        if (Math.abs(pad.axes[1] || 0) > 0.2) ky += pad.axes[1];
        if (pad.buttons[0]?.pressed && this.autoPulseTimer <= 0) {
          this.launchWave();
          this.autoPulseTimer = 0.25;
        }
      }
      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        this.targetCollectorX = import_phaser.default.Math.Clamp(
          this.collectorX + kx / Math.max(1, len) * moveSpeed * dt,
          this.chamberLeft + 24,
          this.chamberRight - 24
        );
        this.targetCollectorY = import_phaser.default.Math.Clamp(
          this.collectorY + ky / Math.max(1, len) * moveSpeed * dt,
          this.chamberTop + 24,
          this.chamberBottom - 24
        );
      }
      const lerp = 1 - Math.exp(-16 * dt);
      this.collectorX += (this.targetCollectorX - this.collectorX) * lerp;
      this.collectorY += (this.targetCollectorY - this.collectorY) * lerp;
      this.collectorSprite.setPosition(this.collectorX, this.collectorY);
      this.collectorSprite.setAlpha(this.surgeActive || this.pointerActive ? 0.96 : 0.55);
    }
    getBarrierBoundsNorm() {
      const halfWidth = 0.025 + this.params.barrierThickness * 0.115;
      return {
        left: 0.5 - halfWidth,
        right: 0.5 + halfWidth
      };
    }
    updatePackets(dt, attractOnly) {
      const { left: bLeft, right: bRight } = this.getBarrierBoundsNorm();
      const trackLeft = this.chamberLeft + 56;
      const trackRight = this.chamberRight - 56;
      const trackW = trackRight - trackLeft;
      for (const p of this.packets) {
        p.x += p.vx * dt;
        if (p.kind === "incident" && !p.hasSplit && p.x >= bLeft) {
          p.hasSplit = true;
          const prob = p.probSnapshot;
          const rAmp = Math.sqrt(Math.max(0.05, 1 - prob));
          const tAmp = Math.sqrt(prob);
          this.packets.push({
            x: bLeft - 0.01,
            vx: -p.vx * 0.85,
            width: p.width * 1.05,
            freq: p.freq,
            amplitude: rAmp * 0.8,
            kind: "reflected",
            hasSplit: true,
            probSnapshot: prob,
            alive: true
          });
          this.tunnelChanceAccum += prob;
          const didTunnel = attractOnly ? prob > 0.15 : this.tunnelChanceAccum >= 0.65 || Math.random() < prob;
          if (didTunnel) {
            this.tunnelChanceAccum = Math.max(0, this.tunnelChanceAccum - 1);
            this.packets.push({
              x: bRight + 0.01,
              vx: p.vx * 0.96,
              width: p.width * 0.92,
              freq: p.freq * 1.1,
              amplitude: Math.max(0.32, tAmp),
              kind: "tunneled",
              hasSplit: true,
              probSnapshot: prob,
              alive: true
            });
            if (!attractOnly) {
              this.audio.playSfx("tunnel", { volume: 0.45, rate: 0.95 + prob * 0.35 });
              this.spawnSparkBurst(
                trackLeft + bRight * trackW,
                this.chamberCenterY,
                this.mode === "stellar" ? 16765286 : 16020223,
                10
              );
            }
          }
          p.alive = false;
        }
        if (p.kind === "reflected" && p.x <= 0.04) {
          p.alive = false;
        }
        if (p.kind === "tunneled" && p.x >= 0.92) {
          p.alive = false;
          if (!attractOnly) {
            this.handleTunneledImpact(trackRight, this.chamberCenterY, p.probSnapshot);
          }
        }
      }
      this.packets = this.packets.filter((p) => p.alive);
    }
    handleTunneledImpact(hitX, hitY, prob) {
      const cfg = MODE_CONFIG[this.mode];
      this.tunneledCount += 1;
      const gain = cfg.outputPerTunnel * (0.75 + prob * 0.65);
      this.output = Math.min(100, this.output + gain);
      const pts = Math.round(100 + prob * 140);
      this.score += pts;
      this.audio.playSfx("fusion", { volume: 0.5, rate: 0.95 + this.output / 100 * 0.25 });
      this.spawnSparkBurst(hitX, hitY, this.mode === "stellar" ? 16765286 : 3733247, 18);
      this.spawnCallout(
        hitX - 36,
        hitY - 28,
        this.mode === "stellar" ? `+FUSION +${pts}` : `+STM SIGNAL +${pts}`,
        this.mode === "stellar" ? "#ffd166" : "#38f6ff"
      );
      const targetSprite = this.mode === "stellar" ? this.fusionTargetSprite : this.stmProbeSprite;
      const baseScale = targetSprite.scaleX;
      this.tweens.add({
        targets: targetSprite,
        scaleX: baseScale * 1.16,
        scaleY: baseScale * 1.16,
        duration: 90,
        yoyo: true
      });
      if (this.tunneledCount === 1) {
        this.triggerConceptOnce("tunneling");
      } else if (this.mode === "stellar" && this.tunneledCount === 3) {
        this.triggerConceptOnce("fusion");
      }
      this.surgeHeat += gain;
      if (!this.surgeActive && this.surgeHeat >= this.nextSurgeThreshold && this.output < 96) {
        this.surgeHeat = 0;
        this.nextSurgeThreshold = 28 + Math.random() * 8;
        this.triggerThermalSurge();
      }
      if (this.output >= 100) {
        this.output = 100;
        this.surgeActive = false;
        for (const s of this.strays) s.sprite.destroy();
        this.strays = [];
        if (this.mode === "stellar") {
          this.microchipUnlocked = true;
        }
        this.screen = "victory";
        this.audio.playSfx("unlock", { volume: 0.6 });
        this.emitTelemetry();
        gameEvents.emit("sim:victory", this.getTelemetry());
        return;
      }
      this.emitTelemetry();
    }
    updateStrayPackets(dt) {
      const collectorRadius = Math.max(46, this.collectorSprite.displayWidth * 0.56);
      const pullRadius = collectorRadius * 2.1;
      for (let i = this.strays.length - 1; i >= 0; i--) {
        const s = this.strays[i];
        s.pulsePhase += dt * 6;
        const dx = this.collectorX - s.x;
        const dy = this.collectorY - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist < pullRadius) {
          s.beingPulled = true;
          const pull = 620 * (1 - dist / pullRadius + 0.35);
          s.vx += dx / Math.max(1, dist) * pull * dt;
          s.vy += dy / Math.max(1, dist) * pull * dt;
        } else {
          s.beingPulled = false;
        }
        s.vx *= Math.pow(0.88, dt * 10);
        s.vy *= Math.pow(0.88, dt * 10);
        const speed = Math.hypot(s.vx, s.vy);
        if (speed < 48 && !s.beingPulled) {
          const ang = Math.atan2(s.vy || 0.2, s.vx || 1) + (Math.random() - 0.5) * 0.4;
          s.vx = Math.cos(ang) * 58;
          s.vy = Math.sin(ang) * 58;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const pad = 28;
        if (s.x < this.chamberLeft + pad) {
          s.x = this.chamberLeft + pad;
          s.vx = Math.abs(s.vx);
        } else if (s.x > this.chamberRight - pad) {
          s.x = this.chamberRight - pad;
          s.vx = -Math.abs(s.vx);
        }
        if (s.y < this.chamberTop + pad) {
          s.y = this.chamberTop + pad;
          s.vy = Math.abs(s.vy);
        } else if (s.y > this.chamberBottom - pad) {
          s.y = this.chamberBottom - pad;
          s.vy = -Math.abs(s.vy);
        }
        s.sprite.setPosition(s.x, s.y);
        const baseSc = this.getStrayScale();
        const pulse = 1 + Math.sin(s.pulsePhase) * 0.08;
        s.sprite.setScale(baseSc * pulse);
        if (dist <= collectorRadius * 0.78) {
          s.sprite.destroy();
          this.strays.splice(i, 1);
          this.packetsCollected += 1;
          this.score += 150;
          this.containment = Math.min(100, this.containment + 6);
          this.strain = Math.max(0, this.strain - 15);
          this.audio.playSfx("collect", { volume: 0.5, jitter: 0.1 });
          this.spawnSparkBurst(s.x, s.y, 3733247, 12);
          this.spawnCallout(s.x, s.y - 16, "+CONTAINED +150", "#38f6ff");
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate(12);
          }
          if (this.strays.length === 0 && this.surgeActive) {
            this.surgeActive = false;
            this.strain = Math.max(0, this.strain - 25);
            this.score += 300;
            this.audio.playSfx("unlock", { volume: 0.35, rate: 1.18 });
            this.spawnCallout(
              (this.chamberLeft + this.chamberRight) * 0.5,
              this.chamberCenterY - 40,
              "SURGE STABILIZED! +300",
              "#34d399"
            );
            if (this.tutorialStep === 3) {
              this.tutorialStep = -1;
            }
            this.emitTelemetry();
          }
        }
      }
    }
    spawnSparkBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 190;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          color,
          size: 2.2 + Math.random() * 2.8
        });
      }
    }
    spawnCallout(x, y, msg, color) {
      const txt = this.add.text(x, y, msg, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color,
        stroke: "#040814",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(20);
      this.callouts.push({ text: txt, vy: -38, life: 1.05, maxLife: 1.05 });
    }
    updateSparks(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.25, dt);
        sp.vy *= Math.pow(0.25, dt);
        sp.life -= dt;
        if (sp.life <= 0) {
          this.sparks.splice(i, 1);
        }
      }
    }
    updateCallouts(dt) {
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life -= dt;
        c.text.y += c.vy * dt;
        c.text.setAlpha(Math.max(0, c.life / c.maxLife));
        if (c.life <= 0) {
          c.text.destroy();
          this.callouts.splice(i, 1);
        }
      }
    }
    renderChamber() {
      const L = this.chamberLeft;
      const R = this.chamberRight;
      const T = this.chamberTop;
      const B = this.chamberBottom;
      const W = R - L;
      const H = B - T;
      const cy = this.chamberCenterY;
      this.gridGfx.clear();
      this.gridGfx.fillStyle(330524, 0.42);
      this.gridGfx.fillRoundedRect(L, T, W, H, 14);
      this.gridGfx.lineStyle(1, 3733247, 0.11);
      const cols = 12;
      for (let i = 1; i < cols; i++) {
        const gx = L + W * i / cols;
        this.gridGfx.lineBetween(gx, T + 4, gx, B - 4);
      }
      const rows = 6;
      for (let j = 1; j < rows; j++) {
        const gy = T + H * j / rows;
        this.gridGfx.lineBetween(L + 4, gy, R - 4, gy);
      }
      this.gridGfx.lineStyle(1.5, 3733247, 0.25);
      this.gridGfx.lineBetween(L + 12, cy, R - 12, cy);
      const borderCol = this.surgeActive ? 16731501 : this.mode === "stellar" ? 3733247 : 16020223;
      const borderAlpha = this.surgeActive ? 0.55 + this.surgeAlertFlash * 0.45 : 0.42;
      this.gridGfx.lineStyle(this.surgeActive ? 3 : 1.5, borderCol, borderAlpha);
      this.gridGfx.strokeRoundedRect(L, T, W, H, 14);
      const { left: bLeftN, right: bRightN } = this.getBarrierBoundsNorm();
      const trackLeft = L + 56;
      const trackRight = R - 56;
      const trackW = trackRight - trackLeft;
      const bx1 = trackLeft + bLeftN * trackW;
      const bx2 = trackLeft + bRightN * trackW;
      const bw = bx2 - bx1;
      const maxAmp = Math.min(H * 0.34, 115);
      const v0Y = cy - maxAmp * 0.92;
      const energyY = cy - maxAmp * (0.12 + this.params.particleEnergy * 0.8);
      this.barrierGfx.clear();
      const barrierColor = this.mode === "stellar" ? 16020223 : 11032055;
      this.barrierGfx.fillStyle(barrierColor, 0.16 + 0.04 * Math.sin(this.simTime * 4));
      this.barrierGfx.fillRect(bx1, T + 26, bw, H - 36);
      this.barrierGfx.lineStyle(1, barrierColor, 0.24);
      const stripeSpacing = 14;
      const offset = this.simTime * 28 % stripeSpacing;
      for (let y = T + 28 + offset; y < B - 12; y += stripeSpacing) {
        this.barrierGfx.lineBetween(bx1 + 2, y, bx2 - 2, y);
      }
      this.barrierGfx.lineStyle(3, barrierColor, 0.85);
      this.barrierGfx.lineBetween(bx1, T + 26, bx1, B - 10);
      this.barrierGfx.lineBetween(bx2, T + 26, bx2, B - 10);
      this.barrierGfx.lineStyle(8, barrierColor, 0.22);
      this.barrierGfx.lineBetween(bx1, T + 26, bx1, B - 10);
      this.barrierGfx.lineBetween(bx2, T + 26, bx2, B - 10);
      this.barrierGfx.lineStyle(1.5, 16020223, 0.6);
      this.barrierGfx.lineBetween(bx1 - 14, v0Y, bx2 + 14, v0Y);
      this.labelV0Line.setPosition(bx2 + 18, v0Y);
      this.barrierGfx.lineStyle(1.5, 16765286, 0.72);
      for (let dx = trackLeft; dx < bx1 - 4; dx += 14) {
        this.barrierGfx.lineBetween(dx, energyY, Math.min(dx + 8, bx1 - 4), energyY);
      }
      this.labelEnergyLine.setPosition(trackLeft + 6, energyY - 12);
      this.waveGfx.clear();
      const prob = computeTunnelingProbability(this.params);
      const steps = 150;
      const tunneledColor = this.mode === "stellar" ? 16765286 : 3733247;
      let prevX = trackLeft;
      let prevY = cy;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const sample = sampleOscilloscopeWave(u, this.simTime, this.params, bLeftN, bRightN, prob);
        const px = trackLeft + u * trackW;
        const py = cy - sample.yNorm * maxAmp * 0.78;
        const col = sample.region === "incident" ? 3733247 : sample.region === "barrier" ? 16020223 : tunneledColor;
        if (i > 0) {
          this.waveGfx.lineStyle(6, col, 0.16);
          this.waveGfx.lineBetween(prevX, prevY, px, py);
          this.waveGfx.lineStyle(2.2, col, 0.85);
          this.waveGfx.lineBetween(prevX, prevY, px, py);
        }
        prevX = px;
        prevY = py;
      }
      for (const p of this.packets) {
        const pCol = p.kind === "incident" ? 6225151 : p.kind === "reflected" ? 6333946 : tunneledColor;
        const halfSpan = p.width * 2.2;
        const segs = 32;
        let lastX = 0;
        let lastY = 0;
        let hasLast = false;
        for (let s = 0; s <= segs; s++) {
          const local = -halfSpan + 2 * halfSpan * s / segs;
          const u = p.x + local;
          if (u < 0.02 || u > 0.96) continue;
          const gauss = Math.exp(-(local * local) / (2 * p.width * p.width * 0.35));
          const ripple = Math.sin(local * p.freq * 6 - this.simTime * 14);
          const px = trackLeft + u * trackW;
          const py = cy - gauss * ripple * maxAmp * 0.92 * p.amplitude;
          if (hasLast) {
            this.waveGfx.lineStyle(9, pCol, 0.25 * gauss);
            this.waveGfx.lineBetween(lastX, lastY, px, py);
            this.waveGfx.lineStyle(3, 16777215, 0.85 * gauss);
            this.waveGfx.lineBetween(lastX, lastY, px, py);
          }
          lastX = px;
          lastY = py;
          hasLast = true;
        }
        const cxP = trackLeft + p.x * trackW;
        this.waveGfx.fillStyle(pCol, 0.32 * p.amplitude);
        this.waveGfx.fillCircle(cxP, cy, 14 + (1 - this.params.positionDeltaX) * 6);
        this.waveGfx.fillStyle(16777215, 0.9 * p.amplitude);
        this.waveGfx.fillCircle(cxP, cy, 4.5);
      }
      this.fxGfx.clear();
      for (const s of this.strays) {
        if (s.beingPulled) {
          this.fxGfx.lineStyle(3, 3733247, 0.65);
          this.fxGfx.lineBetween(this.collectorX, this.collectorY, s.x, s.y);
        }
      }
      for (const sp of this.sparks) {
        const a = Math.max(0, sp.life / sp.maxLife);
        this.fxGfx.fillStyle(sp.color, a);
        this.fxGfx.fillCircle(sp.x, sp.y, sp.size * a);
      }
    }
    getTelemetry() {
      return {
        screen: this.screen,
        mode: this.mode,
        score: this.score,
        containment: Math.round(this.containment),
        output: Math.round(this.output),
        strain: Math.round(this.strain),
        tunnelProbability: computeTunnelingProbability(this.params),
        momentumSpread: computeMomentumSpread(this.params.positionDeltaX),
        surgeActive: this.surgeActive,
        strayCount: this.strays.length,
        autoPulse: this.autoPulse,
        microchipUnlocked: this.microchipUnlocked,
        tunneledCount: this.tunneledCount,
        packetsCollected: this.packetsCollected,
        tutorialStep: this.tutorialStep,
        params: { ...this.params }
      };
    }
    emitTelemetry() {
      gameEvents.emit("sim:telemetry", this.getTelemetry());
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

  // src/systems/audioManager.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_quantum_lab.mp3",
    launch: "assets/audio/sfx_launch.wav",
    tunnel: "assets/audio/sfx_tunnel.wav",
    fusion: "assets/audio/sfx_fusion.wav",
    alarm: "assets/audio/sfx_alarm.wav",
    collect: "assets/audio/sfx_collect.wav",
    click: "assets/audio/sfx_click.wav",
    unlock: "assets/audio/sfx_unlock.wav"
  };
  var LabAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.55,
        muteStorageKey: "quantum_barrier_lab_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.3, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    titleOverlay;
    uiRoot;
    btnStart;
    modePill;
    valContainment;
    barContainment;
    labelOutput;
    valOutput;
    barOutput;
    valStrain;
    barStrain;
    valProb;
    valScore;
    btnModeSwitch;
    btnGlossary;
    btnMute;
    surgeBanner;
    tutorialCard;
    tutStepTag;
    tutTitle;
    tutBody;
    btnTutSkip;
    sliderBarrier;
    sliderEnergy;
    sliderDx;
    readoutBarrier;
    readoutEnergy;
    readoutDx;
    btnLaunch;
    btnAuto;
    conceptModal;
    conceptKicker;
    conceptTitle;
    conceptBody;
    conceptRealworld;
    btnConceptOk;
    btnConceptGlossary;
    endModal;
    endKicker;
    endTitle;
    endBody;
    endStats;
    btnEndReplay;
    btnEndNext;
    glossaryDrawer;
    glossaryList;
    btnGlossaryClose;
    currentMode = "stellar";
    isCoarsePointer = false;
    constructor() {
      this.isCoarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      this.titleOverlay = this.req("title-overlay");
      this.uiRoot = this.req("ui-root");
      this.btnStart = this.req("btn-start");
      this.modePill = this.req("mode-pill");
      this.valContainment = this.req("val-containment");
      this.barContainment = this.req("bar-containment");
      this.labelOutput = this.req("label-output");
      this.valOutput = this.req("val-output");
      this.barOutput = this.req("bar-output");
      this.valStrain = this.req("val-strain");
      this.barStrain = this.req("bar-strain");
      this.valProb = this.req("val-prob");
      this.valScore = this.req("val-score");
      this.btnModeSwitch = this.req("btn-mode-switch");
      this.btnGlossary = this.req("btn-glossary");
      this.btnMute = this.req("btn-mute");
      this.surgeBanner = this.req("surge-banner");
      this.tutorialCard = this.req("tutorial-card");
      this.tutStepTag = this.req("tut-step-tag");
      this.tutTitle = this.req("tut-title");
      this.tutBody = this.req("tut-body");
      this.btnTutSkip = this.req("btn-tut-skip");
      this.sliderBarrier = this.req("slider-barrier");
      this.sliderEnergy = this.req("slider-energy");
      this.sliderDx = this.req("slider-dx");
      this.readoutBarrier = this.req("readout-barrier");
      this.readoutEnergy = this.req("readout-energy");
      this.readoutDx = this.req("readout-dx");
      this.btnLaunch = this.req("btn-launch");
      this.btnAuto = this.req("btn-auto");
      this.conceptModal = this.req("concept-modal");
      this.conceptKicker = this.req("concept-kicker");
      this.conceptTitle = this.req("concept-title");
      this.conceptBody = this.req("concept-body");
      this.conceptRealworld = this.req("concept-realworld");
      this.btnConceptOk = this.req("btn-concept-ok");
      this.btnConceptGlossary = this.req("btn-concept-glossary");
      this.endModal = this.req("end-modal");
      this.endKicker = this.req("end-kicker");
      this.endTitle = this.req("end-title");
      this.endBody = this.req("end-body");
      this.endStats = this.req("end-stats");
      this.btnEndReplay = this.req("btn-end-replay");
      this.btnEndNext = this.req("btn-end-next");
      this.glossaryDrawer = this.req("glossary-drawer");
      this.glossaryList = this.req("glossary-list");
      this.btnGlossaryClose = this.req("btn-glossary-close");
      this.populateGlossary();
      this.bindDom();
      this.bindEvents();
    }
    req(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing DOM element #${id}`);
      return el;
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const item of GLOSSARY_ENTRIES) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.innerHTML = `
        <div class="glossary-term">${item.term}</div>
        <div class="glossary-plain">${item.plain}</div>
        <div class="glossary-example"><strong>In Real Life:</strong> ${item.example}</div>
      `;
        this.glossaryList.appendChild(card);
      }
    }
    bindDom() {
      const startAction = () => {
        this.titleOverlay.classList.add("hidden");
        this.uiRoot.classList.remove("hidden");
        this.endModal.classList.add("hidden");
        gameEvents.emit("ui:start");
      };
      this.btnStart.addEventListener("click", startAction);
      this.sliderBarrier.addEventListener("input", () => {
        gameEvents.emit("ui:params", {
          barrierThickness: Number(this.sliderBarrier.value) / 100
        });
      });
      this.sliderEnergy.addEventListener("input", () => {
        gameEvents.emit("ui:params", {
          particleEnergy: Number(this.sliderEnergy.value) / 100
        });
      });
      this.sliderDx.addEventListener("input", () => {
        gameEvents.emit("ui:params", {
          positionDeltaX: Number(this.sliderDx.value) / 100
        });
      });
      this.btnLaunch.addEventListener("click", () => {
        gameEvents.emit("ui:launch");
      });
      this.btnAuto.addEventListener("click", () => {
        gameEvents.emit("ui:toggle-auto");
      });
      this.btnTutSkip.addEventListener("click", () => {
        gameEvents.emit("ui:skip-tutorial");
      });
      this.btnMute.addEventListener("click", () => {
        gameEvents.emit("ui:toggle-mute");
      });
      this.btnModeSwitch.addEventListener("click", () => {
        const next = this.currentMode === "stellar" ? "microchip" : "stellar";
        gameEvents.emit("ui:switch-mode", next);
      });
      this.btnGlossary.addEventListener("click", () => this.openGlossary());
      this.btnGlossaryClose.addEventListener("click", () => this.closeGlossary());
      this.btnConceptOk.addEventListener("click", () => {
        this.conceptModal.classList.add("hidden");
        gameEvents.emit("ui:pause-modal", false);
      });
      this.btnConceptGlossary.addEventListener("click", () => {
        this.conceptModal.classList.add("hidden");
        this.openGlossary();
      });
      this.btnEndReplay.addEventListener("click", () => {
        this.endModal.classList.add("hidden");
        gameEvents.emit("ui:replay");
      });
      this.btnEndNext.addEventListener("click", () => {
        this.endModal.classList.add("hidden");
        const next = this.currentMode === "stellar" ? "microchip" : "stellar";
        gameEvents.emit("ui:switch-mode", next);
      });
    }
    bindEvents() {
      gameEvents.on("sim:telemetry", (t) => this.renderTelemetry(t));
      gameEvents.on("sim:concept", (id) => this.showConcept(id));
      gameEvents.on("sim:victory", (t) => this.showEndModal(true, t));
      gameEvents.on("sim:gameover", (t) => this.showEndModal(false, t));
      gameEvents.on("sim:mute-changed", (muted) => {
        this.btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
      });
    }
    openGlossary() {
      this.conceptModal.classList.add("hidden");
      this.glossaryDrawer.classList.remove("hidden");
      gameEvents.emit("ui:pause-modal", true);
    }
    closeGlossary() {
      this.glossaryDrawer.classList.add("hidden");
      gameEvents.emit("ui:pause-modal", false);
    }
    showConcept(id) {
      const info = CONCEPT_EXPLANATIONS[id];
      if (!info) return;
      this.conceptKicker.textContent = info.kicker;
      this.conceptTitle.textContent = info.title;
      this.conceptBody.textContent = info.body;
      this.conceptRealworld.textContent = info.realWorld;
      this.conceptModal.classList.remove("hidden");
      gameEvents.emit("ui:pause-modal", true);
    }
    showEndModal(victory, t) {
      this.conceptModal.classList.add("hidden");
      this.endModal.classList.remove("hidden");
      if (victory) {
        if (t.mode === "stellar") {
          this.endKicker.textContent = "Stellar Core Stabilized!";
          this.endTitle.textContent = "The Sun Shines Bright!";
          this.endBody.textContent = "You harnessed Heisenberg Uncertainty and Quantum Tunneling to sustain proton-proton fusion while containing every thermal surge!";
          this.btnEndNext.textContent = "Enter Microchip / STM Lab";
          this.btnEndNext.classList.remove("hidden");
        } else {
          this.endKicker.textContent = "Quantum Engineering Mastery!";
          this.endTitle.textContent = "STM Atomic Scan Complete!";
          this.endBody.textContent = "You precisely tuned nanometer electron tunneling currents across the microchip barrier\u2014just like real Scanning Tunneling Microscopes and flash-memory engineers!";
          this.btnEndNext.textContent = "Return to Stellar Core";
          this.btnEndNext.classList.remove("hidden");
        }
      } else {
        this.endKicker.textContent = "Magnetic Containment Breach";
        this.endTitle.textContent = "Chamber Overheated!";
        this.endBody.textContent = "Stray plasma packets drained the containment field to zero. Sweep the cyan Magnetic Ring over glowing stray orbs during thermal surges to stabilize the core!";
        this.btnEndNext.classList.add("hidden");
      }
      this.endStats.textContent = `Score: ${t.score}  |  Tunneled Waves: ${t.tunneledCount}  |  Stray Packets Contained: ${t.packetsCollected}`;
    }
    renderTelemetry(t) {
      this.currentMode = t.mode;
      if (t.screen === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.uiRoot.classList.add("hidden");
        return;
      }
      this.titleOverlay.classList.add("hidden");
      this.uiRoot.classList.remove("hidden");
      const cfg = MODE_CONFIG[t.mode];
      this.modePill.textContent = cfg.shortBadge;
      this.modePill.classList.toggle("microchip", t.mode === "microchip");
      this.valContainment.textContent = `${t.containment}%`;
      this.barContainment.style.width = `${t.containment}%`;
      this.barContainment.classList.toggle("low", t.containment < 35);
      this.labelOutput.textContent = cfg.outputLabel;
      this.valOutput.textContent = `${t.output}%`;
      this.barOutput.style.width = `${t.output}%`;
      this.barOutput.classList.toggle("microchip", t.mode === "microchip");
      this.valStrain.textContent = `${t.strain}%`;
      this.barStrain.style.width = `${t.strain}%`;
      this.valProb.textContent = `${Math.round(t.tunnelProbability * 100)}%`;
      this.valScore.textContent = `${t.score}`;
      this.btnAuto.textContent = t.autoPulse ? "Auto: ON" : "Auto: OFF";
      this.btnAuto.classList.toggle("active", t.autoPulse);
      if (t.microchipUnlocked) {
        this.btnModeSwitch.classList.remove("hidden");
        this.btnModeSwitch.textContent = t.mode === "stellar" ? "STM Lab" : "Stellar Core";
      }
      const L = t.params.barrierThickness;
      const E = t.params.particleEnergy;
      const dx = t.params.positionDeltaX;
      this.sliderBarrier.value = String(Math.round(L * 100));
      this.sliderEnergy.value = String(Math.round(E * 100));
      this.sliderDx.value = String(Math.round(dx * 100));
      this.readoutBarrier.textContent = `${(L * cfg.thicknessScale).toFixed(2)} ${cfg.thicknessUnit}`;
      this.readoutEnergy.textContent = `${E.toFixed(2)} V\u2080`;
      this.readoutDx.textContent = `\u0394x ${dx.toFixed(2)} \u2192 \u0394p ${t.momentumSpread.toFixed(1)}`;
      this.surgeBanner.classList.toggle("hidden", !t.surgeActive);
      if (t.tutorialStep >= 0 && t.tutorialStep < TUTORIAL_STEPS.length && t.screen === "playing") {
        const step = TUTORIAL_STEPS[t.tutorialStep];
        this.tutStepTag.textContent = `Interactive Guide \u2022 Step ${t.tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
        this.tutTitle.textContent = step.title;
        this.tutBody.textContent = this.isCoarsePointer ? step.bodyTouch : step.bodyDesktop;
        this.tutorialCard.classList.remove("hidden");
      } else {
        this.tutorialCard.classList.add("hidden");
      }
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new LabAudio();
    void audio.preload();
    new HudController();
    const labScene = new LabScene(audio);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#050814",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [labScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const handle = {
      get state() {
        return {
          screen: labScene.screen,
          score: labScene.score,
          lives: labScene.containment > 0 ? 1 : 0,
          mode: labScene.mode,
          containment: Math.round(labScene.containment),
          output: Math.round(labScene.output),
          strain: Math.round(labScene.strain),
          tunnelProbability: Number(computeTunnelingProbability(labScene.params).toFixed(3)),
          surgeActive: labScene.surgeActive,
          strayCount: labScene.getTelemetry().strayCount,
          player: {
            x: Math.round(labScene.collectorX),
            y: Math.round(labScene.collectorY)
          },
          params: { ...labScene.params }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          labScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("LabScene");
      },
      resume() {
        game.scene.resume("LabScene");
      },
      startGame() {
        labScene.startGame();
      },
      launchWave() {
        labScene.launchWave();
      },
      triggerThermalSurge() {
        labScene.triggerThermalSurge();
      },
      setMode(mode) {
        labScene.setMode(mode);
      },
      setParams(partial) {
        labScene.setParams(partial);
      }
    };
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTJNWjhlNi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL0xhYlNjZW5lLnRzIiwgIi4uL3NyYy9waHlzaWNzL3F1YW50dW1NYXRoLnRzIiwgIi4uL3NyYy9kYXRhL2VkdWNhdGlvbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9zeXN0ZW1zL2V2ZW50cy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvYXVkaW9NYW5hZ2VyLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBMYWJTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0xhYlNjZW5lJztcbmltcG9ydCB7IExhYkF1ZGlvIH0gZnJvbSAnLi9zeXN0ZW1zL2F1ZGlvTWFuYWdlcic7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcbmltcG9ydCB7IGNvbXB1dGVUdW5uZWxpbmdQcm9iYWJpbGl0eSB9IGZyb20gJy4vcGh5c2ljcy9xdWFudHVtTWF0aCc7XG5pbXBvcnQgeyBHYW1lSGFuZGxlLCBMYWJNb2RlLCBRdWFudHVtUGFyYW1zIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHJlYWRpbmVzcyByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgTGFiQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgbmV3IEh1ZENvbnRyb2xsZXIoKTtcblxuICBjb25zdCBsYWJTY2VuZSA9IG5ldyBMYWJTY2VuZShhdWRpbyk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDUwODE0JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbbGFiU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogbGFiU2NlbmUuc2NyZWVuLFxuICAgICAgICBzY29yZTogbGFiU2NlbmUuc2NvcmUsXG4gICAgICAgIGxpdmVzOiBsYWJTY2VuZS5jb250YWlubWVudCA+IDAgPyAxIDogMCxcbiAgICAgICAgbW9kZTogbGFiU2NlbmUubW9kZSxcbiAgICAgICAgY29udGFpbm1lbnQ6IE1hdGgucm91bmQobGFiU2NlbmUuY29udGFpbm1lbnQpLFxuICAgICAgICBvdXRwdXQ6IE1hdGgucm91bmQobGFiU2NlbmUub3V0cHV0KSxcbiAgICAgICAgc3RyYWluOiBNYXRoLnJvdW5kKGxhYlNjZW5lLnN0cmFpbiksXG4gICAgICAgIHR1bm5lbFByb2JhYmlsaXR5OiBOdW1iZXIoY29tcHV0ZVR1bm5lbGluZ1Byb2JhYmlsaXR5KGxhYlNjZW5lLnBhcmFtcykudG9GaXhlZCgzKSksXG4gICAgICAgIHN1cmdlQWN0aXZlOiBsYWJTY2VuZS5zdXJnZUFjdGl2ZSxcbiAgICAgICAgc3RyYXlDb3VudDogbGFiU2NlbmUuZ2V0VGVsZW1ldHJ5KCkuc3RyYXlDb3VudCxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgeDogTWF0aC5yb3VuZChsYWJTY2VuZS5jb2xsZWN0b3JYKSxcbiAgICAgICAgICB5OiBNYXRoLnJvdW5kKGxhYlNjZW5lLmNvbGxlY3RvclkpLFxuICAgICAgICB9LFxuICAgICAgICBwYXJhbXM6IHsgLi4ubGFiU2NlbmUucGFyYW1zIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgbGFiU2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdMYWJTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ0xhYlNjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBsYWJTY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIGxhdW5jaFdhdmUoKSB7XG4gICAgICBsYWJTY2VuZS5sYXVuY2hXYXZlKCk7XG4gICAgfSxcbiAgICB0cmlnZ2VyVGhlcm1hbFN1cmdlKCkge1xuICAgICAgbGFiU2NlbmUudHJpZ2dlclRoZXJtYWxTdXJnZSgpO1xuICAgIH0sXG4gICAgc2V0TW9kZShtb2RlOiBMYWJNb2RlKSB7XG4gICAgICBsYWJTY2VuZS5zZXRNb2RlKG1vZGUpO1xuICAgIH0sXG4gICAgc2V0UGFyYW1zKHBhcnRpYWw6IFBhcnRpYWw8UXVhbnR1bVBhcmFtcz4pIHtcbiAgICAgIGxhYlNjZW5lLnNldFBhcmFtcyhwYXJ0aWFsKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQge1xuICBDb25jZXB0SWQsXG4gIExhYk1vZGUsXG4gIExhYlRlbGVtZXRyeSxcbiAgUXVhbnR1bVBhcmFtcyxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7XG4gIGNvbXB1dGVNb21lbnR1bVNwcmVhZCxcbiAgY29tcHV0ZVR1bm5lbGluZ1Byb2JhYmlsaXR5LFxuICBzYW1wbGVPc2NpbGxvc2NvcGVXYXZlLFxufSBmcm9tICcuLi9waHlzaWNzL3F1YW50dW1NYXRoJztcbmltcG9ydCB7IE1PREVfQ09ORklHIH0gZnJvbSAnLi4vZGF0YS9lZHVjYXRpb24nO1xuaW1wb3J0IHsgZ2FtZUV2ZW50cyB9IGZyb20gJy4uL3N5c3RlbXMvZXZlbnRzJztcbmltcG9ydCB7IExhYkF1ZGlvIH0gZnJvbSAnLi4vc3lzdGVtcy9hdWRpb01hbmFnZXInO1xuXG5pbnRlcmZhY2UgV2F2ZVBhY2tldCB7XG4gIHg6IG51bWJlcjsgLy8gbm9ybWFsaXplZCAwLi4xIGFjcm9zcyBjaGFtYmVyIHRyYWNrXG4gIHZ4OiBudW1iZXI7XG4gIHdpZHRoOiBudW1iZXI7IC8vIHNwYXRpYWwgd2lkdGggKHRpZWQgdG8gXHUwMzk0eClcbiAgZnJlcTogbnVtYmVyOyAvLyBpbnRlcm5hbCByaXBwbGUgZnJlcXVlbmN5ICh0aWVkIHRvIFx1MDM5NHApXG4gIGFtcGxpdHVkZTogbnVtYmVyO1xuICBraW5kOiAnaW5jaWRlbnQnIHwgJ3JlZmxlY3RlZCcgfCAndHVubmVsZWQnO1xuICBoYXNTcGxpdDogYm9vbGVhbjtcbiAgcHJvYlNuYXBzaG90OiBudW1iZXI7XG4gIGFsaXZlOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgU3RyYXlQYWNrZXQge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHB1bHNlUGhhc2U6IG51bWJlcjtcbiAgYmVpbmdQdWxsZWQ6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBTcGFyayB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRpbmdDYWxsb3V0IHtcbiAgdGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogTGFiQXVkaW87XG5cbiAgLy8gU2NyZWVuICYgc2ltdWxhdGlvbiBzdGF0ZVxuICBwdWJsaWMgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHB1YmxpYyBtb2RlOiBMYWJNb2RlID0gJ3N0ZWxsYXInO1xuICBwdWJsaWMgcGFyYW1zOiBRdWFudHVtUGFyYW1zID0ge1xuICAgIGJhcnJpZXJUaGlja25lc3M6IDAuNjIsXG4gICAgcGFydGljbGVFbmVyZ3k6IDAuNTUsXG4gICAgcG9zaXRpb25EZWx0YVg6IDAuNTUsXG4gIH07XG5cbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIGNvbnRhaW5tZW50ID0gMTAwO1xuICBwdWJsaWMgb3V0cHV0ID0gMDtcbiAgcHVibGljIHN0cmFpbiA9IDA7XG4gIHB1YmxpYyBzdXJnZUFjdGl2ZSA9IGZhbHNlO1xuICBwdWJsaWMgYXV0b1B1bHNlID0gZmFsc2U7XG4gIHB1YmxpYyBtaWNyb2NoaXBVbmxvY2tlZCA9IGZhbHNlO1xuICBwdWJsaWMgdHVubmVsZWRDb3VudCA9IDA7XG4gIHB1YmxpYyBwYWNrZXRzQ29sbGVjdGVkID0gMDtcbiAgcHVibGljIHR1dG9yaWFsU3RlcCA9IDA7IC8vIDAuLjMsIC0xIHdoZW4gZG9uZS9za2lwcGVkXG5cbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBtb2RhbFBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGF1dG9QdWxzZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBhdHRyYWN0UHVsc2VUaW1lciA9IDA7XG4gIHByaXZhdGUgYWxhcm1UaW1lciA9IDA7XG4gIHByaXZhdGUgc3VyZ2VIZWF0ID0gMDtcbiAgcHJpdmF0ZSBuZXh0U3VyZ2VUaHJlc2hvbGQgPSAyNjtcbiAgcHJpdmF0ZSB0dW5uZWxDaGFuY2VBY2N1bSA9IDA7XG4gIHByaXZhdGUgdGVsZW1ldHJ5VGltZXIgPSAwO1xuICBwcml2YXRlIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8Q29uY2VwdElkPigpO1xuICBwcml2YXRlIGhhc0FkanVzdGVkQmFycmllck9yRW5lcmd5ID0gZmFsc2U7XG4gIHByaXZhdGUgaGFzQWRqdXN0ZWREZWx0YVggPSBmYWxzZTtcbiAgcHJpdmF0ZSBzdXJnZUFsZXJ0Rmxhc2ggPSAwO1xuXG4gIC8vIExheW91dCBib3VuZHMgKHVwZGF0ZWQgb24gcmVzaXplKVxuICBwcml2YXRlIGNoYW1iZXJMZWZ0ID0gOTA7XG4gIHByaXZhdGUgY2hhbWJlclJpZ2h0ID0gMTE5MDtcbiAgcHJpdmF0ZSBjaGFtYmVyVG9wID0gMTAwO1xuICBwcml2YXRlIGNoYW1iZXJCb3R0b20gPSA1NjA7XG4gIHByaXZhdGUgY2hhbWJlckNlbnRlclkgPSAzMzA7XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmdTdGVsbGFyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJnTWljcm9jaGlwITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGRhcmtWZWlsITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBncmlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJhcnJpZXJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgd2F2ZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIGVtaXR0ZXJTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZnVzaW9uVGFyZ2V0U3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN0bVByb2JlU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNvbGxlY3RvclNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICBwcml2YXRlIGxhYmVsRW1pdHRlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxhYmVsQmFycmllciE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxhYmVsVGFyZ2V0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxFbmVyZ3lMaW5lITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxWMExpbmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBEeW5hbWljIGVudGl0aWVzXG4gIHByaXZhdGUgcGFja2V0czogV2F2ZVBhY2tldFtdID0gW107XG4gIHByaXZhdGUgc3RyYXlzOiBTdHJheVBhY2tldFtdID0gW107XG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1tdID0gW107XG4gIHByaXZhdGUgY2FsbG91dHM6IEZsb2F0aW5nQ2FsbG91dFtdID0gW107XG5cbiAgLy8gTWFnbmV0aWMgY29sbGVjdG9yIHBvc2l0aW9uICYgY29udHJvbHNcbiAgcHVibGljIGNvbGxlY3RvclggPSA2NDA7XG4gIHB1YmxpYyBjb2xsZWN0b3JZID0gMzMwO1xuICBwcml2YXRlIHRhcmdldENvbGxlY3RvclggPSA2NDA7XG4gIHByaXZhdGUgdGFyZ2V0Q29sbGVjdG9yWSA9IDMzMDtcbiAgcHJpdmF0ZSBwb2ludGVyQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgY3Vyc29ycz86IFBoYXNlci5UeXBlcy5JbnB1dC5LZXlib2FyZC5DdXJzb3JLZXlzO1xuICBwcml2YXRlIHdhc2Q/OiB7XG4gICAgVzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBBOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIFM6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgRDogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBTUEFDRTogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgfTtcblxuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGF1ZGlvOiBMYWJBdWRpbykge1xuICAgIHN1cGVyKHsga2V5OiAnTGFiU2NlbmUnIH0pO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfc3RlbGxhcicsICdhc3NldHMvYmFja2dyb3VuZHMvc3RlbGxhcl9jaGFtYmVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfbWljcm9jaGlwJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9taWNyb2NoaXBfY2hhbWJlci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2VtaXR0ZXInLCAnYXNzZXRzL3Nwcml0ZXMvZW1pdHRlcl9ub3p6bGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdmdXNpb25fdGFyZ2V0JywgJ2Fzc2V0cy9zcHJpdGVzL2Z1c2lvbl90YXJnZXQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdG1fcHJvYmUnLCAnYXNzZXRzL3Nwcml0ZXMvc3RtX3Byb2JlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29sbGVjdG9yJywgJ2Fzc2V0cy9zcHJpdGVzL21hZ25ldGljX2NvbGxlY3Rvci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0cmF5X3BhY2tldCcsICdhc3NldHMvc3ByaXRlcy9zdHJheV9wYWNrZXQucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IGFycmF5cyBvbiBzY2VuZSBzdGFydC9yZXN0YXJ0XG4gICAgdGhpcy5wYWNrZXRzID0gW107XG4gICAgdGhpcy5zdHJheXMgPSBbXTtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICAgIHRoaXMuY2FsbG91dHMgPSBbXTtcblxuICAgIHRoaXMuYmdTdGVsbGFyID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JnX3N0ZWxsYXInKS5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmJnTWljcm9jaGlwID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JnX21pY3JvY2hpcCcpLnNldE9yaWdpbigwLjUpLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuZGFya1ZlaWwgPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgMCwgMTI4MCwgNzIwLCAweDA0MDgxNywgMC41Nikuc2V0T3JpZ2luKDApO1xuXG4gICAgdGhpcy5ncmlkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmJhcnJpZXJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMud2F2ZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICB0aGlzLmVtaXR0ZXJTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZW1pdHRlcicpLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuZnVzaW9uVGFyZ2V0U3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Z1c2lvbl90YXJnZXQnKS5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLnN0bVByb2JlU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3N0bV9wcm9iZScpLnNldE9yaWdpbigwLjUpLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5jb2xsZWN0b3JTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdjb2xsZWN0b3InKVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgIC5zZXRBbHBoYSgwLjcyKVxuICAgICAgLnNldERlcHRoKDE1KTtcblxuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgY29sb3I6ICcjOWNiM2QxJyxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoNiwgMTIsIDI4LCAwLjcyKScsXG4gICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDMgfSxcbiAgICB9O1xuXG4gICAgdGhpcy5sYWJlbEVtaXR0ZXIgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdFTUlUVEVSJywgbGFiZWxTdHlsZSkuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMubGFiZWxCYXJyaWVyID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdFTkVSR1kgQkFSUklFUicsIHsgLi4ubGFiZWxTdHlsZSwgY29sb3I6ICcjZjQ3MmZmJyB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMubGFiZWxUYXJnZXQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0ZVU0lPTiBDT1JFJywgeyAuLi5sYWJlbFN0eWxlLCBjb2xvcjogJyNmZmQxNjYnIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMik7XG4gICAgdGhpcy5sYWJlbFYwTGluZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnVlx1MjA4MCBCQVJSSUVSJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBjb2xvcjogJyNmNDcyZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgLnNldERlcHRoKDEyKTtcbiAgICB0aGlzLmxhYmVsRW5lcmd5TGluZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnRSBQQVJUSUNMRScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZkMTY2JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMik7XG5cbiAgICB0aGlzLmxheW91dENoYW1iZXIoKTtcbiAgICB0aGlzLmNvbGxlY3RvclggPSAodGhpcy5jaGFtYmVyTGVmdCArIHRoaXMuY2hhbWJlclJpZ2h0KSAqIDAuNTtcbiAgICB0aGlzLmNvbGxlY3RvclkgPSB0aGlzLmNoYW1iZXJDZW50ZXJZO1xuICAgIHRoaXMudGFyZ2V0Q29sbGVjdG9yWCA9IHRoaXMuY29sbGVjdG9yWDtcbiAgICB0aGlzLnRhcmdldENvbGxlY3RvclkgPSB0aGlzLmNvbGxlY3Rvclk7XG4gICAgdGhpcy5jb2xsZWN0b3JTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5jb2xsZWN0b3JYLCB0aGlzLmNvbGxlY3RvclkpO1xuXG4gICAgLy8gSW5wdXQgc2V0dXA6IHBvaW50ZXIgZHJhZy9tb3ZlIHN0ZWVycyBtYWduZXRpYyBmaWVsZCBkaXJlY3RseVxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnBvaW50ZXJBY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy51cGRhdGVDb2xsZWN0b3JUYXJnZXRGcm9tUG9pbnRlcihwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHBvaW50ZXIuaXNEb3duIHx8ICFwb2ludGVyLndhc1RvdWNoKSB7XG4gICAgICAgIHRoaXMucG9pbnRlckFjdGl2ZSA9IHRydWU7XG4gICAgICAgIHRoaXMudXBkYXRlQ29sbGVjdG9yVGFyZ2V0RnJvbVBvaW50ZXIocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyQWN0aXZlID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5pbnB1dC5rZXlib2FyZCkge1xuICAgICAgdGhpcy5jdXJzb3JzID0gdGhpcy5pbnB1dC5rZXlib2FyZC5jcmVhdGVDdXJzb3JLZXlzKCk7XG4gICAgICB0aGlzLndhc2QgPSB7XG4gICAgICAgIFc6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5XKSxcbiAgICAgICAgQTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpLFxuICAgICAgICBTOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuUyksXG4gICAgICAgIEQ6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5EKSxcbiAgICAgICAgU1BBQ0U6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TUEFDRSksXG4gICAgICB9O1xuICAgICAgdGhpcy53YXNkLlNQQUNFLm9uKCdkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5tb2RhbFBhdXNlZCkge1xuICAgICAgICAgIHRoaXMubGF1bmNoV2F2ZSgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB0aGlzLmxheW91dENoYW1iZXIoKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5iaW5kVWlFdmVudHMoKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudW5iaW5kVWlFdmVudHMoKTtcbiAgICB9KTtcblxuICAgIC8vIExhdW5jaCBvbmUgYW1iaWVudCB3YXZlIGltbWVkaWF0ZWx5IHNvIHRpdGxlIHNjcmVlbiBsb29rcyBhbGl2ZVxuICAgIHRoaXMuc3Bhd25XYXZlUGFja2V0KCk7XG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gIH1cblxuICBwcml2YXRlIG9uVWlTdGFydCA9ICgpOiB2b2lkID0+IHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBvblVpUGFyYW1zID0gKHBhcnRpYWw6IFBhcnRpYWw8UXVhbnR1bVBhcmFtcz4pOiB2b2lkID0+IHtcbiAgICB0aGlzLnNldFBhcmFtcyhwYXJ0aWFsKTtcbiAgfTtcblxuICBwcml2YXRlIG9uVWlMYXVuY2ggPSAoKTogdm9pZCA9PiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLm1vZGFsUGF1c2VkKSB7XG4gICAgICB0aGlzLmxhdW5jaFdhdmUoKTtcbiAgICB9XG4gIH07XG5cbiAgcHJpdmF0ZSBvblVpVG9nZ2xlQXV0byA9ICgpOiB2b2lkID0+IHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgIHRoaXMuYXV0b1B1bHNlID0gIXRoaXMuYXV0b1B1bHNlO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9O1xuXG4gIHByaXZhdGUgb25VaVN3aXRjaE1vZGUgPSAobmV4dE1vZGU6IExhYk1vZGUpOiB2b2lkID0+IHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgIHRoaXMuc2V0TW9kZShuZXh0TW9kZSk7XG4gIH07XG5cbiAgcHJpdmF0ZSBvblVpUmVwbGF5ID0gKCk6IHZvaWQgPT4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5yZXNldENoYW1iZXIodGhpcy5tb2RlKTtcbiAgfTtcblxuICBwcml2YXRlIG9uVWlQYXVzZU1vZGFsID0gKHBhdXNlZDogYm9vbGVhbik6IHZvaWQgPT4ge1xuICAgIHRoaXMubW9kYWxQYXVzZWQgPSBwYXVzZWQ7XG4gIH07XG5cbiAgcHJpdmF0ZSBvblVpU2tpcFR1dG9yaWFsID0gKCk6IHZvaWQgPT4ge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IC0xO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9O1xuXG4gIHByaXZhdGUgb25VaVRvZ2dsZU11dGUgPSAoKTogdm9pZCA9PiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3NpbTptdXRlLWNoYW5nZWQnLCBtdXRlZCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBiaW5kVWlFdmVudHMoKTogdm9pZCB7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6c3RhcnQnLCB0aGlzLm9uVWlTdGFydCk7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6cGFyYW1zJywgdGhpcy5vblVpUGFyYW1zKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd1aTpsYXVuY2gnLCB0aGlzLm9uVWlMYXVuY2gpO1xuICAgIGdhbWVFdmVudHMub24oJ3VpOnRvZ2dsZS1hdXRvJywgdGhpcy5vblVpVG9nZ2xlQXV0byk7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6c3dpdGNoLW1vZGUnLCB0aGlzLm9uVWlTd2l0Y2hNb2RlKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd1aTpyZXBsYXknLCB0aGlzLm9uVWlSZXBsYXkpO1xuICAgIGdhbWVFdmVudHMub24oJ3VpOnBhdXNlLW1vZGFsJywgdGhpcy5vblVpUGF1c2VNb2RhbCk7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6c2tpcC10dXRvcmlhbCcsIHRoaXMub25VaVNraXBUdXRvcmlhbCk7XG4gICAgZ2FtZUV2ZW50cy5vbigndWk6dG9nZ2xlLW11dGUnLCB0aGlzLm9uVWlUb2dnbGVNdXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgdW5iaW5kVWlFdmVudHMoKTogdm9pZCB7XG4gICAgZ2FtZUV2ZW50cy5vZmYoJ3VpOnN0YXJ0JywgdGhpcy5vblVpU3RhcnQpO1xuICAgIGdhbWVFdmVudHMub2ZmKCd1aTpwYXJhbXMnLCB0aGlzLm9uVWlQYXJhbXMpO1xuICAgIGdhbWVFdmVudHMub2ZmKCd1aTpsYXVuY2gnLCB0aGlzLm9uVWlMYXVuY2gpO1xuICAgIGdhbWVFdmVudHMub2ZmKCd1aTp0b2dnbGUtYXV0bycsIHRoaXMub25VaVRvZ2dsZUF1dG8pO1xuICAgIGdhbWVFdmVudHMub2ZmKCd1aTpzd2l0Y2gtbW9kZScsIHRoaXMub25VaVN3aXRjaE1vZGUpO1xuICAgIGdhbWVFdmVudHMub2ZmKCd1aTpyZXBsYXknLCB0aGlzLm9uVWlSZXBsYXkpO1xuICAgIGdhbWVFdmVudHMub2ZmKCd1aTpwYXVzZS1tb2RhbCcsIHRoaXMub25VaVBhdXNlTW9kYWwpO1xuICAgIGdhbWVFdmVudHMub2ZmKCd1aTpza2lwLXR1dG9yaWFsJywgdGhpcy5vblVpU2tpcFR1dG9yaWFsKTtcbiAgICBnYW1lRXZlbnRzLm9mZigndWk6dG9nZ2xlLW11dGUnLCB0aGlzLm9uVWlUb2dnbGVNdXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5yZXNldENoYW1iZXIoJ3N0ZWxsYXInKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldENoYW1iZXIobW9kZTogTGFiTW9kZSk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9IG1vZGU7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5tb2RhbFBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2NvcmUgPSBtb2RlID09PSAnc3RlbGxhcicgPyAwIDogdGhpcy5zY29yZTtcbiAgICB0aGlzLmNvbnRhaW5tZW50ID0gMTAwO1xuICAgIHRoaXMub3V0cHV0ID0gMDtcbiAgICB0aGlzLnN0cmFpbiA9IDA7XG4gICAgdGhpcy5zdXJnZUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc3VyZ2VIZWF0ID0gMDtcbiAgICB0aGlzLm5leHRTdXJnZVRocmVzaG9sZCA9IDI0O1xuICAgIHRoaXMudHVubmVsQ2hhbmNlQWNjdW0gPSAwO1xuICAgIHRoaXMudHVubmVsZWRDb3VudCA9IDA7XG4gICAgdGhpcy5wYWNrZXRzQ29sbGVjdGVkID0gMDtcbiAgICB0aGlzLmF1dG9QdWxzZVRpbWVyID0gMDtcbiAgICB0aGlzLmFsYXJtVGltZXIgPSAwO1xuICAgIHRoaXMuc3VyZ2VBbGVydEZsYXNoID0gMDtcblxuICAgIC8vIENsZWFyIGV4aXN0aW5nIGR5bmFtaWMgZW50aXRpZXNcbiAgICB0aGlzLnBhY2tldHMgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdHJheXMpIHMuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB0aGlzLnN0cmF5cyA9IFtdO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNhbGxvdXRzKSBjLnRleHQuZGVzdHJveSgpO1xuICAgIHRoaXMuY2FsbG91dHMgPSBbXTtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuXG4gICAgdGhpcy5hcHBseU1vZGVWaXN1YWxzKCk7XG4gICAgdGhpcy5sYXlvdXRDaGFtYmVyKCk7XG5cbiAgICBpZiAobW9kZSA9PT0gJ21pY3JvY2hpcCcpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gLTE7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0T25jZSgnbWljcm9jaGlwX3N0bScpO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIHNldE1vZGUobW9kZTogTGFiTW9kZSk6IHZvaWQge1xuICAgIGlmIChtb2RlID09PSAnbWljcm9jaGlwJykge1xuICAgICAgdGhpcy5taWNyb2NoaXBVbmxvY2tlZCA9IHRydWU7XG4gICAgfVxuICAgIHRoaXMucmVzZXRDaGFtYmVyKG1vZGUpO1xuICB9XG5cbiAgcHVibGljIHNldFBhcmFtcyhwYXJ0aWFsOiBQYXJ0aWFsPFF1YW50dW1QYXJhbXM+KTogdm9pZCB7XG4gICAgY29uc3QgcHJldkR4ID0gdGhpcy5wYXJhbXMucG9zaXRpb25EZWx0YVg7XG4gICAgY29uc3QgcHJldkwgPSB0aGlzLnBhcmFtcy5iYXJyaWVyVGhpY2tuZXNzO1xuICAgIGNvbnN0IHByZXZFID0gdGhpcy5wYXJhbXMucGFydGljbGVFbmVyZ3k7XG5cbiAgICBpZiAodHlwZW9mIHBhcnRpYWwuYmFycmllclRoaWNrbmVzcyA9PT0gJ251bWJlcicpIHtcbiAgICAgIHRoaXMucGFyYW1zLmJhcnJpZXJUaGlja25lc3MgPSBQaGFzZXIuTWF0aC5DbGFtcChwYXJ0aWFsLmJhcnJpZXJUaGlja25lc3MsIDAuMTUsIDEuMCk7XG4gICAgfVxuICAgIGlmICh0eXBlb2YgcGFydGlhbC5wYXJ0aWNsZUVuZXJneSA9PT0gJ251bWJlcicpIHtcbiAgICAgIHRoaXMucGFyYW1zLnBhcnRpY2xlRW5lcmd5ID0gUGhhc2VyLk1hdGguQ2xhbXAocGFydGlhbC5wYXJ0aWNsZUVuZXJneSwgMC4xOCwgMC45KTtcbiAgICB9XG4gICAgaWYgKHR5cGVvZiBwYXJ0aWFsLnBvc2l0aW9uRGVsdGFYID09PSAnbnVtYmVyJykge1xuICAgICAgdGhpcy5wYXJhbXMucG9zaXRpb25EZWx0YVggPSBQaGFzZXIuTWF0aC5DbGFtcChwYXJ0aWFsLnBvc2l0aW9uRGVsdGFYLCAwLjE4LCAxLjApO1xuICAgIH1cblxuICAgIGlmIChcbiAgICAgIE1hdGguYWJzKHRoaXMucGFyYW1zLmJhcnJpZXJUaGlja25lc3MgLSBwcmV2TCkgPiAwLjAzIHx8XG4gICAgICBNYXRoLmFicyh0aGlzLnBhcmFtcy5wYXJ0aWNsZUVuZXJneSAtIHByZXZFKSA+IDAuMDNcbiAgICApIHtcbiAgICAgIHRoaXMuaGFzQWRqdXN0ZWRCYXJyaWVyT3JFbmVyZ3kgPSB0cnVlO1xuICAgIH1cblxuICAgIGlmIChNYXRoLmFicyh0aGlzLnBhcmFtcy5wb3NpdGlvbkRlbHRhWCAtIHByZXZEeCkgPiAwLjA0KSB7XG4gICAgICB0aGlzLmhhc0FkanVzdGVkRGVsdGFYID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMucGFyYW1zLnBvc2l0aW9uRGVsdGFYIDwgMC40Mikge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0T25jZSgnaGVpc2VuYmVyZycpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoZWNrIHR1dG9yaWFsIHN0ZXAgcHJvZ3Jlc3Npb25cbiAgICBjb25zdCBwcm9iID0gY29tcHV0ZVR1bm5lbGluZ1Byb2JhYmlsaXR5KHRoaXMucGFyYW1zKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAxICYmIHRoaXMuaGFzQWRqdXN0ZWRCYXJyaWVyT3JFbmVyZ3kgJiYgcHJvYiA+PSAwLjMpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMiAmJiB0aGlzLmhhc0FkanVzdGVkRGVsdGFYICYmIHRoaXMucGFyYW1zLnBvc2l0aW9uRGVsdGFYIDw9IDAuNDIpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgICAgICBpZiAoIXRoaXMuc3VyZ2VBY3RpdmUpIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJUaGVybWFsU3VyZ2UoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIGxhdW5jaFdhdmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNwYXduV2F2ZVBhY2tldCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbGF1bmNoJywge1xuICAgICAgdm9sdW1lOiAwLjQ4LFxuICAgICAgcmF0ZTogMC45ICsgdGhpcy5wYXJhbXMucGFydGljbGVFbmVyZ3kgKiAwLjM1LFxuICAgICAgaml0dGVyOiAwLjA1LFxuICAgIH0pO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduV2F2ZVBhY2tldCgpOiB2b2lkIHtcbiAgICBjb25zdCBwcm9iID0gY29tcHV0ZVR1bm5lbGluZ1Byb2JhYmlsaXR5KHRoaXMucGFyYW1zKTtcbiAgICBjb25zdCBkZWx0YVAgPSBjb21wdXRlTW9tZW50dW1TcHJlYWQodGhpcy5wYXJhbXMucG9zaXRpb25EZWx0YVgpO1xuICAgIHRoaXMucGFja2V0cy5wdXNoKHtcbiAgICAgIHg6IDAuMDYsXG4gICAgICB2eDogMC4zNiArIHRoaXMucGFyYW1zLnBhcnRpY2xlRW5lcmd5ICogMC4yMixcbiAgICAgIHdpZHRoOiAwLjAzNSArIHRoaXMucGFyYW1zLnBvc2l0aW9uRGVsdGFYICogMC4wOSxcbiAgICAgIGZyZXE6IDIyICsgZGVsdGFQICogOSxcbiAgICAgIGFtcGxpdHVkZTogMS4wLFxuICAgICAga2luZDogJ2luY2lkZW50JyxcbiAgICAgIGhhc1NwbGl0OiBmYWxzZSxcbiAgICAgIHByb2JTbmFwc2hvdDogcHJvYixcbiAgICAgIGFsaXZlOiB0cnVlLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJUaGVybWFsU3VyZ2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdXJnZUFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuc3VyZ2VBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuc3VyZ2VBbGVydEZsYXNoID0gMS4wO1xuICAgIHRoaXMuYWxhcm1UaW1lciA9IDA7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhbGFybScsIHsgdm9sdW1lOiAwLjUyIH0pO1xuXG4gICAgY29uc3QgY291bnQgPSB0aGlzLm1vZGUgPT09ICdzdGVsbGFyJyA/IDUgOiA2O1xuICAgIGNvbnN0IGN4ID0gKHRoaXMuY2hhbWJlckxlZnQgKyB0aGlzLmNoYW1iZXJSaWdodCkgKiAwLjU7XG4gICAgY29uc3QgY3kgPSB0aGlzLmNoYW1iZXJDZW50ZXJZO1xuICAgIGNvbnN0IHNwYW5YID0gdGhpcy5jaGFtYmVyUmlnaHQgLSB0aGlzLmNoYW1iZXJMZWZ0O1xuICAgIGNvbnN0IHNwYW5ZID0gdGhpcy5jaGFtYmVyQm90dG9tIC0gdGhpcy5jaGFtYmVyVG9wO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyBNYXRoLnJhbmRvbSgpICogMC41O1xuICAgICAgY29uc3QgZGlzdCA9IDYwICsgTWF0aC5yYW5kb20oKSAqIE1hdGgubWluKHNwYW5YLCBzcGFuWSkgKiAwLjI0O1xuICAgICAgY29uc3Qgc3ggPSBQaGFzZXIuTWF0aC5DbGFtcChjeCArIE1hdGguY29zKGFuZ2xlKSAqIGRpc3QsIHRoaXMuY2hhbWJlckxlZnQgKyA0NCwgdGhpcy5jaGFtYmVyUmlnaHQgLSA0NCk7XG4gICAgICBjb25zdCBzeSA9IFBoYXNlci5NYXRoLkNsYW1wKGN5ICsgTWF0aC5zaW4oYW5nbGUpICogZGlzdCwgdGhpcy5jaGFtYmVyVG9wICsgNDQsIHRoaXMuY2hhbWJlckJvdHRvbSAtIDQ0KTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNTUgKyBNYXRoLnJhbmRvbSgpICogNjU7XG5cbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShzeCwgc3ksICdzdHJheV9wYWNrZXQnKVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldFNjYWxlKHRoaXMuZ2V0U3RyYXlTY2FsZSgpKVxuICAgICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgICAgLnNldERlcHRoKDE0KTtcblxuICAgICAgdGhpcy5zdHJheXMucHVzaCh7XG4gICAgICAgIHg6IHN4LFxuICAgICAgICB5OiBzeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgcHVsc2VQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBiZWluZ1B1bGxlZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnNwYXduQ2FsbG91dChjeCwgdGhpcy5jaGFtYmVyVG9wICsgNDIsICdUSEVSTUFMIFNVUkdFIScsICcjZmY0ZDZkJyk7XG4gICAgdGhpcy50cmlnZ2VyQ29uY2VwdE9uY2UoJ3RoZXJtYWxfc3VyZ2UnKTtcbiAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNvbmNlcHRPbmNlKGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWVuQ29uY2VwdHMuaGFzKGlkKSkgcmV0dXJuO1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzLmFkZChpZCk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdzaW06Y29uY2VwdCcsIGlkKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlNb2RlVmlzdWFscygpOiB2b2lkIHtcbiAgICBjb25zdCBpc1N0ZWxsYXIgPSB0aGlzLm1vZGUgPT09ICdzdGVsbGFyJztcbiAgICB0aGlzLmJnU3RlbGxhci5zZXRWaXNpYmxlKGlzU3RlbGxhcik7XG4gICAgdGhpcy5iZ01pY3JvY2hpcC5zZXRWaXNpYmxlKCFpc1N0ZWxsYXIpO1xuICAgIHRoaXMuZnVzaW9uVGFyZ2V0U3ByaXRlLnNldFZpc2libGUoaXNTdGVsbGFyKTtcbiAgICB0aGlzLnN0bVByb2JlU3ByaXRlLnNldFZpc2libGUoIWlzU3RlbGxhcik7XG4gICAgdGhpcy5sYWJlbFRhcmdldC5zZXRUZXh0KGlzU3RlbGxhciA/ICdGVVNJT04gQ09SRScgOiAnU1RNIFBST0JFJyk7XG4gICAgdGhpcy5sYWJlbFRhcmdldC5zZXRDb2xvcihpc1N0ZWxsYXIgPyAnI2ZmZDE2NicgOiAnIzM4ZjZmZicpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTdHJheVNjYWxlKCk6IG51bWJlciB7XG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHJldHVybiBQaGFzZXIuTWF0aC5DbGFtcCgobWluRGltICogMC4wNzUpIC8gMTAyNCwgMC4wMzYsIDAuMDY4KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0Q2hhbWJlcigpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgaXNDb21wYWN0SCA9IGggPCA0NTA7XG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IHcgPCA1NjA7XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kc1xuICAgIGZvciAoY29uc3QgYmcgb2YgW3RoaXMuYmdTdGVsbGFyLCB0aGlzLmJnTWljcm9jaGlwXSkge1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gYmcud2lkdGgsIGggLyBiZy5oZWlnaHQpO1xuICAgICAgYmcuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoc2NhbGUpO1xuICAgIH1cbiAgICB0aGlzLmRhcmtWZWlsLnNldFNpemUodywgaCk7XG5cbiAgICAvLyBTYWZlIGNoYW1iZXIgdmlld3BvcnQgY2xlYXIgb2YgdG9wIEhVRCAmIGJvdHRvbSBzbGlkZXJzXG4gICAgY29uc3QgdG9wUmVzZXJ2ZSA9IGlzQ29tcGFjdEggPyA1NiA6IGlzUG9ydHJhaXQgPyAxNTYgOiA4MjtcbiAgICBjb25zdCBib3R0b21SZXNlcnZlID0gaXNDb21wYWN0SCA/IDc2IDogaXNQb3J0cmFpdCA/IDIyNSA6IDExODtcbiAgICBjb25zdCBzaWRlUmVzZXJ2ZSA9IGlzUG9ydHJhaXQgPyAyMCA6IE1hdGgubWF4KDM2LCB3ICogMC4wNDUpO1xuXG4gICAgdGhpcy5jaGFtYmVyTGVmdCA9IHNpZGVSZXNlcnZlO1xuICAgIHRoaXMuY2hhbWJlclJpZ2h0ID0gTWF0aC5tYXgodGhpcy5jaGFtYmVyTGVmdCArIDI0MCwgdyAtIHNpZGVSZXNlcnZlKTtcbiAgICB0aGlzLmNoYW1iZXJUb3AgPSB0b3BSZXNlcnZlO1xuICAgIHRoaXMuY2hhbWJlckJvdHRvbSA9IE1hdGgubWF4KHRoaXMuY2hhbWJlclRvcCArIDE0MCwgaCAtIGJvdHRvbVJlc2VydmUpO1xuICAgIHRoaXMuY2hhbWJlckNlbnRlclkgPSAodGhpcy5jaGFtYmVyVG9wICsgdGhpcy5jaGFtYmVyQm90dG9tKSAqIDAuNTtcblxuICAgIGNvbnN0IGNoYW1iZXJIID0gdGhpcy5jaGFtYmVyQm90dG9tIC0gdGhpcy5jaGFtYmVyVG9wO1xuICAgIGNvbnN0IHByb3BTaXplID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4odyAqIDAuMTMsIGNoYW1iZXJIICogMC40MiksIDU0LCAxMjgpO1xuICAgIGNvbnN0IHByb3BTY2FsZSA9IHByb3BTaXplIC8gMTAyNDtcblxuICAgIHRoaXMuZW1pdHRlclNwcml0ZVxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMuY2hhbWJlckxlZnQgKyBwcm9wU2l6ZSAqIDAuNDUsIHRoaXMuY2hhbWJlckNlbnRlclkpXG4gICAgICAuc2V0U2NhbGUocHJvcFNjYWxlKTtcblxuICAgIGNvbnN0IHRhcmdldFggPSB0aGlzLmNoYW1iZXJSaWdodCAtIHByb3BTaXplICogMC40ODtcbiAgICB0aGlzLmZ1c2lvblRhcmdldFNwcml0ZS5zZXRQb3NpdGlvbih0YXJnZXRYLCB0aGlzLmNoYW1iZXJDZW50ZXJZKS5zZXRTY2FsZShwcm9wU2NhbGUgKiAxLjEyKTtcbiAgICB0aGlzLnN0bVByb2JlU3ByaXRlLnNldFBvc2l0aW9uKHRhcmdldFgsIHRoaXMuY2hhbWJlckNlbnRlclkpLnNldFNjYWxlKHByb3BTY2FsZSAqIDEuMDUpO1xuXG4gICAgY29uc3QgY29sbGVjdG9yU2l6ZSA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHcsIGNoYW1iZXJIKSAqIDAuMjUsIDY4LCAxMjQpO1xuICAgIHRoaXMuY29sbGVjdG9yU3ByaXRlLnNldFNjYWxlKGNvbGxlY3RvclNpemUgLyAxMDI0KTtcblxuICAgIC8vIENsYW1wIGNvbGxlY3RvciBpbnNpZGUgY2hhbWJlclxuICAgIHRoaXMuY29sbGVjdG9yWCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuY29sbGVjdG9yWCwgdGhpcy5jaGFtYmVyTGVmdCArIDMwLCB0aGlzLmNoYW1iZXJSaWdodCAtIDMwKTtcbiAgICB0aGlzLmNvbGxlY3RvclkgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmNvbGxlY3RvclksIHRoaXMuY2hhbWJlclRvcCArIDMwLCB0aGlzLmNoYW1iZXJCb3R0b20gLSAzMCk7XG4gICAgdGhpcy50YXJnZXRDb2xsZWN0b3JYID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICB0aGlzLnRhcmdldENvbGxlY3RvclgsXG4gICAgICB0aGlzLmNoYW1iZXJMZWZ0ICsgMzAsXG4gICAgICB0aGlzLmNoYW1iZXJSaWdodCAtIDMwXG4gICAgKTtcbiAgICB0aGlzLnRhcmdldENvbGxlY3RvclkgPSBQaGFzZXIuTWF0aC5DbGFtcChcbiAgICAgIHRoaXMudGFyZ2V0Q29sbGVjdG9yWSxcbiAgICAgIHRoaXMuY2hhbWJlclRvcCArIDMwLFxuICAgICAgdGhpcy5jaGFtYmVyQm90dG9tIC0gMzBcbiAgICApO1xuXG4gICAgY29uc3QgbGFiZWxZID0gdGhpcy5jaGFtYmVyVG9wICsgMTQ7XG4gICAgdGhpcy5sYWJlbEVtaXR0ZXIuc2V0UG9zaXRpb24odGhpcy5jaGFtYmVyTGVmdCArIHByb3BTaXplICogMC41NSwgbGFiZWxZKTtcbiAgICB0aGlzLmxhYmVsQmFycmllci5zZXRQb3NpdGlvbigodGhpcy5jaGFtYmVyTGVmdCArIHRoaXMuY2hhbWJlclJpZ2h0KSAqIDAuNSwgbGFiZWxZKTtcbiAgICB0aGlzLmxhYmVsVGFyZ2V0LnNldFBvc2l0aW9uKHRoaXMuY2hhbWJlclJpZ2h0IC0gcHJvcFNpemUgKiAwLjU1LCBsYWJlbFkpO1xuXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RyYXlzKSB7XG4gICAgICBzLnNwcml0ZS5zZXRTY2FsZSh0aGlzLmdldFN0cmF5U2NhbGUoKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDb2xsZWN0b3JUYXJnZXRGcm9tUG9pbnRlcihweDogbnVtYmVyLCBweTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRDb2xsZWN0b3JYID0gUGhhc2VyLk1hdGguQ2xhbXAocHgsIHRoaXMuY2hhbWJlckxlZnQgKyAyNCwgdGhpcy5jaGFtYmVyUmlnaHQgLSAyNCk7XG4gICAgdGhpcy50YXJnZXRDb2xsZWN0b3JZID0gUGhhc2VyLk1hdGguQ2xhbXAocHksIHRoaXMuY2hhbWJlclRvcCArIDI0LCB0aGlzLmNoYW1iZXJCb3R0b20gLSAyNCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcblxuICAgIC8vIEdlbnRsZSBhbmltYXRpb25zIG9uIHByb3BzXG4gICAgdGhpcy5mdXNpb25UYXJnZXRTcHJpdGUucm90YXRpb24gKz0gZHQgKiAwLjI4O1xuICAgIHRoaXMuY29sbGVjdG9yU3ByaXRlLnJvdGF0aW9uIC09IGR0ICogKHRoaXMuc3VyZ2VBY3RpdmUgPyAxLjggOiAwLjQ1KTtcblxuICAgIC8vIFRpdGxlIGF0dHJhY3QgbW9kZSBrZWVwcyB3YXZlcyBmbG93aW5nIHNvZnRseVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5hdHRyYWN0UHVsc2VUaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLmF0dHJhY3RQdWxzZVRpbWVyID49IDEuNykge1xuICAgICAgICB0aGlzLmF0dHJhY3RQdWxzZVRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5zcGF3bldhdmVQYWNrZXQoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudXBkYXRlUGFja2V0cyhkdCwgdHJ1ZSk7XG4gICAgICB0aGlzLnVwZGF0ZVNwYXJrcyhkdCk7XG4gICAgICB0aGlzLnJlbmRlckNoYW1iZXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy51cGRhdGVTcGFya3MoZHQpO1xuICAgICAgdGhpcy51cGRhdGVDYWxsb3V0cyhkdCk7XG4gICAgICB0aGlzLnJlbmRlckNoYW1iZXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5tb2RhbFBhdXNlZCkge1xuICAgICAgdGhpcy5yZW5kZXJDaGFtYmVyKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQXV0by1wdWxzZSB3YXZlIGVtaXNzaW9uXG4gICAgaWYgKHRoaXMuYXV0b1B1bHNlKSB7XG4gICAgICB0aGlzLmF1dG9QdWxzZVRpbWVyICs9IGR0O1xuICAgICAgaWYgKHRoaXMuYXV0b1B1bHNlVGltZXIgPj0gMS4wNSkge1xuICAgICAgICB0aGlzLmF1dG9QdWxzZVRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5sYXVuY2hXYXZlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVDb2xsZWN0b3JNb3ZlbWVudChkdCk7XG4gICAgdGhpcy51cGRhdGVQYWNrZXRzKGR0LCBmYWxzZSk7XG4gICAgdGhpcy51cGRhdGVTdHJheVBhY2tldHMoZHQpO1xuICAgIHRoaXMudXBkYXRlU3BhcmtzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZUNhbGxvdXRzKGR0KTtcblxuICAgIC8vIFRoZXJtYWwgc3VyZ2UgYWxhcm0gJiBjb250YWlubWVudCBkcmFpblxuICAgIGlmICh0aGlzLnN1cmdlQWN0aXZlKSB7XG4gICAgICB0aGlzLnN1cmdlQWxlcnRGbGFzaCA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDcuNSk7XG4gICAgICB0aGlzLmFsYXJtVGltZXIgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5hbGFybVRpbWVyID49IDIuMikge1xuICAgICAgICB0aGlzLmFsYXJtVGltZXIgPSAwO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2FsYXJtJywgeyB2b2x1bWU6IDAuMzUgfSk7XG4gICAgICB9XG4gICAgICBjb25zdCBzdHJhaW5SYXRlID0gMi42ICsgdGhpcy5zdHJheXMubGVuZ3RoICogMS4xNTtcbiAgICAgIHRoaXMuc3RyYWluID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0cmFpbiArIHN0cmFpblJhdGUgKiBkdCk7XG4gICAgICBjb25zdCBkcmFpblJhdGUgPSAyLjIgKyAodGhpcy5zdHJhaW4gLyAxMDApICogNS4yO1xuICAgICAgdGhpcy5jb250YWlubWVudCA9IE1hdGgubWF4KDAsIHRoaXMuY29udGFpbm1lbnQgLSBkcmFpblJhdGUgKiBkdCk7XG5cbiAgICAgIGlmICh0aGlzLmNvbnRhaW5tZW50IDw9IDApIHtcbiAgICAgICAgdGhpcy5jb250YWlubWVudCA9IDA7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgICAgIGdhbWVFdmVudHMuZW1pdCgnc2ltOmdhbWVvdmVyJywgdGhpcy5nZXRUZWxlbWV0cnkoKSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3VyZ2VBbGVydEZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5zdXJnZUFsZXJ0Rmxhc2ggLSBkdCAqIDIuNSk7XG4gICAgICB0aGlzLnN0cmFpbiA9IE1hdGgubWF4KDAsIHRoaXMuc3RyYWluIC0gNi41ICogZHQpO1xuICAgICAgdGhpcy5jb250YWlubWVudCA9IE1hdGgubWluKDEwMCwgdGhpcy5jb250YWlubWVudCArIDEuNCAqIGR0KTtcbiAgICB9XG5cbiAgICB0aGlzLnRlbGVtZXRyeVRpbWVyICs9IGR0O1xuICAgIGlmICh0aGlzLnRlbGVtZXRyeVRpbWVyID49IDAuMDgpIHtcbiAgICAgIHRoaXMudGVsZW1ldHJ5VGltZXIgPSAwO1xuICAgICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJDaGFtYmVyKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNvbGxlY3Rvck1vdmVtZW50KGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBtb3ZlU3BlZWQgPSA0ODA7XG4gICAgbGV0IGt4ID0gMDtcbiAgICBsZXQga3kgPSAwO1xuXG4gICAgaWYgKHRoaXMuY3Vyc29ycz8ubGVmdC5pc0Rvd24gfHwgdGhpcy53YXNkPy5BLmlzRG93bikga3ggLT0gMTtcbiAgICBpZiAodGhpcy5jdXJzb3JzPy5yaWdodC5pc0Rvd24gfHwgdGhpcy53YXNkPy5ELmlzRG93bikga3ggKz0gMTtcbiAgICBpZiAodGhpcy5jdXJzb3JzPy51cC5pc0Rvd24gfHwgdGhpcy53YXNkPy5XLmlzRG93bikga3kgLT0gMTtcbiAgICBpZiAodGhpcy5jdXJzb3JzPy5kb3duLmlzRG93biB8fCB0aGlzLndhc2Q/LlMuaXNEb3duKSBreSArPSAxO1xuXG4gICAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkcyAmJiBwYWRzWzBdO1xuICAgIGlmIChwYWQpIHtcbiAgICAgIGlmIChNYXRoLmFicyhwYWQuYXhlc1swXSB8fCAwKSA+IDAuMikga3ggKz0gcGFkLmF4ZXNbMF07XG4gICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbMV0gfHwgMCkgPiAwLjIpIGt5ICs9IHBhZC5heGVzWzFdO1xuICAgICAgaWYgKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkICYmIHRoaXMuYXV0b1B1bHNlVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmxhdW5jaFdhdmUoKTtcbiAgICAgICAgdGhpcy5hdXRvUHVsc2VUaW1lciA9IDAuMjU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGt4ICE9PSAwIHx8IGt5ICE9PSAwKSB7XG4gICAgICBjb25zdCBsZW4gPSBNYXRoLmh5cG90KGt4LCBreSk7XG4gICAgICB0aGlzLnRhcmdldENvbGxlY3RvclggPSBQaGFzZXIuTWF0aC5DbGFtcChcbiAgICAgICAgdGhpcy5jb2xsZWN0b3JYICsgKGt4IC8gTWF0aC5tYXgoMSwgbGVuKSkgKiBtb3ZlU3BlZWQgKiBkdCxcbiAgICAgICAgdGhpcy5jaGFtYmVyTGVmdCArIDI0LFxuICAgICAgICB0aGlzLmNoYW1iZXJSaWdodCAtIDI0XG4gICAgICApO1xuICAgICAgdGhpcy50YXJnZXRDb2xsZWN0b3JZID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAgIHRoaXMuY29sbGVjdG9yWSArIChreSAvIE1hdGgubWF4KDEsIGxlbikpICogbW92ZVNwZWVkICogZHQsXG4gICAgICAgIHRoaXMuY2hhbWJlclRvcCArIDI0LFxuICAgICAgICB0aGlzLmNoYW1iZXJCb3R0b20gLSAyNFxuICAgICAgKTtcbiAgICB9XG5cbiAgICBjb25zdCBsZXJwID0gMSAtIE1hdGguZXhwKC0xNiAqIGR0KTtcbiAgICB0aGlzLmNvbGxlY3RvclggKz0gKHRoaXMudGFyZ2V0Q29sbGVjdG9yWCAtIHRoaXMuY29sbGVjdG9yWCkgKiBsZXJwO1xuICAgIHRoaXMuY29sbGVjdG9yWSArPSAodGhpcy50YXJnZXRDb2xsZWN0b3JZIC0gdGhpcy5jb2xsZWN0b3JZKSAqIGxlcnA7XG4gICAgdGhpcy5jb2xsZWN0b3JTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5jb2xsZWN0b3JYLCB0aGlzLmNvbGxlY3RvclkpO1xuICAgIHRoaXMuY29sbGVjdG9yU3ByaXRlLnNldEFscGhhKHRoaXMuc3VyZ2VBY3RpdmUgfHwgdGhpcy5wb2ludGVyQWN0aXZlID8gMC45NiA6IDAuNTUpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRCYXJyaWVyQm91bmRzTm9ybSgpOiB7IGxlZnQ6IG51bWJlcjsgcmlnaHQ6IG51bWJlciB9IHtcbiAgICBjb25zdCBoYWxmV2lkdGggPSAwLjAyNSArIHRoaXMucGFyYW1zLmJhcnJpZXJUaGlja25lc3MgKiAwLjExNTtcbiAgICByZXR1cm4ge1xuICAgICAgbGVmdDogMC41IC0gaGFsZldpZHRoLFxuICAgICAgcmlnaHQ6IDAuNSArIGhhbGZXaWR0aCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVQYWNrZXRzKGR0OiBudW1iZXIsIGF0dHJhY3RPbmx5OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgeyBsZWZ0OiBiTGVmdCwgcmlnaHQ6IGJSaWdodCB9ID0gdGhpcy5nZXRCYXJyaWVyQm91bmRzTm9ybSgpO1xuICAgIGNvbnN0IHRyYWNrTGVmdCA9IHRoaXMuY2hhbWJlckxlZnQgKyA1NjtcbiAgICBjb25zdCB0cmFja1JpZ2h0ID0gdGhpcy5jaGFtYmVyUmlnaHQgLSA1NjtcbiAgICBjb25zdCB0cmFja1cgPSB0cmFja1JpZ2h0IC0gdHJhY2tMZWZ0O1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFja2V0cykge1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcblxuICAgICAgaWYgKHAua2luZCA9PT0gJ2luY2lkZW50JyAmJiAhcC5oYXNTcGxpdCAmJiBwLnggPj0gYkxlZnQpIHtcbiAgICAgICAgcC5oYXNTcGxpdCA9IHRydWU7XG4gICAgICAgIGNvbnN0IHByb2IgPSBwLnByb2JTbmFwc2hvdDtcbiAgICAgICAgY29uc3QgckFtcCA9IE1hdGguc3FydChNYXRoLm1heCgwLjA1LCAxIC0gcHJvYikpO1xuICAgICAgICBjb25zdCB0QW1wID0gTWF0aC5zcXJ0KHByb2IpO1xuXG4gICAgICAgIC8vIFNwYXduIHJlZmxlY3RlZCB3YXZlIHBhY2tldCBoZWFkaW5nIGJhY2sgbGVmdFxuICAgICAgICB0aGlzLnBhY2tldHMucHVzaCh7XG4gICAgICAgICAgeDogYkxlZnQgLSAwLjAxLFxuICAgICAgICAgIHZ4OiAtcC52eCAqIDAuODUsXG4gICAgICAgICAgd2lkdGg6IHAud2lkdGggKiAxLjA1LFxuICAgICAgICAgIGZyZXE6IHAuZnJlcSxcbiAgICAgICAgICBhbXBsaXR1ZGU6IHJBbXAgKiAwLjgsXG4gICAgICAgICAga2luZDogJ3JlZmxlY3RlZCcsXG4gICAgICAgICAgaGFzU3BsaXQ6IHRydWUsXG4gICAgICAgICAgcHJvYlNuYXBzaG90OiBwcm9iLFxuICAgICAgICAgIGFsaXZlOiB0cnVlLFxuICAgICAgICB9KTtcblxuICAgICAgICAvLyBGYWlyIGFjY3VtdWxhdG9yIHNvIHBsYXllcnMgZXhwZXJpZW5jZSB0dW5uZWxpbmcgcHJvcG9ydGlvbmFsIHRvIFQoRSxMLFx1MDM5NHgpXG4gICAgICAgIHRoaXMudHVubmVsQ2hhbmNlQWNjdW0gKz0gcHJvYjtcbiAgICAgICAgY29uc3QgZGlkVHVubmVsID0gYXR0cmFjdE9ubHkgPyBwcm9iID4gMC4xNSA6IHRoaXMudHVubmVsQ2hhbmNlQWNjdW0gPj0gMC42NSB8fCBNYXRoLnJhbmRvbSgpIDwgcHJvYjtcbiAgICAgICAgaWYgKGRpZFR1bm5lbCkge1xuICAgICAgICAgIHRoaXMudHVubmVsQ2hhbmNlQWNjdW0gPSBNYXRoLm1heCgwLCB0aGlzLnR1bm5lbENoYW5jZUFjY3VtIC0gMS4wKTtcbiAgICAgICAgICB0aGlzLnBhY2tldHMucHVzaCh7XG4gICAgICAgICAgICB4OiBiUmlnaHQgKyAwLjAxLFxuICAgICAgICAgICAgdng6IHAudnggKiAwLjk2LFxuICAgICAgICAgICAgd2lkdGg6IHAud2lkdGggKiAwLjkyLFxuICAgICAgICAgICAgZnJlcTogcC5mcmVxICogMS4xLFxuICAgICAgICAgICAgYW1wbGl0dWRlOiBNYXRoLm1heCgwLjMyLCB0QW1wKSxcbiAgICAgICAgICAgIGtpbmQ6ICd0dW5uZWxlZCcsXG4gICAgICAgICAgICBoYXNTcGxpdDogdHJ1ZSxcbiAgICAgICAgICAgIHByb2JTbmFwc2hvdDogcHJvYixcbiAgICAgICAgICAgIGFsaXZlOiB0cnVlLFxuICAgICAgICAgIH0pO1xuICAgICAgICAgIGlmICghYXR0cmFjdE9ubHkpIHtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndHVubmVsJywgeyB2b2x1bWU6IDAuNDUsIHJhdGU6IDAuOTUgKyBwcm9iICogMC4zNSB9KTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25TcGFya0J1cnN0KFxuICAgICAgICAgICAgICB0cmFja0xlZnQgKyBiUmlnaHQgKiB0cmFja1csXG4gICAgICAgICAgICAgIHRoaXMuY2hhbWJlckNlbnRlclksXG4gICAgICAgICAgICAgIHRoaXMubW9kZSA9PT0gJ3N0ZWxsYXInID8gMHhmZmQxNjYgOiAweGY0NzJmZixcbiAgICAgICAgICAgICAgMTBcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHAuYWxpdmUgPSBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgaWYgKHAua2luZCA9PT0gJ3JlZmxlY3RlZCcgJiYgcC54IDw9IDAuMDQpIHtcbiAgICAgICAgcC5hbGl2ZSA9IGZhbHNlO1xuICAgICAgfVxuXG4gICAgICBpZiAocC5raW5kID09PSAndHVubmVsZWQnICYmIHAueCA+PSAwLjkyKSB7XG4gICAgICAgIHAuYWxpdmUgPSBmYWxzZTtcbiAgICAgICAgaWYgKCFhdHRyYWN0T25seSkge1xuICAgICAgICAgIHRoaXMuaGFuZGxlVHVubmVsZWRJbXBhY3QodHJhY2tSaWdodCwgdGhpcy5jaGFtYmVyQ2VudGVyWSwgcC5wcm9iU25hcHNob3QpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5wYWNrZXRzID0gdGhpcy5wYWNrZXRzLmZpbHRlcigocCkgPT4gcC5hbGl2ZSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVR1bm5lbGVkSW1wYWN0KGhpdFg6IG51bWJlciwgaGl0WTogbnVtYmVyLCBwcm9iOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBNT0RFX0NPTkZJR1t0aGlzLm1vZGVdO1xuICAgIHRoaXMudHVubmVsZWRDb3VudCArPSAxO1xuXG4gICAgY29uc3QgZ2FpbiA9IGNmZy5vdXRwdXRQZXJUdW5uZWwgKiAoMC43NSArIHByb2IgKiAwLjY1KTtcbiAgICB0aGlzLm91dHB1dCA9IE1hdGgubWluKDEwMCwgdGhpcy5vdXRwdXQgKyBnYWluKTtcbiAgICBjb25zdCBwdHMgPSBNYXRoLnJvdW5kKDEwMCArIHByb2IgKiAxNDApO1xuICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdmdXNpb24nLCB7IHZvbHVtZTogMC41LCByYXRlOiAwLjk1ICsgKHRoaXMub3V0cHV0IC8gMTAwKSAqIDAuMjUgfSk7XG4gICAgdGhpcy5zcGF3blNwYXJrQnVyc3QoaGl0WCwgaGl0WSwgdGhpcy5tb2RlID09PSAnc3RlbGxhcicgPyAweGZmZDE2NiA6IDB4MzhmNmZmLCAxOCk7XG4gICAgdGhpcy5zcGF3bkNhbGxvdXQoXG4gICAgICBoaXRYIC0gMzYsXG4gICAgICBoaXRZIC0gMjgsXG4gICAgICB0aGlzLm1vZGUgPT09ICdzdGVsbGFyJyA/IGArRlVTSU9OICske3B0c31gIDogYCtTVE0gU0lHTkFMICske3B0c31gLFxuICAgICAgdGhpcy5tb2RlID09PSAnc3RlbGxhcicgPyAnI2ZmZDE2NicgOiAnIzM4ZjZmZidcbiAgICApO1xuXG4gICAgLy8gU3VidGxlIHRhcmdldCBwdWxzZVxuICAgIGNvbnN0IHRhcmdldFNwcml0ZSA9IHRoaXMubW9kZSA9PT0gJ3N0ZWxsYXInID8gdGhpcy5mdXNpb25UYXJnZXRTcHJpdGUgOiB0aGlzLnN0bVByb2JlU3ByaXRlO1xuICAgIGNvbnN0IGJhc2VTY2FsZSA9IHRhcmdldFNwcml0ZS5zY2FsZVg7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRhcmdldFNwcml0ZSxcbiAgICAgIHNjYWxlWDogYmFzZVNjYWxlICogMS4xNixcbiAgICAgIHNjYWxlWTogYmFzZVNjYWxlICogMS4xNixcbiAgICAgIGR1cmF0aW9uOiA5MCxcbiAgICAgIHlveW86IHRydWUsXG4gICAgfSk7XG5cbiAgICAvLyBFZHVjYXRpb25hbCBjb25jZXB0IHRyaWdnZXJzXG4gICAgaWYgKHRoaXMudHVubmVsZWRDb3VudCA9PT0gMSkge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdE9uY2UoJ3R1bm5lbGluZycpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5tb2RlID09PSAnc3RlbGxhcicgJiYgdGhpcy50dW5uZWxlZENvdW50ID09PSAzKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb25jZXB0T25jZSgnZnVzaW9uJyk7XG4gICAgfVxuXG4gICAgLy8gQnVpbGQgdGhlcm1hbCBzdXJnZSBoZWF0XG4gICAgdGhpcy5zdXJnZUhlYXQgKz0gZ2FpbjtcbiAgICBpZiAoIXRoaXMuc3VyZ2VBY3RpdmUgJiYgdGhpcy5zdXJnZUhlYXQgPj0gdGhpcy5uZXh0U3VyZ2VUaHJlc2hvbGQgJiYgdGhpcy5vdXRwdXQgPCA5Nikge1xuICAgICAgdGhpcy5zdXJnZUhlYXQgPSAwO1xuICAgICAgdGhpcy5uZXh0U3VyZ2VUaHJlc2hvbGQgPSAyOCArIE1hdGgucmFuZG9tKCkgKiA4O1xuICAgICAgdGhpcy50cmlnZ2VyVGhlcm1hbFN1cmdlKCk7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgc3RhZ2UgY29tcGxldGlvbiFcbiAgICBpZiAodGhpcy5vdXRwdXQgPj0gMTAwKSB7XG4gICAgICB0aGlzLm91dHB1dCA9IDEwMDtcbiAgICAgIHRoaXMuc3VyZ2VBY3RpdmUgPSBmYWxzZTtcbiAgICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0cmF5cykgcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgdGhpcy5zdHJheXMgPSBbXTtcbiAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdzdGVsbGFyJykge1xuICAgICAgICB0aGlzLm1pY3JvY2hpcFVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1bmxvY2snLCB7IHZvbHVtZTogMC42IH0pO1xuICAgICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3NpbTp2aWN0b3J5JywgdGhpcy5nZXRUZWxlbWV0cnkoKSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVN0cmF5UGFja2V0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY29sbGVjdG9yUmFkaXVzID0gTWF0aC5tYXgoNDYsIHRoaXMuY29sbGVjdG9yU3ByaXRlLmRpc3BsYXlXaWR0aCAqIDAuNTYpO1xuICAgIGNvbnN0IHB1bGxSYWRpdXMgPSBjb2xsZWN0b3JSYWRpdXMgKiAyLjE7XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5zdHJheXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnN0cmF5c1tpXTtcbiAgICAgIHMucHVsc2VQaGFzZSArPSBkdCAqIDY7XG4gICAgICBjb25zdCBkeCA9IHRoaXMuY29sbGVjdG9yWCAtIHMueDtcbiAgICAgIGNvbnN0IGR5ID0gdGhpcy5jb2xsZWN0b3JZIC0gcy55O1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcblxuICAgICAgaWYgKGRpc3QgPCBwdWxsUmFkaXVzKSB7XG4gICAgICAgIHMuYmVpbmdQdWxsZWQgPSB0cnVlO1xuICAgICAgICBjb25zdCBwdWxsID0gNjIwICogKDEgLSBkaXN0IC8gcHVsbFJhZGl1cyArIDAuMzUpO1xuICAgICAgICBzLnZ4ICs9IChkeCAvIE1hdGgubWF4KDEsIGRpc3QpKSAqIHB1bGwgKiBkdDtcbiAgICAgICAgcy52eSArPSAoZHkgLyBNYXRoLm1heCgxLCBkaXN0KSkgKiBwdWxsICogZHQ7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzLmJlaW5nUHVsbGVkID0gZmFsc2U7XG4gICAgICB9XG5cbiAgICAgIC8vIEdlbnRsZSBkYW1waW5nIHNvIHB1bGxlZCBwYWNrZXRzIGRvbid0IG92ZXJzaG9vdCB3aWxkbHlcbiAgICAgIHMudnggKj0gTWF0aC5wb3coMC44OCwgZHQgKiAxMCk7XG4gICAgICBzLnZ5ICo9IE1hdGgucG93KDAuODgsIGR0ICogMTApO1xuXG4gICAgICAvLyBLZWVwIGRyaWZ0aW5nIGlmIGlkbGVcbiAgICAgIGNvbnN0IHNwZWVkID0gTWF0aC5oeXBvdChzLnZ4LCBzLnZ5KTtcbiAgICAgIGlmIChzcGVlZCA8IDQ4ICYmICFzLmJlaW5nUHVsbGVkKSB7XG4gICAgICAgIGNvbnN0IGFuZyA9IE1hdGguYXRhbjIocy52eSB8fCAwLjIsIHMudnggfHwgMSkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ7XG4gICAgICAgIHMudnggPSBNYXRoLmNvcyhhbmcpICogNTg7XG4gICAgICAgIHMudnkgPSBNYXRoLnNpbihhbmcpICogNTg7XG4gICAgICB9XG5cbiAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0O1xuXG4gICAgICAvLyBCb3VuY2UgaW5zaWRlIGNoYW1iZXIgYm91bmRzXG4gICAgICBjb25zdCBwYWQgPSAyODtcbiAgICAgIGlmIChzLnggPCB0aGlzLmNoYW1iZXJMZWZ0ICsgcGFkKSB7XG4gICAgICAgIHMueCA9IHRoaXMuY2hhbWJlckxlZnQgKyBwYWQ7XG4gICAgICAgIHMudnggPSBNYXRoLmFicyhzLnZ4KTtcbiAgICAgIH0gZWxzZSBpZiAocy54ID4gdGhpcy5jaGFtYmVyUmlnaHQgLSBwYWQpIHtcbiAgICAgICAgcy54ID0gdGhpcy5jaGFtYmVyUmlnaHQgLSBwYWQ7XG4gICAgICAgIHMudnggPSAtTWF0aC5hYnMocy52eCk7XG4gICAgICB9XG4gICAgICBpZiAocy55IDwgdGhpcy5jaGFtYmVyVG9wICsgcGFkKSB7XG4gICAgICAgIHMueSA9IHRoaXMuY2hhbWJlclRvcCArIHBhZDtcbiAgICAgICAgcy52eSA9IE1hdGguYWJzKHMudnkpO1xuICAgICAgfSBlbHNlIGlmIChzLnkgPiB0aGlzLmNoYW1iZXJCb3R0b20gLSBwYWQpIHtcbiAgICAgICAgcy55ID0gdGhpcy5jaGFtYmVyQm90dG9tIC0gcGFkO1xuICAgICAgICBzLnZ5ID0gLU1hdGguYWJzKHMudnkpO1xuICAgICAgfVxuXG4gICAgICBzLnNwcml0ZS5zZXRQb3NpdGlvbihzLngsIHMueSk7XG4gICAgICBjb25zdCBiYXNlU2MgPSB0aGlzLmdldFN0cmF5U2NhbGUoKTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIE1hdGguc2luKHMucHVsc2VQaGFzZSkgKiAwLjA4O1xuICAgICAgcy5zcHJpdGUuc2V0U2NhbGUoYmFzZVNjICogcHVsc2UpO1xuXG4gICAgICAvLyBDb2xsZWN0IHdoZW4gaW5zaWRlIG1hZ25ldGljIGZpZWxkIHJpbmdcbiAgICAgIGlmIChkaXN0IDw9IGNvbGxlY3RvclJhZGl1cyAqIDAuNzgpIHtcbiAgICAgICAgcy5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnN0cmF5cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIHRoaXMucGFja2V0c0NvbGxlY3RlZCArPSAxO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICAgICAgdGhpcy5jb250YWlubWVudCA9IE1hdGgubWluKDEwMCwgdGhpcy5jb250YWlubWVudCArIDYpO1xuICAgICAgICB0aGlzLnN0cmFpbiA9IE1hdGgubWF4KDAsIHRoaXMuc3RyYWluIC0gMTUpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NvbGxlY3QnLCB7IHZvbHVtZTogMC41LCBqaXR0ZXI6IDAuMSB9KTtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrQnVyc3Qocy54LCBzLnksIDB4MzhmNmZmLCAxMik7XG4gICAgICAgIHRoaXMuc3Bhd25DYWxsb3V0KHMueCwgcy55IC0gMTYsICcrQ09OVEFJTkVEICsxNTAnLCAnIzM4ZjZmZicpO1xuXG4gICAgICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJyAmJiBuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgICAgIG5hdmlnYXRvci52aWJyYXRlKDEyKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0aGlzLnN0cmF5cy5sZW5ndGggPT09IDAgJiYgdGhpcy5zdXJnZUFjdGl2ZSkge1xuICAgICAgICAgIHRoaXMuc3VyZ2VBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnN0cmFpbiA9IE1hdGgubWF4KDAsIHRoaXMuc3RyYWluIC0gMjUpO1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMzAwO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndW5sb2NrJywgeyB2b2x1bWU6IDAuMzUsIHJhdGU6IDEuMTggfSk7XG4gICAgICAgICAgdGhpcy5zcGF3bkNhbGxvdXQoXG4gICAgICAgICAgICAodGhpcy5jaGFtYmVyTGVmdCArIHRoaXMuY2hhbWJlclJpZ2h0KSAqIDAuNSxcbiAgICAgICAgICAgIHRoaXMuY2hhbWJlckNlbnRlclkgLSA0MCxcbiAgICAgICAgICAgICdTVVJHRSBTVEFCSUxJWkVEISArMzAwJyxcbiAgICAgICAgICAgICcjMzRkMzk5J1xuICAgICAgICAgICk7XG4gICAgICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAzKSB7XG4gICAgICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IC0xO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya0J1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gNjAgKyBNYXRoLnJhbmRvbSgpICogMTkwO1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3BkLFxuICAgICAgICBsaWZlOiAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIG1heExpZmU6IDAuNyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDIuMiArIE1hdGgucmFuZG9tKCkgKiAyLjgsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ2FsbG91dCh4OiBudW1iZXIsIHk6IG51bWJlciwgbXNnOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgbXNnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzA0MDgxNCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMCk7XG4gICAgdGhpcy5jYWxsb3V0cy5wdXNoKHsgdGV4dDogdHh0LCB2eTogLTM4LCBsaWZlOiAxLjA1LCBtYXhMaWZlOiAxLjA1IH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTcGFya3MoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHNwLnggKz0gc3AudnggKiBkdDtcbiAgICAgIHNwLnkgKz0gc3AudnkgKiBkdDtcbiAgICAgIHNwLnZ4ICo9IE1hdGgucG93KDAuMjUsIGR0KTtcbiAgICAgIHNwLnZ5ICo9IE1hdGgucG93KDAuMjUsIGR0KTtcbiAgICAgIHNwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAoc3AubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNhbGxvdXRzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5jYWxsb3V0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY2FsbG91dHNbaV07XG4gICAgICBjLmxpZmUgLT0gZHQ7XG4gICAgICBjLnRleHQueSArPSBjLnZ5ICogZHQ7XG4gICAgICBjLnRleHQuc2V0QWxwaGEoTWF0aC5tYXgoMCwgYy5saWZlIC8gYy5tYXhMaWZlKSk7XG4gICAgICBpZiAoYy5saWZlIDw9IDApIHtcbiAgICAgICAgYy50ZXh0LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5jYWxsb3V0cy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDaGFtYmVyKCk6IHZvaWQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmNoYW1iZXJMZWZ0O1xuICAgIGNvbnN0IFIgPSB0aGlzLmNoYW1iZXJSaWdodDtcbiAgICBjb25zdCBUID0gdGhpcy5jaGFtYmVyVG9wO1xuICAgIGNvbnN0IEIgPSB0aGlzLmNoYW1iZXJCb3R0b207XG4gICAgY29uc3QgVyA9IFIgLSBMO1xuICAgIGNvbnN0IEggPSBCIC0gVDtcbiAgICBjb25zdCBjeSA9IHRoaXMuY2hhbWJlckNlbnRlclk7XG5cbiAgICAvLyAxLiBPc2NpbGxvc2NvcGUgZ3JpZCAmIGNoYW1iZXIgYm9yZGVyXG4gICAgdGhpcy5ncmlkR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5ncmlkR2Z4LmZpbGxTdHlsZSgweDA1MGIxYywgMC40Mik7XG4gICAgdGhpcy5ncmlkR2Z4LmZpbGxSb3VuZGVkUmVjdChMLCBULCBXLCBILCAxNCk7XG5cbiAgICAvLyBTdWJ0bGUgb3NjaWxsb3Njb3BlIGRpdmlzaW9uc1xuICAgIHRoaXMuZ3JpZEdmeC5saW5lU3R5bGUoMSwgMHgzOGY2ZmYsIDAuMTEpO1xuICAgIGNvbnN0IGNvbHMgPSAxMjtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IGNvbHM7IGkrKykge1xuICAgICAgY29uc3QgZ3ggPSBMICsgKFcgKiBpKSAvIGNvbHM7XG4gICAgICB0aGlzLmdyaWRHZngubGluZUJldHdlZW4oZ3gsIFQgKyA0LCBneCwgQiAtIDQpO1xuICAgIH1cbiAgICBjb25zdCByb3dzID0gNjtcbiAgICBmb3IgKGxldCBqID0gMTsgaiA8IHJvd3M7IGorKykge1xuICAgICAgY29uc3QgZ3kgPSBUICsgKEggKiBqKSAvIHJvd3M7XG4gICAgICB0aGlzLmdyaWRHZngubGluZUJldHdlZW4oTCArIDQsIGd5LCBSIC0gNCwgZ3kpO1xuICAgIH1cblxuICAgIC8vIENlbnRlciB6ZXJvLWF4aXNcbiAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDEuNSwgMHgzOGY2ZmYsIDAuMjUpO1xuICAgIHRoaXMuZ3JpZEdmeC5saW5lQmV0d2VlbihMICsgMTIsIGN5LCBSIC0gMTIsIGN5KTtcblxuICAgIC8vIE91dGVyIGZyYW1lIChmbGFzaGVzIGNyaW1zb24gZHVyaW5nIFRoZXJtYWwgU3VyZ2UhKVxuICAgIGNvbnN0IGJvcmRlckNvbCA9IHRoaXMuc3VyZ2VBY3RpdmUgPyAweGZmNGQ2ZCA6IHRoaXMubW9kZSA9PT0gJ3N0ZWxsYXInID8gMHgzOGY2ZmYgOiAweGY0NzJmZjtcbiAgICBjb25zdCBib3JkZXJBbHBoYSA9IHRoaXMuc3VyZ2VBY3RpdmUgPyAwLjU1ICsgdGhpcy5zdXJnZUFsZXJ0Rmxhc2ggKiAwLjQ1IDogMC40MjtcbiAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKHRoaXMuc3VyZ2VBY3RpdmUgPyAzIDogMS41LCBib3JkZXJDb2wsIGJvcmRlckFscGhhKTtcbiAgICB0aGlzLmdyaWRHZnguc3Ryb2tlUm91bmRlZFJlY3QoTCwgVCwgVywgSCwgMTQpO1xuXG4gICAgLy8gMi4gVHJhbnNsdWNlbnQgU2hpbW1lcmluZyBFbmVyZ3kgQmFycmllclxuICAgIGNvbnN0IHsgbGVmdDogYkxlZnROLCByaWdodDogYlJpZ2h0TiB9ID0gdGhpcy5nZXRCYXJyaWVyQm91bmRzTm9ybSgpO1xuICAgIGNvbnN0IHRyYWNrTGVmdCA9IEwgKyA1NjtcbiAgICBjb25zdCB0cmFja1JpZ2h0ID0gUiAtIDU2O1xuICAgIGNvbnN0IHRyYWNrVyA9IHRyYWNrUmlnaHQgLSB0cmFja0xlZnQ7XG4gICAgY29uc3QgYngxID0gdHJhY2tMZWZ0ICsgYkxlZnROICogdHJhY2tXO1xuICAgIGNvbnN0IGJ4MiA9IHRyYWNrTGVmdCArIGJSaWdodE4gKiB0cmFja1c7XG4gICAgY29uc3QgYncgPSBieDIgLSBieDE7XG5cbiAgICBjb25zdCBtYXhBbXAgPSBNYXRoLm1pbihIICogMC4zNCwgMTE1KTtcbiAgICBjb25zdCB2MFkgPSBjeSAtIG1heEFtcCAqIDAuOTI7XG4gICAgY29uc3QgZW5lcmd5WSA9IGN5IC0gbWF4QW1wICogKDAuMTIgKyB0aGlzLnBhcmFtcy5wYXJ0aWNsZUVuZXJneSAqIDAuOCk7XG5cbiAgICB0aGlzLmJhcnJpZXJHZnguY2xlYXIoKTtcbiAgICBjb25zdCBiYXJyaWVyQ29sb3IgPSB0aGlzLm1vZGUgPT09ICdzdGVsbGFyJyA/IDB4ZjQ3MmZmIDogMHhhODU1Zjc7XG5cbiAgICAvLyBUcmFuc2x1Y2VudCBiYXJyaWVyIGJvZHlcbiAgICB0aGlzLmJhcnJpZXJHZnguZmlsbFN0eWxlKGJhcnJpZXJDb2xvciwgMC4xNiArIDAuMDQgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA0KSk7XG4gICAgdGhpcy5iYXJyaWVyR2Z4LmZpbGxSZWN0KGJ4MSwgVCArIDI2LCBidywgSCAtIDM2KTtcblxuICAgIC8vIFNoaW1tZXJpbmcgZW5lcmd5IHN0cmlwZXMgaW5zaWRlIGJhcnJpZXJcbiAgICB0aGlzLmJhcnJpZXJHZngubGluZVN0eWxlKDEsIGJhcnJpZXJDb2xvciwgMC4yNCk7XG4gICAgY29uc3Qgc3RyaXBlU3BhY2luZyA9IDE0O1xuICAgIGNvbnN0IG9mZnNldCA9ICh0aGlzLnNpbVRpbWUgKiAyOCkgJSBzdHJpcGVTcGFjaW5nO1xuICAgIGZvciAobGV0IHkgPSBUICsgMjggKyBvZmZzZXQ7IHkgPCBCIC0gMTI7IHkgKz0gc3RyaXBlU3BhY2luZykge1xuICAgICAgdGhpcy5iYXJyaWVyR2Z4LmxpbmVCZXR3ZWVuKGJ4MSArIDIsIHksIGJ4MiAtIDIsIHkpO1xuICAgIH1cblxuICAgIC8vIEdsb3dpbmcgYmFycmllciBlZGdlc1xuICAgIHRoaXMuYmFycmllckdmeC5saW5lU3R5bGUoMywgYmFycmllckNvbG9yLCAwLjg1KTtcbiAgICB0aGlzLmJhcnJpZXJHZngubGluZUJldHdlZW4oYngxLCBUICsgMjYsIGJ4MSwgQiAtIDEwKTtcbiAgICB0aGlzLmJhcnJpZXJHZngubGluZUJldHdlZW4oYngyLCBUICsgMjYsIGJ4MiwgQiAtIDEwKTtcbiAgICB0aGlzLmJhcnJpZXJHZngubGluZVN0eWxlKDgsIGJhcnJpZXJDb2xvciwgMC4yMik7XG4gICAgdGhpcy5iYXJyaWVyR2Z4LmxpbmVCZXR3ZWVuKGJ4MSwgVCArIDI2LCBieDEsIEIgLSAxMCk7XG4gICAgdGhpcy5iYXJyaWVyR2Z4LmxpbmVCZXR3ZWVuKGJ4MiwgVCArIDI2LCBieDIsIEIgLSAxMCk7XG5cbiAgICAvLyBWMCBiYXJyaWVyIGNlaWxpbmcgbGluZSAmIEUgcGFydGljbGUgZW5lcmd5IGxpbmVcbiAgICB0aGlzLmJhcnJpZXJHZngubGluZVN0eWxlKDEuNSwgMHhmNDcyZmYsIDAuNik7XG4gICAgdGhpcy5iYXJyaWVyR2Z4LmxpbmVCZXR3ZWVuKGJ4MSAtIDE0LCB2MFksIGJ4MiArIDE0LCB2MFkpO1xuICAgIHRoaXMubGFiZWxWMExpbmUuc2V0UG9zaXRpb24oYngyICsgMTgsIHYwWSk7XG5cbiAgICB0aGlzLmJhcnJpZXJHZngubGluZVN0eWxlKDEuNSwgMHhmZmQxNjYsIDAuNzIpO1xuICAgIGZvciAobGV0IGR4ID0gdHJhY2tMZWZ0OyBkeCA8IGJ4MSAtIDQ7IGR4ICs9IDE0KSB7XG4gICAgICB0aGlzLmJhcnJpZXJHZngubGluZUJldHdlZW4oZHgsIGVuZXJneVksIE1hdGgubWluKGR4ICsgOCwgYngxIC0gNCksIGVuZXJneVkpO1xuICAgIH1cbiAgICB0aGlzLmxhYmVsRW5lcmd5TGluZS5zZXRQb3NpdGlvbih0cmFja0xlZnQgKyA2LCBlbmVyZ3lZIC0gMTIpO1xuXG4gICAgLy8gMy4gQ29udGludW91cyBHbG93aW5nIFByb2JhYmlsaXR5IFdhdmUgRnVuY3Rpb24gKE9zY2lsbG9zY29wZSBUcmFjZSlcbiAgICB0aGlzLndhdmVHZnguY2xlYXIoKTtcbiAgICBjb25zdCBwcm9iID0gY29tcHV0ZVR1bm5lbGluZ1Byb2JhYmlsaXR5KHRoaXMucGFyYW1zKTtcbiAgICBjb25zdCBzdGVwcyA9IDE1MDtcbiAgICBjb25zdCB0dW5uZWxlZENvbG9yID0gdGhpcy5tb2RlID09PSAnc3RlbGxhcicgPyAweGZmZDE2NiA6IDB4MzhmNmZmO1xuXG4gICAgLy8gRHJhdyBiYWNrZ3JvdW5kIHByb2JhYmlsaXR5IGVudmVsb3BlIGZpbGwgKyBnbG93aW5nIHdhdmUgc3Ryb2tlXG4gICAgbGV0IHByZXZYID0gdHJhY2tMZWZ0O1xuICAgIGxldCBwcmV2WSA9IGN5O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHUgPSBpIC8gc3RlcHM7XG4gICAgICBjb25zdCBzYW1wbGUgPSBzYW1wbGVPc2NpbGxvc2NvcGVXYXZlKHUsIHRoaXMuc2ltVGltZSwgdGhpcy5wYXJhbXMsIGJMZWZ0TiwgYlJpZ2h0TiwgcHJvYik7XG4gICAgICBjb25zdCBweCA9IHRyYWNrTGVmdCArIHUgKiB0cmFja1c7XG4gICAgICBjb25zdCBweSA9IGN5IC0gc2FtcGxlLnlOb3JtICogbWF4QW1wICogMC43ODtcbiAgICAgIGNvbnN0IGNvbCA9XG4gICAgICAgIHNhbXBsZS5yZWdpb24gPT09ICdpbmNpZGVudCdcbiAgICAgICAgICA/IDB4MzhmNmZmXG4gICAgICAgICAgOiBzYW1wbGUucmVnaW9uID09PSAnYmFycmllcidcbiAgICAgICAgICAgID8gMHhmNDcyZmZcbiAgICAgICAgICAgIDogdHVubmVsZWRDb2xvcjtcblxuICAgICAgaWYgKGkgPiAwKSB7XG4gICAgICAgIC8vIE91dGVyIGdsb3cgc3Ryb2tlXG4gICAgICAgIHRoaXMud2F2ZUdmeC5saW5lU3R5bGUoNiwgY29sLCAwLjE2KTtcbiAgICAgICAgdGhpcy53YXZlR2Z4LmxpbmVCZXR3ZWVuKHByZXZYLCBwcmV2WSwgcHgsIHB5KTtcbiAgICAgICAgLy8gQ3Jpc3AgbHVtaW5vdXMgaW5uZXIgd2F2ZVxuICAgICAgICB0aGlzLndhdmVHZngubGluZVN0eWxlKDIuMiwgY29sLCAwLjg1KTtcbiAgICAgICAgdGhpcy53YXZlR2Z4LmxpbmVCZXR3ZWVuKHByZXZYLCBwcmV2WSwgcHgsIHB5KTtcbiAgICAgIH1cbiAgICAgIHByZXZYID0gcHg7XG4gICAgICBwcmV2WSA9IHB5O1xuICAgIH1cblxuICAgIC8vIDQuIERpc2NyZXRlIExhdW5jaGVkIFdhdmUgUGFja2V0cyAoR2F1c3NpYW4gZW52ZWxvcGVzIHdpdGggXHUwMzk0eCB3aWR0aCAmIFx1MDM5NHAgcmlwcGxlcylcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYWNrZXRzKSB7XG4gICAgICBjb25zdCBwQ29sID1cbiAgICAgICAgcC5raW5kID09PSAnaW5jaWRlbnQnXG4gICAgICAgICAgPyAweDVlZmNmZlxuICAgICAgICAgIDogcC5raW5kID09PSAncmVmbGVjdGVkJ1xuICAgICAgICAgICAgPyAweDYwYTVmYVxuICAgICAgICAgICAgOiB0dW5uZWxlZENvbG9yO1xuXG4gICAgICBjb25zdCBoYWxmU3BhbiA9IHAud2lkdGggKiAyLjI7XG4gICAgICBjb25zdCBzZWdzID0gMzI7XG4gICAgICBsZXQgbGFzdFggPSAwO1xuICAgICAgbGV0IGxhc3RZID0gMDtcbiAgICAgIGxldCBoYXNMYXN0ID0gZmFsc2U7XG5cbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDw9IHNlZ3M7IHMrKykge1xuICAgICAgICBjb25zdCBsb2NhbCA9IC1oYWxmU3BhbiArICgyICogaGFsZlNwYW4gKiBzKSAvIHNlZ3M7XG4gICAgICAgIGNvbnN0IHUgPSBwLnggKyBsb2NhbDtcbiAgICAgICAgaWYgKHUgPCAwLjAyIHx8IHUgPiAwLjk2KSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZ2F1c3MgPSBNYXRoLmV4cCgtKGxvY2FsICogbG9jYWwpIC8gKDIgKiBwLndpZHRoICogcC53aWR0aCAqIDAuMzUpKTtcbiAgICAgICAgY29uc3QgcmlwcGxlID0gTWF0aC5zaW4obG9jYWwgKiBwLmZyZXEgKiA2IC0gdGhpcy5zaW1UaW1lICogMTQpO1xuICAgICAgICBjb25zdCBweCA9IHRyYWNrTGVmdCArIHUgKiB0cmFja1c7XG4gICAgICAgIGNvbnN0IHB5ID0gY3kgLSBnYXVzcyAqIHJpcHBsZSAqIG1heEFtcCAqIDAuOTIgKiBwLmFtcGxpdHVkZTtcblxuICAgICAgICBpZiAoaGFzTGFzdCkge1xuICAgICAgICAgIHRoaXMud2F2ZUdmeC5saW5lU3R5bGUoOSwgcENvbCwgMC4yNSAqIGdhdXNzKTtcbiAgICAgICAgICB0aGlzLndhdmVHZngubGluZUJldHdlZW4obGFzdFgsIGxhc3RZLCBweCwgcHkpO1xuICAgICAgICAgIHRoaXMud2F2ZUdmeC5saW5lU3R5bGUoMywgMHhmZmZmZmYsIDAuODUgKiBnYXVzcyk7XG4gICAgICAgICAgdGhpcy53YXZlR2Z4LmxpbmVCZXR3ZWVuKGxhc3RYLCBsYXN0WSwgcHgsIHB5KTtcbiAgICAgICAgfVxuICAgICAgICBsYXN0WCA9IHB4O1xuICAgICAgICBsYXN0WSA9IHB5O1xuICAgICAgICBoYXNMYXN0ID0gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgLy8gQnJpZ2h0IGNvcmUgbm9kZSBhdCBwYWNrZXQgY2VudGVyXG4gICAgICBjb25zdCBjeFAgPSB0cmFja0xlZnQgKyBwLnggKiB0cmFja1c7XG4gICAgICB0aGlzLndhdmVHZnguZmlsbFN0eWxlKHBDb2wsIDAuMzIgKiBwLmFtcGxpdHVkZSk7XG4gICAgICB0aGlzLndhdmVHZnguZmlsbENpcmNsZShjeFAsIGN5LCAxNCArICgxIC0gdGhpcy5wYXJhbXMucG9zaXRpb25EZWx0YVgpICogNik7XG4gICAgICB0aGlzLndhdmVHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjkgKiBwLmFtcGxpdHVkZSk7XG4gICAgICB0aGlzLndhdmVHZnguZmlsbENpcmNsZShjeFAsIGN5LCA0LjUpO1xuICAgIH1cblxuICAgIC8vIDUuIE1hZ25ldGljIFRldGhlciBCZWFtcyAmIFNwYXJrc1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdHJheXMpIHtcbiAgICAgIGlmIChzLmJlaW5nUHVsbGVkKSB7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMsIDB4MzhmNmZmLCAwLjY1KTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lQmV0d2Vlbih0aGlzLmNvbGxlY3RvclgsIHRoaXMuY29sbGVjdG9yWSwgcy54LCBzLnkpO1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGNvbnN0IHNwIG9mIHRoaXMuc3BhcmtzKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5tYXgoMCwgc3AubGlmZSAvIHNwLm1heExpZmUpO1xuICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUoc3AuY29sb3IsIGEpO1xuICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHNwLngsIHNwLnksIHNwLnNpemUgKiBhKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0VGVsZW1ldHJ5KCk6IExhYlRlbGVtZXRyeSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGNvbnRhaW5tZW50OiBNYXRoLnJvdW5kKHRoaXMuY29udGFpbm1lbnQpLFxuICAgICAgb3V0cHV0OiBNYXRoLnJvdW5kKHRoaXMub3V0cHV0KSxcbiAgICAgIHN0cmFpbjogTWF0aC5yb3VuZCh0aGlzLnN0cmFpbiksXG4gICAgICB0dW5uZWxQcm9iYWJpbGl0eTogY29tcHV0ZVR1bm5lbGluZ1Byb2JhYmlsaXR5KHRoaXMucGFyYW1zKSxcbiAgICAgIG1vbWVudHVtU3ByZWFkOiBjb21wdXRlTW9tZW50dW1TcHJlYWQodGhpcy5wYXJhbXMucG9zaXRpb25EZWx0YVgpLFxuICAgICAgc3VyZ2VBY3RpdmU6IHRoaXMuc3VyZ2VBY3RpdmUsXG4gICAgICBzdHJheUNvdW50OiB0aGlzLnN0cmF5cy5sZW5ndGgsXG4gICAgICBhdXRvUHVsc2U6IHRoaXMuYXV0b1B1bHNlLFxuICAgICAgbWljcm9jaGlwVW5sb2NrZWQ6IHRoaXMubWljcm9jaGlwVW5sb2NrZWQsXG4gICAgICB0dW5uZWxlZENvdW50OiB0aGlzLnR1bm5lbGVkQ291bnQsXG4gICAgICBwYWNrZXRzQ29sbGVjdGVkOiB0aGlzLnBhY2tldHNDb2xsZWN0ZWQsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgcGFyYW1zOiB7IC4uLnRoaXMucGFyYW1zIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdFRlbGVtZXRyeSgpOiB2b2lkIHtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3NpbTp0ZWxlbWV0cnknLCB0aGlzLmdldFRlbGVtZXRyeSgpKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFF1YW50dW1QYXJhbXMgfSBmcm9tICcuLi90eXBlcyc7XG5cbi8qKlxuICogUHVyZSAxRCBRdWFudHVtIE1lY2hhbmljcyAmIEhlaXNlbmJlcmcgVW5jZXJ0YWludHkgY2FsY3VsYXRpb25zIGZvclxuICogUXVhbnR1bSBCYXJyaWVyIExhYi5cbiAqXG4gKiBVbml0cyBhcmUgbm9ybWFsaXplZCBzbyBiYXJyaWVyIGhlaWdodCBWMCA9IDEuMCBhbmQgXHUwMTI3ID0gMS4wLlxuICovXG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlTW9tZW50dW1TcHJlYWQocG9zaXRpb25EZWx0YVg6IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IGR4ID0gTWF0aC5tYXgoMC4xNSwgTWF0aC5taW4oMS4wLCBwb3NpdGlvbkRlbHRhWCkpO1xuICAvLyBcdTAzOTR4IFx1MDBCNyBcdTAzOTRwID49IFx1MDEyNyAvIDIgLT4gbm9ybWFsaXplZCBkaXNwbGF5IHNjYWxlIHdoZXJlIGR4ID0gMSBnaXZlcyBcdTAzOTRwID0gMS4wLCBkeCA9IDAuMTggZ2l2ZXMgXHUwMzk0cCA9IDUuNTZcbiAgcmV0dXJuIDEuMCAvIGR4O1xufVxuXG4vKipcbiAqIENvbXB1dGVzIHJlYWxpc3RpYyBxdWFudHVtIHR1bm5lbGluZyB0cmFuc21pc3Npb24gcHJvYmFiaWxpdHkgVChFLCBMLCBcdTAzOTR4KVxuICogdGhyb3VnaCBhIGNsYXNzaWNhbGx5IGZvcmJpZGRlbiByZWN0YW5ndWxhciBwb3RlbnRpYWwgYmFycmllciAoRSA8IFYwID0gMS4wKSxcbiAqIGluY29ycG9yYXRpbmcgdGhlIGhpZ2gtbW9tZW50dW0gdGFpbCBjcmVhdGVkIGJ5IEhlaXNlbmJlcmcgcG9zaXRpb24gY29uZmluZW1lbnQgKFx1MDM5NHgpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVR1bm5lbGluZ1Byb2JhYmlsaXR5KHBhcmFtczogUXVhbnR1bVBhcmFtcyk6IG51bWJlciB7XG4gIGNvbnN0IEwgPSBNYXRoLm1heCgwLjE1LCBNYXRoLm1pbigxLjAsIHBhcmFtcy5iYXJyaWVyVGhpY2tuZXNzKSk7XG4gIGNvbnN0IEUgPSBNYXRoLm1heCgwLjE1LCBNYXRoLm1pbigwLjkyLCBwYXJhbXMucGFydGljbGVFbmVyZ3kpKTtcbiAgY29uc3QgZHggPSBNYXRoLm1heCgwLjE4LCBNYXRoLm1pbigxLjAsIHBhcmFtcy5wb3NpdGlvbkRlbHRhWCkpO1xuXG4gIC8vIFRpZ2h0ZXIgXHUwMzk0eCB3aWRlbnMgbW9tZW50dW0gZGlzdHJpYnV0aW9uIFx1MDM5NHAsIHJhaXNpbmcgZWZmZWN0aXZlIGtpbmV0aWMgZW5lcmd5XG4gIC8vIGluIHRoZSBoaWdoLW1vbWVudHVtIHRhaWwgb2YgdGhlIHdhdmUgcGFja2V0LlxuICBjb25zdCBkZWx0YVAgPSBjb21wdXRlTW9tZW50dW1TcHJlYWQoZHgpO1xuICBjb25zdCB1bmNlcnRhaW50eUJvb3N0ID0gTWF0aC5taW4oMC4yOCwgKGRlbHRhUCAtIDEuMCkgKiAwLjA1OCk7XG4gIGNvbnN0IGVmZmVjdGl2ZUUgPSBNYXRoLm1pbigwLjk3NSwgRSArIHVuY2VydGFpbnR5Qm9vc3QpO1xuXG4gIC8vIERlY2F5IGNvbnN0YW50IFx1MDNCQSA9IHNxcnQoVjAgLSBFX2VmZikgKiBzY2FsZVxuICBjb25zdCBkZWZpY2l0ID0gTWF0aC5tYXgoMC4wMjUsIDEuMCAtIGVmZmVjdGl2ZUUpO1xuICBjb25zdCBrYXBwYSA9IE1hdGguc3FydChkZWZpY2l0KSAqIDUuMjtcblxuICAvLyBXS0IgLyByZWN0YW5ndWxhciBiYXJyaWVyIHRyYW5zbWlzc2lvbiBhcHByb3hpbWF0aW9uOiBUID0gMSAvICgxICsgc2luaF4yKFx1MDNCQSBMKSAqIGZhY3RvcilcbiAgY29uc3Qga2wgPSBrYXBwYSAqIEw7XG4gIGNvbnN0IHNpbmhLbCA9IE1hdGguc2luaChrbCk7XG4gIGNvbnN0IGRlbm9tID0gMSArIChzaW5oS2wgKiBzaW5oS2wpIC8gKDQgKiBlZmZlY3RpdmVFICogZGVmaWNpdCArIDAuMTIpO1xuICBjb25zdCBwcm9iID0gMSAvIGRlbm9tO1xuXG4gIHJldHVybiBNYXRoLm1heCgwLjAyLCBNYXRoLm1pbigwLjk0LCBwcm9iKSk7XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgc3BhdGlhbCBkZWNheSByYXRlIGluc2lkZSB0aGUgYmFycmllciBmb3IgcmVuZGVyaW5nIHRoZSBldmFuZXNjZW50IHdhdmUuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlQmFycmllckRlY2F5KHBhcmFtczogUXVhbnR1bVBhcmFtcyk6IG51bWJlciB7XG4gIGNvbnN0IEUgPSBNYXRoLm1heCgwLjE1LCBNYXRoLm1pbigwLjkyLCBwYXJhbXMucGFydGljbGVFbmVyZ3kpKTtcbiAgY29uc3QgZGVsdGFQID0gY29tcHV0ZU1vbWVudHVtU3ByZWFkKHBhcmFtcy5wb3NpdGlvbkRlbHRhWCk7XG4gIGNvbnN0IGVmZmVjdGl2ZUUgPSBNYXRoLm1pbigwLjk2LCBFICsgTWF0aC5taW4oMC4yNiwgKGRlbHRhUCAtIDEuMCkgKiAwLjA1NSkpO1xuICByZXR1cm4gTWF0aC5zcXJ0KE1hdGgubWF4KDAuMDQsIDEuMCAtIGVmZmVjdGl2ZUUpKSAqIDQuNDtcbn1cblxuLyoqXG4gKiBFdmFsdWF0ZXMgdGhlIHN0ZWFkeS1zdGF0ZSBnbG93aW5nIG9zY2lsbG9zY29wZSBwcm9iYWJpbGl0eSB3YXZlIFx1MDNDOCh1LCB0KVxuICogYWNyb3NzIG5vcm1hbGl6ZWQgaG9yaXpvbnRhbCBjb29yZGluYXRlIHUgaW4gWzAsIDFdLCB3aXRoIGJhcnJpZXIgc3Bhbm5pbmdcbiAqIFtiYXJyaWVyTGVmdCwgYmFycmllclJpZ2h0XS5cbiAqXG4gKiBSZXR1cm5zIHsgcmVhbCwgcHJvYiwgcmVnaW9uIH0gZm9yIGNyaXNwIG9zY2lsbG9zY29wZSBkcmF3aW5nLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2FtcGxlT3NjaWxsb3Njb3BlV2F2ZShcbiAgdTogbnVtYmVyLFxuICB0aW1lOiBudW1iZXIsXG4gIHBhcmFtczogUXVhbnR1bVBhcmFtcyxcbiAgYmFycmllckxlZnQ6IG51bWJlcixcbiAgYmFycmllclJpZ2h0OiBudW1iZXIsXG4gIHRyYW5zbWlzc2lvblByb2I6IG51bWJlclxuKTogeyB5Tm9ybTogbnVtYmVyOyBlbnZlbG9wZTogbnVtYmVyOyByZWdpb246ICdpbmNpZGVudCcgfCAnYmFycmllcicgfCAndHVubmVsZWQnIH0ge1xuICBjb25zdCBkZWx0YVAgPSBjb21wdXRlTW9tZW50dW1TcHJlYWQocGFyYW1zLnBvc2l0aW9uRGVsdGFYKTtcbiAgLy8gV2F2ZSBudW1iZXIgayBpbmNyZWFzZXMgd2l0aCBlbmVyZ3kgYW5kIHNob3dzIGhpZ2hlci1mcmVxdWVuY3kgaGFybW9uaWNzIHdoZW4gXHUwMzk0cCBpcyB3aWRlXG4gIGNvbnN0IGsgPSAyNiArIHBhcmFtcy5wYXJ0aWNsZUVuZXJneSAqIDM0O1xuICBjb25zdCBvbWVnYSA9IDUuMiArIHBhcmFtcy5wYXJ0aWNsZUVuZXJneSAqIDQuNTtcbiAgY29uc3QgdEFtcCA9IE1hdGguc3FydCh0cmFuc21pc3Npb25Qcm9iKTtcbiAgY29uc3QgckFtcCA9IE1hdGguc3FydChNYXRoLm1heCgwLCAxIC0gdHJhbnNtaXNzaW9uUHJvYikpO1xuXG4gIC8vIFNlY29uZGFyeSBtb21lbnR1bS1zcHJlYWQgaGFybW9uaWMgd2hlbiBcdTAzOTR4IGlzIHBpbm5lZCB0aWdodFxuICBjb25zdCBzcHJlYWRNaXggPSBNYXRoLm1pbigwLjQyLCAoZGVsdGFQIC0gMS4wKSAqIDAuMDkpO1xuXG4gIGlmICh1IDwgYmFycmllckxlZnQpIHtcbiAgICBjb25zdCBpbmNpZGVudCA9XG4gICAgICBNYXRoLnNpbihrICogdSAtIG9tZWdhICogdGltZSkgKiAoMSAtIHNwcmVhZE1peCkgK1xuICAgICAgTWF0aC5zaW4oKGsgKiAxLjY1KSAqIHUgLSBvbWVnYSAqIDEuNDUgKiB0aW1lKSAqIHNwcmVhZE1peDtcbiAgICBjb25zdCByZWZsZWN0ZWQgPSByQW1wICogMC41NSAqIE1hdGguc2luKC1rICogdSAtIG9tZWdhICogdGltZSArIDEuMSk7XG4gICAgY29uc3QgdmFsID0gKGluY2lkZW50ICsgcmVmbGVjdGVkKSAqIDAuNzI7XG4gICAgY29uc3QgZW52ID0gTWF0aC5taW4oMS4wLCAwLjcyICsgckFtcCAqIDAuMjUpO1xuICAgIHJldHVybiB7IHlOb3JtOiB2YWwsIGVudmVsb3BlOiBlbnYsIHJlZ2lvbjogJ2luY2lkZW50JyB9O1xuICB9XG5cbiAgaWYgKHUgPD0gYmFycmllclJpZ2h0KSB7XG4gICAgY29uc3QgZnJhYyA9ICh1IC0gYmFycmllckxlZnQpIC8gTWF0aC5tYXgoMC4wMDEsIGJhcnJpZXJSaWdodCAtIGJhcnJpZXJMZWZ0KTtcbiAgICAvLyBTbW9vdGggZXhwb25lbnRpYWwgZXZhbmVzY2VudCBkZWNheSBmcm9tIGluY2lkZW50IGFtcGxpdHVkZSB0byB0dW5uZWxlZCBhbXBsaXR1ZGVcbiAgICBjb25zdCBzdGFydEFtcCA9IDAuNzU7XG4gICAgY29uc3QgZW5kQW1wID0gTWF0aC5tYXgoMC4xLCB0QW1wICogMC44NSk7XG4gICAgY29uc3QgZGVjYXlSYXRlID0gTWF0aC5sb2coc3RhcnRBbXAgLyBlbmRBbXApO1xuICAgIGNvbnN0IGVudiA9IHN0YXJ0QW1wICogTWF0aC5leHAoLWRlY2F5UmF0ZSAqIGZyYWMpO1xuICAgIGNvbnN0IHBoYXNlID0gayAqIGJhcnJpZXJMZWZ0IC0gb21lZ2EgKiB0aW1lICsgZnJhYyAqIDEuNDtcbiAgICBjb25zdCB2YWwgPSBlbnYgKiBNYXRoLnNpbihwaGFzZSk7XG4gICAgcmV0dXJuIHsgeU5vcm06IHZhbCwgZW52ZWxvcGU6IGVudiwgcmVnaW9uOiAnYmFycmllcicgfTtcbiAgfVxuXG4gIC8vIFR1bm5lbGVkIHJlZ2lvbiAodSA+IGJhcnJpZXJSaWdodClcbiAgY29uc3QgbG9jYWxVID0gdSAtIGJhcnJpZXJSaWdodDtcbiAgY29uc3Qgd2F2ZSA9XG4gICAgTWF0aC5zaW4oayAqIGxvY2FsVSAtIG9tZWdhICogdGltZSArIDAuNikgKiAoMSAtIHNwcmVhZE1peCAqIDAuNSkgK1xuICAgIE1hdGguc2luKGsgKiAxLjUgKiBsb2NhbFUgLSBvbWVnYSAqIDEuMyAqIHRpbWUpICogKHNwcmVhZE1peCAqIDAuNSk7XG4gIGNvbnN0IGVudiA9IE1hdGgubWF4KDAuMDgsIHRBbXAgKiAwLjg4KTtcbiAgcmV0dXJuIHsgeU5vcm06IHdhdmUgKiBlbnYsIGVudmVsb3BlOiBlbnYsIHJlZ2lvbjogJ3R1bm5lbGVkJyB9O1xufVxuIiwgImltcG9ydCB7IENvbmNlcHRJZCwgTGFiTW9kZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBUdXRvcmlhbFN0ZXBEZWYge1xuICBpZDogbnVtYmVyO1xuICB0aXRsZTogc3RyaW5nO1xuICBib2R5RGVza3RvcDogc3RyaW5nO1xuICBib2R5VG91Y2g6IHN0cmluZztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBDb25jZXB0RXhwbGFuYXRpb24ge1xuICBpZDogQ29uY2VwdElkO1xuICBraWNrZXI6IHN0cmluZztcbiAgdGl0bGU6IHN0cmluZztcbiAgYm9keTogc3RyaW5nO1xuICByZWFsV29ybGQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHbG9zc2FyeUVudHJ5IHtcbiAgdGVybTogc3RyaW5nO1xuICBwbGFpbjogc3RyaW5nO1xuICBleGFtcGxlOiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwRGVmW10gPSBbXG4gIHtcbiAgICBpZDogMCxcbiAgICB0aXRsZTogJ0xhdW5jaCBhIFF1YW50dW0gV2F2ZSBQYWNrZXQnLFxuICAgIGJvZHlEZXNrdG9wOiAnQ2xpY2sgXCJMYXVuY2ggV2F2ZVwiIChvciBwcmVzcyBTcGFjZSkgdG8gZmlyZSBhIGdsb3dpbmcgcHJvdG9uIHByb2JhYmlsaXR5IHdhdmUgYXQgdGhlIGVuZXJneSBiYXJyaWVyLicsXG4gICAgYm9keVRvdWNoOiAnVGFwIFwiTGF1bmNoIFdhdmVcIiB0byBmaXJlIGEgZ2xvd2luZyBwcm90b24gcHJvYmFiaWxpdHkgd2F2ZSBhdCB0aGUgZW5lcmd5IGJhcnJpZXIuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAxLFxuICAgIHRpdGxlOiAnVHVuZSB0aGUgQmFycmllciAmIEVuZXJneScsXG4gICAgYm9keURlc2t0b3A6ICdEcmFnIEJhcnJpZXIgVGhpY2tuZXNzIG5hcnJvd2VyIG9yIHJhaXNlIFBhcnRpY2xlIEVuZXJneSB1bnRpbCBUdW5uZWwgUHJvYiByaXNlcyBhYm92ZSAzMCUuJyxcbiAgICBib2R5VG91Y2g6ICdTbGlkZSBCYXJyaWVyIFRoaWNrbmVzcyBuYXJyb3dlciBvciByYWlzZSBQYXJ0aWNsZSBFbmVyZ3kgdW50aWwgVHVubmVsIFByb2IgcmlzZXMgYWJvdmUgMzAlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ1VzZSBIZWlzZW5iZXJnIFVuY2VydGFpbnR5IChcdTAzOTR4KScsXG4gICAgYm9keURlc2t0b3A6ICdTbGlkZSBQb3NpdGlvbiBQaW4gKFx1MDM5NHgpIGxlZnQgdG8gc3F1ZWV6ZSB0aGUgd2F2ZSBwYWNrZXQuIFRpZ2h0ZXIgcG9zaXRpb24gc3ByZWFkcyBtb21lbnR1bSAoXHUwMzk0cCkgd2lkZSwgaGVscGluZyBpdCBsZWFrIHRocm91Z2ghJyxcbiAgICBib2R5VG91Y2g6ICdTbGlkZSBQb3NpdGlvbiBQaW4gKFx1MDM5NHgpIGxlZnQgdG8gc3F1ZWV6ZSB0aGUgd2F2ZSBwYWNrZXQgYW5kIHNwcmVhZCBpdHMgbW9tZW50dW0gKFx1MDM5NHApIHdpZGUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIHRpdGxlOiAnQ29udGFpbiBhIFRoZXJtYWwgU3VyZ2UnLFxuICAgIGJvZHlEZXNrdG9wOiAnRnVzaW9uIGhlYXRzIHRoZSBjaGFtYmVyISBNb3ZlIHlvdXIgbW91c2Ugb3IgV0FTRC9BcnJvdyBrZXlzIHRvIHN3ZWVwIHRoZSBjeWFuIE1hZ25ldGljIFJpbmcgb3ZlciBzdHJheSBwbGFzbWEgcGFja2V0cy4nLFxuICAgIGJvZHlUb3VjaDogJ0Z1c2lvbiBoZWF0cyB0aGUgY2hhbWJlciEgRHJhZyBhbnl3aGVyZSBpbiB0aGUgY2hhbWJlciB0byBzd2VlcCB0aGUgY3lhbiBNYWduZXRpYyBSaW5nIG92ZXIgc3RyYXkgcGxhc21hIHBhY2tldHMuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX0VYUExBTkFUSU9OUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdEV4cGxhbmF0aW9uPiA9IHtcbiAgaGVpc2VuYmVyZzoge1xuICAgIGlkOiAnaGVpc2VuYmVyZycsXG4gICAga2lja2VyOiAnSGVpc2VuYmVyZyBVbmNlcnRhaW50eSBQcmluY2lwbGUnLFxuICAgIHRpdGxlOiAnUGluIFBvc2l0aW9uIChcdTAzOTR4KSwgU3ByZWFkIE1vbWVudHVtIChcdTAzOTRwKScsXG4gICAgYm9keTogJ0luIHF1YW50dW0gcGh5c2ljcywgeW91IGNhbm5vdCBrbm93IGEgcGFydGljbGVcdTIwMTlzIGV4YWN0IHBvc2l0aW9uIGFuZCBleGFjdCBtb21lbnR1bSBhdCB0aGUgc2FtZSB0aW1lIChcdTAzOTR4IFx1MDBCNyBcdTAzOTRwIFx1MjI2NSBcdTAxMjcvMikuIFdoZW4geW91IHNxdWVlemUgYSB3YXZlIHBhY2tldCBpbnRvIGEgdGlueSBzcG90LCBpdHMgbW9tZW50dW0gc3ByZWFkcyBvdXRcdTIwMTRnaXZpbmcgcGFydCBvZiB0aGUgd2F2ZSBlbm91Z2ggcHVuY2ggdG8gc2xpcCBwYXN0IHRoZSBiYXJyaWVyIScsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBMaW5rOiBUaGlzIGlzblx1MjAxOXQgYSBmbGF3IGluIG91ciBydWxlcnNcdTIwMTRpdCBpcyBhIGZ1bmRhbWVudGFsIHJ1bGUgb2YgbmF0dXJlIHRoYXQga2VlcHMgYXRvbXMgZnJvbSBjb2xsYXBzaW5nIGFuZCBsZXRzIHF1YW50dW0gd2F2ZXMgZXhwbG9yZSBiZXlvbmQgc29saWQgd2FsbHMuJyxcbiAgfSxcbiAgdHVubmVsaW5nOiB7XG4gICAgaWQ6ICd0dW5uZWxpbmcnLFxuICAgIGtpY2tlcjogJ1F1YW50dW0gVHVubmVsaW5nIEFjaGlldmVkIScsXG4gICAgdGl0bGU6ICdXYXZlcyBMZWFrIFRocm91Z2ggU29saWQgQmFycmllcnMnLFxuICAgIGJvZHk6ICdFdmVuIHRob3VnaCB0aGUgcGFydGljbGUgaGFzIGxlc3MgZW5lcmd5IChFKSB0aGFuIHRoZSBiYXJyaWVyIHdhbGwgKFZcdTIwODApLCBpdHMgcHJvYmFiaWxpdHkgd2F2ZSBkZWNheXMgc21vb3RobHkgaW5zaWRlIHRoZSBiYXJyaWVyIGluc3RlYWQgb2YgZHJvcHBpbmcgdG8gemVyb1x1MjAxNGFuZCByZS1lbWVyZ2VzIG9uIHRoZSBmYXIgc2lkZSEnLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgTGluazogRXZlcnkgc29saWQtc3RhdGUgZmxhc2ggbWVtb3J5IGRyaXZlIChTU0QgYW5kIHBob25lIHN0b3JhZ2UpIHRyYXBzIGFuZCBtb3ZlcyBlbGVjdHJvbnMgdGhyb3VnaCBtaWNyb3Njb3BpYyBpbnN1bGF0aW5nIHdhbGxzIHVzaW5nIHF1YW50dW0gdHVubmVsaW5nLicsXG4gIH0sXG4gIGZ1c2lvbjoge1xuICAgIGlkOiAnZnVzaW9uJyxcbiAgICBraWNrZXI6ICdTdGVsbGFyIENvcmUgQXN0cm9waHlzaWNzJyxcbiAgICB0aXRsZTogJ1doeSB0aGUgU3VuIFNoaW5lcyEnLFxuICAgIGJvZHk6ICdJbnNpZGUgdGhlIFN1biwgcHJvdG9ucyByZXBlbCBlYWNoIG90aGVyIGxpa2Ugc3Ryb25nIG1hZ25ldHNcdTIwMTRjcmVhdGluZyBhIGh1Z2UgZW5lcmd5IGJhcnJpZXIuIFRoZSBTdW5cdTIwMTlzIGNvcmUgYWN0dWFsbHkgaXNuXHUyMDE5dCBob3QgZW5vdWdoIGZvciBwcm90b25zIHRvIGNsaW1iIG92ZXIgdGhhdCB3YWxsIGNsYXNzaWNhbGx5LiBJbnN0ZWFkLCB0aGV5IHR1bm5lbCBzdHJhaWdodCB0aHJvdWdoIGl0IGFuZCBmdXNlIGludG8gaGVsaXVtLCByZWxlYXNpbmcgc3VubGlnaHQhJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIExpbms6IFdpdGhvdXQgcXVhbnR1bSB0dW5uZWxpbmcsIG91ciBTdW4gd291bGQgbmV2ZXIgaGF2ZSBpZ25pdGVkLCBhbmQgRWFydGggd291bGQgaGF2ZSBubyBzdW5saWdodCBvciB3YXJtdGguJyxcbiAgfSxcbiAgdGhlcm1hbF9zdXJnZToge1xuICAgIGlkOiAndGhlcm1hbF9zdXJnZScsXG4gICAga2lja2VyOiAnQ2hhbWJlciBBbGVydDogVGhlcm1hbCBTdXJnZScsXG4gICAgdGl0bGU6ICdTd2VlcCB0aGUgTWFnbmV0aWMgQ29udGFpbm1lbnQgRmllbGQnLFxuICAgIGJvZHk6ICdSYXBpZCBxdWFudHVtIGZ1c2lvbiByZWxlYXNlcyBpbnRlbnNlIGhlYXQgYW5kIHN0cmF5IHBsYXNtYSBwYWNrZXRzLiBJZiBsZWZ0IHVuY29sbGVjdGVkLCB0aGV5IHN0cmFpbiB0aGUgY2hhbWJlciB3YWxscyBhbmQgZHJhaW4geW91ciBDb250YWlubWVudCBNZXRlci4nLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgTGluazogUmVhbCBmdXNpb24gcmVhY3RvcnMgKGxpa2UgdG9rYW1ha3MpIHVzZSBwb3dlcmZ1bCBzdXBlcmNvbmR1Y3RpbmcgbWFnbmV0aWMgZmllbGRzIHRvIHN0ZWVyIGhvdCBwbGFzbWEgc2FmZWx5IGF3YXkgZnJvbSB0aGUgcmVhY3RvciB3YWxscy4nLFxuICB9LFxuICBtaWNyb2NoaXBfc3RtOiB7XG4gICAgaWQ6ICdtaWNyb2NoaXBfc3RtJyxcbiAgICBraWNrZXI6ICdVbmxvY2tlZDogTmFuby1FbmdpbmVlcmluZyBMYWInLFxuICAgIHRpdGxlOiAnU2Nhbm5pbmcgVHVubmVsaW5nIE1pY3Jvc2NvcGUgJiBNaWNyb2NoaXBzJyxcbiAgICBib2R5OiAnV2VsY29tZSB0byB0aGUgTWljcm9jaGlwICYgU1RNIENoYW1iZXIhIEhlcmUsIGVsZWN0cm9ucyB0dW5uZWwgYWNyb3NzIGEgbmFub21ldGVyIHZhY3V1bSBnYXAgYmV0d2VlbiBhIHNoYXJwIG1ldGFsIHRpcCBhbmQgYSBzaWxpY29uIHN1cmZhY2UuIEV2ZW4gYSB0aW55IGNoYW5nZSBpbiBnYXAgdGhpY2tuZXNzIGNoYW5nZXMgdGhlIHR1bm5lbGluZyBjdXJyZW50IGRyYW1hdGljYWxseSEnLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgTGluazogRW5naW5lZXJzIHVzZSBTY2FubmluZyBUdW5uZWxpbmcgTWljcm9zY29wZXMgKFNUTXMpIHRvIGltYWdlIGluZGl2aWR1YWwgYXRvbXNcdTIwMTRhbmQgbXVzdCBjYXJlZnVsbHkgY29udHJvbCB0dW5uZWxpbmcgaW4gbW9kZXJuIHNtYXJ0cGhvbmUgY2hpcHMgc28gZWxlY3Ryb25zIGRvblx1MjAxOXQgbGVhayBiZXR3ZWVuIHRpbnkgdHJhbnNpc3RvcnMuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9FTlRSSUVTOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnUXVhbnR1bSBUdW5uZWxpbmcnLFxuICAgIHBsYWluOiAnV2hlbiBhIHRpbnkgcGFydGljbGUgcGFzc2VzIHN0cmFpZ2h0IHRocm91Z2ggYW4gZW5lcmd5IGJhcnJpZXIgaXQgZG9lc25cdTIwMTl0IGhhdmUgZW5vdWdoIGVuZXJneSB0byBjbGltYiBvdmVyXHUyMDE0bGlrZSBhIGdob3N0IHdhbGtpbmcgdGhyb3VnaCBhIHdhbGwuJyxcbiAgICBleGFtcGxlOiAnUG93ZXJzIG51Y2xlYXIgZnVzaW9uIGluIHRoZSBTdW4gYW5kIHN0b3JlcyBiaXRzIGluIHNtYXJ0cGhvbmUgZmxhc2ggbWVtb3J5LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnSGVpc2VuYmVyZyBVbmNlcnRhaW50eSAoXHUwMzk0eCBcdTAwQjcgXHUwMzk0cCBcdTIyNjUgXHUwMTI3LzIpJyxcbiAgICBwbGFpbjogJ0EgcnVsZSBvZiBuYXR1cmUgc2F5aW5nIHRoZSBtb3JlIHRpZ2h0bHkgeW91IHBpbiBkb3duIFdIRVJFIGEgcGFydGljbGUgaXMgKFx1MDM5NHgpLCB0aGUgd2lkZXIgYW5kIGxlc3MgY2VydGFpbiBpdHMgU1BFRUQvTU9NRU5UVU0gKFx1MDM5NHApIGJlY29tZXMuJyxcbiAgICBleGFtcGxlOiAnU3F1ZWV6aW5nIGEgd2F2ZSBwYWNrZXQgY3JlYXRlcyBoaWdoLW1vbWVudHVtIHJpcHBsZXMgdGhhdCBib29zdCB0dW5uZWxpbmcuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdXYXZlIEZ1bmN0aW9uIChcdTAzQzgpJyxcbiAgICBwbGFpbjogJ0EgZ2xvd2luZyByaXBwbGUgdGhhdCBkZXNjcmliZXMgd2hlcmUgYSBxdWFudHVtIHBhcnRpY2xlIGlzIGxpa2VseSB0byBiZSBmb3VuZC4gVGFsbGVyIHdhdmVzIG1lYW4gYSBoaWdoZXIgY2hhbmNlIG9mIGZpbmRpbmcgdGhlIHBhcnRpY2xlIHRoZXJlLicsXG4gICAgZXhhbXBsZTogJ09uIHRoZSBvc2NpbGxvc2NvcGUsIHRoZSBicmlnaHQgd2F2ZSBzaG93cyB0aGUgcGFydGljbGVcdTIwMTlzIHByb2JhYmlsaXR5IGNsb3VkLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRW5lcmd5IEJhcnJpZXIgKFZcdTIwODApJyxcbiAgICBwbGFpbjogJ0FuIGludmlzaWJsZSBmb3JjZSB3YWxsXHUyMDE0bGlrZSB0aGUgZWxlY3RyaWMgcHVzaCBiZXR3ZWVuIHR3byBwb3NpdGl2ZWx5IGNoYXJnZWQgcHJvdG9ucywgb3IgYW4gaW5zdWxhdGluZyBsYXllciBpbnNpZGUgYSBtaWNyb2NoaXAuJyxcbiAgICBleGFtcGxlOiAnTmFycm93aW5nIHRoZSBiYXJyaWVyIG1ha2VzIHR1bm5lbGluZyBleHBvbmVudGlhbGx5IG1vcmUgbGlrZWx5LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRXZhbmVzY2VudCBEZWNheScsXG4gICAgcGxhaW46ICdUaGUgcmFwaWQgc2hyaW5raW5nIG9mIGEgcHJvYmFiaWxpdHkgd2F2ZSBpbnNpZGUgYSBjbGFzc2ljYWxseSBmb3JiaWRkZW4gYmFycmllci4gSWYgdGhlIHdhbGwgaXMgdGhpbiBlbm91Z2gsIHRoZSB3YXZlIHN1cnZpdmVzIHRvIHJlYWNoIHRoZSBvdGhlciBzaWRlLicsXG4gICAgZXhhbXBsZTogJ1NlZW4gYXMgdGhlIG1hZ2VudGEgZmFkaW5nIGN1cnZlIHJpZ2h0IGluc2lkZSB0aGUgYmFycmllciB3YWxsLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnUHJvdG9uLVByb3RvbiBGdXNpb24nLFxuICAgIHBsYWluOiAnV2hlbiB0d28gaHlkcm9nZW4gbnVjbGVpIChwcm90b25zKSB0dW5uZWwgcGFzdCB0aGVpciBlbGVjdHJpYyByZXB1bHNpb24gYW5kIGxvY2sgdG9nZXRoZXIsIHJlbGVhc2luZyBodWdlIGFtb3VudHMgb2YgY2xlYW4gc3RlbGxhciBlbmVyZ3kuJyxcbiAgICBleGFtcGxlOiAnVGhpcyBleGFjdCByZWFjdGlvbiBwb3dlcnMgb3VyIFN1biBmb3IgYmlsbGlvbnMgb2YgeWVhcnMuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdNYWduZXRpYyBDb250YWlubWVudCcsXG4gICAgcGxhaW46ICdTaGFwZWQgbWFnbmV0aWMgZmllbGRzIHRoYXQgZ3VpZGUgYW5kIHRyYXAgZWxlY3RyaWNhbGx5IGNoYXJnZWQgcGxhc21hIHNvIHN1cGVyLWhvdCBlbmVyZ3kgZG9lc25cdTIwMTl0IGRhbWFnZSBjaGFtYmVyIHdhbGxzLicsXG4gICAgZXhhbXBsZTogJ1VzZWQgaW4gZXhwZXJpbWVudGFsIGZ1c2lvbiByZWFjdG9ycyBvbiBFYXJ0aCB0byBrZWVwIHBsYXNtYSBzdGFibGUuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdTY2FubmluZyBUdW5uZWxpbmcgTWljcm9zY29wZSAoU1RNKScsXG4gICAgcGxhaW46ICdBIHN1cGVyLXByZWNpc2UgbmFuby1zZW5zb3IgdGhhdCBtZWFzdXJlcyBlbGVjdHJvbnMgdHVubmVsaW5nIGFjcm9zcyBhbiBhdG9tLXNpemVkIGdhcCB0byBtYXAgaW5kaXZpZHVhbCBhdG9tcyBvbiBhIHN1cmZhY2UuJyxcbiAgICBleGFtcGxlOiAnTGV0cyBzY2llbnRpc3RzIGxpdGVyYWxseSBzZWUgYW5kIG1vdmUgc2luZ2xlIGF0b21zIG9uIHNpbGljb24gd2FmZXJzLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgTU9ERV9DT05GSUc6IFJlY29yZDxcbiAgTGFiTW9kZSxcbiAge1xuICAgIG5hbWU6IHN0cmluZztcbiAgICBzaG9ydEJhZGdlOiBzdHJpbmc7XG4gICAgb3V0cHV0TGFiZWw6IHN0cmluZztcbiAgICB0aGlja25lc3NVbml0OiBzdHJpbmc7XG4gICAgdGhpY2tuZXNzU2NhbGU6IG51bWJlcjtcbiAgICBwYXJ0aWNsZUxhYmVsOiBzdHJpbmc7XG4gICAgdGFyZ2V0TGFiZWw6IHN0cmluZztcbiAgICBvdXRwdXRQZXJUdW5uZWw6IG51bWJlcjtcbiAgfVxuPiA9IHtcbiAgc3RlbGxhcjoge1xuICAgIG5hbWU6ICdTdGVsbGFyIENvcmUgQ2hhbWJlcicsXG4gICAgc2hvcnRCYWRnZTogJ1NURUxMQVIgQ09SRScsXG4gICAgb3V0cHV0TGFiZWw6ICdGdXNpb24nLFxuICAgIHRoaWNrbmVzc1VuaXQ6ICdmbScsXG4gICAgdGhpY2tuZXNzU2NhbGU6IDUuMCxcbiAgICBwYXJ0aWNsZUxhYmVsOiAnUHJvdG9uIFdhdmUnLFxuICAgIHRhcmdldExhYmVsOiAnRnVzaW9uIENvcmUnLFxuICAgIG91dHB1dFBlclR1bm5lbDogOC41LFxuICB9LFxuICBtaWNyb2NoaXA6IHtcbiAgICBuYW1lOiAnTWljcm9jaGlwICYgU1RNIExhYicsXG4gICAgc2hvcnRCYWRnZTogJ1NUTSAvIENISVAgTEFCJyxcbiAgICBvdXRwdXRMYWJlbDogJ1NUTSBTY2FuJyxcbiAgICB0aGlja25lc3NVbml0OiAnbm0nLFxuICAgIHRoaWNrbmVzc1NjYWxlOiAyLjAsXG4gICAgcGFydGljbGVMYWJlbDogJ0VsZWN0cm9uIFdhdmUnLFxuICAgIHRhcmdldExhYmVsOiAnU1RNIFByb2JlJyxcbiAgICBvdXRwdXRQZXJUdW5uZWw6IDcuNSxcbiAgfSxcbn07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IENvbmNlcHRJZCwgTGFiTW9kZSwgTGFiVGVsZW1ldHJ5LCBRdWFudHVtUGFyYW1zIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVFdmVudHMge1xuICAndWk6c3RhcnQnOiAoKSA9PiB2b2lkO1xuICAndWk6cGFyYW1zJzogKHBhcnRpYWw6IFBhcnRpYWw8UXVhbnR1bVBhcmFtcz4pID0+IHZvaWQ7XG4gICd1aTpsYXVuY2gnOiAoKSA9PiB2b2lkO1xuICAndWk6dG9nZ2xlLWF1dG8nOiAoKSA9PiB2b2lkO1xuICAndWk6c3dpdGNoLW1vZGUnOiAobW9kZTogTGFiTW9kZSkgPT4gdm9pZDtcbiAgJ3VpOnJlcGxheSc6ICgpID0+IHZvaWQ7XG4gICd1aTpwYXVzZS1tb2RhbCc6IChwYXVzZWQ6IGJvb2xlYW4pID0+IHZvaWQ7XG4gICd1aTpza2lwLXR1dG9yaWFsJzogKCkgPT4gdm9pZDtcbiAgJ3VpOnRvZ2dsZS1tdXRlJzogKCkgPT4gdm9pZDtcbiAgJ3NpbTp0ZWxlbWV0cnknOiAodGVsZW1ldHJ5OiBMYWJUZWxlbWV0cnkpID0+IHZvaWQ7XG4gICdzaW06Y29uY2VwdCc6IChjb25jZXB0SWQ6IENvbmNlcHRJZCkgPT4gdm9pZDtcbiAgJ3NpbTp2aWN0b3J5JzogKHRlbGVtZXRyeTogTGFiVGVsZW1ldHJ5KSA9PiB2b2lkO1xuICAnc2ltOmdhbWVvdmVyJzogKHRlbGVtZXRyeTogTGFiVGVsZW1ldHJ5KSA9PiB2b2lkO1xuICAnc2ltOm11dGUtY2hhbmdlZCc6IChtdXRlZDogYm9vbGVhbikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVFdmVudHMgPSBuZXcgRXZlbnRFbWl0dGVyPEdhbWVFdmVudHM+KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3F1YW50dW1fbGFiLm1wMycsXG4gIGxhdW5jaDogJ2Fzc2V0cy9hdWRpby9zZnhfbGF1bmNoLndhdicsXG4gIHR1bm5lbDogJ2Fzc2V0cy9hdWRpby9zZnhfdHVubmVsLndhdicsXG4gIGZ1c2lvbjogJ2Fzc2V0cy9hdWRpby9zZnhfZnVzaW9uLndhdicsXG4gIGFsYXJtOiAnYXNzZXRzL2F1ZGlvL3NmeF9hbGFybS53YXYnLFxuICBjb2xsZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb2xsZWN0LndhdicsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICB1bmxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VubG9jay53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdxdWFudHVtX2JhcnJpZXJfbGFiX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNTUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKFRSQUNLUyk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMywgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlTZngoXG4gICAga2V5OiAnbGF1bmNoJyB8ICd0dW5uZWwnIHwgJ2Z1c2lvbicgfCAnYWxhcm0nIHwgJ2NvbGxlY3QnIHwgJ2NsaWNrJyB8ICd1bmxvY2snLFxuICAgIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyOyBtaW5HYXBNcz86IG51bWJlciB9XG4gICk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQge1xuICBDT05DRVBUX0VYUExBTkFUSU9OUyxcbiAgR0xPU1NBUllfRU5UUklFUyxcbiAgTU9ERV9DT05GSUcsXG4gIFRVVE9SSUFMX1NURVBTLFxufSBmcm9tICcuLi9kYXRhL2VkdWNhdGlvbic7XG5pbXBvcnQgeyBnYW1lRXZlbnRzIH0gZnJvbSAnLi4vc3lzdGVtcy9ldmVudHMnO1xuaW1wb3J0IHsgQ29uY2VwdElkLCBMYWJNb2RlLCBMYWJUZWxlbWV0cnkgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHVpUm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgbW9kZVBpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbENvbnRhaW5tZW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiYXJDb250YWlubWVudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGFiZWxPdXRwdXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbE91dHB1dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFyT3V0cHV0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxTdHJhaW46IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJhclN0cmFpbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsUHJvYjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsU2NvcmU6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuTW9kZVN3aXRjaDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3Nhcnk6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHN1cmdlQmFubmVyOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHR1dG9yaWFsQ2FyZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0U3RlcFRhZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0VGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dEJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blR1dFNraXA6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc2xpZGVyQmFycmllcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBzbGlkZXJFbmVyZ3k6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVyRHg6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG91dEJhcnJpZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvdXRFbmVyZ3k6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvdXREeDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTGF1bmNoOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5BdXRvOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGNvbmNlcHRNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdEtpY2tlcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdFJlYWx3b3JsZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ29uY2VwdE9rOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db25jZXB0R2xvc3Nhcnk6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZW5kTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZEtpY2tlcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZEJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZFN0YXRzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5FbmRSZXBsYXk6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkVuZE5leHQ6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlEcmF3ZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3NhcnlDbG9zZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjdXJyZW50TW9kZTogTGFiTW9kZSA9ICdzdGVsbGFyJztcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLnJlcSgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMudWlSb290ID0gdGhpcy5yZXEoJ3VpLXJvb3QnKTtcbiAgICB0aGlzLmJ0blN0YXJ0ID0gdGhpcy5yZXEoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5tb2RlUGlsbCA9IHRoaXMucmVxKCdtb2RlLXBpbGwnKTtcbiAgICB0aGlzLnZhbENvbnRhaW5tZW50ID0gdGhpcy5yZXEoJ3ZhbC1jb250YWlubWVudCcpO1xuICAgIHRoaXMuYmFyQ29udGFpbm1lbnQgPSB0aGlzLnJlcSgnYmFyLWNvbnRhaW5tZW50Jyk7XG4gICAgdGhpcy5sYWJlbE91dHB1dCA9IHRoaXMucmVxKCdsYWJlbC1vdXRwdXQnKTtcbiAgICB0aGlzLnZhbE91dHB1dCA9IHRoaXMucmVxKCd2YWwtb3V0cHV0Jyk7XG4gICAgdGhpcy5iYXJPdXRwdXQgPSB0aGlzLnJlcSgnYmFyLW91dHB1dCcpO1xuICAgIHRoaXMudmFsU3RyYWluID0gdGhpcy5yZXEoJ3ZhbC1zdHJhaW4nKTtcbiAgICB0aGlzLmJhclN0cmFpbiA9IHRoaXMucmVxKCdiYXItc3RyYWluJyk7XG4gICAgdGhpcy52YWxQcm9iID0gdGhpcy5yZXEoJ3ZhbC1wcm9iJyk7XG4gICAgdGhpcy52YWxTY29yZSA9IHRoaXMucmVxKCd2YWwtc2NvcmUnKTtcblxuICAgIHRoaXMuYnRuTW9kZVN3aXRjaCA9IHRoaXMucmVxKCdidG4tbW9kZS1zd2l0Y2gnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkdsb3NzYXJ5ID0gdGhpcy5yZXEoJ2J0bi1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTXV0ZSA9IHRoaXMucmVxKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuc3VyZ2VCYW5uZXIgPSB0aGlzLnJlcSgnc3VyZ2UtYmFubmVyJyk7XG5cbiAgICB0aGlzLnR1dG9yaWFsQ2FyZCA9IHRoaXMucmVxKCd0dXRvcmlhbC1jYXJkJyk7XG4gICAgdGhpcy50dXRTdGVwVGFnID0gdGhpcy5yZXEoJ3R1dC1zdGVwLXRhZycpO1xuICAgIHRoaXMudHV0VGl0bGUgPSB0aGlzLnJlcSgndHV0LXRpdGxlJyk7XG4gICAgdGhpcy50dXRCb2R5ID0gdGhpcy5yZXEoJ3R1dC1ib2R5Jyk7XG4gICAgdGhpcy5idG5UdXRTa2lwID0gdGhpcy5yZXEoJ2J0bi10dXQtc2tpcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5zbGlkZXJCYXJyaWVyID0gdGhpcy5yZXEoJ3NsaWRlci1iYXJyaWVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnNsaWRlckVuZXJneSA9IHRoaXMucmVxKCdzbGlkZXItZW5lcmd5JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLnNsaWRlckR4ID0gdGhpcy5yZXEoJ3NsaWRlci1keCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy5yZWFkb3V0QmFycmllciA9IHRoaXMucmVxKCdyZWFkb3V0LWJhcnJpZXInKTtcbiAgICB0aGlzLnJlYWRvdXRFbmVyZ3kgPSB0aGlzLnJlcSgncmVhZG91dC1lbmVyZ3knKTtcbiAgICB0aGlzLnJlYWRvdXREeCA9IHRoaXMucmVxKCdyZWFkb3V0LWR4Jyk7XG4gICAgdGhpcy5idG5MYXVuY2ggPSB0aGlzLnJlcSgnYnRuLWxhdW5jaCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuQXV0byA9IHRoaXMucmVxKCdidG4tYXV0bycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5jb25jZXB0TW9kYWwgPSB0aGlzLnJlcSgnY29uY2VwdC1tb2RhbCcpO1xuICAgIHRoaXMuY29uY2VwdEtpY2tlciA9IHRoaXMucmVxKCdjb25jZXB0LWtpY2tlcicpO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlID0gdGhpcy5yZXEoJ2NvbmNlcHQtdGl0bGUnKTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5ID0gdGhpcy5yZXEoJ2NvbmNlcHQtYm9keScpO1xuICAgIHRoaXMuY29uY2VwdFJlYWx3b3JsZCA9IHRoaXMucmVxKCdjb25jZXB0LXJlYWx3b3JsZCcpO1xuICAgIHRoaXMuYnRuQ29uY2VwdE9rID0gdGhpcy5yZXEoJ2J0bi1jb25jZXB0LW9rJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5Db25jZXB0R2xvc3NhcnkgPSB0aGlzLnJlcSgnYnRuLWNvbmNlcHQtZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZW5kTW9kYWwgPSB0aGlzLnJlcSgnZW5kLW1vZGFsJyk7XG4gICAgdGhpcy5lbmRLaWNrZXIgPSB0aGlzLnJlcSgnZW5kLWtpY2tlcicpO1xuICAgIHRoaXMuZW5kVGl0bGUgPSB0aGlzLnJlcSgnZW5kLXRpdGxlJyk7XG4gICAgdGhpcy5lbmRCb2R5ID0gdGhpcy5yZXEoJ2VuZC1ib2R5Jyk7XG4gICAgdGhpcy5lbmRTdGF0cyA9IHRoaXMucmVxKCdlbmQtc3RhdHMnKTtcbiAgICB0aGlzLmJ0bkVuZFJlcGxheSA9IHRoaXMucmVxKCdidG4tZW5kLXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuRW5kTmV4dCA9IHRoaXMucmVxKCdidG4tZW5kLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZ2xvc3NhcnlEcmF3ZXIgPSB0aGlzLnJlcSgnZ2xvc3NhcnktZHJhd2VyJyk7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QgPSB0aGlzLnJlcSgnZ2xvc3NhcnktbGlzdCcpO1xuICAgIHRoaXMuYnRuR2xvc3NhcnlDbG9zZSA9IHRoaXMucmVxKCdidG4tZ2xvc3NhcnktY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZERvbSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXEoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgRE9NIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgcmV0dXJuIGVsO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBHTE9TU0FSWV9FTlRSSUVTKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7aXRlbS50ZXJtfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktcGxhaW5cIj4ke2l0ZW0ucGxhaW59PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1leGFtcGxlXCI+PHN0cm9uZz5JbiBSZWFsIExpZmU6PC9zdHJvbmc+ICR7aXRlbS5leGFtcGxlfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZERvbSgpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEFjdGlvbiA9ICgpID0+IHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmVuZE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpzdGFydCcpO1xuICAgIH07XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgc3RhcnRBY3Rpb24pO1xuXG4gICAgdGhpcy5zbGlkZXJCYXJyaWVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpwYXJhbXMnLCB7XG4gICAgICAgIGJhcnJpZXJUaGlja25lc3M6IE51bWJlcih0aGlzLnNsaWRlckJhcnJpZXIudmFsdWUpIC8gMTAwLFxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNsaWRlckVuZXJneS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndWk6cGFyYW1zJywge1xuICAgICAgICBwYXJ0aWNsZUVuZXJneTogTnVtYmVyKHRoaXMuc2xpZGVyRW5lcmd5LnZhbHVlKSAvIDEwMCxcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zbGlkZXJEeC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndWk6cGFyYW1zJywge1xuICAgICAgICBwb3NpdGlvbkRlbHRhWDogTnVtYmVyKHRoaXMuc2xpZGVyRHgudmFsdWUpIC8gMTAwLFxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkxhdW5jaC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndWk6bGF1bmNoJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkF1dG8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOnRvZ2dsZS1hdXRvJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blR1dFNraXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOnNraXAtdHV0b3JpYWwnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndWk6dG9nZ2xlLW11dGUnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTW9kZVN3aXRjaC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG5leHQ6IExhYk1vZGUgPSB0aGlzLmN1cnJlbnRNb2RlID09PSAnc3RlbGxhcicgPyAnbWljcm9jaGlwJyA6ICdzdGVsbGFyJztcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgndWk6c3dpdGNoLW1vZGUnLCBuZXh0KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLm9wZW5HbG9zc2FyeSgpKTtcbiAgICB0aGlzLmJ0bkdsb3NzYXJ5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlR2xvc3NhcnkoKSk7XG5cbiAgICB0aGlzLmJ0bkNvbmNlcHRPay5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpwYXVzZS1tb2RhbCcsIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdEdsb3NzYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5FbmRSZXBsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVuZE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd1aTpyZXBsYXknKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuRW5kTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW5kTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBjb25zdCBuZXh0OiBMYWJNb2RlID0gdGhpcy5jdXJyZW50TW9kZSA9PT0gJ3N0ZWxsYXInID8gJ21pY3JvY2hpcCcgOiAnc3RlbGxhcic7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOnN3aXRjaC1tb2RlJywgbmV4dCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgZ2FtZUV2ZW50cy5vbignc2ltOnRlbGVtZXRyeScsICh0KSA9PiB0aGlzLnJlbmRlclRlbGVtZXRyeSh0KSk7XG4gICAgZ2FtZUV2ZW50cy5vbignc2ltOmNvbmNlcHQnLCAoaWQpID0+IHRoaXMuc2hvd0NvbmNlcHQoaWQpKTtcbiAgICBnYW1lRXZlbnRzLm9uKCdzaW06dmljdG9yeScsICh0KSA9PiB0aGlzLnNob3dFbmRNb2RhbCh0cnVlLCB0KSk7XG4gICAgZ2FtZUV2ZW50cy5vbignc2ltOmdhbWVvdmVyJywgKHQpID0+IHRoaXMuc2hvd0VuZE1vZGFsKGZhbHNlLCB0KSk7XG4gICAgZ2FtZUV2ZW50cy5vbignc2ltOm11dGUtY2hhbmdlZCcsIChtdXRlZCkgPT4ge1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU0ZYOiBPRkYnIDogJ1NGWDogT04nO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5nbG9zc2FyeURyYXdlci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOnBhdXNlLW1vZGFsJywgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeURyYXdlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOnBhdXNlLW1vZGFsJywgZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93Q29uY2VwdChpZDogQ29uY2VwdElkKTogdm9pZCB7XG4gICAgY29uc3QgaW5mbyA9IENPTkNFUFRfRVhQTEFOQVRJT05TW2lkXTtcbiAgICBpZiAoIWluZm8pIHJldHVybjtcbiAgICB0aGlzLmNvbmNlcHRLaWNrZXIudGV4dENvbnRlbnQgPSBpbmZvLmtpY2tlcjtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGluZm8udGl0bGU7XG4gICAgdGhpcy5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IGluZm8uYm9keTtcbiAgICB0aGlzLmNvbmNlcHRSZWFsd29ybGQudGV4dENvbnRlbnQgPSBpbmZvLnJlYWxXb3JsZDtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3VpOnBhdXNlLW1vZGFsJywgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dFbmRNb2RhbCh2aWN0b3J5OiBib29sZWFuLCB0OiBMYWJUZWxlbWV0cnkpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVuZE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgaWYgKHZpY3RvcnkpIHtcbiAgICAgIGlmICh0Lm1vZGUgPT09ICdzdGVsbGFyJykge1xuICAgICAgICB0aGlzLmVuZEtpY2tlci50ZXh0Q29udGVudCA9ICdTdGVsbGFyIENvcmUgU3RhYmlsaXplZCEnO1xuICAgICAgICB0aGlzLmVuZFRpdGxlLnRleHRDb250ZW50ID0gJ1RoZSBTdW4gU2hpbmVzIEJyaWdodCEnO1xuICAgICAgICB0aGlzLmVuZEJvZHkudGV4dENvbnRlbnQgPVxuICAgICAgICAgICdZb3UgaGFybmVzc2VkIEhlaXNlbmJlcmcgVW5jZXJ0YWludHkgYW5kIFF1YW50dW0gVHVubmVsaW5nIHRvIHN1c3RhaW4gcHJvdG9uLXByb3RvbiBmdXNpb24gd2hpbGUgY29udGFpbmluZyBldmVyeSB0aGVybWFsIHN1cmdlISc7XG4gICAgICAgIHRoaXMuYnRuRW5kTmV4dC50ZXh0Q29udGVudCA9ICdFbnRlciBNaWNyb2NoaXAgLyBTVE0gTGFiJztcbiAgICAgICAgdGhpcy5idG5FbmROZXh0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5lbmRLaWNrZXIudGV4dENvbnRlbnQgPSAnUXVhbnR1bSBFbmdpbmVlcmluZyBNYXN0ZXJ5ISc7XG4gICAgICAgIHRoaXMuZW5kVGl0bGUudGV4dENvbnRlbnQgPSAnU1RNIEF0b21pYyBTY2FuIENvbXBsZXRlISc7XG4gICAgICAgIHRoaXMuZW5kQm9keS50ZXh0Q29udGVudCA9XG4gICAgICAgICAgJ1lvdSBwcmVjaXNlbHkgdHVuZWQgbmFub21ldGVyIGVsZWN0cm9uIHR1bm5lbGluZyBjdXJyZW50cyBhY3Jvc3MgdGhlIG1pY3JvY2hpcCBiYXJyaWVyXHUyMDE0anVzdCBsaWtlIHJlYWwgU2Nhbm5pbmcgVHVubmVsaW5nIE1pY3Jvc2NvcGVzIGFuZCBmbGFzaC1tZW1vcnkgZW5naW5lZXJzISc7XG4gICAgICAgIHRoaXMuYnRuRW5kTmV4dC50ZXh0Q29udGVudCA9ICdSZXR1cm4gdG8gU3RlbGxhciBDb3JlJztcbiAgICAgICAgdGhpcy5idG5FbmROZXh0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVuZEtpY2tlci50ZXh0Q29udGVudCA9ICdNYWduZXRpYyBDb250YWlubWVudCBCcmVhY2gnO1xuICAgICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9ICdDaGFtYmVyIE92ZXJoZWF0ZWQhJztcbiAgICAgIHRoaXMuZW5kQm9keS50ZXh0Q29udGVudCA9XG4gICAgICAgICdTdHJheSBwbGFzbWEgcGFja2V0cyBkcmFpbmVkIHRoZSBjb250YWlubWVudCBmaWVsZCB0byB6ZXJvLiBTd2VlcCB0aGUgY3lhbiBNYWduZXRpYyBSaW5nIG92ZXIgZ2xvd2luZyBzdHJheSBvcmJzIGR1cmluZyB0aGVybWFsIHN1cmdlcyB0byBzdGFiaWxpemUgdGhlIGNvcmUhJztcbiAgICAgIHRoaXMuYnRuRW5kTmV4dC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICB0aGlzLmVuZFN0YXRzLnRleHRDb250ZW50ID0gYFNjb3JlOiAke3Quc2NvcmV9ICB8ICBUdW5uZWxlZCBXYXZlczogJHt0LnR1bm5lbGVkQ291bnR9ICB8ICBTdHJheSBQYWNrZXRzIENvbnRhaW5lZDogJHt0LnBhY2tldHNDb2xsZWN0ZWR9YDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGVsZW1ldHJ5KHQ6IExhYlRlbGVtZXRyeSk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudE1vZGUgPSB0Lm1vZGU7XG5cbiAgICBpZiAodC5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCBjZmcgPSBNT0RFX0NPTkZJR1t0Lm1vZGVdO1xuICAgIHRoaXMubW9kZVBpbGwudGV4dENvbnRlbnQgPSBjZmcuc2hvcnRCYWRnZTtcbiAgICB0aGlzLm1vZGVQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ21pY3JvY2hpcCcsIHQubW9kZSA9PT0gJ21pY3JvY2hpcCcpO1xuXG4gICAgdGhpcy52YWxDb250YWlubWVudC50ZXh0Q29udGVudCA9IGAke3QuY29udGFpbm1lbnR9JWA7XG4gICAgdGhpcy5iYXJDb250YWlubWVudC5zdHlsZS53aWR0aCA9IGAke3QuY29udGFpbm1lbnR9JWA7XG4gICAgdGhpcy5iYXJDb250YWlubWVudC5jbGFzc0xpc3QudG9nZ2xlKCdsb3cnLCB0LmNvbnRhaW5tZW50IDwgMzUpO1xuXG4gICAgdGhpcy5sYWJlbE91dHB1dC50ZXh0Q29udGVudCA9IGNmZy5vdXRwdXRMYWJlbDtcbiAgICB0aGlzLnZhbE91dHB1dC50ZXh0Q29udGVudCA9IGAke3Qub3V0cHV0fSVgO1xuICAgIHRoaXMuYmFyT3V0cHV0LnN0eWxlLndpZHRoID0gYCR7dC5vdXRwdXR9JWA7XG4gICAgdGhpcy5iYXJPdXRwdXQuY2xhc3NMaXN0LnRvZ2dsZSgnbWljcm9jaGlwJywgdC5tb2RlID09PSAnbWljcm9jaGlwJyk7XG5cbiAgICB0aGlzLnZhbFN0cmFpbi50ZXh0Q29udGVudCA9IGAke3Quc3RyYWlufSVgO1xuICAgIHRoaXMuYmFyU3RyYWluLnN0eWxlLndpZHRoID0gYCR7dC5zdHJhaW59JWA7XG5cbiAgICB0aGlzLnZhbFByb2IudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHQudHVubmVsUHJvYmFiaWxpdHkgKiAxMDApfSVgO1xuICAgIHRoaXMudmFsU2NvcmUudGV4dENvbnRlbnQgPSBgJHt0LnNjb3JlfWA7XG5cbiAgICB0aGlzLmJ0bkF1dG8udGV4dENvbnRlbnQgPSB0LmF1dG9QdWxzZSA/ICdBdXRvOiBPTicgOiAnQXV0bzogT0ZGJztcbiAgICB0aGlzLmJ0bkF1dG8uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdC5hdXRvUHVsc2UpO1xuXG4gICAgaWYgKHQubWljcm9jaGlwVW5sb2NrZWQpIHtcbiAgICAgIHRoaXMuYnRuTW9kZVN3aXRjaC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuTW9kZVN3aXRjaC50ZXh0Q29udGVudCA9IHQubW9kZSA9PT0gJ3N0ZWxsYXInID8gJ1NUTSBMYWInIDogJ1N0ZWxsYXIgQ29yZSc7XG4gICAgfVxuXG4gICAgLy8gU3luYyBzbGlkZXIgdmFsdWVzICYgcmVhZG91dHMgZnJvbSBzaW11bGF0aW9uIHBhcmFtc1xuICAgIGNvbnN0IEwgPSB0LnBhcmFtcy5iYXJyaWVyVGhpY2tuZXNzO1xuICAgIGNvbnN0IEUgPSB0LnBhcmFtcy5wYXJ0aWNsZUVuZXJneTtcbiAgICBjb25zdCBkeCA9IHQucGFyYW1zLnBvc2l0aW9uRGVsdGFYO1xuICAgIHRoaXMuc2xpZGVyQmFycmllci52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKEwgKiAxMDApKTtcbiAgICB0aGlzLnNsaWRlckVuZXJneS52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKEUgKiAxMDApKTtcbiAgICB0aGlzLnNsaWRlckR4LnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoZHggKiAxMDApKTtcbiAgICB0aGlzLnJlYWRvdXRCYXJyaWVyLnRleHRDb250ZW50ID0gYCR7KEwgKiBjZmcudGhpY2tuZXNzU2NhbGUpLnRvRml4ZWQoMil9ICR7Y2ZnLnRoaWNrbmVzc1VuaXR9YDtcbiAgICB0aGlzLnJlYWRvdXRFbmVyZ3kudGV4dENvbnRlbnQgPSBgJHtFLnRvRml4ZWQoMil9IFZcdTIwODBgO1xuICAgIHRoaXMucmVhZG91dER4LnRleHRDb250ZW50ID0gYFx1MDM5NHggJHtkeC50b0ZpeGVkKDIpfSBcdTIxOTIgXHUwMzk0cCAke3QubW9tZW50dW1TcHJlYWQudG9GaXhlZCgxKX1gO1xuXG4gICAgLy8gVGhlcm1hbCBzdXJnZSBiYW5uZXJcbiAgICB0aGlzLnN1cmdlQmFubmVyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICF0LnN1cmdlQWN0aXZlKTtcblxuICAgIC8vIFR1dG9yaWFsIGNhcmRcbiAgICBpZiAodC50dXRvcmlhbFN0ZXAgPj0gMCAmJiB0LnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCAmJiB0LnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdC50dXRvcmlhbFN0ZXBdO1xuICAgICAgdGhpcy50dXRTdGVwVGFnLnRleHRDb250ZW50ID0gYEludGVyYWN0aXZlIEd1aWRlIFx1MjAyMiBTdGVwICR7dC50dXRvcmlhbFN0ZXAgKyAxfSBvZiAke1RVVE9SSUFMX1NURVBTLmxlbmd0aH1gO1xuICAgICAgdGhpcy50dXRUaXRsZS50ZXh0Q29udGVudCA9IHN0ZXAudGl0bGU7XG4gICAgICB0aGlzLnR1dEJvZHkudGV4dENvbnRlbnQgPSB0aGlzLmlzQ29hcnNlUG9pbnRlciA/IHN0ZXAuYm9keVRvdWNoIDogc3RlcC5ib2R5RGVza3RvcDtcbiAgICAgIHRoaXMudHV0b3JpYWxDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQ2FyZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcsUUFBUTtBQUUzRCxlQUFPO0FBQUEsTUFDVDtBQVNBLGVBQVMsV0FBVyxTQUFTLEtBQUs7QUFDaEMsWUFBSSxFQUFFLFFBQVEsaUJBQWlCLEVBQUcsU0FBUSxVQUFVLElBQUksT0FBTztBQUFBLFlBQzFELFFBQU8sUUFBUSxRQUFRLEdBQUc7QUFBQSxNQUNqQztBQVNBLGVBQVNBLGdCQUFlO0FBQ3RCLGFBQUssVUFBVSxJQUFJLE9BQU87QUFDMUIsYUFBSyxlQUFlO0FBQUEsTUFDdEI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsYUFBYSxTQUFTLGFBQWE7QUFDeEQsWUFBSSxRQUFRLENBQUMsR0FDVCxRQUNBO0FBRUosWUFBSSxLQUFLLGlCQUFpQixFQUFHLFFBQU87QUFFcEMsYUFBSyxRQUFTLFNBQVMsS0FBSyxTQUFVO0FBQ3BDLGNBQUksSUFBSSxLQUFLLFFBQVEsSUFBSSxFQUFHLE9BQU0sS0FBSyxTQUFTLEtBQUssTUFBTSxDQUFDLElBQUksSUFBSTtBQUFBLFFBQ3RFO0FBRUEsWUFBSSxPQUFPLHVCQUF1QjtBQUNoQyxpQkFBTyxNQUFNLE9BQU8sT0FBTyxzQkFBc0IsTUFBTSxDQUFDO0FBQUEsUUFDMUQ7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVNBLE1BQUFBLGNBQWEsVUFBVSxZQUFZLFNBQVMsVUFBVSxPQUFPO0FBQzNELFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUSxPQUNoQyxXQUFXLEtBQUssUUFBUSxHQUFHO0FBRS9CLFlBQUksQ0FBQyxTQUFVLFFBQU8sQ0FBQztBQUN2QixZQUFJLFNBQVMsR0FBSSxRQUFPLENBQUMsU0FBUyxFQUFFO0FBRXBDLGlCQUFTLElBQUksR0FBRyxJQUFJLFNBQVMsUUFBUSxLQUFLLElBQUksTUFBTSxDQUFDLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDbEUsYUFBRyxDQUFDLElBQUksU0FBUyxDQUFDLEVBQUU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLGdCQUFnQixTQUFTLGNBQWMsT0FBTztBQUNuRSxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVEsT0FDaEMsWUFBWSxLQUFLLFFBQVEsR0FBRztBQUVoQyxZQUFJLENBQUMsVUFBVyxRQUFPO0FBQ3ZCLFlBQUksVUFBVSxHQUFJLFFBQU87QUFDekIsZUFBTyxVQUFVO0FBQUEsTUFDbkI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLElBQUksSUFBSSxJQUFJLElBQUk7QUFDckUsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxLQUFLLFFBQVEsR0FBRyxFQUFHLFFBQU87QUFFL0IsWUFBSSxZQUFZLEtBQUssUUFBUSxHQUFHLEdBQzVCLE1BQU0sVUFBVSxRQUNoQixNQUNBO0FBRUosWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FBSSxVQUFVLEtBQU0sTUFBSyxlQUFlLE9BQU8sVUFBVSxJQUFJLFFBQVcsSUFBSTtBQUU1RSxrQkFBUSxLQUFLO0FBQUEsWUFDWCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxPQUFPLEdBQUc7QUFBQSxZQUNyRCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLEVBQUUsR0FBRztBQUFBLFlBQ3pELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUM3RCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUNqRSxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQ3JFLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxVQUMzRTtBQUVBLGVBQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxNQUFNLE1BQUssQ0FBQyxHQUFHLElBQUksS0FBSyxLQUFLO0FBQ2xELGlCQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUFBLFVBQzNCO0FBRUEsb0JBQVUsR0FBRyxNQUFNLFVBQVUsU0FBUyxJQUFJO0FBQUEsUUFDNUMsT0FBTztBQUNMLGNBQUksU0FBUyxVQUFVLFFBQ25CO0FBRUosZUFBSyxJQUFJLEdBQUcsSUFBSSxRQUFRLEtBQUs7QUFDM0IsZ0JBQUksVUFBVSxDQUFDLEVBQUUsS0FBTSxNQUFLLGVBQWUsT0FBTyxVQUFVLENBQUMsRUFBRSxJQUFJLFFBQVcsSUFBSTtBQUVsRixvQkFBUSxLQUFLO0FBQUEsY0FDWCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxPQUFPO0FBQUc7QUFBQSxjQUNwRCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLEVBQUU7QUFBRztBQUFBLGNBQ3hELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUM1RCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLElBQUksSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUNoRTtBQUNFLG9CQUFJLENBQUMsS0FBTSxNQUFLLElBQUksR0FBRyxPQUFPLElBQUksTUFBTSxNQUFLLENBQUMsR0FBRyxJQUFJLEtBQUssS0FBSztBQUM3RCx1QkFBSyxJQUFJLENBQUMsSUFBSSxVQUFVLENBQUM7QUFBQSxnQkFDM0I7QUFFQSwwQkFBVSxDQUFDLEVBQUUsR0FBRyxNQUFNLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSTtBQUFBLFlBQ3BEO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVdBLE1BQUFBLGNBQWEsVUFBVSxLQUFLLFNBQVMsR0FBRyxPQUFPLElBQUksU0FBUztBQUMxRCxlQUFPLFlBQVksTUFBTSxPQUFPLElBQUksU0FBUyxLQUFLO0FBQUEsTUFDcEQ7QUFXQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLFNBQVM7QUFDOUQsZUFBTyxZQUFZLE1BQU0sT0FBTyxJQUFJLFNBQVMsSUFBSTtBQUFBLE1BQ25EO0FBWUEsTUFBQUEsY0FBYSxVQUFVLGlCQUFpQixTQUFTLGVBQWUsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN4RixZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLEtBQUssUUFBUSxHQUFHLEVBQUcsUUFBTztBQUMvQixZQUFJLENBQUMsSUFBSTtBQUNQLHFCQUFXLE1BQU0sR0FBRztBQUNwQixpQkFBTztBQUFBLFFBQ1Q7QUFFQSxZQUFJLFlBQVksS0FBSyxRQUFRLEdBQUc7QUFFaEMsWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FDRSxVQUFVLE9BQU8sT0FDaEIsQ0FBQyxRQUFRLFVBQVUsVUFDbkIsQ0FBQyxXQUFXLFVBQVUsWUFBWSxVQUNuQztBQUNBLHVCQUFXLE1BQU0sR0FBRztBQUFBLFVBQ3RCO0FBQUEsUUFDRixPQUFPO0FBQ0wsbUJBQVMsSUFBSSxHQUFHLFNBQVMsQ0FBQyxHQUFHLFNBQVMsVUFBVSxRQUFRLElBQUksUUFBUSxLQUFLO0FBQ3ZFLGdCQUNFLFVBQVUsQ0FBQyxFQUFFLE9BQU8sTUFDbkIsUUFBUSxDQUFDLFVBQVUsQ0FBQyxFQUFFLFFBQ3RCLFdBQVcsVUFBVSxDQUFDLEVBQUUsWUFBWSxTQUNyQztBQUNBLHFCQUFPLEtBQUssVUFBVSxDQUFDLENBQUM7QUFBQSxZQUMxQjtBQUFBLFVBQ0Y7QUFLQSxjQUFJLE9BQU8sT0FBUSxNQUFLLFFBQVEsR0FBRyxJQUFJLE9BQU8sV0FBVyxJQUFJLE9BQU8sQ0FBQyxJQUFJO0FBQUEsY0FDcEUsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUMzQjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLHFCQUFxQixTQUFTLG1CQUFtQixPQUFPO0FBQzdFLFlBQUk7QUFFSixZQUFJLE9BQU87QUFDVCxnQkFBTSxTQUFTLFNBQVMsUUFBUTtBQUNoQyxjQUFJLEtBQUssUUFBUSxHQUFHLEVBQUcsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUM3QyxPQUFPO0FBQ0wsZUFBSyxVQUFVLElBQUksT0FBTztBQUMxQixlQUFLLGVBQWU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBS0EsTUFBQUEsY0FBYSxVQUFVLE1BQU1BLGNBQWEsVUFBVTtBQUNwRCxNQUFBQSxjQUFhLFVBQVUsY0FBY0EsY0FBYSxVQUFVO0FBSzVELE1BQUFBLGNBQWEsV0FBVztBQUt4QixNQUFBQSxjQUFhLGVBQWVBO0FBSzVCLFVBQUksZ0JBQWdCLE9BQU8sUUFBUTtBQUNqQyxlQUFPLFVBQVVBO0FBQUEsTUFDbkI7QUFBQTtBQUFBOzs7QUMvVUEsTUFBQUMsaUJBQW1COzs7QUNBbkIsc0JBQW1COzs7QUNTWixXQUFTLHNCQUFzQixnQkFBZ0M7QUFDcEUsVUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxHQUFLLGNBQWMsQ0FBQztBQUV2RCxXQUFPLElBQU07QUFBQSxFQUNmO0FBT08sV0FBUyw0QkFBNEIsUUFBK0I7QUFDekUsVUFBTSxJQUFJLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxHQUFLLE9BQU8sZ0JBQWdCLENBQUM7QUFDL0QsVUFBTSxJQUFJLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxNQUFNLE9BQU8sY0FBYyxDQUFDO0FBQzlELFVBQU0sS0FBSyxLQUFLLElBQUksTUFBTSxLQUFLLElBQUksR0FBSyxPQUFPLGNBQWMsQ0FBQztBQUk5RCxVQUFNLFNBQVMsc0JBQXNCLEVBQUU7QUFDdkMsVUFBTSxtQkFBbUIsS0FBSyxJQUFJLE9BQU8sU0FBUyxLQUFPLEtBQUs7QUFDOUQsVUFBTSxhQUFhLEtBQUssSUFBSSxPQUFPLElBQUksZ0JBQWdCO0FBR3ZELFVBQU0sVUFBVSxLQUFLLElBQUksT0FBTyxJQUFNLFVBQVU7QUFDaEQsVUFBTSxRQUFRLEtBQUssS0FBSyxPQUFPLElBQUk7QUFHbkMsVUFBTSxLQUFLLFFBQVE7QUFDbkIsVUFBTSxTQUFTLEtBQUssS0FBSyxFQUFFO0FBQzNCLFVBQU0sUUFBUSxJQUFLLFNBQVMsVUFBVyxJQUFJLGFBQWEsVUFBVTtBQUNsRSxVQUFNLE9BQU8sSUFBSTtBQUVqQixXQUFPLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxNQUFNLElBQUksQ0FBQztBQUFBLEVBQzVDO0FBbUJPLFdBQVMsdUJBQ2QsR0FDQSxNQUNBLFFBQ0EsYUFDQSxjQUNBLGtCQUNrRjtBQUNsRixVQUFNLFNBQVMsc0JBQXNCLE9BQU8sY0FBYztBQUUxRCxVQUFNLElBQUksS0FBSyxPQUFPLGlCQUFpQjtBQUN2QyxVQUFNLFFBQVEsTUFBTSxPQUFPLGlCQUFpQjtBQUM1QyxVQUFNLE9BQU8sS0FBSyxLQUFLLGdCQUFnQjtBQUN2QyxVQUFNLE9BQU8sS0FBSyxLQUFLLEtBQUssSUFBSSxHQUFHLElBQUksZ0JBQWdCLENBQUM7QUFHeEQsVUFBTSxZQUFZLEtBQUssSUFBSSxPQUFPLFNBQVMsS0FBTyxJQUFJO0FBRXRELFFBQUksSUFBSSxhQUFhO0FBQ25CLFlBQU0sV0FDSixLQUFLLElBQUksSUFBSSxJQUFJLFFBQVEsSUFBSSxLQUFLLElBQUksYUFDdEMsS0FBSyxJQUFLLElBQUksT0FBUSxJQUFJLFFBQVEsT0FBTyxJQUFJLElBQUk7QUFDbkQsWUFBTSxZQUFZLE9BQU8sT0FBTyxLQUFLLElBQUksQ0FBQyxJQUFJLElBQUksUUFBUSxPQUFPLEdBQUc7QUFDcEUsWUFBTSxPQUFPLFdBQVcsYUFBYTtBQUNyQyxZQUFNQyxPQUFNLEtBQUssSUFBSSxHQUFLLE9BQU8sT0FBTyxJQUFJO0FBQzVDLGFBQU8sRUFBRSxPQUFPLEtBQUssVUFBVUEsTUFBSyxRQUFRLFdBQVc7QUFBQSxJQUN6RDtBQUVBLFFBQUksS0FBSyxjQUFjO0FBQ3JCLFlBQU0sUUFBUSxJQUFJLGVBQWUsS0FBSyxJQUFJLE1BQU8sZUFBZSxXQUFXO0FBRTNFLFlBQU0sV0FBVztBQUNqQixZQUFNLFNBQVMsS0FBSyxJQUFJLEtBQUssT0FBTyxJQUFJO0FBQ3hDLFlBQU0sWUFBWSxLQUFLLElBQUksV0FBVyxNQUFNO0FBQzVDLFlBQU1BLE9BQU0sV0FBVyxLQUFLLElBQUksQ0FBQyxZQUFZLElBQUk7QUFDakQsWUFBTSxRQUFRLElBQUksY0FBYyxRQUFRLE9BQU8sT0FBTztBQUN0RCxZQUFNLE1BQU1BLE9BQU0sS0FBSyxJQUFJLEtBQUs7QUFDaEMsYUFBTyxFQUFFLE9BQU8sS0FBSyxVQUFVQSxNQUFLLFFBQVEsVUFBVTtBQUFBLElBQ3hEO0FBR0EsVUFBTSxTQUFTLElBQUk7QUFDbkIsVUFBTSxPQUNKLEtBQUssSUFBSSxJQUFJLFNBQVMsUUFBUSxPQUFPLEdBQUcsS0FBSyxJQUFJLFlBQVksT0FDN0QsS0FBSyxJQUFJLElBQUksTUFBTSxTQUFTLFFBQVEsTUFBTSxJQUFJLEtBQUssWUFBWTtBQUNqRSxVQUFNLE1BQU0sS0FBSyxJQUFJLE1BQU0sT0FBTyxJQUFJO0FBQ3RDLFdBQU8sRUFBRSxPQUFPLE9BQU8sS0FBSyxVQUFVLEtBQUssUUFBUSxXQUFXO0FBQUEsRUFDaEU7OztBQ3JGTyxNQUFNLGlCQUFvQztBQUFBLElBQy9DO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsSUFDYjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLGFBQWE7QUFBQSxNQUNiLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsYUFBYTtBQUFBLE1BQ2IsV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLHVCQUE4RDtBQUFBLElBQ3pFLFlBQVk7QUFBQSxNQUNWLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQSxXQUFXO0FBQUEsTUFDVCxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsSUFDYjtBQUFBLElBQ0EsUUFBUTtBQUFBLE1BQ04sSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBLGVBQWU7QUFBQSxNQUNiLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQSxlQUFlO0FBQUEsTUFDYixJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLG1CQUFvQztBQUFBLElBQy9DO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFNBQVM7QUFBQSxJQUNYO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLElBQ1g7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFNBQVM7QUFBQSxJQUNYO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsU0FBUztBQUFBLElBQ1g7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxTQUFTO0FBQUEsSUFDWDtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFNBQVM7QUFBQSxJQUNYO0FBQUEsRUFDRjtBQUVPLE1BQU0sY0FZVDtBQUFBLElBQ0YsU0FBUztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sWUFBWTtBQUFBLE1BQ1osYUFBYTtBQUFBLE1BQ2IsZUFBZTtBQUFBLE1BQ2YsZ0JBQWdCO0FBQUEsTUFDaEIsZUFBZTtBQUFBLE1BQ2YsYUFBYTtBQUFBLE1BQ2IsaUJBQWlCO0FBQUEsSUFDbkI7QUFBQSxJQUNBLFdBQVc7QUFBQSxNQUNULE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxNQUNmLGdCQUFnQjtBQUFBLE1BQ2hCLGVBQWU7QUFBQSxNQUNmLGFBQWE7QUFBQSxNQUNiLGlCQUFpQjtBQUFBLElBQ25CO0FBQUEsRUFDRjs7O0FDcEtBLHFCQUF5QjtBQUd6QixNQUFPLHdCQUFRLGFBQUFDOzs7QUNpQlIsTUFBTSxhQUFhLElBQUksc0JBQXlCOzs7QUpxQ2hELE1BQU0sV0FBTixjQUF1QixjQUFBQyxRQUFPLE1BQU07QUFBQSxJQUNqQztBQUFBO0FBQUEsSUFHRCxTQUFzQjtBQUFBLElBQ3RCLE9BQWdCO0FBQUEsSUFDaEIsU0FBd0I7QUFBQSxNQUM3QixrQkFBa0I7QUFBQSxNQUNsQixnQkFBZ0I7QUFBQSxNQUNoQixnQkFBZ0I7QUFBQSxJQUNsQjtBQUFBLElBRU8sUUFBUTtBQUFBLElBQ1IsY0FBYztBQUFBLElBQ2QsU0FBUztBQUFBLElBQ1QsU0FBUztBQUFBLElBQ1QsY0FBYztBQUFBLElBQ2QsWUFBWTtBQUFBLElBQ1osb0JBQW9CO0FBQUEsSUFDcEIsZ0JBQWdCO0FBQUEsSUFDaEIsbUJBQW1CO0FBQUEsSUFDbkIsZUFBZTtBQUFBO0FBQUEsSUFFZCxVQUFVO0FBQUEsSUFDVixjQUFjO0FBQUEsSUFDZCxpQkFBaUI7QUFBQSxJQUNqQixvQkFBb0I7QUFBQSxJQUNwQixhQUFhO0FBQUEsSUFDYixZQUFZO0FBQUEsSUFDWixxQkFBcUI7QUFBQSxJQUNyQixvQkFBb0I7QUFBQSxJQUNwQixpQkFBaUI7QUFBQSxJQUNqQixlQUFlLG9CQUFJLElBQWU7QUFBQSxJQUNsQyw2QkFBNkI7QUFBQSxJQUM3QixvQkFBb0I7QUFBQSxJQUNwQixrQkFBa0I7QUFBQTtBQUFBLElBR2xCLGNBQWM7QUFBQSxJQUNkLGVBQWU7QUFBQSxJQUNmLGFBQWE7QUFBQSxJQUNiLGdCQUFnQjtBQUFBLElBQ2hCLGlCQUFpQjtBQUFBO0FBQUEsSUFHakI7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQTtBQUFBLElBR0EsVUFBd0IsQ0FBQztBQUFBLElBQ3pCLFNBQXdCLENBQUM7QUFBQSxJQUN6QixTQUFrQixDQUFDO0FBQUEsSUFDbkIsV0FBOEIsQ0FBQztBQUFBO0FBQUEsSUFHaEMsYUFBYTtBQUFBLElBQ2IsYUFBYTtBQUFBLElBQ1osbUJBQW1CO0FBQUEsSUFDbkIsbUJBQW1CO0FBQUEsSUFDbkIsZ0JBQWdCO0FBQUEsSUFDaEI7QUFBQSxJQUNBO0FBQUEsSUFRQTtBQUFBLElBRVIsWUFBWSxPQUFpQjtBQUMzQixZQUFNLEVBQUUsS0FBSyxXQUFXLENBQUM7QUFDekIsV0FBSyxRQUFRO0FBQUEsSUFDZjtBQUFBLElBRU8sVUFBZ0I7QUFDckIsV0FBSyxLQUFLLE1BQU0sY0FBYyx3Q0FBd0M7QUFDdEUsV0FBSyxLQUFLLE1BQU0sZ0JBQWdCLDBDQUEwQztBQUMxRSxXQUFLLEtBQUssTUFBTSxXQUFXLG1DQUFtQztBQUM5RCxXQUFLLEtBQUssTUFBTSxpQkFBaUIsa0NBQWtDO0FBQ25FLFdBQUssS0FBSyxNQUFNLGFBQWEsOEJBQThCO0FBQzNELFdBQUssS0FBSyxNQUFNLGFBQWEsdUNBQXVDO0FBQ3BFLFdBQUssS0FBSyxNQUFNLGdCQUFnQixpQ0FBaUM7QUFBQSxJQUNuRTtBQUFBLElBRU8sU0FBZTtBQUVwQixXQUFLLFVBQVUsQ0FBQztBQUNoQixXQUFLLFNBQVMsQ0FBQztBQUNmLFdBQUssU0FBUyxDQUFDO0FBQ2YsV0FBSyxXQUFXLENBQUM7QUFFakIsV0FBSyxZQUFZLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxZQUFZLEVBQUUsVUFBVSxHQUFHO0FBQ2pFLFdBQUssY0FBYyxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsY0FBYyxFQUFFLFVBQVUsR0FBRyxFQUFFLFdBQVcsS0FBSztBQUN2RixXQUFLLFdBQVcsS0FBSyxJQUFJLFVBQVUsR0FBRyxHQUFHLE1BQU0sS0FBSyxRQUFVLElBQUksRUFBRSxVQUFVLENBQUM7QUFFL0UsV0FBSyxVQUFVLEtBQUssSUFBSSxTQUFTO0FBQ2pDLFdBQUssYUFBYSxLQUFLLElBQUksU0FBUztBQUNwQyxXQUFLLFVBQVUsS0FBSyxJQUFJLFNBQVM7QUFDakMsV0FBSyxRQUFRLEtBQUssSUFBSSxTQUFTO0FBRS9CLFdBQUssZ0JBQWdCLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxTQUFTLEVBQUUsVUFBVSxHQUFHO0FBQ2xFLFdBQUsscUJBQXFCLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxlQUFlLEVBQUUsVUFBVSxHQUFHO0FBQzdFLFdBQUssaUJBQWlCLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxXQUFXLEVBQUUsVUFBVSxHQUFHLEVBQUUsV0FBVyxLQUFLO0FBRXZGLFdBQUssa0JBQWtCLEtBQUssSUFDekIsTUFBTSxHQUFHLEdBQUcsV0FBVyxFQUN2QixVQUFVLEdBQUcsRUFDYixhQUFhLGNBQUFBLFFBQU8sV0FBVyxHQUFHLEVBQ2xDLFNBQVMsSUFBSSxFQUNiLFNBQVMsRUFBRTtBQUVkLFlBQU0sYUFBc0Q7QUFBQSxRQUMxRCxZQUFZO0FBQUEsUUFDWixVQUFVO0FBQUEsUUFDVixPQUFPO0FBQUEsUUFDUCxpQkFBaUI7QUFBQSxRQUNqQixTQUFTLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLE1BQ3hCO0FBRUEsV0FBSyxlQUFlLEtBQUssSUFBSSxLQUFLLEdBQUcsR0FBRyxXQUFXLFVBQVUsRUFBRSxVQUFVLEdBQUcsRUFBRSxTQUFTLEVBQUU7QUFDekYsV0FBSyxlQUFlLEtBQUssSUFDdEIsS0FBSyxHQUFHLEdBQUcsa0JBQWtCLEVBQUUsR0FBRyxZQUFZLE9BQU8sVUFBVSxDQUFDLEVBQ2hFLFVBQVUsR0FBRyxFQUNiLFNBQVMsRUFBRTtBQUNkLFdBQUssY0FBYyxLQUFLLElBQ3JCLEtBQUssR0FBRyxHQUFHLGVBQWUsRUFBRSxHQUFHLFlBQVksT0FBTyxVQUFVLENBQUMsRUFDN0QsVUFBVSxHQUFHLEVBQ2IsU0FBUyxFQUFFO0FBQ2QsV0FBSyxjQUFjLEtBQUssSUFDckIsS0FBSyxHQUFHLEdBQUcsbUJBQWM7QUFBQSxRQUN4QixZQUFZO0FBQUEsUUFDWixVQUFVO0FBQUEsUUFDVixPQUFPO0FBQUEsTUFDVCxDQUFDLEVBQ0EsVUFBVSxHQUFHLEdBQUcsRUFDaEIsU0FBUyxFQUFFO0FBQ2QsV0FBSyxrQkFBa0IsS0FBSyxJQUN6QixLQUFLLEdBQUcsR0FBRyxjQUFjO0FBQUEsUUFDeEIsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLE1BQ1QsQ0FBQyxFQUNBLFVBQVUsR0FBRyxHQUFHLEVBQ2hCLFNBQVMsRUFBRTtBQUVkLFdBQUssY0FBYztBQUNuQixXQUFLLGNBQWMsS0FBSyxjQUFjLEtBQUssZ0JBQWdCO0FBQzNELFdBQUssYUFBYSxLQUFLO0FBQ3ZCLFdBQUssbUJBQW1CLEtBQUs7QUFDN0IsV0FBSyxtQkFBbUIsS0FBSztBQUM3QixXQUFLLGdCQUFnQixZQUFZLEtBQUssWUFBWSxLQUFLLFVBQVU7QUFHakUsV0FBSyxNQUFNLEdBQUcsZUFBZSxDQUFDLFlBQWtDO0FBQzlELGFBQUssTUFBTSxrQkFBa0I7QUFDN0IsYUFBSyxnQkFBZ0I7QUFDckIsYUFBSyxpQ0FBaUMsUUFBUSxHQUFHLFFBQVEsQ0FBQztBQUFBLE1BQzVELENBQUM7QUFFRCxXQUFLLE1BQU0sR0FBRyxlQUFlLENBQUMsWUFBa0M7QUFDOUQsWUFBSSxRQUFRLFVBQVUsQ0FBQyxRQUFRLFVBQVU7QUFDdkMsZUFBSyxnQkFBZ0I7QUFDckIsZUFBSyxpQ0FBaUMsUUFBUSxHQUFHLFFBQVEsQ0FBQztBQUFBLFFBQzVEO0FBQUEsTUFDRixDQUFDO0FBRUQsV0FBSyxNQUFNLEdBQUcsYUFBYSxNQUFNO0FBQy9CLGFBQUssZ0JBQWdCO0FBQUEsTUFDdkIsQ0FBQztBQUVELFVBQUksS0FBSyxNQUFNLFVBQVU7QUFDdkIsYUFBSyxVQUFVLEtBQUssTUFBTSxTQUFTLGlCQUFpQjtBQUNwRCxhQUFLLE9BQU87QUFBQSxVQUNWLEdBQUcsS0FBSyxNQUFNLFNBQVMsT0FBTyxjQUFBQSxRQUFPLE1BQU0sU0FBUyxTQUFTLENBQUM7QUFBQSxVQUM5RCxHQUFHLEtBQUssTUFBTSxTQUFTLE9BQU8sY0FBQUEsUUFBTyxNQUFNLFNBQVMsU0FBUyxDQUFDO0FBQUEsVUFDOUQsR0FBRyxLQUFLLE1BQU0sU0FBUyxPQUFPLGNBQUFBLFFBQU8sTUFBTSxTQUFTLFNBQVMsQ0FBQztBQUFBLFVBQzlELEdBQUcsS0FBSyxNQUFNLFNBQVMsT0FBTyxjQUFBQSxRQUFPLE1BQU0sU0FBUyxTQUFTLENBQUM7QUFBQSxVQUM5RCxPQUFPLEtBQUssTUFBTSxTQUFTLE9BQU8sY0FBQUEsUUFBTyxNQUFNLFNBQVMsU0FBUyxLQUFLO0FBQUEsUUFDeEU7QUFDQSxhQUFLLEtBQUssTUFBTSxHQUFHLFFBQVEsTUFBTTtBQUMvQixjQUFJLEtBQUssV0FBVyxhQUFhLENBQUMsS0FBSyxhQUFhO0FBQ2xELGlCQUFLLFdBQVc7QUFBQSxVQUNsQjtBQUFBLFFBQ0YsQ0FBQztBQUFBLE1BQ0g7QUFFQSxXQUFLLGdCQUFnQixNQUFNLEtBQUssY0FBYztBQUM5QyxXQUFLLE1BQU0sR0FBRyxVQUFVLEtBQUssYUFBYTtBQUUxQyxXQUFLLGFBQWE7QUFFbEIsV0FBSyxPQUFPLEtBQUssWUFBWSxNQUFNO0FBQ2pDLFlBQUksS0FBSyxlQUFlO0FBQ3RCLGVBQUssTUFBTSxJQUFJLFVBQVUsS0FBSyxhQUFhO0FBQUEsUUFDN0M7QUFDQSxhQUFLLGVBQWU7QUFBQSxNQUN0QixDQUFDO0FBR0QsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxjQUFjO0FBQUEsSUFDckI7QUFBQSxJQUVRLFlBQVksTUFBWTtBQUM5QixXQUFLLE1BQU0sa0JBQWtCO0FBQzdCLFdBQUssTUFBTSxRQUFRLE9BQU87QUFDMUIsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVRLGFBQWEsQ0FBQyxZQUEwQztBQUM5RCxXQUFLLFVBQVUsT0FBTztBQUFBLElBQ3hCO0FBQUEsSUFFUSxhQUFhLE1BQVk7QUFDL0IsV0FBSyxNQUFNLGtCQUFrQjtBQUM3QixVQUFJLEtBQUssV0FBVyxhQUFhLENBQUMsS0FBSyxhQUFhO0FBQ2xELGFBQUssV0FBVztBQUFBLE1BQ2xCO0FBQUEsSUFDRjtBQUFBLElBRVEsaUJBQWlCLE1BQVk7QUFDbkMsV0FBSyxNQUFNLGtCQUFrQjtBQUM3QixXQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCLFdBQUssWUFBWSxDQUFDLEtBQUs7QUFDdkIsV0FBSyxjQUFjO0FBQUEsSUFDckI7QUFBQSxJQUVRLGlCQUFpQixDQUFDLGFBQTRCO0FBQ3BELFdBQUssTUFBTSxrQkFBa0I7QUFDN0IsV0FBSyxNQUFNLFFBQVEsT0FBTztBQUMxQixXQUFLLFFBQVEsUUFBUTtBQUFBLElBQ3ZCO0FBQUEsSUFFUSxhQUFhLE1BQVk7QUFDL0IsV0FBSyxNQUFNLGtCQUFrQjtBQUM3QixXQUFLLE1BQU0sUUFBUSxPQUFPO0FBQzFCLFdBQUssYUFBYSxLQUFLLElBQUk7QUFBQSxJQUM3QjtBQUFBLElBRVEsaUJBQWlCLENBQUMsV0FBMEI7QUFDbEQsV0FBSyxjQUFjO0FBQUEsSUFDckI7QUFBQSxJQUVRLG1CQUFtQixNQUFZO0FBQ3JDLFdBQUssTUFBTSxRQUFRLE9BQU87QUFDMUIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssY0FBYztBQUFBLElBQ3JCO0FBQUEsSUFFUSxpQkFBaUIsTUFBWTtBQUNuQyxZQUFNLFFBQVEsS0FBSyxNQUFNLFdBQVc7QUFDcEMsaUJBQVcsS0FBSyxvQkFBb0IsS0FBSztBQUFBLElBQzNDO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixpQkFBVyxHQUFHLFlBQVksS0FBSyxTQUFTO0FBQ3hDLGlCQUFXLEdBQUcsYUFBYSxLQUFLLFVBQVU7QUFDMUMsaUJBQVcsR0FBRyxhQUFhLEtBQUssVUFBVTtBQUMxQyxpQkFBVyxHQUFHLGtCQUFrQixLQUFLLGNBQWM7QUFDbkQsaUJBQVcsR0FBRyxrQkFBa0IsS0FBSyxjQUFjO0FBQ25ELGlCQUFXLEdBQUcsYUFBYSxLQUFLLFVBQVU7QUFDMUMsaUJBQVcsR0FBRyxrQkFBa0IsS0FBSyxjQUFjO0FBQ25ELGlCQUFXLEdBQUcsb0JBQW9CLEtBQUssZ0JBQWdCO0FBQ3ZELGlCQUFXLEdBQUcsa0JBQWtCLEtBQUssY0FBYztBQUFBLElBQ3JEO0FBQUEsSUFFUSxpQkFBdUI7QUFDN0IsaUJBQVcsSUFBSSxZQUFZLEtBQUssU0FBUztBQUN6QyxpQkFBVyxJQUFJLGFBQWEsS0FBSyxVQUFVO0FBQzNDLGlCQUFXLElBQUksYUFBYSxLQUFLLFVBQVU7QUFDM0MsaUJBQVcsSUFBSSxrQkFBa0IsS0FBSyxjQUFjO0FBQ3BELGlCQUFXLElBQUksa0JBQWtCLEtBQUssY0FBYztBQUNwRCxpQkFBVyxJQUFJLGFBQWEsS0FBSyxVQUFVO0FBQzNDLGlCQUFXLElBQUksa0JBQWtCLEtBQUssY0FBYztBQUNwRCxpQkFBVyxJQUFJLG9CQUFvQixLQUFLLGdCQUFnQjtBQUN4RCxpQkFBVyxJQUFJLGtCQUFrQixLQUFLLGNBQWM7QUFBQSxJQUN0RDtBQUFBLElBRU8sWUFBa0I7QUFDdkIsV0FBSyxhQUFhLFNBQVM7QUFBQSxJQUM3QjtBQUFBLElBRU8sYUFBYSxNQUFxQjtBQUN2QyxXQUFLLE9BQU87QUFDWixXQUFLLFNBQVM7QUFDZCxXQUFLLGNBQWM7QUFDbkIsV0FBSyxRQUFRLFNBQVMsWUFBWSxJQUFJLEtBQUs7QUFDM0MsV0FBSyxjQUFjO0FBQ25CLFdBQUssU0FBUztBQUNkLFdBQUssU0FBUztBQUNkLFdBQUssY0FBYztBQUNuQixXQUFLLFlBQVk7QUFDakIsV0FBSyxxQkFBcUI7QUFDMUIsV0FBSyxvQkFBb0I7QUFDekIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxhQUFhO0FBQ2xCLFdBQUssa0JBQWtCO0FBR3ZCLFdBQUssVUFBVSxDQUFDO0FBQ2hCLGlCQUFXLEtBQUssS0FBSyxPQUFRLEdBQUUsT0FBTyxRQUFRO0FBQzlDLFdBQUssU0FBUyxDQUFDO0FBQ2YsaUJBQVcsS0FBSyxLQUFLLFNBQVUsR0FBRSxLQUFLLFFBQVE7QUFDOUMsV0FBSyxXQUFXLENBQUM7QUFDakIsV0FBSyxTQUFTLENBQUM7QUFFZixXQUFLLGlCQUFpQjtBQUN0QixXQUFLLGNBQWM7QUFFbkIsVUFBSSxTQUFTLGFBQWE7QUFDeEIsYUFBSyxlQUFlO0FBQ3BCLGFBQUssbUJBQW1CLGVBQWU7QUFBQSxNQUN6QztBQUVBLFdBQUssY0FBYztBQUFBLElBQ3JCO0FBQUEsSUFFTyxRQUFRLE1BQXFCO0FBQ2xDLFVBQUksU0FBUyxhQUFhO0FBQ3hCLGFBQUssb0JBQW9CO0FBQUEsTUFDM0I7QUFDQSxXQUFLLGFBQWEsSUFBSTtBQUFBLElBQ3hCO0FBQUEsSUFFTyxVQUFVLFNBQXVDO0FBQ3RELFlBQU0sU0FBUyxLQUFLLE9BQU87QUFDM0IsWUFBTSxRQUFRLEtBQUssT0FBTztBQUMxQixZQUFNLFFBQVEsS0FBSyxPQUFPO0FBRTFCLFVBQUksT0FBTyxRQUFRLHFCQUFxQixVQUFVO0FBQ2hELGFBQUssT0FBTyxtQkFBbUIsY0FBQUEsUUFBTyxLQUFLLE1BQU0sUUFBUSxrQkFBa0IsTUFBTSxDQUFHO0FBQUEsTUFDdEY7QUFDQSxVQUFJLE9BQU8sUUFBUSxtQkFBbUIsVUFBVTtBQUM5QyxhQUFLLE9BQU8saUJBQWlCLGNBQUFBLFFBQU8sS0FBSyxNQUFNLFFBQVEsZ0JBQWdCLE1BQU0sR0FBRztBQUFBLE1BQ2xGO0FBQ0EsVUFBSSxPQUFPLFFBQVEsbUJBQW1CLFVBQVU7QUFDOUMsYUFBSyxPQUFPLGlCQUFpQixjQUFBQSxRQUFPLEtBQUssTUFBTSxRQUFRLGdCQUFnQixNQUFNLENBQUc7QUFBQSxNQUNsRjtBQUVBLFVBQ0UsS0FBSyxJQUFJLEtBQUssT0FBTyxtQkFBbUIsS0FBSyxJQUFJLFFBQ2pELEtBQUssSUFBSSxLQUFLLE9BQU8saUJBQWlCLEtBQUssSUFBSSxNQUMvQztBQUNBLGFBQUssNkJBQTZCO0FBQUEsTUFDcEM7QUFFQSxVQUFJLEtBQUssSUFBSSxLQUFLLE9BQU8saUJBQWlCLE1BQU0sSUFBSSxNQUFNO0FBQ3hELGFBQUssb0JBQW9CO0FBQ3pCLFlBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxPQUFPLGlCQUFpQixNQUFNO0FBQ2xFLGVBQUssbUJBQW1CLFlBQVk7QUFBQSxRQUN0QztBQUFBLE1BQ0Y7QUFHQSxZQUFNLE9BQU8sNEJBQTRCLEtBQUssTUFBTTtBQUNwRCxVQUFJLEtBQUssV0FBVyxXQUFXO0FBQzdCLFlBQUksS0FBSyxpQkFBaUIsS0FBSyxLQUFLLDhCQUE4QixRQUFRLEtBQUs7QUFDN0UsZUFBSyxlQUFlO0FBQUEsUUFDdEIsV0FBVyxLQUFLLGlCQUFpQixLQUFLLEtBQUsscUJBQXFCLEtBQUssT0FBTyxrQkFBa0IsTUFBTTtBQUNsRyxlQUFLLGVBQWU7QUFDcEIsY0FBSSxDQUFDLEtBQUssYUFBYTtBQUNyQixpQkFBSyxvQkFBb0I7QUFBQSxVQUMzQjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBRUEsV0FBSyxjQUFjO0FBQUEsSUFDckI7QUFBQSxJQUVPLGFBQW1CO0FBQ3hCLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxNQUFNLFFBQVEsVUFBVTtBQUFBLFFBQzNCLFFBQVE7QUFBQSxRQUNSLE1BQU0sTUFBTSxLQUFLLE9BQU8saUJBQWlCO0FBQUEsUUFDekMsUUFBUTtBQUFBLE1BQ1YsQ0FBQztBQUVELFVBQUksS0FBSyxpQkFBaUIsR0FBRztBQUMzQixhQUFLLGVBQWU7QUFDcEIsYUFBSyxjQUFjO0FBQUEsTUFDckI7QUFBQSxJQUNGO0FBQUEsSUFFUSxrQkFBd0I7QUFDOUIsWUFBTSxPQUFPLDRCQUE0QixLQUFLLE1BQU07QUFDcEQsWUFBTSxTQUFTLHNCQUFzQixLQUFLLE9BQU8sY0FBYztBQUMvRCxXQUFLLFFBQVEsS0FBSztBQUFBLFFBQ2hCLEdBQUc7QUFBQSxRQUNILElBQUksT0FBTyxLQUFLLE9BQU8saUJBQWlCO0FBQUEsUUFDeEMsT0FBTyxRQUFRLEtBQUssT0FBTyxpQkFBaUI7QUFBQSxRQUM1QyxNQUFNLEtBQUssU0FBUztBQUFBLFFBQ3BCLFdBQVc7QUFBQSxRQUNYLE1BQU07QUFBQSxRQUNOLFVBQVU7QUFBQSxRQUNWLGNBQWM7QUFBQSxRQUNkLE9BQU87QUFBQSxNQUNULENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxzQkFBNEI7QUFDakMsVUFBSSxLQUFLLFdBQVcsYUFBYSxLQUFLLFlBQWE7QUFDbkQsV0FBSyxjQUFjO0FBQ25CLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssYUFBYTtBQUNsQixXQUFLLE1BQU0sUUFBUSxTQUFTLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFFNUMsWUFBTSxRQUFRLEtBQUssU0FBUyxZQUFZLElBQUk7QUFDNUMsWUFBTSxNQUFNLEtBQUssY0FBYyxLQUFLLGdCQUFnQjtBQUNwRCxZQUFNLEtBQUssS0FBSztBQUNoQixZQUFNLFFBQVEsS0FBSyxlQUFlLEtBQUs7QUFDdkMsWUFBTSxRQUFRLEtBQUssZ0JBQWdCLEtBQUs7QUFFeEMsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBTSxRQUFTLEtBQUssS0FBSyxJQUFJLElBQUssUUFBUSxLQUFLLE9BQU8sSUFBSTtBQUMxRCxjQUFNLE9BQU8sS0FBSyxLQUFLLE9BQU8sSUFBSSxLQUFLLElBQUksT0FBTyxLQUFLLElBQUk7QUFDM0QsY0FBTSxLQUFLLGNBQUFBLFFBQU8sS0FBSyxNQUFNLEtBQUssS0FBSyxJQUFJLEtBQUssSUFBSSxNQUFNLEtBQUssY0FBYyxJQUFJLEtBQUssZUFBZSxFQUFFO0FBQ3ZHLGNBQU0sS0FBSyxjQUFBQSxRQUFPLEtBQUssTUFBTSxLQUFLLEtBQUssSUFBSSxLQUFLLElBQUksTUFBTSxLQUFLLGFBQWEsSUFBSSxLQUFLLGdCQUFnQixFQUFFO0FBQ3ZHLGNBQU0sUUFBUSxLQUFLLEtBQUssT0FBTyxJQUFJO0FBRW5DLGNBQU0sU0FBUyxLQUFLLElBQ2pCLE1BQU0sSUFBSSxJQUFJLGNBQWMsRUFDNUIsVUFBVSxHQUFHLEVBQ2IsU0FBUyxLQUFLLGNBQWMsQ0FBQyxFQUM3QixhQUFhLGNBQUFBLFFBQU8sV0FBVyxHQUFHLEVBQ2xDLFNBQVMsRUFBRTtBQUVkLGFBQUssT0FBTyxLQUFLO0FBQUEsVUFDZixHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUk7QUFBQSxVQUN0QixJQUFJLEtBQUssSUFBSSxLQUFLLElBQUk7QUFBQSxVQUN0QjtBQUFBLFVBQ0EsWUFBWSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFBQSxVQUN0QyxhQUFhO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUVBLFdBQUssYUFBYSxJQUFJLEtBQUssYUFBYSxJQUFJLGtCQUFrQixTQUFTO0FBQ3ZFLFdBQUssbUJBQW1CLGVBQWU7QUFDdkMsV0FBSyxjQUFjO0FBQUEsSUFDckI7QUFBQSxJQUVRLG1CQUFtQixJQUFxQjtBQUM5QyxVQUFJLEtBQUssYUFBYSxJQUFJLEVBQUUsRUFBRztBQUMvQixXQUFLLGFBQWEsSUFBSSxFQUFFO0FBQ3hCLGlCQUFXLEtBQUssZUFBZSxFQUFFO0FBQUEsSUFDbkM7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixZQUFNLFlBQVksS0FBSyxTQUFTO0FBQ2hDLFdBQUssVUFBVSxXQUFXLFNBQVM7QUFDbkMsV0FBSyxZQUFZLFdBQVcsQ0FBQyxTQUFTO0FBQ3RDLFdBQUssbUJBQW1CLFdBQVcsU0FBUztBQUM1QyxXQUFLLGVBQWUsV0FBVyxDQUFDLFNBQVM7QUFDekMsV0FBSyxZQUFZLFFBQVEsWUFBWSxnQkFBZ0IsV0FBVztBQUNoRSxXQUFLLFlBQVksU0FBUyxZQUFZLFlBQVksU0FBUztBQUFBLElBQzdEO0FBQUEsSUFFUSxnQkFBd0I7QUFDOUIsWUFBTSxTQUFTLEtBQUssSUFBSSxLQUFLLE1BQU0sT0FBTyxLQUFLLE1BQU0sTUFBTTtBQUMzRCxhQUFPLGNBQUFBLFFBQU8sS0FBSyxNQUFPLFNBQVMsUUFBUyxNQUFNLE9BQU8sS0FBSztBQUFBLElBQ2hFO0FBQUEsSUFFUSxnQkFBc0I7QUFDNUIsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixZQUFNLElBQUksS0FBSyxNQUFNO0FBQ3JCLFlBQU0sYUFBYSxJQUFJO0FBQ3ZCLFlBQU0sYUFBYSxJQUFJO0FBR3ZCLGlCQUFXLE1BQU0sQ0FBQyxLQUFLLFdBQVcsS0FBSyxXQUFXLEdBQUc7QUFDbkQsY0FBTSxRQUFRLEtBQUssSUFBSSxJQUFJLEdBQUcsT0FBTyxJQUFJLEdBQUcsTUFBTTtBQUNsRCxXQUFHLFlBQVksSUFBSSxLQUFLLElBQUksR0FBRyxFQUFFLFNBQVMsS0FBSztBQUFBLE1BQ2pEO0FBQ0EsV0FBSyxTQUFTLFFBQVEsR0FBRyxDQUFDO0FBRzFCLFlBQU0sYUFBYSxhQUFhLEtBQUssYUFBYSxNQUFNO0FBQ3hELFlBQU0sZ0JBQWdCLGFBQWEsS0FBSyxhQUFhLE1BQU07QUFDM0QsWUFBTSxjQUFjLGFBQWEsS0FBSyxLQUFLLElBQUksSUFBSSxJQUFJLEtBQUs7QUFFNUQsV0FBSyxjQUFjO0FBQ25CLFdBQUssZUFBZSxLQUFLLElBQUksS0FBSyxjQUFjLEtBQUssSUFBSSxXQUFXO0FBQ3BFLFdBQUssYUFBYTtBQUNsQixXQUFLLGdCQUFnQixLQUFLLElBQUksS0FBSyxhQUFhLEtBQUssSUFBSSxhQUFhO0FBQ3RFLFdBQUssa0JBQWtCLEtBQUssYUFBYSxLQUFLLGlCQUFpQjtBQUUvRCxZQUFNLFdBQVcsS0FBSyxnQkFBZ0IsS0FBSztBQUMzQyxZQUFNLFdBQVcsY0FBQUEsUUFBTyxLQUFLLE1BQU0sS0FBSyxJQUFJLElBQUksTUFBTSxXQUFXLElBQUksR0FBRyxJQUFJLEdBQUc7QUFDL0UsWUFBTSxZQUFZLFdBQVc7QUFFN0IsV0FBSyxjQUNGLFlBQVksS0FBSyxjQUFjLFdBQVcsTUFBTSxLQUFLLGNBQWMsRUFDbkUsU0FBUyxTQUFTO0FBRXJCLFlBQU0sVUFBVSxLQUFLLGVBQWUsV0FBVztBQUMvQyxXQUFLLG1CQUFtQixZQUFZLFNBQVMsS0FBSyxjQUFjLEVBQUUsU0FBUyxZQUFZLElBQUk7QUFDM0YsV0FBSyxlQUFlLFlBQVksU0FBUyxLQUFLLGNBQWMsRUFBRSxTQUFTLFlBQVksSUFBSTtBQUV2RixZQUFNLGdCQUFnQixjQUFBQSxRQUFPLEtBQUssTUFBTSxLQUFLLElBQUksR0FBRyxRQUFRLElBQUksTUFBTSxJQUFJLEdBQUc7QUFDN0UsV0FBSyxnQkFBZ0IsU0FBUyxnQkFBZ0IsSUFBSTtBQUdsRCxXQUFLLGFBQWEsY0FBQUEsUUFBTyxLQUFLLE1BQU0sS0FBSyxZQUFZLEtBQUssY0FBYyxJQUFJLEtBQUssZUFBZSxFQUFFO0FBQ2xHLFdBQUssYUFBYSxjQUFBQSxRQUFPLEtBQUssTUFBTSxLQUFLLFlBQVksS0FBSyxhQUFhLElBQUksS0FBSyxnQkFBZ0IsRUFBRTtBQUNsRyxXQUFLLG1CQUFtQixjQUFBQSxRQUFPLEtBQUs7QUFBQSxRQUNsQyxLQUFLO0FBQUEsUUFDTCxLQUFLLGNBQWM7QUFBQSxRQUNuQixLQUFLLGVBQWU7QUFBQSxNQUN0QjtBQUNBLFdBQUssbUJBQW1CLGNBQUFBLFFBQU8sS0FBSztBQUFBLFFBQ2xDLEtBQUs7QUFBQSxRQUNMLEtBQUssYUFBYTtBQUFBLFFBQ2xCLEtBQUssZ0JBQWdCO0FBQUEsTUFDdkI7QUFFQSxZQUFNLFNBQVMsS0FBSyxhQUFhO0FBQ2pDLFdBQUssYUFBYSxZQUFZLEtBQUssY0FBYyxXQUFXLE1BQU0sTUFBTTtBQUN4RSxXQUFLLGFBQWEsYUFBYSxLQUFLLGNBQWMsS0FBSyxnQkFBZ0IsS0FBSyxNQUFNO0FBQ2xGLFdBQUssWUFBWSxZQUFZLEtBQUssZUFBZSxXQUFXLE1BQU0sTUFBTTtBQUV4RSxpQkFBVyxLQUFLLEtBQUssUUFBUTtBQUMzQixVQUFFLE9BQU8sU0FBUyxLQUFLLGNBQWMsQ0FBQztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLElBRVEsaUNBQWlDLElBQVksSUFBa0I7QUFDckUsV0FBSyxtQkFBbUIsY0FBQUEsUUFBTyxLQUFLLE1BQU0sSUFBSSxLQUFLLGNBQWMsSUFBSSxLQUFLLGVBQWUsRUFBRTtBQUMzRixXQUFLLG1CQUFtQixjQUFBQSxRQUFPLEtBQUssTUFBTSxJQUFJLEtBQUssYUFBYSxJQUFJLEtBQUssZ0JBQWdCLEVBQUU7QUFBQSxJQUM3RjtBQUFBLElBRU8sT0FBTyxPQUFlLE9BQXFCO0FBQ2hELFlBQU0sS0FBSyxLQUFLLElBQUksTUFBTSxRQUFRLEdBQUk7QUFDdEMsV0FBSyxlQUFlLEVBQUU7QUFBQSxJQUN4QjtBQUFBLElBRU8sZUFBZSxJQUFrQjtBQUN0QyxXQUFLLFdBQVc7QUFHaEIsV0FBSyxtQkFBbUIsWUFBWSxLQUFLO0FBQ3pDLFdBQUssZ0JBQWdCLFlBQVksTUFBTSxLQUFLLGNBQWMsTUFBTTtBQUdoRSxVQUFJLEtBQUssV0FBVyxTQUFTO0FBQzNCLGFBQUsscUJBQXFCO0FBQzFCLFlBQUksS0FBSyxxQkFBcUIsS0FBSztBQUNqQyxlQUFLLG9CQUFvQjtBQUN6QixlQUFLLGdCQUFnQjtBQUFBLFFBQ3ZCO0FBQ0EsYUFBSyxjQUFjLElBQUksSUFBSTtBQUMzQixhQUFLLGFBQWEsRUFBRTtBQUNwQixhQUFLLGNBQWM7QUFDbkI7QUFBQSxNQUNGO0FBRUEsVUFBSSxLQUFLLFdBQVcsV0FBVztBQUM3QixhQUFLLGFBQWEsRUFBRTtBQUNwQixhQUFLLGVBQWUsRUFBRTtBQUN0QixhQUFLLGNBQWM7QUFDbkI7QUFBQSxNQUNGO0FBRUEsVUFBSSxLQUFLLGFBQWE7QUFDcEIsYUFBSyxjQUFjO0FBQ25CO0FBQUEsTUFDRjtBQUdBLFVBQUksS0FBSyxXQUFXO0FBQ2xCLGFBQUssa0JBQWtCO0FBQ3ZCLFlBQUksS0FBSyxrQkFBa0IsTUFBTTtBQUMvQixlQUFLLGlCQUFpQjtBQUN0QixlQUFLLFdBQVc7QUFBQSxRQUNsQjtBQUFBLE1BQ0Y7QUFFQSxXQUFLLHdCQUF3QixFQUFFO0FBQy9CLFdBQUssY0FBYyxJQUFJLEtBQUs7QUFDNUIsV0FBSyxtQkFBbUIsRUFBRTtBQUMxQixXQUFLLGFBQWEsRUFBRTtBQUNwQixXQUFLLGVBQWUsRUFBRTtBQUd0QixVQUFJLEtBQUssYUFBYTtBQUNwQixhQUFLLGtCQUFrQixNQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssVUFBVSxHQUFHO0FBQzlELGFBQUssY0FBYztBQUNuQixZQUFJLEtBQUssY0FBYyxLQUFLO0FBQzFCLGVBQUssYUFBYTtBQUNsQixlQUFLLE1BQU0sUUFBUSxTQUFTLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFBQSxRQUM5QztBQUNBLGNBQU0sYUFBYSxNQUFNLEtBQUssT0FBTyxTQUFTO0FBQzlDLGFBQUssU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLFNBQVMsYUFBYSxFQUFFO0FBQ3pELGNBQU0sWUFBWSxNQUFPLEtBQUssU0FBUyxNQUFPO0FBQzlDLGFBQUssY0FBYyxLQUFLLElBQUksR0FBRyxLQUFLLGNBQWMsWUFBWSxFQUFFO0FBRWhFLFlBQUksS0FBSyxlQUFlLEdBQUc7QUFDekIsZUFBSyxjQUFjO0FBQ25CLGVBQUssU0FBUztBQUNkLGVBQUssY0FBYztBQUNuQixxQkFBVyxLQUFLLGdCQUFnQixLQUFLLGFBQWEsQ0FBQztBQUFBLFFBQ3JEO0FBQUEsTUFDRixPQUFPO0FBQ0wsYUFBSyxrQkFBa0IsS0FBSyxJQUFJLEdBQUcsS0FBSyxrQkFBa0IsS0FBSyxHQUFHO0FBQ2xFLGFBQUssU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFNBQVMsTUFBTSxFQUFFO0FBQ2hELGFBQUssY0FBYyxLQUFLLElBQUksS0FBSyxLQUFLLGNBQWMsTUFBTSxFQUFFO0FBQUEsTUFDOUQ7QUFFQSxXQUFLLGtCQUFrQjtBQUN2QixVQUFJLEtBQUssa0JBQWtCLE1BQU07QUFDL0IsYUFBSyxpQkFBaUI7QUFDdEIsYUFBSyxjQUFjO0FBQUEsTUFDckI7QUFFQSxXQUFLLGNBQWM7QUFBQSxJQUNyQjtBQUFBLElBRVEsd0JBQXdCLElBQWtCO0FBQ2hELFlBQU0sWUFBWTtBQUNsQixVQUFJLEtBQUs7QUFDVCxVQUFJLEtBQUs7QUFFVCxVQUFJLEtBQUssU0FBUyxLQUFLLFVBQVUsS0FBSyxNQUFNLEVBQUUsT0FBUSxPQUFNO0FBQzVELFVBQUksS0FBSyxTQUFTLE1BQU0sVUFBVSxLQUFLLE1BQU0sRUFBRSxPQUFRLE9BQU07QUFDN0QsVUFBSSxLQUFLLFNBQVMsR0FBRyxVQUFVLEtBQUssTUFBTSxFQUFFLE9BQVEsT0FBTTtBQUMxRCxVQUFJLEtBQUssU0FBUyxLQUFLLFVBQVUsS0FBSyxNQUFNLEVBQUUsT0FBUSxPQUFNO0FBRzVELFlBQU0sT0FBTyxVQUFVLGNBQWMsVUFBVSxZQUFZLElBQUksQ0FBQztBQUNoRSxZQUFNLE1BQU0sUUFBUSxLQUFLLENBQUM7QUFDMUIsVUFBSSxLQUFLO0FBQ1AsWUFBSSxLQUFLLElBQUksSUFBSSxLQUFLLENBQUMsS0FBSyxDQUFDLElBQUksSUFBSyxPQUFNLElBQUksS0FBSyxDQUFDO0FBQ3RELFlBQUksS0FBSyxJQUFJLElBQUksS0FBSyxDQUFDLEtBQUssQ0FBQyxJQUFJLElBQUssT0FBTSxJQUFJLEtBQUssQ0FBQztBQUN0RCxZQUFJLElBQUksUUFBUSxDQUFDLEdBQUcsV0FBVyxLQUFLLGtCQUFrQixHQUFHO0FBQ3ZELGVBQUssV0FBVztBQUNoQixlQUFLLGlCQUFpQjtBQUFBLFFBQ3hCO0FBQUEsTUFDRjtBQUVBLFVBQUksT0FBTyxLQUFLLE9BQU8sR0FBRztBQUN4QixjQUFNLE1BQU0sS0FBSyxNQUFNLElBQUksRUFBRTtBQUM3QixhQUFLLG1CQUFtQixjQUFBQSxRQUFPLEtBQUs7QUFBQSxVQUNsQyxLQUFLLGFBQWMsS0FBSyxLQUFLLElBQUksR0FBRyxHQUFHLElBQUssWUFBWTtBQUFBLFVBQ3hELEtBQUssY0FBYztBQUFBLFVBQ25CLEtBQUssZUFBZTtBQUFBLFFBQ3RCO0FBQ0EsYUFBSyxtQkFBbUIsY0FBQUEsUUFBTyxLQUFLO0FBQUEsVUFDbEMsS0FBSyxhQUFjLEtBQUssS0FBSyxJQUFJLEdBQUcsR0FBRyxJQUFLLFlBQVk7QUFBQSxVQUN4RCxLQUFLLGFBQWE7QUFBQSxVQUNsQixLQUFLLGdCQUFnQjtBQUFBLFFBQ3ZCO0FBQUEsTUFDRjtBQUVBLFlBQU0sT0FBTyxJQUFJLEtBQUssSUFBSSxNQUFNLEVBQUU7QUFDbEMsV0FBSyxlQUFlLEtBQUssbUJBQW1CLEtBQUssY0FBYztBQUMvRCxXQUFLLGVBQWUsS0FBSyxtQkFBbUIsS0FBSyxjQUFjO0FBQy9ELFdBQUssZ0JBQWdCLFlBQVksS0FBSyxZQUFZLEtBQUssVUFBVTtBQUNqRSxXQUFLLGdCQUFnQixTQUFTLEtBQUssZUFBZSxLQUFLLGdCQUFnQixPQUFPLElBQUk7QUFBQSxJQUNwRjtBQUFBLElBRVEsdUJBQXdEO0FBQzlELFlBQU0sWUFBWSxRQUFRLEtBQUssT0FBTyxtQkFBbUI7QUFDekQsYUFBTztBQUFBLFFBQ0wsTUFBTSxNQUFNO0FBQUEsUUFDWixPQUFPLE1BQU07QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBRVEsY0FBYyxJQUFZLGFBQTRCO0FBQzVELFlBQU0sRUFBRSxNQUFNLE9BQU8sT0FBTyxPQUFPLElBQUksS0FBSyxxQkFBcUI7QUFDakUsWUFBTSxZQUFZLEtBQUssY0FBYztBQUNyQyxZQUFNLGFBQWEsS0FBSyxlQUFlO0FBQ3ZDLFlBQU0sU0FBUyxhQUFhO0FBRTVCLGlCQUFXLEtBQUssS0FBSyxTQUFTO0FBQzVCLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFFZCxZQUFJLEVBQUUsU0FBUyxjQUFjLENBQUMsRUFBRSxZQUFZLEVBQUUsS0FBSyxPQUFPO0FBQ3hELFlBQUUsV0FBVztBQUNiLGdCQUFNLE9BQU8sRUFBRTtBQUNmLGdCQUFNLE9BQU8sS0FBSyxLQUFLLEtBQUssSUFBSSxNQUFNLElBQUksSUFBSSxDQUFDO0FBQy9DLGdCQUFNLE9BQU8sS0FBSyxLQUFLLElBQUk7QUFHM0IsZUFBSyxRQUFRLEtBQUs7QUFBQSxZQUNoQixHQUFHLFFBQVE7QUFBQSxZQUNYLElBQUksQ0FBQyxFQUFFLEtBQUs7QUFBQSxZQUNaLE9BQU8sRUFBRSxRQUFRO0FBQUEsWUFDakIsTUFBTSxFQUFFO0FBQUEsWUFDUixXQUFXLE9BQU87QUFBQSxZQUNsQixNQUFNO0FBQUEsWUFDTixVQUFVO0FBQUEsWUFDVixjQUFjO0FBQUEsWUFDZCxPQUFPO0FBQUEsVUFDVCxDQUFDO0FBR0QsZUFBSyxxQkFBcUI7QUFDMUIsZ0JBQU0sWUFBWSxjQUFjLE9BQU8sT0FBTyxLQUFLLHFCQUFxQixRQUFRLEtBQUssT0FBTyxJQUFJO0FBQ2hHLGNBQUksV0FBVztBQUNiLGlCQUFLLG9CQUFvQixLQUFLLElBQUksR0FBRyxLQUFLLG9CQUFvQixDQUFHO0FBQ2pFLGlCQUFLLFFBQVEsS0FBSztBQUFBLGNBQ2hCLEdBQUcsU0FBUztBQUFBLGNBQ1osSUFBSSxFQUFFLEtBQUs7QUFBQSxjQUNYLE9BQU8sRUFBRSxRQUFRO0FBQUEsY0FDakIsTUFBTSxFQUFFLE9BQU87QUFBQSxjQUNmLFdBQVcsS0FBSyxJQUFJLE1BQU0sSUFBSTtBQUFBLGNBQzlCLE1BQU07QUFBQSxjQUNOLFVBQVU7QUFBQSxjQUNWLGNBQWM7QUFBQSxjQUNkLE9BQU87QUFBQSxZQUNULENBQUM7QUFDRCxnQkFBSSxDQUFDLGFBQWE7QUFDaEIsbUJBQUssTUFBTSxRQUFRLFVBQVUsRUFBRSxRQUFRLE1BQU0sTUFBTSxPQUFPLE9BQU8sS0FBSyxDQUFDO0FBQ3ZFLG1CQUFLO0FBQUEsZ0JBQ0gsWUFBWSxTQUFTO0FBQUEsZ0JBQ3JCLEtBQUs7QUFBQSxnQkFDTCxLQUFLLFNBQVMsWUFBWSxXQUFXO0FBQUEsZ0JBQ3JDO0FBQUEsY0FDRjtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBQ0EsWUFBRSxRQUFRO0FBQUEsUUFDWjtBQUVBLFlBQUksRUFBRSxTQUFTLGVBQWUsRUFBRSxLQUFLLE1BQU07QUFDekMsWUFBRSxRQUFRO0FBQUEsUUFDWjtBQUVBLFlBQUksRUFBRSxTQUFTLGNBQWMsRUFBRSxLQUFLLE1BQU07QUFDeEMsWUFBRSxRQUFRO0FBQ1YsY0FBSSxDQUFDLGFBQWE7QUFDaEIsaUJBQUsscUJBQXFCLFlBQVksS0FBSyxnQkFBZ0IsRUFBRSxZQUFZO0FBQUEsVUFDM0U7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLFdBQUssVUFBVSxLQUFLLFFBQVEsT0FBTyxDQUFDLE1BQU0sRUFBRSxLQUFLO0FBQUEsSUFDbkQ7QUFBQSxJQUVRLHFCQUFxQixNQUFjLE1BQWMsTUFBb0I7QUFDM0UsWUFBTSxNQUFNLFlBQVksS0FBSyxJQUFJO0FBQ2pDLFdBQUssaUJBQWlCO0FBRXRCLFlBQU0sT0FBTyxJQUFJLG1CQUFtQixPQUFPLE9BQU87QUFDbEQsV0FBSyxTQUFTLEtBQUssSUFBSSxLQUFLLEtBQUssU0FBUyxJQUFJO0FBQzlDLFlBQU0sTUFBTSxLQUFLLE1BQU0sTUFBTSxPQUFPLEdBQUc7QUFDdkMsV0FBSyxTQUFTO0FBRWQsV0FBSyxNQUFNLFFBQVEsVUFBVSxFQUFFLFFBQVEsS0FBSyxNQUFNLE9BQVEsS0FBSyxTQUFTLE1BQU8sS0FBSyxDQUFDO0FBQ3JGLFdBQUssZ0JBQWdCLE1BQU0sTUFBTSxLQUFLLFNBQVMsWUFBWSxXQUFXLFNBQVUsRUFBRTtBQUNsRixXQUFLO0FBQUEsUUFDSCxPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxLQUFLLFNBQVMsWUFBWSxZQUFZLEdBQUcsS0FBSyxnQkFBZ0IsR0FBRztBQUFBLFFBQ2pFLEtBQUssU0FBUyxZQUFZLFlBQVk7QUFBQSxNQUN4QztBQUdBLFlBQU0sZUFBZSxLQUFLLFNBQVMsWUFBWSxLQUFLLHFCQUFxQixLQUFLO0FBQzlFLFlBQU0sWUFBWSxhQUFhO0FBQy9CLFdBQUssT0FBTyxJQUFJO0FBQUEsUUFDZCxTQUFTO0FBQUEsUUFDVCxRQUFRLFlBQVk7QUFBQSxRQUNwQixRQUFRLFlBQVk7QUFBQSxRQUNwQixVQUFVO0FBQUEsUUFDVixNQUFNO0FBQUEsTUFDUixDQUFDO0FBR0QsVUFBSSxLQUFLLGtCQUFrQixHQUFHO0FBQzVCLGFBQUssbUJBQW1CLFdBQVc7QUFBQSxNQUNyQyxXQUFXLEtBQUssU0FBUyxhQUFhLEtBQUssa0JBQWtCLEdBQUc7QUFDOUQsYUFBSyxtQkFBbUIsUUFBUTtBQUFBLE1BQ2xDO0FBR0EsV0FBSyxhQUFhO0FBQ2xCLFVBQUksQ0FBQyxLQUFLLGVBQWUsS0FBSyxhQUFhLEtBQUssc0JBQXNCLEtBQUssU0FBUyxJQUFJO0FBQ3RGLGFBQUssWUFBWTtBQUNqQixhQUFLLHFCQUFxQixLQUFLLEtBQUssT0FBTyxJQUFJO0FBQy9DLGFBQUssb0JBQW9CO0FBQUEsTUFDM0I7QUFHQSxVQUFJLEtBQUssVUFBVSxLQUFLO0FBQ3RCLGFBQUssU0FBUztBQUNkLGFBQUssY0FBYztBQUNuQixtQkFBVyxLQUFLLEtBQUssT0FBUSxHQUFFLE9BQU8sUUFBUTtBQUM5QyxhQUFLLFNBQVMsQ0FBQztBQUNmLFlBQUksS0FBSyxTQUFTLFdBQVc7QUFDM0IsZUFBSyxvQkFBb0I7QUFBQSxRQUMzQjtBQUNBLGFBQUssU0FBUztBQUNkLGFBQUssTUFBTSxRQUFRLFVBQVUsRUFBRSxRQUFRLElBQUksQ0FBQztBQUM1QyxhQUFLLGNBQWM7QUFDbkIsbUJBQVcsS0FBSyxlQUFlLEtBQUssYUFBYSxDQUFDO0FBQ2xEO0FBQUEsTUFDRjtBQUVBLFdBQUssY0FBYztBQUFBLElBQ3JCO0FBQUEsSUFFUSxtQkFBbUIsSUFBa0I7QUFDM0MsWUFBTSxrQkFBa0IsS0FBSyxJQUFJLElBQUksS0FBSyxnQkFBZ0IsZUFBZSxJQUFJO0FBQzdFLFlBQU0sYUFBYSxrQkFBa0I7QUFFckMsZUFBUyxJQUFJLEtBQUssT0FBTyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDaEQsY0FBTSxJQUFJLEtBQUssT0FBTyxDQUFDO0FBQ3ZCLFVBQUUsY0FBYyxLQUFLO0FBQ3JCLGNBQU0sS0FBSyxLQUFLLGFBQWEsRUFBRTtBQUMvQixjQUFNLEtBQUssS0FBSyxhQUFhLEVBQUU7QUFDL0IsY0FBTSxPQUFPLEtBQUssTUFBTSxJQUFJLEVBQUU7QUFFOUIsWUFBSSxPQUFPLFlBQVk7QUFDckIsWUFBRSxjQUFjO0FBQ2hCLGdCQUFNLE9BQU8sT0FBTyxJQUFJLE9BQU8sYUFBYTtBQUM1QyxZQUFFLE1BQU8sS0FBSyxLQUFLLElBQUksR0FBRyxJQUFJLElBQUssT0FBTztBQUMxQyxZQUFFLE1BQU8sS0FBSyxLQUFLLElBQUksR0FBRyxJQUFJLElBQUssT0FBTztBQUFBLFFBQzVDLE9BQU87QUFDTCxZQUFFLGNBQWM7QUFBQSxRQUNsQjtBQUdBLFVBQUUsTUFBTSxLQUFLLElBQUksTUFBTSxLQUFLLEVBQUU7QUFDOUIsVUFBRSxNQUFNLEtBQUssSUFBSSxNQUFNLEtBQUssRUFBRTtBQUc5QixjQUFNLFFBQVEsS0FBSyxNQUFNLEVBQUUsSUFBSSxFQUFFLEVBQUU7QUFDbkMsWUFBSSxRQUFRLE1BQU0sQ0FBQyxFQUFFLGFBQWE7QUFDaEMsZ0JBQU0sTUFBTSxLQUFLLE1BQU0sRUFBRSxNQUFNLEtBQUssRUFBRSxNQUFNLENBQUMsS0FBSyxLQUFLLE9BQU8sSUFBSSxPQUFPO0FBQ3pFLFlBQUUsS0FBSyxLQUFLLElBQUksR0FBRyxJQUFJO0FBQ3ZCLFlBQUUsS0FBSyxLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsUUFDekI7QUFFQSxVQUFFLEtBQUssRUFBRSxLQUFLO0FBQ2QsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUdkLGNBQU0sTUFBTTtBQUNaLFlBQUksRUFBRSxJQUFJLEtBQUssY0FBYyxLQUFLO0FBQ2hDLFlBQUUsSUFBSSxLQUFLLGNBQWM7QUFDekIsWUFBRSxLQUFLLEtBQUssSUFBSSxFQUFFLEVBQUU7QUFBQSxRQUN0QixXQUFXLEVBQUUsSUFBSSxLQUFLLGVBQWUsS0FBSztBQUN4QyxZQUFFLElBQUksS0FBSyxlQUFlO0FBQzFCLFlBQUUsS0FBSyxDQUFDLEtBQUssSUFBSSxFQUFFLEVBQUU7QUFBQSxRQUN2QjtBQUNBLFlBQUksRUFBRSxJQUFJLEtBQUssYUFBYSxLQUFLO0FBQy9CLFlBQUUsSUFBSSxLQUFLLGFBQWE7QUFDeEIsWUFBRSxLQUFLLEtBQUssSUFBSSxFQUFFLEVBQUU7QUFBQSxRQUN0QixXQUFXLEVBQUUsSUFBSSxLQUFLLGdCQUFnQixLQUFLO0FBQ3pDLFlBQUUsSUFBSSxLQUFLLGdCQUFnQjtBQUMzQixZQUFFLEtBQUssQ0FBQyxLQUFLLElBQUksRUFBRSxFQUFFO0FBQUEsUUFDdkI7QUFFQSxVQUFFLE9BQU8sWUFBWSxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQzdCLGNBQU0sU0FBUyxLQUFLLGNBQWM7QUFDbEMsY0FBTSxRQUFRLElBQUksS0FBSyxJQUFJLEVBQUUsVUFBVSxJQUFJO0FBQzNDLFVBQUUsT0FBTyxTQUFTLFNBQVMsS0FBSztBQUdoQyxZQUFJLFFBQVEsa0JBQWtCLE1BQU07QUFDbEMsWUFBRSxPQUFPLFFBQVE7QUFDakIsZUFBSyxPQUFPLE9BQU8sR0FBRyxDQUFDO0FBQ3ZCLGVBQUssb0JBQW9CO0FBQ3pCLGVBQUssU0FBUztBQUNkLGVBQUssY0FBYyxLQUFLLElBQUksS0FBSyxLQUFLLGNBQWMsQ0FBQztBQUNyRCxlQUFLLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxTQUFTLEVBQUU7QUFDMUMsZUFBSyxNQUFNLFFBQVEsV0FBVyxFQUFFLFFBQVEsS0FBSyxRQUFRLElBQUksQ0FBQztBQUMxRCxlQUFLLGdCQUFnQixFQUFFLEdBQUcsRUFBRSxHQUFHLFNBQVUsRUFBRTtBQUMzQyxlQUFLLGFBQWEsRUFBRSxHQUFHLEVBQUUsSUFBSSxJQUFJLG1CQUFtQixTQUFTO0FBRTdELGNBQUksT0FBTyxjQUFjLGVBQWUsVUFBVSxTQUFTO0FBQ3pELHNCQUFVLFFBQVEsRUFBRTtBQUFBLFVBQ3RCO0FBRUEsY0FBSSxLQUFLLE9BQU8sV0FBVyxLQUFLLEtBQUssYUFBYTtBQUNoRCxpQkFBSyxjQUFjO0FBQ25CLGlCQUFLLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxTQUFTLEVBQUU7QUFDMUMsaUJBQUssU0FBUztBQUNkLGlCQUFLLE1BQU0sUUFBUSxVQUFVLEVBQUUsUUFBUSxNQUFNLE1BQU0sS0FBSyxDQUFDO0FBQ3pELGlCQUFLO0FBQUEsZUFDRixLQUFLLGNBQWMsS0FBSyxnQkFBZ0I7QUFBQSxjQUN6QyxLQUFLLGlCQUFpQjtBQUFBLGNBQ3RCO0FBQUEsY0FDQTtBQUFBLFlBQ0Y7QUFDQSxnQkFBSSxLQUFLLGlCQUFpQixHQUFHO0FBQzNCLG1CQUFLLGVBQWU7QUFBQSxZQUN0QjtBQUNBLGlCQUFLLGNBQWM7QUFBQSxVQUNyQjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsZ0JBQWdCLEdBQVcsR0FBVyxPQUFlLE9BQXFCO0FBQ2hGLGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQU0sSUFBSSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFDcEMsY0FBTSxNQUFNLEtBQUssS0FBSyxPQUFPLElBQUk7QUFDakMsYUFBSyxPQUFPLEtBQUs7QUFBQSxVQUNmO0FBQUEsVUFDQTtBQUFBLFVBQ0EsSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJO0FBQUEsVUFDbEIsSUFBSSxLQUFLLElBQUksQ0FBQyxJQUFJO0FBQUEsVUFDbEIsTUFBTSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDN0IsU0FBUztBQUFBLFVBQ1Q7QUFBQSxVQUNBLE1BQU0sTUFBTSxLQUFLLE9BQU8sSUFBSTtBQUFBLFFBQzlCLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRVEsYUFBYSxHQUFXLEdBQVcsS0FBYSxPQUFxQjtBQUMzRSxZQUFNLE1BQU0sS0FBSyxJQUNkLEtBQUssR0FBRyxHQUFHLEtBQUs7QUFBQSxRQUNmLFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLFdBQVc7QUFBQSxRQUNYO0FBQUEsUUFDQSxRQUFRO0FBQUEsUUFDUixpQkFBaUI7QUFBQSxNQUNuQixDQUFDLEVBQ0EsVUFBVSxHQUFHLEVBQ2IsU0FBUyxFQUFFO0FBQ2QsV0FBSyxTQUFTLEtBQUssRUFBRSxNQUFNLEtBQUssSUFBSSxLQUFLLE1BQU0sTUFBTSxTQUFTLEtBQUssQ0FBQztBQUFBLElBQ3RFO0FBQUEsSUFFUSxhQUFhLElBQWtCO0FBQ3JDLGVBQVMsSUFBSSxLQUFLLE9BQU8sU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ2hELGNBQU0sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUN4QixXQUFHLEtBQUssR0FBRyxLQUFLO0FBQ2hCLFdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDaEIsV0FBRyxNQUFNLEtBQUssSUFBSSxNQUFNLEVBQUU7QUFDMUIsV0FBRyxNQUFNLEtBQUssSUFBSSxNQUFNLEVBQUU7QUFDMUIsV0FBRyxRQUFRO0FBQ1gsWUFBSSxHQUFHLFFBQVEsR0FBRztBQUNoQixlQUFLLE9BQU8sT0FBTyxHQUFHLENBQUM7QUFBQSxRQUN6QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxlQUFlLElBQWtCO0FBQ3ZDLGVBQVMsSUFBSSxLQUFLLFNBQVMsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ2xELGNBQU0sSUFBSSxLQUFLLFNBQVMsQ0FBQztBQUN6QixVQUFFLFFBQVE7QUFDVixVQUFFLEtBQUssS0FBSyxFQUFFLEtBQUs7QUFDbkIsVUFBRSxLQUFLLFNBQVMsS0FBSyxJQUFJLEdBQUcsRUFBRSxPQUFPLEVBQUUsT0FBTyxDQUFDO0FBQy9DLFlBQUksRUFBRSxRQUFRLEdBQUc7QUFDZixZQUFFLEtBQUssUUFBUTtBQUNmLGVBQUssU0FBUyxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQzNCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGdCQUFzQjtBQUM1QixZQUFNLElBQUksS0FBSztBQUNmLFlBQU0sSUFBSSxLQUFLO0FBQ2YsWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLElBQUksS0FBSztBQUNmLFlBQU0sSUFBSSxJQUFJO0FBQ2QsWUFBTSxJQUFJLElBQUk7QUFDZCxZQUFNLEtBQUssS0FBSztBQUdoQixXQUFLLFFBQVEsTUFBTTtBQUNuQixXQUFLLFFBQVEsVUFBVSxRQUFVLElBQUk7QUFDckMsV0FBSyxRQUFRLGdCQUFnQixHQUFHLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFHM0MsV0FBSyxRQUFRLFVBQVUsR0FBRyxTQUFVLElBQUk7QUFDeEMsWUFBTSxPQUFPO0FBQ2IsZUFBUyxJQUFJLEdBQUcsSUFBSSxNQUFNLEtBQUs7QUFDN0IsY0FBTSxLQUFLLElBQUssSUFBSSxJQUFLO0FBQ3pCLGFBQUssUUFBUSxZQUFZLElBQUksSUFBSSxHQUFHLElBQUksSUFBSSxDQUFDO0FBQUEsTUFDL0M7QUFDQSxZQUFNLE9BQU87QUFDYixlQUFTLElBQUksR0FBRyxJQUFJLE1BQU0sS0FBSztBQUM3QixjQUFNLEtBQUssSUFBSyxJQUFJLElBQUs7QUFDekIsYUFBSyxRQUFRLFlBQVksSUFBSSxHQUFHLElBQUksSUFBSSxHQUFHLEVBQUU7QUFBQSxNQUMvQztBQUdBLFdBQUssUUFBUSxVQUFVLEtBQUssU0FBVSxJQUFJO0FBQzFDLFdBQUssUUFBUSxZQUFZLElBQUksSUFBSSxJQUFJLElBQUksSUFBSSxFQUFFO0FBRy9DLFlBQU0sWUFBWSxLQUFLLGNBQWMsV0FBVyxLQUFLLFNBQVMsWUFBWSxVQUFXO0FBQ3JGLFlBQU0sY0FBYyxLQUFLLGNBQWMsT0FBTyxLQUFLLGtCQUFrQixPQUFPO0FBQzVFLFdBQUssUUFBUSxVQUFVLEtBQUssY0FBYyxJQUFJLEtBQUssV0FBVyxXQUFXO0FBQ3pFLFdBQUssUUFBUSxrQkFBa0IsR0FBRyxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBRzdDLFlBQU0sRUFBRSxNQUFNLFFBQVEsT0FBTyxRQUFRLElBQUksS0FBSyxxQkFBcUI7QUFDbkUsWUFBTSxZQUFZLElBQUk7QUFDdEIsWUFBTSxhQUFhLElBQUk7QUFDdkIsWUFBTSxTQUFTLGFBQWE7QUFDNUIsWUFBTSxNQUFNLFlBQVksU0FBUztBQUNqQyxZQUFNLE1BQU0sWUFBWSxVQUFVO0FBQ2xDLFlBQU0sS0FBSyxNQUFNO0FBRWpCLFlBQU0sU0FBUyxLQUFLLElBQUksSUFBSSxNQUFNLEdBQUc7QUFDckMsWUFBTSxNQUFNLEtBQUssU0FBUztBQUMxQixZQUFNLFVBQVUsS0FBSyxVQUFVLE9BQU8sS0FBSyxPQUFPLGlCQUFpQjtBQUVuRSxXQUFLLFdBQVcsTUFBTTtBQUN0QixZQUFNLGVBQWUsS0FBSyxTQUFTLFlBQVksV0FBVztBQUcxRCxXQUFLLFdBQVcsVUFBVSxjQUFjLE9BQU8sT0FBTyxLQUFLLElBQUksS0FBSyxVQUFVLENBQUMsQ0FBQztBQUNoRixXQUFLLFdBQVcsU0FBUyxLQUFLLElBQUksSUFBSSxJQUFJLElBQUksRUFBRTtBQUdoRCxXQUFLLFdBQVcsVUFBVSxHQUFHLGNBQWMsSUFBSTtBQUMvQyxZQUFNLGdCQUFnQjtBQUN0QixZQUFNLFNBQVUsS0FBSyxVQUFVLEtBQU07QUFDckMsZUFBUyxJQUFJLElBQUksS0FBSyxRQUFRLElBQUksSUFBSSxJQUFJLEtBQUssZUFBZTtBQUM1RCxhQUFLLFdBQVcsWUFBWSxNQUFNLEdBQUcsR0FBRyxNQUFNLEdBQUcsQ0FBQztBQUFBLE1BQ3BEO0FBR0EsV0FBSyxXQUFXLFVBQVUsR0FBRyxjQUFjLElBQUk7QUFDL0MsV0FBSyxXQUFXLFlBQVksS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEVBQUU7QUFDcEQsV0FBSyxXQUFXLFlBQVksS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEVBQUU7QUFDcEQsV0FBSyxXQUFXLFVBQVUsR0FBRyxjQUFjLElBQUk7QUFDL0MsV0FBSyxXQUFXLFlBQVksS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEVBQUU7QUFDcEQsV0FBSyxXQUFXLFlBQVksS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLEVBQUU7QUFHcEQsV0FBSyxXQUFXLFVBQVUsS0FBSyxVQUFVLEdBQUc7QUFDNUMsV0FBSyxXQUFXLFlBQVksTUFBTSxJQUFJLEtBQUssTUFBTSxJQUFJLEdBQUc7QUFDeEQsV0FBSyxZQUFZLFlBQVksTUFBTSxJQUFJLEdBQUc7QUFFMUMsV0FBSyxXQUFXLFVBQVUsS0FBSyxVQUFVLElBQUk7QUFDN0MsZUFBUyxLQUFLLFdBQVcsS0FBSyxNQUFNLEdBQUcsTUFBTSxJQUFJO0FBQy9DLGFBQUssV0FBVyxZQUFZLElBQUksU0FBUyxLQUFLLElBQUksS0FBSyxHQUFHLE1BQU0sQ0FBQyxHQUFHLE9BQU87QUFBQSxNQUM3RTtBQUNBLFdBQUssZ0JBQWdCLFlBQVksWUFBWSxHQUFHLFVBQVUsRUFBRTtBQUc1RCxXQUFLLFFBQVEsTUFBTTtBQUNuQixZQUFNLE9BQU8sNEJBQTRCLEtBQUssTUFBTTtBQUNwRCxZQUFNLFFBQVE7QUFDZCxZQUFNLGdCQUFnQixLQUFLLFNBQVMsWUFBWSxXQUFXO0FBRzNELFVBQUksUUFBUTtBQUNaLFVBQUksUUFBUTtBQUNaLGVBQVMsSUFBSSxHQUFHLEtBQUssT0FBTyxLQUFLO0FBQy9CLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxTQUFTLHVCQUF1QixHQUFHLEtBQUssU0FBUyxLQUFLLFFBQVEsUUFBUSxTQUFTLElBQUk7QUFDekYsY0FBTSxLQUFLLFlBQVksSUFBSTtBQUMzQixjQUFNLEtBQUssS0FBSyxPQUFPLFFBQVEsU0FBUztBQUN4QyxjQUFNLE1BQ0osT0FBTyxXQUFXLGFBQ2QsVUFDQSxPQUFPLFdBQVcsWUFDaEIsV0FDQTtBQUVSLFlBQUksSUFBSSxHQUFHO0FBRVQsZUFBSyxRQUFRLFVBQVUsR0FBRyxLQUFLLElBQUk7QUFDbkMsZUFBSyxRQUFRLFlBQVksT0FBTyxPQUFPLElBQUksRUFBRTtBQUU3QyxlQUFLLFFBQVEsVUFBVSxLQUFLLEtBQUssSUFBSTtBQUNyQyxlQUFLLFFBQVEsWUFBWSxPQUFPLE9BQU8sSUFBSSxFQUFFO0FBQUEsUUFDL0M7QUFDQSxnQkFBUTtBQUNSLGdCQUFRO0FBQUEsTUFDVjtBQUdBLGlCQUFXLEtBQUssS0FBSyxTQUFTO0FBQzVCLGNBQU0sT0FDSixFQUFFLFNBQVMsYUFDUCxVQUNBLEVBQUUsU0FBUyxjQUNULFVBQ0E7QUFFUixjQUFNLFdBQVcsRUFBRSxRQUFRO0FBQzNCLGNBQU0sT0FBTztBQUNiLFlBQUksUUFBUTtBQUNaLFlBQUksUUFBUTtBQUNaLFlBQUksVUFBVTtBQUVkLGlCQUFTLElBQUksR0FBRyxLQUFLLE1BQU0sS0FBSztBQUM5QixnQkFBTSxRQUFRLENBQUMsV0FBWSxJQUFJLFdBQVcsSUFBSztBQUMvQyxnQkFBTSxJQUFJLEVBQUUsSUFBSTtBQUNoQixjQUFJLElBQUksUUFBUSxJQUFJLEtBQU07QUFDMUIsZ0JBQU0sUUFBUSxLQUFLLElBQUksRUFBRSxRQUFRLFVBQVUsSUFBSSxFQUFFLFFBQVEsRUFBRSxRQUFRLEtBQUs7QUFDeEUsZ0JBQU0sU0FBUyxLQUFLLElBQUksUUFBUSxFQUFFLE9BQU8sSUFBSSxLQUFLLFVBQVUsRUFBRTtBQUM5RCxnQkFBTSxLQUFLLFlBQVksSUFBSTtBQUMzQixnQkFBTSxLQUFLLEtBQUssUUFBUSxTQUFTLFNBQVMsT0FBTyxFQUFFO0FBRW5ELGNBQUksU0FBUztBQUNYLGlCQUFLLFFBQVEsVUFBVSxHQUFHLE1BQU0sT0FBTyxLQUFLO0FBQzVDLGlCQUFLLFFBQVEsWUFBWSxPQUFPLE9BQU8sSUFBSSxFQUFFO0FBQzdDLGlCQUFLLFFBQVEsVUFBVSxHQUFHLFVBQVUsT0FBTyxLQUFLO0FBQ2hELGlCQUFLLFFBQVEsWUFBWSxPQUFPLE9BQU8sSUFBSSxFQUFFO0FBQUEsVUFDL0M7QUFDQSxrQkFBUTtBQUNSLGtCQUFRO0FBQ1Isb0JBQVU7QUFBQSxRQUNaO0FBR0EsY0FBTSxNQUFNLFlBQVksRUFBRSxJQUFJO0FBQzlCLGFBQUssUUFBUSxVQUFVLE1BQU0sT0FBTyxFQUFFLFNBQVM7QUFDL0MsYUFBSyxRQUFRLFdBQVcsS0FBSyxJQUFJLE1BQU0sSUFBSSxLQUFLLE9BQU8sa0JBQWtCLENBQUM7QUFDMUUsYUFBSyxRQUFRLFVBQVUsVUFBVSxNQUFNLEVBQUUsU0FBUztBQUNsRCxhQUFLLFFBQVEsV0FBVyxLQUFLLElBQUksR0FBRztBQUFBLE1BQ3RDO0FBR0EsV0FBSyxNQUFNLE1BQU07QUFDakIsaUJBQVcsS0FBSyxLQUFLLFFBQVE7QUFDM0IsWUFBSSxFQUFFLGFBQWE7QUFDakIsZUFBSyxNQUFNLFVBQVUsR0FBRyxTQUFVLElBQUk7QUFDdEMsZUFBSyxNQUFNLFlBQVksS0FBSyxZQUFZLEtBQUssWUFBWSxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQUEsUUFDbkU7QUFBQSxNQUNGO0FBQ0EsaUJBQVcsTUFBTSxLQUFLLFFBQVE7QUFDNUIsY0FBTSxJQUFJLEtBQUssSUFBSSxHQUFHLEdBQUcsT0FBTyxHQUFHLE9BQU87QUFDMUMsYUFBSyxNQUFNLFVBQVUsR0FBRyxPQUFPLENBQUM7QUFDaEMsYUFBSyxNQUFNLFdBQVcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLE9BQU8sQ0FBQztBQUFBLE1BQy9DO0FBQUEsSUFDRjtBQUFBLElBRU8sZUFBNkI7QUFDbEMsYUFBTztBQUFBLFFBQ0wsUUFBUSxLQUFLO0FBQUEsUUFDYixNQUFNLEtBQUs7QUFBQSxRQUNYLE9BQU8sS0FBSztBQUFBLFFBQ1osYUFBYSxLQUFLLE1BQU0sS0FBSyxXQUFXO0FBQUEsUUFDeEMsUUFBUSxLQUFLLE1BQU0sS0FBSyxNQUFNO0FBQUEsUUFDOUIsUUFBUSxLQUFLLE1BQU0sS0FBSyxNQUFNO0FBQUEsUUFDOUIsbUJBQW1CLDRCQUE0QixLQUFLLE1BQU07QUFBQSxRQUMxRCxnQkFBZ0Isc0JBQXNCLEtBQUssT0FBTyxjQUFjO0FBQUEsUUFDaEUsYUFBYSxLQUFLO0FBQUEsUUFDbEIsWUFBWSxLQUFLLE9BQU87QUFBQSxRQUN4QixXQUFXLEtBQUs7QUFBQSxRQUNoQixtQkFBbUIsS0FBSztBQUFBLFFBQ3hCLGVBQWUsS0FBSztBQUFBLFFBQ3BCLGtCQUFrQixLQUFLO0FBQUEsUUFDdkIsY0FBYyxLQUFLO0FBQUEsUUFDbkIsUUFBUSxFQUFFLEdBQUcsS0FBSyxPQUFPO0FBQUEsTUFDM0I7QUFBQSxJQUNGO0FBQUEsSUFFUSxnQkFBc0I7QUFDNUIsaUJBQVcsS0FBSyxpQkFBaUIsS0FBSyxhQUFhLENBQUM7QUFBQSxJQUN0RDtBQUFBLEVBQ0Y7OztBS3BwQ0EsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFBQU87QUFDOUMsYUFBTyxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3ZCLFFBQVE7QUFDTixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGtCQUFrQixLQUFhLE9BQXNCO0FBQzVELFFBQUk7QUFDRixVQUFJLFVBQVUsUUFBVztBQUN2QixtQkFBVyxjQUFjLFdBQVcsR0FBRztBQUN2QztBQUFBLE1BQ0Y7QUFDQSxZQUFNLGFBQWEsS0FBSyxVQUFVLEtBQUs7QUFDdkMsVUFBSSxlQUFlLFFBQVc7QUFDNUIsbUJBQVcsY0FBYyxRQUFRLEtBQUssVUFBVTtBQUFBLE1BQ2xEO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLGNBQTZCO0FBQzNFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGNBQU0sUUFBUSxNQUFNO0FBQUEsVUFBZ0I7QUFBQSxVQUFTLE1BQzNDLFFBQVEsSUFBTyxLQUFLLFlBQVk7QUFBQSxRQUNsQztBQUNBLGVBQU8sVUFBVSxRQUFRLFVBQVUsU0FBWSxlQUFlO0FBQUEsTUFDaEUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsV0FBTyxpQkFBaUIsS0FBSyxZQUFZO0FBQUEsRUFDM0M7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLE9BQXNCO0FBQ3BFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGVBQU8sTUFBTSxnQkFBZ0IsU0FBUyxNQUFNLFFBQVEsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ3JFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLHNCQUFrQixLQUFLLEtBQUs7QUFDNUIsV0FBTztBQUFBLEVBQ1Q7OztBQ3hGQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxYkEsTUFBTSxTQUFpQztBQUFBLElBQ3JDLEtBQUs7QUFBQSxJQUNMLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSLE9BQU87QUFBQSxJQUNQLFNBQVM7QUFBQSxJQUNULE9BQU87QUFBQSxJQUNQLFFBQVE7QUFBQSxFQUNWO0FBRU8sTUFBTSxXQUFOLE1BQWU7QUFBQSxJQUNaO0FBQUEsSUFDQSxTQUFTO0FBQUEsSUFDVCxhQUFhO0FBQUEsSUFFckIsY0FBYztBQUNaLFdBQUssUUFBUSxZQUFZO0FBQUEsUUFDdkIsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLFFBQ1gsZ0JBQWdCO0FBQUEsUUFDaEIsb0JBQW9CO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLE1BQWEsVUFBeUI7QUFDcEMsVUFBSSxLQUFLLE9BQVE7QUFDakIsV0FBSyxTQUFTO0FBQ2QsWUFBTSxLQUFLLE1BQU0sS0FBSyxNQUFNO0FBQUEsSUFDOUI7QUFBQSxJQUVPLG9CQUEwQjtBQUMvQixXQUFLLE1BQU0sT0FBTztBQUNsQixVQUFJLENBQUMsS0FBSyxZQUFZO0FBQ3BCLGFBQUssYUFBYTtBQUNsQixhQUFLLE1BQU0sUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsS0FBSyxRQUFRLElBQUksQ0FBQztBQUFBLE1BQ3BFO0FBQUEsSUFDRjtBQUFBLElBRU8sUUFDTCxLQUNBLE1BQ007QUFDTixXQUFLLE1BQU0sUUFBUSxLQUFLLElBQUk7QUFBQSxJQUM5QjtBQUFBLElBRU8sYUFBc0I7QUFDM0IsWUFBTSxRQUFRLEtBQUssTUFBTSxXQUFXO0FBQ3BDLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxVQUFtQjtBQUN4QixhQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsSUFDNUI7QUFBQSxFQUNGOzs7QUMvQ08sTUFBTSxnQkFBTixNQUFvQjtBQUFBLElBQ2pCO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsY0FBdUI7QUFBQSxJQUN2QixrQkFBa0I7QUFBQSxJQUUxQixjQUFjO0FBQ1osV0FBSyxrQkFDSCxPQUFPLFdBQVcsZUFDbEIsT0FBTyxhQUFhLG1CQUFtQixFQUFFO0FBRTNDLFdBQUssZUFBZSxLQUFLLElBQUksZUFBZTtBQUM1QyxXQUFLLFNBQVMsS0FBSyxJQUFJLFNBQVM7QUFDaEMsV0FBSyxXQUFXLEtBQUssSUFBSSxXQUFXO0FBRXBDLFdBQUssV0FBVyxLQUFLLElBQUksV0FBVztBQUNwQyxXQUFLLGlCQUFpQixLQUFLLElBQUksaUJBQWlCO0FBQ2hELFdBQUssaUJBQWlCLEtBQUssSUFBSSxpQkFBaUI7QUFDaEQsV0FBSyxjQUFjLEtBQUssSUFBSSxjQUFjO0FBQzFDLFdBQUssWUFBWSxLQUFLLElBQUksWUFBWTtBQUN0QyxXQUFLLFlBQVksS0FBSyxJQUFJLFlBQVk7QUFDdEMsV0FBSyxZQUFZLEtBQUssSUFBSSxZQUFZO0FBQ3RDLFdBQUssWUFBWSxLQUFLLElBQUksWUFBWTtBQUN0QyxXQUFLLFVBQVUsS0FBSyxJQUFJLFVBQVU7QUFDbEMsV0FBSyxXQUFXLEtBQUssSUFBSSxXQUFXO0FBRXBDLFdBQUssZ0JBQWdCLEtBQUssSUFBSSxpQkFBaUI7QUFDL0MsV0FBSyxjQUFjLEtBQUssSUFBSSxjQUFjO0FBQzFDLFdBQUssVUFBVSxLQUFLLElBQUksVUFBVTtBQUNsQyxXQUFLLGNBQWMsS0FBSyxJQUFJLGNBQWM7QUFFMUMsV0FBSyxlQUFlLEtBQUssSUFBSSxlQUFlO0FBQzVDLFdBQUssYUFBYSxLQUFLLElBQUksY0FBYztBQUN6QyxXQUFLLFdBQVcsS0FBSyxJQUFJLFdBQVc7QUFDcEMsV0FBSyxVQUFVLEtBQUssSUFBSSxVQUFVO0FBQ2xDLFdBQUssYUFBYSxLQUFLLElBQUksY0FBYztBQUV6QyxXQUFLLGdCQUFnQixLQUFLLElBQUksZ0JBQWdCO0FBQzlDLFdBQUssZUFBZSxLQUFLLElBQUksZUFBZTtBQUM1QyxXQUFLLFdBQVcsS0FBSyxJQUFJLFdBQVc7QUFDcEMsV0FBSyxpQkFBaUIsS0FBSyxJQUFJLGlCQUFpQjtBQUNoRCxXQUFLLGdCQUFnQixLQUFLLElBQUksZ0JBQWdCO0FBQzlDLFdBQUssWUFBWSxLQUFLLElBQUksWUFBWTtBQUN0QyxXQUFLLFlBQVksS0FBSyxJQUFJLFlBQVk7QUFDdEMsV0FBSyxVQUFVLEtBQUssSUFBSSxVQUFVO0FBRWxDLFdBQUssZUFBZSxLQUFLLElBQUksZUFBZTtBQUM1QyxXQUFLLGdCQUFnQixLQUFLLElBQUksZ0JBQWdCO0FBQzlDLFdBQUssZUFBZSxLQUFLLElBQUksZUFBZTtBQUM1QyxXQUFLLGNBQWMsS0FBSyxJQUFJLGNBQWM7QUFDMUMsV0FBSyxtQkFBbUIsS0FBSyxJQUFJLG1CQUFtQjtBQUNwRCxXQUFLLGVBQWUsS0FBSyxJQUFJLGdCQUFnQjtBQUM3QyxXQUFLLHFCQUFxQixLQUFLLElBQUksc0JBQXNCO0FBRXpELFdBQUssV0FBVyxLQUFLLElBQUksV0FBVztBQUNwQyxXQUFLLFlBQVksS0FBSyxJQUFJLFlBQVk7QUFDdEMsV0FBSyxXQUFXLEtBQUssSUFBSSxXQUFXO0FBQ3BDLFdBQUssVUFBVSxLQUFLLElBQUksVUFBVTtBQUNsQyxXQUFLLFdBQVcsS0FBSyxJQUFJLFdBQVc7QUFDcEMsV0FBSyxlQUFlLEtBQUssSUFBSSxnQkFBZ0I7QUFDN0MsV0FBSyxhQUFhLEtBQUssSUFBSSxjQUFjO0FBRXpDLFdBQUssaUJBQWlCLEtBQUssSUFBSSxpQkFBaUI7QUFDaEQsV0FBSyxlQUFlLEtBQUssSUFBSSxlQUFlO0FBQzVDLFdBQUssbUJBQW1CLEtBQUssSUFBSSxvQkFBb0I7QUFFckQsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxRQUFRO0FBQ2IsV0FBSyxXQUFXO0FBQUEsSUFDbEI7QUFBQSxJQUVRLElBQUksSUFBeUI7QUFDbkMsWUFBTSxLQUFLLFNBQVMsZUFBZSxFQUFFO0FBQ3JDLFVBQUksQ0FBQyxHQUFJLE9BQU0sSUFBSSxNQUFNLHdCQUF3QixFQUFFLEVBQUU7QUFDckQsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLG1CQUF5QjtBQUMvQixXQUFLLGFBQWEsWUFBWTtBQUM5QixpQkFBVyxRQUFRLGtCQUFrQjtBQUNuQyxjQUFNLE9BQU8sU0FBUyxjQUFjLEtBQUs7QUFDekMsYUFBSyxZQUFZO0FBQ2pCLGFBQUssWUFBWTtBQUFBLHFDQUNjLEtBQUssSUFBSTtBQUFBLHNDQUNSLEtBQUssS0FBSztBQUFBLHVFQUN1QixLQUFLLE9BQU87QUFBQTtBQUU3RSxhQUFLLGFBQWEsWUFBWSxJQUFJO0FBQUEsTUFDcEM7QUFBQSxJQUNGO0FBQUEsSUFFUSxVQUFnQjtBQUN0QixZQUFNLGNBQWMsTUFBTTtBQUN4QixhQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsYUFBSyxPQUFPLFVBQVUsT0FBTyxRQUFRO0FBQ3JDLGFBQUssU0FBUyxVQUFVLElBQUksUUFBUTtBQUNwQyxtQkFBVyxLQUFLLFVBQVU7QUFBQSxNQUM1QjtBQUVBLFdBQUssU0FBUyxpQkFBaUIsU0FBUyxXQUFXO0FBRW5ELFdBQUssY0FBYyxpQkFBaUIsU0FBUyxNQUFNO0FBQ2pELG1CQUFXLEtBQUssYUFBYTtBQUFBLFVBQzNCLGtCQUFrQixPQUFPLEtBQUssY0FBYyxLQUFLLElBQUk7QUFBQSxRQUN2RCxDQUFDO0FBQUEsTUFDSCxDQUFDO0FBRUQsV0FBSyxhQUFhLGlCQUFpQixTQUFTLE1BQU07QUFDaEQsbUJBQVcsS0FBSyxhQUFhO0FBQUEsVUFDM0IsZ0JBQWdCLE9BQU8sS0FBSyxhQUFhLEtBQUssSUFBSTtBQUFBLFFBQ3BELENBQUM7QUFBQSxNQUNILENBQUM7QUFFRCxXQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUM1QyxtQkFBVyxLQUFLLGFBQWE7QUFBQSxVQUMzQixnQkFBZ0IsT0FBTyxLQUFLLFNBQVMsS0FBSyxJQUFJO0FBQUEsUUFDaEQsQ0FBQztBQUFBLE1BQ0gsQ0FBQztBQUVELFdBQUssVUFBVSxpQkFBaUIsU0FBUyxNQUFNO0FBQzdDLG1CQUFXLEtBQUssV0FBVztBQUFBLE1BQzdCLENBQUM7QUFFRCxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxtQkFBVyxLQUFLLGdCQUFnQjtBQUFBLE1BQ2xDLENBQUM7QUFFRCxXQUFLLFdBQVcsaUJBQWlCLFNBQVMsTUFBTTtBQUM5QyxtQkFBVyxLQUFLLGtCQUFrQjtBQUFBLE1BQ3BDLENBQUM7QUFFRCxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxtQkFBVyxLQUFLLGdCQUFnQjtBQUFBLE1BQ2xDLENBQUM7QUFFRCxXQUFLLGNBQWMsaUJBQWlCLFNBQVMsTUFBTTtBQUNqRCxjQUFNLE9BQWdCLEtBQUssZ0JBQWdCLFlBQVksY0FBYztBQUNyRSxtQkFBVyxLQUFLLGtCQUFrQixJQUFJO0FBQUEsTUFDeEMsQ0FBQztBQUVELFdBQUssWUFBWSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssYUFBYSxDQUFDO0FBQ3BFLFdBQUssaUJBQWlCLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxjQUFjLENBQUM7QUFFMUUsV0FBSyxhQUFhLGlCQUFpQixTQUFTLE1BQU07QUFDaEQsYUFBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLG1CQUFXLEtBQUssa0JBQWtCLEtBQUs7QUFBQSxNQUN6QyxDQUFDO0FBRUQsV0FBSyxtQkFBbUIsaUJBQWlCLFNBQVMsTUFBTTtBQUN0RCxhQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsYUFBSyxhQUFhO0FBQUEsTUFDcEIsQ0FBQztBQUVELFdBQUssYUFBYSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2hELGFBQUssU0FBUyxVQUFVLElBQUksUUFBUTtBQUNwQyxtQkFBVyxLQUFLLFdBQVc7QUFBQSxNQUM3QixDQUFDO0FBRUQsV0FBSyxXQUFXLGlCQUFpQixTQUFTLE1BQU07QUFDOUMsYUFBSyxTQUFTLFVBQVUsSUFBSSxRQUFRO0FBQ3BDLGNBQU0sT0FBZ0IsS0FBSyxnQkFBZ0IsWUFBWSxjQUFjO0FBQ3JFLG1CQUFXLEtBQUssa0JBQWtCLElBQUk7QUFBQSxNQUN4QyxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsYUFBbUI7QUFDekIsaUJBQVcsR0FBRyxpQkFBaUIsQ0FBQyxNQUFNLEtBQUssZ0JBQWdCLENBQUMsQ0FBQztBQUM3RCxpQkFBVyxHQUFHLGVBQWUsQ0FBQyxPQUFPLEtBQUssWUFBWSxFQUFFLENBQUM7QUFDekQsaUJBQVcsR0FBRyxlQUFlLENBQUMsTUFBTSxLQUFLLGFBQWEsTUFBTSxDQUFDLENBQUM7QUFDOUQsaUJBQVcsR0FBRyxnQkFBZ0IsQ0FBQyxNQUFNLEtBQUssYUFBYSxPQUFPLENBQUMsQ0FBQztBQUNoRSxpQkFBVyxHQUFHLG9CQUFvQixDQUFDLFVBQVU7QUFDM0MsYUFBSyxRQUFRLGNBQWMsUUFBUSxhQUFhO0FBQUEsTUFDbEQsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLGVBQXFCO0FBQzNCLFdBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUN4QyxXQUFLLGVBQWUsVUFBVSxPQUFPLFFBQVE7QUFDN0MsaUJBQVcsS0FBSyxrQkFBa0IsSUFBSTtBQUFBLElBQ3hDO0FBQUEsSUFFUSxnQkFBc0I7QUFDNUIsV0FBSyxlQUFlLFVBQVUsSUFBSSxRQUFRO0FBQzFDLGlCQUFXLEtBQUssa0JBQWtCLEtBQUs7QUFBQSxJQUN6QztBQUFBLElBRVEsWUFBWSxJQUFxQjtBQUN2QyxZQUFNLE9BQU8scUJBQXFCLEVBQUU7QUFDcEMsVUFBSSxDQUFDLEtBQU07QUFDWCxXQUFLLGNBQWMsY0FBYyxLQUFLO0FBQ3RDLFdBQUssYUFBYSxjQUFjLEtBQUs7QUFDckMsV0FBSyxZQUFZLGNBQWMsS0FBSztBQUNwQyxXQUFLLGlCQUFpQixjQUFjLEtBQUs7QUFDekMsV0FBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQzNDLGlCQUFXLEtBQUssa0JBQWtCLElBQUk7QUFBQSxJQUN4QztBQUFBLElBRVEsYUFBYSxTQUFrQixHQUF1QjtBQUM1RCxXQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsV0FBSyxTQUFTLFVBQVUsT0FBTyxRQUFRO0FBRXZDLFVBQUksU0FBUztBQUNYLFlBQUksRUFBRSxTQUFTLFdBQVc7QUFDeEIsZUFBSyxVQUFVLGNBQWM7QUFDN0IsZUFBSyxTQUFTLGNBQWM7QUFDNUIsZUFBSyxRQUFRLGNBQ1g7QUFDRixlQUFLLFdBQVcsY0FBYztBQUM5QixlQUFLLFdBQVcsVUFBVSxPQUFPLFFBQVE7QUFBQSxRQUMzQyxPQUFPO0FBQ0wsZUFBSyxVQUFVLGNBQWM7QUFDN0IsZUFBSyxTQUFTLGNBQWM7QUFDNUIsZUFBSyxRQUFRLGNBQ1g7QUFDRixlQUFLLFdBQVcsY0FBYztBQUM5QixlQUFLLFdBQVcsVUFBVSxPQUFPLFFBQVE7QUFBQSxRQUMzQztBQUFBLE1BQ0YsT0FBTztBQUNMLGFBQUssVUFBVSxjQUFjO0FBQzdCLGFBQUssU0FBUyxjQUFjO0FBQzVCLGFBQUssUUFBUSxjQUNYO0FBQ0YsYUFBSyxXQUFXLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDeEM7QUFFQSxXQUFLLFNBQVMsY0FBYyxVQUFVLEVBQUUsS0FBSyx3QkFBd0IsRUFBRSxhQUFhLGlDQUFpQyxFQUFFLGdCQUFnQjtBQUFBLElBQ3pJO0FBQUEsSUFFUSxnQkFBZ0IsR0FBdUI7QUFDN0MsV0FBSyxjQUFjLEVBQUU7QUFFckIsVUFBSSxFQUFFLFdBQVcsU0FBUztBQUN4QixhQUFLLGFBQWEsVUFBVSxPQUFPLFFBQVE7QUFDM0MsYUFBSyxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ2xDO0FBQUEsTUFDRjtBQUVBLFdBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUN4QyxXQUFLLE9BQU8sVUFBVSxPQUFPLFFBQVE7QUFFckMsWUFBTSxNQUFNLFlBQVksRUFBRSxJQUFJO0FBQzlCLFdBQUssU0FBUyxjQUFjLElBQUk7QUFDaEMsV0FBSyxTQUFTLFVBQVUsT0FBTyxhQUFhLEVBQUUsU0FBUyxXQUFXO0FBRWxFLFdBQUssZUFBZSxjQUFjLEdBQUcsRUFBRSxXQUFXO0FBQ2xELFdBQUssZUFBZSxNQUFNLFFBQVEsR0FBRyxFQUFFLFdBQVc7QUFDbEQsV0FBSyxlQUFlLFVBQVUsT0FBTyxPQUFPLEVBQUUsY0FBYyxFQUFFO0FBRTlELFdBQUssWUFBWSxjQUFjLElBQUk7QUFDbkMsV0FBSyxVQUFVLGNBQWMsR0FBRyxFQUFFLE1BQU07QUFDeEMsV0FBSyxVQUFVLE1BQU0sUUFBUSxHQUFHLEVBQUUsTUFBTTtBQUN4QyxXQUFLLFVBQVUsVUFBVSxPQUFPLGFBQWEsRUFBRSxTQUFTLFdBQVc7QUFFbkUsV0FBSyxVQUFVLGNBQWMsR0FBRyxFQUFFLE1BQU07QUFDeEMsV0FBSyxVQUFVLE1BQU0sUUFBUSxHQUFHLEVBQUUsTUFBTTtBQUV4QyxXQUFLLFFBQVEsY0FBYyxHQUFHLEtBQUssTUFBTSxFQUFFLG9CQUFvQixHQUFHLENBQUM7QUFDbkUsV0FBSyxTQUFTLGNBQWMsR0FBRyxFQUFFLEtBQUs7QUFFdEMsV0FBSyxRQUFRLGNBQWMsRUFBRSxZQUFZLGFBQWE7QUFDdEQsV0FBSyxRQUFRLFVBQVUsT0FBTyxVQUFVLEVBQUUsU0FBUztBQUVuRCxVQUFJLEVBQUUsbUJBQW1CO0FBQ3ZCLGFBQUssY0FBYyxVQUFVLE9BQU8sUUFBUTtBQUM1QyxhQUFLLGNBQWMsY0FBYyxFQUFFLFNBQVMsWUFBWSxZQUFZO0FBQUEsTUFDdEU7QUFHQSxZQUFNLElBQUksRUFBRSxPQUFPO0FBQ25CLFlBQU0sSUFBSSxFQUFFLE9BQU87QUFDbkIsWUFBTSxLQUFLLEVBQUUsT0FBTztBQUNwQixXQUFLLGNBQWMsUUFBUSxPQUFPLEtBQUssTUFBTSxJQUFJLEdBQUcsQ0FBQztBQUNyRCxXQUFLLGFBQWEsUUFBUSxPQUFPLEtBQUssTUFBTSxJQUFJLEdBQUcsQ0FBQztBQUNwRCxXQUFLLFNBQVMsUUFBUSxPQUFPLEtBQUssTUFBTSxLQUFLLEdBQUcsQ0FBQztBQUNqRCxXQUFLLGVBQWUsY0FBYyxJQUFJLElBQUksSUFBSSxnQkFBZ0IsUUFBUSxDQUFDLENBQUMsSUFBSSxJQUFJLGFBQWE7QUFDN0YsV0FBSyxjQUFjLGNBQWMsR0FBRyxFQUFFLFFBQVEsQ0FBQyxDQUFDO0FBQ2hELFdBQUssVUFBVSxjQUFjLFdBQU0sR0FBRyxRQUFRLENBQUMsQ0FBQyxtQkFBUyxFQUFFLGVBQWUsUUFBUSxDQUFDLENBQUM7QUFHcEYsV0FBSyxZQUFZLFVBQVUsT0FBTyxVQUFVLENBQUMsRUFBRSxXQUFXO0FBRzFELFVBQUksRUFBRSxnQkFBZ0IsS0FBSyxFQUFFLGVBQWUsZUFBZSxVQUFVLEVBQUUsV0FBVyxXQUFXO0FBQzNGLGNBQU0sT0FBTyxlQUFlLEVBQUUsWUFBWTtBQUMxQyxhQUFLLFdBQVcsY0FBYyxpQ0FBNEIsRUFBRSxlQUFlLENBQUMsT0FBTyxlQUFlLE1BQU07QUFDeEcsYUFBSyxTQUFTLGNBQWMsS0FBSztBQUNqQyxhQUFLLFFBQVEsY0FBYyxLQUFLLGtCQUFrQixLQUFLLFlBQVksS0FBSztBQUN4RSxhQUFLLGFBQWEsVUFBVSxPQUFPLFFBQVE7QUFBQSxNQUM3QyxPQUFPO0FBQ0wsYUFBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDMUM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FUM1ZBLGlCQUFlLE9BQXNCO0FBQ25DLFFBQUksU0FBUyxTQUFTLFNBQVMsTUFBTSxPQUFPO0FBQzFDLFVBQUk7QUFDRixjQUFNLFNBQVMsTUFBTTtBQUFBLE1BQ3ZCLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLFNBQVM7QUFDM0IsU0FBSyxNQUFNLFFBQVE7QUFFbkIsUUFBSSxjQUFjO0FBRWxCLFVBQU0sV0FBVyxJQUFJLFNBQVMsS0FBSztBQUVuQyxVQUFNLE9BQU8sSUFBSSxlQUFBQyxRQUFPLEtBQUs7QUFBQSxNQUMzQixNQUFNLGVBQUFBLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE9BQU8sT0FBTztBQUFBLE1BQ2QsUUFBUSxPQUFPO0FBQUEsTUFDZixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLFlBQVksZUFBQUEsUUFBTyxNQUFNO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLFFBQVE7QUFBQSxJQUNsQixDQUFDO0FBR0QsU0FBSyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3ZELFFBQUUsZUFBZTtBQUFBLElBQ25CLENBQUM7QUFHRCxVQUFNLFNBQXFCO0FBQUEsTUFDekIsSUFBSSxRQUFRO0FBQ1YsZUFBTztBQUFBLFVBQ0wsUUFBUSxTQUFTO0FBQUEsVUFDakIsT0FBTyxTQUFTO0FBQUEsVUFDaEIsT0FBTyxTQUFTLGNBQWMsSUFBSSxJQUFJO0FBQUEsVUFDdEMsTUFBTSxTQUFTO0FBQUEsVUFDZixhQUFhLEtBQUssTUFBTSxTQUFTLFdBQVc7QUFBQSxVQUM1QyxRQUFRLEtBQUssTUFBTSxTQUFTLE1BQU07QUFBQSxVQUNsQyxRQUFRLEtBQUssTUFBTSxTQUFTLE1BQU07QUFBQSxVQUNsQyxtQkFBbUIsT0FBTyw0QkFBNEIsU0FBUyxNQUFNLEVBQUUsUUFBUSxDQUFDLENBQUM7QUFBQSxVQUNqRixhQUFhLFNBQVM7QUFBQSxVQUN0QixZQUFZLFNBQVMsYUFBYSxFQUFFO0FBQUEsVUFDcEMsUUFBUTtBQUFBLFlBQ04sR0FBRyxLQUFLLE1BQU0sU0FBUyxVQUFVO0FBQUEsWUFDakMsR0FBRyxLQUFLLE1BQU0sU0FBUyxVQUFVO0FBQUEsVUFDbkM7QUFBQSxVQUNBLFFBQVEsRUFBRSxHQUFHLFNBQVMsT0FBTztBQUFBLFFBQy9CO0FBQUEsTUFDRjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixtQkFBUyxlQUFlLEVBQUU7QUFBQSxRQUM1QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU0sTUFBTSxVQUFVO0FBQUEsTUFDN0I7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxVQUFVO0FBQUEsTUFDOUI7QUFBQSxNQUNBLFlBQVk7QUFDVixpQkFBUyxVQUFVO0FBQUEsTUFDckI7QUFBQSxNQUNBLGFBQWE7QUFDWCxpQkFBUyxXQUFXO0FBQUEsTUFDdEI7QUFBQSxNQUNBLHNCQUFzQjtBQUNwQixpQkFBUyxvQkFBb0I7QUFBQSxNQUMvQjtBQUFBLE1BQ0EsUUFBUSxNQUFlO0FBQ3JCLGlCQUFTLFFBQVEsSUFBSTtBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxVQUFVLFNBQWlDO0FBQ3pDLGlCQUFTLFVBQVUsT0FBTztBQUFBLE1BQzVCO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUFBLEVBQ2hCO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJlbnYiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
