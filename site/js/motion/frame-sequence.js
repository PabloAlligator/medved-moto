import { fitRect, frameAt } from './math.js';

const nearby = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 8, -8, 10, -10];
const mobileNearby = nearby.slice(0, 13);

export class FrameSequence {
  constructor(canvas, source, {
    mobile = false,
    contain = mobile,
    maxFrameGap = Infinity,
    onFrame = () => {},
    onStatus = () => {},
    onUnavailable = () => {},
  } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.source = source;
    this.mobile = mobile;
    this.contain = contain;
    this.maxFrameGap = maxFrameGap;
    this.onFrame = onFrame;
    this.onStatus = onStatus;
    this.onUnavailable = onUnavailable;
    this.cache = new Map();
    this.pending = new Set();
    this.failed = new Set();
    this.limit = mobile ? 16 : 30;
    this.target = 0;
    this.direction = 1;
    this.last = -1;
    this.drawRequest = 0;
    this.dead = false;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, this.mobile ? 1.5 : 2);
    this.width = Math.round(this.canvas.clientWidth * dpr);
    this.height = Math.round(this.canvas.clientHeight * dpr);
    this.draw();
  }

  update(progress) {
    if (this.dead) return;
    const target = frameAt(progress, this.source.count);
    this.direction = Math.sign(target - this.target) || this.direction;
    this.target = target;
    this.draw();
    this.pump();
  }

  draw() {
    if (this.dead || !this.cache.size || !this.ctx || !this.width || !this.height) return;

    const { width, height } = this;
    const resized = this.canvas.width !== width || this.canvas.height !== height;
    let best = this.cache.has(this.last) ? this.last : -1;
    let distance = best === -1 ? Infinity : Math.abs(best - this.target);
    for (const frame of this.cache.keys()) {
      const gap = Math.abs(frame - this.target);
      if (gap < distance) {
        best = frame;
        distance = gap;
      }
    }

    // Дальний кадр с прошлого участка не должен мигать при резком скачке скролла.
    if (distance > this.maxFrameGap) {
      if (!resized || !this.cache.has(this.last)) return;
      best = this.last;
    }
    if (best === this.last && !resized) return;

    const image = this.cache.get(best);
    if (resized) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    const rect = fitRect(width, height, image.naturalWidth, image.naturalHeight, this.contain);
    if (this.contain) {
      this.ctx.fillStyle = '#181818';
      this.ctx.fillRect(0, 0, width, height);
    }
    this.ctx.drawImage(image, ...rect);
    this.last = best;
    this.canvas.classList.add('ready');
    this.onFrame(best);
    this.onStatus('');
  }

  pump() {
    if (this.dead) return;
    for (const offset of this.mobile ? mobileNearby : nearby) {
      if (this.pending.size >= 4) break;
      const frame = this.target + offset * this.direction;
      if (frame < 0 || frame >= this.source.count || this.cache.has(frame)
        || this.pending.has(frame) || this.failed.has(frame)) continue;
      this.load(frame);
    }
  }

  load(frame) {
    this.pending.add(frame);
    const image = new Image();
    image.decoding = 'async';
    const failed = () => {
      if (this.dead) return;
      this.pending.delete(frame);
      this.failed.add(frame);
      if (!this.cache.size) {
        this.onStatus('Кадры недоступны · показан резервный кадр');
        if (this.failed.size >= 4) this.onUnavailable();
      }
      this.pump();
    };

    image.onerror = failed;
    image.onload = () => {
      const ready = () => {
        if (this.dead) return;
        this.pending.delete(frame);
        this.cache.set(frame, image);
        if (this.cache.size > this.limit) {
          let farthest = this.target;
          let distance = -1;
          for (const cached of this.cache.keys()) {
            if (cached === this.last) continue;
            const gap = Math.abs(cached - this.target);
            if (gap > distance) {
              farthest = cached;
              distance = gap;
            }
          }
          this.cache.delete(farthest);
        }
        if (!this.drawRequest) {
          this.drawRequest = requestAnimationFrame(() => {
            this.drawRequest = 0;
            this.draw();
          });
        }
        this.pump();
      };

      // Для шоурума ждём декодирования вне цикла отрисовки.
      if (Number.isFinite(this.maxFrameGap) && image.decode) image.decode().then(ready, failed);
      else ready();
    };
    image.src = this.source.path + String(frame).padStart(4, '0') + '.webp';
  }

  destroy({ keepFrame = false } = {}) {
    this.dead = true;
    this.resizeObserver.disconnect();
    cancelAnimationFrame(this.drawRequest);
    this.cache.clear();
    this.pending.clear();
    this.failed.clear();
    if (!keepFrame) {
      this.canvas.classList.remove('ready');
      this.canvas.width = 0;
      this.canvas.height = 0;
    }
  }
}
