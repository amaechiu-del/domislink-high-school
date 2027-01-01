const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const manifest = JSON.parse(fs.readFileSync("public-asset-manifest.json", "utf8"));

test("public asset manifest is deterministic and complete", () => {
  assert.equal(new Set(manifest.assets).size, manifest.assets.length);
  for (const asset of manifest.assets) {
    assert.match(asset, /^\//);
    const relative = asset === "/" ? "index.html" : asset.slice(1);
    assert.equal(fs.existsSync(path.join(process.cwd(), relative)), true, asset);
  }
});

test("public assets have no private endpoints, credentials or mixed-content URLs", () => {
  const sourceFiles = manifest.assets
    .filter((asset) => /\.(html|css|js|json)$/.test(asset))
    .map((asset) => asset === "/" ? "index.html" : asset.slice(1));
  const source = sourceFiles.map((file) => fs.readFileSync(file, "utf8")).join("\n");
  assert.doesNotMatch(source, /pk_(live|test)_[A-Za-z0-9]+/);
  assert.doesNotMatch(source, /js\.paystack\.co/i);
  assert.doesNotMatch(source, /https?:\/\/[^"' ]*(central-pay|sso-admin|registry-admin|analytics-admin|backend|internal)/i);
  assert.doesNotMatch(source, /http:\/\/(?!www\\.w3\\.org)/i);
  assert.doesNotMatch(source, /amaechi\.u@gmail\.com/i);
});
