// Read-only A5 source test. Prints public facts to the Actions log; writes
// nothing and never prints the key. The request list is in the JSON beside it.
import {readFile} from "node:fs/promises";
const key=process.env.API_FOOTBALL_KEY;
if(!key){console.log("PROBE no key available to this workflow");process.exit(1);}
const plan=JSON.parse(await readFile(new URL("probe-api-football.json",import.meta.url),"utf8"));
const base="https://v3.football.api-sports.io";let used=0;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(path){
 if(used>=40)throw Error("Probe request cap reached");
 if(used++)await wait(6500);
 const r=await fetch(base+path,{headers:{"x-apisports-key":key},signal:AbortSignal.timeout(30000)});
 let d={};try{d=await r.json();}catch{}
 return {status:r.status,left:r.headers.get("x-ratelimit-requests-remaining"),errors:d.errors,response:d.response??[]};
}
const bad=e=>e&&Object.keys(e).length>0;
for(const path of plan.teams??[]){
 const t=await get("/teams?"+path);
 console.log("TEAMS "+JSON.stringify([path,t.status,bad(t.errors)?t.errors:null,t.left,t.response.map(x=>[x.team.id,x.team.name,x.team.country])]));
}
for(const id of plan.transfers??[]){
 const t=await get("/transfers?team="+id);
 const rows=t.response.flatMap(p=>(p.transfers??[]).filter(m=>m.date>=plan.since).map(m=>[m.date,p.player?.id,p.player?.name,m.teams?.out?.id,m.teams?.out?.name,m.teams?.in?.id,m.teams?.in?.name,m.type,p.update?.slice(0,10)]));
 console.log("MOVES "+JSON.stringify([id,t.status,bad(t.errors)?t.errors:null,t.left,rows]));
}
console.log("PROBE requests used "+used);
