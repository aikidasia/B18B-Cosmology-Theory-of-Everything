import { Breakthrough, ConceptExplanation, ConceptId, GlossaryTerm, TutorialStep } from './types';

export const BREAKTHROUGHS: Breakthrough[] = [
  {
    id: 'bt_magnetar',
    code: 'FRB-01 // SGR-1935',
    title: 'The Quadrillion-Gauss Dynamo',
    subtitle: '10¹⁵ Gauss Magnetic Field Confirmed',
    summary:
      'You decoded your first pulse! A Magnetar is the super-dense leftover core of a massive exploded star—about the width of a city, yet heavier than our Sun. Its magnetic field reaches 10¹⁵ Gauss: a quadrillion times stronger than Earth’s.',
    realWorld:
      'At 1,000 kilometers away, a Magnetar’s magnetic pull is strong enough to wipe every credit card on Earth and distort the shapes of atoms themselves.',
    signalFreq: 860,
    signalDM: 320,
    driftSpeed: 0.0,
    driftRange: 0,
    dmDriftRange: 0,
  },
  {
    id: 'bt_frb',
    code: 'FRB-02 // MILLISECOND FLASH',
    title: 'Fast Radio Bursts (FRBs)',
    subtitle: 'Galactic Radio Lighthouse Decoded',
    summary:
      'Fast Radio Bursts last only a few thousandths of a second, yet in that brief flash they can radiate as much radio energy as our Sun produces in an entire month! Magnetars are the leading cosmic engines behind these mysterious bursts.',
    realWorld:
      'Radio telescopes like CHIME in Canada scan the entire northern sky every day, catching hundreds of millisecond FRB sweeps just like the one on your scope.',
    signalFreq: 1080,
    signalDM: 540,
    driftSpeed: 0.42,
    driftRange: 135,
    dmDriftRange: 0,
  },
  {
    id: 'bt_dispersion',
    code: 'FRB-03 // PLASMA SWEEP',
    title: 'Intergalactic Plasma & Dispersion',
    subtitle: 'Curved Frequency Sweep Measured',
    summary:
      'Notice how the burst arrives at high frequencies first and curves down to lower frequencies? Empty space is not truly empty—it holds thin, invisible plasma (free electrons). Lower radio frequencies bump into more electrons and arrive slightly later.',
    realWorld:
      'By measuring that exact curve—called the Dispersion Measure (DM)—astronomers can weigh the invisible gas floating between galaxies millions of light-years away!',
    signalFreq: 680,
    signalDM: 720,
    driftSpeed: 0.55,
    driftRange: 170,
    dmDriftRange: 45,
  },
  {
    id: 'bt_starquake',
    code: 'FRB-04 // CRUST FRACTURE',
    title: 'Millimeter Starquakes & Gamma Flares',
    subtitle: 'Twisted Flux Loop Snap Recorded',
    summary:
      'A Magnetar’s outer crust is made of ultra-dense iron crystals locked to its twisted magnetic field lines. When magnetic tension cracks the crust by just ONE millimeter, the snapping flux loops unleash a blinding gamma-ray flare!',
    realWorld:
      'In December 2004, a giant starquake on Magnetar SGR 1806-20—50,000 light-years away—briefly ionized Earth’s upper atmosphere in a tenth of a second.',
    signalFreq: 1180,
    signalDM: 260,
    driftSpeed: 0.68,
    driftRange: 195,
    dmDriftRange: 65,
  },
  {
    id: 'bt_atoms',
    code: 'FRB-05 // ATOMIC WARP ZONE',
    title: 'Needle-Shaped Electron Clouds',
    subtitle: 'Safe Standoff Boundary Mapped',
    summary:
      'Inside a Magnetar’s extreme magnetic field, electrons can no longer orbit atoms in neat round shells. The magnetic force squeezes atomic electron clouds into thin, needle-like rods up to 200 times longer than they are wide!',
    realWorld:
      'Because normal chemical bonds break apart in needle-shaped atoms, deep-space probes must carefully balance Standoff Distance—close enough for clear radio data, far enough to keep circuits intact.',
    signalFreq: 560,
    signalDM: 810,
    driftSpeed: 0.78,
    driftRange: 215,
    dmDriftRange: 85,
  },
  {
    id: 'bt_observatory',
    code: 'FRB-06 // DEEP SPACE ARRAY',
    title: 'Real-World Radio Astrophysics',
    subtitle: 'Full Magnetar Dossier Complete',
    summary:
      'You have mastered the core workflow of a high-energy radio astrophysicist: tracking drifting frequencies, de-dispersing millisecond FRB sweeps, balancing orbital safety, and shielding sensitive receivers from gamma-ray surges.',
    realWorld:
      'Real observatories use automated de-dispersion pipelines and surge-protected cryogenic receivers to turn cosmic static into breakthroughs about how our universe works.',
    signalFreq: 960,
    signalDM: 610,
    driftSpeed: 0.88,
    driftRange: 230,
    dmDriftRange: 100,
  },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    term: 'Magnetar',
    shortTag: 'NEUTRON STAR',
    definition:
      'A rare, ultra-dense collapsed star with the strongest magnetic field known in the universe—up to 10¹⁵ Gauss.',
    analogy:
      'Imagine squeezing the entire Sun into a ball the size of a city, then turning it into a cosmic super-magnet.',
  },
  {
    term: 'Gauss (10¹⁵ G)',
    shortTag: 'MAGNETIC UNIT',
    definition:
      'A unit used to measure magnetic field strength. Earth’s field is about 0.5 Gauss; a fridge magnet is ~100 Gauss; a Magnetar reaches 1,000,000,000,000,000 Gauss.',
    analogy:
      'A Magnetar’s field is a quadrillion times stronger than the magnetic field that guides a hiking compass on Earth.',
  },
  {
    term: 'Fast Radio Burst (FRB)',
    shortTag: 'RADIO PULSE',
    definition:
      'An intensely bright flash of radio waves lasting only a few milliseconds, often triggered by Magnetar activity.',
    analogy:
      'Like a cosmic camera flash in radio light—over in the blink of an eye, yet visible across billions of light-years.',
  },
  {
    term: 'Dispersion Measure (DM)',
    shortTag: 'PLASMA DELAY',
    definition:
      'A measurement of how much free-electron plasma a radio burst traveled through, shown by how sharply the pulse curves on a waterfall scope.',
    analogy:
      'Like runners sprinting through shallow water: high-frequency waves run fast, while low-frequency waves splash behind.',
  },
  {
    term: 'Twisted Flux Loop',
    shortTag: 'MAGNETOSPHERE',
    definition:
      'A giant glowing arch of magnetic field lines anchored to the Magnetar’s crust that gets twisted like a rubber band as the star shifts.',
    analogy:
      'Twist a rubber band tighter and tighter—eventually it snaps and releases all that stored energy at once!',
  },
  {
    term: 'Starquake',
    shortTag: 'CRUST FRACTURE',
    definition:
      'A sudden crack in a Magnetar’s rigid iron crust—even a millimeter slip can release a blinding burst of gamma rays and radio waves.',
    analogy:
      'Like an earthquake on Earth, except the ground is solid neutron-star iron and the shockwave shakes space itself.',
  },
  {
    term: 'Standoff Distance',
    shortTag: 'ORBITAL SAFETY',
    definition:
      'How far an observation probe orbits from the Magnetar to balance strong, clear radio signals against dangerous magnetic stress.',
    analogy:
      'Like standing near a campfire: closer is brighter, but too close will overheat your gear!',
  },
  {
    term: 'Electron-Cloud Warping',
    shortTag: 'QUANTUM EFFECT',
    definition:
      'In a 10¹⁵ Gauss field, magnetic forces overpower electric attraction inside atoms, stretching round electron clouds into thin needles.',
    analogy:
      'Like stretching a round soap bubble into a long thin pencil—ordinary molecules cannot hold together.',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    kicker: 'MISSION BRIEFING // STEP 1 OF 3',
    title: 'Meet the Magnetar (10¹⁵ Gauss)',
    body: 'On the left is a rotating Magnetar—the strongest magnet in the universe. Its twisted violet-and-cyan magnetic flux loops store unimaginable energy, and tiny millimeter crust fractures unleash blinding flares.',
    callout:
      '<strong>Your Goal:</strong> As a high-energy radio astrophysicist, decode incoming Fast Radio Bursts (FRBs) to unlock all 6 Data Breakthroughs in your Research Log.',
    highlightTarget: 'magnetar',
  },
  {
    kicker: 'MISSION BRIEFING // STEP 2 OF 3',
    title: 'Tune the Oscilloscope Sliders',
    body: 'On the right is your FRB Waterfall Scope. Incoming radio bursts appear as glowing violet curves. Drag the <strong>Frequency Lock</strong> and <strong>Dispersion (DM)</strong> sliders until your cyan curve overlaps the violet pulse!',
    callout:
      '<strong>Tip:</strong> When both sliders match, the scope locks on in bright cyan and fills your <strong>Decode Progress</strong> bar automatically.',
    highlightTarget: 'sliders',
  },
  {
    kicker: 'MISSION BRIEFING // STEP 3 OF 3',
    title: 'Survive Starquake Overloads',
    body: 'When a Magnetar crust starquake hits, a magenta gamma-ray flare will flood your receiver and spike the overload meter. Hit the glowing <strong>AUX POWER DUMP</strong> button (or press <strong>SPACE</strong>) quickly to vent the surge!',
    callout:
      '<strong>Ready to observe?</strong> New scientific concepts will pop up with plain-language explanations as you discover them—and gameplay pauses while you read.',
    highlightTarget: 'dump',
  },
];

