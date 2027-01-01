// Only show fixtures already played in this career. Do not infer foreign results.
function briefingResults(clubs){
  const games=[];
  function addReport(date,label){
    const m=/^(.*?) (\d+)–(\d+) (.+)$/.exec(label);
    if(m)games.push([date,m[1],m[4],+m[2],+m[3]]);
  }
  function addSeason(source){
    for(const row of source.realResults??[])games.push(row);
    for(const state of [...europeanKeys.map(key=>source[key]),...Object.values(source.cups??{})]){
      if(!state)continue;
      for(const [date,home,away,,id] of state.fixtures){
        const result=state.matches[id];
        if(result&&(clubs.includes(home)||clubs.includes(away)))
          games.push([date,home,away,result.homeGoals,result.awayGoals]);
      }
    }
  }
  addSeason(seasonOpening);
  for(const {date,label} of reports.values())addReport(date,label);
  const meetings=()=>games.filter(([,h,a])=>clubs.includes(h)&&clubs.includes(a));
  for(const archive of careerArchives.values()){
    if(meetings().length>=3)break;
    addSeason(archive);
    for(const [,date,label] of archive.matches)addReport(date,label);
  }
  const recent=games.filter(([date])=>date<iso(simulationDate)).sort((a,b)=>b[0].localeCompare(a[0]));
  return {
    meetings:recent.filter(([,h,a])=>clubs.includes(h)&&clubs.includes(a)).slice(0,3),
    form:clubs.map(club=>recent.filter(([,h,a])=>club===h||club===a).slice(0,5).reverse())
  };
}
function briefingClub(club,plan,form,rank,venue){
  const team=tlElement("div","md-team"),info=tlElement("div");
  tlClubStyle(team,club,"--md-kit");
  const record=tlElement("div","md-form");
  record.append(tlElement("span","",venue+(rank?" · "+careerLeagueName+" #"+rank:"")));
  for(const [date,h,a,hg,ag] of form){
    const margin=(hg-ag)*(club===h?1:-1);
    const letter=margin>0?"W":margin<0?"L":"D";
    const chip=tlElement("b","",letter);
    chip.dataset.form=letter;
    chip.title=date+" · "+h+" "+hg+"–"+ag+" "+a;
    chip.setAttribute("aria-label",chip.title);
    record.append(chip);
  }
  if(!form.length)record.append(tlElement("span","","No recent results"));
  info.append(tlElement("strong","",club),record,tlElement("span","",plan.formation+" · "+tacticsSummary(plan.tactics)));
  team.append(tlCrest(club),info);
  return team;
}
function briefingLineup(club,plan){
  const block=tlElement("div","md-players");
  block.append(tlElement("h4","",club+" · "+plan.formation));
  plan.lineup.forEach((player,i)=>{
    const line=tlElement("div","md-player");
    line.append(tlElement("small","",plan.roles[i]),tlElement("span","",player?.name??"Vacant"),
      tlElement("b","",player?developmentDisplay(playerImpact(player,club),player.position):"—"));
    block.append(line);
  });
  return block;
}
function renderMatchBriefing(panel,fixture){
  const {clubs,plans,rosters,means,tie}=prepareMatch(...fixtureSetup(fixture));
  const us=clubs.indexOf(managedClub),them=1-us;
  const table=rankedStandings(),{form,meetings}=briefingResults(clubs);
  const header=tlElement("div","md-heading");
  const edit=tlElement("a","button","Edit team sheet");
  edit.href="#team-sheet";
  const competition=fixture.competition?(europeanCompetitions[fixture.competition]??cupConfigs[fixture.competition]).label:careerLeagueName;
  header.append(tlElement("h3","","Match briefing · "+competition),edit);
  const teams=tlElement("div","md-pair");
  clubs.forEach((club,i)=>teams.append(briefingClub(club,plans[i],form[i],table.findIndex(r=>r.club===club)+1,cupNeutralVenue(fixture.competition,fixture.stage)?"Neutral":i?"Away":"Home")));
  const odds=matchForecast(means);
  const forecast=tlElement("div","md-forecast");
  forecast.append(tlElement("small","","90-minute forecast"));
  for(const [i,label] of [clubs[0],"Draw",clubs[1]].entries()){
    const item=tlElement("div");
    item.append(tlElement("span","",label),tlElement("b","",odds[i]+"%"));
    forecast.append(item);
  }
  const notes=tlElement("div","md-notes");
  const key=plans[them].lineup.filter(Boolean).sort((a,b)=>playerImpact(b,clubs[them])-playerImpact(a,clubs[them])).slice(0,2);
  if(key.length)notes.append(tlElement("p","","Watch for "+key.map(p=>p.name+" ("+plans[them].roles[plans[them].lineup.indexOf(p)]+")").join(" and ")+"."));
  if(tie.lead)notes.append(tlElement("p","",(tie.lead>0?clubs[0]:clubs[1])+" lead by "+Math.abs(tie.lead)+" on aggregate."));
  const warnings=[];
  for(const p of rosters[us]){
    const condition=availabilityCondition(p,managedClub,fixture.competition);
    if(condition)warnings.push(p.name+" · "+condition.label.toLowerCase());
    else if(plans[us].lineup.includes(p)&&careerFitnessValue(p,managedClub)<80)
      warnings.push(p.name+" · "+Math.round(careerFitnessValue(p,managedClub))+"% fitness");
  }
  if(warnings.length)notes.append(tlElement("p","md-warning","Squad alert · "+warnings.join(" / ")));
  const details=tlElement("details","md-details");
  details.open=Boolean(panel.querySelector("details[open]"));
  const xi=tlElement("div","md-pair");
  clubs.forEach((club,i)=>xi.append(briefingLineup(club,plans[i])));
  details.append(tlElement("summary","","Predicted lineups & head-to-head"),tlElement("p","source","Based on your saved team sheet. Form shows tracked results, newest on the right. Ratings are current overall ability."),xi,tlElement("h4","","Last meetings"));
  if(!meetings.length)details.append(tlElement("p","source","No previous meetings recorded in this career."));
  for(const [date,h,a,hg,ag] of meetings)details.append(tlElement("p","",date+" · "+h+" "+hg+"–"+ag+" "+a));
  panel.replaceChildren(header,teams,forecast,notes,details);
}
function matchStatGrid(lines){
  const grid=tlElement("div","md-stats");
  const labels=["Possession","Shots","On target","Expected goals","Corners","Fouls"];
  labels.forEach((label,i)=>{
    const cell=tlElement("div","md-stat");
    const [home,away]=lines.map(row=>row[i]);
    const format=value=>value==null?"—":i===0?value+"%":i===3?value.toFixed(2):value;
    cell.append(tlElement("b","",format(home)),tlElement("span","",label),tlElement("b","",format(away)));
    const bar=tlElement("i");
    bar.style.setProperty("--share",((home+away)?100*home/(home+away):50)+"%");
    cell.append(bar);
    grid.append(cell);
  });
  return grid;
}
function postMatchReview(data){
  const {clubs,ratings,plans,changes,stats}=data;
  const wrap=tlElement("div","md-review");
  const best=ratings.flatMap((rows,i)=>rows.map(([name,grade,minutes])=>({name,grade,minutes,club:clubs[i]})))
    .filter(p=>p.grade!=null).sort((a,b)=>b.grade-a.grade||b.minutes-a.minutes)[0];
  if(best){
    const star=tlElement("div","md-star");
    star.append(tlCrest(best.club),tlElement("small","","Player of the match"),tlElement("strong","",best.name),tlElement("b","",best.grade.toFixed(2)));
    wrap.append(star);
  }
  const [a,b]=stats;
  const control=a[0]>=b[0]?0:1,quality=a[3]>=b[3]?0:1;
  const ball=stats[control][0],gap=Math.abs(a[3]-b[3]);
  const possession=ball>=55?clubs[control]+" had "+ball+"% of possession":"Possession was evenly split";
  const chances=gap<.25?"the sides finished within 0.25 xG of each other":(ball>=55&&control===quality?"":clubs[quality]+" ")+"created the better chances ("+stats[quality][3].toFixed(2)+" xG)";
  wrap.append(tlElement("p","",possession+(ball>=55&&control!==quality&&gap>=.25?", but ":" and ")+chances+"."));
  if(data.read)wrap.append(tlElement("p","source",data.read));
  const review=tlElement("details","md-details"),players=tlElement("div","md-pair");
  review.append(tlElement("summary","","Player ratings & tactical changes"));
  for(const [i,club] of clubs.entries()){
    const group=tlElement("div","md-players");
    group.append(tlElement("h4","",club),tlElement("p","source","Started in "+plans[i]));
    for(const [name,rating,minutes] of ratings[i]){
      const row=tlElement("div","md-player");
      row.append(tlElement("small","",minutes+"′"),tlElement("span","",name),tlElement("b","",rating?.toFixed(2)??"—"));
      group.append(row);
    }
    players.append(group);
  }
  review.append(players,tlElement("p","source","Ratings reflect the result, goals, assists, clean sheets, shooting, saves and cards. Short appearances may be unrated."));
  if(changes.length)review.append(tlElement("h4","","Tactical changes"));
  for(const [clock,text] of changes)review.append(tlElement("p","",clock+" · "+text));
  wrap.append(review);
  return wrap;
}
function renderMatchCentre(id,match,data){
  const panel=document.getElementById(id);
  panel.hidden=!(match?.stats||data);
  if(panel.hidden){panel.replaceChildren();return;}
  const clubs=match?match.sides.map(side=>side.club):data.clubs;
  const palettes=clubStatPalettes(...clubs);
  for(const side of ["home","away"]){
    panel.style.setProperty("--stat-"+side,palettes[side].primary);
    panel.style.setProperty("--stat-"+side+"-accent",palettes[side].visible);
    panel.style.setProperty("--stat-"+side+"-ink",palettes[side].ink);
  }
  panel.dataset.statClash=String(palettes.clash);
  const heading=tlElement("div","md-stat-heading");
  heading.append(tlElement("strong","",clubs[0]),tlElement("small","",match?"Live stats":"Match stats"),tlElement("strong","",clubs[1]));
  panel.replaceChildren(heading,matchStatGrid(match?matchStatLines(match):data.stats));
  if(data?.ratings)panel.append(postMatchReview(data));
}
