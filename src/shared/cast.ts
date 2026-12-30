// For several men in one scene. The whole fitting room script is run once for each of them, so each has his own clothes, skeleton and pose, and they share what is in here. On every other page there is no cast, and he has a scene to himself.
import { type Change, type Handoff } from './handoff.ts';

/** What to label a man's clothes in, and how many pixels of the space for his labels are past the left and right edges of the page. */
export interface Labeling { ink: string; paper: string; cut: [left: number, right: number] }
export interface Cast {
  /** Shared by everyone. */ renderer: InstanceType<typeof THREE.WebGLRenderer>; world: InstanceType<typeof THREE.Scene>; camera: InstanceType<typeof THREE.PerspectiveCamera>;
  ground: InstanceType<typeof THREE.HemisphereLight>; key: InstanceType<typeof THREE.DirectionalLight>; rim: InstanceType<typeof THREE.DirectionalLight>; /** The shadows on the ground. */ shade: InstanceType<typeof THREE.ShadowMaterial>;
  /** Where this one stands. Everything of his goes in here. */ place: InstanceType<typeof THREE.Group>;
  /** The fitting room's own page, kept out of sight, for the controls his script expects. */ page: Document;
  /** The space on the page for him and his labels. */ box: HTMLElement; /** Aims the camera at only that space while something is drawn. */ cropped: (draw: () => void) => void;
  /** What he is to wear first. */ outfit: Handoff; /** Told how far along he is, from 0 to 1, and with which of the page's requests. At 1 he is dressed. */ tell: (dressing: number, turn?: number) => void;
  /** What he is doing now, and what the others are, so no two do the same. */ doing?: string; others: () => string[];
  /** Filled in by him once he has loaded, for the page to call: his next picture, a change, being dragged by so many pixels, and having his clothes labeled. */
  move?: (now: number) => void; change?: (to: Change) => void; drag?: (by: number) => void; label?: (how: Labeling | null) => void;
}
declare const cast: Cast | undefined; // handed to the script by build.mjs
export const CAST = typeof cast === 'undefined' ? undefined : cast;
