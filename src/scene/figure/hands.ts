// Hands: one smooth skin, or squared off on the PS2 page.
import { DETAIL, PS2 } from '../../shared/version.ts';
import { clamp, lerp, smooth } from '../../shared/math.ts';
import { B, V, type Vec } from '../stage.ts';
import { skinMat, WRIST_BALL } from './body.ts';

/** Four-sided bars run through lists of points [x, y, z, width, thickness], joined into one shape. `across` is the way each bar is wide. */
const bars = (list: { points: number[][]; across: Vec }[]) => {
  const pos: number[] = [], idx: number[] = [];
  for (const { points, across } of list) {
    const first = pos.length / 3, at = (i: number) => V(points[i][0], points[i][1], points[i][2]), last = points.length - 1;
    points.forEach(([, , , wide, thick], i) => {
      const way = at(Math.min(last, i + 1)).sub(at(Math.max(0, i - 1))).normalize(), side = across.clone().addScaledVector(way, -across.dot(way)).normalize(), out = way.cross(side);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(...at(i).addScaledVector(side, (u * wide) / 2).addScaledVector(out, (v * thick) / 2).toArray());
      if (i < last) for (let k = 0; k < 4; k++) { const p = first + i * 4 + k, q = first + i * 4 + ((k + 1) % 4); idx.push(p, q, p + 4, q, q + 4, p + 4); }
    });
    const end = first + last * 4; idx.push(first, first + 2, first + 1, first, first + 3, first + 2, end, end + 1, end + 2, end, end + 2, end + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
/** One continuous skin over a set of bones. Each bone is a run of points [x, y, z, radius]. Bones in the same group melt together by `melt` inches, and each group melts into the ones before it by `join`. */
type BoneGroup = { bones: number[][][]; melt: number; join: number };
const oneSkin = (rough: BoneGroup[]) => {
  // Rounds off the corners between a bone's points, so no bands show in the skin
  const PIECES = 7, rounded = (bone: number[][]) => { if (bone.length < 2) return bone; const curve = new THREE.CatmullRomCurve3(bone.map(([x, y, z]) => V(x, y, z))), last = bone.length - 1; return Array.from({ length: PIECES + 1 }, (_, i) => { const t = i / PIECES, k = Math.min(last - 1, Math.floor(t * last)); return [...curve.getPoint(t).toArray(), lerp(bone[k][3], bone[k + 1][3], smooth(0, 1, t * last - k))]; }); };
  /** A bone, and a ball that holds all of it, to tell quickly that the bone is too far away to matter. */
  const held = (bone: number[][]) => { const mid = [0, 1, 2].map(k => bone.reduce((sum, q) => sum + q[k], 0) / bone.length); return { bone, mid, reach: Math.max(...bone.map(q => Math.hypot(q[0] - mid[0], q[1] - mid[1], q[2] - mid[2]) + q[3])) }; };
  const groups = rough.map(g => ({ ...g, bones: g.bones.map(b => held(rounded(b))) }));
  const CELL = DETAIL.hand, ROOM = 0.25, melted = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - (h * h * k) / 4; };
  const toBone = (x: number, y: number, z: number, bone: number[][]) => {
    let near = Infinity;
    for (let i = 0; i < bone.length; i++) {
      const a = bone[i], b = bone[Math.min(i + 1, bone.length - 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1));
      const ex = x - a[0] - dx * t, ey = y - a[1] - dy * t, ez = z - a[2] - dz * t; near = Math.min(near, Math.sqrt(ex * ex + ey * ey + ez * ez) - lerp(a[3], b[3], t));
    }
    return near;
  };
  /** How far a point is outside the skin, or inside it when negative. */
  const depth = (x: number, y: number, z: number) => groups.reduce((all, { bones, melt, join }) => melted(all, bones.reduce((d, { bone, mid: [a, b, c], reach }) => Math.sqrt((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) - reach - d >= melt ? d : melted(d, toBone(x, y, z, bone), melt), 1e3), join), 1e3);
  const every = groups.flatMap(g => g.bones.flatMap(b => b.bone)), low = [0, 1, 2].map(k => Math.min(...every.map(q => q[k] - q[3])) - ROOM), size = [0, 1, 2].map(k => Math.ceil((Math.max(...every.map(q => q[k] + q[3])) + ROOM - low[k]) / CELL) + 1), step = [1, size[0], size[0] * size[1]];
  const grid = new Float32Array(size[0] * size[1] * size[2]), SURE = 0.8;
  // Far from the skin, a point tells us about its neighbours too, so those can be skipped
  for (let z = 0; z < size[2]; z++) for (let y = 0; y < size[1]; y++) for (let x = 0; x < size[0]; ) { const d = depth(low[0] + x * CELL, low[1] + y * CELL, low[2] + z * CELL), same = 1 + Math.floor((Math.abs(d) * SURE) / CELL); for (let k = 0; k < same && x < size[0]; k++, x++) grid[x + y * step[1] + z * step[2]] = d; }
  // One point in every little cube the skin passes through, moved exactly onto the skin, then a square across every cube edge it cuts
  const pos: number[] = [], normal: number[] = [], idx: number[] = [], pointIn = new Int32Array(grid.length).fill(-1), TINY = 0.01;
  const slope = (q: number[]) => { const d = [0, 1, 2].map(k => { const a = [...q], b = [...q]; a[k] += TINY; b[k] -= TINY; return depth(a[0], a[1], a[2]) - depth(b[0], b[1], b[2]); }), long = Math.hypot(...d) || 1; return d.map(v => v / long); };
  for (let z = 0; z < size[2] - 1; z++) for (let y = 0; y < size[1] - 1; y++) for (let x = 0; x < size[0] - 1; x++) {
    const at = x + y * step[1] + z * step[2], sum = [0, 0, 0]; let cuts = 0;
    for (let corner = 0; corner < 8; corner++) for (let k = 0; k < 3; k++) {
      if (corner & (1 << k)) continue; const from = at + (corner & 1) + ((corner >> 1) & 1) * step[1] + (corner >> 2) * step[2], a = grid[from], b = grid[from + step[k]]; if (a < 0 === b < 0) continue;
      cuts++; for (let m = 0; m < 3; m++) sum[m] += ((corner >> m) & 1) + (m === k ? a / (a - b) : 0);
    }
    if (!cuts) continue;
    const q = [x, y, z].map((v, k) => low[k] + (v + sum[k] / cuts) * CELL), off = depth(q[0], q[1], q[2]), n = slope(q); pointIn[at] = pos.length / 3; pos.push(...q.map((v, k) => v - n[k] * off)); normal.push(...n);
  }
  for (let i = 0; i < grid.length; i++) for (let k = 0; k < 3; k++) {
    const next = i + step[k]; if (next >= grid.length || grid[i] < 0 === grid[next] < 0) continue;
    const u = step[(k + 1) % 3], v = step[(k + 2) % 3], [a, b, c, d] = [i, i - u, i - u - v, i - v].map(cell => pointIn[cell]); if (grid[i] < 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(idx); return g;
};
/** The ordinary page's left hand, open and closed, laid out like the ones below. Each ends in a ball that sits just over the end of the arm, so the two look like one piece. */
const softHands = (size: number) => {
  const KNUCKLES = [0.8, 0.27, -0.27, -0.78], LONG = [1.75, 1.95, 1.8, 1.4], JUST_OVER = 1.004, wrist = [[0, 0, 0, (WRIST_BALL * JUST_OVER) / size]], thickness = (i: number) => (i === 3 ? 0.27 : 0.31);
  const relaxed = oneSkin([
    { bones: KNUCKLES.map(z => [[0, -0.8, z * 0.45, 0.46], [0.05, -1.25, z * 0.85, 0.47], [0, -1.9, z * 1.04, 0.38]]), melt: 0.5, join: 1 },
    { bones: KNUCKLES.map((z, i) => [[0, -1.8, z * 1.08, thickness(i)], [-0.08, -1.95 - LONG[i] * 0.45, z * 1.17, thickness(i)], [-0.36, -1.95 - LONG[i] * 0.88, z * 1.16, thickness(i) * 0.8]]), melt: 0.1, join: 0.4 },
    { bones: [[[-0.08, -0.9, 0.62, 0.44], [-0.26, -1.35, 1.25, 0.37], [-0.42, -1.85, 1.6, 0.32], [-0.52, -2.4, 1.68, 0.25]]], melt: 0.1, join: 0.7 },
    { bones: [wrist], melt: 0.1, join: 0.6 },
  ]);
  const fist = oneSkin([
    { bones: [...KNUCKLES.map(z => [[0, -0.8, z * 0.5, 0.5], [0.1, -1.25, z * 0.95, 0.5], [0.14, -1.8, z * 1.05, 0.46]]), [[-0.4, -0.95, 0.4, 0.4], [-0.5, -1.5, 0.4, 0.55]], [[-0.4, -0.95, -0.4, 0.4], [-0.5, -1.5, -0.4, 0.55]]], melt: 0.5, join: 1 },
    // Out from the knuckles, down over the front, and back into the palm
    { bones: KNUCKLES.map((z, i) => [[0.2, -1.85, z * 1.08, 0.38], [-0.8, -2.08, z * 1.1, thickness(i) + 0.05], [-1.25, -1.5, z * 1.06, thickness(i) + 0.03], [-0.95, -0.8, z, thickness(i)]]), melt: 0.1, join: 0.3 },
    { bones: [[[-0.15, -0.85, 0.65, 0.42], [-0.9, -0.95, 1.2, 0.36], [-1.5, -1.4, 0.8, 0.31], [-1.65, -1.55, 0.1, 0.26]]], melt: 0.1, join: 0.35 },
    { bones: [wrist], melt: 0.1, join: 0.6 },
  ]);
  return [relaxed, fist];
};
/** The same shape for the other hand. */
const mirrored = (g: InstanceType<typeof THREE.BufferGeometry>) => { const o = g.clone(), index = o.index!.array as Uint16Array; for (const k of ['position', 'normal']) { const a = o.attributes[k] as InstanceType<typeof THREE.BufferAttribute>; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); } for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; return o; };
/** Hands, open and closed: one smooth skin on the ordinary page, and squared off on the PS2 page. In inches from the wrist, fingers pointing down, thumb forward. The palm faces his body, which is towards -x on his left hand and is flipped for his right. */
const HAND_SIZE = PS2 ? 1.18 : 1.08, softLeft = PS2 ? [] : softHands(HAND_SIZE);
const blockyHands = (s: number) => {
  const wideZ = V(0, 0, 1), flip = (points: number[][]) => points.map(([x, ...rest]) => [x * s, ...rest]);
  // Each finger: how far forward it sits, and its length
  const FINGERS = [[0.84, 1.75], [0.28, 1.95], [-0.28, 1.8], [-0.82, 1.4]], WIDE = 0.52;
  const relaxed = bars([
    { points: flip([[0, 0.1, 0, 1.45, 1.15], [0, -0.3, 0, 1.45, 1.1], [0.05, -0.9, 0.05, 2.1, 1], [0, -1.95, 0, 2.2, 0.75]]), across: wideZ },
    ...FINGERS.map(([z, long]) => ({ points: flip([[0, -1.8, z, WIDE, 0.62], [-0.08, -1.95 - long * 0.45, z * 1.02, WIDE, 0.56], [-0.42, -1.95 - long * 0.95, z * 0.96, WIDE * 0.7, 0.36]]), across: wideZ })),
    { points: flip([[-0.05, -0.45, 0.75, 0.8, 0.75], [-0.3, -1.35, 1.4, 0.62, 0.58], [-0.5, -2.35, 1.5, 0.4, 0.38]]), across: V(1, 0, 0) },
  ]).scale(1.12, 1, 1.12);
  const fist = bars([
    { points: flip([[0, 0.1, 0, 1.45, 1.2], [0, -0.3, 0, 1.5, 1.25], [0.12, -0.8, 0, 2.15, 1.15], [0.12, -1.95, 0, 2.35, 1.05]]), across: wideZ },
    // Out from the knuckles, down over the front, and back into the palm
    ...FINGERS.map(([z]) => ({ points: flip([[0.3, -1.85, z * 1.05, WIDE * 1.08, 0.75], [-0.85, -2.1, z * 1.05, WIDE * 1.08, 0.75], [-1.3, -1.45, z, WIDE * 1.04, 0.68], [-0.95, -0.75, z * 0.95, WIDE, 0.55]]), across: wideZ })),
    { points: flip([[-0.1, -0.35, 0.85, 0.85, 0.8], [-0.95, -0.85, 1.3, 0.68, 0.62], [-1.6, -1.45, 0.75, 0.6, 0.5], [-1.72, -1.6, 0.05, 0.45, 0.36]]), across: V(0, 1, 0.3) },
  ]);
  return [relaxed, fist];
};
const makeHand = (n: number) => {
  const s = n ? -1 : 1, TURNED_IN = 0.6, [relaxed, fist] = PS2 ? blockyHands(s) : n ? softLeft.map(mirrored) : softLeft.map(g => g.clone()); relaxed.rotateY(-s * TURNED_IN); // hanging hands turn in, showing some of the back
  return [relaxed, fist].map(g => { const o = new THREE.Mesh(g, skinMat); o.scale.setScalar(HAND_SIZE); o.castShadow = true; o.receiveShadow = !PS2; // lit like the arm it joins
    B['hand' + n].add(o); return o; });
};
export const hands = [0, 1].map(makeHand);
