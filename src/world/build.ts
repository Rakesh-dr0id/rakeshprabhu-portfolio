import { Color } from 'three';

/** One small block: where it sits, its colour, how much it glows, how big it is. */
export interface Piece {
  x: number; y: number; z: number;
  r: number; g: number; b: number;
  glow: number;
  size: number;
  /** 0..1, darker where neighbours crowd it. */
  shade: number;
  /** Free label an animated object can use to find its own pieces. */
  tag?: number;
  /** Moves with this group, an index into the object's `groups`. */
  group?: number;
  /** How far away a finger may land and still count, for small things. */
  reach?: number;
}

/** Pieces that move as one body: a tree in the wind, a letter that hops. */
export class Group {
  /** Three columns: where the body's own x, y and z point. */
  m = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  x = 0; y = 0; z = 0;
  constructor(public px = 0, public py = 0, public pz = 0) {}
  /** Lean front to back, then tip sideways, then turn. */
  set(turn: number, tip = 0, lean = 0, sx = 1, sy = sx, sz = sx) {
    const c = Math.cos(turn), s = Math.sin(turn), ct = Math.cos(tip), st = Math.sin(tip), cl = Math.cos(lean), sl = Math.sin(lean);
    const m = this.m;
    m[0] = ct * c * sx; m[1] = st * sx; m[2] = -ct * s * sx;
    m[3] = (-cl * st * c + sl * s) * sy; m[4] = cl * ct * sy; m[5] = (cl * st * s + sl * c) * sy;
    m[6] = (sl * st * c + cl * s) * sz; m[7] = -sl * ct * sz; m[8] = (-sl * st * s + cl * c) * sz;
  }
  /** Where a point of the body is now. */
  at(x: number, y: number, z: number): [number, number, number] {
    const m = this.m, a = x - this.px, b = y - this.py, c = z - this.pz;
    return [
      a * m[0] + b * m[3] + c * m[6] + this.px + this.x,
      a * m[1] + b * m[4] + c * m[7] + this.py + this.y,
      a * m[2] + b * m[5] + c * m[8] + this.pz + this.z,
    ];
  }
}

/** A number on a spring, for anything that should overshoot and settle. */
export class Spring {
  v = 0;
  constructor(public k = 160, public d = 9, public x = 0, public to = 0) {}
  step(dt: number) { this.v += ((this.to - this.x) * this.k - this.v * this.d) * dt; return (this.x += this.v * dt); }
}

const cache = new Map<string, [number, number, number]>();
export function rgb(hex: string): [number, number, number] {
  let c = cache.get(hex);
  if (!c) {
    const k = new Color(hex);
    c = [k.r, k.g, k.b];
    cache.set(hex, c);
  }
  return c;
}

/** What a shape says about a point: a colour, or null for empty air. */
export type Cell = string | { c: string; glow?: number; tag?: number } | null;

/**
 * Fill a box with pieces wherever `shape` returns a colour.
 * Pieces nobody could see (all six neighbours filled) are left out.
 */
export function solid(
  step: number,
  min: [number, number, number],
  max: [number, number, number],
  shape: (x: number, y: number, z: number) => Cell,
  gap = 0.93,
): Piece[] {
  const n = [0, 1, 2].map((a) => Math.max(1, Math.round((max[a] - min[a]) / step)));
  const [nx, ny, nz] = n;
  const at = (i: number, a: number) => (min[a] + max[a]) / 2 + (i - (n[a] - 1) / 2) * step;
  const cells: Cell[] = new Array(nx * ny * nz).fill(null);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) cells[id(i, j, k)] = shape(at(i, 0), at(j, 1), at(k, 2));
  const full = (i: number, j: number, k: number) =>
    i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz && cells[id(i, j, k)] !== null;

  const out: Piece[] = [];
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const cell = cells[id(i, j, k)];
        if (cell === null) continue;
        const sides =
          +full(i - 1, j, k) + +full(i + 1, j, k) + +full(i, j - 1, k) +
          +full(i, j + 1, k) + +full(i, j, k - 1) + +full(i, j, k + 1);
        if (sides === 6) continue;
        let near = 0;
        for (let c = -1; c <= 1; c++)
          for (let b = -1; b <= 1; b++)
            for (let a = -1; a <= 1; a++) near += +full(i + a, j + b, k + c);
        const o = typeof cell === 'string' ? { c: cell } : cell;
        const [r, g, b] = rgb(o.c);
        out.push({
          x: at(i, 0), y: at(j, 1), z: at(k, 2), r, g, b,
          glow: o.glow ?? 0, tag: o.tag, size: step * gap,
          shade: 1 - Math.max(0, near - 12) * 0.034,
        });
      }
  return out;
}

/** Build at the finest step that still fits in `budget` pieces. */
export function fit(budget: number, step: number, make: (step: number) => Piece[]): Piece[] {
  let out = make(step);
  for (let i = 0; i < 12 && out.length > budget; i++) {
    step *= 1.09;
    out = make(step);
  }
  return out.length > budget ? out.slice(0, budget) : out;
}

export const inBox = (
  x: number, y: number, z: number,
  cx: number, cy: number, cz: number, hx: number, hy: number, hz: number,
) => Math.abs(x - cx) <= hx && Math.abs(y - cy) <= hy && Math.abs(z - cz) <= hz;

/** Turn a word into a bitmap with the site's own typeface. */
export function bitmap(word: string, rows: number): boolean[][] {
  const k = 8;
  const size = rows * k * 1.42;
  const cv = document.createElement('canvas');
  const cx = cv.getContext('2d', { willReadFrequently: true })!;
  const font = `800 ${size}px "Anek Latin", "Anek Latin Fallback", system-ui, sans-serif`;
  cx.font = font;
  const gap = k * 1.15;
  const w = [...word].map((ch) => cx.measureText(ch).width);
  const cols = Math.ceil((w.reduce((a, b) => a + b, 0) + gap * word.length) / k) + 2;
  cv.width = cols * k;
  cv.height = Math.ceil(rows * 1.6) * k;
  cx.font = font;
  cx.fillStyle = '#fff';
  cx.textBaseline = 'alphabetic';
  let x = k;
  [...word].forEach((ch, i) => {
    cx.fillText(ch, x, rows * k * 1.3);
    x += w[i] + gap;
  });
  const px = cx.getImageData(0, 0, cv.width, cv.height).data;
  const out: boolean[][] = [];
  for (let r = 0; r * k < cv.height; r++) {
    const line: boolean[] = [];
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      for (let b = 0; b < k; b += 2)
        for (let a = 0; a < k; a += 2) sum += px[((r * k + b) * cv.width + c * k + a) * 4 + 3];
      line.push(sum / 16 > 122);
    }
    out.push(line);
  }
  const used = out.filter((l) => l.some(Boolean));
  const first = Math.min(...used.map((l) => l.indexOf(true)));
  const last = Math.max(...used.map((l) => l.lastIndexOf(true)));
  return used.map((l) => l.slice(first, last + 1));
}
