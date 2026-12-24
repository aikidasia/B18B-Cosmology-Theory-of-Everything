import { SkyCoords } from '../types';

export const OBSERVER_LAT_DEG = 34.0; // Ideal mid-northern Messier Marathon latitude
export const DUSK_LST_HOURS = 5.8; // Late March astronomical dusk (~19:30 local)
export const DAWN_LST_HOURS = 16.8; // Late March astronomical dawn (~06:30 local)
export const LST_SPAN_HOURS = DAWN_LST_HOURS - DUSK_LST_HOURS; // 11 hours of sky rotation

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function wrapHours(h: number): number {
  let v = h % 24;
  if (v < 0) v += 24;
  return v;
}

export function wrapHourAngle(ha: number): number {
  let v = ((ha + 12) % 24 + 24) % 24 - 12;
  return v;
}

/**
 * Convert equatorial (RA in hours, Dec in degrees) to horizontal (Alt, Az in degrees)
 * for the observer's latitude and current Local Sidereal Time (LST in hours).
 */
export function raDecToAltAz(
  raHours: number,
  decDeg: number,
  lstHours: number,
  latDeg: number = OBSERVER_LAT_DEG
): SkyCoords {
  const haHours = wrapHourAngle(lstHours - raHours);
  const ha = haHours * 15 * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;

  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const cosAlt = Math.cos(altRad);
  let azDeg = 0;
  if (Math.abs(cosAlt) > 1e-6) {
    const sinAz = (-Math.sin(ha) * Math.cos(dec)) / cosAlt;
    const cosAz = (Math.sin(dec) - Math.sin(lat) * sinAlt) / (Math.cos(lat) * cosAlt);
    azDeg = (Math.atan2(sinAz, cosAz) * RAD2DEG + 360) % 360;
  }

  return {
    alt: altRad * RAD2DEG,
    az: azDeg,
    hourAngle: haHours,
  };
}

/**
 * Convert horizontal (Alt, Az in degrees) back to equatorial (RA hours, Dec degrees).
 */
export function altAzToRaDec(
  altDeg: number,
  azDeg: number,
  lstHours: number,
  latDeg: number = OBSERVER_LAT_DEG
): { ra: number; dec: number } {
  const alt = altDeg * DEG2RAD;
  const az = azDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;

  const sinDec = Math.sin(alt) * Math.sin(lat) + Math.cos(alt) * Math.cos(lat) * Math.cos(az);
  const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));
  const cosDec = Math.cos(decRad);

  let haHours = 0;
  if (Math.abs(cosDec) > 1e-6) {
    const sinHa = (-Math.sin(az) * Math.cos(alt)) / cosDec;
    const cosHa = (Math.sin(alt) - Math.sin(lat) * sinDec) / (Math.cos(lat) * cosDec);
    haHours = (Math.atan2(sinHa, cosHa) * RAD2DEG) / 15;
  }

  const ra = wrapHours(lstHours - haHours);
  return { ra, dec: decRad * RAD2DEG };
}

/**
 * Project Alt/Az onto normalized all-sky dome coordinates [-1, 1].
 * Standard sky-atlas orientation: North = Top (y = -1), East = Left (x = -1),
 * South = Bottom (y = +1), West = Right (x = +1) — looking UP at the night sky!
 * Zenith (alt = 90°) is at (0, 0); Horizon (alt = 0°) is at radius = 1.
 */
export function projectAltAzToDome(altDeg: number, azDeg: number): { nx: number; ny: number; r: number } {
  const r = (90 - altDeg) / 90;
  const azRad = azDeg * DEG2RAD;
  // East (az=90) -> left (-x), West (az=270) -> right (+x), North (az=0) -> top (-y)
  const nx = -r * Math.sin(azRad);
  const ny = -r * Math.cos(azRad);
  return { nx, ny, r };
}

/**
 * Inverse projection from normalized dome coordinates [-1, 1] to Alt/Az.
 */
export function domeToAltAz(nx: number, ny: number): { alt: number; az: number } {
  const r = Math.min(1, Math.hypot(nx, ny));
  const alt = Math.max(0, 90 * (1 - r));
  const az = (Math.atan2(-nx, -ny) * RAD2DEG + 360) % 360;
  return { alt, az };
}

export function formatRA(raHours: number): string {
  const wrapped = wrapHours(raHours);
  const h = Math.floor(wrapped);
  const m = Math.floor((wrapped - h) * 60);
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
}

export function formatDec(decDeg: number): string {
  const sign = decDeg >= 0 ? '+' : '−';
  const abs = Math.abs(decDeg);
  const d = Math.floor(abs);
  const m = Math.floor((abs - d) * 60);
  return `${sign}${String(d).padStart(2, '0')}° ${String(m).padStart(2, '0')}′`;
}

export function formatClockTime(nightProgress: number): string {
  // 19:30 (19.5) at dusk -> 06:30 (30.5 % 24) at dawn
  const totalHours = (19.5 + nightProgress * 11.0) % 24;
  const h = Math.floor(totalHours);
  const m = Math.floor((totalHours - h) * 60);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export interface RankInfo {
  title: string;
  badgeText: string;
  subtitle: string;
  tier: 'grand' | 'master' | 'navigator' | 'explorer' | 'stargazer';
}

export function computeMarathonRank(loggedCount: number): RankInfo {
  if (loggedCount >= 110) {
    return {
      title: 'Grand Astronomer',
      badgeText: 'ALL 110 MESSIER OBJECTS LOGGED',
      subtitle: 'You conquered the entire Messier Marathon from dusk to dawn!',
      tier: 'grand',
    };
  }
  if (loggedCount >= 80) {
    return {
      title: 'Messier Master',
      badgeText: 'DEEP-SKY MARATHON VETERAN',
      subtitle: 'An extraordinary night of cosmic discovery across the heavens.',
      tier: 'master',
    };
  }
  if (loggedCount >= 45) {
    return {
      title: 'Celestial Navigator',
      badgeText: 'OBSERVATORY NAVIGATOR',
      subtitle: 'Skilled with coordinates, star charts, and deep-sky classification.',
      tier: 'navigator',
    };
  }
  if (loggedCount >= 15) {
    return {
      title: 'Deep-Sky Explorer',
      badgeText: 'BACKYARD OBSERVER',
      subtitle: 'You charted nebulae, galaxies, and clusters across the rotating sky.',
      tier: 'explorer',
    };
  }
  return {
    title: 'Novice Stargazer',
    badgeText: 'FIRST LIGHT LOGGED',
    subtitle: 'Your journey through the Messier Catalog has begun!',
    tier: 'stargazer',
  };
}
