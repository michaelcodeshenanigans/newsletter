import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { runInNewContext } from 'node:vm';

// The sibling site work can land independently; isolate its four helper contracts.
const renderer = new URL('../site/archive.mjs', import.meta.url);
const shared = new URL('./shared.mjs', renderer);
const fixtureHelpers = `
  export const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  export const cover = (issue) => '<svg data-cover="' + esc(issue.issue_id) + '"></svg>';
  export const companies = (story, issue) => story.company ? [story.company] : (issue.companies ?? []);
  export const topics = (story) => story.topics ?? [];
`;
register(`data:text/javascript,${encodeURIComponent(`
  export function resolve(specifier, context, next) {
    if (specifier === './shared.mjs' && context.parentURL === ${JSON.stringify(renderer.href)}) {
      return {url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(fixtureHelpers)}#${shared.href}`)}, shortCircuit: true};
    }
    return next(specifier, context);
  }
`)}`, import.meta.url);

const story = (id, fields = {}) => ({
  id, title: `Article ${id}`, what_changed: 'An editorial summary.',
  company: 'OpenAI', topics: ['Agent safety'], ...fields,
});
const issue = (issue_id, revision, developments, fields = {}) => ({
  issue_id, revision, developments, title: `Edition ${issue_id} v${revision}`,
  summary: 'The week in AI & ops.', ...fields,
});

test('SSR renders the newest current revision first, with dated links, covers and safe text', async () => {
  const { archive } = await import(renderer);
  const input = [
    issue('2026-12-19', 1, [story('obsolete')]),
    issue('2026-12-12', 1, [story('older')]),
    issue('2026-12-19', 2, [story('one', { title: '<script>alert("x")</script>' })]),
  ];
  const html = archive(input);
  assert.match(html, /Latest issue/);
  assert.ok(html.indexOf('Edition 2026-12-19 v2') < html.indexOf('Edition 2026-12-12 v1'));
  assert.deepEqual(input.map(({ revision }) => revision), [1, 1, 2]);
  assert.doesNotMatch(html, /obsolete|Edition 2026-12-19 v1|<script>|<main\b/);
  assert.match(html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;/);
  assert.match(html, /href="issues\/2026-12-19\.html#story-one"/);
  assert.match(html, /data-story="2026-12-19#story-one"/);
  assert.equal((html.match(/data-cover=/g) ?? []).length, 2);
  assert.match(html, /datetime="2026-12-12"/);
  assert.match(archive([]), /No issues have been published yet/);
});

