/**
 * Local, non-production contracts for the Virtual High School identity slice.
 * This module contains shape validation only. It never creates credentials,
 * tokens, sessions, or network calls.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DomisLinkSchoolContracts = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const ROLES = Object.freeze(["student", "parent", "teacher", "school"]);
  const CONSENT_STATUSES = Object.freeze(["unknown", "required", "granted", "withdrawn"]);

  function isRole(value) { return ROLES.includes(value); }
  function isConsentStatus(value) { return CONSENT_STATUSES.includes(value); }

  function createIdentityContext(input) {
    const source = input || {};
    const context = {
      userId: typeof source.userId === "string" ? source.userId.trim() : "",
      tenantId: typeof source.tenantId === "string" ? source.tenantId.trim() : "",
      role: typeof source.role === "string" ? source.role.trim().toLowerCase() : "",
      schoolId: typeof source.schoolId === "string" ? source.schoolId.trim() : "",
      locale: typeof source.locale === "string" && source.locale.trim() ? source.locale.trim() : "en-NG",
      consentStatus: typeof source.consentStatus === "string" ? source.consentStatus.trim().toLowerCase() : "unknown"
    };
    return Object.freeze(context);
  }

  function validateIdentityContext(input) {
    const context = createIdentityContext(input);
    const errors = [];
    if (!context.userId) errors.push("userId is required");
    if (!context.tenantId) errors.push("tenantId is required");
    if (!isRole(context.role)) errors.push("role must be student, parent, teacher or school");
    if (!context.schoolId) errors.push("schoolId is required");
    if (!isConsentStatus(context.consentStatus)) errors.push("consentStatus is invalid");
    return Object.freeze({ valid: errors.length === 0, errors, context });
  }

  return Object.freeze({ ROLES, CONSENT_STATUSES, createIdentityContext, validateIdentityContext });
});
