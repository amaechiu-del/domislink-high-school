/**
 * Public role routing and workspace boundaries.
 * This is a presentation-only slice: SSO stays disabled until verified config exists.
 */
(function (root, factory) {
  const contracts = root && root.DomisLinkSchoolContracts;
  const api = factory(contracts);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DomisLinkSchoolWorkspace = api;
})(typeof window !== "undefined" ? window : globalThis, function (contracts) {
  const roles = contracts ? contracts.ROLES : ["student", "parent", "teacher", "school"];
  const roleCopy = {
    student: { title: "Student workspace", summary: "Learn lessons, take quizzes and track your own progress." },
    parent: { title: "Parent view", summary: "Prepare to review a learner’s progress after approved sign-in is connected." },
    teacher: { title: "Teacher workspace", summary: "Prepare lessons and assignments for an approved school classroom." },
    school: { title: "School workspace", summary: "Prepare a tenant-isolated school space for approved staff and learners." }
  };

  function normalizeRole(value) {
    const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
    return roles.includes(normalized) ? normalized : null;
  }

  function getRoleCopy(role) {
    const normalized = normalizeRole(role);
    return normalized ? roleCopy[normalized] : null;
  }

  function routeForRole(role) {
    const normalized = normalizeRole(role);
    return normalized ? { role: normalized, viewId: "workspace-view", tenantBoundary: normalized } : null;
  }

  function isSsoEnabled(config) {
    return Boolean(config && config.verified === true && typeof config.issuer === "string" && config.issuer.startsWith("https://") && typeof config.clientId === "string" && config.clientId.trim());
  }

  function isPrivateServiceUrl(value) {
    if (typeof value !== "string") return false;
    const text = value.trim().toLowerCase();
    if (!text) return false;
    return /(^|[/.:-])(central[-_]?pay|sso[-_]?admin|registry[-_]?admin|analytics[-_]?admin|backend|internal)([/.#?]|$)/.test(text);
  }

  function createWorkspaceBoundary(role, tenantId) {
    const normalized = normalizeRole(role);
    const tenant = typeof tenantId === "string" ? tenantId.trim() : "";
    if (!normalized || !tenant) return null;
    return Object.freeze({ role: normalized, tenantId: tenant, scope: normalized + ":" + tenant });
  }

  function renderWorkspace(role, root) {
    if (!root) return;
    const copy = getRoleCopy(role);
    if (!copy) return;
    root.querySelector("[data-workspace-title]").textContent = copy.title;
    root.querySelector("[data-workspace-summary]").textContent = copy.summary;
    root.querySelectorAll("[data-workspace-role]").forEach((node) => { node.textContent = "Role: " + copy.title; });
    root.querySelector("[data-workspace-status]").textContent = "Read-only preparation shell. DomisLink SSO is not enabled yet.";
  }

  function wire(rootDocument) {
    const doc = rootDocument || (typeof document !== "undefined" ? document : null);
    if (!doc) return;
    const roleButtons = doc.querySelectorAll("[data-role-entry]");
    const workspace = doc.getElementById("workspace-view");
    const home = doc.getElementById("home-view");
    const back = doc.getElementById("workspace-back");
    const sso = doc.getElementById("sso-entry");
    roleButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const role = normalizeRole(button.getAttribute("data-role-entry"));
        if (!role || !workspace) return;
        document.querySelectorAll(".view").forEach((view) => view.classList.add("hidden"));
        workspace.classList.remove("hidden");
        renderWorkspace(role, workspace);
        workspace.dataset.role = role;
      });
    });
    if (back) back.addEventListener("click", () => {
      if (workspace) workspace.classList.add("hidden");
      if (home) home.classList.remove("hidden");
    });
    if (sso) {
      sso.disabled = true;
      sso.setAttribute("aria-disabled", "true");
      sso.title = "Available after approved issuer and client verification.";
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => wire(document));
    else wire(document);
  }

  return Object.freeze({ roles, roleCopy, normalizeRole, getRoleCopy, routeForRole, isSsoEnabled, isPrivateServiceUrl, createWorkspaceBoundary, renderWorkspace, wire });
});
