import { fitRect, frameAt } from './math.js';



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
    this.limit = mobile ? 24 : 60;
    this.concurrency = mobile ? 4 : 6;
    this.lookAhead = mobile ? 14 : 38;
    this.lookBehind = mobile ? 6 : 18;
    this.destination = 0;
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

  prefetch(progress) {
    this.destination = frameAt(progress, this.source.count);
  }

  draw() {
    if (this.dead || !this.cache.size || !this.ctx || !this.width || !this.height) return;

    const { width, height } = this;
    const resized = this.canvas.width !== width || this.canvas.height !== height;
    let best = this.cache.has(this.last) ? this.last : -1;
    let distance = best === -1 ? Infinity : Math.abs(best - this.target);
    for (const frame of this.cache.keys()) {
      const gap = Math.abs(frame - this.target);
      // Не перескакиваем за целевой кадр и не возвращаемся назад
      // при догрузке соседних кадров во время движения в одном направлении.
      if (this.last !== -1 && (this.target >= this.last
        ? frame < this.last || frame > this.target
        : frame > this.last || frame < this.target)) continue;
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

  wantedFrames() {
    const frames = [this.target, this.target + this.direction, this.target + 2 * this.direction];
    // Сначала соседние кадры и точка назначения, затем непрерывный буфер.
    frames.push(this.destination, this.destination + this.direction);
    for (let i = 1; i <= this.lookAhead; i++) {
      frames.push(this.target + i * this.direction);
      if (i <= this.lookBehind) frames.push(this.target - i * this.direction);
    }
    return [...new Set(frames)].filter(frame => frame >= 0 && frame < this.source.count);
  }

  pump() {
    if (this.dead) return;
    for (const frame of this.wantedFrames()) {
      if (this.pending.size >= this.concurrency) break;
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
          const wanted = new Set(this.wantedFrames());
          let farthest = -1;
          let distance = -1;
          for (const cached of this.cache.keys()) {
            if (cached === this.last) continue;
            const gap = Math.abs(cached - this.target) + (wanted.has(cached) ? 0 : this.source.count);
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

      // Декодируем кадр до помещения в кеш.
      if (image.decode) image.decode().then(ready, failed);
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
