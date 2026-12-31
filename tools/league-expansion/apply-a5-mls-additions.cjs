#!/usr/bin/env node
'use strict';
// Append the 126 MLS players, two loan-return goalkeepers and six re-checked holds the owner approved for the inactive draft on
// 2026-12-31 (A5-MLS-ADDITIONS-PROPOSAL.md). Earlier rows are untouched.
// Usage: apply-a5-mls-additions.cjs [ratings-output.json]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const DIR=path.resolve(__dirname,'../../data/league-expansion');
const names={base:'ratings-values-a5-terms.json',depth:'mls-depth-approved-a5.json',position:'mls-depth-position-approved-a5.json',followup:'mls-depth-followup-approved-a5.json',keepers:'mls-depth-goalkeeper-rights-a5.json',outfield:'mls-depth-outfield-rights-a5.json',cohort:'mls-a2c.json',review:'mls-depth-review-a5.json'};
const raw=Object.fromEntries(Object.entries(names).map(([k,f])=>[k,fs.readFileSync(path.join(DIR,f))]));
raw.returns=fs.readFileSync(path.join(__dirname,'a5-mls-loan-return-decision.json'));
raw.ledger=fs.readFileSync(path.join(DIR,'mls-depth-followup-a5.json'));
raw.recheck=fs.readFileSync(path.join(__dirname,'a5-mls-recheck-decision.json'));
const data=Object.fromEntries(Object.entries(raw).map(([k,b])=>[k,JSON.parse(b)]));
// The two loan-return keepers keep their reviewed proposal; the decision must match it exactly.
const listed=o=>Array.isArray(o)?o.flatMap(listed):o&&typeof o==='object'?[o,...Object.values(o).flatMap(listed)]:[];
const returns=data.returns.approved.map(c=>{const p=listed(data.review).find(r=>r.personKey===c.personKey&&r.proposedValue);
 assert(p,c.name);assert.deepEqual([p.name,p.club,p.overall,p.proposedPotential,p.proposedValue.eur],[c.name,c.club,c.overall,c.potential,c.valueEur]);return p;});
// Re-checked holds: rating and potential are the owner's decision; value replays the depth valuation.
const {model,age}=require('./a5-model.cjs'),{valuation:valueOf}=require('./a5-mls-depth-valuation.cjs');
const rechecked=data.recheck.approved.map(c=>{const r=data.ledger.rows.find(x=>x.personKey===c.personKey);
 assert(r&&r.status==='rights-registration-review',c.name);assert.deepEqual([r.name,r.club],[c.name,c.club]);
 const years=age(r.birthDate),dated=data.cohort.players.find(p=>p.candidateId===r.candidateId)?.datedValuation;
 const valuation=valueOf({personKey:r.personKey,position:r.position,age:years,overall:c.overall,club:c.club,leagueId:'mls'},dated?{date:dated.date,eur:Number(dated.market_value_in_eur)}:null);
 assert.equal(valuation.eur,c.valueEur,c.name);assert.equal(Math.round(model.careerPotentialOverall(c.overall,years,r.position,r.personKey)),c.potential,c.name);
 return {...r,age:years,overall:c.overall,potential:c.potential,proposedValue:valuation,overallConfidence:'owner-approved-editorial-estimate'};});
const approved=[...['depth','position','followup'].flatMap(k=>data[k].rows),...returns,...rechecked];assert.equal(approved.length,134);
const sources=new Map([...data.keepers.rows.map(r=>[r.personKey,r.publicEvidence.rosterSource]),...data.outfield.rows.map(r=>[r.personKey,r.source]),...data.returns.approved.map(r=>[r.personKey,r.source]),...data.recheck.approved.map(r=>[r.personKey,r.source])]);
const cohort=new Map(data.cohort.players.map(p=>[p.candidateId,p]));
const have=new Set(data.base.players.flatMap(p=>[p.personKey,p.tmId&&'tm:'+p.tmId,p.name+'|'+p.birthDate]).filter(Boolean));
const added=approved.map(a=>{
 for(const k of [a.personKey,a.tmId&&'tm:'+a.tmId,a.name+'|'+a.birthDate].filter(Boolean)){assert(!have.has(k),'duplicate '+a.name);have.add(k);}
 const source=sources.get(a.personKey),official=cohort.get(a.candidateId)?.official??{};
 assert(source?.startsWith('https://'),'no club source for '+a.name);assert(data.base.clubContext[a.club],a.club);
 const potential=a.potential??a.proposedPotential,valuation=a.proposedRatings?.valuation??a.proposedValue;
 assert(Number.isInteger(a.overall)&&Number.isInteger(potential)&&potential>=a.overall&&valuation.eur>0,a.name);
 return {personKey:a.personKey,candidateId:a.candidateId,name:a.name,birthDate:a.birthDate,tmId:a.tmId??null,leagueId:'mls',club:a.club,position:a.position,role:a.position,existingKey:null,
  sourceIdentityState:'exact-source-identity',age:a.age??Math.floor((Date.parse(data.base.asOf)-Date.parse(a.birthDate))/31557600000),
  overall:a.overall,overallConfidence:a.overallConfidence??'participation-estimate',potential,valuation,evidence:{old:null,a5Addition:true},
  loan:null,ownershipState:'registration-corroborated-rights-unverified',rightsClub:null,contract:{status:'unverified',expiryExact:null,expiryMonth:null,announcedTerm:null},
  recruit:false,marketHoldReasons:['not-activated','contract-not-established'],reviewFlags:[],
  clubAnnouncement:{source,checkedOn:'2026-12-31'},mlsRoster:{observedRosterCategory:official.rosterCategory??null,observedDesignations:official.playerStatuses??[]}};
});
const hashes=Object.fromEntries(Object.entries(raw).map(([k,b])=>['a5Additions.'+k,crypto.createHash('sha256').update(b).digest('hex')]));
const out=path.resolve(process.argv[2]??path.join(DIR,'ratings-values-a5-mls.json'));
fs.writeFileSync(out,JSON.stringify({...data.base,methodVersion:data.base.methodVersion+'+mls-additions-1',sources:{...data.base.sources,...hashes},players:[...data.base.players,...added]},null,2)+'\n');
console.log(JSON.stringify({added:added.length,players:data.base.players.length+added.length}));
