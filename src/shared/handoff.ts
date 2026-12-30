// Hands an outfit from the weather page to a fitting room: one in a frame on that page, or the full one. Kept in the tab, so only pages of this site can read or write it.
import { type State } from '../wardrobe/types.ts';
import { FRAMED } from './version.ts';
import { type Sun } from '../weather/sun.ts';

/** The sky over him, and where the sun is. */
export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';
export interface Light { sky: Sky; sun: Sun }
export interface Handoff { wear: Partial<State>; /** The pose he starts in. */ pose?: string; /** Which way he faces in a row, in radians. */ facing?: number; /** What he is lit by. */ light?: Light; /** Which of the page's requests this answers. */ turn?: number }
const keyOf = (name: string) => `wear:${name}`;
export const handOver = (name: string, outfit: Handoff) => { sessionStorage.setItem(keyOf(name), JSON.stringify(outfit)); return `?wear=${name}`; };
/** What a fitting room in a frame tells the page around it: how much of the work of dressing him is done, from 0 to 1. At 1 he is dressed and drawn. */
export interface Dressing { dressing: number; turn: number }
/** How far along he is when only the cloth is left to settle, so the next man can start. */
export const NEARLY = 0.97;
/** The share of that work that is loading the parts of the scene, before any clothes go on. */
export const LOADING_SHARE = 0.2;
/** What the page tells one that is already up: a new outfit to change into, whether to stand still, because nobody can see him, when lightning strikes, and how the light changes as time passes. */
export interface Change { outfit?: Handoff; resting?: boolean; strike?: boolean; light?: Light }
/** What the page around it tells a fitting room in a frame when he is dragged: how many pixels sideways. */
export interface Dragged { dragged: number }
/** What it tells one when he is pointed at: the colors to label his clothes in and how many pixels of his picture are past the left and right edges of the page, or null for no labels. */
export interface Labeled { labels: { ink: string; paper: string; cut: [left: number, right: number] } | null }
/** The outfit this page was opened with, if any. */
export const handedOver = (): Handoff | undefined => {
  const name = new URLSearchParams(location.search).get('wear'); if (!name) return undefined;
  try { return JSON.parse(sessionStorage.getItem(keyOf(name)) ?? 'null') ?? undefined; } catch { return undefined; }
};

let turn = FRAMED ? handedOver()?.turn : undefined;
export const tellDressing = (dressing: number) => { if (turn !== undefined) parent.postMessage({ dressing, turn } satisfies Dressing, location.origin); };
/** Whether he waits to be told before he moves, which is so only on the weather page. */
export const waits = turn !== undefined;
export const onChange = (change: (to: Change) => void) => { if (waits) addEventListener('message', e => { const to = e.data as Change | null; if (e.origin !== location.origin || e.source !== parent || !to) return; turn = to.outfit?.turn ?? turn; change(to); }); };
