// Inactive, append-only evidence ledger. A separate owner-approved release must
// pin a new profile; neither this module nor its JSON is a browser asset.
import {read,loadLiveSquadInputs} from "../../live-squad-rosters.mjs";
export async function draftProjectionInputs(){
 const api=await loadLiveSquadInputs(),candidate=JSON.parse(await read("data/market-candidates/expansion-a5-candidate.json"));
 if(candidate.releaseApproved||candidate.liveSquads||candidate.selectable)throw Error("Expected inactive draft");
 return {model:api.liveSquadModel,profile:candidate.version,primary:api.p2OpeningData,
  external:{...api.p2ExternalData,clubs:{...api.p2ExternalData.clubs,...candidate.externalPatch.clubs}},
  cohorts:candidate.additionalMarketClubs,canonical:api.worldCanonicalClub};
}
export function emptyLedger(profile){return {schema:1,profile,active:false,events:[]};}
export async function initialDraftLedger(profile){
 const ledger=JSON.parse(await read("data/market-candidates/expansion-a5-january-ledger.json"));
 if(ledger?.schema!==1||ledger.profile!==profile||ledger.active!==false||!Array.isArray(ledger.events)||ledger.events.length)throw Error("Expected empty inactive seed");
 return ledger;
}
function checkDraft({context,ledger,primaryEvents,now}){
 if(ledger?.schema!==1||ledger.profile!==context.profile||ledger.active!==false||!Array.isArray(ledger.events)||
  !Array.isArray(primaryEvents)||!context.model.date(now)||ledger.events.some(e=>!e||typeof e!=="object"||e.effective>now))throw Error("Invalid inactive ledger or review date");
}
export function projectDraft(args){
 const {context,ledger,primaryEvents,now}=args;checkDraft(args);
 return context.model.projectExpansion({...context,primaryEvents,events:ledger.events,through:now});
}
// The preflight never removes a conflicting event to obtain a projection.
// Exact IDs come from the existing projector's diagnostics. If no single
// event is implicated, return a profile-level blocker instead of guessing.
export function inspectDraftProjection(args){
 checkDraft(args);
 try{return {projection:projectDraft(args),ledgerHolds:[]};}
 catch(error){
  const {ledger,primaryEvents,now}=args;
  const events=[...primaryEvents,...ledger.events].filter(e=>e.effective<=now);
  const reason=String(error.message??"Expansion projection failed");
  const identified=events.filter(e=>typeof e.id==="string"&&reason.endsWith(" "+e.id));
  const keys=new Set(identified.map(e=>e.key));
  const evidence=identified.length===1?identified[0]:null;
  const relatedEvents=evidence?events.filter(e=>e.key===evidence.key):keys.size===1?events.filter(e=>keys.has(e.key)):identified;
  return {projection:null,ledgerHolds:[{blocking:true,reason,evidence,relatedEvents}]};
 }
}
export function appendEvidence({context,ledger,primaryEvents,report,now}){
 if(report.profile!==context.profile||report.active!==false||report.date!==now||!Array.isArray(report.eligibleEvidence))throw Error("Wrong evidence profile/date");
 let next=ledger,projection=projectDraft({context,ledger,primaryEvents,now});
 const staged=[],duplicate=[],held=[];
 for(const evidence of report.eligibleEvidence){
  const event={...evidence,expansionProfile:context.profile};
  event.id=context.model.expansionEventId(event);
  const prior=next.events.find(e=>e.id===event.id);
  if(prior){
   if(prior.kind===event.kind&&prior.feeEur===event.feeEur&&prior.sourceDate===event.sourceDate&&prior.espnId===event.espnId&&prior.sourcePlayerId===event.sourcePlayerId)duplicate.push(event.id);
   else held.push({evidence,reason:"Conflicts with immutable expansion event",relatedEvents:[prior]});
   continue;
  }
  const proposed={...next,events:[...next.events,event]};
  try{
   if(event.effective>now||event.sourceDate>now)throw Error("Future evidence");
   const p=projectDraft({context,ledger:proposed,primaryEvents,now});
   if(!p.events.some(e=>e.id===event.id)){duplicate.push(event.id);continue;}
   next=proposed;projection=p;staged.push(event.id);
  }catch(error){held.push({evidence,reason:error.message,relatedEvents:[...primaryEvents,...next.events].filter(e=>e.key===evidence.key&&e.effective<=now)});}
 }
 return {ledger:next,staged,duplicate,held,projection};
}
