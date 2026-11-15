"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { BUTTON, createGamepadState, stepGamepad } = require("../src/gamepad");

function frame({ buttons = {}, axes = [0, 0] } = {}) {
  const pressed = [];
  for (const [index, down] of Object.entries(buttons)) pressed[Number(index)] = down;
  return { id: "Xbox", buttons: pressed, axes };
}

test("A selects once and does not repeat while held", () => {
  const state = createGamepadState();
  const held = frame({ buttons: { [BUTTON.A]: true } });
  assert.deepEqual(stepGamepad(state, held, 0), [{ type: "key", code: "Enter" }]);
  assert.deepEqual(stepGamepad(state, held, 1000), []);
});

test("B and View go back, Menu goes home, X pauses", () => {
  const state = createGamepadState();
  assert.deepEqual(stepGamepad(state, frame({ buttons: { [BUTTON.B]: true } }), 0), [{ type: "back" }]);
  assert.deepEqual(stepGamepad(state, frame({ buttons: { [BUTTON.VIEW]: true } }), 10), [{ type: "back" }]);
  assert.deepEqual(stepGamepad(state, frame({ buttons: { [BUTTON.MENU]: true } }), 20), [{ type: "home" }]);
  assert.deepEqual(stepGamepad(state, frame({ buttons: { [BUTTON.X]: true } }), 30), [{ type: "key", code: "Space" }]);
});

test("the D-pad moves immediately and repeats while held", () => {
  const state = createGamepadState();
  const right = frame({ buttons: { [BUTTON.RIGHT]: true } });
  assert.deepEqual(stepGamepad(state, right, 1000), [{ type: "key", code: "Right" }]);
  assert.deepEqual(stepGamepad(state, right, 1200), []);
  assert.deepEqual(stepGamepad(state, right, 1350), [{ type: "key", code: "Right" }]);
  assert.deepEqual(stepGamepad(state, right, 1489), []);
  assert.deepEqual(stepGamepad(state, right, 1490), [{ type: "key", code: "Right" }]);
});

test("the left stick uses a deadzone and the stronger axis", () => {
  const state = createGamepadState();
  assert.deepEqual(stepGamepad(state, frame({ axes: [0.2, -0.2] }), 0), []);
  assert.deepEqual(stepGamepad(state, frame({ axes: [0, -0.8] }), 10), [{ type: "key", code: "Up" }]);
  assert.deepEqual(stepGamepad(state, frame({ axes: [0.95, -0.6] }), 20), [{ type: "key", code: "Right" }]);
});

test("the D-pad wins over the stick", () => {
  const state = createGamepadState();
  const both = frame({ buttons: { [BUTTON.LEFT]: true }, axes: [1, 0] });
  assert.deepEqual(stepGamepad(state, both, 0), [{ type: "key", code: "Left" }]);
});

test("releasing a button lets it fire again", () => {
  const state = createGamepadState();
  stepGamepad(state, frame({ buttons: { [BUTTON.A]: true } }), 0);
  stepGamepad(state, frame(), 10);
  assert.deepEqual(stepGamepad(state, frame({ buttons: { [BUTTON.A]: true } }), 20), [{ type: "key", code: "Enter" }]);
});

test("a disconnect clears a held direction", () => {
  const state = createGamepadState();
  stepGamepad(state, frame({ buttons: { [BUTTON.DOWN]: true } }), 0);
  assert.deepEqual(stepGamepad(state, null, 10), []);
  assert.deepEqual(stepGamepad(state, frame({ buttons: { [BUTTON.DOWN]: true } }), 20), [{ type: "key", code: "Down" }]);
});
