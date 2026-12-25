import * as THREE from 'three';

/** Sky, sun, moon, stars and the hills on the horizon, all in one draw. */
export function heavens() {
  const c = () => ({ value: new THREE.Color() }), n = (v = 0) => ({ value: v });
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { top: c(), mid: c(), low: c(), sunTone: c(), hill: c(), sun: n(), stars: n(), moon: n(), time: n(), linear: n(), speed: n(), back: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() } },
    vertexShader: `varying vec3 vRay; uniform mat4 back;
      void main(){ vec4 a = back * vec4(position.xy, 1., 1.); vec4 b = back * vec4(position.xy, -1., 1.); vRay = a.xyz / a.w - b.xyz / b.w; gl_Position = vec4(position.xy, 1., 1.); }`,
    fragmentShader: `precision highp float;
      varying vec3 vRay; uniform vec3 top, mid, low, sunTone, hill, eye; uniform float sun, stars, moon, time, linear;
      float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(vec2(i, 7.)), h1(vec2(i + 1., 7.)), f); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
      void main(){
        vec3 d = normalize(vRay);
        float y = d.y, az = atan(d.x, -d.z);
        // The sun sits behind the first and the last stop, straight ahead of the resting camera.
        vec3 sd = normalize(vec3(0., sun, -1.));
        float toward = max(0., dot(d, sd));
        vec3 c = mix(low, mid, smoothstep(-.02, .2, y)); c = mix(c, top, smoothstep(.12, .62, y));
        c = mix(c, low, pow(toward, 9.) * .5 * smoothstep(.5, .0, y) * smoothstep(-.35, .02, sun));
        // Long thin clouds that catch the last light.
        float cl = n2(vec2(az * 3.2 + time * .004, y * 26.)) * .6 + n2(vec2(az * 8. - time * .006, y * 58.)) * .4;
        c = mix(c, mix(mid, sunTone, .35 + .4 * pow(toward, 6.)), smoothstep(.56, .82, cl) * smoothstep(.02, .1, y) * smoothstep(.5, .16, y) * .55);
        // Stars.
        vec2 sp = vec2(az * 60., asin(clamp(y, -1., 1.)) * 60.); vec2 ci = floor(sp); float r = h1(ci);
        vec2 off = vec2(h1(ci + 3.1), h1(ci + 9.7)) * .7 + .15; float sd2 = length(fract(sp) - off);
        c += step(.93, r) * smoothstep(.1, .0, sd2) * stars * (.5 + .5 * sin(time * (1. + r * 2.) + r * 60.)) * smoothstep(.04, .3, y) * vec3(1., .95, .85);
        // Sun and moon.
        float ang = acos(clamp(dot(d, sd), -1., 1.));
        float disc = smoothstep(.111, .109, ang) * smoothstep(-.17, -.05, sun);
        vec3 face = mix(vec3(.96, .24, .3), sunTone, smoothstep(sun - .15, sun + .1, y));
        c = mix(c, face, disc); c += face * exp(-max(0., ang - .11) * 7.) * .42 * (1. - disc) * smoothstep(-.17, .02, sun);
        vec3 md = normalize(vec3(.34, .42, -1.)); float ma = acos(clamp(dot(d, md), -1., 1.));
        float crater = n2(vec2(d.x, d.y) * 46.) * .16;
        c = mix(c, vec3(.96, .94, .86) - crater, smoothstep(.052, .05, ma) * moon); c += vec3(.5, .55, .8) * exp(-ma * 9.) * .22 * moon;
        // Two ranges of hills; the nearer one is darker.
        float far = .034 + n1(az * 5.) * .05 + n1(az * 13.) * .016, near = .012 + n1(az * 7. + 40.) * .034 + n1(az * 22.) * .008;
        c = mix(c, mix(hill, low, .5), smoothstep(far + .002, far, y)); c = mix(c, mix(hill, low, .22), smoothstep(near + .002, near, y));
        float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        c += (g - .5) / 255.;
        if (linear > .5) { vec3 l = pow(clamp(c, 0., .97), vec3(2.2)); float m = min(l.r, min(l.g, l.b)); c = (l + (m < .04 ? sqrt(m / 6.25) - m : .04)) / 1.02; }
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false; quad.renderOrder = -10;
  return { quad, mat };
}

/** Rockets: every spark works out its own path, so a burst costs one draw. */
export class Fireworks {
  readonly points: THREE.Points;
  private n = 720; private next = 0; private mat: THREE.ShaderMaterial;
  constructor() {
    const g = new THREE.BufferGeometry(), f = (k: number) => new THREE.BufferAttribute(new Float32Array(this.n * k), k);
    g.setAttribute('position', f(3)); g.setAttribute('go', f(3)); g.setAttribute('tone', f(3)); g.setAttribute('born', new THREE.BufferAttribute(new Float32Array(this.n).fill(-99), 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { time: { value: 0 }, px: { value: 600 } },
      vertexShader: `attribute vec3 go, tone; attribute float born; uniform float time, px; varying vec4 v;
        void main(){ float a = time - born; float k = 1. - exp(-a * 2.4); vec3 p = position + go * k * .9 - vec3(0., a * a * .7, 0.);
          float life = a < 0. ? 0. : max(0., 1. - a / 1.9); v = vec4(tone, life * (.6 + .4 * sin(a * 40. + born * 99. + go.x * 30.)));
          vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = life > 0. ? (.05 + .1 * life) * px / -m.z : 0.; }`,
      fragmentShader: 'varying vec4 v; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(v.rgb * v.a * 2.2 * max(0., 1. - d), 1.); }',
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
  }
  burst(x: number, y: number, z: number, time: number, hex: string) {
    const g = this.points.geometry, P = g.getAttribute('position'), G = g.getAttribute('go'), T = g.getAttribute('tone'), B = g.getAttribute('born'), c = new THREE.Color(hex), v = new THREE.Vector3();
    for (let i = 0; i < 90; i++) {
      const k = this.next; this.next = (this.next + 1) % this.n;
      v.setFromSphericalCoords(2.1 * (0.75 + Math.random() * 0.35), Math.acos(1 - 2 * ((i + 0.5) / 90)), i * 2.39996);
      P.setXYZ(k, x, y, z); G.setXYZ(k, v.x, v.y, v.z); B.setX(k, time);
      if (i % 5 === 0) T.setXYZ(k, 1, 0.9, 0.7); else T.setXYZ(k, c.r, c.g, c.b);
    }
    for (const a of [P, G, T, B]) a.needsUpdate = true;
  }
  /** Sparks from the back of something moving. */
  spray(x: number, y: number, z: number, dx: number, dz: number, time: number, many: number) {
    const g = this.points.geometry, P = g.getAttribute('position'), G = g.getAttribute('go'), T = g.getAttribute('tone'), B = g.getAttribute('born'), r = () => Math.random() - 0.5;
    for (let i = 0; i < many; i++) {
      const k = this.next; this.next = (this.next + 1) % this.n;
      P.setXYZ(k, x + r() * 0.1, y + r() * 0.1, z + r() * 0.1); G.setXYZ(k, dx * (0.6 + Math.random()) + r() * 0.8, r() * 0.7 + 0.15, dz * (0.6 + Math.random()) + r() * 0.8); B.setX(k, time - 0.8);
      if (i % 3) T.setXYZ(k, 0.8, 0.3, 0.05); else T.setXYZ(k, 0.8, 0.6, 0.25);
    }
    for (const a of [P, G, T, B]) a.needsUpdate = true;
  }
  tick(time: number, px: number) { this.mat.uniforms.time.value = time; this.mat.uniforms.px.value = px; }
}
