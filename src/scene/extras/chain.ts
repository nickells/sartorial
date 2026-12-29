// Chain.
import { lerp, smooth } from '../../shared/math.ts';
import { SPINE_Y } from '../../shared/body.ts';
import { type ChainId } from '../../wardrobe/types.ts';
import { B, V } from '../stage.ts';
import { mat } from '../shapes.ts';
import { FRONT, TURN } from '../art/brushes.ts';
import { type Size } from '../tops/shapes.ts';
import { COLLAR_STEPS, type CollarPlan, collarPoint, restOn } from '../tops/collars.ts';

export const LINKS = 104, PEARLS = 72, BEAD = 0.15, metal = new THREE.MeshStandardMaterial({ color: '#c3c7ce', roughness: 0.25, metalness: 0.5 }), pearlMat = mat('#f1ebe0', 0.22);
export const necklaces = { links: new THREE.InstancedMesh(new THREE.TorusGeometry(BEAD, 0.045, 8, 18).scale(1.35, 1, 1), metal, LINKS), pearls: new THREE.InstancedMesh(new THREE.SphereGeometry(BEAD, 16, 12), pearlMat, PEARLS) };
for (const m of Object.values(necklaces)) { m.castShadow = true; m.frustumCulled = false; B.spine.add(m); }
/** A layer's shape and its front edge, as an angle from the middle at each height. */
export interface Front { size: Size; gap: (y: number) => number }
export const layChain = (id: Exclude<ChainId, 'none'>, size: Size, collar: CollarPlan | null, layers: Front[], overKnit: boolean) => {
  // Over a buttoned shirt it hangs in a narrow curve too, from under the collar's points.
  const HALF_ARC = 0.56, ROUND = 2.3;
  /** Links that something worn on top covers: those behind his neck, or past that layer's front edge. */
  const TUCKED = -0.04, SHOWING = 0.8, edgeAt = ({ size: over, gap }: Front, y: number) => Math.sin(gap(y)) * over(y).rx, pastEdge = (x: number, y: number) => Math.max(-9, ...layers.map(l => Math.abs(x) - edgeAt(l, y))), buried = (p: { x: number; y: number; z: number }) => layers.length > 0 && (p.z < 0 || pastEdge(p.x, p.y + SPINE_Y) > TUCKED);
  const TOP = overKnit ? 58.4 : 59.3; // over a sweater it lies round the foot of the neckband, not on top of it
  const mesh = necklaces[id], count = mesh.count, SAMPLES = 240, PAST_COLLAR = 1.3, SHORTEST = 2.6, OFF_SHIRT = 0.16; let drop = (id === 'links' ? 4.4 : SHORTEST) + (collar ? PAST_COLLAR : 0);
  while (drop > SHORTEST && pastEdge(0, 59.3 - drop) > -SHOWING) drop -= 0.1; // where the opening is too narrow to show the bottom of it, it sits higher
  /** Links covered by the folded-over part of the shirt's collar are left out. */
  const covered = (p: { x: number; y: number; z: number }) => { if (!collar) return false; const u = (((Math.atan2(p.z, p.x) - FRONT - collar.gap) % TURN) + TURN) % TURN / (TURN - 2 * collar.gap); return u <= 1 && p.y + SPINE_Y > collarPoint(collar, COLLAR_STEPS, u).y - 0.05; };
  const at = (a: number) => { const start = { x: Math.cos(a) * 3, y: TOP - (drop - 59.3 + TOP) * (collar ? Math.max(0, 1 - (Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) / HALF_ARC) ** ROUND) : smooth(-0.6, 1, Math.sin(a)) ** 1.6), z: Math.sin(a) * 2.8 }; if (overKnit) { // seen from above it is an oval as wide as the neckband, and each link drops until it lands on the knit
    const foot = size(TOP); let low = TOP - (drop - 59.3 + TOP), high = TOP; start.x = Math.cos(a) * foot.rx; start.z = Math.sin(a) * (Math.sin(a) > 0 ? size(low).rz : foot.rz);
    for (let i = 0; i < 20; i++) { const y = (low + high) / 2, { rx, rz } = size(y); if (Math.hypot(start.x / rx, start.z / rz) > 1) high = y; else low = y; } start.y = Math.sin(a) > 0 ? Math.min(low, TOP - (drop - 59.3 + TOP) * Math.sin(a) ** 2.4) : TOP;
  } const q = restOn(size, start, overKnit ? OFF_SHIRT : lerp(OFF_SHIRT, -OFF_SHIRT, smooth(-0.25, 0, pastEdge(start.x, start.y)))) /* sinks out of sight as it passes under an edge */; return V(q.x, q.y - SPINE_Y, q.z); };
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: SAMPLES }, (_, i) => at((i / SAMPLES) * TURN)), true), m4 = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const p = curve.getPointAt(i / count), x = curve.getTangentAt(i / count), out = V(p.x, 0.6, p.z).normalize(), y = out.clone().cross(x).normalize(), z = x.clone().cross(y), tip = i % 2 ? 0.95 : -0.35; // links lie alternately flat and on edge
    mesh.setMatrixAt(i, m4.makeBasis(x, y.clone().multiplyScalar(Math.cos(tip)).addScaledVector(z, Math.sin(tip)), z.clone().multiplyScalar(Math.cos(tip)).addScaledVector(y, -Math.sin(tip))).setPosition(p).scale(V(1, 1, 1).multiplyScalar(covered(p) || buried(p) ? 0 : 1)));
  }
  mesh.instanceMatrix.needsUpdate = true;
};
