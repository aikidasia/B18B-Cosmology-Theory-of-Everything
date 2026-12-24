export interface StarEntry {
  name?: string;
  ra: number; // hours
  dec: number; // degrees
  mag: number;
  color: string; // subtle spectral tint
}

export interface ConstellationDef {
  name: string;
  code: string;
  labelRa: number;
  labelDec: number;
  lines: Array<[[number, number], [number, number]]>; // [ra, dec] pairs
}

// Notable bright stars across the northern & equatorial Messier sky
export const BRIGHT_STARS: StarEntry[] = [
  // Orion
  { name: 'Betelgeuse', ra: 5.92, dec: 7.41, mag: 0.4, color: '#ffd4a3' },
  { name: 'Rigel', ra: 5.24, dec: -8.2, mag: 0.1, color: '#cfe4ff' },
  { name: 'Bellatrix', ra: 5.42, dec: 6.35, mag: 1.6, color: '#dbeaff' },
  { name: 'Saiph', ra: 5.8, dec: -9.67, mag: 2.1, color: '#dceaff' },
  { ra: 5.53, dec: -0.3, mag: 2.2, color: '#e6f0ff' }, // Mintaka
  { ra: 5.6, dec: -1.2, mag: 1.7, color: '#e6f0ff' }, // Alnilam
  { ra: 5.68, dec: -1.94, mag: 1.7, color: '#e6f0ff' }, // Alnitak

  // Canis Major & Minor
  { name: 'Sirius', ra: 6.75, dec: -16.72, mag: -1.4, color: '#d8ecff' },
  { name: 'Procyon', ra: 7.65, dec: 5.22, mag: 0.4, color: '#fff4dc' },

  // Taurus & Auriga
  { name: 'Aldebaran', ra: 4.6, dec: 16.51, mag: 0.9, color: '#ffcca0' },
  { name: 'Elnath', ra: 5.44, dec: 28.61, mag: 1.7, color: '#dcecff' },
  { name: 'Capella', ra: 5.28, dec: 46.0, mag: 0.1, color: '#fff3c4' },

  // Gemini
  { name: 'Castor', ra: 7.58, dec: 31.89, mag: 1.6, color: '#e8f1ff' },
  { name: 'Pollux', ra: 7.75, dec: 28.03, mag: 1.1, color: '#ffe1b5' },

  // Leo
  { name: 'Regulus', ra: 10.14, dec: 11.97, mag: 1.4, color: '#dcecff' },
  { name: 'Denebola', ra: 11.82, dec: 14.57, mag: 2.1, color: '#eef4ff' },
  { ra: 10.33, dec: 19.84, mag: 2.0, color: '#ffe3b3' }, // Algieba

  // Virgo & Bootes
  { name: 'Spica', ra: 13.42, dec: -11.16, mag: 1.0, color: '#cfe4ff' },
  { name: 'Arcturus', ra: 14.26, dec: 19.18, mag: 0.0, color: '#ffc98b' },

  // Ursa Major (Big Dipper)
  { name: 'Dubhe', ra: 11.06, dec: 61.75, mag: 1.8, color: '#ffe4ba' },
  { ra: 11.03, dec: 56.38, mag: 2.4, color: '#eef5ff' }, // Merak
  { ra: 11.9, dec: 53.69, mag: 2.4, color: '#eef5ff' }, // Phecda
  { ra: 12.26, dec: 57.03, mag: 3.3, color: '#eef5ff' }, // Megrez
  { ra: 12.9, dec: 55.96, mag: 1.8, color: '#eef5ff' }, // Alioth
  { ra: 13.4, dec: 54.93, mag: 2.2, color: '#eef5ff' }, // Mizar
  { name: 'Alkaid', ra: 13.79, dec: 49.31, mag: 1.9, color: '#dcecff' },

  // Polaris
  { name: 'Polaris', ra: 2.53, dec: 89.26, mag: 2.0, color: '#fff4d6' },

  // Cassiopeia & Perseus & Andromeda
  { ra: 0.15, dec: 59.15, mag: 2.3, color: '#eef4ff' }, // Caph
  { ra: 0.67, dec: 56.54, mag: 2.2, color: '#ffe3b5' }, // Schedar
  { ra: 0.94, dec: 60.72, mag: 2.2, color: '#dcecff' }, // Gamma Cas
  { ra: 1.43, dec: 60.24, mag: 2.7, color: '#eef4ff' }, // Ruchbah
  { ra: 1.91, dec: 63.67, mag: 3.4, color: '#dcecff' }, // Segin
  { name: 'Mirfak', ra: 3.41, dec: 49.86, mag: 1.8, color: '#fff3d2' },
  { name: 'Algol', ra: 3.14, dec: 40.96, mag: 2.1, color: '#dcecff' },
  { name: 'Alpheratz', ra: 0.14, dec: 29.09, mag: 2.1, color: '#dcecff' },
  { ra: 1.16, dec: 35.62, mag: 2.1, color: '#ffd3a0' }, // Mirach
  { ra: 2.06, dec: 42.33, mag: 2.1, color: '#ffd9a8' }, // Almach

  // Summer Triangle & Scorpius / Sagittarius
  { name: 'Vega', ra: 18.62, dec: 38.78, mag: 0.0, color: '#d8ecff' },
  { name: 'Deneb', ra: 20.69, dec: 45.28, mag: 1.3, color: '#e6f1ff' },
  { name: 'Altair', ra: 19.85, dec: 8.87, mag: 0.8, color: '#f2f6ff' },
  { name: 'Antares', ra: 16.49, dec: -26.43, mag: 1.0, color: '#ffad78' },
  { name: 'Shaula', ra: 17.56, dec: -37.1, mag: 1.6, color: '#dcecff' },
  { ra: 18.4, dec: -34.38, mag: 1.8, color: '#dcecff' }, // Kaus Australis
  { ra: 18.92, dec: -26.3, mag: 2.1, color: '#dcecff' }, // Nunki
  { ra: 16.69, dec: 31.6, mag: 2.8, color: '#fff0d0' }, // Kornephoros (Hercules)
];

