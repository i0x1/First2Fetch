import { parseGlassDoorJobs } from './glassdoor.ts';

const glassdoorUrl = new URL('../__fixtures__/jobBoards/glassdoor.html', import.meta.url);
const glassdoorNoResultsUrl = new URL('../__fixtures__/jobBoards/glassdoor-no-results.html', import.meta.url);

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

// Card markup taken from a real page dump after Glassdoor changed its hashed class names.
const CARD = `
  <li class="JobsList_jobListItem__wjTHv" data-jobid="1010305417592" data-test="jobListing">
    <div class="JobCard_jobCardWrapper___NFY7">
      <div class="jobCard JobCard_jobCardContent__Bbij_">
        <div class="EmployerProfile_profileContainer__FbmWc" id="job-employer-1010305417592">
          <div class="avatar_AvatarContainer__Bosk5"><img src="https://media.glassdoor.com/logo.png" alt="ATA Services Logo" /></div>
          <div class="EmployerProfile_employerNameContainer__Wt7K9">
            <span class="EmployerProfile_compactEmployerName__hAn5f">ATA Services</span>
            <span class="rating-single-star_RatingText__iRO_0">3.5</span>
          </div>
        </div>
        <a data-test="job-title" href="https://www.glassdoor.com/job-listing/data-analyst.htm?jl=1010305417592" id="job-title-1010305417592">Data Analyst</a>
        <div id="job-location-1010305417592">Kaneohe, HI</div>
      </div>
    </div>
  </li>`;

Deno.test('parseGlassDoorJobs parses cards regardless of hashed class suffixes', () => {
  const result = parseGlassDoorJobs({
    siteId: 1,
    html: `<ul class="JobsList_jobsList__lqjTr">${CARD}</ul>`,
  });

  const job = result.jobs[0];
  if (result.elementsCount !== 1 || !job) {
    throw new Error(`Glassdoor card was dropped: ${JSON.stringify(result)}`);
  }
  if (job.externalId !== '1010305417592' || job.title !== 'Data Analyst' || job.companyName !== 'ATA Services') {
    throw new Error(`Unexpected Glassdoor job: ${JSON.stringify(job)}`);
  }
  if (job.companyLogo !== 'https://media.glassdoor.com/logo.png' || job.location !== 'Kaneohe, HI') {
    throw new Error(`Unexpected Glassdoor metadata: ${JSON.stringify(job)}`);
  }
});

Deno.test('Glassdoor job parsing', async () => {
  const fileContent = await Deno.readTextFile(glassdoorUrl);

  const result = parseGlassDoorJobs({
    siteId: 103,
    html: fileContent,
  });

  assert(result.listFound, 'Expected Glassdoor list markup to be located');
  assertEquals(result.elementsCount, 30);
  assertEquals(result.jobs.length, 30);

  const [firstJob] = result.jobs;

  assert(firstJob, 'First job should be parsed');
  assertEquals(firstJob.siteId, 103);
  assertEquals(firstJob.externalId, '1010276946236');
  assertEquals(
    firstJob.externalUrl,
    'https://www.glassdoor.com/job-listing/developer-world-wide-technology-JV_KO0,9_KE10,31.htm?jl=1010276946236',
  );
  assertEquals(firstJob.title, 'Developer');
  assertEquals(firstJob.companyName, 'World Wide Technology');
  assertEquals(firstJob.location, 'Remote');
  assertEquals(firstJob.salary, '$82K - $123K');
  assert(firstJob.companyLogo, 'Company logo should be parsed');

  // employers without a logo and without a salary are still parsed
  const noLogoJob = result.jobs.find((job) => job.externalId === '1010116036144');
  assert(noLogoJob, 'Job without a company logo should be parsed');
  assertEquals(noLogoJob.title, 'Senior Back-End Developer - PHP');
  assertEquals(noLogoJob.companyName, 'AppMySite');
  assertEquals(noLogoJob.companyLogo, undefined);
  assertEquals(noLogoJob.salary, undefined);

  // glassdoor estimated and hourly salaries
  const estimatedSalaryJob = result.jobs.find((job) => job.externalId === '1009871062528');
  assert(estimatedSalaryJob, 'Job with an estimated salary should be parsed');
  assertEquals(estimatedSalaryJob.salary, '$111K - $173K');

  const hourlySalaryJob = result.jobs.find((job) => job.externalId === '1010315067790');
  assert(hourlySalaryJob, 'Job with an hourly salary should be parsed');
  assertEquals(hourlySalaryJob.salary, '$45.00 - $65.00 Per Hour');

  const lastJob = result.jobs.at(-1);

  assert(lastJob, 'Last job should be parsed');
  assertEquals(lastJob.externalId, '1010264373641');
  assertEquals(lastJob.title, 'Senior Full Stack Developer');
  assertEquals(lastJob.companyName, 'Foundation Finance');
  assertEquals(lastJob.location, 'Rothschild, WI');
  assertEquals(lastJob.salary, '$100K - $125K');
  assert(lastJob.companyLogo, 'Company logo should be parsed');
});

Deno.test('Glassdoor job parsing ignores similar jobs when there are no results', async () => {
  const fileContent = await Deno.readTextFile(glassdoorNoResultsUrl);

  const result = parseGlassDoorJobs({
    siteId: 103,
    html: fileContent,
  });

  assert(result.listFound, 'Expected Glassdoor no results markup to be recognised');
  assertEquals(result.elementsCount, 0);
  assertEquals(result.jobs.length, 0);
});
