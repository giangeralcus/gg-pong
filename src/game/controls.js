const INTERACTIVE_SELECTOR = 'button, a, input, select, textarea, [contenteditable="true"]';
const FORM_FIELD_SELECTOR = 'input, select, textarea, [contenteditable="true"]';

export function isInteractiveControl(target) {
  return Boolean(target?.closest?.(INTERACTIVE_SELECTOR));
}

export function isMovementActivationKey(key) {
  return key === ' ' || key === 'Enter';
}

export function shouldIgnoreGameShortcut(target, key) {
  if (target?.closest?.(FORM_FIELD_SELECTOR)) return true;
  if (isInteractiveControl(target) && (key === ' ' || key === 'enter')) return true;
  return false;
}
