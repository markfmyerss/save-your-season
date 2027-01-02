// Phase 6C: up to four secondary domestic ledgers, one shared career.
const worldOtherLeague=id=>id==="premier-league"?"la-liga":"premier-league";
function validateLeagueDeciders(deciders,id,clubs,complete=false,clockDate=null){
  if(deciders===undefined)return;
  if(!Array.isArray(deciders)||deciders.length>clubs.length)throw Error("Invalid league deciders");
  const seen=new Set();
  for(const d of deciders){
    if(d.leagueId!==id||!Array.isArray(d.clubs)||d.clubs.length<2||d.clubs.some(c=>!clubs.includes(c)||seen.has(c))||new Set(d.clubs).size!==d.clubs.length||!Array.isArray(d.games)||d.games.length!==d.clubs.length*(d.clubs.length-1)/2)throw Error("Invalid league decider");
    d.clubs.forEach(c=>seen.add(c));const pairs=new Set();
    for(const g of d.games){
      const pair=JSON.stringify([g.home,g.away].sort());
      if(!/^\d{4}-\d{2}-\d{2}$/.test(g.date)||!d.clubs.includes(g.home)||!d.clubs.includes(g.away)||g.home===g.away||pairs.has(pair)||((complete||clockDate&&g.date<clockDate)&&!g.result)||g.result&&clockDate&&g.date>clockDate)throw Error("Invalid deciding fixture");
      pairs.add(pair);
      if(g.result&&(!Number.isInteger(g.result.homeGoals)||!Number.isInteger(g.result.awayGoals)||Math.min(g.result.homeGoals,g.result.awayGoals)<0||![g.home,g.away].includes(g.result.winner)))throw Error("Invalid deciding result");
    }
    if((complete||d.games.every(g=>g.result))&&!d.order||d.order&&(!Array.isArray(d.order)||d.order.length!==d.clubs.length||new Set(d.order).size!==d.order.length||d.order.some(c=>!d.clubs.includes(c))||d.games.some(g=>!g.result)))throw Error("Invalid deciding order");
  }
}
function worldValidateRecord(record,leagueId,year,complete=false){
  if(!record||!record.ledger||!Array.isArray(record.real)||!Array.isArray(record.origins)||!Array.isArray(record.relegated))throw Error("Invalid background competition");
  const l=validateWorldLeagueLedger(record.ledger);
  if(l.leagueId!==leagueId||l.year!==year||record.origins.length!==l.days.length||
    record.origins.some(d=>!Number.isInteger(d)||d<0||d>5500||worldLedgerDate(d)<year+"-07-01"||worldLedgerDate(d)>(year+1)+"-06-30")||
    new Set(record.real).size!==record.real.length||record.real.some(i=>!Number.isInteger(i)||i<0||i>=l.scores.length||l.scores[i]===null)||
    (complete&&l.scores.some(s=>s===null)))throw Error("Invalid background competition records");
  leagueBalance(record.balanceVersion);
  const relegated=worldClubList(record.relegated);
  if(![0,...(worldLeagueDefinition(leagueId).secondTier?[3]:[])].includes(relegated.length)||relegated.some(c=>l.clubs.includes(c)))throw Error("Invalid background relegation cohort");
  validateLeagueDeciders(record.deciders,leagueId,l.clubs,complete);
  return record;
}
function worldRestoreV2(save,primary){
  const w=save.world,year=save.opening.year??2026;
  if(!w||w.version!==2||w.primaryLeagueId!==primary||w.year!==year||!Object.hasOwn(w,"current")||!w.history)throw Error("Invalid world save");
  const other=worldOtherLeague(primary),history=unpackWorldHistoryChunks(w.history);
  if(!Array.isArray(history)||history.length>year-2026)throw Error("Invalid background history");
  for(let i=0;i<history.length;i++){
    const y=history[i]?.ledger?.year;
    if(y!==year-history.length+i)throw Error("Invalid background archive years");
    worldValidateRecord(history[i],other,y,true);
  }
  if(w.current!==null){
    worldValidateRecord(w.current,other,year,save.clock.atEnd);
    if(w.current.ledger.scores.some((s,i)=>s!==null&&worldLedgerDate(w.current.ledger.days[i])>save.clock.date||s===null&&worldLedgerDate(w.current.ledger.days[i])<save.clock.date))throw Error("Background result/clock mismatch");
    worldMembership(primary,save.opening,[w.current]);
  }else if(history.length)throw Error("Background history without current league");
  return {version:2,primaryLeagueId:primary,year,current:w.current,history};
}
// V2 retains a single background ledger. V3 has an array and independently
// archived league seasons; older histories are not padded with invented scores.
function worldRestoreV3(save,primary){
  const w=save.world,year=save.opening.year??2026,scope=worldPinnedLeagues(w),others=worldBackgroundLeagues(primary,scope).filter(id=>save.version>=5||!worldSecondTier(id));
  const archiveIds=save.version>=6?scope:others;
  if(!w||w.version!==(save.version>=10?8:save.version>=9?7:save.version>=8?6:save.version>=6?5:save.version>=5?4:3)||w.primaryLeagueId!==primary||w.year!==year||!Array.isArray(w.current)||w.current.length>others.length||!w.history)throw Error("Invalid world save");
  const history=unpackWorldHistoryChunks(w.history);
  if(!Array.isArray(history)||history.length>(year-2026)*others.length)throw Error("Invalid background history");
  const seen=new Set();
  for(const rec of history){
    const l=rec?.ledger;if(!l||!archiveIds.includes(l.leagueId)||l.year<2026||l.year>=year)throw Error("Invalid archive identity");
    const k=l.leagueId+":"+l.year;if(seen.has(k))throw Error("Duplicate world archive");seen.add(k);
    worldValidateRecord(rec,l.leagueId,l.year,true);
  }
  // A pinned career tracks all its leagues from the first day.
  if(save.version>=8&&w.current.length!==others.length)throw Error("Missing pinned background league");
  const ids=new Set();
  for(const rec of w.current){
    const id=rec?.ledger?.leagueId;if(!others.includes(id)||ids.has(id))throw Error("Duplicate or invalid background league");ids.add(id);
    worldValidateRecord(rec,id,year,save.clock.atEnd);
    validateLeagueDeciders(rec.deciders,id,rec.ledger.clubs,save.clock.atEnd,save.clock.date);
    if(rec.ledger.scores.some((s,i)=>s!==null&&worldLedgerDate(rec.ledger.days[i])>save.clock.date||s===null&&worldLedgerDate(rec.ledger.days[i])<save.clock.date))throw Error("Background result/clock mismatch");
  }
  if(save.version<6){
    for(const id of others){
      const years=history.filter(r=>r.ledger.leagueId===id).map(r=>r.ledger.year).sort((a,b)=>a-b);
      if(years.length&&(!ids.has(id)||years.some((y,i)=>y!==year-years.length+i)))throw Error("Incomplete background archive chain");
    }
  }else{
    for(let archive=save.archive;archive;archive=archive.prior){
      const id=archive.leagueId??careerStartLeague(save.managedClub??originalManagedClub)?.id;
      if(!worldLeagueIsPlayable(id)||worldLeagueIsPinned(id)&&w.version!==8||archive.year>=year||seen.has(id+":"+archive.year))throw Error("Duplicate or invalid managed archive");
      seen.add(id+":"+archive.year);
    }
  }
  worldMembership(primary,save.opening,w.current);
  return {version:w.version,...(w.version>=6?{leagues:w.leagues.slice()}:{}),...(w.version===8?{managed:w.managed.slice(),cups:w.cups.slice()}:{}),primaryLeagueId:primary,year,current:w.current,history,...(w.version>=7?{mls:restoreMls(w.mls,year,save.clock)}:{})};
}
function worldMembership(primary,opening,records){
  const seasons=[{leagueId:primary,clubs:opening.table.map(r=>r[0])},...records.map(r=>({leagueId:r.ledger.leagueId,clubs:r.ledger.clubs}))];
  const ids=new Set(seasons.map(s=>s.leagueId));
  const placeholders=[{leagueId:primary,relegated:opening.relegated??[]},...records.map(r=>({leagueId:r.ledger.leagueId,relegated:r.relegated}))];
  for(const {leagueId,relegated} of placeholders){
    const lower=worldLeagueDefinition(leagueId).secondTier;
    if(lower&&!ids.has(lower)&&relegated.length)seasons.push({leagueId:lower,clubs:relegated});
  }
  return buildWorldMembership(seasons);
}
function worldCompatibleSecondTier(id,topClubs){
  const topId=worldTopFlight(id),original=runtimeLeagueProviders[topId].openingData().table.map(r=>r[0]);
  const base=runtimeLeagueProviders[id].openingData().table.map(r=>r[0]);
  const clubs=[...new Set([...base,...original])].filter(c=>!topClubs.includes(c));
  if(clubs.length!==worldLeagueDefinition(id).clubCount)throw Error("Incompatible second-tier membership: "+id);
  return clubs;
}
function worldRecord(ledger,real=[],relegated=[],balanceVersion){
  return {ledger,real,origins:ledger.days.slice(),relegated,...(balanceVersion===undefined?{}:{balanceVersion})};
}
function worldOpeningData(id){return runtimeLeagueProviders[id]?.openingData()??backgroundLeagueData[id];}
function worldInitialSeason(primary,opening,clock,today,restored,scope=worldActiveLeagues,mls=null,managed=false){
  if(restored?.world?.version>=5)return restored.world;
  const year=opening.year??2026,old=restored?.world;
  const current=old?.version>=3?old.current.slice():old?.version===2&&old.current?[old.current]:[],history=old?.version>=2?old.history.slice():[];
  // Do not retroactively insert untracked scores into advanced careers.
  // For a coherent 2026 live-date migration load only verified results.
  if(year===2026&&!clock.atEnd&&clock.date<=today){
    for(const id of worldBackgroundLeagues(primary,scope)){
      if(current.some(r=>r.ledger.leagueId===id))continue;
      const source=worldOpeningData(id),start=buildLiveStart(clock.date,source.table,source.fixtures,source.realResults);
      const ledger=newWorldLeagueLedger(id,year,source.table.map(r=>r[0]),[...start.realResults,...start.fixtures],start.realResults);
      const record=worldRecord(ledger,ledger.scores.flatMap((score,i)=>score!==null?[i]:[]));
      if(opening.liveScheduleVersion===1)for(const [,home,away,original] of start.rescheduledFixtures)
        record.origins[worldLedgerFixtureIndex(ledger,home,away)]=worldLedgerDay(original);
      current.push(record);
    }
  }
  return {...worldVersionFields(scope,mls,managed),primaryLeagueId:primary,year,current,history,...(mls?{mls}:{})};
}
const worldVersionFields=(scope,mls=null,managed=false)=>scope===worldExpandedLeagues&&scope.length>worldActiveLeagues.length?mls?managed?{version:8,leagues:worldMlsLeagueList.slice(),managed:worldManagedLeagueList.slice(),cups:Object.values(worldPinnedCups)}:{version:7,leagues:worldMlsLeagueList.slice()}:{version:6,leagues:scope.slice()}:{version:5};
// Separate deterministic PRNG; no shared Math.random consumption.
function worldRandom(key){
  let hash=2166136261;
  for(const char of key)hash=Math.imul(hash^char.charCodeAt(0),16777619);
  return ()=>((hash=(Math.imul(hash,1664525)+1013904223)>>>0)/4294967296);
}
function worldPoisson(mean,random){
  let k=0,p=1,limit=Math.exp(-mean);
  do{k++;p*=random();}while(p>limit&&k<30);
  return k-1;
}
// Regular background league scoring: fitted to two completed seasons plus
// the 2026/27 opening snapshot, accounting for opening-squad strength spread.
// Equal-strength scoring bases (home, away). Strength elasticity and bounds
// are unchanged; cups and deciders omit the league ID and retain legacy bases.
const worldLeagueScoringProfiles=Object.freeze({
  "premier-league":Object.freeze([1.45174, 1.22868]), // target 1.532, 1.297 H/A goals per match
  "la-liga":Object.freeze([1.40633, 1.09288]), // target 1.542, 1.199 H/A goals per match
  "bundesliga":Object.freeze([1.62069, 1.33198]), // target 1.784, 1.466 H/A goals per match
  "serie-a":Object.freeze([1.25446, 1.12628]), // target 1.373, 1.233 H/A goals per match
  "ligue-1":Object.freeze([1.47267, 1.20450]), // target 1.592, 1.302 H/A goals per match
  "championship":Object.freeze([1.41039, 1.11393]), // target 1.455, 1.149 H/A goals per match
  "segunda-division":Object.freeze([1.46741, 1.13453]), // target 1.470, 1.136 H/A goals per match
  // Phase B5 fit on reviewed ratings: tools/league-expansion/fit-background-scoring.cjs
  "liga-portugal":Object.freeze([1.33051, 1.12469]), // target 1.442, 1.219 H/A goals per match
  "eredivisie":Object.freeze([1.6375, 1.35048]), // target 1.750, 1.443 H/A goals per match
  // Phase B4 fit: tools/league-expansion/fit-mls-scoring.cjs
  "mls":Object.freeze([1.70092, 1.36151]), // target 1.740, 1.393 H/A goals per match
});
// Phase B5: strength exponent on the reviewed-rating scale, fitted to the points
// spread of two real seasons. Every other league keeps the original 2.7.
const worldLeagueStrengthExponents=Object.freeze({"liga-portugal":4.5,"eredivisie":4.5,"mls":4.5});
// P2A: how strongly squad quality separates clubs, league by league. A season
// keeps the version it opened with, so published tables are never edited: a
// later tuning adds a version. Seasons without one use the shared settings.
// "detailed" is the managed league's match engine; "background" the others, whose
// opening 2026/27 season stays shared: it reads market values, a wider scale.
const leagueBalanceVersions=Object.freeze({
  1:Object.freeze({
    detailed:Object.freeze({"premier-league":2.8,"bundesliga":2.6,"serie-a":3,"ligue-1":2.4,"championship":2,"segunda-division":2.2,"liga-portugal":3.4,"eredivisie":3.4}),
    background:Object.freeze({
      "premier-league":Object.freeze({exponent:3.6,profile:Object.freeze([1.42241, 1.20386])}),
      "serie-a":Object.freeze({exponent:3.4,profile:Object.freeze([1.22661, 1.10128])}),
    }),
  }),
});
const leagueBalanceVersion=1,sharedLeagueBalance=Object.freeze({detailed:Object.freeze({}),background:Object.freeze({})});
function leagueBalance(version){
  if(version===undefined)return sharedLeagueBalance;
  if(!Number.isInteger(version)||!Object.hasOwn(leagueBalanceVersions,version))throw Error("Unknown league balance version");
  return leagueBalanceVersions[version];
}
// P2B: yellow cards that bring a one-match ban, pinned to the season like the
// balance version. Competitions not listed, and seasons without a version, keep
// every fifth domestic and every third European yellow.
const suspensionRuleVersions=Object.freeze({
  1:Object.freeze({
    "uefa":Object.freeze({at:Object.freeze([4]),every:2}), // 2026/27 Article 63.02
    "liga-portugal":Object.freeze({at:Object.freeze([5,9,12,14])}), // Article 164; 2025 text, 2026/27 assumed unchanged
    "eredivisie":Object.freeze({at:Object.freeze([5,10]),every:1}), // KNVB disciplinary regulation, article 29
  }),
});
const suspensionRuleVersion=1,sharedSuspensionRules=Object.freeze({});
function suspensionRules(version){
  if(version===undefined)return sharedSuspensionRules;
  if(!Number.isInteger(version)||!Object.hasOwn(suspensionRuleVersions,version))throw Error("Unknown suspension rules version");
  return suspensionRuleVersions[version];
}
// P2C: yearly budgets and wage limits saved for Portuguese and Dutch clubs.
function validateExpansionFinances(value){
  if(value===undefined)return;
  const rows=list=>Array.isArray(list)&&new Set(list.map(r=>r?.[0])).size===list.length&&list.every(r=>Array.isArray(r)&&r.length===3&&typeof r[0]==="string"&&r.slice(1).every(n=>Number.isFinite(n)&&n>=0));
  if(!value||!Array.isArray(value.standings)||value.standings.some(r=>!Array.isArray(r)||!worldLeagueIsPinned(r[0])||!Array.isArray(r[1])||r[1].some(c=>typeof c!=="string"))||!rows(value.budgets)||!rows(value.wages))throw Error("Invalid yearly club finances");
}
// P2D: computer clubs' extra summer recruitment, pinned to the season.
// promotionSupport rows are [club, summer budget in £m, weekly wage limit].
const recruitmentRuleVersion=1;
function validateRecruitmentRules(opening){
  const {recruitmentRules:version,promotionSupport:rows}=opening;
  if(version!==undefined&&version!==recruitmentRuleVersion)throw Error("Unknown recruitment rules version");
  if(rows!==undefined&&(!Array.isArray(rows)||new Set(rows.map(r=>r?.[0])).size!==rows.length||rows.some(r=>!Array.isArray(r)||r.length!==3||typeof r[0]!=="string"||r.slice(1).some(n=>!Number.isFinite(n)||n<0))))throw Error("Invalid promoted club support");
}
// New careers and every new season open on the latest versions.
function openingBalance(){return {balanceVersion:leagueBalanceVersion,suspensionRules:suspensionRuleVersion,recruitmentRules:recruitmentRuleVersion};}
function worldScoreMeans(home,away,leagueId,balanceVersion){
  const tuned=leagueBalance(balanceVersion).background[leagueId];
  if(tuned){
    const ratio=Math.max(.5,Math.min(2,Math.pow(home/away,tuned.exponent)));
    return [Math.max(.25,Math.min(3.4,tuned.profile[0]*ratio)),Math.max(.25,Math.min(3.4,tuned.profile[1]/ratio))];
  }
  const profile=Object.hasOwn(worldLeagueScoringProfiles,leagueId)?worldLeagueScoringProfiles[leagueId]:[1.47,1.16];
  const ratio=Math.max(.5,Math.min(2,Math.pow(home/away,Object.hasOwn(worldLeagueStrengthExponents,leagueId)?worldLeagueStrengthExponents[leagueId]:2.7)));
  return [Math.max(.25,Math.min(3.4,profile[0]*ratio)),Math.max(.25,Math.min(3.4,profile[1]/ratio))];
}
function worldScore(home,away,key,leagueId,balanceVersion){
  const random=worldRandom(key),[homeMean,awayMean]=worldScoreMeans(home,away,leagueId,balanceVersion);
  return [worldPoisson(homeMean,random),worldPoisson(awayMean,random)];
}
function worldRank(ledger,deciders=[]){
  const table=worldLedgerStandings(ledger);
  const matches=worldLedgerFixtures(ledger).filter(f=>f.score).map(f=>[f.home,f.away,...f.score]);
  return applyLeagueDeciders(worldDomesticRank(ledger.leagueId,table.values(),matches),deciders);
}
// Background fixtures yield to the existing UEFA/cup calendar. Book all
// immovable scores first, then reconstruct the pending schedule from origins.
function worldSettledRows(record){
  return record?worldLedgerFixtures(record.ledger).filter(f=>f.score!==null).map(f=>[f.date,f.home,f.away,...f.score]):[];
}
function worldSchedule(record,priorityFixtures,today,publishedStart=null){
  if(!record)return false;
  const l=record.ledger,occupied=new Map(),now=worldLedgerDay(today);
  const book=(club,day)=>{club=worldCanonicalClub(club);if(!occupied.has(club))occupied.set(club,new Set());occupied.get(club).add(day);};
  for(const [date,home,away] of priorityFixtures){
    if(date<l.year+"-07-01"||date>(l.year+1)+"-06-30")continue;
    const day=worldLedgerDay(date);book(home,day);book(away,day);
  }
  for(let i=0;i<l.days.length;i++)if(l.scores[i]!==null){
    const [h,a]=worldLedgerPair(i,l.clubs.length);book(l.clubs[h],l.days[i]);book(l.clubs[a],l.days[i]);
  }
  const due=l.days.map((day,i)=>i).filter(i=>l.scores[i]===null).sort((a,b)=>record.origins[a]-record.origins[b]||a-b);
  const next=l.days.slice(),end=worldLedgerDay((l.year+1)+"-06-30");
  const deferred=[];
  // Same policy as the managed league: reserve source dates first and only
  // move those with an actual same-day clash. Old unresolved dates don't get
  // priority over known upcoming schedules.
  const cutoff=publishedStart===null?null:worldLedgerDay(publishedStart);
  for(const i of due){
    const pair=worldLedgerPair(i,l.clubs.length).map(n=>l.clubs[n]),day=record.origins[i];
    if(cutoff!==null&&day>=cutoff&&day>=now&&!pair.some(c=>occupied.get(c)?.has(day))){
      next[i]=day;pair.forEach(c=>book(c,day));
    }else deferred.push(i);
  }
  for(const i of deferred){
    const pair=worldLedgerPair(i,l.clubs.length).map(n=>l.clubs[n]);
    let day=Math.max(now,record.origins[i]);
    while(pair.some(c=>[-2,-1,0,1,2].some(d=>occupied.get(c)?.has(day+d))))day++;
    if(day>end)throw Error("Background schedule exceeds season");
    next[i]=day;pair.forEach(c=>book(c,day));
  }
  const changed=next.some((d,i)=>d!==l.days[i]);if(changed)l.days=next;
  return changed;
}
// Read only: strength uses current shared ownership/roster and already
// recorded development, falling back to the same market-based ability.
// Before a club's first development record, the original leagues fall back to
// market value. The pinned leagues read the reviewed opening rating instead, so
// their scale does not change between the first season and later ones.
function worldReviewedAbility(player,club){
  const entry=careerDevelopmentState.players[developmentIdentity(player,club)];
  if(entry)return entry[0];
  const age=calculatePlayerAge(valuationBirthDate(player,club),seasonOpening.startDate);
  return openingRatingForPlayer(player,club,initialDevelopmentAbility(marketBasedImpact(player,club),age,player.position,careerDevelopmentState.legacyBaseline),age).ability;
}
function worldClubStrength(club,reviewed=false){
  const roster=marketCpuRoster(club).filter(p=>!generationRetired(p,club));
  const ratings=roster.map(p=>({position:p.position,ability:reviewed?worldReviewedAbility(p,club):careerDevelopmentState.players[developmentIdentity(p,club)]?.[0]??marketBasedImpact(p,club)}));
  const count={GK:1,DEF:4,MID:3,FWD:3};
  let sum=0;
  for(const [position,n] of Object.entries(count)){
    const values=ratings.filter(p=>p.position===position).map(p=>p.ability).filter(Number.isFinite).sort((a,b)=>b-a);
    for(let i=0;i<n;i++)sum+=values[i]??.64;
  }
  return Math.max(.62,Math.min(1.48,sum/11));
}
function worldAdvanceRecord(record,through,strength=null){
  if(!record)return 0;
  strength??=Object.hasOwn(worldScopedClubs,record.ledger.leagueId)?club=>worldClubStrength(club,true):club=>worldClubStrength(club);
  const fixtures=worldLedgerFixtures(record.ledger,through,true),cache=new Map();
  const ability=c=>{if(!cache.has(c))cache.set(c,strength(c));return cache.get(c);};
  for(const f of fixtures)recordWorldLeagueScore(record.ledger,f.index,...worldScore(ability(f.home),ability(f.away),f.key,record.ledger.leagueId,record.balanceVersion));
  return fixtures.length;
}
const worldAllSettled=records=>records.flatMap(worldSettledRows);
const worldScheduleAll=(records,priority,today,publishedStart=null)=>records.map(r=>worldSchedule(r,priority,today,publishedStart)).some(Boolean);
const worldAdvanceAll=(records,date)=>records.reduce((n,r)=>n+worldAdvanceRecord(r,date),0);
const worldPending=records=>records.some(r=>r.ledger.scores.some(s=>s===null));
function worldNextSeason(world,opening,movement){
  const year=opening.year,history=world.history.slice(),primary=movement.primary;
  if(!worldLeagueIsPlayable(primary))throw Error("Managed division outside tracked world");
  for(const previous of world.current){
    if(previous.ledger.scores.some(s=>s===null))throw Error("Background season incomplete");
    history.push(previous);
  }
  const scope=worldPinnedLeagues(world);
  const current=worldBackgroundLeagues(primary,scope).map(id=>{
    const clubs=movement.members[id];
    const fixtures=worldRoundRobin(clubs,worldRandom(id+year+"draw"),i=>worldRoundDate(id,opening.startDate,i));
    return worldRecord(newWorldLeagueLedger(id,year,clubs,fixtures),[],[],opening.balanceVersion);
  });
  worldMembership(primary,opening,current);
  const mls=world.mls?nextMlsSeason(world.mls,year):null;
  return {...worldVersionFields(scope,mls,world.version===8),primaryLeagueId:primary,year,current,history,...(mls?{mls}:{})};
}
function worldSaveState(world){return {...world,history:packWorldHistoryChunks(world.history),...(world.mls?{mls:mlsSaveState(world.mls)}:{})};}
