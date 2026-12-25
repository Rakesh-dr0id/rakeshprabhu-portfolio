import * as THREE from 'three';

/**
 * One road through the whole site. Every section is a stop on it; scrolling
 * drives from one to the next. The road always moves on in x, so where it is
 * at any x is a plain lookup.
 */
export const GAP = 25;
export interface Stop { x: number; z: number; /** Where the auto waits, along the road. */ park: number; /** The road runs straight through this stop at this slope. */ through?: number }

const drift = [0, -4, 3, -1, -5, 2, -4, 3, 0, -3, 2];
/** The road passes in front of the first and last stop, and behind all the others. */
const LANE = 3.45, BEHIND = -4.15;

export class Rail {
  readonly stops: Stop[];
  private knots: { x: number; z: number; m: number }[] = [];
  readonly end: number;

  constructor(count: number, through: number, slope: number, park: (i: number) => number) {
    this.stops = Array.from({ length: count }, (_, i) => ({ x: i * GAP, z: i === count - 1 ? 0 : drift[i % drift.length], park: park(i), through: i === through ? slope : undefined }));
    const k = this.knots, lane = (i: number) => (i === 0 || i === count - 1 ? LANE : i === through ? 0 : BEHIND);
    k.push({ x: -40, z: LANE + 5, m: 0 });
    this.stops.forEach((s, i) => {
      if (s.through !== undefined) k.push({ x: s.x - 6, z: s.z - 6 * s.through, m: s.through }, { x: s.x + 6, z: s.z + 6 * s.through, m: s.through });
      else k.push({ x: s.x - 4, z: s.z + lane(i), m: 0 }, { x: s.x + 5, z: s.z + lane(i), m: 0 });
      // A bend between stops, left and right in turn.
      if (i < count - 1) { const n = this.stops[i + 1]; k.push({ x: s.x + GAP / 2, z: (s.z + lane(i) + n.z + lane(i + 1)) / 2 + (i % 2 ? 2.6 : -2.6), m: (n.z + lane(i + 1) - s.z - lane(i)) / GAP * 0.6 }); }
    });
    this.end = (count - 1) * GAP;
    k.push({ x: this.end + 40, z: LANE - 6, m: 0 });
  }
  /** The road's z at x, and its slope. */
  at(x: number): { z: number; m: number } {
    const k = this.knots;
    let i = 0;
    while (i < k.length - 2 && k[i + 1].x < x) i++;
    const a = k[i], b = k[i + 1], h = b.x - a.x, t = Math.min(1, Math.max(0, (x - a.x) / h)), t2 = t * t, t3 = t2 * t;
    return {
      z: (2 * t3 - 3 * t2 + 1) * a.z + (t3 - 2 * t2 + t) * h * a.m + (3 * t2 - 2 * t3) * b.z + (t3 - t2) * h * b.m,
      m: ((6 * t2 - 6 * t) * a.z) / h + (3 * t2 - 4 * t + 1) * a.m + ((6 * t - 6 * t2) * b.z) / h + (3 * t2 - 2 * t) * b.m,
    };
  }
  /** How far a point is from the middle of the road. */
  off(x: number, z: number) { const r = this.at(x); return Math.abs(z - r.z) / Math.sqrt(1 + r.m * r.m); }
  /** Where the auto is after `s` stops, 2.5 meaning halfway between two and three. */
  x(s: number) {
    const i = Math.max(0, Math.min(this.stops.length - 1, Math.floor(s))), a = this.stops[i], b = this.stops[Math.min(this.stops.length - 1, i + 1)], t = Math.min(1, Math.max(0, s - i));
    const e = t * t * (3 - 2 * t);
    return a.x + a.park + (b.x + b.park - a.x - a.park) * (e * 0.5 + t * 0.5);
  }
  /** Room for fields and houses: 0 on the road and in the yards, 1 well clear of both. */
  free(x: number, z: number, road = 1.35, yard = 4.5) {
    const i = Math.max(0, Math.min(this.stops.length - 1, Math.round(x / GAP))), s = this.stops[i];
    const ends = i === 0 || i === this.stops.length - 1;
    const d = s.through === undefined ? Math.hypot((x - s.x) / (ends ? 1.32 : 1), z - s.z - (ends ? 0.25 : 0)) - yard : 9;
    return Math.max(0, Math.min(1, Math.min(this.off(x, z) - road, d) * 1.6));
  }
}

