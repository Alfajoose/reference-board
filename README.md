# Reference Board

An infinite canvas for reference images, for Windows. Drop, paste or add images, GIFs and videos (MP4, WebM, MOV), then move, scale, rotate, flip, grayscale and pack them, pick colours with an eyedropper, and add text notes. Boards save automatically.

## Windows features

- **Pin on top** keeps the window above other apps.
- **Draw** (B) and **Erase** (E) tools: scribble on images and videos (strokes move, scale, rotate and flip with them) or sketch on empty canvas. Six colours plus a custom one, and a brush size slider.
- **Videos and GIFs** play on the board, with a live frame scrubber, step buttons (hold to keep stepping; , and . keys, Shift for 10 frames), a frame counter, sound on or off and speed.
- **Borderless window** (⋯ menu) hides the title bar; drag by the toolbar.
- **Ctrl+Shift+R** (⋯ menu) shows or hides the board from any app.
- PNG export and board files use the normal Windows Save dialog.
- **Auto-update:** the installed version (Setup) downloads new releases in the background and asks you to restart. The portable version tells you when a new version is out.

Press **?** in the app for all shortcuts.

## Download

Get the latest **Reference-Board-Setup** (installs and updates itself) or **Reference-Board-Portable** (no install) from the [Releases page](https://github.com/Alfajoose/reference-board/releases/latest).

## Release a new version

Change `version` in `package.json`, commit, and push a matching tag, such as `v1.3.1`. GitHub Actions builds both versions on Windows and publishes them, and installed copies update themselves.

## Build

Needs Node.js 20 or later.

```bash
npm install
npm run dist
```

The portable app is written to `dist/Reference-Board-Portable-<version>.exe`. Building the NSIS installer on Linux or macOS also needs Wine; on Windows it works as is.

## Files

- `app/index.html` – the board itself
- `app/main.js` – the Electron window, Save dialogs, pin on top, borderless mode and the global shortcut
- `app/preload.js` – connects the board to those native features
