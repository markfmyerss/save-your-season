#!/usr/bin/env node
'use strict';
// No runtime imports or admission. Keep the approved depth supplement and
// evidence-inclusive follow-up ledger separate from the immutable A5 baseline.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const DIR=path.resolve(__dirname,'../../data/league-expansion'),read=p=>JSON.parse(fs.readFileSync(p)),d=f=>path.join(DIR,f),t=f=>path.join(__dirname,f),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const files=[d('mls-depth-review-a5.json'),t('a5-mls-depth-decision.json'),d('mls-a2c.json'),d('identity-reconciliation-a2d.json'),d('ratings-values-a5-terms.json'),t('a5-mls-depth-followup-evidence.json')], [review,decision,cohort,a2d,ratings,follow]=files.map(read);
const basefile=path.resolve(DIR,'../market-candidates/expansion-a5-candidate.json'),base=read(basefile);
assert.equal(sha(files[0]),decision.proposalSha256);assert.equal(base.releaseApproved,false);
const norm=s=>s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const source=new Map(cohort.players.map(p=>[p.candidateId,p])),people=new Map(a2d.people.map(p=>[p.personKey,p])),obs=new Map(a2d.observations.map(p=>[p.candidateId,p]));
const rated=new Set(ratings.players.map(p=>p.personKey)),oldRows=Object.values(base.externalPatch.clubs).flat(),oldKeys=new Set(oldRows.map(r=>r.key)),oldTm=new Set(oldRows.filter(r=>r.tm).map(r=>String(r.tm)));
const priorProposals=review.rows.filter(r=>!r.rightsReview);
assert.equal(priorProposals.length,31);assert.equal(decision.approved.length,31);
const approvedRows=priorProposals.map((r,i)=>{
 const a=decision.approved[i],o=source.get(r.candidateId),p=people.get(r.personKey);
 assert.deepEqual(a,{personKey:r.personKey,candidateId:r.candidateId,name:r.name,club:r.club,overall:r.overall,potential:r.proposedPotential,valueEur:r.proposedValue.eur});
 assert(!rated.has(r.personKey)&&!oldKeys.has(r.personKey));assert(!r.tmId||!oldTm.has(String(r.tmId)));
 assert.equal(p.registeredClub,r.club);assert(!p.loan&&!o.official.onLoan&&!o.official.playerStatuses.includes('Loaned Out'));
 assert(!p.existingKeys.length&&!p.possibleNameOnlyKeys.length);
 return {...r,status:'owner-approved-rated-supplement-registration-held',overallConfidence:'owner-approved-editorial-estimate',approval:decision.decidedOn,
  currentRegistrationVerified:false,rightsClub:null,ownershipState:'club-retention-reported-current-rights-unverified',
  contractExpiry:null,recruit:false,releaseApproved:false};
});
const approved={schema:1,active:false,releaseApproved:false,status:'APPROVED-RATINGS-INACTIVE-SUPPLEMENT',sourceCandidate:base.version,sourceCandidateSha256:sha(basefile),decisionSha256:sha(files[1]),scope:'Adds 31 approved ratings to inactive squad-depth supplement only. No admission, exact contract, current salary, rights declaration, or simulation change. Existing candidate remains pinned pending current registration check.',rows:approvedRows,
 summary:{baseRated:530,approvedSupplement:31,combinedRated:561,combinedAllLeagues:1496,registeredOrRecruitableNew:0}};
