import type {
  CandidateInfo,
  DataLeakEvent,
  ExhibitData,
  GlossaryTerm,
  TutorialStep,
} from './types';

export const TARGET_THRESHOLD = 75;

export const CANDIDATES: CandidateInfo[] = [
  {
    id: 'wimps',
    name: 'WIMPs',
    shortName: 'WIMPs',
    tagline: 'Heavy Invisible Particles',
    plainSummary:
      'Weakly Interacting Massive Particles: slow, heavy invisible particles that pass straight through normal matter without colliding.',
    realWorldNote:
      'Scientists hunt for WIMPs deep underground inside giant liquid xenon tanks (like LUX-ZEPLIN) shielded from cosmic rays.',
    spritePath: 'assets/sprites/cand_wimp.png',
    accentColor: '#a78bfa',
  },
  {
    id: 'axions',
    name: 'Ultralight Axions',
    shortName: 'Axions',
    tagline: 'Quantum Wave Particles',
    plainSummary:
      'Extremely lightweight particles that behave like overlapping invisible waves, forming smooth cosmic halos around galaxies.',
    realWorldNote:
      'Detected in microwave cavity labs (like ADMX) using powerful magnets to coax axions into tiny flashes of radio light.',
    spritePath: 'assets/sprites/cand_axion.png',
    accentColor: '#38bdf8',
  },
  {
    id: 'pbh',
    name: 'Primordial Black Holes',
    shortName: 'PBHs (+Sterile ν)',
    tagline: 'Ancient Mini Black Holes',
    plainSummary:
      'Tiny black holes forged moments after the Big Bang. Related candidate: Sterile Neutrinos (warm ghost particles) face similar small-scale limits.',
    realWorldNote:
      'Astronomers watch distant stars for brief brightness blips (microlensing) to check if hidden black holes drift past them.',
    spritePath: 'assets/sprites/cand_pbh.png',
    accentColor: '#fbbf24',
  },
  {
    id: 'mond',
    name: 'MOND',
    shortName: 'MOND',
    tagline: 'Modified Gravity Law',
    plainSummary:
      'Modified Newtonian Dynamics: proposes NO dark matter at all—instead, gravity gets slightly stronger than Newton predicted at huge distances.',
    realWorldNote:
      'Works remarkably well for individual spinning spiral galaxies, but faces tough tests when galaxy clusters smash together.',
    spritePath: 'assets/sprites/cand_mond.png',
    accentColor: '#f59e0b',
  },
];

export const EXHIBITS: ExhibitData[] = [
  {
    id: 'rotation',
    code: 'EXHIBIT A',
    title: 'Galaxy Rotation Curves',
    instrument: 'Radio Telescope Doppler Analyzer (21-cm Hydrogen Line)',
    summary:
      'Outer stars orbit way too fast! If only visible stars and gas existed, outer stars should slow down and fly off into space.',
    introTitle: 'Exhibit A: Why Don’t Spinning Galaxies Fly Apart?',
    introBody:
      'When astronomers measure how fast stars orbit a spiral galaxy using radio telescopes, they expect outer stars to move slower—just like Neptune orbits slower than Mercury. Instead, outer stars race just as fast as inner stars!',
    introKeyClue:
      'Slide the Distance Scanner outward to 20–28 kpc and compare each theory against the glowing cyan Observed Speed curve.',
    glossaryKeys: ['rotation_curve', 'dark_halo', 'baryonic_matter'],
    candidateClues: {
      wimps: 'A giant invisible halo of heavy WIMPs adds steady outer gravity, keeping the curve flat.',
      axions: 'A smooth wave-like axion halo also flattens outer speeds nicely across spiral galaxies.',
      pbh: 'Adds extra mass, but star-blinking (microlensing) surveys limit how many PBHs can hide in the halo.',
      mond: 'Tweaking gravity at low acceleration matches single-galaxy rotation curves almost effortlessly!',
    },
    truthRatings: {
      wimps: 3,
      axions: 3,
      pbh: 2,
      mond: 3,
    },
  },
  {
    id: 'cmb',
    code: 'EXHIBIT B',
    title: 'CMB Acoustic Peaks',
    instrument: 'Space Microwave Observatory Spectrum Analyzer',
    summary:
      'Ancient sound waves frozen in the Cosmic Microwave Background reveal how much invisible matter existed 380,000 years after the Big Bang.',
    introTitle: 'Exhibit B: Echoes of the Baby Universe',
    introBody:
      'The Cosmic Microwave Background (CMB) is the oldest light in the universe. Its temperature ripples act like frozen sound waves with three key peaks. Peak 1 shows geometry, Peak 2 tracks normal matter, and Peak 3 reveals invisible dark matter!',
    introKeyClue:
      'Inspect Peak 3 and toggle between Cold Dark Matter and MOND. Watch what happens to the 3rd peak without real dark matter!',
    glossaryKeys: ['cmb_peaks', 'baryonic_matter', 'sterile_neutrinos'],
    candidateClues: {
      wimps: 'Cold, non-glowing WIMPs stay inside gravity wells, matching Peaks 1, 2, and 3 with precision.',
      axions: 'Ultralight axions act like cold dark matter on cosmic scales, matching all three CMB peaks.',
      pbh: 'Fits large-scale peaks if formed early, though radiation limits restrict how much mass PBHs can explain.',
      mond: 'Without real dark matter pulling gas back in, the 3rd acoustic peak collapses far below observations.',
    },
    truthRatings: {
      wimps: 3,
      axions: 3,
      pbh: 2,
      mond: 1,
    },
  },
  {
    id: 'bullet',
    code: 'EXHIBIT C',
    title: 'Bullet Cluster Collision Map',
    instrument: 'Chandra X-Ray (Pink) + Hubble Lensing (Blue) Composite Desk',
    summary:
      'Two giant galaxy clusters slammed together! Hot normal gas (pink) got stuck in the middle, while most gravity (blue) flew straight through!',
    introTitle: 'Exhibit C: The Cosmic Smoking Gun',
    introBody:
      'In the Bullet Cluster, two massive galaxy clusters collided at millions of miles per hour. Most of their normal matter is hot X-ray gas (shown in PINK). Yet gravitational lensing (shown in BLUE) proves the strongest gravity is far out on the left and right edges!',
    introKeyClue:
      'Toggle the Pink X-Ray and Blue Lensing layers and drag the Cross-Section Scanner! If gravity only followed normal pink gas, MOND would peak in the center—not on the flanks.',
    glossaryKeys: ['gravitational_lensing', 'xray_gas', 'modified_gravity', 'xenon_tank'],
    candidateClues: {
      wimps: 'Collisionless WIMPs sail straight past the gas crash, matching the separated blue lensing halos!',
      axions: 'Wave-like axions barely feel friction, passing cleanly through to match the blue mass peaks.',
      pbh: 'Compact black holes pass through too, though microlensing still caps them to a partial role.',
      mond: 'Major trouble! Gravity should follow the heavy pink gas in the center, yet lensing sits out on the sides.',
    },
    truthRatings: {
      wimps: 3,
      axions: 3,
      pbh: 2,
      mond: 1,
    },
  },
];

