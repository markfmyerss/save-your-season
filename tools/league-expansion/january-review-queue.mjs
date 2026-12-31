// Offline expansion review state, never a transfer approval or live watcher.
// Persist only in the rehearsal cache. No network, scheduling or notification API.
import {createHash} from "node:crypto";
const day=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
const str=s=>typeof s==="string"&&s.trim()?s.trim():null;
const number=n=>Number.isFinite(n)?n:null;
const unique=xs=>[...new Set(xs.filter(Boolean))].sort();
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const order=(a,b)=>a.id.localeCompare(b.id);
const idFor=(profile,...parts)=>["expansion-review",profile,...parts].map(encodeURIComponent).join(":");
function link(s){
 try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&!/[?&](?:api[_-]?key|token|password|secret|auth)=/i.test(u.search)?u.href:null;}catch{return null;}
}
const eventLinks=e=>[e?.source,e?.classificationSource,e?.registrationSource,...(e?.registrationSources??[]),...(e?.sources??[])];
const facts=e=>({to:str(e?.to),effective:day(e?.effective)?e.effective:null,sourceDate:day(e?.sourceDate)?e.sourceDate:null,
 kind:str(e?.kind),feeEur:number(e?.feeEur),espnId:e?.espnId==null?null:String(e.espnId),sourcePlayerId:e?.sourcePlayerId==null?null:String(e.sourcePlayerId)});
const compactEvent=e=>{
 const fields={key:str(e?.key),from:str(e?.from),...facts(e)};
 return {id:str(e?.id)??"reported:"+hash(fields),...fields,sources:unique(eventLinks(e).map(link))};
};
const compactEvents=events=>[...new Map(events.map(e=>{const row=compactEvent(e);return [JSON.stringify(row),row];})).values()]
 .sort((a,b)=>order(a,b)||JSON.stringify(a).localeCompare(JSON.stringify(b)));
