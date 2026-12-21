// 3D isosurface view: a full-screen triangle whose fragment shader ray-marches |ψ|.

import { VOLUME_FRAGMENT } from './shaders.js';
import { createShaderView, setOrbitalUniforms } from './gl.js';
import { fitOverlay, drawAxisGizmo, drawMessage } from './overlay.js';
import { scale } from './vec.js';

/**
 * Rays per CSS pixel along each axis. On a low-density screen each pixel averages a grid of
 * rays to smooth the edges; on a high-density one the pixels are small enough for one ray.
 */
const RAYS_PER_CSS_PIXEL = 2;

/**
 * Create the 3D view. Returns a render function taking:
 *   orbital, camera, plane {u, v, w}, offset (a₀), peak |ψ|, isoLevel (fraction of peak),
 *   colors (see colors.js).
 */
export function createVolumeView(canvas, overlay, box) {
  const view = createShaderView(canvas, VOLUME_FRAGMENT);
  const octx = overlay.getContext('2d');

  function drawSurface(params) {
    const { orbital, camera, plane, offset, isoLevel } = params;
    const { gl, uniform } = view;
    const dpr = window.devicePixelRatio || 1;
    view.resize(box, dpr);
    gl.uniform1i(uniform('uSamples'), Math.max(1, Math.round(RAYS_PER_CSS_PIXEL / dpr)));
    setOrbitalUniforms(view, params);
    gl.uniform3fv(uniform('uCamPos'), camera.pos);
    gl.uniform3fv(uniform('uCamRight'), camera.right);
    gl.uniform3fv(uniform('uCamUp'), camera.up);
    gl.uniform3fv(uniform('uCamForward'), camera.forward);
    gl.uniform3fv(uniform('uPlaneU'), plane.u);
    gl.uniform3fv(uniform('uPlaneV'), plane.v);
    gl.uniform3fv(uniform('uPlaneW'), plane.w);
    gl.uniform1f(uniform('uExtent'), orbital.extent);
    gl.uniform1f(uniform('uIso'), isoLevel);
    gl.uniform1f(uniform('uOffset'), offset);
    view.draw();
  }

  function drawOverlay({ camera, colors }) {
    const dpr = fitOverlay(overlay, box);
    octx.clearRect(0, 0, overlay.width, overlay.height);
    if (!view) drawMessage(octx, dpr, 'WebGL not available', colors.secondary);
    drawAxisGizmo(octx, dpr, camera.right, camera.up, scale(camera.forward, -1), colors.secondary);
  }

  return function render(params) {
    if (view) drawSurface(params);
    drawOverlay(params);
  };
}
