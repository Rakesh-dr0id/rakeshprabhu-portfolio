import { hunt } from '@/data/site';
import { kolamLit } from '../world/street';
import { play } from './sound';

const KEY = 'rakesh-kolam';

/** Keeps track of what the visitor has found and draws the kolam for it. */
export function startHunt(signal: AbortSignal, calm: () => boolean, finished: () => void) {
  const sheet = document.querySelector<HTMLDialogElement>('#hunt')!;
  const toast = document.querySelector<HTMLElement>('#toast')!;
  const have = new Set<string>();
  try { for (const id of JSON.parse(localStorage.getItem(KEY) ?? '[]')) if (hunt.finds.some((f) => f.id === id)) have.add(id); } catch { /* a fresh start is fine */ }
  const total = hunt.finds.length;
  let timer = 0;

  const draw = () => {
    kolamLit.count = have.size;
    for (const mark of document.querySelectorAll('.kolam')) mark.querySelectorAll('path').forEach((p, i) => p.classList.toggle('on', i < have.size));
    for (const n of document.querySelectorAll('[data-count]')) n.textContent = `${have.size}/${total}`;
    for (const li of sheet.querySelectorAll<HTMLElement>('[data-find]')) {
      const f = hunt.finds.find((q) => q.id === li.dataset.find)!, got = have.has(f.id);
      li.classList.toggle('got', got);
      li.querySelector('span')!.textContent = got ? f.found : f.hint;
    }
    document.querySelector('#hunt-open')?.setAttribute('aria-label', `${hunt.title}, ${have.size} of ${total} found`);
  };
  // Messages take turns, so none is cut off by the next.
  const line: string[] = [];
  const say = (text: string) => { line.push(text); if (line.length === 1) show(); };
  const show = () => {
    toast.textContent = line[0];
    toast.classList.remove('show'); void toast.offsetWidth; toast.classList.add('show');
    clearTimeout(timer);
    timer = window.setTimeout(() => { if (line.length > 1) { line.shift(); show(); } else timer = window.setTimeout(() => { line.shift(); toast.classList.remove('show'); if (line.length) show(); }, 1000); }, 1500);
  };
  draw();

  document.querySelector('#hunt-open')?.addEventListener('click', () => { sheet.showModal(); sheet.querySelector<HTMLElement>('h2')!.focus(); sheet.scrollTop = 0; }, { signal });
  sheet.addEventListener('click', (e) => { if (e.target === sheet || (e.target as Element).closest('[data-close]')) sheet.close(); }, { signal });
  sheet.querySelector('[data-again]')?.addEventListener('click', () => { have.clear(); try { localStorage.removeItem(KEY); } catch { /* nothing kept */ } draw(); }, { signal });
  signal.addEventListener('abort', () => clearTimeout(timer));

  return {
    say,
    found(id: string) {
      const f = hunt.finds.find((q) => q.id === id);
      if (!f || have.has(id)) return;
      have.add(id);
      try { localStorage.setItem(KEY, JSON.stringify([...have])); } catch { /* private mode */ }
      draw();
      if (have.size === total) { setTimeout(() => { play('finish'); say(hunt.done); finished(); }, 700); return; }
      say(f.found);
      setTimeout(() => play('find'), 160);
      if (!calm()) document.querySelector('#hunt-open .kolam')?.animate([{ transform: 'none' }, { transform: 'scale(1.5) rotate(45deg)' }, { transform: 'rotate(90deg)' }], { duration: 700, easing: 'cubic-bezier(.3, 1.5, .5, 1)' });
    },
  };
}
