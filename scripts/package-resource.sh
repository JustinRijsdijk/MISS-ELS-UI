#!/usr/bin/env bash
# Packs only what the FiveM server needs at runtime into dist/MISS-ELS-UI and
# dist/MISS-ELS-UI.zip: the manifest, the Lua scripts, the NUI host page and
# the themes (with the built default theme). No sources, node_modules,
# packages, tests or docs.
#
# Run `npm run build` first. Usage: scripts/package-resource.sh
set -euo pipefail

cd "$(dirname "$0")/.."

name=MISS-ELS-UI
out="dist/$name"

if [[ ! -f themes/default/index.html ]]; then
    echo "themes/default/index.html is missing: run 'npm run build' first" >&2
    exit 1
fi

rm -rf "$out" "dist/$name.zip"
mkdir -p "$out"

# Keep this list in step with fxmanifest.lua. LICENSE ships because MIT asks
# for it to travel with the code.
cp -r fxmanifest.lua config.lua LICENSE client shared server html themes "$out/"

# Every path fxmanifest.lua names (without wildcards) must be in the package.
missing=0
while read -r path; do
    if [[ ! -e "$out/$path" ]]; then
        echo "fxmanifest.lua names $path, but it isn't in the package" >&2
        missing=1
    fi
done < <(grep -oE "'[^']+\.(lua|html|js|css|json)'" fxmanifest.lua | tr -d "'" | grep -v '\*')
if [[ $missing -ne 0 ]]; then
    exit 1
fi

# Every theme needs a theme.json and an index.html (server/themes.lua skips it otherwise).
for theme in "$out"/themes/*/; do
    for file in theme.json index.html; do
        if [[ ! -f "$theme$file" ]]; then
            echo "theme $(basename "$theme") has no $file" >&2
            exit 1
        fi
    done
done

(cd dist && zip -qr "$name.zip" "$name")
echo "Packed dist/$name.zip:"
(cd dist && unzip -l "$name.zip" | tail -n +4 | head -n -2 | awk '{print "  " $4}')