export const CONSTELLATIONS: ConstellationDef[] = [
  {
    name: 'Orion',
    code: 'ORI',
    labelRa: 5.55,
    labelDec: 2.5,
    lines: [
      [[5.92, 7.41], [5.42, 6.35]],
      [[5.92, 7.41], [5.68, -1.94]],
      [[5.42, 6.35], [5.53, -0.3]],
      [[5.53, -0.3], [5.6, -1.2]],
      [[5.6, -1.2], [5.68, -1.94]],
      [[5.53, -0.3], [5.24, -8.2]],
      [[5.68, -1.94], [5.8, -9.67]],
      [[5.24, -8.2], [5.8, -9.67]],
    ],
  },
  {
    name: 'Ursa Major',
    code: 'UMA',
    labelRa: 12.1,
    labelDec: 58.8,
    lines: [
      [[11.06, 61.75], [11.03, 56.38]],
      [[11.03, 56.38], [11.9, 53.69]],
      [[11.9, 53.69], [12.26, 57.03]],
      [[12.26, 57.03], [11.06, 61.75]],
      [[12.26, 57.03], [12.9, 55.96]],
      [[12.9, 55.96], [13.4, 54.93]],
      [[13.4, 54.93], [13.79, 49.31]],
    ],
  },
  {
    name: 'Cassiopeia',
    code: 'CAS',
    labelRa: 1.0,
    labelDec: 63.0,
    lines: [
      [[0.15, 59.15], [0.67, 56.54]],
      [[0.67, 56.54], [0.94, 60.72]],
      [[0.94, 60.72], [1.43, 60.24]],
      [[1.43, 60.24], [1.91, 63.67]],
    ],
  },
  {
    name: 'Leo',
    code: 'LEO',
    labelRa: 10.8,
    labelDec: 16.5,
    lines: [
      [[10.14, 11.97], [10.33, 19.84]],
      [[10.33, 19.84], [10.28, 23.42]],
      [[10.28, 23.42], [9.76, 23.77]],
      [[10.33, 19.84], [11.24, 20.52]],
      [[11.24, 20.52], [11.82, 14.57]],
      [[11.82, 14.57], [11.24, 15.43]],
      [[11.24, 15.43], [10.14, 11.97]],
    ],
  },
  {
    name: 'Gemini',
    code: 'GEM',
    labelRa: 7.1,
    labelDec: 24.5,
    lines: [
      [[7.58, 31.89], [7.75, 28.03]],
      [[7.58, 31.89], [6.63, 25.13]],
      [[6.63, 25.13], [6.25, 22.51]],
      [[7.75, 28.03], [7.07, 20.57]],
      [[7.07, 20.57], [6.63, 16.4]],
    ],
  },
  {
    name: 'Taurus',
    code: 'TAU',
    labelRa: 4.7,
    labelDec: 20.5,
    lines: [
      [[5.44, 28.61], [4.6, 16.51]],
      [[4.6, 16.51], [4.33, 15.63]],
      [[4.33, 15.63], [4.48, 19.18]],
      [[4.48, 19.18], [5.63, 21.14]],
    ],
  },
  {
    name: 'Virgo',
    code: 'VIR',
    labelRa: 13.1,
    labelDec: -3.0,
    lines: [
      [[13.42, -11.16], [12.69, -1.45]],
      [[12.69, -1.45], [13.04, 10.96]],
      [[12.69, -1.45], [12.33, -0.67]],
      [[13.42, -11.16], [13.58, -0.6]],
    ],
  },
  {
    name: 'Scorpius',
    code: 'SCO',
    labelRa: 16.8,
    labelDec: -29.0,
    lines: [
      [[16.0, -22.62], [16.49, -26.43]],
      [[16.49, -26.43], [16.84, -34.29]],
      [[16.84, -34.29], [17.56, -37.1]],
    ],
  },
  {
    name: 'Sagittarius',
    code: 'SGR',
    labelRa: 18.6,
    labelDec: -28.0,
    lines: [
      [[18.4, -34.38], [18.47, -25.42]],
      [[18.47, -25.42], [18.92, -26.3]],
      [[18.92, -26.3], [19.04, -29.88]],
      [[19.04, -29.88], [18.4, -34.38]],
    ],
  },
  {
    name: 'Cygnus',
    code: 'CYG',
    labelRa: 20.3,
    labelDec: 41.0,
    lines: [
      [[20.69, 45.28], [20.37, 40.26]],
      [[20.37, 40.26], [19.51, 27.96]],
      [[19.75, 45.13], [20.37, 40.26]],
      [[20.37, 40.26], [20.77, 33.97]],
    ],
  },
  {
    name: 'Lyra',
    code: 'LYR',
    labelRa: 18.85,
    labelDec: 35.5,
    lines: [
      [[18.62, 38.78], [18.83, 33.36]],
      [[18.83, 33.36], [18.98, 32.69]],
      [[18.98, 32.69], [18.91, 36.9]],
      [[18.91, 36.9], [18.62, 38.78]],
    ],
  },
  {
    name: 'Andromeda',
    code: 'AND',
    labelRa: 1.2,
    labelDec: 38.5,
    lines: [
      [[0.14, 29.09], [1.16, 35.62]],
      [[1.16, 35.62], [2.06, 42.33]],
    ],
  },
  {
    name: 'Hercules',
    code: 'HER',
    labelRa: 16.9,
    labelDec: 33.0,
    lines: [
      [[16.69, 31.6], [16.71, 38.92]],
      [[16.71, 38.92], [17.25, 36.81]],
      [[17.25, 36.81], [17.17, 24.84]],
      [[17.17, 24.84], [16.69, 31.6]],
    ],
  },
];
