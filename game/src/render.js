// Lumen Reef — every pixel the player sees. One job: draw the reef, the
// creatures, the HUD and the screens from the world state, nothing else.
import { COLORS, HUD_H, LIVES_START, MOTE, PEARL, PLAYER, VIEW_H, VIEW_W, waveSpec } from './config.js';
import { clamp, mulberry32, range } from './random.js';

// Coral silhouettes and pebbles, fixed per seed so the reef reads the same
// every run while the gameplay stays live.
function buildReef(seed) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const corals = [];
  for (let i = 0; i < 26; i += 1) {
    corals.push({
      x: range(rng, 0, VIEW_W),
      h: range(rng, 26, 90),
      w: range(rng, 18, 46),
      hue: rng(),
      lean: range(rng, -14, 14),
    });
  }
  const bubbles = [];
  for (let i = 0; i < 34; i += 1) {
    bubbles.push({
      x: range(rng, 0, VIEW_W),
      y: range(rng, 0, VIEW_H),
      r: range(rng, 1.5, 5),
      speed: range(rng, 12, 34),
      drift: range(rng, -8, 8),
    });
  }
  return { corals, bubbles };
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -13, 0, -6);
  ctx.bezierCurveTo(6, -13, 11, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5d73' : 'rgba(255,93,115,0.22)';
  ctx.fill();
  if (filled) {
    ctx.shadowColor = '#ff5d73';
    ctx.shadowBlur = 10;
    ctx.fill();
  }
  ctx.restore();
}

