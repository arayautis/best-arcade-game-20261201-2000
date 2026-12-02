// Lumen Reef — sparks, bubbles and floating score text. One job: the
// short-lived visual feedback that makes eating and dying feel like events.
import { range } from './random.js';

export class Particles {
  constructor() {
    this.list = [];
    this.floaters = [];
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      this.list.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        life: 0.45 + Math.random() * 0.35,
        age: 0,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  bubbles(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      this.list.push({
        x: x + range(Math.random, -14, 14),
        y: y + range(Math.random, -10, 10),
        vx: range(Math.random, -12, 12),
        vy: range(Math.random, -70, -35),
        life: 0.7 + Math.random() * 0.5,
        age: 0,
        size: 2.5 + Math.random() * 4,
        color: 'bubble',
      });
    }
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, age: 0, life: 0.9 });
  }

  step(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.2 * dt;
      p.vy *= 1 - 1.4 * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
    for (const f of this.floaters) {
      f.age += dt;
      f.y -= 42 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.age < f.life);
  }
}
