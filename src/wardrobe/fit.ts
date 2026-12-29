// Pants shape, shared by the 3D mesh and the small drawings.
import { along, lerp, profile, smooth } from '../shared/math.ts';
import { CROTCH_OVERLAP, CROTCH_Y, HIP_X, KNEE_Y, RISE_BASE_Y } from '../shared/body.ts';
import { type BootId, type Cut, type ShoeId } from './types.ts';

export const LEG_RADIUS = [[2, 1.5], [6, 1.65], [13, 2.3], [16.5, 2.2], [19.5, 2.2], [25, 2.9], [31, 3.4], [34, 3.5]];
export const BODY_HALF_WIDTH = [[30, 7.1], [35, 6.9], [39, 6.1], [43, 5.5], [48, 5.9], [53, 6.6], [55.4, 6.95], [56.2, 7], [56.8, 6.7], [57.4, 5.8], [58.05, 4.5], [58.8, 3.1], [60, 2.2], [63, 2]];
export const BODY_HALF_DEPTH = [[30, 4.1], [35, 4.5], [39, 4], [43, 3.6], [50, 4.2], [55, 3.7], [57, 2.9], [58.8, 2.5], [60, 2.2], [63, 2]];

/** Crotch height. Close-cut thighs sit up near the body; roomy ones hang low, at CROTCH_Y. Inches, by flat thigh width. */
export const CROTCH_LIFT = 1.5, CLOSE_THIGH = 12.6, ROOMY_THIGH = 13.8;
const crotchOf = (c: Cut) => CROTCH_Y + CROTCH_LIFT * (1 - smooth(CLOSE_THIGH, ROOMY_THIGH, c.thigh));
export const SHORTS_INSEAM = 8.5, SHORTS_MIN = 3, SHORTS_MAX = 14, SHORTS_STEP = 0.5;
/** Where shorts end, by how far the hem is above the knee. */
export const shortsName = (above: number) => above > 8 ? 'Very short' : above > 4.5 ? 'Mid-thigh' : above > 1.2 ? 'Just above the knee' : above > -1.2 ? 'At the knee' : 'Below the knee';
/** Room the cloth needs around a boot: [height, radius]. Above the shaft it eases back in to the leg, so a slim hem has no step. */
const BOOT_ROOM = [[4, 2.65], [8.6, 2.6], [10.5, 2.35], [14, 1.9]];
export const TURN_UP = 1.75; // height of a rolled pants cuff, in inches
export const CUFF_TOP_Y = 6.8; // top of the snow boots' fleece cuff
export const isBoot = (shoe: ShoeId): shoe is BootId => shoe === 'boot' || shoe === 'chelsea' || shoe === 'snow';
export const fit = (c: Cut, shoe: ShoeId) => {
  const crotchY = crotchOf(c);
  // A narrow hem catches on top of the shoe; a wide one falls past it towards the floor.
  // Snow boots are the exception: the pants are tucked into the cuff.
  const inseam = c.short ? c.shorts ?? SHORTS_INSEAM : c.inseam, TUCK_Y = 6, tucked = shoe === 'snow' && crotchY - inseam < TUCK_Y + 0.3, cinched = !!c.cinched && !c.short && !tucked, lowest = tucked ? TUCK_Y : cinched ? 3.8 : lerp(3.3, 0.35, smooth(6.8, 10, c.hem));
  const CINCH_RADIUS = 2.1, CINCH_RISE = 3; // the cord pulls the hem in to the ankle, and the leg balloons over it
  const cuffed = !!c.cuffed && !tucked && !cinched, wanted = crotchY - inseam + (cuffed ? TURN_UP : 0);
  const hemY = Math.max(lowest, wanted), excess = tucked ? 0 : Math.max(0, lowest - wanted);
  const waistY = RISE_BASE_Y + c.rise;
  // Flat width is half the circumference, so radius = flat width / pi.
  const TUCKED_RADIUS = 2.25;
  const hem = [hemY, tucked ? Math.min(TUCKED_RADIUS, c.hem / Math.PI) : c.hem / Math.PI], knee = [KNEE_Y, c.knee / Math.PI], thigh = [crotchY, c.thigh / Math.PI];
  const radius = (h: number) => {
    const shoeRadius = isBoot(shoe) ? (shoe === 'snow' || h > 14 ? 0 : along(BOOT_ROOM, h)) : h < 4.6 ? 2.05 : 0;
    const loose = c.short ? lerp(thigh[1] * 0.96, thigh[1], smooth(hemY, crotchY, h)) : profile(Math.min(h, crotchY), hem, knee, thigh), cloth = cinched ? lerp(CINCH_RADIUS, loose, smooth(hemY, hemY + CINCH_RISE, h)) : loose; // inside the cuff, then billowing out above it
    return Math.max(tucked ? Math.min(cloth, TUCKED_RADIUS + Math.max(0, h - CUFF_TOP_Y) * 0.8) : cloth, along(LEG_RADIUS, h) + 0.12, shoeRadius);
  };
  /** Centre and half-size of one leg's cross-section at height h. Above the crotch the two legs merge into the seat. */
  const section = (h: number) => {
    // Spare cloth at the top of the thigh hangs front and back rather than sticking out sideways.
    const full = radius(h), squash = Math.max(0, full - along(LEG_RADIUS, h)) * 0.4 * smooth(20, crotchY, h);
    const r = full - squash, depth = full + squash * 0.5, legX = HIP_X + Math.max(0, r - HIP_X) * 0.5;
    if (h <= crotchY) {
      // The inner edges close up just below the crotch so the legs join without a gap.
      const inner = lerp(legX - r, CROTCH_OVERLAP, smooth(crotchY - 2.2, crotchY, h)), outer = legX + r;
      return { cx: (outer + inner) / 2, rx: (outer - inner) / 2, rz: depth };
    }
    const t = (h - crotchY) / (waistY - crotchY);
    const waistWidth = along(BODY_HALF_WIDTH, waistY) + 0.25;
    const outer = Math.max(lerp(legX + r, waistWidth, Math.pow(t, 1.6)), along(BODY_HALF_WIDTH, h) + 0.25);
    const cx = lerp((legX + r + CROTCH_OVERLAP) / 2, 0, smooth(-0.15, 0.5, t));
    return { cx, rx: outer - cx, rz: Math.max(lerp(depth, along(BODY_HALF_DEPTH, waistY) + 0.2, t), along(BODY_HALF_DEPTH, h) + 0.2) };
  };
  /** Shapes are built in rows of points at the same height, so remember each height. */
  const once = <T,>(work: (h: number) => T) => { const known = new Map<number, T>(); return (h: number) => { let v = known.get(h); if (v === undefined) { v = work(h); known.set(h, v); } return v; }; };
  return { hemY, crotchY, excess, tucked, cuffed, cinched, waistY, radius: once(radius), section: once(section) };
};

export const cutIcon = (c: Cut) => {
  const f = fit(c, 'sneaker'), out: string[] = [], inn: string[] = [], steps = 24;
  for (let i = 0; i <= steps; i++) {
    const h = lerp(f.waistY, f.hemY, i / steps), s = f.section(h), y = (44 - h).toFixed(1);
    out.push(`${(s.cx + s.rx).toFixed(1)} ${y}`);
    if (h < f.crotchY) inn.unshift(`${Math.max(0.3, s.cx - s.rx).toFixed(1)} ${y}`);
  }
  const leg = `M0 ${(44 - f.waistY).toFixed(1)}L${out.join('L')}L${inn.join('L')}L0 ${(44 - f.crotchY).toFixed(1)}Z`;
  return `<svg viewBox="-11 0 22 45" aria-hidden="true"><path d="${leg}"/><path d="${leg}" transform="scale(-1 1)"/></svg>`;
};
