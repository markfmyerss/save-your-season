// Portugal and the Netherlands, watch only. Called by refresh-live-squads.mjs
// after the original leagues. Returns items for the owner; it never writes the
// ledger. An approved move goes into live-squad-reviewed.json like any other.
import {read} from "../../live-squad-rosters.mjs";
import {createCachedTransferSession} from "../../transfer-request-budget.mjs";
import {collectMonitor} from "./monitor-january-rosters.mjs";
import {verifyExpansionEvidence} from "./january-transfer-evidence.mjs";
// More than this many players missing from one club at once is a source gap.
const GAP=6;
const missing="Not listed at origin; destination and status unknown",outage="Origin roster unavailable";
export async function watchJanuaryMoves({primaryEvents,now,slot,session,typedRows,loadRoster,decisions=[]}){
 if(!session){session=createCachedTransferSession(async()=>{throw Error("No transfer source");});await session.runPrimary([]);}
 const baseline=JSON.parse(await read("data/league-expansion/january-baseline.json"));
 const {input,rosters}=await collectMonitor({now,primaryEvents,loadRoster});
 input.rejected=new Set(decisions.filter(d=>d.decision==="rejected"&&d.key&&d.club).map(d=>d.key+"|"+d.club));
 const evidence=await verifyExpansionEvidence({input,rosters,session,typedRows,now,slot,previous:baseline});
 const watched=c=>["por.1","ned.1"].includes(input.clubs.get(c)?.code),known=new Set(decisions.filter(d=>d.decision==="known").map(d=>d.id));
 const alerts=[],mlsOnly=[],quiet=[],suggestedEntries=[],gaps=new Map();
 for(const e of evidence.eligibleEvidence){
  const id="registration:"+e.key+":"+e.to,url=input.clubs.get(e.to).url;
  alerts.push({id,player:input.people.get(e.key).name,from:e.from,to:e.to,date:e.effective,reason:"Both squads and the transfer source agree ("+e.kind+"); needs your approval",source:url});
  suggestedEntries.push({id:"owner:"+e.effective+":"+e.key,key:e.key,from:e.from,to:e.to,kind:e.kind,effective:e.effective,source:url,feeEur:e.feeEur});
 }
 for(const r of evidence.review){
  const clubs=[r.from,r.to,...(r.possibleDestinations??[])];
  if(!clubs.some(watched)){mlsOnly.push(r);continue;}
  // One failed squad download would otherwise flag every player at that club.
  if(r.reason===outage||known.has(r.id)&&r.reason===missing&&!r.reportedMoves?.length){quiet.push(r);continue;}
  const moves=r.reportedMoves??[],dates=[...new Set(moves.map(m=>m.sourceDate))];
  const item={id:r.id,player:r.player,from:r.from,to:r.to??r.reportedDestination??null,date:dates.length===1?dates[0]:null,reason:r.reason,source:r.source};
  if(r.reason===missing){if(!gaps.has(r.from))gaps.set(r.from,[]);gaps.get(r.from).push(item);}
  else alerts.push(item);
 }
 for(const [club,items] of gaps)if(items.length<=GAP)alerts.push(...items);
  else alerts.push({id:"squad:"+club,player:items.length+" players",from:club,to:null,date:null,reason:"Many players missing from this squad at once; probably a source gap",source:input.clubs.get(club).url});
 for(const u of evidence.unknown)if(watched(u.club))
  alerts.push({id:"arrival:"+u.espnId+":"+u.club,player:u.name??"Unnamed",from:null,to:u.club,date:null,reason:"Listed since 1 January but not in the game; needs identity, rating and transfer details",source:u.source});
 alerts.sort((a,b)=>a.id.localeCompare(b.id));
 return {alerts,report:{...evidence,mode:"watch",alerts,suggestedEntries,mlsOnly,quiet}};
}
