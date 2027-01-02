'use strict';
// P2D: first-summer help for promoted clubs, and Portuguese and Dutch reinvestment.
//   node verify-recruitment.cjs
const assert=require('node:assert/strict');
// A new career draws a few numbers while it loads; seed those too, so runs repeat.
let seed=2027;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const {career,season,unattended,plain}=require('./background-career-harness.cjs');
const json=(t,e)=>plain(JSON.parse(t.run('JSON.stringify('+e+')')));
const open=(t,raw,seed)=>{t.c.reopenRaw=raw;const save=plain(t.run('parseSeasonSave(reopenRaw)'));return {save,t:unattended(career(null,save,undefined,seed))};};
const summer=t=>{t.run(`simulationScope='continuous';matchSpeed.value='fast';transferMarketState.pause=false;simulationRunPurpose='continuous';transferMarketState.mode='realistic';`);
  for(let n=0;t.run('!seasonOpening.inheritedSummerClosed');n++){assert(n<9000);t.run('advanceSeason()');}};
const moves=`transferMarketState.cpuMoves.filter(m=>m.windowKey==="2026:summer"&&m.fee>0).map(m=>[marketCanonicalClub(m.from),marketCanonicalClub(m.to),m.fee])`;
const count=(rows,club,i)=>rows.filter(r=>r[i]===club).length;
(async()=>{
  const t=unattended(career('Arsenal',null,undefined,81));
  assert.equal(t.run('seasonOpening.recruitmentRules'),1);assert.equal(t.run('seasonOpening.promotionSupport'),undefined);
  assert.equal(t.run('cpuSquadLimit("Burnley")'),31);assert.equal(t.run('recruitPriorityClubs([],marketToday()).length'),0);
  console.log('PASS nothing changes in the first season');

  // Work the figures out again from the squads, apart from the game's own function.
  t.run(`{const own=nextPromotionSupport;nextPromotionSupport=movement=>{
    const rows=own(movement);globalThis.supportCheck=JSON.stringify({rows,leagues:["premier-league","la-liga"].map(id=>{
      const up=movement.changes.filter(m=>m.to===id&&m.reason!=="relegation").map(m=>m.club);
      return {up,settled:movement.members[id].filter(c=>c!==managedClub&&!up.includes(c)).map(c=>[c,clubRecruitBudget(c),recruitmentContext(c).wageCap])};})});return rows;};}`);
  const raw=await season(t,'realistic'),seen=JSON.parse(t.run('supportCheck')),next=open(t,raw,82),support=next.save.opening.promotionSupport;
  assert.equal(support.length,6);assert.deepEqual(support,seen.rows);
  for(const {up,settled} of seen.leagues){
    assert.equal(up.length,3);assert.equal(settled.length,settled.some(r=>r[0]==='Liverpool')?16:17);
    const budget=settled.map(r=>r[1]).sort((a,b)=>a-b)[Math.floor(settled.length/2)],wage=settled.map(r=>r[2]).sort((a,b)=>a-b)[Math.floor(settled.length/4)];
    for(const club of up){const row=support.find(r=>r[0]===club);assert(Math.abs(row[1]-budget*next.t.run('promotionRules.budgetShare'))<.011,club);assert.equal(row[2],Math.round(wage));}
  }
  console.log('PASS promoted clubs get the budget and wage limit of their new league',JSON.stringify(support.map(r=>r.slice(0,2))));

  const s=next.t,names=support.map(r=>r[0]);
  for(const [club,budget,wage] of support){
    assert(s.run(`clubRecruitBudget(${JSON.stringify(club)})`)>=budget);assert.equal(s.run(`cpuSquadLimit(${JSON.stringify(club)})`),36);
    assert(s.run(`recruitmentContext(${JSON.stringify(club)}).wageCap`)>=wage);
  }
  assert.equal(s.run('cpuSquadLimit("Liverpool")'),31);assert.equal(s.run('cpuSquadLimit(managedClub)'),31);
  // A manager who wins promotion runs his own summer.
  assert.equal(s.run(`(()=>{const members={"premier-league":careerWorld.current.find(r=>r.ledger.leagueId==="la-liga").ledger.clubs.concat(managedClub)};return nextPromotionSupport({members,changes:[{club:managedClub,to:"premier-league",reason:"promotion"}]}).length;})()`),0);

  s.run(`globalThis.biggest={};{const run=runTransferMarket;runTransferMarket=function(...a){const r=run.apply(this,a);for(const [c] of seasonOpening.promotionSupport)biggest[c]=Math.max(biggest[c]??0,marketCpuRoster(c).length);return r;};}`);
  summer(s);const rows=json(s,moves),biggest=json(s,'biggest');
  const bought=names.map(c=>count(rows,c,1));
  assert(bought.every(n=>n<=12),JSON.stringify(bought));assert(bought.slice(0,3).reduce((a,b)=>a+b)>=9,'Premier League arrivals should sign players: '+bought);
  for(const club of names){assert(biggest[club]<=36,club+' '+biggest[club]);assert(s.run(`remainingRecruitBudget(${JSON.stringify(club)})`)>=0,club);}
  console.log('PASS promoted clubs sign players within their money and squad room',JSON.stringify(names.map((c,i)=>[c,bought[i],biggest[c]])));

  const world=json(s,'[...new Set(transferMarketState.cpuMoves.filter(m=>m.windowKey==="2026:summer").map(m=>marketCanonicalClub(m.to)))].filter(c=>c!=="Free agents").map(c=>[c,remainingRecruitBudget(c),marketCpuRoster(c).filter(p=>p.position==="GK"||/goalkeeper/i.test(p.position)).length])');
  assert(world.every(([c,left])=>c===s.run('managedClub')||left>=0));assert(world.every(([,,keepers])=>keepers>0));
  const level=json(s,'Object.fromEntries([...careerWorld.current.map(r=>[r.ledger.leagueId,r.ledger.clubs]),[careerLeagueId,rankedStandings().map(x=>x.club)]])');
  const big=['premier-league','la-liga','bundesliga','serie-a','ligue-1'].flatMap(id=>level[id]),small=[...level['liga-portugal'],...level.eredivisie];
  const mls=json(s,'careerMarketLeagueCatalog.clubs().map(marketCanonicalClub).filter(c=>expansionClubPolicy(c)?.leagueId==="mls")');
  const steps=rows.filter(r=>[...small,...mls].includes(r[0])&&big.includes(r[1])).length;assert(steps<=45,'step-ups '+steps);
  const spend=rows.filter(r=>small.includes(r[1])).reduce((n,r)=>n+r[2],0),sales=rows.filter(r=>small.includes(r[0])).reduce((n,r)=>n+r[2],0);
  console.log('PASS step-up ceiling, goalkeepers and budgets hold; step-ups',steps,'Portugal and the Netherlands bought for',spend.toFixed(0),'and sold for',sales.toFixed(0));

  // The help ends with the window and is not carried into another season.
  for(const club of names)assert.equal(s.run(`cpuSquadLimit(${JSON.stringify(club)})`),31);
  for(let n=0;s.run('activeTransferWindow()')!=='january';n++){assert(n<30000);s.run('advanceSeason()');}
  for(const club of names)assert.equal(s.run(`promotionSupportFor(${JSON.stringify(club)})`),null);
  console.log('PASS the help ends when the summer window shuts');

  // A season opened before these rules keeps its own summer exactly.
  const old=()=>{const copy=structuredClone(next.save);delete copy.opening.recruitmentRules;delete copy.opening.promotionSupport;return unattended(career(null,copy,undefined,83));};
  const a=old(),b=old();a.run('recruitPriorityClubs=()=>[];promotionSupportFor=()=>null;');
  for(const x of [a,b]){x.run(`simulationScope='continuous';matchSpeed.value='fast';transferMarketState.pause=false;simulationRunPurpose='continuous';transferMarketState.mode='realistic';`);for(let n=0;x.run('marketToday()')<'2027-07-20';n++){assert(n<9000);x.run('advanceSeason()');}}
  assert(json(a,moves).length>0);assert.deepEqual(json(b,moves),json(a,moves));
  console.log('PASS a summer already under way keeps the old market');

  s.c.goodRaw=raw;
  for(const edit of ['s.opening.promotionSupport[0][1]=-1','s.opening.promotionSupport[0][0]=s.opening.promotionSupport[1][0]','s.opening.promotionSupport={}','s.opening.recruitmentRules=9']){
    s.c.brokenRaw=s.run(`(()=>{const s=unpackCareerSaveSections(JSON.parse(goodRaw));${edit};return JSON.stringify(packCareerSaveSections(s));})()`);
    assert.throws(()=>s.run('parseSeasonSave(brokenRaw)'),/promoted club support|recruitment rules/);
  }
  console.log('PASS save validation');
})().catch(e=>{console.error(e);process.exitCode=1;});
