import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
const json=p=>JSON.parse(read(p));
test('all active editions expose their stories, actions and evidence without score noise',async()=>{
 const {edition}=await import('../site/edition.mjs');
 for(const row of json('issues/manifest.json').issues){
  const issue=json(`artifacts/${row.issue_id}.v${row.revision}.json`), html=edition(issue);
  assert.match(html,/60-second briefing/); assert.ok(html.indexOf('Bring to work')<html.indexOf('<article'));
  for(const d of issue.developments) assert.ok(html.includes(`id="story-${d.id}"`));
  for(const c of issue.citations) assert.ok(html.includes(c.url.replaceAll('&','&amp;')));
  assert.doesNotMatch(html,/Score:|Confidence:/);
  issue.developments[0].title='<script>bad()</script>';issue.citations[0].url='javascript:bad()';
  assert.doesNotMatch(edition(issue),/<script>bad|javascript:bad/);
 }
});
