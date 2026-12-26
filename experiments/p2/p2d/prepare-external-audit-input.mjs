// Preserve separate same-name source identities (e.g. two different Pedrinhos).
import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir=process.argv[2]??'p2-work/p2d';
const x=JSON.parse(fs.readFileSync(dir+'/external-source-rows.json','utf8'));
const counts=new Map();for(const r of x.rows)counts.set(r.key,(counts.get(r.key)??0)+1);
const rows=x.rows.map(r=>({...r,league:r.source,baseKey:r.key,key:counts.get(r.key)>1?r.key+':'+r.espnId:r.key}));
assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
for(const r of rows)if(r.key!==r.baseKey)assert(r.espnId);
fs.writeFileSync(dir+'/external-audit-input.json',JSON.stringify({meta:x.meta,rows},null,2)+'\n');
