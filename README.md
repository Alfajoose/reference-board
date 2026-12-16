# Reference Board

An infinite canvas for reference images, for Windows. Drop, paste or add images, GIFs and videos (MP4, WebM, MOV), then move, scale, rotate, flip, grayscale and pack them, pick colours with an eyedropper, and add text notes. Boards save automatically.

## Windows features

- **Auto-hide toolbars:** the top and bottom bars slide away while you work and come back when the mouse nears that edge (turn it off in the ⋯ menu).
- **Pin on top** keeps the window above other apps.
- **Draw** (B) and **Erase** (E) tools: scribble on images and videos (strokes move, scale, rotate and flip with them) or sketch on empty canvas. Six colours plus a custom one, and a brush size slider.
- **Videos and GIFs** play on the board, with a live frame scrubber, step buttons (hold to keep stepping; , and . keys, Shift for 10 frames), a frame counter, sound on or off and speed, and a play mode: **Loop**, **Ping-pong** (forward then backward) or **Once** (L key).
- **Frame ruler** under the scrubber with frame numbers; hover it to see the frame under the cursor, or click the frame counter to type a frame to jump to.
- **Scrub ticks:** a soft click on every frame as you scrub or step, a firmer one on each numbered ruler mark, and a short buzz on devices that can vibrate. Turn it off with Scrub ticks in the ⋯ menu.
- **Bookmarks:** press N (or the bookmark button) to mark a frame; flags show on the ruler, click one to jump there, and Shift+[ / Shift+] jump between them.
- **Export a frame** (camera button): save the current frame as a full-size PNG, with or without its drawings, copy it, or add it to the board as a still image.
- **Drawing on a video or GIF** sticks to the frame you drew it on, and red marks under the scrubber show which frames have drawings.
- **Borderless window** (⋯ menu) hides the title bar; drag by the toolbar.
- **Ctrl+Shift+R** (⋯ menu) shows or hides the board from any app.
- PNG export and board files use the normal Windows Save dialog.
- **Auto-update:** the installed version (Setup) downloads new releases in the background and asks you to restart. The portable version tells you when a new version is out.
- **Small:** built with [Tauri](https://tauri.app), so the download is a few MB and uses the WebView2 that comes with Windows.

Press **?** in the app for all shortcuts.

## Download

Get the latest **Reference.Board_x.y.z_x64-setup.exe** (installs and updates itself) or **Reference-Board-x.y.z-portable.exe** (no install) from the [Releases page](https://github.com/Alfajoose/reference-board/releases/latest).

## Release a new version

Change `version` in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`, commit, and push to `main`. When that version has no tag yet, GitHub Actions creates the `vX.Y.Z` tag and release, builds on Windows, and attaches the installer, the portable exe and `latest.json`; installed copies then update themselves. Pushes that keep the same version don't release anything. Publishing a release by hand with a new tag still works too.

Update files are signed: the repository secret `TAURI_SIGNING_PRIVATE_KEY` holds the private key that matches the public key in `src-tauri/tauri.conf.json`.

## Build

Needs Node.js 20+ and Rust.

```bash
npm install
npm run build
```

The app is written to `src-tauri/target/release/reference-board.exe` and the installer to `src-tauri/target/release/bundle/nsis/`.

## Files

- `app/index.html` – the board itself
- `app/native.js` – connects the board to the native features (pin on top, borderless, Save dialogs, global shortcut, updates)
- `src-tauri/` – the Tauri (Rust) app: window, Save dialog command, plugins and settings
