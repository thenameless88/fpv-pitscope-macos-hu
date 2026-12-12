# FPV-PitScope for macOS

**English** · [Magyar](README.hu.md)

The web version of [FPV-PitScope](https://github.com/Pwn3dP4nd4/FPV-PitScope) (by Pwn3dP4nd4) as a macOS app, with a
Hungarian translation. Unofficial packaging: the program is the original author's; this repository only adds the macOS
wrapper, the build script and the Hungarian language.

The FPV-PitScope web version (Qt for WebAssembly, talking to an ESP32-C5 board over Web Serial) runs in an Electron
window, because Safari's engine (WKWebView) has no Web Serial. The firmware installer for the board
([pitscope-c5-firmware](https://github.com/Pwn3dP4nd4/pitscope-c5-firmware)) is included too: View → C5 firmware
installer (Cmd+2).

## Build from source

```bash
git clone --recursive https://github.com/thenameless88/fpv-pitscope-macos-hu
cd fpv-pitscope-macos-hu
./build-mac.sh
```

Result:
- App: `dist/mac-arm64/FPV-PitScope.app` (drag it to Applications)
- Disk image: `dist/FPV-PitScope-0.18.0-arm64.dmg`
- Languages: English, Spanish and Hungarian, in the Language menu; with a Hungarian system language it starts in
  Hungarian. The translation is in `hu/`: `hu.json` (the texts), `make_ts.py` (turns them into the `.ts` file) and
  `hungarian.patch` (adds the language to the code and the menu). The build applies both to the source by itself.
  If upstream adds new texts, the build warns and those texts stay in English until they are added to `hu.json`.
- Ad-hoc signed, Apple Silicon. On another Mac, open it the first time with right-click → Open.

## Rebuild

```bash
./build-mac.sh            # from the current source
./build-mac.sh --update   # the latest FPV-PitScope source first (then commit the submodule)
```

Requirements: `brew install cmake ninja node bash`, and the `toolchain/` folder:

```bash
T=$PWD/toolchain
python3 -m venv $T/aqt && $T/aqt/bin/pip install aqtinstall
$T/aqt/bin/aqt install-qt all_os wasm 6.12.1 wasm_singlethread -O $T/Qt
$T/aqt/bin/aqt install-qt mac desktop 6.12.1 clang_64 -O $T/Qt --archives qtbase qttools qtdeclarative
git clone --depth 1 https://github.com/emscripten-core/emsdk.git $T/emsdk
$T/emsdk/emsdk install 5.0.5 && $T/emsdk/emsdk activate 5.0.5
```

## Layout

- `FPV-PitScope/`: the web app source, a git submodule (github.com/Pwn3dP4nd4/FPV-PitScope); the build applies
  `hu/hungarian.patch` to it
- `electron/`: the wrapper (`main.js`: the `pitscope://app` scheme, the serial port chooser, links open in the browser)
- `toolchain/`: Qt, Emscripten, aqt (about 4 GB, not in the repository; delete it if you do not rebuild)

## License

GPL-2.0, like FPV-PitScope (see LICENSE). The pitscope-c5 firmware in the firmware installer is GPL too; its source:
github.com/Pwn3dP4nd4/pitscope-c5-firmware.
