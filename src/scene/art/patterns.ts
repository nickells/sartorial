// Weaves, prints and details used by the garment artwork.
import { along, clamp, lerp, smooth } from '../../shared/math.ts';
import { BOMBER_HEM_Y } from '../../shared/body.ts';
import { rgb } from '../../shared/color.ts';
import { type PrintId } from '../../wardrobe/types.ts';
import { ITEMS, MIDS, OUTERS } from '../../wardrobe/items.ts';
import { BODY_HALF_WIDTH } from '../../wardrobe/fit.ts';
import { hueOf } from '../../wardrobe/outfits.ts';
import { area, ARM_SHEET, type Art, artX, artY, BACK, board, BODY_SHEET, clouds, type Ctx, dice, edgeWear, fillWeave, FRONT, line, rub, seam, type SheetSize, TURN } from './brushes.ts';
import { alongEdge, box, ring } from './sheet.ts';
import { bomberGap, COPPER, zippedEdge } from './fronts.ts';

// Shared bits of the artwork
/** The colour each garment's artwork is drawn in. */
export const REF: Record<string, string> = Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v.colors[0].color]));
REF.chore = OUTERS.chore.color; // drawn in a lighter blue than the one it is shown in
export const CHORE_POCKETS = [box(FRONT - 0.64, FRONT - 1.34, 33.4, 40), box(FRONT + 0.64, FRONT + 1.34, 33.4, 40), box(0.62, 1.1, 47.8, 52.4)];
/** Each flap pocket is a bag plus a pointed flap over its top. */
export const FLAP_POCKETS = [1, -1].map(s => { const a = FRONT + s * 0.62, b = FRONT + s * 1.22, m = (a + b) / 2; return [box(a, b, 40.6, 45.4), [[a, 46], [b, 46], [b, 44.4], [m, 43.7], [a, 44.4]]]; });
/** Shetland wool: knit in one green, flecked with the other colours spun into the yarn. */
export const shetland = (art: Art) => {
  fillWeave(art, art.material === 'merino' ? 'fineknit' : 'knit', MIDS.cardigan.color); if (art.material !== 'shetland') return; // only Shetland is flecked
  clouds(art, ['#5b7a5c', '#38513f'], 60, 4, 0.16);
  const FLECKS = 9000, colors = ['#8c9a5a', '#2c4a4a', '#a88a4a', '#6f8f86', '#33402c', '#7c5a3c'];
  art.c.globalAlpha = 0.4; for (let i = 0; i < FLECKS; i++) { art.c.fillStyle = art.tint(colors[i % colors.length]); art.c.fillRect(art.rnd() * art.size.w, art.rnd() * art.size.h, 3, 2); } art.c.globalAlpha = 1;
};
export const FIELD_WAIST_Y = 42.6; // drawcord
/** A sewn-on patch of the same cloth, such as a pocket or its flap: shadow, slight thickness and a double row of stitches. */
export const patch = (art: Art, pts: number[][], thread: string, shadow: string) => { const loop = [...pts, pts[0]]; line(art, art.c, loop, shadow, 7); area(art, art.k, pts, 'rgba(255,255,255,.35)'); seam(art, loop, thread, 2, 0.3); };
/** A knitted cable: two strands that twist round each other, always over in the same direction, standing proud of the cloth. */
const cable = (art: Art, a: number, halfA: number, pitch: number, thick = 0.62) => {
  const { w, low, high } = art.size, wide = (halfA / TURN) * w * 2 * thick, STEPS = 10, base = MIDS.fisherman.color;
  for (let k = 0; low + k * pitch < high; k++) for (const over of [-1, 1]) {
    const side = over * (k % 2 ? -1 : 1), overlap = 0.12, pts = Array.from({ length: STEPS + 1 }, (_, i) => { const t = lerp(-overlap, 1 + overlap, i / STEPS); return [a + side * halfA * Math.cos(Math.PI * clamp(t)), low + (k + t) * pitch]; });
    for (const [size, tone] of [[1.5, 'rgba(0,0,0,.6)'], [1.15, '#8c8c8c'], [0.75, '#bcbcbc'], [0.35, '#eeeeee']] as const) line(art, art.k, pts, tone, wide * size);
    for (const [size, tone] of [[1.45, 'rgba(60,42,20,.3)'], [1.1, art.tint(base)], [0.4, 'rgba(255,255,255,.12)']] as const) line(art, art.c, pts, tone, wide * size);
  }
};
/** Aran-style wool: panels of cables, divided by narrow ribs, over a bumpy ground. */
export const aran = (art: Art, cables: [at: number, half: number, pitch: number, thick?: number][], ribs: number[]) => {
  fillWeave(art, 'knit', MIDS.fisherman.color); const { low, high } = art.size;
  for (const a of ribs) for (const off of [-1, 1]) { const x = a + (off * 5 * TURN) / art.size.w; line(art, art.c, [[x, low], [x, high]], 'rgba(60,42,20,.32)', 4); line(art, art.k, [[x, low], [x, high]], '#1c1c1c', 6); }
  for (const c of cables) cable(art, ...c);
  art.c.globalAlpha = 0.45; art.k.globalAlpha = 0.3; fillWeave(art, 'knit', MIDS.fisherman.color); art.c.globalAlpha = art.k.globalAlpha = 1; // the stitches show on the cables too
};
/** The vest's diamonds: how many fit round it, how many fit up its artwork, and how far each one puffs out in inches. */
export const QUILT = { count: 16, tall: 9, puff: 0.36 };
/** How far the padding stands out at a point: full in the middle of a diamond, nothing along the stitching. */
export const padding = (a: number, y: number) => { const across = (a / TURN) * QUILT.count, up = ((y - BODY_SHEET.low) / (BODY_SHEET.high - BODY_SHEET.low)) * QUILT.tall, side = (at: number) => Math.abs(Math.sin(Math.PI * at)); return QUILT.puff * Math.sqrt(side(across + up) * side(across - up)); };
/** Diamond quilting: the stitched lines between the pads. Count is how many diamonds fit round the piece. */
export const quilt = (art: Art, count: number, lean: number) => {
  const step = TURN / count, { low, high } = art.size, cell = art.size.w / count;
  for (let i = 0; i < count; i++) for (const way of [1, -1]) {
    const path = [[i * step, low], [(i + way * lean) * step, high]];
    for (const wide of [0.2, 0.08]) line(art, art.k, path, 'rgba(0,0,0,.3)', cell * wide);
    line(art, art.c, path, 'rgba(0,0,0,.1)', cell * 0.12); line(art, art.c, path, 'rgba(0,0,0,.42)', 2, [6, 3]);
  }
};
/** Brushed coat wool: soft and almost weaveless, or with woven zigzags. */
/** Tailoring cloth: smooth wool, flecked herringbone tweed, or ribbed corduroy. */
/** Corduroy's raised cords, running up and down. Each one and its groove take `wale` pixels. */
export const wales = ({ c, k, size: { w, h } }: Art, wale: number) => { for (let x = 0; x < w; x += wale) { c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(x, 0, wale / 3, h); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + wale * 0.55, 0, 2, h); k.fillStyle = '#000'; k.fillRect(x, 0, wale / 3, h); } };
export const suiting = (art: Art) => {
  const { w, h } = art.size, { c } = art; fillWeave(art, art.material === 'wool' ? 'twill' : 'jersey', REF.blazer);
  if (art.material === 'tweed') {
    const WIDE = 22, RISE = 7, FLECKS = 5200, SPECKS = ['#c9a36a', '#a8553c', '#d8d2c4', '#5f7a5a']; c.lineWidth = 2.6; c.strokeStyle = 'rgba(255,255,255,.17)'; c.beginPath();
    for (let x = 0; x < w; x += WIDE) for (let y = -WIDE; y < h + WIDE; y += RISE) { c.moveTo(x, y); c.lineTo(x + WIDE / 2, y + WIDE / 2); c.lineTo(x + WIDE, y); }
    c.stroke(); for (let i = 0; i < FLECKS * (w * h) / (2048 * 1024); i++) { c.fillStyle = SPECKS[i % SPECKS.length]; c.globalAlpha = 0.5; c.fillRect(art.rnd() * w, art.rnd() * h, 3, 2); } c.globalAlpha = 1;
  }
  if (art.material === 'corduroy') wales(art, 9);
};
export const melton = (art: Art) => {
  fillWeave(art, 'jersey', REF.overcoat); clouds(art, ['#b38a5c', '#946c42'], 60, 4, 0.12); const { w, h } = art.size;
  if (art.material === 'herringbone') {
    const WIDE = 32, RISE = 8; art.c.lineWidth = 3; art.c.strokeStyle = 'rgba(0,0,0,.2)'; art.c.beginPath();
    for (let x = 0; x < w; x += WIDE) for (let y = -WIDE; y < h + WIDE; y += RISE) { art.c.moveTo(x, y); art.c.lineTo(x + WIDE / 2, y + WIDE / 2); art.c.lineTo(x + WIDE, y); }
    art.c.stroke();
  }
  const FUZZ = 26000; for (let i = 0; i < FUZZ; i++) { art.c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; art.c.fillRect(art.rnd() * w, art.rnd() * h, 4, 1.5); }
};
/** Thick, hairy wool, plain or in the big two-color squares of buffalo plaid. */
export const mackinawWool = (art: Art) => {
  const { w, h } = art.size, { c, k } = art; fillWeave(art, 'twill', REF.mackinaw); clouds(art, ['#b5383a', '#83191f'], 60, 4, 0.12);
  if (art.material === 'buffalo') { // black bands both ways: one alone darkens the color, and where two cross it is nearly black
    const SQUARE = 2.4 /* inches */, [round, tall] = inchesOf(art.size), pairs = Math.max(1, Math.round(round / SQUARE / 2)), wide = w / pairs / 2 /* a whole number of pairs, so they meet at the seam */, high = (h * SQUARE) / tall;
    c.fillStyle = 'rgba(17,14,17,.64)'; for (let x = 0; x < w; x += wide * 2) c.fillRect(x, 0, wide, h); for (let y = 0; y < h; y += high * 2) c.fillRect(0, y, w, high);
  }
  const HAIRS = Math.round((w * h) / 70); for (let i = 0; i < HAIRS; i++) { const x = art.rnd() * w, y = art.rnd() * h, pale = i % 2; c.fillStyle = pale ? 'rgba(255,255,255,.085)' : 'rgba(0,0,0,.1)'; c.fillRect(x, y, 4, 2); k.fillStyle = pale ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.2)'; k.fillRect(x, y, 5, 3); }
};
/** Dried paint, which stays white whatever colour the cloth is. */
export const splash = (art: Art, a: number, y: number, ra: number, ry: number) => rub({ ...art, tint: c => c }, a, y, ra, ry, '#f3f1ea', 1);
/** Shirt cloth in the chosen material. */
/** How many inches of cloth a sheet covers, round and up. */
const inchesOf = (size: SheetSize) => size.w === ARM_SHEET.w ? [13, size.high - size.low] : size.h < BODY_SHEET.h ? SHIRT_COLLAR_INCHES : [40, size.high - size.low];
/** Repeats a motif in staggered rows, a whole number of times round so it meets at the seam. The motif is drawn in inches. */
const scatter = (art: Art, spacing: number, draw: (c: Ctx, n: number) => void, [right, up]: number[] = [0, 0], [round, tall] = inchesOf(art.size), /** Stands every motif up, facing left and right by turns, instead of tumbling them. */ upright = false) => {
  const { w, h } = art.size, across = Math.max(1, Math.round(round / spacing)), down = Math.max(1, Math.round(tall / (spacing * 0.8))), JITTER = upright ? 0.05 : 0.16, reach = (spacing * w) / round; let n = 0;
  for (let row = -1; row <= down; row++) for (let i = 0; i < across; i++, n++) {
    const x = ((i + (row & 1) / 2 + right + (art.rnd() - 0.5) * JITTER) / across) * w, y = ((row + 0.5 + up + (art.rnd() - 0.5) * JITTER) / down) * h, tilt = upright ? (art.rnd() - 0.5) * 0.35 : art.rnd() * TURN;
    for (const dx of [-w, 0, w]) if (x + dx > -reach && x + dx < w + reach) { art.c.save(); art.c.translate(x + dx, y); art.c.scale((w / round) * (upright && row & 1 ? -1 : 1), h / tall); art.c.rotate(tilt); draw(art.c, n); art.c.restore(); }
  }
};
const blob = (c: Ctx, x: number, y: number, rx: number, ry: number, turn: number, color: string) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TURN); c.fill(); };
/** The paisley teardrop, about 2 across and 2.4 tall: a fat round base that rises, narrows and hooks over at the tip. Asks for the outline a set distance in from the edge. */
const teardrop = (() => {
  const STEPS = 44, LONG = 2.75, HOOK = 3.7, WIDE = 0.62, FATTEST = 0.27; let x = -0.22, y = 1.12;
  const spine = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS, way = -Math.PI / 2 - 0.35 + HOOK * t ** 2.3, half = t < FATTEST ? WIDE * Math.sqrt(1 - ((FATTEST - t) / FATTEST) ** 2) : WIDE * (1 - (t - FATTEST) / (1 - FATTEST)) ** 0.9;
    const at = { x, y, way, half }; x += (Math.cos(way) * LONG) / STEPS; y += (Math.sin(way) * LONG) / STEPS; return at;
  });
  return (inset: number) => {
    const kept = spine.filter(q => q.half > inset), side = (s: number) => kept.map(q => [q.x + Math.cos(q.way + (s * Math.PI) / 2) * (q.half - inset), q.y + Math.sin(q.way + (s * Math.PI) / 2) * (q.half - inset)]);
    return [...side(-1), ...side(1).reverse()];
  };
})();
/** Every few hundredths of an inch along an outline, for beading its edge. */
const beads = (loop: number[][], every: number) => { const out: number[][] = []; let left = 0; loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]); for (; left < long; left += every) out.push([lerp(p[0], q[0], left / long), lerp(p[1], q[1], left / long)]); left -= long; }); return out; };
const EDGE = teardrop(-0.07), EDGE_BEADS = beads(EDGE, 0.15), BORDER = beads(teardrop(0.13), 0.17), LAYERS = [0, 0.06, 0.2, 0.25].map(teardrop), HEART = teardrop(0.4);
/** Hooked teardrops standing in rows, each with a beaded edge, a patterned border and a flower inside, with sprigs and small teardrops filling the ground between. */
export const paisley = (art: Art, dyed: string, spacing = 3.5, inches?: number[]) => {
  const { hue, strong, light } = hueOf(dyed), PALE_CLOTH = 0.72, onPale = light > PALE_CLOTH, reddish = strong > 0.12 && (hue < 45 || hue > 320), SIZE = 2.05;
  const [main, second, third, deep] = onPale ? ['#2f4478', '#b34a36', '#d39a3c', '#f4eee2'] : reddish ? ['#f0e4cc', '#223660', '#dda448', '#3f1420'] : ['#f0e4cc', '#b8452f', '#dda448', '#1b2338'];
  const fill = (c: Ctx, loop: number[][], color: string) => { c.fillStyle = color; c.beginPath(); loop.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  const flower = (c: Ctx, x: number, y: number, r: number, petals: string, eye: string, count = 6) => { for (let i = 0; i < count; i++) { const a = (i / count) * TURN; blob(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * 0.27, a, petals); } blob(c, x, y, r * 0.28, r * 0.28, 0, eye); };
  const unit = spacing / SIZE;
  // Sprigs first, so the teardrops lie over them
  for (const right of [0.25, 0.75]) scatter(art, spacing, (c, n) => {
    c.scale(unit, unit); c.strokeStyle = third; c.lineWidth = 0.045; for (const s of [1, -1]) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 0.12, -0.3, s * 0.42, -0.28, s * 0.36, -0.05); c.stroke(); blob(c, s * 0.36, -0.03, 0.06, 0.06, 0, main); blob(c, s * 0.24, -0.29, 0.09, 0.045, s * 0.5, second); }
    flower(c, 0, 0.03, 0.2, n % 2 ? main : second, third, 5);
  }, [right, 0.5], inches);
  scatter(art, spacing, (c, n) => {
    c.scale(unit, unit); const [field, border, heart] = n % 2 ? [second, main, third] : [deep, third, second];
    for (const [x, y] of EDGE_BEADS) blob(c, x, y, 0.045, 0.045, 0, main);
    fill(c, LAYERS[0], main); fill(c, LAYERS[1], border === main ? deep : border); for (const [x, y] of BORDER) blob(c, x, y, 0.042, 0.042, 0, border === main ? third : deep); fill(c, LAYERS[2], main); fill(c, LAYERS[3], field); fill(c, HEART, heart);
    flower(c, -0.37, 0.42, 0.29, main, heart, 8);
    // Leaves climbing from the flower towards the tip
    for (const [x, y, turn2] of [[-0.42, -0.02, -1.45], [-0.3, -0.27, -1.1], [-0.12, -0.46, -0.6]]) blob(c, x, y, 0.11, 0.04, turn2, main);
  }, [0, 0], inches, true);
};
/** Palm fronds with hibiscus flowers over them. */
const hawaiian = (art: Art, dyed: string) => {
  const { hue, strong, light } = hueOf(dyed), colorful = strong > 0.12, greenish = colorful && hue > 80 && hue < 200, reddish = colorful && (hue < 30 || hue > 320) && light < 0.6;
  const leaves = greenish ? ['#1d4034', '#a8c290'] : ['#2d6a4a', '#6ba068'], blooms = reddish ? ['#f6ead2', '#efb443'] : ['#e5604a', '#f8eedb', '#efb443'];
  scatter(art, 3.3, (c, n) => {
    const LEAFLETS = 9, color = leaves[n % 2]; c.strokeStyle = color; c.lineWidth = 0.09; c.beginPath(); c.moveTo(0, 1.9); c.quadraticCurveTo(0.35, 0, 0, -1.9); c.stroke();
    for (let i = 0; i < LEAFLETS; i++) { const t = i / (LEAFLETS - 1), y = lerp(1.4, -1.7, t), len = 0.35 + 0.75 * Math.sin(Math.PI * (0.15 + t * 0.75)); for (const s of [1, -1]) blob(c, 0.14 + s * len * 0.5, y - len * 0.32, len * 0.62, 0.13, -s * 0.6, color); }
  });
  scatter(art, 4.4, (c, n) => {
    const color = blooms[n % blooms.length], heart = color === '#e5604a' ? '#8f2433' : '#d2483f';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TURN; blob(c, Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.72, 0.52, a, 'rgba(20,20,30,.22)'); blob(c, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.68, 0.48, a, color); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TURN; blob(c, Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.32, 0.09, a, heart); }
    c.strokeStyle = '#f4d35e'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0.62, 0.35); c.stroke(); blob(c, 0.66, 0.37, 0.12, 0.12, 0, '#f4d35e');
  }, [0.3, 0.3]);
};
export const SHORT_SLEEVE_Y = 46.4, CUFFED_SLEEVE_Y = 41.6 /* rolled to just below the elbow */, ROLL_HIGH = 2.3, TEE_CUFF_Y = 35.6, SHIRT_COLLAR_INCHES = [24, 4.4]; // the cloth painted for a button-down's collar, across and up
export const shirting = (art: Art) => {
  const base = '#8fb0d8', [material] = art.material.split('|'), { w, h } = art.size;
  if (material === 'oxford') { fillWeave(art, 'oxford', base); return; }
  if (material === 'chambray') { fillWeave(art, 'twill', base); const FLECKS = 9000; art.c.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < FLECKS; i++) art.c.fillRect(art.rnd() * w, art.rnd() * h, 2, 5); return; }
  if (material === 'stripe' || material === 'wide') {
    // The chosen color on pale cloth. A white shirt gets blue stripes, or there would be nothing to see.
    const WHITE = 0.85, dyed = art.tint(base), [every, thick] = material === 'wide' ? [1.35, 0.6] : [0.56, 0.2], count = Math.round(inchesOf(art.size)[0] / every), step = w / count;
    fillWeave(art, 'oxford', base); art.c.globalAlpha = 0.94; art.c.fillStyle = '#f3f0e9'; art.c.fillRect(0, 0, w, h); art.c.globalAlpha = 1;
    art.c.fillStyle = hueOf(dyed).light > WHITE ? '#4a6ba3' : dyed; for (let i = 0; i < count; i++) art.c.fillRect(i * step, 0, step * (thick / every), h);
    return;
  }
  fillWeave(art, 'jersey', base);
  if (material === 'paisley') { paisley(art, art.tint(base)); return; }
  if (material === 'hawaiian') { hawaiian(art, art.tint(base)); return; }
  if (material === 'corduroy') { wales(art, 7); return; } // finer cords than a jacket's
  if (material === 'linen') {
    // Uneven yarn: long thin threads, some thicker and some paler than the rest
    const THREADS = 1500; for (let i = 0; i < THREADS; i++) { const across = art.rnd() < 0.5, x = art.rnd() * w, y = art.rnd() * h, len = 20 + art.rnd() * 110, light = art.rnd() < 0.55; for (const [ctx, a] of [[art.c, 0.13], [art.k, 0.3]] as const) { ctx.fillStyle = light ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 0.7})`; ctx.fillRect(x, y, across ? len : 1.6, across ? 1.6 : len); } }
    return;
  }
  // Flannel check: wide dark bands both ways that double up where they cross, with a thin pale line between them
  const CHECKS = w / 128, SIZE = 128, band = (x: number, wide: number, color: string) => { art.c.fillStyle = color; for (let i = 0; i < CHECKS; i++) art.c.fillRect(i * SIZE + x, 0, wide, h); for (let y = 0; y < h; y += SIZE) art.c.fillRect(0, y + x, w, wide); };
  band(8, 46, 'rgba(12,14,24,.42)'); band(20, 5, 'rgba(255,255,255,.2)'); band(88, 7, 'rgba(255,255,255,.4)');
  const FUZZ = 24000; for (let i = 0; i < FUZZ; i++) { art.c.fillStyle = i % 2 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.08)'; art.c.fillRect(art.rnd() * w, art.rnd() * h, 3, 1.5); }
};
/** Brushed suede: cloudy, with the nap lying this way and that. */
export const suede = (art: Art, base: string) => {
  const { w, h } = art.size, collar = h < BODY_SHEET.h, NAP = Math.round((w * h) / 80), HAIR = collar ? 2 : 5; fillWeave(art, 'jersey', base); clouds(art, ['#3d528a', '#22315a'], 110, 3.2, 0.2);
  for (let i = 0; i < NAP; i++) { const x = art.rnd() * w, y = art.rnd() * h, pale = i % 2; art.c.fillStyle = pale ? 'rgba(255,255,255,.075)' : 'rgba(0,0,0,.085)'; art.c.fillRect(x, y, 2, HAIR); art.k.fillStyle = pale ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)'; art.k.fillRect(x, y, 2, HAIR); }
};
/** Suede darkens and goes smooth where hands and edges rub it. */
export const suedeWear = (art: Art, edges: number[][][], alpha: number) => { clouds(art, ['#1d2a50', '#4a609a'], 60, 3.5, alpha * 0.5); for (const e of edges) edgeWear(art, e, '#18233f', alpha); };
export const truckerThread = (art: Art) => art.material === 'suede' ? art.tint('#1f2c52') : COPPER;
export const hide = (art: Art) => {
  fillWeave(art, 'leather', OUTERS.leather.color); clouds(art, ['#5c301d', '#2f170f'], 80, 4, 0.2);
  const PEBBLES = 30000; for (let i = 0; i < PEBBLES; i++) { art.k.fillStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.28)'; art.k.fillRect(art.rnd() * art.size.w, art.rnd() * art.size.h, 3, 3); }
};
export const scuffs = (art: Art, count: number, color: string) => {
  for (let i = 0; i < count; i++) { const a = art.rnd() * TURN, y = lerp(art.size.low, art.size.high, art.rnd()), len = 0.02 + art.rnd() * 0.08; art.c.globalAlpha = 0.2 + art.rnd() * 0.4; line(art, art.c, [[a, y], [a + len, y + (art.rnd() - 0.5) * 1.2]], art.tint(color), 0.8 + art.rnd() * 1.4); } art.c.globalAlpha = 1;
};
/** Little balls of fluff on worn ribbing. */
export const pilling = (art: Art, pts: number[][], count: number) => {
  const y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  for (let i = 0; i < count; i++) rub(art, art.rnd() * TURN, lerp(y0, y1, art.rnd()), art.size === ARM_SHEET ? 0.03 : 0.01, 0.07, '#a39d97', 0.35);
};
/** Bobbles that rub up on worn knitwear: hardly any on merino, more on softer yarns. */
export const fluff = (art: Art, most: number) => {
  const count = most * (art.material === 'cashmere' ? 0.35 : art.material === 'shetland' ? 0.25 : 0.04);
  for (let i = 0; i < count; i++) { const a = art.rnd() * TURN, y = lerp(art.size.low, art.size.high, art.rnd()), wide = art.size === ARM_SHEET ? 0.035 : 0.012; rub(art, a, y, wide, 0.08, '#93a893', 0.6); rub(art, a, y, wide, 0.08, '#ffffff', 0.7, art.k); }
};
export const armRib = (art: Art, color: string) => { fillWeave(art, 'rib', color, box(0, TURN, 33, 38)); line(art, art.c, ring(38), 'rgba(0,0,0,.6)', 4); line(art, art.k, ring(38), '#000', 6); };
export const ribAndZip = (art: Art, color: string) => {
  const edge = art.shut ? zippedEdge : bomberGap;
  fillWeave(art, 'rib', color, box(0, TURN, 36, BOMBER_HEM_Y)); line(art, art.c, ring(BOMBER_HEM_Y), 'rgba(0,0,0,.6)', 4); line(art, art.k, ring(BOMBER_HEM_Y), '#000', 6);
  for (const s of [1, -1]) {
    line(art, art.c, alongEdge(edge, s, 0.02, 37, 59), '#17151a', 15); line(art, art.c, alongEdge(edge, s, 0.012, 37, 59), '#c99b52', 8, [3, 2.5]); line(art, art.k, alongEdge(edge, s, 0.012, 37, 59), '#fff', 8, [3, 2.5]);
    seam(art, alongEdge(edge, s, 0.075, 37, 59), '#5a5048', 1, 0.6);
  }
  // The zip pull, hanging at the top
  if (art.shut) for (const s of [1, -1]) { const pull = alongEdge(edge, s, 0.012, 55.5, 56.5); line(art, art.c, pull, '#17151a', 17); line(art, art.c, pull, '#d9ae66', 11); line(art, art.k, pull, '#fff', 13); }
};
/** Slanted welt pockets with a zip, either side of the front of the shell. */
export const SHELL_SHUT = -0.012; // unlike the other jackets, it does up right to the top
export const SHELL_ZIPS = [1, -1].map(s => [[FRONT + s * 0.78, 40.8], [FRONT + s * 1.08, 45.6]]);
export const sweatCloth = (art: Art) => { fillWeave(art, 'fineknit', REF.hoodie); clouds(art, ['#9c9ba1', '#7c7b82'], 60, 4, 0.12); const FUZZ = 16000; for (let i = 0; i < FUZZ; i++) { art.c.fillStyle = i % 2 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.08)'; art.c.fillRect(art.rnd() * art.size.w, art.rnd() * art.size.h, 3, 1.5); } };
export const drape = (art: Art) => { fillWeave(art, 'jersey', REF.duster); clouds(art, ['#38373d', '#1f1e22'], 50, 5, 0.12); };
export let lettering = false; // the page's heavy typeface arrives a moment after the page
export const letteringReady = () => { lettering = true; };
/** How far a point on his chest or back is inside a tank top's edge, in inches. Below zero is bare skin: the scooped neck and the armholes. */
export const insideTank = (a: number, y: number) => {
  const STRAP_IN = 3.3, STRAP_OUT = 5, FRONT_LOW = 53.6, BACK_LOW = 55.8, NECK_TOP = 60, SQUARE = 2.5, ARMHOLE_TOP = 57.4, ARMHOLE_HIGH = 5.4, SPREAD = 2.3;
  const x = Math.abs(Math.cos(a)) * along(BODY_HALF_WIDTH, y), low = lerp(BACK_LOW, FRONT_LOW, smooth(-0.5, 0.5, Math.sin(a)));
  const neck = (((x / STRAP_IN) ** SQUARE + (Math.max(0, NECK_TOP - y) / (NECK_TOP - low)) ** SQUARE) ** (1 / SQUARE) - 1) * STRAP_IN;
  return Math.min(neck, STRAP_OUT + SPREAD * (Math.max(0, ARMHOLE_TOP - y) / ARMHOLE_HIGH) ** 2.2 - x);
};
/** Cuts the neck and armholes out of a tank top's cloth, and binds the edges. */
export const cutTank = (art: Art) => {
  const { w, h, low, high } = art.size, BOUND = 0.34, STITCH = 0.05, SOFT = 0.03, rows = Math.ceil(artY(art.size, 50));
  const [color, relief] = [art.c, art.k].map(g => g.getImageData(0, 0, w, rows));
  for (let row = 0; row < rows; row++) for (let col = 0; col < w; col++) {
    const inside = insideTank((col / w) * TURN, high - ((row + 0.5) / h) * (high - low)); if (inside > BOUND + STITCH) continue;
    const i = (row * w + col) * 4, stitched = inside > BOUND - STITCH; color.data[i + 3] = 255 * smooth(-SOFT, SOFT, inside);
    for (let q = 0; q < 3; q++) { if (stitched) color.data[i + q] *= 0.82; relief.data[i + q] = stitched ? 40 : 190; }
  }
  art.c.putImageData(color, 0, 0); art.k.putImageData(relief, 0, 0);
};
/** T-shirt graphics, drawn across the chest in units of a twentieth of an inch. */
/** Shirts that are colored all over rather than printed on the chest. The body and the sleeves both use this. */
export const dyeTee = (art: Art, print: PrintId) => {
  const { w, h } = art.size, c = art.c, onArm = w === ARM_SHEET.w, dyed = art.tint(REF.tee), dark = hueOf(dyed).light < 0.45, contrast = dark ? '#eee6d8' : '#2c3a63', perInch = h / (art.size.high - art.size.low);
  if (print === 'stripe') { const EVERY = 1.35, THICK = 0.5, TOP = onArm ? 58.5 : 55.6; for (let y = 30; y < TOP; y += EVERY) { c.globalAlpha = 0.92; c.fillStyle = contrast; c.fillRect(0, artY(art.size, y + THICK), w, THICK * perInch); } c.globalAlpha = 1; }
  if (print === 'ringer') { const ink = dark ? '#e8ddc8' : '#a83a32', band = onArm ? art.material.endsWith('|long') ? box(0, TURN, 34, TEE_CUFF_Y + 1.3) : box(0, TURN, 45, 48.4) : box(0, TURN, 58.2, 60); fillWeave(art, 'rib', '#ffffff', band); c.globalAlpha = 0.88; area(art, c, band, ink); c.globalAlpha = 1; }
  if (print === 'pocket' && !onArm) { const [a, b, low, top] = [FRONT - 0.78, FRONT - 0.34, 47.8, 52.2], pts = [[a, top], [a, low + 0.5], [(a + b) / 2, low], [b, low + 0.5], [b, top]], ink = dark ? 'rgba(255,255,255,.55)' : 'rgba(60,45,35,.6)'; area(art, art.k, pts, 'rgba(255,255,255,.3)'); area(art, c, pts, dark ? 'rgba(255,255,255,.07)' : 'rgba(70,50,35,.09)'); seam(art, [...pts, pts[0]], ink, 1, 0.3); line(art, c, [[a, top - 0.7], [b, top - 0.7]], ink, 1.6, [6, 3]); }
};
const WHOLE_TEE: PrintId[] = ['none', 'stripe', 'ringer', 'pocket'];
export const printOn = (art: Art, print: PrintId) => {
  if (WHOLE_TEE.includes(print)) { dyeTee(art, print); return; }
  const c = art.c, UNIT = 1 / 20, CHEST_RADIUS = 7.2, CHEST_Y = 50.6, dark = hueOf(art.tint(REF.tee)).light < 0.45, ink = dark ? '#f1e9dc' : '#26242a';
  c.save(); c.translate(artX(art.size, FRONT), artY(art.size, CHEST_Y)); c.scale((-art.size.w / TURN / CHEST_RADIUS) * UNIT, (art.size.h / (art.size.high - art.size.low)) * UNIT); // angles run right to left as you face him
  c.textAlign = 'center'; c.textBaseline = 'middle'; const words = (text: string, y: number, size: number, width: number) => { c.font = `${size}px "Dela Gothic One","Arial Black",sans-serif`; c.fillText(text, 0, y, width); };
  if (print === 'sun') {
    const glow = c.createLinearGradient(0, -62, 0, 40); glow.addColorStop(0, '#f2b13c'); glow.addColorStop(0.55, '#e2602a'); glow.addColorStop(1, '#a92f4a'); c.fillStyle = glow;
    c.save(); c.beginPath(); for (let y = -62, gap = 0; y < 44; gap += 1.5) { const tall = y < -10 ? 52 : Math.max(3, 14 - gap); c.rect(-60, y, 120, tall); y += tall + (y < -10 ? 0 : 2) + gap; } c.clip(); c.beginPath(); c.arc(0, -10, 52, 0, TURN); c.fill(); c.restore();
    c.fillStyle = ink; words('SLOW FADE', 62, 24, 150);
  } else if (print === 'words') { c.fillStyle = dark ? '#f08a3c' : '#c8332f'; words('PUNK', -27, 54, 160); words('BAND', 27, 54, 160); }
  else if (print === 'varsity') { c.fillStyle = dark ? '#e9b949' : '#2c4a86'; const ARCH = 9, text = 'SARTO'; c.font = '30px "Dela Gothic One","Arial Black",sans-serif'; [...text].forEach((l, i) => { const off = i - (text.length - 1) / 2; c.save(); c.translate(off * 29, -48 + (off * off * ARCH) / 4); c.rotate(off * 0.1); c.fillText(l, 0, 0); c.restore(); }); words('84', 26, 84, 130); }
  else if (print === 'mushroom') {
    for (const [x, y, size, cap] of [[-36, 16, 0.72, '#d9983a'], [36, 20, 0.62, '#8a5a9c'], [0, 0, 1.15, '#c8402f']] as const) {
      c.save(); c.translate(x, y); c.scale(size, size); c.fillStyle = '#efe0c4'; c.strokeStyle = '#3a2a26'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-10, -4); c.quadraticCurveTo(-8, 25, -15, 44); c.quadraticCurveTo(0, 52, 15, 44); c.quadraticCurveTo(8, 25, 10, -4); c.fill(); c.stroke();
      c.fillStyle = cap; c.beginPath(); c.moveTo(-44, 0); c.bezierCurveTo(-42, -58, 42, -58, 44, 0); c.quadraticCurveTo(0, 14, -44, 0); c.fill(); c.stroke(); for (const [dx, dy, r] of [[-20, -16, 7], [4, -30, 8], [24, -13, 6], [1, -8, 4.5]]) blob(c, dx, dy, r, r * 0.85, 0, '#f7ecd8'); c.restore();
    }
    c.fillStyle = dark ? '#8fae6d' : '#5f8a4f'; for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(i * 9 - 4, 56); c.lineTo(i * 9 + (i % 2) * 5, 40 - (i % 3) * 3); c.lineTo(i * 9 + 4, 56); c.fill(); }
  } else if (print === 'wave') {
    blob(c, 24, -24, 24, 24, 0, '#e2603a'); c.save(); c.beginPath(); c.rect(-66, -70, 132, 120); c.clip();
    for (const [lift, color] of [[0, '#23406e'], [12, '#3f78a8'], [23, '#8fbfd0']] as const) { c.fillStyle = color; c.beginPath(); c.moveTo(-66, 52); c.lineTo(-66, 4 + lift); c.bezierCurveTo(-50, -52 + lift, -6, -62 + lift, 14, -26 + lift); c.bezierCurveTo(2, -32 + lift, -16, -24 + lift, -12, -2 + lift); c.bezierCurveTo(-8, 22 + lift, 34, 24 + lift, 66, 8 + lift); c.lineTo(66, 52); c.fill(); }
    c.restore(); for (const [x, y, r] of [[14, -26, 7], [6, -34, 6], [-5, -40, 6.5], [-18, -42, 5], [20, -17, 4.5], [27, -30, 2.6], [22, -39, 2.2]]) blob(c, x, y, r, r, 0, '#f6f0e2'); c.fillStyle = ink; words('HIGH TIDE', 66, 21, 140);
  }
  else {
    const PETALS = 9; c.fillStyle = dark ? '#f6efe2' : '#e7a4bd'; for (let i = 0; i < PETALS; i++) { const a = (i / PETALS) * TURN; c.beginPath(); c.ellipse(Math.cos(a) * 40, Math.sin(a) * 40, 24, 16, a, 0, TURN); c.fill(); }
    c.fillStyle = '#f0b429'; c.beginPath(); c.arc(0, 0, 33, 0, TURN); c.fill();
    c.fillStyle = c.strokeStyle = '#2a2226'; for (const x of [-11, 11]) { c.beginPath(); c.ellipse(x, -7, 3.6, 6.5, 0, 0, TURN); c.fill(); } c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(0, 3, 15, 0.25, Math.PI - 0.25); c.stroke();
  }
  c.restore();
  const CRACKS = 5000; if (print !== 'daisy' && print !== 'mushroom') for (let i = 0; i < CRACKS; i++) { c.fillStyle = art.tint(REF.tee) + '66'; c.fillRect(artX(art.size, FRONT - 0.62 + art.rnd() * 1.24), artY(art.size, 46.8 + art.rnd() * 7.2), 2, 1.2); } // ink breaks up a little on the weave
};
// Puffer: rows of down held by stitched lines. The rows line up across body and sleeves.
export const BAFFLE = 2.75, baffleY = (n: number) => BOMBER_HEM_Y + n * BAFFLE, plump = (y: number) => Math.abs(Math.sin((Math.PI * (y - BOMBER_HEM_Y)) / BAFFLE)) ** 0.6;
export const quiltRows = (art: Art) => {
  fillWeave(art, 'nylon', REF.puffer);
  for (let n = -2; n < 8; n++) {
    const y = baffleY(n); line(art, art.c, ring(y), 'rgba(0,0,0,.5)', 5); line(art, art.k, ring(y), '#000', 7);
    for (let i = 0; i < 150; i++) { const a = art.rnd() * TURN, up = art.rnd() < 0.5 ? 1 : -1, reach = 0.2 + art.rnd() ** 2 * 0.9, lean = (art.rnd() - 0.5) * 0.07;
      // Each pucker is drawn as three overlapping strokes, so it fades out as it leaves the seam
      for (const part of [0.35, 0.65, 1]) for (const [ctx, alpha] of [[art.c, 0.05], [art.k, 0.13]] as const) { line(art, ctx, [[a, y], [a + lean * part, y + up * reach * part]], `rgba(0,0,0,${alpha})`, 7); line(art, ctx, [[a + 0.014, y], [a + 0.014 + lean * part, y + up * reach * part]], `rgba(255,255,255,${alpha * 0.6})`, 6); } }
  }
};
/** A parka's shell: matte nylon, or corduroy with wide cords. */
export const parkaCloth = (art: Art) => { const WIDE_WALE = 16; /* dots: about three cords to the inch, and a whole number of them fits round every sheet */ if (art.material === 'corduroy') { fillWeave(art, 'jersey', REF.parka); wales(art, WIDE_WALE); } else fillWeave(art, 'nylon', REF.parka); };
/** A piece of the parka's shell sewn on over the rest, such as a pocket. */
export const parkaPanel = (art: Art, pts: number[][]) => {
  const { w } = art.size, both = [art.c, art.k];
  for (const g of both) { g.save(); g.beginPath(); for (const shift of [-w, 0, w]) pts.forEach(([a, y], i) => { const at = [artX(art.size, a) + shift, artY(art.size, y)] as const; if (i) g.lineTo(...at); else g.moveTo(...at); }); g.clip(); }
  parkaCloth(art); for (const g of both) g.restore();
  patch(art, pts, '#8b8f74', 'rgba(0,0,0,.5)');
};
/** Where the fur lies on a parka's hood, as shares of the way from the neck, over the top and down the back. */
export const RUFF_FROM = 0.2, RUFF_TO = 0.56;
/** Russet fur, which keeps its own color whatever the parka is dyed. */
export const fur = (art: Art, where: number[][]) => {
  const HAIRS = 9000, tones = ['#c98d4e', '#4a2c17', '#e3b67e', '#7a4a24', '#b07338'], [low, high] = [where[0][1], where[2][1]]; area(art, art.c, where, '#96622f'); area(art, art.k, where, '#808080');
  for (let i = 0; i < HAIRS; i++) { const a = art.rnd() * TURN, y = lerp(low, high, art.rnd()), hair = [[a, y], [a + (art.rnd() - 0.5) * 0.06, y + (art.rnd() - 0.5) * 0.12]]; line(art, art.c, hair, tones[i % tones.length], 1.6); line(art, art.k, hair, i % 2 ? '#e0e0e0' : '#202020', 1.8); }
};
/** A zip up each front edge, done up or not. */
export const frontZip = (art: Art, edge: (y: number) => number, low: number, tape: string, teeth = 'rgba(255,255,255,.4)') => { for (const s of [1, -1]) { line(art, art.c, alongEdge(edge, s, 0.02, low, 59), tape, 16); line(art, art.c, alongEdge(edge, s, 0.012, low, 59), teeth, 6, [3, 2.5]); line(art, art.k, alongEdge(edge, s, 0.012, low, 59), '#fff', 7, [3, 2.5]); } };
export const slitPocket = (art: Art, a0: number, y0: number, a1: number, y1: number, color: string) => { const path = [[a0, y0], [a1, y1]]; line(art, art.c, path, color, 13); line(art, art.c, path, 'rgba(0,0,0,.55)', 4); line(art, art.k, path, '#fff', 14); line(art, art.k, path, '#000', 4); };
/** What goes with each fleece color: three pattern colors, one pale color, and the nylon used for the zip, pocket and edges. */
const FLEECE_COLORS: Record<string, string[]> = {
  Oatmeal: ['#1f6f73', '#c9582f', '#dfa136', '#f6f0e2', '#27365c'], Navy: ['#c8432f', '#2f8f91', '#e3a93c', '#efe6d2', '#c8432f'], Forest: ['#d9772f', '#7fb0a4', '#e6bd55', '#efe6d2', '#4b2f63'],
  Purple: ['#1fa39a', '#e0568c', '#f0b83f', '#f1e9dc', '#1f8f93'], Brick: ['#27365c', '#e2a640', '#4f8f86', '#f3e8d3', '#27365c'], Black: ['#e0457b', '#23a5a0', '#f1c232', '#efece4', '#4a4ab0'],
};
export const fleeceColors = (art: Art) => { const own = rgb(art.tint(REF.fleece)), far = (c: string) => rgb(c).reduce((sum, v, i) => sum + (v - own[i]) ** 2, 0); return FLEECE_COLORS[[...ITEMS.fleece.colors].sort((a, b) => far(a.color) - far(b.color))[0].name]; };
/** Curly pile, as a see-through repeat of tiny loops: one tile that shades the color, and one for the relief. */
const pileTiles = (() => {
  const SIDE = 256, LOOPS = 2600, rnd = dice(LOOPS);
  const tiles = [board(SIDE, SIDE), board(SIDE, SIDE)], [c, k] = tiles.map(t => t.getContext('2d')!);
  for (let i = 0; i < LOOPS; i++) { const x = rnd() * SIDE, y = rnd() * SIDE, size = 2.2 + rnd() * 2.4, from = rnd() * TURN; for (const dx of [-SIDE, 0, SIDE]) for (const dy of [-SIDE, 0, SIDE]) { if (x + dx < -8 || x + dx > SIDE + 8 || y + dy < -8 || y + dy > SIDE + 8) continue; for (const [g, dark, pale] of [[c, 0.15, 0.075], [k, 0.5, 0.6]] as const) for (const [shift, style] of [[1.3, `rgba(0,0,0,${dark})`], [0, `rgba(255,255,255,${pale})`]] as const) { g.strokeStyle = style; g.lineWidth = 1.8; g.beginPath(); g.arc(x + dx + shift, y + dy + shift, size, from, from + 3.8); g.stroke(); } } }
  return tiles;
})();
/** Cream sheep's wool, which keeps its own color whatever the leather is dyed. */
export const WOOL = '#e6d8ba';
export const wool = (art: Art, where: number[][], squash = 1 /* for sheets with fewer dots to the inch going up than across */) => {
  const curls = (g: typeof art.c, tile: HTMLCanvasElement) => { const p = g.createPattern(tile, 'repeat')!; p.setTransform(new DOMMatrix().scale(1, squash)); return p; };
  area(art, art.c, where, WOOL); area(art, art.c, where, curls(art.c, pileTiles[0])); area(art, art.c, where, 'rgba(236,224,198,.5)' /* softens the curls */); area(art, art.k, where, '#808080'); area(art, art.k, where, curls(art.k, pileTiles[1]));
};
/** Patterned pile fleece, drawn at the same heights on the body and the sleeves, so the pattern carries on across his arms. */
export const pileFleece = (art: Art, pattern: string) => {
  const { size, c, k } = art, onArm = size.w === ARM_SHEET.w, INCHES_ROUND = onArm ? 13 : 40, INCH = TURN / INCHES_ROUND, [one, two, three, pale] = fleeceColors(art), RAGGED = 0.035;
  fillWeave(art, 'jersey', REF.fleece);
  /** Fills a shape, with its edges broken up a little the way long pile blurs them. */
  const fuzzy = (pts: number[][], color: string) => area(art, c, pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], steps = Math.max(1, Math.ceil(Math.hypot((q[0] - p[0]) / INCH, q[1] - p[1]) / 0.14)); return Array.from({ length: steps }, (_, n) => [lerp(p[0], q[0], n / steps) + (art.rnd() - 0.5) * 2 * RAGGED * INCH, lerp(p[1], q[1], n / steps) + (art.rnd() - 0.5) * 2 * RAGGED]); }), color);
  const disc = (a: number, y: number, r: number, color: string) => fuzzy(Array.from({ length: 24 }, (_, i) => [a + Math.cos((i / 24) * TURN) * r * INCH, y + Math.sin((i / 24) * TURN) * r]), color);
  if (pattern === 'mountains') {
    const LOW = 30, rays = 12, sun = (a: number, y: number) => { for (let i = 0; i < rays; i++) { const t = (i / rays) * TURN, at = (r: number, off: number) => [a + Math.cos(t + off) * r * INCH, y + Math.sin(t + off) * r]; fuzzy([at(1.75, -0.1), at(2.4, 0), at(1.75, 0.1)], three); } disc(a, y, 1.45, three); };
    for (const a of onArm ? [FRONT + Math.PI] : [BACK, FRONT + 0.98]) sun(a, onArm ? 52.6 : a === BACK ? 53 : 53.6);
    // Three ranges, each in front of the one before: how many peaks go round, how high they reach and dip, and their color
    const ranges: [number, number, number, string, boolean][] = onArm ? [[3, 50.4, 46.6, two, true], [4, 46.2, 43.6, one, false], [3, 42.6, 40.6, pale, false]] : [[8, 51, 46.4, two, true], [11, 46.4, 43.4, one, false], [9, 42.6, 40.6, pale, false]];
    for (const [count, top, dip, color, snowy] of ranges) {
      const wide = TURN / count, peaks = Array.from({ length: count }, (_, i) => ({ a: (i + 0.5) * wide, y: top - (i % 3 === 1 ? 1.3 : i % 3 === 2 ? 0.5 : 0) }));
      fuzzy([[0, LOW], [0, dip], ...peaks.flatMap(q => [[q.a, q.y], [q.a + wide / 2, dip]]), [TURN, LOW]], color);
      if (snowy) for (const { a, y } of peaks) { const CAP = 1.5, half = (wide / 2) * (CAP / (y - dip)); fuzzy([[a, y], [a + half, y - CAP], [a + half * 0.4, y - CAP * 0.72], [a, y - CAP * 1.15], [a - half * 0.4, y - CAP * 0.72], [a - half, y - CAP]], pale); }
    }
  }
  if (pattern === 'zigzag') {
    const count = onArm ? 6 : 18, wide = TURN / count, REPEAT = 7.4, stripe = (y: number, tall: number, color: string) => fuzzy(box(0, TURN, y, y + tall), color);
    const zigzag = (y: number, tall: number, thick: number, color: string) => { const edge = Array.from({ length: count * 2 + 1 }, (_, i) => [(i * wide) / 2, y + (i % 2 ? tall : 0)]); fuzzy([...edge, ...edge.map(([a, h]) => [a, h + thick]).reverse()], color); };
    const diamond = (a: number, y: number, r: number, color: string) => fuzzy([[a, y - r], [a + r * 0.42 * wide, y], [a, y + r], [a - r * 0.42 * wide, y]], color);
    for (let y = 31.4; y < 60; y += REPEAT) {
      stripe(y, 0.55, one); stripe(y + 0.8, 0.22, pale); zigzag(y + 1.45, 0.95, 0.42, two); zigzag(y + 5.0, -0.95, 0.42, two); stripe(y + 6.3, 0.22, pale); stripe(y + 6.75, 0.3, one);
      for (let i = 0; i < count; i++) { const a = i * wide; diamond(a, y + 3.42, 1.05, three); diamond(a, y + 3.42, 0.55, one); diamond(a + wide / 2, y + 3.42, 0.3, pale); }
    }
  }
  if (pattern === 'nineties') {
    const across = onArm ? 4 : 12, STEP = 3.1, colors = [one, two, three, pale]; let n = 0;
    for (let row = 0, y = 32; y < 60; y += STEP, row++) for (let i = 0; i < across; i++, n++) {
      const a = ((i + (row % 2 ? 0.5 : 0) + (art.rnd() - 0.5) * 0.3) * TURN) / across, h = y + (art.rnd() - 0.5) * 0.7, tilt = art.rnd() * TURN, color = colors[(n * 3 + row) % 4], other = colors[(n * 3 + row + 1) % 4], at = (x: number, z: number) => [a + (Math.cos(tilt) * x - Math.sin(tilt) * z) * INCH, h + Math.sin(tilt) * x + Math.cos(tilt) * z], kind = (n + row * 2) % 5;
      if (kind === 0) fuzzy([at(-1, -0.8), at(1, -0.8), at(0, 1)], color);
      if (kind === 1) { const wave = Array.from({ length: 29 }, (_, j) => { const t = j / 14 - 1; return [t * 1.35, Math.sin(t * 7.5) * 0.42]; }), HALF = 0.17; fuzzy([...wave.map(([x, z]) => at(x, z + HALF)), ...wave.map(([x, z]) => at(x, z - HALF)).reverse()], color); }
      if (kind === 2) { disc(a, h, 0.85, color); disc(a, h, 0.4, other); }
      if (kind === 3) for (const x of [-0.6, 0, 0.6]) fuzzy([at(x - 0.14, -0.7), at(x + 0.14, -0.7), at(x + 0.14, 0.7), at(x - 0.14, 0.7)], color);
      if (kind === 4) { fuzzy([at(-0.9, -0.2), at(0.9, -0.2), at(0.9, 0.2), at(-0.9, 0.2)], color); fuzzy([at(-0.2, -0.9), at(0.2, -0.9), at(0.2, 0.9), at(-0.2, 0.9)], color); }
    }
  }
  const all = box(0, TURN, size.low, size.high); area(art, c, all, c.createPattern(pileTiles[0], 'repeat')!); k.fillStyle = '#808080'; k.fillRect(0, 0, size.w, size.h); area(art, k, all, k.createPattern(pileTiles[1], 'repeat')!);
};
/** Smooth nylon sewn over the pile. */
export const nylonOn = (art: Art, pts: number[][], color: string) => { const loop = [...pts, pts[0]]; line(art, art.c, loop, 'rgba(0,0,0,.4)', 9); area(art, art.c, pts, color); area(art, art.k, pts, '#b0b0b0'); line(art, art.c, loop, 'rgba(255,255,255,.35)', 1.6, [5, 3], 4); };
