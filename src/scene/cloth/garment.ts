// Garments with live wrinkles.
import { lerp } from '../../shared/math.ts';
import { S } from '../../wardrobe/state.ts';
import { type ClothJob, clothWorker, type FromCloth, hemArch, shoePush, type ToCloth, type Trim } from './solver.ts';
import { root } from '../stage.ts';
import { type Mat } from '../shapes.ts';

export type Geo = InstanceType<typeof THREE.BufferGeometry>;
export type AnyMesh = InstanceType<typeof THREE.Mesh>;
const FULL_PASSES = 5, LIGHT_PASSES = 3;
interface PieceLook { cloth: Mat; lining?: Mat; trim?: Mat }
export interface Piece { smooth: Geo; job: ClothJob; trimLook?: { index: number[]; uv: number[] } }
const solverUrl = (() => {
  try { return URL.createObjectURL(new Blob([`const shoePush=${shoePush.toString()};const hemArch=${hemArch.toString()};const run=(${clothWorker.toString()})((m,move)=>postMessage(m,move));onmessage=e=>run(e.data);`], { type: 'text/javascript' })); } catch { return ''; }
})();
/** One garment: its meshes, plus a background worker that wrinkles them. Without worker support it runs on the page itself. */
export const makeGarment = (looks: PieceLook[]) => {
  const add = (m: Mat) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = false; root.add(o); return o; };
  const meshes = looks.map(l => ({ cloth: add(l.cloth), lining: l.lining && add(l.lining), trim: l.trim && add(l.trim) }));
  let post: ((m: ToCloth, move?: ArrayBuffer[]) => void) | null = null, local = false;
  let version = 0, shownVersion = -1, pieces: Piece[] = [], busy = false, waited = 0, shown = false, spare: Float32Array[] = [], passes = FULL_PASSES, cost = 0, frames = 0;
  const receive = (m: FromCloth) => {
    busy = false;
    if (m.version !== version) return;
    cost = lerp(cost, m.ms, 0.06); frames++;
    pieces.forEach((piece, i) => {
      const data = m.out[i], mesh = meshes[i], n = piece.job.guide.length, extra = (data.length - n * 3) / 2;
      if (shownVersion !== version) {
        const g = new THREE.BufferGeometry();
        ['position', 'normal', 'color'].forEach((k, j) => g.setAttribute(k, new THREE.BufferAttribute(data.slice(n * j, n * (j + 1)), 3)));
        g.setAttribute('uv', piece.smooth.getAttribute('uv')); g.setIndex(piece.smooth.index);
        mesh.cloth.geometry.dispose(); mesh.cloth.geometry = g; if (mesh.lining) mesh.lining.geometry = g;
        if (mesh.trim && piece.trimLook) {
          const t = new THREE.BufferGeometry(), at = n * 3;
          t.setAttribute('position', new THREE.BufferAttribute(data.slice(at, at + extra), 3)); t.setAttribute('normal', new THREE.BufferAttribute(data.slice(at + extra), 3));
          t.setAttribute('uv', new THREE.Float32BufferAttribute(piece.trimLook.uv, 2)); t.setIndex(piece.trimLook.index);
          mesh.trim.geometry.dispose(); mesh.trim.geometry = t;
        }
      } else {
        const copy = (g: Geo, names: string[], from: number, size: number) => names.forEach((k, j) => { const a = g.getAttribute(k) as InstanceType<typeof THREE.BufferAttribute>; (a.array as Float32Array).set(data.subarray(from + size * j, from + size * (j + 1))); a.needsUpdate = true; });
        copy(mesh.cloth.geometry, ['position', 'normal', 'color'], 0, n);
        if (mesh.trim && piece.trimLook) copy(mesh.trim.geometry, ['position', 'normal'], n * 3, extra);
      }
    });
    shownVersion = version; spare = m.out; reveal();
  };
  const reveal = () => meshes.forEach((m, i) => {
    const on = shown && shownVersion >= 0 && i < pieces.length;
    m.cloth.visible = on; if (m.lining) m.lining.visible = on && !S.dark; if (m.trim) m.trim.visible = on && !!pieces[i]?.trimLook;
  });
  const connect = () => {
    if (solverUrl) try {
      const w = new Worker(solverUrl);
      w.onmessage = e => receive(e.data as FromCloth);
      w.onerror = () => { w.terminate(); connectLocal(); };
      post = (m, move = []) => w.postMessage(m, move); return;
    } catch { /* fall through to running here */ }
    connectLocal();
  };
  const connectLocal = () => { local = true; busy = false; const run = clothWorker(receive); post = m => run(m); if (pieces.length) post({ type: 'load', version, jobs: pieces.map(p => p.job) }); };
  return {
    load(next: Piece[]) { pieces = next; version++; frames = 0; if (!post) connect(); post!({ type: 'load', version, jobs: pieces.map(p => p.job) }); },
    materials: looks.flatMap(l => [l.cloth, l.lining, l.trim]).filter((m): m is Mat => !!m),
    show(on: boolean) { shown = on; reveal(); },
    refresh() { reveal(); },
    step(bones: Float32Array, dt: number) {
      waited += dt;
      if (!shown || busy || !post || !pieces.length) return;
      busy = true;
      const dtAll = waited, back = spare; waited = 0; spare = [];
      post({ type: 'step', version, bones, dt: dtAll, passes: S.live && !S.dark ? passes : 0, plain: S.dark, spare: back }, local ? [] : back.map(s => s.buffer as ArrayBuffer));
    },
    /** Slow device: try a rougher solve first. Returns true when even that is too slow. */
    tooSlow() {
      const SETTLE_FRAMES = 90, LIMIT_MS = local ? 9 : 15;
      if (!shown || !S.live || S.dark || frames < SETTLE_FRAMES || cost < LIMIT_MS) return false;
      frames = 0; cost = 0;
      if (passes > LIGHT_PASSES) { passes = LIGHT_PASSES; return false; }
      return true;
    },
    /** Its shape has come back from the worker, or it isn't worn. */
    get ready() { return !shown || !pieces.length || shownVersion === version; },
    get ms() { return shown ? cost : 0; },
  };
};
/** Packs a garment's smooth shape and its set-in folds for the solver. */
interface Feel { stiff: number; shade?: number; limit: (x: number, y: number, z: number) => { reach: number; inward: number; outward?: number } }
export const makePiece = (smoothG: Geo, setG: Geo, rows: number, cols: number, closed: boolean, feel: Feel, trim?: { trim: Trim; look: { index: number[]; uv: number[] } }): Piece => {
  const arr = (g: Geo, k: string) => (g.getAttribute(k) as InstanceType<typeof THREE.BufferAttribute>).array as Float32Array;
  const guide = arr(smoothG, 'position'), set = arr(setG, 'position'), points = guide.length / 3, F = () => new Float32Array(points);
  const reach = F(), inward = F(), outward = F();
  for (let i = 0; i < points; i++) {
    const l = feel.limit(guide[i * 3], guide[i * 3 + 1], guide[i * 3 + 2]);
    reach[i] = l.reach; inward[i] = l.inward; outward[i] = l.outward ?? 9;
  }
  setG.dispose();
  const FAR_LINK_BOOST = 1.6; // folding links are solved every other pass, so each push counts for more
  return { smooth: smoothG, trimLook: trim?.look, job: {
    rows, cols, closed, tris: Uint32Array.from((smoothG.userData.solved as Uint32Array | undefined) ?? smoothG.index!.array), guide, guideN: arr(smoothG, 'normal'), memory: set.map((v, i) => v - guide[i]),
    boneOf: Uint8Array.from(arr(smoothG, 'skinIndex')), weightOf: arr(smoothG, 'skinWeight'), reach, inward, outward,
    fold: feel.stiff * FAR_LINK_BOOST, recall: 0.8 + feel.stiff * 6, shade: feel.shade ?? 0.5, trim: trim?.trim ?? null,
  } };
};
