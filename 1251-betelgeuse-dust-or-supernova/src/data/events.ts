import type { BadgeDef, ObservationNight, TutorialStep } from '../types';

export const OBSERVATION_NIGHTS: ObservationNight[] = [
  {
    id: 1,
    dateLabel: 'NOV 2019 • NIGHT 1',
    title: 'The Southern Plume',
    brief:
      'A huge bright bubble just burst on Betelgeuse\'s southern face, and visible light is plunging. Match the waveforms to diagnose what is happening!',
    diagnosis: 'dust_ejection',
    target: {
      pulsationFreq: 1.15,
      dustOpacity: 62,
      irToVisRatio: 1.95,
    },
    visibleLevel: 0.48,
    infraredLevel: 0.94,
    pulsationAmp: 0.08,
    instability: 0.02,
    hasRogueClump: false,
    clumpIsPrimary: false,
    eruptionStrength: 0.85,
    neutrinoSpike: false,
    concept: {
      id: 'convection_dust',
      kicker: 'CONCEPT 1 • SURFACE CONVECTION & DUST',
      title: 'Giant Boiling Bubbles & Dust Veils',
      body:
        'Betelgeuse is a Red Supergiant so big that if it sat where our Sun is, it would swallow Jupiter! Its surface boils with giant convection cells—hot plasma bubbles wider than Earth\'s entire orbit. When a huge bubble erupts and cools in space, it condenses into a dark dust cloud that blocks visible starlight.',
      realWorld:
        '<strong>Real-World Clue:</strong> Dust blocks short-wavelength <strong>Visible Light</strong> (gold trace), but long-wavelength <strong>Infrared Light</strong> (cyan trace) passes right through the dust! Try clicking the <strong>Infrared (IR)</strong> camera button to peek through the veil.',
    },
    correctExplanation:
      'Spot on! Betelgeuse\'s southern convection cell ejected a cooling cloud of silicate dust. Visible light plunged while Infrared stayed steady—proving the star itself was healthy behind the veil.',
    wrongExplanation:
      'Not quite! Look closely at the Cyan Infrared curve—it stayed high and steady even while Visible light dropped. That high IR-to-Visible ratio is the classic fingerprint of a local Giant Dust Ejection.',
    scienceTakeaway:
      '<strong>Great Dimming Discovery:</strong> In 2020, astronomers using the Very Large Telescope (VLT) photographed this exact darkened southern hemisphere and confirmed dust—not an explosion!',
  },
  {
    id: 2,
    dateLabel: 'DEC 2019 • NIGHT 2',
    title: 'The Drifting Shadow',
    brief:
      'Alert! A sudden dark shadow is crossing the star with no surface eruption. Watch the new Transit Drift sensor and check if this is a false alarm!',
    diagnosis: 'rogue_clump',
    target: {
      pulsationFreq: 1.0,
      dustOpacity: 44,
      irToVisRatio: 1.25,
    },
    visibleLevel: 0.62,
    infraredLevel: 0.78,
    pulsationAmp: 0.06,
    instability: 0.03,
    hasRogueClump: true,
    clumpIsPrimary: true,
    eruptionStrength: 0.15,
    neutrinoSpike: false,
    unlockedTool: 'drift',
    concept: {
      id: 'rogue_clumps',
      kicker: 'CONCEPT 2 • INTERSTELLAR FALSE ALARMS',
      title: 'Rogue Interstellar Dust Clumps',
      body:
        'Space between stars isn\'t completely empty—tiny drifting clouds of interstellar dust float across our line of sight. When a cold, dense foreground clump sweeps in front of Betelgeuse, it briefly dims BOTH visible and infrared light slightly, mimicking a sudden drop!',
      realWorld:
        '<strong>New Tool Unlocked — Transit Drift Tracker:</strong> Watch the bottom telemetry bar and the star viewport. A rogue clump drifts steadily across the disk with no boiling eruption on the star\'s surface.',
    },
    correctExplanation:
      'Great catch! You avoided a false alarm. The Transit Drift Tracker confirmed a foreground Rogue Interstellar Dust Clump sweeping across our view—not an eruption or core collapse.',
    wrongExplanation:
      'Watch out for false alarms! Notice there was no big convective eruption and the Transit Drift Tracker flagged a dark foreground clump sliding across Betelgeuse\'s face.',
    scienceTakeaway:
      '<strong>Astronomer\'s Workflow:</strong> Real observatories always cross-check foreground interstellar dust maps before issuing a supernova alert to the global astronomy network.',
  },
  {
    id: 3,
    dateLabel: 'JAN 2020 • NIGHT 3',
    title: 'Deep Pulsation & Thermal Veil',
    brief:
      'Betelgeuse\'s 400-day breathing cycle is hitting its natural low point at the exact same time a thick equatorial dust veil forms.',
    diagnosis: 'dust_ejection',
    target: {
      pulsationFreq: 2.15,
      dustOpacity: 78,
      irToVisRatio: 2.25,
    },
    visibleLevel: 0.36,
    infraredLevel: 1.02,
    pulsationAmp: 0.16,
    instability: 0.02,
    hasRogueClump: false,
    clumpIsPrimary: false,
    eruptionStrength: 0.92,
    neutrinoSpike: false,
    concept: {
      id: 'radial_pulsation',
      kicker: 'CONCEPT 3 • RADIAL PULSATION CYCLES',
      title: 'A Breathing Red Supergiant',
      body:
        'Red supergiants naturally expand and shrink in rhythmic waves called Radial Pulsations (Betelgeuse has a ~400-day heartbeat). When a pulsation minimum lines up with a thick dust ejection, the star looks doubly dim in visible light—yet the warm dust actually glows brightly in Infrared!',
      realWorld:
        '<strong>Reading the Wave:</strong> Notice the faster, taller wave rhythm on the oscilloscope. Match the <strong>Pulsation Frequency</strong> slider first, then dial up <strong>Dust Veil Opacity</strong> and <strong>IR-to-Visible Ratio</strong>.',
    },
    correctExplanation:
      'Excellent photometry! The strong rhythmic wave came from Betelgeuse\'s radial pulsation minimum combining with a fresh Giant Dust Ejection—and the glowing IR curve confirmed warm dust!',
    wrongExplanation:
      'Look at the glowing cyan Infrared trace—it stayed above 100% while Visible light dropped deeply in a smooth rhythmic wave. That means warm dust + normal radial pulsation, not a collapse or rogue clump.',
    scienceTakeaway:
      '<strong>Double Dip:</strong> In early 2020, Betelgeuse\'s normal 400-day pulsation dip overlapped with its dust cloud, making the Great Dimming look twice as dramatic to backyard stargazers!',
  },
  {
    id: 4,
    dateLabel: 'SIMULATION DRILL • NIGHT 4',
    title: 'Deep-Core Instability Alert',
    brief:
      'Emergency observatory drill! Both Visible and Infrared light are crashing erratically while the new Neutrino Detector is surging.',
    diagnosis: 'core_collapse',
    target: {
      pulsationFreq: 2.65,
      dustOpacity: 85,
      irToVisRatio: 0.55,
    },
    visibleLevel: 0.38,
    infraredLevel: 0.34,
    pulsationAmp: 0.18,
    instability: 0.24,
    hasRogueClump: false,
    clumpIsPrimary: false,
    eruptionStrength: 0.6,
    neutrinoSpike: true,
    unlockedTool: 'neutrino',
    concept: {
      id: 'core_collapse',
      kicker: 'CONCEPT 4 • TRUE SUPERNOVA PRECURSORS',
      title: 'How Astronomers Spot a Real Supernova',
      body:
        'When a massive star truly runs out of fuel, its iron core collapses in less than a second! Hours before the explosion tears the star apart, a massive burst of ghost-like particles called Neutrinos blasts out of the core, and BOTH Visible and Infrared curves turn erratic and plummet together.',
      realWorld:
        '<strong>New Tool Unlocked — Neutrino Flux Detector:</strong> Real-world networks like SNEWS (SuperNova Early Warning System) watch for sudden neutrino spikes paired with collapsing light curves.',
    },
    correctExplanation:
      'Red Alert verified! Both Visible and Infrared curves destabilized together (low IR-to-Visible ratio) alongside a massive Neutrino spike—a textbook Core-Collapse Precursor!',
    wrongExplanation:
      'Check the Neutrino Detector and the Cyan IR trace! Unlike dust events where Infrared stays bright, here BOTH curves crashed erratically with a huge Neutrino spike—meaning a true Core-Collapse Precursor.',
    scienceTakeaway:
      '<strong>When Will Betelgeuse Actually Explode?</strong> Scientists estimate Betelgeuse still has tens of thousands of years of fuel left—but when it does go supernova, SNEWS neutrino detectors will warn us hours in advance!',
  },
  {
    id: 5,
    dateLabel: 'FEB 2020 • NIGHT 5 (CLIMAX)',
    title: 'The Historic 60% Minimum',
    brief:
      'Betelgeuse hits its lowest brightness in recorded history—AND a rogue interstellar clump briefly sweeps past, trying to trick your sensors! Stay sharp.',
    diagnosis: 'dust_ejection',
    target: {
      pulsationFreq: 1.65,
      dustOpacity: 92,
      irToVisRatio: 2.4,
    },
    visibleLevel: 0.32,
    infraredLevel: 0.98,
    pulsationAmp: 0.12,
    instability: 0.03,
    hasRogueClump: true,
    clumpIsPrimary: false,
    eruptionStrength: 1.0,
    neutrinoSpike: false,
    concept: {
      id: 'mixed_interference',
      kicker: 'FINAL OBSERVATION • FILTERING INTERFERENCE',
      title: 'Separating Signal from Noise',
      body:
        'During Betelgeuse\'s historic 60% dimming minimum, real astronomers have to separate the main cause from brief passing noise. A small rogue dust clump will periodically sweep across the star, briefly dipping the IR trace—watch the steady baseline between transits and check the Neutrino sensor!',
      realWorld:
        '<strong>Pro Tip:</strong> Even when a rogue clump briefly passes by, check whether Neutrinos are normal and whether the Infrared baseline snaps right back to ~98% while Visible stays deeply dimmed.',
    },
    correctExplanation:
      'Masterful astronomy! You saw right through the brief rogue clump interference, verified normal Neutrinos, and confirmed the historic 60% minimum was our 3rd Giant Dust Ejection!',
    wrongExplanation:
      'That passing rogue clump was a sneaky distraction! Between its brief transits, Infrared snapped right back to ~98% with normal Neutrinos and a massive surface dust veil—confirming a Giant Dust Ejection.',
    scienceTakeaway:
      '<strong>Case Closed:</strong> By April 2020, the giant dust cloud dispersed into space and Betelgeuse bounced back to its normal brightness—giving humanity a front-row seat to how supergiants seed the galaxy with stardust!',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Welcome to the Betelgeuse Observatory!',
    body:
      'In 2019–2020, the red supergiant Betelgeuse suddenly dimmed by 60%. Your mission: decode 5 nights of telescope data and separate 3 Giant Dust Ejections from false alarms and supernova warnings.',
    tip: 'Click Next to tour your instruments.',
    highlightId: null,
  },
  {
    title: '1. Watch the Boiling Red Supergiant',
    body:
      'On the left is Betelgeuse. Those glowing blobs are Earth-orbit-sized convection bubbles! You can click the Visible (V) / Infrared (IR) toggle at the top-right of the star to peek straight through dark dust clouds.',
    tip: 'Tip: Dust hides Visible light, but Infrared shines right through!',
    highlightId: 'star-stage',
  },
  {
    title: '2. Read the Optics Wave Oscilloscope',
    body:
      'The Gold trace shows Visible Light and the Cyan trace shows Infrared Light. When dust blocks the star, Gold plunges while Cyan stays high. When a star\'s core collapses, BOTH traces crash wildly together.',
    tip: 'Watch how the dashed white line moves as you tune your model.',
    highlightId: 'card-scope',
  },
  {
    title: '3. Tune Sliders & Submit Diagnosis',
    body:
      'Slide Pulsation Frequency, Dust Veil Opacity, and IR-to-Visible Ratio until the dashed model matches the live wave (82%+ Signal Lock). Then click your Event Diagnosis below to earn Precision Badges!',
    tip: 'You are ready to begin Night 1!',
    highlightId: 'card-sliders',
  },
];

