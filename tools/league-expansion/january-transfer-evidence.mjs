// A5.7b evidence only. Called with the same request session as the seven-league
// sync, after its primary stage. No live transport creation, event ledger,
// browser imports, automatic player admission or review notification.
import {classifyMove,sameName} from "../../transfer-source.mjs";
import {EXPANSION_PER_RUN} from "../../transfer-request-budget.mjs";
import {detectRegistrationChanges,validateRosterAthletes} from "./monitor-january-rosters.mjs";
const opens="2027-01-01",early="2026-12-31",reviewThrough="2027-02-08";
const apiSource="https://www.api-football.com/",typedSource="https://raw.githubusercontent.com/oladeeayo/pl-catalogue/main/data/2026-27/transfers.csv";
const validDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
const names=p=>[p.name,...p.aliases].filter(Boolean);
const sourceNames=a=>[a.fullName,a.displayName,a.shortName].filter(Boolean);
const typedKind=t=>({permanent:"permanent",free:"free",loan:"loan",loan_fee:"loan",end_loan:"recall"})[t];
const sourceId=id=>Number.isSafeInteger(id)&&id>0;
const cross=(r,clubs)=>r.to&&clubs.get(r.from)?.expansion!==clubs.get(r.to)?.expansion;
const matchesRoute=(m,r,p,clubs)=>m.from===clubs.get(r.from)?.providerId&&(!r.to||m.to===clubs.get(r.to)?.providerId)&&sameName(m.name,names(p))&&m.date>=early;
const rotation=(list,slot)=>{const n=list.length;if(!n)return list;const offset=(slot*EXPANSION_PER_RUN)%n;return [...list.slice(offset),...list.slice(0,offset)];};

