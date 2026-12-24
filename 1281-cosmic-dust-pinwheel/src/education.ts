import type { GlossaryTerm, TutorialStep, WavelengthFilter } from './types';

export const TARGET_SHELLS = 17;
export const ORBITAL_PERIOD_YEARS = 7.93;

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to WR 140!',
    body:
      'At the center glows a massive Wolf-Rayet star blasting fierce 3,000 km/s carbon-rich winds. Its bright O-type companion loops around it on a stretched 8-year elliptical orbit.',
    hint: 'Watch the companion star trace its elliptical orbit.',
  },
  {
    id: 'periastron',
    title: 'The Golden Periastron Arc',
    body:
      'Once every 8 years, the companion swings close to the Wolf-Rayet star at Periastron (closest approach). Only inside the glowing golden arc are the two stellar winds dense enough to slam together and forge carbon dust!',
    hint: 'Keep an eye on the Periastron Proximity bar at the top.',
  },
  {
    id: 'forge',
    title: 'Hands-On: Forge Your First Shell!',
    body:
      'When the companion star enters the glowing golden Periastron Arc, PRESS & HOLD SPACE (or hold the golden button / screen) to focus the Colliding-Wind Shock Zone until it ignites your first carbon dust shell!',
    hint: 'Try it now — forge 1 carbon dust shell to continue!',
    requiresForge: true,
  },
  {
    id: 'goal',
    title: 'Forge All 17 Concentric Shells',
    body:
      'Awesome work! Each shell expands outward forever like a cosmic tree ring. Use the 1x / 2x / 4x speed buttons below to time-lapse orbits, unlock real astrophysics tools at 3, 8, and 13 shells, and reach 17 shells to compare with the real Webb Telescope image!',
    hint: 'You can open the Glossary anytime for plain-English definitions.',
  },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'wolf-rayet',
    term: 'Wolf-Rayet Star',
    shortDef:
      'A rare, super-hot massive star near the end of its life that has blown off its outer hydrogen layer, exposing a blistering core that blasts carbon-rich stellar winds at over 3,000 km/s.',
    funFact: 'WR 140 is about 10 times heavier than our Sun and hundreds of thousands of times brighter!',
  },
  {
    id: 'o-star',
    term: 'O-Type Companion Star',
    shortDef:
      'A scorching blue-white giant star orbiting alongside the Wolf-Rayet star. Its own powerful 2,200 km/s stellar wind acts like a shield that slams into the Wolf-Rayet wind.',
    funFact: 'Together, WR 140’s two stars weigh roughly 40 times as much as our Sun.',
  },
  {
    id: 'periastron',
    term: 'Periastron',
    shortDef:
      'The exact point in an elliptical (oval-shaped) orbit where two stars swing closest together—just like perihelion is Earth’s closest point to the Sun.',
    funFact: 'At periastron, WR 140’s two stars come nearly as close as Earth is to the Sun (~1.3 AU)!',
  },
  {
    id: 'shock-zone',
    term: 'Colliding-Wind Shock Zone',
    shortDef:
      'The glowing bow-shaped wall where two hurricane-force stellar winds smash head-on. The extreme compression cools and squeezes carbon gas into solid soot-like dust grains.',
    funFact: 'Without the companion star’s wind compressing the gas, carbon dust could never form!',
  },
  {
    id: 'dust-shell',
    term: 'Carbon Dust Shell',
    shortDef:
      'A vast, glowing geometric ripple of newly forged carbon dust pushed outward by intense starlight. Each 8-year pass adds a fresh nested ring inside the older ones.',
    funFact: 'This carbon dust eventually drifts into space and helps build new stars and rocky planets.',
  },
  {
    id: 'mid-infrared',
    term: 'Mid-Infrared (MIRI)',
    shortDef:
      'A type of heat light invisible to human eyes. Warm carbon dust shines brilliantly in mid-infrared, which is how the James Webb Space Telescope’s MIRI camera spotted all 17 rings!',
    funFact: 'In ordinary visible light, WR 140’s dust rings are almost completely invisible.',
  },
  {
    id: 'diffraction-spikes',
    term: 'Hexagonal Diffraction Spikes',
    shortDef:
      'The crisp 6-pointed starbeams radiating from bright stars in JWST images. They aren’t physical beams—they are created by light bending around Webb’s hexagon-shaped mirror segments.',
    funFact: 'Hubble’s 4-strut mirror creates 4 spikes; JWST’s hexagonal mirror creates 6 major spikes!',
  },
  {
    id: 'radiation-pressure',
    term: 'Radiation Pressure',
    shortDef:
      'Light itself carries a tiny physical push! Around ultra-bright Wolf-Rayet binaries, starlight is so intense that it accelerates the carbon dust shells to ~2,600 km/s (nearly 1% the speed of light).',
    funFact: 'WR 140’s 17 dust shells span over 70,000 times the distance from Earth to the Sun!',
  },
];

export const FILTER_LABELS: Record<WavelengthFilter, string> = {
  miri: 'Filter: MIRI Gold',
  nircam: 'Filter: NIRCam',
  thermal: 'Filter: Thermal',
  optical: 'Filter: Optical',
};

export const FILTER_ORDER: WavelengthFilter[] = ['miri', 'nircam', 'thermal', 'optical'];

export function getGlossaryTerm(id: string): GlossaryTerm | undefined {
  return GLOSSARY_TERMS.find((t) => t.id === id);
}
