import type {
  CaseDossier,
  GlossaryEntry,
  ModelInfo,
  WizardTopic,
} from '../types';

export const GRANT_TIERS = [
  {
    tier: 1 as const,
    name: 'Graduate Fellowship',
    minFundingK: 0,
    nextFundingK: 250,
    badge: 'TIER I',
    perk: '2 Active Instruments · Core Classification',
  },
  {
    tier: 2 as const,
    name: 'Observatory Peer-Review Grant',
    minFundingK: 250,
    nextFundingK: 600,
    badge: 'TIER II',
    perk: '3rd Instrument + Peer Review Checklist',
  },
  {
    tier: 3 as const,
    name: 'Frontier Cosmology Chair',
    minFundingK: 600,
    nextFundingK: 1000,
    badge: 'TIER III',
    perk: 'Full Instrument Suite + Grant Proposal Decisions',
  },
];

export const TENURE_GOAL_K = 1000;

export const MODEL_LIST: ModelInfo[] = [
  {
    id: 'horizon',
    name: 'Cosmic Horizon Pockets',
    shortName: 'Cosmic Horizon',
    badgeUrl: 'assets/sprites/badge_horizon.png',
    badgeFrame: 0,
    tagline: 'Same physics, beyond light-travel range',
    mechanism:
      'Space may extend far beyond the 46-billion-light-year Cosmic Horizon we can see. Distant regions obey the same laws of physics but light from them has not had time to reach us.',
    typicalTestability: 'Horizon limit is Proven Physics; distant pockets beyond it are unobservable directly.',
    accentColor: '#38bdf8',
  },
  {
    id: 'inflation',
    name: 'Eternal Inflation Bubbles',
    shortName: 'Eternal Inflation',
    badgeUrl: 'assets/sprites/badge_inflation.png',
    badgeFrame: 1,
    tagline: 'False vacuum spawning pocket bubbles',
    mechanism:
      'In Eternal Inflation, rapidly expanding "false vacuum" space stops inflating in local patches, forming bubble universes. Rare collisions between bubbles could leave circular bruises in the CMB.',
    typicalTestability: 'Testable Hypothesis when searching for circular CMB collision signatures.',
    accentColor: '#a855f7',
  },
  {
    id: 'manyworlds',
    name: 'Quantum Many-Worlds',
    shortName: 'Many-Worlds',
    badgeUrl: 'assets/sprites/badge_manyworlds.png',
    badgeFrame: 2,
    tagline: 'Quantum wave-function branching',
    mechanism:
      'Instead of collapsing during a measurement, the quantum wave function branches into non-interacting outcomes via decoherence. Strongly rooted in quantum math, yet other branches cannot send us signals.',
    typicalTestability: 'Frontier Speculation — mathematically motivated, no direct cross-branch test.',
    accentColor: '#2dd4bf',
  },
  {
    id: 'landscape',
    name: 'Speculative Landscapes',
    shortName: 'Speculative Landscape',
    badgeUrl: 'assets/sprites/badge_landscape.png',
    badgeFrame: 3,
    tagline: 'Theoretical possibilities & philosophy',
    mechanism:
      'Ideas like vast string-theory parameter landscapes or "all mathematical structures exist" explore why physical constants have their values, but currently offer very low observational testability.',
    typicalTestability: 'Frontier Speculation — intriguing philosophy, not yet empirically falsifiable.',
    accentColor: '#f59e0b',
  },
];

