// Pointer-driven inventory parallax. No timers, touch capture or external libraries.
export function inventoryPose(x, y, width, height) {
  const clamp = value => Math.max(-1, Math.min(1, value));
  const nx = width > 0 ? clamp(2 * x / width - 1) : 0;
  const ny = height > 0 ? clamp(2 * y / height - 1) : 0;
  return { x: nx * 8, y: ny * 5 - 4, rx: -ny * 5, ry: nx * 7, shadow: -nx * 4 };
}

export function initCollectionDepth(section) {
  if (!section || typeof window === 'undefined') return;
  const enabled = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let active = null;
  let visual = null;
  function reset() {
    if (active) active.removeAttribute('data-bike-active');
    if (visual) for (const prop of ['--bike-x','--bike-y','--bike-rx','--bike-ry','--shadow-x']) visual.style.removeProperty(prop);
    active = visual = null;
  }
  section.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType !== 'mouse') { reset(); return; }
    const card = event.target.closest('.collection-card');
    if (!card || !section.contains(card)) { reset(); return; }
    if (card !== active) {
      reset();
      visual = card.querySelector('.collection-card__visual--cutout');
      if (!visual) return;
      active = card;
      active.setAttribute('data-bike-active', '');
    }
    const rect = card.getBoundingClientRect();
    const pose = inventoryPose(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
    for (const [prop, value, unit] of [['--bike-x',pose.x,'px'],['--bike-y',pose.y,'px'],['--bike-rx',pose.rx,'deg'],['--bike-ry',pose.ry,'deg'],['--shadow-x',pose.shadow,'px']]) {
      visual.style.setProperty(prop, value.toFixed(2) + unit);
    }
  }, { passive: true });
  section.addEventListener('pointerout', event => {
    if (active && (!event.relatedTarget || !active.contains(event.relatedTarget))) reset();
  });
  section.addEventListener('pointerleave', reset);
  section.addEventListener('pointercancel', reset);
  enabled.addEventListener('change', reset);
  window.addEventListener('blur', reset);
}
