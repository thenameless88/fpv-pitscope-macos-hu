# FPV-PitScope macOS-re

[English](README.md) · **Magyar**

Az [FPV-PitScope](https://github.com/Pwn3dP4nd4/FPV-PitScope) (Pwn3dP4nd4) webes verziója macOS alkalmazásként, magyar fordítással.
Nem hivatalos csomagolás: a program az eredeti szerzőé, itt csak a macOS-es burok, a build szkript és a magyar nyelv van.

Az FPV-PitScope webes verziója (Qt for WebAssembly, ESP32-C5 Web Serialon) Electron-ablakban.
A pitscope-c5-firmware repó maga csak firmware: a webes app a hozzá tartozó FPV-PitScope repóban van,
és benne van a firmware-telepítő is (View → C5 firmware installer, Cmd+2).

## Fordítás forrásból

```bash
git clone --recursive https://github.com/thenameless88/fpv-pitscope-macos-hu
cd fpv-pitscope-macos-hu
./build-mac.sh
```

Eredmény:
- App: `dist/mac-arm64/FPV-PitScope.app` (húzd az Alkalmazások mappába)
- DMG: `dist/FPV-PitScope-0.18.0-arm64.dmg`
- Magyarul is: a Nyelv menüben (English / Español / Magyar), magyar rendszernyelvnél magától magyar.
  A fordítás a `hu/` mappában van: `hu.json` (a szövegek), `make_ts.py` (ebből lesz a `.ts`),
  `hungarian.patch` (a nyelv a kódban és a menüben). A build mindkettőt magától rárakja a forrásra.
  Ha az upstream új szöveget hoz, a build figyelmeztet, és az a szöveg angolul marad, amíg a `hu.json`-ba be nem kerül.
- Ad-hoc aláírású, Apple Silicon. Másik Macen az első indításnál: jobb klikk → Megnyitás.

## Újraépítés

```bash
./build-mac.sh            # a meglévő forrásból
./build-mac.sh --update   # előbb az FPV-PitScope legfrissebb forrása (utána commitold a submodule-t)
```

Kell hozzá: `brew install cmake ninja node bash`, valamint a `toolchain/` mappa:

```bash
T=$PWD/toolchain
python3 -m venv $T/aqt && $T/aqt/bin/pip install aqtinstall
$T/aqt/bin/aqt install-qt all_os wasm 6.12.1 wasm_singlethread -O $T/Qt
$T/aqt/bin/aqt install-qt mac desktop 6.12.1 clang_64 -O $T/Qt --archives qtbase qttools qtdeclarative
git clone --depth 1 https://github.com/emscripten-core/emsdk.git $T/emsdk
$T/emsdk/emsdk install 5.0.5 && $T/emsdk/emsdk activate 5.0.5
```

## Mappák

- `FPV-PitScope/`: a webes app forrása, git submodule (github.com/Pwn3dP4nd4/FPV-PitScope); a build rakja rá a `hu/hungarian.patch`-et
- `electron/`: a burok (`main.js`: `pitscope://app` séma, soros port választó, linkek a böngészőben)
- `toolchain/`: Qt, Emscripten, aqt (kb. 4 GB, törölhető, ha nem építesz újra)

## Licenc

GPL-2.0, mint az FPV-PitScope-é (LICENSE). A firmware-telepítőben lévő pitscope-c5 firmware is GPL; a forrása: github.com/Pwn3dP4nd4/pitscope-c5-firmware.
