import type { ConceptId } from '../types';

export interface ConceptEntry {
  id: ConceptId;
  tabLabel: string;
  tag: string;
  title: string;
  body: string;
  glossaryTerm: string;
  glossaryDef: string;
  svgDiagram: string;
}

export const TUTORIAL_SEQUENCE: ConceptId[] = [
  'air_shower',
  'timing_pips',
  'energy_calc'
];

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  air_shower: {
    id: 'air_shower',
    tabLabel: 'Air-Showers',
    tag: 'TUTORIAL 1 / 3 • COSMIC RAYS',
    title: 'What Is a Cosmic Air-Shower?',
    body: 'High above the desert, a single invisible proton from deep space slams into an air molecule. The collision shatters into billions of secondary particles (mostly muons) that rain down like a branching neon tree—and create a brief flash of blue Cherenkov light.',
    glossaryTerm: 'Cherenkov Light',
    glossaryDef: 'A faint blue light flash made when charged particles zip through air or water faster than light travels through that medium—like a sonic boom made of light!',
    svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0a1632"/>
            <stop offset="100%" stop-color="#050b19"/>
          </linearGradient>
        </defs>
        <rect width="460" height="140" rx="8" fill="url(#g1)"/>
        <line x1="20" y1="115" x2="440" y2="115" stroke="#2c4a7a" stroke-width="2"/>
        <circle cx="155" cy="18" r="6" fill="#ffcf33"/>
        <text x="168" y="22" fill="#ffe58f" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">1 Primary Proton (from Space)</text>
        <line x1="155" y1="24" x2="210" y2="52" stroke="#ffcf33" stroke-width="2.5" stroke-dasharray="4 3"/>
        <circle cx="210" cy="52" r="16" fill="#00f5ff" fill-opacity="0.22"/>
        <circle cx="210" cy="52" r="5" fill="#ffffff"/>
        <path d="M210 52 L170 86 L145 114 M210 52 L205 88 L195 114 M210 52 L245 84 L268 114 M245 84 L232 114 M170 86 L178 114" stroke="#00f5ff" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <circle cx="145" cy="115" r="5" fill="#00f5ff"/>
        <circle cx="195" cy="115" r="5" fill="#00f5ff"/>
        <circle cx="232" cy="115" r="5" fill="#00f5ff"/>
        <circle cx="268" cy="115" r="5" fill="#00f5ff"/>
        <text x="275" y="60" fill="#7ffaff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">Cherenkov Flash</text>
        <text x="275" y="75" fill="#9ab3d4" font-size="10" font-family="ChakraPetch, sans-serif">&amp; Muon Cascade</text>
        <text x="305" y="130" fill="#9ab3d4" font-size="10" font-family="ChakraPetch, sans-serif">Desert Detector Array</text>
      </svg>
    `
  },
  timing_pips: {
    id: 'timing_pips',
    tabLabel: 'Timing Pips',
    tag: 'TUTORIAL 2 / 3 • DIRECTION',
    title: 'Follow the Nanosecond Timing Pips',
    body: 'A cosmic air-shower arrives like a tilted pancake sweeping across the desert. Stations closest to the incoming galaxy get hit FIRST (0 ns, bright white-cyan), and farther stations get hit LATER (+300 ns, deep blue). Drag across the array—or tap a Galaxy Jet on the outer ring—to point back toward the source!',
    glossaryTerm: 'Nanosecond (ns)',
    glossaryDef: 'One billionth of a second! Light travels only about 30 centimeters (1 foot) in a single nanosecond, letting scientists pinpoint the shower’s angle.',
    svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="140" rx="8" fill="#060e21"/>
        <circle cx="72" cy="36" r="14" fill="#9b6bff" fill-opacity="0.35" stroke="#00f5ff" stroke-width="1.5"/>
        <line x1="56" y1="52" x2="88" y2="20" stroke="#00f5ff" stroke-width="2"/>
        <text x="95" y="34" fill="#ffffff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">Active Galaxy Jet</text>
        <text x="95" y="48" fill="#7ffaff" font-size="10" font-family="ChakraPetch, sans-serif">Point Arrival Vector Here!</text>
        <line x1="290" y1="106" x2="96" y2="44" stroke="#00f5ff" stroke-width="3" stroke-dasharray="6 4"/>
        <polygon points="90,42 104,39 100,51" fill="#00f5ff"/>
        <circle cx="170" cy="88" r="11" fill="#ffffff" stroke="#00f5ff" stroke-width="3"/>
        <text x="150" y="116" fill="#ffffff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">0 ns (FIRST)</text>
        <circle cx="245" cy="96" r="10" fill="#00d2ff" stroke="#00f5ff" stroke-width="2"/>
        <text x="228" y="122" fill="#7ffaff" font-size="11" font-family="ChakraPetch, sans-serif">+180 ns</text>
        <circle cx="320" cy="104" r="9" fill="#2563eb" stroke="#60a5fa" stroke-width="2"/>
        <text x="296" y="128" fill="#9ab3d4" font-size="11" font-family="ChakraPetch, sans-serif">+380 ns (LAST)</text>
      </svg>
    `
  },
  energy_calc: {
    id: 'energy_calc',
    tabLabel: 'Energy Gauge',
    tag: 'TUTORIAL 3 / 3 • ENERGY CALCULATOR',
    title: 'Estimate Primary Proton Energy',
    body: 'Check the bottom console clues: more triggered stations, a wider cascade spread (in km), and a brighter Cherenkov flash all mean a more energetic cosmic ray! Tune the Energy Slider to match the clues, watch the gauge spike, and press TRACE SOURCE.',
    glossaryTerm: 'Electron-Volt (eV)',
    glossaryDef: 'A tiny unit physicists use for subatomic energy. At 10²⁰ eV, one microscopic proton carries as much kinetic punch as a 100 km/h pitched baseball!',
    svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="140" rx="8" fill="#060e21"/>
        <rect x="26" y="84" width="76" height="32" rx="5" fill="#00d9ff" fill-opacity="0.25" stroke="#00d9ff"/>
        <text x="36" y="104" fill="#7ffaff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">10¹⁸ eV</text>
        <text x="28" y="75" fill="#9ab3d4" font-size="10" font-family="ChakraPetch, sans-serif">Small • 4–6 hits</text>

        <rect x="132" y="64" width="90" height="52" rx="5" fill="#8a5cff" fill-opacity="0.28" stroke="#9b6bff"/>
        <text x="148" y="94" fill="#e5d4ff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">10¹⁹ eV</text>
        <text x="134" y="55" fill="#9ab3d4" font-size="10" font-family="ChakraPetch, sans-serif">Medium • 7–11 hits</text>

        <rect x="254" y="34" width="176" height="82" rx="6" fill="#ffcf33" fill-opacity="0.22" stroke="#ffcf33" stroke-width="2"/>
        <text x="270" y="66" fill="#ffcf33" font-size="13" font-family="ChakraPetch, sans-serif" font-weight="700">3.2 × 10²⁰ eV ("OMG")</text>
        <text x="270" y="86" fill="#ffffff" font-size="11" font-family="ChakraPetch, sans-serif">Huge • 14+ hits • 95%+ Flash</text>
        <text x="270" y="104" fill="#ffe58f" font-size="10" font-family="ChakraPetch, sans-serif">= 100 km/h Baseball Punch!</text>
      </svg>
    `
  },
  noise_filter: {
    id: 'noise_filter',
    tabLabel: 'Noise Filter',
    tag: 'NEW SYSTEM • SHIFT 2',
    title: 'Filter Out Background Noise',
    body: 'Real desert detectors pick up stray random muons and distant desert lightning! These false hits glow jagged MAGENTA with wild timing (like -650 ns or +1200 ns) far from the main shower. Tap or click each magenta station to filter it out before tracing.',
    glossaryTerm: 'Signal-to-Noise Filtering',
    glossaryDef: 'Separating real cosmic-ray shower data (coherent timing across neighbors) from random background static so your trajectory stays accurate.',
    svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="140" rx="8" fill="#060e21"/>
        <circle cx="130" cy="70" r="42" fill="#00f5ff" fill-opacity="0.1" stroke="#00f5ff" stroke-dasharray="4 4"/>
        <circle cx="115" cy="62" r="8" fill="#00f5ff"/>
        <circle cx="142" cy="78" r="8" fill="#00d2ff"/>
        <text x="78" y="126" fill="#7ffaff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">Coherent Shower (KEEP)</text>
        <circle cx="335" cy="66" r="14" fill="#ff4fd8" fill-opacity="0.28" stroke="#ff4fd8" stroke-width="2.5"/>
        <line x1="325" y1="56" x2="345" y2="76" stroke="#ffffff" stroke-width="2.5"/>
        <line x1="345" y1="56" x2="325" y2="76" stroke="#ffffff" stroke-width="2.5"/>
        <text x="272" y="104" fill="#ff8ae6" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">Stray Noise (-720 ns)</text>
        <text x="282" y="122" fill="#ffffff" font-size="11" font-family="ChakraPetch, sans-serif">Tap to Purge!</text>
      </svg>
    `
  },
  sensor_drift: {
    id: 'sensor_drift',
    tabLabel: 'Clock Sync',
    tag: 'NEW SYSTEM • SHIFT 3',
    title: 'Calibrate Drifting Sensor Clocks',
    body: 'Cold desert nights make atomic timing electronics drift out of sync! Stations flashing AMBER with a DRIFT warning are reporting wrong nanosecond times. Tap or click every amber station to re-zero its clock before aiming your arrival vector.',
    glossaryTerm: 'Sensor Calibration',
    glossaryDef: 'Re-zeroing an instrument against a GPS atomic clock reference so every station across the kilometer-wide grid shares the exact same nanosecond time.',
    svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="140" rx="8" fill="#060e21"/>
        <circle cx="120" cy="68" r="22" fill="#ffb02e" fill-opacity="0.22" stroke="#ffb02e" stroke-width="3"/>
        <text x="103" y="72" fill="#ffd17a" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">DRIFT</text>
        <text x="72" y="114" fill="#ffb02e" font-size="11" font-family="ChakraPetch, sans-serif">Clock off by ±400 ns</text>
        <line x1="175" y1="68" x2="275" y2="68" stroke="#00f5ff" stroke-width="2.5" stroke-dasharray="5 4"/>
        <polygon points="282,68 270,62 270,74" fill="#00f5ff"/>
        <text x="188" y="56" fill="#7ffaff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">TAP TO RE-ZERO</text>
        <circle cx="335" cy="68" r="22" fill="#00f5ff" fill-opacity="0.22" stroke="#3dff9e" stroke-width="3"/>
        <text x="317" y="72" fill="#3dff9e" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">0.0 ns</text>
        <text x="292" y="114" fill="#3dff9e" font-size="11" font-family="ChakraPetch, sans-serif">Synced to GPS!</text>
      </svg>
    `
  },
  omg_particle: {
    id: 'omg_particle',
    tabLabel: 'OMG Particle',
    tag: 'EXTREME ALERT • SHIFT 5',
    title: 'The "Oh-My-God" Particle!',
    body: 'In 1991, a desert observatory in Utah detected a single subatomic proton moving at 99.9999999999999999999995% the speed of light—carrying 40 million times more energy than the Large Hadron Collider! Watch for an enormous cascade spanning the entire array.',
    glossaryTerm: '3.2 × 10²⁰ eV',
    glossaryDef: 'Equal to ~51 Joules packed into ONE proton—the kinetic energy of a 100 km/h baseball! Only the universe’s most extreme active galaxy jets can launch particles this fast.',
    svgDiagram: `
      <svg viewBox="0 0 460 140" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="140" rx="8" fill="#060e21"/>
        <circle cx="95" cy="70" r="26" fill="#ffcf33" fill-opacity="0.2" stroke="#ffcf33" stroke-width="2"/>
        <circle cx="95" cy="70" r="6" fill="#ffffff"/>
        <text x="58" y="118" fill="#ffe58f" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">1 Single Proton</text>
        <text x="215" y="76" fill="#00f5ff" font-size="22" font-family="ChakraPetch, sans-serif" font-weight="700">=</text>
        <circle cx="350" cy="70" r="24" fill="#eef7ff" stroke="#ff4fd8" stroke-width="2.5"/>
        <path d="M336 56 Q348 70 336 84 M364 56 Q352 70 364 84" stroke="#ff4fd8" stroke-width="2" fill="none"/>
        <text x="285" y="118" fill="#ffffff" font-size="11" font-family="ChakraPetch, sans-serif" font-weight="700">100 km/h Baseball Punch!</text>
      </svg>
    `
  }
};
