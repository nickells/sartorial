// Poses, idle animations and the wall.
import { PS2 } from '../shared/version.ts';
import { clamp, lerp, smooth } from '../shared/math.ts';
import { ANKLE_Y, ELBOW_Y, HIP_X, HIP_Y, KNEE_Y, PELVIS_Y, SHOULDER_Y, SPINE_Y, WRIST_Y } from '../shared/body.ts';
import { CAST } from '../shared/cast.ts';
import { type Handoff, type Light } from '../shared/handoff.ts';
import { isShut, S, umbrellaUp } from '../wardrobe/state.ts';
import { COLD, HOT } from '../wardrobe/weather.ts';
import { pick } from '../wardrobe/outfits.ts';
import { B, floor, J, root, V, type Vec } from './stage.ts';
import { mat } from './shapes.ts';
import { hands } from './figure/hands.ts';
import { eyes } from './figure/head.ts';
import { board, dice } from './art/brushes.ts';
import { heldBag, holdBag, holdUmbrella, overSatchel, strapAt, UMBRELLA_HOLD } from './extras/bags.ts';
import { inFront, type Spot, type SpotId, SPOTS } from './gestures.ts';
import { backOut, handRestX, hasCuffs, HIP_HAND_Y, hipHandX, LEAN_BACK, pocketAt, shortsRoom, sleeveThick } from './dress.ts';

/** How far one hand has got to a spot. */
type Reach = `${SpotId}${0 | 1}`;
/** Offsets from standing still. Distances in inches, angles in radians. Foot and hand 0 is on the character's left. */
const REST = {
  px: 0, py: -0.45, pz: 0, proll: 0, pyaw: 0, ppitch: 0, sroll: 0, spitch: 0.02, syaw: 0, hpitch: 0.02, hyaw: 0, hroll: 0,
  f0x: 0, f0y: 0, f0z: 0, f0yaw: 0.16, f0pitch: 0, f1x: 0, f1y: 0, f1z: 0, f1yaw: -0.16, f1pitch: 0,
  hips: 0, /** Fists up in front of the chest. */ guard: 0, /** Hands in pockets, his left and his right. */ pocket0: 0, pocket1: 0, /** Right hand at his left cuff. */ cuff: 0, /** Left wrist up in front of him, by itself. */ watch: 0, crossed: 0, armOut: 0, armSwing: 0,
  /** Shoulders drawn up, in inches. */ shrug: 0, /** Back and forth, for hands that rub or wipe. */ move: 0, /** How far an open umbrella leans back and in towards his head. */ tipBack: 0.12, tipIn: 0.17,
  ...Object.fromEntries(Object.keys(SPOTS).flatMap(k => [[k + 0, 0], [k + 1, 0]])) as Record<Reach, number>,
};
type Pose = typeof REST;
type Clip = { length: number; pose: (t: number) => Partial<Pose> };
/** Rises from 0 to 1 between a and b, falls back between c and d. */
const hold = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t));

/** Contrapposto: his weight on his left leg, the right one relaxed, a little forward and turned out. Every standing pose shares these spots for his feet, so he can go from one to the next without a step. */
const STANCE = { f1x: -1.4, f1z: 2.2, f1yaw: -0.46 };
/** The same body the other way round, with his weight on his right leg. His hands are left alone, as what they reach for doesn't change sides. */
const flipped = (p: Pose): Pose => ({ ...p, px: -p.px, pyaw: -p.pyaw, proll: -p.proll, sroll: -p.sroll, syaw: -p.syaw, hyaw: -p.hyaw, hroll: -p.hroll,
  f0x: -p.f1x, f0y: p.f1y, f0z: p.f1z, f0yaw: -p.f1yaw, f0pitch: p.f1pitch, f1x: -p.f0x, f1y: p.f0y, f1z: p.f0z, f1yaw: -p.f0yaw, f1pitch: p.f0pitch });
