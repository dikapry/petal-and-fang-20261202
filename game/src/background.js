// background.js — the garden the bloom lives in: a static painting of layered leaves, a warm
// shaft of light, and a vignette, plus a few hundred drifting spores that move every frame.

import { FIELD, PALETTE } from './config.js';
import { TAU, mulberry32, range, rgba } from './utils.js';

/** One leaf silhouette, drawn as two arcs meeting in a point, rotated into place. */
function leaf(context, length, width, fill, alpha) {
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = fill;
  context.beginPath();
  context.moveTo(0, 0);
  context.quadraticCurveTo(length * 0.32, -width, length, 0);
  context.quadraticCurveTo(length * 0.32, width, 0, 0);
  context.fill();
  context.restore();
}

/** Paints the still parts of the garden once into an offscreen canvas at full resolution. */
function paintStill() {
  const canvas = document.createElement('canvas');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const context = canvas.getContext('2d');
  const random = mulberry32(0x6a4d3e);

  const sky = context.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, '#08120c');
  sky.addColorStop(0.42, '#102019');
  sky.addColorStop(1, '#1a3021');
  context.fillStyle = sky;
  context.fillRect(0, 0, FIELD.width, FIELD.height);

  // A single warm shaft of light from the upper left, the garden's one strong value.
  const shaft = context.createLinearGradient(180, -60, 760, 620);
  shaft.addColorStop(0, rgba('#8a6a2c', 0.5));
  shaft.addColorStop(0.45, rgba('#5d471f', 0.3));
  shaft.addColorStop(1, rgba('#2d2410', 0));
  context.fillStyle = shaft;
  context.beginPath();
  context.moveTo(120, 0);
  context.lineTo(520, 0);
  context.lineTo(980, 720);
  context.lineTo(360, 720);
  context.closePath();
  context.fill();

  // Three depth layers of leaves: the far ones small and dim, the near ones big and cut out.
  const layers = [
    { count: 24, size: [90, 150], width: [26, 52], fill: '#16281c', alpha: 0.55, y: [0, 720] },
    { count: 18, size: [150, 260], width: [40, 78], fill: '#111f16', alpha: 0.8, y: [40, 560] },
    { count: 12, size: [220, 380], width: [60, 110], fill: '#0c1911', alpha: 1, y: [300, 780] },
  ];
  for (const layer of layers) {
    for (let index = 0; index < layer.count; index += 1) {
      const x = range(random, -160, FIELD.width + 160);
      const y = range(random, layer.y[0], layer.y[1]);
      const size = range(random, layer.size[0], layer.size[1]);
      const width = range(random, layer.width[0], layer.width[1]);
      context.save();
      context.translate(x, y);
      context.rotate(range(random, 0, TAU));
      leaf(context, size, width, layer.fill, layer.alpha);
      // A rim of weak light on some leaves separates the layers.
      if (random() < 0.45) {
        context.globalAlpha = 0.13;
        context.strokeStyle = '#8fbf86';
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(0, 0);
        context.quadraticCurveTo(size * 0.32, -width, size, 0);
        context.stroke();
      }
      context.restore();
    }
  }

  // A warm spotlight behind the bloom: the one place the eye must land.
  const spot = context.createRadialGradient(640, 560, 30, 640, 560, 430);
  spot.addColorStop(0, rgba('#55643a', 0.38));
  spot.addColorStop(0.4, rgba('#33421f', 0.2));
  spot.addColorStop(1, rgba('#22301b', 0));
  context.fillStyle = spot;
  context.fillRect(0, 0, FIELD.width, FIELD.height);

  // Low mist over the floor, so the bloom is seated in the scene.
  const mist = context.createLinearGradient(0, 430, 0, FIELD.height);
  mist.addColorStop(0, rgba('#1d3a28', 0));
  mist.addColorStop(0.6, rgba('#1a3324', 0.42));
  mist.addColorStop(1, rgba('#0b1a10', 0.7));
  context.fillStyle = mist;
  context.fillRect(0, 430, FIELD.width, FIELD.height - 430);

  // Vignette: heavy at the corners, so the eye lands on the middle of the screen.
  const vignette = context.createRadialGradient(
    FIELD.width * 0.5,
    FIELD.height * 0.52,
    FIELD.height * 0.28,
    FIELD.width * 0.5,
    FIELD.height * 0.52,
    FIELD.height * 0.92,
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.65, 'rgba(2,5,3,0.35)');
  vignette.addColorStop(1, 'rgba(1,3,2,0.86)');
  context.fillStyle = vignette;
  context.fillRect(0, 0, FIELD.width, FIELD.height);

  return canvas;
}

export function createBackground() {
  const still = paintStill();
  const random = mulberry32(0x5eed11);
  const spores = [];
  for (let index = 0; index < 88; index += 1) {
    spores.push({
      x: range(random, 0, FIELD.width),
      y: range(random, 0, FIELD.height),
      size: range(random, 0.9, 2.8),
      drift: range(random, -12, 12),
      rise: range(random, 5, 22),
      phase: range(random, 0, TAU),
      alpha: range(random, 0.12, 0.5),
      warm: random() < 0.55,
    });
  }

  /** Draws the still painting, then the spores and the warm pulse that a night bloom brings. */
  function draw(context, time, night = 0) {
    context.drawImage(still, 0, 0);

    for (const spore of spores) {
      const y = (spore.y - time * spore.rise) % FIELD.height;
      const wrapped = y < 0 ? y + FIELD.height : y;
      const x = spore.x + Math.sin(time * 0.6 + spore.phase) * 14 + spore.drift * Math.sin(time * 0.2 + spore.phase);
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.6 + spore.phase * 2);
      context.globalAlpha = spore.alpha * twinkle;
      context.fillStyle = spore.warm ? PALETTE.gold : '#cfe6c2';
      context.beginPath();
      context.arc(x, wrapped, spore.size, 0, TAU);
      context.fill();
    }
    context.globalAlpha = 1;

    if (night > 0.01) {
      // Night bloom: the garden turns gold and the corners press in.
      const glow = context.createRadialGradient(FIELD.width * 0.5, 520, 40, FIELD.width * 0.5, 520, 720);
      glow.addColorStop(0, rgba(PALETTE.gold, 0.16 * night));
      glow.addColorStop(0.5, rgba('#7a4f12', 0.1 * night));
      glow.addColorStop(1, rgba('#120a04', 0.22 * night));
      context.fillStyle = glow;
      context.fillRect(0, 0, FIELD.width, FIELD.height);

      for (let index = 0; index < 26; index += 1) {
        const angle = (index / 26) * TAU + time * 0.05;
        const radius = 240 + Math.sin(time * 0.7 + index) * 40;
        context.globalAlpha = 0.16 * night;
        context.fillStyle = PALETTE.goldPale;
        context.beginPath();
        context.arc(
          FIELD.width * 0.5 + Math.cos(angle) * radius,
          500 + Math.sin(angle) * radius * 0.42,
          2.2,
          0,
          TAU,
        );
        context.fill();
      }
      context.globalAlpha = 1;
    }
  }

  return { draw };
}
