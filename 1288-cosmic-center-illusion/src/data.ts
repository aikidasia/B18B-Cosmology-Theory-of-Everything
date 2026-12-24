import type { GalaxyNode, GlossaryTerm, MascotCardContent } from './types';

/**
 * 1 comoving grid unit = 32.6 Mly (~10 Mpc) at scale factor a = 1.0.
 * That yields clean K-12-friendly numbers: distances around 40–240 Mly
 * and recession speeds around 800–5,500 km/s at H = 70 km/s/Mpc.
 */
export const UNIT_TO_MPC = 10.0;
export const MPC_TO_MLY = 3.26156;
export const BASE_CELL_PX = 68;
export const MIN_SCALE = 0.55;
export const MAX_SCALE = 2.4;
export const DEFAULT_HUBBLE = 70; // km/s/Mpc

export function createInitialGalaxies(): GalaxyNode[] {
  return [
    {
      id: 'aurora',
      name: 'Aurora Spiral',
      shortName: 'Aurora',
      spriteKey: 'galaxy_aurora',
      colorHex: '#5ce1ff',
      colorInt: 0x5ce1ff,
      u: 0.0,
      v: 0.0,
      isCore: true,
      visited: true,
      rotationSpeed: 0.14,
    },
    {
      id: 'helios',
      name: 'Helios Core',
      shortName: 'Helios',
      spriteKey: 'galaxy_amber',
      colorHex: '#ffbe55',
      colorInt: 0xffbe55,
      u: 1.95,
      v: -0.95,
      isCore: true,
      visited: false,
      rotationSpeed: -0.11,
    },
    {
      id: 'rosette',
      name: 'Rosette Ring',
      shortName: 'Rosette',
      spriteKey: 'galaxy_rose',
      colorHex: '#ff6eb4',
      colorInt: 0xff6eb4,
      u: -1.75,
      v: -1.25,
      isCore: true,
      visited: false,
      rotationSpeed: 0.12,
    },
    {
      id: 'verdant',
      name: 'Verdant Eddy',
      shortName: 'Verdant',
      spriteKey: 'galaxy_emerald',
      colorHex: '#44e5a0',
      colorInt: 0x44e5a0,
      u: -2.05,
      v: 1.25,
      isCore: true,
      visited: false,
      rotationSpeed: -0.13,
    },
    {
      id: 'amethyst',
      name: 'Amethyst Halo',
      shortName: 'Amethyst',
      spriteKey: 'galaxy_violet',
      colorHex: '#b685ff',
      colorInt: 0xb685ff,
      u: 1.65,
      v: 1.45,
      isCore: true,
      visited: false,
      rotationSpeed: 0.1,
    },
  ];
}

export const EXTRA_SANDBOX_NAMES = [
  'Lyra Drift',
  'Vega Swirl',
  'Cygni Arc',
  'Orionis Knot',
  'Draco Mist',
  'Perseus Glow',
  'Carina Ring',
];

export const EXTRA_SPRITE_POOL = [
  { spriteKey: 'galaxy_aurora', colorHex: '#5ce1ff', colorInt: 0x5ce1ff },
  { spriteKey: 'galaxy_amber', colorHex: '#ffbe55', colorInt: 0xffbe55 },
  { spriteKey: 'galaxy_rose', colorHex: '#ff6eb4', colorInt: 0xff6eb4 },
  { spriteKey: 'galaxy_emerald', colorHex: '#44e5a0', colorInt: 0x44e5a0 },
  { spriteKey: 'galaxy_violet', colorHex: '#b685ff', colorInt: 0xb685ff },
];