/** Always running: breathing, slowly sinking into the leg he stands on and easing off it again, glancing about. */
const breathe = (t: number): Pose => {
  const EVEN = -0.1, shift = lerp(EVEN, 1, 0.5 + 0.5 * clamp(Math.sin(t * 0.62) * 1.9, -1, 1)), breath = Math.sin(t * 1.9); // from his weight on both legs to all of it on the left
  return { ...REST, ...STANCE, px: 1.7 * shift, py: REST.py - 0.12 * Math.abs(shift), proll: 0.075 * shift, sroll: -0.09 * shift, syaw: 0.05 * Math.sin(t * 0.4), spitch: 0.02 + 0.012 * breath,
    hyaw: 0.3 * Math.sin(t * 0.37) * Math.sin(t * 0.23), hroll: 0.03 * shift, hpitch: 0.03 - 0.015 * breath, armSwing: 0.35 * Math.sin(t * 0.62 - 0.5), armOut: 0.12 * breath };
};
/** The PS2 idle, as on a "choose your fighter" screen: side-on with knees bent and fists up, bouncing on his toes. */
const fight = (t: number): Pose => {
  const BOUNCE = 7.4, beat = Math.sin(t * BOUNCE), up = 0.5 + 0.5 * beat, late = Math.sin(t * BOUNCE - 0.9), sway = Math.sin(t * BOUNCE / 4); // speeds in radians a second; the fists trail the body slightly
  return { ...REST, px: 0.5 * sway, py: -3 + 0.9 * up, pz: 0.5 * sway, pyaw: -0.32 + 0.03 * sway, ppitch: 0.04, spitch: 0.13 - 0.03 * up, syaw: -0.16 - 0.05 * sway, sroll: -0.03 * sway, hyaw: 0.42, hpitch: 0.02 - 0.03 * up,
    f0x: 1.4, f0z: 4.6, f0yaw: 0.12, f0pitch: 0.1 * up, f1x: -2.2, f1z: -4.6, f1yaw: -0.75, f1pitch: 0.16 + 0.14 * up, guard: 1, armOut: 0.55 * late, armSwing: 0.6 * sway };
};
let ready = PS2 ? 1 : 0; // how far into the fighting stance he is
/** Which leg he stands on, and which hand he uses when either would do: 0 is his left. */
let leg = 0, hand: 0 | 1 = 1;
const rightBusy = () => !!heldBag() || umbrellaUp(), side = () => hand ? -1 : 1;
/** One hand at a spot. */
const at = (spot: SpotId, by = 1, n: number = hand): Partial<Pose> => ({ [spot + n]: by }), both = (spot: SpotId, by = 1) => ({ ...at(spot, by, 0), ...at(spot, by, 1) });
/** Looking down at his left wrist. */
const readWrist = (t: number) => ({ hpitch: 0.36, hyaw: 0.1 + 0.05 * Math.sin(t * 0.6), spitch: 0.05 });
/** Moves for the arms and head only, on top of however he stands. Head turns here are towards the hand he uses. */
const GESTURES: Record<string, (t: number) => Partial<Pose>> = {
  /** Looks down at the cuff and gives it a tug every so often. */
  cuff: t => { const EVERY = 3.4, tug = hold(t % EVERY, 0.9, 1.2, 1.5, 2) + 0.5 * hold(t % EVERY, 2, 2.2, 2.4, 2.8); return { cuff: 1, armSwing: 0.5 * tug, ...readWrist(t) }; },
  /** The same look down, with his other hand left where it was. */
  watch: t => ({ watch: 1, ...readWrist(t) }),
  /** Holding on to the strap of a bag, or both straps of a backpack. */
  strap: () => S.bag === 'backpack' ? both('strap') : at('strap', 1, 0),
  lapel: () => at('lapel'),
  pocket: () => ({ [`pocket${hand}`]: 1 }),
  chin: t => ({ ...at('chin'), ...at('fold', 1, 1 - hand), hpitch: 0.1, hroll: side() * 0.05, hyaw: side() * 0.25 * Math.sin(t * 0.5) }),
  behind: () => ({ ...both('behind'), spitch: -0.04 }),
  nape: t => ({ ...at('nape'), hpitch: 0.14, hroll: side() * 0.06, hyaw: -side() * (0.25 + 0.05 * Math.sin(t * 0.7)) }),
  rub: t => { const RUBS = 11, EVERY = 3; return { ...both('rub'), move: Math.sin(t * RUBS) * hold(t % EVERY, 0, 0.3, 2, 2.4), shrug: 0.5, hpitch: 0.14 }; },
  blow: t => ({ ...both('blow'), shrug: 0.6, spitch: 0.06, hpitch: 0.12 + 0.03 * Math.sin(t * 2.4), hyaw: 0 }),
  hunch: t => ({ ...bothPockets, shrug: 1.1 + 0.08 * Math.sin(t * 13) * hold(t % 4, 1, 1.3, 1.9, 2.3), spitch: 0.09, hpitch: 0.08 }), // with a shiver now and then
  shade: t => ({ ...at('shade'), hpitch: -0.06, hyaw: 0.4 * Math.sin(t * 0.6) }),
  /** Out from under the umbrella, to see whether it has stopped. */
  sky: t => ({ tipBack: 0.5, tipIn: 0.02, hpitch: -0.34, hyaw: 0.2 + 0.12 * Math.sin(t * 0.5) }),
  palm: () => ({ ...at('palm', 1, 0), tipBack: 0.3, tipIn: -0.05, hpitch: 0.06, hyaw: 0.32 }),
};
const bothPockets = { pocket0: 1, pocket1: 1 };
/** The same, for quick ones he does once. */
const QUICK_GESTURES: Record<string, Clip> = {
  hat: { length: 2.8, pose: t => { const up = hold(t, 0, 0.7, 1.9, 2.7), nod = hold(t, 0.8, 1.1, 1.4, 1.9); return { ...at('hat', up), hpitch: 0.05 + 0.2 * nod }; } },
  glasses: { length: 2.2, pose: t => { const up = hold(t, 0, 0.6, 1.3, 2.1), push = hold(t, 0.7, 0.85, 1, 1.3); return { ...at('glasses', up), hpitch: 0.1 * up - 0.08 * push }; } },
  knot: { length: 3.2, pose: t => { const up = hold(t, 0, 0.7, 2.3, 3.1); return { ...at('knot', up), hpitch: -0.08 * up, hroll: side() * 0.07 * Math.sin(t * 5) * up }; } },
  brow: { length: 2.8, pose: t => { const up = hold(t, 0, 0.7, 2, 2.7); return { ...at('brow', up), move: lerp(-1, 1, smooth(0.8, 1.8, t)), hpitch: 0.1 * up, hyaw: 0 }; } },
};
const CLIPS: Record<string, Clip> = {
  /** A slow look over his shoulder, with his feet where they are. */
  over: { length: 4.6, pose: t => { const look = hold(t, 0, 1, 3.3, 4.4); return { pyaw: 0.1 * look, syaw: 0.32 * look, hyaw: 0.75 * look, hpitch: 0.04 }; } },
  /** Kick a foot out and wiggle it, then twist round to see the back. */
  check: { length: 6.4, pose: t => {
    const kick = hold(t, 0.2, 0.9, 2.5, 3.1), twist = hold(t, 3.3, 4, 5.4, 6.1), wiggle = Math.sin(t * 7) * kick;
    return { ...REST, ...STANCE, px: -1.5 * kick, py: -0.45 - 0.35 * kick - 0.3 * twist, proll: -0.05 * kick, pyaw: 0.32 * twist, spitch: 0.02 + 0.16 * kick, syaw: 0.45 * twist, sroll: 0.08 * twist, hpitch: 0.42 * kick + 0.34 * twist, hyaw: 0.2 * kick + 0.75 * twist,
      f0x: 2 * kick, f0y: 3.4 * kick, f0z: 8.5 * kick, f0yaw: 0.16 + 0.35 * wiggle, f0pitch: -0.4 * kick, f1y: 0.8 * twist, f1pitch: 0.32 * twist, armOut: 2.2 * kick + 1.4 * twist };
  } },
};
/** Poses he stays in that use his whole body. Each builds on his usual breathing and glancing about, so he never freezes. */
const POSES: Record<string, (t: number) => Partial<Pose>> = {
  pockets: () => ({ pocket0: 1, pocket1: 1, spitch: -0.02 }),
  /** Tapping a toe now and then, looking a bit impatient. */
  hips: t => {
    const EVERY = 6, tap = hold(t % EVERY, 1.2, 1.5, 4.2, 4.5) * Math.max(0, Math.sin(t * 9));
    return { hips: 1, px: 1.7, proll: 0.075, sroll: -0.09, spitch: -0.03, hroll: 0.09, hyaw: 0.45 * Math.sin(t * 1.3) * Math.sin(t * 0.31), hpitch: 0, f1pitch: -0.3 * tap };
  },
  crossed: () => ({ crossed: 1, spitch: -0.03 }),
  /** Back on the wall, one foot up behind him, hands in pockets. */
  lean: t => {
    const pz = WALL_Z + backOut, look = Math.sin(t * 0.33);
    return { px: 0.5, py: -1.1, pz, proll: 0.02, sroll: -0.02, ppitch: -0.05, spitch: -(LEAN_BACK - 0.05) + 0.01 * Math.sin(t * 1.9), hpitch: 0.14, hyaw: 0.42 * smooth(-0.5, 0.5, look) - 0.1, hroll: 0.02, pocket0: 1, pocket1: 1, f0x: -0.6, f0z: pz + 5.6, f0yaw: 0.14, f1x: 0.3, f1y: 4.4, f1z: WALL_Z + 3.7, f1yaw: -0.06, f1pitch: 1.2 };
  },
};
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
const BLEND_SECONDS = 0.35, FIRST_IDLE = 3, [IDLE_GAP_MIN, IDLE_GAP_SPREAD] = CAST ? [1, 2] : [5, 5]; // seconds between poses. In a row they are short, so it is rarer for several men to be just standing there
const FACING = -0.42; // radians: turned a little to one side
export let clip: Clip | null = null, clipT = 0, nextIdle = FIRST_IDLE, lastIdle = '', yaw = FACING, yawGoal = FACING, time = 0;
export const turnTo = (angle: number) => { yawGoal = angle; };
/** The pose picked with a button, which he keeps until another is picked, and one he has drifted into by himself for a while. */
let chosen = '', drifted = '', driftLeft = 0, starting = false;
const mark = () => document.querySelectorAll<HTMLElement>('#bar [data-idle][aria-pressed]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.idle === chosen)));
/** His arms only reach round so many layers. Past this many inches from the middle of his chest to his forearms, they would float in front of him, so he doesn't cross them. */
const CROSS_REACH = 8, tooBulky = () => inFront() > CROSS_REACH;
/** Every pose he can stay in, and every quick move. */
const STAYS = [...Object.keys(POSES), ...Object.keys(GESTURES)], QUICK = { ...CLIPS, ...QUICK_GESTURES };
/** What the weather is doing where he is, if he is on the weather page or came from it. */
let feels: number | undefined, outdoors: Light | undefined;
export const setOutside = (light: Light) => { outdoors = light; };
const sunny = () => { const HIGH = 10; /* degrees */ return !!outdoors && outdoors.sun.height > HIGH && (outdoors.sky === 'clear' || outdoors.sky === 'partly'); };
/** Weather some moves need before he does them by himself. */
const NEEDS_WEATHER: Record<string, () => boolean> = { rub: () => (feels ?? HOT) <= COLD, blow: () => (feels ?? HOT) <= COLD, hunch: () => (feels ?? HOT) <= COLD, brow: () => (feels ?? COLD) >= HOT, shade: sunny };
const NEEDS_BOTH = ['hips', 'crossed', 'cuff', 'chin', 'behind', 'rub', 'blow', 'hunch'];
/** Why he can't do a pose in what he has on, or nothing if he can. With a bag or umbrella in his right hand he can still use the other. */
const whyNot = (name: string) => {
  const satchel = S.bag === 'messenger' && (name === 'hips' || name === 'behind'); // it hangs where his right hand would go
  if (NEEDS_BOTH.includes(name) && (rightBusy() || satchel)) return 'One of his hands is busy';
  if ((name === 'crossed' || name === 'chin') && tooBulky()) return 'Too many layers to cross his arms';
  const BACK_REACH = 8.5, openFront = S.coat !== 'none' || (S.outer !== 'none' && !isShut(S.outer)), shaded = S.hat !== 'none' && S.hat !== 'beanie';
  const lacking: Record<string, [boolean, string]> = {
    cuff: [!hasCuffs, 'No cuffs to fix'], watch: [S.watch === 'none', 'No watch on'], hat: [S.hat === 'none', 'No hat on'], glasses: [S.glasses === 'none', 'No glasses on'], strap: [!strapAt, 'No strap to hold'], lapel: [!openFront, 'No open jacket on'], knot: [S.scarf === 'none', 'No tie or scarf on'],
    behind: [backOut > BACK_REACH, 'Too many layers to reach behind him'], brow: [S.hat !== 'none', 'His hat is in the way'], shade: [shaded || umbrellaUp(), 'He is in the shade already'], sky: [!umbrellaUp(), 'No umbrella up'], palm: [!umbrellaUp(), 'No umbrella up'],
  };
  return lacking[name]?.[0] ? lacking[name][1] : '';
};
const blocked: Record<string, string> = {};
/** Greys out the buttons for poses he can't do, and drops one he was keeping when his clothes rule it out. */
const checkPoses = () => {
  for (const name of STAYS) {
    const why = whyNot(name); if (why === (blocked[name] ?? '')) continue; blocked[name] = why;
    if (why && chosen === name) { chosen = ''; mark(); }
    const button = document.querySelector<HTMLButtonElement>(`#bar [data-idle="${name}"]`); if (button) { button.disabled = !!why; button.title = why; }
  }
};
/** Ways he carries an open umbrella: how far it leans back, and in towards his head. */
const CARRIES = [[0.12, 0.17], [0.5, 0.03], [-0.18, 0.1], [0.26, -0.04], [-0.36, 0.14]]; let carry = 0; // upright, back on his shoulder, a little forward, out to the side, and low into the rain
const scheduleIdle = () => { nextIdle = IDLE_GAP_MIN + Math.random() * IDLE_GAP_SPREAD; };
/** Has him start something by himself. A quick move ends on its own, and he stays in any other for a while. */
const begin = (name: string) => {
  const STAY_MIN = 5, STAY_SPREAD = 5; lastIdle = name; hand = rightBusy() || Math.random() < 0.5 ? 0 : 1;
  if (name in QUICK) { clip = QUICK[name]; clipT = 0; drifted = ''; } else { clip = null; drifted = name; driftLeft = STAY_MIN + Math.random() * STAY_SPREAD; }
};
export const play = (name: string) => {
  if (name === 'next') { const all = [...STAYS, ...Object.keys(QUICK)].filter(k => k !== 'lean' && !whyNot(k)); chosen = ''; mark(); begin(all[(all.indexOf(lastIdle) + 1) % all.length]); }
  else if (name in QUICK) begin(name); else { lastIdle = name; drifted = ''; clip = null; chosen = chosen === name ? '' : name; mark(); }
};
/** Moves that look alike from across the room. */
const LIKE: Record<string, string> = { watch: 'cuff', pocket: 'pockets', hunch: 'pockets', chin: 'crossed', blow: 'rub' }, kind = (name: string) => LIKE[name] ?? name;
/** Left alone, he picks something new to do every few seconds, and not what anyone beside him is doing. The wall only comes out when asked for. */
const wander = () => {
  const all = [...STAYS, ...starting ? [] : Object.keys(QUICK)].filter(k => k !== 'lean' && k !== lastIdle && !whyNot(k) && (NEEDS_WEATHER[k]?.() ?? true)), taken = [lastIdle, ...CAST?.others() ?? []].map(kind), fresh = all.filter(k => !taken.includes(kind(k)));
  if (umbrellaUp() && !starting) carry = Math.floor(Math.random() * CARRIES.length);
  begin(pick(fresh.length ? fresh : all)); starting = false;
};
/** Starts him partway through his breathing. He picks a pose once he is dressed. Neighbors in a row stand on different legs and carry their umbrellas differently. */
export const startIn = ({ facing = FACING, nth = 0, feels: warmth, light }: Handoff) => { const ANY_MOMENT = 100; clip = null; drifted = lastIdle = ''; yaw = yawGoal = facing; time = Math.random() * ANY_MOMENT; leg = nth % 2; carry = nth % CARRIES.length; feels = warmth; outdoors = light; starting = true; if (CAST) CAST.doing = undefined; };

// ---------- Moving from pose to pose ----------
type Channel = keyof Pose;
const CHANNELS = Object.keys(REST) as Channel[], isWeight = (k: Channel) => k === 'hips' || k === 'guard' || k === 'cuff' || k === 'watch' || k === 'crossed' || /^[a-z]+[01]$/.test(k);
/** How quickly each part catches up with a new pose. His head turns first, the body follows, and one hand trails the other. */
const QUICKNESS = (k: Channel) => /^h(pitch|yaw|roll)$/.test(k) ? 7.5 : isWeight(k) && k.endsWith('1') ? 3.9 : isWeight(k) ? 4.6 : /^f\d/.test(k) ? 8 : 5;
const quick = Object.fromEntries(CHANNELS.map(k => [k, QUICKNESS(k)])) as Record<Channel, number>;
const none = () => Object.fromEntries(CHANNELS.map(k => [k, 0])) as Pose;
let doing = 'still', now: Pose = { ...REST }, speed = none(), away = none(), awaySpeed = none();
/** When what he is doing changes, keeps the difference between where he is and where he should be, and lets it die away like a well-damped spring. So he never jumps, whatever he was in the middle of. */
const glide = (name: string, goal: Pose, dt: number): Pose => {
  if (name !== doing) { doing = name; for (const k of CHANNELS) { away[k] = now[k] - goal[k]; awaySpeed[k] = speed[k]; } }
  const next = { ...goal };
  for (const k of CHANNELS) {
    const w = quick[k], push = awaySpeed[k] + w * away[k], fade = Math.exp(-w * dt); away[k] = calm.matches ? 0 : (away[k] + push * dt) * fade; awaySpeed[k] = calm.matches ? 0 : (awaySpeed[k] - w * push * dt) * fade;
    next[k] = isWeight(k) ? clamp(goal[k] + away[k]) : goal[k] + away[k]; if (dt > 0) speed[k] = (next[k] - now[k]) / dt;
  }
  now = next; return { ...next };
};
const feet = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, stepping: false, t: 0, long: 0, from: [0, 0, 0], high: 0 }));
/** Feet stay planted until the pose wants them somewhere else. Then he picks them up and steps there, one at a time, shifting his weight onto the other. */
const stepFeet = (p: Pose, dt: number) => {
  const CLOSE = 0.45, TURNED = 0.12, OFF_FLOOR = 0.05, FOLLOW = 11, at = (n: number) => { const i = n ? 1 : 0; return [p[`f${i}x`], p[`f${i}z`], p[`f${i}yaw`]]; };
  const off = feet.map((foot, n) => { const [x, z, turned] = at(n), far = Math.hypot(x - foot.x, z - foot.z); return far > CLOSE || Math.abs(turned - foot.yaw) > TURNED ? far + 0.1 : 0; }), busy = feet.some(foot => foot.stepping), next = off[0] >= off[1] ? 0 : 1;
  feet.forEach((foot, n) => {
    const [x, z, turned] = at(n), i = n ? 1 as const : 0 as const;
    if (calm.matches) Object.assign(foot, { x, z, yaw: turned, stepping: false });
    else if (p[`f${i}y`] > OFF_FLOOR) { const k = 1 - Math.exp(-FOLLOW * dt); foot.stepping = false; foot.x = lerp(foot.x, x, k); foot.z = lerp(foot.z, z, k); foot.yaw = lerp(foot.yaw, turned, k); }
    else {
      if (!busy && n === next && off[n]) Object.assign(foot, { stepping: true, t: 0, long: Math.min(0.46, 0.27 + 0.035 * off[n]), high: Math.min(2.2, 0.8 + 0.25 * off[n]), from: [foot.x, foot.z, foot.yaw] });
      if (foot.stepping) {
        foot.t = Math.min(1, foot.t + dt / foot.long); const k = smooth(0, 1, foot.t), up = Math.sin(Math.PI * foot.t), WEIGHT = 0.6, DIP = 0.2, HEEL = 0.22;
        foot.x = lerp(foot.from[0], x, k); foot.z = lerp(foot.from[1], z, k); foot.yaw = lerp(foot.from[2], turned, k);
        p[`f${i}y`] += foot.high * up; p[`f${i}pitch`] += HEEL * up * (1 - foot.t); p.px += (n ? 1 : -1) * WEIGHT * up; p.py -= DIP * up; if (foot.t >= 1) foot.stepping = false;
      }
    }
    p[`f${i}x`] = foot.x; p[`f${i}z`] = foot.z; p[`f${i}yaw`] = foot.yaw;
  });
};

