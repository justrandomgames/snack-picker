# Snack art spec

Every snack is a photo-realistic image at `art/<mode>/<id>.webp`: 360 × 360, with a transparent background and the snack centred. The game shows it with `<img>` on a wooden cheese board, at sizes from about 44px to 120px. CSS adds a soft drop shadow.

## How the photos are made

The images are AI-generated **on this Mac**. Nothing is uploaded.

1. **Generate:** [FLUX.1-schnell](https://huggingface.co/black-forest-labs/FLUX.1-schnell) (Apache-2.0, so fine for a public game) runs locally through [mflux](https://github.com/filipstrand/mflux), using the 4-bit build `dhairyashil/FLUX.1-schnell-mflux-4bit`. Every snack uses the same studio style: white seamless background, light from the upper left, three-quarter view from slightly above.
2. **Cut out:** Apple Vision's on-device subject lifting (`tools/art/cutout.swift`) removes the background.
3. **Fit:** `tools/art/process.py` trims to the snack, centres it with a margin (the snack fills 86% of the square), and saves WebP with transparency at quality 82. Each file is about 5–25 KB.

`tools/art/generate.sh` with no arguments makes every snack in `prompts.json` that has no photo yet. It loads the model once for the whole batch (`tools/art/flux_batch.py`), which takes about a minute a photo. To add snacks, add them to `js/snacks.js` and `prompts.json`, then run it. New prompts go at the end of `prompts.json`: a snack's default seed comes from its position.

To redo one snack, edit its line in `tools/art/prompts.json` if needed, then run:

```bash
tools/art/generate.sh fruit/apple 7   # 7 is a new seed; try others until it looks right
```

After changing any art, bump `VERSION` in `sw.js` so phones drop their cached copies.

## Rules

- **Unbranded (hard rule).** No text, letters, numbers, logos, brand names or mascots, and no copies of a brand's distinctive trade dress. Specifically:
  - No orange-and-brown peanut-butter-cup wrapper.
  - No teardrop-shaped foil chocolate with a paper plume.
  - No candy-coated lentils printed with letters.
  - No four-finger wafer bar.
  - No fish-shaped cracker.
  - No woven-wheat square.
  - No red-wax mini cheese rounds.
  - No foil-wrapped cheese wedges in a round box.
  - No apple with a bite taken out.
  - No embossed pattern on chocolate sandwich cookies.
  - No paper slip in fortune cookies (it would carry text).

  Check every generated image for stray lettering.
- **Readable at 48px.** Each snack needs a distinctive shape and colour, and must be easy to tell apart from the other 20 in its mode.
- **One snack per image** (or one small natural group, like a cherry pair or a few jelly beans), with the whole subject in frame.

The original SVG drawings from the first version are in the git history (commit `0d5208f`).
