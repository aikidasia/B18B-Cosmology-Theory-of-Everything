import type { ConceptCard, GlossaryItem, MissionDef, TutorialStep } from './types';

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 0,
    title: 'Step 1 of 3 · Aim the Quasar Jet',
    instruction:
      'Drag the glowing amber jet arrow on the left—or slide the Viewing Angle control—to tilt the jet below 45° toward Earth.',
    hint: 'Smaller angle θ points the jet more directly toward Earth’s telescope.',
  },
  {
    id: 1,
    title: 'Step 2 of 3 · Launch a Plasma Blob',
    instruction:
      'Press LAUNCH BLOB (or Spacebar) to fire a 0.98c plasma knot and watch its circular light wavefronts expand at light speed (1.00c).',
    hint: 'Notice how the plasma blob NEVER overtakes its own light rings!',
  },
  {
    id: 2,
    title: 'Step 3 of 3 · Observe the Illusion',
    instruction:
      'Watch the wavefronts hit the Earth Telescope on the right. Because the blob chases its own light, later flashes arrive closely behind earlier ones—making sideways motion look faster than light!',
    hint: 'Click FINISH TUTORIAL to begin your first Observatory Research Mission.',
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 1,
    code: 'MISSION 01',
    title: 'Perpendicular Baseline',
    objective: 'Set angle θ between 82° and 90° at 0.98c, then launch a blob.',
    brief:
      'First, establish a control measurement! When a jet moves straight sideways across the sky (near 90°), light from every point travels nearly the same distance to Earth—so no superluminal illusion occurs.',
    requiredBeta: 0.98,
    targetAngleRange: [82, 90],
    unlockTool: 'skyPlane',
    unlockLabel: 'Sky-Plane Projection',
    rewardPoints: 150,
  },
  {
    id: 2,
    code: 'MISSION 02',
    title: 'Breaking the 2.5c Illusion',
    objective: 'Tilt the 0.98c jet to reach 2.5c–3.6c apparent speed, then launch.',
    brief:
      'Aim the jet closer to Earth so the plasma chases its own emitted light. Watch the wavefront rings bunch up on the right side!',
    requiredBeta: 0.98,
    targetApparentRange: [2.5, 3.6],
    unlockTool: 'wavefrontRuler',
    unlockLabel: 'VLBI Wavefront Ruler',
    rewardPoints: 250,
  },
  {
    id: 3,
    code: 'MISSION 03',
    title: 'The 5.0c Quasar Illusion',
    objective: 'Switch to 0.99c and tune θ to match 5.0c apparent speed (4.7c–5.3c).',
    brief:
      'Real radio observatories regularly clock quasar plasma blobs sliding sideways at 5× light speed! Switch to 0.99c and find the exact geometry that recreates a 5.0c measurement.',
    requiredBeta: 0.99,
    targetApparentRange: [4.7, 5.3],
    unlockTool: 'beamingMeter',
    unlockLabel: 'Relativistic Beaming Meter',
    rewardPoints: 350,
  },
  {
    id: 4,
    code: 'MISSION 04',
    title: 'Peak Geometry Angle',
    objective: 'At 0.98c, locate the peak apparent speed angle (10.5°–13.5°).',
    brief:
      'Pointing closer to Earth compresses time more, yet pointing straight at 0° leaves zero sideways motion! Find the sweet-spot angle where 0.98c peaks near 4.92c.',
    requiredBeta: 0.98,
    targetAngleRange: [10.5, 13.5],
    unlockLabel: 'Relativistic Analyst Rank',
    rewardPoints: 400,
  },
  {
    id: 5,
    code: 'MISSION 05',
    title: 'Speed Limit Verification',
    objective: 'Launch a 0.99c jet at 10°–12° (>6.5c apparent) and verify v < 1.00c.',
    brief:
      'Push the optical illusion to nearly 7× light speed! Observe the live light-cone rings to confirm the plasma blob stays strictly inside every photon ring it emits.',
    requiredBeta: 0.99,
    targetAngleRange: [10, 12],
    targetApparentRange: [6.4, 7.2],
    requireTrueSubluminalCheck: true,
    unlockLabel: 'Open Observatory Sandbox',
    rewardPoints: 500,
  },
];

