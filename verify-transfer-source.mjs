// Offline test of the second January source. All moves here are invented.
import assert from "node:assert/strict";import {mkdtempSync,readdirSync,symlinkSync,copyFileSync,writeFileSync,readFileSync,rmSync,mkdirSync} from "node:fs";
import {tmpdir} from "node:os";import {join,dirname} from "node:path";import {fileURLToPath} from "node:url";import {gzipSync} from "node:zlib";import {execFileSync} from "node:child_process";import {runInNewContext} from "node:vm";
import {classifyMove,sameName,movesFrom} from "./transfer-source.mjs";
const root=dirname(fileURLToPath(import.meta.url));
assert(sameName("E. Martínez",["Emiliano Martínez"]));assert(!sameName("L. Martínez",["Emiliano Martínez"]));assert(sameName("Rodri",["Rodri"]));assert(!sameName("O. Azeez",["Femi Azeez"]));
assert(sameName("M. Ødegaard",["Martin Odegaard"]));assert(!sameName("J. Silva",["Bernardo Silva"]));
const mv=(date,type,o={})=>({date,playerId:1,name:"E. Martínez",from:66,to:49,type,kind:({Loan:"loan",Transfer:"permanent","Free agent":"free","Return from loan":"recall"})[type]??null,...o});
const go=(moves,x={})=>classifyMove({names:["Emiliano Martínez"],fromId:66,toId:49,moves,opens:"2027-01-01",...x});
assert.equal(go([mv("2026-12-31","Transfer")]).effective,"2027-01-01");
assert.deepEqual([go([mv("2027-01-09","Transfer"),mv("2027-01-10","Transfer")])].map(r=>[r.kind,r.effective,r.repeats]),[["permanent","2027-01-10",2]]);
assert.match(go([mv("2027-01-09","Transfer"),mv("2027-01-10","Loan")]).hold,/conflicting/);assert.match(go([mv("2027-01-09","N/A")]).hold,/missing/);
assert.match(go([mv("2027-01-09","Loan"),mv("2027-01-09","Loan",{playerId:2})]).hold,/More than one/);assert.match(go([mv("2027-01-09","Loan")],{others:[["Enrique Martínez"]]}).hold,/another player/);
assert.match(go([mv("2027-01-09","Loan",{to:50})]).hold,/no matching move/);
const {p2:primary}=runInNewContext(readFileSync(join(root,"p2-opening-data.js"),"utf8")+"\n({p2:p2OpeningData})"),ids=JSON.parse(readFileSync(join(root,"api-football-clubs.json"))).clubs;
assert.equal(new Set(Object.values(ids).map(v=>v[0])).size,208);for(const c of Object.keys(primary.clubs))assert(ids[c],"No source ID for "+c);
const pick=(club,n)=>primary.clubs[club].filter(r=>r[3]&&Number.isInteger(r[6])&&r[2]!=="GK"&&r[1].split(" ").length===2&&primary.clubs[club].filter(x=>x[1].split(" ").at(-1)===r[1].split(" ").at(-1)).length===1)[n];
// [player, from, to, source type, what should happen]
const plan=[["Sevilla FC","Villarreal CF","Transfer","permanent"],["FC Augsburg","SC Freiburg","Loan","loan"],["Udinese Calcio","Genoa CFC","Transfer",/Origin roster still lists/,"stays"],["LOSC Lille","OGC Nice",null,/no matching move/],["Torino FC","Bologna FC 1909","Return from loan",/confirm the owner/],["Getafe CF","Villarreal CF","Transfer",/not yet corroborated/,"absent"]].map(([from,to,type,want,mode])=>({row:pick(from,3),from,to,type,want,mode}));
const dir=mkdtempSync(join(tmpdir(),"sys-source-"));
try{
 for(const n of readdirSync(root))if(![".git","refresh-live-squads.mjs","transfer-source.mjs","live-squad-rosters.mjs","live-squad-data.js","live-squad-review.json","live-squad-reviewed.json","live-squad-review-decisions.json","verify-transfer-source.mjs"].includes(n))symlinkSync(join(root,n),join(dir,n));
 for(const n of ["refresh-live-squads.mjs","transfer-source.mjs","live-squad-rosters.mjs"])copyFileSync(join(root,n),join(dir,n));
 writeFileSync(join(dir,"live-squad-data.js"),"const liveSquadData="+JSON.stringify({schema:1,events:[]})+";\n");
 // Synthetic fixtures must not ingest the real owner-approved ledger.
 writeFileSync(join(dir,"live-squad-reviewed.json"),"[]\n");
 writeFileSync(join(dir,"live-squad-review-decisions.json"),"[]\n");
 const cache=join(dir,"cache-test");mkdirSync(cache);
 writeFileSync(join(cache,"transfers.csv.gz"),gzipSync("player_id,transfer_date,from_club_name,to_club_name,transfer_fee,player_name\n"+"1,2020-01-01,A,B,0,Old\n".repeat(10001)));
 writeFileSync(join(cache,"pl-transfers.csv"),"tm_id,from_club,to_club,fee_type,fee_eur,transfer_id\n"+"1,A,B,loan,,1\n".repeat(101));
 // ESPN IDs come from the refresher itself: record which roster files it wants.
 const run=()=>execFileSync(process.execPath,["refresh-live-squads.mjs",cache],{cwd:dir,encoding:"utf8",env:{...process.env,LIVE_SQUAD_DATE:"2027-01-12",API_FOOTBALL_KEY:""},stdio:["ignore","pipe","pipe"]});
 const src=readFileSync(join(dir,"refresh-live-squads.mjs"),"utf8");
 writeFileSync(join(dir,"list-espn.mjs"),src.slice(0,src.indexOf("const rosterCache"))+"\nconsole.log('@@'+JSON.stringify([...espn].map(([c,v])=>[c,v[1]])));\n");
 const espn=new Map(JSON.parse(execFileSync(process.execPath,["list-espn.mjs"],{cwd:dir,encoding:"utf8"}).split("@@")[1]));assert(espn.size>=142);
 const squads=new Map(Object.entries(primary.clubs).map(([c,rows])=>[c,[...rows]]));
 for(const p of plan){if(p.mode!=="stays")squads.set(p.from,squads.get(p.from).filter(r=>r!==p.row));if(p.mode!=="absent")squads.get(p.to).push(p.row);}
 for(const [club,rows] of squads){const id=espn.get(club);if(id)writeFileSync(join(cache,"roster-"+id+".json"),JSON.stringify({team:{id},athletes:rows.map(r=>({id:r[0],fullName:r[1],displayName:r[1],dateOfBirth:r[3]?r[3]+"T00:00Z":undefined}))}));}
 const replies=new Map(plan.map(p=>[p.to,[]]));
 plan.forEach((p,i)=>{if(p.type)replies.get(p.to).push({player:{id:i+1,name:p.row[1][0]+". "+p.row[1].split(" ").at(-1)},transfers:[{date:"2027-01-08",type:p.type,teams:{out:{id:ids[p.from][0],name:"x"},in:{id:ids[p.to][0],name:"y"}}}]});});
 for(const [to,response] of replies)writeFileSync(join(cache,"api-"+ids[to][0]+".json"),JSON.stringify({response}));
 // Label every line so log readers never mistake these invented moves for the real refresh.
 console.log(run().split("\n").filter(l=>l.trim()&&!l.startsWith("LIVE_SQUAD")).map(l=>"TEST (invented moves): "+l).join("\n"));
 const ledger=()=>runInNewContext(readFileSync(join(dir,"live-squad-data.js"),"utf8")+"\nJSON.stringify(liveSquadData.events)"),events=JSON.parse(ledger()),review=JSON.parse(readFileSync(join(dir,"live-squad-review.json"))).review;
 for(const p of plan){
  const e=events.filter(x=>x.key===p.row[0]),h=review.filter(x=>x.player===p.row[1]);
  if(typeof p.want==="string"){assert.equal(e.length,1,p.row[1]);assert.equal(e[0].kind,p.want);assert.equal(e[0].effective,"2027-01-08");assert.equal(e[0].feeEur,null);assert.equal(h.length,0);}
  else {assert.equal(e.length,0,p.row[1]);assert(h.some(x=>p.want.test(x.reason)),p.row[1]+" "+JSON.stringify(h));}
 }
 assert.equal(events.length,2);const before=ledger();run();assert.equal(ledger(),before,"second run must not add or change events");
 // Without the source, the same roster changes are only review items.
 writeFileSync(join(dir,"live-squad-data.js"),"const liveSquadData="+JSON.stringify({schema:1,events:[]})+";\n");for(const to of replies.keys())rmSync(join(cache,"api-"+ids[to][0]+".json"));run();
 assert.equal(JSON.parse(ledger()).length,0);
 console.log("PASS transfer source: names, duplicates, early dates and conflicts; confirms only with both rosters; holds the rest; repeat runs are stable; no source means no change.");
}finally{rmSync(dir,{recursive:true,force:true});}
