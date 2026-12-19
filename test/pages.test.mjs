import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
test('standalone Pages tree includes every current edition, RSS and manifest',async()=>{
 const {build}=await import('../site/build.mjs');
 const pages=build(p=>read(p,'utf8'));
 assert.match(pages['index.html'],/AI &amp; Ops Weekly/);
 assert.match(pages['feed.xml'],/<rss/);
 assert.doesNotMatch(pages['index.html'],/<h2[^>]*><a[^>]*>Weekly AI &amp; Agentic Systems Digest/);
 assert.ok(pages['issues/2026-12-19.html'].includes('>AWS &amp; Cloud</h2>'));
 for(const row of JSON.parse(pages['issues/manifest.json']).issues){
  const html=pages[`issues/${row.issue_id}.html`];
  assert.match(html,/progress/);assert.match(html,/data-save/);assert.doesNotMatch(html,/Invalid Date|>undefined</);
  assert.ok(pages[row.path]);assert.ok(pages[`artifacts/${row.issue_id}.v${row.revision}.json`]);
 }
});
