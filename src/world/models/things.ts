import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import glyphs from './glyphs.json';
import { paint, paints } from '@/play/paint';
import { ball, box, Kit, painted, panel, pipe, rod, shaped, slab, turned } from './kit';
import { loopPoints } from '@/play/kolam';

const G = glyphs as Record<string, { w: number; d: string }>;

/** A letter in the site's own typeface, cast thick and enamelled. Height 1, foot on y = 0, centred on x. */
export function letterModel(ch: string, height: number, width: number, depth: number, face: string, side: string): THREE.Group {
  const k = new Kit(), g = G[ch.toUpperCase()] ?? G.O;
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${g.d}"/></svg>`);
  // The outline as plain points, without the tiny steps that would tear a rounded edge.
  const tidy = (pts: THREE.Vector2[]) => { const o = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 0.004); while (o.length > 3 && o[0].distanceTo(o[o.length - 1]) < 0.004) o.pop(); return o; };
  const shapes = paths[0].toShapes().map((q) => { const s = new THREE.Shape(tidy(q.getPoints(14))); s.holes = q.holes.map((p) => new THREE.Path(tidy(p.getPoints(14)))); return s; });
  const box3 = new THREE.Box2();
  shapes.forEach((s) => s.getPoints(8).forEach((p) => box3.expandByPoint(p)));
  const w = box3.max.x - box3.min.x, h = box3.max.y - box3.min.y, sx = width / w, sy = height / h, cx = (box3.min.x + box3.max.x) / 2;
  const fit = (b: THREE.BufferGeometry) => { b.translate(-cx, -box3.min.y, 0); b.scale(sx, sy, 1); return b; };
  for (const s of shapes) {
    k.add('paint', fit(slab(s, depth, 0.045, 12)), side);
    // A brighter plate set into the front.
    const inner = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.025, bevelOffset: -0.05, bevelSegments: 3, curveSegments: 12 });
    k.add('paint', fit(inner), face, { z: depth / 2 - 0.004 });
  }
  return k.build();
}

