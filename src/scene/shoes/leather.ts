// Boot and loafer leather.
import { along, clamp, lerp, smooth } from '../../shared/math.ts';
import { ANKLE_Y } from '../../shared/body.ts';
import { DETAIL } from '../../shared/version.ts';
import { type BootId, type LeatherShoeId } from '../../wardrobe/types.ts';
import { skin, tube } from '../shapes.ts';
import { BOOT_SHAFT, type ShoeRing, UPPER_RINGS } from './outline.ts';
import { type Art, dice, TURN } from '../art/brushes.ts';
import { paintedSheet } from '../art/sheet.ts';
import { REF } from '../art/patterns.ts';

/** Smooth random bumps in 3D, from 0 to 1. */
const speck = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
/** The eight corners of cells worked out lately, and which cell each place holds. Dots next to each other, and the same dot at each stage of wear, mostly share a cell, and this is most of the work of painting leather. */
const CELLS = 1 << 14, CORNERS = 8, cellAt = new Float64Array(CELLS * 3).fill(NaN), corners = new Float64Array(CELLS * CORNERS);
export const noise = (x: number, y: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const place = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & (CELLS - 1), at = place * 3, c = place * CORNERS; // large primes spread neighbouring cells out
  if (cellAt[at] !== i || cellAt[at + 1] !== j || cellAt[at + 2] !== k) {
    cellAt[at] = i; cellAt[at + 1] = j; cellAt[at + 2] = k;
    for (let n = 0; n < CORNERS; n++) corners[c + n] = speck(i + (n & 1), j + ((n >> 1) & 1), k + (n >> 2));
  }
  const e00 = lerp(corners[c], corners[c + 1], u), e10 = lerp(corners[c + 2], corners[c + 3], u), e01 = lerp(corners[c + 4], corners[c + 5], u), e11 = lerp(corners[c + 6], corners[c + 7], u);
  return lerp(lerp(e00, e10, v), lerp(e01, e11, v), w);
};
export const CAP_Z = 6.75, UPPER_LOW = 1.05, UPPER_HIGH = 4.7;
/** One crease across the front of a boot. It runs sideways between two points, measured in inches from the middle and on down the sides. */
interface Crease { z: number; from: number; to: number; slope: number; bow: number; width: number; depth: number; phase: number }
// Two or three deep creases per boot, placed unevenly by hand, since feet never bend both boots the same way.
const DEEP_CREASES: Crease[][] = [
  [{ z: 5.75, from: -2.7, to: 1.9, slope: 0.1, bow: 0.1, width: 0.1, depth: 1, phase: 0.4 }, { z: 5.2, from: -1.1, to: 3.1, slope: -0.13, bow: 0.13, width: 0.075, depth: 0.8, phase: 2.1 }, { z: 6.3, from: 0.3, to: 2.6, slope: -0.2, bow: 0.05, width: 0.055, depth: 0.55, phase: 4 }],
  [{ z: 5.95, from: -1.6, to: 2.9, slope: -0.09, bow: 0.12, width: 0.09, depth: 0.9, phase: 1.3 }, { z: 5.35, from: -3, to: 0.8, slope: 0.17, bow: 0.09, width: 0.1, depth: 1, phase: 3.2 }],
];
const FINE_CREASES = 20;
const bootCreases = DEEP_CREASES.map((deep, foot) => {
  const rnd = dice(31 + foot * 17), all = [...deep];
  for (let i = 0; i < FINE_CREASES; i++) {
    // Small ones gather round the deep ones and split off at an angle
    const near = deep[Math.floor(rnd() * deep.length)], middle = lerp(near.from, near.to, rnd()), half = 0.2 + rnd() * rnd() * 1.1, slope = near.slope + (rnd() - 0.5) * 0.9;
    all.push({ z: near.z + (rnd() - 0.5) * 1.1 - slope * middle, from: middle - half, to: middle + half, slope, bow: near.bow, width: 0.02 + rnd() * 0.03, depth: 0.2 + rnd() * 0.45, phase: rnd() * 6 });
  }
  return all;
});
/** How far into a crease, and how high on the bulge beside one, a spot on the front of the boot sits. */
const creaseAt = (x: number, y: number, z: number, foot: number) => {
  let valley = 0, crest = 0;
  const FLAT_TOP_Y = 2.6, s = x + Math.sign(x) * Math.max(0, FLAT_TOP_Y - y) * 0.8; // carry on down the side of the boot
  for (const c of bootCreases[foot]) {
    if (s < c.from || s > c.to) continue;
    const d = z - (c.z + c.slope * s - c.bow * s * s + 0.09 * Math.sin(s * 2.3 + c.phase) + 0.04 * Math.sin(s * 6.1 + c.phase * 3)), REACH = 6;
    if (Math.abs(d) > c.width * REACH) continue;
    const t = (s - c.from) / (c.to - c.from), taper = smooth(0, 0.3, t) * (1 - smooth(0.65, 1, t)), uneven = 0.7 + 0.3 * Math.sin(s * 3.1 + c.phase * 2), w = c.width * (0.6 + 0.6 * taper * uneven), depth = c.depth * taper * uneven;
    valley = Math.max(valley, depth * Math.exp(-((d / w) ** 2)));
    // The leather bulges more on the toe side than on the ankle side
    crest = Math.max(crest, depth * Math.exp(-(((d - w * 2.4) / (w * 1.7)) ** 2)), 0.5 * depth * Math.exp(-(((d + w * 2) / (w * 1.3)) ** 2)));
  }
  return { valley, crest };
};
/** Leather, worked out dot by dot from where each dot sits on the boot. z runs from heel to toe. Returns colour (0 to 255) and relief (0 to 1). */
const leatherAt = (x: number, y: number, z: number, shaft: boolean, stage: number, foot: number, kind: LeatherShoeId) => {
  const mix = (a: number[], b: number[], t: number) => { t = clamp(t); return t ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] : a; };
  const grain = noise(x * 22, y * 22, z * 22), cloud = noise(x * 0.9 + 5, y * 0.9, z * 0.9) * 0.6 + noise(x * 2.6, y * 2.6 + 9, z * 2.6) * 0.4;
  let color = mix([92, 40, 22], [112, 52, 29], cloud), relief = 0.5 + (grain - 0.5) * 0.12;
  // Seams: toe cap, heel piece and lace panel
  const stitches = (d: number, pathAt: number) => { if (Math.abs(d) < 0.05) { color = mix(color, [25, 9, 5], 0.8); relief -= 0.3; } for (const row of [0.13, 0.25]) if (Math.abs(d - row) < 0.028 && (pathAt * 7) % 1 < 0.62) { color = [205, 168, 118]; relief += 0.12; } };
  const STRAP = [4.95, 5.95], onStrap = kind === 'loafer' && z > STRAP[0] && z < STRAP[1];
  if (kind === 'loafer') {
    // Penny loafer: a U-shaped raised seam round the top, and a strap across it with a slot
    const apron = Math.hypot(x / 1.45, Math.max(0, z - 5.7) / 1.65) - 1, SEAM_HALF = 0.06;
    if (!onStrap && z > 3.2 && Math.abs(apron) < SEAM_HALF * 2) { const ridge = Math.abs(apron) < SEAM_HALF, pucker = Math.sin((z + Math.abs(x)) * 24); color = mix(color, ridge ? [128, 66, 38] : [28, 10, 6], ridge ? 0.35 + 0.25 * pucker : 0.6); relief += ridge ? 0.22 + 0.1 * pucker : -0.25; }
    if (onStrap) relief += 0.2;
    const strapEdge = Math.min(Math.abs(z - STRAP[0]), Math.abs(z - STRAP[1]));
    if (strapEdge < 0.05) { color = mix(color, [20, 7, 4], 0.85); relief -= 0.35; }
    else if (onStrap && Math.abs(strapEdge - 0.13) < 0.022 && ((Math.abs(x) + y) * 7) % 1 < 0.62) color = mix(color, [168, 112, 74], 0.7);
    const slot = Math.abs(z - 5.45), slotHalf = 0.09 + 0.1 * (1 - smooth(0, 0.45, Math.abs(x)));
    if (Math.abs(x) < 0.62 && slot < slotHalf) return [19, 17, 18, 0.1];
    stitches(z + 0.6 - (2.9 - y) * 0.3, y);
  } else if (kind === 'chelsea') {
    // Stretchy ribbed panel up each side, wider towards the top and rounded off above the ankle. All of it is on the shaft, since the foot below bends separately.
    const PANEL_LOW = 4.25, across = Math.abs(z - 0.1), half = 0.5 + 0.13 * (y - 2.6), up = y - PANEL_LOW - half, edge = up > 0 ? across - half : Math.hypot(across, up) - half;
    if (shaft && Math.abs(x) > 0.9) { if (edge < 0) { const rib = Math.sin(z * 26); return [36 + rib * 9, 35 + rib * 9, 36 + rib * 9, 0.35 + rib * 0.2]; } stitches(edge, up > 0 ? y : Math.atan2(up, across) * half); }
  } else if (kind === 'snow') { if (!shaft) stitches(z + 0.4 - (4.7 - y) * 0.35, y); }
  else if (!shaft) { stitches(CAP_Z - z + 0.12 * x * x * 0.3, Math.abs(x) + y); stitches(z + 0.4 - (4.7 - y) * 0.35, y); if (z > 0) stitches(Math.abs(x) - 1.15 - (4.7 - y) * 0.12 + (z > 5 ? 9 : 0), z); }
  else stitches(Math.abs(x) - 1.05 + (z < 0 ? 9 : 0), y);
  if (!stage) return [...color, relief];
  const mottle = 0.5 * noise(x * 2.3 + 3, y * 2.3, z * 2.3) + 0.3 * noise(x * 6, y * 6 + 7, z * 6) + 0.2 * noise(x * 15, y * 15, z * 15 + 2);
  // Walking folds the leather just behind the toe cap and round the ankle
  let valley = 0, crest = 0, fine = 0;
  if (shaft) {
    const wave = y * 2.4 + 3.2 * noise(x * 0.7 + foot * 9, y * 0.9, z * 0.7) + 0.25 * z, fold = Math.abs(Math.sin(wave)), bent = (1 - smooth(6.2, 8, y)) * smooth(0.25, 0.7, noise(x * 0.9, y * 1.4 + foot * 5, z * 0.9));
    valley = Math.pow(1 - fold, 4) * bent; crest = smooth(0.5, 0.95, fold) * bent * 0.6;
  } else if (z > 2 && y > 1.2) {
    // Loafers fold just in front of the strap rather than behind a toe cap
    const zc = kind === 'loafer' ? z - 0.95 : z, bent = onStrap ? 0 : (1 - smooth(CAP_Z - 0.3, CAP_Z - 0.05, zc)) * smooth(1.2, 1.7, y), c = creaseAt(x, y, zc, foot);
    valley = c.valley * bent; crest = c.crest * bent;
    // Hairline crackle where the leather flexes most
    const flex = smooth(4.2, 5.2, z) * bent, crackle = Math.abs(noise(x * 2.2 + foot * 7, y * 2.2, z * 6.5) - 0.5);
    fine = (1 - smooth(0, 0.035, crackle)) * flex * smooth(0.4, 0.7, noise(x * 1.1, y + foot * 4, z * 1.1)) * 0.5;
  }
  color = mix(color, [142, 78, 41], 0.3 + 0.45 * mottle); // the reddish dye mellows to a warm honey brown
  color = mix(color, [172, 105, 60], crest * 0.5); color = mix(color, [30, 11, 6], valley * 0.95 + fine * 0.35); relief += crest * 0.25 - valley * 0.6 - fine * 0.15;
  const toe = shaft ? 0 : smooth(6.7, 8.2, z), heel = shaft ? 0 : 1 - smooth(-2.4, -0.9, z), base = shaft ? 0 : 1 - smooth(1.1, 1.9, y);
  color = mix(color, [52, 23, 13], base * 0.65); // dirt and polish settle above the sole
  color = mix(color, [176, 112, 66], (toe * (1 - base * 0.6) + heel * 0.6) * 0.5 * smooth(0.25, 0.7, mottle));
  if (stage > 1) {
    // Years of knocks: toe and heel rubbed pale, long thin scratches, and dark patches where oil soaked in
    const bare = (toe * 0.95 + heel * 0.7 + crest * 0.35) * smooth(0.3, 0.8, mottle), scratch = smooth(0.8, 0.9, noise(x * 1.2 + z * 0.8, y * 13 + z * 2, z * 0.9 - x)) * (0.35 + toe);
    color = mix(color, [92, 47, 25], 0.28); color = mix(color, [200, 146, 97], bare * 0.7); color = mix(color, [205, 156, 108], scratch * 0.6);
    color = mix(color, [48, 22, 13], smooth(0.55, 0.85, noise(x * 0.8 + 20, y * 0.8, z * 0.8)) * 0.4 * (1 - toe)); relief -= scratch * 0.25;
  }
  return [...color, clamp(relief)];
};
const leatherSheet = (h: number, at: (v: number) => (a: number) => number[], shaft: boolean, foot: number, kind: LeatherShoeId) => {
  const size = { w: 640, h, low: 0, high: 1 }, DOT = DETAIL.shrink > 1 ? 2 : 1; // a sheet that will be shrunk is worked out in dots two wide and two tall, four times quicker
  // Every dot is worked out one by one, which is slow, so rows can be done a few at a time ahead of being needed.
  const stages = [0, 1, 2].map(stage => {
    let color: ImageData | null = null, bump: ImageData | null = null, j = 0;
    const rows = (until: number) => {
      color ??= new ImageData(size.w, h); bump ??= new ImageData(size.w, h);
      for (; j < h && performance.now() < until; j += DOT) for (let i = 0, row = at(1 - j / h); i < size.w; i += DOT) {
        const [x, y, z] = row((i / size.w) * TURN), [r, g, b, k] = leatherAt(x, y, z, shaft, stage, foot, kind);
        for (let down = 0; down < DOT; down++) for (let along = 0; along < DOT; along++) {
          const p = ((j + down) * size.w + i + along) * 4;
          color.data[p] = r; color.data[p + 1] = g; color.data[p + 2] = b; bump.data[p] = bump.data[p + 1] = bump.data[p + 2] = k * 255; color.data[p + 3] = bump.data[p + 3] = 255;
        }
      }
      return j === h;
    };
    return { rows, paint: (art: Art) => { rows(Infinity); art.c.putImageData(color!, 0, 0); art.k.putImageData(bump!, 0, 0); color = bump = null; j = 0; } };
  });
  const painted = paintedSheet(size, stages.map(q => q.paint), 0.1, 0.46, 0.34, false, REF.boot, true); painted.inParts((stage, until) => stages[stage]?.rows(until) ?? true); return painted;
};
export const upperRing = (v: number): ShoeRing => { const y = lerp(UPPER_LOW, UPPER_HIGH, v); return [y, ...[1, 2, 3].map(k => along(UPPER_RINGS.map(r => [r[0], r[k]]), y)) as [number, number, number]]; };
export const shoePoint = ([y, cz, rx, rz]: ShoeRing, a: number) => { const sn = Math.sin(a), heel = 1 - 0.16 * smooth(0, 1, -sn); return { x: Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.8) * rx * heel, y, z: cz + sn * rz }; };
export const BOOTS: BootId[] = ['boot', 'chelsea', 'snow'];
const perBoot = <T,>(make: (kind: BootId) => T) => Object.fromEntries(BOOTS.map(k => [k, make(k)])) as Record<BootId, T>;
/** The loafer is the boot's upper cut away along a low, curved top edge, and sat closer to the ground. Finds the point a fraction v of the way up, at angle a. */
export const loaferPoint = (v: number, a: number) => {
  const front = Math.sin(a), edge = 2.45 + 1.1 * smooth(0.45, 0.92, front) + 0.6 * smooth(0.4, 1, -front), y = lerp(UPPER_LOW, edge, v), DROP = 0.33;
  const p = shoePoint(upperRing((y - UPPER_LOW) / (UPPER_HIGH - UPPER_LOW)), a); return { ...p, y: p.y - DROP * (1 - smooth(UPPER_LOW, 2.6, y)) };
};
export const loaferLeather = [0, 1].map(foot => leatherSheet(256, v => a => { const p = loaferPoint(v, a); return [p.x, p.y, p.z]; }, false, foot, 'loafer'));
const bootUppers = perBoot(kind => [0, 1].map(foot => leatherSheet(256, v => { const at = upperRing(v); return a => { const p = shoePoint(at, a); return [p.x, p.y, p.z]; }; }, false, foot, kind)));
export const upperLeather: Record<LeatherShoeId, typeof loaferLeather> = { ...bootUppers, loafer: loaferLeather };
export const SHAFT_LOW = 3.8, SHAFT_HIGH = 8.6;
export const shaftLeather = perBoot(kind => leatherSheet(128, v => { const y = lerp(SHAFT_LOW, SHAFT_HIGH, v), r = along(BOOT_SHAFT, y); return a => [Math.cos(a) * r, y, Math.sin(a) * r]; }, true, 0, kind));
export const shoeTube = (rings: ShoeRing[]) => tube(rings.length - 1, 56, (i, a) => { const p = shoePoint(rings[i], a); return { ...p, y: p.y - ANKLE_Y }; });
export const shafts = [0, 1].map(() => skin(new THREE.BufferGeometry(), shaftLeather.boot.mat));
/** How high each boot reaches up the leg, in inches. */
export const SHAFT_TOP: Record<BootId, number> = { boot: 8.6, chelsea: 7.4, snow: 6.4 };
