import { ConceptInfo, MessierObject, MessierType, SketchStyle, TypeMetadata } from '../types';

export const TYPE_METADATA: Record<MessierType, TypeMetadata> = {
  galaxy: {
    id: 'galaxy',
    label: 'Galaxy',
    shortLabel: 'Galaxy',
    keyHint: '1',
    summary: 'A vast island of billions of stars, gas, and dust far beyond our Milky Way.',
    visualClue: 'Look for a bright oval or glowing core with swirling spiral arms or a smooth elliptical halo.',
    color: '#8fd3ff',
  },
  nebula: {
    id: 'nebula',
    label: 'Diffuse Nebula',
    shortLabel: 'Nebula',
    keyHint: '2',
    summary: 'A giant glowing cloud of interstellar gas and dust—often a stellar nursery where new stars form.',
    visualClue: 'Look for soft, misty wisps and irregular clouds wrapping around young stars.',
    color: '#ff9ec4',
  },
  open_cluster: {
    id: 'open_cluster',
    label: 'Open Cluster',
    shortLabel: 'Open Cluster',
    keyHint: '3',
    summary: 'A loose family of dozens to hundreds of young sibling stars born from the same gas cloud.',
    visualClue: 'Look for scattered, crisp pinpoint stars with clear dark sky visible between them.',
    color: '#ffe38f',
  },
  globular_cluster: {
    id: 'globular_cluster',
    label: 'Globular Cluster',
    shortLabel: 'Globular',
    keyHint: '4',
    summary: 'An ancient, tightly packed sphere of hundreds of thousands of stars orbiting our galaxy.',
    visualClue: 'Look for a dense, round glittering ball of stars that gets much brighter toward the center.',
    color: '#a8f0c6',
  },
  remnant: {
    id: 'remnant',
    label: 'Planetary Nebula / Remnant',
    shortLabel: 'Remnant',
    keyHint: '5',
    summary: 'A glowing shell or tangled web of gas left behind by a dying or exploded star.',
    visualClue: 'Look for a sharp smoke-ring, hourglass lobes, owl-like disk, or filamentary supernova cloud.',
    color: '#c9a6ff',
  },
};

export const TYPE_LIST: TypeMetadata[] = [
  TYPE_METADATA.galaxy,
  TYPE_METADATA.nebula,
  TYPE_METADATA.open_cluster,
  TYPE_METADATA.globular_cluster,
  TYPE_METADATA.remnant,
];

export const CONCEPTS: Record<string, ConceptInfo> = {
  coordinates: {
    id: 'coordinates',
    title: 'Sky Coordinates: RA & Dec',
    badge: 'ASTRONOMY BASICS',
    body: 'Just like longitude and latitude map Earth, astronomers map the night sky using Right Ascension (RA, measured in hours 00h–24h east–west) and Declination (Dec, measured in degrees north or south of the celestial equator).',
    realWorldTip: 'On a real telescope mount, dialing in an object’s RA and Dec points your eyepiece straight to it!',
  },
  horizon: {
    id: 'horizon',
    title: 'Earth’s Rotation & Horizon Warning',
    badge: 'MARATHON STRATEGY',
    body: 'Because Earth spins from west to east, stars and deep-sky objects appear to rise in the East and sink toward the Western horizon. When a western target drops below 15° altitude, it pulses amber—log it before it sets!',
    realWorldTip: 'In a real March Messier Marathon, observers start right after sunset chasing low western targets like M77, M74, and M31 before they disappear.',
  },
  goto: {
    id: 'goto',
    title: 'GoTo Computerized Telescope',
    badge: 'OBSERVATORY TOOL',
    body: 'Modern backyard telescopes include a GoTo hand controller. Type any Messier catalog number (like M31 or M57) or press "Next Setting" and the mount’s motors automatically slew across the sky to center your target.',
    realWorldTip: 'Astronomers still verify targets in the eyepiece—GoTo gets you close, and your eyes make the final discovery!',
  },
  classification: {
    id: 'classification',
    title: 'Reading the Eyepiece Sketch',
    badge: 'ASTROPHYSICS',
    body: 'Through a real telescope, deep-sky objects look like delicate silver-gray sketches on black velvet because our eyes’ night-vision rods don’t see faint colors. Study the shape: spiral arms = Galaxy, misty cloud = Nebula, tight starball = Globular Cluster, loose sparkles = Open Cluster, smoke-ring or web = Remnant.',
    realWorldTip: 'Many amateur astronomers keep a sketchbook at the eyepiece—drawing helps train your eye to notice faint spiral arms and dust lanes.',
  },
  focus: {
    id: 'focus',
    title: 'Fine-Tuning the Focuser',
    badge: 'TELESCOPE SKILL',
    body: 'If an eyepiece view looks soft or blurry, turn the Focus knob until background stars shrink into crisp pinpoints. Sharp focus makes faint galaxies and tight star clusters much easier to identify!',
    realWorldTip: 'In real observing, temperature changes during the night slightly expand or shrink telescope tubes, so astronomers re-check focus every hour.',
  },
};

