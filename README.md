# Hydrogen orbital explorer

Interactive viewer for hydrogen orbitals (n = 1–4): a ray-marched 3D isosurface
with a movable slicing plane, next to the 2D cross-section on that plane.

## Running

The page uses ES modules, so serve it over HTTP instead of opening the file directly:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. There is no build step and nothing to install.

## Layout

```
index.html        markup
css/style.css     styles and light/dark theme
src/
  main.js         entry point: app state, controls, render scheduling
  orbitals.js     orbital table (radial nodes, angular polynomials) and ψ(x, y, z)
  iso.js          picks the isosurface level enclosing a given probability
  geometry.js     slicing-plane and orbit-camera bases
  slice.js        2D cross-section view (WebGL) with node circles
  volume.js       3D isosurface view (WebGL)
  gl.js           WebGL setup and uniforms shared by both views
  shaders.js      GLSL source; ang() is generated from orbitals.js
  overlay.js      overlay canvas helpers and the axis gizmo
  readout.js      formula line, info text and ARIA labels
  input.js        pointer-drag and arrow-key handling
  colors.js       reads the theme colours from the CSS for the shaders and overlays
  vec.js          3-vector helpers
```

To add an orbital, add an entry to `ANGULAR` (and `RADIAL_NODES` / `VIEW_EXTENT`
for a new n) in `src/orbitals.js`. The shaders pick it up from the `glsl` field.

Colours are defined once, as custom properties in `css/style.css`.
