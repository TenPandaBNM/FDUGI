"use strict";

const { app, BrowserWindow, Menu, ipcMain, session } = require("electron");
const path = require("path");
const { userAgent, startUrl, isAllowedUrl } = require("./config");
const { createGamepadState, stepGamepad } = require("./gamepad");
const { hideUserAgentDataSource } = require("./useragent");

const HOME = startUrl;
const BLANK_TIMEOUT_MS = 3000;
const controls = new Map();
let gamepadState = createGamepadState();
let latestFrame = null;
let controllerLabel = "Controller: not connected";
let menuContext = null;

function windowControls(win) {
  const goHome = () => {
    if (win.isDestroyed()) return;
    win.loadURL(HOME);
    win.focus();
  };
  const goBack = () => {
    if (win.isDestroyed()) return;
    const contents = win.webContents;
    if (contents.canGoBack()) contents.goBack();
    else contents.loadURL(HOME);
    win.focus();
  };
  controls.set(win.id, { goHome, goBack });
  win.on("closed", () => controls.delete(win.id));
  return { goHome, goBack };
}

function activeWindow() {
  const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
  if (!win || win.isDestroyed()) return null;
  const bound = controls.get(win.id);
  if (!bound) return null;
  return { win, ...bound };
}

function tapKey(win, code) {
  if (win.isDestroyed()) return;
  win.webContents.focus();
  win.webContents.sendInputEvent({ type: "keyDown", keyCode: code });
  win.webContents.sendInputEvent({ type: "keyUp", keyCode: code });
}

function applyAction(action) {
  const current = activeWindow();
  if (!current) return;
  if (action.type === "home") current.goHome();
  else if (action.type === "back") current.goBack();
  else if (action.type === "key") tapKey(current.win, action.code);
}

function setControllerLabel(label) {
  if (label === controllerLabel) return;
  controllerLabel = label;
  if (menuContext) Menu.setApplicationMenu(buildMenu(menuContext));
}

function buildMenu({ goHome, goBack, win }) {
  return Menu.buildFromTemplate([
    {
      label: "YouTube TV",
      submenu: [
        { label: "Home", accelerator: "CmdOrCtrl+H", click: goHome },
        { label: "Back", accelerator: "Alt+Left", click: goBack },
        { label: "Reload", accelerator: "CmdOrCtrl+R", click: () => win.webContents.reload() },
        { type: "separator" },
        { id: "controller", label: controllerLabel, enabled: false },
        { type: "separator" },
        {
          label: "Toggle Fullscreen",
          accelerator: "F11",
          click: () => win.setFullScreen(!win.isFullScreen()),
        },
        { type: "separator" },
        { label: "Quit", accelerator: "CmdOrCtrl+Q", role: "quit" },
      ],
    },
  ]);
}

function waitForLoad(contents, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    contents.once("did-finish-load", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function installUserAgentDataHide(contents) {
  if (contents.isDestroyed()) return;
  const blankLoaded = waitForLoad(contents, BLANK_TIMEOUT_MS);
  contents.loadURL("about:blank");
  await blankLoaded;
  if (contents.isDestroyed()) return;
  try {
    const dbg = contents.debugger;
    if (!dbg.isAttached()) dbg.attach("1.3");
    await dbg.sendCommand("Page.enable");
    await dbg.sendCommand("Page.addScriptToEvaluateOnNewDocument", {
      source: hideUserAgentDataSource(),
    });
  } catch (error) {
    console.error("Could not hide navigator.userAgentData:", error);
  }
}

async function createWindow() {
  const win = new BrowserWindow({
    show: false,
    width: 1280,
    height: 720,
    backgroundColor: "#0f0f0f",
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const { goHome, goBack } = windowControls(win);
  menuContext = { goHome, goBack, win };
  Menu.setApplicationMenu(buildMenu(menuContext));

  await installUserAgentDataHide(win.webContents);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedUrl(url)) win.loadURL(url);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (!isAllowedUrl(url)) event.preventDefault();
  });

  win.webContents.on("will-redirect", (event, url) => {
    if (!isAllowedUrl(url)) event.preventDefault();
  });

  win.loadURL(HOME);
  win.once("ready-to-show", () => {
    win.show();
    win.setFullScreen(true);
  });

  return win;
}

function consumeFrame(frame, now) {
  for (const action of stepGamepad(gamepadState, frame, now)) applyAction(action);
}

ipcMain.on("gamepad-frame", (_event, frame) => {
  latestFrame = frame && typeof frame === "object" ? frame : null;
  if (!latestFrame) {
    gamepadState = createGamepadState();
    setControllerLabel("Controller: not connected");
    return;
  }
  const name = String(latestFrame.id || "Controller").split("(")[0].trim() || "Controller";
  setControllerLabel(`Controller: ${name}`);
  consumeFrame(latestFrame, Date.now());
});

setInterval(() => {
  if (!latestFrame) return;
  consumeFrame(latestFrame, Date.now());
}, 50);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(async () => {
    session.defaultSession.setUserAgent(userAgent);
    await createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
