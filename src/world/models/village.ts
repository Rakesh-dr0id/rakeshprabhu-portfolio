import * as THREE from 'three';
import { ball, box, Kit, painted, panel, pipe, rod, shaped, turned, type At } from './kit';

/** Houses and the people who live in them. Walls are left white so every house can take its own colour. */

const wood = '#7a4526', cream = '#fff3dc', lamp = '#ffb24a', tube = '#ffe2a0';
const cube = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

function window3(k: Kit, x: number, y: number, z: number, frame: string, shut: string) {
  k.add('lamp', cube(0.46, 0.44, 0.02), lamp, { x, y, z });
  k.add('matte', cube(0.56, 0.05, 0.08), frame, { x, y: y + 0.24, z: z + 0.02 }).add('matte', cube(0.6, 0.05, 0.12), frame, { x, y: y - 0.24, z: z + 0.03 });
  for (const s of [-1, 1]) k.add('matte', cube(0.05, 0.48, 0.08), frame, { x: x + s * 0.25, y, z: z + 0.02 }).add('matte', cube(0.24, 0.44, 0.025), shut, { x: x + s * 0.39, y, z: z + 0.06, ry: s * -0.35 });
  for (let i = -1; i <= 1; i++) k.add('matte', cube(0.018, 0.44, 0.02), '#2b2330', { x: x + i * 0.12, y, z: z + 0.03 });
}
function door(k: Kit, x: number, z: number, tone: string, y = 0) {
  k.add('matte', cube(0.62, 1.04, 0.05), wood, { x, y: y + 0.52, z }).add('matte', cube(0.5, 0.96, 0.06), tone, { x, y: y + 0.48, z: z + 0.01 });
  for (const s of [-1, 1]) for (const q of [0.24, 0.68]) k.add('matte', cube(0.17, 0.3, 0.02), wood, { x: x + s * 0.12, y: y + q, z: z + 0.045 });
  k.add('steel', ball(0.025, 6), '#ffd98a', { x: x + 0.03, y: y + 0.5, z: z + 0.06 });
  // Mango leaves and marigolds over the door.
  for (let i = 0; i < 9; i++) k.add('matte', new THREE.ConeGeometry(0.035, 0.12, 4), i % 2 ? '#ff8a12' : '#2f9a4a', { x: x - 0.3 + i * 0.075, y: y + 1.05 - Math.sin((i / 8) * Math.PI) * 0.05, z: z + 0.06, rx: Math.PI });
}
const steps = (k: Kit, x: number, z: number, w = 0.8) => { k.add('matte', cube(w, 0.1, 0.3), '#c9b79a', { x, y: 0.05, z: z + 0.15 }).add('matte', cube(w * 0.8, 0.1, 0.16), '#d8c8ac', { x, y: 0.14, z: z + 0.08 }); };

