'use strict';
// P2C: yearly budgets and wage limits for Portuguese and Dutch clubs.
//   node verify-expansion-finances.cjs
const assert=require('node:assert/strict');
// A new career draws a few numbers while it loads; seed those too, so runs repeat.
let seed=2027;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const {career,season,unattended,plain}=require('./background-career-harness.cjs');
const ids=['liga-portugal','eredivisie'],round=n=>Math.round(n*100)/100,clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
const reopen=(t,raw,seed)=>{t.c.reopenRaw=raw;const save=plain(t.run('parseSeasonSave(reopenRaw)'));return {save,t:unattended(career(null,save,undefined,seed))};};
const json=(t,e)=>plain(JSON.parse(t.run('JSON.stringify('+e+')')));
// The owner's rule written out again, apart from the game's own function.
function expected({approved,opening,value,position,sales}){
  const scale=(1.15-.30*(position-1)/17)*clamp(value/opening,.6,2.5),january=approved.january*scale;
  return [round(Math.max(.25,clamp(january+.1*sales,.5*january,1.25*january))),round(Math.max(.75,approved.summer*scale))];
}
const inputs=`globalThis.financeInputs=(club,year)=>{const f=activeMarketExpansion.clubs.get(club),roster=marketCpuRoster(club),paid=roster.map(p=>marketWage(p,club));let sales=0;
  for(const m of transferMarketState.cpuMoves)if(m.windowKey===year+":summer"){if(m.to===club)sales-=m.fee;if(m.from===club)sales+=m.fee;}
  for(const d of negotiatedSignings.values())if(d.window==="summer"&&d.year===year&&(d.sellerClub??d.player.club)===club)sales+=d.fee/1e6;
  for(const d of outgoingDeals)if(d.kind==="sale"&&d.window==="summer"&&d.year===year&&d.club===club)sales-=d.fee;
  return {approved:f.approvedBudgetGbpMillions,opening:f.nonLoanRatedValueGbpMillions,value:roster.filter(p=>!realWorldLoanInfo(p,club)&&!activeIncomingLoanForPlayer(p)).reduce((n,p)=>n+marketValueMillions(p,club),0),sales,top:Math.max(12000,...paid),total:paid.reduce((a,b)=>a+b,0)};};`;