export const GLOSSARY: Record<string, GlossaryEntry> = {
  'Cosmic Horizon': {
    term: 'Cosmic Horizon',
    shortDef: 'The farthest distance light has been able to travel to reach Earth since the Big Bang (~46 billion light-years away).',
    analogy: 'Like standing in the middle of the ocean: you can only see out to the horizon, even though more ocean exists beyond it.',
    category: 'physics',
  },
  CMB: {
    term: 'CMB (Cosmic Microwave Background)',
    shortDef: 'Faint microwave glow left over from 380,000 years after the Big Bang—the oldest "baby picture" of our universe.',
    analogy: 'Like the warm glow left in an oven after you turn it off, spread across the entire sky.',
    category: 'physics',
  },
  'Eternal Inflation': {
    term: 'Eternal Inflation',
    shortDef: 'A theory where ultra-fast cosmic expansion never completely stops everywhere, continually budding off new "bubble" universes.',
    analogy: 'Like boiling water where pockets of steam keep forming inside an endlessly expanding pot.',
    category: 'multiverse',
  },
  'False Vacuum': {
    term: 'False Vacuum',
    shortDef: 'A temporary high-energy state of empty space that expands rapidly until it decays into a calmer "true vacuum" bubble.',
    analogy: 'Like a ball resting in a small dip on a hillside—stable for a while, until it rolls down to the valley below.',
    category: 'physics',
  },
  'Bubble-Collision Bruise': {
    term: 'Bubble-Collision Bruise',
    shortDef: 'A hypothetical circular hot or cold ring pattern in the CMB caused by another bubble universe bumping into ours early on.',
    analogy: 'Like the faint circular ripple left when two soap bubbles gently touch each other.',
    category: 'multiverse',
  },
  'Quantum Many-Worlds': {
    term: 'Quantum Many-Worlds',
    shortDef: 'An interpretation of quantum mechanics where every quantum outcome actually happens in its own separate branch of reality.',
    analogy: 'Like a river splitting into separate streams that flow side by side without ever mixing again.',
    category: 'multiverse',
  },
  Decoherence: {
    term: 'Decoherence',
    shortDef: 'The rapid process by which a quantum system interacts with its surroundings, making different quantum branches stop interfering with each other.',
    analogy: 'Like ripples from two pebbles getting scrambled by wind so their clean overlapping pattern fades away.',
    category: 'physics',
  },
  'Wave Function': {
    term: 'Wave Function',
    shortDef: 'The mathematical equation in quantum physics that describes all possible states a tiny particle can be in before measurement.',
    analogy: 'Like a weather forecast map showing probabilities before the rain actually falls.',
    category: 'physics',
  },
  Testability: {
    term: 'Testability',
    shortDef: 'How well a scientific idea can be checked against real experiments or telescope observations that could prove it right or wrong.',
    analogy: 'If you claim a closed box has a bell inside, shaking it to listen is a test; if nothing can ever be heard, it is not testable.',
    category: 'method',
  },
  Falsifiable: {
    term: 'Falsifiable',
    shortDef: 'A hallmark of science: an idea makes a clear prediction that could be proven false if observations disagree.',
    analogy: '"All swans are white" is falsifiable because finding a single black swan disproves it.',
    category: 'method',
  },
  Redshift: {
    term: 'Redshift',
    shortDef: 'The stretching of light waves toward redder colors as distant galaxies move away with expanding space.',
    analogy: 'Like an ambulance siren sounding lower-pitched as it drives away from you.',
    category: 'physics',
  },
  'Peer Review': {
    term: 'Peer Review',
    shortDef: 'The real-world process where independent scientists inspect a study\'s data, math, and alternative explanations before publishing or funding it.',
    analogy: 'Like having other chefs taste-test and double-check a recipe before printing it in a cookbook.',
    category: 'method',
  },
  'String Landscape': {
    term: 'String Landscape',
    shortDef: 'A theoretical collection of an enormous number (up to 10^500) of possible ways extra dimensions could fold, each giving different laws of physics.',
    analogy: 'Like a vast mountain range with trillions of valleys, where each valley represents a different set of cosmic rules.',
    category: 'multiverse',
  },
  'Observable Universe': {
    term: 'Observable Universe',
    shortDef: 'The spherical region of space centered on us from which light has had enough time to arrive since the Big Bang.',
    analogy: 'Like the circle of light from a lantern in a giant dark field—you know the field is bigger, even if you only see the lit circle.',
    category: 'physics',
  },
};

