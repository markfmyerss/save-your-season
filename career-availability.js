// Optional, career-local injuries and disciplinary suspensions. Availability is
// applied only to the match plan; it never edits a manager's saved team sheet.
const availabilityRules={balanced:{injury:.0015,yellow:.017,red:.00045},realistic:{injury:.0033,yellow:.024,red:.0007},off:null};
const careerAvailabilityState={
  mode:Object.hasOwn(availabilityRules,restoredSeason?.availability?.mode)?restoredSeason.availability.mode:"balanced",
  players:restoredSeason?.availability?.players??{},
};
function availabilityEnabled(){return Boolean(availabilityRules[careerAvailabilityState.mode]);}
function availabilityScope(competition){return europeanKeys.includes(competition)?competition:"domestic";}
function availabilityEntry(player,club,create=false){
  const key=fitnessIdentity(player,club);
  return create?(careerAvailabilityState.players[key]??={injuryUntil:0,bans:{},yellows:{}}):careerAvailabilityState.players[key];
}
function availabilityCondition(player,club,competition=null,day=fitnessDay()){
  if(!availabilityEnabled()||!player)return null;
  const entry=availabilityEntry(player,club);
  if(!entry)return null;
  const days=Math.max(0,(entry.injuryUntil??0)-day);
  if(days)return {type:"injury",label:"Injured",detail:days+" day"+(days===1?"":"s")+" remaining",days};
  const count=entry.bans?.[availabilityScope(competition)]??0;
  if(count)return {type:"suspension",label:"Suspended",detail:count+" match"+(count===1?"":"es")+" remaining",count};
  return null;
}
function nextAvailabilityCompetition(){
  return remainingManagedFixtures.find(f=>f.date>=iso(simulationDate)&&!results.has(f.date))?.competition??null;
}
function availabilityBadge(player,club,competition=nextAvailabilityCompetition()){
  const status=availabilityCondition(player,club,competition);
  if(!status)return null;
  const badge=document.createElement("span");badge.className="availability-badge";badge.dataset.kind=status.type;
  badge.textContent=status.label;badge.title=status.label+" · "+status.detail;badge.setAttribute("aria-label",badge.title);
  return badge;
}
function availableMatchRoster(roster,club,competition,day=fitnessDay()){
  return roster.filter(p=>!availabilityCondition(p,club,competition,day));
}
function serveMatchSuspensions(roster,club,competition){
  if(!availabilityEnabled())return;
  const scope=availabilityScope(competition),seen=new Set();
  for(const p of roster){
    const key=fitnessIdentity(p,club);if(seen.has(key))continue;seen.add(key);
    const e=availabilityEntry(p,club);if(e?.bans?.[scope]>0)e.bans[scope]--;
  }
}
function availabilitySaveState(year=seasonYear){
  const day=fitnessDay();
  for(const [key,e] of Object.entries(careerAvailabilityState.players)){
    for(const scope of Object.keys(e.bans??{}))if(e.bans[scope]<=0)delete e.bans[scope];
    for(const scope of Object.keys(e.yellows??{}))if(e.yellows[scope]?.year!==year)delete e.yellows[scope];
    if((e.injuryUntil??0)<=day&&!Object.keys(e.bans??{}).length&&!Object.keys(e.yellows??{}).length)delete careerAvailabilityState.players[key];
  }
  return careerAvailabilityState;
}
function incidentMinute(match){return extraTimeMinute(match)??Math.min(90,Math.max(1,match.minute-(match.minute>matchHalfEnd(match)?match.firstStoppage??0:0)));}
function recordAvailabilityIncident(match,side,player,type,days=0){
  const minute=incidentMinute(match),clock=matchClockMinute(match),key=fitnessIdentity(player,side.club);
  const event={type,club:side.club,player:player.name,key,minute,clock,...(days?{days}:{})};
  (match.incidents??=[]).push(event);
  const text=type==="injury"?player.name+" is injured ("+days+" day"+(days===1?"":"s")+" expected).":
    player.name+(type==="yellow"?" receives a yellow card.":" is sent off.");
  addMatchCommentary(match,type,text);
  return event;
}
function injuryReplacement(match,side,player,minute){
  const index=side.onPitch.indexOf(player),role=side.roles[index];
  if(index<0)return;
  const max=match.extraTime?6:5;
  const used=new Set(side.subs.flatMap(change=>[substitutionKey(change.in),substitutionKey(change.out)]));
  const windows=new Set(side.subs.map(change=>change.minute));
  const candidates=side.bench.filter(p=>p&&!used.has(substitutionKey(p))&&!side.onPitch.some(q=>substitutionKey(q)===substitutionKey(p))&&(role==="GK"?p.position==="GK":p.position!=="GK"));
  candidates.sort((a,b)=>playerRolePreference(a,side.club,role)-playerRolePreference(b,side.club,role)||playerImpact(b,side.club)-playerImpact(a,side.club));
  const substitute=side.subs.length<max&&(windows.has(minute)||windows.size<(match.extraTime?4:3))?candidates[0]:null;
  side.onPitch[index]=substitute??null;
  if(substitute){side.subs.push({in:substitute,out:player,minute});addMatchCommentary(match,"substitution",side.club+" bring on "+substitute.name+" for injured "+player.name+".");}
}
function advanceMatchAvailability(match){
  const rules=availabilityRules[match.availabilityMode??"off"];
  if(!rules||!availabilityEnabled())return false;
  if(!match.sides.every(s=>s.formation&&s.roles?.length&&s.bench))return false;
  const day=fixtureDayNumber(match.fixture?.date??iso(simulationDate));
  let changed=false;
  for(const side of match.sides){
    const pool=side.onPitch.filter(Boolean);if(!pool.length)continue;
    // Separate rare injury and card draws; fitness can modestly increase injury risk.
    const risk=1+pool.reduce((sum,p)=>sum+Math.max(0,85-kickoffFitness(side,p)),0)/Math.max(1,pool.length*50);
    if(Math.random()<rules.injury*risk){
      const p=pool[Math.floor(Math.random()*pool.length)];
      const days=Math.random()<.82?3+Math.floor(Math.random()*8):12+Math.floor(Math.random()*17);
      const e=availabilityEntry(p,side.club,true);e.injuryUntil=Math.max(e.injuryUntil??0,day+days);
      recordAvailabilityIncident(match,side,p,"injury",days);injuryReplacement(match,side,p,incidentMinute(match));changed=true;
    }
    const eligible=side.onPitch.filter(Boolean);
    if(eligible.length<8)continue;
    const draw=Math.random();
    if(draw<rules.red+rules.yellow){
      const p=eligible[Math.floor(Math.random()*eligible.length)],key=fitnessIdentity(p,side.club);
      const second=match.incidents?.some(e=>e.club===side.club&&e.key===key&&e.type==="yellow");
      const type=draw<rules.red||second?"red":"yellow";
      if(type==="red"){side.onPitch[side.onPitch.indexOf(p)]=null;changed=true;}
      recordAvailabilityIncident(match,side,p,type);
    }
  }
  return changed;
}
function recordMatchDiscipline(match){
  if(match.disciplineRecorded)return;match.disciplineRecorded=true;
  if(!availabilityEnabled())return;
  const scope=availabilityScope(match.competition??match.fixture?.competition);
  for(const event of match.incidents??[]){
    if(event.type==="injury")continue;
    const entry=careerAvailabilityState.players[event.key]??={injuryUntil:0,bans:{},yellows:{}};
    entry.bans??={};entry.yellows??={};
    if(event.type==="red"){entry.bans[scope]=(entry.bans[scope]??0)+1;continue;}
    const previous=entry.yellows[scope]?.year===seasonYear?entry.yellows[scope].count:0;
    const count=previous+1,threshold=scope==="domestic"?5:3;
    entry.yellows[scope]={year:seasonYear,count};
    if(count%threshold===0)entry.bans[scope]=(entry.bans[scope]??0)+1;
  }
}
function renderAvailabilitySettings(){
  const mode=careerAvailabilityState.mode;
  document.querySelector("#availability-mode-label").textContent=mode[0].toUpperCase()+mode.slice(1);
  for(const b of document.querySelectorAll("[data-availability-mode]")){b.setAttribute("aria-pressed",String(b.dataset.availabilityMode===mode));b.disabled=Boolean(active||running);}
  const note=document.querySelector("#availability-calendar-note");
  const statuses=managedPlayers().map(p=>availabilityCondition(p,managedClub,nextAvailabilityCompetition())).filter(Boolean);
  const injuries=statuses.filter(s=>s.type==="injury").length,bans=statuses.filter(s=>s.type==="suspension").length;
  note.hidden=!statuses.length;note.textContent=[injuries?injuries+" injured":"",bans?bans+" suspended for the next match":""].filter(Boolean).join(" · ");
}
function initializeAvailabilityUI(){
  for(const b of document.querySelectorAll("[data-availability-mode]"))b.addEventListener("click",()=>{
    if(active||running)return;
    const mode=b.dataset.availabilityMode;if(!Object.hasOwn(availabilityRules,mode))return;
    const previous=careerAvailabilityState.mode,players=careerAvailabilityState.players;careerAvailabilityState.mode=mode;
    if(mode==="off")careerAvailabilityState.players={};
    if(!storeSeason()){careerAvailabilityState.mode=previous;careerAvailabilityState.players=players;}
    renderAvailabilitySettings();renderTeamSheet();renderSquad();
  });
}
function renderAvailabilityIncidents(id,incidents){
  const list=document.getElementById(id);list.replaceChildren(...(incidents??[]).map(event=>{
    const row=document.createElement("li");row.textContent=event.clock+" · "+event.player+" · "+(event.type==="injury"?"Injury ("+event.days+"d)":event.type==="red"?"Red card":"Yellow card")+" · "+event.club;row.dataset.kind=event.type;return row;
  }));list.parentElement.hidden=!list.children.length;
}
