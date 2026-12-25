import * as THREE from 'three';
import { dog, people, type Person } from './models/village';

/** The people along the road. They look up when the auto comes past, wave, and jump at the horn. */
interface One { root: THREE.Group; arm: THREE.Object3D; kind: number; x: number; z: number; y: number; vy: number; hop: number; turn: number; to: number; rest: number; up: number; seed: number; dark?: boolean }
export class Folk {
  readonly root = new THREE.Group();
  readonly all: One[] = [];
  constructor(spots: { kind: number; x: number; y?: number; z: number; turn: number }[]) {
    const cast: Person[] = [...people(), dog()];
    spots.forEach((s, i) => {
      const root = new THREE.Group(), arm = this.wear(root, cast[s.kind % cast.length]);
      root.position.set(s.x, s.y ?? 0, s.z); root.visible = false; this.root.add(root);
      this.all.push({ root, arm, kind: s.kind % cast.length, x: s.x, z: s.z, y: s.y ?? 0, vy: 0, hop: 0, turn: s.turn, to: s.turn, rest: s.turn, up: 0, seed: i * 1.7 });
    });
  }
  private wear(root: THREE.Group, who: Person) {
    const arm = new THREE.Group(); root.clear();
    root.add(who.body.clone(), arm); arm.add(who.arm.clone()); arm.position.set(...who.shoulder);
    arm.traverse((o) => { o.castShadow = false; });
    return arm;
  }
  /** The detailed people take over from the simple ones. */
  recast(cast: Person[]) { for (const o of this.all) { const turn = o.arm.rotation.z; o.arm = this.wear(o.root, cast[o.kind]); o.arm.rotation.z = turn; o.dark = undefined; } }
  /** The horn: everybody near enough jumps. */
  startle(x: number, z: number) { for (const o of this.all) { const d = Math.hypot(o.x - x, o.z - z); if (d < 7) o.vy = 2.6 + (7 - d) * 0.22; } }
  greet(o: One) { o.vy = 3; o.up = 2.4; }
  /** Who is under the finger? */
  hit(ray: THREE.Ray): { who: One; far: number } | null {
    let best: One | null = null, far = 1e9;
    const m = new THREE.Vector3();
    for (const o of this.all) {
      if (!o.root.visible) continue;
      const tall = o.kind === 6 ? 0.3 : 0.65; m.set(o.x, o.y + tall, o.z);
      const s = m.sub(ray.origin).dot(ray.direction); if (s < 0 || s > far) continue;
      const p = ray.at(s, new THREE.Vector3());
      if (Math.abs(p.y - o.y - tall) < tall + 0.12 && Math.hypot(p.x - o.x, p.z - o.z) < 0.34) { best = o; far = s; }
    }
    return best && { who: best, far };
  }
  tick(focus: number, auto: { x: number; z: number; v: number }, time: number, dt: number, calm: boolean) {
    for (const o of this.all) {
      const near = Math.abs(o.x - focus) < 14;
      if (o.root.visible !== near) o.root.visible = near;
      if (!near) continue;
      // A shadow only where it can be seen.
      const dark = Math.abs(o.x - focus) < 8; if (o.dark !== dark) { o.dark = dark; for (const m of o.root.children[0].children) m.castShadow = dark; }
      const dx = auto.x - o.x, dz = auto.z - o.z, d = Math.hypot(dx, dz), seen = d < 6.5;
      o.to = seen ? Math.atan2(dx, dz) : o.rest;
      let a = (((o.to - o.turn) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      if (seen) a = Math.max(-2.4, Math.min(2.4, a));
      o.turn += a * (calm ? 1 : 1 - Math.exp(-dt * 5));
      if (o.vy > 0 || o.hop > 0) { o.vy -= 12 * dt; o.hop += o.vy * dt; if (o.hop <= 0) { o.hop = 0; o.vy = 0; } }
      o.up = Math.max(0, o.up - dt);
      const wave = !calm && ((seen && auto.v > 1.2 && d < 5.4) || o.up > 0), beat = calm ? 0 : Math.abs(Math.sin(time * 2.618 + o.seed));
      o.root.position.y = o.y + o.hop + beat * 0.012; o.root.rotation.y = o.turn; o.root.scale.y = 1 + (beat - 0.5) * 0.014 + Math.min(0.1, o.hop * 0.12);
      if (o.kind === 6) { o.arm.rotation.z = calm ? 0 : Math.sin(time * (seen ? 17 : 5) + o.seed) * (seen ? 0.7 : 0.25); continue; }
      const want = wave ? 2.55 + Math.sin(time * 9 + o.seed) * 0.42 : 0.1 + beat * 0.03;
      o.arm.rotation.z += (want - o.arm.rotation.z) * (calm ? 1 : 1 - Math.exp(-dt * 11));
    }
  }
}
