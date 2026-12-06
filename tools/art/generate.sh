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
BIN=${MFLUX:-$HOME/.venvs/snack-art/bin/mflux-generate}
PY=${PYTHON:-python3}
STYLE="centered, three-quarter view from slightly above, isolated on a plain seamless pure white background, soft diffused studio light from upper left, subtle natural contact shadow, sharp detail, 100mm macro lens at f/8, photorealistic food photography, no text, no logos, no packaging print"

[[ -x $HERE/cutout ]] || swiftc -O $HERE/cutout.swift -o $HERE/cutout

if [[ -n $1 ]]; then
  keys=($1); force_seed=$2
else
  keys=("${(@f)$($PY -c "import json;print('\n'.join(json.load(open('$HERE/prompts.json'))))")}")
fi

i=0
for key in $keys; do
  i=$((i+1))
  out=$ROOT/art/$key.webp
  [[ -z $1 && -f $out ]] && continue
  raw=$HERE/raw/$key.png
  mkdir -p ${raw:h} ${out:h}
  desc=$($PY -c "import json,sys;print(json.load(open('$HERE/prompts.json'))[sys.argv[1]])" "$key")
  seed=${force_seed:-$((1000 + i))}
  rm -f $raw # mflux writes name_1.png instead of overwriting, which would leave the old raw to be processed
  $BIN --model dhairyashil/FLUX.1-schnell-mflux-4bit --base-model schnell --steps 4 --seed $seed \
    --height 768 --width 768 --prompt "Studio food photograph of $desc, $STYLE" --output $raw >/dev/null 2>&1
  $PY $HERE/process.py $HERE/cutout $raw $out
done
