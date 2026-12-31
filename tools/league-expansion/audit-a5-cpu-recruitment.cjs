'use strict';
// Offline A5 diagnostic. Real inactive draft, synthetic in-memory approvals,
// unchanged runtime decisions; no sources, live writes, release or browser.
// Sampled January/summer dates, not a complete simulated season.
const vm=require('node:vm'),assert=require('node:assert/strict');
const {root,rehearsal,checkout}=require('./a5-rehearsal.cjs');
const {execFileSync}=require('node:child_process');
const {makeContext}=require('../../verify-career-runtime.cjs');
// Reproduce the initial 12-date audit exactly even after the owner price overlay.
const beforePrices=process.argv.includes('--before-prices');
const historical=beforePrices?JSON.parse(execFileSync('git',['show','553189209855473b2905f1023954a56b416fbd0d:data/market-candidates/expansion-a5-candidate.json'],{cwd:root,maxBuffer:8*1024*1024})):undefined;
const tmp=checkout(rehearsal('labeled-estimate',historical)),now='2026-12-30T18:00:00Z';
const scenarios=[
 {club:'Arsenal',seed:12345,january:['2027-01-04','2027-01-15'],summer:[0,9]},
 {club:'FC Barcelona',seed:24680,january:['2027-01-07','2027-01-18'],summer:[3,12]},
 {club:'Birmingham City',seed:98765,january:['2027-01-10','2027-01-21'],summer:[6,15]}
];
const run=(x,code)=>vm.runInContext(code,x.c,{filename:'audit-a5-cpu',timeout:180000});
const json=(x,code)=>JSON.parse(run(x,'JSON.stringify('+code+')'));
function setup(s){
 const x=makeContext(s.club,true,null,tmp,now);
 let seed=s.seed;x.c.Math=Object.create(Math);x.c.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 run(x,`initializeManagedSquad();initializeBudgets();transferMarketState.mode='realistic';transferMarketState.pause=false;`);
 return x;
}
// Replace only the diagnostic VM function's first-failure return expressions,
// preserving normal return values and all side effects. Fail on source drift.
function instrument(x){
 run(x,`
 globalThis.audit={gates:{},fitGates:{},rounds:{},selection:{},committed:{},pool:{},rosters:{},rank:[],valuePicks:[]};
 globalThis.auditCohort=club=>expansionClubPolicy(club)?.leagueId??(careerLeagueCatalog.leagueFor(club)?'original-seven':'other');
 globalThis.auditIncrement=(map,key)=>{map[key]=(map[key]??0)+1;};
 globalThis.auditBidGate=(seller,buyer,reason)=>{auditIncrement(audit.gates,auditCohort(seller.club)+'→'+auditCohort(buyer.club)+'|'+reason);return null;};
 globalThis.auditFitGate=(seller,buyer,reason)=>{auditIncrement(audit.fitGates,auditCohort(seller)+'→'+auditCohort(buyer)+'|'+reason);return null;};
 globalThis.auditPoolSnapshot=(contexts)=>{
   const date=marketToday();if(audit.pool[date])return;
   const selected={};for(const c of contexts){const group=auditCohort(c.club),a=selected[group]??={clubs:0,sellerSize:0,buyerSizeBudget:0};a.clubs++;if(c.roster.length-pendingCpuSalesForClub(c.club)>20&&pendingCpuSalesForClub(c.club)<2)a.sellerSize++;if(c.budget>=1&&c.roster.length+pendingCpuBidsForClub(c.club)<31&&pendingCpuBidsForClub(c.club)<2)a.buyerSizeBudget++;}
   audit.pool[date]=selected;
 };
 globalThis.auditRosterSnapshot=()=>{
   const groups={};
   for(const club of careerMarketLeagueCatalog.clubs()){
    const roster=marketCpuRoster(club),g=groups[auditCohort(club)]??={clubs:0,under15:0,atMost20:0,atMost1GK:0,min:999,max:0,signable:0};
    g.clubs++;g.min=Math.min(g.min,roster.length);g.max=Math.max(g.max,roster.length);if(roster.length<15)g.under15++;if(roster.length<=20)g.atMost20++;if(roster.filter(p=>p.position==='GK').length<=1)g.atMost1GK++;
    g.signable+=roster.filter(p=>p2TransferCandidate(p)&&!realWorldLoanInfo(p,club)).length;
   }return groups;
 };
 globalThis.auditRank=(choices,score)=>{
  if(!choices.length)return;
  const top=choices[0],exp=choices.filter(c=>expansionClubPolicy(c.seller.club));
  if(!exp.length)return;
  const best=exp[0];audit.rank.push({date:marketToday(),buyer:top.buyer.club,top:[top.player.name,top.seller.club,top.fit.strategy,top.fit.targetRole,top.fit.targetQuality,top.fee],new:[best.player.name,best.seller.club,best.fit.strategy,best.fit.targetRole,best.fit.targetQuality,best.fee],gap:Number((score(top)-score(best)).toFixed(6)),eligibleNew:exp.length});
 };
 globalThis.auditOldRun=runCpuTransfer;
 runCpuTransfer=function(contexts,date,global,summerBatch){
   if(global)auditPoolSnapshot(contexts);
   const outcome=auditOldRun(contexts,date,global,summerBatch);
   auditIncrement(audit.rounds,(global?'global':'domestic')+'|'+(outcome?'selected':'none'));
   if(outcome)auditIncrement(audit.selection,auditCohort(outcome.seller)+'→'+auditCohort(outcome.buyer));
   return outcome;
 };
 globalThis.auditOldCommit=commitCpuBid;
 commitCpuBid=function(group,bid,player,fit,date){
   const outcome=auditOldCommit(group,bid,player,fit,date);
   auditIncrement(audit.committed,auditCohort(group.from)+'→'+auditCohort(bid.club)+'|'+(outcome?'success':'failed'));
   return outcome;
 };
 `);
 // Observe actual ranked shortlists without changing their decisions.
 const rankSource=run(x,'auditOldRun.toString()'),rankHook='choices.sort((a,b)=>score(b)-score(a));';
 assert(rankSource.includes(rankHook),'ranking source changed');
 run(x,'auditOldRun=('+rankSource.replace(rankHook,rankHook+'auditRank(choices,score);')+')');
 if(closeValue){
  // Test-only same-need value comparison. Do not favour any particular league.
  const source=run(x,'auditOldRun.toString()'),anchor='const choice=choices[0];';
  assert(source.includes(anchor),'choice source changed');
  run(x,'auditOldRun=('+source.replace(anchor,`let choice=choices[0];
    if(global&&choice){
      const first=choice,alternative=choices.find(c=>c!==first&&score(first)-score(c)<=.07&&
       c.fit.strategy===first.fit.strategy&&c.fit.targetRole===first.fit.targetRole&&
       c.fit.replacementId===first.fit.replacementId&&c.fit.targetQuality>=first.fit.targetQuality-1&&
       c.fee<=first.fee*.85);
      if(alternative){choice=alternative;audit.valuePicks.push({date,buyer:ctx.club,role:first.fit.targetRole,
       from:[first.player.name,first.seller.club,first.fit.targetQuality,first.fee],
       to:[choice.player.name,choice.seller.club,choice.fit.targetQuality,choice.fee],gap:score(first)-score(choice)});}
    }`)+')');
 }
 const replaceReturns=(name,labels,gate,success=null)=>{
  let source=run(x,name+'.toString()'),i=0;
  source=source.replace(/return null;/g,()=>{assert(i<labels.length,name+' excess return');return 'return '+gate+'('+JSON.stringify(labels[i++])+');';});
  assert.equal(i,labels.length,name+' changed return sites');
  if(success){const at=source.indexOf(success);assert(at>=0,name+' changed success');source=source.slice(0,at)+'auditIncrement(audit.gates,auditCohort(seller.club)+"→"+auditCohort(buyer.club)+"|eligible");'+source.slice(at);}
  run(x,name+'=('+source+')');
 };
 replaceReturns('cpuBidCandidate',['catalogue','buyer-or-route-pool','random-interest','established-premium','formation-or-screen','fee-or-replacement-budget','player-consent','seller-cover'],'(reason=>auditBidGate(seller,buyer,reason))','return {buyer,seller,player,record,fit,fee,decision};');
 replaceReturns('recruitmentScore',['route-policy','squad-shape','basque-eligibility','fee-or-wage-screen','free-wage-screen','loan-wage-screen'],'(reason=>auditFitGate(seller,ctx.club,reason))');
 replaceReturns('formationRecruitmentFit',['recruitment-screen','formation-quality-or-need'],'(reason=>auditFitGate(seller,ctx.club,reason))');
}
function date(x,date){
 run(x,`simulationDate.setTime(Date.parse(${JSON.stringify(date)}+'T12:00:00Z'));`);
}
function market(x){run(x,'runTransferMarket();');}
function digest(x){
 return json(x,`({moves:transferMarketState.cpuMoves.map(m=>[m.name,m.from,m.to,m.fee,m.windowKey,m.date]),groups:transferMarketState.cpuBidGroups.map(g=>[g.name,g.from,g.status,g.bids.map(b=>[b.club,b.fee,b.status])])})`);
}
function summary(x){
 return json(x,`(()=>{
  const totals={},examples=[];
  for(const m of transferMarketState.cpuMoves){
   if(m.kind==='release')continue;
   const from=m.from==='Free agents'?'free-agent':auditCohort(m.from),to=auditCohort(m.to),key=m.windowKey;
   const bucket=totals[key]??={total:0,routes:{}};bucket.total++;auditIncrement(bucket.routes,from+'→'+to);
   if(expansionClubPolicy(m.from)||expansionClubPolicy(m.to))examples.push([m.date,m.name,m.from,m.to,m.fee]);
  }return {totals,examples,audit};
 })()`);
}
// Optional counterfactual: in the diagnostic VM only, add a rotating seller-only
// shortlist of up to four currently omitted, size-eligible clubs per cohort.
// Existing buyer pool, counts of rounds, wage/fee/consent/cover gates unchanged.
const scout=process.argv.includes('--scout'),closeValue=process.argv.includes('--close-value');
function widenSellerPool(x){
 const source=run(x,'runCpuTransfer.toString()'),anchor='const sellerPool=domestic.filter';
 assert(source.includes(anchor),'seller pool source changed');
 run(x,'runCpuTransfer=('+source.replace(anchor,`const extra=global?[...new Set(careerMarketLeagueCatalog.leagueIds())].flatMap(id=>careerMarketLeagueCatalog.clubsFor(id).filter(club=>!domestic.some(c=>c.club===club)&&marketCpuRoster(club).length-pendingCpuSalesForClub(club)>20&&pendingCpuSalesForClub(club)<2).sort((a,b)=>marketRandom(date+a+"extra-scout")-marketRandom(date+b+"extra-scout")).slice(0,4).map(recruitmentContext)):[];
  const sellerPool=[...domestic,...extra].filter`)+')');
}
const selected=process.argv.slice(2).filter(a=>!['--scout','--before-prices','--close-value'].includes(a)),chosen=selected.length?scenarios.filter(s=>selected.includes(s.club)):scenarios;
assert(chosen.length,'No selected scenario');
for(const s of chosen){
 const x=setup(s);if(scout)widenSellerPool(x);instrument(x);
 run(x,'audit.rosters.january=auditRosterSnapshot();');
 for(const d of s.january){date(x,d);assert.equal(run(x,'activeTransferWindow()'),'january');market(x);console.error(s.club,d,'done');}
 // Settle due bids without opening additional rounds. No skipping due receipts.
 date(x,'2027-01-24');run(x,'settleCpuBidGroups(marketToday());');
 // Opening ratings/values and original table are frozen; explicitly not a
 // full match/valuation simulation. Use actual year-end loan and youth steps.
 date(x,'2027-06-30');
 run(x,`atEnd=true;budget=budgetPlan.summer;seasonOpening.summerWindowOpened=true;returnJanuaryLoans();returnWindowLoans('summer',seasonYear-1);returnCareerLoans();settleStartingLoans();settleExpansionLoans(expansionLoansThrough());audit.rosters.afterLoans=auditRosterSnapshot();advanceGenerationSummer();reviewCpuContracts();audit.rosters.afterYouth=auditRosterSnapshot();`);
 for(const days of s.summer){run(x,`transferMarketState.summerDays[seasonYear]=${days};`);assert.equal(run(x,'activeTransferWindow()'),'summer');market(x);console.error(s.club,run(x,'marketToday()'),'done');}
 run(x,`transferMarketState.summerDays[seasonYear]=${s.summer.at(-1)+3};settleCpuBidGroups(marketToday());`);
 const result=summary(x);assert(result.audit.rounds['global|selected']||result.audit.rounds['global|none']);
 assert(!Object.values(result.totals).some(t=>Object.keys(t.routes).some(k=>k.endsWith('→mls'))),'unexpected MLS purchase');
 assert.equal(run(x,'worldActiveLeagues.length'),7);
 console.log(JSON.stringify({scenario:s,scout,beforePrices,closeValue,...result}));
}
// Verify VM instrumentation does not alter the result of a real market date.
const control=setup(chosen[0]),observed=setup(chosen[0]);if(scout){widenSellerPool(control);widenSellerPool(observed);}instrument(observed);
for(const x of [control,observed]){date(x,chosen[0].january[0]);market(x);}
if(!closeValue)assert.deepEqual(digest(observed),digest(control),'diagnostic instrumentation changed transfer outcomes');
console.error('PASS A5 CPU audit: '+(closeValue?'test-only value counterfactual':'instrumentation parity')+', sampled dates, seven world leagues and MLS receiving hold preserved.');