export const GLOSSARY: Record<string, GlossaryTerm> = {
  rotation_curve: {
    key: 'rotation_curve',
    term: 'Rotation Curve',
    plainDefinition:
      'A graph showing how fast stars and gas orbit a galaxy at different distances from its center.',
    everydayAnalogy:
      'Like measuring how fast kids move on the inside vs. outside of a spinning merry-go-round.',
  },
  gravitational_lensing: {
    key: 'gravitational_lensing',
    term: 'Gravitational Lensing',
    plainDefinition:
      'Heavy invisible mass bends light from distant galaxies behind it, letting astronomers map where gravity lives.',
    everydayAnalogy:
      'Like looking at distant streetlights through the curved bottom of a clear glass mug.',
  },
  cmb_peaks: {
    key: 'cmb_peaks',
    term: 'CMB Acoustic Peaks',
    plainDefinition:
      'Bright and dim ripple patterns in the oldest light of the universe, caused by giant sound waves in early space.',
    everydayAnalogy:
      'Like reading the rings on a pond to tell how big the pebbles were that splashed in.',
  },
  xray_gas: {
    key: 'xray_gas',
    term: 'X-Ray Gas (Pink Layer)',
    plainDefinition:
      'Super-hot clouds of normal hydrogen and helium between galaxies that glow brightly in X-ray telescopes.',
    everydayAnalogy:
      'When two fog banks slam together, the droplets collide and slow down in the middle.',
  },
  baryonic_matter: {
    key: 'baryonic_matter',
    term: 'Baryonic Matter',
    plainDefinition:
      'Ordinary matter made of atoms—everything we can see or touch, including stars, planets, gas, and you!',
    everydayAnalogy:
      'All the regular ingredients in the cosmic recipe that shine, reflect light, or bump into each other.',
  },
  dark_halo: {
    key: 'dark_halo',
    term: 'Dark Matter Halo',
    plainDefinition:
      'A huge, invisible sphere of dark matter surrounding a galaxy whose gravity holds fast-moving outer stars in place.',
    everydayAnalogy:
      'Like an invisible cosmic cushion holding a spinning snow globe together.',
  },
  modified_gravity: {
    key: 'modified_gravity',
    term: 'Modified Gravity (MOND)',
    plainDefinition:
      'The idea that there is no hidden matter—instead, Newton’s rule for gravity changes where pulls are very weak.',
    everydayAnalogy:
      'Changing the rules of the game instead of adding invisible players to the field.',
  },
  xenon_tank: {
    key: 'xenon_tank',
    term: 'Underground Xenon Tank',
    plainDefinition:
      'A super-pure tank of cold liquid xenon buried deep underground to catch rare flashes if a WIMP bumps an atom.',
    everydayAnalogy:
      'A whisper-quiet cosmic listening room buried a mile underground so outside noise can’t get in.',
  },
  sterile_neutrinos: {
    key: 'sterile_neutrinos',
    term: 'Sterile Neutrinos',
    plainDefinition:
      'A proposed lighter, warmer ghost-particle cousin to normal neutrinos that barely interacts with anything except gravity.',
    everydayAnalogy:
      'Faster-moving invisible marbles that smooth out tiny clumps in the early universe.',
  },
};