/** The hours of one night, from sunset to sunrise. */
interface Hour { at: number; top: string; mid: string; low: string; sun: number; stars: number; moon: number; key: string; keyPower: number; fill: string; ground: string; fog: number; sunTone: string }
const hours: Hour[] = [
  { at: 0, top: '#1a1440', mid: '#8a2f55', low: '#ff8a3c', sun: 0.05, stars: 0.25, moon: 0, key: '#fff0d8', keyPower: 4.2, fill: '#ffb59a', ground: '#4a1c22', fog: 0.012, sunTone: '#ffb347' },
  { at: 0.13, top: '#0f1440', mid: '#3d3a8c', low: '#e0708c', sun: -0.14, stars: 0.5, moon: 0, key: '#ffe8dc', keyPower: 3.7, fill: '#a9a6ff', ground: '#22203f', fog: 0.014, sunTone: '#ff7a5a' },
  { at: 0.27, top: '#0a0f2e', mid: '#262c6b', low: '#7b5bb0', sun: -0.3, stars: 0.8, moon: 0.2, key: '#e9e6ff', keyPower: 3.4, fill: '#8f9cff', ground: '#181a38', fog: 0.016, sunTone: '#ff7a5a' },
  { at: 0.4, top: '#080a1f', mid: '#2a1a40', low: '#b5553c', sun: -0.3, stars: 0.9, moon: 0.6, key: '#ffe6cf', keyPower: 3.5, fill: '#b08cc8', ground: '#2a161e', fog: 0.015, sunTone: '#ff7a5a' },
  { at: 0.6, top: '#05070f', mid: '#1a1533', low: '#5b3560', sun: -0.3, stars: 1, moon: 1, key: '#e6ecff', keyPower: 3.3, fill: '#8a90d8', ground: '#1c1424', fog: 0.017, sunTone: '#ff7a5a' },
  { at: 0.77, top: '#060b12', mid: '#1d2d3a', low: '#54747c', sun: -0.3, stars: 0.35, moon: 1, key: '#dcecff', keyPower: 3.2, fill: '#8fb4c4', ground: '#16222a', fog: 0.02, sunTone: '#ff7a5a' },
  { at: 0.89, top: '#0c2440', mid: '#2b6f86', low: '#e79a8c', sun: -0.1, stars: 0.35, moon: 0.3, key: '#fff0e2', keyPower: 3.6, fill: '#a8d8d8', ground: '#1c3a3a', fog: 0.016, sunTone: '#ff9a6a' },
  { at: 1, top: '#1f5fb8', mid: '#ff8f6a', low: '#ffd98a', sun: 0.055, stars: 0, moon: 0, key: '#fff3da', keyPower: 4.8, fill: '#ffd8c0', ground: '#5a3a2a', fog: 0.011, sunTone: '#fff0b0' },
];
const tones = ['top', 'mid', 'low', 'key', 'fill', 'ground', 'sunTone'] as const, sizes = ['sun', 'stars', 'moon', 'keyPower', 'fog'] as const;
export type Sky = Record<(typeof tones)[number], THREE.Color> & Record<(typeof sizes)[number], number>;
export const newSky = (): Sky => ({ top: new THREE.Color(), mid: new THREE.Color(), low: new THREE.Color(), key: new THREE.Color(), fill: new THREE.Color(), ground: new THREE.Color(), sunTone: new THREE.Color(), sun: 0, stars: 0, moon: 0, keyPower: 0, fog: 0 });
const mixer = new THREE.Color();
/** What the sky looks like `u` of the way through the night. */
export function skyAt(u: number, out: Sky) {
  let i = 0;
  while (i < hours.length - 2 && hours[i + 1].at < u) i++;
  const a = hours[i], b = hours[i + 1], t = Math.max(0, Math.min(1, (u - a.at) / (b.at - a.at)));
  for (const k of tones) out[k].set(a[k]).lerp(mixer.set(b[k]), t);
  for (const k of sizes) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}