const all=Object.entries(review.clubs).flatMap(([club,c])=>c.otherHints.map(h=>({...h,club})));
assert.equal(all.length,147);assert.equal(new Set(all.map(h=>h.candidateId)).size,147);
const match=new Map(all.map(h=>[norm(h.name),h]));assert.equal(match.size,147);
const e=new Map();for(const [name,competition,playedFor,season,appearances,minutes,url,overall] of follow.performance){
 const h=match.get(norm(name));assert(h,name);assert(!e.has(h.candidateId));assert(appearances>0&&Number.isInteger(appearances));assert(minutes===null||minutes>0);assert(url.startsWith('https://'));e.set(h.candidateId,{competition,playedFor,season,appearances,minutes,source:url,proposedOverall:overall});
}
const extra=new Map();for(const [name,kind,note,url] of follow.additionalHolds){const h=match.get(norm(name));assert(h,name);assert(!extra.has(h.candidateId));extra.set(h.candidateId,{kind,note,source:url});}
const allowed=new Set(['no-confirmed-senior-appearance','official-only-no-current-espn-corroboration','mls-unclassified-roster-slot','position-disagreement']);
const posEvidence=new Map();for(const [name,position,note,url,overall] of follow.positionFindings??[]){const h=match.get(norm(name));assert(h&&h.flags.includes('position-disagreement'));assert(['DEF','MID','FWD','GK'].includes(position));assert(url.startsWith('https://'));assert(!posEvidence.has(h.candidateId));posEvidence.set(h.candidateId,{proposedPosition:position,note,source:url,preliminaryOverall:overall});}
const {model,age}=require('./a5-model.cjs'),{valuation}=require('./a5-mls-depth-valuation.cjs');
const rows=all.map(h=>{
 const r=source.get(h.candidateId),p=people.get(h.personKey),o=obs.get(h.candidateId);assert(r?.official&&p&&o);assert.equal(r.name,h.name);assert.equal(r.club,h.club);assert.equal(o.personKey,h.personKey);
 const newEvidence=e.get(h.candidateId)??null,extraHold=extra.get(h.candidateId)??null;
 const es=r.espn,espnEvidence=es?.appearances>0&&String(es.defaultTeamId)===String(cohort.clubs[h.club].espnId)&&es.active===true&&es.birthDate===r.birthDate?{source:cohort.clubs[h.club].espnSource,espnId:es.espnId,season:2026,appearances:es.appearances,subIns:es.subIns??null,goals:es.goals??null,assists:es.assists??null,kind:'archived-ESPN-roster-appearance-field-not-verified-regular-season-total'}:null;
 const positionSources={officialRoster:r.official.position,officialProfile:r.official.profilePosition,espn:es?.position??null,historical:r.historic?.group??null};
 const unresolvedIdentity=p.identityState!=='exact-source-identity'||!r.birthDate||p.existingKeys.length>0||p.possibleNameOnlyKeys.length>0||p.candidateIds.length!==1||h.flags.some(f=>/identity|birth|unmerged|catalogue/.test(f))||rated.has(h.personKey)||oldKeys.has(h.personKey)||r.tmId&&oldTm.has(String(r.tmId));
 const rights=!!p.loan||p.registeredClub!==h.club||r.official.onLoan||r.official.playerStatuses.includes('Loaned Out')||h.flags.some(f=>!allowed.has(f))||extraHold?.kind==='rights-review';
 const pos=h.flags.includes('position-disagreement')||positionSources.officialRoster!==positionSources.officialProfile;
 const evidence=!!newEvidence||!!espnEvidence;
 let status=unresolvedIdentity?'identity-review':rights?'rights-registration-review':pos?'position-review':extraHold?'specific-evidence-hold':evidence?'performance-evidence-ready-for-rating-review':'performance-research-pending';
 // The ESPN count is retained even when a conflicting position or loan makes
 // it unusable for admission. No unsupported OVR is generated from count alone.
 const preliminaryOverall=status==='performance-evidence-ready-for-rating-review'?newEvidence?.proposedOverall??null:null;
 const proposedRatings=preliminaryOverall===null?null:(()=>{
  assert(Number.isInteger(preliminaryOverall)&&preliminaryOverall>=55&&preliminaryOverall<=80);
  const identity={personKey:h.personKey,leagueId:'mls',club:h.club,position:h.position,age:age(r.birthDate),overall:preliminaryOverall};
  // No reserve or historic minutes may enter the senior-usage term.
  const potential=Math.round(model.careerPotentialOverall(preliminaryOverall,identity.age,h.position,h.personKey,{}));
  const dated=r.datedValuation?{date:r.datedValuation.date,eur:Number(r.datedValuation.market_value_in_eur)}:null;
  return {overall:preliminaryOverall,potential,valuation:valuation(identity,dated),datedValue:dated,confidence:'editorial-review-required'};
 })();
 return {...h,birthDate:r.birthDate,tmId:r.tmId??null,identitySource:r.official.url,canonicalClub:p.registeredClub,identityState:p.identityState,priorLoan:p.loan??null,
  positionSources,positionFollowup:posEvidence.get(h.candidateId)??null,espnEvidence,newPerformanceEvidence:newEvidence,extraHold,status,preliminaryOverall,proposedRatings,
  statusNote:status==='performance-evidence-ready-for-rating-review'?'Performance corroborated; still requires OVR/POT/value, current registration and owner review before intake.':status==='performance-research-pending'?'No positive competitive appearance established in reviewed sources. Further individual public research required.':'Existing or newly identified hold retained; evidence does not resolve it.',
  currentRegistrationVerified:false,contractExpiry:null,recruit:false};
});
const counts={};for(const r of rows)counts[r.status]=(counts[r.status]??0)+1;
const out={schema:1,active:false,status:'PARTIAL-EVIDENCE-INVESTIGATION-NOT-ADMITTED',asOf:follow.reviewedOn,inputs:Object.fromEntries(files.map(f=>[path.basename(f),sha(f)])),
 summary:{investigatedAgainstExistingRecords:rows.length,newIndividualPerformanceEvidence:e.size,archivedEspnAppearanceEvidence:rows.filter(r=>r.espnEvidence).length,anyPositivePerformanceEvidence:rows.filter(r=>r.espnEvidence||r.newPerformanceEvidence).length,preliminaryOverall:rows.filter(r=>r.preliminaryOverall!==null).length,positionFollowup:posEvidence.size,counts},rows};
assert.equal(Object.values(counts).reduce((s,n)=>s+n,0),147);
fs.writeFileSync(process.argv[2]??d('mls-depth-approved-a5.json'),JSON.stringify(approved,null,2)+'\n');
fs.writeFileSync(process.argv[3]??d('mls-depth-followup-a5.json'),JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify(out.summary,null,2));console.log('Approved supplement:',approved.summary);console.log('Further evidence needed:',rows.filter(r=>r.status==='performance-research-pending').map(r=>r.name).join('; '));
