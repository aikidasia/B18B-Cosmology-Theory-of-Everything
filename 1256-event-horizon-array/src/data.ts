import type { ConceptCard, ConceptId, Observatory, TargetConfig, TargetId } from './types';

export const OBSERVATORIES: Observatory[] = [
  {
    id: 'alma',
    code: 'ALMA',
    name: 'Atacama Large Millimeter Array',
    location: 'Atacama Desert, Chile',
    elevationM: 5000,
    lat: -23.02,
    lon: -67.75,
    shortPairId: 'apex',
    description: '66 linked radio dishes high in the dry Chilean Andes — the powerhouse anchor of the array.',
  },
  {
    id: 'apex',
    code: 'APEX',
    name: 'Atacama Pathfinder Experiment',
    location: 'Atacama Desert, Chile',
    elevationM: 5100,
    lat: -17.5,
    lon: -55.0,
    shortPairId: 'alma',
    description: 'Neighbor to ALMA. Linking APEX + ALMA stitches overlapping feeds to calibrate signal brightness.',
  },
  {
    id: 'spt',
    code: 'SPT',
    name: 'South Pole Telescope',
    location: 'Amundsen-Scott Station, Antarctica',
    elevationM: 2835,
    lat: -79.5,
    lon: -35.0,
    description: 'Freezing polar air has almost zero water vapor, creating crystal-clear north-south baselines.',
  },
  {
    id: 'lmt',
    code: 'LMT',
    name: 'Large Millimeter Telescope',
    location: 'Sierra Negra Volcano, Mexico',
    elevationM: 4600,
    lat: 18.98,
    lon: -97.31,
    description: 'A giant 50-meter dish perched atop an extinct Mexican volcano, bridging North and South America.',
  },
  {
    id: 'smt',
    code: 'SMT',
    name: 'Submillimeter Telescope',
    location: 'Mount Graham, Arizona',
    elevationM: 3185,
    lat: 33.5,
    lon: -110.5,
    description: 'High-altitude desert observatory in Arizona providing mid-length western baselines.',
  },
  {
    id: 'sma',
    code: 'SMA',
    name: 'Submillimeter Array',
    location: 'Maunakea, Hawaii',
    elevationM: 4080,
    lat: 16.5,
    lon: -156.5,
    shortPairId: 'jcmt',
    description: 'Eight mountain-top dishes in the mid-Pacific that stretch the virtual lens westward.',
  },
  {
    id: 'jcmt',
    code: 'JCMT',
    name: 'James Clerk Maxwell Telescope',
    location: 'Maunakea, Hawaii',
    elevationM: 4092,
    lat: 27.5,
    lon: -144.5,
    shortPairId: 'sma',
    description: 'Sits beside SMA on Maunakea. Linking SMA + JCMT stitches short-baseline Pacific feeds.',
  },
  {
    id: 'pv',
    code: 'PV',
    name: 'IRAM 30-Meter Telescope',
    location: 'Pico Veleta, Spain',
    elevationM: 2850,
    lat: 37.07,
    lon: -3.39,
    description: 'European mountain observatory creating massive trans-Atlantic baselines across the globe.',
  },
];

