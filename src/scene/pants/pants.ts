// The shape of the pants, and the legs under them.
import { along, clamp, lerp, smooth } from '../../shared/math.ts';
import { HIP_X, KNEE_Y } from '../../shared/body.ts';
import { type Cut, type Fabric, type ShoeId } from '../../wardrobe/types.ts';
import { CUFF_TOP_Y, fit, LEG_RADIUS, TURN_UP } from '../../wardrobe/fit.ts';
import { hemArch, shoePush } from '../cloth/solver.ts';
import { names } from '../stage.ts';
import { mat, planning, skin, tube } from '../shapes.ts';
import { legWeights, skinMat } from '../figure/body.ts';
import { shoeHull } from '../shoes/outline.ts';
import { bandMat, cargoPocket, ghostMat, legMats, pleatsFor } from './fades.ts';
import { makeGarment, makePiece } from '../cloth/garment.ts';

const PANTS_ROWS = 104, PANTS_COLS = 64, FOLD_HEIGHT = 2.3, FOLD_DEEPEST = 0.8, FOLD_ZONE = 8; // folds above the shoe: how far apart, how deep and how high up the leg at most, in inches
const PLEAT_DEPTH = 0.34, PLEAT_WIDTH = 1.15, CREASE_WIDTH = 0.13;
export const pantsLeg = (c: Cut, fabric: Fabric, shoe: ShoeId, n: number, folds = true) => {
  const f = fit(c, shoe), stackZone = Math.min(FOLD_ZONE, 2.5 + f.excess), pleats = pleatsFor(f), hull = f.tucked ? null : shoeHull(shoe);
  const shift = new Float32Array(PANTS_COLS * 3);
  if (hull) {
    const edge = new Float32Array(PANTS_COLS * 3), s = f.section(f.hemY), out = [0, 0, 0];
    for (let j = 0; j < PANTS_COLS; j++) { const a = (j / PANTS_COLS) * Math.PI * 2; edge.set([s.cx + Math.cos(a) * s.rx, f.hemY, Math.sin(a) * s.rz], j * 3); if (shoePush(hull, edge[j * 3] - HIP_X, f.hemY, edge[j * 3 + 2], out, true)) shift.set(out, j * 3); }
    hemArch(shift, edge, PANTS_COLS);
  }
  return tube(PANTS_ROWS, PANTS_COLS, (i, a) => {
    const h = lerp(f.hemY, f.waistY, i / PANTS_ROWS), s = f.section(h), side = n * 1.7;
    const ease = Math.max(0, f.radius(h) - along(LEG_RADIUS, h)), below = 1 - smooth(24, 34, h);
    // Spare length piles up in folds above the shoe.
    const pile = Math.min(FOLD_DEEPEST, 0.13 * f.excess * lerp(1, 1.8, smooth(2.5, 5, f.excess))) * (f.cinched ? 0.45 : 1) /* a few spare inches barely show; much more than that piles up */ * (1 - smooth(f.hemY, f.hemY + stackZone, h)), up = h - f.hemY;
    // Each fold slants and fades out part of the way round, deepest at the front where the cloth meets the shoe, so they never close into rings.
    const fades = 0.55 + 0.45 * Math.sin(a * 2 + up * 0.9 + side), front = 0.7 + 0.3 * Math.sin(a);
    let d = pile * Math.sin((up / (FOLD_HEIGHT + 0.12 * up)) * Math.PI * 2 + 1.5 * Math.cos(a + side) + 0.8 * Math.sin(a * 2 + side)) * fades * front;
    // Soft cloth with room in it hangs in long vertical ripples.
    d += ease * fabric.drape * 0.075 * below * Math.cos(a * 5 + side + h * 0.05);
    // Small creases behind the knee and at the hip, plus all-over crinkle for crisp cloth.
    const crease = Math.exp(-((h - KNEE_Y) ** 2) / 14) + 0.8 * Math.exp(-((h - f.crotchY) ** 2) / 9);
    d += 0.09 * crease * Math.sin(h * 2.6 + Math.cos(a) * 3 + side);
    d += 0.05 * fabric.crinkle * below * (Math.sin(h * 1.7 + a * 4 + side) + Math.sin(h * 2.9 - a * 3)) * 0.7;
    // Whiskers: creases that fan out from the crotch across the front of the hip.
    const wx = Math.max(0.2, s.cx + Math.cos(a) * s.rx), wy = h - (f.crotchY - 0.8), fan = Math.atan2(wy, wx), reach = Math.hypot(wx, wy);
    const WHISKERS_PER_RADIAN = 2.7;
    const ridge = Math.pow(0.5 + 0.5 * Math.cos(fan * WHISKERS_PER_RADIAN * Math.PI * 2 + 0.7 * Math.sin(reach * 0.8 + side)), 1.6) - 0.36;
    const whisker = ridge * smooth(0.1, 0.55, Math.sin(a)) * smooth(1.8, 3.4, reach) * (1 - smooth(6, 9, reach)) * smooth(-1.2, -0.8, fan) * (1 - smooth(0.7, 1.05, fan));
    // Honeycombs: crossing creases behind the knee.
    const back = a - Math.PI * 1.5, HONEYCOMB_PITCH = 2.7;
    const comb = Math.max(Math.cos(h * HONEYCOMB_PITCH + back * 2.4), Math.cos(h * HONEYCOMB_PITCH - back * 2.4)) - 0.4;
    const honeycomb = comb * smooth(0.15, 0.6, -Math.sin(a)) * Math.exp(-((h - KNEE_Y) ** 2) / 11);
    const snug = 1 / (1 + ease * 0.5); // close-fitting pants crease harder
    // The fine lines are painted on; these shallow ridges only tell the cloth where to start folding.
    d += fabric.crease * snug * (0.13 * whisker + 0.09 * honeycomb);
    if (fabric.gym) d += 0.4 * (1 - smooth(f.hemY, f.crotchY, h)) + 0.07 * Math.cos(a * 16) * smooth(f.waistY - 5, f.waistY - 1.6, h); // loose at the leg, gathered under the elastic
    let pressed = 0;
    if (fabric.pleats) {
      const ridge2 = (at: number) => Math.exp(-(((a - at) / CREASE_WIDTH) ** 2));
      pressed = 0.24 * (ridge2(Math.PI / 2) * (1 - smooth(26, 28, h)) + ridge2(Math.PI * 1.5) * (1 - smooth(28, 32, h)));
      const x0 = s.cx + Math.cos(a) * s.rx;
      if (Math.sin(a) > 0) for (const [from, to, end] of pleats) {
        const low = f.crotchY + end, t = clamp((h - low) / (f.waistY - 1.5 - low)), past = x0 - lerp(to, from, t);
        // Cloth steps up sharply at the fold, then slopes back down to the next one.
        if (past > 0 && past < PLEAT_WIDTH) pressed += PLEAT_DEPTH * smooth(0, 0.7, t) * (1 - past / PLEAT_WIDTH);
      }
    }
    // Tucked into a snow boot, the last few inches lie flat and move with the shin.
    const free = f.tucked ? smooth(CUFF_TOP_Y - 0.1, CUFF_TOP_Y + 2.5, h) : 1;
    d = (folds ? d + pressed : pressed) * free;
    if (fabric.pockets) { // the pockets stand out like flat boxes
      const { top, low, mid, half } = cargoPocket(c, f), away = Math.abs(Math.atan2(Math.sin(a - mid), Math.cos(a - mid))), DEEP = 0.5;
      d += DEEP * (1 - smooth(half - 0.02, half + 0.14, away)) * smooth(low - 0.3, low + 0.3, h) * (1 - smooth(top, top + 0.7, h));
    }
    // A rolled cuff is two more layers of cloth: it stands out from the leg and barely folds.
    const CUFF_THICK = 0.2, cuffTop = f.hemY + TURN_UP, onCuff = f.cuffed ? 1 - smooth(cuffTop - 0.1, cuffTop + 0.25, h) : 0;
    d = d * (1 - 0.7 * onCuff) + CUFF_THICK * onCuff;
    let x = s.cx + Math.cos(a) * (s.rx + d), y = h, z = Math.sin(a) * (s.rz + d);
    const GAP = 0.12 * (1 - smooth(f.crotchY - 4, f.crotchY - 1, h)); // keeps the two legs from passing through each other
    x = Math.max(GAP, x);
    if (hull) {
      // The dip: the edge rides over or around the shoe, and the cloth above eases back to its own line.
      const j = (Math.round((a / (Math.PI * 2)) * PANTS_COLS) % PANTS_COLS) * 3, [sx, sy, sz] = shift.subarray(j, j + 3), above = h - f.hemY - (f.cuffed ? TURN_UP : 0), EASE_OUT = 12, w = 1 - smooth(0, EASE_OUT, above);
      x += sx * w; y += sy * (1 - smooth(0, Math.max(4, Math.hypot(sx, sy, sz) * 3), above)); z += sz * w;
      const out = [0, 0, 0]; if (shoePush(hull, x - HIP_X, y, z, out)) { x += out[0]; y += out[1]; z += out[2]; }
    }
    const cloth = f.tucked ? 0 : 1 - smooth(9, KNEE_Y, h);
    // Cloth near the centre seam follows the pelvis, so the seam stays shut when one leg moves.
    const seam = smooth(f.crotchY - 3.5, f.crotchY - 0.5, h) * (1 - smooth(0.5, 3.2, x)), w = legWeights(h, n), shin = w[2][1];
    w[1][1] *= 1 - seam; w[0][1] = 1 - w[1][1] - shin;
    w[2][1] = shin * (1 - cloth); w.push(['cloth' + n, shin * cloth]); if (c.short) w[1][0] = 'shorts' + n;
    return { x, y, z, w };
  }, n === 1);
};
// Bare legs, torso and boot shafts are only built where clothes leave them showing, so nothing pokes through the cloth.
export const bareLegs = [0, 1].map(() => skin(new THREE.BufferGeometry(), skinMat)), sockMat = mat('#eeeae1', 1), instepMat = mat('#c98f6d', 0.75), socks = [0, 1].map(() => skin(new THREE.BufferGeometry(), sockMat));
export const torso = skin(new THREE.BufferGeometry(), skinMat);
export const pants = makeGarment(legMats.map(cloth => ({ cloth })));
export const pantsPiece = (c: Cut, fabric: Fabric, shoe: ShoeId, n: number) => {
  const f = fit(c, shoe);
  const piece = makePiece(pantsLeg(c, fabric, shoe, n, false), pantsLeg(c, fabric, shoe, n), PANTS_ROWS, PANTS_COLS, true, { stiff: fabric.stiff, limit: (x, h) => {
    const ease = Math.max(0, f.radius(h) - along(LEG_RADIUS, h));
    // Sewn places stay put: the waistband, and the centre seam where the two legs join.
    const seam = h > f.crotchY - 3 ? smooth(0.15, 2.2, Math.abs(x)) : 1, waist = 1 - smooth(f.waistY - 3.5, f.waistY - 1.4, h), hem = f.tucked ? smooth(CUFF_TOP_Y, CUFF_TOP_Y + 3, h) : f.cuffed ? lerp(0.12, 1, smooth(f.hemY + TURN_UP, f.hemY + TURN_UP + 2, h)) : lerp(0.35, 1, smooth(f.hemY, f.hemY + 2, h));
    return { reach: Math.min(1.15, 0.38 + ease * 0.45) * seam * waist * hem, inward: Math.min(0.55, 0.16 + ease * 0.5) };
  } });
  if (!f.tucked) piece.job.shoe = { ...shoeHull(shoe), bone: names.indexOf('foot' + n), x: (n ? -1 : 1) * HIP_X, firm: f.cuffed ? TURN_UP : 0 };
  return piece;
};
export const ghosts = [0, 1].map(() => { const m = skin(new THREE.BufferGeometry(), ghostMat); m.castShadow = m.receiveShadow = false; m.renderOrder = 5; return m; });
export const band = skin(new THREE.BufferGeometry(), bandMat);
const drawstring = skin(new THREE.BufferGeometry(), mat('#efece4', 0.9));
/** Two ends of cord hanging from the middle of an elastic waist. */
export const layDrawstring = (f: ReturnType<typeof fit>, show: boolean) => {
  drawstring.visible = show; if (!show) return;
  const N = 18, LENGTHS = [4.2, 3.6], CORD = 0.1, TIP = 0.14, g = tube((N + 3) * 2 - 1, 8, (i, t) => {
    const n = i < N + 3 ? 0 : 1, k = i % (N + 3), q = clamp((k - 1) / N), y = f.waistY - 0.7 - LENGTHS[n] * q, s = f.section(y), x = (n ? -1 : 1) * (0.16 + 0.75 * q ** 0.8), r = k === 0 || k === N + 2 ? 0 : q > 0.88 ? TIP : CORD;
    return { x: x + Math.cos(t) * r, y, z: Math.max(s.rz, f.section(f.waistY - 0.7).rz) + 0.34 + Math.sin(t) * r, w: [['pelvis', 1]] };
  });
  if (planning) return; drawstring.geometry.dispose(); drawstring.geometry = g;
};
