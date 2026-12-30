// Dressing: fits every layer over the one beneath it.
import { DETAIL, PS2 } from '../shared/version.ts';
import { along, clamp, lerp, smooth } from '../shared/math.ts';
import { BOMBER_HEM_Y, CARDIGAN_HEM_Y, CHORE_HEM_Y, COAT_HEM_Y, CROP_HEM_Y, CROTCH_Y, DUSTER_HEM_Y, FISHERMAN_HEM_Y, FISHING_HEM_Y, HIP_X, HIP_Y, LONG_HEM_Y, MACKINAW_HEM_Y, PARKA_HEM_Y, PELVIS_Y, RAIN_HEM_Y, REGULAR_HEM_Y, SHOULDER_X, SPINE_Y, SUIT_VEST_HEM_Y, TRUCKER_HEM_Y, VEST_HEM_Y, WRIST_Y } from '../shared/body.ts';
import { type FitId } from '../wardrobe/types.ts';
import { STYLES } from '../wardrobe/items.ts';
import { ALL_BUT_ONE, campCollar, colorOf, creased, fitOf, FITS, HIGH_COLLARS, HOODED, inPullover, isShut, materialOf, S, shirtsSeen, sleevesOf, topOf, topSnapUndone, turtleneckEnd, vestInside, wrapOf } from '../wardrobe/state.ts';
import { BODY_HALF_DEPTH, BODY_HALF_WIDTH, fit, isBoot, LEG_RADIUS } from '../wardrobe/fit.ts';
import { beltOn } from '../page/controls.ts';
import { J, root, V, type Vec } from './stage.ts';
import { planning, setPlanning, solid, swap, tube, type Weights } from './shapes.ts';
import { ARM_RADIUS, armWeights, bareArms, legWeights, skinMat, torsoWeights, TUBE_COLS, WRIST_BALL } from './figure/body.ts';
import { hair, hairUnderHat } from './figure/head.ts';
import { BOOT_SHAFT } from './shoes/outline.ts';
import { pantsFabric } from './pants/fabric.ts';
import { bandMat, legMats, paintFades, showFades } from './pants/fades.ts';
import { type AnyMesh, makePiece, type Piece } from './cloth/garment.ts';
import { band, bareLegs, ghosts, instepMat, layDrawstring, pants, pantsLeg, pantsPiece, sockMat, socks, torso } from './pants/pants.ts';
import { BACK, COAT_SHEET, DUSTER_SHEET, FRONT, TURN } from './art/brushes.ts';
import { BLAZER_HEM_Y, blazerOpen, blazerShut, BOMBER_END_Y, bomberGap, BUTTON_ANGLE, buttonedGap, CAPE_Y, choreGap, coatGap, FIRST_BUTTON_Y, FISHING_POCKETS, fishingGap, INNER_OPEN, INNER_V_BOTTOM, knitFront, knitGap, LAPEL_LOW_Y, NECK_HALF, NECK_JOIN_Y, PARKA_POCKET, QUILTED_TOP, quiltedGap, quiltedTop, RALPH_BUTTON, SHIRT_BUTTON_GAP, SHIRT_COLLAR_GAP, shirtGap, SNAP_GAP, STORM_FLAP, TRUCKER_CUFF_Y, undoneTo, undoneWide, V_BOTTOM, VEST_V_BOTTOM, vestGap, zippedGap, WOOL_CUFF_Y, WOOL_HEM_Y } from './art/fronts.ts';
import { CUFFED_SLEEVE_Y, FIELD_WAIST_Y, insideTank, padding, plump, QUILT, ROLL_HIGH, SHELL_SHUT, SHIRT_COLLAR_INCHES, SHORT_SLEEVE_Y, TEE_CUFF_Y } from './art/patterns.ts';
import { armPiece, type ArmPlan, bodyFolds, bodyPiece, COLLAR_BASE_Y, ridge, type Room, SCARF_NUDGE, SCARF_NUDGE_OVER, SCARF_ROOM, setShoulderSlope, setSlack, type Size, SLUNG, WRAPPED_OVER } from './tops/shapes.ts';
import { fringe, fringeMat, layTie, tie, type TopItem, tops } from './tops/tops.ts';
import { CAMP, CAMP_STAND_OVER, campLapels, coatCollar, coatLapels, collar, COLLAR_STEPS, collarButtons, type CollarPlan, collarPoint, collarSheets, foldLine, hung, jacketLapels, knitNeck, necked, outerCollar, OVER_LAPELS, restOn, roomAt, sewnOn, shirtCollar, tailor, TAILORED, type Tailoring, woolCollar } from './tops/collars.ts';
import { belt, beltMat, buckle, keeper, LOOP_ANGLES, loops, prong, waistButton, webbing } from './extras/belt.ts';
import { hatGroups } from './extras/hats.ts';
import { SCARF_HOOD } from './extras/hood.ts';
import { besideTote, CASE, COAT_AIR, HELD, LEG_AIR, setBesideTote, setCollarUnderStrap, setOverSatchel, setSquared } from './extras/bags.ts';
import { type Front } from './extras/chain.ts';
import { strapWatch } from './extras/watches.ts';
import { dressExtras } from './extras/extras.ts';
import { noise, SHAFT_HIGH, SHAFT_LOW, SHAFT_TOP, shaftLeather, shafts } from './shoes/leather.ts';
import { BOOT_LIFT, cuffs, hasLugs, shoes } from './shoes/shoes.ts';
import { ageAll } from './aging.ts';
import { applyLook, setFrame } from './view.ts';

