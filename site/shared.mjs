const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, (character) => entities[character]);
}

const brands = [
  ['AWS', /\b(?:amazon web services|amazon bedrock|aws|bedrock|agentcore|sagemaker)\b/i],
  ['OpenAI', /\b(?:openai|chatgpt|gpt(?=[-\s]\d|[-\s]live|\b))\b/i],
  ['Anthropic', /\b(?:anthropic|claude)\b/i],
  ['Google', /\b(?:google|gemini|vertex ai)\b/i],
  ['GitHub', /\bgithub\b/i],
  ['Microsoft', /\b(?:microsoft|azure)\b/i],
  ['Zhipu AI', /\b(?:zhipu(?: ai)?|glm[- ]\d)\b/i],
  ['Reflection AI', /\breflection ai\b/i],
  ['Moonshot AI', /\b(?:moonshot ai|kimi)\b/i],
  ['Meta', /\b(?:meta ai|meta(?=\s+(?:launches|ships|releases|announces))|llama)\b/i],
  ['NVIDIA', /\bnvidia\b/i],
  ['Mistral AI', /\bmistral(?: ai)?\b/i],
  ['Hugging Face', /\bhugging face\b/i],
  ['Cloudflare', /\bcloudflare\b/i],
  ['Docker', /\bdocker\b/i],
  ['HashiCorp', /\b(?:hashicorp|terraform)\b/i],
  ['Speakeasy', /\bspeakeasy\b/i],
  ['Nous Research', /\bnous research\b/i],
  ['n8n', /\bn8n\b/i],
];

function storyText(development) {
  return [development?.title, development?.id?.replaceAll('-', ' '), development?.what_changed]
    .filter(Boolean).join('\n');
}