export const CONCEPT_EXPLANATIONS: Record<ConceptId, ConceptExplanation> = {
  first_drift: {
    id: 'first_drift',
    kicker: 'NEW PHENOMENON // SIGNAL DRIFT',
    title: 'Why Is the Frequency Wandering?',
    body: 'Your target FRB is now drifting! As the Magnetar spins and plasma clouds swirl through its twisted magnetosphere, the radio frequency shifts gently up and down.',
    callout:
      '<strong>Action:</strong> Actively track the moving violet curve by nudging your <strong>Frequency Lock</strong> (and later <strong>DM</strong>) slider to keep the cyan lock steady!',
    theme: 'cyan',
  },
  first_standoff: {
    id: 'first_standoff',
    kicker: 'ORBITAL CONTROL // STANDOFF DISTANCE',
    title: 'Balancing Signal Clarity vs. 10¹⁵ Gauss',
    body: 'You can adjust the <strong>Standoff Orbit</strong> slider to move your deep-space probe closer to or farther from the Magnetar.',
    callout:
      '<strong>Trade-Off:</strong> Moving <strong>closer</strong> boosts signal clarity for faster decoding, but enters the <strong>WARP RISK</strong> zone where extreme Gauss fields accelerate starquake overloads! Stay in <strong>OPTIMAL</strong> for a balanced boost.',
    theme: 'violet',
  },
  first_starquake: {
    id: 'first_starquake',
    kicker: 'GAMMA-RAY ALERT // STARQUAKE FLARE',
    title: 'Millimeter Crust Starquake Detected!',
    body: 'A tiny 1-millimeter crack just snapped across the Magnetar’s iron crust, whipping a twisted magnetic flux loop and blasting a gamma-ray flare at your telescope!',
    callout:
      '<strong>Action:</strong> Tap <strong>AUX POWER DUMP</strong> (or press <strong>SPACE</strong>) right away to safely discharge the excess energy before your scope shield trips.',
    theme: 'magenta',
  },
  first_log: {
    id: 'first_log',
    kicker: 'DATA BREAKTHROUGH UNLOCKED',
    title: 'Your Research Log Is Growing!',
    body: 'Congratulations on decoding your first Fast Radio Burst! Every breakthrough saves a plain-language astrophysics report to your <strong>Research Log</strong>.',
    callout:
      '<strong>Real-World Science:</strong> Click <strong>Research Log</strong> in the top bar anytime to review breakthroughs and look up terms like <em>Gauss</em>, <em>Dispersion Measure</em>, and <em>Flux Loops</em>.',
    theme: 'cyan',
  },
};
