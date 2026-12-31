import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isInteractiveControl,
  isMovementActivationKey,
  shouldIgnoreGameShortcut,
} from '../src/game/controls.js';

function stubTarget(matchedSelectors = []) {
  return {
    closest(selector) {
      return matchedSelectors.some((item) => selector.includes(item)) ? { selector } : null;
    },
  };
}

test('global game shortcuts ignore focused interactive controls', () => {
  const button = stubTarget(['button']);
  const canvas = stubTarget();

  assert.equal(isInteractiveControl(button), true);
  assert.equal(isInteractiveControl(canvas), false);
  assert.equal(isInteractiveControl(null), false);
});

test('focused buttons block Space/Enter hijacking without blocking P, M, or paddle keys', () => {
  const button = stubTarget(['button']);
  const select = stubTarget(['select']);
  const canvas = stubTarget();

  assert.equal(shouldIgnoreGameShortcut(button, ' '), true);
  assert.equal(shouldIgnoreGameShortcut(button, 'enter'), true);
  assert.equal(shouldIgnoreGameShortcut(button, 'p'), false);
  assert.equal(shouldIgnoreGameShortcut(button, 'm'), false);
  assert.equal(shouldIgnoreGameShortcut(button, 'w'), false);
  assert.equal(shouldIgnoreGameShortcut(button, 'arrowup'), false);

  assert.equal(shouldIgnoreGameShortcut(select, 'p'), true);
  assert.equal(shouldIgnoreGameShortcut(select, 'w'), true);

  assert.equal(shouldIgnoreGameShortcut(canvas, ' '), false);
  assert.equal(shouldIgnoreGameShortcut(canvas, 'p'), false);
});

test('touch movement buttons recognize standard activation keys', () => {
  assert.equal(isMovementActivationKey(' '), true);
  assert.equal(isMovementActivationKey('Enter'), true);
  assert.equal(isMovementActivationKey('ArrowUp'), false);
});
