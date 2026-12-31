// Cache-only adapter after the existing primary transfer request stage.
// No workflow changes, watcher messages, public writes or live provider access.
import {open,readFile,writeFile,rename,rm,realpath,stat} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {join,relative,isAbsolute,sep} from "node:path";
import {randomUUID} from "node:crypto";
import {draftProjectionInputs,initialDraftLedger,inspectDraftProjection,appendEvidence} from "./january-transfer-ledger.mjs";
import {collectMonitor} from "./monitor-january-rosters.mjs";
import {verifyExpansionEvidence} from "./january-transfer-evidence.mjs";
import {updateReviewQueue} from "./january-review-queue.mjs";

export async function validateRehearsalCache(cache){
 if(!cache||cache==="-")throw Error("Expansion rehearsal requires an explicit offline cache");
 const root=await realpath(fileURLToPath(new URL("../..",import.meta.url))),path=await realpath(cache),within=relative(root,path);
 if(within===""||!isAbsolute(within)&&within!==".."&&!within.startsWith(".."+sep))throw Error("Expansion rehearsal cache must be outside the repository and Pages source");
 if(!(await stat(path)).isDirectory())throw Error("Expansion rehearsal cache must be a directory");
 return path;
}
export async function rehearseJanuaryReview({cache,primaryEvents,now,slot,session,typedRows,loadRoster}){
 if(session.summary().mode!=="cache"||typeof loadRoster!=="function")throw Error("Expansion review is offline-only");
 const dir=await validateRehearsalCache(cache),lockPath=join(dir,".expansion-review.lock");
 let lock;
 try{lock=await open(lockPath,"wx");}catch(e){if(e.code==="EEXIST")throw Error("Expansion cache is locked by another rehearsal; use a separate cache or check stale lock");throw e;}
 try{
  const readOptional=async(name,fallback)=>{try{return JSON.parse(await readFile(join(dir,name),"utf8"));}catch(e){if(e.code==="ENOENT")return fallback;throw e;}};
  const atomic=async(name,data)=>{
   const destination=join(dir,name),tmp=destination+"."+randomUUID()+".tmp";
   try{await writeFile(tmp,JSON.stringify(data,null,2)+"\n",{flag:"wx"});await rename(tmp,destination);}
   finally{await rm(tmp,{force:true});}
  };
  const context=await draftProjectionInputs(),profile=context.profile;
  const ledger=await readOptional("expansion-ledger.json",await initialDraftLedger(profile));
  const previous=await readOptional("expansion-roster-report.json",null);
  const previousQueue=await readOptional("expansion-review-queue.json",null);
  // Primary may have confirmed a conflicting event since the last scan.
  // Freeze the expansion projection before any expansion roster/API lookups.
  const preflight=inspectDraftProjection({context,ledger,primaryEvents,now});
  const emitReview=async(review)=>{
   // Queue last: a crash before the final state commit permits replay of the
   // same notification ID rather than losing it. No log-prefix emission.
   await atomic("expansion-notification-preview.json",review.preview);
   await atomic("expansion-review-queue.json",review.queue);
  };
  if(!preflight.projection){
   const people=new Map([...Object.values(context.primary.clubs).flatMap(rows=>rows.map(r=>[r[0],{name:r[1]}])),
    ...Object.values(context.external.clubs).flatMap(rows=>rows.map(r=>[r.key,{name:r.name}]))]);
   const report={schema:1,profile,active:false,mode:"rehearsal",deliver:false,date:now,blocked:true,clubCount:208,checkedRosters:0,failedClubs:[],
    plannedExpansionClubIds:[],eligibleEvidence:[],review:[],unknown:[],staged:[],duplicate:[],ledgerHolds:preflight.ledgerHolds,stopped:"Expansion projection blocked; independent review required"};
   const review=updateReviewQueue({previous:previousQueue,report,ledgerHolds:preflight.ledgerHolds,people});
   await atomic("expansion-evidence-report.json",report);
   await emitReview(review);
   // Both ledger and the last valid roster report remain byte-for-byte intact.
   return {blocked:true,staged:0,ledgerHolds:preflight.ledgerHolds.length,held:review.queue.items.filter(i=>i.status==="held").length,previews:review.preview.alerts.length};
  }
  const {input,rosters,report:rosterReport}=await collectMonitor({now,cache:dir,previous,rehearsal:{context,ledger,primaryEvents},loadRoster});
  const evidence=await verifyExpansionEvidence({input,rosters,session,typedRows,now,slot,previous});
  const result=appendEvidence({context,ledger,primaryEvents,report:evidence,now});
  const report={...evidence,mode:"rehearsal",deliver:false,blocked:false,staged:result.staged,duplicate:result.duplicate,ledgerHolds:result.held};
  const review=updateReviewQueue({previous:previousQueue,report,ledgerHolds:result.held,projection:result.projection,people:input.people,clubs:input.clubs});
  await atomic("expansion-ledger.json",result.ledger);
  await atomic("expansion-roster-report.json",rosterReport);
  await atomic("expansion-evidence-report.json",report);
  await emitReview(review);
  return {blocked:false,staged:result.staged.length,ledgerHolds:result.held.length,held:review.queue.items.filter(i=>i.status==="held").length,previews:review.preview.alerts.length};
 }finally{
  await lock.close();
  await rm(lockPath,{force:true});
 }
}
