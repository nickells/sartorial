// Camera framing and the silhouette view.
import { PS2 } from '../shared/version.ts';
import { waits } from '../shared/handoff.ts';
import { rgb } from '../shared/color.ts';
import { type TabId } from '../wardrobe/types.ts';
import { S } from '../wardrobe/state.ts';
import { PS2_WRITE } from './ps2/chip.ts';
import { camera, floor, renderer, root, scene } from './stage.ts';
import { type Mat, solid } from './shapes.ts';
import { ghostMat } from './pants/fades.ts';
import { ghosts } from './pants/pants.ts';
import { hatGroups } from './extras/hats.ts';
import { briefcase, heldBag, tote, umbrella } from './extras/bags.ts';
import { glasses } from './extras/glasses.ts';
import { watches } from './extras/watches.ts';
import { garments } from './cloth/simulate.ts';

/** Camera framing in inches: [camera height, height it looks at, height in view, width in view]. The row on the weather page is seen from lower down, always at one scale, with space for an umbrella. weather.template goes by the same numbers. */
const FRAMES: Record<TabId | 'all' | 'allWithHat' | 'allWithUmbrella' | 'row', number[]> = { row: [24, 42, 92, 62], all: [44, 35, 86, 46], allWithHat: [44, 36.5, 91, 46], allWithUmbrella: [44, 39, 97, 46], hat: [66, 64, 19, 19], tee: [52, 47, 32, 26], shirt: [52, 47, 32, 26], mid: [52, 47, 32, 26], vest: [52, 47, 32, 26], outer: [50, 45, 36, 28], coat: [44, 38, 56, 34], scarf: [54, 50, 26, 22], pants: [30, 22, 52, 26], shoe: [16, 5.5, 17, 20], bag: [44, 40, 48, 40], glasses: [66.5, 65.5, 14, 14], chain: [56, 55, 18, 20], watch: [39, 36, 18, 25] };
export let frame = FRAMES[waits ? 'row' : 'all'], frameGoal = frame;
export const moveFrame = (to: number[]) => { frame = to; };
export const setFrame = () => { frameGoal = FRAMES[waits ? 'row' : S.close && !(S.tab === 'bag' && (heldBag() || S.bag === 'umbrella')) ? S.tab : S.bag === 'umbrella' ? 'allWithUmbrella' : S.hat === 'none' ? 'all' : 'allWithHat']; };
// Silhouette view paints every solid material one flat colour.
root.traverse(o => { const m = o as InstanceType<typeof THREE.Mesh>; if (m.isMesh && m.material !== ghostMat) solid.set(m, m.material as Mat); });
const SILHOUETTE = PS2 ? '#a4d4fc' : '#1c0710', flat = new THREE.MeshBasicMaterial({ color: SILHOUETTE, side: THREE.DoubleSide });
// The outline is rounded off by drawing him as a flat mask, blurring it, and cutting it sharp again at half strength. Small nicks fill in and long edges stay put.
// Thin things such as brims, glasses and bag handles would be lost in the blur, so they are drawn again on top.
const GHOST_LAYER = 1, FINE_LAYER = 2;
camera.layers.enable(GHOST_LAYER); ghosts.forEach(g => g.layers.set(GHOST_LAYER));
for (const g of [...Object.values(hatGroups), ...Object.values(glasses), ...Object.values(watches), tote, briefcase, umbrella]) g.traverse(o => o.layers.enable(FINE_LAYER));
export const drawSilhouette = (() => {
  const BLUR_INCHES = 0.27, BLUR_PIXELS = 4; // how far the blur reaches, and how many mask pixels cover that distance
  const target = (samples: number) => new THREE.WebGLRenderTarget(1, 1, { samples, depthBuffer: samples > 0 }), mask = target(4), half = target(0), soft = target(0);
  const pass = (body: string, uniforms: Record<string, { value: unknown }>, transparent = false) => {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, transparent, depthTest: false, depthWrite: false, extensions: { derivatives: true },
      vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 at; uniform sampler2D map; ${body}` }));
    quad.frustumCulled = false; const holder = new THREE.Scene(); holder.add(quad); return holder;
  };
  const stepBy = { value: new THREE.Vector2() }, from = { value: mask.texture };
  const blur = pass(`uniform vec2 stepBy; void main() { float sum = 0.0, all = 0.0; for (int i = -10; i <= 10; i++) { float w = exp(-float(i * i) / ${(2 * BLUR_PIXELS * BLUR_PIXELS).toFixed(1)}); sum += w * texture2D(map, at + stepBy * float(i)).a; all += w; } gl_FragColor = vec4(sum / all); }`, { map: from, stepBy });
  const cut = pass(`void main() { float v = texture2D(map, at).a; gl_FragColor = vec4(${rgb(SILHOUETTE).map(v => (v / 255).toFixed(4)).join(', ')}, ${PS2 ? 'step(0.5, v)' : 'clamp((v - 0.5) / max(fwidth(v), 0.0001) + 0.5, 0.0, 1.0)'}); ${PS2 ? PS2_WRITE : ''} }`, { map: { value: soft.texture } }, true);
  const size = new THREE.Vector2();
  return () => {
    renderer.getDrawingBufferSize(size);
    const pixelsPerInch = size.y / (2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)), scale = Math.min(1, BLUR_PIXELS / (BLUR_INCHES * pixelsPerInch)), w = Math.max(1, Math.round(size.x * scale)), h = Math.max(1, Math.round(size.y * scale));
    for (const t of [mask, half, soft]) t.setSize(w, h);
    // The floor first. He is left out, but still casts his shadow on it.
    camera.layers.set(0); flat.colorWrite = flat.depthWrite = false; renderer.render(scene, camera);
    flat.colorWrite = flat.depthWrite = true; renderer.shadowMap.autoUpdate = floor.visible = false;
    renderer.setRenderTarget(mask); renderer.render(scene, camera);
    from.value = mask.texture; stepBy.value.set(1 / w, 0); renderer.setRenderTarget(half); renderer.render(blur, camera);
    from.value = half.texture; stepBy.value.set(0, 1 / h); renderer.setRenderTarget(soft); renderer.render(blur, camera);
    renderer.setRenderTarget(null); renderer.autoClear = false; renderer.render(cut, camera);
    camera.layers.set(GHOST_LAYER); camera.layers.enable(FINE_LAYER); renderer.render(scene, camera);
    camera.layers.set(0); camera.layers.enable(GHOST_LAYER); renderer.autoClear = renderer.shadowMap.autoUpdate = floor.visible = true;
  };
})();
export const applyLook = () => {
  setFrame();
  for (const [m, original] of solid) m.material = S.dark ? flat : original;
  garments.forEach(g => g.refresh()); // linings are hidden in silhouette
  ghostMat.color.set(S.dark ? '#ff3b57' : '#ffffff'); ghostMat.opacity = S.dark ? 0.5 : 0.34;
};
