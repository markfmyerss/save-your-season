'use strict';
// Phase B1: equal-strength goal bases for background leagues.
//   node tools/league-expansion/fit-background-scoring.cjs --fetch   rebuild evidence from ESPN
//   node tools/league-expansion/fit-background-scoring.cjs           fit from the evidence file
// Measured: regular-season finals and final points. Tuned: the strength exponent of
// the two pinned leagues (4.5). The original seven leagues are only a control.
// --exponents compares candidates.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),file=path.join(__dirname,'background-scoring-evidence.json');
const codes={'liga-portugal':'por.1',eredivisie:'ned.1'},seasons=[2024,2025,2026],through='2026-12-30';
async function collect(){
  const out={source:'ESPN regular-season finals',through,leagues:{}};
  for(const [id,code] of Object.entries(codes))for(const year of seasons){
    const games=new Map();
    for(let i=0;i<12;i++){
      const month=new Date(Date.UTC(year,6+i,1)).toISOString().slice(0,7).replace('-','');
      if(year===2026&&month>'202612')break;
      const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/'+code+'/scoreboard?dates='+month+'&limit=400',{signal:AbortSignal.timeout(30000)});
      if(!r.ok)throw Error(code+' '+month+' '+r.status);
      for(const e of (await r.json()).events??[]){
        if(!e.status.type.completed||e.status.type.name!=='STATUS_FULL_TIME'||/playoff/.test(e.season?.slug??'')||e.date.slice(0,10)>through)continue;
        const side=s=>e.competitions[0].competitors.find(c=>c.homeAway===s),h=side('home'),a=side('away'),key=h.team.id+':'+a.team.id;
        if(games.has(key))throw Error('Duplicate pairing '+code+' '+year+' '+key);
        games.set(key,[h.team.id,a.team.id,Number(h.score),Number(a.score)]);
      }
    }
    if(year<2026&&games.size!==306)throw Error('Incomplete season '+code+' '+year+': '+games.size);
    const points={};let home=0,away=0;
    for(const [h,a,x,y] of games.values()){home+=x;away+=y;points[h]=(points[h]??0)+(x>y?3:x===y?1:0);points[a]=(points[a]??0)+(y>x?3:x===y?1:0);}
    (out.leagues[id]??=[]).push({season:year,matches:games.size,homeGoals:home,awayGoals:away,...(year<2026?{points:Object.values(points).sort((a,b)=>b-a)}:{})});
  }
  fs.writeFileSync(file,JSON.stringify(out,null,1)+'\n');
}
const average=a=>a.reduce((n,x)=>n+x,0)/a.length,spread=a=>Math.sqrt(average(a.map(x=>(x-average(a))**2)));
function fit(trial=null){
  const {makeContext}=require(path.join(root,'verify-career-runtime.cjs'));
  // The published rates were fitted before Phase C1 added three players. Two thin
  // squads gaining cover must not move the rates existing careers use.
  const copy=require('./background-career-harness.cjs').beforeC1Copy({switchOff:false,players:false});
  let run;try{({run}=makeContext('Arsenal',true,null,copy.dir,'2026-12-30T18:00:00Z'));}finally{copy.remove();}
  run('initializeManagedSquad();initializeBudgets()');
  run(`globalThis.fitClubs=id=>(leagueCanSimulate(leagueDefinition(id))?runtimeLeagueProviders[id].openingData().table.map(r=>r[0]):careerMarketLeagueCatalog.clubsFor(id)).map(c=>[c,worldClubStrength(c,Object.hasOwn(worldScopedClubs,id))]);
  // worldScoreMeans with trial bases: its own clamps, exponent and ratio.
  globalThis.fitMean=(strengths,base,home,exponent=2.7)=>{let n=0,t=0;for(const [h,x] of strengths)for(const [a,y] of strengths)if(h!==a){
    const unit=worldScoreMeans(x,y),ratio=Math.max(.5,Math.min(2,Math.pow(x/y,exponent)));
    if(Math.abs(unit[0]-Math.max(.25,Math.min(3.4,1.47*Math.max(.5,Math.min(2,Math.pow(x/y,2.7))))))>1e-9)throw Error("worldScoreMeans changed: update this fit");
    t+=Math.max(.25,Math.min(3.4,home?base*ratio:base/ratio));n++;}return t/n;};
  globalThis.fitBase=(s,target,home,exponent=2.7)=>{let lo=.2,hi=4;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(fitMean(s,m,home,exponent)<target)lo=m;else hi=m;}return Number(lo.toFixed(5));};`);
  const json=e=>JSON.parse(run('JSON.stringify('+e+')'));
  // Control: published targets must give back the published bases.
  const published={'premier-league':[1.532,1.297],'la-liga':[1.542,1.199],bundesliga:[1.784,1.466],'serie-a':[1.373,1.233],'ligue-1':[1.592,1.302],championship:[1.455,1.149],'segunda-division':[1.47,1.136]};
  let error=0;
  for(const [id,[h,a]] of Object.entries(published)){
    const got=json(`[fitBase(fitClubs("${id}"),${h},true),fitBase(fitClubs("${id}"),${a},false)]`),want=json(`worldLeagueScoringProfiles["${id}"]`);
    error=Math.max(error,...got.map((x,i)=>Math.abs(x-want[i])));
  }
  if(error>.005)throw Error('Method no longer reproduces the published bases: '+error);
  const result={controlError:Number(error.toFixed(5))};
  for(const [id,rows] of Object.entries(JSON.parse(fs.readFileSync(file,'utf8')).leagues)){
    const n=rows.reduce((s,r)=>s+r.matches,0),target=['homeGoals','awayGoals'].map(k=>rows.reduce((s,r)=>s+r[k],0)/n);
    const exponent=trial??json(`worldLeagueStrengthExponents["${id}"]`);
    const bases=json(`[fitBase(fitClubs("${id}"),${target[0]},true,${exponent}),fitBase(fitClubs("${id}"),${target[1]},false,${exponent})]`);
    // Whole simulated seasons with these bases against the two real ones.
    const sim=json(`(()=>{const s=fitClubs("${id}"),out=[];for(let y=0;y<300;y++){const p=s.map(()=>0);let hg=0,ag=0;
      s.forEach(([h,x],i)=>s.forEach(([a,z],j)=>{if(i===j)return;const r=Math.max(.5,Math.min(2,Math.pow(x/z,${exponent}))),q=worldRandom("fit"+y+h+a),c=v=>Math.max(.25,Math.min(3.4,v));
        const u=worldPoisson(c(${bases[0]}*r),q),v=worldPoisson(c(${bases[1]}/r),q);hg+=u;ag+=v;p[i]+=u>v?3:u===v?1:0;p[j]+=v>u?3:u===v?1:0;}));
      out.push([hg/306,ag/306,p]);}return out;})()`);
    const sorted=sim.map(s=>s[2].slice().sort((a,b)=>b-a)),real=rows.filter(r=>r.points).map(r=>r.points);
    const shape=t=>({champion:+average(t.map(p=>p[0])).toFixed(1),fourth:+average(t.map(p=>p[3])).toFixed(1),last:+average(t.map(p=>p.at(-1))).toFixed(1),spread:+average(t.map(spread)).toFixed(1)});
    const wins=json(`fitClubs("${id}").map(c=>c[0])`).map((c,i)=>[c,sim.filter(s=>s[2][i]===Math.max(...s[2])).length/3]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([c,w])=>c+' '+w.toFixed(0)+'%');
    result[id]={matches:n,exponent,target:target.map(x=>+x.toFixed(3)),bases,simulatedGoals:[0,1].map(i=>+average(sim.map(s=>s[i])).toFixed(3)),realTable:shape(real),simulatedTable:shape(sorted),topFinish:wins};
  }
  return result;
}
module.exports={fit};
if(require.main===module)(async()=>{if(process.argv.includes('--fetch'))await collect();if(process.argv.includes('--exponents'))for(const e of [2.7,3.5,4,4.5,5,5.5]){const r=fit(e);for(const id of Object.keys(codes))console.log(e,id,JSON.stringify({bases:r[id].bases,real:r[id].realTable,simulated:r[id].simulatedTable}));}
  else console.log(JSON.stringify(fit(),null,1));})().catch(e=>{console.error(e);process.exitCode=1;});
