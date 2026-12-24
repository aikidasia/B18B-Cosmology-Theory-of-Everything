import type { CosmicProfile, GlossaryEntry, ShiftConfig } from '../types';

export const COSMIC_PROFILES: CosmicProfile[] = [
  {
    id: 'supernova',
    title: 'Core-Collapse Supernova',
    classification: 'Exploding Giant Star (SN-1987A Class)',
    distance: '168,000 Light-Years',
    energyRange: '10 – 40 MeV Burst / TeV Shock',
    typicalZenith: '118° – 165° (Through Earth)',
    summary:
      'When a massive star runs out of fuel, its core collapses in less than a second. Almost 99% of the explosion’s energy escapes immediately as a flood of ghost-like neutrinos—hours before the bright flash of light even reaches the star’s surface!',
    whyItMatters:
      'Neutrinos give astronomers an early-warning alarm to point optical telescopes at a dying star before the visible supernova explosion brightens the sky.',
  },
  {
    id: 'blazar',
    title: 'Relativistic Blazar Jet',
    classification: 'Supermassive Black Hole Accelerator',
    distance: '4.0 Billion Light-Years',
    energyRange: '120 – 300 TeV',
    typicalZenith: '96° – 130° (Northern Sky)',
    summary:
      'At the heart of a distant active galaxy sits a spinning supermassive black hole firing a jet of superheated plasma almost directly toward Earth. Protons accelerated inside this cosmic beam collide and produce ultra-high-energy neutrinos.',
    whyItMatters:
      'Tracing a single upward neutrino back to a flaring blazar solved a century-old mystery about where the universe’s most energetic cosmic rays are born.',
  },
  {
    id: 'galactic_core',
    title: 'Dust-Shrouded Galactic Core',
    classification: 'Active Seyfert Galaxy (NGC-1068 Class)',
    distance: '47 Million Light-Years',
    energyRange: '15 – 85 TeV',
    typicalZenith: '102° – 140° (Through Earth)',
    summary:
      'Some active galactic cores are wrapped in dense clouds of gas and dust so thick that ordinary starlight and X-rays cannot escape. Neutrinos sail right through that opaque curtain completely untouched.',
    whyItMatters:
      'Neutrino astronomy acts like X-ray vision for the cosmos, letting scientists peek straight into hidden black-hole engines invisible to normal telescopes.',
  },
  {
    id: 'kilonova',
    title: 'Neutron Star Merger',
    classification: 'Kilonova Collision',
    distance: '130 Million Light-Years',
    energyRange: '50 – 200 TeV',
    typicalZenith: '110° – 170° (Deep Earth Core)',
    summary:
      'Two city-sized neutron stars spiral together and smash into each other, rippling space-time with gravitational waves and forging heavy elements like gold and platinum.',
    whyItMatters:
      'Combining neutrino alerts with gravitational-wave detectors creates "multi-messenger astronomy"—observing the same cosmic crash with completely different senses.',
  },
  {
    id: 'tidal_disruption',
    title: 'Tidal Disruption Event',
    classification: 'Star Shredded by a Black Hole',
    distance: '750 Million Light-Years',
    energyRange: '80 – 240 TeV',
    typicalZenith: '105° – 155° (Through Earth)',
    summary:
      'When an unlucky star wanders too close to a dormant supermassive black hole, gravity stretches it into a glowing ribbon of plasma. Shockwaves in the swirling debris launch high-energy neutrinos across space.',
    whyItMatters:
      'Each neutrino burst reveals how sleeping black holes wake up and feed on surrounding stars, acting as natural particle accelerators far stronger than any lab on Earth.',
  },
  {
    id: 'milky_way',
    title: 'Milky Way Galactic Plane',
    classification: 'Diffuse Interstellar Neutrino Glow',
    distance: '26,000 Light-Years (Home Galaxy)',
    energyRange: '5 – 60 TeV',
    typicalZenith: '94° – 148° (Through Earth)',
    summary:
      'High-speed cosmic rays zipping through our own Milky Way crash into clouds of hydrogen gas along the galactic disk, creating a faint, steady glow of neutrinos painting a portrait of our home galaxy.',
    whyItMatters:
      'For the first time in history, physicists mapped the Milky Way using matter-penetrating particles instead of light, revealing hidden star-forming nurseries.',
  },
];

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Neutrino ("Ghost Particle")',
    plainDefinition:
      'A tiny, nearly weightless subatomic particle with no electric charge. Trillions pass through your thumb every second—and they can fly straight through a light-year of solid lead without stopping!',
  },
  {
    term: 'Cherenkov Flash',
    plainDefinition:
      'A faint blue cone of light created when a fast charged particle moves through crystal-clear ice faster than light travels inside ice—just like a supersonic jet creates a sonic boom in air.',
  },
  {
    term: 'Atmospheric Muon (Noise)',
    plainDefinition:
      'A heavier cousin of the electron created when space radiation hits Earth’s upper atmosphere. Muons rain DOWNWARD into the ice from above, so physicists filter them out to find rare cosmic neutrinos.',
  },
  {
    term: 'Upward Cosmic Neutrino (Signal)',
    plainDefinition:
      'A neutrino from a distant supernova or black hole that entered the Northern Hemisphere, passed straight through the entire planet Earth, and triggered an UPWARD flash in our South Pole ice!',
  },
  {
    term: 'DOM (Digital Optical Module)',
    plainDefinition:
      'A basketball-sized glass sphere housing an ultra-sensitive light sensor buried up to 2.5 kilometers deep inside pitch-black Antarctic ice, strung along vertical cables like glowing beads.',
  },
  {
    term: 'Zenith Angle',
    plainDefinition:
      'The angle a particle track arrives from. 0°–89° means coming DOWN from the sky above Antarctica (muon noise). 91°–180° means coming UP from below through the Earth (cosmic neutrino!).',
  },
];

