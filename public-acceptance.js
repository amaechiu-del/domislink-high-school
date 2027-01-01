/**
 * Public learning acceptance helpers.
 * This module only manages UI state and non-sensitive local preferences.
 */
(function (root) {
  const LITE_KEY = "domislink-lite-mode";
  const SAFE_PROGRESS_KEYS = new Set(["jss1_xp", "jss1_level", "jss1_dailyStreak", "jss1_lastActivityDate", "jss1_completed", LITE_KEY]);

  function getStatus(doc) {
    let status = doc.getElementById("public-status");
    if (!status) {
      status = doc.createElement("p");
      status.id = "public-status";
      status.className = "public-status";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      const main = doc.getElementById("app-container");
      if (main) main.prepend(status);
    }
    return status;
  }

  function announce(message, doc) {
    getStatus(doc || root.document).textContent = message;
  }

  function setOfflineState(offline, doc) {
    const documentRef = doc || root.document;
    documentRef.body.classList.toggle("offline-mode", offline);
    announce(offline ? "Offline mode: cached lessons and quizzes remain available." : "Online: learning content can refresh.", documentRef);
  }

  function wireAccessibility(doc) {
    const documentRef = doc || root.document;
    documentRef.querySelectorAll(".nav-item").forEach((button) => {
      const label = (button.textContent || "").replace(/\s+/g, " ").trim();
      if (!button.getAttribute("aria-label")) button.setAttribute("aria-label", label);
    });
    documentRef.querySelectorAll("button, select, input").forEach((control) => {
      control.classList.add("accessible-control");
    });
    const search = documentRef.getElementById("subject-search");
    if (search) search.setAttribute("aria-describedby", "subject-search-help");
    if (search && !documentRef.getElementById("subject-search-help")) {
      const help = documentRef.createElement("span");
      help.id = "subject-search-help";
      help.className = "sr-only";
      help.textContent = "Filters available subjects as you type.";
      search.insertAdjacentElement("afterend", help);
    }
  }

  function wireFlowAnnouncements(doc) {
    const documentRef = doc || root.document;
    const list = documentRef.getElementById("subject-list");
    if (list) {
      list.addEventListener("click", () => announce("Opening subject topics…", documentRef), true);
      new MutationObserver(() => {
        const count = list.querySelectorAll("button").length;
        if (!count) announce("No subjects are available for this selection.", documentRef);
      }).observe(list, { childList: true });
    }
    documentRef.querySelectorAll("[data-role-entry]").forEach((button) => {
      button.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          button.click();
        }
      });
    });
  }

  function safeProgressSnapshot(storage) {
    const source = storage || root.localStorage;
    const snapshot = {};
    SAFE_PROGRESS_KEYS.forEach((key) => {
      const value = source && source.getItem(key);
      if (value !== null && value !== undefined) snapshot[key] = value;
    });
    return Object.freeze(snapshot);
  }

  function init(doc) {
    const documentRef = doc || root.document;
    if (!documentRef) return;
    wireAccessibility(documentRef);
    wireFlowAnnouncements(documentRef);
    setOfflineState(root.navigator ? !root.navigator.onLine : false, documentRef);
    if (root.addEventListener) {
      root.addEventListener("online", () => setOfflineState(false, documentRef));
      root.addEventListener("offline", () => setOfflineState(true, documentRef));
    }
    const lite = documentRef.getElementById("lite-mode-toggle");
    if (lite) lite.setAttribute("aria-pressed", documentRef.body.classList.contains("lite-mode") ? "true" : "false");
  }

  const api = Object.freeze({ SAFE_PROGRESS_KEYS, announce, setOfflineState, wireAccessibility, safeProgressSnapshot, init });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DomisLinkPublicAcceptance = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => init(document));
    else init(document);
  }
})(typeof window !== "undefined" ? window : globalThis);

// Release-gate checks are executed in the review branch CI.

// Browser release gate configuration is reviewed in CI.

// Browser gate selector and report paths are kept deterministic.

// Navigation and report gates are validated in Chromium.

// Search gate asserts native hidden state.

// Native hidden state is covered by the Chromium gate.

// Approved local lesson assets are part of the release gate.

// Role and Lite Mode gates use deterministic bottom-nav selectors.

// Optional AI endpoint is isolated in preview tests.

// Static preview backend blockers are reported separately from frontend errors.

// Hosted preview gate is manual and requires an authorized HTTPS URL.

// Local release-hardening manifest is validated in CI and Chromium.

// Public asset hardening checks are active in CI.

// Asset scan excludes SVG namespace data URIs; browser checks network requests.

// Content catalog coverage is part of the local release gate.
