import {readFile,writeFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
import {gunzipSync} from "node:zlib";
import {classifyMove,movesFrom,sameName} from "./transfer-source.mjs";
const read=f=>readFile(new URL(f,import.meta.url),"utf8");
const vm=Object.create(null);vm.europeanScouting=[];vm.normalize=s=>String(s??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const base=await Promise.all(["p2-opening-data.js","p2-external-data.js","live-squad-model.js","live-squad-data.js","league-world.js","market-values.js","transfer-history.js","club-branding.js","second-tier-data.js","scouting/la-liga.js","scouting/bundesliga.js","scouting/serie-a.js","scouting/ligue-1.js"].map(read));
const api=runInNewContext(base.join("\n")+"\n({p2OpeningData,p2ExternalData,liveSquadModel,liveSquadData,worldCanonicalClub,leagueDefinition,worldActiveLeagues,marketCsvRows,moveClub,valuationKey,clubCrestUrls,secondTierLeagueData,secondTierClubBranding,europeanScouting})",vm);
const {p2OpeningData:primary,p2ExternalData:external,liveSquadData:ledger,liveSquadModel:model,worldCanonicalClub:canon,moveClub,marketCsvRows,valuationKey}=api;
const archiveURL="https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/transfers.csv.gz";
const typedURL="https://raw.githubusercontent.com/oladeeayo/pl-catalogue/main/data/2026-27/transfers.csv";
const date=new Date().toISOString().slice(0,10);
const cache=process.argv[2];
const now=process.env.LIVE_SQUAD_DATE??date;
if(!model.date(now))throw Error("Invalid review date");
const get=async(file,url)=>{if(cache)return readFile(cache+"/"+file);const r=await fetch(url,{signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error(url+" HTTP "+r.status);return Buffer.from(await r.arrayBuffer());};
const approved=JSON.parse(await read("live-squad-reviewed.json"));
const existing=new Map(ledger.events.map(e=>[e.id,e]));
for(const e of approved){if(existing.has(e.id)&&JSON.stringify(existing.get(e.id))!==JSON.stringify(e))throw Error("Cannot rewrite published event "+e.id);if(!existing.has(e.id)&&e.effective<=now)existing.set(e.id,e);}
const sort=rows=>rows.sort((a,b)=>a.effective.localeCompare(b.effective)||a.id.localeCompare(b.id));
const project=events=>model.project(primary,external,events,canon);
let events=sort([...existing.values()]);let state=project(events);
const primaryClubs=new Set(Object.keys(primary.clubs).map(canon));
const knownClubs=new Map();
for(const c of [...primaryClubs,...Object.keys(external.clubs).map(canon),"Free agents"]){const k=moveClub(c);if(knownClubs.has(k)&&knownClubs.get(k)!==c)knownClubs.set(k,null);else knownClubs.set(k,c);}
const resolve=c=>knownClubs.get(moveClub(c))??null;
const espn=new Map();
for(const [club,url] of Object.entries(api.clubCrestUrls))espn.set(canon(club),[api.leagueDefinition("premier-league").espnCode,/\/(\d+)\.png$/.exec(url)?.[1]]);
for(const [id,data] of Object.entries(api.secondTierLeagueData))for(const [club] of data.table)espn.set(canon(club),[api.leagueDefinition(id).espnCode,api.secondTierClubBranding[club]?.[3]]);
for(const l of api.europeanScouting)for(const c of l.clubs)espn.set(canon(c.name),[api.leagueDefinition(l.key)?.espnCode,c.crestId]);
// These reserve sides show the parent's crest, so the crest ID is not their team.
const reserveSides=new Map([["RC Celta Fortuna",["131858","Celta de Vigo"]],["Real Sociedad II",["20983","Real Sociedad"]]]);
for(const [club,[id]] of reserveSides)espn.set(canon(club),[api.leagueDefinition("segunda-division").espnCode,id]);
const sameClubSides=(a,b)=>[...reserveSides].some(([side,[,parent]])=>[canon(side),canon(parent)].every(c=>c===a||c===b)&&a!==b);
const rosterCache=new Map();
async function roster(club){
 if(!rosterCache.has(club))rosterCache.set(club,(async()=>{const [league,id]=espn.get(club)??[];if(!league||!id)return null;const url="https://site.api.espn.com/apis/site/v2/sports/soccer/"+league+"/teams/"+id+"/roster?season=2026";try{const d=JSON.parse(await get("roster-"+id+".json",url));if(String(d.team?.id)!==String(id)||!Array.isArray(d.athletes)||d.athletes.length<11)return null;return {url,players:d.athletes};}catch(e){console.warn("Roster unavailable",club,e.message);return null;}})());
 return rosterCache.get(club);
}
const [archiveBytes,typedBytes]=await Promise.all([get("transfers.csv.gz",archiveURL),get("pl-transfers.csv",typedURL)]);
const archive=marketCsvRows(gunzipSync(archiveBytes).toString("utf8"),["player_id","transfer_date","from_club_name","to_club_name","transfer_fee","player_name"]);
const typed=marketCsvRows(typedBytes.toString("utf8"),["tm_id","from_club","to_club","fee_type","fee_eur","transfer_id"]);
if(archive.length<10000||typed.length<100)throw Error("Transfer sources unexpectedly incomplete");
const candidates=archive.filter(r=>model.date(r.transfer_date)&&r.transfer_date>="2027-01-01"&&r.transfer_date<=now&&(primaryClubs.has(resolve(r.from_club_name))||primaryClubs.has(resolve(r.to_club_name)))).sort((a,b)=>a.transfer_date.localeCompare(b.transfer_date));
const review=[],seen=new Set();
const names=(row)=>new Set([row[1],...(row[5]??[])].map(valuationKey));
for(const r of candidates){
 const from=resolve(r.from_club_name),to=resolve(r.to_club_name),tm=String(r.player_id),effective=r.transfer_date;
 const id="archive:"+tm+":"+effective+":"+moveClub(r.from_club_name)+":"+moveClub(r.to_club_name);
 if(existing.has(id)||seen.has(id))continue;seen.add(id);
 const flag=reason=>review.push({id,player:r.player_name,from:r.from_club_name,to:r.to_club_name,date:effective,reason,source:archiveURL});
 if(!from||!to||from===to){flag("Club identity or untracked destination requires review");continue;}
 const baseRows=[...(state.clubs.get(from)??[]),...(state.outside.get(from)??[])].map(p=>p.row);
 const ext=(Object.entries(external.clubs).find(([club])=>canon(club)===from)?.[1]??[]).filter(e=>!state.externalKeys.has(e.key)).map(e=>[e.key,e.name,e.position,e.birth,e.tm,e.aliases,e.overall]);
 const matches=[...baseRows,...ext].filter(row=>row[4]!=null?String(row[4])===tm:names(row).has(valuationKey(r.player_name)));
 if(matches.length!==1){flag("Unknown or ambiguous player identity / stale origin");continue;}
 const row=matches[0];
 if(!Number.isInteger(row[6])){flag("Player needs reviewed rating");continue;}
 const typeRows=typed.filter(t=>String(Number(t.tm_id))===tm&&resolve(t.from_club)===from&&resolve(t.to_club)===to&&["permanent","free","loan","loan_fee","end_loan"].includes(t.fee_type));
 const types=new Set(typeRows.map(t=>t.fee_type==="loan_fee"?"loan":t.fee_type));
 if(types.size!==1){flag("Dated archive lacks reliable transfer classification; confirm permanent/loan/recall");continue;}
 const kind=({end_loan:"recall"})[[...types][0]]??[...types][0];
 const target=await roster(to);
 if(!target){flag("No complete destination roster corroboration");continue;}
 const matched=target.players.filter(p=>row[3]&&p.dateOfBirth?.slice(0,10)===row[3]&&[p.fullName,p.displayName,p.shortName].some(n=>names(row).has(valuationKey(n))));
 if(matched.length!==1){flag("Destination registration not yet corroborated by exact name and DOB");continue;}
 if(primaryClubs.has(from)){const former=await roster(from);if(!former||former.players.some(p=>String(p.id)===String(matched[0].id))){flag("Origin roster still lists player or unavailable");continue;}}
 const fees=new Set(typeRows.map(t=>t.fee_eur!==""?Number(t.fee_eur):null));const feeEur=kind==="free"?0:fees.size===1&&Number.isFinite([...fees][0])?[...fees][0]:null;
 const e={id,key:row[0],from,to,kind,effective,source:archiveURL,classificationSource:typedURL,registrationSource:target.url,feeEur,...(kind==="loan"?{parent:from}:{}),...(kind==="recall"?{confirmedParent:to}:{})};
 try{const next=sort([...events,e]);state=project(next);events=next;existing.set(id,e);}catch(error){flag(error.message);}
}
// Check current registrations in every playable division during the window.
// An undated roster movement is a review candidate only, never an inferred transfer.
let checkedRosters=0,rosterMoves=[],sourceRequests=0;
if(now>="2027-01-01"&&now<="2027-02-08"){
 const byRegistration=new Map();
 for(const [club,players] of state.clubs)for(const {row} of players)if(row[3])for(const n of names(row)){
  const k=n+"|"+row[3];const prior=byRegistration.get(k);
  if(prior&&prior.key!==row[0])byRegistration.set(k,{ambiguous:true});else if(!prior)byRegistration.set(k,{club,key:row[0],name:row[1]});
 }
 const clubs=[...primaryClubs];
 rosterMoves=[];
 const seenReview=new Set(review.map(r=>valuationKey(r.player)+"|"+(resolve(r.to)??r.to)));
 for(let i=0;i<clubs.length;i+=6)await Promise.all(clubs.slice(i,i+6).map(async club=>{
  const data=await roster(club);if(!data)return;checkedRosters++;
  for(const p of data.players){
   const birth=p.dateOfBirth?.slice(0,10);if(!birth)continue;
   const matches=[...new Map([p.fullName,p.displayName,p.shortName].map(n=>byRegistration.get(valuationKey(n)+"|"+birth)).filter(m=>m&&!m.ambiguous).map(m=>[m.key,m])).values()];
   if(matches.length!==1||matches[0].club===club)continue;
   // Listed by both a first team and its own reserves: called up or sent down, not transferred.
   if(sameClubSides(matches[0].club,club)&&(await roster(matches[0].club))?.players.some(x=>String(x.id)===String(p.id)))continue;
   const m=matches[0],tag=valuationKey(m.name)+"|"+club;if(seenReview.has(tag))continue;
   seenReview.add(tag);rosterMoves.push({key:m.key,from:m.club,to:club});review.push({id:"roster:"+m.key+":"+club,player:m.name,from:m.club,to:club,date:null,reason:"Current roster differs from pinned registration; confirm effective date and transfer type",source:data.url});
  }
 }));
}
// Second source: API-Football supplies the date and type for a move that both
// ESPN rosters already show. Optional: without the key nothing changes. It
// never confirms a deal alone, and its weekly refresh can lag the rosters.
const sourceKey=process.env.API_FOOTBALL_KEY,windowOpens="2027-01-01";
if(now>=windowOpens&&now<="2027-02-08"&&(sourceKey||cache)){
 const ids=JSON.parse(await read("api-football-clubs.json")).clubs,idOf=new Map(Object.entries(ids).map(([c,[id]])=>[canon(c),id])),clubOf=new Map([...idOf].map(([c,id])=>[id,c]));
 // Free plan: 100 requests a day over four runs. Clubs with a roster change
 // come first; the rest sweep through every club about every four days.
 const flagged=[...new Set(rosterMoves.map(m=>m.to))].filter(c=>idOf.has(c)).sort(),slot=Math.floor(Date.parse(process.env.LIVE_SQUAD_DATE?now+"T12:00:00Z":new Date())/216e5);
 const turn=(list,n,step)=>list.length<=n?list:Array.from({length:n},(_,i)=>list[(step*n+i)%list.length]);
 const sweep=[...primaryClubs].filter(c=>idOf.has(c)).sort(),query=[...new Set([...turn(flagged,14,slot),...turn(sweep,8,slot)])],fetched=new Map();
 for(const club of query){
  const file="api-"+idOf.get(club)+".json";
  try{
   let d;
   if(cache)d=JSON.parse(await readFile(cache+"/"+file));
   else{
    if(sourceRequests++)await new Promise(r=>setTimeout(r,6500));
    const res=await fetch("https://v3.football.api-sports.io/transfers?team="+idOf.get(club),{headers:{"x-apisports-key":sourceKey},signal:AbortSignal.timeout(45000)});
    d=await res.json();
    if(!res.ok||d.errors&&Object.keys(d.errors).length){console.warn("Transfer source refused a request; stopping. HTTP "+res.status);break;}
   }
   if(!Array.isArray(d.response))throw Error("unexpected response");
   fetched.set(club,movesFrom(d.response,"2026-12-30"));
  }catch(e){if(!cache)console.warn("Transfer source unavailable for",club,e.name);}
 }
 const people=club=>(state.clubs.get(club)??[]).map(p=>p.row);
 // Roster changes first, then moves the source lists before ESPN flags them.
 const wanted=rosterMoves.map(m=>({...m,flagged:true}));
 for(const moves of fetched.values())for(const m of moves){
  const from=clubOf.get(m.from),to=clubOf.get(m.to);if(!from||!to||from===to||!primaryClubs.has(from)||!primaryClubs.has(to))continue;
  const hit=people(from).filter(row=>sameName(m.name,[row[1],...(row[5]??[])]));
  if(hit.length===1&&!wanted.some(w=>w.key===hit[0][0]&&w.to===to))wanted.push({key:hit[0][0],from,to,flagged:false});
 }
 for(const w of wanted){
  const moves=fetched.get(w.to)??fetched.get(w.from);if(!moves)continue;
  const row=people(w.from).find(x=>x[0]===w.key);if(!row)continue;
  const entry=review.find(x=>x.id==="roster:"+w.key+":"+w.to);
  const hold=reason=>{if(entry)entry.reason=reason;else review.push({id:"source:"+w.key+":"+w.to,player:row[1],from:w.from,to:w.to,date:null,reason,source:"https://www.api-football.com/"});};
  const all=x=>[x[1],...(x[5]??[])];
  const found=classifyMove({names:all(row),others:people(w.from).filter(x=>x[0]!==w.key).map(all),fromId:idOf.get(w.from),toId:idOf.get(w.to),moves,opens:windowOpens});
  if(found.hold){hold(found.hold);continue;}
  if(found.effective>now){hold("Source date is in the future: "+found.sourceDate);continue;}
  if(!Number.isInteger(row[6])){hold("Player needs reviewed rating");continue;}
  // Where the typed Premier League feed has the same move, it must agree.
  const typedRows=typed.filter(t=>row[4]!=null&&String(Number(t.tm_id))===String(row[4])&&resolve(t.from_club)===w.from&&resolve(t.to_club)===w.to&&["permanent","free","loan","loan_fee","end_loan"].includes(t.fee_type));
  const typedKinds=new Set(typedRows.map(t=>({loan_fee:"loan",end_loan:"recall"})[t.fee_type]??t.fee_type));
  if(typedKinds.size&&!typedKinds.has(found.kind)){hold("The two transfer sources disagree on the type: "+found.kind+" / "+[...typedKinds].join(", "));continue;}
  const [target,former]=[await roster(w.to),await roster(w.from)];
  const listed=r=>r.players.filter(p=>row[3]&&p.dateOfBirth?.slice(0,10)===row[3]&&[p.fullName,p.displayName,p.shortName].some(n=>names(row).has(valuationKey(n))));
  if(!target||!former){hold("A club roster is unavailable for corroboration");continue;}
  if(listed(target).length!==1){hold("Destination registration not yet corroborated by exact name and DOB");continue;}
  if(former.players.some(p=>String(p.id)===String(listed(target)[0].id))){hold("Origin roster still lists player");continue;}
  // A second move, or a return to an owner, needs the owner to be known first.
  if(found.kind==="recall"){hold("Loan return: confirm the owner before publishing");continue;}
  const fees=new Set(typedRows.filter(t=>t.fee_type!=="end_loan"&&t.fee_eur!=="").map(t=>Number(t.fee_eur)));
  const feeEur=found.kind==="free"?0:fees.size===1&&Number.isFinite([...fees][0])?[...fees][0]:null;
  const e={id:"apif:"+w.key+":"+found.effective+":"+idOf.get(w.from)+":"+idOf.get(w.to),key:w.key,from:w.from,to:w.to,kind:found.kind,effective:found.effective,source:"https://www.api-football.com/",...(typedRows.length?{classificationSource:typedURL}:{}),registrationSource:target.url,feeEur,...(found.kind==="loan"?{parent:w.from}:{})};
  if([...existing.values()].some(x=>x.key===e.key&&x.from===e.from&&x.to===e.to))continue;
  try{const next=sort([...events,e]);state=project(next);events=next;existing.set(e.id,e);if(entry)review.splice(review.indexOf(entry),1);}catch(error){hold(error.message);}
 }
 console.log("Transfer source: "+fetched.size+" clubs read, "+sourceRequests+" requests used.");
}
// Machine-readable review lines allow the notification watcher to inspect Actions logs without downloading ZIP files.
for(const item of review)console.log("LIVE_SQUAD_REVIEW "+JSON.stringify(item));
// Existing events must be retained byte-for-byte, including when an upstream feed drops a row.
await writeFile("live-squad-review.json",JSON.stringify({date:now,primaryClubCount:primaryClubs.size,checkedRosters,datedCandidates:candidates.length,review},null,2)+"\n");
if(JSON.stringify(events)!==JSON.stringify(ledger.events))await writeFile("live-squad-data.js","// Append-only confirmed transfer ledger. A save embeds only its effective prefix.\nconst liveSquadData="+JSON.stringify({schema:1,events})+";\n");
console.log( "Covered "+primaryClubs.size+" clubs across "+api.worldActiveLeagues.length+" leagues ("+checkedRosters+" roster responses); "+candidates.length+" dated candidates, "+review.length+" held, "+events.length+" confirmed cumulative.");
