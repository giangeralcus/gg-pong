# GG Pong

An original, browser-first Pong arcade: fast to open, easy to share, and built
with the clear keyboard-first menu language of classic Tetris and Snake
launchers without copying their art or source.

## Play

- Live site: <https://giangeralcus.github.io/gg-pong/>
- Source: <https://github.com/giangeralcus/gg-pong>
- Instagram: [@giangeralcus](https://www.instagram.com/giangeralcus/)
- Solo: move with `W` / `S` or `Arrow Up` / `Arrow Down`.
- Two player: Player 1 uses `W` / `S`; Player 2 uses the arrow keys.
- Touch/pointer: drag on the left or right half of the arena.
- Pause with `P`, `Space`, or `Esc`; press `Esc` again from the pause screen to leave.

First to the configured target wins. Every paddle return increases the rally;
the ball also accelerates continuously until somebody scores. The longest
rally and local match record persist in the browser.

## Features

- Solo vs CPU with Easy, Normal, and Hard profiles.
- Local two-player mode.
- First-to-5, first-to-7, or first-to-11 matches.
- Live point scoring, rally scoring, match result, and persistent local stats.
- Continuous no-goal acceleration plus a small boost on every paddle return.
- Keyboard-navigable launcher plus mouse, touch, and pointer controls.
- Pause, mute, synthesized arcade sound, and responsive layout.
- No game engine, no copied source, and no runtime service dependency.

## Development

Requires Node.js 24+.

```bash
npm install
npm run dev
```

Verification:

```bash
npm run check
```

The site is deployed from `main` with the GitHub Pages workflow in
`.github/workflows/pages.yml`.

## Originality

This repository was implemented from scratch. Public Pong repositories were
used only to audit common feature conventions; no source was copied. The full
reference and dependency record is in [ORIGINALITY.md](./ORIGINALITY.md).

## License

MIT © 2026 Gian.