export const GLOSSARY_TERMS: Record<string, GlossaryTerm> = {
  cosmological_principle: {
    id: 'cosmological_principle',
    term: 'Cosmological Principle',
    plain:
      'On huge cosmic scales, the universe looks the same in every direction from every galaxy. No galaxy sits in a "special" center.',
    analogy:
      'Real-world picture: Imagine standing in a vast foggy field with evenly spaced trees—every person sees the same view around them.',
  },
  scale_factor: {
    id: 'scale_factor',
    term: 'Expansion Scale a(t)',
    plain:
      'A number that tracks how much the fabric of space itself has stretched over time. When a(t) doubles from 1.0× to 2.0×, the distance between every pair of galaxies doubles!',
    analogy:
      'Real-world picture: Like zooming in on a rubber ruler—the marks on the ruler stay in place while the rubber between them stretches.',
  },
  raisin_bread: {
    id: 'raisin_bread',
    term: 'Raisin Bread Analogy',
    plain:
      'Galaxies are like raisins baked inside rising bread dough. They are not flying through empty space from one explosion point—instead, the dough (space itself) expands everywhere at once.',
    analogy:
      'Try noticing: Every raisin sees all neighboring raisins moving away from it, and farther raisins move away even faster!',
  },
  observer_seat: {
    id: 'observer_seat',
    term: 'Observer Seat',
    plain:
      'The galaxy you are currently watching the universe from. Shifting seats shows that every galaxy feels like the exact center of expansion.',
    analogy:
      'Myth busted: Just because every galaxy moves away from Earth does NOT mean Earth is the center of the Big Bang!',
  },
  hubbles_law: {
    id: 'hubbles_law',
    term: "Hubble's Law (v = H × d)",
    plain:
      'The farther away a galaxy is (d), the faster it appears to move away from you (v). Plotting speed vs. distance makes a straight diagonal line!',
    analogy:
      'Because space stretches uniformly, twice the distance means twice as much stretching space in between—so twice the recession speed.',
  },
  no_center_edge: {
    id: 'no_center_edge',
    term: 'No Center & No Brick-Wall Edge',
    plain:
      'The Big Bang was not an explosion in one spot of empty space. It was the rapid stretching of all of space everywhere at once—so there is no center point and no outer brick wall.',
    analogy:
      'Like dots painted on an inflating balloon surface: every dot moves away from every other dot, yet there is no center dot on the surface.',
  },
};

export const TUTORIAL_CARDS: MascotCardContent[] = [
  {
    id: 'step_elastic_grid',
    stepBadge: 'STEP 1 OF 4',
    title: 'Space Stretches Like Raisin Bread!',
    text: 'Welcome aboard! Right now you are seated in Aurora Spiral. Press "Expand" or drag the Expansion Scale slider below to watch the elastic cosmic grid stretch everywhere at once.',
    goal: 'Goal: Press Expand or drag the a(t) slider',
    expression: 'welcome',
    terms: ['raisin_bread', 'scale_factor'],
    actionLabel: 'Got It!',
  },
  {
    id: 'step_shift_seat',
    stepBadge: 'STEP 2 OF 4',
    title: 'Wait—Are WE the Center?',
    text: 'Notice how all arrows point away from Aurora Spiral! It looks like Aurora is the center of an explosion. Test that idea: click any other glowing galaxy to jump into its Observer Seat!',
    goal: 'Goal: Click another galaxy to shift seats',
    expression: 'eureka',
    terms: ['observer_seat', 'cosmological_principle'],
    actionLabel: 'Try Another Seat',
  },
  {
    id: 'step_laser_ruler',
    stepBadge: 'STEP 3 OF 4',
    title: 'Every Seat Looks Like the Center!',
    text: 'Aha! From your new seat, every other galaxy STILL recedes symmetrically away from you! Now activate the Laser Ruler tool at the top and click two galaxies to chart their distance and speed.',
    goal: 'Goal: Use Laser Ruler on 2 galaxies',
    expression: 'eureka',
    terms: ['hubbles_law', 'no_center_edge'],
    actionLabel: 'Use Laser Ruler',
  },
  {
    id: 'step_prove_all',
    stepBadge: 'STEP 4 OF 4',
    title: 'Prove the Cosmological Principle!',
    text: 'Awesome measurement! Look at your dot on the Hubble Expansion Chart. Visit all 5 galaxy seats and take at least 3 Laser Ruler readings to earn your Master Observer badge and unlock Sandbox Mode!',
    goal: 'Goal: Visit all 5 seats & take 3 readings',
    expression: 'proud',
    terms: ['cosmological_principle', 'hubbles_law'],
    actionLabel: 'Let’s Prove It!',
  },
];
