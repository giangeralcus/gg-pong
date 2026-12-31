import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/space-mono/latin-400.css';
import '@fontsource/space-mono/latin-700.css';
import './style.css';

import { ArcadeAudio } from './game/audio.js';
import {
  isInteractiveControl,
  isMovementActivationKey,
  shouldIgnoreGameShortcut,
} from './game/controls.js';
import { PongGame } from './game/PongGame.js';
import { formatCounter } from './game/physics.js';
import {
  loadSettings,
  loadStats,
  recordMatch,
  saveSettings,
  saveStats,
} from './game/storage.js';

const elements = {
  menuScreen: document.querySelector('#menu-screen'),
  gameScreen: document.querySelector('#game-screen'),
  menuItems: [...document.querySelectorAll('.menu-item')],
  previewCanvas: document.querySelector('#preview-canvas'),
  gameCanvas: document.querySelector('#game-canvas'),
  menuBestRally: document.querySelector('#menu-best-rally'),
  menuWins: document.querySelector('#menu-wins'),
  liveRally: document.querySelector('#live-rally'),
  liveBestRally: document.querySelector('#live-best-rally'),
  matchKicker: document.querySelector('#match-kicker'),
  matchTarget: document.querySelector('#match-target'),
  controlSummary: document.querySelector('#control-summary'),
  touchPlayerTwo: document.querySelector('#touch-player-two'),
  pauseOverlay: document.querySelector('#pause-overlay'),
  pauseButton: document.querySelector('#pause-button'),
  resumeButton: document.querySelector('#resume-button'),
  exitButton: document.querySelector('#exit-button'),
  pauseMenuButton: document.querySelector('#pause-menu-button'),
  menuSoundButton: document.querySelector('#menu-sound-button'),
  gameSoundButton: document.querySelector('#game-sound-button'),
  liveAnnouncer: document.querySelector('#live-announcer'),
  howToDialog: document.querySelector('#how-to-dialog'),
  settingsDialog: document.querySelector('#settings-dialog'),
  settingsForm: document.querySelector('#settings-form'),
  difficultySelect: document.querySelector('#difficulty-select'),
  soundToggle: document.querySelector('#sound-toggle'),
  resultDialog: document.querySelector('#result-dialog'),
  resultKicker: document.querySelector('#result-kicker'),
  resultTitle: document.querySelector('#result-title'),
  resultScore: document.querySelector('#result-score'),
  resultDetail: document.querySelector('#result-detail'),
  rematchButton: document.querySelector('#rematch-button'),
  resultMenuButton: document.querySelector('#result-menu-button'),
  touchButtons: [...document.querySelectorAll('[data-touch-key]')],
};

let settings = loadSettings();
let stats = loadStats();
let selectedMenuIndex = 0;
let currentMode = 'solo';
let resultTimer = 0;

const audio = new ArcadeAudio(settings.sound);
const preview = new PongGame(elements.previewCanvas);
const game = new PongGame(elements.gameCanvas, {
  onScore: handleScore,
  onRally: handleRally,
  onGameOver: handleGameOver,
  onPhaseChange: handlePhaseChange,
  onSound: (sound) => audio.play(sound),
});

await document.fonts?.ready;
renderStats();
renderSoundState();
startPreview();

document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
document.addEventListener('keydown', () => audio.unlock(), { once: true });

elements.menuItems.forEach((button, index) => {
  button.addEventListener('pointerenter', () => selectMenuItem(index));
  button.addEventListener('focus', () => selectMenuItem(index));
  button.addEventListener('click', () => activateMenuAction(button.dataset.menuAction));
});

elements.menuSoundButton.addEventListener('click', toggleSound);
elements.gameSoundButton.addEventListener('click', toggleSound);
elements.pauseButton.addEventListener('click', () => game.togglePause());
elements.resumeButton.addEventListener('click', () => game.resume());
elements.exitButton.addEventListener('click', returnToMenu);
elements.pauseMenuButton.addEventListener('click', returnToMenu);
elements.rematchButton.addEventListener('click', rematch);
elements.resultMenuButton.addEventListener('click', returnToMenu);

elements.settingsForm.addEventListener('submit', (event) => {
  if (event.submitter?.value !== 'save') return;
  event.preventDefault();
  const formData = new FormData(elements.settingsForm);
  settings = saveSettings({
    difficulty: formData.get('difficulty'),
    target: Number(formData.get('target')),
    sound: elements.soundToggle.checked,
  });
  audio.setEnabled(settings.sound);
  renderSoundState();
  audio.play('select');
  elements.settingsDialog.close('save');
});

