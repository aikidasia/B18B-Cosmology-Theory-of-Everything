import { EpochConfig, ExplanationCard, GlossaryEntry, TutorialStep } from './types';

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'balance',
    label: 'TUTORIAL 1 / 3 · BALANCE THE SCALE',
    desktopText: 'Use A / D (or ◀ / ▶) to keep the balance beam level while Matter & Antimatter annihilate into golden light.',
    touchText: 'Hold ◀ MATTER or ANTIMATTER ▶ to keep the balance beam level as pairs annihilate into light.'
  },
  {
    id: 'coolant',
    label: 'TUTORIAL 2 / 3 · COOL THE CHAMBERS',
    desktopText: 'Annihilation creates intense heat! Press C (or click a glowing chamber) to fire Cryo-Coolant and stay in the green Stable Zone.',
    touchText: 'Annihilation creates intense heat! Tap ❄ COOLANT (or tap either glowing chamber) to stay in the green Stable Zone.'
  },
  {
    id: 'observe',
    label: 'TUTORIAL 3 / 3 · OBSERVE 1:1 ANNIHILATION',
    desktopText: 'Keep the scale balanced until observation completes—notice that at a perfect 1:1 ratio, ZERO matter survives!',
    touchText: 'Keep the scale steady until observation completes—notice that at a perfect 1:1 ratio, ZERO matter survives!'
  }
];

export const EXPLANATIONS: Record<string, ExplanationCard> = {
  annihilation: {
    id: 'annihilation',
    tag: 'EPOCH 1 · MATTER + ANTIMATTER = LIGHT',
    title: 'The Great Annihilation',
    body: 'One microsecond after the Big Bang, the universe was packed with equal amounts of Matter (Cyan) and Antimatter (Magenta). Whenever a particle meets its opposite twin, they annihilate—turning 100% of their mass into pure light (golden photons).',
    callout: 'Lab Mission: Keep the balance scale level and vent excess heat with Coolant. Watch how a perfectly equal 1:1 mix leaves behind an empty universe of pure light!'
  },
  cp_violation: {
    id: 'cp_violation',
    tag: 'EPOCH 2 · THE SAKHAROV SPARK',
    title: 'CP-Violation: Breaking the Tie',
    body: 'If Matter and Antimatter were exact mirror opposites, nothing would exist today! In 1967, physicist Andrei Sakharov explained that a tiny rule-break called CP-Violation lets heavy particles decay into Matter slightly more often than Antimatter: 1,000,000,001 to 1,000,000,000.',
    callout: 'New Tool Unlocked — CP Injector! Press SPACE (or tap INJECT CP) when the scale is level and temperatures are green/stable to save surviving Matter Baryons!'
  },
  thermal_equilibrium: {
    id: 'thermal_equilibrium',
    tag: 'EPOCH 3 · THERMAL FREEZE-OUT',
    title: 'Thermal Equilibrium & Cooling',
    body: 'In a super-hot plasma, particles constantly collide and erase asymmetries. Only as the early universe expands and cools out of thermal equilibrium can the tiny 1-in-a-billion matter excess "freeze out" and survive.',
    callout: 'Watch the Thermal Spectrograph! Keep chambers out of the red Overheating zone (erratic jitter) using Coolant so your CP-Violation injections lock in cleanly.'
  },
  cosmic_dawn: {
    id: 'cosmic_dawn',
    tag: 'EPOCH 4 · THE 10⁹ : 1 COSMIC RATIO',
    title: 'Why Anything Exists at All',
    body: 'Today, astronomers measure roughly 1 billion Cosmic Microwave Background photons for every single proton or neutron (baryon) in space—a 10⁹ : 1 ratio! Those billion photons are the fossil flash of all the pairs that annihilated, while the 1 leftover particle built every star, planet, and person.',
    callout: 'Final Lab Challenge: Sustain the 10⁹ : 1 ratio through high-energy cosmic surges to ignite a brand-new starfield!'
  },
  sandbox: {
    id: 'sandbox',
    tag: 'FREE LAB · SANDBOX MODE',
    title: 'Open Cosmology Sandbox',
    body: 'Experiment freely with the Matter-Antimatter Fulcrum, Cryo-Coolant, and CP-Violation Injector! Watch how chamber temperature changes particle motion and how tiny asymmetries create stars in the observatory window.',
    callout: 'Tip: You can tap or click directly on either containment chamber to vent localized heat!'
  }
};

