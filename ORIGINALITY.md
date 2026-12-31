# Notes & Credits

GG Pong is a standalone browser game written from scratch with vanilla
JavaScript, HTML5 Canvas, CSS, and the Web Audio API.

## Implementation

Pure collision math, input guards, and `localStorage` helpers
(`src/game/physics.js`, `src/game/controls.js`, `src/game/storage.js`) stay
separate from DOM wiring so they can be verified directly with `node --test`.
`src/game/PongGame.js` drives both the playable arena and the attract-mode menu
preview, while `src/game/audio.js` synthesizes all arcade sound effects at
runtime with Web Audio oscillators instead of shipping audio files.

## Credits & Licenses

- **Code:** [MIT License](./LICENSE) © 2026 Gian Geralcus.
- **Fonts:** Press Start 2P (`@fontsource/press-start-2p`) and Space Mono
  (`@fontsource/space-mono`), distributed under the SIL Open Font License 1.1.
- **Artwork:** `assets/arcade-surface.png` and
  `docs/design/gg-pong-concept.png` were created specifically for GG Pong.
