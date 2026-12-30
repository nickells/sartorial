// Hands outfits from the weather page to the men on it, and to the full fitting room when one is opened there. That goes through the tab's storage, so only pages of this site can read or write it.
import { type State } from '../wardrobe/types.ts';
import { CAST } from './cast.ts';
import { type Sun } from '../weather/sun.ts';

/** The sky over him, and where the sun is. */
export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';
export interface Light { sky: Sky; sun: Sun }
export interface Handoff { wear: Partial<State>; /** Which man in the row he is, counting from 0, so neighbors stand differently. */ nth?: number; /** Which way he faces in a row, in radians. */ facing?: number; /** How warm it feels now, in °F. */ feels?: number; /** What he is lit by. */ light?: Light; /** Which of the page's requests this answers. */ turn?: number }
const keyOf = (name: string) => `wear:${name}`;
export const handOver = (name: string, outfit: Handoff) => { sessionStorage.setItem(keyOf(name), JSON.stringify(outfit)); return `?wear=${name}`; };
/** How far along he is when only the cloth is left to settle, so the next man can start. */
export const NEARLY = 0.97;
/** The share of that work that is loading the parts of the scene, before any clothes go on. */
export const LOADING_SHARE = 0.2;
/** What the page tells one that is already up: a new outfit to change into, whether to stand still, because nobody can see him, when lightning strikes, and how the light changes as time passes. */
export interface Change { outfit?: Handoff; resting?: boolean; strike?: boolean; light?: Light }
/** The outfit this page was opened with, if any. */
export const handedOver = (): Handoff | undefined => {
  if (CAST) return CAST.outfit; const name = new URLSearchParams(location.search).get('wear'); if (!name) return undefined;
  try { return JSON.parse(sessionStorage.getItem(keyOf(name)) ?? 'null') ?? undefined; } catch { return undefined; }
};

let turn = CAST?.outfit.turn;
/** Tells the weather page how much of the work of dressing him is done, from 0 to 1. At 1 he is dressed and ready to be drawn. */
export const tellDressing = (dressing: number) => CAST?.tell(dressing, turn);
export const onChange = (change: (to: Change) => void) => { if (CAST) CAST.change = to => { turn = to.outfit?.turn ?? turn; change(to); }; };
