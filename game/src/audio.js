// Lumen Reef — all sound is synthesized with WebAudio: no audio files, no
// network. One job: short blips and sweeps that answer every game event.
export class ReefAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.16;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // Eat: pitch climbs with the combo so a hot streak sounds hot.
  eat(combo) {
    const base = 520 + Math.min(combo, 8) * 60;
    this.blip(base, 0.12, 'sine', 0.9, base * 1.6);
  }

  pearl() {
    this.blip(880, 0.1, 'triangle', 0.8, 1320);
    setTimeout(() => this.blip(1320, 0.14, 'triangle', 0.7, 1760), 70);
  }

  dash() {
    this.blip(300, 0.18, 'sawtooth', 0.25, 900);
  }

  hurt() {
    this.blip(180, 0.3, 'square', 0.5, 60);
  }

  waveClear() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.18, 'triangle', 0.6), i * 90);
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.3, 'triangle', 0.55), i * 160);
    });
  }

  start() {
    [262, 392, 523].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.14, 'triangle', 0.5), i * 80);
    });
  }
}
