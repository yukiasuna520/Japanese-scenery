const random = (min, max) => min + Math.random() * (max - min);

export function createWeatherEdge(ctx, { width, height, snow, dark }) {
  const columns = Math.max(2, Math.ceil(width / 9) + 1);
  const step = width / (columns - 1);
  const profile = new Float32Array(columns);
  const bank = new Float32Array(columns);
  const dents = new Float32Array(columns);
  const dentHold = new Float32Array(columns);
  const puddleDents = [];
  let snowfall = 0;
  let base = 0;
  const impacts = [];
  const powder = [];
  let wetness = 0;
  const tint = ctx.createLinearGradient(0, height - 22, 0, height);
  tint.addColorStop(0, 'transparent');
  tint.addColorStop(1, dark ? 'rgba(117,177,201,.24)' : 'rgba(73,131,165,.27)');
  const snowTint = ctx.createLinearGradient(0, height - 19, 0, height);
  snowTint.addColorStop(0, dark ? '#e5f6fb' : '#f5fcff');
  snowTint.addColorStop(1, dark ? '#91b8c9' : '#b6d2e1');

  function updateSnow(seconds) {
    base = Math.min(snowfall, base + seconds * .28);
    for (let i = 0; i < columns; i += 1) {
      const windShape = .94 + Math.sin(i * .53) * .21 + Math.sin(i * .16 + .6) * .15;
      const target = Math.min(16, base * windShape + bank[i]);
      dentHold[i] = Math.max(0, dentHold[i] - seconds);
      if (!dentHold[i]) dents[i] = Math.max(0, dents[i] - seconds * .23);
      profile[i] += Math.min(Math.max(0, target - profile[i]), seconds * .55);
    }
  }

  const snowHeight = index => Math.max(0, profile[index] - dents[index]);

  function puddleSurface(x) {
    const base = height - 4 - Math.sin(x * .025) * 1.2;
    const depression = puddleDents.reduce((amount, dent) => {
      const distance = Math.abs(x - dent.x) / dent.radius;
      return distance < 1 ? Math.max(amount, dent.depth * (1 - dent.age) * (1 + Math.cos(Math.PI * distance)) / 2) : amount;
    }, 0);
    return Math.min(height - .35, base + depression);
  }

  function surface(x) {
    if (!snow) return puddleSurface(x);
    const column = Math.max(0, Math.min(columns - 2, Math.floor(x / step)));
    const fraction = Math.max(0, Math.min(1, x / step - column));
    return height - (snowHeight(column) * (1 - fraction) + snowHeight(column + 1) * fraction);
  }

  function addImpact(x, depth, strength = 0) {
    if (impacts.length >= 36) impacts.shift();
    impacts.push({ x, y: surface(x), depth, strength, life: random(.38, .66) + strength * .16, age: 0, tilt: random(-1, 1) });
  }

  function stir(x, y, { force = false, dragging = false, direction = 0 } = {}) {
    if (x < 0 || x > width || y > height + 1 || y < surface(x) - 12) return false;
    if (snow) {
      const top = surface(x);
      const depth = height - top;
      if (depth < .8) return false;
      if (y >= top - 4) {
        const radius = (force ? 19 : dragging ? 15 : 11) + Math.min(depth, 10) * .75;
        for (let i = Math.max(0, Math.floor((x - radius) / step)); i <= Math.min(columns - 1, Math.ceil((x + radius) / step)); i += 1) {
          const distance = Math.abs(i * step - x) / radius;
          if (distance >= 1) continue;
          const rounded = (1 + Math.cos(Math.PI * distance)) / 2;
          dents[i] = Math.min(profile[i] * .92, dents[i] + Math.min(force ? 8 : dragging ? 5 : 2.8, depth * (force ? .77 : dragging ? .55 : .34)) * rounded);
          dentHold[i] = force ? 1.1 : .55;
        }
      }
      const count = force ? 22 : dragging ? 13 : 9;
      for (let i = 0; i < count; i += 1) {
        if (powder.length >= 105) powder.shift();
        powder.push({
          x: x + random(-7, 7),
          y: top + random(-1, 2),
          vx: random(-47, 47) + direction * (force ? 27 : 38),
          vy: -random(28, force ? 120 : 78),
          size: random(.7, force ? 2.7 : 1.9),
          age: 0,
          life: random(.26, force ? .8 : .55),
        });
      }
    } else {
      addImpact(x, .65, force ? 1 : dragging ? .60 : .36);
      if (puddleDents.length >= 22) puddleDents.shift();
      puddleDents.push({ x, radius: force ? 30 : dragging ? 21 : 14, depth: force ? 4.2 : dragging ? 3.1 : 2,
        age: 0, life: force ? .96 : .68 });
    }
    return true;
  }

  function land(x, depth) {
    if (x < 0 || x > width) return;
    if (snow) {
      snowfall = Math.min(9, snowfall + .23 * (960 / Math.max(320, width)));
      const center = Math.round(x / step);
      const reach = Math.ceil(44 / step);
      for (let index = Math.max(0, center - reach); index <= Math.min(columns - 1, center + reach); index += 1) {
        const gain = .58 * (1 - Math.abs(index - center) / (reach + 1));
        if (!dentHold[index]) dents[index] = Math.max(0, dents[index] - gain * .67);
        bank[index] = Math.min(6, bank[index] + gain * (.65 + depth));
      }
    } else {
      wetness = Math.min(1, wetness + .019 * (960 / Math.max(320, width)));
      addImpact(x, depth);
    }
  }

  function draw(seconds) {
    if (snow) {
      updateSnow(seconds);
      if (!profile.some(value => value > .08)) return;
    }
    ctx.save();

    if (snow) {
      ctx.beginPath();
      ctx.moveTo(0, surface(0));
      for (let i = 1; i < columns - 1; i += 1) {
        const x = i * step;
        ctx.quadraticCurveTo(x, surface(x), x + step / 2, (surface(x) + surface(x + step)) / 2);
      }
      ctx.lineTo(width, surface(width));
      ctx.strokeStyle = dark ? '#dff5ff' : '#779cb4';
      ctx.globalAlpha = Math.min(dark ? .70 : .58, base * .12 + .08);
      ctx.lineWidth = .8;
      ctx.stroke();
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = snowTint;
      ctx.globalAlpha = .78;
      ctx.fill();

      for (let i = powder.length - 1; i >= 0; i -= 1) {
        const p = powder[i];
        p.age += seconds;
        if (p.age >= p.life || p.y > height + 3) { powder.splice(i, 1); continue; }
        p.x += p.vx * seconds;
        p.y += p.vy * seconds;
        p.vx *= Math.exp(-1.9 * seconds);
        p.vy += 145 * seconds;
        const progress = p.age / p.life;
        ctx.globalAlpha = .83 * (1 - progress);
        ctx.fillStyle = dark ? '#edfaff' : '#f4fcff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - progress * .35), 0, 2 * Math.PI);
        if (!dark) {
          ctx.strokeStyle = '#8aa9bd';
          ctx.lineWidth = .7;
          ctx.stroke();
        }
        ctx.fill();
      }
    } else {
      ctx.fillStyle = tint;
      ctx.fillRect(0, height - 22, width, 22);
      for (let i = puddleDents.length - 1; i >= 0; i -= 1) {
        const dent = puddleDents[i];
        dent.age += seconds / dent.life;
        if (dent.age >= 1) puddleDents.splice(i, 1);
      }
      ctx.beginPath();
      ctx.moveTo(0, puddleSurface(0));
      for (let x = 7; x < width; x += 7) ctx.lineTo(x, puddleSurface(x));
      ctx.lineTo(width, puddleSurface(width));
      ctx.globalAlpha = .24 + wetness * .24;
      ctx.lineWidth = .8;
      ctx.strokeStyle = dark ? '#a9d8eb' : '#5588a7';
      ctx.stroke();
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = dark ? '#7db2c4' : '#6a9db5';
      ctx.fill();
      for (let index = impacts.length - 1; index >= 0; index -= 1) {
        const impact = impacts[index];
        impact.age += seconds;
        const t = impact.age / impact.life;
        if (t >= 1) {
          impacts.splice(index, 1);
          continue;
        }

        const radius = 1.4 + t * (9 + impact.depth * 10 + impact.strength * 18);
        ctx.strokeStyle = dark ? '#c4eafb' : '#557f9c';
        ctx.fillStyle = ctx.strokeStyle;
        ctx.lineWidth = .8;
        ctx.globalAlpha = (.48 + impact.strength * .21) * (1 - t);
        ctx.beginPath();
        ctx.ellipse(impact.x, impact.y - 1, radius, radius * .2, 0, 0, 2 * Math.PI);
        ctx.stroke();

        if (t < .6) {
          const jump = t / .6;
          const lift = Math.sin(jump * Math.PI) * (4 + impact.depth * 7 + impact.strength * 18);
          ctx.globalAlpha = .52 * (1 - jump);
          for (const direction of impact.strength > .65 ? [-1.35, -.52, .25, 1.2] : [-1, 1]) {
            ctx.beginPath();
            ctx.arc(impact.x + direction * jump * (8 + impact.strength * 10) + impact.tilt * 3, impact.y - lift - 2, 1, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
      }
    }
    ctx.restore();
  }

  return { surface, land, stir, draw };
}