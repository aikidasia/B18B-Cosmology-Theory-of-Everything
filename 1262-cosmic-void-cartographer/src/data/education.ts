import { ConceptWizard, DiagramKind, GlossaryTerm } from '../types';

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    term: 'Cosmic Web',
    definition:
      'The gigantic 3D sponge-like pattern of matter across the universe, made of bright galaxy threads (filaments) wrapped around vast dark empty bubbles (voids).',
    analogy: 'Think of soap foam in a sink: galaxies sit along the glowing soap walls, while the air inside each bubble is a Cosmic Void.',
  },
  {
    term: 'Cosmic Void',
    definition:
      'An enormous region of space—often 100 to 350+ million light-years wide—that contains very few galaxies compared to the rest of the universe.',
    analogy: 'Imagine an ocean where almost all the cities sit on thin rings of islands, leaving gigantic empty stretches of dark water in between.',
  },
  {
    term: 'Boötes Void',
    definition:
      'One of the largest known Cosmic Voids, roughly 330 million light-years across and 700 million light-years away. Only about 60 galaxies have been found inside it where ~2,000 would normally exist.',
    analogy: 'If our Milky Way were in the center of the Boötes Void, humans would not have known other galaxies existed until the 1960s!',
  },
  {
    term: 'Galaxy Filament',
    definition:
      'A long, luminous bridge of galaxies and dark matter pulled together by gravity, connecting giant galaxy clusters across hundreds of millions of light-years.',
    analogy: 'Like cosmic highways of starlight linking huge metropolitan galaxy clusters together.',
  },
  {
    term: 'Redshift (z)',
    definition:
      'The stretching of light waves toward the red end of the rainbow as space expands. Farther galaxies are moving away faster and have a higher redshift (z).',
    analogy: 'Like an ambulance siren sounding lower in pitch as it drives away from you—except with light waves instead of sound!',
  },
  {
    term: 'Light-Year (Mly)',
    definition:
      'The distance light travels in one Earth year (~9.5 trillion km). Astronomers use Mly (Million Light-Years) to measure the Cosmic Web.',
    analogy: 'Light circles Earth 7.5 times in one second—yet it takes 330 MILLION years just to cross the Boötes Void!',
  },
  {
    term: 'Sloan Great Wall',
    definition:
      'A colossal sheet-like wall of galaxy superclusters stretching ~1.38 billion light-years across—one of the largest structures ever mapped in the universe.',
    analogy: 'A skyscraper-sized mountain ridge of galaxies standing right next to deep, empty cosmic valleys.',
  },
  {
    term: 'Dark Energy',
    definition:
      'A mysterious energy woven into empty space that makes the universe expand faster and faster over time, stretching Cosmic Voids even wider and emptier.',
    analogy: 'Gravity tries to pull galaxies together like magnets, while Dark Energy gently inflates the empty space inside voids like a rising loaf of bread.',
  },
  {
    term: 'Spectrograph',
    definition:
      'A scientific instrument attached to a telescope that splits galaxy light into a rainbow spectrum so astronomers can measure Redshift and calculate 3D distance.',
    analogy: 'A high-precision cosmic prism that acts like a space radar gun for galaxies.',
  },
  {
    term: 'Underdensity',
    definition:
      'How empty a region of space is compared to the cosmic average. A void with 90% underdensity has only one-tenth the normal number of galaxies.',
    analogy: 'A nearly empty theater with 9 out of 10 seats vacant.',
  },
];