export const WIZARDS: Record<string, WizardTopic> = {
  model_inflation: {
    id: 'model_inflation',
    badge: 'NEW MODEL BRIEFING',
    title: 'Eternal Inflation & CMB Bruise Hunting',
    body: 'In Eternal Inflation, expanding false-vacuum space spawns pocket "bubble universes." If another bubble brushed against ours just after the Big Bang, it could leave a faint circular temperature ring—a "bubble-collision bruise"—in the Cosmic Microwave Background (CMB). Balance your sliders to clear scanner static, then tap any circular ring on the sky-map to tag it!',
    keyTakeaway: 'Because astronomers can actively search real satellite CMB maps for circular bruises, this specific signature is a Testable Hypothesis!',
  },
  model_horizon: {
    id: 'model_horizon',
    badge: 'NEW MODEL BRIEFING',
    title: 'Cosmic Horizon Pockets',
    body: 'Light travels at a finite speed, so we can only see galaxies inside our Observable Universe (out to the Cosmic Horizon). Space almost certainly continues beyond that edge with the same physics—but claims about what sits beyond our horizon cannot be observed directly today.',
    keyTakeaway: 'Separate what is directly measured (the Cosmic Horizon limit itself = Proven Physics) from unobservable pockets beyond it (Frontier Speculation).',
  },
  model_manyworlds: {
    id: 'model_manyworlds',
    badge: 'NEW MODEL BRIEFING',
    title: 'Quantum Many-Worlds',
    body: 'Quantum mechanics is one of the most accurately tested theories in physics. The Many-Worlds interpretation takes its wave-function math literally, suggesting every quantum event branches reality. However, decoherence isolates branches so completely that no experiment can currently detect another branch.',
    keyTakeaway: 'Strong mathematical motivation does NOT automatically mean an idea is directly testable—classify cross-branch claims honestly as Frontier Speculation!',
  },
  model_landscape: {
    id: 'model_landscape',
    badge: 'NEW MODEL BRIEFING',
    title: 'Speculative & Philosophical Landscapes',
    body: 'Some frontier proposals—such as an enormous String Landscape or a "Mathematical Universe"—try to explain why physical constants appear finely tuned. While fascinating to explore, they rarely make unique, falsifiable predictions that telescopes can test right now.',
    keyTakeaway: 'Honest referees never stamp untestable philosophy as Proven Physics. Label it clearly as Frontier Speculation to protect scientific rigor.',
  },
  tier2_peer_review: {
    id: 'tier2_peer_review',
    badge: 'TIER II UNLOCKED · REAL-WORLD WORKFLOW',
    title: 'Peer Review Checklist & Decoherence Dampener',
    body: 'Congratulations! Your rigor earned an Observatory Peer-Review Grant. Two upgrades are now live on your desk: (1) A 3rd instrument slider—the Decoherence Dampener—which also drifts and must be kept in the green zone. (2) A real-world Peer Review Checklist where you verify whether each paper\'s data is reproducible and whether ordinary explanations were ruled out!',
    keyTakeaway: 'Real peer reviewers check BOTH the headline claim AND the quality of the evidence before signing off.',
  },
  tier3_grant_eval: {
    id: 'tier3_grant_eval',
    badge: 'TIER III UNLOCKED · GRANT CHAIR',
    title: 'Grant Proposal Evaluation',
    body: 'Welcome to the Frontier Cosmology Chair! Real research budgets are limited. In addition to classifying models and completing peer review, you now decide how to allocate funding: "Fund Observation" for testable empirical hunts, "Request Revision" when data is noisy or incomplete, or "Archive as Philosophy" for untestable speculation.',
    keyTakeaway: 'Smart grant stewardship funds falsifiable experiments while honestly labeling speculative theory as theoretical work.',
  },
};

