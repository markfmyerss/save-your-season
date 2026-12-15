// Career-local ability and potential are simulation estimates, not published
// scouting ratings. Market values seed the starting point but never overwrite
// a player's developed ability. Compact records survive transfers and saves.
const developmentClamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const developmentRound=n=>Math.round(n*1000)/1000;
const developmentCeiling=1.52;
const existingDevelopment=restoredSeason?.development;
const careerDevelopmentState={
  legacyBaseline:existingDevelopment?.legacyBaseline??Boolean(restoredSeason),
  players:existingDevelopment?.players??{},
  applied:existingDevelopment?.applied??{},
  season:seasonYear,
  cups:existingDevelopment?.season===seasonYear?existingDevelopment.cups??{}:{},
  cupGames:existingDevelopment?.season===seasonYear?existingDevelopment.cupGames??{}:{},
};
function developmentRandom(identity,salt=""){
  let h=2166136261;
  for(const char of identity+":"+salt){h^=char.charCodeAt(0);h=Math.imul(h,16777619);}
  return (h>>>0)/4294967296;
}
function developmentAge(age,position){return age==null?null:age-(position==="GK"?3:0);}
function initialDevelopmentAbility(base,age,position,legacy=false){
  if(legacy||age==null)return developmentRound(developmentClamp(base,.60,developmentCeiling));
  const a=developmentAge(age,position);
  // Prices contain a resale premium for youngsters and a discount for older
  // players. Keep the adjustment small to preserve the calibrated league model.
  const adjustment=a<=19?-.045:a<=22?-.025:a<=25?-.01:a<=29?0:a<=33?.025:.035;
  return developmentRound(developmentClamp(base+adjustment,.60,developmentCeiling));
}
function initialDevelopmentPotential(ability,age,position,identity){
  if(age==null)return null;
  const a=developmentAge(age,position),variation=developmentRandom(identity,"potential");
  const room=a<=20?.035+.21*variation:a<=23?.025+.135*variation:
    a<=26?.012+.075*variation:a<=29?.006+.025*variation:0;
  return developmentRound(Math.min(developmentCeiling,ability+room));
}
// Presentation only. Keep the existing simulation ability scale untouched.
// Goalkeeper values are structurally lower than outfield values, so goalkeeper
// ratings use a positional display curve. Both preserve ordering within a role.
const outfieldDisplayCurve=[[.60,52],[.65,60],[.72,68],[.85,73],[.96,77],[1.04,80],[1.15,85],[1.25,89],[1.32,92],[1.42,96],[1.52,99]];
const goalkeeperDisplayCurve=[[.60,52],[.65,61],[.72,69],[.85,75],[.96,81],[1.04,84],[1.15,89],[1.25,93],[1.32,95],[1.42,97],[1.52,99]];
function developmentDisplay(rating,position){
  const curve=position==="GK"?goalkeeperDisplayCurve:outfieldDisplayCurve;
  const x=developmentClamp(rating,curve[0][0],curve.at(-1)[0]);
  for(let i=1;i<curve.length;i++){
    const [a,lo]=curve[i-1],[b,hi]=curve[i];
    if(x<=b)return Math.round(lo+(hi-lo)*(x-a)/(b-a));
  }
  return curve.at(-1)[1];
}
function playerAbilityBadge(player,club){
  const rating=developmentDisplay(playerImpact(player,club),player.position);
  const badge=document.createElement("span");
  badge.className="ability-badge";
  badge.title="Current ability: "+rating+" / 99";
  badge.setAttribute("aria-label","Ability "+rating+" out of 99");
  const label=document.createElement("small");label.textContent="OVR";
  const number=document.createElement("span");number.textContent=rating;
  badge.append(label,number);
  return badge;
}

