// Where his hands go when he touches something: his hat, his collar, a strap, his chin.
import { S } from '../wardrobe/state.ts';
import { type HatId } from '../wardrobe/types.ts';
import { V, type Vec } from './stage.ts';
import { strapAt } from './extras/bags.ts';
import { backOut, chestOut, sleeveThick } from './dress.ts';

/** One hand's place, measured on him standing straight. */
export interface Spot { /** The bone it moves with. */ on: 'spine' | 'head'; wrist: Vec; /** Where the fingers point. */ way: Vec; /** Which way the back of the hand faces. */ back: Vec; elbow: Vec; fist?: boolean; /** Reached round behind him, not in front. */ behind?: boolean }
const HAND_LONG = 4, FIST_LONG = 1.6; // inches from his wrist to his fingertips, and to the middle of his fist
/** How far in front of him his forearms pass, clear of his clothes. */
export const inFront = () => chestOut + sleeveThick * 0.75;
const LOW_ELBOW = (s: number) => V(s * 0.8, -0.9, -0.3), HIGH_ELBOW = (s: number) => V(s, 0.15, 0.1);
/** A hand whose fingertips, or fist, land on a point. */
const touching = (at: Vec, way: Vec, rest: Omit<Spot, 'wrist' | 'way'>): Spot => ({ ...rest, way, wrist: at.clone().addScaledVector(way.clone().normalize(), -(rest.fist ? FIST_LONG : HAND_LONG)) });
/** How far each hat's brim reaches past his head, and how far round from his side he takes hold of it, in radians. */
const BRIMS: Record<Exclude<HatId, 'none'>, [reach: number, round: number]> = { beanie: [0.3, 0.75], cap: [2.3, 1.2], bucket: [1.6, 0.95], fedora: [2.2, 0.95], openroad: [2.4, 0.95], widebrim: [3.6, 0.95], cowboy: [3.2, 1.1] };
const EYES_Y = 64.2, HAT_LINE_Y = 65.9, FACE_Z = 4.6;

/** Every place, for a hand on his left (s is 1) or his right (s is -1). Move runs back and forth between -1 and 1, for the ones that rub or wipe. */
export const SPOTS = {
  hat: s => { const [reach, round] = BRIMS[S.hat === 'none' ? 'beanie' : S.hat]; return touching(V(s * (3.6 + reach) * Math.cos(round), HAT_LINE_Y + 0.2, 0.2 + (3.9 + reach) * Math.sin(round)), V(-s * 0.35, 0.9, -0.25), { on: 'head', back: V(s * 0.5, 0.2, 0.85), elbow: LOW_ELBOW(s) }); },
  /** At the corner of the frame, so his hand doesn't hide his face. */
  glasses: s => touching(V(s * 3.45, EYES_Y + 0.2, 3.7), V(-s * 0.25, 0.85, -0.3), { on: 'head', back: V(s * 0.8, 0.1, 0.6), elbow: LOW_ELBOW(s) }),
  strap: s => touching((strapAt ?? V(3, 51, chestOut)).clone().multiply(V(s, 1, 1)).add(V(0, 0, 0.7)), V(-s * 0.55, 0.8, 0), { on: 'spine', back: V(s * 0.35, 0, 1), elbow: LOW_ELBOW(s), fist: true }),
  lapel: s => touching(V(s * 3.3, 50.5, chestOut + 0.7), V(-s * 0.5, 0.85, 0), { on: 'spine', back: V(s * 0.35, 0, 1), elbow: LOW_ELBOW(s), fist: true }),
  /** The knot of his tie, or the front of his scarf. */
  knot: s => touching(V(0, S.scarf === 'tie' ? 57.4 : 56.6, S.scarf === 'tie' ? 5.4 : 7), V(-s * 0.6, 0.75, -0.2), { on: 'spine', back: V(s * 0.4, 0, 0.9), elbow: LOW_ELBOW(s) }),
  chin: s => touching(V(s * 0.2, 60, FACE_Z + 0.4), V(-s * 0.3, 0.95, -0.1), { on: 'head', back: V(s * 0.5, 0, 0.85), elbow: V(s * 0.3, -1, 0.15), fist: true }),
  /** Laid across him, under the elbow of the hand at his chin. */
  fold: s => ({ on: 'spine', wrist: V(-s * 1.6, 46.4, inFront() + 0.2), way: V(-s, 0.1, -0.2), back: V(0, -0.3, 1), elbow: V(s * 0.9, -0.8, -0.1) }),
  behind: s => ({ on: 'spine', wrist: V(s * 2.2, 40.5, -backOut - 0.8), way: V(-s * 0.8, -0.6, 0), back: V(0, 0, -1), elbow: V(s, 0, -0.5), behind: true }),
  nape: s => touching(V(s * 0.6, 60.6, -3.2), V(-s * 0.75, 0.05, -0.65), { on: 'head', back: V(s * 0.6, 0.2, -0.75), elbow: V(s, 0.35, 0.5) }),
  rub: (s, move) => ({ on: 'spine', wrist: V(s * 1.15, 48.5 + s * 0.5 * move, inFront() + 1.4 + s * 0.4 * move), way: V(-s * 0.12, 0.75, 0.65), back: V(s, 0, 0), elbow: LOW_ELBOW(s) }),
  blow: s => touching(V(s * 0.9, 61.6, FACE_Z + 2.2), V(-s * 0.2, 0.95, -0.1), { on: 'head', back: V(s * 0.8, 0, 0.6), elbow: LOW_ELBOW(s) }),
  brow: (s, move) => touching(V(s * (-1 + 1.3 * move), 66.2, FACE_Z + 0.4), V(-s * 0.95, 0.15, 0.1), { on: 'head', back: V(0, 0.3, -1), elbow: HIGH_ELBOW(s) }),
  shade: s => touching(V(-s * 0.4, 66.3, FACE_Z + 1.2), V(-s * 0.95, 0.12, 0.25), { on: 'head', back: V(0, 1, 0.25), elbow: HIGH_ELBOW(s) }),
  /** Held out flat, to feel for rain. */
  palm: s => ({ on: 'spine', wrist: V(s * 13.5, 48, 9), way: V(s * 0.75, 0.1, 0.6), back: V(0, -1, 0), elbow: LOW_ELBOW(s) }),
} satisfies Record<string, (s: number, move: number) => Spot>;
export type SpotId = keyof typeof SPOTS;
