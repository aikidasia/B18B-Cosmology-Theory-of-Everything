import { ConceptId, LabMode } from '../types';

export interface TutorialStepDef {
  id: number;
  title: string;
  bodyDesktop: string;
  bodyTouch: string;
}

export interface ConceptExplanation {
  id: ConceptId;
  kicker: string;
  title: string;
  body: string;
  realWorld: string;
}

export interface GlossaryEntry {
  term: string;
  plain: string;
  example: string;
}

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 0,
    title: 'Launch a Quantum Wave Packet',
    bodyDesktop: 'Click "Launch Wave" (or press Space) to fire a glowing proton probability wave at the energy barrier.',
    bodyTouch: 'Tap "Launch Wave" to fire a glowing proton probability wave at the energy barrier.',
  },
  {
    id: 1,
    title: 'Tune the Barrier & Energy',
    bodyDesktop: 'Drag Barrier Thickness narrower or raise Particle Energy until Tunnel Prob rises above 30%.',
    bodyTouch: 'Slide Barrier Thickness narrower or raise Particle Energy until Tunnel Prob rises above 30%.',
  },
  {
    id: 2,
    title: 'Use Heisenberg Uncertainty (Δx)',
    bodyDesktop: 'Slide Position Pin (Δx) left to squeeze the wave packet. Tighter position spreads momentum (Δp) wide, helping it leak through!',
    bodyTouch: 'Slide Position Pin (Δx) left to squeeze the wave packet and spread its momentum (Δp) wide!',
  },
  {
    id: 3,
    title: 'Contain a Thermal Surge',
    bodyDesktop: 'Fusion heats the chamber! Move your mouse or WASD/Arrow keys to sweep the cyan Magnetic Ring over stray plasma packets.',
    bodyTouch: 'Fusion heats the chamber! Drag anywhere in the chamber to sweep the cyan Magnetic Ring over stray plasma packets.',
  },
];

