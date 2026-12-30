// Bags.
import { clamp, lerp, smooth } from '../../shared/math.ts';
import { S, umbrellaUp } from '../../wardrobe/state.ts';
import { B, J, root, V, type Vec } from '../stage.ts';
import { mat, type Mat, skin, tube, type Weights } from '../shapes.ts';
import { torsoWeights } from '../figure/body.ts';
import { type Geo } from '../cloth/garment.ts';
import { type Art, BACK, clouds, edgeWear, fillWeave, FRONT, line, seam, TURN, type WeaveId } from '../art/brushes.ts';
import { box, paintedSheet, ring } from '../art/sheet.ts';
import { patch, REF } from '../art/patterns.ts';
import { type Size } from '../tops/shapes.ts';

const FIST_TURNED = 0.6; // as TURNED_IN in hands.ts
const BAG_SHEET = { w: 1024, h: 512, low: 0, high: 1 };
const bagCloth = (id: string, draw: (art: Art) => void) => paintedSheet(BAG_SHEET, [art => {
  fillWeave(art, ({ nylon: 'nylon', leather: 'leather', canvas: 'twill' } as Record<string, WeaveId>)[art.material] ?? 'nylon', REF[id]);
  if (art.material === 'leather') { const PEBBLES = 9000; for (let i = 0; i < PEBBLES; i++) { art.k.fillStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.28)'; art.k.fillRect(art.rnd() * art.size.w, art.rnd() * art.size.h, 3, 3); } }
  draw(art);
}, art => { clouds(art, ['#8a8580'], 40, 0.16, 0.16); for (const v of [0.06, 0.94]) edgeWear(art, ring(v), '#a7a098', 0.6); }], 0.05, 0.7, 0.75, false, REF[id]);
const zipLine = (art: Art, pts: number[][]) => { line(art, art.c, pts, 'rgba(0,0,0,.6)', 13); line(art, art.c, pts, 'rgba(255,255,255,.5)', 4, [3, 3]); line(art, art.k, pts, '#fff', 13); };
export const FLAP_V = 0.26; // the messenger's flap stops this far up the bag
export const bagSheets = {
  crossbody: bagCloth('crossbody', art => { zipLine(art, [[0.1, 0.78], [Math.PI - 0.1, 0.78]]); patch(art, box(FRONT - 0.62, FRONT + 0.62, 0.14, 0.6), 'rgba(255,255,255,.3)', 'rgba(0,0,0,.4)'); zipLine(art, [[FRONT - 0.5, 0.53], [FRONT + 0.5, 0.53]]); }),
  sling: bagCloth('sling', art => { zipLine(art, [[0.25, 0.7], [Math.PI - 0.25, 0.7]]); patch(art, box(FRONT - 0.5, FRONT + 0.72, 0.16, 0.54), 'rgba(255,255,255,.3)', 'rgba(0,0,0,.4)'); zipLine(art, [[FRONT - 0.4, 0.48], [FRONT + 0.62, 0.48]]); }),
  messenger: bagCloth('messenger', art => {
    // A big flap over the front, held by two buckled straps
    const flap = [[0.32, 0.99], [0.36, FLAP_V + 0.03], [0.5, FLAP_V], [Math.PI - 0.5, FLAP_V], [Math.PI - 0.36, FLAP_V + 0.03], [Math.PI - 0.32, 0.99]]; line(art, art.c, flap, 'rgba(0,0,0,.5)', 12); seam(art, flap.map(([a, v]) => [a, v + 0.025]), 'rgba(235,220,190,.6)', 1, 0.2);
    for (const a of [FRONT - 0.62, FRONT + 0.62]) { patch(art, box(a - 0.1, a + 0.1, 0.16, 0.72), 'rgba(235,220,190,.55)', 'rgba(0,0,0,.45)'); line(art, art.c, [...box(a - 0.14, a + 0.14, 0.34, 0.45), [a - 0.14, 0.34]], '#c2a162', 9); line(art, art.k, [...box(a - 0.14, a + 0.14, 0.34, 0.45), [a - 0.14, 0.34]], '#fff', 9); }
  }),
  // Its sheet covers one broad face, laid on both sides
  briefcase: bagCloth('briefcase', art => {
    const at = (u: number) => u * TURN, metalCase = art.material === 'aluminum';
    if (metalCase) { for (let v = 0.09; v < 0.95; v += 0.075) { line(art, art.c, [[at(0.03), v], [at(0.97), v]], 'rgba(0,0,0,.3)', 9); line(art, art.c, [[at(0.03), v + 0.016], [at(0.97), v + 0.016]], 'rgba(255,255,255,.35)', 5); line(art, art.k, [[at(0.03), v], [at(0.97), v]], '#000', 11); } return; }
    const edge = [...box(at(0.025), at(0.975), 0.04, 0.96), [at(0.025), 0.04]]; seam(art, edge, 'rgba(235,210,160,.7)', 1, 0.2);
    const frame = [...box(at(0.06), at(0.94), 0.09, 0.91), [at(0.06), 0.09]]; line(art, art.c, frame, 'rgba(0,0,0,.35)', 5); line(art, art.k, frame, '#000', 7);
  }),
  umbrella: bagCloth('umbrella', art => { seam(art, ring(0.03), 'rgba(0,0,0,.35)', 1, 0.2); }),
  tote: bagCloth('tote', art => { seam(art, ring(0.93), 'rgba(90,70,45,.6)', 1, 0.2); for (const s of [0, Math.PI]) for (const off of [-0.5, 0.5]) patch(art, box(s + off - 0.1, s + off + 0.1, 0.8, 0.98), 'rgba(90,70,45,.6)', 'rgba(0,0,0,.25)'); }),
  backpack: bagCloth('backpack', art => { zipLine(art, Array.from({ length: 33 }, (_, i) => { const t = (i / 32) * Math.PI; return [BACK + 1.05 * Math.cos(t), 0.42 + 0.46 * Math.sin(t)]; })); patch(art, [[BACK - 0.72, 0.08], [BACK + 0.72, 0.08], [BACK + 0.72, 0.42], [BACK + 0.6, 0.48], [BACK - 0.6, 0.48], [BACK - 0.72, 0.42]], 'rgba(255,255,255,.25)', 'rgba(0,0,0,.4)'); zipLine(art, [[BACK - 0.55, 0.43], [BACK + 0.55, 0.43]]); }),
};
/** A soft box with rounded edges, wide across x and deep along z. Place moves each point to where the bag hangs. */
export const pouch = (w: number, h: number, d: number, place: (p: { x: number; y: number; z: number }) => { x: number; y: number; z: number }, weights?: Weights) => tube(40, 72, (i, a) => {
  const v = i / 40, up = (v - 0.5) * 2, round = (1 - Math.min(1, Math.abs(up)) ** 7) ** (1 / 5), pow = (c: number) => Math.sign(c) * Math.abs(c) ** 0.42, sag = 1 + 0.07 * Math.cos(up * 1.6 + 0.6);
  return { ...place({ x: pow(Math.cos(a)) * (w / 2) * lerp(0.82, 1, round) * (round ? 1 : 0.01), y: (up * h) / 2, z: pow(Math.sin(a)) * (d / 2) * round * sag }), w: weights };
});
export const strapMat = mat('#27272c', 0.8), crossbody = skin(new THREE.BufferGeometry(), bagSheets.crossbody.mat), backpack = skin(new THREE.BufferGeometry(), bagSheets.backpack.mat), sling = skin(new THREE.BufferGeometry(), bagSheets.sling.mat), messenger = skin(new THREE.BufferGeometry(), bagSheets.messenger.mat), straps = [0, 1].map(() => skin(new THREE.BufferGeometry(), strapMat));
/** A strap lying on the clothes, through a list of [angle round the body, height]. */
/** The direction a garment's surface faces, averaged over a few inches of height so a strap turns gradually. */
/** The outermost layer's squared-off shape, if it has one. A vest worn on the outside is boxier than an oval. */
export let squared: ((y: number) => number) | null = null;
export const setSquared = (to: typeof squared) => { squared = to; };
export const boxed = (v: number, power: number) => Math.sign(v) * Math.abs(v) ** power;
/** A point on the outermost cloth, at an angle round the body and a height. */
export const onCloth = (size: Size, a: number, y: number) => { const { rx, rz } = size(y); return V(Math.cos(a) * rx, y, boxed(Math.sin(a), squared?.(y) ?? 1) * rz); };
const facing = (size: Size, a: number, y: number) => {
  const SPAN = 1.2, up = size(y + SPAN), down = size(y - SPAN), { rx, rz } = size(y), lean = -(up.rx - down.rx + up.rz - down.rz) / (4 * SPAN);
  const NUDGE = 0.04, before = onCloth(size, a - NUDGE, y), after = onCloth(size, a + NUDGE, y), flatOut = squared ? V(after.z - before.z, 0, before.x - after.x) : V(Math.cos(a) / rx, 0, Math.sin(a) / rz);
  return flatOut.normalize().setY(clamp(lean, -0.3, 1.6)).normalize();
};
/** How far a strap rides up to cross a camp collar that lies over a vest or cardigan, in inches. Set in dress(). */
let collarUnderStrap = 0;
export const setCollarUnderStrap = (to: typeof collarUnderStrap) => { collarUnderStrap = to; };
/** Where a strap leaves the clothes and is sewn to a bag: over its top corner, then down its side. */
export interface StrapEnd { corner: Vec; sewn: Vec; /** Which way that side of the bag faces. */ facing: Vec }
export const strap = (size: Size, path: number[][], width: number, clear: number, ends?: { first: StrapEnd; last: StrapEnd; /** Height the bag itself is weighted at, so the two move as one. */ bagY: number }) => {
  const ROWS = 110, curve = new THREE.CatmullRomCurve3(path.map(([a, y]) => V(a * 6, y, 0))), pts = curve.getSpacedPoints(ROWS).map(p => { const a = p.x / 6, n = facing(size, a, p.y), off = clear + 0.06 * smooth(54, 56.5, p.y) + collarUnderStrap * smooth(51.5, 54, p.y) * smooth(-0.4, 0.2, Math.sin(a)); return { p: onCloth(size, a, p.y).addScaledVector(n, off), n, onBag: 0 }; });
  if (ends) {
    const SPAN = 16, SMOOTHING = 40; // rows from the clothes to the bag, and passes that round off where they meet
    const reach = (from: (typeof pts)[number], { corner, sewn, facing: to }: StrapEnd) => { const line = new THREE.CatmullRomCurve3([from.p, corner, sewn]); return Array.from({ length: SPAN }, (_, i) => { const k = (i + 1) / SPAN; return { p: line.getPointAt(k), n: from.n.clone().lerp(to, smooth(0, 0.7, k)).normalize(), onBag: k }; }); };
    const head = reach(pts[0], ends.first).reverse(), tail = reach(pts[pts.length - 1], ends.last), all = [...head, ...pts, ...tail];
    for (let pass = 0; pass < SMOOTHING; pass++) for (const at of [SPAN, all.length - 1 - SPAN]) for (let i = at - SPAN + 5; i <= at + 8; i++) all[i].p.lerp(all[i - 1].p.clone().add(all[i + 1].p).multiplyScalar(0.5), 0.5);
    pts.splice(0, pts.length, ...all);
  }
  const rows = pts.length - 1;
  return tube(rows, 12, (i, t) => { const { p, n, onBag } = pts[i], forearm = pts[Math.min(rows, i + 1)].p.clone().sub(pts[Math.max(0, i - 1)].p).normalize(), side = forearm.cross(n).normalize(), c = Math.cos(t), q = Math.sin(t); const o = p.clone().addScaledVector(side, Math.sign(c) * Math.abs(c) ** 0.3 * width / 2).addScaledVector(n, q * 0.09); return { x: o.x, y: o.y, z: o.z, w: torsoWeights(ends ? lerp(o.y, ends.bagY, onBag) : o.y) }; });
};
// The tote and briefcase hang from his hand, so they are moved every frame instead of being tied to the skeleton
export const toteHandle = mat('#dccfb4', 0.9), tote = new THREE.Group(), TOTE = { w: 12.5, h: 13, d: 3.2, drop: 7.4 }; root.add(tote); {
  const add = (g: Geo, m: Mat) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; tote.add(o); };
  add(pouch(TOTE.d, TOTE.h, TOTE.w, p => ({ x: p.x, y: p.y - TOTE.drop - TOTE.h / 2 + 0.4, z: p.z })), bagSheets.tote.mat);
  for (const s of [1, -1]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[3.2, -TOTE.drop - 1.4], [2.9, -TOTE.drop + 1.5], [1.5, -1.4], [0, -0.3], [-1.5, -1.4], [-2.9, -TOTE.drop + 1.5], [-3.2, -TOTE.drop - 1.4]].map(([z, y]) => V(s * (y < -5 ? 1.35 : 0.3), y, z))), 40, 0.2, 8), toteHandle);
}

