/** P2D2 only: append 16 verified registered, senior-eligible players with independent v2 provisional OVR. */
import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {assessOpeningEvidence} from '../opening-evidence-policy.mjs';
import {estimateOpeningV2} from '../p2c2/opening-rating-v2-candidate.mjs';
const root=process.argv[2]??'p2-work',dir=root+'/p2d2',base=root+'/p2c4';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(p,x)=>fs.writeFileSync(dir+'/'+p+'.json',JSON.stringify(x,null,2)+'\n');
const check=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const c=read(base+'/P2C4-opening-candidate.json'),e=read(base+'/P2C4-evidence.json'),g=read(base+'/senior-debut-eligibility.json'),s=read(base+'/senior-debut-summary.json');
const input=read(dir+'/cpu-additions-input.json'),reg=read(dir+'/cpu-registration-review.json');
assert.equal(c.meta.cutoff,input.meta.asOf);assert.equal(input.rows.length,16);
const existing=new Set(c.rows.map(r=>r.key)),ids=new Set(e.rows.flatMap(r=>[r.tmId,r.history?.tmId]).filter(Boolean));const regKeys=new Set(reg.additions.map(r=>r.key));
const additions=[],newEvidence=[];
for(const r of input.rows) {
 assert(!existing.has(r.key)&&regKeys.has(r.key)&&r.seniorProof&&r.registrationReview.source.startsWith('https://'));
 assert(!r.tmId||!ids.has(r.tmId));if(r.tmId)ids.add(r.tmId);existing.add(r.key);
 // Keep provider source IDs as unverified alternate-identity references; use canonical stable key and corroborated TM association.
 const q={...r,alternateEspnId:r.espnId,espnId:null};q.evidence=assessOpeningEvidence(q,input.meta.asOf);
 const estimate=estimateOpeningV2(q,input.meta.asOf);assert(!estimate.releaseHold&&Number.isInteger(estimate.overall));
 const row={key:q.key,league:q.league,club:q.club,name:q.name,position:q.position,birth:q.birth,old:null,oldOtherLeague:null,p2a:null,...estimate,delta:null,modeledValue:!q.evidence.valuation,valuationEur:q.evidence.valuation?.eur??null,valuationDate:q.evidence.valuation?.date??null,currentStarts:q.evidence.current?.starts??null,currentMinutes:q.evidence.current?.minutes??null,currentAppearances:q.evidence.current?.appearances??null,priorMinutes:q.evidence.historical?.minutes??null,participationConfidence:q.evidence.participationConfidence,sourceEvidenceBand:q.evidence.band,identityMatch:q.seasonRosterMatch,source:'P2D2 reviewed CPU addition',verifiedDebut:true};
 additions.push(row);newEvidence.push(q);
}
const [rows,eRows]=[[...c.rows,...additions],[...e.rows,...newEvidence]];
const admitted=structuredClone(g);admitted.sourceRows=rows.length;admitted.admittedCount+=additions.length;admitted.productionReady=false;
for(const r of additions){const [club,name]=r.key.split(':');assert(admitted.admittedByClub[club]&&!admitted.admittedByClub[club].includes(name));admitted.admittedByClub[club].push(name);admitted.admittedByClub[club].sort();}
const admittedKeys=new Set(Object.entries(admitted.admittedByClub).flatMap(([cl,ns])=>ns.map(n=>cl+':'+n)));
const senior=rows.filter(r=>admittedKeys.has(r.key));
assert.equal(senior.length,4042);assert.equal(rows.length,4111);assert.equal(admitted.pendingCount,69);
const coverage=new Map();for(const r of senior){const v=coverage.get(r.club)??{rows:0,keepers:0};v.rows++;if(r.position==='GK')v.keepers++;coverage.set(r.club,v);}
assert.equal(coverage.size,142);assert([...coverage.values()].every(x=>x.rows>=11&&x.keepers>=2));
const meta={...c.meta,scope:'P2D2 offline canonical primary candidate incl 16 reviewed additions; no runtime changes',p2d2:{priorCandidateSHA256:check(base+'/P2C4-opening-candidate.json'),addedRows:16,reviewSHA256:check(dir+'/cpu-registration-review.json'),newPlayerInputSHA256:check(dir+'/cpu-additions-input.json')}};
write('P2D2-opening-candidate',{meta,rows});write('P2D2-senior-opening-candidate',{meta:{...meta,eligibleRows:senior.length,pendingRows:69},rows:senior});write('P2D2-evidence',{meta:{...e.meta,version:'opening-evidence-p2d2',p2d2:meta.p2d2},rows:eRows});
admitted.evidenceSHA256=check(dir+'/P2D2-evidence.json');write('senior-debut-eligibility',admitted);write('new-player-ratings',additions);
write('primary-summary',{...s,sourceRows:rows.length,eligibleRows:senior.length,pendingRows:admitted.pendingCount,addedP2D2:16,byLeague:{...s.byLeague,'premier-league':{...s.byLeague['premier-league'],source:s.byLeague['premier-league'].source+16,eligible:s.byLeague['premier-league'].eligible+16}},productionReady:false});
console.log(additions.map(r=>[r.name,r.club,r.position,r.overall,r.confidence,r.valuationEur]));
