# Reference Board

An infinite canvas for reference images, for Windows. Drop, paste or add images, GIFs and videos (MP4, WebM, MOV), then move, scale, rotate, flip, grayscale and pack them, pick colours with an eyedropper, and add text notes. Boards save automatically.

## Windows features

- **Pin on top** keeps the window above other apps.
- **Videos and GIFs** play on the board, with a frame scrubber, step buttons (hold to keep stepping; , and . keys, Shift for 10 frames), a frame counter, sound on or off and speed.
- **Borderless window** (⋯ menu) hides the title bar; drag by the toolbar.
- **Ctrl+Shift+R** (⋯ menu) shows or hides the board from any app.
- PNG export and board files use the normal Windows Save dialog.

Press **?** in the app for all shortcuts.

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
