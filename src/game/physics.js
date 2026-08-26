import { FIELD } from './config.js';

export function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function createServeVelocity({
  speed = FIELD.serveSpeed,
  direction = 1,
  random = Math.random,
} = {}) {
  const angle = (random() * 0.7 - 0.35) * (Math.PI / 3);
  return {
    vx: Math.cos(angle) * speed * Math.sign(direction || 1),
    vy: Math.sin(angle) * speed,
  };
}

export function bounceFromPaddle({
  ball,
  paddle,
  direction,
  speedIncrease = 1.045,
  maxSpeed = FIELD.maxBallSpeed,
  maxBounceAngle = FIELD.maxBounceAngle,
}) {
  const paddleCenter = paddle.y + paddle.height / 2;
  const relativeHit = clamp((ball.y - paddleCenter) / (paddle.height / 2), -1, 1);
  const angle = relativeHit * maxBounceAngle;
  const currentSpeed = Math.hypot(ball.vx, ball.vy);
  const nextSpeed = Math.min(currentSpeed * speedIncrease + 3, maxSpeed);
  const paddleInfluence = clamp((paddle.vy || 0) * 0.12, -120, 120);
  let vx = Math.cos(angle) * nextSpeed * Math.sign(direction || 1);
  let vy = Math.sin(angle) * nextSpeed + paddleInfluence;

  const influencedSpeed = Math.hypot(vx, vy);
  if (influencedSpeed > maxSpeed) {
    const scale = maxSpeed / influencedSpeed;
    vx *= scale;
    vy *= scale;
  }

  return { vx, vy, relativeHit };
}

export function accelerateVelocity({
  vx,
  vy,
  delta,
  acceleration = FIELD.passiveAcceleration,
  maxSpeed = FIELD.maxBallSpeed,
}) {
  const currentSpeed = Math.hypot(vx, vy);
  if (currentSpeed === 0 || delta <= 0 || acceleration <= 0) return { vx, vy };
  const nextSpeed = Math.min(currentSpeed + acceleration * delta, maxSpeed);
  const scale = nextSpeed / currentSpeed;
  return { vx: vx * scale, vy: vy * scale };
}

export function formatCounter(value) {
  return String(Math.max(0, Math.trunc(value))).padStart(2, '0');
}