function developmentIdentity(player,club){
  return fitnessIdentity(player,club);
}
function developmentEntry(player,club,discoverAge=false){
  if(!player?.name)return null;
  const key=developmentIdentity(player,club);
  let entry=careerDevelopmentState.players[key];
  if(!entry){
    const age=calculatePlayerAge(valuationBirthDate(player,club),seasonOpening.startDate);
    const ability=initialDevelopmentAbility(marketBasedImpact(player,club),age,player.position,careerDevelopmentState.legacyBaseline);
    entry=careerDevelopmentState.players[key]=[ability,initialDevelopmentPotential(ability,age,player.position,key),null,0,0];
  }else if(discoverAge&&entry[1]==null){
    const age=calculatePlayerAge(valuationBirthDate(player,club),activeTransferWindow()==="summer"?marketToday():iso(simulationDate));
    if(age!=null)entry[1]=initialDevelopmentPotential(entry[0],age,player.position,key);
  }
  return entry;
}
function playerDevelopmentAbility(player,club){
  return player?developmentEntry(player,club)?.[0]??marketBasedImpact(player,club):.60;
}
function developmentSeasonStep({ability,potential,age,position,share,minutes,goals,assists,coverage=1,identity,year,stalled=0}){
  const a=developmentAge(age,position);
  const confidence=developmentClamp(minutes/1800,0,1);
  const expected=({FWD:.4,MID:.23,DEF:.08})[position]??.2;
  // Goal contribution is useful evidence for outfield players only. Keeper
  // and defender development does not depend on scoring goals.
  const performance=position==="GK"||minutes<450?0:
    developmentClamp(((goals+.7*assists)/(minutes/90)-expected)*.026,-.012,.018)*confidence*(position==="DEF"?.45:1);
  const gameTime=share==null?null:developmentClamp(share,0,1);
  const path=developmentRandom(identity,"development-path");
  const annual=(developmentRandom(identity,"season-"+year)-.5)*.010;
  let change=0;
  let nextPotential=potential;
  let drought=gameTime!=null&&gameTime<.20?stalled+1:0;
  if(a==null){
    change=performance*.7+(gameTime==null?0:(gameTime-.45)*.006);
  }else if(a<=23){
    const room=Math.max(0,(potential??ability)-ability);
    const playing=gameTime==null?.55:.22+.78*gameTime;
    const rate=a<=20?.22+.18*path:.17+.15*path;
    change=room*rate*playing+performance+(annual*.6);
    // A youngster can stall, but one quiet season never destroys potential.
    if(drought>=2&&nextPotential!=null)nextPotential=Math.max(ability,nextPotential-.008);
    if(gameTime!=null&&gameTime>=.70&&performance>=.010&&nextPotential!=null)
      nextPotential=Math.min(developmentCeiling,nextPotential+.008);
  }else if(a<=27){
    const room=Math.max(0,(potential??ability)-ability);
    change=room*(.12+.12*path)*(gameTime==null?.6:gameTime)+performance*.7
      +(gameTime==null?0:(gameTime-.45)*.008)+annual;
  }else if(a<=30){
    change=-.003-.008*(1-path)+performance*.65+(gameTime==null?0:(gameTime-.5)*.010)+annual;
  }else{
    const decline=a<=33?.012+.017*(1-path):a<=36?.025+.023*(1-path):.040+.025*(1-path);
    change=-decline+performance*.42+(gameTime==null?0:(gameTime-.5)*.012)+annual;
  }
  change=developmentClamp(change*developmentClamp(coverage,.25,1),-.065,.065);
  let next=developmentClamp(ability+change,.60,developmentCeiling);
  if(a!=null&&a<=27&&nextPotential!=null&&next>ability)next=Math.min(next,Math.max(ability,nextPotential));
  // Potential means future achievable level, never lower than current ability.
  if(nextPotential!=null)nextPotential=developmentRound(Math.max(next, a!=null&&a>=30?next:nextPotential));
  next=developmentRound(next);
  return {ability:next,potential:nextPotential,change:developmentRound(next-ability),stalled:drought};
}
function developmentSaveState(nextYear){
  return nextYear&&nextYear!==careerDevelopmentState.season
    ?{...careerDevelopmentState,season:nextYear,cups:{},cupGames:{}}:careerDevelopmentState;
}
// Cup lineups are not stored in league reports. Maintain only season totals,
// independent of the fitness mode and without inventing foreign league minutes.
function recordCupDevelopment(match){
  if(match.developmentRecorded)return;
  match.developmentRecorded=true;
  for(const side of match.sides){
    const club=side.club,identities=new Map();
    careerDevelopmentState.cupGames[club]=(careerDevelopmentState.cupGames[club]??0)+1;
    const total=match.extraTime?120:90;
    for(const p of side.lineup??[])if(p)identities.set(substitutionKey(p),{p,start:0,end:total});
    for(const sub of side.subs??[]){
      const out=identities.get(substitutionKey(sub.out)),minute=developmentClamp(sub.minute??60,0,total);
      if(out)out.end=minute;
      if(sub.in)identities.set(substitutionKey(sub.in),{p:sub.in,start:minute,end:total});
    }
    for(const event of match.incidents??[])if(event.club===club&&event.type!=="yellow")
      for(const row of identities.values())if(fitnessIdentity(row.p,club)===event.key)row.end=Math.min(row.end,event.minute);
    const rows=new Map();
    for(const {p,start,end} of identities.values()){
      if(end<=start)continue;
      const key=developmentIdentity(p,club);
      developmentEntry(p,club);
      const row=careerDevelopmentState.cups[key]??=[0,0,0,club,p.name,p.position,valuationBirthDate(p,club)];
      row[0]+=end-start;row[3]=club;rows.set(substitutionKey(p),row);
    }
    for(const event of match.events??[])if(event.team===club){
      const goal=event.scorer&&rows.get(substitutionKey(event.scorer)),assist=event.assist&&rows.get(substitutionKey(event.assist));
      if(goal)goal[1]++;if(assist)assist[2]++;
    }
  }
}
function reviewDevelopmentPlayer(player,club,{age,share,minutes,goals,assists,games=0,domestic}){
  const key=developmentIdentity(player,club),entry=developmentEntry(player,club,true);
  if(!entry)return 0;
  if(entry[2]===seasonYear)return entry[3]??0;
  const cup=careerDevelopmentState.cups[key],cupGames=careerDevelopmentState.cupGames[club]??0;
  const totalMinutes=minutes+(cup?.[0]??0),totalGoals=goals+(cup?.[1]??0),totalAssists=assists+(cup?.[2]??0);
  const actualShare=domestic&&games>=6?developmentClamp(totalMinutes/Math.max(1,(games+cupGames)*90),0,1):share;
  // Live-start careers begin partway through 2026/27. Use the amount of
  // simulated season available; overseas domestic calendars are not modeled.
  const coverage=domestic?developmentClamp(games/38,.35,1):.65;
  const result=developmentSeasonStep({ability:entry[0],potential:entry[1],age,position:player.position,share:actualShare,
    minutes:totalMinutes,goals:totalGoals,assists:totalAssists,coverage,identity:key,year:seasonYear,stalled:entry[4]??0});
  careerDevelopmentState.players[key]=[result.ability,result.potential,seasonYear,result.change,result.stalled];
  return result.change;
}
function finishDevelopmentReview(){
  if(careerDevelopmentState.applied[seasonYear])return;
  // Some lower-tier cup opponents have no published value or domestic roster.
  // Their tracked minutes still inform ability, without assigning a price.
  for(const [key,row] of Object.entries(careerDevelopmentState.cups)){
    if(careerDevelopmentState.players[key]?.[2]===seasonYear)continue;
    const [,,,club,name,position,birthDate]=row;
    const p={name,position,birthDate,fitnessIdentityKey:key};
    reviewDevelopmentPlayer(p,club,{age:calculatePlayerAge(birthDate,iso(simulationDate)),share:null,
      minutes:0,goals:0,assists:0,games:0,domestic:false});
  }
  let improved=0,declined=0,stable=0;
  for(const entry of Object.values(careerDevelopmentState.players)){
    if(entry[2]!==seasonYear)continue;
    if(entry[3]>=.005)improved++;else if(entry[3]<=-.005)declined++;else stable++;
  }
  careerDevelopmentState.applied[seasonYear]={improved,declined,stable};
  // Once the annual review is stored, only the resulting ratings are needed.
  careerDevelopmentState.cups={};careerDevelopmentState.cupGames={};
}
function renderDevelopmentReview(){
  const note=document.querySelector("#season-development-review"),review=careerDevelopmentState.applied[seasonYear];
  if(!note)return;
  note.hidden=!review;
  if(review)note.textContent="Player development review · "+review.improved+" improved · "+review.declined+" declined · "+review.stable+" stable";
}
function renderDevelopmentProfile(player,club){
  const panel=document.querySelector("#profile-development");
  panel.hidden=!player;
  if(!player)return;
  const entry=developmentEntry(player,club,true);
  if(!entry){panel.hidden=true;return;}
  const [ability,potential,year,change]=entry,rating=developmentDisplay(ability,player.position);
  document.querySelector("#profile-ability").textContent=rating+" / 99";
  const trend=document.querySelector("#profile-ability-trend");
  const points=rating-developmentDisplay(ability-change,player.position);
  trend.textContent=year==null?"Starting ability estimate":(points===0?"Stable":(points>0?"+":"")+points+" points")+" · "+careerSeasonLabel(year)+" review";
  const age=calculatePlayerAge(valuationBirthDate(player,club),activeTransferWindow()==="summer"?marketToday():iso(simulationDate));
  const a=developmentAge(age,player.position),label=document.querySelector("#profile-potential");
  if(potential==null||a==null)label.textContent="Unknown";
  else if(a>=29||potential-ability<.015)label.textContent="Near peak / limited growth";
  else{
    const ceiling=developmentDisplay(potential,player.position),spread=a<=23?3:2;
    label.textContent=Math.max(rating,ceiling-spread)+"–"+Math.min(99,ceiling+spread);
  }
}
