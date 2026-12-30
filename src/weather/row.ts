// The men, standing side by side in one 3D scene that fills the page. Links on the page, one over each man, decide where he stands.
import { type Cast, type Labeling } from '../shared/cast.ts';
import { type Change, type Handoff, type Light, type Sky } from '../shared/handoff.ts';
import { clamp, lerp } from '../shared/math.ts';

/** Runs the fitting room's script for one man, and the markup of its page. Both are added by build.mjs. */
declare const play: (cast: Cast) => void, ROOM: string;
/** The same version the other pages load. */
const loadThree = new Promise<void>((loaded, failed) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'; s.onload = () => loaded(); s.onerror = () => failed(new Error('three.js did not load')); document.head.append(s); });
loadThree.catch(() => {}); // whoever asks for the row hears about it

/** In inches: how much of the page a man's space covers, and how far up it the horizon is. weather.template goes by the same numbers. */
const BOX_TALL = 92, HORIZON = 28;
interface Man extends Cast { link: HTMLElement; started: boolean; dressed: boolean; /** Whether it is his turn to get dressed. */ on: boolean; next?: Change }

export const makeRow = async (canvas: HTMLCanvasElement, links: HTMLElement[], isBusy: () => boolean, told: (i: number, dressing: number, turn?: number) => void) => {
  await loadThree; THREE.ColorManagement.legacyMode = false;
  const SHARPEST = 2, EYE = 24, FOV = 20; // the eye is as high as the horizon, in inches
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }), world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 10, 3000);
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setPixelRatio(Math.min(devicePixelRatio, SHARPEST));
  const ground = new THREE.HemisphereLight('#fff', '#fff', 0.6), key = new THREE.DirectionalLight('#fff', 1), rim = new THREE.DirectionalLight('#fff', 0.6), MIDDLE = 30;
  key.target.position.set(0, MIDDLE, 0); key.castShadow = true; key.shadow.mapSize.setScalar(2048); key.shadow.normalBias = 0.25; key.shadow.radius = 5; rim.position.set(70, 60, -80); world.add(ground, key, key.target, rim);
  const FAR = 2400, shade = new THREE.ShadowMaterial({ color: '#2a0d26', depthWrite: false }), floor = new THREE.Mesh(new THREE.PlaneGeometry(FAR, FAR).rotateX(-Math.PI / 2), shade); floor.receiveShadow = true; world.add(floor);

  let w = 1, h = 1, inch = 1, far = 1;
  const aim = (x = 0, y = 0, wide = w, tall = h) => camera.setViewOffset(w, h, x, y + HORIZON * inch - h / 2, wide, tall); // level, and shifted so that the horizon lands where the page draws it
  /** Stands everyone behind his link. Those further from the middle are a little closer, in an arc. */
  const arrange = () => {
    const wide = canvas.clientWidth, tall = canvas.clientHeight, size = men[0].box.getBoundingClientRect().height / BOX_TALL; if (!wide || !tall || !size) return;
    if (wide !== w || tall !== h || size !== inch) {
      w = wide; h = tall; inch = size; renderer.setSize(w, h, false); camera.aspect = w / h; far = h / inch / 2 / Math.tan((FOV * Math.PI) / 360); camera.position.set(0, EYE, far); aim();
      const SPARE = 45, reach = w / inch / 2 + SPARE; Object.assign(key.shadow.camera, { left: -reach, right: reach, top: 90, bottom: -90, near: -reach, far: 300 + reach }); key.shadow.camera.updateProjectionMatrix();
    }
    const CLOSER = 14, END = 0.4, HALF_BOX = 31; // inches the ends come forward, and where the ends are, as a part of the page's width
    for (const m of men) { const r = m.link.getBoundingClientRect(), off = r.left + r.width / 2 - w / 2, z = CLOSER * Math.min(1, Math.abs(off) / (END * w)) ** 2; m.place.position.set((off / inch) * (1 - z / far), 0, z); m.place.visible = m.dressed && Math.abs(off) < w / 2 + HALF_BOX * inch; }
  };
  const men: Man[] = links.map((link, i) => {
    const place = new THREE.Group(), box = link.querySelector('div')!; world.add(place);
    return { renderer, world, camera, ground, key, rim, shade, place, link, box, page: new DOMParser().parseFromString(ROOM, 'text/html'), outfit: { wear: {} }, started: false, dressed: false, on: false,
      cropped: draw => { const { left, top, width, height } = box.getBoundingClientRect(); aim(left, top, width, height); try { draw(); } finally { aim(); } },
      others: () => men.flatMap((m, k) => k !== i && m.doing ? [m.doing] : []),
      tell: (dressing, turn) => { if (dressing === 1) { men[i].dressed = true; men[i].on = false; arrange(); renderer.render(world, camera); /* so the graphics card has everything of his before anyone sees him */ } told(i, dressing, turn); } };
  });

  // Rain and snow in front of them. What falls behind them is drawn by sky.ts
  /** How many, across a page 180 inches wide. */ const FRONT: Partial<Record<Sky, number>> = { drizzle: 60, rain: 150, storm: 220, snow: 110 }, TOP = 130, NEAREST = 80, CLEAR_OF_THEM = 24, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dot = document.createElement('canvas'); dot.width = dot.height = 32; { const c = dot.getContext('2d')!; c.fillStyle = '#fff'; c.arc(16, 16, 15, 0, 7); c.fill(); }
  const streaks = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide })), flakes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 1, transparent: true, opacity: 0.9, depthWrite: false }));
  let drops: { x: number; y: number; z: number; turn: number }[] = [], snowing = false; for (const o of [streaks, flakes]) { o.frustumCulled = o.visible = false; world.add(o); }
  const fall = (sky: Sky) => {
    arrange(); const USUAL_WIDE = 180, many = Math.round(((FRONT[sky] ?? 0) * w) / inch / USUAL_WIDE); drops = calm.matches ? [] : Array.from({ length: many }, () => ({ x: Math.random() - 0.5, y: Math.random() * TOP, z: lerp(CLEAR_OF_THEM, NEAREST, Math.random()), turn: Math.random() * 7 })); snowing = sky === 'snow'; streaks.visible = !!drops.length && !snowing; flakes.visible = !!drops.length && snowing;
    (snowing ? flakes : streaks).geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(drops.length * (snowing ? 3 : 18)), 3));
  };
  const pour = (now: number, dt: number) => {
    if (!drops.length) return; const SPEED = snowing ? 11 : 230, LONG = 5.5, THIN = 0.07, SLANT = 0.16, wide = w / inch, at = (snowing ? flakes : streaks).geometry.attributes.position; // in inches, and inches a second
    drops.forEach((d, i) => {
      d.y -= SPEED * dt; d.x -= snowing ? 0 : (SPEED * SLANT * dt) / wide; if (d.y < -LONG) { d.y += TOP; d.x = Math.random() * 1.15 - 0.5; } const x = d.x * wide, { y, z } = d;
      if (snowing) at.setXYZ(i, x + 2 * Math.sin(now / 1100 + d.turn), y, z);
      else { const a = [x - THIN, y, z], b = [x + THIN, y, z], up = x + LONG * SLANT; (at.array as Float32Array).set([...a, ...b, up + THIN, y + LONG, z, ...a, up + THIN, y + LONG, z, up - THIN, y + LONG, z], i * 18); }
    });
    at.needsUpdate = true;
  };

  // While one has his clothes named the rest step back: everything is drawn, faded, and then he is drawn again on top.
  let named: Man | null = null, singled: Man | null = null, faded = 0;
  const veil = new THREE.Scene(), veilMat = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcAlphaFactor }); veil.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), veilMat)); const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  const draw = (dt: number) => {
    const FAINT = 0.25, QUICK = 7; faded = clamp(faded + (named ? dt : -dt) * QUICK); singled = named ?? (faded ? singled : null);
    renderer.render(world, camera); if (!singled || !faded) return;
    veilMat.opacity = lerp(1, FAINT, faded); renderer.autoClear = renderer.shadowMap.autoUpdate = false; const shown = [floor, streaks, flakes, ...men.filter(m => m !== singled).map(m => m.place)].filter(o => o.visible);
    try { renderer.render(veil, flat); renderer.clearDepth(); for (const o of shown) o.visible = false; renderer.render(world, camera); } finally { for (const o of shown) o.visible = true; renderer.autoClear = renderer.shadowMap.autoUpdate = true; }
  };

  let drawn = performance.now(); const EACH_MS = 1000 / 30, EARLY_MS = 2, LONGEST_S = 0.05;
  renderer.setAnimationLoop(now => {
    const due = now - drawn >= EACH_MS - EARLY_MS, dressing = men.filter(m => m.on); if (!due && !dressing.length) return;
    for (const m of dressing) { if (m.next && m.change) { m.change(m.next); m.next = undefined; } m.move?.(now); }
    if (!due) return; const dt = Math.min(LONGEST_S, (now - drawn) / 1000); drawn = now; if (isBusy()) return;
    arrange(); for (const m of men) if (m.place.visible) m.move?.(now); pour(now, dt); draw(dt);
  });
  const everyone = (to: Change) => { for (const m of men) m.change?.(to); };
  return {
    /** Has one get dressed, out of sight. Once he has been, he only changes, which is much quicker. */
    wear: (i: number, outfit: Handoff) => { const m = men[i]; m.dressed = m.place.visible = false; m.on = true; if (m.started) m.next = { outfit }; else { m.started = true; m.outfit = outfit; play(m); } },
    /** Drops whatever anyone was getting dressed for. */ halt: () => { for (const m of men) m.on = false; },
    rest: (resting: boolean) => everyone({ resting }), strike: () => everyone({ strike: true }), light: (light: Light) => everyone({ light }), fall,
    drag: (i: number, by: number) => men[i].drag?.(by),
    label: (i: number, how: Labeling | null) => { const m = men[i]; m.label?.(how); if (how) named = m; else if (named === m) named = null; },
  };
};
