// Pure board expectations: no gameplay, random draws, player mutations or budget writes.
const boardClamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const boardOrdinal=n=>n+(n%100>=11&&n%100<=13?"th":({1:"st",2:"nd",3:"rd"}[n%10]??"th"));
function boardLeagueGoal({strengthRank,stature,rank,played,points,table,total,promoted,priorRank}){
 const n=table.length,remaining=Math.max(0,total-played);
 // Stature shifts the squad-based expectation at most two places.
 const prestige=stature>=90?2:stature>=85?1:0;
 const expected=boardClamp(Math.round(strengthRank-prestige),1,n);
 let target=expected<=2?2:expected<=5?4:expected<=8?7:expected<=12?10:expected<=15?14:n-3;
 if(promoted&&strengthRank>=n-6)target=n-3;
 // Prior finishing position is only a mild preseason signal, never a fixed demand.
 if(!played&&priorRank&&priorRank>=target+6&&target<n-3)target=Math.min(n-3,target+2);
 if(played){
   const trust=boardClamp(played/total,0,1);
   const recovery=rank>target?Math.min(rank,Math.round(rank-(rank-target)*(1-trust)*.8)):target;
   if(rank>target)target=Math.max(target,recovery);
   // A strong existing campaign warrants maintaining the position, but no sudden title mandate.
   if(rank+4<target&&played>=10)target=Math.min(target,rank+3);
   // Strictly impossible positions (ignoring tiebreaks) cannot be required.
   const best=1+table.filter(r=>r.club!==table[rank-1]?.club&&r.points>points+remaining*3).length;
   target=Math.max(target,best,rank-Math.ceil(remaining*.7));
 }
 target=boardClamp(target,1,n);
 const label=target===1?"Win the league":target===2?"Title challenge · top two":target===n-3?"Stay in the top flight":target===4?"Finish in the top four":target===7?"Finish in the top seven":"Finish "+boardOrdinal(target)+" or higher";
 return {target,label,reason:"Squad strength ranked "+boardOrdinal(strengthRank)+" of "+n+(played?"; starting position "+boardOrdinal(rank)+" with "+remaining+" league games left":"; preseason assessment")+(promoted?"; newly promoted":"")+(prestige?"; club stature factored in":"")+".",expected};
}
function boardLeagueAssessment(goal,base,now,final){
 if(final)return {status:now.rank<=goal.target?"Achieved":"Not met",reason:"Final position: "+boardOrdinal(now.rank)+"; target "+boardOrdinal(goal.target)+" or higher."};
 if(!now.played)return {status:"On track",reason:"The league season has not started."};
 const delta=now.played-base.played,improved=base.rank!=null&&now.rank<base.rank;
 const gap=now.rank-goal.target;
 const remaining=Math.max(0,now.total-now.played);
 const impossible=now.table.filter(r=>r.club!==now.club&&r.points>now.points+remaining*3).length>=goal.target;
 if(impossible)return {status:"At risk",reason:"The target is now mathematically out of reach; final review comes at season end."};
 if(gap<=-2)return {status:"Ahead",reason:"Currently "+boardOrdinal(now.rank)+", ahead of the target."};
 if(gap<=0)return {status:"On track",reason:"Currently "+boardOrdinal(now.rank)+", within the target."};
 if(delta<5||improved||gap<=2&&remaining>=6)return {status:"On track",reason:"Currently "+boardOrdinal(now.rank)+"; "+(improved?"recovery is underway":delta<5?"too little new league evidence to judge":"the target remains within reach")+"."};
 return {status:"At risk",reason:"Currently "+boardOrdinal(now.rank)+"; "+remaining+" league games remain to reach "+boardOrdinal(goal.target)+"."};
}
function boardCompetitionProgress({state,club,stages,european=false,table=[],tieWinner}){
 if(!state?.clubs?.includes(club))return null;
 let reached=-1,eliminated=false,won=state.winner===club;
 const rows=state.fixtures.filter(r=>r[1]===club||r[2]===club);
 for(const row of rows)reached=Math.max(reached,stages.indexOf(row[5]));
 if(european){
   const leagueRows=state.fixtures.filter(r=>r[5]==="league");
   if(leagueRows.length&&leagueRows.every(r=>state.matches[r[4]])){
     const rank=table.findIndex(r=>r.club===club)+1;
     if(rank>0&&rank<=8)reached=Math.max(reached,stages.indexOf("round16"));
     else if(rank<=24&&rank>8)reached=Math.max(reached,stages.indexOf("playoff"));
     else if(rank>24)eliminated=true;
   }
   for(const tie of Object.values(state.ties??{})){
     if(!tie.clubs.includes(club)||!tie.winner)continue;
     const index=stages.indexOf(tie.stage);
     if(tie.winner===club){if(index===stages.length-1)won=true;else reached=Math.max(reached,index+1);}
     else eliminated=true;
   }
 }else{
   const groups=new Map();
   for(const row of rows){if(!groups.has(row[6]))groups.set(row[6],[]);groups.get(row[6]).push(row);}
   for(const group of groups.values()){
     if(group.some(r=>!state.matches[r[4]]))continue;
     const winner=tieWinner(state,group.slice().sort((a,b)=>a[7]-b[7]));
     if(!winner)continue;
     const index=stages.indexOf(group[0][5]);
     if(winner===club){if(index===stages.length-1)won=true;else reached=Math.max(reached,index+1);}
     else eliminated=true;
   }
   // A known bye is entry into a confirmed later round, not elimination.
   if(state.byes?.includes(club)&&reached<0)reached=stages.indexOf(state.key==="copa"?"round-of-32":"third-round");
 }
 if(state.winner&&state.winner!==club)eliminated=true;
 return {reached,eliminated,won};
}
function boardConfidence(previous,league,cup,final,hasNewLeagueEvidence){
 const leagueDelta=({Ahead:4,"On track":1,"At risk":-4,Achieved:7,"Not met":-7})[league]??0;
 const cupDelta=cup==="Achieved"?2:cup==="Not met"?-2:0;
 return boardClamp(previous+boardClamp((hasNewLeagueEvidence||final?leagueDelta:0)+cupDelta,-7,7),0,100);
}
