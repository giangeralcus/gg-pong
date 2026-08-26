import { DIFFICULTIES, FIELD } from './config.js';
import { accelerateVelocity, bounceFromPaddle, clamp, createServeVelocity } from './physics.js';

const COLORS = Object.freeze({
  field: '#031321',
  fieldLine: 'rgba(245, 239, 215, 0.82)',
  fieldDot: 'rgba(104, 230, 173, 0.11)',
  bone: '#f5efd7',
  muted: '#8f938b',
  mint: '#68e6ad',
  orange: '#ff921f',
  ink: '#020d18',
});

function reflectPrediction(value, minimum, maximum) {
  const range = maximum - minimum;
  if (range <= 0) return minimum;
  const wrapped = ((value - minimum) % (range * 2) + range * 2) % (range * 2);
  return minimum + (wrapped <= range ? wrapped : range * 2 - wrapped);
}

export class PongGame {
  constructor(canvas, callbacks = {}) {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new TypeError('PongGame requires a canvas element.');
    }

    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.callbacks = {
      onScore: callbacks.onScore || (() => {}),
      onRally: callbacks.onRally || (() => {}),
      onGameOver: callbacks.onGameOver || (() => {}),
      onPhaseChange: callbacks.onPhaseChange || (() => {}),
      onSound: callbacks.onSound || (() => {}),
    };
    this.context.imageSmoothingEnabled = false;
    this.keys = new Set();
    this.pointerAssignments = new Map();
    this.pointerTargets = [null, null];
    this.aiState = [this._newAiState(), this._newAiState()];
    this.animationFrame = 0;
    this.lastTime = 0;
    this.running = false;
    this.mode = 'preview';
    this.target = 7;
    this.difficulty = 'normal';
    this.phase = 'stopped';
    this.phaseBeforePause = 'playing';
    this.score = [0, 0];
    this.rally = 0;
    this.bestRally = 0;
    this.matchBestRally = 0;
    this.serveTimer = 0;
    this.nextServeDirection = 1;
    this.paddles = [this._newPaddle(0), this._newPaddle(1)];
    this.ball = this._newBall();
    this._loop = this._loop.bind(this);

