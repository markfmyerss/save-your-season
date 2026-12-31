'use strict';
// Transfer pathways: pure game rules, the opt-in, and one January and summer of
// computer-club business on the inactive draft. Never writes to the repo.
const vm=require('node:vm'),assert=require('node:assert/strict');
const {rehearsal,checkout,policy,base}=require('./a5-rehearsal.cjs');
const {makeContext}=require('../../verify-career-runtime.cjs');
assert(policy.stepUpCandidate({age:19,ovr:70,potential:84}));
assert(!policy.stepUpCandidate({age:29,ovr:80,potential:80}));
assert.equal(policy.stepUpFits({age:19,ovr:70,potential:86,standard:80,asGoodInPosition:6,position:'MID'}),null);
assert.equal(policy.stepUpFits({age:24,ovr:70,potential:74,standard:80,asGoodInPosition:1,position:'DEF'}),null);
assert.equal(policy.stepUpFits({age:19,ovr:70,potential:86,standard:80,asGoodInPosition:1,position:'MID'}),'High-potential prospect');
assert(policy.mlsTargetAllowed({sellerLeague:'Championship',age:24}));
assert(!policy.mlsTargetAllowed({sellerLeague:'Premier League',age:24}));
assert(policy.mlsTargetAllowed({sellerLeague:'Premier League',age:32}));
assert(!policy.mlsTargetAllowed({sellerLeague:'Championship',age:36}));
assert.equal(policy.mlsAllowance(2,'january'),1);
assert.equal(policy.mlsAllowance(1000,'summer'),30);
assert.equal(policy.prepareRelease(base,rehearsal('labeled-estimate')).transferPathways,true);
const off=rehearsal('labeled-estimate');delete off.transferPathways;
assert.equal(policy.prepareRelease(base,off).transferPathways,false);
assert.throws(()=>policy.prepareRelease(base,{...rehearsal('verified-only'),transferPathways:true}),/labeled-estimate/);
const x=makeContext('Arsenal',true,null,checkout(rehearsal('labeled-estimate')),'2026-12-30T18:00:00Z');
const run=c=>vm.runInContext(c,x.c,{timeout:600000});
run(`initializeManagedSquad();initializeBudgets();transferMarketState.mode='realistic';transferMarketState.pause=false;`);
for(const d of ['01','05','09','13','17','21','25','29'])run(`simulationDate.setTime(Date.parse('2027-01-${d}T12:00:00Z'));runTransferMarket();`);
run(`simulationDate.setTime(Date.parse('2027-06-30T12:00:00Z'));atEnd=true;budget=budgetPlan.summer;seasonOpening.summerWindowOpened=true;returnJanuaryLoans();returnWindowLoans('summer',seasonYear-1);returnCareerLoans();settleStartingLoans();settleExpansionLoans(expansionLoansThrough());advanceGenerationSummer();reviewCpuContracts();`);
for(let d=0;d<=57;d+=3)run(`transferMarketState.summerDays[seasonYear]=${d};runTransferMarket(true);`);
const got=JSON.parse(run(`JSON.stringify((()=>{const T=marketExpansionPolicy.pathways.topLeagues,league=c=>expansionClubPolicy(c)?.leagueId,out={};
 for(const m of transferMarketState.cpuMoves){if(m.kind==='release')continue;const w=out[m.windowKey]??={up:0,mlsIn:0,youngTopFiveToMls:0};
  if(league(m.from)&&T.includes(marketClubLeague(m.to)))w.up++;
  if(league(m.to)==='mls'&&league(m.from)!=='mls'){w.mlsIn++;if(T.includes(marketClubLeague(m.from))&&calculatePlayerAge(valuationBirthDate(m.player,m.from),m.date)<marketExpansionPolicy.pathways.mlsImport.veteranAge)w.youngTopFiveToMls++;}}
 const sizes=careerMarketLeagueCatalog.clubs().map(c=>marketCpuRoster(c).length);return {out,min:Math.min(...sizes),max:Math.max(...sizes)};})())`));
console.log(got);
for(const w of Object.values(got.out))assert.equal(w.youngTopFiveToMls,0);
assert(got.out['2026:january'].up>0&&got.out['2026:january'].up<=12);
assert(got.out['2026:summer'].up>=8&&got.out['2026:summer'].up<=45);
assert(got.out['2026:summer'].mlsIn>=30&&got.out['2026:summer'].mlsIn<=90);
assert(got.min>=17&&got.max<=36);
console.log('PASS A5 pathways: rules, opt-in and one season of computer-club moves.');