function publisherName(publisher) {
  return brands.find(([, match]) => match.test(publisher))?.[0] ?? publisher.trim()
    .replace(/[,\s]+(?:inc\.?|corp\.?|ltd\.?|llc|gmbh)$/i, '')
    .replace(/\s+(?:developer(?:s)? blog|engineering blog|changelog|release notes|blog|docs|what['’]s new)$/i, '')
    .trim();
}

export function companies(development, issue) {
  const text = storyText(development);
  const names = new Map();
  const add = (name) => {
    if (name && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
  };
  brands.map(([name, match]) => [name, text.search(match)])
    .filter(([, index]) => index !== -1)
    .sort((a, b) => a[1] - b[1])
    .forEach(([name]) => add(name));

  const linked = new Set(development?.citation_ids ?? []);
  for (const citation of issue?.citations ?? []) {
    if (linked.has(citation.id) && citation.publisher) add(publisherName(citation.publisher));
  }
  return [...names.values()];
}

const categories = [
  ['AI & Agents', /\b(?:ai|agent(?:ic|s)?|subagents?|agentcore|llms?|bedrock|mcp|claude|gemini|gpt|chatgpt|openai|copilot|inference|model (?:routing|serving|fallback)|reasoning)\b/i],
  ['AWS & Cloud', /\b(?:aws|bedrock|agentcore|sagemaker|govcloud|cloud|cloudflare|azure|gcp|vpc|iam|multi[ -]region)\b/i],
  ['DevOps', /\b(?:devops|ci(?:\/cd)?|cd pipelines?|deploy(?:ment|ments|ing)?|observability|telemetry|lockfiles?|github actions|code (?:review|scanning)|rollbacks?|kubernetes|terraform|security patch(?:es)?|sandboxing)\b/i],
  ['Automation & Self-Hosting', /\b(?:automat(?:ion|ed|ing|e)|self[ -]host(?:ed|ing)?|n8n|webhooks?|github actions|step functions|workflow orchestration)\b/i],
];

export function topics(development) {
  const text = storyText(development);
  return categories.filter(([, match]) => match.test(text)).map(([name]) => name);
}

const ink = '#10282c';
const teal = '#17665f';
const ivory = '#f6e8cb';
const orange = '#fa704b';
const mint = '#a4e5be';

const marks = new Map([
  ['AWS', `<path d="M6 17c5 5 13 6 20 1m-6-2 6-.5-.8 4.5" fill="none" stroke="${orange}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="12" r="1.5" fill="${ivory}"/><circle cx="16" cy="12" r="1.5" fill="${ivory}"/><circle cx="22" cy="12" r="1.5" fill="${ivory}"/>`],
  ['Google', `<path d="M23 11a9 9 0 1 0 1 9v-4h-8" fill="none" stroke="${mint}" stroke-width="3.5"/><path d="M23 11a9 9 0 0 0-13-2" fill="none" stroke="${orange}" stroke-width="3.5"/>`],
  ['GitHub', `<path d="M9 13 8 7l5 3a10 10 0 0 1 6 0l5-3-1 6c3 7-1 10-7 10s-10-3-7-10Z" fill="${ivory}"/><path d="M15 22c0 3-5 3-7 0" fill="none" stroke="${ivory}" stroke-width="2"/><path d="M13 16v2m6-2v2" stroke="${ink}" stroke-width="2"/>`],
  ['Anthropic', `<path d="m7 23 7-14 7 14m-11-5h8m1-9 7 14" fill="none" stroke="${orange}" stroke-width="2.5" stroke-linejoin="round"/>`],
  ['OpenAI', `<g fill="none" stroke="${mint}" stroke-width="1.6">${Array.from({ length: 6 }, (_, index) => `<path transform="rotate(${index * 60} 16 16)" d="M16 12 20 9a5 5 0 0 1 3 8l-3 2"/>`).join('')}</g>`],
]);

export function logo(name) {
  const label = String(name ?? '').trim();
  const words = label.match(/[\p{L}\p{N}]+/gu) ?? [];
  const initials = (words.length > 1 ? words.slice(0, 2).map((word) => [...word][0]) : [...(words[0] ?? '')].slice(0, 2))
    .join('').toUpperCase();
  const mark = marks.get(publisherName(label)) ?? `<text x="16" y="16" dy=".35em" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="${ivory}">${esc([...initials].slice(0, 2).join('') || '•')}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="24" height="24" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="8" fill="${ink}"/>${mark}</svg>`;
}

const motifRules = [
  ['approval', /\b(?:approv\w*|policy|policies|redact\w*|guardrails?|containment|sandboxing|protection)\b/i],
  ['voice', /\b(?:voice|audio|speech|gpt[ -]live|voiceovers?)\b/i],
  ['routing', /\b(?:rout(?:e|es|ing)|fallback|gateways?|cross[ -]region|fa[i]lover|web (?:answer|search))\b/i],
  ['infra', /\b(?:runtime|infrastructure|deploy\w*|clusters?|containers?|managed agents|continuous insights)\b/i],
  ['models', /\b(?:models?|claude|gemini|gpt|llms?|inference|llama|kimi|glm)\b/i],
];

const path = (d, fill, stroke = 'none', width = 1) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
const circle = (x, y, r, fill, stroke = 'none', width = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const rect = (x, y, w, h, fill, radius = 0, stroke = 'none', width = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;

const cross = (x, y, color) => path(`M${x - 9} ${y}h18m-9-9v18`, 'none', color, 2);

const motifs = {
  approval: () => [
    path('M328 421 862 243 956 324 425 507Z', ink),
    '<g transform="rotate(-17 600 360)">',
    rect(325, 259, 564, 231, ink, 115),
    rect(306, 226, 564, 231, ivory, 115, ink, 6),
    rect(333, 252, 510, 179, teal, 89, ink, 5),
    circle(423, 341, 63, ink), circle(423, 341, 45, 'none', mint, 2),
    path('M399 341h48', 'none', mint, 5),
    circle(724, 350, 91, ink), circle(709, 330, 91, orange, ink, 6),
    circle(709, 330, 72, 'none', ivory, 2),
    path('M677 332l22 21 41-47', 'none', ink, 10),
    '</g>',
  ].join(''),
  voice: () => [
    ...[128, 161, 197].map((r) => circle(600, 360, r, 'none', mint, 2)),
    path('M260 360H940M600 150v420', 'none', ivory, 2),
    ...[20, 42, 87, 136, 65, 103, 166, 115, 64, 106, 55, 24].map((height, index) => {
      const x = 349 + index * 43;
      return rect(x + 7, 366 - height, 25, height * 2, ink, 12) +
        rect(x, 360 - height, 25, height * 2, index % 4 === 0 ? mint : index % 3 === 0 ? orange : ivory, 12);
    }),
  ].join(''),
  infra: () => [
    path('M289 494 596 343 922 474 615 617Z', ink),
    ...[0, 96, 192].map((rise, index) => `<g transform="translate(0 ${-rise})">${[
      path('M328 417 590 296 872 393 603 520Z', index === 2 ? ivory : mint, ink, 5),
      path('M328 417 603 520v60L328 473Z', teal, ink, 5),
      path('M603 520 872 393v58L603 580Z', index === 1 ? orange : ivory, ink, 5),
      path('M356 449l113 43m-113-31 80 31', 'none', mint, 2),
      path('M632 534l91-43m-91 55 58-28', 'none', ink, 3),
      circle(787, 464, 7, ink), circle(813, 451, 7, ink),
    ].join('')}</g>`),
    path('m466 204 130-60 133 47-128 62Z', orange, ink, 4),
    path('m518 203 77-37 84 29-78 38Z', 'none', ink, 2),
  ].join(''),
  routing: () => [
    path('M267 361h256l89-135h262M523 361l90 135h262', 'none', ink, 40),
    path('M267 352h256l89-135h262', 'none', mint, 17),
    path('M523 352l90 135h262', 'none', ivory, 15),
    path('M523 352h257', 'none', orange, 17),
    path('m468 352 55-55 55 55-55 55Z', orange, ink, 6),
    circle(523, 352, 19, ink),
    ...[[263, 352, ivory], [875, 217, mint], [875, 487, ivory], [779, 352, orange]].map(([x, y, fill]) =>
      circle(x + 7, y + 8, 41, ink) + circle(x, y, 41, fill, ink, 6) + circle(x, y, 17, ink)),
    cross(724, 262, mint), cross(724, 443, ivory),
  ].join(''),
  models: () => [
    path('m600 569 254-89-71-79-291 100Z', ink),
    path('m600 136 174 103 41 185-215 145-215-145 41-185Z', mint, ink, 7),
    path('m600 136 174 103-174 75-174-75Z', ivory, ink, 5),
    path('m426 239 174 75-215 110Z', teal, ink, 5),
    path('m774 239 41 185-215-110Z', orange, ink, 5),
    path('m385 424 215-110v255Z', mint, ink, 5),
    path('m600 314 215 110-215 145Z', teal, ink, 5),
    path('m419 427 158-82v190Zm208-78 149 77-149 101Z', 'none', ivory, 2),
    circle(600, 314, 18, ink), circle(600, 314, 7, ivory),
  ].join(''),
};

function pickMotif(issue) {
  const lead = issue?.developments?.[0];
  for (const text of [lead?.title, lead?.id?.replaceAll('-', ' '), lead?.what_changed, issue?.title]) {
    const match = motifRules.find(([, pattern]) => pattern.test(text ?? ''));
    if (match) return match[0];
  }
  return 'infra';
}

// A seeded ink plate adds variation without SVG IDs, filters, or external assets.
function inkGrain(seed) {
  let state = 2166136261;
  for (const character of seed) state = Math.imul(state ^ character.codePointAt(0), 16777619);
  const next = (max) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state / 4294967296 * max);
  };
  const dots = ['', ''];
  for (let index = 0; index < 1150; index++) {
    const x = next(1198);
    const y = next(718);
    const size = 1 + next(3);
    dots[index % 2] += `M${x} ${y}h${size}`;
  }
  return `<g opacity=".28">${path(dots[0], 'none', ink, 1.3)}${path(dots[1], 'none', ivory, 1)}</g>`;
}

export function cover(issue) {
  const motif = pickMotif(issue);
  const seed = [issue?.issue_id, issue?.title, issue?.developments?.[0]?.title].join('|');
  const hatch = Array.from({ length: 23 }, (_, index) => {
    const x = 64 + 9 * index;
    return `M${x} 676l70-70M${1200 - x} 44l-70 70`;
  }).join('');
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 1200 720" aria-hidden="true" focusable="false" style="display:block;height:auto">',
    rect(0, 0, 1200, 720, ink),
    path('M0 0h437L0 529ZM1200 192v528H761Z', teal),
    path('M0 0h217L0 255ZM1200 457v263h-219Z', ivory),
    path('M0 270 230 0h19L0 293ZM1200 421v22L971 720h-19Z', orange),
    circle(609, 367, 258, ink, teal, 2),
    circle(600, 360, 246, teal, mint, 2),
    circle(600, 360, 229, 'none', mint, 1),
    path('M38 116h112m-80 491h110m841-490h110m-81 492h111', 'none', mint, 2),
    path(hatch, 'none', mint, 2),
    cross(600, 82, mint), cross(600, 638, mint), cross(166, 360, mint), cross(1034, 360, mint),
    circle(166, 360, 24, 'none', teal, 2), circle(1034, 360, 24, 'none', teal, 2),
    `<g data-motif="${motif}">${motifs[motif]()}</g>`,
    inkGrain(seed),
    rect(18, 18, 1164, 684, 'none', 0, mint, 1),
    '</svg>',
  ].join('');
}