// Only implicated expansion clubs; a primary response already carrying the
// route is reused. If the queried primary side lacks the move, try the changed
// expansion side. One implicated club can cover multiple differences.
export function expansionQuery({report,input,replies,attempted=new Set(),slot}){
 if(!Number.isSafeInteger(slot)||slot<0)throw Error("Invalid expansion request slot");
 const {clubs,people}=input,eligible=report.review.filter(r=>r.changedClubs.length&&people.has(r.key));
 const groups=[eligible.filter(r=>cross(r,clubs)),eligible.filter(r=>r.to&&!cross(r,clubs)),eligible.filter(r=>!r.to)];
 // MLS moves are always held for review, so they only use lookups left over.
 const mls=r=>[r.from,r.to].some(c=>clubs.get(c)?.code==="usa.1");
 const queue=groups.flatMap(g=>rotation(g.sort((a,b)=>a.id.localeCompare(b.id)),slot)),candidates=[...queue.filter(r=>!mls(r)),...queue.filter(mls)];
 const wanted=[];
 for(const r of candidates){
  const p=people.get(r.key),route=[r.to,r.from].map(c=>clubs.get(c)).filter(Boolean);
  if(route.some(c=>(replies.get(c.providerId)??[]).some(m=>matchesRoute(m,r,p,clubs))))continue;
  if(route.some(c=>wanted.includes(c.providerId)))continue;
  const candidate=route.find(c=>c.expansion&&r.changedClubs.includes(c.club)&&!attempted.has(c.providerId)&&!replies.has(c.providerId));
  if(candidate)wanted.push(candidate.providerId);
  if(wanted.length===EXPANSION_PER_RUN)break;
 }
 return wanted;
}
function routeReply(row,input,replies){
 const {clubs,people}=input,p=people.get(row.key);
 const from=clubs.get(row.from),to=clubs.get(row.to);
 const sources=[...new Set([from?.providerId,to?.providerId].filter(Boolean))].filter(id=>replies.has(id));
 // Same provider player/date/type often appears in both clubs' feeds. Dedup
 // exact repetitions only; preserve differing dates, IDs and types as evidence.
 const unique=new Map();
 for(const id of sources)for(const m of replies.get(id))if(matchesRoute(m,row,p,clubs)){
  const key=JSON.stringify([m.date,m.playerId,m.name,m.from,m.to,m.type,m.kind]);
  if(!unique.has(key))unique.set(key,m);
 }
 return {moves:[...unique.values()],sources};
}
function corroborateType(rows,p,row,input,found){
 const tm=p.tm==null?null:String(p.tm);
 if(!tm)return {feeEur:found.kind==="free"?0:null,classificationSource:null};
 const matched=rows.filter(t=>t.tm_id!=null&&String(t.tm_id).trim()!==""&&String(Number(t.tm_id))===tm&&input.resolveClub(t.from_club)===row.from&&input.resolveClub(t.to_club)===row.to);
 if(!matched.length)return {feeEur:found.kind==="free"?0:null,classificationSource:null};
 const kinds=new Set(matched.map(t=>typedKind(t.fee_type)));
 if(kinds.size!==1||!kinds.has(found.kind))return {hold:"Typed Premier League source disagrees or has an unknown transfer type"};
 const fees=new Set(matched.flatMap(t=>{
  if(t.fee_eur==null||String(t.fee_eur).trim()==="")return [];
  const n=Number(t.fee_eur);return Number.isFinite(n)&&n>=0&&n<=1e9?[n]:[];
 }));
 if(found.kind==="free"&&[...fees].some(n=>n>0))return {hold:"Free-transfer classification conflicts with a reported fee"};
 return {feeEur:found.kind==="free"?0:fees.size===1?[...fees][0]:null,classificationSource:typedSource};
}
export function exactRegistration(row,p,input,rosters){
 const target=rosters.get(row.to),origin=rosters.get(row.from),matches=a=>validDate(p.birth)&&a.dateOfBirth?.slice(0,10)===p.birth&&sourceNames(a).some(n=>names(p).some(x=>input.fold(n)===input.fold(x)));
 if(!target||!origin)return {hold:"Both club rosters must be available"};
 const matched=target.filter(matches);
 if(matched.length!==1||p.espnId&&String(matched[0].id)!==p.espnId)return {hold:"Destination registration needs exact name, DOB and consistent provider identity"};
 const id=String(matched[0].id);
 if(origin.some(a=>String(a.id)===id||matches(a)))return {hold:"Origin still lists player"};
 for(const [club,athletes] of rosters)if(club!==row.to&&athletes.some(a=>String(a.id)===id||matches(a)))return {hold:"Player still appears on another monitored roster"};
 return {athleteId:id,registrationSources:[input.clubs.get(row.from).url,input.clubs.get(row.to).url]};
}
function departureReview(row,p,input,replies){
 const {moves}=routeReply(row,input,replies);
 if(!moves.length)return row;
 const possible=[...new Set(moves.map(m=>m.to))];
 if(possible.length!==1||!sourceId(possible[0]))return {...row,reason:"Source lists unclear/conflicting destinations; independent review needed"};
 const club=[...input.clubs.values()].find(c=>c.providerId===possible[0]);
 return {...row,reason:club?"Source suggests a destination but registration is not corroborated":"Source suggests an untracked destination; registration and status require review",
  reportedDestination:club?.club??moves[0].toName??null};
}
function classifyEvidence(row,p,input,rosters,replies,typedRows,now){
 const {moves,sources}=routeReply(row,input,replies);
 if(!sources.length)return {hold:"Typed transfer response not yet available (quota or query priority)"};
 if(!moves.length)return {hold:"Transfer source has no matching move yet"};
 if(moves.some(m=>!validDate(m.date)||!sourceId(m.playerId)))return {hold:"Transfer source has invalid dates or missing player ID"};
 // Include held/unrated players still on the origin roster when checking name
 // collisions, not just other rated catalogue names.
 const otherNames=[...input.people.values()].filter(o=>o.club===row.from&&o.key!==p.key).map(names)
  .concat((rosters.get(row.from)??[]).map(sourceNames));
 if(moves.some(m=>otherNames.some(n=>sameName(m.name,n))))return {hold:"Source name also matches another player at the origin club"};
 const found=classifyMove({names:names(p),others:otherNames,fromId:input.clubs.get(row.from).providerId,toId:input.clubs.get(row.to).providerId,moves,opens});
 if(found.hold)return found;
 if(!validDate(found.effective)||found.effective>now||found.sourceDate>now)return {hold:"Source date is in the future or invalid"};
 if(!Number.isInteger(p.overall))return {hold:"Player needs reviewed rating"};
 const reg=exactRegistration(row,p,input,rosters);
 if(reg.hold)return reg;
 const typed=corroborateType(typedRows,p,row,input,found);
 if(typed.hold)return typed;
 // Even corroborated source rows are evidence, not an approved event or
 // permission to add/admit the player to an unreleased catalogue.
 const fromMls=input.clubs.get(row.from).code==="usa.1",toMls=input.clubs.get(row.to).code==="usa.1";
 const evidence={key:p.key,from:row.from,to:row.to,kind:found.kind,sourceDate:found.sourceDate,effective:(fromMls||toMls)&&found.sourceDate<opens?null:found.effective,source:apiSource,
  registrationSources:reg.registrationSources,espnId:reg.athleteId,sourcePlayerId:moves[0].playerId,providerClubsRead:sources,
  feeEur:typed.feeEur,classificationSource:typed.classificationSource};
 const hold=reason=>({hold:reason,evidence});
 if(found.kind==="recall"||found.kind==="loan"||p.loanRestricted)return hold("Loan or loan return requires verified owner and terms; expansion loans remain held");
 if(p.rightsClub&&p.rightsClub!==row.from)return hold("Known rights club differs from current registration; independent review needed");
 if(toMls)return hold("MLS receiver registration window, rights and mechanism require independent review");
 if(fromMls)return hold("MLS departure rights and official transfer mechanism require independent review (no MLS incoming-window requirement)");
 return {evidence};
}

