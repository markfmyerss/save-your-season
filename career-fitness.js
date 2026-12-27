// Career-local fitness. Entries are compact and recover lazily by calendar date,
// so bench players and the summer break require no daily updates or extra saves.
const fitnessRules = {
  balanced:{recovery:7.4, chronicRecovery:1.1, workload:23.5, chronicLoad:4, acuteCap:40, chronicCap:14, rotation:0.70},
  realistic:{recovery:7, chronicRecovery:1, workload:25.5, chronicLoad:5, acuteCap:62, chronicCap:18, rotation:0.88},
  off:null,
};
const fitnessLabels={balanced:"Balanced",realistic:"Realistic",off:"Off"};
const fitnessClamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const fitnessRound=n=>Math.round(n*10)/10;
const fitnessModeFromSave=mode=>Object.hasOwn(fitnessRules,mode)?mode:"balanced";
const careerFitnessState={
  mode:fitnessModeFromSave(restoredSeason?.fitness?.mode??initialCareerSettings?.fitness),
  players:restoredSeason?.fitness?.players??{},
};

function recoverFitnessEntry(entry, day, mode){
  if(!entry||!fitnessRules[mode])return [day,0,0,[]];
  const rules=fitnessRules[mode],elapsed=Math.max(0,day-entry[0]);
  const acute=fitnessClamp(entry[1]-elapsed*rules.recovery,0,rules.acuteCap);
  const chronic=fitnessClamp(entry[2]-elapsed*rules.chronicRecovery,0,rules.chronicCap);
  return [day,fitnessRound(acute),fitnessRound(chronic),(entry[3]??[]).filter(([date])=>date>day-14)];
}
function fitnessFromEntry(entry){return fitnessClamp(100-entry[1]-entry[2],20,100);}
function applyFitnessWorkload(entry,day,mode,minutes,role,age){
  const current=recoverFitnessEntry(entry,day,mode),rules=fitnessRules[mode];
  if(!rules||minutes<=0)return current;
  const high=["LB","RB","LWB","RWB","LM","RM","LW","RW","DM","CM","AM"].includes(role);
  const workload=(role==="GK"?.44:high?1.1:1)*(1+fitnessClamp((age-29)*.012,0,.12));
  const played=fitnessClamp(minutes,0,120)/90;
  current[1]=fitnessRound(fitnessClamp(current[1]+rules.workload*workload*played,0,rules.acuteCap));
  current[2]=fitnessRound(fitnessClamp(current[2]+rules.chronicLoad*workload*played,0,rules.chronicCap));
  const recent=current[3];
  if(recent.at(-1)?.[0]===day)recent.at(-1)[1]+=minutes;else recent.push([day,minutes]);
  return current;
}
// Piecewise linear, with no penalty for minor tiredness. The factor operates on
// player ability, not on goals directly, and never creates an injury.
function fitnessPerformanceFactor(percent){
  const anchors=[[20,.70],[50,.80],[65,.88],[75,.94],[85,.98],[95,1],[100,1]];
  const x=fitnessClamp(percent,20,100);
  for(let i=1;i<anchors.length;i++){
    const [a,fa]=anchors[i-1],[b,fb]=anchors[i];
    if(x<=b)return fa+(fb-fa)*(x-a)/(b-a);
  }
  return 1;
}
function fitnessEnabled(){return careerFitnessState.mode!=="off";}
function fitnessDay(){
  const date=atEnd&&activeTransferWindow()==="summer"?marketToday():iso(simulationDate);
  return fixtureDayNumber(date);
}
function fitnessIdentity(player,club){
  if(player?.fitnessIdentityKey)return player.fitnessIdentityKey;
  // Older outgoing loans/sales may lack the explicit origin on their CPU roster.
  const deal=player?.id&&outgoingDeals.find(d=>d.player.id===player.id&&valuationKey(d.player.name)===valuationKey(player.name));
  return deal?deal.player.fitnessIdentityKey??seasonValuationIdentity(deal.player,managedClub):seasonValuationIdentity(player,club);
}
function careerFitnessEntry(player,club,day=fitnessDay()){
  return recoverFitnessEntry(player&&careerFitnessState.players[fitnessIdentity(player,club)],day,careerFitnessState.mode);
}
function careerFitnessValue(player,club,day=fitnessDay()){
  return fitnessEnabled()&&player?fitnessFromEntry(careerFitnessEntry(player,club,day)):100;
}
function careerFitnessFactor(player,club,day=fitnessDay()){
  return fitnessPerformanceFactor(careerFitnessValue(player,club,day));
}
function compactFitnessState(day=fitnessDay()){
  // Stale, fully recovered players no longer need a saved record.
  for(const [key,entry] of Object.entries(careerFitnessState.players)){
    const recovered=recoverFitnessEntry(entry,day,careerFitnessState.mode);
    if(recovered[1]===0&&recovered[2]===0&&!recovered[3].length)delete careerFitnessState.players[key];
  }
  return careerFitnessState;
}
function fitnessKickoffSide(side,day=fitnessDay()){
  const values={};
  if(fitnessEnabled())for(const p of [...side.lineup,...side.bench])if(p)values[substitutionKey(p)]=careerFitnessValue(p,side.club,day);
  return values;
}
function kickoffFitness(side,player){return side.startFitness?.[substitutionKey(player)]??100;}
function matchPlayerFitnessFactor(side,player,minute){
  return fitnessPerformanceFactor(kickoffFitness(side,player))*matchFitness(side,player,minute);
}
function recordMatchFitness(match){
  recordMatchDiscipline(match);
  if(match.fitnessRecorded)return;
  match.fitnessRecorded=true;
  const mode=match.fitnessMode??careerFitnessState.mode;
  if(!fitnessRules[mode]||!fitnessEnabled())return;
  const day=fixtureDayNumber(match.fixture?.date??iso(simulationDate)),total=match.extraTime?120:90;
  for(const side of match.sides){
    const players=new Map();
    (side.lineup??[]).forEach((p,i)=>{if(p)players.set(substitutionKey(p),{p,start:0,end:total,role:(side.startingRoles??side.roles)?.[i]??p.position});});
    for(const sub of side.subs??[]){
      const out=players.get(substitutionKey(sub.out)),minute=fitnessClamp(sub.minute??60,0,total);
      if(out)out.end=minute;
      if(sub.in)players.set(substitutionKey(sub.in),{p:sub.in,start:minute,end:total,role:out?.role??sub.in.position});
    }
    for(const event of match.incidents??[]){
      if(event.club!==side.club||event.type==="yellow")continue;
      for(const p of players.values())if(fitnessIdentity(p.p,side.club)===event.key)p.end=Math.min(p.end,event.minute);
    }
    for(const {p,start,end,role} of players.values()){
      const minutes=end-start;if(minutes<=0)continue;
      const key=fitnessIdentity(p,side.club),age=calculatePlayerAge(valuationBirthDate(p,side.club),fixtureDateFromDay(day))??26;
      careerFitnessState.players[key]=applyFitnessWorkload(careerFitnessState.players[key],day,mode,minutes,role,age);
    }
  }
}
function rotationWeight(club,context={}){
  if(!fitnessEnabled())return 0;
  const rule=fitnessRules[careerFitnessState.mode];
  let weight=rule.rotation;
  const important=context.stage==="final"||context.stage==="semi"||context.stage==="semifinals";
  const opponent=matchModel?.references[context.opponent];
  if(important||opponent&&opponent.attack/opponent.defence>1.25)weight-=.16;
  else if(isCupCompetition(context.competition))weight+=.14;
  const today=iso(simulationDate),day=fixtureDayNumber(today);
  const soon=[...seasonFixtures,...europeanFixtures(seasonOpening),...cupFixtures(seasonOpening)]
    .some(r=>r[0]>today&&fixtureDayNumber(r[0])-day<=3&&(r[1]===club||r[2]===club));
  if(soon)weight+=.15;
  return weight;
}
function fitnessSelectionPenalty(percent,weight){
  return weight*Math.max(0,90-percent)/100;
}
function fitnessCondition(value){return value>=95?"Fresh":value>=85?"Fit":value>=75?"Slightly fatigued":value>=65?"Fatigued":value>=50?"Very fatigued":"Exhausted";}
function fitnessBadge(value){
  const badge=document.createElement("span");badge.className="fitness-badge";
  badge.dataset.condition=value<70?"low":value<85?"tired":"fit";
  badge.textContent=Math.round(value)+"%";badge.title=fitnessCondition(value);
  badge.setAttribute("aria-label","Fitness "+Math.round(value)+" percent, "+fitnessCondition(value));
  return badge;
}
function renderFitnessSettings(){
  renderAvailabilitySettings();
  const holder=document.querySelector("#fitness-settings");
  for(const button of holder.querySelectorAll("[data-fitness-mode]")){
    button.setAttribute("aria-pressed",String(button.dataset.fitnessMode===careerFitnessState.mode));
    button.disabled=Boolean(active||running);
  }
  document.querySelector("#fitness-mode-label").textContent=fitnessLabels[careerFitnessState.mode];
  document.querySelector("#fitness-settings-note").textContent=active||running?"Pause between matches to change fitness settings.":({
    balanced:"Automatic, forgiving recovery. Congested schedules may gradually tire regular starters.",
    realistic:"Slower recovery and stronger accumulated fatigue. Rotation matters more.",
    off:"Match-only fatigue. Players start every match fully recovered; switching back starts a fresh fitness record.",
  })[careerFitnessState.mode];
}
function renderFitnessCalendar(){
  renderFitnessSettings();
  const note=document.querySelector("#fitness-calendar-note");
  note.hidden=true;
  if(!fitnessEnabled()||atEnd)return;
  const roster=availableTeam(),day=fitnessDay();
  const lineup=reconciledOrder(savedTeamSheet.order,savedTeamSheet.formation,roster).slice(0,firstBench).map(id=>roster.get(id));
  const tired=lineup.filter(p=>p&&careerFitnessValue(p,managedClub,day)<85).length;
  const next=remainingManagedFixtures.filter(f=>f.date>=iso(simulationDate)&&!results.has(f.date)).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const after=next&&remainingManagedFixtures.find(f=>f.date>next.date&&!results.has(f.date));
  const tight=next&&after&&fixtureDayNumber(after.date)-fixtureDayNumber(next.date)<=3;
  if(!tired&&!tight)return;
  note.hidden=false;
  note.textContent=[tired?(`${tired} starting player${tired===1?"":"s"} below 85% fitness`):"",tight?"Next two fixtures are three days apart":""].filter(Boolean).join(" · ");
}
function renderLiveFitness(match){
  const panel=document.querySelector("#fixture-fitness");
  panel.hidden=!match||!fitnessEnabled();
  if(panel.hidden)return;
  const side=match.sides.find(s=>s.club===managedClub);
  if(!side)return;
  const minute=extraTimeMinute(match)??Math.min(90,Math.max(0,match.minute-(match.minute>matchHalfEnd(match)?match.firstStoppage??0:0)));
  const entries=side.onPitch.filter(Boolean).map(p=>[p,kickoffFitness(side,p)*matchFitness(side,p,minute)]);
  const avg=entries.reduce((sum,[,v])=>sum+v,0)/Math.max(1,entries.length);
  document.querySelector("#fixture-fitness-summary").textContent="On-pitch fitness · "+Math.round(avg)+"% average";
  if(panel.open){
    document.querySelector("#fixture-fitness-list").replaceChildren(...entries.map(([p,value])=>{
      const row=document.createElement("li"),name=document.createElement("span");
      name.textContent=p.name;row.append(name,fitnessBadge(value));tlFitnessMeter(row,value);return row;
    }));
  }
}
function renderFitnessProfile(player,club){
  const node=document.querySelector("#profile-fitness");
  node.hidden=!fitnessEnabled()||!player||club!==managedClub&&!careerFitnessState.players[fitnessIdentity(player,club)];
  if(node.hidden)return;
  const entry=careerFitnessEntry(player,club),value=fitnessFromEntry(entry),recent=entry[3].reduce((sum,[,mins])=>sum+mins,0);
  node.replaceChildren(document.createTextNode("Fitness "),fitnessBadge(value),
    document.createTextNode(" · "+recent+" simulated minutes in the last 14 days"));
}
function recommendRotation(){
  if(!fitnessEnabled())return;
  const roster=reconcileTeamOrder(),roles=formations[chosenFormation].lines.flat(),day=fitnessDay();
  let swaps=0;
  for(let i=0;i<firstBench;i++){
    const player=roster.get(teamOrder[i]);if(!player)continue;
    const tired=careerFitnessValue(player,managedClub,day);if(tired>=85)continue;
    const role=roles[i],originalFit=playerRoleFit(player,managedClub,role);
    const options=teamOrder.map((id,j)=>({p:roster.get(id),j})).filter(({p,j})=>p&&j>=firstBench)
      .map(({p,j})=>({p,j,fit:playerRoleFit(p,managedClub,role),fitness:careerFitnessValue(p,managedClub,day)}))
      .filter(x=>x.fit<=Math.max(1,originalFit)&&x.fit<=1&&x.fitness>=Math.max(85,tired+10))
      .sort((a,b)=>(playerImpact(b.p,managedClub)*fitnessPerformanceFactor(b.fitness)-.06*b.fit)
        -(playerImpact(a.p,managedClub)*fitnessPerformanceFactor(a.fitness)-.06*a.fit));
    const choice=options[0];if(!choice)continue;
    [teamOrder[i],teamOrder[choice.j]]=[teamOrder[choice.j],teamOrder[i]];swaps++;
  }
  if(swaps){manualLineupDraft=true;selectedSlot=null;}
  sheetStatus.textContent=swaps?swaps+" suggested rotation"+(swaps===1?"":"s")+". Review and save to apply.":"No rotation needed or no sufficiently fresh positional cover.";
  renderTeamSheet();
}
function initializeFitnessUI(){
  document.querySelector("#fixture-fitness").addEventListener("toggle",()=>renderLiveFitness(active));
  document.querySelector("#recommend-rotation").addEventListener("click",recommendRotation);
  document.querySelector("#squad-fitness-sort").addEventListener("change",renderSquad);
  for(const button of document.querySelectorAll("[data-fitness-mode]"))button.addEventListener("click",async()=>{
    if(active||running)return;
    const next=button.dataset.fitnessMode,old=careerFitnessState.mode;
    if(next===old)return;
    const beforePlayers=careerFitnessState.players,day=fitnessDay();
    const updated={};
    if(next!=="off"&&old!=="off")for(const [key,entry] of Object.entries(beforePlayers))updated[key]=recoverFitnessEntry(entry,day,old);
    careerFitnessState.mode=next;careerFitnessState.players=updated;
    if(!await storeSeason()){careerFitnessState.mode=old;careerFitnessState.players=beforePlayers;}
    renderFitnessCalendar();
    renderTeamSheet();renderSquad();
  });
}
