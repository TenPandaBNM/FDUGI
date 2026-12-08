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

module.exports = {
  hideUserAgentData,
  hideUserAgentDataSource,
};
