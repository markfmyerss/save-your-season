import {readFile,writeFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
const local = name => new URL(name,import.meta.url);
const competition = process.argv[2];
const config = {
  europa: {slug:"uefa.europa", variable:"europaData", count:144, days:["20260916","20260917","20261015","20261022","20261104","20261105","20261126","20261210","20270121","20270128"]},
  conference: {slug:"uefa.europa.conf",variable:"conferenceData",count:108,days:["20261015","20261022","20261105","20261126","20261210","20261217"]},
}[competition];
if(!config)throw Error("Specify europa or conference");
const api = "https://site.api.espn.com/apis/site/v2/sports/soccer/"+config.slug+"/";
const matchdays = config.days;
const canonical = {"85":"Celta de Vigo","2922":"Getafe CF","102":"Villarreal CF","166":"LOSC Lille","244":"Real Betis Balompié","110":"Inter Milan","83":"FC Barcelona","1068":"Atlético de Madrid","114":"SSC Napoli","104":"AS Roma","132":"FC Bayern Munich","2572":"Como 1907","175":"RC Lens"};
const dateFormat = new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit"});
async function fetchJson(path) {
  const response = await fetch(api+path,{signal:AbortSignal.timeout(20000)});
  if (!response.ok) throw Error(path+" HTTP "+response.status);
  return response.json();
}
async function batch(items,fn) {
  const out=[];
  for(let index=0;index<items.length;index+=5) out.push(...await Promise.all(items.slice(index,index+5).map(fn)));
  return out;
}
const path=local(competition+"-data.js");
const prior=await readFile(path,"utf8").then(s=>runInNewContext(s+"\n"+config.variable)).catch(e=>{if(e.code!=="ENOENT")throw e;return null;});
const boards=await batch(matchdays,day=>fetchJson("scoreboard?dates="+day));
const clubRows=new Map();
const fixtures=[];
const real=[];
const reports={...prior?.reports};
for(const event of boards.flatMap(board=>board.events)){
  const teams=event.competitions[0].competitors;
  const home=teams.find(t=>t.homeAway==="home"),away=teams.find(t=>t.homeAway==="away");
  if(!home||!away)throw Error("Missing team for "+event.id);
  for(const {team} of teams){
    const name=canonical[team.id]??team.displayName;
    if(!clubRows.has(team.id))clubRows.set(team.id,{name,code:team.abbreviation,color:"#"+(team.color??"263956"),accent:"#"+(team.alternateColor??"ffffff")});
  }
  const date=dateFormat.format(new Date(event.date));
  const row=[date,clubRows.get(home.team.id).name,clubRows.get(away.team.id).name,event.id];
  const finished=event.status?.type?.completed && event.status.type.state==="post";
  if(finished){
    const score=[Number(home.score),Number(away.score)];
    if(score.some(n=>!Number.isInteger(n)||n<0))throw Error("Invalid score "+event.id);
    real.push([...row,...score]);
  }
  else fixtures.push(row);
}
if(clubRows.size!==36||fixtures.length+real.length!==config.count||new Set([...fixtures,...real].map(r=>r[3])).size!==config.count)throw Error("Incomplete European fixture list");
const priorFinals=new Set(prior?.real.map(r=>r[3]));
const nowFinals=new Set(real.map(r=>r[3]));
for(const id of priorFinals)if(!nowFinals.has(id))throw Error("Previously completed European match disappeared "+id);
const clubs={...prior?.clubs};
const normalize=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const scouts=runInNewContext("const europeanScouting=[];\n"+(await Promise.all(["la-liga","serie-a","bundesliga","ligue-1"].map(n=>readFile(local("scouting/"+n+".js"),"utf8")))).join("\n")+"\neuropeanScouting");
const valuations=new Map(scouts.flatMap(l=>l.clubs).map(club=>[club.name,new Map(club.players.map(([,name,,,value])=>[normalize(name),value]))]));
await batch([...clubRows],async([id,club])=>{
  if(clubs[club.name]?.players?.length>=15)return;
  const report=await fetchJson("teams/"+id+"/roster");
  if(String(report.team.id)!==id)throw Error("Roster club mismatch "+id);
  const values=valuations.get(club.name);
  const players=report.athletes.map(p=>({id:"espn-"+p.id,name:p.displayName,position:({G:"GK",D:"DEF",M:"MID",F:"FWD"})[p.position?.abbreviation],birthDate:p.dateOfBirth?.slice(0,10),valueEur:values?.get(normalize(p.displayName))||undefined})).filter(p=>p.name&&p.position);
  if(players.length<15||!players.some(p=>p.position==="GK"))throw Error("Incomplete roster "+club.name);
  clubs[club.name]={...club,id,players};
});
await batch(real.filter(row=>!Object.hasOwn(reports,row[3])),async([date,home,away,id,hg,ag])=>{
  try{
    const report=await fetchJson("summary?event="+id);
    const goals=report.keyEvents?.filter(p=>p.scoringPlay&&!p.shootout)??[];
    if(goals.length!==hg+ag)throw Error("Goal count mismatch");
    const events=goals.filter(p=>p.type?.id!=="97"&&!p.ownGoal).map(p=>({team:clubRows.get(String(p.team.id))?.name,scorer:p.participants?.[0]?.athlete,assist:p.participants?.[1]?.athlete}));
    if(events.some(p=>!p.team||!p.scorer?.id||!p.scorer?.displayName||p.assist&&!p.assist.displayName))throw Error("Goal credit incomplete");
    reports[id]=events.map(({team,scorer,assist})=>[team,[scorer.id,scorer.displayName],...(assist?[[assist.id,assist.displayName]]:[])]);
  }catch(error){console.warn("::warning::European match "+id+" "+error.message);}
});
const sort=(a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]);
const data={clubs,fixtures:fixtures.sort(sort),real:real.sort(sort),reports};
await writeFile(path,"// Generated by refresh-european-competitions.mjs from ESPN match and roster snapshots.\nconst "+config.variable+" = "+JSON.stringify(data)+";\n");
console.log(real.length+"/"+config.count+" final scores; "+real.filter(r=>Object.hasOwn(reports,r[3])).length+" verified goal/assist reports; 36 squads");
