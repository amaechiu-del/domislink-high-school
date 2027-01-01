import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const manifest = JSON.parse(await readFile("public-asset-manifest.json", "utf8"));
const errors = [];
const sourceFiles = [];
for (const asset of manifest.assets) {
  const file = asset === "/" ? "index.html" : asset.slice(1);
  if (!existsSync(file)) errors.push(`missing asset: ${asset}`);
  if (/\.(html|css|js|json)$/.test(asset)) sourceFiles.push(file);
}
const source = (await Promise.all(sourceFiles.map((file) => readFile(file, "utf8")))).join("\n");
for (const pattern of [
  /pk_(live|test)_[A-Za-z0-9]+/,
  /js\.paystack\.co/i,
  /https?:\/\/[^"' ]*(central-pay|sso-admin|registry-admin|analytics-admin|backend|internal)/i,
  /http:\/\/(?!www\\.w3\\.org)/i,
  /amaechi\.u@gmail\.com/i
]) if (pattern.test(source)) errors.push(`forbidden public pattern: ${pattern}`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`Validated ${manifest.assets.length} public assets.`);