/** A tea stall with a striped awning, a boiler, jars and a tube light. */
export function stallModel(): THREE.Group {
  const k = new Kit(), teal = '#0d6d74', wood = '#8a5a35';
  for (const x of [-0.98, 0.98]) for (const z of [-0.42, 0.42]) k.add('paint', box(0.09, 1.72, 0.09, 0.02), teal, { x, y: 0.86, z });
  // Awning: striped cloth, scalloped along the front.
  for (let i = 0; i < 11; i++) {
    const w = 2.4 / 11, x = -1.2 + (i + 0.5) * w, c = i % 2 ? '#fff3dc' : '#f2145a';
    k.add('matte', box(w, 0.035, 1.32, 0.012), c, { x, y: 1.86, z: 0.08, rx: 0.2 });
    k.add('matte', shaped(new THREE.CylinderGeometry(w / 2, w / 2, 0.028, 14, 1, false, 0, Math.PI), (p) => p), c, { x, y: 1.725, z: 0.73, rx: Math.PI / 2, rz: 0, ry: Math.PI / 2 });
  }
  // Counter with a painted front, shelves behind.
  k.add('paint', box(2.06, 0.62, 0.44, 0.03), teal, { y: 0.33, z: 0.34 });
  k.add('matte', box(2.16, 0.07, 0.54, 0.025), wood, { y: 0.69, z: 0.34 });
  const art = painted(320, 92, 1.4, (c, w, h) => {
    paint(c, w, h, { ...paints.lorry, base: '#ffb01f', trim: '#7c1440', dot: '#fff3dc' });
    c.fillStyle = '#3b0a1c'; c.font = '800 50px "Anek Latin", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('Tea ready', w / 2 - 6, h / 2 + 2);
  });
  k.keep(panel(1.92, 0.54, art, { y: 0.33, z: 0.565 }));
  k.add('matte', box(1.96, 1.24, 0.05, 0.01), '#0a3a44', { y: 1.0, z: -0.42 });
  for (const y of [1.02, 1.32]) k.add('matte', box(1.9, 0.045, 0.24, 0.012), wood, { y, z: -0.28 });
  const tins = ['#ffb01f', '#f2145a', '#35c4e8', '#fff3dc', '#46c464'];
  for (let i = 0; i < 9; i++) k.add('paint', rod(0.065, 0.15, 0.065, 14), tins[i % 5], { x: -0.8 + i * 0.2, y: 1.12, z: -0.28 });
  for (let i = 0; i < 8; i++) k.add('paint', box(0.13, 0.17, 0.1, 0.015), tins[(i * 3) % 5], { x: -0.76 + i * 0.21, y: 1.43, z: -0.28 });
  // Boiler: a brass drum with a lid and a tap.
  k.add('steel', turned([[0, 0], [0.17, 0], [0.18, 0.03], [0.18, 0.36], [0.16, 0.4], [0.08, 0.47], [0.03, 0.49], [0.03, 0.54], [0, 0.55]], 26), '#e8a63a', { x: -0.68, y: 0.725, z: 0.3 });
  k.add('steel', pipe([[-0.68, 0.84, 0.48], [-0.68, 0.84, 0.58], [-0.68, 0.79, 0.59]], 0.018, 8), '#e8a63a');
  // Glass jars of biscuits, and tea in small glasses.
  for (const [x, c] of [[0.36, '#d98b3a'], [0.62, '#f3c56b'], [0.86, '#a5522a']] as const) {
    k.add('matte', rod(0.082, 0.15, 0.082, 14), c, { x, y: 0.81, z: 0.26 });
    k.add('glass', rod(0.1, 0.25, 0.1, 18), '#fff', { x, y: 0.85, z: 0.26 });
    k.add('paint', rod(0.1, 0.05, 0.085, 18), '#f2145a', { x, y: 0.995, z: 0.26 });
  }
  for (let i = 0; i < 4; i++) {
    k.add('matte', rod(0.03, 0.075, 0.036, 12), '#b8703a', { x: -0.3 + i * 0.13, y: 0.765, z: 0.42 });
    k.add('glass', rod(0.035, 0.11, 0.043, 12), '#fff', { x: -0.3 + i * 0.13, y: 0.78, z: 0.42 });
  }
  // Bananas on a hook; the tube light.
  for (let i = 0; i < 9; i++) { const a = i * 0.72; k.add('paint', pipe([[0, 0, 0], [0.07, -0.05, 0], [0.09, -0.15, 0]], 0.024, 6, 6), '#ffcf33', { x: 0.84, y: 1.5 - (i % 3) * 0.08, z: 0.5, ry: a }); }
  k.add('steel', rod(0.008, 0.22), '#9aa', { x: 0.84, y: 1.58, z: 0.5 });
  k.add('matte', box(1.28, 0.05, 0.07, 0.02), '#eef4f5', { y: 1.63, z: 0.5 });
  k.add('lamp', rod(0.024, 1.2), '#d2f8ff', { y: 1.59, z: 0.51, rz: Math.PI / 2 });
  return k.build();
}

/** The stone that counts kilometres. */
export function stoneModel(): THREE.Group {
  const k = new Kit(), s = new THREE.Shape();
  s.moveTo(-0.33, 0); s.lineTo(-0.33, 0.6); s.absarc(0, 0.6, 0.33, Math.PI, 0, true); s.lineTo(0.33, 0); s.lineTo(-0.33, 0);
  k.add('paint', slab(s, 0.28, 0.035, 18), (_x, y) => (y > 0.56 ? '#ffb700' : '#f7f1e4'));
  const art = painted(120, 96, 2, (c, w, h) => { c.fillStyle = '#f7f1e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#17151b'; c.textAlign = 'center'; c.font = '700 26px "Anek Latin", sans-serif'; c.fillText('Chennai', w / 2, 38); c.font = '800 40px "Anek Latin", sans-serif'; c.fillText('0', w / 2, 78); });
  k.keep(panel(0.5, 0.4, art, { y: 0.3, z: 0.143 }));
  return k.build();
}