elements.resultDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  returnToMenu();
});

[elements.howToDialog, elements.settingsDialog].forEach((dialog) => {
  dialog.addEventListener('close', () => {
    if (!elements.menuScreen.hidden) startPreview();
  });
});

elements.touchButtons.forEach((button) => {
  const key = button.dataset.touchKey;
  let assistiveReleaseTimer = 0;
  const press = (event) => {
    if (event?.pointerId !== undefined) button.focus({ preventScroll: true });
    event?.preventDefault();
    button.classList.add('is-held');
    if (event?.pointerId !== undefined) button.setPointerCapture?.(event.pointerId);
    game.setKey(key, true);
  };
  const release = (event) => {
    event?.preventDefault();
    button.classList.remove('is-held');
    game.setKey(key, false);
  };
  button.addEventListener('pointerdown', press);
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('keydown', (event) => {
    if (!isMovementActivationKey(event.key) || event.repeat) return;
    press(event);
  });
  button.addEventListener('keyup', (event) => {
    if (!isMovementActivationKey(event.key)) return;
    release(event);
  });
  button.addEventListener('blur', () => release());
  button.addEventListener('click', (event) => {
    if (event.detail !== 0) return;
    window.clearTimeout(assistiveReleaseTimer);
    press(event);
    assistiveReleaseTimer = window.setTimeout(() => release(), 180);
  });
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  const dialogOpen = Boolean(document.querySelector('dialog[open]'));

  if (!elements.menuScreen.hidden && !dialogOpen) {
    if (key === 'arrowdown' || key === 'arrowup') {
      event.preventDefault();
      const direction = key === 'arrowdown' ? 1 : -1;
      selectMenuItem((selectedMenuIndex + direction + elements.menuItems.length) % elements.menuItems.length, true);
    } else if (key === 'enter') {
      event.preventDefault();
      elements.menuItems[selectedMenuIndex].click();
    }
    return;
  }

  if (elements.gameScreen.hidden || dialogOpen) return;

  if (key === 'escape') {
    event.preventDefault();
    if (event.repeat) return;
    if (game.getSnapshot().phase === 'paused') returnToMenu();
    else game.pause();
    return;
  }

  if (shouldIgnoreGameShortcut(event.target, key)) return;

  if (['w', 's', 'arrowup', 'arrowdown', ' ', 'p', 'm'].includes(key)) {
    event.preventDefault();
  }
  if (event.repeat && [' ', 'p', 'm'].includes(key)) return;

  if (key === ' ' || key === 'p') {
    game.togglePause();
  } else if (key === 'm') {
    toggleSound();
  } else {
    game.setKey(key, true);
  }
});

document.addEventListener('keyup', (event) => {
  if (elements.gameScreen.hidden) return;
  game.setKey(event.key, false);
});

window.addEventListener('blur', () => {
  if (!elements.gameScreen.hidden && !elements.resultDialog.open) game.pause();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && !elements.gameScreen.hidden) game.pause();
});

function selectMenuItem(index, focus = false) {
  selectedMenuIndex = index;
  elements.menuItems.forEach((button, buttonIndex) => {
    button.classList.toggle('is-selected', buttonIndex === index);
  });
  if (focus) elements.menuItems[index].focus();
}

function activateMenuAction(action) {
  audio.play('select');
  if (action === 'solo' || action === 'versus') {
    startMatch(action);
  } else if (action === 'how-to') {
    preview.stop();
    elements.howToDialog.showModal();
  } else if (action === 'settings') {
    openSettings();
  }
}

function startPreview() {
  const reduceMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
  preview.start({ mode: 'preview', bestRally: stats.bestRally, animate: !reduceMotion });
}

function startMatch(mode) {
  window.clearTimeout(resultTimer);
  currentMode = mode;
  preview.stop();
  elements.menuScreen.hidden = true;
  elements.gameScreen.hidden = false;
  elements.pauseOverlay.hidden = true;
  elements.matchKicker.textContent = mode === 'solo' ? 'Solo vs CPU' : 'Local 2 player';
  elements.matchTarget.textContent = String(settings.target);
  elements.controlSummary.textContent =
    mode === 'solo' ? 'W/S or ↑/↓ to move' : 'P1 W/S  •  P2 ↑/↓';
  elements.touchPlayerTwo.hidden = mode === 'solo';
  elements.liveRally.textContent = '00';
  elements.liveBestRally.textContent = formatCounter(stats.bestRally);
  game.start({
    mode,
    target: settings.target,
    difficulty: settings.difficulty,
    bestRally: stats.bestRally,
  });
  elements.gameCanvas.focus();
}

