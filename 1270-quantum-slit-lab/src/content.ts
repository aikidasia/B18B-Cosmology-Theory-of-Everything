import type { EncyclopediaEntry, LabBadge, LabMission, WizardStep } from './types';

export const WIZARD_STEPS: WizardStep[] = [
  {
    id: 'step_emit',
    title: '1. Fire a Single Quantum Particle',
    body: 'This dark optics bench shoots one electron at a time through two microscopic slits. Tap "Fire 1" (or press Space) to fire a single electron and watch it land as one tiny, crisp dot on the phosphor screen.',
    hint: 'Action: Click "Fire 1" to launch an electron.',
    highlightSelector: '#btn-fire-one',
  },
  {
    id: 'step_pattern',
    title: '2. Watch Waves Build Dot by Dot',
    body: 'One dot looks random—but what happens after 100+ shots? Tap "Burst ×50" twice or toggle "Stream" to watch glowing emerald interference stripes appear on the screen and oscilloscope!',
    hint: 'Action: Reach 80+ shots on the screen.',
    highlightSelector: '#btn-fire-burst',
  },
  {
    id: 'step_optics',
    title: '3. Tune Slit Spacing & Wavelength',
    body: 'Just like water ripples, wave stripes depend on slit spacing and wavelength. Slide "Slit Spacing" or "Wavelength" to see how the emerald interference peaks shift in real time.',
    hint: 'Action: Adjust Slit Spacing, Slit Width, or Wavelength.',
    highlightSelector: '.group-optics',
  },
  {
    id: 'step_detector',
    title: '4. Flip the Which-Slit Detector',
    body: 'Now for the biggest mystery in quantum physics! Turn ON the "Which-Slit Detector" to peek at which slit each particle passes through. Watch the interference stripes vanish instantly into two simple bands!',
    hint: 'Action: Click the Which-Slit Detector toggle.',
    highlightSelector: '#btn-detector',
  },
  {
    id: 'step_missions',
    title: '5. Ready for Lab Missions!',
    body: 'Awesome work! Open "Missions" anytime to make predictions, test Photons and Atoms, and unlock all 6 Lab Badges and Quantum Encyclopedia entries.',
    hint: 'Tip: Click "Finish Tour" to explore freely.',
    highlightSelector: '#btn-missions',
  },
];

export const ENCYCLOPEDIA_ENTRIES: EncyclopediaEntry[] = [
  {
    id: 'duality',
    title: 'Wave-Particle Duality',
    shortDef: 'Tiny quantum objects travel like spread-out waves, yet land like tiny particles.',
    explanation:
      'Every electron, photon, or atom hits the detector screen at one single pinpoint spot—like a tiny marble. Yet when hundreds of them pass through two slits without being watched, their landing spots line up into bright and dark wave stripes! Even a single electron interferes with itself as a probability wave.',
    realWorld:
      'Real-World Tech: Electron microscopes use the wave nature of electrons to zoom in 1,000× closer than ordinary light microscopes, revealing individual viruses and atoms.',
    defaultUnlocked: true,
  },
  {
    id: 'interference',
    title: 'Interference Fringes',
    shortDef: 'Bright stripes where waves add together, and dark gaps where waves cancel out.',
    explanation:
      'When a quantum wave passes through both slits at once, two ripples spread out on the far side. Where two wave peaks meet (constructive interference), particles are very likely to land—forming a glowing emerald stripe. Where a peak meets a valley (destructive interference), the waves cancel and almost no particles land!',
    realWorld:
      'Real-World Tech: Laser interferometers (like LIGO) use light interference fringes to measure ripples in space-time smaller than the width of a proton.',
  },
  {
    id: 'collapse',
    title: 'Decoherence & Wave Collapse',
    shortDef: 'Measuring which slit a particle uses destroys the interference stripes.',
    explanation:
      'To find out which slit an electron passed through, the Which-Slit Detector has to bounce a tiny probe signal off it. That interaction tangles the electron with the detector (called decoherence), collapsing its spread-out wave into a single path. With no two-slit overlap left, the stripes disappear and only two simple bands remain!',
    realWorld:
      'Real-World Tech: Quantum computer engineers work hard to shield qubits from stray heat and vibrations so unwanted decoherence does not erase their quantum calculations.',
  },
  {
    id: 'wavelength',
    title: 'Wavelength & Fringe Spacing',
    shortDef: 'Longer wavelengths or closer slits spread the interference stripes farther apart.',
    explanation:
      'The spacing between glowing fringes depends on two simple rules: a longer wavelength stretches the stripes wider apart, while moving the two slits farther apart packs the stripes closer together. Narrowing each slit also widens the overall spread of the beam.',
    realWorld:
      'Real-World Tech: Microchip factories use ultra-short extreme ultraviolet (EUV) light wavelengths to etch billions of microscopic transistors onto computer chips.',
  },
  {
    id: 'debroglie',
    title: 'de Broglie Matter Waves',
    shortDef: 'Heavier or faster particles have shorter wavelengths than light, slow ones.',
    explanation:
      'In 1924, physicists discovered that even solid matter—like electrons and whole atoms—has a wavelength equal to Planck’s constant divided by momentum (mass × speed). Because atoms are thousands of times heavier than electrons, their waves are much shorter and produce tightly packed stripes!',
    realWorld:
      'Real-World Tech: Atom interferometers use ultracold clouds of atoms to build super-accurate navigation sensors and measure tiny changes in Earth’s gravity underground.',
  },
  {
    id: 'statistics',
    title: 'Quantum Probability & Convergence',
    shortDef: 'Individual shots are unpredictable, yet 1,000+ shots reveal an exact math curve.',
    explanation:
      'Quantum mechanics cannot predict the exact pixel where one single electron will hit. Instead, it predicts the exact probability wave curve. After just 10 shots the screen looks messy, but after 1,000 shots the real histogram locks right onto the smooth theoretical curve!',
    realWorld:
      'Real-World Tech: Quantum random number generators use single-photon detections to create truly unbreakable encryption keys for banking and cybersecurity.',
  },
];

