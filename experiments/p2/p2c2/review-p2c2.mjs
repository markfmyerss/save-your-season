/** Generate an exhaustive triage queue and compact audit from P2C and P2C2 rows. */
import fs from 'node:fs';import assert from 'node:assert/strict';
const [beforeFile,afterFile,anchorsFile,decisionsFile,sensitivityFile,outputPrefix]=process.argv.slice(2);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const before=read(beforeFile),after=read(afterFile),anchors=read(anchorsFile),decisions=read(decisionsFile),sensitivity=read(sensitivityFile);
const old=new Map(before.rows.map(r=>[r.key,r])),a=new Map(anchors.map(r=>[r.key,r])),d=new Map(decisions.map(r=>[r.key,r]));
const excluded=decisions.filter(d=>d.status==='excluded'),excludedKeys=new Set(excluded.map(d=>d.key));
assert.equal(old.size,4096);assert.equal(after.rows.length,old.size-excluded.length);
assert.deepEqual([...excludedKeys].sort(),(after.meta.excludedOpeningPlayers??[]).map(d=>d.key).sort());
for(const x of excluded){assert.equal(x.decisionAuthority,'user');assert.ok(old.has(x.key));assert.ok(!after.rows.some(r=>r.key===x.key));}
for(const r of after.rows){const prev=old.get(r.key);assert.ok(prev);if(prev.anchorReason){assert.equal(r.overall,prev.overall,'prior editorial rating changed '+r.key);assert.ok(r.anchorReason);}}
assert.equal(after.rows.find(r=>r.key==='manchestercity:elliotanderson').overall,87);
assert.equal(after.summary.top.filter(r=>!r.anchorReason).length,0);
const selected=r=>r.releaseHold||r.delta<=-10||old.get(r.key).delta<=-10||r.position==='GK'||(r.normalizedEur===null&&(r.currentStarts??0)>=8)||d.has(r.key)||a.get(r.key)?.sources?.length;
const classify=r=>{
 if(r.releaseHold)return ['identity-hold','Do not adopt new rating until exact identity is resolved; retain legacy fallback during experimental runtime.'];
 if(a.get(r.key)?.sources?.length)return ['individual-evidence-review','New provisional editorial assessment, evidence link retained.'];
 if(d.has(r.key))return ['identity-reviewed','Reconciled identity; rating remains a proxy unless assessed individually.'];
 if(r.delta<=-10){
  if(r.anchorReason)return ['existing-editorial-low-confidence','Preserve prior editorial judgment and its uncertainty.'];
  if(r.position==='GK'&&(r.age??0)>=24)return ['senior-reserve-keeper-review','Limited current role/fee evidence; keep provisional, not proven low ability.'];
  if((r.age??99)<=21&&r.participationConfidence<.35)return ['developing-player-low-confidence','Low fee or age prior and limited senior evidence; retain wide provisional range, no youth/potential inflation.'];
  return ['other-large-drop-low-confidence','Low or incomplete evidence; no precise assessment of ability is established.'];
 }
 if(r.normalizedEur===null&&(r.currentStarts??0)>=8&&!r.anchorReason)return ['regular-no-price-prior','Senior appearance evidence only; preserve broad second-tier prior and review band; not individual skill proof.'];
 if(r.position==='GK')return [r.review.some(x=>x.includes('adult GK low fee'))?'adult-keeper-prior':'keeper-band-review','Role-level review; preserve existing editorial anchors and avoid interpreting fee or team clean sheets as keeper quality.'];
 return ['corrected-large-drop','Targeted review or source correction reduced previous large drop.'];
};
const rows=after.rows.filter(selected).map(r=>{const p=old.get(r.key),[category,note]=classify(r);return {key:r.key,name:r.name,club:r.club,league:r.league,position:r.position,age:r.age,old:r.old,p2c:p.overall,p2c2:r.overall,delta:r.delta,priorLargeDrop:p.delta<=-10,remainingLargeDrop:r.delta<=-10,identityHold:r.releaseHold,starts:r.currentStarts,priorMinutes:r.priorMinutes,valuationEur:r.valuationEur,eligiblePrice:r.normalizedEur!==null,participationConfidence:r.participationConfidence,lower:r.lower,upper:r.upper,category,note,source:a.get(r.key)?.sources?.join(' ')??d.get(r.key)?.sources?.join(' ')??''};});
const count=(a,p)=>a.filter(p).length;
const group=(rows,key)=>Object.fromEntries([...new Set(rows.map(r=>r[key]))].sort().map(k=>[k,count(rows,r=>r[key]===k)]));
const regular=after.rows.filter(r=>!r.releaseHold&&r.normalizedEur===null&&!r.anchorReason&&(r.currentStarts??0)>=8);
const keepers=after.rows.filter(r=>r.position==='GK');
const large=after.rows.filter(r=>r.delta<=-10);
const results={meta:after.meta,total:after.summary.total,leagues:after.summary.leagues,positions:after.summary.positions,clubProbes:after.summary.clubs.map(({topXI,...r})=>r),top:after.summary.top,contextChecks:after.summary.contextChecks,pricedChecks:after.summary.pricedChecks,sensitivity:sensitivity.total,
 identity:{originalHolds:count(before.rows,r=>r.releaseHold),remainingHolds:count(after.rows,r=>r.releaseHold),correctedPositionCount:count(decisions,d=>d.status==='reconciled'&&d.oldPosition!==d.position),originalXIWithHold:count(before.summary.clubs,r=>r.xiHolds>0),newXIWithHold:count(after.summary.clubs,r=>r.xiHolds>0),remaining:after.summary.identityHolds,...(excluded.length?{excludedOpeningPlayers:after.meta.excludedOpeningPlayers}:{})},
 changed:count(after.rows,r=>r.overall!==old.get(r.key).overall),priorAnchorsPreserved:count(before.rows,r=>!!r.anchorReason),newAnchors:anchors.length-count(before.rows,r=>!!r.anchorReason),
 review:{rows:rows.length,byCategory:group(rows,'category'),priorLargeDrops:count(rows,r=>r.priorLargeDrop),remainingLargeDrops:large.length,remainingU21:count(large,r=>(r.age??99)<=21),remainingGK:count(large,r=>r.position==='GK'),remainingStrongParticipation:count(large,r=>r.participationConfidence>=.35),regularWithoutPrice:regular.length,regularLeagues:group(regular,'league'),regularBands:group(regular,'overall'),keeperCount:keepers.length,keeperLowPriceRuleCount:count(keepers,r=>r.review.some(x=>x.includes('adult GK low fee'))),keeperRegularWithoutPrice:count(regular,r=>r.position==='GK')},
 selected:after.rows.filter(r=>d.has(r.key)||a.get(r.key)?.sources?.length||r.position==='GK'&&r.overall!==old.get(r.key).overall).map(r=>({name:r.name,club:r.club,key:r.key,position:r.position,old:r.old,p2c:old.get(r.key).overall,p2c2:r.overall,releaseHold:r.releaseHold,reason:r.anchorReason,review:r.review})),
};
assert.equal(results.review.priorLargeDrops,107);
assert.equal(results.review.remainingLargeDrops,92);
assert.equal(results.identity.remainingHolds,count(decisions,d=>d.status==='hold'));
assert.equal(results.priorAnchorsPreserved,100);
const columns=Object.keys(rows[0]);const esc=x=>'"'+String(x??'').replaceAll('"','""')+'"';
fs.writeFileSync(outputPrefix+'.csv',[columns.map(esc).join(','),...rows.map(r=>columns.map(k=>esc(r[k])).join(','))].join('\n')+'\n');
fs.writeFileSync(outputPrefix+'-results.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify({identity:results.identity,changed:results.changed,review:results.review,newAnchors:results.newAnchors},null,2));
