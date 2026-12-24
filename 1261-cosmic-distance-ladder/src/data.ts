import { CosmicTarget, GlossaryTerm, RungDefinition, RungId, TutorialStep } from './types';

export const MIN_LOG_LY = -6.0; // ~0.06 AU (inner Solar System)
export const MAX_LOG_LY = 10.5; // ~31 billion ly (edge of observable universe)

export const RUNGS: RungDefinition[] = [
  {
    id: 1,
    shortName: 'Radar',
    name: '1. Radar Ranging',
    subtitle: 'Solar System Planets & Asteroids',
    color: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.45)',
    minLogLy: -6.0,
    maxLogLy: -3.2,
    scaleLabel: '0.1 – 40 AU',
    realWorldTool: 'Deep Space Network Radio Dishes',
    quickRule: 'Bounce radio waves off nearby worlds and time the echo.',
    wizardSummary:
      'To start the Cosmic Distance Ladder, astronomers beam radio signals at planets like Venus or Mars and measure how long the echo takes to return. Because radio waves travel at the speed of light, timing the round trip gives an exact distance—locking in the size of Earth’s orbit (1 AU)!',
    interlockNote:
      'Foundation Rung: Measuring 1 AU (Earth-to-Sun distance) gives us the baseline ruler needed for Rung 2 (Stellar Parallax).',
    vocabTerm: 'Astronomical Unit (AU)',
    vocabDefinition:
      'The average distance from Earth to the Sun—about 93 million miles (150 million km). Light takes 8.3 minutes to travel 1 AU.',
    iconPath: 'assets/sprites/icon_planet.png',
  },
  {
    id: 2,
    shortName: 'Parallax',
    name: '2. Stellar Parallax',
    subtitle: 'Nearby Stars in Our Galaxy',
    color: '#34d399',
    glowColor: 'rgba(52, 211, 153, 0.45)',
    minLogLy: -0.2,
    maxLogLy: 3.4,
    scaleLabel: '1 – 2,500 ly',
    realWorldTool: 'Gaia Space Observatory',
    quickRule: 'Watch a nearby star appear to shift as Earth orbits the Sun.',
    wizardSummary:
      'Hold your thumb out and blink one eye, then the other—your thumb seems to jump against the background! Astronomers do the same thing using Earth’s orbit: they photograph a star in January and again in July. The tiny apparent shift tells us its distance using basic triangle geometry.',
    interlockNote:
      'Calibrated by Rung 1: Parallax triangles require knowing the exact width of Earth’s orbit from Radar Ranging.',
    vocabTerm: 'Parallax & Light-Year',
    vocabDefinition:
      'Parallax is the apparent shift of a nearby object when viewed from two positions. A light-year (ly) is how far light travels in one year (~6 trillion miles).',
    iconPath: 'assets/sprites/icon_star.png',
  },
  {
    id: 3,
    shortName: 'Clusters',
    name: '3. Main-Sequence Fitting',
    subtitle: 'Open Star Clusters',
    color: '#a3e635',
    glowColor: 'rgba(163, 230, 53, 0.45)',
    minLogLy: 1.9,
    maxLogLy: 4.8,
    scaleLabel: '80 – 60,000 ly',
    realWorldTool: 'Optical Survey Telescopes & H-R Diagrams',
    quickRule: 'Match a star cluster’s color-brightness curve to a nearby anchor cluster.',
    wizardSummary:
      'Most stars follow a predictable pattern: bluer stars are naturally much brighter than redder stars. When astronomers plot a whole cluster of stars born together, they can compare its brightness curve to a nearby cluster (like the Hyades) whose distance is already known from Parallax!',
    interlockNote:
      'Calibrated by Rung 2: Nearby clusters like the Hyades sit inside Gaia’s parallax reach, locking in the true brightness of star colors.',
    vocabTerm: 'Main Sequence (H-R Diagram)',
    vocabDefinition:
      'A star chart comparing star color (temperature) against true brightness. Most adult stars line up neatly along a diagonal band called the Main Sequence.',
    iconPath: 'assets/sprites/icon_cluster.png',
  },
  {
    id: 4,
    shortName: 'Cepheids',
    name: '4. Cepheid Variables',
    subtitle: 'Nearby Galaxies',
    color: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.45)',
    minLogLy: 2.7,
    maxLogLy: 8.1,
    scaleLabel: '500 – 120M ly',
    realWorldTool: 'Hubble Space Telescope',
    quickRule: 'Time a giant star’s steady brightness pulse to find its true wattage.',
    wizardSummary:
      'Cepheid variables are giant yellow stars that rhythmically swell and pulse in brightness over days or weeks. Astronomer Henrietta Swan Leavitt discovered that slower-pulsing Cepheids are always intrinsically brighter! Comparing their true brightness to how dim they look reveals the distance to whole galaxies.',
    interlockNote:
      'Calibrated by Rungs 2 & 3: Nearby Cepheids inside our Milky Way (like Delta Cephei) are measured by Parallax and Star Clusters to calibrate the pulse-to-brightness law.',
    vocabTerm: 'Standard Candle',
    vocabDefinition:
      'Any cosmic object whose true brightness we know. Just like a 100-watt bulb looks dimmer when farther away, comparing true vs. apparent brightness gives distance!',
    iconPath: 'assets/sprites/icon_cepheid.png',
  },
  {
    id: 5,
    shortName: 'Type Ia SN',
    name: '5. Type Ia Supernovae',
    subtitle: 'Distant Galaxy Clusters',
    color: '#fb7185',
    glowColor: 'rgba(251, 113, 133, 0.45)',
    minLogLy: 7.0,
    maxLogLy: 9.7,
    scaleLabel: '10M – 5B ly',
    realWorldTool: 'Wide-Field Sky Survey Telescopes',
    quickRule: 'Measure exploding white dwarfs that blaze at a standard peak brightness.',
    wizardSummary:
      'Even Cepheid stars become too faint beyond about 100 million light-years. Luckily, Type Ia supernovae—exploding white dwarf stars that hit a critical mass—outshine entire galaxies and always peak at nearly the same true brightness, acting as ultra-bright standard candles across billions of light-years!',
    interlockNote:
      'Calibrated by Rung 4: We find nearby galaxies that contain BOTH Cepheid variables and a Type Ia supernova, locking in the supernova’s exact peak brightness.',
    vocabTerm: 'Type Ia Supernova',
    vocabDefinition:
      'A runaway thermonuclear explosion of a dense white dwarf star in a binary pair. Because it explodes at a consistent mass limit, its peak brightness is remarkably uniform.',
    iconPath: 'assets/sprites/icon_supernova.png',
  },
  {
    id: 6,
    shortName: 'Redshift',
    name: '6. Cosmological Redshift',
    subtitle: 'Deep Expanding Universe',
    color: '#c084fc',
    glowColor: 'rgba(192, 132, 252, 0.45)',
    minLogLy: 8.2,
    maxLogLy: 10.5,
    scaleLabel: '150M – 14B+ ly',
    realWorldTool: 'James Webb Space Telescope (JWST) & Spectrographs',
    quickRule: 'Measure how much expanding space has stretched a galaxy’s light toward red.',
    wizardSummary:
      'The universe itself is expanding! As light travels for billions of years from the farthest galaxies and quasars, stretching space elongates the light waves toward the red end of the spectrum. Using Hubble-Lemaître’s expansion rate calibrated by supernovae, redshift maps the edge of the observable universe!',
    interlockNote:
      'Calibrated by Rung 5: Galaxy clusters like Coma have both Type Ia supernovae and clear redshift, pinning down the universe’s expansion rate (the Hubble Constant).',
    vocabTerm: 'Cosmological Redshift (z)',
    vocabDefinition:
      'The stretching of light to longer, redder wavelengths caused by the expansion of space while the light travels to our telescopes.',
    iconPath: 'assets/sprites/icon_quasar.png',
  },
];

