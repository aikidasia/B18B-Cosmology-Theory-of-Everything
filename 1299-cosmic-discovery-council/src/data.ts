import type {
  ConceptBriefing,
  FacilityDef,
  GlossaryEntry,
  MysteryDef,
  PolicyDef,
  TutorialStep,
} from './types';

export const MYSTERIES: MysteryDef[] = [
  {
    id: 'dark_matter',
    name: 'Dark Matter',
    shortName: 'Dark Matter',
    color: '#a78bfa',
    tagline: 'Invisible cosmic scaffolding holding galaxies together',
    plainExplanation:
      'Galaxies spin so fast they should fly apart—yet they stay intact! Scientists infer an invisible substance called dark matter adds extra gravity, making up about 85% of all matter in the universe.',
    realWorldNote:
      'Deep underground labs shield detectors from cosmic rays so they can listen for tiny bumps from dark matter particles.',
    glossaryTerms: ['dark matter', 'xenon detector'],
    synergies: [
      { target: 'dark_energy', reason: 'Mapping dark matter webs clarifies how dark energy stretches space.' },
      { target: 'quantum_gravity', reason: 'Unknown particles beyond the Standard Model point to deeper quantum laws.' },
    ],
    angleRad: -Math.PI / 2, // Top
  },
  {
    id: 'dark_energy',
    name: 'Dark Energy',
    shortName: 'Dark Energy',
    color: '#38bdf8',
    tagline: 'Mysterious push accelerating the expansion of space',
    plainExplanation:
      'Instead of slowing down under gravity, distant galaxies are speeding away from us faster and faster. Dark energy is our name for whatever drives this cosmic acceleration.',
    realWorldNote:
      'Giant telescopes measure the redshift of exploding stars billions of light-years away to track cosmic expansion history.',
    glossaryTerms: ['dark energy', 'redshift'],
    synergies: [
      { target: 'hubble_tension', reason: 'Understanding dark energy evolution helps reconcile expansion measurements.' },
      { target: 'quantum_gravity', reason: 'Vacuum energy connects empty space directly to quantum gravity.' },
    ],
    angleRad: -Math.PI / 2 + (2 * Math.PI) / 5, // Upper right
  },
  {
    id: 'hubble_tension',
    name: 'Hubble Tension',
    shortName: 'Hubble Tension',
    color: '#fbbf24',
    tagline: 'Mismatch between cosmic expansion rate measurements',
    plainExplanation:
      'Two super-accurate ways of measuring how fast the universe expands—looking at the baby universe versus nearby galaxies—give slightly different answers! That disagreement is the Hubble Tension.',
    realWorldNote:
      'Resolving a 9% measurement mismatch could reveal brand-new physics in the early universe.',
    glossaryTerms: ['Hubble constant', 'adaptive optics', 'gravitational waves'],
    synergies: [
      { target: 'dark_energy', reason: 'A precise expansion rate pins down how dark energy behaves over cosmic time.' },
      { target: 'dark_matter', reason: 'Early-universe matter density affects how fast space expanded after the Big Bang.' },
    ],
    angleRad: -Math.PI / 2 + (4 * Math.PI) / 5, // Lower right
  },
  {
    id: 'quantum_gravity',
    name: 'Quantum Gravity',
    shortName: 'Quantum Gravity',
    color: '#34d399',
    tagline: 'Uniting tiny quantum rules with Einstein’s gravity',
    plainExplanation:
      'Quantum physics explains atoms; general relativity explains stars and black holes. Inside a black hole or at the Big Bang, both rules apply at once—and right now their equations clash!',
    realWorldNote:
      'Colliders and space gravitational-wave observatories test spacetime at extreme energies near the Planck scale.',
    glossaryTerms: ['Planck scale', 'gravitational waves'],
    synergies: [
      { target: 'consciousness', reason: 'Fundamental information & quantum coherence theories inspire new tests of physical awareness.' },
      { target: 'dark_matter', reason: 'Unified theories predict new partner particles that could explain dark matter.' },
    ],
    angleRad: -Math.PI / 2 + (6 * Math.PI) / 5, // Lower left
  },
  {
    id: 'consciousness',
    name: 'Consciousness & Physics',
    shortName: 'Consciousness',
    color: '#f472b6',
    tagline: 'How physical brains and laws give rise to awareness',
    plainExplanation:
      'Atoms follow mathematical laws of physics, yet trillions of atoms arranged in a human brain experience thoughts, colors, and wonder. How does physical matter produce inner experience?',
    realWorldNote:
      'Ultra-sensitive quantum sensors and adaptive optical imaging let physicists and neuroscientists test how information flows in living brains.',
    glossaryTerms: ['quantum coherence', 'peer review'],
    synergies: [
      { target: 'quantum_gravity', reason: 'Exploring how observers and information work deepens our view of quantum reality.' },
      { target: 'hubble_tension', reason: 'Information-theoretic statistical tools sharpen how scientists analyze noisy cosmic data.' },
    ],
    angleRad: -Math.PI / 2 + (8 * Math.PI) / 5, // Upper left
  },
];

