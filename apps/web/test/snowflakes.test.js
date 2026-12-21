import assert from 'node:assert/strict';
import test from 'node:test';
import { createSnowflakePaths, drawSnowflake } from '../src/snowflakes.js';

test('each falling crystal has six arms and forked branches', () => {
  const original = globalThis.Path2D;
  globalThis.Path2D = class {
    commands = [];
    moveTo(...coords) { this.commands.push(['move', ...coords]); }
    lineTo(...coords) { this.commands.push(['line', ...coords]); }
  };
  try {
    const paths = createSnowflakePaths();
    assert.equal(paths.length, 3);
    for (const [i, path] of paths.entries()) {
      assert.equal(path.commands.filter(([op, x, y]) => op === 'move' && x === 0 && y === 0).length, 6);
      assert.equal(path.commands.filter(([op, x, y]) => op === 'line' && Math.abs(Math.hypot(x, y) - 1) < 1e-8).length, 6);
      assert.equal(path.commands.filter(([op]) => op === 'line').length, i ? 30 : 18);
    }
  } finally {
    if (original === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = original;
  }
});

test('snowflake is rotated and stroked in the active theme without drawing a dot', () => {
  const path = {};
  const strokes = [];
  const ctx = {
    save() {},
    restore() {},
    translate(x, y) { assert.deepEqual([x, y], [80, 120]); },
    rotate(value) { assert.equal(value, .4); },
    scale(x, y) { assert.deepEqual([x, y], [6, 6]); },
    stroke(value) { assert.equal(value, path); strokes.push(this.strokeStyle); },
  };
  const particle = { x: 80, y: 120, size: 6, rotation: .4, depth: .6 };
  drawSnowflake(ctx, path, particle, false);
  drawSnowflake(ctx, path, particle, true);
  assert.deepEqual(strokes, ['#faffff', '#416d86', '#284354', '#eaf8ff']);
});