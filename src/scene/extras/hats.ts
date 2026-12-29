// Hats.
import { clamp, lerp, smooth } from '../../shared/math.ts';
import { type HatId } from '../../wardrobe/types.ts';
import { B } from '../stage.ts';
import { mat, type Mat, tube } from '../shapes.ts';
import { ball, NECK_SHORTEN } from '../figure/head.ts';
import { type Geo } from '../cloth/garment.ts';
import { area, type Art, BACK, clouds, edgeWear, fillWeave, FRONT, line, rub, seam, type Stage, TURN, type WeaveId } from '../art/brushes.ts';
import { paintedSheet } from '../art/sheet.ts';
import { REF, wales } from '../art/patterns.ts';
import { brass, buckleShape } from './belt.ts';

const HAT_SHEET = { w: 1024, h: 512, low: 0, high: 1 }, HAT_RX = 3.42, HAT_RZ = 3.7, HAT_COLS = 72; // inside size of a hat, in inches from its centre: his head at the hat line, with the hair pressed flat
type HatStyle = Exclude<HatId, 'none'>;
const hatCloth = (id: HatStyle) => (art: Art) => {
  const weave: Record<string, WeaveId> = { rib: 'rib', fine: 'fineknit', cotton: 'twill', felt: 'jersey', straw: 'oxford' };
  fillWeave(art, weave[art.material] ?? 'jersey', REF[id]);
  if (art.material === 'corduroy') wales(art, 9);
  if (art.material === 'felt') { const FUZZ = 14000; for (let i = 0; i < FUZZ; i++) { art.c.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.07)'; art.c.fillRect(art.rnd() * art.size.w, art.rnd() * art.size.h, 4, 1.5); } }
  if (art.material === 'straw') {
// Flat strands going over and under each other, each a slightly different shade, with a dark gap where one dips under the next
    const [W, H] = [16, 11], shade = (ctx: CanvasRenderingContext2D, light: number, a: number, x: number, y: number, w: number, h: number) => { ctx.fillStyle = light > 0 ? `rgba(255,250,230,${a})` : `rgba(60,34,5,${a})`; ctx.fillRect(x, y, w, h); };
    for (let row = 0; row * H < art.size.h; row++) for (let col = 0; col * W < art.size.w; col++) {
      const x = col * W, y = row * H, over = (row + col) % 2, tone = art.rnd() - 0.5; shade(art.c, tone, Math.abs(tone) * 0.36, x, y, W, H);
      if (over) { shade(art.c, 1, 0.14, x, y + 2, W, 3); shade(art.k, 1, 0.5, x, y + 2, W, H - 5); shade(art.c, -1, 0.3, x, y + H - 2, W, 2); shade(art.k, -1, 0.7, x, y + H - 2, W, 2); }
      else { shade(art.c, -1, 0.13, x, y, W, H); for (const side of [x, x + W - 2]) { shade(art.c, -1, 0.34, side, y, 2, H); shade(art.k, -1, 0.8, side, y, 2, H); } }
    }
  }
};
const PANELS = 6, STITCH_GAP = 0.035;
const capPanels = (art: Art) => {
  hatCloth('cap')(art);
  // Gap at the back with its strap
  const gapEdge = Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * Math.PI; return [BACK + 0.36 * Math.cos(t), 0.09 + 0.24 * Math.sin(t)]; });
  area(art, art.c, gapEdge, '#2c1a1c'); line(art, art.c, gapEdge, 'rgba(0,0,0,.4)', 5); seam(art, gapEdge.map(([a, v]) => [BACK + (a - BACK) * 1.15, v * 1.12]), '#7587ad', 1, 0);
  for (let i = 0; i < PANELS; i++) { const a = FRONT + (i / PANELS) * TURN, low = i === PANELS / 2 ? 0.38 : 0; line(art, art.k, [[a, low], [a, 1]], '#222', 5); for (const s of [1, -1]) line(art, art.c, [[a + s * STITCH_GAP, low], [a + s * STITCH_GAP, 1]], art.tint('#7587ad'), 1.6, [6, 4]); }
  for (let i = 0; i < PANELS; i++) { const a = FRONT + ((i + 0.5) / PANELS) * TURN; rub(art, a, 0.62, 0.06, 0.022, '#141a2a', 1); }
};
/** Rows of stitching round a cap's bill or a bucket hat's brim. */
const stitchedBrim = (id: HatStyle, thread: string) => (art: Art) => { hatCloth(id)(art); const ROWS = 6; for (let i = 1; i <= ROWS; i++) line(art, art.c, [[0, i * 0.075], [TURN, i * 0.075]], art.tint(thread), 1.8, [7, 4]); };
const fade = (color: string, amount: number) => (art: Art) => { clouds(art, [color], 60, 0.16, amount); };
const hatSheet = (id: HatStyle, stages: Stage[], relief: number, rough: number) => paintedSheet(HAT_SHEET, stages, relief, rough, rough, false, REF[id]);
const BUCKET_THREAD = '#d9c8a2';
export const hatSheets = {
  beanie: [hatSheet('beanie', [hatCloth('beanie')], 0.12, 1)],
  cap: [hatSheet('cap', [capPanels, fade('#7c8db0', 0.2)], 0.05, 0.9), hatSheet('cap', [stitchedBrim('cap', '#7587ad'), art => { fade('#7c8db0', 0.2)(art); edgeWear(art, [[0, 0.5], [TURN, 0.5]], '#a9b6d0', 0.9); }], 0.05, 0.9)],
  fedora: [hatSheet('fedora', [hatCloth('fedora')], 0.04, 1), hatSheet('fedora', [hatCloth('fedora')], 0.04, 1)],
  bucket: [hatSheet('bucket', [art => { hatCloth('bucket')(art); for (const at of [0, Math.PI]) seam(art, [[at, 0], [at, 0.66]], BUCKET_THREAD, 1, 0.3); /* side seams */ for (const v of [0.06, 0.64]) line(art, art.c, [[0, v], [TURN, v]], art.tint(BUCKET_THREAD), 1.8, [7, 4]); for (const s of [-1, 1]) for (const a of [-0.13, 0.13]) rub(art, FRONT + s * Math.PI / 2 + a, 0.3, 0.05, 0.02, '#3a3222', 1); /* air holes */ }, fade('#cdb98f', 0.2)], 0.05, 0.95), hatSheet('bucket', [stitchedBrim('bucket', BUCKET_THREAD), fade('#cdb98f', 0.2)], 0.05, 0.95)],
  openroad: [hatSheet('openroad', [hatCloth('openroad')], 0.04, 1), hatSheet('openroad', [hatCloth('openroad')], 0.04, 1)],
  widebrim: [hatSheet('widebrim', [hatCloth('widebrim')], 0.04, 1), hatSheet('widebrim', [hatCloth('widebrim')], 0.04, 1)],
  cowboy: [hatSheet('cowboy', [hatCloth('cowboy'), fade('#c9a883', 0.22)], 0.04, 1), hatSheet('cowboy', [hatCloth('cowboy'), fade('#c9a883', 0.22)], 0.04, 1)],
};
const HAT_Y = 7.35, HAT_Z = 0.2, HAT_TILT = -0.16; // sits just above the brows and lower at the back
export const hatGroups = Object.fromEntries((Object.keys(hatSheets) as HatStyle[]).map(id => {
  const g = new THREE.Group(); g.position.set(0, HAT_Y - NECK_SHORTEN, HAT_Z); g.rotation.x = HAT_TILT; g.visible = false; B.head.add(g); return [id, g];
})) as Record<HatStyle, InstanceType<typeof THREE.Group>>;
const onHat = (id: HatStyle, g: Geo, m: InstanceType<typeof THREE.Material>) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; hatGroups[id].add(o); return o; };
/** Smooth surface spun from a side profile of [share of the head's size, height]. */
const spun = (profile: number[][], bend: (p: { x: number; y: number; z: number }, a: number) => { x: number; y: number; z: number } = p => p) => {
  const ROWS = 48, pts = new THREE.SplineCurve(profile.map(([q, y]) => new THREE.Vector2(q, y))).getSpacedPoints(ROWS);
  return tube(ROWS, HAT_COLS, (i, a) => { const q = Math.max(0, pts[i].x); return bend({ x: Math.cos(a) * q * HAT_RX, y: pts[i].y, z: Math.sin(a) * q * HAT_RZ }, a); });
};
/** A brim or bill with a top and an underside. At gives a point from the head (0) to the outer edge (1). */
const brim = (at: (t: number, a: number) => { x: number; y: number; z: number }, closed: boolean) => {
  const HALF = 10, THICK = 0.1;
  return tube(HALF * 2, HAT_COLS, (i, a) => { const t = 1 - Math.abs(i - HALF) / HALF, p = at(t, a); return { ...p, y: p.y + (i < HALF ? -THICK : i > HALF ? THICK : 0) * Math.min(1, (1 - t) * HALF), v: i / (HALF * 2) }; }, false, closed);
};

