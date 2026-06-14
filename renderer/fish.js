/* 硅鱼时钟：黑白 1-bit 像素鱼 */
class PixelFish {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.width = this.canvas.width;
    this.height = this.canvas.height;
    this.ctx.imageSmoothingEnabled = false;
    this.mood = 'swim';
    this.animFrame = 0;
    this.animTimer = 0;
    this.bobOffset = 0;
    this.bubbles = [];
    this.lastTime = 0;
    this.running = false;
    this.facingRight = true;
    this._draw();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  stop() {
    this.running = false;
  }

  setMood(mood) {
    this.mood = mood;
    this.bubbles = [];
    if (!this.running) this._draw();
  }

  _loop(now) {
    if (!this.running) return;
    const dt = now - this.lastTime;
    this.lastTime = now;
    this.animTimer += dt;
    if (this.animTimer >= 180) {
      this.animTimer = 0;
      this.animFrame = (this.animFrame + 1) % 4;
    }
    this.bobOffset = Math.round(Math.sin(now / 420) * 2);

    if ((this.mood === 'angry' || this.mood === 'worried') && Math.random() < 0.035) {
      this.bubbles.push({ x: 0.22 + Math.random() * 0.12, y: 0.48, life: 34, accent: true });
    }
    if (this.mood === 'celebrate' && Math.random() < 0.07) {
      this.bubbles.push({ x: 0.15 + Math.random() * 0.7, y: 0.75, life: 42, star: true });
    }
    this.bubbles = this.bubbles.filter((bubble) => {
      bubble.y -= 0.012;
      bubble.life -= 1;
      return bubble.life > 0;
    });

    this._draw();
    requestAnimationFrame((time) => this._loop(time));
  }

  _draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const unit = Math.max(2, Math.floor(Math.min(w / 42, h / 26)));
    const cx = Math.round(w / 2);
    const cy = Math.round(h / 2 + this.bobOffset);
    const ink = '#f7f7f2';
    const dark = '#050505';
    const accent = '#a8e6ff';

    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    ctx.save();
    if (!this.facingRight) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    const body = [
      [-15,-2],[-14,-6],[-10,-9],[-3,-11],[5,-10],[10,-7],
      [14,-3],[15,1],[12,5],[7,8],[-5,9],[-11,7],[-15,3],
    ];
    const upperFin = [[-3,-10],[1,-15],[8,-15],[9,-12],[6,-8]];
    const lowerFin = [[2,7],[8,10],[7,13],[2,13],[-1,8]];
    const tailWag = this.animFrame % 2 === 0 ? 0 : 1;
    const tail = [
      [11,-4],[17,-8-tailWag],[22,-8],[22,8],[17,8+tailWag],[11,4],[14,0],
    ];

    this._poly(ctx, cx, cy, unit, tail, ink);
    this._poly(ctx, cx, cy, unit, [
      [15,-3],[19,-6],[20,-5],[18,-1],[16,0],[18,1],[20,5],[19,6],[15,3],[17,0],
    ], dark);
    this._poly(ctx, cx, cy, unit, upperFin, ink);
    this._poly(ctx, cx, cy, unit, lowerFin, ink);
    this._poly(ctx, cx, cy, unit, body, ink);

    // 黑白棋盘尾柄，保持参考图里的抖动过渡。
    for (let row = -5; row <= 5; row += 2) {
      for (let col = 6; col <= 13; col += 2) {
        if ((row + col) % 4 === 1 || (row + col) % 4 === -3) {
          this._rect(ctx, cx, cy, unit, col, row, 1, 1, dark);
        }
      }
    }

    // 眼睛和嘴。
    this._rect(ctx, cx, cy, unit, -8, -4, 2, 2, dark);
    if (this.mood === 'celebrate') {
      this._rect(ctx, cx, cy, unit, -8, -4, 1, 1, ink);
      this._rect(ctx, cx, cy, unit, -9, -4, 1, 1, dark);
      this._rect(ctx, cx, cy, unit, -7, -4, 1, 1, dark);
    }
    if (this.mood === 'angry') {
      this._rect(ctx, cx, cy, unit, -10, -6, 4, 1, dark);
      this._rect(ctx, cx, cy, unit, -13, 2, 3, 1, dark);
      this._rect(ctx, cx, cy, unit, -11, 3, 2, 1, dark);
    } else if (this.mood === 'worried') {
      this._rect(ctx, cx, cy, unit, -14, 3, 3, 1, dark);
      this._rect(ctx, cx, cy, unit, -12, 2, 1, 1, dark);
      this._rect(ctx, cx, cy, unit, -6, -7, 1, 2, accent);
    } else {
      this._rect(ctx, cx, cy, unit, -15, 2, 3, 1, dark);
      this._rect(ctx, cx, cy, unit, -13, 3, 2, 1, dark);
    }

    // 腹部少量抖动像素让白色鱼身更接近参考图。
    [[-8,7],[-5,8],[-2,7],[1,8],[4,7]].forEach(([x,y], index) => {
      if ((index + this.animFrame) % 2 === 0) this._rect(ctx, cx, cy, unit, x, y, 1, 1, dark);
    });
    ctx.restore();

    this.bubbles.forEach((bubble) => {
      const x = Math.round(bubble.x * w);
      const y = Math.round(bubble.y * h);
      ctx.strokeStyle = bubble.accent ? accent : ink;
      ctx.fillStyle = bubble.accent ? accent : ink;
      ctx.lineWidth = Math.max(2, unit);
      if (bubble.star) {
        ctx.fillRect(x - unit, y, unit * 3, unit);
        ctx.fillRect(x, y - unit, unit, unit * 3);
      } else {
        ctx.strokeRect(x, y, unit * 2, unit * 2);
      }
    });
  }

  _rect(ctx, cx, cy, unit, x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(cx + x * unit),
      Math.round(cy + y * unit),
      Math.max(unit, width * unit),
      Math.max(unit, height * unit)
    );
  }

  _poly(ctx, cx, cy, unit, points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      const px = Math.round(cx + x * unit);
      const py = Math.round(cy + y * unit);
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
  }

  pageFlip(callback) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    let progress = 0;
    const step = () => {
      progress += 0.12;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = progress < 0.5 ? '#a8e6ff' : '#f7f7f2';
      const scanY = Math.min(h, progress * h);
      ctx.fillRect(0, Math.round(scanY), w, 3);
      if (progress >= 1) {
        if (callback) callback();
        return;
      }
      requestAnimationFrame(step);
    };
    step();
  }
}
