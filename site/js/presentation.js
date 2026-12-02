import { presentations } from './config/presentations.js';
import { initReveal } from './motion/reveal.js';
import { preloadExperience } from './motion/preload.js';
import { initMotion } from './motion/engine.js';

const $ = (id) => document.getElementById(id);
const video = $('reveal-video');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const config = presentations[document.body.dataset.slug];
let motionStarted = false;

function renderProgress(percent) {
  $('preview-bar').style.width = percent + '%';
  $('preview-percent').textContent = String(percent).padStart(2, '0') + '%';
  $('preview-loader').setAttribute('aria-valuenow', String(percent));
}

const intro = initReveal({
  video,
  start: $('preview-start'), retry: $('preview-retry'), sound: $('intro-sound'),
  skip: $('intro-skip'), replay: $('reveal-toggle'), status: $('reveal-status'), reduced,
  onRetry: () => prepare(),
  onComplete: () => {
    if (!motionStarted) { initMotion(config, reduced); motionStarted = true; }
  }
});

async function prepare() {
  intro.setState('loading');
  renderProgress(0);
  $('preview-label').textContent = 'Загрузка презентации';
  try {
    if (!config) throw new Error('Конфигурация недоступна');
    await preloadExperience(config, video, reduced, renderProgress);
    $('preview-label').textContent = 'Презентация готова';
    intro.setState('ready');
  } catch (error) {
    console.error(error);
    $('preview-label').textContent = 'Не удалось подготовить презентацию';
    intro.setState('error');
  }
}

if (config) {
  $('model').textContent = config.model;
  $('subtitle').textContent = config.overviewSubtitle ?? config.subtitle;
  $('model-note').textContent = config.note;
  document.documentElement.style.setProperty('--red', config.accent);
  const mobile = matchMedia('(max-width: 700px)').matches;
  const source = mobile ? config.media.mobile : config.media.desktop;
  $('motion-fallback').src = source.path + '0000.webp';
  const makeSpecs = () => config.specs.map((spec) => {
    const element = document.createElement('div');
    element.className = 'spec';
    const value = document.createElement('strong');
    value.textContent = spec.value;
    const label = document.createElement('span');
    label.textContent = spec.label;
    element.append(value, label);
    return element;
  });
  $('specs').replaceChildren(...makeSpecs());
  $('overview-specs').replaceChildren(...makeSpecs());
}
prepare();
