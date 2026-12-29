const { app, BrowserWindow, WebContentsView, Notification, nativeTheme, session, shell, ipcMain, Menu } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn } = require("child_process");

// Bind Windows 10/11 Toast Notifications to VYBE's AppUserModelID (matches build.appId)
app.setAppUserModelId("com.vybe.desktop");

const configPath = path.join(__dirname, "desktop-config.json");
const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
const APP_VERSION = app.getVersion() || config.appVersion || "1.0.0";
const TOP_BAR_HEIGHT = 32;

let mainWindow = null;
let contentView = null;
let activeUrl = config.liveUrl || config.fallbackUrl;
let isContentFullscreen = false;
let lastNotifiedUpdateVersion = null;

function compareSemver(a, b) {
  const pa = String(a || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function sendShellStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("vybe-update-status", payload);
  }
}

function showNativeNotification({ title, body, url, onClick }) {
  if (!Notification.isSupported()) return false;
  const iconPath = path.join(__dirname, "build", "icon.png");
  const notif = new Notification({
    title: title || "VYBE",
    body: body || "",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    silent: false
  });
  notif.on("click", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (!mainWindow.isVisible()) mainWindow.show();
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
    if (typeof onClick === "function") {
      onClick();
    } else if (url && contentView && !contentView.webContents.isDestroyed()) {
      contentView.webContents.loadURL(url).catch(() => {});
    }
  });
  notif.show();
  return true;
}

