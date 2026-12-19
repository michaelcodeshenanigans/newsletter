import {archive} from './archive.mjs';
import {edition} from './edition.mjs';
import {esc} from './shared.mjs';
export function build(read){
 const files={'.nojekyll':'','issues/manifest.json':read('issues/manifest.json'),'feed.xml':read('feed.xml').replace('Weekly AI &amp; Agentic Systems Newsletter','AI &amp; Ops Weekly')};
 for(const name of ['weekly.css','weekly.js','archive.css','archive.js']) files[name]=read('site/'+name);
 const issues=JSON.parse(files['issues/manifest.json']).issues.map(({issue_id:id,revision:r})=>{
  if(!/^\d{4}-\d{2}-\d{2}$/.test(id)||!Number.isSafeInteger(r))throw Error('Invalid manifest');
  const path=`artifacts/${id}.v${r}.json`,md=`issues/${id}.md`;
  files[md]=read(md); files[path]=read(path);
  const i=JSON.parse(files[path]);if(i.issue_id!==id||i.revision!==r)throw Error('Revision mismatch');return i;
 });
 function wrap(body,i){
  const p=i?'../':'./';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${i?esc(i.developments[0].title)+' · ':''}AI &amp; Ops Weekly</title><link rel="alternate" type="application/rss+xml" href="${p}feed.xml" title="AI &amp; Ops Weekly"><link rel="stylesheet" href="${p}weekly.css"><script src="${p}weekly.js" defer></script>${i?'':'<link rel="stylesheet" href="archive.css"><script src="archive.js" defer></script>'}</head>
  <body>${i?'<progress aria-label="Reading progress" value="0" max="100"></progress>':''}<header class="mast"><a href="${p}" class="brand">AI &amp; Ops Weekly</a><a href="${p}#archive">Archive</a><a href="${p}feed.xml">RSS</a><button type="button" id="theme" aria-label="Change color scheme" hidden>Auto</button></header>
  <main>${body}</main><footer class="foot"><a href="${p}">All editions</a><a href="${p}feed.xml">RSS feed</a><a href="https://github.com/michaelcodeshenanigans/newsletter">GitHub ↗</a><a href="#">Back to top ↑</a></footer></body></html>`;
 }
 files['index.html']=wrap(archive(issues));
 for(const i of issues)files[`issues/${i.issue_id}.html`]=wrap(edition(i),i);
 return files;
}
