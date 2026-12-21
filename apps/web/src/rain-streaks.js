const spriteWidth = 12;
const spriteHeight = 96;
const shades = 6;

// Bake motion blur once, rather than allocating a gradient for each drop on each frame.
export function createRainStreaks(dark, makeCanvas = () => document.createElement('canvas')) {
  const ink = dark ? '207, 232, 246' : '59, 105, 132';
  return Array.from({ length: shades }, (_, index) => {
    const depth = index / (shades - 1);
    const canvas = makeCanvas();
    canvas.width = spriteWidth;
    canvas.height = spriteHeight;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, spriteHeight);
    const stops = [[0, 0], [.28, .08], [.64, .34], [.86, .84], [.95, 1], [1, 0]];
    const opacity = dark ? .19 + depth * .25 : .25 + depth * .32;
    for (const [at, alpha] of stops) gradient.addColorStop(at, `rgba(${ink}, ${alpha * opacity})`);
    ctx.fillStyle = gradient;

    const center = spriteWidth / 2;
    const belly = 2.3 + depth * 1.2;
    ctx.beginPath();
    ctx.moveTo(center - .38, 0);
    ctx.bezierCurveTo(center - .8, 32, center - belly, 69, center - belly, 85);
    ctx.quadraticCurveTo(center - belly, spriteHeight - 1, center, spriteHeight);
    ctx.quadraticCurveTo(center + belly, spriteHeight - 1, center + belly, 85);
    ctx.bezierCurveTo(center + belly, 69, center + .8, 32, center + .38, 0);
    ctx.closePath();
    ctx.fill();

    if (index >= 3) {
      const glint = ctx.createLinearGradient(0, 72, 0, 94);
      glint.addColorStop(0, 'rgba(244, 251, 255, 0)');
      glint.addColorStop(.73, dark ? 'rgba(244, 251, 255, .32)' : 'rgba(244, 251, 255, .58)');
      glint.addColorStop(1, 'rgba(244, 251, 255, 0)');
      ctx.fillStyle = glint;
      ctx.fillRect(center - 1, 72, 1.25, 22);
    }
    return canvas;
  });
}

export function drawRainStreak(ctx, streaks, particle, drift) {
  const { x, y, depth, size, speed } = particle;
  const sprite = streaks[Math.round(depth * (streaks.length - 1))];
  const width = 1.15 + depth * 1.75;
  const length = size * Math.hypot(1, drift / speed);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.atan2(drift, speed));
  ctx.drawImage(sprite, -width / 2, -length, width, length);
  ctx.restore();
}