export const TARGETS: CosmicTarget[] = [
  {
    id: 'venus',
    name: 'Planet Venus',
    categoryLabel: 'Inner Solar System Planet',
    iconKey: 'icon_planet',
    validRung: 1,
    trueLogLy: -5.35, // ~0.28 AU = 4.4e-6 ly
    sliderToleranceLog: 1.4,
    distanceText: '0.28 AU (2.3 light-minutes)',
    description:
      'Our closest planetary neighbor, wrapped in thick reflective clouds. We need its exact distance to lock in the scale of Earth’s orbit!',
    clues: [
      'Strong radio pulses bounce cleanly off its surface in under 5 minutes.',
      'Orbits inside our own Solar System (well under 1 AU away).',
    ],
    successInsight:
      'Radar echo locked! Timing the 4.6-minute radio round trip pins down 1 AU—the foundation ruler for the entire Cosmic Distance Ladder.',
    tooCloseHint: 'Check the scale—Venus is right in the Solar System radar zone!',
    tooFarHint: 'Way too far! Venus is right next door in our Solar System, reachable by radio echoes in minutes.',
    isAnchor: false,
    workflowNote: 'Real Workflow: Goldstone & Arecibo radio dishes bounced radar off Venus in 1961 to measure the Astronomical Unit.',
  },
  {
    id: 'eros',
    name: 'Asteroid 433 Eros',
    categoryLabel: 'Near-Earth Asteroid',
    iconKey: 'icon_planet',
    validRung: 1,
    trueLogLy: -5.6, // ~0.15 AU
    sliderToleranceLog: 1.5,
    distanceText: '0.15 AU (1.2 light-minutes)',
    description:
      'A peanut-shaped rocky asteroid swinging past Earth’s orbit. Tracking its exact path verifies our Solar System radar ruler.',
    clues: [
      'Direct radio echo returns in just 2.5 minutes.',
      'Nearby Solar System body—no starlight brightness tricks needed.',
    ],
    successInsight:
      'Radar confirmed! Our Solar System baseline (1 AU) is now calibrated with razor-sharp precision, ready to launch into interstellar space.',
    tooCloseHint: 'Slide slightly inside the Solar System Radar band.',
    tooFarHint: 'Too distant! Eros is a nearby asteroid inside the Solar System, easily pinged by radio waves.',
    isAnchor: false,
    workflowNote: 'Real Workflow: Planetary radar measures asteroid distances to within a few meters for planetary defense and orbital metrology.',
  },
  {
    id: 'proxima',
    name: 'Proxima Centauri',
    categoryLabel: 'Closest Star Beyond the Sun',
    iconKey: 'icon_star',
    validRung: 2,
    trueLogLy: 0.63, // 4.24 ly
    sliderToleranceLog: 1.2,
    distanceText: '4.24 light-years',
    description:
      'A small red dwarf star—our Sun’s nearest stellar neighbor. Too far for radar echoes (an echo would take 8.5 years!), so we need geometry.',
    clues: [
      'Appears to wiggle slightly against distant background stars every 6 months.',
      'Located just a few light-years away in our local Milky Way neighborhood.',
    ],
    successInsight:
      'Parallax triangle solved! Using Earth’s 2-AU orbit as a baseline, Proxima’s tiny 0.77-arcsecond shift reveals its exact 4.24 light-year distance.',
    tooCloseHint: 'Radar can’t reach stars—the radio signal would fade to nothing over 8+ years! Slide up to Stellar Parallax.',
    tooFarHint: 'Too far out! Proxima Centauri is the very closest star to Earth, right in the nearby Parallax band.',
    isAnchor: false,
    workflowNote: 'Real Workflow: ESA’s Gaia spacecraft measures stellar parallax angles smaller than the width of a human hair seen from 1,000 km away.',
  },
  {
    id: 'hyades',
    name: 'Hyades Star Cluster',
    categoryLabel: 'ANCHOR BRIDGE • Nearby Open Cluster',
    iconKey: 'icon_cluster',
    validRung: 3,
    bridgeRung: 2,
    trueLogLy: 2.18, // 153 ly
    sliderToleranceLog: 1.15,
    distanceText: '153 light-years',
    description:
      'A V-shaped cluster of hundreds of sibling stars in Taurus. It is close enough for Gaia parallax AND rich enough to calibrate Star Cluster fitting!',
    clues: [
      'OVERLAPPING ANCHOR: Close enough for Stellar Parallax AND has a full star color-brightness curve.',
      'Bridges Rung 2 (Parallax) into Rung 3 (Main-Sequence Fitting) at ~150 ly.',
    ],
    successInsight:
      'Anchor Bridge locked! Because Gaia measures the Hyades directly via parallax, its H-R color-brightness curve becomes our master template for farther clusters!',
    tooCloseHint: 'The Hyades is farther than individual nearby stars—slide to the ~150 ly overlap between Parallax and Star Clusters.',
    tooFarHint: 'Too far! The Hyades is the closest open star cluster to Earth, right around 153 light-years.',
    isAnchor: true,
    workflowNote: 'Real Workflow: Astronomers calibrate the Main-Sequence ruler directly against Gaia’s parallax distances to the Hyades cluster.',
  },
  {
    id: 'pleiades',
    name: 'Pleiades (Seven Sisters)',
    categoryLabel: 'Open Star Cluster',
    iconKey: 'icon_cluster',
    validRung: 3,
    trueLogLy: 2.65, // 444 ly
    sliderToleranceLog: 1.25,
    distanceText: '444 light-years',
    description:
      'A dazzling blue cluster of young stars wrapped in delicate dust clouds. Match its star brightness curve against our calibrated Hyades template!',
    clues: [
      'Hundreds of sibling stars born together form a crisp Main-Sequence line.',
      'Sits hundreds of light-years away in the Milky Way.',
    ],
    successInsight:
      'Cluster fitted! Comparing the Pleiades’ Main Sequence to the Hyades confirms it sits 444 light-years away—matching Gaia’s independent check!',
    tooCloseHint: 'Too close! Slide out to hundreds of light-years in the Star Clusters band.',
    tooFarHint: 'Too far! The Pleiades lives inside our own Milky Way, not in another galaxy.',
    isAnchor: false,
    workflowNote: 'Real Workflow: Main-Sequence Fitting lets astronomers map star clusters thousands of light-years deep across the Milky Way.',
  },
  {
    id: 'delta_cephei',
    name: 'Delta Cephei',
    categoryLabel: 'ANCHOR BRIDGE • Galactic Cepheid',
    iconKey: 'icon_cepheid',
    validRung: 4,
    bridgeRung: 2,
    trueLogLy: 2.95, // 887 ly
    sliderToleranceLog: 1.3,
    distanceText: '887 light-years',
    description:
      'The famous prototype Cepheid variable star! It swells and pulses every 5.37 days—and it is close enough in our galaxy for direct parallax calibration.',
    clues: [
      'OVERLAPPING ANCHOR: Pulses steadily every 5.37 days AND has a known Gaia parallax distance!',
      'Calibrates the Cepheid Period-Luminosity Law at ~900 light-years.',
    ],
    successInsight:
      'Golden Anchor locked! Measuring Delta Cephei directly calibrates Leavitt’s Law—turning pulsing Cepheid stars into cosmic lighthouses across millions of light-years!',
    tooCloseHint: 'Delta Cephei is nearly 900 light-years away—slide into the overlap where Parallax/Clusters meet Cepheids.',
    tooFarHint: 'Whoa, not another galaxy yet! Delta Cephei is a nearby anchor star right inside our Milky Way (~887 ly).',
    isAnchor: true,
    workflowNote: 'Real Workflow: Hubble & Gaia parallax measurements of nearby Milky Way Cepheids anchor the entire extragalactic distance scale.',
  },
  {
    id: 'andromeda',
    name: 'Andromeda Galaxy (M31)',
    categoryLabel: 'Nearest Major Spiral Galaxy',
    iconKey: 'icon_cepheid',
    validRung: 4,
    trueLogLy: 6.4, // 2.5 million ly
    sliderToleranceLog: 1.35,
    distanceText: '2.5 million light-years',
    description:
      'A majestic spiral galaxy of one trillion stars. Way too far for parallax or open clusters—but we can spot individual pulsing Cepheid stars inside its arms!',
    clues: [
      'Telescopes detect pulsing Cepheid variable stars glowing in its spiral arms.',
      'Located millions of light-years beyond the Milky Way.',
    ],
    successInsight:
      'Andromeda mapped! Edwin Hubble spotted a Cepheid variable here in 1923, proving Andromeda is a separate galaxy 2.5 million light-years away!',
    tooCloseHint: 'Parallax and star clusters can’t reach another galaxy! Slide up into the millions-of-light-years Cepheid band.',
    tooFarHint: 'Too far! Andromeda is our next-door neighbor galaxy—we don’t need supernovae or deep redshift to measure it.',
    isAnchor: false,
    workflowNote: 'Real Workflow: Using Cepheid variables in Andromeda forever expanded humanity’s map beyond the Milky Way.',
  },
  {
    id: 'ngc4258',
    name: 'Galaxy NGC 4258 & Hosts',
    categoryLabel: 'ANCHOR BRIDGE • Cepheid + Supernova Host',
    iconKey: 'icon_supernova',
    validRung: 5,
    bridgeRung: 4,
    trueLogLy: 7.38, // 24 million ly
    sliderToleranceLog: 1.2,
    distanceText: '24 million light-years',
    description:
      'A crucial "anchor galaxy" neighborhood where telescopes can measure BOTH pulsing Cepheid variables AND calibrate Type Ia Supernova explosions!',
    clues: [
      'OVERLAPPING ANCHOR: Bridges Rung 4 (Cepheids) to Rung 5 (Type Ia Supernovae)!',
      'Sits tens of millions of light-years away—close enough for Hubble to spot Cepheids.',
    ],
    successInsight:
      'Anchor Bridge locked! Knowing the exact distance to supernova-hosting galaxies via Cepheids calibrates the true peak brightness of every Type Ia supernova!',
    tooCloseHint: 'Slide farther out—this anchor galaxy sits ~24 million light-years away where Cepheids and Supernovae overlap.',
    tooFarHint: 'Too distant! Beyond ~100 million light-years, Cepheids become too faint for Hubble to calibrate supernovae.',
    isAnchor: true,
    workflowNote: 'Real Workflow: The SH0ES team uses Hubble & JWST to observe Cepheids in ~40 galaxies that also hosted Type Ia supernovae.',
  },
  {
    id: 'virgo',
    name: 'Virgo Cluster (SN 1994D)',
    categoryLabel: 'Distant Galaxy Cluster',
    iconKey: 'icon_supernova',
    validRung: 5,
    trueLogLy: 7.73, // 54 million ly
    sliderToleranceLog: 1.3,
    distanceText: '54 million light-years',
    description:
      'A massive city of over 1,300 galaxies! A brilliant white dwarf just detonated as Supernova 1994D on the edge of galaxy NGC 4526.',
    clues: [
      'A white dwarf exploded at a standard peak brightness outshining billions of stars.',
      'Tens of millions of light-years away in a rich galaxy cluster.',
    ],
    successInsight:
      'Supernova calibrated! Comparing SN 1994D’s peak brightness to our anchored standard candle confirms the Virgo Cluster lies 54 million light-years away.',
    tooCloseHint: 'Too close! The Virgo Cluster is tens of millions of light-years out—use the Type Ia Supernovae rung.',
    tooFarHint: 'A bit too far! Virgo is relatively nearby on cosmic scales (~54 million ly), well inside the Supernova band.',
    isAnchor: false,
    workflowNote: 'Real Workflow: Wide-field robotic telescopes scan the night sky every few nights to catch Type Ia supernovae right at peak brightness.',
  },
  {
    id: 'coma',
    name: 'Coma Galaxy Cluster',
    categoryLabel: 'ANCHOR BRIDGE • Supernova + Redshift Anchor',
    iconKey: 'icon_quasar',
    validRung: 6,
    bridgeRung: 5,
    trueLogLy: 8.51, // 320 million ly
    sliderToleranceLog: 1.25,
    distanceText: '320 million light-years',
    description:
      'A giant distant cluster of over 1,000 galaxies moving steadily with the expanding universe. It hosts Type Ia supernovae AND shows crisp cosmological redshift!',
    clues: [
      'OVERLAPPING ANCHOR: Bridges Rung 5 (Type Ia Supernovae) into Rung 6 (Cosmological Redshift)!',
      'Hundreds of millions of light-years away—far enough that cosmic expansion dominates.',
    ],
    successInsight:
      'Final Anchor Bridge locked! Comparing Coma’s supernova distance to its stretched red light pins down the universe’s expansion rate (Hubble Constant)!',
    tooCloseHint: 'Coma is hundreds of millions of light-years away—slide into the overlap between Type Ia Supernovae and Redshift.',
    tooFarHint: 'Too far out! Coma sits at ~320 million light-years—close enough to still bridge Supernovae with Redshift.',
    isAnchor: true,
    workflowNote: 'Real Workflow: Measuring both supernovae and spectral redshift in clusters like Coma calibrates the Hubble-Lemaître Law.',
  },
  {
    id: 'quasar_3c273',
    name: 'Quasar 3C 273',
    categoryLabel: 'Supermassive Active Galaxy Core',
    iconKey: 'icon_quasar',
    validRung: 6,
    trueLogLy: 9.38, // 2.4 billion ly
    sliderToleranceLog: 1.2,
    distanceText: '2.4 billion light-years',
    description:
      'One of the brightest beacons in the cosmos—a supermassive black hole devouring gas. Its hydrogen light lines are stretched noticeably toward red (z = 0.158)!',
    clues: [
      'Spectrograph reveals its light waves are stretched toward the red end of the spectrum.',
      'Billions of light-years away in the deep expanding universe.',
    ],
    successInsight:
      'Redshift decoded! Stretching its spectrum back to rest reveals Quasar 3C 273 shines from 2.4 billion light-years away!',
    tooCloseHint: 'Way too close! Billions of light-years out, only Cosmological Redshift can reliably map the deep universe.',
    tooFarHint: 'Slide slightly into the Cosmological Redshift band (around 2.4 billion light-years).',
    isAnchor: false,
    workflowNote: 'Real Workflow: Astronomer Maarten Schmidt decoded 3C 273’s redshifted hydrogen lines in 1963, unlocking the distant universe.',
  },
  {
    id: 'gn_z11',
    name: 'Early Galaxy GN-z11',
    categoryLabel: 'Primordial Universe Galaxy',
    iconKey: 'icon_quasar',
    validRung: 6,
    trueLogLy: 10.13, // 13.4 billion ly light-travel distance
    sliderToleranceLog: 1.1,
    distanceText: '13.4 billion light-years (light-travel)',
    description:
      'One of the earliest, most distant galaxies ever confirmed by the James Webb Space Telescope! Its ultraviolet light has been stretched all the way into infrared (z = 10.6).',
    clues: [
      'Extreme cosmological redshift (z = 10.6): light stretched over 11× longer by expanding space!',
      'At the very top of the Cosmic Distance Ladder—over 13 billion light-years back in time.',
    ],
    successInsight:
      'ALL 6 RUNGS CALIBRATED! From a 4-minute radio echo off Venus to a 13.4-billion-year-old galaxy seen by JWST—you have mapped the observable universe!',
    tooCloseHint: 'GN-z11 sits at the extreme top of the ladder (over 13 billion light-years)—slide all the way into Deep Redshift!',
    tooFarHint: 'Place GN-z11 right near the top of the Cosmological Redshift band!',
    isAnchor: false,
    workflowNote: 'Real Workflow: JWST’s NIRSpec spectrograph measures extreme infrared redshifts to study the very first galaxies after the Big Bang.',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    badge: 'STEP 1 OF 3 • THE MISSION',
    title: 'Why Build a Distance Ladder?',
    body: 'You can’t stretch a tape measure to Andromeda! Instead, astronomers interlock 6 measurement rungs—from bouncing radar off Venus to measuring stretched red light from early galaxies. Each rung calibrates the next.',
    highlight: 'ladder',
  },
  {
    badge: 'STEP 2 OF 3 • NUMBER-LINE SLIDER',
    title: 'Read Clues & Slide to Calibrate',
    body: 'Each cosmic target comes with real observatory clues. Drag the Cosmic Distance Slider at the bottom to place the target at the right distance scale and valid rung, then tap LOCK CALIBRATION.',
    highlight: 'slider',
  },
  {
    badge: 'STEP 3 OF 3 • ANCHOR BRIDGES',
    title: 'Stop Error Cascades!',
    body: 'Special ANCHOR targets sit where two rungs overlap—like a star cluster measurable by both Parallax and Color-Brightness. Calibrate them carefully so tiny measurement errors don’t ripple upward across billions of light-years!',
    highlight: 'anchor',
  },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    term: 'Astronomical Unit (AU)',
    rungId: 1,
    plainDefinition: 'The average distance between Earth and the Sun (~93 million miles / 150 million km).',
    example: 'Venus passes as close as 0.28 AU from Earth—close enough for radio echoes!',
  },
  {
    term: 'Light-Year (ly)',
    rungId: 2,
    plainDefinition: 'A unit of distance (not time!): how far a beam of light travels in one Earth year (~6 trillion miles).',
    example: 'Proxima Centauri is 4.24 light-years away, so we see it as it looked 4.24 years ago.',
  },
  {
    term: 'Stellar Parallax',
    rungId: 2,
    plainDefinition: 'The tiny apparent shift of a nearby star against distant background stars as Earth orbits the Sun.',
    example: 'The Gaia space telescope measures parallax for over a billion Milky Way stars.',
  },
  {
    term: 'Main-Sequence Fitting',
    rungId: 3,
    plainDefinition: 'Matching a star cluster’s color-vs-brightness pattern to a nearby cluster whose distance we already know.',
    example: 'The Hyades cluster calibrates the Pleiades and other open clusters across our galaxy.',
  },
  {
    term: 'Standard Candle',
    rungId: 4,
    plainDefinition: 'Any cosmic object whose true brightness is known—letting us calculate distance from how dim it looks.',
    example: 'Both Cepheid variable stars and Type Ia supernovae act as cosmic standard candles.',
  },
  {
    term: 'Cepheid Variable',
    rungId: 4,
    plainDefinition: 'A giant star that pulses brighter and dimmer like clockwork. Slower pulse = brighter true star!',
    example: 'Cepheids inside Andromeda proved it is a separate galaxy 2.5 million light-years away.',
  },
  {
    term: 'Type Ia Supernova',
    rungId: 5,
    plainDefinition: 'A white dwarf star explosion that reaches nearly the exact same ultra-bright peak every time.',
    example: 'Bright enough to outshine an entire galaxy billions of light-years away.',
  },
  {
    term: 'Cosmological Redshift',
    rungId: 6,
    plainDefinition: 'The stretching of light waves toward red as the space between galaxies expands over billions of years.',
    example: 'JWST uses infrared redshift to measure early galaxies over 13 billion light-years away.',
  },
  {
    term: 'Error Cascade',
    plainDefinition: 'When a small measurement error on a lower rung multiplies upward through every rung calibrated on top of it.',
    example: 'If 1 AU were off by 10%, every star and galaxy on the entire ladder would be off by 10% too!',
  },
];

