// Version-scoped transfer-only expansion policy. No real roster, evidence,
// registry flag, budget or activation is loaded by this module.
const marketExpansionPolicy=(()=>{
'use strict';
const candidateVersion='p2-market-expansion-a4c-candidate';
const counts=Object.freeze({'liga-portugal':18,eredivisie:18,mls:30});
const baseVersion='p2e6-opening-v3-positional';
const fail=message=>{throw Error('Expansion profile: '+message);};
const money=n=>Number.isFinite(n)&&n>=0;
// How much evidence a release needs before a registered player can be signed.
// verified-only: current rights and contract individually confirmed (default).
// labeled-estimate: the published seven-league standard. An unknown contract or
// unconfirmed ownership is allowed and shown as unknown/estimated, while known
// loans, known different owners and unapproved rows stay blocked.
const admissionStandards=Object.freeze(['verified-only','labeled-estimate']);
const usesEstimates=profile=>profile?.admissionStandard==='labeled-estimate';
// Game rules for how computer clubs move players between these leagues. They
// are gameplay estimates, not real budgets, allocation money or quotas: every
// deal still passes the ordinary squad, fee, wage, consent and cover checks.
// Active only when a release sets transferPathways.
const pathways=Object.freeze({
  topLeagues:Object.freeze(['Premier League','La Liga','Bundesliga','Serie A','Ligue 1']),
  stepUp:Object.freeze({
    interest:{summer:.55,january:.35},   // chance a qualifying player is pursued
    // The standouts mostly move in summer, and not all in their first one.
    starPotential:83,starInterest:{summer:.40,january:.10},
    perWindow:{summer:30,january:8},     // plausibility ceiling across all three leagues
    // Every computer-club route together, ordinary rounds included. These are the
    // approved test limits; sourced positions made ordinary moves far more common.
    allRoutes:{summer:45,january:12},
    perRun:{summer:6,january:3},         // spreads business over the window
    perBuyer:2,perSeller:{summer:4,january:2},scouted:60
  }),
  mlsImport:Object.freeze({
    interest:{summer:.60,january:.55},perBuyer:{summer:2,january:1},perRun:4,maxAge:29,veteranAge:30,maxVeteranAge:34
  }),
  // Share of squad value an MLS club may spend in a window. About a fifth a
  // year, close to the league's reported 2026 incoming total.
  mlsAllowance:Object.freeze({summer:.13,january:.07,floor:1,ceiling:30})
});
// No international move before 18.
const stepUpCandidate=({age,ovr,potential})=>Number.isFinite(age)&&age>=18&&(age<=23&&potential>=76||age<=25&&ovr>=73);
// A top-five club also signs players who are not yet an obvious upgrade: near
// its first-team level, or young with a ceiling above it. It will not stack a
// position that already has enough players at least as good.
function stepUpFits({age,ovr,potential,standard,asGoodInPosition,position}){
  const room={GK:2,DEF:5,MID:4,FWD:4}[position];
  // Big clubs buy a top prospect whether or not the position is already full.
  if(age<=23&&potential>=standard-3&&ovr>=standard-12)return 'Step-up prospect';
  return room&&asGoodInPosition<room&&ovr>=standard-7?'Step-up squad place':null;
}
// MLS mostly buys from below the top five leagues; from them it takes veterans.
function mlsTargetAllowed({sellerLeague,age}){
  if(!Number.isFinite(age)||age>pathways.mlsImport.maxVeteranAge)return false;
  return !pathways.topLeagues.includes(sellerLeague)||age>=pathways.mlsImport.veteranAge;
}
function mlsAllowance(squadValueMillions,window){
  const a=pathways.mlsAllowance,share=a[window];
  return share&&money(squadValueMillions)?Math.min(a.ceiling,Math.max(a.floor,squadValueMillions*share)):0;
}
function isoDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
}
// Null = unknown or inconsistent; false = known closed. Never use a historical
// season's window for another season, or derive a window from fixtures.
function mlsWindowStatus(date, rule) {
  if (!isoDate(date) || !rule || rule.verified !== true ||
      !isoDate(rule.effectiveFrom) || !isoDate(rule.effectiveThrough) ||
      date < rule.effectiveFrom || date > rule.effectiveThrough ||
      typeof rule.source !== 'string' || !rule.source.startsWith('https://') ||
      !Array.isArray(rule.windows) || !rule.windows.length ||
      rule.windows.some(w => !Array.isArray(w) || w.length !== 2 ||
        !isoDate(w[0]) || !isoDate(w[1]) || w[0] > w[1] ||
        w[0] < rule.effectiveFrom || w[1] > rule.effectiveThrough)) return null;
  return rule.windows.some(([lo,hi]) => lo <= date && date <= hi);
}
function assessDeal(deal = {}) {
  const d = deal || {}, p = d.player || {}, m = d.mlsReceiver || {}, loan = d.loan || {};
  const reasons = [];
  const require = (condition, code) => { if (!condition) reasons.push(code); };
  const outbound = d.fromLeague === 'mls' && d.toLeague !== 'mls';
  const inbound = d.fromLeague !== 'mls' && d.toLeague === 'mls';
  const intra = d.fromLeague === 'mls' && d.toLeague === 'mls';
  require(outbound || inbound || intra,'not-mls-route');
  require(typeof d.fromLeague === 'string' && d.fromLeague.length>0 &&
    typeof d.toLeague === 'string' && d.toLeague.length>0 &&
    typeof d.sellerClub === 'string' && d.sellerClub.length>0 &&
    typeof d.buyerClub === 'string' && d.buyerClub.length>0 &&
    d.sellerClub !== d.buyerClub,'invalid-route');
  require(['sale','loan','free','trade'].includes(d.kind),'unsupported-mechanism');
  require(intra ? ['trade','loan','free'].includes(d.kind) : d.kind !== 'trade',
    'intra-mls-requires-authorized-mechanism');
  require(isoDate(d.date),'invalid-deal-date');
  require(p.confirmedOn === d.date && isoDate(p.confirmedOn),'current-player-evidence-unverified');
  require(p.identityVerified === true,'identity-unverified');
  require(p.activeLoan === false,'active-or-unverified-loan');
  require(p.offseasonAndPriorityRightsResolved === true,'outstanding-option-waiver-discovery-or-priority-rights');
  if (d.kind === 'free') {
    require(p.releasedWithoutTransferClaim === true && p.currentContractVerified === false &&
      p.rightsClub === null,'free-status-unverified');
  } else {
    require(p.rightsClub === d.sellerClub && p.sellerRightsVerified === true,'seller-rights-unverified');
    require(p.currentContractVerified === true,'signed-contract-unverified');
    if (outbound || intra) require(d.sellerCoverConfirmed === true,'seller-roster-cover-unverified');
  }
  require(d.playerConsent === true,'player-consent-unverified');
  require(d.mlsLeagueApproval === true,'mls-approval-unverified');
  require(d.receiverRegistrationAllowed === true,'receiving-registration-unverified-or-closed');
  require(d.dealTermsVerified === true,'fee-and-wage-terms-unverified');
  if (inbound || intra) {
    // Shorthand proof fields must come from dated current MLS and federation
    // evidence; no caller may derive them from historical base wages or GAM.
    const window = mlsWindowStatus(d.date, m.registrationRule);
    if (window !== true) reasons.push(window === null ? 'mls-window-unknown' : 'mls-window-closed');
    require(m.confirmedOn === d.date && m.rosterRulesVerified === true,'mls-current-roster-rules-unverified');
    require(m.acquisitionMechanismCleared === true,'mls-mechanism-unverified');
    require(m.rosterSlotConfirmed === true,'mls-roster-slot-unverified');
    require(m.domesticOrInternationalEligibilityConfirmed === true,'mls-international-eligibility-unverified');
    require(m.dpU22AndConstructionModelConfirmed === true,'mls-dp-u22-model-unverified');
    require(m.salaryBudgetChargeAndRoomConfirmed === true,'mls-cap-charge-or-room-unverified');
    require(m.cashAndAllocationBudgetConfirmed === true,'mls-separate-cash-and-allocation-unverified');
  }
  if (d.kind === 'loan') {
    require(isoDate(loan.endExact) && isoDate(p.contractExpiryExact) &&
      loan.endExact > d.date && loan.endExact <= p.contractExpiryExact,'loan-or-parent-exact-term-unverified');
    require(loan.wageSplitConfirmed === true && loan.wagePayerConfirmed === true,'loan-wage-payer-unverified');
    require(loan.mlsRosterAndSalaryReliefConfirmed === true,'loan-roster-or-cap-relief-unverified');
    require(loan.recallAndOptionTermsConfirmed === true,'loan-recall-option-terms-unverified');
  }
  return {route:outbound?'mls-outbound':inbound?'mls-inbound':intra?'mls-intra':'unsupported',
    policyEligible:reasons.length===0, releaseEligible:false, reasons};
}

// This is a preparation boundary, not a way to activate the candidate.
// A future approved immutable release asset must be a separate version and
// contain only reviewed registrations. The A4C rehearsal cannot be installed.
function prepareRelease(baseExternal,manifest){
 if(!manifest||manifest.schema!=='sys-expansion-release-v1'||manifest.releaseApproved!==true||
    manifest.selectable!==true||manifest.baseVersion!==baseVersion||
    typeof manifest.version!=='string'||!manifest.version.startsWith('p2-market-expansion-')||
    manifest.version===candidateVersion)fail('inactive or unapproved release');
 const admissionStandard=manifest.admissionStandard??'verified-only';
 if(!admissionStandards.includes(admissionStandard))fail('unknown admission standard');
 const transferPathways=manifest.transferPathways===true;
 if(transferPathways&&admissionStandard!=='labeled-estimate')fail('transfer pathways need the labeled-estimate standard');
 const fx=manifest.currency;
 if(!fx||fx.internal!=='GBP'||!isoDate(fx.asOf)||!money(fx.gbpPerUsd)||!money(fx.gbpPerEur)||fx.gbpPerUsd===0||fx.gbpPerEur===0||!money(fx.usdPerEur)||fx.usdPerEur===0||Math.abs(fx.gbpPerUsd*fx.usdPerEur-fx.gbpPerEur)>1e-8)fail('invalid currency reference');
 const cohorts=manifest.additionalMarketClubs||{},patch=manifest.externalPatch?.clubs||{},
       finances=manifest.clubFinance||{};
 const ids=Object.keys(cohorts);if(!ids.length)fail('empty membership');
 const clubs=new Map(),records=new Map(),merged={...baseExternal.clubs};
 for(const id of ids){
  const names=cohorts[id];
  if(!Object.hasOwn(counts,id)||!Array.isArray(names)||names.length!==counts[id])fail('incomplete cohort '+id);
  for(const club of names){
   if(typeof club!=='string'||!club||clubs.has(club)||!Object.hasOwn(patch,club)||!Object.hasOwn(finances,club))fail('duplicate or missing club '+club);
   const f=finances[club];
   if(f.leagueId!==id||f.releaseApproved!==true||f.displayCurrency!==(id==='mls'?'USD':'EUR'))fail('unapproved club '+club);
   // This phase has no MLS incoming registration/cap and cash-allocation
   // engine. A future implementation must explicitly replace these holds.
   if(id==='mls'&&(f.cpuRecruit===true||f.openingWalletGbpMillions!=null||f.wageRoomGbp!=null||f.wageCapGbp!=null))fail('generic MLS wallet');
   if(id!=='mls'&&f.cpuRecruit===true&&(!money(f.approvedBudgetGbpMillions?.january)||!money(f.approvedBudgetGbpMillions?.summer)||!money(f.wageCapGbp)||!money(f.wageRoomGbp)))fail('unapproved European budget');
   const rows=patch[club];if(!Array.isArray(rows)||!rows.length)fail('no reviewed registrations '+club);
   for(const row of rows){
    const x=row.expansion;
    if(row.club!==club||row.kind!=='expansion'||typeof row.key!=='string'||!row.key||records.has(row.key)||
       !row.name||!isoDate(row.birth)||!['GK','DEF','MID','FWD'].includes(row.position)||!Array.isArray(row.aliases)||
       !Number.isInteger(row.overall)||row.overall<1||row.overall>99||!Number.isInteger(x?.potential)||x.potential<row.overall||x.potential>99||
       !money(row.valueEur)||row.valueEur===0||x.leagueId!==id||x.releaseApproved!==true||
       !registered(x)||x.priceProposalPending!==false||typeof x.loanRestricted!=='boolean'||
       !money(x.weeklyGbpReference)||typeof row.recruit!=='boolean')fail('unapproved or invalid registration '+row.key);
    if(admissionStandard==='labeled-estimate'&&x.loanRestricted&&!loanClock(row))fail('loan without a reviewed return clock '+row.key);
    if(row.recruit&&!saleReady(row,admissionStandard))fail('unverified sale rights '+row.key);
    if(row.contractExpiry!=null&&(!isoDate(row.contractExpiry)||x.currentContractVerified!==true||typeof row.contractSource!=='string'||!row.contractSource.startsWith('https://')))fail('unverified exact contract expiry '+row.key);
    const month=x.contractMonthDisplay;
    if(month!=null&&(x.loanRestricted||x.currentContractVerified===true||row.contractExpiry!=null||
      !['estimated-month-archive','published-month-proxy','published-term-month'].includes(month.kind)||
      month.kind!==x.contractStatus||month.month!==x.contractExpiryMonthReference||
      typeof month.month!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month.month)))fail('invalid display-only contract month '+row.key);
    records.set(row.key,row);
   }
   clubs.set(club,f);merged[club]=rows;
  }
 }
 if(Object.keys(patch).length!==clubs.size||Object.keys(finances).length!==clubs.size)fail('unscoped clubs');
 const keys=new Set(),tms=new Set();
 for(const row of Object.values(merged).flat()){
  if(keys.has(row.key))fail('duplicate external key '+row.key);keys.add(row.key);
  if(row.tm!=null){const k=String(row.tm);if(tms.has(k))fail('duplicate external provider ID '+k);tms.add(k);}
 }
 // Existing reviewed external keys must remain exact identities. False matches
 // are not resolved by replacing a row or by treating the same name as a move.
 const oldRows=new Map(Object.values(baseExternal.clubs).flat().map(r=>[r.key,r]));
 for(const row of records.values()){
  const old=oldRows.get(row.key);
  if(old&&(old.birth!==row.birth||(old.tm!=null&&String(old.tm)!==String(row.tm))||old.club!==row.club))fail('prior identity collision '+row.key);
 }
 return {version:manifest.version,admissionStandard,transferPathways,fx:Object.freeze({...fx}),clubs,records,
  additionalMarketClubs:cohorts,externalData:{...baseExternal,version:manifest.version,clubs:merged},
  approvedMlsDeals:Array.isArray(manifest.approvedMlsDeals)?manifest.approvedMlsDeals:[]};
}
// Reviewed opening-loan return. An estimated day stays labelled as estimated;
// ownerTracked=false means the owner has no modelled squad and gets no roster.
function loanClock(row){
 const c=row?.expansion?.loanRestricted===true?row.expansion.loan?.clock:null;
 return c&&isoDate(c.end)&&c.end>'2027-01-31'&&typeof c.estimated==='boolean'&&typeof c.ownerTracked==='boolean'&&
  typeof c.owner==='string'&&c.owner&&c.owner!==row.club?c:null;
}
// Owner rule (2026-12-31): an official club announcement verifies that a player
// is at the club. League registration for a season that has not started is not
// required. This settles neither sale rights, loan status nor contract dates.
function registered(x){
 if(x?.registrationVerified===true)return true;
 const a=x?.clubAnnouncement;
 return typeof a?.source==='string'&&a.source.startsWith('https://')&&isoDate(a.checkedOn);
}
function saleReady(row,standard='verified-only'){
 const x=row?.expansion;
 if(standard==='labeled-estimate')return Boolean(x?.releaseApproved===true&&registered(x)&&
  x.loanRestricted===false&&x.activeLoan!==true&&(x.rightsClub==null||x.rightsClub===row.club));
 return Boolean(x?.releaseApproved===true&&registered(x)&&x.currentRightsVerified===true&&
  x.currentContractVerified===true&&x.activeLoan===false&&x.loanRestricted===false&&x.rightsClub===row.club&&
  x.offseasonAndPriorityRightsResolved===true);
}
function clubPolicy(profile,club){return profile?.clubs.get(club)??null;}
function rowPolicy(profile,player){
 const row=profile?.records.get(player?.p2ExternalKey??player?.expansionKey);
 if(!row||player.expansionProfileVersion!==profile.version||player.name!==row.name||
    player.birthDate!==row.birth||player.position!==row.position)return null;
 const tm=player.transfermarktId??(String(player.id??'').startsWith('tm-')?String(player.id).slice(3):null);
 return (tm==null?null:String(tm))===(row.tm==null?null:String(row.tm))?row:null;
}
function route(profile,{player,seller,buyer,kind='sale',date,careerOwned=false,buyerLeagueId=null,effectiveRow=null,loans=false}={}){
 const from=clubPolicy(profile,seller),to=clubPolicy(profile,buyer);
 if(!from&&!to)return {allowed:true,reason:null};
 const hold=reason=>({allowed:false,reason});
 if(!isoDate(date)||!['sale','free','loan'].includes(kind)||seller===buyer)return hold('Expansion transfer date or mechanism not verified.');
 if(to?.leagueId==='mls'&&!profile.transferPathways)return hold('MLS incoming registration, roster and allocation rules are not yet enabled.');
 if(to&&to.leagueId!=='mls'&&to.cpuRecruit!==true)return hold('Receiving club recruitment finances are not approved.');
 if(from){
  const original=rowPolicy(profile,player);
  const row=original&&effectiveRow?.key===original.key&&(effectiveRow.registrationChanged===true||original.recruit&&saleReady(original,profile.admissionStandard))?effectiveRow:original;
  // A career-owned player with a signed simulated contract is distinct from
  // an opening registration. Under verified-only, MLS stays held even then.
  const estimates=usesEstimates(profile);
  if(!((from.leagueId!=='mls'||estimates)&&careerOwned===true)&&(!row||!saleReady(row,profile.admissionStandard)||!row.recruit||row.club!==seller))
   return hold(estimates?'This player is on loan or his ownership is unresolved.':'Current seller rights, loan status or contract are not verified.');
  if(from.leagueId==='mls'){
   if(kind!=='sale')return hold('MLS loan and free-agent mechanisms require a separate verified adapter.');
   // A simulated sale is not a real MLS approval. The published standard uses
   // the game's ordinary fee, wage, cover and consent negotiation instead.
   if(estimates)return {allowed:true,reason:null};
   const confirmed=profile.approvedMlsDeals.find(x=>x.personKey===row.key&&x.date===date&&x.sellerClub===seller&&x.buyerClub===buyer&&x.kind===kind);
   // Receiving-window, seller cover, consent and league clearance are separate
   // dated checks. A5 must supply them; no historical GAM or inbound window is used.
   if(!confirmed||confirmed.fromLeague!=='mls'||confirmed.toLeague==='mls'||!buyerLeagueId||confirmed.toLeague!==buyerLeagueId||!assessDeal(confirmed).policyEligible)
    return hold('MLS outbound deal requires date-specific rights and authorisation.');
  }
 }
 // No generic expiry or loan agreement is invented for a new cohort.
 // Phase C1 careers use the game's ordinary loans here, never for MLS clubs.
 const ordinaryLoan=loans===true&&from?.leagueId!=='mls'&&to?.leagueId!=='mls';
 if(kind==='loan'&&(from||to)&&!ordinaryLoan)return hold('Expansion loan terms and return clock require explicit term verification.');
 return {allowed:true,reason:null};
}
function budget(profile,club,window){
 const c=clubPolicy(profile,club);
 if(!c)return undefined;
 // Undefined: the caller sizes an MLS game allowance from the squad.
 if(c.leagueId==='mls'&&profile.transferPathways)return undefined;
 if(c.leagueId==='mls'||c.cpuRecruit!==true)return 0;
 const b=c.approvedBudgetGbpMillions?.[window];return money(b)?b:0;
}
function wageScreen(profile,club){
 const c=clubPolicy(profile,club);if(!c||c.leagueId==='mls'&&profile.transferPathways)return null;
 return c.leagueId==='mls'||c.cpuRecruit!==true?{wageCap:0,wageRoom:0}:{wageCap:c.wageCapGbp,wageRoom:c.wageRoomGbp};
}
function usdDisplay(pounds,profile){
 if(!money(pounds)||!profile?.fx||!money(profile.fx.gbpPerUsd)||profile.fx.gbpPerUsd===0)return null;
 return pounds/profile.fx.gbpPerUsd;
}
return Object.freeze({candidateVersion,baseVersion,admissionStandards,usesEstimates,prepareRelease,clubPolicy,rowPolicy,route,budget,wageScreen,usdDisplay,saleReady,loanClock,pathways,stepUpCandidate,stepUpFits,mlsTargetAllowed,mlsAllowance,isoDate,mlsWindowStatus,assessDeal});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=marketExpansionPolicy;
