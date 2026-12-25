import * as THREE from 'three';
import type { Person } from './village';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The auto as it is seen close up. It is modelled in Blender by tools/auto/model.py, where its paint, dust and
 * wear are baked into three pictures; this file unpacks it. Until it arrives, or if it can't, the simple one
 * in auto.ts does the driving.
 */
interface Packed { n: number; t: number; p: string; q: string; u: string; i: string; /** Where the arm hangs. */ s?: [number, number, number]; h?: number }
type Part = 'body' | 'wheel' | 'lens' | 'bulb' | 'amber' | 'tail' | 'glass' | 'vinylglass';
export interface Rickshaw { body: THREE.Object3D[]; wheel: THREE.Mesh }

let parts: Record<Part, THREE.BufferGeometry> | null = null, skin: THREE.MeshStandardMaterial | null = null, extra: Record<string, THREE.Material> = {};
let coming: Promise<boolean> | null = null;
const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

function unpack(g: Packed) {
  const bytes = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const out = new THREE.BufferGeometry(), three = new Int16Array(bytes(g.p)), P = new Int16Array(g.n * 4), q3 = new Int8Array(bytes(g.q)), N = new Int8Array(g.n * 4);
  for (let i = 0; i < g.n; i++) for (let k = 0; k < 3; k++) { P[i * 4 + k] = three[i * 3 + k]; N[i * 4 + k] = q3[i * 3 + k]; }
  out.setAttribute('position', new THREE.BufferAttribute(P, 4)); out.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); out.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bytes(g.u)), 2, true));
  const wide = g.n > 65535; out.setIndex(new THREE.BufferAttribute(wide ? new Uint32Array(bytes(g.i)) : new Uint16Array(bytes(g.i)), 1));
  out.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8000 * 0.8, 0), 8000 * 1.8);
  return out;
}
async function picture(url: string, colour: boolean) {
  const blob = await (await fetch(url)).blob(), map = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(map); t.flipY = false; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}
type Size = 'high' | 'mid' | 'low';
/** One model file and its three pictures. */
async function pack(base: string, name: string, size: Size) {
  const px = size === 'high' ? 2048 : 1024, at = (n: string) => `${base}${name}-${n}`;
  const [packed, color, orm, normal] = await Promise.all([fetch(at(`${size}.json`)).then((r) => (r.ok ? r.json() : Promise.reject(r.status))) as Promise<Record<string, Packed>>, picture(at(`color-${px}.webp`), true), picture(at(`orm-${px}.webp`), false), size === 'low' ? null : picture(at(`normal-${px}.webp`), false)]);
  const made: Record<string, THREE.BufferGeometry> = {};
  for (const k of Object.keys(packed)) { made[k] = unpack(packed[k]); await new Promise((ok) => setTimeout(ok, 0)); }
  return { packed, made, skin: new THREE.MeshStandardMaterial({ map: color, roughnessMap: orm, metalnessMap: orm, aoMap: orm, normalMap: normal, roughness: 1, metalness: 1, envMapIntensity: 1.5 }) };
}
/** Starts fetching at once, and says whether it worked. */
export function fetchRickshaw(base: string, size: Size): Promise<boolean> {
  return coming ??= (async () => {
    try {
      const got = await pack(base, 'auto', size);
      skin = got.skin;
      const glow = (c: string, k: number, o = 1) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1, fog: false }); m.color.multiplyScalar(k); return m; };
      const glass = (c: string, o: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.04, metalness: 0.15, transparent: true, opacity: o, depthWrite: false, envMapIntensity: 2.6, side: THREE.DoubleSide });
      extra = { lens: glow('#ffe7b0', 1.5, 0.62), bulb: glow('#fff4d8', 3), amber: glow('#ff8a12', 1.1), tail: glow('#ff1a22', 1.5), glass: glass('#cfeef2', 0.12), vinylglass: glass('#c9d6cf', 0.2) };
      parts = got.made as Record<Part, THREE.BufferGeometry>;
      return true;
    } catch { return false; }
  })();
}

// --- the driver and the people along the road, made the same way (tools/auto/cast.py) ---
let folk: Awaited<ReturnType<typeof pack>> | null = null, folkComing: Promise<boolean> | null = null;
export function fetchFolk(base: string, size: Size): Promise<boolean> {
  return folkComing ??= pack(base, 'folk', size).then((p) => { p.skin.envMapIntensity = 1; folk = p; return true; }, () => false);
}
const figure = (k: string, big: number) => { const m = new THREE.Mesh(folk!.made[k], folk!.skin); m.scale.setScalar(big / 8000); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return g; };
export const realDriver = () => { if (!folk) return null; const d = figure('driver', 1).children[0] as THREE.Mesh; d.castShadow = false; return d; };
/** Everybody, in the order folk.ts knows them, or nothing if they haven't arrived. */
export function realPeople(): Person[] | null {
  if (!folk) return null;
  const big = 1.08, { packed } = folk;
  return ['amma', 'thatha', 'anna', 'thambi', 'papa', 'machan', 'dog'].map((k) => ({ body: figure(k, big), arm: figure(`${k}Arm`, big), shoulder: packed[k].s!.map((v) => v * big) as [number, number, number], tall: packed[k].h! * big }));
}

/** The pictures it wears, so they can go to the graphics chip ahead of time. */
export const rickshawMaps = () => [skin, folk?.skin].flatMap((m) => (m ? [m.map!, m.roughnessMap!, ...(m.normalMap ? [m.normalMap] : [])] : []));

/** A fresh one, or nothing if it hasn't arrived. */
export function rickshaw(): Rickshaw | null {
  if (!parts || !skin) return null;
  const mesh = (k: Part, m: THREE.Material) => { const o = new THREE.Mesh(parts![k], m); o.scale.setScalar(1 / 8000); o.receiveShadow = m === skin; if (k === 'glass' || k === 'vinylglass') o.renderOrder = 3; if (k === 'lens') o.renderOrder = 2; return o; };
  const body: THREE.Object3D[] = [mesh('body', skin), ...(['lens', 'bulb', 'amber', 'tail', 'glass', 'vinylglass'] as const).map((k) => mesh(k, extra[k]))];
  const blocks: THREE.BufferGeometry[] = [];
  // A few plain blocks throw the shadow; nobody can tell, and it saves drawing everything twice.
  for (const [w, h, d, x, y, r] of [[0.76, 0.62, 1.08, -0.85, 0.56, 0], [0.7, 0.62, 1.06, -0.83, 1.18, 0], [1.65, 0.05, 1.04, -0.2, 1.58, 0], [0.26, 0.66, 0.94, 0.8, 0.65, 0], [1.4, 0.1, 1, 0.1, 0.27, 0], [0.04, 0.6, 0.06, 0.75, 1.24, 0.54], [0.36, 0.3, 0.5, 0.2, 0.46, 0], [0.3, 0.5, 0.36, 0.12, 0.95, 0], [0.3, 0.3, 0.2, 1.1, 0.42, 0]] as const) {
    blocks.push(new THREE.BoxGeometry(w, h, d).rotateZ(r).translate(x, y, 0));
  }
  const shade = new THREE.Mesh(mergeGeometries(blocks), unseen); shade.castShadow = true; body.push(shade);
  return { body, wheel: mesh('wheel', skin) };
}
