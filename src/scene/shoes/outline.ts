// The outlines of the shoes, which the pants need to fall over them.
import { along } from '../../shared/math.ts';
import { type ShoeId } from '../../wardrobe/types.ts';
import { isBoot } from '../../wardrobe/fit.ts';
import { type ShoeHull } from '../cloth/solver.ts';

/** Boot shaft: [height, radius]. It follows the shin, while the rest of the boot follows the foot. */
export const BOOT_SHAFT = [[3.8, 2.05], [5.5, 2.15], [8.2, 2.4], [8.6, 2.3]];
export type ShoeRing = [y: number, z: number, halfWidth: number, halfLength: number];
export const UPPER_RINGS: ShoeRing[] = [[1.05, 2.9, 2.12, 5.55], [1.5, 2.88, 2.22, 5.55], [2, 2.75, 2.22, 5.4], [2.45, 2.5, 2.16, 5.08], [2.8, 2.15, 2.05, 4.65], [3.15, 1.7, 1.95, 4.12], [3.5, 1.2, 1.85, 3.6], [3.85, 0.75, 1.79, 3.02], [4.2, 0.35, 1.75, 2.5], [4.7, 0.1, 1.7, 2.1]];
/** Height of the top of the shoe, moving forward from the ankle to the toe. */
/** Outer rings of each shoe as the cloth meets it, measured the same way as the shoes themselves. */
export const RUNNER_UPPER: [number, number, number, number][] = [[1.4, 2.9, 2.2, 5.6], [1.9, 2.8, 2.26, 5.5], [2.4, 2.5, 2.2, 5.1], [2.9, 1.95, 2.08, 4.45], [3.4, 1.2, 1.96, 3.6], [3.9, 0.5, 1.84, 2.8], [4.4, 0.05, 1.74, 2.25], [5, -0.1, 1.72, 2.05]];
const hulls: Partial<Record<ShoeId, ShoeHull>> = {};
export const shoeHull = (shoe: ShoeId): ShoeHull => {
  const known = hulls[shoe]; if (known) return known;
  const CLOTH = 0.16, LACES = 0.3, STEP = 0.15, ACROSS = 20, DEEP = 88, BACK = -3.4, [w, l] = isBoot(shoe) && shoe !== 'chelsea' ? [2.42, 5.92] : [2.27, 5.7];
  const upper: ShoeRing[] = shoe === 'runner' ? [[0, 2.92, 2.5, 5.92], [1.75, 2.92, 2.5, 5.92], ...RUNNER_UPPER.slice(1)] : shoe === 'sneaker' ? [[0, 2.9, 2.25, 5.75], [1.15, 2.9, 2.25, 5.75], [1.3, 2.9, 2.1, 5.5], [1.8, 2.75, 2.12, 5.35], [2.4, 2.3, 2, 4.8], [2.9, 1.5, 1.85, 3.9], [3.5, 0.6, 1.75, 2.9], [4.2, 0, 1.75, 2.25], [4.8, -0.15, 1.8, 2.1]] : [[0, 2.92, w, l], [1.08, 2.92, w, l], ...UPPER_RINGS.slice(1)];
  const rings = upper.map(([y, z, rx, rz]) => [y, z, rx + CLOTH, rz + CLOTH]), at = (k: number, y: number) => along(rings.map(q => [q[0], q[k]]), y), high = rings[rings.length - 1][0], top = new Float32Array(ACROSS * DEEP);
  for (let y = 0; y <= high; y += 0.04) { const mid = at(1, y), wide = at(2, y), long = at(3, y); for (let j = 0; j < DEEP; j++) for (let i = 0; i < ACROSS; i++) { const x = i * STEP, z = BACK + j * STEP; if ((x / wide) ** 2.5 + ((z - mid) / long) ** 2 < 1) top[j * ACROSS + i] = y + CLOTH + (shoe !== 'chelsea' && shoe !== 'loafer' && x < 1.4 && z > 2.3 && z < 5.2 ? LACES : 0); } }
  return hulls[shoe] = { rings: Float32Array.from(rings.flat()), top, step: STEP, across: ACROSS, back: BACK, high, lace: shoe === 'chelsea' || shoe === 'loafer' ? 0 : LACES, bone: 0, x: 0, firm: 0 };
};
