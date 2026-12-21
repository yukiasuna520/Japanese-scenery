import assert from 'node:assert/strict';
import test from 'node:test';
import { createWeatherEdge } from '../src/weather-edge.js';

function drawingContext() {
  const drawn = { ripples: 0, splashes: 0 };
  const context = {
    createLinearGradient: () => ({ addColorStop() {} }),
    save() {}, restore() {}, fillRect() {}, beginPath() {}, moveTo() {},
    lineTo() {}, quadraticCurveTo() {}, closePath() {}, stroke() {}, fill() {},
    ellipse() { drawn.ripples += 1; },
    arc() { drawn.splashes += 1; },
  };
  return { context, drawn };
}

test('rain reaching the edge creates a splash and ripple that fade out', () => {
  const { context, drawn } = drawingContext();
  const edge = createWeatherEdge(context, { width: 320, height: 500, snow: false, dark: false });
  edge.land(160, .5);
  edge.land(-30, .5);
  edge.draw(.08);
  assert.deepEqual(drawn, { ripples: 1, splashes: 2 });
  edge.draw(.7);
  assert.deepEqual(drawn, { ripples: 1, splashes: 2 });
});

test('snow accumulates locally but stays within a thin bottom strip', () => {
  const { context, drawn } = drawingContext();
  const edge = createWeatherEdge(context, { width: 320, height: 500, snow: true, dark: true });
  const start = edge.surface(160);
  const away = edge.surface(0);
  for (let i = 0; i < 80; i += 1) edge.land(160, .6);
  assert.equal(edge.surface(160), start);
  edge.draw(0);
  assert.equal(edge.surface(160), start);
  edge.draw(1);
  assert(edge.surface(160) < start);
  assert(start - edge.surface(160) <= .551);
  const early = edge.surface(160);
  for (let i = 0; i < 60; i += 1) edge.draw(1);
  assert(edge.surface(160) < early);
  assert(edge.surface(160) >= 484);
  assert(away - edge.surface(0) < start - edge.surface(160));
  assert.deepEqual(drawn, { ripples: 0, splashes: 0 });
});

test('moving over or clicking the water is constrained to the bottom edge', () => {
  const { context, drawn } = drawingContext();
  const edge = createWeatherEdge(context, { width: 320, height: 500, snow: false, dark: false });
  assert.equal(edge.stir(100, 450), false);
  assert.equal(edge.stir(100, 495, { direction: 1 }), true);
  assert.equal(edge.stir(200, 496, { force: true }), true);
  edge.draw(.1);
  assert.equal(drawn.ripples, 2);
  assert.equal(drawn.splashes, 6);
});

test('snow powder can be kicked up only once there is snow on the ground', () => {
  const { context, drawn } = drawingContext();
  const edge = createWeatherEdge(context, { width: 320, height: 500, snow: true, dark: true });
  assert.equal(edge.stir(160, 499, { force: true }), false);
  for (let i = 0; i < 12; i += 1) {
    edge.land(160, .6);
    edge.draw(.5);
  }
  assert.equal(edge.stir(160, 460), false);
  assert.equal(edge.stir(160, 499, { direction: -1 }), true);
  assert.equal(edge.stir(160, 499, { force: true }), true);
  edge.draw(.08);
  assert.equal(drawn.splashes, 31);
  edge.draw(1);
  assert.equal(drawn.splashes, 31);
});

test('dragging leaves shallow dents in both edges; clicks make deeper depressions', () => {
  for (const snow of [true, false]) {
    const { context } = drawingContext();
    const edge = createWeatherEdge(context, { width: 360, height: 500, snow, dark: true });
    if (snow) for (let i = 0; i < 40; i += 1) {
      edge.land(180, .65);
      edge.draw(.5);
    }
    const before = edge.surface(180);
    assert(edge.stir(180, 499, { dragging: true, direction: 1 }));
    const shallow = edge.surface(180);
    assert(shallow > before);
    assert(edge.stir(180, 499, { force: true }));
    const deep = edge.surface(180);
    assert(deep >= shallow);
    for (let i = 0; i < 40; i += 1) edge.draw(1);
    assert(edge.surface(180) < deep);
  }
});