export const BADGE_DEFS: BadgeDef[] = [
  {
    id: 'dust_detective',
    icon: '🌫️',
    name: 'Dust Detective',
    desc: 'Correctly identified all 3 Giant Dust Ejection events without a false alarm.',
  },
  {
    id: 'photometry_ace',
    icon: '📡',
    name: 'Photometry Ace',
    desc: 'Achieved 92%+ average oscilloscope Signal Lock across all nights.',
  },
  {
    id: 'clump_spotter',
    icon: '🛰️',
    name: 'Clump Spotter',
    desc: 'Accurately decoded both Rogue Interstellar Dust Clump encounters.',
  },
  {
    id: 'supergiant_specialist',
    icon: '🌟',
    name: 'Supergiant Specialist',
    desc: 'Completed all 5 observation nights with 100% diagnosis accuracy.',
  },
];

export const TOOLTIPS: Record<string, { title: string; body: string }> = {
  view_visible: {
    title: 'Visible Light Camera (V-Band)',
    body: 'Shows what human eyes and optical telescopes see. Dark silicate dust clouds easily block visible starlight.',
  },
  view_ir: {
    title: 'Infrared Camera (K-Band)',
    body: 'Detects longer heat wavelengths that pass right through dust—revealing the glowing supergiant behind the cloud!',
  },
  visible_light: {
    title: 'Visible Brightness (%)',
    body: 'Percentage of Betelgeuse\'s normal visible-light brightness. Dropped to ~40% during the Great Dimming.',
  },
  infrared_light: {
    title: 'Infrared Brightness (%)',
    body: 'Long-wavelength heat light. Stays near 95–105% during dust ejections, but drops sharply in a core collapse.',
  },
  transit_drift: {
    title: 'Transit Drift Tracker',
    body: 'Detects foreground interstellar dust clouds drifting across our line of sight between Earth and Betelgeuse.',
  },
  neutrino_flux: {
    title: 'Neutrino Flux Detector',
    body: 'Tracks ghost-like particles from the star\'s core. A huge spike warns of an imminent core-collapse supernova!',
  },
  oscilloscope: {
    title: 'Dual-Trace Optics Oscilloscope',
    body: 'Plots live Visible (gold) and Infrared (cyan) light waves over time. Match the dashed model curves to lock the signal.',
  },
  slider_freq: {
    title: 'Pulsation Frequency (Hz)',
    body: 'Matches how fast the light wave oscillates due to the supergiant\'s radial expansion and contraction.',
  },
  slider_opacity: {
    title: 'Dust Veil Opacity (%)',
    body: 'Matches how deeply the Visible Light wave drops below normal brightness.',
  },
  slider_ir: {
    title: 'IR-to-Visible Ratio',
    body: 'Compares Infrared height to Visible height. High ratio (>1.6×) = dust blocking visible light; low ratio (<0.9×) = both dropping together!',
  },
  diagnosis: {
    title: 'Event Classification',
    body: 'Once Signal Lock reaches 82%, choose whether the dimming is a Giant Dust Ejection, a Rogue Dust Clump false alarm, or a Core-Collapse Precursor.',
  },
};

