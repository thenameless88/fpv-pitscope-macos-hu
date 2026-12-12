#!/usr/bin/env bash
# Builds FPV-PitScope.app (and a .dmg) for macOS from source:
#   0. Hungarian added to the source (hu/: patch and translation)
#   1. the web version (Qt 6.12.1 for WebAssembly + Emscripten 5.0.5) -> FPV-PitScope/build/wasm
#   2. packaged with the C5 firmware installer -> FPV-PitScope/dist/web
#   3. wrapped in Electron (Chromium, so Web Serial works) -> dist/mac-arm64/FPV-PitScope.app, dist/*.dmg
# Usage:  ./build-mac.sh            (build)
#         ./build-mac.sh --update   (the latest FPV-PitScope source first; commit the submodule after)
# Needs: Homebrew cmake, ninja, node, bash; the toolchain in ./toolchain (see README.md to install it).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
T="$HERE/toolchain"
SRC="$HERE/FPV-PitScope"

PATCH="$HERE/hu/hungarian.patch"
patched() { git -C "$SRC" apply --check -R "$PATCH" 2>/dev/null; }

# A fresh clone of this repo: the app source is the FPV-PitScope submodule
[ -f "$SRC/CMakeLists.txt" ] || git -C "$HERE" submodule update --init FPV-PitScope

if [ "${1:-}" = --update ]; then
  if patched; then git -C "$SRC" apply -R "$PATCH"; fi
  git -C "$SRC" fetch --quiet origin
  git -C "$SRC" checkout --quiet origin/HEAD
fi
[ -f "$SRC/third_party/kepyur/native/CMakeLists.txt" ] && [ "${1:-}" != --update ] || (cd "$SRC" && scripts/update-deps.sh --init)

# Hungarian: the language in the code and menu (hu/hungarian.patch), and the .ts from hu/hu-*.tsv
patched || git -C "$SRC" apply "$PATCH"
python3 -I "$HERE/hu/make_ts.py" "$SRC/translations/FPV-PitScope_es.ts" "$SRC/translations/FPV-PitScope_hu.ts"

(cd "$SRC" && QT_WASM="$T/Qt/6.12.1/wasm_singlethread" QT_HOST_PATH="$T/Qt/6.12.1/macos" EMSDK="$T/emsdk" \
  scripts/build-wasm.sh)
(cd "$SRC" && /opt/homebrew/bin/bash scripts/package-web.sh)  # macOS bash 3.2 cannot parse it

cd "$HERE/electron"
[ -d node_modules/electron/dist ] || { npm install --no-fund --no-audit; node node_modules/electron/install.js; }
npx electron-builder --mac --arm64
echo
echo "OK: $HERE/dist/mac-arm64/FPV-PitScope.app"
ls "$HERE"/dist/*.dmg