export const LAB_BADGES: LabBadge[] = [
  {
    id: 'badge_wave',
    name: 'Wave Observer',
    icon: '🌊',
    description: 'Build a clear interference pattern with 150+ electrons (Detector OFF).',
    points: 150,
  },
  {
    id: 'badge_collapse',
    name: 'Quantum Collapser',
    icon: '👁️',
    description: 'Activate the Which-Slit Detector and record 120+ collapsed impacts.',
    points: 150,
  },
  {
    id: 'badge_photon',
    name: 'Photon Tuner',
    icon: '✨',
    description: 'Switch to Photons, adjust Wavelength or Slit Spacing, and fire 100+ shots.',
    points: 150,
  },
  {
    id: 'badge_atom',
    name: 'Matter-Wave Master',
    icon: '⚛️',
    description: 'Test heavy Atoms, tune Mass/Speed, and collect 100+ atom impacts.',
    points: 200,
  },
  {
    id: 'badge_thousand',
    name: '1,000-Shot Physicist',
    icon: '🔬',
    description: 'Accumulate 1,000+ particles on the phosphor screen in a single experiment.',
    points: 250,
  },
  {
    id: 'badge_scholar',
    name: 'Quantum Scholar',
    icon: '🎓',
    description: 'Unlock all 6 Quantum Encyclopedia entries.',
    points: 300,
  },
];

