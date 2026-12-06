"""Generate snack photos with FLUX.1-schnell loaded once, then cut out and compress each one.

Run by generate.sh with the mflux venv's Python:  flux_batch.py [--seed N] key [key ...]
Without --seed, a snack's seed is 1001 + its position in prompts.json, so reruns are reproducible.
Env: STYLE (the shared prompt suffix), PYTHON (a Python with Pillow, for process.py).
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

from mflux.models.common.config import ModelConfig
from mflux.models.flux.variants.txt2img.flux import Flux1

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
MODEL = 'dhairyashil/FLUX.1-schnell-mflux-4bit'

args = sys.argv[1:]
seed = None
if args[:1] == ['--seed']:
    seed, args = int(args[1]), args[2:]

prompts = json.loads((HERE / 'prompts.json').read_text())
order = list(prompts)
flux = Flux1(model_config=ModelConfig.from_name(model_name=MODEL, base_model='schnell'), model_path=MODEL)

for n, key in enumerate(args, 1):
    start = time.time()
    raw = HERE / 'raw' / f'{key}.png'
    out = ROOT / 'art' / f'{key}.webp'
    raw.parent.mkdir(parents=True, exist_ok=True)
    out.parent.mkdir(parents=True, exist_ok=True)
    raw.unlink(missing_ok=True)  # mflux won't overwrite; it would write name_1.png instead
    image = flux.generate_image(
        seed=seed if seed is not None else 1001 + order.index(key),
        prompt=f"Studio food photograph of {prompts[key]}, {os.environ['STYLE']}",
        num_inference_steps=4,
        width=768,
        height=768,
    )
    image.save(path=str(raw))
    subprocess.run([os.environ.get('PYTHON', 'python3'), HERE / 'process.py', HERE / 'cutout', raw, out], check=True)
    print(f'[{n}/{len(args)}] {key} ({time.time() - start:.0f}s)', flush=True)
