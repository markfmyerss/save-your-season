/**
 * P2A: reproducible, read-only audit of the seven opening roster catalogues.
 * Run from a checkout: node experiments/p2/audit-opening-ratings.mjs [--source /path] [--date YYYY-MM-DD] [--csv /path.csv]
 * The result is a diagnostic estimate, never a production rating table.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {candidateVersion,estimateOpeningCandidate,valueCurve} from './opening-rating-candidate.mjs';

function option(name,fallback){
 const pos=process.argv.indexOf(name);
 if(pos<0)return fallback;
 if(!process.argv[pos+1]||process.argv[pos+1].startsWith('--'))throw Error('Missing argument '+name);
 return process.argv[pos+1];
}
const source=path.resolve(option('--source',fileURLToPath(new URL('../../',import.meta.url))));
const asOf=option('--date','2026-12-26');
assert.match(asOf,/^\d{4}-\d{2}-\d{2}$/);
assert.equal(new Date(asOf+'T00:00:00Z').toISOString().slice(0,10),asOf);
const ctx=vm.createContext({restoredSeason:null,canStartCareer:false,seasonYear:2026,
 normalize:text=>String(text??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()});
vm.runInContext('const europeanScouting=[];',ctx);
for(const file of ['league-world.js','league-rosters.js','league-data.js','la-liga-data.js','continental-league-data.js','second-tier-data.js',
 'scouting/la-liga.js','scouting/bundesliga.js','scouting/serie-a.js','scouting/ligue-1.js','simulation-values.js',
 'cpu-selection-data.js','la-liga-career-data.js','market-values.js','public-rating-input.js','independent-opening-ratings.js',
 'match-model.js','player-development.js']){
 vm.runInContext(fs.readFileSync(path.join(source,file),'utf8'),ctx,{filename:file});
}
const api=vm.runInContext('({leagueRosters,startingTable,laLigaData,continentalLeagueData,secondTierLeagueData,secondTierRosters,europeanScouting,simulationPlayerValues,simulationPlayerBirthDates,cpuSelectionSnapshot,laLigaCareerData,simulationRosterSnapshot,lookupPlayerMarketData,valuationClub,valuationKey,ratingInputFold,editorialOpeningRatings,independentOpeningEstimate,marketTalent,initialDevelopmentAbility,developmentDisplay,worldLeagueDefinitions,worldCanonicalClub})',ctx);
const leagues={'premier-league':api.leagueRosters,...Object.fromEntries(api.europeanScouting.map(l=>[l.key,Object.fromEntries(l.clubs.map(c=>[c.name,c.players.map(([transfermarktId,name,position,birthDate,valueEur])=>({id:'tm-'+transfermarktId,transfermarktId,name,position,birthDate,valueEur}))]))])),...Object.fromEntries(Object.entries(api.secondTierLeagueData).map(([id,d])=>[id,Object.fromEntries(d.table.map(([c])=>[c,api.secondTierRosters[c]]))]))};
const vals=new Map(api.simulationPlayerValues),births=new Map(api.simulationPlayerBirthDates);
const snapshots={'premier-league':api.cpuSelectionSnapshot,'la-liga':api.laLigaCareerData.selection};
const maps=Object.fromEntries(Object.entries(snapshots).filter(([,v])=>v.asOf<=asOf).map(([id,v])=>[id,new Map(v.players)]));
const clubNameKey=c=>api.valuationClub(api.worldCanonicalClub(c));
function ageAt(birth,date){
 if(!birth||!/^\d{4}-\d{2}-\d{2}$/.test(birth)||birth>date)return null;
 return +date.slice(0,4)- +birth.slice(0,4)-(date.slice(5)<birth.slice(5)?1:0);
}
const rows=[],seen=new Set(),ambiguous=[];
assert.equal(Object.keys(leagues).length,7);
for(const [league,clubs] of Object.entries(leagues)){
 const definition=api.worldLeagueDefinitions[league];
 assert.equal(Object.keys(clubs).length,definition.clubCount,league);
 for(const [club,players] of Object.entries(clubs)){
  assert.ok(players.length>=11,club);
  for(const player of players){
   const record={name:player.name,club};
   const id=clubNameKey(club)+':'+api.valuationKey(player.name);
   if(seen.has(id))ambiguous.push(id);
   seen.add(id);
   const value=player.valueEur??api.lookupPlayerMarketData(record,vals)??null;
   const birth=player.birthDate??api.lookupPlayerMarketData(record,births)??null;
   const age=ageAt(birth,asOf);
   const share=maps[league]?api.lookupPlayerMarketData(record,maps[league])?.[0]??null:null;
   const oldMarket=api.developmentDisplay(api.initialDevelopmentAbility(api.marketTalent(value),age,player.position),player.position);
   const editor=api.editorialOpeningRatings.get(api.ratingInputFold(club+':'+player.name))??null;
   const calculateOld=share=>editor??api.independentOpeningEstimate({club,league:definition.name,old:oldMarket,share,age,position:player.position});
   const oldWith=calculateOld(share),oldWithout=calculateOld(null);
   const evidence={value,modeled:player.modeledValue===true,share,age,position:player.position,tier:definition.tier,editor};
   const candidate=estimateOpeningCandidate(evidence);
   // All seven managed-league options must receive exactly the same result from
   // this prototype. Its inputs use the player's source league only. Full
   // browser/runtime wiring invariance is a separate P2B/P2D acceptance test.
   for(const managedLeague of Object.keys(leagues))assert.deepEqual(estimateOpeningCandidate({...evidence,managedLeague,club:'Any club'}),candidate);
   assert.ok(Number.isInteger(candidate.overall)&&candidate.overall>=52&&candidate.overall<=99);
   rows.push({league:definition.name,leagueId:league,club,name:player.name,position:player.position,birth,age,valueEur:value,modeledValue:evidence.modeled,
    recentSelectionShare:share,editorialAnchor:editor,oldWithSourceSelection:oldWith,oldWithoutSourceSelection:oldWithout,
    candidateOverall:candidate.overall,delta:candidate.overall-oldWith,method:candidate.method,confidence:candidate.confidence,
    review:candidate.review,valueSignal:candidate.valueSignal,ageAdjustment:candidate.ageAdjustment,shareAdjustment:candidate.shareAdjustment});
  }
 }
}
assert.equal(new Set(rows.map(r=>r.club)).size, Object.values(api.worldLeagueDefinitions).reduce((s,l)=>s+l.clubCount,0));
function summarize(list){
 const count=pred=>list.filter(pred).length;
 const average=key=>+(list.reduce((sum,r)=>sum+r[key],0)/list.length).toFixed(2);
 return {clubs:new Set(list.map(r=>r.club)).size,players:list.length,missingBirthDate:count(r=>r.age==null),
  missingValuation:count(r=>!(r.valueEur>0)),modeledValuation:count(r=>r.modeledValue),missingRecentSelection:count(r=>r.recentSelectionShare==null),
  oldLeagueDependent:count(r=>r.oldWithSourceSelection!==r.oldWithoutSourceSelection),oldMean:average('oldWithSourceSelection'),candidateMean:average('candidateOverall'),
  old85Plus:count(r=>r.oldWithSourceSelection>=85),candidate85Plus:count(r=>r.candidateOverall>=85),
  old90Plus:count(r=>r.oldWithSourceSelection>=90),candidate90Plus:count(r=>r.candidateOverall>=90),
  down5:count(r=>r.delta<=-5),up5:count(r=>r.delta>=5),lowConfidence:count(r=>r.confidence==='low'),existingAnchors:count(r=>r.editorialAnchor!=null)};
}
const summary={version:candidateVersion,asOf,rosterScope:'opening catalogue rows; not the live managed registration/CPU squad union',
 selectionSnapshots:Object.fromEntries(Object.entries(snapshots).map(([id,s])=>[id,{asOf:s.asOf,used:s.asOf<=asOf}])),
 total:summarize(rows),byLeague:Object.fromEntries(Object.keys(leagues).map(id=>[id,summarize(rows.filter(r=>r.leagueId===id))])),
 ambiguousNameKeys:ambiguous,
 proposedRatingInvarianceChecks:rows.length*Object.keys(leagues).length};
const test=e=>estimateOpeningCandidate({position:'DEF',tier:1,age:27,value:30000000,...e});
assert.deepEqual(test({club:'A'}),test({club:'B'}));
assert.deepEqual(test({tier:1}),test({tier:2}));
assert.deepEqual(test({modeled:true,value:500000}),test({modeled:true,value:100000000}));
assert.equal(test({value:null,age:null}).overall,64);
assert.equal(test({value:null,age:null,share:1}).confidence,'low');
assert.equal(test({value:null,age:null,editor:89}).overall,89);
assert.ok(test({share:1}).overall-test({share:0}).overall<=2);
assert.ok(test({value:30000000,age:19}).overall<=test({value:30000000,age:27}).overall);
for(const position of ['GK','DEF','MID','FWD']){
 for(let v=50000,prev=-Infinity;v<=300000000;v*=1.2){
  const rating=valueCurve(v,position);assert.ok(rating>=prev);prev=rating;
 }
}
console.log(JSON.stringify(summary,null,2));
const csvFile=option('--csv',null);
if(csvFile){
 const fields=Object.keys(rows[0]);
 const csv=v=>v==null?'':typeof v==='number'||typeof v==='boolean'?String(v):'"'+String(v).replaceAll('"','""')+'"';
 fs.writeFileSync(csvFile,fields.join(',')+'\n'+rows.map(r=>fields.map(f=>csv(r[f])).join(',')).join('\n')+'\n');
 console.log('Wrote '+rows.length+' provisional diagnostic rows to '+csvFile);
}
