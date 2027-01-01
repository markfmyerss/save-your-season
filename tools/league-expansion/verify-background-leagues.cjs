'use strict';
// Phase B2. Real career scripts in Node VM; DOM and storage are stubs.
//   node verify-background-leagues.cjs [published main checkout] [--seasons=N]
// With a checkout: version 7 careers must play on to an identical save.
const assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),{makeContext}=require(path.join(root,'verify-career-runtime.cjs'));
const now='2027-01-01T18:00:00Z',args=process.argv.slice(2),baseline=args.find(a=>!a.startsWith('--')),seasons=Number(args.find(a=>a.startsWith('--seasons='))?.slice(10)??1);
const mode=args.includes('--realistic')?'realistic':'manual';
const pinned=['liga-portugal','eredivisie'],plain=x=>JSON.parse(JSON.stringify(x));
function career(club,restored=null,dir=root,seed=12345){
  const {c,run}=makeContext(club,true,restored,dir,now);
  c.confirm=()=>true;c.scrollTo=()=>{};c.location.reload=()=>{c.reloaded=true;};c.Math=Object.create(Math);
  c.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  run('commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;globalThis.commits=(globalThis.commits??0)+1;return {revision:"vm-"+commits,raw}}');
  run(quiet+'initializeSeason();'); // the game's own start-up, new or reopened
  return {c,run};
}
const quiet=`for(const name of ["renderCalendar","renderMatchdays","showFixture","updateLiveFixture","addReportToView","renderFitnessCalendar","renderFitnessSettings","renderMatchManagement","renderSimulationControls","renderMarketClubFilter","renderMarket","renderShortlist","renderValuationReview","renderSummerCalendarControls","renderMarketOfferNotice"])globalThis[name]=()=>{};
selectFixture=f=>{selectedFixture=f};renderStandings=(sorted=rankedStandings())=>sorted.findIndex(x=>x.club===managedClub)+1;
showDate=()=>{trainingUpdate();boardUpdate();month=new Date(Date.UTC(simulationDate.getUTCFullYear(),simulationDate.getUTCMonth(),1));newsUpdate();};`;
async function season(t,mode){
  const {c,run}=t;run(`simulationScope='continuous';matchSpeed.value='fast';transferMarketState.pause=false;simulationRunPurpose='continuous';transferMarketState.mode=${JSON.stringify(mode)};`);
  // Keep an unattended club's squad playable; the same call runs in both versions.
  for(let n=0;!run('atEnd');n++){if(n>25000)throw Error('Season did not finish: '+run('iso(simulationDate)+" squad "+managedPlayers().length+" ready "+managedSquadReady()'));run('(()=>{let n=0;while(!atEnd&&n<2){advanceSeason();n++}})()');}
  assert.equal(run('worldPending(careerWorld.current)'),false);
  assert(await run('automaticRolloverTask??finishSummerWindow()'),'Rollover refused');assert(c.reloaded);
  return c.savedRaw;
}
const stripped=raw=>{const s=JSON.parse(raw);delete s.savedAt;return JSON.stringify(s);};
function tables(run){return plain(JSON.parse(run('JSON.stringify(careerWorld.current.map(r=>[r.ledger.leagueId,r.ledger.clubs,worldRank(r.ledger,r.deciders),r.ledger.scores.length,worldLedgerFixtures(r.ledger).map(f=>f.date)]))')));}