export function getRungById(id: RungId): RungDefinition {
  return RUNGS.find((r) => r.id === id) || RUNGS[0];
}

/** Format a log10(light-years) value into a friendly K-12 readable distance label */
export function formatLogLy(logLy: number): string {
  const ly = Math.pow(10, logLy);
  // 1 ly = 63,241 AU
  if (logLy < -2.3) {
    const au = ly * 63241.1;
    if (au < 0.1) return `${au.toFixed(2)} AU`;
    if (au < 10) return `${au.toFixed(1)} AU`;
    return `${Math.round(au)} AU`;
  }
  if (logLy < 3) {
    if (ly < 10) return `${ly.toFixed(1)} ly`;
    return `${Math.round(ly).toLocaleString()} ly`;
  }
  if (logLy < 6) {
    const kly = ly / 1e3;
    return `${kly < 10 ? kly.toFixed(1) : Math.round(kly)}k ly`;
  }
  if (logLy < 9) {
    const mly = ly / 1e6;
    return `${mly < 10 ? mly.toFixed(1) : Math.round(mly)}M ly`;
  }
  const bly = ly / 1e9;
  return `${bly < 10 ? bly.toFixed(1) : bly.toFixed(1)}B ly`;
}

/** Determine the primary default rung for a given log10(ly) slider position */
export function inferRungFromLogLy(logLy: number): RungId {
  if (logLy < -1.5) return 1;
  if (logLy < 2.05) return 2;
  if (logLy < 3.4) return 3;
  if (logLy < 7.2) return 4;
  if (logLy < 8.45) return 5;
  return 6;
}

/** Check if a given log10(ly) falls within a rung's valid range (with generous visual overlap) */
export function isLogWithinRung(logLy: number, rungId: RungId): boolean {
  const r = getRungById(rungId);
  return logLy >= r.minLogLy - 0.35 && logLy <= r.maxLogLy + 0.35;
}
