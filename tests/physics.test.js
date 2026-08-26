import test from 'node:test';
import assert from 'node:assert/strict';

import {
  accelerateVelocity,
  bounceFromPaddle,
  clamp,
  createServeVelocity,
  formatCounter,
} from '../src/game/physics.js';

const paddle = { y: 200, height: 100, vy: 0 };

test('clamp keeps values inside the requested range', () => {
  assert.equal(clamp(-2, 0, 10), 0);
  assert.equal(clamp(4, 0, 10), 4);
  assert.equal(clamp(14, 0, 10), 10);
});

test('a center paddle hit returns the ball mostly horizontally', () => {
  const result = bounceFromPaddle({
    ball: { y: 250, vx: -430, vy: 0 },
    paddle,
    direction: 1,
  });

  assert.ok(result.vx > 430);
  assert.ok(Math.abs(result.vy) < 0.001);
  assert.equal(result.relativeHit, 0);
});

test('edge hits and paddle movement influence the return angle', () => {
  const upperHit = bounceFromPaddle({
    ball: { y: 202, vx: 430, vy: 0 },
    paddle: { ...paddle, vy: -180 },
    direction: -1,
  });
  const lowerHit = bounceFromPaddle({
    ball: { y: 298, vx: -430, vy: 0 },
    paddle: { ...paddle, vy: 180 },
    direction: 1,
  });

  assert.ok(upperHit.vx < 0);
  assert.ok(upperHit.vy < 0);
  assert.ok(lowerHit.vx > 0);
  assert.ok(lowerHit.vy > 0);
});

test('paddle bounce never exceeds the configured speed cap', () => {
  const result = bounceFromPaddle({
    ball: { y: 298, vx: 1200, vy: 700 },
    paddle: { ...paddle, vy: 900 },
    direction: 1,
    maxSpeed: 920,
  });

  assert.ok(Math.hypot(result.vx, result.vy) <= 920.000001);
});

test('a live ball accelerates over time without changing direction', () => {
  const accelerated = accelerateVelocity({ vx: 300, vy: 400, delta: 5, acceleration: 8 });

  assert.equal(Math.round(Math.hypot(accelerated.vx, accelerated.vy)), 540);
  assert.equal(accelerated.vx / accelerated.vy, 0.75);
});

test('passive acceleration respects the maximum speed', () => {
  const accelerated = accelerateVelocity({
    vx: 900,
    vy: 0,
    delta: 10,
    acceleration: 50,
    maxSpeed: 920,
  });

  assert.equal(Math.round(Math.hypot(accelerated.vx, accelerated.vy)), 920);
});

test('serve velocity honors direction and deterministic random input', () => {
  const right = createServeVelocity({ direction: 1, random: () => 0.5 });
  const left = createServeVelocity({ direction: -1, random: () => 0.5 });

  assert.ok(right.vx > 0);
  assert.ok(left.vx < 0);
  assert.ok(Math.abs(right.vy) < 0.001);
  assert.equal(Math.round(Math.hypot(right.vx, right.vy)), 430);
});

test('formatCounter uses two digits without truncating larger records', () => {
  assert.equal(formatCounter(0), '00');
  assert.equal(formatCounter(8), '08');
  assert.equal(formatCounter(124), '124');
});