// ---------- The wall ----------
/** A piece of painted brick wall on the platform behind him. It turns with him, and rises out of the floor when he wants to lean. */
const WALL_Z = -9.5, WALL = { w: 30, h: 76, d: 2.4 }, wall = new THREE.Group(); let wallUp = 0;
const wallMats = (() => {
  const SCALE = 16, w = WALL.w * SCALE, h = WALL.h * SCALE, color = board(w, h), relief = board(w, h), c = color.getContext('2d')!, k = relief.getContext('2d')!, rnd = dice(WALL.h), BRICK = 7.5 * SCALE, COURSE = 2.5 * SCALE, JOINT = 0.32 * SCALE, base = PS2 ? '#3a5cab' : '#efc1cc';
  c.fillStyle = PS2 ? '#1f3674' : '#dba3b1'; c.fillRect(0, 0, w, h); k.fillStyle = '#000'; k.fillRect(0, 0, w, h);
  for (let row = 0; row * COURSE < h; row++) for (let x = row % 2 ? -BRICK / 2 : 0; x < w; x += BRICK) {
    const box4 = [x + JOINT / 2, row * COURSE + JOINT / 2, BRICK - JOINT, COURSE - JOINT] as const, shade = rnd(); c.fillStyle = base; c.fillRect(...box4); c.fillStyle = shade > 0.5 ? `rgba(255,255,255,${(shade - 0.5) * 0.3})` : `rgba(90,20,50,${(0.5 - shade) * 0.22})`; c.fillRect(...box4); k.fillStyle = `rgb(${Array(3).fill(Math.round(190 + 60 * rnd())).join(',')})`; k.fillRect(...box4);
  }
  const face = mat('#ffffff', 0.95), plain = mat(base, 0.95), map = new THREE.CanvasTexture(color), bump = new THREE.CanvasTexture(relief); map.encoding = THREE.sRGBEncoding; map.anisotropy = 8; Object.assign(face, { map, bumpMap: bump, bumpScale: 0.12 });
  for (const m of [face, plain]) m.side = THREE.FrontSide; return [plain, plain, plain, plain, face, face]; // the four edges, then front and back
})();
const bricks = new THREE.Mesh(new THREE.BoxGeometry(WALL.w, WALL.h, WALL.d), wallMats); bricks.position.set(0, WALL.h / 2, WALL_Z - WALL.d / 2); bricks.receiveShadow = !PS2; wall.add(bricks); wall.position.y = 0.82; wall.visible = false; floor.add(wall); // on the floor, so the silhouette view leaves it out
const moveWall = (dt: number) => {
  const RISE = 1.7, CLEAR_Z = -1.2, SEE_THROUGH = 0.16, wanted = chosen === 'lean' || now.pz < CLEAR_Z ? 1 : 0; wallUp = calm.matches ? wanted : clamp(wallUp + Math.sign(wanted - wallUp) * dt * RISE);
  wall.visible = wallUp > 0; wall.rotation.y = yaw; const SPRING = 0.05; wall.scale.y = Math.max(0.001, smooth(0, 1, wallUp) + SPRING * Math.sin(Math.PI * wallUp) * wallUp);
  // Seen from behind, it fades so it doesn't hide him
  const solidity = lerp(SEE_THROUGH, 1, smooth(-0.2, 0.05, Math.cos(yaw))), clear = solidity < 1; for (const m of new Set(wallMats)) { if (m.transparent !== clear) { m.transparent = clear; m.depthWrite = !clear; m.needsUpdate = true; } m.opacity = solidity; } bricks.castShadow = !clear;
};

