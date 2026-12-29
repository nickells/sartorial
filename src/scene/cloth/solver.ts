// Live wrinkle solver. It runs in a background worker, which gets this code as text, so nothing here may use an import.
// Each garment is a grid of points that follows the skeleton as a smooth guide. On top of that, every point tries to
// keep its original distance to its neighbours, so when a bent elbow or hip squeezes the guide, the cloth has to
// buckle into folds. (Known as "wrinkle meshes": Mueller and Chentanez, 2010.)
/** Small rigid pieces, such as buttons, that ride on the cloth. */
export interface Trim { corner: Uint32Array; within: Float32Array; local: Float32Array; facing: Float32Array }
export interface ClothJob {
  rows: number; cols: number; closed: boolean; tris: Uint32Array;
  guide: Float32Array; guideN: Float32Array; memory: Float32Array; boneOf: Uint8Array; weightOf: Float32Array;
  /** How far each point may leave the guide: at all, towards the body, and away from it. */
  reach: Float32Array; inward: Float32Array; outward: Float32Array;
  fold: number; recall: number; shade: number; trim: Trim | null;
  /** The shoe this garment has to stay outside of, for pants. */
  shoe?: ShoeHull;
}
export type ToCloth = { type: 'load'; version: number; jobs: ClothJob[] } | { type: 'step'; version: number; bones: Float32Array; dt: number; passes: number; /** Leave out every fold and show the smooth shape. */ plain: boolean; spare: Float32Array[] };
export interface FromCloth { version: number; out: Float32Array[]; ms: number }

/** Outline of a shoe: rings of [height, centre, half width, half length] from the floor up, and a grid with the height of its top surface. */
export interface ShoeHull { rings: Float32Array; top: Float32Array; step: number; across: number; back: number; high: number; /** How far the laces stand out. */ lace: number; bone: number; x: number; /** Height above the hem where the hem's own shift starts to fade. */ firm: number }
/** If a point is inside the shoe, puts the shortest sensible way out into `out`: up over the top, or out past a side or the heel. x is measured from the middle of the shoe. Also sent to the background worker, so it must not use anything defined outside itself. */
export const shoePush = (h: ShoeHull, x: number, y: number, z: number, out: number[], hem = false) => {
  out[0] = out[1] = out[2] = 0;
  if (y >= h.high || y < -1) return false;
  const { rings } = h, low = Math.max(y, 0), ax = Math.abs(x); let k = 0; while (k < rings.length - 8 && rings[k + 4] < low) k += 4;
  const t = Math.min(1, Math.max(0, (low - rings[k]) / (rings[k + 4] - rings[k]))), mix = (i: number) => rings[k + i] + (rings[k + 4 + i] - rings[k + i]) * t, mid = mix(1), wide = mix(2), LACE_HALF = 1.6, LACE_LOW = 2.9, long = mix(3) + (z > mid && y > LACE_LOW ? h.lace * Math.min(1, Math.max(0, (LACE_HALF - ax) / 0.3)) : 0), along = (z - mid) / long;
  if (ax >= wide || Math.abs(along) >= 1) return false;
  const side = wide * (1 - along * along) ** 0.4 - ax; if (side <= 0) return false;
  const half = long * Math.sqrt(1 - (ax / wide) ** 2.5), heel = z - (mid - half);
  // Going out over the toe is only sensible high up, on the slope of the tongue.
  const FAR = 4, toe = mid + half - z, slope = Math.min(1, Math.max(0, (y - 2.2) / 1.2)), toeCost = toe * (FAR + (1 - FAR) * slope);
  const i = Math.min(h.across - 1, Math.round(ax / h.step)), j = Math.max(0, Math.round((z - h.back) / h.step)), up = Math.max(0, (h.top[j * h.across + i] ?? 0) - y);
  // The front of a hem always goes up and over, so neighbouring strips never part ways.
  const HEM_FRONT = 0.8; if (hem && z > HEM_FRONT) { out[1] = up; return true; }
  const least = Math.min(side, heel, toeCost, up);
  if (least === up) out[1] = up; else if (least === side) out[0] = x < 0 ? -side : side; else out[2] = least === heel ? -heel : toe;
  return true;
};

