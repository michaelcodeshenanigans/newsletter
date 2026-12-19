import {test} from 'node:test';
import assert from 'node:assert/strict';
test('only successful matching publishes trigger a Pages build, including retries',async()=>{
 const {ready}=await import('../scripts/pages-release.mjs');
 const issue={issue_id:'2026-12-19',revision:1};
 const result={...issue,ok:true,status:'published',dry_run:false};
 assert.ok(ready(true,result,issue));assert.ok(ready(true,{...result,status:'idempotent_noop'},issue));
 for(const r of [{...result,status:'dry_run'},{...result,revision:2},{...result,ok:false},{...result,dry_run:true}])assert.ok(!ready(true,r,issue));
 assert.ok(!ready(false,result,issue));
});
