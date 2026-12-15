// Gives the board page the same "claude.use" API it uses on claude.ai,
// backed by native Windows features.
const { ipcRenderer } = require('electron');
const desktop = {
  install: { state: async () => 'unavailable', request: async () => 'unavailable' },
  permissions: { state: async n => n ? 'granted' : { overlay: 'granted', shortcuts: 'granted', notifications: 'unavailable', 'menu-bar': 'unavailable', 'full-access': 'unavailable' } },
  window: {
    setOptions: o => ipcRenderer.invoke('win:setOptions', o),
    hide: () => ipcRenderer.invoke('win:hide'),
    show: () => ipcRenderer.invoke('win:show')
  },
  app: { dock: { setIcon: async () => ({ written: false }) } },
  globalShortcut: {
    register: acc => ipcRenderer.invoke('key:register', acc),
    unregister: acc => ipcRenderer.invoke('key:unregister', acc),
    unregisterAll: async () => {}
  }
};
const downloads = {
  save: async ({ filename, data }) => {
    const buf = data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new TextEncoder().encode(String(data));
    return ipcRenderer.invoke('file:save', filename, buf);
  }
};
window.rbUpdate = {
  get: () => ipcRenderer.invoke('update:get'),
  version: () => ipcRenderer.invoke('app:version'),
  on: cb => ipcRenderer.on('update', (e, info) => cb(info)),
  install: () => ipcRenderer.invoke('update:install')
};
window.claude = { use: async n => (n === 'desktop' ? desktop : n === 'downloads' ? downloads : null) };
