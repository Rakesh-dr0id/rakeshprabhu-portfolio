import * as THREE from 'three';

/**
 * The last coat: a soft glow around lamps, the sun and hot metal, a gentle
 * vignette and a little grain. Four small draws, so a phone can afford it.
 */
const quadVertex = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export class Polish {
  /** How much of the full resolution is drawn, 0.5 to 1. Changing it costs nothing. */
  sharp = 1;
  /** Without the glow, for a screen that struggles. */
  lean = false;
  get target() { return this.scene; }
  private scene: THREE.WebGLRenderTarget;
  private small: THREE.WebGLRenderTarget[];
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private stage = new THREE.Scene();
  private eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private pick: THREE.ShaderMaterial; private blur: THREE.ShaderMaterial; private mix: THREE.ShaderMaterial;

  constructor(private r: THREE.WebGLRenderer) {
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.scene = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, samples: 4 });
    this.small = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, o));
    const mat = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string, toneMapped = false) =>
      new THREE.ShaderMaterial({ uniforms, vertexShader: quadVertex, fragmentShader, depthTest: false, depthWrite: false, toneMapped });
    this.pick = mat({ t: { value: null }, px: { value: new THREE.Vector2() }, fit: { value: 1 } }, `
      varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float fit;
      vec3 hot(vec2 u){ vec3 c = min(texture2D(t, min(u * fit, vec2(fit) - px)).rgb, vec3(6.)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(1., 2.1, l); }
      void main(){ gl_FragColor = vec4((hot(vUv + px * vec2(-1., -1.)) + hot(vUv + px * vec2(1., -1.)) + hot(vUv + px * vec2(-1., 1.)) + hot(vUv + px)) * .25, 1.); }`);
    this.blur = mat({ t: { value: null }, d: { value: new THREE.Vector2() } }, `
      varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
      void main(){ vec3 c = texture2D(t, vUv).rgb * .227;
        c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * .316;
        c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * .0703;
        gl_FragColor = vec4(c, 1.); }`);
    this.mix = mat({ t: { value: null }, near: { value: null }, wide: { value: null }, time: { value: 0 }, fit: { value: 1 }, px: { value: new THREE.Vector2() }, glow: { value: 1 } }, `
      varying vec2 vUv; uniform sampler2D t, near, wide; uniform float time, fit, glow; uniform vec2 px;
      void main(){
        vec3 c = texture2D(t, min(vUv * fit, vec2(fit) - px)).rgb; if (glow > .5) c += texture2D(near, vUv).rgb * .3 + texture2D(wide, vUv).rgb * .34;
        vec2 q = vUv - .5; c *= 1. - dot(q, q) * .36;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + mod(time * 61., 97.), vec2(.06711056, .00583715))));
        gl_FragColor.rgb += (n - .5) * .014;
      }`, true);
    this.quad.frustumCulled = false;
    this.stage.add(this.quad);
  }

  resize(w: number, h: number) {
    this.scene.setSize(w, h);
    const q = (v: number, k: number) => Math.max(2, Math.round(v / k));
    this.small[0].setSize(q(w, 4), q(h, 4)); this.small[1].setSize(q(w, 4), q(h, 4));
    this.small[2].setSize(q(w, 12), q(h, 12)); this.small[3].setSize(q(w, 12), q(h, 12));
  }
  private draw(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.stage, this.eye); }
  private soften(a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, times: number) {
    const u = this.blur.uniforms;
    for (let i = 0; i < times; i++) {
      u.t.value = a.texture; u.d.value.set((1 + i * 0.6) / a.width, 0); this.draw(this.blur, b);
      u.t.value = b.texture; u.d.value.set(0, (1 + i * 0.6) / a.height); this.draw(this.blur, a);
    }
  }
  render(scene: THREE.Scene, camera: THREE.Camera, time: number) {
    const [a, b, c, d] = this.small, W = this.scene.width, H = this.scene.height, w = Math.round(W * this.sharp), h = Math.round(H * this.sharp);
    this.scene.viewport.set(0, 0, w, h); this.scene.scissor.set(0, 0, w, h); this.scene.scissorTest = this.sharp < 1;
    this.r.setRenderTarget(this.scene); this.r.render(scene, camera);
    if (!this.lean) {
      const k = this.pick.uniforms; k.t.value = this.scene.texture; k.px.value.set(1 / W, 1 / H); k.fit.value = this.sharp;
      this.draw(this.pick, a);
      this.soften(a, b, 1);
      this.blur.uniforms.t.value = a.texture; this.blur.uniforms.d.value.set(1 / a.width, 1 / a.height);
      this.draw(this.blur, c);
      this.soften(c, d, 1);
    }
    const u = this.mix.uniforms;
    u.fit.value = this.sharp; u.px.value.set(0.5 / W, 0.5 / H); u.glow.value = this.lean ? 0 : 1;
    u.t.value = this.scene.texture; u.near.value = a.texture; u.wide.value = c.texture; u.time.value = time;
    this.draw(this.mix, null);
  }
  dispose() { this.scene.dispose(); this.small.forEach((s) => s.dispose()); this.pick.dispose(); this.blur.dispose(); this.mix.dispose(); this.quad.geometry.dispose(); }
}