type RawEntry = [
  number, // id
  string, // name
  string, // constellation
  string, // constellationCode
  number, // ra (hours)
  number, // dec (deg)
  number, // mag
  MessierType,
  SketchStyle,
  number, // sizeArcmin
  number, // marathonOrder
  string // fact
];

const RAW_MESSIER: RawEntry[] = [
  [1, 'Crab Nebula', 'Taurus', 'Tau', 5.58, 22.01, 8.4, 'remnant', 'crab_filaments', 6, 17, 'The glowing wreckage of a massive star that exploded in 1054 AD—bright enough that ancient astronomers saw it in daylight!'],
  [2, 'Aquarius Globular', 'Aquarius', 'Aqr', 21.56, -0.82, 6.5, 'globular_cluster', 'globular_dense', 16, 108, 'One of the richest globular clusters in the sky, packing about 150,000 ancient stars into a dazzling 175-light-year ball.'],
  [3, 'Canes Venatici Globular', 'Canes Venatici', 'CVn', 13.7, 28.38, 6.2, 'globular_cluster', 'globular_dense', 18, 67, 'Contains half a million stars and more variable pulsing stars than almost any other globular cluster.'],
  [4, 'Spider Globular', 'Scorpius', 'Sco', 16.39, -26.53, 5.6, 'globular_cluster', 'globular_loose', 26, 75, 'One of the closest globular clusters to Earth at 7,200 light-years, showing a neat bar of stars across its core.'],
  [5, 'Serpens Globular', 'Serpens', 'Ser', 15.31, 2.08, 5.7, 'globular_cluster', 'globular_dense', 23, 72, 'At nearly 13 billion years old, M5 is almost as old as the universe itself and shines like a diamond snowball.'],
  [6, 'Butterfly Cluster', 'Scorpius', 'Sco', 17.67, -32.22, 4.2, 'open_cluster', 'open_rich', 25, 81, 'Its brightest blue-white stars form an outline shaped like a butterfly with outstretched wings.'],
  [7, 'Ptolemy Cluster', 'Scorpius', 'Sco', 17.9, -34.82, 3.3, 'open_cluster', 'open_rich', 80, 82, 'Known since ancient Greece! Claudius Ptolemy described this glittering star cluster way back in 130 AD.'],
  [8, 'Lagoon Nebula', 'Sagittarius', 'Sgr', 18.06, -24.38, 6.0, 'nebula', 'diffuse_wisps', 90, 84, 'A giant interstellar cloud split by a dark dust lane that looks like a cosmic lagoon in backyard telescopes.'],
  [9, 'Ophiuchus Globular', 'Ophiuchus', 'Oph', 17.32, -18.52, 7.7, 'globular_cluster', 'globular_loose', 12, 78, 'Sits near the dusty center of the Milky Way, where dark cosmic clouds partially dim its starlight.'],
  [10, 'Ophiuchus Cluster', 'Ophiuchus', 'Oph', 16.95, -4.1, 6.6, 'globular_cluster', 'globular_dense', 20, 76, 'A bright, pear-shaped ball of ancient stars located 14,300 light-years away in Ophiuchus.'],
  [11, 'Wild Duck Cluster', 'Scutum', 'Sct', 18.85, -6.27, 6.3, 'open_cluster', 'open_rich', 14, 92, 'Named because its V-shaped fan of nearly 3,000 stars resembles a flock of wild ducks flying across the sky.'],
  [12, 'Gumball Globular', 'Ophiuchus', 'Oph', 16.79, -1.95, 6.7, 'globular_cluster', 'globular_loose', 16, 77, 'Surprisingly loose for a globular cluster—scientists think the Milky Way’s gravity stripped away many of its smaller stars.'],
  [13, 'Great Hercules Cluster', 'Hercules', 'Her', 16.7, 36.46, 5.8, 'globular_cluster', 'globular_dense', 20, 74, 'The king of northern globular clusters! In 1974, astronomers beamed the famous Arecibo radio message toward its 300,000 stars.'],
  [14, 'Ophiuchus Deep Globular', 'Ophiuchus', 'Oph', 17.63, -3.25, 7.6, 'globular_cluster', 'globular_dense', 11, 80, 'Over 30,000 light-years away, its stars are so distant that only large telescopes resolve its misty center.'],
  [15, 'Great Pegasus Cluster', 'Pegasus', 'Peg', 21.5, 12.17, 6.2, 'globular_cluster', 'globular_dense', 18, 107, 'One of the densest star clusters known—and the first globular cluster ever found to contain a planetary nebula inside it!'],
  [16, 'Eagle Nebula', 'Serpens', 'Ser', 18.31, -13.78, 6.4, 'nebula', 'diffuse_wisps', 35, 88, 'Home to the iconic "Pillars of Creation," towering columns of gas and dust where brand-new stars are hatching.'],
  [17, 'Omega / Swan Nebula', 'Sagittarius', 'Sgr', 18.35, -16.18, 6.0, 'nebula', 'diffuse_wisps', 46, 87, 'Looks like a graceful glowing swan gliding across a dark pond of stars in the summer Milky Way.'],
  [18, 'Black Swan Cluster', 'Sagittarius', 'Sgr', 18.33, -17.13, 7.5, 'open_cluster', 'open_sparse', 9, 86, 'A young open cluster only about 32 million years old—tiny compared to our 4.6-billion-year-old Sun.'],
  [19, 'Oblate Globular', 'Ophiuchus', 'Oph', 17.04, -26.27, 6.8, 'globular_cluster', 'globular_dense', 17, 79, 'The most flattened, oval-shaped globular cluster in the Messier catalog, stretched by the Milky Way’s gravitational pull.'],
  [20, 'Trifid Nebula', 'Sagittarius', 'Sgr', 18.04, -23.03, 6.3, 'nebula', 'trifid_lanes', 28, 85, 'Three dark lanes of cosmic dust slice this glowing nebula into three petals—"trifid" means divided into three lobes.'],
  [21, 'Webb’s Cross Cluster', 'Sagittarius', 'Sgr', 18.08, -22.5, 6.5, 'open_cluster', 'open_sparse', 13, 83, 'A tightly grouped cluster of baby blue stars sitting right next door to the Trifid Nebula.'],
  [22, 'Sagittarius Cluster', 'Sagittarius', 'Sgr', 18.61, -23.9, 5.1, 'globular_cluster', 'globular_dense', 32, 90, 'Even brighter than M13! On a dark night, this sparkling sphere of 70,000 stars is faintly visible to the naked eye.'],
  [23, 'Sagittarius Open Cluster', 'Sagittarius', 'Sgr', 17.95, -19.02, 6.9, 'open_cluster', 'open_rich', 27, 89, 'A sweeping fan of about 150 stars that fills a wide-field telescope eyepiece with sparkling jewel dust.'],
  [24, 'Sagittarius Star Cloud', 'Sagittarius', 'Sgr', 18.28, -18.55, 4.6, 'open_cluster', 'open_rich', 90, 91, 'Not a single cluster, but a clear window through Milky Way dust letting us peek deep into an inner spiral arm of our galaxy!'],
  [25, 'Sagittarius Jewel Cluster', 'Sagittarius', 'Sgr', 18.53, -19.25, 6.5, 'open_cluster', 'open_rich', 32, 93, 'Contains a famous Cepheid variable star (U Sagittarii) that rhythmically brightens and dims every 6.7 days.'],
  [26, 'Scutum Cluster', 'Scutum', 'Sct', 18.75, -9.4, 8.0, 'open_cluster', 'open_sparse', 15, 94, 'A modest star cluster with a curiously dark patch near its center caused by a cloud of foreground cosmic dust.'],
  [27, 'Dumbbell Nebula', 'Vulpecula', 'Vul', 19.99, 22.72, 7.5, 'remnant', 'dumbbell_nebula', 8, 102, 'The very first planetary nebula ever discovered! Its glowing apple-core shape is gas puffed off by a dying sun-like star.'],
  [28, 'Sagittarius Teapot Globular', 'Sagittarius', 'Sgr', 18.41, -24.87, 6.8, 'globular_cluster', 'globular_dense', 11, 95, 'Houses the first millisecond pulsar ever found inside a globular cluster, spinning over 300 times per second!'],
  [29, 'Cooling Tower Cluster', 'Cygnus', 'Cyg', 20.4, 38.52, 7.1, 'open_cluster', 'open_sparse', 7, 103, 'Six bright stars form a neat little dipper or cooling-tower outline nestled inside the rich starfields of Cygnus.'],
  [30, 'Capricornus Globular', 'Capricornus', 'Cap', 21.67, -23.18, 7.2, 'globular_cluster', 'globular_dense', 12, 110, 'The legendary final trophy of a March Messier Marathon—observers race dawn’s first light to spot it low in the southeast!'],
  [31, 'Andromeda Galaxy', 'Andromeda', 'And', 0.71, 41.27, 3.4, 'galaxy', 'spiral_tilted', 178, 4, 'Our nearest giant spiral neighbor, 2.5 million light-years away, holding roughly one trillion stars!'],
  [32, 'Andromeda Satellite', 'Andromeda', 'And', 0.71, 40.87, 8.1, 'galaxy', 'elliptical', 8, 5, 'A compact dwarf elliptical galaxy orbiting right beside Andromeda—it may be the stripped core of an older spiral galaxy.'],
  [33, 'Triangulum Galaxy', 'Triangulum', 'Tri', 1.56, 30.66, 5.7, 'galaxy', 'spiral_grand', 73, 3, 'The third-largest member of our Local Group of galaxies, seen nearly face-on with sweeping, delicate spiral arms.'],
  [34, 'Spiral Cluster', 'Perseus', 'Per', 2.7, 42.78, 5.5, 'open_cluster', 'open_rich', 35, 10, 'A cheerful spray of about 100 young stars arranged in curving pairs that sparkle nicely in binoculars.'],
  [35, 'Shoe-Buckle Cluster', 'Gemini', 'Gem', 6.15, 24.33, 5.3, 'open_cluster', 'open_rich', 28, 22, 'Hundreds of bright stars spread across a patch of sky as wide as the full Moon, with a much older distant cluster nearby.'],
  [36, 'Pinwheel Cluster', 'Auriga', 'Aur', 5.6, 34.13, 6.3, 'open_cluster', 'open_rich', 12, 19, 'The youngest of Auriga’s three famous Messier clusters—many of its hot blue stars spin so fast they bulge at their equators.'],
  [37, 'Salt & Pepper Cluster', 'Auriga', 'Aur', 5.87, 32.55, 6.2, 'open_cluster', 'open_rich', 24, 21, 'The richest cluster in Auriga, sprinkling over 500 fine pinpoint stars around a warm orange-red giant at its center.'],
  [38, 'Starfish Cluster', 'Auriga', 'Aur', 5.48, 35.85, 7.4, 'open_cluster', 'open_rich', 21, 20, 'Its brighter stars form an X or cross pattern reminiscent of a cosmic starfish floating in the winter Milky Way.'],
  [39, 'Cygnus Pyramid Cluster', 'Cygnus', 'Cyg', 21.53, 48.43, 4.6, 'open_cluster', 'open_sparse', 32, 105, 'A wide, triangular gathering of bright blue-white stars only about 800 light-years away.'],
  [40, 'Winnecke 4 Double Star', 'Ursa Major', 'UMa', 12.37, 58.08, 8.4, 'open_cluster', 'double_star', 1, 46, 'Messier’s funniest mistake! Searching for a reported nebula, he accidentally logged two unrelated stars lined up by chance.'],
  [41, 'Little Beehive Cluster', 'Canis Major', 'CMa', 6.77, -20.73, 4.5, 'open_cluster', 'open_rich', 38, 24, 'Lies just south of Sirius, the brightest star in the night sky, and was already noted by Aristotle around 325 BC!'],
  [42, 'Orion Nebula', 'Orion', 'Ori', 5.59, -5.39, 4.0, 'nebula', 'diffuse_orion', 85, 14, 'The brightest star-forming nebula in our sky! Inside its glowing wings, four hot young stars called the Trapezium light up the gas.'],
  [43, 'De Mairan’s Nebula', 'Orion', 'Ori', 5.59, -5.27, 9.0, 'nebula', 'diffuse_wisps', 20, 15, 'A comma-shaped companion to the Orion Nebula, separated from M42 by a dramatic dark lane of interstellar dust.'],
  [44, 'Beehive Cluster', 'Cancer', 'Cnc', 8.67, 19.67, 3.7, 'open_cluster', 'open_rich', 95, 31, 'Also called Praesepe (the Manger), this nearby swarm of 1,000 stars even has planets orbiting some of its sun-like stars!'],
  [45, 'Pleiades (Seven Sisters)', 'Taurus', 'Tau', 3.79, 24.12, 1.6, 'open_cluster', 'open_pleiades', 110, 11, 'The most famous star cluster on Earth! Its dazzling hot blue stars drift through wispy veils of reflective interstellar dust.'],
  [46, 'Puppis Nebula Cluster', 'Puppis', 'Pup', 7.7, -14.82, 6.1, 'open_cluster', 'open_rich', 27, 27, 'A rich spray of 500 stars with a bonus surprise: a tiny glowing planetary nebula floats right in front of it!'],
  [47, 'Puppis Bright Cluster', 'Puppis', 'Pup', 7.61, -14.48, 4.4, 'open_cluster', 'open_rich', 30, 26, 'Filled with brilliant blue-white giants, M47 went "missing" for over a century because Messier made a tiny sign error in his coordinates.'],
  [48, 'Hydra Cluster', 'Hydra', 'Hya', 8.23, -5.75, 5.5, 'open_cluster', 'open_rich', 54, 29, 'A wide, heart-shaped cluster of about 80 stars visible without a telescope under dark country skies.'],
  [49, 'Virgo Giant Elliptical', 'Virgo', 'Vir', 12.5, 8.0, 8.4, 'galaxy', 'elliptical', 10, 56, 'The brightest galaxy in the giant Virgo Cluster—a colossal golden sphere holding over 200 billion stars and 6,000 globular clusters.'],
  [50, 'Heart-Shaped Cluster', 'Monoceros', 'Mon', 7.05, -8.33, 5.9, 'open_cluster', 'open_rich', 16, 25, 'About 200 stars arranged in a gentle heart outline along the faint winter Milky Way.'],
  [51, 'Whirlpool Galaxy', 'Canes Venatici', 'CVn', 13.5, 47.2, 8.4, 'galaxy', 'interacting_pair', 11, 64, 'The first galaxy where astronomers ever saw spiral structure—its graceful arms are being tugged by a smaller companion galaxy!'],
  [52, 'Scorpion Cluster', 'Cassiopeia', 'Cas', 23.4, 61.58, 7.3, 'open_cluster', 'open_rich', 13, 7, 'A peppery, fan-shaped star cluster anchored by a bright golden supergiant star at one edge.'],
  [53, 'Coma Globular', 'Coma Berenices', 'Com', 13.22, 18.17, 7.6, 'globular_cluster', 'globular_dense', 13, 62, 'One of the most distant Messier globular clusters, orbiting nearly 60,000 light-years out in the Milky Way’s halo.'],
  [54, 'Sagittarius Dwarf Globular', 'Sagittarius', 'Sgr', 18.92, -30.48, 7.6, 'globular_cluster', 'globular_dense', 12, 96, 'Surprise! M54 doesn’t belong to the Milky Way—it is the dense core of a smaller neighboring galaxy merging with ours.'],
  [55, 'Specter Cluster', 'Sagittarius', 'Sgr', 19.67, -30.96, 6.3, 'globular_cluster', 'globular_loose', 19, 100, 'Large and wonderfully loose, resolving easily into hundreds of faint silvery pinpoints in a backyard telescope.'],
  [56, 'Lyra Globular', 'Lyra', 'Lyr', 19.28, 30.18, 8.3, 'globular_cluster', 'globular_loose', 9, 98, 'Tucked halfway along the Milky Way between Albireo and Sulafat, glowing like a soft misty puffball.'],
  [57, 'Ring Nebula', 'Lyra', 'Lyr', 18.89, 33.03, 8.8, 'remnant', 'ring_nebula', 2, 97, 'A glowing cosmic smoke ring! It’s actually a barrel-shaped shell of gas shed by a dying star, viewed straight down the barrel.'],
  [58, 'Virgo Barred Spiral', 'Virgo', 'Vir', 12.63, 11.82, 9.7, 'galaxy', 'spiral_barred', 6, 57, 'One of the brightest barred spiral galaxies in the Virgo Cluster, shining from 68 million light-years away.'],
  [59, 'Virgo Elliptical East', 'Virgo', 'Vir', 12.7, 11.65, 9.6, 'galaxy', 'elliptical', 5, 58, 'A smooth, football-shaped elliptical galaxy whose central supermassive black hole weighs 270 million Suns!'],
  [60, 'Virgo Twin Elliptical', 'Virgo', 'Vir', 12.73, 11.55, 8.8, 'galaxy', 'elliptical', 7, 59, 'A massive elliptical galaxy sitting right beside a smaller spiral galaxy (NGC 4647) in a dramatic cosmic pairing.'],
  [61, 'Swelling Spiral Galaxy', 'Virgo', 'Vir', 12.37, 4.47, 9.7, 'galaxy', 'spiral_grand', 6, 54, 'A star-bursting face-on spiral galaxy that has hosted more recorded supernovae than almost any other Messier galaxy!'],
  [62, 'Flickering Globular', 'Ophiuchus', 'Oph', 17.02, -30.11, 6.5, 'globular_cluster', 'globular_dense', 15, 73, 'Noticeably lopsided because it orbits so close to the Milky Way’s center that galactic tides deform its shape.'],
  [63, 'Sunflower Galaxy', 'Canes Venatici', 'CVn', 13.26, 42.03, 8.6, 'galaxy', 'spiral_tilted', 13, 63, 'Named for its many short, feathery spiral segments that curl around a bright golden center like sunflower petals.'],
  [64, 'Black Eye Galaxy', 'Coma Berenices', 'Com', 12.95, 21.68, 8.5, 'galaxy', 'spiral_tilted', 10, 61, 'Features a striking dark band of dust right across its bright core—and its outer gas spins backward from an ancient galaxy collision!'],
  [65, 'Leo Triplet Spiral A', 'Leo', 'Leo', 11.32, 13.09, 9.3, 'galaxy', 'spiral_tilted', 10, 39, 'Part of the famous Leo Triplet, a tight group of three galaxies gravitationally dancing 35 million light-years away.'],
  [66, 'Leo Triplet Spiral B', 'Leo', 'Leo', 11.34, 12.99, 8.9, 'galaxy', 'spiral_barred', 9, 40, 'The largest member of the Leo Triplet, with asymmetric spiral arms warped by the gravity of its two neighbors.'],
  [67, 'King Cobra Cluster', 'Cancer', 'Cnc', 8.85, 11.82, 6.1, 'open_cluster', 'open_rich', 30, 32, 'One of the oldest open clusters known at 4 billion years—packed with stars almost identical in age and chemistry to our Sun!'],
  [68, 'Hydra Globular', 'Hydra', 'Hya', 12.66, -26.74, 7.8, 'globular_cluster', 'globular_loose', 11, 55, 'A distant southern globular cluster 33,000 light-years away, home to hundreds of pulsing blue-white stars.'],
  [69, 'Sagittarius Southern Globular', 'Sagittarius', 'Sgr', 18.52, -32.35, 7.6, 'globular_cluster', 'globular_dense', 10, 99, 'One of the most metal-rich globular clusters, meaning its stars formed from gas already enriched by earlier supernovae.'],
  [70, 'Sagittarius Twin Globular', 'Sagittarius', 'Sgr', 18.72, -32.29, 7.9, 'globular_cluster', 'globular_dense', 8, 101, 'Famous as the exact spot where Comet Hale-Bopp was discovered in 1995 while astronomers were observing M70!'],
  [71, 'Angelfish Cluster', 'Sagitta', 'Sge', 19.9, 18.78, 8.2, 'globular_cluster', 'globular_loose', 7, 104, 'So loose that for decades astronomers argued over whether it was a dense open cluster or a sparse globular cluster (it’s globular!).'],
  [72, 'Aquarius Faint Globular', 'Aquarius', 'Aqr', 20.89, -12.54, 9.3, 'globular_cluster', 'globular_loose', 7, 106, 'A remote, delicate globular cluster 55,000 light-years away on the far side of the Milky Way’s center.'],
  [73, 'Aquarius Asterism', 'Aquarius', 'Aqr', 20.98, -12.63, 9.0, 'open_cluster', 'open_sparse', 3, 109, 'Just four tiny stars arranged in a Y shape! Like M40, it’s a chance alignment rather than a true physical cluster.'],
  [74, 'Phantom Galaxy', 'Pisces', 'Psc', 1.61, 15.78, 9.4, 'galaxy', 'spiral_grand', 10, 2, 'A textbook grand-design spiral galaxy seen dead face-on—its faint glow spreads wide, making it one of the trickiest evening targets!'],
  [75, 'Sagittarius Compact Globular', 'Sagittarius', 'Sgr', 20.1, -21.92, 8.5, 'globular_cluster', 'globular_dense', 7, 105, 'One of the most concentrated globular clusters in the catalog, with a dazzlingly bright core 67,500 light-years away.'],
  [76, 'Little Dumbbell Nebula', 'Perseus', 'Per', 1.71, 51.57, 10.1, 'remnant', 'dumbbell_nebula', 3, 9, 'Also called the Cork Nebula—a miniature twin of M27 formed by gas streaming off a super-hot dying star.'],
  [77, 'Cetus A Active Galaxy', 'Cetus', 'Cet', 2.71, -0.01, 8.9, 'galaxy', 'spiral_grand', 7, 1, 'The very first target in a Messier Marathon! At its heart lurks a supermassive black hole actively devouring gas and blazing brightly.'],
  [78, 'Casper the Friendly Ghost', 'Orion', 'Ori', 5.78, 0.05, 8.3, 'nebula', 'diffuse_wisps', 8, 16, 'The brightest reflection nebula in the sky—cosmic dust acting like fog around car headlights, scattering blue starlight!'],
  [79, 'Lepus Globular', 'Lepus', 'Lep', 5.4, -24.52, 7.7, 'globular_cluster', 'globular_dense', 9, 13, 'Unusually located in the winter sky away from the Milky Way’s center; it may have been captured from a swallowed dwarf galaxy.'],
  [80, 'Scorpius Dense Globular', 'Scorpius', 'Sco', 16.28, -22.98, 7.3, 'globular_cluster', 'globular_dense', 10, 71, 'So tightly packed that stars near its core occasionally collide and merge into hot, rejuvenated "blue straggler" stars!'],
  [81, 'Bode’s Galaxy', 'Ursa Major', 'UMa', 9.93, 69.07, 6.9, 'galaxy', 'spiral_tilted', 27, 34, 'One of the brightest galaxies in Earth’s sky, with sweeping logarithmic spiral arms just 12 million light-years away.'],
  [82, 'Cigar Galaxy', 'Ursa Major', 'UMa', 9.93, 69.68, 8.4, 'galaxy', 'spiral_edge', 11, 35, 'A fiery starburst galaxy seen edge-on! Gravity from nearby M81 triggers new stars here 10 times faster than in our Milky Way.'],
  [83, 'Southern Pinwheel', 'Hydra', 'Hya', 13.62, -29.87, 7.5, 'galaxy', 'spiral_barred', 13, 68, 'A gorgeous barred spiral galaxy where astronomers have spotted six exploding supernovae in the past century.'],
  [84, 'Markarian’s Chain West', 'Virgo', 'Vir', 12.42, 12.89, 9.1, 'galaxy', 'elliptical', 6, 48, 'Anchors the famous "Markarian’s Chain," a curved necklace of galaxies drifting together through the heart of Virgo.'],
  [85, 'Coma Lenticular Galaxy', 'Coma Berenices', 'Com', 12.42, 18.19, 9.1, 'galaxy', 'elliptical', 7, 47, 'A smooth lens-shaped galaxy at the northern edge of the Virgo Cluster with faint outer ripples from an ancient merger.'],
  [86, 'Markarian’s Chain Core', 'Virgo', 'Vir', 12.44, 12.95, 8.9, 'galaxy', 'elliptical', 9, 49, 'Zooming toward our Milky Way at over 240 km/s—the highest approach speed of any object in Messier’s catalog!'],
  [87, 'Virgo A Supergiant', 'Virgo', 'Vir', 12.51, 12.39, 8.6, 'galaxy', 'elliptical', 8, 50, 'Home to the first black hole ever photographed! Its supermassive core weighs 6.5 billion Suns and shoots a plasma jet 5,000 light-years long.'],
  [88, 'Virgo Multi-Arm Spiral', 'Coma Berenices', 'Com', 12.53, 14.42, 9.6, 'galaxy', 'spiral_tilted', 7, 51, 'A graceful tilted spiral plunging rapidly through the hot gas of the Virgo Cluster, trailing stripped hydrogen gas behind it.'],
  [89, 'Perfect Sphere Galaxy', 'Virgo', 'Vir', 12.59, 12.56, 9.8, 'galaxy', 'elliptical', 5, 52, 'Appears almost perfectly circular from Earth, surrounded by faint shells of stars from galaxies it absorbed long ago.'],
  [90, 'Virgo Blueshift Spiral', 'Virgo', 'Vir', 12.61, 13.16, 9.5, 'galaxy', 'spiral_tilted', 10, 53, 'One of the largest spiral galaxies in Virgo, moving fast enough toward us that it may be escaping the Virgo Cluster entirely.'],
  [91, 'Missing Messier Spiral', 'Coma Berenices', 'Com', 12.59, 14.5, 10.2, 'galaxy', 'spiral_barred', 5, 60, 'Went missing for nearly 200 years until an amateur astronomer solved Messier’s coordinate mix-up in 1969!'],
  [92, 'Hercules Second Globular', 'Hercules', 'Her', 17.29, 43.14, 6.4, 'globular_cluster', 'globular_dense', 14, 70, 'Often overshadowed by nearby M13, yet M92 is one of the oldest and brightest globular clusters in the entire sky.'],
  [93, 'Critter Cluster', 'Puppis', 'Pup', 7.74, -23.85, 6.0, 'open_cluster', 'open_rich', 22, 28, 'A crisp, butterfly- or arrowhead-shaped open cluster of about 80 stars gleaming in the southern winter Milky Way.'],
  [94, 'Cat’s Eye Galaxy', 'Canes Venatici', 'CVn', 12.85, 41.12, 8.2, 'galaxy', 'spiral_grand', 11, 65, 'Surrounded by a brilliant inner ring of brand-new blue stars forming in a cosmic wave around its luminous core.'],
  [95, 'Leo Barred Spiral', 'Leo', 'Leo', 10.73, 11.7, 9.7, 'galaxy', 'spiral_barred', 7, 36, 'A textbook barred spiral galaxy with a crisp straight bar of stars running across its bright circular core.'],
  [96, 'Leo Asymmetric Spiral', 'Leo', 'Leo', 10.78, 11.82, 9.2, 'galaxy', 'spiral_tilted', 8, 37, 'The brightest member of the M96 galaxy group, with dusty, swirling arms slightly off-center from gravitational tugs.'],
  [97, 'Owl Nebula', 'Ursa Major', 'UMa', 11.25, 55.02, 9.9, 'remnant', 'owl_nebula', 3, 41, 'A round glowing planetary nebula with two darker circular pockets that look just like a wise owl’s eyes staring back!'],
  [98, 'Virgo Edge-On Spiral', 'Coma Berenices', 'Com', 12.23, 14.9, 10.1, 'galaxy', 'spiral_edge', 10, 44, 'A slender, needle-like spiral galaxy packed with roughly a trillion stars and thick lanes of dark interstellar dust.'],
  [99, 'Coma Pinwheel', 'Coma Berenices', 'Com', 12.31, 14.42, 9.9, 'galaxy', 'spiral_grand', 5, 45, 'A sweeping face-on spiral whose one lopsided outer arm was stretched out by a close encounter with a neighboring galaxy.'],
  [100, 'Mirror Galaxy', 'Coma Berenices', 'Com', 12.38, 15.82, 9.3, 'galaxy', 'spiral_grand', 7, 43, 'A grand-design spiral galaxy that helped NASA prove the Hubble Space Telescope’s repaired optics worked in 1993!'],
  [101, 'Pinwheel Galaxy', 'Ursa Major', 'UMa', 14.05, 54.35, 7.9, 'galaxy', 'spiral_grand', 29, 69, 'A colossal face-on spiral nearly twice as wide as our Milky Way, containing around one trillion stars!'],
  [102, 'Spindle Galaxy', 'Draco', 'Dra', 15.11, 55.76, 9.9, 'galaxy', 'spiral_edge', 5, 66, 'A razor-sharp edge-on lenticular galaxy bisected by a remarkably thin, straight dark dust lane.'],
  [103, 'Cassiopeia Arrowhead', 'Cassiopeia', 'Cas', 1.55, 60.7, 7.4, 'open_cluster', 'open_sparse', 6, 8, 'A neat triangular fan of young stars accented by a glowing red giant star right near its center.'],
  [104, 'Sombrero Galaxy', 'Virgo', 'Vir', 12.67, -11.62, 8.0, 'galaxy', 'spiral_edge', 9, 42, 'Looks unmistakably like a wide-brimmed Mexican sombrero! A dramatic dark dust ring circles its glowing central bulge.'],
  [105, 'Leo Elliptical', 'Leo', 'Leo', 10.8, 12.58, 9.3, 'galaxy', 'elliptical', 5, 38, 'A smooth, glowing elliptical galaxy hiding a giant 200-million-solar-mass black hole at its quiet center.'],
  [106, 'Canes Venatici Spiral', 'Canes Venatici', 'CVn', 12.32, 47.3, 8.4, 'galaxy', 'spiral_tilted', 19, 33, 'Famous for two extra "anomalous" glowing arms made of superheated gas rather than stars, powered by its active black hole.'],
  [107, 'Crucifix Globular', 'Ophiuchus', 'Oph', 16.54, -13.05, 7.9, 'globular_cluster', 'globular_loose', 13, 71, 'One of the last objects added to the Messier catalog—contains unusual dark dust patches rarely seen inside globular clusters.'],
  [108, 'Surfboard Galaxy', 'Ursa Major', 'UMa', 11.19, 55.67, 10.0, 'galaxy', 'spiral_edge', 9, 30, 'A mottled edge-on spiral floating in Ursa Major right beside the Owl Nebula (M97)—a favorite telescope duo!'],
  [109, 'Vacuum Cleaner Galaxy', 'Ursa Major', 'UMa', 11.96, 53.37, 9.8, 'galaxy', 'spiral_barred', 8, 23, 'The most distant galaxy in the Messier catalog at 83.5 million light-years—a sweeping barred spiral right next to the Big Dipper’s bowl!'],
  [110, 'Andromeda Dwarf', 'Andromeda', 'And', 0.67, 41.68, 8.5, 'galaxy', 'elliptical', 22, 6, 'The 110th and final entry added to Messier’s catalog! Though a dwarf elliptical, it still hosts young blue stars near its core.'],
];

