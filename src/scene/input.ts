// Turning him, and the pose buttons.
import { $ } from '../page/controls.ts';
import { CAST } from '../shared/cast.ts';
import { canvas } from './stage.ts';
import { play, turnTo, yawGoal } from './motion.ts';

const setView = (quarter: number) => {
  const goal = quarter * (Math.PI / 2), full = Math.PI * 2; // turn the short way round
  turnTo(goal + Math.round((yawGoal - goal) / full) * full);
};
let drag: { x: number; yaw: number } | null = null;
const DRAG_TURN = 0.011, KEY_TURN = 0.3; // radians per pixel dragged, and per key press
if (CAST) CAST.drag = by => turnTo(yawGoal + by * DRAG_TURN); else {
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, yaw: yawGoal }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (drag) turnTo(drag.yaw + (e.clientX - drag.x) * DRAG_TURN); });
for (const t of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(t, () => { drag = null; });
canvas.addEventListener('keydown', e => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { turnTo(yawGoal + d * KEY_TURN); e.preventDefault(); } });
}
$('bar').addEventListener('click', e => {
  const d = (e.target as Element).closest('button')?.dataset;
  if (d?.view) setView(Number(d.view));
  if (d?.idle) play(d.idle);
});
