'use strict';
// P2A measurement: complete careers through the game's own clock (real opening
// results, fatigue, injuries, cups, transfers, rollover). Prints each final table.
//   node measure-league-balance.cjs "<club>" <seed> [seasons]
const H=require('./background-career-harness.cjs');
const [club,seed,seasons]=[process.argv[2],Number(process.argv[3]??11),Number(process.argv[4]??2)];
(async()=>{
  let t=H.unattended(H.career(club,null,undefined,seed));
  for(let y=0;y<seasons;y++){
    const {run}=t;run(`globalThis.grab=()=>JSON.stringify({league:careerLeagueId,year:seasonYear,strength:matchModel?.qualityPower,table:rankedStandings().map(r=>[r.club,r.points,r.gf,r.ga])});
      {const finish=finishSummerWindow;finishSummerWindow=function(){globalThis.grabbed??=grab();return finish();}}`);
    const raw=await H.season(t,'realistic'),s=JSON.parse(run('grabbed??grab()')),p=s.table.map(r=>r[1]),n=p.length,mean=p.reduce((a,b)=>a+b)/n;
    console.log(JSON.stringify({club,seed,...s,champion:p[0],fourth:p[3],last:p.at(-1),spreadPer38:+(Math.sqrt(p.reduce((a,x)=>a+(x-mean)**2,0)/n)/(n-1)*19).toFixed(1),goals:+(s.table.reduce((a,r)=>a+r[2],0)/(n*(n-1))).toFixed(2)}));
    t.c.reopenRaw=raw;const parsed=H.plain(run('parseSeasonSave(reopenRaw)'));t=H.unattended(H.career(null,parsed,undefined,seed+y+1));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
