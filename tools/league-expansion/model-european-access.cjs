'use strict';
// Phase B3 proposal model. Read only: quotas change inside this process, never in
// the game. Real allocator and league-phase draw code, simulated final tables.
// Titleholders and performance spots are random picks, so rarer splits are
// over-represented. Use the result for feasibility and typical counts only.
const path=require('node:path'),root=path.resolve(__dirname,'../..');
const {makeContext}=require(path.join(root,'verify-career-runtime.cjs'));
const c=makeContext('Arsenal',true,null,root,'2027-01-01T18:00:00Z');c.run('initializeManagedSquad();initializeBudgets();');
console.log(c.run(`(()=>{
const lg=[...worldUefaTopLeagues,"liga-portugal","eredivisie"];
const clubs=Object.fromEntries(lg.map(id=>[id,worldOpeningData(id).table.map(r=>worldCanonicalClub(r[0]))]));
const S={};for(const l of Object.values(clubs))for(const x of l)S[x]=worldClubStrength(x);
const assoc={...currentEuropeanAssociations()};for(const id of ["liga-portugal","eredivisie"])for(const x of clubs[id])assoc[x]=id;assoc.Torreense="liga-portugal";
const template=Object.fromEntries(europeanKeys.map(k=>[k,Object.keys(europeanCompetitions[k].data.clubs).map(worldCanonicalClub)]));
const base=JSON.parse(JSON.stringify(europeanAccessProfile));
const table=(id,seed)=>{const l=clubs[id],p=Object.fromEntries(l.map(x=>[x,0]));for(const h of l)for(const a of l)if(h!==a){const [x,y]=worldScore(S[h],S[a],seed+h+a,id);p[h]+=x>y?3:x===y?1:0;p[a]+=y>x?3:x===y?1:0;p[h]+=(x-y)/1e3;p[a]+=(y-x)/1e3;}return l.slice().sort((a,b)=>p[b]-p[a]);};
const out=[];
for(const [name,prof] of [["Proposed quotas with the existing vacancy rule",{"liga-portugal":[2,2,1],eredivisie:[1,2,1]}]]){
 Object.assign(europeanAccessProfile,prof);
 const n={},up=new Set();let drawFail=0,slow=0,N=250;const t0=performance.now();
 for(let i=0;i<N;i++){
  const seed=name[0]+"s"+i,rank=Object.fromEntries(lg.map(id=>[id,table(id,"s"+i)])),rnd=worldRandom("h"+i);
  const pick=k=>{const f=template[k].filter(x=>assoc[x]&&S[x]).sort((p,q)=>S[q]-S[p]);return f[Math.floor(rnd()*Math.min(8,f.length))];};
  const ids=i%5===0?lg:lg.slice(0,5),e1=ids[Math.floor(rnd()*ids.length)];let e2;do e2=ids[Math.floor(rnd()*ids.length)];while(e2===e1);
  const args={rankings:rank,cupWinners:{},titleholders:{champions:pick("champions"),europa:pick("europa"),conference:pick("conference")},template,association:assoc,performanceSpots:[e1,e2]};
  const r=allocateEuropeanPlaces(args);
  for(const k of europeanKeys)for(const x of r.fields[k])if(x.reason==="Untracked vacancy replacement")up.add(k+":"+x.club);
  const all=europeanKeys.flatMap(k=>r.fields[k].map(x=>x.club));if(new Set(all).size!==108)throw Error("dup");
  if(all.includes("Torreense"))throw Error("Torreense");
  for(const id of ["liga-portugal","eredivisie","ligue-1","premier-league"]){const q=europeanKeys.map(k=>r.fields[k].filter(x=>assoc[x.club]===id).length).join("/");(n[id]??={})[q]=(n[id][q]??0)+1;}
  for(const k of europeanKeys){const s=performance.now();try{const m=assignEuropeanTemplateSlots(seasonOpening[k],r.fields[k],assoc);for(const f of seasonOpening[k].fixtures)if(assoc[m.get(f[1])]&&assoc[m.get(f[1])]===assoc[m.get(f[2])])throw Error("same country");}catch(x){drawFail++;}slow=Math.max(slow,performance.now()-s);}
 }
 const top=o=>Object.entries(o).sort((x,y)=>y[1]-x[1]).slice(0,7).map(([k,v])=>k+" "+Math.round(v/N*100)+"%").join(", ");
 out.push("== "+name,"Portugal "+top(n["liga-portugal"]),"Netherlands "+top(n.eredivisie),"France "+top(n["ligue-1"]),"England "+top(n["premier-league"]),"outsiders moved up "+[...up].join(", "),"draw failures "+drawFail+" of "+N*3+", slowest "+Math.round(slow)+"ms, total "+Math.round(performance.now()-t0)+"ms");
 for(const k of Object.keys(prof))delete europeanAccessProfile[k];
}
return out.join("\\n");})()`));