function drawFish(ctx, x, y, angle, tail, scale, glow, invulnFlash) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  if (invulnFlash) ctx.globalAlpha = 0.45 + 0.35 * Math.sin(performance.now() / 60);
  // Glow halo.
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = glow ? 26 : 12;
  // Tail fin, wagging.
  const wag = Math.sin(tail) * 0.45;
  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-30, -11 - wag * 8);
  ctx.lineTo(-24, 0);
  ctx.lineTo(-30, 11 + wag * 8);
  ctx.closePath();
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(-20, -12, 20, 12);
  grad.addColorStop(0, COLORS.player);
  grad.addColorStop(1, '#ff9e00');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly.
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.playerBelly;
  ctx.beginPath();
  ctx.ellipse(2, 5, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dorsal fin.
  ctx.fillStyle = '#ff8500';
  ctx.beginPath();
  ctx.moveTo(-4, -11);
  ctx.quadraticCurveTo(4, -22, 12, -10);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#10222e';
  ctx.beginPath();
  ctx.arc(11, -4, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(12.2, -5.2, 1.3, 0, Math.PI * 2);
  ctx.fill();
  // Lure light on a stalk.
  ctx.strokeStyle = '#ffe066';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(8, -11);
  ctx.quadraticCurveTo(14, -22, 20, -20);
  ctx.stroke();
  ctx.fillStyle = '#fff6c9';
  ctx.shadowColor = '#ffe066';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(20, -20, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawUrchin(ctx, u) {
  ctx.save();
  ctx.translate(u.x, u.y);
  ctx.rotate(u.angle);
  ctx.strokeStyle = COLORS.urchin;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
    ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
    ctx.stroke();
  }
  ctx.shadowColor = COLORS.urchin;
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#7b2fbe';
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e0aaff';
  ctx.beginPath();
  ctx.arc(-3, -3, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEel(ctx, e) {
  ctx.save();
  ctx.shadowColor = COLORS.eel;
  ctx.shadowBlur = 14;
  const segs = 9;
  ctx.lineCap = 'round';
  for (let i = 0; i < segs; i += 1) {
    const t = i / (segs - 1);
    const x = e.x - t * 74 * e.dir;
    const y = e.y + Math.sin(e.wiggle - t * 4.5) * 13 * (0.4 + t);
    ctx.strokeStyle = i % 2 === 0 ? '#ff5d8f' : '#c9184a';
    ctx.lineWidth = 15 - t * 9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9 * e.dir, y + Math.sin(e.wiggle - (t + 0.12) * 4.5) * 13 * (0.4 + t + 0.12));
    ctx.stroke();
  }
  // Head + eye.
  ctx.fillStyle = '#ff8fab';
  ctx.beginPath();
  ctx.arc(e.x, e.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath();
  ctx.arc(e.x + 4 * e.dir, e.y - 3, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawJelly(ctx, j) {
  const r = j.radius + j.pulse * 6;
  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.shadowColor = COLORS.jelly;
  ctx.shadowBlur = 18;
  const grad = ctx.createLinearGradient(0, -r, 0, r);
  grad.addColorStop(0, 'rgba(199,125,255,0.95)');
  grad.addColorStop(1, 'rgba(199,125,255,0.35)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI, 0);
  ctx.quadraticCurveTo(r * 0.5, r * 0.25, 0, r * 0.1);
  ctx.quadraticCurveTo(-r * 0.5, r * 0.25, -r, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(224,170,255,0.8)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * r * 0.32, r * 0.12);
    ctx.quadraticCurveTo(i * r * 0.32 + Math.sin(j.phase + i) * 8, r * 0.7, i * r * 0.32 + Math.sin(j.phase * 1.3 + i * 2) * 12, r * 1.15);
    ctx.stroke();
  }
  ctx.fillStyle = '#2d0a4e';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.25, 2.6, 0, Math.PI * 2);
  ctx.arc(r * 0.3, -r * 0.25, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export class ReefRenderer {
  constructor(seed) {
    this.reef = buildReef(seed);
    this.time = 0;
  }

  draw(ctx, world, screen, dashFrac) {
    this.time += 1 / 60;
    const w = world;
    ctx.save();
    if (w.shake > 0) {
      const s = w.shake * 7;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }

    // --- water ---
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    bg.addColorStop(0, COLORS.waterTop);
    bg.addColorStop(1, COLORS.waterBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(-12, -12, VIEW_W + 24, VIEW_H + 24);

    // God rays.
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = '#bdefff';
    for (let i = 0; i < 5; i += 1) {
      const x = 140 + i * 260 + Math.sin(this.time * 0.11 + i * 2) * 24;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 90, 0);
      ctx.lineTo(x + 210, VIEW_H);
      ctx.lineTo(x + 60, VIEW_H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Drifting bubbles.
    ctx.save();
    ctx.strokeStyle = 'rgba(190,240,255,0.35)';
    ctx.lineWidth = 1.2;
    for (const b of this.reef.bubbles) {
      const y = ((b.y - this.time * b.speed) % VIEW_H + VIEW_H) % VIEW_H;
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(this.time * 0.4 + b.y) * 6, y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Arena frame.
    ctx.strokeStyle = 'rgba(125,249,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 84, VIEW_W - 48, VIEW_H - 114);

    // --- corals on the floor ---
    for (const c of this.reef.corals) {
      ctx.save();
      ctx.translate(c.x, VIEW_H - 6);
      ctx.fillStyle = c.hue < 0.33 ? 'rgba(255,93,143,0.5)' : c.hue < 0.66 ? 'rgba(255,140,66,0.42)' : 'rgba(125,249,255,0.4)';
      ctx.beginPath();
      ctx.moveTo(-c.w / 2, 0);
      ctx.quadraticCurveTo(-c.w / 2 + c.lean, -c.h * 0.7, c.lean, -c.h);
      ctx.quadraticCurveTo(c.w / 2 + c.lean, -c.h * 0.7, c.w / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (screen === 'play' || screen === 'over') {
      // --- motes ---
      for (const m of w.motes) {
        const my = m.y + Math.sin(m.phase) * 6;
        const pulse = 1 + Math.sin(m.phase * 1.7) * 0.12;
        ctx.save();
        ctx.shadowColor = COLORS.mote;
        ctx.shadowBlur = 16;
        ctx.fillStyle = COLORS.mote;
        ctx.beginPath();
        ctx.arc(m.x, my, MOTE.radius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = COLORS.moteCore;
        ctx.beginPath();
        ctx.arc(m.x, my, MOTE.radius * 0.45 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // --- sun pearl ---
      if (w.pearl) {
        const blink = w.pearl.age > PEARL.lifetime - 2 ? (Math.sin(w.pearl.age * 14) > 0 ? 1 : 0.35) : 1;
        ctx.save();
        ctx.globalAlpha = blink;
        ctx.shadowColor = COLORS.pearl;
        ctx.shadowBlur = 26;
        ctx.fillStyle = COLORS.pearl;
        ctx.beginPath();
        ctx.arc(w.pearl.x, w.pearl.y, PEARL.radius + Math.sin(w.pearl.phase) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = COLORS.pearlCore;
        ctx.beginPath();
        ctx.arc(w.pearl.x, w.pearl.y, PEARL.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const u of w.urchins) drawUrchin(ctx, u);
      for (const e of w.eels) drawEel(ctx, e);
      for (const j of w.jellies) drawJelly(ctx, j);

      // --- player ---
      const p = w.player;
      const invulnFlash = p.invuln > 0 && w.screen === 'play';
      drawFish(ctx, p.x, p.y, p.angle, p.tail, 1, true, invulnFlash);

      // Dash cooldown ring.
      if (p.dashCooldown > 0 && w.screen === 'play') {
        ctx.save();
        ctx.strokeStyle = 'rgba(125,249,255,0.5)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.dashCooldown / 0.9));
        ctx.stroke();
        ctx.restore();
      }

      // --- particles ---
      for (const pt of w.particles.list) {
        const a = 1 - pt.age / pt.life;
        ctx.save();
        ctx.globalAlpha = a;
        if (pt.color === 'bubble') {
          ctx.strokeStyle = 'rgba(190,240,255,0.8)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = pt.color;
          ctx.shadowColor = pt.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px system-ui, sans-serif';
      for (const f of w.particles.floaters) {
        const a = 1 - f.age / f.life;
        ctx.globalAlpha = a;
        ctx.fillStyle = f.color;
        ctx.shadowColor = f.color;
        ctx.shadowBlur = 8;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.restore();
    }

    // --- hurt flash ---
    if (w.flash > 0) {
      ctx.fillStyle = `rgba(255,40,70,${w.flash * 0.22})`;
      ctx.fillRect(-12, -12, VIEW_W + 24, VIEW_H + 24);
    }

    this.drawHud(ctx, w, screen);
    if (w.banner && w.bannerTimer > 0 && screen === 'play') this.drawBanner(ctx, w);
    if (screen === 'title') this.drawTitle(ctx, w);
    if (screen === 'over') this.drawGameOver(ctx, w);
    if (w.paused && screen === 'play') this.drawPause(ctx);
    ctx.restore();
  }

  drawHud(ctx, w, screen) {
    // Top bar.
    ctx.fillStyle = 'rgba(3,16,30,0.72)';
    ctx.fillRect(0, 0, VIEW_W, HUD_H);
    ctx.strokeStyle = 'rgba(125,249,255,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, HUD_H);
    ctx.lineTo(VIEW_W, HUD_H);
    ctx.stroke();

    // Score, top-left.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('SCORE', 28, 20);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(String(w.score).padStart(6, '0'), 28, 44);

    // Combo, under the score.
    if (w.combo >= 2 && screen === 'play') {
      ctx.fillStyle = w.combo >= 5 ? COLORS.pearl : COLORS.mote;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`COMBO x${w.combo}`, 190, 44);
      const frac = clamp(w.comboTimer / 2.5, 0, 1);
      ctx.fillStyle = 'rgba(125,249,255,0.35)';
      ctx.fillRect(190, 56, 90, 4);
      ctx.fillStyle = COLORS.mote;
      ctx.fillRect(190, 56, 90 * frac, 4);
    }

    // Wave, top-center.
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('WAVE', VIEW_W / 2, 20);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(String(w.wave), VIEW_W / 2, 44);
    // Wave progress: motes eaten toward quota.
    const spec = waveSpec(w.wave);
    const quotaFrac = clamp(w.waveEaten / spec.quota, 0, 1);
    ctx.fillStyle = 'rgba(125,249,255,0.25)';
    ctx.fillRect(VIEW_W / 2 - 70, 56, 140, 4);
    ctx.fillStyle = COLORS.mote;
    ctx.fillRect(VIEW_W / 2 - 70, 56, 140 * quotaFrac, 4);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`${w.waveEaten}/${spec.quota} motes`, VIEW_W / 2, 74);

    // Lives, top-right corner, as hearts.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('LIVES', VIEW_W - 28, 20);
    for (let i = 0; i < LIVES_START; i += 1) {
      heart(ctx, VIEW_W - 40 - i * 34, 44, 22, i < w.lives);
    }

    // Mute hint, bottom-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(143,195,212,0.6)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('M mute · P pause', VIEW_W - 16, VIEW_H - 14);
    ctx.textAlign = 'left';
    ctx.fillText('Mouse / WASD to swim · Space / Click to dash', 16, VIEW_H - 14);
  }

  drawBanner(ctx, w) {
    const a = clamp(w.bannerTimer, 0, 1);
    const pop = w.bannerTimer > 2.1 ? (2.4 - w.bannerTimer) / 0.3 : 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, a * 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.shadowColor = COLORS.mote;
    ctx.shadowBlur = 24;
    ctx.font = `bold ${Math.round(52 * (0.85 + 0.15 * pop))}px system-ui, sans-serif`;
    ctx.fillText(w.banner.title, VIEW_W / 2, 240);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(w.banner.sub, VIEW_W / 2, 282);
    ctx.restore();
  }

  drawTitle(ctx, w) {
    ctx.save();
    ctx.fillStyle = 'rgba(3,16,30,0.55)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    // A hero fish, big, mid-screen.
    drawFish(ctx, VIEW_W / 2, 330, -0.12, this.time * 6, 2.1, true, false);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.shadowColor = COLORS.mote;
    ctx.shadowBlur = 30;
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('LUMEN REEF', VIEW_W / 2, 180);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.pearl;
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText('a glowfish arcade — eat the light, dodge the dark', VIEW_W / 2, 226);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Mouse or WASD to swim  ·  Space or Click to dash', VIEW_W / 2, 470);
    ctx.fillText('Eat glowing motes to fill the wave quota — chain them for combos up to x8.', VIEW_W / 2, 498);
    ctx.fillText('Golden sun pearls pay 50 x combo. Urchins, eels and jellyfish cost a life.', VIEW_W / 2, 526);
    const pulse = 0.65 + Math.sin(this.time * 3.2) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLORS.mote;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('CLICK or press ENTER to dive in', VIEW_W / 2, 590);
    ctx.restore();
  }

  drawGameOver(ctx, w) {
    ctx.save();
    ctx.fillStyle = 'rgba(3,10,20,0.66)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.danger;
    ctx.shadowColor = COLORS.danger;
    ctx.shadowBlur = 26;
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText('GAME OVER', VIEW_W / 2, 210);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(w.deathCause ? `The reef got you — ${w.deathCause.toLowerCase()}` : 'The reef got you', VIEW_W / 2, 256);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', VIEW_W / 2, 330);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.fillText(String(w.score), VIEW_W / 2, 400);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(`Wave ${w.wave}  ·  ${w.motesEaten} motes eaten  ·  ${w.pearlsEaten} sun pearls  ·  Best ${w.best}`, VIEW_W / 2, 452);
    const pulse = 0.65 + Math.sin(this.time * 3.2) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COLORS.mote;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press R or CLICK to play again', VIEW_W / 2, 520);
    ctx.restore();
  }

  drawPause(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(3,16,30,0.6)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText('Press P to keep swimming', VIEW_W / 2, VIEW_H / 2 + 34);
    ctx.restore();
  }
}