export const CONCEPT_WIZARDS: Record<string, ConceptWizard> = {
  wizard_welcome: {
    id: 'wizard_welcome',
    badge: 'Mission Briefing · Sector 1',
    pages: [
      {
        heading: 'Welcome to the Cosmic Sponge',
        body: 'When astronomers zoom out hundreds of millions of light-years, galaxies are not scattered evenly. Gravity pulls them into glowing violet threads called Filaments, wrapped around giant pitch-black bubbles called Cosmic Voids.',
        analogy: 'Imagine looking at a glowing kitchen sponge in the dark: galaxies live on the sponge walls, and the hollow holes inside are Cosmic Voids.',
        diagram: 'radar',
      },
      {
        heading: 'Your 3D Redshift Radar',
        body: 'Real sky surveys map space in 3D depth slices using Redshift (z). As you scrub the Redshift Slider at the bottom, you slice deeper into the universe in Million Light-Years (Mly)—revealing different filaments and hidden voids at each depth!',
        analogy: 'Just like scrolling through MRI scan layers to see inside a 3D object, scrubbing Redshift lets you explore the 3D universe layer by layer.',
        diagram: 'redshift',
      },
    ],
  },
  wizard_filament: {
    id: 'wizard_filament',
    badge: 'Cartography Tool · Filaments',
    pages: [
      {
        heading: 'Tracing Cosmic Filaments',
        body: 'Galaxies gather in dense hubs called Clusters (marked with pulsing cyan-violet rings). Between clusters, gravity draws long bridges of galaxies called Filaments. Drag from one anchor cluster to another—or tap two anchors—to trace each bridge.',
        analogy: 'Think of glowing spiderweb strands connecting bright dewdrops in the night.',
        diagram: 'filament',
      },
    ],
  },
  wizard_bootes: {
    id: 'wizard_bootes',
    badge: 'Deep Space Discovery · Boötes Void',
    pages: [
      {
        heading: 'Scanning the Emptiest Places in Existence',
        body: 'With the Void Scanner tool, press and drag outward inside a pitch-black empty pocket of space. Your probe measures the bubble diameter in Mly and its Underdensity (% emptiness). If too many galaxies sit inside, the region is too dense to be a void!',
        analogy: 'Boötes Void is ~330 million light-years wide. If Earth lived in its center, we wouldn’t have discovered other galaxies existed until the 1960s!',
        diagram: 'void',
      },
    ],
  },
  wizard_sloan: {
    id: 'wizard_sloan',
    badge: 'Mission Briefing · Sector 2',
    pages: [
      {
        heading: 'The Sloan Great Wall',
        body: 'Welcome to Sector 2! At ~1,000 Mly depth lies one of the largest structures ever mapped: a massive arc of galaxy superclusters inspired by the Sloan Great Wall, stretching over a billion light-years across.',
        analogy: 'Where gravity wins the cosmic tug-of-war, galaxies pile up into gigantic glowing mountain walls—leaving deep dark voids right beside them.',
        diagram: 'wall',
      },
    ],
  },
  wizard_dark_energy: {
    id: 'wizard_dark_energy',
    badge: 'Mission Briefing · Sector 3',
    pages: [
      {
        heading: 'Gravity vs. Dark Energy',
        body: 'In this deep-redshift survey, you can toggle "+5 Gyr Expansion" to see the universe’s future. Gravity pulls galaxies tighter onto filaments, while Dark Energy stretches empty space—making Cosmic Voids grow even wider and lonelier over billions of years.',
        analogy: 'Picture raisins in rising bread dough: as the dough (space) expands, the empty bubbles grow bigger and push galaxy walls farther apart.',
        diagram: 'dark_energy',
      },
    ],
  },
};

export interface TutorialStepInfo {
  step: number;
  text: string;
}

export const TUTORIAL_STEPS: TutorialStepInfo[] = [
  {
    step: 1,
    text: '<strong>Spectrograph:</strong> Tap any glowing galaxy on the radar to measure its Redshift (z) and 3D distance.',
  },
  {
    step: 2,
    text: '<strong>3D Depth Slice:</strong> Drag the Redshift Slider toward <strong>~700 Mly</strong> to slice right through the center of the Boötes Void.',
  },
  {
    step: 3,
    text: '<strong>Trace a Filament:</strong> Select <strong>Filament</strong> (2), then drag between two pulsing anchor clusters (or tap both) to map a bridge.',
  },
  {
    step: 4,
    text: '<strong>Scan the Boötes Void:</strong> Select <strong>Void Scan</strong> (3), then press &amp; drag outward inside the giant dark center to measure the void!',
  },
];