/** Turns separate pushes along a hem into one smooth arch that falls away gently from its highest point. `at` holds the hem's own points. */
export const hemArch = (shift: Float32Array, at: ArrayLike<number>, cols: number) => {
  const FALL = 0.75, SMOOTHING = 4;
  for (const way of [1, -1]) for (let n = 0; n < cols * 2; n++) {
    const j = (((way * n) % cols) + cols) % cols, k = (j - way + cols) % cols, a = j * 3, b = k * 3;
    shift[a + 1] = Math.max(shift[a + 1], shift[b + 1] - FALL * Math.hypot(at[a] - at[b], at[a + 2] - at[b + 2]));
  }
  for (let n = 0; n < SMOOTHING; n++) { const was = shift.slice(); for (let j = 0; j < cols; j++) for (let k = 0; k < 3; k++) shift[j * 3 + k] = (was[((j + cols - 1) % cols) * 3 + k] + 2 * was[j * 3 + k] + was[((j + 1) % cols) * 3 + k]) / 4; }
};

/** Runs inside a background worker, so it must not use anything defined outside itself, apart from shoePush and hemArch, which are sent along with it. */
export const clothWorker = (send: (m: FromCloth, move: ArrayBuffer[]) => void) => {
  interface Links { ends: Uint32Array; nums: Float32Array }
  interface Cloth extends ClothJob { points: number; near: Links; far: Links; offset: Float32Array; none: Float32Array; p: Float32Array; b: Float32Array; bn: Float32Array; main: Uint8Array }
  let cloths: Cloth[] = [], version = -1;

  const prepare = (job: ClothJob): Cloth => {
    const { rows, cols, closed, reach, guide, memory, weightOf, boneOf } = job, stride = cols + 1, points = (rows + 1) * stride;
    const set = guide.map((v, i) => v + memory[i]), main = new Uint8Array(points);
    for (let i = 0; i < points; i++) { let best = 0; for (let k = 1; k < 4; k++) if (weightOf[i * 4 + k] > weightOf[i * 4 + best]) best = k; main[i] = boneOf[i * 4 + best]; }
    const pack = () => ({ ends: [] as number[], nums: [] as number[] }), near = pack(), far = pack();
    const last = closed ? cols - 1 : cols;
    const link = (to: typeof near, i: number, j: number, i2: number, j2: number, pull: number, push: number) => {
      if (i2 < 0) return;
      if (closed) j2 = (j2 + cols) % cols; else if (j2 < 0 || j2 > cols) return;
      const u = i * stride + j, v = i2 * stride + j2, mu = reach[u] ? 1 : 0, mv = reach[v] ? 1 : 0;
      if (!mu && !mv) return;
      to.ends.push(u * 3, v * 3);
      to.nums.push(Math.hypot(set[u * 3] - set[v * 3], set[u * 3 + 1] - set[v * 3 + 1], set[u * 3 + 2] - set[v * 3 + 2]), pull, push, mu / (mu + mv), mv / (mu + mv));
    };
    for (let i = rows; i >= 0; i--) for (let j = 0; j <= last; j++) {
      // Neighbours up and across stop stretching; diagonals stop shearing; every-other-point links resist folding.
      link(near, i, j, i - 1, j, 0.9, 0.75); link(near, i, j, i, j + 1, 0.9, 0.6);
      link(far, i, j, i - 1, j + 1, 0.6, 0.3); link(far, i, j, i - 1, j - 1, 0.6, 0.3);
      link(far, i, j, i - 2, j, job.fold, job.fold); link(far, i, j, i, j + 2, job.fold, job.fold);
    }
    const done = (l: typeof near): Links => ({ ends: Uint32Array.from(l.ends), nums: Float32Array.from(l.nums) });
    return { ...job, points, near: done(near), far: done(far), offset: memory.slice(), none: new Float32Array(points * 3), p: new Float32Array(points * 3), b: new Float32Array(points * 3), bn: new Float32Array(points * 3), main };
  };

  const solve = (p: Float32Array, { ends, nums }: Links) => {
    for (let e = 0, k = 0; e < ends.length; e += 2, k += 5) {
      const a = ends[e], c = ends[e + 1], dx = p[c] - p[a], dy = p[c + 1] - p[a + 1], dz = p[c + 2] - p[a + 2];
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6, gap = len - nums[k], s = ((gap > 0 ? nums[k + 1] : nums[k + 2]) * gap) / len;
      const sa = s * nums[k + 3], sc = s * nums[k + 4];
      p[a] += dx * sa; p[a + 1] += dy * sa; p[a + 2] += dz * sa;
      p[c] -= dx * sc; p[c + 1] -= dy * sc; p[c + 2] -= dz * sc;
    }
  };

  /** Moves points out of the shoe, wherever the foot has gone. Works in the shoe's own space. */
  const push = [0, 0, 0];
  const outOfShoe = (h: ShoeHull, bones: Float32Array, p: Float32Array, q: number, hem = false) => {
    const o = h.bone * 16, X = p[q] - bones[o + 12], Y = p[q + 1] - bones[o + 13], Z = p[q + 2] - bones[o + 14];
    const y = bones[o + 4] * X + bones[o + 5] * Y + bones[o + 6] * Z; if (y >= h.high) return false;
    if (!shoePush(h, bones[o] * X + bones[o + 1] * Y + bones[o + 2] * Z - h.x, y, bones[o + 8] * X + bones[o + 9] * Y + bones[o + 10] * Z, push, hem)) return false;
    const [a, b, c] = push; for (let k = 0; k < 3; k++) push[k] = bones[o + k] * a + bones[o + 4 + k] * b + bones[o + 8 + k] * c;
    return true;
  };
  /** The dip in the hem: where the edge would cut into the shoe, that whole strip of cloth rides up over it or out around it. */
  const dip = (c: Cloth, h: ShoeHull, bones: Float32Array) => {
    const stride = c.cols + 1, { b, p, guide } = c, shift = new Float32Array(stride * 3); let any = false;
    for (let j = 0; j < c.cols; j++) if (outOfShoe(h, bones, b, j * 3, true)) { any = true; for (let k = 0; k < 3; k++) shift[j * 3 + k] = push[k]; }
    if (!any) return;
    hemArch(shift, b, c.cols);
    for (let k = 0; k < 3; k++) shift[c.cols * 3 + k] = shift[k];
    for (let j = 0; j < stride; j++) {
      const sx = shift[j * 3], sy = shift[j * 3 + 1], sz = shift[j * 3 + 2], size = Math.sqrt(sx * sx + sy * sy + sz * sz); if (size < 1e-4) continue;
      const fade = Math.max(4, size * 3), EASE_OUT = 12, base = guide[j * 3 + 1] + h.firm;
      for (let i = 0; i <= c.rows; i++) {
        const q = (i * stride + j) * 3, above = Math.max(0, guide[q + 1] - base); if (above >= EASE_OUT && above >= fade) break;
        // The lift bunches up near the shoe; a push out to the side or back eases away up the calf, so it leaves no shelf.
        const t = Math.min(1, above / fade), u = Math.min(1, above / EASE_OUT), w = 1 - t * t * (3 - 2 * t), o = 1 - u * u * (3 - 2 * u);
        b[q] += sx * o; b[q + 1] += sy * w; b[q + 2] += sz * o; p[q] += sx * o; p[q + 1] += sy * w; p[q + 2] += sz * o;
      }
    }
  };

  /** Output layout: positions, normals and shading for every point, then positions and normals for the trim. */
  const advance = (c: Cloth, bones: Float32Array, dt: number, passes: number, plain: boolean, out: Float32Array) => {
    const memory = plain ? c.none : c.memory;
    const { points, guide, guideN, offset, p, b, bn, boneOf, weightOf, main, reach, inward, outward, tris } = c;
    const back = passes ? Math.min(1, c.recall * dt) : 1;
    for (let i = 0; i < points; i++) {
      const q = i * 3, x = guide[q], y = guide[q + 1], z = guide[q + 2], nx = guideN[q], ny = guideN[q + 1], nz = guideN[q + 2];
      let X = 0, Y = 0, Z = 0, NX = 0, NY = 0, NZ = 0;
      for (let k = 0; k < 4; k++) {
        const w = weightOf[i * 4 + k]; if (!w) continue;
        const o = boneOf[i * 4 + k] * 16;
        X += w * (bones[o] * x + bones[o + 4] * y + bones[o + 8] * z + bones[o + 12]); Y += w * (bones[o + 1] * x + bones[o + 5] * y + bones[o + 9] * z + bones[o + 13]); Z += w * (bones[o + 2] * x + bones[o + 6] * y + bones[o + 10] * z + bones[o + 14]);
        NX += w * (bones[o] * nx + bones[o + 4] * ny + bones[o + 8] * nz); NY += w * (bones[o + 1] * nx + bones[o + 5] * ny + bones[o + 9] * nz); NZ += w * (bones[o + 2] * nx + bones[o + 6] * ny + bones[o + 10] * nz);
      }
      const nl = 1 / (Math.sqrt(NX * NX + NY * NY + NZ * NZ) || 1);
      NX *= nl; NY *= nl; NZ *= nl;
      b[q] = X; b[q + 1] = Y; b[q + 2] = Z; bn[q] = NX; bn[q + 1] = NY; bn[q + 2] = NZ;
      // Folds ride along with the limb, and slowly settle back towards their set-in shape.
      const o = main[i] * 16;
      const ox = offset[q] + (memory[q] - offset[q]) * back, oy = offset[q + 1] + (memory[q + 1] - offset[q + 1]) * back, oz = offset[q + 2] + (memory[q + 2] - offset[q + 2]) * back;
      p[q] = X + bones[o] * ox + bones[o + 4] * oy + bones[o + 8] * oz; p[q + 1] = Y + bones[o + 1] * ox + bones[o + 5] * oy + bones[o + 9] * oz; p[q + 2] = Z + bones[o + 2] * ox + bones[o + 6] * oy + bones[o + 10] * oz;
    }
    const shoe = c.shoe, NEAR_SHOE = 9;
    const clear = () => { if (shoe) for (let i = 0; i < points; i++) { const q = i * 3; if (guide[q + 1] < NEAR_SHOE && outOfShoe(shoe, bones, p, q)) { p[q] += push[0]; p[q + 1] += push[1]; p[q + 2] += push[2]; } } };
    if (shoe) dip(c, shoe, bones);
    for (let pass = 0; pass < passes; pass++) {
      if (pass % 2 === 0) solve(p, c.far);
      solve(p, c.near);
      // Keep each point near the guide, off the body underneath, and inside the next layer out.
      for (let i = 0; i < points; i++) {
        const q = i * 3; let dx = p[q] - b[q], dy = p[q + 1] - b[q + 1], dz = p[q + 2] - b[q + 2];
        const d = dx * bn[q] + dy * bn[q + 1] + dz * bn[q + 2], fix = d < -inward[i] ? -inward[i] - d : d > outward[i] ? outward[i] - d : 0;
        dx += bn[q] * fix; dy += bn[q + 1] * fix; dz += bn[q + 2] * fix;
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz), s = len > reach[i] ? reach[i] / len : 1;
        p[q] = b[q] + dx * s; p[q + 1] = b[q + 1] + dy * s; p[q + 2] = b[q + 2] + dz * s;
      }
      clear();
    }
    if (!passes) clear();
    const stride = c.cols + 1, size = points * 3;
    if (c.closed) for (let i = c.cols; i < points; i += stride) for (let k = 0; k < 3; k++) p[i * 3 + k] = p[(i - c.cols) * 3 + k];
    const N = out.subarray(size, size * 2), color = out.subarray(size * 2, size * 3);
    out.set(p, 0); N.fill(0);
    for (let i = 0; i < points; i++) {
      const q = i * 3, o = main[i] * 16, dx = p[q] - b[q], dy = p[q + 1] - b[q + 1], dz = p[q + 2] - b[q + 2];
      offset[q] = bones[o] * dx + bones[o + 1] * dy + bones[o + 2] * dz; offset[q + 1] = bones[o + 4] * dx + bones[o + 5] * dy + bones[o + 6] * dz; offset[q + 2] = bones[o + 8] * dx + bones[o + 9] * dy + bones[o + 10] * dz;
      // Less light gets into the valleys between folds.
      color[q] = color[q + 1] = color[q + 2] = Math.min(1.12, Math.max(0.55, 1 + c.shade * (dx * bn[q] + dy * bn[q + 1] + dz * bn[q + 2])));
    }
    for (let t = 0; t < tris.length; t += 3) {
      const a = tris[t] * 3, d = tris[t + 1] * 3, e = tris[t + 2] * 3;
      const ux = p[d] - p[a], uy = p[d + 1] - p[a + 1], uz = p[d + 2] - p[a + 2], vx = p[e] - p[a], vy = p[e + 1] - p[a + 1], vz = p[e + 2] - p[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[d] += nx; N[d + 1] += ny; N[d + 2] += nz; N[e] += nx; N[e + 1] += ny; N[e + 2] += nz;
    }
    if (c.closed) for (let i = 0; i < points; i += stride) for (let k = 0; k < 3; k++) { const a = i * 3 + k, d = (i + c.cols) * 3 + k; N[a] = N[d] = N[a] + N[d]; }
    for (let q = 0; q < size; q += 3) { const l = 1 / (Math.sqrt(N[q] ** 2 + N[q + 1] ** 2 + N[q + 2] ** 2) || 1); N[q] *= l; N[q + 1] *= l; N[q + 2] *= l; }
    if (!c.trim) return;
    const { corner, within, local, facing } = c.trim, count = corner.length;
    for (let i = 0; i < count; i++) {
      const k0 = corner[i] * 3, k1 = k0 + 3, k2 = k0 + stride * 3, k3 = k2 + 3, u = within[i * 2], v = within[i * 2 + 1], q = i * 3, P = size * 3 + q, M = P + count * 3;
      const at = [0, 0, 0], n = [0, 0, 0], t = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        at[k] = (p[k0 + k] * (1 - u) + p[k1 + k] * u) * (1 - v) + (p[k2 + k] * (1 - u) + p[k3 + k] * u) * v;
        n[k] = (N[k0 + k] + bn[k0 + k]) / 2; t[k] = p[k1 + k] - p[k0 + k];
      }
      const nl = 1 / (Math.hypot(n[0], n[1], n[2]) || 1); for (let k = 0; k < 3; k++) n[k] *= nl;
      const along = t[0] * n[0] + t[1] * n[1] + t[2] * n[2]; for (let k = 0; k < 3; k++) t[k] -= n[k] * along;
      const tl = 1 / (Math.hypot(t[0], t[1], t[2]) || 1); for (let k = 0; k < 3; k++) t[k] *= tl;
      const s = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
      for (let k = 0; k < 3; k++) {
        out[P + k] = at[k] + t[k] * local[q] + s[k] * local[q + 1] + n[k] * local[q + 2];
        out[M + k] = t[k] * facing[q] + s[k] * facing[q + 1] + n[k] * facing[q + 2];
      }
    }
  };

  return (m: ToCloth) => {
    if (m.type === 'load') { cloths = m.jobs.map(prepare); version = m.version; return; }
    const start = performance.now();
    const out = cloths.map(c => {
      const need = c.points * 9 + (c.trim ? c.trim.corner.length * 6 : 0), i = m.spare.findIndex(s => s.length === need);
      const o = i < 0 ? new Float32Array(need) : m.spare.splice(i, 1)[0];
      advance(c, m.bones, m.dt, m.passes, m.plain, o); return o;
    });
    send({ version, out, ms: performance.now() - start }, out.map(o => o.buffer as ArrayBuffer));
  };
};
