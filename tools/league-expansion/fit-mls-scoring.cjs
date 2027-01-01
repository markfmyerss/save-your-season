'use strict';
// Phase B4: MLS goal bases and strength exponent, fitted to three real seasons.
//   node tools/league-expansion/fit-mls-scoring.cjs --fetch   rebuild evidence from ESPN
//   node tools/league-expansion/fit-mls-scoring.cjs           compare exponents
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),file=path.join(__dirname,'mls-scoring-evidence.json');
const average=a=>a.reduce((n,x)=>n+x,0)/a.length,spread=a=>Math.sqrt(average(a.map(x=>(x-average(a))**2)));
async function collect(){
  const seasons=[];
  for(const year of [2024,2025,2026]){
    const clubs=year===2024?29:30,games=new Map();
    for(let m=2;m<=11;m++){
      const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard?dates='+year+String(m).padStart(2,'0')+'&limit=400',{signal:AbortSignal.timeout(30000)});
      if(!r.ok)throw Error(year+'-'+m+' '+r.status);
      for(const e of (await r.json()).events??[]){
        if(e.season?.slug!=='regular-season'||e.status.type.name!=='STATUS_FULL_TIME'||/All-Star/i.test(e.name))continue;
        const side=s=>e.competitions[0].competitors.find(c=>c.homeAway===s);games.set(e.id,[side('home').team.id,side('away').team.id,+side('home').score,+side('away').score]);
      }
    }
    const points={},played={};let home=0,away=0,draws=0;
    for(const [h,a,x,y] of games.values()){home+=x;away+=y;draws+=x===y;for(const c of [h,a])played[c]=(played[c]??0)+1;points[h]=(points[h]??0)+(x>y?3:x===y?1:0);points[a]=(points[a]??0)+(y>x?3:x===y?1:0);}
    const complete=Object.values(played).every(n=>n===34);
    if(Object.keys(points).length!==clubs)throw Error('Unexpected clubs '+year);
    seasons.push({season:year,matches:games.size,homeGoals:home,awayGoals:away,draws,...(complete?{points:Object.values(points).sort((a,b)=>b-a)}:{})});
  }
  fs.writeFileSync(file,JSON.stringify({source:'ESPN regular-season finals, All-Star match excluded. Seasons ESPN returns only in part have no points.',seasons},null,1)+'\n');
}
function fit(exponent){
  const {makeContext}=require(path.join(root,'verify-career-runtime.cjs')),{run}=makeContext('Arsenal',true,null,root,'2027-01-01T18:00:00Z');
  run('initializeManagedSquad();initializeBudgets()');
  const seasons=JSON.parse(fs.readFileSync(file,'utf8')).seasons,n=seasons.reduce((s,r)=>s+r.matches,0),target=['homeGoals','awayGoals'].map(k=>seasons.reduce((s,r)=>s+r[k],0)/n);
  const out=JSON.parse(run(`(()=>{const s=mlsClubs.map(c=>worldClubStrength(c,true)),games=mlsGeneratedGames(2027),cap=v=>Math.max(.25,Math.min(3.4,v));
    const ratio=g=>Math.max(.5,Math.min(2,Math.pow(s[g.home]/s[g.away],${exponent})));
    const mean=(b,home)=>games.reduce((t,g)=>t+cap(home?b*ratio(g):b/ratio(g)),0)/510;
    const base=(target,home)=>{let lo=.2,hi=4;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(mean(m,home)<target)lo=m;else hi=m;}return Number(lo.toFixed(5));};
    const bases=[base(${target[0]},true),base(${target[1]},false)],sims=[];
    for(let y=0;y<400;y++){const p=Array(30).fill(0);let d=0;games.forEach((g,i)=>{const q=worldRandom("mlsfit"+y+":"+i),h=worldPoisson(cap(bases[0]*ratio(g)),q),a=worldPoisson(cap(bases[1]/ratio(g)),q);d+=h===a;p[g.home]+=h>a?3:h===a?1:0;p[g.away]+=a>h?3:h===a?1:0;});sims.push([p,d/510]);}
    return JSON.stringify({bases,sims});})()`));
  const shape=t=>({best:+average(t.map(p=>p[0])).toFixed(1),sixteenth:+average(t.map(p=>p[15])).toFixed(1),last:+average(t.map(p=>p.at(-1))).toFixed(1),spread:+average(t.map(spread)).toFixed(1)});
  return {exponent,target:target.map(x=>+x.toFixed(3)),bases:out.bases,draws:+average(out.sims.map(s=>s[1])).toFixed(3),realDraws:+(seasons.reduce((s,r)=>s+r.draws,0)/n).toFixed(3),
    real:shape(seasons.filter(s=>s.points&&s.points.length===30).map(s=>s.points)),simulated:shape(out.sims.map(s=>s[0].slice().sort((a,b)=>b-a)))};
}
module.exports={fit};
if(require.main===module)(async()=>{if(process.argv.includes('--fetch'))await collect();for(const e of [2.7,4.5,6,7,8,9])console.log(JSON.stringify(fit(e)));})().catch(e=>{console.error(e);process.exitCode=1;});
