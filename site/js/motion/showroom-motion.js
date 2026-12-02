import { clamp } from './math.js';

// Координаты центров техники в исходной панораме 2048 × 682.
export const vehicleCenters = [164, 388, 630, 870, 1115, 1348, 1595, 1872];
export const portraitCenter = p => vehicleCenters[0] + (vehicleCenters.at(-1) - vehicleCenters[0]) * clamp(p);
export function portraitCategoryIndex(p) {
  const x = portraitCenter(p);
  return vehicleCenters.reduce((best, center, i) => Math.abs(center - x) < Math.abs(vehicleCenters[best] - x) ? i : best, 0);
}

// Десктоп повторяет траекторию видео, портретный экран видит примерно полторы-две модели.
// Для очень узких экранов виртуальная высота может выходить за фото:
// лишнее пространство заполняется мягким продолжением края, без растяжения техники.
export function showroomRect(progress, width, height, imageWidth, imageHeight) {
  const p = clamp(progress), aspect = width / height;
  const sx = imageWidth / 2048, sy = imageHeight / 682;
  if (aspect >= 1) {
    const h = Math.min(337.5 * sy, imageHeight, imageWidth / aspect);
    const w = h * aspect;
    return [(imageWidth - w) * p, Math.max(0, Math.min(imageHeight - h, 218 * sy + (337.5 * sy - h) / 2)), w, h];
  }
  const w = Math.min(imageWidth, Math.max(435 * sx, imageHeight * aspect));
  const h = w / aspect;
  const x = Math.max(0, Math.min(imageWidth - w, (portraitCenter(p) + 32) * sx - w / 2));
  return [x, (imageHeight - h) / 2, w, h];
}

// Непрерывное положение с независимым от FPS сглаживанием, без очереди кадров.
export function scrubStep(current, target, elapsed) {
  const next = current + (target - current) * (1 - Math.exp(-Math.max(0, elapsed) / 65));
  return Math.abs(target - next) < .00015 ? target : next;
}

export class ShowroomMotion {
  constructor(canvas, source, { onFrame = () => {}, onUnavailable = () => {} } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.onFrame = onFrame;
    this.progress = this.target = 0;
    this.raf = 0;
    this.dead = false;
    this.image = new Image();
    this.image.decoding = 'async';
    this.image.onload = () => {
      if (this.dead) return;
      this.loaded = true;
      this.progress = this.target;
      this.draw();
    };
    this.image.onerror = () => { if (!this.dead) onUnavailable(); };
    this.observer = new ResizeObserver(() => this.draw());
    this.observer.observe(canvas);
    this.image.src = source;
  }
  update(progress) {
    if (this.dead) return;
    this.target = clamp(progress);
    if (!this.loaded) { this.progress = this.target; return; }
    if (this.target === this.progress || this.raf) return;
    this.lastTime = null;
    this.raf = requestAnimationFrame(t => this.tick(t));
  }
  tick(time) {
    this.raf = 0;
    if (this.dead) return;
    const dt = this.lastTime === null ? 16.67 : Math.min(80, time - this.lastTime);
    this.lastTime = time;
    this.progress = scrubStep(this.progress, this.target, dt);
    this.draw();
    if (this.progress !== this.target) this.raf = requestAnimationFrame(t => this.tick(t));
  }
  draw() {
    if (this.dead || !this.loaded || !this.ctx) return;
    const { canvas, image, ctx } = this;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * dpr), height = Math.round(canvas.clientHeight * dpr);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width; canvas.height = height;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const [x,y,w,h] = showroomRect(this.progress,width,height,image.naturalWidth,image.naturalHeight);
    const sy = Math.max(0,y), end = Math.min(image.naturalHeight,y+h);
    const dy = (sy-y)*height/h, dh=(end-sy)*height/h;
    // Только крайние полосы фона растягиваются; сама фотография сохраняет пропорции.
    if (dy > 0) ctx.drawImage(image,x,0,w,1,0,0,width,dy);
    if (dy+dh < height) ctx.drawImage(image,x,image.naturalHeight-1,w,1,0,dy+dh,width,height-dy-dh);
    ctx.drawImage(image,x,sy,w,end-sy,0,dy,width,dh);
    canvas.classList.add('ready');
    this.onFrame(this.progress,width/height);
  }
  destroy() {
    this.dead=true;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    this.image.onload=this.image.onerror=null;
    this.canvas.classList.remove('ready');
    this.canvas.width=this.canvas.height=0;
  }
}
