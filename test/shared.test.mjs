import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { companies, cover, esc, logo, topics } from '../site/shared.mjs';

const latest = JSON.parse(readFileSync(new URL('../artifacts/2026-12-19.v1.json', import.meta.url), 'utf8'));

const motifTitles = {
  approval: 'Policy interrupts tool calls for human approval',
  voice: 'OpenAI ships a real-time voice model',
  infra: 'AgentCore Runtime adds managed container deployment',
  routing: 'AgentCore Gateway adds model routing and fallback',
  models: 'Claude Sonnet 5.5 reaches general availability',
};

const motifIssue = (title) => ({
  issue_id: '2026-12-19',
  title: 'Weekly AI & Agentic Systems Digest',
  developments: [{ title }, { title: motifTitles.voice }],
});

test('esc makes text safe in HTML and quoted attributes', () => {
  assert.equal(esc(`<&>"'`), '&lt;&amp;&gt;&quot;&#39;');
  assert.equal(esc('plain — עברית'), 'plain — עברית');
  assert.equal(esc(0), '0');
  assert.equal(esc(null), '');
});

test('companies combines story entities and linked publishers only', () => {
  const development = {
    title: 'OpenAI brings GPT to Amazon Bedrock',
    what_changed: 'GPT is now available through AWS.',
    citation_ids: ['src-01', 'src-02', 'src-03'],
  };
  const issue = { citations: [
    { id: 'src-01', publisher: 'AWS Machine Learning Blog' },
    { id: 'src-02', publisher: 'GitHub Changelog' },
    { id: 'src-03', publisher: 'Acme Robotics, Inc.' },
    { id: 'src-04', publisher: 'Google Cloud' },
  ] };
  assert.deepEqual(companies(development, issue), ['OpenAI', 'AWS', 'GitHub', 'Acme Robotics']);
  assert.deepEqual(companies(latest.developments[0], latest), ['AWS']);
  assert.deepEqual(companies(latest.developments[2], latest), ['AWS', 'Anthropic']);
  assert.deepEqual(companies(latest.developments[3], latest), ['Zhipu AI', 'AWS']);
  assert.deepEqual(companies({}, {}), []);
});

test('topics picks relevant categories without tagging incidental words', () => {
  assert.deepEqual(topics({ title: 'Claude launches on Amazon Bedrock' }), ['AI & Agents', 'AWS & Cloud']);
  assert.deepEqual(topics({ title: 'GitHub Actions adds CI lockfiles' }), ['DevOps', 'Automation & Self-Hosting']);
  assert.deepEqual(topics({ title: 'n8n improves self-hosted webhooks' }), ['Automation & Self-Hosting']);
  assert.deepEqual(topics({ title: 'Cloudy skies fail to deter a painting club' }), []);
  assert.ok(topics(latest.developments[0]).includes('AI & Agents'));
});

test('logo renders safe compact brand marks and unknown-name monograms', () => {
  const aws = logo('AWS');
  assert.match(aws, /^<svg\b[^>]*viewBox="0 0 32 32"/);
  assert.equal(aws, logo('Amazon Web Services'));
  assert.notEqual(aws, logo('GitHub'));
  assert.match(logo('Acme Robotics'), />AR<\/text>/);
  const hostile = logo('Acme </text><script>alert(1)</script>');
  assert.match(hostile, /<\/svg>$/);
  assert.doesNotMatch(hostile, /<script|alert\(|\bon\w+=|\bhref=|\bid=/i);
});

test('cover is responsive and self-contained, and has distinct lead-story compositions', () => {
  const motifs = new Set();
  for (const [motif, title] of Object.entries(motifTitles)) {
    const issue = motifIssue(title);
    const svg = cover(issue);
    assert.equal(svg, cover(structuredClone(issue)));
    assert.match(svg, /^<svg\b[^>]*viewBox="0 0 1200 720"/);
    assert.match(svg, /^<svg\b[^>]*width="100%"/);
    assert.doesNotMatch(svg.match(/^<svg[^>]*>/)[0], /\bheight=/);
    assert.doesNotMatch(svg, /<text\b|\bid=|\bhref=|url\(|<script|\bon\w+=|<foreignObject/i);
    assert.match(svg, /<\/svg>$/);
    const composition = svg.match(new RegExp(`<g data-motif="${motif}">([\\s\\S]+?)</g>`));
    assert.ok(composition, `Missing ${motif} composition`);
    motifs.add(composition[1]);
  }
  assert.equal(motifs.size, Object.keys(motifTitles).length);
  assert.match(cover(latest), /data-motif="approval"/);
  assert.notEqual(cover(latest), cover({ ...latest, issue_id: '2026-12-26' }));
  assert.doesNotMatch(cover(motifIssue('<script>evil()</script>')), /script|evil\(/);
});
