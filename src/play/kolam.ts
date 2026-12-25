/**
 * A sikku kolam: one looping line drawn around a grid of dots, the way it is
 * drawn in rice flour at the front door. It breaks up into one loop per dot,
 * so the drawing can grow a dot at a time.
 */
type P = [number, number];

/** The loop around the dot at column c, row r of an n by n grid, as four curves. */
function loop(c: number, r: number, n: number): [P, P, P, P][] {
  const open = [c < n - 1, r < n - 1, c > 0, r > 0]; // right, down, left, up
  const dir: P[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const s = Math.SQRT1_2;
  const at = dir.map(([x, y], i): P => (open[i] ? [x, y] : [x * 0.72, y * 0.72]));
  return dir.map((_, i) => {
    const j = (i + 1) % 4, a = at[i], b = at[j];
    const turn: P = [dir[j][0], dir[j][1]], away: P = [-dir[i][0], -dir[i][1]];
    // Where two loops meet the line crosses itself at a slant; elsewhere it rounds the dot.
    const out: P = open[i] ? [(turn[0] + away[0]) * s, (turn[1] + away[1]) * s] : turn;
    const back: P = open[j] ? [(turn[0] + away[0]) * s, (turn[1] + away[1]) * s] : away;
    const k = 0.42;
    return [a, [a[0] + out[0] * k, a[1] + out[1] * k], [b[0] - back[0] * k, b[1] - back[1] * k], b];
  });
}

/** Points along the loop, in units where dots are 2 apart and the grid is centred on 0. */
export function loopPoints(i: number, n: number, count: number): P[] {
  const c = i % n, r = Math.floor(i / n), q = loop(c, r, n), out: P[] = [];
  for (let m = 0; m < count; m++) {
    const f = (m / count) * 4, [a, b, d, e] = q[Math.floor(f)], t = f % 1, u = 1 - t;
    const x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * d[0] + t * t * t * e[0];
    const y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * d[1] + t * t * t * e[1];
    out.push([x + c * 2 - n + 1, y + r * 2 - n + 1]);
  }
  return out;
}

/** The same loop as an SVG path. */
export function loopPath(i: number, n: number): string {
  const c = (i % n) * 2 - n + 1, r = Math.floor(i / n) * 2 - n + 1;
  const f = ([x, y]: P) => `${(x + c).toFixed(3)} ${(y + r).toFixed(3)}`;
  return loop(i % n, Math.floor(i / n), n).map(([a, b, d, e], k) => `${k ? '' : `M${f(a)}`}C${f(b)} ${f(d)} ${f(e)}`).join('') + 'Z';
}
