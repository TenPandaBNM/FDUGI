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

function videoIdFromPath(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  return parts[0] || "";
}

// Desktop watch pages use a different player. Keep playback inside the TV shell.
// Only single-video IDs are forwarded; playlist (list) and start-time (t) params are omitted.
function toTvUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return raw;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return raw;
  }
  const host = url.hostname.replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = videoIdFromPath(url.pathname);
    if (id) return `https://www.youtube.com/tv#/watch?v=${encodeURIComponent(id)}`;
  }
  if (host === "youtube.com" || host.endsWith(".youtube.com")) {
    if (url.pathname === "/watch") {
      const id = url.searchParams.get("v");
      if (id) return `https://www.youtube.com/tv#/watch?v=${encodeURIComponent(id)}`;
    }
    const shortId = url.pathname.match(/^\/shorts\/([^/]+)/);
    if (shortId) return `https://www.youtube.com/tv#/watch?v=${encodeURIComponent(shortId[1])}`;
  }
  return raw;
}

module.exports = {
  userAgent,
  startUrl,
  allowedHosts,
  isAllowedUrl,
  toTvUrl,
};
