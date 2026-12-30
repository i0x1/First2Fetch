---
name: verify-parsers
description: Check whether the job board parsers still work against the live sites. Renders a search page for each provider in headless Chromium and runs this repo's parser code on it. Use to confirm a parser is broken, to get fresh HTML for fixing one, or to check a fix against the live site. Optional arguments - providers to check (default all), or provider=url pairs.
---

# Verify job board parsers against live sites

This skill renders a search page for each provider. Then it runs the parser on the page.

Arguments: `$ARGUMENTS`. The arguments can have one of these forms:

- Empty: check every provider in `sample-urls.json`.
- A list of providers, for example `robertHalf remoteio`.
- `provider=url` pairs, to check specific pages.

## Files in this skill

- `verify.sh [--out <dir>] [provider[=url] ...]`: renders and parses each provider. It prints one tab-separated line for each provider. The `--out` dir keeps the pages and the results.
- `render-page.mjs <url> --out page.html [--wait-for <selector>] [--scroll N]`: renders one page in headless Chromium. It loads the page, scrolls N times (default 3) at 2 second intervals, and saves `document.documentElement.innerHTML`. This is similar to `apps/desktopProbe/src/server/htmlDownloader.ts`, but not identical.
- `run-parser.ts <provider> <page.html> [--jobs N]`: runs `parseSiteJobsList` from `apps/backend/supabase/functions/_shared/jobListParser.ts` on a saved page. It prints JSON.
- `sample-urls.json`: one public search URL for each provider. Change a URL when it stops working.

Run `run-parser.ts` from the repo root:

```bash
deno run -A --no-lock --config apps/backend/supabase/functions/deno.json \
  .claude/skills/verify-parsers/run-parser.ts <provider> <page.html>
```

## Requirements

- Node.js and Deno (`~/.deno/bin/deno` or `deno` on the PATH).
- Playwright and its Chromium, for `verify.sh` and `render-page.mjs` only. `run-parser.ts` does not need them.

The root `package.json` does not list Playwright. `apps/desktopProbe` lists `@playwright/test`, so `pnpm install` installs it. To install both items, run these commands from the repo root:

```bash
pnpm install
pnpm exec playwright install chromium
```

The scripts stop with exit code 3 and a message when Playwright or Chromium is missing.

## Steps

1. From the repo root, run `.claude/skills/verify-parsers/verify.sh --out <scratchpad dir> $ARGUMENTS`. Each provider needs about 15 to 30 seconds. For all providers, use a timeout of 10 minutes.
2. Give each line one class:
   - **OK**: the parser found the list and parsed jobs.
   - **Broken**: the page loaded with real job content (HTTP 200, a results title), but the status is `FAILED`. The parser no longer matches the markup.
   - **Partly broken**: the status is OK, but the parser drops many elements, or every job lacks a field that the parser code sets. Read the parser first, because some parsers never extract some fields.
   - **Blocked**: HTTP 403 or 429, a title such as "Just a moment...", a CAPTCHA page, a site error page, or `RENDER_FAILED` from a timeout. You cannot check the parser from here. The desktop app may still work, because it uses regular Electron windows.
   - **Bad sample**: HTTP 404, or a redirect to an unrelated page. Correct the URL in `sample-urls.json` and run that provider again.
3. To separate Broken from Blocked, open the saved `<provider>.html`. Read the title and the visible text.
4. Report one table, worst status first: provider, status, HTTP status, elements, valid jobs, notes. Then give the next steps for each Broken or Partly broken provider.

## Bot protection

Do not try to get around bot protection. This includes CAPTCHAs, Turnstile, Cloudflare challenges, and hiding automation flags.

For a Blocked provider, ask the user to save the page from their own browser:

1. Open the search and wait for the jobs to load.
2. Run `copy(document.documentElement.innerHTML)` in the DevTools console.
3. Paste the result into a file.

## Fix a broken parser

1. Save the page as a fixture: `apps/backend/supabase/functions/_shared/__fixtures__/jobBoards/<provider>.html`. Also save a search with no results as `<provider>-no-results.html`. First remove all personal data (names, emails, account menus).
2. Compare the parser selectors with the new markup. Test selectors with `deno_dom`, not with a browser. Prefer `id`, `data-*` attributes and custom element names to `:nth-child` and hashed class names.
3. Fix the parser. Some parsers are in `_shared/parsers/<provider>.ts`. The others are in `_shared/jobListParser.ts`. When you fix one of those, move it into `parsers/`. A page with no results must return `listFound: true` and no jobs. Otherwise the scan counts it as a failure.
4. Add tests in `_shared/parsers/<provider>.test.ts` for the results page and the no-results page. Run them with `deno test -A _shared/parsers` from `apps/backend/supabase/functions`.
5. Check the fix with `run-parser.ts` on the fixture. Then check it with `verify.sh <provider>` on the live site.

## Limits

- `custom` uses an LLM, so `run-parser.ts` does not support it.
- The deprecated sites (`bestjobs`, `echojobs`, `naukri`, `zipRecruiter`) have no sample URL.
- Upstream reported these results on 2026-12-08 from its own machine. We did not check them here.
  - `indeed`: Cloudflare challenge.
  - `remoteio`: Turnstile causes a site error page.
  - `flexjobs`: no response.
  - `talent`: the page loads, but the parser does not find the list.