/** A flat-roofed house: parapet, water tank, washing on the line. */
function terrace(): [Kit, Kit] {
  const wall = new Kit(), k = new Kit();
  wall.add('matte', cube(2.5, 1.5, 1.9), '#ffffff', { y: 0.75 }).add('matte', cube(1.05, 0.95, 1.1), '#ffffff', { x: -0.55, y: 1.98, z: -0.28 });
  k.add('matte', cube(2.54, 0.34, 1.94), '#8c3f35', { y: 0.17 }).add('matte', cube(2.72, 0.09, 2.2), cream, { y: 1.52, z: 0.04 }).add('matte', cube(1.2, 0.08, 1.24), cream, { x: -0.55, y: 2.48, z: -0.28 });
  door(k, 0.62, 0.96, '#1f7f86'); steps(k, 0.62, 0.96); window3(k, -0.5, 0.86, 0.96, cream, '#1f7f86'); window3(k, -0.55, 2.0, 0.28, cream, '#c2385a');
  k.add('matte', cube(1.0, 0.05, 0.42), cream, { x: 0.62, y: 1.18, z: 1.12, rx: 0.12 }).add('matte', cube(0.9, 0.05, 0.36), cream, { x: -0.5, y: 1.24, z: 1.1, rx: 0.12 });
  // Parapet with little gaps, all the way round.
  for (let i = 0; i < 9; i++) k.add('matte', cube(0.07, 0.22, 0.07), cream, { x: -0.02 + i * 0.16, y: 1.66, z: 1.06 });
  k.add('matte', cube(1.45, 0.06, 0.1), cream, { x: 0.62, y: 1.79, z: 1.06 });
  for (let i = 0; i < 7; i++) k.add('matte', cube(0.07, 0.22, 0.07), cream, { x: 1.28, y: 1.66, z: -0.84 + i * 0.3 });
  k.add('matte', cube(0.1, 0.06, 1.98), cream, { x: 1.28, y: 1.79, z: 0.08 });
  k.add('matte', turned([[0, 0], [0.27, 0], [0.29, 0.06], [0.27, 0.12], [0.29, 0.2], [0.27, 0.28], [0.28, 0.42], [0.12, 0.52], [0.12, 0.57], [0, 0.57]], 14), '#1b1a20', { x: 0.88, y: 1.62, z: -0.55 });
  k.add('matte', rod(0.02, 0.75, 0.02, 5), '#8d8f98', { x: 0.08, y: 1.94, z: 0.62 }).add('matte', rod(0.02, 0.75, 0.02, 5), '#8d8f98', { x: 1.18, y: 1.94, z: 0.62 }).add('matte', pipe([[0.08, 2.28, 0.62], [0.63, 2.2, 0.62], [1.18, 2.28, 0.62]], 0.008, 6, 4), cream);
  for (const [i, c] of ['#ff5c86', '#ffd23f', '#35c4e8', '#fff3dc'].entries()) k.add('matte', shaped(new THREE.BoxGeometry(0.2, 0.34 + (i % 2) * 0.1, 0.015, 3, 3, 1), (p) => { p.z += Math.sin(p.x * 14 + p.y * 7) * 0.025; }), c, { x: 0.24 + i * 0.25, y: 2.03, z: 0.62 });
  return [wall, k];
}

/** An older house: red tiles, a deep porch on turned posts, a bench to sit out on. */
function tiled(): [Kit, Kit] {
  const wall = new Kit(), k = new Kit();
  wall.add('matte', cube(2.8, 1.3, 1.5), '#ffffff', { y: 0.85, z: -0.35 });
  const gable = new THREE.BufferGeometry(); gable.setAttribute('position', new THREE.Float32BufferAttribute([-1.4, 1.5, 0.4, -1.4, 1.5, -1.1, -1.4, 2.2, -0.35, 1.4, 1.5, -1.1, 1.4, 1.5, 0.4, 1.4, 2.2, -0.35], 3)); gable.computeVertexNormals();
  wall.add('matte', gable, '#ffffff');
  k.add('matte', cube(3.1, 0.22, 2.5), '#8c3f35', { y: 0.11, z: 0.05 }).add('matte', cube(3.14, 0.04, 2.54), '#c9b79a', { y: 0.23, z: 0.05 });
  // Rows of clay tiles, as one rippled sheet each side.
  for (const s of [1, -1]) k.add('matte', shaped(new THREE.PlaneGeometry(3.3, s > 0 ? 2.0 : 1.35, 66, 6), (p) => { const row = Math.floor((p.y + 1) * 3) / 3; p.z += Math.abs(Math.sin(p.x * 9.5)) * 0.055 + (p.y - row) * -0.06; }), (_x, y) => (Math.floor(y * 9) % 2 ? '#b4482c' : '#c9583a'), s > 0 ? { y: 1.76, z: 0.44, rx: -1.13 } : { y: 1.88, z: -0.92, rx: 1.13 - Math.PI, ry: 0 });
  k.add('matte', pipe([[-1.66, 2.24, -0.35], [1.66, 2.24, -0.35]], 0.075, 2, 7), '#9c3b24');
  for (const x of [-1.42, -0.48, 0.48, 1.42]) k.add('matte', turned([[0, 0], [0.1, 0], [0.1, 0.1], [0.05, 0.16], [0.065, 0.55], [0.045, 0.98], [0.09, 1.06], [0.09, 1.14], [0, 1.14]], 10), wood, { x, y: 0.24, z: 1.12 });
  k.add('matte', cube(3.1, 0.09, 0.1), wood, { y: 1.4, z: 1.12 });
  door(k, 0, 0.41, '#a8322c', 0.24); steps(k, 0, 1.3, 0.9); window3(k, -0.92, 0.98, 0.41, wood, '#2f8a57'); window3(k, 0.92, 0.98, 0.41, wood, '#2f8a57');
  // Bench, brass pot, lantern, a plant by the steps.
  k.add('matte', cube(0.8, 0.05, 0.3), '#a86a3a', { x: 0.96, y: 0.46, z: 0.78 }); for (const s of [-1, 1]) k.add('matte', cube(0.06, 0.2, 0.26), wood, { x: 0.96 + s * 0.32, y: 0.34, z: 0.78 });
  k.add('steel', turned([[0, 0], [0.1, 0], [0.16, 0.1], [0.13, 0.2], [0.07, 0.24], [0.1, 0.28], [0, 0.28]], 12), '#e8a63a', { x: -1.0, y: 0.25, z: 0.85 });
  k.add('lamp', ball(0.07, 8), tube, { x: 0, y: 1.2, z: 0.95 }).add('matte', rod(0.006, 0.18, 0.006, 4), '#222', { x: 0, y: 1.33, z: 0.95 });
  k.add('matte', rod(0.13, 0.22, 0.17, 10), '#b4532e', { x: -0.72, y: 0.11, z: 1.55 }); for (let i = 0; i < 7; i++) k.add('leaf', ball(0.13, 6), i % 2 ? '#3fae55' : '#57c063', { x: -0.72 + Math.cos(i * 2.4) * 0.1, y: 0.36 + (i % 3) * 0.08, z: 1.55 + Math.sin(i * 2.4) * 0.1, s: [1, 0.8, 1] });
  return [wall, k];
}

