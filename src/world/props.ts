import { inBox, rgb, solid, type Group, type Piece } from './build';

/** Roadside things that more than one scene uses. All of them stand on y = 0. */

const put = (p: Partial<Piece> & { x: number; y: number; z: number }, hex: string): Piece => {
  const [r, g, b] = rgb(hex);
  return { r, g, b, glow: 0, size: 0.2, shade: 1, ...p };
};

/** A coconut tree. `lean` is how far its head ends up from its foot. */
export function palm(o: { x: number; z: number; h: number; lean: number; fine: boolean; group: number; turn?: number }): { tree: Piece[]; nuts: Piece[] } {
  const tree: Piece[] = [], nt = Math.round(o.h / 0.2), fronds = o.fine ? 8 : 7, along = o.fine ? 9 : 7;
  for (let i = 0; i <= nt; i++) {
    const t = i / nt;
    tree.push(put({ x: o.x + o.lean * t * t, y: 0.1 + t * o.h, z: o.z, size: 0.3 - t * 0.12, group: o.group }, i % 3 === 2 ? '#5d4030' : '#9a7350'));
  }
  const hx = o.x + o.lean, hy = 0.1 + o.h;
  const greens = ['#0f7a4a', '#19a05a', '#46c464', '#a6dc5a'];
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * Math.PI * 2 + (o.turn ?? 0.3), up = 0.5 + (f % 3) * 0.17, L = 1.62 - (f % 2) * 0.18;
    for (let i = 1; i <= along; i++) {
      const s = i / along, r = L * Math.pow(s, 0.9), y = hy + 0.12 + up * Math.sin(s * 2.3) - 0.95 * s * s;
      const w = 0.27 * Math.sin(Math.PI * Math.min(1, s * 0.82 + 0.1));
      tree.push(put({ x: hx + Math.cos(a) * r, y, z: o.z + Math.sin(a) * r, size: 0.17 - s * 0.06, group: o.group }, greens[Math.min(3, Math.floor(s * 3 + (f % 2)))]));
      if (i > 1) for (const q of [-1, 1])
        tree.push(put({ x: hx + Math.cos(a) * r - Math.sin(a) * w * q, y: y - w * 0.55, z: o.z + Math.sin(a) * r + Math.cos(a) * w * q, size: 0.15 - s * 0.05, group: o.group }, greens[Math.min(3, Math.floor(s * 2.4 + (f % 2)))]));
    }
  }
  const nuts = [0, 1, 2, 3].map((i) => {
    const a = i * 1.7 + 0.6;
    return put({ x: hx + Math.cos(a) * 0.24, y: hy - 0.16 - (i % 2) * 0.1, z: o.z + Math.sin(a) * 0.24, size: 0.3, reach: 0.5 }, i % 2 ? '#d98a2b' : '#7fae3a');
  });
  return { tree, nuts };
}

/** A tea stall with its tube light on. */
export function stall(x0: number, z0: number, step: number, group: number): Piece[] {
  return solid(step, [-1.1, 0, -0.6], [1.1, 2.1, 0.75], (x, y, z) => {
    const ax = Math.abs(x);
    if (y > 1.66 && y < 1.95 && z > -0.6 && y < 1.96 - (z + 0.6) * 0.2 && y > 1.76 - (z + 0.6) * 0.2) return Math.floor((x + 4) / (step * 2)) % 2 ? '#f0336b' : '#fff3dc';
    if (inBox(x, y, z, 0, 1.52, 0.42, 0.62, step * 0.52, step * 0.52)) return { c: '#d6fbff', glow: 1.7 };
    if (Math.abs(ax - 0.98) < step * 0.55 && (Math.abs(z - 0.42) < step * 0.55 || Math.abs(z + 0.42) < step * 0.55) && y < 1.7) return '#14535c';
    if (y < 0.72 && z > 0.15 && z < 0.55 && ax < 1.02) return y > 0.6 ? '#ffd48a' : Math.abs(((x * 1.6 + y * 1.6 + 8) % 1) - 0.5) < 0.24 ? '#ffb01f' : '#147f86';
    if (z < -0.36 && z > -0.36 - step && ax < 1 && y < 1.6) return '#0d3d47';
    if (y >= 0.72 && y < 1.0 && z > 0.18 && z < 0.44) {
      if (Math.abs(x + 0.62) < 0.16) return '#e7eef2';
      if (Math.abs(((x + 4) % 0.42) - 0.2) < 0.1 && x > -0.3) return x > 0.3 ? '#ff8a2a' : '#c26a2a';
    }
    return null;
  }).map((p) => ({ ...p, x: p.x + x0, z: p.z + z0, group }));
}

/** The white and yellow stone that counts kilometres. */
export function stone(x0: number, z0: number, step: number, group: number): Piece[] {
  return solid(step, [-0.35, 0, -0.16], [0.35, 0.95, 0.16], (x, y) => {
    if (Math.hypot(x, Math.max(0, y - 0.6)) > 0.34) return null;
    return y > 0.55 ? '#ffc61a' : Math.abs(y - 0.32) < 0.07 && Math.abs(x) < 0.2 ? '#1b1719' : '#fbf4e6';
  }).map((p) => ({ ...p, x: p.x + x0, z: p.z + z0, group }));
}

/** A paper kite and its tail; the first pieces are the paper. */
export function kite(group: number): Piece[] {
  const out: Piece[] = [], s = 0.15;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if (Math.abs(i) + Math.abs(j) > 3) continue;
    out.push(put({ x: i * s, y: j * s, z: 0, size: s * 0.95, glow: 0.35, group, reach: 0.6 }, j === 0 ? '#fff3dc' : (i >= 0) === (j > 0) ? '#f0336b' : '#35c4e8'));
  }
  for (let q = 0; q < 6; q++) out.push(put({ x: 0, y: -4 * s - q * 0.2, z: 0, size: 0.12 - q * 0.01, glow: 0.3, tag: 100 + q, reach: 0.5 }, q % 2 ? '#ffb01f' : '#f0336b'));
  return out;
}

export const marigolds = ['#ff6a00', '#ff9500', '#ffb700'];
export const dot = put;
