// Server-only shared API-Football request broker. No account response, key,
// raw payload or private quota status is persisted. One serialized runner owns
// both primary and expansion work; branch rehearsals use the cache adapter.
import {movesFrom} from "./transfer-source.mjs";
export const PRIMARY_PER_RUN=22,EXPANSION_PER_RUN=2,DAILY_ALLOWANCE=100,DAILY_RESERVE=4;
const firstDate="2026-12-30";
const schedules=[11,371,731,1091]; // 00:11, 06:11, 12:11, 18:11 UTC
const int=n=>Number.isSafeInteger(n)&&n>=0;
const idValid=n=>Number.isSafeInteger(n)&&n>0;
const isoDay=d=>d.toISOString().slice(0,10);
export function scheduledPrimaryReserve(at){
 const minutes=at.getUTCHours()*60+at.getUTCMinutes();
 return schedules.filter(m=>m>minutes).length*PRIMARY_PER_RUN;
}
// No live branch, local, probe, rerun-as-new-schedule or second workflow may
// consume the shared key. This is the existing serialized default-branch job
// only, after owner-approved release; fixtures are independent of this gate.
export function sharedSourceRunMode(env=process.env){
 if(env.GITHUB_ACTIONS!=="true"||env.GITHUB_REF!=="refs/heads/main"||
  env.GITHUB_WORKFLOW_REF!=="markfmyerss/save-your-season/.github/workflows/refresh-live-squads.yml@refs/heads/main"||
  env.LIVE_SQUAD_DATE)return null;
 if(env.GITHUB_EVENT_NAME==="schedule"&&env.GITHUB_RUN_ATTEMPT==="1")return "scheduled";
 if(["schedule","workflow_dispatch"].includes(env.GITHUB_EVENT_NAME))return "manual";
 return null;
}
// The existing 14 changed destinations + eight rotating primary clubs.
export function primaryTransferQuery({rosterMoves,primaryClubs,idOf,slot}){
 const turn=(list,n)=>list.length<=n?list:Array.from({length:n},(_,i)=>list[(slot*n+i)%list.length]);
 const flagged=[...new Set(rosterMoves.map(m=>m.to))].filter(c=>primaryClubs.has(c)&&idOf.has(c)).sort();
 const sweep=[...primaryClubs].filter(c=>idOf.has(c)).sort();
 return [...new Set([...turn(flagged,14),...turn(sweep,8)])];
}

const headerInt=(headers,name)=>{
 const s=headers?.get(name);
 return typeof s==="string"&&/^\d+$/.test(s)&&int(Number(s))?Number(s):null;
};
function dailyHeaders(headers){
 const limit=headerInt(headers,"x-ratelimit-requests-limit"),remaining=headerInt(headers,"x-ratelimit-requests-remaining");
 if(limit===null||remaining===null||remaining>limit)return null;
 return {limit,used:limit-remaining};
}
function cleanEnvelope(d){
 return d&&typeof d==="object"&&d.errors!=null&&typeof d.errors==="object"&&Object.keys(d.errors).length===0;
}
// Provider docs: /status is quota-exempt; it contains private account fields.
// Extract only usage in memory; never log the response, URL/token or error body.
export function apiFootballTransport({key,fetcher=fetch}){
 if(!key)throw Error("Missing transfer source credential");
 const get=async path=>{
  const r=await fetcher("https://v3.football.api-sports.io/"+path,{headers:{"x-apisports-key":key},signal:AbortSignal.timeout(45000),redirect:"error"});
  if(!r.ok)throw Error("Transfer source refused HTTP "+r.status);
  const body=await r.json();
  if(!cleanEnvelope(body))throw Error("Transfer source refused response");
  return {body,headers:r.headers};
 };
 return {
  async status(){
   const {body,headers}=await get("status"),q=body.response?.requests;
   if(body.response?.subscription?.active!==true||!int(q?.current)||!int(q?.limit_day)||!q.limit_day||q.current>q.limit_day)throw Error("Transfer quota status unavailable");
   const daily=dailyHeaders(headers);
   if(!daily||daily.limit!==q.limit_day)throw Error("Transfer quota headers unavailable or inconsistent");
   return {limit:q.limit_day,used:Math.max(q.current,daily.used),minute:headerInt(headers,"x-ratelimit-remaining")};
  },
  async club(id){
   if(!idValid(id))throw Error("Invalid club ID");
   const {body,headers}=await get("transfers?team="+id),daily=dailyHeaders(headers);
   if(!daily||!Array.isArray(body.response))throw Error("Transfer quota or response unavailable");
   return {...daily,minute:headerInt(headers,"x-ratelimit-remaining"),moves:movesFrom(body.response,firstDate)};
  }
 };
}
const safeQuota=q=>q&&int(q.limit)&&q.limit>0&&int(q.used)&&q.used<=q.limit&&int(q.minute);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

