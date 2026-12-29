// Building blocks for every shape in the scene.
import { DETAIL, type Polygons } from '../shared/version.ts';
import { clamp } from '../shared/math.ts';
import { boneAt, root, skeleton, V } from './stage.ts';

/** Builds a tube from rows of points. Weights say which bones move each point. */
export type Weights = [string, number][];
/** True while a change of clothes is being worked out in advance: only the list of garments to build matters then, and nothing on screen changes. */
export let planning = false;
export const setPlanning = (to: typeof planning) => { planning = to; };
interface Point { x: number; y: number; z: number; w?: Weights; u?: number; v?: number }
/** Low poly: the same grid drawn with only some of its rows and columns. It starts from a few even ones, then adds whichever is furthest from where the coarse shape would put it, so folds, brims and open edges survive. */
const lowPoly = (pos: Float32Array, rows: number, cols: number, mirror: boolean, most: Polygons) => {
  const CLOSE = 0.1, stride = cols + 1, [mostRows, mostCols] = cols <= 70 ? most.limb : most.body; // stops once every point is within this many inches, or at the most rows and columns allowed
  /** How far the points of one line are from straight edges between two others. */
  const off = (line: number, from: number, to: number, count: number, at: (line: number, k: number) => number) => {
    let worst = 0;
    for (let k = 0; k <= count; k++) {
      const p = at(line, k) * 3, a = at(from, k) * 3, b = at(to, k) * 3, dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2], x = pos[p] - pos[a], y = pos[p + 1] - pos[a + 1], z = pos[p + 2] - pos[a + 2];
      const t = clamp((x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz + 1e-9)); worst = Math.max(worst, (x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2);
    }
    return Math.sqrt(worst);
  };
  const choose = (lines: number, count: number, first: number, most: number, at: (line: number, k: number) => number) => {
    const kept = [...new Set(Array.from({ length: first + 1 }, (_, i) => Math.round((i * lines) / first)))], worstIn = (from: number, to: number) => { let far = 0, line = -1; for (let i = from + 1; i < to; i++) { const d = off(i, from, to, count, at); if (d > far) { far = d; line = i; } } return { far, line }; };
    const spans = kept.slice(1).map((to, i) => ({ from: kept[i], to, ...worstIn(kept[i], to) }));
    while (spans.length < most) {
      const i = spans.reduce((best, s, k) => s.far > spans[best].far ? k : best, 0), { from, to, far, line } = spans[i]; if (far < CLOSE) break;
      spans.splice(i, 1, { from, to: line, ...worstIn(from, line) }, { from: line, to, ...worstIn(line, to) });
    }
    return [0, ...spans.map(s => s.to)];
  };
  const down = choose(rows, cols, Math.min(rows, most.even), mostRows, (line, k) => line * stride + k), round = choose(cols, rows, 8, mostCols, (line, k) => k * stride + line), idx: number[] = [];
  for (let i = 1; i < down.length; i++) for (let j = 1; j < round.length; j++) {
    const [a, b, c, d] = [[i - 1, j - 1], [i - 1, j], [i, j - 1], [i, j]].map(([r, q]) => down[r] * stride + round[q]);
    idx.push(...(mirror ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
  }
  return idx;
};
export const tube = (rows: number, cols: number, at: (i: number, a: number) => Point, mirror = false, closed = true, keepAll = false) => {
  if (planning) return new THREE.BufferGeometry();
  const stride = cols + 1, points = (rows + 1) * stride, pos = new Float32Array(points * 3), uv = new Float32Array(points * 2), si = new Uint16Array(points * 4), sw = new Float32Array(points * 4), idx = new Uint32Array(rows * cols * 6), nor = new Float32Array(points * 3);
  for (let i = 0, n = 0, t = 0; i <= rows; i++) for (let j = 0; j <= cols; j++, n++) {
    const p = at(i, ((closed ? j % cols : j) / cols) * Math.PI * 2), w = p.w;
    pos[n * 3] = mirror ? -p.x : p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z; uv[n * 2] = p.u ?? j / cols; uv[n * 2 + 1] = p.v ?? i / rows;
    if (w) for (let k = 0; k < w.length && k < 4; k++) { si[n * 4 + k] = boneAt[w[k][0]]; sw[n * 4 + k] = w[k][1]; }
    if (i < rows && j < cols) {
      const b = n + 1, c = n + stride, d = c + 1;
      idx[t] = n; idx[t + 1] = mirror ? b : c; idx[t + 2] = mirror ? c : b; idx[t + 3] = b; idx[t + 4] = mirror ? d : c; idx[t + 5] = mirror ? c : d; t += 6;
    }
  }
  // Each point faces the average way of the triangles around it
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = pos[c] - pos[b], uy = pos[c + 1] - pos[b + 1], uz = pos[c + 2] - pos[b + 2], vx = pos[a] - pos[b], vy = pos[a + 1] - pos[b + 1], vz = pos[a + 2] - pos[b + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    nor[a] += x; nor[a + 1] += y; nor[a + 2] += z; nor[b] += x; nor[b + 1] += y; nor[b + 2] += z; nor[c] += x; nor[c + 1] += y; nor[c + 2] += z;
  }
  for (let q = 0; q < nor.length; q += 3) { const l = Math.sqrt(nor[q] ** 2 + nor[q + 1] ** 2 + nor[q + 2] ** 2) || 1; nor[q] /= l; nor[q + 1] /= l; nor[q + 2] /= l; }
  const g = new THREE.BufferGeometry(), give = (name: string, values: Float32Array | Uint16Array, size: number) => g.setAttribute(name, new THREE.BufferAttribute(values, size));
  give('position', pos, 3); give('uv', uv, 2); give('color', new Float32Array(points * 3).fill(1), 3); give('skinIndex', si, 4); give('skinWeight', sw, 4); give('normal', nor, 3); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const THIN = 12; // cords and fringe have few sides already, and several strands share one grid
  if (DETAIL.polygons && cols > THIN && !keepAll) { g.userData.solved = idx; g.setIndex(lowPoly(pos, rows, cols, mirror, DETAIL.polygons)); } // wrinkles are still worked out on the full grid
  // The first and last column are the same line of points: share one normal so no seam shows.
  const n = g.getAttribute('normal') as InstanceType<typeof THREE.BufferAttribute>;
  if (closed) for (let i = 0; i <= rows; i++) {
    const a = i * (cols + 1), b = a + cols, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
};
export type Mat = InstanceType<typeof THREE.MeshStandardMaterial>;
export const mat = (color: string, roughness = 0.8): Mat => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
export const skin = (g: InstanceType<typeof THREE.BufferGeometry>, m: InstanceType<typeof THREE.Material>) => {
  const mesh = new THREE.SkinnedMesh(g, m);
  mesh.bind(skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh); return mesh;
};

export const swap = (m: InstanceType<typeof THREE.Mesh>, g: InstanceType<typeof THREE.BufferGeometry>) => { if (planning) return; m.geometry.dispose(); m.geometry = g; };
export const solid = new Map<InstanceType<typeof THREE.Mesh>, InstanceType<typeof THREE.Material>>();