function issue(reason,{ledger=false,unknown=false,blocking=false}={}){
 if(blocking||ledger)return ["ledger-conflict","Independently reconcile the exact player, route, date, type and fee with both ledgers; do not rewrite or approve either record."];
 if(unknown)return ["identity","Verify the player's identity, date of birth, senior registration and stable catalogue mapping; no automatic admission."];
 if(/MLS receiver/i.test(reason))return ["mls-receiver","Verify MLS receiving window, registration, roster slot, rights and transfer mechanism."];
 if(/MLS departure/i.test(reason))return ["mls-departure","Verify MLS departure rights, contract, official mechanism and receiving registration (not an MLS incoming-window test)."];
 if(/loan|parent|borrower/i.test(reason)&&!/type is missing|date and type/i.test(reason))return ["loan","Verify parent/borrower, loan or return status, terms and applicable dates."];
 if(/rights|owner|contract/i.test(reason))return ["rights","Verify current owner, transfer rights and contract status; do not infer terms from registration."];
 if(/identity|DOB|birth|name|player ID|source player/i.test(reason))return ["identity","Verify exact identity, DOB and consistent provider ID; corroborate the roster listing."];
 if(/fee/i.test(reason))return ["fee","Verify fee, currency and whether the move is permanent or free."];
 if(/future|invalid date/i.test(reason))return ["date","Verify actual effective registration date; do not infer it from a roster observation."];
 if(/type.*(?:conflict|missing|disagree)|source disagrees/i.test(reason))return ["type","Verify permanent vs free vs loan/return and the effective date using independent sources."];
 if(/quota or query priority|no matching move yet|verify transfer date and type/i.test(reason))return ["source-pending","Verify a dated, typed transfer with an independent source."];
 if(/roster.*unavailable|rosters must be available/i.test(reason))return ["roster-unavailable","Obtain valid origin and destination registrations before deciding."];
 if(/multiple possible|conflicting destinations|untracked destination|destination and status unknown/i.test(reason))return ["destination","Verify actual destination, current registration and status."];
 if(/rating/i.test(reason))return ["rating","Verify senior identity and obtain reviewed rating; no automatic admission."];
 return ["registration","Verify current and former club registrations, effective date and move type."];
}
export function emptyReviewQueue(profile){
 return {schema:1,scope:"expansion",profile,active:false,mode:"rehearsal",date:null,items:[]};
}
function checkQueue(queue,profile,now){
 if(queue?.schema!==1||queue.scope!=="expansion"||queue.profile!==profile||queue.active!==false||queue.mode!=="rehearsal"||
  queue.date!==null&&(!day(queue.date)||queue.date>now)||!Array.isArray(queue.items))throw Error("Invalid inactive expansion review queue");
 const ids=new Set();
 for(const item of queue.items){
  if(!str(item.id)||ids.has(item.id)||!["held","ledger-recorded-inactive"].includes(item.status)||!Number.isSafeInteger(item.revision)||item.revision<1||
   !Array.isArray(item.observations)||!item.observations.length||item.observations.some(o=>!str(o.id)||!Array.isArray(o.sources)))throw Error("Invalid expansion review item");
  ids.add(item.id);
 }
}
function makeObservation({profile,row,evidence,reason,unknown=false,ledger=false,blocking=false,relatedEvents=[],people,clubs}){
 const e=evidence??row?.typedEvidence??null,key=str(e?.key??row?.key),from=str(e?.from??row?.from),to=str(e?.to??row?.to??(unknown?row?.club:null));
 const providerId=unknown?str(String(row?.espnId??"")):null;
 if(unknown&&(!providerId||!/^\d+$/.test(providerId)||!to)||!unknown&&!blocking&&(!key||!from))throw Error("Review observation lacks a stable identity/route");
 const id=unknown?idFor(profile,"listing",providerId,to):key&&from?idFor(profile,"player",key,from):idFor(profile,"projection");
 const person=people?.get(key),player=str(row?.player??row?.name??person?.name)??null;
 if(!str(reason))throw Error("Review observation lacks a reason");
 const [code,verify]=issue(reason,{ledger,unknown,blocking});
 const possibleDestinations=unique([to,...(row?.possibleDestinations??[])]),reportedDestination=str(row?.reportedDestination);
 const observed={...facts(e),to,effective:day(e?.effective)?e.effective:day(row?.date)?row.date:null,
  espnId:unknown?providerId:facts(e).espnId,possibleDestinations,reportedDestination,birthDate:day(row?.birthDate)?row.birthDate:null,
  listedName:unknown?player:null,relatedEvents:compactEvents(relatedEvents),blocking};
 const sources=unique([row?.source,...(row?.sourceLinks??[]),...eventLinks(e),...relatedEvents.flatMap(eventLinks),...unique([from,to,...possibleDestinations]).map(c=>clubs?.get(c)?.url)].map(link));
 // The reason text for provider lag/quota is operational, not new evidence.
 // Ignore changing receipt lists, scan dates, ordering and source URLs in the material ID.
 const observationId=hash({code,reason:code==="source-pending"||code==="roster-unavailable"?code:reason,
  ...observed,relatedEvents:observed.relatedEvents.map(({sources,...fields})=>fields)});
 return {id,key,from,player,category:unknown?"unknown-listing":blocking?"projection-conflict":"known-transfer",
  observation:{id:observationId,code,reason,verify,...observed,sources}};
}
function compatible(item,e){
 if(item.key!==e.key||item.from!==e.from||!e.to)return false;
 const observations=item.observations;
 const destinations=unique(observations.flatMap(o=>[o.to,...o.possibleDestinations,o.reportedDestination]));
 if(destinations.length!==1||destinations[0]!==e.to)return false;
 return observations.every(o=>!o.blocking&&(!o.effective||o.effective===e.effective)&&(!o.kind||o.kind===e.kind)&&
  (o.feeEur===null||o.feeEur===(e.feeEur??null))&&(!o.espnId||e.espnId==null||o.espnId===String(e.espnId))&&
  o.relatedEvents.every(r=>(!r.to||r.to===e.to)&&(!r.effective||r.effective===e.effective)&&(!r.kind||r.kind===e.kind)&&
   (r.feeEur===null||r.feeEur===(e.feeEur??null))));
}
// No "missing row = resolved" rule. A previously observed candidate stays held
// until an exact compatible event exists in a successfully validated prefix.
// Unknown listings and ledger conflicts require independent review regardless.
export function updateReviewQueue({previous=null,report,ledgerHolds=[],projection=null,people=new Map(),clubs=new Map()}){
 const {profile,date:now}=report??{};
 if(!str(profile)||!day(now)||report.active!==false||!Array.isArray(report.review)||!Array.isArray(report.unknown)||!Array.isArray(ledgerHolds))throw Error("Invalid inactive evidence report");
 const old=previous??emptyReviewQueue(profile);
 checkQueue(old,profile,now);
 const items=new Map(old.items.map(i=>[i.id,structuredClone(i)])),observed=new Map(),changes=[];
 const collect=args=>{
  const obs=makeObservation({profile,people,clubs,...args});
  if(!observed.has(obs.id))observed.set(obs.id,[]);
  observed.get(obs.id).push(obs);
 };
 for(const row of report.review){
  // A club outage alone is a scan-health issue, not hundreds of player alerts.
  if(/Origin roster unavailable/i.test(row.reason)&&!row.to&&!row.possibleDestinations?.length)continue;
  collect({row,reason:row.reason,relatedEvents:row.reportedMoves??[]});
 }
 for(const row of report.unknown)collect({row,reason:row.reason,unknown:true});
 for(const hold of ledgerHolds)collect({evidence:hold.evidence,reason:hold.reason,ledger:true,blocking:hold.blocking===true,relatedEvents:hold.relatedEvents??[]});
 for(const [id,group] of [...observed].sort(([a],[b])=>a.localeCompare(b))){
  const prior=items.get(id),first=group[0],byFact=new Map((prior?.observations??[]).map(o=>[o.id,o]));
  let newFact=false;
  for(const {observation:o} of group.sort((a,b)=>a.observation.id.localeCompare(b.observation.id)||a.observation.reason.localeCompare(b.observation.reason))){
   const prev=byFact.get(o.id);
   const weaker=!o.relatedEvents.length&&!o.effective&&!o.kind&&["source-pending","roster-unavailable"].includes(o.code)&&
    [...byFact.values()].some(p=>p.to===o.to&&JSON.stringify(p.possibleDestinations)===JSON.stringify(o.possibleDestinations)&&!["source-pending","roster-unavailable"].includes(p.code));
   if(weaker&&!prev)continue; // transient missing evidence cannot downgrade a substantive hold
   if(prev)byFact.set(o.id,{...prev,sources:unique([...prev.sources,...o.sources]),lastSeen:now});
   else{byFact.set(o.id,{...o,firstSeen:now,lastSeen:now});newFact=true;}
  }
  const changed=!prior||newFact||prior.status!=="held";
  const item={id,key:first.key,from:first.from,player:prior?.player??group.find(x=>x.player)?.player??null,
   category:group.some(x=>x.category==="projection-conflict")?"projection-conflict":prior?.category??first.category,
   status:"held",firstSeen:prior?.firstSeen??now,lastSeen:now,lastChanged:changed?now:prior.lastChanged,
   revision:(prior?.revision??0)+(changed?1:0),observations:[...byFact.values()].sort(order),matchedEvent:null};
  items.set(id,item);
  if(changed)changes.push({id,revision:item.revision,change:prior?"material-change":"new"});
 }
 if(projection&&!report.blocked){
  for(const item of items.values()){
   if(item.status!=="held"||observed.has(item.id)||item.category!=="known-transfer"||item.observations.some(o=>o.code==="ledger-conflict"))continue;
   const routeMatches=projection.events.filter(e=>compatible(item,e));
   // A historical route followed by a later move is not current registration.
   // Never close ambiguous repeats, future routes, loans or incompatible facts.
   if(routeMatches.length!==1)continue;
   const match=routeMatches[0],latest=projection.events.filter(e=>e.key===item.key&&e.from!==e.to).at(-1);
   if(latest?.id!==match.id||!["permanent","free"].includes(match.kind))continue;
   Object.assign(item,{status:"ledger-recorded-inactive",lastChanged:now,matchedEvent:compactEvent(match)});
  }
 }
 const queue={...emptyReviewQueue(profile),date:now,items:[...items.values()].sort(order)};
 // Preview payload uses a distinct scope + version; never emit a watcher log
 // line or mark deliverable. Future activation must be separately approved.
 const alerts=changes.sort(order).map(change=>{
  const item=items.get(change.id),obs=item.observations;
  return {...change,notificationId:item.id+"@"+change.revision,scope:"expansion",profile,active:false,mode:"rehearsal",deliver:false,status:"held",
   player:item.player,key:item.key,from:item.from,listedNames:unique(obs.map(o=>o.listedName)),espnIds:unique(obs.map(o=>o.espnId)),birthDateReferences:unique(obs.map(o=>o.birthDate)),destinations:unique(obs.flatMap(o=>[o.to,...o.possibleDestinations,o.reportedDestination])),
   effectiveDates:unique(obs.map(o=>o.effective)),sourceDates:unique(obs.flatMap(o=>[o.sourceDate,...o.relatedEvents.map(e=>e.sourceDate??e.effective)])),kinds:unique(obs.flatMap(o=>[o.kind,...o.relatedEvents.map(e=>e.kind)])),
   reportedDestinations:unique(obs.flatMap(o=>[o.reportedDestination,...o.relatedEvents.map(e=>e.to)])),
   reportedMoves:compactEvents(obs.flatMap(o=>o.relatedEvents)),feeReferencesEur:[...new Set(obs.flatMap(o=>[o.feeEur,...o.relatedEvents.map(e=>e.feeEur)]).filter(n=>n!==null))].sort((a,b)=>a-b),
   reasons:unique(obs.map(o=>o.reason)),verify:unique(obs.map(o=>o.verify)),sources:unique(obs.flatMap(o=>o.sources))};
 });
 return {queue,preview:{schema:1,scope:"expansion",profile,active:false,mode:"rehearsal",deliver:false,date:now,
  health:{blocked:report.blocked===true,checkedRosters:report.checkedRosters??0,clubCount:report.clubCount??null,failedClubs:unique(report.failedClubs??[]),sourceStopped:report.stopped??null},alerts}};
}
