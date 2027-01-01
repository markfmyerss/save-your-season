// A5.7a: explicit, read-only expansion registration monitor. No transfer API,
// ledger writes, publishing, or browser imports. Reports are evidence, not moves.
import {releasedExpansion} from "./january-release-data.mjs";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {join} from "node:path";
import {projectDraft} from "./january-transfer-ledger.mjs";
import {read,loadLiveSquadInputs,primaryRosterRegistry} from "../../live-squad-rosters.mjs";
const json=async f=>JSON.parse(await read(f));
const codes={"liga-portugal":"por.1",eredivisie:"ned.1",mls:"usa.1"};
const counts={"liga-portugal":18,eredivisie:18,mls:30};

// Verified ESPN year/competition labels from the Dec 31 season probe.
// A new season parameter is not proof of fresh registration or an official
// transfer window. Do not guess the provider's 2027-28 identifier.
const mlsRosterSeasons=Object.freeze({
 "2026":{year:2026,type:13830,name:"MLS Cup"},
 "2027":{year:2027,type:14628,name:"Sprint Season"}
});
export function defaultMlsRosterSeason(now){
 if(typeof now!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(now))throw Error("Invalid roster observation date");
 if(now>="2027-01-01"&&now<="2027-02-08")return "2027";
 if(now>="2026-01-01"&&now<="2026-12-31")return "2026";
 throw Error("MLS roster season outside verified January rehearsal; specify a reviewed comparison season");
}
export async function monitorInputs(now,mlsSeason=defaultMlsRosterSeason(now),rehearsal=null,primaryEvents=null){
 const api=await loadLiveSquadInputs(),canon=api.worldCanonicalClub;
 if(!api.liveSquadModel.date(now)||!["2026","2027"].includes(mlsSeason))throw Error("Invalid date or MLS season");
 const [ratings,provider,reviewed,...cohorts]=await Promise.all([
  "data/league-expansion/ratings-values-a5-mls.json",
  "api-football-clubs.json","live-squad-reviewed.json",
  ...["liga-portugal-a2a","eredivisie-a2b","mls-a2c"].map(x=>"data/league-expansion/"+x+".json")
 ].map(json));
 const released=await releasedExpansion(api);
 const {espn,sameClubSides}=primaryRosterRegistry(api),clubs=new Map(),providerIds=new Set(),espnIds=new Set();
 const add=(raw,code,id,expansion,season)=>{
  const club=canon(raw),providerId=provider.clubs[raw]?.[0];
  if(clubs.has(club)||!code||!/^\d+$/.test(String(id))||espnIds.has(String(id))||!Number.isInteger(providerId)||providerIds.has(providerId))throw Error("Invalid or duplicate club mapping: "+raw);
  clubs.set(club,{club,code,espnId:String(id),providerId,expansion,season,url:"https://site.api.espn.com/apis/site/v2/sports/soccer/"+code+"/teams/"+id+"/roster?season="+season});
  espnIds.add(String(id));providerIds.add(providerId);
 };
 for(const raw of Object.keys(api.p2OpeningData.clubs))add(raw,...(espn.get(canon(raw))??[]),false,"2026");
 if(clubs.size!==142)throw Error("Unexpected primary club count");
 for(const [league,code] of Object.entries(codes)){
  const list=released.cohorts[league];
  if(list?.length!==counts[league])throw Error("Unexpected cohort size: "+league);
  for(const raw of list){
   const c=ratings.clubContext[raw];
   if(c?.leagueId!==league)throw Error("Club context mismatch: "+raw);
   add(raw,code,c.espnId,true,league==="mls"?mlsSeason:"2026");
  }
 }
 if(clubs.size!==208||Object.keys(provider.clubs).length!==208)throw Error("Unexpected combined club count");
 const events=new Map(api.liveSquadData.events.map(e=>[e.id,e]));
 if(primaryEvents){events.clear();for(const e of primaryEvents)events.set(e.id,e);}
 else for(const e of reviewed){
  if(events.has(e.id)&&JSON.stringify(events.get(e.id))!==JSON.stringify(e))throw Error("Conflicting reviewed event "+e.id);
  if(e.effective<=now)events.set(e.id,e);
 }
 const project=rehearsal?projectDraft({...rehearsal,now}):api.liveSquadModel.project(api.p2OpeningData,released.external,[...events.values()].filter(e=>e.effective<=now).sort((a,b)=>a.effective.localeCompare(b.effective)||a.id.localeCompare(b.id)),canon);
 const people=new Map(),clubAliases=new Map();
 for(const c of clubs.values())for(const name of [c.club,provider.clubs[c.club]?.[1]])if(name){
  const alias=api.moveClub(name);
  if(clubAliases.has(alias)&&clubAliases.get(alias)!==c.club)clubAliases.set(alias,null);
  else if(!clubAliases.has(alias))clubAliases.set(alias,c.club);
 }
 const resolveClub=name=>clubAliases.get(api.moveClub(name))??null;
 // Confirmed primary-ledger events take precedence over the draft baseline.
 for(const [club,rows] of [...project.clubs,...project.outside])for(const {row} of rows){
  const edit=project.edits.get(row[0]),loan=edit?.registrationChanged?edit.loan:api.p2OpeningData.reviewedLoans.find(l=>l.activeLoan&&
   (l.tmId!=null&&row[4]!=null&&String(l.tmId)===String(row[4])||l.name===row[1]&&l.birth===row[3]));
  people.set(row[0],{key:row[0],club,name:row[1],birth:row[3],aliases:row[5]??[],espnId:null,tm:row[4],overall:row[6],
   loanRestricted:Boolean(loan),rightsClub:loan?canon(loan.parent??loan.owner):null});
 }
 const sourceRows=new Map(cohorts.flatMap(c=>c.players.map(p=>[p.candidateId,p])));
 const rated=new Map(ratings.players.map(p=>[p.personKey,p]));
 for(const [raw,rows] of Object.entries(released.clubs))for(const p of rows){
  // Players approved after the rating ledger carry their own reviewed ESPN ID.
  const added=Object.hasOwn(released.addedEspnIds,p.key)?released.addedEspnIds[p.key]:null;
  const r=rated.get(p.key)??(added?{club:raw,candidateId:null}:null);
  if(!r||r.club!==raw)throw Error("Candidate/rating identity mismatch: "+p.key);
  const source=added?{espnId:added}:sourceRows.get(r.candidateId)?.espn;
  if(people.has(p.key)){
   if(!project.edits.get(p.key)?.registrationChanged)throw Error("Unresolved primary/expansion identity overlap "+p.key);
   const moved=people.get(p.key);
   Object.assign(moved,{espnId:source?.espnId?String(source.espnId):null,
    aliases:[...new Set([...moved.aliases,source?.name,source?.fullName,source?.shortName].filter(Boolean))],
    ...(rehearsal?{loanRestricted:p.expansion.loanRestricted,rightsClub:null}:{})});
   continue;
  }
  people.set(p.key,{key:p.key,club:canon(raw),name:p.name,birth:p.birth,aliases:[...(p.aliases??[]),source?.name,source?.fullName,source?.shortName].filter(Boolean),
   espnId:source?.espnId?String(source.espnId):null,tm:p.tm,overall:p.overall,loanRestricted:p.expansion.loanRestricted,rightsClub:p.expansion.rightsClub?canon(p.expansion.rightsClub):null,formerListing:r.evidence?.usage?.formerClub?canon(r.evidence.usage.club):null});
 }
 return {clubs,people,version:released.version,fold:api.valuationKey,sameClubSides,resolveClub};
}

