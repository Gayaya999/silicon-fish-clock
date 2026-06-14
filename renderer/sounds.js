/* ═══════════════════════════════════════════════════════
   硅鱼时钟 — 8-bit 拓麻歌子风格音效引擎
   使用 Web Audio API 合成
   ═══════════════════════════════════════════════════════ */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.idleTimers = [];
    this._initOnInteraction = this._initOnInteraction.bind(this);
    document.addEventListener('click', this._initOnInteraction, { once: true });
    document.addEventListener('keydown', this._initOnInteraction, { once: true });
  }

  _initOnInteraction() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API 不可用', e);
      this.enabled = false;
    }
  }

  _ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        this.enabled = false;
        return false;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.enabled;
  }

  // ── 短促哔哔声 ──
  beep(freq = 800, duration = 0.08, type = 'square') {
    if (!this._ensure()) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + duration);
  }

  // ── 按钮点击 ──
  click() { this.beep(600, 0.04, 'square'); }

  // ── A键音 ──
  btnA() { this.beep(400, 0.06, 'square'); }

  // ── B键音（确认） ──
  btnB() {
    this.beep(600, 0.05, 'square');
    setTimeout(() => this.beep(800, 0.05, 'square'), 60);
  }

  // ── C键音 ──
  btnC() { this.beep(900, 0.06, 'square'); }

  // ── 开机蛋裂 ──
  bootCrack() {
    if (!this._ensure()) return;
    const now = this.ctx.currentTime;

    // 裂纹声（噪声短脉冲）
    const bufferSize = this.ctx.sampleRate * 0.2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.2, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    noise.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);
    noise.start(now);

    // 然后叮咚
    setTimeout(() => {
      this.beep(523, 0.1, 'square');
      setTimeout(() => this.beep(659, 0.15, 'square'), 100);
    }, 200);
  }

  // ── 水花声 ──
  splash() {
    if (!this._ensure()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.3);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // ── 环节开始叮咚 ──
  stepStart() {
    this.beep(523, 0.1, 'square');
    setTimeout(() => this.beep(784, 0.12, 'square'), 100);
  }

  // ── 最后60秒每秒滴答 ──
  tick() { this.beep(1000, 0.03, 'square'); }

  // ── 时间到警报 ──
  alarm() {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        this.beep(1200, 0.08, 'square');
        setTimeout(() => this.beep(800, 0.08, 'square'), 80);
      }, i * 250);
    }
  }

  // ── 离开电脑提醒 ──
  idleReminder() {
    this.stopIdleReminder();
    const notes = [880, 660, 880, 1047];
    for (let round = 0; round < 5; round++) {
      notes.forEach((freq, i) => {
        const timer = setTimeout(
          () => this.beep(freq, 0.16, 'square'),
          round * 2200 + i * 180
        );
        this.idleTimers.push(timer);
      });
    }
  }

  stopIdleReminder() {
    this.idleTimers.forEach(timer => clearTimeout(timer));
    this.idleTimers = [];
  }

  // ── 完成胜利旋律 ──
  victory() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.beep(freq, 0.12, 'square'), i * 120);
    });
    // 最后长音
    setTimeout(() => this.beep(1047, 0.3, 'square'), notes.length * 120);
  }

  // ── 切换声音 ──
  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
}

// 全局音效实例
const sound = new SoundEngine();
