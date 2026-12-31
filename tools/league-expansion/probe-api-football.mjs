// Read-only A5 source test. Prints public transfer facts to the Actions log;
// writes nothing, never prints the key, and stays far below 100 requests.
const key=process.env.API_FOOTBALL_KEY;
if(!key){console.log("PROBE no key available to this workflow");process.exit(1);}
const base="https://v3.football.api-sports.io";let used=0;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function get(path){
 if(used>=16)throw Error("Probe request cap reached");
 if(used++)await wait(7000); // free plans also have a per-minute limit
 const r=await fetch(base+path,{headers:{"x-apisports-key":key},signal:AbortSignal.timeout(30000)});
 const left=r.headers.get("x-ratelimit-requests-remaining");
 let d={};try{d=await r.json();}catch{}
 return {status:r.status,left,errors:d.errors,results:d.results,response:d.response};
}
const print=(label,x)=>console.log("PROBE "+label+" "+JSON.stringify(x));
const s=await get("/status");
print("status",{http:s.status,errors:s.errors,plan:s.response?.subscription?.plan,active:s.response?.subscription?.active,requests:s.response?.requests});
if(s.status!==200||s.errors&&Object.keys(s.errors).length)process.exit(1);
// Is the current season readable at all on this plan?
for(const [name,id] of [["premier-league",39],["liga-portugal",94]]){
 const t=await get("/teams?league="+id+"&season=2026");
 print("teams-2026 "+name,{http:t.status,errors:t.errors,results:t.results,teams:(t.response??[]).map(x=>[x.team.id,x.team.name])});
}
// Transfers take a team, not a season. Names are printed so IDs are checked.
for(const id of [50,49,228,194,9568,529]){
 const t=await get("/transfers?team="+id),rows=[];
 for(const p of t.response??[])for(const m of p.transfers??[])if(m.date>="2026-06-01")
  rows.push([m.date,p.player?.name,m.teams?.out?.name,m.teams?.in?.name,m.type]);
 const dates=(t.response??[]).flatMap(p=>(p.transfers??[]).map(m=>m.date)).filter(d=>/^\d{4}-/.test(d)).sort();
 const names={};for(const p of t.response??[])for(const m of p.transfers??[])for(const c of [m.teams?.in,m.teams?.out])if(c?.id===id)names[c.name]=1;
 print("transfers "+id,{http:t.status,errors:t.errors,players:t.results,club:Object.keys(names),latest:dates.slice(-3),updated:(t.response??[]).map(p=>p.update).filter(Boolean).sort().at(-1),since:rows.length,left:t.left});
 for(const r of rows.sort())console.log("ROW "+id+" "+JSON.stringify(r));
}
console.log("PROBE requests used "+used);
