// Tops: shapes and folds.
import { along, clamp, lerp, smooth } from '../../shared/math.ts';
import { ELBOW_Y, SHOULDER_X, SHOULDER_Y } from '../../shared/body.ts';
import { type OuterId } from '../../wardrobe/types.ts';
import { S } from '../../wardrobe/state.ts';
import { tube, type Weights } from '../shapes.ts';
import { armWeights, torsoWeights } from '../figure/body.ts';
import { makePiece } from '../cloth/garment.ts';
import { ARM_SHEET, BODY_SHEET, FRONT, type SheetSize, TURN } from '../art/brushes.ts';
import { pulledIn } from '../art/fronts.ts';

/** Half-width and half-depth of a garment at height y. Each layer is measured from the one beneath it. */
export type Size = (y: number) => { rx: number; rz: number };
export const WRAPPED_OVER: Partial<Record<OuterId, true>> = { chore: true, barn: true, field: true, trucker: true, bomber: true, leather: true }; // jackets whose collar a scarf goes round the outside of
export const SCARF_NUDGE = 0.65, SCARF_NUDGE_OVER = 1.1; // where the PS2 page sorts a scarf, in inches: under jacket collars, or over them
export const SCARF_ROOM = 0.75; // how much further out a collar or hood sits when there is a scarf inside it
export const COLLAR_BASE_Y = 58.9, SHIRT_TOP_Y = 59.1, BODY_ROWS = 72, BODY_COLS = 108, ARM_ROWS = 60, ARM_COLS = 34;
/** A sharp-topped fold profile: narrow ridges with wide valleys between them. */
export const ridge = (v: number) => { const c = 1 - Math.abs(Math.sin(v)); return c * c - 0.3; };
/** Folds that pull from each armpit towards the waist, front and back. */
const armpitFan = (a: number, y: number) => {
  let d = 0; const PULL_Y = 51, INCHES_PER_TURN = 6;
  for (const [at, way] of [[0.4, 1], [Math.PI - 0.4, -1], [Math.PI + 0.4, 1], [TURN - 0.4, -1]]) {
    let da = a - at; da -= Math.round(da / TURN) * TURN;
    const x = da * way * INCHES_PER_TURN, reach = Math.hypot(x, y - PULL_Y), fan = Math.atan2(PULL_Y - y, x);
    d += ridge(fan * 4.6 + 0.5 * Math.sin(reach * 0.9)) * smooth(0.6, 2.4, reach) * (1 - smooth(4, 9, reach)) * smooth(-0.25, 0.25, fan) * (1 - smooth(1.2, 1.6, fan));
  }
  return d;
};
/** How strongly each kind of fold is set into a garment. */
interface BodyFolds { fan: number; drape: number; crumple: number; gather: number; gatherY: number; /** Long upright folds rising from a loose tuck. */ billow?: number }
export const bodyFolds = (f: BodyFolds) => (a: number, y: number) => {
  const chest = 1 - smooth(52, 57, y);
  return f.fan * armpitFan(a, y) + chest * (f.drape * (0.6 * Math.sin(a * 6 + y * 0.3) + 0.6 * Math.sin(a * 3 - y * 0.25)) * (1 - smooth(44, 54, y))
    + f.crumple * 0.5 * (ridge(a * 3.5 + y * 0.42 + 0.8 * Math.sin(a * 2 + y * 0.35)) + ridge(-a * 4.5 + y * 0.6 + 0.9 * Math.sin(a * 3 - y * 0.3) + 1)))
    + (f.billow ?? 0) * Math.cos(a * 11 + 1.3 * Math.sin(a * 3) + y * 0.1) * smooth(f.gatherY, f.gatherY + 3, y) * (1 - smooth(49, 56, y))
    + f.gather * Math.cos(a * 23 + 2 * Math.sin(a * 5)) * Math.exp(-(((y - f.gatherY) / 1.7) ** 2));
};
interface ArmFolds { elbow: number; stack: number; roll: number; hang: number }
const armFolds = (f: ArmFolds, end: number, cuff: number) => (a: number, y: number, n: number) => {
  const elbow = Math.exp(-((y - ELBOW_Y) ** 2) / 15), wrist = 1 - smooth(end + cuff + 1, end + cuff + 6.5, y);
  return smooth(end + cuff, end + cuff + 0.9, y) * (1 - smooth(53, 56, y)) * (f.elbow * elbow * ridge(y * 1.05 + 0.9 * Math.sin(a + n) + 0.35 * Math.sin(a * 2 + 1)) + f.stack * wrist * ridge(y * 1.35 + 0.9 * Math.cos(a + 1 + n))
    + f.roll * ridge(y * 0.72 + 0.6 * Math.sin(a * 2 + n * 2) + 0.4 * Math.sin(a)) + f.hang * smooth(47, 51, y) * ridge(a * 1.5 + y * 0.55 + n));
};
/** Small discs laid flat on the cloth, each tied to the grid square beneath it. */
const buttonTrim = (spots: { row: number; col: number }[], radius: number, cols: number, lift: number, mirrored = false) => {
  const RINGS = [[0, 0.09], [0.62, 0.09], [0.84, 0.14], [1, 0.08], [1, 0]], SIDES = 16, corner: number[] = [], within: number[] = [], local: number[] = [], facing: number[] = [], index: number[] = [], uv: number[] = [];
  for (const { row, col } of spots) {
    const start = corner.length, i = Math.floor(row), j = Math.floor(col);
    RINGS.forEach(([r, up], ringNo) => { for (let s = 0; s <= SIDES; s++) {
      const t = (s / SIDES) * TURN, slope = ringNo === 4 ? 1 : ringNo === 3 ? 0.7 : ringNo === 1 ? -0.3 : 0;
      corner.push(i * (cols + 1) + j); within.push(col - j, row - i); local.push(Math.cos(t) * r * radius, Math.sin(t) * r * radius, up * (radius / 0.24) + lift);
      facing.push(Math.cos(t) * slope, Math.sin(t) * slope, ringNo === 4 ? 0 : 1); uv.push(0.5 + (Math.cos(t) * r) / 2, 0.5 + (Math.sin(t) * r) / 2);
      if (ringNo && s) { const b = start + ringNo * (SIDES + 1) + s, c = b - SIDES - 1; index.push(...(mirrored ? [c - 1, b - 1, b, c - 1, b, c] : [c - 1, b, b - 1, c - 1, c, b])); }
    } });
  }
  return { trim: { corner: Uint32Array.from(corner), within: Float32Array.from(within), local: Float32Array.from(local), facing: Float32Array.from(facing) }, look: { index, uv } };
};
export interface Room { reach: number; inward: number; outward: number }
interface BodyPlan { /** As in ArmPlan. */ rim?: number; /** Rows and columns of points, when a piece needs finer detail than usual. */ grid?: [number, number]; /** Height of the neckline, where it stops short of the usual one. */ top?: number; /** Front edges stiffened from inside, as on a tailored coat, so they hang flat instead of rippling. */ faced?: boolean; size: Size; hem: (a: number) => number; folds: (a: number, y: number) => number; gap?: (y: number) => number;
  /** Fits the whole sheet between the open edges, so each edge keeps its half of the button strip. */
  wholeSheet?: boolean; /** Where the front edge is painted on the sheet, when the garment is worn with a different opening. */ drawnGap?: (y: number) => number; /** Done up: the two front edges barely move, so they never part. */ shut?: boolean; /** Worn open: how far the loose front edges swing out, in inches. */ swing?: number; room: Room; /** How still the cloth is held, by height and by angle round the body. */ still?: (y: number, a: number) => number; stiff: number; shade?: number; buttons?: number[][]; buttonSize?: number; lift?: number; depth?: number; sheet?: SheetSize;
  /** Below 1, squares off the oval cross-section so the sides reach round the arms. */
  square?: (y: number) => number; weights?: (x: number, y: number) => Weights }
