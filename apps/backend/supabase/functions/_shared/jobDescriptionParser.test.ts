import { SiteProvider } from '@first2apply/core';
import { parseJobDescriptionUpdates } from './jobDescriptionParser.ts';

Deno.test('Indeed falls back to visible description when embedded data is not JSON', async () => {
  const result = await parseJobDescriptionUpdates({
    site: { provider: SiteProvider.indeed } as never,
    job: {} as never,
    user: {} as never,
    logger: {} as never,
    supabaseAdminClient: {} as never,
    html: `<script>window._initialData = {bad: 'javascript object'};</script>
      <div id="jobDescriptionText"><p>Visible job description</p></div>`,
  });

  if (!result.description?.includes('Visible job description')) {
    throw new Error(`Expected visible description, got ${result.description}`);
  }
});

Deno.test('Indeed reads the description from current view-job page data', async () => {
  const result = await parseJobDescriptionUpdates({
    site: { provider: SiteProvider.indeed } as never,
    job: {} as never,
    user: {} as never,
    logger: {} as never,
    supabaseAdminClient: {} as never,
    html: `<script>window._rootProps = {"preloadedVJData":{"sanitizedJobDescription":"\\u003Cdiv>\\u003Cp>Current Indeed description\\u003C\\u002Fp>\\u003C\\u002Fdiv>"}};
      window._initialData = {viewJobClientSideModel: window._rootProps.preloadedVJData};</script>`,
  });

  if (result.description !== 'Current Indeed description') {
    throw new Error(`Expected the embedded description, got ${result.description}`);
  }
});

function parseIndeed(html: string) {
  return parseJobDescriptionUpdates({
    site: { provider: SiteProvider.indeed } as never,
    job: {} as never,
    user: {} as never,
    logger: {} as never,
    supabaseAdminClient: {} as never,
    html,
  });
}

const initialData = JSON.stringify({
  hostQueryExecutionResult: { data: { jobData: { results: [{ job: { description: { text: 'Script text' } } }] } } },
});

for (const [name, html] of [
  [
    'skips a JS object literal script',
    `<script>window._initialData={a: window.b};</script><script>window._initialData=${initialData};</script>`,
  ],
  ['accepts spaces in the assignment', `<script>\n  window._initialData = ${initialData};\n</script>`],
  ['accepts statements after the assignment', `<script>window._initialData=${initialData};\nwindow.a = {};</script>`],
]) {
  Deno.test(`Indeed ${name}`, async () => {
    const { description } = await parseIndeed(html);
    if (description !== 'Script text') throw new Error(`Expected the script description, got ${description}`);
  });
}

Deno.test('Indeed reads the simple job description markup', async () => {
  const { description } = await parseIndeed(
    '<div class="simple-job-description-html"><p>Selector text</p></div>',
  );
  if (description !== 'Selector text') throw new Error(`Expected the selector text, got ${description}`);
});

Deno.test('Indeed does not save an error message as the description', async () => {
  const { description } = await parseIndeed('<p class="error-description">This job has expired</p>');
  if (description) throw new Error(`Expected no description, got ${description}`);
});
