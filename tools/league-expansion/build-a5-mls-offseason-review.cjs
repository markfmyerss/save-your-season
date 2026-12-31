'use strict';
// Review hints only. Exact club/name (or existing alias), no inferred identities,
// rights, registration changes, contracts or loan-clock edits.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const source=require('../../data/league-expansion/mls-offseason-decisions-a5.json');
// This is a dated A5.8 review. It replays against the squads it reviewed, before
// A5.9 moved any player, so its evidence links stay intact.
const reviewedCommit='4bed52e9669de9369cdb170e8930d8f6c66a39bc',reviewedSha='4a47612b72e7c56cf4016d21225d9d394a0dc783ea6dbcecb8fe073521f77a2d';
const candidateRaw=require('node:child_process').execFileSync('git',['show',reviewedCommit+':data/market-candidates/expansion-a5-candidate.json'],{cwd:root,maxBuffer:60*1024*1024});
require('node:assert/strict').equal(require('node:crypto').createHash('sha256').update(candidateRaw).digest('hex'),reviewedSha);
const candidate=JSON.parse(candidateRaw);
const output=path.join(root,'data/league-expansion/mls-offseason-review-a5.json');
const fold=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const adverse=new Set(['option-declined','out-of-contract','in-discussions','loan-ending','retired','decision-pending','purchase-option-exercised','transfer-announced','loan-term-announced']);
const role={D:'DEF',M:'MID',F:'FWD',GK:'GK'};
function build(d=source,c=candidate){
 const clubs=c.additionalMarketClubs.mls;
 const rows=clubs.flatMap(club=>c.externalPatch.clubs[club].map(p=>({
  personKey:p.key,club,name:p.name,position:p.position,openingLoan:p.expansion.loanRestricted===true,
  observations:[],review:'no-observation'
 })));
 const byKey=new Map(rows.map(r=>[r.personKey,r]));
 const unlinked=[];
 for(const club of d.clubs)for(const raw of club.observations){
  const o={...raw,url:raw.url??club.url};
  const matches=c.externalPatch.clubs[club.club].filter(p=>[p.name,...(p.aliases??[])].some(n=>fold(n)===fold(o.name)));
  if(matches.length!==1){unlinked.push({club:club.club,...o,reason:matches.length?'ambiguous-name':'no-exact-name',possibleKeys:matches.map(p=>p.key)});continue;}
  const row=byKey.get(matches[0].key);
  const positionMatches=o.position===null?null:o.position.split('/').some(k=>role[k]===row.position);
  row.observations.push({...o,positionMatches});
 }
 for(const r of rows){
  if(r.openingLoan||r.observations.some(o=>adverse.has(o.status)||o.positionMatches===false))r.review='priority-review';
  else if(r.observations.length)r.review='term-reference-only';
 }
 return {schema:1,active:false,observedOn:d.observedOn,candidateVersion:c.version,autoApprove:false,
  scope:'Exact club and folded name/recorded alias are review hints, not identity proof. All opening loans require reconciliation; unlinked observations remain visible. No observation is not clearance.',
  summary:{clubs:clubs.length,candidateRows:rows.length,observations:d.clubs.reduce((n,x)=>n+x.observations.length,0),linkedObservations:rows.reduce((n,r)=>n+r.observations.length,0),unlinkedObservations:unlinked.length,withObservations:rows.filter(r=>r.observations.length).length,priorityReview:rows.filter(r=>r.review==='priority-review').length,termReferenceOnly:rows.filter(r=>r.review==='term-reference-only').length,noObservation:rows.filter(r=>r.review==='no-observation').length,openingLoans:rows.filter(r=>r.openingLoan).length},
  rows,unlinked};
}
if(require.main===module){const data=build();fs.writeFileSync(process.argv[2]??output,JSON.stringify(data,null,2)+'\n');console.log(data.summary);}
module.exports={build,fold,candidate};
