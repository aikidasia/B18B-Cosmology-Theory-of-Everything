import { MovieSceneCase } from '../types';

export const MOVIE_SCENES: MovieSceneCase[] = [
  {
    id: 1,
    caseCode: 'REEL-01',
    filmTitle: "Singularity's Halo",
    sceneTitle: 'Lensed Black Hole Horizon',
    releaseTag: 'HARD SCI-FI EPIC • SCENE 14',
    imageKey: 'scene_01',
    imagePath: 'assets/scenes/scene_01.png',
    synopsis:
      'An explorer vessel approaches a supermassive spinning black hole. The glowing golden accretion disk appears wrapped both above AND below the dark shadow, forming a luminous cosmic halo.',
    evidenceClues: [
      'Light from the far side of the accretion disk bends over and under the black hole via Gravitational Lensing.',
      'The physics team ray-traced real Einstein general relativity equations to render the halo.',
    ],
    telemetry: [
      { label: 'GRAVITY WELL', value: '100M', unit: 'M☉', status: 'normal' },
      { label: 'LIGHT BENDING', value: 'VERIFIED', status: 'normal' },
      { label: 'RAY-TRACED', value: 'RELATIVITY', status: 'normal' },
    ],
    correctVerdict: 'spot_on',
    newTermIds: ['gravitational_lensing', 'accretion_disk'],
    allTermIds: ['gravitational_lensing', 'accretion_disk'],
    leadScientist: 'vega',
    correctFeedback:
      'Spot-on verdict! Extreme gravity curves light from behind the black hole up over the top and under the bottom, creating that iconic glowing halo.',
    gentleCorrection:
      'That glowing double-ring looks wild, right? Surprisingly, it is Scientifically Spot-On! Extreme Gravitational Lensing bends light from behind the black hole so we see the far side of the Accretion Disk above and below it.',
    realWorldSummaryFact:
      'Black holes bend space so strongly that light from behind them curves over the top and bottom, creating a glowing halo.',
  },
  {
    id: 2,
    caseCode: 'REEL-02',
    filmTitle: 'The Beltward Flip',
    sceneTitle: 'Midpoint Braking Burn',
    releaseTag: 'ORBITAL THRILLER • SCENE 08',
    imageKey: 'scene_02',
    imagePath: 'assets/scenes/scene_02.png',
    synopsis:
      'Halfway to an outer-system colony, the crew straps in as their frigate cuts thrust, flips 180 degrees nose-to-tail, and fires its main fusion drive directly toward their destination to slow down.',
    evidenceClues: [
      'Accelerating at 1g Constant Thrust for half the trip gives the crew comfortable Earth-like gravity.',
      'With zero air drag in space, a midpoint Flip-and-Burn is the real way to brake.',
    ],
    telemetry: [
      { label: 'THRUST ACCEL', value: '9.8', unit: 'm/s² (1g)', status: 'normal' },
      { label: 'MIDPOINT TURN', value: '180°', status: 'normal' },
      { label: 'AIR DRAG', value: '0.00', unit: 'N', status: 'normal' },
    ],
    correctVerdict: 'spot_on',
    newTermIds: ['one_g_thrust', 'flip_and_burn'],
    allTermIds: ['one_g_thrust', 'flip_and_burn'],
    leadScientist: 'nova',
    correctFeedback:
      'Brilliant call! In frictionless space, you cannot just coast to a stop—flipping halfway and braking at 1g gives you artificial gravity the whole ride!',
    gentleCorrection:
      'Good instinct to double-check! Firing engines toward your destination looks backward on Earth, but in space it is Scientifically Spot-On. Without air drag, Flip-and-Burn deceleration is how ships brake while keeping 1g Thrust.',
    realWorldSummaryFact:
      'In frictionless space, spacecraft accelerate halfway and then flip 180° to fire their engines forward as brakes.',
  },
  {
    id: 3,
    caseCode: 'REEL-03',
    filmTitle: 'Red Gale Protocol',
    sceneTitle: 'Catastrophic Mars Dust Storm',
    releaseTag: 'PLANETARY SURVIVAL • SCENE 03',
    imageKey: 'scene_03',
    imagePath: 'assets/scenes/scene_03.png',
    synopsis:
      'A howling 110 mph dust storm slams into a Mars outpost, flinging heavy metal dishes through the air and violently tilting a multi-ton ascent rocket nearly onto its side.',
    evidenceClues: [
      'Mars has an ultra-thin atmosphere—less than 1% of Earth’s Atmospheric Pressure.',
      'Even at 110 mph, so few air molecules hit the rocket that the wind feels like a gentle 10 mph Earth breeze.',
    ],
    telemetry: [
      { label: 'AIR PRESSURE', value: '0.6', unit: 'kPa (~1%)', status: 'alert' },
      { label: 'WIND SPEED', value: '110', unit: 'mph', status: 'warning' },
      { label: 'ACTUAL FORCE', value: 'GENTLE', unit: 'BREEZE', status: 'alert' },
    ],
    correctVerdict: 'broken',
    newTermIds: ['atmospheric_pressure'],
    allTermIds: ['atmospheric_pressure'],
    leadScientist: 'vega',
    correctFeedback:
      'Physics Broken—nailed it! Mars dust storms can darken the sky for weeks, but the razor-thin air simply cannot pack enough punch to topple a heavy rocket.',
    gentleCorrection:
      'Great eye for drama! While Mars really does have planet-wide dust storms, this scene is Physics Broken: Mars Atmospheric Pressure is under 1% of Earth’s, so a 110 mph Martian gale feels like a light breeze and could never tip a rocket.',
    realWorldSummaryFact:
      'Mars air is ~100× thinner than Earth’s, so even fierce Martian dust storms feel like a soft breeze and cannot knock over rockets.',
    consultantToolUnlock: {
      name: 'Vacuum & Pressure Sensor',
      description: 'Now calibrated on your desk! Watch the kPa pressure & sound-medium gauges on upcoming cases.',
    },
  },
  {
    id: 4,
    caseCode: 'REEL-04',
    filmTitle: 'Starlight Armada: Vacuum Volley',
    sceneTitle: 'Roaring Deep-Space Broadside',
    releaseTag: 'GALACTIC OPERA • SCENE 22',
    imageKey: 'scene_04',
    imagePath: 'assets/scenes/scene_04.png',
    synopsis:
      'Starfighters scream past the camera with deafening engine roars while neon laser bolts go "PEW-PEW!" and an exploding cruiser shakes the stars with a thunderous boom.',
    evidenceClues: [
      'Deep space is a near-perfect Vacuum with virtually no air molecules.',
      'Sound Waves require a physical medium (like air or metal) to travel—so space battles are dead silent outside the hull.',
    ],
    telemetry: [
      { label: 'PRESSURE', value: '0.000', unit: 'kPa', status: 'alert' },
      { label: 'SOUND MEDIUM', value: 'NONE', status: 'alert' },
      { label: 'AUDIO LEVEL', value: '120', unit: 'dB (ERROR)', status: 'alert' },
    ],
    correctVerdict: 'broken',
    newTermIds: ['vacuum', 'sound_waves'],
    allTermIds: ['vacuum', 'sound_waves'],
    leadScientist: 'nova',
    correctFeedback:
      'Stamp of truth! Loud laser pews and booming explosions in empty space definitely break physics—even though they sure sound exciting in a theater!',
    gentleCorrection:
      'It is easy to get swept up in awesome movie sound design! Scientifically, this one is Physics Broken: Sound Waves need molecules to vibrate, so the Vacuum of Space makes outside explosions completely silent.',
    realWorldSummaryFact:
      'Because outer space is a vacuum with no air to carry sound waves, explosions and flybys outside a spacecraft are completely silent.',
  },
  {
    id: 5,
    caseCode: 'REEL-05',
    filmTitle: 'Zero-G Tether',
    sceneTitle: 'Toolbox Recoil Rescue',
    releaseTag: 'ORBITAL DRAMA • SCENE 11',
    imageKey: 'scene_05',
    imagePath: 'assets/scenes/scene_05.png',
    synopsis:
      'Stranded a few meters from the airlock with an empty jetpack, an astronaut hurls a heavy metal toolbox directly away from the station—gliding smoothly backward toward the hatch.',
    evidenceClues: [
      'Conservation of Momentum guarantees every push creates an equal and opposite reaction.',
      'Throwing mass one way sends the astronaut drifting in the exact opposite direction.',
    ],
    telemetry: [
      { label: 'GRAVITY', value: '0.00', unit: 'g (FREEFALL)', status: 'normal' },
      { label: 'ACTION/REACTION', value: 'EQUAL', status: 'normal' },
      { label: 'NET MOMENTUM', value: 'CONSERVED', status: 'normal' },
    ],
    correctVerdict: 'spot_on',
    newTermIds: ['conservation_momentum'],
    allTermIds: ['conservation_momentum', 'vacuum'],
    leadScientist: 'vega',
    correctFeedback:
      'Exact physics! Newton’s Third Law saves the day—throwing that heavy toolbox away gives the astronaut opposite momentum right back to the hatch.',
    gentleCorrection:
      'Nice try—this rescue actually works in real life! It is Scientifically Spot-On thanks to Conservation of Momentum: pushing the toolbox one way pushes the astronaut in the exact opposite direction.',
    realWorldSummaryFact:
      'In microgravity, throwing an object away from you pushes you in the exact opposite direction (Newton’s Third Law).',
  },
  {
    id: 6,
    caseCode: 'REEL-06',
    filmTitle: 'Hyper-Freeze Airlock',
    sceneTitle: 'One-Second Flash Freeze',
    releaseTag: 'DEEP-SPACE SUSPENSE • SCENE 17',
    imageKey: 'scene_06',
    imagePath: 'assets/scenes/scene_06.png',
    synopsis:
      'When an airlock hatch pops open to deep space, jagged blue icicles instantly encase a floating wrench and freeze the entire viewport solid in less than a single second.',
    evidenceClues: [
      'Space is cold, but a Vacuum has no freezing air or water to conduct heat away quickly.',
      'Objects in space cool very slowly via Radiative Cooling—like soup inside a vacuum thermos!',
    ],
    telemetry: [
      { label: 'HEAT LOSS MODE', value: 'RADIATION', status: 'warning' },
      { label: 'COOLING RATE', value: 'SLOW', unit: 'MINUTES+', status: 'alert' },
      { label: 'INSTANT ICE', value: 'IMPOSSIBLE', status: 'alert' },
    ],
    correctVerdict: 'broken',
    newTermIds: ['radiative_cooling'],
    allTermIds: ['radiative_cooling', 'vacuum'],
    leadScientist: 'nova',
    correctFeedback:
      'Great catch! Space acts like a giant vacuum thermos—you would not flash-freeze into an instant popsicle in one second!',
    gentleCorrection:
      'Space has a chilly reputation, so this myth fools lots of people! It is actually Physics Broken: without cold air touching you, Radiative Cooling takes many minutes—a Vacuum insulates heat rather than flash-freezing.',
    realWorldSummaryFact:
      'Space is a vacuum insulator—objects lose heat slowly by infrared radiation rather than flash-freezing in a second.',
    consultantToolUnlock: {
      name: 'Orbital Vector Telemetry',
      description: 'Vector speed & g-force tracking unlocked! Use it to inspect gravity assists and spinning stations.',
    },
  },
  {
    id: 7,
    caseCode: 'REEL-07',
    filmTitle: 'Orbital Slingshot',
    sceneTitle: 'Gas Giant Gravity Boost',
    releaseTag: 'EXPLORATION CHRONICLE • SCENE 19',
    imageKey: 'scene_07',
    imagePath: 'assets/scenes/scene_07.png',
    synopsis:
      'Low on fuel, the mission navigator plots a tight curved pass behind a massive moving gas giant. Without firing its thrusters, the probe whips around and exits much faster toward the outer rim.',
    evidenceClues: [
      'A Gravity Assist borrows a tiny bit of the planet’s own orbital momentum around the Sun.',
      'Real missions like Voyager and Cassini used this exact maneuver to explore the outer planets.',
    ],
    telemetry: [
      { label: 'FUEL USED', value: '0.0', unit: 'kg', status: 'normal' },
      { label: 'DELTA-V GAIN', value: '+8.4', unit: 'km/s', status: 'normal' },
      { label: 'ORBITAL ARC', value: 'HYPERBOLIC', status: 'normal' },
    ],
    correctVerdict: 'spot_on',
    newTermIds: ['gravity_assist'],
    allTermIds: ['gravity_assist', 'conservation_momentum'],
    leadScientist: 'vega',
    correctFeedback:
      'Spot-on navigation! Real space agencies use planetary gravity assists all the time to gain huge speed boosts for free.',
    gentleCorrection:
      'Getting speed without burning fuel sounds like magic, doesn’t it? Yet it is Scientifically Spot-On! A Gravity Assist steals a microscopic slice of the moving planet’s orbital energy to slingshot the ship faster.',
    realWorldSummaryFact:
      'Spacecraft really do slingshot around moving planets using gravity assists to gain huge speed boosts without spending fuel.',
  },
  {
    id: 8,
    caseCode: 'REEL-08',
    filmTitle: 'Artificial Spin-Ring',
    sceneTitle: 'Centrifuge Habitation Deck',
    releaseTag: 'ORBITAL FUTURE • SCENE 05',
    imageKey: 'scene_08',
    imagePath: 'assets/scenes/scene_08.png',
    synopsis:
      'A sleek wheel-shaped space station rotates steadily in Earth orbit. Inside the outer ring, astronauts jog smoothly along the curved floor with water pouring straight into cups.',
    evidenceClues: [
      'Rotating a large ring creates Simulated Spin Gravity, pressing everything gently toward the outer floor.',
      'A wide radius keeps rotation smooth so astronauts do not feel dizzy.',
    ],
    telemetry: [
      { label: 'RING RADIUS', value: '112', unit: 'meters', status: 'normal' },
      { label: 'SPIN RATE', value: '2.8', unit: 'RPM', status: 'normal' },
      { label: 'RIM GRAVITY', value: '0.98', unit: 'g', status: 'normal' },
    ],
    correctVerdict: 'spot_on',
    newTermIds: ['centrifugal_gravity'],
    allTermIds: ['centrifugal_gravity', 'one_g_thrust'],
    leadScientist: 'nova',
    correctFeedback:
      'Scientifically Spot-On! Spinning a large ring station is one of the most realistic ways engineers plan to give future astronauts gravity.',
    gentleCorrection:
      'Walkable curved floors look futuristic, but this design is Scientifically Spot-On! Simulated Spin Gravity pushes astronauts gently against the outer rim just like water staying inside a spun bucket.',
    realWorldSummaryFact:
      'Spinning a wide ring-shaped space station creates realistic artificial gravity along its outer rim.',
  },
  {
    id: 9,
    caseCode: 'REEL-09',
    filmTitle: 'Asteroid Field Slalom',
    sceneTitle: 'Bumper-to-Bumper Boulder Dodge',
    releaseTag: 'ADVENTURE SERIAL • SCENE 15',
    imageKey: 'scene_09',
    imagePath: 'assets/scenes/scene_09.png',
    synopsis:
      'An ace pilot weaves furiously between hundreds of giant tumbling asteroids packed only a few ship-lengths apart inside a solar system’s main asteroid belt.',
    evidenceClues: [
      'Real asteroid belts exist and have rocky boulders, so the setting is inspired by real astronomy.',
      'However, real Asteroid Belt Density is tiny—rocks are typically hundreds of thousands of miles apart, packed tightly here just for thrilling cinema action!',
    ],
    telemetry: [
      { label: 'REAL SPACING', value: '600,000', unit: 'km avg', status: 'warning' },
      { label: 'MOVIE SPACING', value: '45', unit: 'meters', status: 'warning' },
      { label: 'VERDICT NOTE', value: 'DRAMATIZED', status: 'warning' },
    ],
    correctVerdict: 'creative',
    newTermIds: ['asteroid_density'],
    allTermIds: ['asteroid_density'],
    leadScientist: 'vega',
    correctFeedback:
      'Creative License—great nuance! Asteroid belts are real, but filmmakers pack the rocks close together so the chase scene is exciting instead of empty.',
    gentleCorrection:
      'Close one! This earns Creative License: asteroid belts are completely real, so it is not totally invented—filmmakers just shrink the huge empty distances (Asteroid Belt Density) to make a thrilling obstacle course.',
    realWorldSummaryFact:
      'Real asteroids in our Asteroid Belt are spaced hundreds of thousands of kilometers apart—spacecraft fly through safely without dodging.',
    consultantToolUnlock: {
      name: 'Senior Relativistic Spectrometer',
      description: 'Final consultant rank instrument active! Inspect high-speed optical shifts and vacuum thruster plumes.',
    },
  },
  {
    id: 10,
    caseCode: 'REEL-10',
    filmTitle: 'Warp-Window Stars',
    sceneTitle: 'Streaking Starlight Jump',
    releaseTag: 'INTERSTELLAR VOYAGE • SCENE 12',
    imageKey: 'scene_10',
    imagePath: 'assets/scenes/scene_10.png',
    synopsis:
      'As the starship engages its hyper-velocity drive, every pinpoint star outside the cockpit window stretches into dramatic bright white rain-streaks rushing past the glass.',
    evidenceClues: [
      'Near light speed, Relativistic Aberration would actually compress stars ahead into a bright blue-shifted halo rather than white rain-lines.',
      'Streaking starlines are a classic visual shorthand filmmakers use to communicate thrilling speed at a glance.',
    ],
    telemetry: [
      { label: 'SHIP SPEED', value: '0.92', unit: 'c', status: 'warning' },
      { label: 'REAL OPTICS', value: 'BLUE-SHIFT', status: 'warning' },
      { label: 'VISUAL STYLE', value: 'SHORTHAND', status: 'warning' },
    ],
    correctVerdict: 'creative',
    newTermIds: ['relativistic_aberration'],
    allTermIds: ['relativistic_aberration'],
    leadScientist: 'nova',
    correctFeedback:
      'Spot-on Creative License! Real near-light-speed travel shifts starlight forward into a glowing tunnel, so streaking stars are fun artistic shorthand.',
    gentleCorrection:
      'That iconic star-streak effect earns Creative License! Real Relativistic Aberration bunches stars forward and shifts their colors, so filmmakers stylize them as speed-streaks so viewers immediately feel the jump.',
    realWorldSummaryFact:
      'Traveling near light speed would bunch stars forward and shift their color blue rather than turning them into white streaks.',
  },
  {
    id: 11,
    caseCode: 'REEL-11',
    filmTitle: 'Soundless Docking',
    sceneTitle: 'Silent Orbital Latch',
    releaseTag: 'MISSION DOCUMENTARY • SCENE 20',
    imageKey: 'scene_11',
    imagePath: 'assets/scenes/scene_11.png',
    synopsis:
      'Outside the station, cold-gas thrusters puff silently against the stars as two modules glide together. The soundtrack cuts to complete external silence—we only hear the astronaut’s steady breathing and radio comms inside the helmet.',
    evidenceClues: [
      'In the Vacuum of Space, external thrusters make zero audible sound.',
      'Inside the pressurized helmet and cabin, air carries breathing and radio voices clearly!',
    ],
    telemetry: [
      { label: 'EXTERIOR AUDIO', value: '0.0', unit: 'dB (SILENT)', status: 'normal' },
      { label: 'SUIT CABIN', value: '101', unit: 'kPa AIR', status: 'normal' },
      { label: 'REALISM', value: 'TEXTBOOK', status: 'normal' },
    ],
    correctVerdict: 'spot_on',
    newTermIds: [],
    allTermIds: ['vacuum', 'sound_waves'],
    leadScientist: 'vega',
    correctFeedback:
      'Scientifically Spot-On! Cutting external sound while keeping interior helmet breathing and comms is textbook space physics—and builds awesome tension!',
    gentleCorrection:
      'Notice how quiet the outside view is? That makes this scene Scientifically Spot-On! There is no air in the Vacuum of Space for Sound Waves, so you only hear sounds inside the pressurized suit or cabin.',
    realWorldSummaryFact:
      'Real orbital dockings are eerily silent outside the hull; astronauts only hear their own breathing, radio comms, and hull vibrations.',
  },
  {
    id: 12,
    caseCode: 'REEL-12',
    filmTitle: 'Flame-Jet Thrusters',
    sceneTitle: 'Fiery Vacuum Exhaust Plume',
    releaseTag: 'LUNAR CARGO RUN • SCENE 24',
    imageKey: 'scene_12',
    imagePath: 'assets/scenes/scene_12.png',
    synopsis:
      'A cargo lander fires its chemical rocket engines in deep space, producing a vivid bright-orange narrow flame jet with swirling cinematic smoke wisps trailing behind the nozzle.',
    evidenceClues: [
      'Real chemical rockets carry their own oxidizer, so they DO burn and glow in vacuum!',
      'However, without outside air, Rocket Exhaust in Vacuum fans out into a wide, faint translucent cone—thick narrow smoky flames are stylized for dramatic look.',
    ],
    telemetry: [
      { label: 'OXIDIZER', value: 'ONBOARD', status: 'normal' },
      { label: 'PLUME SHAPE', value: 'STYLIZED', status: 'warning' },
      { label: 'REAL VACUUM', value: 'WIDE CONE', status: 'warning' },
    ],
    correctVerdict: 'creative',
    newTermIds: ['rocket_exhaust'],
    allTermIds: ['rocket_exhaust', 'vacuum'],
    leadScientist: 'nova',
    correctFeedback:
      'Masterful final verdict! Real rockets truly do glow in space using onboard oxidizer—filmmakers just add extra bright narrow flames so you can clearly see the thrust.',
    gentleCorrection:
      'Tricky finale! This one is Creative License: rockets really DO fire and glow in space because they carry onboard oxygen, but real Rocket Exhaust in Vacuum fans out into a wide faint mist rather than a narrow smoky torch.',
    realWorldSummaryFact:
      'Chemical rockets really do burn in space using onboard oxidizer, though vacuum makes their exhaust fan out into a wide glowing cone.',
  },
];

