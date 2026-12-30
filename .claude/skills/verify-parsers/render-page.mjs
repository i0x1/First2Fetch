#!/usr/bin/env node
/**
 * Render a job board page in headless Chromium and save the HTML the parsers would receive.
 *
 * Many job boards are client-rendered, so a plain `curl` only returns an empty app shell.
 * This approximates how the desktop app captures pages (apps/desktopProbe/src/server/htmlDownloader.ts):
 * load the url, scroll every scrollable element to the bottom a few times (2s apart) to trigger
 * lazy loading, then take `document.documentElement.innerHTML`.
 *
 * Usage:
 *   node .claude/skills/verify-parsers/render-page.mjs <url> [--out file.html] [--screenshot file.png] [--scroll 3] [--wait-for <css selector>] [--headed]
 *
 * --check only confirms that Playwright and Chromium can start. It loads no page.
 * --screenshot saves a full-page PNG of the rendered page, taken after scrolling.
 *
 * Prints the output path, the HTTP status and the page title. Exits with code 1 if the page
 * fails to load, or if --wait-for is given and the selector never shows up.
 */
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

const INSTALL_HELP = 'From the repo root, run: pnpm install && pnpm exec playwright install chromium';

// playwright is not a direct dependency of this repo (apps/desktopProbe declares @playwright/test),
// so import it at run time and explain how to install it when it is missing
async function loadChromium() {
  for (const name of ['playwright', '@playwright/test']) {
    try {
      return (await import(name)).chromium;
    } catch (error) {
      if (error?.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    }
  }
  console.error(`Playwright is not installed. ${INSTALL_HELP}`);
  process.exit(3);
}

async function launchBrowser(chromium, options) {
  try {
    return await chromium.launch(options);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("Executable doesn't exist")) {
      console.error(`Playwright's Chromium is not installed. ${INSTALL_HELP}`);
    } else {
      console.error(`Chromium did not start: ${message}`);
    }
    process.exit(3);
  }
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', short: 'o' },
    screenshot: { type: 'string' },
    scroll: { type: 'string', default: '3' },
    'wait-for': { type: 'string' },
    timeout: { type: 'string', default: '60000' },
    headed: { type: 'boolean', default: false },
    check: { type: 'boolean', default: false },
  },
});

// --check only confirms that Playwright and its Chromium can start, without loading any page
if (values.check) {
  await (await launchBrowser(await loadChromium(), { headless: true })).close();
  process.exit(0);
}

const url = positionals[0];
if (!url) {
  console.error(
    'usage: render-page <url> [--out file.html] [--screenshot file.png] [--scroll 3] [--wait-for <css selector>] [--headed]',
  );
  process.exit(2);
}

const outPath = resolve(process.cwd(), values.out ?? 'page.html');
const scrollTimes = Number(values.scroll);
const timeout = Number(values.timeout);

const browser = await launchBrowser(await loadChromium(), { headless: !values.headed });
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
  });
  const page = await context.newPage();

  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout });
  // some pages never fire "load" (slow trackers, long polling), so treat it and networkidle as
  // best-effort: they give client-rendered apps a chance to fetch their data
  await page.waitForLoadState('load', { timeout: 20_000 }).catch(() => {});
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});

  if (values['wait-for']) {
    await page.waitForSelector(values['wait-for'], { timeout });
  }

  for (let i = 0; i < scrollTimes; i++) {
    await page.evaluate(() => {
      Array.from(document.querySelectorAll('*'))
        .filter((el) => el.scrollHeight > el.clientHeight)
        .forEach((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }));
    });
    await page.waitForTimeout(2_000);
  }

  const html = await page.evaluate(() => document.documentElement.innerHTML);
  await writeFile(outPath, html);

  const screenshotPath = values.screenshot ? resolve(process.cwd(), values.screenshot) : undefined;
  if (screenshotPath) {
    await page.screenshot({ path: screenshotPath, fullPage: true });
  }

  console.log(
    JSON.stringify(
      {
        out: outPath,
        screenshot: screenshotPath,
        status: response?.status(),
        finalUrl: page.url(),
        title: await page.title(),
        bytes: Buffer.byteLength(html),
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(`failed to render ${url}: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
} finally {
  await browser.close();
}
