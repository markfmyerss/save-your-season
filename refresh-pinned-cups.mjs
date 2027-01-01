// Taça de Portugal and KNVB Cup opening data for Phase C1 careers, from ESPN.
//   node refresh-pinned-cups.mjs
// Draws ESPN does not list yet come from the reviewed draws below, and only while
// their clubs match ESPN's confirmed winners. Stops without writing on a missing
// tie, an unknown stage, or a confirmed result that changes or disappears.
import {readFile,writeFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
const file=new URL("./pinned-cup-data.js",import.meta.url),base="https://site.api.espn.com/apis/site/v2/sports/soccer/";
const stages=["round-of-64","round-of-32","round-of-16","quarterfinals","semifinals","final"];
const config={
  // 2026/27 divisions: Wikipedia's Liga Portugal 2 and Liga 3 pages, read 1 January 2027.
  taca:{slug:"por.taca.portugal",league:"por.1",months:["202608","202609","202610","202611","202612","202701","202702","202703","202704","202705"],
    stage:{"3rd-round":"round-of-64","4th-round":"round-of-32","5th-round":"round-of-16"},early:["1st-round","2nd-round"],
    tiers:{2:["3698","22064","22050","12705","20740","3717","21625","2543","22055","3695","3719","12706","21615","2724","20995"],
      3:["21616","21624","22063","3713","21606","21687","9810","21611","21700","22051","21596","21600","21609","22335","21622","21628","21618","22399","132849"]}},
  knvb:{slug:"ned.cup",league:"ned.1",months:["202609","202610","202611","202612","202701","202702","202703","202704"],
    stage:{"first-round":"round-of-64","second-round":"round-of-32"},early:["second-preliminary-round","first-preliminary-round"],tierLeagues:{2:"ned.2",3:"ned.3"},
    // Last 16, drawn 4 December 2026 (fcvideo.nl, bekervoetbal.com). Home club first.
    drawn:{stage:"round-of-16",ties:[["2027-01-12","RKAV Volendam","Fortuna Sittard"],["2027-01-12","Almere City","Willem II"],["2027-01-12","AZ Alkmaar","FC Utrecht"],
      ["2027-01-13","Ajax Amsterdam","Feyenoord Rotterdam"],["2027-01-13","Heerenveen","NEC Nijmegen"],["2027-01-13","SC Cambuur","Purmersteijn"],["2027-01-13","FC Eindhoven","PSV Eindhoven"],["2027-01-14","Go Ahead Eagles","NAC Breda"]]}},
};
const expected={"round-of-64":null,"round-of-32":16,"round-of-16":8,quarterfinals:4,semifinals:2,final:1};
const get=async path=>{const r=await fetch(base+path,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(path+" "+r.status);return r.json();};
const teams=async league=>(await get(league+"/teams?limit=60")).sports[0].leagues[0].teams.map(t=>String(t.team.id));
const late=slug=>/quarter/.test(slug)?"quarterfinals":/semi/.test(slug)?"semifinals":/^final$/.test(slug)?"final":/16|8th|eighth|third-round/.test(slug)?"round-of-16":null;
let prior={};
try{prior=runInNewContext(await readFile(file,"utf8")+"\n;pinnedCupData");}catch(error){if(error.code!=="ENOENT")throw error;}
async function load(key,c){
  const top=new Set(await teams(c.league)),tiers=new Map();
  for(const [tier,ids] of Object.entries(c.tiers??{}))for(const id of ids)tiers.set(id,+tier);
  for(const [tier,league] of Object.entries(c.tierLeagues??{}))for(const id of await teams(league))tiers.set(id,+tier);
  const clubs={},rounds={},pool=new Set(),events=new Map();
  for(const month of c.months)for(const e of (await get(c.slug+"/scoreboard?limit=400&dates="+month)).events??[])events.set(String(e.id),e);
  const order=[];
  for(const e of events.values()){
    if(e.season?.year!==2026)continue;
    const slug=e.season.slug,stage=c.stage[slug]??(c.early.includes(slug)?"early":late(slug));
    if(!stage)throw Error(key+": unknown stage "+slug);
    const sides=["home","away"].map(side=>e.competitions[0].competitors.find(x=>x.homeAway===side));
    if(sides.some(s=>!s?.team?.id))throw Error(key+": incomplete tie "+e.id);
    // A later tie whose clubs are not decided yet is not a fixture.
    if(!["early","round-of-64"].includes(stage)&&sides.some(s=>!/^\d+$/.test(String(s.team.id))||/winner|tbd/i.test(s.team.displayName)))continue;
    for(const {team:t} of sides){
      const id=String(t.id);order.push([c.early.includes(slug)?1+c.early.indexOf(slug):0,id]);
      clubs[id]??={id,name:t.displayName,code:t.abbreviation||t.displayName.slice(0,3).toUpperCase(),color:"#"+(t.color||"263956"),accent:"#"+(t.alternateColor||"ffffff"),tier:top.has(id)?1:tiers.get(id)??4};
    }
    if(stage==="early")continue;
    const [home,away]=sides,row={id:String(e.id),date:e.date.slice(0,10),home:String(home.team.id),away:String(away.team.id)},status=e.status.type;
    if(status.completed&&status.state==="post"){
      row.hg=Number(home.score);row.ag=Number(away.score);
      if(![row.hg,row.ag].every(n=>Number.isInteger(n)&&n>=0))throw Error(key+": bad score "+e.id);
      if(home.winner===away.winner)throw Error(key+": no winner "+e.id);
      row.winner=home.winner?row.home:row.away;
      if(home.shootoutScore!=null)row.shootout=[Number(home.shootoutScore),Number(away.shootoutScore)];
    }
    (rounds[stage]??=[]).push(row);
  }
  for(const [,id] of order.sort((a,b)=>a[0]-b[0]))pool.add(id);
  const survivors=stage=>{
    const done=rounds[stage];if(!done||done.some(r=>!r.winner))return null;
    return new Set(done.map(r=>r.winner));
  };
  if(c.drawn&&!rounds[c.drawn.stage]){
    const byName=new Map(Object.values(clubs).map(x=>[x.name,x.id])),through=survivors(stages[stages.indexOf(c.drawn.stage)-1]);
    rounds[c.drawn.stage]=c.drawn.ties.map(([date,home,away],i)=>{
      const ids=[home,away].map(n=>byName.get(n));
      if(ids.some(id=>!id||!through?.has(id)))throw Error(key+": reviewed draw does not match confirmed winners: "+home+" / "+away);
      return {id:"drawn-"+key+"-"+c.drawn.stage+"-"+i,date,home:ids[0],away:ids[1]};
    });
  }
  for(const [stage,rows] of Object.entries(rounds)){
    rows.sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
    const ids=rows.flatMap(r=>[r.home,r.away]);
    if(new Set(ids).size!==ids.length)throw Error(key+": club twice in "+stage);
    if(expected[stage]&&rows.length>expected[stage])throw Error(key+": too many ties in "+stage);
  }
  // Early rounds must be complete. A partly published later round is left out.
  for(const stage of ["round-of-32","round-of-16"])if(rounds[stage]?.length!==expected[stage])throw Error(key+": incomplete "+stage);
  for(const stage of ["quarterfinals","semifinals"])if(rounds[stage]&&rounds[stage].length!==expected[stage])delete rounds[stage];
  const finals=new Map(Object.values(rounds).flat().filter(r=>r.winner).map(r=>[r.home+":"+r.away+":"+r.date,r]));
  for(const r of Object.values(prior[key]?.rounds??{}).flat()){
    if(!r.winner)continue;
    const now=finals.get(r.home+":"+r.away+":"+r.date);
    if(!now||now.hg!==r.hg||now.ag!==r.ag||now.winner!==r.winner)throw Error(key+": confirmed result changed "+r.id);
  }
  if([...pool].filter(id=>clubs[id].tier>1).length<46)throw Error(key+": too few lower-division clubs");
  console.log(key,pool.size,"clubs",JSON.stringify(Object.fromEntries(Object.entries(rounds).map(([k,v])=>[k,v.filter(r=>r.winner).length+"/"+v.length]))));
  return {clubs,rounds:Object.fromEntries(stages.filter(s=>rounds[s]).map(s=>[s,rounds[s]])),pool:[...pool]};
}
const result={};for(const [key,c] of Object.entries(config))result[key]=await load(key,c);
await writeFile(file,"// Generated by refresh-pinned-cups.mjs from ESPN cup fixtures and results.\nconst pinnedCupData = "+JSON.stringify(result)+";\n");
