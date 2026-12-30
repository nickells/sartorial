// Renderer, lights and skeleton.
import { DETAIL, PS2 } from '../shared/version.ts';
import { ANKLE_Y, ELBOW_Y, HIP_X, HIP_Y, KNEE_Y, NECK_Y, PELVIS_Y, SHOULDER_X, SHOULDER_Y, SPINE_Y, WRIST_Y } from '../shared/body.ts';
import { CAST } from '../shared/cast.ts';
import { $ } from '../page/controls.ts';

THREE.ColorManagement.legacyMode = false; // treat hex colours as sRGB
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export type Vec = ReturnType<typeof V>;
export const canvas = CAST?.renderer.domElement ?? $<HTMLCanvasElement>('view');
export const renderer = CAST?.renderer ?? new THREE.WebGLRenderer({ canvas, antialias: DETAIL.antialias, alpha: true });
export const MAX_PIXEL_RATIO = 2; // sharper than this only costs phone battery
renderer.setPixelRatio(Math.min(devicePixelRatio, MAX_PIXEL_RATIO));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

/** Everything of his. With others in the scene, it is only his part of it. */
export const scene = (CAST?.place ?? new THREE.Scene()) as InstanceType<typeof THREE.Scene>, world = CAST?.world ?? scene, camera = CAST?.camera ?? new THREE.PerspectiveCamera(20, 1, 10, 800);
export const ground = CAST ? CAST.ground : PS2 ? new THREE.HemisphereLight('#eef2ff', '#5a6cae', 0.62) : new THREE.HemisphereLight('#fff4f2', '#a86a80', 0.62); if (!CAST) scene.add(ground);
export const key = CAST?.key ?? new THREE.DirectionalLight('#fff3e2', PS2 ? 0.76 : 0.98);
if (!CAST) {
key.position.set(-50, 110, 90); key.target.position.set(0, 30, 0); key.castShadow = true;
key.shadow.mapSize.setScalar(DETAIL.shadow); key.shadow.normalBias = 0.25; key.shadow.radius = 5;
Object.assign(key.shadow.camera, { left: -45, right: 45, top: 50, bottom: -50, near: 20, far: 260 });
}
export const rim = CAST ? CAST.rim : PS2 ? new THREE.DirectionalLight('#6fb4ff', 0.7) : new THREE.DirectionalLight('#ffd0dc', 0.7); if (!CAST) { rim.position.set(70, 60, -80); scene.add(key, key.target, rim); }

export const root = new THREE.Group(); scene.add(root);
export const floor = new THREE.Mesh(new THREE.CylinderGeometry(21, 22, 1.6, DETAIL.floor), new THREE.MeshStandardMaterial({ color: PS2 ? '#2f4f96' : '#e8b3c2', roughness: 0.9 }));
floor.position.y = -0.82; floor.receiveShadow = true; scene.add(floor);
/** With others in the scene they share the ground, and all he brings is the dark right under him. */
const underfoot = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 spot; void main() { spot = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 spot; void main() { gl_FragColor = vec4(0.16, 0.05, 0.15, 0.34 * (1.0 - smoothstep(0.15, 1.0, length(spot / vec2(11.0, 7.0))))); }' });
if (CAST) { floor.geometry = new THREE.PlaneGeometry(24, 16).rotateX(-Math.PI / 2).translate(0, 0.84, 0); (floor as { material: unknown }).material = underfoot(); }

// Skeleton. Every bone sits directly under the root; poses are solved in one shared space.
export const J: Record<string, Vec> = {
  pelvis: V(0, PELVIS_Y), spine: V(0, SPINE_Y), head: V(0, NECK_Y),
};
for (const [n, s] of [['0', 1], ['1', -1]] as const) Object.assign(J, {
  ['thigh' + n]: V(s * HIP_X, HIP_Y), ['shorts' + n]: V(s * HIP_X, HIP_Y), ['shin' + n]: V(s * HIP_X, KNEE_Y), ['cloth' + n]: V(s * HIP_X, KNEE_Y), ['foot' + n]: V(s * HIP_X, ANKLE_Y),
  ['arm' + n]: V(s * SHOULDER_X, SHOULDER_Y), ['fore' + n]: V(s * SHOULDER_X, ELBOW_Y), ['hand' + n]: V(s * SHOULDER_X, WRIST_Y),
});
export const names = Object.keys(J), boneAt = Object.fromEntries(names.map((n, i) => [n, i]));
export const B: Record<string, InstanceType<typeof THREE.Bone>> = {};
for (const n of names) { B[n] = new THREE.Bone(); B[n].position.copy(J[n]); root.add(B[n]); }
export const skeleton = new THREE.Skeleton(names.map(n => B[n]), names.map(n => new THREE.Matrix4().makeTranslation(-J[n].x, -J[n].y, -J[n].z)));
