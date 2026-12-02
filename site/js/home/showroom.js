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
  const mobile = matchMedia('(hover: none) and (pointer: coarse)');
  const introVideo = section.querySelector('.hero__video');
  let sequence;
  let scroll;
  let observer;
  let active;
  let visible = false;
  let startupTimer;
  let firstFrame = true;
  let cancelDeferredScene;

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
    cancelDeferredScene?.();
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
    cancelDeferredScene?.();
    if (sequence || section.dataset.mode !== 'motion') return;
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

  function prepareScene() {
    // На телефоне сначала даём браузеру подготовить видео. Если предзагрузка
    // запрещена браузером, запускаем панораму при фактическом воспроизведении.
    if (!mobile.matches || !introVideo || introVideo.readyState >= 4 || introVideo.error || section.dataset.intro !== 'waiting') {
      loadScene();
      return;
    }
    const ready = () => loadScene();
    introVideo.addEventListener('canplaythrough', ready);
    introVideo.addEventListener('playing', ready);
    introVideo.addEventListener('error', ready);
    stage.addEventListener('showroom:need-scene', ready);
    cancelDeferredScene = () => {
      introVideo.removeEventListener('canplaythrough', ready);
      introVideo.removeEventListener('playing', ready);
      introVideo.removeEventListener('error', ready);
      stage.removeEventListener('showroom:need-scene', ready);
      cancelDeferredScene = undefined;
    };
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
      prepareScene();
      return;
    }
    observer = new IntersectionObserver(entries => {
      if (!observer || !entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      observer = undefined;
      visible = true;
      prepareScene();
    }, { rootMargin: '1000px 0px' });
    observer.observe(stage);
  }

  reduced.addEventListener('change', start);
  start();
}

const showroom = globalThis.document?.querySelector('.showroom');
if (showroom) initShowroom(showroom);