// A single instance is passed through both stages. Initial provider status
// accounts for other runs and failed attempts; local debits prevent stale
// headers from increasing available capacity. No automatic retries or refunds.
export function createTransferRequestSession({mode,transport,clock=()=>new Date(),sleep=wait}){
 if(!["scheduled","manual"].includes(mode)||!transport)throw Error("Invalid transfer request session");
 const fetched=new Map(),attempted=new Set();
 const day=isoDay(clock()),reserve=scheduledPrimaryReserve(clock());
 let used=null,limit=null,minute=null,lastStart=null,stopped=null,primaryDone=false,expansionDone=false,busy=false,primaryAttempts=0,expansionAttempts=0;
 const stop=reason=>{stopped??=reason;};
 const pace=async()=>{
  if(lastStart!==null){const remaining=6500-(clock().getTime()-lastStart);if(remaining>0)await sleep(remaining);}
  if(isoDay(clock())!==day){stop("UTC quota day changed; wait for next coordinated run");return false;}
  lastStart=clock().getTime();
  return true;
 };
 const bootstrap=async()=>{
  if(used!==null||stopped)return;
  try{
   if(!await pace())return;
   const q=await transport.status();
   if(isoDay(clock())!==day){stop("UTC quota day changed; wait for next coordinated run");return;}
   if(!safeQuota(q))throw Error("Invalid quota");
   ({used,limit,minute}=q);
  }catch{stop("Transfer quota status unavailable or refused");}
 };
 const capacity=()=>used===null?null:Math.max(0,Math.min(limit,DAILY_ALLOWANCE)-DAILY_RESERVE-reserve-used);
 const get=async(id,kind)=>{
  if(fetched.has(id)||attempted.has(id)||stopped)return;
  await bootstrap();
  if(stopped)return;
  if(capacity()===0||minute===0){stop(minute===0?"Transfer minute allowance exhausted":"Transfer daily allowance reserved or exhausted");return;}
  if(!await pace())return;
  attempted.add(id);used++;minute--;
  if(kind==="primary")primaryAttempts++;else expansionAttempts++;
  try{
   const q=await transport.club(id);
   if(isoDay(clock())!==day){stop("UTC quota day changed; wait for next coordinated run");return;}
   if(!safeQuota(q)||q.limit!==limit||!Array.isArray(q.moves))throw Error("Unreliable response");
   used=Math.max(used,q.used);
   minute=q.minute;
   fetched.set(id,q.moves);
  }catch{stop("Transfer source refused or unavailable; no retry this run");}
 };
 const run=async(ids,kind)=>{
  if(busy||kind==="primary"&&primaryDone||kind==="expansion"&&(!primaryDone||expansionDone))throw Error("Uncoordinated transfer request stage");
  if(!Array.isArray(ids)||ids.some(id=>!idValid(id)))throw Error("Invalid transfer query");
  busy=true;
  try{
   const cap=kind==="primary"?PRIMARY_PER_RUN:mode==="scheduled"?EXPANSION_PER_RUN:0;
   for(const id of new Set(ids)){
    if(stopped||(kind==="primary"?primaryAttempts:expansionAttempts)>=cap)break;
    await get(id,kind);
   }
  }finally{
   busy=false;
   if(kind==="primary")primaryDone=true;else expansionDone=true;
  }
  return new Map(fetched);
 };
 return {runPrimary:ids=>run(ids,"primary"),runExpansion:ids=>run(ids,"expansion"),
  replies:()=>new Map(fetched),attempted:()=>new Set(attempted),
  summary:()=>({primaryAttempts,expansionAttempts,requests:primaryAttempts+expansionAttempts,clubsRead:fetched.size,remainingForRun:capacity(),stopped,mode})};
}

// Existing fixture caches can be sparse. No live call or status in cache mode,
// missing/invalid fixture is unavailable rather than an empty confirmed feed.
export function createCachedTransferSession(load){
 const fetched=new Map(),attempted=new Set();let primaryDone=false,expansionDone=false,busy=false;
 const run=async(ids,kind)=>{
  if(busy||kind==="primary"&&primaryDone||kind==="expansion"&&(!primaryDone||expansionDone))throw Error("Uncoordinated cached transfer stage");
  if(!Array.isArray(ids)||ids.some(id=>!idValid(id)))throw Error("Invalid transfer query");
  busy=true;
  try{
   const cap=kind==="primary"?PRIMARY_PER_RUN:EXPANSION_PER_RUN;
   const wanted=[...new Set(ids)].filter(id=>!attempted.has(id)).slice(0,cap);
   for(const id of wanted){
    attempted.add(id);
    try{const d=await load(id);if(Array.isArray(d?.response)&&(d.errors==null||typeof d.errors==="object"&&Object.keys(d.errors).length===0))fetched.set(id,movesFrom(d.response,firstDate));}catch{/* missing cached fixture */}
   }
  }finally{busy=false;if(kind==="primary")primaryDone=true;else expansionDone=true;}
  return new Map(fetched);
 };
 return {runPrimary:ids=>run(ids,"primary"),runExpansion:ids=>run(ids,"expansion"),replies:()=>new Map(fetched),attempted:()=>new Set(attempted),
  summary:()=>({primaryAttempts:0,expansionAttempts:0,requests:0,clubsRead:fetched.size,remainingForRun:null,stopped:null,mode:"cache"})};
}
