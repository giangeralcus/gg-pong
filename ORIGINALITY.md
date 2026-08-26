# Originality notes

GG Pong is a clean-room implementation created in an empty workspace on
2026-08-26. No game source, markup, styles, or assets were copied from another
Pong project.

## Reference audit

Public projects were reviewed only at README/feature level to understand the
common baseline for browser Pong games:

- [Akki-jaiswal/pong-game](https://github.com/Akki-jaiswal/pong-game) — AI,
  difficulty, touch, pause, and scoring are common features.
- [SMenigat/html5-pong](https://github.com/SMenigat/html5-pong) — configurable
  solo/local multiplayer is a common feature.
- [MDJAmin/pong-game-html5-canvas-javascript-browser-game](https://github.com/MDJAmin/pong-game-html5-canvas-javascript-browser-game)
  — local score persistence is a common feature.
- [Imposter-zx/All-Games](https://github.com/Imposter-zx/All-Games) — a unified
  keyboard-navigable retro launcher was considered as a broad menu convention.

The implementation in this repository was then written independently. The
shared resemblance to other Pong games is limited to rules and functional
conventions inherent to the genre: two paddles, a ball, a center line, points,
and first-to-target matches.

## Original additions

- A bespoke GG Pong launcher rather than an in-canvas text prompt.
- Solo and local-versus play in one responsive interface.
- Angle-based returns with paddle-motion influence, hit boosts, and continuous
  no-goal acceleration that resets after every point.
- A rally counter, persistent best rally, and local match record.
- Difficulty profiles with reaction delay, tracking error, and prediction.
- Keyboard, pointer, touch, pause, mute, and reduced-motion-aware presentation.
- Synthesized Web Audio cues, so no third-party sound files are shipped.

## Third-party packages and generated assets

- `@fontsource/press-start-2p` and `@fontsource/space-mono` package open fonts
  distributed under the SIL Open Font License 1.1.
- `assets/arcade-surface.png` and the visual concept in `docs/design/` were
  generated specifically for this project with OpenAI ImageGen. They are not
  taken from another game or repository.
