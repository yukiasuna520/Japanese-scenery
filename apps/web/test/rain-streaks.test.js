import assert from 'node:assert/strict';
import test from 'node:test';
import { createRainStreaks, drawRainStreak } from '../src/rain-streaks.js';

test('rain streaks use transparent tails, gradual contrast and depth-specific highlights', () => {
  const factory = () => {
    const gradients = [];
    return { gradients, getContext: () => ({
      createLinearGradient() {
        const stops = [];
        gradients.push(stops);
        return { addColorStop: (at, color) => stops.push([at, color]) };
      },
      beginPath() {}, moveTo() {}, bezierCurveTo() {}, quadraticCurveTo() {}, closePath() {}, fill() {}, fillRect() {},
    }) };
  };
  const streaks = createRainStreaks(true, factory);
  assert.equal(streaks.length, 6);
  const far = streaks[0].gradients[0];
  const near = streaks.at(-1).gradients[0];
  assert.deepEqual(far[0], [0, 'rgba(207, 232, 246, 0)']);
  assert.deepEqual(near.at(-1), [1, 'rgba(207, 232, 246, 0)']);
  assert.equal(streaks[0].gradients.length, 1);
  assert.equal(streaks.at(-1).gradients.length, 2);
  const light = createRainStreaks(false, factory);
  assert.match(light.at(-1).gradients[0][4][1], /59, 105, 132/);
});

test('draw aligns the rain tail with velocity while keeping its head at the particle location', () => {
  const near = {};
  const calls = [];
  const ctx = {
    save() { calls.push('save'); }, restore() { calls.push('restore'); },
    translate(...args) { calls.push(args); },
    rotate(angle) { assert.equal(angle, -Math.atan2(45, 300)); },
    drawImage(sprite, x, y, width, height) {
      assert.equal(sprite, near);
      assert.equal(x, -width / 2);
      assert.equal(y, -height);
      assert.equal(height, 16 * Math.hypot(1, 45 / 300));
    },
  };
  drawRainStreak(ctx, [{}, near], { x: 82, y: 110, depth: 1, size: 16, speed: 300 }, 45);
  assert.deepEqual(calls, ['save', [82, 110], 'restore']);
});