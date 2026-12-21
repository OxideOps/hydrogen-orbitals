// Slicing-plane and camera orientation.

import { cross, normalize, scale } from './vec.js';

/** Camera distance from the origin, in multiples of the view extent. */
const CAMERA_DISTANCE = 3.2;

/**
 * Orthonormal basis of the slicing plane: in-plane axes u (right) and v (up), and normal w.
 * At yaw = pitch = 0 this is the xz plane, seen from −y.
 */
export function planeBasis(yaw, pitch) {
  const ca = Math.cos(yaw), sa = Math.sin(yaw);
  const cb = Math.cos(pitch), sb = Math.sin(pitch);
  // Rotate about x by pitch, then about z by yaw.
  const rotate = ([x, y, z]) => {
    const y1 = y * cb - z * sb;
    const z1 = y * sb + z * cb;
    return [x * ca - y1 * sa, x * sa + y1 * ca, z1];
  };
  return { u: rotate([1, 0, 0]), v: rotate([0, 0, 1]), w: rotate([0, -1, 0]) };
}

/** Orbit camera looking at the origin, with z up. */
export function cameraBasis(extent, yaw, pitch) {
  const pos = scale(
    [Math.cos(pitch) * Math.sin(yaw), -Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch)],
    CAMERA_DISTANCE * extent,
  );
  const forward = normalize(scale(pos, -1));
  const right = normalize(cross(forward, [0, 0, 1]));
  const up = cross(right, forward);
  return { pos, forward, right, up };
}
