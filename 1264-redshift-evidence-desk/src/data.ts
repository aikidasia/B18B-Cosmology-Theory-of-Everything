import type {
  ConceptPopup,
  GalaxyCase,
  GlossaryTerm,
  PhysicsModel,
  TutorialStep,
} from './types';

export const PHYSICS_MODELS: PhysicsModel[] = [
  {
    id: 'standard',
    name: 'Standard Smooth Star Formation',
    shortName: 'Smooth Stars',
    unlockCaseIndex: 0,
    tagline: 'Steady, slow star birth (pre-JWST baseline)',
    plainExplanation:
      'Assumes early galaxies made stars at a calm, steady pace with normal cosmic dust. Often predicts galaxies should look dimmer than JWST sees.',
    color: '#94A3B8',
    badge: 'BASELINE',
  },
  {
    id: 'bursty',
    name: 'Bursty Star Formation',
    shortName: 'Bursty Starburst',
    unlockCaseIndex: 0,
    tagline: 'Short, bright flashes of intense star birth',
    plainExplanation:
      'Early galaxies flickered like cosmic fireworks—brief, intense bursts of new stars made them temporarily look 3× to 5× brighter than average!',
    color: '#F59E0B',
    badge: 'STARS',
    conceptId: 'bursty_sf',
  },
  {
    id: 'agn',
    name: 'Early Feeding Black Hole (AGN)',
    shortName: 'Feeding Black Hole',
    unlockCaseIndex: 1,
    tagline: 'Superheated gas spiraling into a growing black hole',
    plainExplanation:
      'A hungry central black hole heats surrounding gas to extreme speeds, adding a blazing core glow and sharp, broad emission-line spikes.',
    color: '#F43F5E',
    badge: 'BLACK HOLE',
    conceptId: 'agn_bh',
  },
  {
    id: 'dust_free',
    name: 'Dust-Free Clarity',
    shortName: 'Dust-Free Clarity',
    unlockCaseIndex: 2,
    tagline: 'Radiation clears out cosmic fog so UV light escapes',
    plainExplanation:
      'Young galaxies had little cosmic dust—or blew it outward with radiation—so nearly all their blue and ultraviolet starlight reaches JWST unblocked.',
    color: '#22D3EE',
    badge: 'CLARITY',
    conceptId: 'dust_free',
  },
  {
    id: 'top_heavy',
    name: 'Top-Heavy Giant Stars (IMF)',
    shortName: 'Giant Stars (IMF)',
    unlockCaseIndex: 3,
    tagline: 'Pristine early gas builds more massive, ultra-bright stars',
    plainExplanation:
      'Gas in the early universe lacked heavy elements, so collapsing clouds formed extra giant blue stars that shine way brighter per kilogram of gas.',
    color: '#A855F7',
    badge: 'GIANT STARS',
    conceptId: 'top_heavy_imf',
  },
];

