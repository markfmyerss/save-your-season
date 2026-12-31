// Temporary read-only A5.9 loan check. Prints public transfer facts only,
// never the key. Stops early to leave the daily allowance some headroom.
import {readFile} from "node:fs/promises";
const key=process.env.API_FOOTBALL_KEY;if(!key){console.log("LOANS no key");process.exit(1);}
const clubs=JSON.parse(await readFile(new URL("probe-loans.json",import.meta.url),"utf8"));let n=0;
for(const [club,id] of clubs){
 if(n>=31)break;if(n++)await new Promise(r=>setTimeout(r,6500));
 const r=await fetch("https://v3.football.api-sports.io/transfers?team="+id,{headers:{"x-apisports-key":key},signal:AbortSignal.timeout(30000)}),left=Number(r.headers.get("x-ratelimit-requests-remaining"));
 const d=await r.json(),bad=d.errors&&Object.keys(d.errors).length;
 const rows=(d.response??[]).flatMap(p=>(p.transfers??[]).filter(m=>m.date>="2025-06-01").map(m=>[m.date,p.player?.id,p.player?.name,m.teams?.out?.name,m.teams?.in?.id,m.teams?.in?.name,m.type]));
 console.log("LOANS "+JSON.stringify([club,id,r.status,bad?"error":null,left,rows]));
 if(bad||!r.ok||left<=2){console.log("LOANS stopped, remaining "+left);break;}
}
