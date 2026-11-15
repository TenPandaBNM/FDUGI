"use strict";

const { ipcRenderer } = require("electron");

const POLL_MS = 50;

function pickPad(pads) {
  const connected = [];
  for (const pad of pads) {
    if (pad && pad.connected) connected.push(pad);
  }
  return connected.find((pad) => pad.mapping === "standard") || connected[0] || null;
}

function snapshot(pad) {
  return {
    id: pad.id || "Controller",
    buttons: Array.from(pad.buttons, (button) => Boolean(button && (button.pressed || button.value > 0.5))),
    axes: [Number(pad.axes[0]) || 0, Number(pad.axes[1]) || 0],
  };
}

let lastKey = "";

setInterval(() => {
  const pads = typeof navigator.getGamepads === "function" ? navigator.getGamepads() : [];
  const pad = pickPad(pads);
  if (!pad) {
    if (lastKey !== "") {
      lastKey = "";
      ipcRenderer.send("gamepad-frame", null);
    }
    return;
  }
  const frame = snapshot(pad);
  const key = JSON.stringify({
    id: frame.id,
    buttons: frame.buttons,
    axes: frame.axes.map((value) => Math.round(value * 20) / 20),
  });
  if (key === lastKey) return;
  lastKey = key;
  ipcRenderer.send("gamepad-frame", frame);
}, POLL_MS);