/** Bags on one strap. The strap lies in a slanted plane: over his left shoulder, down to its lowest point on the right. */
export const SLUNG = {
  crossbody: { slope: 1.72, lowest: 2.6, at: 0.72, below: 1.2, size: [8.2, 5.4, 2.5], tilt: 0.2, strap: 1.2 },
  sling: { slope: 1.72, lowest: 2.6, at: 0.06, below: 0, size: [10.5, 5.2, 2.5], tilt: 0, strap: 1.4 },
  messenger: { slope: 1.85, lowest: 3.2, at: 1.66, below: 0.4, size: [13, 9.2, 2.8], tilt: 0, strap: 1.7 },
};
const slungBag = () => S.bag === 'crossbody' || S.bag === 'sling' || S.bag === 'messenger' ? S.bag : null;
const CROSSES_AT = 5.1; // inches from the middle to where a strap goes over the shoulder
const OFF_NECK = 0.9, NECK_Y = 59; // a slung strap stays at least this far out from the neck of his clothes, measured at this height, so it lies on the shoulder and doesn't climb a thick coat's collar
/** How far above or below a slung strap a point is. The strap crosses the top of the shoulder at the same place in all but his thickest clothes. */
export const strapPlane = (size: Size, bag: keyof typeof SLUNG) => {
  const { slope, lowest } = SLUNG[bag], crossesAt = Math.max(CROSSES_AT, size(NECK_Y).rx + OFF_NECK); let low = 53, high = NECK_Y; for (let i = 0; i < 20; i++) { const y = (low + high) / 2; if (size(y).rx > crossesAt) low = y; else high = y; }
  const middle = low + slope * crossesAt * Math.cos(lowest); return (x: number, y: number, z: number) => y - middle + slope * (x * Math.cos(lowest) + z * Math.sin(lowest));
};
/** Straps press the clothes flat: 1 right under one, fading to 0 a couple of inches away. */
export const pressedBy = (size: Size) => {
  const TIE_HALF = 1.3, TIE_FADES = 2.6, strap = pressedByStrap(size); if (S.scarf !== 'tie') return strap;
  return (x: number, y: number, z: number) => Math.max(strap(x, y, z), z > 0 ? 1 - smooth(TIE_HALF, TIE_FADES, Math.abs(x)) : 0);
};
const pressedByStrap = (size: Size) => {
  const FIRM = 1.3, FADES = 3, bag = slungBag();
  if (bag) { const plane = strapPlane(size, bag), steep = Math.hypot(1, SLUNG[bag].slope); return (x: number, y: number, z: number) => 1 - smooth(FIRM, FADES, Math.abs(plane(x, y, z)) / steep); }
  if (S.bag === 'backpack') return (x: number, y: number, z: number) => z < 0 ? smooth(36, 39, y) : smooth(40, 42.5, y) * (1 - smooth(FIRM, FADES, Math.abs(Math.abs(x) - CROSSES_AT)));
  return () => 0;
};
export const bodyPiece = (p: BodyPlan) => {
  const [rows, cols] = p.grid ?? [BODY_ROWS, BODY_COLS];
  const pressed = pressedBy(p.size), PRESS = 0.88;
  const { size, hem, gap } = p, topY = p.top ?? SHIRT_TOP_Y, sheet = p.sheet ?? BODY_SHEET, depth = p.depth ?? slack;
  const FACING = 0.5, FACED_GIVE = 0.12, facing = (away: number, y: number) => p.faced && gap ? lerp(FACED_GIVE, 1, smooth(0, FACING, away - gap(y))) : 1; // how freely the cloth moves, from the front edge inwards
  const shape = (amount: number) => tube(rows, cols, (i, turn) => {
    const u = turn / TURN, rim = rimAt(i, p.rim ?? 0), from = p.rim ? RIM_ROWS : 0, high = (low: number) => rim ? low + rim.up : lerp(low + (p.rim ?? 0) / 2, topY, (i - from) / (rows - from)), y0 = high(hem(FRONT + turn)), g = gap ? gap(y0) : 0, a = gap ? FRONT + g + u * (TURN - 2 * g) : turn, y = high(hem(a)), { rx, rz } = size(y);
    const first = turn < Math.PI, away = first ? a - FRONT : FRONT + TURN - a; // angle from the middle of the front, on either side
    // Done up, one edge lies just under the other. Open, the edges swing out, more so lower down.
    const edge = p.shut && !first ? -0.07 * (1 - smooth(0.03, 0.09, away)) : p.swing ? p.swing * Math.exp(-(((away - g) / 0.4) ** 2)) * (1 - smooth(40, 54, y)) : 0;
    const d = ((amount && p.folds(a, y) * depth * facing(away, y)) + edge) * (1 - PRESS * pressed(Math.cos(a) * rx, y, Math.sin(a) * rz)) - (rim ? rim.inside * Math.sqrt(1 - (1 - clamp(((away - g) * rx) / p.rim!)) ** 2) : 0), shift = p.drawnGap ? (p.drawnGap(y0) - g) * (1 - smooth(g, g + 0.95, away)) : 0, painted = p.drawnGap ? (first ? FRONT + away + shift : FRONT + TURN - away - shift) : p.shut ? (first ? FRONT + pulledIn(away) : FRONT + TURN - pulledIn(away)) : a;
    const across = Math.sin(a), out = p.square ? Math.sign(across) * Math.abs(across) ** p.square(y) : across;
    return { x: Math.cos(a) * (rx + d), y, z: out * (rz + d), w: p.weights?.(Math.cos(a) * rx, y) ?? torsoWeights(y), u: gap ? (p.wholeSheet ? FRONT + turn : painted) / TURN : undefined, v: (y - sheet.low) / (sheet.high - sheet.low) };
  }, false, !gap);
  const spots = p.buttons?.map(([a, y]) => { const low = hem(a), g = gap ? gap(y) : 0; return { row: clamp(rowAt(y, low, topY, rows, p.rim), 0, rows - 0.01), col: gap ? ((a - FRONT - g) / (TURN - 2 * g)) * cols : (a / TURN) * cols }; });
  return makePiece(shape(0), shape(1), rows, cols, !gap, { stiff: p.stiff, shade: p.shade, limit: (x, y, z) => {
    // Held still at the neck, and kept close at the armholes where the sleeve covers it.
    const side = Math.abs(Math.cos(Math.atan2(z, x))), hold2 = (1 - smooth(53.5, 57.5, y)) * (1 - 0.7 * smooth(0.8, 0.97, side) * smooth(48, 52, y)) * (p.still?.(y, Math.atan2(z, x)) ?? 1) * (p.shut && z > 0 ? lerp(0.12, 1, smooth(0.3, 2.4, Math.abs(x))) : 1) * facing(Math.abs(Math.atan2(x, z)), y);
    const flat = 1 - PRESS * pressed(x, y, z), out = p.room.outward; return { reach: p.room.reach * hold2 * flat, inward: p.room.inward, outward: out && out * facing(Math.abs(Math.atan2(x, z)), y) * flat };
  } }, spots?.length ? buttonTrim(spots, p.buttonSize ?? 0.2, cols, p.lift ?? 0.03) : undefined);
};
const SLEEVE_RADIUS = [[35, 1.5], [42, 1.95], [47.5, 2.2], [51, 2.15], [SHOULDER_Y, 2.05]];
export interface ArmPlan { end: number; extra: number; cuff: number; /** Room that belongs to the sleeve only. It fades out towards the shoulder, which slopes down instead of getting wider. */ drop?: number; folds: ArmFolds; shape?: (y: number) => number; room: Room; stiff: number; shade?: number; depth?: number; buttons?: number[][]; /** Turns the end back inside with a rounded edge this thick, in inches. */ rim?: number }
/** Turned-back ends: the first few rows start inside the garment and come round its edge. Gives how far in each row is and how high above the end, or null past the turn. */
const RIM_ROWS = 7, rimAt = (i: number, thick: number) => { const DEEP = 1.1; if (!thick || i >= RIM_ROWS) return null; const t = ((i - 1) / (RIM_ROWS - 1)) * Math.PI; return i ? { inside: (thick / 2) * (1 + Math.cos(t)), up: (thick / 2) * (1 - Math.sin(t)) } : { inside: thick, up: DEEP }; };
/** Which row a height falls on, past any that make up a turned-back end. */
const rowAt = (y: number, low: number, top: number, rows: number, thick = 0) => { const from = thick ? RIM_ROWS : 0, foot = low + thick / 2; return from + ((y - foot) / (top - foot)) * (rows - from); };
/** Loose cloth folds more. Set for each garment as it is built. */
let slack = 1;
export const setSlack = (to: typeof slack) => { slack = to; };
/** How far the shoulder dips, in inches. Every layer shares it, so a flat shoulder underneath never pokes through a sloping one. */
let shoulderSlope = 0.4;
export const setShoulderSlope = (to: typeof shoulderSlope) => { shoulderSlope = to; };
/** Boxy sleeves stand off the shoulder a little, fullest on the outside just below the joint. Only the cloth moves. */
const PUFF = 1.4, PUFF_Y = 52;
export const armPiece = (p: ArmPlan, n: number) => {
  // The sleeve ends in a dome centred on the shoulder joint, so it stays put and stays round however the arm swings.
  const CAP_START = Math.round(ARM_ROWS * 0.8), drop = p.drop ?? 0, dome = 1.75 + (p.extra - drop) * 0.4, SLOPE = shoulderSlope, puff = PUFF * Math.min(0.45, drop), folds = armFolds(p.folds, p.end, p.cuff), depth = p.depth ?? slack;
  const shape = (amount: number) => tube(ARM_ROWS, ARM_COLS, (i, a) => {
    const rise = (Math.max(0, i - CAP_START) / (ARM_ROWS - CAP_START)) * (Math.PI / 2), rim = rimAt(i, p.rim ?? 0), first = p.rim ? RIM_ROWS : 0, y = rim ? p.end + rim.up : i <= CAP_START ? lerp(p.end + (p.rim ?? 0) / 2, SHOULDER_Y, (i - first) / (CAP_START - first)) : SHOULDER_Y + dome * Math.sin(rise);
    const r = Math.max(0.02, (along(SLEEVE_RADIUS, y) + p.extra - drop * smooth(46, 53, y) + puff * Math.exp(-(((y - PUFF_Y) / 2.6) ** 2)) * (0.6 + 0.4 * Math.cos(a)) + (p.shape?.(y) ?? 0)) * Math.cos(rise)) + (amount && folds(a, y, n) * depth * Math.cos(rise)) - (rim?.inside ?? 0);
    return { x: SHOULDER_X + Math.cos(a) * r, y: y - SLOPE * Math.sin(2 * rise) * Math.max(0, Math.cos(a)), z: Math.sin(a) * r, w: armWeights(y, n), v: (y - ARM_SHEET.low) / (ARM_SHEET.high - ARM_SHEET.low) };
  }, n === 1);
  const spots = p.buttons?.map(([a, y]) => ({ row: rowAt(y, p.end, SHOULDER_Y, CAP_START, p.rim), col: (a / TURN) * ARM_COLS }));
  return makePiece(shape(0), shape(1), ARM_ROWS, ARM_COLS, true, { stiff: p.stiff, shade: p.shade, limit: (_x, y) => {
    const loose = lerp(0.12, 1, smooth(p.end + p.cuff - 0.3, p.end + p.cuff + 1.5, y)) * (1 - smooth(52.5, 55.5, y));
    return { reach: p.room.reach * loose, inward: p.room.inward, outward: p.room.outward };
  } }, spots?.length ? buttonTrim(spots, 0.2, ARM_COLS, 0.03, n === 1) : undefined);
};
