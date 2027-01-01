'use strict';
// Phase B4: MLS as a background competition.
//   node tools/league-expansion/verify-mls.cjs [published main checkout] [--seasons=N] [--realistic]
// With a checkout: careers saved there on nine leagues must play on identically.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{runInNewContext}=require('node:vm');
const {withoutPinnedCareers,root,career,season,stripped,unattended,plain,sharedStrength,newOnSharedStrength}=require('./background-career-harness.cjs');
const args=process.argv.slice(2),baseline=args.find(a=>!a.startsWith('--')),seasons=Number(args.find(a=>a.startsWith('--seasons='))?.slice(10)??2),mode=args.includes('--realistic')?'realistic':'manual';
(async()=>{
  const first=career('Arsenal'),{run}=first,json=e=>JSON.parse(run('JSON.stringify('+e+')'));
  const data=json('mlsOpeningData');

  // 1. Real Sprint Season data, and a refresh that refuses anything unexpected.
  const {buildMlsSnapshot,mlsTeams}=await import('../../refresh-mls.mjs'),ids=Object.fromEntries(mlsTeams);
  const east=new Set(json('[...mlsEast]'));assert.deepEqual([...Object.keys(ids)].sort(),json('mlsClubs.slice().sort()'));
  const rows=[...data.fixtures,...data.realResults];assert.equal(rows.length,210);
  const sortedDates=rows.map(r=>r[0]).sort();assert.deepEqual([sortedDates[0],sortedDates.at(-1)],['2027-02-19','2027-05-08']);
  const event=([date,h,a],score)=>({id:h+a,date:date+'T23:30Z',season:{slug:'sprint-season'},status:{type:score?{completed:true,name:'STATUS_FULL_TIME'}:{completed:false,name:'STATUS_SCHEDULED'}},
    competitions:[{competitors:[{homeAway:'home',team:{id:ids[h]},score:String(score?.[0]??0)},{homeAway:'away',team:{id:ids[a]},score:String(score?.[1]??0)}]}]});
  const after=Date.parse('2027-03-01T12:00Z'),opening=rows.slice().sort((a,b)=>a[0].localeCompare(b[0])),played=opening.filter(r=>r[0]<'2027-03-01');
  const events=(edit=x=>x)=>edit(opening.map(r=>event(r,played.includes(r)?[2,1]:null)));
  const live=buildMlsSnapshot(events(),{now:after,east});assert.equal(live.realResults.length,played.length);assert.equal(live.fixtures.length,210-played.length);
  const refuse=(edit,prior=[])=>assert.throws(()=>buildMlsSnapshot(events(edit),{now:after,east,prior}),/MLS/);
  refuse(x=>x.slice(1));refuse(x=>[...x,x[0]]);refuse(x=>{x[0].competitions[0].competitors[0].team.id='1';return x;});
  refuse(x=>{x[0]=event([opening[0][0],opening[0][2],opening[0][1]]);return x;});                         // wrong host: 8 and 6 home matches
  refuse(x=>{x.at(-1).status.type={completed:true,name:'STATUS_FULL_TIME'};return x;});                     // result from the future
  refuse(x=>x,[[...live.realResults[0].slice(0,3),9,9]]);refuse(x=>{x[0]=event(opening[0]);return x;},live.realResults); // changed or vanished final
  const evening=buildMlsSnapshot(opening.map((r,i)=>({...event(r),...(i?{}:{date:'2027-02-20T00:30Z'})})),{now:after,east});
  assert.deepEqual(evening.fixtures.find(r=>r[1]===opening[0][1]&&r[2]===opening[0][2]),opening[0]); // UTC evening is still 19 February in the East
  console.log('PASS real Sprint fixtures (210, 19 February to 8 May) and refresh guards');

  // 2. Every generated season to 2039/40.
  let previous=null,longest=0;
  for(let year=2027;year<=2039;year++){
    const r=json(`newMlsSeason(${year})`);run(`validateMlsRecord(newMlsSeason(${year}))`);
    const date=g=>new Date(Date.UTC(2026,0,1+g.day)).toISOString().slice(0,10),rival=g=>Math.floor(g.home/6)===Math.floor(g.away/6),venues=Array.from({length:30},()=>[]);
    for(let i=0;i<34;i++){const round=r.games.slice(i*15,i*15+15);assert.equal(new Set(round.flatMap(g=>[g.home,g.away])).size,30);assert.equal(new Set(round.map(g=>g.day)).size,1);
      assert([0,15].includes(round.filter(rival).length));if(i>=29)assert(round.every(rival));round.forEach(g=>{venues[g.home].push('H');venues[g.away].push('A');});}
    for(const v of venues)longest=Math.max(longest,...v.join('').match(/H+|A+/g).map(s=>s.length));
    const inside=[...new Set(r.games.filter(rival).map(date))];assert.deepEqual(inside.slice(0,5).map(d=>d.slice(5,7)),['07','08','09','10','11']);assert(inside.slice(5).every(d=>d>year+1+'-03-20'));
    const days=r.games.map(date);assert(days[0]>=year+'-07-15'&&days[0]<=year+'-07-21');assert(!days.some(d=>d.startsWith(year+1+'-01')||d>year+'-12-16'&&d<year+1+'-02-01'));
    assert(days.at(-1)>=year+1+'-04-24'&&days.at(-1)<=year+1+'-04-30');const cup=r.playoffDates.map(day=>date({day}));assert(cup.every(d=>d.startsWith(year+1+'-05')));
    for(let c=0;c<30;c++)for(let d=0;d<5;d++)if(d!==Math.floor(c/6))assert.equal(r.games.filter(g=>g.home===c&&Math.floor(g.away/6)===d).length,3);
    const hosts=new Map(r.games.filter(g=>!rival(g)).map(g=>[[g.home,g.away].sort((a,b)=>a-b).join(),g.home]));
    if(previous)for(const [k,h] of hosts)assert.notEqual(previous.get(k),h,'Host did not change');previous=hosts;
  }
  assert.equal(longest,3);console.log('PASS 13 generated seasons: 17 home and 17 away, legal divisions, hosts swap yearly, at most',longest,'home or away in a row');

  // 3. Table order, one step at a time.
  const order=(a,b)=>json(`mlsRankRows([${JSON.stringify({club:'A',points:30,wins:8,gf:30,ga:20,awayGf:12,awayGa:10,...a})},${JSON.stringify({club:'B',points:30,wins:8,gf:30,ga:20,awayGf:12,awayGa:10,...b})}],2027).map(r=>r.club).join("")`);
  assert.equal(order({points:31},{wins:9}),'AB');assert.equal(order({},{wins:9,gf:25}),'BA');assert.equal(order({gf:31},{}),'AB');assert.equal(order({gf:31,ga:21},{}),'AB');
  assert.equal(order({awayGa:9},{}),'AB');assert.equal(order({awayGf:13,awayGa:11},{}),'AB');assert.equal(order({},{}),order({},{}));

  // 4. Playoffs, both formats, across many seasons: seeds, hosts, ties, champion.
  run(`globalThis.playMls=(seed,sprint)=>{const s=new Map(mlsClubs.map(c=>[c,.8+.15*worldRandom(seed+c)()]));
    const r=sprint?openMlsSprint({...mlsOpeningData,realResults:[]},"2027-01-01",()=>1):newMlsSeason(2027);advanceMlsRecord(r,sprint?"2027-06-01":"2028-06-01",c=>s.get(c));validateMlsRecord(r,{complete:true});
    const packed=JSON.stringify(packMlsRecord(r));if(JSON.stringify(packMlsRecord(validateMlsRecord(unpackMlsRecord(JSON.parse(packed)),{complete:true})))!==packed)throw Error("Codec");return {table:mlsTable(r),bracket:mlsBracket(r),groups:Object.keys(mlsGroups(r.year)).map(g=>mlsGroupTable(r,g)),fields:mlsQualifiers(r),size:packed.length};}`);
  let extra=0,pens=0,displaced=0,size=0;const champions=new Set();
  for(const sprint of [true,false])for(let seed=0;seed<60;seed++){
    const s=json(`playMls("seed${seed}",${sprint})`),rank=new Map(s.table.map((r,i)=>[r.club,i])),rounds=s.bracket.rounds;size=Math.max(size,s.size);champions.add(s.bracket.champion);
    assert.deepEqual(rounds.map(r=>r.ties.length),[8,4,2,1]);
    if(sprint){assert.equal(s.groups.length,2);assert(s.groups.every(g=>g.length===15&&g.every(r=>r.played===14)));s.fields.forEach((f,i)=>assert.deepEqual(f,s.groups[i].slice(0,8).map(r=>r.club)));
      rounds.slice(0,3).forEach(r=>r.ties.forEach(t=>assert.equal(east.has(t.clubs[0]),east.has(t.clubs[1]))));const f=rounds[3].ties[0].clubs;assert.notEqual(east.has(f[0]),east.has(f[1]));
    }else{const [field]=s.fields,winners=s.groups.map(g=>g[0].club);assert(s.groups.every(g=>g.length===6&&g.every(r=>r.played===10))&&s.table.every(r=>r.played===34));assert.equal(field.length,16);assert(winners.every(c=>field.includes(c)));
      assert.deepEqual(field,s.table.map(r=>r.club).filter(c=>field.includes(c)));const others=s.table.map(r=>r.club).filter(c=>!winners.includes(c));assert.deepEqual(field.filter(c=>!winners.includes(c)),others.slice(0,11));
      if(winners.some(c=>rank.get(c)>15))displaced++;assert.deepEqual([...rounds[0].ties[0].clubs],[field[0],field[15]]);assert.deepEqual([...rounds[0].ties[1].clubs],[field[7],field[8]]);}
    rounds.forEach((round,n)=>round.ties.forEach((t,i)=>{
      const legs=!sprint&&n<2?2:1;assert.equal(t.legs.length,legs);const [high,low]=t.clubs;assert(rank.get(high)<rank.get(low));assert.equal(t.legs.at(-1).home,high);if(legs===2)assert.equal(t.legs[0].home,low);
      const goals={[high]:0,[low]:0};t.legs.forEach(m=>{goals[m.home]+=m.result[0];goals[m.away]+=m.result[1];});const last=t.legs.at(-1);if(legs===2)assert.equal(t.legs[0].result.length,2);
      assert.equal(last.result.length>2,goals[high]===goals[low]);if(last.result.length>2){extra++;goals[last.home]+=last.result[2];goals[last.away]+=last.result[3];}
      assert.equal(last.result.length===6,goals[high]===goals[low]);if(last.result.length===6){pens++;goals[last.home]+=last.result[4];goals[last.away]+=last.result[5];}
      assert.equal(t.winner,goals[high]>goals[low]?high:low);if(n<3)assert(rounds[n+1].ties[i>>1].clubs.includes(t.winner));}));
    assert.equal(s.bracket.champion,rounds[3].ties[0].winner);
  }
  assert(extra>50&&pens>20&&champions.size>8);
  // A division winner outside the top 16 still qualifies.
  const forced=json(`(()=>{const r=newMlsSeason(2027),weak=new Set(mlsDivisions.Central);for(const g of r.games){const h=weak.has(mlsClubs[g.home]),a=weak.has(mlsClubs[g.away]);g.score=h===a?[1,g.home%2]:h?[0,2]:[2,0];}return {field:mlsQualifiers(r)[0],table:mlsTable(r).map(x=>x.club),winner:mlsGroupTable(r,"Central")[0].club};})()`);
  assert(forced.table.indexOf(forced.winner)>=24&&forced.field.at(-1)===forced.winner&&!forced.field.includes(forced.table[15]));
  console.log('PASS 120 simulated seasons:',extra,'ties to extra time,',pens,'to penalties,',displaced+1,'division winners from outside the top 16,',champions.size,'champions, up to',size,'characters saved');

  // 5. A new career tracks ten leagues; MLS stays background-only and out of UEFA.
  assert(await run('storeSeason()'));const start=first.c.savedRaw,save=JSON.parse(start);
  assert.equal(save.version,10);assert.equal(save.world.version,8);assert.deepEqual(save.world.leagues.slice(-3),['liga-portugal','eredivisie','mls']);
  assert.equal(run('worldLeagueIsPlayable("mls")'),false);assert.equal(run('worldLeagueDefinition("mls")'),null);assert(!run('Object.keys(careerEuropeanAccess()).includes("mls")||careerWorldMembership.get("Inter Miami CF")'));
  assert.throws(()=>run('createLeagueDefinition({...leagueRegistry.mls,integrationLevel:"background"})'),/fixture format adapter/);
  assert.equal(run('mlsPhase(careerWorld.mls.current,mlsBracket(careerWorld.mls.current))'),'Starts 19 February');
  const again=career('Arsenal',plain(run('parseSeasonSave('+JSON.stringify(start)+')')));assert(await again.run('storeSeason()'));assert.deepEqual(JSON.parse(again.c.savedRaw).world,save.world);
  const reject=(change,pattern,from=save)=>{const s=plain(from);change(s.world.mls,s);first.c.badRaw=JSON.stringify(s);assert.throws(()=>run('parseSeasonSave(badRaw)'),pattern);};
  reject((m,s)=>{delete s.world.mls;},/Invalid MLS save/);reject(m=>{m.current.games=m.current.games.slice(6);},/Invalid MLS fixtures/);
  reject(m=>{m.current.games=m.current.games.slice(0,4)+'10'+m.current.games.slice(6);},/clock mismatch/);
  reject(m=>{const g=m.current.games;m.current.games=g.slice(0,2)+g[3]+g[2]+g.slice(4);},/Unbalanced/);
  reject(m=>{m.current.playoffs=[[1,0]];},/playoffs before/);reject(m=>{m.current.playoffDates.reverse();},/playoff dates/);reject(m=>{m.current.year=2027;},/MLS/);reject(m=>{m.history=[m.current];},/MLS save/);
  reject((m,s)=>{s.world.leagues.pop();},/league list/);
  console.log('PASS new career: version 10, reopened unchanged, nine damaged saves refused');

  // 6. Opening after real matches: real scores kept, an unconfirmed one replayed.
  const mid=json(`(()=>{const data={fixtures:mlsOpeningData.fixtures.filter(r=>r[0]>="2027-03-01"),realResults:mlsOpeningData.fixtures.filter(r=>r[0]<"2027-03-01").map(r=>[...r,2,1])};
    const late=data.realResults.pop();data.fixtures.push(late.slice(0,3));const r=openMlsSprint(data,"2027-03-02",()=>1);validateMlsRecord(r,{clockDate:"2027-03-02"});
    return {real:r.real.length,expected:data.realResults.length,played:r.games.filter(g=>g.score).length,late:r.games.filter(g=>mlsClubs[g.home]===late[1]&&mlsClubs[g.away]===late[2]).map(g=>[worldLedgerDate(g.day),g.score])};})()`);
  assert.equal(mid.real,mid.expected);assert.equal(mid.played,mid.expected);assert(mid.late[0][0]>'2027-03-02'&&mid.late[0][1]===null);
  run('validateMlsRecord(openMlsSprint({fixtures:[],realResults:mlsOpeningData.fixtures.map(r=>[...r,1,0])},"2027-05-20",()=>1),{clockDate:"2027-05-20"})');

  if(baseline){
    const dir=path.resolve(baseline);assert.notEqual(dir,root);
    for(const [club,how] of [['Arsenal','realistic'],['Real Valladolid','manual']]){
      const old=career(club,null,dir);assert(await old.run('storeSeason()'));const raw=old.c.savedRaw;assert.equal(JSON.parse(raw).version,8);
      const play=where=>{const reader=career(club,null,where);reader.c.startRaw=raw;return season(sharedStrength(career(club,plain(reader.run('parseSeasonSave(startRaw)')),where)),how);};
      const now=await play(root),before=await play(dir);assert.equal(JSON.parse(now).version,8);assert(!('mls' in JSON.parse(now).world));
      assert.equal(stripped(now),stripped(before),'Existing nine-league career diverged: '+club);
      console.log('PASS existing nine-league career identical after a full season and summer:',club,how);
    }
    const play=async where=>{let q=99;const real=Math.random;Math.random=()=>{q=(Math.imul(q,1664525)+1013904223)>>>0;return q/4294967296;};const t=newOnSharedStrength(career('Arsenal',null,where));Math.random=real;const s=JSON.parse(await season(t,'realistic'));
      delete s.savedAt;delete s.version;delete s.world.version;delete s.world.leagues;delete s.world.mls;return JSON.stringify(s);};
    // Phase C1's cups would differ too, so compare with its switch off.
    assert.equal(await withoutPinnedCareers(play,{players:false}),await play(dir),'MLS changed the rest of the game');console.log('PASS with MLS added, everything else in the save is identical after a full season and summer');
  }

  // 7. Whole career seasons, with transfers, loans and rollover.
  let t=unattended(career('Arsenal'));
  for(let y=0;y<seasons;y++){
    const year=2026+y;
    // Save and reopen in the middle of each stage.
    if(y<2){
      for(const stop of y?['2027-07-10','2027-09-01','2028-01-15','2028-05-04']:['2027-03-10','2027-05-10','2027-05-20']){
        t.run(`simulationScope='continuous';matchSpeed.value='fast';transferMarketState.pause=false;simulationRunPurpose='continuous';transferMarketState.mode='${mode}'`);
        for(let n=0;t.run('iso(simulationDate)')<stop;n++){assert(n<30000);t.run('advanceSeason()');}
        assert(await t.run('storeSeason()'));const raw=t.c.savedRaw,parsed=plain(t.run('parseSeasonSave('+JSON.stringify(raw)+')'));
        t=unattended(career('Arsenal',parsed));assert(await t.run('storeSeason()'));assert.deepEqual(JSON.parse(t.c.savedRaw).world.mls,JSON.parse(raw).world.mls);
        console.log('  reopened',t.run('iso(simulationDate)'),t.run('mlsPhase(careerWorld.mls.current,mlsBracket(careerWorld.mls.current))'));
      }
    }
    await season(t,mode);const s=plain(t.run('parseSeasonSave(savedRaw)')),past=s.world.mls.history;
    assert.equal(s.version,10);assert.equal(s.opening.year,year+1);assert.deepEqual(past.map(r=>r.year),Array.from({length:y+1},(_,i)=>2026+i));assert.equal(s.world.mls.current.year,year+1);
    t.c.pastMls=past.at(-1);const sum=JSON.parse(t.run('JSON.stringify((()=>{const r=pastMls,t=mlsTable(r);return {label:mlsSeasonLabel(r.year),shield:t[0],last:t.at(-1),champion:mlsBracket(r).champion,goals:t.reduce((n,x)=>n+x.gf,0)/r.games.length};})())'));
    const squads=JSON.parse(t.run('JSON.stringify(mlsClubs.map(c=>marketCpuRoster(c).length))'));assert(squads.every(n=>n>=14&&n<=45),'Unhealthy squad '+squads);
    for(const key of ['champions','europa','conference'])assert(!s.opening[key].clubs.some(c=>run('mlsClubIndex.has('+JSON.stringify(c)+')')),'MLS club in UEFA');
    console.log('PASS',sum.label+': shield',sum.shield.club,sum.shield.points,'pts; last',sum.last.points,'pts; MLS Cup',sum.champion+';',sum.goals.toFixed(2),'goals a match; squads',Math.min(...squads)+'-'+Math.max(...squads));
    if(y+1<seasons)t=unattended(career('Arsenal',s));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
