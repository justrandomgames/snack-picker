# Snack Picker

A two-player, pass-and-play guessing game for one phone. Each player secretly hides their icon on a snack, then you take turns picking snacks. Pick the other player's snack and you lose the round.

Designed by Arthur. Requirements are in [docs/PRD.md](docs/PRD.md).

## Play

Open the GitHub Pages site on a phone. To make it full screen on iPhone, tap Share → **Add to Home Screen**. After the first visit it works offline.

## Develop

Plain HTML, CSS and JavaScript modules. There's no build step and no dependencies.

```bash
npm run serve   # http://localhost:8765
npm test        # rules and layout tests (Node 20+)
```

| Path | What it is |
|------|------------|
| `js/game.js` | Rules as pure functions: hiding, picking, scoring, bonus clock |
| `js/app.js` | Screens, input and animation |
| `js/layout.js` | Board grid: 3 × 7 portrait, 7 × 3 landscape, turning with the phone |
| `js/snacks.js` | The 240 snacks (8 modes × 30; each board shows 21 at random), plus the Sampler and Random options |
| `js/icons.js` | Grey player icons, generated from Phosphor Icons |
| `js/effects.js` | Confetti and balloons |
| `art/<mode>/*.webp` | Snack photos (AI-generated on-device); how to redo one is in [docs/ART-SPEC.md](docs/ART-SPEC.md) |
| `tools/art/` | Photo pipeline: prompts, local FLUX generation, Vision cutout |
| `sw.js` | Offline cache. Bump `VERSION` when snack art changes, so phones re-download it. |

The service worker isn't registered on `localhost`, so caching doesn't get in the way during development.

## Privacy

No accounts, analytics, trackers or third-party requests. The game in progress is saved only in this browser's local storage so a reload doesn't lose it.

## Credits

Player icons: [Phosphor Icons](https://phosphoricons.com) (MIT licence, see `vendor/phosphor-LICENSE`).
