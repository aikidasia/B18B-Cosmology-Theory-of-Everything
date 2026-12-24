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

  // ../tmp/pf-build-phaser-shim-rPk1ho/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-rPk1ho/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/DeskScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/scenes.ts
  var MOVIE_SCENES = [
    {
      id: 1,
      caseCode: "REEL-01",
      filmTitle: "Singularity's Halo",
      sceneTitle: "Lensed Black Hole Horizon",
      releaseTag: "HARD SCI-FI EPIC \u2022 SCENE 14",
      imageKey: "scene_01",
      imagePath: "assets/scenes/scene_01.png",
      synopsis: "An explorer vessel approaches a supermassive spinning black hole. The glowing golden accretion disk appears wrapped both above AND below the dark shadow, forming a luminous cosmic halo.",
      evidenceClues: [
        "Light from the far side of the accretion disk bends over and under the black hole via Gravitational Lensing.",
        "The physics team ray-traced real Einstein general relativity equations to render the halo."
      ],
      telemetry: [
        { label: "GRAVITY WELL", value: "100M", unit: "M\u2609", status: "normal" },
        { label: "LIGHT BENDING", value: "VERIFIED", status: "normal" },
        { label: "RAY-TRACED", value: "RELATIVITY", status: "normal" }
      ],
      correctVerdict: "spot_on",
      newTermIds: ["gravitational_lensing", "accretion_disk"],
      allTermIds: ["gravitational_lensing", "accretion_disk"],
      leadScientist: "vega",
      correctFeedback: "Spot-on verdict! Extreme gravity curves light from behind the black hole up over the top and under the bottom, creating that iconic glowing halo.",
      gentleCorrection: "That glowing double-ring looks wild, right? Surprisingly, it is Scientifically Spot-On! Extreme Gravitational Lensing bends light from behind the black hole so we see the far side of the Accretion Disk above and below it.",
      realWorldSummaryFact: "Black holes bend space so strongly that light from behind them curves over the top and bottom, creating a glowing halo."
    },
    {
      id: 2,
      caseCode: "REEL-02",
      filmTitle: "The Beltward Flip",
      sceneTitle: "Midpoint Braking Burn",
      releaseTag: "ORBITAL THRILLER \u2022 SCENE 08",
      imageKey: "scene_02",
      imagePath: "assets/scenes/scene_02.png",
      synopsis: "Halfway to an outer-system colony, the crew straps in as their frigate cuts thrust, flips 180 degrees nose-to-tail, and fires its main fusion drive directly toward their destination to slow down.",
      evidenceClues: [
        "Accelerating at 1g Constant Thrust for half the trip gives the crew comfortable Earth-like gravity.",
        "With zero air drag in space, a midpoint Flip-and-Burn is the real way to brake."
      ],
      telemetry: [
        { label: "THRUST ACCEL", value: "9.8", unit: "m/s\xB2 (1g)", status: "normal" },
        { label: "MIDPOINT TURN", value: "180\xB0", status: "normal" },
        { label: "AIR DRAG", value: "0.00", unit: "N", status: "normal" }
      ],
      correctVerdict: "spot_on",
      newTermIds: ["one_g_thrust", "flip_and_burn"],
      allTermIds: ["one_g_thrust", "flip_and_burn"],
      leadScientist: "nova",
      correctFeedback: "Brilliant call! In frictionless space, you cannot just coast to a stop\u2014flipping halfway and braking at 1g gives you artificial gravity the whole ride!",
      gentleCorrection: "Good instinct to double-check! Firing engines toward your destination looks backward on Earth, but in space it is Scientifically Spot-On. Without air drag, Flip-and-Burn deceleration is how ships brake while keeping 1g Thrust.",
      realWorldSummaryFact: "In frictionless space, spacecraft accelerate halfway and then flip 180\xB0 to fire their engines forward as brakes."
    },
    {
      id: 3,
      caseCode: "REEL-03",
      filmTitle: "Red Gale Protocol",
      sceneTitle: "Catastrophic Mars Dust Storm",
      releaseTag: "PLANETARY SURVIVAL \u2022 SCENE 03",
      imageKey: "scene_03",
      imagePath: "assets/scenes/scene_03.png",
      synopsis: "A howling 110 mph dust storm slams into a Mars outpost, flinging heavy metal dishes through the air and violently tilting a multi-ton ascent rocket nearly onto its side.",
      evidenceClues: [
        "Mars has an ultra-thin atmosphere\u2014less than 1% of Earth\u2019s Atmospheric Pressure.",
        "Even at 110 mph, so few air molecules hit the rocket that the wind feels like a gentle 10 mph Earth breeze."
      ],
      telemetry: [
        { label: "AIR PRESSURE", value: "0.6", unit: "kPa (~1%)", status: "alert" },
        { label: "WIND SPEED", value: "110", unit: "mph", status: "warning" },
        { label: "ACTUAL FORCE", value: "GENTLE", unit: "BREEZE", status: "alert" }
      ],
      correctVerdict: "broken",
      newTermIds: ["atmospheric_pressure"],
      allTermIds: ["atmospheric_pressure"],
      leadScientist: "vega",
      correctFeedback: "Physics Broken\u2014nailed it! Mars dust storms can darken the sky for weeks, but the razor-thin air simply cannot pack enough punch to topple a heavy rocket.",
      gentleCorrection: "Great eye for drama! While Mars really does have planet-wide dust storms, this scene is Physics Broken: Mars Atmospheric Pressure is under 1% of Earth\u2019s, so a 110 mph Martian gale feels like a light breeze and could never tip a rocket.",
      realWorldSummaryFact: "Mars air is ~100\xD7 thinner than Earth\u2019s, so even fierce Martian dust storms feel like a soft breeze and cannot knock over rockets.",
      consultantToolUnlock: {
        name: "Vacuum & Pressure Sensor",
        description: "Now calibrated on your desk! Watch the kPa pressure & sound-medium gauges on upcoming cases."
      }
    },
    {
      id: 4,
      caseCode: "REEL-04",
      filmTitle: "Starlight Armada: Vacuum Volley",
      sceneTitle: "Roaring Deep-Space Broadside",
      releaseTag: "GALACTIC OPERA \u2022 SCENE 22",
      imageKey: "scene_04",
      imagePath: "assets/scenes/scene_04.png",
      synopsis: 'Starfighters scream past the camera with deafening engine roars while neon laser bolts go "PEW-PEW!" and an exploding cruiser shakes the stars with a thunderous boom.',
      evidenceClues: [
        "Deep space is a near-perfect Vacuum with virtually no air molecules.",
        "Sound Waves require a physical medium (like air or metal) to travel\u2014so space battles are dead silent outside the hull."
      ],
      telemetry: [
        { label: "PRESSURE", value: "0.000", unit: "kPa", status: "alert" },
        { label: "SOUND MEDIUM", value: "NONE", status: "alert" },
        { label: "AUDIO LEVEL", value: "120", unit: "dB (ERROR)", status: "alert" }
      ],
      correctVerdict: "broken",
      newTermIds: ["vacuum", "sound_waves"],
      allTermIds: ["vacuum", "sound_waves"],
      leadScientist: "nova",
      correctFeedback: "Stamp of truth! Loud laser pews and booming explosions in empty space definitely break physics\u2014even though they sure sound exciting in a theater!",
      gentleCorrection: "It is easy to get swept up in awesome movie sound design! Scientifically, this one is Physics Broken: Sound Waves need molecules to vibrate, so the Vacuum of Space makes outside explosions completely silent.",
      realWorldSummaryFact: "Because outer space is a vacuum with no air to carry sound waves, explosions and flybys outside a spacecraft are completely silent."
    },
    {
      id: 5,
      caseCode: "REEL-05",
      filmTitle: "Zero-G Tether",
      sceneTitle: "Toolbox Recoil Rescue",
      releaseTag: "ORBITAL DRAMA \u2022 SCENE 11",
      imageKey: "scene_05",
      imagePath: "assets/scenes/scene_05.png",
      synopsis: "Stranded a few meters from the airlock with an empty jetpack, an astronaut hurls a heavy metal toolbox directly away from the station\u2014gliding smoothly backward toward the hatch.",
      evidenceClues: [
        "Conservation of Momentum guarantees every push creates an equal and opposite reaction.",
        "Throwing mass one way sends the astronaut drifting in the exact opposite direction."
      ],
      telemetry: [
        { label: "GRAVITY", value: "0.00", unit: "g (FREEFALL)", status: "normal" },
        { label: "ACTION/REACTION", value: "EQUAL", status: "normal" },
        { label: "NET MOMENTUM", value: "CONSERVED", status: "normal" }
      ],
      correctVerdict: "spot_on",
      newTermIds: ["conservation_momentum"],
      allTermIds: ["conservation_momentum", "vacuum"],
      leadScientist: "vega",
      correctFeedback: "Exact physics! Newton\u2019s Third Law saves the day\u2014throwing that heavy toolbox away gives the astronaut opposite momentum right back to the hatch.",
      gentleCorrection: "Nice try\u2014this rescue actually works in real life! It is Scientifically Spot-On thanks to Conservation of Momentum: pushing the toolbox one way pushes the astronaut in the exact opposite direction.",
      realWorldSummaryFact: "In microgravity, throwing an object away from you pushes you in the exact opposite direction (Newton\u2019s Third Law)."
    },
    {
      id: 6,
      caseCode: "REEL-06",
      filmTitle: "Hyper-Freeze Airlock",
      sceneTitle: "One-Second Flash Freeze",
      releaseTag: "DEEP-SPACE SUSPENSE \u2022 SCENE 17",
      imageKey: "scene_06",
      imagePath: "assets/scenes/scene_06.png",
      synopsis: "When an airlock hatch pops open to deep space, jagged blue icicles instantly encase a floating wrench and freeze the entire viewport solid in less than a single second.",
      evidenceClues: [
        "Space is cold, but a Vacuum has no freezing air or water to conduct heat away quickly.",
        "Objects in space cool very slowly via Radiative Cooling\u2014like soup inside a vacuum thermos!"
      ],
      telemetry: [
        { label: "HEAT LOSS MODE", value: "RADIATION", status: "warning" },
        { label: "COOLING RATE", value: "SLOW", unit: "MINUTES+", status: "alert" },
        { label: "INSTANT ICE", value: "IMPOSSIBLE", status: "alert" }
      ],
      correctVerdict: "broken",
      newTermIds: ["radiative_cooling"],
      allTermIds: ["radiative_cooling", "vacuum"],
      leadScientist: "nova",
      correctFeedback: "Great catch! Space acts like a giant vacuum thermos\u2014you would not flash-freeze into an instant popsicle in one second!",
      gentleCorrection: "Space has a chilly reputation, so this myth fools lots of people! It is actually Physics Broken: without cold air touching you, Radiative Cooling takes many minutes\u2014a Vacuum insulates heat rather than flash-freezing.",
      realWorldSummaryFact: "Space is a vacuum insulator\u2014objects lose heat slowly by infrared radiation rather than flash-freezing in a second.",
      consultantToolUnlock: {
        name: "Orbital Vector Telemetry",
        description: "Vector speed & g-force tracking unlocked! Use it to inspect gravity assists and spinning stations."
      }
    },
    {
      id: 7,
      caseCode: "REEL-07",
      filmTitle: "Orbital Slingshot",
      sceneTitle: "Gas Giant Gravity Boost",
      releaseTag: "EXPLORATION CHRONICLE \u2022 SCENE 19",
      imageKey: "scene_07",
      imagePath: "assets/scenes/scene_07.png",
      synopsis: "Low on fuel, the mission navigator plots a tight curved pass behind a massive moving gas giant. Without firing its thrusters, the probe whips around and exits much faster toward the outer rim.",
      evidenceClues: [
        "A Gravity Assist borrows a tiny bit of the planet\u2019s own orbital momentum around the Sun.",
        "Real missions like Voyager and Cassini used this exact maneuver to explore the outer planets."
      ],
      telemetry: [
        { label: "FUEL USED", value: "0.0", unit: "kg", status: "normal" },
        { label: "DELTA-V GAIN", value: "+8.4", unit: "km/s", status: "normal" },
        { label: "ORBITAL ARC", value: "HYPERBOLIC", status: "normal" }
      ],
      correctVerdict: "spot_on",
      newTermIds: ["gravity_assist"],
      allTermIds: ["gravity_assist", "conservation_momentum"],
      leadScientist: "vega",
      correctFeedback: "Spot-on navigation! Real space agencies use planetary gravity assists all the time to gain huge speed boosts for free.",
      gentleCorrection: "Getting speed without burning fuel sounds like magic, doesn\u2019t it? Yet it is Scientifically Spot-On! A Gravity Assist steals a microscopic slice of the moving planet\u2019s orbital energy to slingshot the ship faster.",
      realWorldSummaryFact: "Spacecraft really do slingshot around moving planets using gravity assists to gain huge speed boosts without spending fuel."
    },
    {
      id: 8,
      caseCode: "REEL-08",
      filmTitle: "Artificial Spin-Ring",
      sceneTitle: "Centrifuge Habitation Deck",
      releaseTag: "ORBITAL FUTURE \u2022 SCENE 05",
      imageKey: "scene_08",
      imagePath: "assets/scenes/scene_08.png",
      synopsis: "A sleek wheel-shaped space station rotates steadily in Earth orbit. Inside the outer ring, astronauts jog smoothly along the curved floor with water pouring straight into cups.",
      evidenceClues: [
        "Rotating a large ring creates Simulated Spin Gravity, pressing everything gently toward the outer floor.",
        "A wide radius keeps rotation smooth so astronauts do not feel dizzy."
      ],
      telemetry: [
        { label: "RING RADIUS", value: "112", unit: "meters", status: "normal" },
        { label: "SPIN RATE", value: "2.8", unit: "RPM", status: "normal" },
        { label: "RIM GRAVITY", value: "0.98", unit: "g", status: "normal" }
      ],
      correctVerdict: "spot_on",
      newTermIds: ["centrifugal_gravity"],
      allTermIds: ["centrifugal_gravity", "one_g_thrust"],
      leadScientist: "nova",
      correctFeedback: "Scientifically Spot-On! Spinning a large ring station is one of the most realistic ways engineers plan to give future astronauts gravity.",
      gentleCorrection: "Walkable curved floors look futuristic, but this design is Scientifically Spot-On! Simulated Spin Gravity pushes astronauts gently against the outer rim just like water staying inside a spun bucket.",
      realWorldSummaryFact: "Spinning a wide ring-shaped space station creates realistic artificial gravity along its outer rim."
    },
    {
      id: 9,
      caseCode: "REEL-09",
      filmTitle: "Asteroid Field Slalom",
      sceneTitle: "Bumper-to-Bumper Boulder Dodge",
      releaseTag: "ADVENTURE SERIAL \u2022 SCENE 15",
      imageKey: "scene_09",
      imagePath: "assets/scenes/scene_09.png",
      synopsis: "An ace pilot weaves furiously between hundreds of giant tumbling asteroids packed only a few ship-lengths apart inside a solar system\u2019s main asteroid belt.",
      evidenceClues: [
        "Real asteroid belts exist and have rocky boulders, so the setting is inspired by real astronomy.",
        "However, real Asteroid Belt Density is tiny\u2014rocks are typically hundreds of thousands of miles apart, packed tightly here just for thrilling cinema action!"
      ],
      telemetry: [
        { label: "REAL SPACING", value: "600,000", unit: "km avg", status: "warning" },
        { label: "MOVIE SPACING", value: "45", unit: "meters", status: "warning" },
        { label: "VERDICT NOTE", value: "DRAMATIZED", status: "warning" }
      ],
      correctVerdict: "creative",
      newTermIds: ["asteroid_density"],
      allTermIds: ["asteroid_density"],
      leadScientist: "vega",
      correctFeedback: "Creative License\u2014great nuance! Asteroid belts are real, but filmmakers pack the rocks close together so the chase scene is exciting instead of empty.",
      gentleCorrection: "Close one! This earns Creative License: asteroid belts are completely real, so it is not totally invented\u2014filmmakers just shrink the huge empty distances (Asteroid Belt Density) to make a thrilling obstacle course.",
      realWorldSummaryFact: "Real asteroids in our Asteroid Belt are spaced hundreds of thousands of kilometers apart\u2014spacecraft fly through safely without dodging.",
      consultantToolUnlock: {
        name: "Senior Relativistic Spectrometer",
        description: "Final consultant rank instrument active! Inspect high-speed optical shifts and vacuum thruster plumes."
      }
    },
    {
      id: 10,
      caseCode: "REEL-10",
      filmTitle: "Warp-Window Stars",
      sceneTitle: "Streaking Starlight Jump",
      releaseTag: "INTERSTELLAR VOYAGE \u2022 SCENE 12",
      imageKey: "scene_10",
      imagePath: "assets/scenes/scene_10.png",
      synopsis: "As the starship engages its hyper-velocity drive, every pinpoint star outside the cockpit window stretches into dramatic bright white rain-streaks rushing past the glass.",
      evidenceClues: [
        "Near light speed, Relativistic Aberration would actually compress stars ahead into a bright blue-shifted halo rather than white rain-lines.",
        "Streaking starlines are a classic visual shorthand filmmakers use to communicate thrilling speed at a glance."
      ],
      telemetry: [
        { label: "SHIP SPEED", value: "0.92", unit: "c", status: "warning" },
        { label: "REAL OPTICS", value: "BLUE-SHIFT", status: "warning" },
        { label: "VISUAL STYLE", value: "SHORTHAND", status: "warning" }
      ],
      correctVerdict: "creative",
      newTermIds: ["relativistic_aberration"],
      allTermIds: ["relativistic_aberration"],
      leadScientist: "nova",
      correctFeedback: "Spot-on Creative License! Real near-light-speed travel shifts starlight forward into a glowing tunnel, so streaking stars are fun artistic shorthand.",
      gentleCorrection: "That iconic star-streak effect earns Creative License! Real Relativistic Aberration bunches stars forward and shifts their colors, so filmmakers stylize them as speed-streaks so viewers immediately feel the jump.",
      realWorldSummaryFact: "Traveling near light speed would bunch stars forward and shift their color blue rather than turning them into white streaks."
    },
    {
      id: 11,
      caseCode: "REEL-11",
      filmTitle: "Soundless Docking",
      sceneTitle: "Silent Orbital Latch",
      releaseTag: "MISSION DOCUMENTARY \u2022 SCENE 20",
      imageKey: "scene_11",
      imagePath: "assets/scenes/scene_11.png",
      synopsis: "Outside the station, cold-gas thrusters puff silently against the stars as two modules glide together. The soundtrack cuts to complete external silence\u2014we only hear the astronaut\u2019s steady breathing and radio comms inside the helmet.",
      evidenceClues: [
        "In the Vacuum of Space, external thrusters make zero audible sound.",
        "Inside the pressurized helmet and cabin, air carries breathing and radio voices clearly!"
      ],
      telemetry: [
        { label: "EXTERIOR AUDIO", value: "0.0", unit: "dB (SILENT)", status: "normal" },
        { label: "SUIT CABIN", value: "101", unit: "kPa AIR", status: "normal" },
        { label: "REALISM", value: "TEXTBOOK", status: "normal" }
      ],
      correctVerdict: "spot_on",
      newTermIds: [],
      allTermIds: ["vacuum", "sound_waves"],
      leadScientist: "vega",
      correctFeedback: "Scientifically Spot-On! Cutting external sound while keeping interior helmet breathing and comms is textbook space physics\u2014and builds awesome tension!",
      gentleCorrection: "Notice how quiet the outside view is? That makes this scene Scientifically Spot-On! There is no air in the Vacuum of Space for Sound Waves, so you only hear sounds inside the pressurized suit or cabin.",
      realWorldSummaryFact: "Real orbital dockings are eerily silent outside the hull; astronauts only hear their own breathing, radio comms, and hull vibrations."
    },
    {
      id: 12,
      caseCode: "REEL-12",
      filmTitle: "Flame-Jet Thrusters",
      sceneTitle: "Fiery Vacuum Exhaust Plume",
      releaseTag: "LUNAR CARGO RUN \u2022 SCENE 24",
      imageKey: "scene_12",
      imagePath: "assets/scenes/scene_12.png",
      synopsis: "A cargo lander fires its chemical rocket engines in deep space, producing a vivid bright-orange narrow flame jet with swirling cinematic smoke wisps trailing behind the nozzle.",
      evidenceClues: [
        "Real chemical rockets carry their own oxidizer, so they DO burn and glow in vacuum!",
        "However, without outside air, Rocket Exhaust in Vacuum fans out into a wide, faint translucent cone\u2014thick narrow smoky flames are stylized for dramatic look."
      ],
      telemetry: [
        { label: "OXIDIZER", value: "ONBOARD", status: "normal" },
        { label: "PLUME SHAPE", value: "STYLIZED", status: "warning" },
        { label: "REAL VACUUM", value: "WIDE CONE", status: "warning" }
      ],
      correctVerdict: "creative",
      newTermIds: ["rocket_exhaust"],
      allTermIds: ["rocket_exhaust", "vacuum"],
      leadScientist: "nova",
      correctFeedback: "Masterful final verdict! Real rockets truly do glow in space using onboard oxidizer\u2014filmmakers just add extra bright narrow flames so you can clearly see the thrust.",
      gentleCorrection: "Tricky finale! This one is Creative License: rockets really DO fire and glow in space because they carry onboard oxygen, but real Rocket Exhaust in Vacuum fans out into a wide faint mist rather than a narrow smoky torch.",
      realWorldSummaryFact: "Chemical rockets really do burn in space using onboard oxidizer, though vacuum makes their exhaust fan out into a wide glowing cone."
    }
  ];
  var VERDICT_META = {
    spot_on: {
      label: "Scientifically Spot-On",
      shortLabel: "Spot-On",
      stampText: "SCIENTIFICALLY\nSPOT-ON",
      colorHex: "#10b981",
      colorInt: 1096065,
      tagline: "Backed by real astrophysics!",
      keyHint: "1"
    },
    creative: {
      label: "Creative License",
      shortLabel: "Creative License",
      stampText: "CREATIVE\nLICENSE",
      colorHex: "#f59e0b",
      colorInt: 16096779,
      tagline: "Rooted in science, stylized for drama",
      keyHint: "2"
    },
    broken: {
      label: "Physics Broken",
      shortLabel: "Physics Broken",
      stampText: "PHYSICS\nBROKEN",
      colorHex: "#ef4444",
      colorInt: 15680580,
      tagline: "Contradicts real-world physics!",
      keyHint: "3"
    }
  };
  function getConsultantRank(correctCount) {
    if (correctCount >= 11) return "Master Film Consultant";
    if (correctCount >= 9) return "Lead Astrophysicist";
    if (correctCount >= 6) return "Orbital Advisor";
    if (correctCount >= 3) return "Lab Analyst";
    return "Junior Intern";
  }

  // src/scenes/DeskScene.ts
  var DeskScene = class extends import_phaser.default.Scene {
    deskBg;
    lampGlow;
    reelLeft;
    reelRight;
    dustMotes = [];
    simTime = 0;
    constructor() {
      super("DeskScene");
    }
    preload() {
      this.load.image("desk_bg", "assets/backgrounds/desk_bg.png");
      this.load.image("stamp_spot_on", "assets/sprites/stamp_spot_on.png");
      this.load.image("stamp_creative", "assets/sprites/stamp_creative.png");
      this.load.image("stamp_broken", "assets/sprites/stamp_broken.png");
      this.load.image("dr_vega", "assets/sprites/dr_vega.png");
      this.load.image("prof_nova", "assets/sprites/prof_nova.png");
    }
    create() {
      this.dustMotes = [];
      this.simTime = 0;
      this.deskBg = this.add.image(0, 0, "desk_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.lampGlow = this.add.circle(0, 0, 260, 16639626, 0.11).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(2);
      this.reelLeft = this.createFilmReelGraphic(64, 2504020, 14725972).setAlpha(0.32).setDepth(3);
      this.reelRight = this.createFilmReelGraphic(52, 2504020, 14725972).setAlpha(0.28).setDepth(3);
      for (let i = 0; i < 24; i++) {
        const r = import_phaser.default.Math.FloatBetween(1.4, 3.2);
        const col = i % 3 === 0 ? 16639626 : 12248829;
        const mote = this.add.circle(0, 0, r, col, import_phaser.default.Math.FloatBetween(0.18, 0.48)).setDepth(4);
        this.dustMotes.push({
          sprite: mote,
          baseX: import_phaser.default.Math.FloatBetween(0.06, 0.94),
          baseY: import_phaser.default.Math.FloatBetween(0.08, 0.92),
          speed: import_phaser.default.Math.FloatBetween(0.35, 0.9),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2),
          driftX: import_phaser.default.Math.FloatBetween(10, 28)
        });
      }
      this.layout(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        this.dustMotes = [];
      });
      this.game.events.emit("desk-ready");
    }
    createFilmReelGraphic(radius, fillCol, strokeCol) {
      const g = this.add.graphics();
      g.fillStyle(fillCol, 0.85);
      g.lineStyle(3, strokeCol, 0.9);
      g.fillCircle(0, 0, radius);
      g.strokeCircle(0, 0, radius);
      g.strokeCircle(0, 0, radius * 0.25);
      const holes = 6;
      for (let i = 0; i < holes; i++) {
        const a = i / holes * Math.PI * 2;
        const hx = Math.cos(a) * radius * 0.6;
        const hy = Math.sin(a) * radius * 0.6;
        g.fillStyle(725538, 0.95);
        g.fillCircle(hx, hy, radius * 0.16);
        g.strokeCircle(hx, hy, radius * 0.16);
      }
      return this.add.container(0, 0, [g]);
    }
    layout(w, h) {
      if (this.deskBg && this.deskBg.texture) {
        const texW = this.deskBg.width || 2048;
        const texH = this.deskBg.height || 1024;
        const scale = Math.max(w / texW, h / texH) * 1.03;
        this.deskBg.setPosition(w * 0.5, h * 0.5).setScale(scale);
      }
      if (this.lampGlow) {
        this.lampGlow.setPosition(w * 0.86, h * 0.14);
        this.lampGlow.setRadius(Math.max(180, Math.min(w, h) * 0.38));
      }
      if (this.reelLeft) {
        this.reelLeft.setPosition(w * 0.06, h * 0.88);
      }
      if (this.reelRight) {
        this.reelRight.setPosition(w * 0.94, h * 0.86);
      }
    }
    triggerStampImpact(verdict) {
      this.cameras.main.shake(150, 55e-4);
      const meta = VERDICT_META[verdict];
      const pulse = this.add.circle(this.scale.width * 0.62, this.scale.height * 0.48, 40, meta.colorInt, 0.28).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(6);
      this.tweens.add({
        targets: pulse,
        scale: 5.5,
        alpha: 0,
        duration: 360,
        ease: "Cubic.easeOut",
        onComplete: () => pulse.destroy()
      });
    }
    stepSimulation(dtSeconds) {
      this.simTime += dtSeconds;
      const w = this.scale.width;
      const h = this.scale.height;
      if (this.reelLeft) {
        this.reelLeft.rotation += dtSeconds * 0.35;
      }
      if (this.reelRight) {
        this.reelRight.rotation -= dtSeconds * 0.45;
      }
      if (this.lampGlow) {
        this.lampGlow.setAlpha(0.09 + Math.sin(this.simTime * 1.8) * 0.025);
      }
      for (const m of this.dustMotes) {
        const t = this.simTime * m.speed + m.phase;
        m.sprite.setPosition(
          m.baseX * w + Math.sin(t) * m.driftX,
          m.baseY * h + Math.cos(t * 0.8) * 14
        );
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta, 50) / 1e3;
      this.stepSimulation(dt);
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
  var InspectorAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "cosmic_inspector_muted_v1",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_inspector.mp3",
        stamp: "assets/audio/sfx_stamp_thud.wav",
        paper: "assets/audio/sfx_paper_slide.wav",
        correct: "assets/audio/sfx_correct.wav",
        nudge: "assets/audio/sfx_gentle_nudge.wav",
        popup: "assets/audio/sfx_popup.wav",
        click: "assets/audio/sfx_click.wav",
        fanfare: "assets/audio/sfx_fanfare.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    playStamp() {
      this.audio.unlock();
      this.audio.playSfx("stamp", { volume: 0.9, jitter: 0.05 });
    }
    playPaper() {
      this.audio.unlock();
      this.audio.playSfx("paper", { volume: 0.55, jitter: 0.06 });
    }
    playCorrect() {
      this.audio.unlock();
      this.audio.playSfx("correct", { volume: 0.7 });
    }
    playNudge() {
      this.audio.unlock();
      this.audio.playSfx("nudge", { volume: 0.65 });
    }
    playPopup() {
      this.audio.unlock();
      this.audio.playSfx("popup", { volume: 0.55 });
    }
    playClick() {
      this.audio.unlock();
      this.audio.playSfx("click", { volume: 0.5, jitter: 0.04 });
    }
    playFanfare() {
      this.audio.unlock();
      this.audio.playSfx("fanfare", { volume: 0.78 });
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/storage.ts
  var SAVE_KEY = "cosmic_inspector_save_v1";
  var HIGH_SCORE_KEY = "cosmic_inspector_best_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    bestAccuracy: 0,
    completedRuns: 0,
    unlockedTermIds: [],
    currentCaseIndex: 0,
    results: [],
    score: 0,
    tutorialSeen: false
  };
  async function loadInspectorSave() {
    const raw = await loadState(SAVE_KEY, null);
    const best = await loadState(
      HIGH_SCORE_KEY,
      null
    );
    const merged = {
      ...DEFAULT_SAVE,
      ...raw && typeof raw === "object" ? raw : {},
      bestScore: Number.isFinite(best?.bestScore) ? Math.max(Number(best?.bestScore), Number.isFinite(raw?.bestScore) ? Number(raw?.bestScore) : 0) : Number.isFinite(raw?.bestScore) ? Number(raw?.bestScore) : 0,
      bestAccuracy: Number.isFinite(best?.bestAccuracy) ? Math.max(Number(best?.bestAccuracy), Number.isFinite(raw?.bestAccuracy) ? Number(raw?.bestAccuracy) : 0) : Number.isFinite(raw?.bestAccuracy) ? Number(raw?.bestAccuracy) : 0,
      completedRuns: Number.isFinite(best?.completedRuns) ? Number(best?.completedRuns) : Number.isFinite(raw?.completedRuns) ? Number(raw?.completedRuns) : 0,
      currentCaseIndex: Number.isFinite(raw?.currentCaseIndex) ? Math.max(0, Math.min(11, Math.floor(Number(raw?.currentCaseIndex)))) : 0,
      score: Number.isFinite(raw?.score) ? Math.max(0, Math.floor(Number(raw?.score))) : 0,
      unlockedTermIds: Array.isArray(raw?.unlockedTermIds) ? raw.unlockedTermIds.filter((x) => typeof x === "string") : [],
      results: Array.isArray(raw?.results) ? raw.results : [],
      tutorialSeen: Boolean(raw?.tutorialSeen)
    };
    return merged;
  }
  async function saveInspectorProgress(data) {
    await saveState(SAVE_KEY, data);
    await saveState(HIGH_SCORE_KEY, {
      bestScore: data.bestScore,
      bestAccuracy: data.bestAccuracy,
      completedRuns: data.completedRuns
    });
  }
  async function clearActiveRun(data) {
    await deleteState(SAVE_KEY);
    await saveState(HIGH_SCORE_KEY, {
      bestScore: data.bestScore,
      bestAccuracy: data.bestAccuracy,
      completedRuns: data.completedRuns
    });
  }
  function bindInspectorAutoSave(getSnapshot) {
    return registerAutoSave(
      () => {
        const snap = getSnapshot();
        return {
          [SAVE_KEY]: snap,
          [HIGH_SCORE_KEY]: {
            bestScore: snap.bestScore,
            bestAccuracy: snap.bestAccuracy,
            completedRuns: snap.completedRuns
          }
        };
      },
      { intervalMs: 12e3 }
    );
  }

  // src/ui/StampEffects.ts
  var StampEffectsOverlay = class {
    canvas;
    ctx;
    drops = [];
    activeStamp = null;
    stampImages = {};
    rafId = 0;
    lastTs = 0;
    resizeBound;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D FX context");
      }
      this.ctx = ctx;
      this.preloadStampImage("spot_on", "assets/sprites/stamp_spot_on.png");
      this.preloadStampImage("creative", "assets/sprites/stamp_creative.png");
      this.preloadStampImage("broken", "assets/sprites/stamp_broken.png");
      this.resizeBound = () => this.resize();
      window.addEventListener("resize", this.resizeBound);
      this.resize();
      this.loop(performance.now());
    }
    preloadStampImage(verdict, src) {
      const img = new Image();
      img.src = src;
      this.stampImages[verdict] = img;
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(window.innerWidth * dpr);
      this.canvas.height = Math.floor(window.innerHeight * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    triggerStampBurst(verdict, targetX, targetY) {
      const color = VERDICT_META[verdict].colorHex;
      const img = this.stampImages[verdict];
      if (img && img.complete) {
        this.activeStamp = {
          img,
          x: targetX,
          y: targetY,
          progress: 0,
          duration: 0.34
        };
      }
      const count = 34;
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.32;
        const speed = 130 + Math.random() * 290;
        this.drops.push({
          x: targetX + (Math.random() - 0.5) * 26,
          y: targetY + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          radius: 2.5 + Math.random() * 6.5,
          alpha: 0.95,
          color,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.38
        });
      }
    }
    step(dt) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.ctx.clearRect(0, 0, w, h);
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.life += dt;
        if (d.life >= d.maxLife) {
          this.drops.splice(i, 1);
          continue;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= 0.92;
        d.vy = d.vy * 0.92 + 240 * dt;
        const t = d.life / d.maxLife;
        const alpha = Math.max(0, (1 - t) * d.alpha);
        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = d.color;
        this.ctx.beginPath();
        this.ctx.arc(d.x, d.y, d.radius * (1 - t * 0.4), 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
      }
      if (this.activeStamp) {
        const s = this.activeStamp;
        s.progress += dt / s.duration;
        if (s.progress >= 1) {
          this.activeStamp = null;
        } else {
          let liftY = 0;
          let scale = 1;
          let alpha = 1;
          if (s.progress < 0.38) {
            const p = s.progress / 0.38;
            liftY = -110 * (1 - p * p);
            scale = 1.35 - 0.35 * p;
          } else if (s.progress < 0.62) {
            liftY = 4;
            scale = 0.96;
          } else {
            const p = (s.progress - 0.62) / 0.38;
            liftY = -90 * p;
            scale = 1 + 0.15 * p;
            alpha = Math.max(0, 1 - p);
          }
          const size = 126 * scale;
          this.ctx.save();
          this.ctx.globalAlpha = alpha;
          this.ctx.translate(s.x, s.y + liftY - 26);
          this.ctx.rotate(-0.14);
          this.ctx.drawImage(s.img, -size * 0.5, -size * 0.5, size, size);
          this.ctx.restore();
        }
      }
    }
    loop = (ts) => {
      const dt = Math.min(0.05, Math.max(1e-3, (ts - (this.lastTs || ts)) / 1e3));
      this.lastTs = ts;
      this.step(dt);
      this.rafId = requestAnimationFrame(this.loop);
    };
    destroy() {
      cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.resizeBound);
    }
  };

  // src/data/glossary.ts
  var GLOSSARY_TERMS = {
    gravitational_lensing: {
      id: "gravitational_lensing",
      term: "Gravitational Lensing",
      shortLabel: "Gravitational Lensing",
      simpleDefinition: "Huge objects like black holes bend space itself, curving passing starlight around them like a giant glass lens.",
      everydayAnalogy: "Look through the curved base of a clear glass mug\u2014straight lines behind it bend into glowing rings!",
      realWorldFact: "Astronomers use gravitational lensing with space telescopes to magnify galaxies billions of light-years away.",
      icon: "\u25C9"
    },
    accretion_disk: {
      id: "accretion_disk",
      term: "Accretion Disk",
      shortLabel: "Accretion Disk",
      simpleDefinition: "A swirling, super-hot ring of gas and dust spiraling rapidly around a black hole and glowing brightly from friction.",
      everydayAnalogy: "Like water swirling faster and faster around a bathtub drain, except heated to millions of degrees.",
      realWorldFact: "Because gravity bends light from behind the black hole up and over the top, we can see both the front and the far side of the disk at once!",
      icon: "\u25CE"
    },
    one_g_thrust: {
      id: "one_g_thrust",
      term: "1g Constant Thrust",
      shortLabel: "1g Thrust",
      simpleDefinition: "Accelerating steadily at 9.8 m/s\xB2 (Earth gravity) pushes astronauts gently onto the floor, creating artificial gravity without spinning.",
      everydayAnalogy: "Feel how an elevator pushes your feet down when it starts rising? Constant 1g thrust is like an endless gentle elevator ride.",
      realWorldFact: "A ship accelerating at 1g could reach Mars in just a few days\u2014if we had a fusion engine efficient enough to burn that long!",
      icon: "\u25B2"
    },
    flip_and_burn: {
      id: "flip_and_burn",
      term: "Flip-and-Burn",
      shortLabel: "Flip-and-Burn",
      simpleDefinition: "In space there is no air friction to slow you down, so at the halfway point a ship flips 180\xB0 and fires its main engine forward to brake.",
      everydayAnalogy: "Imagine gliding on frictionless ice skates\u2014you have to turn around and push backward just as hard to stop at the far wall.",
      realWorldFact: 'Real interplanetary probes perform "retrograde burns" (firing engines against their motion) to enter orbit around other planets.',
      icon: "\u21BB"
    },
    atmospheric_pressure: {
      id: "atmospheric_pressure",
      term: "Atmospheric Pressure",
      shortLabel: "Air Pressure",
      simpleDefinition: "The weight and push of air molecules pressing on everything around you. Thin air has very few molecules to push with.",
      everydayAnalogy: "Waving your hand in a swimming pool feels heavy; waving it in air feels light. Mars air is 100 times thinner than Earth air!",
      realWorldFact: "Even a 100 mph dust storm on Mars feels like a gentle 10 mph breeze on Earth\u2014not nearly strong enough to tip over a heavy rocket.",
      icon: "\u224B"
    },
    vacuum: {
      id: "vacuum",
      term: "Vacuum of Space",
      shortLabel: "Space Vacuum",
      simpleDefinition: "Outer space is nearly empty, containing almost no air molecules for sound waves or wind to travel through.",
      everydayAnalogy: "If you ring a bell inside a sealed glass jar with all the air pumped out, you see it vibrate\u2014but hear complete silence.",
      realWorldFact: "Astronauts on spacewalks can only hear each other through radio waves inside their helmets, or vibrations touching their suit.",
      icon: "\u25CC"
    },
    sound_waves: {
      id: "sound_waves",
      term: "Sound Waves",
      shortLabel: "Sound Waves",
      simpleDefinition: "Sound is a chain reaction of vibrating molecules bumping into their neighbors\u2014air, water, or solid metal.",
      everydayAnalogy: "Like a row of dominoes knocking each other over: remove the dominoes (air), and the wave stops dead.",
      realWorldFact: "Deep-space explosions and laser beams would be completely silent to an outside observer!",
      icon: "\u223F"
    },
    conservation_momentum: {
      id: "conservation_momentum",
      term: "Conservation of Momentum",
      shortLabel: "Momentum",
      simpleDefinition: "For every push in one direction, there is an equal and opposite push back (Newton\u2019s Third Law).",
      everydayAnalogy: "Sit in a rolling office chair and throw a heavy basketball forward\u2014you immediately roll backward!",
      realWorldFact: "Astronauts use handheld nitrogen thrusters (SAFER packs) in emergencies because pushing gas one way pushes them back to safety.",
      icon: "\u21C4"
    },
    radiative_cooling: {
      id: "radiative_cooling",
      term: "Radiative Cooling",
      shortLabel: "Radiative Cooling",
      simpleDefinition: "Without air to carry heat away, objects in space lose heat slowly by glowing away invisible infrared light.",
      everydayAnalogy: "A vacuum thermos keeps soup hot for hours because empty space is actually an amazing insulator\u2014not an instant freezer!",
      realWorldFact: "Spacecraft actually struggle more with overheating than freezing, which is why the ISS has huge radiator panels.",
      icon: "\u2744"
    },
    gravity_assist: {
      id: "gravity_assist",
      term: "Gravity Assist",
      shortLabel: "Gravity Assist",
      simpleDefinition: "A spacecraft flies close to a moving planet to borrow a tiny fraction of the planet\u2019s orbital speed, slingshotting faster without burning fuel.",
      everydayAnalogy: "Like a tennis ball bouncing off the front of a moving train\u2014it shoots away much faster than it arrived!",
      realWorldFact: "Voyager 1, Voyager 2, and Cassini all used Jupiter and Saturn gravity assists to reach the outer Solar System.",
      icon: "\u2604"
    },
    centrifugal_gravity: {
      id: "centrifugal_gravity",
      term: "Simulated Spin Gravity",
      shortLabel: "Spin Gravity",
      simpleDefinition: "Spinning a giant ring-shaped space station pushes everything gently outward against the inner rim, mimicking downward gravity.",
      everydayAnalogy: "Swing a bucket of water in a fast vertical circle\u2014the water stays pressed against the bottom without spilling!",
      realWorldFact: "Engineers calculate that a large ring (over 100 meters wide) spinning smoothly could let astronauts walk without feeling dizzy.",
      icon: "\u27F3"
    },
    asteroid_density: {
      id: "asteroid_density",
      term: "Asteroid Belt Density",
      shortLabel: "Asteroid Density",
      simpleDefinition: "Even though millions of asteroids orbit between Mars and Jupiter, space is so huge that they are usually hundreds of thousands of miles apart.",
      everydayAnalogy: "Imagine putting 10 marbles across the entire continent of North America\u2014you could walk blindfolded and never bump into one!",
      realWorldFact: "NASA and ESA have flown over a dozen spacecraft straight through the Asteroid Belt without needing to dodge a single rock.",
      icon: "\u2756"
    },
    relativistic_aberration: {
      id: "relativistic_aberration",
      term: "Relativistic Aberration",
      shortLabel: "Starfield Shift",
      simpleDefinition: "Near light speed, stars would not stretch into long white rain-streaks; instead, they would crowd forward into a bright blue-shifted glow.",
      everydayAnalogy: "Running through falling rain makes raindrops seem to come straight at your face instead of straight down.",
      realWorldFact: "Filmmakers use streaking starlines as creative visual shorthand so audiences immediately feel thrilling high-speed travel.",
      icon: "\u2726"
    },
    rocket_exhaust: {
      id: "rocket_exhaust",
      term: "Rocket Exhaust in Vacuum",
      shortLabel: "Vacuum Plumes",
      simpleDefinition: "Real chemical rockets carry their own oxygen and burn in vacuum, creating wide, faint glowing plumes\u2014though thick smoky flames are stylized for drama.",
      everydayAnalogy: "Without outside air squeezing a spray bottle mist into a narrow jet, the mist fans out wide into a soft cone.",
      realWorldFact: "When SpaceX or NASA rockets climb into upper space, you can watch their exhaust plume blossom into a giant translucent jellyfish!",
      icon: "\u{1F525}"
    }
  };
  var GLOSSARY_ORDER = Object.keys(GLOSSARY_TERMS);

  // src/ui/InspectorUI.ts
  var InspectorUI = class {
    root;
    audio;
    fx;
    callbacks;
    screen = "title";
    save;
    modal = { type: "none" };
    attemptsOnCurrent = 0;
    stampedVerdict = null;
    stampLocked = false;
    seenAutoTerms = /* @__PURE__ */ new Set();
    diplomaTab = "diploma";
    pendingTimer = null;
    constructor(root, audio, fx, initialSave, callbacks) {
      this.root = root;
      this.audio = audio;
      this.fx = fx;
      this.save = { ...initialSave };
      this.callbacks = callbacks;
      for (const id of this.save.unlockedTermIds) {
        this.seenAutoTerms.add(id);
      }
      this.bindKeyboard();
      this.render();
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startNewOrContinue(false);
          return;
        }
        if (this.modal.type === "tutorial" && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
          e.preventDefault();
          if (e.key === "Escape") {
            this.skipTutorial();
          } else {
            this.advanceTutorial();
          }
          return;
        }
        if (this.screen === "playing" && this.modal.type === "none" && !this.stampLocked) {
          if (e.key === "1") this.submitStamp("spot_on");
          if (e.key === "2") this.submitStamp("creative");
          if (e.key === "3") this.submitStamp("broken");
        } else if (this.modal.type === "feedback" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          if (this.modal.correct) {
            this.nextCase();
          }
        } else if (this.modal.type === "term_brief" && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
          e.preventDefault();
          this.advanceTermBrief();
        } else if (this.modal.type === "glossary" && e.key === "Escape") {
          e.preventDefault();
          this.closeModal();
        }
      });
    }
    getPublicState() {
      const currentCase = this.getCurrentCase();
      const correctCount = this.save.results.filter((r) => r.firstTryCorrect).length;
      const totalDone = this.save.results.length;
      const accuracy = totalDone > 0 ? Math.round(correctCount / totalDone * 100) : 100;
      const rank = getConsultantRank(correctCount);
      return {
        screen: this.screen,
        score: this.save.score,
        lives: 3,
        caseIndex: this.save.currentCaseIndex,
        totalCases: MOVIE_SCENES.length,
        currentCaseId: currentCase ? currentCase.id : 0,
        currentFilm: currentCase ? currentCase.filmTitle : "",
        rank,
        accuracy,
        stampedCurrent: this.stampedVerdict !== null,
        activeModal: this.modal.type === "none" ? null : this.modal.type,
        player: { x: 0, y: 0, rank }
      };
    }
    getSaveSnapshot() {
      return {
        ...this.save,
        unlockedTermIds: Array.from(new Set(this.save.unlockedTermIds))
      };
    }
    getCurrentCase() {
      const idx = Math.max(0, Math.min(MOVIE_SCENES.length - 1, this.save.currentCaseIndex));
      return MOVIE_SCENES[idx];
    }
    getActiveToolLabel() {
      const idx = this.save.currentCaseIndex;
      if (idx >= 9) return "Relativistic Spectrometer";
      if (idx >= 6) return "Orbital Vector Scope";
      if (idx >= 3) return "Vacuum & Pressure Gauge";
      return "Field Magnifier";
    }
    startNewOrContinue(forceNew) {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      if (forceNew || this.save.results.length >= MOVIE_SCENES.length) {
        this.save = {
          ...this.save,
          currentCaseIndex: 0,
          results: [],
          score: 0
        };
        this.seenAutoTerms.clear();
        this.callbacks.onResetRunRequested(this.getSaveSnapshot());
      }
      this.attemptsOnCurrent = 0;
      this.stampedVerdict = null;
      this.stampLocked = false;
      if (!this.save.tutorialSeen && this.save.currentCaseIndex === 0 && this.save.results.length === 0) {
        this.screen = "tutorial";
        this.modal = { type: "tutorial", step: 0 };
        this.audio.playPopup();
        this.render();
      } else {
        this.screen = "playing";
        this.modal = { type: "none" };
        this.render();
        this.maybeTriggerAutoTermBrief();
      }
    }
    skipTutorial() {
      this.audio.playClick();
      this.save.tutorialSeen = true;
      this.screen = "playing";
      this.modal = { type: "none" };
      this.callbacks.onSaveRequested(this.getSaveSnapshot());
      this.render();
      this.maybeTriggerAutoTermBrief();
    }
    advanceTutorial() {
      this.audio.playClick();
      if (this.modal.type !== "tutorial") return;
      if (this.modal.step < 2) {
        this.modal = { type: "tutorial", step: this.modal.step + 1 };
        this.render();
      } else {
        this.skipTutorial();
      }
    }
    maybeTriggerAutoTermBrief() {
      const c = this.getCurrentCase();
      const unseen = c.newTermIds.filter((id) => !this.seenAutoTerms.has(id) && GLOSSARY_TERMS[id]);
      if (unseen.length > 0) {
        for (const id of unseen) {
          this.seenAutoTerms.add(id);
          if (!this.save.unlockedTermIds.includes(id)) {
            this.save.unlockedTermIds.push(id);
          }
        }
        this.modal = { type: "term_brief", termIds: unseen, termIndex: 0, autoTriggered: true };
        this.audio.playPopup();
        this.callbacks.onSaveRequested(this.getSaveSnapshot());
        this.render();
      }
    }
    openTermModal(termId) {
      if (!GLOSSARY_TERMS[termId]) return;
      this.audio.playPopup();
      if (!this.save.unlockedTermIds.includes(termId)) {
        this.save.unlockedTermIds.push(termId);
      }
      this.modal = { type: "term_brief", termIds: [termId], termIndex: 0, autoTriggered: false };
      this.render();
    }
    advanceTermBrief() {
      this.audio.playClick();
      if (this.modal.type !== "term_brief") return;
      if (this.modal.termIndex + 1 < this.modal.termIds.length) {
        this.modal = {
          ...this.modal,
          termIndex: this.modal.termIndex + 1
        };
        this.render();
      } else {
        this.modal = { type: "none" };
        this.render();
      }
    }
    openGlossary() {
      this.audio.playClick();
      this.modal = { type: "glossary" };
      this.render();
    }
    closeModal() {
      this.audio.playClick();
      this.modal = { type: "none" };
      this.render();
    }
    submitStamp(verdict) {
      if (this.screen !== "playing" || this.stampLocked || this.modal.type !== "none") return;
      const currentCase = this.getCurrentCase();
      this.stampLocked = true;
      this.attemptsOnCurrent += 1;
      this.stampedVerdict = verdict;
      for (const id of currentCase.allTermIds) {
        if (!this.save.unlockedTermIds.includes(id)) {
          this.save.unlockedTermIds.push(id);
        }
      }
      this.audio.playStamp();
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(18);
      }
      this.callbacks.onStampImpact(verdict);
      const dossierEl = this.root.querySelector(".dossier-card");
      let burstX = window.innerWidth * 0.65;
      let burstY = window.innerHeight * 0.56;
      if (dossierEl) {
        const rect = dossierEl.getBoundingClientRect();
        burstX = rect.right - 95;
        burstY = rect.bottom - 52;
      }
      this.fx.triggerStampBurst(verdict, burstX, burstY);
      this.render();
      const isCorrect = verdict === currentCase.correctVerdict;
      const points = isCorrect ? this.attemptsOnCurrent === 1 ? 100 : 60 : 0;
      if (this.pendingTimer !== null) {
        window.clearTimeout(this.pendingTimer);
      }
      this.pendingTimer = window.setTimeout(() => {
        this.pendingTimer = null;
        if (isCorrect) {
          this.recordCaseResult(currentCase, verdict, points, this.attemptsOnCurrent === 1);
          this.audio.playCorrect();
        } else {
          this.audio.playNudge();
        }
        this.modal = {
          type: "feedback",
          verdict,
          correct: isCorrect,
          points,
          caseData: currentCase
        };
        this.render();
      }, 360);
    }
    recordCaseResult(caseData, verdict, points, firstTryCorrect) {
      const existingIdx = this.save.results.findIndex((r) => r.caseId === caseData.id);
      const entry = {
        caseId: caseData.id,
        firstTryCorrect,
        finalVerdict: verdict,
        attempts: this.attemptsOnCurrent,
        pointsEarned: points
      };
      if (existingIdx >= 0) {
        this.save.results[existingIdx] = entry;
      } else {
        this.save.results.push(entry);
        this.save.score += points;
      }
      this.save.bestScore = Math.max(this.save.bestScore, this.save.score);
      this.callbacks.onSaveRequested(this.getSaveSnapshot());
    }
    retryCurrentCase() {
      this.audio.playClick();
      this.modal = { type: "none" };
      this.stampedVerdict = null;
      this.stampLocked = false;
      this.render();
    }
    nextCase() {
      const currentCase = this.getCurrentCase();
      if (!this.save.results.some((r) => r.caseId === currentCase.id)) {
        this.recordCaseResult(currentCase, this.stampedVerdict || "creative", 0, false);
      }
      this.modal = { type: "none" };
      this.stampedVerdict = null;
      this.stampLocked = false;
      this.attemptsOnCurrent = 0;
      if (this.save.currentCaseIndex + 1 < MOVIE_SCENES.length) {
        this.save.currentCaseIndex += 1;
        this.audio.playPaper();
        this.callbacks.onSaveRequested(this.getSaveSnapshot());
        this.render();
        this.maybeTriggerAutoTermBrief();
      } else {
        const correctCount = this.save.results.filter((r) => r.firstTryCorrect).length;
        const acc = Math.round(correctCount / MOVIE_SCENES.length * 100);
        this.save.bestAccuracy = Math.max(this.save.bestAccuracy, acc);
        this.save.bestScore = Math.max(this.save.bestScore, this.save.score);
        this.save.completedRuns += 1;
        this.callbacks.onSaveRequested(this.getSaveSnapshot());
        this.screen = "diploma";
        this.diplomaTab = "diploma";
        this.audio.playFanfare();
        this.render();
      }
    }
    scientistPortraitPath(id) {
      return id === "vega" ? "assets/sprites/dr_vega.png" : "assets/sprites/prof_nova.png";
    }
    scientistName(id) {
      return id === "vega" ? "Dr. Vega \u2022 Lead Astrophysicist" : "Prof. Nova \u2022 Orbital Physics Mentor";
    }
    render() {
      if (this.screen === "title") {
        this.renderTitleScreen();
        return;
      }
      if (this.screen === "diploma") {
        this.renderDiplomaScreen();
        return;
      }
      this.renderDeskWorkspace();
    }
    renderTitleScreen() {
      const hasMidRun = this.save.results.length > 0 && this.save.results.length < MOVIE_SCENES.length;
      const bestText = this.save.completedRuns > 0 || this.save.bestScore > 0 ? `Best Score: ${this.save.bestScore} pts \u2022 Best Accuracy: ${this.save.bestAccuracy}%` : "12 Original Sci-Fi Movie Reels \u2022 K-12 Astrophysics Lab";
      this.root.innerHTML = `
      <div class="title-overlay">
        <div class="title-card">
          <div class="title-badge">\u2605 COSMIC FILM BOARD \u2022 PHYSICS EVIDENCE DESK \u2605</div>
          <h1 class="title-heading">Cosmic Scene Inspector</h1>
          <p class="title-subtitle">
            Step into the astrophysics consultant\u2019s chair! Inspect 12 dramatic sci-fi movie scenes,
            check the real-world space physics, and slam down your verdict stamp.
          </p>
          <div class="title-cast">
            <div class="title-avatar">
              <img src="assets/sprites/dr_vega.png" alt="Dr. Vega">
              <span>Dr. Vega</span>
            </div>
            <div class="title-avatar">
              <img src="assets/sprites/prof_nova.png" alt="Prof. Nova">
              <span>Prof. Nova</span>
            </div>
          </div>
          <div class="title-stamps-row">
            <span class="mini-pill spot">\u2713 Scientifically Spot-On</span>
            <span class="mini-pill creative">\u2605 Creative License</span>
            <span class="mini-pill broken">\u2715 Physics Broken</span>
          </div>
          <div class="title-actions">
            <button id="btn-start-game" class="btn-primary">
              ${hasMidRun ? `Continue Reel ${this.save.currentCaseIndex + 1} / 12` : "Start Inspection"}
            </button>
            ${hasMidRun ? '<button id="btn-new-run" class="btn-secondary">New Inspection</button>' : ""}
          </div>
          <div class="title-best-meta">${bestText}</div>
        </div>
      </div>
    `;
      this.root.querySelector("#btn-start-game")?.addEventListener("click", () => {
        this.startNewOrContinue(false);
      });
      this.root.querySelector("#btn-new-run")?.addEventListener("click", () => {
        this.startNewOrContinue(true);
      });
    }
    renderDeskWorkspace() {
      if (this.modal.type !== "none") {
        this.root.innerHTML = this.renderModalHtml();
        this.bindModalEvents();
        return;
      }
      const c = this.getCurrentCase();
      const correctCount = this.save.results.filter((r) => r.firstTryCorrect).length;
      const rank = getConsultantRank(correctCount);
      const pct = Math.round((this.save.currentCaseIndex + (this.stampedVerdict ? 1 : 0)) / MOVIE_SCENES.length * 100);
      const muted = this.audio.isMuted();
      const toolLabel = this.getActiveToolLabel();
      const stampClass = this.stampedVerdict ? `visible ${this.stampedVerdict}` : "";
      const stampLabel = this.stampedVerdict ? VERDICT_META[this.stampedVerdict].stampText : "";
      this.root.innerHTML = `
      <header class="hud-bar interactive">
        <div class="hud-group">
          <div class="hud-stat">
            <span class="hud-label">Film Reel</span>
            <span class="hud-value gold">${c.id} / ${MOVIE_SCENES.length}</span>
          </div>
          <div class="progress-wrap">
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="hud-stat">
            <span class="hud-label">Consultant Rank</span>
            <span class="hud-value">${rank}</span>
          </div>
          <div class="hud-stat">
            <span class="hud-label">Score</span>
            <span class="hud-value emerald">${this.save.score}</span>
          </div>
        </div>
        <div class="hud-group">
          <button id="btn-glossary" class="hud-btn" title="Open Physics Glossary">
            \u{1F4D8} Glossary (${this.save.unlockedTermIds.length})
          </button>
          <button id="btn-mute" class="hud-btn" title="Toggle Audio">
            ${muted ? "\u{1F507} Muted" : "\u{1F50A} Sound"}
          </button>
        </div>
      </header>

      <main class="desk-workspace">
        <section class="reel-card interactive">
          <div class="reel-sprockets">
            <span>\u{1F39E} ${c.caseCode} \u2022 ${c.releaseTag}</span>
            <span>TOOL: ${toolLabel}</span>
          </div>
          <div class="reel-frame-wrap">
            <img class="reel-frame-img" src="${c.imagePath}" alt="${c.filmTitle} storyboard">
            <div class="reel-frame-badge">${c.sceneTitle}</div>
          </div>
          <div class="telemetry-strip">
            ${c.telemetry.map(
        (t) => `
              <div class="tele-box ${t.status}">
                <span class="tele-label">${t.label}</span>
                <span class="tele-val">${t.value}${t.unit ? " " + t.unit : ""}</span>
              </div>
            `
      ).join("")}
          </div>
        </section>

        <section class="dossier-card interactive">
          <div class="dossier-header">
            <div>
              <h2 class="dossier-film">${c.filmTitle}</h2>
              <div class="dossier-scene-sub">Scene: ${c.sceneTitle}</div>
            </div>
            <span class="dossier-tag">EVIDENCE #${String(c.id).padStart(2, "0")}</span>
          </div>

          <p class="dossier-synopsis">${c.synopsis}</p>

          <div class="clues-box">
            <div class="clues-title">
              <span>Astrophysics Evidence Notes</span>
              <span>Inspect Carefully</span>
            </div>
            <ul class="clues-list">
              ${c.evidenceClues.map((clue) => `<li>${clue}</li>`).join("")}
            </ul>
          </div>

          <div>
            <div class="clues-title" style="margin-bottom:6px;">
              <span>Tap a Physics Term for K-12 Guide</span>
            </div>
            <div class="terms-row">
              ${c.allTermIds.filter((id) => GLOSSARY_TERMS[id]).map((id) => {
        const g = GLOSSARY_TERMS[id];
        return `<button class="term-chip" data-term="${id}">${g.icon} ${g.shortLabel}</button>`;
      }).join("")}
            </div>
          </div>

          <div class="stamp-imprint ${stampClass}">${stampLabel}</div>
        </section>
      </main>

      <footer class="stamp-tray interactive">
        <button class="stamp-btn spot_on" data-verdict="spot_on" ${this.stampLocked ? "disabled" : ""}>
          <span class="key-cap">1</span>
          <img src="assets/sprites/stamp_spot_on.png" alt="Scientifically Spot-On Stamp">
          <div class="stamp-btn-text">
            <span class="stamp-btn-title">Scientifically Spot-On</span>
            <span class="stamp-btn-sub">Backed by real astrophysics</span>
          </div>
        </button>

        <button class="stamp-btn creative" data-verdict="creative" ${this.stampLocked ? "disabled" : ""}>
          <span class="key-cap">2</span>
          <img src="assets/sprites/stamp_creative.png" alt="Creative License Stamp">
          <div class="stamp-btn-text">
            <span class="stamp-btn-title">Creative License</span>
            <span class="stamp-btn-sub">Real idea, stylized for drama</span>
          </div>
        </button>

        <button class="stamp-btn broken" data-verdict="broken" ${this.stampLocked ? "disabled" : ""}>
          <span class="key-cap">3</span>
          <img src="assets/sprites/stamp_broken.png" alt="Physics Broken Stamp">
          <div class="stamp-btn-text">
            <span class="stamp-btn-title">Physics Broken</span>
            <span class="stamp-btn-sub">Breaks real-world physics</span>
          </div>
        </button>
      </footer>

      ${this.renderModalHtml()}
    `;
      this.root.querySelector("#btn-glossary")?.addEventListener("click", () => this.openGlossary());
      this.root.querySelector("#btn-mute")?.addEventListener("click", () => {
        this.audio.toggleMute();
        this.render();
      });
      this.root.querySelectorAll(".term-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.term;
          if (id) this.openTermModal(id);
        });
      });
      this.root.querySelectorAll(".stamp-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const verdict = btn.dataset.verdict;
          if (verdict) this.submitStamp(verdict);
        });
      });
      this.bindModalEvents();
    }
    renderModalHtml() {
      if (this.modal.type === "none") return "";
      if (this.modal.type === "tutorial") {
        const steps = [
          {
            scientist: "vega",
            kicker: "ORIENTATION \u2022 STEP 1 OF 3",
            title: "Welcome to the Cosmic Film Board!",
            body: "You are our new Astrophysics Film Consultant! Studio directors have sent us 12 dramatic sci-fi movie scenes. Your job is to check each scene against real space physics.",
            tip: "Read the film storyboard on the left and the evidence dossier on the right before stamping.",
            cta: "Next Step \u2192"
          },
          {
            scientist: "nova",
            kicker: "ORIENTATION \u2022 STEP 2 OF 3",
            title: "Use Your Evidence & Physics Glossary",
            body: "Whenever a new astrophysics term appears\u2014like Gravitational Lensing or Vacuum\u2014a friendly Physics Brief pops up with plain K-12 examples. You can also tap any blue term chip anytime!",
            tip: "As you clear reels, you will unlock upgraded Consultant Instruments like Pressure Sensors and Orbital Scopes.",
            cta: "Next Step \u2192"
          },
          {
            scientist: "vega",
            kicker: "ORIENTATION \u2022 STEP 3 OF 3",
            title: "Choose Your Rubber Stamp!",
            body: "Tap one of the three rubber stamps at the bottom of your desk (or press keys 1, 2, or 3): Green for Scientifically Spot-On, Amber for Creative License, or Red for Physics Broken.",
            tip: "No worries if you miss one\u2014Prof. Nova and I will walk through the real science with you!",
            cta: "Let's Inspect Reel 1!"
          }
        ];
        const s = steps[this.modal.step];
        return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="scientist-row">
              <img class="scientist-portrait" src="${this.scientistPortraitPath(s.scientist)}" alt="Scientist Mentor">
              <div>
                <div class="modal-kicker">${s.kicker}</div>
                <h3 class="modal-title">${s.title}</h3>
                <p class="modal-body">${s.body}</p>
                <div class="analogy-box"><strong>Consultant Tip:</strong> ${s.tip}</div>
              </div>
            </div>
            <div class="modal-actions">
              <button id="btn-tut-skip" class="btn-secondary">Skip Guide</button>
              <button id="btn-tut-next" class="btn-primary">${s.cta}</button>
            </div>
          </div>
        </div>
      `;
      }
      if (this.modal.type === "term_brief") {
        const termId = this.modal.termIds[this.modal.termIndex];
        const term = GLOSSARY_TERMS[termId];
        if (!term) return "";
        const hasMore = this.modal.termIndex + 1 < this.modal.termIds.length;
        return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-kicker">
              ${this.modal.autoTriggered ? "NEW ASTROPHYSICS CONCEPT UNLOCKED" : "FIELD GLOSSARY BRIEF"}
              ${this.modal.termIds.length > 1 ? ` \u2022 ${this.modal.termIndex + 1} / ${this.modal.termIds.length}` : ""}
            </div>
            <h3 class="modal-title">${term.icon} ${term.term}</h3>
            <p class="modal-body">${term.simpleDefinition}</p>
            <div class="analogy-box">
              <strong>Everyday Analogy:</strong> ${term.everydayAnalogy}
            </div>
            <div class="fact-box">
              <strong>Real-World Space Fact:</strong> ${term.realWorldFact}
            </div>
            <div class="modal-actions">
              <button id="btn-term-next" class="btn-primary">
                ${hasMore ? "Next Concept \u2192" : "Got It! Back to Desk"}
              </button>
            </div>
          </div>
        </div>
      `;
      }
      if (this.modal.type === "feedback") {
        const { correct, verdict, points, caseData } = this.modal;
        const meta = VERDICT_META[verdict];
        const correctMeta = VERDICT_META[caseData.correctVerdict];
        const isLast = this.save.currentCaseIndex + 1 >= MOVIE_SCENES.length;
        return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="scientist-row">
              <img class="scientist-portrait" src="${this.scientistPortraitPath(caseData.leadScientist)}" alt="Scientist Feedback">
              <div>
                <div class="modal-kicker">${this.scientistName(caseData.leadScientist)}</div>
                <h3 class="modal-title" style="color:${correct ? "#6ee7b7" : "#fcd34d"}">
                  ${correct ? `\u2713 Great Call! (+${points} pts)` : "Let\u2019s Double-Check the Physics!"}
                </h3>
                <p class="modal-body">
                  ${correct ? caseData.correctFeedback : caseData.gentleCorrection}
                </p>
                <div class="fact-box">
                  <strong>You Stamped:</strong> ${meta.label}
                  ${correct ? "" : `<br><strong>Target Verdict:</strong> ${correctMeta.label}`}
                </div>
                ${correct && caseData.consultantToolUnlock ? `<div class="tool-unlock-banner">
                        <strong>\u2605 NEW CONSULTANT TOOL UNLOCKED: ${caseData.consultantToolUnlock.name}</strong><br>
                        ${caseData.consultantToolUnlock.description}
                      </div>` : ""}
              </div>
            </div>
            <div class="modal-actions">
              ${correct ? `<button id="btn-next-case" class="btn-primary">${isLast ? "Claim Master Diploma! \u2605" : "Next Film Reel \u2192"}</button>` : `<button id="btn-retry-stamp" class="btn-primary">Try Correct Stamp</button>
                     <button id="btn-next-case" class="btn-secondary">${isLast ? "Finish Inspection" : "Continue Anyway \u2192"}</button>`}
            </div>
          </div>
        </div>
      `;
      }
      if (this.modal.type === "glossary") {
        const unlocked = new Set(this.save.unlockedTermIds);
        const items = GLOSSARY_ORDER.filter((id) => unlocked.has(id)).map((id) => GLOSSARY_TERMS[id]);
        return `
        <div class="modal-backdrop">
          <div class="modal-card wide">
            <div class="modal-kicker">K-12 ASTROPHYSICS FIELD HANDBOOK</div>
            <h3 class="modal-title">Unlocked Physics Glossary (${items.length} / ${GLOSSARY_ORDER.length})</h3>
            ${items.length === 0 ? '<p class="modal-body">Inspect film reels to unlock plain-language physics concepts here!</p>' : `<div class="glossary-grid">
                    ${items.map(
          (t) => `
                      <div class="glossary-item">
                        <h4>${t.icon} ${t.term}</h4>
                        <p>${t.simpleDefinition}</p>
                      </div>
                    `
        ).join("")}
                  </div>`}
            <div class="modal-actions">
              <button id="btn-close-modal" class="btn-primary">Close Glossary</button>
            </div>
          </div>
        </div>
      `;
      }
      return "";
    }
    bindModalEvents() {
      this.root.querySelector("#btn-tut-skip")?.addEventListener("click", () => this.skipTutorial());
      this.root.querySelector("#btn-tut-next")?.addEventListener("click", () => this.advanceTutorial());
      this.root.querySelector("#btn-term-next")?.addEventListener("click", () => this.advanceTermBrief());
      this.root.querySelector("#btn-retry-stamp")?.addEventListener("click", () => this.retryCurrentCase());
      this.root.querySelector("#btn-next-case")?.addEventListener("click", () => this.nextCase());
      this.root.querySelector("#btn-close-modal")?.addEventListener("click", () => this.closeModal());
    }
    renderDiplomaScreen() {
      const firstTryCorrect = this.save.results.filter((r) => r.firstTryCorrect).length;
      const accuracy = Math.round(firstTryCorrect / MOVIE_SCENES.length * 100);
      const rank = getConsultantRank(firstTryCorrect);
      this.root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card wide">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
            <div>
              <div class="modal-kicker">ALL 12 FILM REELS INSPECTED</div>
              <h2 class="modal-title" style="margin:0;">Graduation & Space Facts Archive</h2>
            </div>
            <div style="display:flex; gap:8px;">
              <button id="tab-diploma" class="${this.diplomaTab === "diploma" ? "btn-primary" : "btn-secondary"}" style="font-size:14px; padding:8px 14px; min-height:40px;">
                \u{1F3C6} Diploma
              </button>
              <button id="tab-facts" class="${this.diplomaTab === "facts" ? "btn-primary" : "btn-secondary"}" style="font-size:14px; padding:8px 14px; min-height:40px;">
                \u{1F680} 12 Space Facts
              </button>
            </div>
          </div>

          ${this.diplomaTab === "diploma" ? `
                <div class="diploma-paper">
                  <div style="font-family:var(--font-mono); font-size:12px; letter-spacing:0.14em; color:#7c5812;">
                    COSMIC FILM BOARD \u2022 ACADEMY OF ASTROPHYSICS
                  </div>
                  <h2 style="margin:8px 0 4px; font-size:clamp(24px, 4vw, 34px); color:#131c31;">
                    Master Consultant Diploma
                  </h2>
                  <p style="margin:0 0 8px; font-size:15px; color:#334155;">
                    Awarded for completing all 12 sci-fi physics inspections with scientific curiosity and precision.
                  </p>
                  <div class="diploma-seal">\u2605 RANK EARNED: ${rank.toUpperCase()} \u2605</div>
                  <div class="diploma-stats">
                    <div class="diploma-stat">
                      <strong>${this.save.score}</strong>
                      <span>Final Score</span>
                    </div>
                    <div class="diploma-stat">
                      <strong>${accuracy}%</strong>
                      <span>First-Try Accuracy</span>
                    </div>
                    <div class="diploma-stat">
                      <strong>${firstTryCorrect} / 12</strong>
                      <span>Spot-On Grades</span>
                    </div>
                  </div>
                  <p style="margin:6px 0 0; font-size:13.5px; color:#475569;">
                    Signed by <strong>Dr. Vega</strong> & <strong>Prof. Nova</strong> \u2014 Cosmic Film Board Mentors
                  </p>
                </div>
              ` : `
                <div class="facts-summary-list">
                  ${MOVIE_SCENES.map((m) => {
        const vm = VERDICT_META[m.correctVerdict];
        return `
                      <div class="fact-row">
                        <strong>#${m.id} ${m.filmTitle}</strong>
                        <span style="color:${vm.colorHex}; font-weight:700; margin-left:6px;">[${vm.label}]</span><br>
                        ${m.realWorldSummaryFact}
                      </div>
                    `;
      }).join("")}
                </div>
              `}

          <div class="modal-actions">
            <button id="btn-print-diploma" class="btn-secondary">\u{1F5A8} Print / Save</button>
            <button id="btn-play-again" class="btn-primary">Inspect Again</button>
          </div>
        </div>
      </div>
    `;
      this.root.querySelector("#tab-diploma")?.addEventListener("click", () => {
        this.audio.playClick();
        this.diplomaTab = "diploma";
        this.render();
      });
      this.root.querySelector("#tab-facts")?.addEventListener("click", () => {
        this.audio.playClick();
        this.diplomaTab = "facts";
        this.render();
      });
      this.root.querySelector("#btn-print-diploma")?.addEventListener("click", () => {
        this.audio.playClick();
        window.print();
      });
      this.root.querySelector("#btn-play-again")?.addEventListener("click", () => {
        this.startNewOrContinue(true);
      });
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new InspectorAudio();
    void audio.preload();
    const initialSave = await loadInspectorSave();
    const deskScene = new DeskScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0b1120",
      render: {
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        antialias: true
      },
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      scene: [deskScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
        });
      }
    });
    const fxCanvas = document.getElementById("fx-canvas");
    const uiRoot = document.getElementById("ui-root");
    const fx = new StampEffectsOverlay(fxCanvas);
    const ui = new InspectorUI(uiRoot, audio, fx, initialSave, {
      onStampImpact: (verdict) => {
        deskScene.triggerStampImpact(verdict);
      },
      onSaveRequested: (data) => {
        void saveInspectorProgress(data);
      },
      onResetRunRequested: (data) => {
        void clearActiveRun(data);
      }
    });
    bindInspectorAutoSave(() => ui.getSaveSnapshot());
    window.game = {
      get state() {
        return ui.getPublicState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          deskScene.stepSimulation(dt);
          fx.step(dt);
        }
      },
      pause() {
        game.scene.pause("DeskScene");
      },
      resume() {
        game.scene.resume("DeskScene");
      },
      startGame() {
        ui.startNewOrContinue(false);
      },
      skipTutorial() {
        ui.skipTutorial();
      },
      submitStamp(verdict) {
        ui.submitStamp(verdict);
      },
      nextCase() {
        ui.nextCase();
      },
      openGlossary() {
        ui.openGlossary();
      },
      closeModal() {
        ui.closeModal();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXJQazFoby9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvRGVza1NjZW5lLnRzIiwgIi4uL3NyYy9kYXRhL3NjZW5lcy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy91aS9TdGFtcEVmZmVjdHMudHMiLCAiLi4vc3JjL2RhdGEvZ2xvc3NhcnkudHMiLCAiLi4vc3JjL3VpL0luc3BlY3RvclVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IERlc2tTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0Rlc2tTY2VuZSc7XG5pbXBvcnQgeyBJbnNwZWN0b3JBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgYmluZEluc3BlY3RvckF1dG9TYXZlLCBjbGVhckFjdGl2ZVJ1biwgbG9hZEluc3BlY3RvclNhdmUsIHNhdmVJbnNwZWN0b3JQcm9ncmVzcyB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgeyBTdGFtcEVmZmVjdHNPdmVybGF5IH0gZnJvbSAnLi91aS9TdGFtcEVmZmVjdHMnO1xuaW1wb3J0IHsgSW5zcGVjdG9yVUkgfSBmcm9tICcuL3VpL0luc3BlY3RvclVJJztcbmltcG9ydCB7IFZlcmRpY3RUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBJbnNwZWN0b3JBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBpbml0aWFsU2F2ZSA9IGF3YWl0IGxvYWRJbnNwZWN0b3JTYXZlKCk7XG4gIGNvbnN0IGRlc2tTY2VuZSA9IG5ldyBEZXNrU2NlbmUoKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwYjExMjAnLFxuICAgIHJlbmRlcjoge1xuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgIH0sXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgc2NlbmU6IFtkZXNrU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgY29uc3QgZnhDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZngtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gIGNvbnN0IHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290JykgYXMgSFRNTEVsZW1lbnQ7XG4gIGNvbnN0IGZ4ID0gbmV3IFN0YW1wRWZmZWN0c092ZXJsYXkoZnhDYW52YXMpO1xuXG4gIGNvbnN0IHVpID0gbmV3IEluc3BlY3RvclVJKHVpUm9vdCwgYXVkaW8sIGZ4LCBpbml0aWFsU2F2ZSwge1xuICAgIG9uU3RhbXBJbXBhY3Q6ICh2ZXJkaWN0OiBWZXJkaWN0VHlwZSkgPT4ge1xuICAgICAgZGVza1NjZW5lLnRyaWdnZXJTdGFtcEltcGFjdCh2ZXJkaWN0KTtcbiAgICB9LFxuICAgIG9uU2F2ZVJlcXVlc3RlZDogKGRhdGEpID0+IHtcbiAgICAgIHZvaWQgc2F2ZUluc3BlY3RvclByb2dyZXNzKGRhdGEpO1xuICAgIH0sXG4gICAgb25SZXNldFJ1blJlcXVlc3RlZDogKGRhdGEpID0+IHtcbiAgICAgIHZvaWQgY2xlYXJBY3RpdmVSdW4oZGF0YSk7XG4gICAgfSxcbiAgfSk7XG5cbiAgYmluZEluc3BlY3RvckF1dG9TYXZlKCgpID0+IHVpLmdldFNhdmVTbmFwc2hvdCgpKTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gdWkuZ2V0UHVibGljU3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGRlc2tTY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIGZ4LnN0ZXAoZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdEZXNrU2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdEZXNrU2NlbmUnKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIHVpLnN0YXJ0TmV3T3JDb250aW51ZShmYWxzZSk7XG4gICAgfSxcbiAgICBza2lwVHV0b3JpYWwoKSB7XG4gICAgICB1aS5za2lwVHV0b3JpYWwoKTtcbiAgICB9LFxuICAgIHN1Ym1pdFN0YW1wKHZlcmRpY3Q6IFZlcmRpY3RUeXBlKSB7XG4gICAgICB1aS5zdWJtaXRTdGFtcCh2ZXJkaWN0KTtcbiAgICB9LFxuICAgIG5leHRDYXNlKCkge1xuICAgICAgdWkubmV4dENhc2UoKTtcbiAgICB9LFxuICAgIG9wZW5HbG9zc2FyeSgpIHtcbiAgICAgIHVpLm9wZW5HbG9zc2FyeSgpO1xuICAgIH0sXG4gICAgY2xvc2VNb2RhbCgpIHtcbiAgICAgIHVpLmNsb3NlTW9kYWwoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFZlcmRpY3RUeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgVkVSRElDVF9NRVRBIH0gZnJvbSAnLi4vZGF0YS9zY2VuZXMnO1xuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGJhc2VYOiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGRyaWZ0WDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgRGVza1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBkZXNrQmc/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbGFtcEdsb3c/OiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwcml2YXRlIHJlZWxMZWZ0PzogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSByZWVsUmlnaHQ/OiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGR1c3RNb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdEZXNrU2NlbmUnKTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVza19iZycsICdhc3NldHMvYmFja2dyb3VuZHMvZGVza19iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YW1wX3Nwb3Rfb24nLCAnYXNzZXRzL3Nwcml0ZXMvc3RhbXBfc3BvdF9vbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YW1wX2NyZWF0aXZlJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YW1wX2NyZWF0aXZlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3RhbXBfYnJva2VuJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YW1wX2Jyb2tlbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2RyX3ZlZ2EnLCAnYXNzZXRzL3Nwcml0ZXMvZHJfdmVnYS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Byb2Zfbm92YScsICdhc3NldHMvc3ByaXRlcy9wcm9mX25vdmEucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZHVzdE1vdGVzID0gW107XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcblxuICAgIC8vIFdhcm0gY291cnRyb29tIGV2aWRlbmNlIGRlc2sgYmFja2Ryb3BcbiAgICB0aGlzLmRlc2tCZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdkZXNrX2JnJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIFN1YnRsZSBicmFzcyBsYW1wIHdhcm0gZ2xvdyBwdWxzZSBpbiB1cHBlci1yaWdodFxuICAgIHRoaXMubGFtcEdsb3cgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSgwLCAwLCAyNjAsIDB4ZmRlNjhhLCAwLjExKVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBTdWJ0bGUgZGVjb3JhdGl2ZSBjaW5lbWEgZmlsbSByZWVscyBpbiB0aGUgb3V0ZXIgZGVzayBjb3JuZXJzXG4gICAgdGhpcy5yZWVsTGVmdCA9IHRoaXMuY3JlYXRlRmlsbVJlZWxHcmFwaGljKDY0LCAweDI2MzU1NCwgMHhlMGIzNTQpLnNldEFscGhhKDAuMzIpLnNldERlcHRoKDMpO1xuICAgIHRoaXMucmVlbFJpZ2h0ID0gdGhpcy5jcmVhdGVGaWxtUmVlbEdyYXBoaWMoNTIsIDB4MjYzNTU0LCAweGUwYjM1NCkuc2V0QWxwaGEoMC4yOCkuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyBBbWJpZW50IGZsb2F0aW5nIGR1c3QgbW90ZXMgaW4gdGhlIHdhcm0gc3R1ZGlvIGxhbXAgYmVhbVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgY29uc3QgciA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigxLjQsIDMuMik7XG4gICAgICBjb25zdCBjb2wgPSBpICUgMyA9PT0gMCA/IDB4ZmRlNjhhIDogMHhiYWU2ZmQ7XG4gICAgICBjb25zdCBtb3RlID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIHIsIGNvbCwgUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMTgsIDAuNDgpKS5zZXREZXB0aCg0KTtcbiAgICAgIHRoaXMuZHVzdE1vdGVzLnB1c2goe1xuICAgICAgICBzcHJpdGU6IG1vdGUsXG4gICAgICAgIGJhc2VYOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4wNiwgMC45NCksXG4gICAgICAgIGJhc2VZOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4wOCwgMC45MiksXG4gICAgICAgIHNwZWVkOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4zNSwgMC45KSxcbiAgICAgICAgcGhhc2U6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLCBNYXRoLlBJICogMiksXG4gICAgICAgIGRyaWZ0WDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDEwLCAyOCksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgICB0aGlzLmR1c3RNb3RlcyA9IFtdO1xuICAgIH0pO1xuXG4gICAgdGhpcy5nYW1lLmV2ZW50cy5lbWl0KCdkZXNrLXJlYWR5Jyk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUZpbG1SZWVsR3JhcGhpYyhyYWRpdXM6IG51bWJlciwgZmlsbENvbDogbnVtYmVyLCBzdHJva2VDb2w6IG51bWJlcik6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIge1xuICAgIGNvbnN0IGcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGcuZmlsbFN0eWxlKGZpbGxDb2wsIDAuODUpO1xuICAgIGcubGluZVN0eWxlKDMsIHN0cm9rZUNvbCwgMC45KTtcbiAgICBnLmZpbGxDaXJjbGUoMCwgMCwgcmFkaXVzKTtcbiAgICBnLnN0cm9rZUNpcmNsZSgwLCAwLCByYWRpdXMpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKDAsIDAsIHJhZGl1cyAqIDAuMjUpO1xuXG4gICAgY29uc3QgaG9sZXMgPSA2O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgaG9sZXM7IGkrKykge1xuICAgICAgY29uc3QgYSA9IChpIC8gaG9sZXMpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBoeCA9IE1hdGguY29zKGEpICogcmFkaXVzICogMC42O1xuICAgICAgY29uc3QgaHkgPSBNYXRoLnNpbihhKSAqIHJhZGl1cyAqIDAuNjtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MGIxMjIyLCAwLjk1KTtcbiAgICAgIGcuZmlsbENpcmNsZShoeCwgaHksIHJhZGl1cyAqIDAuMTYpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoaHgsIGh5LCByYWRpdXMgKiAwLjE2KTtcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5hZGQuY29udGFpbmVyKDAsIDAsIFtnXSk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmRlc2tCZyAmJiB0aGlzLmRlc2tCZy50ZXh0dXJlKSB7XG4gICAgICBjb25zdCB0ZXhXID0gdGhpcy5kZXNrQmcud2lkdGggfHwgMjA0ODtcbiAgICAgIGNvbnN0IHRleEggPSB0aGlzLmRlc2tCZy5oZWlnaHQgfHwgMTAyNDtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIHRleFcsIGggLyB0ZXhIKSAqIDEuMDM7XG4gICAgICB0aGlzLmRlc2tCZy5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubGFtcEdsb3cpIHtcbiAgICAgIHRoaXMubGFtcEdsb3cuc2V0UG9zaXRpb24odyAqIDAuODYsIGggKiAwLjE0KTtcbiAgICAgIHRoaXMubGFtcEdsb3cuc2V0UmFkaXVzKE1hdGgubWF4KDE4MCwgTWF0aC5taW4odywgaCkgKiAwLjM4KSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucmVlbExlZnQpIHtcbiAgICAgIHRoaXMucmVlbExlZnQuc2V0UG9zaXRpb24odyAqIDAuMDYsIGggKiAwLjg4KTtcbiAgICB9XG4gICAgaWYgKHRoaXMucmVlbFJpZ2h0KSB7XG4gICAgICB0aGlzLnJlZWxSaWdodC5zZXRQb3NpdGlvbih3ICogMC45NCwgaCAqIDAuODYpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU3RhbXBJbXBhY3QodmVyZGljdDogVmVyZGljdFR5cGUpOiB2b2lkIHtcbiAgICAvLyBUYWN0aWxlIGRlc2sgY2FtZXJhIHB1bmNoICsgc3VidGxlIHRpbnQgZmxhc2ggb24gdGhlIGRlc2sgbWF0XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTUwLCAwLjAwNTUpO1xuICAgIGNvbnN0IG1ldGEgPSBWRVJESUNUX01FVEFbdmVyZGljdF07XG4gICAgY29uc3QgcHVsc2UgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSh0aGlzLnNjYWxlLndpZHRoICogMC42MiwgdGhpcy5zY2FsZS5oZWlnaHQgKiAwLjQ4LCA0MCwgbWV0YS5jb2xvckludCwgMC4yOClcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldERlcHRoKDYpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBwdWxzZSxcbiAgICAgIHNjYWxlOiA1LjUsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiAzNjAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiBwdWxzZS5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHRTZWNvbmRzO1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIGlmICh0aGlzLnJlZWxMZWZ0KSB7XG4gICAgICB0aGlzLnJlZWxMZWZ0LnJvdGF0aW9uICs9IGR0U2Vjb25kcyAqIDAuMzU7XG4gICAgfVxuICAgIGlmICh0aGlzLnJlZWxSaWdodCkge1xuICAgICAgdGhpcy5yZWVsUmlnaHQucm90YXRpb24gLT0gZHRTZWNvbmRzICogMC40NTtcbiAgICB9XG4gICAgaWYgKHRoaXMubGFtcEdsb3cpIHtcbiAgICAgIHRoaXMubGFtcEdsb3cuc2V0QWxwaGEoMC4wOSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDEuOCkgKiAwLjAyNSk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuZHVzdE1vdGVzKSB7XG4gICAgICBjb25zdCB0ID0gdGhpcy5zaW1UaW1lICogbS5zcGVlZCArIG0ucGhhc2U7XG4gICAgICBtLnNwcml0ZS5zZXRQb3NpdGlvbihcbiAgICAgICAgbS5iYXNlWCAqIHcgKyBNYXRoLnNpbih0KSAqIG0uZHJpZnRYLFxuICAgICAgICBtLmJhc2VZICogaCArIE1hdGguY29zKHQgKiAwLjgpICogMTRcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSwgNTApIC8gMTAwMDtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IE1vdmllU2NlbmVDYXNlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTU9WSUVfU0NFTkVTOiBNb3ZpZVNjZW5lQ2FzZVtdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgY2FzZUNvZGU6ICdSRUVMLTAxJyxcbiAgICBmaWxtVGl0bGU6IFwiU2luZ3VsYXJpdHkncyBIYWxvXCIsXG4gICAgc2NlbmVUaXRsZTogJ0xlbnNlZCBCbGFjayBIb2xlIEhvcml6b24nLFxuICAgIHJlbGVhc2VUYWc6ICdIQVJEIFNDSS1GSSBFUElDIFx1MjAyMiBTQ0VORSAxNCcsXG4gICAgaW1hZ2VLZXk6ICdzY2VuZV8wMScsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3NjZW5lcy9zY2VuZV8wMS5wbmcnLFxuICAgIHN5bm9wc2lzOlxuICAgICAgJ0FuIGV4cGxvcmVyIHZlc3NlbCBhcHByb2FjaGVzIGEgc3VwZXJtYXNzaXZlIHNwaW5uaW5nIGJsYWNrIGhvbGUuIFRoZSBnbG93aW5nIGdvbGRlbiBhY2NyZXRpb24gZGlzayBhcHBlYXJzIHdyYXBwZWQgYm90aCBhYm92ZSBBTkQgYmVsb3cgdGhlIGRhcmsgc2hhZG93LCBmb3JtaW5nIGEgbHVtaW5vdXMgY29zbWljIGhhbG8uJyxcbiAgICBldmlkZW5jZUNsdWVzOiBbXG4gICAgICAnTGlnaHQgZnJvbSB0aGUgZmFyIHNpZGUgb2YgdGhlIGFjY3JldGlvbiBkaXNrIGJlbmRzIG92ZXIgYW5kIHVuZGVyIHRoZSBibGFjayBob2xlIHZpYSBHcmF2aXRhdGlvbmFsIExlbnNpbmcuJyxcbiAgICAgICdUaGUgcGh5c2ljcyB0ZWFtIHJheS10cmFjZWQgcmVhbCBFaW5zdGVpbiBnZW5lcmFsIHJlbGF0aXZpdHkgZXF1YXRpb25zIHRvIHJlbmRlciB0aGUgaGFsby4nLFxuICAgIF0sXG4gICAgdGVsZW1ldHJ5OiBbXG4gICAgICB7IGxhYmVsOiAnR1JBVklUWSBXRUxMJywgdmFsdWU6ICcxMDBNJywgdW5pdDogJ01cdTI2MDknLCBzdGF0dXM6ICdub3JtYWwnIH0sXG4gICAgICB7IGxhYmVsOiAnTElHSFQgQkVORElORycsIHZhbHVlOiAnVkVSSUZJRUQnLCBzdGF0dXM6ICdub3JtYWwnIH0sXG4gICAgICB7IGxhYmVsOiAnUkFZLVRSQUNFRCcsIHZhbHVlOiAnUkVMQVRJVklUWScsIHN0YXR1czogJ25vcm1hbCcgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnc3BvdF9vbicsXG4gICAgbmV3VGVybUlkczogWydncmF2aXRhdGlvbmFsX2xlbnNpbmcnLCAnYWNjcmV0aW9uX2Rpc2snXSxcbiAgICBhbGxUZXJtSWRzOiBbJ2dyYXZpdGF0aW9uYWxfbGVuc2luZycsICdhY2NyZXRpb25fZGlzayddLFxuICAgIGxlYWRTY2llbnRpc3Q6ICd2ZWdhJyxcbiAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAnU3BvdC1vbiB2ZXJkaWN0ISBFeHRyZW1lIGdyYXZpdHkgY3VydmVzIGxpZ2h0IGZyb20gYmVoaW5kIHRoZSBibGFjayBob2xlIHVwIG92ZXIgdGhlIHRvcCBhbmQgdW5kZXIgdGhlIGJvdHRvbSwgY3JlYXRpbmcgdGhhdCBpY29uaWMgZ2xvd2luZyBoYWxvLicsXG4gICAgZ2VudGxlQ29ycmVjdGlvbjpcbiAgICAgICdUaGF0IGdsb3dpbmcgZG91YmxlLXJpbmcgbG9va3Mgd2lsZCwgcmlnaHQ/IFN1cnByaXNpbmdseSwgaXQgaXMgU2NpZW50aWZpY2FsbHkgU3BvdC1PbiEgRXh0cmVtZSBHcmF2aXRhdGlvbmFsIExlbnNpbmcgYmVuZHMgbGlnaHQgZnJvbSBiZWhpbmQgdGhlIGJsYWNrIGhvbGUgc28gd2Ugc2VlIHRoZSBmYXIgc2lkZSBvZiB0aGUgQWNjcmV0aW9uIERpc2sgYWJvdmUgYW5kIGJlbG93IGl0LicsXG4gICAgcmVhbFdvcmxkU3VtbWFyeUZhY3Q6XG4gICAgICAnQmxhY2sgaG9sZXMgYmVuZCBzcGFjZSBzbyBzdHJvbmdseSB0aGF0IGxpZ2h0IGZyb20gYmVoaW5kIHRoZW0gY3VydmVzIG92ZXIgdGhlIHRvcCBhbmQgYm90dG9tLCBjcmVhdGluZyBhIGdsb3dpbmcgaGFsby4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgY2FzZUNvZGU6ICdSRUVMLTAyJyxcbiAgICBmaWxtVGl0bGU6ICdUaGUgQmVsdHdhcmQgRmxpcCcsXG4gICAgc2NlbmVUaXRsZTogJ01pZHBvaW50IEJyYWtpbmcgQnVybicsXG4gICAgcmVsZWFzZVRhZzogJ09SQklUQUwgVEhSSUxMRVIgXHUyMDIyIFNDRU5FIDA4JyxcbiAgICBpbWFnZUtleTogJ3NjZW5lXzAyJyxcbiAgICBpbWFnZVBhdGg6ICdhc3NldHMvc2NlbmVzL3NjZW5lXzAyLnBuZycsXG4gICAgc3lub3BzaXM6XG4gICAgICAnSGFsZndheSB0byBhbiBvdXRlci1zeXN0ZW0gY29sb255LCB0aGUgY3JldyBzdHJhcHMgaW4gYXMgdGhlaXIgZnJpZ2F0ZSBjdXRzIHRocnVzdCwgZmxpcHMgMTgwIGRlZ3JlZXMgbm9zZS10by10YWlsLCBhbmQgZmlyZXMgaXRzIG1haW4gZnVzaW9uIGRyaXZlIGRpcmVjdGx5IHRvd2FyZCB0aGVpciBkZXN0aW5hdGlvbiB0byBzbG93IGRvd24uJyxcbiAgICBldmlkZW5jZUNsdWVzOiBbXG4gICAgICAnQWNjZWxlcmF0aW5nIGF0IDFnIENvbnN0YW50IFRocnVzdCBmb3IgaGFsZiB0aGUgdHJpcCBnaXZlcyB0aGUgY3JldyBjb21mb3J0YWJsZSBFYXJ0aC1saWtlIGdyYXZpdHkuJyxcbiAgICAgICdXaXRoIHplcm8gYWlyIGRyYWcgaW4gc3BhY2UsIGEgbWlkcG9pbnQgRmxpcC1hbmQtQnVybiBpcyB0aGUgcmVhbCB3YXkgdG8gYnJha2UuJyxcbiAgICBdLFxuICAgIHRlbGVtZXRyeTogW1xuICAgICAgeyBsYWJlbDogJ1RIUlVTVCBBQ0NFTCcsIHZhbHVlOiAnOS44JywgdW5pdDogJ20vc1x1MDBCMiAoMWcpJywgc3RhdHVzOiAnbm9ybWFsJyB9LFxuICAgICAgeyBsYWJlbDogJ01JRFBPSU5UIFRVUk4nLCB2YWx1ZTogJzE4MFx1MDBCMCcsIHN0YXR1czogJ25vcm1hbCcgfSxcbiAgICAgIHsgbGFiZWw6ICdBSVIgRFJBRycsIHZhbHVlOiAnMC4wMCcsIHVuaXQ6ICdOJywgc3RhdHVzOiAnbm9ybWFsJyB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdzcG90X29uJyxcbiAgICBuZXdUZXJtSWRzOiBbJ29uZV9nX3RocnVzdCcsICdmbGlwX2FuZF9idXJuJ10sXG4gICAgYWxsVGVybUlkczogWydvbmVfZ190aHJ1c3QnLCAnZmxpcF9hbmRfYnVybiddLFxuICAgIGxlYWRTY2llbnRpc3Q6ICdub3ZhJyxcbiAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAnQnJpbGxpYW50IGNhbGwhIEluIGZyaWN0aW9ubGVzcyBzcGFjZSwgeW91IGNhbm5vdCBqdXN0IGNvYXN0IHRvIGEgc3RvcFx1MjAxNGZsaXBwaW5nIGhhbGZ3YXkgYW5kIGJyYWtpbmcgYXQgMWcgZ2l2ZXMgeW91IGFydGlmaWNpYWwgZ3Jhdml0eSB0aGUgd2hvbGUgcmlkZSEnLFxuICAgIGdlbnRsZUNvcnJlY3Rpb246XG4gICAgICAnR29vZCBpbnN0aW5jdCB0byBkb3VibGUtY2hlY2shIEZpcmluZyBlbmdpbmVzIHRvd2FyZCB5b3VyIGRlc3RpbmF0aW9uIGxvb2tzIGJhY2t3YXJkIG9uIEVhcnRoLCBidXQgaW4gc3BhY2UgaXQgaXMgU2NpZW50aWZpY2FsbHkgU3BvdC1Pbi4gV2l0aG91dCBhaXIgZHJhZywgRmxpcC1hbmQtQnVybiBkZWNlbGVyYXRpb24gaXMgaG93IHNoaXBzIGJyYWtlIHdoaWxlIGtlZXBpbmcgMWcgVGhydXN0LicsXG4gICAgcmVhbFdvcmxkU3VtbWFyeUZhY3Q6XG4gICAgICAnSW4gZnJpY3Rpb25sZXNzIHNwYWNlLCBzcGFjZWNyYWZ0IGFjY2VsZXJhdGUgaGFsZndheSBhbmQgdGhlbiBmbGlwIDE4MFx1MDBCMCB0byBmaXJlIHRoZWlyIGVuZ2luZXMgZm9yd2FyZCBhcyBicmFrZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIGNhc2VDb2RlOiAnUkVFTC0wMycsXG4gICAgZmlsbVRpdGxlOiAnUmVkIEdhbGUgUHJvdG9jb2wnLFxuICAgIHNjZW5lVGl0bGU6ICdDYXRhc3Ryb3BoaWMgTWFycyBEdXN0IFN0b3JtJyxcbiAgICByZWxlYXNlVGFnOiAnUExBTkVUQVJZIFNVUlZJVkFMIFx1MjAyMiBTQ0VORSAwMycsXG4gICAgaW1hZ2VLZXk6ICdzY2VuZV8wMycsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3NjZW5lcy9zY2VuZV8wMy5wbmcnLFxuICAgIHN5bm9wc2lzOlxuICAgICAgJ0EgaG93bGluZyAxMTAgbXBoIGR1c3Qgc3Rvcm0gc2xhbXMgaW50byBhIE1hcnMgb3V0cG9zdCwgZmxpbmdpbmcgaGVhdnkgbWV0YWwgZGlzaGVzIHRocm91Z2ggdGhlIGFpciBhbmQgdmlvbGVudGx5IHRpbHRpbmcgYSBtdWx0aS10b24gYXNjZW50IHJvY2tldCBuZWFybHkgb250byBpdHMgc2lkZS4nLFxuICAgIGV2aWRlbmNlQ2x1ZXM6IFtcbiAgICAgICdNYXJzIGhhcyBhbiB1bHRyYS10aGluIGF0bW9zcGhlcmVcdTIwMTRsZXNzIHRoYW4gMSUgb2YgRWFydGhcdTIwMTlzIEF0bW9zcGhlcmljIFByZXNzdXJlLicsXG4gICAgICAnRXZlbiBhdCAxMTAgbXBoLCBzbyBmZXcgYWlyIG1vbGVjdWxlcyBoaXQgdGhlIHJvY2tldCB0aGF0IHRoZSB3aW5kIGZlZWxzIGxpa2UgYSBnZW50bGUgMTAgbXBoIEVhcnRoIGJyZWV6ZS4nLFxuICAgIF0sXG4gICAgdGVsZW1ldHJ5OiBbXG4gICAgICB7IGxhYmVsOiAnQUlSIFBSRVNTVVJFJywgdmFsdWU6ICcwLjYnLCB1bml0OiAna1BhICh+MSUpJywgc3RhdHVzOiAnYWxlcnQnIH0sXG4gICAgICB7IGxhYmVsOiAnV0lORCBTUEVFRCcsIHZhbHVlOiAnMTEwJywgdW5pdDogJ21waCcsIHN0YXR1czogJ3dhcm5pbmcnIH0sXG4gICAgICB7IGxhYmVsOiAnQUNUVUFMIEZPUkNFJywgdmFsdWU6ICdHRU5UTEUnLCB1bml0OiAnQlJFRVpFJywgc3RhdHVzOiAnYWxlcnQnIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VmVyZGljdDogJ2Jyb2tlbicsXG4gICAgbmV3VGVybUlkczogWydhdG1vc3BoZXJpY19wcmVzc3VyZSddLFxuICAgIGFsbFRlcm1JZHM6IFsnYXRtb3NwaGVyaWNfcHJlc3N1cmUnXSxcbiAgICBsZWFkU2NpZW50aXN0OiAndmVnYScsXG4gICAgY29ycmVjdEZlZWRiYWNrOlxuICAgICAgJ1BoeXNpY3MgQnJva2VuXHUyMDE0bmFpbGVkIGl0ISBNYXJzIGR1c3Qgc3Rvcm1zIGNhbiBkYXJrZW4gdGhlIHNreSBmb3Igd2Vla3MsIGJ1dCB0aGUgcmF6b3ItdGhpbiBhaXIgc2ltcGx5IGNhbm5vdCBwYWNrIGVub3VnaCBwdW5jaCB0byB0b3BwbGUgYSBoZWF2eSByb2NrZXQuJyxcbiAgICBnZW50bGVDb3JyZWN0aW9uOlxuICAgICAgJ0dyZWF0IGV5ZSBmb3IgZHJhbWEhIFdoaWxlIE1hcnMgcmVhbGx5IGRvZXMgaGF2ZSBwbGFuZXQtd2lkZSBkdXN0IHN0b3JtcywgdGhpcyBzY2VuZSBpcyBQaHlzaWNzIEJyb2tlbjogTWFycyBBdG1vc3BoZXJpYyBQcmVzc3VyZSBpcyB1bmRlciAxJSBvZiBFYXJ0aFx1MjAxOXMsIHNvIGEgMTEwIG1waCBNYXJ0aWFuIGdhbGUgZmVlbHMgbGlrZSBhIGxpZ2h0IGJyZWV6ZSBhbmQgY291bGQgbmV2ZXIgdGlwIGEgcm9ja2V0LicsXG4gICAgcmVhbFdvcmxkU3VtbWFyeUZhY3Q6XG4gICAgICAnTWFycyBhaXIgaXMgfjEwMFx1MDBENyB0aGlubmVyIHRoYW4gRWFydGhcdTIwMTlzLCBzbyBldmVuIGZpZXJjZSBNYXJ0aWFuIGR1c3Qgc3Rvcm1zIGZlZWwgbGlrZSBhIHNvZnQgYnJlZXplIGFuZCBjYW5ub3Qga25vY2sgb3ZlciByb2NrZXRzLicsXG4gICAgY29uc3VsdGFudFRvb2xVbmxvY2s6IHtcbiAgICAgIG5hbWU6ICdWYWN1dW0gJiBQcmVzc3VyZSBTZW5zb3InLFxuICAgICAgZGVzY3JpcHRpb246ICdOb3cgY2FsaWJyYXRlZCBvbiB5b3VyIGRlc2shIFdhdGNoIHRoZSBrUGEgcHJlc3N1cmUgJiBzb3VuZC1tZWRpdW0gZ2F1Z2VzIG9uIHVwY29taW5nIGNhc2VzLicsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIGNhc2VDb2RlOiAnUkVFTC0wNCcsXG4gICAgZmlsbVRpdGxlOiAnU3RhcmxpZ2h0IEFybWFkYTogVmFjdXVtIFZvbGxleScsXG4gICAgc2NlbmVUaXRsZTogJ1JvYXJpbmcgRGVlcC1TcGFjZSBCcm9hZHNpZGUnLFxuICAgIHJlbGVhc2VUYWc6ICdHQUxBQ1RJQyBPUEVSQSBcdTIwMjIgU0NFTkUgMjInLFxuICAgIGltYWdlS2V5OiAnc2NlbmVfMDQnLFxuICAgIGltYWdlUGF0aDogJ2Fzc2V0cy9zY2VuZXMvc2NlbmVfMDQucG5nJyxcbiAgICBzeW5vcHNpczpcbiAgICAgICdTdGFyZmlnaHRlcnMgc2NyZWFtIHBhc3QgdGhlIGNhbWVyYSB3aXRoIGRlYWZlbmluZyBlbmdpbmUgcm9hcnMgd2hpbGUgbmVvbiBsYXNlciBib2x0cyBnbyBcIlBFVy1QRVchXCIgYW5kIGFuIGV4cGxvZGluZyBjcnVpc2VyIHNoYWtlcyB0aGUgc3RhcnMgd2l0aCBhIHRodW5kZXJvdXMgYm9vbS4nLFxuICAgIGV2aWRlbmNlQ2x1ZXM6IFtcbiAgICAgICdEZWVwIHNwYWNlIGlzIGEgbmVhci1wZXJmZWN0IFZhY3V1bSB3aXRoIHZpcnR1YWxseSBubyBhaXIgbW9sZWN1bGVzLicsXG4gICAgICAnU291bmQgV2F2ZXMgcmVxdWlyZSBhIHBoeXNpY2FsIG1lZGl1bSAobGlrZSBhaXIgb3IgbWV0YWwpIHRvIHRyYXZlbFx1MjAxNHNvIHNwYWNlIGJhdHRsZXMgYXJlIGRlYWQgc2lsZW50IG91dHNpZGUgdGhlIGh1bGwuJyxcbiAgICBdLFxuICAgIHRlbGVtZXRyeTogW1xuICAgICAgeyBsYWJlbDogJ1BSRVNTVVJFJywgdmFsdWU6ICcwLjAwMCcsIHVuaXQ6ICdrUGEnLCBzdGF0dXM6ICdhbGVydCcgfSxcbiAgICAgIHsgbGFiZWw6ICdTT1VORCBNRURJVU0nLCB2YWx1ZTogJ05PTkUnLCBzdGF0dXM6ICdhbGVydCcgfSxcbiAgICAgIHsgbGFiZWw6ICdBVURJTyBMRVZFTCcsIHZhbHVlOiAnMTIwJywgdW5pdDogJ2RCIChFUlJPUiknLCBzdGF0dXM6ICdhbGVydCcgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnYnJva2VuJyxcbiAgICBuZXdUZXJtSWRzOiBbJ3ZhY3V1bScsICdzb3VuZF93YXZlcyddLFxuICAgIGFsbFRlcm1JZHM6IFsndmFjdXVtJywgJ3NvdW5kX3dhdmVzJ10sXG4gICAgbGVhZFNjaWVudGlzdDogJ25vdmEnLFxuICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICdTdGFtcCBvZiB0cnV0aCEgTG91ZCBsYXNlciBwZXdzIGFuZCBib29taW5nIGV4cGxvc2lvbnMgaW4gZW1wdHkgc3BhY2UgZGVmaW5pdGVseSBicmVhayBwaHlzaWNzXHUyMDE0ZXZlbiB0aG91Z2ggdGhleSBzdXJlIHNvdW5kIGV4Y2l0aW5nIGluIGEgdGhlYXRlciEnLFxuICAgIGdlbnRsZUNvcnJlY3Rpb246XG4gICAgICAnSXQgaXMgZWFzeSB0byBnZXQgc3dlcHQgdXAgaW4gYXdlc29tZSBtb3ZpZSBzb3VuZCBkZXNpZ24hIFNjaWVudGlmaWNhbGx5LCB0aGlzIG9uZSBpcyBQaHlzaWNzIEJyb2tlbjogU291bmQgV2F2ZXMgbmVlZCBtb2xlY3VsZXMgdG8gdmlicmF0ZSwgc28gdGhlIFZhY3V1bSBvZiBTcGFjZSBtYWtlcyBvdXRzaWRlIGV4cGxvc2lvbnMgY29tcGxldGVseSBzaWxlbnQuJyxcbiAgICByZWFsV29ybGRTdW1tYXJ5RmFjdDpcbiAgICAgICdCZWNhdXNlIG91dGVyIHNwYWNlIGlzIGEgdmFjdXVtIHdpdGggbm8gYWlyIHRvIGNhcnJ5IHNvdW5kIHdhdmVzLCBleHBsb3Npb25zIGFuZCBmbHlieXMgb3V0c2lkZSBhIHNwYWNlY3JhZnQgYXJlIGNvbXBsZXRlbHkgc2lsZW50LicsXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBjYXNlQ29kZTogJ1JFRUwtMDUnLFxuICAgIGZpbG1UaXRsZTogJ1plcm8tRyBUZXRoZXInLFxuICAgIHNjZW5lVGl0bGU6ICdUb29sYm94IFJlY29pbCBSZXNjdWUnLFxuICAgIHJlbGVhc2VUYWc6ICdPUkJJVEFMIERSQU1BIFx1MjAyMiBTQ0VORSAxMScsXG4gICAgaW1hZ2VLZXk6ICdzY2VuZV8wNScsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3NjZW5lcy9zY2VuZV8wNS5wbmcnLFxuICAgIHN5bm9wc2lzOlxuICAgICAgJ1N0cmFuZGVkIGEgZmV3IG1ldGVycyBmcm9tIHRoZSBhaXJsb2NrIHdpdGggYW4gZW1wdHkgamV0cGFjaywgYW4gYXN0cm9uYXV0IGh1cmxzIGEgaGVhdnkgbWV0YWwgdG9vbGJveCBkaXJlY3RseSBhd2F5IGZyb20gdGhlIHN0YXRpb25cdTIwMTRnbGlkaW5nIHNtb290aGx5IGJhY2t3YXJkIHRvd2FyZCB0aGUgaGF0Y2guJyxcbiAgICBldmlkZW5jZUNsdWVzOiBbXG4gICAgICAnQ29uc2VydmF0aW9uIG9mIE1vbWVudHVtIGd1YXJhbnRlZXMgZXZlcnkgcHVzaCBjcmVhdGVzIGFuIGVxdWFsIGFuZCBvcHBvc2l0ZSByZWFjdGlvbi4nLFxuICAgICAgJ1Rocm93aW5nIG1hc3Mgb25lIHdheSBzZW5kcyB0aGUgYXN0cm9uYXV0IGRyaWZ0aW5nIGluIHRoZSBleGFjdCBvcHBvc2l0ZSBkaXJlY3Rpb24uJyxcbiAgICBdLFxuICAgIHRlbGVtZXRyeTogW1xuICAgICAgeyBsYWJlbDogJ0dSQVZJVFknLCB2YWx1ZTogJzAuMDAnLCB1bml0OiAnZyAoRlJFRUZBTEwpJywgc3RhdHVzOiAnbm9ybWFsJyB9LFxuICAgICAgeyBsYWJlbDogJ0FDVElPTi9SRUFDVElPTicsIHZhbHVlOiAnRVFVQUwnLCBzdGF0dXM6ICdub3JtYWwnIH0sXG4gICAgICB7IGxhYmVsOiAnTkVUIE1PTUVOVFVNJywgdmFsdWU6ICdDT05TRVJWRUQnLCBzdGF0dXM6ICdub3JtYWwnIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VmVyZGljdDogJ3Nwb3Rfb24nLFxuICAgIG5ld1Rlcm1JZHM6IFsnY29uc2VydmF0aW9uX21vbWVudHVtJ10sXG4gICAgYWxsVGVybUlkczogWydjb25zZXJ2YXRpb25fbW9tZW50dW0nLCAndmFjdXVtJ10sXG4gICAgbGVhZFNjaWVudGlzdDogJ3ZlZ2EnLFxuICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICdFeGFjdCBwaHlzaWNzISBOZXd0b25cdTIwMTlzIFRoaXJkIExhdyBzYXZlcyB0aGUgZGF5XHUyMDE0dGhyb3dpbmcgdGhhdCBoZWF2eSB0b29sYm94IGF3YXkgZ2l2ZXMgdGhlIGFzdHJvbmF1dCBvcHBvc2l0ZSBtb21lbnR1bSByaWdodCBiYWNrIHRvIHRoZSBoYXRjaC4nLFxuICAgIGdlbnRsZUNvcnJlY3Rpb246XG4gICAgICAnTmljZSB0cnlcdTIwMTR0aGlzIHJlc2N1ZSBhY3R1YWxseSB3b3JrcyBpbiByZWFsIGxpZmUhIEl0IGlzIFNjaWVudGlmaWNhbGx5IFNwb3QtT24gdGhhbmtzIHRvIENvbnNlcnZhdGlvbiBvZiBNb21lbnR1bTogcHVzaGluZyB0aGUgdG9vbGJveCBvbmUgd2F5IHB1c2hlcyB0aGUgYXN0cm9uYXV0IGluIHRoZSBleGFjdCBvcHBvc2l0ZSBkaXJlY3Rpb24uJyxcbiAgICByZWFsV29ybGRTdW1tYXJ5RmFjdDpcbiAgICAgICdJbiBtaWNyb2dyYXZpdHksIHRocm93aW5nIGFuIG9iamVjdCBhd2F5IGZyb20geW91IHB1c2hlcyB5b3UgaW4gdGhlIGV4YWN0IG9wcG9zaXRlIGRpcmVjdGlvbiAoTmV3dG9uXHUyMDE5cyBUaGlyZCBMYXcpLicsXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICBjYXNlQ29kZTogJ1JFRUwtMDYnLFxuICAgIGZpbG1UaXRsZTogJ0h5cGVyLUZyZWV6ZSBBaXJsb2NrJyxcbiAgICBzY2VuZVRpdGxlOiAnT25lLVNlY29uZCBGbGFzaCBGcmVlemUnLFxuICAgIHJlbGVhc2VUYWc6ICdERUVQLVNQQUNFIFNVU1BFTlNFIFx1MjAyMiBTQ0VORSAxNycsXG4gICAgaW1hZ2VLZXk6ICdzY2VuZV8wNicsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3NjZW5lcy9zY2VuZV8wNi5wbmcnLFxuICAgIHN5bm9wc2lzOlxuICAgICAgJ1doZW4gYW4gYWlybG9jayBoYXRjaCBwb3BzIG9wZW4gdG8gZGVlcCBzcGFjZSwgamFnZ2VkIGJsdWUgaWNpY2xlcyBpbnN0YW50bHkgZW5jYXNlIGEgZmxvYXRpbmcgd3JlbmNoIGFuZCBmcmVlemUgdGhlIGVudGlyZSB2aWV3cG9ydCBzb2xpZCBpbiBsZXNzIHRoYW4gYSBzaW5nbGUgc2Vjb25kLicsXG4gICAgZXZpZGVuY2VDbHVlczogW1xuICAgICAgJ1NwYWNlIGlzIGNvbGQsIGJ1dCBhIFZhY3V1bSBoYXMgbm8gZnJlZXppbmcgYWlyIG9yIHdhdGVyIHRvIGNvbmR1Y3QgaGVhdCBhd2F5IHF1aWNrbHkuJyxcbiAgICAgICdPYmplY3RzIGluIHNwYWNlIGNvb2wgdmVyeSBzbG93bHkgdmlhIFJhZGlhdGl2ZSBDb29saW5nXHUyMDE0bGlrZSBzb3VwIGluc2lkZSBhIHZhY3V1bSB0aGVybW9zIScsXG4gICAgXSxcbiAgICB0ZWxlbWV0cnk6IFtcbiAgICAgIHsgbGFiZWw6ICdIRUFUIExPU1MgTU9ERScsIHZhbHVlOiAnUkFESUFUSU9OJywgc3RhdHVzOiAnd2FybmluZycgfSxcbiAgICAgIHsgbGFiZWw6ICdDT09MSU5HIFJBVEUnLCB2YWx1ZTogJ1NMT1cnLCB1bml0OiAnTUlOVVRFUysnLCBzdGF0dXM6ICdhbGVydCcgfSxcbiAgICAgIHsgbGFiZWw6ICdJTlNUQU5UIElDRScsIHZhbHVlOiAnSU1QT1NTSUJMRScsIHN0YXR1czogJ2FsZXJ0JyB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdicm9rZW4nLFxuICAgIG5ld1Rlcm1JZHM6IFsncmFkaWF0aXZlX2Nvb2xpbmcnXSxcbiAgICBhbGxUZXJtSWRzOiBbJ3JhZGlhdGl2ZV9jb29saW5nJywgJ3ZhY3V1bSddLFxuICAgIGxlYWRTY2llbnRpc3Q6ICdub3ZhJyxcbiAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAnR3JlYXQgY2F0Y2ghIFNwYWNlIGFjdHMgbGlrZSBhIGdpYW50IHZhY3V1bSB0aGVybW9zXHUyMDE0eW91IHdvdWxkIG5vdCBmbGFzaC1mcmVlemUgaW50byBhbiBpbnN0YW50IHBvcHNpY2xlIGluIG9uZSBzZWNvbmQhJyxcbiAgICBnZW50bGVDb3JyZWN0aW9uOlxuICAgICAgJ1NwYWNlIGhhcyBhIGNoaWxseSByZXB1dGF0aW9uLCBzbyB0aGlzIG15dGggZm9vbHMgbG90cyBvZiBwZW9wbGUhIEl0IGlzIGFjdHVhbGx5IFBoeXNpY3MgQnJva2VuOiB3aXRob3V0IGNvbGQgYWlyIHRvdWNoaW5nIHlvdSwgUmFkaWF0aXZlIENvb2xpbmcgdGFrZXMgbWFueSBtaW51dGVzXHUyMDE0YSBWYWN1dW0gaW5zdWxhdGVzIGhlYXQgcmF0aGVyIHRoYW4gZmxhc2gtZnJlZXppbmcuJyxcbiAgICByZWFsV29ybGRTdW1tYXJ5RmFjdDpcbiAgICAgICdTcGFjZSBpcyBhIHZhY3V1bSBpbnN1bGF0b3JcdTIwMTRvYmplY3RzIGxvc2UgaGVhdCBzbG93bHkgYnkgaW5mcmFyZWQgcmFkaWF0aW9uIHJhdGhlciB0aGFuIGZsYXNoLWZyZWV6aW5nIGluIGEgc2Vjb25kLicsXG4gICAgY29uc3VsdGFudFRvb2xVbmxvY2s6IHtcbiAgICAgIG5hbWU6ICdPcmJpdGFsIFZlY3RvciBUZWxlbWV0cnknLFxuICAgICAgZGVzY3JpcHRpb246ICdWZWN0b3Igc3BlZWQgJiBnLWZvcmNlIHRyYWNraW5nIHVubG9ja2VkISBVc2UgaXQgdG8gaW5zcGVjdCBncmF2aXR5IGFzc2lzdHMgYW5kIHNwaW5uaW5nIHN0YXRpb25zLicsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiA3LFxuICAgIGNhc2VDb2RlOiAnUkVFTC0wNycsXG4gICAgZmlsbVRpdGxlOiAnT3JiaXRhbCBTbGluZ3Nob3QnLFxuICAgIHNjZW5lVGl0bGU6ICdHYXMgR2lhbnQgR3Jhdml0eSBCb29zdCcsXG4gICAgcmVsZWFzZVRhZzogJ0VYUExPUkFUSU9OIENIUk9OSUNMRSBcdTIwMjIgU0NFTkUgMTknLFxuICAgIGltYWdlS2V5OiAnc2NlbmVfMDcnLFxuICAgIGltYWdlUGF0aDogJ2Fzc2V0cy9zY2VuZXMvc2NlbmVfMDcucG5nJyxcbiAgICBzeW5vcHNpczpcbiAgICAgICdMb3cgb24gZnVlbCwgdGhlIG1pc3Npb24gbmF2aWdhdG9yIHBsb3RzIGEgdGlnaHQgY3VydmVkIHBhc3MgYmVoaW5kIGEgbWFzc2l2ZSBtb3ZpbmcgZ2FzIGdpYW50LiBXaXRob3V0IGZpcmluZyBpdHMgdGhydXN0ZXJzLCB0aGUgcHJvYmUgd2hpcHMgYXJvdW5kIGFuZCBleGl0cyBtdWNoIGZhc3RlciB0b3dhcmQgdGhlIG91dGVyIHJpbS4nLFxuICAgIGV2aWRlbmNlQ2x1ZXM6IFtcbiAgICAgICdBIEdyYXZpdHkgQXNzaXN0IGJvcnJvd3MgYSB0aW55IGJpdCBvZiB0aGUgcGxhbmV0XHUyMDE5cyBvd24gb3JiaXRhbCBtb21lbnR1bSBhcm91bmQgdGhlIFN1bi4nLFxuICAgICAgJ1JlYWwgbWlzc2lvbnMgbGlrZSBWb3lhZ2VyIGFuZCBDYXNzaW5pIHVzZWQgdGhpcyBleGFjdCBtYW5ldXZlciB0byBleHBsb3JlIHRoZSBvdXRlciBwbGFuZXRzLicsXG4gICAgXSxcbiAgICB0ZWxlbWV0cnk6IFtcbiAgICAgIHsgbGFiZWw6ICdGVUVMIFVTRUQnLCB2YWx1ZTogJzAuMCcsIHVuaXQ6ICdrZycsIHN0YXR1czogJ25vcm1hbCcgfSxcbiAgICAgIHsgbGFiZWw6ICdERUxUQS1WIEdBSU4nLCB2YWx1ZTogJys4LjQnLCB1bml0OiAna20vcycsIHN0YXR1czogJ25vcm1hbCcgfSxcbiAgICAgIHsgbGFiZWw6ICdPUkJJVEFMIEFSQycsIHZhbHVlOiAnSFlQRVJCT0xJQycsIHN0YXR1czogJ25vcm1hbCcgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnc3BvdF9vbicsXG4gICAgbmV3VGVybUlkczogWydncmF2aXR5X2Fzc2lzdCddLFxuICAgIGFsbFRlcm1JZHM6IFsnZ3Jhdml0eV9hc3Npc3QnLCAnY29uc2VydmF0aW9uX21vbWVudHVtJ10sXG4gICAgbGVhZFNjaWVudGlzdDogJ3ZlZ2EnLFxuICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICdTcG90LW9uIG5hdmlnYXRpb24hIFJlYWwgc3BhY2UgYWdlbmNpZXMgdXNlIHBsYW5ldGFyeSBncmF2aXR5IGFzc2lzdHMgYWxsIHRoZSB0aW1lIHRvIGdhaW4gaHVnZSBzcGVlZCBib29zdHMgZm9yIGZyZWUuJyxcbiAgICBnZW50bGVDb3JyZWN0aW9uOlxuICAgICAgJ0dldHRpbmcgc3BlZWQgd2l0aG91dCBidXJuaW5nIGZ1ZWwgc291bmRzIGxpa2UgbWFnaWMsIGRvZXNuXHUyMDE5dCBpdD8gWWV0IGl0IGlzIFNjaWVudGlmaWNhbGx5IFNwb3QtT24hIEEgR3Jhdml0eSBBc3Npc3Qgc3RlYWxzIGEgbWljcm9zY29waWMgc2xpY2Ugb2YgdGhlIG1vdmluZyBwbGFuZXRcdTIwMTlzIG9yYml0YWwgZW5lcmd5IHRvIHNsaW5nc2hvdCB0aGUgc2hpcCBmYXN0ZXIuJyxcbiAgICByZWFsV29ybGRTdW1tYXJ5RmFjdDpcbiAgICAgICdTcGFjZWNyYWZ0IHJlYWxseSBkbyBzbGluZ3Nob3QgYXJvdW5kIG1vdmluZyBwbGFuZXRzIHVzaW5nIGdyYXZpdHkgYXNzaXN0cyB0byBnYWluIGh1Z2Ugc3BlZWQgYm9vc3RzIHdpdGhvdXQgc3BlbmRpbmcgZnVlbC4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDgsXG4gICAgY2FzZUNvZGU6ICdSRUVMLTA4JyxcbiAgICBmaWxtVGl0bGU6ICdBcnRpZmljaWFsIFNwaW4tUmluZycsXG4gICAgc2NlbmVUaXRsZTogJ0NlbnRyaWZ1Z2UgSGFiaXRhdGlvbiBEZWNrJyxcbiAgICByZWxlYXNlVGFnOiAnT1JCSVRBTCBGVVRVUkUgXHUyMDIyIFNDRU5FIDA1JyxcbiAgICBpbWFnZUtleTogJ3NjZW5lXzA4JyxcbiAgICBpbWFnZVBhdGg6ICdhc3NldHMvc2NlbmVzL3NjZW5lXzA4LnBuZycsXG4gICAgc3lub3BzaXM6XG4gICAgICAnQSBzbGVlayB3aGVlbC1zaGFwZWQgc3BhY2Ugc3RhdGlvbiByb3RhdGVzIHN0ZWFkaWx5IGluIEVhcnRoIG9yYml0LiBJbnNpZGUgdGhlIG91dGVyIHJpbmcsIGFzdHJvbmF1dHMgam9nIHNtb290aGx5IGFsb25nIHRoZSBjdXJ2ZWQgZmxvb3Igd2l0aCB3YXRlciBwb3VyaW5nIHN0cmFpZ2h0IGludG8gY3Vwcy4nLFxuICAgIGV2aWRlbmNlQ2x1ZXM6IFtcbiAgICAgICdSb3RhdGluZyBhIGxhcmdlIHJpbmcgY3JlYXRlcyBTaW11bGF0ZWQgU3BpbiBHcmF2aXR5LCBwcmVzc2luZyBldmVyeXRoaW5nIGdlbnRseSB0b3dhcmQgdGhlIG91dGVyIGZsb29yLicsXG4gICAgICAnQSB3aWRlIHJhZGl1cyBrZWVwcyByb3RhdGlvbiBzbW9vdGggc28gYXN0cm9uYXV0cyBkbyBub3QgZmVlbCBkaXp6eS4nLFxuICAgIF0sXG4gICAgdGVsZW1ldHJ5OiBbXG4gICAgICB7IGxhYmVsOiAnUklORyBSQURJVVMnLCB2YWx1ZTogJzExMicsIHVuaXQ6ICdtZXRlcnMnLCBzdGF0dXM6ICdub3JtYWwnIH0sXG4gICAgICB7IGxhYmVsOiAnU1BJTiBSQVRFJywgdmFsdWU6ICcyLjgnLCB1bml0OiAnUlBNJywgc3RhdHVzOiAnbm9ybWFsJyB9LFxuICAgICAgeyBsYWJlbDogJ1JJTSBHUkFWSVRZJywgdmFsdWU6ICcwLjk4JywgdW5pdDogJ2cnLCBzdGF0dXM6ICdub3JtYWwnIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VmVyZGljdDogJ3Nwb3Rfb24nLFxuICAgIG5ld1Rlcm1JZHM6IFsnY2VudHJpZnVnYWxfZ3Jhdml0eSddLFxuICAgIGFsbFRlcm1JZHM6IFsnY2VudHJpZnVnYWxfZ3Jhdml0eScsICdvbmVfZ190aHJ1c3QnXSxcbiAgICBsZWFkU2NpZW50aXN0OiAnbm92YScsXG4gICAgY29ycmVjdEZlZWRiYWNrOlxuICAgICAgJ1NjaWVudGlmaWNhbGx5IFNwb3QtT24hIFNwaW5uaW5nIGEgbGFyZ2UgcmluZyBzdGF0aW9uIGlzIG9uZSBvZiB0aGUgbW9zdCByZWFsaXN0aWMgd2F5cyBlbmdpbmVlcnMgcGxhbiB0byBnaXZlIGZ1dHVyZSBhc3Ryb25hdXRzIGdyYXZpdHkuJyxcbiAgICBnZW50bGVDb3JyZWN0aW9uOlxuICAgICAgJ1dhbGthYmxlIGN1cnZlZCBmbG9vcnMgbG9vayBmdXR1cmlzdGljLCBidXQgdGhpcyBkZXNpZ24gaXMgU2NpZW50aWZpY2FsbHkgU3BvdC1PbiEgU2ltdWxhdGVkIFNwaW4gR3Jhdml0eSBwdXNoZXMgYXN0cm9uYXV0cyBnZW50bHkgYWdhaW5zdCB0aGUgb3V0ZXIgcmltIGp1c3QgbGlrZSB3YXRlciBzdGF5aW5nIGluc2lkZSBhIHNwdW4gYnVja2V0LicsXG4gICAgcmVhbFdvcmxkU3VtbWFyeUZhY3Q6XG4gICAgICAnU3Bpbm5pbmcgYSB3aWRlIHJpbmctc2hhcGVkIHNwYWNlIHN0YXRpb24gY3JlYXRlcyByZWFsaXN0aWMgYXJ0aWZpY2lhbCBncmF2aXR5IGFsb25nIGl0cyBvdXRlciByaW0uJyxcbiAgfSxcbiAge1xuICAgIGlkOiA5LFxuICAgIGNhc2VDb2RlOiAnUkVFTC0wOScsXG4gICAgZmlsbVRpdGxlOiAnQXN0ZXJvaWQgRmllbGQgU2xhbG9tJyxcbiAgICBzY2VuZVRpdGxlOiAnQnVtcGVyLXRvLUJ1bXBlciBCb3VsZGVyIERvZGdlJyxcbiAgICByZWxlYXNlVGFnOiAnQURWRU5UVVJFIFNFUklBTCBcdTIwMjIgU0NFTkUgMTUnLFxuICAgIGltYWdlS2V5OiAnc2NlbmVfMDknLFxuICAgIGltYWdlUGF0aDogJ2Fzc2V0cy9zY2VuZXMvc2NlbmVfMDkucG5nJyxcbiAgICBzeW5vcHNpczpcbiAgICAgICdBbiBhY2UgcGlsb3Qgd2VhdmVzIGZ1cmlvdXNseSBiZXR3ZWVuIGh1bmRyZWRzIG9mIGdpYW50IHR1bWJsaW5nIGFzdGVyb2lkcyBwYWNrZWQgb25seSBhIGZldyBzaGlwLWxlbmd0aHMgYXBhcnQgaW5zaWRlIGEgc29sYXIgc3lzdGVtXHUyMDE5cyBtYWluIGFzdGVyb2lkIGJlbHQuJyxcbiAgICBldmlkZW5jZUNsdWVzOiBbXG4gICAgICAnUmVhbCBhc3Rlcm9pZCBiZWx0cyBleGlzdCBhbmQgaGF2ZSByb2NreSBib3VsZGVycywgc28gdGhlIHNldHRpbmcgaXMgaW5zcGlyZWQgYnkgcmVhbCBhc3Ryb25vbXkuJyxcbiAgICAgICdIb3dldmVyLCByZWFsIEFzdGVyb2lkIEJlbHQgRGVuc2l0eSBpcyB0aW55XHUyMDE0cm9ja3MgYXJlIHR5cGljYWxseSBodW5kcmVkcyBvZiB0aG91c2FuZHMgb2YgbWlsZXMgYXBhcnQsIHBhY2tlZCB0aWdodGx5IGhlcmUganVzdCBmb3IgdGhyaWxsaW5nIGNpbmVtYSBhY3Rpb24hJyxcbiAgICBdLFxuICAgIHRlbGVtZXRyeTogW1xuICAgICAgeyBsYWJlbDogJ1JFQUwgU1BBQ0lORycsIHZhbHVlOiAnNjAwLDAwMCcsIHVuaXQ6ICdrbSBhdmcnLCBzdGF0dXM6ICd3YXJuaW5nJyB9LFxuICAgICAgeyBsYWJlbDogJ01PVklFIFNQQUNJTkcnLCB2YWx1ZTogJzQ1JywgdW5pdDogJ21ldGVycycsIHN0YXR1czogJ3dhcm5pbmcnIH0sXG4gICAgICB7IGxhYmVsOiAnVkVSRElDVCBOT1RFJywgdmFsdWU6ICdEUkFNQVRJWkVEJywgc3RhdHVzOiAnd2FybmluZycgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnY3JlYXRpdmUnLFxuICAgIG5ld1Rlcm1JZHM6IFsnYXN0ZXJvaWRfZGVuc2l0eSddLFxuICAgIGFsbFRlcm1JZHM6IFsnYXN0ZXJvaWRfZGVuc2l0eSddLFxuICAgIGxlYWRTY2llbnRpc3Q6ICd2ZWdhJyxcbiAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAnQ3JlYXRpdmUgTGljZW5zZVx1MjAxNGdyZWF0IG51YW5jZSEgQXN0ZXJvaWQgYmVsdHMgYXJlIHJlYWwsIGJ1dCBmaWxtbWFrZXJzIHBhY2sgdGhlIHJvY2tzIGNsb3NlIHRvZ2V0aGVyIHNvIHRoZSBjaGFzZSBzY2VuZSBpcyBleGNpdGluZyBpbnN0ZWFkIG9mIGVtcHR5LicsXG4gICAgZ2VudGxlQ29ycmVjdGlvbjpcbiAgICAgICdDbG9zZSBvbmUhIFRoaXMgZWFybnMgQ3JlYXRpdmUgTGljZW5zZTogYXN0ZXJvaWQgYmVsdHMgYXJlIGNvbXBsZXRlbHkgcmVhbCwgc28gaXQgaXMgbm90IHRvdGFsbHkgaW52ZW50ZWRcdTIwMTRmaWxtbWFrZXJzIGp1c3Qgc2hyaW5rIHRoZSBodWdlIGVtcHR5IGRpc3RhbmNlcyAoQXN0ZXJvaWQgQmVsdCBEZW5zaXR5KSB0byBtYWtlIGEgdGhyaWxsaW5nIG9ic3RhY2xlIGNvdXJzZS4nLFxuICAgIHJlYWxXb3JsZFN1bW1hcnlGYWN0OlxuICAgICAgJ1JlYWwgYXN0ZXJvaWRzIGluIG91ciBBc3Rlcm9pZCBCZWx0IGFyZSBzcGFjZWQgaHVuZHJlZHMgb2YgdGhvdXNhbmRzIG9mIGtpbG9tZXRlcnMgYXBhcnRcdTIwMTRzcGFjZWNyYWZ0IGZseSB0aHJvdWdoIHNhZmVseSB3aXRob3V0IGRvZGdpbmcuJyxcbiAgICBjb25zdWx0YW50VG9vbFVubG9jazoge1xuICAgICAgbmFtZTogJ1NlbmlvciBSZWxhdGl2aXN0aWMgU3BlY3Ryb21ldGVyJyxcbiAgICAgIGRlc2NyaXB0aW9uOiAnRmluYWwgY29uc3VsdGFudCByYW5rIGluc3RydW1lbnQgYWN0aXZlISBJbnNwZWN0IGhpZ2gtc3BlZWQgb3B0aWNhbCBzaGlmdHMgYW5kIHZhY3V1bSB0aHJ1c3RlciBwbHVtZXMuJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDEwLFxuICAgIGNhc2VDb2RlOiAnUkVFTC0xMCcsXG4gICAgZmlsbVRpdGxlOiAnV2FycC1XaW5kb3cgU3RhcnMnLFxuICAgIHNjZW5lVGl0bGU6ICdTdHJlYWtpbmcgU3RhcmxpZ2h0IEp1bXAnLFxuICAgIHJlbGVhc2VUYWc6ICdJTlRFUlNURUxMQVIgVk9ZQUdFIFx1MjAyMiBTQ0VORSAxMicsXG4gICAgaW1hZ2VLZXk6ICdzY2VuZV8xMCcsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3NjZW5lcy9zY2VuZV8xMC5wbmcnLFxuICAgIHN5bm9wc2lzOlxuICAgICAgJ0FzIHRoZSBzdGFyc2hpcCBlbmdhZ2VzIGl0cyBoeXBlci12ZWxvY2l0eSBkcml2ZSwgZXZlcnkgcGlucG9pbnQgc3RhciBvdXRzaWRlIHRoZSBjb2NrcGl0IHdpbmRvdyBzdHJldGNoZXMgaW50byBkcmFtYXRpYyBicmlnaHQgd2hpdGUgcmFpbi1zdHJlYWtzIHJ1c2hpbmcgcGFzdCB0aGUgZ2xhc3MuJyxcbiAgICBldmlkZW5jZUNsdWVzOiBbXG4gICAgICAnTmVhciBsaWdodCBzcGVlZCwgUmVsYXRpdmlzdGljIEFiZXJyYXRpb24gd291bGQgYWN0dWFsbHkgY29tcHJlc3Mgc3RhcnMgYWhlYWQgaW50byBhIGJyaWdodCBibHVlLXNoaWZ0ZWQgaGFsbyByYXRoZXIgdGhhbiB3aGl0ZSByYWluLWxpbmVzLicsXG4gICAgICAnU3RyZWFraW5nIHN0YXJsaW5lcyBhcmUgYSBjbGFzc2ljIHZpc3VhbCBzaG9ydGhhbmQgZmlsbW1ha2VycyB1c2UgdG8gY29tbXVuaWNhdGUgdGhyaWxsaW5nIHNwZWVkIGF0IGEgZ2xhbmNlLicsXG4gICAgXSxcbiAgICB0ZWxlbWV0cnk6IFtcbiAgICAgIHsgbGFiZWw6ICdTSElQIFNQRUVEJywgdmFsdWU6ICcwLjkyJywgdW5pdDogJ2MnLCBzdGF0dXM6ICd3YXJuaW5nJyB9LFxuICAgICAgeyBsYWJlbDogJ1JFQUwgT1BUSUNTJywgdmFsdWU6ICdCTFVFLVNISUZUJywgc3RhdHVzOiAnd2FybmluZycgfSxcbiAgICAgIHsgbGFiZWw6ICdWSVNVQUwgU1RZTEUnLCB2YWx1ZTogJ1NIT1JUSEFORCcsIHN0YXR1czogJ3dhcm5pbmcnIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VmVyZGljdDogJ2NyZWF0aXZlJyxcbiAgICBuZXdUZXJtSWRzOiBbJ3JlbGF0aXZpc3RpY19hYmVycmF0aW9uJ10sXG4gICAgYWxsVGVybUlkczogWydyZWxhdGl2aXN0aWNfYWJlcnJhdGlvbiddLFxuICAgIGxlYWRTY2llbnRpc3Q6ICdub3ZhJyxcbiAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAnU3BvdC1vbiBDcmVhdGl2ZSBMaWNlbnNlISBSZWFsIG5lYXItbGlnaHQtc3BlZWQgdHJhdmVsIHNoaWZ0cyBzdGFybGlnaHQgZm9yd2FyZCBpbnRvIGEgZ2xvd2luZyB0dW5uZWwsIHNvIHN0cmVha2luZyBzdGFycyBhcmUgZnVuIGFydGlzdGljIHNob3J0aGFuZC4nLFxuICAgIGdlbnRsZUNvcnJlY3Rpb246XG4gICAgICAnVGhhdCBpY29uaWMgc3Rhci1zdHJlYWsgZWZmZWN0IGVhcm5zIENyZWF0aXZlIExpY2Vuc2UhIFJlYWwgUmVsYXRpdmlzdGljIEFiZXJyYXRpb24gYnVuY2hlcyBzdGFycyBmb3J3YXJkIGFuZCBzaGlmdHMgdGhlaXIgY29sb3JzLCBzbyBmaWxtbWFrZXJzIHN0eWxpemUgdGhlbSBhcyBzcGVlZC1zdHJlYWtzIHNvIHZpZXdlcnMgaW1tZWRpYXRlbHkgZmVlbCB0aGUganVtcC4nLFxuICAgIHJlYWxXb3JsZFN1bW1hcnlGYWN0OlxuICAgICAgJ1RyYXZlbGluZyBuZWFyIGxpZ2h0IHNwZWVkIHdvdWxkIGJ1bmNoIHN0YXJzIGZvcndhcmQgYW5kIHNoaWZ0IHRoZWlyIGNvbG9yIGJsdWUgcmF0aGVyIHRoYW4gdHVybmluZyB0aGVtIGludG8gd2hpdGUgc3RyZWFrcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDExLFxuICAgIGNhc2VDb2RlOiAnUkVFTC0xMScsXG4gICAgZmlsbVRpdGxlOiAnU291bmRsZXNzIERvY2tpbmcnLFxuICAgIHNjZW5lVGl0bGU6ICdTaWxlbnQgT3JiaXRhbCBMYXRjaCcsXG4gICAgcmVsZWFzZVRhZzogJ01JU1NJT04gRE9DVU1FTlRBUlkgXHUyMDIyIFNDRU5FIDIwJyxcbiAgICBpbWFnZUtleTogJ3NjZW5lXzExJyxcbiAgICBpbWFnZVBhdGg6ICdhc3NldHMvc2NlbmVzL3NjZW5lXzExLnBuZycsXG4gICAgc3lub3BzaXM6XG4gICAgICAnT3V0c2lkZSB0aGUgc3RhdGlvbiwgY29sZC1nYXMgdGhydXN0ZXJzIHB1ZmYgc2lsZW50bHkgYWdhaW5zdCB0aGUgc3RhcnMgYXMgdHdvIG1vZHVsZXMgZ2xpZGUgdG9nZXRoZXIuIFRoZSBzb3VuZHRyYWNrIGN1dHMgdG8gY29tcGxldGUgZXh0ZXJuYWwgc2lsZW5jZVx1MjAxNHdlIG9ubHkgaGVhciB0aGUgYXN0cm9uYXV0XHUyMDE5cyBzdGVhZHkgYnJlYXRoaW5nIGFuZCByYWRpbyBjb21tcyBpbnNpZGUgdGhlIGhlbG1ldC4nLFxuICAgIGV2aWRlbmNlQ2x1ZXM6IFtcbiAgICAgICdJbiB0aGUgVmFjdXVtIG9mIFNwYWNlLCBleHRlcm5hbCB0aHJ1c3RlcnMgbWFrZSB6ZXJvIGF1ZGlibGUgc291bmQuJyxcbiAgICAgICdJbnNpZGUgdGhlIHByZXNzdXJpemVkIGhlbG1ldCBhbmQgY2FiaW4sIGFpciBjYXJyaWVzIGJyZWF0aGluZyBhbmQgcmFkaW8gdm9pY2VzIGNsZWFybHkhJyxcbiAgICBdLFxuICAgIHRlbGVtZXRyeTogW1xuICAgICAgeyBsYWJlbDogJ0VYVEVSSU9SIEFVRElPJywgdmFsdWU6ICcwLjAnLCB1bml0OiAnZEIgKFNJTEVOVCknLCBzdGF0dXM6ICdub3JtYWwnIH0sXG4gICAgICB7IGxhYmVsOiAnU1VJVCBDQUJJTicsIHZhbHVlOiAnMTAxJywgdW5pdDogJ2tQYSBBSVInLCBzdGF0dXM6ICdub3JtYWwnIH0sXG4gICAgICB7IGxhYmVsOiAnUkVBTElTTScsIHZhbHVlOiAnVEVYVEJPT0snLCBzdGF0dXM6ICdub3JtYWwnIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VmVyZGljdDogJ3Nwb3Rfb24nLFxuICAgIG5ld1Rlcm1JZHM6IFtdLFxuICAgIGFsbFRlcm1JZHM6IFsndmFjdXVtJywgJ3NvdW5kX3dhdmVzJ10sXG4gICAgbGVhZFNjaWVudGlzdDogJ3ZlZ2EnLFxuICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICdTY2llbnRpZmljYWxseSBTcG90LU9uISBDdXR0aW5nIGV4dGVybmFsIHNvdW5kIHdoaWxlIGtlZXBpbmcgaW50ZXJpb3IgaGVsbWV0IGJyZWF0aGluZyBhbmQgY29tbXMgaXMgdGV4dGJvb2sgc3BhY2UgcGh5c2ljc1x1MjAxNGFuZCBidWlsZHMgYXdlc29tZSB0ZW5zaW9uIScsXG4gICAgZ2VudGxlQ29ycmVjdGlvbjpcbiAgICAgICdOb3RpY2UgaG93IHF1aWV0IHRoZSBvdXRzaWRlIHZpZXcgaXM/IFRoYXQgbWFrZXMgdGhpcyBzY2VuZSBTY2llbnRpZmljYWxseSBTcG90LU9uISBUaGVyZSBpcyBubyBhaXIgaW4gdGhlIFZhY3V1bSBvZiBTcGFjZSBmb3IgU291bmQgV2F2ZXMsIHNvIHlvdSBvbmx5IGhlYXIgc291bmRzIGluc2lkZSB0aGUgcHJlc3N1cml6ZWQgc3VpdCBvciBjYWJpbi4nLFxuICAgIHJlYWxXb3JsZFN1bW1hcnlGYWN0OlxuICAgICAgJ1JlYWwgb3JiaXRhbCBkb2NraW5ncyBhcmUgZWVyaWx5IHNpbGVudCBvdXRzaWRlIHRoZSBodWxsOyBhc3Ryb25hdXRzIG9ubHkgaGVhciB0aGVpciBvd24gYnJlYXRoaW5nLCByYWRpbyBjb21tcywgYW5kIGh1bGwgdmlicmF0aW9ucy4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDEyLFxuICAgIGNhc2VDb2RlOiAnUkVFTC0xMicsXG4gICAgZmlsbVRpdGxlOiAnRmxhbWUtSmV0IFRocnVzdGVycycsXG4gICAgc2NlbmVUaXRsZTogJ0ZpZXJ5IFZhY3V1bSBFeGhhdXN0IFBsdW1lJyxcbiAgICByZWxlYXNlVGFnOiAnTFVOQVIgQ0FSR08gUlVOIFx1MjAyMiBTQ0VORSAyNCcsXG4gICAgaW1hZ2VLZXk6ICdzY2VuZV8xMicsXG4gICAgaW1hZ2VQYXRoOiAnYXNzZXRzL3NjZW5lcy9zY2VuZV8xMi5wbmcnLFxuICAgIHN5bm9wc2lzOlxuICAgICAgJ0EgY2FyZ28gbGFuZGVyIGZpcmVzIGl0cyBjaGVtaWNhbCByb2NrZXQgZW5naW5lcyBpbiBkZWVwIHNwYWNlLCBwcm9kdWNpbmcgYSB2aXZpZCBicmlnaHQtb3JhbmdlIG5hcnJvdyBmbGFtZSBqZXQgd2l0aCBzd2lybGluZyBjaW5lbWF0aWMgc21va2Ugd2lzcHMgdHJhaWxpbmcgYmVoaW5kIHRoZSBub3p6bGUuJyxcbiAgICBldmlkZW5jZUNsdWVzOiBbXG4gICAgICAnUmVhbCBjaGVtaWNhbCByb2NrZXRzIGNhcnJ5IHRoZWlyIG93biBveGlkaXplciwgc28gdGhleSBETyBidXJuIGFuZCBnbG93IGluIHZhY3V1bSEnLFxuICAgICAgJ0hvd2V2ZXIsIHdpdGhvdXQgb3V0c2lkZSBhaXIsIFJvY2tldCBFeGhhdXN0IGluIFZhY3V1bSBmYW5zIG91dCBpbnRvIGEgd2lkZSwgZmFpbnQgdHJhbnNsdWNlbnQgY29uZVx1MjAxNHRoaWNrIG5hcnJvdyBzbW9reSBmbGFtZXMgYXJlIHN0eWxpemVkIGZvciBkcmFtYXRpYyBsb29rLicsXG4gICAgXSxcbiAgICB0ZWxlbWV0cnk6IFtcbiAgICAgIHsgbGFiZWw6ICdPWElESVpFUicsIHZhbHVlOiAnT05CT0FSRCcsIHN0YXR1czogJ25vcm1hbCcgfSxcbiAgICAgIHsgbGFiZWw6ICdQTFVNRSBTSEFQRScsIHZhbHVlOiAnU1RZTElaRUQnLCBzdGF0dXM6ICd3YXJuaW5nJyB9LFxuICAgICAgeyBsYWJlbDogJ1JFQUwgVkFDVVVNJywgdmFsdWU6ICdXSURFIENPTkUnLCBzdGF0dXM6ICd3YXJuaW5nJyB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdjcmVhdGl2ZScsXG4gICAgbmV3VGVybUlkczogWydyb2NrZXRfZXhoYXVzdCddLFxuICAgIGFsbFRlcm1JZHM6IFsncm9ja2V0X2V4aGF1c3QnLCAndmFjdXVtJ10sXG4gICAgbGVhZFNjaWVudGlzdDogJ25vdmEnLFxuICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICdNYXN0ZXJmdWwgZmluYWwgdmVyZGljdCEgUmVhbCByb2NrZXRzIHRydWx5IGRvIGdsb3cgaW4gc3BhY2UgdXNpbmcgb25ib2FyZCBveGlkaXplclx1MjAxNGZpbG1tYWtlcnMganVzdCBhZGQgZXh0cmEgYnJpZ2h0IG5hcnJvdyBmbGFtZXMgc28geW91IGNhbiBjbGVhcmx5IHNlZSB0aGUgdGhydXN0LicsXG4gICAgZ2VudGxlQ29ycmVjdGlvbjpcbiAgICAgICdUcmlja3kgZmluYWxlISBUaGlzIG9uZSBpcyBDcmVhdGl2ZSBMaWNlbnNlOiByb2NrZXRzIHJlYWxseSBETyBmaXJlIGFuZCBnbG93IGluIHNwYWNlIGJlY2F1c2UgdGhleSBjYXJyeSBvbmJvYXJkIG94eWdlbiwgYnV0IHJlYWwgUm9ja2V0IEV4aGF1c3QgaW4gVmFjdXVtIGZhbnMgb3V0IGludG8gYSB3aWRlIGZhaW50IG1pc3QgcmF0aGVyIHRoYW4gYSBuYXJyb3cgc21va3kgdG9yY2guJyxcbiAgICByZWFsV29ybGRTdW1tYXJ5RmFjdDpcbiAgICAgICdDaGVtaWNhbCByb2NrZXRzIHJlYWxseSBkbyBidXJuIGluIHNwYWNlIHVzaW5nIG9uYm9hcmQgb3hpZGl6ZXIsIHRob3VnaCB2YWN1dW0gbWFrZXMgdGhlaXIgZXhoYXVzdCBmYW4gb3V0IGludG8gYSB3aWRlIGdsb3dpbmcgY29uZS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFZFUkRJQ1RfTUVUQTogUmVjb3JkPFxuICAnc3BvdF9vbicgfCAnY3JlYXRpdmUnIHwgJ2Jyb2tlbicsXG4gIHtcbiAgICBsYWJlbDogc3RyaW5nO1xuICAgIHNob3J0TGFiZWw6IHN0cmluZztcbiAgICBzdGFtcFRleHQ6IHN0cmluZztcbiAgICBjb2xvckhleDogc3RyaW5nO1xuICAgIGNvbG9ySW50OiBudW1iZXI7XG4gICAgdGFnbGluZTogc3RyaW5nO1xuICAgIGtleUhpbnQ6IHN0cmluZztcbiAgfVxuPiA9IHtcbiAgc3BvdF9vbjoge1xuICAgIGxhYmVsOiAnU2NpZW50aWZpY2FsbHkgU3BvdC1PbicsXG4gICAgc2hvcnRMYWJlbDogJ1Nwb3QtT24nLFxuICAgIHN0YW1wVGV4dDogJ1NDSUVOVElGSUNBTExZXFxuU1BPVC1PTicsXG4gICAgY29sb3JIZXg6ICcjMTBiOTgxJyxcbiAgICBjb2xvckludDogMHgxMGI5ODEsXG4gICAgdGFnbGluZTogJ0JhY2tlZCBieSByZWFsIGFzdHJvcGh5c2ljcyEnLFxuICAgIGtleUhpbnQ6ICcxJyxcbiAgfSxcbiAgY3JlYXRpdmU6IHtcbiAgICBsYWJlbDogJ0NyZWF0aXZlIExpY2Vuc2UnLFxuICAgIHNob3J0TGFiZWw6ICdDcmVhdGl2ZSBMaWNlbnNlJyxcbiAgICBzdGFtcFRleHQ6ICdDUkVBVElWRVxcbkxJQ0VOU0UnLFxuICAgIGNvbG9ySGV4OiAnI2Y1OWUwYicsXG4gICAgY29sb3JJbnQ6IDB4ZjU5ZTBiLFxuICAgIHRhZ2xpbmU6ICdSb290ZWQgaW4gc2NpZW5jZSwgc3R5bGl6ZWQgZm9yIGRyYW1hJyxcbiAgICBrZXlIaW50OiAnMicsXG4gIH0sXG4gIGJyb2tlbjoge1xuICAgIGxhYmVsOiAnUGh5c2ljcyBCcm9rZW4nLFxuICAgIHNob3J0TGFiZWw6ICdQaHlzaWNzIEJyb2tlbicsXG4gICAgc3RhbXBUZXh0OiAnUEhZU0lDU1xcbkJST0tFTicsXG4gICAgY29sb3JIZXg6ICcjZWY0NDQ0JyxcbiAgICBjb2xvckludDogMHhlZjQ0NDQsXG4gICAgdGFnbGluZTogJ0NvbnRyYWRpY3RzIHJlYWwtd29ybGQgcGh5c2ljcyEnLFxuICAgIGtleUhpbnQ6ICczJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRDb25zdWx0YW50UmFuayhjb3JyZWN0Q291bnQ6IG51bWJlcik6IHN0cmluZyB7XG4gIGlmIChjb3JyZWN0Q291bnQgPj0gMTEpIHJldHVybiAnTWFzdGVyIEZpbG0gQ29uc3VsdGFudCc7XG4gIGlmIChjb3JyZWN0Q291bnQgPj0gOSkgcmV0dXJuICdMZWFkIEFzdHJvcGh5c2ljaXN0JztcbiAgaWYgKGNvcnJlY3RDb3VudCA+PSA2KSByZXR1cm4gJ09yYml0YWwgQWR2aXNvcic7XG4gIGlmIChjb3JyZWN0Q291bnQgPj0gMykgcmV0dXJuICdMYWIgQW5hbHlzdCc7XG4gIHJldHVybiAnSnVuaW9yIEludGVybic7XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIEluc3BlY3RvckF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjb3NtaWNfaW5zcGVjdG9yX211dGVkX3YxJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21faW5zcGVjdG9yLm1wMycsXG4gICAgICBzdGFtcDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhbXBfdGh1ZC53YXYnLFxuICAgICAgcGFwZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3BhcGVyX3NsaWRlLndhdicsXG4gICAgICBjb3JyZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9jb3JyZWN0LndhdicsXG4gICAgICBudWRnZTogJ2Fzc2V0cy9hdWRpby9zZnhfZ2VudGxlX251ZGdlLndhdicsXG4gICAgICBwb3B1cDogJ2Fzc2V0cy9hdWRpby9zZnhfcG9wdXAud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgZmFuZmFyZTogJ2Fzc2V0cy9hdWRpby9zZnhfZmFuZmFyZS53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVN0YW1wKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdGFtcCcsIHsgdm9sdW1lOiAwLjksIGppdHRlcjogMC4wNSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UGFwZXIoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BhcGVyJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wNiB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29ycmVjdCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY29ycmVjdCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheU51ZGdlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdudWRnZScsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQb3B1cCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncG9wdXAnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlGYW5mYXJlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdmYW5mYXJlJywgeyB2b2x1bWU6IDAuNzggfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCBkZWxldGVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNBVkVfS0VZID0gJ2Nvc21pY19pbnNwZWN0b3Jfc2F2ZV92MSc7XG5leHBvcnQgY29uc3QgSElHSF9TQ09SRV9LRVkgPSAnY29zbWljX2luc3BlY3Rvcl9iZXN0X3YxJztcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGJlc3RTY29yZTogMCxcbiAgYmVzdEFjY3VyYWN5OiAwLFxuICBjb21wbGV0ZWRSdW5zOiAwLFxuICB1bmxvY2tlZFRlcm1JZHM6IFtdLFxuICBjdXJyZW50Q2FzZUluZGV4OiAwLFxuICByZXN1bHRzOiBbXSxcbiAgc2NvcmU6IDAsXG4gIHR1dG9yaWFsU2VlbjogZmFsc2UsXG59O1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZEluc3BlY3RvclNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4gfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGNvbnN0IGJlc3QgPSBhd2FpdCBsb2FkU3RhdGU8eyBiZXN0U2NvcmU/OiBudW1iZXI7IGJlc3RBY2N1cmFjeT86IG51bWJlcjsgY29tcGxldGVkUnVucz86IG51bWJlciB9IHwgbnVsbD4oXG4gICAgSElHSF9TQ09SRV9LRVksXG4gICAgbnVsbFxuICApO1xuXG4gIGNvbnN0IG1lcmdlZDogU2F2ZURhdGEgPSB7XG4gICAgLi4uREVGQVVMVF9TQVZFLFxuICAgIC4uLihyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcgPyByYXcgOiB7fSksXG4gICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUoYmVzdD8uYmVzdFNjb3JlKVxuICAgICAgPyBNYXRoLm1heChOdW1iZXIoYmVzdD8uYmVzdFNjb3JlKSwgTnVtYmVyLmlzRmluaXRlKHJhdz8uYmVzdFNjb3JlKSA/IE51bWJlcihyYXc/LmJlc3RTY29yZSkgOiAwKVxuICAgICAgOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5iZXN0U2NvcmUpXG4gICAgICAgID8gTnVtYmVyKHJhdz8uYmVzdFNjb3JlKVxuICAgICAgICA6IDAsXG4gICAgYmVzdEFjY3VyYWN5OiBOdW1iZXIuaXNGaW5pdGUoYmVzdD8uYmVzdEFjY3VyYWN5KVxuICAgICAgPyBNYXRoLm1heChOdW1iZXIoYmVzdD8uYmVzdEFjY3VyYWN5KSwgTnVtYmVyLmlzRmluaXRlKHJhdz8uYmVzdEFjY3VyYWN5KSA/IE51bWJlcihyYXc/LmJlc3RBY2N1cmFjeSkgOiAwKVxuICAgICAgOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5iZXN0QWNjdXJhY3kpXG4gICAgICAgID8gTnVtYmVyKHJhdz8uYmVzdEFjY3VyYWN5KVxuICAgICAgICA6IDAsXG4gICAgY29tcGxldGVkUnVuczogTnVtYmVyLmlzRmluaXRlKGJlc3Q/LmNvbXBsZXRlZFJ1bnMpXG4gICAgICA/IE51bWJlcihiZXN0Py5jb21wbGV0ZWRSdW5zKVxuICAgICAgOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5jb21wbGV0ZWRSdW5zKVxuICAgICAgICA/IE51bWJlcihyYXc/LmNvbXBsZXRlZFJ1bnMpXG4gICAgICAgIDogMCxcbiAgICBjdXJyZW50Q2FzZUluZGV4OiBOdW1iZXIuaXNGaW5pdGUocmF3Py5jdXJyZW50Q2FzZUluZGV4KVxuICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbigxMSwgTWF0aC5mbG9vcihOdW1iZXIocmF3Py5jdXJyZW50Q2FzZUluZGV4KSkpKVxuICAgICAgOiAwLFxuICAgIHNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5zY29yZSkgPyBNYXRoLm1heCgwLCBNYXRoLmZsb29yKE51bWJlcihyYXc/LnNjb3JlKSkpIDogMCxcbiAgICB1bmxvY2tlZFRlcm1JZHM6IEFycmF5LmlzQXJyYXkocmF3Py51bmxvY2tlZFRlcm1JZHMpID8gcmF3LnVubG9ja2VkVGVybUlkcy5maWx0ZXIoKHgpID0+IHR5cGVvZiB4ID09PSAnc3RyaW5nJykgOiBbXSxcbiAgICByZXN1bHRzOiBBcnJheS5pc0FycmF5KHJhdz8ucmVzdWx0cykgPyByYXcucmVzdWx0cyA6IFtdLFxuICAgIHR1dG9yaWFsU2VlbjogQm9vbGVhbihyYXc/LnR1dG9yaWFsU2VlbiksXG4gIH07XG5cbiAgcmV0dXJuIG1lcmdlZDtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVJbnNwZWN0b3JQcm9ncmVzcyhkYXRhOiBTYXZlRGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBzYXZlU3RhdGUoU0FWRV9LRVksIGRhdGEpO1xuICBhd2FpdCBzYXZlU3RhdGUoSElHSF9TQ09SRV9LRVksIHtcbiAgICBiZXN0U2NvcmU6IGRhdGEuYmVzdFNjb3JlLFxuICAgIGJlc3RBY2N1cmFjeTogZGF0YS5iZXN0QWNjdXJhY3ksXG4gICAgY29tcGxldGVkUnVuczogZGF0YS5jb21wbGV0ZWRSdW5zLFxuICB9KTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGNsZWFyQWN0aXZlUnVuKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IGRlbGV0ZVN0YXRlKFNBVkVfS0VZKTtcbiAgYXdhaXQgc2F2ZVN0YXRlKEhJR0hfU0NPUkVfS0VZLCB7XG4gICAgYmVzdFNjb3JlOiBkYXRhLmJlc3RTY29yZSxcbiAgICBiZXN0QWNjdXJhY3k6IGRhdGEuYmVzdEFjY3VyYWN5LFxuICAgIGNvbXBsZXRlZFJ1bnM6IGRhdGEuY29tcGxldGVkUnVucyxcbiAgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kSW5zcGVjdG9yQXV0b1NhdmUoZ2V0U25hcHNob3Q6ICgpID0+IFNhdmVEYXRhKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+IHtcbiAgICAgIGNvbnN0IHNuYXAgPSBnZXRTbmFwc2hvdCgpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgW1NBVkVfS0VZXTogc25hcCxcbiAgICAgICAgW0hJR0hfU0NPUkVfS0VZXToge1xuICAgICAgICAgIGJlc3RTY29yZTogc25hcC5iZXN0U2NvcmUsXG4gICAgICAgICAgYmVzdEFjY3VyYWN5OiBzbmFwLmJlc3RBY2N1cmFjeSxcbiAgICAgICAgICBjb21wbGV0ZWRSdW5zOiBzbmFwLmNvbXBsZXRlZFJ1bnMsXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9XG4gICk7XG59XG4iLCAiaW1wb3J0IHsgVmVyZGljdFR5cGUgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBWRVJESUNUX01FVEEgfSBmcm9tICcuLi9kYXRhL3NjZW5lcyc7XG5cbmludGVyZmFjZSBJbmtEcm9wIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFN0YW1wRmx5IHtcbiAgaW1nOiBIVE1MSW1hZ2VFbGVtZW50O1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcHJvZ3Jlc3M6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFN0YW1wRWZmZWN0c092ZXJsYXkge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgZHJvcHM6IElua0Ryb3BbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZVN0YW1wOiBTdGFtcEZseSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN0YW1wSW1hZ2VzOiBQYXJ0aWFsPFJlY29yZDxWZXJkaWN0VHlwZSwgSFRNTEltYWdlRWxlbWVudD4+ID0ge307XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RUcyA9IDA7XG4gIHByaXZhdGUgcmVzaXplQm91bmQ6ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIEZYIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLnByZWxvYWRTdGFtcEltYWdlKCdzcG90X29uJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YW1wX3Nwb3Rfb24ucG5nJyk7XG4gICAgdGhpcy5wcmVsb2FkU3RhbXBJbWFnZSgnY3JlYXRpdmUnLCAnYXNzZXRzL3Nwcml0ZXMvc3RhbXBfY3JlYXRpdmUucG5nJyk7XG4gICAgdGhpcy5wcmVsb2FkU3RhbXBJbWFnZSgnYnJva2VuJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YW1wX2Jyb2tlbi5wbmcnKTtcblxuICAgIHRoaXMucmVzaXplQm91bmQgPSAoKSA9PiB0aGlzLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUJvdW5kKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICAgIHRoaXMubG9vcChwZXJmb3JtYW5jZS5ub3coKSk7XG4gIH1cblxuICBwcml2YXRlIHByZWxvYWRTdGFtcEltYWdlKHZlcmRpY3Q6IFZlcmRpY3RUeXBlLCBzcmM6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgIGltZy5zcmMgPSBzcmM7XG4gICAgdGhpcy5zdGFtcEltYWdlc1t2ZXJkaWN0XSA9IGltZztcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHdpbmRvdy5pbm5lcldpZHRoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHdpbmRvdy5pbm5lckhlaWdodCAqIGRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU3RhbXBCdXJzdCh2ZXJkaWN0OiBWZXJkaWN0VHlwZSwgdGFyZ2V0WDogbnVtYmVyLCB0YXJnZXRZOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjb2xvciA9IFZFUkRJQ1RfTUVUQVt2ZXJkaWN0XS5jb2xvckhleDtcbiAgICBjb25zdCBpbWcgPSB0aGlzLnN0YW1wSW1hZ2VzW3ZlcmRpY3RdO1xuICAgIGlmIChpbWcgJiYgaW1nLmNvbXBsZXRlKSB7XG4gICAgICB0aGlzLmFjdGl2ZVN0YW1wID0ge1xuICAgICAgICBpbWcsXG4gICAgICAgIHg6IHRhcmdldFgsXG4gICAgICAgIHk6IHRhcmdldFksXG4gICAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgICBkdXJhdGlvbjogMC4zNCxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgLy8gVmlicmFudCBpbmsgc3BsYXR0ZXIgZHJvcGxldHMgcmFkaWF0aW5nIG91dHdhcmRcbiAgICBjb25zdCBjb3VudCA9IDM0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zMjtcbiAgICAgIGNvbnN0IHNwZWVkID0gMTMwICsgTWF0aC5yYW5kb20oKSAqIDI5MDtcbiAgICAgIHRoaXMuZHJvcHMucHVzaCh7XG4gICAgICAgIHg6IHRhcmdldFggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyNixcbiAgICAgICAgeTogdGFyZ2V0WSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE2LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDM1LFxuICAgICAgICByYWRpdXM6IDIuNSArIE1hdGgucmFuZG9tKCkgKiA2LjUsXG4gICAgICAgIGFscGhhOiAwLjk1LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjM4LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIHRoaXMuY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFVwZGF0ZSAmIHJlbmRlciBpbmsgZHJvcGxldHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5kcm9wcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZCA9IHRoaXMuZHJvcHNbaV07XG4gICAgICBkLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAoZC5saWZlID49IGQubWF4TGlmZSkge1xuICAgICAgICB0aGlzLmRyb3BzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBkLnggKz0gZC52eCAqIGR0O1xuICAgICAgZC55ICs9IGQudnkgKiBkdDtcbiAgICAgIGQudnggKj0gMC45MjtcbiAgICAgIGQudnkgPSBkLnZ5ICogMC45MiArIDI0MCAqIGR0O1xuICAgICAgY29uc3QgdCA9IGQubGlmZSAvIGQubWF4TGlmZTtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgKDEgLSB0KSAqIGQuYWxwaGEpO1xuXG4gICAgICB0aGlzLmN0eC5zYXZlKCk7XG4gICAgICB0aGlzLmN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgdGhpcy5jdHguZmlsbFN0eWxlID0gZC5jb2xvcjtcbiAgICAgIHRoaXMuY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5jdHguYXJjKGQueCwgZC55LCBkLnJhZGl1cyAqICgxIC0gdCAqIDAuNCksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIHRoaXMuY3R4LmZpbGwoKTtcbiAgICAgIHRoaXMuY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgJiByZW5kZXIgc3RhbXAgc2xhbSBhbmltYXRpb25cbiAgICBpZiAodGhpcy5hY3RpdmVTdGFtcCkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuYWN0aXZlU3RhbXA7XG4gICAgICBzLnByb2dyZXNzICs9IGR0IC8gcy5kdXJhdGlvbjtcbiAgICAgIGlmIChzLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5hY3RpdmVTdGFtcCA9IG51bGw7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBTbGFtIGRvd24gZmFzdCAoMC4uMC4zOCksIGhvbGQgKDAuMzguLjAuNjIpLCBsaWZ0IGF3YXkgKDAuNjIuLjEpXG4gICAgICAgIGxldCBsaWZ0WSA9IDA7XG4gICAgICAgIGxldCBzY2FsZSA9IDE7XG4gICAgICAgIGxldCBhbHBoYSA9IDE7XG4gICAgICAgIGlmIChzLnByb2dyZXNzIDwgMC4zOCkge1xuICAgICAgICAgIGNvbnN0IHAgPSBzLnByb2dyZXNzIC8gMC4zODtcbiAgICAgICAgICBsaWZ0WSA9IC0xMTAgKiAoMSAtIHAgKiBwKTtcbiAgICAgICAgICBzY2FsZSA9IDEuMzUgLSAwLjM1ICogcDtcbiAgICAgICAgfSBlbHNlIGlmIChzLnByb2dyZXNzIDwgMC42Mikge1xuICAgICAgICAgIGxpZnRZID0gNDtcbiAgICAgICAgICBzY2FsZSA9IDAuOTY7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgcCA9IChzLnByb2dyZXNzIC0gMC42MikgLyAwLjM4O1xuICAgICAgICAgIGxpZnRZID0gLTkwICogcDtcbiAgICAgICAgICBzY2FsZSA9IDEgKyAwLjE1ICogcDtcbiAgICAgICAgICBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHNpemUgPSAxMjYgKiBzY2FsZTtcbiAgICAgICAgdGhpcy5jdHguc2F2ZSgpO1xuICAgICAgICB0aGlzLmN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgICB0aGlzLmN0eC50cmFuc2xhdGUocy54LCBzLnkgKyBsaWZ0WSAtIDI2KTtcbiAgICAgICAgdGhpcy5jdHgucm90YXRlKC0wLjE0KTtcbiAgICAgICAgdGhpcy5jdHguZHJhd0ltYWdlKHMuaW1nLCAtc2l6ZSAqIDAuNSwgLXNpemUgKiAwLjUsIHNpemUsIHNpemUpO1xuICAgICAgICB0aGlzLmN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKHRzOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAodHMgLSAodGhpcy5sYXN0VHMgfHwgdHMpKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RUcyA9IHRzO1xuICAgIHRoaXMuc3RlcChkdCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHB1YmxpYyBkZXN0cm95KCk6IHZvaWQge1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUJvdW5kKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEdsb3NzYXJ5VGVybSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX1RFUk1TOiBSZWNvcmQ8c3RyaW5nLCBHbG9zc2FyeVRlcm0+ID0ge1xuICBncmF2aXRhdGlvbmFsX2xlbnNpbmc6IHtcbiAgICBpZDogJ2dyYXZpdGF0aW9uYWxfbGVuc2luZycsXG4gICAgdGVybTogJ0dyYXZpdGF0aW9uYWwgTGVuc2luZycsXG4gICAgc2hvcnRMYWJlbDogJ0dyYXZpdGF0aW9uYWwgTGVuc2luZycsXG4gICAgc2ltcGxlRGVmaW5pdGlvbjpcbiAgICAgICdIdWdlIG9iamVjdHMgbGlrZSBibGFjayBob2xlcyBiZW5kIHNwYWNlIGl0c2VsZiwgY3VydmluZyBwYXNzaW5nIHN0YXJsaWdodCBhcm91bmQgdGhlbSBsaWtlIGEgZ2lhbnQgZ2xhc3MgbGVucy4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTpcbiAgICAgICdMb29rIHRocm91Z2ggdGhlIGN1cnZlZCBiYXNlIG9mIGEgY2xlYXIgZ2xhc3MgbXVnXHUyMDE0c3RyYWlnaHQgbGluZXMgYmVoaW5kIGl0IGJlbmQgaW50byBnbG93aW5nIHJpbmdzIScsXG4gICAgcmVhbFdvcmxkRmFjdDpcbiAgICAgICdBc3Ryb25vbWVycyB1c2UgZ3Jhdml0YXRpb25hbCBsZW5zaW5nIHdpdGggc3BhY2UgdGVsZXNjb3BlcyB0byBtYWduaWZ5IGdhbGF4aWVzIGJpbGxpb25zIG9mIGxpZ2h0LXllYXJzIGF3YXkuJyxcbiAgICBpY29uOiAnXHUyNUM5JyxcbiAgfSxcbiAgYWNjcmV0aW9uX2Rpc2s6IHtcbiAgICBpZDogJ2FjY3JldGlvbl9kaXNrJyxcbiAgICB0ZXJtOiAnQWNjcmV0aW9uIERpc2snLFxuICAgIHNob3J0TGFiZWw6ICdBY2NyZXRpb24gRGlzaycsXG4gICAgc2ltcGxlRGVmaW5pdGlvbjpcbiAgICAgICdBIHN3aXJsaW5nLCBzdXBlci1ob3QgcmluZyBvZiBnYXMgYW5kIGR1c3Qgc3BpcmFsaW5nIHJhcGlkbHkgYXJvdW5kIGEgYmxhY2sgaG9sZSBhbmQgZ2xvd2luZyBicmlnaHRseSBmcm9tIGZyaWN0aW9uLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OlxuICAgICAgJ0xpa2Ugd2F0ZXIgc3dpcmxpbmcgZmFzdGVyIGFuZCBmYXN0ZXIgYXJvdW5kIGEgYmF0aHR1YiBkcmFpbiwgZXhjZXB0IGhlYXRlZCB0byBtaWxsaW9ucyBvZiBkZWdyZWVzLicsXG4gICAgcmVhbFdvcmxkRmFjdDpcbiAgICAgICdCZWNhdXNlIGdyYXZpdHkgYmVuZHMgbGlnaHQgZnJvbSBiZWhpbmQgdGhlIGJsYWNrIGhvbGUgdXAgYW5kIG92ZXIgdGhlIHRvcCwgd2UgY2FuIHNlZSBib3RoIHRoZSBmcm9udCBhbmQgdGhlIGZhciBzaWRlIG9mIHRoZSBkaXNrIGF0IG9uY2UhJyxcbiAgICBpY29uOiAnXHUyNUNFJyxcbiAgfSxcbiAgb25lX2dfdGhydXN0OiB7XG4gICAgaWQ6ICdvbmVfZ190aHJ1c3QnLFxuICAgIHRlcm06ICcxZyBDb25zdGFudCBUaHJ1c3QnLFxuICAgIHNob3J0TGFiZWw6ICcxZyBUaHJ1c3QnLFxuICAgIHNpbXBsZURlZmluaXRpb246XG4gICAgICAnQWNjZWxlcmF0aW5nIHN0ZWFkaWx5IGF0IDkuOCBtL3NcdTAwQjIgKEVhcnRoIGdyYXZpdHkpIHB1c2hlcyBhc3Ryb25hdXRzIGdlbnRseSBvbnRvIHRoZSBmbG9vciwgY3JlYXRpbmcgYXJ0aWZpY2lhbCBncmF2aXR5IHdpdGhvdXQgc3Bpbm5pbmcuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnRmVlbCBob3cgYW4gZWxldmF0b3IgcHVzaGVzIHlvdXIgZmVldCBkb3duIHdoZW4gaXQgc3RhcnRzIHJpc2luZz8gQ29uc3RhbnQgMWcgdGhydXN0IGlzIGxpa2UgYW4gZW5kbGVzcyBnZW50bGUgZWxldmF0b3IgcmlkZS4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnQSBzaGlwIGFjY2VsZXJhdGluZyBhdCAxZyBjb3VsZCByZWFjaCBNYXJzIGluIGp1c3QgYSBmZXcgZGF5c1x1MjAxNGlmIHdlIGhhZCBhIGZ1c2lvbiBlbmdpbmUgZWZmaWNpZW50IGVub3VnaCB0byBidXJuIHRoYXQgbG9uZyEnLFxuICAgIGljb246ICdcdTI1QjInLFxuICB9LFxuICBmbGlwX2FuZF9idXJuOiB7XG4gICAgaWQ6ICdmbGlwX2FuZF9idXJuJyxcbiAgICB0ZXJtOiAnRmxpcC1hbmQtQnVybicsXG4gICAgc2hvcnRMYWJlbDogJ0ZsaXAtYW5kLUJ1cm4nLFxuICAgIHNpbXBsZURlZmluaXRpb246XG4gICAgICAnSW4gc3BhY2UgdGhlcmUgaXMgbm8gYWlyIGZyaWN0aW9uIHRvIHNsb3cgeW91IGRvd24sIHNvIGF0IHRoZSBoYWxmd2F5IHBvaW50IGEgc2hpcCBmbGlwcyAxODBcdTAwQjAgYW5kIGZpcmVzIGl0cyBtYWluIGVuZ2luZSBmb3J3YXJkIHRvIGJyYWtlLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OlxuICAgICAgJ0ltYWdpbmUgZ2xpZGluZyBvbiBmcmljdGlvbmxlc3MgaWNlIHNrYXRlc1x1MjAxNHlvdSBoYXZlIHRvIHR1cm4gYXJvdW5kIGFuZCBwdXNoIGJhY2t3YXJkIGp1c3QgYXMgaGFyZCB0byBzdG9wIGF0IHRoZSBmYXIgd2FsbC4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnUmVhbCBpbnRlcnBsYW5ldGFyeSBwcm9iZXMgcGVyZm9ybSBcInJldHJvZ3JhZGUgYnVybnNcIiAoZmlyaW5nIGVuZ2luZXMgYWdhaW5zdCB0aGVpciBtb3Rpb24pIHRvIGVudGVyIG9yYml0IGFyb3VuZCBvdGhlciBwbGFuZXRzLicsXG4gICAgaWNvbjogJ1x1MjFCQicsXG4gIH0sXG4gIGF0bW9zcGhlcmljX3ByZXNzdXJlOiB7XG4gICAgaWQ6ICdhdG1vc3BoZXJpY19wcmVzc3VyZScsXG4gICAgdGVybTogJ0F0bW9zcGhlcmljIFByZXNzdXJlJyxcbiAgICBzaG9ydExhYmVsOiAnQWlyIFByZXNzdXJlJyxcbiAgICBzaW1wbGVEZWZpbml0aW9uOlxuICAgICAgJ1RoZSB3ZWlnaHQgYW5kIHB1c2ggb2YgYWlyIG1vbGVjdWxlcyBwcmVzc2luZyBvbiBldmVyeXRoaW5nIGFyb3VuZCB5b3UuIFRoaW4gYWlyIGhhcyB2ZXJ5IGZldyBtb2xlY3VsZXMgdG8gcHVzaCB3aXRoLicsXG4gICAgZXZlcnlkYXlBbmFsb2d5OlxuICAgICAgJ1dhdmluZyB5b3VyIGhhbmQgaW4gYSBzd2ltbWluZyBwb29sIGZlZWxzIGhlYXZ5OyB3YXZpbmcgaXQgaW4gYWlyIGZlZWxzIGxpZ2h0LiBNYXJzIGFpciBpcyAxMDAgdGltZXMgdGhpbm5lciB0aGFuIEVhcnRoIGFpciEnLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnRXZlbiBhIDEwMCBtcGggZHVzdCBzdG9ybSBvbiBNYXJzIGZlZWxzIGxpa2UgYSBnZW50bGUgMTAgbXBoIGJyZWV6ZSBvbiBFYXJ0aFx1MjAxNG5vdCBuZWFybHkgc3Ryb25nIGVub3VnaCB0byB0aXAgb3ZlciBhIGhlYXZ5IHJvY2tldC4nLFxuICAgIGljb246ICdcdTIyNEInLFxuICB9LFxuICB2YWN1dW06IHtcbiAgICBpZDogJ3ZhY3V1bScsXG4gICAgdGVybTogJ1ZhY3V1bSBvZiBTcGFjZScsXG4gICAgc2hvcnRMYWJlbDogJ1NwYWNlIFZhY3V1bScsXG4gICAgc2ltcGxlRGVmaW5pdGlvbjpcbiAgICAgICdPdXRlciBzcGFjZSBpcyBuZWFybHkgZW1wdHksIGNvbnRhaW5pbmcgYWxtb3N0IG5vIGFpciBtb2xlY3VsZXMgZm9yIHNvdW5kIHdhdmVzIG9yIHdpbmQgdG8gdHJhdmVsIHRocm91Z2guJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnSWYgeW91IHJpbmcgYSBiZWxsIGluc2lkZSBhIHNlYWxlZCBnbGFzcyBqYXIgd2l0aCBhbGwgdGhlIGFpciBwdW1wZWQgb3V0LCB5b3Ugc2VlIGl0IHZpYnJhdGVcdTIwMTRidXQgaGVhciBjb21wbGV0ZSBzaWxlbmNlLicsXG4gICAgcmVhbFdvcmxkRmFjdDpcbiAgICAgICdBc3Ryb25hdXRzIG9uIHNwYWNld2Fsa3MgY2FuIG9ubHkgaGVhciBlYWNoIG90aGVyIHRocm91Z2ggcmFkaW8gd2F2ZXMgaW5zaWRlIHRoZWlyIGhlbG1ldHMsIG9yIHZpYnJhdGlvbnMgdG91Y2hpbmcgdGhlaXIgc3VpdC4nLFxuICAgIGljb246ICdcdTI1Q0MnLFxuICB9LFxuICBzb3VuZF93YXZlczoge1xuICAgIGlkOiAnc291bmRfd2F2ZXMnLFxuICAgIHRlcm06ICdTb3VuZCBXYXZlcycsXG4gICAgc2hvcnRMYWJlbDogJ1NvdW5kIFdhdmVzJyxcbiAgICBzaW1wbGVEZWZpbml0aW9uOlxuICAgICAgJ1NvdW5kIGlzIGEgY2hhaW4gcmVhY3Rpb24gb2YgdmlicmF0aW5nIG1vbGVjdWxlcyBidW1waW5nIGludG8gdGhlaXIgbmVpZ2hib3JzXHUyMDE0YWlyLCB3YXRlciwgb3Igc29saWQgbWV0YWwuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnTGlrZSBhIHJvdyBvZiBkb21pbm9lcyBrbm9ja2luZyBlYWNoIG90aGVyIG92ZXI6IHJlbW92ZSB0aGUgZG9taW5vZXMgKGFpciksIGFuZCB0aGUgd2F2ZSBzdG9wcyBkZWFkLicsXG4gICAgcmVhbFdvcmxkRmFjdDpcbiAgICAgICdEZWVwLXNwYWNlIGV4cGxvc2lvbnMgYW5kIGxhc2VyIGJlYW1zIHdvdWxkIGJlIGNvbXBsZXRlbHkgc2lsZW50IHRvIGFuIG91dHNpZGUgb2JzZXJ2ZXIhJyxcbiAgICBpY29uOiAnXHUyMjNGJyxcbiAgfSxcbiAgY29uc2VydmF0aW9uX21vbWVudHVtOiB7XG4gICAgaWQ6ICdjb25zZXJ2YXRpb25fbW9tZW50dW0nLFxuICAgIHRlcm06ICdDb25zZXJ2YXRpb24gb2YgTW9tZW50dW0nLFxuICAgIHNob3J0TGFiZWw6ICdNb21lbnR1bScsXG4gICAgc2ltcGxlRGVmaW5pdGlvbjpcbiAgICAgICdGb3IgZXZlcnkgcHVzaCBpbiBvbmUgZGlyZWN0aW9uLCB0aGVyZSBpcyBhbiBlcXVhbCBhbmQgb3Bwb3NpdGUgcHVzaCBiYWNrIChOZXd0b25cdTIwMTlzIFRoaXJkIExhdykuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnU2l0IGluIGEgcm9sbGluZyBvZmZpY2UgY2hhaXIgYW5kIHRocm93IGEgaGVhdnkgYmFza2V0YmFsbCBmb3J3YXJkXHUyMDE0eW91IGltbWVkaWF0ZWx5IHJvbGwgYmFja3dhcmQhJyxcbiAgICByZWFsV29ybGRGYWN0OlxuICAgICAgJ0FzdHJvbmF1dHMgdXNlIGhhbmRoZWxkIG5pdHJvZ2VuIHRocnVzdGVycyAoU0FGRVIgcGFja3MpIGluIGVtZXJnZW5jaWVzIGJlY2F1c2UgcHVzaGluZyBnYXMgb25lIHdheSBwdXNoZXMgdGhlbSBiYWNrIHRvIHNhZmV0eS4nLFxuICAgIGljb246ICdcdTIxQzQnLFxuICB9LFxuICByYWRpYXRpdmVfY29vbGluZzoge1xuICAgIGlkOiAncmFkaWF0aXZlX2Nvb2xpbmcnLFxuICAgIHRlcm06ICdSYWRpYXRpdmUgQ29vbGluZycsXG4gICAgc2hvcnRMYWJlbDogJ1JhZGlhdGl2ZSBDb29saW5nJyxcbiAgICBzaW1wbGVEZWZpbml0aW9uOlxuICAgICAgJ1dpdGhvdXQgYWlyIHRvIGNhcnJ5IGhlYXQgYXdheSwgb2JqZWN0cyBpbiBzcGFjZSBsb3NlIGhlYXQgc2xvd2x5IGJ5IGdsb3dpbmcgYXdheSBpbnZpc2libGUgaW5mcmFyZWQgbGlnaHQuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnQSB2YWN1dW0gdGhlcm1vcyBrZWVwcyBzb3VwIGhvdCBmb3IgaG91cnMgYmVjYXVzZSBlbXB0eSBzcGFjZSBpcyBhY3R1YWxseSBhbiBhbWF6aW5nIGluc3VsYXRvclx1MjAxNG5vdCBhbiBpbnN0YW50IGZyZWV6ZXIhJyxcbiAgICByZWFsV29ybGRGYWN0OlxuICAgICAgJ1NwYWNlY3JhZnQgYWN0dWFsbHkgc3RydWdnbGUgbW9yZSB3aXRoIG92ZXJoZWF0aW5nIHRoYW4gZnJlZXppbmcsIHdoaWNoIGlzIHdoeSB0aGUgSVNTIGhhcyBodWdlIHJhZGlhdG9yIHBhbmVscy4nLFxuICAgIGljb246ICdcdTI3NDQnLFxuICB9LFxuICBncmF2aXR5X2Fzc2lzdDoge1xuICAgIGlkOiAnZ3Jhdml0eV9hc3Npc3QnLFxuICAgIHRlcm06ICdHcmF2aXR5IEFzc2lzdCcsXG4gICAgc2hvcnRMYWJlbDogJ0dyYXZpdHkgQXNzaXN0JyxcbiAgICBzaW1wbGVEZWZpbml0aW9uOlxuICAgICAgJ0Egc3BhY2VjcmFmdCBmbGllcyBjbG9zZSB0byBhIG1vdmluZyBwbGFuZXQgdG8gYm9ycm93IGEgdGlueSBmcmFjdGlvbiBvZiB0aGUgcGxhbmV0XHUyMDE5cyBvcmJpdGFsIHNwZWVkLCBzbGluZ3Nob3R0aW5nIGZhc3RlciB3aXRob3V0IGJ1cm5pbmcgZnVlbC4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTpcbiAgICAgICdMaWtlIGEgdGVubmlzIGJhbGwgYm91bmNpbmcgb2ZmIHRoZSBmcm9udCBvZiBhIG1vdmluZyB0cmFpblx1MjAxNGl0IHNob290cyBhd2F5IG11Y2ggZmFzdGVyIHRoYW4gaXQgYXJyaXZlZCEnLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnVm95YWdlciAxLCBWb3lhZ2VyIDIsIGFuZCBDYXNzaW5pIGFsbCB1c2VkIEp1cGl0ZXIgYW5kIFNhdHVybiBncmF2aXR5IGFzc2lzdHMgdG8gcmVhY2ggdGhlIG91dGVyIFNvbGFyIFN5c3RlbS4nLFxuICAgIGljb246ICdcdTI2MDQnLFxuICB9LFxuICBjZW50cmlmdWdhbF9ncmF2aXR5OiB7XG4gICAgaWQ6ICdjZW50cmlmdWdhbF9ncmF2aXR5JyxcbiAgICB0ZXJtOiAnU2ltdWxhdGVkIFNwaW4gR3Jhdml0eScsXG4gICAgc2hvcnRMYWJlbDogJ1NwaW4gR3Jhdml0eScsXG4gICAgc2ltcGxlRGVmaW5pdGlvbjpcbiAgICAgICdTcGlubmluZyBhIGdpYW50IHJpbmctc2hhcGVkIHNwYWNlIHN0YXRpb24gcHVzaGVzIGV2ZXJ5dGhpbmcgZ2VudGx5IG91dHdhcmQgYWdhaW5zdCB0aGUgaW5uZXIgcmltLCBtaW1pY2tpbmcgZG93bndhcmQgZ3Jhdml0eS4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTpcbiAgICAgICdTd2luZyBhIGJ1Y2tldCBvZiB3YXRlciBpbiBhIGZhc3QgdmVydGljYWwgY2lyY2xlXHUyMDE0dGhlIHdhdGVyIHN0YXlzIHByZXNzZWQgYWdhaW5zdCB0aGUgYm90dG9tIHdpdGhvdXQgc3BpbGxpbmchJyxcbiAgICByZWFsV29ybGRGYWN0OlxuICAgICAgJ0VuZ2luZWVycyBjYWxjdWxhdGUgdGhhdCBhIGxhcmdlIHJpbmcgKG92ZXIgMTAwIG1ldGVycyB3aWRlKSBzcGlubmluZyBzbW9vdGhseSBjb3VsZCBsZXQgYXN0cm9uYXV0cyB3YWxrIHdpdGhvdXQgZmVlbGluZyBkaXp6eS4nLFxuICAgIGljb246ICdcdTI3RjMnLFxuICB9LFxuICBhc3Rlcm9pZF9kZW5zaXR5OiB7XG4gICAgaWQ6ICdhc3Rlcm9pZF9kZW5zaXR5JyxcbiAgICB0ZXJtOiAnQXN0ZXJvaWQgQmVsdCBEZW5zaXR5JyxcbiAgICBzaG9ydExhYmVsOiAnQXN0ZXJvaWQgRGVuc2l0eScsXG4gICAgc2ltcGxlRGVmaW5pdGlvbjpcbiAgICAgICdFdmVuIHRob3VnaCBtaWxsaW9ucyBvZiBhc3Rlcm9pZHMgb3JiaXQgYmV0d2VlbiBNYXJzIGFuZCBKdXBpdGVyLCBzcGFjZSBpcyBzbyBodWdlIHRoYXQgdGhleSBhcmUgdXN1YWxseSBodW5kcmVkcyBvZiB0aG91c2FuZHMgb2YgbWlsZXMgYXBhcnQuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnSW1hZ2luZSBwdXR0aW5nIDEwIG1hcmJsZXMgYWNyb3NzIHRoZSBlbnRpcmUgY29udGluZW50IG9mIE5vcnRoIEFtZXJpY2FcdTIwMTR5b3UgY291bGQgd2FsayBibGluZGZvbGRlZCBhbmQgbmV2ZXIgYnVtcCBpbnRvIG9uZSEnLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnTkFTQSBhbmQgRVNBIGhhdmUgZmxvd24gb3ZlciBhIGRvemVuIHNwYWNlY3JhZnQgc3RyYWlnaHQgdGhyb3VnaCB0aGUgQXN0ZXJvaWQgQmVsdCB3aXRob3V0IG5lZWRpbmcgdG8gZG9kZ2UgYSBzaW5nbGUgcm9jay4nLFxuICAgIGljb246ICdcdTI3NTYnLFxuICB9LFxuICByZWxhdGl2aXN0aWNfYWJlcnJhdGlvbjoge1xuICAgIGlkOiAncmVsYXRpdmlzdGljX2FiZXJyYXRpb24nLFxuICAgIHRlcm06ICdSZWxhdGl2aXN0aWMgQWJlcnJhdGlvbicsXG4gICAgc2hvcnRMYWJlbDogJ1N0YXJmaWVsZCBTaGlmdCcsXG4gICAgc2ltcGxlRGVmaW5pdGlvbjpcbiAgICAgICdOZWFyIGxpZ2h0IHNwZWVkLCBzdGFycyB3b3VsZCBub3Qgc3RyZXRjaCBpbnRvIGxvbmcgd2hpdGUgcmFpbi1zdHJlYWtzOyBpbnN0ZWFkLCB0aGV5IHdvdWxkIGNyb3dkIGZvcndhcmQgaW50byBhIGJyaWdodCBibHVlLXNoaWZ0ZWQgZ2xvdy4nLFxuICAgIGV2ZXJ5ZGF5QW5hbG9neTpcbiAgICAgICdSdW5uaW5nIHRocm91Z2ggZmFsbGluZyByYWluIG1ha2VzIHJhaW5kcm9wcyBzZWVtIHRvIGNvbWUgc3RyYWlnaHQgYXQgeW91ciBmYWNlIGluc3RlYWQgb2Ygc3RyYWlnaHQgZG93bi4nLFxuICAgIHJlYWxXb3JsZEZhY3Q6XG4gICAgICAnRmlsbW1ha2VycyB1c2Ugc3RyZWFraW5nIHN0YXJsaW5lcyBhcyBjcmVhdGl2ZSB2aXN1YWwgc2hvcnRoYW5kIHNvIGF1ZGllbmNlcyBpbW1lZGlhdGVseSBmZWVsIHRocmlsbGluZyBoaWdoLXNwZWVkIHRyYXZlbC4nLFxuICAgIGljb246ICdcdTI3MjYnLFxuICB9LFxuICByb2NrZXRfZXhoYXVzdDoge1xuICAgIGlkOiAncm9ja2V0X2V4aGF1c3QnLFxuICAgIHRlcm06ICdSb2NrZXQgRXhoYXVzdCBpbiBWYWN1dW0nLFxuICAgIHNob3J0TGFiZWw6ICdWYWN1dW0gUGx1bWVzJyxcbiAgICBzaW1wbGVEZWZpbml0aW9uOlxuICAgICAgJ1JlYWwgY2hlbWljYWwgcm9ja2V0cyBjYXJyeSB0aGVpciBvd24gb3h5Z2VuIGFuZCBidXJuIGluIHZhY3V1bSwgY3JlYXRpbmcgd2lkZSwgZmFpbnQgZ2xvd2luZyBwbHVtZXNcdTIwMTR0aG91Z2ggdGhpY2sgc21va3kgZmxhbWVzIGFyZSBzdHlsaXplZCBmb3IgZHJhbWEuJyxcbiAgICBldmVyeWRheUFuYWxvZ3k6XG4gICAgICAnV2l0aG91dCBvdXRzaWRlIGFpciBzcXVlZXppbmcgYSBzcHJheSBib3R0bGUgbWlzdCBpbnRvIGEgbmFycm93IGpldCwgdGhlIG1pc3QgZmFucyBvdXQgd2lkZSBpbnRvIGEgc29mdCBjb25lLicsXG4gICAgcmVhbFdvcmxkRmFjdDpcbiAgICAgICdXaGVuIFNwYWNlWCBvciBOQVNBIHJvY2tldHMgY2xpbWIgaW50byB1cHBlciBzcGFjZSwgeW91IGNhbiB3YXRjaCB0aGVpciBleGhhdXN0IHBsdW1lIGJsb3Nzb20gaW50byBhIGdpYW50IHRyYW5zbHVjZW50IGplbGx5ZmlzaCEnLFxuICAgIGljb246ICdcdUQ4M0RcdUREMjUnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX09SREVSID0gT2JqZWN0LmtleXMoR0xPU1NBUllfVEVSTVMpO1xuIiwgImltcG9ydCB7XG4gIENhc2VSZXN1bHQsXG4gIEdhbWVTY3JlZW4sXG4gIE1vdmllU2NlbmVDYXNlLFxuICBTYXZlRGF0YSxcbiAgU2NpZW50aXN0SWQsXG4gIFZlcmRpY3RUeXBlLFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBHTE9TU0FSWV9PUkRFUiwgR0xPU1NBUllfVEVSTVMgfSBmcm9tICcuLi9kYXRhL2dsb3NzYXJ5JztcbmltcG9ydCB7IGdldENvbnN1bHRhbnRSYW5rLCBNT1ZJRV9TQ0VORVMsIFZFUkRJQ1RfTUVUQSB9IGZyb20gJy4uL2RhdGEvc2NlbmVzJztcbmltcG9ydCB7IEluc3BlY3RvckF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgU3RhbXBFZmZlY3RzT3ZlcmxheSB9IGZyb20gJy4vU3RhbXBFZmZlY3RzJztcblxuZXhwb3J0IGludGVyZmFjZSBJbnNwZWN0b3JDYWxsYmFja3Mge1xuICBvblN0YW1wSW1wYWN0OiAodmVyZGljdDogVmVyZGljdFR5cGUpID0+IHZvaWQ7XG4gIG9uU2F2ZVJlcXVlc3RlZDogKGRhdGE6IFNhdmVEYXRhKSA9PiB2b2lkO1xuICBvblJlc2V0UnVuUmVxdWVzdGVkOiAoZGF0YTogU2F2ZURhdGEpID0+IHZvaWQ7XG59XG5cbnR5cGUgTW9kYWxTdGF0ZSA9XG4gIHwgeyB0eXBlOiAnbm9uZScgfVxuICB8IHsgdHlwZTogJ3R1dG9yaWFsJzsgc3RlcDogbnVtYmVyIH1cbiAgfCB7IHR5cGU6ICd0ZXJtX2JyaWVmJzsgdGVybUlkczogc3RyaW5nW107IHRlcm1JbmRleDogbnVtYmVyOyBhdXRvVHJpZ2dlcmVkOiBib29sZWFuIH1cbiAgfCB7IHR5cGU6ICdmZWVkYmFjayc7IHZlcmRpY3Q6IFZlcmRpY3RUeXBlOyBjb3JyZWN0OiBib29sZWFuOyBwb2ludHM6IG51bWJlcjsgY2FzZURhdGE6IE1vdmllU2NlbmVDYXNlIH1cbiAgfCB7IHR5cGU6ICdnbG9zc2FyeScgfTtcblxuZXhwb3J0IGNsYXNzIEluc3BlY3RvclVJIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhdWRpbzogSW5zcGVjdG9yQXVkaW87XG4gIHByaXZhdGUgZng6IFN0YW1wRWZmZWN0c092ZXJsYXk7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBJbnNwZWN0b3JDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHNhdmU6IFNhdmVEYXRhO1xuICBwcml2YXRlIG1vZGFsOiBNb2RhbFN0YXRlID0geyB0eXBlOiAnbm9uZScgfTtcbiAgcHJpdmF0ZSBhdHRlbXB0c09uQ3VycmVudCA9IDA7XG4gIHByaXZhdGUgc3RhbXBlZFZlcmRpY3Q6IFZlcmRpY3RUeXBlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3RhbXBMb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzZWVuQXV0b1Rlcm1zID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgZGlwbG9tYVRhYjogJ2RpcGxvbWEnIHwgJ2ZhY3RzJyA9ICdkaXBsb21hJztcbiAgcHJpdmF0ZSBwZW5kaW5nVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHJvb3Q6IEhUTUxFbGVtZW50LFxuICAgIGF1ZGlvOiBJbnNwZWN0b3JBdWRpbyxcbiAgICBmeDogU3RhbXBFZmZlY3RzT3ZlcmxheSxcbiAgICBpbml0aWFsU2F2ZTogU2F2ZURhdGEsXG4gICAgY2FsbGJhY2tzOiBJbnNwZWN0b3JDYWxsYmFja3NcbiAgKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5meCA9IGZ4O1xuICAgIHRoaXMuc2F2ZSA9IHsgLi4uaW5pdGlhbFNhdmUgfTtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcblxuICAgIGZvciAoY29uc3QgaWQgb2YgdGhpcy5zYXZlLnVubG9ja2VkVGVybUlkcykge1xuICAgICAgdGhpcy5zZWVuQXV0b1Rlcm1zLmFkZChpZCk7XG4gICAgfVxuXG4gICAgdGhpcy5iaW5kS2V5Ym9hcmQoKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmQoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnROZXdPckNvbnRpbnVlKGZhbHNlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMubW9kYWwudHlwZSA9PT0gJ3R1dG9yaWFsJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJyB8fCBlLmtleSA9PT0gJ0VzY2FwZScpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICAgIHRoaXMuc2tpcFR1dG9yaWFsKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5hZHZhbmNlVHV0b3JpYWwoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLm1vZGFsLnR5cGUgPT09ICdub25lJyAmJiAhdGhpcy5zdGFtcExvY2tlZCkge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICcxJykgdGhpcy5zdWJtaXRTdGFtcCgnc3BvdF9vbicpO1xuICAgICAgICBpZiAoZS5rZXkgPT09ICcyJykgdGhpcy5zdWJtaXRTdGFtcCgnY3JlYXRpdmUnKTtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnMycpIHRoaXMuc3VibWl0U3RhbXAoJ2Jyb2tlbicpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLm1vZGFsLnR5cGUgPT09ICdmZWVkYmFjaycgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKHRoaXMubW9kYWwuY29ycmVjdCkge1xuICAgICAgICAgIHRoaXMubmV4dENhc2UoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLm1vZGFsLnR5cGUgPT09ICd0ZXJtX2JyaWVmJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJyB8fCBlLmtleSA9PT0gJ0VzY2FwZScpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hZHZhbmNlVGVybUJyaWVmKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMubW9kYWwudHlwZSA9PT0gJ2dsb3NzYXJ5JyAmJiBlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQdWJsaWNTdGF0ZSgpIHtcbiAgICBjb25zdCBjdXJyZW50Q2FzZSA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCBjb3JyZWN0Q291bnQgPSB0aGlzLnNhdmUucmVzdWx0cy5maWx0ZXIoKHIpID0+IHIuZmlyc3RUcnlDb3JyZWN0KS5sZW5ndGg7XG4gICAgY29uc3QgdG90YWxEb25lID0gdGhpcy5zYXZlLnJlc3VsdHMubGVuZ3RoO1xuICAgIGNvbnN0IGFjY3VyYWN5ID0gdG90YWxEb25lID4gMCA/IE1hdGgucm91bmQoKGNvcnJlY3RDb3VudCAvIHRvdGFsRG9uZSkgKiAxMDApIDogMTAwO1xuICAgIGNvbnN0IHJhbmsgPSBnZXRDb25zdWx0YW50UmFuayhjb3JyZWN0Q291bnQpO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zYXZlLnNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBjYXNlSW5kZXg6IHRoaXMuc2F2ZS5jdXJyZW50Q2FzZUluZGV4LFxuICAgICAgdG90YWxDYXNlczogTU9WSUVfU0NFTkVTLmxlbmd0aCxcbiAgICAgIGN1cnJlbnRDYXNlSWQ6IGN1cnJlbnRDYXNlID8gY3VycmVudENhc2UuaWQgOiAwLFxuICAgICAgY3VycmVudEZpbG06IGN1cnJlbnRDYXNlID8gY3VycmVudENhc2UuZmlsbVRpdGxlIDogJycsXG4gICAgICByYW5rLFxuICAgICAgYWNjdXJhY3ksXG4gICAgICBzdGFtcGVkQ3VycmVudDogdGhpcy5zdGFtcGVkVmVyZGljdCAhPT0gbnVsbCxcbiAgICAgIGFjdGl2ZU1vZGFsOiB0aGlzLm1vZGFsLnR5cGUgPT09ICdub25lJyA/IG51bGwgOiB0aGlzLm1vZGFsLnR5cGUsXG4gICAgICBwbGF5ZXI6IHsgeDogMCwgeTogMCwgcmFuayB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0U2F2ZVNuYXBzaG90KCk6IFNhdmVEYXRhIHtcbiAgICByZXR1cm4ge1xuICAgICAgLi4udGhpcy5zYXZlLFxuICAgICAgdW5sb2NrZWRUZXJtSWRzOiBBcnJheS5mcm9tKG5ldyBTZXQodGhpcy5zYXZlLnVubG9ja2VkVGVybUlkcykpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRDYXNlKCk6IE1vdmllU2NlbmVDYXNlIHtcbiAgICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihNT1ZJRV9TQ0VORVMubGVuZ3RoIC0gMSwgdGhpcy5zYXZlLmN1cnJlbnRDYXNlSW5kZXgpKTtcbiAgICByZXR1cm4gTU9WSUVfU0NFTkVTW2lkeF07XG4gIH1cblxuICBwcml2YXRlIGdldEFjdGl2ZVRvb2xMYWJlbCgpOiBzdHJpbmcge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuc2F2ZS5jdXJyZW50Q2FzZUluZGV4O1xuICAgIGlmIChpZHggPj0gOSkgcmV0dXJuICdSZWxhdGl2aXN0aWMgU3BlY3Ryb21ldGVyJztcbiAgICBpZiAoaWR4ID49IDYpIHJldHVybiAnT3JiaXRhbCBWZWN0b3IgU2NvcGUnO1xuICAgIGlmIChpZHggPj0gMykgcmV0dXJuICdWYWN1dW0gJiBQcmVzc3VyZSBHYXVnZSc7XG4gICAgcmV0dXJuICdGaWVsZCBNYWduaWZpZXInO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3T3JDb250aW51ZShmb3JjZU5ldzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuXG4gICAgaWYgKGZvcmNlTmV3IHx8IHRoaXMuc2F2ZS5yZXN1bHRzLmxlbmd0aCA+PSBNT1ZJRV9TQ0VORVMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnNhdmUgPSB7XG4gICAgICAgIC4uLnRoaXMuc2F2ZSxcbiAgICAgICAgY3VycmVudENhc2VJbmRleDogMCxcbiAgICAgICAgcmVzdWx0czogW10sXG4gICAgICAgIHNjb3JlOiAwLFxuICAgICAgfTtcbiAgICAgIHRoaXMuc2VlbkF1dG9UZXJtcy5jbGVhcigpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXNldFJ1blJlcXVlc3RlZCh0aGlzLmdldFNhdmVTbmFwc2hvdCgpKTtcbiAgICB9XG5cbiAgICB0aGlzLmF0dGVtcHRzT25DdXJyZW50ID0gMDtcbiAgICB0aGlzLnN0YW1wZWRWZXJkaWN0ID0gbnVsbDtcbiAgICB0aGlzLnN0YW1wTG9ja2VkID0gZmFsc2U7XG5cbiAgICBpZiAoIXRoaXMuc2F2ZS50dXRvcmlhbFNlZW4gJiYgdGhpcy5zYXZlLmN1cnJlbnRDYXNlSW5kZXggPT09IDAgJiYgdGhpcy5zYXZlLnJlc3VsdHMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICd0dXRvcmlhbCc7XG4gICAgICB0aGlzLm1vZGFsID0geyB0eXBlOiAndHV0b3JpYWwnLCBzdGVwOiAwIH07XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQb3B1cCgpO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLm1vZGFsID0geyB0eXBlOiAnbm9uZScgfTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB0aGlzLm1heWJlVHJpZ2dlckF1dG9UZXJtQnJpZWYoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5zYXZlLnR1dG9yaWFsU2VlbiA9IHRydWU7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5tb2RhbCA9IHsgdHlwZTogJ25vbmUnIH07XG4gICAgdGhpcy5jYWxsYmFja3Mub25TYXZlUmVxdWVzdGVkKHRoaXMuZ2V0U2F2ZVNuYXBzaG90KCkpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gICAgdGhpcy5tYXliZVRyaWdnZXJBdXRvVGVybUJyaWVmKCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIGlmICh0aGlzLm1vZGFsLnR5cGUgIT09ICd0dXRvcmlhbCcpIHJldHVybjtcbiAgICBpZiAodGhpcy5tb2RhbC5zdGVwIDwgMikge1xuICAgICAgdGhpcy5tb2RhbCA9IHsgdHlwZTogJ3R1dG9yaWFsJywgc3RlcDogdGhpcy5tb2RhbC5zdGVwICsgMSB9O1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5za2lwVHV0b3JpYWwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG1heWJlVHJpZ2dlckF1dG9UZXJtQnJpZWYoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICBjb25zdCB1bnNlZW4gPSBjLm5ld1Rlcm1JZHMuZmlsdGVyKChpZCkgPT4gIXRoaXMuc2VlbkF1dG9UZXJtcy5oYXMoaWQpICYmIEdMT1NTQVJZX1RFUk1TW2lkXSk7XG4gICAgaWYgKHVuc2Vlbi5sZW5ndGggPiAwKSB7XG4gICAgICBmb3IgKGNvbnN0IGlkIG9mIHVuc2Vlbikge1xuICAgICAgICB0aGlzLnNlZW5BdXRvVGVybXMuYWRkKGlkKTtcbiAgICAgICAgaWYgKCF0aGlzLnNhdmUudW5sb2NrZWRUZXJtSWRzLmluY2x1ZGVzKGlkKSkge1xuICAgICAgICAgIHRoaXMuc2F2ZS51bmxvY2tlZFRlcm1JZHMucHVzaChpZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMubW9kYWwgPSB7IHR5cGU6ICd0ZXJtX2JyaWVmJywgdGVybUlkczogdW5zZWVuLCB0ZXJtSW5kZXg6IDAsIGF1dG9UcmlnZ2VyZWQ6IHRydWUgfTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBvcHVwKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNhdmVSZXF1ZXN0ZWQodGhpcy5nZXRTYXZlU25hcHNob3QoKSk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBvcGVuVGVybU1vZGFsKHRlcm1JZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKCFHTE9TU0FSWV9URVJNU1t0ZXJtSWRdKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5UG9wdXAoKTtcbiAgICBpZiAoIXRoaXMuc2F2ZS51bmxvY2tlZFRlcm1JZHMuaW5jbHVkZXModGVybUlkKSkge1xuICAgICAgdGhpcy5zYXZlLnVubG9ja2VkVGVybUlkcy5wdXNoKHRlcm1JZCk7XG4gICAgfVxuICAgIHRoaXMubW9kYWwgPSB7IHR5cGU6ICd0ZXJtX2JyaWVmJywgdGVybUlkczogW3Rlcm1JZF0sIHRlcm1JbmRleDogMCwgYXV0b1RyaWdnZXJlZDogZmFsc2UgfTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlVGVybUJyaWVmKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgaWYgKHRoaXMubW9kYWwudHlwZSAhPT0gJ3Rlcm1fYnJpZWYnKSByZXR1cm47XG4gICAgaWYgKHRoaXMubW9kYWwudGVybUluZGV4ICsgMSA8IHRoaXMubW9kYWwudGVybUlkcy5sZW5ndGgpIHtcbiAgICAgIHRoaXMubW9kYWwgPSB7XG4gICAgICAgIC4uLnRoaXMubW9kYWwsXG4gICAgICAgIHRlcm1JbmRleDogdGhpcy5tb2RhbC50ZXJtSW5kZXggKyAxLFxuICAgICAgfTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubW9kYWwgPSB7IHR5cGU6ICdub25lJyB9O1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgb3Blbkdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5tb2RhbCA9IHsgdHlwZTogJ2dsb3NzYXJ5JyB9O1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMubW9kYWwgPSB7IHR5cGU6ICdub25lJyB9O1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgc3VibWl0U3RhbXAodmVyZGljdDogVmVyZGljdFR5cGUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YW1wTG9ja2VkIHx8IHRoaXMubW9kYWwudHlwZSAhPT0gJ25vbmUnKSByZXR1cm47XG5cbiAgICBjb25zdCBjdXJyZW50Q2FzZSA9IHRoaXMuZ2V0Q3VycmVudENhc2UoKTtcbiAgICB0aGlzLnN0YW1wTG9ja2VkID0gdHJ1ZTtcbiAgICB0aGlzLmF0dGVtcHRzT25DdXJyZW50ICs9IDE7XG4gICAgdGhpcy5zdGFtcGVkVmVyZGljdCA9IHZlcmRpY3Q7XG5cbiAgICAvLyBVbmxvY2sgYWxsIHRlcm1zIGluIHRoaXMgY2FzZVxuICAgIGZvciAoY29uc3QgaWQgb2YgY3VycmVudENhc2UuYWxsVGVybUlkcykge1xuICAgICAgaWYgKCF0aGlzLnNhdmUudW5sb2NrZWRUZXJtSWRzLmluY2x1ZGVzKGlkKSkge1xuICAgICAgICB0aGlzLnNhdmUudW5sb2NrZWRUZXJtSWRzLnB1c2goaWQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRyaWdnZXIgcnViYmVyLXN0YW1wIHRodWQsIGhhcHRpYyBwdWxzZSwgUGhhc2VyIGNhbWVyYSBwdW5jaCwgYW5kIGluay1zcGxhdHRlciBidXJzdCFcbiAgICB0aGlzLmF1ZGlvLnBsYXlTdGFtcCgpO1xuICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJyAmJiB0eXBlb2YgbmF2aWdhdG9yLnZpYnJhdGUgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlKDE4KTtcbiAgICB9XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGFtcEltcGFjdCh2ZXJkaWN0KTtcblxuICAgIGNvbnN0IGRvc3NpZXJFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcuZG9zc2llci1jYXJkJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgIGxldCBidXJzdFggPSB3aW5kb3cuaW5uZXJXaWR0aCAqIDAuNjU7XG4gICAgbGV0IGJ1cnN0WSA9IHdpbmRvdy5pbm5lckhlaWdodCAqIDAuNTY7XG4gICAgaWYgKGRvc3NpZXJFbCkge1xuICAgICAgY29uc3QgcmVjdCA9IGRvc3NpZXJFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGJ1cnN0WCA9IHJlY3QucmlnaHQgLSA5NTtcbiAgICAgIGJ1cnN0WSA9IHJlY3QuYm90dG9tIC0gNTI7XG4gICAgfVxuICAgIHRoaXMuZngudHJpZ2dlclN0YW1wQnVyc3QodmVyZGljdCwgYnVyc3RYLCBidXJzdFkpO1xuXG4gICAgdGhpcy5yZW5kZXIoKTtcblxuICAgIGNvbnN0IGlzQ29ycmVjdCA9IHZlcmRpY3QgPT09IGN1cnJlbnRDYXNlLmNvcnJlY3RWZXJkaWN0O1xuICAgIGNvbnN0IHBvaW50cyA9IGlzQ29ycmVjdCA/ICh0aGlzLmF0dGVtcHRzT25DdXJyZW50ID09PSAxID8gMTAwIDogNjApIDogMDtcblxuICAgIGlmICh0aGlzLnBlbmRpbmdUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnBlbmRpbmdUaW1lcik7XG4gICAgfVxuXG4gICAgdGhpcy5wZW5kaW5nVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnBlbmRpbmdUaW1lciA9IG51bGw7XG4gICAgICBpZiAoaXNDb3JyZWN0KSB7XG4gICAgICAgIHRoaXMucmVjb3JkQ2FzZVJlc3VsdChjdXJyZW50Q2FzZSwgdmVyZGljdCwgcG9pbnRzLCB0aGlzLmF0dGVtcHRzT25DdXJyZW50ID09PSAxKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q29ycmVjdCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5TnVkZ2UoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMubW9kYWwgPSB7XG4gICAgICAgIHR5cGU6ICdmZWVkYmFjaycsXG4gICAgICAgIHZlcmRpY3QsXG4gICAgICAgIGNvcnJlY3Q6IGlzQ29ycmVjdCxcbiAgICAgICAgcG9pbnRzLFxuICAgICAgICBjYXNlRGF0YTogY3VycmVudENhc2UsXG4gICAgICB9O1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9LCAzNjApO1xuICB9XG5cbiAgcHJpdmF0ZSByZWNvcmRDYXNlUmVzdWx0KFxuICAgIGNhc2VEYXRhOiBNb3ZpZVNjZW5lQ2FzZSxcbiAgICB2ZXJkaWN0OiBWZXJkaWN0VHlwZSxcbiAgICBwb2ludHM6IG51bWJlcixcbiAgICBmaXJzdFRyeUNvcnJlY3Q6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZXhpc3RpbmdJZHggPSB0aGlzLnNhdmUucmVzdWx0cy5maW5kSW5kZXgoKHIpID0+IHIuY2FzZUlkID09PSBjYXNlRGF0YS5pZCk7XG4gICAgY29uc3QgZW50cnk6IENhc2VSZXN1bHQgPSB7XG4gICAgICBjYXNlSWQ6IGNhc2VEYXRhLmlkLFxuICAgICAgZmlyc3RUcnlDb3JyZWN0LFxuICAgICAgZmluYWxWZXJkaWN0OiB2ZXJkaWN0LFxuICAgICAgYXR0ZW1wdHM6IHRoaXMuYXR0ZW1wdHNPbkN1cnJlbnQsXG4gICAgICBwb2ludHNFYXJuZWQ6IHBvaW50cyxcbiAgICB9O1xuXG4gICAgaWYgKGV4aXN0aW5nSWR4ID49IDApIHtcbiAgICAgIHRoaXMuc2F2ZS5yZXN1bHRzW2V4aXN0aW5nSWR4XSA9IGVudHJ5O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNhdmUucmVzdWx0cy5wdXNoKGVudHJ5KTtcbiAgICAgIHRoaXMuc2F2ZS5zY29yZSArPSBwb2ludHM7XG4gICAgfVxuXG4gICAgdGhpcy5zYXZlLmJlc3RTY29yZSA9IE1hdGgubWF4KHRoaXMuc2F2ZS5iZXN0U2NvcmUsIHRoaXMuc2F2ZS5zY29yZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TYXZlUmVxdWVzdGVkKHRoaXMuZ2V0U2F2ZVNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXRyeUN1cnJlbnRDYXNlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5tb2RhbCA9IHsgdHlwZTogJ25vbmUnIH07XG4gICAgdGhpcy5zdGFtcGVkVmVyZGljdCA9IG51bGw7XG4gICAgdGhpcy5zdGFtcExvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgbmV4dENhc2UoKTogdm9pZCB7XG4gICAgY29uc3QgY3VycmVudENhc2UgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgLy8gSWYgcGxheWVyIGNob3NlIFwiQ29udGludWUgQW55d2F5XCIgYWZ0ZXIgYSBtaXNncmFkZSwgcmVjb3JkIDAgcHRzIC8gbm90IGZpcnN0LXRyeVxuICAgIGlmICghdGhpcy5zYXZlLnJlc3VsdHMuc29tZSgocikgPT4gci5jYXNlSWQgPT09IGN1cnJlbnRDYXNlLmlkKSkge1xuICAgICAgdGhpcy5yZWNvcmRDYXNlUmVzdWx0KGN1cnJlbnRDYXNlLCB0aGlzLnN0YW1wZWRWZXJkaWN0IHx8ICdjcmVhdGl2ZScsIDAsIGZhbHNlKTtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsID0geyB0eXBlOiAnbm9uZScgfTtcbiAgICB0aGlzLnN0YW1wZWRWZXJkaWN0ID0gbnVsbDtcbiAgICB0aGlzLnN0YW1wTG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5hdHRlbXB0c09uQ3VycmVudCA9IDA7XG5cbiAgICBpZiAodGhpcy5zYXZlLmN1cnJlbnRDYXNlSW5kZXggKyAxIDwgTU9WSUVfU0NFTkVTLmxlbmd0aCkge1xuICAgICAgdGhpcy5zYXZlLmN1cnJlbnRDYXNlSW5kZXggKz0gMTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBhcGVyKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNhdmVSZXF1ZXN0ZWQodGhpcy5nZXRTYXZlU25hcHNob3QoKSk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgdGhpcy5tYXliZVRyaWdnZXJBdXRvVGVybUJyaWVmKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIENvbXBsZXRlZCBhbGwgMTIgc2NlbmVzIVxuICAgICAgY29uc3QgY29ycmVjdENvdW50ID0gdGhpcy5zYXZlLnJlc3VsdHMuZmlsdGVyKChyKSA9PiByLmZpcnN0VHJ5Q29ycmVjdCkubGVuZ3RoO1xuICAgICAgY29uc3QgYWNjID0gTWF0aC5yb3VuZCgoY29ycmVjdENvdW50IC8gTU9WSUVfU0NFTkVTLmxlbmd0aCkgKiAxMDApO1xuICAgICAgdGhpcy5zYXZlLmJlc3RBY2N1cmFjeSA9IE1hdGgubWF4KHRoaXMuc2F2ZS5iZXN0QWNjdXJhY3ksIGFjYyk7XG4gICAgICB0aGlzLnNhdmUuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlLmJlc3RTY29yZSwgdGhpcy5zYXZlLnNjb3JlKTtcbiAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRSdW5zICs9IDE7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblNhdmVSZXF1ZXN0ZWQodGhpcy5nZXRTYXZlU25hcHNob3QoKSk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdkaXBsb21hJztcbiAgICAgIHRoaXMuZGlwbG9tYVRhYiA9ICdkaXBsb21hJztcbiAgICAgIHRoaXMuYXVkaW8ucGxheUZhbmZhcmUoKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzY2llbnRpc3RQb3J0cmFpdFBhdGgoaWQ6IFNjaWVudGlzdElkKTogc3RyaW5nIHtcbiAgICByZXR1cm4gaWQgPT09ICd2ZWdhJyA/ICdhc3NldHMvc3ByaXRlcy9kcl92ZWdhLnBuZycgOiAnYXNzZXRzL3Nwcml0ZXMvcHJvZl9ub3ZhLnBuZyc7XG4gIH1cblxuICBwcml2YXRlIHNjaWVudGlzdE5hbWUoaWQ6IFNjaWVudGlzdElkKTogc3RyaW5nIHtcbiAgICByZXR1cm4gaWQgPT09ICd2ZWdhJyA/ICdEci4gVmVnYSBcdTIwMjIgTGVhZCBBc3Ryb3BoeXNpY2lzdCcgOiAnUHJvZi4gTm92YSBcdTIwMjIgT3JiaXRhbCBQaHlzaWNzIE1lbnRvcic7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMucmVuZGVyVGl0bGVTY3JlZW4oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdkaXBsb21hJykge1xuICAgICAgdGhpcy5yZW5kZXJEaXBsb21hU2NyZWVuKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJEZXNrV29ya3NwYWNlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlU2NyZWVuKCk6IHZvaWQge1xuICAgIGNvbnN0IGhhc01pZFJ1biA9XG4gICAgICB0aGlzLnNhdmUucmVzdWx0cy5sZW5ndGggPiAwICYmIHRoaXMuc2F2ZS5yZXN1bHRzLmxlbmd0aCA8IE1PVklFX1NDRU5FUy5sZW5ndGg7XG4gICAgY29uc3QgYmVzdFRleHQgPVxuICAgICAgdGhpcy5zYXZlLmNvbXBsZXRlZFJ1bnMgPiAwIHx8IHRoaXMuc2F2ZS5iZXN0U2NvcmUgPiAwXG4gICAgICAgID8gYEJlc3QgU2NvcmU6ICR7dGhpcy5zYXZlLmJlc3RTY29yZX0gcHRzIFx1MjAyMiBCZXN0IEFjY3VyYWN5OiAke3RoaXMuc2F2ZS5iZXN0QWNjdXJhY3l9JWBcbiAgICAgICAgOiAnMTIgT3JpZ2luYWwgU2NpLUZpIE1vdmllIFJlZWxzIFx1MjAyMiBLLTEyIEFzdHJvcGh5c2ljcyBMYWInO1xuXG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1vdmVybGF5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWJhZGdlXCI+XHUyNjA1IENPU01JQyBGSUxNIEJPQVJEIFx1MjAyMiBQSFlTSUNTIEVWSURFTkNFIERFU0sgXHUyNjA1PC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPkNvc21pYyBTY2VuZSBJbnNwZWN0b3I8L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3VidGl0bGVcIj5cbiAgICAgICAgICAgIFN0ZXAgaW50byB0aGUgYXN0cm9waHlzaWNzIGNvbnN1bHRhbnRcdTIwMTlzIGNoYWlyISBJbnNwZWN0IDEyIGRyYW1hdGljIHNjaS1maSBtb3ZpZSBzY2VuZXMsXG4gICAgICAgICAgICBjaGVjayB0aGUgcmVhbC13b3JsZCBzcGFjZSBwaHlzaWNzLCBhbmQgc2xhbSBkb3duIHlvdXIgdmVyZGljdCBzdGFtcC5cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWNhc3RcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hdmF0YXJcIj5cbiAgICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9kcl92ZWdhLnBuZ1wiIGFsdD1cIkRyLiBWZWdhXCI+XG4gICAgICAgICAgICAgIDxzcGFuPkRyLiBWZWdhPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYXZhdGFyXCI+XG4gICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvcHJvZl9ub3ZhLnBuZ1wiIGFsdD1cIlByb2YuIE5vdmFcIj5cbiAgICAgICAgICAgICAgPHNwYW4+UHJvZi4gTm92YTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1zdGFtcHMtcm93XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1pbmktcGlsbCBzcG90XCI+XHUyNzEzIFNjaWVudGlmaWNhbGx5IFNwb3QtT248L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1pbmktcGlsbCBjcmVhdGl2ZVwiPlx1MjYwNSBDcmVhdGl2ZSBMaWNlbnNlPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtaW5pLXBpbGwgYnJva2VuXCI+XHUyNzE1IFBoeXNpY3MgQnJva2VuPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXN0YXJ0LWdhbWVcIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCI+XG4gICAgICAgICAgICAgICR7aGFzTWlkUnVuID8gYENvbnRpbnVlIFJlZWwgJHt0aGlzLnNhdmUuY3VycmVudENhc2VJbmRleCArIDF9IC8gMTJgIDogJ1N0YXJ0IEluc3BlY3Rpb24nfVxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBoYXNNaWRSdW5cbiAgICAgICAgICAgICAgICA/ICc8YnV0dG9uIGlkPVwiYnRuLW5ldy1ydW5cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIj5OZXcgSW5zcGVjdGlvbjwvYnV0dG9uPidcbiAgICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWJlc3QtbWV0YVwiPiR7YmVzdFRleHR9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXN0YXJ0LWdhbWUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0TmV3T3JDb250aW51ZShmYWxzZSk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tbmV3LXJ1bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnROZXdPckNvbnRpbnVlKHRydWUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEZXNrV29ya3NwYWNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1vZGFsLnR5cGUgIT09ICdub25lJykge1xuICAgICAgdGhpcy5yb290LmlubmVySFRNTCA9IHRoaXMucmVuZGVyTW9kYWxIdG1sKCk7XG4gICAgICB0aGlzLmJpbmRNb2RhbEV2ZW50cygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3QgY29ycmVjdENvdW50ID0gdGhpcy5zYXZlLnJlc3VsdHMuZmlsdGVyKChyKSA9PiByLmZpcnN0VHJ5Q29ycmVjdCkubGVuZ3RoO1xuICAgIGNvbnN0IHJhbmsgPSBnZXRDb25zdWx0YW50UmFuayhjb3JyZWN0Q291bnQpO1xuICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQoKCh0aGlzLnNhdmUuY3VycmVudENhc2VJbmRleCArICh0aGlzLnN0YW1wZWRWZXJkaWN0ID8gMSA6IDApKSAvIE1PVklFX1NDRU5FUy5sZW5ndGgpICogMTAwKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIGNvbnN0IHRvb2xMYWJlbCA9IHRoaXMuZ2V0QWN0aXZlVG9vbExhYmVsKCk7XG5cbiAgICBjb25zdCBzdGFtcENsYXNzID0gdGhpcy5zdGFtcGVkVmVyZGljdCA/IGB2aXNpYmxlICR7dGhpcy5zdGFtcGVkVmVyZGljdH1gIDogJyc7XG4gICAgY29uc3Qgc3RhbXBMYWJlbCA9IHRoaXMuc3RhbXBlZFZlcmRpY3QgPyBWRVJESUNUX01FVEFbdGhpcy5zdGFtcGVkVmVyZGljdF0uc3RhbXBUZXh0IDogJyc7XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGhlYWRlciBjbGFzcz1cImh1ZC1iYXIgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtc3RhdFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5GaWxtIFJlZWw8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC12YWx1ZSBnb2xkXCI+JHtjLmlkfSAvICR7TU9WSUVfU0NFTkVTLmxlbmd0aH08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2dyZXNzLXdyYXBcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm9ncmVzcy10cmFja1wiPjxkaXYgY2xhc3M9XCJwcm9ncmVzcy1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke3BjdH0lXCI+PC9kaXY+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPkNvbnN1bHRhbnQgUmFuazwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXZhbHVlXCI+JHtyYW5rfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXN0YXRcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLWxhYmVsXCI+U2NvcmU8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC12YWx1ZSBlbWVyYWxkXCI+JHt0aGlzLnNhdmUuc2NvcmV9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cFwiPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tZ2xvc3NhcnlcIiBjbGFzcz1cImh1ZC1idG5cIiB0aXRsZT1cIk9wZW4gUGh5c2ljcyBHbG9zc2FyeVwiPlxuICAgICAgICAgICAgXHVEODNEXHVEQ0Q4IEdsb3NzYXJ5ICgke3RoaXMuc2F2ZS51bmxvY2tlZFRlcm1JZHMubGVuZ3RofSlcbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLW11dGVcIiBjbGFzcz1cImh1ZC1idG5cIiB0aXRsZT1cIlRvZ2dsZSBBdWRpb1wiPlxuICAgICAgICAgICAgJHttdXRlZCA/ICdcdUQ4M0RcdUREMDcgTXV0ZWQnIDogJ1x1RDgzRFx1REQwQSBTb3VuZCd9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9oZWFkZXI+XG5cbiAgICAgIDxtYWluIGNsYXNzPVwiZGVzay13b3Jrc3BhY2VcIj5cbiAgICAgICAgPHNlY3Rpb24gY2xhc3M9XCJyZWVsLWNhcmQgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVlbC1zcHJvY2tldHNcIj5cbiAgICAgICAgICAgIDxzcGFuPlx1RDgzQ1x1REY5RSAke2MuY2FzZUNvZGV9IFx1MjAyMiAke2MucmVsZWFzZVRhZ308L3NwYW4+XG4gICAgICAgICAgICA8c3Bhbj5UT09MOiAke3Rvb2xMYWJlbH08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJlZWwtZnJhbWUtd3JhcFwiPlxuICAgICAgICAgICAgPGltZyBjbGFzcz1cInJlZWwtZnJhbWUtaW1nXCIgc3JjPVwiJHtjLmltYWdlUGF0aH1cIiBhbHQ9XCIke2MuZmlsbVRpdGxlfSBzdG9yeWJvYXJkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVlbC1mcmFtZS1iYWRnZVwiPiR7Yy5zY2VuZVRpdGxlfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0ZWxlbWV0cnktc3RyaXBcIj5cbiAgICAgICAgICAgICR7Yy50ZWxlbWV0cnlcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAodCkgPT4gYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGVsZS1ib3ggJHt0LnN0YXR1c31cIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRlbGUtbGFiZWxcIj4ke3QubGFiZWx9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGVsZS12YWxcIj4ke3QudmFsdWV9JHt0LnVuaXQgPyAnICcgKyB0LnVuaXQgOiAnJ308L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgYFxuICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9zZWN0aW9uPlxuXG4gICAgICAgIDxzZWN0aW9uIGNsYXNzPVwiZG9zc2llci1jYXJkIGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRvc3NpZXItaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJkb3NzaWVyLWZpbG1cIj4ke2MuZmlsbVRpdGxlfTwvaDI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkb3NzaWVyLXNjZW5lLXN1YlwiPlNjZW5lOiAke2Muc2NlbmVUaXRsZX08L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJkb3NzaWVyLXRhZ1wiPkVWSURFTkNFICMke1N0cmluZyhjLmlkKS5wYWRTdGFydCgyLCAnMCcpfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxwIGNsYXNzPVwiZG9zc2llci1zeW5vcHNpc1wiPiR7Yy5zeW5vcHNpc308L3A+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2x1ZXMtYm94XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2x1ZXMtdGl0bGVcIj5cbiAgICAgICAgICAgICAgPHNwYW4+QXN0cm9waHlzaWNzIEV2aWRlbmNlIE5vdGVzPC9zcGFuPlxuICAgICAgICAgICAgICA8c3Bhbj5JbnNwZWN0IENhcmVmdWxseTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPHVsIGNsYXNzPVwiY2x1ZXMtbGlzdFwiPlxuICAgICAgICAgICAgICAke2MuZXZpZGVuY2VDbHVlcy5tYXAoKGNsdWUpID0+IGA8bGk+JHtjbHVlfTwvbGk+YCkuam9pbignJyl9XG4gICAgICAgICAgICA8L3VsPlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjbHVlcy10aXRsZVwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbTo2cHg7XCI+XG4gICAgICAgICAgICAgIDxzcGFuPlRhcCBhIFBoeXNpY3MgVGVybSBmb3IgSy0xMiBHdWlkZTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRlcm1zLXJvd1wiPlxuICAgICAgICAgICAgICAke2MuYWxsVGVybUlkc1xuICAgICAgICAgICAgICAgIC5maWx0ZXIoKGlkKSA9PiBHTE9TU0FSWV9URVJNU1tpZF0pXG4gICAgICAgICAgICAgICAgLm1hcCgoaWQpID0+IHtcbiAgICAgICAgICAgICAgICAgIGNvbnN0IGcgPSBHTE9TU0FSWV9URVJNU1tpZF07XG4gICAgICAgICAgICAgICAgICByZXR1cm4gYDxidXR0b24gY2xhc3M9XCJ0ZXJtLWNoaXBcIiBkYXRhLXRlcm09XCIke2lkfVwiPiR7Zy5pY29ufSAke2cuc2hvcnRMYWJlbH08L2J1dHRvbj5gO1xuICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhbXAtaW1wcmludCAke3N0YW1wQ2xhc3N9XCI+JHtzdGFtcExhYmVsfTwvZGl2PlxuICAgICAgICA8L3NlY3Rpb24+XG4gICAgICA8L21haW4+XG5cbiAgICAgIDxmb290ZXIgY2xhc3M9XCJzdGFtcC10cmF5IGludGVyYWN0aXZlXCI+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJzdGFtcC1idG4gc3BvdF9vblwiIGRhdGEtdmVyZGljdD1cInNwb3Rfb25cIiAke3RoaXMuc3RhbXBMb2NrZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwia2V5LWNhcFwiPjE8L3NwYW4+XG4gICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9zdGFtcF9zcG90X29uLnBuZ1wiIGFsdD1cIlNjaWVudGlmaWNhbGx5IFNwb3QtT24gU3RhbXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhbXAtYnRuLXRleHRcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhbXAtYnRuLXRpdGxlXCI+U2NpZW50aWZpY2FsbHkgU3BvdC1Pbjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhbXAtYnRuLXN1YlwiPkJhY2tlZCBieSByZWFsIGFzdHJvcGh5c2ljczwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9idXR0b24+XG5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInN0YW1wLWJ0biBjcmVhdGl2ZVwiIGRhdGEtdmVyZGljdD1cImNyZWF0aXZlXCIgJHt0aGlzLnN0YW1wTG9ja2VkID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImtleS1jYXBcIj4yPC9zcGFuPlxuICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvc3RhbXBfY3JlYXRpdmUucG5nXCIgYWx0PVwiQ3JlYXRpdmUgTGljZW5zZSBTdGFtcFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGFtcC1idG4tdGV4dFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFtcC1idG4tdGl0bGVcIj5DcmVhdGl2ZSBMaWNlbnNlPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFtcC1idG4tc3ViXCI+UmVhbCBpZGVhLCBzdHlsaXplZCBmb3IgZHJhbWE8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvYnV0dG9uPlxuXG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJzdGFtcC1idG4gYnJva2VuXCIgZGF0YS12ZXJkaWN0PVwiYnJva2VuXCIgJHt0aGlzLnN0YW1wTG9ja2VkID8gJ2Rpc2FibGVkJyA6ICcnfT5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImtleS1jYXBcIj4zPC9zcGFuPlxuICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvc3RhbXBfYnJva2VuLnBuZ1wiIGFsdD1cIlBoeXNpY3MgQnJva2VuIFN0YW1wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YW1wLWJ0bi10ZXh0XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YW1wLWJ0bi10aXRsZVwiPlBoeXNpY3MgQnJva2VuPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFtcC1idG4tc3ViXCI+QnJlYWtzIHJlYWwtd29ybGQgcGh5c2ljczwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9idXR0b24+XG4gICAgICA8L2Zvb3Rlcj5cblxuICAgICAgJHt0aGlzLnJlbmRlck1vZGFsSHRtbCgpfVxuICAgIGA7XG5cbiAgICAvLyBCaW5kIEhVRCBidXR0b25zXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tZ2xvc3NhcnknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLm9wZW5HbG9zc2FyeSgpKTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1tdXRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuXG4gICAgLy8gQmluZCB0ZXJtIGNoaXBzXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudGVybS1jaGlwJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkID0gYnRuLmRhdGFzZXQudGVybTtcbiAgICAgICAgaWYgKGlkKSB0aGlzLm9wZW5UZXJtTW9kYWwoaWQpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBCaW5kIHJ1YmJlciBzdGFtcHNcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zdGFtcC1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgdmVyZGljdCA9IGJ0bi5kYXRhc2V0LnZlcmRpY3QgYXMgVmVyZGljdFR5cGUgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICh2ZXJkaWN0KSB0aGlzLnN1Ym1pdFN0YW1wKHZlcmRpY3QpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBCaW5kIG1vZGFsIGNvbnRyb2xzXG4gICAgdGhpcy5iaW5kTW9kYWxFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTW9kYWxIdG1sKCk6IHN0cmluZyB7XG4gICAgaWYgKHRoaXMubW9kYWwudHlwZSA9PT0gJ25vbmUnKSByZXR1cm4gJyc7XG5cbiAgICBpZiAodGhpcy5tb2RhbC50eXBlID09PSAndHV0b3JpYWwnKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IFtcbiAgICAgICAge1xuICAgICAgICAgIHNjaWVudGlzdDogJ3ZlZ2EnIGFzIFNjaWVudGlzdElkLFxuICAgICAgICAgIGtpY2tlcjogJ09SSUVOVEFUSU9OIFx1MjAyMiBTVEVQIDEgT0YgMycsXG4gICAgICAgICAgdGl0bGU6ICdXZWxjb21lIHRvIHRoZSBDb3NtaWMgRmlsbSBCb2FyZCEnLFxuICAgICAgICAgIGJvZHk6ICdZb3UgYXJlIG91ciBuZXcgQXN0cm9waHlzaWNzIEZpbG0gQ29uc3VsdGFudCEgU3R1ZGlvIGRpcmVjdG9ycyBoYXZlIHNlbnQgdXMgMTIgZHJhbWF0aWMgc2NpLWZpIG1vdmllIHNjZW5lcy4gWW91ciBqb2IgaXMgdG8gY2hlY2sgZWFjaCBzY2VuZSBhZ2FpbnN0IHJlYWwgc3BhY2UgcGh5c2ljcy4nLFxuICAgICAgICAgIHRpcDogJ1JlYWQgdGhlIGZpbG0gc3Rvcnlib2FyZCBvbiB0aGUgbGVmdCBhbmQgdGhlIGV2aWRlbmNlIGRvc3NpZXIgb24gdGhlIHJpZ2h0IGJlZm9yZSBzdGFtcGluZy4nLFxuICAgICAgICAgIGN0YTogJ05leHQgU3RlcCBcdTIxOTInLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgc2NpZW50aXN0OiAnbm92YScgYXMgU2NpZW50aXN0SWQsXG4gICAgICAgICAga2lja2VyOiAnT1JJRU5UQVRJT04gXHUyMDIyIFNURVAgMiBPRiAzJyxcbiAgICAgICAgICB0aXRsZTogJ1VzZSBZb3VyIEV2aWRlbmNlICYgUGh5c2ljcyBHbG9zc2FyeScsXG4gICAgICAgICAgYm9keTogJ1doZW5ldmVyIGEgbmV3IGFzdHJvcGh5c2ljcyB0ZXJtIGFwcGVhcnNcdTIwMTRsaWtlIEdyYXZpdGF0aW9uYWwgTGVuc2luZyBvciBWYWN1dW1cdTIwMTRhIGZyaWVuZGx5IFBoeXNpY3MgQnJpZWYgcG9wcyB1cCB3aXRoIHBsYWluIEstMTIgZXhhbXBsZXMuIFlvdSBjYW4gYWxzbyB0YXAgYW55IGJsdWUgdGVybSBjaGlwIGFueXRpbWUhJyxcbiAgICAgICAgICB0aXA6ICdBcyB5b3UgY2xlYXIgcmVlbHMsIHlvdSB3aWxsIHVubG9jayB1cGdyYWRlZCBDb25zdWx0YW50IEluc3RydW1lbnRzIGxpa2UgUHJlc3N1cmUgU2Vuc29ycyBhbmQgT3JiaXRhbCBTY29wZXMuJyxcbiAgICAgICAgICBjdGE6ICdOZXh0IFN0ZXAgXHUyMTkyJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIHNjaWVudGlzdDogJ3ZlZ2EnIGFzIFNjaWVudGlzdElkLFxuICAgICAgICAgIGtpY2tlcjogJ09SSUVOVEFUSU9OIFx1MjAyMiBTVEVQIDMgT0YgMycsXG4gICAgICAgICAgdGl0bGU6ICdDaG9vc2UgWW91ciBSdWJiZXIgU3RhbXAhJyxcbiAgICAgICAgICBib2R5OiAnVGFwIG9uZSBvZiB0aGUgdGhyZWUgcnViYmVyIHN0YW1wcyBhdCB0aGUgYm90dG9tIG9mIHlvdXIgZGVzayAob3IgcHJlc3Mga2V5cyAxLCAyLCBvciAzKTogR3JlZW4gZm9yIFNjaWVudGlmaWNhbGx5IFNwb3QtT24sIEFtYmVyIGZvciBDcmVhdGl2ZSBMaWNlbnNlLCBvciBSZWQgZm9yIFBoeXNpY3MgQnJva2VuLicsXG4gICAgICAgICAgdGlwOiAnTm8gd29ycmllcyBpZiB5b3UgbWlzcyBvbmVcdTIwMTRQcm9mLiBOb3ZhIGFuZCBJIHdpbGwgd2FsayB0aHJvdWdoIHRoZSByZWFsIHNjaWVuY2Ugd2l0aCB5b3UhJyxcbiAgICAgICAgICBjdGE6IFwiTGV0J3MgSW5zcGVjdCBSZWVsIDEhXCIsXG4gICAgICAgIH0sXG4gICAgICBdO1xuICAgICAgY29uc3QgcyA9IHN0ZXBzW3RoaXMubW9kYWwuc3RlcF07XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjaWVudGlzdC1yb3dcIj5cbiAgICAgICAgICAgICAgPGltZyBjbGFzcz1cInNjaWVudGlzdC1wb3J0cmFpdFwiIHNyYz1cIiR7dGhpcy5zY2llbnRpc3RQb3J0cmFpdFBhdGgocy5zY2llbnRpc3QpfVwiIGFsdD1cIlNjaWVudGlzdCBNZW50b3JcIj5cbiAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+JHtzLmtpY2tlcn08L2Rpdj5cbiAgICAgICAgICAgICAgICA8aDMgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7cy50aXRsZX08L2gzPlxuICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtYm9keVwiPiR7cy5ib2R5fTwvcD5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYW5hbG9neS1ib3hcIj48c3Ryb25nPkNvbnN1bHRhbnQgVGlwOjwvc3Ryb25nPiAke3MudGlwfTwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi10dXQtc2tpcFwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiPlNraXAgR3VpZGU8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi10dXQtbmV4dFwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj4ke3MuY3RhfTwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5tb2RhbC50eXBlID09PSAndGVybV9icmllZicpIHtcbiAgICAgIGNvbnN0IHRlcm1JZCA9IHRoaXMubW9kYWwudGVybUlkc1t0aGlzLm1vZGFsLnRlcm1JbmRleF07XG4gICAgICBjb25zdCB0ZXJtID0gR0xPU1NBUllfVEVSTVNbdGVybUlkXTtcbiAgICAgIGlmICghdGVybSkgcmV0dXJuICcnO1xuICAgICAgY29uc3QgaGFzTW9yZSA9IHRoaXMubW9kYWwudGVybUluZGV4ICsgMSA8IHRoaXMubW9kYWwudGVybUlkcy5sZW5ndGg7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPlxuICAgICAgICAgICAgICAke3RoaXMubW9kYWwuYXV0b1RyaWdnZXJlZCA/ICdORVcgQVNUUk9QSFlTSUNTIENPTkNFUFQgVU5MT0NLRUQnIDogJ0ZJRUxEIEdMT1NTQVJZIEJSSUVGJ31cbiAgICAgICAgICAgICAgJHt0aGlzLm1vZGFsLnRlcm1JZHMubGVuZ3RoID4gMSA/IGAgXHUyMDIyICR7dGhpcy5tb2RhbC50ZXJtSW5kZXggKyAxfSAvICR7dGhpcy5tb2RhbC50ZXJtSWRzLmxlbmd0aH1gIDogJyd9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxoMyBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHt0ZXJtLmljb259ICR7dGVybS50ZXJtfTwvaDM+XG4gICAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke3Rlcm0uc2ltcGxlRGVmaW5pdGlvbn08L3A+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYW5hbG9neS1ib3hcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz5FdmVyeWRheSBBbmFsb2d5Ojwvc3Ryb25nPiAke3Rlcm0uZXZlcnlkYXlBbmFsb2d5fVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmFjdC1ib3hcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz5SZWFsLVdvcmxkIFNwYWNlIEZhY3Q6PC9zdHJvbmc+ICR7dGVybS5yZWFsV29ybGRGYWN0fVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXRlcm0tbmV4dFwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5cbiAgICAgICAgICAgICAgICAke2hhc01vcmUgPyAnTmV4dCBDb25jZXB0IFx1MjE5MicgOiAnR290IEl0ISBCYWNrIHRvIERlc2snfVxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubW9kYWwudHlwZSA9PT0gJ2ZlZWRiYWNrJykge1xuICAgICAgY29uc3QgeyBjb3JyZWN0LCB2ZXJkaWN0LCBwb2ludHMsIGNhc2VEYXRhIH0gPSB0aGlzLm1vZGFsO1xuICAgICAgY29uc3QgbWV0YSA9IFZFUkRJQ1RfTUVUQVt2ZXJkaWN0XTtcbiAgICAgIGNvbnN0IGNvcnJlY3RNZXRhID0gVkVSRElDVF9NRVRBW2Nhc2VEYXRhLmNvcnJlY3RWZXJkaWN0XTtcbiAgICAgIGNvbnN0IGlzTGFzdCA9IHRoaXMuc2F2ZS5jdXJyZW50Q2FzZUluZGV4ICsgMSA+PSBNT1ZJRV9TQ0VORVMubGVuZ3RoO1xuXG4gICAgICByZXR1cm4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjaWVudGlzdC1yb3dcIj5cbiAgICAgICAgICAgICAgPGltZyBjbGFzcz1cInNjaWVudGlzdC1wb3J0cmFpdFwiIHNyYz1cIiR7dGhpcy5zY2llbnRpc3RQb3J0cmFpdFBhdGgoY2FzZURhdGEubGVhZFNjaWVudGlzdCl9XCIgYWx0PVwiU2NpZW50aXN0IEZlZWRiYWNrXCI+XG4gICAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPiR7dGhpcy5zY2llbnRpc3ROYW1lKGNhc2VEYXRhLmxlYWRTY2llbnRpc3QpfTwvZGl2PlxuICAgICAgICAgICAgICAgIDxoMyBjbGFzcz1cIm1vZGFsLXRpdGxlXCIgc3R5bGU9XCJjb2xvcjoke2NvcnJlY3QgPyAnIzZlZTdiNycgOiAnI2ZjZDM0ZCd9XCI+XG4gICAgICAgICAgICAgICAgICAke2NvcnJlY3QgPyBgXHUyNzEzIEdyZWF0IENhbGwhICgrJHtwb2ludHN9IHB0cylgIDogJ0xldFx1MjAxOXMgRG91YmxlLUNoZWNrIHRoZSBQaHlzaWNzISd9XG4gICAgICAgICAgICAgICAgPC9oMz5cbiAgICAgICAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj5cbiAgICAgICAgICAgICAgICAgICR7Y29ycmVjdCA/IGNhc2VEYXRhLmNvcnJlY3RGZWVkYmFjayA6IGNhc2VEYXRhLmdlbnRsZUNvcnJlY3Rpb259XG4gICAgICAgICAgICAgICAgPC9wPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmYWN0LWJveFwiPlxuICAgICAgICAgICAgICAgICAgPHN0cm9uZz5Zb3UgU3RhbXBlZDo8L3N0cm9uZz4gJHttZXRhLmxhYmVsfVxuICAgICAgICAgICAgICAgICAgJHtjb3JyZWN0ID8gJycgOiBgPGJyPjxzdHJvbmc+VGFyZ2V0IFZlcmRpY3Q6PC9zdHJvbmc+ICR7Y29ycmVjdE1ldGEubGFiZWx9YH1cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgICAgY29ycmVjdCAmJiBjYXNlRGF0YS5jb25zdWx0YW50VG9vbFVubG9ja1xuICAgICAgICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwidG9vbC11bmxvY2stYmFubmVyXCI+XG4gICAgICAgICAgICAgICAgICAgICAgICA8c3Ryb25nPlx1MjYwNSBORVcgQ09OU1VMVEFOVCBUT09MIFVOTE9DS0VEOiAke2Nhc2VEYXRhLmNvbnN1bHRhbnRUb29sVW5sb2NrLm5hbWV9PC9zdHJvbmc+PGJyPlxuICAgICAgICAgICAgICAgICAgICAgICAgJHtjYXNlRGF0YS5jb25zdWx0YW50VG9vbFVubG9jay5kZXNjcmlwdGlvbn1cbiAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgIGNvcnJlY3RcbiAgICAgICAgICAgICAgICAgID8gYDxidXR0b24gaWQ9XCJidG4tbmV4dC1jYXNlXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiPiR7aXNMYXN0ID8gJ0NsYWltIE1hc3RlciBEaXBsb21hISBcdTI2MDUnIDogJ05leHQgRmlsbSBSZWVsIFx1MjE5Mid9PC9idXR0b24+YFxuICAgICAgICAgICAgICAgICAgOiBgPGJ1dHRvbiBpZD1cImJ0bi1yZXRyeS1zdGFtcFwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5UcnkgQ29ycmVjdCBTdGFtcDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1uZXh0LWNhc2VcIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIj4ke2lzTGFzdCA/ICdGaW5pc2ggSW5zcGVjdGlvbicgOiAnQ29udGludWUgQW55d2F5IFx1MjE5Mid9PC9idXR0b24+YFxuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGlmICh0aGlzLm1vZGFsLnR5cGUgPT09ICdnbG9zc2FyeScpIHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gbmV3IFNldCh0aGlzLnNhdmUudW5sb2NrZWRUZXJtSWRzKTtcbiAgICAgIGNvbnN0IGl0ZW1zID0gR0xPU1NBUllfT1JERVIuZmlsdGVyKChpZCkgPT4gdW5sb2NrZWQuaGFzKGlkKSkubWFwKChpZCkgPT4gR0xPU1NBUllfVEVSTVNbaWRdKTtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIHdpZGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5LLTEyIEFTVFJPUEhZU0lDUyBGSUVMRCBIQU5EQk9PSzwvZGl2PlxuICAgICAgICAgICAgPGgzIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5VbmxvY2tlZCBQaHlzaWNzIEdsb3NzYXJ5ICgke2l0ZW1zLmxlbmd0aH0gLyAke0dMT1NTQVJZX09SREVSLmxlbmd0aH0pPC9oMz5cbiAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgIGl0ZW1zLmxlbmd0aCA9PT0gMFxuICAgICAgICAgICAgICAgID8gJzxwIGNsYXNzPVwibW9kYWwtYm9keVwiPkluc3BlY3QgZmlsbSByZWVscyB0byB1bmxvY2sgcGxhaW4tbGFuZ3VhZ2UgcGh5c2ljcyBjb25jZXB0cyBoZXJlITwvcD4nXG4gICAgICAgICAgICAgICAgOiBgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWdyaWRcIj5cbiAgICAgICAgICAgICAgICAgICAgJHtpdGVtc1xuICAgICAgICAgICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgICAgICAgICAodCkgPT4gYFxuICAgICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgICAgICAgICAgICAgICAgICA8aDQ+JHt0Lmljb259ICR7dC50ZXJtfTwvaDQ+XG4gICAgICAgICAgICAgICAgICAgICAgICA8cD4ke3Quc2ltcGxlRGVmaW5pdGlvbn08L3A+XG4gICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIGBcbiAgICAgICAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1jbG9zZS1tb2RhbFwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIj5DbG9zZSBHbG9zc2FyeTwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICByZXR1cm4gJyc7XG4gIH1cblxuICBwcml2YXRlIGJpbmRNb2RhbEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi10dXQtc2tpcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2tpcFR1dG9yaWFsKCkpO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXR1dC1uZXh0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hZHZhbmNlVHV0b3JpYWwoKSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tdGVybS1uZXh0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hZHZhbmNlVGVybUJyaWVmKCkpO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJldHJ5LXN0YW1wJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5yZXRyeUN1cnJlbnRDYXNlKCkpO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW5leHQtY2FzZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMubmV4dENhc2UoKSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2xvc2UtbW9kYWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlTW9kYWwoKSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckRpcGxvbWFTY3JlZW4oKTogdm9pZCB7XG4gICAgY29uc3QgZmlyc3RUcnlDb3JyZWN0ID0gdGhpcy5zYXZlLnJlc3VsdHMuZmlsdGVyKChyKSA9PiByLmZpcnN0VHJ5Q29ycmVjdCkubGVuZ3RoO1xuICAgIGNvbnN0IGFjY3VyYWN5ID0gTWF0aC5yb3VuZCgoZmlyc3RUcnlDb3JyZWN0IC8gTU9WSUVfU0NFTkVTLmxlbmd0aCkgKiAxMDApO1xuICAgIGNvbnN0IHJhbmsgPSBnZXRDb25zdWx0YW50UmFuayhmaXJzdFRyeUNvcnJlY3QpO1xuXG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCB3aWRlXCI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDsganVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47IGFsaWduLWl0ZW1zOmNlbnRlcjsgZ2FwOjEwcHg7IGZsZXgtd3JhcDp3cmFwOyBtYXJnaW4tYm90dG9tOjEycHg7XCI+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+QUxMIDEyIEZJTE0gUkVFTFMgSU5TUEVDVEVEPC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCIgc3R5bGU9XCJtYXJnaW46MDtcIj5HcmFkdWF0aW9uICYgU3BhY2UgRmFjdHMgQXJjaGl2ZTwvaDI+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7IGdhcDo4cHg7XCI+XG4gICAgICAgICAgICAgIDxidXR0b24gaWQ9XCJ0YWItZGlwbG9tYVwiIGNsYXNzPVwiJHt0aGlzLmRpcGxvbWFUYWIgPT09ICdkaXBsb21hJyA/ICdidG4tcHJpbWFyeScgOiAnYnRuLXNlY29uZGFyeSd9XCIgc3R5bGU9XCJmb250LXNpemU6MTRweDsgcGFkZGluZzo4cHggMTRweDsgbWluLWhlaWdodDo0MHB4O1wiPlxuICAgICAgICAgICAgICAgIFx1RDgzQ1x1REZDNiBEaXBsb21hXG4gICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIGlkPVwidGFiLWZhY3RzXCIgY2xhc3M9XCIke3RoaXMuZGlwbG9tYVRhYiA9PT0gJ2ZhY3RzJyA/ICdidG4tcHJpbWFyeScgOiAnYnRuLXNlY29uZGFyeSd9XCIgc3R5bGU9XCJmb250LXNpemU6MTRweDsgcGFkZGluZzo4cHggMTRweDsgbWluLWhlaWdodDo0MHB4O1wiPlxuICAgICAgICAgICAgICAgIFx1RDgzRFx1REU4MCAxMiBTcGFjZSBGYWN0c1xuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIHRoaXMuZGlwbG9tYVRhYiA9PT0gJ2RpcGxvbWEnXG4gICAgICAgICAgICAgID8gYFxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaXBsb21hLXBhcGVyXCI+XG4gICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTsgZm9udC1zaXplOjEycHg7IGxldHRlci1zcGFjaW5nOjAuMTRlbTsgY29sb3I6IzdjNTgxMjtcIj5cbiAgICAgICAgICAgICAgICAgICAgQ09TTUlDIEZJTE0gQk9BUkQgXHUyMDIyIEFDQURFTVkgT0YgQVNUUk9QSFlTSUNTXG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxoMiBzdHlsZT1cIm1hcmdpbjo4cHggMCA0cHg7IGZvbnQtc2l6ZTpjbGFtcCgyNHB4LCA0dncsIDM0cHgpOyBjb2xvcjojMTMxYzMxO1wiPlxuICAgICAgICAgICAgICAgICAgICBNYXN0ZXIgQ29uc3VsdGFudCBEaXBsb21hXG4gICAgICAgICAgICAgICAgICA8L2gyPlxuICAgICAgICAgICAgICAgICAgPHAgc3R5bGU9XCJtYXJnaW46MCAwIDhweDsgZm9udC1zaXplOjE1cHg7IGNvbG9yOiMzMzQxNTU7XCI+XG4gICAgICAgICAgICAgICAgICAgIEF3YXJkZWQgZm9yIGNvbXBsZXRpbmcgYWxsIDEyIHNjaS1maSBwaHlzaWNzIGluc3BlY3Rpb25zIHdpdGggc2NpZW50aWZpYyBjdXJpb3NpdHkgYW5kIHByZWNpc2lvbi5cbiAgICAgICAgICAgICAgICAgIDwvcD5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaXBsb21hLXNlYWxcIj5cdTI2MDUgUkFOSyBFQVJORUQ6ICR7cmFuay50b1VwcGVyQ2FzZSgpfSBcdTI2MDU8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaXBsb21hLXN0YXRzXCI+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaXBsb21hLXN0YXRcIj5cbiAgICAgICAgICAgICAgICAgICAgICA8c3Ryb25nPiR7dGhpcy5zYXZlLnNjb3JlfTwvc3Ryb25nPlxuICAgICAgICAgICAgICAgICAgICAgIDxzcGFuPkZpbmFsIFNjb3JlPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRpcGxvbWEtc3RhdFwiPlxuICAgICAgICAgICAgICAgICAgICAgIDxzdHJvbmc+JHthY2N1cmFjeX0lPC9zdHJvbmc+XG4gICAgICAgICAgICAgICAgICAgICAgPHNwYW4+Rmlyc3QtVHJ5IEFjY3VyYWN5PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRpcGxvbWEtc3RhdFwiPlxuICAgICAgICAgICAgICAgICAgICAgIDxzdHJvbmc+JHtmaXJzdFRyeUNvcnJlY3R9IC8gMTI8L3N0cm9uZz5cbiAgICAgICAgICAgICAgICAgICAgICA8c3Bhbj5TcG90LU9uIEdyYWRlczwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxwIHN0eWxlPVwibWFyZ2luOjZweCAwIDA7IGZvbnQtc2l6ZToxMy41cHg7IGNvbG9yOiM0NzU1Njk7XCI+XG4gICAgICAgICAgICAgICAgICAgIFNpZ25lZCBieSA8c3Ryb25nPkRyLiBWZWdhPC9zdHJvbmc+ICYgPHN0cm9uZz5Qcm9mLiBOb3ZhPC9zdHJvbmc+IFx1MjAxNCBDb3NtaWMgRmlsbSBCb2FyZCBNZW50b3JzXG4gICAgICAgICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIGBcbiAgICAgICAgICAgICAgOiBgXG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZhY3RzLXN1bW1hcnktbGlzdFwiPlxuICAgICAgICAgICAgICAgICAgJHtNT1ZJRV9TQ0VORVMubWFwKChtKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHZtID0gVkVSRElDVF9NRVRBW20uY29ycmVjdFZlcmRpY3RdO1xuICAgICAgICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmYWN0LXJvd1wiPlxuICAgICAgICAgICAgICAgICAgICAgICAgPHN0cm9uZz4jJHttLmlkfSAke20uZmlsbVRpdGxlfTwvc3Ryb25nPlxuICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJjb2xvcjoke3ZtLmNvbG9ySGV4fTsgZm9udC13ZWlnaHQ6NzAwOyBtYXJnaW4tbGVmdDo2cHg7XCI+WyR7dm0ubGFiZWx9XTwvc3Bhbj48YnI+XG4gICAgICAgICAgICAgICAgICAgICAgICAke20ucmVhbFdvcmxkU3VtbWFyeUZhY3R9XG4gICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICAgIGA7XG4gICAgICAgICAgICAgICAgICB9KS5qb2luKCcnKX1cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgYFxuICAgICAgICAgIH1cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXByaW50LWRpcGxvbWFcIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIj5cdUQ4M0RcdUREQTggUHJpbnQgLyBTYXZlPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXBsYXktYWdhaW5cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCI+SW5zcGVjdCBBZ2FpbjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3RhYi1kaXBsb21hJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZGlwbG9tYVRhYiA9ICdkaXBsb21hJztcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyN0YWItZmFjdHMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5kaXBsb21hVGFiID0gJ2ZhY3RzJztcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tcHJpbnQtZGlwbG9tYScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB3aW5kb3cucHJpbnQoKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1wbGF5LWFnYWluJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydE5ld09yQ29udGludWUodHJ1ZSk7XG4gICAgfSk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDRVosTUFBTSxlQUFpQztBQUFBLElBQzVDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxVQUNFO0FBQUEsTUFDRixlQUFlO0FBQUEsUUFDYjtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsTUFDQSxXQUFXO0FBQUEsUUFDVCxFQUFFLE9BQU8sZ0JBQWdCLE9BQU8sUUFBUSxNQUFNLFdBQU0sUUFBUSxTQUFTO0FBQUEsUUFDckUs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
