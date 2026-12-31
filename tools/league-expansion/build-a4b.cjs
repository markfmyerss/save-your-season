'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const assert = require('node:assert/strict');
const {historical2026} = require('./mls-policy-a4b.cjs');
const root = path.resolve(__dirname,'../../data/league-expansion');
const inputs = {};
function read(file) {
  const raw = fs.readFileSync(path.join(root,file));
  inputs[file] = crypto.createHash('sha256').update(raw).digest('hex');
  return JSON.parse(raw);
}
const m = read('mls-a2c.json'), id = read('identity-reconciliation-a2d.json'),
  ratings = read('ratings-values-a3.json'), finance = read('finance-a4a.json'),
  gam = read('mls-gam-evidence-a4b.json');
const cohort = ratings.players.filter(x=>x.leagueId==='mls');
const byCandidate = new Map(m.players.map(x=>[x.candidateId,x]));
const byPerson = new Map(id.people.map(x=>[x.personKey,x]));
const byFinance = new Map(finance.players.map(x=>[x.personKey,x]));
const count = (items,key) => Object.fromEntries(Object.entries(items.reduce((a,x)=>{
  const k=key(x); a[k]=(a[k]||0)+1; return a;
},{})).sort(([a],[b])=>a.localeCompare(b,'en')));
const clubs = {};
for (const club of Object.keys(m.clubs).sort()) {
  const roster = m.players.filter(x=>x.club===club && x.official);
  assert(Object.hasOwn(gam.clubs,club)); assert.equal(finance.clubs[club].leagueId,'mls');
  clubs[club] = {
    historicalGam2026Usd:gam.clubs[club], historicalGamAsOf:gam.source.asOf,
    registeredSnapshotCount:roster.length,
    registeredSnapshotSlotCounts:count(roster,x=>x.official.rosterCategory||'unclassified'),
    registeredSnapshotDesignationCounts:count(roster.flatMap(x=>x.official.playerCategories),x=>x),
    registeredSnapshotStatusCounts:count(roster.flatMap(x=>x.official.playerStatuses),x=>x),
    ratedCount:cohort.filter(x=>x.club===club).length,
    currentCashBudgetUsd:null, currentGamUsd:null, currentTamUsd:null,
    currentSalaryBudgetRoomUsd:null, currentInternationalSlots:null, currentRosterModel:null,
    currentRosterVacancies:null, recruit:false
  };
}
assert.equal(Object.keys(clubs).length,30);
const players = cohort.map(x=>{
  const c=byCandidate.get(x.candidateId), p=byPerson.get(x.personKey), f=byFinance.get(x.personKey);
  assert(c?.official && p && f); assert.equal(c.club,x.club); assert.equal(f.club,x.club);
  return {
    personKey:x.personKey, candidateId:x.candidateId, club:x.club,
    observedRosterCategory:c.official.rosterCategory||null,
    observedDesignations:c.official.playerCategories,
    observedStatuses:c.official.playerStatuses,
    observedOnLoan:c.official.onLoan,
    ownershipState:p.ownershipState, knownRightsClub:p.rightsClub,
    contractStatus:p.contract.status, announcedContractTerm:p.contract.announcedTerm,
    expiryExact:p.contract.expiryExact, expiryMonth:p.contract.expiryMonth,
    knownLoan:p.loan?{owner:p.loan.owner,borrower:p.loan.borrower,endExact:p.loan.endExact,term:p.loan.term}:null,
    offseasonDecisions:c.offseasonEvidence.map(e=>e.decision),
    offseasonMechanisms:c.offseasonMechanismEvidence.map(e=>e.mechanism),
    currentRightsVerified:false, currentContractVerified:false, currentCapChargeUsd:null,
    currentWagePayer:null, currentSlotVerified:false, ordinarySaleEligible:false, recruit:false
  };
});
const policy = {
  schema:'sys-mls-policy-a4b-v1', phase:'A4B', active:false, asOf:'2026-12-30',
  inputs, sources:{
    rosterRules:{url:'https://www.mlssoccer.com/about/roster-rules-and-regulations',
      asOf:'2026-02-03',sha256:'f03c9fe2d8151b556513298e1aa02b175e75f924c346d2f03c3ed46d86c8ea0a',bytes:269502},
    sprintSchedule:{url:'https://www.mlssoccer.com/news/major-league-soccer-announces-2027-sprint-season-schedule',
      published:'2026-10-29',sha256:'5bb81ee52795869896539727b624c1f350545c444fab70a93b666af5d44a9f9a',bytes:252292},
    fullSeasonCalendar:{url:'https://www.mlssoccer.com/news/mls-to-align-calendar-with-top-leagues-around-world',published:'2025-11-13'},
    gam:gam.source,
    rosterProfiles:{url:'https://mlssoccer.box.com/s/om9oaesg5gcztfle9tog5bioo13gbcnd',status:'linked-public-report-not-retrievable; no player contract/slot claims from PDF'}
  },
  currency:{display:'USD',internal:'GBP',referenceFx:finance.currency},
  historical2026,
  transition2027:{
    sprint:{start:'2027-02-19',regularSeasonEnd:'2027-05-08',matchesPerClub:14,conferenceOnly:true,
      home:7,away:7,playoffTeamsPerConference:8,playoffFormat:'single elimination',cupTiming:'Memorial Day weekend; exact date not assumed'},
    fullSeason:{start:'mid-to-late July 2027',end:'late May 2028',winterBreak:'mid-December to early February; no January league games'},
    registrationRule:null,salaryBudgetUsd:null,maximumBudgetChargeUsd:null,rosterModels:null,
    gamConversionRules:null,clubRosterComplianceDate:null,rosterFreezeDate:null,transitionContractRules:null,
    status:'competition calendar verified; specific transition-year registration/cap/contract details not verified',
    fixtureActivation:false
  },
  boundaries:{
    cohort:'A3 rated candidates only; held A2C/A2D identities remain outside market',
    rosterCounts:'A2C observed snapshot, not actual current occupancy; designations overlap; loan and offseason changes complicate counts',
    ordinarySale:'requires A5 deal-date rights, current contract, roster cover, recipient registration, consent, MLS approval, terms',
    incoming:'requires separately dated current MLS and federation windows, mechanism/priority clearance, budget and roster confirmations',
    loan:'requires exact negotiated end, exact confirmed parent expiry, wage payer/split, cap and roster relief, recall/options',
    free:'released contract plus verified rights clearance, not option declined or mechanism list alone',
    gamePolicy:'no generic MLS CPU wallet, June 30 expiry, cap charge from public wage, current GAM or simulated special slots'
  },
  clubs, players,
  summary:{clubs:30,ratedPlayers:players.length,observedRosterEntries:Object.values(clubs).reduce((s,c)=>s+c.registeredSnapshotCount,0),
    historicalGamTotalUsd:Object.values(gam.clubs).reduce((s,x)=>s+x,0),
    documentedClubRights:players.filter(p=>p.ownershipState==='documented-club-rights').length,
    knownLoans:players.filter(p=>p.knownLoan).length,
    exactContractExpiries:players.filter(p=>p.expiryExact).length,
    rosterCategories:count(players,p=>p.observedRosterCategory||'unclassified'),
    releaseEligible:0, cpuBudgetEnabled:0}
};
const out=process.argv[2] || path.join(root,'mls-policy-a4b.json');
fs.writeFileSync(out,JSON.stringify(policy,null,2)+'\n');
console.log(JSON.stringify(policy.summary));
