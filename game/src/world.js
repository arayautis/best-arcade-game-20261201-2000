// Lumen Reef — the rules. One job: the whole simulation — player motion,
// spawning, eating, hazards, combos, waves, lives and game over — with no
// drawing and no DOM, so a screenshot stage or a playtest can drive it.
import { COLORS, LIVES_START, MOTE, PEARL, PLAYER, VIEW_H, VIEW_W, waveSpec } from './config.js';
import { clamp, dist2, mulberry32, range } from './random.js';
import { Particles } from './particles.js';

const ARENA = { x: 24, y: 84, w: VIEW_W - 48, h: VIEW_H - 84 - 30 };

function makeMote(rng) {
  return {
    x: range(rng, ARENA.x + 20, ARENA.x + ARENA.w - 20),
    y: range(rng, ARENA.y + 20, ARENA.y + ARENA.h - 20),
    phase: rng() * Math.PI * 2,
    bob: range(rng, 8, 22),
    pulse: range(rng, 0.8, 1.6),
    kind: 'mote',
  };
}

function makeUrchin(rng, speed) {
  const edge = Math.floor(rng() * 4);
  let x, y;
  if (edge === 0) { x = range(rng, ARENA.x, ARENA.x + ARENA.w); y = ARENA.y + 30; }
  else if (edge === 1) { x = range(rng, ARENA.x, ARENA.x + ARENA.w); y = ARENA.y + ARENA.h - 30; }
  else if (edge === 2) { x = ARENA.x + 30; y = range(rng, ARENA.y, ARENA.y + ARENA.h); }
  else { x = ARENA.x + ARENA.w - 30; y = range(rng, ARENA.y, ARENA.y + ARENA.h); }
  return {
    kind: 'urchin', x, y,
    vx: range(rng, -1, 1) * 34 * speed,
    vy: range(rng, -1, 1) * 34 * speed,
    radius: 17, spin: range(rng, -1.4, 1.4), angle: rng() * Math.PI * 2,
  };
}

function makeEel(rng, speed) {
  return {
    kind: 'eel',
    baseY: range(rng, ARENA.y + 60, ARENA.y + ARENA.h - 60),
    x: range(rng, ARENA.x + 80, ARENA.x + ARENA.w - 80),
    amp: range(rng, 40, 110),
    freq: range(rng, 0.7, 1.4),
    phase: rng() * Math.PI * 2,
    dir: rng() < 0.5 ? 1 : -1,
    speed: range(rng, 90, 150) * speed,
    y: 0, radius: 16, wiggle: 0,
  };
}

function makeJelly(rng, speed) {
  return {
    kind: 'jelly',
    x: range(rng, ARENA.x + 60, ARENA.x + ARENA.w - 60),
    y: range(rng, ARENA.y + 40, ARENA.y + 160),
    vy: range(rng, 14, 30) * speed,
    phase: rng() * Math.PI * 2,
    radius: 22, pulse: 0,
  };
}

export class ReefWorld {
  constructor(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.particles = new Particles();
    this.time = 0;
    this.reset();
  }

  reset() {
    this.screen = 'title';
    this.score = 0;
    this.best = this.best || 0;
    this.lives = LIVES_START;
    this.wave = 1;
    this.waveEaten = 0;
    this.motesEaten = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.pearlsEaten = 0;
    this.dashesUsed = 0;
    this.gameOver = false;
    this.paused = false;
    this.shake = 0;
    this.flash = 0;
    this.banner = null;
    this.bannerTimer = 0;
    this.pearlTimer = 6;
    this.player = {
      x: VIEW_W / 2, y: VIEW_H / 2 + 60,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      dashTimer: 0, dashCooldown: 0, invuln: 0, tail: 0,
    };
    this.motes = [];
    this.urchins = [];
    this.eels = [];
    this.jellies = [];
    this.pearl = null;
    this.particles = new Particles();
    this.spawnWave(1);
    this.showBanner('WAVE 1', 'Eat the glowing motes — dodge the spines');
  }

  showBanner(title, sub) {
    this.banner = { title, sub };
    this.bannerTimer = 2.4;
  }

  spawnWave(wave) {
    const spec = waveSpec(wave);
    this.waveEaten = 0;
    this.motes = [];
    for (let i = 0; i < spec.motes; i += 1) this.motes.push(makeMote(this.rng));
    this.urchins = [];
    for (let i = 0; i < spec.urchins; i += 1) this.urchins.push(makeUrchin(this.rng, spec.hazardSpeed));
    this.eels = [];
    for (let i = 0; i < spec.eels; i += 1) this.eels.push(makeEel(this.rng, spec.hazardSpeed));
    this.jellies = [];
    for (let i = 0; i < spec.jellies; i += 1) this.jellies.push(makeJelly(this.rng, spec.hazardSpeed));
    this.pearlTimer = spec.pearlEvery;
  }

