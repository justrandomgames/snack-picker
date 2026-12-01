# Snack art spec

Every snack is a standalone SVG at `art/<mode>/<id>.svg`. The game shows it with `<img>`, on a light wooden cheese board (base colour about `#d8a66a`, with darker grain), at sizes from about 44px to 120px.

## Format
- `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">`
- Transparent background. No `<script>`, `<image>`, `<foreignObject>`, external references, web fonts or CSS imports.
- Prefix every `id` with the snack id (for example `cheddar-rind`), so files can be inlined later without clashes.
- Prefer gradients to filters. Avoid `feGaussianBlur` and other filters unless they're essential.
- Keep each file under about 6 KB. Make sure it's valid XML: `xmllint --noout file.svg`.

## Look
- **Realistic illustration**, like a high-quality food icon set: real proportions and colours, with volume from linear and radial gradients, a soft specular highlight, and texture where the real food has it (seeds, holes, salt, sugar, grain, rind). Not flat cartoon, no faces, no googly eyes.
- **Light comes from the upper left.** Shade the lower-right side darker.
- Edges use a darker shade of the food's own colour, never a black outline.
- **Soft contact shadow:** an ellipse under the food, filled with a radial gradient from about `rgba(70,35,0,0.35)` to transparent, so the food sits on the board.
- The subject is centred and fills about 70–85% of the box, with at least 6 units of margin on every side.
- **Must read at 48px.** Give it a strong, distinctive silhouette and colour. Within a mode, every snack must be easy to tell apart from the other 20 at a glance. Vary shape, colour and angle on purpose.

## Unbranded (hard rule)
No text, letters, numbers, logos, brand names or mascots. Don't copy a brand's distinctive trade dress. Specifically:
- No orange-and-brown peanut-butter-cup wrapper.
- No teardrop-shaped foil chocolate with a paper plume.
- No candy-coated lentils printed with letters.
- No four-finger wafer bar.
- No fish-shaped cracker.
- No woven-wheat square texture.
- No red-wax mini cheese rounds.
- No foil-wrapped cheese wedges in a round box.
- No apple with a bite taken out, and no apple silhouette that resembles a tech logo.

Generic food shapes are fine. Wrappers, where shown, are plain: no printing.
