// Shoes.
import { along, clamp, lerp, smooth } from '../../shared/math.ts';
import { ANKLE_Y, HIP_X } from '../../shared/body.ts';
import { type ShoeId } from '../../wardrobe/types.ts';
import { SHOES } from '../../wardrobe/items.ts';
import { B, V, type Vec } from '../stage.ts';
import { mat, type Mat, skin, tube } from '../shapes.ts';
import { RUNNER_UPPER, type ShoeRing } from './outline.ts';
import { type Geo } from '../cloth/garment.ts';
import { instepMat } from '../pants/pants.ts';
import { TURN, weaveTiles } from '../art/brushes.ts';
import { brass } from '../extras/belt.ts';
import { loaferLeather, loaferPoint, noise, shoePoint, shoeTube, UPPER_HIGH, UPPER_LOW, upperLeather, upperRing } from './leather.ts';

// Lumpy fleece cuff on the snow boots
const CUFF = [[5.35, 2], [5.4, 2.5], [5.65, 2.8], [6.05, 2.92], [6.5, 2.9], [6.85, 2.7], [6.95, 2.45], [6.8, 2.1]], fleece = mat('#efe6d6', 1);
export const cuffs = [0, 1].map(n => skin(tube(CUFF.length - 1, 90, (i, a) => { const [y, q] = CUFF[i], lump = i > 0 && i < CUFF.length - 1 ? 0.3 * (noise(Math.cos(a) * 8, y * 4, Math.sin(a) * 8 + n * 4) - 0.5) : 0, k = q + lump; return { x: HIP_X + Math.cos(a) * k, y: y + lump * 0.5, z: Math.sin(a) * k, w: [['shin' + n, 1]] }; }, n === 1), fleece));
export const canvasMat = mat('#d3122f', 0.85), rubber = mat('#fffaf2', 0.7), darkSole = mat('#2a211e', 0.88), welt = mat('#b98a56', 0.8), bootLace = mat('#c9a06a', 0.9), lace = mat('#fff8ec', 0.9);
const buildShoe = (parts: [ShoeRing[], Mat][], laces: number[][], laceMat: Mat, eyelets = false) => {
  const g = new THREE.Group();
  for (const [rings, m] of parts) { const o = new THREE.Mesh(shoeTube(rings), m); o.castShadow = o.receiveShadow = true; g.add(o); }
  for (const [y, z] of laces) { const o = new THREE.Mesh(new THREE.CapsuleGeometry(eyelets ? 0.11 : 0.15, 1.7, 4, 8), laceMat); o.rotation.z = Math.PI / 2; o.position.set(0, y - ANKLE_Y, z); g.add(o);
    if (eyelets) for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 8, 14), brass); e.position.set(s * 1.0, y - ANKLE_Y, z + 0.02); e.rotation.x = -0.9; g.add(e); }
  }
  return g;
};
/** How much taller the lugs and heel block make him, in inches. The tread hangs this far below the usual floor line, and the whole figure moves up to match. */
export const BOOT_LIFT = 0.42;
const treadMat = mat('#241d1b', 0.92);
/** One block of tread, front or heel: a solid slab above, with separate rubber teeth cut into the lower edge. */
const tread = (from: number, to: number, bars: number[]) => {
  const COLS = 336, TOOTH = 1.02, GROOVE = 0.34, NOTCH = 0.36, LUG_TOP = 0.5 - BOOT_LIFT, OUTLINE: ShoeRing = [0, 2.95, 2.36, 5.86];
  // Walk round the outline so the teeth come out evenly spaced
  const edge = Array.from({ length: COLS }, (_, j) => { const p = shoePoint(OUTLINE, (j / COLS) * TURN); return { x: p.x, z: clamp(p.z, from, to) }; });
  // Where the outline is cut straight across, the cut is only as wide as the sole is there
  const kept = edge.filter(p => p.z > from && p.z < to), cutWidth = (z: number) => Math.abs(kept.reduce((best, p) => Math.abs(p.z - z) < Math.abs(best.z - z) ? p : best).x);
  for (const p of edge) if (p.z === from || p.z === to) { const w = cutWidth(p.z); p.x = clamp(p.x, -w, w); }
  let walked = 0; const at = edge.map((p, j) => { const q = edge[(j + COLS - 1) % COLS]; return walked += j ? Math.hypot(p.x - q.x, p.z - q.z) : 0; });
  const teeth = Math.round(walked / TOOTH), midZ = (Math.min(...edge.map(p => p.z)) + Math.max(...edge.map(p => p.z))) / 2;
  const inset = (j: number, by: number) => { const p = edge[j], len = Math.hypot(p.x, p.z - midZ) + 1e-6, k = Math.max(0, 1 - by / len); return { x: p.x * k, z: midZ + (p.z - midZ) * k }; };
  // [height, how far in from the edge, whether the grooves cut it]
  const rings: [number, number, boolean][] = [[LUG_TOP + 0.04, 9, false], [LUG_TOP + 0.04, 0.72, false], [-BOOT_LIFT, 0.66, false], [-BOOT_LIFT, 0.05, true], [-BOOT_LIFT + 0.06, 0, true], [LUG_TOP - 0.02, 0, true], [LUG_TOP, 0, false], [0.2, 0.02, false]];
  const geo = (g: Geo) => { const flatSided = g.toNonIndexed(); flatSided.computeVertexNormals(); return flatSided; };
  const parts = [geo(tube(rings.length - 1, COLS, (i, a) => {
    const j = Math.round((a / TURN) * COLS) % COLS, [y, by, cut] = rings[i], groove = cut && ((at[j] / walked) * teeth) % 1 < GROOVE;
    return { ...inset(j, by + (groove ? NOTCH : 0)), y: y - ANKLE_Y };
  }))];
  for (const z of bars) { const bar = new THREE.BoxGeometry(2.3, 0.45, 0.55); bar.translate(0, -BOOT_LIFT + 0.245 - ANKLE_Y, z); parts.push(bar); }
  return parts;
};
export const hasLugs = (id: ShoeId) => id === 'boot' || id === 'snow';
const lugSole = () => [...tread(0.55, 9, [1.9, 3.2, 4.5, 5.8, 7]), ...tread(-9, -0.35, [-1.6])].map(g => { const o = new THREE.Mesh(g, treadMat); o.castShadow = o.receiveShadow = true; return o; });
const SLAB: ShoeRing[] = [[0.1, 2.95, 0.01, 0.01], [0.1, 2.95, 2.36, 5.86], [0.16, 2.95, 2.42, 5.92], [0.68, 2.95, 2.42, 5.92], [0.74, 2.95, 2.3, 5.8]], BOOT_LACES = [[3.42, 4.85], [3.68, 4.25], [3.95, 3.6], [4.27, 3.05]];
const SHELL_TOP = 2.4, SHELL_ROWS = 40, shellRubber = mat('#2f2825', 0.5), heelBlock = mat('#1b1615', 0.7), darkWelt = mat('#3a2a22', 0.8);
export const runnerMesh = mat('#e9e7e1', 0.95), runnerSuede = mat('#e9e7e1', 1), runnerLining = mat('#e9e7e1', 1), runnerPop = mat('#e2602a', 0.6);
{ const weave = new THREE.CanvasTexture(weaveTiles('waffle', '#808080')[1]); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(90, 16); runnerMesh.bumpMap = weave; runnerMesh.bumpScale = 0.06; }
const makeShoe: Record<ShoeId, (foot: number) => InstanceType<typeof THREE.Group>> = {
  sneaker: () => buildShoe([
    [[[0, 2.9, 0.01, 0.01], [0, 2.9, 2.1, 5.55], [0.15, 2.9, 2.25, 5.75], [1.15, 2.9, 2.25, 5.75], [1.25, 2.9, 2, 5.4]], rubber],
    [[[1.1, 2.9, 2.08, 5.5], [1.8, 2.75, 2.12, 5.35], [2.4, 2.3, 2, 4.8], [2.9, 1.5, 1.85, 3.9], [3.5, 0.6, 1.75, 2.9], [4.2, 0, 1.75, 2.25], [4.8, -0.15, 1.8, 2.1]], canvasMat],
  ], [[3.05, 4.7], [3.4, 3.95], [3.85, 3.2]], lace),
  runner: () => {
    const g = new THREE.Group(), add = (geo: Geo, m: Mat) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); };
    // The sole is one wedge of foam: thick under the heel, thin under the ball of the foot, and curling up off the ground at the toe
    const lift = (z: number) => 0.62 * smooth(4.6, 9, z) ** 1.4 + 0.22 * smooth(-1.4, -3.1, z), foamTop = (z: number) => lerp(1.95, 1.42, smooth(-1.5, 3.8, z)) + 0.38 * smooth(5.6, 8.8, z);
    /** Part of the sole, through [how far up from the ground to the top of the foam, how far out, how far in towards the middle]. */
    const sole = (rings: number[][]) => tube(rings.length - 1, 96, (i, a) => {
      const [up, out, size = 1] = rings[i], waist = 0.16 * Math.exp(-(((Math.sin(a) + 0.1) / 0.28) ** 2)), p = shoePoint([0, 2.92, (2.3 + out - waist) * size, (5.72 + out) * size], a);
      return { x: p.x, y: lerp(lift(p.z), foamTop(p.z), up) - ANKLE_Y, z: p.z };
    });
    add(sole([[0, 0, 0.01], [0, -0.1], [0.05, 0.04], [0.16, 0.08], [0.17, 0]]), darkSole);
    add(sole([[0.15, 0], [0.17, 0.13], [0.3, 0.2], [0.48, 0.1], [0.62, 0.05], [0.8, 0.12], [0.94, 0.1], [1, 0], [1, -0.25]]), rubber);
    // A coloured wedge let into the side of the heel, tapering away towards the arch
    const WEDGE_END = 0.3, WEDGE_WIDE = 0.15;
    add(tube(6, 72, (i, a) => {
      const at = lerp(Math.PI - WEDGE_END, TURN + WEDGE_END, a / TURN), p = shoePoint([0, 2.92, 2.44, 5.84], at), full = WEDGE_WIDE * smooth(WEDGE_END, -0.9, Math.sin(at)), t = (i / 6) * 2 - 1;
      return { x: p.x, y: lerp(lift(p.z), foamTop(p.z), 0.55 + t * full) - ANKLE_Y, z: p.z - 0.03 * (1 - t * t) };
    }, false, false), runnerPop);

    // The upper: low under the ankle bones, higher at the heel and up the front
    const LOW = 1.3, edgeAt = (a: number) => { const front = Math.sin(a); return 3.75 + 0.75 * smooth(0.5, 0.97, front) + 0.95 * smooth(0.35, 1, -front); };
    const shell = (y: number, a: number, out = 0) => { const at = (k: number) => along(RUNNER_UPPER.map(q => [q[0], q[k]]), y), p = shoePoint([y, at(1), at(2) + out, at(3) + out], a); return { ...p, y: p.y + out * 0.6 * smooth(0.3, 1, Math.sin(a)) - ANKLE_Y }; };
    /** A panel sewn onto the upper, between two edges and two angles, with its rim turned down. */
    const panel = (from: number, to: number, low: (a: number) => number, high: (a: number) => number, thick: number, m: Mat, cols = 40) => add(tube(12, cols, (i, u) => {
      const a = lerp(from, to, u / TURN), t = i / 12, rim = Math.min(1, Math.min(t, 1 - t) * 8) * (to - from < TURN - 0.01 ? Math.min(1, Math.min(u / TURN, 1 - u / TURN) * 14) : 1); return shell(lerp(low(a), high(a), t), a, -0.04 + (thick + 0.04) * rim);
    }, false, false), m);
    add(tube(26, 96, (i, a) => shell(lerp(LOW, edgeAt(a), i / 26), a)), runnerMesh);
    const FRONT_AT = Math.PI / 2, LACED_FROM = 2.75;
    // Suede: round the toe, round the heel, a slanted saddle on each side, and the strips that hold the laces
    panel(FRONT_AT - 1.15, FRONT_AT + 1.15, () => LOW, a => 2.42 - 0.95 * smooth(0.45, 1.15, Math.abs(a - FRONT_AT)), 0.07, runnerSuede, 56);
    panel(Math.PI + 0.35, TURN - 0.35, () => LOW, a => lerp(2.2, 4.1, smooth(0.35, 0.95, -Math.sin(a))), 0.08, runnerSuede, 56);
    for (const s of [1, -1]) {
      const SADDLE = 10;
      add(tube(24, SADDLE, (i, u) => { const t = i / 24, w = s > 0 ? 1 - u / TURN : u / TURN, rim = Math.min(1, Math.min(w, 1 - w) * 6), y = lerp(LOW, 3.45, t), a = lerp(1.32, 0.62, w * 0.42 + (1 - t) * 0.58) - 0.16; return shell(y, s > 0 ? a : Math.PI - a, -0.03 + 0.09 * rim); }, false, false), runnerSuede);
      panel(FRONT_AT + (s > 0 ? 0.24 : -0.52), FRONT_AT + (s > 0 ? 0.52 : -0.24), () => LACED_FROM, a => edgeAt(a), 0.1, runnerSuede, 10);
    }
    // Tongue: a padded flap under the laces that stands up above them
    add(tube(20, 24, (i, u) => { const t = i / 20, w = (u / TURN) * 2 - 1, y = lerp(LACED_FROM, 5.25, t), pad = 0.12 * (1 - w ** 4) * smooth(0, 0.12, t) * (1 - smooth(0.92, 1, t)); return shell(Math.min(y, 5), FRONT_AT + w * lerp(0.26, 0.42, t), pad - 0.03 - 0.04 * smooth(0.6, 1, t)); }, false, false), runnerLining);
    // Padded edge of the opening
    const PAD = 0.17; add(tube(12, 72, (i, a) => { const round = (i / 12) * TURN, p = shell(edgeAt(a), a, -0.08 + Math.cos(round) * PAD); return { ...p, y: p.y + Math.sin(round) * PAD }; }), runnerLining);
    // Pull tab at the back
    add(new THREE.CapsuleGeometry(0.13, 0.75, 4, 10).translate(0, 4.15 - ANKLE_Y, shell(4.15, -FRONT_AT).z - 0.1), runnerPop);
    const cord = (points: Vec[], thick = 0.085) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, thick, 7), lace), on = (y: number, a: number, out: number) => { const p = shell(y, FRONT_AT + a, out); return V(p.x, p.y, p.z); };
    const HOLES = [2.95, 3.22, 3.5, 3.78, 4.08], REACH = 0.38;
    HOLES.forEach((y, i) => { cord([-1, -0.5, 0, 0.5, 1].map(k => on(y, k * REACH, 0.2))); const next = HOLES[i + 1]; if (next) for (const s of [1, -1]) cord([-1, 0, 1].map(k => on(lerp(y, next, (k + 1) / 2), s * k * REACH, 0.17))); });
    // Bow
    const knot = on(4.12, 0, 0.32); for (const s of [1, -1]) {
      const out = (x: number, y: number, z: number) => knot.clone().add(V(s * x, y, z)); cord([out(0, 0, 0), out(0.55, 0.22, 0.12), out(1.05, -0.02, 0.05), out(0.95, -0.3, 0.2), out(0.45, -0.12, 0.2), out(0, 0, 0)]); cord([out(0, 0, 0), out(0.3, -0.2, 0.35), out(0.5, -0.5, 0.65), out(0.6, -0.72, 0.8)]);
    }
    return g;
  },
  loafer: foot => {
    const g = buildShoe([
      [[[0, 3, 0.01, 0.01], [0, 3, 2, 5.3], [0.06, 2.98, 2.08, 5.45], [0.42, 2.95, 2.12, 5.55], [0.44, 2.95, 2, 5.4]], darkSole],
      [[[0.42, 2.92, 2, 5.4], [0.44, 2.92, 2.27, 5.68], [0.66, 2.92, 2.27, 5.68], [0.73, 2.92, 2.2, 5.6], [0.75, 2.92, 1.9, 5.3]], darkWelt],
      // The bare foot inside, which shows above the low top edge
      [Array.from({ length: 21 }, (_, i): ShoeRing => { const [y, cz, rx, rz] = upperRing(i / 20); return [y, cz, rx - 0.13, rz - 0.13]; }), instepMat],
    ], [], lace);
    const add = (geo: Geo, m: Mat) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); };
    const ROWS = 40, RIM = 0.1; // past the last row, the leather turns in over its edge
    add(tube(ROWS, 96, (i, a) => { const p = loaferPoint(Math.min(1, i / (ROWS - 1)), a), k = i === ROWS ? 1 - RIM : 1; return { x: p.x * k, y: p.y - ANKLE_Y - (i === ROWS ? 0.05 : 0), z: p.z * (i === ROWS ? 1 - RIM / 3 : 1) }; }), loaferLeather[foot].mat);
    // Heel block
    const HEEL_FRONT = -0.4, HEEL: [number, number][] = [[0, 0], [0, 1], [0.47, 1.02], [0.47, 0]];
    const cut = Math.abs(shoePoint([0, 2.95, 2.18, 5.62], Math.asin((HEEL_FRONT - 2.95) / 5.62)).x);
    add(tube(HEEL.length - 1, 64, (i, a) => { const [y, k] = HEEL[i], p = shoePoint([0, 2.95, 2.18, 5.62], a), over = p.z > HEEL_FRONT, x = over ? clamp(p.x, -cut, cut) : p.x, mid = -1.5; return { x: x * k, y: y - ANKLE_Y - 0.01, z: mid + ((over ? HEEL_FRONT : p.z) - mid) * k }; }), heelBlock);
    return g;
  },
  boot: foot => buildShoe([
    [SLAB, darkSole],
    [[[0.72, 2.9, 2.2, 5.7], [0.74, 2.9, 2.42, 5.92], [0.98, 2.9, 2.42, 5.92], [1.06, 2.9, 2.34, 5.84], [1.08, 2.9, 1.9, 5.3]], welt],
    [Array.from({ length: 41 }, (_, i) => upperRing(i / 40)), upperLeather.boot[foot].mat],
  ], BOOT_LACES, bootLace, true),
  chelsea: foot => buildShoe([
    [[[0, 3.05, 0.01, 0.01], [0, 3.05, 2, 5.3], [0.08, 3, 2.1, 5.45], [0.72, 2.95, 2.14, 5.55], [0.76, 2.95, 2.1, 5.5]], darkSole],
    [[[0.74, 2.9, 2.1, 5.5], [0.78, 2.9, 2.26, 5.7], [0.98, 2.9, 2.26, 5.7], [1.06, 2.9, 2.18, 5.62], [1.08, 2.9, 1.9, 5.3]], darkWelt],
    [Array.from({ length: 41 }, (_, i) => upperRing(i / 40)), upperLeather.chelsea[foot].mat],
  ], [], bootLace),
  snow: foot => buildShoe([
    [SLAB, darkSole],
    [Array.from({ length: SHELL_ROWS + 1 }, (_, i): ShoeRing => { const y = lerp(0.72, SHELL_TOP, i / SHELL_ROWS), [, cz, rx, rz] = upperRing((Math.max(y, UPPER_LOW) - UPPER_LOW) / (UPPER_HIGH - UPPER_LOW)), rib = y < 1.7 ? 0.05 * Math.sin((y - 0.72) * 19) : 0, out = i === SHELL_ROWS ? 0 : i >= SHELL_ROWS - 3 ? 0.21 : 0.14 + rib; return [y, cz, rx + out, rz + out]; }), shellRubber],
    [Array.from({ length: 41 }, (_, i) => upperRing(i / 40)), upperLeather.snow[foot].mat],
  ], BOOT_LACES, bootLace, true),
};
export const shoes = (Object.keys(SHOES) as ShoeId[]).map(id => ({ id, pair: [0, 1].map(n => { const g = makeShoe[id](n); if (hasLugs(id)) g.add(...lugSole()); B['foot' + n].add(g); return g; }) }));
