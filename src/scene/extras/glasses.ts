// Glasses.
import { lerp, smooth } from '../../shared/math.ts';
import { type GlassesId, type LensId } from '../../wardrobe/types.ts';
import { ITEMS, LENSES } from '../../wardrobe/items.ts';
import { colorOf, materialOf, S } from '../../wardrobe/state.ts';
import { V } from '../stage.ts';
import { mat, solid, tube } from '../shapes.ts';
import { headGroup, NECK_SHORTEN } from '../figure/head.ts';
import { type Geo } from '../cloth/garment.ts';
import { board, TURN } from '../art/brushes.ts';

/** What metal frames reflect: a photographer's studio, with four tall lights and a dark floor. Wire is too thin to catch a highlight from the room's own lights, the way a watch case does. */
const studio = (() => {
  const W = 128, H = 64, c = board(W, H), g = c.getContext('2d')!, sky = g.createLinearGradient(0, 0, 0, H); for (const [at, color] of [[0, '#d8d6da'], [0.3, '#7d7a80'], [0.52, '#57525a'], [0.6, '#2c272d'], [1, '#4a4148']] as const) sky.addColorStop(at, color);
  g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (const x of [4, 36, 68, 100]) g.fillRect(x, 10, 11, 22);
  const map = new THREE.CanvasTexture(c); map.mapping = THREE.EquirectangularReflectionMapping; map.encoding = THREE.sRGBEncoding; return map;
})();
const METAL = { roughness: 0.13, metalness: 0.9, envMapIntensity: 2.6 }, PLASTIC = { roughness: 0.3, metalness: 0, envMapIntensity: 0 };
const frameMat = mat('#c79a4a'), rimMat = new THREE.MeshStandardMaterial({ color: '#c9a45a', envMap: studio, ...METAL }), tintedLens = new THREE.MeshStandardMaterial({ roughness: 0.05, transparent: true, side: THREE.DoubleSide }), solidLens = mat('#17161b', 0.12), lensMeshes: InstanceType<typeof THREE.Mesh>[] = []; frameMat.envMap = studio;
export const glasses = Object.fromEntries((['round', 'shades', 'club', 'aviator', 'wrap'] as const).map(id => { const g = new THREE.Group(); g.position.y = -NECK_SHORTEN; g.visible = false; headGroup.add(g); return [id, g]; })) as Record<Exclude<GlassesId, 'none'>, InstanceType<typeof THREE.Group>>;
{
  type FrameId = keyof typeof glasses;
  const EYE_X = 1.42, LENS_Y = 5.85, LENS_Z = 4.55, WRAP_TURN = 0.2, AROUND = 72;
  const add = (id: FrameId, g: Geo, m: InstanceType<typeof THREE.Material>) => { const o = new THREE.Mesh(g, m); o.castShadow = true; glasses[id].add(o); if (m === solidLens) lensMeshes.push(o); return o; };
  /** Sets a part in front of one eye, turned a little to follow his face. */
  const atEye = (o: InstanceType<typeof THREE.Mesh>, s: number, forward = 0) => { o.position.set(s * EYE_X, LENS_Y, LENS_Z + forward); o.rotation.y = s * WRAP_TURN; };
  const rod = (id: FrameId, pts: number[][], thick: number, m: InstanceType<typeof THREE.Material> = frameMat) => add(id, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => V(x, y, z))), 24, thick, 8), m);
  const wire = (id: FrameId, loop: number[][], thick: number, m: InstanceType<typeof THREE.Material>) => add(id, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop.map(([x, y]) => V(x, y, 0)), true), AROUND, thick, 8, true), m);
  /** An arm back over the ear. */
  const temple = (id: FrameId, s: number, from: number[][], thick: number) => rod(id, [...from, [3.62, 6.2, 1], [3.62, 5.8, -0.3], [3.5, 5.2, -0.8]].map(([x, y, z]) => [s * x, y, z]), thick);
  /** A smooth outline through a few points, given for his left eye with the nose to the left, in inches from the middle of the eye. */
  const outline = (pts: number[][], s: number) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x * s, y, 0)), true).getPoints(AROUND).slice(0, AROUND).map(q => [q.x, q.y]);
  /** The same outline moved outward, by more towards the top if asked. */
  const grown = (loop: number[][], low: number, high = low) => loop.map(([x, y], i) => {
    const [before, after] = [loop[(i + AROUND - 1) % AROUND], loop[(i + 1) % AROUND]], nx = after[1] - before[1], ny = before[0] - after[0], long = Math.hypot(nx, ny), way = nx * x + ny * y > 0 ? 1 : -1, by = lerp(low, high, smooth(-0.3, 0.6, y));
    return [x + (way * nx * by) / long, y + (way * ny * by) / long];
  });
  const shapeOf = (loop: number[][], hole?: number[][]) => { const q = new THREE.Shape(loop.map(([x, y]) => new THREE.Vector2(x, y))); if (hole) q.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y)))); return q; };
  const acetate = { depth: 0.2, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 3 };
  const ROUND = Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * TURN) * 1.02, Math.sin((i / 12) * TURN) * 1.02]);
  const WAYFARER = [[-0.9, 0.52], [0, 0.6], [0.98, 0.64], [1.04, 0.2], [0.82, -0.52], [0.1, -0.74], [-0.62, -0.6], [-0.9, 0]];
  const CLUB = [[-0.68, -0.62], [-0.96, -0.02], [-0.88, 0.48], [0, 0.56], [0.98, 0.54], [1.06, 0], [0.76, -0.64], [0.04, -0.84]];
  const AVIATOR = [[-0.8, 0.58], [0.1, 0.72], [0.96, 0.62], [1.2, 0.12], [1.1, -0.48], [0.68, -0.96], [0.08, -1.02], [-0.5, -0.7], [-0.88, -0.06]];
  for (const s of [1, -1]) {
    const lens = (id: FrameId, loop: number[][]) => atEye(add(id, new THREE.ShapeGeometry(shapeOf(loop)), solidLens), s);
    const round = outline(ROUND, s); lens('round', round); atEye(wire('round', round, 0.085, frameMat), s); temple('round', s, [[2.42, 6.1, 4.36], [3.02, 6.12, 3.2]], 0.07);
    const way = outline(WAYFARER, s); lens('shades', way); atEye(add('shades', new THREE.ExtrudeGeometry(shapeOf(grown(way, 0.13, 0.27), grown(way, -0.04)), acetate), frameMat), s, -0.1); temple('shades', s, [[2.62, 6.42, 4.28], [3.12, 6.34, 3.1]], 0.15);
    // Clubmaster: a heavy brow along the top, and a thin metal rim below
    const club = outline(CLUB, s), BROW_LOW = 0.12, top = club.map((q, i) => i).filter(i => club[i][1] > BROW_LOW), outside = grown(club, 0.06, 0.34), inside = grown(club, -0.05);
    lens('club', club); atEye(wire('club', club, 0.055, rimMat), s); atEye(add('club', new THREE.ExtrudeGeometry(shapeOf([...top.map(i => outside[i]), ...top.map(i => inside[i]).reverse()]), acetate), frameMat), s, -0.08); temple('club', s, [[2.58, 6.36, 4.28], [3.12, 6.32, 3.1]], 0.12);
    const pilot = outline(AVIATOR, s); lens('aviator', pilot); atEye(wire('aviator', pilot, 0.06, frameMat), s); temple('aviator', s, [[2.5, 6.3, 4.32], [3.04, 6.28, 3.2]], 0.06);
    // Y2K wrap: slanted lenses that curve with his face, in a molded frame
    const RINGS = 8, onFace = (t: number, r2: number) => { const a = s * (0.48 + 0.41 * r2 * Math.cos(t)), y = 5.92 + r2 * (0.7 * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.85 * (1 + 0.1 * Math.cos(t)) + 0.08 * Math.cos(t)); return { x: Math.sin(a) * 3.76, y, z: 0.3 + Math.cos(a) * 4.66 + 0.1 * (1 - r2 * r2) }; };
    add('wrap', tube(RINGS, 48, (i, t) => onFace(t, i / RINGS), false, false), solidLens);
    add('wrap', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const q = onFace((i / 24) * TURN, 1); return V(q.x, q.y, q.z); }), true), AROUND, 0.13, 8, true), frameMat);
    temple('wrap', s, [[2.78, 6.14, 3.42], [3.3, 6.28, 2.5]], 0.19);
  }
  rod('round', [[0.42, 6, 4.75], [0, 6.2, 4.95], [-0.42, 6, 4.75]], 0.08); rod('shades', [[0.42, 6.18, 4.75], [0, 6.27, 4.88], [-0.42, 6.18, 4.75]], 0.15); rod('club', [[0.5, 6.05, 4.72], [0, 6.2, 4.92], [-0.5, 6.05, 4.72]], 0.075, rimMat);
  rod('aviator', [[0.62, 6.46, 4.7], [0, 6.5, 4.86], [-0.62, 6.46, 4.7]], 0.06); rod('aviator', [[0.5, 6.02, 4.72], [0, 6.16, 4.9], [-0.5, 6.02, 4.72]], 0.06); rod('wrap', [[0.42, 5.9, 4.96], [0, 6.08, 5.08], [-0.42, 5.9, 4.96]], 0.15);
}
const TORTOISE = ITEMS.round.colors.find(c => c.name === 'Tortoise')!.color; // always plastic
export const fitGlasses = () => {
  if (S.glasses === 'none') return;
  const lens = LENSES[materialOf(S.glasses) as LensId], seeThrough = lens.opacity < 1, m = seeThrough ? tintedLens : solidLens;
  m.color.set(lens.color); m.opacity = lens.opacity; solidLens.metalness = lens.shine ?? 0; frameMat.color.set(colorOf(S.glasses)); Object.assign(frameMat, S.glasses === 'aviator' || (S.glasses === 'round' && colorOf('round') !== TORTOISE) ? METAL : PLASTIC);
  for (const mesh of lensMeshes) { solid.set(mesh, m); mesh.castShadow = !seeThrough; if (!S.dark) mesh.material = m; }
};
