import * as THREE from 'three';
import { Group, type Piece } from '../build';
import { blocksOf } from '../models/blocks';
import type { Body, Live } from '../objects';

/** One thing on a stage: a finished model, the blocks it is built from, and where it is now. */
export class Prop {
  x: number; y: number; z: number; turn = 0; tip = 0; lean = 0;
  /** Size, and a squash that keeps the volume. */
  s = 1; squash = 0;
  /** 0 hides it. */
  show = 1;
  private was = 1;
  constructor(readonly name: string, readonly model: THREE.Group, private g: Group, readonly from: number, readonly to: number, private pieces: Piece[], readonly home: readonly [number, number, number]) {
    [this.x, this.y, this.z] = home;
  }
  pose(live: Live) {
    const g = this.g, s = Math.max(0.0001, this.s * this.show), q = Math.max(0.55, Math.min(1.6, 1 + this.squash));
    g.x = this.x - this.home[0]; g.y = this.y - this.home[1]; g.z = this.z - this.home[2];
    g.set(this.turn, this.tip, this.lean, s / Math.sqrt(q), s * q, s / Math.sqrt(q));
    if (this.show < 1 || this.was < 1) for (let j = this.from; j < this.to; j++) live.size(j, this.pieces[j].size * this.show);
    this.was = this.show;
  }
}

/** Collects props into what the world needs to build a stop. */
export class Scenery {
  readonly pieces: Piece[] = [];
  readonly groups: Group[] = [];
  readonly bodies: Body[] = [];
  readonly props: Prop[] = [];

  /** `most` is how many blocks it may be made of. */
  prop(name: string, model: THREE.Group, at: readonly [number, number, number], most: number, o: { reach?: number; blocks?: Piece[] } = {}): Prop {
    const from = this.pieces.length, group = this.groups.push(new Group(...at)) - 1;
    for (const p of o.blocks ?? blocksOf(model, most)) this.pieces.push({ ...p, x: p.x + at[0], y: p.y + at[1], z: p.z + at[2], group, reach: o.reach });
    const holder = new THREE.Group(), inner = new THREE.Group();
    inner.position.set(...at); inner.add(model); holder.add(inner);
    this.bodies.push({ model: holder, of: [[from, this.pieces.length]], group });
    const p = new Prop(name, model, this.groups[group], from, this.pieces.length, this.pieces, at);
    this.props.push(p);
    return p;
  }
  /** Something without blocks: light, smoke, a cable. */
  extra(...o: THREE.Object3D[]) { const model = new THREE.Group(); model.add(...o); this.bodies.push({ model, of: [] }); return model; }
  find(j: number) { return this.props.find((p) => j >= p.from && j < p.to); }
  pose(live: Live) { for (const p of this.props) p.pose(live); }
}

export const smooth = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
export const shuffled = <T,>(a: readonly T[]): T[] => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

let blob: THREE.Texture | null = null;
/** A soft round spot, for smoke, fog and light. */
export function spot(color: string, size: number, opacity: number, light = false) {
  if (!blob) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const c = cv.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64); blob = new THREE.CanvasTexture(cv);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: blob, color, transparent: true, depthWrite: false, opacity, fog: false, blending: light ? THREE.AdditiveBlending : THREE.NormalBlending }));
  s.scale.setScalar(size);
  return s;
}
