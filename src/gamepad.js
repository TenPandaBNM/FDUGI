"use strict";

// Standard Gamepad buttons. Xbox pads use this mapping in Chromium.
const BUTTON = {
  A: 0,
  B: 1,
  X: 2,
  Y: 3,
  VIEW: 8,
  MENU: 9,
  UP: 12,
  DOWN: 13,
  LEFT: 14,
  RIGHT: 15,
};

const DIRECTION_KEYS = {
  up: "Up",
  down: "Down",
  left: "Left",
  right: "Right",
};

const REPEAT_DELAY_MS = 350;
const REPEAT_INTERVAL_MS = 140;
const STICK_DEADZONE = 0.5;

function createGamepadState() {
  return {
    buttons: {},
    direction: null,
    nextRepeatAt: 0,
  };
}

function buttonDown(frame, index) {
  return Boolean(frame && frame.buttons && frame.buttons[index]);
}

function stickDirection(axes) {
  const x = Number(axes && axes[0]) || 0;
  const y = Number(axes && axes[1]) || 0;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (ax < STICK_DEADZONE && ay < STICK_DEADZONE) return null;
  if (ax >= ay && ax >= STICK_DEADZONE) return x < 0 ? "left" : "right";
  if (ay >= STICK_DEADZONE) return y < 0 ? "up" : "down";
  return null;
}

function dpadDirection(frame) {
  if (buttonDown(frame, BUTTON.UP)) return "up";
  if (buttonDown(frame, BUTTON.DOWN)) return "down";
  if (buttonDown(frame, BUTTON.LEFT)) return "left";
  if (buttonDown(frame, BUTTON.RIGHT)) return "right";
  return null;
}

function direction(frame) {
  return dpadDirection(frame) || stickDirection(frame && frame.axes);
}

function stepGamepad(state, frame, now) {
  const actions = [];
  if (!frame) {
    state.buttons = {};
    state.direction = null;
    state.nextRepeatAt = 0;
    return actions;
  }

  const taps = [
    [BUTTON.A, { type: "key", code: "Enter" }],
    [BUTTON.B, { type: "back" }],
    [BUTTON.X, { type: "key", code: "Space" }],
    [BUTTON.Y, { type: "settings" }],
    [BUTTON.VIEW, { type: "back" }],
    [BUTTON.MENU, { type: "home" }],
  ];
  for (const [index, action] of taps) {
    const down = buttonDown(frame, index);
    if (down && !state.buttons[index]) actions.push(action);
    state.buttons[index] = down;
  }

  const nextDirection = direction(frame);
  if (nextDirection !== state.direction) {
    state.direction = nextDirection;
    state.nextRepeatAt = nextDirection ? now + REPEAT_DELAY_MS : 0;
    if (nextDirection) actions.push({ type: "key", code: DIRECTION_KEYS[nextDirection] });
  } else if (nextDirection && now >= state.nextRepeatAt) {
    actions.push({ type: "key", code: DIRECTION_KEYS[nextDirection] });
    state.nextRepeatAt = now + REPEAT_INTERVAL_MS;
  }

  return actions;
}

const DIRECTIONAL_KEYS = new Set(Object.values(DIRECTION_KEYS));
const MAX_PENDING_DIRECTIONAL = 2;

function isDirectionalAction(action) {
  return Boolean(action && action.type === "key" && DIRECTIONAL_KEYS.has(action.code));
}

function createActionQueue(run, { maxPendingDirectional = MAX_PENDING_DIRECTIONAL } = {}) {
  let chain = Promise.resolve();
  let pending = 0;

  return function enqueue(action) {
    if (isDirectionalAction(action) && pending >= maxPendingDirectional) return false;
    pending += 1;
    chain = chain
      .then(() => run(action))
      .catch(() => {})
      .finally(() => {
        pending = Math.max(0, pending - 1);
      });
    return true;
  };
}

module.exports = {
  BUTTON,
  REPEAT_DELAY_MS,
  REPEAT_INTERVAL_MS,
  STICK_DEADZONE,
  MAX_PENDING_DIRECTIONAL,
  createGamepadState,
  stickDirection,
  stepGamepad,
  createActionQueue,
};
