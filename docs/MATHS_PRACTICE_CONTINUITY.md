# Maths Practice continuity and accessibility

The existing public High School homepage on 1 January 2027 returned HTTP 200 and matched the Maths Practice HTML on release branch commit 1548484b5913ce9a79123fff6a93e0329639ce80 after excluding Cloudflare-injected markup and trailing whitespace. It is not the full school dashboard and should not be described as such.

The reproduced public asset had a learning continuity defect: switching to SSS3 and reloading silently reverted to JSS1 even while preserving aggregate XP. Clicking Next also left keyboard focus on the previous control, and malformed local storage could display an impossible Infinity XP score.

This repair retains existing valid `mathXP` progress and remembers the selected class on the same device. The original six topic generators and their mathematical content remain unchanged. Each correct answer earns at most one XP award; viewing the working disqualifies that question from independent-answer XP, including immediate open-and-close interactions. The learner can retry a wrong answer; once correct, the finished question is clearly disabled and the Next control is focused. Next question focuses its accessible question text. No cloud identity, private record, checkout, payment or generated curriculum publication is introduced.

Browser regression script: `tests/maths-practice-browser.mjs`, with package-specific environment variables for playwright-core and the Chromium executable. It uses the actual static HTML with deterministic generated questions to test all six grades, mobile and desktop layout, score continuity, hints, local-storage validation, keyboard focus and OneLink navigation. No production writes or network/API fixtures are required.

The candidate belongs to the existing Maths Practice release branch, not the unrepaired legacy main dashboard. Promote only using the verified existing High School production target; no new Pages project, domain, API, database or provider credentials are required or included. If that target's source mapping cannot be verified, keep the reviewed candidate isolated and report the release blocker.

The former `.github/workflows/jekyll-docker.yml` was exactly one newline byte and produced a failed workflow-configuration run on PR #4. It contained no trigger, job, deployment command or validation. The candidate removes that invalid empty file; the new executable browser workflow is retained as the actual check.
