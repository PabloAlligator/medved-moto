import { showroomMedia, showroomCategories } from '../config/showroom.js';
import { ShowroomMotion, portraitCategoryIndex } from '../motion/showroom-motion.js';
import { connectScroll } from '../motion/scroll-driver.js';

export function showroomCategoryAt(frame) {
  return showroomCategories[Math.max(0, showroomCategories.findLastIndex(category => frame >= category.frame))].id;
}

export function initShowroom(section) {
  const stage = section.querySelector('.showroom__stage');
  const canvas = section.querySelector('.showroom__canvas');
  const panels = new Map([...section.querySelectorAll('[data-category]')].map(panel => [panel.dataset.category, panel]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let sequence;
  let scroll;
  let observer;
  let active;
  let visible = false;
  let startupTimer;
  let firstFrame = true;

  function renderCategory(frame, aspect = 16 / 9) {
    const id = aspect < 1 ? showroomCategories[portraitCategoryIndex(frame / (showroomMedia.count - 1))].id : showroomCategoryAt(frame);
    if (id === active) return;
    for (const [key, panel] of panels) {
      const selected = key === id;
      panel.toggleAttribute('data-active', selected);
      panel.inert = !selected;
      panel.setAttribute('aria-hidden', String(!selected));
    }
    active = id;
  }

  function showPanorama() {
    clearTimeout(startupTimer);
    observer?.disconnect();
    scroll?.destroy();
    sequence?.destroy();
    observer = scroll = sequence = active = undefined;
    delete section.dataset.mode;
    stage.dispatchEvent?.(new Event('showroom:fallback'));
    stage.style.removeProperty('--showroom-progress');
    for (const panel of panels.values()) {
      panel.inert = false;
      panel.removeAttribute('aria-hidden');
      panel.removeAttribute('data-active');
    }
  }

  function loadScene() {
    firstFrame = true;
    startupTimer = setTimeout(showPanorama, 15000);
    // Сшитая из кадров Topaz панорама исключает загрузку/декодирование на скролле.
    sequence = new ShowroomMotion(canvas, showroomMedia.panorama, {
      onFrame: (progress, aspect) => {
        clearTimeout(startupTimer);
        if (firstFrame) { firstFrame = false; stage.dispatchEvent?.(new Event('showroom:ready')); }
        stage.style.setProperty('--showroom-progress', progress);
        renderCategory(progress * (showroomMedia.count - 1), aspect);
      },
      onUnavailable: showPanorama,
    });
    scroll = connectScroll(section, stage, progress => sequence.update(progress), { useScrollTrigger: false });
  }

  function start() {
    if (reduced.matches || !window.ResizeObserver || !canvas.getContext('2d', { alpha: false })) {
      showPanorama();
      return;
    }

    if (section.dataset.mode === 'motion') return;
    section.dataset.mode = 'motion';
    renderCategory(0);
    // Загружаем единую текстуру заранее, не блокируя первый экран.
    if (visible || !window.IntersectionObserver) {
      loadScene();
      return;
    }
    observer = new IntersectionObserver(entries => {
      if (!observer || !entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      observer = undefined;
      visible = true;
      loadScene();
    }, { rootMargin: '1000px 0px' });
    observer.observe(stage);
  }

  reduced.addEventListener('change', start);
  start();
}

const showroom = globalThis.document?.querySelector('.showroom');
if (showroom) initShowroom(showroom);
