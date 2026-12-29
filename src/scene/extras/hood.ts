// Hood.
import { along, clamp, lerp, smooth } from '../../shared/math.ts';
import { mat, skin, swap, tube, type Weights } from '../shapes.ts';
import { torsoWeights } from '../figure/body.ts';
import { BACK, FRONT, TURN } from '../art/brushes.ts';
import { COLLAR_BASE_Y, type Size } from '../tops/shapes.ts';
import { RUFF_FROM, RUFF_TO } from '../art/patterns.ts';
import { noise } from '../shoes/leather.ts';
import { type CollarPlan, collarPoint, collarSheets, restOn } from '../tops/collars.ts';

export const hood = skin(new THREE.BufferGeometry(), collarSheets.hoodie.mat), cordMat = mat('#f0ece2', 0.9), cords = skin(new THREE.BufferGeometry(), cordMat);
/** The hood lying down: up round the neck, over, and into a soft pouch behind. It starts inside a jacket's collar at the front and lies outside it at the back. */
export const SCARF_HOOD = 0.5; // how far a hood parts at the front for a scarf, as an angle
export const layHood = (size: Size, inner: number, outer: number, collars: CollarPlan[], GAP = 0.03, /** Fur round its edge. */ ruffed = false) => {
  const ROWS = 44, COLS = 160, CLEAR = 0.2, TUCK = 0.6 /* over this angle, beside a scarf, */, TUCKED = 0.1 /* the hood shortens to this share of itself, so each end curves down inside the collar */;
  // The hood comes up inside any fold-over collar, over its top edge and down the outside, so the two never cross.
  const SAMPLES = 28, SLOPE = 1.5, profiles = new Map<number, { r: number; y: number }[]>();
  const profileAt = (turn: number) => {
    let found = profiles.get(turn); if (found) return found;
    const fromFront = GAP + (turn / TURN) * (TURN - 2 * GAP);
    found = collars.flatMap(plan => { if (plan.outline) return plan.outline(FRONT + fromFront); const u = clamp((fromFront - plan.gap) / (TURN - 2 * plan.gap)); return Array.from({ length: SAMPLES + 1 }, (_, i) => { const q = collarPoint(plan, (7 * i) / SAMPLES, u); return { r: Math.hypot(q.x, q.z), y: q.y }; }); });
    profiles.set(turn, found); return found;
  };
  const EASE = 0.3, widest = Math.min(...collars.map(c => c.gap)), overCollar = (at: { x: number; y: number; z: number }, t: number, turn: number) => {
    const fromFront = GAP + (turn / TURN) * (TURN - 2 * GAP), here = smooth(widest - EASE, widest, Math.min(fromFront, TURN - fromFront)); if (!collars.length || !here) return;
    const profile = profileAt(turn), top = Math.max(...profile.map(p => p.y)), inside = Math.min(...profile.map(p => p.r)) - CLEAR, now = Math.hypot(at.x, at.z);
    at.y += here * Math.max(0, top + CLEAR - at.y) * smooth(0.12, 0.3, t) * (1 - smooth(0.52, 0.8, t));
    const need = Math.max(...profile.map(p => p.r + CLEAR - SLOPE * Math.max(0, at.y - p.y)));
    const goal = lerp(Math.min(now, inside), Math.max(now, need), smooth(0.28, 0.46, t)), k = lerp(1, goal / now, here); at.x *= k; at.z *= k;
  };
  swap(hood, tube(ROWS, COLS, (i, turn) => {
    const fromEnd = (Math.min(turn, TURN - turn) / TURN) * (TURN - 2 * GAP), kept = GAP === SCARF_HOOD ? lerp(TUCKED, 1, Math.sqrt(1 - (1 - clamp(fromEnd / TUCK)) ** 2)) : 1;
    const t = (1 - i / ROWS) * kept, a = FRONT + GAP + (turn / TURN) * (TURN - 2 * GAP), back = smooth(-0.25, 0.85, -Math.sin(a)), tip = smooth(0.55, 1, -Math.sin(a)), near = 2.45 + lerp(inner, outer, smooth(-0.75, 0.1, -Math.sin(a)));
    const path = [[0, 0.1, -0.6], [0.2, 0.1, lerp(0.6, 1.1, back)], [0.34, 0.45, lerp(1, 1.75, back)], [0.5, lerp(0.85, 1.7, back), lerp(0.7, 1.1, back)], [0.72, lerp(1.15, 2.5, back), lerp(-0.1, -1.2, back) - 0.8 * tip], [0.9, lerp(1.2, 2.5, back), lerp(-0.7, -3.3, back) - 2.2 * tip], [1, lerp(1, 1.3, back), lerp(-0.95, -4.1, back) - 3 * tip]];
    const fold = 0.13 * back * Math.sin(t * 15 + 1.6 * Math.cos(a * 2)) * smooth(0.3, 0.5, t) + 0.06 * Math.sin(a * 7 + t * 5) - 0.22 * Math.exp(-(((a - BACK) / 0.05) ** 2)) * smooth(0.3, 0.5, t), q = near + along(path.map(p => [p[0], p[1]]), t) + fold;
    const at = { x: Math.cos(a) * q, y: COLLAR_BASE_Y + along(path.map(p => [p[0], p[2]]), t) - 0.7 * Math.max(0, Math.sin(a)) ** 2 - 1.15 * Math.exp(-(((a - FRONT - (a > BACK ? TURN : 0)) / 0.42) ** 2)) * smooth(0.05, 0.3, t), z: Math.sin(a) * q };
    if (t > 0.45) restOn(size, at, 0.15 + (0.25 + 0.5 * back) * Math.sin(Math.PI * clamp((t - 0.45) / 0.55)));
    overCollar(at, t, turn);
    if (ruffed && t > RUFF_FROM && t < RUFF_TO) { // the fur stands out all round the hood's folded edge, in uneven tufts
      const THICK = 0.62, round = ((t - RUFF_FROM) / (RUFF_TO - RUFF_FROM)) * Math.PI, tufts = 0.8 + 0.45 * noise(at.x * 2.6, at.y * 2.6 + t * 9, at.z * 2.6), out = THICK * tufts * Math.sqrt(Math.sin(round)), far = Math.hypot(at.x, at.z), k = 1 - (out * Math.cos(round)) / far;
      at.x *= k; at.z *= k; at.y += out * Math.sin(round);
    }
    return { ...at, v: 1 - t, w: [['spine', 1]] as Weights };
  }, false, false));
};
/** Two drawstrings hanging down the chest. */
export const layCords = (size: Size, inner: number) => {
  const N = 24, LENGTHS = [6.4, 5.6], TOP = 57.4;
  swap(cords, tube((N + 3) * 2 - 1, 8, (i, t) => {
    const n = i < N + 3 ? 0 : 1, k = i % (N + 3), end = k === 0 || k === N + 2, y = TOP - LENGTHS[n] * (1 - clamp((k - 1) / N)), a = FRONT + (n ? -1 : 1) * (0.2 + 0.03 * Math.sin(y)), { rx, rz } = size(y), r = end ? 0 : y < TOP - LENGTHS[n] + 0.5 ? 0.14 : 0.09;
    return { x: Math.cos(a) * (rx + 0.3) + Math.cos(t) * r, y, z: Math.max(Math.sin(a) * (rz + 0.3), (2.6 + inner) * smooth(56, 57.4, y)) + Math.sin(t) * r, w: torsoWeights(y) };
  }));
};