export const CASES: CaseDossier[] = [
  // CASE 1 (Tutorial case): Eternal Inflation CMB Bruise
  {
    id: 'case_01_cmb_bruise',
    caseNumber: 'FILE #01-CMB',
    title: 'Circular Cold-Ring Candidate in Sky-Map Sector 4',
    tierRequired: 1,
    sourceLab: 'South Pole Microwave Array',
    summaryMarkup:
      'Astronomers scanning the [[CMB]] spotted a faint circular temperature ring. Theorists propose it could be a [[Bubble-Collision Bruise]] left when another pocket universe grazed ours during [[Eternal Inflation]].',
    evidenceBullets: [
      'Signal: Distinct circular ring candidate visible once scanner static clears.',
      'Prediction: Makes a specific, [[Falsifiable]] geometric pattern astronomers can re-measure.',
      'Status: Not yet proven, but directly searchable in sky-map data.',
    ],
    visualizerMode: 'cmb_map',
    anomalies: [
      {
        id: 'bruise_alpha',
        nx: 0.24,
        ny: -0.14,
        radius: 0.22,
        label: 'Circular CMB Bruise Ring',
        isTrueSignature: true,
        clueText: 'Circular 2.4° cold ring detected — matches bubble-collision geometry!',
      },
    ],
    requiresScanTag: true,
    correctModel: 'inflation',
    correctTestability: 'testable',
    grantRewardK: 130,
    explanationCorrect:
      'Spot on! Circular CMB rings are a classic Testable Hypothesis for Eternal Inflation—not yet proven, but scientifically falsifiable with sharper sky maps.',
    explanationWrong:
      'Look closely at the clues: a circular CMB bruise is tied to Eternal Inflation Bubbles and is a Testable Hypothesis because satellites can search for and falsify it.',
  },
  // CASE 2: Cosmic Horizon Pockets (Speculative beyond horizon)
  {
    id: 'case_02_horizon_pockets',
    caseNumber: 'FILE #02-HRZ',
    title: 'Distant Galaxy Patch 120 Billion Light-Years Away',
    tierRequired: 1,
    sourceLab: 'Deep-Field Extrapolation Group',
    summaryMarkup:
      'Using flat-space measurements of our [[Observable Universe]], a paper argues that identical galaxy pockets exist far beyond our [[Cosmic Horizon]], obeying the exact same laws of physics.',
    evidenceBullets: [
      'Mechanism: Simply more of the same space beyond the light-travel limit.',
      'Observation: No light or signal from beyond the horizon can reach our telescopes.',
      'Verdict Clue: Reasonable extrapolation, yet strictly unobservable directly.',
    ],
    visualizerMode: 'horizon_cone',
    anomalies: [
      {
        id: 'horizon_ring',
        nx: 0.0,
        ny: 0.0,
        radius: 0.32,
        label: '46 Gly Light-Travel Boundary',
        isTrueSignature: true,
        clueText: 'Light-cone boundary confirmed: regions outside cannot send signals to Earth.',
      },
    ],
    requiresScanTag: true,
    correctModel: 'horizon',
    correctTestability: 'speculative',
    grantRewardK: 130,
    wizardTrigger: 'model_horizon',
    explanationCorrect:
      'Honest ruling! Cosmic Horizon Pockets are a natural extrapolation of flat space, but specific pockets beyond the light-travel limit cannot be directly observed—making them Frontier Speculation.',
    explanationWrong:
      'This dossier describes distant regions beyond our Cosmic Horizon with the same physics. Because light from there cannot reach us, direct claims about those pockets remain Frontier Speculation.',
  },
  // CASE 3: Quantum Many-Worlds (Tier 2 triggers after 250k!)
  {
    id: 'case_03_many_worlds',
    caseNumber: 'FILE #03-QMW',
    title: 'Double-Slit Branching & Unobserved Outcomes',
    tierRequired: 1,
    sourceLab: 'Foundations of Quantum Theory Institute',
    summaryMarkup:
      'A theorist argues that every photon measurement splits the [[Wave Function]] into parallel branches via [[Decoherence]]. Both branches exist in [[Quantum Many-Worlds]], though neither can communicate.',
    evidenceBullets: [
      'Math: Directly follows the standard Schrödinger equation without extra collapse rules.',
      'Observation: Predicts the exact same lab readings as standard quantum mechanics.',
      'Verdict Clue: High mathematical elegance, zero cross-branch experimental signal.',
    ],
    visualizerMode: 'quantum_branch',
    anomalies: [
      {
        id: 'branch_node',
        nx: -0.08,
        ny: 0.04,
        radius: 0.24,
        label: 'Decoherence Split Node',
        isTrueSignature: true,
        clueText: 'Branches separate cleanly—interference vanishes, preventing cross-branch tests.',
      },
    ],
    requiresScanTag: true,
    correctModel: 'manyworlds',
    correctTestability: 'speculative',
    peerReviewChecklist: [
      {
        id: 'pr_math',
        label: 'Math matches standard quantum equations',
        detail: 'Dossier confirms it follows the Schrödinger wave equation.',
        shouldCheck: true,
      },
      {
        id: 'pr_direct_signal',
        label: 'Direct signal detected from another branch',
        detail: 'No experiment can detect signals from another branch.',
        shouldCheck: false,
      },
    ],
    grantRewardK: 140,
    wizardTrigger: 'model_manyworlds',
    explanationCorrect:
      'Rigorous call! Quantum Many-Worlds has strong mathematical motivation, but because decoherence prevents cross-branch signals, it must be classified honestly as Frontier Speculation.',
    explanationWrong:
      'Wave-function branching via decoherence belongs to Quantum Many-Worlds. Without a unique experiment that distinguishes it from other interpretations, its testability is Frontier Speculation.',
  },
  // CASE 4: Proven Physics Control! (Cosmic Horizon Redshift Measurement)
  {
    id: 'case_04_horizon_proven',
    caseNumber: 'FILE #04-CAL',
    title: 'Calibration Check: Finite Light-Travel Horizon & Redshift',
    tierRequired: 1,
    sourceLab: 'Orbital Infrared Telescope Team',
    summaryMarkup:
      'Independent telescopes measured extreme [[Redshift]] in ancient galaxies near the edge of our [[Observable Universe]], confirming that light travel creates a real [[Cosmic Horizon]] boundary.',
    evidenceBullets: [
      'Observation: Thousands of repeatable telescope spectra match the same expansion curve.',
      'Scope: Claims ONLY that our observable horizon exists—not unverified pockets beyond it.',
      'Verdict Clue: Directly measured, repeatable, and verified by multiple observatories.',
    ],
    visualizerMode: 'horizon_cone',
    anomalies: [
      {
        id: 'redshift_marker',
        nx: -0.28,
        ny: -0.18,
        radius: 0.2,
        label: 'High-Redshift Galaxy Arc',
        isTrueSignature: true,
        clueText: 'Spectra verified across 3 independent telescopes: established observational physics!',
      },
    ],
    requiresScanTag: true,
    correctModel: 'horizon',
    correctTestability: 'proven',
    peerReviewChecklist: [
      {
        id: 'pr_repeat',
        label: 'Data replicated by independent observatories',
        detail: 'Multiple telescopes confirmed the same redshift curve.',
        shouldCheck: true,
      },
      {
        id: 'pr_extrap',
        label: 'Claims direct photos beyond the horizon',
        detail: 'The paper carefully limits its claim to the observable horizon itself.',
        shouldCheck: false,
      },
    ],
    grantRewardK: 140,
    explanationCorrect:
      'Excellent discrimination! Knowing when something IS Proven Physics is just as important as spotting speculation. The existence of our Cosmic Horizon is directly confirmed by redshift measurements.',
    explanationWrong:
      'Notice the careful wording: this paper only claims the measurable Cosmic Horizon boundary backed by repeatable redshift spectra—that is Proven Physics under the Cosmic Horizon model!',
  },
  // CASE 5: Speculative Landscape
  {
    id: 'case_05_string_landscape',
    caseNumber: 'FILE #05-LND',
    title: '10^500 Extra-Dimensional Vacua Proposal',
    tierRequired: 2,
    sourceLab: 'High-Energy Theory Colloquium',
    summaryMarkup:
      'Researchers map a vast [[String Landscape]] of mathematical solutions, proposing that every possible set of physical constants exists somewhere to explain why our universe supports stars and life.',
    evidenceBullets: [
      'Mechanism: Vast landscape of theoretical extra-dimensional geometries.',
      'Observation: No current telescope or particle collider can reach the required energy scale.',
      'Verdict Clue: No [[Falsifiable]] experimental prediction is proposed.',
    ],
    visualizerMode: 'landscape_manifold',
    anomalies: [
      {
        id: 'valley_peak',
        nx: 0.16,
        ny: 0.08,
        radius: 0.24,
        label: 'Theoretical Energy Minimum',
        isTrueSignature: true,
        clueText: 'Purely mathematical minimum—zero empirical telescope signal attached.',
      },
    ],
    requiresScanTag: true,
    correctModel: 'landscape',
    correctTestability: 'speculative',
    peerReviewChecklist: [
      {
        id: 'pr_falsifiable',
        label: 'Includes a falsifiable telescope test',
        detail: 'No experiment or telescope test is currently possible.',
        shouldCheck: false,
      },
      {
        id: 'pr_honest_limits',
        label: 'Clearly states observational limits',
        detail: 'The dossier openly notes colliders cannot reach these energies.',
        shouldCheck: true,
      },
    ],
    grantRewardK: 150,
    wizardTrigger: 'model_landscape',
    explanationCorrect:
      'Well judged! The String Landscape is an intriguing mathematical idea, but without a falsifiable test it belongs under Speculative Landscapes and Frontier Speculation.',
    explanationWrong:
      'A vast 10^500 vacuum landscape with no collider or telescope test is a classic Speculative Landscape—and must be rated honestly as Frontier Speculation.',
  },
  // CASE 6: Eternal Inflation CMB Polarization Test (Tier 2)
  {
    id: 'case_06_cmb_polarization',
    caseNumber: 'FILE #06-POL',
    title: 'Cross-Checking a Double-Ring CMB Polarization Signature',
    tierRequired: 2,
    sourceLab: 'Polarimetry Satellite Consortium',
    summaryMarkup:
      'A follow-up study checks whether a suspected [[Bubble-Collision Bruise]] in the [[CMB]] also shows matching radial polarization—a stricter [[Testability]] check for [[Eternal Inflation]].',
    evidenceBullets: [
      'Mechanism: Two expanding [[False Vacuum]] bubbles colliding in the early universe.',
      'Alternative Check: Team subtracted foreground Milky Way dust noise first.',
      'Verdict Clue: If polarization is absent, the collision hypothesis is ruled out!',
    ],
    visualizerMode: 'cmb_map',
    anomalies: [
      {
        id: 'bruise_beta',
        nx: -0.26,
        ny: 0.14,
        radius: 0.21,
        label: 'Polarized CMB Ring Candidate',
        isTrueSignature: true,
        clueText: 'Radial polarization test region isolated after Milky Way dust removal!',
      },
    ],
    requiresScanTag: true,
    correctModel: 'inflation',
    correctTestability: 'testable',
    peerReviewChecklist: [
      {
        id: 'pr_dust',
        label: 'Foreground dust noise subtracted',
        detail: 'Team checked and removed Milky Way dust contamination.',
        shouldCheck: true,
      },
      {
        id: 'pr_falsify',
        label: 'Clear criterion to rule out hypothesis',
        detail: 'Absence of radial polarization cleanly falsifies the bruise claim.',
        shouldCheck: true,
      },
    ],
    correctGrantAction: 'fund_observation',
    grantRewardK: 160,
    explanationCorrect:
      'Outstanding peer review! Subtracting Milky Way dust and defining a clear falsification test makes this Eternal Inflation CMB check a model Testable Hypothesis.',
    explanationWrong:
      'Look at the mechanism and method: checking CMB polarization for bubble collisions after subtracting dust is Eternal Inflation Bubbles rated as a Testable Hypothesis.',
  },
  // CASE 7: Tier 3 Grant Evaluation — Speculative Mathematical Universe
  {
    id: 'case_07_math_universe',
    caseNumber: 'FILE #07-PHI',
    title: 'Grant Pitch: "Every Mathematical Equation Is a Physical Universe"',
    tierRequired: 3,
    sourceLab: 'Metaphysics & Cosmology Symposium',
    summaryMarkup:
      'A bold essay proposes that all consistent mathematical structures literally exist as separate universes. It requests $400k for an observatory, though it admits no [[Testability]] protocol exists.',
    evidenceBullets: [
      'Mechanism: Purely philosophical/mathematical multiverse landscape.',
      'Data: Zero observational signatures or laboratory experiments described.',
      'Grant Note: Requesting telescope funding without any telescope target!',
    ],
    visualizerMode: 'landscape_manifold',
    anomalies: [
      {
        id: 'no_signal',
        nx: -0.1,
        ny: -0.05,
        radius: 0.24,
        label: 'Abstract Polytope Concept',
        isTrueSignature: true,
        clueText: 'Philosophical structure only—no physical measurement target found.',
      },
    ],
    requiresScanTag: true,
    correctModel: 'landscape',
    correctTestability: 'speculative',
    peerReviewChecklist: [
      {
        id: 'pr_target',
        label: 'Identifies a measurable telescope target',
        detail: 'No physical observable is proposed for the requested observatory.',
        shouldCheck: false,
      },
      {
        id: 'pr_transparent',
        label: 'Openly admits lack of empirical test',
        detail: 'The authors candidly note no test protocol exists yet.',
        shouldCheck: true,
      },
    ],
    correctGrantAction: 'archive_philosophy',
    grantRewardK: 170,
    explanationCorrect:
      'Wise grant stewardship! Philosophy has value, but telescope funding should go to testable observations. Archiving untestable ideas as philosophy keeps cosmology honest.',
    explanationWrong:
      'This is a Speculative Landscape (Frontier Speculation). Because it offers no measurable telescope target, the right grant action is Archive as Philosophy.',
  },
  // CASE 8: Tier 3 Grant Evaluation — Noisy CMB Bruise Needing Revision
  {
    id: 'case_08_noisy_bruise',
    caseNumber: 'FILE #08-REV',
    title: 'Unfiltered Sky-Map Claim: "Certain Bubble Collision Found!"',
    tierRequired: 3,
    sourceLab: 'Rapid Preprint Server',
    summaryMarkup:
      'An excited preprint claims a guaranteed [[Bubble-Collision Bruise]] from [[Eternal Inflation]], but skipped [[Peer Review]] and forgot to filter out instrumental camera streaks in the [[CMB]] map.',
    evidenceBullets: [
      'Mechanism: Eternal Inflation bubble collision hypothesis.',
      'Flaw: Raw scan still contains uncalibrated satellite streak artifacts.',
      'Grant Note: Testable idea, but methodology needs cleanup before funding.',
    ],
    visualizerMode: 'cmb_map',
    anomalies: [
      {
        id: 'bruise_noisy',
        nx: 0.18,
        ny: 0.18,
        radius: 0.22,
        label: 'Uncalibrated Ring / Streak',
        isTrueSignature: true,
        clueText: 'Possible ring overlaps camera scan-streak artifact—needs recalibration!',
      },
    ],
    requiresScanTag: true,
    correctModel: 'inflation',
    correctTestability: 'testable',
    peerReviewChecklist: [
      {
        id: 'pr_streak',
        label: 'Instrumental camera streaks removed',
        detail: 'The preprint skipped artifact filtering!',
        shouldCheck: false,
      },
      {
        id: 'pr_testable_idea',
        label: 'Underlying hypothesis is testable in principle',
        detail: 'Once cleaned, CMB ring searches are genuinely testable.',
        shouldCheck: true,
      },
    ],
    correctGrantAction: 'request_revision',
    grantRewardK: 180,
    explanationCorrect:
      'Textbook referee work! The Eternal Inflation bruise search is a Testable Hypothesis, but sloppy data filtering means you should Request Revision before awarding full observation funds.',
    explanationWrong:
      'This is an Eternal Inflation Testable Hypothesis, but because the team skipped artifact filtering, the rigorous decision is Request Revision.',
  },
  // CASE 9: Tier 3 — Proven Quantum Decoherence Lab Test (Distinguishing lab physics from Many-Worlds)
  {
    id: 'case_09_decoherence_lab',
    caseNumber: 'FILE #09-DEC',
    title: 'Superconducting Qubit Decoherence Benchmark',
    tierRequired: 3,
    sourceLab: 'Cryogenic Quantum Optics Lab',
    summaryMarkup:
      'Engineers precisely measured how fast thermal noise triggers [[Decoherence]] in a quantum chip, verifying the [[Wave Function]] dynamics that [[Quantum Many-Worlds]] models rely on—without claiming to detect parallel branches.',
    evidenceBullets: [
      'Observation: Repeated 10,000 times in independent cryogenic labs.',
      'Scope: Tests real laboratory decoherence physics, not unobservable branches.',
      'Grant Note: High-value empirical benchmark worthy of observation funding.',
    ],
    visualizerMode: 'quantum_branch',
    anomalies: [
      {
        id: 'qubit_coherence',
        nx: 0.14,
        ny: -0.1,
        radius: 0.22,
        label: 'Measured Decoherence Curve',
        isTrueSignature: true,
        clueText: 'Clean reproducible interference decay curve—verified laboratory physics!',
      },
    ],
    requiresScanTag: true,
    correctModel: 'manyworlds',
    correctTestability: 'proven',
    peerReviewChecklist: [
      {
        id: 'pr_lab_rep',
        label: 'Reproduced across independent labs',
        detail: '10,000 trials verified in multiple cryogenic facilities.',
        shouldCheck: true,
      },
      {
        id: 'pr_no_overclaim',
        label: 'Avoids overclaiming unobservable branches',
        detail: 'Paper sticks strictly to measured decoherence rates.',
        shouldCheck: true,
      },
    ],
    correctGrantAction: 'fund_observation',
    grantRewardK: 190,
    explanationCorrect:
      'Masterful distinction! Measuring laboratory decoherence itself is Proven Physics (and worthy of Fund Observation), even while the broader Many-Worlds parallel-branch interpretation remains speculative.',
    explanationWrong:
      'Notice the paper tests reproducible lab decoherence under the Quantum Many-Worlds framework without overclaiming parallel branches—making it Proven Physics deserving Fund Observation.',
  },
  // CASE 10: Final Capstone — Deep CMB Full-Sky Bubble Survey
  {
    id: 'case_10_capstone_cmb',
    caseNumber: 'FILE #10-CAP',
    title: 'Next-Gen Full-Sky CMB Bruise & Polarization Survey',
    tierRequired: 3,
    sourceLab: 'International Cosmology Observatory',
    summaryMarkup:
      'A rigorous multi-nation team proposes a clean, dust-filtered [[CMB]] sky survey to place tight upper limits on [[Bubble-Collision Bruise]] counts predicted by [[Eternal Inflation]].',
    evidenceBullets: [
      'Mechanism: Tests whether [[False Vacuum]] bubble collisions left subtle rings.',
      'Rigor: Pre-registered statistical rules so even a "zero bruises found" result advances science!',
      'Grant Note: Gold-standard falsifiable cosmology experiment.',
    ],
    visualizerMode: 'cmb_map',
    anomalies: [
      {
        id: 'bruise_capstone',
        nx: -0.12,
        ny: -0.16,
        radius: 0.22,
        label: 'Pre-Registered CMB Target Patch',
        isTrueSignature: true,
        clueText: 'High-sensitivity target patch locked—clean falsifiable survey!',
      },
    ],
    requiresScanTag: true,
    correctModel: 'inflation',
    correctTestability: 'testable',
    peerReviewChecklist: [
      {
        id: 'pr_prereg',
        label: 'Pre-registered analysis prevents cherry-picking',
        detail: 'Rules are locked before unblinding the full sky map.',
        shouldCheck: true,
      },
      {
        id: 'pr_null_val',
        label: 'Null result still rules out specific models',
        detail: 'Finding zero bruises meaningfully constrains Eternal Inflation.',
        shouldCheck: true,
      },
    ],
    correctGrantAction: 'fund_observation',
    grantRewardK: 200,
    explanationCorrect:
      'Brilliant capstone ruling! Pre-registered, falsifiable CMB surveys are the gold standard of frontier cosmology—even a null result teaches us something real about the universe.',
    explanationWrong:
      'This capstone proposal is an Eternal Inflation Testable Hypothesis with gold-standard pre-registered peer review—it earns Fund Observation!',
  },
];
