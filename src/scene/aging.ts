// Colors, cloth and wear of what he has on.
import { DETAIL } from '../shared/version.ts';
import { ITEMS } from '../wardrobe/items.ts';
import { campCollar, colorOf, isShut, materialOf, printOf, S, sleevesOf, topSnapUndone } from '../wardrobe/state.ts';
import { isBoot } from '../wardrobe/fit.ts';
import { paintedSheet, releaseUnworn, setShowing } from './art/sheet.ts';
import { lettering } from './art/patterns.ts';
import { blazerButtons, blazerLining, choreButtons, choreLining, coatButtons, coatLining, dusterLining, fieldButtons, fieldLining, fishingLining, fleeceLining, fringeMat, mackinawLining, parkaLining, suitButtons, suitLining, tieSheet, tops, truckerLining, vestLining, vestSnaps } from './tops/tops.ts';
import { collarSheets } from './tops/collars.ts';
import { paintWatch } from './extras/watches.ts';
import { hatSheets, ribbonMat } from './extras/hats.ts';
import { bagSheets } from './extras/bags.ts';
import { ageExtras } from './extras/extras.ts';
import { shaftLeather, upperLeather } from './shoes/leather.ts';
import { canvasMat, runnerLining, runnerMesh, runnerPop, runnerSuede } from './shoes/shoes.ts';

const SHINE: Record<string, number | undefined> = { waxed: 0.42, suede: 1 };
/** Tells every painted sheet being worn which color and cloth it should show, and lists them. */
export const sheetsWorn = () => {
  const worn: ReturnType<typeof paintedSheet>[] = [];
  if (S.bag !== 'none') { const leather = materialOf(S.bag) === 'leather'; bagSheets[S.bag].setLook(colorOf(S.bag), materialOf(S.bag), leather ? 0.45 : materialOf(S.bag) === 'aluminum' ? 0.35 : S.bag === 'tote' ? 0.95 : 0.6); worn.push(bagSheets[S.bag]); }
  if (S.scarf === 'tie') { tieSheet.setLook(colorOf('tie'), materialOf('tie')); worn.push(tieSheet); }
  for (const id of [S.tee, S.shirt, S.mid, S.vest, S.outer, S.coat, S.scarf === 'scarf' ? 'scarf' as const : 'none' as const]) if (id !== 'none') {
    const cords = id === 'parka' && materialOf(id) === 'corduroy' ? 1 : undefined /* corduroy never shines the way the nylon does */, rough = cords ?? SHINE[materialOf(id)], collarSheetOf = id in collarSheets ? collarSheets[id as keyof typeof collarSheets] : null;
    for (const sheet of new Set([tops[id].body, tops[id].arm, collarSheetOf])) if (sheet) { sheet.setLook(colorOf(id), id === 'tee' ? `|${printOf(id)}${sheet === tops.tee.arm ? `|${sleevesOf(id)}` : lettering ? '|set' : ''}` : id === 'oxford' && sheet === tops.oxford.arm ? `${materialOf(id)}|${sleevesOf(id)}` : id === 'oxford' && sheet === collarSheetOf ? `${materialOf(id)}|${campCollar() ? 'camp' : 'down'}` : id === 'quilted' && topSnapUndone() ? 'undone' : materialOf(id), rough, cords, isShut(id)); worn.push(sheet); }
  }
  if (S.hat !== 'none') for (const sheet of hatSheets[S.hat]) { sheet.setLook(colorOf(S.hat), materialOf(S.hat)); worn.push(sheet); }
  if (S.shoe !== 'runner' && S.shoe !== 'sneaker') {
    const suede = materialOf(S.shoe) === 'suede';
    for (const sheet of [...upperLeather[S.shoe], ...(isBoot(S.shoe) ? [shaftLeather[S.shoe]] : [])]) { sheet.setLook(colorOf(S.shoe), materialOf(S.shoe), suede ? 0.98 : 0.46, suede ? 0.9 : 0.34); worn.push(sheet); }
  }
  return worn;
};
/** Repaints whatever is being worn to match the wear slider. */
export const ageAll = () => {
  ageExtras(); const worn = sheetsWorn(); for (const sheet of worn) sheet.age(S.wear); setShowing(new Set(worn.map(b => b.mat))); if (!DETAIL.keepUnworn) releaseUnworn(worn);
  const white = new THREE.Color('#ffffff');
  truckerLining.color.set(materialOf('trucker') === 'suede' ? '#b79a78' : '#7d93b5'); fleeceLining.color.set(colorOf('fleece')).multiplyScalar(0.85); choreLining.color.set(colorOf('chore')).lerp(white, 0.25); vestLining.color.set(colorOf('quilted')).multiplyScalar(0.8); suitLining.color.set(colorOf('suit')).lerp(white, 0.12); suitButtons.color.set(colorOf('suit')).multiplyScalar(0.45); fishingLining.color.set(colorOf('fishing')).multiplyScalar(0.8); vestSnaps.color.set(colorOf('quilted')).multiplyScalar(0.45); coatLining.color.set(colorOf('overcoat')).multiplyScalar(0.55); dusterLining.color.set(colorOf('duster')).multiplyScalar(0.6);
  mackinawLining.color.set(colorOf('mackinaw')).multiplyScalar(0.5);
  parkaLining.color.set(materialOf('parka') === 'corduroy' ? '#d2b184' : '#f07a34'); // a flight parka's orange, or tan
  fieldLining.color.set(colorOf('field')).multiplyScalar(0.75); fieldButtons.color.set(colorOf('field')).multiplyScalar(0.6);
  blazerLining.color.set(colorOf('blazer')).lerp(white, 0.12); blazerButtons.color.set(colorOf('blazer')).multiplyScalar(0.45); choreButtons.color.set(colorOf('chore')).multiplyScalar(0.5); coatButtons.color.set(colorOf('overcoat')).multiplyScalar(0.4); fringeMat.color.set(colorOf('scarf'));
  paintWatch();
  if (S.hat !== 'none') {
    if (materialOf(S.hat) === 'straw') ribbonMat.color.set('#2a2320'); else ribbonMat.color.set(colorOf(S.hat)).multiplyScalar(0.4); // a straw one has a dark ribbon
  }
  if (S.shoe === 'runner') {
    const c = new THREE.Color(colorOf('runner')); runnerMesh.color.copy(c); runnerSuede.color.copy(c).multiplyScalar(0.8); runnerLining.color.copy(c).multiplyScalar(0.62); runnerPop.color.set(colorOf('runner') === ITEMS.runner.colors[3].color ? '#26262b' : '#e2602a');
  } else if (S.shoe === 'sneaker') { canvasMat.color.set(colorOf('sneaker')); canvasMat.roughness = { canvas: 0.85, leather: 0.32, suede: 1 }[materialOf('sneaker')] ?? 0.85; }
};
