# GG Pong

A browser Pong arcade with solo CPU and local two-player modes, a keyboard-first
cabinet menu, and synthesized Web Audio sound.

This game covers just the simple basics — feel free to fork it and continue
developing it however you like.

Made by **Gian Geralcus** · [GitHub](https://github.com/giangeralcus) · [Instagram @giangeralcus](https://www.instagram.com/giangeralcus/)

## Play

- Live site: <https://giangeralcus.github.io/gg-pong/>
- Source: <https://github.com/giangeralcus/gg-pong>
- Instagram: [@giangeralcus](https://www.instagram.com/giangeralcus/)
- Solo: move with `W` / `S` or `Arrow Up` / `Arrow Down`.
- Two player: Player 1 uses `W` / `S`; Player 2 uses the arrow keys.
- Touch/pointer: drag on the left or right half of the arena.
- Pause with `P`, `Space`, or `Esc` (press `Esc` again while paused to leave); mute with `M`.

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
- Vanilla JavaScript, Canvas, and Web Audio with no external runtime services.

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

## Notes & Credits

Implementation notes, font attributions, and asset credits are in
[ORIGINALITY.md](./ORIGINALITY.md).

## License

MIT © 2026 Gian Geralcus.
