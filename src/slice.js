// 2D cross-section of ψ on the slicing plane, drawn by a fragment shader.

import { SLICE_FRAGMENT } from './shaders.js';
import { createShaderView, setOrbitalUniforms } from './gl.js';
import { fitOverlay, drawAxisGizmo, drawMessage } from './overlay.js';

/** Width of the isosurface outline, in CSS pixels. */
const OUTLINE_WIDTH = 1.5;

/**
 * Create the slice view. Returns a render function taking:
 *   orbital, plane {u, v, w}, offset (a₀ along w), peak |ψ|,
 *   isoLevel (fraction of peak), showOutline, colors (see colors.js).
 */
export function createSliceView(canvas, overlay, box) {
  // Derivatives give the outline its constant on-screen width.
  const view = createShaderView(canvas, SLICE_FRAGMENT, ['OES_standard_derivatives']);
  const octx = overlay.getContext('2d');

  function drawField(params) {
    const { orbital, plane, offset, isoLevel, showOutline, colors } = params;
    const { gl, uniform } = view;
    const dpr = window.devicePixelRatio || 1;
    view.resize(box, dpr);
    setOrbitalUniforms(view, params);
    gl.uniform3fv(uniform('uPlaneU'), plane.u);
    gl.uniform3fv(uniform('uPlaneV'), plane.v);
    gl.uniform3fv(uniform('uPlaneW'), plane.w);
    gl.uniform1f(uniform('uExtent'), orbital.extent);
    gl.uniform1f(uniform('uOffset'), offset);
    gl.uniform1f(uniform('uIso'), isoLevel);
    gl.uniform1i(uniform('uShowOutline'), showOutline ? 1 : 0);
    gl.uniform1f(uniform('uLineWidth'), OUTLINE_WIDTH * dpr);
    gl.uniform3fv(uniform('uContour'), colors.contour);
    view.draw();
  }

  function drawOverlay({ orbital, plane, offset, colors }) {
    const dpr = fitOverlay(overlay, box);
    const size = overlay.width;
    const center = size / 2;
    const pxPerUnit = center / orbital.extent;
    octx.clearRect(0, 0, size, size);

    if (view) {
      // Radial nodes are spheres; each cuts the plane in a circle of radius √(r² − d²).
      octx.setLineDash([4 * dpr, 4 * dpr]);
      octx.lineWidth = dpr;
      octx.strokeStyle = colors.secondary;
      for (const r of orbital.nodes) {
        if (r <= Math.abs(offset)) continue;
        octx.beginPath();
        octx.arc(center, center, Math.sqrt(r * r - offset * offset) * pxPerUnit, 0, 2 * Math.PI);
        octx.stroke();
      }
      octx.setLineDash([]);
    } else {
      drawMessage(octx, dpr, 'WebGL not available', colors.secondary);
    }

    drawAxisGizmo(octx, dpr, plane.u, plane.v, plane.w, colors.secondary);
  }

  return function render(params) {
    if (view) drawField(params);
    drawOverlay(params);
  };
}
