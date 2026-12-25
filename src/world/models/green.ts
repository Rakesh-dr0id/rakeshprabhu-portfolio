import * as THREE from 'three';
import { ball, box, Kit, shaped } from './kit';

/** A coconut tree: ringed trunk, feathered fronds. Its foot is at the origin. */
export function palmModel(o: { h: number; lean: number; turn: number; fine: boolean; /** For the many trees along the road. */ sparse?: boolean }): THREE.Group {
  const k = new Kit(), top = new THREE.Vector3(o.lean, 0.1 + o.h, 0);
  // Trunk: swells at the foot and at every old leaf scar.
  const at = (t: number) => new THREE.Vector3(o.lean * t * t, t * (o.h + 0.12), 0);
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => at(i / 8)));
  const round = o.sparse ? 6 : 10, rings = Math.round(o.h * (o.sparse ? 1.6 : 5)), segs = rings * (o.fine ? 4 : o.sparse ? 2 : 3);
  const trunk = new THREE.TubeGeometry(curve, segs, 1, round), p = trunk.getAttribute('position'), c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, f = (t * rings) % 1;
    curve.getPointAt(t, c);
    const r = 0.125 - t * 0.055 + 0.07 * Math.exp(-t * 11) + 0.014 * (1 - f) * (1 - f);
    for (let j = 0; j <= round; j++) { const q = i * (round + 1) + j; v.fromBufferAttribute(p, q).sub(c).multiplyScalar(r).add(c); p.setXYZ(q, v.x, v.y, v.z); }
  }
  trunk.computeVertexNormals();
  k.add('matte', trunk, (_x, y) => (((y / (o.h + 0.12)) * rings) % 1 < 0.28 ? '#6d4c35' : '#a57c58'));
  k.add('matte', ball(0.15, 12), '#7b5a34', { x: top.x, y: top.y - 0.02, s: [1, 1.3, 1] });
  const wood = k.build();

  // Fronds hang off their own origin so the wind knows where the tips are.
  const leaves = new Kit(), fronds = o.fine ? 13 : o.sparse ? 9 : 11, n = o.fine ? 17 : o.sparse ? 6 : 13, wide = o.sparse ? 0.13 : 0.06, long = o.sparse ? 0.12 : 0.052;
  const greens = ['#0c6b3d', '#128a49', '#2fb457', '#7ccf4e'];
  for (let f = 0; f < fronds; f++) {
    const layer = f % 3, a = (f / fronds) * Math.PI * 2 + o.turn, L = 1.75 - layer * 0.16, up = [0.5, 0.85, 0.22][layer], drop = [1.05, 0.8, 1.3][layer];
    const spine = (s: number) => new THREE.Vector3(L * Math.pow(s, 0.94), up * Math.sin(s * 2.2) - drop * s * s, 0);
    const pos: number[] = [];
    const tri = (...q: THREE.Vector3[]) => { for (const e of q) pos.push(e.x, e.y, e.z); };
    for (let i = 0; i < n; i++) {
      const s = 0.1 + (i / n) * 0.9, b = spine(s), e = spine(Math.min(1.02, s + long));
      const len = 0.5 * Math.sin(Math.PI * Math.min(1, s * 0.8 + 0.16)) + 0.06;
      for (const side of [-1, 1]) {
        const sag = 0.45 + s * 0.35;
        const m = new THREE.Vector3(b.x + len * 0.34, b.y - len * 0.16 * sag, side * len * 0.55), tip = new THREE.Vector3(b.x + len * 0.62, b.y - len * 0.72 * sag, side * len);
        const m2 = m.clone().add(new THREE.Vector3(wide, 0, 0));
        tri(b, e, m2); tri(b, m2, m); tri(m, m2, tip);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    leaves.add('leaf', g, (x, _y, z) => greens[Math.min(3, Math.floor(Math.hypot(x, z) * 1.5 + (f % 2)))], { ry: a });
    leaves.add('leaf', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.3, 0.6, 1].map(spine)), o.sparse ? 5 : 10, 0.018, o.sparse ? 3 : 5), '#a5b64a', { ry: a });
  }
  const crown = leaves.build();
  crown.position.copy(top);
  const out = new THREE.Group();
  out.add(wood, crown);
  return out;
}

/** One coconut, still in its husk. */
export function nutModel(ripe: boolean): THREE.Group {
  const k = new Kit(), skin = ripe ? '#c77a24' : '#6fa534';
  k.add('paint', shaped(ball(0.215, 18), (p) => { const a = Math.atan2(p.z, p.x); const q = 1 + 0.07 * Math.cos(a * 3); p.x *= q; p.z *= q; p.y *= 1.12; }), (_x, y) => (y > 0.16 ? (ripe ? '#8d4d14' : '#a7c94f') : skin));
  k.add('matte', box(0.07, 0.04, 0.07, 0.015), '#5d4030', { y: 0.24 });
  return k.build();
}

/** One marigold: ruffled petals, drawn many times over. */
export function marigold(fine = false): THREE.BufferGeometry {
  const tone: number[] = [];
  const g = shaped(new THREE.IcosahedronGeometry(0.115, fine ? 5 : 3), (p) => {
    const l = p.length(), a = Math.atan2(p.z, p.x), b = Math.acos(p.y / l), q = Math.sin(a * 10 + b * 5) * Math.sin(b * 13);
    p.multiplyScalar(1 + 0.15 * q); p.y *= 0.78;
    // Deep between the petals, bright on their edges.
    const t = 0.62 + 0.38 * Math.min(1, Math.max(0, q + 0.6)); tone.push(t, t * t, t * t);
  });
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  return g;
}
