import type { MoleculeDef } from '../types';

function makeHexRing(cx: number, cy: number, r: number): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return pts;
}

const benzRing = makeHexRing(0, 0, 0.54);
const naphLeft = makeHexRing(-0.36, 0, 0.42);
const naphRight = makeHexRing(0.36, 0, 0.42);

export const MOLECULES: MoleculeDef[] = [
  // =========================================================================
  // TIER 1: COLD CLOUD ICE & GAS (8 molecules)
  // =========================================================================
  {
    id: 'h2',
    name: 'Molecular Hydrogen',
    formula: 'H₂',
    tier: 1,
    tierLabel: 'Tier 1 • Cold Cloud Ice & Gas',
    category: 'Primordial Gas',
    diskColor: '#7dd3fc',
    diskColorHex: 0x7dd3fc,
    peaks: [
      { freq: 112.0, intensity: 0.95, label: 'HD proxy' },
      { freq: 224.0, intensity: 0.58, label: 'Harmonic' },
      { freq: 318.5, intensity: 0.42, label: 'Rotational' },
    ],
    atoms: [
      { x: -0.42, y: 0, el: 'H' },
      { x: 0.42, y: 0, el: 'H' },
    ],
    bonds: [{ a: 0, b: 1, order: 1 }],
    plainSummary:
      'The most abundant molecule in the entire universe! Two hydrogen atoms meet on cold interstellar dust grains to pair up into H₂.',
    realWorldLink:
      'Molecular clouds are mostly H₂ gas; astronomers trace it alongside deuterium (HD) and CO to weigh entire star nurseries.',
    hintClue: 'Look for a tall primary spike near 112 GHz paired with a secondary peak at 224 GHz.',
    terms: ['molecular-cloud', 'dust-grain', 'catalysis'],
  },
  {
    id: 'h2o',
    name: 'Water Ice',
    formula: 'H₂O',
    tier: 1,
    tierLabel: 'Tier 1 • Cold Cloud Ice & Gas',
    category: 'Icy Mantle',
    diskColor: '#38bdf8',
    diskColorHex: 0x38bdf8,
    peaks: [
      { freq: 183.3, intensity: 1.0, label: '3₁₃→2₂₀' },
      { freq: 325.1, intensity: 0.78, label: '5₁₅→4₂₂' },
      { freq: 138.6, intensity: 0.35, label: 'H₂¹⁸O' },
    ],
    atoms: [
      { x: 0, y: -0.22, el: 'O' },
      { x: -0.52, y: 0.32, el: 'H' },
      { x: 0.52, y: 0.32, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 },
    ],
    plainSummary:
      'Space is full of frozen water! Hydrogen and oxygen atoms freeze onto cosmic dust grains, forming glistening water-ice coats long before Earth ever existed.',
    realWorldLink:
      'Radio telescopes detect the bright 183.3 GHz water line in star-forming clouds—proving Earth’s oceans began as interstellar ice.',
    hintClue: 'Water has a famous towering emission peak right at 183.3 GHz and another strong line at 325.1 GHz.',
    terms: ['dust-grain', 'radio-spectrum', 'protoplanetary-disk'],
  },
  {
    id: 'co',
    name: 'Carbon Monoxide',
    formula: 'CO',
    tier: 1,
    tierLabel: 'Tier 1 • Cold Cloud Ice & Gas',
    category: 'Cloud Tracer',
    diskColor: '#a78bfa',
    diskColorHex: 0xa78bfa,
    peaks: [
      { freq: 115.3, intensity: 1.0, label: 'J=1→0' },
      { freq: 230.5, intensity: 0.92, label: 'J=2→1' },
      { freq: 345.8, intensity: 0.84, label: 'J=3→2' },
    ],
    atoms: [
      { x: -0.44, y: 0, el: 'C' },
      { x: 0.44, y: 0, el: 'O' },
    ],
    bonds: [{ a: 0, b: 1, order: 3 }],
    plainSummary:
      'A super-sturdy carbon-oxygen pair that glows brightly in millimeter radio waves, acting like a cosmic lighthouse that maps dark nebulae.',
    realWorldLink:
      'CO’s evenly spaced ladder of peaks (115.3, 230.5, 345.8 GHz) is the #1 tool astrochemists use to map galaxies.',
    hintClue: 'Notice the perfectly even "ladder" of three tall peaks at 115.3, 230.5, and 345.8 GHz!',
    terms: ['millimeter-wave', 'rotation-fingerprint', 'radio-telescope'],
  },
  {
    id: 'nh3',
    name: 'Ammonia',
    formula: 'NH₃',
    tier: 1,
    tierLabel: 'Tier 1 • Cold Cloud Ice & Gas',
    category: 'Nitrogen Ice',
    diskColor: '#818cf8',
    diskColorHex: 0x818cf8,
    peaks: [
      { freq: 94.8, intensity: 0.62, label: 'NH₂D' },
      { freq: 162.4, intensity: 0.94, label: 'Inversion' },
      { freq: 268.1, intensity: 0.72, label: 'Rotational' },
    ],
    atoms: [
      { x: 0, y: -0.25, el: 'N' },
      { x: -0.56, y: 0.3, el: 'H' },
      { x: 0, y: 0.45, el: 'H' },
      { x: 0.56, y: 0.3, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
    ],
    plainSummary:
      'A pyramid-shaped nitrogen molecule that acts like a cosmic thermometer—helping astronomers measure how freezing cold a dark cloud core is.',
    realWorldLink:
      'Ammonia supplies the nitrogen atoms needed to build amino acids and DNA bases later in cosmic chemistry.',
    hintClue: 'Look for a strong central peak near 162.4 GHz flanked by lines at 94.8 and 268.1 GHz.',
    terms: ['astrochemist', 'molecular-cloud', 'amino-acid'],
  },
  {
    id: 'ch4',
    name: 'Methane',
    formula: 'CH₄',
    tier: 1,
    tierLabel: 'Tier 1 • Cold Cloud Ice & Gas',
    category: 'Simple Hydrocarbon',
    diskColor: '#5eead4',
    diskColorHex: 0x5eead4,
    peaks: [
      { freq: 128.4, intensity: 0.56, label: 'CH₃D' },
      { freq: 232.6, intensity: 0.96, label: 'J=1→0' },
      { freq: 304.2, intensity: 0.64, label: 'Overtones' },
    ],
    atoms: [
      { x: 0, y: 0, el: 'C' },
      { x: 0, y: -0.62, el: 'H' },
      { x: 0, y: 0.62, el: 'H' },
      { x: -0.62, y: 0, el: 'H' },
      { x: 0.62, y: 0, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
    ],
    plainSummary:
      'The simplest hydrocarbon—one carbon atom holding hands with four hydrogens. It freezes into icy crusts on dust grains and distant moons like Titan.',
    realWorldLink:
      'Because symmetric CH₄ is radio-quiet, astrochemists detect its slightly heavier twin CH₃D at 232.6 GHz!',
    hintClue: 'Watch for the tallest peak right at 232.6 GHz with a smaller line near 128.4 GHz.',
    terms: ['organic-molecule', 'dust-grain', 'radio-spectrum'],
  },
  {
    id: 'h2co',
    name: 'Formaldehyde',
    formula: 'H₂CO',
    tier: 1,
    tierLabel: 'Tier 1 • Cold Cloud Ice & Gas',
    category: 'Catalyzed Organic',
    diskColor: '#c084fc',
    diskColorHex: 0xc084fc,
    peaks: [
      { freq: 140.8, intensity: 0.92, label: '2₁₂→1₁₁' },
      { freq: 218.2, intensity: 1.0, label: '3₀₃→2₀₂' },
      { freq: 290.6, intensity: 0.76, label: '4₀₄→3₀₃' },
    ],
    atoms: [
      { x: -0.1, y: 0, el: 'C' },
      { x: 0.56, y: 0, el: 'O' },
      { x: -0.58, y: -0.45, el: 'H' },
      { x: -0.58, y: 0.45, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 0, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
    ],
    plainSummary:
      'Built right on icy dust grains when two hydrogen atoms attach to carbon monoxide! Formaldehyde is a crucial stepping stone toward space sugars.',
    realWorldLink:
      'Formaldehyde was the very first multi-atom organic molecule ever discovered in interstellar space (1969).',
    hintClue: 'Look for three stepped peaks at 140.8, 218.2 (tallest), and 290.6 GHz.',
    terms: ['catalysis', 'dust-grain', 'organic-molecule'],
  },
  {
    id: 'ch3oh',
    name: 'Methanol',
    formula: 'CH₃OH',
    tier: 1,
    tierLabel: 'Tier 1 • Cold Cloud Ice & Gas',
    category: 'Interstellar Alcohol',
    diskColor: '#f472b6',
    diskColorHex: 0xf472b6,
    peaks: [
      { freq: 96.7, intensity: 0.88, label: '2ₖ→1ₖ' },
      { freq: 157.2, intensity: 0.72, label: 'J₀→J₋₁' },
      { freq: 241.8, intensity: 1.0, label: '5ₖ→4ₖ' },
      { freq: 338.4, intensity: 0.82, label: '7ₖ→6ₖ' },
    ],
    atoms: [
      { x: -0.32, y: 0, el: 'C' },
      { x: 0.34, y: 0, el: 'O' },
      { x: 0.72, y: -0.36, el: 'H' },
      { x: -0.68, y: -0.44, el: 'H' },
      { x: -0.68, y: 0.44, el: 'H' },
      { x: -0.32, y: 0.56, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
    ],
    plainSummary:
      'Adding two more hydrogens to formaldehyde on a cold dust grain creates methanol—a cosmic alcohol that fuels complex organic chemistry.',
    realWorldLink:
      'Methanol produces rich "forests" of radio lines around 96.7 and 241.8 GHz inside baby star nurseries.',
    hintClue: 'Methanol has four distinct peaks, starting at 96.7 GHz and peaking strongest at 241.8 GHz.',
    terms: ['catalysis', 'organic-molecule', 'radio-spectrum'],
  },
  {
    id: 'hcn',
    name: 'Hydrogen Cyanide',
    formula: 'HCN',
    tier: 1,
    tierLabel: 'Tier 1 • Cold Cloud Ice & Gas',
    category: 'Prebiotic Linker',
    diskColor: '#fbbf24',
    diskColorHex: 0xfbbf24,
    peaks: [
      { freq: 88.6, intensity: 1.0, label: 'J=1→0' },
      { freq: 177.3, intensity: 0.9, label: 'J=2→1' },
      { freq: 265.9, intensity: 0.85, label: 'J=3→2' },
    ],
    atoms: [
      { x: -0.66, y: 0, el: 'H' },
      { x: -0.05, y: 0, el: 'C' },
      { x: 0.62, y: 0, el: 'N' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 3 },
    ],
    plainSummary:
      'Though toxic to breathe on Earth, in freezing space HCN is a VIP! Its carbon-nitrogen triple bond helps assemble amino acids and DNA letters.',
    realWorldLink:
      'ALMA mapped huge rings of HCN at 88.6 and 265.9 GHz inside young planet-forming disks.',
    hintClue: 'Look for a bright low-frequency peak at 88.6 GHz that doubles to 177.3 and triples to 265.9 GHz.',
    terms: ['prebiotic', 'protoplanetary-disk', 'radio-telescope'],
  },

  // =========================================================================
  // TIER 2: COMPLEX ORGANICS & POLYCYCLIC AROMATICS (7 molecules)
  // =========================================================================
  {
    id: 'ethanol',
    name: 'Ethanol',
    formula: 'C₂H₅OH',
    tier: 2,
    tierLabel: 'Tier 2 • Complex Organics & PAHs',
    category: 'Complex Alcohol',
    diskColor: '#34d399',
    diskColorHex: 0x34d399,
    peaks: [
      { freq: 104.8, intensity: 0.72, label: '5₁₅→4₀₄' },
      { freq: 195.4, intensity: 0.96, label: '11₂₉→10₁₉' },
      { freq: 274.6, intensity: 0.84, label: '15₃₁₂→14₂₁₂' },
      { freq: 331.2, intensity: 0.62, label: '19₁₁₈→18₀₁₈' },
    ],
    atoms: [
      { x: -0.58, y: 0.12, el: 'C' },
      { x: 0.04, y: -0.14, el: 'C' },
      { x: 0.6, y: 0.14, el: 'O' },
      { x: 0.84, y: -0.22, el: 'H' },
      { x: -0.84, y: -0.24, el: 'H' },
      { x: -0.62, y: 0.56, el: 'H' },
      { x: 0.04, y: -0.58, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
      { a: 1, b: 6, order: 1 },
    ],
    plainSummary:
      'Giant clouds near the center of our Milky Way hold enough ethanol to fill trillions of oceans—all brewed naturally by cosmic chemistry!',
    realWorldLink:
      'Astronomers spotted huge clouds of ethanol in Sagittarius B2, a massive star-forming nebula near the galactic core.',
    hintClue: 'Check for a tall spike near 195.4 GHz paired with peaks at 104.8 and 274.6 GHz.',
    terms: ['organic-molecule', 'molecular-cloud', 'astrochemist'],
  },
  {
    id: 'acetic-acid',
    name: 'Acetic Acid',
    formula: 'CH₃COOH',
    tier: 2,
    tierLabel: 'Tier 2 • Complex Organics & PAHs',
    category: 'Carboxylic Acid',
    diskColor: '#fb7185',
    diskColorHex: 0xfb7185,
    peaks: [
      { freq: 90.2, intensity: 0.68, label: '8₀₈→7₀₇' },
      { freq: 148.9, intensity: 0.9, label: '13₁₁₂→12₁₁₁' },
      { freq: 226.4, intensity: 1.0, label: '20₀₂₀→19₀₁₉' },
      { freq: 312.0, intensity: 0.58, label: '27₂₂₅→26₂₂₄' },
    ],
    atoms: [
      { x: -0.58, y: 0.08, el: 'C' },
      { x: 0.08, y: 0.08, el: 'C' },
      { x: 0.42, y: -0.46, el: 'O' },
      { x: 0.58, y: 0.42, el: 'O' },
      { x: 0.88, y: 0.22, el: 'H' },
      { x: -0.84, y: -0.32, el: 'H' },
      { x: -0.68, y: 0.52, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 2 },
      { a: 1, b: 3, order: 1 },
      { a: 3, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
      { a: 0, b: 6, order: 1 },
    ],
    plainSummary:
      'The same tangy molecule that gives vinegar its zing on Earth! In space, it shares the exact carboxyl tail found in every amino acid.',
    realWorldLink:
      'Acetic acid is only one nitrogen-group away from glycine, making it a prized target for astrochemists.',
    hintClue: 'Look for a sharp main peak at 226.4 GHz with a strong partner at 148.9 GHz.',
    terms: ['organic-molecule', 'amino-acid', 'prebiotic'],
  },
  {
    id: 'glycolaldehyde',
    name: 'Glycolaldehyde',
    formula: 'CH₂OHCHO',
    tier: 2,
    tierLabel: 'Tier 2 • Complex Organics & PAHs',
    category: 'Space Sugar',
    diskColor: '#f9a8d4',
    diskColorHex: 0xf9a8d4,
    peaks: [
      { freq: 118.4, intensity: 0.74, label: '11₂₉→10₁₁₀' },
      { freq: 207.8, intensity: 0.86, label: '19₃₁₆→18₂₁₇' },
      { freq: 256.3, intensity: 1.0, label: '24₁₂₃→23₂₂₂' },
      { freq: 341.9, intensity: 0.78, label: '31₂₂₉→30₁₃₀' },
    ],
    atoms: [
      { x: -0.62, y: 0.22, el: 'O' },
      { x: -0.18, y: -0.16, el: 'C' },
      { x: 0.34, y: 0.16, el: 'C' },
      { x: 0.76, y: -0.22, el: 'O' },
      { x: -0.84, y: -0.14, el: 'H' },
      { x: -0.18, y: -0.6, el: 'H' },
      { x: 0.36, y: 0.6, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 2 },
      { a: 0, b: 4, order: 1 },
      { a: 1, b: 5, order: 1 },
      { a: 2, b: 6, order: 1 },
    ],
    plainSummary:
      'A genuine space sugar! Glycolaldehyde is the simplest sugar-related molecule and can react with other sugars to help build ribose—the backbone of RNA.',
    realWorldLink:
      'ALMA discovered glycolaldehyde falling inward toward a Sun-like baby star (IRAS 16293-2422) right where planets form.',
    hintClue: 'Spot the towering sugar peak at 256.3 GHz with companion peaks at 207.8 and 341.9 GHz.',
    terms: ['organic-molecule', 'prebiotic', 'protoplanetary-disk'],
  },
  {
    id: 'benzene',
    name: 'Benzene',
    formula: 'C₆H₆',
    tier: 2,
    tierLabel: 'Tier 2 • Complex Organics & PAHs',
    category: 'Aromatic Ring',
    diskColor: '#22d3ee',
    diskColorHex: 0x22d3ee,
    peaks: [
      { freq: 132.7, intensity: 0.85, label: 'C₆H₅CN' },
      { freq: 211.5, intensity: 0.98, label: 'Ring Mode' },
      { freq: 298.4, intensity: 0.66, label: 'Harmonic' },
    ],
    atoms: benzRing.map((p) => ({ x: p.x, y: p.y, el: 'C' as const })),
    bonds: [
      { a: 0, b: 1, aromatic: true },
      { a: 1, b: 2, aromatic: true },
      { a: 2, b: 3, aromatic: true },
      { a: 3, b: 4, aromatic: true },
      { a: 4, b: 5, aromatic: true },
      { a: 5, b: 0, aromatic: true },
    ],
    plainSummary:
      'A sleek hexagonal ring of six carbon atoms! Benzene is the foundational brick that snaps together to build giant honeycomb PAHs across the cosmos.',
    realWorldLink:
      'Astrochemists trace benzene in cold clouds via its radio-bright cousin benzonitrile (C₆H₅CN).',
    hintClue: 'Look for a clean three-peak aromatic pattern centered on 211.5 GHz (with 132.7 and 298.4 GHz).',
    terms: ['pah', 'organic-molecule', 'rotation-fingerprint'],
  },
  {
    id: 'naphthalene',
    name: 'Naphthalene',
    formula: 'C₁₀H₈',
    tier: 2,
    tierLabel: 'Tier 2 • Complex Organics & PAHs',
    category: 'Double-Ring PAH',
    diskColor: '#38bdf8',
    diskColorHex: 0x38bdf8,
    peaks: [
      { freq: 98.4, intensity: 0.82, label: '1-CNN' },
      { freq: 168.9, intensity: 0.96, label: 'Ring J-band' },
      { freq: 249.2, intensity: 0.74, label: '2-CNN' },
      { freq: 318.0, intensity: 0.52, label: 'Upper' },
    ],
    atoms: [
      ...naphLeft.map((p) => ({ x: p.x, y: p.y, el: 'C' as const })),
      { x: naphRight[0].x, y: naphRight[0].y, el: 'C' },
      { x: naphRight[1].x, y: naphRight[1].y, el: 'C' },
      { x: naphRight[4].x, y: naphRight[4].y, el: 'C' },
      { x: naphRight[5].x, y: naphRight[5].y, el: 'C' },
    ],
    bonds: [
      { a: 0, b: 1, aromatic: true },
      { a: 1, b: 2, aromatic: true },
      { a: 2, b: 3, aromatic: true },
      { a: 3, b: 4, aromatic: true },
      { a: 4, b: 5, aromatic: true },
      { a: 5, b: 0, aromatic: true },
      { a: 0, b: 9, aromatic: true },
      { a: 9, b: 6, aromatic: true },
      { a: 6, b: 7, aromatic: true },
      { a: 7, b: 8, aromatic: true },
      { a: 8, b: 1, aromatic: true },
    ],
    plainSummary:
      'Two benzene rings fused side by side! Naphthalene is the smallest Polycyclic Aromatic Hydrocarbon (PAH) ever confirmed in a cold molecular cloud.',
    realWorldLink:
      'Detected in the Taurus Molecular Cloud (TMC-1) by the Green Bank Telescope—proving complex carbon rings grow even in freezing darkness.',
    hintClue: 'Look for a dominant peak at 168.9 GHz with companion lines at 98.4 and 249.2 GHz.',
    terms: ['pah', 'molecular-cloud', 'radio-telescope'],
  },
  {
    id: 'pyrene',
    name: 'Pyrene (PAH)',
    formula: 'C₁₆H₁₀',
    tier: 2,
    tierLabel: 'Tier 2 • Complex Organics & PAHs',
    category: '4-Ring PAH Sheet',
    diskColor: '#a855f7',
    diskColorHex: 0xa855f7,
    peaks: [
      { freq: 86.2, intensity: 0.78, label: 'Cyanopyrene' },
      { freq: 144.6, intensity: 0.94, label: 'PAH Band A' },
      { freq: 202.1, intensity: 0.88, label: 'PAH Band B' },
      { freq: 282.5, intensity: 0.68, label: 'PAH Band C' },
    ],
    atoms: [
      // Compact 4-ring PAH honeycomb cluster
      { x: -0.34, y: -0.62, el: 'C' },
      { x: 0.34, y: -0.62, el: 'C' },
      { x: -0.68, y: -0.22, el: 'C' },
      { x: 0.0, y: -0.22, el: 'C' },
      { x: 0.68, y: -0.22, el: 'C' },
      { x: -0.68, y: 0.22, el: 'C' },
      { x: 0.0, y: 0.22, el: 'C' },
      { x: 0.68, y: 0.22, el: 'C' },
      { x: -0.34, y: 0.62, el: 'C' },
      { x: 0.34, y: 0.62, el: 'C' },
    ],
    bonds: [
      { a: 0, b: 1, aromatic: true },
      { a: 0, b: 2, aromatic: true },
      { a: 0, b: 3, aromatic: true },
      { a: 1, b: 3, aromatic: true },
      { a: 1, b: 4, aromatic: true },
      { a: 2, b: 5, aromatic: true },
      { a: 3, b: 6, aromatic: true },
      { a: 4, b: 7, aromatic: true },
      { a: 5, b: 6, aromatic: true },
      { a: 6, b: 7, aromatic: true },
      { a: 5, b: 8, aromatic: true },
      { a: 6, b: 8, aromatic: true },
      { a: 6, b: 9, aromatic: true },
      { a: 7, b: 9, aromatic: true },
      { a: 8, b: 9, aromatic: true },
    ],
    plainSummary:
      'Four fused carbon honeycombs forming a miniature sheet of cosmic graphene! Pyrene is a super-resilient PAH found in both star nurseries and asteroid samples.',
    realWorldLink:
      'Scientists found abundant pyrene inside samples brought back from asteroid Ryugu—matching radio detections in TMC-1!',
    hintClue: 'Pyrene shows a steady four-peak PAH comb peaking highest at 144.6 and 202.1 GHz.',
    terms: ['pah', 'dust-grain', 'astrochemist'],
  },
  {
    id: 'buckyball',
    name: 'Buckyball',
    formula: 'C₆₀',
    tier: 2,
    tierLabel: 'Tier 2 • Complex Organics & PAHs',
    category: 'Carbon Fullerene',
    diskColor: '#f59e0b',
    diskColorHex: 0xf59e0b,
    isBuckyball: true,
    peaks: [
      { freq: 121.5, intensity: 0.72, label: 'Cage Mode 1' },
      { freq: 189.0, intensity: 0.92, label: 'Cage Mode 2' },
      { freq: 261.4, intensity: 1.0, label: 'Icosahedral' },
      { freq: 334.8, intensity: 0.88, label: 'Shell Harm.' },
    ],
    atoms: [
      // Stylized geodesic outer ring + inner pentagon
      ...Array.from({ length: 10 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 10 - Math.PI / 2;
        return { x: Math.cos(a) * 0.74, y: Math.sin(a) * 0.74, el: 'C' as const };
      }),
      ...Array.from({ length: 5 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
        return { x: Math.cos(a) * 0.34, y: Math.sin(a) * 0.34, el: 'C' as const };
      }),
    ],
    bonds: [
      // outer decagon
      ...Array.from({ length: 10 }, (_, i) => ({ a: i, b: (i + 1) % 10, aromatic: true })),
      // inner pentagon
      ...Array.from({ length: 5 }, (_, i) => ({ a: 10 + i, b: 10 + ((i + 1) % 5), aromatic: true })),
      // spokes connecting inner pentagon to outer shell
      ...Array.from({ length: 5 }, (_, i) => ({ a: 10 + i, b: i * 2, aromatic: true })),
    ],
    plainSummary:
      'Buckminsterfullerene—a hollow geodesic soccer ball woven from 60 carbon atoms! It can trap smaller atoms inside its cage like a microscopic treasure chest.',
    realWorldLink:
      'Detected in planetary nebulae and diffuse clouds, C₆₀ is one of the largest molecules ever identified in space.',
    hintClue: 'Look for four rising cage-resonance spikes peaking at 261.4 GHz and 334.8 GHz.',
    terms: ['buckyball', 'pah', 'molecular-cloud'],
  },

  // =========================================================================
  // TIER 3: PREBIOTIC & AMINO PRECURSORS (6 molecules)
  // =========================================================================
  {
    id: 'formamide',
    name: 'Formamide',
    formula: 'NH₂CHO',
    tier: 3,
    tierLabel: 'Tier 3 • Prebiotic Disk Seeding',
    category: 'Prebiotic Hub',
    diskColor: '#e879f9',
    diskColorHex: 0xe879f9,
    peaks: [
      { freq: 105.5, intensity: 0.86, label: '5₀₅→4₀₄' },
      { freq: 173.1, intensity: 0.74, label: '8₁₇→7₁₆' },
      { freq: 212.0, intensity: 1.0, label: '10₀₁₀→9₀₉' },
      { freq: 294.8, intensity: 0.82, label: '14₀₁₄→13₀₁₃' },
    ],
    atoms: [
      { x: -0.46, y: 0.14, el: 'N' },
      { x: 0.14, y: -0.1, el: 'C' },
      { x: 0.68, y: 0.18, el: 'O' },
      { x: -0.82, y: -0.22, el: 'H' },
      { x: -0.5, y: 0.58, el: 'H' },
      { x: 0.16, y: -0.58, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 2 },
      { a: 0, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
      { a: 1, b: 5, order: 1 },
    ],
    plainSummary:
      'A superstar prebiotic molecule containing all four key elements of life—C, H, O, and N! Heating formamide with mineral dust can produce DNA bases and amino acids.',
    realWorldLink:
      'Detected in comets like Hale-Bopp and around sun-like baby stars, formamide is a prime seed for habitable planets.',
    hintClue: 'Formamide shines brightest at 212.0 GHz, supported by peaks at 105.5 and 294.8 GHz.',
    terms: ['prebiotic', 'amino-acid', 'protoplanetary-disk'],
  },
  {
    id: 'aminoacetonitrile',
    name: 'Aminoacetonitrile',
    formula: 'NH₂CH₂CN',
    tier: 3,
    tierLabel: 'Tier 3 • Prebiotic Disk Seeding',
    category: 'Glycine Precursor',
    diskColor: '#c084fc',
    diskColorHex: 0xc084fc,
    peaks: [
      { freq: 92.4, intensity: 0.7, label: '10₁₉→9₁₈' },
      { freq: 154.7, intensity: 0.92, label: '17₀₁₇→16₀₁₆' },
      { freq: 236.2, intensity: 1.0, label: '26₁₂₅→25₁₂₄' },
      { freq: 316.5, intensity: 0.76, label: '35₀₃₅→34₀₃₄' },
    ],
    atoms: [
      { x: -0.72, y: 0.14, el: 'N' },
      { x: -0.22, y: -0.14, el: 'C' },
      { x: 0.32, y: 0.12, el: 'C' },
      { x: 0.82, y: 0.12, el: 'N' },
      { x: -0.88, y: -0.28, el: 'H' },
      { x: -0.22, y: -0.58, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 3 },
      { a: 0, b: 4, order: 1 },
      { a: 1, b: 5, order: 1 },
    ],
    plainSummary:
      'The direct chemical parent of glycine! Just add liquid water on a young wet planet, and aminoacetonitrile naturally transforms into an amino acid.',
    realWorldLink:
      'Discovered in the giant "Large Molecule Heimat" cloud using the IRAM 30m millimeter radio telescope.',
    hintClue: 'Look for its tallest peak at 236.2 GHz alongside a strong line at 154.7 GHz.',
    terms: ['prebiotic', 'amino-acid', 'radio-telescope'],
  },
  {
    id: 'glycine',
    name: 'Glycine',
    formula: 'NH₂CH₂COOH',
    tier: 3,
    tierLabel: 'Tier 3 • Prebiotic Disk Seeding',
    category: 'Simplest Amino Acid',
    diskColor: '#fde047',
    diskColorHex: 0xfde047,
    peaks: [
      { freq: 110.6, intensity: 0.8, label: 'Conf. I' },
      { freq: 186.4, intensity: 0.94, label: 'Conf. II' },
      { freq: 247.9, intensity: 1.0, label: 'Main Band' },
      { freq: 329.0, intensity: 0.86, label: 'High-J' },
    ],
    atoms: [
      { x: -0.76, y: 0.16, el: 'N' },
      { x: -0.26, y: -0.14, el: 'C' },
      { x: 0.28, y: 0.12, el: 'C' },
      { x: 0.56, y: -0.44, el: 'O' },
      { x: 0.72, y: 0.44, el: 'O' },
      { x: -0.84, y: -0.28, el: 'H' },
      { x: -0.26, y: -0.58, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 2 },
      { a: 2, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
      { a: 1, b: 6, order: 1 },
    ],
    plainSummary:
      'The simplest amino acid used by all life on Earth to build proteins! Lab experiments prove glycine can form on freezing dark interstellar dust grains—even without starlight.',
    realWorldLink:
      'NASA’s Stardust mission and ESA’s Rosetta spacecraft both detected real glycine inside comets!',
    hintClue: 'Glycine’s golden fingerprint climbs smoothly to a main peak at 247.9 GHz and stays strong at 329.0 GHz.',
    terms: ['amino-acid', 'prebiotic', 'dust-grain'],
  },
  {
    id: 'urea',
    name: 'Urea',
    formula: 'CO(NH₂)₂',
    tier: 3,
    tierLabel: 'Tier 3 • Prebiotic Disk Seeding',
    category: 'Nitrogen Precursor',
    diskColor: '#67e8f9',
    diskColorHex: 0x67e8f9,
    peaks: [
      { freq: 101.2, intensity: 0.78, label: '9₁₉→8₀₈' },
      { freq: 166.5, intensity: 0.88, label: '15₀₁₅→14₁₁₄' },
      { freq: 221.8, intensity: 1.0, label: '20₁₂₀→19₀₁₉' },
      { freq: 307.4, intensity: 0.72, label: '28₀₂₈→27₁₂₇' },
    ],
    atoms: [
      { x: 0, y: 0.08, el: 'C' },
      { x: 0, y: -0.52, el: 'O' },
      { x: -0.56, y: 0.42, el: 'N' },
      { x: 0.56, y: 0.42, el: 'N' },
      { x: -0.84, y: 0.14, el: 'H' },
      { x: 0.84, y: 0.14, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 0, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
      { a: 2, b: 4, order: 1 },
      { a: 3, b: 5, order: 1 },
    ],
    plainSummary:
      'A symmetric Y-shaped molecule packed with nitrogen! On early planets, warm pools containing urea can help assemble cytosine and uracil—key letters of RNA.',
    realWorldLink:
      'Confirmed in space with ALMA by matching dozens of its millimeter-wave rotational lines around 221.8 GHz.',
    hintClue: 'Look for a bright central spike at 221.8 GHz paired with 166.5 and 307.4 GHz.',
    terms: ['prebiotic', 'radio-telescope', 'protoplanetary-disk'],
  },
  {
    id: 'cyanamide',
    name: 'Cyanamide',
    formula: 'NH₂CN',
    tier: 3,
    tierLabel: 'Tier 3 • Prebiotic Disk Seeding',
    category: 'Peptide Builder',
    diskColor: '#86efac',
    diskColorHex: 0x86efac,
    peaks: [
      { freq: 99.9, intensity: 0.94, label: '5₀₅→4₀₄' },
      { freq: 199.8, intensity: 1.0, label: '10₀₁₀→9₀₉' },
      { freq: 299.7, intensity: 0.88, label: '15₀₁₅→14₀₁₄' },
    ],
    atoms: [
      { x: -0.62, y: 0, el: 'N' },
      { x: -0.02, y: 0, el: 'C' },
      { x: 0.62, y: 0, el: 'N' },
      { x: -0.86, y: -0.42, el: 'H' },
      { x: -0.86, y: 0.42, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 3 },
      { a: 0, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
    ],
    plainSummary:
      'A sleek chemical stapler! Cyanamide helps stitch small amino acids together into longer protein chains and can react with water to form urea.',
    realWorldLink:
      'Cyanamide’s crisp 100 / 200 / 300 GHz harmonic ladder makes it an unmistakable beacon in warm protostellar cores.',
    hintClue: 'Spot the ultra-clean ~100, ~200, and ~300 GHz three-peak ladder (99.9, 199.8, 299.7 GHz)!',
    terms: ['prebiotic', 'rotation-fingerprint', 'millimeter-wave'],
  },
  {
    id: 'ethyl-formate',
    name: 'Ethyl Formate',
    formula: 'C₂H₅OCHO',
    tier: 3,
    tierLabel: 'Tier 3 • Prebiotic Disk Seeding',
    category: 'Cosmic Ester',
    diskColor: '#fda4af',
    diskColorHex: 0xfda4af,
    peaks: [
      { freq: 114.2, intensity: 0.72, label: '21₂₁₉→20₂₁₈' },
      { freq: 179.6, intensity: 0.88, label: '33₁₃₂→32₁₃₁' },
      { freq: 263.4, intensity: 1.0, label: '48₃₄₅→47₃₄₄' },
      { freq: 348.2, intensity: 0.8, label: '64₀₆₄→63₀₆₃' },
    ],
    atoms: [
      { x: -0.78, y: 0.14, el: 'C' },
      { x: -0.34, y: -0.16, el: 'C' },
      { x: 0.12, y: 0.14, el: 'O' },
      { x: 0.56, y: -0.14, el: 'C' },
      { x: 0.84, y: 0.34, el: 'O' },
      { x: 0.64, y: -0.58, el: 'H' },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 1 },
      { a: 3, b: 4, order: 2 },
      { a: 3, b: 5, order: 1 },
    ],
    plainSummary:
      'The molecule that gives fresh raspberries their fruity scent on Earth! Finding it in giant dust clouds shows how amazingly rich cosmic chemistry can become.',
    realWorldLink:
      'Spotted in Sagittarius B2 right alongside aminoacetonitrile, proving star-forming clouds are bursting with complex organics.',
    hintClue: 'Look for four rising peaks culminating at 263.4 GHz and a high-frequency peak at 348.2 GHz.',
    terms: ['organic-molecule', 'astrochemist', 'protoplanetary-disk'],
  },
];

export const MOLECULE_MAP: Record<string, MoleculeDef> = Object.fromEntries(
  MOLECULES.map((m) => [m.id, m]),
);
