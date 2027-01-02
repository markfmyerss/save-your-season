'use strict';
// P2A: per-league strength. New careers and new seasons open on the current
// version; seasons already under way, cups and Europe keep the shared setting.
//   node verify-league-balance.cjs
const assert=require('node:assert/strict');
const {career,season,unattended,plain}=require('./background-career-harness.cjs');
const close=(a,b,tolerance,note)=>assert(Math.abs(a-b)<=tolerance,note+': '+a+' against '+b);
const clubs={'premier-league':'Arsenal','la-liga':'Real Madrid','bundesliga':'FC Bayern Munich','serie-a':'Inter Milan','ligue-1':'Paris Saint-Germain','championship':'Middlesbrough','segunda-division':'Girona','liga-portugal':'Benfica','eredivisie':'Ajax Amsterdam'};
// Seeded league and cup forecasts for the two ends of the table.
const probe=`globalThis.balanceProbe=()=>{initializeMatchModel();const q=matchModel.references,names=Object.keys(q),plan=c=>({...q[c],lineup:q[c].names.map(name=>({name}))});
  const edge=c=>q[c].attack/q[c].defence,sorted=names.slice().sort((a,b)=>edge(b)-edge(a)),best=sorted[0],last=sorted.at(-1);
  const old=createMatchModel(seasonOpening.destinationPriorTable??seasonOpening.ratingTable??seasonTable,q,{goalMeanAnchor:seasonOpening.goalMeanAnchor,historicalMaximum:seasonOpening.ratingTable?.40:.65});
  const pair=[best,last,plan(best),plan(last)];
  return {version:seasonOpening.balanceVersion??null,power:matchModel.qualityPower,expected:leagueBalance(leagueBalanceVersion).detailed[careerLeagueId]??matchQualityPower,
    league:expectedGoals(...pair),cup:expectedGoals(...pair,false),shared:matchGoalMeans(old,...pair),goals:[leagueGoalTotal(matchModel),leagueGoalTotal(old)],records:careerWorld.current.map(r=>r.balanceVersion??null)};};`;
const look=run=>{run(probe);return plain(JSON.parse(run('JSON.stringify(balanceProbe())')));};
(async()=>{
  for(const [id,club] of Object.entries(clubs)){
    const {run}=career(club),p=look(run);assert.equal(run('careerLeagueId'),id);
    assert.equal(p.version,1);assert.equal(p.power,p.expected,id);
    assert.deepEqual(p.cup,p.shared,id+': cups must keep the shared setting');
    close(p.goals[0]/p.goals[1],1,.005,id+' goals');
    if(p.power===1.8)assert.deepEqual(p.league,p.shared,id);
    else assert(p.power>1.8&&p.league[0]-p.league[1]>p.shared[0]-p.shared[1],id+': the stronger club should gain');
    assert(p.records.every(v=>v===null),'The opening background season keeps its published scale');
  }
  console.log('PASS nine leagues: own strength, total goals held, cups and Europe unchanged');

  // A career saved before this change finishes its season as it was, then opens the next on the new version.
  const first=unattended(career('Benfica',null,undefined,31));
  first.run('delete seasonOpening.balanceVersion;delete seasonOpening.suspensionRules;matchModel=undefined');
  assert(await first.run('storeSeason()')!==false);
  first.c.reopenRaw=first.c.savedRaw;
  const old=plain(first.run('parseSeasonSave(reopenRaw)'));assert(!Object.hasOwn(old.opening,'balanceVersion')&&!Object.hasOwn(old.opening,'suspensionRules'));
  const second=unattended(career(null,old,undefined,32)),kept=look(second.run);
  assert.equal(kept.version,null);assert.equal(second.run('seasonOpening.suspensionRules??null'),null);assert.equal(kept.power,1.8);assert.deepEqual(kept.league,kept.shared);
  const raw=await season(second,'realistic');second.c.reopenRaw=raw;
  const next=plain(second.run('parseSeasonSave(reopenRaw)'));
  assert.equal(next.opening.balanceVersion,1);assert.equal(next.opening.suspensionRules,1);assert.equal(next.version,old.version,'No save version change');
  const third=career(null,next,undefined,33),moved=look(third.run);
  assert.equal(moved.power,moved.expected);assert(moved.records.every(v=>v===1));
  assert.deepEqual(moved.cup,moved.shared);
  console.log('PASS existing career: current season unchanged, next season on version 1, same save version');

  // Background: only the two approved leagues move, and only in versioned seasons.
  const means=(id,v)=>plain(JSON.parse(third.run(`JSON.stringify(worldScoreMeans(1.1,.9,"${id}"${v===undefined?'':','+v}))`)));
  for(const id of [...Object.keys(clubs),'mls']){
    if(['premier-league','serie-a'].includes(id))assert(means(id,1)[0]-means(id,1)[1]>means(id)[0]-means(id)[1],id);
    else assert.deepEqual(means(id,1),means(id),id);
  }
  // An unknown version is refused rather than guessed.
  third.c.goodRaw=raw;
  const refuse=edit=>{third.c.brokenRaw=third.run(`(()=>{const s=unpackCareerSaveSections(JSON.parse(goodRaw));${edit};return JSON.stringify(packCareerSaveSections(s));})()`);assert.throws(()=>third.run('parseSeasonSave(brokenRaw)'),/league balance/);};
  refuse('s.opening.balanceVersion=99');refuse('s.world.current[0].balanceVersion="1"');
  console.log('PASS background scope and save validation');
})().catch(e=>{console.error(e);process.exitCode=1;});