export const TARGETS: Record<TargetId, TargetConfig> = {
  m87: {
    id: 'm87',
    name: 'M87*',
    subtitle: 'Messier 87 Galaxy Core',
    distanceLabel: '55 Million Light-Years',
    massLabel: '6.5 Billion Suns',
    targetCoverage: 85,
    targetClarity: 80,
    requiredStitches: 1,
    ringTiltRad: 0.28,
    dopplerAngleRad: Math.PI * 0.58, // Bright bottom-left Doppler beaming like real M87*
    flickerSpeed: 0,
    scatteringStrength: 0.08,
    baseOptimalFreq: 230,
    freqDriftRange: 22,
    freqDriftSpeed: 0.22,
    baseNoiseLevel: 38,
    facts: [
      {
        label: 'Coin on the Moon',
        text: 'Photographing M87* from 55 million light-years away takes the same sharpness as reading the date on a coin sitting on the Moon!',
      },
      {
        label: 'Doppler Beaming',
        text: 'The bottom of the glowing amber ring looks brighter because superheated gas is swirling toward Earth at nearly the speed of light.',
      },
      {
        label: 'Earth-Sized Lens',
        text: 'By syncing atomic clocks at observatories from Antarctica to Hawaii and Spain, scientists turned the entire planet into one virtual telescope.',
      },
    ],
  },
  sgra: {
    id: 'sgra',
    name: 'Sagittarius A*',
    subtitle: 'Heart of Our Milky Way',
    distanceLabel: '27,000 Light-Years',
    massLabel: '4 Million Suns',
    targetCoverage: 90,
    targetClarity: 84,
    requiredStitches: 2,
    ringTiltRad: -0.22,
    dopplerAngleRad: Math.PI * 0.2,
    flickerSpeed: 1.85, // Fast-orbiting glowing hot-spots!
    scatteringStrength: 0.34, // Interstellar plasma haze toward Galactic Center
    baseOptimalFreq: 305, // Higher frequency cuts through interstellar scattering
    freqDriftRange: 38,
    freqDriftSpeed: 0.42,
    baseNoiseLevel: 54,
    facts: [
      {
        label: 'Fast-Flickering Giant',
        text: 'Because Sgr A* is 1,500× smaller than M87*, glowing gas zips around it in just minutes — like trying to take a crisp photo of a puppy chasing its tail!',
      },
      {
        label: 'Galactic Haze',
        text: 'Looking through our Milky Way disk means peering through turbulent interstellar gas. Tuning to higher radio frequencies (230–345 GHz) cuts through the fog.',
      },
      {
        label: 'Our Cosmic Anchor',
        text: 'Sagittarius A* sits 27,000 light-years away at the center of our home galaxy, proving that even the Milky Way harbors a supermassive black hole.',
      },
    ],
  },
};

