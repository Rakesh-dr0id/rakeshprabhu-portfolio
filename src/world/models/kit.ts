import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * The workshop: every finished object is modelled here in code. Parts are
 * collected by material and merged, so a whole auto costs a handful of draws.
 */
export type Finish = 'paint' | 'matte' | 'steel' | 'glass' | 'lamp' | 'leaf';

const wind = { value: 0 };
/** Moves leaves and cloth. */
export const setWind = (t: number) => { wind.value = t; };

let shelf: Record<Finish, THREE.Material> | null = null;
export function finishes(): Record<Finish, THREE.Material> {
  if (shelf) return shelf;
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const leaf = std({ roughness: 0.55, side: THREE.DoubleSide });
  leaf.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
      // Colour alpha is unused, so the tips are found by their distance from the crown.
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float far = length(position.xz); float bend = far * far * .05;
        transformed.y += sin(uWind * 1.7 + position.x * 2.1 + position.z * 1.3) * bend;
        transformed.x += sin(uWind * 1.1 + position.z * 1.7) * bend * .6;`);
  };
  shelf = {
    paint: std({ roughness: 0.26, metalness: 0.02 }),
    matte: std({ roughness: 0.82 }),
    steel: std({ roughness: 0.24, metalness: 0.68, envMapIntensity: 1.9 }),
    glass: new THREE.MeshStandardMaterial({ color: '#bfeaf2', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.26, depthWrite: false }),
    lamp: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),
    leaf,
  };
  (shelf.lamp as THREE.MeshBasicMaterial).color.setScalar(2.4);
  return shelf;
}
export function dropFinishes() { if (shelf) for (const m of Object.values(shelf)) m.dispose(); shelf = null; }

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
export interface At { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number | [number, number, number] }

export class Kit {
  private bins = new Map<Finish, THREE.BufferGeometry[]>();
  private extra: THREE.Object3D[] = [];

  /** Add a part. `tone` may shade it by position: return a colour for a point. */
  add(finish: Finish, geo: THREE.BufferGeometry, color: string | ((x: number, y: number, z: number) => string), at: At = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const s = at.s ?? 1;
    M.compose(P.set(at.x ?? 0, at.y ?? 0, at.z ?? 0), Q.setFromEuler(E.set(at.rx ?? 0, at.ry ?? 0, at.rz ?? 0)), typeof s === 'number' ? S.setScalar(s) : S.set(...s));
    g = g.applyMatrix4(M);
    const p = g.getAttribute('position'), c = new Float32Array(p.count * 3), k = new THREE.Color();
    if (typeof color === 'string') k.set(color);
    for (let i = 0; i < p.count; i++) {
      if (typeof color !== 'string' && i % 3 === 0) k.set(color((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3));
      c.set([k.r, k.g, k.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    (this.bins.get(finish) ?? this.bins.set(finish, []).get(finish)!).push(g);
    geo.dispose();
    return this;
  }
  /** Something with its own material, like a painted panel. */
  keep(o: THREE.Object3D) { this.extra.push(o); return this; }

  build(): THREE.Group {
    const out = new THREE.Group(), f = finishes();
    for (const [finish, list] of this.bins) {
      const m = new THREE.Mesh(mergeGeometries(list), f[finish]);
      m.castShadow = finish !== 'glass' && finish !== 'lamp';
      m.receiveShadow = finish !== 'lamp';
      if (finish === 'glass') m.renderOrder = 3;
      out.add(m);
      list.forEach((g) => g.dispose());
    }
    for (const e of this.extra) out.add(e);
    return out;
  }
}

export const box = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r: number, fine = 14) => new THREE.SphereGeometry(r, fine, Math.round(fine * 0.7));
export const rod = (r: number, h: number, r2 = r, fine = 12) => new THREE.CylinderGeometry(r2, r, h, fine);
export const turned = (pts: [number, number][], fine = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), fine);
export const pipe = (pts: [number, number, number][], r: number, steps = 24, round = 7, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), steps, r, round, closed);

/** Push a shape through a depth and round its edges; centred on z. */
export function slab(shape: THREE.Shape, depth: number, bevel = 0.03, curve = 10, steps = 1) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: curve, steps });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}
/** Bend a finished shape point by point, then light it afresh. */
export function shaped(g: THREE.BufferGeometry, f: (p: THREE.Vector3) => void) {
  const p = g.getAttribute('position'), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { f(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}
/** A flat picture painted with canvas. */
export function painted(w: number, h: number, px: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * px); cv.height = Math.round(h * px);
  const c = cv.getContext('2d')!;
  c.scale(px, px);
  draw(c, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function panel(w: number, h: number, map: THREE.Texture, at: At = {}, roughness = 0.35) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness }));
  m.position.set(at.x ?? 0, at.y ?? 0, at.z ?? 0); m.rotation.set(at.rx ?? 0, at.ry ?? 0, at.rz ?? 0);
  m.receiveShadow = true;
  return m;
}
