// Pants fabric.
import { rgb, shiftFrom } from '../../shared/color.ts';
import { type FabricId } from '../../wardrobe/types.ts';
import { FABRICS } from '../../wardrobe/items.ts';
import { colorOf, materialOf, S } from '../../wardrobe/state.ts';
import { fit } from '../../wardrobe/fit.ts';

export const TEX = 1024, TEX_TALL = 2048;
const PALE: Record<FabricId, string> = { raw: '#a6c3e2', washed: '#e8f0f6', chino: '#ead9bb', wool: '#8f8b94', corduroy: '#c9a47c', cargo: '#a5a68a', gym: '#8b8d98' };
/** The chosen pants cloth in its chosen colour. Denim keeps its copper thread; other cloths have thread to match. */
export const pantsFabric = () => {
  const base = FABRICS[S.fabric], color = colorOf(S.fabric), to = shiftFrom(base.color, color), denim = S.fabric === 'raw' || S.fabric === 'washed';
  const slick = S.fabric === 'cargo' && materialOf('cargo') === 'nylon' ? { rough: 0.45, drape: 0.9, crinkle: 0.6, crease: 0.25, fade: 0.1, stiff: 0.07 } : {};
  return { ...base, ...slick, color, stitch: denim ? base.stitch : to(base.stitch), pale: to(PALE[S.fabric]) };
};
/** Corduroy's raised cords, a whole number of them round each leg so they meet at the seam. Groove and shine are colors to paint them in. */
export const paintCords = (g: CanvasRenderingContext2D, groove: string, shine: string) => { const CORDS = 120, wide = TEX / CORDS; for (let i = 0; i < CORDS; i++) { g.fillStyle = groove; g.fillRect(i * wide, 0, wide / 3, TEX_TALL); g.fillStyle = shine; g.fillRect((i + 0.55) * wide, 0, 2, TEX_TALL); } };
/** The artwork is laid out for full-length legs. On shorts, everything near the waist and hem keeps its real size. */
const FULL_LEG = 40; // inches from hem to waist that the artwork is laid out for
export const shrunk = () => { if (!S.cut.short) return 1; const f = fit(S.cut, S.shoe); return Math.max(1, Math.round((FULL_LEG / (f.waistY - f.hemY)) * 10) / 10); };
export const onLeg = (v: number, by = shrunk()) => v < 0.1 ? v * by : Math.max(Math.min(v, 0.1 * by), 1 - (1 - v) * by);
const grains = new Map<string, HTMLCanvasElement>(); // drawn once, then shared by every color
export const fabricTexture = (id: FabricId) => {
  const f = pantsFabric(), c = document.createElement('canvas'); c.width = TEX; c.height = TEX_TALL;
  const g = c.getContext('2d')!, X = (u: number) => u * TEX;
  // The texture wraps once round a leg: u=0 outer seam, .25 front, .5 inner seam, .75 back. v=0 is the hem.
  const by = shrunk(), Y = (v: number) => (1 - onLeg(v, by)) * TEX_TALL;
  g.fillStyle = f.color; g.fillRect(0, 0, TEX, TEX_TALL);
  const GRAIN = 60000; // enough flecks to break up flat colour without reading as noise
  const strength = id === 'chino' ? 0.035 : 0.055;
  const tallGrain = id === 'wool' ? 2 : 4, grainKey = `${strength} ${tallGrain}`; let grain = grains.get(grainKey);
  if (!grain) {
    grain = document.createElement('canvas'); grain.width = TEX; grain.height = TEX_TALL; grains.set(grainKey, grain); const d = grain.getContext('2d')!;
    for (let i = 0; i < GRAIN; i++) { d.fillStyle = i % 2 ? `rgba(255,255,255,${strength})` : `rgba(0,0,0,${strength})`; d.fillRect(Math.random() * TEX, Math.random() * TEX_TALL, 1, tallGrain); }
  }
  g.drawImage(grain, 0, 0);
  if (f.gym) {
    if (materialOf(id) === 'mesh') { const HOLE = 8; g.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 0; y < TEX_TALL; y += HOLE) for (let x = (y / HOLE) % 2 ? HOLE / 2 : 0; x < TEX; x += HOLE) g.fillRect(x, y, 3, 3.5); }
    // A contrast stripe down each side, and a matching edge round the hem
    const [red, green, blue] = rgb(f.color), stripe = red + green + blue > 480 ? '#26262c' : '#efece4', WIDE = 0.034, inch = TEX_TALL / (fit(S.cut, S.shoe).waistY - fit(S.cut, S.shoe).hemY);
    g.fillStyle = stripe; g.fillRect(0, 0, X(WIDE), TEX_TALL); g.fillRect(X(1 - WIDE), 0, X(WIDE), TEX_TALL); g.fillRect(0, TEX_TALL - 0.55 * inch, TEX, 0.55 * inch);
    return c;
  }
  if (id === 'cargo') { const CHECK = 16; g.fillStyle = 'rgba(0,0,0,.1)'; for (let x = 0; x < TEX; x += CHECK) g.fillRect(x, 0, 1.5, TEX_TALL); for (let y = 0; y < TEX_TALL; y += CHECK) g.fillRect(0, y, TEX, 1.5); } // ripstop: a fine grid of stronger thread
  if (id === 'corduroy') paintCords(g, 'rgba(0,0,0,.26)', 'rgba(255,255,255,.1)');
  g.strokeStyle = f.stitch; g.lineWidth = 2.5;
  const line = (pts: number[][], dash: number[] = []) => { g.setLineDash(dash); g.beginPath(); pts.forEach(([u, v], i) => i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))); g.stroke(); };
  const STITCH = [9, 4];
  line([[0.012, 0], [0.012, 1]], STITCH); line([[0.52, 0], [0.52, 0.7]], STITCH);
  if (id !== 'wool') line([[0, 0.022], [1, 0.022]], STITCH);
  line([[0.03, 0.83], [0.09, 0.87], [0.13, 0.96]], STITCH);
  if (id !== 'wool') line([[0.8, 0.9], [0.8, 0.79], [0.855, 0.765], [0.91, 0.79], [0.91, 0.9], [0.8, 0.9]], STITCH);
  if (id === 'raw' || id === 'washed') for (const [u, v] of [[0.128, 0.945], [0.036, 0.838]]) {
    const RIVET = 8; // pixels, about a third of an inch across
    for (const [size, color] of [[RIVET, '#6b3a1c'], [RIVET - 1.5, '#c98552'], [RIVET * 0.4, '#f0c096']] as const) { g.fillStyle = color; g.beginPath(); g.arc(X(u), Y(v), size, 0, Math.PI * 2); g.fill(); }
  }
  return c;
};
export const textures = new Map<string, ReturnType<typeof fabricTexture>>();
