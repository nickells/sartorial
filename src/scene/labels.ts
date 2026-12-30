// Names each piece he has on, with a line pointing to it, like a labeled technical drawing. The weather page asks for them.
import { FABRICS, ITEMS, MIDS, OUTERS, STYLES } from '../wardrobe/items.ts';
import { colorOf, materialOf, S } from '../wardrobe/state.ts';
import { clamp, lerp } from '../shared/math.ts';
import { type Labeled } from '../shared/handoff.ts';
import { $ } from '../page/controls.ts';
import { camera, canvas, renderer, root, scene } from './stage.ts';
import { bandMat, legMats } from './pants/fades.ts';
import { sockMat } from './pants/pants.ts';
import { fringeMat, tieSheet, tops } from './tops/tops.ts';
import { collarSheets } from './tops/collars.ts';
import { cordMat } from './extras/hood.ts';
import { beltMat, buckle } from './extras/belt.ts';
import { bagSheets, briefcase, strapMat, tote, umbrella } from './extras/bags.ts';
import { necklaces } from './extras/chain.ts';
import { glasses } from './extras/glasses.ts';
import { hatGroups } from './extras/hats.ts';
import { watches } from './extras/watches.ts';
import { cuffs, shoes } from './shoes/shoes.ts';
import { shafts } from './shoes/leather.ts';

type Mesh = InstanceType<typeof THREE.Mesh>;
/** A piece's name with its color in front, or its material if the color is one he mixed himself. */
const described = (id: string, name: string) => {
  const { colors, materials } = ITEMS[id], word = colors.find(c => c.color === colorOf(id))?.name ?? (id in STYLES.glasses ? undefined /* those are lenses */ : materials?.[materialOf(id)]);
  return !word || name.toLowerCase().includes(word.toLowerCase()) ? name : `${word} ${/^(T-|Y2K)/.test(name) ? name : name[0].toLowerCase() + name.slice(1)}`;
};
/** Everything he has on, by name, with the materials and the things in the scene that belong to it. */
const worn = () => {
  const list: { name: string; of: Set<unknown> }[] = [], add = (id: string, name: string, ...of: unknown[]) => list.push({ name: described(id, name), of: new Set(of) });
  const top = (id: string, name: string, ...more: unknown[]) => { if (id !== 'none') add(id, name, ...tops[id as keyof typeof tops].cloth.materials, collarSheets[id as keyof typeof collarSheets]?.mat, ...more); };
  const denim = S.fabric === 'raw' || S.fabric === 'washed';
  if (S.hat !== 'none') add(S.hat, STYLES.hat[S.hat] + (S.hat === 'openroad' || S.hat === 'widebrim' ? ' hat' : ''), hatGroups[S.hat]);
  if (S.glasses !== 'none') add(S.glasses, `${STYLES.glasses[S.glasses]} glasses`, glasses[S.glasses]);
  if (S.scarf === 'scarf') top('scarf', 'Scarf', fringeMat); else if (S.scarf === 'tie') add('tie', 'Necktie', tieSheet.mat);
  if (S.chain !== 'none') add(S.chain, STYLES.chain[S.chain], necklaces[S.chain]);
  top(S.tee, STYLES.tee[S.tee]); top(S.shirt, STYLES.shirt[S.shirt]); top(S.mid, MIDS[S.mid].name, S.mid === 'hoodie' && cordMat); top(S.vest, STYLES.vest[S.vest]); top(S.outer, OUTERS[S.outer].name); top(S.coat, STYLES.coat[S.coat]);
  if (S.bag !== 'none') add(S.bag, STYLES.bag[S.bag] + (['crossbody', 'sling', 'messenger', 'tote'].includes(S.bag) ? ' bag' : ''), bagSheets[S.bag].mat, strapMat, { tote, briefcase, umbrella }[S.bag as string]);
  if (S.watch !== 'none') add(S.watch, 'Watch', watches[S.watch]);
  if (S.belt !== 'none' && S.fabric !== 'gym') add(S.belt, `${STYLES.belt[S.belt]} belt`, beltMat, buckle);
  add(S.fabric, FABRICS[S.fabric].name + (S.fabric === 'gym' ? '' : S.cut.short ? ' shorts' : denim ? ' jeans' : ' pants'), ...legMats, bandMat);
  if (!S.sockless) add('sock', 'Socks', sockMat);
  add(S.shoe, STYLES.shoe[S.shoe], ...shafts, ...cuffs, ...shoes.find(s => s.id === S.shoe)!.pair);
  return list;
};

