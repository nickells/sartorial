// Behind him in the PS2 version, and the order its layers are sorted in.
import { PS2 } from '../../shared/version.ts';
import { lerp } from '../../shared/math.ts';
import { PS2_WRITE } from './chip.ts';
import { camera, canvas, floor, renderer, root } from '../stage.ts';
import { type Mat } from '../shapes.ts';
import { hairMat } from '../figure/body.ts';
import { dice, TURN } from '../art/brushes.ts';
import { SCARF_NUDGE } from '../tops/shapes.ts';
import { fringeMat, tieSheet, tops } from '../tops/tops.ts';
import { collarButtons, collarSheets } from '../tops/collars.ts';
import { cordMat } from '../extras/hood.ts';
import { bagSheets, strapMat } from '../extras/bags.ts';
import { metal, pearlMat } from '../extras/chain.ts';
import { watchMats } from '../extras/watches.ts';
import { calm, time } from '../motion.ts';

/** Behind him in the PS2 version: a field of light towers and a few drifting glass cubes, then a soft glow over the finished picture. */
const ps2Stage = () => {
  const glow = (opacity: number) => ({ transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }), SEED = 2000, rnd = dice(SEED), between = (a: number, b: number) => lerp(a, b, rnd());
  // Everything hangs off the floor, which the silhouette view already knows to leave out of his outline
  const screen = (body: string, uniforms: Record<string, { value: unknown }>, more: object) => {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 at; uniform sampler2D map; void main() { ${body} ${PS2_WRITE} }`, ...more }));
    quad.frustumCulled = false; return quad;
  };
  const sky = screen('float far = length((at - vec2(0.5, 0.38)) * vec2(1.35, 1.7)); gl_FragColor = vec4(mix(vec3(0.06, 0.16, 0.42), vec3(0.008, 0.016, 0.05), smoothstep(0.0, 1.0, far)), 1.0);', {}, {});
  sky.renderOrder = -1; floor.add(sky);
  root.traverse(o => { o.receiveShadow = false; }); // shadows only ever fell on the ground
  const TOWERS = 90, towerMat = new THREE.MeshBasicMaterial({ ...glow(0.3), vertexColors: true });
  for (let i = 0; i < TOWERS; i++) {
    const tall = 10 + 75 * rnd() ** 2.5, wide = between(4, 8), g = new THREE.BoxGeometry(wide, tall, wide), at = g.getAttribute('position'), low = new THREE.Color('#020617'), high = new THREE.Color('#3f86ff').multiplyScalar(between(0.3, 1));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: at.count }, (_, k) => (at.getY(k) > 0 ? high : low).toArray()).flat(), 3));
    const tower = new THREE.Mesh(g, towerMat); tower.position.set(between(-170, 170), tall / 2 - 14, between(-330, -70)); floor.add(tower);
  }
  const CUBES = 9, cube = new THREE.BoxGeometry(1, 1, 1), edges = new THREE.EdgesGeometry(cube), glass = new THREE.MeshBasicMaterial({ ...glow(0.13), color: '#7fb8ff' }), line = new THREE.LineBasicMaterial({ ...glow(0.6), color: '#a9d6ff' });
  const cubes = Array.from({ length: CUBES }, (_, i) => {
    const o = new THREE.Mesh(cube, glass), y = between(14, 78); o.add(new THREE.LineSegments(edges, line)); o.scale.setScalar(between(4, 9));
    o.position.set((i % 2 ? 1 : -1) * between(24, 62), y, between(-90, -30)); o.rotation.set(rnd() * TURN, rnd() * TURN, 0); floor.add(o); return { o, y, speed: between(0.12, 0.35) };
  });
  // The glow of the time: shrink the finished picture, then stretch its bright parts back over the top
  const GLOW_SHRINK = 8, small = document.createElement('canvas'), g = small.getContext('2d')!; let shrunkTo = new THREE.CanvasTexture(small);
  const map = { value: shrunkTo }, over = new THREE.Scene(); over.add(screen('gl_FragColor = vec4(max(texture2D(map, at).rgb - 0.42, 0.0) * 0.55, 0.0);', { map }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
  return {
    drift: (dt: number) => { if (!calm.matches) for (const { o, y, speed } of cubes) { o.rotation.x += dt * speed; o.rotation.y += dt * speed * 1.3; o.position.y = y + 2 * Math.sin(time * speed * 2); } },
    shine: () => {
      const w = Math.ceil(canvas.width / GLOW_SHRINK), h = Math.ceil(canvas.height / GLOW_SHRINK);
      if (small.width !== w || small.height !== h) { small.width = w; small.height = h; g.globalCompositeOperation = 'copy'; shrunkTo.dispose(); shrunkTo = map.value = new THREE.CanvasTexture(small); shrunkTo.generateMipmaps = false; shrunkTo.minFilter = THREE.LinearFilter; }
      g.drawImage(canvas, 0, 0, w, h); shrunkTo.needsUpdate = true;
      renderer.autoClear = false; renderer.render(over, camera); renderer.autoClear = true;
    },
  };
};
export const ps2 = PS2 ? ps2Stage() : null;
if (PS2) {
  // How far forward each layer is sorted, in inches, from the skin out. Collars sit well above their own garment, a coat's above a jacket's, and hoods above them all.
  const JACKET = 0.55, JACKET_COLLAR = 0.9, COAT = 0.7, COAT_COLLAR = 1.2, HOOD = 1.6;
  const garments = { tank: 0.05, tee: 0.05, oxford: 0.1, turtleneck: 0.1, crewneck: 0.2, fisherman: 0.2, hoodie: 0.2, suit: 0.25, cardigan: 0.3, quilted: 0.35, fishing: 0.35, scarf: SCARF_NUDGE, blazer: JACKET, trucker: JACKET, chore: JACKET, barn: JACKET, field: JACKET, bomber: JACKET, leather: JACKET, shearling: JACKET, shell: JACKET, fleece: JACKET, puffer: JACKET, rain: JACKET, overcoat: COAT, duster: COAT, parka: COAT, mackinaw: COAT };
  const collars = { turtleneck: 0.2, crewneck: 0.8, fisherman: 0.8, oxford: 0.6, blazer: JACKET_COLLAR, trucker: JACKET_COLLAR, chore: JACKET_COLLAR, barn: JACKET_COLLAR, field: JACKET_COLLAR, bomber: JACKET_COLLAR, leather: JACKET_COLLAR, shearling: JACKET_COLLAR, shell: JACKET_COLLAR, fleece: JACKET_COLLAR, puffer: JACKET_COLLAR, overcoat: COAT_COLLAR, duster: COAT_COLLAR, mackinaw: COAT_COLLAR, hoodie: HOOD, rain: HOOD, parka: HOOD };
  const LAYERS: [number, Mat[]][] = [
    ...Object.entries(garments).map(([id, by]): [number, Mat[]] => [by, tops[id as keyof typeof tops].cloth.materials]),
    ...Object.entries(collars).map(([id, by]): [number, Mat[]] => [by, [collarSheets[id as keyof typeof collarSheets].mat]]),
    [0.08, [metal, pearlMat, ...watchMats]], [0.15, [hairMat]], [0.22, [cordMat]], [0.3, [tieSheet.mat]], [SCARF_NUDGE, [fringeMat]], [0.75, collarButtons.map(b => b.material as Mat)],
    [0.85, [strapMat, ...Object.values(bagSheets).map(b => b.mat)]], // over every garment, under jacket collars
  ];
  for (const [by, mats] of LAYERS) for (const m of mats) { m.defines = { ...m.defines, NUDGE: by.toFixed(2), ...(by === HOOD ? { WRAPS: '0.75' } : {}) }; /* a hood also lies inside the collar: on the far side of the neck it goes between the scarf and the jacket's collar */ m.needsUpdate = true; }
}
