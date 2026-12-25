import * as THREE from 'three';
import { bus } from '../events';
import { ball, box, Kit, panel, painted, pipe, rod, turned } from '../models/kit';
import type { Ask, Built } from '../objects';
import { Scenery, smooth, spot } from './set';

/** Deadsignal: a radio mast in the fog. Turn the dish; three signals are still talking out there. */
const angle = (a: number) => ((a % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;

export function* signal({ budget, portrait }: Ask): Generator<void, Built> {
  const set = new Scenery(), top = 4.6, rust = '#b3552f', cream = '#efe6d2';
  const k = new Kit(), wide = (y: number) => 0.2 + (1 - y / top) * 0.5;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) { const y = (i / 6) * top, y2 = ((i + 1) / 6) * top; k.add('paint', pipe([[sx * wide(y), y, sz * wide(y)], [sx * wide(y2), y2, sz * wide(y2)]], 0.045, 2, 8), i % 2 ? cream : rust); }
  for (let i = 0; i < 6; i++) {
    const y = (i / 6) * top, y2 = ((i + 1) / 6) * top, a = wide(y), b = wide(y2);
    for (let q = 0; q < 4; q++) { const t = (q * Math.PI) / 2, p = (u: number, v: number, w: number): [number, number, number] => [u * Math.cos(t) - w * Math.sin(t), v, u * Math.sin(t) + w * Math.cos(t)]; k.add('steel', pipe([p(-a, y, a), p(b, y2, b)], 0.018, 2, 5), '#9fb0b3').add('steel', pipe([p(a, y, a), p(-b, y2, b)], 0.018, 2, 5), '#9fb0b3').add('steel', pipe([p(-b, y2, b), p(b, y2, b)], 0.022, 2, 5), '#9fb0b3'); }
  }
  k.add('matte', box(1.0, 0.07, 1.0, 0.02), '#5b6a6d', { y: 3.1 }).add('steel', rod(0.03, 1.0, 0.012, 8), cream, { y: top + 0.5 }).add('lamp', ball(0.085, 12), '#ff4a3a', { y: top + 1.0 });
  k.add('matte', box(1.8, 0.12, 1.8, 0.03), '#5a5f60', { y: 0.05 });
  yield;
  const mast = k.build();
  yield;
  set.prop('mast', mast, [0, 0, 0], Math.floor(budget * 0.42));
  yield;
  // The hut, with a meter that shows how close you are.
  const hut = new Kit().add('matte', box(1.15, 0.95, 0.9, 0.03), '#3d6468', { y: 0.48 }).add('paint', box(1.32, 0.09, 1.08, 0.02), rust, { y: 1.0, rx: 0.06 }).add('paint', box(0.36, 0.66, 0.04, 0.02), '#e8a13a', { x: -0.32, y: 0.36, z: 0.46 }).add('matte', box(0.62, 0.34, 0.05, 0.02), '#10181a', { x: 0.2, y: 0.6, z: 0.46 }).add('matte', pipe([[0.4, 1.0, -0.2], [0.42, 1.5, -0.22], [0.34, 1.7, -0.2]], 0.02, 8), '#17151b');
  const sign = painted(150, 44, 2, (c, w, h) => { c.fillStyle = cream; c.fillRect(0, 0, w, h); c.fillStyle = '#7a2c14'; c.font = '800 30px "Anek Latin", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Dead port', w / 2, h / 2 + 2); }), sp = panel(0.62, 0.18, sign, { x: 0.2, y: 0.86, z: 0.462 }); sp.userData.tone = cream; hut.keep(sp);
  const hx = portrait ? -1.75 : -1.95;
  set.prop('hut', hut.build(), [hx, 0, 0.75], Math.floor(budget * 0.18));
  const bars = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(box(0.07, 0.06 + i * 0.035, 0.02, 0.006), new THREE.MeshBasicMaterial({ fog: false })); m.position.set(hx + 0.2 - 0.23 + i * 0.092, 0.49 + i * 0.0175, 0.75 + 0.495); return m; });
  set.extra(...bars);
  yield;
  // The dish turns on its ring; its own front is +z.
  const d = new Kit(), bowl = turned(Array.from({ length: 12 }, (_, i) => [0.72 * (i / 11), 0.34 * (i / 11) ** 2] as [number, number]), 34), rear = turned(Array.from({ length: 12 }, (_, i) => [0.72 * (1 - i / 11), 0.34 * (1 - i / 11) ** 2 - 0.02] as [number, number]), 34);
  d.add('paint', bowl, cream, { rx: Math.PI / 2 }).add('paint', rear, '#c3b99f', { rx: Math.PI / 2 }).add('paint', new THREE.TorusGeometry(0.72, 0.03, 8, 36), rust, { z: 0.34 }).add('lamp', ball(0.07, 12), '#8ff0dd', { z: 0.72 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; d.add('steel', pipe([[Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0.3], [0, 0, 0.72]], 0.013, 2, 5), '#9fb0b3'); }
  d.add('matte', box(0.24, 0.3, 0.34, 0.04), '#2f4447', { z: -0.16 });
  const dishY = 3.45, tilted = new THREE.Group(), dm = d.build(); dm.rotation.x = 0.42; dm.position.z = 0.42; tilted.add(dm, new Kit().add('steel', rod(0.32, 0.12, 0.32, 24), '#7e8f92', { y: -0.28 }).add('matte', box(0.16, 0.42, 0.16, 0.03), '#2f4447', { y: -0.1, z: 0.12 }).build());
  const dish = set.prop('dish', tilted, [0, dishY, 0], Math.floor(budget * 0.2), { reach: 0.45 });
  yield;
  // Beam and the pool it makes on the ground.
  const R = 2.25, reachLen = Math.hypot(R - 0.6, dishY), beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { tone: { value: new THREE.Color('#8ff0dd') }, power: { value: 0.3 }, time: { value: 0 } }, vertexShader: 'varying vec2 u; varying vec3 n; varying vec3 e; void main(){ u = uv; vec4 m = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix * normal); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 u; varying vec3 n; varying vec3 e; uniform vec3 tone; uniform float power, time; void main(){ float edge = pow(abs(dot(n, e)), 1.6); float rings = .65 + .35 * step(.5, fract((1. - u.y) * 7. - time * 2.2)); gl_FragColor = vec4(tone * edge * rings * power * (.25 + .75 * u.y), 1.); }' });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.62, 1, 28, 1, true).translate(0, -0.5, 0), beamMat), arm = new THREE.Group(); arm.add(beam); arm.position.y = dishY + 0.1; beam.scale.y = reachLen; beam.rotation.x = -Math.atan2(R - 0.35, dishY); beam.position.z = 0.5;
  const pool = spot('#8ff0dd', 1, 1, true); pool.visible = false;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.66, 36), new THREE.MeshBasicMaterial({ color: '#8ff0dd', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); disc.rotation.x = -Math.PI / 2;
  // Fog that lies in the yard.
  const fog = Array.from({ length: portrait ? 8 : 11 }, (_, i) => { const s = spot('#a9c4c6', 2.6, 0.13); s.userData.a = i * 2.4; s.userData.r = 1.3 + (i % 3) * 0.8; return s; });
  set.extra(arm, disc, ...fog);
  // The three cores, under the ground until you find them.
  yield;
  const cores = [0, 1, 2].map((i) => { const c = new Kit().add('lamp', new THREE.OctahedronGeometry(0.2, 0), ['#7ff6e0', '#ffd36b', '#ff8a7a'][i]).add('steel', new THREE.TorusGeometry(0.32, 0.03, 8, 30), cream, { rx: 1.2 }).add('steel', new THREE.TorusGeometry(0.27, 0.022, 8, 28), rust, { ry: 1.2 }); const p = set.prop(`core${i}`, c.build(), [0, 0.5, 0], Math.floor(budget * 0.05), { reach: 0.4 }); p.show = 0; return p; });
  const talk = ['“...anyone on this channel?”', '“...kettle’s still warm...”', '“...is that you?”'];

  let at = 0.6, sweep = 0, playing = false, found = 0, target = 0, hold = 0, ping = 0, near = 0, rise = 9, won = 0, spinWas: number | null = null, held = 0;
  const hide = () => { let a = 0; do a = Math.random() * Math.PI * 2 - Math.PI; while (Math.abs(angle(a - at)) < 1.1 || Math.cos(a) < -0.55); target = a; };
  const begin = () => {
    if (playing) { sweep = sweep ? 0 : 0.42; bus.say(sweep ? 'Turning slowly. Drag to take over.' : 'Holding still. Drag to turn the dish.'); return; }
    playing = true; found = 0; won = 0; cores.forEach((c) => (c.show = 0)); hide(); hold = 0; rise = 9; bus.emit('ping'); bus.say('Three signals out there. Drag to turn the dish.');
  };
  return {
    pieces: set.pieces, groups: set.groups, bodies: set.bodies, props: set.props, debug: () => ({ off: angle(target - at), found }), foot: 0, still: true, grip: true,
    frame: portrait ? { w: 5, h: 5.8, y: 2.6 } : { w: 5.6, h: 6, y: 2.6 }, floor: 0, yaw: 0.35, sway: 0, pitch: 0.17,
    halos: [{ x: 0, y: top + 1, z: 0, size: 2.2, color: '#ff4a3a', power: 0.6 }],
    tick(live) {
      const { dt, time, calm, spin } = live;
      if (spinWas !== null && Math.abs(spin - spinWas) < 1) { const d = spin - spinWas; if (Math.abs(d) > 0.0005) { at += d; held = 0.6; } } spinWas = spin;
      held -= dt;
      if (!playing && !calm && held < 0) at += dt * 0.35; else if (playing && held < 0) at += sweep * dt;
      const off = Math.abs(angle(at - target)), want = playing && rise > 1.2 ? Math.max(0, 1 - off / 1.9) : 0;
      near += (want - near) * Math.min(1, dt * 9); rise += dt;
      if (playing && rise > 1.2) {
        ping -= dt; if (ping <= 0) { ping = 1.25 - near * 1.05; bus.emit('ping'); }
        hold = off < 0.16 ? hold + dt : Math.max(0, hold - dt * 2);
        if (hold > 0.42) {
          hold = 0; rise = 0; const c = cores[found]; c.x = Math.sin(target) * R; c.z = Math.cos(target) * R; found++; live.thump(c.x, c.z, 1);
          if (found === 3) { playing = false; won = 0.001; bus.emit('win'); bus.say('All three signals found. Somebody is out there.'); } else { bus.emit('right'); bus.say(`Signal ${found} of 3: ${talk[found - 1]}`); hide(); }
        }
      }
      if (won > 0) won += dt;
      cores.forEach((c, i) => {
        if (i >= found) { c.show = 0; c.y = -0.4; return; }
        const t = i === found - 1 ? rise : 9, e = smooth(t / 0.9), f = smooth((t - 1.1) / 1.1), a = i * 2.094 + time * (calm ? 0 : 0.7), ox = Math.cos(a) * 0.95, oz = Math.sin(a) * 0.95;
        const gx = i === found - 1 && t < 2.3 ? c.x : ox; c.show = e;
        if (t < 1.1) { c.y = -0.3 + e * 1.3; } else { const k0 = Math.min(1, dt * 4 + f * 0.05); c.x += (ox - c.x) * k0; c.z += (oz - c.z) * k0; c.y += (4.75 + (calm ? 0 : Math.sin(time * 2 + i) * 0.1) - c.y) * k0; }
        c.turn = time * 1.4 + i; c.s = 1.1 + (gx ? 0 : 0);
      });
      dish.turn = at; arm.rotation.y = at;
      const pow = playing ? 0.22 + near * 0.5 + (hold > 0 ? 0.35 : 0) : 0.2;
      beamMat.uniforms.power.value = pow; beamMat.uniforms.time.value = calm && !playing ? 0 : time; beamMat.uniforms.tone.value.set(near > 0.88 ? '#ffd36b' : '#8ff0dd');
      disc.position.set(Math.sin(at) * R, 0.05, Math.cos(at) * R); const dm2 = disc.material as THREE.MeshBasicMaterial; dm2.opacity = 0.2 + near * 0.4; dm2.color.set(near > 0.88 ? '#ffd36b' : '#8ff0dd'); disc.scale.setScalar(1 - near * 0.3 + Math.sin(time * 8) * 0.03 * near);
      bars.forEach((b, i) => (b.material as THREE.MeshBasicMaterial).color.set(playing && near * 6.4 > i + 0.4 ? (i > 4 ? '#ff6a4a' : i > 2 ? '#ffd36b' : '#7ff6e0') : '#22383b').multiplyScalar(playing && near * 6.4 > i + 0.4 ? 1.7 : 1));
      fog.forEach((s) => { const a = s.userData.a + (calm ? 0 : time * 0.07), r = s.userData.r; s.position.set(Math.cos(a) * r * 1.25, 0.45 + Math.sin(a * 3) * 0.15, Math.sin(a) * r); });
      live.halo(0).power = calm ? 0.6 : 0.3 + 0.6 * Math.max(0, Math.sin(time * 2.4)) ** 3;
      set.pose(live);
    },
    hit(j) { const p = set.find(j); if (!p) return undefined; if (p === dish) { if (!playing) begin(); else held = 0; return 'solid'; } if (p.name === 'hut') { bus.emit('pop'); bus.say(playing ? 'The meter on the hut climbs as you get close.' : 'The radio in the hut is still warm.'); return 'solid'; } return 'yes'; },
    call(what) { if (what === 'play') begin(); },
  };
}