function check(t,finances,year,note){
  t.run(inputs);
  for(const [id,clubs] of finances.standings){
    const rows=clubs.flatMap((club,i)=>{const row=finances.budgets.find(r=>r[0]===club),x=json(t,`financeInputs(${JSON.stringify(club)},${year})`);return row?[{club,row,x,own:expected({...x,position:i+1})}]:[];});
    // P2D: a league's total may not pass 115% of its approved total; above that only the money over each club's minimum shrinks.
    for(const [k,key] of ['january','summer'].entries()){
      const limit=1.15*rows.reduce((n,r)=>n+r.x.approved[key],0),total=rows.reduce((n,r)=>n+r.own[k],0),least=[.25,.75][k],scale=Math.min(1,(limit-rows.length*least)/(total-rows.length*least));
      for(const r of rows)assert(Math.abs((least+(r.own[k]-least)*scale)-r.row[k+1])<.021,`${note} ${r.club}: ${r.row[k+1]} against ${(least+(r.own[k]-least)*scale)}`);
      if(rows.length)assert(rows.reduce((n,r)=>n+r.row[k+1],0)<=limit+.01,`${note} ${id} ${key} total`);
    }
  }
  for(const [id,clubs] of finances.standings){const rows=finances.budgets.filter(r=>clubs.includes(r[0]));if(!rows.length)continue;
    const now=rows.reduce((n,r)=>n+r[2],0),base=rows.reduce((n,r)=>n+json(t,`activeMarketExpansion.clubs.get(${JSON.stringify(r[0])}).approvedBudgetGbpMillions.summer`),0);
    assert(now/base>=.80&&now/base<=1.1501,`${note} ${id} total ${now} against ${base}`);assert(rows.every(r=>r[1]>=.25&&r[2]>=.75));
    console.log('PASS',note,id,'summer total',now.toFixed(0),'against approved',base.toFixed(0));}
}
(async()=>{
  let t=unattended(career('Arsenal',null,undefined,61));
  const fixed=json(t,'Object.fromEntries([...Object.values(worldScopedClubs)].flat().map(c=>[c,[expansionBudget(c,"january"),expansionBudget(c,"summer"),expansionWageScreen(c)]]))');
  assert.equal(t.run('seasonOpening.expansionFinances'),undefined);assert.equal(fixed.Benfica[1],55);assert.equal(fixed['Ajax Amsterdam'][1],39);
  console.log('PASS first season keeps the approved opening figures');

  const raw=await season(t,'realistic'),next=reopen(t,raw,62),f=next.save.opening.expansionFinances;
  assert.deepEqual(f.standings.map(r=>r[0]).sort(),ids.slice().sort());assert.equal(f.budgets.length,36);assert.equal(f.wages.length,36);
  check(t,f,2026,'after one season');
  // Wage limits: the opening rule on the new squad.
  for(const [club,cap,room] of f.wages){const x=json(t,`financeInputs(${JSON.stringify(club)},2026)`);assert(Math.abs(cap-x.top*1.2)<=1&&Math.abs(room-Math.max(x.top*.6,x.total*.12))<=1,club);}
  t=next.t;
  assert.deepEqual(json(t,'expansionWageScreen("Benfica")'),{wageCap:f.wages.find(r=>r[0]==='Benfica')[1],wageRoom:f.wages.find(r=>r[0]==='Benfica')[2]});
  // The summer under way still spends the allocation it opened with.
  assert.equal(t.run('activeTransferWindow()'),'summer');
  for(const club of ['Benfica','Moreirense','Ajax Amsterdam','Telstar'])assert.equal(t.run(`clubRecruitBudget(${JSON.stringify(club)})`),fixed[club][1],club);
  const moved=f.budgets.filter(([club,,summer])=>Math.abs(summer/fixed[club][1]-1)>.1).length;assert(moved>10,'Budgets should follow the clubs');
  t.run(`simulationScope='continuous';matchSpeed.value='fast';transferMarketState.pause=false;simulationRunPurpose='continuous';transferMarketState.mode='realistic';`);
  for(let n=0;t.run('!seasonOpening.inheritedSummerClosed');n++){assert(n<9000);t.run('advanceSeason()');}
  const closed=json(t,'seasonOpening.expansionFinances');assert.deepEqual(closed.standings,f.standings);check(t,closed,2026,'after the summer');
  for(let n=0;t.run('activeTransferWindow()')!=='january';n++){assert(n<30000);t.run('advanceSeason()');}
  for(const club of ['Benfica','Moreirense','Ajax Amsterdam','Telstar'])assert.equal(t.run(`clubRecruitBudget(${JSON.stringify(club)})`),closed.budgets.find(r=>r[0]===club)[1],club+' January');
  assert(json(t,'transferMarketState.cpuMoves.filter(m=>m.windowKey==="2027:january"&&Object.values(worldScopedClubs).flat().includes(m.to)).map(m=>remainingRecruitBudget(m.to))').every(n=>n>=0));
  console.log('PASS summer keeps its allocation; January uses the new one');

  // A Portuguese career: its own league stays on the managed rule, the Dutch one joins it.
  const own=unattended(career('Benfica',null,undefined,63)),g=reopen(own,await season(own,'manual'),64);
  const h=g.save.opening.expansionFinances;assert.equal(h.budgets.length,18);assert(h.budgets.every(([c])=>h.standings.find(r=>r[0]==='eredivisie')[1].includes(c)));
  assert.equal(h.wages.length,35);assert(!h.wages.some(([c])=>c==='Benfica'));
  const managed=new Map(g.save.opening.followOnBudgets);assert.equal(managed.size,18);
  own.run(inputs);const porto=json(own,'financeInputs("FC Porto",2026)'),place=h.standings.find(r=>r[0]==='liga-portugal')[1].indexOf('FC Porto')+1;
  expected({...porto,position:place}).forEach((n,i)=>assert(Math.abs(n-managed.get('FC Porto')[i?'summer':'january'])<.011));
  console.log('PASS managed and background clubs share one rule');

  // Custom budgets are the manager's own; damaged finances are refused.
  const custom=unattended(career('Arsenal',null,undefined,65));custom.run('budgetPlan={january:12,summer:34,mode:"custom"};budget=12;expansionFinancesOpen=()=>false');
  const c=reopen(custom,await season(custom,'manual'),66);assert.deepEqual(c.save.transfers.plan,{january:12,summer:34,mode:'custom'});
  assert(!('expansionFinances' in c.save.opening)&&c.t.run('clubRecruitBudget("Moreirense")')===.75);
  next.t.c.goodRaw=raw;
  for(const edit of ['s.opening.expansionFinances.budgets[0][1]=-1','s.opening.expansionFinances.wages[0][0]=s.opening.expansionFinances.wages[1][0]','s.opening.expansionFinances.standings=null']){
    next.t.c.brokenRaw=next.t.run(`(()=>{const s=unpackCareerSaveSections(JSON.parse(goodRaw));${edit};return JSON.stringify(packCareerSaveSections(s));})()`);
    assert.throws(()=>next.t.run('parseSeasonSave(brokenRaw)'),/club finances/);
  }
  console.log('PASS custom budgets, careers without the new figures, and save validation');
})().catch(e=>{console.error(e);process.exitCode=1;});
