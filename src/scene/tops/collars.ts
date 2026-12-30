// Collars and lapels.
import { PS2 } from '../../shared/version.ts';
import { along, clamp, lerp, smooth } from '../../shared/math.ts';
import { OUTERS } from '../../wardrobe/items.ts';
import { B } from '../stage.ts';
import { mat, type Mat, skin, solid, swap, tube, type Weights } from '../shapes.ts';
import { torsoWeights } from '../figure/body.ts';
import { noise } from '../shoes/leather.ts';
import { type Art, edgeWear, fillWeave, FRONT, line, TURN, type WeaveId } from '../art/brushes.ts';
import { fadeFrom } from '../../shared/color.ts';
import { box, paintedSheet } from '../art/sheet.ts';
import { COPPER, LAPEL_LOW_Y, NECK_JOIN_Y, NECK_SIDE } from '../art/fronts.ts';
import { fleeceColors, fur, mackinawWool, melton, nylonOn, parkaCloth, pileFleece, REF, RUFF_FROM, RUFF_TO, shirting, suede, suedeWear, suiting, truckerThread, wool, WOOL } from '../art/patterns.ts';
import { COLLAR_BASE_Y, pressedBy, SHIRT_TOP_Y, type Size } from './shapes.ts';

// Collars keep their shape, so they simply follow the chest.
const collarSheet = (id: string, kind: WeaveId, base: string, thread: string, rough: number, worn?: string) => {
  const tailored = id === 'blazer' || id === 'overcoat' || id === 'duster', size = tailored || id === 'shearling' ? { w: 2048, h: 256, low: 0, high: 1 } : { w: 1024, h: 128, low: 0, high: 1 };
  return paintedSheet(size, [art => {
    if (id === 'oxford') { shirting(art); if (art.material.endsWith('|camp')) { line(art, art.c, [[0, 0.985], [TURN, 0.985]], 'rgba(8,8,14,.6)', 3.5); line(art, art.c, [[0, 0.93], [TURN, 0.93]], art.tint(thread), 1.8, [6, 3]); /* the camp collar's outer edge, so it shows against the print */ } } else if (id === 'trucker' && art.material === 'suede') suede(art, base); else if (id === 'shearling') wool(art, box(0, TURN, 0, 1), 0.4); else if (id === 'parka') { parkaCloth(art); fur(art, box(0, TURN, 1 - RUFF_TO, 1 - RUFF_FROM)); } else if (id === 'mackinaw') mackinawWool(art); else if (id === 'overcoat') melton(art); else if (id === 'blazer') suiting(art); else if (id === 'fleece') { pileFleece(art, 'plain'); for (const v of [0, 0.9]) nylonOn(art, box(0, TURN, v, v + 0.1), fleeceColors(art)[4]);
      for (const at of [0.03, TURN - 0.03]) { const up = [[at, 0], [at, 1]]; line(art, art.c, up, fleeceColors(art)[4], 26); line(art, art.c, up, '#17171b', 13); line(art, art.c, up, 'rgba(255,255,255,.4)', 5, [3, 2.5]); line(art, art.k, up, '#fff', 6, [3, 2.5]); } /* the zip carries on to the top */ } else fillWeave(art, kind, base);
    if (tailored) { line(art, art.c, [[0, 0.98], [TURN, 0.98]], 'rgba(8,8,14,.5)', 5); return; }
    if (!thread) return; const sewn = id === 'trucker' ? truckerThread(art) : art.tint(thread);
    for (const v of [0.07]) line(art, art.c, [[0, v], [TURN, v]], sewn, 1.8, [6, 3]);
    for (const a of [0.07, TURN - 0.07]) line(art, art.c, [[a, 0], [a, 0.55]], sewn, 1.8, [6, 3]);
  }, ...(worn ? [(plain: Art) => { const art = id === 'chore' ? { ...plain, tint: fadeFrom(REF.chore, plain.tint(REF.chore)) } : plain; if (id === 'trucker' && art.material === 'suede') { suedeWear(art, [[[0, 0.01], [TURN, 0.01]]], 0.5); return; } const c = art.c; c.globalAlpha = 0.4; c.fillStyle = art.tint(worn); c.fillRect(0, 0, size.w, size.h); c.globalAlpha = 1; for (const v of [0.01, 0.52]) edgeWear(art, [[0, v], [TURN, v]], worn, 0.9); for (const a of [0.01, TURN - 0.01]) edgeWear(art, [[a, 0], [a, 0.6]], worn, 0.9); }] : [])], 0.05, rough, rough, false, REF[id]);
};
/** A fold-over collar: up the neck, over, and back down to a point at each side of the front. */
interface Overlaid { size: Size; gap: (y: number) => number; /** How squared-off it is at each height, as in BodyPlan. */ square?: (y: number) => number; /** How far padding and snaps stand off it, in inches. */ padded?: number }
export interface CollarPlan { /** The collar's real outline at an angle, for one that isn't shaped by the numbers here. */ outline?: (angle: number) => { r: number; y: number }[]; /** Stands straight up instead of folding over. */ upright?: 'thin' | 'padded'; extra: number; gap: number; /** On an open front, how many inches from the middle the garment's own edge is at each height. The collar's ends stay in line with it. */ edge?: (y: number) => number; stand: number; fall: number; point: number; spread: number; /** The garment the collar lies on. The folded-over part rests on its surface. */ on?: Size; /** Vests and cardigans under the folded-over part, from the inside out, and how far round from the front each starts. */ over?: Overlaid[]; /** Another collar lies on top, so this one stays flat. */ flat?: boolean; /** Falls close against the garment at the front and back, where there is no shoulder to hold it out. */ close?: boolean; /** How much of its height the stand loses towards the front, from 0 to 1. */ slope?: number }
const COLLAR_ROWS = 24;
/** Room for the layers inside a collar, by angle. Necks and necklines are oval, so most of it goes to the sides and little to the throat and nape. */
export const DEPTH_ROOM = 0.6, roomAt = (extra: number, a: number) => extra * lerp(1, DEPTH_ROOM, Math.sin(a) ** 2);
/** Moves a point the shortest way out of a garment, until it sits clear of the surface. */
export const restOn = (size: Size, q: { x: number; y: number; z: number }, clear: number) => {
  const STEPS = 5, NUDGE = 0.05, share = (y: number) => { const { rx, rz } = size(y); return Math.hypot(q.x / rx, q.z / rz); };
  for (let n = 0; n < STEPS; n++) { // the garment's outline carries on up the neck, so rows above and below its top edge are treated alike
    const { rx, rz } = size(q.y), at = share(q.y), gx = q.x / (rx * rx * at), gz = q.z / (rz * rz * at), gy = (share(q.y + NUDGE) - share(q.y - NUDGE)) / (2 * NUDGE), steep = gx * gx + gy * gy + gz * gz;
    const short = clear - (at - 1) / Math.sqrt(steep); if (short <= 0) break;
    const k = short / Math.sqrt(steep); q.x += gx * k; q.y += gy * k; q.z += gz * k;
  }
  return q;
};
/** Lifts part of a collar out over a layer worn on top of the shirt, wherever that layer's front edge has been passed. */
const onto = (layer: Overlaid, at: { x: number; y: number; z: number }, clear: number) => {
  const EASE_ON = 0.3, share = smooth(-EASE_ON, 0, Math.abs(Math.atan2(at.x, at.z)) - layer.gap(at.y)), onLayer = restOn(layer.size, { ...at }, clear);
  if (layer.square && share) { // a squared-off vest stands out further than its oval at the corners, so go on out to where it really is
    const { rx, rz } = layer.size(onLayer.y), power = 2 / layer.square(onLayer.y), far = Math.hypot(onLayer.x, onLayer.z), within = (k: number) => Math.abs((onLayer.x * k) / rx) ** 2 + Math.abs((onLayer.z * k) / rz) ** power < 1;
    let low = 0, high = 2; for (let n = 0; n < 16; n++) { const k = (low + high) / 2; if (within(k)) low = k; else high = k; }
    const out = Math.max(1, low + clear / far); onLayer.x *= out; onLayer.z *= out;
  }
  at.x = lerp(at.x, onLayer.x, share); at.y = lerp(at.y, onLayer.y, share); at.z = lerp(at.z, onLayer.z, share);
};
export const COLLAR_STEPS = 7; // collarPoint's t runs from 0 at the neckline to this at the outer edge
/** Joins a collar to a garment's open front: its ends start where the front edges reach the neckline, and follow them down. */
const FOOT_OUT = 0.55 /* how far the foot of a collar stands off the neck */;
export const sewnOn = (size: Size, gap: (y: number) => number, extra: number) => {
  const edge = (y: number) => { const at = Math.min(y, SHIRT_TOP_Y); return Math.sin(gap(at)) * size(at).rx; };
  return { edge, gap: endAngle(edge(SHIRT_TOP_Y), 2.3 + roomAt(extra, FRONT) + FOOT_OUT) };
};
/** Angle from the middle of the front of a collar's end, `x` inches to the side and `q` from the middle of the neck. */
const endAngle = (x: number, q: number) => Math.asin(Math.min(x / q, Math.sin(NECK_SIDE)));
export const collarPoint = ({ extra, gap: footGap, edge, stand, fall, point, spread, on, over, flat, upright, close, slope = 0 }: CollarPlan, t: number, u: number) => {
  if (upright) {
    const v = t / COLLAR_STEPS, a = FRONT + footGap + u * (TURN - 2 * footGap), foot = on?.(COLLAR_BASE_Y), neckline = foot ? 1 / Math.hypot(Math.cos(a) / foot.rx, Math.sin(a) / foot.rz) + 0.08 : 0; // sewn round the outside of the garment's top edge
    const q = Math.max(2.35 + roomAt(extra, a), neckline) - 0.1 * v + (upright === 'padded' ? 0.45 * Math.abs(Math.sin(v * TURN)) ** 0.6 : 0.1 * Math.sin(v * Math.PI));
    return { x: Math.cos(a) * q, y: COLLAR_BASE_Y - 0.4 + stand * v - 0.4 * Math.max(0, Math.sin(a)), z: Math.sin(a) * q, w: [['spine', 1]] as Weights };
  }
  const CLOSE_SPREAD = 0.3, SLOPE_FROM = 0.35, high = stand * (1 - slope * smooth(SLOPE_FROM, 1, Math.abs(2 * u - 1)));
  const path = [[0, 0.55, 0], [1, 0.4, high * 0.6], [2, 0.35, high], [3, 0.5, high + 0.12], [4, 0.7, high], [5, 0.95, high - fall * 0.35], [6, 1.25, high - fall * 0.7], [7, 1.55, high - fall]];
  const out = along(path.map(p => [p[0], p[1]]), t), up = along(path.map(p => [p[0], p[2]]), t), front = smooth(0.72, 1, Math.abs(2 * u - 1));
  const drop = t > 4 ? (point * front * (t - 4)) / 3 : 0;
  const gap = edge ? Math.max(footGap, endAngle(edge(COLLAR_BASE_Y + up - drop - 0.35), 2.3 + roomAt(extra, FRONT) + out)) : footGap, a = FRONT + gap + u * (TURN - 2 * gap);
  const wide = close ? spread * lerp(1, CLOSE_SPREAD, Math.sin(a) ** 2) : spread;
  const curl = 0.16 * front * Math.sin(clamp((t - 4) / 3) * Math.PI), q = 2.3 + roomAt(extra, a) + curl + (t > 3 ? 0.5 + (out - 0.5) * wide : out);
  const at = { x: Math.cos(a) * q, y: COLLAR_BASE_Y + up - drop - 0.35 * Math.max(0, Math.sin(a)), z: Math.sin(a) * (q + drop * 0.3) }, FOLD = 4, CLEAR = flat ? 0.04 : 0.14;
  if (on && t > FOLD) restOn(on, at, CLEAR * Math.min(1, t - FOLD));
  if (over && t > FOLD) for (const layer of over) {
    onto(layer, at, CLEAR * Math.min(1, t - FOLD));
  }
  if (edge && at.z > 0) at.x = Math.sign(at.x) * Math.max(Math.abs(at.x), edge(at.y)); // never past the front edge it is sewn to
  return { ...at, w: [['spine', 1]] as Weights };
};
export const collar = (plan: CollarPlan) => tube(COLLAR_ROWS, 72, (row, turn) => collarPoint(plan, 7 * (1 - row / COLLAR_ROWS), turn / TURN), false, false);
/** A thick wool collar: a padded piece that rolls over at the neck, lies down along the shoulders, and is closed underneath so its edges are as thick as the rest. */
export const woolCollar = (size: Size, gap: (y: number) => number, extra: number, underHood: boolean) => {
  const THICK = underHood ? 0.32 : 0.5, STAND = underHood ? 0.4 : 1.05 /* a hood lying on it squashes the wool down */, BACK_LONG = 2.7, POINT_LONG = 3.9, SLANT = 2, CLEAR = 0.1, ENDS_ROUND = 0.5, HALF_ROUND = 9 /* about how far it is from the middle of the back to a point */, LEAST_APART = 0.3; // all in inches
  const STEP = 0.08, STEPS = 110, rings = Array.from({ length: STEPS + 1 }, (_, n) => size(COLLAR_BASE_Y - n * STEP)), far = (n: number, a: number) => 1 / Math.hypot(Math.cos(a) / rings[n].rx, Math.sin(a) / rings[n].rz);
  /** The place this many inches down the jacket from the neckline, at one angle: how far out, and how high. */
  const down = (a: number, inches: number) => {
    let left = inches, r = far(0, a);
    for (let n = 1; n <= STEPS; n++) { const next = far(n, a), long = Math.hypot(next - r, STEP); if (long >= left) { const t = left / long; return { r: lerp(r, next, t), y: COLLAR_BASE_Y - (n - 1 + t) * STEP }; } left -= long; r = next; }
    return { r, y: COLLAR_BASE_Y - STEPS * STEP };
  };
  /** Angle from the middle of the front to where the collar ends, at a share of the way from its fold to its edge. */
  const ends = (f: number) => { let g = 0.2; for (let n = 0; n < 4; n++) { const { r, y } = down(FRONT + g, f * POINT_LONG), at = Math.min(y, SHIRT_TOP_Y); g = Math.asin(Math.min(0.9, (Math.max(LEAST_APART, Math.sin(gap(at)) * size(at).rx) + SLANT * f) / r)); } return g; };
  const LEAF = 24, endsAt = Array.from({ length: LEAF + 1 }, (_, n) => ends(n / LEAF)), endAt = (f: number) => { const n = Math.min(LEAF - 1, Math.floor(f * LEAF)); return lerp(endsAt[n], endsAt[n + 1], f * LEAF - n); };
  /** The underside of the folded-over part. */
  const under = (f: number, u: number) => {
    const g = endAt(f), a = FRONT + g + u * (TURN - 2 * g), front = Math.abs(2 * u - 1), on = down(a, f * lerp(BACK_LONG, POINT_LONG, smooth(0.5, 1, front))), foot = far(0, a), neck = Math.max(foot, 2.45 + roomAt(extra, a));
    return { a, r: on.r + CLEAR * f + (neck - foot) * (1 - f) ** 2, y: on.y + CLEAR + STAND * (1 - 0.3 * smooth(0.4, 1, front)) * (1 - f) ** 1.8 };
  };
  const [FOOT, ROLL, EDGE, BENEATH] = [4, 6, 6, 3], ROWS = FOOT + ROLL + LEAF + EDGE + BENEATH, COLS = 96, CROWD = 0.75; // columns crowd towards the points, where the shape turns fastest
  const section = (part: number, u: number) => {
    const inFoot = part < FOOT, over = part - FOOT - ROLL, past = over - LEAF;
    const f = clamp(over / LEAF), h = 0.02, at = under(f, u), before = under(Math.max(0, f - h), u), after = under(Math.min(1, f + h), u), long = Math.hypot(after.r - before.r, after.y - before.y) || 1, tr = (after.r - before.r) / long, ty = (after.y - before.y) / long;
    const near = Math.min(1, ((1 - Math.abs(2 * u - 1)) * HALF_ROUND) / ENDS_ROUND), c = Math.cos(at.a), z = Math.sin(at.a), lump = 0.82 + 0.36 * noise(c * at.r * 1.5, at.y * 1.5, z * at.r * 1.5), thick = Math.max(0.03, THICK * lump * Math.sqrt(1 - (1 - near) ** 2));
    // Works out from the underside along (-ty, tr), which points away from the jacket, and along the leaf by (tr, ty)
    let off = 0, on = 0, r = at.r, y = at.y;
    if (inFoot) { const t = part / FOOT; r = lerp(far(0, at.a) - 0.05, at.r, t); y = lerp(COLLAR_BASE_Y - 0.3, at.y, t); }
    else if (over < 0) { const t = ((part - FOOT) / ROLL) * Math.PI; off = (thick / 2) * (1 - Math.cos(t)); on = -(thick / 2) * Math.sin(t); }
    else if (past <= 0) off = thick;
    else if (past <= EDGE) { const t = (past / EDGE) * Math.PI; off = (thick / 2) * (1 + Math.cos(t)); on = (thick / 2) * Math.sin(t); }
    else { const back = under(1 - 0.12 * (past - EDGE), u); return back; }
    r += -ty * off + tr * on; y += tr * off + ty * on;
    return { a: at.a, r, y };
  };
  const outline = (angle: number) => { const away = (((angle - FRONT) % TURN) + TURN) % TURN; return Array.from({ length: ROWS + 1 }, (_, part) => { const g = endAt(clamp((part - FOOT - ROLL) / LEAF)); return section(part, clamp((away - g) / (TURN - 2 * g))); }); };
  return { outline, gap: endsAt[0], shape: tube(ROWS, COLS, (row, turn) => { const { a, r, y } = section(ROWS - row, turn / TURN - (CROWD * Math.sin(turn)) / TURN); return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, w: [['spine', 1]] as Weights }; }, false, false) };
};
export const collarSheets = {
  oxford: collarSheet('oxford', 'oxford', '#8fb0d8', 'rgba(235,243,252,.9)', 0.88), chore: collarSheet('chore', 'twill', OUTERS.chore.color, '#5d82c4', 0.9, '#c3d2e8'),
  trucker: collarSheet('trucker', 'twill', OUTERS.trucker.color, COPPER, 0.9, '#9db8da'),
  barn: collarSheet('barn', 'rib', '#5a3d28', '', 1), field: collarSheet('field', 'twill', OUTERS.field.color, '#767852', 0.9, '#9a9b78'),
  mackinaw: collarSheet('mackinaw', 'twill', REF.mackinaw, '#8a1d22', 1),
  bomber: collarSheet('bomber', 'rib', '#1d1c21', '', 1), leather: collarSheet('leather', 'leather', OUTERS.leather.color, '#6b4a31', 0.48, '#b3764a'),
  shearling: collarSheet('shearling', 'jersey', WOOL, '', 1),
  crewneck: collarSheet('crewneck', 'rib', '#2b354f', '', 1), fisherman: collarSheet('fisherman', 'rib', '#d3c6ac', '', 1), turtleneck: collarSheet('turtleneck', 'rib', '#36353a', '', 0.95),
  hoodie: collarSheet('hoodie', 'fineknit', REF.hoodie, '#6c6b71', 1), shell: collarSheet('shell', 'nylon', REF.shell, '', 0.26), fleece: collarSheet('fleece', 'jersey', REF.fleece, '', 1), puffer: collarSheet('puffer', 'nylon', REF.puffer, '', 0.4), parka: collarSheet('parka', 'nylon', REF.parka, '', 0.5), rain: collarSheet('rain', 'nylon', REF.rain, 'rgba(0,0,0,.35)', 0.64), duster: collarSheet('duster', 'jersey', REF.duster, '', 1),
  overcoat: collarSheet('overcoat', 'jersey', REF.overcoat, '#8a6338', 1), blazer: collarSheet('blazer', 'twill', REF.blazer, '', 0.92),
};
export const shirtCollar = skin(new THREE.BufferGeometry(), collarSheets.oxford.mat), outerCollar = skin(new THREE.BufferGeometry(), collarSheets.chore.mat), coatCollar = skin(new THREE.BufferGeometry(), collarSheets.overcoat.mat), knitNeck = skin(new THREE.BufferGeometry(), collarSheets.fisherman.mat);
// Tailored jackets and coats fold back along one straight line, from the top button to the side of the neck and on round the back.
// The collar and the lapel are sewn together along a slanted seam (the gorge). Past the end of that seam they part, which makes the notch.
export interface Tailoring { /** Where the lapel starts to fold back. */ low: number; /** Where the seam meets the fold. */ gorge: number; /** Width of the lapel at its point, in inches. */ wide: number; /** Height of the lapel's point, and of the collar's. */ tip: number; collarTip: number; /** How high the collar stands at the back, and how far down its edge comes. */ stand: number; fall: number }
type CoatTailored = 'overcoat' | 'duster';
export const TAILORED: Record<'blazer' | CoatTailored, Tailoring> = {
  blazer: { low: LAPEL_LOW_Y, gorge: 57.3, wide: 3.5, tip: 55.7, collarTip: 56.9, stand: 0.7, fall: 57.7 },
  overcoat: { low: 46.6, gorge: 57.2, wide: 4, tip: 55.2, collarTip: 56.5, stand: 0.85, fall: 57.1 },
  duster: { low: 39, gorge: 57.1, wide: 4.4, tip: 54.8, collarTip: 56.1, stand: 1, fall: 56.7 },
};
const OVER_LAYER = 0.2 /* how far a camp collar stands off a vest or cardigan */, LAPEL_OFF = 0.15, LAPEL_ROLL = 0.14, SEAM_SHARE = 0.58; // how much of the lapel's top edge is sewn to the collar
const makeLapels = (sheet: { mat: Mat }) => [1, -1].map(side => ({ side, mesh: skin(new THREE.BufferGeometry(), sheet.mat) }));
export const jacketLapels = makeLapels(collarSheets.blazer), coatLapels = makeLapels(collarSheets.overcoat), campLapels = makeLapels(collarSheets.oxford);
export const CAMP: Tailoring = { low: 52.5 /* worn open. Buttoned, it starts at the top button that is done up */, gorge: 57.4, wide: 2.5, tip: 55.8, collarTip: 56.8, stand: 0.6, fall: 57.5 };
/** Folded out over a blazer, the camp collar stands taller at the back to clear the blazer's own collar, and further off its lapels. In inches. */
export const CAMP_STAND_OVER = 1.05, OVER_LAPELS = PS2 ? 0.55 : 0.26; // the PS2 page's coarser shapes cut corners, so they need more
/** Draws a garment's shoulders in to fit closely round the neck, without going inside whatever is worn beneath. */
export const necked = (size: Size, neck: number, neckDepth: number, inside: Size): Size => y => { const b = size(y), t = smooth(57, 59, y); if (!t) return b; const u = inside(y), GAP = 0.16; return { rx: Math.max(Math.min(b.rx, u.rx + GAP), lerp(b.rx, neck - 0.1, t)), rz: Math.max(Math.min(b.rz, u.rz + GAP), lerp(b.rz, neckDepth - 0.1, t)) }; };
/** The front edge of a tailored garment: `below` up to the top button, then a straight line to the side of the neck. */
export const foldLine = (t: Tailoring, size: Size, neck: number, below: (y: number) => number) => {
  const from = Math.sin(below(t.low)) * size(t.low).rx, to = Math.sin(NECK_SIDE) * neck;
  return (y: number) => y <= t.low ? below(y) : Math.asin(clamp(lerp(from, to, clamp((y - t.low) / (NECK_JOIN_Y - t.low))) / size(y).rx, -1, 1));
};
/** A front edge that hangs in a straight line, in inches, between two heights. An opening given as an angle would bulge and pinch with the body's width, which cloth hanging from the neck doesn't do. */
export const hung = (size: Size, low: number, top: number, gap: (y: number) => number) => {
  const x = (y: number) => Math.sin(gap(y)) * size(y).rx, from = x(low), to = x(top);
  return (y: number) => Math.asin(clamp(lerp(from, to, clamp((y - low) / (top - low))) / size(y).rx, -1, 1));
};
/** Builds collar and lapels on a garment. `flat` presses everything down under another layer. */
export const tailor = (t: Tailoring, size: Size, gap: (y: number) => number, neck: number, flat: boolean, lapels: ReturnType<typeof makeLapels>, collarMesh: InstanceType<typeof THREE.Mesh>, sheet: { mat: Mat }, /** How much of the painted cloth one inch covers, across and up. */ [PER_INCH_U, PER_INCH_V] = [43 / 2048, 43 / 256] /* 43 dots an inch, like the body's */, /** Vests and cardigans it folds out over, as in CollarPlan. */ over: NonNullable<CollarPlan['over']> = []) => {
  const pressed = pressedBy(size), TOP = 59, squash = flat ? 0.45 : 1, foldY = COLLAR_BASE_Y + t.stand, EDGE_V = 0.985;
  const lay = (a: number, y: number, off: number) => {
    const { rx, rz } = size(Math.min(y, TOP)), lift = off * squash * (1 - 0.75 * pressed(Math.cos(a) * rx, y, Math.sin(a) * rz)), q = { x: Math.cos(a) * rx, y, z: Math.sin(a) * rz };
    const out = { x: q.x + Math.cos(a) * lift, y, z: q.z + Math.sin(a) * lift }, up = smooth(57.8, TOP, y); if (up < 1 && lift > 0) restOn(size, q, lift); else Object.assign(q, out);
    const at = { x: lerp(q.x, out.x, up), y: lerp(q.y, out.y, up), z: lerp(q.z, out.z, up) };
    if (off > LAPEL_OFF / 2) for (const layer of over) onto(layer, at, Math.max(lift, OVER_LAYER * squash) + (layer.padded ?? 0));
    return { ...at, w: torsoWeights(Math.min(y, 59.4)) };
  };
  /** Angle from the middle of the front of a point `x` inches to the side. */
  const angleAt = (x: number, y: number) => Math.asin(clamp(x / size(y).rx, -0.999, 0.999)), gorgeX = Math.sin(gap(t.gorge)) * size(t.gorge).rx;
  /** A point on the lapel's top edge: 0 at the fold, 1 at the lapel's point. */
  const seamAt = (k: number) => ({ x: gorgeX + (t.wide - 0.35) * k, y: lerp(t.gorge, t.tip, k) }), sewnTo = seamAt(SEAM_SHARE);
  const ROWS = 56, COLS = 14;
  for (const { side, mesh } of lapels) {
    mesh.visible = true; mesh.material = sheet.mat; solid.set(mesh, sheet.mat);
    swap(mesh, tube(ROWS, COLS, (i, turn) => {
      const u = side > 0 ? 1 - turn / TURN : turn / TURN, k = i / ROWS, y0 = lerp(t.low, t.gorge, k), x0 = Math.sin(gap(y0)) * size(y0).rx, tip = seamAt(1), belly = 0.35 * Math.sin(k * Math.PI);
      const wide = (tip.x - gorgeX) * k ** 0.85 + belly, y = lerp(y0, lerp(t.low, tip.y, k), u), x = x0 + wide * u;
      return { ...lay(FRONT - side * angleAt(x, y), y, LAPEL_OFF + LAPEL_ROLL * (1 - u) ** 2 * smooth(0, 0.25, k)), u: 0.05 + k * (t.gorge - t.low) * PER_INCH_U, v: EDGE_V - (1 - u) * wide * PER_INCH_V };
    }, false, false));
  }
  // Half of the collar's two edges, from the front to the middle of the back, as [angle, height]
  const HALF = 72, CORNER = 7, JOIN = 10, inner: number[][] = [], outer: number[][] = [], cornerX = sewnTo.x + 0.75;
  for (let n = 0; n <= HALF; n++) {
    const round = clamp((n - JOIN) / (HALF - JOIN)), rising = Math.min(1, n / JOIN), y = n < JOIN ? lerp(t.gorge, NECK_JOIN_Y, rising) : lerp(NECK_JOIN_Y, foldY, 1 - (1 - round) ** 2.2);
    inner.push([n < JOIN ? gap(y) : lerp(gap(NECK_JOIN_Y), Math.PI, round), y]);
    if (n <= CORNER) { const k = n / CORNER, ex = lerp(sewnTo.x, cornerX, k), ey = lerp(sewnTo.y, t.collarTip, k); outer.push([angleAt(ex, ey), ey]); }
    else { const k = (n - CORNER) / (HALF - CORNER); outer.push([lerp(angleAt(cornerX, t.collarTip), Math.PI, k), lerp(t.collarTip, t.fall, smooth(0, 0.45, k))]); }
  }
  for (let pass = 0; pass < 12; pass++) for (let n = 1; n < HALF; n++) for (const c of [0, 1]) inner[n][c] = (inner[n - 1][c] + 2 * inner[n][c] + inner[n + 1][c]) / 4;
  const ACROSS = 18, INSIDE = 4;
  swap(collarMesh, tube(ACROSS, HALF * 2, (i, turn) => {
    const col = Math.round((turn / TURN) * HALF * 2), side = col < HALF ? -1 : 1, n = HALF - Math.abs(HALF - col), [inA, inY] = inner[n], [outA, outY] = outer[n];
    // The first few rows run back down inside the neck, so there is cloth to see from the front
    const within = i < INSIDE ? 1 - i / INSIDE : 0, v = i < INSIDE ? 0 : (i - INSIDE) / (ACROSS - INSIDE), depth = within * 0.9 * smooth(t.gorge, NECK_JOIN_Y + 0.4, inY), wide = 2.1;
    return { ...lay(FRONT + side * lerp(inA, outA, v), lerp(inY, outY, v) - depth, within ? lerp(LAPEL_OFF + LAPEL_ROLL, 0.02, within) : LAPEL_OFF * lerp(1, 0.65, v) + 0.025 + LAPEL_ROLL * (1 - v) ** 2), u: 0.05 + (col / HALF) * 11 * PER_INCH_U, v: Math.max(0.02, EDGE_V - (1 - v + within * 0.3) * wide * PER_INCH_V) };
  }, false, false));
  collarMesh.material = sheet.mat; solid.set(collarMesh, sheet.mat);
};
export const collarButtons = [0, 1].map(() => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), mat('#f3eee3', 0.35)); o.scale.z = 0.5; B.spine.add(o); return o; });
