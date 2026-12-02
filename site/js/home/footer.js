// Демонстрационная подписка: без сети, хранения и передачи адреса.
export function initFooterSubscription(form) {
  const input = form.querySelector('input');
  const button = form.querySelector('button');
  const status = form.querySelector('[data-footer-status]');
  const preview = event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    status.textContent = 'Демо-подписка: адрес не отправлен и не сохранён.';
    status.hidden = false;
  };
  form.addEventListener('submit', preview);
  button.addEventListener('click', preview);
  form.addEventListener('input', () => { status.hidden = true; });
  input.disabled = false;
  button.disabled = false;
}

const footer = globalThis.document?.querySelector('.site-footer');
if (footer) {
  const form = footer.querySelector('[data-footer-subscribe]');
  if (form) initFooterSubscription(form);
  footer.querySelector('[data-footer-year]').textContent = String(new Date().getFullYear());
}

// Both footer and the sticky mobile action use the same pinned-scene navigation.
export function goToBikeFit({ focus = true } = {}) {
  const story = document.querySelector('#freedom');
  const fit = document.querySelector('#bike-fit');
  if (!story || !fit) return false;
  if (story.dataset.mode === 'motion') {
    const stage = story.querySelector('.ride-story__stage');
    const target = window.scrollY + story.getBoundingClientRect().top + Math.max(0, story.offsetHeight - stage.offsetHeight);
    window.scrollTo({ top: target, behavior: 'instant' });
  } else {
    fit.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
  if (focus) requestAnimationFrame(() => requestAnimationFrame(() => fit.querySelector('input')?.focus({ preventScroll: true })));
  return true;
}
if (globalThis.document) {
  document.addEventListener('click', event => {
    const link = event.target.closest?.('[data-footer-bike-fit]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !document.querySelector('#bike-fit')) return;
    event.preventDefault();
    if (location.hash !== '#bike-fit') history.pushState(null, '', '#bike-fit');
    goToBikeFit();
  });
  if (location.hash === '#bike-fit') {
    const restore = () => requestAnimationFrame(() => requestAnimationFrame(() => goToBikeFit({focus:false})));
    if (document.readyState === 'complete') restore(); else window.addEventListener('load', restore, {once:true});
  }
}