export const CONCEPT_EXPLANATIONS: Record<ConceptId, ConceptExplanation> = {
  heisenberg: {
    id: 'heisenberg',
    kicker: 'Heisenberg Uncertainty Principle',
    title: 'Pin Position (Δx), Spread Momentum (Δp)',
    body: 'In quantum physics, you cannot know a particle’s exact position and exact momentum at the same time (Δx · Δp ≥ ħ/2). When you squeeze a wave packet into a tiny spot, its momentum spreads out—giving part of the wave enough punch to slip past the barrier!',
    realWorld: 'Real-World Link: This isn’t a flaw in our rulers—it is a fundamental rule of nature that keeps atoms from collapsing and lets quantum waves explore beyond solid walls.',
  },
  tunneling: {
    id: 'tunneling',
    kicker: 'Quantum Tunneling Achieved!',
    title: 'Waves Leak Through Solid Barriers',
    body: 'Even though the particle has less energy (E) than the barrier wall (V₀), its probability wave decays smoothly inside the barrier instead of dropping to zero—and re-emerges on the far side!',
    realWorld: 'Real-World Link: Every solid-state flash memory drive (SSD and phone storage) traps and moves electrons through microscopic insulating walls using quantum tunneling.',
  },
  fusion: {
    id: 'fusion',
    kicker: 'Stellar Core Astrophysics',
    title: 'Why the Sun Shines!',
    body: 'Inside the Sun, protons repel each other like strong magnets—creating a huge energy barrier. The Sun’s core actually isn’t hot enough for protons to climb over that wall classically. Instead, they tunnel straight through it and fuse into helium, releasing sunlight!',
    realWorld: 'Real-World Link: Without quantum tunneling, our Sun would never have ignited, and Earth would have no sunlight or warmth.',
  },
  thermal_surge: {
    id: 'thermal_surge',
    kicker: 'Chamber Alert: Thermal Surge',
    title: 'Sweep the Magnetic Containment Field',
    body: 'Rapid quantum fusion releases intense heat and stray plasma packets. If left uncollected, they strain the chamber walls and drain your Containment Meter.',
    realWorld: 'Real-World Link: Real fusion reactors (like tokamaks) use powerful superconducting magnetic fields to steer hot plasma safely away from the reactor walls.',
  },
  microchip_stm: {
    id: 'microchip_stm',
    kicker: 'Unlocked: Nano-Engineering Lab',
    title: 'Scanning Tunneling Microscope & Microchips',
    body: 'Welcome to the Microchip & STM Chamber! Here, electrons tunnel across a nanometer vacuum gap between a sharp metal tip and a silicon surface. Even a tiny change in gap thickness changes the tunneling current dramatically!',
    realWorld: 'Real-World Link: Engineers use Scanning Tunneling Microscopes (STMs) to image individual atoms—and must carefully control tunneling in modern smartphone chips so electrons don’t leak between tiny transistors.',
  },
};

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Quantum Tunneling',
    plain: 'When a tiny particle passes straight through an energy barrier it doesn’t have enough energy to climb over—like a ghost walking through a wall.',
    example: 'Powers nuclear fusion in the Sun and stores bits in smartphone flash memory.',
  },
  {
    term: 'Heisenberg Uncertainty (Δx · Δp ≥ ħ/2)',
    plain: 'A rule of nature saying the more tightly you pin down WHERE a particle is (Δx), the wider and less certain its SPEED/MOMENTUM (Δp) becomes.',
    example: 'Squeezing a wave packet creates high-momentum ripples that boost tunneling.',
  },
  {
    term: 'Wave Function (ψ)',
    plain: 'A glowing ripple that describes where a quantum particle is likely to be found. Taller waves mean a higher chance of finding the particle there.',
    example: 'On the oscilloscope, the bright wave shows the particle’s probability cloud.',
  },
  {
    term: 'Energy Barrier (V₀)',
    plain: 'An invisible force wall—like the electric push between two positively charged protons, or an insulating layer inside a microchip.',
    example: 'Narrowing the barrier makes tunneling exponentially more likely.',
  },
  {
    term: 'Evanescent Decay',
    plain: 'The rapid shrinking of a probability wave inside a classically forbidden barrier. If the wall is thin enough, the wave survives to reach the other side.',
    example: 'Seen as the magenta fading curve right inside the barrier wall.',
  },
  {
    term: 'Proton-Proton Fusion',
    plain: 'When two hydrogen nuclei (protons) tunnel past their electric repulsion and lock together, releasing huge amounts of clean stellar energy.',
    example: 'This exact reaction powers our Sun for billions of years.',
  },
  {
    term: 'Magnetic Containment',
    plain: 'Shaped magnetic fields that guide and trap electrically charged plasma so super-hot energy doesn’t damage chamber walls.',
    example: 'Used in experimental fusion reactors on Earth to keep plasma stable.',
  },
  {
    term: 'Scanning Tunneling Microscope (STM)',
    plain: 'A super-precise nano-sensor that measures electrons tunneling across an atom-sized gap to map individual atoms on a surface.',
    example: 'Lets scientists literally see and move single atoms on silicon wafers.',
  },
];

export const MODE_CONFIG: Record<
  LabMode,
  {
    name: string;
    shortBadge: string;
    outputLabel: string;
    thicknessUnit: string;
    thicknessScale: number;
    particleLabel: string;
    targetLabel: string;
    outputPerTunnel: number;
  }
> = {
  stellar: {
    name: 'Stellar Core Chamber',
    shortBadge: 'STELLAR CORE',
    outputLabel: 'Fusion',
    thicknessUnit: 'fm',
    thicknessScale: 5.0,
    particleLabel: 'Proton Wave',
    targetLabel: 'Fusion Core',
    outputPerTunnel: 8.5,
  },
  microchip: {
    name: 'Microchip & STM Lab',
    shortBadge: 'STM / CHIP LAB',
    outputLabel: 'STM Scan',
    thicknessUnit: 'nm',
    thicknessScale: 2.0,
    particleLabel: 'Electron Wave',
    targetLabel: 'STM Probe',
    outputPerTunnel: 7.5,
  },
};
