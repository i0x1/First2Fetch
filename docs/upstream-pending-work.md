# Upstream work to bring into First2Fetch

- **Checked:** 2026-12-30
- **Upstream:** [beastx-ro/first2apply](https://github.com/beastx-ro/first2apply) `master` @ `d89d792`
- **Our code:** `main` @ `ba4442c`
- **Last common commit:** `5531b76` (2025-11-16)

Upstream has 205 commits that are not in our Git history. Most of them are already ported by hand, or are for the upstream blog, landing page, and CI.
**Port the commits below by hand. Do not merge `upstream/master`.** The parser, AI, and webapp code is too different.

**Status:** ☑ means ported on branch `feat/port-upstream-parsers`. The test results below show our code before the port.

"Tested" means that we ran our current parser on the upstream test page for that board.

## 1. Port now: broken job boards

| Done | Commit | Board | Result with our code (tested) | What the commit gives |
|---|---|---|---|---|
| ☑ | [`12d096a`](https://github.com/beastx-ro/first2apply/commit/12d096a) | Robert Half | **0 of 18 jobs.** The empty page counts as a failure. | Reads the new card layout. Keeps the old layout as a fallback. |
| ☑ | [`4f5cf28`](https://github.com/beastx-ro/first2apply/commit/4f5cf28) | Remote.io | **List not found, 0 jobs.** The empty page counts as a failure. | Uses stable `data-testid` attributes. |
| ☑ | [`6c17cb6`](https://github.com/beastx-ro/first2apply/commit/6c17cb6) | Remotive | 4 of 4 jobs, but location, salary, and logo are missing. | Reads these fields. Skips promo tiles and paywalled jobs. |
| ☑ | [`3e35296`](https://github.com/beastx-ro/first2apply/commit/3e35296) | We Work Remotely | 3 real jobs plus 1 ad. The ad URL changes on each page load, so each scan can add it again. | Skips ads. Fixes the logo and the job ID. |
| ☑ | [`3e35296`](https://github.com/beastx-ro/first2apply/commit/3e35296) | Hiring Cafe | The empty page counts as a failure. The results page works. | Detects the "all caught up" page. |

## 2. Port next: small fixes

| Done | Commit | Area | Why |
|---|---|---|---|
| ☑ | [`6f1c7ad`](https://github.com/beastx-ro/first2apply/commit/6f1c7ad) | Glassdoor | Our parser finds all 30 jobs, but removes the decimal point from hourly pay. `$45.00 - $65.00 Per Hour` becomes `$4500 - $6500` (tested). |
| ☑ | [`cdb9b8b`](https://github.com/beastx-ro/first2apply/commit/cdb9b8b), [`7d43e41`](https://github.com/beastx-ro/first2apply/commit/7d43e41) | Indeed descriptions | Adds the `.simple-job-description-html` selector. We left out `p.error-description`, because it can save an error message as the job description. |
| ☑ | [`ea57d27`](https://github.com/beastx-ro/first2apply/commit/ea57d27) | Indeed descriptions | Tries each `_initialData` script. Our code tries only the first one. Keep our `sanitizedJobDescription` fallback. |
| ☑ | [`3b6702b`](https://github.com/beastx-ro/first2apply/commit/3b6702b) | Parser check tool | The `verify-parsers` skill tests each parser on the live site. |
| ☐ | [`28017b1`](https://github.com/beastx-ro/first2apply/commit/28017b1) | Desktop | Upstream uses Electron `^41.3.0`. We use `39.0.0`. The upgrade is on the separate branch `chore/electron-41`. Test the scanner before you merge it. |

## 3. Decide: new feature

**Read-only MCP server.** It lets Claude or ChatGPT search your jobs and saved searches. We have no equivalent.

| Done | Commit | Part |
|---|---|---|
| ☐ | [`8ad9f2f`](https://github.com/beastx-ro/first2apply/commit/8ad9f2f) | Server with 4 tools: `search_jobs`, `get_job`, `count_jobs`, `list_links` |
| ☐ | [`fd5957b`](https://github.com/beastx-ro/first2apply/commit/fd5957b) | OAuth consent page in the webapp |
| ☐ | [`1ce1656`](https://github.com/beastx-ro/first2apply/commit/1ce1656), [`23a629a`](https://github.com/beastx-ro/first2apply/commit/23a629a) | Page cursor fix and tool labels |
| ☐ | [`2009bbd`](https://github.com/beastx-ro/first2apply/commit/2009bbd), [`1262f3c`](https://github.com/beastx-ro/first2apply/commit/1262f3c) | Optional proxy for a custom domain |

This is not a direct copy. We must change it for our `list_jobs` signature, the `ready` status, shared workspaces, and our own webapp.
Upstream committed all of it on 2026-12-30, so more fixes may follow.

## 4. No action: we already have it

- **LinkedIn:** all upstream parser fixes through `b586dd8`. Our parser also has two more fallback layouts.
- **React context for LinkedIn:** `49891fd`. **Ignore `currentJobId`:** `4f98d69`.
- **Dice:** `4624d33` and the Dice part of `660f4a5`. Our parser reads 31 of 31 jobs (tested).
- **Hiring Cafe support:** `d4a836c`, `57a1eb5`.
- **USAJobs, FlexJobs, Indeed list:** `f6ce21b`, `fb37854`, and the list part of `7d43e41`.
- **AI:** OpenRouter, DeepSeek, and the 24-hour limit for custom boards (`660f4a5`).
- **Database:** user filter, function security, and the light job list (`09de308`, `ff1b497`, `ddafd1f`). The security grants in `8ad9f2f` for `get_user_id_by_email` and `ai_usage_daily` are also in place.
- **Links and email:** `force` option (`df2d149`), higher link limits (`69a2203`, `1b81b9d`), provider name in email (`38e126a`).

## 5. Skip

- **Upstream webapp:** `c87494b`, `49c82e0`. We have our own webapp.
- **Linux packages:** `d260ae7`, `0f1807f`, `ccc8f59`. Phase 1.0.0 excluded Linux.
- **Upstream business:** blog, landing page, marketing, videos, invoices, Azure CI, and release version commits.
- **Dev container:** `ffc6817`, `ccaaf3e`, `2d9a1ae`, `9e9ebad`, `9777ead`.
- **Log check skill:** `eb9d2f7`. It reads the upstream Mezmo logs.
- **Old branches:** `feat/ai-agent-v2`, `feat/generic-ai-agent-prototype`, `feat/auto-apply`, `feat/parsers`, `feat/search-box`. They are unmerged prototypes. The newest commit is from 2025-11-02.

## How to port a parser

1. Copy the upstream file into `apps/backend/supabase/functions/_shared/parsers/`.
2. Change the `deno-dom-wasm` import to the full URL that our other parsers use.
3. Remove the old function from `jobListParser.ts` and import the new one.
4. Copy the matching test pages and tests from upstream. For Glassdoor, also update the import in our `glassdoor.test.ts`.
5. Run the tests, then deploy `create-link` and `scan-urls`.