(async()=>{
  const {run}=career('Arsenal');
  // Tie-break rules: [club, points, gf, ga, wins] and head-to-head results.
  const rank=(id,rows,matches)=>JSON.parse(run(`JSON.stringify(worldDomesticRank(${JSON.stringify(id)},${JSON.stringify(rows.map(([club,points,gf,ga,wins])=>({club,points,gf,ga,wins})))},${JSON.stringify(matches)}).map(r=>r.club))`));
  const two=[['A',50,60,30,15],['B',50,50,35,14]],beat=[['B','A',2,0],['A','B',1,0]];
  assert.deepEqual(rank('liga-portugal',two,beat),['B','A']);              // head-to-head goal difference first
  assert.deepEqual(rank('eredivisie',two,beat),['A','B']);                 // overall goal difference first
  assert.deepEqual(rank('liga-portugal',two,beat.slice(0,1)),['A','B']);    // one meeting only: not yet decisive
  const level=[['A',50,50,30,14],['B',50,50,30,15]];
  assert.deepEqual(rank('eredivisie',level,[['B','A',0,0],['A','B',1,0]]),['A','B']);
  assert.deepEqual(rank('liga-portugal',level,[['B','A',0,0],['A','B',0,0]]),['B','A']); // wins
  assert.equal(run('leagueDecidingGroups("eredivisie",worldDomesticRank("eredivisie",[{club:"A",points:50,gf:50,ga:30,wins:14},{club:"B",points:50,gf:50,ga:30,wins:14}],[]),[])[0].kind'),'Modeled final tiebreak');
  for(const id of pinned)for(let y=2027;y<=2039;y++){
    const dates=JSON.parse(run(`JSON.stringify(Array.from({length:34},(_,i)=>worldRoundDate("${id}","${y}-08-20",i)))`));
    assert(dates.every((d,i)=>!i||d>dates[i-1])&&dates.at(-1)<(y+1)+'-06-01',id+y);
  }
  console.log('PASS league rules and calendars');

  // Phase B3: every pair of performance spots, with and without titleholder clashes.
  run(`globalThis.b3=(()=>{
    const ids=Object.keys(careerEuropeanAccess()),association=currentEuropeanAssociations();
    const rankings=Object.fromEntries(ids.map(id=>[id,worldOpeningData(id).table.map(r=>worldCanonicalClub(r[0]))]));
    const template=Object.fromEntries(europeanKeys.map(k=>[k,Object.keys(europeanCompetitions[k].data.clubs).map(worldCanonicalClub)]));
    let cases=0;
    for(const [i,a] of ids.entries())for(const b of ids.slice(i+1))for(const holders of [{},{champions:rankings[a][4],europa:rankings[a][5],conference:rankings[b][9]},{champions:rankings[a][0],europa:rankings[b][8],conference:rankings[a][9]},{champions:"Club Brugge",europa:"Celtic",conference:"Torreense"}]){
      const q=allocateEuropeanPlaces({rankings,cupWinners:{},titleholders:holders,template,association,performanceSpots:[a,b],access:careerEuropeanAccess()});
      const all=europeanKeys.flatMap(k=>q.fields[k].map(r=>r.club)),fail=m=>{throw Error(m+" "+a+" "+b+" "+JSON.stringify(holders));};
      if(all.length!==108||new Set(all).size!==108)fail("Field size");
      const inUcl=new Set(q.fields.champions.map(r=>r.club));
      for(const id of ids)for(const c of rankings[id].slice(0,careerEuropeanAccess()[id][0]))if(!inUcl.has(c))fail("Missing direct place: "+c);
      for(const id of [a,b]){const spot=q.fields.champions.find(r=>r.league===id&&r.reason.startsWith("European Performance Spot"));if(!spot)fail("No spot "+id);if(rankings[id].slice(0,rankings[id].indexOf(spot.club)).some(c=>!inUcl.has(c)))fail("Spot skipped a club");}
      if(holders.conference!=="Torreense"&&all.includes("Torreense"))fail("Permanent cup entrant");
      for(const key of europeanKeys){const m=assignEuropeanTemplateSlots(newChampionsSeason("1900-01-01",key),q.fields[key],association);
        for(const f of newChampionsSeason("1900-01-01",key).fixtures){const x=association[m.get(f[1])];if(x&&x===association[m.get(f[2])])fail("Same-country fixture");}}
      cases++;
    }
    const plainQ=allocateEuropeanPlaces({rankings,cupWinners:{},titleholders:{},template,association,performanceSpots:[],access:careerEuropeanAccess()});
    return {cases,coverage:plainQ.coverage,reason:plainQ.fields.europa.find(r=>r.club===rankings["liga-portugal"][2]).reason};
  })()`);
  const b3=plain(run('b3'));assert.equal(b3.cases,84);assert(!('cup' in b3.coverage.eredivisie)&&b3.coverage.bundesliga.cup===false);assert.match(b3.reason,/approximated place/);
  const race=plain(run('currentEuropeanPerformance()'));assert.equal(race.ranking.length,7);assert.equal(race.ranking.find(r=>r.id==='liga-portugal').clubs,5);assert.equal(race.ranking.find(r=>r.id==='eredivisie').clubs,6);
  assert.equal(run('currentEuropeanAssociations().Torreense'),'liga-portugal');assert(!run('worldUefaTopLeagues.includes("mls")||Object.keys(careerEuropeanAccess()).includes("mls")'));
  // An equal coefficient is settled by the real previous season: Portugal ahead of France, the Netherlands last.
  assert.deepEqual(plain(run(`(()=>{const o=Object.fromEntries(europeanKeys.map(k=>[k,newChampionsSeason("1900-01-01",k)]));return calculateEuropeanPerformance(o,currentEuropeanAssociations(),2026,[],careerEpsAssociations()).ranking.map(r=>r.id);})()`)),['premier-league','la-liga','bundesliga','liga-portugal','serie-a','ligue-1','eredivisie']);
  console.log('PASS European places: 84 spot and titleholder cases, seven-country ranking, real tie-break figures');

  // One new career per league: pinned list, selection, rosters, save round trip.
  let sample;
  for(const club of ['Arsenal','FC Barcelona','FC Bayern Munich','Juventus FC','Paris Saint-Germain','Wrexham','Real Valladolid']){
    const t=career(club),r=t.run;
    assert.equal(r('careerWorldLeagues.length'),9);assert.equal(r('careerWorld.current.length'),8);assert.equal(r('worldActiveLeagues.length'),7);
    assert.equal(r('careerClubs.length'),142);assert.equal(r('worldPlayableLeagues.length'),7);assert.equal(r('worldUefaTopLeagues.length'),5);
    for(const id of pinned){
      assert.equal(r(`worldLeagueIsPlayable("${id}")`),false);assert.equal(r(`worldScopedClubs["${id}"].some(c=>careerClubs.includes(c))`),false);
      assert.deepEqual(plain(r(`worldScopedClubs["${id}"].slice().sort()`)),plain(r(`p2OpeningProfile.additionalMarketClubs["${id}"].map(worldCanonicalClub).sort()`)));
      assert(r(`worldScopedClubs["${id}"].every(c=>marketCpuRoster(c).length>=15&&marketClubLeague(c)===leagueDefinition("${id}").name)`));
    }
    // No player is registered twice because his club is now in both lists.
    assert(r('(()=>{const seen=new Set();for(const c of new Set([...careerWorldMembership.keys(),...careerMarketLeagueCatalog.clubs()]))for(const p of marketCpuRoster(c)){const k=p.transfermarktId;if(!k)continue;if(seen.has(k))return false;seen.add(k);}return true;})()'));
    assert(await r('storeSeason()'));
    const save=JSON.parse(t.c.savedRaw);assert.equal(save.version,8);assert.equal(save.world.version,6);assert.equal(save.world.leagues.length,9);
    const again=career(club,plain(r('parseSeasonSave(savedRaw)')));assert.equal(again.run('careerWorldLeagues.length'),9);
    assert(await again.run('storeSeason()'));assert.equal(JSON.stringify(JSON.parse(again.c.savedRaw).world),JSON.stringify(save.world),'World changed on reload: '+club);
    sample??={t,save};
  }
  // Older world versions carry no list and always mean the original seven.
  assert.equal(sample.t.run('worldPinnedLeagues({version:5}).length'),7);
  const reject=(change,pattern)=>{const s=plain(sample.save);change(s);sample.t.c.badRaw=JSON.stringify(s);assert.throws(()=>sample.t.run('parseSeasonSave(badRaw)'),pattern);};
  reject(s=>{delete s.world.leagues;},/league list/);
  reject(s=>{s.world.leagues.pop();},/league list/);
  reject(s=>{s.world.leagues.push('mls');},/league list/);
  reject(s=>{s.version=7;},/Invalid world save/);
  reject(s=>{s.world.version=5;},/Invalid world save/);
  reject(s=>{s.world.current=s.world.current.filter(r=>r.ledger.leagueId!=='eredivisie');},/Missing pinned/);
  reject(s=>{s.world.current.find(r=>r.ledger.leagueId==='eredivisie').ledger.clubs[0]='Invented FC';},/Invalid club cohort/);
  reject(s=>{s.version=9;},/Invalid season save/);
  console.log('PASS seven new careers: nine leagues, 142 playable clubs, version 8 round trip, eight damaged saves refused');

  if(baseline){
    const dir=path.resolve(baseline);assert.notEqual(dir,root);
    const old=career('Arsenal',null,dir);
    old.c.raw8=JSON.stringify(sample.save);assert.throws(()=>old.run('parseSeasonSave(raw8)'),/Invalid|Unsupported/,'Published code must refuse version 8');
    for(const [club,mode] of [['Arsenal','realistic'],['Real Valladolid','manual']]){
      const first=career(club,null,dir);assert(await first.run('storeSeason()'));
      const start=first.c.savedRaw;assert.equal(JSON.parse(start).version,7);
      const play=where=>{const reader=career(club,null,where);reader.c.startRaw=start;return season(career(club,plain(reader.run('parseSeasonSave(startRaw)')),where),mode);};
      const after=await play(root),before=await play(dir);
      assert.equal(JSON.parse(after).version,7);assert.equal(stripped(after),stripped(before),'Existing career diverged: '+club);
      sample.t.c.rolled=after;assert.equal(sample.t.run('parseSeasonSave(rolled).world.current.length'),6);
      console.log('PASS existing career identical after a full season and summer:',club,mode,after.length,'characters');
    }
  }

  if(baseline){
    // The extra leagues must not disturb the original seven: same seed, same season.
    const play=async dir=>{
      let q=99;const real=Math.random;Math.random=()=>{q=(Math.imul(q,1664525)+1013904223)>>>0;return q/4294967296;};
      const t=career('Arsenal',null,dir);Math.random=real;
      t.run(`globalThis.grab=()=>JSON.stringify([rankedStandings(),[...reports.values()].map(r=>r.label),...careerWorld.current.filter(r=>worldActiveLeagues.includes(r.ledger.leagueId)).map(r=>r.ledger)]);
        const finishOriginal=finishSummerWindow;finishSummerWindow=function(){globalThis.grabbed??=grab();return finishOriginal();}`);
      await season(t,'manual');return t.run('globalThis.grabbed??grab()');
    };
    assert.equal(await play(root),await play(path.resolve(baseline)),'Added leagues changed the original seven');
    console.log('PASS original seven leagues and managed matches identical with and without the added leagues');
  }

  // Play new careers through complete seasons.
  // Nobody renews this club's contracts, so expiries are off for the long run.
  const unattended=t=>{t.run('expiringManagedPlayers=()=>[]');return t;};
  let t=unattended(career('Arsenal'));
  for(let y=0;y<seasons;y++){
    const began=performance.now(),raw=await season(t,mode),year=2026+y,ended=Math.round((performance.now()-began)/1000);
    for(const [id,clubs,ranked,count] of tables(t.run).filter(x=>pinned.includes(x[0]))){
      const games=clubs.length*(clubs.length-1);assert.equal(count,games);
      assert(ranked.every(r=>r.played===34));const sum=k=>ranked.reduce((n,r)=>n+r[k],0);
      assert.equal(sum('gf'),sum('ga'));assert.equal(sum('wins'),sum('losses'));assert.equal(sum('points'),3*sum('wins')+sum('draws'));assert.equal(sum('wins')*2+sum('draws'),2*games);
      console.log(' ',year,id,ranked[0].club,ranked[0].points,'pts; last',ranked.at(-1).points,'pts;',(sum('gf')/games).toFixed(2),'goals a match');
    }
    const squads=JSON.parse(t.run(`JSON.stringify(Object.values(worldScopedClubs).flat().map(c=>{const r=marketCpuRoster(c);return [c,r.length,r.filter(p=>p.position==="GK").length];}))`));
    assert(squads.every(([,n,k])=>n>=15&&n<=45&&k>=1),'Unhealthy squad: '+JSON.stringify(squads.filter(([,n,k])=>n<15||n>45||k<1)));
    assert(t.run('(()=>{const seen=new Set();for(const c of new Set([managedClub,...careerWorldMembership.keys(),...careerMarketLeagueCatalog.clubs()]))for(const p of c===managedClub?managedPlayers():marketCpuRoster(c)){const k=p.transfermarktId;if(!k)continue;if(seen.has(k))return false;seen.add(k);}return true;})()'),'A player is at two clubs');
    console.log('  squads',Math.min(...squads.map(s=>s[1]))+'-'+Math.max(...squads.map(s=>s[1])),'players, keepers',Math.min(...squads.map(s=>s[2]))+'+');
    const save=plain(t.run('parseSeasonSave(savedRaw)'));
    assert.equal(save.version,8);assert.equal(save.opening.year,year+1);assert.equal(save.world.leagues.length,9);assert.equal(save.world.current.length,8);
    for(const id of pinned){
      const next=save.world.current.find(r=>r.ledger.leagueId===id),past=save.world.history.filter(r=>r.ledger.leagueId===id);
      assert.equal(past.length,y+1);assert.deepEqual([...next.ledger.clubs].sort(),[...past[0].ledger.clubs].sort());assert(next.ledger.scores.every(s=>s===null));
    }
    for(const key of ['champions','europa','conference'])assert.equal(new Set(save.opening[key].clubs).size,36);
    const field=key=>save.opening[key].clubs,every=['champions','europa','conference'].flatMap(field);assert.equal(new Set(every).size,108);
    for(const [id,,ranked] of tables(t.run).filter(x=>pinned.includes(x[0]))){
      const order=ranked.map(r=>r.club),count=key=>order.filter(c=>field(key).includes(c)).length;
      order.slice(0,id==='eredivisie'?1:2).forEach(c=>assert(field('champions').includes(c),c));
      assert(order.slice(0,id==='eredivisie'?4:5).every(c=>every.includes(c)),'A place by league position was lost: '+id);
      console.log('  Europe',id,count('champions')+'/'+count('europa')+'/'+count('conference'));
    }
    assert(!every.includes('Torreense')||Object.values(t.run('JSON.stringify(europeanKeys.map(k=>seasonOpening[k].winner))')).join('').includes('Torreense'));
    assert.equal(save.opening.champions.performanceSpots.ranking.length,7);assert.equal(save.opening.champions.performanceSpots.status,'final');
    console.log('  Spots',save.opening.champions.performanceSpots.ranking.map(r=>r.id+' '+r.coefficient/1000).join(', '));
    console.log('PASS season',year,'and summer:',raw.length,'characters,',ended+'s; last Dutch round',save.world.current.find(r=>r.ledger.leagueId==='eredivisie').ledger.days.length,'fixtures scheduled');
    if(y+1<seasons)t=unattended(career('Arsenal',save));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
