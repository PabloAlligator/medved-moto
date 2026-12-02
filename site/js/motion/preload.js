const TIMEOUT = 45000;
const loadedVideos = new WeakMap();

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = setTimeout(() => finish(new Error('Тайм-аут: ' + url)), TIMEOUT);
    const finish = (error) => {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      if (error) reject(error); else resolve();
    };
    image.onload = () => finish();
    image.onerror = () => finish(new Error('Не удалось загрузить: ' + url));
    image.src = url;
  });
}

async function loadVideo(video, url, progress) {
  if (loadedVideos.get(video) === url && video.readyState >= 2 && !video.error) {
    progress(1);
    return;
  }
  if (video.src.startsWith('blob:')) {
    const old = video.src;
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(old);
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
  if (!response.ok) throw new Error('Видео: HTTP ' + response.status);
  const total = Number(response.headers.get('Content-Length'));
  let blob;
  if (response.body && total > 0) {
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      progress(Math.min(.99, received / total));
    }
    blob = new Blob(chunks, { type: response.headers.get('Content-Type') || 'video/webm' });
  } else {
    blob = await response.blob();
  }
  // Hold a single fully downloaded video; do not make a second network request.
  const objectUrl = URL.createObjectURL(blob);
  try {
    await new Promise((resolve, reject) => {
      const finish = (error) => {
        clearTimeout(timer);
        video.removeEventListener('loadeddata', ready);
        video.removeEventListener('error', failed);
        if (error) reject(error); else resolve();
      };
      const ready = () => finish();
      const failed = () => finish(new Error('Браузер не смог открыть видео'));
      const timer = setTimeout(() => finish(new Error('Тайм-аут подготовки видео')), TIMEOUT);
      video.addEventListener('loadeddata', ready);
      video.addEventListener('error', failed);
      video.src = objectUrl;
      video.load();
      if (video.readyState >= 2) ready();
    });
  } catch (error) {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
  // Retain blob URL for replay; the browser releases it when the page is destroyed.
  loadedVideos.set(video, url);
  progress(1);
}

export async function preloadExperience(config, video, reduced, onProgress) {
  const mobile = matchMedia('(max-width: 700px)').matches;
  const source = mobile ? config.media.mobile : config.media.desktop;
  const count = reduced ? 0 : Math.min(source.count, mobile ? 24 : 48);
  const urls = [config.media.poster, config.media.revealed];
  for (let i = 0; i < count; i++) urls.push(source.path + String(i).padStart(4, '0') + '.webp');
  // Weighted resource readiness: video bytes and successfully loaded images.
  // Later frames continue to load on demand in the existing Motion Engine.
  let images = 0, videoFraction = 0;
  const videoWeight = reduced ? 0 : 70;
  const update = () => onProgress(Math.floor(videoFraction * videoWeight + images / urls.length * (100 - videoWeight)));
  let next = 0;
  const jobs = Array.from({ length: Math.min(urls.length, mobile ? 4 : 6) }, async () => {
    while (next < urls.length) {
      const url = urls[next++];
      await loadImage(url);
      images++;
      update();
    }
  });
  if (!reduced) jobs.push(loadVideo(video, config.media.reveal, (fraction) => { videoFraction = fraction; update(); }));
  const results = await Promise.allSettled(jobs);
  const failed = results.find((result) => result.status === 'rejected');
  if (failed) throw failed.reason;
  onProgress(100);
}