// Beanie: turned-up cuff, then a soft dome that leans back slightly
onHat('beanie', spun([[1, -0.3], [1.06, -0.5], [1.1, -0.1], [1.12, 0.8], [1.1, 1.7], [1.05, 1.95], [1.02, 1.9], [1.05, 2.3], [1.01, 2.95], [0.9, 3.65], [0.7, 4.2], [0.4, 4.55], [0, 4.68]], p => ({ ...p, z: p.z - 0.5 * smooth(2.5, 5, p.y) })), hatSheets.beanie[0].mat);

// Baseball cap: six panels, a button on top and a curved bill
onHat('cap', spun([[1, -0.15], [1.03, 0.3], [1.04, 1.25], [1.0, 2.15], [0.87, 3], [0.62, 3.62], [0.32, 3.9], [0, 3.96]]), hatSheets.cap[0].mat);
const BILL_HALF = 1.12, BILL_REACH = 3.4;
onHat('cap', brim((t, turn) => {
  const off = 1 - (turn / TURN) * 2, a = off * BILL_HALF, x = Math.sin(a) * HAT_RX * 1.03 * (1 + 0.05 * t), z = Math.cos(a) * HAT_RZ * 1.03 + t * BILL_REACH * Math.sqrt(Math.max(0, 1 - off * off));
  return { x, y: 0.12 - 0.075 * x * x * smooth(0, 0.7, t) - 0.45 * t, z };
}, false), hatSheets.cap[1].mat);
const capButton = onHat('cap', ball, hatSheets.cap[1].mat); capButton.scale.set(0.32, 0.16, 0.32); capButton.position.y = 3.98;

