const armAngles = Array.from({ length: 6 }, (_, i) => i * Math.PI / 3 - Math.PI / 2);

export function createSnowflakePaths() {
  return [
    [[.55, .25, .19]],
    [[.37, .23, .21], [.66, .20, .17]],
    [[.43, .30, .24], [.72, .18, .16]],
  ].map(branches => {
    const path = new Path2D();
    for (const angle of armAngles) {
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      path.moveTo(0, 0);
      path.lineTo(x, y);
      for (const [position, reach, spread] of branches) {
        const end = position + reach;
        path.moveTo(x * end - y * spread, y * end + x * spread);
        path.lineTo(x * position, y * position);
        path.lineTo(x * end + y * spread, y * end - x * spread);
      }
    }
    return path;
  });
}

export function drawSnowflake(ctx, path, { x, y, size, rotation, depth }, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(size, size);
  const weight = .82 + depth * .40;

  // Contrast stroke keeps branches legible over both the paper and bright photos.
  ctx.strokeStyle = dark ? '#284354' : '#faffff';
  ctx.globalAlpha = .26 + depth * .14;
  ctx.lineWidth = (weight + .8) / size;
  ctx.stroke(path);

  ctx.strokeStyle = dark ? '#eaf8ff' : '#416d86';
  ctx.globalAlpha = .45 + depth * .43;
  ctx.lineWidth = weight / size;
  ctx.stroke(path);
  ctx.restore();
}