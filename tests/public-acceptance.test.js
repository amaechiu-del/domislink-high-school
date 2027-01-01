const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const acceptance = require("../public-acceptance.js");

test("public page contains the complete learning-flow views", () => {
  const html = fs.readFileSync("index.html", "utf8");
  for (const id of ["home-view", "syllabus-view", "topics-view", "lesson-view", "quiz-container", "subject-search", "workspace-view"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
});

test("progress snapshot only permits non-sensitive local keys", () => {
  const storage = new Map([["jss1_xp", "10"], ["password", "must-not-read"], ["token", "must-not-read"]]);
  storage.getItem = storage.get.bind(storage);
  assert.deepEqual(acceptance.safeProgressSnapshot(storage), { jss1_xp: "10" });
  assert.equal(acceptance.SAFE_PROGRESS_KEYS.has("password"), false);
  assert.equal(acceptance.SAFE_PROGRESS_KEYS.has("token"), false);
});

test("private service URLs are not embedded in public assets", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const js = fs.readFileSync("public-acceptance.js", "utf8");
  assert.equal(/https?:\/\/[^"' ]*(central-pay|sso-admin|registry-admin|analytics-admin|backend|internal)/i.test(html + js), false);
});

test("accessibility helpers expose offline and announcement behavior", () => {
  assert.equal(typeof acceptance.setOfflineState, "function");
  assert.equal(typeof acceptance.wireAccessibility, "function");
  assert.equal(typeof acceptance.safeProgressSnapshot, "function");
});