// External roster envelopes must identify the requested MLS competition,
// including cached responses. Primary roster paths retain existing behavior.
export function parseRoster(data,club){
 if(String(data?.team?.id)!==club.espnId)throw Error("Incomplete or mismatched roster");
 if(club.code==="usa.1"){
  const expected=mlsRosterSeasons[club.season];
  if(!expected||Object.entries(expected).some(([k,v])=>data.season?.[k]!==v))throw Error("MLS roster season or competition mismatch");
 }
 return validateRosterAthletes(data.athletes);
}
// In-memory arrays have already passed the external envelope checks in
// collectMonitor. This helper rechecks completeness/unique IDs, not provenance.
export function validateRosterAthletes(athletes){
 if(!Array.isArray(athletes)||athletes.length<11)throw Error("Incomplete or mismatched roster");
 const ids=new Set();
 for(const a of athletes){
  if(!/^\d+$/.test(String(a?.id))||ids.has(String(a.id)))throw Error("Missing or duplicate athlete ID");
  ids.add(String(a.id));
 }
 return athletes;
}
// Owner-approved 31 December 2026. Victor Andersson (Vitória Guimarães) was born
// 2004-10-22 according to AIK; ESPN lists another date for the same player ID.
const knownWrongBirths=new Map([["334029","1995-06-24"]]);
export function detectRegistrationChanges({clubs,people,version,fold,rejected=new Set()},rosters,{previous=null,now}={}){
 const nameKey=(n,b)=>fold(n)+"|"+b;
 const byName=new Map(),byId=new Map();
 const add=(map,k,p)=>{if(!map.has(k))map.set(k,new Set());map.get(k).add(p.key);};
 for(const p of people.values()){
  if(p.birth)for(const n of [p.name,...p.aliases])if(n)add(byName,nameKey(n,p.birth),p);
  if(p.espnId)add(byId,p.espnId,p);
 }
 const locations=new Map(),rawLocations=new Map(),ambiguous=new Set(),snapshot={},unknown=[];
 const priorExpansionIds=new Set();
 for(const c of clubs.values())if(c.expansion&&(previous?.snapshotSeasons?.[c.club]??previous?.rosterSeasons?.[c.club])===c.season)
  for(const id of previous.snapshot?.[c.club]??[])priorExpansionIds.add(id);
 for(const [club,athletes] of rosters){
  snapshot[club]=athletes.map(a=>String(a.id)).sort();
  for(const a of athletes){
   const id=String(a.id),birth=a.dateOfBirth?.slice(0,10),matches=new Set();
   if(!rawLocations.has(id))rawLocations.set(id,new Set());rawLocations.get(id).add(club);
   if(birth)for(const n of [a.fullName,a.displayName,a.shortName])if(n)
    for(const key of byName.get(nameKey(n,birth))??[])matches.add(key);
   const linked=byId.get(id)??new Set();
   // ESPN sometimes omits a birth date, and has one reviewed wrong date. Accept
   // only the reviewed ESPN ID with the exact name; any other date conflicts.
   // Confirming a transfer still needs a matching date (exactRegistration).
   if(!matches.size&&linked.size===1&&(!birth||knownWrongBirths.get(id)===birth)){
    const key=[...linked][0],p=people.get(key),own=new Set([p.name,...p.aliases].filter(Boolean).map(fold)),listed=[a.fullName,a.displayName].filter(Boolean);
    if(listed.length&&listed.every(n=>own.has(fold(n))))matches.add(key);
   }
   // Exact name + DOB required even for a mapped provider ID. Disagreement
   // or multiple identities is held, never silently resolved by a fuzzy name.
   if(matches.size!==1||[...linked].some(k=>!matches.has(k))||[...matches].some(k=>people.get(k).espnId&&people.get(k).espnId!==id)){
    for(const key of [...matches,...linked])ambiguous.add(key);
    if((clubs.get(club).expansion||priorExpansionIds.has(id))&&(previous?.snapshotSeasons?.[club]??previous?.rosterSeasons?.[club])===clubs.get(club).season&&previous.snapshot?.[club]&&!previous.snapshot[club].includes(id))
     unknown.push({club,espnId:id,name:a.fullName??a.displayName??null,birthDate:birth??null,source:clubs.get(club).url,reason:"New listing without a unique known identity"});
    continue;
   }
   const key=[...matches][0];
   // Owner-reviewed mistaken identity: another person listed under this player.
   if(rejected.has(key+"|"+club))continue;
   if(!locations.has(key))locations.set(key,[]);
   locations.get(key).push({club,id});
  }
 }
 const review=[];
 for(const p of people.values()){
  const origin=clubs.get(p.club),hits=locations.get(p.key)??[],dest=[...new Set(hits.map(h=>h.club).filter(c=>c!==p.club))].sort();
  if(!origin?.expansion&&!dest.some(c=>clubs.get(c).expansion))continue;
  const present=hits.some(h=>h.club===p.club),ids=new Set([...(p.espnId?[p.espnId]:[]),...hits.map(h=>h.id)]);
  const originListed=[...ids].some(id=>rawLocations.get(id)?.has(p.club));
  if(present&&!dest.length&&!ambiguous.has(p.key))continue;
  let reason;
  if(ambiguous.has(p.key)||ids.size>1)reason="Identity conflict; verify exact name, date of birth and provider ID";
  else if(!rosters.has(p.club))reason="Origin roster unavailable";
  else if(p.formerListing&&(dest.includes(p.formerListing)||!dest.length))reason="Known former-club/offseason listing; verify current registration";
  else if(dest.length>1)reason="Listed at multiple possible destinations";
  else if(dest.length&& (present||originListed))reason="Origin still lists player";
  else if(dest.length)reason="Registration change; verify transfer date and type";
  else if(originListed)reason="Origin lists provider ID without exact identity corroboration";
  else reason=origin?.code==="usa.1"?"MLS listing absent; destination and status unknown; offseason rights require official review":"Not listed at origin; destination and status unknown";
  review.push({id:"registration:"+p.key+":"+(dest.length===1?dest[0]:"unknown"),key:p.key,player:p.name,from:p.club,to:dest.length===1?dest[0]:null,possibleDestinations:dest,date:null,reason,source:dest.length===1?clubs.get(dest[0]).url:origin?.url??null,
   // A5.7b may request only clubs implicated by observable differences, not outages.
   changedClubs:reason==="Registration change; verify transfer date and type"?[p.club,dest[0]]:origin?.code!=="usa.1"&&reason==="Not listed at origin; destination and status unknown"&&p.espnId&&rosters.size===clubs.size?[p.club]:[]});
 }
 return {schema:1,profile:version,active:false,date:now,clubCount:clubs.size,checkedRosters:rosters.size,failedClubs:[...clubs.keys()].filter(c=>!rosters.has(c)),review:review.sort((a,b)=>a.id.localeCompare(b.id)),unknown:unknown.sort((a,b)=>a.club.localeCompare(b.club)||a.espnId.localeCompare(b.espnId)),rosterSeasons:Object.fromEntries([...clubs.values()].map(c=>[c.club,c.season])),snapshot:Object.fromEntries(Object.entries(snapshot).sort(([a],[b])=>a.localeCompare(b)))};
}

