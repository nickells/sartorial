// Everything that lies on top of the clothes.
import { clamp, lerp, smooth } from '../../shared/math.ts';
import { colorOf, isShut, materialOf, S, umbrellaUp } from '../../wardrobe/state.ts';
import { V } from '../stage.ts';
import { solid, swap } from '../shapes.ts';
import { torsoWeights } from '../figure/body.ts';
import { FRONT, TURN } from '../art/brushes.ts';
import { SCARF_ROOM, type Size, SLUNG, strapPlane } from '../tops/shapes.ts';
import { type CollarPlan, collarSheets } from '../tops/collars.ts';
import { cords, hood, layCords, layHood, SCARF_HOOD } from './hood.ts';
import { backpack, bagSheets, boxed, caseHandle, caseMetal, crossbody, FLAP_V, HELD, heldBag, messenger, onCloth, pouch, setStrapAt, sling, squared, strap, type StrapEnd, strapMat, straps, toteHandle, umbrella } from './bags.ts';
import { fitGlasses, glasses } from './glasses.ts';
import { type Front, layChain, metal, necklaces, pearlMat } from './chain.ts';

/** A size with its dips between two heights filled in, the way a strap pulled tight would cross them. */
const stretched = (size: Size, low: number, high: number): Size => {
  const STEP = 0.5, count = Math.ceil((high - low) / STEP), at = Array.from({ length: count + 1 }, (_, i) => size(low + i * STEP));
  const [rx, rz] = (['rx', 'rz'] as const).map(k => {
    const hull: number[] = []; // the points a string stretched over the outside would touch
    for (let i = 0; i <= count; i++) { while (hull.length > 1) { const [a, b] = hull.slice(-2); if ((at[b][k] - at[a][k]) * (i - a) > (at[i][k] - at[a][k]) * (b - a)) break; hull.pop(); } hull.push(i); }
    return (y: number) => { const p = (y - low) / STEP, n = Math.max(1, hull.findIndex(h => h >= p)), a = hull[n - 1], b = hull[n]; return lerp(at[a][k], at[b][k], (p - a) / (b - a)); };
  });
  return y => y <= low || y >= high ? size(y) : { rx: rx(y), rz: rz(y) };
};
/** Puts on everything that lies on top of the clothes: the hood, bags, glasses and chain. */
export const dressExtras = (outside: Size, slungOn: Size, innerRoom: number, outerRoom: number, chainOn: Size, cordsOn: Size, collars: CollarPlan[], chainCollar: CollarPlan | null, overChain: Front[], chainOnKnit: boolean) => {
  const ownHood = S.coat === 'parka' ? S.coat : S.outer === 'rain' ? S.outer : null, hooded = S.mid === 'hoodie', chestShows = !isShut(S.outer) && !isShut(S.vest) && S.scarf !== 'scarf';
  hood.visible = hooded || !!ownHood; cords.visible = hooded && chestShows; if (hooded) layCords(cordsOn, innerRoom);
  if (hood.visible) {
    // A jacket or coat's own hood goes over any hoodie's, and parts at the front with it
    const OPEN_HOOD = 0.34, scarfOn = S.scarf === 'scarf', sheet = collarSheets[ownHood ?? 'hoodie'].mat; hood.material = sheet; solid.set(hood, sheet);
    layHood(outside, ownHood ? outerRoom - 0.3 : innerRoom + 0.15 + (scarfOn ? SCARF_ROOM : 0), outerRoom, ownHood === 'parka' ? [] /* it lies outside every collar */ : collars, scarfOn && !isShut(S.outer) ? SCARF_HOOD : ownHood && !isShut(ownHood) ? OPEN_HOOD : undefined, ownHood === 'parka');
  }
  for (const [id, g] of Object.entries(glasses)) g.visible = id === S.glasses;
  for (const [id, m] of Object.entries(necklaces)) m.visible = id === S.chain; if (S.chain !== 'none') layChain(S.chain, chainOn, chainCollar, overChain, chainOnKnit);
  const CLEAR = 0.17, HOLD_Y = 51; setStrapAt(null);
  const slung = { crossbody, sling, messenger }; for (const [id, m] of Object.entries(slung)) m.visible = id === S.bag;
  backpack.visible = S.bag === 'backpack'; umbrella.visible = umbrellaUp(); for (const h of Object.values(HELD)) h.bag.visible = h === heldBag(); straps[0].visible = S.bag in slung || backpack.visible; straps[1].visible = backpack.visible;
  if (S.bag === 'crossbody' || S.bag === 'sling' || S.bag === 'messenger') {
    // The strap lies in one slanted plane, from his left shoulder down to his right hip. Each bag sits somewhere along it: a sling on the chest, a messenger flat against the hip.
    const wornAs = SLUNG[S.bag], { size: [W, H, D] } = wornAs, STEPS = 40, BAG_AT = FRONT + wornAs.at, plane = strapPlane(outside, S.bag), height = (a: number) => { let low = 30, high = 61; for (let i = 0; i < 24; i++) { const y = (low + high) / 2, at = onCloth(slungOn, a, y); if (plane(at.x, y, at.z) > 0) high = y; else low = y; } return low; };
    const y = height(BAG_AT) - wornAs.below, { rx, rz } = slungOn(y), n = V(Math.cos(BAG_AT) / rx, 0, Math.sin(BAG_AT) / rz).normalize(), across = V(n.z, 0, -n.x), mid = onCloth(slungOn, BAG_AT, y).addScaledVector(n, D / 2 + CLEAR + 0.25), weights = torsoWeights(y);
    // The bag's weight pulls the strap straight, so it bridges any dip in the clothes, such as a tucked shirt drawn in at the belt. A messenger's strap stops at its top corners instead of passing behind it.
    const taut = stretched(slungOn, Math.min(y, height(BAG_AT)) - 1, 57), LEAVES = S.bag === 'messenger' ? 1.15 : 0, SEWN = 1.4, BACK_EDGE = 0.2, end = (s: number): StrapEnd => { const at = (up: number, off: number) => mid.clone().addScaledVector(across, s * (W / 2 + off)).addScaledVector(n, -D * BACK_EDGE).add(V(0, H / 2 - up, 0)); return { corner: at(-0.1, 0), sewn: at(SEWN, 0.1), facing: across.clone().multiplyScalar(s) }; };
    const frontward = Math.sign(across.z) || 1; // the strap sets off towards his back, and comes round to his front
    swap(straps[0], strap(taut, Array.from({ length: STEPS + 1 }, (_, i) => { const a = BAG_AT + lerp(LEAVES, TURN - LEAVES, i / STEPS); return [a, height(a)]; }), wornAs.strap, CLEAR, LEAVES ? { first: end(-frontward), last: end(frontward), bagY: y } : undefined));
    { let a = FRONT; const LEAST = 0.4, STEP = 0.02; while (a > LEAST && height(a) < HOLD_Y) a -= STEP; setStrapAt(onCloth(slungOn, a, height(a))); }
    // A sling lies along its strap, so it takes the strap's own slant
    const ALONG = 0.3, up = onCloth(slungOn, BAG_AT - ALONG, height(BAG_AT - ALONG)), down = onCloth(slungOn, BAG_AT + ALONG, height(BAG_AT + ALONG)), lean = S.bag === 'sling' ? Math.atan2(up.y - down.y, Math.hypot(up.x - down.x, up.z - down.z)) : wornAs.tilt;
    const FLAP = 0.2, TAPER = 0.34, shaped = (p: { x: number; y: number; z: number }) => S.bag === 'sling' ? { x: p.x, y: p.y * (1 - TAPER * smooth(-W * 0.2, W / 2, p.x)), z: p.z * (1 - 0.3 * smooth(0, W / 2, p.x)) } : S.bag === 'messenger' && p.z > 0 ? { ...p, z: p.z + FLAP * smooth(FLAP_V - 0.02, FLAP_V + 0.02, p.y / H + 0.5) } : p;
    swap(slung[S.bag], pouch(W, H, D, raw => { const p = shaped(raw), o = mid.clone().addScaledVector(across, p.x * Math.cos(lean) - p.y * Math.sin(lean)).addScaledVector(n, p.z); return { x: o.x, y: o.y + p.x * Math.sin(lean) + p.y * Math.cos(lean), z: o.z }; }, weights));
  }
  if (backpack.visible) {
    const SEATED = 0.75; // the padded side sinks this far in, so no gap shows from the side
    const TOP = 55, H = 17, D = 5.6, W = 11.5, y = TOP - H / 2;
    // The pack leans to follow his back, just far enough out that nothing pokes through it
    const high = outside(TOP - 3).rz, low = outside(TOP - H).rz, line = (h: number) => lerp(low, high, (h - TOP + H) / (H - 3)); let bulge = 0; for (let h = TOP - H; h < TOP - 3; h++) bulge = Math.max(bulge, outside(h).rz - line(h));
    swap(backpack, pouch(W, H, D, p => ({ x: p.x * (1 - 0.1 * smooth(0, H / 2, p.y)), y: y + p.y, z: -line(y + p.y) - bulge + SEATED - D / 2 + p.z }), [['spine', 1]]));
    // Each strap runs up from the pack, straight over the shoulder and down the chest, then turns under the arm.
    // For the first part, look out from inside the chest in a slice at a steady distance from the middle, and find the surface in each direction.
    const CORE_Y = 50, OVER_STEPS = 18, onTank = S.tee === 'tank' && [S.shirt, S.mid, S.vest, S.outer, S.coat].every(id => id === 'none'), [RIDGE, CHEST_X] = onTank ? [4.4, 4.6] /* on the tank's own straps, not his bare shoulders */ : [clamp(outside(57.1).rx, 5, 5.5), 5.1], over = Array.from({ length: OVER_STEPS + 1 }, (_, i) => {
      const q = i / OVER_STEPS, turn = lerp(-1.15, 1.6, q), x = q < 0.42 ? lerp(4, RIDGE, smooth(0, 0.42, q)) : lerp(RIDGE, CHEST_X, smooth(0.42, 0.85, q)), outsideAt = (d: number) => { const h = CORE_Y + d * Math.cos(turn), { rx, rz } = outside(h); return (x / rx) ** 2 + (Math.abs(d * Math.sin(turn)) / rz) ** (2 / (squared?.(h) ?? 1)) > 1; };
      let far = 0; while (far < 12 && !outsideAt(far)) far += 0.05;
      const y = CORE_Y + far * Math.cos(turn), { rx, rz } = outside(y); return [Math.atan2(boxed((far * Math.sin(turn)) / rz, 1 / (squared?.(y) ?? 1)), x / rx), y];
    });
    // Straight down the chest, measured in inches from the middle so it doesn't bend in and out with his shape, then a smooth turn under the arm
    const down = [[CHEST_X + 0.05, 48], [CHEST_X + 0.35, 46.2], [CHEST_X + 1, 44.7]].map(([x, h]) => [Math.acos(Math.min(0.93, x / outside(h).rx)), h]);
    const path = [...over, ...down, [0, 43.4], [-0.6, 42.5], [-1.2, 41.8]];
    setStrapAt(onCloth(outside, Math.acos(Math.min(0.93, CHEST_X / outside(HOLD_Y).rx)), HOLD_Y));
    for (const n of [0, 1]) swap(straps[n], strap(outside, path.map(([a, h]) => [n ? Math.PI - a : a, h]), 1.9, CLEAR));
  }
};
export const ageExtras = () => {
  if (S.bag !== 'none') { const leather = materialOf(S.bag) === 'leather'; strapMat.color.set(colorOf(S.bag)).multiplyScalar(0.7); toteHandle.color.set(colorOf(S.bag)).multiplyScalar(0.85); caseHandle.color.set(colorOf(S.bag)).multiplyScalar(0.55); const metalCase = materialOf('briefcase') === 'aluminum'; bagSheets.briefcase.mat.metalness = metalCase ? 0.35 : 0; caseMetal.color.set(metalCase ? '#c3c7ce' : '#c2a162'); }
  fitGlasses();
  if (S.chain !== 'none') (S.chain === 'links' ? metal : pearlMat).color.set(colorOf(S.chain));
};
