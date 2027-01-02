// Optional, career-local injuries and disciplinary suspensions. Availability is
// applied only to the match plan; it never edits a manager's saved team sheet.
// Per-side, per-minute hazards. A booking is not an equally likely second
// booking: cautioned players moderate their challenges, and a short-handed
// side tends to play more carefully. No hard cap on exceptional dismissals.
const availabilityRules={balanced:{injury:.0015,yellow:.017,red:.00028,secondYellow:.20},realistic:{injury:.0033,yellow:.022,red:.00038,secondYellow:.25},off:null};
// Realistic cards are calibrated only for newly created, detailed regular
// league matches. Absolute per-side/minute rates (already league-aware).
// Injury rates, default Balanced and Off, cups and saved active matches keep
// their original rules. Retain cautious targets where provider red/yellow
// definitions or small samples are uncertain.
const disciplineModelVersion=1;
const realisticDisciplineProfiles=Object.freeze({
  "premier-league":Object.freeze({yellow:.0225,red:.00043,secondYellow:.25}),
  "la-liga":Object.freeze({yellow:.0250,red:.00067,secondYellow:.275}),
  "bundesliga":Object.freeze({yellow:.0200,red:.00044,secondYellow:.25}),
  "serie-a":Object.freeze({yellow:.0185,red:.00030,secondYellow:.23}),
  "ligue-1":Object.freeze({yellow:.0200,red:.00036,secondYellow:.25}),
  "championship":Object.freeze({yellow:.0210,red:.00036,secondYellow:.25}),
  "segunda-division":Object.freeze({yellow:.0295,red:.00061,secondYellow:.27}),
  // P2B: three completed seasons and 2026/27 to 31 December. Portugal also needs
  // more fouls; its shots already match, so it does not join the shot model.
  "liga-portugal":Object.freeze({yellow:.0268,red:.00078,secondYellow:.28,fouls:1.16}),
  "eredivisie":Object.freeze({yellow:.0168,red:.00046,secondYellow:.28})
});
function disciplineCalibrationScope(leagueId,neutral,competition){
  return !neutral&&competition==null&&Object.hasOwn(realisticDisciplineProfiles,leagueId);
}
function realisticDisciplineProfile(match,leagueId){
  return match.availabilityMode==="realistic"&&match.disciplineModelVersion===disciplineModelVersion&&
    disciplineCalibrationScope(leagueId,match.neutral,match.competition)&&
    !match.fixture?.competition&&!match.tie?.knockout&&!match.extraTime
      ?realisticDisciplineProfiles[leagueId]:null;
}
function availabilityCardWeight(player,booked,rules,straight=false){
  // Goalkeepers are much less exposed to ordinary tackling fouls.
  const position=player.position;
  const base=position==="GK"?.15:position==="DEF"?1.15:position==="MID"?1.10:.82;
  return base*(booked&&!straight?rules.secondYellow:1);
}
function availabilityCardPlayer(pool,booked,rules,straight=false,random=Math.random){
  const weights=pool.map(p=>availabilityCardWeight(p,booked.has(p),rules,straight));
  let choice=random()*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<pool.length;i++){choice-=weights[i];if(choice<0)return pool[i];}
  return pool[pool.length-1];
}
const careerAvailabilityState={
  mode:Object.hasOwn(availabilityRules,restoredSeason?.availability?.mode)?restoredSeason.availability.mode:initialCareerSettings?.availability??"balanced",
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
function recordAvailabilityIncident(match,side,player,type,days=0,dismissal=null){
  const minute=incidentMinute(match),clock=matchClockMinute(match),key=fitnessIdentity(player,side.club);
  const event={type,club:side.club,player:player.name,key,minute,clock,...(days?{days}:{}),...(dismissal?{dismissal}:{})};
  (match.incidents??=[]).push(event);
  const text=type==="injury"?player.name+" is injured ("+days+" day"+(days===1?"":"s")+" expected).":
    player.name+(type==="yellow"?" receives a yellow card.":dismissal==="second-yellow"?" is sent off for a second yellow card.":" is sent off.");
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
  const profile=realisticDisciplineProfile(match,typeof careerLeagueId==="undefined"?null:careerLeagueId);
  const cards=profile??rules;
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
    const leagueFactor=profile?1:typeof isSpanishCareer!=="undefined"&&isSpanishCareer&&!europeanKeys.includes(match.competition)?1.12:1;
    const draw=Math.random();
    if(draw>=(cards.red+cards.yellow)*leagueFactor)continue;
    const incidents=match.incidents??[];
    const teamCards=incidents.filter(e=>e.club===side.club&&e.type!=="injury");
    const cautions=new Set(teamCards.filter(e=>e.type==="yellow").map(e=>e.key));
    const booked=new Set(eligible.filter(p=>cautions.has(fitnessIdentity(p,side.club))));
    const ownReds=teamCards.filter(e=>e.type==="red").length;
    const reds=incidents.filter(e=>e.type==="red").length;
    // Once a team has lost a player, further reckless challenges are less
    // likely. This tapers repeat dismissals, rather than making them impossible.
    // Higher first-dismissal rates in some leagues must not make a slew
    // of reds on one team common. Stronger taper in calibrated Realistic
    // play only; after two own reds, a third is exceptional, not impossible.
    const redRestraint=profile
      ?Math.pow(.25,ownReds)*Math.pow(.40,Math.max(0,ownReds-1))*Math.pow(.85,reds-ownReds)
      :Math.pow(.52,ownReds)*Math.pow(.85,reds-ownReds);
    const straightRate=cards.red*leagueFactor*redRestraint;
    const yellowRate=cards.yellow*leagueFactor*(teamCards.length>=4?.70:1);
    const rawWeight=eligible.reduce((sum,p)=>sum+availabilityCardWeight(p,false,cards),0);
    const moderatedWeight=eligible.reduce((sum,p)=>sum+availabilityCardWeight(p,booked.has(p),cards),0);
    // Lower total foul-to-booking hazard for cautioned players, rather than
    // transferring all of the avoided bookings onto their teammates.
    const bookingRate=yellowRate*moderatedWeight/rawWeight;
    if(draw<straightRate+bookingRate){
      const straight=draw<straightRate;
      const p=availabilityCardPlayer(eligible,booked,cards,straight);
      const second=!straight&&booked.has(p);
      // After a dismissal a second caution is also less likely to become a
      // reckless challenge. Do not turn it into an extra first caution.
      if(second&&redRestraint<1&&Math.random()>=redRestraint)continue;
      const type=straight||second?"red":"yellow";
      if(type==="red"){side.onPitch[side.onPitch.indexOf(p)]=null;changed=true;}
      recordAvailabilityIncident(match,side,p,type,0,straight?"straight":second?"second-yellow":null);
    }
  }
  return changed;
}
function recordMatchDiscipline(match){
  if(match.disciplineRecorded)return;match.disciplineRecorded=true;
  if(!availabilityEnabled())return;
  const scope=availabilityScope(match.competition??match.fixture?.competition);
  const bans=suspensionRules(seasonOpening.suspensionRules)[scope==="domestic"?careerLeagueId:"uefa"];
  const sentOff=new Set((match.incidents??[]).filter(e=>e.dismissal==="second-yellow").map(e=>e.key));
  for(const event of match.incidents??[]){
    if(event.type==="injury")continue;
    const entry=careerAvailabilityState.players[event.key]??={injuryUntil:0,bans:{},yellows:{}};
    entry.bans??={};entry.yellows??={};
    if(event.type==="red"){entry.bans[scope]=(entry.bans[scope]??0)+1;continue;}
    const kept=entry.yellows[scope];
    if(bans){
      // A booking that became a red card brings that ban only. UEFA yellows are
      // wiped after the quarter-finals; a ban already earned is still served.
      if(sentOff.has(event.key))continue;
      const late=Boolean(match.afterQuarterFinals),count=(kept?.year===seasonYear&&Boolean(kept.late)===late?kept.count:0)+1;
      entry.yellows[scope]={year:seasonYear,count,...(late?{late}:{})};
      if(bans.at.includes(count)||bans.every&&count>bans.at.at(-1)&&(count-bans.at.at(-1))%bans.every===0)entry.bans[scope]=(entry.bans[scope]??0)+1;
      continue;
    }
    const previous=kept?.year===seasonYear?kept.count:0;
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
  for(const b of document.querySelectorAll("[data-availability-mode]"))b.addEventListener("click",async()=>{
    if(active||running)return;
    const mode=b.dataset.availabilityMode;if(!Object.hasOwn(availabilityRules,mode))return;
    const previous=careerAvailabilityState.mode,players=careerAvailabilityState.players;careerAvailabilityState.mode=mode;
    if(mode==="off")careerAvailabilityState.players={};
    if(!await storeSeason()){careerAvailabilityState.mode=previous;careerAvailabilityState.players=players;}
    renderAvailabilitySettings();renderTeamSheet();renderSquad();
  });
}
function renderAvailabilityIncidents(id,incidents){
  const list=document.getElementById(id);list.replaceChildren(...(incidents??[]).map(event=>{
    const row=document.createElement("li");row.textContent=event.clock+" · "+event.player+" · "+(event.type==="injury"?"Injury ("+event.days+"d)":event.type==="red"?(event.dismissal==="second-yellow"?"Red card (second yellow)":"Red card"):"Yellow card")+" · "+event.club;row.dataset.kind=event.type;return row;
  }));list.parentElement.hidden=!list.children.length;
}
