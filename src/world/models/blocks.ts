import * as THREE from 'three';
import type { Piece } from '../build';

/** Builds any finished model out of blocks: its surface, sampled into a grid. */
export function blocksOf(root: THREE.Object3D, most: number): Piece[] {
  root.updateMatrixWorld(true);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3();
  const tris: { p: Float32Array; area: number; r: number; g: number; b: number; lamp: boolean }[] = [];
  let area = 0;
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh) return;
    const m = o.material as THREE.MeshStandardMaterial;
    if (m.transparent || o.userData.bare) return;
    const g = o.geometry as THREE.BufferGeometry, P = g.getAttribute('position'), C = g.getAttribute('color'), I = g.index, tone = new THREE.Color(o.userData.tone ?? '#fff3dc');
    const n = I ? I.count : P.count, at = (i: number) => (I ? I.getX(i) : i);
    for (let i = 0; i < n; i += 3) {
      const [x, y, z] = [at(i), at(i + 1), at(i + 2)];
      a.fromBufferAttribute(P, x).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(P, y).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(P, z).applyMatrix4(o.matrixWorld);
      const s = ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() / 2;
      if (s < 1e-7) continue;
      area += s;
      tris.push({ p: new Float32Array([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z]), area: s, r: C ? C.getX(x) : tone.r, g: C ? C.getY(x) : tone.g, b: C ? C.getZ(x) : tone.b, lamp: m instanceof THREE.MeshBasicMaterial });
    }
  });
  const fill = (step: number) => {
    const cells = new Map<number, [number, number, number, number, number]>();
    let seed = 1;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const t of tris) {
      const want = (t.area / (step * step)) * 3, n = Math.floor(want) + (rand() < want % 1 ? 1 : 0), p = t.p;
      for (let i = 0; i < n; i++) {
        let u = rand(), v = rand(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
        const w = 1 - u - v, k = (q: number) => Math.floor((p[q] * w + p[q + 3] * u + p[q + 6] * v) / step) + 256;
        const id = k(0) * 262144 + k(1) * 512 + k(2), e = cells.get(id);
        if (e) { e[0] += t.r; e[1] += t.g; e[2] += t.b; e[3]++; e[4] += +t.lamp; } else cells.set(id, [t.r, t.g, t.b, 1, +t.lamp]);
      }
    }
    return cells;
  };
  let step = Math.max(0.045, Math.sqrt(area / most) * 0.8), cells = fill(step);
  for (let i = 0; i < 9 && cells.size > most; i++) cells = fill((step *= Math.max(1.05, Math.sqrt(cells.size / most) * 1.02)));
  return [...cells].map(([id, [r, g, b, n, lamp]]) => ({
    x: (Math.floor(id / 262144) - 255.5) * step, y: ((Math.floor(id / 512) % 512) - 255.5) * step, z: ((id % 512) - 255.5) * step,
    r: r / n, g: g / n, b: b / n, glow: lamp / n > 0.5 ? 1.2 : 0.06, size: step * 0.96, shade: 1,
  }));
}

/** The same for something painted on a canvas and cut out. */
export function blocksOfPaint(cv: HTMLCanvasElement, w: number, h: number, step: number): Piece[] {
  const nx = Math.max(1, Math.round(w / step)), ny = Math.max(1, Math.round(h / step)), small = document.createElement('canvas');
  small.width = nx; small.height = ny;
  const c = small.getContext('2d', { willReadFrequently: true })!; c.drawImage(cv, 0, 0, nx, ny);
  const d = c.getImageData(0, 0, nx, ny).data, out: Piece[] = [], k = new THREE.Color();
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const i = (y * nx + x) * 4;
    if (d[i + 3] < 110) continue;
    k.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace);
    out.push({ x: ((x + 0.5) / nx - 0.5) * w, y: (0.5 - (y + 0.5) / ny) * h, z: 0, r: k.r, g: k.g, b: k.b, glow: 0.25, size: step * 0.96, shade: 1 });
  }
  return out;
}
