import { ConceptDefinition, StageConfig, UpgradeDefinition } from './types';

export const STAGES: StageConfig[] = [
  {
    id: 'ring',
    index: 0,
    name: 'Ring Nebula',
    catalogName: 'M57',
    morphology: 'Spherical Shell',
    targetResonance: 74,
    holdDuration: 2.2,
    hasCompanionHint: false,
    hasFlares: false,
    hasEddies: false,
    hasStorms: false,
    summary:
      'Gently sweep the expanding stellar winds into a balanced, luminous ring around the White Dwarf core.',
    realWorldFact:
      'Located 2,500 light-years away in Lyra, the Ring Nebula is actually a barrel-shaped cloud of glowing gas seen almost straight down its center—giving us a preview of our own Sun 5 billion years from now!',
    rewardEnergy: 50,
    targetRadiusAtAngle: (theta: number, baseScale: number, layerOffset = 0) => {
      const slightOval = 1 + 0.08 * Math.cos(2 * theta);
      return baseScale * (0.76 + layerOffset * 0.12) * slightOval;
    },
  },
  {
    id: 'hourglass',
    index: 1,
    name: 'Hourglass Nebula',
    catalogName: 'MyCn 18',
    morphology: 'Bipolar Hourglass',
    targetResonance: 72,
    holdDuration: 2.5,
    hasCompanionHint: true,
    hasFlares: true,
    hasEddies: false,
    hasStorms: false,
    summary:
      'Pinch the horizontal equator inward and expand the top and bottom lobes! Try toggling the Companion Star to help funnel the gas.',
    realWorldFact:
      'Astronomers believe the Engraved Hourglass Nebula gets its pinched waist because a dense ring of dust around the star’s equator—often shaped by an orbiting companion star—forces fast stellar winds out the north and south poles.',
    rewardEnergy: 75,
    targetRadiusAtAngle: (theta: number, baseScale: number, layerOffset = 0) => {
      // Polar axis vertical (sin^2 large at top/bottom, small at left/right waist)
      const sin2 = Math.sin(theta) * Math.sin(theta);
      const shape = 0.34 + 0.68 * Math.pow(sin2, 0.85);
      return baseScale * (shape + layerOffset * 0.09);
    },
  },
  {
    id: 'helix',
    index: 2,
    name: 'Helix Nebula',
    catalogName: 'NGC 7293',
    morphology: 'Double-Shell Eye',
    targetResonance: 74,
    holdDuration: 2.8,
    hasCompanionHint: false,
    hasFlares: true,
    hasEddies: true,
    hasStorms: false,
    summary:
      'Sculpt a wide, layered cosmic eye with glowing teal Oxygen inside and crimson Hydrogen outside while dodging Rogue Gravity Eddies.',
    realWorldFact:
      'Only 655 light-years away, the Helix Nebula is one of the closest planetary nebulae to Earth. Its famous "Cosmic Eye" look comes from layered shells of gas expanding at over 30 kilometers per second.',
    rewardEnergy: 95,
    targetRadiusAtAngle: (theta: number, baseScale: number, layerOffset = 0) => {
      const eyeOval = 1 + 0.14 * Math.cos(2 * theta - 0.35);
      const innerOuter = layerOffset < 0 ? 0.56 : layerOffset > 0 ? 0.96 : 0.78;
      return baseScale * innerOuter * eyeOval;
    },
  },
  {
    id: 'butterfly',
    index: 3,
    name: 'Butterfly Nebula',
    catalogName: 'NGC 6302',
    morphology: 'Bipolar Butterfly Wings',
    targetResonance: 72,
    holdDuration: 3.0,
    hasCompanionHint: true,
    hasFlares: true,
    hasEddies: true,
    hasStorms: true,
    summary:
      'Master the ultimate bipolar butterfly shroud! Stay sharp during Magnetic Storms—Flux Surges will temporarily invert your sweep direction.',
    realWorldFact:
      'The Butterfly Nebula’s wings span more than 3 light-years across! Its hidden central White Dwarf is one of the hottest known stars in our galaxy, scorching above 250,000 °C and making the surrounding gas glow brilliantly.',
    rewardEnergy: 140,
    targetRadiusAtAngle: (theta: number, baseScale: number, layerOffset = 0) => {
      // Wide horizontal butterfly wings (cos^2 large on left/right, pinched top/bottom)
      const cos2 = Math.cos(theta) * Math.cos(theta);
      const wingNotch = 1 + 0.16 * Math.sin(4 * theta) * Math.sin(4 * theta);
      const shape = (0.28 + 0.80 * Math.pow(cos2, 0.75)) * wingNotch;
      return baseScale * (shape + layerOffset * 0.08);
    },
  },
];

