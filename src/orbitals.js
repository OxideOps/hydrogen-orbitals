// Hydrogen orbital definitions and the (unnormalised) real wavefunction.
// Distances are in Bohr radii (a₀).

const SQRT3 = Math.sqrt(3);
const SQRT5 = Math.sqrt(5);
const cosDeg = deg => Math.cos(deg * Math.PI / 180);

/** Radii where the radial polynomial vanishes (the radial nodes), keyed by "n,l". */
export const RADIAL_NODES = {
  '1,0': [],
  '2,0': [2],
  '2,1': [],
  '3,0': [(9 - 3 * SQRT3) / 2, (9 + 3 * SQRT3) / 2],
  '3,1': [6],
  '3,2': [],
  '4,0': [8 + 8 * cosDeg(140), 8 + 8 * cosDeg(260), 8 + 8 * cosDeg(20)],
  '4,1': [10 - 2 * SQRT5, 10 + 2 * SQRT5],
  '4,2': [12],
  '4,3': [],
};

export const SUBSHELL_LETTERS = 'spdf';

/** Half-width (a₀) of the viewing box for each n (index n − 1). */
export const VIEW_EXTENT = [6, 14, 26, 40];

/**
 * Real angular factors as Cartesian polynomials (they carry the r^ℓ factor), indexed [ℓ][i].
 *   label    – orbital name shown in the picker
 *   factored – human-readable factored form for the formula line
 *   fn       – the polynomial, used on the CPU
 *   glsl     – the same polynomial in GLSL, compiled into the fragment shader
 */
export const ANGULAR = [
  [
    { label: 's', factored: '', fn: () => 1, glsl: '1.' },
  ],
  [
    { label: 'p_z', factored: 'z', fn: (x, y, z) => z, glsl: 'z' },
    { label: 'p_x', factored: 'x', fn: (x, y, z) => x, glsl: 'x' },
    { label: 'p_y', factored: 'y', fn: (x, y, z) => y, glsl: 'y' },
  ],
  [
    { label: 'd_z²', factored: '(√3z − r)(√3z + r)', fn: (x, y, z) => 2 * z * z - x * x - y * y, glsl: '2.*z*z - x*x - y*y' },
    { label: 'd_xz', factored: 'x·z', fn: (x, y, z) => x * z, glsl: 'x*z' },
    { label: 'd_yz', factored: 'y·z', fn: (x, y, z) => y * z, glsl: 'y*z' },
    { label: 'd_xy', factored: 'x·y', fn: (x, y, z) => x * y, glsl: 'x*y' },
    { label: 'd_x²−y²', factored: '(x − y)(x + y)', fn: (x, y, z) => x * x - y * y, glsl: 'x*x - y*y' },
  ],
  [
    { label: 'f_z³', factored: 'z(√5z − √3r)(√5z + √3r)', fn: (x, y, z) => z * (2 * z * z - 3 * x * x - 3 * y * y), glsl: 'z*(2.*z*z - 3.*x*x - 3.*y*y)' },
    { label: 'f_xz²', factored: 'x(√5z − r)(√5z + r)', fn: (x, y, z) => x * (4 * z * z - x * x - y * y), glsl: 'x*(4.*z*z - x*x - y*y)' },
    { label: 'f_yz²', factored: 'y(√5z − r)(√5z + r)', fn: (x, y, z) => y * (4 * z * z - x * x - y * y), glsl: 'y*(4.*z*z - x*x - y*y)' },
    { label: 'f_z(x²−y²)', factored: 'z(x − y)(x + y)', fn: (x, y, z) => z * (x * x - y * y), glsl: 'z*(x*x - y*y)' },
    { label: 'f_xyz', factored: 'x·y·z', fn: (x, y, z) => x * y * z, glsl: 'x*y*z' },
    { label: 'f_x(x²−3y²)', factored: 'x(x − √3y)(x + √3y)', fn: (x, y, z) => x * (x * x - 3 * y * y), glsl: 'x*(x*x - 3.*y*y)' },
    { label: 'f_y(3x²−y²)', factored: 'y(√3x − y)(√3x + y)', fn: (x, y, z) => y * (3 * x * x - y * y), glsl: 'y*(3.*x*x - y*y)' },
  ],
];

/** Bundle everything the renderers need to know about orbital (n, ℓ, i). */
export function makeOrbital(n, l, index) {
  return {
    n,
    l,
    index,
    angular: ANGULAR[l][index],
    nodes: RADIAL_NODES[`${n},${l}`],
    extent: VIEW_EXTENT[n - 1],
  };
}

/** Unnormalised real wavefunction ψ at (x, y, z). */
export function psi(orbital, x, y, z) {
  const r = Math.hypot(x, y, z);
  let radial = 1;
  for (const node of orbital.nodes) radial *= node - r;
  return radial * orbital.angular.fn(x, y, z) * Math.exp(-r / orbital.n);
}