const steelCup = '#eef3f6';
/** The tumbler, standing on y = 0. */
export function tumblerModel(): THREE.Group {
  const k = new Kit();
  k.add('steel', turned([[0, 0], [0.2, 0], [0.215, 0.02], [0.245, 0.6], [0.31, 0.68], [0.315, 0.7], [0.3, 0.7], [0.235, 0.61], [0.2, 0.05], [0, 0.04]], 36), steelCup);
  k.add('matte', turned([[0, 0.565], [0.1, 0.575], [0.2, 0.56], [0.232, 0.55]], 28), (x, _y, z) => (Math.hypot(x, z) < 0.15 ? '#d9a877' : '#8a4f28'));
  for (let i = 0; i < 7; i++) k.add('matte', ball(0.02 + (i % 3) * 0.008, 8), '#f0d2a8', { x: Math.cos(i * 2.4) * 0.1, y: 0.572, z: Math.sin(i * 2.4) * 0.1, s: [1, 0.5, 1] });
  return k.build();
}
/** The davara, the wide cup it stands in. */
export function davaraModel(): THREE.Group {
  const k = new Kit();
  k.add('steel', turned([[0, 0], [0.32, 0], [0.34, 0.02], [0.38, 0.2], [0.47, 0.255], [0.475, 0.275], [0.455, 0.275], [0.365, 0.22], [0.325, 0.05], [0, 0.04]], 40), steelCup);
  return k.build();
}

/** Paper kite: two tones, bamboo cross. Centre at the origin, facing +z. */
export function kiteModel(): THREE.Group {
  const k = new Kit(), r = 0.52;
  const leaf = (pts: [number, number][], c: string) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, y]) => [x, y, -0.35 * x * x]), 3));
    g.computeVertexNormals();
    k.add('leaf', g, c);
  };
  const N = 6;
  for (const [sx, sy, c] of [[-1, 1, '#f2145a'], [1, 1, '#0fb0e6'], [-1, -1, '#0fb0e6'], [1, -1, '#f2145a']] as const)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * r, b = ((i + 1) / N) * r;
      const q: [number, number][] = [[sx * a, 0], [sx * b, 0], [sx * b, sy * (r - b)], [sx * a, 0], [sx * b, sy * (r - b)], [sx * a, sy * (r - a)]];
      leaf(sx * sy > 0 ? q : [q[0], q[2], q[1], q[3], q[5], q[4]], c);
    }
  k.add('matte', rod(0.012, r * 2, 0.012, 6), '#e9c27a', { z: 0.012 });
  k.add('matte', pipe([[-r, 0, -0.35 * r * r + 0.012], [0, 0, 0.012], [r, 0, -0.35 * r * r + 0.012]], 0.012, 14, 6), '#e9c27a');
  return k.build();
}

