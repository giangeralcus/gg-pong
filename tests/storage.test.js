import test from 'node:test';
import assert from 'node:assert/strict';

import {
  loadSettings,
  loadStats,
  recordMatch,
  saveSettings,
  STORAGE_KEYS,
} from '../src/game/storage.js';

function createStorage(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    values,
  };
}

test('corrupt local stats recover to safe defaults', () => {
  const storage = createStorage({ [STORAGE_KEYS.stats]: '{not-json' });
  assert.deepEqual(loadStats(storage), { bestRally: 0, wins: 0, losses: 0, matches: 0 });
});

test('recordMatch increments the correct record and preserves best rally', () => {
  const storage = createStorage();
  const first = recordMatch(
    {
      stats: { bestRally: 7, wins: 2, losses: 1, matches: 3 },
      didWin: true,
      bestRally: 12,
    },
    storage,
  );
  const second = recordMatch({ stats: first, didWin: false, bestRally: 4 }, storage);

  assert.deepEqual(second, { bestRally: 12, wins: 3, losses: 2, matches: 5 });
  assert.deepEqual(loadStats(storage), second);
});

test('settings are validated before persistence', () => {
  const storage = createStorage();
  saveSettings({ difficulty: 'impossible', target: 99, sound: 0 }, storage);
  assert.deepEqual(loadSettings(storage), { difficulty: 'normal', target: 7, sound: false });

  saveSettings({ difficulty: 'hard', target: 11, sound: true }, storage);
  assert.deepEqual(loadSettings(storage), { difficulty: 'hard', target: 11, sound: true });
});

test('blocked localStorage access falls back without stopping startup', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('Storage is blocked');
    },
  });

  try {
    assert.deepEqual(loadStats(), { bestRally: 0, wins: 0, losses: 0, matches: 0 });
    assert.deepEqual(loadSettings(), { difficulty: 'normal', target: 7, sound: true });
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
