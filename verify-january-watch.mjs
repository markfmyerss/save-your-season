// Portuguese and Dutch January watch, and owner-approved moves for those
// players. Invented moves only, through the real sync script in a temporary copy.
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {cpSync,lstatSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,rmSync,symlinkSync,unlinkSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {gzipSync} from "node:zlib";
import {loadLiveSquadInputs} from "./live-squad-rosters.mjs";
import {createCachedTransferSession} from "./transfer-request-budget.mjs";
import {monitorInputs} from "./tools/league-expansion/monitor-january-rosters.mjs";
import {watchJanuaryMoves} from "./tools/league-expansion/watch-january-moves.mjs";
const root=fileURLToPath(new URL(".",import.meta.url)),now="2027-01-10",api=await loadLiveSquadInputs();
const decisions=JSON.parse(readFileSync(join(root,"live-squad-review-decisions.json"),"utf8"));
const primaryEvents=JSON.parse(JSON.stringify(api.liveSquadData.events)).filter(e=>e.effective<=now);
const input=await monitorInputs(now,undefined,null,primaryEvents),{clubs,people}=input,old=new Set(Object.values(api.p2ExternalData.clubs).flat().map(e=>e.key));
const baseline=JSON.parse(readFileSync(join(root,"data/league-expansion/january-baseline.json"),"utf8"));
assert.equal(Object.keys(baseline.snapshot).length,36);

// Every rated player listed at his game club; Saidi as in real life, absent.
function world(){
 const rosters=new Map([...clubs.keys()].map(c=>[c,[]])),athlete=new Map(),sources=new Map();let id=9e7,source=1e6;
 for(const p of people.values())if(rosters.has(p.club)&&p.birth&&p.key!=="exp:tm:1073378"){
  const a={id:p.espnId??String(++id),fullName:p.name,dateOfBirth:p.birth+"T00:00Z"};rosters.get(p.club).push(a);athlete.set(p.key,a);}
 const list=(p,to)=>rosters.get(to).push(athlete.get(p.key)),drop=p=>rosters.set(p.club,rosters.get(p.club).filter(a=>a!==athlete.get(p.key)));
 const row=(p,to,type,date="2027-01-06")=>{const inn=clubs.has(to)?{id:clubs.get(to).providerId,name:to}:{id:999999,name:to},out={id:clubs.get(p.club).providerId,name:p.club},r={player:{id:++source,name:p.name},transfers:[{date,type,teams:{in:inn,out}}]};
  for(const c of [inn.id,out.id])sources.set(c,[...(sources.get(c)??[]),r]);};
 const move=(p,to,type,date)=>{drop(p);if(clubs.has(to))list(p,to);if(type)row(p,to,type,date);};
 const loadRoster=async c=>({team:{id:c.espnId},...(c.code==="usa.1"?{season:{year:2027,type:14628,name:"Sprint Season"}}:{}),athletes:rosters.get(c.club)});
 return {rosters,athlete,sources,list,drop,row,move,loadRoster};
}
const used=new Set(),pick=(club,f=()=>true)=>{const p=[...people.values()].find(p=>p.club===club&&!used.has(p.key)&&p.birth&&!p.loanRestricted&&!p.formerListing&&f(p));assert(p,club);used.add(p.key);return p;};
const scan=async(w,{events=primaryEvents,slot=0}={})=>{
 const session=createCachedTransferSession(async id=>({response:w.sources.get(id)??[]}));await session.runPrimary([]);
 return watchJanuaryMoves({primaryEvents:events,now,slot,session,typedRows:[],loadRoster:w.loadRoster,decisions});};
const quietErrors=async f=>{const e=console.error;console.error=()=>{};try{return await f();}finally{console.error=e;}};
const fresh=p=>!old.has(p.key);
{
 const w=world(),r=await scan(w);assert.deepEqual(r.alerts,[],"unchanged squads raise nothing");
 assert.equal(r.report.quiet[0].key,"exp:tm:1073378","known loan stays quiet");
}
{
 // Two MLS changes must not use up the two lookups; each kind reaches the owner.
 const w=world(),a=pick("LAFC"),b=pick("Columbus Crew"),p=pick("PSV Eindhoven",fresh),loan=pick("FC Porto",fresh);
 w.move(a,"Seattle Sounders FC","Transfer");w.move(b,"Austin FC","Transfer");w.move(p,"Benfica","Free");w.move(loan,"Everton","Loan");
 const r=await scan(w),at=k=>r.alerts.find(x=>x.id.startsWith("registration:"+k+":"));
 assert.match(at(p.key).reason,/agree \(free\); needs your approval/);assert.match(at(loan.key).reason,/Loan or loan return/);
 assert.equal(at(a.key),undefined);assert.equal(r.report.mlsOnly.length,2,"MLS stays in the report");
 assert.equal(r.report.suggestedEntries.length,1);assert.deepEqual((await scan(w)).alerts,r.alerts,"repeat runs are identical");
 // Once approved, the same squads raise nothing for him.
 const approved=[...primaryEvents,r.report.suggestedEntries[0]].sort((x,y)=>x.effective.localeCompare(y.effective)||x.id.localeCompare(y.id));
 assert(!(await scan(w,{events:approved})).alerts.some(x=>x.id.includes(p.key)),"approved move is settled");
}
{
 // Namesakes: ESPN lists them at Gil Vicente, with or without the real club.
 const w=world(),bamba=people.get("fclorient:mohamedbamba"),kaba=people.get("uslecce:mohamedkaba");
 w.list(bamba,"Gil Vicente");w.list(kaba,"Gil Vicente");assert.deepEqual((await scan(w)).alerts,[]);
 w.drop(bamba);w.row(bamba,"Gil Vicente","Transfer");const r=await scan(w);
 assert.deepEqual(r.alerts,[]);assert.deepEqual(r.report.suggestedEntries,[]);
}
{
 // A departure, an unknown arrival, a failed download and a half-empty squad.
 const w=world(),gone=pick("Braga",fresh);w.move(gone,"Example FC","Transfer");
 w.rosters.get("Gil Vicente").push({id:"99999999",fullName:"Invented Person",dateOfBirth:"2003-03-03T00:00Z"});
 const r=await scan(w);assert.equal(r.alerts.length,2);
 assert.equal(r.alerts.find(x=>x.from==="Braga").to,"Example FC");assert.equal(r.alerts.find(x=>x.to==="Gil Vicente").id,"arrival:99999999:Gil Vicente");
 const out=world();out.rosters.set("FC Porto",[]);const o=await quietErrors(()=>scan(out));
 assert.deepEqual(o.alerts,[],"one failed squad is not a mass departure");assert.deepEqual(o.report.failedClubs,["FC Porto"]);
 const half=world();half.rosters.set("FC Porto",half.rosters.get("FC Porto").slice(0,11));const h=await scan(half);
 assert.deepEqual(h.alerts.map(x=>x.id),["squad:FC Porto"],"a source gap is one item");
}
{
 // A known loan speaks up again when something changes.
 const w=world(),saidi=people.get("exp:tm:1073378");w.row(saidi,"Example FC","Transfer");
 w.rosters.get("Gil Vicente").push({id:"88888888",fullName:saidi.name,dateOfBirth:saidi.birth+"T00:00Z"});
 assert(JSON.stringify((await scan(w)).alerts).includes(saidi.name));
}

// The real script, end to end.
const dir=mkdtempSync(join(tmpdir(),"sys-watch-")),cache=join(dir,"cache"),copy=join(dir,"copy");mkdirSync(cache);mkdirSync(copy);
try{
 for(const n of readdirSync(root))if(n!==".git"&&!/^(live-squad|expansion-squad)-review\.json$/.test(n))symlinkSync(join(root,n),join(copy,n));
 // Node resolves links to the real path, so files that read or write here are copies.
 for(const n of ["refresh-live-squads.mjs","live-squad-rosters.mjs","transfer-source.mjs","transfer-request-budget.mjs","live-squad-data.js","live-squad-reviewed.json","verify-live-squads.cjs","verify-career-runtime.cjs","tools"]){
  const at=join(copy,n);if(lstatSync(at).isSymbolicLink())unlinkSync(at);cpSync(join(root,n),at,{recursive:true});}
 const w=world(),p=pick("Ajax Amsterdam",fresh),ledger=join(copy,"live-squad-data.js"),before=readFileSync(ledger,"utf8"),reviewed=join(copy,"live-squad-reviewed.json"),base=JSON.parse(readFileSync(reviewed,"utf8"));
 w.move(p,"Everton","Transfer");
 for(const c of clubs.values())writeFileSync(join(cache,"roster-"+c.espnId+".json"),JSON.stringify(await w.loadRoster(c)));
 for(const c of clubs.values())writeFileSync(join(cache,"api-"+c.providerId+".json"),JSON.stringify({errors:[],response:w.sources.get(c.providerId)??[]}));
 writeFileSync(join(cache,"transfers.csv.gz"),gzipSync("player_id,transfer_date,from_club_name,to_club_name,transfer_fee,player_name\n"+"1,2020-01-01,A,B,0,Old Row\n".repeat(10001)));
 writeFileSync(join(cache,"pl-transfers.csv"),"tm_id,from_club,to_club,fee_type,fee_eur,transfer_id\n"+"1,A,B,free,0,1\n".repeat(101));
 const node=(args,env={})=>new Promise(done=>execFile(process.execPath,args,{cwd:copy,env:{...process.env,API_FOOTBALL_KEY:"",EXPANSION_WATCH:"",LIVE_SQUAD_DATE:now,...env},maxBuffer:1e8},(e,out,err)=>done({code:e?e.code:0,out,err})));
 const sync=env=>node(["refresh-live-squads.mjs",cache],env),lines=r=>r.out.split("\n").filter(l=>l.startsWith("LIVE_SQUAD_REVIEW ")).map(l=>JSON.parse(l.slice(18)));
 let r=await sync();assert.equal(r.code,0,r.err);assert(!lines(r).some(x=>x.id.includes(p.key)),"switched off without the setting");
 r=await sync({EXPANSION_WATCH:"on"});assert.equal(r.code,0,r.err);
 assert.match(lines(r).find(x=>x.id.includes(p.key)).reason,/agree \(permanent\); needs your approval/);
 assert.equal(readFileSync(ledger,"utf8"),before,"watching never changes the ledger");
 const entry=JSON.parse(readFileSync(join(copy,"expansion-squad-review.json"),"utf8")).suggestedEntries[0];assert.equal(entry.key,p.key);
 // Broken watch input: the original leagues still finish.
 const base36=join(copy,"tools/league-expansion/watch-january-moves.mjs"),good=readFileSync(base36,"utf8");
 writeFileSync(base36,"export async function watchJanuaryMoves(){throw Error('invented fault');}");
 r=await sync({EXPANSION_WATCH:"on"});assert.equal(r.code,0,r.err);assert.match(r.out,/::warning::.*invented fault/);assert.match(r.out,/Covered 142 clubs/);writeFileSync(base36,good);
 // The owner approves it: it publishes, and the workflow's own check accepts it.
 writeFileSync(reviewed,JSON.stringify([...base,entry]));
 r=await sync({EXPANSION_WATCH:"on"});assert.equal(r.code,0,r.err);assert(readFileSync(ledger,"utf8").includes(entry.id));assert(!lines(r).some(x=>x.id.includes(p.key)));
 const published=readFileSync(ledger,"utf8");r=await sync({EXPANSION_WATCH:"on"});assert.equal(r.code,0);assert.equal(readFileSync(ledger,"utf8"),published,"no duplicate event");
 r=await node(["verify-live-squads.cjs"],{LIVE_SQUAD_DATE:""});assert.equal(r.code,0,r.err);
 // An invalid approval still stops the run loudly.
 writeFileSync(ledger,before);writeFileSync(reviewed,JSON.stringify([...base,{...entry,from:"Benfica"}]));
 r=await sync();assert.notEqual(r.code,0);assert.match(r.err,/stale origin/);
}finally{rmSync(dir,{recursive:true,force:true});}
console.log("PASS January watch: Portuguese and Dutch moves reach the owner and never the ledger; MLS, namesakes, known loans, outages and repeats stay quiet; an approved move publishes once; invalid approvals and faults are handled.");
