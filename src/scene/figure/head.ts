// Head, face and hair, for both pages.
import { DETAIL, PS2 } from '../../shared/version.ts';
import { along, clamp, lerp, smooth } from '../../shared/math.ts';
import { B } from '../stage.ts';
import { type Mat, mat, tube } from '../shapes.ts';
import { eyeMat, hairMat, skinMat } from './body.ts';

export const NECK_SHORTEN = 0.9;
const onHead = (g: InstanceType<typeof THREE.BufferGeometry>, m: Mat, p: number[], s: number[], r = [0, 0, 0]) => {
  const o = new THREE.Mesh(g, m); o.position.set(p[0], p[1] - NECK_SHORTEN, p[2]); o.scale.set(s[0], s[1], s[2]); o.rotation.set(r[0], r[1], r[2]); o.castShadow = true; B.head.add(o); return o;
};
export const ball = new THREE.SphereGeometry(1, ...DETAIL.ball);
for (const s of [1, -1]) onHead(ball, skinMat, [s * 3.35, 5.4, 0.2], [0.45, 1, 0.75]);
/** The ordinary face, made of balls. Returns the eyes, which blink by being squashed. */
const roundFace = () => {
  onHead(ball, skinMat, [0, 5.7, 0.5], [3.35, 4.5, 3.75]);
  onHead(ball, skinMat, [0, 5.1, 4.2], [0.5, 0.7, 0.65]);
  for (const s of [1, -1]) onHead(ball, hairMat, [s * 1.35, 7.15, 3.85], [0.75, 0.17, 0.25], [0, 0, s * -0.12]);
  onHead(ball, eyeMat, [0.15, 3.55, 3.85], [0.75, 0.09, 0.15], [0, 0, 0.08]);
  return [1, -1].map(s => onHead(ball, eyeMat, [s * 1.3, 5.95, 3.92], [0.34, 0.5, 0.2]));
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

  const HALF = 0.5; // an open eye stands at half its full height scale, the same as the round face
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
export const eyes = PS2 ? jrpgFace() : roundFace();
// Hair: one sculpted shell that follows the skull. Short at the sides and back, side-parted, with a swept-up front.
const SKULL = { y: 5.7, z: 0.5, rx: 3.35, ry: 4.5, rz: 3.75 }, HAIR_ROWS = 56, HAIR_COLS = 200;
/** Height of the hairline, moving round from the middle of the forehead (0) past the temple, sideburn and ear to the nape (half a turn). */
const HAIRLINE = [[0, 8.35], [0.45, 8.5], [0.78, 8.2], [0.95, 7.1], [1.06, 5.5], [1.12, 5.15], [1.28, 5.15], [1.36, 6.3], [1.5, 6.75], [1.72, 6.6], [1.88, 5.1], [2.1, 3.8], [2.6, 2.9], [3.15, 2.7]];
const PART_X = 1.7;
const hairShell = (flat: boolean) => tube(HAIR_ROWS, HAIR_COLS, (i, a) => {
  const fromFront = Math.abs(Math.atan2(Math.cos(a), Math.sin(a))), low = Math.asin(clamp((along(HAIRLINE, fromFront) - SKULL.y) / SKULL.ry, -1, 1));
  const t = i / HAIR_ROWS, up = lerp(low, Math.PI / 2, t), x = SKULL.rx * Math.cos(up) * Math.cos(a), y = SKULL.ry * Math.sin(up), z = SKULL.rz * Math.cos(up) * Math.sin(a);
  const nx = x / SKULL.rx ** 2, ny = y / SKULL.ry ** 2, nz = z / SKULL.rz ** 2, len = Math.hypot(nx, ny, nz);
  const crown = smooth(2.2, 3.7, y), edge = 0.25 + 0.75 * smooth(0, 0.1, t);
  let thick = 0.2, sweep = 0;
  if (!flat) {
    const front = smooth(-1, 2.6, z), part = Math.exp(-(((x - PART_X) / 0.22) ** 2)) * smooth(-1.6, 0.4, z);
    // Locks run back from the forehead, leaning away from the part; at the sides they are finer and combed down
    const across = x + 0.32 * z + 0.25 * Math.sin(z * 1.1), locks = 0.1 * Math.abs(Math.sin(across * 2.3)) + 0.05 * Math.sin(across * 7.5 + z * 0.6), fine = 0.025 * Math.sin(a * 46 + y * 1.3);
    thick = lerp(0.24 + fine, 0.72 + 0.75 * front * (1 - smooth(PART_X - 1.6, PART_X + 0.4, x)) + locks * 1.5, crown) - 0.5 * part * crown;
    sweep = 0.45 * crown * front;
  }
  const d = (Math.max(0.1, thick) * edge) / len;
  return { x: x + nx * d - sweep * 0.8, y: SKULL.y + y + ny * d, z: SKULL.z + z + nz * d - sweep * 0.3 };
});
export const [hair, hairUnderHat] = [false, true].map(flat => onHead(hairShell(flat), hairMat, [0, 0, 0], [1, 1, 1]));
