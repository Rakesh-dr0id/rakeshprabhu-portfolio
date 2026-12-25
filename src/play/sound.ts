import type { Happening } from '../world/events';

/** Every sound is made here, from scratch. Silent until the visitor turns it on. */
let ctx: AudioContext | null = null, out: GainNode;
let on = false;

export const soundOn = () => on;
export function setSound(v: boolean) {
  on = v;
  if (v && !ctx) {
    try {
      ctx = new AudioContext();
      out = ctx.createGain(); out.gain.value = 0.35;
      const c = ctx.createDynamicsCompressor(); out.connect(c).connect(ctx.destination);
    } catch { on = false; }
  }
  if (v) void ctx?.resume();
}

function tone(type: OscillatorType, from: number, to: number, at: number, len: number, vol: number, cut = 5000) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  f.type = 'lowpass'; f.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function noise(at: number, len: number, vol: number, freq: number) {
  if (!ctx) return;
  const t = ctx.currentTime + at, b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; g.gain.value = vol;
  s.connect(f).connect(g).connect(out); s.start(t);
}
const clack = (at = 0, k = 1) => { tone('triangle', 900 * k, 380 * k, at, 0.06, 0.35); noise(at, 0.04, 0.3, 2600 * k); };
// Sa Ri Ga Pa Dha: five notes that never clash.
const notes = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2].map((r) => 392 * r);

let trailNote = 0;
export function play(what: Happening | 'press' | 'find' | 'finish') {
  if (!on || !ctx) return;
  switch (what) {
    case 'honk': for (const at of [0, 0.2]) { tone('sawtooth', 400, 335, at, 0.17, 0.5, 1500); tone('square', 266, 224, at, 0.17, 0.22, 1100); } break;
    case 'coconut': tone('sine', 520, 700, 0, 0.09, 0.3); break;
    case 'land': tone('sine', 190, 62, 0, 0.18, 0.9); noise(0, 0.06, 0.4, 500); break;
    case 'coffee': for (let i = 0; i < 12; i++) tone('sine', 420 + i * 45, 520 + i * 60, 0.55 + i * 0.18, 0.12, 0.12); break;
    case 'letter': tone('triangle', 180, 520, 0, 0.16, 0.5); clack(0.05); break;
    case 'kite': noise(0, 0.5, 0.35, 1800); tone('sine', 700, 1500, 0, 0.35, 0.2); break;
    case 'jump': tone('triangle', 220, 660, 0, 0.22, 0.45); break;
    case 'flower': notes.slice(0, 4).forEach((f, i) => tone('sine', f * 2, f * 2, i * 0.06, 0.16, 0.25)); break;
    case 'breaker': tone('sine', 150, 90, 0, 0.2, 0.7); break;
    case 'pothole': tone('square', 120, 50, 0, 0.13, 0.5, 700); noise(0, 0.1, 0.5, 700); break;
    case 'chaos': noise(0, 0.9, 0.8, 500); for (let i = 0; i < 14; i++) clack(0.1 + Math.random() * 1.5, 0.6 + Math.random()); break;
    case 'right': [2, 4].forEach((n, i) => tone('triangle', notes[n], notes[n], i * 0.09, 0.22, 0.35)); break;
    case 'wrong': tone('square', 175, 120, 0, 0.2, 0.3, 800); break;
    case 'pop': tone('sine', 340, 620, 0, 0.08, 0.3); break;
    case 'ping': tone('sine', 1180, 1170, 0, 0.09, 0.16); break;
    case 'whoosh': noise(0, 0.4, 0.4, 900); break;
    case 'trail': tone('sine', notes[trailNote % 6] * 2, notes[trailNote++ % 6] * 2, 0, 0.18, 0.28); break;
    case 'rocket': noise(0.02, 0.5, 0.35, 420); tone('sine', 150, 60, 0, 0.25, 0.4); break;
    case 'win': [0, 1, 2, 3, 5, 5].forEach((n, i) => { tone('triangle', notes[n], notes[n], i * 0.1, 0.4, 0.35); tone('sine', notes[n] / 2, notes[n] / 2, i * 0.1, 0.4, 0.22); }); break;
    case 'find': [0, 2, 3, 5].forEach((n, i) => tone('triangle', notes[n], notes[n], i * 0.08, 0.3, 0.35)); break;
    case 'finish': [0, 1, 2, 3, 4, 5, 4, 5, 5].forEach((n, i) => { tone('triangle', notes[n], notes[n], i * 0.13, 0.5, 0.35); tone('sine', notes[n] / 2, notes[n] / 2, i * 0.13, 0.5, 0.25); }); break;
    default: clack();
  }
}

/**
 * The groove: a clay-pot rhythm, a low drone and a few plucked notes, made up
 * as it goes. It follows the night (sparse at dusk, fuller towards sunrise),
 * and the auto's engine hums along while it drives. Only with sound on.
 */
const STEP = 0.15; // four to a beat, and the beat is the one everything nods to
const pot = 'D..tk.t.D.tkt.t.', pot2 = 'D.ktD.t.k.tkD.tt';
let at16 = 0, nextAt = 0, engine: { o: OscillatorNode; g: GainNode; f: BiquadFilterNode } | null = null, last = 3;
export function groove(speed: number, night: number, _dt: number, hush = false) {
  if (!ctx) return;
  if (!on || hush) { engine?.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); nextAt = 0; return; }
  const now = ctx.currentTime;
  if (!engine) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = 46; f.type = 'lowpass'; f.frequency.value = 210; g.gain.value = 0;
    o.connect(f).connect(g).connect(out); o.start(); engine = { o, g, f };
  }
  engine.g.gain.setTargetAtTime(Math.min(0.34, speed * 0.16), now, 0.12);
  engine.o.frequency.setTargetAtTime(44 + Math.min(4, speed) * 17, now, 0.15);
  if (nextAt < now) nextAt = now + 0.06;
  while (nextAt < now + 0.22) {
    const t = nextAt - now, n = at16 % 16, bar = Math.floor(at16 / 16), hit = (bar % 4 === 3 ? pot2 : pot)[n];
    if (hit === 'D') { tone('sine', 128, 74, t, 0.2, 0.42); noise(t, 0.02, 0.1, 900); }
    if (hit === 't') { tone('sine', 640, 560, t, 0.05, 0.13); noise(t, 0.025, 0.08, 3400); }
    if (hit === 'k') tone('triangle', 420, 330, t, 0.05, 0.12);
    // Plucks wander up and down five notes, more of them as the night goes on.
    if (n % 2 === 0 && Math.random() < 0.2 + night * 0.28 && bar % 4 !== 3) {
      last = Math.max(0, Math.min(5, last + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
      const f = notes[last]; tone('triangle', f, f * 0.998, t, 0.5, 0.13, 2600); tone('sine', f * 2, f * 2, t, 0.22, 0.045);
    }
    if (n === 0) { tone('sine', notes[0] / 4, notes[0] / 4, t, 2.3, 0.12); tone('sine', notes[3] / 4, notes[3] / 4, t, 2.3, 0.07); }
    nextAt += STEP; at16++;
  }
}
