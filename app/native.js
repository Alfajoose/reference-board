// Connects the board (index.html) to Windows through Tauri. The page already
// talks to `claude.use("desktop")` and `claude.use("downloads")` when it runs
// on claude.ai; here the same calls are answered by native features.
(() => {
  const T = window.__TAURI__;
  if (!T) return;
  const W = T.window.getCurrentWindow();
  const invoke = T.core.invoke;
  const acc = a => a.replace('CmdOrCtrl', 'CommandOrControl');
  const reveal = async () => { await W.unminimize(); await W.show(); await W.setFocus(); };

  const desktop = {
    install: { state: async () => 'unavailable', request: async () => 'unavailable' },
    permissions: {
      state: async n => n ? 'granted' : { overlay: 'granted', shortcuts: 'granted', notifications: 'unavailable', 'menu-bar': 'unavailable', 'full-access': 'unavailable' }
    },
    window: {
      setOptions: async o => {
        await W.setAlwaysOnTop(!!o.alwaysOnTop);
        await W.setDecorations(o.frame !== false);
        return { applied: 'now', reloading: false, options: o };
      },
      hide: () => W.minimize(),
      show: reveal
    },
    app: { dock: { setIcon: async () => ({ written: false }) } },
    globalShortcut: {
      register: async a => {
        try { await T.globalShortcut.unregister(acc(a)); } catch (e) {}
        await T.globalShortcut.register(acc(a), async ev => {
          if (ev.state !== 'Pressed') return;
          const [vis, min, foc] = await Promise.all([W.isVisible(), W.isMinimized(), W.isFocused()]);
          if (vis && !min && foc) await W.minimize(); else await reveal();
        });
        return true;
      },
      unregister: a => T.globalShortcut.unregister(acc(a)),
      unregisterAll: async () => {}
    }
  };

  const downloads = {
    save: async ({ filename, data }) => {
      const bytes = data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new TextEncoder().encode(String(data));
      return invoke('save_file', bytes, { headers: { 'x-name': encodeURIComponent(filename) } });
    }
  };

  window.claude = { use: async n => (n === 'desktop' ? desktop : n === 'downloads' ? downloads : null) };
  window.close = () => { W.close(); };

  // Borderless mode: the page puts class "bl" on <body>; then the toolbar drags the window.
  const dragTargets = () => document.querySelectorAll('#top, #top .tools, #top .brand');
  const syncDrag = () => {
    const on = document.body.classList.contains('bl');
    for (const el of dragTargets()) on ? el.setAttribute('data-tauri-drag-region', '') : el.removeAttribute('data-tauri-drag-region');
  };
  document.addEventListener('DOMContentLoaded', () => {
    syncDrag();
    new MutationObserver(syncDrag).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  });

  // Updates: an installed copy downloads in the background, then offers a restart.
  // The portable exe downloads the new portable build on request and swaps itself.
  const RELEASES = 'https://github.com/Alfajoose/reference-board/releases/latest';
  let info = null, pending = null;
  const listeners = [];
  const emit = () => { for (const cb of listeners) cb(info); };
  async function check() {
    try {
      const u = await T.updater.check();
      if (!u) return;
      if (await invoke('is_installed')) {
        if (pending?.version === u.version) return;
        await u.download();
        pending = u;
        info = { state: 'ready', version: u.version };
      } else info = { state: 'available', version: u.version };
      emit();
    } catch (e) {}
  }
  setTimeout(check, 4000);
  setInterval(check, 4 * 3600e3);
  window.rbUpdate = {
    get: async () => info,
    on: cb => listeners.push(cb),
    version: () => T.app.getVersion(),
    install: async () => {
      if (info?.state === 'ready' && pending) { await pending.install(); await T.process.relaunch(); return; }
      if (info?.state !== 'available') return;
      const v = info.version;
      info = { state: 'downloading', version: v }; emit();
      try { await invoke('update_portable', { version: v }); }
      catch (e) { info = { state: 'failed', version: v }; emit(); await T.opener.openUrl(RELEASES); }
    }
  };
})();