// Bucket hat: straight sides, a flat top and a short brim that slopes down all round
onHat('bucket', spun([[1.03, 0], [1.02, 0.8], [0.98, 1.7], [0.92, 2.6], [0.87, 3.1], [0.8, 3.38], [0.65, 3.52], [0.35, 3.6], [0, 3.62]]), hatSheets.bucket[0].mat);
const BUCKET_BRIM = 1.75, BUCKET_DROP = 1.3;
onHat('bucket', brim((t, a) => ({ x: Math.cos(a) * (HAT_RX * 1.02 + BUCKET_BRIM * t), y: 0.05 - BUCKET_DROP * t, z: Math.sin(a) * (HAT_RZ * 1.02 + BUCKET_BRIM * t) }), true), hatSheets.bucket[1].mat);

// The fedora, open road, wide brim and cowboy hat share a shaped felt crown, a wide brim and a band
interface FeltPlan { height: number; taper: number; groove: number; pinch: number; pinchAt: number; /** A cattleman crown instead of a pinched one. */ cattleman?: true; /** Pinch front: how much the top narrows towards the front, from 0 to 1. */ wedge?: number; reach: (a: number) => number; lift: (a: number) => number; bandTop: number }
/** Two ridges run front to back along the top with a trough between them. Outside each one the felt scoops down to a lower shoulder, so three creases show from the front. */
const cattlemanCrown = (h: number, side: (y: number) => number) => {
  const RIDGE = 0.34, SHOULDER = 0.98, TROUGH_WIDE = 0.2, HOLLOW_AT = 0.66, HOLLOW_WIDE = 0.17; // across the hat, as a share of half its width
  const TROUGH = 0.15, SCOOP = 0.26, HOLLOW = 0.09, ROUNDED = 0.12, TURN_IN = 0.09; // drops as a share of the crown's height, and how far the wall curves in at the top
  const top = (u: number, w: number) => h * (1 - TROUGH * lerp(1, 0.6, w * w) * Math.exp(-((u / TROUGH_WIDE) ** 2)) - SCOOP * smooth(RIDGE, SHOULDER, Math.abs(u)) - HOLLOW * Math.exp(-(((Math.abs(u) - HOLLOW_AT) / HOLLOW_WIDE) ** 2)) - ROUNDED * Math.hypot(u, w) ** 4);
  const WALL = 20, CAP = 34, rim = 1 - TURN_IN;
  return tube(WALL + CAP, HAT_COLS, (i, a) => {
    const across = Math.cos(a), along = Math.sin(a), edge = top(across * rim, along * rim), up = Math.min(1, i / WALL), inward = rim * (1 - Math.max(0, i - WALL) / CAP);
    const q = side(edge * up) * (i > WALL ? inward : 1 - TURN_IN * up ** 6);
    return { x: across * q * HAT_RX, y: i > WALL ? top(across * inward, along * inward) : edge * (1 - (1 - up) ** 1.15), z: along * q * HAT_RZ, v: i > WALL ? 0.5 + (0.5 * (i - WALL)) / CAP : 0.5 * up }; // wall and top are about as long as each other, so the weave stays even
  });
};
const feltHat = (id: 'fedora' | 'openroad' | 'widebrim' | 'cowboy', p: FeltPlan, band: Mat) => {
  const { height: h, taper } = p, side = (y: number) => lerp(1.02, taper, clamp(y / (h * 0.86)));
  const dent = (a: number, at: number) => { let d = a - at; d -= Math.round(d / TURN) * TURN; return Math.exp(-((d / 0.36) ** 2)); };
  onHat(id, p.cattleman ? cattlemanCrown(h, side) : spun([[1.02, 0], [side(h * 0.3), h * 0.3], [side(h * 0.6), h * 0.6], [side(h * 0.86), h * 0.86], [taper * 0.93, h * 0.97], [taper * 0.75, h], [taper * 0.4, h], [0, h]], (q, a) => {
    // A groove along the top, and a dent each side of the front where fingers would hold it
    const top = smooth(h * 0.8, h, q.y), squeeze = 1 - p.pinch * (dent(a, FRONT + p.pinchAt) + dent(a, FRONT - p.pinchAt)) * smooth(h * 0.35, h * 0.9, q.y);
    const narrow = 1 - (p.wedge ?? 0) * smooth(-0.3, 1, Math.sin(a)) * smooth(h * 0.3, h * 0.95, q.y);
    return { x: q.x * squeeze * narrow, y: q.y - p.groove * top * Math.exp(-((q.x / 1.05) ** 2)) + 0.07 * q.z * top, z: q.z * (squeeze + 1) / 2 };
  }), hatSheets[id][0].mat);
  onHat(id, brim((t, a) => { const reach = p.reach(a) * t; return { x: Math.cos(a) * (HAT_RX * 1.0 + reach), y: p.lift(a) * t * t, z: Math.sin(a) * (HAT_RZ * 1.0 + reach) }; }, true), hatSheets[id][1].mat);
  onHat(id, spun([[1.0, 0.1], [side(0.1) + 0.03, 0.1], [side(p.bandTop / 2) + 0.03, p.bandTop / 2], [side(p.bandTop) + 0.03, p.bandTop], [side(p.bandTop) - 0.02, p.bandTop + 0.04]]), band);
};
export const ribbonMat = mat('#2a2320', 0.55), hatStrapMat = mat('#4a2a18', 0.5);
feltHat('fedora', { height: 4.5, taper: 0.8, groove: 0.95, pinch: 0.13, pinchAt: 0.62, reach: () => 2.5, lift: a => 0.15 - 0.85 * Math.max(0, Math.sin(a)) + 0.95 * Math.max(0, -Math.sin(a)), bandTop: 1.4 }, ribbonMat);
/** Flat ribbon bow on the side of the band. */
const ribbonBow = (id: HatStyle, tall: number, y: number) => { const bow = onHat(id, new THREE.BoxGeometry(0.16, tall, 1.5), ribbonMat); bow.position.set(HAT_RX * 1.04, y, 0.2); };
ribbonBow('fedora', 1.1, 0.78);
// Open road: a cattleman crown over a short brim that is flat but for a slight curl at the sides
feltHat('openroad', { cattleman: true, height: 4.6, taper: 0.9, groove: 0, pinch: 0, pinchAt: 0, reach: () => 2.3, lift: a => 0.45 * Math.cos(a) ** 2 - 0.1, bandTop: 0.6 }, ribbonMat);
ribbonBow('openroad', 0.5, 0.36);
// Wide brim: a pinch-front crown, narrowing to a wedge, over a broad, stiff, flat brim
feltHat('widebrim', { height: 4.4, taper: 0.84, groove: 0.8, pinch: 0.32, pinchAt: 0.62, wedge: 0.3, reach: () => 3.7, lift: () => 0, bandTop: 1.1 }, ribbonMat);
ribbonBow('widebrim', 0.85, 0.62);
const LEVEL_TILT = -0.09; // a flat brim looks tipped back at the usual angle
for (const id of ['openroad', 'widebrim'] as const) hatGroups[id].rotation.x = LEVEL_TILT;
feltHat('cowboy', { cattleman: true, height: 5.2, taper: 0.86, groove: 0, pinch: 0, pinchAt: 0, reach: a => lerp(3.7, 2.9, Math.cos(a) ** 2), lift: a => 2.5 * Math.cos(a) ** 4 - 0.75 * Math.sin(a) ** 2, bandTop: 0.7 }, hatStrapMat);
const hatBuckle = onHat('cowboy', buckleShape(0.7, 0.6, 0.12), brass); hatBuckle.position.set(HAT_RX * 1.05, 0.42, 0); hatBuckle.rotation.y = Math.PI / 2;