function hintForStyle(style: SketchStyle): string {
  switch (style) {
    case 'spiral_grand':
    case 'spiral_tilted':
    case 'spiral_barred':
    case 'interacting_pair':
      return 'Swirling luminous arms curling out from a bright central core.';
    case 'spiral_edge':
      return 'Elongated spindle glow split by a slender dark equatorial dust lane.';
    case 'elliptical':
      return 'Smooth, featureless oval haze brightening steadily toward the center.';
    case 'diffuse_orion':
    case 'diffuse_wisps':
    case 'trifid_lanes':
      return 'Billowing misty wisps of glowing gas wrapping around young stars.';
    case 'ring_nebula':
      return 'Delicate luminous smoke-ring halo with a faint pinpoint star inside.';
    case 'dumbbell_nebula':
      return 'Twin glowing hourglass lobes expanding from a dying star.';
    case 'crab_filaments':
      return 'Tangled oval web of glowing supernova filaments.';
    case 'owl_nebula':
      return 'Soft circular glowing disk marked by two faint dark "eye" pockets.';
    case 'globular_dense':
    case 'globular_loose':
      return 'Tight, round swarm of countless pinpoint stars packed densely at the core.';
    case 'open_pleiades':
    case 'open_rich':
    case 'open_sparse':
      return 'Loose gathering of crisp, jewel-like stars with dark sky between them.';
    case 'double_star':
      return 'Two crisp neighboring stars (Messier’s famous catalog quirk—log as Open Cluster!).';
  }
}

export const MESSIER_CATALOG: MessierObject[] = RAW_MESSIER.map(
  ([id, name, constellation, constellationCode, ra, dec, mag, type, sketchStyle, sizeArcmin, marathonOrder, fact]) => ({
    id,
    code: `M${id}`,
    name,
    constellation,
    constellationCode,
    ra,
    dec,
    mag,
    type,
    sketchStyle,
    sizeArcmin,
    marathonOrder,
    fact,
    eyepieceHint: hintForStyle(sketchStyle),
  })
);

export const MESSIER_BY_ID: Map<number, MessierObject> = new Map(
  MESSIER_CATALOG.map((obj) => [obj.id, obj])
);