const UP = V(0, 1, 0), quat = () => new THREE.Quaternion(), euler = new THREE.Euler();
const turn = (x: number, y: number, z: number) => quat().setFromEuler(euler.set(x, y, z, 'YXZ'));
/** Rotation that points a bone (which hangs straight down at rest) along dir. */
const aim = (dir: Vec, right: Vec) => { const y = dir.clone().negate().normalize(), z = right.clone().cross(y).normalize(); return quat().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); };
/** Where the knee or elbow goes so a two-part limb reaches its target. */
const bend = (from: Vec, to: Vec, a: number, b: number, pole: Vec) => {
  const dir = to.clone().sub(from), d = Math.min(dir.length(), (a + b) * 0.9995); dir.normalize();
  const s = (a * a - b * b + d * d) / (2 * d), side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return { mid: from.clone().addScaledVector(dir, s).addScaledVector(side, Math.sqrt(Math.max(0, a * a - s * s))), end: from.clone().addScaledVector(dir, d) };
};
const put = (n: string, p: Vec, q: ReturnType<typeof quat>) => { B[n].position.copy(p); B[n].quaternion.copy(q); };
const attach = (parent: string, rest: Vec) => rest.clone().sub(J[parent]).applyQuaternion(B[parent].quaternion).add(B[parent].position);

