// Shared mobile call/appointment panel: only while scrolling between hero and footer.
export function shouldShowMobileActions({ mobile, y, footerTop, viewport, blocked = false }) {
  return mobile && y > 0 && footerTop > viewport && !blocked;
}
export function initMobileActions(panel) {
  const footer = document.querySelector('.site-footer');
  const media = matchMedia('(max-width: 1080px)');
  let raf = 0;
  function update() {
    raf = 0;
    const blocked = document.body.classList.contains('header-menu-open') ||
      !!document.querySelector('.site-header--search-open, dialog[open]') ||
      !!document.activeElement?.matches('input, textarea, select, [contenteditable="true"]') ||
      (document.body.dataset.introState && document.body.dataset.introState !== 'complete');
    const visible = shouldShowMobileActions({mobile: media.matches, y: window.scrollY, footerTop: footer?.getBoundingClientRect().top ?? Infinity, viewport: window.innerHeight, blocked});
    panel.classList.toggle('is-visible', visible);
    panel.inert = !visible;
    panel.setAttribute('aria-hidden', String(!visible));
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule, {passive:true});
  if (media.addEventListener) media.addEventListener('change', schedule);
  else media.addListener(schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  document.addEventListener('focusin', schedule);
  document.addEventListener('focusout', schedule);
  const observer = new MutationObserver(schedule);
  observer.observe(document.body, {attributes:true, attributeFilter:['class','data-intro-state']});
  const header = document.querySelector('.site-header');
  if (header) observer.observe(header, {attributes:true, attributeFilter:['class']});
  document.querySelectorAll('dialog').forEach(dialog => observer.observe(dialog, {attributes:true, attributeFilter:['open']}));
  if (footer && window.ResizeObserver) new ResizeObserver(schedule).observe(footer);
  update();
}
const panel = globalThis.document?.querySelector('[data-mobile-actions]');
if (panel) initMobileActions(panel);
