// GLSL for the two WebGL views: the 2D slice and the ray-marched 3D isosurface.

import { ANGULAR } from './orbitals.js';

/** ang(p): the angular polynomial selected by (uL, uIndex), generated from ANGULAR. */
function angularFunction() {
  const branches = ANGULAR.flatMap((orbitals, l) =>
    orbitals.map((a, i) => `  if (uL == ${l} && uIndex == ${i}) return ${a.glsl};`),
  );
  return [
    'float ang(vec3 p) {',
    '  float x = p.x, y = p.y, z = p.z;',
    ...branches,
    '  return 0.;',
    '}',
  ].join('\n');
}

export const VERTEX_SHADER = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0., 1.); }
`;

/** Shared by both fragment shaders: ψ of the current orbital and the lobe colours (see gl.js). */
const COMMON = `
precision highp float;

uniform vec2 uResolution;
uniform vec3 uNodes;                     // radial node radii; first uNodeCount are used
uniform int uNodeCount, uL, uIndex;
uniform float uN, uInvPeak;
uniform vec3 uPositive, uNegative;       // lobe colours

${angularFunction()}

// ψ as a fraction of its peak |ψ|.
float psi(vec3 p) {
  float r = length(p);
  float radial = 1.;
  if (uNodeCount > 0) radial *= uNodes.x - r;
  if (uNodeCount > 1) radial *= uNodes.y - r;
  if (uNodeCount > 2) radial *= uNodes.z - r;
  return radial * ang(p) * exp(-r / uN) * uInvPeak;
}

vec3 lobeColor(float s) {
  return s >= 0. ? uPositive : uNegative;
}
`;

/** The cross-section on the slicing plane, with the isosurface outline traced where |ψ| = uIso. */
export const SLICE_FRAGMENT = `
#extension GL_OES_standard_derivatives : enable
${COMMON}
uniform vec3 uPlaneU, uPlaneV, uPlaneW;  // slicing plane axes and normal
uniform float uExtent, uOffset, uIso;
uniform vec3 uContour;
uniform bool uShowOutline;
uniform float uLineWidth;                // outline width in device pixels

void main() {
  vec2 sc = (gl_FragCoord.xy / uResolution) * 2. - 1.;
  vec3 p = (sc.x * uPlaneU + sc.y * uPlaneV) * uExtent + uOffset * uPlaneW;
  float v = psi(p);
  float alpha = sqrt(min(abs(v), 1.));
  vec3 color = lobeColor(v) * alpha;     // premultiplied

#ifdef GL_OES_standard_derivatives
  if (uShowOutline) {
    // Distance to the |ψ| = uIso contour in pixels, from the screen-space gradient.
    float f = abs(v) - uIso;
    float distance = abs(f) / max(length(vec2(dFdx(f), dFdy(f))), 1e-6);
    float line = clamp(uLineWidth * .5 + .5 - distance, 0., 1.);
    color = uContour * line + color * (1. - line);
    alpha = line + alpha * (1. - line);
  }
#endif

  gl_FragColor = vec4(color, alpha);
}
`;

/** The isosurface |ψ| = uIso, with the slicing plane drawn translucently in front of it. */
export const VOLUME_FRAGMENT = `
${COMMON}
uniform vec3 uCamPos, uCamRight, uCamUp, uCamForward;
uniform vec3 uPlaneU, uPlaneV, uPlaneW;  // slicing plane axes and normal
uniform float uExtent, uIso, uOffset;
uniform int uSamples;                    // rays per pixel along each axis, averaged to smooth edges

const int MAX_SAMPLES = 4;               // GLSL ES 1.0 loops need a constant bound
const int MARCH_STEPS = 200;
const int BISECT_STEPS = 7;
const float FOV_SCALE = .36;

// Positive inside the isosurface.
float field(vec3 p) {
  return abs(psi(p)) - uIso;
}

