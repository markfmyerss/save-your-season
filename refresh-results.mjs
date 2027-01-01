// Refreshes every league's real results in one go. GitHub starts each schedule
// only about three times a day, so every scheduled refresh runs this as well.
// One failing source keeps its last good files and never holds back the others.
//   node refresh-results.mjs
import {execFile} from "node:child_process";
import {appendFile,readFile,rm,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {runInNewContext} from "node:vm";

const leagues=(file,name)=>({file,read:text=>Object.entries(runInNewContext(text+"\n;"+name)).map(([id,d])=>[id,d.realResults,d.fixtures])});
// `needs`: uses that step's fresh file, so it is skipped when that step failed.
export const sources=[
  {id:"premier-league",run:["refresh-league-start.mjs"],files:["league-data.js"],
    results:{file:"league-data.js",read:text=>{const d=runInNewContext(text+"\n;({r:realLeagueResults,f:leagueFixtures})");return [["premier-league",d.r,d.f]];}}},
  {id:"premier-league player stats",needs:"premier-league",run:["refresh-player-stats.mjs"],files:["player-stats-data.json"],count:d=>Object.keys(d.matches).length},
  {id:"la-liga",run:["refresh-la-liga.mjs"],files:["la-liga-data.js"],
    results:{file:"la-liga-data.js",read:text=>{const d=runInNewContext(text+"\n;laLigaData");return [["la-liga",d.realResults,d.fixtures]];}}},
  {id:"la-liga match details",needs:"la-liga",run:["refresh-la-liga-match-details.mjs","refresh-la-liga-career.mjs"],files:["la-liga-match-details.json","la-liga-career-data.js"],count:d=>Object.keys(d.matches).length},
  {id:"bundesliga, serie-a, ligue-1",run:["refresh-continental-leagues.mjs"],files:["continental-league-data.js"],results:leagues("continental-league-data.js","continentalLeagueData")},
  {id:"championship, segunda-division",run:["refresh-second-tier-start.mjs"],files:["second-tier-data.js"],results:leagues("second-tier-data.js","secondTierLeagueData")},
  {id:"liga-portugal, eredivisie",run:["refresh-background-leagues.mjs"],files:["background-league-data.js"],results:leagues("background-league-data.js","backgroundLeagueData")},
  {id:"mls",run:["refresh-mls.mjs"],files:["mls-data.js"]},
  {id:"taca-de-portugal, knvb-cup",run:["refresh-pinned-cups.mjs"],files:["pinned-cup-data.js"]},
];
// The source is busy or briefly away, as opposed to sending something wrong.
export const temporary=text=>/HTTP (429|5\d\d)|returned (429|5\d\d)|TimeoutError|aborted due to timeout|fetch failed|ECONNRESET|ETIMEDOUT|EAI_AGAIN/.test(text);
const execute=(script,cwd)=>new Promise(done=>execFile(process.execPath,[script],{cwd,timeout:120000,maxBuffer:5e7},(error,out,err)=>
  done({ok:!error,text:out+err+(error?.killed?"\nTimeoutError":"")})));
const pair=r=>r[1]+"\u0000"+r[2];

export async function refreshResults({root,list=sources,run=execute,wait=ms=>new Promise(r=>setTimeout(r,ms)),now=new Date(),delays=[20000,45000],log=console.log}){
  const outcome=[],failed=new Set(),table=[];
  const load=file=>readFile(join(root,file),"utf8").catch(e=>{if(e.code==="ENOENT")return null;throw e;});
  for(const s of list){
    if(s.needs&&failed.has(s.needs)){failed.add(s.id);outcome.push({id:s.id,status:"skipped",reason:s.needs+" was not refreshed"});continue;}
    const before=new Map();for(const f of s.files)before.set(f,await load(f));
    let error=null,tries=0;
    for(;;){
      error=null;tries++;
      for(const script of s.run){const r=await run(script,root);if(!r.ok){error=r.text;break;}}
      if(!error)try{
        for(const f of s.files)if(before.get(f)!==null&&await load(f)===null)throw Error(f+" is missing");
        // A confirmed result may be corrected, never lost.
        if(s.results&&before.get(s.results.file)!==null){
          const fresh=new Map(s.results.read(await load(s.results.file)).map(([id,r])=>[id,new Set(r.map(pair))]));
          for(const [id,old] of s.results.read(before.get(s.results.file)))for(const r of old)if(!fresh.get(id)?.has(pair(r)))throw Error("Confirmed result lost: "+id+" "+r.slice(0,3).join(" "));
        }
        if(s.count){const text=await load(s.files[0]),old=before.get(s.files[0]);if(old!==null&&s.count(JSON.parse(text))<s.count(JSON.parse(old)))throw Error("Match records lost: "+s.files[0]);}
      }catch(e){error="Error: "+e.message;}
      if(!error)break;
      for(const [f,text] of before)if(text===null)await rm(join(root,f),{force:true});else await writeFile(join(root,f),text);
      if(!temporary(error)||tries>delays.length)break;
      log(s.id+": source busy, trying again");await wait(delays[tries-1]);
    }
    const reason=error&&(error.match(/(?:\w*Error): [^\n]*/g)?.at(-1)??error.trim().split("\n").at(-1)).slice(0,200);
    if(error)failed.add(s.id);
    outcome.push({id:s.id,status:error?(temporary(error)?"source unavailable":"failed"):"ok",tries,...(reason?{reason}:{})});
    if(s.results){const text=await load(s.results.file);if(text!==null)for(const [id,results,fixtures] of s.results.read(text)){
      const age=f=>(now-Date.parse(f[0]+"T23:59:59Z"))/864e5;
      table.push({source:s.id,id,finals:results.length,latest:results.map(r=>r[0]).sort().at(-1)??"none",overdue:fixtures.filter(f=>age(f)>0).length,late:fixtures.filter(f=>age(f)>1).length});}}
  }
  // A short outage only warns. A wrong answer, or an outage that leaves games
  // over a day old unresolved, needs a person.
  const attention=outcome.filter(o=>o.status==="failed"||o.status==="source unavailable"&&table.some(t=>t.source===o.id&&t.late)).map(o=>o.id);
  return {outcome,table,attention,files:[...new Set(list.flatMap(s=>s.files))]};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {outcome,table,attention}=await refreshResults({root:fileURLToPath(new URL(".",import.meta.url))});
  for(const o of outcome)if(o.status!=="ok"&&o.status!=="skipped")console.log("::warning::"+o.id+" kept its last good data ("+o.status+": "+o.reason+")");
  const summary=["### League results","","| League | Finals | Latest | Past fixtures without a result |","| --- | --- | --- | --- |",
    ...table.map(t=>"| "+t.id+" | "+t.finals+" | "+t.latest+" | "+t.overdue+" |"),"",
    ...outcome.filter(o=>o.status!=="ok").map(o=>"- "+o.id+": "+o.status+(o.reason?" ("+o.reason+")":""))].join("\n")+"\n";
  console.log(summary);
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,summary);
  if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,"attention="+attention.join("; ")+"\n");
}
