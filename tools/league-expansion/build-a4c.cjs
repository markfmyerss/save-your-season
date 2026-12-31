'use strict';
// Compile a rehearsal of runtime-shaped rows; this artifact is NOT approved
// for loading, admission or publication. No source URLs/raw reports in rows.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto'), assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'../..'), DIR=path.join(ROOT,'data/league-expansion');
const hashes={};
function read(file,root=DIR){
 const raw=fs.readFileSync(path.join(root,file)); hashes[file]=crypto.createHash('sha256').update(raw).digest('hex'); return raw.toString('utf8');
}
const a3=JSON.parse(read(process.env.EXPANSION_RATINGS??'ratings-values-a3.json')),a4a=JSON.parse(read(process.env.EXPANSION_FINANCE??'finance-a4a.json')),
 a4b=JSON.parse(read('mls-policy-a4b.json')),a2d=JSON.parse(read('identity-reconciliation-a2d.json'));
const ctx=vm.createContext({});
for(const f of ['p2-opening-data.js','p2-external-data.js'])vm.runInContext(read(f,ROOT),ctx);
const [primary,external]=vm.runInContext('[p2OpeningData,p2ExternalData]',ctx);
const oldByKey=new Map(Object.values(external.clubs).flat().map(r=>[r.key,r]));
const primaryKeys=new Set([...Object.values(primary.clubs).flat().map(r=>r[0]),...primary.denied.map(r=>r[1])]);
const ratedKeys=new Set(a3.players.map(p=>p.personKey)),fByKey=new Map(a4a.players.map(p=>[p.personKey,p])),
 idByKey=new Map(a2d.people.map(p=>[p.personKey,p])),mlsByKey=new Map(a4b.players.map(p=>[p.personKey,p]));