vec3 surfaceNormal(vec3 p) {
  float e = uExtent * .004;
  vec3 g = vec3(
    abs(psi(p + vec3(e, 0, 0))) - abs(psi(p - vec3(e, 0, 0))),
    abs(psi(p + vec3(0, e, 0))) - abs(psi(p - vec3(0, e, 0))),
    abs(psi(p + vec3(0, 0, e))) - abs(psi(p - vec3(0, 0, e))));
  return -normalize(g);
}

// Premultiplied colour seen along the ray through screen point sc (−1 … 1).
vec4 shade(vec2 sc) {
  vec3 rd = normalize(uCamForward + (sc.x * uCamRight + sc.y * uCamUp) * FOV_SCALE);
  vec3 ro = uCamPos;

  vec3 surfColor = vec3(0.);
  float surfAlpha = 0.;
  float tHit = 1e9;

  // March through the bounding sphere looking for the first outside -> inside crossing.
  float b = dot(ro, rd);
  float h = b * b - (dot(ro, ro) - uExtent * uExtent);
  if (h > 0.) {
    float t0 = -b - sqrt(h), t1 = -b + sqrt(h);
    float dt = (t1 - t0) / float(MARCH_STEPS);
    float t = t0;
    float fPrev = field(ro + rd * t);
    for (int i = 0; i < MARCH_STEPS; i++) {
      float tNext = t + dt;
      float fNext = field(ro + rd * tNext);
      if (fPrev < 0. && fNext >= 0.) {
        float lo = t, hi = tNext;
        for (int k = 0; k < BISECT_STEPS; k++) {
          float mid = .5 * (lo + hi);
          if (field(ro + rd * mid) < 0.) lo = mid; else hi = mid;
        }
        tHit = hi;
        surfAlpha = 1.;
        break;
      }
      t = tNext;
      fPrev = fNext;
    }

    if (surfAlpha > 0.) {
      vec3 p = ro + rd * tHit;
      float s = psi(p);
      vec3 n = surfaceNormal(p);
      vec3 light = normalize(-rd * .6 + uCamUp * .6 + uCamRight * .3);
      float diffuse = max(dot(n, light), 0.);
      float spec = pow(max(dot(reflect(-light, n), -rd), 0.), 24.);
      surfColor = lobeColor(s) * (.28 + .72 * diffuse) + vec3(.18 * spec);
    }
  }

  vec3 outColor = surfColor * surfAlpha;
  float outAlpha = surfAlpha;

  // Translucent slicing plane, composited over the surface when it is in front.
  float dn = dot(rd, uPlaneW);
  if (abs(dn) > 1e-4) {
    float tp = dot(uOffset * uPlaneW - ro, uPlaneW) / dn;
    vec3 pp = ro + rd * tp;
    float reach = max(abs(dot(pp, uPlaneU)), abs(dot(pp, uPlaneV)));
    if (tp > 0. && reach <= uExtent && tp < tHit) {
      float v = psi(pp);
      float m = sqrt(min(abs(v), 1.));
      vec3 pc = mix(vec3(.55), lobeColor(v), m);
      float pa = .16 + .4 * m;
      if (reach > uExtent * .985) {  // frame
        pc = vec3(.5);
        pa = .85;
      }
      outColor = pc * pa + outColor * (1. - pa);
      outAlpha = pa + outAlpha * (1. - pa);
    }
  }

  return vec4(outColor, outAlpha);
}

void main() {
  vec4 sum = vec4(0.);
  float n = float(uSamples);
  for (int i = 0; i < MAX_SAMPLES; i++) {
    if (i >= uSamples) break;
    for (int j = 0; j < MAX_SAMPLES; j++) {
      if (j >= uSamples) break;
      vec2 sub = (vec2(float(i), float(j)) + .5) / n - .5;
      sum += shade((gl_FragCoord.xy + sub) / uResolution * 2. - 1.);
    }
  }
  gl_FragColor = sum / (n * n);
}
`;
