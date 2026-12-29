// Head, face and hair, for both pages.
import { DETAIL, PS2 } from '../../shared/version.ts';
import { along, clamp, lerp, smooth } from '../../shared/math.ts';
import { B, V } from '../stage.ts';
import { type Mat, mat, tube } from '../shapes.ts';
import { eyeMat, hairMat, skinMat } from './body.ts';

export const NECK_SHORTEN = 0.9;
/** An oval the size of his head. Hats and hair are made to fit it. */
const SKULL = { y: 5.7, z: 0.5, rx: 3.35, ry: 4.5, rz: 3.75 };
/** The lower half of his head: inches from the middle down to the chin, how full it is and how square seen from above (2 is an oval, more is boxier), and how far the cheeks swell, as a share of its width. */
const JAW = PS2 ? { long: SKULL.ry, full: 2, square: 2, cheeks: 0 } : { long: 3.7, full: 2.3, square: 2.1, cheeks: 0.04 };
/** The surface of his head: a point at an angle up from its middle and round from his left. At the hat line it is always an oval, so hats fit. */
const skullAt = (up: number, a: number) => {
  const OVAL = 2, CHEEK_Y = -1.7, CHEEK_TALL = 1.7, HAT_LOW = 0.6, HAT_HIGH = 1.7; // heights from the middle of the head
  const rise = Math.sin(up), ry = rise < 0 ? JAW.long : SKULL.ry, y = ry * rise, full = rise < 0 ? JAW.full : OVAL;
  const square = lerp(JAW.square, OVAL, smooth(HAT_LOW, HAT_HIGH, y)), c = Math.cos(a), s = Math.sin(a), corner = (Math.abs(c) ** square + Math.abs(s) ** square) ** (-1 / square);
  const wide = Math.max(0, 1 - Math.abs(rise) ** full) ** (1 / full) * corner, swell = 1 + JAW.cheeks * Math.exp(-(((y - CHEEK_Y) / CHEEK_TALL) ** 2));
  return { x: SKULL.rx * wide * swell * c, y, z: SKULL.rz * wide * lerp(1, swell, 0.5) * s, ry };
};
/** Everything on his head, hats and glasses included, so they all change size together. */
export const headGroup = new THREE.Group(); B.head.add(headGroup);
if (!PS2) { // sized from the chin, which sits low for a short neck
  const SIZE = 1.06, CHIN_Y = -0.3; // the chin's height above the neck joint, in inches
  headGroup.scale.setScalar(SIZE); headGroup.position.set(0, CHIN_Y - (SKULL.y - JAW.long - NECK_SHORTEN) * SIZE, SKULL.z * (1 - SIZE));
}
const onHead = (g: InstanceType<typeof THREE.BufferGeometry>, m: Mat, p: number[], s: number[], r = [0, 0, 0]) => {
  const o = new THREE.Mesh(g, m); o.position.set(p[0], p[1] - NECK_SHORTEN, p[2]); o.scale.set(s[0], s[1], s[2]); o.rotation.set(r[0], r[1], r[2]); o.castShadow = true; headGroup.add(o); return o;
};
export const ball = new THREE.SphereGeometry(1, ...DETAIL.ball);
if (PS2) for (const s of [1, -1]) onHead(ball, skinMat, [s * 3.35, 5.4, 0.2], [0.45, 1, 0.75]);
/** The ordinary face: a soft bean with a button nose and a small smile. Returns the eyes, which blink by being squashed. */
const beanFace = () => {
  const ROWS = 48, COLS = 64;
  onHead(tube(ROWS, COLS, (i, a) => { const q = skullAt(lerp(-Math.PI / 2, Math.PI / 2, i / ROWS), a); return { x: q.x, y: SKULL.y + q.y, z: SKULL.z + q.z }; }), skinMat, [0, 0, 0], [1, 1, 1]);
  const upTo = (y: number) => Math.asin(clamp((y - SKULL.y) / (y < SKULL.y ? JAW.long : SKULL.ry), -1, 1));
  /** How far forward the face is at a point, found by halving the angle it could be at. */
  const surface = (x: number, y: number) => { let low = 0, high = Math.PI / 2; const up = upTo(y), HALVINGS = 24; for (let i = 0; i < HALVINGS; i++) { const a = (low + high) / 2; if (skullAt(up, a).x > Math.abs(x)) low = a; else high = a; } return SKULL.z + skullAt(up, high).z; };
  /** A soft line drawn on the face, with round ends. */
  const stroke = (x: number, y: number, wide: number, thick: number, rise: (t: number) => number, m: Mat) => {
    const STEPS = 12, ROUND = 10, PROUD = 0.35 /* share of its thickness that it stands off the face */, pts = Array.from({ length: STEPS + 1 }, (_, i) => { const t = (i / STEPS) * 2 - 1, px = x + t * wide, py = y + rise(t); return V(px, py, surface(px, py) + thick * PROUD); });
    onHead(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), STEPS * 2, thick, ROUND), m, [0, 0, 0], [1, 1, 1]);
    for (const end of [pts[0], pts[STEPS]]) onHead(ball, m, [end.x, end.y, end.z], [thick, thick, thick]);
  };
  const EAR_Y = 5.3, EAR_X = skullAt(upTo(EAR_Y), 0).x, ARCH = 0.14, TILT = 0.06; // how far the brows curve, and drop towards the outside
  for (const s of [1, -1]) {
    onHead(ball, skinMat, [s * EAR_X, EAR_Y, 0.2], [0.5, 0.85, 0.7]);
    stroke(s * 1.35, 7.05, 0.62, 0.15, t => ARCH * (1 - t * t) - s * t * TILT, hairMat);
  }
  onHead(ball, skinMat, [0, 4.8, surface(0, 4.8) + 0.16], [0.46, 0.42, 0.45]);
  const SMILE = 0.2; stroke(0, 3.65, 0.75, 0.075, t => SMILE * t * t, eyeMat); // inches the corners turn up
  const EYE_X = 1.35, EYE_Y = 5.7, OPEN = 0.5, EYE_TALL = 0.46, eyeBall = ball.clone().scale(1, EYE_TALL / OPEN, 1); // an open eye stands at half its full height scale
  return [1, -1].map(s => onHead(eyeBall, eyeMat, [s * EYE_X, EYE_Y, surface(EYE_X, EYE_Y)], [0.33, OPEN, 0.16]));
};
/** The PS2 face, after the role-playing games of the time: a narrow jaw and pointed chin in few polygons, with the eyes, brows and mouth painted on small patches that follow the surface. */
const jrpgFace = () => {
  // From under the chin to the crown: [height at the front, height at the back, half width, front, back]. The jaw line rises towards the ears.
  const RINGS = [[2.15, 2.5, 1, 1.6, -1], [1.5, 2.75, 1.05, 3.45, -1.9], [1.8, 3.2, 1.75, 3.86, -2.7], [2.7, 3.9, 2.6, 3.9, -3], [3.7, 4.6, 2.98, 3.88, -3.1], [4.7, 5.2, 3.16, 3.92, -3.12], [5.6, 5.8, 3.24, 3.78, -3.15], [6.4, 6.4, 3.2, 3.74, -3.12], [7.1, 7.1, 3.12, 4, -3], [8.2, 8.2, 2.72, 3.5, -2.5], [9.3, 9.3, 1.95, 2.62, -1.7], [10, 10, 0.95, 1.5, -0.5], [10.2, 10.2, 0.01, 0.5, 0.49]];
  const SIDES = 20, MIDDLE = 0.4, FLAT = 0.8; // below 1, the front of the face is flatter and turns the corner at the cheekbones
  const bow = (v: number) => Math.sign(v) * Math.abs(v) ** FLAT;
  onHead(tube(RINGS.length - 1, SIDES, (i, a) => {
    const [low, high, wide, front, back] = RINGS[i], z = Math.sin(a), ahead = z > 0;
    return { x: wide * (ahead ? bow(Math.cos(a)) : Math.cos(a)), y: lerp(high, low, (1 + z) / 2), z: MIDDLE + (ahead ? (front - MIDDLE) * z ** FLAT : (MIDDLE - back) * z) };
  }, false, true, true), skinMat, [0, 0, 0], [1, 1, 1]);
  /** How far forward the face is at a point. */
  const surface = (x: number, y: number) => { const at = (k: number) => along(RINGS.slice(1).map(r => [r[0], r[k]]), y), c = Math.min(1, Math.abs(x) / at(2)) ** (1 / FLAT); return MIDDLE + (at(3) - MIDDLE) * Math.sqrt(1 - c * c) ** FLAT; };

  // Nose: a wedge with a sharp bridge, a small tip and an underside
  const bridge = [0, 6.1, surface(0, 6.1) - 0.05], tip = [0, 4.4, 4.5], under = [0, 4.2, surface(0, 4.2) - 0.05], wing = (s: number) => [s * 0.42, 4.32, surface(0.42, 4.32) - 0.05];
  const nose = new THREE.BufferGeometry(); nose.setAttribute('position', new THREE.Float32BufferAttribute([bridge, wing(-1), tip, bridge, tip, wing(1), wing(-1), under, tip, tip, under, wing(1)].flat(), 3)); nose.computeVertexNormals();
  onHead(nose, skinMat, [0, 0, 0], [1, 1, 1]);

  const HALF = 0.5; // an open eye stands at half its full height scale, the same as the bean face
  const patch = (x: number, y: number, wide: number, tall: number, pixels: [number, number], draw: (g: CanvasRenderingContext2D) => void, side = 1) => {
    const c = document.createElement('canvas'); [c.width, c.height] = pixels; draw(c.getContext('2d')!);
    const m = mat('#ffffff', 1), t = new THREE.CanvasTexture(c), CLEAR = 0.05, CELLS = 6; t.encoding = THREE.sRGBEncoding; m.map = t; m.alphaTest = 0.5;
    const g = new THREE.PlaneGeometry(wide, tall, CELLS, CELLS), at = g.getAttribute('position'), uv = g.getAttribute('uv'), z0 = surface(x, y);
    for (let i = 0; i < at.count; i++) { at.setZ(i, surface(x + at.getX(i), y + at.getY(i)) - z0); if (side < 0) uv.setX(i, 1 - uv.getX(i)); }
    g.computeVertexNormals(); g.scale(1, 1 / HALF, 1);
    const o = onHead(g, m, [x, y, z0 + CLEAR], [1, HALF, 1]); o.castShadow = false; return o;
  };
  const INK = '#1d1114', IRIS = ['#123a5c', '#2f86b8', '#8fe0ea'], path = (g: CanvasRenderingContext2D, d: string, color: string, width = 0) => { const p = new Path2D(d); if (d.endsWith('Z')) { g.fillStyle = color; g.fill(p); } if (width) { g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.stroke(p); } };
  // Drawn with the outer corner on the right, then flipped for his other eye
  const eye = (side: number) => (g: CanvasRenderingContext2D) => {
    const white = 'M12 66Q34 32 78 32Q110 38 117 62Q104 98 66 101Q28 97 12 66Z', dot = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    path(g, white, '#f4f1f3'); g.save(); g.clip(new Path2D(white));
    const shade = g.createLinearGradient(0, 30, 0, 102); IRIS.forEach((color, i) => shade.addColorStop(i / 2, color));
    dot(63, 66, 27, 37, INK); dot(63, 67, 23, 33, shade); dot(63, 64, 10, 16, '#0b1620'); path(g, 'M10 58Q40 30 80 32Q112 38 120 60', '#1d111455', 20);
    dot(63 - side * 11, 50, 8, 9, '#ffffff'); dot(63 + side * 9, 84, 4, 5, '#d8fbff'); g.restore();
    path(g, 'M8 68Q32 28 78 27Q110 32 122 54Q112 44 78 40Q38 40 8 68Z', INK, 3); path(g, 'M52 103Q92 102 112 76', INK, 4);
  };
  const HAIR = '#2b1a18';
  for (const s of [1, -1]) patch(s * 1.45, 7.12, 1.8, 0.55, [128, 40], g => path(g, 'M6 32Q50 12 124 12Q70 20 10 38Z', HAIR, 5), s);
  patch(0, 2.95, 1.5, 0.42, [128, 36], g => { path(g, 'M22 13Q64 20 106 13', '#6e342c', 5); path(g, 'M50 29Q64 32 78 29', '#a8694f', 4); });
  return [1, -1].map(s => patch(s * 1.42, 5.8, 2.1, 1.85, [128, 128], eye(s), s));
};
export const eyes = PS2 ? jrpgFace() : beanFace();
// Hair: one sculpted shell that follows the skull. Short at the sides and back, side-parted, with a swept-up front.
const HAIR_ROWS = 56, HAIR_COLS = 200;
/** Height of the hairline, moving round from the middle of the forehead (0) past the temple, sideburn and ear to the nape (half a turn). */
const HAIRLINE = [[0, 8.35], [0.45, 8.5], [0.78, 8.2], [0.95, 7.1], [1.06, 5.5], [1.12, 5.15], [1.28, 5.15], [1.36, 6.3], [1.5, 6.75], [1.72, 6.6], [1.88, 5.1], [2.1, 3.8], [2.6, 2.9], [3.15, 2.7]];
const PART_X = 1.7;
const hairShell = (flat: boolean) => tube(HAIR_ROWS, HAIR_COLS, (i, a) => {
  const fromFront = Math.abs(Math.atan2(Math.cos(a), Math.sin(a))), low = Math.asin(clamp((along(HAIRLINE, fromFront) - SKULL.y) / SKULL.ry, -1, 1));
  const t = i / HAIR_ROWS, up = lerp(low, Math.PI / 2, t), { x, y, z, ry } = skullAt(up, a);
  const nx = x / SKULL.rx ** 2, ny = y / ry ** 2, nz = z / SKULL.rz ** 2, len = Math.hypot(nx, ny, nz);
  const crown = smooth(2.2, 3.7, y), edge = 0.25 + 0.75 * smooth(0, 0.1, t);
  let thick = 0.2, sweep = 0;
  if (!flat) {
    const front = smooth(-1, 2.6, z), part = Math.exp(-(((x - PART_X) / 0.22) ** 2)) * smooth(-1.6, 0.4, z);
    // Locks run back from the forehead, leaning away from the part; at the sides they are finer and combed down
    const STRANDS = PS2 ? 1 : 0; // the bean face has plain, smooth hair
    const across = x + 0.32 * z + 0.25 * Math.sin(z * 1.1), locks = STRANDS * (0.1 * Math.abs(Math.sin(across * 2.3)) + 0.05 * Math.sin(across * 7.5 + z * 0.6)), fine = STRANDS * 0.025 * Math.sin(a * 46 + y * 1.3);
    thick = lerp(0.24 + fine, 0.72 + 0.75 * front * (1 - smooth(PART_X - 1.6, PART_X + 0.4, x)) + locks * 1.5, crown) - 0.5 * part * crown;
    sweep = 0.45 * crown * front;
  }
  const d = (Math.max(0.1, thick) * edge) / len;
  return { x: x + nx * d - sweep * 0.8, y: SKULL.y + y + ny * d, z: SKULL.z + z + nz * d - sweep * 0.3 };
});
export const [hair, hairUnderHat] = [false, true].map(flat => onHead(hairShell(flat), hairMat, [0, 0, 0], [1, 1, 1]));
