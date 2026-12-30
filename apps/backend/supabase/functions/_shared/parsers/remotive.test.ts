import { parseRemotiveJobs } from './remotive.ts';

const remotiveUrl = new URL('../__fixtures__/jobBoards/remotive.html', import.meta.url);
const remotiveNoResultsUrl = new URL('../__fixtures__/jobBoards/remotive-no-results.html', import.meta.url);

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

Deno.test('Remotive job parsing', async () => {
  const fileContent = await Deno.readTextFile(remotiveUrl);

  const result = parseRemotiveJobs({
    siteId: 11,
    html: fileContent,
  });

  assert(result.listFound, 'Expected Remotive list markup to be located');
  // 4 jobs, without the promo tile and the paywalled job
  assertEquals(result.elementsCount, 4);
  assertEquals(result.jobs.length, 4);

  const [firstJob, noLogoJob, noSalaryJob, manyLocationsJob] = result.jobs;
  assertEquals(firstJob, {
    siteId: 11,
    externalId: 'tech-lead-full-stack-rails-engineer-2069746',
    externalUrl: 'https://remotive.com/remote-jobs/software-development/tech-lead-full-stack-rails-engineer-2069746',
    title: 'Tech Lead Full-Stack Rails Engineer',
    companyName: 'Mitre Media',
    companyLogo: 'https://remotive.com/job_board/job/logo/2467717',
    jobType: 'remote',
    location: 'USA, Canada, USA timezones',
    salary: '$170k - $200k',
    labels: [],
    tags: [],
  });

  assertEquals(noLogoJob.companyName, 'Fluence International, Inc.');
  assertEquals(noLogoJob.companyLogo, undefined);

  assertEquals(noSalaryJob.salary, undefined);
  assertEquals(noSalaryJob.location, 'Philippines');

  assertEquals(manyLocationsJob.location, 'USA, Canada, Bermuda');
});

Deno.test('Remotive no results page', async () => {
  const fileContent = await Deno.readTextFile(remotiveNoResultsUrl);

  const result = parseRemotiveJobs({
    siteId: 11,
    html: fileContent,
  });

  assert(result.listFound, 'Expected an empty Remotive result page to count as a valid list');
  assertEquals(result.elementsCount, 0);
  assertEquals(result.jobs.length, 0);
});

Deno.test('Remotive counts unknown list items as a parse failure', async () => {
  const fileContent = await Deno.readTextFile(remotiveUrl);

  const result = parseRemotiveJobs({ siteId: 11, html: fileContent.replaceAll('job-tile', 'renamed-tile') });

  assertEquals(result.listFound, false);
});