export const caseMetal = mat('#c2a162', 0.35), caseHandle = mat('#4a2817', 0.6), briefcase = new THREE.Group(), CASE = { w: 16.5, h: 11.6, d: 3.3, drop: 1.9 }; caseMetal.metalness = 0.4; root.add(briefcase); {
  const add = (g: Geo, m: Mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; briefcase.add(o); };
  const BEVEL = 0.45, CORNER = 0.8, x = CASE.w / 2 - BEVEL, y = CASE.h / 2 - BEVEL, face = new THREE.Shape();
  face.moveTo(-x + CORNER, -y); face.lineTo(x - CORNER, -y); face.quadraticCurveTo(x, -y, x, -y + CORNER); face.lineTo(x, y - CORNER); face.quadraticCurveTo(x, y, x - CORNER, y); face.lineTo(-x + CORNER, y); face.quadraticCurveTo(-x, y, -x, y - CORNER); face.lineTo(-x, -y + CORNER); face.quadraticCurveTo(-x, -y, -x + CORNER, -y);
  const deep = CASE.d - BEVEL * 2, shell = new THREE.ExtrudeGeometry(face, { depth: deep, bevelSize: BEVEL, bevelThickness: BEVEL, bevelSegments: 5, curveSegments: 10 }); shell.translate(0, 0, -deep / 2);
  const [at, out] = ['position', 'normal'].map(k => shell.getAttribute(k) as InstanceType<typeof THREE.BufferAttribute>), uv: number[] = [], white: number[] = [];
  // The narrow sides take plain leather from the middle of the sheet, so the corner patches don't smear round them
  for (let i = 0; i < at.count; i++) { const u = at.getX(i) / CASE.w, v = at.getY(i) / CASE.h; if (Math.abs(out.getZ(i)) > 0.5) uv.push(u + 0.5, v + 0.5); else uv.push(0.5 + at.getZ(i) / CASE.w, 0.5 + (u + v) * 0.4); white.push(1, 1, 1); }
  shell.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); shell.setAttribute('color', new THREE.Float32BufferAttribute(white, 3)); shell.rotateY(-Math.PI / 2);
  const top = -CASE.drop; add(shell, bagSheets.briefcase.mat, 0, top - CASE.h / 2);
  // The line where it opens, two latches, and a handle between caseMetal mounts
  add(new THREE.BoxGeometry(0.16, 0.07, CASE.w - 2.6), caseMetal, 0, top);
  for (const s of [1, -1]) { add(new THREE.BoxGeometry(1.1, 0.22, 1.3), caseMetal, 0, top + 0.05, s * 5.2); add(new THREE.BoxGeometry(0.7, 0.5, 0.6), caseMetal, 0, top + 0.15, s * 2.3); }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-2.3, 0.2], [-2.15, 1.2], [-1.4, 1.75], [0, 1.85], [1.4, 1.75], [2.15, 1.2], [2.3, 0.2]].map(([z, h]) => V(0, top + h, z))), 40, 0.33, 10), caseHandle);
}
/** An open umbrella, measured from where he grips it. His right hand carries it, so it is moved every frame like the held bags. */
export const umbrella = new THREE.Group(), umbrellaMetal = mat('#b9bcc4', 0.35); umbrella.visible = false; root.add(umbrella); {
  const PANELS = 8, WIDE = 19, TOP = 35, DEEP = 7, SCALLOP = 0.075, ROWS = 14, add = (g: Geo, m: Mat, shades = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shades; o.receiveShadow = shades; umbrella.add(o); };
  /** The cloth is pulled tight along each rib and dips in between them, more so towards the edge. */
  const canopy = (t: number, a: number) => { const between = Math.abs(Math.sin((a * PANELS) / 2)), r = WIDE * Math.sin((t * Math.PI) / 2 * 0.94) * (1 - SCALLOP * between * t * t); return { x: Math.cos(a) * r, y: TOP - DEEP * t ** 2.2 - 0.5 * between * t * (1 - t) * 2, z: Math.sin(a) * r }; };
  add(tube(ROWS, PANELS * 8, (i, a) => canopy(1 - i / ROWS, a), false, true, true), bagSheets.umbrella.mat, false); // casts no shadow, or his face would always be dark
  const path = (points: Vec[], thick: number, m: Mat, steps = 24) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), steps, thick, 8), m);
  path([V(0, -1, 0), V(0, TOP + 1.8, 0)], 0.2, umbrellaMetal, 1);
  for (let n = 0; n < PANELS; n++) { const a = (n / PANELS) * TURN, at = (t: number) => { const p = canopy(t, a); return V(p.x, p.y - 0.14, p.z); }; path([0.02, 0.25, 0.5, 0.75, 1].map(at), 0.09, umbrellaMetal, 12); path([V(0, TOP - 9, 0), at(0.42)], 0.08, umbrellaMetal, 1); }
  path([[0, 1.6], [0, -1], [0, -4], [0.3, -5.6], [1.5, -6.5], [2.7, -5.7], [2.9, -4.6]].map(([z, y]) => V(0, y, z)), 0.42, caseHandle);
}
/** The same umbrella rolled up, measured from his palm: the hook of its handle above, and the cloth wound round the shaft below. */
export const furled = new THREE.Group(), FURLED = { w: 3, h: 23.5, d: 3, drop: 3 }; furled.visible = false; root.add(furled); {
  const ROWS = 40, FOLDS = 5, WOUND = 2.6 /* radians the folds turn on their way down */, CLOTH = 20.5, TIP = 3, STRAP_AT = 0.3, add = (g: Geo, m: Mat) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; furled.add(o); };
  const wide = (t: number) => lerp(1.45, 0.38, t ** 1.15) * smooth(-0.04, 0.05, t) * (1 - 0.2 * Math.exp(-(((t - STRAP_AT) / 0.035) ** 2))); // pinched in where the strap goes round
  add(tube(ROWS, 60, (i, a) => { const t = i / ROWS, fold = ((((a + WOUND * t) * FOLDS) / TURN) % 1 + 1) % 1, r = wide(t) * (0.84 + 0.2 * fold ** 1.5); return { x: Math.cos(a) * r, y: -FURLED.drop - t * CLOTH, z: Math.sin(a) * r }; }, false, true, true), bagSheets.umbrella.mat);
  const strapY = -FURLED.drop - STRAP_AT * CLOTH, path = (points: Vec[], thick: number, m: Mat) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 32, thick, 10), m);
  { const band = new THREE.CylinderGeometry(wide(STRAP_AT) * 1.12, wide(STRAP_AT) * 1.08, 0.7, 28, 1, true); band.translate(0, strapY, 0); add(band, caseHandle); }
  path([V(0, -FURLED.drop - CLOTH + 0.5, 0), V(0, -FURLED.drop - CLOTH - TIP, 0)], 0.2, umbrellaMetal);
  path([[0, -4], [0, -1.5], [0, 1.4], [0.4, 2.9], [1.6, 3.7], [2.8, 2.9], [3, 1.9]].map(([z, y]) => V(0, y, z)), 0.42, caseHandle);
}
/** Bags carried in his right hand: their size, how far below the hand they start, how far out he holds them, and how much they may tilt. */
export const HELD = { tote: { bag: tote, ...TOTE, reach: 2.4, tilt: 0.6 }, briefcase: { bag: briefcase, ...CASE, reach: 0 /* set in dress(), to just clear his clothes */, tilt: 0.12 }, umbrella: { bag: furled, ...FURLED, reach: 1.4, tilt: 0.6 } };
/** How he holds the umbrella: where his wrist goes, which way his fist points, and which way the shaft leans, in towards his head. */
export const UMBRELLA_HOLD = { wrist: V(-7.6, 46.5, 8), way: V(0, 0.15, 1), side: V(Math.cos(FIST_TURNED), Math.sin(FIST_TURNED), 0) };
/** Back and in are how far it leans, in radians. */
export const holdUmbrella = (back: number, inward: number) => {
  const PALM = V(0.41, -1.5, -0.28);
  umbrella.position.copy(PALM.clone().applyQuaternion(B.hand1.quaternion).add(B.hand1.position)); umbrella.rotation.set(-back, 0, -inward);
};
/** How far his right hand moves out to rest over a messenger bag on that hip. Set in dress(). */
export let overSatchel = 0;
export const setOverSatchel = (to: typeof overSatchel) => { overSatchel = to; };
/** Where a hand can take hold of his bag's strap, high on the left of his chest. Set in dressExtras(). */
export let strapAt: Vec | null = null;
export const setStrapAt = (to: typeof strapAt) => { strapAt = to; };
export const heldBag = () => S.bag === 'tote' || S.bag === 'briefcase' || (S.bag === 'umbrella' && !umbrellaUp()) ? HELD[S.bag] : null;