export const CONCEPT_CARDS: Record<ConceptId, ConceptCard> = {
  welcome: {
    id: 'welcome',
    badge: 'MISSION BRIEFING',
    title: 'Turn Earth Into a Giant Telescope',
    summary:
      'A single radio dish is too small to see a black hole shadow. As EHT Director, you will link mountain-top radio telescopes across Earth using atomic clocks.',
    analogy:
      'Think of each pair of dishes as two tiny pieces of a planet-sized camera lens. The farther apart they are, the sharper the photo!',
    actionHint: 'Tap or drag between two glowing dishes on Earth to link your first baseline.',
  },
  vlbi: {
    id: 'vlbi',
    badge: 'NEW CONCEPT: VLBI BASELINE',
    title: 'Very Long Baseline Interferometry',
    summary:
      'You just linked a VLBI baseline! Atomic clocks timestamp incoming radio waves to a trillionth of a second so two distant dishes act like one huge lens.',
    analogy:
      'Two eyes give you depth perception; two radio dishes thousands of miles apart give astronomers super-sharp vision across the universe.',
    actionHint: 'Link more dishes across Earth, then rotate Earth to sweep your virtual lens!',
  },
  earth_rotation: {
    id: 'earth_rotation',
    badge: 'NEW CONCEPT: UV COVERAGE',
    title: 'Earth Rotation Aperture Synthesis',
    summary:
      'As Earth spins, each baseline sweeps a curved arc across the virtual lens (shown on the black hole scope). More arcs mean more UV Coverage!',
    analogy:
      'Imagine painting a circular portrait on a spinning pottery wheel — each dish pair is a paintbrush filling in another ring of detail.',
    actionHint: 'Keep Earth spinning (or scrub the rotation dial) and add baselines at different angles.',
  },
  phase_noise: {
    id: 'phase_noise',
    badge: 'ALERT: ATMOSPHERIC NOISE',
    title: 'Phase Noise & Signal Blur',
    summary:
      'Water vapor in Earth’s atmosphere slows down radio waves randomly. When phase noise spikes, the oscilloscope jitters and the black hole image turns fuzzy!',
    analogy:
      'It is like looking at a coin at the bottom of a rippling swimming pool — the ripples scramble the image until you filter them out.',
    actionHint: 'Adjust the Spectral Filter slider to match the glowing green Clean Window.',
  },
  spectral_filter: {
    id: 'spectral_filter',
    badge: 'TOOL: SPECTRAL FILTER',
    title: 'Isolating Clean Radio Frequencies',
    summary:
      'Radio waves at different frequencies pass through clouds differently. Tuning your Spectral Filter locks onto the clearest radio band and sharpens Signal Clarity.',
    analogy:
      'Just like tuning a car radio away from static to hear a crystal-clear music station!',
    actionHint: 'Keep your tuner centered on the green Clean Window as weather shifts.',
  },
  baseline_stitching: {
    id: 'baseline_stitching',
    badge: 'TECHNIQUE: BASELINE STITCHING',
    title: 'Closure-Phase Triangles & Overlapping Feeds',
    summary:
      'You stitched a baseline! Connecting 3 dishes into a closed triangle (or linking close neighbors like ALMA+APEX or SMA+JCMT) bridges coverage gaps and cancels atmospheric wobble.',
    analogy:
      'If three friends compare notes on the same shaky photo, they can cancel out the camera shake and stitch one crisp panorama.',
    actionHint: 'Build golden stitched triangles to boost both UV Coverage and Signal Clarity!',
  },
  doppler_beaming: {
    id: 'doppler_beaming',
    badge: 'ASTROPHYSICS: DOPPLER BEAMING',
    title: 'Why One Side Glows Brighter',
    summary:
      'Notice the bright golden crescent on one side of the ring? Superheated plasma orbits at near light-speed — the side rushing toward Earth beams brighter!',
    analogy:
      'Just like an ambulance siren sounds higher-pitched as it races toward you, fast-moving light looks brighter when racing toward our telescopes.',
    actionHint: 'Reach target UV Coverage and Signal Clarity to snap the ring into sharp focus!',
  },
  sgra_flicker: {
    id: 'sgra_flicker',
    badge: 'TARGET 2: SAGITTARIUS A*',
    title: 'Fast Flickering & Galactic Haze',
    summary:
      'Sagittarius A* sits at the center of our Milky Way. It is much smaller than M87*, so glowing hot-spots whip around its ring in minutes, and thick interstellar gas scatters the waves!',
    analogy:
      'Imaging M87* was like photographing a mountain; imaging Sgr A* is like snapping a sharp photo of a puppy chasing its tail through fog!',
    actionHint: 'Tune toward higher frequencies (280–345 GHz) and stitch 2+ triangles to lock focus.',
  },
};

export const FREQUENCY_PRESETS = [
  { label: '215 GHz', value: 215 },
  { label: '230 GHz', value: 230 },
  { label: '260 GHz', value: 260 },
  { label: '310 GHz', value: 310 },
  { label: '345 GHz', value: 345 },
];

// Lightweight stylized continent outlines [lat, lon] pairs for the 2D orthographic Earth globe
export const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America
  [
    [60, -140], [64, -120], [55, -95], [50, -65], [40, -72], [28, -82],
    [20, -90], [14, -86], [19, -104], [32, -117], [48, -125], [58, -138],
  ],
  // South America
  [
    [10, -76], [8, -60], [-5, -36], [-22, -41], [-38, -58], [-54, -68],
    [-46, -75], [-20, -71], [-4, -81], [6, -78],
  ],
  // Europe
  [
    [36, -9], [43, -9], [48, -4], [54, 8], [62, 10], [66, 28],
    [56, 36], [46, 30], [40, 22], [38, 12], [36, -5],
  ],
  // Africa
  [
    [35, -6], [33, 12], [30, 32], [12, 46], [-10, 40], [-34, 24],
    [-33, 18], [-15, 12], [5, 5], [14, -16], [28, -12],
  ],
  // Antarctica
  [
    [-70, -170], [-68, -120], [-65, -60], [-70, 0], [-68, 60], [-72, 120], [-74, 175],
  ],
  // Greenland
  [
    [60, -45], [72, -55], [80, -35], [74, -20], [64, -38],
  ],
];
