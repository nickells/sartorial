// The artwork of each top.
import { BOMBER_HEM_Y, CARDIGAN_HEM_Y, CHORE_HEM_Y, COAT_HEM_Y, DUSTER_HEM_Y, FISHERMAN_HEM_Y, FISHING_HEM_Y, LONG_HEM_Y, MACKINAW_HEM_Y, PARKA_HEM_Y, RAIN_HEM_Y, TRUCKER_HEM_Y, TURTLENECK_HEM_Y, VEST_HEM_Y } from '../../shared/body.ts';
import { type PrintId } from '../../wardrobe/types.ts';
import { MIDS, OUTERS, SHIRTS } from '../../wardrobe/items.ts';
import { area, type Art, BACK, clouds, crinkle, edgeWear, fillWeave, FRONT, line, rub, seam, type Stage, TURN, weaveTiles } from './brushes.ts';
import { alongEdge, box, fadedIn, ring, SEAM_SIDES } from './sheet.ts';
import { BOMBER_END_Y, bomberGap, buttonedEdge, CAPE_Y, choreGap, coatGap, COPPER, FISHING_POCKETS, fishingGap, knitGap, PANEL_PULL, PARKA_POCKET, quiltedGap, RIB_HEIGHT, SHIRT_BUTTON_GAP, STORM_FLAP, TRUCKER_CUFF_Y, TRUCKER_FLAPS, TRUCKER_SEAMS, vestGap, WOOL_CUFF_Y, WOOL_HEM_Y, zippedEdge } from './fronts.ts';
import { aran, armRib, CHORE_POCKETS, CUFFED_SLEEVE_Y, cutTank, drape, dyeTee, FIELD_WAIST_Y, FLAP_POCKETS, fleeceColors, fluff, frontZip, hide, mackinawWool, melton, nylonOn, parkaPanel, parkaCloth, patch, pileFleece, pilling, printOn, quilt, QUILT, quiltRows, REF, ribAndZip, ROLL_HIGH, scuffs, SHELL_SHUT, SHELL_ZIPS, shetland, shirting, SHORT_SLEEVE_Y, slitPocket, splash, suede, suedeWear, suiting, sweatCloth, TEE_CUFF_Y, truckerThread, wool } from './patterns.ts';

