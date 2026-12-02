// Intro state machine. Playback is only started by a deliberate click.
export function initReveal({ video, start, retry, sound, skip, replay, status, reduced, onComplete, onRetry }) {
  const $ = (id) => document.getElementById(id);
  const sections = [$('experience'), document.querySelector('.final')];
  let state = 'loading';

  function setState(next) {
    state = next;
    document.body.dataset.introState = next;
    start.disabled = next !== 'ready';
    start.hidden = next === 'error';
    retry.hidden = next !== 'error';
    for (const section of sections) section.inert = next !== 'complete';
    document.querySelector('.intro-controls').inert = next !== 'playing';
  }

  function syncSound() {
    sound.setAttribute('aria-pressed', String(!video.muted));
    sound.title = video.muted ? 'Включить звук' : 'Выключить звук';
  }

  function finish() {
    if (state !== 'playing' && state !== 'ready') return;
    video.pause();
    // Show the revealed bike rather than a paused frame of the cloth on return.
    if (!reduced && Number.isFinite(video.duration)) {
      video.currentTime = Math.max(0, video.duration - 1 / 24);
    }
    setState('complete');
    status.textContent = 'Вступление завершено';
    onComplete();
    $('experience').scrollIntoView({ behavior: 'instant', block: 'start' });
    $('experience').focus({ preventScroll: true });
  }

  start.addEventListener('click', () => {
    if (state !== 'ready') return;
    if (reduced) { finish(); return; }
    video.currentTime = 0;
    video.muted = false;
    syncSound();
    setState('playing');
    // The play call stays in the user gesture, including on mobile Safari.
    video.play().then(() => {
      if (state === 'playing') skip.focus({ preventScroll: true });
    }).catch(() => {
      if (state !== 'playing') return;
      setState('ready');
      start.focus({ preventScroll: true });
    });
  });
  sound.addEventListener('click', () => {
    if (state === 'playing') video.muted = !video.muted;
  });
  skip.addEventListener('click', finish);
  video.addEventListener('ended', finish);
  video.addEventListener('volumechange', syncSound);
  video.addEventListener('error', () => { if (state === 'playing') finish(); });
  retry.addEventListener('click', () => { if (state === 'error') onRetry(); });
  replay.addEventListener('click', () => {
    if (state !== 'complete') return;
    if (!reduced) video.currentTime = 0;
    setState('ready');
    window.scrollTo({ top: 0, behavior: 'instant' });
    start.focus({ preventScroll: true });
  });
  setState('loading');
  return { setState };
}