export const GALAXY_CASES: GalaxyCase[] = [
  {
    id: 'jades-z11',
    index: 0,
    code: 'CASE 01 // JADES-GS-z11-0',
    title: 'JADES-GS-z11-0 — The "Impossible" Red Dot',
    subtitle: '390 million years after the Big Bang',
    thumbnail: 'assets/bg_case_jades.png',
    cosmicAgeMyr: 390,
    trueRedshift: 11.6,
    redshiftTolerance: 0.45,
    redshiftMin: 2.0,
    redshiftMax: 16.0,
    initialSliderZ: 6.0,
    clickbaitHeadline:
      '"IMPOSSIBLE RED DOT BREAKS THE BIG BANG! Galaxy Too Bright, Too Early!"',
    jwstObservation:
      'JWST spotted a tiny glowing red dot when the universe was only 3% of its current age. Its ultraviolet brightness is ~3× higher than steady pre-JWST models expected—yet its spectrum shows a crisp Lyman Break confirming z = 11.6.',
    requiredModels: ['bursty'],
    baseFlux: 1.0,
    uvSlope: -1.8,
    dustFactor: 0.3,
    newConceptIds: [],
    verdictOptions: [
      {
        id: 'clickbait',
        label: 'The Big Bang never happened — galaxies cannot form in 390 million years.',
        tag: 'CLICKBAIT',
        isCorrect: false,
        feedback:
          'Hold on! Bright light does not require impossible galaxy mass. Remember how Bursty Star Formation matched the JWST spectrum without breaking cosmology!',
      },
      {
        id: 'refinement',
        label: 'Refinement: Young galaxies grew in bright, flickering "bursts" of star birth, temporarily boosting their glow!',
        tag: 'REFINEMENT',
        isCorrect: true,
        feedback:
          'Case solved! We are catching JADES-GS-z11-0 right during a bright starburst flash—a thrilling refinement to early-galaxy physics, not a broken Big Bang.',
      },
      {
        id: 'impostor',
        label: 'It is just a nearby dusty red star inside the Milky Way.',
        tag: 'MISIDENTIFIED',
        isCorrect: false,
        feedback:
          'Check your spectrograph! The sharp Lyman Break at 1.53 μm proved this light traveled from redshift z = 11.6—over 13.4 billion years ago.',
      },
    ],
    takeaway:
      'Bursty star formation acts like a cosmic camera flash: galaxies look extra bright during brief star-birth surges, so telescopes spot them first!',
  },
  {
    id: 'ceers-1019',
    index: 1,
    code: 'CASE 02 // CEERS-1019',
    title: 'CEERS-1019 — The Hidden Hungry Black Hole',
    subtitle: '570 million years after the Big Bang',
    thumbnail: 'assets/bg_case_ceers.png',
    cosmicAgeMyr: 570,
    trueRedshift: 8.7,
    redshiftTolerance: 0.45,
    redshiftMin: 2.0,
    redshiftMax: 16.0,
    initialSliderZ: 13.0,
    clickbaitHeadline:
      '"MONSTER SUPER-GALAXY PACKS IMPOSSIBLE BILLIONS OF STARS IN ONE TINY DOT!"',
    jwstObservation:
      'This compact galaxy glows fiercely from its tiny core. Look closely at the JWST spectrum around 1.85 μm: there is a towering, broad emission spike of fast-moving glowing gas that ordinary stars alone cannot produce.',
    requiredModels: ['agn'],
    baseFlux: 0.85,
    uvSlope: -1.5,
    dustFactor: 0.35,
    agnFeature: {
      restWavelengthUm: 0.1909, // C III] / broad UV line shifted to ~1.85 μm at z=8.7
      strength: 2.35,
      widthUm: 0.085,
      label: 'Broad AGN Line',
    },
    newConceptIds: ['agn_bh'],
    verdictOptions: [
      {
        id: 'clickbait',
        label: 'It contains ten times more stars than gravity could ever assemble that fast.',
        tag: 'CLICKBAIT',
        isCorrect: false,
        feedback:
          'Not so fast! If you assume all the light comes from stars, you overestimate its mass. Notice that huge broad emission spike in the spectrum!',
      },
      {
        id: 'refinement',
        label: 'Refinement: A feeding central black hole (AGN) powers the blazing core and broad emission spike!',
        tag: 'REFINEMENT',
        isCorrect: true,
        feedback:
          'Spot on! CEERS-1019 hosts one of the earliest confirmed active supermassive black holes. Much of the "too bright" glow comes from superheated gas swirling into the black hole.',
      },
      {
        id: 'impostor',
        label: 'The spectrum is flat noise with no real redshift break.',
        tag: 'MISIDENTIFIED',
        isCorrect: false,
        feedback:
          'Look at 1.18 μm—the sharp Lyman Break clearly confirms CEERS-1019 sits at z = 8.7.',
      },
    ],
    takeaway:
      'Some "Little Red Dots" look extra bright because a growing central black hole—not an impossible mountain of stars—is lighting up the core.',
  },
  {
    id: 'gn-z11',
    index: 2,
    code: 'CASE 03 // GN-z11',
    title: 'GN-z11 — Dust-Free Clarity',
    subtitle: '430 million years after the Big Bang',
    thumbnail: 'assets/bg_case_gnz11.png',
    cosmicAgeMyr: 430,
    trueRedshift: 10.6,
    redshiftTolerance: 0.45,
    redshiftMin: 2.0,
    redshiftMax: 16.0,
    initialSliderZ: 4.5,
    clickbaitHeadline:
      '"ANCIENT GALAXY SHINES TOO BRIGHT IN ULTRAVIOLET — COSMOLOGY IN CRISIS!"',
    jwstObservation:
      'GN-z11 is remarkably crisp and luminous in ultraviolet light at z = 10.6. Notice how steeply the spectrum rises right after the Lyman Break at 1.41 μm—almost zero cosmic dust is dimming its blue starlight!',
    requiredModels: ['dust_free'],
    baseFlux: 0.95,
    uvSlope: -2.4,
    dustFactor: 0.0,
    newConceptIds: ['dust_free'],
    verdictOptions: [
      {
        id: 'clickbait',
        label: 'The universe must be twice as old as astronomers thought.',
        tag: 'CLICKBAIT',
        isCorrect: false,
        feedback:
          'No need to rewrite the age of the universe! Look at how clean and steep the UV slope is—something missing (cosmic dust!) explains the extra clarity.',
      },
      {
        id: 'impostor',
        label: 'A nearby comet passed in front of the telescope mirror.',
        tag: 'MISIDENTIFIED',
        isCorrect: false,
        feedback:
          'A comet would move across the sky and lack a z = 10.6 Lyman Break at 1.41 μm.',
      },
      {
        id: 'refinement',
        label: 'Refinement: Intense radiation cleared away cosmic dust, letting ultraviolet starlight shine cleanly to JWST!',
        tag: 'REFINEMENT',
        isCorrect: true,
        feedback:
          'Excellent detective work! Without thick "cosmic fog" absorbing UV light, GN-z11 naturally looks much brighter than dusty galaxies closer to us.',
      },
    ],
    takeaway:
      'Dust-free clarity acts like wiping fog off a window: early galaxies with little dust let far more ultraviolet starlight escape into space.',
  },
  {
    id: 'glass-z12',
    index: 3,
    code: 'CASE 04 // GLASS-z12 (GHZ2)',
    title: 'GLASS-z12 — Bursty Starburst & Giant Stars',
    subtitle: '350 million years after the Big Bang',
    thumbnail: 'assets/bg_case_glass.png',
    cosmicAgeMyr: 350,
    trueRedshift: 12.3,
    redshiftTolerance: 0.45,
    redshiftMin: 2.0,
    redshiftMax: 16.0,
    initialSliderZ: 7.5,
    clickbaitHeadline:
      '"COSMIC TITAN AT 350 MILLION YEARS DEFIES LAWS OF GRAVITY!"',
    jwstObservation:
      'At z = 12.3, GLASS-z12 blazes even brighter than a single starburst can explain alone! Its pristine early hydrogen gas built extra massive, ultra-hot blue stars. Try combining TWO models in your workbench.',
    requiredModels: ['bursty', 'top_heavy'],
    baseFlux: 1.05,
    uvSlope: -2.1,
    dustFactor: 0.25,
    newConceptIds: ['top_heavy_imf'],
    verdictOptions: [
      {
        id: 'refinement',
        label: 'Refinement: Bursty star formation PLUS extra-massive early giant stars (Top-Heavy IMF) explain the intense UV glow!',
        tag: 'REFINEMENT',
        isCorrect: true,
        feedback:
          'Brilliant synthesis! Real astrophysics rarely relies on just one switch—combining starbursts with giant blue stars matches GLASS-z12 with normal galaxy mass.',
      },
      {
        id: 'clickbait',
        label: 'Gravity worked completely differently and the Big Bang is disproven.',
        tag: 'CLICKBAIT',
        isCorrect: false,
        feedback:
          'Wait—when you combine Bursty Star Formation and Top-Heavy Giant Stars, standard gravity and Big Bang cosmology fit the data beautifully!',
      },
      {
        id: 'impostor',
        label: 'It is a single feeding black hole with no stars at all.',
        tag: 'MISIDENTIFIED',
        isCorrect: false,
        feedback:
          'Notice there is no giant broad AGN emission spike here—the light comes from hot, young, massive stars!',
      },
    ],
    takeaway:
      'Early pristine gas formed a higher share of giant, ultra-luminous blue stars—producing far more starlight from the same amount of matter.',
  },
  {
    id: 'jades-z14-audit',
    index: 4,
    code: 'CASE 05 // FINAL AUDIT: JADES-GS-z14-0',
    title: 'Clickbait Claim: "Big Bang Broken!"',
    subtitle: '290 million years after the Big Bang',
    thumbnail: 'assets/bg_case_z14.png',
    cosmicAgeMyr: 290,
    trueRedshift: 14.3,
    redshiftTolerance: 0.45,
    redshiftMin: 2.0,
    redshiftMax: 16.0,
    initialSliderZ: 3.5,
    clickbaitHeadline:
      '"BREAKING NEWS: WEBB TELESCOPE PROVES THE BIG BANG NEVER HAPPENED!"',
    jwstObservation:
      'A viral headline claims JADES-GS-z14-0 (seen just 290 million years after the Big Bang!) destroys cosmology. First rule out a dusty low-z impostor (z ≈ 3.5) by locking onto the true Lyman Break at z = 14.3 (1.86 μm), then combine all three early-star refinements!',
    requiredModels: ['bursty', 'top_heavy', 'dust_free'],
    baseFlux: 1.15,
    uvSlope: -2.55,
    dustFactor: 0.0,
    impostorZ: 3.5,
    newConceptIds: [],
    verdictOptions: [
      {
        id: 'clickbait',
        label: 'Headline Confirmed: The Big Bang model is completely broken.',
        tag: 'CLICKBAIT',
        isCorrect: false,
        feedback:
          'Don’t fall for clickbait! Your own spectrograph just proved that combining Bursty Star Formation, Giant Stars, and Dust-Free Clarity explains z = 14.3 within Big Bang cosmology!',
      },
      {
        id: 'impostor',
        label: 'It is a dusty low-redshift impostor at z = 3.5.',
        tag: 'MISIDENTIFIED',
        isCorrect: false,
        feedback:
          'Good instinct to check for impostors—many early candidates WERE dusty low-z galaxies!—but JWST NIRSpec confirmed JADES-GS-z14-0 has a real Lyman Break at 1.86 μm (z = 14.3).',
      },
      {
        id: 'refinement',
        label: 'Clickbait Debunked! Standard cosmology stands—early galaxies simply shine brighter via bursts, giant stars, and dust-free clarity.',
        tag: 'REFINEMENT',
        isCorrect: true,
        feedback:
          'FINAL VERDICT SEALED! You separated sensational clickbait from real cutting-edge science. JWST didn’t break the Big Bang—it revealed how lively and luminous baby galaxies truly were!',
      },
    ],
    takeaway:
      'Science thrives on surprises! Bright z > 10 galaxies don’t break the Big Bang—they teach us how bursty, dust-free, giant-star-rich baby galaxies grew.',
  },
];

