import { ConceptCard } from '../types';

export const CONCEPT_CARDS: Record<string, ConceptCard> = {
  multi_messenger: {
    id: 'multi_messenger',
    tag: 'Core Concept',
    title: 'Multi-Messenger Astronomy',
    body:
      'For centuries, astronomers could only study space using light. Today, we combine two cosmic "messengers": ripples in spacetime (gravitational waves caught by LIGO) and flashes of light (gamma rays caught by Fermi and visible light caught by optical telescopes).',
    analogy:
      'Think of it like watching fireworks: you both SEE the golden flash and HEAR the booming shockwave. Combining both tells you far more than either one alone!',
  },
  gw_chirp_grb: {
    id: 'gw_chirp_grb',
    tag: 'Signal Lab',
    title: 'Gravitational-Wave Chirp & Gamma-Ray Burst',
    body:
      'As two super-dense neutron stars spiral closer, they orbit faster and faster, creating a rising-pitch ripple called a "chirp." About 1.7 seconds after they collide, a focused jet of high-energy gamma rays flashes across space.',
    analogy:
      'Spin a coin on a table and listen: as it spirals down, the hum rises in pitch right before it lands—just like a neutron star chirp!',
  },
  kilonova_redshift: {
    id: 'kilonova_redshift',
    tag: 'Optical Telescopes',
    title: 'Golden Kilonova & Host-Galaxy Redshift',
    body:
      'The collision blasts out radioactive heavy elements—forging real gold and platinum—in a glowing explosion called a Kilonova. When optical telescopes split the host galaxy’s light into a rainbow spectrum, cosmic expansion stretches the colors toward red (Redshift, z).',
    analogy:
      'Redshift is the light version of a racecar’s pitch dropping as it zooms away: the faster a galaxy moves away from us, the further its spectral lines shift to the right (red)!',
  },
  standard_siren_amplitude: {
    id: 'standard_siren_amplitude',
    tag: 'Standard Sirens',
    title: 'Chirp Amplitude Reveals True Distance',
    body:
      'General Relativity tells us exactly how strong a neutron star merger’s gravitational wave is at its source. By measuring how tall (loud) the wave is when it reaches Earth, LIGO calculates the exact distance in Megaparsecs (Mpc).',
    analogy:
      'Just like you can tell how far away an ambulance is by how quiet its siren sounds, a shorter chirp wave means a farther merger—that is why astronomers call them "Standard Sirens"!',
  },
  seismic_noise: {
    id: 'seismic_noise',
    tag: 'Observatory Tech',
    title: 'Filtering Earth’s Seismic Noise',
    body:
      'LIGO’s laser mirrors are so sensitive they can detect a shift smaller than 1/10,000th the width of a proton! That means ocean waves, wind, and distant traffic create background fuzz on the oscilloscope.',
    analogy:
      'Finding a faint chirp in seismic noise is like recognizing your favorite melody in a busy cafeteria—focus on the rising rhythm!',
  },
  distance_ladder_bypass: {
    id: 'distance_ladder_bypass',
    tag: 'Cosmic Expansion',
    title: 'Measuring H₀ Without the Distance Ladder',
    body:
      'Traditional astronomy stacks tricky step-by-step distance estimates (the Cosmic Distance Ladder). Standard Sirens skip the entire ladder: divide the galaxy’s recession speed (from Redshift) by LIGO’s direct distance to get the Hubble Constant (H₀)!',
    analogy:
      'Instead of measuring a football field by laying down 100 rulers end-to-end, a Standard Siren gives you a direct laser rangefinder reading in one step.',
  },
};

export const CONCEPT_ORDER: string[] = [
  'multi_messenger',
  'gw_chirp_grb',
  'kilonova_redshift',
  'standard_siren_amplitude',
  'seismic_noise',
  'distance_ladder_bypass',
];
