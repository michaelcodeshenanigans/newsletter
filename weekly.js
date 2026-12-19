const theme=document.querySelector('#theme');
const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,value);return true}catch{return false}};
const modes=['Auto','Light','Dark'];
function mode(m){document.documentElement.dataset.mode=m;theme.textContent=m;theme.hidden=false;theme.setAttribute('aria-label',`Theme: ${m}. Change color scheme`)}
mode(modes.find(x=>x===read('aiops-theme'))||'Auto');
theme.onclick=()=>{const m=modes[(modes.indexOf(theme.textContent)+1)%3];mode(m);write('aiops-theme',m)};
const bar=document.querySelector('progress');
if(bar){
 const update=()=>bar.value=100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight);
 addEventListener('scroll',update,{passive:true});addEventListener('resize',update);update();
 const key='aiops-saved';
 function saved(){try{const a=JSON.parse(read(key,'[]'));if(Array.isArray(a))return new Set(a)}catch{}return new Set()}
 function render(){const a=saved();for(const b of document.querySelectorAll('[data-save]')){
  const id=b.dataset.save,active=a.has(id);b.hidden=false;b.textContent=active?'Saved ✓':'Save';b.setAttribute('aria-pressed',String(active));
  b.onclick=()=>{const list=saved();if(list.has(id))list.delete(id);else list.add(id);if(write(key,JSON.stringify([...list])))render();else b.textContent='Storage unavailable'};
 }}render();addEventListener('storage',render);addEventListener('pageshow',render);
}
