import { paint, paints } from './paint';

/**
 * Buttons made of blocks. Each one is a real link or button with real words;
 * here it gets a painted front, cut into blocks that scatter on a press and
 * snap back, each kind in its own way.
 */
const SPRING = 'linear(0, .009, .035 2.1%, .141, .281 6.7%, .723 12.9%, .938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, .991, .977 51%, .974 53.8%, .975 57.1%, .997 69.8%, 1.003 76.9%, 1.004 83.8%, 1)';
const good = typeof CSS !== 'undefined' && CSS.supports('transition-timing-function', 'linear(0, 1)');
const spring = good ? SPRING : 'cubic-bezier(.3, 1.7, .5, 1)';

interface Bit { el: HTMLElement; x: number; y: number; c: number; r: number }
const made = new Map<HTMLElement, { kind: string; bits: Bit[]; letters: HTMLElement[]; w: number; h: number; rest?: number }>();

/** Put each letter in its own box, and keep the whole sentence for screen readers. */
export function setLabel(el: HTMLElement, text: string) {
  const say = document.createElement('span'), show = document.createElement('span');
  say.className = 'say-it'; say.textContent = text;
  show.className = 'letters'; show.setAttribute('aria-hidden', 'true');
  text.split(' ').forEach((word, i) => {
    if (i) show.append(' ');
    const w = document.createElement('span');
    w.className = 'word';
    for (const ch of word) { const l = document.createElement('i'); l.textContent = ch; w.append(l); }
    show.append(w);
  });
  el.replaceChildren(say, show);
  const b = el.closest<HTMLElement>('[data-btn]');
  const m = b && made.get(b);
  if (m) m.letters = [...b.querySelectorAll<HTMLElement>('i')];
}

