"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { userAgent, startUrl, isAllowedUrl, toTvUrl } = require("../src/config");

test("uses the smart-TV user agent and YouTube TV home", () => {
  assert.match(userAgent, /WebOS; SmartTV/);
  assert.equal(startUrl, "https://www.youtube.com/tv#/");
});

test("allows YouTube and Google playback hosts", () => {
  assert.equal(isAllowedUrl("https://www.youtube.com/tv#/"), true);
  assert.equal(isAllowedUrl("https://youtu.be/abc_123"), true);
  assert.equal(isAllowedUrl("https://accounts.google.com/signin"), true);
  assert.equal(isAllowedUrl("https://rr3---sn.googlevideo.com/videoplayback"), true);
  assert.equal(isAllowedUrl("https://i.ytimg.com/vi/abc/hqdefault.jpg"), true);
});

test("sends desktop watch links to the TV player", () => {
  assert.equal(toTvUrl("https://www.youtube.com/watch?v=abc_123"), "https://www.youtube.com/tv#/watch?v=abc_123");
  assert.equal(toTvUrl("https://m.youtube.com/watch?v=abc_123"), "https://www.youtube.com/tv#/watch?v=abc_123");
  assert.equal(toTvUrl("https://youtu.be/abc_123"), "https://www.youtube.com/tv#/watch?v=abc_123");
  assert.equal(toTvUrl("https://www.youtube.com/shorts/abc_123"), "https://www.youtube.com/tv#/watch?v=abc_123");
  assert.equal(toTvUrl("https://www.youtube.com/tv#/watch?v=abc_123"), "https://www.youtube.com/tv#/watch?v=abc_123");
  assert.equal(toTvUrl("ftp://www.youtube.com/watch?v=abc_123"), "ftp://www.youtube.com/watch?v=abc_123");
  assert.equal(toTvUrl("not a url"), "not a url");
});

test("rejects other sites and bad urls", () => {
  assert.equal(isAllowedUrl("https://example.com/"), false);
  assert.equal(isAllowedUrl("file:///etc/passwd"), false);
  assert.equal(isAllowedUrl("not a url"), false);
});