/** Wide strips of darker leather sewn over the seams of a shearling, which is too thick to fold under. */
const BINDING_WIDE = 30, binding = (art: Art, path: number[][]) => { line(art, art.c, path, 'rgba(0,0,0,.35)', BINDING_WIDE + 5); line(art, art.c, path, art.tint('#2c160e'), BINDING_WIDE); line(art, art.k, path, '#b4b4b4', BINDING_WIDE); for (const off of [-0.04, 0.04]) seam(art, path.map(([a, y]) => [a + off * (path[0][0] === path[1][0] ? 1 : 0), y + off * 6 * (path[0][0] === path[1][0] ? 0 : 1)]), '#6b4a31', 1, 0.2); };
const shearlingTrim = (art: Art) => {
  const flat = [[Math.PI + 0.2, 54.4], [TURN - 0.2, 54.4]]; binding(art, flat); for (const a of SEAM_SIDES) binding(art, [[a, 37], [a, 53]]); binding(art, [[BACK, 37], [BACK, 54.4]]);
  for (const s of [1, -1]) { const at: [number, number, number, number] = [FRONT + s * 0.9, 41.4, FRONT + s * 1.05, 45.8]; binding(art, [[at[0], at[1]], [at[2], at[3]]]); slitPocket(art, ...at, '#1c0e09'); }
  ribAndZip(art, '#2e1b14'); wool(art, box(0, TURN, 34, WOOL_HEM_Y)); line(art, art.c, ring(WOOL_HEM_Y), 'rgba(0,0,0,.35)', 5);
};
const shearlingCuff = (art: Art) => { binding(art, [[Math.PI, 36], [Math.PI, 55]]); binding(art, ring(54, 0.5)); wool(art, box(0, TURN, 33, WOOL_CUFF_Y)); line(art, art.c, ring(WOOL_CUFF_Y), 'rgba(0,0,0,.35)', 5); };
export const ART: Record<string, { body: Stage[]; arm: Stage[] }> = {
  fleece: { body: [art => {
      pileFleece(art, art.material); const [, , , pale, nylon] = fleeceColors(art), edge = art.shut ? () => PANEL_PULL + SHELL_SHUT : bomberGap, BINDING = 0.8, ZIP_BAND = 0.075;
      for (const s of [1, -1]) nylonOn(art, [...alongEdge(edge, s, -0.02, 34, 60), ...alongEdge(edge, s, ZIP_BAND, 34, 60).reverse()], nylon); frontZip(art, edge, 34, '#17171b');
      nylonOn(art, box(0, TURN, 30, BOMBER_END_Y + BINDING), nylon);
      for (const z of SHELL_ZIPS) { line(art, art.c, z, nylon, 30); line(art, art.k, z, '#b0b0b0', 30); line(art, art.c, z, '#15161b', 13); line(art, art.c, z, 'rgba(255,255,255,.45)', 3, [3, 3]); }
      // Chest pocket on his left: a nylon patch with a zip along the top, a pull and a blank label
      const [from, to] = [FRONT - 1.2, FRONT - 0.72], pocket = box(from, to, 47.6, 52); nylonOn(art, pocket, nylon); line(art, art.c, [[from + 0.03, 51.3], [to - 0.03, 51.3]], '#15161b', 10); line(art, art.c, [[from + 0.03, 51.3], [to - 0.03, 51.3]], 'rgba(255,255,255,.5)', 3, [3, 3]);
      line(art, art.c, [[to - 0.06, 51.2], [to - 0.06, 50.2]], pale, 5); area(art, art.c, box(from + 0.06, from + 0.24, 48.3, 49.1), pale);
    }, art => { pilling(art, box(0, TURN, 38, 58), 700); edgeWear(art, ring(BOMBER_END_Y + 0.8), '#e6dcc8', 0.3); }],
    arm: [art => { pileFleece(art, art.material); nylonOn(art, box(0, TURN, 33, 36.5), fleeceColors(art)[4]); }, art => pilling(art, box(0, TURN, 36, 50), 260)] },
  puffer: { body: [art => {
      quiltRows(art); frontZip(art, art.shut ? () => PANEL_PULL + SHELL_SHUT : bomberGap, 36, '#17171b');
      for (const s of [1, -1]) slitPocket(art, FRONT + s * 0.92, 41, FRONT + s * 1.05, 45.4, '#17171b');
    }, art => crinkle(art, FRONT, 46, 6, 14, 60, 0.4, '#5a5a62', 0.3)],
    arm: [quiltRows, art => crinkle(art, FRONT, 45, 5, 10, 30, 0.4, '#5a5a62', 0.3)] },
  parka: { body: [art => {
      // After flight and expedition parkas: one smooth, puffy shell, with a storm flap over a brass zip, slanted hand pockets and big flap pockets below
      const { from, to, low, top } = PARKA_POCKET, FLAP_DEEP = 2.1, LOW = 25, HIGH = 61;
      parkaCloth(art); clouds(art, ['#66725c', '#434e3c'], 50, 5, 0.12); seam(art, ring(PARKA_HEM_Y + 1.1), '#3a4435', 1, 0.4);
      for (const s of [1, -1]) {
        const [a, b] = [FRONT + s * from, FRONT + s * to], middle = (a + b) / 2; parkaPanel(art, box(a, b, low, top));
        parkaPanel(art, [[a - s * 0.02, top + 0.3], [b + s * 0.02, top + 0.3], [b + s * 0.02, top - FLAP_DEEP + 0.5], [middle, top - FLAP_DEEP], [a - s * 0.02, top - FLAP_DEEP + 0.5]]);
        parkaPanel(art, [[0.72, 47.4], [0.9, 47.9], [1.18, 42.6], [1, 42.1]].map(([round, y]) => [FRONT + s * round, y])); // a welt over each hand pocket, lower towards the side
      }
      frontZip(art, choreGap, LOW, '#24241f', '#c99b52');
      parkaPanel(art, [...alongEdge(choreGap, 1, 0.04, LOW, HIGH), ...alongEdge(choreGap, 1, STORM_FLAP + 0.04, LOW, HIGH).reverse()]);
    }, art => crinkle(art, FRONT, 44, 6, 26, 90, 0.4, '#8f9b84', 0.3)],
    arm: [art => { parkaCloth(art); clouds(art, ['#66725c', '#434e3c'], 24, 5, 0.12); seam(art, [[Math.PI, 33], [Math.PI, 55]], '#3a4435', 1, 0.45); seam(art, ring(37.4), '#3a4435', 1, 0.4); }, art => crinkle(art, FRONT, 45, 5, 14, 40, 0.4, '#8f9b84', 0.3)] },
  rain: { body: [art => {
      const edge = art.shut ? () => PANEL_PULL + SHELL_SHUT : choreGap;
      fillWeave(art, 'nylon', REF.rain); clouds(art, ['#e27a45', '#c9551f'], 30, 5, 0.08);
      const yoke = [[0, 51.8], [0.8, 50.2], [FRONT, 49.6], [Math.PI - 0.8, 50.2], [Math.PI, 51.8], [BACK, 52.4], [TURN, 51.8]]; area(art, art.c, [...yoke, [TURN, 60], [0, 60]], 'rgba(20,16,30,.32)');
      for (const path of [yoke, ...SEAM_SIDES.map(a => [[a, 32], [a, 51.8]])]) { line(art, art.c, path, 'rgba(0,0,0,.38)', 3); line(art, art.k, path, '#000', 5); }
      frontZip(art, edge, 33, '#1c1c21'); slitPocket(art, 1.02, 52.2, 0.86, 47.4, '#1c1c21'); // his left chest
      for (const s of [1, -1]) slitPocket(art, FRONT + s * 0.98, 36.6, FRONT + s * 1.16, 42, '#1c1c21');
      for (const up of [0.9]) { line(art, art.c, ring(RAIN_HEM_Y + up), 'rgba(0,0,0,.3)', 2.5); line(art, art.k, ring(RAIN_HEM_Y + up), '#000', 4); }
      area(art, art.c, box(BACK - 0.12, BACK + 0.12, 54.4, 54.9), '#eef0f2');
    }, art => { crinkle(art, FRONT, 44, 6, 12, 50, 0.5, '#eda27c', 0.3); clouds(art, ['#b4491a'], 30, 4, 0.12); }],
    arm: [art => { fillWeave(art, 'nylon', REF.rain); clouds(art, ['#e27a45', '#c9551f'], 14, 5, 0.08); line(art, art.c, ring(52.6, 0.6), 'rgba(0,0,0,.38)', 3); line(art, art.k, ring(52.6, 0.6), '#000', 5);
      const tab = box(0.3, 1.5, 36.6, 37.7); area(art, art.c, tab, 'rgba(20,16,30,.5)'); area(art, art.k, tab, 'rgba(255,255,255,.6)'); line(art, art.c, ring(36.3), 'rgba(0,0,0,.35)', 3); }, art => crinkle(art, FRONT, 45, 4, 9, 36, 0.5, '#eda27c', 0.3)] },
  hoodie: { body: [art => {
      const thread = '#6c6b71'; sweatCloth(art);
      for (const a of SEAM_SIDES) seam(art, [[a, 34], [a, 52]], thread, 2, 0.2);
      // Kangaroo pocket: one wide pouch with slanted openings for the hands
      const pouch = [[0.62, 39.8], [-0.62, 39.8], [-0.62, 42], [-0.36, 46.4], [0.36, 46.4], [0.62, 42]].map(([a, y]) => [FRONT + a, y]); patch(art, pouch, thread, 'rgba(0,0,0,.4)');
      for (const s of [1, -1]) line(art, art.c, [[FRONT + s * 0.63, 42], [FRONT + s * 0.37, 46.4]], 'rgba(0,0,0,.45)', 7);
      fillWeave(art, 'rib', '#838287', box(0, TURN, 34, FISHERMAN_HEM_Y + 2.4)); seam(art, ring(FISHERMAN_HEM_Y + 2.4), thread, 1, 0.5);
    }, art => { pilling(art, box(0, TURN, 36, 52), 700); clouds(art, ['#a9a8ad', '#9a999f'], 60, 5, 0.2); edgeWear(art, ring(FISHERMAN_HEM_Y + 2.4), '#b5b4b9', 0.5); }],
    arm: [art => { sweatCloth(art); seam(art, ring(54.2, 0.5), '#6c6b71', 2, 0.3); fillWeave(art, 'rib', '#838287', box(0, TURN, 33, 38.2)); seam(art, ring(38.2), '#6c6b71', 1, 0.5); }, art => { pilling(art, box(0, TURN, 34, 50), 240); clouds(art, ['#a9a8ad'], 24, 4, 0.2); }] },
  shell: { body: [art => {
      const { shut } = art, edge = shut ? () => PANEL_PULL + SHELL_SHUT : bomberGap, tape = '#8a919d';
      fillWeave(art, 'nylon', REF.shell); clouds(art, ['#bcc2cb', '#979eaa'], 40, 5, 0.12);
      // Darker panels over the shoulders and down the sides, joined with smooth taped seams
      for (const p of [[[0, 51.4], [FRONT, 53], [Math.PI, 51.4], [BACK, 53.4], [TURN, 51.4], [TURN, 60], [0, 60]]]) area(art, art.c, p, 'rgba(12,14,22,.3)');
      for (const path of [[[0, 51.4], [FRONT, 53], [Math.PI, 51.4], [BACK, 53.4], [TURN, 51.4]], ...[1, -1].map(s => [[FRONT + s * 1.32, 37], [FRONT + s * 1.18, 46], [FRONT + s * 1.42, 51.8]])]) { line(art, art.c, path, tape, 9); line(art, art.k, path, 'rgba(255,255,255,.5)', 10); line(art, art.c, path, 'rgba(0,0,0,.35)', 1.6, [], 5); }
      for (const z of SHELL_ZIPS) { line(art, art.c, z, '#15161b', 15); line(art, art.k, z, '#fff', 17); line(art, art.c, z, 'rgba(255,255,255,.45)', 3, [3, 3]); }
      for (const s of [1, -1]) { line(art, art.c, alongEdge(edge, s, 0.02, 36, 59), '#15161b', 16); line(art, art.c, alongEdge(edge, s, 0.012, 36, 59), 'rgba(255,255,255,.55)', 7, [3, 2.5]); line(art, art.k, alongEdge(edge, s, 0.012, 36, 59), '#fff', 8, [3, 2.5]); }
      area(art, art.c, box(BACK - 0.5, BACK + 0.5, 51.6, 52), '#f3f5f7'); // reflective strip
      line(art, art.c, ring(BOMBER_HEM_Y), 'rgba(0,0,0,.4)', 4); line(art, art.k, ring(BOMBER_HEM_Y), '#000', 6);
    }, art => crinkle(art, FRONT, 46, 5, 12, 60, 0.6, '#d9dee6', 0.35)],
    arm: [art => { fillWeave(art, 'nylon', REF.shell); clouds(art, ['#bcc2cb', '#979eaa'], 20, 5, 0.12); for (const y of [54, 45.2]) { line(art, art.c, ring(y, 0.4), '#8a919d', 9); line(art, art.k, ring(y, 0.4), 'rgba(255,255,255,.5)', 10); } line(art, art.c, ring(38), 'rgba(0,0,0,.45)', 4); line(art, art.k, ring(38), '#000', 6); }, art => crinkle(art, FRONT, 45, 4, 9, 40, 0.5, '#d9dee6', 0.35)] },
  duster: { body: [art => {
      drape(art); for (const a of SEAM_SIDES) seam(art, [[a, 10], [a, 52]], '#1b1a1e', 0, 0.1); seam(art, [[BACK, 10], [BACK, 58]], '#1b1a1e', 0, 0.1);
      for (const s of [1, -1]) line(art, art.c, [[FRONT + s * 1.2, 35], [FRONT + s * 1.28, 41.5]], 'rgba(0,0,0,.5)', 6); // pockets hidden in the side panels
    }, art => { edgeWear(art, ring(DUSTER_HEM_Y + 3), '#4c4a50', 0.3); clouds(art, ['#4a484f'], 40, 5, 0.16); }],
    arm: [art => { drape(art); seam(art, ring(54, 0.5), '#1b1a1e', 0, 0.1); }, art => clouds(art, ['#4a484f'], 20, 4, 0.16)] },
  tank: {
    body: [art => {
      fillWeave(art, 'rib', REF.tank); for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], '#cfc9c0', 0, 0.12);
      for (const up of [0.75, 0.95]) line(art, art.c, ring(LONG_HEM_Y + up), 'rgba(120,105,90,.4)', 1.5, [5, 3]);
      cutTank(art);
    }],
    arm: [art => fillWeave(art, 'rib', REF.tank)], // never seen, since a tank has no sleeves
  },
  tee: {
    body: [art => {
      fillWeave(art, 'jersey', SHIRTS.tee.color); fillWeave(art, 'rib', '#d8cfc4', box(0, TURN, 58.2, 60)); seam(art, ring(58.2), '#c9c0b4', 1, 0.2);
      for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], '#cfc6ba', 0, 0.12);
      for (const up of [0.75, 0.95]) line(art, art.c, ring(LONG_HEM_Y + up), 'rgba(120,105,90,.4)', 1.5, [5, 3]);
      printOn(art, art.material.split('|')[1] as PrintId);
    }],
    arm: [art => { fillWeave(art, 'jersey', SHIRTS.tee.color); for (const y of art.material.endsWith('|long') ? [TEE_CUFF_Y + 0.8, TEE_CUFF_Y + 1] : [48.2, 48.4]) line(art, art.c, ring(y), 'rgba(120,105,90,.4)', 1.5, [5, 3]); dyeTee(art, art.material.split('|')[1] as PrintId); }],
  },
  oxford: {
    body: [art => {
      const thread = 'rgba(235,243,252,.9)';
      shirting(art); clouds(art, ['#ffffff', '#7e9fca'], 40, 6, 0.08);
      for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], thread, 1, 0.45);
      // Button strip, chest pocket, back yoke and box pleat
      area(art, art.k, box(FRONT - 0.12, FRONT + 0.12, 30, 59), 'rgba(255,255,255,.35)');
      for (const s of [1, -1]) seam(art, [[FRONT + s * 0.125, 30], [FRONT + s * 0.125, 44], [FRONT + s * 0.125, 59]], thread, 1, 0.35);
      const pocket = [[0.72, 52.6], [0.72, 48.9], [0.95, 48.3], [1.18, 48.9], [1.18, 52.6]];
      area(art, art.k, pocket, 'rgba(255,255,255,.3)'); seam(art, pocket, thread, 1, 0.3); seam(art, [[0.72, 52.6], [1.18, 52.6]], thread, 0, 0.1); line(art, art.c, [[0.72, 51.9], [1.18, 51.9]], thread, 1.6, [6, 3]);
      seam(art, [[Math.PI + 0.25, 55], [TURN - 0.25, 55]], thread, 1, 0.4);
      for (const s of [1, -1]) { line(art, art.c, [[BACK + s * 0.09, 55], [BACK + s * 0.13, 30]], 'rgba(30,50,90,.22)', 4); line(art, art.k, [[BACK + s * 0.09, 55], [BACK + s * 0.13, 30]], 'rgba(0,0,0,.6)', 5); }
      for (let y = 57.2; y > 30; y -= SHIRT_BUTTON_GAP) line(art, art.c, [[FRONT, y - 0.32], [FRONT, y + 0.32]], 'rgba(50,75,115,.5)', 2.5);
      line(art, art.c, Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * TURN; return [a, LONG_HEM_Y + 0.35 + 2 * Math.cos(a) ** 2]; }), thread, 1.6, [6, 3]);
    }, art => {
      // Faint creases once it has been worn a few times
      crinkle(art, FRONT, 43.5, 2.4, 6, 26, 0.5, '#ffffff', 0.1); crinkle(art, BACK, 43, 2.6, 7, 30, -0.4, '#ffffff', 0.1);
      for (const [a, s] of [[0.5, -1], [Math.PI - 0.5, 1], [Math.PI + 0.5, -1], [TURN - 0.5, 1]]) crinkle(art, a, 49.5, 0.8, 5, 12, s * 1.6, '#ffffff', 0.1);
    }, art => {
      // The creases that show it has been sat in and not ironed since
      crinkle(art, FRONT, 43.5, 2.4, 6, 26, 0.5, '#ffffff', 0.32); crinkle(art, BACK, 43, 2.6, 7, 30, -0.4, '#ffffff', 0.32);
      for (const [a, s] of [[0.5, -1], [Math.PI - 0.5, 1], [Math.PI + 0.5, -1], [TURN - 0.5, 1]]) crinkle(art, a, 49.5, 0.8, 5, 12, s * 1.6, '#ffffff', 0.35);
    }],
    arm: [art => {
      const thread = 'rgba(235,243,252,.9)';
      shirting(art); clouds(art, ['#ffffff', '#7e9fca'], 20, 5, 0.08);
      seam(art, [[Math.PI, 33], [Math.PI, 55]], thread, 1, 0.35);
      if (art.material.endsWith('|cuffed')) { for (const up of [ROLL_HIGH / 2, ROLL_HIGH]) { const at = CUFFED_SLEEVE_Y + up; line(art, art.c, ring(at + 0.06), 'rgba(12,14,24,.3)', 7); line(art, art.k, ring(at), 'rgba(0,0,0,.8)', 6); } line(art, art.c, ring(CUFFED_SLEEVE_Y + 0.25), thread, 1.6, [6, 3]); return; }
      if (art.material.endsWith('|short')) { line(art, art.c, ring(SHORT_SLEEVE_Y + 0.9), thread, 1.6, [6, 3]); return; }
      area(art, art.k, box(0, TURN, 33.5, 37.2), 'rgba(255,255,255,.3)'); seam(art, ring(37.2), thread, 1, 0.7); line(art, art.c, ring(35.6), thread, 1.6, [6, 3]);
      for (const s of [-0.18, 0.18]) seam(art, [[BACK + 0.6 + s, 37.2], [BACK + 0.6 + s, 41.5]], thread, 0, 0.2);
    }, art => {
      crinkle(art, FRONT, 45, 3, 5, 26, 0.5, '#ffffff', 0.12); crinkle(art, BACK, 45, 2.6, 6, 14, 0.8, '#ffffff', 0.07); crinkle(art, 0, 39.5, 6, 3.5, 24, 0.4, '#ffffff', 0.09);
    }, art => {
      crinkle(art, FRONT, 45, 3, 5, 26, 0.5, '#ffffff', 0.4); crinkle(art, BACK, 45, 2.6, 6, 14, 0.8, '#ffffff', 0.25); crinkle(art, 0, 39.5, 6, 3.5, 24, 0.4, '#ffffff', 0.3);
    }],
  },
  cardigan: {
    body: [art => {
      shetland(art);
      for (const a of SEAM_SIDES) seam(art, [[a, 37], [a, 52]], 'rgba(0,0,0,0)', 0, 0.1);
      for (const s of [1, -1]) {
        const pocket = box(FRONT + s * 0.42, FRONT + s * 1.05, 40.6, 45.2);
        area(art, art.k, pocket, 'rgba(255,255,255,.22)'); line(art, art.c, [...pocket, pocket[0]], 'rgba(10,20,12,.5)', 4); line(art, art.k, [...pocket, pocket[0]], 'rgba(0,0,0,.8)', 6);
        fillWeave(art, 'rib', '#3c5643', box(FRONT + s * 0.42, FRONT + s * 1.05, 44.4, 45.2));
      }
      fillWeave(art, 'rib', '#3c5643', box(0, TURN, 36, CARDIGAN_HEM_Y + RIB_HEIGHT)); line(art, art.c, ring(CARDIGAN_HEM_Y + RIB_HEIGHT), 'rgba(0,0,0,.3)', 3); line(art, art.k, ring(CARDIGAN_HEM_Y + RIB_HEIGHT), '#000', 4);
      // Ribbed button band: ridges that run up the front edge and round the neck
      const BAND_WIDTH = 0.17, RIDGES = 5;
      for (const s of [1, -1]) {
        const inner = alongEdge(knitGap(art.shut), s, -0.06, 36, 60), outerEdge = alongEdge(knitGap(art.shut), s, BAND_WIDTH, 36, 60).reverse();
        area(art, art.c, [...inner, ...outerEdge], art.tint('#415d49')); area(art, art.k, [...inner, ...outerEdge], '#a8a8a8');
        for (let r = 0; r <= RIDGES; r++) { const pts = alongEdge(knitGap(art.shut), s, (r / RIDGES) * BAND_WIDTH, 36, 60); line(art, art.c, pts, 'rgba(8,18,10,.5)', r === RIDGES ? 4 : 3); line(art, art.k, pts, '#000', r === RIDGES ? 6 : 4); }
      }
    }, art => fluff(art, 2600)],
    arm: [art => { shetland(art); fillWeave(art, 'rib', '#3c5643', box(0, TURN, 33, 39)); line(art, art.c, ring(39), 'rgba(0,0,0,.3)', 3); seam(art, ring(54.2, 0.5), 'rgba(0,0,0,0)', 0, 0.15); }, art => fluff(art, 900)],
  },
  crewneck: { body: [art => {
      fillWeave(art, art.material === 'merino' ? 'fineknit' : 'knit', MIDS.crewneck.color); for (const a of SEAM_SIDES) seam(art, [[a, 37], [a, 52]], 'rgba(0,0,0,0)', 0, 0.1);
      fillWeave(art, 'rib', '#2b354f', box(0, TURN, 34, FISHERMAN_HEM_Y + RIB_HEIGHT)); line(art, art.c, ring(FISHERMAN_HEM_Y + RIB_HEIGHT), 'rgba(0,0,0,.28)', 2);
    }, art => fluff(art, 1800)],
    arm: [art => { fillWeave(art, art.material === 'merino' ? 'fineknit' : 'knit', MIDS.crewneck.color); fillWeave(art, 'rib', '#2b354f', box(0, TURN, 33, 38.2)); line(art, art.c, ring(38.2), 'rgba(0,0,0,.28)', 2); }, art => fluff(art, 700)],
  },
  fisherman: { body: [art => {
      const cables: [number, number, number, number?][] = [], ribs: number[] = [];
      for (const mid2 of [FRONT, BACK]) {
        cables.push([mid2, 0.24, 3.4, 0.3], [mid2, 0.1, 1.7, 0.6]); // open diamonds with a small rope down the middle
        for (const s of [1, -1]) { cables.push([mid2 + s * 0.52, 0.095, 1.9], [mid2 + s * 0.98, 0.095, 1.9]); ribs.push(mid2 + s * 0.35, mid2 + s * 0.69, mid2 + s * 0.81, mid2 + s * 1.15); }
      }
      aran(art, cables, ribs);
      fillWeave(art, 'rib', '#d3c6ac', box(0, TURN, 34, FISHERMAN_HEM_Y + 2.6)); line(art, art.c, ring(FISHERMAN_HEM_Y + 2.6), 'rgba(60,42,20,.35)', 4); line(art, art.k, ring(FISHERMAN_HEM_Y + 2.6), '#000', 5);
    }, art => { pilling(art, box(0, TURN, 36, 52), 900); clouds(art, ['#d2c4a6', '#e8dec9'], 40, 4, 0.14); }],
    arm: [art => {
      aran(art, [[0, 0.32, 1.9], [1.35, 0.22, 1.9], [TURN - 1.35, 0.22, 1.9]], [0.68, TURN - 0.68, 2.05, TURN - 2.05]);
      fillWeave(art, 'rib', '#d3c6ac', box(0, TURN, 33, 38.6)); line(art, art.c, ring(38.6), 'rgba(60,42,20,.35)', 3); line(art, art.k, ring(38.6), '#000', 5);
    }, art => pilling(art, box(0, TURN, 35, 50), 260)],
  },
  turtleneck: { body: [art => {
      fillWeave(art, 'fineknit', MIDS.turtleneck.color); fillWeave(art, 'rib', '#36353a', box(0, TURN, 34, TURTLENECK_HEM_Y + 1.8)); line(art, art.c, ring(TURTLENECK_HEM_Y + 1.8), 'rgba(0,0,0,.25)', 2);
    }, art => fluff(art, 2600)],
    arm: [art => { fillWeave(art, 'fineknit', MIDS.turtleneck.color); fillWeave(art, 'rib', '#36353a', box(0, TURN, 33, 37.6)); line(art, art.c, ring(37.6), 'rgba(0,0,0,.25)', 2); seam(art, ring(54.2, 0.5), 'rgba(0,0,0,0)', 0, 0.12); }, art => fluff(art, 900)],
  },
  trucker: { body: [
    art => {
      const isSuede = art.material === 'suede', COPPER = truckerThread(art);
      if (isSuede) suede(art, OUTERS.trucker.color); else { fillWeave(art, 'twill', OUTERS.trucker.color); clouds(art, ['#26365f', '#3c5085'], 50, 5, 0.14); }
      for (const path of TRUCKER_SEAMS) seam(art, path, COPPER, 2, 0.45);
      for (const a of SEAM_SIDES) seam(art, [[a, 38], [a, 52]], COPPER, 2, 0.4);
      for (const s of [1, -1]) for (const off of [0.03, 0.17]) seam(art, alongEdge(art.shut ? buttonedEdge : bomberGap, s, off, 38, 58), COPPER, 1, 0.35);
      line(art, art.c, ring(TRUCKER_HEM_Y + 0.22), COPPER, 1.7, [6, 3]);
      for (const p of TRUCKER_FLAPS) {
        line(art, art.c, [...p, p[0]], 'rgba(8,12,30,.55)', 8); if (!isSuede) area(art, art.c, p, art.c.createPattern(weaveTiles('twill', art.tint('#34477a'))[0], 'repeat')!); area(art, art.k, p, 'rgba(255,255,255,.4)');
        seam(art, [...p, p[0]], COPPER, 2, 0.3);
        const [a, y] = p[3], DOT = 0.2, dot = Array.from({ length: 14 }, (_, i) => [a + Math.cos((i / 14) * TURN) * DOT / 6.6, y + 0.55 + Math.sin((i / 14) * TURN) * DOT]);
        area(art, art.c, dot, 'rgb(196,128,74)'); area(art, art.k, dot, '#fff');
      }
    },
    art => {
      if (art.material === 'suede') { suedeWear(art, [ring(TRUCKER_HEM_Y + 0.1), ...[1, -1].map(s => alongEdge(art.shut ? buttonedEdge : bomberGap, s, 0.03, 38, 58)), ...TRUCKER_FLAPS.map(p => [...p, p[0]])], 0.4); return; }
      // Fades like jeans: a light wash all over, pale ridges on every seam, creases inside the waist
      const pale = '#9db8da', c = art.c;
      c.globalAlpha = 0.18; c.fillStyle = art.tint('#6f8fc0'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1;
      clouds(art, ['#7f9dcb', '#2b3c6c', '#6484b8'], 90, 5, 0.18);
      rub(art, FRONT, 55, 2.4, 3, pale, 0.45); rub(art, BACK, 54.5, 2, 3.4, pale, 0.5); rub(art, BACK, 46, 1, 6, pale, 0.3);
      for (const path of TRUCKER_SEAMS) edgeWear(art, path, pale, 0.38);
      for (const a of SEAM_SIDES) edgeWear(art, [[a, 38], [a, 52]], pale, 0.55);
      for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? buttonedEdge : bomberGap, s, 0.012, 38, 58), '#c5d6ec', 0.7); edgeWear(art, alongEdge(art.shut ? buttonedEdge : bomberGap, s, 0.17, 38, 58), pale, 0.45); }
      edgeWear(art, ring(TRUCKER_HEM_Y + 0.1), '#cfdef0', 0.9);
      // The copper thread outlasts the dye around it
      for (const path of [...TRUCKER_SEAMS, ...TRUCKER_FLAPS.map(p => [...p, p[0]])]) line(art, c, path, COPPER, 1.7, [6, 3], 4);
      for (const p of TRUCKER_FLAPS) { edgeWear(art, [...p, p[0]], '#cfdef0', 0.4); rub(art, p[3][0], 51.4, 0.2, 0.7, pale, 0.5); rub(art, p[3][0], 48, 0.22, 2, pale, 0.4); }
      crinkle(art, FRONT - 0.9, 44, 1.1, 8, 26, 0.6, '#c5d6ec', 0.4); crinkle(art, FRONT + 0.9, 44, 1.1, 8, 26, -0.6, '#c5d6ec', 0.4); crinkle(art, BACK, 43.5, 2.2, 8, 40, 0.4, '#c5d6ec', 0.4);
    },
    art => {
      if (art.material === 'suede') { suedeWear(art, [ring(TRUCKER_HEM_Y + 0.1)], 0.6); scuffs(art, 160, '#6f86bb'); return; }
      const c = art.c; c.globalAlpha = 0.24; c.fillStyle = art.tint('#a5bddb'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1;
      for (const path of TRUCKER_SEAMS) edgeWear(art, path, '#dfe9f5', 0.4);
      for (const p of TRUCKER_FLAPS) edgeWear(art, [...p, p[0]], '#f3f7fb', 0.6);
      edgeWear(art, ring(TRUCKER_HEM_Y + 0.1), '#ffffff', 1); crinkle(art, FRONT, 45, 4.4, 10, 50, 0.5, '#dfe9f5', 0.4);
    },
  ], arm: [
    art => { const COPPER = truckerThread(art); if (art.material === 'suede') suede(art, OUTERS.trucker.color); else { fillWeave(art, 'twill', OUTERS.trucker.color); clouds(art, ['#26365f', '#3c5085'], 24, 5, 0.14); } seam(art, ring(54, 0.5), COPPER, 2, 0.45); seam(art, [[Math.PI, 33], [Math.PI, 55]], COPPER, 2, 0.4); seam(art, ring(TRUCKER_CUFF_Y), COPPER, 2, 0.45); line(art, art.c, ring(36), COPPER, 1.7, [6, 3]); },
    art => {
      if (art.material === 'suede') { suedeWear(art, [ring(35.95)], 0.5); return; }
      const pale = '#9db8da', c = art.c; c.globalAlpha = 0.18; c.fillStyle = art.tint('#6f8fc0'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1; clouds(art, ['#7f9dcb', '#2b3c6c', '#6484b8'], 50, 4, 0.18);
      rub(art, BACK, 45, 1.4, 4, pale, 0.6); rub(art, FRONT, 53, 3, 3.5, pale, 0.35); edgeWear(art, ring(35.95), '#dfe9f5', 1); for (const path of [ring(TRUCKER_CUFF_Y), [[Math.PI, 33], [Math.PI, 55]], ring(54, 0.5)]) { edgeWear(art, path, pale, 0.4); line(art, c, path, COPPER, 1.7, [6, 3], 4); }
      crinkle(art, FRONT, 45.2, 3, 6, 40, 0.5, '#cfdef0', 0.6); crinkle(art, 0, 40.5, 6, 4, 28, 0.3, '#cfdef0', 0.4);
    },
    art => { if (art.material === 'suede') { suedeWear(art, [ring(35.95)], 0.7); scuffs(art, 60, '#6f86bb'); return; } const c = art.c; c.globalAlpha = 0.24; c.fillStyle = art.tint('#a5bddb'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1; rub(art, BACK, 45, 0.9, 2.6, '#eef4fa', 0.7); edgeWear(art, ring(35.95), '#ffffff', 1); crinkle(art, FRONT, 45.2, 3.6, 7, 36, 0.5, '#eef4fa', 0.5); },
  ] },
  chore: { body: [
    art => {
      const thread = '#5d82c4';
      fillWeave(art, 'twill', OUTERS.chore.color); clouds(art, ['#2c4b8c', '#4a70b8'], 40, 6, 0.12);
      for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], thread, 2, 0.4);
      seam(art, [[BACK, 30], [BACK, 44], [BACK, 58]], thread, 1, 0.3); seam(art, ring(CHORE_HEM_Y + 0.8), thread, 1, 0.4);
      for (const s of [1, -1]) { seam(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.2, 30, 58), thread, 1, 0.35); line(art, art.c, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.03, 30, 58), thread, 1.6, [6, 3]); }
      for (const p of CHORE_POCKETS) {
        // A dark line under and beside each pocket reads as its thickness
        line(art, art.c, [...p, p[0]], 'rgba(8,16,45,.45)', 7); area(art, art.c, p, art.c.createPattern(weaveTiles('twill', art.tint('#4166b0'))[0], 'repeat')!); area(art, art.k, p, 'rgba(255,255,255,.4)');
        seam(art, [...p, p[0]], thread, 2, 0.35); const top = Math.max(...p.map(q => q[1])), as = p.map(q => q[0]);
        line(art, art.c, [[Math.min(...as), top - 1], [Math.max(...as), top - 1]], thread, 1.7, [6, 3]);
      }
    },
    art => {
      const pale = '#a9bfdd', c = art.c;
      c.globalAlpha = 0.2; c.fillStyle = art.tint('#7397d6'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1;
      clouds(art, ['#8fb0e6', '#3a5a9a', '#7d9fdc'], 90, 5, 0.16);
      rub(art, FRONT, 55, 2.2, 4, pale, 0.5); rub(art, BACK, 55, 2, 4, pale, 0.55); rub(art, BACK, 45, 1.2, 7, pale, 0.3);
      for (const a of SEAM_SIDES) edgeWear(art, [[a, 30], [a, 52]], pale, 0.55);
      edgeWear(art, [[BACK, 30], [BACK, 58]], pale, 0.5); edgeWear(art, ring(CHORE_HEM_Y + 0.15), '#dbe6f4', 0.9); edgeWear(art, ring(CHORE_HEM_Y + 0.8), pale, 0.5);
      for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.01, 30, 58), '#c3d2e8', 0.55); edgeWear(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.2, 30, 58), pale, 0.45); }
      for (const p of CHORE_POCKETS) { edgeWear(art, [...p, p[0]], '#d3e0f1', 0.75); const top = Math.max(...p.map(q => q[1])), as = p.map(q => q[0]), mid2 = (Math.min(...as) + Math.max(...as)) / 2; rub(art, mid2, top - 0.6, 0.4, 1.6, '#c6d6ec', 0.7); }
      crinkle(art, FRONT - 0.8, 43, 1.2, 9, 26, 0.7, '#cddaf0', 0.4); crinkle(art, FRONT + 0.8, 43, 1.2, 9, 26, -0.7, '#cddaf0', 0.4); crinkle(art, BACK, 42, 2.4, 10, 46, 0.4, '#cddaf0', 0.4);
    },
    art => {
      const c = art.c; c.globalAlpha = 0.2; c.fillStyle = art.tint('#b9c8dd'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1;
      clouds(art, ['#c9d6e8', '#54719f', '#8a94a0'], 70, 4, 0.25);
      for (const p of CHORE_POCKETS) edgeWear(art, [...p, p[0]], '#f1f5fa', 0.9);
      // A visible repair by the hip: darker unfaded cloth held on with rows of running stitch
      const x0 = Math.PI + 0.45, x1 = x0 + 0.42; area(art, c, box(x0, x1, 38.5, 42.2), c.createPattern(weaveTiles('twill', art.tint('#2f4d8c'))[0], 'repeat')!); area(art, art.k, box(x0, x1, 38.5, 42.2), 'rgba(255,255,255,.35)');
      for (let y = 38.8; y < 42.2; y += 0.42) line(art, c, [[x0 + 0.03, y], [x1 - 0.03, y]], '#eef1ee', 1.8, [7, 6]);
      // Old paint and oil
      const SPLASHES = 70; for (let i = 0; i < SPLASHES; i++) { const near = art.rnd() < 0.6 ? 1.05 : 2.3; splash(art, near + (art.rnd() - 0.5) * 0.9, 33 + art.rnd() * 12, 0.006 + art.rnd() * 0.012, 0.05 + art.rnd() * 0.14); }
      rub(art, 2.3, 36.5, 0.2, 1.5, '#2b3346', 0.35); rub(art, 0.95, 38, 0.12, 1, '#2b3346', 0.3);
    }], arm: [
    art => { const thread = '#5d82c4'; fillWeave(art, 'twill', OUTERS.chore.color); clouds(art, ['#2c4b8c', '#4a70b8'], 20, 5, 0.12); seam(art, ring(54, 0.5), thread, 2, 0.45); seam(art, [[Math.PI, 33], [Math.PI, 55]], thread, 2, 0.3); seam(art, ring(37.3), thread, 1, 0.45); },
    art => {
      const pale = '#a9bfdd', c = art.c; c.globalAlpha = 0.2; c.fillStyle = art.tint('#7397d6'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1; clouds(art, ['#8fb0e6', '#3a5a9a', '#7d9fdc'], 50, 4, 0.16);
      rub(art, BACK, 45, 1.5, 4.5, '#a9bfdd', 0.4); rub(art, FRONT, 53, 3, 4, pale, 0.4); edgeWear(art, ring(36.15), '#e4ecf7', 1); edgeWear(art, ring(37.3), pale, 0.6); edgeWear(art, [[Math.PI, 33], [Math.PI, 55]], pale, 0.6); edgeWear(art, ring(54, 0.5), pale, 0.55);
      crinkle(art, FRONT, 45.2, 3, 6, 34, 0.5, '#d5e1f3', 0.55); crinkle(art, 0, 40, 6, 4, 26, 0.3, '#d5e1f3', 0.35);
    },
    art => { const c = art.c; c.globalAlpha = 0.2; c.fillStyle = art.tint('#b9c8dd'); c.fillRect(0, 0, art.size.w, art.size.h); c.globalAlpha = 1; rub(art, BACK, 45, 1, 2.8, '#d3dfee', 0.5); edgeWear(art, ring(36.2), '#ffffff', 1); const SPLASHES = 26; for (let i = 0; i < SPLASHES; i++) splash(art, art.rnd() * TURN, 36 + art.rnd() * 9, 0.03 + art.rnd() * 0.05, 0.05 + art.rnd() * 0.12); },
  ] },
  barn: { body: [
    art => {
      const thread = '#c9a878', dark = 'rgba(35,22,10,.45)'; fillWeave(art, 'twill', OUTERS.barn.color); clouds(art, ['#9d7a4f', '#7a5a36'], 50, 5, 0.14);
      for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], thread, 2, 0.4);
      seam(art, [[Math.PI + 0.25, 53.5], [TURN - 0.25, 53.5]], thread, 2, 0.4); seam(art, ring(CHORE_HEM_Y + 0.8), thread, 1, 0.4);
      for (const s of [1, -1]) {
        seam(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.2, 30, 58), thread, 2, 0.35); line(art, art.c, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.03, 30, 58), thread, 1.6, [6, 3]);
        // Deep hand pockets with a flap, and a slanted hand-warmer opening above
        const a = FRONT + s * 0.62, b = FRONT + s * 1.36; patch(art, box(a, b, 32.8, 39.6), thread, dark); patch(art, box(a - s * 0.02, b + s * 0.02, 38, 40.6), thread, dark);
        line(art, art.c, [[FRONT + s * 0.78, 43], [FRONT + s * 1.02, 48]], dark, 8); for (const off of [0.05, -0.05]) line(art, art.c, [[FRONT + s * (0.78 + off), 43], [FRONT + s * (1.02 + off), 48]], thread, 1.7, [6, 3]);
      }
    },
    art => {
      const pale = '#c4a578'; clouds(art, ['#b08e60', '#7d5e3a', '#c0a075'], 90, 5, 0.24); for (const a of SEAM_SIDES) edgeWear(art, [[a, 30], [a, 52]], pale, 0.6);
      for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.01, 30, 58), pale, 0.8); edgeWear(art, box(FRONT + s * 0.6, FRONT + s * 1.38, 38, 40.6), pale, 0.9); rub(art, FRONT + s * 0.95, 38, 0.4, 1.8, pale, 0.6); }
      edgeWear(art, ring(CHORE_HEM_Y + 0.15), '#d8bf96', 0.9); crinkle(art, FRONT - 0.8, 44, 1.2, 9, 30, 0.7, pale, 0.45); crinkle(art, FRONT + 0.8, 44, 1.2, 9, 30, -0.7, pale, 0.45); crinkle(art, BACK, 43, 2.4, 10, 50, 0.4, pale, 0.45);
    },
    art => { clouds(art, ['#cdb288', '#5f4527'], 70, 4, 0.26); rub(art, 2.35, 36, 0.25, 1.8, '#3f2d1b', 0.5); rub(art, 0.9, 34.5, 0.2, 1.4, '#3f2d1b', 0.4); scuffs(art, 160, '#dcc7a2'); },
  ], arm: [
    art => { const thread = '#c9a878'; fillWeave(art, 'twill', OUTERS.barn.color); clouds(art, ['#9d7a4f', '#7a5a36'], 20, 5, 0.14); seam(art, ring(54, 0.5), thread, 2, 0.45); seam(art, [[Math.PI, 33], [Math.PI, 55]], thread, 2, 0.3); seam(art, ring(38.6), thread, 2, 0.4); },
    art => { const pale = '#c4a578'; clouds(art, ['#b08e60', '#7d5e3a'], 50, 4, 0.24); rub(art, BACK, 45, 1.4, 4, pale, 0.6); edgeWear(art, ring(36.15), '#d8bf96', 1); edgeWear(art, ring(38.6), pale, 0.6); crinkle(art, FRONT, 45.2, 3, 6, 40, 0.5, pale, 0.55); },
    art => { rub(art, BACK, 45, 1, 2.6, '#d8bf96', 0.6); scuffs(art, 60, '#dcc7a2'); },
  ] },
  mackinaw: { body: [
    art => {
      const thread = '#8a1d22', dark = 'rgba(12,6,8,.6)'; mackinawWool(art);
      for (const a of SEAM_SIDES) seam(art, [[a, 28], [a, CAPE_Y]], thread, 1, 0.2);
      seam(art, ring(MACKINAW_HEM_Y + 0.9), thread, 1, 0.25); line(art, art.c, ring(CAPE_Y - 0.15), 'rgba(12,6,8,.5)', 9); seam(art, ring(CAPE_Y + 0.7), thread, 1, 0.2); // the cape's shadow, and the stitching along its edge
      for (const s of [1, -1]) {
        seam(art, alongEdge(choreGap, s, 0.2, 28, 58), thread, 1, 0.25);
        // Big hand pockets and smaller chest pockets, each with a flap as thick as the jacket
        for (const [from, to, low, top, flap] of [[0.62, 1.34, 31, 37.8, 2.3], [0.64, 1.14, 43.6, 48.3, 1.7]]) { const a = FRONT + s * from, b = FRONT + s * to; patch(art, box(a, b, low, top), thread, dark); patch(art, box(a - s * 0.02, b + s * 0.02, top - flap, top + 0.3), thread, dark); }
      }
    },
    art => { clouds(art, ['#c25250', '#7a1a1f'], 60, 4, 0.12); for (const s of [1, -1]) edgeWear(art, alongEdge(choreGap, s, 0.02, 28, 58), '#c9605e', 0.35); edgeWear(art, ring(MACKINAW_HEM_Y + 0.15), '#c9605e', 0.45); edgeWear(art, ring(CAPE_Y + 0.1), '#c9605e', 0.35); pilling(art, box(0, TURN, 32, 52), 700); },
  ], arm: [
    art => { const thread = '#8a1d22'; mackinawWool(art); seam(art, ring(54, 0.5), thread, 1, 0.3); seam(art, [[Math.PI, 33], [Math.PI, 55]], thread, 1, 0.2); seam(art, ring(38.4), thread, 1, 0.25); },
    art => { rub(art, BACK, 45, 1.2, 3, '#c9605e', 0.3); edgeWear(art, ring(36.15), '#c9605e', 0.5); pilling(art, box(0, TURN, 35, 48), 320); },
  ] },
  field: { body: [
    art => {
      const thread = '#767852', dark = 'rgba(16,18,8,.5)'; fillWeave(art, 'twill', OUTERS.field.color); clouds(art, ['#666846', '#4c4e32'], 50, 5, 0.14);
      for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], thread, 2, 0.4);
      seam(art, ring(FIELD_WAIST_Y + 0.5), thread, 1, 1); seam(art, ring(FIELD_WAIST_Y - 0.5), thread, 1, 1); seam(art, ring(CHORE_HEM_Y + 0.8), thread, 1, 0.5); seam(art, [[Math.PI + 0.25, 54], [TURN - 0.25, 54]], thread, 2, 0.4);
      for (const s of [1, -1]) {
        line(art, art.c, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.03, 30, 58), thread, 1.6, [6, 3]); seam(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.26, 30, 58), thread, 1, 0.35);
        // Four roomy pockets, each with a pointed flap
        for (const [a0, a1, low, top] of [[0.66, 1.18, 47.2, 51.6], [0.68, 1.36, 33.4, 40.4]]) {
          const a = FRONT + s * a0, b = FRONT + s * a1, m = (a + b) / 2, pad = s * 0.02;
          patch(art, box(a, b, low, top), thread, dark); patch(art, [[a - pad, top + 0.7], [b + pad, top + 0.7], [b + pad, top - 1.1], [m, top - 1.8], [a - pad, top - 1.1]], thread, dark);
        }
      }
    },
    art => {
      const pale = '#9a9b78'; clouds(art, ['#7d7f5c', '#8a8b68', '#4d4f34'], 90, 5, 0.26); for (const a of SEAM_SIDES) edgeWear(art, [[a, 30], [a, 52]], pale, 0.6);
      rub(art, BACK, 55, 2, 4, pale, 0.5); rub(art, FRONT, 55, 2.2, 4, pale, 0.4); edgeWear(art, ring(FIELD_WAIST_Y), pale, 0.5); edgeWear(art, ring(CHORE_HEM_Y + 0.15), '#b3b493', 0.9);
      for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? buttonedEdge : choreGap, s, 0.01, 30, 58), pale, 0.7); edgeWear(art, box(FRONT + s * 0.64, FRONT + s * 1.2, 50, 52.3), pale, 0.8); edgeWear(art, box(FRONT + s * 0.66, FRONT + s * 1.38, 39, 41.1), pale, 0.9); }
      crinkle(art, FRONT - 0.8, 44, 1.2, 9, 30, 0.7, pale, 0.45); crinkle(art, FRONT + 0.8, 44, 1.2, 9, 30, -0.7, pale, 0.45); crinkle(art, BACK, 43, 2.4, 10, 50, 0.4, pale, 0.45);
    },
    art => { clouds(art, ['#a6a785', '#6f7050'], 70, 4, 0.28); scuffs(art, 120, '#bdbd9d'); },
  ], arm: [
    art => { const thread = '#767852'; fillWeave(art, 'twill', OUTERS.field.color); clouds(art, ['#666846', '#4c4e32'], 20, 5, 0.14); seam(art, ring(54, 0.5), thread, 2, 0.45); seam(art, [[Math.PI, 33], [Math.PI, 55]], thread, 2, 0.3); seam(art, ring(38), thread, 1, 0.5); },
    art => { const pale = '#9a9b78'; clouds(art, ['#7d7f5c', '#8a8b68'], 50, 4, 0.26); rub(art, BACK, 45, 1.4, 4, pale, 0.55); edgeWear(art, ring(36.15), '#b3b493', 1); edgeWear(art, ring(54, 0.5), pale, 0.5); crinkle(art, FRONT, 45.2, 3, 6, 40, 0.5, pale, 0.55); },
    art => { rub(art, BACK, 45, 1, 2.6, '#b3b493', 0.5); },
  ] },
  bomber: { body: [
    art => {
      const thread = '#46444e';
      fillWeave(art, 'nylon', OUTERS.bomber.color); clouds(art, ['#3a3942', '#1f1e23'], 40, 5, 0.16);
      for (const a of SEAM_SIDES) seam(art, [[a, 37], [a, 52]], thread, 1, 0.45);
      for (const s of [1, -1]) { seam(art, [[FRONT + s * 0.75, 40.5], [FRONT + s * 1.02, 45.6]], thread, 1, 0.25); line(art, art.c, [[FRONT + s * 0.78, 41], [FRONT + s * 1.0, 45.2]], '#0f0e12', 5); }
      seam(art, [[Math.PI + 0.3, 54.5], [TURN - 0.3, 54.5]], thread, 1, 0.8); ribAndZip(art, '#1d1c21');
    },
    art => {
      clouds(art, ['#55514f', '#3f3d45', '#5c5650'], 90, 4, 0.2);
      for (const a of SEAM_SIDES) edgeWear(art, [[a, 39], [a, 52]], '#75706c', 0.5);
      for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.09, 38, 58), '#807a74', 0.6); edgeWear(art, [[FRONT + s * 0.75, 40.5], [FRONT + s * 1.02, 45.6]], '#8a837b', 0.3); }
      crinkle(art, FRONT - 0.85, 45, 1.2, 11, 30, 0.8, '#8b8680', 0.4); crinkle(art, FRONT + 0.85, 45, 1.2, 11, 30, -0.8, '#8b8680', 0.4); crinkle(art, BACK, 46, 2.6, 12, 50, 0.4, '#8b8680', 0.4);
      pilling(art, box(0, TURN, 37, BOMBER_HEM_Y + 0.4), 700);
    },
    art => { clouds(art, ['#7a7067', '#5d564f'], 60, 4, 0.24); edgeWear(art, ring(BOMBER_END_Y + 0.15), '#8f8983', 0.8); pilling(art, box(0, TURN, 37, BOMBER_HEM_Y + 0.4), 900); },
  ], arm: [
    art => { fillWeave(art, 'nylon', OUTERS.bomber.color); clouds(art, ['#3a3942', '#1f1e23'], 20, 5, 0.16); seam(art, ring(54, 0.5), '#46444e', 1, 0.45); seam(art, [[Math.PI, 38], [Math.PI, 55]], '#46444e', 1, 0.45); armRib(art, '#1d1c21'); },
    art => { clouds(art, ['#55514f', '#3f3d45', '#5c5650'], 50, 4, 0.22); rub(art, BACK, 45, 1.2, 3.5, '#6d6762', 0.6); edgeWear(art, ring(54, 0.5), '#75706c', 0.55); crinkle(art, FRONT, 45.2, 3.2, 8, 40, 0.5, '#8b8680', 0.5); pilling(art, box(0, TURN, 33.5, 38), 500); },
    art => { clouds(art, ['#7a7067', '#5d564f'], 30, 4, 0.24); edgeWear(art, ring(35.9), '#8f8983', 0.8); rub(art, BACK, 45, 0.8, 2.4, '#8a8178', 0.6); },
  ] },
  leather: { body: [
    art => {
      hide(art); const thread = '#6b4a31';
      for (const a of SEAM_SIDES) seam(art, [[a, 37], [a, 52]], thread, 1, 0.5);
      seam(art, [[Math.PI + 0.2, 54.8], [TURN - 0.2, 54.8]], thread, 1, 0.4); for (const s of [1, -1]) seam(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.17, 39, 58), thread, 1, 0.35);
      for (const p of FLAP_POCKETS) for (const shape of p) { line(art, art.c, [...shape, shape[0]], 'rgba(10,4,2,.5)', 8); area(art, art.k, shape, 'rgba(255,255,255,.4)'); seam(art, [...shape, shape[0]], thread, 1, 0.3); }
      ribAndZip(art, '#2e1b14');
    },
    art => {
      // Rubbed places lose their dark top coat and show the tan underneath
      const tan = '#a8683a', c = art.c;
      clouds(art, ['#7d4526', '#8c5230', '#3a1c11'], 120, 4, 0.26);
      for (const a of SEAM_SIDES) edgeWear(art, [[a, 39], [a, 52]], tan, 0.7);
      edgeWear(art, [[Math.PI + 0.2, 54.8], [TURN - 0.2, 54.8]], tan, 0.7); rub(art, BACK, 53, 1.6, 4, '#8f532f', 0.6); rub(art, FRONT, 55, 2, 3, '#8f532f', 0.5);
      for (const s of [1, -1]) { edgeWear(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.08, 39, 58), '#c08350', 0.9); edgeWear(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.17, 39, 58), tan, 0.6); }
      for (const p of FLAP_POCKETS) for (const shape of p) { edgeWear(art, [...shape, shape[0]], '#c08350', 0.85); rub(art, (shape[0][0] + shape[1][0]) / 2, (shape[0][1] + shape[2][1]) / 2, 0.35, 1.8, '#9a5c34', 0.55); }
      crinkle(art, FRONT - 0.85, 45, 1.3, 13, 50, 0.7, '#bd8252', 0.55); crinkle(art, FRONT + 0.85, 45, 1.3, 13, 50, -0.7, '#bd8252', 0.55); crinkle(art, BACK, 45, 2.8, 13, 90, 0.35, '#bd8252', 0.5);
      c.globalAlpha = 1;
    },
    art => {
      clouds(art, ['#b3764a', '#5a2f1c', '#c48b5c'], 90, 3, 0.26); scuffs(art, 260, '#d3a273');
      for (const s of [1, -1]) edgeWear(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.08, 39, 58), '#e0b98c', 1);
      for (const p of FLAP_POCKETS) for (const shape of p) edgeWear(art, [...shape, shape[0]], '#dcb184', 1);
      crinkle(art, FRONT, 46, 4.5, 14, 90, 0.5, '#d9a878', 0.5); crinkle(art, BACK, 46, 2.8, 14, 70, 0.5, '#d9a878', 0.5); pilling(art, box(0, TURN, 37, BOMBER_HEM_Y + 0.4), 700);
    },
  ], arm: [
    art => { hide(art); seam(art, ring(54, 0.5), '#6b4a31', 1, 0.5); seam(art, [[Math.PI, 38], [Math.PI, 55]], '#6b4a31', 1, 0.4); armRib(art, '#2e1b14'); },
    art => { clouds(art, ['#7d4526', '#8c5230', '#3a1c11'], 60, 3.5, 0.28); rub(art, BACK, 45, 1.3, 4, '#a8683a', 0.8); rub(art, FRONT, 54, 3, 3, '#8f532f', 0.55); edgeWear(art, ring(54, 0.5), '#b3764a', 0.8); edgeWear(art, ring(38.4), '#b3764a', 0.6); crinkle(art, FRONT, 45.2, 3.4, 7, 60, 0.5, '#c58b5a', 0.65); crinkle(art, 0, 41, 6, 5, 40, 0.3, '#bd8252', 0.45); },
    art => { rub(art, BACK, 45, 0.9, 2.6, '#d3a273', 0.85); scuffs(art, 90, '#d9a878'); crinkle(art, FRONT, 45.2, 4, 9, 50, 0.5, '#e0b98c', 0.55); pilling(art, box(0, TURN, 33.5, 38), 400); },
  ] },
  shearling: { body: [
    art => { hide(art); shearlingTrim(art); },
    art => { clouds(art, ['#7d4526', '#8c5230', '#3a1c11'], 110, 4, 0.26); rub(art, BACK, 53, 1.6, 4, '#8f532f', 0.6); rub(art, FRONT, 55, 2, 3, '#8f532f', 0.5); crinkle(art, FRONT, 46, 4.5, 13, 80, 0.5, '#bd8252', 0.5); crinkle(art, BACK, 46, 2.8, 13, 70, 0.4, '#bd8252', 0.45); shearlingTrim(art); },
    art => { clouds(art, ['#b3764a', '#5a2f1c', '#c48b5c'], 90, 3, 0.26); scuffs(art, 260, '#d3a273'); shearlingTrim(art); for (const s of [1, -1]) edgeWear(art, alongEdge(art.shut ? zippedEdge : bomberGap, s, 0.09, 40, 58), '#e0b98c', 0.8); },
  ], arm: [
    art => { hide(art); shearlingCuff(art); },
    art => { clouds(art, ['#7d4526', '#8c5230', '#3a1c11'], 60, 3.5, 0.28); rub(art, BACK, 45, 1.3, 4, '#a8683a', 0.7); crinkle(art, FRONT, 45.2, 3.4, 7, 60, 0.5, '#c58b5a', 0.55); shearlingCuff(art); },
    art => { rub(art, BACK, 45, 0.9, 2.6, '#d3a273', 0.8); scuffs(art, 90, '#d9a878'); shearlingCuff(art); },
  ] },
  quilted: { body: [
    art => {
      fillWeave(art, 'nylon', REF.quilted); clouds(art, ['#646b4c', '#474d34'], 40, 5, 0.14); quilt(art, QUILT.count, QUILT.tall);
      for (const a of SEAM_SIDES) seam(art, [[a, 35], [a, 53]], '#434930', 1, 0.3);
      for (const s of [1, -1]) line(art, art.c, alongEdge(quiltedGap(art.shut, art.material === 'undone'), s, 0.02, 35, 59), art.tint('#2f3424'), 14); line(art, art.c, ring(VEST_HEM_Y + 0.15), art.tint('#2f3424'), 13);
    },
    art => { clouds(art, ['#7d8162', '#6b6f52'], 80, 4, 0.18); for (const s of [1, -1]) edgeWear(art, alongEdge(quiltedGap(art.shut, art.material === 'undone'), s, 0.05, 36, 58), '#8f9272', 0.5); edgeWear(art, ring(VEST_HEM_Y + 0.3), '#8f9272', 0.6); },
  ], arm: [art => fillWeave(art, 'nylon', '#2f3424')] }, // the binding round each armhole
  suit: { body: [
    art => {
      suiting(art); const shade = 'rgba(8,8,14,.4)';
      area(art, art.c, box(Math.PI + 0.12, TURN - 0.12, 30, 60), 'rgba(12,12,20,.45)'); // the back is lining cloth, with a strap to pull it in
      const strap = box(BACK - 0.62, BACK + 0.62, 42, 43); line(art, art.c, [...strap, strap[0]], shade, 5); area(art, art.k, strap, 'rgba(255,255,255,.4)'); const clasp = box(BACK - 0.07, BACK + 0.07, 41.8, 43.2); line(art, art.c, [...clasp, clasp[0]], '#b9b4a6', 5);
      for (const a of [Math.PI + 0.12, TURN - 0.12]) seam(art, [[a, 34], [a, 53]], shade, 0, 0.08); seam(art, [[BACK, 34], [BACK, 58]], shade, 0, 0.08);
      for (const s of [1, -1]) {
        line(art, art.c, alongEdge(vestGap(art.shut), s, 0.012, 35, 59), shade, 4); line(art, art.c, [[FRONT + s * 0.66, 38], [FRONT + s * 0.6, 48]], 'rgba(8,8,14,.28)', 2);
        const welt = [[FRONT + s * 0.42, 41.2], [FRONT + s * 0.98, 41.9], [FRONT + s * 0.98, 42.7], [FRONT + s * 0.42, 42]]; line(art, art.c, [...welt, welt[0]], 'rgba(8,8,14,.36)', 3); area(art, art.k, welt, 'rgba(255,255,255,.4)');
      }
    },
  ], arm: [art => suiting(art)] },
  fishing: { body: [
    art => {
      const thread = '#c9b78d', dark = 'rgba(24,18,8,.5)', tape = art.tint('#6f5f40'); fillWeave(art, 'twill', REF.fishing); clouds(art, ['#b9a57a', '#96825a'], 40, 5, 0.12);
      for (const a of SEAM_SIDES) seam(art, [[a, 35], [a, 53]], thread, 1, 0.3); seam(art, ring(FISHING_HEM_Y + 0.7), thread, 1, 0.4); seam(art, [[Math.PI + 0.25, 54], [TURN - 0.25, 54]], thread, 2, 0.3);
      const back = box(BACK - 0.75, BACK + 0.75, 40, 49); patch(art, back, thread, dark); line(art, art.c, [[BACK - 0.7, 48.4], [BACK + 0.7, 48.4]], tape, 12); line(art, art.k, [[BACK - 0.7, 48.4], [BACK + 0.7, 48.4]], '#fff', 9, [3, 2.5]);
      for (const s of [1, -1]) {
        line(art, art.c, alongEdge(fishingGap(art.shut), s, 0.03, 35, 59), tape, 15); line(art, art.c, alongEdge(fishingGap(art.shut), s, 0.012, 35, 59), 'rgba(255,255,255,.4)', 5, [3, 2.5]);
        for (const [a0, a1, low, top] of FISHING_POCKETS) {
          const a = FRONT + s * a0, b = FRONT + s * a1, pad = s * 0.015; patch(art, box(a, b, low, top), thread, dark); patch(art, box(a - pad, b + pad, top - 1.2, top + 0.35), thread, dark);
          line(art, art.c, [[(a + b) / 2, top - 1.15], [(a + b) / 2, top - 0.75]], tape, 12);
        }
      }
      const fleece = box(FRONT - 1.02, FRONT - 0.74, 52.6, 54.2); area(art, art.c, fleece, '#efe6d2'); line(art, art.c, [...fleece, fleece[0]], dark, 3); // somewhere to stick spare flies
    },
    art => { clouds(art, ['#c3b189', '#8c7850'], 70, 4, 0.2); edgeWear(art, ring(FISHING_HEM_Y + 0.15), '#d6c69f', 0.8); for (const s of [1, -1]) for (const [a0, a1, , top] of FISHING_POCKETS) edgeWear(art, box(FRONT + s * a0, FRONT + s * a1, top - 1.2, top + 0.35), '#d6c69f', 0.7); },
  ], arm: [art => { fillWeave(art, 'twill', REF.fishing); art.c.fillStyle = 'rgba(30,20,5,.4)'; art.c.fillRect(0, 0, art.size.w, art.size.h); }] },
  blazer: { body: [
    art => {
      suiting(art); const shade = 'rgba(8,8,14,.45)';
      for (const a of SEAM_SIDES) seam(art, [[a, 30], [a, 52]], shade, 1, 0.08);
      seam(art, [[BACK, 30], [BACK, 58]], shade, 1, 0.08); for (const s of [1, -1]) { line(art, art.c, [[BACK + s * 0.62, 30], [BACK + s * 0.62, 36.5]], shade, 6); line(art, art.c, [[FRONT + s * 0.72, 39.5], [FRONT + s * 0.7, 48]], 'rgba(8,8,14,.28)', 2); } // two back vents, and a dart down each front
      for (const s of [1, -1]) { const flap = [[FRONT + s * 0.62, 38.2], [FRONT + s * 1.22, 38.7], [FRONT + s * 1.22, 36.7], [FRONT + s * 0.62, 36.2]]; line(art, art.c, [flap[1], flap[2], flap[3], flap[0]], 'rgba(8,8,14,.32)', 5); line(art, art.c, [flap[0], flap[1]], 'rgba(8,8,14,.4)', 2.5); area(art, art.k, flap, 'rgba(255,255,255,.45)'); }
      const welt = [[FRONT - 1.02, 50.7], [FRONT - 0.72, 50.3], [FRONT - 0.72, 49.4], [FRONT - 1.02, 49.8]]; line(art, art.c, [...welt, welt[0]], 'rgba(8,8,14,.34)', 3); area(art, art.k, welt, 'rgba(255,255,255,.4)');
    },
  ], arm: [
    art => { suiting(art); seam(art, [[Math.PI, 33], [Math.PI, 55]], 'rgba(8,8,14,.45)', 1, 0.08); if (art.material !== 'wool') { const patchOn = Array.from({ length: 25 }, (_, i) => [BACK + 0.62 * Math.cos((i / 24) * TURN), 45 + 2.5 * Math.sin((i / 24) * TURN)]); area(art, art.c, patchOn, '#5b3a24'); line(art, art.c, patchOn, 'rgba(0,0,0,.4)', 5); } }, // elbow patches on tweed and corduroy
    art => { edgeWear(art, ring(36.2), '#b9b4ab', 0.08); },
  ] },
  overcoat: { body: [
    art => {
      melton(art); const thread = '#8a6338';
      for (const a of SEAM_SIDES) seam(art, [[a, 20], [a, 52]], thread, 1, 0.12);
      seam(art, [[BACK, 20], [BACK, 58]], thread, 1, 0.12); line(art, art.c, [[BACK + 0.02, 21], [BACK + 0.02, 33]], 'rgba(20,12,6,.5)', 5); // back vent
      for (const s of [1, -1]) {
        const a = FRONT + s * 0.95, b = FRONT + s * 1.45; // slanted flap pocket
        const flap = [[a, 37.6], [b, 38.2], [b, 36.2], [a, 35.6]]; line(art, art.c, [...flap, flap[0]], 'rgba(20,12,6,.35)', 6); area(art, art.k, flap, 'rgba(255,255,255,.4)');
      }
      const chest = [[1.0, 50.2], [0.66, 49.8], [0.66, 49], [1.0, 49.4]]; line(art, art.c, [...chest, chest[0]], 'rgba(20,12,6,.35)', 5); area(art, art.k, chest, 'rgba(255,255,255,.35)');
    },
    art => { for (const s of [1, -1]) edgeWear(art, alongEdge(coatGap, s, 0.02, 22, 58), '#c4a075', 0.3); edgeWear(art, ring(COAT_HEM_Y + 0.15), '#c4a075', 0.4); pilling(art, box(0, TURN, 34, 50), 500); },
  ], arm: [
    art => { melton(art); seam(art, [[Math.PI, 33], [Math.PI, 55]], '#8a6338', 1, 0.12); },
    art => { rub(art, BACK, 45, 1, 2.6, '#bd976b', 0.35); edgeWear(art, ring(36), '#c4a075', 0.5); pilling(art, box(0, TURN, 35, 46), 260); },
  ] },
};
// The chore coat is drawn in blue, so its fades have to take on the hue of whichever color it is dyed
ART.chore = { body: ART.chore.body.map((stage, i) => i ? fadedIn(REF.chore, stage) : stage), arm: ART.chore.arm.map((stage, i) => i ? fadedIn(REF.chore, stage) : stage) };
