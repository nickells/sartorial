// Wristwatches, worn on his left wrist.
import { DETAIL } from '../../shared/version.ts';
import { type WatchId } from '../../wardrobe/types.ts';
import { colorOf, S } from '../../wardrobe/state.ts';
import { hueOf } from '../../wardrobe/outfits.ts';
import { B, J, V } from '../stage.ts';
import { mat } from '../shapes.ts';
import { board, TURN } from '../art/brushes.ts';
import { buckleShape } from './belt.ts';

const WRIST = 1.14 /* inside of the strap, just clear of his wrist */, THICK = 0.09, DIAL_PIXELS = 256;
const steel = new THREE.MeshStandardMaterial({ color: '#b9bec6', roughness: 0.28, metalness: 0.5 }), gold = new THREE.MeshStandardMaterial({ color: '#cfa04a', roughness: 0.28, metalness: 0.5 }), leather = mat('#6b3a20', 0.6), resin = mat('#1d1e22', 0.55);
/** The painted face, drawn again whenever its color changes. */
const face = () => { const c = board(DIAL_PIXELS, DIAL_PIXELS), map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding; map.anisotropy = 8; return { c, map, mat: new THREE.MeshStandardMaterial({ map, roughness: 0.35 }) }; };
const faces = { dress: face(), diver: face(), digital: face() };
/** Steel links, as dark gaps across the bracelet and between its three rows. */
const linked = (() => {
  const c = board(32, 32), g = c.getContext('2d')!, LINKS = 30; g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 32); g.fillStyle = 'rgba(20,22,30,.6)'; g.fillRect(0, 0, 5, 32); g.fillRect(0, 9, 32, 2); g.fillRect(0, 21, 32, 2);
  const map = new THREE.CanvasTexture(c); map.wrapS = THREE.RepeatWrapping; map.repeat.set(LINKS, 1); map.encoding = THREE.sRGBEncoding; const m = steel.clone(); m.map = map; return m;
})();
export const watchMats = [steel, gold, leather, linked, faces.dress.mat, faces.diver.mat, resin, faces.digital.mat];

const ROUND = DETAIL.polygons ? 20 : 48;
const make = (id: Exclude<WatchId, 'none'>, { radius, deep, wide, metal, band }: { /** Of the case. */ radius: number; deep: number; /** Width of the strap. */ wide: number; metal: InstanceType<typeof THREE.Material>; band: InstanceType<typeof THREE.Material> }) => {
  const watch = new THREE.Group(), front = new THREE.Group(), add = (to: InstanceType<typeof THREE.Group>, g: InstanceType<typeof THREE.BufferGeometry>, m: InstanceType<typeof THREE.Material>) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const h = wide / 2, EDGE = 0.04; add(watch, new THREE.LatheGeometry([[WRIST, -h], [WRIST + THICK, -h + EDGE], [WRIST + THICK, h - EDGE], [WRIST, h]].map(([x, y]) => new THREE.Vector2(x, y)), ROUND), band);
  // The case is built facing forward, then turned so its 12 points up his arm when he reads it: 3 is nearest his hand
  front.applyMatrix4(new THREE.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, -1), V(1, 0, 0)).setPosition(WRIST - 0.04, 0, 0)); watch.add(front);
  if (id === 'digital') {
    // A flat resin block with its corners cut off, a screen, and two buttons on one side and one on the other
    const CUT = 0.24, SUNK = 0.16 /* set back into the strap, so its ends meet his wrist */, TALL = 1.06, w = radius, t = radius * TALL, SCREEN = 1.64, BEVEL = 0.05;
    const outline = new THREE.Shape([[w - CUT, -t], [w, -t + CUT], [w, t - CUT], [w - CUT, t], [CUT - w, t], [-w, t - CUT], [-w, CUT - t], [CUT - w, -t]].map(([x, y]) => new THREE.Vector2(x, y)));
    add(front, new THREE.ExtrudeGeometry(outline, { depth: deep + SUNK - BEVEL, bevelThickness: BEVEL, bevelSize: BEVEL, bevelOffset: -BEVEL, bevelSegments: 2 }).translate(0, 0, -SUNK), metal);
    add(front, new THREE.PlaneGeometry(w * SCREEN, t * SCREEN).translate(0, 0, deep + 0.012), faces[id].mat);
    for (const [x, y] of [[1, -0.4], [-1, -0.4], [-1, 0.4]]) add(front, new THREE.BoxGeometry(0.08, 0.17, 0.09).translate(x * w, y, deep * 0.45), steel);
  } else {
    add(front, new THREE.CylinderGeometry(radius * 0.94, radius, deep, ROUND).rotateX(Math.PI / 2).translate(0, 0, deep / 2), metal);
    add(front, new THREE.TorusGeometry(radius * 0.93, 0.045, 8, ROUND).translate(0, 0, deep), metal);
    add(front, new THREE.CircleGeometry(radius * 0.92, ROUND).translate(0, 0, deep + 0.015), faces[id].mat);
    add(front, new THREE.CylinderGeometry(0.085, 0.085, 0.14, 12).rotateZ(Math.PI / 2).translate(radius + 0.05, 0, deep / 2), metal); // the crown
    for (const s of [1, -1]) for (const side of [1, -1]) add(front, new THREE.BoxGeometry(0.1, 0.3, deep * 0.7).translate(side * (h + 0.03), s * radius * 0.93, deep * 0.3), metal); // lugs that hold the strap
  }
  if (id !== 'diver') add(watch, buckleShape(wide * 0.8, wide + 0.12, 0.07), id === 'dress' ? metal : steel).applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-WRIST - THICK, 0, 0));
  const FACING = -0.6; watch.rotation.y = FACING; // on the back of his wrist, turned like his hand
  watch.visible = false; B.fore0.add(watch); return watch;
};
export const watches = { dress: make('dress', { radius: 0.66, deep: 0.2, wide: 0.62, metal: gold, band: leather }), diver: make('diver', { radius: 0.76, deep: 0.27, wide: 0.7, metal: steel, band: linked }), digital: make('digital', { radius: 0.62, deep: 0.2, wide: 0.72, metal: resin, band: resin }) };