  startGame(audio) {
    this.reset();
    this.screen = 'play';
    if (audio) audio.start();
  }

  // One fixed step. `steer` is a unit vector (keys) or null; `mouse` is the
  // cursor in canvas pixels (or null); `dash` requests a dash this step.
  step(dt, steer, mouse, dash, audio) {
    this.time += dt;
    if (this.screen !== 'play' || this.paused) {
      this.particles.step(dt);
      return;
    }
    const p = this.player;
    const spec = waveSpec(this.wave);

    // --- steering: keys drive, mouse guides when no key is held ---
    let sx = 0;
    let sy = 0;
    if (steer && (steer.x !== 0 || steer.y !== 0)) {
      sx = steer.x;
      sy = steer.y;
    } else if (mouse && mouse.inside) {
      const dx = mouse.x - p.x;
      const dy = mouse.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 14) { sx = dx / d; sy = dy / d; }
    }
    if (sx !== 0 || sy !== 0) {
      p.vx += sx * PLAYER.accel * dt;
      p.vy += sy * PLAYER.accel * dt;
    }
    const drag = Math.max(0, 1 - PLAYER.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    const spd = Math.hypot(p.vx, p.vy);
    if (spd > PLAYER.maxSpeed) {
      p.vx = (p.vx / spd) * PLAYER.maxSpeed;
      p.vy = (p.vy / spd) * PLAYER.maxSpeed;
    }

    // --- dash: a burst with a short invulnerable window ---
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    if (dash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      let dx = sx;
      let dy = sy;
      if (dx === 0 && dy === 0) { dx = Math.cos(p.angle); dy = Math.sin(p.angle); }
      const len = Math.hypot(dx, dy) || 1;
      p.vx = (dx / len) * PLAYER.dashSpeed;
      p.vy = (dy / len) * PLAYER.dashSpeed;
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      p.invuln = Math.max(p.invuln, PLAYER.dashInvuln);
      this.dashesUsed += 1;
      this.particles.bubbles(p.x, p.y, 10);
      if (audio) audio.dash();
    }
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.invuln = Math.max(0, p.invuln - dt);

    p.x = clamp(p.x + p.vx * dt, ARENA.x + PLAYER.radius, ARENA.x + ARENA.w - PLAYER.radius);
    p.y = clamp(p.y + p.vy * dt, ARENA.y + PLAYER.radius, ARENA.y + ARENA.h - PLAYER.radius);
    if (spd > 30) {
      const target = Math.atan2(p.vy, p.vx);
      let diff = target - p.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.angle += clamp(diff, -PLAYER.turnRate * dt, PLAYER.turnRate * dt);
    }
    p.tail += dt * (6 + spd / 40);

    // --- combo clock ---
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // --- motes drift and get eaten ---
    for (const m of this.motes) m.phase += dt * m.pulse;
    for (let i = this.motes.length - 1; i >= 0; i -= 1) {
      const m = this.motes[i];
      const my = m.y + Math.sin(m.phase) * 6;
      if (dist2(p.x, p.y, m.x, my) < (PLAYER.radius + MOTE.radius) ** 2) {
        this.motes.splice(i, 1);
        this.eatMote(m, audio);
      }
    }
    while (this.motes.length < spec.motes) this.motes.push(makeMote(this.rng));

    // --- sun pearl: rare, golden, worth the risk ---
    this.pearlTimer -= dt;
    if (!this.pearl && this.pearlTimer <= 0) {
      this.pearl = {
        x: range(this.rng, ARENA.x + 60, ARENA.x + ARENA.w - 60),
        y: range(this.rng, ARENA.y + 60, ARENA.y + ARENA.h - 60),
        age: 0, phase: 0,
      };
    }
    if (this.pearl) {
      this.pearl.age += dt;
      this.pearl.phase += dt * 2;
      if (dist2(p.x, p.y, this.pearl.x, this.pearl.y) < (PLAYER.radius + PEARL.radius + 4) ** 2) {
        const mult = Math.max(1, this.combo);
        const gained = PEARL.value * mult;
        this.score += gained;
        this.pearlsEaten += 1;
        this.particles.burst(this.pearl.x, this.pearl.y, COLORS.pearl, 26, 220);
        this.particles.floater(this.pearl.x, this.pearl.y - 18, `+${gained}`, COLORS.pearl);
        if (audio) audio.pearl();
        this.pearl = null;
        this.pearlTimer = spec.pearlEvery;
      } else if (this.pearl.age > PEARL.lifetime) {
        this.pearl = null;
        this.pearlTimer = spec.pearlEvery;
      }
    }

    // --- hazards move, then bite ---
    for (const u of this.urchins) {
      u.angle += u.spin * dt;
      u.x += u.vx * dt;
      u.y += u.vy * dt;
      if (u.x < ARENA.x + u.radius || u.x > ARENA.x + ARENA.w - u.radius) u.vx *= -1;
      if (u.y < ARENA.y + u.radius || u.y > ARENA.y + ARENA.h - u.radius) u.vy *= -1;
      u.x = clamp(u.x, ARENA.x + u.radius, ARENA.x + ARENA.w - u.radius);
      u.y = clamp(u.y, ARENA.y + u.radius, ARENA.y + ARENA.h - u.radius);
    }
    for (const e of this.eels) {
      e.x += e.dir * e.speed * dt;
      if (e.x < ARENA.x + 40) { e.x = ARENA.x + 40; e.dir = 1; }
      if (e.x > ARENA.x + ARENA.w - 40) { e.x = ARENA.x + ARENA.w - 40; e.dir = -1; }
      e.phase += dt * e.freq * 2;
      e.y = e.baseY + Math.sin(e.phase) * e.amp;
      e.wiggle += dt * 10;
    }
    for (const j of this.jellies) {
      j.phase += dt * 1.6;
      j.pulse = Math.sin(j.phase);
      j.y += j.vy * dt;
      if (j.y > ARENA.y + ARENA.h - j.radius) {
        j.y = ARENA.y + ARENA.h - j.radius;
        j.vy = -Math.abs(j.vy);
      }
      if (j.y < ARENA.y + j.radius) {
        j.y = ARENA.y + j.radius;
        j.vy = Math.abs(j.vy);
      }
    }
    if (p.invuln <= 0) this.checkHazards(audio);

    // --- wave clear: quota met, bonus, next reef ---
    if (this.waveEaten >= spec.quota) {
      this.score += 250;
      this.wave += 1;
      this.spawnWave(this.wave);
      this.showBanner(`WAVE ${this.wave}`, this.wave === 2 ? 'The eels are out — keep moving' : this.wave === 3 ? 'Jellyfish drift in — watch the glow' : 'Faster, fuller, hungrier');
      if (audio) audio.waveClear();
    }

    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.4);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    this.particles.step(dt);
  }

  eatMote(m, audio) {
    this.combo = Math.min(this.combo + 1, MOTE.maxCombo);
    this.comboTimer = MOTE.comboWindow;
    const gained = MOTE.value * this.combo;
    this.score += gained;
    this.motesEaten += 1;
    this.waveEaten += 1;
    this.particles.burst(m.x, m.y, COLORS.mote, 12, 160);
    this.particles.floater(m.x, m.y - 14, `+${gained}`, this.combo >= 4 ? COLORS.pearl : COLORS.moteCore);
    if (audio) audio.eat(this.combo);
  }

  checkHazards(audio) {
    const p = this.player;
    const hit = (x, y, r) => dist2(p.x, p.y, x, y) < (PLAYER.radius + r - 6) ** 2;
    for (const u of this.urchins) if (hit(u.x, u.y, u.radius)) return this.hurt('Spiked by an urchin', audio);
    for (const e of this.eels) if (hit(e.x, e.y, e.radius)) return this.hurt('Bitten by an eel', audio);
    for (const j of this.jellies) {
      const jr = j.radius + j.pulse * 6;
      if (hit(j.x, j.y, jr)) return this.hurt('Stung by a jellyfish', audio);
    }
    return false;
  }

  hurt(cause, audio) {
    const p = this.player;
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.deathCause = cause;
    p.invuln = PLAYER.hurtInvuln;
    p.vx = -p.vx * 0.4;
    p.vy = -p.vy * 0.4;
    this.shake = 1;
    this.flash = 1;
    this.particles.burst(p.x, p.y, COLORS.danger, 30, 260);
    if (audio) audio.hurt();
    if (this.lives <= 0) {
      this.screen = 'over';
      this.gameOver = true;
      this.best = Math.max(this.best, this.score);
      if (audio) audio.gameOver();
    }
    return true;
  }
}