    this.canvas.addEventListener('pointerdown', (event) => this._onPointerDown(event));
    this.canvas.addEventListener('pointermove', (event) => this._onPointerMove(event));
    this.canvas.addEventListener('pointerup', (event) => this._onPointerEnd(event));
    this.canvas.addEventListener('pointercancel', (event) => this._onPointerEnd(event));
  }

  _newAiState() {
    return { timer: 0, target: FIELD.height / 2 };
  }

  _newPaddle(index) {
    return {
      x: index === 0 ? FIELD.paddleMargin : FIELD.width - FIELD.paddleMargin - FIELD.paddleWidth,
      y: (FIELD.height - FIELD.paddleHeight) / 2,
      width: FIELD.paddleWidth,
      height: FIELD.paddleHeight,
      vy: 0,
    };
  }

  _newBall() {
    return {
      x: FIELD.width / 2,
      y: FIELD.height / 2,
      radius: FIELD.ballRadius,
      vx: 0,
      vy: 0,
    };
  }

  start({ mode = 'solo', target = 7, difficulty = 'normal', bestRally = 0, animate = true } = {}) {
    this.stop();
    this.mode = ['preview', 'solo', 'versus'].includes(mode) ? mode : 'solo';
    this.target = [5, 7, 11].includes(Number(target)) ? Number(target) : 7;
    this.difficulty = DIFFICULTIES[difficulty] ? difficulty : 'normal';
    this.score = this.mode === 'preview' ? [3, 2] : [0, 0];
    this.rally = 0;
    this.bestRally = Math.max(0, Number(bestRally) || 0);
    this.matchBestRally = 0;
    this.paddles = [this._newPaddle(0), this._newPaddle(1)];
    this.aiState = [this._newAiState(), this._newAiState()];
    this.ball = this._newBall();
    this.nextServeDirection = Math.random() < 0.5 ? -1 : 1;
    this.serveTimer = this.mode === 'preview' ? 0.25 : FIELD.serveDelay;
    this.phase = 'serve';
    this.phaseBeforePause = 'playing';
    this.running = true;
    this.lastTime = performance.now();
    this.callbacks.onRally(this._rallyPayload());
    this.callbacks.onPhaseChange(this.phase);
    if (this.mode === 'preview' && !animate) {
      this.phase = 'paused';
      this.ball.x = FIELD.width * 0.62;
      this.ball.y = FIELD.height * 0.54;
      this.ball.vx = FIELD.serveSpeed;
      this._draw();
      this.running = false;
      return;
    }
    this.animationFrame = requestAnimationFrame(this._loop);
  }

  stop() {
    if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
    this.animationFrame = 0;
    this.running = false;
    this.phase = 'stopped';
    this.keys.clear();
    this.pointerAssignments.clear();
    this.pointerTargets = [null, null];
  }

  setKey(key, pressed) {
    const normalized = String(key).toLowerCase();
    if (pressed) this.keys.add(normalized);
    else this.keys.delete(normalized);
  }

  pause() {
    if (this.mode === 'preview' || !['playing', 'serve'].includes(this.phase)) return false;
    this.phaseBeforePause = this.phase;
    this.phase = 'paused';
    this.keys.clear();
    this.callbacks.onPhaseChange(this.phase);
    return true;
  }

  resume() {
    if (this.phase !== 'paused') return false;
    this.phase = this.phaseBeforePause || 'playing';
    this.lastTime = performance.now();
    this.callbacks.onPhaseChange(this.phase);
    return true;
  }

  togglePause() {
    return this.phase === 'paused' ? this.resume() : this.pause();
  }

  getSnapshot() {
    return {
      mode: this.mode,
      phase: this.phase,
      score: [...this.score],
      rally: this.rally,
      bestRally: this.bestRally,
      matchBestRally: this.matchBestRally,
      target: this.target,
    };
  }

  _loop(timestamp) {
    if (!this.running) return;
    const delta = Math.min(Math.max((timestamp - this.lastTime) / 1000, 0), 1 / 30);
    this.lastTime = timestamp;
    this._update(delta);
    this._draw();
    this.animationFrame = requestAnimationFrame(this._loop);
  }

  _update(delta) {
    if (this.phase === 'paused' || this.phase === 'over' || this.phase === 'stopped') return;

    this._updatePaddles(delta);

    if (this.phase === 'serve') {
      this.ball.x = FIELD.width / 2;
      this.ball.y = FIELD.height / 2;
      this.serveTimer -= delta;
      if (this.serveTimer <= 0) {
        const velocity = createServeVelocity({ direction: this.nextServeDirection });
        this.ball.vx = velocity.vx;
        this.ball.vy = velocity.vy;
        this.phase = 'playing';
        if (this.mode !== 'preview') this.callbacks.onSound('serve');
        this.callbacks.onPhaseChange(this.phase);
      }
      return;
    }

    this._updateBall(delta);
  }

  _updatePaddles(delta) {
    if (this.mode === 'preview') {
      this._updateAi(0, delta, DIFFICULTIES.normal);
      this._updateAi(1, delta, DIFFICULTIES.normal);
      return;
    }

    this._updateHuman(0, delta);
    if (this.mode === 'solo') {
      this._updateAi(1, delta, DIFFICULTIES[this.difficulty]);
    } else {
      this._updateHuman(1, delta);
    }
  }

  _updateHuman(index, delta) {
    const paddle = this.paddles[index];
    const previousY = paddle.y;
    const pointerTarget = this.pointerTargets[index];
    let direction = 0;

    if (index === 0) {
      const up = this.keys.has('w') || (this.mode === 'solo' && this.keys.has('arrowup'));
      const down = this.keys.has('s') || (this.mode === 'solo' && this.keys.has('arrowdown'));
      direction = Number(down) - Number(up);
    } else {
      direction = Number(this.keys.has('arrowdown')) - Number(this.keys.has('arrowup'));
    }

    if (direction !== 0) {
      paddle.y += direction * FIELD.paddleSpeed * delta;
    } else if (pointerTarget !== null) {
      const desired = pointerTarget - paddle.height / 2;
      const distance = desired - paddle.y;
      const step = Math.sign(distance) * Math.min(Math.abs(distance), FIELD.paddleSpeed * 1.35 * delta);
      paddle.y += step;
    }

    paddle.y = clamp(paddle.y, 0, FIELD.height - paddle.height);
    paddle.vy = delta > 0 ? (paddle.y - previousY) / delta : 0;
  }

  _updateAi(index, delta, profile) {
    const paddle = this.paddles[index];
    const state = this.aiState[index];
    const previousY = paddle.y;
    state.timer -= delta;

    if (state.timer <= 0) {
      const ballMovingTowardPaddle = index === 0 ? this.ball.vx < 0 : this.ball.vx > 0;
      const paddleX = index === 0 ? paddle.x + paddle.width : paddle.x;
      const travelTime = Math.abs(paddleX - this.ball.x) / Math.max(Math.abs(this.ball.vx), 1);
      const predicted = reflectPrediction(
        this.ball.y + this.ball.vy * travelTime * profile.prediction,
        this.ball.radius,
        FIELD.height - this.ball.radius,
      );
      const centerBias = FIELD.height / 2 + Math.sin(performance.now() / 900 + index) * 34;
      const error = (Math.random() * 2 - 1) * profile.error;
      state.target = (ballMovingTowardPaddle ? predicted : centerBias) + error;
      state.timer = profile.reaction * (0.78 + Math.random() * 0.44);
    }

    const desired = state.target - paddle.height / 2;
    const distance = desired - paddle.y;
    const deadZone = this.mode === 'preview' ? 7 : 11;
    if (Math.abs(distance) > deadZone) {
      paddle.y += Math.sign(distance) * Math.min(Math.abs(distance), profile.maxSpeed * delta);
    }
    paddle.y = clamp(paddle.y, 0, FIELD.height - paddle.height);
    paddle.vy = delta > 0 ? (paddle.y - previousY) / delta : 0;
  }

  _updateBall(delta) {
    const ball = this.ball;
    const accelerated = accelerateVelocity({ vx: ball.vx, vy: ball.vy, delta });
    ball.vx = accelerated.vx;
    ball.vy = accelerated.vy;
    ball.x += ball.vx * delta;
    ball.y += ball.vy * delta;

    if (ball.y - ball.radius <= 0 && ball.vy < 0) {
      ball.y = ball.radius;
      ball.vy *= -1;
      if (this.mode !== 'preview') this.callbacks.onSound('wall');
    } else if (ball.y + ball.radius >= FIELD.height && ball.vy > 0) {
      ball.y = FIELD.height - ball.radius;
      ball.vy *= -1;
      if (this.mode !== 'preview') this.callbacks.onSound('wall');
    }

    const left = this.paddles[0];
    const right = this.paddles[1];
    if (
      ball.vx < 0 &&
      ball.x - ball.radius <= left.x + left.width &&
      ball.x + ball.radius >= left.x &&
      ball.y + ball.radius >= left.y &&
      ball.y - ball.radius <= left.y + left.height
    ) {
      this._returnBall(left, 1);
      ball.x = left.x + left.width + ball.radius;
    } else if (
      ball.vx > 0 &&
      ball.x + ball.radius >= right.x &&
      ball.x - ball.radius <= right.x + right.width &&
      ball.y + ball.radius >= right.y &&
      ball.y - ball.radius <= right.y + right.height
    ) {
      this._returnBall(right, -1);
      ball.x = right.x - ball.radius;
    }

    if (ball.x + ball.radius < 0) this._scorePoint(1);
    else if (ball.x - ball.radius > FIELD.width) this._scorePoint(0);
  }

  _returnBall(paddle, direction) {
    const velocity = bounceFromPaddle({ ball: this.ball, paddle, direction });
    this.ball.vx = velocity.vx;
    this.ball.vy = velocity.vy;
    this.rally += 1;
    this.matchBestRally = Math.max(this.matchBestRally, this.rally);
    this.bestRally = Math.max(this.bestRally, this.rally);
    this.callbacks.onRally(this._rallyPayload());
    if (this.mode !== 'preview') this.callbacks.onSound('paddle');
  }

  _scorePoint(scorer) {
    const completedRally = this.rally;
    this.score[scorer] += 1;
    if (this.mode !== 'preview') this.callbacks.onSound('point');
    this.callbacks.onScore({
      scores: [...this.score],
      scorer,
      rally: completedRally,
      bestRally: this.bestRally,
      matchBestRally: this.matchBestRally,
    });

    if (this.mode === 'preview') {
      if (this.score[0] >= 7 || this.score[1] >= 7) this.score = [3, 2];
      this._prepareServe(scorer === 0 ? 1 : -1, 0.45);
      return;
    }

    if (this.score[scorer] >= this.target) {
      this.phase = 'over';
      this.callbacks.onPhaseChange(this.phase);
      this.callbacks.onGameOver({
        winner: scorer,
        scores: [...this.score],
        bestRally: this.bestRally,
        matchBestRally: this.matchBestRally,
      });
      return;
    }

    this._prepareServe(scorer === 0 ? 1 : -1, FIELD.serveDelay);
  }

  _prepareServe(direction, delay) {
    this.ball = this._newBall();
    this.nextServeDirection = direction;
    this.serveTimer = delay;
    this.rally = 0;
    this.phase = 'serve';
    this.callbacks.onRally(this._rallyPayload());
    this.callbacks.onPhaseChange(this.phase);
  }

  _rallyPayload() {
    return {
      rally: this.rally,
      bestRally: this.bestRally,
      matchBestRally: this.matchBestRally,
    };
  }

  _draw() {
    const context = this.context;
    context.save();
    context.clearRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = COLORS.field;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    context.fillStyle = COLORS.fieldDot;
    for (let y = 54; y < FIELD.height - 32; y += 42) {
      for (let x = 44; x < FIELD.width - 32; x += 42) {
        context.fillRect(x, y, 2, 2);
      }
    }

    context.strokeStyle = COLORS.fieldLine;
    context.lineWidth = 5;
    context.setLineDash([12, 18]);
    context.beginPath();
    context.moveTo(FIELD.width / 2, 76);
    context.lineTo(FIELD.width / 2, FIELD.height - 54);
    context.stroke();
    context.setLineDash([]);

    this._drawScore(context);
    this._drawPaddle(context, this.paddles[0], COLORS.mint);
    this._drawPaddle(context, this.paddles[1], COLORS.bone);

    if (this.phase !== 'serve' || this.serveTimer < 0.4 || this.mode === 'preview') {
      this._drawBall(context);
    }

    context.fillStyle = COLORS.muted;
    context.font = "700 15px 'Space Mono', monospace";
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(`RALLY ${String(this.rally).padStart(2, '0')}`, FIELD.width / 2, FIELD.height - 26);

    if (this.phase === 'serve' && this.mode !== 'preview') {
      context.fillStyle = COLORS.ink;
      context.fillRect(FIELD.width / 2 - 128, FIELD.height / 2 - 36, 256, 72);
      context.strokeStyle = COLORS.mint;
      context.lineWidth = 2;
      context.strokeRect(FIELD.width / 2 - 128, FIELD.height / 2 - 36, 256, 72);
      context.fillStyle = COLORS.bone;
      context.font = "400 18px 'Press Start 2P', monospace";
      context.fillText(this.serveTimer > 0.34 ? 'READY' : 'GO!', FIELD.width / 2, FIELD.height / 2 + 2);
    }

    context.restore();
  }

  _drawScore(context) {
    const opponent = this.mode === 'solo' ? 'CPU' : 'P2';
    context.textAlign = 'center';
    context.textBaseline = 'top';
    context.font = "700 13px 'Space Mono', monospace";
    context.fillStyle = COLORS.mint;
    context.fillText('P1', FIELD.width / 2 - 132, 24);
    context.fillStyle = COLORS.bone;
    context.fillText(opponent, FIELD.width / 2 + 132, 24);

    context.font = "400 52px 'Press Start 2P', monospace";
    context.fillStyle = COLORS.mint;
    context.fillText(String(this.score[0]), FIELD.width / 2 - 132, 54);
    context.fillStyle = COLORS.bone;
    context.fillText(String(this.score[1]), FIELD.width / 2 + 132, 54);
  }

  _drawPaddle(context, paddle, color) {
    context.save();
    context.fillStyle = color;
    context.shadowColor = color;
    context.shadowBlur = 7;
    context.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
    context.restore();
  }

  _drawBall(context) {
    const size = this.ball.radius * 2;
    context.save();
    context.fillStyle = 'rgba(255, 146, 31, 0.16)';
    const direction = Math.sign(this.ball.vx || 1);
    context.fillRect(
      this.ball.x - this.ball.radius - direction * 16,
      this.ball.y - this.ball.radius + 3,
      size,
      size - 6,
    );
    context.fillStyle = COLORS.orange;
    context.shadowColor = COLORS.orange;
    context.shadowBlur = 8;
    context.fillRect(this.ball.x - this.ball.radius, this.ball.y - this.ball.radius, size, size);
    context.restore();
  }

  _eventToField(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  _onPointerDown(event) {
    if (this.mode === 'preview' || !['playing', 'serve'].includes(this.phase)) return;
    event.preventDefault();
    const point = this._eventToField(event);
    const side = this.mode === 'solo' ? 0 : point.x < FIELD.width / 2 ? 0 : 1;
    this.pointerAssignments.set(event.pointerId, side);
    this.pointerTargets[side] = point.y;
    this.canvas.setPointerCapture?.(event.pointerId);
  }

  _onPointerMove(event) {
    const side = this.pointerAssignments.get(event.pointerId);
    if (side === undefined) return;
    event.preventDefault();
    this.pointerTargets[side] = this._eventToField(event).y;
  }

  _onPointerEnd(event) {
    const side = this.pointerAssignments.get(event.pointerId);
    if (side === undefined) return;
    this.pointerAssignments.delete(event.pointerId);
    const stillAssigned = [...this.pointerAssignments.values()].includes(side);
    if (!stillAssigned) this.pointerTargets[side] = null;
  }
}