export function renderWizardDiagramSvg(kind: DiagramKind): string {
  switch (kind) {
    case 'radar':
      return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <circle cx="180" cy="50" r="42" fill="none" stroke="#6d48b8" stroke-opacity="0.45" stroke-dasharray="3 3"/>
        <circle cx="180" cy="50" r="24" fill="#06050B" stroke="#57E8FF" stroke-opacity="0.6" stroke-dasharray="4 3"/>
        <path d="M90 68 Q135 20 180 18 Q230 18 272 64 Q225 88 180 86 Q130 85 90 68 Z" fill="none" stroke="#C586FF" stroke-width="2.5"/>
        <circle cx="105" cy="52" r="4" fill="#57E8FF"/><circle cx="180" cy="18" r="4.5" fill="#F0B5FF"/>
        <circle cx="255" cy="50" r="4" fill="#57E8FF"/><circle cx="180" cy="86" r="4" fill="#C586FF"/>
        <text x="180" y="54" fill="#57E8FF" font-size="10" font-family="Space Mono, monospace" text-anchor="middle">COSMIC VOID</text>
        <text x="295" y="34" fill="#D9B8FF" font-size="9" font-family="Space Mono, monospace">FILAMENTS</text>
      </svg>`;
    case 'redshift':
      return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="rsGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#57E8FF"/>
            <stop offset="50%" stop-color="#C586FF"/>
            <stop offset="100%" stop-color="#FF5E7E"/>
          </linearGradient>
        </defs>
        <path d="M24 50 Q32 25 40 50 T56 50 T72 50 T92 50 T118 50 T152 50 T196 50 T254 50 T330 50" fill="none" stroke="url(#rsGrad)" stroke-width="3"/>
        <text x="24" y="84" fill="#57E8FF" font-size="9.5" font-family="Space Mono, monospace">NEAR (Low z)</text>
        <text x="240" y="84" fill="#FF6B8A" font-size="9.5" font-family="Space Mono, monospace">FAR (High Redshift z)</text>
      </svg>`;
    case 'filament':
      return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <line x1="80" y1="52" x2="280" y2="48" stroke="#C586FF" stroke-width="5" stroke-opacity="0.35"/>
        <line x1="80" y1="52" x2="280" y2="48" stroke="#57E8FF" stroke-width="2" stroke-dasharray="6 4"/>
        <circle cx="80" cy="52" r="14" fill="none" stroke="#57E8FF" stroke-width="1.5"/>
        <circle cx="80" cy="52" r="6" fill="#FFFFFF"/>
        <circle cx="280" cy="48" r="14" fill="none" stroke="#57E8FF" stroke-width="1.5"/>
        <circle cx="280" cy="48" r="6" fill="#FFFFFF"/>
        <circle cx="135" cy="51" r="2.5" fill="#E3B8FF"/><circle cx="180" cy="49" r="3" fill="#FFFFFF"/>
        <circle cx="225" cy="50" r="2.5" fill="#E3B8FF"/>
        <text x="180" y="86" fill="#D9B8FF" font-size="10" font-family="Space Mono, monospace" text-anchor="middle">DRAG CLUSTER TO CLUSTER</text>
      </svg>`;
    case 'void':
      return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <circle cx="180" cy="50" r="38" fill="#040308" stroke="#57E8FF" stroke-width="2" stroke-dasharray="5 4"/>
        <line x1="142" y1="50" x2="218" y2="50" stroke="#57E8FF" stroke-width="1.2"/>
        <circle cx="105" cy="24" r="3" fill="#C586FF"/><circle cx="255" cy="28" r="3.5" fill="#C586FF"/>
        <circle cx="118" cy="76" r="3" fill="#EA6BFF"/><circle cx="250" cy="76" r="3" fill="#C586FF"/>
        <text x="180" y="46" fill="#FFFFFF" font-size="10.5" font-family="Space Mono, monospace" text-anchor="middle">330 Mly</text>
        <text x="180" y="62" fill="#6BFFB8" font-size="9" font-family="Space Mono, monospace" text-anchor="middle">92% EMPTY</text>
      </svg>`;
    case 'wall':
      return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <path d="M40 72 Q180 12 320 68" fill="none" stroke="#EA6BFF" stroke-width="10" stroke-opacity="0.25"/>
        <path d="M40 72 Q180 12 320 68" fill="none" stroke="#E5C4FF" stroke-width="2.5"/>
        <circle cx="95" cy="48" r="4" fill="#57E8FF"/><circle cx="180" cy="28" r="5" fill="#FFFFFF"/>
        <circle cx="265" cy="46" r="4" fill="#57E8FF"/>
        <text x="180" y="18" fill="#F0B5FF" font-size="9.5" font-family="Space Mono, monospace" text-anchor="middle">SLOAN GREAT WALL</text>
        <text x="180" y="84" fill="#57E8FF" font-size="9" font-family="Space Mono, monospace" text-anchor="middle">FLANKING COSMIC VOIDS</text>
      </svg>`;
    case 'dark_energy':
      return `<svg viewBox="0 0 360 100" width="100%" height="100%" aria-hidden="true">
        <circle cx="180" cy="50" r="24" fill="none" stroke="#57E8FF" stroke-opacity="0.45" stroke-dasharray="3 3"/>
        <circle cx="180" cy="50" r="40" fill="none" stroke="#EA6BFF" stroke-width="2"/>
        <path d="M180 22 L180 12 M180 78 L180 88 M150 50 L136 50 M210 50 L224 50" stroke="#EA6BFF" stroke-width="2" stroke-linecap="round"/>
        <text x="180" y="54" fill="#EA6BFF" font-size="9.5" font-family="Space Mono, monospace" text-anchor="middle">VOID EXPANDING</text>
      </svg>`;
  }
}

export function getCartographerRank(points: number): string {
  if (points >= 1800) return 'Master Cartographer';
  if (points >= 1200) return 'Senior Astrophysicist';
  if (points >= 700) return 'Deep-Sky Surveyor';
  if (points >= 250) return 'Filament Mapper';
  return 'Observatory Cadet';
}
