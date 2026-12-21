// Entry point: wires the controls to the slice view, 3D view and readout.

import { ANGULAR, SUBSHELL_LETTERS, makeOrbital } from './orbitals.js';
import { sampleOrbital, isoLevelFor } from './iso.js';
import { planeBasis, cameraBasis } from './geometry.js';
import { createSliceView } from './slice.js';
import { createVolumeView } from './volume.js';
import { updateReadout } from './readout.js';
import { onDrag, onArrowKeys } from './input.js';
import { readColors } from './colors.js';

const DRAG_RADIANS_PER_PIXEL = 0.01;
const CAMERA_PITCH_LIMIT = 1.5;

const $ = id => document.getElementById(id);

const ui = {
  n: $('n-select'),
  l: $('l-select'),
  orbital: $('orbital-select'),
  enclosed: $('enclosed'),
  offset: $('offset'),
  showOutline: $('show-outline'),
  outlineLegend: $('outline-legend'),
  sliceBox: $('slice-box'),
  volumeBox: $('volume-box'),
};

const readoutEls = {
  formula: $('formula'),
  info: $('info'),
  offsetValue: $('offset-value'),
  enclosedValue: $('enclosed-value'),
  sliceBox: ui.sliceBox,
  volumeBox: ui.volumeBox,
};

const state = {
  planeYaw: 0,
  planePitch: 0,
  camYaw: 0.7,
  camPitch: 0.35,
  sample: null, // |ψ| samples of the current orbital, see iso.js
  isoLevel: 0.1,
};

const renderSlice = createSliceView($('slice-canvas'), $('slice-overlay'), ui.sliceBox);
const renderVolume = createVolumeView($('volume-canvas'), $('volume-overlay'), ui.volumeBox);

const clampPitch = p => Math.max(-CAMERA_PITCH_LIMIT, Math.min(CAMERA_PITCH_LIMIT, p));

function currentOrbital() {
  return makeOrbital(+ui.n.value, +ui.l.value, +ui.orbital.value);
}

function updateIsoLevel() {
  state.isoLevel = isoLevelFor(state.sample, +ui.enclosed.value / 100);
}

function resampleOrbital() {
  state.sample = sampleOrbital(currentOrbital());
  updateIsoLevel();
}

function renderAll() {
  const orbital = currentOrbital();
  const plane = planeBasis(state.planeYaw, state.planePitch);
  const camera = cameraBasis(orbital.extent, state.camYaw, state.camPitch);
  const offset = +ui.offset.value * orbital.extent;
  const colors = readColors();
  const common = { orbital, plane, offset, peak: state.sample.peak, isoLevel: state.isoLevel, colors };

  renderSlice({ ...common, showOutline: ui.showOutline.checked });
  renderVolume({ ...common, camera });
  updateReadout(readoutEls, { ...common, enclosedPercent: ui.enclosed.value });
}

let frame = 0;
function schedule() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(renderAll);
}

// --- Orbital pickers ---

function onOrbitalChange() {
  resampleOrbital();
  renderAll();
}

function populateOrbitals() {
  const l = +ui.l.value;
  ui.orbital.replaceChildren(...ANGULAR[l].map((a, i) => new Option(a.label, i)));
  onOrbitalChange();
}

/** Rebuild the ℓ picker for the current n, keeping `preferredL` if still valid. */
function populateL(preferredL = +ui.l.value || 0) {
  const n = +ui.n.value;
  const keep = Math.min(preferredL, n - 1);
  const options = [];
  for (let l = 0; l < n; l++) {
    options.push(new Option(`${l} (${SUBSHELL_LETTERS[l]})`, l, false, l === keep));
  }
  ui.l.replaceChildren(...options);
  populateOrbitals();
}

ui.n.addEventListener('change', () => populateL());
ui.l.addEventListener('change', populateOrbitals);
ui.orbital.addEventListener('change', onOrbitalChange);

// --- Sliders, toggles and plane presets ---

ui.offset.addEventListener('input', schedule);

ui.enclosed.addEventListener('input', () => {
  updateIsoLevel();
  schedule();
});

ui.showOutline.addEventListener('change', () => {
  ui.outlineLegend.hidden = !ui.showOutline.checked;
  schedule();
});

const PLANE_PRESETS = {
  'plane-xz': [0, 0],
  'plane-yz': [Math.PI / 2, 0],
  'plane-xy': [0, -Math.PI / 2],
};
for (const [id, [yaw, pitch]] of Object.entries(PLANE_PRESETS)) {
  $(id).addEventListener('click', () => {
    state.planeYaw = yaw;
    state.planePitch = pitch;
    schedule();
  });
}

// --- Rotation by drag and keyboard ---

function rotatePlane(dYaw, dPitch) {
  state.planeYaw += dYaw;
  state.planePitch += dPitch;
}

function rotateCamera(dYaw, dPitch) {
  state.camYaw += dYaw;
  state.camPitch = clampPitch(state.camPitch + dPitch);
}

onDrag(ui.sliceBox, (dx, dy) => {
  rotatePlane(-dx * DRAG_RADIANS_PER_PIXEL, dy * DRAG_RADIANS_PER_PIXEL);
  schedule();
});

onDrag(ui.volumeBox, (dx, dy) => {
  rotateCamera(-dx * DRAG_RADIANS_PER_PIXEL, dy * DRAG_RADIANS_PER_PIXEL);
  schedule();
});

onArrowKeys(ui.sliceBox, (dYaw, dPitch) => {
  rotatePlane(dYaw, dPitch);
  schedule();
});

onArrowKeys(ui.volumeBox, (dYaw, dPitch) => {
  rotateCamera(dYaw, dPitch);
  schedule();
});

window.addEventListener('resize', schedule);
// The views read their colours from the CSS theme, so redraw when it flips light/dark.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', schedule);

// Start on 3p_z.
populateL(1);