// A5 only: owner-reviewed loan return clock. Absent for the historical A4C build.
const loanTerms=process.env.EXPANSION_LOANS?new Map(JSON.parse(read(process.env.EXPANSION_LOANS,__dirname)).rows.map(r=>[r.personKey,r])):null;
// Owner-approved display only. Never turn a month reference into an exact date.
const showContractMonths=process.env.EXPANSION_CONTRACT_MONTHS==='approved';
const displayMonthKinds=new Set(['estimated-month-archive','published-month-proxy','published-term-month']);
// A5 owner price approval is a separate overlay: preserve immutable evidence
// and existing wage references (a higher game value is not a new salary).
const priceDecision=process.env.EXPANSION_PRICE_DECISIONS?JSON.parse(read(process.env.EXPANSION_PRICE_DECISIONS,__dirname)):null;
const approvedPrices=new Map((priceDecision?.approved??[]).map(r=>[r.personKey,r]));
if(priceDecision){assert.equal(priceDecision.schema,1);assert.equal(approvedPrices.size,priceDecision.approved.length);}
const usedPrices=new Set();
const holdProfiles=[],holdIndexes=new Map();
function holdProfile(reasons){const k=JSON.stringify([...new Set(reasons)].sort());if(!holdIndexes.has(k)){holdIndexes.set(k,holdProfiles.length);holdProfiles.push(JSON.parse(k));}return holdIndexes.get(k);}
const clubs={},clubFinance={},cohorts={'liga-portugal':[],eredivisie:[],mls:[]};
const {gbpPerEur,gbpPerUsd}=a4a.currency,round=(n,d=3)=>Number(n.toFixed(d));
for(const [club,cf] of Object.entries(a4a.clubs)){
 assert(!Object.hasOwn(primary.clubs,club));assert(cohorts[cf.leagueId]);cohorts[cf.leagueId].push(club);clubs[club]=[];
}
for(const p of a3.players){
 const f=fByKey.get(p.personKey),id=idByKey.get(p.personKey),m=mlsByKey.get(p.personKey),old=oldByKey.get(p.existingKey);
 assert(f&&id&&clubs[p.club]);assert.equal(f.club,p.club);assert.equal(f.overall,p.overall);assert.equal(f.potential,p.potential);
 assert(!primaryKeys.has(p.personKey));assert(!oldByKey.has(p.personKey)||p.existingKey===p.personKey);
 if(p.existingKey){assert(old&&p.existingKey===p.personKey);assert.equal(old.club,p.club);if(p.evidence.old?.reviewSource)assert.equal(p.overall,p.evidence.old.overall);}
 const mlsRoster=m??p.mlsRoster;
 if(p.leagueId==='mls')assert(mlsRoster);
 const approvedPrice=approvedPrices.get(p.personKey);
 if(approvedPrice){
  assert.equal(approvedPrice.name,p.name);assert.equal(approvedPrice.overall,p.overall);assert.equal(approvedPrice.potential,p.potential);
  assert.equal(approvedPrice.previousEur,p.valuation.eur);assert.equal(approvedPrice.approvedEur,f.proposedValueEur);
  assert.equal(approvedPrice.approvedEur,f.gameValueEur);assert(Number.isSafeInteger(approvedPrice.approvedEur)&&approvedPrice.approvedEur>0);
  usedPrices.add(p.personKey);
 }
 const valueEur=approvedPrice?.approvedEur??p.valuation.eur;
 const loan=p.loan?{owner:p.loan.owner,borrower:p.loan.borrower,endExact:p.loan.endExact??null,term:p.loan.term??null}:null;
 if(loan&&loanTerms){
  const t=loanTerms.get(p.personKey);assert(t&&t.borrower===p.club&&t.publishedOwner===p.loan.owner);
  if(loan.endExact)assert.equal(t.end,loan.endExact);
  loan.clock={end:t.end,estimated:t.estimated,owner:t.owner,ownerTracked:t.ownerTracked};
 }
 // P2 external row shape, with additional pinned expansion policy fields.
 // Old raw review OVRs remain in original external data; this rehearsal
 // contains staged reviewed/calibrated OVRs, never reapplies old overlays.
 const row={key:p.personKey,club:p.club,name:p.name,birth:p.birthDate,position:p.position,tm:p.tmId==null?null:String(p.tmId),
  aliases:[...new Set([...(old?.aliases??[]),...(old&&old.name!==p.name?[old.name]:[])])],
  overall:p.overall,valueEur,confidence:p.overallConfidence,recruit:false,kind:'expansion',
  contractExpiry:null,contractSource:null,
  expansion:{leagueId:p.leagueId,role:p.role,potential:p.potential,existingKey:p.existingKey,
    valueGbpReference:Math.round(valueEur*gbpPerEur),priceProposalPending:f.proposedValueEur!==null&&!approvedPrice,
    ...(approvedPrice?{priceReview:{status:'owner-approved-gameplay-estimate',previousEur:approvedPrice.previousEur}}:{}),
    weeklyGbpReference:f.wage.weeklyGbpReference,wageReferenceKind:f.wage.kind,
    wageSourceAsOf:f.wage.sourceAsOf,
    rightsClub:f.rightsClub,ownershipState:f.ownershipState,contractStatus:f.contract.status,
    contractExpiryExactReference:f.contract.expiryExact,contractExpiryMonthReference:f.contract.expiryMonth,
    contractTermReference:f.contract.announcedTerm,loan,loanRestricted:f.loanRestricted,
    ...(showContractMonths&&!f.loanRestricted&&displayMonthKinds.has(f.contract.status)&&/^\d{4}-(0[1-9]|1[0-2])$/.test(f.contract.expiryMonth??'')?{contractMonthDisplay:{month:f.contract.expiryMonth,kind:f.contract.status}}:{}),
    releaseApproved:false,
    holdProfile:holdProfile([...f.marketHoldReasons.filter(r=>!approvedPrice||r!=='A4A-prospect-price-review'),'A4C-candidate-not-approved']),
    ...(mlsRoster?{observedRosterCategory:mlsRoster.observedRosterCategory,observedDesignations:mlsRoster.observedDesignations}:{}),
    // Official club page only (A5 additions); the market gate reads it.
    ...(p.clubAnnouncement?{clubAnnouncement:p.clubAnnouncement}:{}),
  }};
 clubs[p.club].push(row);
}
assert.equal(ratedKeys.size,a3.players.length);assert.equal(usedPrices.size,approvedPrices.size);
const withheldLegacyExternalKeys=[];
for(const [club,rows] of Object.entries(external.clubs))if(Object.hasOwn(clubs,club))
 for(const r of rows)if(!ratedKeys.has(r.key)){assert.equal(r.recruit,false);withheldLegacyExternalKeys.push(r.key);}
