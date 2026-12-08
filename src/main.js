"use strict";

const { app, BrowserWindow, Menu, ipcMain, session } = require("electron");
const path = require("path");
const { userAgent, startUrl, isAllowedUrl, toTvUrl } = require("./config");
const { createGamepadState, stepGamepad, createActionQueue } = require("./gamepad");
const { hideUserAgentDataSource, applyTvHeaders } = require("./useragent");
const { focusScript } = require("./focus");

// A fractional devicePixelRatio clips the playback menu. Whole pixels keep the type on its line.
app.commandLine.appendSwitch("force-device-scale-factor", "1");

const HOME = startUrl;
const BLANK_TIMEOUT_MS = 3000;
const FOCUS_TIMEOUT_MS = 200;
const HUD_WAKE_DELAY_MS = 120;

function installTvHeaders() {
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ["*://*/*"] }, (details, callback) => {
    callback({ requestHeaders: applyTvHeaders(details.requestHeaders, userAgent) });
  });
}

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

function runFocusCommand(win, command) {
  if (win.isDestroyed()) return Promise.resolve(false);
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), FOCUS_TIMEOUT_MS);
  });
  const job = win.webContents
    .executeJavaScript(focusScript(command), true)
    .then((moved) => moved === true)
    .catch(() => false);
  return Promise.race([job, timeout]).finally(() => clearTimeout(timer));
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function performAction(action) {
  const current = activeWindow();
  if (!current) return;
  if (action.type === "home") current.goHome();
  else if (action.type === "back") current.goBack();
  else if (action.type === "settings") {
    const moved = await runFocusCommand(current.win, { type: "settings" });
    if (!moved) {
      // Wake auto-hidden playback transport controls and retry focusing Settings.
      tapKey(current.win, "Down");
      await delay(HUD_WAKE_DELAY_MS);
      await runFocusCommand(current.win, { type: "settings" });
    }
  } else if (action.type === "key" && (action.code === "Up" || action.code === "Down")) {
    const direction = action.code === "Up" ? "up" : "down";
    const moved = await runFocusCommand(current.win, { type: "escape", direction });
    if (!moved) tapKey(current.win, action.code);
  } else if (action.type === "key") tapKey(current.win, action.code);
}

const enqueueAction = createActionQueue(performAction);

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
  if (win.isDestroyed()) return win;

  const openUrl = (url) => {
    const next = toTvUrl(url);
    if (!isAllowedUrl(next)) return;
    win.loadURL(next);
  };

  win.webContents.setWindowOpenHandler(({ url }) => {
    openUrl(url);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    const next = toTvUrl(url);
    if (!isAllowedUrl(next)) {
      event.preventDefault();
      return;
    }
    if (next !== url) {
      event.preventDefault();
      win.loadURL(next);
    }
  });

  win.webContents.on("will-redirect", (event, url, _isInPlace, isMainFrame) => {
    const next = toTvUrl(url);
    if (!isAllowedUrl(next)) {
      event.preventDefault();
      return;
    }
    if (isMainFrame && next !== url) {
      event.preventDefault();
      win.loadURL(next);
    }
  });

  win.loadURL(HOME);
  win.once("ready-to-show", () => {
    win.show();
    win.setFullScreen(true);
  });

  return win;
}

function consumeFrame(frame, now) {
  for (const action of stepGamepad(gamepadState, frame, now)) enqueueAction(action);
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
    installTvHeaders();
    await createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
