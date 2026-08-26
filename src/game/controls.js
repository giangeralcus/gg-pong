const INTERACTIVE_SELECTOR = 'button, a, input, select, textarea, [contenteditable="true"]';

export function isInteractiveControl(target) {
  return Boolean(target?.closest?.(INTERACTIVE_SELECTOR));
}

export function isMovementActivationKey(key) {
  return key === ' ' || key === 'Enter';
}