export const FACILITIES: FacilityDef[] = [
  {
    id: 'collider',
    name: 'Future Circular Collider',
    shortName: 'Next-Gen Collider',
    spritePath: 'assets/sprites/facility_collider.png',
    tierCosts: [0, 3, 6, 9],
    baseRiskPct: 22,
    breakthroughPct: 22,
    targets: [
      { mystery: 'quantum_gravity', baseGain: 14 },
      { mystery: 'dark_matter', baseGain: 10 },
      { mystery: 'consciousness', baseGain: 4 },
    ],
    plainDescription:
      'A 90-kilometer underground magnetic ring that smashes subatomic particles near light speed to recreate early-universe energies.',
    peerReviewNote:
      'High discovery ceiling for Quantum Gravity & Dark Matter; magnet cooling requires careful engineering.',
    glossaryTerms: ['Planck scale', 'dark matter', 'peer review'],
  },
  {
    id: 'xenon',
    name: 'Deep-Earth Xenon Tank',
    shortName: 'Dark-Matter Tank',
    spritePath: 'assets/sprites/facility_xenon.png',
    tierCosts: [0, 2, 4, 6],
    baseRiskPct: 14,
    breakthroughPct: 18,
    targets: [
      { mystery: 'dark_matter', baseGain: 14 },
      { mystery: 'consciousness', baseGain: 11 },
    ],
    plainDescription:
      'A super-cold tank of liquid xenon buried a mile underground, shielded from interference to catch faint dark-matter flashes and test ultra-quiet quantum coherence.',
    peerReviewNote:
      'Low risk and cost-effective. Also hosts ultra-shielded quantum bio-coherence experiments for Consciousness.',
    glossaryTerms: ['xenon detector', 'dark matter', 'quantum coherence'],
  },
  {
    id: 'lisa',
    name: 'Orbital Laser Array (LISA)',
    shortName: 'Space Interferometer',
    spritePath: 'assets/sprites/facility_lisa.png',
    tierCosts: [0, 3, 6, 9],
    baseRiskPct: 26,
    breakthroughPct: 26,
    targets: [
      { mystery: 'quantum_gravity', baseGain: 12 },
      { mystery: 'dark_energy', baseGain: 11 },
      { mystery: 'hubble_tension', baseGain: 9 },
    ],
    plainDescription:
      'Three spacecraft flying in a giant triangle millions of kilometers wide, firing lasers to sense tiny ripples in spacetime called gravitational waves.',
    peerReviewNote:
      'Highest breakthrough potential across 3 mysteries, with higher orbital alignment uncertainty.',
    glossaryTerms: ['gravitational waves', 'Hubble constant', 'dark energy'],
  },
  {
    id: 'telescope',
    name: '30-Meter Optical Telescope',
    shortName: '30m Telescope',
    spritePath: 'assets/sprites/facility_telescope.png',
    tierCosts: [0, 2, 4, 6],
    baseRiskPct: 12,
    breakthroughPct: 16,
    targets: [
      { mystery: 'hubble_tension', baseGain: 14 },
      { mystery: 'dark_energy', baseGain: 11 },
      { mystery: 'consciousness', baseGain: 7 },
    ],
    plainDescription:
      'A mountain-top giant mirror using laser-guided adaptive optics to cancel atmospheric blur, charting distant galaxies and advancing high-speed neural imaging.',
    peerReviewNote:
      'Most reliable facility on the board. Steady progress on Hubble Tension, Dark Energy, and optical bio-imaging.',
    glossaryTerms: ['adaptive optics', 'redshift', 'Hubble constant'],
  },
];