function rematch() {
  elements.resultDialog.close('rematch');
  startMatch(currentMode);
}

function returnToMenu() {
  window.clearTimeout(resultTimer);
  if (elements.resultDialog.open) elements.resultDialog.close('menu');
  game.stop();
  elements.touchButtons.forEach((button) => button.classList.remove('is-held'));
  elements.gameScreen.hidden = true;
  elements.menuScreen.hidden = false;
  elements.pauseOverlay.hidden = true;
  renderStats();
  startPreview();
  selectMenuItem(0, true);
  announce('Main menu.');
}

function handleScore({ scores, scorer, rally }) {
  const scorerName = scorer === 0 ? 'Player 1' : currentMode === 'solo' ? 'CPU' : 'Player 2';
  announce(`${scorerName} scores. ${scores[0]} to ${scores[1]}. Rally ${rally}.`);
}

function handleRally({ rally, bestRally }) {
  elements.liveRally.textContent = formatCounter(rally);
  elements.liveBestRally.textContent = formatCounter(bestRally);
  if (bestRally > stats.bestRally) {
    stats = saveStats({ ...stats, bestRally });
    renderStats();
  }
}

function handleGameOver({ winner, scores, bestRally, matchBestRally }) {
  const didPlayerOneWin = winner === 0;
  stats = recordMatch({ stats, didWin: didPlayerOneWin, bestRally });
  renderStats();
  audio.play('win');

  const winnerName = didPlayerOneWin ? 'Player 1' : currentMode === 'solo' ? 'CPU' : 'Player 2';
  elements.resultKicker.textContent = currentMode === 'solo' ? 'Solo match complete' : 'Versus match complete';
  elements.resultTitle.textContent = `${winnerName} wins`;
  elements.resultScore.textContent = `${scores[0]} — ${scores[1]}`;
  elements.resultDetail.textContent = `Match rally ${formatCounter(matchBestRally)}  •  All-time ${formatCounter(stats.bestRally)}`;
  announce(`${winnerName} wins ${scores[0]} to ${scores[1]}.`);

  resultTimer = window.setTimeout(() => {
    if (!elements.gameScreen.hidden && !elements.resultDialog.open) {
      elements.resultDialog.showModal();
      elements.rematchButton.focus();
    }
  }, 420);
}

function handlePhaseChange(phase) {
  elements.pauseOverlay.hidden = phase !== 'paused';
  if (phase === 'paused') {
    announce('Match paused.');
    requestAnimationFrame(() => elements.resumeButton.focus());
  } else if (phase === 'playing' || phase === 'serve') {
    const focusInHiddenPause = elements.pauseOverlay.contains(document.activeElement);
    if (focusInHiddenPause || !isInteractiveControl(document.activeElement)) {
      elements.gameCanvas.focus();
    }
  }
}

function openSettings() {
  preview.stop();
  elements.difficultySelect.value = settings.difficulty;
  elements.soundToggle.checked = settings.sound;
  const targetInput = elements.settingsForm.querySelector(`input[name="target"][value="${settings.target}"]`);
  if (targetInput) targetInput.checked = true;
  elements.settingsDialog.showModal();
}

function toggleSound() {
  settings = saveSettings({ ...settings, sound: !settings.sound });
  audio.setEnabled(settings.sound);
  renderSoundState();
  if (settings.sound) {
    audio.unlock().then(() => audio.play('select'));
  }
}

function renderSoundState() {
  const muted = !settings.sound;
  [elements.menuSoundButton, elements.gameSoundButton].forEach((button) => {
    button.setAttribute('aria-pressed', String(muted));
    button.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute sound');
  });
  elements.soundToggle.checked = settings.sound;
}

function renderStats() {
  elements.menuBestRally.textContent = formatCounter(stats.bestRally);
  elements.menuWins.textContent = formatCounter(stats.wins);
}

function announce(message) {
  elements.liveAnnouncer.textContent = '';
  requestAnimationFrame(() => {
    elements.liveAnnouncer.textContent = message;
  });
}
