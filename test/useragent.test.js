"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { hideUserAgentData, hideUserAgentDataSource } = require("../src/useragent");

test("hides desktop client hints on the navigator prototype", () => {
  const prototype = {};
  Object.defineProperty(prototype, "userAgentData", {
    configurable: true,
    get() {
      return { platform: "Linux", mobile: false };
    },
  });
  hideUserAgentData(prototype);
  const navigator = Object.create(prototype);
  assert.equal(navigator.userAgentData, undefined);
});

test("the page script hides userAgentData before YouTube reads it", () => {
  const prototype = {};
  Object.defineProperty(prototype, "userAgentData", {
    configurable: true,
    get() {
      return { brands: [{ brand: "Chromium" }], platform: "Linux" };
    },
  });
  const navigator = Object.create(prototype);
  vm.runInNewContext(hideUserAgentDataSource(), { Navigator: { prototype }, navigator });
  assert.equal(navigator.userAgentData, undefined);
});