export const POLICIES: PolicyDef[] = [
  {
    id: 'peer_audit',
    name: 'Peer-Review Audit',
    shortName: 'Peer Audit ($1B)',
    cost: 1,
    unlockCycle: 1,
    summary: 'Independent scientists check facility plans, cutting delay risk by 10% across all projects this cycle.',
    realWorldWorkflow: 'Real grant agencies use peer-review panels to spot technical risks before spending billions.',
  },
  {
    id: 'public_showcase',
    name: 'Public Science Showcase',
    shortName: 'Outreach ($1B)',
    cost: 1,
    unlockCycle: 1,
    summary: 'Host open observatory nights & school livestreams, boosting Public Trust by +10%.',
    realWorldWorkflow: 'Publicly funded science thrives when families and students understand what discoveries mean.',
  },
  {
    id: 'symposium',
    name: 'Interdisciplinary Symposium',
    shortName: 'Symposium ($2B)',
    cost: 2,
    unlockCycle: 1,
    summary: 'Unite physicists & neuroscientists: +8% to Consciousness & +6% to your lowest-progress mystery.',
    realWorldWorkflow: 'Cross-field conferences spark unexpected breakthroughs between physics, astronomy, and brain science.',
  },
];

export const GLOSSARY: GlossaryEntry[] = [
  {
    key: 'dark matter',
    term: 'Dark Matter',
    plainDef: 'Invisible matter that does not shine or reflect light, but pulls on stars and galaxies with gravity.',
    example: 'Like wind you cannot see, we know dark matter is there by watching how galaxies spin.',
  },
  {
    key: 'dark energy',
    term: 'Dark Energy',
    plainDef: 'A mysterious energy spread through empty space that pushes the universe to expand faster over time.',
    example: 'Imagine tossing a ball up and watching it speed upward instead of slowing down!',
  },
  {
    key: 'Hubble constant',
    term: 'Hubble Constant',
    plainDef: 'The number that tells us how fast space is stretching today. Different methods currently disagree by about 9%.',
    example: 'Like two accurate speedometers in the same car showing 67 mph and 73 mph—scientists want to know why!',
  },
  {
    key: 'gravitational waves',
    term: 'Gravitational Waves',
    plainDef: 'Tiny ripples in the fabric of space and time caused by massive cosmic events like colliding black holes.',
    example: 'Just like dropping pebbles in a pond makes water ripples, orbiting black holes send ripples across space.',
  },
  {
    key: 'redshift',
    term: 'Redshift',
    plainDef: 'When light from a distant galaxy stretches toward redder colors because space expanded while the light traveled to us.',
    example: 'Similar to how a siren sounds lower as an ambulance drives away, light shifts redder as galaxies move away.',
  },
  {
    key: 'xenon detector',
    term: 'Xenon Detector',
    plainDef: 'A super-clean tank of liquid xenon gas kept deep underground to catch tiny flashes of light if a dark matter particle bumps an atom.',
    example: 'Putting it under a mile of rock acts like noise-canceling headphones blocking everyday cosmic radiation.',
  },
  {
    key: 'Planck scale',
    term: 'Planck Scale',
    plainDef: 'The unimaginably tiny distance where both quantum mechanics and gravity become equally strong.',
    example: 'If an atom were blown up to the size of the entire Milky Way, the Planck scale would still be smaller than a grain of sand.',
  },
  {
    key: 'adaptive optics',
    term: 'Adaptive Optics',
    plainDef: 'Smart deformable telescope mirrors that flex hundreds of times per second to undo the twinkle caused by Earth’s atmosphere.',
    example: 'Like noise-canceling for starlight—turning blurry twinkling stars into razor-sharp images.',
  },
  {
    key: 'quantum coherence',
    term: 'Quantum Coherence',
    plainDef: 'A delicate state where tiny particles stay synchronized like waves marching in step.',
    example: 'Scientists test whether warm, noisy environments like brains can protect coherence or rely on classical physics.',
  },
  {
    key: 'peer review',
    term: 'Peer Review',
    plainDef: 'When independent experts carefully check an experiment’s math, budget, and safety before funding or publishing results.',
    example: 'Think of it as a friendly team of coaches reviewing a game plan to catch mistakes early.',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: '1. Your 50-Year Discovery Mission',
    text: 'Welcome, Chair! The glowing ring on the observatory board shows the 5 biggest unsolved mysteries of modern physics. Your goal is to push all 5 gauges to 100% within 10 five-year cycles (2025–2075).',
  },
  {
    title: '2. Allocate Grants Across Mega-Experiments',
    text: 'Use the − and + buttons on the 4 frontier facilities below to assign your $14B cycle budget. Check each card’s Peer-Review Risk badge—higher-risk labs can score huge breakthroughs, while low-risk labs give steady gains.',
  },
  {
    title: '3. Unlock Discovery Synergies',
    text: 'Physics mysteries are connected! When any mystery reaches 50% (Major Clue) or 100% (Solved!), glowing constellation beams light up and boost research speed on linked mysteries by +20% to +35%.',
  },
  {
    title: '4. Protect Public Trust & Start!',
    text: 'Leaving labs unfunded for 2 cycles, hoarding unspent grants, or hitting big delays causes a Funding Shortfall that lowers Public Trust. If Trust hits 0%, the Council loses its charter. Tap “Run 5-Year Cycle” when ready!',
  },
];

