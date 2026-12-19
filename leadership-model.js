// Leadership and squad roles are descriptive career-local records only.
const leadershipRoles={key:"Key player",starter:"Starter",rotation:"Rotation",development:"Development",reserve:"Reserve"};
const leadershipTargets={key:.75,starter:.60,rotation:.30,development:.10,reserve:0};
const leadershipRoleValid=r=>Object.hasOwn(leadershipRoles,r);
const leadershipClamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function leadershipOrder(rows){
 return rows.slice().sort((a,b)=>leadershipScore(b)-leadershipScore(a)||a.name.localeCompare(b.name)||String(a.id).localeCompare(String(b.id)));
}
function leadershipScore(row){
 // Experience and current participation, not fictional charisma or personality.
 const age=Number.isFinite(row.age)?leadershipClamp(row.age-18,0,17):7;
 return age*.75+(row.starter?7:0)+(row.openingMember?3:0)+leadershipClamp(row.recentStarts??0,0,10)*.55;
}
function leadershipPair(rows,state){
 const ordered=leadershipOrder(rows);
 const find=ref=>ref?ordered.find(p=>p.id===ref.id):null;
 const chosenCaptain=find(state.captain),chosenVice=find(state.vice);
 const captain=chosenCaptain??ordered.find(p=>p.id!==chosenVice?.id)??chosenVice??null;
 const vice=chosenVice&&chosenVice.id!==captain?.id?chosenVice:ordered.find(p=>p.id!==captain?.id)??null;
 return {captain,vice,missingCaptain:!!state.captain&&!chosenCaptain,missingVice:!!state.vice&&!chosenVice};
}
function leadershipMatchCaptain(rows,state,onPitch){
 const pair=leadershipPair(rows,state),ids=new Set(onPitch.filter(Boolean).map(p=>p.id));
 // A named captain who is unavailable never alters the actual team selection.
 if(pair.missingCaptain&&pair.vice&&ids.has(pair.vice.id))return {player:pair.vice,temporary:true};
 if(pair.captain&&ids.has(pair.captain.id))return {player:pair.captain,temporary:pair.missingCaptain};
 if(pair.vice&&ids.has(pair.vice.id))return {player:pair.vice,temporary:true};
 const player=leadershipOrder(rows.filter(p=>ids.has(p.id)))[0]??null;
 return {player,temporary:!!player};
}
function leadershipMatchRows({players,lineup,subs,incidents,duration,club,restDays}){
 const played=new Map();
 const add=(p,start,starter)=>{if(p?.id!=null)played.set(p.id,{start,end:duration,starter});};
 for(const p of lineup)add(p,0,true);
 for(const sub of subs){
   const minute=leadershipClamp(Number(sub.minute)||0,0,duration),out=played.get(sub.out?.id);
   if(out)out.end=Math.min(out.end,minute);add(sub.in,minute,false);
 }
 for(const event of incidents){
   if(event.club!==club||!(event.type==="injury"||event.type==="red"))continue;
   const p=players.find(p=>event.key?p.key===event.key:p.name===event.player),entry=p&&played.get(p.id);
   if(entry)entry.end=Math.min(entry.end,leadershipClamp(Number(event.minute)||0,0,duration));
 }
 return players.map(p=>{
   const entry=played.get(p.id),minutes=entry?Math.max(0,entry.end-entry.start):0;
   const injured=incidents.find(e=>e.club===club&&e.type==="injury"&&(e.key?e.key===p.key:e.player===p.name));
   const opportunity=p.available||entry?Math.max(minutes,Math.min(duration,injured?leadershipClamp(Number(injured.minute)||0,0,duration):duration)*(p.fitness<70?.6:p.fitness<85||restDays<=3?.8:1)):0;
   // [player id, minutes, started, appearance, eligible opportunity minutes, available]
   return [p.id,minutes,Number(!!entry?.starter),Number(!!entry),Math.round(opportunity),Number(p.available||!!entry)];
 });
}
function leadershipEvidence(recent,id,{since=null,today}={}){
 const rows=recent.filter(m=>(!since||m.date>since)&&(!today||m.date<=today&&Date.parse(today)-Date.parse(m.date)<=60*86400000));
 const playerRows=rows.map(m=>m.players.find(p=>p[0]===id)).filter(Boolean);
 const sums=playerRows.reduce((a,p)=>({minutes:a.minutes+p[1],starts:a.starts+p[2],apps:a.apps+p[3],opportunity:a.opportunity+p[4],available:a.available+p[5],unavailable:a.unavailable+Number(!p[5])}),{minutes:0,starts:0,apps:0,opportunity:0,available:0,unavailable:0});
 return {...sums,matches:playerRows.length,share:sums.opportunity?Math.min(1,sums.minutes/sums.opportunity):null};
}
function leadershipRoleConcern(role,evidence){
 if(!leadershipRoleValid(role)||evidence.available<5||evidence.opportunity<300||evidence.share==null)return false;
 // A general tolerance allows normal rotation and congestion; no daily prompts.
 return leadershipTargets[role]>0&&evidence.share+ .12<leadershipTargets[role];
}
