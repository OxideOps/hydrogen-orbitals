// Theme colours, read from the custom properties in css/style.css (their only definition).

const probe = document.createElement('canvas').getContext('2d');

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Any CSS colour as [r, g, b] in 0–1, via the canvas's colour parser. */
function toRgb(css) {
  probe.fillStyle = '#000';
  probe.fillStyle = css;
  const s = probe.fillStyle; // normalised to "#rrggbb", or "rgba(r, g, b, a)" if translucent
  if (s[0] === '#') return [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
  return s.match(/[\d.]+/g).slice(0, 3).map(q => q / 255);
}

/**
 * The current theme's colours: lobe and outline colours as [r, g, b] in 0–1 for the shaders,
 * and the secondary text colour as a CSS string for the overlay canvases.
 */
export function readColors() {
  return {
    positive: toRgb(cssVar('--positive')),
    negative: toRgb(cssVar('--negative')),
    contour: toRgb(cssVar('--contour')),
    secondary: cssVar('--text-secondary') || '#888',
  };
}
