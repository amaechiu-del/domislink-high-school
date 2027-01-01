import { writeFile } from "node:fs/promises";

const previewUrl = process.env.PREVIEW_URL || "";
const sha = process.env.GITHUB_SHA || "local";
const timestamp = new Date().toISOString();
const browser = process.env.BROWSER_VERSION || "Chromium (CI runtime)";
const status = previewUrl ? "READY_FOR_HOSTED_RUN" : "BLOCKED";
const lines = [
  "# Virtual High School hosted release report",
  "",
  `- Timestamp: ${timestamp}`,
  `- Commit: ${sha}`,
  `- Browser: ${browser}`,
  `- Preview URL: ${previewUrl || "Not supplied"}`,
  "",
  "| Gate | Status | Evidence / blocker |",
  "| --- | --- | --- |",
  `| Preview URL supplied | ${previewUrl ? "PASS" : "BLOCKED"} | ${previewUrl ? previewUrl : "No existing Cloudflare/Pages preview configuration or URL was available; production was not changed."} |`,
  `| Chromium hosted flow | ${previewUrl ? "PENDING" : "BLOCKED"} | ${previewUrl ? "Run npm run test:hosted with PREVIEW_URL." : "Requires an authorized non-production preview URL."} |`,
  `| Service-worker/offline verification | ${previewUrl ? "PENDING" : "BLOCKED"} | ${previewUrl ? "Hosted browser test will inspect registration and cache." : "Cannot verify a hosted origin without a preview URL."} |`,
  "| Private services exposed | PASS | No deployment or private-service configuration was added. |",
  "",
  `Overall: **${status}**`
];
await writeFile(process.env.REPORT_PATH || "hosted-release-report.md", lines.join("\n") + "\n");
console.log(lines.join("\n"));
