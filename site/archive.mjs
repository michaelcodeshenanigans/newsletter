import { esc, cover, companies, topics } from './shared.mjs';

const recentIssues = 8;
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const list = (value) => Array.isArray(value) ? value : [];
const text = (value) => typeof value === 'string' ? value : '';
const labels = (values) => [...new Set(list(values).map((value) => text(value).trim()).filter(Boolean))];
const strings = (value) => typeof value === 'string' ? [value] : value && typeof value === 'object'
  ? Object.values(value).flatMap(strings) : [];
const dateLabel = (id) => dateFormat.format(new Date(`${id}T00:00:00Z`));
const editionUrl = (id) => `issues/${id}.html`;

function currentIssues(issues) {
  const editions = new Map();
  for (const issue of list(issues)) {
    const id = text(issue?.issue_id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(id)) continue;
    const date = new Date(`${id}T00:00:00Z`);
    if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== id) continue;
    const previous = editions.get(id);
    if (!previous || (issue.revision ?? 0) > (previous.revision ?? 0)) editions.set(id, issue);
  }
  return [...editions.values()].sort((a, b) => b.issue_id.localeCompare(a.issue_id));
}

function indexIssue(issue) {
  const sources = new Map(list(issue.citations).filter(Boolean).map((source) => [source.id, source]));
  const ids = new Set();
  const stories = list(issue.developments).filter((story) => {
    if (!text(story?.id).trim() || ids.has(story.id)) return false;
    ids.add(story.id);
    return true;
  }).map((story) => {
    const orgs = labels(companies(story, issue));
    const tags = labels(topics(story));
    const citations = list(story.citation_ids).map((id) => sources.get(id)).filter(Boolean);
    const search = [...strings(story), ...orgs, ...tags, ...strings(citations), issue.issue_id].join(' ').replace(/\s+/gu, ' ');
    return { story, orgs, tags, search };
  });
  return { issue, stories };
}

function options(values) {
  return labels(values).sort((a, b) => a.localeCompare(b, 'en')).map((value) =>
    `<option value="${esc(value)}">${esc(value)}</option>`).join('');
}

function article(id, { story, orgs, tags, search }) {
  const anchor = `story-${story.id}`;
  const key = `${id}#${anchor}`;
  const url = `${editionUrl(id)}#${encodeURIComponent(anchor)}`;
  const title = text(story.title) || 'Untitled article';
  const summary = text(story.what_changed);
  const metadata = [...new Set([...orgs, ...tags])];
  return `<li class="ao-story" data-story="${esc(key)}" data-search="${esc(search)}" data-companies="${esc(JSON.stringify(orgs))}" data-topics="${esc(JSON.stringify(tags))}">
    <div><time class="ao-story-date ao-kicker" datetime="${id}">${dateLabel(id)}</time>
      <h3><a href="${esc(url)}">${esc(title)}</a></h3>
      ${summary ? `<p>${esc(summary)}</p>` : ''}
      ${metadata.length ? `<p class="ao-tags">${metadata.map((label) => `<span>${esc(label)}</span>`).join('')}</p>` : ''}
    </div>
    <button class="ao-save" type="button" data-save="${esc(key)}" aria-label="Save: ${esc(title)}" aria-pressed="false" hidden>
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4z"/></svg>
    </button>
  </li>`;
}

function edition({ issue, stories }, featured = false) {
  const id = issue.issue_id;
  const url = editionUrl(id);
  const title = /^Weekly AI & Agentic Systems/i.test(issue.title) && issue.developments?.length
    ? issue.developments[0].title : text(issue.title) || `Issue for ${dateLabel(id)}`;
  return `<section class="ao-issue${featured ? ' ao-featured' : ''}" data-archive-issue aria-labelledby="ao-issue-${id}">
    <div class="ao-issue-header">
      <div class="ao-cover" aria-hidden="true">${cover(issue)}</div>
      <div class="ao-edition-copy">
        <p class="ao-kicker">${featured ? 'Latest issue <span aria-hidden="true"> / </span>' : ''}<time datetime="${id}">${dateLabel(id)}</time></p>
        <h2 id="ao-issue-${id}"><a href="${url}">${esc(title)}</a></h2>
        ${issue.summary ? `<p class="ao-summary">${esc(text(issue.summary))}</p>` : ''}
        <a class="ao-edition-link" href="${url}">Read issue <span aria-hidden="true">↗</span></a>
      </div>
    </div>
    ${stories.length ? `<ul class="ao-stories">${stories.map((story) => article(id, story)).join('')}</ul>` : ''}
  </section>`;
}

function trends(editions) {
  const counts = new Map();
  for (const { stories } of editions.slice(0, recentIssues)) {
    for (const { tags } of stories) for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const repeated = [...counts].filter(([, count]) => count > 1)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'en')).slice(0, 8);
  if (!repeated.length) return '';
  const windowSize = Math.min(editions.length, recentIssues);
  return `<section class="ao-trends" aria-labelledby="ao-trends-title">
    <div><h2 id="ao-trends-title">Recurring topics</h2><p>Most covered across the last ${windowSize} issues.</p></div>
    <ul>${repeated.map(([tag, count]) => `<li><button type="button" data-trend="${esc(tag)}" aria-pressed="false" disabled>${esc(tag)} <span>${count} stories</span></button></li>`).join('')}</ul>
  </section>`;
}

export function archive(issues) {
  const editions = currentIssues(issues).map(indexIssue);
  const [latest, ...earlier] = editions;
  const stories = editions.flatMap(({ stories }) => stories);
  return `<div id="archive" class="ao-archive" data-archive>
    <header class="ao-intro">
      <p class="ao-kicker"><span aria-hidden="true"></span> The archive</p>
      <h1>AI &amp; Ops Weekly</h1>
      <p>What changed in AI, and what it means for the people who build and run it.</p>
    </header>
    ${stories.length ? `<div class="ao-controls" data-archive-controls role="search" aria-label="Search the archive" hidden>
      <label class="ao-query">Search articles<input data-archive-query type="search" placeholder="Try model routing or observability" autocomplete="off"></label>
      <label>Company<select data-archive-company><option value="">All companies</option>${options(stories.flatMap(({ orgs }) => orgs))}</select></label>
      <label>Topic<select data-archive-topic><option value="">All topics</option>${options(stories.flatMap(({ tags }) => tags))}</select></label>
      <button type="button" data-archive-saved aria-pressed="false">Saved articles</button>
    </div>
    <div class="ao-feedback"><p data-archive-count role="status" aria-atomic="true" hidden></p><button type="button" data-archive-clear hidden>Clear filters</button></div>
    <p class="ao-notice" data-archive-notice role="status" hidden></p>
    <p class="ao-empty" data-archive-empty hidden></p>` : ''}
    ${latest ? edition(latest, true) : '<p class="ao-empty">No issues have been published yet.</p>'}
    ${trends(editions)}
    ${earlier.length ? `<div class="ao-past"><h2 class="ao-past-title">Past issues</h2>${earlier.map((item) => edition(item)).join('')}</div>` : ''}
  </div>`;
}
