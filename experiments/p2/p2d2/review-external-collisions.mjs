/** Correct the five material provider/name collision cases without touching the frozen external roster. */
import fs from 'node:fs';import assert from 'node:assert/strict';
const root=process.argv[2]??'p2-work',dir=root+'/p2d2',prev=root+'/p2d';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(p,v)=>fs.writeFileSync(dir+'/'+p+'.json',JSON.stringify(v,null,2)+'\n');
const raw=read(prev+'/external-audit-input.json'),base=read(prev+'/external-archive-debut-audit.json'),extra=read(prev+'/external-goal-proofs.json'),review=read(dir+'/external-identity-review.json');
const by=new Map(raw.rows.map(r=>[r.key,r])),positive=new Map([...base.confirmed,...extra].map(r=>[r.key,r]));
for(const r of review.rows){
 const old=by.get(r.key);assert(old&&old.birth===r.oldBirth&&old.position===r.oldPosition&&old.espnId===r.oldEspnId);assert(r.sources.every(s=>s.startsWith('https://')));
 if(r.discardArchiveProof)assert(positive.delete(r.key));else assert(!positive.has(r.key));
 if(r.status==='positive-senior-proof')positive.set(r.key,{key:r.key,source:'reviewed independent identity / senior appearance proof',date:review.asOf,identity:{birth:r.birth,position:r.position},sourceUrls:r.sources,evidence:r.finding});
}
const reviewed=new Map(review.rows.map(r=>[r.key,r]));
const rows=raw.rows.map(old=>{const r=reviewed.get(old.key);return r?{...old,position:r.position,birth:r.birth,espnId:null,id:null,oldEspnId:old.espnId,identityReview:r}:old;});
const byClub=new Map();
for(const r of rows){const v=byClub.get(r.club)??{club:r.club,rows:0,confirmed:0,keepers:0};v.rows++;if(positive.has(r.key)){v.confirmed++;if(r.position==='GK')v.keepers++;}byClub.set(r.club,v);}
const summary={asOf:review.asOf,sourceRows:rows.length,priorPositive:base.confirmed.length+extra.length,positiveEvidence:positive.size,unverified:rows.length-positive.size,identityCorrections:review.rows.length,positiveAfterCorrection:review.rows.filter(r=>r.status==='positive-senior-proof').length,namesakeProofsRevoked:review.rows.filter(r=>r.discardArchiveProof).length,clubsBelow11Or2GK:[...byClub.values()].filter(c=>c.confirmed<11||c.keepers<2).length,productionReady:false};
assert.equal(summary.positiveEvidence,1857);assert.equal(summary.unverified,4031);assert.equal(summary.sourceRows,5888);
write('external-corrected-source-overlay',{meta:{asOf:review.asOf,scope:'offline namesake corrections; external evidence audit not production-ready'},rows:review.rows});
write('external-corrected-proof-summary',summary);
write('external-corrected-positive-proofs',[...positive.values()]);
console.log(summary);
