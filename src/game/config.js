export const FIELD = Object.freeze({
  width: 960,
  height: 600,
  paddleWidth: 16,
  paddleHeight: 104,
  paddleMargin: 42,
  paddleSpeed: 560,
  ballRadius: 9,
  serveSpeed: 430,
  maxBallSpeed: 920,
  passiveAcceleration: 8,
  maxBounceAngle: Math.PI * 0.36,
  serveDelay: 1.15,
});

export const DIFFICULTIES = Object.freeze({
  easy: Object.freeze({
    maxSpeed: 360,
    reaction: 0.2,
    error: 68,
    prediction: 0.08,
  }),
  normal: Object.freeze({
    maxSpeed: 470,
    reaction: 0.12,
    error: 34,
    prediction: 0.42,
  }),
  hard: Object.freeze({
    maxSpeed: 585,
    reaction: 0.065,
    error: 14,
    prediction: 0.76,
  }),
});

export const DEFAULT_SETTINGS = Object.freeze({
  difficulty: 'normal',
  target: 7,
  sound: true,
});

export const EMPTY_STATS = Object.freeze({
  bestRally: 0,
  wins: 0,
  losses: 0,
  matches: 0,
});