const swing = [0, 1].map(() => ({ pos: V(0, -1, 0), vel: V() }));
const pose = (p: Pose, dt: number) => {
  put('pelvis', V(p.px, PELVIS_Y + p.py, p.pz), turn(p.ppitch, p.pyaw, p.proll));
  const pq = B.pelvis.quaternion;
  put('spine', attach('pelvis', J.spine), pq.clone().multiply(turn(p.spitch, p.syaw, p.sroll)));
  const sq = B.spine.quaternion;
  put('head', attach('spine', J.head), sq.clone().multiply(turn(p.hpitch, p.hyaw, p.hroll)));
  const hipRight = V(1, 0, 0).applyQuaternion(pq), chestRight = V(1, 0, 0).applyQuaternion(sq);
  for (const n of [0, 1] as const) {
    const s = n ? -1 : 1, STANCE = 0.75; // feet stand slightly wider than the hip joints
    const foot = V(s * (HIP_X + STANCE) + p[`f${n}x`], ANKLE_Y + p[`f${n}y`], p[`f${n}z`]);
    const footTurn = turn(p[`f${n}pitch`], p[`f${n}yaw`], 0);
    if (p[`f${n}pitch`] > 0) foot.y += Math.sin(p[`f${n}pitch`]) * 5; // rising onto the toe lifts the ankle
    const hip = attach('pelvis', J['thigh' + n]);
    const leg = bend(hip, foot, HIP_Y - KNEE_Y, KNEE_Y - ANKLE_Y, V(s * 0.14 + p.pyaw, 0, 1));
    put('thigh' + n, hip, aim(leg.mid.clone().sub(hip), hipRight));
    // Shorts hang straight down from the hip until his thigh meets the cloth, so a roomy pair doesn't tip forward with his leg.
    const thighDir = leg.mid.clone().sub(hip).normalize(), lifted = smooth(0.25, 0.5, Math.abs(thighDir.z)), hang = clamp(-thighDir.z, -shortsRoom, shortsRoom) * (1 - lifted); // a raised thigh carries the cloth with it
    put('shorts' + n, hip, aim(thighDir.clone().setZ(thighDir.z + hang), hipRight));
    const shinDir = leg.end.clone().sub(leg.mid).normalize();
    put('shin' + n, leg.mid, aim(shinDir, hipRight));
    put('foot' + n, leg.end, footTurn);
    // Loose cloth below the knee swings on a spring and tries to hang straight down.
    const ease = Math.max(0, (S.cut.knee + S.cut.hem) / 2 / Math.PI - 2.1), w = swing[n];
    const goal = shinDir.clone().lerp(V(0, -1, 0), 0.6), STIFF = 90, DAMP = 9;
    w.vel.addScaledVector(goal.sub(w.pos), STIFF * dt).multiplyScalar(Math.max(0, 1 - DAMP * dt)); w.pos.addScaledVector(w.vel, dt);
    const lag = w.pos.clone().sub(shinDir).clampLength(0, (ease * 0.8) / (KNEE_Y - ANKLE_Y)); // never further than the room in the leg
    put('cloth' + n, leg.mid, aim(shinDir.clone().add(lag), hipRight));

    const shoulder = attach('spine', J['arm' + n].clone().add(V(0, p.shrug, 0)));
    const held = n === 1 ? heldBag() : null, satchel = n === 1 && S.bag === 'messenger', brolly = S.bag === 'umbrella', raised = umbrellaUp() && n === 1, reach = held?.reach ?? (satchel ? overSatchel : 0); // holds a bag away from his side, so it can hang straighter
    const rest = V(s * (handRestX + p.armOut + reach), WRIST_Y + 0.25 + p.armOut * 0.35, 1.2 + s * p.armSwing);
    const onHip = held || satchel || raised ? 0 : p.hips; // the hand holding a bag stays down
    const hand = attach('spine', rest.lerp(V(s * hipHandX, HIP_HAND_Y, 0.6), onHip));
    const onGuard = held || satchel || raised ? 0 : p.guard; // the left fist leads
    hand.lerp(attach('spine', V(s * (n ? 5.2 : 4.8), (n ? 52.5 : 55) + p.armOut, (n ? 7.5 : 11.5) + s * p.armSwing)), onGuard);
    const pole = V(s * lerp(0.25, 1, onHip), 0, lerp(-1, -0.45, onHip)).lerp(V(s * 0.6, -1, -0.2), onGuard), aims: { way: Vec; side: Vec; by: number; on?: string }[] = []; let gripping = false;
    const inPocket = held || raised ? 0 : p[`pocket${n}`]; // a bag on a strap needs no holding
    if (inPocket) {
      // Out over the opening first, then down into it. The pocket moves with his hips or his chest, depending on its height
      const { wrist, mouth, into, out } = pocketAt[n], high = smooth(PELVIS_Y, SPINE_Y + 4, wrist.y), carry = (v: Vec) => attach('pelvis', v).lerp(attach('spine', v), high), w = inPocket, over = carry(mouth), end = carry(wrist);
      hand.multiplyScalar((1 - w) ** 2).addScaledVector(over, 2 * w * (1 - w)).addScaledVector(end, w * w); pole.lerp(V(s * 0.85, 0, -0.75), w); aims.push({ way: into, side: out.clone().multiplyScalar(s), by: smooth(0.35, 0.95, w) });
    }
    /** Brings the hand round in front of him to a spot on the chest, clear of his clothes on the way. */
    const bring = (w: number, to: Vec, way: Vec, side: Vec, elbow: Vec, on = 'spine', behind = false) => { if (!w) return; const ROUND = 2.6, arc = Math.sin(Math.PI * w) * ROUND; hand.lerp(attach(on, to), w).add(V(s * arc * (behind ? 2 : 1), 0, behind ? 0 : arc).applyQuaternion(sq)); pole.lerp(elbow, w); aims.push({ way, side, by: smooth(0.2, 0.9, w), on }); };
    const tug = p.armSwing * p.cuff, front = inFront();
    // His right fingertips land on the left cuff from above, higher for a thicker sleeve. His left hand hangs down out of the way, so the two never touch
    const THIN_SLEEVE = 1.9, FROM_ABOVE = 10, lift = (sleeveThick - THIN_SLEEVE) * 0.6 + (1 - p.cuff) * FROM_ABOVE;
    const atWrist = n ? (held || brolly ? 0 : p.cuff) : clamp(p.cuff + p.watch); // fixing a cuff and checking the time hold his left arm the same way
    bring(atWrist, n ? V(-0.2 - tug, 47.85 + lift, front + 1.4) : V(2.8, 45, front + 0.2), n ? V(1, -0.5, -0.2) : V(-1, -0.45, 0), n ? V(-0.3, -0.85, -0.5) : V(-0.4, 1, 0.1), V(s * 0.8, -0.9, -0.3));
    if (!held && !brolly) bring(p.crossed, n ? V(3, 45.2, front - 1) : V(-3.4, 47.7, front + sleeveThick * 0.55), n ? V(1, 0.1, -0.35) : V(-1, 0.22, -0.5), V(0, 0, n ? -1 : 1), V(s * 0.9, -0.8, -0.1));
    if (!held && !raised) for (const id of Object.keys(SPOTS) as SpotId[]) {
      const w = p[`${id}${n}`]; if (!w) continue; const { on, wrist, way, back, elbow, fist, behind }: Spot = SPOTS[id](s, p.move); bring(w, wrist, way, back.multiplyScalar(s), elbow, on, behind); gripping ||= !!fist && w > 0.6;
    }
    if (raised) { const tip = turn(REST.tipBack - p.tipBack, 0, REST.tipIn - p.tipIn); hand.copy(attach('spine', UMBRELLA_HOLD.wrist)); pole.set(-0.5, -1, -0.4); aims.push({ way: UMBRELLA_HOLD.way.clone().applyQuaternion(tip), side: UMBRELLA_HOLD.side.clone().applyQuaternion(tip), by: 1 }); }
    pole.applyQuaternion(sq);
    const closed = !!held || raised || gripping || onGuard > 0.5; hands[n][0].visible = !closed; hands[n][1].visible = closed;
    const arm = bend(shoulder, hand, SHOULDER_Y - ELBOW_Y, ELBOW_Y - WRIST_Y, pole);
    put('arm' + n, shoulder, aim(arm.mid.clone().sub(shoulder), chestRight));
    const foreQ = aim(arm.end.clone().sub(arm.mid), chestRight);
    put('fore' + n, arm.mid, foreQ); const handQ = foreQ.clone().multiply(turn(0, 0, s * 0.5 * onHip)); const forearm = arm.end.clone().sub(arm.mid).normalize();
    for (const { way, side, by, on = 'spine' } of aims) {
      const oq = B[on].quaternion;
      // A wrist only bends so far from the line of the forearm. In a pocket it may bend further, as the hand is out of sight
      const MOST_BEND = lerp(0.75, 1.6, inPocket), to = way.clone().applyQuaternion(oq).normalize(), bent = forearm.angleTo(to); if (bent > MOST_BEND) to.sub(forearm.clone().multiplyScalar(Math.cos(bent))).normalize().multiplyScalar(Math.sin(MOST_BEND)).addScaledVector(forearm, Math.cos(MOST_BEND));
      handQ.slerp(aim(to, side.clone().applyQuaternion(oq)), by);
    } put('hand' + n, arm.end, handQ);
  }
};