export const SHIFTS: ShiftConfig[] = [
  {
    shiftNumber: 1,
    name: 'Shift 1 · Quiet Ice',
    neutrinosNeeded: 2,
    spawnIntervalSec: 4.8,
    maxActiveTracks: 2,
    neutrinoChance: 0.45,
    trackLifetimeSec: 17,
    hasStorms: false,
    profileUnlockId: 'supernova',
  },
  {
    shiftNumber: 2,
    name: 'Shift 2 · Polar Squall',
    neutrinosNeeded: 3,
    spawnIntervalSec: 4.2,
    maxActiveTracks: 3,
    neutrinoChance: 0.38,
    trackLifetimeSec: 15.5,
    hasStorms: true,
    profileUnlockId: 'blazar',
  },
  {
    shiftNumber: 3,
    name: 'Shift 3 · Deep Core Scan',
    neutrinosNeeded: 3,
    spawnIntervalSec: 3.7,
    maxActiveTracks: 3,
    neutrinoChance: 0.36,
    trackLifetimeSec: 14.5,
    hasStorms: true,
    profileUnlockId: 'galactic_core',
  },
  {
    shiftNumber: 4,
    name: 'Shift 4 · Multi-Messenger',
    neutrinosNeeded: 4,
    spawnIntervalSec: 3.3,
    maxActiveTracks: 4,
    neutrinoChance: 0.34,
    trackLifetimeSec: 13.5,
    hasStorms: true,
    profileUnlockId: 'kilonova',
  },
  {
    shiftNumber: 5,
    name: 'Shift 5 · Galactic Horizon',
    neutrinosNeeded: 4,
    spawnIntervalSec: 3.0,
    maxActiveTracks: 4,
    neutrinoChance: 0.33,
    trackLifetimeSec: 12.5,
    hasStorms: true,
    profileUnlockId: 'tidal_disruption',
  },
  {
    shiftNumber: 6,
    name: 'Shift 6 · Milky Way Survey',
    neutrinosNeeded: 5,
    spawnIntervalSec: 2.8,
    maxActiveTracks: 4,
    neutrinoChance: 0.34,
    trackLifetimeSec: 12.0,
    hasStorms: true,
    profileUnlockId: 'milky_way',
  },
];
