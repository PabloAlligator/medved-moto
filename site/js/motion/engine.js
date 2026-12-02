import { FrameSequence } from './frame-sequence.js';
import { connectScroll } from './scroll-driver.js';
import { chapterAt, OVERVIEW_HOLD, sceneProgress, pageProgress } from './math.js';

export function initMotion(config, reduced) {
  const $ = id => document.getElementById(id);
  const section = $('experience');
  const stage = section.querySelector('.stage');
  const canvas = $('motion-canvas');
  const overview = [stage.querySelector('.overview-copy'), stage.querySelector('.overview-details')];
  const copy = $('chapter-copy');
  let active = -1;
  let progress = 0;
  let targetProgress = 0;
  let sequence = null;
  let driver = null;
  const chapters = [{ label: 'Общий вид' }, ...config.chapters];
  const buttons = chapters.map((chapter, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'chapter-tick';
    el.setAttribute('aria-label', chapter.label);
    el.title = chapter.label;
    el.style.top = `${(i === 0 ? 0 : pageProgress(config.chapters[i - 1].start)) * 100}%`;
    el.addEventListener('click', () => driver?.jump(i === 0 ? 0 : pageProgress(config.chapters[i - 1].start) + .001));
    return el;
  });
  $('chapter-buttons').replaceChildren(...buttons);

  function render(p) {
    progress = p;
    const isOverview = reduced || p <= OVERVIEW_HOLD;
    const frameProgress = sceneProgress(p);
    sequence?.update(frameProgress);
    const index = isOverview ? 0 : chapterAt(frameProgress, config.chapters) + 1;
    if (active !== index) {
      active = index;
      section.dataset.view = isOverview ? 'overview' : 'chapter';
      overview.forEach(el => el.setAttribute('aria-hidden', String(!isOverview)));
      copy.setAttribute('aria-hidden', String(isOverview));
      if (!isOverview) {
        const c = config.chapters[index - 1];
        $('chapter-kicker').textContent = c.kicker;
        $('chapter-heading').textContent = c.heading;
        $('chapter-description').textContent = c.description;
        copy.dataset.side = c.side;
      }
      buttons.forEach((el, i) => el.setAttribute('aria-current', String(i === index)));
      $('frame-status').textContent = `${String(index + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}`;
    }
    $('progress-fill').style.height = `${p * 100}%`;
    $('stage-progress-fill').style.setProperty('--stage-progress', String(p));
    $('percent').textContent = `${String(Math.round(p * 100)).padStart(2, '0')}%`;
  }
  render(0);
  if (reduced) {
    $('load-status').textContent = '';
    $('explore-next').hidden = true;
    const list = document.createElement('div');
    list.className = 'reduced-chapters';
    for (const c of config.chapters) {
      const p = document.createElement('p');
      p.textContent = `${c.label} — ${c.description}`;
      list.append(p);
    }
    section.append(list);
    return;
  }
  const query = matchMedia('(max-width: 700px)');
  function start() {
    sequence?.destroy();
    const mobile = query.matches;
    const source = mobile ? config.media.mobile : config.media.desktop;
    $('motion-fallback').src = source.path + '0000.webp';
    sequence = new FrameSequence(canvas, source, { mobile, onStatus: text => { $('load-status').textContent = text; } });
    sequence.prefetch(sceneProgress(targetProgress));
    sequence.update(sceneProgress(progress));
  }
  query.addEventListener('change', start);
  driver = connectScroll(section, stage, render, {
    useScrollTrigger: false,
    smoothing: 95,
    onTarget: p => {
      targetProgress = p;
      sequence?.prefetch(sceneProgress(p));
    },
  });
  $('explore-next').addEventListener('click', () => driver.jump(Math.min(1, Math.max(OVERVIEW_HOLD + .005, progress + .1))));
  start();
}
