// effects.js — particles, shockwaves, floating text, screen shake, glow sprites, background
import { TAU, rand, clamp, lerp } from './utils.js';

const MAX_PARTICLES = 900;

// ---- glow sprite cache: pre-rendered radial gradients, tinted per color ----
const glowCache = new Map();
export function glowSprite(color, size = 64) {
  const key = color + '_' + size;
  let c = glowCache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, color);
  grad.addColorStop(0.25, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = 0.9;
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  glowCache.set(key, c);
  return c;
}

export class Effects {
  constructor() {
    this.particles = [];
    this.shockwaves = [];
    this.texts = [];
    this.shakeAmp = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
    this.shakeEnabled = true;
    this.quality = 1; // 0.5 = low
  }

  clear() {
    this.particles.length = 0;
    this.shockwaves.length = 0;
    this.texts.length = 0;
    this.shakeAmp = 0;
    this.flashAlpha = 0;
  }

  shake(amount) {
    if (!this.shakeEnabled) return;
    this.shakeAmp = Math.min(this.shakeAmp + amount, 26);
  }

  flash(color = '#ffffff', alpha = 0.25) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  spawnParticle(x, y, opts = {}) {
    if (this.particles.length >= MAX_PARTICLES * this.quality) return;
    this.particles.push({
      x, y,
      vx: opts.vx ?? rand(-60, 60),
      vy: opts.vy ?? rand(-60, 60),
      life: opts.life ?? rand(0.3, 0.7),
      maxLife: 0,
      size: opts.size ?? rand(2, 4),
      color: opts.color ?? '#00f0ff',
      drag: opts.drag ?? 0.92,
      glow: opts.glow !== false,
      gravity: opts.gravity ?? 0,
    });
    const p = this.particles[this.particles.length - 1];
    p.maxLife = p.life;
  }

  burst(x, y, color, count = 12, speed = 180, opts = {}) {
    count = Math.round(count * this.quality);
    for (let i = 0; i < count; i++) {
      const a = rand(TAU);
      const s = rand(speed * 0.3, speed);
      this.spawnParticle(x, y, {
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        color, life: rand(0.25, 0.8), size: rand(1.5, opts.size ?? 4.5),
        drag: opts.drag ?? 0.9,
      });
    }
  }

  trail(x, y, color, vx = 0, vy = 0) {
    this.spawnParticle(x, y, {
      vx: vx + rand(-20, 20), vy: vy + rand(-20, 20),
      color, life: rand(0.15, 0.4), size: rand(2, 5), drag: 0.85,
    });
  }

  shockwave(x, y, color, maxR = 90, width = 3) {
    this.shockwaves.push({ x, y, r: 8, maxR, color, width, life: 1 });
  }

  text(x, y, str, color = '#ffffff', size = 14) {
    if (this.texts.length > 40) this.texts.shift();
    this.texts.push({ x, y, str, color, size, life: 0.9, vy: -46 });
  }

  update(dt) {
    // particles
    const ps = this.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) { ps[i] = ps[ps.length - 1]; ps.pop(); continue; }
      const dragF = Math.pow(p.drag, dt * 60);
      p.vx *= dragF; p.vy *= dragF;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    // shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.r += (s.maxR - s.r) * 8 * dt + 60 * dt;
      s.life -= dt * 2.2;
      if (s.life <= 0) this.shockwaves.splice(i, 1);
    }
    // texts
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.92;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
    // shake
    this.shakeAmp *= Math.pow(0.001, dt); // fast decay
    if (this.shakeAmp < 0.15) this.shakeAmp = 0;
    this.shakeX = rand(-1, 1) * this.shakeAmp;
    this.shakeY = rand(-1, 1) * this.shakeAmp;
    // flash
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.4);
  }

  draw(ctx, camX, camY) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // particles as glow sprites
    for (const p of this.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      const spr = glowSprite(p.color);
      const s = p.size * 6 * a;
      ctx.globalAlpha = a * 0.85;
      ctx.drawImage(spr, p.x - camX - s / 2, p.y - camY - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    // shockwaves
    for (const s of this.shockwaves) {
      ctx.globalAlpha = clamp(s.life, 0, 1) * 0.8;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width * s.life;
      ctx.beginPath();
      ctx.arc(s.x - camX, s.y - camY, s.r, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // floating texts (normal composite so they stay readable)
    ctx.save();
    ctx.font = 'bold 14px Consolas, monospace';
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.globalAlpha = clamp(t.life / 0.9, 0, 1);
      ctx.font = `bold ${t.size}px Consolas, monospace`;
      ctx.fillStyle = t.color;
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 8;
      ctx.fillText(t.str, t.x - camX, t.y - camY);
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  drawFlash(ctx, w, h) {
    if (this.flashAlpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.flashAlpha;
    ctx.fillStyle = this.flashColor;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

// ---- background: parallax neon grid + drifting data motes ----
export class Background {
  constructor() {
    this.motes = [];
    for (let i = 0; i < 70; i++) {
      this.motes.push({
        x: rand(-2000, 2000), y: rand(-2000, 2000),
        z: rand(0.2, 0.7), // parallax factor
        size: rand(1, 3), phase: rand(TAU), speed: rand(4, 18),
      });
    }
    this.t = 0;
  }

  update(dt) { this.t += dt; }

  draw(ctx, w, h, camX, camY, palette) {
    // base fill
    const grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.75);
    grad.addColorStop(0, palette.bgInner);
    grad.addColorStop(1, palette.bgOuter);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // grid (parallax 0.5)
    const gs = 90;
    const px = camX * 0.5, py = camY * 0.5;
    ctx.save();
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    for (let x = -((px % gs) + gs) % gs; x <= w; x += gs) {
      ctx.moveTo(x, 0); ctx.lineTo(x, h);
    }
    for (let y = -((py % gs) + gs) % gs; y <= h; y += gs) {
      ctx.moveTo(0, y); ctx.lineTo(w, y);
    }
    ctx.stroke();
    ctx.restore();

    // motes
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      const sx = ((m.x - camX * m.z) % (w + 200) + (w + 200)) % (w + 200) - 100;
      const sy = ((m.y - camY * m.z + this.t * m.speed) % (h + 200) + (h + 200)) % (h + 200) - 100;
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 2 + m.phase);
      ctx.globalAlpha = 0.12 + 0.18 * pulse;
      const spr = glowSprite(palette.mote);
      const s = m.size * 8 * (0.6 + m.z);
      ctx.drawImage(spr, sx - s / 2, sy - s / 2, s, s);
    }
    ctx.restore();
  }
}