export const VERDICT_META: Record<
  'spot_on' | 'creative' | 'broken',
  {
    label: string;
    shortLabel: string;
    stampText: string;
    colorHex: string;
    colorInt: number;
    tagline: string;
    keyHint: string;
  }
> = {
  spot_on: {
    label: 'Scientifically Spot-On',
    shortLabel: 'Spot-On',
    stampText: 'SCIENTIFICALLY\nSPOT-ON',
    colorHex: '#10b981',
    colorInt: 0x10b981,
    tagline: 'Backed by real astrophysics!',
    keyHint: '1',
  },
  creative: {
    label: 'Creative License',
    shortLabel: 'Creative License',
    stampText: 'CREATIVE\nLICENSE',
    colorHex: '#f59e0b',
    colorInt: 0xf59e0b,
    tagline: 'Rooted in science, stylized for drama',
    keyHint: '2',
  },
  broken: {
    label: 'Physics Broken',
    shortLabel: 'Physics Broken',
    stampText: 'PHYSICS\nBROKEN',
    colorHex: '#ef4444',
    colorInt: 0xef4444,
    tagline: 'Contradicts real-world physics!',
    keyHint: '3',
  },
};

export function getConsultantRank(correctCount: number): string {
  if (correctCount >= 11) return 'Master Film Consultant';
  if (correctCount >= 9) return 'Lead Astrophysicist';
  if (correctCount >= 6) return 'Orbital Advisor';
  if (correctCount >= 3) return 'Lab Analyst';
  return 'Junior Intern';
}
