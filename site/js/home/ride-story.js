import { connectScroll } from '../motion/scroll-driver.js';
import { clamp } from '../motion/math.js';

// Независимая сцена: та же прокрутка, без перехвата колеса и свайпов.
const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
export function rideStoryState(progress, width, height) {
  const startWidth = Math.min(width * (width < 768 ? .88 : .70), height * 1.36);
  const startHeight = startWidth / 2;
  const growth = smooth(progress / .70);
  const reveal = smooth((progress - .70) / .20);
  return {
    x: (width - startWidth) / 2 * (1 - growth),
    // Верхний отступ сокращается, нижняя грань остаётся на месте.
    y: (height - startHeight) * (1 - growth),
    radius: 16 * (1 - growth),
    reveal,
    shift: 24 * (1 - reveal),
  };
}

export function initRideStory(section) {
  const stage = section.querySelector('.ride-story__stage');
  const content = section.querySelector('.ride-story__content');
  // На узких и коротких экранах оставляем обычную прокрутку, чтобы плавающие кнопки не перекрывали форму.
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-width: 768px) and (min-height: 700px), (prefers-reduced-motion: no-preference) and (max-width: 767px) and (min-height: 820px)');
  let driver;
  function render(progress) {
    const { x, y, radius, reveal, shift } = rideStoryState(progress, stage.clientWidth, stage.clientHeight);
    content.inert = reveal < .05;
    for (const [key, value] of Object.entries({ x: `${x}px`, y: `${y}px`, radius: `${radius}px`, reveal, shift: `${shift}px` })) {
      stage.style.setProperty(`--ride-${key}`, value);
    }
  }
  function updateMode() {
    driver?.destroy();
    driver = undefined;
    if (!motion.matches) {
      content.inert = false;
      delete section.dataset.mode;
      return;
    }
    section.dataset.mode = 'motion';
    render(0);
    driver = connectScroll(section, stage, render, { useScrollTrigger: false });
  }
  motion.addEventListener('change', updateMode);
  updateMode();
}

export function initBikeFit(form) {
  const button = form.querySelector('button');
  const status = form.querySelector('[data-bike-fit-status]');
  const preview = event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    status.textContent = 'Это демонстрация: заявка не отправлена, данные не сохранены.';
    status.hidden = false;
  };
  form.addEventListener('submit', preview);
  button.addEventListener('click', preview);
  form.addEventListener('input', () => { status.hidden = true; });
  button.disabled = false;
}

const story = globalThis.document?.querySelector('.ride-story');
if (story) initRideStory(story);
const form = globalThis.document?.querySelector('[data-bike-fit-form]');
if (form) initBikeFit(form);
