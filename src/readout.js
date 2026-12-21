// Text below the views: the wavefunction formula, isosurface/slice info and ARIA labels.

/** Show whole numbers without decimals, everything else to 2 d.p. */
const formatNumber = q => (Math.abs(q - Math.round(q)) < 1e-6 ? String(Math.round(q)) : q.toFixed(2));

const formatVector = v => v.map(q => (Math.abs(q) < 0.005 ? 0 : q).toFixed(2)).join(', ');

export function updateReadout(els, { orbital, plane, offset, isoLevel, enclosedPercent }) {
  const name = orbital.n + orbital.angular.label;
  const radial = orbital.nodes.map(r => `(${formatNumber(r)} − ρ)`).join('');
  const polynomial = [radial, orbital.angular.factored].filter(Boolean).join(' · ') || '1';
  const normal = formatVector(plane.w);

  els.formula.textContent = `ψ(${name}) ∝ ${polynomial} · e^(−ρ/${orbital.n})`;
  els.offsetValue.textContent = `${offset.toFixed(1)} a₀`;
  els.enclosedValue.textContent = `${enclosedPercent}%`;

  els.info.replaceChildren(
    `Isosurface: |ψ| = ${(isoLevel * 100).toFixed(1)}% of peak, enclosing ${enclosedPercent}% of the probability`,
    document.createElement('br'),
    `Slice normal (${normal}), offset ${offset.toFixed(1)} a₀ · view ±${orbital.extent} a₀`,
  );

  els.sliceBox.setAttribute('aria-label',
    `${name} slice, normal (${normal}). Drag or arrow keys rotate the plane.`);
  els.volumeBox.setAttribute('aria-label',
    `${name} isosurface enclosing ${enclosedPercent}% probability. Drag or arrow keys orbit.`);
}
