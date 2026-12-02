// Pollen, shell shards, falling petals, shock rings and floating score words. Every burst is fed
// by the game's seeded generator, so a staged screenshot is identical every time it is painted.

import { PALETTE, FONT_SERIF } from './config.js';
import { TAU, clamp, easeOutCubic, range } from './utils.js';

export function createParticles(random) {
  const particles = [];
  const popups = [];

  function push(particle) {
    if (particles.length > 420) particles.shift();
    particles.push(particle);
  }

  function emit(kind, x, y, count, options = {}) {
    if (kind === 'ring') {
      push({
        kind: 'ring',
        x,
        y,
        radius: options.radius ?? 12,
        grow: options.grow ?? 240,
        life: options.life ?? 0.45,
        maxLife: options.life ?? 0.45,
        color: options.color ?? PALETTE.bone,
        width: options.width ?? 3,
      });
      return;
    }
    if (kind === 'petal') {
      for (let index = 0; index < count; index += 1) {
        const angle = range(random, 0, TAU);
        const speed = range(random, 40, 150);
        push({
          kind: 'petal',
          x: x + Math.cos(angle) * range(random, 0, 36),
          y: y + Math.sin(angle) * range(random, 0, 26),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - range(random, 20, 90),
          rotation: angle,
          spin: range(random, -3.2, 3.2),
          size: range(random, 12, 22),
          life: range(random, 1.6, 2.8),
          maxLife: 2.8,
          color: options.color ?? PALETTE.bone,
        });
      }
      return;
    }
    if (kind === 'shard') {
      for (let index = 0; index < count; index += 1) {
        const angle = range(random, 0, TAU);
        const speed = range(random, 80, 320);
        push({
          kind: 'shard',
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 80,
          rotation: angle,
          spin: range(random, -9, 9),
          size: range(random, 4, 11),
          life: range(random, 0.45, 0.9),
          maxLife: 0.9,
          color: options.color ?? PALETTE.steel,
        });
      }
      return;
    }
    if (kind === 'spark') {
      for (let index = 0; index < count; index += 1) {
        const angle = range(random, 0, TAU);
        const speed = range(random, 100, 380);
        push({
          kind: 'spark',
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          rotation: angle,
          spin: 0,
          size: range(random, 6, 16),
          life: range(random, 0.2, 0.45),
          maxLife: 0.45,
          color: options.color ?? PALETTE.gold,
        });
      }
      return;
    }
    if (kind === 'dust') {
      for (let index = 0; index < count; index += 1) {
        const angle = range(random, 0, TAU);
        const speed = range(random, 20, 90);
        push({
          kind: 'dot',
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          gravity: 90,
          size: range(random, 1.4, 3.6),
          life: range(random, 0.5, 1.1),
          maxLife: 1.1,
          color: options.color ?? PALETTE.boneDeep,
          glow: false,
        });
      }
      return;
    }
    // Pollen, the default: soft, light, and it floats up.
    for (let index = 0; index < count; index += 1) {
      const angle = range(random, 0, TAU);
      const speed = range(random, 35, 180);
      push({
        kind: 'dot',
        x: x + Math.cos(angle) * range(random, 0, 10),
        y: y + Math.sin(angle) * range(random, 0, 10),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        gravity: options.gravity ?? -28,
        size: range(random, 1.6, 4.4),
        life: range(random, 0.5, 1.3),
        maxLife: 1.3,
        color: options.color ?? PALETTE.gold,
        glow: true,
      });
    }
  }

  function pop(text, x, y, options = {}) {
    popups.push({
      text,
      x,
      y,
      vy: options.vy ?? -46,
      life: options.life ?? 1.1,
      maxLife: options.life ?? 1.1,
      color: options.color ?? PALETTE.bone,
      size: options.size ?? 24,
      bold: options.bold ?? true,
    });
    if (popups.length > 24) popups.shift();
  }

  function update(dt) {
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const particle = particles[index];
      particle.life -= dt;
      if (particle.life <= 0) {
        particles.splice(index, 1);
        continue;
      }
      if (particle.kind === 'ring') {
        particle.radius += particle.grow * dt;
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.gravity) particle.vy += particle.gravity * dt;
      if (particle.kind === 'petal') {
        particle.vx *= 1 - 1.1 * dt;
        particle.vy = Math.min(particle.vy + 190 * dt, 120);
        particle.rotation += particle.spin * dt;
        particle.x += Math.sin(particle.life * 5 + particle.rotation) * 24 * dt;
      } else if (particle.kind === 'shard') {
        particle.vy += 640 * dt;
        particle.rotation += particle.spin * dt;
        particle.vx *= 1 - 1.5 * dt;
      }
    }
    for (let index = popups.length - 1; index >= 0; index -= 1) {
      const popup = popups[index];
      popup.life -= dt;
      popup.y += popup.vy * dt;
      popup.vy *= 1 - 2.2 * dt;
      if (popup.life <= 0) popups.splice(index, 1);
    }
  }

  function drawParticle(context, particle) {
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    context.save();
    if (particle.kind === 'ring') {
      context.globalAlpha = alpha * 0.7;
      context.strokeStyle = particle.color;
      context.lineWidth = particle.width * alpha + 0.5;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, TAU);
      context.stroke();
    } else if (particle.kind === 'petal') {
      context.globalAlpha = alpha * 0.95;
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      context.fillStyle = particle.color;
      context.beginPath();
      context.ellipse(0, 0, particle.size * 0.44, particle.size, 0, 0, TAU);
      context.fill();
      context.strokeStyle = 'rgba(11, 15, 12, 0.35)';
      context.lineWidth = 1;
      context.stroke();
    } else if (particle.kind === 'shard') {
      context.globalAlpha = alpha;
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      context.fillStyle = particle.color;
      context.beginPath();
      context.moveTo(-particle.size * 0.5, -particle.size * 0.5);
      context.lineTo(particle.size * 0.7, 0);
      context.lineTo(-particle.size * 0.2, particle.size * 0.6);
      context.closePath();
      context.fill();
    } else if (particle.kind === 'spark') {
      context.globalAlpha = alpha;
      context.strokeStyle = particle.color;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(particle.x, particle.y);
      context.lineTo(particle.x - Math.cos(particle.rotation) * particle.size, particle.y - Math.sin(particle.rotation) * particle.size);
      context.stroke();
    } else {
      context.globalAlpha = alpha * (particle.glow ? 0.9 : 0.65);
      if (particle.glow) {
        context.shadowBlur = 8;
        context.shadowColor = particle.color;
      }
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size * (0.4 + alpha * 0.6), 0, TAU);
      context.fill();
    }
    context.restore();
  }

  function draw(context) {
    for (let index = 0; index < particles.length; index += 1) drawParticle(context, particles[index]);

    for (let index = 0; index < popups.length; index += 1) {
      const popup = popups[index];
      const alpha = clamp(popup.life / popup.maxLife, 0, 1);
      const rise = easeOutCubic(clamp(1 - popup.life / popup.maxLife, 0, 1));
      context.save();
      context.globalAlpha = Math.min(1, alpha * 2.2);
      context.font = `${popup.bold ? '700 ' : ''}${popup.size}px ${FONT_SERIF}`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.lineWidth = 4;
      context.strokeStyle = 'rgba(7, 10, 8, 0.8)';
      context.strokeText(popup.text, popup.x, popup.y - rise * 8);
      context.fillStyle = popup.color;
      context.fillText(popup.text, popup.x, popup.y - rise * 8);
      context.restore();
    }
    context.globalAlpha = 1;
  }

  function clear() {
    particles.length = 0;
    popups.length = 0;
  }

  return { emit, pop, update, draw, clear };
}
