const test = require("node:test");
const assert = require("node:assert/strict");
const contracts = require("../identity-contracts.js");
const workspace = require("../role-workspace.js");

test("identity contract requires tenant-scoped role data", () => {
  const result = contracts.validateIdentityContext({
    userId: "user-1", tenantId: "school-1", role: "student",
    schoolId: "school-1", locale: "en-NG", consentStatus: "required"
  });
  assert.equal(result.valid, true);
  assert.deepEqual(Object.keys(result.context), ["userId", "tenantId", "role", "schoolId", "locale", "consentStatus"]);
});

test("invalid role and missing tenant are rejected", () => {
  const result = contracts.validateIdentityContext({ userId: "user-1", role: "admin", schoolId: "s1" });
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /tenantId/);
  assert.match(result.errors.join(" "), /role/);
});

test("role routes remain tenant-scoped", () => {
  assert.deepEqual(workspace.routeForRole("Teacher"), { role: "teacher", viewId: "workspace-view", tenantBoundary: "teacher" });
  assert.deepEqual(workspace.createWorkspaceBoundary("student", "school-1"), { role: "student", tenantId: "school-1", scope: "student:school-1" });
  assert.equal(workspace.createWorkspaceBoundary("student", ""), null);
});

test("SSO remains disabled until verified issuer and client exist", () => {
  assert.equal(workspace.isSsoEnabled({ issuer: "https://sso.domislink.com", clientId: "x", verified: false }), false);
  assert.equal(workspace.isSsoEnabled({ issuer: "https://sso.domislink.com", clientId: "x", verified: true }), true);
  assert.equal(workspace.isSsoEnabled({ issuer: "http://sso.domislink.com", clientId: "x", verified: true }), false);
});

test("private service URL policy blocks administrative and backend routes", () => {
  assert.equal(workspace.isPrivateServiceUrl("https://pay.domislink.com"), false);
  assert.equal(workspace.isPrivateServiceUrl("https://central-pay.domislink.com"), true);
  assert.equal(workspace.isPrivateServiceUrl("https://example.test/backend/users"), true);
  assert.equal(workspace.isPrivateServiceUrl("https://domislink.com/learn"), false);
});
