/** P2B1 offline audit. Run node experiments/p2/build-opening-evidence.mjs --source . --cache /tmp/p2 --output /tmp/evidence.json
 * Requires historical.json from reduce-historical-evidence.py; optional PL CSVs.
 * No edits to production files. Explicit fixed opening evidence date.
 */
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {version,fold,validDate,providerId,clubNameResolver,historicalResolver,createOpeningEvidenceIndex,datedFact} from './opening-evidence-index.mjs';
const opt=(s,d)=>{let i=process.argv.indexOf(s);return i<0?d:process.argv[i+1]??(()=>{throw Error(s)})()};
const root=path.resolve(opt('--source','.')),cache=path.resolve(opt('--cache','/tmp/p2'));
const asOf=opt('--date','2026-12-26');assert.ok(validDate(asOf));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const ctx=vm.createContext({normalize:s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()});
vm.runInContext('const europeanScouting=[];',ctx);
for(const f of ['league-world.js','league-rosters.js','league-data.js','la-liga-data.js','continental-league-data.js','second-tier-data.js',
 'scouting/la-liga.js','scouting/bundesliga.js','scouting/serie-a.js','scouting/ligue-1.js','simulation-values.js','cpu-selection-data.js','la-liga-career-data.js','market-values.js'])
 vm.runInContext(read(f),ctx,{filename:f});
const api=vm.runInContext('({realLeagueResults,leagueRosters,secondTierLeagueData,secondTierRosters,europeanScouting,simulationPlayerValues,simulationPlayerBirthDates,simulationRosterSnapshot,cpuSelectionSnapshot,laLigaCareerData,lookupPlayerMarketData,valuationClub,valuationKey,valuationAliases,marketCsvRows,worldCanonicalClub})',ctx);
const clubKey=c=>api.valuationClub(api.worldCanonicalClub(c));
const canon=(club,name)=>clubKey(club)+':'+fold(name);
const leagues={'premier-league':api.leagueRosters,...Object.fromEntries(api.europeanScouting.map(l=>[l.key,Object.fromEntries(l.clubs.map(c=>[c.name,c.players.map(([tmId,name,position,birthDate,valueEur,valueDate])=>({tmId,name,position,birthDate,valueEur,valueDate}))]))])),...Object.fromEntries(Object.entries(api.secondTierLeagueData).map(([id,d])=>[id,Object.fromEntries(d.table.map(([c])=>[c,api.secondTierRosters[c]]))]))};
const values=new Map(api.simulationPlayerValues),births=new Map(api.simulationPlayerBirthDates);
const snapshot={'premier-league':api.cpuSelectionSnapshot,'la-liga':api.laLigaCareerData.selection};
const shares=Object.fromEntries(Object.entries(snapshot).filter(([,s])=>datedFact({date:s.asOf},asOf)).map(([id,s])=>[id,new Map(s.players)]));
const rows=[];
for(const [league,clubs] of Object.entries(leagues))for(const [club,people] of Object.entries(clubs))for(const p of people){
 const original={name:p.name,club};const isPL=league==='premier-league';const key=canon(club,p.name);
 const birth=p.birthDate??(isPL?api.lookupPlayerMarketData(original,births):null);
 const value=p.valueEur??(isPL?api.lookupPlayerMarketData(original,values):null);
 const asAt=isPL?api.simulationRosterSnapshot.asOf:api.europeanScouting.find(l=>l.key===league)?.asOf??null;
 const rawValueDate=p.valueDate??asAt;
 const valueDate=validDate(rawValueDate)?rawValueDate:null;
 const sourceValue=(p.modeledValue===true||!(value>0)||!valueDate||valueDate>asOf||!validDate(asAt)||asAt>asOf)?null:{eur:value,date:valueDate,captured:asAt,source:'bundled-catalogue',kind:'observed-snapshot'};
 const oldRecent=shares[league]?api.lookupPlayerMarketData(original,shares[league])?.[0]??null:null;
 const tmId=p.tmId??p.transfermarktId??(p.id?.startsWith('tm-')?p.id.slice(3):null);
 const espnId=p.id?.startsWith('espn-')?p.id.slice(5):null;
 rows.push({key,league,club,name:p.name,position:p.position,birth:validDate(birth)?birth:null,bundledValue:value>0?value:null,
  modeledValue:p.modeledValue===true,sourceValue,undatedValue:!p.modeledValue&&value>0&&!valueDate,tmId:providerId(tmId,'tm')?String(Number(tmId)):null,espnId,
  aliases:[api.valuationAliases[api.valuationClub(club)+':'+api.valuationKey(p.name)]].filter(Boolean),
  recentSelection:oldRecent===null?null:{share:oldRecent,date:snapshot[league].asOf,source:'bundled-five-match',coverage:'source-proxy'},
  currentUsage:null,history:null});
}
assert.equal(new Set(rows.map(r=>r.key)).size,rows.length,'Opening catalogue keys must be unique');
// Reviewed birth-date evidence, deliberately narrow and dated. No manual OVR.
const reviewed=[{club:'Manchester United',name:'Dermot Mee',position:'GK',birth:'2002-11-20',date:'2026-12-26',
 source:'https://www.manutd.com/en/teams/mens-team/dermot-mee',
 corroboration:'https://www.uefa.com/uefanationsleague/teams/players/250128702--dermot-mee/'}];
