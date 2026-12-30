// Where the front edges and closings of each garment lie.
import { along, clamp, lerp, smooth } from '../../shared/math.ts';
import { BOMBER_HEM_Y, CARDIGAN_HEM_Y, CHORE_HEM_Y, COAT_HEM_Y, LONG_HEM_Y, TRUCKER_HEM_Y, VEST_HEM_Y } from '../../shared/body.ts';
import { ALL_BUT_ONE } from '../../wardrobe/state.ts';
import { BODY_HALF_WIDTH } from '../../wardrobe/fit.ts';
import { BACK, FRONT, TURN } from './brushes.ts';

export const V_BOTTOM = 49.5, BUTTON_ANGLE = 0.09;
// A blazer buttons once at the waist: a long V above, and fronts that curve away from each other below
export const LAPEL_LOW_Y = 44.2, BLAZER_HEM_Y = 30.8, cutaway = (y: number) => 1 - smooth(BLAZER_HEM_Y, 41, y);
export const blazerShut = (y: number) => -0.03 + 0.3 * cutaway(y), blazerOpen = (y: number) => 0.2 + 0.22 * cutaway(y);
export const NECK_SIDE = 0.95, NECK_JOIN_Y = 58.8, NECK_HALF = 3.3; // angle and height at which a front edge reaches the side of the neck, and half the neckline's width there
/** Where to paint a front edge that runs in a straight line from `low` to the side of the neck. The cloth itself is cut by foldLine, which knows its exact size. */
const straightEdge = (low: number, below: (y: number) => number) => {
  const wide = (y: number) => along(BODY_HALF_WIDTH, y) + lerp(0.7, 0.2, smooth(56, NECK_JOIN_Y, y)), from = Math.sin(below(low)) * wide(low), to = Math.sin(NECK_SIDE) * NECK_HALF;
  return (y: number) => y <= low ? below(y) : Math.asin(clamp(lerp(from, to, clamp((y - low) / (NECK_JOIN_Y - low))) / wide(y), -1, 1));
};
export const knitFront = (shut: boolean) => (y: number) => shut ? -0.03 : lerp(0.4, 0.32, smooth(CARDIGAN_HEM_Y, V_BOTTOM, y)), knitGap = (shut: boolean) => straightEdge(V_BOTTOM, knitFront(shut));
/** With buttons undone, the front falls open in a V down to the next button. */
export const RALPH_BUTTON = 0.95, undoneTo = (count: number, waistY: number) => Math.max(waistY + RALPH_BUTTON + 0.3, FIRST_BUTTON_Y - count * SHIRT_BUTTON_GAP + 0.4);
/** How far round the neck the front falls open with one button undone, with two, and with all but one. */
export const undoneWide = (count: number) => count === ALL_BUT_ONE ? 0.62 : count > 1 ? 0.46 : 0.36;
export const FIRST_BUTTON_Y = 57.2, SHIRT_COLLAR_GAP = 0.42, shirtGap = (y: number) => lerp(0.36, 0.27, smooth(LONG_HEM_Y, 50, y)) + (SHIRT_COLLAR_GAP - 0.27) * smooth(53, 58.8, y);
export const choreGap = (y: number) => lerp(0.5, 0.3, smooth(CHORE_HEM_Y, 57, y)), bomberGap = (y: number) => lerp(0.46, 0.32, smooth(BOMBER_HEM_Y, 57, y));
/** Done up, buttoned edges overlap a little and zipped ones just meet. Both open slightly at the neck. */
export const buttonedGap = (y: number) => -0.03 + 0.2 * smooth(55.8, 58.8, y), zippedGap = (y: number) => -0.012 + 0.17 * smooth(56.6, 58.8, y);
/** Doing a jacket up pulls both front panels, pockets and all, towards the middle by this many radians, about an inch and a half. The artwork is drawn in the open position, so the front edge is drawn this far out. */
export const PANEL_PULL = 0.24, buttonedEdge = (y: number) => buttonedGap(y) + PANEL_PULL, zippedEdge = (y: number) => zippedGap(y) + PANEL_PULL;
/** Where on the artwork a spot lies, going by its angle from the middle of the front. The pull fades out round the back. */
export const pulledIn = (away: number) => away + PANEL_PULL * (1 - smooth(1.05, 2.5, away));
export const VEST_V_BOTTOM = 48.5, FISHING_POCKETS = [[0.44, 1.1, 39.4, 44.2], [0.46, 0.76, 46.2, 49.6], [0.82, 1.12, 46.2, 49.6]]; // each: from and to round the body, then bottom and top
/** Half-width of the vest's front opening. Buttoned, the edges overlap slightly up to a V neck. */
/** Under a cardigan the vest's V is higher and narrower than the cardigan's, so a strip of it shows all the way round. */
export const INNER_V_BOTTOM = 51.6, INNER_OPEN = 0.1;
export const fishingGap = (shut: boolean) => straightEdge(VEST_V_BOTTOM, y => shut ? -0.03 : lerp(0.36, 0.3, smooth(VEST_HEM_Y, 48, y)));
/** A quilted vest does up to the base of the neck, or one snap lower. */
export const QUILTED_TOP = 56.2, SNAP_GAP = 2.8, quiltedTop = (undone: boolean) => undone ? QUILTED_TOP - SNAP_GAP : QUILTED_TOP;
export const quiltedGap = (shut: boolean, undone: boolean) => (y: number) => shut ? -0.03 + 0.8 * smooth(quiltedTop(undone) - 0.3, 58.8, y) : 0.32;
export const vestGap = (shut: boolean) => (y: number) => shut ? -0.03 + 0.8 * smooth(VEST_V_BOTTOM - 0.5, 58.8, y) : lerp(0.36, 0.3, smooth(VEST_HEM_Y, 48, y)) + 0.45 * smooth(50, 58.8, y);
export const coatGap = (y: number) => lerp(0.5, 0.44, smooth(COAT_HEM_Y, 50, y)); // the front edges fall almost straight down
// Denim trucker: two pointed chest flaps under a yoke, with seams running from them down to the waistband in a V
export const COPPER = 'rgba(205,143,84,.95)', TRUCKER_BAND_Y = TRUCKER_HEM_Y + 1.6, TRUCKER_YOKE_Y = 52.2, TRUCKER_CUFF_Y = 37.9;
export const TRUCKER_FLAPS = [1, -1].map(s => { const mid = FRONT + s * 0.87, half = 0.25; return [[mid - half, TRUCKER_YOKE_Y], [mid + half, TRUCKER_YOKE_Y], [mid + half, 51.1], [mid, 50.4], [mid - half, 51.1]]; });
export const TRUCKER_SEAMS: number[][][] = [
  [[0, TRUCKER_BAND_Y], [TURN / 2, TRUCKER_BAND_Y], [TURN, TRUCKER_BAND_Y]], [[Math.PI + 0.15, 52.6], [BACK, 52.6], [TURN - 0.15, 52.6]],
  ...[1, -1].flatMap(s => [[[FRONT + s * 0.5, TRUCKER_YOKE_Y], [FRONT + s * 1.35, TRUCKER_YOKE_Y]], [[FRONT + s * 0.65, 51], [FRONT + s * 0.58, TRUCKER_BAND_Y]], [[FRONT + s * 1.09, 51], [FRONT + s * 0.78, TRUCKER_BAND_Y]],
    [[FRONT + s * 1.36, 45.4], [FRONT + s * 1.12, 41.4]], [[BACK + s * 0.8, 52.6], [BACK + s * 0.4, TRUCKER_BAND_Y]]]),
];
/** Where the turned-back wool on a shearling's hem and cuffs meets the leather. */
export const WOOL_HEM_Y = BOMBER_HEM_Y + 0.5, WOOL_CUFF_Y = 38.2;
/** Parka: the storm flap over the zip, as [how far it reaches past the front edge on its own side, and on the other], in radians. */
/** Where the second layer of wool over a Double Mackinaw's shoulders ends, front and back. */
export const CAPE_Y = 49.8;
export const STORM_FLAP = 0.21, PARKA_POCKET = { from: 0.66, to: 1.3, low: 30.2, top: 37.4 };
export const RIB_HEIGHT = 2.2, BOMBER_END_Y = BOMBER_HEM_Y - 1.7;

export const SHIRT_BUTTON_GAP = 3.3;