/** Puts the watch on. A long sleeve comes down over the wrist, so there it sits lower and peeks out from the cuff. */
export const strapWatch = (longSleeves: boolean) => {
  const BARE_Y = 36.7, CUFFED_Y = 35.05;
  for (const [id, w] of Object.entries(watches)) { w.visible = id === S.watch; w.position.y = (longSleeves ? CUFFED_Y : BARE_Y) - J.fore0.y; }
};
/** Which bars of a digital 8 light up for each digit: top, the two on the right, bottom, the two on the left, middle. */
const BARS: Record<string, string> = { 0: '1111110', 1: '0110000', 8: '1111111' };
const paintDigits = (g: CanvasRenderingContext2D) => {
  const INK = '#22261f', box = (x: number, y: number, w: number, h: number, style: string) => { g.fillStyle = style; g.fillRect(x, y, w, h); }, words = (text: string, x: number, y: number, size: number, style: string) => { g.fillStyle = style; g.font = `700 ${size}px Arial, sans-serif`; g.textAlign = 'center'; g.fillText(text, x, y); };
  box(0, 0, DIAL_PIXELS, DIAL_PIXELS, '#15161a'); g.strokeStyle = '#3f74c4'; g.lineWidth = 5; g.strokeRect(12, 12, 232, 232); words('ALARM CHRONO', 128, 46, 21, '#e9e7dc'); words('WATER RESIST', 128, 228, 20, '#d9a53c');
  box(24, 64, 208, 134, '#a9b29a'); words('SU 24', 172, 94, 26, INK);
  const digit = (n: string, x: number, y: number, w: number, h: number, thick: number) => [[0, 0, w, thick], [w - thick, 0, thick, h / 2], [w - thick, h / 2, thick, h / 2], [0, h - thick, w, thick], [0, h / 2, thick, h / 2], [0, 0, thick, h / 2], [0, (h - thick) / 2, w, thick]].forEach(([dx, dy, dw, dh], i) => { const GAP = 1.5; if (BARS[n][i] === '1') box(x + dx + GAP, y + dy + GAP, dw - 2 * GAP, dh - 2 * GAP, INK); });
  [...'1008'].forEach((n, i) => digit(n, [22, 70, 130, 180][i], 108, 40, 76, 10)); for (const y of [130, 158]) box(117, y, 8, 8, INK);
};
let shown = '';
export const paintWatch = () => {
  if (S.watch === 'none') return; const id = S.watch, color = colorOf(id); if (shown === id + color) return; shown = id + color;
  if (id === 'dress') leather.color.set(color);
  const { c, map } = faces[id], g = c.getContext('2d')!; if (id === 'digital') { resin.color.set(color); paintDigits(g); map.needsUpdate = true; return; }
  const R = DIAL_PIXELS / 2, diver = id === 'diver', dial = diver ? color : '#f1ead9', PALE = 0.6, ink = hueOf(dial).light > PALE ? '#23232a' : '#f2f0e8', inner = diver ? 0.72 : 0.94;
  const ray = (turn: number, from: number, to: number, width: number, style: string) => { const x = Math.sin(turn * TURN), y = -Math.cos(turn * TURN); g.strokeStyle = style; g.lineWidth = width; g.lineCap = 'round'; g.beginPath(); g.moveTo(R + x * from * R, R + y * from * R); g.lineTo(R + x * to * R, R + y * to * R); g.stroke(); };
  g.fillStyle = dial; g.fillRect(0, 0, c.width, c.height);
  if (diver) { for (let i = 0; i < 12; i++) ray(i / 12, 0.82, 0.92, i % 3 ? 5 : 10, ink); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 7; g.beginPath(); g.arc(R, R, 0.75 * R, 0, TURN); g.stroke(); } // the turning ring
  for (let i = 0; i < 12; i++) if (diver) { g.fillStyle = ink; g.beginPath(); g.arc(R + Math.sin((i / 12) * TURN) * 0.6 * R, R - Math.cos((i / 12) * TURN) * 0.6 * R, i % 3 ? 8 : 12, 0, TURN); g.fill(); } else ray(i / 12, 0.74, 0.88, i % 3 ? 4 : 8, '#8a6a32');
  const TEN_PAST_TEN = [(10 + 10 / 60) / 12, 10 / 60]; // where watches are always set in pictures
  ray(TEN_PAST_TEN[0], 0, inner * 0.52, diver ? 15 : 10, ink); ray(TEN_PAST_TEN[1], 0, inner * 0.8, diver ? 11 : 7, ink); if (diver) ray(0.58, 0, 0.6, 4, '#d9622b');
  g.fillStyle = ink; g.beginPath(); g.arc(R, R, 11, 0, TURN); g.fill(); map.needsUpdate = true;
};
