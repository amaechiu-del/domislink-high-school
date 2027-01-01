/**
 * Browser-level smoke harness. Load this file after the app scripts in a real browser.
 * It does not authenticate, call private services or mutate production.
 */
(function (root) {
  function assert(condition, message) {
    if (!condition) throw new Error("Virtual High School smoke check failed: " + message);
  }
  function runVirtualHighSchoolSmoke(doc) {
    const documentRef = doc || root.document;
    assert(documentRef, "document is available");
    ["home-view", "workspace-view", "syllabus-view", "topics-view", "lesson-view", "quiz-container", "subject-search", "public-status", "lite-mode-toggle"].forEach((id) => {
      assert(documentRef.getElementById(id), "#" + id + " exists");
    });
    assert(documentRef.querySelectorAll("[data-role-entry]").length === 4, "four role entry points exist");
    const sso = documentRef.getElementById("sso-entry");
    assert(sso && sso.disabled, "SSO entry remains disabled");
    assert(documentRef.querySelector('script[src="identity-contracts.js"]'), "identity contracts load locally");
    assert(documentRef.querySelector('script[src="role-workspace.js"]'), "workspace module loads locally");
    assert(!documentRef.documentElement.innerHTML.match(/https?:\/\/[^"']*(central-pay|sso-admin|registry-admin|analytics-admin|backend|internal)/i), "private service URLs are absent");
    return { ok: true, checks: 10 };
  }
  if (root) root.runVirtualHighSchoolSmoke = runVirtualHighSchoolSmoke;
})(typeof window !== "undefined" ? window : globalThis);
