// Вступление и шоурум используют одну закреплённую сцену и одну поверхность Canvas.
// Сначала отдельный жест запускает видео, затем новый жест управляет обычным скроллом.
export const arrivalTime = 5.00;
export const gestureQuietMs = 220;
export function initIntroHero(hero) {
  const section = hero.closest('.showroom');
  const stage = section.querySelector('.showroom__stage');
  const canvas = section.querySelector('.showroom__canvas');
  const video = hero.querySelector('.hero__video');
  const reverse = hero.querySelector('.hero__return');
  const control = hero.querySelector('.hero__play');
  const explore = hero.querySelector('.hero__explore');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(hover: none) and (pointer: coarse)');
  const root = document.documentElement;
  const overlay = [...stage.querySelectorAll('.showroom__title,.showroom__panels,.showroom__footer')];
  let raf = 0, timer = 0, pending = false, done = false;
  let frameWatch = null;
  let lastWheel = -Infinity, wheelLocked = false, touchY = null, touchConsumed = false, touchAtStart = false;
  let returning = false;
  const atStart = () => Math.abs(section.getBoundingClientRect().top) < 3;
  const hideLabels = () => overlay.forEach(el => {el.inert = true; el.setAttribute('aria-hidden','true');});
  const motion = () => section.dataset.mode === 'motion';
  // Обновляем фазу только при её изменении, а не при каждом кадре.
  function setPhase(phase) {
    if (hero.dataset.phase !== phase) hero.dataset.phase = phase;
  }
  function prepareReverse() {
    if (!reverse || reverse.hasAttribute('src') || !reverse.dataset.src) return;
    reverse.preload = 'metadata';
    reverse.src = reverse.dataset.src;
  }
  // Видеокадры, а не частота обновления экрана, управляют фазами ролика.
  function stopFrameWatch() {
    if (!frameWatch) return;
    const { media, id, native } = frameWatch;
    frameWatch = null;
    if (native) media.cancelVideoFrameCallback(id);
    else cancelAnimationFrame(id);
  }
  function watchFrames(media, update) {
    stopFrameWatch();
    const native = typeof media.requestVideoFrameCallback === 'function' && typeof media.cancelVideoFrameCallback === 'function';
    const schedule = () => {
      const watch = { media, id: 0, native };
      frameWatch = watch;
      const next = () => {
        if (frameWatch !== watch) return;
        frameWatch = null;
        if (!media.paused && update()) schedule();
      };
      watch.id = native ? media.requestVideoFrameCallback(next) : requestAnimationFrame(next);
    };
    if (!media.paused && update()) schedule();
  }
  function setState(state) {
    hero.dataset.state = state;
    root.toggleAttribute('data-intro-video-active', mobile.matches && ['starting','playing','arriving','returning-prep','returning'].includes(state));
    control.hidden = !['playing','paused','blocked'].includes(state);
    control.textContent = state === 'playing' ? 'Пауза' : 'Воспроизвести';
    control.setAttribute('aria-label', state === 'playing' ? 'Приостановить видео' : 'Воспроизвести видео');
  }
  function finish() {
    if (done) return;
    done = true;
    clearTimeout(timer); cancelAnimationFrame(raf); stopFrameWatch();
    setState('complete'); video.pause();
    stage.dispatchEvent(new Event('showroom:need-scene'));
    if (motion() && !reduced.matches) prepareReverse();
    section.dataset.intro = 'showroom';
    hero.hidden = true;
    overlay.forEach(el => {el.inert = false; el.removeAttribute('aria-hidden');});
  }
  // Возврат запускается отдельным жестом в нулевой позиции шоурума.
  function restorePoster() {
    if (!returning) return;
    clearTimeout(timer); cancelAnimationFrame(raf); stopFrameWatch();
    returning = false; done = false; pending = false;
    reverse?.pause();
    video.pause(); video.currentTime = 0;
    if (reverse) reverse.currentTime = 0;
    setPhase('outside');
    setState('poster');
  }
  function returnOutside() {
    if (!done || returning || !motion() || reduced.matches || !atStart()) return;
    returning = true;
    clearTimeout(timer); cancelAnimationFrame(raf); stopFrameWatch();
    prepareReverse();
    section.dataset.intro = 'waiting'; hideLabels();
    setPhase('inside');
    setState('returning-prep'); hero.hidden = false;
    // Дожидаемся, пока сглаженное положение Canvas достигнет начала ряда.
    const started = performance.now();
    const begin = () => {
      if (!returning) return;
      const progress = Number(stage.style?.getPropertyValue('--showroom-progress') || 0);
      if (progress > .001 && performance.now() - started < 1000) {
        raf = requestAnimationFrame(begin); return;
      }
      if (!reverse) { restorePoster(); return; }
      reverse.currentTime = 0; reverse.muted = true;
      timer = setTimeout(restorePoster, 8500);
      // Зафиксировать прозрачное состояние перед плавным появлением ролика.
      void hero.offsetWidth;
      Promise.resolve(reverse.play()).catch(restorePoster);
    };
    begin();
  }
  reverse?.addEventListener('playing', () => {
    if (!returning) return;
    setState('returning');
    watchFrames(reverse, () => {
      if (!returning) return false;
      if (reverse.currentTime >= arrivalTime - 2) setPhase('outside');
      return true;
    });
  });
  reverse?.addEventListener('ended', restorePoster);
  reverse?.addEventListener('error', restorePoster);
  function arrive() {
    if (done || hero.dataset.state === 'arriving') return;
    cancelAnimationFrame(raf); stopFrameWatch();
    if (!motion() || reduced.matches) { finish(); return; }
    if (!canvas.classList.contains('ready')) {
      pending = true;
      video.pause();
      // Не открываем пустую сцену: ждём готовую текстуру или штатный fallback.
      stage.dispatchEvent(new Event('showroom:need-scene'));
      clearTimeout(timer);
      timer = setTimeout(finish, 16000);
      return;
    }
    pending = false; clearTimeout(timer);
    setState('arriving');
    video.pause();
    // Переходим на финальном кадре нового ролика, когда камера почти остановилась.
    // В конце остаётся тот же Canvas, который будет двигаться при скролле.
    timer = setTimeout(finish, 850);
  }
  function tick() {
    if (done || video.paused) return false;
    setPhase(video.currentTime >= 2 ? 'inside' : 'outside');
    if (video.currentTime >= arrivalTime) { arrive(); return false; }
    return true;
  }
  async function play() {
    if (done || returning || pending || ['starting','playing','arriving'].includes(hero.dataset.state)) return;
    if (reduced.matches || !motion()) { finish(); return; }
    video.muted = true;
    setState('starting');
    try { await video.play(); }
    catch { if (!done) setState('blocked'); }
  }
  video.addEventListener('playing', () => {
    if (done || hero.dataset.state === 'arriving') return;
    setState('playing'); watchFrames(video, tick);
  });
  video.addEventListener('pause', () => {
    if (frameWatch?.media === video) stopFrameWatch();
    if (!done && !pending && hero.dataset.state === 'playing') setState('paused');
  });
  video.addEventListener('ended', arrive);
  video.addEventListener('error', finish);
  stage.addEventListener('showroom:ready', () => { if (pending) arrive(); });
  stage.addEventListener('showroom:fallback', () => {
    if (returning) { restorePoster(); finish(); }
    else if (pending || hero.dataset.state !== 'poster') finish();
    else { section.dataset.intro = 'static'; overlay.forEach(el => {el.inert = false; el.removeAttribute('aria-hidden');}); }
  });
  control.addEventListener('click', () => video.paused ? play() : video.pause());
  explore.addEventListener('click', event => { event.preventDefault(); play(); });
  reduced.addEventListener('change', () => { if (reduced.matches) { if (returning) restorePoster(); if (!done) finish(); } });
  // Каждый жест имеет собственное направление; инерция не запускает новую сцену.
  window.addEventListener('wheel', event => {
    if (event.ctrlKey || !motion() || event.target?.closest?.('dialog[open], .site-header')) return;
    const now = performance.now();
    const sameGesture = now - lastWheel < gestureQuietMs;
    lastWheel = now;
    if (!sameGesture) wheelLocked = false;
    if (!atStart()) return;
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (!delta) return;
    if (returning || wheelLocked) { event.preventDefault(); wheelLocked = true; return; }
    if (done) {
      if (delta < 0 && !sameGesture) { event.preventDefault(); wheelLocked = true; returnOutside(); }
      return;
    }
    event.preventDefault(); wheelLocked = true;
    if (delta > 0 && ['poster','paused','blocked'].includes(hero.dataset.state)) play();
  }, {passive:false});
  stage.addEventListener('touchstart', event => {
    if (event.touches.length !== 1) return;
    touchY = event.touches[0].clientY; touchConsumed = false; touchAtStart = atStart();
  }, {passive:true});
  stage.addEventListener('touchmove', event => {
    if (event.touches.length !== 1 || touchY === null || !motion()) return;
    if (touchConsumed || returning) { event.preventDefault(); touchConsumed = true; return; }
    if (!atStart() || !touchAtStart) return;
    const delta = touchY - event.touches[0].clientY;
    if (done) {
      if (delta < -12) { event.preventDefault(); touchConsumed = true; returnOutside(); }
      return;
    }
    event.preventDefault();
    if (delta > 12) {
      touchConsumed = true;
      if (['poster','paused','blocked'].includes(hero.dataset.state)) play();
    }
  }, {passive:false});
  const resetTouch = () => { touchY = null; touchConsumed = false; touchAtStart = false; };
  stage.addEventListener('touchend', resetTouch); stage.addEventListener('touchcancel', resetTouch);
  window.addEventListener('keydown', event => {
    if (!motion() || !atStart() || event.target?.closest?.('button,a,input,textarea,select,[contenteditable],dialog[open]')) return;
    const forward = ['ArrowDown','PageDown',' ','End'].includes(event.key) && !event.shiftKey;
    const backward = ['ArrowUp','PageUp','Home'].includes(event.key) || (event.key === ' ' && event.shiftKey);
    if (!forward && !backward) return;
    if (returning) { event.preventDefault(); return; }
    if (done) { if (backward) { event.preventDefault(); if (!event.repeat) returnOutside(); } return; }
    event.preventDefault(); if (forward && !event.repeat) play();
  });
  // При перезагрузке посреди каталога и прямой ссылке не блокируем навигацию.
  const bypass = () => {
    if (!done && motion() && ((mobile.matches ? section.getBoundingClientRect().top < -3 : !atStart()) || (location.hash && location.hash !== '#categories'))) finish();
  };
  window.addEventListener('scroll', bypass, {passive:true});
  window.addEventListener('pageshow', bypass);
  window.addEventListener('hashchange', bypass);
  setState('poster');
  if (!mobile.matches) prepareReverse();
  section.dataset.intro = 'waiting';
  overlay.forEach(el => {el.inert = true; el.setAttribute('aria-hidden','true');});
  if (reduced.matches) {
    // Статичный доступный режим: обычная прокрутка, без автоматического видео.
    section.dataset.intro = 'static'; overlay.forEach(el => {el.inert = false; el.removeAttribute('aria-hidden');});
  }
  return {play, finish, returnOutside};
}
const hero = globalThis.document?.querySelector('.hero');
if (hero) initIntroHero(hero);
