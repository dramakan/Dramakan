const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("vybeShell", {
  isDesktop: true,
  platform: process.platform,
  back: () => ipcRenderer.send("nav-back"),
  forward: () => ipcRenderer.send("nav-forward"),
  reload: () => ipcRenderer.send("nav-reload"),
  retry: () => ipcRenderer.send("nav-retry"),
  toggleFullscreen: () => ipcRenderer.send("toggle-fullscreen"),
  onUpdateStatus: (cb) => {
    ipcRenderer.on("vybe-update-status", (_evt, payload) => cb(payload));
  }
});

// Unified Native API (identical signature on Windows & Android!)
contextBridge.exposeInMainWorld("vybeNative", {
  platform: "windows",
  isNative: true,
  getVersion: () => ipcRenderer.invoke("vybe-get-version"),
  notify: (options) => ipcRenderer.invoke("vybe-notify", options || {}),
  checkUpdate: (manual = false) => ipcRenderer.invoke("vybe-check-update", Boolean(manual)),
  downloadAndInstallUpdate: (url) => ipcRenderer.invoke("vybe-install-update", url)
});
