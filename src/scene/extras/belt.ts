// Belt.
import { B } from '../stage.ts';
import { mat, skin } from '../shapes.ts';
import { bandMat } from '../pants/fades.ts';
import { FRONT, weaveTiles } from '../art/brushes.ts';

export const beltMat = mat('#6e3a1f', 0.48), brass = new THREE.MeshStandardMaterial({ color: '#d9b36a', roughness: 0.28, metalness: 0.55 });
export const webbing = new THREE.CanvasTexture(weaveTiles('twill', '#808080')[1]); webbing.wrapS = webbing.wrapT = THREE.RepeatWrapping; webbing.repeat.set(150, 7);
export const belt = skin(new THREE.BufferGeometry(), beltMat);
const onWaist = (g: InstanceType<typeof THREE.BufferGeometry>, m: InstanceType<typeof THREE.Material>) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; B.pelvis.add(o); return o; };
export const buckleShape = (w: number, h: number, rim: number) => {
  const box = (path: InstanceType<typeof THREE.Path>, x: number, y: number) => path.moveTo(-x, -y).lineTo(x, -y).lineTo(x, y).lineTo(-x, y).lineTo(-x, -y);
  const outer = new THREE.Shape(), hole = new THREE.Path(); box(outer, w / 2, h / 2); box(hole, w / 2 - rim, h / 2 - rim); outer.holes.push(hole);
  return new THREE.ExtrudeGeometry(outer, { depth: 0.08, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 });
};
export const buckle = onWaist(buckleShape(1.9, 1.65, 0.2), brass), prong = onWaist(new THREE.BoxGeometry(1.7, 0.14, 0.14), brass);
export const waistButton = onWaist(new THREE.CylinderGeometry(0.34, 0.38, 0.14, 24).rotateX(Math.PI / 2), brass);
export const keeper = onWaist(new THREE.BoxGeometry(0.4, 1.5, 0.12), beltMat);
export const LOOP_ANGLES = [FRONT - 0.62, FRONT + 0.62, 0.05, Math.PI - 0.05, FRONT * 3]; // two in front, one each side, one at the back
export const loops = LOOP_ANGLES.map(() => onWaist(new THREE.BoxGeometry(0.42, 1.75, 0.1), bandMat));
