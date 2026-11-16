"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const {
  isScrubber,
  nearestControl,
  pickSettings,
  readControls,
  applyFocusCommand,
  focusScript,
} = require("../src/focus");

function button(label, rect, options = {}) {
  let focused = false;
  const attrs = options.attrs || {};
  const element = {
    tagName: "BUTTON",
    label,
    rect,
    className: options.className || "",
    style: options.style || { display: "block", visibility: "visible", opacity: "1" },
    getAttribute(name) {
      if (Object.prototype.hasOwnProperty.call(attrs, name)) return attrs[name];
      if (name === "aria-label") return label;
      if (name === "role") return "button";
      return null;
    },
    getBoundingClientRect() {
      return {
        top: rect.top,
        right: rect.left + rect.width,
        bottom: rect.top + rect.height,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      };
    },
    focus() {
      focused = true;
      element.ownerDocument.activeElement = element;
    },
  };
  if (typeof options.checkVisibility === "function") {
    element.checkVisibility = options.checkVisibility;
  }
  if (typeof options.querySelector === "function") {
    element.querySelector = options.querySelector;
  }
  element.isFocused = () => focused;
  return element;
}

function scrubber(rect) {
  const element = button("Seek", rect);
  element.tagName = "DIV";
  element.getAttribute = (name) => (name === "role" ? "slider" : name === "aria-label" ? "Seek" : null);
  return element;
}

function documentFrom(elements, active, viewport = { innerWidth: 1280, innerHeight: 720 }) {
  const doc = {
    activeElement: active || null,
    defaultView: {
      innerWidth: viewport.innerWidth,
      innerHeight: viewport.innerHeight,
      getComputedStyle(element) {
        return (element && element.style) || { display: "block", visibility: "visible", opacity: "1" };
      },
    },
    querySelectorAll() {
      return elements;
    },
  };
  for (const element of elements) element.ownerDocument = doc;
  return doc;
}

test("a slider is the playback scrubber", () => {
  assert.equal(isScrubber(scrubber({ top: 0, left: 0, width: 100, height: 20 })), true);
  assert.equal(isScrubber(button("Play", { top: 0, left: 0, width: 40, height: 40 })), false);
  assert.equal(isScrubber(null), false);
});

test("up from the scrubber lands on the nearest button, not the far gear", () => {
  const play = { top: 400, right: 520, bottom: 440, left: 480, label: "Play" };
  const gear = { top: 400, right: 900, bottom: 440, left: 860, label: "Settings" };
  const chosen = nearestControl({ top: 500, right: 1000, bottom: 520, left: 0 }, [play, gear], "up");
  assert.equal(chosen, play);
});

test("down from the scrubber lands on the nearest button below", () => {
  const above = button("Play", { top: 400, left: 480, width: 40, height: 40 });
  const bar = scrubber({ top: 500, left: 0, width: 1000, height: 20 });
  const related = button("More videos", { top: 580, left: 480, width: 120, height: 40 });
  const far = button("Far", { top: 580, left: 960, width: 40, height: 40 });
  const doc = documentFrom([above, bar, related, far], bar);
  assert.equal(applyFocusCommand({ type: "escape", direction: "down" }, doc), true);
  assert.equal(doc.activeElement, related);
});

test("settings prefers the exact label, supports localized labels and DOM hints", () => {
  const playback = { label: "Playback settings" };
  const gear = { label: "Settings" };
  const localized = { label: "Configuración" };
  const hinted = { label: "Asetukset", isSettings: true };
  assert.equal(pickSettings([playback, gear]), gear);
  assert.equal(pickSettings([playback]), playback);
  assert.equal(pickSettings([{ label: "Play" }, localized]), localized);
  assert.equal(pickSettings([{ label: "Play" }, hinted]), hinted);
  assert.equal(pickSettings([{ label: "Play" }]), null);
});

test("readControls ignores hidden, ancestor-faded, offscreen, and tiny buttons", () => {
  const visible = button("Play", { top: 400, left: 480, width: 40, height: 40 });
  const displayNone = button("Hidden", { top: 400, left: 540, width: 40, height: 40 }, {
    style: { display: "none", visibility: "visible", opacity: "1" },
  });
  const opacityZero = button("Faded", { top: 400, left: 600, width: 40, height: 40 }, {
    style: { display: "block", visibility: "visible", opacity: "0" },
  });
  const parentFaded = button("ParentFaded", { top: 400, left: 660, width: 40, height: 40 }, {
    checkVisibility(opts) {
      assert.equal(opts.checkOpacity, true);
      assert.equal(opts.checkVisibilityCSS, true);
      return false;
    },
  });
  const offscreenLeft = button("OffLeft", { top: 400, left: -100, width: 40, height: 40 });
  const offscreenRight = button("OffRight", { top: 400, left: 1300, width: 40, height: 40 });
  const offscreenBottom = button("OffBottom", { top: 750, left: 480, width: 40, height: 40 });
  const tiny = button("Tiny", { top: 400, left: 720, width: 6, height: 6 });

  const doc = documentFrom([
    visible,
    displayNone,
    opacityZero,
    parentFaded,
    offscreenLeft,
    offscreenRight,
    offscreenBottom,
    tiny,
  ]);
  const controls = readControls(doc);
  assert.equal(controls.length, 1);
  assert.equal(controls[0].element, visible);
});

test("escape moves focus off the scrubber and leaves other keys alone", () => {
  const bar = scrubber({ top: 500, left: 0, width: 1000, height: 20 });
  const play = button("Play", { top: 400, left: 480, width: 40, height: 40 });
  const gear = button("Settings", { top: 400, left: 860, width: 40, height: 40 });
  const doc = documentFrom([bar, play, gear], bar);
  assert.equal(applyFocusCommand({ type: "escape", direction: "up" }, doc), true);
  assert.equal(doc.activeElement, play);
  assert.equal(applyFocusCommand({ type: "escape", direction: "up" }, doc), false);
});

test("the settings command focuses the gear", () => {
  const play = button("Play", { top: 400, left: 480, width: 40, height: 40 });
  const gear = button("Settings", { top: 400, left: 860, width: 40, height: 40 });
  const doc = documentFrom([play, gear], play);
  assert.equal(applyFocusCommand({ type: "settings" }, doc), true);
  assert.equal(doc.activeElement, gear);
});

test("the injected page script focuses settings across locales and via DOM hints", () => {
  const gear = button("Settings", { top: 400, left: 860, width: 40, height: 40 });
  const doc = documentFrom([gear], null);
  assert.equal(vm.runInNewContext(focusScript({ type: "settings" }), { document: doc }), true);
  assert.equal(doc.activeElement, gear);

  const nonEnglishGear = button("Asetukset", { top: 400, left: 860, width: 40, height: 40 }, {
    attrs: { "data-icon": "settings" },
  });
  const doc2 = documentFrom([button("Toista", { top: 400, left: 480, width: 40, height: 40 }), nonEnglishGear], null);
  assert.equal(vm.runInNewContext(focusScript({ type: "settings" }), { document: doc2 }), true);
  assert.equal(doc2.activeElement, nonEnglishGear);

  const bar = scrubber({ top: 500, left: 0, width: 1000, height: 20 });
  const below = button("Next", { top: 580, left: 480, width: 40, height: 40 });
  const doc3 = documentFrom([bar, below], bar);
  assert.equal(vm.runInNewContext(focusScript({ type: "escape", direction: "down" }), { document: doc3 }), true);
  assert.equal(doc3.activeElement, below);
});
