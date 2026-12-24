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

  // ../tmp/pf-build-phaser-shim-QADUze/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-QADUze/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/StarScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/astrophysics.ts
  var FUSION_SHELLS = [
    {
      id: "hydrogen",
      symbol: "H",
      name: "Hydrogen Shell",
      reaction: "H \u2192 He",
      realTimescale: "~7 Million Years",
      durationSec: 13,
      tempLabel: "40 Million K",
      colorHex: "#38bdf8",
      colorNum: 3718648,
      glowHex: "#7dd3fc",
      radiusRatio: 1,
      gravityPull: 0.13,
      turbulence: 0.05,
      sweetSpotHalfWidth: 0.18,
      noteId: "hydrostatic"
    },
    {
      id: "helium",
      symbol: "He",
      name: "Helium Shell",
      reaction: "He \u2192 C",
      realTimescale: "~500,000 Years",
      durationSec: 11,
      tempLabel: "200 Million K",
      colorHex: "#facc15",
      colorNum: 16436245,
      glowHex: "#fef08a",
      radiusRatio: 0.86,
      gravityPull: 0.16,
      turbulence: 0.08,
      sweetSpotHalfWidth: 0.17
    },
    {
      id: "carbon",
      symbol: "C",
      name: "Carbon Shell",
      reaction: "C \u2192 Ne",
      realTimescale: "~600 Years",
      durationSec: 10,
      tempLabel: "800 Million K",
      colorHex: "#fb923c",
      colorNum: 16486972,
      glowHex: "#fed7aa",
      radiusRatio: 0.73,
      gravityPull: 0.19,
      turbulence: 0.11,
      sweetSpotHalfWidth: 0.16,
      noteId: "carbon_surge"
    },
    {
      id: "neon",
      symbol: "Ne",
      name: "Neon Shell",
      reaction: "Ne \u2192 O",
      realTimescale: "~1 Year",
      durationSec: 9,
      tempLabel: "1.5 Billion K",
      colorHex: "#f43f5e",
      colorNum: 16007006,
      glowHex: "#fda4af",
      radiusRatio: 0.6,
      gravityPull: 0.22,
      turbulence: 0.14,
      sweetSpotHalfWidth: 0.15
    },
    {
      id: "oxygen",
      symbol: "O",
      name: "Oxygen Shell",
      reaction: "O \u2192 Si",
      realTimescale: "~6 Months",
      durationSec: 8.5,
      tempLabel: "2.0 Billion K",
      colorHex: "#a855f7",
      colorNum: 11032055,
      glowHex: "#e9d5ff",
      radiusRatio: 0.47,
      gravityPull: 0.25,
      turbulence: 0.16,
      sweetSpotHalfWidth: 0.15
    },
    {
      id: "silicon",
      symbol: "Si",
      name: "Silicon Shell",
      reaction: "Si \u2192 Fe",
      realTimescale: "~1 Day!",
      durationSec: 8,
      tempLabel: "3.5 Billion K",
      colorHex: "#22d3ee",
      colorNum: 2282478,
      glowHex: "#a5f3fc",
      radiusRatio: 0.34,
      gravityPull: 0.28,
      turbulence: 0.19,
      sweetSpotHalfWidth: 0.14,
      noteId: "silicon_day"
    }
  ];
  var IRON_CORE_DEF = {
    id: "iron",
    symbol: "Fe",
    name: "Iron Core Collapse",
    reaction: "Fe absorbs energy!",
    realTimescale: "0.2 Seconds!",
    durationSec: 0.2,
    tempLabel: "10+ Billion K",
    colorHex: "#ef4444",
    colorNum: 15680580,
    glowHex: "#fecaca",
    radiusRatio: 0.21,
    gravityPull: 1,
    turbulence: 0.4,
    sweetSpotHalfWidth: 0.12
  };
  var TUTORIAL_SLIDES = [
    {
      id: "tut_1",
      tag: "TUTORIAL 1 OF 3 \u2022 THE COSMIC ONION",
      title: "Welcome, Supernova Astrophysicist!",
      body: "A giant star burns fuel in layers like a cosmic onion \u2014 starting with Hydrogen for millions of years, then Helium, Carbon, Neon, Oxygen, and Silicon in just ONE DAY.",
      fact: "Real-World Science: Each deeper layer is hotter and burns much faster than the one before it!"
    },
    {
      id: "tut_2",
      tag: "TUTORIAL 2 OF 3 \u2022 BALANCING THE STAR",
      title: "Gravity vs. Heat Pressure",
      body: "Gravity constantly pulls the star inward, while nuclear fusion pushes outward with heat. Use BOOST FUSION (push right) and VENT HEAT (pull left) to keep the white needle in the green sweet spot!",
      fact: "When a shell finishes fusing, tap IGNITE NEXT (or press Space) to lock in a bonus and enter the next deeper layer."
    },
    {
      id: "tut_3",
      tag: "TUTORIAL 3 OF 3 \u2022 THE 0.2-SECOND FINALE",
      title: "Brace for the Iron Core!",
      body: "When Silicon turns into Iron, fusion stops releasing energy. The core collapses in 0.2 seconds! We will slow down time so you can bounce off the Neutron Core, unleash the Neutrino Shockwave, and use Gravity Reversal to forge heavy elements.",
      fact: 'Tip: Hover or tap any "?" badge in the observatory HUD to see a plain-language definition anytime.'
    }
  ];
  var CONCEPT_NOTES = {
    hydrostatic: {
      id: "hydrostatic",
      tag: "FIELD NOTE \u2022 HYDROSTATIC EQUILIBRIUM",
      title: "The Tug-of-War Inside Every Star",
      body: "Stars stay round because two giant forces are tied: Gravity pulls all that gas inward, while Fusion Heat pushes outward. Keep the needle in the green zone to keep the star stable!",
      fact: 'Plain Language: "Hydrostatic Equilibrium" just means inward squeeze and outward push are perfectly balanced.'
    },
    carbon_surge: {
      id: "carbon_surge",
      tag: "FIELD NOTE \u2022 ACCELERATING COUNTDOWN",
      title: "From Millions of Years to Centuries!",
      body: "Carbon fusion runs way hotter than Hydrogen, so the star burns through it in only ~600 years! Watch out for Gravity Spikes and Thermal Flares \u2014 counter them with Boost Fusion or Vent Heat.",
      fact: "Real-World Fact: Every carbon atom in your body was forged inside a star just like this one."
    },
    silicon_day: {
      id: "silicon_day",
      tag: "FIELD NOTE \u2022 FINAL DAY OF FUSION",
      title: "Silicon Burns in Just One Day!",
      body: "You have reached the final fusion shell! Silicon fuses into Iron at 3.5 billion degrees Kelvin. In real life, this entire shell burns out in about 24 hours \u2014 get ready for core collapse!",
      fact: "Warning: Iron is stellar ash. Once an Iron core builds up, the star can no longer hold itself up."
    },
    iron_collapse: {
      id: "iron_collapse",
      tag: "CRITICAL ALERT \u2022 0.2-SECOND COLLAPSE",
      title: "Iron Core Collapse & Neutron Bounce!",
      body: "Iron absorbs energy instead of making it! With outward heat gone, the core slams inward at 25% the speed of light. Time is now in slow-motion: hit BOUNCE CORE right when the shrinking ring enters the golden target!",
      fact: 'Plain Language: "Neutron Degeneracy Pressure" is the quantum wall that stops neutrons from being squished into the same spot \u2014 making the collapsing core rebound like a super-dense trampoline!'
    },
    neutrino_wave: {
      id: "neutrino_wave",
      tag: "FIELD NOTE \u2022 NEUTRINO-DRIVEN SHOCKWAVE",
      title: "Ghost Particles Tear the Star Apart!",
      body: "The bounced shockwave briefly stalls under falling outer layers \u2014 until trillions of tiny ghost particles called NEUTRINOS flood out from the new neutron star! Rapidly tap NEUTRINO WAVE to blast the shockwave through every shell!",
      fact: "Real-World Fact: 99% of a supernova's energy escapes as neutrinos \u2014 even though a neutrino can pass through light-years of solid lead!"
    },
    gravity_reversal: {
      id: "gravity_reversal",
      tag: "FIELD NOTE \u2022 GRAVITY REVERSAL HARVEST",
      title: "Pull Escaping Matter Back to Forge Gold!",
      body: "The shockwave is racing outward! Fast glowing particles are trying to escape too soon. Tap GRAVITY REVERSE (3 charges) to briefly pull escaping particles back into the blazing shockwave front, forging Gold, Silver, and Platinum!",
      fact: "Real-World Fact: Supernovae and neutron-star collisions seed the galaxy with the heavy elements that build planets, jewelry, and life."
    }
  };
  var TOOLTIPS = {
    fusion: {
      id: "fusion",
      title: "Nuclear Fusion Shell",
      body: "Crushing lighter atoms together (like Hydrogen into Helium) releases huge heat that holds the star up against gravity."
    },
    gravity: {
      id: "gravity",
      title: "Inward Gravity",
      body: "The star's massive weight constantly tries to crush the core inward. Use BOOST FUSION to push back!"
    },
    thermal_pressure: {
      id: "thermal_pressure",
      title: "Outward Heat Pressure",
      body: "Hot plasma from fusion pushes outward. Too much heat destabilizes the shell \u2014 use VENT HEAT to cool it down."
    },
    stability: {
      id: "stability",
      title: "Star Stability",
      body: "Measures how well the star stays in balance. Keep the needle in the green Equilibrium zone so Stability stays high!"
    },
    yield: {
      id: "yield",
      title: "Supernova Yield (Score)",
      body: 'Measures the total energy and heavy elements forged. Real astronomers measure supernovae in "Foe" (10\u2074\u2074 Joules)!'
    }
  };
  var HEAVY_ELEMENTS_POOL = [
    "Oxygen (O)",
    "Silicon (Si)",
    "Iron (Fe)",
    "Nickel-56 (Ni)",
    "Copper (Cu)",
    "Silver (Ag)",
    "Gold (Au)",
    "Platinum (Pt)",
    "Uranium (U)"
  ];
  var VICTORY_FACTS = [
    "The iron in your blood and the calcium in your bones were forged inside massive stars that exploded billions of years ago!",
    "A single core-collapse supernova briefly outshines an entire galaxy of 100 billion stars!",
    "The crushed center left behind becomes a Neutron Star \u2014 so dense that a single teaspoon of it weighs as much as Mount Everest!"
  ];

  // src/scenes/StarScene.ts
  var StarScene = class extends import_phaser.default.Scene {
    audio;
    storage;
    callbacks;
    // Display objects
    bgImage;
    bgStarGfx;
    coronaSprite;
    starGfx;
    fxGfx;
    shockwaveSprite;
    shockwaveSprite2;
    flashRect;
    shellLabels = [];
    // Layout
    cx = 640;
    cy = 360;
    starMaxRadius = 170;
    bgStars = [];
    // Simulation state
    screen = "title";
    phase = "title";
    simPaused = false;
    elapsed = 0;
    // Fusion state
    shellIndex = 0;
    countdown = FUSION_SHELLS[0].durationSec;
    shellProgress = 0;
    equilibrium = 0.5;
    stability = 100;
    score = 0;
    yieldFoe = 0.2;
    surge = { active: false, type: "gravity_spike", label: "", force: 0, timeLeft: 0 };
    surgeCooldown = 3.2;
    // Iron Collapse & Supernova Finale state
    ironTimerMs = 200;
    bounceRingProgress = 0;
    // 0 (outer) -> 1 (center), sweet spot 0.68..0.88
    bounceAttempted = false;
    bounceRating = "N/A";
    bounceMultiplier = 1;
    neutrinoCharge = 0;
    neutrinoTimeLeft = 6.5;
    shockwaveRadius = 0;
    shockwaveSpeed = 160;
    harvestTimeLeft = 7.5;
    gravityCharges = 3;
    gravityReverseTimer = 0;
    particlesReclaimed = 0;
    summary = null;
    // Visual juice
    hitstopTimer = 0;
    flashAlpha = 0;
    bannerText = "";
    bannerTone = "";
    bannerTimer = 0;
    hudEmitAccum = 0;
    shownNotes = /* @__PURE__ */ new Set();
    particles = [];
    // Controls state (keyboard + UI buttons + gamepad)
    inputBoost = false;
    inputVent = false;
    uiBoost = false;
    uiVent = false;
    gpPrevAction = false;
    keyW;
    keyS;
    keyUp;
    keyDown;
    keySpace;
    keyE;
    keyG;
    keyR;
    onResizeBound;
    constructor() {
      super({ key: "StarScene" });
    }
    bindServices(audio, storage, callbacks) {
      this.audio = audio;
      this.storage = storage;
      this.callbacks = callbacks;
    }
    preload() {
      this.load.image("bg_nebula", "assets/backgrounds/deep_space_nebula.png");
      this.load.image("star_corona", "assets/sprites/star_corona.png");
      this.load.image("shockwave_ring", "assets/sprites/shockwave_ring.png");
    }
    init() {
      this.screen = "title";
      this.phase = "title";
      this.simPaused = false;
      this.hitstopTimer = 0;
      this.flashAlpha = 0;
      this.uiBoost = false;
      this.uiVent = false;
      this.summary = null;
    }
    create() {
      this.particles = [];
      this.shellLabels = [];
      this.shownNotes.clear();
      this.simPaused = false;
      this.hitstopTimer = 0;
      this.flashAlpha = 0;
      this.uiBoost = false;
      this.uiVent = false;
      this.bgStars = [];
      for (let i = 0; i < 72; i++) {
        this.bgStars.push({
          nx: i * 73.13 % 100 / 100,
          ny: i * 41.79 % 100 / 100,
          size: 1 + i % 3 * 0.65,
          phase: i * 0.9,
          speed: 1.2 + i % 5 * 0.45
        });
      }
      this.bgImage = this.add.image(0, 0, "bg_nebula").setOrigin(0.5).setDepth(0);
      this.bgStarGfx = this.add.graphics().setDepth(1);
      this.coronaSprite = this.add.image(0, 0, "star_corona").setOrigin(0.5).setDepth(2).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.75);
      this.starGfx = this.add.graphics().setDepth(3);
      this.shockwaveSprite = this.add.image(0, 0, "shockwave_ring").setOrigin(0.5).setDepth(4).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0).setScale(0.1);
      this.shockwaveSprite2 = this.add.image(0, 0, "shockwave_ring").setOrigin(0.5).setDepth(4).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0).setScale(0.1);
      this.fxGfx = this.add.graphics().setDepth(5);
      const allShells = [...FUSION_SHELLS, IRON_CORE_DEF];
      for (let i = 0; i < allShells.length; i++) {
        const lbl = this.add.text(0, 0, allShells[i].symbol, {
          fontFamily: '"Space Mono", monospace',
          fontSize: "13px",
          fontStyle: "bold",
          color: "#ffffff",
          stroke: "#030712",
          strokeThickness: 4
        }).setOrigin(0.5).setDepth(6);
        this.shellLabels.push(lbl);
      }
      this.flashRect = this.add.rectangle(0, 0, 100, 100, 16777215, 0).setOrigin(0.5).setDepth(10).setBlendMode(import_phaser.default.BlendModes.ADD);
      if (this.input.keyboard) {
        this.keyW = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W);
        this.keyS = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S);
        this.keyUp = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.UP);
        this.keyDown = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.DOWN);
        this.keySpace = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE);
        this.keyE = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.E);
        this.keyG = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.G);
        this.keyR = this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.R);
        this.input.keyboard.on("keydown-SPACE", () => this.handlePrimaryAction());
        this.input.keyboard.on("keydown-E", () => this.handlePrimaryAction());
        this.input.keyboard.on("keydown-G", () => this.handleGravityReverseAction());
        this.input.keyboard.on("keydown-R", () => this.handleGravityReverseAction());
      }
      this.updateLayout(this.scale.width, this.scale.height);
      this.onResizeBound = (gameSize) => {
        this.updateLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
      });
      this.emitHud();
    }
    updateLayout(w, h) {
      const safeW = Math.max(320, w);
      const safeH = Math.max(240, h);
      this.cx = safeW * 0.5;
      const verticalOffset = safeH < 500 ? -12 : -22;
      this.cy = safeH * 0.48 + verticalOffset;
      const minDim = Math.min(safeW, safeH);
      this.starMaxRadius = import_phaser.default.Math.Clamp(minDim * 0.27, 88, 195);
      if (this.bgImage) {
        this.bgImage.setPosition(safeW * 0.5, safeH * 0.5);
        const scaleX = safeW / this.bgImage.width;
        const scaleY = safeH / this.bgImage.height;
        this.bgImage.setScale(Math.max(scaleX, scaleY) * 1.04);
      }
      if (this.coronaSprite) {
        this.coronaSprite.setPosition(this.cx, this.cy);
      }
      if (this.shockwaveSprite) {
        this.shockwaveSprite.setPosition(this.cx, this.cy);
        this.shockwaveSprite2.setPosition(this.cx, this.cy);
      }
      if (this.flashRect) {
        this.flashRect.setPosition(safeW * 0.5, safeH * 0.5);
        this.flashRect.setSize(safeW, safeH);
      }
    }
    // --- Public API for HUD & window.game ---
    startNewMission(showFirstNote) {
      this.screen = "playing";
      this.phase = "fusion";
      this.simPaused = false;
      this.shellIndex = 0;
      this.countdown = FUSION_SHELLS[0].durationSec;
      this.shellProgress = 0;
      this.equilibrium = 0.5;
      this.stability = 100;
      this.score = 0;
      this.yieldFoe = 0.25;
      this.surge = { active: false, type: "gravity_spike", label: "", force: 0, timeLeft: 0 };
      this.surgeCooldown = 4;
      this.ironTimerMs = 200;
      this.bounceRingProgress = 0;
      this.bounceAttempted = false;
      this.bounceRating = "N/A";
      this.bounceMultiplier = 1;
      this.neutrinoCharge = 0;
      this.neutrinoTimeLeft = 6.5;
      this.shockwaveRadius = 0;
      this.harvestTimeLeft = 7.5;
      this.gravityCharges = 3;
      this.gravityReverseTimer = 0;
      this.particlesReclaimed = 0;
      this.summary = null;
      this.bannerText = "";
      this.bannerTimer = 0;
      this.particles = [];
      this.shownNotes.clear();
      this.shockwaveSprite?.setAlpha(0).setScale(0.1);
      this.shockwaveSprite2?.setAlpha(0).setScale(0.1);
      this.audio?.play("shell_transition", { volume: 0.65 });
      if (showFirstNote) {
        this.maybeTriggerNote("hydrostatic");
      }
      this.emitHud();
    }
    setPaused(paused) {
      this.simPaused = paused;
      if (paused) {
        this.uiBoost = false;
        this.uiVent = false;
      }
      this.emitHud();
    }
    setBoostHeld(held) {
      this.uiBoost = held;
      if (held && this.phase === "fusion" && !this.simPaused) {
        this.audio?.play("fusion_boost", { volume: 0.45, minGapMs: 220, jitter: 0.08 });
      }
    }
    setVentHeld(held) {
      this.uiVent = held;
      if (held && this.phase === "fusion" && !this.simPaused) {
        this.audio?.play("vent_heat", { volume: 0.45, minGapMs: 220, jitter: 0.08 });
      }
    }
    handlePrimaryAction() {
      if (this.simPaused || this.screen !== "playing") return;
      if (this.phase === "fusion") {
        if (this.shellProgress >= 0.999 || this.countdown <= 0.01) {
          this.advanceShell(true);
        }
        return;
      }
      if (this.phase === "iron_bounce") {
        this.attemptNeutronBounce();
        return;
      }
      if (this.phase === "neutrino_wave") {
        this.pumpNeutrinoWave();
        return;
      }
      if (this.phase === "gravity_harvest") {
        this.handleGravityReverseAction();
      }
    }
    handleGravityReverseAction() {
      if (this.simPaused || this.screen !== "playing") return;
      if (this.phase !== "gravity_harvest") return;
      if (this.gravityCharges <= 0 || this.gravityReverseTimer > 0.15) return;
      this.gravityCharges -= 1;
      this.gravityReverseTimer = 1.45;
      this.audio?.play("gravity_reverse", { volume: 0.85 });
      this.cameras.main.shake(180, 6e-3);
      this.showBanner("GRAVITY REVERSAL ACTIVE \u2014 PULLING MATTER INWARD!", "info", 1.6);
      this.emitHud();
    }
    skipToIronCollapseForTest() {
      if (this.screen !== "playing") {
        this.startNewMission(false);
      }
      this.shellIndex = FUSION_SHELLS.length - 1;
      this.enterIronCollapse();
    }
    getPublicState() {
      return {
        screen: this.screen,
        phase: this.phase,
        score: Math.round(this.score),
        lives: Math.max(0, Math.ceil(this.stability / 34)),
        shellIndex: this.shellIndex,
        stability: Math.round(this.stability),
        equilibrium: Number(this.equilibrium.toFixed(3)),
        countdown: Number(this.countdown.toFixed(2)),
        player: { x: Math.round(this.cx), y: Math.round(this.cy) }
      };
    }
    // --- Main Update Loop ---
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.elapsed += dt;
      this.pollInputs();
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.renderScene(dt);
        return;
      }
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.9);
      }
      if (this.bannerTimer > 0) {
        this.bannerTimer = Math.max(0, this.bannerTimer - dt);
        if (this.bannerTimer <= 0) {
          this.bannerText = "";
          this.bannerTone = "";
        }
      }
      if (!this.simPaused && this.screen === "playing") {
        if (this.phase === "fusion") {
          this.updateFusionPhase(dt);
        } else if (this.phase === "iron_bounce") {
          this.updateIronBouncePhase(dt);
        } else if (this.phase === "neutrino_wave") {
          this.updateNeutrinoWavePhase(dt);
        } else if (this.phase === "gravity_harvest") {
          this.updateGravityHarvestPhase(dt);
        }
      }
      this.updateParticles(dt);
      this.renderScene(dt);
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.05) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }
    pollInputs() {
      let gpBoost = false;
      let gpVent = false;
      let gpAction = false;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) {
        if (!pad) continue;
        const axisY = pad.axes[1] ?? 0;
        if (axisY < -0.35 || pad.buttons[12]?.pressed || pad.buttons[7]?.pressed) gpBoost = true;
        if (axisY > 0.35 || pad.buttons[13]?.pressed || pad.buttons[6]?.pressed) gpVent = true;
        if (pad.buttons[0]?.pressed || pad.buttons[2]?.pressed) gpAction = true;
      }
      if (gpAction && !this.gpPrevAction) {
        this.handlePrimaryAction();
      }
      this.gpPrevAction = gpAction;
      this.inputBoost = Boolean(this.uiBoost || this.keyW?.isDown || this.keyUp?.isDown || gpBoost);
      this.inputVent = Boolean(this.uiVent || this.keyS?.isDown || this.keyDown?.isDown || gpVent);
    }
    // --- Phase 1: Concentric Fusion Shells ---
    updateFusionPhase(dt) {
      const shell = FUSION_SHELLS[this.shellIndex];
      if (this.countdown > 0) {
        this.countdown = Math.max(0, this.countdown - dt);
        this.shellProgress = import_phaser.default.Math.Clamp(1 - this.countdown / shell.durationSec, 0, 1);
      }
      if (this.shellIndex >= 2) {
        if (this.surge.active) {
          this.surge.timeLeft -= dt;
          if (this.surge.timeLeft <= 0) {
            this.surge.active = false;
            this.surgeCooldown = 3.2 - this.shellIndex * 0.25;
          }
        } else {
          this.surgeCooldown -= dt;
          if (this.surgeCooldown <= 0 && this.countdown > 2) {
            const isGravity = Math.sin(this.elapsed * 3.7 + this.shellIndex) >= 0;
            this.surge = {
              active: true,
              type: isGravity ? "gravity_spike" : "thermal_flare",
              label: isGravity ? "GRAVITY SPIKE \u2014 BOOST FUSION!" : "THERMAL FLARE \u2014 VENT HEAT!",
              force: isGravity ? -0.17 : 0.19,
              timeLeft: 2.3
            };
            this.audio?.play("warning_chime", { volume: 0.65 });
            this.showBanner(this.surge.label, "warn", 2.2);
          }
        }
      }
      const naturalOsc = Math.sin(this.elapsed * (1.7 + this.shellIndex * 0.35)) * shell.turbulence;
      let deltaEq = -shell.gravityPull + naturalOsc;
      if (this.surge.active) {
        deltaEq += this.surge.force;
      }
      if (this.inputBoost) {
        deltaEq += 0.44;
        this.spawnFusionParticles(1, shell.colorNum, 1);
      }
      if (this.inputVent) {
        deltaEq -= 0.44;
        this.spawnFusionParticles(1, 10980346, -1);
      }
      this.equilibrium = import_phaser.default.Math.Clamp(this.equilibrium + deltaEq * dt, 0.02, 0.98);
      const distFromCenter = Math.abs(this.equilibrium - 0.5);
      const inSweet = distFromCenter <= shell.sweetSpotHalfWidth;
      if (inSweet) {
        this.stability = Math.min(100, this.stability + 4.5 * dt);
        const mult = 1 + this.shellIndex * 0.35;
        this.score += 48 * mult * dt;
        this.yieldFoe += 0.025 * mult * dt;
      } else {
        const severity = (distFromCenter - shell.sweetSpotHalfWidth) / (0.5 - shell.sweetSpotHalfWidth);
        this.stability = Math.max(0, this.stability - (11 + severity * 20) * dt);
        if (this.stability < 35 && this.bannerTimer <= 0) {
          this.showBanner(
            this.equilibrium < 0.5 ? "CORE COMPRESSING \u2014 BOOST FUSION!" : "OVERHEATING \u2014 VENT HEAT!",
            "warn",
            1.2
          );
        }
      }
      if (Math.random() < 0.32) {
        this.spawnFusionParticles(1, shell.colorNum, 0.6);
      }
      if (this.stability <= 0) {
        this.triggerFailure(
          this.equilibrium < 0.5 ? "Gravity crushed the star before Iron could form! Use BOOST FUSION to push back against inward gravity." : "Runaway thermal pressure blew the outer shell apart prematurely! Use VENT HEAT to keep temperature balanced."
        );
        return;
      }
      if (this.countdown <= 0) {
        if (this.bannerTimer <= 0) {
          this.showBanner(
            this.shellIndex < FUSION_SHELLS.length - 1 ? "SHELL COMPLETE \u2014 TAP IGNITE NEXT [SPACE]!" : "SILICON EXHAUSTED \u2014 IGNITE IRON CORE!",
            "info",
            1.2
          );
        }
      }
    }
    advanceShell(manualBonus) {
      if (manualBonus) {
        this.score += 180 + this.shellIndex * 60;
        this.yieldFoe += 0.08;
      }
      this.flashAlpha = 0.45;
      this.cameras.main.shake(180, 7e-3);
      this.audio?.play("shell_transition", { volume: 0.78 });
      const currColor = FUSION_SHELLS[this.shellIndex].colorNum;
      for (let i = 0; i < 24; i++) {
        this.spawnFusionParticles(1, currColor, 1.8);
      }
      this.shellIndex += 1;
      this.surge.active = false;
      this.equilibrium = 0.5;
      if (this.shellIndex < FUSION_SHELLS.length) {
        const next = FUSION_SHELLS[this.shellIndex];
        this.countdown = next.durationSec;
        this.shellProgress = 0;
        this.showBanner(`IGNITED ${next.name.toUpperCase()} (${next.realTimescale})`, "info", 2);
        if (next.noteId) {
          this.maybeTriggerNote(next.noteId);
        }
      } else {
        this.enterIronCollapse();
      }
      this.emitHud();
    }
    // --- Phase 2: Iron Core Collapse & Neutron Degeneracy Bounce (0.2s in Slow-Mo!) ---
    enterIronCollapse() {
      this.phase = "iron_bounce";
      this.ironTimerMs = 200;
      this.bounceRingProgress = 0.05;
      this.bounceAttempted = false;
      this.bounceRating = "N/A";
      this.audio?.play("iron_alarm", { volume: 0.85 });
      this.cameras.main.shake(320, 0.011);
      this.showBanner("IRON CORE FORMED \u2014 COLLAPSING AT 25% LIGHT SPEED!", "warn", 2.6);
      this.maybeTriggerNote("iron_collapse");
      this.emitHud();
    }
    updateIronBouncePhase(dt) {
      const collapseRate = 1 / 4.4;
      this.bounceRingProgress += dt * collapseRate;
      this.ironTimerMs = Math.max(0, 200 * (1 - this.bounceRingProgress));
      if (Math.random() < 0.75) {
        const angle = Math.random() * Math.PI * 2;
        const dist = this.starMaxRadius * (0.4 + Math.random() * 0.65);
        this.particles.push({
          x: this.cx + Math.cos(angle) * dist,
          y: this.cy + Math.sin(angle) * dist,
          vx: -Math.cos(angle) * 185,
          vy: -Math.sin(angle) * 185,
          radius: 2.2 + Math.random() * 2,
          color: 16557477,
          alpha: 0.9,
          life: 0,
          maxLife: 0.55,
          kind: "spark"
        });
      }
      if (this.bounceRingProgress >= 1 && !this.bounceAttempted) {
        this.bounceAttempted = true;
        this.bounceRating = "MISSED";
        this.bounceMultiplier = 0.85;
        this.completeNeutronBounce();
      }
    }
    attemptNeutronBounce() {
      if (this.bounceAttempted) return;
      this.bounceAttempted = true;
      const diff = Math.abs(this.bounceRingProgress - 0.78);
      if (diff <= 0.075) {
        this.bounceRating = "PERFECT";
        this.bounceMultiplier = 1.65;
        this.score += 650;
        this.yieldFoe += 0.45;
        this.showBanner("PERFECT NEUTRON DEGENERACY BOUNCE! (\xD71.65)", "info", 2.2);
      } else if (diff <= 0.16) {
        this.bounceRating = "GREAT";
        this.bounceMultiplier = 1.3;
        this.score += 400;
        this.yieldFoe += 0.28;
        this.showBanner("GREAT CORE REBOUND! (\xD71.30)", "info", 2);
      } else {
        this.bounceRating = "GOOD";
        this.bounceMultiplier = 1.05;
        this.score += 200;
        this.yieldFoe += 0.15;
        this.showBanner("CORE REBOUNDED OFF NEUTRON WALL!", "info", 1.8);
      }
      this.completeNeutronBounce();
    }
    completeNeutronBounce() {
      this.audio?.play("neutron_bounce", { volume: 0.9 });
      this.hitstopTimer = 0.09;
      this.flashAlpha = 0.92;
      this.cameras.main.shake(380, 0.018);
      this.phase = "neutrino_wave";
      this.neutrinoCharge = 0.18;
      this.neutrinoTimeLeft = 6.5;
      this.maybeTriggerNote("neutrino_wave");
      this.emitHud();
    }
    // --- Phase 3: Neutrino-Driven Shockwave ---
    updateNeutrinoWavePhase(dt) {
      this.neutrinoTimeLeft = Math.max(0, this.neutrinoTimeLeft - dt);
      this.neutrinoCharge = Math.max(0.1, this.neutrinoCharge - 0.09 * dt);
      if (Math.random() < 0.65) {
        const a = Math.random() * Math.PI * 2;
        this.particles.push({
          x: this.cx + Math.cos(a) * 18,
          y: this.cy + Math.sin(a) * 18,
          vx: Math.cos(a) * (240 + Math.random() * 140),
          vy: Math.sin(a) * (240 + Math.random() * 140),
          radius: 2.3,
          color: 6809849,
          alpha: 0.95,
          life: 0,
          maxLife: 0.65,
          kind: "neutrino"
        });
      }
      if (this.neutrinoCharge >= 1 || this.neutrinoTimeLeft <= 0) {
        this.unleashShockwave();
      }
    }
    pumpNeutrinoWave() {
      this.neutrinoCharge = Math.min(1, this.neutrinoCharge + 0.17);
      this.score += 35;
      this.audio?.play("fusion_boost", { volume: 0.6, rate: 1.15 + this.neutrinoCharge * 0.5, minGapMs: 70 });
      this.cameras.main.shake(70, 5e-3);
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        this.particles.push({
          x: this.cx + Math.cos(a) * 20,
          y: this.cy + Math.sin(a) * 20,
          vx: Math.cos(a) * 320,
          vy: Math.sin(a) * 320,
          radius: 3,
          color: 10875900,
          alpha: 1,
          life: 0,
          maxLife: 0.55,
          kind: "neutrino"
        });
      }
      if (this.neutrinoCharge >= 1) {
        this.unleashShockwave();
      }
      this.emitHud();
    }
    unleashShockwave() {
      this.phase = "gravity_harvest";
      this.shockwaveRadius = this.starMaxRadius * 0.25;
      this.shockwaveSpeed = 85;
      this.harvestTimeLeft = 7.5;
      this.gravityCharges = 3;
      this.gravityReverseTimer = 0;
      this.particlesReclaimed = 0;
      this.audio?.play("neutrino_shockwave", { volume: 0.95 });
      this.hitstopTimer = 0.08;
      this.flashAlpha = 1;
      this.cameras.main.shake(520, 0.024);
      const elemColors = [16498468, 16638023, 3718648, 16486972, 15235577, 3462041];
      for (let i = 0; i < 48; i++) {
        const a = i / 48 * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
        const spd = 95 + Math.random() * 115;
        this.particles.push({
          x: this.cx + Math.cos(a) * (this.starMaxRadius * 0.35),
          y: this.cy + Math.sin(a) * (this.starMaxRadius * 0.35),
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 4.5 + Math.random() * 2.5,
          color: elemColors[i % elemColors.length],
          alpha: 1,
          life: 0,
          maxLife: 8.5,
          kind: "element",
          reclaimed: false,
          superheated: false
        });
      }
      this.showBanner("SHOCKWAVE UNLEASHED! USE GRAVITY REVERSAL TO FORGE GOLD!", "info", 2.5);
      this.maybeTriggerNote("gravity_reversal");
      this.emitHud();
    }
    // --- Phase 4: Gravity Reversal Heavy-Element Harvest ---
    updateGravityHarvestPhase(dt) {
      this.harvestTimeLeft = Math.max(0, this.harvestTimeLeft - dt);
      this.shockwaveRadius += this.shockwaveSpeed * dt;
      this.shockwaveSpeed = Math.min(180, this.shockwaveSpeed + 10 * dt);
      if (this.gravityReverseTimer > 0) {
        this.gravityReverseTimer = Math.max(0, this.gravityReverseTimer - dt);
      }
      if (this.harvestTimeLeft > 1.5 && Math.random() < 0.25) {
        const a = Math.random() * Math.PI * 2;
        this.particles.push({
          x: this.cx + Math.cos(a) * (this.shockwaveRadius * 0.9),
          y: this.cy + Math.sin(a) * (this.shockwaveRadius * 0.9),
          vx: Math.cos(a) * 145,
          vy: Math.sin(a) * 145,
          radius: 4.5,
          color: 3718648,
          alpha: 1,
          life: 0,
          maxLife: 6,
          kind: "element",
          reclaimed: false,
          superheated: false
        });
      }
      if (this.harvestTimeLeft <= 0) {
        this.finishVictory();
      }
    }
    finishVictory() {
      this.phase = "victory";
      this.screen = "gameover";
      this.audio?.play("victory_fanfare", { volume: 0.85 });
      const finalYield = Number((this.yieldFoe * this.bounceMultiplier).toFixed(2));
      const finalScore = Math.round(this.score * this.bounceMultiplier);
      let grade = "C";
      if (finalScore >= 2400) grade = "S";
      else if (finalScore >= 1800) grade = "A";
      else if (finalScore >= 1200) grade = "B";
      const numElements = import_phaser.default.Math.Clamp(
        4 + Math.floor(this.particlesReclaimed / 5) + (this.bounceRating === "PERFECT" ? 2 : 0),
        4,
        HEAVY_ELEMENTS_POOL.length
      );
      const elementsForged = HEAVY_ELEMENTS_POOL.slice(0, numElements);
      const isNewBest = finalScore > this.storage.data.highScore;
      if (isNewBest) {
        this.storage.data.highScore = finalScore;
      }
      if (finalYield > this.storage.data.bestYieldFoe) {
        this.storage.data.bestYieldFoe = finalYield;
      }
      this.storage.data.runsCompleted += 1;
      void this.storage.saveNow();
      const fact = VICTORY_FACTS[this.storage.data.runsCompleted % VICTORY_FACTS.length];
      this.summary = {
        won: true,
        grade,
        title: "CORE-COLLAPSE SUPERNOVA COMPLETE!",
        message: `Your 20-solar-mass star collapsed in 0.2 seconds, rebounded off Neutron Degeneracy Pressure (${this.bounceRating}), and blasted ${elementsForged.length} heavy elements across the galaxy!`,
        yieldFoe: finalYield,
        bounceRating: this.bounceRating,
        particlesReclaimed: this.particlesReclaimed,
        score: finalScore,
        elementsForged,
        realWorldFact: fact,
        isNewBest
      };
      this.emitHud();
    }
    triggerFailure(reason) {
      this.phase = "failed";
      this.screen = "gameover";
      this.audio?.play("iron_alarm", { volume: 0.7 });
      this.cameras.main.shake(300, 0.015);
      this.summary = {
        won: false,
        grade: "F",
        title: "PREMATURE STELLAR INSTABILITY",
        message: reason,
        yieldFoe: Number(this.yieldFoe.toFixed(2)),
        bounceRating: "N/A",
        particlesReclaimed: 0,
        score: Math.round(this.score),
        elementsForged: FUSION_SHELLS.slice(0, this.shellIndex + 1).map((s) => `${s.name.split(" ")[0]} (${s.symbol})`),
        realWorldFact: "Real-World Science: Maintaining Hydrostatic Equilibrium (Gravity vs. Heat) is what lets a massive star live long enough to forge an Iron core!",
        isNewBest: false
      };
      this.emitHud();
    }
    // --- Particles & Helpers ---
    spawnFusionParticles(count, color, speedMult) {
      const activeRadius = this.starMaxRadius * FUSION_SHELLS[Math.min(this.shellIndex, FUSION_SHELLS.length - 1)].radiusRatio;
      for (let i = 0; i < count; i++) {
        if (this.particles.length > 180) break;
        const a = Math.random() * Math.PI * 2;
        const r = activeRadius * (0.75 + Math.random() * 0.25);
        const spd = (32 + Math.random() * 55) * speedMult;
        this.particles.push({
          x: this.cx + Math.cos(a) * r,
          y: this.cy + Math.sin(a) * r,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 2 + Math.random() * 2.2,
          color,
          alpha: 0.85,
          life: 0,
          maxLife: 0.8 + Math.random() * 0.5,
          kind: "fusion"
        });
      }
    }
    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        if (p.kind === "element" && this.phase === "gravity_harvest") {
          const dx = this.cx - p.x;
          const dy = this.cy - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (this.gravityReverseTimer > 0) {
            const pull = 390;
            p.vx += dx / dist * pull * dt;
            p.vy += dy / dist * pull * dt;
            p.vx *= 0.96;
            p.vy *= 0.96;
            if (!p.reclaimed && dist < Math.max(this.shockwaveRadius * 0.95, this.starMaxRadius * 0.85)) {
              p.reclaimed = true;
              p.superheated = true;
              p.color = 16638023;
              p.radius = 6.2;
              this.particlesReclaimed += 1;
              this.score += 55;
              this.yieldFoe += 0.04;
            }
          }
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha = p.kind === "element" ? 0.95 : Math.max(0, 1 - p.life / p.maxLife);
      }
    }
    maybeTriggerNote(noteId) {
      if (!this.storage?.data.autoNotes) return;
      if (this.shownNotes.has(noteId)) return;
      const note = CONCEPT_NOTES[noteId];
      if (!note) return;
      this.shownNotes.add(noteId);
      this.simPaused = true;
      this.callbacks?.onConceptNote(note);
    }
    showBanner(text, tone, duration) {
      this.bannerText = text;
      this.bannerTone = tone;
      this.bannerTimer = duration;
    }
    // --- Rendering ---
    renderScene(dt) {
      const w = this.scale.width;
      const h = this.scale.height;
      this.bgStarGfx.clear();
      for (const s of this.bgStars) {
        const a = 0.28 + 0.55 * (0.5 + 0.5 * Math.sin(this.elapsed * s.speed + s.phase));
        this.bgStarGfx.fillStyle(14870768, a);
        this.bgStarGfx.fillCircle(s.nx * w, s.ny * h, s.size);
      }
      const activeShell = this.getActiveShell();
      const eqScale = this.phase === "title" ? 1.34 : this.phase === "fusion" ? 0.92 + this.equilibrium * 0.18 : 1;
      const pulse = 1 + Math.sin(this.elapsed * 3.2) * 0.025;
      const coronaScale = this.starMaxRadius * 2.75 / 512 * eqScale * pulse;
      this.coronaSprite.rotation += dt * 0.14;
      if (this.phase === "gravity_harvest" || this.phase === "victory") {
        this.coronaSprite.setScale(coronaScale * 1.45);
        this.coronaSprite.setAlpha(0.32);
        this.coronaSprite.setTint(3718648);
      } else {
        this.coronaSprite.setScale(coronaScale);
        this.coronaSprite.setAlpha(0.75);
        this.coronaSprite.setTint(activeShell.colorNum);
      }
      this.starGfx.clear();
      this.fxGfx.clear();
      if (this.phase === "gravity_harvest" || this.phase === "victory") {
        this.renderSupernovaRemnant();
      } else {
        this.renderConcentricOnionStar(eqScale);
      }
      for (const p of this.particles) {
        this.fxGfx.fillStyle(p.color, p.alpha);
        this.fxGfx.fillCircle(p.x, p.y, p.radius);
        if (p.superheated) {
          this.fxGfx.lineStyle(1.5, 16777215, 0.8);
          this.fxGfx.strokeCircle(p.x, p.y, p.radius + 2.5);
        }
      }
      this.flashRect.setAlpha(this.flashAlpha);
    }
    renderConcentricOnionStar(eqScale) {
      const unlockedCount = this.phase === "title" ? FUSION_SHELLS.length : Math.min(this.shellIndex + 1, FUSION_SHELLS.length);
      const showIron = this.phase === "title" || this.phase === "iron_bounce" || this.phase === "neutrino_wave";
      this.starGfx.fillStyle(this.getActiveShell().colorNum, 0.12);
      this.starGfx.fillCircle(this.cx, this.cy, this.starMaxRadius * 1.24 * eqScale);
      for (let i = 0; i < FUSION_SHELLS.length; i++) {
        const sh = FUSION_SHELLS[i];
        const isUnlocked = i < unlockedCount;
        const isCurrent = this.phase === "fusion" && i === this.shellIndex;
        const r = this.starMaxRadius * sh.radiusRatio * eqScale;
        if (!isUnlocked && i > 0) continue;
        const fillAlpha = isCurrent ? 0.52 + 0.12 * Math.sin(this.elapsed * 6) : 0.24;
        this.starGfx.fillStyle(sh.colorNum, fillAlpha);
        this.starGfx.fillCircle(this.cx, this.cy, r);
        const strokeW = isCurrent ? 3.5 : 1.6;
        const strokeAlpha = isCurrent ? 0.98 : 0.62;
        this.starGfx.lineStyle(strokeW, sh.colorNum, strokeAlpha);
        this.starGfx.strokeCircle(this.cx, this.cy, r);
        if (isCurrent) {
          const arcStart = this.elapsed * 1.5;
          this.starGfx.lineStyle(3, 16777215, 0.72);
          this.starGfx.beginPath();
          this.starGfx.arc(this.cx, this.cy, r - 3, arcStart, arcStart + 1.15);
          this.starGfx.strokePath();
          this.starGfx.beginPath();
          this.starGfx.arc(this.cx, this.cy, r - 3, arcStart + Math.PI, arcStart + Math.PI + 1.15);
          this.starGfx.strokePath();
        }
      }
      const coreBaseR = this.starMaxRadius * IRON_CORE_DEF.radiusRatio * eqScale;
      if (showIron) {
        const shrink = this.phase === "iron_bounce" ? Math.max(0.28, 1 - this.bounceRingProgress * 0.72) : 1;
        const ironR = coreBaseR * shrink;
        this.starGfx.fillStyle(3359061, 0.95);
        this.starGfx.fillCircle(this.cx, this.cy, ironR);
        this.starGfx.lineStyle(3, 15680580, 0.95);
        this.starGfx.strokeCircle(this.cx, this.cy, ironR);
        this.starGfx.fillStyle(16777215, 0.92);
        this.starGfx.fillCircle(this.cx, this.cy, Math.max(8, ironR * 0.35));
      } else {
        this.starGfx.fillStyle(16777215, 0.9);
        this.starGfx.fillCircle(this.cx, this.cy, coreBaseR * 0.55);
      }
      for (let i = 0; i < this.shellLabels.length; i++) {
        const lbl = this.shellLabels[i];
        if (i < FUSION_SHELLS.length) {
          const visible = i < unlockedCount;
          lbl.setVisible(visible);
          if (visible) {
            const rOuter = this.starMaxRadius * FUSION_SHELLS[i].radiusRatio * eqScale;
            const rInner = i + 1 < FUSION_SHELLS.length ? this.starMaxRadius * FUSION_SHELLS[i + 1].radiusRatio * eqScale : coreBaseR;
            const midR = (rOuter + rInner) * 0.5;
            const angle = -0.35 + i * 0.13;
            lbl.setPosition(this.cx + Math.cos(angle) * midR, this.cy + Math.sin(angle) * midR);
            lbl.setColor(this.phase === "fusion" && i === this.shellIndex ? "#ffffff" : "#cbd5e1");
          }
        } else {
          lbl.setVisible(showIron);
          lbl.setPosition(this.cx, this.cy);
          lbl.setColor("#fecaca");
        }
      }
      if (this.phase === "fusion") {
        this.renderForceVectors(eqScale);
      }
      if (this.phase === "iron_bounce") {
        const targetR = this.starMaxRadius * 0.28;
        this.fxGfx.lineStyle(10, 16498468, 0.32);
        this.fxGfx.strokeCircle(this.cx, this.cy, targetR);
        this.fxGfx.lineStyle(2.5, 16638023, 0.95);
        this.fxGfx.strokeCircle(this.cx, this.cy, targetR);
        const currentR = import_phaser.default.Math.Linear(this.starMaxRadius * 1.12, targetR * 0.5, this.bounceRingProgress);
        const inWindow = Math.abs(this.bounceRingProgress - 0.78) <= 0.12;
        this.fxGfx.lineStyle(4.5, inWindow ? 3462041 : 16478597, 0.98);
        this.fxGfx.strokeCircle(this.cx, this.cy, currentR);
      }
      if (this.phase === "neutrino_wave") {
        const chargeR = this.starMaxRadius * (0.28 + this.neutrinoCharge * 0.65);
        this.fxGfx.lineStyle(6, 2282478, 0.85);
        this.fxGfx.strokeCircle(this.cx, this.cy, chargeR);
        this.fxGfx.lineStyle(2, 16777215, 0.9);
        this.fxGfx.strokeCircle(this.cx, this.cy, chargeR * 0.92);
      }
    }
    renderForceVectors(eqScale) {
      const outerR = this.starMaxRadius * eqScale;
      const gravLen = 22 + (1 - this.equilibrium) * 34;
      const heatLen = 22 + this.equilibrium * 34;
      this.fxGfx.lineStyle(2.5, 10980346, 0.75);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + 0.25;
        const startR = outerR + 18 + gravLen;
        const endR = outerR + 12;
        const x1 = this.cx + Math.cos(a) * startR;
        const y1 = this.cy + Math.sin(a) * startR;
        const x2 = this.cx + Math.cos(a) * endR;
        const y2 = this.cy + Math.sin(a) * endR;
        this.fxGfx.lineBetween(x1, y1, x2, y2);
        const head = 7;
        this.fxGfx.lineBetween(x2, y2, x2 + Math.cos(a + 0.5) * head, y2 + Math.sin(a + 0.5) * head);
        this.fxGfx.lineBetween(x2, y2, x2 + Math.cos(a - 0.5) * head, y2 + Math.sin(a - 0.5) * head);
      }
      this.fxGfx.lineStyle(2.5, 16498468, 0.78);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + Math.PI / 6 + 0.25;
        const startR = outerR * 0.72;
        const endR = outerR * 0.72 + heatLen;
        const x1 = this.cx + Math.cos(a) * startR;
        const y1 = this.cy + Math.sin(a) * startR;
        const x2 = this.cx + Math.cos(a) * endR;
        const y2 = this.cy + Math.sin(a) * endR;
        this.fxGfx.lineBetween(x1, y1, x2, y2);
        const head = 7;
        this.fxGfx.lineBetween(x2, y2, x2 - Math.cos(a + 0.5) * head, y2 - Math.sin(a + 0.5) * head);
        this.fxGfx.lineBetween(x2, y2, x2 - Math.cos(a - 0.5) * head, y2 - Math.sin(a - 0.5) * head);
      }
    }
    renderSupernovaRemnant() {
      for (const lbl of this.shellLabels) {
        lbl.setVisible(false);
      }
      const normScale = this.shockwaveRadius * 2.5 / 512;
      this.shockwaveSprite.setAlpha(import_phaser.default.Math.Clamp(1 - this.shockwaveRadius / 900, 0.2, 0.95)).setScale(Math.max(0.25, normScale)).setRotation(this.elapsed * 0.35);
      this.shockwaveSprite2.setAlpha(import_phaser.default.Math.Clamp(0.85 - this.shockwaveRadius / 1e3, 0.15, 0.75)).setScale(Math.max(0.18, normScale * 0.72)).setRotation(-this.elapsed * 0.55).setTint(16638023);
      const pulsarPulse = 1 + Math.sin(this.elapsed * 16) * 0.18;
      this.starGfx.fillStyle(3718648, 0.32);
      this.starGfx.fillCircle(this.cx, this.cy, 34 * pulsarPulse);
      this.starGfx.fillStyle(16777215, 0.98);
      this.starGfx.fillCircle(this.cx, this.cy, 12 * pulsarPulse);
      if (this.gravityReverseTimer > 0) {
        const t = this.elapsed * 2.5 % 1;
        for (let k = 0; k < 3; k++) {
          const r = Math.max(24, this.shockwaveRadius * (1.2 - (t + k * 0.33) % 1));
          this.fxGfx.lineStyle(3, 12616956, 0.75);
          this.fxGfx.strokeCircle(this.cx, this.cy, r);
        }
      }
    }
    getActiveShell() {
      if (this.phase === "iron_bounce" || this.phase === "neutrino_wave" || this.phase === "gravity_harvest") {
        return IRON_CORE_DEF;
      }
      return FUSION_SHELLS[Math.min(this.shellIndex, FUSION_SHELLS.length - 1)];
    }
    emitHud() {
      const shell = this.getActiveShell();
      const inSweetSpot = Math.abs(this.equilibrium - 0.5) <= shell.sweetSpotHalfWidth;
      this.callbacks?.onHudUpdate({
        screen: this.screen,
        phase: this.phase,
        paused: this.simPaused,
        shellIndex: this.shellIndex,
        shell,
        countdown: this.countdown,
        shellProgress: this.shellProgress,
        canIgniteNext: this.phase === "fusion" && this.countdown <= 0.01,
        equilibrium: this.equilibrium,
        sweetSpotHalf: shell.sweetSpotHalfWidth,
        inSweetSpot,
        stability: this.stability,
        score: Math.round(this.score),
        yieldFoe: this.yieldFoe,
        ironTimerMs: this.ironTimerMs,
        bounceRingProgress: this.bounceRingProgress,
        bounceInWindow: Math.abs(this.bounceRingProgress - 0.78) <= 0.12,
        neutrinoCharge: this.neutrinoCharge,
        gravityCharges: this.gravityCharges,
        gravityReversing: this.gravityReverseTimer > 0,
        particlesReclaimed: this.particlesReclaimed,
        bannerText: this.bannerText,
        bannerTone: this.bannerTone,
        summary: this.summary
      });
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    scene;
    audio;
    storage;
    // DOM references
    hudHeaderGroup = document.getElementById("hud-header-group");
    hudBottom = document.getElementById("hud-bottom");
    titleOverlay = document.getElementById("title-overlay");
    titleBestRecord = document.getElementById("title-best-record");
    btnStartMission = document.getElementById("btn-start-mission");
    btnStartQuick = document.getElementById("btn-start-quick");
    shellBadge = document.getElementById("shell-badge");
    shellTitle = document.getElementById("shell-title");
    shellTimescale = document.getElementById("shell-timescale");
    timerLabel = document.getElementById("timer-label");
    timerValue = document.getElementById("timer-value");
    stabilityFill = document.getElementById("stability-fill");
    scoreVal = document.getElementById("score-val");
    btnNotes = document.getElementById("btn-notes");
    btnMute = document.getElementById("btn-mute");
    timelineStrip = document.getElementById("timeline-strip");
    eventBanner = document.getElementById("event-banner");
    eqPanel = document.getElementById("eq-panel");
    eqSweetZone = document.getElementById("eq-sweet-zone");
    eqNeedle = document.getElementById("eq-needle");
    coreTempText = document.getElementById("core-temp-text");
    eqStatusPill = document.getElementById("eq-status-pill");
    shellProgressText = document.getElementById("shell-progress-text");
    fusionControls = document.getElementById("fusion-controls");
    btnVent = document.getElementById("btn-vent");
    btnBoost = document.getElementById("btn-boost");
    btnIgnite = document.getElementById("btn-ignite");
    igniteLabel = document.getElementById("ignite-label");
    collapseControls = document.getElementById("collapse-controls");
    btnSupernovaAction = document.getElementById("btn-supernova-action");
    supernovaActionLabel = document.getElementById("supernova-action-label");
    supernovaActionHint = document.getElementById("supernova-action-hint");
    // Mentor modal (Tutorial + Field Notes)
    mentorModal = document.getElementById("mentor-modal");
    mentorTag = document.getElementById("mentor-tag");
    mentorTitle = document.getElementById("mentor-title");
    mentorBody = document.getElementById("mentor-body");
    mentorFact = document.getElementById("mentor-fact");
    mentorDots = document.getElementById("mentor-dots");
    btnMentorSkip = document.getElementById("btn-mentor-skip");
    btnMentorNext = document.getElementById("btn-mentor-next");
    // Summary modal
    summaryModal = document.getElementById("summary-modal");
    summaryKicker = document.getElementById("summary-kicker");
    summaryTitle = document.getElementById("summary-title");
    summaryGrade = document.getElementById("summary-grade");
    summaryMessage = document.getElementById("summary-message");
    sumYield = document.getElementById("sum-yield");
    sumBounce = document.getElementById("sum-bounce");
    sumReclaimed = document.getElementById("sum-reclaimed");
    sumScore = document.getElementById("sum-score");
    summaryElements = document.getElementById("summary-elements");
    summaryFact = document.getElementById("summary-fact");
    btnReplay = document.getElementById("btn-replay");
    // Tooltip
    tooltipEl = document.getElementById("tooltip-popover");
    ttTitle = document.getElementById("tt-title");
    ttBody = document.getElementById("tt-body");
    tutorialIndex = -1;
    activeModalType = "none";
    timelineNodes = [];
    isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    lastSummaryShown = false;
    constructor(scene, audio, storage) {
      this.scene = scene;
      this.audio = audio;
      this.storage = storage;
      this.buildTimelineStrip();
      this.bindEvents();
      this.syncSettingsUi();
    }
    buildTimelineStrip() {
      this.timelineStrip.innerHTML = "";
      this.timelineNodes = [];
      const all = [...FUSION_SHELLS, IRON_CORE_DEF];
      for (const sh of all) {
        const node = document.createElement("div");
        node.className = "tl-node";
        node.innerHTML = `<span class="tl-dot" style="background:${sh.colorHex}"></span><span>${sh.symbol}</span>`;
        this.timelineStrip.appendChild(node);
        this.timelineNodes.push(node);
      }
    }
    bindEvents() {
      this.btnStartMission.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ui_click");
        this.startMissionFlow(false);
      });
      this.btnStartQuick.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ui_click");
        this.startMissionFlow(true);
      });
      const bindHold = (btn, onChange) => {
        const start = (e) => {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          btn.classList.add("pressed");
          onChange(true);
        };
        const end = () => {
          btn.classList.remove("pressed");
          onChange(false);
        };
        btn.addEventListener("pointerdown", start);
        btn.addEventListener("pointerup", end);
        btn.addEventListener("pointerleave", end);
        btn.addEventListener("pointercancel", end);
      };
      bindHold(this.btnBoost, (held) => this.scene.setBoostHeld(held));
      bindHold(this.btnVent, (held) => this.scene.setVentHeld(held));
      this.btnIgnite.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.scene.handlePrimaryAction();
      });
      this.btnSupernovaAction.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.scene.handlePrimaryAction();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.syncSettingsUi();
      });
      this.btnNotes.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ui_click");
        this.storage.data.autoNotes = !this.storage.data.autoNotes;
        void this.storage.saveNow();
        this.syncSettingsUi();
      });
      this.btnMentorNext.addEventListener("click", () => {
        this.audio.play("ui_click");
        this.advanceMentorModal();
      });
      this.btnMentorSkip.addEventListener("click", () => {
        this.audio.play("ui_click");
        this.closeMentorModal();
      });
      window.addEventListener("keydown", (e) => {
        if (this.activeModalType !== "none" && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          this.audio.play("ui_click");
          this.advanceMentorModal();
        }
      });
      this.btnReplay.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("ui_click");
        this.summaryModal.classList.add("hidden");
        this.lastSummaryShown = false;
        this.scene.startNewMission(false);
      });
      const tipTargets = document.querySelectorAll("[data-tooltip]");
      tipTargets.forEach((el) => {
        const id = el.dataset.tooltip;
        el.addEventListener("pointerenter", (e) => {
          if (e.pointerType === "mouse") this.showTooltip(id, el);
        });
        el.addEventListener("pointerleave", () => this.hideTooltip());
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          this.showTooltip(id, el);
        });
      });
      document.addEventListener("pointerdown", (e) => {
        const target = e.target;
        if (!target?.closest("[data-tooltip]")) {
          this.hideTooltip();
        }
      });
    }
    syncSettingsUi() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "MUTE" : "SFX";
      this.btnMute.classList.toggle("active", !muted);
      const autoNotes = this.storage.data.autoNotes;
      this.btnNotes.textContent = autoNotes ? "NOTES: ON" : "NOTES: OFF";
      this.btnNotes.classList.toggle("active", autoNotes);
      if (this.storage.data.highScore > 0) {
        this.titleBestRecord.classList.remove("hidden");
        this.titleBestRecord.textContent = `BEST YIELD: ${this.storage.data.bestYieldFoe.toFixed(2)} FOE  \u2022  HIGH SCORE: ${this.storage.data.highScore}`;
      } else {
        this.titleBestRecord.classList.add("hidden");
      }
    }
    startMissionFlow(skipTutorial) {
      this.titleOverlay.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.lastSummaryShown = false;
      const shouldShowTutorial = !skipTutorial && !this.storage.data.tutorialSeen;
      if (shouldShowTutorial) {
        this.scene.startNewMission(false);
        this.scene.setPaused(true);
        this.tutorialIndex = 0;
        this.activeModalType = "tutorial";
        this.renderTutorialSlide();
      } else {
        this.scene.startNewMission(!skipTutorial);
      }
    }
    showConceptNote(note) {
      this.activeModalType = "note";
      this.hudHeaderGroup.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
      this.eventBanner.classList.add("hidden");
      this.mentorTag.textContent = note.tag;
      this.mentorTitle.textContent = note.title;
      this.mentorBody.textContent = note.body;
      this.mentorFact.textContent = note.fact;
      this.mentorDots.innerHTML = "";
      this.btnMentorSkip.classList.add("hidden");
      this.btnMentorNext.textContent = "Got It \u2014 Continue";
      this.mentorModal.classList.remove("hidden");
    }
    renderTutorialSlide() {
      this.hudHeaderGroup.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
      this.eventBanner.classList.add("hidden");
      const slide = TUTORIAL_SLIDES[this.tutorialIndex];
      this.mentorTag.textContent = slide.tag;
      this.mentorTitle.textContent = slide.title;
      this.mentorBody.textContent = slide.body;
      this.mentorFact.textContent = slide.fact;
      this.mentorDots.innerHTML = TUTORIAL_SLIDES.map(
        (_s, idx) => `<span class="step-dot ${idx === this.tutorialIndex ? "active" : ""}"></span>`
      ).join("");
      this.btnMentorSkip.classList.remove("hidden");
      this.btnMentorSkip.textContent = "Skip Tutorial";
      this.btnMentorNext.textContent = this.tutorialIndex < TUTORIAL_SLIDES.length - 1 ? "Next Step" : "Start Countdown!";
      this.mentorModal.classList.remove("hidden");
    }
    advanceMentorModal() {
      if (this.activeModalType === "tutorial") {
        if (this.tutorialIndex < TUTORIAL_SLIDES.length - 1) {
          this.tutorialIndex += 1;
          this.renderTutorialSlide();
          return;
        }
        this.storage.data.tutorialSeen = true;
        void this.storage.saveNow();
        this.closeMentorModal();
        return;
      }
      this.closeMentorModal();
    }
    closeMentorModal() {
      if (this.activeModalType === "tutorial") {
        this.storage.data.tutorialSeen = true;
        void this.storage.saveNow();
      }
      this.activeModalType = "none";
      this.mentorModal.classList.add("hidden");
      this.scene.setPaused(false);
    }
    update(snap) {
      const modalOpen = this.activeModalType !== "none";
      const isPlaying = snap.screen === "playing";
      this.hudHeaderGroup.classList.toggle("hidden", !isPlaying || modalOpen);
      this.hudBottom.classList.toggle("hidden", !isPlaying || modalOpen);
      this.titleOverlay.classList.toggle("hidden", snap.screen !== "title");
      if (snap.screen === "gameover" && snap.summary && !this.lastSummaryShown) {
        this.lastSummaryShown = true;
        this.renderSummary(snap.summary);
        this.syncSettingsUi();
      }
      if (!isPlaying || modalOpen) {
        this.eventBanner.classList.add("hidden");
        return;
      }
      this.shellBadge.textContent = snap.shell.symbol;
      this.shellBadge.style.background = snap.shell.colorHex;
      this.shellBadge.style.boxShadow = `0 0 16px ${snap.shell.colorHex}`;
      this.shellTitle.textContent = snap.shell.name;
      this.shellTimescale.textContent = snap.shell.realTimescale;
      if (snap.phase === "iron_bounce") {
        this.timerLabel.textContent = "IRON COLLAPSE (SLOW-MO)";
        this.timerValue.textContent = `${(snap.ironTimerMs / 1e3).toFixed(3)}s`;
        this.timerValue.classList.add("urgent");
      } else if (snap.phase === "neutrino_wave") {
        this.timerLabel.textContent = "NEUTRINO CHARGE";
        this.timerValue.textContent = `${Math.round(snap.neutrinoCharge * 100)}%`;
        this.timerValue.classList.add("urgent");
      } else if (snap.phase === "gravity_harvest") {
        this.timerLabel.textContent = "SHOCKWAVE HARVEST";
        this.timerValue.textContent = `${snap.particlesReclaimed} FORGED`;
        this.timerValue.classList.remove("urgent");
      } else {
        this.timerLabel.textContent = "SHELL COUNTDOWN";
        this.timerValue.textContent = snap.countdown > 0 ? `${snap.countdown.toFixed(1)}s` : "READY!";
        this.timerValue.classList.toggle("urgent", snap.countdown <= 3 && snap.countdown > 0);
      }
      this.stabilityFill.style.width = `${Math.round(snap.stability)}%`;
      this.stabilityFill.style.background = snap.stability < 35 ? "linear-gradient(90deg, #ef4444, #fb7185)" : snap.stability < 65 ? "linear-gradient(90deg, #f59e0b, #fde047)" : "linear-gradient(90deg, #34d399, #22d3ee)";
      this.scoreVal.textContent = `${snap.score}`;
      this.timelineNodes.forEach((node, idx) => {
        node.classList.remove("done", "active", "iron-active");
        if (snap.phase === "fusion") {
          if (idx < snap.shellIndex) node.classList.add("done");
          else if (idx === snap.shellIndex) node.classList.add("active");
        } else {
          if (idx < FUSION_SHELLS.length) node.classList.add("done");
          else node.classList.add("iron-active");
        }
      });
      if (snap.bannerText) {
        this.eventBanner.textContent = snap.bannerText;
        this.eventBanner.classList.remove("hidden");
        this.eventBanner.classList.toggle("info", snap.bannerTone === "info");
      } else {
        this.eventBanner.classList.add("hidden");
      }
      if (snap.phase === "fusion") {
        this.eqPanel.classList.remove("hidden");
        this.fusionControls.classList.remove("hidden");
        this.collapseControls.classList.add("hidden");
        const leftPct = (0.5 - snap.sweetSpotHalf) * 100;
        const widthPct = snap.sweetSpotHalf * 2 * 100;
        this.eqSweetZone.style.left = `${leftPct}%`;
        this.eqSweetZone.style.width = `${widthPct}%`;
        this.eqNeedle.style.left = `${snap.equilibrium * 100}%`;
        this.coreTempText.textContent = `Core Temp: ${snap.shell.tempLabel}`;
        this.shellProgressText.textContent = `Fusion: ${Math.round(snap.shellProgress * 100)}%`;
        this.eqStatusPill.textContent = snap.inSweetSpot ? "BALANCED EQUILIBRIUM" : snap.equilibrium < 0.5 ? "GRAVITY CRUSHING!" : "THERMAL SURGE!";
        this.eqStatusPill.classList.toggle("warn", !snap.inSweetSpot);
        this.btnIgnite.disabled = !snap.canIgniteNext;
        this.btnIgnite.classList.toggle("ready", snap.canIgniteNext);
        this.igniteLabel.textContent = snap.canIgniteNext ? snap.shellIndex < FUSION_SHELLS.length - 1 ? "IGNITE NEXT" : "TRIGGER IRON" : "FUSING...";
      } else {
        this.eqPanel.classList.add("hidden");
        this.fusionControls.classList.add("hidden");
        this.collapseControls.classList.remove("hidden");
        if (snap.phase === "iron_bounce") {
          this.btnSupernovaAction.className = "ctrl-btn supernova-cta";
          this.btnSupernovaAction.disabled = false;
          this.supernovaActionLabel.textContent = snap.bounceInWindow ? "NOW! BOUNCE OFF NEUTRON CORE!" : "WAIT FOR GOLD RING \u2014 BOUNCE CORE!";
          this.supernovaActionHint.textContent = this.isCoarsePointer ? "TAP RIGHT WHEN RING HITS GOLD TARGET" : "PRESS [SPACE] OR CLICK IN GOLD RING";
        } else if (snap.phase === "neutrino_wave") {
          this.btnSupernovaAction.className = "ctrl-btn ignite ready";
          this.btnSupernovaAction.disabled = false;
          this.supernovaActionLabel.textContent = `PUMP NEUTRINO SHOCKWAVE! (${Math.round(snap.neutrinoCharge * 100)}%)`;
          this.supernovaActionHint.textContent = this.isCoarsePointer ? "TAP RAPIDLY TO BLAST THE STAR APART!" : "TAP [SPACE] OR CLICK RAPIDLY!";
        } else if (snap.phase === "gravity_harvest") {
          this.btnSupernovaAction.className = "ctrl-btn gravity-rev";
          this.btnSupernovaAction.disabled = snap.gravityCharges <= 0 || snap.gravityReversing;
          this.supernovaActionLabel.textContent = snap.gravityReversing ? "PULLING ESCAPING MATTER INWARD..." : `GRAVITY REVERSAL (${snap.gravityCharges} LEFT)`;
          this.supernovaActionHint.textContent = this.isCoarsePointer ? "TAP TO PULL PARTICLES INTO SHOCKWAVE" : "PRESS [G] OR [SPACE] TO FORGE GOLD!";
        }
      }
    }
    renderSummary(sum) {
      this.summaryKicker.textContent = sum.won ? sum.isNewBest ? "NEW OBSERVATORY RECORD!" : "SUPERNOVA OBSERVATION COMPLETE" : "SIMULATION HALTED";
      this.summaryTitle.textContent = sum.title;
      this.summaryGrade.textContent = sum.grade;
      this.summaryGrade.classList.toggle("fail", !sum.won);
      this.summaryMessage.textContent = sum.message;
      this.sumYield.textContent = `${sum.yieldFoe.toFixed(2)} Foe`;
      this.sumBounce.textContent = sum.bounceRating;
      this.sumReclaimed.textContent = `${sum.particlesReclaimed}`;
      this.sumScore.textContent = `${sum.score}`;
      this.summaryFact.textContent = sum.realWorldFact;
      this.summaryElements.innerHTML = sum.elementsForged.map((el) => `<span class="elem-chip">${el}</span>`).join("");
      this.summaryModal.classList.remove("hidden");
    }
    showTooltip(id, anchor) {
      const def = TOOLTIPS[id];
      if (!def) return;
      this.ttTitle.textContent = def.title;
      this.ttBody.textContent = def.body;
      this.tooltipEl.classList.remove("hidden");
      const rect = anchor.getBoundingClientRect();
      const ttRect = this.tooltipEl.getBoundingClientRect();
      let left = rect.left + rect.width * 0.5 - ttRect.width * 0.5;
      left = Math.max(12, Math.min(window.innerWidth - ttRect.width - 12, left));
      let top = rect.bottom + 8;
      if (top + ttRect.height > window.innerHeight - 12) {
        top = Math.max(12, rect.top - ttRect.height - 8);
      }
      this.tooltipEl.style.left = `${left}px`;
      this.tooltipEl.style.top = `${top}px`;
    }
    hideTooltip() {
      this.tooltipEl.classList.add("hidden");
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

  // src/systems/audio.ts
  var TRACKS = {
    bgm: "assets/audio/cosmic_countdown_bgm.mp3",
    ui_click: "assets/audio/ui_click.wav",
    fusion_boost: "assets/audio/fusion_boost.wav",
    vent_heat: "assets/audio/vent_heat.wav",
    shell_transition: "assets/audio/shell_transition.wav",
    warning_chime: "assets/audio/warning_chime.wav",
    iron_alarm: "assets/audio/iron_alarm.wav",
    neutron_bounce: "assets/audio/neutron_bounce.wav",
    neutrino_shockwave: "assets/audio/neutrino_shockwave.wav",
    gravity_reverse: "assets/audio/gravity_reverse.wav",
    victory_fanfare: "assets/audio/victory_fanfare.wav"
  };
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "iron_core_countdown_mute",
        defaultSfxMinGapMs: 60
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        void this.preload().then(() => {
          this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        });
      }
    }
    play(key, opts) {
      if (key === "bgm") return;
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/systems/storage.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestYieldFoe: 0,
    runsCompleted: 0,
    tutorialSeen: false,
    autoNotes: true
  };
  var SAVE_KEY = "iron_core_profile_v1";
  var GameStorage = class {
    data = { ...DEFAULT_SAVE };
    unsubAutoSave = null;
    async hydrate() {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      this.data = {
        ...DEFAULT_SAVE,
        ...raw && typeof raw === "object" ? raw : {},
        highScore: Number.isFinite(raw?.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
        bestYieldFoe: Number.isFinite(raw?.bestYieldFoe) ? Math.max(0, Number(raw.bestYieldFoe)) : 0,
        runsCompleted: Number.isFinite(raw?.runsCompleted) ? Math.max(0, Number(raw.runsCompleted)) : 0,
        tutorialSeen: Boolean(raw?.tutorialSeen),
        autoNotes: typeof raw?.autoNotes === "boolean" ? raw.autoNotes : true
      };
      return this.data;
    }
    startAutoSave() {
      if (this.unsubAutoSave) return;
      this.unsubAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: this.data }), {
        intervalMs: 15e3
      });
    }
    async saveNow() {
      await saveState(SAVE_KEY, this.data);
    }
    dispose() {
      if (this.unsubAutoSave) {
        this.unsubAutoSave();
        this.unsubAutoSave = null;
      }
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const audio = new GameAudio();
    const storage = new GameStorage();
    await storage.hydrate();
    storage.startAutoSave();
    void audio.preload();
    const starScene = new StarScene();
    const hud = new HudController(starScene, audio, storage);
    starScene.bindServices(audio, storage, {
      onHudUpdate: (snap) => hud.update(snap),
      onConceptNote: (note) => hud.showConceptNote(note)
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#040712",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "high-performance"
      },
      scene: [starScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          starScene.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          starScene.setPaused(false);
        });
      }
    });
    window.game = {
      get state() {
        return starScene.getPublicState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          starScene.stepSimulation(dt);
        }
      },
      pause() {
        starScene.setPaused(true);
      },
      resume() {
        starScene.setPaused(false);
      },
      startMission(skipTutorial = true) {
        audio.unlockAndStartBgm();
        hud.startMissionFlow(skipTutorial);
      },
      skipToIron() {
        starScene.skipToIronCollapseForTest();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVFBRFV6ZS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvU3RhclNjZW5lLnRzIiwgIi4uL3NyYy9kYXRhL2FzdHJvcGh5c2ljcy50cyIsICIuLi9zcmMvdWkvSHVkQ29udHJvbGxlci50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvYXVkaW8udHMiLCAiLi4vc3JjL3N5c3RlbXMvc3RvcmFnZS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBTdGFyU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9TdGFyU2NlbmUnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4vdWkvSHVkQ29udHJvbGxlcic7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL3N5c3RlbXMvYXVkaW8nO1xuaW1wb3J0IHsgR2FtZVN0b3JhZ2UgfSBmcm9tICcuL3N5c3RlbXMvc3RvcmFnZSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgbG9jYWwgT0ZMIGZvbnRzIHRvIGxvYWQgYmVmb3JlIGRyYXdpbmcgY2FudmFzIGxhYmVsc1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuICBjb25zdCBzdG9yYWdlID0gbmV3IEdhbWVTdG9yYWdlKCk7XG4gIGF3YWl0IHN0b3JhZ2UuaHlkcmF0ZSgpO1xuICBzdG9yYWdlLnN0YXJ0QXV0b1NhdmUoKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3Qgc3RhclNjZW5lID0gbmV3IFN0YXJTY2VuZSgpO1xuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcihzdGFyU2NlbmUsIGF1ZGlvLCBzdG9yYWdlKTtcblxuICBzdGFyU2NlbmUuYmluZFNlcnZpY2VzKGF1ZGlvLCBzdG9yYWdlLCB7XG4gICAgb25IdWRVcGRhdGU6IChzbmFwKSA9PiBodWQudXBkYXRlKHNuYXApLFxuICAgIG9uQ29uY2VwdE5vdGU6IChub3RlKSA9PiBodWQuc2hvd0NvbmNlcHROb3RlKG5vdGUpLFxuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA0MDcxMicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgcG93ZXJQcmVmZXJlbmNlOiAnaGlnaC1wZXJmb3JtYW5jZScsXG4gICAgfSxcbiAgICBzY2VuZTogW3N0YXJTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc3RhclNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICAgIH0pO1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgICAgICBzdGFyU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHN0YXJTY2VuZS5nZXRQdWJsaWNTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc3RhclNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc3RhclNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHN0YXJTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnRNaXNzaW9uKHNraXBUdXRvcmlhbCA9IHRydWUpIHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBodWQuc3RhcnRNaXNzaW9uRmxvdyhza2lwVHV0b3JpYWwpO1xuICAgIH0sXG4gICAgc2tpcFRvSXJvbigpIHtcbiAgICAgIHN0YXJTY2VuZS5za2lwVG9Jcm9uQ29sbGFwc2VGb3JUZXN0KCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQge1xuICBDT05DRVBUX05PVEVTLFxuICBGVVNJT05fU0hFTExTLFxuICBIRUFWWV9FTEVNRU5UU19QT09MLFxuICBJUk9OX0NPUkVfREVGLFxuICBWSUNUT1JZX0ZBQ1RTLFxufSBmcm9tICcuLi9kYXRhL2FzdHJvcGh5c2ljcyc7XG5pbXBvcnQge1xuICBDb25jZXB0Tm90ZSxcbiAgR2FtZVNjcmVlbixcbiAgSHVkU25hcHNob3QsXG4gIFNoZWxsRGVmLFxuICBTaW1QaGFzZSxcbiAgU3VwZXJub3ZhU3VtbWFyeSxcbiAgU3VyZ2VFdmVudCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQgeyBHYW1lU3RvcmFnZSB9IGZyb20gJy4uL3N5c3RlbXMvc3RvcmFnZSc7XG5cbmludGVyZmFjZSBTdGFyUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBraW5kOiAnZnVzaW9uJyB8ICduZXV0cmlubycgfCAnZWxlbWVudCcgfCAnc3BhcmsnO1xuICByZWNsYWltZWQ/OiBib29sZWFuO1xuICBzdXBlcmhlYXRlZD86IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBCZ1N0YXIge1xuICBueDogbnVtYmVyO1xuICBueTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RhclNjZW5lQ2FsbGJhY2tzIHtcbiAgb25IdWRVcGRhdGU6IChzbmFwOiBIdWRTbmFwc2hvdCkgPT4gdm9pZDtcbiAgb25Db25jZXB0Tm90ZTogKG5vdGU6IENvbmNlcHROb3RlKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgU3RhclNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBhdWRpbyE6IEdhbWVBdWRpbztcbiAgcHJpdmF0ZSBzdG9yYWdlITogR2FtZVN0b3JhZ2U7XG4gIHByaXZhdGUgY2FsbGJhY2tzITogU3RhclNjZW5lQ2FsbGJhY2tzO1xuXG4gIC8vIERpc3BsYXkgb2JqZWN0c1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYmdTdGFyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNvcm9uYVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzdGFyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNob2Nrd2F2ZVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzaG9ja3dhdmVTcHJpdGUyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGZsYXNoUmVjdCE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgc2hlbGxMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcblxuICAvLyBMYXlvdXRcbiAgcHJpdmF0ZSBjeCA9IDY0MDtcbiAgcHJpdmF0ZSBjeSA9IDM2MDtcbiAgcHJpdmF0ZSBzdGFyTWF4UmFkaXVzID0gMTcwO1xuICBwcml2YXRlIGJnU3RhcnM6IEJnU3RhcltdID0gW107XG5cbiAgLy8gU2ltdWxhdGlvbiBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGhhc2U6IFNpbVBoYXNlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzaW1QYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICAvLyBGdXNpb24gc3RhdGVcbiAgcHJpdmF0ZSBzaGVsbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBjb3VudGRvd24gPSBGVVNJT05fU0hFTExTWzBdLmR1cmF0aW9uU2VjO1xuICBwcml2YXRlIHNoZWxsUHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIGVxdWlsaWJyaXVtID0gMC41O1xuICBwcml2YXRlIHN0YWJpbGl0eSA9IDEwMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgeWllbGRGb2UgPSAwLjI7XG4gIHByaXZhdGUgc3VyZ2U6IFN1cmdlRXZlbnQgPSB7IGFjdGl2ZTogZmFsc2UsIHR5cGU6ICdncmF2aXR5X3NwaWtlJywgbGFiZWw6ICcnLCBmb3JjZTogMCwgdGltZUxlZnQ6IDAgfTtcbiAgcHJpdmF0ZSBzdXJnZUNvb2xkb3duID0gMy4yO1xuXG4gIC8vIElyb24gQ29sbGFwc2UgJiBTdXBlcm5vdmEgRmluYWxlIHN0YXRlXG4gIHByaXZhdGUgaXJvblRpbWVyTXMgPSAyMDA7XG4gIHByaXZhdGUgYm91bmNlUmluZ1Byb2dyZXNzID0gMDsgLy8gMCAob3V0ZXIpIC0+IDEgKGNlbnRlciksIHN3ZWV0IHNwb3QgMC42OC4uMC44OFxuICBwcml2YXRlIGJvdW5jZUF0dGVtcHRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJvdW5jZVJhdGluZzogU3VwZXJub3ZhU3VtbWFyeVsnYm91bmNlUmF0aW5nJ10gPSAnTi9BJztcbiAgcHJpdmF0ZSBib3VuY2VNdWx0aXBsaWVyID0gMS4wO1xuXG4gIHByaXZhdGUgbmV1dHJpbm9DaGFyZ2UgPSAwO1xuICBwcml2YXRlIG5ldXRyaW5vVGltZUxlZnQgPSA2LjU7XG5cbiAgcHJpdmF0ZSBzaG9ja3dhdmVSYWRpdXMgPSAwO1xuICBwcml2YXRlIHNob2Nrd2F2ZVNwZWVkID0gMTYwO1xuICBwcml2YXRlIGhhcnZlc3RUaW1lTGVmdCA9IDcuNTtcbiAgcHJpdmF0ZSBncmF2aXR5Q2hhcmdlcyA9IDM7XG4gIHByaXZhdGUgZ3Jhdml0eVJldmVyc2VUaW1lciA9IDA7XG4gIHByaXZhdGUgcGFydGljbGVzUmVjbGFpbWVkID0gMDtcbiAgcHJpdmF0ZSBzdW1tYXJ5OiBTdXBlcm5vdmFTdW1tYXJ5IHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gVmlzdWFsIGp1aWNlXG4gIHByaXZhdGUgaGl0c3RvcFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBmbGFzaEFscGhhID0gMDtcbiAgcHJpdmF0ZSBiYW5uZXJUZXh0ID0gJyc7XG4gIHByaXZhdGUgYmFubmVyVG9uZTogJ3dhcm4nIHwgJ2luZm8nIHwgJycgPSAnJztcbiAgcHJpdmF0ZSBiYW5uZXJUaW1lciA9IDA7XG4gIHByaXZhdGUgaHVkRW1pdEFjY3VtID0gMDtcbiAgcHJpdmF0ZSBzaG93bk5vdGVzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgcGFydGljbGVzOiBTdGFyUGFydGljbGVbXSA9IFtdO1xuXG4gIC8vIENvbnRyb2xzIHN0YXRlIChrZXlib2FyZCArIFVJIGJ1dHRvbnMgKyBnYW1lcGFkKVxuICBwcml2YXRlIGlucHV0Qm9vc3QgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpbnB1dFZlbnQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1aUJvb3N0ID0gZmFsc2U7XG4gIHByaXZhdGUgdWlWZW50ID0gZmFsc2U7XG4gIHByaXZhdGUgZ3BQcmV2QWN0aW9uID0gZmFsc2U7XG4gIHByaXZhdGUga2V5Vz86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5Uz86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5VXA/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleURvd24/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIGtleVNwYWNlPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlFPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlHPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlSPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcblxuICBwcml2YXRlIG9uUmVzaXplQm91bmQ/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdTdGFyU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGJpbmRTZXJ2aWNlcyhhdWRpbzogR2FtZUF1ZGlvLCBzdG9yYWdlOiBHYW1lU3RvcmFnZSwgY2FsbGJhY2tzOiBTdGFyU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5zdG9yYWdlID0gc3RvcmFnZTtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfbmVidWxhJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9kZWVwX3NwYWNlX25lYnVsYS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YXJfY29yb25hJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YXJfY29yb25hLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2hvY2t3YXZlX3JpbmcnLCAnYXNzZXRzL3Nwcml0ZXMvc2hvY2t3YXZlX3JpbmcucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgaW5pdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5waGFzZSA9ICd0aXRsZSc7XG4gICAgdGhpcy5zaW1QYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmhpdHN0b3BUaW1lciA9IDA7XG4gICAgdGhpcy5mbGFzaEFscGhhID0gMDtcbiAgICB0aGlzLnVpQm9vc3QgPSBmYWxzZTtcbiAgICB0aGlzLnVpVmVudCA9IGZhbHNlO1xuICAgIHRoaXMuc3VtbWFyeSA9IG51bGw7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gZmxhZ3Mgc2FmZWx5IChQaGFzZXIgc2luZ2xldG9uIHNjZW5lIHNhZmVndWFyZClcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuc2hlbGxMYWJlbHMgPSBbXTtcbiAgICB0aGlzLnNob3duTm90ZXMuY2xlYXIoKTtcbiAgICB0aGlzLnNpbVBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuaGl0c3RvcFRpbWVyID0gMDtcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSAwO1xuICAgIHRoaXMudWlCb29zdCA9IGZhbHNlO1xuICAgIHRoaXMudWlWZW50ID0gZmFsc2U7XG5cbiAgICAvLyBHZW5lcmF0ZSBkZXRlcm1pbmlzdGljIHR3aW5rbGluZyBiYWNrZ3JvdW5kIHN0YXJmaWVsZFxuICAgIHRoaXMuYmdTdGFycyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNzI7IGkrKykge1xuICAgICAgdGhpcy5iZ1N0YXJzLnB1c2goe1xuICAgICAgICBueDogKChpICogNzMuMTMpICUgMTAwKSAvIDEwMCxcbiAgICAgICAgbnk6ICgoaSAqIDQxLjc5KSAlIDEwMCkgLyAxMDAsXG4gICAgICAgIHNpemU6IDEgKyAoaSAlIDMpICogMC42NSxcbiAgICAgICAgcGhhc2U6IGkgKiAwLjksXG4gICAgICAgIHNwZWVkOiAxLjIgKyAoaSAlIDUpICogMC40NSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEJhY2tncm91bmQgbmVidWxhXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JnX25lYnVsYScpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuYmdTdGFyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxKTtcblxuICAgIC8vIE91dGVyIHBsYXNtYSBjb3JvbmFcbiAgICB0aGlzLmNvcm9uYVNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3N0YXJfY29yb25hJylcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDIpXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgIC5zZXRBbHBoYSgwLjc1KTtcblxuICAgIC8vIE9uaW9uLXNoZWxsIHN0YXIgZ3JhcGhpY3NcbiAgICB0aGlzLnN0YXJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuXG4gICAgLy8gRXhwYW5kaW5nIHNob2Nrd2F2ZSByaW5ncyAoaGlkZGVuIHVudGlsIHN1cGVybm92YSlcbiAgICB0aGlzLnNob2Nrd2F2ZVNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3Nob2Nrd2F2ZV9yaW5nJylcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDQpXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgIC5zZXRBbHBoYSgwKVxuICAgICAgLnNldFNjYWxlKDAuMSk7XG5cbiAgICB0aGlzLnNob2Nrd2F2ZVNwcml0ZTIgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdzaG9ja3dhdmVfcmluZycpXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCg0KVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAuc2V0QWxwaGEoMClcbiAgICAgIC5zZXRTY2FsZSgwLjEpO1xuXG4gICAgLy8gUGFydGljbGVzLCBhcnJvd3MsIGFuZCBjb2xsYXBzZSByaW5nc1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuXG4gICAgLy8gUmFkaWFsIHNoZWxsIGVsZW1lbnQgbGFiZWxzIGFsb25nIGN1dGF3YXkgbGluZVxuICAgIGNvbnN0IGFsbFNoZWxscyA9IFsuLi5GVVNJT05fU0hFTExTLCBJUk9OX0NPUkVfREVGXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGFsbFNoZWxscy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgbGJsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgYWxsU2hlbGxzW2ldLnN5bWJvbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgICAgc3Ryb2tlOiAnIzAzMDcxMicsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDYpO1xuICAgICAgdGhpcy5zaGVsbExhYmVscy5wdXNoKGxibCk7XG4gICAgfVxuXG4gICAgLy8gU2NyZWVuIGZsYXNoIG92ZXJsYXlcbiAgICB0aGlzLmZsYXNoUmVjdCA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDEwMCwgMTAwLCAweGZmZmZmZiwgMClcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDEwKVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpO1xuXG4gICAgLy8gS2V5Ym9hcmQgYmluZGluZ3NcbiAgICBpZiAodGhpcy5pbnB1dC5rZXlib2FyZCkge1xuICAgICAgdGhpcy5rZXlXID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlcpO1xuICAgICAgdGhpcy5rZXlTID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlMpO1xuICAgICAgdGhpcy5rZXlVcCA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5VUCk7XG4gICAgICB0aGlzLmtleURvd24gPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRE9XTik7XG4gICAgICB0aGlzLmtleVNwYWNlID0gdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlNQQUNFKTtcbiAgICAgIHRoaXMua2V5RSA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5FKTtcbiAgICAgIHRoaXMua2V5RyA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5HKTtcbiAgICAgIHRoaXMua2V5UiA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5SKTtcblxuICAgICAgdGhpcy5pbnB1dC5rZXlib2FyZC5vbigna2V5ZG93bi1TUEFDRScsICgpID0+IHRoaXMuaGFuZGxlUHJpbWFyeUFjdGlvbigpKTtcbiAgICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQub24oJ2tleWRvd24tRScsICgpID0+IHRoaXMuaGFuZGxlUHJpbWFyeUFjdGlvbigpKTtcbiAgICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQub24oJ2tleWRvd24tRycsICgpID0+IHRoaXMuaGFuZGxlR3Jhdml0eVJldmVyc2VBY3Rpb24oKSk7XG4gICAgICB0aGlzLmlucHV0LmtleWJvYXJkLm9uKCdrZXlkb3duLVInLCAoKSA9PiB0aGlzLmhhbmRsZUdyYXZpdHlSZXZlcnNlQWN0aW9uKCkpO1xuICAgIH1cblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy51cGRhdGVMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy51cGRhdGVMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVCb3VuZCkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVMYXlvdXQodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlVyA9IE1hdGgubWF4KDMyMCwgdyk7XG4gICAgY29uc3Qgc2FmZUggPSBNYXRoLm1heCgyNDAsIGgpO1xuICAgIHRoaXMuY3ggPSBzYWZlVyAqIDAuNTtcbiAgICAvLyBTaGlmdCBzdGFyIHNsaWdodGx5IHVwd2FyZCBzbyBib3R0b20gY29udHJvbCBjb25zb2xlIG5ldmVyIGNvdmVycyB0aGUgY29yZVxuICAgIGNvbnN0IHZlcnRpY2FsT2Zmc2V0ID0gc2FmZUggPCA1MDAgPyAtMTIgOiAtMjI7XG4gICAgdGhpcy5jeSA9IHNhZmVIICogMC40OCArIHZlcnRpY2FsT2Zmc2V0O1xuXG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4oc2FmZVcsIHNhZmVIKTtcbiAgICB0aGlzLnN0YXJNYXhSYWRpdXMgPSBQaGFzZXIuTWF0aC5DbGFtcChtaW5EaW0gKiAwLjI3LCA4OCwgMTk1KTtcblxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbihzYWZlVyAqIDAuNSwgc2FmZUggKiAwLjUpO1xuICAgICAgY29uc3Qgc2NhbGVYID0gc2FmZVcgLyB0aGlzLmJnSW1hZ2Uud2lkdGg7XG4gICAgICBjb25zdCBzY2FsZVkgPSBzYWZlSCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0U2NhbGUoTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpICogMS4wNCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuY29yb25hU3ByaXRlKSB7XG4gICAgICB0aGlzLmNvcm9uYVNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLmN5KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zaG9ja3dhdmVTcHJpdGUpIHtcbiAgICAgIHRoaXMuc2hvY2t3YXZlU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMuY3gsIHRoaXMuY3kpO1xuICAgICAgdGhpcy5zaG9ja3dhdmVTcHJpdGUyLnNldFBvc2l0aW9uKHRoaXMuY3gsIHRoaXMuY3kpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmZsYXNoUmVjdCkge1xuICAgICAgdGhpcy5mbGFzaFJlY3Quc2V0UG9zaXRpb24oc2FmZVcgKiAwLjUsIHNhZmVIICogMC41KTtcbiAgICAgIHRoaXMuZmxhc2hSZWN0LnNldFNpemUoc2FmZVcsIHNhZmVIKTtcbiAgICB9XG4gIH1cblxuICAvLyAtLS0gUHVibGljIEFQSSBmb3IgSFVEICYgd2luZG93LmdhbWUgLS0tXG5cbiAgcHVibGljIHN0YXJ0TmV3TWlzc2lvbihzaG93Rmlyc3ROb3RlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5waGFzZSA9ICdmdXNpb24nO1xuICAgIHRoaXMuc2ltUGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zaGVsbEluZGV4ID0gMDtcbiAgICB0aGlzLmNvdW50ZG93biA9IEZVU0lPTl9TSEVMTFNbMF0uZHVyYXRpb25TZWM7XG4gICAgdGhpcy5zaGVsbFByb2dyZXNzID0gMDtcbiAgICB0aGlzLmVxdWlsaWJyaXVtID0gMC41O1xuICAgIHRoaXMuc3RhYmlsaXR5ID0gMTAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMueWllbGRGb2UgPSAwLjI1O1xuICAgIHRoaXMuc3VyZ2UgPSB7IGFjdGl2ZTogZmFsc2UsIHR5cGU6ICdncmF2aXR5X3NwaWtlJywgbGFiZWw6ICcnLCBmb3JjZTogMCwgdGltZUxlZnQ6IDAgfTtcbiAgICB0aGlzLnN1cmdlQ29vbGRvd24gPSA0LjA7XG4gICAgdGhpcy5pcm9uVGltZXJNcyA9IDIwMDtcbiAgICB0aGlzLmJvdW5jZVJpbmdQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5ib3VuY2VBdHRlbXB0ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmJvdW5jZVJhdGluZyA9ICdOL0EnO1xuICAgIHRoaXMuYm91bmNlTXVsdGlwbGllciA9IDEuMDtcbiAgICB0aGlzLm5ldXRyaW5vQ2hhcmdlID0gMDtcbiAgICB0aGlzLm5ldXRyaW5vVGltZUxlZnQgPSA2LjU7XG4gICAgdGhpcy5zaG9ja3dhdmVSYWRpdXMgPSAwO1xuICAgIHRoaXMuaGFydmVzdFRpbWVMZWZ0ID0gNy41O1xuICAgIHRoaXMuZ3Jhdml0eUNoYXJnZXMgPSAzO1xuICAgIHRoaXMuZ3Jhdml0eVJldmVyc2VUaW1lciA9IDA7XG4gICAgdGhpcy5wYXJ0aWNsZXNSZWNsYWltZWQgPSAwO1xuICAgIHRoaXMuc3VtbWFyeSA9IG51bGw7XG4gICAgdGhpcy5iYW5uZXJUZXh0ID0gJyc7XG4gICAgdGhpcy5iYW5uZXJUaW1lciA9IDA7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLnNob3duTm90ZXMuY2xlYXIoKTtcbiAgICB0aGlzLnNob2Nrd2F2ZVNwcml0ZT8uc2V0QWxwaGEoMCkuc2V0U2NhbGUoMC4xKTtcbiAgICB0aGlzLnNob2Nrd2F2ZVNwcml0ZTI/LnNldEFscGhhKDApLnNldFNjYWxlKDAuMSk7XG5cbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdzaGVsbF90cmFuc2l0aW9uJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgaWYgKHNob3dGaXJzdE5vdGUpIHtcbiAgICAgIHRoaXMubWF5YmVUcmlnZ2VyTm90ZSgnaHlkcm9zdGF0aWMnKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2ltUGF1c2VkID0gcGF1c2VkO1xuICAgIGlmIChwYXVzZWQpIHtcbiAgICAgIHRoaXMudWlCb29zdCA9IGZhbHNlO1xuICAgICAgdGhpcy51aVZlbnQgPSBmYWxzZTtcbiAgICB9XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0Qm9vc3RIZWxkKGhlbGQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnVpQm9vc3QgPSBoZWxkO1xuICAgIGlmIChoZWxkICYmIHRoaXMucGhhc2UgPT09ICdmdXNpb24nICYmICF0aGlzLnNpbVBhdXNlZCkge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheSgnZnVzaW9uX2Jvb3N0JywgeyB2b2x1bWU6IDAuNDUsIG1pbkdhcE1zOiAyMjAsIGppdHRlcjogMC4wOCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0VmVudEhlbGQoaGVsZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudWlWZW50ID0gaGVsZDtcbiAgICBpZiAoaGVsZCAmJiB0aGlzLnBoYXNlID09PSAnZnVzaW9uJyAmJiAhdGhpcy5zaW1QYXVzZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXkoJ3ZlbnRfaGVhdCcsIHsgdm9sdW1lOiAwLjQ1LCBtaW5HYXBNczogMjIwLCBqaXR0ZXI6IDAuMDggfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhhbmRsZVByaW1hcnlBY3Rpb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2ltUGF1c2VkIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnZnVzaW9uJykge1xuICAgICAgaWYgKHRoaXMuc2hlbGxQcm9ncmVzcyA+PSAwLjk5OSB8fCB0aGlzLmNvdW50ZG93biA8PSAwLjAxKSB7XG4gICAgICAgIHRoaXMuYWR2YW5jZVNoZWxsKHRydWUpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnaXJvbl9ib3VuY2UnKSB7XG4gICAgICB0aGlzLmF0dGVtcHROZXV0cm9uQm91bmNlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICduZXV0cmlub193YXZlJykge1xuICAgICAgdGhpcy5wdW1wTmV1dHJpbm9XYXZlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdncmF2aXR5X2hhcnZlc3QnKSB7XG4gICAgICB0aGlzLmhhbmRsZUdyYXZpdHlSZXZlcnNlQWN0aW9uKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhhbmRsZUdyYXZpdHlSZXZlcnNlQWN0aW9uKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNpbVBhdXNlZCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdncmF2aXR5X2hhcnZlc3QnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuZ3Jhdml0eUNoYXJnZXMgPD0gMCB8fCB0aGlzLmdyYXZpdHlSZXZlcnNlVGltZXIgPiAwLjE1KSByZXR1cm47XG5cbiAgICB0aGlzLmdyYXZpdHlDaGFyZ2VzIC09IDE7XG4gICAgdGhpcy5ncmF2aXR5UmV2ZXJzZVRpbWVyID0gMS40NTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdncmF2aXR5X3JldmVyc2UnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA2KTtcbiAgICB0aGlzLnNob3dCYW5uZXIoJ0dSQVZJVFkgUkVWRVJTQUwgQUNUSVZFIFx1MjAxNCBQVUxMSU5HIE1BVFRFUiBJTldBUkQhJywgJ2luZm8nLCAxLjYpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHVibGljIHNraXBUb0lyb25Db2xsYXBzZUZvclRlc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc3RhcnROZXdNaXNzaW9uKGZhbHNlKTtcbiAgICB9XG4gICAgdGhpcy5zaGVsbEluZGV4ID0gRlVTSU9OX1NIRUxMUy5sZW5ndGggLSAxO1xuICAgIHRoaXMuZW50ZXJJcm9uQ29sbGFwc2UoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQdWJsaWNTdGF0ZSgpIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zY29yZSksXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHRoaXMuc3RhYmlsaXR5IC8gMzQpKSxcbiAgICAgIHNoZWxsSW5kZXg6IHRoaXMuc2hlbGxJbmRleCxcbiAgICAgIHN0YWJpbGl0eTogTWF0aC5yb3VuZCh0aGlzLnN0YWJpbGl0eSksXG4gICAgICBlcXVpbGlicml1bTogTnVtYmVyKHRoaXMuZXF1aWxpYnJpdW0udG9GaXhlZCgzKSksXG4gICAgICBjb3VudGRvd246IE51bWJlcih0aGlzLmNvdW50ZG93bi50b0ZpeGVkKDIpKSxcbiAgICAgIHBsYXllcjogeyB4OiBNYXRoLnJvdW5kKHRoaXMuY3gpLCB5OiBNYXRoLnJvdW5kKHRoaXMuY3kpIH0sXG4gICAgfTtcbiAgfVxuXG4gIC8vIC0tLSBNYWluIFVwZGF0ZSBMb29wIC0tLVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YU1zIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIFBvbGwga2V5Ym9hcmQgJiBoYXJkd2FyZSBnYW1lcGFkXG4gICAgdGhpcy5wb2xsSW5wdXRzKCk7XG5cbiAgICBpZiAodGhpcy5oaXRzdG9wVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmhpdHN0b3BUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuaGl0c3RvcFRpbWVyIC0gZHQpO1xuICAgICAgdGhpcy5yZW5kZXJTY2VuZShkdCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZmxhc2hBbHBoYSA+IDApIHtcbiAgICAgIHRoaXMuZmxhc2hBbHBoYSA9IE1hdGgubWF4KDAsIHRoaXMuZmxhc2hBbHBoYSAtIGR0ICogMS45KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5iYW5uZXJUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuYmFubmVyVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmJhbm5lclRpbWVyIC0gZHQpO1xuICAgICAgaWYgKHRoaXMuYmFubmVyVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmJhbm5lclRleHQgPSAnJztcbiAgICAgICAgdGhpcy5iYW5uZXJUb25lID0gJyc7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnNpbVBhdXNlZCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2Z1c2lvbicpIHtcbiAgICAgICAgdGhpcy51cGRhdGVGdXNpb25QaGFzZShkdCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdpcm9uX2JvdW5jZScpIHtcbiAgICAgICAgdGhpcy51cGRhdGVJcm9uQm91bmNlUGhhc2UoZHQpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnbmV1dHJpbm9fd2F2ZScpIHtcbiAgICAgICAgdGhpcy51cGRhdGVOZXV0cmlub1dhdmVQaGFzZShkdCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdncmF2aXR5X2hhcnZlc3QnKSB7XG4gICAgICAgIHRoaXMudXBkYXRlR3Jhdml0eUhhcnZlc3RQaGFzZShkdCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVQYXJ0aWNsZXMoZHQpO1xuICAgIHRoaXMucmVuZGVyU2NlbmUoZHQpO1xuXG4gICAgdGhpcy5odWRFbWl0QWNjdW0gKz0gZHQ7XG4gICAgaWYgKHRoaXMuaHVkRW1pdEFjY3VtID49IDAuMDUpIHtcbiAgICAgIHRoaXMuaHVkRW1pdEFjY3VtID0gMDtcbiAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9sbElucHV0cygpOiB2b2lkIHtcbiAgICBsZXQgZ3BCb29zdCA9IGZhbHNlO1xuICAgIGxldCBncFZlbnQgPSBmYWxzZTtcbiAgICBsZXQgZ3BBY3Rpb24gPSBmYWxzZTtcblxuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgIGZvciAoY29uc3QgcGFkIG9mIHBhZHMpIHtcbiAgICAgIGlmICghcGFkKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGF4aXNZID0gcGFkLmF4ZXNbMV0gPz8gMDtcbiAgICAgIGlmIChheGlzWSA8IC0wLjM1IHx8IHBhZC5idXR0b25zWzEyXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1s3XT8ucHJlc3NlZCkgZ3BCb29zdCA9IHRydWU7XG4gICAgICBpZiAoYXhpc1kgPiAwLjM1IHx8IHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1s2XT8ucHJlc3NlZCkgZ3BWZW50ID0gdHJ1ZTtcbiAgICAgIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1syXT8ucHJlc3NlZCkgZ3BBY3Rpb24gPSB0cnVlO1xuICAgIH1cblxuICAgIGlmIChncEFjdGlvbiAmJiAhdGhpcy5ncFByZXZBY3Rpb24pIHtcbiAgICAgIHRoaXMuaGFuZGxlUHJpbWFyeUFjdGlvbigpO1xuICAgIH1cbiAgICB0aGlzLmdwUHJldkFjdGlvbiA9IGdwQWN0aW9uO1xuXG4gICAgdGhpcy5pbnB1dEJvb3N0ID0gQm9vbGVhbih0aGlzLnVpQm9vc3QgfHwgdGhpcy5rZXlXPy5pc0Rvd24gfHwgdGhpcy5rZXlVcD8uaXNEb3duIHx8IGdwQm9vc3QpO1xuICAgIHRoaXMuaW5wdXRWZW50ID0gQm9vbGVhbih0aGlzLnVpVmVudCB8fCB0aGlzLmtleVM/LmlzRG93biB8fCB0aGlzLmtleURvd24/LmlzRG93biB8fCBncFZlbnQpO1xuICB9XG5cbiAgLy8gLS0tIFBoYXNlIDE6IENvbmNlbnRyaWMgRnVzaW9uIFNoZWxscyAtLS1cblxuICBwcml2YXRlIHVwZGF0ZUZ1c2lvblBoYXNlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzaGVsbCA9IEZVU0lPTl9TSEVMTFNbdGhpcy5zaGVsbEluZGV4XTtcblxuICAgIC8vIENvdW50ZG93biBhY2NlbGVyYXRlcyB0aHJvdWdoIHNoZWxsc1xuICAgIGlmICh0aGlzLmNvdW50ZG93biA+IDApIHtcbiAgICAgIHRoaXMuY291bnRkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5jb3VudGRvd24gLSBkdCk7XG4gICAgICB0aGlzLnNoZWxsUHJvZ3Jlc3MgPSBQaGFzZXIuTWF0aC5DbGFtcCgxIC0gdGhpcy5jb3VudGRvd24gLyBzaGVsbC5kdXJhdGlvblNlYywgMCwgMSk7XG4gICAgfVxuXG4gICAgLy8gQ29yZSBzdXJnZXMgc3RhcnQgZnJvbSBDYXJib24gc2hlbGwgb253YXJkIChzaGVsbEluZGV4ID49IDIpXG4gICAgaWYgKHRoaXMuc2hlbGxJbmRleCA+PSAyKSB7XG4gICAgICBpZiAodGhpcy5zdXJnZS5hY3RpdmUpIHtcbiAgICAgICAgdGhpcy5zdXJnZS50aW1lTGVmdCAtPSBkdDtcbiAgICAgICAgaWYgKHRoaXMuc3VyZ2UudGltZUxlZnQgPD0gMCkge1xuICAgICAgICAgIHRoaXMuc3VyZ2UuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5zdXJnZUNvb2xkb3duID0gMy4yIC0gdGhpcy5zaGVsbEluZGV4ICogMC4yNTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdXJnZUNvb2xkb3duIC09IGR0O1xuICAgICAgICBpZiAodGhpcy5zdXJnZUNvb2xkb3duIDw9IDAgJiYgdGhpcy5jb3VudGRvd24gPiAyLjApIHtcbiAgICAgICAgICBjb25zdCBpc0dyYXZpdHkgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjcgKyB0aGlzLnNoZWxsSW5kZXgpID49IDA7XG4gICAgICAgICAgdGhpcy5zdXJnZSA9IHtcbiAgICAgICAgICAgIGFjdGl2ZTogdHJ1ZSxcbiAgICAgICAgICAgIHR5cGU6IGlzR3Jhdml0eSA/ICdncmF2aXR5X3NwaWtlJyA6ICd0aGVybWFsX2ZsYXJlJyxcbiAgICAgICAgICAgIGxhYmVsOiBpc0dyYXZpdHkgPyAnR1JBVklUWSBTUElLRSBcdTIwMTQgQk9PU1QgRlVTSU9OIScgOiAnVEhFUk1BTCBGTEFSRSBcdTIwMTQgVkVOVCBIRUFUIScsXG4gICAgICAgICAgICBmb3JjZTogaXNHcmF2aXR5ID8gLTAuMTcgOiAwLjE5LFxuICAgICAgICAgICAgdGltZUxlZnQ6IDIuMyxcbiAgICAgICAgICB9O1xuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXkoJ3dhcm5pbmdfY2hpbWUnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICAgICAgICB0aGlzLnNob3dCYW5uZXIodGhpcy5zdXJnZS5sYWJlbCwgJ3dhcm4nLCAyLjIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRXF1aWxpYnJpdW0gcGh5c2ljczogZ3Jhdml0eSBwdWxscyB0b3dhcmQgMCAobGVmdCksIGZ1c2lvbiBib29zdCBwdXNoZXMgdG93YXJkIDEgKHJpZ2h0KVxuICAgIGNvbnN0IG5hdHVyYWxPc2MgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAoMS43ICsgdGhpcy5zaGVsbEluZGV4ICogMC4zNSkpICogc2hlbGwudHVyYnVsZW5jZTtcbiAgICBsZXQgZGVsdGFFcSA9IC1zaGVsbC5ncmF2aXR5UHVsbCArIG5hdHVyYWxPc2M7XG4gICAgaWYgKHRoaXMuc3VyZ2UuYWN0aXZlKSB7XG4gICAgICBkZWx0YUVxICs9IHRoaXMuc3VyZ2UuZm9yY2U7XG4gICAgfVxuICAgIGlmICh0aGlzLmlucHV0Qm9vc3QpIHtcbiAgICAgIGRlbHRhRXEgKz0gMC40NDtcbiAgICAgIHRoaXMuc3Bhd25GdXNpb25QYXJ0aWNsZXMoMSwgc2hlbGwuY29sb3JOdW0sIDEpO1xuICAgIH1cbiAgICBpZiAodGhpcy5pbnB1dFZlbnQpIHtcbiAgICAgIGRlbHRhRXEgLT0gMC40NDtcbiAgICAgIHRoaXMuc3Bhd25GdXNpb25QYXJ0aWNsZXMoMSwgMHhhNzhiZmEsIC0xKTtcbiAgICB9XG5cbiAgICB0aGlzLmVxdWlsaWJyaXVtID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5lcXVpbGlicml1bSArIGRlbHRhRXEgKiBkdCwgMC4wMiwgMC45OCk7XG5cbiAgICBjb25zdCBkaXN0RnJvbUNlbnRlciA9IE1hdGguYWJzKHRoaXMuZXF1aWxpYnJpdW0gLSAwLjUpO1xuICAgIGNvbnN0IGluU3dlZXQgPSBkaXN0RnJvbUNlbnRlciA8PSBzaGVsbC5zd2VldFNwb3RIYWxmV2lkdGg7XG5cbiAgICBpZiAoaW5Td2VldCkge1xuICAgICAgLy8gUmV3YXJkIGJhbGFuY2VkIGh5ZHJvc3RhdGljIGVxdWlsaWJyaXVtXG4gICAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGFiaWxpdHkgKyA0LjUgKiBkdCk7XG4gICAgICBjb25zdCBtdWx0ID0gMSArIHRoaXMuc2hlbGxJbmRleCAqIDAuMzU7XG4gICAgICB0aGlzLnNjb3JlICs9IDQ4ICogbXVsdCAqIGR0O1xuICAgICAgdGhpcy55aWVsZEZvZSArPSAwLjAyNSAqIG11bHQgKiBkdDtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRHJhaW4gc3RhYmlsaXR5IHByb3BvcnRpb25hbGx5IHRvIGhvdyBmYXIgb3V0IG9mIGJhbGFuY2VcbiAgICAgIGNvbnN0IHNldmVyaXR5ID0gKGRpc3RGcm9tQ2VudGVyIC0gc2hlbGwuc3dlZXRTcG90SGFsZldpZHRoKSAvICgwLjUgLSBzaGVsbC5zd2VldFNwb3RIYWxmV2lkdGgpO1xuICAgICAgdGhpcy5zdGFiaWxpdHkgPSBNYXRoLm1heCgwLCB0aGlzLnN0YWJpbGl0eSAtICgxMSArIHNldmVyaXR5ICogMjApICogZHQpO1xuICAgICAgaWYgKHRoaXMuc3RhYmlsaXR5IDwgMzUgJiYgdGhpcy5iYW5uZXJUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc2hvd0Jhbm5lcihcbiAgICAgICAgICB0aGlzLmVxdWlsaWJyaXVtIDwgMC41ID8gJ0NPUkUgQ09NUFJFU1NJTkcgXHUyMDE0IEJPT1NUIEZVU0lPTiEnIDogJ09WRVJIRUFUSU5HIFx1MjAxNCBWRU5UIEhFQVQhJyxcbiAgICAgICAgICAnd2FybicsXG4gICAgICAgICAgMS4yLFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFtYmllbnQgcGxhc21hIHNwYXJrc1xuICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgMC4zMikge1xuICAgICAgdGhpcy5zcGF3bkZ1c2lvblBhcnRpY2xlcygxLCBzaGVsbC5jb2xvck51bSwgMC42KTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBmYWlsdXJlXG4gICAgaWYgKHRoaXMuc3RhYmlsaXR5IDw9IDApIHtcbiAgICAgIHRoaXMudHJpZ2dlckZhaWx1cmUoXG4gICAgICAgIHRoaXMuZXF1aWxpYnJpdW0gPCAwLjVcbiAgICAgICAgICA/ICdHcmF2aXR5IGNydXNoZWQgdGhlIHN0YXIgYmVmb3JlIElyb24gY291bGQgZm9ybSEgVXNlIEJPT1NUIEZVU0lPTiB0byBwdXNoIGJhY2sgYWdhaW5zdCBpbndhcmQgZ3Jhdml0eS4nXG4gICAgICAgICAgOiAnUnVuYXdheSB0aGVybWFsIHByZXNzdXJlIGJsZXcgdGhlIG91dGVyIHNoZWxsIGFwYXJ0IHByZW1hdHVyZWx5ISBVc2UgVkVOVCBIRUFUIHRvIGtlZXAgdGVtcGVyYXR1cmUgYmFsYW5jZWQuJyxcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQXV0by1hZHZhbmNlIGlmIHBsYXllciB3YWl0cyAyLjVzIGFmdGVyIGNvdW50ZG93biBoaXRzIDAsIG9yIHByb21wdCB0aGVtIHRvIHByZXNzIElnbml0ZSBOZXh0XG4gICAgaWYgKHRoaXMuY291bnRkb3duIDw9IDApIHtcbiAgICAgIGlmICh0aGlzLmJhbm5lclRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5zaG93QmFubmVyKFxuICAgICAgICAgIHRoaXMuc2hlbGxJbmRleCA8IEZVU0lPTl9TSEVMTFMubGVuZ3RoIC0gMVxuICAgICAgICAgICAgPyAnU0hFTEwgQ09NUExFVEUgXHUyMDE0IFRBUCBJR05JVEUgTkVYVCBbU1BBQ0VdISdcbiAgICAgICAgICAgIDogJ1NJTElDT04gRVhIQVVTVEVEIFx1MjAxNCBJR05JVEUgSVJPTiBDT1JFIScsXG4gICAgICAgICAgJ2luZm8nLFxuICAgICAgICAgIDEuMixcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VTaGVsbChtYW51YWxCb251czogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChtYW51YWxCb251cykge1xuICAgICAgdGhpcy5zY29yZSArPSAxODAgKyB0aGlzLnNoZWxsSW5kZXggKiA2MDtcbiAgICAgIHRoaXMueWllbGRGb2UgKz0gMC4wODtcbiAgICB9XG4gICAgdGhpcy5mbGFzaEFscGhhID0gMC40NTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA3KTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdzaGVsbF90cmFuc2l0aW9uJywgeyB2b2x1bWU6IDAuNzggfSk7XG5cbiAgICAvLyBCdXJzdCBvZiBzaGVsbCBwYXJ0aWNsZXNcbiAgICBjb25zdCBjdXJyQ29sb3IgPSBGVVNJT05fU0hFTExTW3RoaXMuc2hlbGxJbmRleF0uY29sb3JOdW07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICB0aGlzLnNwYXduRnVzaW9uUGFydGljbGVzKDEsIGN1cnJDb2xvciwgMS44KTtcbiAgICB9XG5cbiAgICB0aGlzLnNoZWxsSW5kZXggKz0gMTtcbiAgICB0aGlzLnN1cmdlLmFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuZXF1aWxpYnJpdW0gPSAwLjU7XG5cbiAgICBpZiAodGhpcy5zaGVsbEluZGV4IDwgRlVTSU9OX1NIRUxMUy5sZW5ndGgpIHtcbiAgICAgIGNvbnN0IG5leHQgPSBGVVNJT05fU0hFTExTW3RoaXMuc2hlbGxJbmRleF07XG4gICAgICB0aGlzLmNvdW50ZG93biA9IG5leHQuZHVyYXRpb25TZWM7XG4gICAgICB0aGlzLnNoZWxsUHJvZ3Jlc3MgPSAwO1xuICAgICAgdGhpcy5zaG93QmFubmVyKGBJR05JVEVEICR7bmV4dC5uYW1lLnRvVXBwZXJDYXNlKCl9ICgke25leHQucmVhbFRpbWVzY2FsZX0pYCwgJ2luZm8nLCAyLjApO1xuICAgICAgaWYgKG5leHQubm90ZUlkKSB7XG4gICAgICAgIHRoaXMubWF5YmVUcmlnZ2VyTm90ZShuZXh0Lm5vdGVJZCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZW50ZXJJcm9uQ29sbGFwc2UoKTtcbiAgICB9XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICAvLyAtLS0gUGhhc2UgMjogSXJvbiBDb3JlIENvbGxhcHNlICYgTmV1dHJvbiBEZWdlbmVyYWN5IEJvdW5jZSAoMC4ycyBpbiBTbG93LU1vISkgLS0tXG5cbiAgcHJpdmF0ZSBlbnRlcklyb25Db2xsYXBzZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ2lyb25fYm91bmNlJztcbiAgICB0aGlzLmlyb25UaW1lck1zID0gMjAwO1xuICAgIHRoaXMuYm91bmNlUmluZ1Byb2dyZXNzID0gMC4wNTtcbiAgICB0aGlzLmJvdW5jZUF0dGVtcHRlZCA9IGZhbHNlO1xuICAgIHRoaXMuYm91bmNlUmF0aW5nID0gJ04vQSc7XG4gICAgdGhpcy5hdWRpbz8ucGxheSgnaXJvbl9hbGFybScsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDMyMCwgMC4wMTEpO1xuICAgIHRoaXMuc2hvd0Jhbm5lcignSVJPTiBDT1JFIEZPUk1FRCBcdTIwMTQgQ09MTEFQU0lORyBBVCAyNSUgTElHSFQgU1BFRUQhJywgJ3dhcm4nLCAyLjYpO1xuICAgIHRoaXMubWF5YmVUcmlnZ2VyTm90ZSgnaXJvbl9jb2xsYXBzZScpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVJcm9uQm91bmNlUGhhc2UoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIDAuMjAwIHNlY29uZHMgZGlsYXRlZCBpbnRvIH40LjQgc2Vjb25kcyBvZiB0ZW5zZSByZWFjdGlvbiB0aW1lXG4gICAgY29uc3QgY29sbGFwc2VSYXRlID0gMSAvIDQuNDtcbiAgICB0aGlzLmJvdW5jZVJpbmdQcm9ncmVzcyArPSBkdCAqIGNvbGxhcHNlUmF0ZTtcbiAgICB0aGlzLmlyb25UaW1lck1zID0gTWF0aC5tYXgoMCwgMjAwICogKDEgLSB0aGlzLmJvdW5jZVJpbmdQcm9ncmVzcykpO1xuXG4gICAgLy8gSW53YXJkIGltcGxvc2lvbiBzcGFya3NcbiAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuNzUpIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgZGlzdCA9IHRoaXMuc3Rhck1heFJhZGl1cyAqICgwLjQgKyBNYXRoLnJhbmRvbSgpICogMC42NSk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy5jeCArIE1hdGguY29zKGFuZ2xlKSAqIGRpc3QsXG4gICAgICAgIHk6IHRoaXMuY3kgKyBNYXRoLnNpbihhbmdsZSkgKiBkaXN0LFxuICAgICAgICB2eDogLU1hdGguY29zKGFuZ2xlKSAqIDE4NSxcbiAgICAgICAgdnk6IC1NYXRoLnNpbihhbmdsZSkgKiAxODUsXG4gICAgICAgIHJhZGl1czogMi4yICsgTWF0aC5yYW5kb20oKSAqIDIsXG4gICAgICAgIGNvbG9yOiAweGZjYTVhNSxcbiAgICAgICAgYWxwaGE6IDAuOSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC41NSxcbiAgICAgICAga2luZDogJ3NwYXJrJyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmJvdW5jZVJpbmdQcm9ncmVzcyA+PSAxLjAgJiYgIXRoaXMuYm91bmNlQXR0ZW1wdGVkKSB7XG4gICAgICAvLyBBdXRvLXJlYm91bmQgd2l0aCBsb3dlciBtdWx0aXBsaWVyIGlmIHBsYXllciBkaWRuJ3QgcHJlc3MgaW4gdGltZVxuICAgICAgdGhpcy5ib3VuY2VBdHRlbXB0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5ib3VuY2VSYXRpbmcgPSAnTUlTU0VEJztcbiAgICAgIHRoaXMuYm91bmNlTXVsdGlwbGllciA9IDAuODU7XG4gICAgICB0aGlzLmNvbXBsZXRlTmV1dHJvbkJvdW5jZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXR0ZW1wdE5ldXRyb25Cb3VuY2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYm91bmNlQXR0ZW1wdGVkKSByZXR1cm47XG4gICAgdGhpcy5ib3VuY2VBdHRlbXB0ZWQgPSB0cnVlO1xuXG4gICAgLy8gU3dlZXQgc3BvdCBjZW50ZXJlZCBhdCAwLjc4XG4gICAgY29uc3QgZGlmZiA9IE1hdGguYWJzKHRoaXMuYm91bmNlUmluZ1Byb2dyZXNzIC0gMC43OCk7XG4gICAgaWYgKGRpZmYgPD0gMC4wNzUpIHtcbiAgICAgIHRoaXMuYm91bmNlUmF0aW5nID0gJ1BFUkZFQ1QnO1xuICAgICAgdGhpcy5ib3VuY2VNdWx0aXBsaWVyID0gMS42NTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNjUwO1xuICAgICAgdGhpcy55aWVsZEZvZSArPSAwLjQ1O1xuICAgICAgdGhpcy5zaG93QmFubmVyKCdQRVJGRUNUIE5FVVRST04gREVHRU5FUkFDWSBCT1VOQ0UhIChcdTAwRDcxLjY1KScsICdpbmZvJywgMi4yKTtcbiAgICB9IGVsc2UgaWYgKGRpZmYgPD0gMC4xNikge1xuICAgICAgdGhpcy5ib3VuY2VSYXRpbmcgPSAnR1JFQVQnO1xuICAgICAgdGhpcy5ib3VuY2VNdWx0aXBsaWVyID0gMS4zO1xuICAgICAgdGhpcy5zY29yZSArPSA0MDA7XG4gICAgICB0aGlzLnlpZWxkRm9lICs9IDAuMjg7XG4gICAgICB0aGlzLnNob3dCYW5uZXIoJ0dSRUFUIENPUkUgUkVCT1VORCEgKFx1MDBENzEuMzApJywgJ2luZm8nLCAyLjApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJvdW5jZVJhdGluZyA9ICdHT09EJztcbiAgICAgIHRoaXMuYm91bmNlTXVsdGlwbGllciA9IDEuMDU7XG4gICAgICB0aGlzLnNjb3JlICs9IDIwMDtcbiAgICAgIHRoaXMueWllbGRGb2UgKz0gMC4xNTtcbiAgICAgIHRoaXMuc2hvd0Jhbm5lcignQ09SRSBSRUJPVU5ERUQgT0ZGIE5FVVRST04gV0FMTCEnLCAnaW5mbycsIDEuOCk7XG4gICAgfVxuXG4gICAgdGhpcy5jb21wbGV0ZU5ldXRyb25Cb3VuY2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVOZXV0cm9uQm91bmNlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8/LnBsYXkoJ25ldXRyb25fYm91bmNlJywgeyB2b2x1bWU6IDAuOSB9KTtcbiAgICB0aGlzLmhpdHN0b3BUaW1lciA9IDAuMDk7XG4gICAgdGhpcy5mbGFzaEFscGhhID0gMC45MjtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgzODAsIDAuMDE4KTtcblxuICAgIC8vIFRyYW5zaXRpb24gdG8gTmV1dHJpbm8tRHJpdmVuIFNob2Nrd2F2ZSBwaGFzZVxuICAgIHRoaXMucGhhc2UgPSAnbmV1dHJpbm9fd2F2ZSc7XG4gICAgdGhpcy5uZXV0cmlub0NoYXJnZSA9IDAuMTg7XG4gICAgdGhpcy5uZXV0cmlub1RpbWVMZWZ0ID0gNi41O1xuICAgIHRoaXMubWF5YmVUcmlnZ2VyTm90ZSgnbmV1dHJpbm9fd2F2ZScpO1xuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgLy8gLS0tIFBoYXNlIDM6IE5ldXRyaW5vLURyaXZlbiBTaG9ja3dhdmUgLS0tXG5cbiAgcHJpdmF0ZSB1cGRhdGVOZXV0cmlub1dhdmVQaGFzZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5uZXV0cmlub1RpbWVMZWZ0ID0gTWF0aC5tYXgoMCwgdGhpcy5uZXV0cmlub1RpbWVMZWZ0IC0gZHQpO1xuICAgIC8vIEdlbnRsZSBzdGFsbCBkZWNheSBzbyBwbGF5ZXIgYWN0aXZlbHkgdGFwcyB0byBicmVhayB0aHJvdWdoXG4gICAgdGhpcy5uZXV0cmlub0NoYXJnZSA9IE1hdGgubWF4KDAuMSwgdGhpcy5uZXV0cmlub0NoYXJnZSAtIDAuMDkgKiBkdCk7XG5cbiAgICAvLyBFbWl0IGdob3N0bHkgY3lhbiBuZXV0cmlubyBzdHJlYWtzIG91dHdhcmRcbiAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuNjUpIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy5jeCArIE1hdGguY29zKGEpICogMTgsXG4gICAgICAgIHk6IHRoaXMuY3kgKyBNYXRoLnNpbihhKSAqIDE4LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiAoMjQwICsgTWF0aC5yYW5kb20oKSAqIDE0MCksXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqICgyNDAgKyBNYXRoLnJhbmRvbSgpICogMTQwKSxcbiAgICAgICAgcmFkaXVzOiAyLjMsXG4gICAgICAgIGNvbG9yOiAweDY3ZThmOSxcbiAgICAgICAgYWxwaGE6IDAuOTUsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNjUsXG4gICAgICAgIGtpbmQ6ICduZXV0cmlubycsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5uZXV0cmlub0NoYXJnZSA+PSAxLjAgfHwgdGhpcy5uZXV0cmlub1RpbWVMZWZ0IDw9IDApIHtcbiAgICAgIHRoaXMudW5sZWFzaFNob2Nrd2F2ZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcHVtcE5ldXRyaW5vV2F2ZSgpOiB2b2lkIHtcbiAgICB0aGlzLm5ldXRyaW5vQ2hhcmdlID0gTWF0aC5taW4oMS4wLCB0aGlzLm5ldXRyaW5vQ2hhcmdlICsgMC4xNyk7XG4gICAgdGhpcy5zY29yZSArPSAzNTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdmdXNpb25fYm9vc3QnLCB7IHZvbHVtZTogMC42LCByYXRlOiAxLjE1ICsgdGhpcy5uZXV0cmlub0NoYXJnZSAqIDAuNSwgbWluR2FwTXM6IDcwIH0pO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDcwLCAwLjAwNSk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDEwOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy5jeCArIE1hdGguY29zKGEpICogMjAsXG4gICAgICAgIHk6IHRoaXMuY3kgKyBNYXRoLnNpbihhKSAqIDIwLFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiAzMjAsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIDMyMCxcbiAgICAgICAgcmFkaXVzOiAzLjAsXG4gICAgICAgIGNvbG9yOiAweGE1ZjNmYyxcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNTUsXG4gICAgICAgIGtpbmQ6ICduZXV0cmlubycsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5uZXV0cmlub0NoYXJnZSA+PSAxLjApIHtcbiAgICAgIHRoaXMudW5sZWFzaFNob2Nrd2F2ZSgpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdW5sZWFzaFNob2Nrd2F2ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ2dyYXZpdHlfaGFydmVzdCc7XG4gICAgdGhpcy5zaG9ja3dhdmVSYWRpdXMgPSB0aGlzLnN0YXJNYXhSYWRpdXMgKiAwLjI1O1xuICAgIHRoaXMuc2hvY2t3YXZlU3BlZWQgPSA4NTtcbiAgICB0aGlzLmhhcnZlc3RUaW1lTGVmdCA9IDcuNTtcbiAgICB0aGlzLmdyYXZpdHlDaGFyZ2VzID0gMztcbiAgICB0aGlzLmdyYXZpdHlSZXZlcnNlVGltZXIgPSAwO1xuICAgIHRoaXMucGFydGljbGVzUmVjbGFpbWVkID0gMDtcblxuICAgIHRoaXMuYXVkaW8/LnBsYXkoJ25ldXRyaW5vX3Nob2Nrd2F2ZScsIHsgdm9sdW1lOiAwLjk1IH0pO1xuICAgIHRoaXMuaGl0c3RvcFRpbWVyID0gMC4wODtcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSAxLjA7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoNTIwLCAwLjAyNCk7XG5cbiAgICAvLyBTcGF3biBidXJzdCBvZiBoZWF2eS1lbGVtZW50IHBhcnRpY2xlcyB0cnlpbmcgdG8gZXNjYXBlIG91dHdhcmRcbiAgICBjb25zdCBlbGVtQ29sb3JzID0gWzB4ZmJiZjI0LCAweGZkZTA0NywgMHgzOGJkZjgsIDB4ZmI5MjNjLCAweGU4NzlmOSwgMHgzNGQzOTldO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDg7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChpIC8gNDgpICogTWF0aC5QSSAqIDIgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjEyO1xuICAgICAgY29uc3Qgc3BkID0gOTUgKyBNYXRoLnJhbmRvbSgpICogMTE1O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IHRoaXMuY3ggKyBNYXRoLmNvcyhhKSAqICh0aGlzLnN0YXJNYXhSYWRpdXMgKiAwLjM1KSxcbiAgICAgICAgeTogdGhpcy5jeSArIE1hdGguc2luKGEpICogKHRoaXMuc3Rhck1heFJhZGl1cyAqIDAuMzUpLFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCxcbiAgICAgICAgcmFkaXVzOiA0LjUgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBjb2xvcjogZWxlbUNvbG9yc1tpICUgZWxlbUNvbG9ycy5sZW5ndGhdLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogOC41LFxuICAgICAgICBraW5kOiAnZWxlbWVudCcsXG4gICAgICAgIHJlY2xhaW1lZDogZmFsc2UsXG4gICAgICAgIHN1cGVyaGVhdGVkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuc2hvd0Jhbm5lcignU0hPQ0tXQVZFIFVOTEVBU0hFRCEgVVNFIEdSQVZJVFkgUkVWRVJTQUwgVE8gRk9SR0UgR09MRCEnLCAnaW5mbycsIDIuNSk7XG4gICAgdGhpcy5tYXliZVRyaWdnZXJOb3RlKCdncmF2aXR5X3JldmVyc2FsJyk7XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICAvLyAtLS0gUGhhc2UgNDogR3Jhdml0eSBSZXZlcnNhbCBIZWF2eS1FbGVtZW50IEhhcnZlc3QgLS0tXG5cbiAgcHJpdmF0ZSB1cGRhdGVHcmF2aXR5SGFydmVzdFBoYXNlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmhhcnZlc3RUaW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMuaGFydmVzdFRpbWVMZWZ0IC0gZHQpO1xuICAgIHRoaXMuc2hvY2t3YXZlUmFkaXVzICs9IHRoaXMuc2hvY2t3YXZlU3BlZWQgKiBkdDtcbiAgICB0aGlzLnNob2Nrd2F2ZVNwZWVkID0gTWF0aC5taW4oMTgwLCB0aGlzLnNob2Nrd2F2ZVNwZWVkICsgMTAgKiBkdCk7XG5cbiAgICBpZiAodGhpcy5ncmF2aXR5UmV2ZXJzZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5ncmF2aXR5UmV2ZXJzZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5ncmF2aXR5UmV2ZXJzZVRpbWVyIC0gZHQpO1xuICAgIH1cblxuICAgIC8vIFNwYXduIG9jY2FzaW9uYWwgZXh0cmEgZXNjYXBpbmcgcGFydGljbGVzXG4gICAgaWYgKHRoaXMuaGFydmVzdFRpbWVMZWZ0ID4gMS41ICYmIE1hdGgucmFuZG9tKCkgPCAwLjI1KSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IHRoaXMuY3ggKyBNYXRoLmNvcyhhKSAqICh0aGlzLnNob2Nrd2F2ZVJhZGl1cyAqIDAuOSksXG4gICAgICAgIHk6IHRoaXMuY3kgKyBNYXRoLnNpbihhKSAqICh0aGlzLnNob2Nrd2F2ZVJhZGl1cyAqIDAuOSksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIDE0NSxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogMTQ1LFxuICAgICAgICByYWRpdXM6IDQuNSxcbiAgICAgICAgY29sb3I6IDB4MzhiZGY4LFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogNi4wLFxuICAgICAgICBraW5kOiAnZWxlbWVudCcsXG4gICAgICAgIHJlY2xhaW1lZDogZmFsc2UsXG4gICAgICAgIHN1cGVyaGVhdGVkOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmhhcnZlc3RUaW1lTGVmdCA8PSAwKSB7XG4gICAgICB0aGlzLmZpbmlzaFZpY3RvcnkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFZpY3RvcnkoKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICd2aWN0b3J5JztcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5hdWRpbz8ucGxheSgndmljdG9yeV9mYW5mYXJlJywgeyB2b2x1bWU6IDAuODUgfSk7XG5cbiAgICBjb25zdCBmaW5hbFlpZWxkID0gTnVtYmVyKCh0aGlzLnlpZWxkRm9lICogdGhpcy5ib3VuY2VNdWx0aXBsaWVyKS50b0ZpeGVkKDIpKTtcbiAgICBjb25zdCBmaW5hbFNjb3JlID0gTWF0aC5yb3VuZCh0aGlzLnNjb3JlICogdGhpcy5ib3VuY2VNdWx0aXBsaWVyKTtcblxuICAgIGxldCBncmFkZTogU3VwZXJub3ZhU3VtbWFyeVsnZ3JhZGUnXSA9ICdDJztcbiAgICBpZiAoZmluYWxTY29yZSA+PSAyNDAwKSBncmFkZSA9ICdTJztcbiAgICBlbHNlIGlmIChmaW5hbFNjb3JlID49IDE4MDApIGdyYWRlID0gJ0EnO1xuICAgIGVsc2UgaWYgKGZpbmFsU2NvcmUgPj0gMTIwMCkgZ3JhZGUgPSAnQic7XG5cbiAgICBjb25zdCBudW1FbGVtZW50cyA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgNCArIE1hdGguZmxvb3IodGhpcy5wYXJ0aWNsZXNSZWNsYWltZWQgLyA1KSArICh0aGlzLmJvdW5jZVJhdGluZyA9PT0gJ1BFUkZFQ1QnID8gMiA6IDApLFxuICAgICAgNCxcbiAgICAgIEhFQVZZX0VMRU1FTlRTX1BPT0wubGVuZ3RoLFxuICAgICk7XG4gICAgY29uc3QgZWxlbWVudHNGb3JnZWQgPSBIRUFWWV9FTEVNRU5UU19QT09MLnNsaWNlKDAsIG51bUVsZW1lbnRzKTtcblxuICAgIGNvbnN0IGlzTmV3QmVzdCA9IGZpbmFsU2NvcmUgPiB0aGlzLnN0b3JhZ2UuZGF0YS5oaWdoU2NvcmU7XG4gICAgaWYgKGlzTmV3QmVzdCkge1xuICAgICAgdGhpcy5zdG9yYWdlLmRhdGEuaGlnaFNjb3JlID0gZmluYWxTY29yZTtcbiAgICB9XG4gICAgaWYgKGZpbmFsWWllbGQgPiB0aGlzLnN0b3JhZ2UuZGF0YS5iZXN0WWllbGRGb2UpIHtcbiAgICAgIHRoaXMuc3RvcmFnZS5kYXRhLmJlc3RZaWVsZEZvZSA9IGZpbmFsWWllbGQ7XG4gICAgfVxuICAgIHRoaXMuc3RvcmFnZS5kYXRhLnJ1bnNDb21wbGV0ZWQgKz0gMTtcbiAgICB2b2lkIHRoaXMuc3RvcmFnZS5zYXZlTm93KCk7XG5cbiAgICBjb25zdCBmYWN0ID0gVklDVE9SWV9GQUNUU1t0aGlzLnN0b3JhZ2UuZGF0YS5ydW5zQ29tcGxldGVkICUgVklDVE9SWV9GQUNUUy5sZW5ndGhdO1xuXG4gICAgdGhpcy5zdW1tYXJ5ID0ge1xuICAgICAgd29uOiB0cnVlLFxuICAgICAgZ3JhZGUsXG4gICAgICB0aXRsZTogJ0NPUkUtQ09MTEFQU0UgU1VQRVJOT1ZBIENPTVBMRVRFIScsXG4gICAgICBtZXNzYWdlOiBgWW91ciAyMC1zb2xhci1tYXNzIHN0YXIgY29sbGFwc2VkIGluIDAuMiBzZWNvbmRzLCByZWJvdW5kZWQgb2ZmIE5ldXRyb24gRGVnZW5lcmFjeSBQcmVzc3VyZSAoJHt0aGlzLmJvdW5jZVJhdGluZ30pLCBhbmQgYmxhc3RlZCAke2VsZW1lbnRzRm9yZ2VkLmxlbmd0aH0gaGVhdnkgZWxlbWVudHMgYWNyb3NzIHRoZSBnYWxheHkhYCxcbiAgICAgIHlpZWxkRm9lOiBmaW5hbFlpZWxkLFxuICAgICAgYm91bmNlUmF0aW5nOiB0aGlzLmJvdW5jZVJhdGluZyxcbiAgICAgIHBhcnRpY2xlc1JlY2xhaW1lZDogdGhpcy5wYXJ0aWNsZXNSZWNsYWltZWQsXG4gICAgICBzY29yZTogZmluYWxTY29yZSxcbiAgICAgIGVsZW1lbnRzRm9yZ2VkLFxuICAgICAgcmVhbFdvcmxkRmFjdDogZmFjdCxcbiAgICAgIGlzTmV3QmVzdCxcbiAgICB9O1xuXG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJGYWlsdXJlKHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdmYWlsZWQnO1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdpcm9uX2FsYXJtJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgzMDAsIDAuMDE1KTtcblxuICAgIHRoaXMuc3VtbWFyeSA9IHtcbiAgICAgIHdvbjogZmFsc2UsXG4gICAgICBncmFkZTogJ0YnLFxuICAgICAgdGl0bGU6ICdQUkVNQVRVUkUgU1RFTExBUiBJTlNUQUJJTElUWScsXG4gICAgICBtZXNzYWdlOiByZWFzb24sXG4gICAgICB5aWVsZEZvZTogTnVtYmVyKHRoaXMueWllbGRGb2UudG9GaXhlZCgyKSksXG4gICAgICBib3VuY2VSYXRpbmc6ICdOL0EnLFxuICAgICAgcGFydGljbGVzUmVjbGFpbWVkOiAwLFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zY29yZSksXG4gICAgICBlbGVtZW50c0ZvcmdlZDogRlVTSU9OX1NIRUxMUy5zbGljZSgwLCB0aGlzLnNoZWxsSW5kZXggKyAxKS5tYXAoKHMpID0+IGAke3MubmFtZS5zcGxpdCgnICcpWzBdfSAoJHtzLnN5bWJvbH0pYCksXG4gICAgICByZWFsV29ybGRGYWN0OiAnUmVhbC1Xb3JsZCBTY2llbmNlOiBNYWludGFpbmluZyBIeWRyb3N0YXRpYyBFcXVpbGlicml1bSAoR3Jhdml0eSB2cy4gSGVhdCkgaXMgd2hhdCBsZXRzIGEgbWFzc2l2ZSBzdGFyIGxpdmUgbG9uZyBlbm91Z2ggdG8gZm9yZ2UgYW4gSXJvbiBjb3JlIScsXG4gICAgICBpc05ld0Jlc3Q6IGZhbHNlLFxuICAgIH07XG4gICAgdGhpcy5lbWl0SHVkKCk7XG4gIH1cblxuICAvLyAtLS0gUGFydGljbGVzICYgSGVscGVycyAtLS1cblxuICBwcml2YXRlIHNwYXduRnVzaW9uUGFydGljbGVzKGNvdW50OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIHNwZWVkTXVsdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlUmFkaXVzID0gdGhpcy5zdGFyTWF4UmFkaXVzICogRlVTSU9OX1NIRUxMU1tNYXRoLm1pbih0aGlzLnNoZWxsSW5kZXgsIEZVU0lPTl9TSEVMTFMubGVuZ3RoIC0gMSldLnJhZGl1c1JhdGlvO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgaWYgKHRoaXMucGFydGljbGVzLmxlbmd0aCA+IDE4MCkgYnJlYWs7XG4gICAgICBjb25zdCBhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgciA9IGFjdGl2ZVJhZGl1cyAqICgwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUpO1xuICAgICAgY29uc3Qgc3BkID0gKDMyICsgTWF0aC5yYW5kb20oKSAqIDU1KSAqIHNwZWVkTXVsdDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiB0aGlzLmN4ICsgTWF0aC5jb3MoYSkgKiByLFxuICAgICAgICB5OiB0aGlzLmN5ICsgTWF0aC5zaW4oYSkgKiByLFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCxcbiAgICAgICAgcmFkaXVzOiAyICsgTWF0aC5yYW5kb20oKSAqIDIuMixcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGFscGhhOiAwLjg1LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjggKyBNYXRoLnJhbmRvbSgpICogMC41LFxuICAgICAgICBraW5kOiAnZnVzaW9uJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGFydGljbGVzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGlmIChwLmtpbmQgPT09ICdlbGVtZW50JyAmJiB0aGlzLnBoYXNlID09PSAnZ3Jhdml0eV9oYXJ2ZXN0Jykge1xuICAgICAgICBjb25zdCBkeCA9IHRoaXMuY3ggLSBwLng7XG4gICAgICAgIGNvbnN0IGR5ID0gdGhpcy5jeSAtIHAueTtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KSB8fCAxO1xuXG4gICAgICAgIGlmICh0aGlzLmdyYXZpdHlSZXZlcnNlVGltZXIgPiAwKSB7XG4gICAgICAgICAgLy8gUHVsbCBlc2NhcGluZyBwYXJ0aWNsZXMgZm9yY2VmdWxseSBpbndhcmQhXG4gICAgICAgICAgY29uc3QgcHVsbCA9IDM5MDtcbiAgICAgICAgICBwLnZ4ICs9IChkeCAvIGRpc3QpICogcHVsbCAqIGR0O1xuICAgICAgICAgIHAudnkgKz0gKGR5IC8gZGlzdCkgKiBwdWxsICogZHQ7XG4gICAgICAgICAgLy8gRGFtcGluZyBmb3IgY3Jpc3Agc3dpcmxcbiAgICAgICAgICBwLnZ4ICo9IDAuOTY7XG4gICAgICAgICAgcC52eSAqPSAwLjk2O1xuXG4gICAgICAgICAgaWYgKCFwLnJlY2xhaW1lZCAmJiBkaXN0IDwgTWF0aC5tYXgodGhpcy5zaG9ja3dhdmVSYWRpdXMgKiAwLjk1LCB0aGlzLnN0YXJNYXhSYWRpdXMgKiAwLjg1KSkge1xuICAgICAgICAgICAgcC5yZWNsYWltZWQgPSB0cnVlO1xuICAgICAgICAgICAgcC5zdXBlcmhlYXRlZCA9IHRydWU7XG4gICAgICAgICAgICBwLmNvbG9yID0gMHhmZGUwNDc7IC8vIEZvcmdlZCBpbnRvIGJsYXppbmcgR29sZCFcbiAgICAgICAgICAgIHAucmFkaXVzID0gNi4yO1xuICAgICAgICAgICAgdGhpcy5wYXJ0aWNsZXNSZWNsYWltZWQgKz0gMTtcbiAgICAgICAgICAgIHRoaXMuc2NvcmUgKz0gNTU7XG4gICAgICAgICAgICB0aGlzLnlpZWxkRm9lICs9IDAuMDQ7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC5hbHBoYSA9IHAua2luZCA9PT0gJ2VsZW1lbnQnID8gMC45NSA6IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbWF5YmVUcmlnZ2VyTm90ZShub3RlSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zdG9yYWdlPy5kYXRhLmF1dG9Ob3RlcykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnNob3duTm90ZXMuaGFzKG5vdGVJZCkpIHJldHVybjtcbiAgICBjb25zdCBub3RlID0gQ09OQ0VQVF9OT1RFU1tub3RlSWRdO1xuICAgIGlmICghbm90ZSkgcmV0dXJuO1xuICAgIHRoaXMuc2hvd25Ob3Rlcy5hZGQobm90ZUlkKTtcbiAgICB0aGlzLnNpbVBhdXNlZCA9IHRydWU7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uQ29uY2VwdE5vdGUobm90ZSk7XG4gIH1cblxuICBwcml2YXRlIHNob3dCYW5uZXIodGV4dDogc3RyaW5nLCB0b25lOiAnd2FybicgfCAnaW5mbycsIGR1cmF0aW9uOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJhbm5lclRleHQgPSB0ZXh0O1xuICAgIHRoaXMuYmFubmVyVG9uZSA9IHRvbmU7XG4gICAgdGhpcy5iYW5uZXJUaW1lciA9IGR1cmF0aW9uO1xuICB9XG5cbiAgLy8gLS0tIFJlbmRlcmluZyAtLS1cblxuICBwcml2YXRlIHJlbmRlclNjZW5lKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyAxLiBUd2lua2xpbmcgYmFja2dyb3VuZCBzdGFyc1xuICAgIHRoaXMuYmdTdGFyR2Z4LmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuYmdTdGFycykge1xuICAgICAgY29uc3QgYSA9IDAuMjggKyAwLjU1ICogKDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIHMuc3BlZWQgKyBzLnBoYXNlKSk7XG4gICAgICB0aGlzLmJnU3RhckdmeC5maWxsU3R5bGUoMHhlMmU4ZjAsIGEpO1xuICAgICAgdGhpcy5iZ1N0YXJHZnguZmlsbENpcmNsZShzLm54ICogdywgcy5ueSAqIGgsIHMuc2l6ZSk7XG4gICAgfVxuXG4gICAgLy8gMi4gT3V0ZXIgcm90YXRpbmcgY29yb25hIHNwcml0ZVxuICAgIGNvbnN0IGFjdGl2ZVNoZWxsID0gdGhpcy5nZXRBY3RpdmVTaGVsbCgpO1xuICAgIGNvbnN0IGVxU2NhbGUgPVxuICAgICAgdGhpcy5waGFzZSA9PT0gJ3RpdGxlJyA/IDEuMzQgOiB0aGlzLnBoYXNlID09PSAnZnVzaW9uJyA/IDAuOTIgKyB0aGlzLmVxdWlsaWJyaXVtICogMC4xOCA6IDEuMDtcbiAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjIpICogMC4wMjU7XG4gICAgY29uc3QgY29yb25hU2NhbGUgPSAoKHRoaXMuc3Rhck1heFJhZGl1cyAqIDIuNzUpIC8gNTEyKSAqIGVxU2NhbGUgKiBwdWxzZTtcbiAgICB0aGlzLmNvcm9uYVNwcml0ZS5yb3RhdGlvbiArPSBkdCAqIDAuMTQ7XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2dyYXZpdHlfaGFydmVzdCcgfHwgdGhpcy5waGFzZSA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICB0aGlzLmNvcm9uYVNwcml0ZS5zZXRTY2FsZShjb3JvbmFTY2FsZSAqIDEuNDUpO1xuICAgICAgdGhpcy5jb3JvbmFTcHJpdGUuc2V0QWxwaGEoMC4zMik7XG4gICAgICB0aGlzLmNvcm9uYVNwcml0ZS5zZXRUaW50KDB4MzhiZGY4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb3JvbmFTcHJpdGUuc2V0U2NhbGUoY29yb25hU2NhbGUpO1xuICAgICAgdGhpcy5jb3JvbmFTcHJpdGUuc2V0QWxwaGEoMC43NSk7XG4gICAgICB0aGlzLmNvcm9uYVNwcml0ZS5zZXRUaW50KGFjdGl2ZVNoZWxsLmNvbG9yTnVtKTtcbiAgICB9XG5cbiAgICAvLyAzLiBDb25jZW50cmljIE9uaW9uLVNoZWxsIFN0YXIgRGlhZ3JhbVxuICAgIHRoaXMuc3RhckdmeC5jbGVhcigpO1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnZ3Jhdml0eV9oYXJ2ZXN0JyB8fCB0aGlzLnBoYXNlID09PSAndmljdG9yeScpIHtcbiAgICAgIHRoaXMucmVuZGVyU3VwZXJub3ZhUmVtbmFudCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJlbmRlckNvbmNlbnRyaWNPbmlvblN0YXIoZXFTY2FsZSk7XG4gICAgfVxuXG4gICAgLy8gNC4gUGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShwLmNvbG9yLCBwLmFscGhhKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5yYWRpdXMpO1xuICAgICAgaWYgKHAuc3VwZXJoZWF0ZWQpIHtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMS41LCAweGZmZmZmZiwgMC44KTtcbiAgICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUocC54LCBwLnksIHAucmFkaXVzICsgMi41KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBTY3JlZW4gZmxhc2hcbiAgICB0aGlzLmZsYXNoUmVjdC5zZXRBbHBoYSh0aGlzLmZsYXNoQWxwaGEpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDb25jZW50cmljT25pb25TdGFyKGVxU2NhbGU6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHVubG9ja2VkQ291bnQgPVxuICAgICAgdGhpcy5waGFzZSA9PT0gJ3RpdGxlJ1xuICAgICAgICA/IEZVU0lPTl9TSEVMTFMubGVuZ3RoXG4gICAgICAgIDogTWF0aC5taW4odGhpcy5zaGVsbEluZGV4ICsgMSwgRlVTSU9OX1NIRUxMUy5sZW5ndGgpO1xuICAgIGNvbnN0IHNob3dJcm9uID0gdGhpcy5waGFzZSA9PT0gJ3RpdGxlJyB8fCB0aGlzLnBoYXNlID09PSAnaXJvbl9ib3VuY2UnIHx8IHRoaXMucGhhc2UgPT09ICduZXV0cmlub193YXZlJztcblxuICAgIC8vIE91dGVyIGFtYmllbnQgZ2xvd1xuICAgIHRoaXMuc3RhckdmeC5maWxsU3R5bGUodGhpcy5nZXRBY3RpdmVTaGVsbCgpLmNvbG9yTnVtLCAwLjEyKTtcbiAgICB0aGlzLnN0YXJHZnguZmlsbENpcmNsZSh0aGlzLmN4LCB0aGlzLmN5LCB0aGlzLnN0YXJNYXhSYWRpdXMgKiAxLjI0ICogZXFTY2FsZSk7XG5cbiAgICAvLyBEcmF3IGNvbmNlbnRyaWMgc2hlbGxzIGZyb20gb3V0ZXJtb3N0IChIeWRyb2dlbikgdG8gaW5uZXJtb3N0IChTaWxpY29uKVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgRlVTSU9OX1NIRUxMUy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgc2ggPSBGVVNJT05fU0hFTExTW2ldO1xuICAgICAgY29uc3QgaXNVbmxvY2tlZCA9IGkgPCB1bmxvY2tlZENvdW50O1xuICAgICAgY29uc3QgaXNDdXJyZW50ID0gdGhpcy5waGFzZSA9PT0gJ2Z1c2lvbicgJiYgaSA9PT0gdGhpcy5zaGVsbEluZGV4O1xuICAgICAgY29uc3QgciA9IHRoaXMuc3Rhck1heFJhZGl1cyAqIHNoLnJhZGl1c1JhdGlvICogZXFTY2FsZTtcblxuICAgICAgaWYgKCFpc1VubG9ja2VkICYmIGkgPiAwKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgZmlsbEFscGhhID0gaXNDdXJyZW50ID8gMC41MiArIDAuMTIgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA2KSA6IDAuMjQ7XG4gICAgICB0aGlzLnN0YXJHZnguZmlsbFN0eWxlKHNoLmNvbG9yTnVtLCBmaWxsQWxwaGEpO1xuICAgICAgdGhpcy5zdGFyR2Z4LmZpbGxDaXJjbGUodGhpcy5jeCwgdGhpcy5jeSwgcik7XG5cbiAgICAgIC8vIENyaXNwIG9uaW9uLXJpbmcgcGVyaW1ldGVyIHN0cm9rZVxuICAgICAgY29uc3Qgc3Ryb2tlVyA9IGlzQ3VycmVudCA/IDMuNSA6IDEuNjtcbiAgICAgIGNvbnN0IHN0cm9rZUFscGhhID0gaXNDdXJyZW50ID8gMC45OCA6IDAuNjI7XG4gICAgICB0aGlzLnN0YXJHZngubGluZVN0eWxlKHN0cm9rZVcsIHNoLmNvbG9yTnVtLCBzdHJva2VBbHBoYSk7XG4gICAgICB0aGlzLnN0YXJHZnguc3Ryb2tlQ2lyY2xlKHRoaXMuY3gsIHRoaXMuY3ksIHIpO1xuXG4gICAgICAvLyBBbmltYXRlZCBmdXNpb24gYXJjcyBvbiBhY3RpdmUgc2hlbGxcbiAgICAgIGlmIChpc0N1cnJlbnQpIHtcbiAgICAgICAgY29uc3QgYXJjU3RhcnQgPSB0aGlzLmVsYXBzZWQgKiAxLjU7XG4gICAgICAgIHRoaXMuc3RhckdmeC5saW5lU3R5bGUoMywgMHhmZmZmZmYsIDAuNzIpO1xuICAgICAgICB0aGlzLnN0YXJHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMuc3RhckdmeC5hcmModGhpcy5jeCwgdGhpcy5jeSwgciAtIDMsIGFyY1N0YXJ0LCBhcmNTdGFydCArIDEuMTUpO1xuICAgICAgICB0aGlzLnN0YXJHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgICB0aGlzLnN0YXJHZnguYmVnaW5QYXRoKCk7XG4gICAgICAgIHRoaXMuc3RhckdmeC5hcmModGhpcy5jeCwgdGhpcy5jeSwgciAtIDMsIGFyY1N0YXJ0ICsgTWF0aC5QSSwgYXJjU3RhcnQgKyBNYXRoLlBJICsgMS4xNSk7XG4gICAgICAgIHRoaXMuc3RhckdmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2VudGVyIENvcmUgKGJyaWdodCBwbGFzbWEgY29yZSBkdXJpbmcgZnVzaW9uLCBvciBpbXBsb2RpbmcgSXJvbiBDb3JlIGR1cmluZyBjb2xsYXBzZSlcbiAgICBjb25zdCBjb3JlQmFzZVIgPSB0aGlzLnN0YXJNYXhSYWRpdXMgKiBJUk9OX0NPUkVfREVGLnJhZGl1c1JhdGlvICogZXFTY2FsZTtcbiAgICBpZiAoc2hvd0lyb24pIHtcbiAgICAgIGNvbnN0IHNocmluayA9XG4gICAgICAgIHRoaXMucGhhc2UgPT09ICdpcm9uX2JvdW5jZScgPyBNYXRoLm1heCgwLjI4LCAxIC0gdGhpcy5ib3VuY2VSaW5nUHJvZ3Jlc3MgKiAwLjcyKSA6IDEuMDtcbiAgICAgIGNvbnN0IGlyb25SID0gY29yZUJhc2VSICogc2hyaW5rO1xuICAgICAgdGhpcy5zdGFyR2Z4LmZpbGxTdHlsZSgweDMzNDE1NSwgMC45NSk7XG4gICAgICB0aGlzLnN0YXJHZnguZmlsbENpcmNsZSh0aGlzLmN4LCB0aGlzLmN5LCBpcm9uUik7XG4gICAgICB0aGlzLnN0YXJHZngubGluZVN0eWxlKDMsIDB4ZWY0NDQ0LCAwLjk1KTtcbiAgICAgIHRoaXMuc3RhckdmeC5zdHJva2VDaXJjbGUodGhpcy5jeCwgdGhpcy5jeSwgaXJvblIpO1xuXG4gICAgICAvLyBXaGl0ZS1ob3QgTmV1dHJvbiBEZWdlbmVyYWN5IGNvcmUgY2VudGVyXG4gICAgICB0aGlzLnN0YXJHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjkyKTtcbiAgICAgIHRoaXMuc3RhckdmeC5maWxsQ2lyY2xlKHRoaXMuY3gsIHRoaXMuY3ksIE1hdGgubWF4KDgsIGlyb25SICogMC4zNSkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXJHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjkpO1xuICAgICAgdGhpcy5zdGFyR2Z4LmZpbGxDaXJjbGUodGhpcy5jeCwgdGhpcy5jeSwgY29yZUJhc2VSICogMC41NSk7XG4gICAgfVxuXG4gICAgLy8gUG9zaXRpb24gY3Jpc3AgZWxlbWVudCBsYWJlbHMgYWxvbmcgdGhlIHJpZ2h0LXNpZGUgY3V0YXdheSBheGlzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNoZWxsTGFiZWxzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLnNoZWxsTGFiZWxzW2ldO1xuICAgICAgaWYgKGkgPCBGVVNJT05fU0hFTExTLmxlbmd0aCkge1xuICAgICAgICBjb25zdCB2aXNpYmxlID0gaSA8IHVubG9ja2VkQ291bnQ7XG4gICAgICAgIGxibC5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgICAgICBpZiAodmlzaWJsZSkge1xuICAgICAgICAgIGNvbnN0IHJPdXRlciA9IHRoaXMuc3Rhck1heFJhZGl1cyAqIEZVU0lPTl9TSEVMTFNbaV0ucmFkaXVzUmF0aW8gKiBlcVNjYWxlO1xuICAgICAgICAgIGNvbnN0IHJJbm5lciA9XG4gICAgICAgICAgICBpICsgMSA8IEZVU0lPTl9TSEVMTFMubGVuZ3RoXG4gICAgICAgICAgICAgID8gdGhpcy5zdGFyTWF4UmFkaXVzICogRlVTSU9OX1NIRUxMU1tpICsgMV0ucmFkaXVzUmF0aW8gKiBlcVNjYWxlXG4gICAgICAgICAgICAgIDogY29yZUJhc2VSO1xuICAgICAgICAgIGNvbnN0IG1pZFIgPSAock91dGVyICsgcklubmVyKSAqIDAuNTtcbiAgICAgICAgICAvLyBGYW4gbGFiZWxzIHNsaWdodGx5IHVwL2Rvd24gYWxvbmcgdGhlIHJpZ2h0IGN1dGF3YXkgc28gdGhleSBuZXZlciBvdmVybGFwXG4gICAgICAgICAgY29uc3QgYW5nbGUgPSAtMC4zNSArIGkgKiAwLjEzO1xuICAgICAgICAgIGxibC5zZXRQb3NpdGlvbih0aGlzLmN4ICsgTWF0aC5jb3MoYW5nbGUpICogbWlkUiwgdGhpcy5jeSArIE1hdGguc2luKGFuZ2xlKSAqIG1pZFIpO1xuICAgICAgICAgIGxibC5zZXRDb2xvcih0aGlzLnBoYXNlID09PSAnZnVzaW9uJyAmJiBpID09PSB0aGlzLnNoZWxsSW5kZXggPyAnI2ZmZmZmZicgOiAnI2NiZDVlMScpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBJcm9uIGNlbnRlciBsYWJlbFxuICAgICAgICBsYmwuc2V0VmlzaWJsZShzaG93SXJvbik7XG4gICAgICAgIGxibC5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLmN5KTtcbiAgICAgICAgbGJsLnNldENvbG9yKCcjZmVjYWNhJyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVmlzdWFsIEZvcmNlIEFycm93cyAoR3Jhdml0eSBJbndhcmQgdnMgVGhlcm1hbCBQcmVzc3VyZSBPdXR3YXJkKSBkdXJpbmcgRnVzaW9uXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdmdXNpb24nKSB7XG4gICAgICB0aGlzLnJlbmRlckZvcmNlVmVjdG9ycyhlcVNjYWxlKTtcbiAgICB9XG5cbiAgICAvLyBJcm9uIEJvdW5jZSBUaW1pbmcgUmluZ1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnaXJvbl9ib3VuY2UnKSB7XG4gICAgICBjb25zdCB0YXJnZXRSID0gdGhpcy5zdGFyTWF4UmFkaXVzICogMC4yODtcbiAgICAgIC8vIEdvbGRlbiB0YXJnZXQgem9uZSByaW5nXG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgxMCwgMHhmYmJmMjQsIDAuMzIpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUodGhpcy5jeCwgdGhpcy5jeSwgdGFyZ2V0Uik7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgyLjUsIDB4ZmRlMDQ3LCAwLjk1KTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHRoaXMuY3gsIHRoaXMuY3ksIHRhcmdldFIpO1xuXG4gICAgICAvLyBDb252ZXJnaW5nIGNvbGxhcHNpbmcgc2hvY2sgcmluZ1xuICAgICAgY29uc3QgY3VycmVudFIgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5zdGFyTWF4UmFkaXVzICogMS4xMiwgdGFyZ2V0UiAqIDAuNSwgdGhpcy5ib3VuY2VSaW5nUHJvZ3Jlc3MpO1xuICAgICAgY29uc3QgaW5XaW5kb3cgPSBNYXRoLmFicyh0aGlzLmJvdW5jZVJpbmdQcm9ncmVzcyAtIDAuNzgpIDw9IDAuMTI7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSg0LjUsIGluV2luZG93ID8gMHgzNGQzOTkgOiAweGZiNzE4NSwgMC45OCk7XG4gICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZSh0aGlzLmN4LCB0aGlzLmN5LCBjdXJyZW50Uik7XG4gICAgfVxuXG4gICAgLy8gTmV1dHJpbm8gV2F2ZSBDaGFyZ2UgUmluZ1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnbmV1dHJpbm9fd2F2ZScpIHtcbiAgICAgIGNvbnN0IGNoYXJnZVIgPSB0aGlzLnN0YXJNYXhSYWRpdXMgKiAoMC4yOCArIHRoaXMubmV1dHJpbm9DaGFyZ2UgKiAwLjY1KTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDYsIDB4MjJkM2VlLCAwLjg1KTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHRoaXMuY3gsIHRoaXMuY3ksIGNoYXJnZVIpO1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDAuOSk7XG4gICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZSh0aGlzLmN4LCB0aGlzLmN5LCBjaGFyZ2VSICogMC45Mik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGb3JjZVZlY3RvcnMoZXFTY2FsZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgb3V0ZXJSID0gdGhpcy5zdGFyTWF4UmFkaXVzICogZXFTY2FsZTtcbiAgICBjb25zdCBncmF2TGVuID0gMjIgKyAoMSAtIHRoaXMuZXF1aWxpYnJpdW0pICogMzQ7XG4gICAgY29uc3QgaGVhdExlbiA9IDIyICsgdGhpcy5lcXVpbGlicml1bSAqIDM0O1xuXG4gICAgLy8gNiBpbndhcmQgZ3Jhdml0eSBhcnJvd3MgKHZpb2xldCkgYXJvdW5kIHBlcmltZXRlclxuICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuNSwgMHhhNzhiZmEsIDAuNzUpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKGkgLyA2KSAqIE1hdGguUEkgKiAyICsgMC4yNTtcbiAgICAgIGNvbnN0IHN0YXJ0UiA9IG91dGVyUiArIDE4ICsgZ3JhdkxlbjtcbiAgICAgIGNvbnN0IGVuZFIgPSBvdXRlclIgKyAxMjtcbiAgICAgIGNvbnN0IHgxID0gdGhpcy5jeCArIE1hdGguY29zKGEpICogc3RhcnRSO1xuICAgICAgY29uc3QgeTEgPSB0aGlzLmN5ICsgTWF0aC5zaW4oYSkgKiBzdGFydFI7XG4gICAgICBjb25zdCB4MiA9IHRoaXMuY3ggKyBNYXRoLmNvcyhhKSAqIGVuZFI7XG4gICAgICBjb25zdCB5MiA9IHRoaXMuY3kgKyBNYXRoLnNpbihhKSAqIGVuZFI7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHgxLCB5MSwgeDIsIHkyKTtcbiAgICAgIC8vIEFycm93aGVhZCBwb2ludGluZyBpbndhcmRcbiAgICAgIGNvbnN0IGhlYWQgPSA3O1xuICAgICAgdGhpcy5meEdmeC5saW5lQmV0d2Vlbih4MiwgeTIsIHgyICsgTWF0aC5jb3MoYSArIDAuNSkgKiBoZWFkLCB5MiArIE1hdGguc2luKGEgKyAwLjUpICogaGVhZCk7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHgyLCB5MiwgeDIgKyBNYXRoLmNvcyhhIC0gMC41KSAqIGhlYWQsIHkyICsgTWF0aC5zaW4oYSAtIDAuNSkgKiBoZWFkKTtcbiAgICB9XG5cbiAgICAvLyA2IG91dHdhcmQgdGhlcm1hbCBwcmVzc3VyZSBhcnJvd3MgKGdvbGQvY3lhbikgb2Zmc2V0IGJ5IDMwIGRlZ1xuICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuNSwgMHhmYmJmMjQsIDAuNzgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKGkgLyA2KSAqIE1hdGguUEkgKiAyICsgTWF0aC5QSSAvIDYgKyAwLjI1O1xuICAgICAgY29uc3Qgc3RhcnRSID0gb3V0ZXJSICogMC43MjtcbiAgICAgIGNvbnN0IGVuZFIgPSBvdXRlclIgKiAwLjcyICsgaGVhdExlbjtcbiAgICAgIGNvbnN0IHgxID0gdGhpcy5jeCArIE1hdGguY29zKGEpICogc3RhcnRSO1xuICAgICAgY29uc3QgeTEgPSB0aGlzLmN5ICsgTWF0aC5zaW4oYSkgKiBzdGFydFI7XG4gICAgICBjb25zdCB4MiA9IHRoaXMuY3ggKyBNYXRoLmNvcyhhKSAqIGVuZFI7XG4gICAgICBjb25zdCB5MiA9IHRoaXMuY3kgKyBNYXRoLnNpbihhKSAqIGVuZFI7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHgxLCB5MSwgeDIsIHkyKTtcbiAgICAgIGNvbnN0IGhlYWQgPSA3O1xuICAgICAgdGhpcy5meEdmeC5saW5lQmV0d2Vlbih4MiwgeTIsIHgyIC0gTWF0aC5jb3MoYSArIDAuNSkgKiBoZWFkLCB5MiAtIE1hdGguc2luKGEgKyAwLjUpICogaGVhZCk7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHgyLCB5MiwgeDIgLSBNYXRoLmNvcyhhIC0gMC41KSAqIGhlYWQsIHkyIC0gTWF0aC5zaW4oYSAtIDAuNSkgKiBoZWFkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN1cGVybm92YVJlbW5hbnQoKTogdm9pZCB7XG4gICAgLy8gSGlkZSBzaGVsbCBlbGVtZW50IGxhYmVscyBkdXJpbmcgZXhwbG9zaW9uXG4gICAgZm9yIChjb25zdCBsYmwgb2YgdGhpcy5zaGVsbExhYmVscykge1xuICAgICAgbGJsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIEJyaWxsaWFudCBleHBhbmRpbmcgc2hvY2t3YXZlIHNwcml0ZXNcbiAgICBjb25zdCBub3JtU2NhbGUgPSAodGhpcy5zaG9ja3dhdmVSYWRpdXMgKiAyLjUpIC8gNTEyO1xuICAgIHRoaXMuc2hvY2t3YXZlU3ByaXRlXG4gICAgICAuc2V0QWxwaGEoUGhhc2VyLk1hdGguQ2xhbXAoMS4wIC0gdGhpcy5zaG9ja3dhdmVSYWRpdXMgLyA5MDAsIDAuMiwgMC45NSkpXG4gICAgICAuc2V0U2NhbGUoTWF0aC5tYXgoMC4yNSwgbm9ybVNjYWxlKSlcbiAgICAgIC5zZXRSb3RhdGlvbih0aGlzLmVsYXBzZWQgKiAwLjM1KTtcblxuICAgIHRoaXMuc2hvY2t3YXZlU3ByaXRlMlxuICAgICAgLnNldEFscGhhKFBoYXNlci5NYXRoLkNsYW1wKDAuODUgLSB0aGlzLnNob2Nrd2F2ZVJhZGl1cyAvIDEwMDAsIDAuMTUsIDAuNzUpKVxuICAgICAgLnNldFNjYWxlKE1hdGgubWF4KDAuMTgsIG5vcm1TY2FsZSAqIDAuNzIpKVxuICAgICAgLnNldFJvdGF0aW9uKC10aGlzLmVsYXBzZWQgKiAwLjU1KVxuICAgICAgLnNldFRpbnQoMHhmZGUwNDcpO1xuXG4gICAgLy8gR2xvd2luZyBOZXV0cm9uIFN0YXIgUHVsc2FyIGxlZnQgaW4gdGhlIGNlbnRlclxuICAgIGNvbnN0IHB1bHNhclB1bHNlID0gMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDE2KSAqIDAuMTg7XG4gICAgdGhpcy5zdGFyR2Z4LmZpbGxTdHlsZSgweDM4YmRmOCwgMC4zMik7XG4gICAgdGhpcy5zdGFyR2Z4LmZpbGxDaXJjbGUodGhpcy5jeCwgdGhpcy5jeSwgMzQgKiBwdWxzYXJQdWxzZSk7XG4gICAgdGhpcy5zdGFyR2Z4LmZpbGxTdHlsZSgweGZmZmZmZiwgMC45OCk7XG4gICAgdGhpcy5zdGFyR2Z4LmZpbGxDaXJjbGUodGhpcy5jeCwgdGhpcy5jeSwgMTIgKiBwdWxzYXJQdWxzZSk7XG5cbiAgICAvLyBHcmF2aXR5IFJldmVyc2FsIHZpc3VhbCB2b3J0ZXggcmluZ3NcbiAgICBpZiAodGhpcy5ncmF2aXR5UmV2ZXJzZVRpbWVyID4gMCkge1xuICAgICAgY29uc3QgdCA9ICh0aGlzLmVsYXBzZWQgKiAyLjUpICUgMTtcbiAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgMzsgaysrKSB7XG4gICAgICAgIGNvbnN0IHIgPSBNYXRoLm1heCgyNCwgdGhpcy5zaG9ja3dhdmVSYWRpdXMgKiAoMS4yIC0gKCh0ICsgayAqIDAuMzMpICUgMSkpKTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMywgMHhjMDg0ZmMsIDAuNzUpO1xuICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZSh0aGlzLmN4LCB0aGlzLmN5LCByKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEFjdGl2ZVNoZWxsKCk6IFNoZWxsRGVmIHtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2lyb25fYm91bmNlJyB8fCB0aGlzLnBoYXNlID09PSAnbmV1dHJpbm9fd2F2ZScgfHwgdGhpcy5waGFzZSA9PT0gJ2dyYXZpdHlfaGFydmVzdCcpIHtcbiAgICAgIHJldHVybiBJUk9OX0NPUkVfREVGO1xuICAgIH1cbiAgICByZXR1cm4gRlVTSU9OX1NIRUxMU1tNYXRoLm1pbih0aGlzLnNoZWxsSW5kZXgsIEZVU0lPTl9TSEVMTFMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0SHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHNoZWxsID0gdGhpcy5nZXRBY3RpdmVTaGVsbCgpO1xuICAgIGNvbnN0IGluU3dlZXRTcG90ID0gTWF0aC5hYnModGhpcy5lcXVpbGlicml1bSAtIDAuNSkgPD0gc2hlbGwuc3dlZXRTcG90SGFsZldpZHRoO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkh1ZFVwZGF0ZSh7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBwYXVzZWQ6IHRoaXMuc2ltUGF1c2VkLFxuICAgICAgc2hlbGxJbmRleDogdGhpcy5zaGVsbEluZGV4LFxuICAgICAgc2hlbGwsXG4gICAgICBjb3VudGRvd246IHRoaXMuY291bnRkb3duLFxuICAgICAgc2hlbGxQcm9ncmVzczogdGhpcy5zaGVsbFByb2dyZXNzLFxuICAgICAgY2FuSWduaXRlTmV4dDogdGhpcy5waGFzZSA9PT0gJ2Z1c2lvbicgJiYgdGhpcy5jb3VudGRvd24gPD0gMC4wMSxcbiAgICAgIGVxdWlsaWJyaXVtOiB0aGlzLmVxdWlsaWJyaXVtLFxuICAgICAgc3dlZXRTcG90SGFsZjogc2hlbGwuc3dlZXRTcG90SGFsZldpZHRoLFxuICAgICAgaW5Td2VldFNwb3QsXG4gICAgICBzdGFiaWxpdHk6IHRoaXMuc3RhYmlsaXR5LFxuICAgICAgc2NvcmU6IE1hdGgucm91bmQodGhpcy5zY29yZSksXG4gICAgICB5aWVsZEZvZTogdGhpcy55aWVsZEZvZSxcbiAgICAgIGlyb25UaW1lck1zOiB0aGlzLmlyb25UaW1lck1zLFxuICAgICAgYm91bmNlUmluZ1Byb2dyZXNzOiB0aGlzLmJvdW5jZVJpbmdQcm9ncmVzcyxcbiAgICAgIGJvdW5jZUluV2luZG93OiBNYXRoLmFicyh0aGlzLmJvdW5jZVJpbmdQcm9ncmVzcyAtIDAuNzgpIDw9IDAuMTIsXG4gICAgICBuZXV0cmlub0NoYXJnZTogdGhpcy5uZXV0cmlub0NoYXJnZSxcbiAgICAgIGdyYXZpdHlDaGFyZ2VzOiB0aGlzLmdyYXZpdHlDaGFyZ2VzLFxuICAgICAgZ3Jhdml0eVJldmVyc2luZzogdGhpcy5ncmF2aXR5UmV2ZXJzZVRpbWVyID4gMCxcbiAgICAgIHBhcnRpY2xlc1JlY2xhaW1lZDogdGhpcy5wYXJ0aWNsZXNSZWNsYWltZWQsXG4gICAgICBiYW5uZXJUZXh0OiB0aGlzLmJhbm5lclRleHQsXG4gICAgICBiYW5uZXJUb25lOiB0aGlzLmJhbm5lclRvbmUsXG4gICAgICBzdW1tYXJ5OiB0aGlzLnN1bW1hcnksXG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBDb25jZXB0Tm90ZSwgU2hlbGxEZWYsIFRvb2x0aXBEZWYgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBGVVNJT05fU0hFTExTOiBTaGVsbERlZltdID0gW1xuICB7XG4gICAgaWQ6ICdoeWRyb2dlbicsXG4gICAgc3ltYm9sOiAnSCcsXG4gICAgbmFtZTogJ0h5ZHJvZ2VuIFNoZWxsJyxcbiAgICByZWFjdGlvbjogJ0ggXHUyMTkyIEhlJyxcbiAgICByZWFsVGltZXNjYWxlOiAnfjcgTWlsbGlvbiBZZWFycycsXG4gICAgZHVyYXRpb25TZWM6IDEzLFxuICAgIHRlbXBMYWJlbDogJzQwIE1pbGxpb24gSycsXG4gICAgY29sb3JIZXg6ICcjMzhiZGY4JyxcbiAgICBjb2xvck51bTogMHgzOGJkZjgsXG4gICAgZ2xvd0hleDogJyM3ZGQzZmMnLFxuICAgIHJhZGl1c1JhdGlvOiAxLjAsXG4gICAgZ3Jhdml0eVB1bGw6IDAuMTMsXG4gICAgdHVyYnVsZW5jZTogMC4wNSxcbiAgICBzd2VldFNwb3RIYWxmV2lkdGg6IDAuMTgsXG4gICAgbm90ZUlkOiAnaHlkcm9zdGF0aWMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoZWxpdW0nLFxuICAgIHN5bWJvbDogJ0hlJyxcbiAgICBuYW1lOiAnSGVsaXVtIFNoZWxsJyxcbiAgICByZWFjdGlvbjogJ0hlIFx1MjE5MiBDJyxcbiAgICByZWFsVGltZXNjYWxlOiAnfjUwMCwwMDAgWWVhcnMnLFxuICAgIGR1cmF0aW9uU2VjOiAxMSxcbiAgICB0ZW1wTGFiZWw6ICcyMDAgTWlsbGlvbiBLJyxcbiAgICBjb2xvckhleDogJyNmYWNjMTUnLFxuICAgIGNvbG9yTnVtOiAweGZhY2MxNSxcbiAgICBnbG93SGV4OiAnI2ZlZjA4YScsXG4gICAgcmFkaXVzUmF0aW86IDAuODYsXG4gICAgZ3Jhdml0eVB1bGw6IDAuMTYsXG4gICAgdHVyYnVsZW5jZTogMC4wOCxcbiAgICBzd2VldFNwb3RIYWxmV2lkdGg6IDAuMTcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NhcmJvbicsXG4gICAgc3ltYm9sOiAnQycsXG4gICAgbmFtZTogJ0NhcmJvbiBTaGVsbCcsXG4gICAgcmVhY3Rpb246ICdDIFx1MjE5MiBOZScsXG4gICAgcmVhbFRpbWVzY2FsZTogJ342MDAgWWVhcnMnLFxuICAgIGR1cmF0aW9uU2VjOiAxMCxcbiAgICB0ZW1wTGFiZWw6ICc4MDAgTWlsbGlvbiBLJyxcbiAgICBjb2xvckhleDogJyNmYjkyM2MnLFxuICAgIGNvbG9yTnVtOiAweGZiOTIzYyxcbiAgICBnbG93SGV4OiAnI2ZlZDdhYScsXG4gICAgcmFkaXVzUmF0aW86IDAuNzMsXG4gICAgZ3Jhdml0eVB1bGw6IDAuMTksXG4gICAgdHVyYnVsZW5jZTogMC4xMSxcbiAgICBzd2VldFNwb3RIYWxmV2lkdGg6IDAuMTYsXG4gICAgbm90ZUlkOiAnY2FyYm9uX3N1cmdlJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbmVvbicsXG4gICAgc3ltYm9sOiAnTmUnLFxuICAgIG5hbWU6ICdOZW9uIFNoZWxsJyxcbiAgICByZWFjdGlvbjogJ05lIFx1MjE5MiBPJyxcbiAgICByZWFsVGltZXNjYWxlOiAnfjEgWWVhcicsXG4gICAgZHVyYXRpb25TZWM6IDksXG4gICAgdGVtcExhYmVsOiAnMS41IEJpbGxpb24gSycsXG4gICAgY29sb3JIZXg6ICcjZjQzZjVlJyxcbiAgICBjb2xvck51bTogMHhmNDNmNWUsXG4gICAgZ2xvd0hleDogJyNmZGE0YWYnLFxuICAgIHJhZGl1c1JhdGlvOiAwLjYwLFxuICAgIGdyYXZpdHlQdWxsOiAwLjIyLFxuICAgIHR1cmJ1bGVuY2U6IDAuMTQsXG4gICAgc3dlZXRTcG90SGFsZldpZHRoOiAwLjE1LFxuICB9LFxuICB7XG4gICAgaWQ6ICdveHlnZW4nLFxuICAgIHN5bWJvbDogJ08nLFxuICAgIG5hbWU6ICdPeHlnZW4gU2hlbGwnLFxuICAgIHJlYWN0aW9uOiAnTyBcdTIxOTIgU2knLFxuICAgIHJlYWxUaW1lc2NhbGU6ICd+NiBNb250aHMnLFxuICAgIGR1cmF0aW9uU2VjOiA4LjUsXG4gICAgdGVtcExhYmVsOiAnMi4wIEJpbGxpb24gSycsXG4gICAgY29sb3JIZXg6ICcjYTg1NWY3JyxcbiAgICBjb2xvck51bTogMHhhODU1ZjcsXG4gICAgZ2xvd0hleDogJyNlOWQ1ZmYnLFxuICAgIHJhZGl1c1JhdGlvOiAwLjQ3LFxuICAgIGdyYXZpdHlQdWxsOiAwLjI1LFxuICAgIHR1cmJ1bGVuY2U6IDAuMTYsXG4gICAgc3dlZXRTcG90SGFsZldpZHRoOiAwLjE1LFxuICB9LFxuICB7XG4gICAgaWQ6ICdzaWxpY29uJyxcbiAgICBzeW1ib2w6ICdTaScsXG4gICAgbmFtZTogJ1NpbGljb24gU2hlbGwnLFxuICAgIHJlYWN0aW9uOiAnU2kgXHUyMTkyIEZlJyxcbiAgICByZWFsVGltZXNjYWxlOiAnfjEgRGF5IScsXG4gICAgZHVyYXRpb25TZWM6IDgsXG4gICAgdGVtcExhYmVsOiAnMy41IEJpbGxpb24gSycsXG4gICAgY29sb3JIZXg6ICcjMjJkM2VlJyxcbiAgICBjb2xvck51bTogMHgyMmQzZWUsXG4gICAgZ2xvd0hleDogJyNhNWYzZmMnLFxuICAgIHJhZGl1c1JhdGlvOiAwLjM0LFxuICAgIGdyYXZpdHlQdWxsOiAwLjI4LFxuICAgIHR1cmJ1bGVuY2U6IDAuMTksXG4gICAgc3dlZXRTcG90SGFsZldpZHRoOiAwLjE0LFxuICAgIG5vdGVJZDogJ3NpbGljb25fZGF5JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBJUk9OX0NPUkVfREVGOiBTaGVsbERlZiA9IHtcbiAgaWQ6ICdpcm9uJyxcbiAgc3ltYm9sOiAnRmUnLFxuICBuYW1lOiAnSXJvbiBDb3JlIENvbGxhcHNlJyxcbiAgcmVhY3Rpb246ICdGZSBhYnNvcmJzIGVuZXJneSEnLFxuICByZWFsVGltZXNjYWxlOiAnMC4yIFNlY29uZHMhJyxcbiAgZHVyYXRpb25TZWM6IDAuMixcbiAgdGVtcExhYmVsOiAnMTArIEJpbGxpb24gSycsXG4gIGNvbG9ySGV4OiAnI2VmNDQ0NCcsXG4gIGNvbG9yTnVtOiAweGVmNDQ0NCxcbiAgZ2xvd0hleDogJyNmZWNhY2EnLFxuICByYWRpdXNSYXRpbzogMC4yMSxcbiAgZ3Jhdml0eVB1bGw6IDEuMCxcbiAgdHVyYnVsZW5jZTogMC40LFxuICBzd2VldFNwb3RIYWxmV2lkdGg6IDAuMTIsXG59O1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU0xJREVTOiBDb25jZXB0Tm90ZVtdID0gW1xuICB7XG4gICAgaWQ6ICd0dXRfMScsXG4gICAgdGFnOiAnVFVUT1JJQUwgMSBPRiAzIFx1MjAyMiBUSEUgQ09TTUlDIE9OSU9OJyxcbiAgICB0aXRsZTogJ1dlbGNvbWUsIFN1cGVybm92YSBBc3Ryb3BoeXNpY2lzdCEnLFxuICAgIGJvZHk6ICdBIGdpYW50IHN0YXIgYnVybnMgZnVlbCBpbiBsYXllcnMgbGlrZSBhIGNvc21pYyBvbmlvbiBcdTIwMTQgc3RhcnRpbmcgd2l0aCBIeWRyb2dlbiBmb3IgbWlsbGlvbnMgb2YgeWVhcnMsIHRoZW4gSGVsaXVtLCBDYXJib24sIE5lb24sIE94eWdlbiwgYW5kIFNpbGljb24gaW4ganVzdCBPTkUgREFZLicsXG4gICAgZmFjdDogJ1JlYWwtV29ybGQgU2NpZW5jZTogRWFjaCBkZWVwZXIgbGF5ZXIgaXMgaG90dGVyIGFuZCBidXJucyBtdWNoIGZhc3RlciB0aGFuIHRoZSBvbmUgYmVmb3JlIGl0IScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3R1dF8yJyxcbiAgICB0YWc6ICdUVVRPUklBTCAyIE9GIDMgXHUyMDIyIEJBTEFOQ0lORyBUSEUgU1RBUicsXG4gICAgdGl0bGU6ICdHcmF2aXR5IHZzLiBIZWF0IFByZXNzdXJlJyxcbiAgICBib2R5OiAnR3Jhdml0eSBjb25zdGFudGx5IHB1bGxzIHRoZSBzdGFyIGlud2FyZCwgd2hpbGUgbnVjbGVhciBmdXNpb24gcHVzaGVzIG91dHdhcmQgd2l0aCBoZWF0LiBVc2UgQk9PU1QgRlVTSU9OIChwdXNoIHJpZ2h0KSBhbmQgVkVOVCBIRUFUIChwdWxsIGxlZnQpIHRvIGtlZXAgdGhlIHdoaXRlIG5lZWRsZSBpbiB0aGUgZ3JlZW4gc3dlZXQgc3BvdCEnLFxuICAgIGZhY3Q6ICdXaGVuIGEgc2hlbGwgZmluaXNoZXMgZnVzaW5nLCB0YXAgSUdOSVRFIE5FWFQgKG9yIHByZXNzIFNwYWNlKSB0byBsb2NrIGluIGEgYm9udXMgYW5kIGVudGVyIHRoZSBuZXh0IGRlZXBlciBsYXllci4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0dXRfMycsXG4gICAgdGFnOiAnVFVUT1JJQUwgMyBPRiAzIFx1MjAyMiBUSEUgMC4yLVNFQ09ORCBGSU5BTEUnLFxuICAgIHRpdGxlOiAnQnJhY2UgZm9yIHRoZSBJcm9uIENvcmUhJyxcbiAgICBib2R5OiAnV2hlbiBTaWxpY29uIHR1cm5zIGludG8gSXJvbiwgZnVzaW9uIHN0b3BzIHJlbGVhc2luZyBlbmVyZ3kuIFRoZSBjb3JlIGNvbGxhcHNlcyBpbiAwLjIgc2Vjb25kcyEgV2Ugd2lsbCBzbG93IGRvd24gdGltZSBzbyB5b3UgY2FuIGJvdW5jZSBvZmYgdGhlIE5ldXRyb24gQ29yZSwgdW5sZWFzaCB0aGUgTmV1dHJpbm8gU2hvY2t3YXZlLCBhbmQgdXNlIEdyYXZpdHkgUmV2ZXJzYWwgdG8gZm9yZ2UgaGVhdnkgZWxlbWVudHMuJyxcbiAgICBmYWN0OiAnVGlwOiBIb3ZlciBvciB0YXAgYW55IFwiP1wiIGJhZGdlIGluIHRoZSBvYnNlcnZhdG9yeSBIVUQgdG8gc2VlIGEgcGxhaW4tbGFuZ3VhZ2UgZGVmaW5pdGlvbiBhbnl0aW1lLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9OT1RFUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdE5vdGU+ID0ge1xuICBoeWRyb3N0YXRpYzoge1xuICAgIGlkOiAnaHlkcm9zdGF0aWMnLFxuICAgIHRhZzogJ0ZJRUxEIE5PVEUgXHUyMDIyIEhZRFJPU1RBVElDIEVRVUlMSUJSSVVNJyxcbiAgICB0aXRsZTogJ1RoZSBUdWctb2YtV2FyIEluc2lkZSBFdmVyeSBTdGFyJyxcbiAgICBib2R5OiAnU3RhcnMgc3RheSByb3VuZCBiZWNhdXNlIHR3byBnaWFudCBmb3JjZXMgYXJlIHRpZWQ6IEdyYXZpdHkgcHVsbHMgYWxsIHRoYXQgZ2FzIGlud2FyZCwgd2hpbGUgRnVzaW9uIEhlYXQgcHVzaGVzIG91dHdhcmQuIEtlZXAgdGhlIG5lZWRsZSBpbiB0aGUgZ3JlZW4gem9uZSB0byBrZWVwIHRoZSBzdGFyIHN0YWJsZSEnLFxuICAgIGZhY3Q6ICdQbGFpbiBMYW5ndWFnZTogXCJIeWRyb3N0YXRpYyBFcXVpbGlicml1bVwiIGp1c3QgbWVhbnMgaW53YXJkIHNxdWVlemUgYW5kIG91dHdhcmQgcHVzaCBhcmUgcGVyZmVjdGx5IGJhbGFuY2VkLicsXG4gIH0sXG4gIGNhcmJvbl9zdXJnZToge1xuICAgIGlkOiAnY2FyYm9uX3N1cmdlJyxcbiAgICB0YWc6ICdGSUVMRCBOT1RFIFx1MjAyMiBBQ0NFTEVSQVRJTkcgQ09VTlRET1dOJyxcbiAgICB0aXRsZTogJ0Zyb20gTWlsbGlvbnMgb2YgWWVhcnMgdG8gQ2VudHVyaWVzIScsXG4gICAgYm9keTogJ0NhcmJvbiBmdXNpb24gcnVucyB3YXkgaG90dGVyIHRoYW4gSHlkcm9nZW4sIHNvIHRoZSBzdGFyIGJ1cm5zIHRocm91Z2ggaXQgaW4gb25seSB+NjAwIHllYXJzISBXYXRjaCBvdXQgZm9yIEdyYXZpdHkgU3Bpa2VzIGFuZCBUaGVybWFsIEZsYXJlcyBcdTIwMTQgY291bnRlciB0aGVtIHdpdGggQm9vc3QgRnVzaW9uIG9yIFZlbnQgSGVhdC4nLFxuICAgIGZhY3Q6ICdSZWFsLVdvcmxkIEZhY3Q6IEV2ZXJ5IGNhcmJvbiBhdG9tIGluIHlvdXIgYm9keSB3YXMgZm9yZ2VkIGluc2lkZSBhIHN0YXIganVzdCBsaWtlIHRoaXMgb25lLicsXG4gIH0sXG4gIHNpbGljb25fZGF5OiB7XG4gICAgaWQ6ICdzaWxpY29uX2RheScsXG4gICAgdGFnOiAnRklFTEQgTk9URSBcdTIwMjIgRklOQUwgREFZIE9GIEZVU0lPTicsXG4gICAgdGl0bGU6ICdTaWxpY29uIEJ1cm5zIGluIEp1c3QgT25lIERheSEnLFxuICAgIGJvZHk6ICdZb3UgaGF2ZSByZWFjaGVkIHRoZSBmaW5hbCBmdXNpb24gc2hlbGwhIFNpbGljb24gZnVzZXMgaW50byBJcm9uIGF0IDMuNSBiaWxsaW9uIGRlZ3JlZXMgS2VsdmluLiBJbiByZWFsIGxpZmUsIHRoaXMgZW50aXJlIHNoZWxsIGJ1cm5zIG91dCBpbiBhYm91dCAyNCBob3VycyBcdTIwMTQgZ2V0IHJlYWR5IGZvciBjb3JlIGNvbGxhcHNlIScsXG4gICAgZmFjdDogJ1dhcm5pbmc6IElyb24gaXMgc3RlbGxhciBhc2guIE9uY2UgYW4gSXJvbiBjb3JlIGJ1aWxkcyB1cCwgdGhlIHN0YXIgY2FuIG5vIGxvbmdlciBob2xkIGl0c2VsZiB1cC4nLFxuICB9LFxuICBpcm9uX2NvbGxhcHNlOiB7XG4gICAgaWQ6ICdpcm9uX2NvbGxhcHNlJyxcbiAgICB0YWc6ICdDUklUSUNBTCBBTEVSVCBcdTIwMjIgMC4yLVNFQ09ORCBDT0xMQVBTRScsXG4gICAgdGl0bGU6ICdJcm9uIENvcmUgQ29sbGFwc2UgJiBOZXV0cm9uIEJvdW5jZSEnLFxuICAgIGJvZHk6ICdJcm9uIGFic29yYnMgZW5lcmd5IGluc3RlYWQgb2YgbWFraW5nIGl0ISBXaXRoIG91dHdhcmQgaGVhdCBnb25lLCB0aGUgY29yZSBzbGFtcyBpbndhcmQgYXQgMjUlIHRoZSBzcGVlZCBvZiBsaWdodC4gVGltZSBpcyBub3cgaW4gc2xvdy1tb3Rpb246IGhpdCBCT1VOQ0UgQ09SRSByaWdodCB3aGVuIHRoZSBzaHJpbmtpbmcgcmluZyBlbnRlcnMgdGhlIGdvbGRlbiB0YXJnZXQhJyxcbiAgICBmYWN0OiAnUGxhaW4gTGFuZ3VhZ2U6IFwiTmV1dHJvbiBEZWdlbmVyYWN5IFByZXNzdXJlXCIgaXMgdGhlIHF1YW50dW0gd2FsbCB0aGF0IHN0b3BzIG5ldXRyb25zIGZyb20gYmVpbmcgc3F1aXNoZWQgaW50byB0aGUgc2FtZSBzcG90IFx1MjAxNCBtYWtpbmcgdGhlIGNvbGxhcHNpbmcgY29yZSByZWJvdW5kIGxpa2UgYSBzdXBlci1kZW5zZSB0cmFtcG9saW5lIScsXG4gIH0sXG4gIG5ldXRyaW5vX3dhdmU6IHtcbiAgICBpZDogJ25ldXRyaW5vX3dhdmUnLFxuICAgIHRhZzogJ0ZJRUxEIE5PVEUgXHUyMDIyIE5FVVRSSU5PLURSSVZFTiBTSE9DS1dBVkUnLFxuICAgIHRpdGxlOiAnR2hvc3QgUGFydGljbGVzIFRlYXIgdGhlIFN0YXIgQXBhcnQhJyxcbiAgICBib2R5OiAnVGhlIGJvdW5jZWQgc2hvY2t3YXZlIGJyaWVmbHkgc3RhbGxzIHVuZGVyIGZhbGxpbmcgb3V0ZXIgbGF5ZXJzIFx1MjAxNCB1bnRpbCB0cmlsbGlvbnMgb2YgdGlueSBnaG9zdCBwYXJ0aWNsZXMgY2FsbGVkIE5FVVRSSU5PUyBmbG9vZCBvdXQgZnJvbSB0aGUgbmV3IG5ldXRyb24gc3RhciEgUmFwaWRseSB0YXAgTkVVVFJJTk8gV0FWRSB0byBibGFzdCB0aGUgc2hvY2t3YXZlIHRocm91Z2ggZXZlcnkgc2hlbGwhJyxcbiAgICBmYWN0OiAnUmVhbC1Xb3JsZCBGYWN0OiA5OSUgb2YgYSBzdXBlcm5vdmFcXCdzIGVuZXJneSBlc2NhcGVzIGFzIG5ldXRyaW5vcyBcdTIwMTQgZXZlbiB0aG91Z2ggYSBuZXV0cmlubyBjYW4gcGFzcyB0aHJvdWdoIGxpZ2h0LXllYXJzIG9mIHNvbGlkIGxlYWQhJyxcbiAgfSxcbiAgZ3Jhdml0eV9yZXZlcnNhbDoge1xuICAgIGlkOiAnZ3Jhdml0eV9yZXZlcnNhbCcsXG4gICAgdGFnOiAnRklFTEQgTk9URSBcdTIwMjIgR1JBVklUWSBSRVZFUlNBTCBIQVJWRVNUJyxcbiAgICB0aXRsZTogJ1B1bGwgRXNjYXBpbmcgTWF0dGVyIEJhY2sgdG8gRm9yZ2UgR29sZCEnLFxuICAgIGJvZHk6ICdUaGUgc2hvY2t3YXZlIGlzIHJhY2luZyBvdXR3YXJkISBGYXN0IGdsb3dpbmcgcGFydGljbGVzIGFyZSB0cnlpbmcgdG8gZXNjYXBlIHRvbyBzb29uLiBUYXAgR1JBVklUWSBSRVZFUlNFICgzIGNoYXJnZXMpIHRvIGJyaWVmbHkgcHVsbCBlc2NhcGluZyBwYXJ0aWNsZXMgYmFjayBpbnRvIHRoZSBibGF6aW5nIHNob2Nrd2F2ZSBmcm9udCwgZm9yZ2luZyBHb2xkLCBTaWx2ZXIsIGFuZCBQbGF0aW51bSEnLFxuICAgIGZhY3Q6ICdSZWFsLVdvcmxkIEZhY3Q6IFN1cGVybm92YWUgYW5kIG5ldXRyb24tc3RhciBjb2xsaXNpb25zIHNlZWQgdGhlIGdhbGF4eSB3aXRoIHRoZSBoZWF2eSBlbGVtZW50cyB0aGF0IGJ1aWxkIHBsYW5ldHMsIGpld2VscnksIGFuZCBsaWZlLicsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgVE9PTFRJUFM6IFJlY29yZDxzdHJpbmcsIFRvb2x0aXBEZWY+ID0ge1xuICBmdXNpb246IHtcbiAgICBpZDogJ2Z1c2lvbicsXG4gICAgdGl0bGU6ICdOdWNsZWFyIEZ1c2lvbiBTaGVsbCcsXG4gICAgYm9keTogJ0NydXNoaW5nIGxpZ2h0ZXIgYXRvbXMgdG9nZXRoZXIgKGxpa2UgSHlkcm9nZW4gaW50byBIZWxpdW0pIHJlbGVhc2VzIGh1Z2UgaGVhdCB0aGF0IGhvbGRzIHRoZSBzdGFyIHVwIGFnYWluc3QgZ3Jhdml0eS4nLFxuICB9LFxuICBncmF2aXR5OiB7XG4gICAgaWQ6ICdncmF2aXR5JyxcbiAgICB0aXRsZTogJ0lud2FyZCBHcmF2aXR5JyxcbiAgICBib2R5OiAnVGhlIHN0YXJcXCdzIG1hc3NpdmUgd2VpZ2h0IGNvbnN0YW50bHkgdHJpZXMgdG8gY3J1c2ggdGhlIGNvcmUgaW53YXJkLiBVc2UgQk9PU1QgRlVTSU9OIHRvIHB1c2ggYmFjayEnLFxuICB9LFxuICB0aGVybWFsX3ByZXNzdXJlOiB7XG4gICAgaWQ6ICd0aGVybWFsX3ByZXNzdXJlJyxcbiAgICB0aXRsZTogJ091dHdhcmQgSGVhdCBQcmVzc3VyZScsXG4gICAgYm9keTogJ0hvdCBwbGFzbWEgZnJvbSBmdXNpb24gcHVzaGVzIG91dHdhcmQuIFRvbyBtdWNoIGhlYXQgZGVzdGFiaWxpemVzIHRoZSBzaGVsbCBcdTIwMTQgdXNlIFZFTlQgSEVBVCB0byBjb29sIGl0IGRvd24uJyxcbiAgfSxcbiAgc3RhYmlsaXR5OiB7XG4gICAgaWQ6ICdzdGFiaWxpdHknLFxuICAgIHRpdGxlOiAnU3RhciBTdGFiaWxpdHknLFxuICAgIGJvZHk6ICdNZWFzdXJlcyBob3cgd2VsbCB0aGUgc3RhciBzdGF5cyBpbiBiYWxhbmNlLiBLZWVwIHRoZSBuZWVkbGUgaW4gdGhlIGdyZWVuIEVxdWlsaWJyaXVtIHpvbmUgc28gU3RhYmlsaXR5IHN0YXlzIGhpZ2ghJyxcbiAgfSxcbiAgeWllbGQ6IHtcbiAgICBpZDogJ3lpZWxkJyxcbiAgICB0aXRsZTogJ1N1cGVybm92YSBZaWVsZCAoU2NvcmUpJyxcbiAgICBib2R5OiAnTWVhc3VyZXMgdGhlIHRvdGFsIGVuZXJneSBhbmQgaGVhdnkgZWxlbWVudHMgZm9yZ2VkLiBSZWFsIGFzdHJvbm9tZXJzIG1lYXN1cmUgc3VwZXJub3ZhZSBpbiBcIkZvZVwiICgxMFx1MjA3NFx1MjA3NCBKb3VsZXMpIScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgSEVBVllfRUxFTUVOVFNfUE9PTCA9IFtcbiAgJ094eWdlbiAoTyknLFxuICAnU2lsaWNvbiAoU2kpJyxcbiAgJ0lyb24gKEZlKScsXG4gICdOaWNrZWwtNTYgKE5pKScsXG4gICdDb3BwZXIgKEN1KScsXG4gICdTaWx2ZXIgKEFnKScsXG4gICdHb2xkIChBdSknLFxuICAnUGxhdGludW0gKFB0KScsXG4gICdVcmFuaXVtIChVKScsXG5dO1xuXG5leHBvcnQgY29uc3QgVklDVE9SWV9GQUNUUyA9IFtcbiAgJ1RoZSBpcm9uIGluIHlvdXIgYmxvb2QgYW5kIHRoZSBjYWxjaXVtIGluIHlvdXIgYm9uZXMgd2VyZSBmb3JnZWQgaW5zaWRlIG1hc3NpdmUgc3RhcnMgdGhhdCBleHBsb2RlZCBiaWxsaW9ucyBvZiB5ZWFycyBhZ28hJyxcbiAgJ0Egc2luZ2xlIGNvcmUtY29sbGFwc2Ugc3VwZXJub3ZhIGJyaWVmbHkgb3V0c2hpbmVzIGFuIGVudGlyZSBnYWxheHkgb2YgMTAwIGJpbGxpb24gc3RhcnMhJyxcbiAgJ1RoZSBjcnVzaGVkIGNlbnRlciBsZWZ0IGJlaGluZCBiZWNvbWVzIGEgTmV1dHJvbiBTdGFyIFx1MjAxNCBzbyBkZW5zZSB0aGF0IGEgc2luZ2xlIHRlYXNwb29uIG9mIGl0IHdlaWdocyBhcyBtdWNoIGFzIE1vdW50IEV2ZXJlc3QhJyxcbl07XG4iLCAiaW1wb3J0IHsgRlVTSU9OX1NIRUxMUywgSVJPTl9DT1JFX0RFRiwgVE9PTFRJUFMsIFRVVE9SSUFMX1NMSURFUyB9IGZyb20gJy4uL2RhdGEvYXN0cm9waHlzaWNzJztcbmltcG9ydCB7IENvbmNlcHROb3RlLCBIdWRTbmFwc2hvdCB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IEdhbWVBdWRpbyB9IGZyb20gJy4uL3N5c3RlbXMvYXVkaW8nO1xuaW1wb3J0IHsgR2FtZVN0b3JhZ2UgfSBmcm9tICcuLi9zeXN0ZW1zL3N0b3JhZ2UnO1xuaW1wb3J0IHsgU3RhclNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL1N0YXJTY2VuZSc7XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBzY2VuZTogU3RhclNjZW5lO1xuICBwcml2YXRlIGF1ZGlvOiBHYW1lQXVkaW87XG4gIHByaXZhdGUgc3RvcmFnZTogR2FtZVN0b3JhZ2U7XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBodWRIZWFkZXJHcm91cCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaGVhZGVyLWdyb3VwJykhO1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHRpdGxlQmVzdFJlY29yZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LXJlY29yZCcpITtcbiAgcHJpdmF0ZSBidG5TdGFydE1pc3Npb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LW1pc3Npb24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydFF1aWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1xdWljaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc2hlbGxCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaGVsbC1iYWRnZScpITtcbiAgcHJpdmF0ZSBzaGVsbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NoZWxsLXRpdGxlJykhO1xuICBwcml2YXRlIHNoZWxsVGltZXNjYWxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NoZWxsLXRpbWVzY2FsZScpITtcbiAgcHJpdmF0ZSB0aW1lckxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpbWVyLWxhYmVsJykhO1xuICBwcml2YXRlIHRpbWVyVmFsdWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGltZXItdmFsdWUnKSE7XG4gIHByaXZhdGUgc3RhYmlsaXR5RmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFiaWxpdHktZmlsbCcpITtcbiAgcHJpdmF0ZSBzY29yZVZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY29yZS12YWwnKSE7XG4gIHByaXZhdGUgYnRuTm90ZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5vdGVzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRpbWVsaW5lU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGltZWxpbmUtc3RyaXAnKSE7XG4gIHByaXZhdGUgZXZlbnRCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZlbnQtYmFubmVyJykhO1xuXG4gIHByaXZhdGUgZXFQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcS1wYW5lbCcpITtcbiAgcHJpdmF0ZSBlcVN3ZWV0Wm9uZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcS1zd2VldC16b25lJykhO1xuICBwcml2YXRlIGVxTmVlZGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VxLW5lZWRsZScpITtcbiAgcHJpdmF0ZSBjb3JlVGVtcFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29yZS10ZW1wLXRleHQnKSE7XG4gIHByaXZhdGUgZXFTdGF0dXNQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VxLXN0YXR1cy1waWxsJykhO1xuICBwcml2YXRlIHNoZWxsUHJvZ3Jlc3NUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NoZWxsLXByb2dyZXNzLXRleHQnKSE7XG5cbiAgcHJpdmF0ZSBmdXNpb25Db250cm9scyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmdXNpb24tY29udHJvbHMnKSE7XG4gIHByaXZhdGUgYnRuVmVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdmVudCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkJvb3N0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ib29zdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bklnbml0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taWduaXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaWduaXRlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaWduaXRlLWxhYmVsJykhO1xuXG4gIHByaXZhdGUgY29sbGFwc2VDb250cm9scyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb2xsYXBzZS1jb250cm9scycpITtcbiAgcHJpdmF0ZSBidG5TdXBlcm5vdmFBY3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1cGVybm92YS1hY3Rpb24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdXBlcm5vdmFBY3Rpb25MYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdXBlcm5vdmEtYWN0aW9uLWxhYmVsJykhO1xuICBwcml2YXRlIHN1cGVybm92YUFjdGlvbkhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VwZXJub3ZhLWFjdGlvbi1oaW50JykhO1xuXG4gIC8vIE1lbnRvciBtb2RhbCAoVHV0b3JpYWwgKyBGaWVsZCBOb3RlcylcbiAgcHJpdmF0ZSBtZW50b3JNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3ItbW9kYWwnKSE7XG4gIHByaXZhdGUgbWVudG9yVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci10YWcnKSE7XG4gIHByaXZhdGUgbWVudG9yVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLXRpdGxlJykhO1xuICBwcml2YXRlIG1lbnRvckJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLWJvZHknKSE7XG4gIHByaXZhdGUgbWVudG9yRmFjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZW50b3ItZmFjdCcpITtcbiAgcHJpdmF0ZSBtZW50b3JEb3RzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1kb3RzJykhO1xuICBwcml2YXRlIGJ0bk1lbnRvclNraXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1lbnRvci1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTWVudG9yTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbWVudG9yLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBTdW1tYXJ5IG1vZGFsXG4gIHByaXZhdGUgc3VtbWFyeU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktbW9kYWwnKSE7XG4gIHByaXZhdGUgc3VtbWFyeUtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWtpY2tlcicpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10aXRsZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5R3JhZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1ncmFkZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5TWVzc2FnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW1lc3NhZ2UnKSE7XG4gIHByaXZhdGUgc3VtWWllbGQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXlpZWxkJykhO1xuICBwcml2YXRlIHN1bUJvdW5jZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tYm91bmNlJykhO1xuICBwcml2YXRlIHN1bVJlY2xhaW1lZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tcmVjbGFpbWVkJykhO1xuICBwcml2YXRlIHN1bVNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zY29yZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5RWxlbWVudHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1lbGVtZW50cycpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5RmFjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWZhY3QnKSE7XG4gIHByaXZhdGUgYnRuUmVwbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBUb29sdGlwXG4gIHByaXZhdGUgdG9vbHRpcEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2x0aXAtcG9wb3ZlcicpITtcbiAgcHJpdmF0ZSB0dFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R0LXRpdGxlJykhO1xuICBwcml2YXRlIHR0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dC1ib2R5JykhO1xuXG4gIHByaXZhdGUgdHV0b3JpYWxJbmRleCA9IC0xO1xuICBwcml2YXRlIGFjdGl2ZU1vZGFsVHlwZTogJ25vbmUnIHwgJ3R1dG9yaWFsJyB8ICdub3RlJyA9ICdub25lJztcbiAgcHJpdmF0ZSB0aW1lbGluZU5vZGVzOiBIVE1MRGl2RWxlbWVudFtdID0gW107XG4gIHByaXZhdGUgaXNDb2Fyc2VQb2ludGVyID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuICBwcml2YXRlIGxhc3RTdW1tYXJ5U2hvd24gPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihzY2VuZTogU3RhclNjZW5lLCBhdWRpbzogR2FtZUF1ZGlvLCBzdG9yYWdlOiBHYW1lU3RvcmFnZSkge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5zdG9yYWdlID0gc3RvcmFnZTtcblxuICAgIHRoaXMuYnVpbGRUaW1lbGluZVN0cmlwKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5zeW5jU2V0dGluZ3NVaSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFRpbWVsaW5lU3RyaXAoKTogdm9pZCB7XG4gICAgdGhpcy50aW1lbGluZVN0cmlwLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMudGltZWxpbmVOb2RlcyA9IFtdO1xuICAgIGNvbnN0IGFsbCA9IFsuLi5GVVNJT05fU0hFTExTLCBJUk9OX0NPUkVfREVGXTtcbiAgICBmb3IgKGNvbnN0IHNoIG9mIGFsbCkge1xuICAgICAgY29uc3Qgbm9kZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbm9kZS5jbGFzc05hbWUgPSAndGwtbm9kZSc7XG4gICAgICBub2RlLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cInRsLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke3NoLmNvbG9ySGV4fVwiPjwvc3Bhbj48c3Bhbj4ke3NoLnN5bWJvbH08L3NwYW4+YDtcbiAgICAgIHRoaXMudGltZWxpbmVTdHJpcC5hcHBlbmRDaGlsZChub2RlKTtcbiAgICAgIHRoaXMudGltZWxpbmVOb2Rlcy5wdXNoKG5vZGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICAvLyBUaXRsZSBidXR0b25zXG4gICAgdGhpcy5idG5TdGFydE1pc3Npb24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0TWlzc2lvbkZsb3coZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdGFydFF1aWNrLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5zdGFydE1pc3Npb25GbG93KHRydWUpO1xuICAgIH0pO1xuXG4gICAgLy8gSG9sZCBjb250cm9scyAocG9pbnRlcmRvd24vdXAvbGVhdmUvY2FuY2VsIHdvcmtzIGNsZWFubHkgb24gdG91Y2ggJiBtb3VzZSlcbiAgICBjb25zdCBiaW5kSG9sZCA9IChidG46IEhUTUxCdXR0b25FbGVtZW50LCBvbkNoYW5nZTogKGhlbGQ6IGJvb2xlYW4pID0+IHZvaWQpID0+IHtcbiAgICAgIGNvbnN0IHN0YXJ0ID0gKGU6IEV2ZW50KSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgncHJlc3NlZCcpO1xuICAgICAgICBvbkNoYW5nZSh0cnVlKTtcbiAgICAgIH07XG4gICAgICBjb25zdCBlbmQgPSAoKSA9PiB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdwcmVzc2VkJyk7XG4gICAgICAgIG9uQ2hhbmdlKGZhbHNlKTtcbiAgICAgIH07XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBzdGFydCk7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kKTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCBlbmQpO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmQpO1xuICAgIH07XG5cbiAgICBiaW5kSG9sZCh0aGlzLmJ0bkJvb3N0LCAoaGVsZCkgPT4gdGhpcy5zY2VuZS5zZXRCb29zdEhlbGQoaGVsZCkpO1xuICAgIGJpbmRIb2xkKHRoaXMuYnRuVmVudCwgKGhlbGQpID0+IHRoaXMuc2NlbmUuc2V0VmVudEhlbGQoaGVsZCkpO1xuXG4gICAgdGhpcy5idG5JZ25pdGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNjZW5lLmhhbmRsZVByaW1hcnlBY3Rpb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3VwZXJub3ZhQWN0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc2NlbmUuaGFuZGxlUHJpbWFyeUFjdGlvbigpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIGJhciB0b2dnbGVzXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnN5bmNTZXR0aW5nc1VpKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5vdGVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5zdG9yYWdlLmRhdGEuYXV0b05vdGVzID0gIXRoaXMuc3RvcmFnZS5kYXRhLmF1dG9Ob3RlcztcbiAgICAgIHZvaWQgdGhpcy5zdG9yYWdlLnNhdmVOb3coKTtcbiAgICAgIHRoaXMuc3luY1NldHRpbmdzVWkoKTtcbiAgICB9KTtcblxuICAgIC8vIE1lbnRvciBtb2RhbCBhY3Rpb25zXG4gICAgdGhpcy5idG5NZW50b3JOZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5hZHZhbmNlTWVudG9yTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTWVudG9yU2tpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VNZW50b3JNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXQgdG8gZGlzbWlzcyBtZW50b3IgbW9kYWxcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5hY3RpdmVNb2RhbFR5cGUgIT09ICdub25lJyAmJiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICAgIHRoaXMuYWR2YW5jZU1lbnRvck1vZGFsKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBSZXBsYXkgYnV0dG9uXG4gICAgdGhpcy5idG5SZXBsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubGFzdFN1bW1hcnlTaG93biA9IGZhbHNlO1xuICAgICAgdGhpcy5zY2VuZS5zdGFydE5ld01pc3Npb24oZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9vbHRpcHMgKGhvdmVyIG9uIGRlc2t0b3AsIHRhcCBvbiBtb2JpbGUpXG4gICAgY29uc3QgdGlwVGFyZ2V0cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCdbZGF0YS10b29sdGlwXScpO1xuICAgIHRpcFRhcmdldHMuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGNvbnN0IGlkID0gZWwuZGF0YXNldC50b29sdGlwITtcbiAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJlbnRlcicsIChlKSA9PiB7XG4gICAgICAgIGlmIChlLnBvaW50ZXJUeXBlID09PSAnbW91c2UnKSB0aGlzLnNob3dUb29sdGlwKGlkLCBlbCk7XG4gICAgICB9KTtcbiAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJsZWF2ZScsICgpID0+IHRoaXMuaGlkZVRvb2x0aXAoKSk7XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICAgIHRoaXMuc2hvd1Rvb2x0aXAoaWQsIGVsKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgICAgaWYgKCF0YXJnZXQ/LmNsb3Nlc3QoJ1tkYXRhLXRvb2x0aXBdJykpIHtcbiAgICAgICAgdGhpcy5oaWRlVG9vbHRpcCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN5bmNTZXR0aW5nc1VpKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURScgOiAnU0ZYJztcbiAgICB0aGlzLmJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgIW11dGVkKTtcblxuICAgIGNvbnN0IGF1dG9Ob3RlcyA9IHRoaXMuc3RvcmFnZS5kYXRhLmF1dG9Ob3RlcztcbiAgICB0aGlzLmJ0bk5vdGVzLnRleHRDb250ZW50ID0gYXV0b05vdGVzID8gJ05PVEVTOiBPTicgOiAnTk9URVM6IE9GRic7XG4gICAgdGhpcy5idG5Ob3Rlcy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBhdXRvTm90ZXMpO1xuXG4gICAgaWYgKHRoaXMuc3RvcmFnZS5kYXRhLmhpZ2hTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0UmVjb3JkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50aXRsZUJlc3RSZWNvcmQudGV4dENvbnRlbnQgPSBgQkVTVCBZSUVMRDogJHt0aGlzLnN0b3JhZ2UuZGF0YS5iZXN0WWllbGRGb2UudG9GaXhlZCgyKX0gRk9FICBcdTIwMjIgIEhJR0ggU0NPUkU6ICR7dGhpcy5zdG9yYWdlLmRhdGEuaGlnaFNjb3JlfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0UmVjb3JkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydE1pc3Npb25GbG93KHNraXBUdXRvcmlhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubGFzdFN1bW1hcnlTaG93biA9IGZhbHNlO1xuXG4gICAgY29uc3Qgc2hvdWxkU2hvd1R1dG9yaWFsID0gIXNraXBUdXRvcmlhbCAmJiAhdGhpcy5zdG9yYWdlLmRhdGEudHV0b3JpYWxTZWVuO1xuICAgIGlmIChzaG91bGRTaG93VHV0b3JpYWwpIHtcbiAgICAgIHRoaXMuc2NlbmUuc3RhcnROZXdNaXNzaW9uKGZhbHNlKTtcbiAgICAgIHRoaXMuc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgdGhpcy50dXRvcmlhbEluZGV4ID0gMDtcbiAgICAgIHRoaXMuYWN0aXZlTW9kYWxUeXBlID0gJ3R1dG9yaWFsJztcbiAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxTbGlkZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3TWlzc2lvbighc2tpcFR1dG9yaWFsKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0NvbmNlcHROb3RlKG5vdGU6IENvbmNlcHROb3RlKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVNb2RhbFR5cGUgPSAnbm90ZSc7XG4gICAgdGhpcy5odWRIZWFkZXJHcm91cC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmV2ZW50QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMubWVudG9yVGFnLnRleHRDb250ZW50ID0gbm90ZS50YWc7XG4gICAgdGhpcy5tZW50b3JUaXRsZS50ZXh0Q29udGVudCA9IG5vdGUudGl0bGU7XG4gICAgdGhpcy5tZW50b3JCb2R5LnRleHRDb250ZW50ID0gbm90ZS5ib2R5O1xuICAgIHRoaXMubWVudG9yRmFjdC50ZXh0Q29udGVudCA9IG5vdGUuZmFjdDtcbiAgICB0aGlzLm1lbnRvckRvdHMuaW5uZXJIVE1MID0gJyc7XG4gICAgdGhpcy5idG5NZW50b3JTa2lwLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYnRuTWVudG9yTmV4dC50ZXh0Q29udGVudCA9ICdHb3QgSXQgXHUyMDE0IENvbnRpbnVlJztcbiAgICB0aGlzLm1lbnRvck1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUdXRvcmlhbFNsaWRlKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkSGVhZGVyR3JvdXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5ldmVudEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBjb25zdCBzbGlkZSA9IFRVVE9SSUFMX1NMSURFU1t0aGlzLnR1dG9yaWFsSW5kZXhdO1xuICAgIHRoaXMubWVudG9yVGFnLnRleHRDb250ZW50ID0gc2xpZGUudGFnO1xuICAgIHRoaXMubWVudG9yVGl0bGUudGV4dENvbnRlbnQgPSBzbGlkZS50aXRsZTtcbiAgICB0aGlzLm1lbnRvckJvZHkudGV4dENvbnRlbnQgPSBzbGlkZS5ib2R5O1xuICAgIHRoaXMubWVudG9yRmFjdC50ZXh0Q29udGVudCA9IHNsaWRlLmZhY3Q7XG5cbiAgICB0aGlzLm1lbnRvckRvdHMuaW5uZXJIVE1MID0gVFVUT1JJQUxfU0xJREVTLm1hcChcbiAgICAgIChfcywgaWR4KSA9PiBgPHNwYW4gY2xhc3M9XCJzdGVwLWRvdCAke2lkeCA9PT0gdGhpcy50dXRvcmlhbEluZGV4ID8gJ2FjdGl2ZScgOiAnJ31cIj48L3NwYW4+YCxcbiAgICApLmpvaW4oJycpO1xuXG4gICAgdGhpcy5idG5NZW50b3JTa2lwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuYnRuTWVudG9yU2tpcC50ZXh0Q29udGVudCA9ICdTa2lwIFR1dG9yaWFsJztcbiAgICB0aGlzLmJ0bk1lbnRvck5leHQudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy50dXRvcmlhbEluZGV4IDwgVFVUT1JJQUxfU0xJREVTLmxlbmd0aCAtIDEgPyAnTmV4dCBTdGVwJyA6ICdTdGFydCBDb3VudGRvd24hJztcbiAgICB0aGlzLm1lbnRvck1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlTWVudG9yTW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWxUeXBlID09PSAndHV0b3JpYWwnKSB7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbEluZGV4IDwgVFVUT1JJQUxfU0xJREVTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbEluZGV4ICs9IDE7XG4gICAgICAgIHRoaXMucmVuZGVyVHV0b3JpYWxTbGlkZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLnN0b3JhZ2UuZGF0YS50dXRvcmlhbFNlZW4gPSB0cnVlO1xuICAgICAgdm9pZCB0aGlzLnN0b3JhZ2Uuc2F2ZU5vdygpO1xuICAgICAgdGhpcy5jbG9zZU1lbnRvck1vZGFsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5jbG9zZU1lbnRvck1vZGFsKCk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlTWVudG9yTW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYWN0aXZlTW9kYWxUeXBlID09PSAndHV0b3JpYWwnKSB7XG4gICAgICB0aGlzLnN0b3JhZ2UuZGF0YS50dXRvcmlhbFNlZW4gPSB0cnVlO1xuICAgICAgdm9pZCB0aGlzLnN0b3JhZ2Uuc2F2ZU5vdygpO1xuICAgIH1cbiAgICB0aGlzLmFjdGl2ZU1vZGFsVHlwZSA9ICdub25lJztcbiAgICB0aGlzLm1lbnRvck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoc25hcDogSHVkU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBtb2RhbE9wZW4gPSB0aGlzLmFjdGl2ZU1vZGFsVHlwZSAhPT0gJ25vbmUnO1xuICAgIGNvbnN0IGlzUGxheWluZyA9IHNuYXAuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgdGhpcy5odWRIZWFkZXJHcm91cC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nIHx8IG1vZGFsT3Blbik7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyB8fCBtb2RhbE9wZW4pO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndGl0bGUnKTtcblxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiBzbmFwLnN1bW1hcnkgJiYgIXRoaXMubGFzdFN1bW1hcnlTaG93bikge1xuICAgICAgdGhpcy5sYXN0U3VtbWFyeVNob3duID0gdHJ1ZTtcbiAgICAgIHRoaXMucmVuZGVyU3VtbWFyeShzbmFwLnN1bW1hcnkpO1xuICAgICAgdGhpcy5zeW5jU2V0dGluZ3NVaSgpO1xuICAgIH1cblxuICAgIGlmICghaXNQbGF5aW5nIHx8IG1vZGFsT3Blbikge1xuICAgICAgdGhpcy5ldmVudEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBUb3AgU2hlbGwgQ2FyZFxuICAgIHRoaXMuc2hlbGxCYWRnZS50ZXh0Q29udGVudCA9IHNuYXAuc2hlbGwuc3ltYm9sO1xuICAgIHRoaXMuc2hlbGxCYWRnZS5zdHlsZS5iYWNrZ3JvdW5kID0gc25hcC5zaGVsbC5jb2xvckhleDtcbiAgICB0aGlzLnNoZWxsQmFkZ2Uuc3R5bGUuYm94U2hhZG93ID0gYDAgMCAxNnB4ICR7c25hcC5zaGVsbC5jb2xvckhleH1gO1xuICAgIHRoaXMuc2hlbGxUaXRsZS50ZXh0Q29udGVudCA9IHNuYXAuc2hlbGwubmFtZTtcbiAgICB0aGlzLnNoZWxsVGltZXNjYWxlLnRleHRDb250ZW50ID0gc25hcC5zaGVsbC5yZWFsVGltZXNjYWxlO1xuXG4gICAgLy8gVGltZXIgQ2FyZFxuICAgIGlmIChzbmFwLnBoYXNlID09PSAnaXJvbl9ib3VuY2UnKSB7XG4gICAgICB0aGlzLnRpbWVyTGFiZWwudGV4dENvbnRlbnQgPSAnSVJPTiBDT0xMQVBTRSAoU0xPVy1NTyknO1xuICAgICAgdGhpcy50aW1lclZhbHVlLnRleHRDb250ZW50ID0gYCR7KHNuYXAuaXJvblRpbWVyTXMgLyAxMDAwKS50b0ZpeGVkKDMpfXNgO1xuICAgICAgdGhpcy50aW1lclZhbHVlLmNsYXNzTGlzdC5hZGQoJ3VyZ2VudCcpO1xuICAgIH0gZWxzZSBpZiAoc25hcC5waGFzZSA9PT0gJ25ldXRyaW5vX3dhdmUnKSB7XG4gICAgICB0aGlzLnRpbWVyTGFiZWwudGV4dENvbnRlbnQgPSAnTkVVVFJJTk8gQ0hBUkdFJztcbiAgICAgIHRoaXMudGltZXJWYWx1ZS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc25hcC5uZXV0cmlub0NoYXJnZSAqIDEwMCl9JWA7XG4gICAgICB0aGlzLnRpbWVyVmFsdWUuY2xhc3NMaXN0LmFkZCgndXJnZW50Jyk7XG4gICAgfSBlbHNlIGlmIChzbmFwLnBoYXNlID09PSAnZ3Jhdml0eV9oYXJ2ZXN0Jykge1xuICAgICAgdGhpcy50aW1lckxhYmVsLnRleHRDb250ZW50ID0gJ1NIT0NLV0FWRSBIQVJWRVNUJztcbiAgICAgIHRoaXMudGltZXJWYWx1ZS50ZXh0Q29udGVudCA9IGAke3NuYXAucGFydGljbGVzUmVjbGFpbWVkfSBGT1JHRURgO1xuICAgICAgdGhpcy50aW1lclZhbHVlLmNsYXNzTGlzdC5yZW1vdmUoJ3VyZ2VudCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpbWVyTGFiZWwudGV4dENvbnRlbnQgPSAnU0hFTEwgQ09VTlRET1dOJztcbiAgICAgIHRoaXMudGltZXJWYWx1ZS50ZXh0Q29udGVudCA9IHNuYXAuY291bnRkb3duID4gMCA/IGAke3NuYXAuY291bnRkb3duLnRvRml4ZWQoMSl9c2AgOiAnUkVBRFkhJztcbiAgICAgIHRoaXMudGltZXJWYWx1ZS5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBzbmFwLmNvdW50ZG93biA8PSAzLjAgJiYgc25hcC5jb3VudGRvd24gPiAwKTtcbiAgICB9XG5cbiAgICAvLyBTdGFiaWxpdHkgJiBZaWVsZFxuICAgIHRoaXMuc3RhYmlsaXR5RmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgucm91bmQoc25hcC5zdGFiaWxpdHkpfSVgO1xuICAgIHRoaXMuc3RhYmlsaXR5RmlsbC5zdHlsZS5iYWNrZ3JvdW5kID1cbiAgICAgIHNuYXAuc3RhYmlsaXR5IDwgMzVcbiAgICAgICAgPyAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZWY0NDQ0LCAjZmI3MTg1KSdcbiAgICAgICAgOiBzbmFwLnN0YWJpbGl0eSA8IDY1XG4gICAgICAgICAgPyAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZjU5ZTBiLCAjZmRlMDQ3KSdcbiAgICAgICAgICA6ICdsaW5lYXItZ3JhZGllbnQoOTBkZWcsICMzNGQzOTksICMyMmQzZWUpJztcbiAgICB0aGlzLnNjb3JlVmFsLnRleHRDb250ZW50ID0gYCR7c25hcC5zY29yZX1gO1xuXG4gICAgLy8gVGltZWxpbmUgU3RyaXBcbiAgICB0aGlzLnRpbWVsaW5lTm9kZXMuZm9yRWFjaCgobm9kZSwgaWR4KSA9PiB7XG4gICAgICBub2RlLmNsYXNzTGlzdC5yZW1vdmUoJ2RvbmUnLCAnYWN0aXZlJywgJ2lyb24tYWN0aXZlJyk7XG4gICAgICBpZiAoc25hcC5waGFzZSA9PT0gJ2Z1c2lvbicpIHtcbiAgICAgICAgaWYgKGlkeCA8IHNuYXAuc2hlbGxJbmRleCkgbm9kZS5jbGFzc0xpc3QuYWRkKCdkb25lJyk7XG4gICAgICAgIGVsc2UgaWYgKGlkeCA9PT0gc25hcC5zaGVsbEluZGV4KSBub2RlLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaWYgKGlkeCA8IEZVU0lPTl9TSEVMTFMubGVuZ3RoKSBub2RlLmNsYXNzTGlzdC5hZGQoJ2RvbmUnKTtcbiAgICAgICAgZWxzZSBub2RlLmNsYXNzTGlzdC5hZGQoJ2lyb24tYWN0aXZlJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBFdmVudCBCYW5uZXJcbiAgICBpZiAoc25hcC5iYW5uZXJUZXh0KSB7XG4gICAgICB0aGlzLmV2ZW50QmFubmVyLnRleHRDb250ZW50ID0gc25hcC5iYW5uZXJUZXh0O1xuICAgICAgdGhpcy5ldmVudEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZXZlbnRCYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaW5mbycsIHNuYXAuYmFubmVyVG9uZSA9PT0gJ2luZm8nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5ldmVudEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBCb3R0b20gQ29uc29sZSBNb2RlXG4gICAgaWYgKHNuYXAucGhhc2UgPT09ICdmdXNpb24nKSB7XG4gICAgICB0aGlzLmVxUGFuZWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmZ1c2lvbkNvbnRyb2xzLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jb2xsYXBzZUNvbnRyb2xzLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgICBjb25zdCBsZWZ0UGN0ID0gKDAuNSAtIHNuYXAuc3dlZXRTcG90SGFsZikgKiAxMDA7XG4gICAgICBjb25zdCB3aWR0aFBjdCA9IHNuYXAuc3dlZXRTcG90SGFsZiAqIDIgKiAxMDA7XG4gICAgICB0aGlzLmVxU3dlZXRab25lLnN0eWxlLmxlZnQgPSBgJHtsZWZ0UGN0fSVgO1xuICAgICAgdGhpcy5lcVN3ZWV0Wm9uZS5zdHlsZS53aWR0aCA9IGAke3dpZHRoUGN0fSVgO1xuICAgICAgdGhpcy5lcU5lZWRsZS5zdHlsZS5sZWZ0ID0gYCR7c25hcC5lcXVpbGlicml1bSAqIDEwMH0lYDtcblxuICAgICAgdGhpcy5jb3JlVGVtcFRleHQudGV4dENvbnRlbnQgPSBgQ29yZSBUZW1wOiAke3NuYXAuc2hlbGwudGVtcExhYmVsfWA7XG4gICAgICB0aGlzLnNoZWxsUHJvZ3Jlc3NUZXh0LnRleHRDb250ZW50ID0gYEZ1c2lvbjogJHtNYXRoLnJvdW5kKHNuYXAuc2hlbGxQcm9ncmVzcyAqIDEwMCl9JWA7XG4gICAgICB0aGlzLmVxU3RhdHVzUGlsbC50ZXh0Q29udGVudCA9IHNuYXAuaW5Td2VldFNwb3RcbiAgICAgICAgPyAnQkFMQU5DRUQgRVFVSUxJQlJJVU0nXG4gICAgICAgIDogc25hcC5lcXVpbGlicml1bSA8IDAuNVxuICAgICAgICAgID8gJ0dSQVZJVFkgQ1JVU0hJTkchJ1xuICAgICAgICAgIDogJ1RIRVJNQUwgU1VSR0UhJztcbiAgICAgIHRoaXMuZXFTdGF0dXNQaWxsLmNsYXNzTGlzdC50b2dnbGUoJ3dhcm4nLCAhc25hcC5pblN3ZWV0U3BvdCk7XG5cbiAgICAgIHRoaXMuYnRuSWduaXRlLmRpc2FibGVkID0gIXNuYXAuY2FuSWduaXRlTmV4dDtcbiAgICAgIHRoaXMuYnRuSWduaXRlLmNsYXNzTGlzdC50b2dnbGUoJ3JlYWR5Jywgc25hcC5jYW5JZ25pdGVOZXh0KTtcbiAgICAgIHRoaXMuaWduaXRlTGFiZWwudGV4dENvbnRlbnQgPSBzbmFwLmNhbklnbml0ZU5leHRcbiAgICAgICAgPyBzbmFwLnNoZWxsSW5kZXggPCBGVVNJT05fU0hFTExTLmxlbmd0aCAtIDFcbiAgICAgICAgICA/ICdJR05JVEUgTkVYVCdcbiAgICAgICAgICA6ICdUUklHR0VSIElST04nXG4gICAgICAgIDogJ0ZVU0lORy4uLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZXFQYW5lbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZnVzaW9uQ29udHJvbHMuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNvbGxhcHNlQ29udHJvbHMuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICAgIGlmIChzbmFwLnBoYXNlID09PSAnaXJvbl9ib3VuY2UnKSB7XG4gICAgICAgIHRoaXMuYnRuU3VwZXJub3ZhQWN0aW9uLmNsYXNzTmFtZSA9ICdjdHJsLWJ0biBzdXBlcm5vdmEtY3RhJztcbiAgICAgICAgdGhpcy5idG5TdXBlcm5vdmFBY3Rpb24uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5zdXBlcm5vdmFBY3Rpb25MYWJlbC50ZXh0Q29udGVudCA9IHNuYXAuYm91bmNlSW5XaW5kb3dcbiAgICAgICAgICA/ICdOT1chIEJPVU5DRSBPRkYgTkVVVFJPTiBDT1JFISdcbiAgICAgICAgICA6ICdXQUlUIEZPUiBHT0xEIFJJTkcgXHUyMDE0IEJPVU5DRSBDT1JFISc7XG4gICAgICAgIHRoaXMuc3VwZXJub3ZhQWN0aW9uSGludC50ZXh0Q29udGVudCA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICAgICAgPyAnVEFQIFJJR0hUIFdIRU4gUklORyBISVRTIEdPTEQgVEFSR0VUJ1xuICAgICAgICAgIDogJ1BSRVNTIFtTUEFDRV0gT1IgQ0xJQ0sgSU4gR09MRCBSSU5HJztcbiAgICAgIH0gZWxzZSBpZiAoc25hcC5waGFzZSA9PT0gJ25ldXRyaW5vX3dhdmUnKSB7XG4gICAgICAgIHRoaXMuYnRuU3VwZXJub3ZhQWN0aW9uLmNsYXNzTmFtZSA9ICdjdHJsLWJ0biBpZ25pdGUgcmVhZHknO1xuICAgICAgICB0aGlzLmJ0blN1cGVybm92YUFjdGlvbi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLnN1cGVybm92YUFjdGlvbkxhYmVsLnRleHRDb250ZW50ID0gYFBVTVAgTkVVVFJJTk8gU0hPQ0tXQVZFISAoJHtNYXRoLnJvdW5kKHNuYXAubmV1dHJpbm9DaGFyZ2UgKiAxMDApfSUpYDtcbiAgICAgICAgdGhpcy5zdXBlcm5vdmFBY3Rpb25IaW50LnRleHRDb250ZW50ID0gdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgICAgICA/ICdUQVAgUkFQSURMWSBUTyBCTEFTVCBUSEUgU1RBUiBBUEFSVCEnXG4gICAgICAgICAgOiAnVEFQIFtTUEFDRV0gT1IgQ0xJQ0sgUkFQSURMWSEnO1xuICAgICAgfSBlbHNlIGlmIChzbmFwLnBoYXNlID09PSAnZ3Jhdml0eV9oYXJ2ZXN0Jykge1xuICAgICAgICB0aGlzLmJ0blN1cGVybm92YUFjdGlvbi5jbGFzc05hbWUgPSAnY3RybC1idG4gZ3Jhdml0eS1yZXYnO1xuICAgICAgICB0aGlzLmJ0blN1cGVybm92YUFjdGlvbi5kaXNhYmxlZCA9IHNuYXAuZ3Jhdml0eUNoYXJnZXMgPD0gMCB8fCBzbmFwLmdyYXZpdHlSZXZlcnNpbmc7XG4gICAgICAgIHRoaXMuc3VwZXJub3ZhQWN0aW9uTGFiZWwudGV4dENvbnRlbnQgPSBzbmFwLmdyYXZpdHlSZXZlcnNpbmdcbiAgICAgICAgICA/ICdQVUxMSU5HIEVTQ0FQSU5HIE1BVFRFUiBJTldBUkQuLi4nXG4gICAgICAgICAgOiBgR1JBVklUWSBSRVZFUlNBTCAoJHtzbmFwLmdyYXZpdHlDaGFyZ2VzfSBMRUZUKWA7XG4gICAgICAgIHRoaXMuc3VwZXJub3ZhQWN0aW9uSGludC50ZXh0Q29udGVudCA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICAgICAgPyAnVEFQIFRPIFBVTEwgUEFSVElDTEVTIElOVE8gU0hPQ0tXQVZFJ1xuICAgICAgICAgIDogJ1BSRVNTIFtHXSBPUiBbU1BBQ0VdIFRPIEZPUkdFIEdPTEQhJztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN1bW1hcnkoc3VtOiBOb25OdWxsYWJsZTxIdWRTbmFwc2hvdFsnc3VtbWFyeSddPik6IHZvaWQge1xuICAgIHRoaXMuc3VtbWFyeUtpY2tlci50ZXh0Q29udGVudCA9IHN1bS53b25cbiAgICAgID8gc3VtLmlzTmV3QmVzdFxuICAgICAgICA/ICdORVcgT0JTRVJWQVRPUlkgUkVDT1JEISdcbiAgICAgICAgOiAnU1VQRVJOT1ZBIE9CU0VSVkFUSU9OIENPTVBMRVRFJ1xuICAgICAgOiAnU0lNVUxBVElPTiBIQUxURUQnO1xuICAgIHRoaXMuc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID0gc3VtLnRpdGxlO1xuICAgIHRoaXMuc3VtbWFyeUdyYWRlLnRleHRDb250ZW50ID0gc3VtLmdyYWRlO1xuICAgIHRoaXMuc3VtbWFyeUdyYWRlLmNsYXNzTGlzdC50b2dnbGUoJ2ZhaWwnLCAhc3VtLndvbik7XG4gICAgdGhpcy5zdW1tYXJ5TWVzc2FnZS50ZXh0Q29udGVudCA9IHN1bS5tZXNzYWdlO1xuICAgIHRoaXMuc3VtWWllbGQudGV4dENvbnRlbnQgPSBgJHtzdW0ueWllbGRGb2UudG9GaXhlZCgyKX0gRm9lYDtcbiAgICB0aGlzLnN1bUJvdW5jZS50ZXh0Q29udGVudCA9IHN1bS5ib3VuY2VSYXRpbmc7XG4gICAgdGhpcy5zdW1SZWNsYWltZWQudGV4dENvbnRlbnQgPSBgJHtzdW0ucGFydGljbGVzUmVjbGFpbWVkfWA7XG4gICAgdGhpcy5zdW1TY29yZS50ZXh0Q29udGVudCA9IGAke3N1bS5zY29yZX1gO1xuICAgIHRoaXMuc3VtbWFyeUZhY3QudGV4dENvbnRlbnQgPSBzdW0ucmVhbFdvcmxkRmFjdDtcblxuICAgIHRoaXMuc3VtbWFyeUVsZW1lbnRzLmlubmVySFRNTCA9IHN1bS5lbGVtZW50c0ZvcmdlZFxuICAgICAgLm1hcCgoZWwpID0+IGA8c3BhbiBjbGFzcz1cImVsZW0tY2hpcFwiPiR7ZWx9PC9zcGFuPmApXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1Rvb2x0aXAoaWQ6IHN0cmluZywgYW5jaG9yOiBIVE1MRWxlbWVudCk6IHZvaWQge1xuICAgIGNvbnN0IGRlZiA9IFRPT0xUSVBTW2lkXTtcbiAgICBpZiAoIWRlZikgcmV0dXJuO1xuICAgIHRoaXMudHRUaXRsZS50ZXh0Q29udGVudCA9IGRlZi50aXRsZTtcbiAgICB0aGlzLnR0Qm9keS50ZXh0Q29udGVudCA9IGRlZi5ib2R5O1xuICAgIHRoaXMudG9vbHRpcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgcmVjdCA9IGFuY2hvci5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB0dFJlY3QgPSB0aGlzLnRvb2x0aXBFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBsZXQgbGVmdCA9IHJlY3QubGVmdCArIHJlY3Qud2lkdGggKiAwLjUgLSB0dFJlY3Qud2lkdGggKiAwLjU7XG4gICAgbGVmdCA9IE1hdGgubWF4KDEyLCBNYXRoLm1pbih3aW5kb3cuaW5uZXJXaWR0aCAtIHR0UmVjdC53aWR0aCAtIDEyLCBsZWZ0KSk7XG4gICAgbGV0IHRvcCA9IHJlY3QuYm90dG9tICsgODtcbiAgICBpZiAodG9wICsgdHRSZWN0LmhlaWdodCA+IHdpbmRvdy5pbm5lckhlaWdodCAtIDEyKSB7XG4gICAgICB0b3AgPSBNYXRoLm1heCgxMiwgcmVjdC50b3AgLSB0dFJlY3QuaGVpZ2h0IC0gOCk7XG4gICAgfVxuICAgIHRoaXMudG9vbHRpcEVsLnN0eWxlLmxlZnQgPSBgJHtsZWZ0fXB4YDtcbiAgICB0aGlzLnRvb2x0aXBFbC5zdHlsZS50b3AgPSBgJHt0b3B9cHhgO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlVG9vbHRpcCgpOiB2b2lkIHtcbiAgICB0aGlzLnRvb2x0aXBFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vY29zbWljX2NvdW50ZG93bl9iZ20ubXAzJyxcbiAgdWlfY2xpY2s6ICdhc3NldHMvYXVkaW8vdWlfY2xpY2sud2F2JyxcbiAgZnVzaW9uX2Jvb3N0OiAnYXNzZXRzL2F1ZGlvL2Z1c2lvbl9ib29zdC53YXYnLFxuICB2ZW50X2hlYXQ6ICdhc3NldHMvYXVkaW8vdmVudF9oZWF0LndhdicsXG4gIHNoZWxsX3RyYW5zaXRpb246ICdhc3NldHMvYXVkaW8vc2hlbGxfdHJhbnNpdGlvbi53YXYnLFxuICB3YXJuaW5nX2NoaW1lOiAnYXNzZXRzL2F1ZGlvL3dhcm5pbmdfY2hpbWUud2F2JyxcbiAgaXJvbl9hbGFybTogJ2Fzc2V0cy9hdWRpby9pcm9uX2FsYXJtLndhdicsXG4gIG5ldXRyb25fYm91bmNlOiAnYXNzZXRzL2F1ZGlvL25ldXRyb25fYm91bmNlLndhdicsXG4gIG5ldXRyaW5vX3Nob2Nrd2F2ZTogJ2Fzc2V0cy9hdWRpby9uZXV0cmlub19zaG9ja3dhdmUud2F2JyxcbiAgZ3Jhdml0eV9yZXZlcnNlOiAnYXNzZXRzL2F1ZGlvL2dyYXZpdHlfcmV2ZXJzZS53YXYnLFxuICB2aWN0b3J5X2ZhbmZhcmU6ICdhc3NldHMvYXVkaW8vdmljdG9yeV9mYW5mYXJlLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2lyb25fY29yZV9jb3VudGRvd25fbXV0ZScsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDYwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaWYgYXVkaW8gZGVjb2RlIGZhaWxzIGluIGhlYWRsZXNzIGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgdGhpcy5wcmVsb2FkKCkudGhlbigoKSA9PiB7XG4gICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtleToga2V5b2YgdHlwZW9mIFRSQUNLUywgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXI7IG1pbkdhcE1zPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICBpZiAoa2V5ID09PSAnYmdtJykgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNhdmVEYXRhIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0WWllbGRGb2U6IDAsXG4gIHJ1bnNDb21wbGV0ZWQ6IDAsXG4gIHR1dG9yaWFsU2VlbjogZmFsc2UsXG4gIGF1dG9Ob3RlczogdHJ1ZSxcbn07XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2lyb25fY29yZV9wcm9maWxlX3YxJztcblxuZXhwb3J0IGNsYXNzIEdhbWVTdG9yYWdlIHtcbiAgcHVibGljIGRhdGE6IFNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgcHJpdmF0ZSB1bnN1YkF1dG9TYXZlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBwdWJsaWMgYXN5bmMgaHlkcmF0ZSgpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICB0aGlzLmRhdGEgPSB7XG4gICAgICAuLi5ERUZBVUxUX1NBVkUsXG4gICAgICAuLi4ocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnID8gcmF3IDoge30pLFxuICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5oaWdoU2NvcmUpKSA6IDAsXG4gICAgICBiZXN0WWllbGRGb2U6IE51bWJlci5pc0Zpbml0ZShyYXc/LmJlc3RZaWVsZEZvZSkgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3LmJlc3RZaWVsZEZvZSkpIDogMCxcbiAgICAgIHJ1bnNDb21wbGV0ZWQ6IE51bWJlci5pc0Zpbml0ZShyYXc/LnJ1bnNDb21wbGV0ZWQpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5ydW5zQ29tcGxldGVkKSkgOiAwLFxuICAgICAgdHV0b3JpYWxTZWVuOiBCb29sZWFuKHJhdz8udHV0b3JpYWxTZWVuKSxcbiAgICAgIGF1dG9Ob3RlczogdHlwZW9mIHJhdz8uYXV0b05vdGVzID09PSAnYm9vbGVhbicgPyByYXcuYXV0b05vdGVzIDogdHJ1ZSxcbiAgICB9O1xuICAgIHJldHVybiB0aGlzLmRhdGE7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRBdXRvU2F2ZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy51bnN1YkF1dG9TYXZlKSByZXR1cm47XG4gICAgdGhpcy51bnN1YkF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9LRVldOiB0aGlzLmRhdGEgfSksIHtcbiAgICAgIGludGVydmFsTXM6IDE1MDAwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHNhdmVOb3coKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLmRhdGEpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudW5zdWJBdXRvU2F2ZSkge1xuICAgICAgdGhpcy51bnN1YkF1dG9TYXZlKCk7XG4gICAgICB0aGlzLnVuc3ViQXV0b1NhdmUgPSBudWxsO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNBbkIsc0JBQW1COzs7QUNFWixNQUFNLGdCQUE0QjtBQUFBLElBQ3ZDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FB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
