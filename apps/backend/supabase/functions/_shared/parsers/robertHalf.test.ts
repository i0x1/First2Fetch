import { parseRobertHalfJobs } from './robertHalf.ts';

const robertHalfUrl = new URL('../__fixtures__/jobBoards/roberthalf.html', import.meta.url);
const robertHalfNoResultsUrl = new URL('../__fixtures__/jobBoards/roberthalf-no-results.html', import.meta.url);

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

Deno.test('Robert Half job parsing', async () => {
  const fileContent = await Deno.readTextFile(robertHalfUrl);

  const result = parseRobertHalfJobs({
    siteId: 14,
    html: fileContent,
  });

  assert(result.listFound, 'Expected Robert Half list markup to be located');
  assertEquals(result.elementsCount, 18);
  assertEquals(result.jobs.length, 18);

  const [firstJob, secondJob] = result.jobs;

  assert(firstJob, 'First job should be parsed');
  assertEquals(firstJob.siteId, 14);
  assertEquals(firstJob.externalId, '00900-0013545843-usen');
  assertEquals(
    firstJob.externalUrl,
    'https://www.roberthalf.com/us/en/job/atlanta-ga/project-manager/00900-0013545843-usen',
  );
  assertEquals(firstJob.title, 'Project Manager');
  assertEquals(firstJob.companyName, 'N/A');
  assertEquals(firstJob.location, 'Atlanta, GA');
  assertEquals(firstJob.jobType, 'onsite');
  assertEquals(firstJob.salary, undefined, 'Zero salary ranges should be ignored');
  assertEquals(firstJob.tags, ['Temporary / Contract']);
  assert(firstJob.description?.startsWith('We are looking for a Project Manager'));
  assert(!firstJob.description?.includes('<br>'), 'Description should be converted to markdown');

  assert(secondJob, 'Second job should be parsed');
  assertEquals(secondJob.salary, 'USD 28.5 - 33 Hourly');

  const yearlyJob = result.jobs.find((job) => job.externalId === '04080-0013539775-usen');
  assertEquals(yearlyJob?.salary, 'USD 70k - 80k Yearly');
  assertEquals(yearlyJob?.tags, ['Permanent / Full Time']);

  const remoteJob = result.jobs.find((job) => job.externalId === '04010-0013552292-usen');
  assertEquals(remoteJob?.jobType, 'remote');
});

Deno.test('Robert Half no results page', async () => {
  const fileContent = await Deno.readTextFile(robertHalfNoResultsUrl);

  const result = parseRobertHalfJobs({
    siteId: 14,
    html: fileContent,
  });

  assert(result.listFound, 'Expected an empty Robert Half result page to count as a valid list');
  assertEquals(result.elementsCount, 0);
  assertEquals(result.jobs.length, 0);
});
