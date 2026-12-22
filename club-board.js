// Phase 5B runtime adapter. All board records are career-local and non-punitive.
const boardHistoryLimit=14;
function boardRestore(saved){
 const r=saved?.current,valid=saved?.version===1&&r&&Number.isInteger(r.year)&&Number.isFinite(r.confidence)&&Number.isInteger(r.goal?.target)&&r.baseline?.date&&r.segment?.date&&r.review?.date&&r.league?.status;
 return {version:1,current:valid?structuredClone(r):null,history:saved?.version===1&&Array.isArray(saved.history)?saved.history.filter(h=>Number.isInteger(h?.year)).slice(-boardHistoryLimit):[]};
}
function boardSnapshot(){
 const table=rankedStandings(),row=table.find(r=>r.club===managedClub);
 return {year:seasonYear,date:activeTransferWindow()==="summer"?marketToday():iso(simulationDate),window:activeTransferWindow(),final:atEnd,club:managedClub,table,rank:row.played?table.indexOf(row)+1:null,played:row.played,points:row.points,total:2*(table.length-1)};
}
function boardPlayerRating(player,club){
 const known=careerDevelopmentState.players[developmentIdentity(player,club)]?.[0];
 if(Number.isFinite(known))return developmentDisplay(known,player.position);
 const age=calculatePlayerAge(valuationBirthDate(player,club),seasonOpening.startDate);
 const initial=initialDevelopmentAbility(marketBasedImpact(player,club),age,player.position,careerDevelopmentState.legacyBaseline);
 return developmentDisplay(openingRatingForPlayer(player,club,initial,age).ability,player.position);
}
function boardSquadStrength(club){
 const players=club===managedClub?managedPlayers():simulationSquad(club);
 const ratings=players.filter(p=>p.name).map(p=>({position:p.position,rating:boardPlayerRating(p,club)}));
 let sum=0,slots=0;
 for(const [position,count] of Object.entries({GK:1,DEF:4,MID:3,FWD:3})){
   const group=ratings.filter(p=>p.position===position).map(p=>p.rating).sort((a,b)=>b-a);
   for(let i=0;i<count;i++){sum+=group[i]??ratings.map(p=>p.rating).sort((a,b)=>b-a)[i+5]??55;slots++;}
 }
 return sum/slots;
}
function boardCompetitions(){
 const list=[];
 for(const key of europeanKeys){
   const state=seasonOpening[key],stages=Object.keys(championsStageNames);
   const progress=boardCompetitionProgress({state,club:managedClub,stages,european:true,table:state?.clubs?.includes(managedClub)?championsTable(state):[]});
   if(progress)list.push({key,label:europeanCompetitions[key].label,stages,names:championsStageNames,...progress});
 }
 for(const key of cupKeys){
   const state=seasonOpening.cups?.[key],stages=cupConfigs[key].stages;
   const progress=boardCompetitionProgress({state,club:managedClub,stages,tieWinner:cupTieWinner});
   if(progress)list.push({key,label:cupConfigs[key].label,stages,names:cupStageNames,...progress});
 }
 return list;
}
function boardBaseline(now){const {date,rank,played,points,window}=now;return {date,rank,played,points,window};}
function boardCreate(now,history){
 const squads=now.table.map(r=>({club:r.club,quality:boardSquadStrength(r.club)})).sort((a,b)=>b.quality-a.quality||a.club.localeCompare(b.club));
 const strengthRank=squads.findIndex(r=>r.club===managedClub)+1,stature=historicalClubStature(managedClub);
 const promoted=(seasonOpening.promoted??[]).includes(managedClub);
 const moved=seasonOpening.transition?.from!==undefined&&seasonOpening.transition.from!==careerLeagueId;
 const lastTable=moved?(seasonOpening.destinationPriorTable??[]):seasonOpening.ratingTable??[];
 const previousIndex=lastTable.findIndex(row=>row[0]===managedClub);
 const priorRank=(!moved?history.at(-1)?.finalRank:null)??(previousIndex>=0?previousIndex+1:null);
 const goal=boardLeagueGoal({...now,strengthRank,stature,promoted,priorRank});
 if(isSecondTierCareer&&goal.label==="Stay in the top flight")goal.label="Avoid the relegation places";
 const eligible=boardCompetitions().filter(c=>!c.eliminated&&!c.won&&c.reached<c.stages.length-1);
 // One secondary goal at most; weaker teams are judged on league survival alone.
 const c=strengthRank<=12?eligible[0]:null;
 const cup=c?{key:c.key,label:c.label,target:Math.min(c.stages.length-1,Math.max(c.reached+1,c.stages.indexOf(europeanKeys.includes(c.key)?"round16":"quarterfinals"))),status:"On track"}:null;
 if(cup){cup.stage=c.names[c.stages[cup.target]];cup.reason="Reach the "+cup.stage.toLowerCase()+"; your club is still participating.";}
 const base=boardBaseline(now);
 return {year:now.year,baseline:base,segment:base,goal,cup,confidence:65,league:boardLeagueAssessment(goal,base,now,false),review:base,reviewReason:"Objectives set",cupEvidence:cup?boardCupEvidence(c):null,finalized:false,paused:false};
}
function boardCupEvidence(c){return c?c.reached+":"+c.eliminated+":"+c.won:null;}
function boardArchive(record,history){
 if(!record)return history;
 return [...history.filter(r=>r.year!==record.year),{year:record.year,goal:record.goal.label,league:record.finalized?record.league.status:"Review paused",cup:record.cup?.status??null,confidence:record.confidence,finalRank:record.finalRank??null,date:record.review.date}].slice(-boardHistoryLimit);
}
function boardUpdate(){
 const board=clubManagementState.board,mode=clubManagementState.mode;
 let record=board.current;
 if(record&&record.year!==seasonYear){board.history=boardArchive(record,board.history);board.current=record=null;}
 if(mode==="off")return;
 if(record?.finalized)return;
 // On an ordinary day (including live-match autosaves) avoid expensive table
 // and squad recomputation. Cup evidence is keyed to actual recorded results.
 const date=activeTransferWindow()==="summer"?marketToday():iso(simulationDate);
 const windowKey=activeTransferWindow();
 const cupState=record?.cup?(seasonOpening[record.cup.key]??seasonOpening.cups?.[record.cup.key]):null;
 const stamp=cupState?Object.keys(cupState.matches).length+":"+cupState.fixtures.length+":"+(cupState.winner??""):null;
 if(record&&!record.paused&&!atEnd&&date.slice(0,7)===record.review.date.slice(0,7)&&windowKey===record.review.window&&stamp===record.cupStamp)return;
 const now=boardSnapshot();
 if(!record){if(!now.final){board.current=boardCreate(now,board.history);const key=board.current.cup?.key,state=key?(seasonOpening[key]??seasonOpening.cups?.[key]):null;board.current.cupStamp=state?Object.keys(state.matches).length+":"+state.fixtures.length+":"+(state.winner??""):null;}return;}
 const c=record.cup?boardCompetitions().find(c=>c.key===record.cup.key):null;
 const evidence=boardCupEvidence(c);record.cupStamp=stamp;
 if(record.paused){
   // Resume prospectively, retaining the fixed goal and confidence. Missed events
   // are not scored, even when a competition ended or the season closed while off.
   record.paused=false;record.segment=boardBaseline(now);record.review=boardBaseline(now);
   record.reviewReason="Tracking resumed";record.cupEvidence=evidence;
   record.league={status:"On track",reason:"Tracking resumed; results during the pause are not scored. Next checkpoint will review new progress."};
   if(c&&record.cup.status==="On track"&&(c.eliminated||c.won||c.reached>=record.cup.target)){
     record.cup.status="Review paused";record.cup.reason="Milestone occurred while tracking was off.";
   }
   if(now.final){record.finalized=true;record.finalRank=now.rank;record.league={status:"Review paused",reason:"Season ended while tracking was off."};}
   return;
 }
 const monthly=now.date.slice(0,7)!==record.review.date.slice(0,7);
 const window=now.window!==record.review.window;
 const cupChange=evidence!==record.cupEvidence;
 if(!monthly&&!window&&!cupChange&&!now.final)return;
 const league=boardLeagueAssessment(record.goal,record.segment,now,now.final);
 let cupDelta=null;
 if(c&&record.cup.status==="On track"){
   if(c.won||c.reached>=record.cup.target){record.cup.status="Achieved";record.cup.reason="Qualification for the target stage confirmed.";cupDelta="Achieved";}
   else if(c.eliminated){record.cup.status="Not met";record.cup.reason="Elimination confirmed before the target stage.";cupDelta="Not met";}
   else if(cupChange)record.cup.reason="Still competing; target stage not yet confirmed.";
 }
 // No repeated confidence rewards for ordinary days, repeated saves or multiple events on one date.
 const canMove=now.date!==record.review.date;
 if(canMove||now.final)record.confidence=boardConfidence(record.confidence,league.status,cupDelta,now.final,now.played>record.review.played);
 record.league=league;record.cupEvidence=evidence;record.review=boardBaseline(now);
 record.reviewReason=now.final?"Season-end review":cupChange?"Competition checkpoint":window?"Transfer-window transition":"Monthly review";
 if(now.final){record.finalized=true;record.finalRank=now.rank;}
}
function boardRender(){
 const card=document.getElementById("cm-board-card"),detail=document.getElementById("cm-board-details"),record=clubManagementState.board.current;
 const enabled=clubManagementState.mode!=="off"&&record?.year===seasonYear;
 card.dataset.active=String(clubManagementState.mode==="active");
 detail.hidden=!enabled;
 if(enabled&&clubManagementState.mode==="active"&&card.dataset.expandedMode!=="active")detail.open=true;
 card.dataset.expandedMode=clubManagementState.mode;
 document.getElementById("cm-board-meter-wrap").hidden=!enabled;
 cmText("cm-board-summary",enabled?record.goal.label:clubManagementState.mode==="off"?"Board tracking off":"Objectives begin next season");
 cmText("cm-board-status",enabled?record.league.status:"");
 if(!enabled)return;
 const label=record.confidence>=80?"Very confident":record.confidence>=65?"Supportive":record.confidence>=45?"Steady":record.confidence>=25?"Concerned":"Very concerned";
 cmText("cm-board-confidence",label+" · "+record.confidence+"/100");
 const meter=document.getElementById("cm-board-meter");meter.value=record.confidence;meter.setAttribute("aria-label","Board confidence: "+label);
 const list=document.getElementById("cm-board-objectives");list.replaceChildren();
 function objective(title,status,reason){const row=cmNode("div","cm-board-objective");row.append(cmNode("strong","",title),cmNode("span","cm-board-status",status),cmNode("p","",reason));list.append(row);}
 objective(record.goal.label,record.league.status,record.league.reason+" "+record.goal.reason);
 if(record.cup)objective(record.cup.label+" · "+record.cup.stage,record.cup.status,record.cup.reason);
 const total=windowDealTotals(transferDealRows().filter(r=>r.own&&r.windowKey===displayedDealWindow()));
 cmText("cm-board-finance",budgetLabel(budget)+" available transfer funds · "+budgetLabel(total.purchases/1e6)+" spent in "+dealWindowLabel(displayedDealWindow())+".");
 cmText("cm-board-review",record.reviewReason+" · "+tcDate(record.review.date)+" · Tracking began "+tcDate(record.baseline.date));
 const old=clubManagementState.board.history.at(-1);
 cmText("cm-board-history",old?careerSeasonLabel(old.year)+": "+old.goal+" · "+old.league+" · "+old.confidence+"/100 confidence":"");
}
