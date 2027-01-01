'use strict';
// Phase C1: managing Portuguese and Dutch clubs (save version 10, world version 8).
//   node tools/league-expansion/verify-pinned-careers.cjs [MAIN_BEFORE_C1] [--seasons=N]
// MAIN_BEFORE_C1 is a checkout of 269c1aa with today's data and the position fix.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {root,career,season,stripped,unattended,plain}=require('./background-career-harness.cjs');
const args=process.argv.slice(2),baseline=args.find(a=>!a.startsWith('--')),seasons=Number(args.find(a=>a.startsWith('--seasons='))?.slice(10)??1);
const pinned=['liga-portugal','eredivisie'],reopen=(t,raw)=>{t.c.reopenRaw=raw;return career(null,plain(t.run('parseSeasonSave(reopenRaw)')));};
(async()=>{
  // 1. Every selectable club opens with its released squad, real results and a full team.
  const probe=career('Arsenal'),clubs=plain(probe.run('Object.values(worldScopedClubs).flat()')),held=plain(probe.run('Object.keys(careerClubsOnHold)'));
  assert.equal(probe.run('careerClubs.length'),178);assert.deepEqual(held,['Moreirense','Rio Ave']);
  let sample;
  for(const club of clubs){
    if(held.includes(club)){assert.equal(probe.run(`canStartCareerAt(${JSON.stringify(club)})`),false);continue;}
    const t=career(club),r=t.run;
    const x=plain(r(`(()=>{const squad=managedPlayers(),plan=managedMatchPlan(true,{}),source=p2ExternalRoster(managedClub),data=backgroundLeagueData[careerLeagueId];return {
      managedClub,league:careerLeagueId,squad:squad.length,source:source.length,keepers:squad.filter(p=>p.position==="GK").length,xi:plan.lineup.filter(Boolean).length,bench:plan.bench.length,
      stranded:plan.lineup.filter((p,i)=>playerRoleFit(p,managedClub,plan.roles[i])===2).map(p=>p.name),results:seasonRealResults.length,fixtures:seasonFixtures.length,
      published:data.realResults.filter(m=>m[0]<=seasonOpening.startDate).length,world:careerWorld.version,background:careerWorld.current.length,
      budget:budgetPlan,approved:activeMarketExpansion.clubs.get(managedClub).approvedBudgetGbpMillions,window:[januaryOpening,januaryClosing,summerMarketEnd(seasonYear)],
      crest:Boolean(clubCrestUrls[managedClub]),kit:Boolean(homeKitThemes[managedClub]),currency:careerCurrency,cup:cupKeys}})()`));
    assert.equal(x.managedClub,club);assert(pinned.includes(x.league));assert.equal(x.squad,x.source);assert(x.squad>=20&&x.keepers>=2,club);
    assert.equal(x.xi,11,club);assert(x.bench>=9);assert(x.stranded.length<=1,club+' out of position: '+x.stranded);
    assert.equal(x.results,x.published);assert.equal(x.results+x.fixtures,306);assert.equal(x.world,8);assert.equal(x.background,8);
    assert.equal(x.budget.january,x.approved.january);assert.equal(x.budget.summer,x.approved.summer);assert.equal(x.currency,'EUR');assert(x.crest&&x.kit,club);
    assert.deepEqual(x.window,x.league==='eredivisie'?['2027-01-04','2027-02-02','2027-09-02']:['2027-01-04','2027-02-01','2027-09-04']);
    assert.deepEqual(x.cup,x.league==='eredivisie'?['knvb']:['taca']);
    assert(r('(()=>{const seen=new Set();for(const c of new Set([...careerWorldMembership.keys(),...careerMarketLeagueCatalog.clubs()]))for(const p of c===managedClub?managedPlayers():marketCpuRoster(c)){const k=p.transfermarktId;if(!k)continue;if(seen.has(k))return false;seen.add(k);}return true;})()'),'Player registered twice: '+club);
    if(club==='Ajax Amsterdam'){assert(await r('storeSeason()'));sample={t,save:JSON.parse(t.c.savedRaw)};}
  }
  console.log('PASS',clubs.length-held.length,'clubs open with a full team, real results and approved budgets; held:',held.join(', '));

  // 2. Saves.
  {const {t,save}=sample;assert.equal(save.version,10);assert.equal(save.world.version,8);assert.equal(save.world.primaryLeagueId,'eredivisie');
    const again=reopen(t,t.c.savedRaw);assert.equal(again.run('managedClub'),'Ajax Amsterdam');assert(await again.run('storeSeason()'));
    assert.equal(JSON.stringify(JSON.parse(again.c.savedRaw).world),JSON.stringify(save.world));
    const reject=(change,pattern)=>{const s=plain(save);change(s);t.c.badRaw=JSON.stringify(s);assert.throws(()=>t.run('parseSeasonSave(badRaw)'),pattern);};
    reject(s=>{delete s.world.managed;},/league list/);reject(s=>{s.world.managed.pop();},/league list/);reject(s=>{s.world.cups=['taca'];},/league list/);reject(s=>{s.world.leagues.pop();},/league list/);
    reject(s=>{s.version=9;},/managed league identity/);reject(s=>{s.world.version=7;},/Invalid world save/);reject(s=>{s.version=11;},/managed league identity/);
    reject(s=>{s.managedClub='Arsenal';},/managed league identity/);reject(s=>{s.world.current.pop();},/Missing pinned/);
    console.log('PASS version 10 round trip, nine damaged saves refused');}

  // 3. Cups open on the real last 16; the Portuguese quarter-finals and semi-finals follow the real draw.
  {const t=career('Benfica'),r=t.run,cups=plain(r('seasonOpening.cups'));
    assert.equal(cups.taca.background,false);assert.equal(cups.knvb.background,true);
    for(const key of ['taca','knvb']){assert.equal(cups[key].fixtures.length,8);assert.equal(cups[key].clubs.length,16);}
    const drawn=plain(r(`(()=>{const out=[];for(let n=0;n<40;n++){const s=structuredClone(seasonOpening.cups.taca);s.cutoff??="2027-01-01";
      for(const stage of ["round-of-16","quarterfinals","semifinals","final"]){for(const f of s.fixtures.filter(f=>f[5]===stage))s.matches[f[4]]??={homeGoals:1,awayGoals:0,winner:Math.random()<.5?f[1]:f[2]};progressCup(s);}
      out.push(s);}return out;})()`));
    const side={};[['Sporting CP','Felgueiras 1932','Marítimo','Gil Vicente','Braga'],['FC Porto','Mafra','Benfica','SC Farense','Académica de Coimbra']].forEach((list,i)=>list.forEach(c=>side[c]=i));
    for(const s of drawn){const at=x=>s.fixtures.filter(f=>f[5]===x);assert.equal(at('quarterfinals').length,4);assert.equal(at('semifinals').length,2);assert.equal(at('final').length,1);assert(s.winner);
      const quarter=c=>at('quarterfinals').find(f=>f.slice(1,3).includes(c));
      assert.equal(quarter('Benfica')[1],'Benfica');assert.equal(quarter('FC Porto')[1],'FC Porto');assert.equal(quarter('FC Porto')[2],'Mafra');
      for(const f of at('semifinals'))assert.equal(side[f[1]],side[f[2]]);assert.notEqual(side[at('final')[0][1]],side[at('final')[0][2]]);}
    assert.equal(r('cupNeutralVenue("taca","semifinals")'),true);assert.equal(r('cupNeutralVenue("knvb","semifinals")'),false);
    console.log('PASS cups: real last 16 and the real Portuguese draw');
    // Cup winners take one of the existing Europa League places.
    const alloc=winners=>plain(r(`(()=>{const rankings=Object.fromEntries(careerUefaLeagues().map(id=>[id,worldOpeningData(id).table.map(x=>worldCanonicalClub(x[0]))])),association=currentEuropeanAssociations();
      const template=Object.fromEntries(europeanKeys.map(k=>[k,Object.keys(europeanCompetitions[k].data.clubs).map(worldCanonicalClub)]));
      const q=allocateEuropeanPlaces({rankings,cupWinners:${JSON.stringify(winners)},titleholders:{},template,association,access:careerEuropeanAccess()});
      return {ranking:rankings["liga-portugal"],fields:q.fields};})()`));
    const base=alloc({}),order=base.ranking,inField=(q,k)=>q.fields[k].filter(e=>e.league==='liga-portugal').map(e=>e.club),reason=(q,c)=>Object.values(q.fields).flat().find(e=>e.club===c)?.reason;
    for(const winner of [order[9],'Torreense','Mafra']){const q=alloc({'liga-portugal':winner});assert(inField(q,'europa').includes(winner));assert.equal(reason(q,winner),'Domestic cup winner');
      assert(inField(q,'champions').includes(order[0])&&inField(q,'champions').includes(order[1])&&inField(q,'europa').includes(order[2]));assert(inField(q,'conference').includes(order[3]),winner);
      assert.equal(new Set(Object.values(q.fields).flat().map(e=>e.club)).size,108);}
    const top=alloc({'liga-portugal':order[0]});assert(inField(top,'champions').includes(order[0])&&inField(top,'europa').includes(order[2])&&inField(top,'europa').includes(order[3]));
    console.log('PASS European places: mid-table, lower-division and already-qualified cup winners');}

  // 4. Transfers and loans at a managed Dutch club.
  {const t=unattended(career('Ajax Amsterdam')),r=t.run;
    r("simulationScope='continuous';matchSpeed.value='fast';transferMarketState.pause=false;simulationRunPurpose='continuous';transferMarketState.mode='manual'");
    for(let n=0;r('activeTransferWindow()')!=='january';n++){if(n>6000)throw Error('January window never opened');r('advanceSeason()');}
    assert(r('iso(simulationDate)')>='2027-01-04');
    const gate=(who,from,to,kind)=>plain(r(`expansionRouteStatus(${who},${JSON.stringify(from)},${JSON.stringify(to)},${JSON.stringify(kind)})`));
    const own='managedPlayers().find(p=>p.position==="MID"&&!realWorldLoanInfo(p,managedClub))',borrowed='managedPlayers().find(p=>realWorldLoanInfo(p,managedClub))';
    assert.equal(gate(own,'Ajax Amsterdam','Arsenal','sale').allowed,true);assert.equal(gate(own,'Ajax Amsterdam','Heerenveen','loan').allowed,true);assert.equal(gate(own,'Ajax Amsterdam','Arsenal','loan').allowed,true);
    assert.equal(gate(borrowed,'Ajax Amsterdam','Arsenal','sale').allowed,false);assert.equal(r(`canDepart(${borrowed},"loan")`),false);
    assert.equal(gate(own,'Ajax Amsterdam','LA Galaxy','loan').allowed,false);
    assert.equal(gate('marketCpuRoster("FC Porto").find(p=>expansionPlayerRecord(p)?.recruit)','FC Porto','Ajax Amsterdam','loan').allowed,true);
    for(const [kind,to,fee] of [['sale','Arsenal',5],['loan','Heerenveen',0]]){
      const before=r('budget'),n=r('managedPlayers().length'),there=r(`marketCpuRoster(${JSON.stringify(to)}).length`);
      const name=await r(`(async()=>{const p=${own};return await completeOutgoingTransfer({player:p,kind:"${kind}",window:"january",fee:${fee},club:${JSON.stringify(to)}})?p.name:null})()`);
      assert(name,kind+' refused');assert.equal(r('managedPlayers().length'),n-1);assert.equal(r(`marketCpuRoster(${JSON.stringify(to)}).filter(p=>p.name===${JSON.stringify(name)}).length`),1);
      assert.equal(r(`marketCpuRoster(${JSON.stringify(to)}).length`),there+1);assert(Math.abs(r('budget')-before-fee)<1e-9);
      assert.notEqual(r(`playerRoleFit(marketCpuRoster(${JSON.stringify(to)}).find(p=>p.name===${JSON.stringify(name)}),${JSON.stringify(to)},"CM")`),undefined);
    }
    // An incoming loan from another new-league club, through the game's own request.
    r("transferMarketState.mode='realistic'");
    const signed=await r(`(async()=>{for(const p of marketPlayers){const a=marketTransferAvailability(p);if(a.reason||!["FC Porto","Benfica","PSV Eindhoven","FC Utrecht","Braga"].includes(a.club))continue;
      for(const expectedRole of ["development","rotation","starter"]){const x=await requestIncomingLoan(p,{wageShare:100,expectedRole,optionFee:null});if(x.ok)return [p.name,a.club];}}return null;})()`);
    assert(signed,'No incoming loan accepted');
    assert.equal(r('careerLoans().filter(l=>l.status==="active").length'),1);assert.equal(r(`marketCpuRoster(${JSON.stringify(signed[1])}).some(p=>p.name===${JSON.stringify(signed[0])})`),false);
    assert(await r('storeSeason()'));const again=reopen(t,t.c.savedRaw);assert.equal(again.run('managedPlayers().length'),r('managedPlayers().length'));
    // The loan ends in summer and the player returns once.
    unattended(again);const raw=await season(again,'manual'),next=reopen(again,raw);
    assert.equal(next.run(`marketCpuRoster(${JSON.stringify(signed[1])}).filter(p=>p.name===${JSON.stringify(signed[0])}).length`),1,'Loan return');
    assert.equal(next.run(`managedPlayers().some(p=>p.name===${JSON.stringify(signed[0])})`),false);
    console.log('PASS sale, loan out, loan in from',signed[1],'and summer return');}

  // Relegation places: a plain notice at season end and no other effect.
  {const r=career('Telstar').run;
    for(const [rank,text] of [[18,/18th, a relegation place/],[17,/17th, a relegation place/],[16,/16th, the relegation play-off place/],[15,/^$/]]){
      r(`(()=>{atEnd=true;const rows=[...standings.values()].filter(x=>x.club!==managedClub);rows.forEach((x,i)=>x.points=100-2*i);standings.get(managedClub).points=101-2*(${rank}-1);})()`);
      assert.equal(r('rankedStandings().findIndex(x=>x.club===managedClub)+1'),rank);assert.match(r('pinnedRelegationNotice()'),text);}
    assert.equal(career('FC Bayern Munich').run('atEnd=true,pinnedRelegationNotice()'),'');
    console.log('PASS relegation notice for 16th to 18th');}

  // Switch-off: new careers return to version 9 and the original clubs; version 10 saves still open.
  {const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'c1-off-'));
    try{
      for(const name of fs.readdirSync(root))if(!['.git','league-world.js'].includes(name))fs.symlinkSync(path.join(root,name),path.join(dir,name));
      const source=fs.readFileSync(path.join(root,'league-world.js'),'utf8'),off=source.replace('const pinnedCareersOpen=true;','const pinnedCareersOpen=false;');assert.notEqual(off,source);
      fs.writeFileSync(path.join(dir,'league-world.js'),off);
      const t=career('Arsenal',null,dir);assert(await t.run('storeSeason()'));const save=JSON.parse(t.c.savedRaw);assert.equal(save.version,9);assert.equal(t.run('Object.hasOwn(seasonOpening.cups,"taca")'),false);
      assert.equal(t.run('canStartCareerAt("Benfica")'),false);assert.equal(t.run('canStartCareerAt("Arsenal")'),true);
      t.c.raw10=JSON.stringify(sample.save);const open=career(null,plain(t.run('parseSeasonSave(raw10)')),dir);assert.equal(open.run('managedClub'),'Ajax Amsterdam');assert(await open.run('storeSeason()'));assert.equal(JSON.parse(open.c.savedRaw).version,10);
      console.log('PASS switch-off');
    }finally{fs.rmSync(dir,{recursive:true,force:true});}}

  // 5. Full seasons.
  for(const [club,mode] of [['Benfica','realistic'],['Telstar','manual'],['Arsenal','realistic']]){
    let t=unattended(career(club));
    for(let n=0;n<seasons;n++){
      const year=2026+n,raw=await season(t,mode);
      const done=plain(t.run(`({table:rankedStandings().map(x=>[x.club,x.played,x.points]),cups:Object.fromEntries(Object.entries(seasonOpening.cups).map(([k,s])=>[k,s.winner])),pos:rankedStandings().findIndex(x=>x.club===managedClub)+1})`));
      assert.equal(JSON.parse(raw).version,10);t.c.rolledRaw=raw;assert.equal(t.run('parseSeasonSave(rolledRaw).opening.year'),year+1);assert(done.cups.taca&&done.cups.knvb,'Cup unfinished');
      const next=reopen(t,raw),q=plain(next.run('europeanKeys.flatMap(k=>seasonOpening[k].qualification.map(x=>({...x,key:k})))'));
      assert.equal(new Set(q.map(x=>x.club)).size,108);
      for(const key of ['taca','knvb'])assert(q.some(x=>x.club===done.cups[key]&&x.key!=='conference'),'Cup winner missed Europe: '+done.cups[key]);
      for(const key of ['taca','knvb'])assert.equal(next.run(`seasonOpening.cups.${key}.fixtures.length`),32);
      if(club!=='Arsenal'){assert(done.table.every(x=>x[1]===34));assert.deepEqual(next.run('seasonTable.map(x=>x[0]).sort().join()'),done.table.map(x=>x[0]).sort().join());
        assert.equal(next.run('managedClub'),club);assert(next.run('budgetPlan.january')>=.25&&next.run('budgetPlan.summer')>=.75);}
      assert(next.run('(()=>{const bad=[];for(const clubs of Object.values(worldScopedClubs))for(const c of clubs){const s=c===managedClub?managedPlayers():marketCpuRoster(c);if(s.length<15||s.filter(p=>p.position==="GK").length<1)bad.push(c+s.length);}return bad.join()})()')==='','Thin squad');
      console.log('PASS',club,mode,year+'/'+(year-1999),'finished',done.pos+', champions',done.table[0][0],done.table[0][2]+', last',done.table.at(-1)[2]+', Taça',done.cups.taca+', KNVB Cup',done.cups.knvb+',',raw.length,'characters');
      t=unattended(next);
    }
  }

  // 6. Careers that started on ten leagues are untouched.
  if(baseline){
    const dir=path.resolve(baseline);assert.notEqual(dir,root);
    const old=career('Arsenal',null,dir);old.c.raw10=JSON.stringify(sample.save);assert.throws(()=>old.run('parseSeasonSave(raw10)'),/Invalid|Unsupported/,'Published code must refuse version 10');
    for(const [club,mode] of [['Arsenal','realistic'],['FC Bayern Munich','manual']]){
      const first=career(club,null,dir);assert(await first.run('storeSeason()'));const start=first.c.savedRaw;assert.equal(JSON.parse(start).version,9);
      const play=where=>{const reader=career(club,null,where);reader.c.startRaw=start;return season(unattended(career(club,plain(reader.run('parseSeasonSave(startRaw)')),where)),mode);};
      const after=await play(root),before=await play(dir);assert.equal(JSON.parse(after).version,9);assert.equal(stripped(after),stripped(before),'Ten-league career diverged: '+club);
      first.c.afterRaw=after;assert.equal(first.run('Object.hasOwn(parseSeasonSave(afterRaw).opening.cups,"taca")'),false);
      console.log('PASS existing ten-league career identical after a full season and summer:',club,mode);
    }
  }
})().catch(e=>{console.error(e);process.exit(1);});