function cut(el: HTMLElement) {
  const kind = el.dataset.btn!, w = el.offsetWidth, h = el.offsetHeight, was = made.get(el);
  if (!w || !h || (was && was.w === w && was.h === h)) return;
  const p = paints[kind] ?? paints.lorry;
  const cv = document.createElement('canvas');
  cv.width = w * 2; cv.height = h * 2;
  const c = cv.getContext('2d')!;
  c.scale(2, 2);
  paint(c, w, h, p);
  const url = `url(${cv.toDataURL()})`;
  const block = h > 70 ? 25 : 19;
  const cols = Math.max(3, Math.round(w / block)), rows = Math.max(2, Math.round(h / block));
  const box = el.querySelector<HTMLElement>('.bits') ?? el.insertBefore(document.createElement('span'), el.firstChild);
  box.className = 'bits'; box.setAttribute('aria-hidden', 'true');
  const bits: Bit[] = [];
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const b = document.createElement('b');
    const x = Math.round((q / cols) * w), y = Math.round((r / rows) * h), x1 = Math.round(((q + 1) / cols) * w), y1 = Math.round(((r + 1) / rows) * h);
    b.style.cssText = `left:${x}px;top:${y}px;width:${x1 - x}px;height:${y1 - y}px;background-image:${url};background-size:${w}px ${h}px;background-position:-${x}px -${y}px`;
    bits.push({ el: b, x: (x + x1) / 2, y: (y + y1) / 2, c: q / (cols - 1), r: r / Math.max(1, rows - 1) });
  }
  box.replaceChildren(...bits.map((b) => b.el));
  el.style.setProperty('--side', p.side); el.style.setProperty('--ink-on', p.ink);
  el.classList.add('cut');
  made.set(el, { kind, bits, letters: [...el.querySelectorAll<HTMLElement>('i')], w, h });
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Come apart, the way this kind of button does. `at` is where it was pressed, 0..1. */
export function burst(el: HTMLElement, at = { x: 0.5, y: 0.5 }, force = 1) {
  const m = made.get(el);
  if (!m) return;
  const { kind, bits, letters, w, h } = m, px = at.x * w, py = at.y * h;
  // Depth is only switched on while the blocks are in the air.
  el.classList.add('flying'); clearTimeout(m.rest); m.rest = window.setTimeout(() => el.classList.remove('flying'), 2200);
  const fly = (b: HTMLElement, frames: Keyframe[], duration: number, delay = 0) => { for (const a of b.getAnimations()) a.cancel(); b.animate(frames, { duration, delay, easing: 'linear', fill: 'backwards' }); };
  const apart = (to: string, hold = to): Keyframe[] => [
    { transform: 'none', easing: 'cubic-bezier(.1, .8, .3, 1)' },
    { transform: to, offset: 0.24, easing: 'ease-in-out' },
    { transform: hold, offset: 0.34, easing: spring },
    { transform: 'none' },
  ];
  const wave = (c: number, rise: number) => [{ transform: 'none', easing: 'ease-out' }, { transform: `translateY(${-rise}px) scaleY(1.12)`, offset: 0.22, easing: spring }, { transform: 'none' }] as Keyframe[];

  if (kind === 'breaker') {
    // The hump travels along the button and everything rides over it.
    for (const b of bits) fly(b.el, wave(b.c, 17 * force), 760, b.c * 260);
    letters.forEach((l, i) => fly(l, wave(0, 19 * force), 760, (i / letters.length) * 260));
  } else if (kind === 'pothole') {
    for (const b of bits) {
      const d = Math.hypot((b.x - w / 2) / w, (b.y - h / 2) / h) * 2;
      const deep = Math.max(0, 1 - d);
      fly(b.el, apart(`translate3d(${(w / 2 - b.x) * 0.25 * deep}px, ${8 * deep}px, 0) rotate(${rnd(-50, 50) * deep}deg) scale(${1 - 0.95 * deep ** 0.5})`), 1000, d * 60);
    }
    letters.forEach((l, i) => fly(l, apart(`translateY(${rnd(10, 22)}px) rotate(${rnd(-90, 90)}deg) scale(.25)`), 1050, i * 16));
  } else if (kind === 'horn') {
    // A rubber bulb: squeezed flat, then a fat blast.
    const squeeze: Keyframe[] = [{ transform: 'none', easing: 'ease-out' }, { transform: 'scale(1.16, .62)', offset: 0.13, easing: 'ease-out' }, { transform: 'scale(.94, 1.26)', offset: 0.28 }, { transform: 'scale(1.14, .68)', offset: 0.4 }, { transform: 'scale(.95, 1.22)', offset: 0.54, easing: spring }, { transform: 'none' }];
    fly(el.querySelector<HTMLElement>('.bits')!, squeeze, 900);
    letters.forEach((l, i) => fly(l, [{ transform: 'none' }, { transform: `translateY(-${12 + i * 2}px) scale(1.35) rotate(${rnd(-22, 22)}deg)`, offset: 0.28, easing: spring }, { transform: 'none' }], 900, i * 18));
  } else if (kind === 'jump') {
    const j: Keyframe[] = [{ transform: 'none', easing: 'ease-out' }, { transform: 'translateY(4px) scale(1.12, .7)', offset: 0.1, easing: 'cubic-bezier(.2, .7, .4, 1)' }, { transform: 'translateY(-30px) rotate(-9deg) scale(.94, 1.1)', offset: 0.36, easing: 'cubic-bezier(.6, 0, .9, .5)' }, { transform: 'translateY(3px) scale(1.14, .74)', offset: 0.58, easing: spring }, { transform: 'none' }];
    fly(el.querySelector<HTMLElement>('.bits')!, j, 900); fly(el.querySelector<HTMLElement>('.letters')!, j, 900);
  } else if (kind === 'board') {
    // Turned over block by block, like a shop sign.
    for (const b of bits) fly(b.el, [{ transform: 'none' }, { transform: `rotateX(${180 * force}deg) translateZ(14px)`, offset: 0.3 }, { transform: 'rotateX(360deg)', offset: 0.55, easing: spring }, { transform: 'rotateX(360deg)' }], 900, (b.c + b.r * 0.3) * 260);
    letters.forEach((l, i) => fly(l, wave(0, 10), 700, i * 22));
  } else {
    const wild = kind === 'chaos' ? 2.3 : 1;
    for (const b of bits) {
      const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy) + 14, f = (rnd(26, 58) * wild * force) / Math.pow(d / 30, 0.35);
      const x = (dx / d) * f + rnd(-9, 9), y = (dy / d) * f * 0.9 - rnd(4, 26) * wild;
      const turn = `rotate3d(${rnd(-1, 1).toFixed(2)}, ${rnd(-1, 1).toFixed(2)}, ${rnd(-1, 1).toFixed(2)}, ${rnd(-300, 300).toFixed(0)}deg)`;
      fly(b.el, apart(`translate3d(${x}px, ${y}px, ${rnd(0, 60)}px) ${turn}`, `translate3d(${x * 1.08}px, ${y + 7}px, 0) ${turn}`), kind === 'chaos' ? 1500 : 1150, d * 0.35);
    }
    letters.forEach((l, i) => fly(l, apart(`translate(${rnd(-14, 14) * wild}px, ${rnd(-24, 6) * wild}px) rotate(${rnd(-45, 45) * wild}deg)`), 1100, i * 7));
  }
}

export function startButtons(signal: AbortSignal, calm: () => boolean, pressed: (el: HTMLElement) => void) {
  const all = [...document.querySelectorAll<HTMLElement>('[data-btn]')];
  for (const el of document.querySelectorAll<HTMLElement>('[data-split]')) setLabel(el, el.textContent ?? '');
  // Only buttons on screen move; the rest rest.
  const seen = new IntersectionObserver((list) => { for (const e of list) e.target.classList.toggle('live', e.isIntersecting); }, { rootMargin: '40px' });
  const fit = new ResizeObserver((list) => { for (const e of list) cut(e.target as HTMLElement); });
  for (const el of all) {
    cut(el); seen.observe(el); fit.observe(el);
    let last = 0;
    const go = (e?: PointerEvent) => {
      if (performance.now() - last < 120) return;
      last = performance.now();
      const r = el.getBoundingClientRect();
      if (!calm()) burst(el, e ? { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } : undefined);
      pressed(el);
    };
    // A click comes from fingers, mice and keyboards alike.
    el.addEventListener('click', (e) => go(e.detail ? (e as PointerEvent) : undefined), { signal });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || calm()) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -26}deg`);
      el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 22}deg`);
    }, { signal });
    el.addEventListener('pointerleave', () => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); }, { signal });
  }
  signal.addEventListener('abort', () => { seen.disconnect(); fit.disconnect(); });
}

/** Every button on screen comes apart at once. */
export function burstAll(except?: HTMLElement) {
  for (const el of made.keys()) if (el !== except && el.classList.contains('live')) setTimeout(() => burst(el, undefined, 1.5), rnd(0, 160));
}
