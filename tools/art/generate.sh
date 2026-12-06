#!/bin/zsh
# Regenerate snack photos locally with FLUX.1-schnell (Apache-2.0), then cut out and compress them.
#
#   tools/art/generate.sh                     # every snack missing from art/
#   tools/art/generate.sh fruit/apple 7       # redo one snack with a different seed
#
# Needs: macOS 14+ (Vision cutout), Python with Pillow, and mflux in ~/.venvs/snack-art:
#   uv venv ~/.venvs/snack-art --python 3.11 && VIRTUAL_ENV=~/.venvs/snack-art uv pip install mflux
# The 4-bit model (~9.6 GB, dhairyashil/FLUX.1-schnell-mflux-4bit) downloads on first run.
# Prompts live in prompts.json. Raw generations go to tools/art/raw/ (not committed).

set -e
ROOT=${0:A:h:h:h}
HERE=$ROOT/tools/art
VPY=${MFLUX_PYTHON:-$HOME/.venvs/snack-art/bin/python}
PY=${PYTHON:-python3}
STYLE="centered, three-quarter view from slightly above, isolated on a plain seamless pure white background, soft diffused studio light from upper left, subtle natural contact shadow, sharp detail, 100mm macro lens at f/8, photorealistic food photography, no text, no logos, no packaging print"

[[ -x $HERE/cutout ]] || swiftc -O $HERE/cutout.swift -o $HERE/cutout

if [[ -n $1 ]]; then
  todo=($1); seedarg=()
  [[ -n $2 ]] && seedarg=(--seed $2)
else
  todo=(); seedarg=()
  for key in "${(@f)$($PY -c "import json;print('\n'.join(json.load(open('$HERE/prompts.json'))))")}"; do
    [[ -f $ROOT/art/$key.webp ]] || todo+=($key)
  done
fi

# The model loads once for the whole batch (see flux_batch.py).
(( ${#todo} )) && STYLE=$STYLE PYTHON=$PY $VPY $HERE/flux_batch.py $seedarg $todo
echo "generate finished"