export const DATA_LEAKS: DataLeakEvent[] = [
  {
    id: 'leak_ghost_spike',
    title: 'Sensor Glitch: Ghost Mass Spike',
    source: 'Telemetry Feed #409 — Telescope CCD Detector',
    claim:
      'Raw pixel readout shows a sudden 1-frame bright streak across the lensing field right after a satellite passed overhead.',
    correctAction: 'reclassify',
    explanation:
      'Good catch! A 1-frame satellite streak is telescope instrument noise—Re-classify it out of the scientific dataset.',
    durationSec: 15,
  },
  {
    id: 'leak_mond_fit',
    title: 'Unverified MOND Cluster Fit',
    source: 'Leaked Preprint Memo — Anonymous',
    claim:
      'Memo claims MOND explains the Bullet Cluster completely—but its math accidentally left out 80% of the central hot pink X-ray gas!',
    correctAction: 'debunk',
    explanation:
      'Debunked! Leaving out the main X-ray gas mass invalidates the claim—real science must account for all observed matter.',
    durationSec: 15,
  },
  {
    id: 'leak_xenon_drift',
    title: 'Underground Xenon Tank: Calibration Drift',
    source: 'Deep-Mine Detector Log — Sector 3',
    claim:
      'Liquid xenon temperature drifted by 0.4°C during a power switch, creating tiny false electronic baseline blips.',
    correctAction: 'reclassify',
    explanation:
      'Spot on! Temperature drift in a detector is hardware noise—Re-classify it for engineering calibration.',
    durationSec: 15,
  },
  {
    id: 'leak_tabloid',
    title: 'Viral Claim: "One Star Disproves Dark Matter!"',
    source: 'Social Feed Rumor — Unpeer-reviewed',
    claim:
      'Headline claims a single fast runaway star near a supernova proves dark matter halos don’t exist anywhere in space.',
    correctAction: 'debunk',
    explanation:
      'Debunked! One star kicked by a supernova doesn’t overturn rotation curves, CMB peaks, and galaxy cluster lensing.',
    durationSec: 15,
  },
  {
    id: 'leak_thermal_jitter',
    title: 'Mirror Thermal Jitter on Lensing Arc',
    source: 'Observatory Optics Telemetry',
    claim:
      'Nighttime cooling flexed the secondary mirror slightly, blurring background galaxy shapes for 12 seconds before auto-focus fixed it.',
    correctAction: 'reclassify',
    explanation:
      'Correct! Temporary mirror flex is an instrument artifact—Re-classify as calibration noise.',
    durationSec: 15,
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    stepNumber: 1,
    title: 'Welcome to the Dark Matter Tribunal!',
    body: 'You are the Astrophysics Judge! Four competing theories are on trial to explain missing gravity in the universe: WIMPs, Ultralight Axions, Primordial Black Holes, and MOND.',
    tip: `Goal: Examine all 3 cosmic exhibits, score each theory fairly, and finish with at least ${TARGET_THRESHOLD} Tribunal Credibility to pass the case!`,
  },
  {
    stepNumber: 2,
    title: 'Use Real-World Evidence Scanners',
    body: 'Each exhibit gives you an interactive astrophysics tool—a Galaxy Rotation Scanner, a CMB Peak Inspector, and the pink/blue Bullet Cluster Layer Overlay.',
    tip: 'See an unfamiliar science word? Tap any glowing blue Glossary chip for a plain-English definition!',
  },
  {
    stepNumber: 3,
    title: 'Score Each Candidate Transparently',
    body: 'On the right side of your evidence desk, rate how well each theory explains the current exhibit: Weak, Partial, or Strong. Once all four are rated, lock in your exhibit scores.',
    tip: 'Some theories ace one exhibit (like MOND on single galaxies) but stumble on others (like the Bullet Cluster!).',
  },
  {
    stepNumber: 4,
    title: 'Stop Sudden Mid-Trial Data Leaks!',
    body: 'Watch out! Noisy telemetry and flawed claims will occasionally interrupt the trial with a ticking countdown.',
    tip: 'Click DEBUNK for bad scientific claims, or RE-CLASSIFY for telescope/detector glitches—before time runs out!',
  },
];
