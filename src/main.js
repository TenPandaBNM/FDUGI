"use strict";

const { app, BrowserWindow, Menu, session, shell } = require("electron");
const { userAgent, startUrl, isAllowedUrl } = require("./config");

const HOME = startUrl;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 540,
    backgroundColor: "#000000",
    autoHideMenuBar: true,
    title: "FDUGI",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedUrl(url)) {
      win.loadURL(url);
    } else if (url.startsWith("https://")) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (!isAllowedUrl(url)) {
      event.preventDefault();
    }
  });

  win.webContents.on("will-redirect", (event, url) => {
    if (!isAllowedUrl(url)) {
      event.preventDefault();
    }
  });

  const goHome = () => {
    win.loadURL(HOME);
    win.focus();
  };

  const goBack = () => {
    if (win.webContents.canGoBack()) {
      win.webContents.goBack();
    } else {
      goHome();
    }
  };

  const menu = Menu.buildFromTemplate([
    {
      label: "FDUGI",
      submenu: [
        { label: "Home", accelerator: "CmdOrCtrl+H", click: goHome },
        { label: "Back", accelerator: "Alt+Left", click: goBack },
        { label: "Reload", accelerator: "CmdOrCtrl+R", click: () => win.webContents.reload() },
        { type: "separator" },
        {
          label: "Toggle Full Screen",
          accelerator: "F11",
          click: () => win.setFullScreen(!win.isFullScreen()),
        },
        { type: "separator" },
        { role: "quit" },
      ],
    },
  ]);
  Menu.setApplicationMenu(menu);

  win.loadURL(HOME);
  win.setFullScreen(true);
  return win;
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    session.defaultSession.setUserAgent(userAgent);
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on("window-all-closed", () => {
    app.quit();
  });
}
