"use strict";

// Same smart-TV identity as marticliment/Youtube-TV-Client (MIT, Martí Climent).
const userAgent =
  "Mozilla/5.0 (WebOS; SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.5283.0 Safari/537.36";

const startUrl = "https://www.youtube.com/tv#/";

const allowedHosts = [
  "youtube.com",
  "youtu.be",
  "youtube-nocookie.com",
  "youtubekids.com",
  "googlevideo.com",
  "ytimg.com",
  "ggpht.com",
  "google.com",
  "gstatic.com",
  "googleapis.com",
  "googleusercontent.com",
  "googleadservices.com",
  "doubleclick.net",
  "googlesyndication.com",
];

function isAllowedUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return false;
  }
  return allowedHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
}

module.exports = {
  userAgent,
  startUrl,
  allowedHosts,
  isAllowedUrl,
};
