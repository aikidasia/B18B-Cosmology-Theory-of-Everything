import type { ConceptId } from '../types';

export interface TutorialStep {
  kicker: string;
  title: string;
  body: string;
  analogy: string;
  vocab: string[];
  primaryLabel: string;
}

export interface ConceptEntry {
  id: ConceptId;
  kicker: string;
  title: string;
  body: string;
  analogy: string;
  vocab: string[];
}

export interface MissionDef {
  id: number;
  title: string;
  desc: string;
  goalLabel: string;
  targetCount: number;
}

export function getTutorialSteps(isTouch: boolean): TutorialStep[] {
  const controlLine = isTouch
    ? 'Drag anywhere on the starfield to aim and fire your ion thrusters. Tap the buttons at the bottom to switch orbits or drop ballast.'
    : 'Use W/A/S/D or Arrow Keys to fire your ion thrusters. Press SPACE (or click the gold button) to drop ballast inside the Ergosphere.';

  return [
    {
      kicker: 'Onboarding • Step 1 of 3',
      title: 'Welcome, Relativistic Navigator!',
      body: 'Almost every real black hole in our universe spins near the speed of light. Unlike a simple stationary hole, a spinning Kerr black hole twists the fabric of spacetime itself around it!',
      analogy:
        'Think of it like a spinning blender submerged in thick honey: the golden grid lines show spacetime being swirled around the black hole.',
      vocab: ['Kerr Black Hole: A rotating black hole', 'Spacetime: The 4D fabric of space & time'],
      primaryLabel: 'Next: Controls',
    },
    {
      kicker: 'Onboarding • Step 2 of 3',
      title: 'Surfing & Steering Controls',
      body: `${controlLine} Use Co-Rot Orbit and Counter-Rot buttons anytime to compare orbiting WITH the spin versus AGAINST the spin.`,
      analogy:
        'Tip: Surfing WITH the spin (counter-clockwise) lets you skim much closer to the black hole safely!',
      vocab: ['Co-Rotating: Orbiting with the spin', 'Counter-Rotating: Orbiting against the spin'],
      primaryLabel: 'Next: Your Goal',
    },
    {
      kicker: 'Onboarding • Step 3 of 3',
      title: 'Harvest Black Hole Energy!',
      body: 'Complete 4 orbital missions: explore Frame Dragging, compare Co-Rotating vs. Counter-Rotating ISCOs, then dive into the glowing golden Ergosphere and drop ballast to trigger a Penrose Process slingshot!',
      analogy:
        'New astrophysics concepts will pop up automatically as you discover them, and you can review them anytime in the "? Guide" button.',
      vocab: ['ISCO: Closest safe circular orbit', 'Penrose Process: Stealing spin energy'],
      primaryLabel: 'Start Surfing!',
    },
  ];
}

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  frame_dragging: {
    id: 'frame_dragging',
    kicker: 'Relativity Concept • Frame Dragging',
    title: 'Spacetime Swirls Like Honey!',
    body: 'Because this Kerr black hole spins rapidly, its gravity drags the surrounding spacetime in the direction of its rotation. Watch the golden grid twist around the center—your spacecraft is gently swept along with that current!',
    analogy:
      'Think of it like spinning a marble inside a bowl of thick honey: the honey right next to the marble swirls fastest, pulling nearby crumbs along with it.',
    vocab: ['Frame Dragging (Lense-Thirring Effect)', 'Spin Parameter (a/M): 0 = still, ~1 = max spin'],
  },
  isco: {
    id: 'isco',
    kicker: 'Relativity Concept • ISCO',
    title: 'Co-Rotating vs. Counter-Rotating ISCO',
    body: 'ISCO stands for Innermost Stable Circular Orbit—the closest ring where a spacecraft can orbit stably without spiraling inward. Surfing WITH the spin (Co-Rotating, cyan ring) lets you orbit super close. Fighting AGAINST the spin (Counter-Rotating, orange dashed ring) pushes your safe limit way farther out!',
    analogy:
      'Think of it like running on a merry-go-round: running WITH the spin feels effortless, while running AGAINST it makes you lose your footing much sooner.',
    vocab: ['ISCO: Innermost Stable Circular Orbit', 'Prograde = Co-Rotating', 'Retrograde = Counter-Rotating'],
  },
  ergosphere: {
    id: 'ergosphere',
    kicker: 'Relativity Concept • The Ergosphere',
    title: 'Welcome to the Ergosphere!',
    body: 'You just crossed the glowing golden Ergosphere boundary! Inside this ellipsoid region, spacetime itself is dragged faster than light relative to distant stars. Nothing can stand still here—everything must surf with the spin—yet you can STILL escape!',
    analogy:
      'Think of it like a powerful whirlpool outer rim: you cannot swim backwards to stay in one spot, but you can ride the current and slingshot back out!',
    vocab: ['Ergosphere: From Greek "ergon" (work/energy)', 'Static Limit: Outer edge of the Ergosphere'],
  },
  penrose_process: {
    id: 'penrose_process',
    kicker: 'Relativity Concept • The Penrose Process',
    title: 'Stealing Spin Energy with Ballast!',
    body: 'Physicist Roger Penrose discovered a wild trick: if you drop a ballast pod backward inside the Ergosphere, it falls into a "negative energy" path into the black hole. Because total energy is conserved, YOUR spacecraft flies out with MORE energy than it started with!',
    analogy:
      'Think of it like pushing off a heavy backpack while skating on a moving conveyor belt: the backpack slows the black hole down a tiny bit, and you rocket away faster!',
    vocab: ['Penrose Process: Energy extraction from spin', 'Conservation of Energy: E_ship = E_start - E_ballast'],
  },
  event_horizon: {
    id: 'event_horizon',
    kicker: 'Relativity Concept • Event Horizon',
    title: 'Point of No Return!',
    body: 'Your spacecraft crossed the Event Horizon—the dark central boundary where escape velocity exceeds the speed of light. Not even a laser beam can climb back out! Let us reset your ship to a safe orbital altitude so you can try again.',
    analogy:
      'Think of it like going over the lip of a waterfall faster than your boat can ever paddle upstream.',
    vocab: ['Event Horizon (r+): One-way boundary', 'Escape Velocity > Speed of Light (c)'],
  },
};

export const MISSIONS: MissionDef[] = [
  {
    id: 0,
    title: 'Co-Rotating ISCO Surf',
    desc: 'Surf WITH the spin near the cyan Co-Rot ISCO ring and collect 2 golden telemetry buoys.',
    goalLabel: 'Buoys',
    targetCount: 2,
  },
  {
    id: 1,
    title: 'Counter-Rotating Instability',
    desc: 'Click "Counter-Rot", dip inside the dashed orange Counter-Rot ISCO to feel instability, then stabilize or switch back to Co-Rot!',
    goalLabel: 'Test',
    targetCount: 1,
  },
  {
    id: 2,
    title: 'Execute a Penrose Slingshot',
    desc: 'Dive inside the glowing golden Ergosphere, press DROP BALLAST (SPACE), and escape back to Safe Space with boosted energy!',
    goalLabel: 'Split',
    targetCount: 1,
  },
  {
    id: 3,
    title: 'Extreme Spin Harvester',
    desc: 'Set Spin (a/M) to 0.95+ using the slider and execute a deep Ergosphere Penrose Split to reach Energy E ≥ 1.22!',
    goalLabel: 'Peak E',
    targetCount: 1,
  },
];
