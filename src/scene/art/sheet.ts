// A painted garment sheet, and how it ages.
import { DETAIL } from '../../shared/version.ts';
import { clamp, lerp } from '../../shared/math.ts';
import { fadeFrom, rgb, shiftFrom } from '../../shared/color.ts';
import { renderer } from '../stage.ts';
import { mat } from '../shapes.ts';
import { board, copyOnto, dice, emptied, FRONT, keptBoard, type SheetSize, type Stage, TURN } from './brushes.ts';

/** A garment sheet with up to three stages, new, worn and beaten up. The wear slider fades between them. */
/** Sheets on clothes he has on now. While the next outfit is being painted, these wait to show it until everything is ready. */
let showing = new Set<unknown>();
export const setShowing = (to: typeof showing) => { showing = to; };
/** Every sheet that has paint on it, apart from leather, which is slow to paint and small enough to keep. */
const holding = new Set<{ release: () => void }>();
/** Frees the sheets he isn't wearing. They are painted again the next time they are worn. */
export const releaseUnworn = (worn: { release: () => void }[]) => { for (const sheet of holding) if (!worn.includes(sheet)) sheet.release(); };
export const paintedSheet = (size: SheetSize, stages: Stage[], relief: number, rough: number, wornRough = rough, sideFront = false, ref = '#808080', shiftWhole = false) => {
  const color = keptBoard(size.w, size.h), bump = keptBoard(size.w, size.h), m = mat('#ffffff', rough); m.vertexColors = true;
  if (sideFront) m.side = THREE.FrontSide;
  const [colorMap, reliefMap] = [color, bump].map(c => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; }); colorMap.encoding = THREE.sRGBEncoding;
  m.map = colorMap; m.bumpMap = reliefMap; m.bumpScale = relief;
  const SEED = 7; let layers: HTMLCanvasElement[][] = [], rnd = dice(SEED), shownWear = -1, look = { color: ref, material: '', shut: false }, finish = [rough, wornRough];
  /** Paints the next stage that is still missing. Returns false once all are done. */
  const paintNext = () => {
    const stage = stages[layers.length]; if (!stage) return false;
    if (!shiftWhole) holding.add(sheet); const before = layers[layers.length - 1], pair = [0, 1].map(i => { const c = board(size.w, size.h); if (before) c.getContext('2d')!.drawImage(before[i], 0, 0); return c; });
    stage({ size, c: pair[0].getContext('2d')!, k: pair[1].getContext('2d')!, rnd, material: look.material, shut: look.shut, tint: shiftWhole ? c => c : shiftFrom(ref, look.color) }); layers.push(pair);
    if (DETAIL.shrink > 1 && layers.length === stages.length) layers = layers.map(l => l.map(c => { const kept = copyOnto(keptBoard(size.w, size.h), c); emptied(c); return kept; })); // each stage is painted over the one before, so they shrink once all are done
    return true;
  };
  let fresh = false;
  const aged = (wear: number) => shownWear === (stages.length === 1 ? 0 : wear);
  const age = (wear: number, ahead = false) => {
    if (stages.length === 1) wear = 0;
    if (wear === shownWear) { if (!ahead) reveal(wear); return; }
    shownWear = wear;
    while (paintNext());
    [color, bump].forEach((target, i) => {
      if (!target.width) { target.width = layers[0][i].width; target.height = layers[0][i].height; } // it was released
      const g = target.getContext('2d')!; g.globalAlpha = 1; g.drawImage(layers[0][i], 0, 0);
      const mix = [0, clamp(wear / 0.6), clamp((wear - 0.45) / 0.55)];
      for (let s = 1; s < layers.length; s++) if (mix[s] > 0) { g.globalAlpha = mix[s]; g.drawImage(layers[s][i], 0, 0); }
    });
    if (shiftWhole && look.color !== ref) {
      // Leather is slow to paint, so a new colour shifts the finished picture rather than painting it again.
      const g = color.getContext('2d')!, img = g.getImageData(0, 0, color.width, color.height), d = img.data, a = rgb(ref), b = rgb(look.color);
      // Grey parts, such as elastic, are not dyed with the leather and keep their own colour.
      const DYED = 20; for (let i = 0; i < d.length; i += 4) { const dye = Math.min(1, (d[i] - d[i + 2]) / DYED); if (dye > 0) for (let q = 0; q < 3; q++) d[i + q] += (b[q] - a[q]) * dye; }
      g.putImageData(img, 0, 0);
    }
    fresh = true; if (!ahead) reveal(wear); else if (!showing.has(m)) { reveal(wear); renderer.initTexture(colorMap); renderer.initTexture(reliefMap); } // not on screen, so it can go to the graphics card early
  };
  const reveal = (wear: number) => { if (!fresh) return; fresh = false; m.roughness = lerp(finish[0], finish[1], stages.length === 1 ? 0 : wear); colorMap.needsUpdate = reliefMap.needsUpdate = true; };
  /** Works on the next stage until a given time. Returns true once it is ready to paint. Only leather, which is slow, needs more than one go. */
  let partly = (_until: number) => true;
  const setLook = (next: string, material: string, rough2 = rough, worn2 = wornRough, shut = false) => {
    if (next === look.color && material === look.material && shut === look.shut) return;
    look = { color: next, material, shut }; finish = [rough2, worn2]; shownWear = -1;
    if (!shiftWhole) { layers = []; rnd = dice(SEED); }
  };
  const release = () => { holding.delete(sheet); layers.flat().forEach(emptied); layers = []; rnd = dice(SEED); shownWear = -1; fresh = false; [color, bump].forEach(emptied); colorMap.dispose(); reliefMap.dispose(); };
  const sheet = { mat: m, release, age, aged, paintNext, setLook, /** How many stages are painted. */ painted: () => layers.length, stages: stages.length, partly: (until: number) => partly(until), inParts: (work: (stage: number, until: number) => boolean) => { partly = until => work(layers.length, until); } };
  return sheet;
};
type Painted = ReturnType<typeof paintedSheet>;
export const ring = (y: number, wave = 0) => Array.from({ length: 33 }, (_, i) => [(i / 32) * TURN, y + wave * Math.sin((i / 32) * TURN)]);
export const box = (a0: number, a1: number, y0: number, y1: number) => [[a0, y0], [a1, y0], [a1, y1], [a0, y1]];
/** A curve that follows the open front edge of a garment, moved round the body by off. */
export const alongEdge = (gap: (y: number) => number, side: number, off: number, y0: number, y1: number) => Array.from({ length: 25 }, (_, i) => { const y = lerp(y0, y1, i / 24); return [FRONT + side * (gap(y) + off), y]; });
export const SEAM_SIDES = [0, Math.PI];
/** A stage of wear whose fades keep the hue of the cloth. */
export const fadedIn = (ref: string, stage: Stage): Stage => art => stage({ ...art, tint: fadeFrom(ref, art.tint(ref)) });