// To see which pieces show and where, he is drawn out of sight with each piece in a color of its own, and the picture is read back.
const paints: InstanceType<typeof THREE.MeshBasicMaterial>[] = [];
/** Paint number n. Nothing, number 0, is everything that isn't a piece: it only gets in the way. */
const paint = (n: number) => paints[n] ??= new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(n / 255, 0, 0), side: THREE.DoubleSide, toneMapped: false });
const target = new THREE.WebGLRenderTarget(1, 1);
interface Spot { x: number; y: number }
/** A spot on each piece that shows, in pixels. Pieces on the side its label is on are looked for there first. */
const look = (pieces: ReturnType<typeof worn>, sideOf: (name: string) => number) => {
  const w = canvas.clientWidth, h = canvas.clientHeight, before: [Mesh, Mesh['material']][] = [], pixels = new Uint8Array(w * h * 4), clear = renderer.getClearAlpha();
  root.updateMatrixWorld(); scene.traverseVisible(o => {
    const m = o as Mesh; if (!m.isMesh) return;
    const n = pieces.findIndex(({ of }) => { if (of.has(m.material)) return true; for (let at: typeof o | null = o; at; at = at.parent) if (of.has(at)) return true; return false; });
    before.push([m, m.material]); m.material = paint(n + 1);
  });
  target.setSize(w, h); renderer.shadowMap.autoUpdate = false; renderer.setClearAlpha(0); renderer.setRenderTarget(target);
  try { renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels); } finally { renderer.setRenderTarget(null); renderer.setClearAlpha(clear); renderer.shadowMap.autoUpdate = true; for (const [m, material] of before) m.material = material; }
  const at = (x: number, y: number) => pixels[((h - 1 - y) * w + x) * 4], sums = pieces.map(() => ({ n: 0, x: 0, y: 0, xx: 0 }));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = sums[at(x, y) - 1]; if (s) { s.n++; s.x += x; s.y += y; s.xx += x * x; } }
  const ENOUGH = 14 /* pixels. Any less is a sliver nobody would notice */, TO_SIDE = 0.8, EDGE = 25, INSIDE = 2, CLEAR = 0.28 /* of the width, at each side, is left to the names */, found = new Map<string, Spot>();
  const best = sums.map((s, i) => { const x = s.x / s.n; return { far: Infinity, x: 0, y: 0, wantX: clamp(x + sideOf(pieces[i].name) * TO_SIDE * Math.sqrt(Math.max(0, s.xx / s.n - x * x)), CLEAR * w, (1 - CLEAR) * w), wantY: s.y / s.n }; });
  for (let y = INSIDE; y < h - INSIDE; y++) for (let x = INSIDE; x < w - INSIDE; x++) {
    const id = at(x, y), b = best[id - 1]; if (!b || sums[id - 1].n < ENOUGH) continue;
    const whole = at(x - INSIDE, y) === id && at(x + INSIDE, y) === id && at(x, y - INSIDE) === id && at(x, y + INSIDE) === id, far = Math.hypot(x - b.wantX, y - b.wantY) + (whole ? 0 : EDGE); // well inside the piece if it can be
    if (far < b.far) Object.assign(b, { far, x, y });
  }
  best.forEach((b, i) => { if (b.far < Infinity) found.set(pieces[i].name, { x: b.x, y: b.y }); });
  return found;
};

