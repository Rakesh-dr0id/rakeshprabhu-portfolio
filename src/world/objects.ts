import type { Object3D } from 'three';
import type { ObjectName } from '@/data/site';
import { bitmap, solid, type Group, type Piece } from './build';
import { road } from './road';
import { launch } from './scenes/launch';
import { loop } from './scenes/loop';
import { puppets } from './scenes/puppets';
import { shelf } from './scenes/shelf';
import { signal } from './scenes/signal';
import { tower } from './scenes/tower';
import { street } from './street';

export interface Halo { x: number; y: number; z: number; size: number; color: string; power: number }

/** What an animated object may do to its own pieces, every frame. */
export interface Live {
  time: number;
  dt: number;
  /** True when the visitor asked for less motion. */
  calm: boolean;
  /** How far the visitor has turned things by dragging. */
  spin: number;
  place(j: number, x: number, y: number, z: number): void;
  size(j: number, s: number): void;
  color(j: number, c: [number, number, number]): void;
  glow(j: number, g: number): void;
  /** Put a piece straight at its place instead of flying there. */
  jump(j: number): void;
  halo(k: number): Halo;
  /** Something heavy landed: a ring runs through the loose pieces. */
  thump(x: number, z: number, power: number): void;
  /** Knock one piece off its spring for a moment. */
  shake(j: number, force: number): void;
}

/**
 * The finished version of something the pieces build. The pieces fly in and
 * stack up, then this takes their place; a knock turns it back into pieces.
 */
export interface Body {
  model: Object3D;
  /** The pieces it stands for: [from, to) pairs. None: it is simply always there. */
  of: [number, number][];
  /** Moves with this group, or sits wherever piece `follow` is. */
  group?: number;
  follow?: number;
  /** Stays hidden while the visitor's own auto is here. */
  guest?: boolean;
  /** Place moving parts; `local` holds x, y, z of every piece, `size` how big it is meant to be now. */
  sync?(local: Float32Array, size: (j: number) => number): void;
}

export interface Built {
  bodies?: Body[];
  pieces: Piece[];
  /** How much room the object needs, in its own units. */
  frame: { w: number; h: number; /** Height the camera looks at. */ y?: number };
  /** Height of the sea of loose pieces under it. */
  floor: number;
  /** Resting angle, and how far it sways on its own. */
  yaw: number;
  sway: number;
  /** Camera height angle. */
  pitch?: number;
  halos?: Halo[];
  tick?(live: Live): void;
  groups?: Group[];
  /** How far its road has run, if it has one. */
  travelled?(): number;
  /** Dragging turns something in the scene, not the scene itself. */
  grip?: boolean;
  /** Lowest point, the part that stands on the ground. Worked out from the pieces if left out. */
  foot?: number;
  /** Stands on the ground, so it doesn't bob. */
  still?: boolean;
  /** Somebody tapped piece j. Answer 'solid' to stay in one piece, 'yes' to be knocked about too. */
  hit?(j: number, live: Live): 'solid' | 'yes' | undefined;
  /** A button on the page wants something from the object. */
  call?(what: string, live: Live): void;
  /** For tests: what is on the stage, and how the game stands. */
  props?: unknown[];
  debug?(): object;
}

export interface Ask { budget: number; letters: string; accent: string; portrait: boolean; /** The last stop, where the ride comes home. */ finale?: boolean }

const cream = '#f7eeda';

/** Any word, three pieces deep. The default for projects without a shape. */
function letters({ budget, letters: word, accent, portrait }: Ask): Built {
  const single = word.length === 1;
  const make = (rows: number) => {
    const map = bitmap(word, rows);
    const h = map.length, w = map[0].length;
    const step = (single ? 3.6 : 7) / Math.max(w, single ? h : 1);
    const depth = single ? 5 : 3;
    const layers = [accent, accent, '#c93a52', '#c93a52', '#2b8f91'];
    return solid(
      step,
      [(-w * step) / 2, (-h * step) / 2, (-depth * step) / 2],
      [(w * step) / 2, (h * step) / 2, (depth * step) / 2],
      (x, y, z) => {
        const i = Math.round(x / step + (w - 1) / 2);
        const j = Math.round((h - 1) / 2 - y / step);
        const k = Math.round((depth - 1) / 2 - z / step);
        return map[j]?.[i] ? (k === 0 ? cream : layers[k - 1]) : null;
      },
    );
  };
  let rows = portrait ? 13 : 16;
  let pieces = make(rows);
  while (pieces.length > budget && rows > 7) pieces = make(--rows);
  const top = Math.max(...pieces.map((p) => p.y));
  return {
    pieces, frame: { w: single ? 4 : 7.9, h: single ? 4 : 3.4 },
    floor: -top - 1.05, yaw: single ? -0.5 : -0.22, sway: single ? 0.5 : 0.16,
  };
}

/** Most stops are built in small slices, so the page never has to wait for a whole one. */
export const objects: Record<ObjectName, (ask: Ask) => Built | Generator<void, Built>> = {
  letters, shelf, steps: tower, kit: launch, lantern: puppets, mast: signal, ring: loop, road, street,
};