async function checkForAppUpdate(manual = false) {
  const urls = Array.isArray(config.updateManifestUrls) ? config.updateManifestUrls : [];
  for (const manifestUrl of urls) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${manifestUrl}?t=${Date.now()}`, {
        signal: controller.signal,
        headers: { "User-Agent": "VYBE-Desktop" }
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const latestVersion = String(data.version || APP_VERSION).trim();
      const hasUpdate = compareSemver(latestVersion, APP_VERSION) > 0;
      const info = {
        hasUpdate,
        currentVersion: APP_VERSION,
        latestVersion,
        downloadUrl: data.windowsUrl || data.downloadUrl || "",
        notes: data.notes || ""
      };
      if (hasUpdate) {
        sendShellStatus({ type: "available", info });
        if (lastNotifiedUpdateVersion !== latestVersion || manual) {
          lastNotifiedUpdateVersion = latestVersion;
          showNativeNotification({
            title: `VYBE v${latestVersion} Update Available`,
            body: info.notes || "Click to download and install the latest version directly.",
            onClick: () => {
              if (info.downloadUrl) downloadAndInstallWindowsUpdate(info.downloadUrl);
            }
          });
        }
      }
      return info;
    } catch {
      // Try next fallback URL
    }
  }
  return { hasUpdate: false, currentVersion: APP_VERSION, latestVersion: APP_VERSION, downloadUrl: "", notes: "" };
}

async function downloadAndInstallWindowsUpdate(downloadUrl) {
  if (!downloadUrl) return { ok: false, error: "Missing download URL" };
  try {
    const res = await fetch(downloadUrl, { headers: { "User-Agent": "VYBE-Desktop" } });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

    const totalBytes = parseInt(res.headers.get("content-length") || "0", 10);
    const outFile = path.join(os.tmpdir(), `VYBE-Update-${Date.now()}.exe`);
    const fileStream = fs.createWriteStream(outFile);

    let received = 0;
    const reader = res.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      fileStream.write(Buffer.from(value));
      received += value.byteLength;
      if (totalBytes > 0) {
        const percent = Math.min(99, Math.round((received / totalBytes) * 100));
        sendShellStatus({ type: "progress", percent });
      }
    }
    await new Promise((resolve, reject) => {
      fileStream.on("finish", resolve);
      fileStream.on("error", reject);
      fileStream.end();
    });

    sendShellStatus({ type: "installing" });
    showNativeNotification({
      title: "Installing VYBE Update",
      body: "Launching the new VYBE installer now..."
    });

    const child = spawn(outFile, [], { detached: true, stdio: "ignore" });
    child.unref();
    setTimeout(() => app.quit(), 900);
    return { ok: true };
  } catch (err) {
    // Fallback: open direct download link in default browser
    shell.openExternal(downloadUrl);
    return { ok: false, error: err && err.message ? err.message : "Download failed" };
  }
}

function isAllowedPopup(urlStr) {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase();
    return (config.allowedPopupDomains || []).some(
      (domain) => host === domain || host.endsWith("." + domain)
    );
  } catch {
    return false;
  }
}

function setupSessionRules() {
  const defaultUA = session.defaultSession.getUserAgent();
  const cleanUA = defaultUA
    .replace(/Electron\/[^\s]+\s?/g, "")
    .replace(/vybe-desktop\/[^\s]+\s?/gi, "")
    .replace(/VYBE\/[^\s]+\s?/g, "");
  session.defaultSession.setUserAgent(cleanUA);

  // Automatically allow Web Notification API calls from itsvybe.site to show as native Windows notifications!
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
    if (permission === "notifications" || permission === "fullscreen" || permission === "media") return true;
    return false;
  });
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    if (permission === "notifications" || permission === "fullscreen" || permission === "media") {
      callback(true);
    } else {
      callback(false);
    }
  });

  if (config.blockPopups) {
    const blocked = (config.blockedAdKeywords || []).map((k) => k.toLowerCase());
    if (blocked.length > 0) {
      session.defaultSession.webRequest.onBeforeRequest(
        { urls: ["http://*/*", "https://*/*"] },
        (details, callback) => {
          const urlLower = details.url.toLowerCase();
          const shouldBlock = blocked.some((keyword) => urlLower.includes(keyword));
          callback({ cancel: shouldBlock });
        }
      );
    }
  }
}

function updateContentBounds() {
  if (!mainWindow || mainWindow.isDestroyed() || !contentView) return;
  const { width, height } = mainWindow.getContentBounds();
  const topOffset = (mainWindow.isFullScreen() || isContentFullscreen) ? 0 : TOP_BAR_HEIGHT;
  contentView.setBounds({
    x: 0,
    y: topOffset,
    width: Math.max(0, width),
    height: Math.max(0, height - topOffset)
  });
}

async function createWindow() {
  nativeTheme.themeSource = "dark";
  Menu.setApplicationMenu(null);

  activeUrl = config.liveUrl || config.fallbackUrl;

  mainWindow = new BrowserWindow({
    title: config.appName || "VYBE",
    width: 1320,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: "#09090c",
    show: false,
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: "#09090c",
      symbolColor: "#a1a1aa",
      height: TOP_BAR_HEIGHT
    },
    icon: path.join(__dirname, "build", "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  let windowShown = false;
  const showWindowSafely = () => {
    if (windowShown || !mainWindow || mainWindow.isDestroyed()) return;
    windowShown = true;
    updateContentBounds();
    mainWindow.show();
    mainWindow.focus();
  };

  mainWindow.once("ready-to-show", showWindowSafely);
  setTimeout(showWindowSafely, 1200);

  await mainWindow.loadFile(path.join(__dirname, "shell.html")).catch(() => {});

  contentView = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      autoplayPolicy: "no-user-gesture-required"
    }
  });

  contentView.setBackgroundColor("#09090c");
  mainWindow.contentView.addChildView(contentView);
  showWindowSafely();

  mainWindow.on("resize", updateContentBounds);
  mainWindow.on("maximize", updateContentBounds);
  mainWindow.on("unmaximize", updateContentBounds);
  mainWindow.on("enter-full-screen", updateContentBounds);
  mainWindow.on("leave-full-screen", updateContentBounds);

  contentView.webContents.on("enter-html-full-screen", () => {
    isContentFullscreen = true;
    mainWindow.setFullScreen(true);
    updateContentBounds();
  });
  contentView.webContents.on("leave-html-full-screen", () => {
    isContentFullscreen = false;
    mainWindow.setFullScreen(false);
    updateContentBounds();
  });

  contentView.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedPopup(url)) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          autoHideMenuBar: true,
          backgroundColor: "#09090c",
          width: 520,
          height: 680,
          icon: path.join(__dirname, "build", "icon.ico")
        }
      };
    }
    if (config.openExternalLinksInBrowser) shell.openExternal(url);
    return { action: "deny" };
  });

  const handleKeys = (event, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      event.preventDefault();
    } else if (input.key === "F5" || ((input.control || input.meta) && input.key.toLowerCase() === "r")) {
      contentView.webContents.reload();
      event.preventDefault();
    } else if (input.alt && input.key === "ArrowLeft" && contentView.webContents.navigationHistory.canGoBack()) {
      contentView.webContents.navigationHistory.goBack();
      event.preventDefault();
    } else if (input.alt && input.key === "ArrowRight" && contentView.webContents.navigationHistory.canGoForward()) {
      contentView.webContents.navigationHistory.goForward();
      event.preventDefault();
    } else if ((input.control || input.meta) && input.shift && input.key.toLowerCase() === "i") {
      contentView.webContents.toggleDevTools();
      event.preventDefault();
    }
  };
  contentView.webContents.on("before-input-event", handleKeys);
  mainWindow.webContents.on("before-input-event", handleKeys);

  contentView.webContents.on("did-fail-load", (_event, errorCode, _desc, _url, isMainFrame) => {
    if (isMainFrame && errorCode !== -3) {
      contentView.webContents.loadFile(path.join(__dirname, "offline.html")).catch(() => {});
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
    contentView = null;
  });

  contentView.webContents.loadURL(activeUrl).catch(() => {});

  // Silent background update check 4 seconds after launch
  setTimeout(() => checkForAppUpdate(false), 4000);
}

ipcMain.on("nav-back", () => {
  if (contentView && contentView.webContents.navigationHistory.canGoBack()) contentView.webContents.navigationHistory.goBack();
});
ipcMain.on("nav-forward", () => {
  if (contentView && contentView.webContents.navigationHistory.canGoForward()) contentView.webContents.navigationHistory.goForward();
});
ipcMain.on("nav-reload", () => {
  if (contentView) contentView.webContents.reload();
});
ipcMain.on("nav-retry", () => {
  if (contentView) contentView.webContents.loadURL(activeUrl).catch(() => {});
});
ipcMain.on("toggle-fullscreen", () => {
  if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen());
});

ipcMain.handle("vybe-get-version", () => APP_VERSION);
ipcMain.handle("vybe-notify", (_evt, opts) => showNativeNotification(opts || {}));
ipcMain.handle("vybe-check-update", (_evt, manual) => checkForAppUpdate(Boolean(manual)));
ipcMain.handle("vybe-install-update", (_evt, url) => downloadAndInstallWindowsUpdate(url));

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (!mainWindow.isVisible()) mainWindow.show();
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    setupSessionRules();
    createWindow().catch((err) => console.error("Failed to create VYBE window:", err));
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
