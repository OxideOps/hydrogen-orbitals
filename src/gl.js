// WebGL setup shared by the slice and 3D views: each is one fragment shader drawn
// over a full-screen triangle.

import { VERTEX_SHADER } from './shaders.js';

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('Shader compile failed:', gl.getShaderInfoLog(shader));
  }
  return shader;
}

/**
 * Set up `canvas` to draw `fragmentSource`, enabling the named extensions first.
 * Returns null if WebGL is unavailable or the shader fails to build, otherwise
 *   gl, uniform(name) → location (cached), resize(box, dpr) → canvas size, draw().
 */
export function createShaderView(canvas, fragmentSource, extensions = []) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true });
  if (!gl) return null;
  for (const name of extensions) gl.getExtension(name);

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Program link failed:', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  // One triangle that covers the whole viewport.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const locations = new Map();
  const uniform = name => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name);
  };

  /** Size the square canvas to its container at `dpr`, clear it, and set uResolution. */
  function resize(box, dpr) {
    const size = Math.round(box.clientWidth * dpr);
    if (canvas.width !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    gl.viewport(0, 0, size, size);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniform('uResolution'), size, size);
    return size;
  }

  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  return { gl, uniform, resize, draw };
}

/** Set the uniforms both fragment shaders share: the orbital's ψ and the lobe colours. */
export function setOrbitalUniforms({ gl, uniform }, { orbital, peak, colors }) {
  gl.uniform3fv(uniform('uNodes'), orbital.nodes.concat([0, 0, 0]).slice(0, 3));
  gl.uniform1i(uniform('uNodeCount'), orbital.nodes.length);
  gl.uniform1i(uniform('uL'), orbital.l);
  gl.uniform1i(uniform('uIndex'), orbital.index);
  gl.uniform1f(uniform('uN'), orbital.n);
  gl.uniform1f(uniform('uInvPeak'), 1 / peak);
  gl.uniform3fv(uniform('uPositive'), colors.positive);
  gl.uniform3fv(uniform('uNegative'), colors.negative);
}
