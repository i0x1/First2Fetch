import { ok as assert, deepStrictEqual as assertEquals } from 'node:assert';

import { parseHiringCafeJobs } from './hiringCafe.ts';

const hiringCafeUrl = new URL('../__fixtures__/jobBoards/hiringcafe.html', import.meta.url);
const hiringCafeNoResultsUrl = new URL('../__fixtures__/jobBoards/hiringcafe-no-results.html', import.meta.url);

Deno.test('Hiring Cafe job parsing', async () => {
  const fileContent = await Deno.readTextFile(hiringCafeUrl);

  const result = parseHiringCafeJobs({
    siteId: 102,
    html: fileContent,
  });

  assert(result.listFound, 'Expected Hiring Cafe list markup to be located');
  assertEquals(result.elementsCount, 10);
  assertEquals(result.jobs.length, 10);

  const [firstJob] = result.jobs;

  assert(firstJob, 'First job should be parsed');
  assertEquals(firstJob.siteId, 102);
  assertEquals(firstJob.externalId, 'uqwr7pqvbx1llubw');
  assertEquals(firstJob.externalUrl, 'https://hiring.cafe/job/uqwr7pqvbx1llubw');
  assertEquals(firstJob.title, 'Drive Systems Sales Specialist');
  assertEquals(firstJob.companyName, 'Schneider Electric');
  assertEquals(firstJob.location, 'Milan or Stezzano or Turin');
  assertEquals(firstJob.jobType, 'onsite');
  assertEquals(firstJob.tags, ['Full Time']);
  assert(firstJob.companyLogo, 'Company logo should be parsed');
});

Deno.test('Hiring Cafe no results page', async () => {
  const fileContent = await Deno.readTextFile(hiringCafeNoResultsUrl);

  const result = parseHiringCafeJobs({
    siteId: 102,
    html: fileContent,
  });

  assert(result.listFound, 'Expected an empty Hiring Cafe result page to count as a valid list');
  assertEquals(result.elementsCount, 0);
  assertEquals(result.jobs.length, 0);
});

Deno.test('Hiring Cafe ignores the empty state text inside scripts', () => {
  const result = parseHiringCafeJobs({
    siteId: 102,
    html: `<script>const text = "You're all caught up!";</script><p>Something went wrong</p>`,
  });

  assertEquals(result.listFound, false);
});
