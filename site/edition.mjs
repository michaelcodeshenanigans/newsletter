import {esc as e,cover,companies,topics,logo} from './shared.mjs';
const states={ga:'Generally available',limited:'Limited release',preview:'Preview',open_source:'Open source',announced_undated:'Announced',research:'Research',breaking:'Breaking change'};
const date=s=>new Date(s+'T00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
function verdict(d){
 const action=d.recommended_action;
 const label=action.match(/^(Adopt|Evaluate|Watch|Skip):/i)?.[1] || 'Recommended action';
 return `<p class="decision"><b>${e(label)}</b> ${e(action.replace(/^(Adopt|Evaluate|Watch|Skip):\s*/i,''))}</p>`;
}
export function edition(i){
 const ds=i.developments, [lead]=ds, [first,...rest]=i.bring_to_work;
 const ref=c=>`<a href="${/^https?:\/\//i.test(c.url)?e(c.url):'#sources'}">${e(c.title)} ↗</a> <small>${e(c.publisher)}</small>`;
 const links=x=>`<details><summary>Sources · ${x.citation_ids.length}</summary>${i.citations.filter(c=>x.citation_ids.includes(c.id)).map(c=>`<p>${ref(c)}</p>`).join('')}</details>`;
 const jump=d=>`#story-${e(d.id)}`;
 const work=x=>`<small>${e(x.effort)} effort</small><h3>${e(x.title)}</h3><p>${e(x.what)}</p><p><strong>Benefit & fit</strong> · ${e(x.fit)}</p><p><strong>First step</strong> · ${e(x.next_step)}</p>${links(x)}`;
 const primary=d=>{
  const tags=topics(d);
  if(/agent|agentcore/i.test(d.title)&&tags.includes('AI & Agents'))return 'AI & Agents';
  return tags.at(-1)||'AI & Agents';
 };
 const groups=[...new Set(ds.map(primary))];
 const minutes=Math.ceil([i.summary,...ds.flatMap(d=>[d.title,d.what_changed,d.why_it_matters,d.platform_impact,d.recommended_action,d.watchouts,d.availability]),...i.bring_to_work.flatMap(x=>[x.title,x.what,x.fit,x.next_step]),...i.devops_impacts.map(x=>x.text),...i.watchouts.map(x=>x.text)].join(' ').split(/\s+/).length/225);
 return `<div class="edition"><div class="lead"><div><small>${date(i.issue_id)} &nbsp; / &nbsp; ${minutes} min read</small><h1><a href="${jump(lead)}">${e(i.issue_id==='2026-12-19'?'When should an AI agent stop and ask?':lead.title)}</a></h1><p>${e(i.issue_id==='2026-12-19'?'AgentCore can now redact sensitive data, suppress tool output or pause for approval. What happens if nobody answers?':i.summary)}</p></div><div class="print">${cover(i)}</div></div>
 <div class="intro"><section><h2>60-second briefing</h2>${ds.slice(0,3).map((d,n)=>`<a class="jump" href="${jump(d)}"><small>0${n+1}</small>${e(d.title)}</a>`).join('')}</section>
 ${first?`<section class="work" id="work"><h2>Bring to work</h2>${work(first)}</section>`:''}</div>
 <div class="reading"><aside><nav><small>In this issue</small>${groups.map((g,n)=>`<a href="#group-${n}">${e(g)}</a>`).join('')}<a href="#ops">Platform impact</a><a href="#lab">Weekend lab</a><a href="#risks">Watchouts</a><a href="#sources">Sources</a></nav></aside><div>
 ${groups.map((g,n)=>{const items=ds.filter(d=>primary(d)===g);return items.length?`<section id="group-${n}"><h2>${e(g)}</h2>${items.map(d=>`<article id="story-${e(d.id)}"><div class="byline">${companies(d,i).slice(0,2).map(c=>`<span>${logo(c)} ${e(c)}</span>`).join('')}<span class="tag ${e(d.status)}">${e(states[d.status]||d.status.replaceAll('_',' '))}</span>${d.event_date?date(d.event_date):''}<button hidden data-save="${i.issue_id}${jump(d)}">Save</button></div><h3>${e(d.title)}</h3><p>${e(d.what_changed)}</p><p><b>Why it matters</b> · ${e(d.why_it_matters)}</p>${verdict(d)}<details><summary>Availability & operational notes</summary>${[d.availability,d.platform_impact,d.watchouts,d.new_delta].filter(Boolean).map(t=>`<p>${e(t)}</p>`).join('')}</details>${links(d)}</article>`).join('')}</section>`:''}).join('')}
 <section id="ops"><h2>Platform impact</h2>${i.devops_impacts.map(x=>`<p><b>${e(x.area)}</b> · ${e(x.text)}</p>${links(x)}`).join('')}</section>
 <section id="lab"><h2>Weekend lab</h2>${rest.map(x=>`<div class="lab">${work(x)}</div>`).join('')}</section>
 <section id="risks"><h2>Watchouts</h2>${i.watchouts.map(x=>`<p>${e(x.text)}</p>${links(x)}`).join('')}</section>
 <section id="sources"><h2>Sources</h2><ol>${i.citations.map(c=>`<li>${ref(c)}</li>`).join('')}</ol></section></div></div></div>`;
}