/** The yard: red earth, a ring of road, grass at the edge. An ellipse, top at y = 0. */
export function yardModel(a: number, b: number, road: { a: number; b: number; w: number }, accent?: string): THREE.Group {
  const k = new Kit(), out = new THREE.Shape();
  out.absellipse(0, 0, a, b, 0, Math.PI * 2, false, 0);
  const g = slab(out, 0.5, 0.12, 48, 3);
  g.rotateX(-Math.PI / 2);
  k.add('matte', g, (_x, y) => (y > -0.12 ? '#a2492c' : y > -0.3 ? '#813524' : '#5a241d'), { y: -0.25 });
  const px = accent ? 512 : 1024, map = painted(px, px, 1, (c) => {
    const X = (x: number) => (x / a / 2 + 0.5) * px, Y = (z: number) => (z / b / 2 + 0.5) * px, sx = px / a / 2, sy = px / b / 2;
    const e = (ra: number, rb: number) => { c.beginPath(); c.ellipse(px / 2, px / 2, ra * sx, rb * sy, 0, 0, 7); };
    const earth = c.createRadialGradient(px / 2, px / 2, 60, px / 2, px / 2, px / 2);
    earth.addColorStop(0, '#c4623a'); earth.addColorStop(0.55, '#ad4f30'); earth.addColorStop(1, '#8e3d28');
    c.fillStyle = earth; c.fillRect(0, 0, px, px);
    // Broom marks in the swept earth.
    for (let i = 0; i < 900; i++) { const t = i * 2.39996, r = Math.sqrt(i / 900) * px * 0.52; c.strokeStyle = i % 2 ? 'rgba(255,205,160,.10)' : 'rgba(70,16,10,.12)'; c.lineWidth = 2; c.beginPath(); c.arc(px / 2 + Math.cos(t) * r, px / 2 + Math.sin(t) * r, 22, t, t + 0.9); c.stroke(); }
    const lane = (w: number, col: string, dash: number[] = []) => { c.strokeStyle = col; c.lineWidth = w * sx; c.setLineDash(dash); e(road.a, road.b); c.stroke(); c.setLineDash([]); };
    if (accent) { lane(road.w + 0.1, 'rgba(60,14,12,.4)'); lane(road.w, accent); return; }
    lane(road.w + 0.34, 'rgba(60,14,12,.35)'); lane(road.w + 0.16, '#d9a06a'); lane(road.w, '#35333e');
    for (let i = 0; i < 1600; i++) { const t = i * 2.39996, q = ((i * 37) % 100) / 100 - 0.5; c.fillStyle = i % 3 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.16)'; c.fillRect(X(Math.cos(t) * (road.a + q * road.w * 0.95)), Y(Math.sin(t) * (road.b + q * road.w * 0.95)), 3, 3); }
    lane(0.06, '#ffe9b8', [30, 26]);
  });
  const top = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
  top.rotation.x = -Math.PI / 2; top.scale.set(a - 0.1, b - 0.1, 1); top.position.y = 0.004; top.receiveShadow = true;
  k.keep(top);
  // Tufts of grass around the rim.
  for (let i = 0; i < 74; i++) {
    const t = (i / 74) * Math.PI * 2 + Math.sin(i * 9) * 0.05, r = 0.955 + Math.sin(i * 5.3) * 0.018, h = 0.13 + Math.abs(Math.sin(i * 3.7)) * 0.14;
    for (let q = 0; q < 3; q++) k.add('matte', new THREE.ConeGeometry(0.035, h, 4), q ? '#2fa055' : '#7ccf4e', { x: Math.cos(t + q * 0.012) * a * r, y: h / 2 - 0.02, z: Math.sin(t + q * 0.012) * b * r, rz: (q - 1) * 0.35, rx: Math.sin(i + q) * 0.3 });
  }
  return k.build();
}

/** Kolam loops as flat ribbons of rice flour, one mesh per dot. */
export function kolamModel(unit: number, z0: number): { loops: THREE.Mesh[]; dots: THREE.Mesh; group: THREE.Group } {
  const group = new THREE.Group();
  const mat = () => new THREE.MeshStandardMaterial({ color: '#fdf6e8', roughness: 0.95, emissive: '#fdf6e8', emissiveIntensity: 0.18 });
  const loops = Array.from({ length: 9 }, (_, i) => {
    const pts = loopPoints(i, 3, 40).map(([x, z]) => new THREE.Vector3(x * unit, 0, z0 + z * unit));
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.3), 90, 0.034, 6, true);
    g.scale(1, 0.45, 1); g.translate(0, 0.018, 0);
    const m = new THREE.Mesh(g, mat());
    m.receiveShadow = true; group.add(m);
    return m;
  });
  const k = new Kit();
  for (let i = 0; i < 9; i++) k.add('matte', ball(0.055, 12), '#fdf6e8', { x: ((i % 3) - 1) * 2 * unit, y: 0.02, z: z0 + (Math.floor(i / 3) - 1) * 2 * unit, s: [1, 0.45, 1] });
  const dots = k.build().children[0] as THREE.Mesh;
  group.add(dots);
  return { loops, dots, group };
}