export const step = (dt: number) => {
  time += dt; checkPoses();
  const still = calm.matches, life = still ? { ...REST, px: 1.1, proll: 0.04, sroll: -0.05 } : breathe(time), WALL_READY = 0.7;
  if (clip) { clipT += dt; if (clipT >= clip.length) { clip = null; scheduleIdle(); } }
  else if (drifted) { if ((driftLeft -= dt) < 0) { drifted = ''; scheduleIdle(); } }
  else if (!still && !PS2 && !chosen && (nextIdle -= dt) < 0) wander();
  if (starting) wander();
  const name = clip ? lastIdle : chosen === 'lean' && wallUp < WALL_READY && !still ? (doing.startsWith('lean') ? 'lean' : 'still') : chosen || (whyNot(drifted) ? '' : drifted) || 'still'; // checked here, since he may be told to start in a pose before he has his new clothes on. The wall comes up before he leans on it
  const moment = still ? 0 : time, body = clip ? CLIPS[name] && clip.pose(clipT) : POSES[name]?.(moment), arms = clip ? QUICK_GESTURES[name] && clip.pose(clipT) : GESTURES[name]?.(moment), [tipBack, tipIn] = CARRIES[carry];
  let goal: Pose = life;
  if (name !== 'still') { goal = { ...life, ...STANCE, armOut: 0, armSwing: 0, ...body }; if (leg) goal = flipped(goal); goal = { ...goal, tipBack, tipIn, ...arms }; }
  else goal = { ...(leg && !still ? flipped(life) : life), tipBack, tipIn };
  if (CAST) CAST.doing = name;
  if (name === 'still' && PS2) { // stands easy in close-up, so his fists don't cover the clothes
    const guarded = S.close ? 0 : 1, EASE = 6, f = fight(still ? 0 : time); ready = still ? guarded : ready + (guarded - ready) * Math.min(1, dt * EASE);
    for (const k of CHANNELS) goal[k] = lerp(goal[k], f[k], ready);
  }
  const p = glide(`${name} ${hand} ${leg} ${carry}`, goal, dt); stepFeet(p, dt);
  const TURN_SPEED = 9; yaw += (yawGoal - yaw) * Math.min(1, dt * TURN_SPEED);
  root.rotation.y = yaw; moveWall(dt);
  const BLINK_EVERY = 3.7, BLINK_SECONDS = 0.13, open = !calm.matches && time % BLINK_EVERY < BLINK_SECONDS ? 0.06 : 0.5;
  for (const e of eyes) e.scale.y = open;
  pose(p, dt); const held = heldBag(); if (held) holdBag(held); if (umbrellaUp()) holdUmbrella(p.tipBack, p.tipIn);
};
