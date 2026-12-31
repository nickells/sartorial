// Tools for painting garments.
import { DETAIL } from '../../shared/version.ts';
import { lerp } from '../../shared/math.ts';

// Tops are painted like the jeans: weave, seams, stitching and wear go on a flat sheet, one for colour and one for relief.
// Positions are given as an angle round the body or arm (a quarter turn is the front) and a height in inches.
export type Ctx = CanvasRenderingContext2D;
export const FRONT = Math.PI / 2, TURN = Math.PI * 2, BACK = Math.PI * 1.5;
export const BODY_SHEET = { w: 2048, h: 1024, low: 30, high: 60 }, COAT_SHEET = { w: 2048, h: 1024, low: 20, high: 60 }, DUSTER_SHEET = { w: 2048, h: 1024, low: 8, high: 60 }, SCARF_SHEET = { w: 256, h: 768, low: 0, high: 1 }, ARM_SHEET = { w: 512, h: 1024, low: 33.5, high: 58.5 };
export type SheetSize = typeof BODY_SHEET;
/** Repeatable random numbers, so a garment looks the same every time it is painted. */
export const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const board = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** Gives a canvas's memory back right away. Safari can otherwise hold on to it long after the canvas is dropped. */
export const emptied = (c: HTMLCanvasElement) => { c.width = c.height = 0; };
/** An empty copy of a sheet's size, as small as this version of the page keeps it. */
export const keptBoard = (w: number, h: number) => board(w / DETAIL.shrink, h / DETAIL.shrink);
export const copyOnto = (to: HTMLCanvasElement, from: HTMLCanvasElement) => { const g = to.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, to.width, to.height); return to; };
export type WeaveId = 'waffle' | 'fineknit' | 'jersey' | 'oxford' | 'twill' | 'knit' | 'rib' | 'nylon' | 'leather';
/** One small repeat of a weave: a colour tile and a relief tile. */
export const weaveTiles = (kind: WeaveId, base: string) => {
  const [w, h] = { waffle: [12, 12], fineknit: [6, 5], jersey: [4, 5], oxford: [6, 6], twill: [8, 8], knit: [10, 9], rib: [14, 9], nylon: [3, 3], leather: [4, 4] }[kind];
  return [base, '#808080'].map((fill, relief) => {
    const c = board(w, h), g = c.getContext('2d')!, fine = kind === 'twill' || kind === 'oxford' ? 0.3 : 1, hi = (relief ? 0.6 : 0.13) * fine, lo = (relief ? 0.6 : 0.2) * fine; // fine weaves shimmer from a distance if they are drawn too strongly
    g.fillStyle = fill; g.fillRect(0, 0, w, h);
    const light = `rgba(255,255,255,${hi})`, dark = `rgba(0,0,0,${lo})`;
    if (kind === 'jersey') { g.fillStyle = `rgba(0,0,0,${lo * 0.3})`; g.fillRect(0, 0, 1, h); }
    if (kind === 'waffle') { g.fillStyle = dark; g.fillRect(3, 3, 9, 9); g.fillStyle = light; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }
    if (kind === 'fineknit') { g.lineWidth = 1.6; g.strokeStyle = `rgba(255,255,255,${hi * 0.5})`; for (const y of [-h, 0, h]) { g.beginPath(); g.moveTo(1, y); g.lineTo(3, y + 3); g.lineTo(5, y); g.stroke(); } }
    if (kind === 'oxford') { g.fillStyle = relief ? light : 'rgba(255,255,255,.16)'; g.fillRect(0, 0, 3, 3); g.fillRect(3, 3, 3, 3); }
    if (kind === 'twill') { g.lineWidth = 2; for (const [style, shift] of [[light, 0], [dark, 4]] as const) { g.strokeStyle = style; for (const x of [-w, 0, w]) { g.beginPath(); g.moveTo(x + shift, h); g.lineTo(x + w + shift, 0); g.stroke(); } } }
    if (kind === 'knit' || kind === 'rib') {
      g.lineWidth = 3.2; g.lineCap = 'round'; g.strokeStyle = light;
      for (const y of [-h, 0, h]) { g.beginPath(); g.moveTo(1.6, y); g.lineTo(5, y + 5.5); g.lineTo(8.4, y); g.stroke(); }
      g.fillStyle = dark; if (kind === 'rib') g.fillRect(10, 0, 4, h); else g.fillRect(9.4, 0, 1, h);
    }
    return c;
  });
};
export interface Art { size: SheetSize; c: Ctx; k: Ctx; rnd: () => number; material: string; /** Whether the front is done up. */ shut: boolean; tint: (color: string) => string }
export const artX = (s: SheetSize, a: number) => (a / TURN) * s.w, artY = (s: SheetSize, y: number) => (1 - (y - s.low) / (s.high - s.low)) * s.h;
/** Runs a drawing three times, one turn apart, so shapes that cross the sheet's edge join up. */
const wrapped = (s: SheetSize, ctx: Ctx, draw: () => void) => { for (const shift of [-s.w, 0, s.w]) { ctx.save(); ctx.translate(shift, 0); draw(); ctx.restore(); } };
export const line = (art: Art, ctx: Ctx, pts: number[][], color: string, width: number, dash: number[] = [], shift = 0) => wrapped(art.size, ctx, () => {
  const px = pts.map(([a, y]) => [artX(art.size, a), artY(art.size, y)]);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.beginPath();
  px.forEach(([x, y], i) => {
    const p = px[Math.max(0, i - 1)], q = px[Math.min(px.length - 1, i + 1)], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = x - ((q[1] - p[1]) / len) * shift, ny = y + ((q[0] - p[0]) / len) * shift;
    if (i) ctx.lineTo(nx, ny); else ctx.moveTo(nx, ny);
  });
  ctx.stroke(); ctx.setLineDash([]);
});
export const area = (art: Art, ctx: Ctx, pts: number[][], fill: string | CanvasPattern) => wrapped(art.size, ctx, () => {
  ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([a, y], i) => { const x = artX(art.size, a), z = artY(art.size, y); if (i) ctx.lineTo(x, z); else ctx.moveTo(x, z); }); ctx.closePath(); ctx.fill();
});
/** A sewn seam: a groove, a row or two of stitches beside it, and the small puckers stitching pulls into cloth. */
export const seam = (art: Art, pts: number[][], thread: string, rows = 1, pucker = 0.3) => {
  thread = art.tint(thread);
  const STITCH = [6, 3], ROW_GAP = 7;
  line(art, art.c, pts, 'rgba(0,0,0,.34)', 2.5); line(art, art.c, pts, 'rgba(255,255,255,.13)', 2, [], 2.5); line(art, art.k, pts, 'rgba(0,0,0,.75)', 4);
  for (let r = 1; r <= rows; r++) { line(art, art.c, pts, thread, 1.7, STITCH, r * ROW_GAP); line(art, art.k, pts, 'rgba(0,0,0,.4)', 3, STITCH, r * ROW_GAP); }
  for (let i = 1; i < pts.length; i++) {
    const [a0, y0] = pts[i - 1], [a1, y1] = pts[i], x0 = artX(art.size, a0), z0 = artY(art.size, y0), dx = artX(art.size, a1) - x0, dz = artY(art.size, y1) - z0, len = Math.hypot(dx, dz) || 1;
    for (let d = 0; d < len; d += 9 + art.rnd() * 8) {
      const x = x0 + (dx * d) / len, z = z0 + (dz * d) / len, reach = 12 + art.rnd() * 16, side = art.rnd() < 0.5 ? -1 : 1, up = art.rnd() < 0.5;
      for (const [ctx, strength] of [[art.c, 0.12], [art.k, 0.4]] as const) wrapped(art.size, ctx, () => {
        ctx.strokeStyle = up ? `rgba(255,255,255,${pucker * strength})` : `rgba(0,0,0,${pucker * strength})`; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, z); ctx.lineTo(x - (dz / len) * reach * side + (dx / len) * 3, z + (dx / len) * reach * side + (dz / len) * 3); ctx.stroke();
      });
    }
  }
};
/** A soft patch of colour, for places that get rubbed or stained. */
export const rub = (art: Art, a: number, y: number, ra: number, ry: number, color: string, alpha: number, ctx = art.c) => wrapped(art.size, ctx, () => {
  const shade = art.tint(color);
  ctx.translate(artX(art.size, a), artY(art.size, y)); ctx.scale(artX(art.size, ra), (ry / (art.size.high - art.size.low)) * art.size.h);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); glow.addColorStop(0, shade); glow.addColorStop(0.45, shade + '99'); glow.addColorStop(1, shade + '00');
  ctx.globalAlpha = alpha; ctx.fillStyle = glow; ctx.fillRect(-1, -1, 2, 2);
});
/** Uneven, cloudy colour across the whole sheet. */
export const clouds = (art: Art, colors: string[], count: number, size: number, alpha: number) => {
  for (let i = 0; i < count; i++) rub(art, art.rnd() * TURN, lerp(art.size.low, art.size.high, art.rnd()), size * (0.4 + art.rnd()) * (art.size === ARM_SHEET ? 0.5 : 0.17), size * (0.4 + art.rnd()), colors[Math.floor(art.rnd() * colors.length)], alpha * (0.4 + art.rnd() * 0.6));
};
/** Broken, uneven paleness along an edge or seam. */
export const edgeWear = (art: Art, pts: number[][], color: string, alpha: number) => {
  color = art.tint(color); const c = art.c; c.globalAlpha = alpha * 0.3; line(art, c, pts, color, 15); c.globalAlpha = alpha * 0.4; line(art, c, pts, color, 8, [23, 5, 9, 7]); c.globalAlpha = alpha; line(art, c, pts, color, 3.5, [11, 4, 5, 6, 17, 5]); c.globalAlpha = 1;
};
/** Fine creases near one spot, drawn as thin curved lines: pale on the ridge, dark in the valley. */
export const crinkle = (art: Art, a: number, y: number, ra: number, ry: number, count: number, slope: number, pale: string, alpha: number) => {
  pale = art.tint(pale);
  const BODY_SLOPE = 4.5, steep = art.size === ARM_SHEET ? slope : slope * BODY_SLOPE; // one radian covers about 6 inches on the body but 2 on a sleeve
  for (let i = 0; i < count * 0.6; i++) {
    const cx = a + (art.rnd() - 0.5) * ra, cy = y + (art.rnd() - 0.5) * ry, half = Math.min(art.size === ARM_SHEET ? 1.1 : 0.42, ra * (0.12 + art.rnd() * 0.22)), sag = (art.rnd() - 0.5) * 1.3, tilt = half * steep * (0.3 + art.rnd() * 1.2), bold = 0.35 + art.rnd() * 0.65;
    const pts = Array.from({ length: 13 }, (_, j) => { const t = j / 6 - 1; return [cx + t * half, cy + t * tilt + sag * (1 - t * t)]; });
    // Built from stacked soft strokes, widest and longest first, so each crease fades out at its ends.
    for (const [from, width] of [[0, 3], [2, 6], [3, 9], [4, 5]] as const) {
      const part = pts.slice(from, 13 - from);
      art.c.globalAlpha = alpha * bold * 0.2; line(art, art.c, part, pale, width); art.c.globalAlpha = alpha * bold * 0.13; line(art, art.c, part, '#000000', width, [], 6);
      art.k.globalAlpha = alpha * bold * 0.4; line(art, art.k, part, '#ffffff', width); line(art, art.k, part, '#000000', width, [], 7);
    }
    art.c.globalAlpha = art.k.globalAlpha = 1;
  }
};
/** Fine flecks that break up flat color. Slow to draw, so every sheet of the same size shares one. */
const fleckSheets = new Map<string, HTMLCanvasElement>();
export const fillWeave = (art: Art, kind: WeaveId, base: string, pts?: number[][]) => {
  const [color, relief] = weaveTiles(kind, art.tint(base)), { w, h, low, high } = art.size, all = [[0, low], [TURN, low], [TURN, high], [0, high]];
  area(art, art.c, pts ?? all, art.c.createPattern(color, 'repeat')!); area(art, art.k, pts ?? all, art.k.createPattern(relief, 'repeat')!);
  if (pts) return;
  const key = `${w}x${h}`; let flecks = fleckSheets.get(key);
  if (!flecks) {
    flecks = board(w, h); fleckSheets.set(key, flecks); const FLECKS = 26000, g = flecks.getContext('2d')!, rnd = dice(FLECKS);
    for (let i = 0; i < FLECKS; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.05)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }
  art.c.drawImage(flecks, 0, 0);
};
export type Stage = (art: Art) => void;
