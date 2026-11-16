"use strict";

function isScrubber(element) {
  if (!element || typeof element.getAttribute !== "function") return false;
  if (element.getAttribute("role") === "slider") return true;
  const tag = typeof element.tagName === "string" ? element.tagName.toLowerCase() : "";
  return tag === "input" && element.getAttribute("type") === "range";
}

function nearestControl(origin, controls, direction) {
  if (direction !== "up" && direction !== "down") return null;
  const upward = direction === "up";
  const originX = (origin.left + origin.right) / 2;
  const originY = (origin.top + origin.bottom) / 2;
  let best = null;
  let bestScore = Infinity;
  for (const control of controls) {
    const midX = (control.left + control.right) / 2;
    const midY = (control.top + control.bottom) / 2;
    const dy = midY - originY;
    if (upward ? dy >= -8 : dy <= 8) continue;
    const score = Math.abs(dy) + Math.abs(midX - originX) * 0.35;
    if (score < bestScore) {
      bestScore = score;
      best = control;
    }
  }
  return best;
}

function hasSettingsHint(element) {
  if (!element || typeof element.getAttribute !== "function") return false;
  const attrs = ["id", "data-testid", "data-icon", "icon", "name"];
  for (const attr of attrs) {
    const value = element.getAttribute(attr);
    if (typeof value === "string" && value.toLowerCase().includes("settings")) return true;
  }
  const className = typeof element.className === "string" ? element.className : "";
  if (className && className.toLowerCase().includes("settings")) return true;
  if (typeof element.querySelector === "function") {
    try {
      if (
        element.querySelector(
          "[icon*='settings' i], [data-icon*='settings' i], [data-testid*='settings' i], [class*='settings' i]"
        )
      ) {
        return true;
      }
    } catch {
      // Ignore selector errors on minimal DOM mocks.
    }
  }
  return false;
}

function pickSettings(controls) {
  const exactLabels = [
    "settings",
    "configuración",
    "einstellungen",
    "paramètres",
    "configurações",
    "impostazioni",
    "instellingen",
    "ustawienia",
    "настройки",
    "ayarlar",
    "設定",
    "설정",
    "设置",
  ];
  let byHint = null;
  let contains = null;
  for (const control of controls) {
    const label = typeof control.label === "string" ? control.label.trim().toLowerCase() : "";
    if (label && exactLabels.includes(label)) return control;
    if (!byHint && control.isSettings) byHint = control;
    if (!contains && label && exactLabels.some((word) => label.includes(word))) contains = control;
  }
  return byHint || contains;
}

function isElementVisible(element, view) {
  if (typeof element.checkVisibility === "function") {
    if (!element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
  }
  const style = view.getComputedStyle(element);
  if (style && (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0)) {
    return false;
  }
  return true;
}

function readControls(doc) {
  const view = doc && doc.defaultView;
  if (!view || typeof view.getComputedStyle !== "function" || typeof doc.querySelectorAll !== "function") return [];
  const hasViewport =
    typeof view.innerWidth === "number" &&
    view.innerWidth > 0 &&
    typeof view.innerHeight === "number" &&
    view.innerHeight > 0;
  const controls = [];
  for (const element of doc.querySelectorAll("button, [role='button']")) {
    const rect = element.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) continue;
    if (
      hasViewport &&
      (rect.bottom <= 0 || rect.right <= 0 || rect.top >= view.innerHeight || rect.left >= view.innerWidth)
    ) {
      continue;
    }
    if (!isElementVisible(element, view)) continue;
    const label = (element.getAttribute("aria-label") || element.getAttribute("title") || "").trim();
    controls.push({
      element,
      label,
      isSettings: hasSettingsHint(element),
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      left: rect.left,
    });
  }
  return controls;
}

function applyFocusCommand(command, doc) {
  if (!command || !doc) return false;
  if (command.type === "settings") {
    const gear = pickSettings(readControls(doc));
    if (!gear || typeof gear.element.focus !== "function") return false;
    gear.element.focus();
    return doc.activeElement === gear.element;
  }
  if (command.type === "escape") {
    const active = doc.activeElement;
    if (!isScrubber(active)) return false;
    const rect = active.getBoundingClientRect();
    const next = nearestControl(
      { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left },
      readControls(doc).filter((control) => control.element !== active),
      command.direction
    );
    if (!next || typeof next.element.focus !== "function") return false;
    next.element.focus();
    return doc.activeElement === next.element;
  }
  return false;
}

function focusScript(command) {
  return `(() => {
${isScrubber.toString()}
${nearestControl.toString()}
${hasSettingsHint.toString()}
${pickSettings.toString()}
${isElementVisible.toString()}
${readControls.toString()}
${applyFocusCommand.toString()}
return applyFocusCommand(${JSON.stringify(command)}, document);
})()`;
}

module.exports = {
  isScrubber,
  nearestControl,
  hasSettingsHint,
  pickSettings,
  isElementVisible,
  readControls,
  applyFocusCommand,
  focusScript,
};
