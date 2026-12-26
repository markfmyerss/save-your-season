/** Reproduce all-player P2C offline assessment using the pinned P2B2 checkpoint
 * and P2A baseline CSV (run audit-opening-ratings.mjs with --csv). No runtime integration.
 */
import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {estimateOpeningV2,candidateVersion} from './opening-rating-v2-candidate.mjs';
const [evidenceFile,baselineFile,anchorFile,outputPrefix]=process.argv.slice(2);
assert.ok(evidenceFile&&baselineFile&&anchorFile&&outputPrefix,'usage: node audit-opening-v2-candidate.mjs evidence.json baseline.csv anchors.json outputPrefix');
const digest=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const source=JSON.parse(fs.readFileSync(evidenceFile,'utf8'));
assert.ok(['opening-evidence-p2b2','opening-evidence-p2c2'].includes(source.meta.version));assert.equal(source.meta.asOf,'2026-12-26');
const date=source.meta.asOf;
function parseCsv(text){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;continue;}
  if(ch==='"'){quoted=true;continue;}
  if(ch===','){row.push(cell);cell='';continue;}
  if(ch==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';continue;}
  cell+=ch;
 }
 if(cell.length||row.length){row.push(cell);rows.push(row);}
 assert.equal(quoted,false);
 const [head,...body]=rows;return body.map(r=>{assert.equal(r.length,head.length);return Object.fromEntries(head.map((k,i)=>[k,r[i]]));});
}
const baseline=parseCsv(fs.readFileSync(baselineFile,'utf8')).map(r=>({...r,league:r.leagueId}));
const key=r=>JSON.stringify([r.league,r.club,r.name,r.originalPosition??r.position]);
const by=new Map(baseline.map(r=>[key(r),r]));assert.equal(by.size,4096);
const anchors=JSON.parse(fs.readFileSync(anchorFile,'utf8'));const anchorMap=new Map(anchors.map(r=>[r.key,r]));assert.equal(anchorMap.size,anchors.length);
const used=new Set(),keySeen=new Set();let contextChecks=0,pricedChecks=0;
const leagueIds=[...new Set(source.rows.map(r=>r.league))];assert.equal(leagueIds.length,7);
const rows=source.rows.map(row=>{
 assert.ok(!keySeen.has(row.key),'duplicate evidence key');keySeen.add(row.key);
 const previous=by.get(key(row));assert.ok(previous,row.key);
 const anchor=anchorMap.get(row.key)??null;if(anchor)used.add(row.key);
 const x=estimateOpeningV2(row,date,anchor);
 // The original catalogue's league is fixed. The manager or current club
 // may differ and never changes the opening source key or rated facts.
 for(const managedLeague of leagueIds){
  assert.deepEqual(estimateOpeningV2({...row,club:'Different club',managedLeague},date,anchor),x);
  if(x.normalizedEur!==null&&!anchor){
   const alternate=estimateOpeningV2({...row,league:managedLeague},date);
   assert.equal(alternate.proxy,x.proxy);
   if(!alternate.priceConflict&&!x.priceConflict)assert.equal(alternate.overall,x.overall);
   pricedChecks++;
  }
  contextChecks++;
 }
 return {key:row.key,league:row.league,club:row.club,name:row.name,position:row.position,birth:row.birth,age:x.age,
  old:Number(previous.oldWithSourceSelection),oldOtherLeague:Number(previous.oldWithoutSourceSelection),p2a:Number(previous.candidateOverall),
  ...x,delta:x.overall-Number(previous.oldWithSourceSelection),modeledValue:row.modeledValue,
  valuationEur:row.evidence.valuation?.eur??null,valuationDate:row.evidence.valuation?.date??null,
  currentStarts:row.currentUsage?.starts??null,currentMinutes:row.currentUsage?.minutes??null,currentAppearances:row.currentUsage?.appearances??null,
  priorMinutes:row.evidence.historical?.minutes??null,participationConfidence:row.evidence.participationConfidence,
  sourceEvidenceBand:row.evidence.band,identityMatch:row.seasonRosterMatch??row.historicalMatch??null};
});
const exclusions=(source.meta.identityOverlay?.decisions??[]).filter(d=>d.status==='excluded');
const excludedKeys=new Set(exclusions.map(d=>d.key));assert.equal(excludedKeys.size,exclusions.length);
for(const d of exclusions){assert.equal(d.authority,'user');assert.ok(!keySeen.has(d.key));assert.ok(by.has(key({league:d.league,club:d.club,name:d.name,position:d.oldPosition})));assert.ok(!anchorMap.has(d.key));}
assert.equal(rows.length,by.size-excludedKeys.size);assert.equal(used.size,anchors.length);
assert.ok(rows.every(r=>Number.isInteger(r.overall)&&r.overall>=50&&r.overall<=94));
const mean=(a,k)=>a.length?Math.round(a.reduce((s,r)=>s+r[k],0)/a.length*100)/100:null;
const count=(a,p)=>a.filter(p).length;
const bands=[['92–94',92,94],['89–91',89,91],['86–88',86,88],['83–85',83,85],['80–82',80,82],['76–79',76,79],['72–75',72,75],['65–71',65,71],['60–64',60,64],['below 60',0,59]];
function summarize(a){
 return {players:a.length,meanOld:mean(a,'old'),meanP2A:mean(a,'p2a'),meanCandidate:mean(a,'overall'),
  bands:Object.fromEntries(bands.map(([n,lo,hi])=>[n,{old:count(a,r=>r.old>=lo&&r.old<=hi),candidate:count(a,r=>r.overall>=lo&&r.overall<=hi)}])),
  worldClassOld:count(a,r=>r.old>=86),worldClassCandidate:count(a,r=>r.overall>=86),
  down5:count(a,r=>r.delta<=-5),up5:count(a,r=>r.delta>=5),down10:count(a,r=>r.delta<=-10),up10:count(a,r=>r.delta>=10),
  unchanged:count(a,r=>r.delta===0),identityHolds:count(a,r=>r.releaseHold),anchors:count(a,r=>r.anchorReason!==null),
  priceExposureConflicts:count(a,r=>r.priceConflict),noPricePrior:count(a,r=>r.normalizedEur===null&&r.method.startsWith('provisional')&&!r.anchorReason&&!r.priceConflict),
  modeledNoPricePrior:count(a,r=>r.modeledValue&&r.normalizedEur===null&&r.method.startsWith('provisional')&&!r.anchorReason&&!r.priceConflict),
  provisionalRegularsWithoutPrice:count(a,r=>r.normalizedEur===null&&r.method.startsWith('provisional')&&!r.anchorReason&&!r.priceConflict&&(r.currentStarts??0)>=8)};
}
// Fixed 4-3-3 top-rated XI probe, not the actual game lineup or match simulation.
function xi(a,k){
 return Object.entries({GK:1,DEF:4,MID:3,FWD:3}).flatMap(([p,n])=>a.filter(r=>r.position===p).sort((a,b)=>b[k]-a[k]||a.name.localeCompare(b.name)).slice(0,n));
}
const clubs=[...new Set(rows.map(r=>r.club))].map(club=>{
 const a=rows.filter(r=>r.club===club);
 const oldXi=xi(a,'old'),newXi=xi(a,'overall');
 return {club,league:a[0].league,meanOld:mean(a,'old'),meanCandidate:mean(a,'overall'),xiOld:mean(oldXi,'old'),xiCandidate:mean(newXi,'overall'),xiCount:newXi.length,
  identityHolds:count(a,r=>r.releaseHold),xiHolds:count(newXi,r=>r.releaseHold),
  topXI:newXi.map(r=>({name:r.name,position:r.position,overall:r.overall,old:r.old,confidence:r.confidence,releaseHold:r.releaseHold}))};
});
const a={total:summarize(rows),leagues:Object.fromEntries(leagueIds.map(l=>[l,summarize(rows.filter(r=>r.league===l))])),
 positions:Object.fromEntries(['GK','DEF','MID','FWD'].map(p=>[p,summarize(rows.filter(r=>r.position===p))])),
 clubs,contextChecks,pricedChecks,identityHolds:rows.filter(r=>r.releaseHold).map(({key,club,name,position,birth,old,overall,identityMatch})=>({key,club,name,position,birth,old,overall,identityMatch})),
 top:rows.filter(r=>r.overall>=86).sort((a,b)=>b.overall-a.overall||a.name.localeCompare(b.name)).map(({name,club,position,old,overall,proxy,anchorReason,releaseHold})=>({name,club,position,old,overall,proxy,anchorReason,releaseHold})),
 unreviewedExtreme:rows.filter(r=>!r.anchorReason&&(r.overall>=86||Math.abs(r.delta)>=10)).map(({name,club,position,old,overall,confidence,releaseHold})=>({name,club,position,old,overall,confidence,releaseHold}))};
