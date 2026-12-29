// Skin, and how it follows the bones.
import { smooth } from '../../shared/math.ts';
import { WRIST_Y } from '../../shared/body.ts';
import { mat, skin, type Weights } from '../shapes.ts';

export const skinMat = mat('#c98f6d', 0.75), hairMat = mat('#33201d', 0.62), eyeMat = mat('#241417', 0.3);
export const TUBE_COLS = 40;
export const legWeights = (h: number, n: number): Weights => {
  const hip = smooth(29, 36, h), knee = smooth(16.5, 22.5, h);
  return [['pelvis', hip], ['thigh' + n, (1 - hip) * knee], ['shin' + n, (1 - hip) * (1 - knee)]];
};
export const torsoWeights = (y: number): Weights => { const t = smooth(38, 48, y), hd = smooth(59.5, 62, y); return [['pelvis', 1 - t], ['spine', t * (1 - hd)], ['head', t * hd]]; };
export const armWeights = (y: number, n: number): Weights => { const t = smooth(43.5, 47, y); return [['arm' + n, t], ['fore' + n, 1 - t]]; };
/** The wrist is a ball this wide, in inches from its middle, so the hand can bend any way without its base poking out. */
export const WRIST_BALL = 1.05;
export const ARM_RADIUS = [[WRIST_Y, WRIST_BALL], [37.5, 1.2], [42, 1.55], [45, 1.45], [51, 1.75], [54.8, 1.8], [55.5, 1.68], [56, 1.35], [56.35, 0.85], [56.5, 0.05]];
export const bareArms = [0, 1].map(() => skin(new THREE.BufferGeometry(), skinMat));
