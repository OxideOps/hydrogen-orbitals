// Helpers for the 2D overlay canvases drawn on top of each view.

import { dot } from './vec.js';

const AXES = [
  ['x', [1, 0, 0]],
  ['y', [0, 1, 0]],
  ['z', [0, 0, 1]],
];

/** Size a square overlay canvas to its container at device resolution; returns the pixel ratio. */
export function fitOverlay(canvas, box) {
  const dpr = window.devicePixelRatio || 1;
  const size = Math.round(box.clientWidth * dpr);
  if (canvas.width !== size) {
    canvas.width = size;
    canvas.height = size;
  }
  return dpr;
}

/**
 * Draw an xyz axis gizmo in the lower-left corner. `right`, `up` and `toward` are the
 * screen axes in world space; axes pointing away from the viewer are drawn faded.
 */
export function drawAxisGizmo(ctx, dpr, right, up, toward, color) {
  const size = ctx.canvas.width;
  const cx = 30 * dpr;
  const cy = size - 30 * dpr;
  const len = 20 * dpr;
  const labelAt = len + 9 * dpr;

  ctx.font = `${12 * dpr}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5 * dpr;

  for (const [name, axis] of AXES) {
    const px = dot(axis, right);
    const py = dot(axis, up);
    const pz = dot(axis, toward);
    ctx.globalAlpha = pz < -0.05 ? 0.4 : 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + px * len, cy - py * len);
    ctx.stroke();
    ctx.fillText(name, cx + px * labelAt, cy - py * labelAt);
  }
  ctx.globalAlpha = 1;
}

/** Draw a line of text in the middle of the canvas, e.g. when WebGL is unavailable. */
export function drawMessage(ctx, dpr, text, color) {
  ctx.fillStyle = color;
  ctx.font = `${13 * dpr}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, ctx.canvas.width / 2, ctx.canvas.height / 2);
}
