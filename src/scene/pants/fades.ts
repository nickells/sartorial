// Whiskers, honeycombs and other wear on pants.
import { copyOnto, emptied, keptBoard } from '../art/brushes.ts';
import { DETAIL } from '../../shared/version.ts';
import { clamp, lerp, smooth } from '../../shared/math.ts';
import { KNEE_Y } from '../../shared/body.ts';
import { rgb } from '../../shared/color.ts';
import { type Cut, type FabricId } from '../../wardrobe/types.ts';
import { materialOf, S } from '../../wardrobe/state.ts';
import { fit, TURN_UP } from '../../wardrobe/fit.ts';
import { mat } from '../shapes.ts';
import { fabricTexture, onLeg, paintCords, pantsFabric, shrunk, TEX, TEX_TALL, textures } from './fabric.ts';

// Sized from photos of worn-in raw denim: thin pale lines about a quarter inch wide, uneven in length, sweeping
// from the outer hip in towards the crotch, with small branches between. Behind the knee they cross into a net.
const sheet = (shrink = 1) => { const c = document.createElement('canvas'); c.width = TEX / shrink; c.height = TEX_TALL / shrink; return c; };
// Lines are drawn small and enlarged, which blurs their edges the way real fades blur.
const DRAW_SHRINK = 4, BLUR_SHRINK = 9;
const paleLines = sheet(DRAW_SHRINK), darkLines = sheet(DRAW_SHRINK), raised = sheet(DRAW_SHRINK), areas = sheet(DRAW_SHRINK), blurred = sheet(BLUR_SHRINK), mix = sheet();
/** Diagonal flecks cut out of the fades, so blue yarn shows through as it does in worn twill. */
const twill = sheet(); {
  const t = twill.getContext('2d')!, FLECKS = 150000;
  t.strokeStyle = '#000'; t.lineWidth = 1.1; t.beginPath();
  for (let i = 0; i < FLECKS; i++) { const x = Math.random() * TEX, y = Math.random() * TEX_TALL; t.moveTo(x, y); t.lineTo(x + 2, y - 5); }
  t.globalAlpha = 0.5; t.stroke();
}
const soften = (from: HTMLCanvasElement, to: CanvasRenderingContext2D, grain: boolean) => {
  const b = blurred.getContext('2d')!, m = mix.getContext('2d')!;
  b.clearRect(0, 0, blurred.width, blurred.height); b.drawImage(from, 0, 0, blurred.width, blurred.height);
  m.clearRect(0, 0, TEX, TEX_TALL); m.imageSmoothingQuality = 'high'; m.drawImage(blurred, 0, 0, TEX, TEX_TALL);
  if (grain) { m.globalCompositeOperation = 'destination-out'; m.drawImage(twill, 0, 0); m.globalCompositeOperation = 'source-over'; }
  to.drawImage(mix, 0, 0);
};
// The legs share every fade, but the fly is only on the left and the coin pocket only on the right, so each has its own sheets.
const sides = [0, 1].map(() => {
  const color = sheet(), relief = sheet(), [colorMap, reliefMap] = [color, relief].map(c => new THREE.CanvasTexture(DETAIL.shrink > 1 ? keptBoard(TEX, TEX_TALL) : c));
  colorMap.encoding = THREE.sRGBEncoding; colorMap.anisotropy = reliefMap.anisotropy = 8;
  return { color, relief, colorMap, reliefMap };
});
const [{ color: colorSheet, relief: reliefSheet }] = sides;
/** One whisker. Heights are inches above the crotch; outer and inner are fractions of the way from centre seam to side seam. */
type Whisker = [outer: number, outerH: number, inner: number, innerH: number, bow: number, width: number, strength: number];
const WHISKERS: Whisker[] = [
  [0.95, 6.1, 0.42, 3.5, 0.25, 0.2, 0.5], [0.98, 5, 0.27, 2.5, 0.35, 0.28, 0.85], [0.97, 3.9, 0.36, 2.0, 0.3, 0.24, 0.7],
  [0.99, 2.9, 0.2, 1.1, 0.4, 0.32, 1], [0.96, 1.7, 0.3, 0.55, 0.3, 0.26, 0.8], [0.98, 0.6, 0.24, -0.1, 0.25, 0.3, 0.9],
  [0.9, -0.8, 0.34, -0.7, 0.15, 0.24, 0.6], [0.93, -2.1, 0.3, -1.3, 0, 0.26, 0.55], [0.82, -3.5, 0.38, -2.2, -0.1, 0.22, 0.35],
  // Short branches
  [0.9, 4.5, 0.6, 3.1, 0.1, 0.15, 0.55], [0.8, 2.9, 0.5, 2.1, 0.1, 0.14, 0.5], [0.95, 2.2, 0.66, 1.9, -0.1, 0.15, 0.6],
  [0.72, 0.95, 0.45, 0.25, 0.1, 0.14, 0.5], [0.94, -0.1, 0.62, 0.35, 0, 0.15, 0.5], [0.7, -1.5, 0.42, -0.95, 0, 0.14, 0.4],
];
/** Faded yarn keeps a little of the fabric's own colour. */
/** Where legs rub, sit and bend: [angle round the leg (.5 = front, 1.5 = back, in half turns), height, half-width, half-height, strength]. */
const RUBBED: number[][] = [
  [0.5, 26.5, 0.8, 7.5, 0.62], [0.46, 28.5, 0.6, 4, 0.25], // front of thigh
  [0.5, 20, 0.85, 6, 0.42], [0.46, 20.6, 0.6, 3.6, 0.22], [0.55, 18, 0.55, 3.2, 0.24], // knee
  [0.5, 11.5, 0.5, 6, 0.3], // shin
  [0.3, 33, 0.75, 3.6, 0.42], // hip, underneath the whiskers
  [1.5, 33, 0.75, 3.4, 0.6], [1.5, 27, 0.6, 5, 0.25], // seat and back of thigh
  [1.5, 19, 0.85, 4, 0.34], [1.5, 11, 0.5, 5, 0.25], // behind the knee, calf
];
const frontSpot = (f: ReturnType<typeof fit>, toY: (h: number) => number, x: number, h: number) => { const s = f.section(h); return [(Math.acos(clamp((x - s.cx) / s.rx, -1, 1)) / (Math.PI * 2)) * TEX, toY(h)]; };
/** Two pleats a side, as inches from the centre seam: [at the waistband, where it ends, height it ends above the crotch]. The first runs into the pressed crease. */
const CREASE_TOP = -4;
export const pleatsFor = (f: ReturnType<typeof fit>) => [[2.7, f.section(f.crotchY + CREASE_TOP).cx, CREASE_TOP], [4.35, 5.5, 3.5]];
/** Where the thigh pockets sit: top and bottom height, middle and half-width as angles round the leg from the outer seam. */
export const cargoPocket = (c: Cut, f: ReturnType<typeof fit>) => { const inseam = f.crotchY - f.hemY, top = f.crotchY + (c.short ? Math.max(0, 6.8 - inseam) * 0.9 - 0.2 : -2.4); return { top, low: Math.max(top - (c.short ? 5.4 : 7.6), f.hemY + 0.9 + (f.cuffed ? TURN_UP : 0)), mid: -0.06, half: 0.66 }; };
let fadesShown = '', fadesFresh = false;
/** Paints the pants. In steps, it returns false while there is more to do, and leaves showing the result to showFades. */
export const paintFades = (id: FabricId, f: ReturnType<typeof fit>, inSteps = false) => {
  const fabric = pantsFabric(), wanted = JSON.stringify([id, fabric.color, materialOf(id), S.cut, S.shoe, S.wear]); if (wanted === fadesShown) return true; fadesShown = wanted;
  const textureKey = id + fabric.color + shrunk() + ((id === 'cargo' || id === 'gym') && materialOf(id)) + (id === 'gym' && (f.waistY - f.hemY).toFixed(1)), KEEP_TEXTURES = DETAIL.keepUnworn ? 6 : 1, g = colorSheet.getContext('2d')!, k = reliefSheet.getContext('2d')!;
  if (!textures.has(textureKey)) { if (textures.size >= KEEP_TEXTURES) { textures.forEach(emptied); textures.clear(); } textures.set(textureKey, fabricTexture(id)); if (inSteps) { fadesShown = ''; return false; } }
  g.drawImage(textures.get(textureKey)!, 0, 0);
  k.fillStyle = '#808080'; k.fillRect(0, 0, TEX, TEX_TALL); if (id === 'corduroy') paintCords(k, '#000', '#808080');
  const [pale, dark, lift, area] = [paleLines, darkLines, raised, areas].map(c => { const x = c.getContext('2d')!; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.scale(1 / DRAW_SHRINK, 1 / DRAW_SHRINK); return x; });
  const tall = f.waistY - f.hemY, toY = (h: number) => (1 - (h - f.hemY) / tall) * TEX_TALL;
  // Every kind of fade grows from the one wear setting: overall colour first, then rubbed areas, then sharp lines.
  const wash = fabric.fade * smooth(0, 1.1, S.wear), rub = fabric.fade * smooth(0.03, 1, S.wear), lines = fabric.fade * smooth(0.12, 0.85, S.wear);
  const WASH_STRENGTH = 0.13, RUB_STRENGTH = 1.45;
  g.globalAlpha = wash * WASH_STRENGTH; g.fillStyle = fabric.pale; g.fillRect(0, 0, TEX, TEX_TALL); g.globalAlpha = 1;
  bandMat.color.set(fabric.color).lerp(new THREE.Color(fabric.pale), wash * WASH_STRENGTH + rub * 0.12).multiplyScalar(0.86);
  const blob = (a: number, h: number, halfA: number, halfH: number, strength: number) => {
    const glow = area.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, fabric.pale); glow.addColorStop(0.5, fabric.pale + '90'); glow.addColorStop(1, fabric.pale + '00');
    area.save(); area.translate((a / 2) * TEX, toY(h)); area.scale((halfA / (Math.PI * 2)) * TEX * 1.25, (halfH / tall) * TEX_TALL);
    area.globalAlpha = clamp(strength); area.fillStyle = glow; area.fillRect(-1, -1, 2, 2); area.restore();
  };
  for (const [a, h, halfA, halfH, strength] of RUBBED) blob(a, h, halfA, halfH, strength * rub * RUB_STRENGTH);
  const HEM_WEAR = 7; // patches round the hem, strongest at the heel where it drags
  for (let i = 0; i <= HEM_WEAR; i++) blob((i / HEM_WEAR) * 2, f.hemY + 0.2, 0.6, 1, rub * (i === 5 ? 0.9 : 0.5));
  /** Fills a soft-edged sliver, pointed at both ends, along a path given as [angle round the leg, height]. */
  const SOFT_LAYERS = 5, POINTS_ALONG = 22;
  const sliver = (path: (t: number) => number[], width: number, light: number, relief: number) => {
    const PIXELS_PER_INCH = 44, spots = Array.from({ length: POINTS_ALONG + 1 }, (_, i) => {
      const t = i / POINTS_ALONG, at = (v: number) => { const [a, h] = path(v); return [(a / (Math.PI * 2)) * TEX, toY(h)]; }, [x, y] = at(t), [x1, y1] = at(t + 0.01), [x0, y0] = at(t - 0.01), run = Math.hypot(x1 - x0, y1 - y0) || 1;
      const w = width * Math.pow(Math.sin(Math.PI * clamp(t, 0.001, 0.999)), 0.7) * (1 + 0.18 * Math.sin(t * 11 + width * 40)) * PIXELS_PER_INCH;
      return [x, y, (-(y1 - y0) / run) * w, ((x1 - x0) / run) * w];
    });
    const draw = (ctx: CanvasRenderingContext2D, color: string, alpha: number, drop: number) => {
      const down = (drop / tall) * TEX_TALL; ctx.fillStyle = color; ctx.globalAlpha = alpha / SOFT_LAYERS;
      for (let l = 1; l <= SOFT_LAYERS; l++) {
        const k = l / SOFT_LAYERS; ctx.beginPath();
        spots.forEach(([x, y, nx, ny], i) => i ? ctx.lineTo(x + nx * k, y + down + ny * k) : ctx.moveTo(x + nx * k, y + down + ny * k));
        for (let i = POINTS_ALONG; i >= 0; i--) { const [x, y, nx, ny] = spots[i]; ctx.lineTo(x - nx * k, y + down - ny * k); }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    if (light > 0.02) { draw(dark, '#0c1230', light * 0.5, width * 1.9); draw(pale, fabric.pale, light, 0); }
    draw(lift, '#ffffff', relief, 0);
  };
  for (const [o, oh, i, ih, bow, width, strength] of WHISKERS) sliver(t => {
    const h = f.crotchY + lerp(oh, ih, t) - bow * Math.sin(Math.PI * t) + 0.07 * Math.sin(t * 9 + oh * 3), s = f.section(h);
    return [Math.acos(clamp((lerp(o, i * 0.6, t) * (s.cx + s.rx) - s.cx) / s.rx, -1, 1)), h];
  }, width * 0.62 + 0.06, 1.25 * lines * strength, fabric.crease * strength * lerp(0.15, 1, lines));
  const NET_ROWS = 4, NET_PITCH = 1.5, NET_SPREAD = 1.15;
  for (let row = -NET_ROWS; row <= NET_ROWS; row++) for (const dir of [1, -1]) {
    const strength = Math.exp(-(row * row) / 9) * (row % 2 ? 0.7 : 1), jitter = 0.25 * Math.sin(row * 5 + dir);
    sliver(t => [Math.PI * 1.5 + dir * lerp(-NET_SPREAD, NET_SPREAD, t), KNEE_Y - 0.5 + row * NET_PITCH + jitter + lerp(-1.5, 1.5, t) + 0.3 * Math.sin(t * 8 + row)], 0.17, 1.05 * lines * strength, fabric.crease * strength * lerp(0.1, 0.8, lines));
  }
  // Seams wear in dashes, because the thick layers underneath ripple: side seam, inner seam, hem edge and back pockets.
  const dashes = (from: number[], to: number[], count: number, width: number, strength: number) => {
    for (let i = 0; i < count; i++) {
      const a0 = (i + 0.1) / count, a1 = (i + 0.95) / count, wobble = 0.65 + 0.35 * Math.sin(i * 2.7);
      sliver(t => { const q = lerp(a0, a1, t); return [lerp(from[0], to[0], q), lerp(from[1], to[1], q)]; }, width, strength * wobble * lines, 0.35 * wobble * lines);
    }
  };
  const SEAM_DASHES = 46, ROPE_TWISTS = 26, turn2 = Math.PI * 2;
  for (const a of [0.16, turn2 - 0.12, Math.PI + 0.2]) dashes([a, f.hemY], [a, f.waistY - 2], SEAM_DASHES, 0.15, 0.4);
  for (let i = 0; i < ROPE_TWISTS; i++) { const a = ((i + 0.2) / ROPE_TWISTS) * turn2; sliver(t => [a + t * 0.2, f.hemY + 0.05 + t * 0.85], 0.16, 0.7 * lines, 0.8 * lines); }
  const POCKET = [[0.8, 0.9], [0.8, 0.79], [0.855, 0.765], [0.91, 0.79], [0.91, 0.9], [0.8, 0.9]].map(([u, v]) => [u * turn2, f.hemY + onLeg(v) * tall]); // matches the pocket stitching
  if (id !== 'wool' && !fabric.gym) for (let i = 1; i < POCKET.length; i++) dashes(POCKET[i - 1], POCKET[i], 4, 0.12, 0.6);
  soften(areas, g, true); soften(darkLines, g, false); soften(paleLines, g, true); soften(raised, k, false);
  const right = sides[1].color.getContext('2d')!;
  if (fabric.pleats) {
    const PLEAT_STEPS = 24;
    const fold = (path: (t: number) => number[], shade: (t: number) => number) => {
      for (let i = 0; i < PLEAT_STEPS; i++) {
        const [x0, y0] = path(i / PLEAT_STEPS), [x1, y1] = path((i + 1) / PLEAT_STEPS), depth = shade(i / PLEAT_STEPS);
        for (const [ctx, color, shift, width, alpha] of [[g, '#15131a', -3, 6, 0.36], [g, '#ffffff', 3, 4, 0.12], [k, '#000000', -4, 7, 0.8], [k, '#ffffff', 3, 7, 0.8]] as const) {
          ctx.globalAlpha = alpha * depth; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x0 + shift, y0); ctx.lineTo(x1 + shift, y1); ctx.stroke();
        }
      }
      g.globalAlpha = k.globalAlpha = 1;
    };
    for (const [from, to, end] of pleatsFor(f)) fold(t => frontSpot(f, toY, lerp(from, to, t), lerp(f.waistY - 1.3, f.crotchY + end, t)), t => end > 0 ? 1 - t : lerp(1, 0.4, smooth(0, 0.7, t)));
    const pressedLine = (u: number, top: number) => fold(t => [u * TEX, toY(lerp(top, f.hemY, t))], () => 0.4);
    pressedLine(0.25, f.crotchY + CREASE_TOP); pressedLine(0.75, f.crotchY + CREASE_TOP);
  }
  if (fabric.pockets) {
    const { top, low, mid, half } = cargoPocket(S.cut, f), dark2 = `rgba(${rgb(fabric.color).map(v => Math.round(v * 0.35))},.75)`, at = (a: number, h: number) => [((mid + a) / turn2) * TEX, toY(h)];
    for (const shift of [0, TEX]) {
      const shape = (ctx: CanvasRenderingContext2D, pts: number[][], stroke: string, width: number, fill = '', dash: number[] = []) => {
        ctx.setLineDash(dash); ctx.beginPath(); pts.forEach(([a, h], i) => { const [x, y] = at(a, h); if (i) ctx.lineTo(x + shift, y); else ctx.moveTo(x + shift, y); }); ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]);
      };
      const FLAP = Math.min(2.1, (top - low) * 0.42), inset = 0.045, bag = [[-half, top], [half, top], [half, low + 0.5], [half - 0.1, low], [-half + 0.1, low], [-half, low + 0.5]], flap = [[-half - 0.03, top + 0.25], [half + 0.03, top + 0.25], [half + 0.03, top - FLAP + 0.4], [half - 0.1, top - FLAP], [-half + 0.1, top - FLAP], [-half - 0.03, top - FLAP + 0.4]];
      const inner = (pts: number[][], by: number) => pts.map(([a, h]) => [a - Math.sign(a) * by, h + (h > (pts[0][1] + pts[3][1]) / 2 ? -by * 4 : by * 4)]);
      shape(g, bag, dark2, 9); shape(k, bag, '#000', 8, 'rgba(255,255,255,.25)'); shape(g, inner(bag, inset), fabric.stitch, 2.5, '', [9, 4]);
      for (const a of [-0.13, 0.13]) { shape(g, [[a, top - FLAP], [a, low + 0.2]], dark2, 5); shape(k, [[a, top - FLAP], [a, low + 0.2]], '#000', 7); } // box pleat, so the pocket can swell
      shape(g, flap, dark2, 10, fabric.color); shape(k, flap, '#000', 9, 'rgba(255,255,255,.55)'); shape(g, inner(flap, inset), fabric.stitch, 2.5, '', [9, 4]);
      for (const a of [-half + 0.2, half - 0.2]) { const [x, y] = at(a, top - FLAP + 0.65); for (const [ctx, color] of [[g, dark2], [k, '#fff']] as const) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x + shift, y, 10, 13, 0, 0, turn2); ctx.fill(); } }
    }
    // A second layer of cloth over the knee
    for (const h of [KNEE_Y + 4.2, KNEE_Y - 4]) if (h > f.hemY + 2) { g.strokeStyle = dark2; g.lineWidth = 3; k.strokeStyle = '#000'; k.lineWidth = 5; for (const ctx of [g, k]) { ctx.beginPath(); ctx.moveTo(0.02 * TEX, toY(h)); ctx.quadraticCurveTo(0.25 * TEX, toY(h + 0.5), 0.5 * TEX, toY(h)); ctx.stroke(); } }
  }
  if (f.cinched) { const GATHERS = 30; for (let i = 0; i < GATHERS; i++) { const x = ((i + 0.3 * Math.sin(i * 5)) / GATHERS) * TEX; for (const [ctx, color, width] of [[g, 'rgba(0,0,0,.25)', 7], [k, 'rgba(0,0,0,.8)', 9]] as const) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x, TEX_TALL); ctx.lineTo(x + 6, toY(f.hemY + 1.4 + 0.6 * Math.sin(i * 3))); ctx.stroke(); } } }
  if (f.cuffed) {
    // The cuff shows the inside of the cloth. Raw and washed denim are pale there, and raw denim has a red-lined woven edge at the side seam.
    const denim = id === 'raw' || id === 'washed', top = toY(f.hemY + TURN_UP), inch = TEX_TALL / tall, low = TEX_TALL - top;
    g.globalAlpha = denim ? 0.82 : 0.35; g.fillStyle = denim ? '#' + new THREE.Color(fabric.color).lerp(new THREE.Color(fabric.pale), 0.5).getHexString() : fabric.pale; g.fillRect(0, top, TEX, low);
    g.globalAlpha = 1; const shadow = g.createLinearGradient(0, top - 0.45 * inch, 0, top); shadow.addColorStop(0, 'rgba(8,10,24,0)'); shadow.addColorStop(1, 'rgba(8,10,24,.6)'); g.fillStyle = shadow; g.fillRect(0, top - 0.45 * inch, TEX, 0.45 * inch);
    k.fillStyle = 'rgba(255,255,255,.3)'; k.fillRect(0, top, TEX, low); k.fillStyle = 'rgba(0,0,0,.8)'; k.fillRect(0, top - 5, TEX, 5);
    if (id === 'raw') for (const [at, wide, color] of [[0, 0.32, '#e9e6de'], [0.16, 0.07, '#b3262b']] as const) for (const s of [0, 1]) { const w = (wide / 9) * TEX * 0.5, x = (at / 9) * TEX * 0.5; g.fillStyle = color; g.fillRect(s ? TEX - x - w : x, top, w, low); }
    g.strokeStyle = denim ? fabric.stitch : 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.setLineDash([9, 4]); g.beginPath(); g.moveTo(0, top + 0.4 * inch); g.lineTo(TEX, top + 0.4 * inch); g.stroke(); g.setLineDash([]);
  }
  right.drawImage(colorSheet, 0, 0); sides[1].relief.getContext('2d')!.drawImage(reliefSheet, 0, 0);

  /** Canvas position of a spot on the front, given inches from the centre seam and height. */
  const spot = (x: number, h: number) => frontSpot(f, toY, x, h);
  const trace = (ctx: CanvasRenderingContext2D, pts: number[][], color: string, width: number, dash: number[] = []) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.beginPath();
    pts.forEach(([x, h], i) => { const [px, py] = spot(x, h); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    ctx.stroke(); ctx.setLineDash([]);
  };
  if (!fabric.gym) {
  // Fly: straight down from the waistband, then curving in to the centre seam like a J.
  const FLY_WIDTH = 1.65, FLY_BEND = f.crotchY + 3.9, FLY_END = f.crotchY + 2.1, FLY_STEPS = 16, STITCH = [9, 4];
  const flyLine = (inset: number) => {
    const w = FLY_WIDTH - inset, pts = [[w, f.waistY - 1.3]];
    for (let i = 0; i <= FLY_STEPS; i++) { const t = (i / FLY_STEPS) * (Math.PI / 2); pts.push([0.08 + (w - 0.08) * Math.cos(t), FLY_BEND - (FLY_BEND - FLY_END - inset) * Math.sin(t)]); }
    return pts;
  };
  const flap = (ctx: CanvasRenderingContext2D, fill: string) => {
    ctx.fillStyle = fill; ctx.beginPath();
    [...flyLine(-0.12), [0.02, FLY_END], [0.02, f.waistY - 1.3]].forEach(([x, h], i) => { const [px, py] = spot(x, h); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    ctx.fill();
  };
  flap(k, 'rgba(255,255,255,.28)'); // the fly is a second layer of cloth, so it stands slightly proud
  const edge = [[0.05, f.waistY - 1.3], [0.05, FLY_END]], seam = [[0.14, FLY_END], [0.14, f.crotchY + 0.2]];
  trace(g, edge, `rgba(${rgb(fabric.color).map(v => Math.round(v * 0.4))},.6)`, 7); // shadow under the flap
  for (const inset of [0, 0.22]) trace(g, flyLine(inset), fabric.stitch, 3, STITCH);
  trace(g, seam, fabric.stitch, 3, STITCH);
  trace(g, [[0.1, FLY_END + 0.1], [0.62, FLY_END + 0.32]], fabric.stitch, 7); // reinforcing bar where the fly ends
  if (id === 'raw' || id === 'washed') for (const drop of [0, 0.22]) {
    const y = f.waistY - 3.2 - drop, side = f.section(y), outer = side.cx + side.rx;
    trace(right, [[outer * 0.72, y], [outer * 0.985, y + 0.15]], fabric.stitch, 3, STITCH);
  }
  }
  fadesFresh = true; return !inSteps;
};
export const showFades = () => { if (fadesFresh) for (const s of sides) { if (DETAIL.shrink > 1) { copyOnto(s.colorMap.image, s.color); copyOnto(s.reliefMap.image, s.relief); } s.colorMap.needsUpdate = s.reliefMap.needsUpdate = true; } fadesFresh = false; };
const RELIEF_INCHES = 0.1;
export const legMats = sides.map(side => { const m = mat('#ffffff'); m.vertexColors = true; m.map = side.colorMap; m.bumpMap = side.reliefMap; m.bumpScale = RELIEF_INCHES; return m; });
export const bandMat = mat('#ffffff');
export const ghostMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.34, depthTest: false, depthWrite: false,
  // Draw each pixel once, so overlapping parts of the pinned pair don't add up.
  stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
