// Each top, its materials and its tie or scarf.
import { clamp, lerp, smooth } from '../../shared/math.ts';
import { type CoatId, type MidId, type OuterId, type ShirtId, type TeeId, type VestId } from '../../wardrobe/types.ts';
import { materialOf } from '../../wardrobe/state.ts';
import { mat, type Mat, skin, swap, tube } from '../shapes.ts';
import { torsoWeights } from '../figure/body.ts';
import { makeGarment } from '../cloth/garment.ts';
import { ARM_SHEET, board, BODY_SHEET, COAT_SHEET, DUSTER_SHEET, fillWeave, FRONT, SCARF_SHEET, type SheetSize, TURN } from '../art/brushes.ts';
import { paintedSheet } from '../art/sheet.ts';
import { paisley, REF, WOOL } from '../art/patterns.ts';
import { ART } from '../art/garments.ts';
import { type Size } from './shapes.ts';

// Each top: painted sheets, meshes and its own background worker, set up the first time it is worn.
const [RELIEF_SOFT, RELIEF_KNIT] = [0.06, 0.09];
const buttonFace = (color: string, rim: string, thread: string) => {
  const c = board(64, 64), g = c.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, 64, 64); g.strokeStyle = rim; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 23, 0, TURN); g.stroke();
  g.strokeStyle = thread; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 26); g.lineTo(38, 38); g.moveTo(38, 26); g.lineTo(26, 38); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.75)'; for (const [x, y] of [[25, 25], [39, 25], [25, 39], [39, 39]]) { g.beginPath(); g.arc(x, y, 3.4, 0, TURN); g.fill(); }
  const m = mat('#ffffff', 0.35), t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; m.map = t; return m;
};
const liningSheet = (color: string, quilt: string) => {
  const c = board(512, 256), g = c.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, 512, 256); g.strokeStyle = quilt; g.lineWidth = 2; g.setLineDash([4, 2]);
  if (quilt) for (let x = -256; x < 768; x += 32) for (const way of [1, -1]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + way * 256, 256); g.stroke(); }
  const t = new THREE.CanvasTexture(c), m = mat('#ffffff', 0.5); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; m.map = t; m.side = THREE.BackSide; return m;
};
const shearlingLining = liningSheet(WOOL, ''); shearlingLining.roughness = 1;
export type TopItem = TeeId | ShirtId | MidId | VestId | OuterId | CoatId | 'scarf';
const makeTop = (id: string, relief: number, rough: number, wornRough: number, trim?: Mat, lining?: Mat, sheet: SheetSize = BODY_SHEET) => {
  const body = paintedSheet(sheet, ART[id].body, relief, rough, wornRough, !!lining, REF[id]), arm = paintedSheet(ARM_SHEET, ART[id].arm, relief, rough, wornRough, false, REF[id]);
  return { body, arm, key: '', cloth: makeGarment([{ cloth: body.mat, trim, lining }, { cloth: arm.mat, trim: id === 'oxford' ? trim : undefined }, { cloth: arm.mat, trim: id === 'oxford' ? trim : undefined }]) };
};
export const truckerLining = liningSheet('#dcdcdc', ''), fleeceLining = liningSheet('#dcdcdc', ''), choreLining = liningSheet('#dcdcdc', ''), mackinawLining = liningSheet('#dcdcdc', ''), dusterLining = liningSheet('#dcdcdc', ''), fieldLining = liningSheet('#dcdcdc', ''), fieldButtons = buttonFace('#ffffff', '#c4c4c4', '#dedede'), vestLining = liningSheet('#dcdcdc', ''), suitLining = liningSheet('#dcdcdc', ''), fishingLining = liningSheet('#dcdcdc', ''), suitButtons = buttonFace('#ffffff', '#b8b8b8', '#8a8a8a'), vestSnaps = buttonFace('#ffffff', '#c4c4c4', '#dedede'), coatLining = liningSheet('#dcdcdc', ''), blazerLining = liningSheet('#dcdcdc', ''), blazerButtons = buttonFace('#ffffff', '#b8b8b8', '#8a8a8a'), choreButtons = buttonFace('#ffffff', '#c4c4c4', '#dedede'), parkaLining = liningSheet('#dcdcdc', 'rgba(70,30,10,.5)'), coatButtons = buttonFace('#ffffff', '#b8b8b8', '#8a8a8a');
/** The scarf is painted lengthways, so the same sheet covers the loop and both hanging ends. */
const scarfSheet = paintedSheet(SCARF_SHEET, [art => {
  const { w, h } = art.size; fillWeave(art, art.material === 'rib' ? 'rib' : 'jersey', REF.scarf);
  if (art.material === 'check') {
    const CHECK = 128, bands: [number, number, string][] = [[10, 40, 'rgba(10,10,20,.4)'], [70, 6, 'rgba(255,255,255,.55)'], [92, 16, 'rgba(255,255,255,.22)']];
    for (const [at, wide, color] of bands) { art.c.fillStyle = color; for (let x = 0; x < w; x += CHECK) art.c.fillRect(x + at, 0, wide, h); for (let y = 0; y < h; y += CHECK) art.c.fillRect(0, y + at, w, wide); }
  }
  if (art.material === 'paisley') paisley(art, art.tint(REF.scarf), 3.2, [8, 24]);
  const FUZZ = 9000; for (let i = 0; i < FUZZ; i++) { art.c.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.09)'; art.c.fillRect(art.rnd() * w, art.rnd() * h, 4, 1.5); }
}], 0.08, 1, 1, false, REF.scarf);
/** The tie's blade runs up the sheet from its tip. The knot uses the top of it. */
export const tieSheet = paintedSheet(SCARF_SHEET, [art => {
  const { w, h } = art.size, { c, k } = art; fillWeave(art, art.material === 'knit' ? 'rib' : 'twill', REF.tie);
  if (art.material === 'stripe') { const EVERY = 150; for (let y = -w; y < h + w; y += EVERY) for (const [at, thick, color] of [[0, 34, 'rgba(255,255,255,.62)'], [48, 10, 'rgba(0,0,0,.45)']] as const) { c.strokeStyle = color; c.lineWidth = thick; c.beginPath(); c.moveTo(-20, y + at + w * 0.9); c.lineTo(w + 20, y + at); c.stroke(); } }
  if (art.material === 'dot') { const EVERY = 44; c.fillStyle = 'rgba(255,255,255,.85)'; for (let row = 0; row * EVERY < h; row++) for (let x = row % 2 ? EVERY / 2 : 0; x <= w; x += EVERY) { c.beginPath(); c.ellipse(x, row * EVERY, 6, 7, 0, 0, TURN); c.fill(); } }
  if (art.material === 'paisley') paisley(art, art.tint(REF.tie), 1.9, [4.2, 12.6]);
  if (art.material === 'knit') { const ROW = 14; for (let y = 0; y < h; y += ROW) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, y, w, 4); k.fillStyle = '#000'; k.fillRect(0, y, w, 4); } }
}], 0.05, 0.5, 0.5, false, REF.tie);
export const tie = [0, 1, 2].map(() => skin(new THREE.BufferGeometry(), tieSheet.mat));
/** Hangs the tie on a shirt: blade, knot and, without a shirt collar to hide it, the loop round the neck. */
export const layTie = (size: Size, waistY: number, collared: boolean) => {
  const KNOT_TOP = collared ? 59.75 : 58.7, KNOT_LOW = KNOT_TOP - 2.3, TIP = waistY + 0.35, knit = materialOf('tie') === 'knit', WIDEST = knit ? 1.15 : 1.6, POINT = knit ? 0.02 : 1.5, THROAT = 3.3;
  const on = (x: number, y: number, off: number) => { const { rx, rz } = size(Math.min(y, 58)), chest = rz * Math.sqrt(Math.max(0.2, 1 - (x / rx) ** 2)); return { x, y, z: lerp(chest, Math.sqrt(THROAT ** 2 - x * x), smooth(56.6, 59, y)) + off, w: torsoWeights(y) }; };
  const [blade, knot, loop] = tie;
  swap(blade, tube(60, 10, (i, turn) => {
    const v = (turn / TURN) * 2 - 1, up = i / 60, y0 = lerp(TIP, KNOT_LOW + 0.4, up), half = lerp(WIDEST, 0.52, smooth(0.04, 1, up) ** 0.8), y = y0 + POINT * Math.abs(v) * (1 - smooth(0, 0.16, up));
    const dimple = 0.07 * Math.exp(-((v / 0.35) ** 2)) * smooth(0.78, 1, up); return { ...on(v * half, y, 0.25 - 0.12 * v * v - dimple), u: 0.5 + v * 0.45 * (half / WIDEST), v: up * 0.8 };
  }, false, false));
  swap(knot, tube(14, 14, (i, turn) => {
    const v = (turn / TURN) * 2 - 1, up = i / 14, round = Math.sqrt(Math.max(0, 1 - v * v)), ends = Math.sin(clamp(up * 0.86 + 0.07) * Math.PI) ** 0.35, half = lerp(0.6, 0.98, up ** 1.2);
    return { ...on(v * half, lerp(KNOT_LOW, KNOT_TOP, up), 0.02 + 0.5 * round ** 0.7 * ends), u: 0.5 + v * 0.3, v: 0.82 + 0.13 * up };
  }, false, false));
  loop.visible = tie[0].visible && !collared;
  if (!collared) { const R = 2.75; swap(loop, tube(80, 8, (i, turn) => { const a = FRONT + (i / 80) * TURN, out = R + 0.1 * Math.cos(turn); return { x: Math.cos(a) * out, y: 59 - 0.9 * Math.max(0, Math.sin(a)) ** 2 + 0.42 * Math.sin(turn), z: Math.sin(a) * out + 0.25 * Math.max(0, Math.sin(a)), w: [['spine', 1]] }; })); }
};
export const fringeMat = mat('#ffffff', 1), fringe = skin(new THREE.BufferGeometry(), fringeMat);
export const tops: Record<Exclude<TopItem, 'none'>, ReturnType<typeof makeTop>> = {
  tee: makeTop('tee', 0.03, 0.95, 0.95), tank: makeTop('tank', 0.04, 0.95, 0.95),
  oxford: makeTop('oxford', RELIEF_SOFT, 0.88, 0.88, buttonFace('#f3eee3', '#d9d0bf', '#ffffff')),
  cardigan: makeTop('cardigan', RELIEF_KNIT, 1, 1, buttonFace('#4a3020', '#7a5638', '#2c1c12')),
  crewneck: makeTop('crewneck', 0.05, 1, 1),
  fisherman: makeTop('fisherman', 0.2, 1, 1),
  turtleneck: makeTop('turtleneck', 0.03, 0.95, 0.95),
  blazer: makeTop('blazer', RELIEF_SOFT, 0.92, 0.96, blazerButtons, blazerLining),
  chore: makeTop('chore', RELIEF_SOFT, 0.9, 0.95, choreButtons, choreLining),
  barn: makeTop('barn', RELIEF_SOFT, 0.95, 0.95, buttonFace('#5b4029', '#8a6a48', '#2e1f14'), liningSheet('#6f3f34', 'rgba(20,35,60,.55)')),
  mackinaw: makeTop('mackinaw', 0.1, 1, 1, buttonFace('#2b1d16', '#5a4030', '#120b08'), mackinawLining, COAT_SHEET),
  trucker: makeTop('trucker', RELIEF_SOFT, 0.88, 0.94, buttonFace('#c4804a', '#7d4a26', '#e0a56f'), truckerLining),
  field: makeTop('field', RELIEF_SOFT, 0.9, 0.95, fieldButtons, fieldLining),
  bomber: makeTop('bomber', 0.08, 0.4, 0.55, undefined, liningSheet('#e0662a', 'rgba(120,40,10,.55)')),
  leather: makeTop('leather', RELIEF_SOFT, 0.5, 0.36, undefined, liningSheet('#6d3b22', '')),
  shearling: makeTop('shearling', 0.1, 0.55, 0.42, undefined, shearlingLining),
  suit: makeTop('suit', RELIEF_SOFT, 0.92, 0.96, suitButtons, suitLining),
  fishing: makeTop('fishing', RELIEF_SOFT, 0.92, 0.96, undefined, fishingLining),
  quilted: makeTop('quilted', 0.22, 0.5, 0.6, vestSnaps, vestLining),
  hoodie: makeTop('hoodie', 0.05, 1, 1),
  shell: makeTop('shell', 0.05, 0.24, 0.32, undefined, liningSheet('#3a3c45', '')),
  fleece: makeTop('fleece', 0.16, 1, 1, undefined, fleeceLining),
  puffer: makeTop('puffer', 0.08, 0.36, 0.5, undefined, liningSheet('#2b2b31', '')), parka: makeTop('parka', 0.08, 0.5, 0.62, buttonFace('#4a3020', '#7a5638', '#2c1c12'), parkaLining, COAT_SHEET), rain: makeTop('rain', 0.05, 0.62, 0.74, undefined, liningSheet('#8b9098', '')),
  duster: makeTop('duster', 0.03, 0.95, 0.95, undefined, dusterLining, DUSTER_SHEET),
  overcoat: makeTop('overcoat', RELIEF_SOFT, 1, 1, coatButtons, coatLining, COAT_SHEET),
  scarf: { body: scarfSheet, arm: scarfSheet, key: '', cloth: makeGarment([{ cloth: scarfSheet.mat }, { cloth: scarfSheet.mat }, { cloth: scarfSheet.mat }]) },
};
tops.tank.body.mat.alphaTest = 0.5; // its neck and armholes are cut out of the cloth
