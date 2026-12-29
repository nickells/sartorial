// Hands an outfit from the weather page to a fitting room: one in a frame on that page, or the full one. Kept in the tab, so only pages of this site can read or write it.
import { type State } from '../wardrobe/types.ts';

export interface Handoff { wear: Partial<State>; /** The pose he starts in. */ pose?: string }
const keyOf = (name: string) => `wear:${name}`;
export const handOver = (name: string, outfit: Handoff) => { sessionStorage.setItem(keyOf(name), JSON.stringify(outfit)); return `?wear=${name}`; };
/** What a fitting room in a frame tells the page around it once he is fully dressed. */
export const DRESSED = 'dressed';
/** What the page around it tells a fitting room in a frame when he is dragged: how many pixels sideways. */
export interface Dragged { dragged: number }
/** The outfit this page was opened with, if any. */
export const handedOver = (): Handoff | undefined => {
  const name = new URLSearchParams(location.search).get('wear'); if (!name) return undefined;
  try { return JSON.parse(sessionStorage.getItem(keyOf(name)) ?? 'null') ?? undefined; } catch { return undefined; }
};