export const CONCEPT_CARDS: Record<string, ConceptCard> = {
  superluminal: {
    id: 'superluminal',
    title: 'Apparent Superluminal Motion',
    tag: 'OPTICAL ILLUSION DISCOVERED',
    summary:
      'Your telescope just clocked the plasma blob moving faster than 1.00c across the sky—even though the blob itself never exceeded 0.98c–0.99c!',
    analogy:
      'Everyday analogy: If a friend sprints nearly straight toward you while clapping every 1 second, each clap starts closer to your ears, so the claps reach you much faster than once per second.',
    formulaLabel: 'Apparent Sky Speed Formula',
    formulaText: 'β_app = (β · sin θ) / (1 − β · cos θ)',
  },
  compression: {
    id: 'compression',
    title: 'Light-Travel Time Compression',
    tag: 'GEOMETRY MECHANISM',
    summary:
      'Because the blob moves almost as fast as the light it emits, it rides right behind its own earlier light rings. Later flashes have a much shorter trip to Earth, squishing the arrival time Δt_obs.',
    analogy:
      'Dividing normal sideways distance by a much smaller arrival time makes the calculated speed skyrocket—pure geometry, zero broken physics!',
    formulaLabel: 'Observed Time Interval',
    formulaText: 'Δt_obs = Δt_emit · (1 − β · cos θ)',
  },
  beaming: {
    id: 'beaming',
    title: 'Relativistic Beaming (Headlight Effect)',
    tag: 'ASTROPHYSICS WORKFLOW',
    summary:
      'When a plasma jet points nearly straight toward Earth, relativity concentrates its light into a bright forward beam—like a cosmic searchlight aimed right at our telescopes.',
    analogy:
      'That is why Earth’s observatories disproportionately spot jets aimed nearly at us, making superluminal illusions surprisingly common in quasar surveys!',
    formulaLabel: 'Doppler Brightness Boost',
    formulaText: 'Boost ∝ δ³,  where δ = 1 / [γ · (1 − β · cos θ)]',
  },
  peakAngle: {
    id: 'peakAngle',
    title: 'The Peak Apparent Speed Trade-Off',
    tag: 'TRIGONOMETRY INSIGHT',
    summary:
      'Two competing effects fight as θ shrinks: time compression (1 − β cos θ) gets stronger, but the sideways sky projection (sin θ) gets smaller. They peak at cos θ = β!',
    analogy:
      'For a 0.98c jet, arccos(0.98) ≈ 11.5°, producing a maximum apparent speed of ~4.92c. Tilt even closer to 0° and sideways motion drops back toward zero.',
    formulaLabel: 'Critical Peak Angle',
    formulaText: 'θ_peak = arccos(β)   →   β_app,max = β · γ',
  },
};

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    term: 'Quasar',
    plainDefinition:
      'An ultra-bright galactic core powered by a supermassive black hole feeding on swirling gas.',
    example:
      'Quasars can outshine entire galaxies of hundreds of billions of stars from across the universe.',
  },
  {
    term: 'Relativistic Jet',
    symbol: 'v ≈ 0.98c–0.99c',
    plainDefinition:
      'A narrow beam of glowing plasma shot outward from near a black hole at nearly the speed of light.',
    example:
      'Magnetic fields twist around the spinning black hole and fling plasma blobs outward like a cosmic slingshot.',
  },
  {
    term: 'Speed of Light',
    symbol: 'c',
    plainDefinition:
      'The universal speed limit: about 300,000 kilometers per second (186,000 miles per second).',
    example:
      'No matter or plasma blob can ever travel faster than 1.00c through space—notice every blob stays inside its own light circles.',
  },
  {
    term: 'Apparent Sky Speed',
    symbol: 'β_app',
    plainDefinition:
      'How fast a blob looks like it is sliding sideways across the sky when measured by an Earth telescope.',
    example:
      'At 0.99c and 16.2°, a blob appears to slide sideways at 5.0c even though its true speed is still 0.99c.',
  },
  {
    term: 'Light-Travel Time Compression',
    symbol: '1 − β cos θ',
    plainDefinition:
      'The shortening of the gap between light flashes because the moving emitter gets closer to Earth between each flash.',
    example:
      'If a blob emits two flashes 1 year apart while moving toward Earth, the second flash has a head start and may arrive only 1 month after the first!',
  },
  {
    term: 'Viewing Angle',
    symbol: 'θ',
    plainDefinition:
      'The angle between the direction the jet points and the straight line from the quasar to Earth.',
    example:
      '90° means straight across our view (no illusion); 10° means aimed almost straight at our telescope.',
  },
  {
    term: 'Relativistic Beaming',
    symbol: 'δ³',
    plainDefinition:
      'A relativistic "headlight effect" that makes fast-moving jets aimed toward us appear dramatically brighter.',
    example:
      'Even if two opposite jets are identical, the one pointing toward Earth can shine thousands of times brighter.',
  },
  {
    term: 'VLBI Radio Telescope',
    plainDefinition:
      'Very Long Baseline Interferometry: linking radio dishes across Earth to act like one giant planet-sized telescope.',
    example:
      'Astronomers use VLBI snapshots taken months apart to measure the apparent sideways motion of quasar plasma blobs.',
  },
];