export const GLOSSARY_ENTRIES: Array<{ term: string; definition: string }> = [
  {
    term: 'Red Supergiant',
    definition:
      'An enormous, aging star near the end of its life. Betelgeuse is ~700 times wider than our Sun and glows cool crimson-orange.',
  },
  {
    term: 'Convection Cells',
    definition:
      'Giant boiling bubbles of hot plasma rising from inside a star, cooling at the surface, and sinking back down. On Betelgeuse, one bubble can be as wide as Earth\'s orbit!',
  },
  {
    term: 'Visible vs. Infrared Light',
    definition:
      'Visible light has shorter waves that scatter off tiny dust grains. Infrared light has longer waves that slip right through dust clouds.',
  },
  {
    term: 'Radial Pulsation',
    definition:
      'The rhythmic breathing of a giant star as its outer layers slowly expand and contract over hundreds of days, changing its brightness.',
  },
  {
    term: 'Rogue Interstellar Dust Clump',
    definition:
      'A drifting patch of cold cosmic dust floating in space between Earth and a star, which can briefly dim starlight and cause false alarms.',
  },
  {
    term: 'Core-Collapse Supernova & Neutrinos',
    definition:
      'When a massive star\'s core collapses under gravity, it blasts out a sudden flood of tiny particles called neutrinos hours before the star explodes.',
  },
];
