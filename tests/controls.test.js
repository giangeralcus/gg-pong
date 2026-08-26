import test from 'node:test';
import assert from 'node:assert/strict';

import { isInteractiveControl, isMovementActivationKey } from '../src/game/controls.js';

test('global game shortcuts ignore focused interactive controls', () => {
  const button = { closest: () => ({ tagName: 'BUTTON' }) };
  const canvas = { closest: () => null };

  assert.equal(isInteractiveControl(button), true);
  assert.equal(isInteractiveControl(canvas), false);
  assert.equal(isInteractiveControl(null), false);
});

test('touch movement buttons recognize standard activation keys', () => {
  assert.equal(isMovementActivationKey(' '), true);
  assert.equal(isMovementActivationKey('Enter'), true);
  assert.equal(isMovementActivationKey('ArrowUp'), false);
});
