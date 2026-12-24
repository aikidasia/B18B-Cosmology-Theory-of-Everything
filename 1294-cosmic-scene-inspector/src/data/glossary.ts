import { GlossaryTerm } from '../types';

export const GLOSSARY_TERMS: Record<string, GlossaryTerm> = {
  gravitational_lensing: {
    id: 'gravitational_lensing',
    term: 'Gravitational Lensing',
    shortLabel: 'Gravitational Lensing',
    simpleDefinition:
      'Huge objects like black holes bend space itself, curving passing starlight around them like a giant glass lens.',
    everydayAnalogy:
      'Look through the curved base of a clear glass mug—straight lines behind it bend into glowing rings!',
    realWorldFact:
      'Astronomers use gravitational lensing with space telescopes to magnify galaxies billions of light-years away.',
    icon: '◉',
  },
  accretion_disk: {
    id: 'accretion_disk',
    term: 'Accretion Disk',
    shortLabel: 'Accretion Disk',
    simpleDefinition:
      'A swirling, super-hot ring of gas and dust spiraling rapidly around a black hole and glowing brightly from friction.',
    everydayAnalogy:
      'Like water swirling faster and faster around a bathtub drain, except heated to millions of degrees.',
    realWorldFact:
      'Because gravity bends light from behind the black hole up and over the top, we can see both the front and the far side of the disk at once!',
    icon: '◎',
  },
  one_g_thrust: {
    id: 'one_g_thrust',
    term: '1g Constant Thrust',
    shortLabel: '1g Thrust',
    simpleDefinition:
      'Accelerating steadily at 9.8 m/s² (Earth gravity) pushes astronauts gently onto the floor, creating artificial gravity without spinning.',
    everydayAnalogy:
      'Feel how an elevator pushes your feet down when it starts rising? Constant 1g thrust is like an endless gentle elevator ride.',
    realWorldFact:
      'A ship accelerating at 1g could reach Mars in just a few days—if we had a fusion engine efficient enough to burn that long!',
    icon: '▲',
  },
  flip_and_burn: {
    id: 'flip_and_burn',
    term: 'Flip-and-Burn',
    shortLabel: 'Flip-and-Burn',
    simpleDefinition:
      'In space there is no air friction to slow you down, so at the halfway point a ship flips 180° and fires its main engine forward to brake.',
    everydayAnalogy:
      'Imagine gliding on frictionless ice skates—you have to turn around and push backward just as hard to stop at the far wall.',
    realWorldFact:
      'Real interplanetary probes perform "retrograde burns" (firing engines against their motion) to enter orbit around other planets.',
    icon: '↻',
  },
  atmospheric_pressure: {
    id: 'atmospheric_pressure',
    term: 'Atmospheric Pressure',
    shortLabel: 'Air Pressure',
    simpleDefinition:
      'The weight and push of air molecules pressing on everything around you. Thin air has very few molecules to push with.',
    everydayAnalogy:
      'Waving your hand in a swimming pool feels heavy; waving it in air feels light. Mars air is 100 times thinner than Earth air!',
    realWorldFact:
      'Even a 100 mph dust storm on Mars feels like a gentle 10 mph breeze on Earth—not nearly strong enough to tip over a heavy rocket.',
    icon: '≋',
  },
  vacuum: {
    id: 'vacuum',
    term: 'Vacuum of Space',
    shortLabel: 'Space Vacuum',
    simpleDefinition:
      'Outer space is nearly empty, containing almost no air molecules for sound waves or wind to travel through.',
    everydayAnalogy:
      'If you ring a bell inside a sealed glass jar with all the air pumped out, you see it vibrate—but hear complete silence.',
    realWorldFact:
      'Astronauts on spacewalks can only hear each other through radio waves inside their helmets, or vibrations touching their suit.',
    icon: '◌',
  },
  sound_waves: {
    id: 'sound_waves',
    term: 'Sound Waves',
    shortLabel: 'Sound Waves',
    simpleDefinition:
      'Sound is a chain reaction of vibrating molecules bumping into their neighbors—air, water, or solid metal.',
    everydayAnalogy:
      'Like a row of dominoes knocking each other over: remove the dominoes (air), and the wave stops dead.',
    realWorldFact:
      'Deep-space explosions and laser beams would be completely silent to an outside observer!',
    icon: '∿',
  },
  conservation_momentum: {
    id: 'conservation_momentum',
    term: 'Conservation of Momentum',
    shortLabel: 'Momentum',
    simpleDefinition:
      'For every push in one direction, there is an equal and opposite push back (Newton’s Third Law).',
    everydayAnalogy:
      'Sit in a rolling office chair and throw a heavy basketball forward—you immediately roll backward!',
    realWorldFact:
      'Astronauts use handheld nitrogen thrusters (SAFER packs) in emergencies because pushing gas one way pushes them back to safety.',
    icon: '⇄',
  },
  radiative_cooling: {
    id: 'radiative_cooling',
    term: 'Radiative Cooling',
    shortLabel: 'Radiative Cooling',
    simpleDefinition:
      'Without air to carry heat away, objects in space lose heat slowly by glowing away invisible infrared light.',
    everydayAnalogy:
      'A vacuum thermos keeps soup hot for hours because empty space is actually an amazing insulator—not an instant freezer!',
    realWorldFact:
      'Spacecraft actually struggle more with overheating than freezing, which is why the ISS has huge radiator panels.',
    icon: '❄',
  },
  gravity_assist: {
    id: 'gravity_assist',
    term: 'Gravity Assist',
    shortLabel: 'Gravity Assist',
    simpleDefinition:
      'A spacecraft flies close to a moving planet to borrow a tiny fraction of the planet’s orbital speed, slingshotting faster without burning fuel.',
    everydayAnalogy:
      'Like a tennis ball bouncing off the front of a moving train—it shoots away much faster than it arrived!',
    realWorldFact:
      'Voyager 1, Voyager 2, and Cassini all used Jupiter and Saturn gravity assists to reach the outer Solar System.',
    icon: '☄',
  },
  centrifugal_gravity: {
    id: 'centrifugal_gravity',
    term: 'Simulated Spin Gravity',
    shortLabel: 'Spin Gravity',
    simpleDefinition:
      'Spinning a giant ring-shaped space station pushes everything gently outward against the inner rim, mimicking downward gravity.',
    everydayAnalogy:
      'Swing a bucket of water in a fast vertical circle—the water stays pressed against the bottom without spilling!',
    realWorldFact:
      'Engineers calculate that a large ring (over 100 meters wide) spinning smoothly could let astronauts walk without feeling dizzy.',
    icon: '⟳',
  },
  asteroid_density: {
    id: 'asteroid_density',
    term: 'Asteroid Belt Density',
    shortLabel: 'Asteroid Density',
    simpleDefinition:
      'Even though millions of asteroids orbit between Mars and Jupiter, space is so huge that they are usually hundreds of thousands of miles apart.',
    everydayAnalogy:
      'Imagine putting 10 marbles across the entire continent of North America—you could walk blindfolded and never bump into one!',
    realWorldFact:
      'NASA and ESA have flown over a dozen spacecraft straight through the Asteroid Belt without needing to dodge a single rock.',
    icon: '❖',
  },
  relativistic_aberration: {
    id: 'relativistic_aberration',
    term: 'Relativistic Aberration',
    shortLabel: 'Starfield Shift',
    simpleDefinition:
      'Near light speed, stars would not stretch into long white rain-streaks; instead, they would crowd forward into a bright blue-shifted glow.',
    everydayAnalogy:
      'Running through falling rain makes raindrops seem to come straight at your face instead of straight down.',
    realWorldFact:
      'Filmmakers use streaking starlines as creative visual shorthand so audiences immediately feel thrilling high-speed travel.',
    icon: '✦',
  },
  rocket_exhaust: {
    id: 'rocket_exhaust',
    term: 'Rocket Exhaust in Vacuum',
    shortLabel: 'Vacuum Plumes',
    simpleDefinition:
      'Real chemical rockets carry their own oxygen and burn in vacuum, creating wide, faint glowing plumes—though thick smoky flames are stylized for drama.',
    everydayAnalogy:
      'Without outside air squeezing a spray bottle mist into a narrow jet, the mist fans out wide into a soft cone.',
    realWorldFact:
      'When SpaceX or NASA rockets climb into upper space, you can watch their exhaust plume blossom into a giant translucent jellyfish!',
    icon: '🔥',
  },
};

export const GLOSSARY_ORDER = Object.keys(GLOSSARY_TERMS);