const meta={version:candidateVersion,cutoff:date,inputs:{evidence:digest(evidenceFile),baseline:digest(baselineFile),anchors:digest(anchorFile)},scope:exclusions.length?`offline ${rows.length}-row active catalogue, not a production rating map`:'offline 4096-row catalogue, not a production rating map',...(exclusions.length?{excludedOpeningPlayers:exclusions}:{})};
fs.writeFileSync(outputPrefix+'.json',JSON.stringify({meta,summary:a,rows},null,2)+'\n');
fs.writeFileSync(outputPrefix+'-summary.json',JSON.stringify({meta,...a},null,2)+'\n');
const cols=['key','league','club','name','position','birth','age','old','p2a','overall','delta','proxy','method','confidence','lower','upper','releaseHold','priceConflict','modeledValue','valuationEur','valuationDate','currentStarts','currentMinutes','currentAppearances','priorMinutes','participationConfidence','sourceEvidenceBand','identityMatch','review','anchorReason'];
const esc=v=>'"'+String(Array.isArray(v)?v.join('; '):v??'').replaceAll('"','""')+'"';
fs.writeFileSync(outputPrefix+'.csv',[cols.map(esc).join(','),...rows.map(r=>cols.map(k=>esc(r[k])).join(','))].join('\n')+'\n');
const reviewRows=rows.filter(r=>r.releaseHold||r.anchorReason||r.method.startsWith('provisional')||r.overall>=86||Math.abs(r.delta)>=5||r.review.some(x=>x.includes('conflict')));
const priority=r=>r.releaseHold?0:r.anchorReason?1:r.method.startsWith('provisional')&&(r.currentStarts??0)>=8?2:r.overall>=86||Math.abs(r.delta)>=10?3:r.method.startsWith('provisional')?4:5;
reviewRows.sort((a,b)=>priority(a)-priority(b)||Math.abs(b.delta)-Math.abs(a.delta)||a.key.localeCompare(b.key));
fs.writeFileSync(outputPrefix+'-review.csv',[['priority',...cols].map(esc).join(','),...reviewRows.map(r=>[priority(r),...cols.map(k=>r[k])].map(esc).join(','))].join('\n')+'\n');
console.log(JSON.stringify({meta,total:a.total,leagues:Object.fromEntries(Object.entries(a.leagues).map(([l,s])=>[l,{old:s.meanOld,new:s.meanCandidate,worldOld:s.worldClassOld,worldNew:s.worldClassCandidate,holds:s.identityHolds,down:s.down5,up:s.up5}])),contextChecks,pricedChecks,reviewRows:reviewRows.length,unreviewedElite:a.top.filter(r=>!r.anchorReason).length},null,2));