// Carry last *valid* snapshots for comparison only, not as current rosters.
// Tag per-club observation date and season. A failed 2027 fetch may retain a
// 2026 snapshot, but it cannot authorize a 2027 change or source request.
export function retainRosterSnapshots(report,previous=null){
 if(previous&&(previous.profile!==report.profile||previous.active!==false||previous.date>report.date))throw Error("Previous snapshot is not from this profile/date");
 const snapshot={},snapshotDates={},snapshotSeasons={};
 for(const club of Object.keys(report.rosterSeasons).sort()){
  const fresh=Object.hasOwn(report.snapshot,club),ids=fresh?report.snapshot[club]:previous?.snapshot?.[club];
  const date=fresh?report.date:previous?.snapshotDates?.[club]??previous?.date;
  const season=fresh?report.rosterSeasons[club]:previous?.snapshotSeasons?.[club]??previous?.rosterSeasons?.[club];
  if(!Array.isArray(ids)||ids.length<11||new Set(ids).size!==ids.length||!ids.every(id=>typeof id==="string"&&/^\d+$/.test(id))||
   typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>report.date||!["2026","2027"].includes(season))continue;
  snapshot[club]=ids.slice().sort();snapshotDates[club]=date;snapshotSeasons[club]=season;
 }
 return {...report,snapshot,snapshotDates,snapshotSeasons,freshSnapshotClubs:Object.keys(report.snapshot).sort()};
}
export async function collectMonitor({now,cache,previous,mlsSeason,rehearsal,loadRoster,primaryEvents}){
 const input=await monitorInputs(now,mlsSeason,rehearsal,primaryEvents),rosters=new Map(),clubs=[...input.clubs.values()];
 if(previous&&(previous.profile!==input.version||previous.active!==false||previous.date>now))throw Error("Previous snapshot is not from this profile/date");
 for(let i=0;i<clubs.length;i+=6)await Promise.all(clubs.slice(i,i+6).map(async c=>{
  try{
   const data=loadRoster?await loadRoster(c):cache?JSON.parse(await readFile(join(cache,"roster-"+c.espnId+".json"),"utf8")):
    await (async()=>{const r=await fetch(c.url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error("HTTP "+r.status);return r.json();})();
   rosters.set(c.club,parseRoster(data,c));
  }catch(e){console.error("Roster unavailable:",c.club,e.message);}
 }));
 return {input,rosters,report:retainRosterSnapshots(detectRegistrationChanges(input,rosters,{previous,now}),previous)};
}
export async function runMonitor(args){return (await collectMonitor(args)).report;}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [now,cache,previousFile,mlsSeason]=process.argv.slice(2);
 if(!now)throw Error("Usage: node tools/league-expansion/monitor-january-rosters.mjs YYYY-MM-DD [cache-dir|-] [previous-report|-] [MLS-season]");
 const report=await runMonitor({now,cache:cache&&cache!=="-"?cache:null,previous:previousFile&&previousFile!=="-"?JSON.parse(await readFile(previousFile,"utf8")):null,mlsSeason});
 console.log(JSON.stringify(report,null,2));
 console.error("Read-only monitor:",report.checkedRosters+"/"+report.clubCount,"rosters,",report.review.length,"review items; zero API-Football requests");
 if(report.checkedRosters!==report.clubCount)process.exitCode=2;
}
