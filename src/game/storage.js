import { DEFAULT_SETTINGS, EMPTY_STATS } from './config.js';

const STATS_KEY = 'gg-pong.stats.v1';
const SETTINGS_KEY = 'gg-pong.settings.v1';

function safeRead(storage, key, fallback) {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return { ...fallback };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...fallback, ...parsed } : { ...fallback };
  } catch {
    return { ...fallback };
  }
}

function safeWrite(storage, key, value) {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private or embedded contexts. The game still runs.
  }
  return value;
}

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function finiteNonNegative(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.trunc(number) : fallback;
}

export function loadStats(storage) {
  storage = resolveStorage(storage);
  const raw = safeRead(storage, STATS_KEY, EMPTY_STATS);
  return {
    bestRally: finiteNonNegative(raw.bestRally, 0),
    wins: finiteNonNegative(raw.wins, 0),
    losses: finiteNonNegative(raw.losses, 0),
    matches: finiteNonNegative(raw.matches, 0),
  };
}

export function saveStats(stats, storage) {
  storage = resolveStorage(storage);
  return safeWrite(storage, STATS_KEY, {
    bestRally: finiteNonNegative(stats.bestRally, 0),
    wins: finiteNonNegative(stats.wins, 0),
    losses: finiteNonNegative(stats.losses, 0),
    matches: finiteNonNegative(stats.matches, 0),
  });
}

export function recordMatch({ stats, didWin, bestRally }, storage) {
  const next = {
    ...stats,
    bestRally: Math.max(finiteNonNegative(stats.bestRally, 0), finiteNonNegative(bestRally, 0)),
    wins: finiteNonNegative(stats.wins, 0) + (didWin ? 1 : 0),
    losses: finiteNonNegative(stats.losses, 0) + (didWin ? 0 : 1),
    matches: finiteNonNegative(stats.matches, 0) + 1,
  };
  return saveStats(next, storage);
}

export function loadSettings(storage) {
  storage = resolveStorage(storage);
  const raw = safeRead(storage, SETTINGS_KEY, DEFAULT_SETTINGS);
  const difficulty = ['easy', 'normal', 'hard'].includes(raw.difficulty)
    ? raw.difficulty
    : DEFAULT_SETTINGS.difficulty;
  const target = [5, 7, 11].includes(Number(raw.target))
    ? Number(raw.target)
    : DEFAULT_SETTINGS.target;
  return {
    difficulty,
    target,
    sound: raw.sound !== false,
  };
}

export function saveSettings(settings, storage) {
  storage = resolveStorage(storage);
  const next = {
    difficulty: ['easy', 'normal', 'hard'].includes(settings.difficulty)
      ? settings.difficulty
      : DEFAULT_SETTINGS.difficulty,
    target: [5, 7, 11].includes(Number(settings.target))
      ? Number(settings.target)
      : DEFAULT_SETTINGS.target,
    sound: Boolean(settings.sound),
  };
  return safeWrite(storage, SETTINGS_KEY, next);
}

export const STORAGE_KEYS = Object.freeze({ stats: STATS_KEY, settings: SETTINGS_KEY });
