import { GlossaryEntry, TutorialStep } from './types';

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    id: 'watershed',
    term: 'Gravitational Watershed',
    shortTag: 'Cosmic Basin Divide',
    accent: 'gold',
    summary:
      'A region of space where all galaxies are pulled by gravity toward the same central supercluster basin, separated from neighboring basins by an invisible ridge.',
    analogy:
      'Think of a mountain ridge on Earth: raindrops falling on one side flow into the Pacific Ocean, while drops on the other side flow into the Atlantic. Galaxies follow gravity divides the exact same way!',
    realWorld:
      'Astronomers mapped our home watershed—Laniakea—in 2014 by measuring the motions of over 8,000 galaxies across 520 million light-years.',
    unlockSector: 1,
  },
  {
    id: 'great-attractor',
    term: 'The Great Attractor',
    shortTag: 'Laniakea Gravity Valley',
    accent: 'gold',
    summary:
      'A massive gravitational valley deep inside the Laniakea Supercluster that draws our Milky Way and 100,000 neighboring galaxies toward it at roughly 600 km/s.',
    analogy:
      'Like the lowest lake at the bottom of a giant river valley, every golden galaxy stream in Laniakea bends inward toward this dense region.',
    realWorld:
      'Because the Great Attractor sits behind the dusty plane of our own Milky Way (the "Zone of Avoidance"), astronomers use radio and infrared telescopes to see through the dust.',
    unlockSector: 1,
  },
  {
    id: 'hubble-expansion',
    term: 'Hubble Expansion',
    shortTag: 'Uniform Cosmic Stretching',
    accent: 'cyan',
    summary:
      'The steady stretching of space itself, which makes distant galaxies appear to move away from us in every direction—the farther away they are, the faster they recede.',
    analogy:
      'Imagine raisins baked inside rising bread dough: as the dough expands, every raisin moves farther from every other raisin, even if the raisins are not moving through the dough.',
    realWorld:
      'Cosmographers use Hubble\'s Law (v = H₀ × distance) to predict smooth expansion and subtract it from telescope data so gravity\'s hidden pull becomes visible.',
    unlockSector: 2,
  },
  {
    id: 'peculiar-velocity',
    term: 'Peculiar Velocity',
    shortTag: 'True Gravity-Driven Motion',
    accent: 'gold',
    summary:
      'A galaxy\'s real motion through space caused by nearby gravity—what remains after you subtract smooth Hubble expansion from its total observed speed.',
    analogy:
      'If you walk forward on a moving airport walkway, your "peculiar" speed is just your walking pace after subtracting the speed of the moving floor.',
    realWorld:
      'Our Milky Way\'s peculiar velocity is about 600 km/s (over 1.3 million miles per hour!) as we surf the Laniakea galaxy river.',
    unlockSector: 2,
  },
  {
    id: 'dipole-repeller',
    term: 'The Dipole Repeller',
    shortTag: 'Cosmic Underdense Void',
    accent: 'violet',
    summary:
      'A vast, nearly empty cosmic void with far fewer galaxies than average. Because surrounding regions have stronger gravity, galaxies stream away from this void as if being pushed.',
    analogy:
      'In a tug-of-war where one team suddenly lets go, the rope shoots away from the empty side. A cosmic void acts like an empty side in gravity\'s tug-of-war!',
    realWorld:
      'Discovered in 2017, the Dipole Repeller works opposite the Shapley Supercluster, contributing nearly half of the Milky Way\'s 600 km/s cosmic push-pull speed.',
    unlockSector: 3,
  },
  {
    id: 'shapley-supercluster',
    term: 'Shapley Supercluster',
    shortTag: 'Deep Gravity Anchor',
    accent: 'gold',
    summary:
      'One of the largest concentrations of mass in the nearby universe, lying beyond the Great Attractor and pulling the entire Laniakea basin gently in its direction.',
    analogy:
      'If the Great Attractor is a big valley lake, the Shapley Supercluster is the massive ocean trench just beyond the hills, tugging the whole river system downstream.',
    realWorld:
      'Using velocity probes and 3D cosmic flow maps (like the Cosmicflows catalog), astrophysicists trace how Laniakea\'s feather-like streams converge toward both the Great Attractor and Shapley.',
    unlockSector: 4,
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 0,
    badge: 'STEP 1 OF 3 • COSMIC WATERSHEDS',
    title: 'Galaxies Flow Like Rivers',
    body: 'Just as rainwater flows down opposite sides of a mountain ridge into different river basins, galaxies ride gravitational streams. Gold streams flow into our home basin, Laniakea, while cyan streams flow into neighboring Perseus-Pisces.',
    actionHint: 'Observe where the gold and cyan streams split apart.',
  },
  {
    id: 1,
    badge: 'STEP 2 OF 3 • DRAW THE DIVIDE',
    title: 'Sketch the Watershed Boundary',
    body: 'Click and drag (or touch and drag) across the star map to draw a glowing dividing line right between the golden Laniakea streams and the cyan Perseus-Pisces streams.',
    actionHint: 'Draw a boundary line between the gold and cyan flows now!',
    requiresStroke: true,
  },
  {
    id: 2,
    badge: 'STEP 3 OF 3 • VERIFY YOUR MAP',
    title: 'Test & Validate Your Boundary',
    body: 'Ready to check your cosmography? Press "Validate Map" below to run a gravity scan. Reach the target accuracy to isolate Laniakea and unlock the next cosmic sector!',
    actionHint: 'Click "Validate Map" to score your watershed divide.',
    highlightElement: 'btn-validate',
  },
];

export function getGlossaryById(id: string): GlossaryEntry | undefined {
  return GLOSSARY_ENTRIES.find((entry) => entry.id === id);
}