const SVG = 'http://www.w3.org/2000/svg', layer = document.createElement('div'), lines = document.createElementNS(SVG, 'svg'); layer.id = 'labels'; layer.append(lines); $('stage').append(layer);
interface Label { side: number; text: HTMLElement; line: SVGGElement; /** Where the line points. */ to: Spot; /** How high the name sits. */ y: number; goal: Spot; goalY: number }
const labels = new Map<string, Label>();
let on = false, looked = 0, only = 0; // the side every name goes on, when the page has no space on the other
const clearAll = () => { for (const l of labels.values()) { l.text.remove(); l.line.remove(); } labels.clear(); };
const makeLabel = (name: string, side: number, goal: Spot): Label => {
  const text = document.createElement('span'), line = document.createElementNS(SVG, 'g'); text.textContent = name.replace(/(T|lace)-/, '$1\u2011'); /* a hyphen that never ends a line, so T-shirt stays whole. Button-down is too wide for that */ text.className = side < 0 ? 'left' : 'right';
  for (const kind of ['halo', 'ink']) for (const part of ['polyline', 'path']) { const el = document.createElementNS(SVG, part); el.setAttribute('class', `${kind} ${part}`); line.append(el); }
  layer.append(text); lines.append(line); return { side, text, line, to: { ...goal }, y: goal.y, goal, goalY: goal.y };
};
/** Shares the names out between his two sides, and spaces each side out so none touch. */
const arrange = (found: Map<string, Spot>) => {
  for (const [name, l] of labels) if (!found.has(name)) { l.text.remove(); l.line.remove(); labels.delete(name); }
  const middle = canvas.clientWidth / 2, OFF_CENTER = 22, sideCount = (side: number) => [...labels.values()].filter(l => l.side === side).length; // further out than this, in pixels, a piece is named on its own side
  for (const [name, spot] of [...found].sort((a, b) => a[1].y - b[1].y)) {
    const old = labels.get(name); if (old) { old.goal = spot; continue; }
    const off = spot.x - middle, crowded = sideCount(-1) - sideCount(1); labels.set(name, makeLabel(name, only || (Math.abs(off) > OFF_CENTER && Math.abs(crowded) < 2 ? Math.sign(off) : crowded > 0 ? 1 : -1), spot));
  }
  const GAP = 9, MARGIN = 6, tall = canvas.clientHeight - MARGIN;
  for (const side of [-1, 1]) {
    const all = [...labels.values()].filter(l => l.side === side).sort((a, b) => a.goal.y - b.goal.y), high = all.map(l => l.text.offsetHeight + GAP); let low = MARGIN;
    all.forEach((l, i) => { l.goalY = Math.max(l.goal.y, low + high[i] / 2); low = l.goalY + high[i] / 2; });
    low = tall; for (let i = all.length - 1; i >= 0; i--) { all[i].goalY = Math.min(all[i].goalY, low - high[i] / 2); low = all[i].goalY - high[i] / 2; }
  }
};
/** Draws the labels where they belong now. Called with every picture of him. */
export const drawLabels = (now: number, dt: number) => {
  if (!on) return;
  const LOOK_MS = 100, KEEP_UP = 12; if (now - looked > LOOK_MS) { looked = now; arrange(look(worn(), name => labels.get(name)?.side ?? 0)); }
  const w = canvas.clientWidth, near = clamp(dt * KEEP_UP), SHOULDER = 7, AIR = 4, HEAD = 5, WING = 0.45; // the line's level start, its distance from the name, and the arrowhead's length and half angle
  for (const l of labels.values()) {
    l.to.x = lerp(l.to.x, l.goal.x, near); l.to.y = lerp(l.to.y, l.goal.y, near); l.y = lerp(l.y, l.goalY, near); l.text.style.top = `${l.y}px`;
    const from = l.side < 0 ? l.text.offsetLeft + l.text.offsetWidth + AIR : l.text.offsetLeft - AIR, bend = from - l.side * SHOULDER, { x, y } = l.to, back = Math.atan2(l.y - y, bend - x), wing = (turn: number) => `${x + HEAD * Math.cos(back + turn)} ${y + HEAD * Math.sin(back + turn)}`;
    for (const el of l.line.querySelectorAll('polyline')) el.setAttribute('points', `${from},${l.y} ${bend},${l.y} ${x},${y}`);
    for (const el of l.line.querySelectorAll('path')) el.setAttribute('d', `M${wing(WING)}L${x} ${y}L${wing(-WING)}Z`);
  }
  lines.setAttribute('viewBox', `0 0 ${w} ${canvas.clientHeight}`);
};
addEventListener('message', e => {
  const asked = (e.data as Partial<Labeled> | null)?.labels; if (e.origin !== location.origin || e.source !== parent || asked === undefined) return;
  on = !!asked; looked = 0; if (asked) { const [left, right] = asked.cut, UNEVEN = 24; only = Math.abs(left - right) > UNEVEN ? Math.sign(left - right) : 0; layer.style.setProperty('--cut', `${only ? 0 : Math.max(left, right)}px`); layer.style.setProperty('--ink', asked.ink); layer.style.setProperty('--paper', asked.paper); } else clearAll();
});