// All inputs are in memory from an explicit scan. Never trust a prior review
// file's changedClubs as permission for a source lookup. Recompute matches on
// this scan, and require a completed primary broker stage even with zero moves.
export async function verifyExpansionEvidence({input,rosters,session,typedRows,now,slot,previous=null}){
 if(!validDate(now)||now<opens||now>reviewThrough)throw Error("Outside January/deadline-week rehearsal range");
 if(!Array.isArray(typedRows)||typeof input.resolveClub!=="function")throw Error("Typed feed or club resolution unavailable");
 if([...input.clubs.values()].some(c=>c.code==="usa.1"&&c.season!=="2027"))throw Error("January typed evidence requires the MLS Sprint Season roster; historical comparison is read-only");
 // Even callers sharing the primary roster cache must meet the expansion
 // completeness/unique-ID guard. The monitor's fetch parser checks team ID.
 const valid=new Map();
 for(const [club,athletes] of rosters)if(input.clubs.has(club)){
   try{valid.set(club,validateRosterAthletes(athletes));}catch{/* incomplete roster */}
 }
 rosters=valid;
 const report=detectRegistrationChanges(input,rosters,{now,previous});
 const wanted=expansionQuery({report,input,replies:session.replies(),attempted:session.attempted(),slot});
 const replies=await session.runExpansion(wanted);
 const eligibleEvidence=[],review=[];
 for(const row of report.review){
  if(!row.changedClubs.length){review.push(row);continue;}
  const p=input.people.get(row.key);
  // Expose only small, explicitly unconfirmed source facts for independent
  // review, never an entire provider response or a credential-bearing URL.
  const receipt=routeReply(row,input,replies);
  const sourceLinks=[...new Set([row.source,input.clubs.get(row.from)?.url,row.to?input.clubs.get(row.to)?.url:null,receipt.sources.length?apiSource:null].filter(Boolean))];
  const reportedMoves=receipt.moves.map(m=>({key:row.key,from:row.from,to:[...input.clubs.values()].find(c=>c.providerId===m.to)?.club??m.toName??null,
   sourceDate:validDate(m.date)?m.date:null,kind:m.kind,sourcePlayerId:sourceId(m.playerId)?m.playerId:null,source:apiSource}));
  if(!row.to){review.push({...departureReview(row,p,input,replies),sourceLinks,reportedMoves});continue;}
  const result=classifyEvidence(row,p,input,rosters,replies,typedRows,now);
  if(result.hold)review.push({...row,reason:result.hold,sourceLinks:result.hold.includes("Typed Premier League")||result.hold.includes("reported fee")?[...sourceLinks,typedSource]:sourceLinks,reportedMoves,...(result.evidence?{typedEvidence:result.evidence}:{})});
  else eligibleEvidence.push(result.evidence);
 }
 const usage=session.summary();
 return {schema:1,profile:input.version,active:false,date:now,clubCount:report.clubCount,checkedRosters:report.checkedRosters,failedClubs:report.failedClubs,
  plannedExpansionClubIds:wanted,primaryAttempts:usage.primaryAttempts,expansionAttempts:usage.expansionAttempts,stopped:usage.stopped,
  eligibleEvidence,review,unknown:report.unknown};
}