for(const fact of reviewed){
 if(!datedFact(fact,asOf))continue;
 const r=rows.find(r=>r.key===canon(fact.club,fact.name)&&r.position===fact.position);
 if(!r)continue;assert.ok(!r.birth||r.birth===fact.birth,'Conflicting reviewed birth date');
 if(!r.birth){r.birth=fact.birth;r.birthEvidence={source:fact.source,corroboration:fact.corroboration,match:'reviewed-club-profile',date:fact.date};}
}
const currentResolver=clubNameResolver(rows,clubKey);
const meta={asOf,version,catalogueScope:'fixed opening catalogue at audited December revision; not historical roster reconstruction',archive:null,pl:null,laLiga:null};
const historic=JSON.parse(fs.readFileSync(path.join(cache,'historical.json'),'utf8'));
assert.ok(validDate(historic.window.end));
const historical=historicalResolver(historic.profiles);
meta.archive={window:historic.window,gameCount:historic.gameCount,competitionCount:Object.keys(historic.competitions).length,sha256:historic.sha256};
// Optional current PL fixture/player catalogues. Fetch date must be pinned explicitly,
// plus result fixture count/date must match the committed selection data. A later
// catalogue is not eligible for an older opening date.
const plDate=opt('--pl-retrieved',null),plPath=path.join(cache,'pl-players.csv'),plFix=path.join(cache,'pl-fixtures.csv');
const plIds=new Map();
if(plDate&&validDate(plDate)&&plDate<=asOf&&fs.existsSync(plPath)&&fs.existsSync(plFix)){
 const playerText=fs.readFileSync(plPath,'utf8'),fixText=fs.readFileSync(plFix,'utf8');
 const fixtures=api.marketCsvRows(fixText,['fixture_id','kickoff_time','home_team','away_team','finished']).filter(f=>f.finished==='1');
 const date=fixtures.map(f=>f.kickoff_time.slice(0,10)).sort().at(-1);
 const matchCount=fixtures.length,clubTotals=new Map();
 for(const f of fixtures)for(const c of [f.home_team,f.away_team]){
  const k=clubKey(c);clubTotals.set(k,(clubTotals.get(k)??0)+1);
 }
 // Check exact match counts and ensure no future fixture dates. Current full-season
 // evidence is observational, not an availability-adjusted rate.
 assert.equal(matchCount,api.cpuSelectionSnapshot.matchCount);assert.equal(date,api.cpuSelectionSnapshot.asOf);
 assert.ok(date<=plDate&&date<=asOf);
 const resultKey=(date,home,away,hg,ag)=>JSON.stringify([date,clubKey(home),clubKey(away),Number(hg),Number(ag)]);
 assert.deepEqual(Array.from(fixtures,f=>resultKey(f.kickoff_time.slice(0,10),f.home_team,f.away_team,f.home_score,f.away_score)).sort(),
  Array.from(api.realLeagueResults,r=>resultKey(...r)).sort(),'PL fixtures must match pinned results, not just totals');
 const candidates=new Map();let unmatched=0,duplicate=0;
 for(const p of api.marketCsvRows(playerText,['player_id','team','date_of_birth','tm_id','season_minutes','season_starts'])){
  const names=[p.full_name,p.known_name,p.tm_name,p.web_name,p.first_name+' '+p.second_name];
  const m=currentResolver(p.team,names,p.date_of_birth);if(!m.record||m.record.league!=='premier-league'){unmatched++;continue;}
  const record={p,status:m.status};const list=candidates.get(m.record.key)??[];list.push(record);candidates.set(m.record.key,list);
 }
 for(const r of rows.filter(r=>r.league==='premier-league')){
  const options=candidates.get(r.key);if(!options)continue;if(options.length!==1){duplicate++;continue;}
  const {p,status}=options[0];const count=clubTotals.get(clubKey(r.club));
  const min=p.season_minutes!==''?Number(p.season_minutes):NaN,starts=p.season_starts!==''?Number(p.season_starts):NaN;
  if(!r.birth&&validDate(p.date_of_birth)){r.birth=p.date_of_birth;r.birthEvidence={source:'pl-catalogue',match:status,date:plDate};}
  const id=providerId(p.tm_id,'tm');if(id)plIds.set(r.key,id.slice(3));
  if(Number.isInteger(min)&&min>=0&&Number.isInteger(starts)&&starts>=0&&Number(p.fixtures_played)>0&&count>0&&min<=90*count&&starts<=count){
   r.currentUsage={source:'pl-catalogue',match:status,windowStart:'2026-08-21',windowEnd:date,asOf:plDate,
    minutes:min,starts,reportedClubFixtures:count,coverage:'season totals; may include prior club; not availability rate'};
  }
 }
 meta.pl={date,retrieved:plDate,matchCount,unmatched,duplicate,sha256:{players:digest(playerText),fixtures:digest(fixText)}};
}
// Existing reviewed ESPN aliases from the committed La Liga ingestion script.
// The map is an internal source fact rather than a fuzzy new name match.
const laAliasCode=read('refresh-la-liga-career.mjs').match(/const rosterAliases = (\{[\s\S]*?\});/);
assert.ok(laAliasCode);
const laAliases=JSON.parse(laAliasCode[1].replace(/,\s*}/,'}'));
const laText=read('la-liga-match-details.json'),details=JSON.parse(laText).matches;
const laRows=rows.filter(r=>r.league==='la-liga'),laResolve=clubNameResolver(laRows,clubKey);
const laById=new Map(laRows.filter(r=>r.tmId).map(r=>[r.tmId,r]));
const observations=new Map(),teamReports=new Map(),espnIdsByKey=new Map(),conflictedKeys=new Set();let matchCount=0,eligibleSides=0,unmatched=0,ambiguous=0,usedAliases=0;
let earliest=null,latest=null;
for(const [key,match] of Object.entries(details).sort()){
 const [date,home,away]=JSON.parse(key);
 if(!validDate(date)||date>asOf)continue;
 matchCount++;earliest=earliest??date;latest=date;
 for(const club of [home,away]){
  const lineup=match.lineups?.[club];if(!lineup||lineup.starters?.length!==11||!Array.isArray(lineup.minutes))continue;
  const mins=new Map(lineup.minutes.map(([id,n,m])=>[id,{name:n,minutes:m}]));
  if(mins.size!==lineup.minutes.length||new Set(lineup.starters.map(x=>x[0])).size!==11||lineup.starters.some(([id])=>!mins.has(id))||
    [...mins.values()].some(m=>!Number.isInteger(m.minutes)||m.minutes<0||m.minutes>90))continue;
  eligibleSides++;teamReports.set(clubKey(club),(teamReports.get(clubKey(club))??0)+1);
  const starterIds=new Set(lineup.starters.map(r=>r[0])),seen=new Set();
  for(const [espnId,m] of mins){
   const alias=laById.get(laAliases[espnId]);const exact=laResolve(club,[m.name]);
   let r=alias&&clubKey(alias.club)===clubKey(club)?alias:exact.record;
   if(alias&&r===alias&&exact.record&&exact.record!==alias){ambiguous++;continue;}
   if(!r){unmatched++;continue;}if(seen.has(r.key)){ambiguous++;conflictedKeys.add(r.key);continue;}seen.add(r.key);
   const ids=espnIdsByKey.get(r.key)??new Set();ids.add(espnId);espnIdsByKey.set(r.key,ids);
   if(ids.size>1)conflictedKeys.add(r.key);
   if(alias===r)usedAliases++;
   const entry=observations.get(r.key)??{minutes:0,starts:0,reportedAppearances:0,reportedBenchZero:0};
   entry.minutes+=m.minutes;entry.starts+=Number(starterIds.has(espnId));
   entry.reportedAppearances+=Number(m.minutes>0);entry.reportedBenchZero+=Number(m.minutes===0);observations.set(r.key,entry);
  }
 }
}
for(const r of laRows){
 const o=observations.get(r.key);if(o&&!conflictedKeys.has(r.key))r.currentUsage={source:'bundled-la-liga-match-details',match:'club-name-or-reviewed-id-alias',
  windowStart:earliest,windowEnd:latest,asOf:latest,...o,reportedClubFixtures:teamReports.get(clubKey(r.club)),
  coverage:'reported minutes for opening club only; not availability rate'};
}
meta.laLiga={windowStart:earliest,windowEnd:latest,matchCount,eligibleSides,unmatched,ambiguous,conflictedKeys:conflictedKeys.size,usedAliases,sha256:digest(laText)};
// Archive is a separate historical evidence window, never relabeled as current-season data.
if(historic.window.end<=asOf){
 const resolved=new Map();
 for(const r of rows){const h=historical(r,plIds.get(r.key));resolved.set(r.key,h);}
 const used=new Map();
 for(const r of rows){const id=resolved.get(r.key).record?.id;if(id){const list=used.get(id)??[];list.push(r.key);used.set(id,list);}}
 for(const r of rows){
  const h=resolved.get(r.key),p=h.record;r.historicalMatch=h.status;
  if(!p)continue;
  if(used.get(p.id).length!==1){r.historicalMatch='duplicate-opening-person';continue;}
  if(!r.birth&&validDate(p.birth)){r.birth=p.birth;r.birthEvidence={source:'dcaribou-archive',match:h.status,date:historic.window.end};}
  const v=datedFact(p.value,asOf);
  r.history={tmId:p.id,match:h.status,window:historic.window,
   priorValue:v?.eur>0?{...v,source:'dcaribou-archive',kind:'historical-valuation'}:null,
   priorUsage:Object.entries(p.usage).map(([competition,x])=>({competition,...x})).filter(x=>x.last<=asOf)};
 }
}
const index=createOpeningEvidenceIndex(rows);
assert.equal(index.size,rows.length);
let checks=0;
for(const r of rows){
 const baseline=index.get(r.key);
 // Seven manager choices, two caller access paths: only the immutable source
 // key enters the resolver. No claimed runtime wiring yet.
 for(const managedLeague of Object.keys(leagues))for(const path of ['squad','market']){
  const record=index.get(r.key,{managedLeague,path,club:'New club'});assert.deepEqual(record,baseline);checks++;
 }
}
const count=(list,p)=>list.filter(p).length;
const summarize=list=>({players:list.length,birthKnown:count(list,r=>!!r.birth),birthRecovered:count(list,r=>!!r.birthEvidence),
 bundledObservedValue:count(list,r=>!!r.sourceValue),bundledUndatedValue:count(list,r=>r.undatedValue),modeled:count(list,r=>r.modeledValue),
 recentSelection:count(list,r=>!!r.recentSelection),currentMinutesReported:count(list,r=>!!r.currentUsage),
 currentPositiveMinutes:count(list,r=>r.currentUsage?.minutes>0),currentExplicitZero:count(list,r=>r.currentUsage?.minutes===0),
 historicalIdentity:count(list,r=>!!r.history),historicalValue:count(list,r=>!!r.history?.priorValue),
 historicalMinutes:count(list,r=>r.history?.priorUsage.length>0),
 modeledWithPriorValue:count(list,r=>r.modeledValue&&!!r.history?.priorValue),
 modeledWithPriorMinutes:count(list,r=>r.modeledValue&&r.history?.priorUsage.length>0),
 modeledWithAnyHistoricalEvidence:count(list,r=>r.modeledValue&&(r.history?.priorValue||r.history?.priorUsage.length>0)),
 historicalId:count(list,r=>r.history?.match==='provider-id'),historicalNameBirth:count(list,r=>r.history?.match==='name-and-birth'),
 rejectedHistoricalConflict:count(list,r=>['ambiguous-id','ambiguous-name-birth','conflicting-birth','duplicate-opening-person'].includes(r.historicalMatch))});
const summary={...Object.fromEntries(Object.keys(leagues).map(l=>[l,summarize(rows.filter(r=>r.league===l))])),total:summarize(rows)};
const payload={meta,summary,checks,rows};
const output=opt('--output',null);if(output)fs.writeFileSync(output,JSON.stringify(payload,null,2));
console.log(JSON.stringify({meta,summary,checks,examples:rows.filter(r=>['Bukayo Saka','Federico Valverde','Dermot Mee','Diogo Dalot','Ryan Allsop','Martin Valjent'].includes(r.name)).map(r=>({name:r.name,club:r.club,current:r.currentUsage,historical:r.history,birth:r.birth,modeled:r.modeledValue}))},null,2));