for(const [club,cf] of Object.entries(a4a.clubs)){
 const rows=clubs[club],notLoan=rows.filter(r=>!r.expansion.loanRestricted),value=notLoan.reduce((s,r)=>s+r.valueEur,0)*gbpPerEur/1e6;
 const weight=Math.max(0,Math.min(1,(cf.top11Overall-73)/7));
 const blend=(lo,hi)=>round(lo*(1-weight)+hi*weight);
 // Preserve the A4A formula; only the owner-approved price overlay may enter it.
 const reference=cf.leagueId==='mls'?null:{
   januaryGbpMillions:blend(Math.max(.5,value*.025),round(Math.max(2,Math.min(60,value*.075)))),
   summerGbpMillions:blend(Math.max(1,value*.08),round(Math.max(5,Math.min(150,value*.18))))};
 clubFinance[club]={leagueId:cf.leagueId,displayCurrency:cf.displayCurrency,ratedCount:rows.length,
  coverageHolds:cf.coverageHolds,nonLoanRatedValueGbpMillions:round(value,6),
  unapprovedBudgetReference:reference,
  unapprovedWageCapReferenceGbp:cf.wages.proposedRecruitmentWageCapGbp,
  unapprovedWageRoomReferenceGbp:cf.wages.proposedRecruitmentWageRoomGbp,
  openingWalletGbpMillions:null,wageRoomGbp:null,wageCapGbp:null,
  currentCashUsd:null,currentGamUsd:null,currentSalaryBudgetRoomUsd:null,releaseApproved:false,cpuRecruit:false};
}
for(const l of Object.values(cohorts))l.sort();
const result={schema:'sys-expansion-candidate-v1',version:process.env.EXPANSION_CANDIDATE??'p2-market-expansion-a4c-candidate',baseVersion:'p2e6-opening-v3-positional',
 releaseApproved:false,selectable:false,liveSquads:false,asOf:a3.asOf,inputs:hashes,
 unverifiedDefaults:{currentSalaryVerified:false,currentRightsVerified:false,currentContractVerified:false,currentWagePayer:null,currentCapChargeUsd:null},
 currency:{asOf:a4a.currency.asOf,internal:'GBP',gbpPerEur,gbpPerUsd,usdPerEur:a4a.currency.usdPerEur},
 additionalMarketClubs:cohorts,externalPatch:{clubs,withheldLegacyExternalKeys:withheldLegacyExternalKeys.sort()},
 clubFinance,holdProfiles,summary:{clubs:66,players:a3.players.length,reusedExternalKeys:a3.players.filter(p=>p.existingKey).length,
  withheldLegacyExternalKeys:withheldLegacyExternalKeys.length,pendingPriceProposals:Object.values(clubs).flat().filter(r=>r.expansion.priceProposalPending).length,
  recruitable:0,activeBudgets:0}};
const output=process.argv[2]??path.join(ROOT,'data/market-candidates/expansion-a4c-candidate.json');
// One roster entry per line makes review/diff feasible without embedding raw reports.
const pretty=JSON.stringify(result,null,2);
const serialized=pretty.replace(/\n {8}\{\n[\s\S]*?\n {8}\}(?=,?\n)/g,m=>'\n        '+JSON.stringify(JSON.parse(m)));
fs.writeFileSync(output,serialized+'\n');
console.log(JSON.stringify(result.summary));
