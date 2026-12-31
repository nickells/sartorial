// Which version of the page this is, and how much detail it draws.
import { CAST } from './cast.ts';
type Version = 'full' | 'ps2' | 'mini';
const VERSION = CAST ? 'mini' : (document.documentElement.dataset.look ?? 'full') as Version;
/** True in ps2.html, the version of this page drawn like a PlayStation 2 game. */
export const PS2 = VERSION === 'ps2';

/** The most rows and columns a shape is drawn with, for arms and legs and for everything wider. */
export interface Polygons { /** Evenly spaced rows to always keep. A straight sleeve needs few, but a bent elbow with too few lets the sleeve under it through. */ even: number; limb: [rows: number, cols: number]; body: [rows: number, cols: number] }
interface Detail {
  /** Smooths jagged edges. */ antialias: boolean;
  /** Width of the shadow picture, in pixels. */ shadow: number;
  /** Sides of round things: his arms, the floor, and small balls such as eyes. */ arm: number; floor: number; ball: [around: number, down: number];
  /** Width of the little squares his hands are made of, in inches. */ hand: number;
  /** Null draws every polygon. */ polygons: Polygons | null;
  /** How many times smaller painted cloth is kept than it is painted. */ shrink: number;
  /** Whether clothes he takes off stay painted, so they go back on quicker. That adds up to more than a gigabyte, and phones close a page that uses that much. */ keepUnworn: boolean;
  /** Whether cloth can wrinkle as he moves. Without it, he keeps the folds he was dressed with. */ wrinkles: boolean;
  /** Whether boots are painted before anyone asks for them. */ paintAhead: boolean;
  /** Whether to draw fewer pixels when the graphics card is slow. */ keepUp: boolean;
  /** The most pictures drawn each second. */ fps: number;
}
const DETAILS: Record<'full' | 'phone' | 'ps2' | 'small', Detail> = {
  full: { antialias: true, shadow: 2048, arm: 48, floor: 72, ball: [32, 24], hand: 0.1, polygons: null, shrink: 1, keepUnworn: true, wrinkles: true, paintAhead: true, keepUp: true, fps: Infinity },
  // The full page on phones and tablets, which have far less memory to give it
  phone: { antialias: true, shadow: 2048, arm: 48, floor: 72, ball: [32, 24], hand: 0.1, polygons: null, shrink: 2, keepUnworn: false, wrinkles: true, paintAhead: true, keepUp: true, fps: Infinity },
  ps2: { antialias: false, shadow: 256, arm: 20, floor: 24, ball: [12, 8], hand: 0.1, polygons: { even: 4, limb: [9, 8], body: [14, 16] }, shrink: 1, keepUnworn: true, wrinkles: true, paintAhead: true, keepUp: false, fps: Infinity },
  // For drawing him a few hundred pixels tall, where finer detail can't be seen
  small: { antialias: true, shadow: 512, arm: 16, floor: 40, ball: [12, 8], hand: 0.22, polygons: { even: 18, limb: [22, 14], body: [28, 26] }, shrink: 4, keepUnworn: true, wrinkles: false, paintAhead: false, keepUp: false, fps: 30 },
};

/** How tall he is drawn, in pixels, in the space the page gives him. A narrow space makes him smaller too. */
const drawnTall = () => { const TALL_FOR_WIDTH = 86 / 46 /* the inches in view when all of him shows */, { clientWidth: w, clientHeight: h } = document.getElementById('view')!; return Math.min(h, w * TALL_FOR_WIDTH); };
const SMALL_BELOW = 480; // drawn any taller, the smaller cloth sheets start to look soft on a sharp screen
/** The mini page can be placed at any size, so it goes by the size it gets, and with others in the scene he always gets less. The others always have the same detail. */
const small = VERSION === 'mini' && (!!CAST || drawnTall() < SMALL_BELOW);
const touch = matchMedia('(pointer: coarse)').matches;
export const DETAIL = DETAILS[small ? 'small' : PS2 ? 'ps2' : touch ? 'phone' : 'full'];
/** Starts the mini page again with the other detail once it has been resized past the limit and has settled. */
export const watchSize = () => {
  if (VERSION !== 'mini' || CAST) return;
  const SETTLED_MS = 300, SLACK = 40; let waiting = 0; // the slack, in pixels, stops it switching back and forth around the limit
  new ResizeObserver(() => {
    clearTimeout(waiting);
    waiting = window.setTimeout(() => { const tall = drawnTall(); if (tall && (small ? tall >= SMALL_BELOW : tall < SMALL_BELOW - SLACK)) location.reload(); }, SETTLED_MS);
  }).observe(document.getElementById('view')!);
};