export const LAB_MISSIONS: LabMission[] = [
  {
    id: 'mission_wave',
    title: 'Mission 1: Single-Electron Interference',
    goalText: 'Make a prediction, then fire 150+ Electrons with the Which-Slit Detector OFF.',
    predictionQuestion: 'Predict: When 150 electrons pass through two slits one by one, what pattern will appear?',
    predictionOptions: [
      { id: 'two_bands', label: 'Two simple bands behind the slits', correct: false },
      { id: 'stripes', label: 'Multiple bright & dark wave stripes', correct: true },
    ],
    badgeId: 'badge_wave',
    encyclopediaIds: ['duality', 'interference'],
    points: 150,
  },
  {
    id: 'mission_collapse',
    title: 'Mission 2: The Observer Effect',
    goalText: 'Predict what happens when you watch the slits, then turn Detector ON and fire 120+ shots.',
    predictionQuestion: 'Predict: What happens to the pattern when the Which-Slit Detector is turned ON?',
    predictionOptions: [
      { id: 'vanish', label: 'Stripes vanish into two simple bands', correct: true },
      { id: 'brighter', label: 'Stripes get even brighter and sharper', correct: false },
    ],
    badgeId: 'badge_collapse',
    encyclopediaIds: ['collapse'],
    points: 150,
  },
  {
    id: 'mission_photon',
    title: 'Mission 3: Tuning Light Waves',
    goalText: 'Select Photons, adjust Slit Spacing or Wavelength, and fire 100+ photons with Detector OFF.',
    predictionQuestion: 'Predict: Increasing the Wavelength makes the interference stripes...',
    predictionOptions: [
      { id: 'wider', label: 'Spread wider apart', correct: true },
      { id: 'narrower', label: 'Squeeze closer together', correct: false },
    ],
    badgeId: 'badge_photon',
    encyclopediaIds: ['wavelength'],
    points: 150,
  },
  {
    id: 'mission_atom',
    title: 'Mission 4: Heavy Atom Matter Waves',
    goalText: 'Select Atoms, adjust the Mass/Speed slider, and record 100+ atom impacts.',
    predictionQuestion: 'Predict: Compared to light electrons, heavier atoms have...',
    predictionOptions: [
      { id: 'shorter', label: 'Shorter wavelengths & tighter stripes', correct: true },
      { id: 'longer', label: 'Longer wavelengths & wider stripes', correct: false },
    ],
    badgeId: 'badge_atom',
    encyclopediaIds: ['debroglie'],
    points: 200,
  },
  {
    id: 'mission_thousand',
    title: 'Mission 5: 1,000-Shot Convergence',
    goalText: 'Use Stream or Burst ×50 to accumulate 1,000+ shots on the screen at once.',
    predictionQuestion: 'Predict: As you approach 1,000 shots, the jagged histogram will...',
    predictionOptions: [
      { id: 'match', label: 'Smooth out to match the wave curve', correct: true },
      { id: 'random', label: 'Stay completely random with no shape', correct: false },
    ],
    badgeId: 'badge_thousand',
    encyclopediaIds: ['statistics'],
    points: 250,
  },
];

export interface ConceptTrigger {
  id: string;
  entryId: string;
  title: string;
  body: string;
  realWorld: string;
}

export const CONCEPT_TRIGGERS: Record<string, ConceptTrigger> = {
  interference_seen: {
    id: 'interference_seen',
    entryId: 'interference',
    title: 'Interference Fringes Emerged!',
    body: 'Even though each particle landed as one tiny dot, together they formed glowing emerald stripes! Each particle traveled as a wave through both slits at once, adding up in bright zones and canceling out in dark gaps.',
    realWorld: 'Real-World Link: Scientists use this exact interference effect in LIGO to detect gravitational waves from colliding black holes.',
  },
  detector_activated: {
    id: 'detector_activated',
    entryId: 'collapse',
    title: 'Wave-Function Collapse (Decoherence)!',
    body: 'The amber Which-Slit Detector just measured which slit each particle goes through. Measuring forces the wave to collapse into a single path—so the interference stripes vanish immediately, leaving only two simple bands!',
    realWorld: 'Real-World Link: Preventing unwanted decoherence is the #1 engineering challenge in building quantum computers.',
  },
  optics_tuned: {
    id: 'optics_tuned',
    entryId: 'wavelength',
    title: 'Wavelength & Slit Geometry',
    body: 'Changing slit spacing or wavelength shifts where wave peaks overlap! Longer wavelengths spread the stripes farther apart, while wider slit spacing packs them closer together.',
    realWorld: 'Real-World Link: Chipmakers use ultra-short wavelengths of light to print microscopic circuits inside phones and laptops.',
  },
  atom_selected: {
    id: 'atom_selected',
    entryId: 'debroglie',
    title: 'de Broglie Matter Waves',
    body: 'Whole atoms behave like waves too! Because atoms have much more mass than electrons, their de Broglie wavelength is shorter—creating tighter, finer interference stripes. Try speeding them up with the Mass/Speed slider!',
    realWorld: 'Real-World Link: Atom interferometers help submarines and spacecraft navigate with pinpoint precision without GPS.',
  },
};
