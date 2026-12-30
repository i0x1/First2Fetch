import { ok as assert, deepStrictEqual as assertEquals } from 'node:assert';

import { parseRemoteioJobs } from './remoteio.ts';

const remoteioSearchUrl = new URL('../__fixtures__/jobBoards/remoteio-search.html', import.meta.url);
const remoteioNoResultsUrl = new URL('../__fixtures__/jobBoards/remoteio-no-results.html', import.meta.url);
const remoteioErrorUrl = new URL('../__fixtures__/jobBoards/remoteio-error.html', import.meta.url);

Deno.test('Remote.io job parsing', async () => {
  const remoteioUrl = new URL('../__fixtures__/jobBoards/remoteio.html', import.meta.url);
  const fileContent = await Deno.readTextFile(remoteioUrl);

  const result = parseRemoteioJobs({
    siteId: 101,
    html: fileContent,
  });

  assert(result.listFound, 'Expected Remote.io list markup to be located');
  assertEquals(result.elementsCount, 50);
  assertEquals(result.jobs.length, 50);

  const [firstJob] = result.jobs;

  assert(firstJob, 'First job should be parsed');
  assertEquals(firstJob.externalId, 'card-job-48c809b2-cb1a-4d45-8d08-3b5d284fd10e');
  assertEquals(
    firstJob.externalUrl,
    'https://remote.io/remote-jobs/customer-service/senior-customer-support-associate-at-laurel-69727',
  );
  assertEquals(firstJob.title, 'Senior Customer Support Associate');
  assertEquals(firstJob.companyName, 'Laurel');
  assertEquals(firstJob.location, 'United States');
  assertEquals(firstJob.jobType, 'remote');
  assertEquals(firstJob.salary, '$85,000 - $95,000 / year');
  assertEquals(firstJob.tags, ['Customer Service', '1d']);
  assert(firstJob.companyLogo, 'Company logo should be parsed');

  const lastJob = result.jobs.at(-1);

  assert(lastJob, 'Last job should be parsed');
  assertEquals(lastJob.externalId, 'card-job-73306a96-a365-4bc6-ae31-b0e80d4a5fa6');
  assertEquals(
    lastJob.externalUrl,
    'https://remote.io/remote-jobs/customer-service/support-engineer-us-east-ic2-at-sourcegraph-69480',
  );
  assertEquals(lastJob.title, 'Support Engineer - US East [IC2]');
  assertEquals(lastJob.companyName, 'Sourcegraph');
  assertEquals(lastJob.location, 'United States');
  assertEquals(lastJob.jobType, 'remote');
  assertEquals(lastJob.salary, '$84,800 / year');
  assertEquals(lastJob.tags, ['Customer Service', '5d']);
  assert(lastJob.companyLogo, 'Company logo should be parsed');
});

Deno.test('Remote.io search page parsing', async () => {
  const fileContent = await Deno.readTextFile(remoteioSearchUrl);

  const result = parseRemoteioJobs({
    siteId: 101,
    html: fileContent,
  });

  assert(result.listFound, 'Expected Remote.io list markup to be located');
  assertEquals(result.elementsCount, 3);
  assertEquals(result.jobs.length, 3);

  const [firstJob, noSalaryJob] = result.jobs;
  assertEquals(firstJob, {
    siteId: 101,
    externalId: 'card-job-a3941c74-557a-4b76-aefc-3fa3eb62d477',
    externalUrl: 'https://remote.io/remote-jobs/marketing/senior-product-marketing-manager-at-trm-labs-4230386',
    title: 'Senior Product Marketing Manager',
    companyName: 'TRM Labs',
    companyLogo: 'https://remote.io/api/storage/logos/trm-labs-1772211736036-webp.webp',
    jobType: 'remote',
    location: 'United States',
    salary: '$175,000 - $208,000 / year',
    tags: ['Marketing', '8h'],
    labels: [],
  });

  assertEquals(noSalaryJob.companyName, 'Torq');
  assertEquals(noSalaryJob.salary, undefined);
});

Deno.test('Remote.io no results page', async () => {
  const fileContent = await Deno.readTextFile(remoteioNoResultsUrl);

  const result = parseRemoteioJobs({
    siteId: 101,
    html: fileContent,
  });

  assert(result.listFound, 'Expected an empty Remote.io result page to count as a valid list');
  assertEquals(result.elementsCount, 0);
  assertEquals(result.jobs.length, 0);
});

Deno.test('Remote.io error page counts as a parse failure', async () => {
  const fileContent = await Deno.readTextFile(remoteioErrorUrl);

  const result = parseRemoteioJobs({
    siteId: 101,
    html: fileContent,
  });

  assertEquals(result.listFound, false);
  assertEquals(result.jobs.length, 0);
});