/** The corner shop: a striped awning, packets on strings, jars on the counter. */
function shop(): [Kit, Kit] {
  const wall = new Kit(), k = new Kit();
  wall.add('matte', cube(2.1, 1.5, 1.3), '#ffffff', { y: 0.75, z: -0.2 });
  k.add('matte', cube(2.14, 0.3, 1.34), '#0f6f74', { y: 0.15, z: -0.2 }).add('matte', cube(2.3, 0.08, 1.5), cream, { y: 1.54, z: -0.2 });
  k.add('lamp', cube(1.6, 0.74, 0.02), '#ffc46a', { x: 0, y: 0.98, z: 0.455 });
  for (const y of [0.92, 1.2]) k.add('matte', cube(1.6, 0.03, 0.1), wood, { y, z: 0.5 });
  const tins = ['#f2145a', '#0fb0e6', '#ffb01f', '#19a974', '#ff6b1a', '#7a5cc2'];
  for (let i = 0; i < 16; i++) k.add('matte', cube(0.075, 0.15 - (i % 3) * 0.02, 0.07), tins[i % 6], { x: -0.72 + (i % 8) * 0.2, y: (i < 8 ? 0.92 : 1.2) + 0.09, z: 0.51 });
  k.add('matte', cube(1.86, 0.08, 0.5), '#a86a3a', { y: 0.62, z: 0.66 }).add('matte', cube(1.8, 0.3, 0.06), '#f2145a', { y: 0.45, z: 0.84 });
  for (let i = 0; i < 5; i++) k.add('matte', rod(0.075, 0.17, 0.075, 9), ['#d98b3a', '#f3c56b', '#ff8a7a', '#8fd06a', '#c98a55'][i], { x: -0.66 + i * 0.24, y: 0.75, z: 0.7 }).add('matte', rod(0.08, 0.035, 0.07, 9), '#f2145a', { x: -0.66 + i * 0.24, y: 0.85, z: 0.7 });
  for (let i = 0; i < 10; i++) k.add('matte', cube(0.24, 0.03, 0.86), i % 2 ? cream : '#0f8b8d', { x: -1.08 + i * 0.24, y: 1.4, z: 0.86, rx: 0.3 }).add('matte', cube(0.24, 0.13, 0.02), i % 2 ? cream : '#0f8b8d', { x: -1.08 + i * 0.24, y: 1.21, z: 1.265 });
  for (const s of [-1, 1]) { k.add('matte', rod(0.03, 1.24, 0.03, 6), '#8d8f98', { x: s * 1.05, y: 0.62, z: 1.2 }); for (let i = 0; i < 6; i++) k.add('matte', cube(0.12, 0.13, 0.02), tins[(i + (s > 0 ? 2 : 0)) % 6], { x: s * 0.86, y: 1.15 - i * 0.1, z: 0.98, rz: (i % 2 ? 1 : -1) * 0.12 }); }
  const art = painted(300, 62, 1.2, (c, w, h) => { c.fillStyle = '#ffd23f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c2134a'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#c2134a'; c.font = '800 38px "Anek Latin", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Cool drinks', w / 2, h / 2 + 3); });
  const p = panel(1.8, 0.37, art, { y: 1.8, z: 0.5 }), m = p.material as THREE.MeshStandardMaterial; m.emissive.set('#fff'); m.emissiveMap = art; m.emissiveIntensity = 0.5;
  k.keep(p).add('matte', cube(1.9, 0.44, 0.06), '#7c1440', { y: 1.8, z: 0.46 });
  k.add('matte', cube(0.9, 0.05, 0.26), '#a86a3a', { x: 1.75, y: 0.36, z: 0.7 }); for (const s of [-1, 1]) k.add('matte', cube(0.05, 0.34, 0.22), wood, { x: 1.75 + s * 0.36, y: 0.17, z: 0.7 });
  for (const x of [-1.95, -1.25]) k.add('matte', new THREE.TorusGeometry(0.27, 0.018, 5, 20), '#1b1a20', { x, y: 0.28, z: 0.9 }).add('steel', cube(0.5, 0.008, 0.008), '#8d8f98', { x, y: 0.28, z: 0.9, rz: 0.5 }).add('steel', cube(0.5, 0.008, 0.008), '#8d8f98', { x, y: 0.28, z: 0.9, rz: -0.8 });
  for (const q of [[[-1.95, 0.28], [-1.78, 0.66], [-1.5, 0.3], [-1.95, 0.28]], [[-1.78, 0.62], [-1.36, 0.66], [-1.5, 0.3]], [[-1.25, 0.28], [-1.38, 0.78], [-1.48, 0.8]]]) k.add('matte', pipe(q.map(([x, y]) => [x, y, 0.9] as [number, number, number]), 0.015, 14, 5), '#1f7f86');
  k.add('matte', box(0.2, 0.05, 0.1, 0.02), '#2b2330', { x: -1.8, y: 0.7, z: 0.9 }).add('matte', new THREE.CylinderGeometry(0.19, 0.13, 0.16, 12, 1), '#a86a3a', { x: -2.05, y: 0.66, z: 0.9 });
  for (let i = 0; i < 14; i++) k.add('matte', new THREE.IcosahedronGeometry(0.062, 0), i % 3 ? '#ff8a12' : '#ffd23f', { x: -2.05 + Math.cos(i * 2.4) * 0.12 * Math.sqrt((i + 1) / 14), y: 0.77 + (i % 3) * 0.02, z: 0.9 + Math.sin(i * 2.4) * 0.12 * Math.sqrt((i + 1) / 14) });
  return [wall, k];
}
export function houses(): THREE.Group[] {
  return [terrace, tiled, shop].map((make) => { const [wall, rest] = make(), out = new THREE.Group(); out.add(...wall.build().children, ...rest.build().children); return out; });
}

// --- people ---------------------------------------------------------------
export interface Look { skin: string; hair: string; style: 'short' | 'bun' | 'plait' | 'bald' | 'cap' | 'curls'; moustache?: boolean; glasses?: boolean; grey?: boolean }
/** A head with a face, looking along +z. Its middle is at the origin, about 0.3 tall. */
export function head(k: Kit, o: Look, at: At = {}) {
  const place = new THREE.Matrix4().compose(new THREE.Vector3(at.x ?? 0, at.y ?? 0, at.z ?? 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(at.rx ?? 0, at.ry ?? 0, at.rz ?? 0)), new THREE.Vector3().setScalar(typeof at.s === 'number' ? at.s : 1));
  const put = (g: THREE.BufferGeometry, c: string, a: At = {}) => {
    const s = a.s ?? 1, m = new THREE.Matrix4().compose(new THREE.Vector3(a.x ?? 0, a.y ?? 0, a.z ?? 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(a.rx ?? 0, a.ry ?? 0, a.rz ?? 0)), typeof s === 'number' ? new THREE.Vector3().setScalar(s) : new THREE.Vector3(...s));
    k.add('matte', g.applyMatrix4(place.clone().multiply(m)), c);
  };
  put(shaped(ball(0.135, 14), (p) => { if (p.y < 0) p.x *= 1 + p.y * 1.1; p.y *= 1.12; }), o.skin);
  for (const s of [-1, 1]) {
    put(ball(0.03, 6), o.skin, { x: s * 0.135, y: -0.005, s: [0.6, 1, 0.8] });
    put(ball(0.027, 8), '#fffaf0', { x: s * 0.05, y: 0.018, z: 0.116, s: [1, 1.15, 0.5] }); put(ball(0.015, 6), '#17100c', { x: s * 0.05, y: 0.016, z: 0.129, s: [1, 1.2, 0.5] });
    put(cube(0.05, 0.011, 0.012), o.grey ? '#e8e2d6' : '#17100c', { x: s * 0.052, y: 0.064, z: 0.122, rz: s * -0.14 });
    if (o.glasses) put(new THREE.TorusGeometry(0.036, 0.006, 4, 12), '#2b2330', { x: s * 0.05, y: 0.016, z: 0.137 });
  }
  for (const s of [-1, 1]) put(ball(0.03, 6), '#d9745a', { x: s * 0.075, y: -0.035, z: 0.098, s: [1, 0.7, 0.4] });
  put(ball(0.022, 8), o.skin, { y: -0.018, z: 0.142, s: [0.9, 1.15, 1] });
  put(new THREE.TorusGeometry(0.036, 0.007, 4, 8, Math.PI), '#7a1f1f', { y: -0.055, z: 0.12, rz: Math.PI });
  if (o.moustache) for (const s of [-1, 1]) put(ball(0.03, 6), o.grey ? '#e8e2d6' : '#17100c', { x: s * 0.026, y: -0.043, z: 0.132, s: [1.25, 0.45, 0.6], rz: s * -0.25 });
  const cap = () => shaped(new THREE.SphereGeometry(0.153, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), (p) => { p.y *= 1.13; });
  if (o.style !== 'bald') put(cap(), o.hair, { z: -0.014, rx: -0.32 });
  else put(new THREE.TorusGeometry(0.128, 0.03, 6, 14, Math.PI * 1.15), o.hair, { y: 0.0, z: -0.01, rx: Math.PI / 2, rz: Math.PI * -0.075 + Math.PI });
  if (o.style === 'curls') for (let i = 0; i < 13; i++) put(ball(0.045, 6), o.hair, { x: Math.cos(i * 2.4) * 0.11, y: 0.1 + (i % 4) * 0.02, z: Math.sin(i * 2.4) * 0.1 - 0.02 });
  if (o.style === 'bun' || o.style === 'plait') { put(ball(0.07, 8), o.hair, { y: 0.0, z: -0.16 }); for (let i = 0; i < 8; i++) put(new THREE.IcosahedronGeometry(0.024, 0), i % 3 ? '#fff6e2' : '#ff8a12', { x: Math.cos((i / 7) * Math.PI) * 0.085, y: 0.02 + Math.sin((i / 7) * Math.PI) * 0.075, z: -0.165 }); }
  if (o.style === 'plait') for (let i = 0; i < 6; i++) put(ball(0.042 - i * 0.003, 6), i === 5 ? '#ff5c86' : o.hair, { y: -0.07 - i * 0.06, z: -0.165 + i * 0.006 });
  if (o.style === 'cap') { put(shaped(new THREE.SphereGeometry(0.155, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.42), (p) => p), '#f2145a', { y: 0.03, rx: -0.12 }); put(rod(0.1, 0.014, 0.1, 12), '#c2134a', { y: 0.078, z: 0.15, rx: 0.12, s: [1, 1, 0.95] }); }
}

export interface Person { body: THREE.Group; arm: THREE.Group; shoulder: [number, number, number]; tall: number }
interface Wear extends Look { top: string; low: string; lower: 'veshti' | 'saree' | 'trousers' | 'skirt' | 'shorts'; tall: number; drape?: string; extra?: (k: Kit) => void; hand?: (k: Kit) => void }
/** Somebody standing by the road, facing +z, with one arm free to wave. */
function person(o: Wear): Person {
  const k = new Kit(), long = o.lower === 'saree' || o.lower === 'veshti';
  if (long) k.add('matte', shaped(new THREE.CylinderGeometry(0.135, 0.2, 0.62, 14, 3), (p) => { const a = Math.atan2(p.z, p.x); p.x *= 1 + Math.cos(a * 7) * 0.035; p.z *= 0.86 + Math.cos(a * 7) * 0.03; }), (_x, y) => (y < -0.25 ? (o.drape ?? '#d9a520') : o.low), { y: 0.39 });
  if (o.lower === 'skirt') k.add('matte', new THREE.CylinderGeometry(0.12, 0.25, 0.4, 12, 1), o.low, { y: 0.46 });
  for (const s of [-1, 1]) {
    if (!long) k.add('matte', rod(0.058, 0.54, 0.068, 8), o.lower === 'trousers' ? o.low : o.skin, { x: s * 0.075, y: 0.3 });
    if (o.lower === 'shorts') k.add('matte', rod(0.085, 0.24, 0.078, 8), o.low, { x: s * 0.075, y: 0.5 });
    k.add('matte', ball(0.062, 8), o.lower === 'trousers' || o.lower === 'shorts' ? '#2b2330' : o.skin, { x: s * 0.08, y: 0.035, z: 0.035, s: [0.9, 0.5, 1.5] });
  }
  k.add('matte', shaped(new THREE.CapsuleGeometry(0.13, 0.24, 4, 12), (p) => { p.z *= 0.76; p.x *= 1 + Math.max(0, p.y) * 0.55; }), o.top, { y: 0.83 });
  k.add('matte', rod(0.045, 0.1, 0.045, 8), o.skin, { y: 1.08 });
  for (const s of [-1, 1]) k.add('matte', ball(0.062, 8), o.top, { x: s * 0.145, y: 0.985, s: [1, 0.95, 0.95] });
  if (o.lower === 'trousers' || o.lower === 'shorts') k.add('matte', new THREE.CylinderGeometry(0.125, 0.135, 0.18, 12, 1), o.low, { y: 0.62, s: [1.05, 1, 0.8] });
  if (o.lower === 'saree') k.add('matte', pipe([[0.12, 0.64, 0.1], [0.02, 0.84, 0.125], [-0.12, 1.02, 0.03], [-0.13, 0.95, -0.1], [-0.13, 0.6, -0.14]], 0.058, 12, 6), o.drape ?? o.low);
  if (o.lower === 'trousers' || o.lower === 'shorts') for (let i = 0; i < 4; i++) k.add('matte', ball(0.011, 5), cream, { y: 0.72 + i * 0.075, z: 0.105 });
  // The arm that stays down.
  k.add('matte', pipe([[-0.16, 0.99, 0], [-0.215, 0.82, 0.02], [-0.19, 0.66, 0.08]], 0.036, 8, 7), (_x, y) => (y > 0.86 ? o.top : o.skin)).add('matte', ball(0.043, 7), o.skin, { x: -0.187, y: 0.63, z: 0.09 });
  head(k, o, { y: 1.23 });
  o.extra?.(k);
  const a = new Kit(); // hangs from the shoulder
  a.add('matte', pipe([[0, 0, 0], [0.045, -0.16, 0.01], [0.03, -0.33, 0.04]], 0.036, 8, 7), (_x, y) => (y > -0.12 ? o.top : o.skin)).add('matte', ball(0.045, 8), o.skin, { x: 0.028, y: -0.37, z: 0.045 });
  for (let i = 0; i < 4; i++) a.add('matte', rod(0.011, 0.06, 0.009, 5), o.skin, { x: 0.0 + i * 0.019, y: -0.425, z: 0.045 });
  o.hand?.(a);
  const body = k.build(), arm = a.build();
  body.scale.setScalar(o.tall); arm.scale.setScalar(o.tall);
  return { body, arm, shoulder: [0.16 * o.tall, 1.0 * o.tall, 0], tall: o.tall };
}

export function people(): Person[] {
  return [
    // Amma, with a brass pot on her hip and flowers in her hair.
    person({ skin: '#b8764a', hair: '#17100c', style: 'bun', top: '#c2134a', low: '#0f8b6d', drape: '#ffb01f', lower: 'saree', tall: 0.96, extra: (k) => k.add('steel', turned([[0, 0], [0.09, 0.01], [0.15, 0.1], [0.12, 0.2], [0.06, 0.24], [0.09, 0.29], [0, 0.29]], 14), '#e8a63a', { x: -0.27, y: 0.6, z: 0.05, rz: 0.25 }) }),
    // Thatha: white veshti, towel over the shoulder, a stick.
    person({ skin: '#a3673f', hair: '#ece6da', style: 'bald', grey: true, moustache: true, glasses: true, top: '#fff8ea', low: '#fff8ea', drape: '#1f8f52', lower: 'veshti', tall: 0.93, extra: (k) => k.add('matte', pipe([[-0.1, 0.74, 0.13], [-0.13, 1.03, 0.06], [-0.13, 1.03, -0.07], [-0.11, 0.7, -0.13]], 0.042, 12, 6), '#ff6b1a').add('matte', pipe([[-0.24, 0.0, 0.16], [-0.21, 0.62, 0.11], [-0.2, 0.72, 0.1], [-0.25, 0.74, 0.1]], 0.014, 10, 5), wood) }),
    // The tea man, checked lungi and a very good moustache.
    person({ skin: '#bd7b4c', hair: '#17100c', style: 'curls', moustache: true, top: '#35a7d8', low: '#7a2c5a', drape: '#ffd23f', lower: 'veshti', tall: 1.0, extra: (k) => { k.add('matte', rod(0.03, 0.09, 0.037, 9), '#b8703a', { x: -0.18, y: 0.66, z: 0.15 }).add('matte', rod(0.038, 0.012, 0.038, 9), cream, { x: -0.18, y: 0.71, z: 0.15 }); } }),
    // Two children on the way home from school.
    person({ skin: '#b3714a', hair: '#17100c', style: 'short', top: '#fff8ea', low: '#27408b', lower: 'shorts', tall: 0.72, extra: (k) => k.add('matte', box(0.24, 0.32, 0.12, 0.04), '#f2145a', { y: 0.84, z: -0.17 }).add('matte', box(0.18, 0.14, 0.04, 0.02), '#ffb01f', { y: 0.77, z: -0.24 }) }),
    person({ skin: '#c08054', hair: '#17100c', style: 'plait', top: '#fff8ea', low: '#27408b', lower: 'skirt', tall: 0.7, hand: (a) => { a.add('matte', rod(0.008, 0.42, 0.008, 5), cream, { x: 0.03, y: -0.5, z: 0.06, rx: 0.1 }); for (let i = 0; i < 4; i++) a.add('matte', cube(0.11, 0.055, 0.012), ['#f2145a', '#ffd23f', '#35c4e8', '#5fe0a0'][i], { x: 0.03 + Math.cos(i * 1.57) * 0.07, y: -0.71 + Math.sin(i * 1.57) * 0.07, z: 0.08, rz: i * 1.57 + 0.5 }); } }),
    // Somebody waiting for a bus, in a cap, on the phone.
    person({ skin: '#c98a5c', hair: '#17100c', style: 'cap', top: '#7a5cc2', low: '#33415f', lower: 'trousers', tall: 1.02, extra: (k) => k.add('matte', box(0.055, 0.1, 0.014, 0.006), '#17151b', { x: -0.185, y: 0.69, z: 0.13, rx: -0.5 }) }),
  ];
}

/** A street dog; its tail is the part that moves. */
export function dog(): Person {
  const k = new Kit(), tan = '#c98a4b', pale = '#f0d9b0';
  k.add('matte', shaped(new THREE.CapsuleGeometry(0.1, 0.28, 4, 10), (p) => { p.x *= 0.85; }), (_x, y) => (y > 0.21 ? tan : pale), { y: 0.3, rx: Math.PI / 2 });
  for (const x of [-0.055, 0.055]) for (const z of [-0.15, 0.16]) k.add('matte', rod(0.02, 0.24, 0.028, 6), tan, { x, y: 0.12, z }).add('matte', ball(0.03, 6), pale, { x, y: 0.02, z: z + 0.015, s: [1, 0.6, 1.3] });
  k.add('matte', pipe([[0, 0.36, 0.18], [0, 0.46, 0.27]], 0.06, 3, 7), tan).add('matte', ball(0.088, 10), tan, { y: 0.51, z: 0.3 }).add('matte', ball(0.05, 8), pale, { y: 0.485, z: 0.385, s: [0.9, 0.8, 1.3] }).add('matte', ball(0.02, 6), '#17100c', { y: 0.5, z: 0.45 });
  for (const s of [-1, 1]) k.add('matte', new THREE.ConeGeometry(0.035, 0.09, 5), '#8a5a2c', { x: s * 0.055, y: 0.6, z: 0.28, rz: s * -0.25 }).add('matte', ball(0.013, 5), '#17100c', { x: s * 0.038, y: 0.535, z: 0.37 });
  const t = new Kit().add('matte', pipe([[0, 0, 0], [0.0, 0.1, -0.07], [0, 0.2, -0.03], [0, 0.23, 0.04]], 0.02, 8, 6), tan);
  return { body: k.build(), arm: t.build(), shoulder: [0, 0.36, -0.22], tall: 0.5 };
}
