// Picks the isosurface level that encloses a given fraction of the probability.

import { psi } from './orbitals.js';

/** Samples per axis over [0, E]: the resolution of a (2·GRID − 1)³ lattice over the whole box. */
const GRID = 41;

/**
 * Sample |ψ| on a lattice spanning the view box. The lattice includes the origin, where
 * s orbitals peak, so their peak is found exactly.
 *
 * Every real hydrogen orbital is even or odd in each of x, y and z, so |ψ| is the same in
 * all eight octants. Only the octant x, y, z ≥ 0 is sampled, and each point is weighted by
 * the number of lattice points it stands for: 2 per nonzero coordinate, 1 per zero one.
 *
 * Returns the samples and weights, the sample indices in ascending order of |ψ|,
 * the weighted sum of |ψ|², and the peak |ψ| (refined between lattice points).
 */
export function sampleOrbital(orbital) {
  const E = orbital.extent;
  const coord = i => i / (GRID - 1) * E;
  const count = GRID ** 3;
  const values = new Float32Array(count);
  const weights = new Uint8Array(count);
  let peak = 0;
  let peakAt = [0, 0, 0];
  let total = 0;
  let c = 0;
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      for (let k = 0; k < GRID; k++) {
        const v = Math.abs(psi(orbital, coord(i), coord(j), coord(k)));
        const w = (i ? 2 : 1) * (j ? 2 : 1) * (k ? 2 : 1);
        values[c] = v;
        weights[c] = w;
        if (v > peak) {
          peak = v;
          peakAt = [coord(i), coord(j), coord(k)];
        }
        total += w * v * v;
        c++;
      }
    }
  }
  const order = Uint32Array.from({ length: count }, (_, idx) => idx);
  order.sort((a, b) => values[a] - values[b]);
  peak = refinePeak(orbital, peakAt, E / (GRID - 1));
  return { values, weights, order, total, peak: peak || 1 };
}

/** Climb from `start` to the nearby maximum of |ψ|, halving the step from `step` down to ~1e-6 a₀. */
function refinePeak(orbital, start, step) {
  let at = start;
  let best = Math.abs(psi(orbital, ...at));
  for (; step > 1e-6; step /= 2) {
    let moved = true;
    while (moved) {
      moved = false;
      for (let axis = 0; axis < 3; axis++) {
        for (const sign of [-1, 1]) {
          const next = at.slice();
          next[axis] += sign * step;
          const v = Math.abs(psi(orbital, ...next));
          if (v > best) {
            best = v;
            at = next;
            moved = true;
          }
        }
      }
    }
  }
  return best;
}

/** |ψ| level, as a fraction of the peak, whose isosurface encloses `fraction` of the probability. */
export function isoLevelFor(sample, fraction) {
  const { values, weights, order, total, peak } = sample;
  const target = fraction * total;
  let acc = 0;
  for (let n = order.length - 1; n >= 0; n--) {
    const idx = order[n];
    acc += weights[idx] * values[idx] * values[idx];
    if (acc >= target) return values[idx] / peak;
  }
  return values[order[0]] / peak;
}
