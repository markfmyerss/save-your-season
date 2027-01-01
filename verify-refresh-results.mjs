// The shared league results refresh: fault isolation, retries, kept results and
// publishing. Invented sources in temporary folders; no network, no real push.
import assert from "node:assert/strict";
import {execFileSync,spawnSync} from "node:child_process";
import {chmodSync,copyFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {refreshResults,sources,temporary} from "./refresh-results.mjs";
const root=fileURLToPath(new URL(".",import.meta.url)),top=mkdtempSync(join(tmpdir(),"sys-results-"));
const files=[...new Set(sources.flatMap(s=>s.files))],now=new Date("2027-01-02T12:00:00Z");
const text=(dir,f)=>readFileSync(join(dir,f),"utf8");
let n=0;const copy=()=>{const d=join(top,"c"+n++);mkdirSync(d);for(const f of files)copyFileSync(join(root,f),join(d,f));return d;};
// Answers per script: a function(dir) that edits files, or an error text. Arrays are used in turn.
const runner=answers=>{const calls=[];return {calls,run:async(script,dir)=>{calls.push(script);let a=answers[script];if(Array.isArray(a))a=a.length>1?a.shift():a[0];
  if(typeof a==="string")return {ok:false,text:a};a?.(dir);return {ok:true,text:""};}};};
const go=async(answers,dir=copy())=>{const waits=[],r=runner(answers),out=await refreshResults({root:dir,run:r.run,wait:async ms=>waits.push(ms),now,log:()=>{}});
  return {...out,dir,waits,calls:r.calls,status:Object.fromEntries(out.outcome.map(o=>[o.id,o.status]))};};
const same=(dir,f)=>text(dir,f)===readFileSync(join(root,f),"utf8");
const second="championship, segunda-division",append=f=>dir=>writeFileSync(join(dir,f),text(dir,f)+"\n// new\n");
const all=[...new Set(sources.flatMap(s=>s.run))];
try{
 // Every script exists, and every data file is owned by exactly one step.
 for(const s of all)readFileSync(join(root,s));assert.equal(sources.flatMap(s=>s.files).length,files.length);
 {
  const r=await go({});assert(Object.values(r.status).every(s=>s==="ok"));assert.deepEqual(r.attention,[]);assert(files.every(f=>same(r.dir,f)));
  assert.equal(r.table.length,9,"all nine playable leagues are reported");assert.deepEqual(r.calls,all);
 }
 // Each source failing in turn: its files stay, everything else still updates.
 for(const s of sources){
  const answers=Object.fromEntries(sources.filter(x=>x!==s).map(x=>[x.run.at(-1),dir=>x.files.forEach(f=>f.endsWith(".js")&&append(f)(dir))]));
  answers[s.run[0]]=dir=>{writeFileSync(join(dir,s.files[0]),"broken");throw Error();};
  const stub=runner(answers),run=async(script,dir)=>{try{return await stub.run(script,dir);}catch{return {ok:false,text:"Error: Invalid score"};}};
  const dir=copy(),out=await refreshResults({root:dir,run,wait:async()=>assert.fail("no retry for wrong data"),now,log:()=>{}});
  for(const f of s.files)assert(same(dir,f),s.id+" keeps "+f);assert(out.attention.includes(s.id));
  for(const x of sources.filter(x=>x!==s&&x.needs!==s.id))for(const f of x.files.filter(f=>f.endsWith(".js")))assert(!same(dir,f),s.id+" must not hold back "+f);
  for(const x of sources.filter(x=>x.needs===s.id))assert.equal(out.outcome.find(o=>o.id===x.id).status,"skipped");
 }
 {
  // A busy source is tried again and then works.
  const r=await go({"refresh-second-tier-start.mjs":["Error: results feed returned HTTP 503","Error: fixtures.csv: HTTP 429",append("second-tier-data.js")]});
  assert.equal(r.status[second],"ok");assert.deepEqual(r.waits,[20000,45000]);assert(!same(r.dir,"second-tier-data.js"));
  // Still away after three tries: a warning only, old data kept.
  const away=await go(Object.fromEntries(all.map(s=>[s,"Error: feed returned HTTP 503"])));
  assert(away.outcome.every(o=>["source unavailable","skipped"].includes(o.status)));assert(files.every(f=>same(away.dir,f)));
  // ...unless finished games over a day old are still open.
  const dir=copy(),f="second-tier-data.js",late=text(dir,f).replace(/"fixtures":\[\["[\d-]+"/,'"fixtures":[["2026-12-30"');assert.notEqual(late,text(dir,f));writeFileSync(join(dir,f),late);
  assert((await go({"refresh-second-tier-start.mjs":"TimeoutError"},dir)).attention.includes(second));
 }
 {
  // A confirmed result or match record can never disappear.
  const lost=await go({"refresh-second-tier-start.mjs":dir=>writeFileSync(join(dir,"second-tier-data.js"),text(dir,"second-tier-data.js").replace(/"realResults":\[\[[^\]]*\],/,'"realResults":['))});
  assert.equal(lost.status[second],"failed");assert.match(lost.outcome.find(o=>o.id===second).reason,/Confirmed result lost/);assert(same(lost.dir,"second-tier-data.js"));
  const stats=await go({"refresh-player-stats.mjs":dir=>writeFileSync(join(dir,"player-stats-data.json"),'{"matches":{}}')});
  assert.match(stats.outcome[1].reason,/Match records lost/);assert(same(stats.dir,"player-stats-data.json"));
 }
 assert(temporary("Error: x returned HTTP 502"));assert(!temporary("gw17.csv returned HTTP 404"));

 // Publishing, with a local remote and a stand-in for gh.
 const git=(cwd,...a)=>execFileSync("git",["-c","user.name=t","-c","user.email=t@t",...a],{cwd,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
 const remote=join(top,"remote.git"),seed=copy();execFileSync("git",["init","-q","--bare","-b","main",remote]);
 writeFileSync(join(seed,"live-squad-data.js"),"ledger\n");copyFileSync(join(root,"publish-results.sh"),join(seed,"publish-results.sh"));
 git(seed,"init","-q","-b","main");git(seed,"add","-A");git(seed,"commit","-qm","seed");git(seed,"remote","add","origin",remote);git(seed,"push","-qu","origin","main");
 const clone=name=>{const d=join(top,name);execFileSync("git",["clone","-q",remote,d]);return d;},bin=join(top,"bin");mkdirSync(bin);
 writeFileSync(join(bin,"gh"),'#!/bin/sh\necho "$@" >> "$GH_LOG"\n');chmodSync(join(bin,"gh"),0o755);
 const publish=(d,path=bin)=>{const log=join(d,".git","gh.log"),r=spawnSync("bash",["./publish-results.sh"],{cwd:d,encoding:"utf8",env:{...process.env,PATH:path+":"+process.env.PATH,GH_LOG:log,GITHUB_REPOSITORY:"o/r"}});
  let builds=0;try{builds=readFileSync(log,"utf8").trim().split("\n").length;}catch{}return {...r,builds};};
 const a=clone("a"),b=clone("b"),head=()=>git(remote,"rev-parse","main"),start=head();
 {const r=publish(a);assert.equal(r.status,0,r.stderr);assert.equal(head(),start,"nothing new, nothing published");assert.equal(r.builds,0);}
 append("second-tier-data.js")(a);append("league-data.js")(a);writeFileSync(join(a,"live-squad-data.js"),"unchecked\n");git(a,"add","live-squad-data.js");writeFileSync(join(a,"live-squad-review.json"),"{}");
 {const r=publish(a);assert.equal(r.status,0,r.stderr);assert.equal(r.builds,1,"one site build");
  assert.deepEqual(git(remote,"show","--name-only","--format=","main").split("\n").sort(),["league-data.js","second-tier-data.js"],"only result files, in one commit");assert.equal(text(a,"live-squad-data.js"),"unchecked\n");}
 // b started earlier and meets a's commit: both survive.
 append("mls-data.js")(b);{const r=publish(b);assert.equal(r.status,0,r.stderr);const c=clone("c");for(const f of ["league-data.js","second-tier-data.js","mls-data.js"])assert(text(c,f).endsWith("// new\n"),f);}
 // Someone pushes between the pull and the push: it tries again.
 const d=clone("d"),e=clone("e"),racing=join(top,"racing"),real=execFileSync("which",["git"],{encoding:"utf8"}).trim();mkdirSync(racing);copyFileSync(join(bin,"gh"),join(racing,"gh"));chmodSync(join(racing,"gh"),0o755);
 writeFileSync(join(e,"README.md"),"x");git(e,"add","-A");git(e,"commit","-qm","other work");
 writeFileSync(join(racing,"git"),`#!/bin/sh\nif [ "$1" = push ] && [ ! -e "${top}/raced" ]; then touch "${top}/raced"; "${real}" -C "${e}" push -q origin main; fi\nexec "${real}" "$@"\n`);chmodSync(join(racing,"git"),0o755);
 append("mls-data.js")(d);{const r=publish(d,racing);assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stdout,/trying again/);assert.match(git(remote,"log","--format=%s","-3","main"),/other work/);}

 // Every scheduled refresh uses it, shares the queue and asks for no new rights.
 const flows=readdirSync(join(root,".github/workflows")).filter(f=>f.startsWith("refresh-"));let using=0;
 for(const f of flows){const t=text(join(root,".github/workflows"),f);assert.match(t,/group: premier-league-snapshot-refresh\n\s+cancel-in-progress: false/,f);if(t.includes("uses: ./.github/actions/refresh-results")){using++;assert.match(t,/permissions:\n  contents: write\n  pages: write\n(?!  )/,f);}}
 assert.equal(using,10);
 assert(Number(/const attempts = (\d+);/.exec(text(root,"verify-live-data.mjs"))[1])*5>=180,"the live check outlasts a normal site build");
 const action=text(join(root,".github/actions/refresh-results"),"action.yml"),script=text(root,"publish-results.sh");
 for(const f of files){assert(script.includes(f),f+" is published");assert(action.includes(f),f+" is checked live");}
 console.log("PASS results refresh: each source can fail alone and keeps its last good data; busy sources are tried again; confirmed results cannot vanish; one commit and build per run; competing pushes survive.");
}finally{rmSync(top,{recursive:true,force:true});}
