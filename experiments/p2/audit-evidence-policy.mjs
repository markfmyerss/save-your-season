import fs from 'node:fs';import assert from 'node:assert/strict';
import {assessOpeningEvidence,recencyWeight} from './opening-evidence-policy.mjs';
const file=process.argv[2],output=process.argv[3];
assert.ok(file&&output,'usage: node audit-evidence-policy.mjs input.json output.json');
const d=JSON.parse(fs.readFileSync(file,'utf8'));const date=d.meta.asOf;
assert.equal(d.meta.version,'opening-evidence-p2b2');
let checks=0;
const rows=d.rows.map(row=>{
 const evidence=assessOpeningEvidence(row,date);
 for(const managementLeague of Object.keys(d.summary).filter(l=>l!=='total')){
  assert.deepEqual(assessOpeningEvidence({...row,league:managementLeague,club:'Different club',managedLeague:managementLeague},date),evidence);
  checks++;
 }
 return {...row,evidence};
});
const summary={};
for(const league of [...new Set(rows.map(r=>r.league)),'total']){
 const a=rows.filter(r=>league==='total'||r.league===league);
 summary[league]={players:a.length,bands:Object.fromEntries(['price-and-participation','price-with-limited-participation','stale-price-review','participation-only','insufficient-evidence'].map(b=>[b,a.filter(r=>r.evidence.band===b).length])),
  modeledWithoutPrice:a.filter(r=>r.modeledValue&&!r.evidence.valuation).length,
  modeledWithoutEligibleEvidence:a.filter(r=>r.modeledValue&&r.evidence.band==='insufficient-evidence').length,
  historicalPriceSelected:a.filter(r=>r.evidence.valuation?.kind==='dated-historical-price').length,
  keeperReview:a.filter(r=>r.position==='GK').length};
}
const sample=rows.filter(r=>['Bukayo Saka','Federico Valverde','Diogo Dalot','Dermot Mee','Martin Valjent','Ryan Allsop','Stefan Bajčetić','Bradley Mayo'].includes(r.name)).map(r=>({name:r.name,club:r.club,position:r.position,...r.evidence}));
console.log(JSON.stringify({summary,checks,sample},null,2));
fs.writeFileSync(output,JSON.stringify({...d,meta:{...d.meta,confidencePolicy:'p2b2-confidence-v0.1'},policySummary:summary,policyChecks:checks,rows},null,2));
