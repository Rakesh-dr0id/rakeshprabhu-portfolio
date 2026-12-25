import { fetchFolk, fetchRickshaw } from './models/rickshaw';
import { boost, contact, entries, hunt, people, person } from '@/data/site';
import { roadControls } from './road';
import { burstAll, startButtons } from '../play/buttons';
import { startHunt } from '../play/hunt';
import { groove, play, setSound, soundOn } from '../play/sound';
import { bus, type Happening } from './events';
import { basket } from './street';
import { World, type Scene, type Stage } from './world';

/**
 * Joins the page to the 3D world. The page is ordinary HTML and works without
 * any of this; `data-scene` says which scene belongs to a section and
 * `data-stage` marks the space left free for the object.
 */
export function startWorld(): () => void {
  const root = document.documentElement;
  const canvas = document.querySelector<HTMLCanvasElement>('#world');
  const sections = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
  if (!canvas || !sections.length) return () => {};

  const scenes: Scene[] = [
    { object: person.object, letters: person.letters, room: person.room, name: person.name },
    ...entries.map((e) => ({ name: e.stop ?? e.name, object: e.object ?? 'letters' as const, letters: e.letters ?? e.name[0], room: e.room })),
    { object: person.object, letters: contact.letters, room: person.room, name: 'Say hello' },
  ];

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const small = Math.min(innerWidth, innerHeight) < 760 && matchMedia('(pointer: coarse)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const weak = (nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4;

  const off = new AbortController();
  const on = <T extends Event>(t: EventTarget, type: string, f: (e: T) => void, o: AddEventListenerOptions = {}) =>
    t.addEventListener(type, f as EventListener, { ...o, signal: off.signal });

  const lane = document.querySelector<HTMLElement>('.lane'), paam = document.querySelector<HTMLElement>('#ride');
  let world: World | null = null;
  let raf = 0, stopped = false, active = -1;
  let dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);

  const plain = () => root.classList.contains('plain');
  const stageOf = (el: HTMLElement): Stage => {
    const s = el.querySelector<HTMLElement>('[data-stage]')!.getBoundingClientRect();
    // Leave room for the line above the scene and the buttons under it.
    const over = el.querySelector('[data-ask]') ? 46 : 0, under = over ? 30 : 0;
    return { x: s.left, y: s.top - el.getBoundingClientRect().top + over, w: s.width, h: s.height - over - under };
  };

  // --- which section are we in -----------------------------------------
  const bar = document.querySelector<HTMLElement>('.top');
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-for]')];
  // Where the sections are, measured only when the page changes shape.
  let at0 = scrollY, high = innerHeight, spans: [number, number][] = [], laneW = 0;
  const measure = () => {
    high = innerHeight; at0 = scrollY;
    spans = sections.map((s) => { const r = s.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; });
    laneW = lane && paam ? lane.clientWidth - paam.offsetWidth : 0;
  };
  /** How many stops along the page is: 2 while section two is being read, 2.5 halfway to the next. */
  // --- boost: the rockets drive you to the next stop; touch the page and you have the wheel again ---
  let flight = 0, litOnce = false;
  const land = () => { if (flight) { cancelAnimationFrame(flight); flight = 0; world?.unboost(); } };
  for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) on(window, e, land, { passive: true, capture: true });
  const ignite = () => {
    const i = Math.round(where()), next = sections[i + 1];
    if (still.matches || !world || plain()) { next?.scrollIntoView({ behavior: 'instant' }); return; }
    play('rocket'); play('whoosh');
    if (!next) { world.boost(3.4); world.rockets(2.5); game.say(boost.last); return; }
    if (!litOnce) { litOnce = true; game.say(boost.first); }
    const from = scrollY, to = next.getBoundingClientRect().top + scrollY, long = 3000, t0 = performance.now();
    world.boost(long / 1000 - 0.25);
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / long)), e = t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
      scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
      flight = t < 1 ? requestAnimationFrame(step) : 0;
    };
    flight = requestAnimationFrame(step);
  };
  const where = () => {
    const h = high, slack = h * 0.14, y = at0;
    for (let i = 0; i < sections.length - 1; i++) {
      const end = spans[i][1] - y - h, next = spans[i + 1][0] - y;
      if (end > 0) return i;
      if (next > 0) return i + Math.max(0, Math.min(1, (-end - slack) / Math.max(1, next - end - slack * 2)));
    }
    return sections.length - 1;
  };
  const locate = () => {
    const s = where(), i = Math.round(s);
    if (!plain()) world?.drive(s);
    root.classList.toggle('riding', !still.matches && !plain() && s - Math.floor(s) > 0.2 && s - Math.floor(s) < 0.74);
    if (i === active) return;
    active = i;
    const el = sections[i];
    // Only the bar takes the room's colours, so nothing else on the page has to be worked out again.
    bar?.style.setProperty('--accent', scenes[i].room.accent);
    bar?.style.setProperty('--dark', scenes[i].room.dark);
    stageX = el.querySelector('[data-stage]')!.getBoundingClientRect().left;
    root.dataset.area = el.dataset.area ?? '';
    for (const a of links) {
      const here = a.dataset.for === el.id || a.dataset.for === el.dataset.area;
      if (here) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      if (here && a.dataset.for === el.id) a.parentElement?.parentElement?.scrollTo({ left: a.offsetLeft - 24, behavior: still.matches ? 'auto' : 'smooth' });
    }
    if (world && !plain()) wanted = i;
    if (still.matches && world && !plain()) { arriveAt(); world.step(1 / 60); }
    drop(el.querySelector('h1, h3, .say'));
  };
  /** Build the stop once the auto is nearly there, so a long jump doesn't build every stop it passes. */
  let wanted = -1, shown = -1;
  const arriveAt = () => {
    if (!world || wanted === shown || wanted < 0) return;
    if (shown >= 0 && !still.matches && (!world.near(wanted) || !world.built4(wanted))) return;
    if (wanted === sections.length - 1 && shown >= 0 && !still.matches) setTimeout(() => world?.rockets(basket.count > 0 ? 5 : 2.4), 900);
    shown = wanted;
    world.show(shown, stageOf(sections[shown]));
  };
  // A headline lands word by word when its scene arrives.
  const drop = (h: HTMLElement | null) => {
    if (!h || plain() || still.matches || !root.classList.contains('ready')) return;
    if (!h.querySelector('.fall')) h.innerHTML = h.innerHTML.split(' ').map((w) => `<span class="fall">${w}</span>`).join(' ');
    h.querySelectorAll<HTMLElement>('.fall').forEach((w, k) => {
      const a = ((k * 47) % 26) - 13;
      w.animate([
        { transform: `translateY(-46px) rotate(${a}deg)`, opacity: 0, easing: 'cubic-bezier(.5, 0, .9, .6)' },
        { transform: 'translateY(0) scale(1.08, .8)', opacity: 1, offset: 0.45, easing: 'ease-out' },
        { transform: `translateY(-7px) rotate(${-a / 4}deg)`, offset: 0.68, easing: 'ease-in' },
        { transform: 'none', opacity: 1 },
      ], { duration: 620, delay: k * 45, fill: 'backwards' });
    });
  };

  // --- what the street does back ------------------------------------------
  const calm = () => still.matches;
  const buzz = (p: number | number[]) => { if (!still.matches) try { navigator.vibrate?.(p); } catch { /* not every phone */ } };
  const hands: Partial<Record<Happening, number | number[]>> = { honk: [35, 60, 35], coconut: 12, land: 28, letter: 18, chaos: [20, 30, 60, 30, 90], right: [12, 30, 12], wrong: 60, pop: 8, win: [25, 40, 25, 40, 90], pothole: 45, breaker: [15, 40, 15], trail: 8, jump: 15, flower: [10, 30, 10], kite: 20, knock: 10, coffee: 10 };
  const game = startHunt(off.signal, calm, () => { world?.celebrate(); burstAll(); buzz([30, 40, 30, 40, 120]); });
  bus.on = (what) => {
    play(what);
    buzz(hands[what] ?? 0);
    if (what === 'honk') honked();
    game.found(what);
    if (what === 'win' || what === 'flower') prize();
    if (what === 'trail') { if (basket.count === 1) setTimeout(() => game.say(hunt.road), 500); tell(); purse?.animate([{ transform: 'none' }, { transform: 'scale(1.35) rotate(-10deg)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); if (basket.count === basket.total) { play('finish'); world?.rockets(9); } }
  };
  // Each stop's game pays out once.
  const paid = new Set<number>();
  const prize = () => {
    if (paid.has(active)) return;
    paid.add(active); basket.count += basket.prize; tell();
    setTimeout(() => { game.say(hunt.prize.replace('{n}', String(basket.prize))); purse?.animate([{ transform: 'none' }, { transform: 'scale(1.7) rotate(-14deg)' }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }); }, 900);
    if (!calm()) { world?.rockets(3.2); burstAll(); }
  };
  const lastSaid = new Map<number, number>();
  bus.chat = (who) => { const lines = people[who % people.length], n = (lastSaid.get(who) ?? -1) + 1; lastSaid.set(who, n); game.say(lines[n % lines.length]); };
  bus.say = (text) => {
    const p = sections[active]?.querySelector<HTMLElement>('[data-ask]');
    if (!p) return;
    p.textContent = text;
    if (!calm()) p.animate([{ transform: 'scale(.86) translateY(8px)', opacity: 0.3 }, { transform: 'scale(1.04)', opacity: 1, offset: 0.55 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
  };
  const honked = () => paam?.classList.contains('honk') || (paam?.classList.add('honk'), setTimeout(() => paam?.classList.remove('honk'), 900));
  startButtons(off.signal, calm, (b) => {
    play('press'); buzz(12);
    if (b.hasAttribute('data-honk')) { if (world && !plain()) world.honk(); else bus.emit('honk'); }
    if (b.hasAttribute('data-play') && world && !plain()) world.ask('play');
    if (b.hasAttribute('data-boost')) { ignite(); }
    if (b.hasAttribute('data-chaos')) {
      if (world) world.chaos(); else bus.emit('chaos');
      if (!calm()) { burstAll(b); root.classList.remove('shaken'); void root.offsetWidth; root.classList.add('shaken'); }
    }
  });
  if (paam) on(paam, 'click', () => { if (world && !plain()) world.honk(); else bus.emit('honk'); });
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-sound]'))
    on(b, 'click', () => { setSound(!soundOn()); b.setAttribute('aria-pressed', String(soundOn())); b.textContent = soundOn() ? 'Turn sound off' : 'Turn sound on'; play('honk'); });

  // --- the little auto drives the length of the page ------------------------
  const road = { x: 0, v: 0, roll: 0, raf: 0, face: 1, tilt: 0 };
  const drive = () => {
    road.raf = 0;
    if (!paam || !lane) return;
    const to = (where() / (sections.length - 1)) * laneW;
    const gap = to - road.x;
    if (still.matches) { road.x = to; road.v = 0; } else { road.v = road.v * 0.8 + gap * 0.045; road.x += road.v; }
    if (Math.abs(road.v) > 0.4) road.face = road.v > 0 ? 1 : -1;
    road.tilt += (Math.max(-12, Math.min(12, -Math.abs(road.v) * 1.1)) - road.tilt) * 0.2;
    road.roll += road.v * 12;
    paam.style.transform = `translateX(${road.x.toFixed(1)}px) scaleX(${road.face}) rotate(${road.tilt.toFixed(1)}deg)`;
    if (Math.abs(road.v) > 0.6) paam.style.setProperty('--roll', `${(Math.round((road.roll * road.face) / 12) * 12).toFixed(0)}deg`);
    if (Math.abs(gap) > 0.4 || Math.abs(road.v) > 0.1) road.raf = requestAnimationFrame(drive);
  };
  const follow = () => { if (!road.raf) road.raf = requestAnimationFrame(drive); };
  off.signal.addEventListener('abort', () => cancelAnimationFrame(road.raf));

  // Tilt the phone and the street tilts with it, where the browser allows it.
  if (matchMedia('(pointer: coarse)').matches) {
    let rest: number | null = null;
    on<DeviceOrientationEvent>(window, 'deviceorientation', (e) => {
      if (e.gamma === null || e.beta === null || still.matches || down) return;
      rest ??= e.beta;
      rest += (e.beta - rest) * 0.01;
      world?.lean(Math.max(-1, Math.min(1, e.gamma / 28)), Math.max(-1, Math.min(1, (e.beta - rest) / 28)));
    });
  }

  // --- frames -----------------------------------------------------------
  const tag = document.querySelector<HTMLElement>('#tag');
  let stageX = 0;
  let before = 0;
  // Touch screens run at a steady 60, whatever the panel can do: even steps look smoother than uneven fast ones.
  const steady = matchMedia('(pointer: coarse)').matches;
  /** Average time between frames, how sharp we draw, and how sharp has proved too much. */
  const pace = { ms: 16.7, sharp: 1, most: 1, good: 0, bad: 0, level: 0, beat: 0 };
  const balance = (ms: number) => {
    if (ms > 90) return; // a hiccup elsewhere, not a sign of the times
    pace.ms += (ms - pace.ms) * 0.07;
    const goal = 16.7;
    if (++pace.beat % 10 || !world) return;
    if (pace.ms > goal * 1.16) {
      pace.good = 0; pace.bad++;
      if (pace.sharp > 0.56) { pace.most = Math.max(0.6, Math.min(pace.most, pace.sharp) - 0.01); pace.sharp = Math.max(0.55, pace.sharp - 0.05); }
      else if (pace.bad > 9 && pace.level < 2) { pace.level++; pace.bad = 0; world.relief(pace.level); }
    } else if (pace.ms < goal * 1.05) {
      pace.bad = 0;
      if (++pace.good > 18) { pace.good = 12; pace.most = Math.min(1, pace.most + 0.004); pace.sharp = Math.min(pace.most, pace.sharp + 0.015); }
    }
    if (!world.sharpness(pace.sharp) && pace.bad > 9 && dpr > 1) { pace.bad = 0; dpr = Math.max(1, dpr * 0.85); size(); }
  };
  // A small readout for finding slow stretches: open the page with #speed at the end of the address, or tap the marigold count five times.
  let gauge: HTMLElement | null = null, taps = 0;
  const meter = () => { if (gauge) { gauge.remove(); gauge = null; } else gauge = document.body.appendChild(Object.assign(document.createElement('output'), { id: 'speed' })); };
  if (location.hash === '#speed') meter();
  const counter = document.querySelector('#basket');
  if (counter) on<PointerEvent>(counter, 'click', (e) => { taps = e.timeStamp - tapped < 600 ? taps + 1 : 1; tapped = e.timeStamp; if (taps === 5) { taps = 0; meter(); } });
  let tapped = 0;
  const log = { t: 0, n: 0, sum: 0, worst: 0, slow: new Map<string, number>() };
  const readout = (now: number, ms: number) => {
    if (!gauge || !world) return;
    log.n++; log.sum += ms; log.worst = Math.max(log.worst, ms);
    if (ms > 34) { const k = `${world.nearest + 1} ${scenes[world.nearest].name}`; log.slow.set(k, (log.slow.get(k) ?? 0) + 1); }
    if (now - log.t < 500) return;
    gauge.textContent = `Stop ${world.nearest + 1}, ${scenes[world.nearest].name}\n${Math.round((log.n * 1000) / log.sum)} frames a second, longest ${Math.round(log.worst)} ms, sharpness ${Math.round(pace.sharp * 100)}%\nLong frames so far: ${[...log.slow].map(([k, v]) => `${k}: ${v}`).join(', ') || 'none'}`;
    log.t = now; log.n = log.sum = log.worst = 0;
  };
  let moved = false, y0 = scrollY;
  const scrolled = () => {
    moved = false;
    world?.blow((at0 - y0) * 0.045);
    y0 = at0;
    locate();
    follow();
    if (at0 > 40) world?.skip();
  };
  const frame = (now: number) => {
    raf = 0;
    if (stopped || !world || plain()) return;
    if (steady && before && now - before < 12.5) { raf = requestAnimationFrame(frame); return; }
    const gap = before ? now - before : 16.7;
    before = now;
    // Small wobbles in the clock are ironed out, so motion stays even.
    const dt = Math.abs(gap - 16.7) < 4 ? 1 / 60 : gap / 1000;
    balance(gap); readout(now, gap);
    if (moved) scrolled();
    arriveAt();
    groove(world.travelling, world.progress, dt);
    world.step(Math.max(0.001, dt));
    world.render();
    const pin = roadControls.pin;
    if (tag) {
      const show = pin && scenes[active]?.object === 'road';
      const at = show ? world.toScreen(pin.x, pin.y, pin.z) : null;
      tag.hidden = !at || at.x < stageX + 40 || at.x > canvas.clientWidth - 40;
      if (pin && at && !tag.hidden) {
        const word = pin.kind === 'breaker' ? 'Speed breaker' : 'Pothole';
        if (tag.textContent !== word) { tag.textContent = word; tag.dataset.kind = pin.kind; }
        tag.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%)`;
        tag.style.opacity = String(Math.min(1, pin.age * 3 - 0.8));
      }
    }
    // What time is left goes into getting the next stop ready.
    if (gap < 40) world.work(world.travelling > 0.3 ? 1.5 : 4);
    raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!raf && world && !plain()) { before = 0; raf = requestAnimationFrame(frame); } };
  const size = () => world?.resize(canvas.clientWidth, canvas.clientHeight, dpr);

  let width = 0;
  const refit = () => {
    if (!world) return;
    // Phone address bars change the height while scrolling; only the width asks for a new layout.
    if (canvas.clientWidth !== width || Math.abs(canvas.clientHeight - canvasH) > 4) { width = canvas.clientWidth; canvasH = canvas.clientHeight; size(); }
    if (shown >= 0) world.show(shown, stageOf(sections[shown]));
  };
  let canvasH = 0;

  // --- hands ------------------------------------------------------------
  const at = (e: PointerEvent) => [(e.clientX / canvas.clientWidth) * 2 - 1, 1 - (e.clientY / canvas.clientHeight) * 2] as const;
  let down: { id: number; x: number; y: number; t: number; lx: number; ly: number; lt: number; moved: boolean } | null = null;
  on<PointerEvent>(canvas, 'pointerdown', (e) => {
    world?.skip();
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, lx: e.clientX, ly: e.clientY, lt: e.timeStamp, moved: false };
    canvas.setPointerCapture(e.pointerId);
    world?.grab();
    root.classList.add('touched');
  });
  on<PointerEvent>(window, 'pointermove', (e) => {
    if (!world) return;
    const [x, y] = at(e);
    if (down && e.pointerId === down.id) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
      if (down.moved) world.drag(e.clientX - down.lx, e.pointerType === 'mouse' ? e.clientY - down.ly : 0, (e.timeStamp - down.lt) / 1000);
      down.lx = e.clientX; down.ly = e.clientY; down.lt = e.timeStamp;
      if (e.pointerType === 'mouse') world.leave(); else world.hover(x, y, 0.4);
    } else if (e.pointerType === 'mouse') {
      world.hover(x, y);
      if (e.target === canvas && e.timeStamp - peeked > 90) { peeked = e.timeStamp; canvas.style.cursor = world.over(x, y) ? 'pointer' : ''; }
    }
  }, { passive: true });
  const up = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    if (e.type === 'pointerup' && !down.moved && e.timeStamp - down.t < 400) world?.tap(...at(e));
    if (e.pointerType !== 'mouse') world?.leave();
    world?.release();
    down = null;
  };
  on(window, 'pointerup', up);
  on(window, 'pointercancel', up);
  on(document, 'pointerleave', () => world?.leave());

  let peeked = 0;
  on(window, 'scroll', () => {
    // Read once here, used once per frame below.
    at0 = scrollY; moved = true;
    if (!raf) scrolled();
  }, { passive: true });
  on(window, 'resize', () => { measure(); refit(); });
  const shape = new ResizeObserver(measure);
  shape.observe(document.querySelector('main')!);
  if (lane) shape.observe(lane);
  off.signal.addEventListener('abort', () => shape.disconnect());
  on(document, 'visibilitychange', () => { before = 0; if (document.hidden) groove(0, 0, 0, true); });

  // --- the road's own controls -------------------------------------------
  const read = document.querySelector<HTMLElement>('#road-read');
  const speed = document.querySelector<HTMLElement>('#road-speed');
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-bump]'))
    on(b, 'click', () => roadControls.add(b.dataset.bump as 'breaker' | 'pothole'));
  const cruise = document.querySelector<HTMLInputElement>('#road-cruise');
  if (cruise) on(cruise, 'input', () => roadControls.cruise(+cruise.value));
  roadControls.onSpeed = (k) => { if (speed) speed.textContent = `${k} km/h`; };
  for (const b of document.querySelectorAll('[data-jump]')) on(b, 'click', () => roadControls.jump());
  const tally = document.querySelector<HTMLElement>('#road-score');
  roadControls.onScore = (s) => { if (tally) tally.textContent = `${s.mapped} ${s.mapped === 1 ? 'bump' : 'bumps'} mapped, ${s.flowers} marigolds caught`; };
  roadControls.onFound = (f) => {
    if (!read) return;
    const word = f.kind === 'breaker' ? 'Speed breaker.' : f.kind === 'pothole' ? 'Pothole.' : 'Not sure.';
    read.dataset.kind = f.kind;
    read.textContent = `${word} ${f.why}.`;
  };

  // --- plain view ---------------------------------------------------------
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-plain]'))
    on(b, 'click', () => {
      const now = root.classList.toggle('plain');
      for (const q of document.querySelectorAll('[data-plain]')) q.textContent = now ? 'Back to 3D' : 'Read it as plain text';
      active = -1;
      measure();
      if (now) scrollTo(0, 0); else { refit(); world?.place4(where()); go(); }
      locate();
    });

  // --- marigolds from the road, for the garland at the end -------------------
  const purse = document.querySelector<HTMLElement>('#basket'), ending = document.querySelector<HTMLElement>('#garland');
  const tell = () => {
    // Without motion there is no driving, so the garland simply hangs there, full.
    if (still.matches) basket.count = basket.total;
    for (const e of [purse, ending]) if (e) e.hidden = still.matches;
    const { count, total } = basket;
    if (purse) { purse.querySelector('b')!.textContent = String(count); purse.classList.toggle('some', count > 0); }
    if (ending) ending.textContent = (count === 0 ? contact.garland.none : count < total ? contact.garland.some : contact.garland.all).replace('{n}', String(count)).replace('{of}', String(total));
  };

  // The detailed auto is fetched while the rest is built; if the line is slow, the simple one drives until it comes.
  const base = new URL('auto/', document.baseURI).href, size4 = weak ? 'low' : small ? 'mid' : 'high';
  const autoReady = fetchRickshaw(base, size4), folkReady = fetchFolk(base, size4);
  const lettersReady = document.fonts?.load('800 40px "Anek Latin"', 'ROCKY').catch(() => []) ?? Promise.resolve();
  lettersReady.then(async () => {
    if (stopped) return;
    try {
      world = new World({
        canvas, scenes, calm: still.matches, shadows: !weak, polish: !weak,
        pieces: weak ? 2300 : small ? 3200 : 5200,
      });
    } catch {
      root.classList.add('flat');
      return;
    }
    on(still, 'change', () => { if (world) world.calm = still.matches; });
    on(canvas, 'webglcontextlost', (e) => { e.preventDefault(); root.classList.add('flat'); });
    on(canvas, 'webglcontextrestored', () => root.classList.remove('flat'));
    width = canvas.clientWidth; canvasH = canvas.clientHeight;
    size();
    measure();
    const here = world;
    await Promise.race([Promise.all([autoReady, folkReady]), new Promise((ok) => setTimeout(ok, 3000))]);
    if (stopped) return;
    here.freshAuto();
    for (const late of [autoReady, folkReady]) late.then((ok) => { if (ok && !stopped) here.freshAuto(); });
    await here.open();
    if (stopped) return;
    active = -1;
    if (scrollY < 40 && (!location.hash || gauge)) world.arrive();
    world.place4(where());
    locate();
    tell();
    (window as { inspectWorld?: (w: World) => void }).inspectWorld?.(world); // for tests
    // The first picture is the slowest one, so it's drawn before anybody sees it.
    if (!plain()) { arriveAt(); world.step(1 / 60); world.render(); await new Promise((ok) => setTimeout(ok, 30)); if (stopped) return; }
    root.classList.add('ready');
    drop(document.querySelector('h1'));
    follow();
    go();
  });
  measure();
  locate();

  return () => { stopped = true; cancelAnimationFrame(raf); off.abort(); world?.dispose(); world = null; };
}
