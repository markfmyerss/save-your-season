// Compact secondary-competition state contract for 6B. No score generation,
// progression, team rosters or parallel market state. Fixtures are indexed by
// oriented club pairing; dates may change without renumbering the score ledger.
// Persist only fixture days and scores, derive standings and the pending queue.
// This module is exercised in isolation in 6A; the career never creates one yet.
const worldLedgerVersion=1;
const worldDateEpoch=Date.UTC(2026,0,1);
function worldLedgerDay(date){
  if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error("Invalid league fixture date");
  const time=Date.parse(date+"T00:00:00Z");
  if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date)throw Error("Invalid league fixture date");
  const day=(time-worldDateEpoch)/86400000;
  if(!Number.isSafeInteger(day)||day<0||day>5500)throw Error("Unsupported league fixture date");
  return day;
}
const worldLedgerDate=day=>new Date(worldDateEpoch+day*86400000).toISOString().slice(0,10);
const worldPairIndex=(home,away,count)=>home*(count-1)+away-Number(away>home);
function worldLedgerPair(index,count){
  const home=Math.floor(index/(count-1)),offset=index%(count-1);
  return [home,offset+Number(offset>=home)];
}
function worldLedgerScore(home,away){
  if(!Number.isInteger(home)||!Number.isInteger(away)||home<0||away<0||home>255||away>255)throw Error("Invalid league score");
  return [home,away];
}
function newWorldLeagueLedger(leagueId,year,clubs,fixtures,settled=[]){
  const definition=worldLeagueDefinition(leagueId),names=worldClubList(clubs);
  if(!definition||names.length!==definition.clubCount)throw Error("Invalid ledger league size");
  worldSeasonYear(year);
  const count=names.length,total=definition.fixtureCount;
  const index=new Map(names.map((club,i)=>[club,i])),days=Array(total).fill(null),scores=Array(total).fill(null);
  const ledger={version:worldLedgerVersion,leagueId,year,clubs:names,days,scores};
  for(const row of fixtures){
    const [date,home,away]=row;
    const h=index.get(worldCanonicalClub(home)),a=index.get(worldCanonicalClub(away));
    if(h===undefined||a===undefined||h===a)throw Error("Invalid league pairing");
    const key=worldPairIndex(h,a,count);
    if(days[key]!==null)throw Error("Duplicate league fixture");
    days[key]=worldLedgerDay(date);
  }
  if(days.some(day=>day===null))throw Error("Incomplete league fixture schedule");
  // Dates in settled rows are authoritative but must match the fixture.
  for(const [date,home,away,hg,ag] of settled){
    const key=worldLedgerFixtureIndex(ledger,home,away);
    if(days[key]!==worldLedgerDay(date))throw Error("Settled fixture date mismatch");
    recordWorldLeagueScore(ledger,key,hg,ag);
  }
  validateWorldLeagueLedger(ledger);
  return ledger;
}
function validateWorldLeagueLedger(ledger){
  const definition=worldLeagueDefinition(ledger?.leagueId);
  if(!definition||ledger.version!==worldLedgerVersion||Object.keys(ledger).length!==6)throw Error("Unsupported league ledger");
  worldSeasonYear(ledger.year);
  const clubs=worldClubList(ledger.clubs);
  const n=definition.fixtureCount;
  if(clubs.some((c,i)=>c!==ledger.clubs[i])||clubs.length!==definition.clubCount||!Array.isArray(ledger.days)||ledger.days.length!==n
    ||!Array.isArray(ledger.scores)||ledger.scores.length!==n)throw Error("Invalid league ledger shape");
  const occupied=new Set();
  for(let i=0;i<n;i++){
    const day=ledger.days[i],score=ledger.scores[i];
    if(!Number.isSafeInteger(day)||day<0||day>5500)throw Error("Invalid league fixture day");
    const date=worldLedgerDate(day);
    if(date<ledger.year+"-07-01"||date>(ledger.year+1)+"-06-30")throw Error("Fixture outside league season");
    for(const club of worldLedgerPair(i,clubs.length)){
      const key=day+":"+club;if(occupied.has(key))throw Error("Multiple league fixtures for a club on one day");occupied.add(key);
    }
    if(score!==null){
      if(!Array.isArray(score)||score.length!==2)throw Error("Invalid league score shape");
      worldLedgerScore(...score);
    }
  }
  return ledger;
}
function worldLedgerFixtureIndex(ledger,home,away){
  const h=ledger.clubs.indexOf(worldCanonicalClub(home)),a=ledger.clubs.indexOf(worldCanonicalClub(away));
  if(h<0||a<0||h===a)throw Error("Unknown league fixture pairing");
  return worldPairIndex(h,a,ledger.clubs.length);
}
function recordWorldLeagueScore(ledger,index,home,away){
  if(!Number.isInteger(index)||index<0||index>=ledger.days.length)throw Error("Unknown league fixture");
  const score=worldLedgerScore(home,away),previous=ledger.scores[index];
  if(previous!==null){
    if(previous[0]!==home||previous[1]!==away)throw Error("Cannot rewrite league result");
    return false;
  }
  ledger.scores[index]=score;
  return true;
}
function rescheduleWorldLeagueFixture(ledger,index,date){
  if(!Number.isInteger(index)||index<0||index>=ledger.days.length||ledger.scores[index]!==null)throw Error("Cannot move settled or unknown league fixture");
  const day=worldLedgerDay(date);
  if(date<ledger.year+"-07-01"||date>(ledger.year+1)+"-06-30")throw Error("Fixture outside league season");
  const pair=worldLedgerPair(index,ledger.clubs.length);
  if(ledger.days.some((d,i)=>i!==index&&d===day&&worldLedgerPair(i,ledger.clubs.length).some(c=>pair.includes(c))))
    throw Error("Conflicting league fixture");
  ledger.days[index]=day;
}
function worldLedgerFixtures(ledger,through=null,pendingOnly=false){
  const limit=through===null?Infinity:worldLedgerDay(through);
  return ledger.days.flatMap((day,index)=>{
    const score=ledger.scores[index];
    if(day>limit||(pendingOnly&&score!==null))return [];
    const [home,away]=worldLedgerPair(index,ledger.clubs.length);
    const clubs=[ledger.clubs[home],ledger.clubs[away]];
    return [{index,key:worldFixtureKey(ledger.leagueId,ledger.year,...clubs),date:worldLedgerDate(day),home:clubs[0],away:clubs[1],score:score?.slice()??null}];
  }).sort((a,b)=>a.date.localeCompare(b.date)||a.index-b.index);
}
function worldLedgerStandings(ledger){
  const table=worldOpeningStandings(ledger.clubs.map(club=>[club,0,0,0,0,0,0,0]));
  for(let index=0;index<ledger.scores.length;index++){
    const score=ledger.scores[index];
    if(score===null)continue;
    const [h,a]=worldLedgerPair(index,ledger.clubs.length),[hg,ag]=score;
    for(const [club,gf,ga] of [[ledger.clubs[h],hg,ag],[ledger.clubs[a],ag,hg]]){
      const row=table.get(club);row.played++;row.gf+=gf;row.ga+=ga;
      if(gf>ga){row.wins++;row.points+=3;}else if(gf===ga){row.draws++;row.points++;}else row.losses++;
    }
  }
  // Return raw standings, not a winner: tie-break rules belong to each league.
  return table;
}