test('SSR indexes article prose, source titles and facets; recurring counts use distinct recent stories', async () => {
  const { archive } = await import(renderer);
  const issues = Array.from({ length: 10 }, (_, i) => issue(`2026-12-${String(19 - i).padStart(2, '0')}`, 1, [
    story(`item-${i}`, {
      company: undefined, topics: ['Agent safety', 'Agent safety', ...(i === 0 ? ['One-off'] : [])],
      recommended_action: 'Measure résumé latency', citation_ids: ['src'],
    }),
  ], { companies: ['AWS'], citations: [{ id: 'src', title: 'Source evidence' }] }));
  const html = archive(issues);
  assert.match(html, /data-search="[^"]*Measure résumé latency[^"]*Source evidence/i);
  assert.match(html, /<option value="AWS">AWS<\/option>/);
  assert.match(html, /<option value="One-off">One-off<\/option>/);
  assert.match(html, /data-trend="Agent safety"[^>]*>Agent safety <span>8 stories<\/span>/);
  assert.doesNotMatch(html, /data-trend="One-off"/);
});

test('SSR renders the checked-in raw artifacts without duplicate revisions or story keys', async () => {
  const { archive } = await import(renderer);
  const artifacts = new URL('../artifacts/', import.meta.url);
  const files = (await readdir(artifacts)).filter((name) => /\.v\d+\.json$/.test(name));
  const issues = await Promise.all(files.map(async (name) => JSON.parse(await readFile(new URL(name, artifacts), 'utf8'))));
  const html = archive(issues);
  const days = [...new Set(issues.map(({ issue_id }) => issue_id))].sort().reverse();
  const keys = [...html.matchAll(/data-story="([^"]+)"/g)].map(([, key]) => key);
  assert.ok(keys.length > days.length);
  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual([...html.matchAll(/<h2 id="ao-issue-([\d-]+)"/g)].map(([, day]) => day), days);
});

test('built archive story links resolve to anchors in the rendered editions', async () => {
  const { build } = await import('../site/build.mjs');
  const files = build((path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
  assert.match(files['index.html'], /id="archive"/);
  const links = [...files['index.html'].matchAll(/href="(issues\/[^"#]+)#(story-[^"]+)"/g)];
  assert.ok(links.length);
  for (const [, path, id] of links) {
    assert.ok(files[path]?.includes(`id="${decodeURIComponent(id)}"`), `${path}#${id}`);
  }
});

function client({ stored = '[]', failRead = false, failWrite = false } = {}) {
  const values = { query: { value: '' }, company: { value: '' }, topic: { value: '' }, saved: {}, clear: {}, empty: {}, count: {}, notice: {} };
  const element = (props = {}) => Object.assign({ hidden: false, textContent: '', attrs: {}, focus() {}, setAttribute(k, v) { this.attrs[k] = v; } }, props);
  for (const [k, v] of Object.entries(values)) values[k] = element(v);
  const controls = element({ hidden: true });
  const issues = [element(), element()];
  const buttons = [element(), element()];
  const cards = [
    { story: '2026-12-19#story-one', search: 'Measure résumé latency', companies: '["AWS"]', topics: '["Agent safety"]' },
    { story: '2026-12-12#story-two', search: 'Deploy latency alerts', companies: '["OpenAI"]', topics: '["Observability"]' },
  ].map((dataset, i) => element({ dataset, querySelector: () => buttons[i], closest: () => issues[i] }));
  const events = {};
  const root = element({
    classList: { toggle() {} },
    querySelector(selector) { return selector === '[data-archive-controls]' ? controls : values[selector.slice(14, -1)]; },
    querySelectorAll(selector) { return { '[data-story]': cards, '[data-archive-issue]': issues, '[data-trend]': [] }[selector] ?? []; },
    addEventListener(type, listener) { events[type] = listener; },
  });
  const click = (selector, dataset = {}) => events.click({ target: { closest: () => ({ closest: (candidate) => candidate === selector ? { dataset } : null }) } });
  return { values, controls, issues, cards, buttons, click, events, document: { readyState: 'complete', querySelector: () => root },
    window: { addEventListener() {}, get localStorage() {
      if (failRead) throw new Error('Blocked');
      return { getItem(key) { assert.equal(key, 'aiops-saved'); return stored; }, setItem(key, value) { assert.equal(key, 'aiops-saved'); if (failWrite) throw new Error('Quota'); stored = value; } };
    } },
    stored: () => JSON.parse(stored),
  };
}

const runClient = async (fixture) => runInNewContext(await readFile(new URL('../site/archive.js', import.meta.url), 'utf8'), fixture);

test('client combines full-text and facet search, opens a trend, clears and manages saved articles', async () => {
  const ui = client({ stored: '["2026-12-12#story-two"]' });
  await runClient(ui);
  assert.equal(ui.controls.hidden, false);
  assert.equal(ui.buttons[1].attrs['aria-pressed'], 'true');
  ui.values.query.value = 'LATENCY resume';
  ui.events.input({ target: ui.values.query });
  assert.deepEqual(ui.cards.map(({ hidden }) => hidden), [false, true]);
  ui.values.company.value = 'OpenAI';
  ui.events.change({ target: ui.values.company });
  assert.equal(ui.values.empty.hidden, false);
  ui.click('[data-archive-clear]');
  assert.deepEqual(ui.issues.map(({ hidden }) => hidden), [false, false]);
  ui.click('[data-trend]', { trend: 'Agent safety' });
  assert.deepEqual(ui.cards.map(({ hidden }) => hidden), [false, true]);
  ui.click('[data-archive-clear]');
  ui.click('[data-archive-saved]');
  assert.deepEqual(ui.cards.map(({ hidden }) => hidden), [true, false]);
  ui.click('[data-save]', { save: '2026-12-12#story-two' });
  assert.deepEqual(ui.stored(), []);
  assert.match(ui.values.empty.textContent, /No saved articles/);
});

test('client handles malformed or blocked storage and keeps unsynced bookmarks for the page', async () => {
  for (const settings of [{ stored: '{broken' }, { failRead: true }, { failWrite: true }]) {
    const ui = client(settings);
    await runClient(ui);
    ui.click('[data-save]', { save: '2026-12-19#story-one' });
    ui.click('[data-archive-saved]');
    assert.deepEqual(ui.cards.map(({ hidden }) => hidden), [false, true]);
    if (settings.failRead || settings.failWrite) assert.match(ui.values.notice.textContent, /this page/i);
  }
});
