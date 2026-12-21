// Small 3-vector helpers; vectors are plain [x, y, z] arrays.

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const scale = (a, s) => a.map(q => q * s);

export const normalize = a => scale(a, 1 / Math.hypot(...a));
