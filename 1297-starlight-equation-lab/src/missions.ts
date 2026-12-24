import type { MissionDef } from './types';

export const MISSIONS: MissionDef[] = [
  {
    id: 'wien',
    index: 0,
    shortTitle: "1. Wien's Law",
    lawName: "Wien's Displacement Law",
    accentColor: '#38e0ff',
    targetName: 'RIGEL (ORION)',
    plotTitle: 'Blackbody Spectrum — Rigel',
    goalLabel: 'Find: Surface Temp (T)',
    prompt:
      "Read the peak wavelength (highest point of the light curve) from Rigel's spectrum and drop the matching values into Wien's Law to find its surface temperature.",
    symbolicFormula: 'T  =  b  /  λ_max',
    formulaLayout: [
      { kind: 'text', text: 'T =' },
      {
        kind: 'fraction',
        num: [{ kind: 'slot', slotId: 'slot_b' }],
        den: [{ kind: 'slot', slotId: 'slot_lambda_max' }],
      },
    ],
    slots: [
      {
        id: 'slot_b',
        symbol: 'b',
        placeholder: "Wien's Constant",
        expectedChipId: 'wien_b',
        wrongTip:
          "Top slot (b) needs Wien's Constant (2.898 × 10⁶ nm·K)—the universal number that links wavelength to temperature!",
      },
      {
        id: 'slot_lambda_max',
        symbol: 'λ_max',
        placeholder: 'Peak Wavelength',
        expectedChipId: 'wien_peak',
        wrongTip:
          'Bottom slot (λ_max) needs the Peak Wavelength—look at the tallest crest of the glowing curve on the plot (264 nm)!',
      },
    ],
    chips: [
      {
        id: 'wien_peak',
        label: 'Peak Crest (λ_max)',
        valueText: '264 nm',
        numericValue: 264,
        unit: 'nm',
        plotAnchor: { x: 0.27, y: 0.2 },
        plotHint: 'Highest point on Rigel’s spectrum curve (264 nm, ultraviolet-blue)',
      },
      {
        id: 'wien_b',
        label: "Wien's Constant (b)",
        valueText: '2.898×10⁶ nm·K',
        numericValue: 2898000,
        unit: 'nm·K',
        isConstant: true,
        plotHint: 'Universal physics constant: 2,898,000 nm·K',
      },
      {
        id: 'wien_vis',
        label: 'Green Midpoint',
        valueText: '550 nm',
        numericValue: 550,
        unit: 'nm',
        plotAnchor: { x: 0.56, y: 0.52 },
        plotHint: 'Middle of visible light (550 nm)—not the peak of Rigel’s curve',
      },
      {
        id: 'wien_ir',
        label: 'Infrared Tail',
        valueText: '920 nm',
        numericValue: 920,
        unit: 'nm',
        plotAnchor: { x: 0.84, y: 0.78 },
        plotHint: 'Faint infrared tail (920 nm)—much dimmer than the peak',
      },
    ],
    resultValueText: '10,977 K  (≈ 11,000 K)',
    resultMathSteps: 'T = 2,898,000 nm·K ÷ 264 nm = 10,977 K',
    resultInsight:
      'Hotter stars shine bluer! At ~11,000 Kelvin, blue-white supergiant Rigel is nearly twice as hot as our Sun (5,778 K).',
    stampName: 'Thermal Prism Stamp',
    stampPath: 'assets/badges/stamp_wien.png',
    conceptEyebrow: 'MISSION 1 • STARLIGHT COLOR',
    conceptTitle: "Wien's Law: Measuring Temperature from Color",
    conceptBody:
      'You do not need a giant thermometer to measure a star! Every hot object glows brightest at a specific color (wavelength). Shorter, bluer wavelengths mean a hotter star; longer, redder wavelengths mean a cooler star.',
    glossary: [
      {
        term: 'λ_max (Peak Wavelength)',
        definition: 'The exact wavelength (in nanometers) where a star shines brightest on its spectrum curve.',
      },
      {
        term: "b (Wien's Constant)",
        definition: 'A fixed law-of-nature number (2.898 × 10⁶ nm·K) that turns peak wavelength into temperature.',
      },
      {
        term: 'T (Kelvin, K)',
        definition: 'The scientific temperature scale starting at absolute zero. Our Sun’s surface is 5,778 K.',
      },
    ],
  },

  {
    id: 'stefan',
    index: 1,
    shortTitle: '2. Stefan-Boltzmann',
    lawName: 'Stefan-Boltzmann Law',
    accentColor: '#ffbe55',
    targetName: 'SIRIUS A (CANIS MAJOR)',
    plotTitle: 'Stellar Radius & Temperature Plot — Sirius A',
    goalLabel: 'Find: Luminosity (L)',
    prompt:
      "Pull Sirius A's measured radius (R), surface temperature (T), and the Stefan-Boltzmann constant (σ) into the equation frame to compute its total starlight power!",
    symbolicFormula: 'L  =  4π · R² · σ · T⁴',
    formulaLayout: [
      { kind: 'text', text: 'L = 4π ·' },
      { kind: 'power', slotId: 'slot_R', exponent: '2' },
      { kind: 'text', text: '·' },
      { kind: 'slot', slotId: 'slot_sigma' },
      { kind: 'text', text: '·' },
      { kind: 'power', slotId: 'slot_T', exponent: '4' },
    ],
    slots: [
      {
        id: 'slot_R',
        symbol: 'R',
        placeholder: 'Star Radius',
        expectedChipId: 'sb_radius',
        wrongTip:
          'Slot R needs the measured Radius of Sirius A (1.19 × 10⁹ m)—check the glowing Sirius A marker on the plot!',
      },
      {
        id: 'slot_sigma',
        symbol: 'σ',
        placeholder: 'S-B Constant',
        expectedChipId: 'sb_sigma',
        wrongTip:
          'Slot σ (sigma) needs the universal Stefan-Boltzmann constant (5.67 × 10⁻⁸ W/m²K⁴).',
      },
      {
        id: 'slot_T',
        symbol: 'T',
        placeholder: 'Surface Temp',
        expectedChipId: 'sb_temp',
        wrongTip:
          'Slot T needs the Surface Temperature of Sirius A (9,940 K), not our Sun’s temperature!',
      },
    ],
    chips: [
      {
        id: 'sb_radius',
        label: 'Sirius A Radius (R)',
        valueText: '1.19×10⁹ m',
        numericValue: 1.19e9,
        unit: 'm',
        plotAnchor: { x: 0.62, y: 0.32 },
        plotHint: 'Sirius A is 1.71× wider than the Sun (1.19 × 10⁹ meters)',
      },
      {
        id: 'sb_temp',
        label: 'Sirius A Temp (T)',
        valueText: '9,940 K',
        numericValue: 9940,
        unit: 'K',
        plotAnchor: { x: 0.62, y: 0.32 },
        plotHint: 'Sirius A surface temperature measured from its spectrum: 9,940 K',
      },
      {
        id: 'sb_sigma',
        label: 'S-B Constant (σ)',
        valueText: '5.67×10⁻⁸',
        numericValue: 5.67e-8,
        unit: 'W/m²K⁴',
        isConstant: true,
        plotHint: 'Stefan-Boltzmann universal constant (5.67 × 10⁻⁸ W/m²K⁴)',
      },
      {
        id: 'sb_sun_t',
        label: 'Sun Temp (Ref)',
        valueText: '5,778 K',
        numericValue: 5778,
        unit: 'K',
        plotAnchor: { x: 0.42, y: 0.56 },
        plotHint: 'Reference value for our Sun (5,778 K)—we are measuring Sirius A!',
      },
    ],
    resultValueText: '9.85 × 10²⁷ W  (25.7 × Sun)',
    resultMathSteps: 'L = 4π × (1.19×10⁹)² × (5.67×10⁻⁸) × (9,940)⁴ = 9.85×10²⁷ W',
    resultInsight:
      'Because temperature is raised to the 4th power (T⁴), a hotter star radiates vastly more energy! Sirius A outshines our Sun by more than 25 times.',
    stampName: 'Radiant Flux Stamp',
    stampPath: 'assets/badges/stamp_stefan.png',
    conceptEyebrow: 'MISSION 2 • STELLAR POWER',
    conceptTitle: 'Stefan-Boltzmann Law: Total Starlight Output',
    conceptBody:
      'A star’s total brightness (Luminosity) depends on two things: how big its surface area is (4πR²) and how fiercely hot each square meter glows (σT⁴). Even a small boost in temperature multiplies energy output dramatically!',
    glossary: [
      {
        term: 'L (Luminosity)',
        definition: 'Total energy a star radiates into space every second, measured in Watts (W).',
      },
      {
        term: 'R (Stellar Radius)',
        definition: 'Distance from the star’s center to its glowing surface, in meters.',
      },
      {
        term: 'σ (Sigma Constant)',
        definition: 'Stefan-Boltzmann constant (5.67 × 10⁻⁸ W/m²K⁴) linking temperature⁴ to radiant flux.',
      },
    ],
  },

  {
    id: 'kepler',
    index: 2,
    shortTitle: "3. Kepler's 3rd Law",
    lawName: "Kepler's Third Law (Black Hole Mass)",
    accentColor: '#a78bfa',
    targetName: 'SAGITTARIUS A* (MILKY WAY CORE)',
    plotTitle: 'Star S2 Orbital Track — Sagittarius A*',
    goalLabel: 'Find: Black Hole Mass (M)',
    prompt:
      "Track Star S2 whipping around the Milky Way's central black hole! Drag its semi-major axis (a) and orbital period (P) into Kepler's Third Law to weigh Sagittarius A*.",
    symbolicFormula: 'M  =  a³  /  P²   (in Solar Masses)',
    formulaLayout: [
      { kind: 'text', text: 'M =' },
      {
        kind: 'fraction',
        num: [{ kind: 'power', slotId: 'slot_a', exponent: '3' }],
        den: [{ kind: 'power', slotId: 'slot_P', exponent: '2' }],
      },
    ],
    slots: [
      {
        id: 'slot_a',
        symbol: 'a',
        placeholder: 'Semi-Major Axis',
        expectedChipId: 'kep_a',
        wrongTip:
          'Top slot (a) needs the Semi-Major Axis—the average orbital radius of Star S2 (1,020 AU), not its closest approach!',
      },
      {
        id: 'slot_P',
        symbol: 'P',
        placeholder: 'Orbital Period',
        expectedChipId: 'kep_p',
        wrongTip:
          'Bottom slot (P) needs the Orbital Period—how many years Star S2 takes to complete one full loop (16.05 yr)!',
      },
    ],
    chips: [
      {
        id: 'kep_a',
        label: 'Semi-Major Axis (a)',
        valueText: '1,020 AU',
        numericValue: 1020,
        unit: 'AU',
        plotAnchor: { x: 0.55, y: 0.48 },
        plotHint: 'Half the long diameter of Star S2’s elliptical orbit: 1,020 AU',
      },
      {
        id: 'kep_p',
        label: 'Orbital Period (P)',
        valueText: '16.05 yr',
        numericValue: 16.05,
        unit: 'yr',
        plotAnchor: { x: 0.25, y: 0.28 },
        plotHint: 'Time for Star S2 to complete one full orbit around Sgr A*: 16.05 years',
      },
      {
        id: 'kep_rmin',
        label: 'Closest Pass (r_min)',
        valueText: '120 AU',
        numericValue: 120,
        unit: 'AU',
        plotAnchor: { x: 0.72, y: 0.5 },
        plotHint: 'Periapsis distance (120 AU)—Kepler’s law uses the average axis (a), not r_min',
      },
      {
        id: 'kep_ecc',
        label: 'Eccentricity (e)',
        valueText: '0.88',
        numericValue: 0.88,
        unit: '',
        plotHint: 'Measures how stretched the oval is (0.88), not needed in M = a³ / P²',
      },
    ],
    resultValueText: '4.12 Million Solar Masses',
    resultMathSteps: 'M = 1,020³ ÷ 16.05² = 1,061,208,000 ÷ 257.6 = 4,119,556 M☉',
    resultInsight:
      'Astronomers won the 2020 Nobel Prize by tracking Star S2! Even though Sagittarius A* emits no starlight, its gravity reveals over 4 million Suns packed into a tiny region.',
    stampName: 'Gravity Well Stamp',
    stampPath: 'assets/badges/stamp_kepler.png',
    conceptEyebrow: 'MISSION 3 • WEIGHING BLACK HOLES',
    conceptTitle: "Kepler's Third Law: Gravity Scales the Cosmos",
    conceptBody:
      'How do you weigh an invisible black hole? Watch a star orbiting it! The stronger the central gravity, the faster the star whips around. Measuring the orbit size (a in AU) and lap time (P in years) gives the mass directly in Solar Masses!',
    glossary: [
      {
        term: 'a (Semi-Major Axis)',
        definition: 'Average distance of an orbiting star from the center, measured in AU (Earth–Sun distances).',
      },
      {
        term: 'P (Orbital Period)',
        definition: 'Total time (in Earth years) for one complete lap around the black hole or host star.',
      },
      {
        term: 'M☉ (Solar Mass)',
        definition: 'One unit equals the entire mass of our Sun—a handy cosmic weight scale!',
      },
    ],
  },

  {
    id: 'doppler',
    index: 3,
    shortTitle: '4. Doppler Redshift',
    lawName: 'Doppler Redshift & Recession Speed',
    accentColor: '#fb7185',
    targetName: 'QUASAR 3C 273 (VIRGO)',
    plotTitle: 'Spectral Line Shift — Quasar 3C 273',
    goalLabel: 'Find: Speed (v)',
    prompt:
      'Compare the Lab Rest Hydrogen-α line (λ₀) with the redshifted line from Quasar 3C 273 (λ_obs), then multiply by the speed of light (c) to clock how fast the quasar is receding!',
    symbolicFormula: 'v  =  c  ·  (λ_obs − λ₀) / λ₀',
    formulaLayout: [
      { kind: 'text', text: 'v =' },
      { kind: 'slot', slotId: 'slot_c' },
      { kind: 'text', text: '·' },
      {
        kind: 'fraction',
        num: [
          { kind: 'slot', slotId: 'slot_lobs' },
          { kind: 'text', text: '−' },
          { kind: 'slot', slotId: 'slot_l0' },
        ],
        den: [{ kind: 'text', text: 'λ₀ (656.3 nm)' }],
      },
    ],
    slots: [
      {
        id: 'slot_c',
        symbol: 'c',
        placeholder: 'Speed of Light',
        expectedChipId: 'dop_c',
        wrongTip:
          'Slot c needs the Speed of Light constant (300,000 km/s) to convert redshift z into kilometers per second!',
      },
      {
        id: 'slot_lobs',
        symbol: 'λ_obs',
        placeholder: 'Observed Line',
        expectedChipId: 'dop_obs',
        wrongTip:
          'Slot λ_obs needs the Observed Quasar H-α line on the bottom spectrum bar (760.0 nm)—shifted toward the red!',
      },
      {
        id: 'slot_l0',
        symbol: 'λ₀',
        placeholder: 'Lab Rest Line',
        expectedChipId: 'dop_rest',
        wrongTip:
          'Slot λ₀ needs the Lab Rest H-α line on the top spectrum bar (656.3 nm)—where hydrogen glows when standing still.',
      },
    ],
    chips: [
      {
        id: 'dop_obs',
        label: 'Observed H-α (λ_obs)',
        valueText: '760.0 nm',
        numericValue: 760.0,
        unit: 'nm',
        plotAnchor: { x: 0.78, y: 0.66 },
        plotHint: 'Quasar 3C 273’s stretched H-α emission line: 760.0 nm',
      },
      {
        id: 'dop_rest',
        label: 'Lab Rest H-α (λ₀)',
        valueText: '656.3 nm',
        numericValue: 656.3,
        unit: 'nm',
        plotAnchor: { x: 0.62, y: 0.34 },
        plotHint: 'Hydrogen-alpha line measured in an Earth laboratory: 656.3 nm',
      },
      {
        id: 'dop_c',
        label: 'Speed of Light (c)',
        valueText: '300,000 km/s',
        numericValue: 300000,
        unit: 'km/s',
        isConstant: true,
        plotHint: 'Universal speed limit of light: 300,000 km/s',
      },
      {
        id: 'dop_hb',
        label: 'Lab Rest H-β',
        valueText: '486.1 nm',
        numericValue: 486.1,
        unit: 'nm',
        plotAnchor: { x: 0.33, y: 0.34 },
        plotHint: 'Cyan Hydrogen-beta line (486.1 nm)—match the red H-α pair instead!',
      },
    ],
    resultValueText: 'z = 0.158  →  47,400 km/s',
    resultMathSteps: 'z = (760.0 − 656.3) ÷ 656.3 = 0.158  |  v = 300,000 × 0.158 = 47,400 km/s',
    resultInsight:
      'Quasar 3C 273 is racing away at nearly 16% the speed of light—over 2.4 billion light-years away, carried outward by the expanding universe!',
    stampName: 'Redshift Horizon Stamp',
    stampPath: 'assets/badges/stamp_doppler.png',
    conceptEyebrow: 'MISSION 4 • EXPANDING UNIVERSE',
    conceptTitle: 'Doppler Redshift: Clocking Distant Quasars',
    conceptBody:
      'Just like a passing siren lowers in pitch as it moves away, light from a receding galaxy stretches to longer, redder wavelengths! Comparing a known chemical fingerprint (λ₀) to the shifted light (λ_obs) tells us its redshift (z) and speed (v).',
    glossary: [
      {
        term: 'λ₀ (Rest Wavelength)',
        definition: 'Where an element’s spectral line appears in a still laboratory on Earth.',
      },
      {
        term: 'λ_obs (Observed Wavelength)',
        definition: 'Where our telescope actually detects that same line after space stretches the light.',
      },
      {
        term: 'z (Redshift) & c',
        definition: 'z = (λ_obs − λ₀) / λ₀ measures the stretch fraction; multiply by c (300,000 km/s) to get speed.',
      },
    ],
  },
];

export function getAstronomerRank(stampsEarned: number): string {
  if (stampsEarned >= 4) return 'Chief Astrophysicist';
  if (stampsEarned === 3) return 'Orbital Cartographer';
  if (stampsEarned === 2) return 'Stellar Analyst';
  if (stampsEarned === 1) return 'Spectral Apprentice';
  return 'Observatory Intern';
}
