import { clamp } from './math.js';

export function connectScroll(section, stage, onProgress, { useScrollTrigger = true, smoothing = 0, onTarget = () => {} } = {}) {
  let raf = 0;
  let trigger;
  let current;
  let previousTime;
  const range = () => Math.max(1, section.offsetHeight - stage.offsetHeight);
  const top = () => section.getBoundingClientRect().top;
  const read = (time) => {
    raf = 0;
    const target = clamp(-top() / range());
    onTarget(target);
    if (current === undefined || !smoothing) current = target;
    else {
      const dt = Math.min(50, Math.max(1, time - (previousTime ?? time - 16.7)));
      current += (target - current) * (1 - Math.exp(-dt / smoothing));
      if (Math.abs(target - current) < .0005) current = target;
    }
    previousTime = time;
    onProgress(current);
    if (current !== target) raf = requestAnimationFrame(read);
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
