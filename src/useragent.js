"use strict";

function hideUserAgentData(prototype) {
  Object.defineProperty(prototype, "userAgentData", {
    configurable: true,
    get() {
      return undefined;
    },
  });
}

// Runs in the page before YouTube. A preload script cannot replace this property.
function hideUserAgentDataSource() {
  return `(() => {
    try {
      ${hideUserAgentData.toString()}
      hideUserAgentData(Navigator.prototype);
    } catch (error) {}
  })();`;
}

function applyTvHeaders(requestHeaders, ua) {
  const headers = { ...requestHeaders };
  for (const key of Object.keys(headers)) {
    const lower = key.toLowerCase();
    if (lower.startsWith("sec-ch-ua") || lower === "user-agent") delete headers[key];
  }
  headers["User-Agent"] = ua;
  return headers;
}

module.exports = {
  hideUserAgentData,
  hideUserAgentDataSource,
  applyTvHeaders,
};