export const CONCEPT_BRIEFINGS: Record<string, ConceptBriefing> = {
  first_synergy: {
    id: 'first_synergy',
    kicker: 'New System Unlocked: Discovery Synergy',
    title: 'A Clue Lights Up the Cosmic Web!',
    paragraphs: [
      'One of your mysteries crossed 50% progress, unlocking a Major Clue! Notice the glowing energy beam now linking it to neighboring mysteries on the observatory board.',
      'Connected mysteries now gain +20% bonus research speed (+35% once a linked mystery reaches 100%). Real physics works the same way: a breakthrough in one lab often gives another team the missing piece!',
    ],
    realWorldTip:
      'Real-World Link: Measuring gravitational waves from colliding neutron stars helped astronomers independently check the Hubble constant!',
  },
  first_shortfall: {
    id: 'first_shortfall',
    kicker: 'Council Alert: Funding Shortfall',
    title: 'Managing Public Trust & Risk',
    paragraphs: [
      'A funding shortfall or calibration delay lowered Public Trust this cycle. Taxpayers and international partners expect steady stewardship of multibillion-dollar labs.',
      'To rebuild Trust, solve mysteries (each 100% breakthrough restores +12% Trust!), avoid leaving facilities idle for 2 cycles in a row, or run a Public Science Showcase ($1B) or Peer-Review Audit ($1B).',
    ],
    realWorldTip:
      'Real-World Link: Major science councils publish open progress reports and hold public outreach events so communities see how frontier research benefits everyone.',
  },
  first_breakthrough: {
    id: 'first_breakthrough',
    kicker: 'Historic Breakthrough!',
    title: 'A Cosmic Mystery Solved (100%)',
    paragraphs: [
      'Congratulations, Chair! You reached 100% on a fundamental mystery of the universe! Public Trust surged by +12%, and its synergy links are now at full power (+35% boost to connected mysteries).',
      'Shift your future grant budgets toward the remaining unsolved mysteries to complete all five before the year 2075!',
    ],
    realWorldTip:
      'Real-World Link: Historic breakthroughs—like detecting the Higgs boson or first gravitational waves—took decades of patient international teamwork.',
  },
  council_workflow: {
    id: 'council_workflow',
    kicker: 'Council Workflow Tip',
    title: 'Using Peer Review & Science Policy',
    paragraphs: [
      'As Chair, you don’t just sign checks—you guide how science is practiced! Each cycle you can activate one Council Policy at the bottom bar:',
      '• Peer-Review Audit ($1B): Cuts calibration delay risk by 10% across all facilities.\n• Public Science Showcase ($1B): Boosts Public Trust by +10%.\n• Interdisciplinary Symposium ($2B): Accelerates Consciousness & your lowest mystery.',
    ],
    realWorldTip:
      'Real-World Link: Balancing hardware budgets with peer review, outreach, and cross-disciplinary conferences is a core skill of real science leadership.',
  },
};

export const REAL_WORLD_REFLECTIONS: string[] = [
  'Did you know? The real Large Hadron Collider circulates protons 11,245 times every second through superconducting magnets colder than deep space.',
  'Did you know? Underground xenon detectors sit under more than a kilometer of mountain rock to block stray cosmic rays.',
  'Did you know? Space gravitational-wave lasers must measure distance changes smaller than a single atom across millions of kilometers!',
  'Did you know? Adaptive optics mirrors on 30-meter-class telescopes flex up to 1,000 times per second to erase atmospheric twinkle.',
  'Did you know? Over 10,000 scientists and engineers from 100+ countries collaborate on modern particle physics experiments.',
  'Did you know? Solving the Hubble Tension could uncover brand-new physics from the first 380,000 years after the Big Bang.',
  'Did you know? Technologies invented for observatories and colliders helped create medical MRI scanners, touchscreens, and the World Wide Web!',
  'Did you know? Peer review is how scientists double-check each other’s work so discoveries are trustworthy and repeatable.',
  'Did you know? Studying consciousness bridges physics, biology, computer science, and philosophy in one of science’s greatest open quests.',
  'Did you know? Celebrating what we do NOT know yet is the starting point of every great scientific career!',
];

export function getMysteryById(id: string): MysteryDef {
  return MYSTERIES.find((m) => m.id === id) ?? MYSTERIES[0];
}

export function getFacilityById(id: string): FacilityDef {
  return FACILITIES.find((f) => f.id === id) ?? FACILITIES[0];
}
