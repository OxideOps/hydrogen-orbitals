// Pointer-drag and arrow-key rotation for the two viewports.

const KEY_STEP = Math.PI / 36; // 5°

/** Call onMove(dx, dy) with pixel deltas while dragging. */
export function onDrag(el, onMove) {
  let last = null;
  el.addEventListener('pointerdown', e => {
    last = { x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => {
    if (!last) return;
    onMove(e.clientX - last.x, e.clientY - last.y);
    last = { x: e.clientX, y: e.clientY };
  });
  const end = () => {
    last = null;
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

/** Call onRotate(dYaw, dPitch) in radians when an arrow key is pressed on el. */
export function onArrowKeys(el, onRotate) {
  const steps = {
    ArrowLeft: [KEY_STEP, 0],
    ArrowRight: [-KEY_STEP, 0],
    ArrowUp: [0, -KEY_STEP],
    ArrowDown: [0, KEY_STEP],
  };
  el.addEventListener('keydown', e => {
    const step = steps[e.key];
    if (!step) return;
    e.preventDefault();
    onRotate(step[0], step[1]);
  });
}
