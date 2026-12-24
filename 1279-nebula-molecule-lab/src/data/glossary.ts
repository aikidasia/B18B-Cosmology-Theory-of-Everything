import type { GlossaryTerm } from '../types';

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'astrochemist',
    term: 'Astrochemist',
    pronunciation: 'AS-troh-KEM-ist',
    shortDef:
      'A scientist who studies the atoms and molecules floating in outer space—inside nebulae, comets, and newborn solar systems.',
    example:
      'Astrochemists use giant radio telescopes to discover ingredients for water and life light-years away.',
  },
  {
    id: 'radio-spectrum',
    term: 'Radio Spectrum',
    pronunciation: 'RAY-dee-oh SPEK-trum',
    shortDef:
      'A graph showing the strength of invisible radio waves coming from space at different frequencies, like tuning a cosmic radio dial.',
    example:
      'Every spike on the radio spectrum graph is a glowing clue pointing to a specific molecule.',
  },
  {
    id: 'millimeter-wave',
    term: 'Millimeter-Wave',
    pronunciation: 'MIL-ih-mee-ter wayv',
    shortDef:
      'High-frequency radio waves (around 30 to 300 GHz) whose wavelengths are only a few millimeters long—perfect for spotting cold molecules in dark space clouds.',
    example:
      'Unlike visible light, millimeter-waves pass right through thick cosmic dust so telescopes can peer inside star nurseries.',
  },
  {
    id: 'rotation-fingerprint',
    term: 'Rotation Fingerprint',
    pronunciation: 'roh-TAY-shun FING-ger-print',
    shortDef:
      'The unique set of radio frequencies a molecule emits as it tumbles and spins in space. No two molecules share the exact same pattern!',
    example:
      'Just like a barcode at a grocery store, a molecule’s rotation fingerprint tells scientists exactly what it is.',
  },
  {
    id: 'molecular-cloud',
    term: 'Molecular Cloud',
    pronunciation: 'moh-LEK-yoo-ler klowd',
    shortDef:
      'A vast, freezing-cold nebula of gas and microscopic dust (often -260°C) where new stars and planets are born.',
    example:
      'The Orion Nebula and Taurus Molecular Cloud are famous star-forming molecular clouds packed with cosmic chemistry.',
  },
  {
    id: 'dust-grain',
    term: 'Interstellar Dust Grain',
    pronunciation: 'in-ter-STEL-er dust grayn',
    shortDef:
      'A tiny speck of rocky silicate or carbon—smaller than a grain of smoke—coated in frozen ice that acts like a microscopic chemistry workbench in space.',
    example:
      'Atoms land on a cold dust grain, bump into neighbors, and link up into water ice, methanol, and complex organics.',
  },
  {
    id: 'catalysis',
    term: 'Catalysis',
    pronunciation: 'kuh-TAL-ih-sis',
    shortDef:
      'Speeding up a chemical reaction by giving atoms a helpful surface to meet on, without using up the surface itself.',
    example:
      'Cold dust grains catalyze hydrogen and oxygen atoms into water ice even in the freezing vacuum of space.',
  },
  {
    id: 'organic-molecule',
    term: 'Organic Molecule',
    pronunciation: 'or-GAN-ik MOL-uh-kyool',
    shortDef:
      'A carbon-based molecule—often combined with hydrogen, oxygen, or nitrogen—that forms the chemical framework for complex chemistry and living things.',
    example:
      'Methanol, ethanol, and simple sugars are organic molecules astronomers have detected drifting between stars.',
  },
  {
    id: 'pah',
    term: 'PAH (Polycyclic Aromatic Hydrocarbon)',
    pronunciation: 'pol-ee-SY-klik air-oh-MAT-ik',
    shortDef:
      'Sturdy, flat honeycomb rings made of carbon and hydrogen atoms. PAHs hold up to 15% of all carbon in our galaxy!',
    example:
      'Naphthalene and pyrene are PAHs—tough molecular building blocks that survive harsh starlight in space.',
  },
  {
    id: 'buckyball',
    term: 'Buckyball (C60)',
    pronunciation: 'BUK-ee-bawl',
    shortDef:
      'A hollow soccer-ball-shaped cage made of 60 carbon atoms linked in pentagons and hexagons—officially named Buckminsterfullerene.',
    example:
      'Buckyballs are among the largest single molecules ever detected floating in interstellar space.',
  },
  {
    id: 'prebiotic',
    term: 'Prebiotic Chemistry',
    pronunciation: 'pree-by-OT-ik KEM-ih-stree',
    shortDef:
      'The natural "before-life" chemical recipes that create the building blocks of proteins, RNA, and cell membranes before life even begins.',
    example:
      'Formamide and aminoacetonitrile are prebiotic molecules that help build amino acids.',
  },
  {
    id: 'amino-acid',
    term: 'Amino Acid',
    pronunciation: 'uh-MEE-noh AS-id',
    shortDef:
      'Small organic building blocks that snap together like beads on a string to build the proteins inside every living organism.',
    example:
      'Glycine is the simplest amino acid—and scientists have found it in comets and meteorites!',
  },
  {
    id: 'protoplanetary-disk',
    term: 'Protoplanetary Disk',
    pronunciation: 'proh-toh-PLAN-ih-tair-ee disk',
    shortDef:
      'A swirling pancake of gas, ice, and dust orbiting a newborn star, where pebbles slowly clump together to build planets, moons, and comets.',
    example:
      'Molecules made in the cold cloud rain down into the protoplanetary disk, seeding baby planets with water and organics.',
  },
  {
    id: 'radio-telescope',
    term: 'Radio Telescope',
    pronunciation: 'RAY-dee-oh TEL-uh-skohp',
    shortDef:
      'A sensitive dish antenna (or array of dishes like ALMA in Chile) that collects faint radio waves from space instead of visible light.',
    example:
      'By linking 66 radio dishes together, ALMA can map tiny glowing molecules inside distant planet-forming disks.',
  },
];

export const GLOSSARY_MAP: Record<string, GlossaryTerm> = Object.fromEntries(
  GLOSSARY_TERMS.map((g) => [g.id, g]),
);
