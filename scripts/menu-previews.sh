#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

mkdir -p public/menu/preview
work=$(mktemp -d)
trap 'rm -f "$work/page.png" "$work/page.webp"; rmdir "$work"' EXIT
for pdf in public/menu/pdf/*.pdf; do
  name=$(basename "$pdf" .pdf)
  width=1650
  if [[ $name == osnovnoe-menu ]]; then width=3400; fi
  count=$(LC_ALL=C pdfinfo "$pdf" | awk '/^Pages:/ {print $2}')
  for ((page=1; page<=count; page++)); do
    output="public/menu/preview/$name-$page.webp"
    pdftoppm -png -singlefile -f "$page" -l "$page" -scale-to-x "$width" -scale-to-y -1 "$pdf" "$work/page"
    cwebp -quiet -q 90 -sharp_yuv "$work/page.png" -o "$work/page.webp"
    mv "$work/page.webp" "$output"
  done
done
