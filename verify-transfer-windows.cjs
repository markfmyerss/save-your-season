'use strict';
// Computer clubs buy and borrow only while their own league's window is open.
const assert=require('node:assert/strict'),vm=require('node:vm'),{makeContext}=require('./verify-career-runtime.cjs');
const make=(club,now='2026-12-30T18:00:00Z')=>{const x=makeContext(club,true,null,__dirname,now),run=c=>vm.runInContext(c,x.c,{timeout:6e5});
 run("initializeManagedSquad();initializeBudgets();transferMarketState.mode='realistic';transferMarketState.pause=false;commitCareerRecord=async(id,revision,raw)=>({revision:'vm',raw})");
 return {x,run,json:e=>JSON.parse(run('JSON.stringify('+e+')')),day:d=>run(`simulationDate.setTime(Date.parse('${d}T12:00:00Z'))`)};};
const next=(d,n=1)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
// Independent copy of the official 2026/27 dates.
const clubs={'Arsenal':['2027-01-01','2027-02-01','09-01'],'Birmingham City':['2027-01-01','2027-02-01','09-01'],'FC Bayern Munich':['2027-01-01','2027-02-01','09-01'],'Paris Saint-Germain':['2027-01-01','2027-02-01','09-01'],
 'Inter Milan':['2026-12-28','2027-02-01','09-01'],'Real Madrid':['2027-01-02','2027-02-01','09-01'],'Albacete':['2027-01-02','2027-02-01','09-01'],'Benfica':['2027-01-04','2027-02-01','09-04'],'PSV Eindhoven':['2027-01-04','2027-02-02','09-02']};
const open=(g,c,d)=>g.run(`receivingWindowOpen(${JSON.stringify(c)},'${d}')`);
// Every move and offer after a run, judged by the table above.
const late=(g,w)=>{const league=g.json(`Object.fromEntries([...careerWorldMembership].map(([c,l])=>[c,l]))`),by={};for(const c in clubs)by[league[g.run(`marketCanonicalClub(${JSON.stringify(c)})`)]]=clubs[c];
 const bad=(c,d)=>{const t=by[league[c]];return t&&(w==='january'?d<t[0]||d>t[1]:d.slice(5)>t[2]);};
 assert.equal(Object.keys(by).length,9);
 return g.json("transferMarketState.cpuMoves.filter(m=>!m.kind).map(m=>[marketCanonicalClub(m.to),m.date])").concat(g.json("transferMarketState.cpuBidGroups.flatMap(x=>x.bids.flatMap(b=>[[marketCanonicalClub(b.club),x.date],[marketCanonicalClub(b.club),x.dueDate]]))")).concat(g.json("transferMarketState.offers.flatMap(o=>[[marketCanonicalClub(o.club),o.date],[marketCanonicalClub(o.club),o.deadline]])")).filter(r=>bad(...r));};