/** How far the clothes reach out sideways at each height a carried bag hangs at. Set whenever he is dressed. */
export let besideTote: { side: Vec; withLeg: number }[] = [];
export const setBesideTote = (to: typeof besideTote) => { besideTote = to; };
export const GRIP = 2.2, COAT_AIR = 1.9, LEG_AIR = 0.2; // inches from wrist to palm, inches kept between the bag and a swinging coat or a leg
/** Hangs a bag from his right hand. It leans out just enough to clear his leg, or whatever coat he has on. */
export const holdBag = ({ bag, drop, h: tall, d: deep, tilt }: (typeof HELD)['tote']) => {
  const h = B.hand1.position, top = h.y - GRIP; let lean = 0;
  const carried = (bone: 'pelvis' | 'thigh1', side: Vec) => side.clone().sub(J[bone]).applyQuaternion(B[bone].quaternion).add(B[bone].position);
  for (const { side, withLeg } of besideTote) {
    const at = carried('pelvis', side).lerp(carried('thigh1', side), withLeg), down = top - at.y; // a long coat moves partly with the leg
    if (down > drop - 1 && down < drop + tall) lean = Math.max(lean, (h.x - at.x + deep / 2) / Math.max(down, 1));
  }
  bag.position.set(h.x, top, h.z + 0.2); bag.rotation.set(0, 0.06, -Math.asin(Math.min(lean, tilt)));
};