export const UPGRADES: UpgradeDefinition[] = [
  {
    id: 'dipole',
    kind: 'brush',
    name: 'Dipole Pinch Brush',
    description:
      'Mirrors your magnetic sweep across both sides of the star—perfect for pinching hourglass waists and sculpting symmetrical wings.',
    energyCost: 45,
    oiiiCost: 2,
    halphaCost: 0,
    nsiiCost: 0,
  },
  {
    id: 'emission_filter',
    kind: 'tool',
    name: 'Emission-Line Filter',
    description:
      'Switch between Full Spectrum, [O III] Teal Oxygen (500.7 nm), Hα Crimson Hydrogen (656.3 nm), and [N II] Outer Shell views.',
    energyCost: 35,
    oiiiCost: 1,
    halphaCost: 1,
    nsiiCost: 0,
  },
  {
    id: 'vector_mapper',
    kind: 'tool',
    name: 'Magnetic Vector Mapper',
    description:
      'Displays live astronomical force vectors showing where gas needs to move to match the target nebula blueprint.',
    energyCost: 40,
    oiiiCost: 1,
    halphaCost: 1,
    nsiiCost: 0,
  },
  {
    id: 'toroidal',
    kind: 'brush',
    name: 'Toroidal Twist Brush',
    description:
      'Swirls ionized gas into smooth circular currents and concentric rings—great for Ring and Helix nebulae.',
    energyCost: 70,
    oiiiCost: 1,
    halphaCost: 2,
    nsiiCost: 0,
  },
  {
    id: 'stabilizer',
    kind: 'brush',
    name: 'Harmonic Stabilizer',
    description:
      'Gently guides nearby gas straight toward the target shell, calms Rogue Gravity Eddies, and deflects Solar Flares.',
    energyCost: 95,
    oiiiCost: 2,
    halphaCost: 2,
    nsiiCost: 1,
  },
];

export const CONCEPTS: Record<string, ConceptDefinition> = {
  white_dwarf: {
    id: 'white_dwarf',
    kicker: 'STELLAR EVOLUTION',
    title: 'White Dwarf & Planetary Nebula',
    body: 'Stars like our Sun are too gentle to explode as supernovae. Instead, after swelling into a Red Giant, they softly puff away their outer gas layers. The exposed center is a White Dwarf—an Earth-sized, diamond-dense core whose intense ultraviolet light makes the surrounding gas glow.',
    realWorld:
      'Despite the name "planetary nebula," these clouds have nothing to do with planets! Early astronomers using small telescopes in the 1700s thought their round, greenish disks looked like gas giant planets.',
  },
  companion_star: {
    id: 'companion_star',
    kicker: 'ORBITAL DYNAMICS',
    title: 'Companion-Star Orbital Winds',
    body: 'When a dying star has a smaller companion star orbiting nearby, the companion’s gravity pulls gas into a dense ring around the equator. That ring acts like a nozzle, channeling fast stellar winds out the poles to create an Hourglass or Butterfly shape!',
    realWorld:
      'Toggle "Companion: ON" in the bottom dock whenever you want natural bipolar pinching forces to help sculpt Hourglass or Butterfly nebulae.',
  },
  solar_flare: {
    id: 'solar_flare',
    kicker: 'SPACE WEATHER HAZARD',
    title: 'Solar Flare Plasma Surge',
    body: 'Watch for glowing crimson warning cones radiating from the central star! A Solar Flare is a sudden burst of hot plasma that can blow your carefully sculpted gas out of position.',
    realWorld:
      'Drag your magnetic sweep across a charging warning cone to deflect the plasma surge before it disrupts your nebula shell!',
  },
  gravity_eddy: {
    id: 'gravity_eddy',
    kicker: 'GRAVITATIONAL ANOMALY',
    title: 'Rogue Gravity Eddy',
    body: 'Swirling purple-gold vortices are Rogue Gravity Eddies—drifting pockets of dense matter or passing clumps that tug nearby ionized gas into crooked knots.',
    realWorld:
      'Sweep directly across a Gravity Eddy (or use the Harmonic Stabilizer brush) to break up its pull and smooth out your gas shell.',
  },
  magnetic_storm: {
    id: 'magnetic_storm',
    kicker: 'FLUX SURGE ALERT',
    title: 'Magnetic Storm (Inverted Controls)',
    body: 'When twisted magnetic field lines snap and reconnect, they trigger a Flux Surge! For a few seconds, your magnetic sweep direction temporarily INVERTS—dragging right pushes gas left.',
    realWorld:
      'Real stars experience magnetic reconnection storms too! Watch the purple-crimson alert banner and electric sweep trail to know when Flux Surge inversion is active.',
  },
  emission_filter: {
    id: 'emission_filter',
    kicker: 'OBSERVATORY INSTRUMENT',
    title: 'Emission-Line Narrowband Filters',
    body: 'Different glowing gases emit very specific colors (wavelengths) of light. Doubly ionized Oxygen [O III] glows vibrant teal-emerald (500.7 nm), while Hydrogen-alpha (Hα) glows deep crimson-magenta (656.3 nm).',
    realWorld:
      'Real space telescopes like Hubble and James Webb use narrowband emission-line filters to photograph one chemical element at a time, then combine them into breathtaking false-color images!',
  },
};

export interface TutorialStepData {
  step: number;
  title: string;
  body: string;
  goalText: string;
}

export const TUTORIAL_STEPS: TutorialStepData[] = [
  {
    step: 0,
    title: '1. Our Sun’s Gentle Future',
    body: 'Five billion years from now, our Sun will become a white-hot White Dwarf surrounded by glowing shells of Oxygen (teal) and Hydrogen (magenta). Drag across the glowing gas to wake the magnetic stellar winds!',
    goalText: 'Goal: Drag anywhere on the nebula',
  },
  {
    step: 1,
    title: '2. Sculpt the Target Ring',
    body: 'Notice the dashed blueprint ring around the star. Use Magnetic Field Sweeps to push and guide the ionized gas onto that glowing guide curve to raise Resonance Mastery!',
    goalText: 'Goal: Reach 55% Resonance Mastery',
  },
  {
    step: 2,
    title: '3. Collect Wavelength Spectra',
    body: 'Glowing spectral orbs ([O III] Teal & Hα Crimson) drift through the nebula. Sweep through or tap a spectral orb to gather Stellar Energy and unlock real astronomy tools!',
    goalText: 'Goal: Collect 1 Wavelength Spectrum orb',
  },
];