const january=(g,from,to)=>{for(let d=from;d<=to;d=next(d)){g.day(d);g.run('runTransferMarket()');}};
(async()=>{
 {
  const italy=make('Inter Milan');italy.day('2026-12-29');
  for(const [c,[a,b]] of Object.entries(clubs)){assert.deepEqual([next(a,-1),a,b,next(b)].map(d=>open(italy,c,d)),[false,true,true,false],c+' January');}
  for(const c of ['LAFC','Galatasaray'])assert.equal(open(italy,c,'2026-12-29'),true,c+' is not checked');
  assert.equal(italy.run("receivingWindowCloses('PSV Eindhoven')"),'2027-02-01','never later than the manager\'s own market');
  january(italy,'2026-12-28','2027-02-01');assert.deepEqual(late(italy,'january'),[]);assert(italy.run('transferMarketState.cpuMoves.length')>30);
  // The same run without the check does break the dates, so the test can fail.
  const without=make('Inter Milan');without.run('receivingWindowOpen=()=>true;receivingWindowCloses=()=>januaryClosing');january(without,'2026-12-28','2027-01-06');assert(late(without,'january').length>0);
 }
 {
  // The manager's own dates, including Spain's corrected closing day.
  for(const [c,[a,b,s]] of Object.entries(clubs)){const g=make(c);assert.deepEqual(g.json('[januaryOpening,januaryClosing,summerMarketEnd(seasonYear)]'),[a,b,'2027-'+s],c);}
 }
 {
  // A Dutch manager's last day: English and Spanish windows have shut.
  const g=make('Ajax Amsterdam');
  // Hold back one real agreed bid from an English or Spanish club, then try it late.
  g.run(`globalThis.held=null;const commitNow=commitCpuBid;commitCpuBid=(group,bid,player,fit,date)=>{
   if(!held&&receivingWindowOpen(bid.club,'2027-02-01')&&!receivingWindowOpen(bid.club,'2027-02-02')){held={bid:structuredClone(bid),group:{...structuredClone(group),dueDate:'2027-02-01'},player,fit};held.group.bids=[held.bid];return false;}
   return commitNow(group,bid,player,fit,date);}`);
  for(let d='2027-01-04';d<='2027-02-01'&&!g.run('Boolean(held)');d=next(d)){g.day(d);g.run('runTransferMarket()');}
  assert(g.run('Boolean(held)'),'an agreed bid was held back');g.run('commitCpuBid=commitNow');
  const moves=g.run('transferMarketState.cpuMoves.length'),late=d=>{g.day(d);return g.run(`commitCpuBid(held.group,held.bid,held.player,held.fit,'${d}')`);};
  assert.equal(late('2027-02-02'),false,'a bid left over does not complete');assert.equal(g.run('activeTransferWindow()'),'january');assert.equal(g.run('transferMarketState.cpuMoves.length'),moves);
  assert.equal(late('2027-02-01'),true,'the same bid completes on the deadline day');assert.equal(g.run('transferMarketState.cpuMoves.length'),moves+1);
  assert.deepEqual(g.json("['Arsenal','Real Madrid','PSV Eindhoven','LAFC'].map(receivingWindowCloses)"),['2027-02-01','2027-02-01','2027-02-02','2027-02-02']);
  g.day('2027-02-02');
  // An offer saved before this rule, with a later deadline, lapses too.
  const p=g.json("managedPlayers().filter(p=>p.position==='MID'&&canDepart(p)).slice(0,2).map(p=>({id:p.id,name:p.name}))");
  const offer=club=>`({id:'t:${club}',playerId:${JSON.stringify(p[0].id)},playerName:'x',club:'${club}',kind:'sale',fee:1,value:1,ceiling:1,deadline:'2027-02-04',date:'2027-02-01',windowKey:marketWindowKey(),status:'pending',willing:true,counters:0})`;
  g.run(`transferMarketState.offers.push(${offer('Everton')},${offer('PSV Eindhoven')});expireMarketOffers()`);
  assert.equal(g.run("transferMarketState.offers.find(o=>o.id==='t:Everton').status"),'expired');assert.notEqual(g.run("transferMarketState.offers.find(o=>o.id==='t:PSV Eindhoven').status"),'expired');
  // Manual sales and loans follow the same rule.
  g.run("transferMarketState.mode='manual'");
  const sell=(id,club,kind)=>g.run(`completeOutgoingTransfer({player:snapshot.players.find(p=>p.id===${JSON.stringify(id)}),kind:'${kind}',window:'january',fee:0,club:'${club}'})`);
  for(const kind of ['sale','loan'])assert.equal(await sell(p[0].id,'Everton',kind),false);
  assert.equal(g.run(`snapshot.players.find(p=>p.id===${JSON.stringify(p[0].id)}).currentClubId===managedClubId`),true);assert.equal(g.run('outgoingDeals.length'),0);
  assert.notEqual(await sell(p[0].id,'PSV Eindhoven','sale'),false);assert.equal(g.run('outgoingDeals.length'),1);
 }
 {
  // Summer, for a Portuguese manager whose market runs to 4 September.
  const g=make('Benfica');g.run(`simulationDate.setTime(Date.parse('2027-06-30T12:00:00Z'));atEnd=true;budget=budgetPlan.summer;seasonOpening.summerWindowOpened=true;returnJanuaryLoans();returnWindowLoans('summer',seasonYear-1);returnCareerLoans();settleStartingLoans();settleExpansionLoans(expansionLoansThrough());advanceGenerationSummer();reviewCpuContracts();`);
  for(let d=54;d<=65;d++)g.run(`transferMarketState.summerDays[seasonYear]=${d};runTransferMarket()`);
  assert.equal(g.run('marketToday()'),'2027-09-04');assert.deepEqual(late(g,'summer'),[]);assert(g.run("transferMarketState.cpuMoves.filter(m=>!m.kind).length")>10);
  for(const [c,t] of Object.entries(clubs))assert.deepEqual(['2027-'+t[2],next('2027-'+t[2])].map(d=>open(g,c,d)),[true,false],c+' summer');
  g.run('transferMarketState.summerDays[seasonYear]=60;renderSummerCalendarControls()');
  assert.match(g.run("document.querySelector('#summer-calendar-progress-label').textContent"),/closes 4 September/);
 }
 console.log('PASS transfer windows: nine leagues open and close on their own dates in January and summer; bids, offers, manual sales and loans stop with the buyer; MLS and untracked clubs are not checked.');
})().catch(e=>{console.error(e);process.exitCode=1;});