export const HIP_HAND_Y = 42.6;
export let handRestX = 9.3, hipHandX = 7.9;
/** The opening of the pocket each hand would go into: where the wrist ends up, a point just outside it, which way the fingers point, and which way is out from his body. */
export let pocketAt: { wrist: Vec; mouth: Vec; into: Vec; out: Vec }[] = [];
/** How far his chest and his back stick out in what he has on, and how thick his sleeves are, in inches. */
export let chestOut = 5, backOut = 5, sleeveThick = 2;
/** Whether his sleeves reach his wrists, so there is a cuff there to fix. */
export let hasCuffs = true;
/** Where each garment's pockets open: how far round from the middle of the front, in radians, the height, and how far the fingers turn in towards the middle. */
/** How thick each jacket's and coat's hem and cuffs look, in inches. Thin cloth, such as a rain shell's, has none. */
const THICK_ENDS: Record<string, number> = { shearling: 0.55, puffer: 0.5, parka: 0.5, fleece: 0.45, mackinaw: 0.45, overcoat: 0.4, barn: 0.32, leather: 0.28, bomber: 0.28, trucker: 0.26, chore: 0.24, field: 0.24, blazer: 0.22 };
const POCKETS: Record<string, [number, number, number]> = { hoodie: [0.52, 44, 0.9], blazer: [1, 40.4, 0], chore: [1, 40, 0], barn: [0.92, 45, 0.45], mackinaw: [1, 37.6, 0], field: [1, 40.6, 0], rain: [1.05, 42, 0.2], bomber: [0.92, 43.4, 0.45], leather: [0.92, 45.4, 0], shearling: [0.94, 43.8, 0.45], shell: [0.94, 43.4, 0.45], fleece: [0.94, 43.4, 0.45], puffer: [0.94, 43.4, 0.45], parka: [0.94, 43.4, 0.45], overcoat: [1.18, 38, 0], duster: [1.22, 40, 0] };
const findPockets = (f: ReturnType<typeof fit>, outside: Size, hem: number) => {
  const top = [S.coat, S.outer, S.vest, S.mid].find(id => id !== 'none') ?? 'none', LOW_HEM = 35, HIP_POCKET = 1.12;
  // His own pants pockets, if the clothes above have none. The wrist goes in below the hem of a jacket or sweater that would be in the way
  const waist = f.waistY - 2.6, own: [number, number, number] = [HIP_POCKET, hem > LOW_HEM ? Math.min(waist, hem - 0.3) : waist, 0], [round, y, turnIn] = POCKETS[top] ?? own, leg = f.section(y);
  const { rx, rz } = y >= hem ? outside(y) : { rx: leg.cx + leg.rx, rz: leg.rz }, a = FRONT - round, pouch = top === 'hoodie', SUNK = pouch ? 1.1 : 0.62, WRIST_OUT = pouch ? 0.15 : 0.95 /* the pouch is loose and swallows the whole hand */, WRIST_UP = 1.3, CLEAR = 2.6;
  pocketAt = [1, -1].map(s => {
    const out = V((s * Math.cos(a)) / rx, 0, Math.sin(a) / rz).normalize(), on = V(s * Math.cos(a) * rx, y, Math.sin(a) * rz), at = (away: number, up: number) => on.clone().addScaledVector(out, away).add(V(0, up));
    return { wrist: at(WRIST_OUT, WRIST_UP), mouth: at(CLEAR, 2.4), into: out.clone().multiplyScalar(-SUNK).add(V(-s * turnIn, -1, 0)).normalize(), out };
  });
};
/** How stiff each shirt cloth is, and how much it creases. */
const SHIRT_FEEL: Record<string, { stiff: number; crumple: number }> = { jersey: { stiff: 0.05, crumple: 1 }, oxford: { stiff: 0.1, crumple: 1 }, linen: { stiff: 0.14, crumple: 2.4 }, flannel: { stiff: 0.07, crumple: 0.5 }, corduroy: { stiff: 0.14, crumple: 0.4 }, chambray: { stiff: 0.12, crumple: 1.2 }, stripe: { stiff: 0.1, crumple: 1 }, wide: { stiff: 0.1, crumple: 1 }, paisley: { stiff: 0.08, crumple: 1 }, hawaiian: { stiff: 0.07, crumple: 0.8 } };
let pantsShape = '';
/** Garments still to build for the next outfit, and the ones already built. */
export let toBuild: { id: string; key: string; build: () => Piece[] }[] = []; export const built = new Map<string, { key: string; pieces: Piece[] }>();
const madeAhead = (id: string, key: string) => { const b = built.get(id); return b?.key === key ? b.pieces : null; };
/** Lists what the next outfit needs built, leaving everything on screen exactly as it was. */
export const planOutfit = () => {
  const before: (() => void)[] = [];
  root.traverse(o => { if ((o as InstanceType<typeof THREE.Bone>).isBone) return; const m = o as AnyMesh, { visible, material } = m, at = o.position.clone(), turned = o.rotation.clone(); before.push(() => { o.visible = visible; if (material) m.material = material; o.position.copy(at); o.rotation.copy(turned); }); });
  toBuild = []; setPlanning(true); try { dress(); } finally { setPlanning(false); for (const undo of before) undo(); }
};
/** How creased the shirt was when he was last dressed. */
export let shownCreases = -1;
export const LEAN_BACK = 0.13; // how far his back tilts when he leans on the wall, in radians
/** How far shorts can hang away from the line of his thigh before they touch it, as a slope. Set in dress(). */
export let shortsRoom = 0;
export const dress = () => {
  if (!planning) shownCreases = creased();
  const fabric = pantsFabric(), f = fit(S.cut, S.shoe);
  if (!planning) { paintFades(S.fabric, f); showFades(); } legMats.forEach(m => { m.roughness = fabric.rough; });
  bandMat.roughness = fabric.rough;
  sockMat.color.set(colorOf('sock')); instepMat.color.copy(S.sockless ? skinMat.color : sockMat.color); // a loafer shows the top of the foot
  const shape = JSON.stringify([S.cut, S.fabric, fabric.stiff, fabric.drape, S.shoe]);
  if (shape !== pantsShape) {
    const build = () => [0, 1].map(n => pantsPiece(S.cut, fabric, S.shoe, n));
    if (planning) toBuild.push({ id: 'pants', key: shape, build }); else { pantsShape = shape; pants.load(madeAhead('pants', shape) ?? build()); }
  }
  if (!planning) pants.show(true);
  ghosts.forEach((m, n) => { m.visible = !!S.pinned; if (S.pinned) swap(m, pantsLeg(S.pinned, fabric, S.shoe, n, false)); });
  const TUCK = 1.2; // how far bare skin and boot shafts continue under the cloth
  const legTop = f.hemY + TUCK, boot = isBoot(S.shoe) ? S.shoe : null, shaftTop = Math.min(boot ? SHAFT_TOP[boot] : 0, legTop);
  const seen = shirtsSeen(), { turtle, oxford, open, undone } = seen, teeUnder = open || undone > 0, tank = seen.tee && S.tee === 'tank', base = tank ? 'tank' : 'tee';
  const longSleeves = (oxford && sleevesOf('oxford') === 'long') || (seen.tee && S.tee === 'tee' && sleevesOf('tee') === 'long') || S.mid !== 'none' || S.outer !== 'none' || S.coat !== 'none';
  const armTop = longSleeves ? 37.5 : oxford && sleevesOf('oxford') === 'cuffed' ? CUFFED_SLEEVE_Y + 3 : (seen.tee && !tank) || oxford ? 49.5 : 56.5;
  /** Inside a boot the leg and sock are drawn slimmer than they are, so they can't poke through the leather as the ankle bends. */
  const HIDDEN_LEG = 0.6, tucked = (h: number) => boot ? lerp(HIDDEN_LEG, 1, smooth(shaftTop - 2.2, shaftTop - 0.4, h)) : 1;
  for (const n of [0, 1]) {
    swap(bareArms[n], tube(80, DETAIL.arm /* round enough to meet the hand without a line */, (i, a) => { const BALL = 8, round = (Math.min(i, BALL) / BALL) * (Math.PI / 2), y = i < BALL ? WRIST_Y - WRIST_BALL * Math.cos(round) : lerp(WRIST_Y, armTop, (i - BALL) / (80 - BALL)), r = i < BALL ? WRIST_BALL * Math.sin(round) : along(ARM_RADIUS, y); return { x: SHOULDER_X + Math.cos(a) * r, y, z: Math.sin(a) * r, w: armWeights(y, n) }; }, n === 1));
    swap(bareLegs[n], tube(56, 28, (i, a) => { const h = lerp(2.4, legTop, i / 56), r = tucked(h) * along(LEG_RADIUS, h); return { x: HIP_X + Math.cos(a) * r, y: h, z: Math.sin(a) * r, w: legWeights(h, n) }; }, n === 1));
    const SOCK_THICK = 0.13, SOCK_TOP = 9.5, sockTop = Math.min(boot ? shaftTop + 1.6 : SOCK_TOP, f.hemY + 0.6); socks[n].visible = !S.sockless && S.shoe !== 'snow' && sockTop > 3.4;
    // Under full-length pants the sock thins out as it goes up inside, so it can't push through the cloth
    if (socks[n].visible) swap(socks[n], tube(30, 28, (i, a) => { const h = lerp(2.6, sockTop, i / 30), r = (S.shoe === 'runner' ? lerp(0.72, 1, smooth(2.8, 4, h)) : tucked(h)) /* narrower down inside the shoe, so it can't poke out as the ankle bends */ * along(LEG_RADIUS, h) + 0.02 + SOCK_THICK * (i === 30 ? 0 : 1 - smooth(f.hemY - 0.5, f.hemY + 0.1, h)) + (h > sockTop - 1.6 && S.cut.short ? 0.03 * Math.cos(a * 26) : 0); return { x: HIP_X + Math.cos(a) * r, y: h, z: Math.sin(a) * r, w: legWeights(h, n) }; }, n === 1));
    cuffs[n].visible = boot === 'snow';
    if (boot) { solid.set(shafts[n], shaftLeather[boot].mat); if (!S.dark) shafts[n].material = shaftLeather[boot].mat; }
    shafts[n].visible = !!boot && shaftTop > BOOT_SHAFT[0][0] + 0.4;
    if (shafts[n].visible) swap(shafts[n], tube(12, 28, (i, a) => { const h = lerp(BOOT_SHAFT[0][0], shaftTop, i / 12), r = along(BOOT_SHAFT, h); return { x: HIP_X + Math.cos(a) * r * 0.93, y: h, z: Math.sin(a) * r, w: [['shin' + n, 1]], v: (h - SHAFT_LOW) / (SHAFT_HIGH - SHAFT_LOW) }; }, n === 1));
  }
  const OFF_LEG = 0.5; if (!planning) shortsRoom = S.cut.short ? Math.max(0, f.section(f.hemY).rz - along(LEG_RADIUS, f.hemY) - OFF_LEG) / (HIP_Y - f.hemY) : 0;
  const NECK_BASE_Y = 57.8; // above the shoulders, so no skin shows there when the cloth trails the body for a moment
  const tankSkin = tank && !inPullover(); // his shoulders and chest show round a tank top, unless a pullover hides them
  const torsoLow = tankSkin ? f.waistY - TUCK : (oxford && !open && topOf('oxford') === 'tucked') || (seen.tee && topOf(base) === 'tucked') || (turtle && topOf('turtleneck') === 'tucked') ? undone && !seen.tee ? undoneTo(undone, f.waistY) - 1 : NECK_BASE_Y : f.waistY - TUCK; // a tucked shirt hides everything below the neck
  // Where clothes cover it, his body is drawn a little slimmer, so his shoulders can't show through while the cloth catches up with him
  const UNDER_CLOTHES = 0.4, bare = !oxford && !seen.tee && !turtle && !inPullover(), openNeck = oxford && !seen.tee && teeUnder;
  const tuckedIn = (y: number, a: number) => bare ? 0 : tankSkin ? UNDER_CLOTHES * Math.max(smooth(0.3, 1, insideTank(a, y)), oxford ? smooth(0.7, 1, Math.abs(Math.atan2(Math.cos(a), Math.sin(a)))) * (1 - smooth(58, 59, y)) : 0) : UNDER_CLOTHES * (1 - smooth(58, 59, y)) * (openNeck ? smooth(0.5, 0.8, Math.abs(Math.atan2(Math.cos(a), Math.sin(a)))) : 1); // the skin seen in an open neck stays where it is
  swap(torso, tube(40, TUBE_COLS, (i, a) => { const y = lerp(torsoLow, 64, i / 40), slim = tuckedIn(y, a); return { x: Math.cos(a) * (along(BODY_HALF_WIDTH, y) - slim), y, z: Math.sin(a) * (along(BODY_HALF_DEPTH, y) - slim), w: torsoWeights(y) }; }));
  const BAND = 1.5; // waistband height
  swap(band, tube(4, TUBE_COLS, (i, a) => {
    const y = f.waistY - BAND + (BAND * i) / 4, s = f.section(y), grow = (i === 0 || i === 4 ? 0.06 : 0.2) + (fabric.gym ? 0.045 * Math.cos((a * TUBE_COLS) / 2) : 0); // elastic is ribbed
    return { x: Math.cos(a) * (s.cx + s.rx + grow), y, z: Math.sin(a) * (s.rz + grow), w: [['pelvis', 1]] };
  }));
  // The belt sits on the waistband. Past the buckle the strap end lies on top, so it is thicker there.
  const BELT_HEIGHT = 1.25, BELT_COLS = 120, STRAP_END = 0.5, worn = beltOn(), beltY = f.waistY - BAND / 2;
  /** A point on the waist at angle a, pushed out from the waistband by grow, with the turn that faces it outwards. */
  const waistAt = (a: number, grow: number) => {
    const s = f.section(beltY), rx = s.cx + s.rx + grow, rz = s.rz + grow;
    return { x: Math.cos(a) * rx, z: Math.sin(a) * rz, face: Math.atan2(Math.cos(a) / rx, Math.sin(a) / rz) };
  };
  const pinAt = (o: InstanceType<typeof THREE.Mesh>, a: number, grow: number, show: boolean) => { const w = waistAt(a, grow); o.position.set(w.x, beltY - J.pelvis.y, w.z); o.rotation.y = w.face; o.visible = show; };
  belt.visible = worn;
  if (worn) {
    const web = S.belt === 'web'; beltMat.color.set(colorOf(S.belt)); beltMat.roughness = web ? 0.95 : 0.48; beltMat.bumpMap = web ? webbing : null; beltMat.bumpScale = 0.08; beltMat.needsUpdate = true;
    const EDGE = [0.2, 0.34, 0.38, 0.38, 0.34, 0.2]; // rounded top and bottom edges
    swap(belt, tube(EDGE.length - 1, BELT_COLS, (i, a) => {
      const strap = a < FRONT && a > FRONT - STRAP_END ? 0.12 : 0, w = waistAt(a, EDGE[i] + (i > 0 && i < EDGE.length - 1 ? strap : 0));
      return { x: w.x, y: beltY + BELT_HEIGHT * [-0.5, -0.46, -0.3, 0.3, 0.46, 0.5][i], z: w.z, w: [['pelvis', 1]] };
    }));
  }
  pinAt(buckle, FRONT, 0.42, worn); pinAt(prong, FRONT, 0.56, worn); pinAt(keeper, FRONT - 0.3, 0.48, worn);
  pinAt(waistButton, FRONT, 0.26, !worn && !fabric.gym);
  loops.forEach((o, i) => pinAt(o, LOOP_ANGLES[i], worn ? 0.42 : 0.24, !fabric.gym));
  layDrawstring(f, !!fabric.gym);
  // Shirt
  const hemOf = (id: string) => ({ tucked: f.waistY - 1.2, cropped: CROP_HEM_Y, regular: REGULAR_HEM_Y, long: LONG_HEM_Y })[topOf(id)];
  /** The larger of two sizes, easing from one to the other so the cloth has no ledge where they cross. */
  const BLEND = 0.12, larger = (a: number, b: number) => (a + b + Math.sqrt((a - b) ** 2 + BLEND)) / 2;
  /** Room to clear the waistband and belt, closing back in to the body over the few inches above them. */
  const CLOSE_IN = 3, overPants = (y: number, clear: number) => { const q = f.section(Math.min(y, f.waistY)), out = clear - CLOSE_IN * smooth(f.waistY - 0.4, f.waistY + 7, y); return { rx: q.cx + q.rx + out, rz: q.rz + out }; };
  /** The layer against the body: a shirt or a turtleneck. Ease is its normal room at the waist, in inches. */
  const BOXY_SLACK = 1.5;
  const BOXY_DEPTH = 0.5; // a boxy top is wide but flat: it hangs from the chest and barely grows front to back
  const BOXY_END_Y = 53; // the extra width of a boxy fit stops here, just under the shoulder
  /** Sleeve room added by a boxy fit. */
  /** Room in a sleeve from its fit. Only the outermost sleeve gets to be boxy: the ones inside are pressed flat, or their room would add up layer by layer. */
  const outerSleeve = [S.coat, S.outer, S.mid, S.shirt, S.tee].find(id => id !== 'none'), armFit = (id: string) => { const { arm } = FITS[fitOf(id)]; return id === outerSleeve ? arm : Math.min(0, arm); };
  const roomyArm = (id: string) => Math.max(0, armFit(id));
  // His arms hang where they would in a regular fit, however roomy the clothes are.
  let placingArms = false; const fitHere = (id: string): FitId => placingArms && fitOf(id) === 'boxy' ? 'regular' : fitOf(id);
  /** Every layer measures the one beneath it, and so on down. Working each height out once, and reading between those, keeps deep outfits quick. */
  const settled = (size: Size): Size => {
    const STEP = 1 / 16, known = [new Map<number, { rx: number; rz: number }>(), new Map<number, { rx: number; rz: number }>()];
    return y => {
      const map = known[placingArms ? 1 : 0], n = Math.floor(y / STEP), t = y / STEP - n, at = (k: number) => { let b = map.get(k); if (!b) { b = size(k * STEP); map.set(k, b); } return b; };
      const a = at(n); if (!t) return { rx: a.rx, rz: a.rz }; const b = at(n + 1); return { rx: a.rx + (b.rx - a.rx) * t, rz: a.rz + (b.rz - a.rz) * t };
    };
  };
  const innerSize = (id: string, ease: number, tuck = topOf(id) === 'tucked'): Size => settled(y => {
    const cut = FITS[fitHere(id)], waistRoom = ease + cut.waist * (ease < 0.6 ? 0.6 : 1), chest = 1 - smooth(50, 55, y), roomEnd = cut.waist > 0 ? BOXY_END_Y : 57, straight = tuck ? smooth(f.waistY, f.waistY + 4, y) : 1;
    const loose = tuck ? 0.12 + waistRoom * smooth(f.waistY, f.waistY + 2.5, y) * (1 - smooth(48, Math.min(56, roomEnd), y)) : ease * (1 - smooth(48, 57, y)) + (waistRoom - ease) * (1 - smooth(48, roomEnd, y)) + 0.25;
    const p = tuck ? { rx: 0, rz: 0 } : overPants(y, worn ? 0.85 : 0.45);
    // Slim cuts follow the waist in; boxy ones drop straight from the chest.
    const boxy = fitHere(id) === 'boxy', half = (body: number[][]) => { const at = along(body, y), deep = body === BODY_HALF_DEPTH; return lerp(at, Math.max(at, along(body, 52)), cut.hang * chest * straight * (boxy ? (deep ? BOXY_DEPTH : 1) : 0.5)) + loose - (boxy && deep ? Math.min(loose, cut.waist * chest) : 0); };
    if (tuck && boxy) {
      // A roomy tucked shirt is fullest at the chest and underarm, drops nearly straight, and turns in only just above the belt.
      const CHEST_Y = 51, TURN_IN = 2.3, SNUG = 0.12, up = smooth(f.waistY + 2, CHEST_Y, y), share = Math.min(1, ease / 0.92) * smooth(f.waistY, f.waistY + TURN_IN, y) * (1 - smooth(CHEST_Y, 57.6, y));
      const blouse = (body: number[][], low: number, high: number) => { const at = along(body, y) + SNUG; return lerp(at, Math.max(at, lerp(low, high, up)), share); };
      return { rx: blouse(BODY_HALF_WIDTH, 7.35, 7.75), rz: blouse(BODY_HALF_DEPTH, 4.65, 5.4) };
    }
    return tuck ? { rx: half(BODY_HALF_WIDTH), rz: half(BODY_HALF_DEPTH) } : { rx: larger(half(BODY_HALF_WIDTH), p.rx), rz: larger(half(BODY_HALF_DEPTH), p.rz) };
  });
  const EASE = 0.92, OVER_TEE = 0.32;
  /** Keeps a tucked top just inside the waistband, `inside` inches in, easing back to its own size a little above it. */
  const behindBand = (size: Size, inside: number): Size => y => {
    const EASE_BACK = 2.6, own = size(y), q = f.section(Math.min(y, f.waistY)), held = 1 - smooth(f.waistY + 0.1, f.waistY + EASE_BACK, y);
    return { rx: lerp(own.rx, Math.min(own.rx, q.cx + q.rx - inside), held), rz: lerp(own.rz, Math.min(own.rz, q.rz - inside), held) };
  };
  const SHIRT_INSIDE = 0.05, TEE_INSIDE = 0.55; // a T-shirt under a shirt goes in deeper, so it stays underneath
  const TANK_EASE = 0.3, HIP_AIR = 0.55, snug = innerSize(base, tank ? TANK_EASE : teeUnder ? 0.5 : EASE), teeOwn: Size = topOf(base) === 'tucked' ? snug : y => { const { rx, rz } = snug(y), air = HIP_AIR * (1 - smooth(f.waistY - 4, f.waistY + 8, y)); return { rx: rx + air, rz: rz + air }; }, /* untucked, it is close on the chest but loose from the belt down, so neither the belt nor a moving thigh pokes through */ teeSize = topOf(base) === 'tucked' ? settled(behindBand(teeOwn, teeUnder ? TEE_INSIDE : SHIRT_INSIDE)) : teeOwn, closedSize = innerSize('oxford', EASE);
  const bareSize: Size = y => ({ rx: along(BODY_HALF_WIDTH, y) + 0.1, rz: along(BODY_HALF_DEPTH, y) + 0.1 });
  const oxfordOwn: Size = teeUnder && seen.tee ? y => { const o = closedSize(y), t = teeSize(y); return { rx: Math.max(o.rx, t.rx + OVER_TEE), rz: Math.max(o.rz, t.rz + OVER_TEE) }; } : closedSize;
  const oxfordSize: Size = topOf('oxford') === 'tucked' ? settled(behindBand(oxfordOwn, SHIRT_INSIDE)) : oxfordOwn;
  /** The highest point where a closed vest, cardigan or blazer holds the shirt shut. A camp collar can only fold out above it, however far down the shirt is undone. */
  const heldAt = Math.max(0, ...([[S.vest, S.vest === 'quilted' ? quiltedTop(topSnapUndone()) : vestInside() ? INNER_V_BOTTOM : VEST_V_BOTTOM], [S.mid, V_BOTTOM], [S.outer, S.outer === 'blazer' ? LAPEL_LOW_Y : 0]] as const).map(([id, y]) => isShut(id) ? y : 0));
  const camp = campCollar(), campOpen = open ? CAMP.low : undoneTo(undone, f.waistY), held = open ? heldAt > 0 : heldAt > campOpen, campCut: Tailoring = { ...CAMP, low: held ? heldAt : campOpen }, campNeck = oxfordSize(NECK_JOIN_Y).rx;
  /** How far each side of the button-down's front is from the middle. Undefined when it is buttoned to the top. */
  const shirtFront = camp ? foldLine(campCut, oxfordSize, campNeck, open ? hung(oxfordSize, hemOf('oxford'), campCut.low, held ? y => y < campCut.low ? shirtGap(y) : 0 : shirtGap) : () => 0) : open ? hung(oxfordSize, hemOf('oxford'), NECK_JOIN_Y, shirtGap) : undone ? hung(oxfordSize, undoneTo(undone, f.waistY), NECK_JOIN_Y, y => y < NECK_JOIN_Y ? 0 : undoneWide(undone)) : undefined;
  const knit = S.mid !== 'none', jacketOn = S.outer !== 'none', coatOn = S.coat !== 'none', vestOn = S.vest !== 'none', scarfOn = S.scarf === 'scarf', covered = knit || vestOn || jacketOn || coatOn;
  const sleevesCovered = knit || jacketOn || coatOn; // a vest covers the body but leaves the sleeves out
  const layersOn = [seen.tee ? base : 'none' as const, oxford ? 'oxford' as const : 'none' as const, ...(vestInside() ? [S.vest, S.mid] : [S.mid, S.vest]), S.outer, S.coat, scarfOn ? 'scarf' as const : 'none' as const];
  /** Rebuilds a top only when something that changes its shape has changed. */
  const SLOPE_FITTED = 0.4, SLOPE_BOXY = 0.74; setShoulderSlope((layersOn as string[]).some(id => id !== 'none' && !(id in STYLES.vest) && fitHere(id) === 'boxy') ? SLOPE_BOXY : SLOPE_FITTED);
  const wear = (id: Exclude<TopItem, 'none'>, build: () => Piece[]) => {
    const top = tops[id], key2 = JSON.stringify([layersOn.map(k => k !== 'none' && [fitOf(k), materialOf(k), topOf(k), isShut(k)]), S.cut.rise, S.cut.thigh, S.shoe, beltOn(), layersOn, open, undone, S.bag, S.scarf, scarfOn && wrapOf(), id === 'oxford' && [creased(), campCollar()], id === 'quilted' && topSnapUndone(), sleevesOf(id)]);
    if (top.key === key2) return;
    const make = () => { setSlack(fitOf(id) === 'boxy' ? BOXY_SLACK : 1); return build(); };
    if (planning) toBuild.push({ id, key: key2, build: make }); else { top.key = key2; top.cloth.load(madeAhead(id, key2) ?? make()); }
  };
  // A layer with another over it stays close to its smooth shape, so its folds cannot poke through.
  const UNDER = 0.35, under: Room = { reach: 0.16, inward: 0.12, outward: 0.08 };
  if (oxford) wear('oxford', () => {
    const cut = FITS[fitOf('oxford')], feel = SHIRT_FEEL[materialOf('oxford')], hemY = hemOf('oxford'), tucked = topOf('oxford') === 'tucked', gap = shirtFront;
    // A long button-down has a curved hem, higher at the sides.
    const hem = (a: number) => hemY + (hemY === LONG_HEM_Y ? 2 : hemY === REGULAR_HEM_Y ? 1.4 : 0) * Math.cos(a) ** 2;
    const buttons: number[][] = []; for (let y = FIRST_BUTTON_Y; y > Math.max(hemY, tucked ? f.waistY : 0) + 0.8; y -= SHIRT_BUTTON_GAP) if (!camp || y < campCut.low) buttons.push([gap ? FRONT + gap(y) + (open || gap(y) ? 0.05 : 0.02) : FRONT, y]);
    if (undone === ALL_BUT_ONE) buttons.push([FRONT + 0.02, f.waistY + RALPH_BUTTON]);
    const creases = lerp(0.08, 1.15, creased()), hang = lerp(0.5, 1, creased()); // a pressed shirt keeps only the soft folds it hangs in
    const folds = bodyFolds({ fan: 0.2 * creases, drape: 0.12 * hang, crumple: 0.15 * feel.crumple * creases, gather: tucked ? 0.1 * hang : 0, gatherY: f.waistY + 0.9, billow: tucked && fitOf('oxford') === 'boxy' ? 0.22 : 0 });
    const sleeves = sleevesOf('oxford'), arm: ArmPlan = sleeves === 'short' ? { drop: roomyArm('oxford'), end: SHORT_SLEEVE_Y, extra: (sleevesCovered ? 0.2 : 0.6) + armFit('oxford'), cuff: 0.3, folds: { elbow: 0, stack: 0.06, roll: 0.05, hang: 0.14 }, room: sleevesCovered ? under : { reach: 0.4, inward: 0.25, outward: 0.5 }, stiff: feel.stiff, depth: sleevesCovered ? UNDER : undefined }
      // Turned up in two folds, so the roll stands off the rest of the sleeve. Under another sleeve it is pressed flat
      : sleeves === 'cuffed' ? { drop: roomyArm('oxford'), end: CUFFED_SLEEVE_Y, extra: (sleevesCovered ? 0.2 : 0.25) + armFit('oxford'), cuff: ROLL_HIGH, folds: { elbow: 0.2 * creases, stack: 0.24 * creases, roll: 0.07 * creases, hang: 0.12 * creases }, shape: y => sleevesCovered ? 0 : 0.2 * (1 - smooth(ROLL_HIGH - 0.15, ROLL_HIGH + 0.1, y - CUFFED_SLEEVE_Y)) + 0.07 * (1 - smooth(ROLL_HIGH / 2 - 0.1, ROLL_HIGH / 2 + 0.1, y - CUFFED_SLEEVE_Y)), room: sleevesCovered ? under : { reach: 0.5, inward: 0.2, outward: 0.5 }, stiff: feel.stiff, depth: sleevesCovered ? UNDER : undefined }
      : { drop: roomyArm('oxford'), end: 35.3, extra: 0.2 + armFit('oxford'), cuff: 1.9, folds: { elbow: 0.24 * creases, stack: 0.22 * creases, roll: 0.07 * creases, hang: 0.12 * creases }, shape: y => -Math.max(0, armFit('oxford')) * (1 - smooth(37, 40, y)) + (sleevesCovered ? -0.25 * (1 - smooth(40, 46, y)) : 0.28 * Math.exp(-(((y - 39) / 2) ** 2)) - 0.18 * (1 - smooth(37, 38, y))), room: sleevesCovered ? under : { reach: 0.6, inward: 0.22, outward: 0.6 }, stiff: feel.stiff, depth: sleevesCovered ? UNDER : undefined, buttons: sleevesCovered ? [] : [[BACK + 0.6, 36.3]] };
    return [bodyPiece({ size: oxfordSize, hem, folds, depth: covered ? UNDER : undefined, stiff: feel.stiff, gap, shut: undone > 0, wholeSheet: !!gap, room: covered ? under : { reach: scarfOn ? 0.4 : 0.65, inward: open ? 0.15 : 0.3, outward: scarfOn ? 0.2 : 0.7 }, still: tucked ? y => smooth(f.waistY - 0.2, f.waistY + 1.6, y) : undefined, buttons, buttonSize: 0.2, lift: 0.04 }), armPiece(arm, 0), armPiece(arm, 1)];
  });
  if (seen.tee) wear(base, () => {
    const { stiff } = SHIRT_FEEL.jersey, tucked = topOf(base) === 'tucked';
    // Under an open button-down the sleeves stay slim enough to disappear inside the shirt's.
    const long = sleevesOf('tee') === 'long', arm: ArmPlan = long ? { drop: teeUnder ? 0 : roomyArm('tee'), end: TEE_CUFF_Y, extra: teeUnder ? -0.25 : 0.15 + armFit('tee'), cuff: 1.2, folds: teeUnder ? { elbow: 0.08, stack: 0.08, roll: 0.03, hang: 0 } : { elbow: 0.2, stack: 0.18, roll: 0.06, hang: 0.1 }, shape: y => -Math.max(0, teeUnder ? 0 : armFit('tee')) * (1 - smooth(37, 40, y)), room: teeUnder || sleevesCovered ? under : { reach: 0.5, inward: 0.2, outward: 0.5 }, stiff, depth: teeUnder || sleevesCovered ? UNDER : undefined }
      : teeUnder ? { end: 48, extra: -0.35, cuff: 0.3, folds: { elbow: 0, stack: 0, roll: 0, hang: 0 }, room: under, stiff, depth: 0 }
      : { drop: roomyArm('tee'), end: fitOf('tee') === 'boxy' ? 46.2 : 47.5, extra: 0.4 + armFit('tee'), cuff: 0.3, folds: { elbow: 0, stack: 0.06, roll: 0.05, hang: 0.14 }, room: sleevesCovered ? under : { reach: 0.4, inward: 0.25, outward: 0.5 }, stiff, depth: sleevesCovered ? UNDER : undefined };
    const room: Room = teeUnder ? { reach: 0.3, inward: 0.15, outward: 0.15 } : covered ? under : { reach: 0.65, inward: 0.3, outward: 0.7 };
    const body = bodyPiece({ size: teeSize, hem: () => hemOf(base), folds: bodyFolds({ fan: 0.14, drape: 0.16, crumple: 0.07, gather: tucked ? 0.07 : 0, gatherY: f.waistY + 0.9, billow: tucked && fitOf(base) === 'boxy' ? 0.17 : 0 }), depth: teeUnder ? (undone ? 0.2 : 0.6) : covered ? UNDER : undefined, stiff, room, still: tucked ? y => smooth(f.waistY - 0.2, f.waistY + 1.6, y) : undefined });
    return tank ? [body] : [body, armPiece(arm, 0), armPiece(arm, 1)];
  });
  const tieOn = S.scarf === 'tie' && !seen.turtle; for (const m of tie) m.visible = tieOn; if (tieOn) layTie(oxford && !open ? oxfordSize : seen.tee ? teeSize : bareSize, f.waistY, oxford);
  shirtCollar.visible = oxford; collarButtons.forEach(b => { b.visible = oxford && !camp && !inPullover() && !scarfOn; }); for (const { mesh } of campLapels) mesh.visible = false;
  const overChain: Front[] = []; // the layers that go on after the chain
  const underCollar: NonNullable<CollarPlan['over']> = []; let shirtCollarPlan: CollarPlan | null = null;

  /** The next layer out: a set distance outside the one below, falling straight from the chest rather than following the waist in. */
  const overBoxy = (id: string) => (layersOn as string[]).slice(0, (layersOn as string[]).indexOf(id)).some(k => k !== 'none' && fitHere(k) === 'boxy');
  const FULLEST_Y = 51;
  // A layer with another over it is held nearly still, so it needs far less air beneath it, and its puffed waist is pressed flat.
  const CLOSE = 0.34, CLOSE_SLEEVE = 0.38, PRESSED = 0.35, coveredUp = (id: string) => { const all = layersOn as string[]; return all.slice(all.indexOf(id) + 1).some(k => k !== 'none' && k !== 'scarf'); };
  const puffOf = (id: string) => coveredUp(id) ? PRESSED : 1, sleeveAir = (air: number, hidden: boolean) => hidden ? Math.min(air, CLOSE_SLEEVE) : air;
  const layerOver = (under: Size, underHem: number, open: number, boxy: number, id: string): Size => {
    const near = coveredUp(id) ? Math.min(open, CLOSE) : open;
    const chest = under(52);
    const following: Size = y => {
      const shape = fitHere(id), space = near + (shape === 'boxy' ? 0.25 : shape === 'slim' ? -0.06 : 0) * (1 - smooth(shape === 'boxy' ? 47 : 50, shape === 'boxy' ? BOXY_END_Y : 57, y));
      const u = under(Math.max(y, underHem)), hang = (shape === 'slim' ? 0.1 : shape === 'boxy' ? 1 : boxy) * (1 - smooth(50, 55, y)), p = overPants(y, (worn ? 0.85 : 0.45) + space + open - near); // his hips keep their room
      return { rx: larger(lerp(u.rx, Math.max(u.rx, chest.rx), hang) + space, p.rx), rz: larger(lerp(u.rz, Math.max(u.rz, chest.rz), shape === 'boxy' ? hang * BOXY_DEPTH : hang) + Math.min(space, near), p.rz) };
    };
    // Over something boxy it is already full, so it hangs straight from its widest point and never comes back in.
    return settled(y => {
      let b = following(y); if (overBoxy(id)) for (let h = FULLEST_Y; h > y; h--) { const above = following(h); b = { rx: Math.max(b.rx, above.rx), rz: Math.max(b.rz, above.rz) }; }
      return b;
    });
  };
  // Cardigan, buttoned to a V neck
  const inner = oxford ? 'oxford' : seen.tee ? base : null;
  let drop = inner ? roomyArm(inner) : 0, outside = oxford ? oxfordSize : seen.tee ? teeSize : bareSize, outsideHem = inner ? hemOf(inner) : f.waistY - 1.2, sleeveRoom = inner ? 0.2 + Math.max(0, armFit(inner)) : 0, neckRoom = 1.15 + (teeUnder && seen.tee ? OVER_TEE : 0);
  const midHidden = vestOn || jacketOn || coatOn, midSleevesHidden = jacketOn || coatOn;
  knitNeck.visible = ((S.mid === 'fisherman' || S.mid === 'crewneck') && !(PS2 && scarfOn)) || turtle; // a scarf covers a roll neck, and coarse polygons would let scraps of it through
  /** Neckband: starts on the garment, then follows a profile of [distance from the neck's centre, height]. An oval one is `flatter` by that many inches front to back. */
  const neckBand = (id: 'crewneck' | 'fisherman' | 'turtleneck', size: Size, profile: number[][], flatter = 0) => {
    const START_Y = 57.7, start = size(START_Y);
    swap(knitNeck, tube(profile.length, 60, (i, a) => {
      const [q, y] = i ? profile[i - 1] : [0, START_Y], rx = i ? q : start.rx + 0.06, rz = i ? q - flatter : start.rz + 0.06;
      return { x: Math.cos(a) * rx, y: y - 0.3 * Math.max(0, Math.sin(a)) * (1 - smooth(59.5, 61, y)), z: Math.sin(a) * rz, w: torsoWeights(y) };
    }));
    knitNeck.material = collarSheets[id].mat; solid.set(knitNeck, knitNeck.material);
  };
  if (turtle) {
    drop = roomyArm('turtleneck'); const dropNow = drop;
    // Thin turtleneck, worn on its own in place of the shirt
    const size = innerSize('turtleneck', 0.5), tucked = topOf('turtleneck') === 'tucked', end = turtleneckEnd(hemOf('turtleneck')), extra = 0.1 + armFit('turtleneck'), stiff = 0.04;
    const arm: ArmPlan = { drop: dropNow, end: 35.4, extra, cuff: 1.8, folds: { elbow: 0.2, stack: 0.16, roll: 0.05, hang: 0.1 }, shape: y => -Math.max(0, extra) * (1 - smooth(37, 39.5, y)), room: midSleevesHidden ? under : { reach: 0.4, inward: 0.16, outward: 0.45 }, stiff, depth: midSleevesHidden ? UNDER : undefined };
    wear('turtleneck', () => [bodyPiece({ size, hem: () => end, folds: bodyFolds({ fan: 0.13, drape: 0.12, crumple: 0.06, gather: tucked ? 0.06 : 0, gatherY: f.waistY + 0.9 }), depth: midHidden ? UNDER : undefined, stiff, room: midHidden ? under : { reach: 0.45, inward: 0.2, outward: 0.5 }, still: y => tucked ? smooth(f.waistY - 0.2, f.waistY + 1.6, y) : lerp(0.3, 1, smooth(end, end + 2.5, y)) }), armPiece(arm, 0), armPiece(arm, 1)]);
    neckBand('turtleneck', size, [[3.3, 58.9], [3.22, 59.2], [3.16, 59.9], [3.08, 60.6], [2.9, 61.1], [2.65, 61.25], [2.42, 61], [2.35, 60]]);
    outside = size; outsideHem = end; sleeveRoom = 0.2 + Math.max(0, extra); neckRoom = 1.2;
  }
  setSquared(null);
  const chainOver = oxford && !teeUnder && !inPullover() && !tieOn && !shirtFront; // over a buttoned shirt, coming out from under its collar. Under one that is open at the neck, it lies on whatever he has on beneath
  if (shirtFront && !inPullover()) overChain.push({ size: oxfordSize, gap: shirtFront });
  const chainOn = chainOver ? oxfordSize : oxford ? (seen.tee ? teeSize : bareSize) : outside; // a chain lies straight on the T-shirt, and everything else goes over it
  const hoodRoom = neckRoom, collarsOn: CollarPlan[] = [], noted = (plan: CollarPlan) => { collarsOn.push(plan); return plan; };
  if (S.mid === 'hoodie') {
    drop += roomyArm('hoodie'); const dropNow = drop;
    // Fleece pullover: soft and heavy, gathered above ribbed cuffs and hem
    const base = layerOver(outside, outsideHem, 0.55, 0.7, 'hoodie'), extra = sleeveRoom + sleeveAir(0.55, jacketOn || coatOn) + armFit('hoodie'), stiff = 0.12;
    const size: Size = y => { const b = base(y), d = overBoxy('hoodie') ? 0 : 0.45 * puffOf('hoodie') * Math.exp(-(((y - FISHERMAN_HEM_Y - 3.8) / 1.8) ** 2)) - 0.15 * (1 - smooth(FISHERMAN_HEM_Y + 1, FISHERMAN_HEM_Y + 2.6, y)); return { rx: b.rx + d, rz: b.rz + d }; };
    const arm: ArmPlan = { drop: dropNow, end: 35.7, extra, cuff: 2.4, folds: { elbow: 0.3, stack: 0.34, roll: 0.14, hang: 0.16 }, shape: y => -(0.35 + Math.max(0, extra - 0.75)) * (1 - smooth(38, 39.4, y)) + 0.3 * Math.exp(-(((y - 40.2) / 1.6) ** 2)), room: midSleevesHidden ? under : { reach: 0.6, inward: 0.22, outward: 0.7 }, stiff, depth: midSleevesHidden ? UNDER : undefined };
    wear('hoodie', () => [bodyPiece({ size, hem: () => FISHERMAN_HEM_Y, folds: bodyFolds({ fan: 0.2, drape: 0.16, crumple: 0.1, gather: 0.07, gatherY: FISHERMAN_HEM_Y + 3 }), depth: midHidden ? UNDER : undefined, stiff, room: midHidden ? under : { reach: 0.6, inward: 0.22, outward: 0.7 }, still: y => lerp(0.2, 1, smooth(FISHERMAN_HEM_Y, FISHERMAN_HEM_Y + 3, y)) }), armPiece(arm, 0), armPiece(arm, 1)]);
    outside = size; outsideHem = FISHERMAN_HEM_Y; sleeveRoom = extra + 0.05; neckRoom = 1.7;
  }
  if (S.mid === 'crewneck') {
    drop += roomyArm('crewneck'); const dropNow = drop;
    // Plain, thinner pullover with a slim ribbed neckband
    const base = layerOver(outside, outsideHem, 0.42, 0.45, 'crewneck'), extra = sleeveRoom + sleeveAir(0.4, jacketOn || coatOn) + armFit('crewneck'), stiff = materialOf('crewneck') === 'merino' ? 0.05 : 0.12, loose = { reach: 0.5, inward: 0.2, outward: 0.55 };
    const wide: Size = y => { const b = base(y), d = overBoxy('crewneck') ? 0 : 0.25 * puffOf('crewneck') * Math.exp(-(((y - FISHERMAN_HEM_Y - 3.6) / 1.7) ** 2)); return { rx: b.rx + d, rz: b.rz + d }; }, size = settled(necked(wide, NECK_HALF, NECK_HALF, outside));
    const arm: ArmPlan = { drop: dropNow, end: 35.8, extra, cuff: 2.3, folds: { elbow: 0.26, stack: 0.28, roll: 0.08, hang: 0.12 }, shape: y => -(0.25 + Math.max(0, extra - 0.6)) * (1 - smooth(38, 39.4, y)) + 0.2 * Math.exp(-(((y - 40.2) / 1.5) ** 2)), room: midSleevesHidden ? under : loose, stiff, depth: midSleevesHidden ? UNDER : undefined };
    const BAND_FOOT_Y = 58.4, foot = size(BAND_FOOT_Y); // where the knit ends and the neckband is sewn on
    wear('crewneck', () => [bodyPiece({ size, top: BAND_FOOT_Y, hem: () => FISHERMAN_HEM_Y, folds: bodyFolds({ fan: 0.17, drape: 0.15, crumple: 0.07, gather: 0, gatherY: 0 }), depth: midHidden ? UNDER : undefined, stiff, room: midHidden ? under : loose, still: y => lerp(0.25, 1, smooth(FISHERMAN_HEM_Y, FISHERMAN_HEM_Y + 3, y)) }), armPiece(arm, 0), armPiece(arm, 1)]);
    const band = foot.rx - (jacketOn || coatOn ? 0.16 : 0); neckBand('crewneck', size, [[band + 0.1, 58.3], [band + 0.06, 58.6], [band - 0.12, 59], [band - 0.28, 59.15], [band - 0.42, 59.05], [band - 0.45, 58.5]], foot.rx - foot.rz);
    outside = size; outsideHem = FISHERMAN_HEM_Y; sleeveRoom = extra + 0.05; neckRoom = 1.7;
  }
  if (S.mid === 'fisherman') {
    drop += roomyArm('fisherman'); const dropNow = drop;
    // Thick cabled pullover over the shirt, with deep ribs at the hem and cuffs
    const base = layerOver(outside, outsideHem, 0.62, 0.5, 'fisherman'), extra = sleeveRoom + sleeveAir(0.55, jacketOn || coatOn) + armFit('fisherman'), stiff = 0.2;
    const size: Size = y => { const b = base(y), d = overBoxy('fisherman') ? 0 : 0.4 * puffOf('fisherman') * Math.exp(-(((y - FISHERMAN_HEM_Y - 4) / 1.9) ** 2)); return { rx: b.rx + d, rz: b.rz + d }; };
    const arm: ArmPlan = { drop: dropNow, end: 35.9, extra, cuff: 2.7, folds: { elbow: 0.24, stack: 0.26, roll: 0.1, hang: 0.1 }, shape: y => -(0.3 + Math.max(0, extra - 0.75)) * (1 - smooth(38.4, 40, y)) + 0.25 * Math.exp(-(((y - 40.6) / 1.6) ** 2)), room: midSleevesHidden ? under : { reach: 0.5, inward: 0.2, outward: 0.6 }, stiff, depth: midSleevesHidden ? UNDER : undefined };
    wear('fisherman', () => [bodyPiece({ size, hem: () => FISHERMAN_HEM_Y, folds: bodyFolds({ fan: 0.14, drape: 0.16, crumple: 0.04, gather: 0, gatherY: 0 }), depth: midHidden ? UNDER : undefined, stiff, room: midHidden ? under : { reach: 0.5, inward: 0.2, outward: 0.6 }, still: y => lerp(0.25, 1, smooth(FISHERMAN_HEM_Y, FISHERMAN_HEM_Y + 3, y)) }), armPiece(arm, 0), armPiece(arm, 1)]);
    const NECK_UNDER = 3.55, neck = jacketOn || coatOn || scarfOn ? Math.min(NECK_UNDER, size(58.7).rx) : size(58.7).rx; neckBand('fisherman', size, [[neck + 0.12, 58.5], [neck + 0.02, 58.95], [neck - 0.2, 59.2], [neck - 0.45, 59.1], [neck - 0.6, 58.6]]);
    outside = size; outsideHem = FISHERMAN_HEM_Y; sleeveRoom = extra + 0.05; neckRoom = 1.75;
  }
  const COLLAR_FOOT_Y = 58.6, NECK = NECK_HALF; // cardigans and vests end at the base of the shirt's collar, close to the neck
  const putOnCardigan = () => {
    if (S.mid !== 'cardigan') return;
    drop += roomyArm('cardigan'); const dropNow = drop;
    const base = layerOver(outside, outsideHem, 0.42, 0.45, 'cardigan'), knitArm = sleeveRoom + 0.35 + armFit('cardigan'), knitFeel = materialOf('cardigan');
    // The ribbed hem pulls in, and the knit above it rolls over slightly.
    const wide: Size = y => { const b = base(y), d = overBoxy('cardigan') ? 0 : 0.22 * puffOf('cardigan') * Math.exp(-(((y - CARDIGAN_HEM_Y - 3.4) / 1.6) ** 2)); return { rx: b.rx + d, rz: b.rz + d }; };
    const size = settled(necked(wide, NECK, NECK, outside));
    const shut = isShut('cardigan'), gap = foldLine({ ...TAILORED.blazer, low: V_BOTTOM }, size, size(NECK_JOIN_Y).rx, shut ? knitFront(shut) : hung(size, CARDIGAN_HEM_Y, V_BOTTOM, knitFront(shut)));
    const hidden = (vestOn && !vestInside()) || jacketOn || coatOn, sleevesHidden = jacketOn || coatOn, loose = { reach: 0.5, inward: 0.2, outward: 0.55 };
    wear('cardigan', () => {
      const buttons: number[][] = []; for (let y = CARDIGAN_HEM_Y + 1.1; y < V_BOTTOM; y += 2.75) buttons.push([FRONT + (shut ? 0.05 : gap(y) + BUTTON_ANGLE), y]);
      const depth = hidden ? UNDER : undefined, room = hidden ? under : loose, stiff = knitFeel === 'merino' ? 0.05 : 0.13;
      const arm: ArmPlan = { drop: dropNow, end: 36, extra: knitArm, cuff: 2.6, folds: { elbow: 0.26, stack: 0.3, roll: 0.08, hang: 0.1 }, shape: y => -(0.25 + Math.max(0, knitArm - 0.55)) * (1 - smooth(38.6, 40, y)) + 0.22 * Math.exp(-(((y - 40.6) / 1.5) ** 2)), room: sleevesHidden ? under : loose, stiff, depth: sleevesHidden ? UNDER : undefined };
      return [bodyPiece({ size, hem: () => CARDIGAN_HEM_Y, folds: bodyFolds({ fan: 0.16, drape: 0.14, crumple: 0.06, gather: 0, gatherY: 0 }), gap, drawnGap: knitGap(shut), swing: shut ? 0 : 0.25, top: COLLAR_FOOT_Y, depth, stiff, room, still: y => lerp(0.25, 1, smooth(CARDIGAN_HEM_Y, CARDIGAN_HEM_Y + 3, y)), buttons, buttonSize: 0.33, lift: 0.05 }), armPiece(arm, 0), armPiece(arm, 1)];
    });
    underCollar.push({ size, gap }); overChain.push({ size, gap });
    outside = size; outsideHem = CARDIGAN_HEM_Y; sleeveRoom = knitArm + 0.05; neckRoom = Math.max(neckRoom, 1.55);
  };
  // Over a sweater, a chain lies on the knit, just outside the raised neckband
  const BAND_RAISED = 0.3, KNIT_FOLDS = 0.08, sweater = outside, chainOnKnit = S.mid === 'crewneck' || S.mid === 'fisherman', chainOnTop: Size = chainOnKnit ? y => { const { rx, rz } = sweater(y), off = KNIT_FOLDS + BAND_RAISED * smooth(57, 58.3, y); return { rx: rx + off, rz: rz + off }; } : chainOn;
  const cordsOn = outside; // a hoodie's cords lie on the hoodie, under any vest or jacket
  // Vests go over the shirt and knit and under any jacket. Only a suit vest goes under a cardigan.
  const putOnVest = () => {
    if (S.vest === 'none') return;
    const id = S.vest, tailored = id === 'suit', fishing = id === 'fishing', inside = vestInside(), end = inside ? CARDIGAN_HEM_Y + 0.6 : tailored ? SUIT_VEST_HEM_Y : fishing ? FISHING_HEM_Y : VEST_HEM_Y;
    const base = layerOver(outside, outsideHem, tailored ? (turtle ? 0.24 : 0.38) : 0.5, tailored ? (turtle ? 0.1 : 0.35) : 0.7, id), hidden = jacketOn || coatOn || inside, room = hidden ? under : tailored ? { reach: 0.22, inward: 0.12, outward: 0.2 } : { reach: 0.35, inward: 0.2, outward: 0.45 }, stiff = 0.22, depth = hidden ? UNDER : 1;
    // The shoulders run out over the top of the sleeve and stop at the armhole. Under a jacket the plain shape is enough.
    const SHOULDER_LINE = [[52, 6.6], [53.4, tailored ? 6.75 : 7], [55.6, tailored ? 6.7 : 7.15], [56.4, tailored ? 6.4 : 6.8], [57.3, 5.75], [58.05, 4.5], [59.1, 3.6]], SQUARENESS = 0.6;
    const wide: Size = hidden ? base : y => { const b = base(y); return y < 52 ? b : { rx: Math.max(b.rx, along(SHOULDER_LINE, y - 0.3 * sleeveRoom) + 0.4 * sleeveRoom), rz: b.rz }; };
    const size = settled(necked(wide, NECK, NECK, outside));
    const square = (y: number) => lerp(1, SQUARENESS, smooth(44, 49, y) * (1 - smooth(57, 58.6, y)));
    if (!hidden) setSquared(square);
    const HOLE_TOP = 56.75 + 0.35 * sleeveRoom, HOLE_BOTTOM = 48.6 - 0.3 * sleeveRoom, HALF_DEPTH = 2.5 + sleeveRoom;
    /** 0 on the edge of an armhole and 1 away from it, so padding thins out under the binding. */
    const offArmhole = (a: number, y: number) => smooth(0.08, 0.4, Math.abs(Math.hypot((2 * y - HOLE_TOP - HOLE_BOTTOM) / (HOLE_TOP - HOLE_BOTTOM), (Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** square(y) * size(y).rz) / HALF_DEPTH) - 1));
    /** Padded binding round an armhole, lying on the side of the vest. */
    const armhole = (n: number) => {
      const ROWS = 56, COLS = 10, pad = hidden ? 0.01 : tailored ? 0.07 : fishing ? 0.13 : 0.2;
      const g = () => tube(ROWS, COLS, (i, t) => {
        const phi = (i / ROWS) * TURN - Math.PI / 2, y = lerp(HOLE_BOTTOM, HOLE_TOP, (Math.sin(phi) + 1) / 2), z = HALF_DEPTH * Math.cos(phi), b = size(y);
        const x = b.rx * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(z) / b.rz) ** (2 / square(y)))), out = Math.cos(t) * pad;
        return { x: x + Math.sin(t) * pad, y: y + Math.sin(phi) * out, z: z + Math.cos(phi) * out, w: torsoWeights(y) };
      }, n === 1);
      return makePiece(g(), g(), ROWS, COLS, true, { stiff, limit: () => ({ reach: 0.02, inward: 0.02, outward: 0.02 }) });
    };
    const shut = isShut(id), snapUndone = topSnapUndone(), own = id === 'quilted' ? quiltedGap(shut, snapUndone) : (fishing ? fishingGap : vestGap)(shut), topButton = inside ? INNER_V_BOTTOM : id === 'quilted' ? quiltedTop(snapUndone) : VEST_V_BOTTOM, INNER_NECK = 0.8 /* under a cardigan it sits closer in, so a strip of it shows */, gap = foldLine({ ...TAILORED.blazer, low: topButton }, size, size(NECK_JOIN_Y).rx * (inside ? INNER_NECK : 1), shut ? () => -0.03 : hung(size, end, topButton, inside ? () => INNER_OPEN : own)), buttons: number[][] = [], SUIT_GAP = 2.35;
    if (!fishing) for (let y = end + (tailored ? 0.9 : 1.2); y < (tailored ? topButton : QUILTED_TOP); y += tailored ? SUIT_GAP : SNAP_GAP) buttons.push([FRONT + (shut && y < topButton ? 0.05 : gap(y) + BUTTON_ANGLE), y]);
    // A suit vest ends in two points either side of the front. A fishing vest's pockets stand out from it.
    const POINTS = inside ? 0 : 1.9, POINT_AT = 0.2, off = (a: number) => Math.abs(Math.atan2(Math.cos(a), Math.sin(a))), hem = (a: number) => tailored ? end - POINTS * Math.max(0, 1 - Math.abs(off(a) - POINT_AT - Math.max(0, gap(end))) / (off(a) < POINT_AT + Math.max(0, gap(end)) ? 0.22 : 0.75)) : end;
    const BULGE = 0.55, SOFT = 0.07, cloth = bodyFolds(tailored ? { fan: 0.06, drape: 0.04, crumple: 0.03, gather: 0, gatherY: 0 } : { fan: 0.1, drape: 0.1, crumple: 0.08, gather: 0, gatherY: 0 });
    const bulge = (a: number, y: number) => { let most = 0; if (Math.sin(a) > 0) for (const [a0, a1, low, top] of FISHING_POCKETS) most = Math.max(most, smooth(a0 - SOFT, a0 + SOFT, off(a)) * (1 - smooth(a1 - SOFT, a1 + SOFT, off(a))) * smooth(low - 0.4, low + 0.6, y) * (1 - smooth(top - 0.3, top + 0.7, y))); return most * BULGE; };
    // Ten points across each diamond. The padding thins out at the bound edges.
    const QUILT_GRID: [number, number] = [96, QUILT.count * 10], flatEdge = (a: number, y: number) => smooth(0.02, 0.16, off(a) - Math.max(0, gap(y))) * smooth(end, end + 0.9, y) * (1 - smooth(55, 58, y)) * offArmhole(a, y);
    wear(id, () => [bodyPiece({ size, hem, folds: fishing ? (a, y) => cloth(a, y) + bulge(a, y) : id === 'quilted' ? (a, y) => cloth(a, y) + padding(a, y) * flatEdge(a, y) : cloth, grid: id === 'quilted' ? QUILT_GRID : undefined, gap, drawnGap: own, top: COLLAR_FOOT_Y, stiff, faced: tailored, depth, room: !tailored && !hidden ? { ...room, outward: 0.7 } : room, buttons, buttonSize: tailored ? 0.26 : 0.3, lift: 0.06, square: hidden ? undefined : square }), armhole(0), armhole(1)]);
    underCollar.push({ size, square: hidden ? undefined : square, padded: id === 'quilted' && !hidden ? 0.24 : 0, gap }); overChain.push({ size, gap });
    outside = size; outsideHem = tailored ? end - 0.8 : end; sleeveRoom += 0.12; neckRoom += 0.15;
  };
  for (const putOn of vestInside() ? [putOnVest, putOnCardigan] : [putOnCardigan, putOnVest]) putOn();
  // The shirt's collar comes last, because it folds down over a vest
  const RIDES_UP = 0.12; setCollarUnderStrap(camp && !jacketOn && !coatOn && !scarfOn && underCollar.length ? RIDES_UP + Math.max(...underCollar.map(l => l.padded ?? 0)) : 0);
  if (camp) tailor(campCut, oxfordSize, shirtFront!, campNeck, jacketOn || coatOn || scarfOn, campLapels, shirtCollar, collarSheets.oxford, [1 / SHIRT_COLLAR_INCHES[0], 1 / SHIRT_COLLAR_INCHES[1]], scarfOn ? [] : underCollar);
  else if (oxford) {
    const underRib = S.outer === 'bomber' || S.outer === 'shell' || S.outer === 'fleece' || S.outer === 'puffer' || (S.outer in HOODED && isShut(S.outer)); // a collar that stands up goes round the outside of the shirt's
    const crew = inPullover() || scarfOn; // a crew neck or a scarf holds the collar points inside
    const plan: CollarPlan = { extra: crew ? 0 : 0.1, gap: open ? SHIRT_COLLAR_GAP : tieOn ? 0.24 : undone ? 0.13 + 0.12 * Math.min(undone, 3) : 0.13, stand: 1.25, fall: crew ? 0.95 : 1.75, point: crew ? 0.2 : 1.35, spread: crew ? 0.3 : underRib ? 0.12 : covered ? 0.55 : 1, on: crew ? undefined : oxfordSize, flat: jacketOn || coatOn, close: jacketOn || coatOn, over: crew ? undefined : underCollar }; if (shirtFront && !tieOn && !crew) Object.assign(plan, sewnOn(oxfordSize, shirtFront, plan.extra)); shirtCollarPlan = plan; swap(shirtCollar, collar(plan));
    collarButtons.forEach((b, n) => { const q = collarPoint(plan, 6.6, n ? 0.985 : 0.015); b.position.set(q.x * 1.02, q.y - SPINE_Y, q.z + 0.06); });
  }
  // Scarf: a loop round the neck and two ends. It goes inside tailoring, tall padded necks and hoods, and wraps over the collar of any other jacket.
  // Bundled up, it fills the neck from the inside of every collar, with its ends tucked away.
  const wrap = wrapOf(), bundled = scarfOn && wrap === 'bundled', scarfOver = scarfOn && wrap === 'loose' && S.outer in WRAPPED_OVER && !coatOn && S.mid !== 'hoodie';
  const scarfTucked = bundled || wrap === 'tucked' || (isShut(S.outer) && !scarfOver); // under a closed jacket only the loop shows
  fringe.visible = scarfOn && !scarfTucked;
  /** Three turns of cloth stacked from the shoulders to the chin. Each fills the space between his neck and its own outer edge, so none stands away from him. */
  const layBundle = () => {
    const under = outside, room = neckRoom /* as it is now: the weather page builds this only after the coat has added its own */, held = jacketOn || coatOn || S.mid === 'hoodie', TURN_ROWS = 120, TURN_COLS = 36, NECK = 2.15, NECKLINE = COLLAR_BASE_Y + 0.5, LOOSE_OVER = 0.45, SPILL = 2, CLEAR = 0.08, MOST_PUSH = 0.35, DEEPEST = 0.29 /* the most a fold stands out */;
    const TALL_COLLAR = 61.1, WOOL_COLLAR = 60.6, FOLDED_COLLAR = 60.1, tall = S.mid === 'hoodie' || S.outer in HOODED || S.coat in HOODED || (S.outer in HIGH_COLLARS && S.outer !== 'shearling'), collarTop = tall ? TALL_COLLAR : S.outer === 'shearling' ? WOOL_COLLAR : FOLDED_COLLAR; // where the tops of the collars that could hold it are
    /** The furthest out cloth can go: inside a collar up to its top edge, then free to spill over it. */
    const most = (a: number, y: number) => held ? 2.35 + roomAt(room + SCARF_ROOM, a) - CLEAR + SPILL * smooth(collarTop, collarTop + LOOSE_OVER, y) : Infinity;
    // From the bottom up, in inches: height of the middle, half height, how far out it reaches, how much it dips at the throat, and how far and which way it slants
    const TURNS = [{ y: 59.5, half: 1, out: 1.8, dip: 0.75, slant: 0.16, way: 0.4 }, { y: 60.4, half: 0.9, out: 1.95, dip: 0.7, slant: 0.24, way: 2.6 }, { y: 61.1, half: 0.75, out: 1.65, dip: 0.75, slant: 0.2, way: 5.2 }];
    const turn = (n: number, amount: number) => { const { y, half, out, dip, slant, way } = TURNS[n], base = NECK + (held ? 0.3 : 0); return tube(TURN_ROWS, TURN_COLS, (i, t) => {
      const a = FRONT - (i / TURN_ROWS) * TURN, front = Math.max(0, Math.sin(a)), puff = 1 + 0.1 * Math.sin(a * 2 + n * 2.3) + 0.07 * Math.sin(a * 5 + n);
      const wide = (out * puff + base - NECK) / 2, outer = Math.max(0, Math.cos(t));
      // Folds run round with the cloth, drifting up and down, with a few short creases where it bunches
      const pleat = amount * outer ** 0.5 * (0.2 * ridge(Math.sin(t) * 2.6 + 0.7 * Math.sin(a * 2 + n) + a * (n % 2 ? 1 : -1)) + 0.09 * ridge(a * 4.5 + Math.sin(t) * 1.3 + n * 1.7 + Math.sin(a * 2)));
      const up = y + slant * Math.sin(a + way) - dip * front ** 2 + Math.sin(t) * (half * puff + pleat * 0.6), far = Math.min(NECK + wide + Math.cos(t) * wide + pleat, most(a, up) + (pleat - amount * DEEPEST) * 0.3), q = { x: Math.cos(a) * far, y: up, z: Math.sin(a) * far };
      if (!held && outer && up < NECKLINE) { const on = restOn(under, { ...q }, CLEAR), pushed = Math.hypot(on.x - q.x, on.y - q.y, on.z - q.z), share = (1 - smooth(COLLAR_BASE_Y, NECKLINE, up)) * Math.min(1, MOST_PUSH / Math.max(pushed, MOST_PUSH)); q.x = lerp(q.x, on.x, share); q.y = lerp(q.y, on.y, share); q.z = lerp(q.z, on.z, share); } // only the shoulders hold it out: a garment's size above its neckline is not real cloth
      return { ...q, w: [['spine', 1]] };
    }); };
    wear('scarf', () => { const feel = { stiff: 0.12, shade: 0.7, limit: () => held ? { reach: 0.06, inward: 0.06, outward: 0.04 } : { reach: 0.1, inward: 0.08, outward: 0.12 } }; return TURNS.map((_, n) => makePiece(turn(n, 0), turn(n, 1), TURN_ROWS, TURN_COLS, true, feel)); });
    neckRoom += SCARF_ROOM;
  };
  /** A garment as something hanging from the chest sees it: from its fullest part, straight down. */
  const CHEST_TOP = 51, hungFrom = (size: Size): Size => y => { const at = { ...size(y) }; for (let h = CHEST_TOP; h > y; h -= 1) at.rz = Math.max(at.rz, size(h).rz); return at; };
  /** Fringe: strands along each end. Rings shrink to a point between strands, so one tube can draw them all. */
  const layFringe = (ends: number[], halfWidth: (y: number) => number, lie: (n: number, y: number, x: number) => { x: number; z: number }) => {
    const STRANDS = 9, RINGS = 4, STRAND_R = 0.1, FRINGE_LENGTH = 1.5;
    swap(fringe, tube(STRANDS * 2 * RINGS - 1, 6, (i, t) => {
      const k = Math.floor(i / RINGS), ringNo = i % RINGS, n = k < STRANDS ? 0 : 1, q = (k % STRANDS) / (STRANDS - 1), x = lerp(-0.9, 0.9, q) * halfWidth(ends[n]), low = ringNo < 2, y = ends[n] + (low ? -FRINGE_LENGTH - 0.15 * Math.sin(k * 5) : 0.15), p = lie(n, ends[n], x), rad = ringNo === 0 || ringNo === 3 ? 0 : STRAND_R;
      return { x: p.x + (low ? 0.1 * Math.sin(k * 7) : 0) + Math.cos(t) * rad, y, z: p.z + Math.sin(t) * rad, w: torsoWeights(ends[n]) };
    }));
  };
  /** One length of cloth round the back of the neck, without a loop, made as two halves that meet at the nape. Draped, both ends hang straight down. Tucked in, they cross at the throat and fill the neck of a closed jacket. */
  const layStrip = () => {
    const room = neckRoom, chest = hungFrom(outside), crossed = wrap === 'tucked', inBlazer = S.outer === 'blazer'; // a blazer has a deep V to fill, and is cut close at the waist
    const ROWS = 110, COLS = 28, CHEST_SHARE = 0.68 /* of the rows, up to the side of the throat */, JOIN_Y = 58.4, NAPE_Y = crossed ? 60.5 : 60.2, JOIN_ANGLE = crossed ? 0.3 : 0.72 /* from the middle of the front */, SHEET_LONG = 18.6 /* inches of cloth the sheet is painted for */;
    const PRESSED_IN = 0.2 /* how much closer it lies where a blazer's button holds it */, BLAZER_END = LAPEL_LOW_Y + 1, JACKET_END = 55.6, ENDS = crossed ? [0, 1].map(() => inBlazer ? BLAZER_END : JACKET_END) : [38.6, 37.2], THICK = crossed ? 0.12 : 0.2, OFF_CHEST = crossed ? 0.14 : 0.28 /* a closed jacket presses it flat */, CROSS = crossed ? 2 * THICK : 0; // the first half crosses over the other
    const DRAWN_IN = crossed && !inBlazer ? 0.12 : 0 /* pulled in at the throat, clear of the collar's front edges */, neckR = (a: number) => 2.35 + roomAt(room, a) - DRAWN_IN * smooth(0, 0.9, Math.sin(a)), joinX = Math.sin(JOIN_ANGLE) * neckR(FRONT + JOIN_ANGLE), throat = Math.cos(JOIN_ANGLE) * neckR(FRONT + JOIN_ANGLE), chestTo = crossed ? 56.6 : 55; // how high it lies on the chest before it starts to turn round the neck
    const halfWidth = (y: number) => crossed ? (inBlazer ? lerp(0.3, 1.45, smooth(48.5, 57, y)) : lerp(0.35, 1.3, smooth(56, 59, y))) : lerp(inBlazer ? 1.2 : 1.5, 0.95, smooth(47, 58, y)), HALF_AT_NAPE = crossed ? 1.2 : 1;
    const onChest = (x: number, y: number) => { const s = chest(y); return s.rz * Math.sqrt(Math.max(0.2, 1 - (x / s.rx) ** 2)) + OFF_CHEST; };
    /** The middle of a half at height y, before it turns round the neck. */
    const middle = (n: number, y: number) => { const side = n ? -1 : 1, up = smooth(ENDS[n], JOIN_Y, y); return side * (crossed ? lerp(-0.3, joinX, up) : lerp(inBlazer ? 1.75 : 2.15, joinX, up) + 0.12 * Math.sin(y * 0.4 + n * 2) * (1 - up)); };
    const strip = (n: number, amount: number) => {
      const side = n ? -1 : 1, SMOOTHINGS = 30, FROM = Math.round(ROWS * CHEST_SHARE);
      let path = Array.from({ length: ROWS + 1 }, (_, i) => {
        if (i <= FROM) { const y = lerp(ENDS[n], JOIN_Y, i / FROM), x = middle(n, y); return V(x, y, lerp(onChest(x, y), throat, smooth(chestTo, JOIN_Y, y)) + (n ? 0 : CROSS) - (crossed && inBlazer ? PRESSED_IN * (1 - smooth(LAPEL_LOW_Y + 1, LAPEL_LOW_Y + 4, y)) : 0)); }
        const round = (i - FROM) / (ROWS - FROM), a = FRONT - side * lerp(JOIN_ANGLE, Math.PI, round), r = neckR(a) + (n ? 0 : CROSS * (1 - smooth(0, 0.4, round))); return V(Math.cos(a) * r, lerp(JOIN_Y, NAPE_Y, smooth(-0.2, 0.75, round)), Math.sin(a) * r);
      });
      for (let pass = 0; pass < SMOOTHINGS; pass++) path = path.map((p, i) => i && i < ROWS ? p.clone().multiplyScalar(2).add(path[i - 1]).add(path[i + 1]).multiplyScalar(0.25) : p);
      const long = [0]; for (let i = 1; i <= ROWS; i++) long.push(long[i - 1] + path[i].distanceTo(path[i - 1]));
      /** Which way is out, and which way is across: towards the middle on the chest, and up on the neck. */
      const frames = path.map((p, i) => { const on = path[Math.min(ROWS, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize(), out = V(p.x * 0.6, 0, p.z); if (i === ROWS) on.set(-side, 0, 0); out.addScaledVector(on, -out.dot(on)).normalize(); return { out, across: on.clone().cross(out).multiplyScalar(-side) }; });
      return tube(ROWS, COLS, (i, t) => {
        const p = path[i], { out, across } = frames[i], c = Math.cos(t), half = lerp(halfWidth(p.y), HALF_AT_NAPE, smooth(FROM, ROWS, i)), q = p.clone().addScaledVector(across, c * half);
        q.z += (onChest(q.x, p.y) - onChest(p.x, p.y)) * (1 - smooth(chestTo, chestTo + 2, p.y)); // its edges follow the chest round
        const pleats = crossed ? 0.13 * ridge(c * 3.6 + 0.7 * Math.sin(long[i] * 0.55 + n * 2)) + 0.05 * ridge(long[i] * 1.1 + c * 2) : 0.09 * ridge(c * 2.7 + 0.12 * long[i] + n), fold = amount * pleats * (crossed ? lerp(0.3, 1, smooth(56.5, 58, p.y)) : 1);
        q.addScaledVector(out, -side * Math.sin(t) * THICK + fold); // turned the other way on one side, so that both face out
        return { x: q.x, y: q.y, z: q.z, v: 1 - Math.abs(1 - long[i] / SHEET_LONG) /* past the end of the sheet, it is painted back the other way */, w: i > FROM ? [['spine', 1]] : torsoWeights(q.y) };
      });
    };
    wear('scarf', () => { const feel = { stiff: 0.12, shade: 0.6, limit: (_x: number, y: number) => ({ reach: crossed ? 0.06 : lerp(0.3, 0.06, smooth(50, 57, y)), inward: 0.06, outward: 0.06 }) }; return [0, 1].map(n => makePiece(strip(n, 0), strip(n, 1), ROWS, COLS, true, feel)); });
    if (!crossed) layFringe(ENDS, halfWidth, (n, y, x) => { const at = middle(n, y) + x; return { x: at, z: onChest(at, y) }; });
    neckRoom += SCARF_ROOM;
  };
  const layScarf = () => {
    if (bundled) { layBundle(); return; }
    if (wrap !== 'loose') { layStrip(); return; }
    const hoodOn = S.mid === 'hoodie', outside0 = outside, room = neckRoom; // as they are now, since the weather page builds this only after the coat has changed them
    const chest = hungFrom(outside0), LOOP_ROWS = 96, END_ROWS = 72, LOOP_COLS = 28, LOOP_Y = 59.7, TOP_Y = 58.8, loopR = (a: number) => 2.35 + roomAt(room, a), HALF_WIDTH = 1.45, ENDS = [40.2, 44];
    // Anything worn over the scarf presses it flatter, so it fits in the room collars and fronts leave for it
    const pressed = !scarfOver && (jacketOn || coatOn || hoodOn), thick = pressed ? 0.46 : 0.72, HALF_THICK = pressed ? 0.2 : 0.28, OFF_CHEST = pressed ? 0.28 : 0.45, droop = scarfTucked ? 1 : 1.35, ON_COLLAR = 0.62; // how far it sits off the jacket, in inches
    /** Middle of the loop's cloth at each angle. Over a collar it rests on the jacket, so the shoulders and chest hold it up and out. */
    const loopMiddle = (a: number) => { const q = { x: Math.cos(a) * loopR(a), y: LOOP_Y - droop * Math.max(0, Math.sin(a)) ** 2, z: Math.sin(a) * loopR(a) }; if (scarfOver) restOn(outside0, q, ON_COLLAR); return { out: Math.hypot(q.x, q.z), y: q.y }; }, loopFront = loopMiddle(FRONT).out;
    const loop = (amount: number) => tube(LOOP_ROWS, LOOP_COLS, (i, t) => {
      const a = FRONT - (i / LOOP_ROWS) * TURN, middle = loopMiddle(a), pleat = amount * (pressed ? 0.05 : 0.14) * ridge(t * 1.5 + a * 1.4 + 0.5 * Math.sin(a * 3)) + (pressed ? 0.02 : 0.05) * Math.sin(a * 5 + t);
      // A groove wanders round the outside, so it reads as cloth wrapped twice instead of one fat ring
      const groove = 0.35 * Math.sin(a + 0.8) + 0.15 * Math.sin(a * 3), from = Math.atan2(Math.sin(t - groove), Math.cos(t - groove)), dip = 0.3 * Math.exp(-((from / 0.28) ** 2));
      const out = middle.out + Math.cos(t) * (thick * (1 - dip) + pleat), up = middle.y + 0.22 * Math.sin(a * 2 + 0.6) + 0.18 * Math.cos(a) + Math.sin(t) * (1.2 + pleat);
      return { x: Math.cos(a) * out, y: up, z: Math.sin(a) * out, w: [['spine', 1]] };
    });
    /** Half the width of a hanging end: gathered where it leaves the loop, spreading as it falls. */
    const halfWidth = (y: number) => HALF_WIDTH * lerp(1, 0.52, smooth(49, 57.5, y));
    /** Middle of a hanging end at height y, lying on whatever is worn beneath. The top is hidden inside the loop. */
    const lie = (n: number, y: number, x: number) => {
      const fall = smooth(46, 57.5, y), sway = 0.22 * Math.sin(y * 0.33 + n * 2.1) * (1 - fall), mid = (n ? lerp(-1.35, -0.3, fall) : lerp(1.55, 0.35, fall)) + sway, s = chest(y), at = mid + x;
      const CROSS = 0.42, over = n ? 0 : CROSS * smooth(48, 53, y) * (1 - smooth(56.8, 58, y)); // one end crosses over the other just below the throat
      return { x: at, z: lerp(s.rz * Math.sqrt(Math.max(0.2, 1 - (at / s.rx) ** 2)) + OFF_CHEST + over, Math.sqrt(Math.max(1, loopFront ** 2 - at ** 2)), smooth(55, 58, y)) };
    };
    const end = (n: number, amount: number) => tube(END_ROWS, LOOP_COLS, (i, t) => {
      const y = lerp(ENDS[n], TOP_Y, i / END_ROWS), across = Math.cos(t), x = across * halfWidth(y), p = lie(n, y, x), high = smooth(47, 55, y) * (1 - smooth(57, 58.2, y));
      const fold = amount * ((pressed ? 0.06 : 0.1) * Math.sin(across * 4.6 + y * 0.2 + n * 2) + (pressed ? 0.05 : 0.1) * ridge(y * 0.45 + x + n)) * (0.35 + 0.65 * high);
      return { x: p.x, y, z: p.z + fold + Math.sin(t) * HALF_THICK, w: torsoWeights(y) };
    });
    wear('scarf', () => {
      const feel = { stiff: 0.12, shade: 0.5, limit: (_x: number, y: number) => ({ reach: 0.3 * (1 - 0.6 * smooth(52, 58, y)), inward: 0.1, outward: pressed ? 0.08 : 0.3 }) };
      return [makePiece(loop(0), loop(1), LOOP_ROWS, LOOP_COLS, true, { ...feel, limit: () => pressed ? { reach: 0.06, inward: 0.06, outward: 0.04 } : { reach: 0.14, inward: 0.1, outward: 0.2 } }), ...(scarfTucked ? [] : [0, 1]).map(n => makePiece(end(n, 0), end(n, 1), END_ROWS, LOOP_COLS, true, feel))];
    });
    layFringe(ENDS, halfWidth, lie);
    neckRoom += SCARF_ROOM;
  };
  if (scarfOn && !scarfOver) layScarf();
  if (PS2) for (const m of [...tops.scarf.cloth.materials, fringeMat]) { const by = (scarfOver ? SCARF_NUDGE_OVER : SCARF_NUDGE).toFixed(2); if (m.defines?.NUDGE !== by) { m.defines = { ...m.defines, NUDGE: by }; m.needsUpdate = true; } }
  /** Below the hips, long coats follow the thighs, so a raised knee moves them aside instead of poking through. */
  const LEG_FOLLOW = 0.95, withLegs = (x: number, y: number): Weights => {
    if (y >= PELVIS_Y) return torsoWeights(y);
    const t = LEG_FOLLOW * (1 - smooth(CROTCH_Y - 3, PELVIS_Y, y)), left = smooth(-3, 3, x); return [['pelvis', 1 - t], ['thigh0', t * left], ['thigh1', t * (1 - left)]];
  };
  const FOLDED = 0.4; let foldRoom = 0; // a coat's collar stands this much further out to clear a jacket collar folded over inside it
  outerCollar.visible = false; coatCollar.visible = coatOn && S.coat !== 'parka'; for (const { mesh } of [...jacketLapels, ...coatLapels]) mesh.visible = false;
  /** A jacket, open or done up. A parka and a mackinaw are cut the same way, though they go on over one. */
  const putOnJacket = (jacket: Exclude<typeof S.outer, 'none'> | 'parka' | 'mackinaw') => {
    const rainOn = jacket === 'rain', parkaOn = jacket === 'parka', ownHood = jacket in HOODED, puffy = jacket === 'puffer' || parkaOn, heavy = jacket === 'mackinaw', hidden = coatOn && !parkaOn && !heavy, straight = heavy || jacket === 'chore' || jacket === 'barn' || jacket === 'field' || jacket === 'blazer' || rainOn, tailoredOn = jacket === 'blazer', funnel = jacket === 'shell' || jacket === 'fleece' || rainOn || puffy, woolly = jacket === 'shearling', leatherOn = jacket === 'leather' || woolly, denimOn = jacket === 'trucker', hangs = straight || parkaOn /* falls past the hips without pulling in */, end = heavy ? MACKINAW_HEM_Y : rainOn ? RAIN_HEM_Y : parkaOn ? PARKA_HEM_Y : tailoredOn ? BLAZER_HEM_Y : straight ? CHORE_HEM_Y : denimOn ? TRUCKER_HEM_Y : BOMBER_END_Y, base = layerOver(outside, outsideHem, puffy || woolly ? 0.85 : heavy ? 0.75 : straight || denimOn ? 0.55 : 0.7, tailoredOn ? 0.6 : hangs ? 1 : denimOn ? 0.5 : 0.9, jacket), arm = sleeveRoom + sleeveAir(puffy || woolly ? 0.75 : heavy ? 0.65 : straight || denimOn ? 0.5 : 0.6, hidden) + armFit(jacket); drop += roomyArm(jacket); const dropNow = drop;
    const WOOL_THICK = 0.36, woolEnd = (y: number, top: number) => { const ROUND = 0.9; return WOOL_THICK * Math.sqrt(1 - clamp((y - top + ROUND) / ROUND) ** 2); }; // a shearling's hem and cuffs turn back, wool side out, instead of pulling in
    // Bombers balloon out above a snug ribbed hem
    const inside = outside, innerHem = outsideHem, CINCH_ROOM = 0.55; // the drawcord pulls in only as far as the layer underneath allows
    const puff = (denimOn ? 0.12 : puffy ? 0 : leatherOn ? 0.35 : 0.7) * puffOf(jacket), shape: Size = overBoxy(jacket) ? base : jacket === 'field' || tailoredOn ? y => { const b = base(y), pull = tailoredOn ? 0.5 * Math.exp(-(((y - LAPEL_LOW_Y) / 3.4) ** 2)) : 0.45 * Math.exp(-(((y - FIELD_WAIST_Y) / 1.6) ** 2)), u = y >= innerHem || tailoredOn ? inside(Math.max(y, innerHem)) : null; return { rx: Math.max(b.rx - pull, u ? Math.min(b.rx, u.rx + CINCH_ROOM) : 0), rz: Math.max(b.rz - pull, u ? Math.min(b.rz, u.rz + CINCH_ROOM) : 0) }; } : hangs ? base : y => { const b = base(y), d = puff * Math.exp(-(((y - BOMBER_HEM_Y - 2.4) / 2.2) ** 2)) + (woolly ? woolEnd(y, WOOL_HEM_Y) : -0.15 * (1 - smooth(BOMBER_HEM_Y, BOMBER_HEM_Y + 1, y))); return { rx: b.rx + d, rz: b.rz + d }; };
    const neck = Math.max(2.4 + neckRoom - (S.shirt === 'none' && S.mid === 'none' && !scarfOn ? 0.4 : 0), inside(59).rx + 0.2), neckDepth = Math.max(2.4 + roomAt(neckRoom, FRONT), inside(59).rz + 0.2), EVEN = [-3, -2, -1, 0, 1, 2, 3], evened: Size = y => { let rx = 0, rz = 0; for (const d of EVEN) { const at = shape(y + d); rx += at.rx / EVEN.length; rz += at.rz / EVEN.length; } return { rx, rz }; }, // a blazer is pressed smooth, so it never shows where the shirt is tucked in
      size = settled(tailoredOn ? necked(y => { if (y > 52) return shape(y); const even = evened(y), own = shape(y), t = smooth(49, 52, y); return { rx: lerp(even.rx, own.rx, t), rz: lerp(even.rz, own.rz, t) }; }, neck, neckDepth, inside) : shape);
    const SCARF_PARTS = 0.17; // an open blazer parts further for a scarf's ends
    const DOWN = parkaOn ? 1.05 : 0.62, HEM_ROUND = 2.5, quilt = (y: number) => DOWN * (parkaOn ? smooth(end - 1, end + HEM_ROUND, y) : plump(y)) * (1 - smooth(55, 58, y)), CAPE_THICK = 0.4, cape = (y: number) => CAPE_THICK * smooth(CAPE_Y - 0.2, CAPE_Y + 0.2, y), bodySize: Size = puffy || heavy ? y => { const b = size(y), d = heavy ? cape(y) : quilt(y); return { rx: b.rx + d, rz: b.rz + d }; } : size;
    const padded: Size = y => { const b = size(y), d = DOWN * (1 - smooth(55, 58, y)); return { rx: b.rx + d, rz: b.rz + d }; }; // out to where the down is fullest
    const JACKET_SHOWS = 0.2; // a mackinaw parts further over a jacket, so its front edges show
    const drawnOpen = hangs ? choreGap : bomberGap; // where the artwork has the open front's edges
    const shut = isShut(jacket), zips = leatherOn || jacket === 'bomber' || funnel, gap = tailoredOn ? foldLine(TAILORED.blazer, size, neck, shut ? blazerShut : y => blazerOpen(y) + (scarfOn ? SCARF_PARTS : 0)) : shut ? (funnel ? () => SHELL_SHUT : zips ? zippedGap : buttonedGap) : hung(bodySize, end, NECK_JOIN_Y, heavy && jacketOn ? y => drawnOpen(y) + JACKET_SHOWS : drawnOpen), buttonAt = (y: number) => FRONT + (shut ? 0.005 : gap(y) + BUTTON_ANGLE);
    /** The parka's pockets and storm flap stand out from it, and its down fills it in big soft lumps, with no stitching to hold it flat. */
    const panels = (a: number, y: number) => {
      const away = Math.atan2(Math.cos(a), Math.sin(a)), off = Math.abs(away), SOFT = 0.05, { from, to, low, top } = PARKA_POCKET, PROUD = 0.22, LUMPS = 0.85, WIDE = 2.4 /* lumps from front to back */, TALL = 0.36 /* and per inch up */;
      const pocket = Math.sin(a) > 0 ? smooth(from - SOFT, from + SOFT, off) * (1 - smooth(to - SOFT, to + SOFT, off)) * smooth(low - 0.3, low + 0.3, y) * (1 - smooth(top, top + 0.6, y)) : 0;
      const past = off - Math.max(0, gap(y)), flap = away < 0 ? 1 - smooth(STORM_FLAP - SOFT, STORM_FLAP + SOFT, past) : 0;
      const raised = Math.max(pocket, flap * smooth(end, end + 1, y) * (1 - smooth(55, 58, y)));
      return raised * PROUD + LUMPS * (1 - 0.6 * raised) * (noise(Math.cos(a) * WIDE, y * TALL, Math.sin(a) * WIDE) - 0.5) * smooth(end, end + HEM_ROUND, y) * (1 - smooth(53, 57, y));
    };
    overChain.push({ size, gap });
    wear(jacket, () => {
      const buttons: number[][] = []; if (tailoredOn) buttons.push([buttonAt(LAPEL_LOW_Y - 1), LAPEL_LOW_Y - 1], [buttonAt(LAPEL_LOW_Y - 4.6) + (shut ? gap(LAPEL_LOW_Y - 4.6) + 0.03 : 0), LAPEL_LOW_Y - 4.6]); else if (straight && !rainOn) for (let y = 35.5; y < 56; y += 4.6) buttons.push([buttonAt(y), y]);
      if (parkaOn) for (let y = 30; y < 57; y += 4.6) buttons.push([FRONT + Math.max(0, gap(y)) + STORM_FLAP / 2 + 0.04, y]);
      if (denimOn) for (let y = TRUCKER_HEM_Y + 0.8; y < 56; y += 2.9) buttons.push([buttonAt(y), y]);
      const stiff = rainOn ? 0.12 : puffy ? 0.3 : heavy ? 0.26 : straight || denimOn ? 0.2 : leatherOn ? 0.24 : 0.07, depth = hidden ? UNDER : undefined, room = hidden ? under : tailoredOn ? { reach: 0.4, inward: 0.25, outward: 0.35 } : puffy ? { reach: 0.32, inward: 0.15, outward: 0.35 } : { reach: straight || denimOn ? 0.6 : leatherOn ? 0.55 : 0.8, inward: 0.3, outward: 0.9 };
      const folds = bodyFolds(tailoredOn ? { fan: 0.12, drape: 0.1, crumple: 0.05, gather: 0, gatherY: 0 } : heavy ? { fan: 0.18, drape: 0.18, crumple: 0.05, gather: 0, gatherY: 0 } : straight ? { fan: 0.22, drape: 0.2, crumple: 0.12, gather: 0, gatherY: 0 } : denimOn ? { fan: 0.2, drape: 0.06, crumple: 0.12, gather: 0, gatherY: 0 } : parkaOn ? { fan: 0.24, drape: 0.08, crumple: 0.2, gather: 0, gatherY: 0 } : puffy ? { fan: 0.12, drape: 0.05, crumple: 0.14, gather: 0, gatherY: 0 } : leatherOn ? { fan: 0.24, drape: 0.08, crumple: 0.2, gather: 0.05, gatherY: BOMBER_HEM_Y + 1 } : { fan: 0.26, drape: 0.1, crumple: 0.26, gather: 0.12, gatherY: BOMBER_HEM_Y + 1.2 });
      const sleeve: ArmPlan = straight ? { drop: dropNow, end: heavy ? 35.2 : 36, extra: arm, cuff: 1.2, folds: { elbow: 0.32, stack: 0.18, roll: 0.08, hang: 0.16 }, room, stiff, depth }
        : denimOn ? { drop: dropNow, end: 35.8, extra: arm, cuff: 2.1, folds: { elbow: 0.34, stack: 0.2, roll: 0.1, hang: 0.14 }, shape: y => -(0.25 + roomyArm(jacket)) * (1 - smooth(TRUCKER_CUFF_Y - 0.4, TRUCKER_CUFF_Y + 0.5, y)), room, stiff, depth }
        : parkaOn ? { drop: dropNow, end: 35.6, extra: arm, cuff: 0.9, folds: { elbow: 0.42, stack: 0.3, roll: 0.22, hang: 0.16 }, shape: y => 0.8 * smooth(36.4, 39.5, y) * (1 - smooth(51, 54.5, y)), room, stiff, depth }
        : puffy ? { drop: dropNow, end: 35.8, extra: arm, cuff: 0.8, folds: { elbow: 0.2, stack: 0.05, roll: 0.05, hang: 0.08 }, shape: y => 0.5 * plump(y) * smooth(36, 38, y) * (1 - smooth(52, 54.5, y)) - 0.35 * (1 - smooth(36, 37.4, y)), room, stiff, depth }
        : { drop: dropNow, end: 35.6, extra: arm, cuff: 2.4, folds: leatherOn ? { elbow: 0.36, stack: 0.28, roll: 0.14, hang: 0.16 } : { elbow: 0.34, stack: 0.3, roll: 0.3, hang: 0.18 }, shape: y => (woolly ? woolEnd(y, WOOL_CUFF_Y) : -(0.4 + Math.max(0, arm - sleeveRoom - 0.6)) * (1 - smooth(37.9, 38.8, y))) + (leatherOn ? 0.1 : 0.3) * smooth(38, 40.5, y) * (1 - smooth(50, 55, y)), room, stiff, depth }; sleeve.rim = THICK_ENDS[jacket];
      const ROUNDED = 2.4, CORNER_WIDE = 0.34, hem = (a: number) => tailoredOn ? end + ROUNDED * (1 - Math.min(1, Math.max(0, Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) - gap(end)) / CORNER_WIDE)) ** 2.4 : end;
      return [bodyPiece({ size: bodySize, hem, weights: hangs ? withLegs : undefined, folds: (a, y) => (parkaOn ? panels(a, y) / (depth ?? (fitOf(jacket) === 'boxy' ? BOXY_SLACK : 1)) /* full size, however loosely the cloth folds */ : 0) + folds(a, y) * (hangs ? 1 : smooth(BOMBER_HEM_Y, BOMBER_HEM_Y + 0.8, y)), sheet: parkaOn || heavy ? COAT_SHEET : undefined, gap, drawnGap: shut || tailoredOn ? undefined : drawnOpen, shut, faced: tailoredOn, swing: shut || tailoredOn ? 0 : hidden ? 0.1 : 0.5, stiff, depth, shade: straight ? 0.5 : 0.35, room, still: hangs ? undefined : y => lerp(0.15, 1, smooth(BOMBER_HEM_Y, BOMBER_HEM_Y + 1.5, y)), buttons, buttonSize: 0.36, lift: 0.06, rim: THICK_ENDS[jacket] }), armPiece(sleeve, 0), armPiece(sleeve, 1)];
    });
    if (parkaOn) { outside = padded; outsideHem = end; sleeveRoom = arm + 0.8; neckRoom += 0.7 + foldRoom; return; } // its hood is its only collar
    const over = heavy ? coatCollar : outerCollar, on = heavy ? bodySize : size; if (heavy) neckRoom += foldRoom + CAPE_THICK; // its collar lies over the jacket's
    // The bomber has a short standing ribbed collar; the other two fold over.
    const underHood = S.mid === 'hoodie' && !ownHood, NECK_STAND = underHood ? (puffy ? 1.5 : 1.1) : puffy ? 2.6 : funnel ? 2.3 : scarfOver ? 0.8 : 1.5, NECK_ROWS = puffy ? 20 : 8; // the shell zips up into a funnel neck, but a hood pulled out over it presses it down
    const OPEN_SLOPE = 0.55, PRESSED_STAND = 0.4 /* a scarf round the outside holds the collar down */, UNDER_ENDS = 0.3 /* and its points part for the scarf's ends */, OVER_SHIRT = 0.3; const upright: CollarPlan = { upright: puffy ? 'padded' : 'thin', extra: neckRoom + (oxford && !scarfOn && !inPullover() ? OVER_SHIRT : 0), gap: shut ? (funnel ? 0.012 : 0.12) : underHood && scarfOn ? SCARF_HOOD + 0.12 : 0.36, stand: NECK_STAND, fall: 0, point: 0, spread: 0, on: size };
    if (underHood && (jacket === 'bomber' || funnel)) noted(upright);
    if (!heavy) for (const { mesh } of jacketLapels) mesh.visible = false;
    if (tailoredOn) { noted({ extra: neckRoom, gap: 0.62, stand: 0.7, fall: 1.9, point: 0.9, spread: 1, on: size }); tailor(TAILORED.blazer, size, gap, neck, hidden, jacketLapels, outerCollar, collarSheets.blazer);
      if (camp && !hidden && !scarfOn) { // a camp collar folds out over the blazer's
        tailor({ ...campCut, stand: CAMP_STAND_OVER }, oxfordSize, shirtFront!, campNeck, false, campLapels, shirtCollar, collarSheets.oxford, [1 / SHIRT_COLLAR_INCHES[0], 1 / SHIRT_COLLAR_INCHES[1]], [...underCollar, { size, gap, padded: OVER_LAPELS }]);
        setCollarUnderStrap(RIDES_UP + OVER_LAPELS);
      } }
    else if (woolly && !hidden) { const { outline, gap: from, shape } = woolCollar(size, gap, neckRoom, underHood); noted({ extra: neckRoom, gap: from, stand: 1, fall: 2.5, point: 1.5, spread: 0.6, on: size, outline }); swap(outerCollar, shape); }
    else swap(over, jacket === 'bomber' || funnel
      ? tube(NECK_ROWS, 60, (row, turn) => collarPoint(upright, (COLLAR_STEPS * row) / NECK_ROWS, turn / TURN), false, false)
      : collar(noted({ ...(PS2 && hidden ? { extra: neckRoom, gap: straight ? 0.46 : 0.44, stand: 0.7, fall: 0.6, point: 0.2, spread: 0.3, on: size, flat: true } /* turned down short, so a scarf cannot push it out through the coat's collar */ : straight ? { extra: neckRoom, gap: shut ? (scarfOver ? UNDER_ENDS : 0.2) : 0.46, stand: scarfOver ? PRESSED_STAND : 0.85, fall: scarfOver ? 1.7 : 2.1, point: 1.7, spread: hidden ? 0.2 : 0.85, on, flat: hidden, close: true, slope: shut ? 0 : OPEN_SLOPE }  : { extra: neckRoom, gap: shut ? (scarfOver ? UNDER_ENDS : 0.2) : 0.44, stand: scarfOver ? PRESSED_STAND : 0.8, fall: scarfOver ? 1.6 : 1.9, point: 1.9, spread: hidden ? 0.2 : 0.85, on: size, flat: hidden, close: true, slope: shut ? 0 : OPEN_SLOPE }), ...(shut ? {} : sewnOn(on, gap, neckRoom)) })));
    over.visible = !ownHood; // a jacket's own hood is its only collar
    over.material = collarSheets[jacket].mat; solid.set(over, over.material);
    outside = puffy ? padded : on; outsideHem = end; sleeveRoom = arm + (straight ? 0 : puffy ? 0.5 : 0.2); neckRoom += puffy ? 0.7 : 0.45; if (!tailoredOn && !funnel && jacket !== 'bomber') foldRoom = FOLDED;
    if (scarfOver) layScarf();
  };
  if (S.outer !== 'none') putOnJacket(S.outer);
  if (S.coat === 'parka' || S.coat === 'mackinaw') putOnJacket(S.coat);
  // Overcoats go over everything and are worn open. Below the hips it follows the legs, so a raised knee moves it aside.
  if (S.coat !== 'none' && S.coat !== 'parka' && S.coat !== 'mackinaw') {
    const id = S.coat, long = id === 'duster', end = long ? DUSTER_HEM_Y : COAT_HEM_Y, base = layerOver(outside, outsideHem, 0.6, 1, id), sweep = (y: number) => (long ? 0.6 : 0.35) * (1 - smooth(end, 40, y));
    // Coats hang straight from their fullest point, so they never pinch at the hip and flare out again below.
    const hang: Size = y => { let b = base(y); for (let h = FULLEST_Y; h > y; h--) { const above = base(h); b = { rx: Math.max(b.rx, above.rx), rz: Math.max(b.rz, above.rz) }; } return { rx: b.rx + sweep(y), rz: b.rz + sweep(y) }; };
    const stiff = long ? 0.05 : 0.2, room = { reach: long ? 0.9 : 0.7, inward: 0.25, outward: 1 }, neck = Math.max(2.4 + neckRoom + foldRoom, outside(59).rx + 0.2), neckDepth = Math.max(2.4 + roomAt(neckRoom, FRONT) + foldRoom, outside(59).rz + 0.2), size = settled(necked(hang, neck, neckDepth, outside)), gap = foldLine(TAILORED[id], size, neck, hung(size, end, TAILORED[id].low, coatGap)), arm = sleeveRoom + (long ? 0.6 : 0.45) + armFit(id); drop += roomyArm(id);
    const sleeve: ArmPlan = { drop, end: long ? 34.6 : 35.4, extra: arm, cuff: 0.8, folds: long ? { elbow: 0.3, stack: 0.24, roll: 0.16, hang: 0.24 } : { elbow: 0.26, stack: 0.12, roll: 0.06, hang: 0.18 }, room, stiff, rim: THICK_ENDS[id] };
    // The draped coat's hem dips to a point either side of the front and rises at the back
    const hem = (a: number) => long ? end + 4.5 * (0.5 - 0.5 * Math.cos(2 * (a - FRONT) - Math.PI)) ** 0.8 * (Math.sin(a) > 0 ? 0.35 : 1) : end;
    const flow = bodyFolds({ fan: 0.18, drape: long ? 0.42 : 0.3, crumple: 0.05, gather: 0, gatherY: 0 }), folds = (a: number, y: number) => flow(a, y) + (long ? 0.55 * Math.cos(a * 9 + 0.6 * Math.sin(a * 2 + y * 0.05)) * (1 - smooth(18, 46, y)) : 0);
    overChain.push({ size, gap });
    wear(id, () => [bodyPiece({ size, hem, folds, gap, stiff, shade: 0.4, room, buttons: long ? [] : [38.5, 42, 45.5].map(y => [FRONT + gap(y) + BUTTON_ANGLE, y]), buttonSize: 0.45, lift: 0.06, sheet: long ? DUSTER_SHEET : COAT_SHEET, weights: withLegs, faced: true, rim: THICK_ENDS[id] }), armPiece(sleeve, 0), armPiece(sleeve, 1)]);
    noted(long ? { extra: neckRoom, gap: 0.52, stand: 1.1, fall: 3, point: 0.5, spread: 1.25, on: size } : { extra: neckRoom, gap: 0.6, stand: 0.7, fall: 2.3, point: 1.1, spread: 1, on: size });
    tailor(TAILORED[id], size, gap, neck, false, coatLapels, coatCollar, collarSheets[id]);
    outside = size; outsideHem = end; neckRoom += 0.45;
  }
  if (planning) return; // every garment is on the list by now
  // Straps that hang past his waist rest on his pants, not on the shape of a shirt that ends above them
  const PANTS_FOLDS = 0.35, lastOutside = outside, lastHem = outsideHem, slungOn: Size = y => { const o = lastOutside(y); if (y >= lastHem + 1) return o; const q = f.section(Math.min(y, f.waistY)); return { rx: larger(o.rx, q.cx + q.rx + PANTS_FOLDS), rz: larger(o.rz, q.rz + PANTS_FOLDS) }; };
  dressExtras(outside, slungOn, hoodRoom, neckRoom, chainOnTop, cordsOn, collarsOn, chainOver ? shirtCollarPlan : null, overChain, chainOnKnit);
  for (const [id, top] of Object.entries(tops)) top.cloth.show((layersOn as string[]).includes(id));
  strapWatch(longSleeves); hasCuffs = longSleeves;
  for (const [id, g] of Object.entries(hatGroups)) g.visible = id === S.hat;
  hair.visible = S.hat === 'none'; hairUnderHat.visible = !hair.visible;
  ageAll(); setFrame();
  if (S.dark) applyLook();
  for (const s of shoes) s.pair.forEach(g => { g.visible = s.id === S.shoe; });
  root.position.y = hasLugs(S.shoe) ? BOOT_LIFT : 0;
  findPockets(f, outside, outsideHem);
  const SLING_THICK = 2.6, PACK_THICK = 5, HOOD_THICK = 1.5, most = (from: number, to: number, at: (y: number) => number) => { let far = 0; for (let y = from; y <= to; y++) far = Math.max(far, at(y)); return far; };
  chestOut = most(43, 49, y => outside(y).rz) + (S.bag === 'sling' ? SLING_THICK : 0); sleeveThick = 1.9 + sleeveRoom;
  backOut = most(36, 55, y => outside(y).rz + Math.max(0, y - PELVIS_Y) * LEAN_BACK + (S.bag === 'backpack' ? PACK_THICK : S.mid === 'hoodie' && y > 51 ? HOOD_THICK : 0));
  placingArms = true; const hip = f.section(WRIST_Y); handRestX = Math.max(9.3, hip.cx + hip.rx + 1.7, outside(Math.max(outsideHem, WRIST_Y)).rx + 1.5);
  hipHandX = Math.max(7.9, outside(Math.max(outsideHem, HIP_HAND_Y)).rx + 0.9);
  const TOTE_LOW = 14, TOTE_HIGH = 40; setBesideTote([]);
  for (let y = TOTE_LOW; y <= TOTE_HIGH; y += 2) { const leg = f.section(y), cloth = y >= outsideHem ? outside(y).rx : 0; besideTote.push({ side: V(-Math.max(leg.cx + leg.rx + LEG_AIR, cloth && cloth + COAT_AIR), y, 0), withLeg: LEG_FOLLOW * (1 - smooth(CROTCH_Y - 3, PELVIS_Y, y)) }); }
  const PALM = 1.6, SATCHEL_OFF = 0.45; setOverSatchel(Math.max(0, slungOn(WRIST_Y - 2).rx + SATCHEL_OFF + SLUNG.messenger.size[2] + PALM - handRestX));
  const CASE_AIR = 0.4; HELD.briefcase.reach = Math.max(1, CASE_AIR + CASE.d / 2 - handRestX - Math.min(...besideTote.map(b => b.side.x)));
  placingArms = false;
};

/** Materials that catch the light more than the rest of their piece. */
