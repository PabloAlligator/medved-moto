import { clamp } from './math.js';

export function connectScroll(section, stage, onProgress, { useScrollTrigger = true } = {}) {
  let raf = 0;
  let trigger;
  const range = () => Math.max(1, section.offsetHeight - stage.offsetHeight);
  const top = () => section.getBoundingClientRect().top;
  const read = () => {
    raf = 0;
    onProgress(clamp(-top() / range()));
  };
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(read);
  };

  if (useScrollTrigger && window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    trigger = window.ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: () => `+=${range()}`,
      onUpdate: schedule,
      onRefresh: schedule,
    });
  }

  // Обычная прокрутка работает и при скачках через всю секцию или возврате из истории.
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('pageshow', schedule);
  schedule();

  return {
    jump(progress) {
      window.scrollTo({ top: scrollY + top() + clamp(progress) * range(), behavior: 'smooth' });
    },
    destroy() {
      trigger?.kill();
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      removeEventListener('pageshow', schedule);
      cancelAnimationFrame(raf);
    },
  };
}
