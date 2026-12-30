import { parseWeWorkRemotelyJobs } from './weworkremotely.ts';

const weWorkRemotelyUrl = new URL('../__fixtures__/jobBoards/weworkremotely.html', import.meta.url);
const weWorkRemotelyNoResultsUrl = new URL('../__fixtures__/jobBoards/weworkremotely-no-results.html', import.meta.url);

function assert(condition: unknown, message = 'Assertion failed'): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEquals(actual: unknown, expected: unknown, message?: string) {
  const canonical = (value: unknown) =>
    JSON.stringify(value, (_key, v) =>
      v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v,
    );
  if (canonical(actual) !== canonical(expected)) {
    throw new Error(message ?? `Expected ${canonical(expected)}, got ${canonical(actual)}`);
  }
}

Deno.test('We Work Remotely job parsing', async () => {
  const fileContent = await Deno.readTextFile(weWorkRemotelyUrl);

  const result = parseWeWorkRemotelyJobs({
    siteId: 5,
    html: fileContent,
  });

  assert(result.listFound, 'Expected We Work Remotely list markup to be located');
  // 4 job cards (2 with the same url) and no sponsored ad
  assertEquals(result.elementsCount, 4);
  assertEquals(result.jobs.length, 3);
  assert(
    result.jobs.every((job) => job.externalUrl.startsWith('https://weworkremotely.com/remote-jobs/')),
    'Sponsored ads should not be parsed as jobs',
  );

  const [firstJob] = result.jobs;
  assertEquals(firstJob.siteId, 5);
  assertEquals(firstJob.externalId, 'aecom-ict-designer-remote-us');
  assertEquals(firstJob.externalUrl, 'https://weworkremotely.com/remote-jobs/aecom-ict-designer-remote-us');
  assertEquals(firstJob.title, 'ICT Designer, Remote (US)');
  assertEquals(firstJob.companyName, 'AECOM');
  assertEquals(firstJob.jobType, 'remote');
  assertEquals(firstJob.location, 'HQ: Arlington, VA, United States');
  assertEquals(firstJob.tags, ['Full-Time', '$75,000 - $99,999 USD', 'USA Only']);
  assertEquals(
    firstJob.companyLogo,
    'https://we-work-remotely.imgix.net/logos/0171/7476/logo.gif?ixlib=rails-4.0.0&w=50&h=50&dpr=2&fit=fill&auto=compress',
  );
});

Deno.test('We Work Remotely no results page', async () => {
  const fileContent = await Deno.readTextFile(weWorkRemotelyNoResultsUrl);

  const result = parseWeWorkRemotelyJobs({
    siteId: 5,
    html: fileContent,
  });

  assert(result.listFound, 'Expected an empty We Work Remotely result page to count as a valid list');
  assertEquals(result.elementsCount, 0);
  assertEquals(result.jobs.length, 0);
});

Deno.test('We Work Remotely counts unknown list items as a parse failure', async () => {
  const fileContent = await Deno.readTextFile(weWorkRemotelyUrl);

  const result = parseWeWorkRemotelyJobs({
    siteId: 5,
    html: fileContent.replaceAll('new-listing-container', 'renamed-container'),
  });

  assertEquals(result.listFound, false);
});
