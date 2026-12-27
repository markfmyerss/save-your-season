/** Offline registration-aware P2D4 primary candidate. No production import. */
import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {assessOpeningEvidence} from '../opening-evidence-policy.mjs';
import {estimateOpeningV2} from '../p2c2/opening-rating-v2-candidate.mjs';
const root=process.argv[2]??'p2-work',dir=root+'/p2d4',base=root+'/p2d3';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(p,x)=>fs.writeFileSync(dir+'/'+p+'.json',JSON.stringify(x,null,2)+'\n');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const c=read(base+'/P2D3-opening-candidate.json'),e=read(base+'/P2D3-evidence.json'),g=read(base+'/senior-debut-eligibility.json'),s=read(base+'/primary-summary.json'),ledger=read(dir+'/registration-ledger.json');
const asOf=c.meta.cutoff;assert.equal(asOf,'2026-12-26');
const byKey=new Map(c.rows.map(x=>[x.key,x])),eByKey=new Map(e.rows.map(x=>[x.key,x]));
const tsv=fs.readFileSync(dir+'/rating-review.tsv','utf8').trimEnd().split('\n').map(l=>l.split('\t')),head=tsv.shift(),reviews=tsv.map(v=>Object.fromEntries(head.map((h,i)=>[h,v[i]])));
const number=x=>x===''||x==null?null:Number(x);const updateFields=(q,estimate)=>({...estimate,modeledValue:!q.evidence.valuation,valuationEur:q.evidence.valuation?.eur??null,valuationDate:q.evidence.valuation?.date??null,currentStarts:q.evidence.current?.starts??null,currentMinutes:q.evidence.current?.minutes??null,currentAppearances:q.evidence.current?.appearances??null,priorMinutes:q.evidence.historical?.minutes??null,participationConfidence:q.evidence.participationConfidence,sourceEvidenceBand:q.evidence.band});
const changes=[];
for(const r of reviews){
 const old=byKey.get(r.key),prior=eByKey.get(r.key);assert(old&&prior&&old.confidence==='insufficient-evidence'&&old.verifiedDebut);
 const q={...prior,currentUsage:{asOf:r.usageAsOf,minutes:number(r.usageMin),starts:number(r.usageStarts),appearances:number(r.usageApps),match:'reviewed-club-profile',source:r.sources.split('|')[0]},p2d4UsageReview:{sources:r.sources.split('|'),note:r.note,cutoff:asOf,minimum:true}};
 q.evidence=assessOpeningEvidence(q,asOf);const estimate=estimateOpeningV2(q,asOf);
 const row={...old,...updateFields(q,estimate),source:'P2D4 individually reviewed competitive participation; provisional'};
 assert(!estimate.releaseHold&&estimate.confidence==='participation-only');byKey.set(r.key,row);eByKey.set(r.key,q);changes.push({key:r.key,name:row.name,before:old.overall,after:row.overall,confidence:row.confidence,uncertainty:row.uncertainty,evidence:q.p2d4UsageReview});
}
// Estimate loan/registry OVRs against neutral non-playable context, never parent league or reputation.
const loanRatings=[];
for(const r of ledger.rows){
 const key=r.rosterKey??r.personId;
 const usageSourceIndex={'Bradley Burrowes':2,'Shumaira Mheuka':1,'Luca Gunter':0,'Cathal McCarthy':1,'Arnau Solà':1};
 const q={key,club:r.currentClub,league:'external',name:r.name,position:r.position,birth:r.birth,aliases:r.name==='Shumaira Mheuka'?['Shim Mheuka']:[],tmId:r.tmId,espnId:null,modeledValue:false,undatedValue:false,sourceValue:null,history:r.quotedEur?{match:'reviewed-club-profile',window:{end:'2026-07-06'},priorValue:{eur:r.quotedEur,date:r.quoteDate,source:'Frozen Transfermarkt archive; identity corroborated'},priorUsage:[]}:null,currentUsage:r.usageAsOf?{asOf:r.usageAsOf,minutes:r.usageMin,starts:r.usageStarts,appearances:r.usageApps,match:'reviewed-club-profile',source:r.sources[usageSourceIndex[r.name]]}:null,seasonRosterMatch:'reviewed-club-profile',historicalMatch:r.tmId?'reviewed-club-profile':'unmatched',birthEvidence:{source:r.sources.at(-1),date:asOf,match:'reviewed exact name and DOB'},registrationReview:r,seniorProof:{key,source:r.sources[0],evidence:r.evidence},reserveAffiliation:r.affiliation,ratingContextLeague:'external'};
 q.evidence=assessOpeningEvidence(q,asOf);const estimate=estimateOpeningV2(q,asOf);
 const row={key,league:'external',club:q.club,name:q.name,position:q.position,birth:q.birth,old:null,oldOtherLeague:null,p2a:null,...updateFields(q,estimate),delta:null,identityMatch:q.seasonRosterMatch,source:'P2D4 registration review',verifiedDebut:true,reserveAffiliation:q.reserveAffiliation,ratingContextLeague:'external',allowRuntimeIntake:false};
 assert(!estimate.releaseHold);loanRatings.push({...row,personId:r.personId,owner:r.owner,currentClub:r.currentClub,projection:r.projection,activeLoan:r.activeLoan,valuationSource:q.evidence.valuation?.source??null});
 if(r.projection==='primary-candidate-addition'){
  assert(!byKey.has(key)&&!e.rows.some(x=>x.tmId===r.tmId||x.history?.tmId===r.tmId));const candidate={...row,league:'premier-league'};
  byKey.set(key,candidate);eByKey.set(key,{...q,league:'premier-league'});const [cl,n]=key.split(':');
  assert(!g.admittedByClub[cl].includes(n));g.admittedByClub[cl].push(n);g.admittedByClub[cl].sort();g.admittedCount++;g.sourceRows++;
 }
}
const rows=[...byKey.values()],eRows=[...eByKey.values()],admittedKeys=new Set(Object.entries(g.admittedByClub).flatMap(([cl,ns])=>ns.map(n=>cl+':'+n))),senior=rows.filter(r=>admittedKeys.has(r.key));
assert.equal(rows.length,4141);assert.equal(senior.length,4072);assert.equal(g.pendingCount,69);
const meta={...c.meta,scope:'P2D4 offline canonical primary candidate; one recalled loan addition and 5 evidence revisions; no runtime changes',p2d4:{priorCandidateSHA256:hash(base+'/P2D3-opening-candidate.json'),registrationSHA256:hash(dir+'/registration-ledger.json'),ratingReviewSHA256:hash(dir+'/rating-review.tsv'),addedRows:1,reviewedRatings:5}};
write('P2D4-opening-candidate',{meta,rows});write('P2D4-senior-opening-candidate',{meta:{...meta,eligibleRows:senior.length,pendingRows:g.pendingCount},rows:senior});
write('P2D4-evidence',{meta:{...e.meta,version:'opening-evidence-p2d4',p2d4:meta.p2d4},rows:eRows});
g.evidenceSHA256=hash(dir+'/P2D4-evidence.json');write('senior-debut-eligibility',g);
write('registration-ratings',loanRatings);write('rating-review-results',changes);
const byLeague={};const coverage=new Map();for(const r of rows){const v=byLeague[r.league]??={source:0,eligible:0,pending:0};v.source++;if(admittedKeys.has(r.key)){v.eligible++;const cl=coverage.get(r.club)??{n:0,gk:0};cl.n++;cl.gk+=Number(r.position==='GK');coverage.set(r.club,cl);}else v.pending++;}
assert.equal(coverage.size,142);assert([...coverage.values()].every(x=>x.n>=11&&x.gk>=2));
write('primary-summary',{...s,sourceRows:rows.length,eligibleRows:senior.length,pendingRows:g.pendingCount,addedP2D4:1,byLeague,productionReady:false});
console.log('Five ratings:',changes.map(r=>[r.name,r.before,r.after,r.confidence]));console.log('Ledger ratings:',loanRatings.map(r=>[r.name,r.overall,r.confidence]));
