// Moves every garment along with him.
import { B, names, skeleton } from '../stage.ts';
import { pants } from '../pants/pants.ts';
import { tops } from '../tops/tops.ts';

export const garments = [pants, ...Object.values(tops).map(t => t.cloth)];
const scratch = new THREE.Matrix4();
export const simulate = (dt: number) => {
  const bones = new Float32Array(names.length * 16);
  names.forEach((n, i) => { B[n].updateMatrix(); scratch.multiplyMatrices(B[n].matrix, skeleton.boneInverses[i]).toArray(bones, i * 16); });
  for (const g of garments) g.step(bones, dt);
};
