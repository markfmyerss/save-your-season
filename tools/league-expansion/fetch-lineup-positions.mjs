// Starting positions from ESPN match reports, for players Transfermarkt Datasets does not settle.
//   node tools/league-expansion/fetch-lineup-positions.mjs OUTPUT_DIR
import fs from 'fs';
const dir=process.argv[2];if(!dir)throw Error('Name an output folder');fs.mkdirSync(dir,{recursive:true});
const b='https://site.api.espn.com/apis/site/v2/sports/soccer/';
const get=async u=>{for(let i=0;i<4;i++){try{const r=await fetch(b+u,{signal:AbortSignal.timeout(25000)});if(r.ok)return await r.json();}catch{}await new Promise(r=>setTimeout(r,800*(i+1)));}return null;};
const comps={'por.1':['202608','202609','202610','202611','202612','202701'],'ned.1':['202608','202609','202610','202611','202612','202701'],'usa.1':['202602','202603','202604','202605','202606','202607','202608','202609','202610','202611','202612']};
for(const [c,ms] of Object.entries(comps)){
 const out=dir+'/'+c+'.json';if(fs.existsSync(out))continue;
 const ev=[];for(const m of ms)for(const e of (await get(c+'/scoreboard?limit=400&dates='+m))?.events??[])if(e.status.type.completed)ev.push([e.id,e.date.slice(0,10)]);
 const rows=[];let bad=0;const q=ev.slice();
 await Promise.all(Array.from({length:12},async()=>{while(q.length){const [id,d]=q.pop(),s=await get(c+'/summary?event='+id);if(!s?.rosters?.length){bad++;continue;}
  for(const t of s.rosters)for(const a of t.roster??[])if(a.starter)rows.push([id,d,t.team.displayName,String(a.athlete.id),a.athlete.displayName,a.position?.abbreviation??'',t.formation??'',a.formationPlace??'']);}}));
 fs.writeFileSync(out,JSON.stringify(rows));const n={};for(const r of rows)n[r[5]]=(n[r[5]]??0)+1;console.log(c,'matches',ev.length,'no lineup',bad,'starts',rows.length,JSON.stringify(n));}