export const EPOCHS: EpochConfig[] = [
  {
    index: 0,
    code: 'EPOCH 1 / 4',
    name: 'The Great Annihilation',
    timeStamp: 't = 10⁻⁶ s',
    cpUnlocked: false,
    targetProgress: 100,
    turbulenceStrength: 0.48,
    heatRate: 9.5,
    targetBaryons: 0,
    explanationId: 'annihilation',
    victorySummary: 'You witnessed 1:1 annihilation! Every pair turned into pure golden photons—leaving zero matter for stars or planets. Ready to break the symmetry?'
  },
  {
    index: 1,
    code: 'EPOCH 2 / 4',
    name: 'The Sakharov Spark',
    timeStamp: 't = 10⁻⁵ s',
    cpUnlocked: true,
    targetProgress: 100,
    turbulenceStrength: 0.72,
    heatRate: 12.0,
    targetBaryons: 5,
    explanationId: 'cp_violation',
    victorySummary: 'Your CP-Violation pulses nudged the decay ratio to 1,000,000,001 : 1,000,000,000—creating the first surviving Matter Baryons!'
  },
  {
    index: 2,
    code: 'EPOCH 3 / 4',
    name: 'Thermal Freeze-Out',
    timeStamp: 't = 10⁻⁴ s',
    cpUnlocked: true,
    targetProgress: 100,
    turbulenceStrength: 0.98,
    heatRate: 15.2,
    targetBaryons: 8,
    explanationId: 'thermal_equilibrium',
    victorySummary: 'By cooling the plasma chambers out of thermal equilibrium, you locked in the baryon excess before high-energy collisions could wash it away!'
  },
  {
    index: 3,
    code: 'EPOCH 4 / 4',
    name: 'Cosmic Dawn (10⁹ : 1)',
    timeStamp: 't = 10⁻³ s',
    cpUnlocked: true,
    targetProgress: 100,
    turbulenceStrength: 1.22,
    heatRate: 17.8,
    targetBaryons: 10,
    explanationId: 'cosmic_dawn',
    victorySummary: 'Universe Forged! You locked in the real cosmic Photon-to-Baryon ratio of 10⁹ : 1. Every star, planet, and atom in your observatory exists because of that one-in-a-billion leftover!'
  }
];

export const SANDBOX_EPOCH: EpochConfig = {
  index: 4,
  code: 'FREE LAB',
  name: 'Cosmology Sandbox',
  timeStamp: 'OPEN SIM',
  cpUnlocked: true,
  targetProgress: 999999,
  turbulenceStrength: 0.65,
  heatRate: 10.5,
  targetBaryons: 999,
  explanationId: 'sandbox',
  victorySummary: 'Open experimentation mode.',
  isSandbox: true
};

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Matter (Cyan)',
    badge: 'q · p · e⁻',
    definition: 'Ordinary particles like quarks, protons, and electrons that build atoms, stars, planets, and living things.'
  },
  {
    term: 'Antimatter (Magenta)',
    badge: 'q̄ · p̄ · e⁺',
    definition: 'The mirror-opposite twin of matter. An antiparticle has the exact same mass as its matter partner, but the opposite electrical charge.'
  },
  {
    term: 'Annihilation',
    badge: 'E = mc²',
    definition: 'When a matter particle and its antimatter twin collide, both disappear completely and convert their mass into a bright burst of pure light energy.'
  },
  {
    term: 'Photon (Golden Light)',
    badge: 'γ',
    definition: 'A tiny packet of light energy. Most of the light left over from the early universe’s annihilations still fills space today as the Cosmic Microwave Background.'
  },
  {
    term: 'CP-Violation',
    badge: 'Symmetry Break',
    definition: 'A subtle rule-break in particle physics where nature treats matter and antimatter slightly differently during particle decay—favoring matter by about 1 extra particle per billion pairs.'
  },
  {
    term: 'Baryon',
    badge: 'Protons & Neutrons',
    definition: 'Heavy matter particles made of three quarks (like protons and neutrons). Baryons form the atomic nuclei of everything we can see and touch.'
  },
  {
    term: 'Photon-to-Baryon Ratio (10⁹ : 1)',
    badge: 'η ≈ 6 × 10⁻¹⁰',
    definition: 'For every 1 surviving matter baryon in the universe, there are roughly 1 billion photons of light—direct fossil evidence of the 1,000,000,001 : 1,000,000,000 cosmic imbalance!'
  },
  {
    term: 'Thermal Equilibrium',
    badge: 'Cooling & Freeze-Out',
    definition: 'When a particle soup is too hot, reactions run forward and backward equally, erasing any asymmetry. Rapid cooling lets the tiny matter excess "freeze out" and survive.'
  }
];
