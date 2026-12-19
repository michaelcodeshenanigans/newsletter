import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const cwd=fileURLToPath(new URL('../',import.meta.url));
export function ready(publish,result,issue){
 return publish && result?.ok===true && result.dry_run===false && ['published','idempotent_noop'].includes(result.status) && result.issue_id===issue.issue_id && result.revision===issue.revision;
}
export async function release(expect,preview=false){
 const {build}=await import('../site/build.mjs');
 const dir=mkdtempSync(join(tmpdir(),'weekly-'));
 const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',env:{...process.env,GIT_INDEX_FILE:join(dir,'index'),GIT_TERMINAL_PROMPT:'0'}});
 try{
  let files,parent;
  if(preview) files=build(p=>readFileSync(join(cwd,p),'utf8'));
  else {
   parent=git('ls-remote','origin','refs/heads/gh-pages').split(/\s/)[0];
   git('fetch','-q','origin','main',...(parent?['gh-pages']:[]));
   const rev=git('rev-parse','origin/main').trim();
   files=build(p=>git('show',`${rev}:${p}`));
   if(expect && !files[`artifacts/${expect.issue_id}.v${expect.revision}.json`])throw Error('Published revision missing from origin/main');
   if(parent && !git('ls-tree','--name-only',parent).includes('weekly.css'))throw Error('Unrecognized Pages branch');
  }
  const out=join(dir,'public');
  for(const [name,text] of Object.entries(files)){const f=join(out,name);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,text)}
  if(preview)return out;
  git('read-tree','--empty');git('--work-tree='+out,'-C',out,'--git-dir='+git('rev-parse','--absolute-git-dir').trim(),'add','-f','--','.');
  const tree=git('write-tree').trim();
  if(parent && git('rev-parse',parent+'^{tree}').trim()===tree)return parent;
  const commit=git('commit-tree',tree,...(parent?['-p',parent]:[]),'-m','Publish AI & Ops Weekly static archive').trim();
  git('push','origin',`${commit}:refs/heads/gh-pages`);
  if(!git('ls-remote','origin','refs/heads/gh-pages').startsWith(commit))throw Error('Pages branch not verified');
  return commit;
 }finally{if(!preview)rmSync(dir,{recursive:true,force:true})}
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(await release(null,process.argv[2]!=='--publish'));
