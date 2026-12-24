import type { ConceptPopup, TutorialStep } from '../types';

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    badge: 'Step 1 of 3 • Welcome',
    title: 'Welcome, Astrochemist!',
    body: 'Deep inside freezing star-forming clouds, microscopic dust grains act like tiny chemistry benches—building water ice, sugars, and even the ingredients for life long before planets form. Your job is to listen to the cosmos and catalog over 20 real interstellar molecules at your own relaxed pace.',
    highlightTarget: 'disk',
  },
  {
    badge: 'Step 2 of 3 • Radio Spectra',
    title: 'Reading a Radio Fingerprint',
    body: 'Molecules tumbling in space broadcast faint millimeter-wave radio signals at exact frequencies (measured in GHz). The glowing violet peaks on the Radio Spectrometer show the mystery signal arriving from the cloud.',
    highlightTarget: 'spectrum',
  },
  {
    badge: 'Step 3 of 3 • Compare & Bloom',
    title: 'Compare, Match & Seed the Disk',
    body: 'Tap any candidate molecule to overlay its dashed cyan peaks onto the graph. When the peaks line up, tap Confirm Match! Every match triggers a Constellation Bloom that weaves the molecule into the sky and seeds your newborn protoplanetary disk. Need help? Gentle Hint is always free.',
    highlightTarget: 'candidates',
  },
];

export const CONCEPT_POPUPS: Record<string, ConceptPopup> = {
  spectroscopy: {
    id: 'spectroscopy',
    badge: 'New System • Millimeter-Wave Spectroscopy',
    title: 'Listening to Spinning Molecules',
    body: 'In a dark nebula, visible light is blocked by dust—but millimeter-wave radio waves shine right through! Each molecule spins at its own exact speeds, creating a unique "radio barcode" of frequency peaks in gigahertz (GHz).',
    realWorldFact:
      'Real astrochemists at observatories like ALMA (in the Atacama Desert, Chile) match these exact GHz spikes to identify molecules hundreds of light-years away.',
    terms: ['radio-spectrum', 'millimeter-wave', 'rotation-fingerprint', 'radio-telescope'],
  },
  catalysis: {
    id: 'catalysis',
    badge: 'New Concept • Dust Grain Catalysis',
    title: 'Microscopic Chemistry Benches',
    body: 'Empty space is so spread out that two atoms rarely collide on their own. Instead, atoms stick to the icy surface of microscopic interstellar dust grains! There, they hop across the frost and link into formaldehyde, methanol, and larger organics.',
    realWorldFact:
      'Without icy dust grains acting as catalysts, molecular clouds could never build the water and carbon-rich ices that later coat comets.',
    terms: ['dust-grain', 'catalysis', 'molecular-cloud'],
  },
  aromatics: {
    id: 'aromatics',
    badge: 'Tier 2 Unlocked • Complex Organics & PAHs',
    title: 'Carbon Rings & Cosmic Buckyballs',
    body: 'As a molecular cloud warms near newborn stars, simple ices react into complex organic molecules—including alcohols, sugars, honeycomb-shaped PAHs (Polycyclic Aromatic Hydrocarbons), and giant 60-carbon Buckyballs!',
    realWorldFact:
      'Scientists estimate that sturdy carbon rings called PAHs lock up nearly 15% of all carbon in the Milky Way galaxy.',
    terms: ['organic-molecule', 'pah', 'buckyball'],
  },
  seeding: {
    id: 'seeding',
    badge: 'Tier 3 Unlocked • Prebiotic Disk Seeding',
    title: 'Seeding a Newborn Solar System',
    body: 'Gravity pulls the enriched cloud into a swirling protoplanetary disk around a baby star. Prebiotic molecules—including amino-acid precursors like formamide, aminoacetonitrile, and glycine—rain down onto forming comets and young worlds!',
    realWorldFact:
      'Space missions like Rosetta and OSIRIS-REx found glycine and organic precursors preserved inside real comets and asteroids.',
    terms: ['prebiotic', 'amino-acid', 'protoplanetary-disk'],
  },
};