export const CONCEPT_POPUPS: Record<string, ConceptPopup> = {
  redshift_lyman: {
    id: 'redshift_lyman',
    title: 'What are Redshift (z) & the Lyman Break?',
    category: 'SPECTROSCOPY 101',
    summary:
      'As space expands, light traveling from distant galaxies gets stretched into longer, redder infrared wavelengths. We measure that stretch with a number called Redshift (z). At z > 10, light has traveled over 13 billion years!',
    analogy:
      'Think of a siren stretching to a lower pitch as an ambulance speeds away—except here, expanding space stretches light from blue/UV all the way into infrared. The "Lyman Break" is a sharp cliff in the spectrum where cosmic hydrogen fog absorbs all shorter light, acting like a barcode that reveals the exact redshift!',
    whyItMatters:
      'Without a spectroscopic Lyman Break, a nearby dusty red galaxy can fool cameras into looking ultra-distant. Verifying the break proves the galaxy is truly from the cosmic dawn.',
  },
  bursty_sf: {
    id: 'bursty_sf',
    title: 'What is Bursty Star Formation?',
    category: 'EARLY GALAXY PHYSICS',
    summary:
      'Instead of making stars at a slow, steady trickle, tiny early galaxies formed stars in sudden, intense bursts—followed by quiet pauses.',
    analogy:
      'Imagine a firefly blinking in a dark yard. If you snap a photo from far away, you mostly catch the fireflies that happen to be flashing right now—making them look much brighter than their average glow!',
    whyItMatters:
      'When JWST sees a super-bright baby galaxy, it doesn’t mean the galaxy is impossibly heavy—it often means we caught it mid-flash!',
  },
  agn_bh: {
    id: 'agn_bh',
    title: 'What is a Feeding Black Hole (AGN)?',
    category: 'ACTIVE GALACTIC NUCLEI',
    summary:
      'An Active Galactic Nucleus (AGN) is a supermassive black hole at a galaxy’s center actively pulling in gas. Friction heats that swirling gas until it outshines billions of stars!',
    analogy:
      'Like water swirling rapidly down a drain, infalling gas speeds up to thousands of kilometers per second. That extreme speed creates a tall, wide "broad emission spike" in the galaxy’s light spectrum—a dead giveaway of a hungry black hole.',
    whyItMatters:
      'If astronomers mistakenly count black-hole light as starlight, a modest galaxy looks like an "impossible" giant.',
  },
  dust_free: {
    id: 'dust_free',
    title: 'What is Dust-Free Clarity?',
    category: 'COSMIC INTERSTELLAR MEDIUM',
    summary:
      'Older galaxies like our Milky Way are full of tiny soot-like dust grains that dim ultraviolet starlight. Very young galaxies had far less dust—or pushed it out with fierce radiation.',
    analogy:
      'Compare looking at a flashlight through thick morning fog versus crystal-clear night air. Even the exact same flashlight looks dramatically brighter when the fog is gone!',
    whyItMatters:
      'Less cosmic dust means way more UV light reaches JWST, naturally explaining why early galaxies appear unexpectedly bright.',
  },
  top_heavy_imf: {
    id: 'top_heavy_imf',
    title: 'What are Top-Heavy Giant Stars (IMF)?',
    category: 'STELLAR POPULATIONS',
    summary:
      'IMF stands for "Initial Mass Function"—the recipe of how many small vs. giant stars a gas cloud builds. Early pristine gas cooled differently, making a "top-heavy" mix with extra massive, ultra-hot blue stars.',
    analogy:
      'One stadium floodlight uses way less glass than a thousand tiny nightlights, yet shines much brighter! Giant early stars produce far more light per ton of gas than smaller stars like our Sun.',
    whyItMatters:
      'A top-heavy mix of giant stars lets a lightweight baby galaxy shine like a heavyweight—no broken cosmology required.',
  },
};

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'redshift',
    term: 'Redshift (z)',
    category: 'COSMOLOGY',
    simpleDef:
      'A measure of how much expanding space has stretched a galaxy’s light toward longer (redder) wavelengths. Higher z means farther away and further back in time.',
    analogy:
      'Like drawing a wave on a rubber band and stretching it—the longer the light travels through expanding space, the more stretched out it becomes.',
  },
  {
    id: 'lyman_break',
    term: 'Lyman Break',
    category: 'SPECTROSCOPY',
    simpleDef:
      'A sharp cliff where a distant galaxy’s spectrum drops to near zero at wavelengths shorter than 0.1216 × (1 + z) micrometers because neutral hydrogen gas absorbs that light.',
    analogy:
      'A cosmic barcode! Wherever the sharp cliff lands on the spectrograph tells astronomers the galaxy’s exact distance.',
  },
  {
    id: 'spectroscopy',
    term: 'Spectroscopy (NIRSpec)',
    category: 'SPECTROSCOPY',
    simpleDef:
      'Splitting a galaxy’s light into a rainbow of individual wavelengths (colors) to measure its exact redshift, chemistry, and gas motion.',
    analogy:
      'Like using a prism to read a hidden fingerprint in starlight—much more accurate than taking a color photo alone.',
  },
  {
    id: 'bursty',
    term: 'Bursty Star Formation',
    category: 'GALAXY PHYSICS',
    simpleDef:
      'Star birth that happens in short, intense surges rather than at a smooth, constant rate.',
    analogy:
      'Cosmic fireworks: brief flashes make young galaxies temporarily look much brighter than their long-term average.',
  },
  {
    id: 'agn',
    term: 'Feeding Black Hole (AGN)',
    category: 'GALAXY PHYSICS',
    simpleDef:
      'An Active Galactic Nucleus where superheated gas spirals into a central black hole, creating a bright core and broad emission lines.',
    analogy:
      'A cosmic spotlight powered by gravity—not stars—at the heart of a galaxy.',
  },
  {
    id: 'dust_free',
    term: 'Dust-Free Clarity',
    category: 'GALAXY PHYSICS',
    simpleDef:
      'Early galaxies with very little cosmic dust (or dust blown away by radiation pressure), allowing almost 100% of their UV light to escape.',
    analogy:
      'Wiping fog off a window makes the streetlight outside look instantly brighter without changing the bulb.',
  },
  {
    id: 'imf',
    term: 'Top-Heavy Giant Stars (IMF)',
    category: 'GALAXY PHYSICS',
    simpleDef:
      'A star-birth recipe (Initial Mass Function) that favors forming extra massive, scorching-hot blue stars from pristine early gas.',
    analogy:
      'Building fewer dim campfires and more blazing spotlights from the same pile of fuel.',
  },
  {
    id: 'chi_sq',
    term: 'Model Fit & Chi-Square (χ²)',
    category: 'SPECTROSCOPY',
    simpleDef:
      'A statistical score measuring how closely a theoretical model curve matches real telescope measurements. A reduced χ² near 1.0 (Fit ≥ 88%) means an excellent match!',
    analogy:
      'Like tracing a template over a footprint—the tighter the overlap, the closer χ² gets to 1.0.',
  },
  {
    id: 'big_bang',
    term: 'Big Bang Cosmology (ΛCDM)',
    category: 'COSMOLOGY',
    simpleDef:
      'Our best scientific model describing how the universe expanded from a hot, dense beginning 13.8 billion years ago. JWST refines how early galaxies form inside it rather than breaking it.',
    analogy:
      'Discovering a faster recipe for baking bread doesn’t disprove ovens—it just improves our cookbook!',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    step: 0,
    title: 'Step 1 of 4: Inspect the Evidence',
    body: 'Compare the sensational clickbait headline with the real JWST deep-field red dot and observation notes on the left. Click "Next" when ready.',
    targetSelector: '#evidence-brief-card',
  },
  {
    step: 1,
    title: 'Step 2 of 4: Verify the Redshift (Lyman Break)',
    body: 'Drag the cyan Redshift (z) slider until the vertical dashed line lines up with the sharp cliff (Lyman Break) in the cyan JWST spectrum, then press "Verify Redshift".',
    targetSelector: '#spectrograph-card',
  },
  {
    step: 2,
    title: 'Step 3 of 4: Test Competing Models',
    body: 'Now toggle models in the Model Testing Workbench on the right! Watch the amber model curve and Model Fit % climb as you test Bursty Star Formation against Standard Smooth stars.',
    targetSelector: '#workbench-card',
  },
  {
    step: 3,
    title: 'Step 4 of 4: Stamp Your Verdict',
    body: 'Once your Model Fit reaches ≥ 88%, choose the scientific verdict that separates clickbait from real early-galaxy physics and stamp the case closed!',
    targetSelector: '#verdict-card',
  },
];

export function getClinicRank(solvedCount: number, score: number): string {
  if (solvedCount >= 5 && score >= 450) return 'Chief JWST Astrophysicist';
  if (solvedCount >= 5) return 'Senior Cosmology Investigator';
  if (solvedCount >= 3) return 'High-z Spectroscopist';
  if (solvedCount >= 1) return 'Deep-Field Analyst';
  return 'Junior Clinic Fellow';
}
