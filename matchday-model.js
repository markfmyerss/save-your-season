// These are simulation identities, not claims about real-world managers.
// Stable club preferences survive promotions and reloads without storing a random seed.
const managerStyles = {
  possession:{style:"Possession",line:"High line",width:"Wide"},
  pressing:{press:"High press",line:"High line",width:"Narrow"},
  counter:{style:"Counterattack",line:"Deep line",width:"Wide"},
  defensive:{press:"Low block",line:"Deep line",style:"Direct"},
  pragmatic:{style:"Direct",width:"Wide"}
};
const managerPreferences = {
  "Manchester City":"possession","Arsenal":"possession","Barcelona":"possession","FC Barcelona":"possession",
  "Liverpool":"pressing","Bayern Munich":"pressing","Athletic Club":"pressing",
  "Real Madrid":"counter","Brentford":"counter","Atlético Madrid":"counter",
  "Burnley":"defensive","Getafe":"defensive","Everton":"pragmatic"
};
function managerIdentity(club){
  let seed=17;
  for(const letter of club)seed=(Math.imul(seed,31)+letter.charCodeAt(0))>>>0;
  return managerPreferences[club]??Object.keys(managerStyles)[seed%5];
}
function matchTieContext(context){
  const {competition,stage,id}=context;
  if(!competition||stage==="league")return {lead:0,knockout:false,firstLeg:false};
  const state=seasonOpening[competition]??seasonOpening.cups?.[competition];
  const row=state?.fixtures.find(r=>r[4]===id);
  const legs=row?.[6]?state.fixtures.filter(r=>r[6]===row[6]):[];
  const first=row?.[7]===2&&legs.find(r=>r[7]===1);
  const score=first&&state.matches[first[4]];
  const lead=score?(score.homeGoals-score.awayGoals)*(first[1]===row[1]?1:-1):0;
  return {lead,knockout:true,firstLeg:legs.length>1&&row[7]===1};
}
function managerPlan(club,plan,opponent,lead,tie,record){
  const identity=managerIdentity(club);
  const choices={...managerStyles[identity]};
  // Defence is exposure, so lower is better. Let selection and results temper the base style.
  const relative=(plan.attack/plan.defence)/(opponent.attack/opponent.defence);
  const struggling=record?.played>=6&&record.points/record.played<1;
  if(identity==="pragmatic"){
    if(relative<.95)Object.assign(choices,{press:"Low block",style:"Counterattack"});
    else Object.assign(choices,{press:"High press",style:"Possession"});
  }
  if(relative<.76||struggling&&relative<.97){
    choices.line="Deep line";
    if(choices.press==="High press")choices.press="Balanced";
    if(relative<.68)choices.mentality="Defensive";
  }else if(relative>1.3){
    choices.mentality="Attacking";
    if(choices.press==="Low block")choices.press="Balanced";
  }
  if(tie.knockout){
    if(lead>0)Object.assign(choices,{mentality:"Defensive",line:"Deep line"});
    else if(lead<0)Object.assign(choices,{mentality:"Attacking",press:"High press"});
    else if(tie.firstLeg&&choices.mentality==="Attacking")choices.mentality="Balanced";
  }
  return normalizeTactics(choices);
}
function matchTacticsForPlans(clubs,plans,tie){
  return clubs.map((club,i)=>club===managedClub?{...careerTactics}:
    managerPlan(club,plans[i],plans[1-i],i?-tie.lead:tie.lead,tie,standings.get(club)));
}
function managerResponse(base,margin,minute,short,tie){
  const choices={...base};
  const chase=tie.firstLeg?76:tie.knockout?52:61;
  if(margin<0&&(minute>=chase||margin<=-2&&minute>=45)){
    Object.assign(choices,{mentality:"Attacking",press:"High press",line:"High line"});
    if(minute>=78)Object.assign(choices,{style:"Direct",width:"Wide"});
  }else if(margin>0&&minute>=(tie.knockout?66:72)){
    Object.assign(choices,{mentality:"Defensive",line:"Deep line",press:"Low block"});
    if(choices.style!=="Possession")choices.style="Counterattack";
  }else if(short){
    Object.assign(choices,{mentality:"Defensive",line:"Deep line",press:"Low block"});
  }else if(minute>=75&&margin===0&&!tie.knockout&&base.mentality==="Attacking"){
    choices.press="High press";
  }
  return choices;
}
function reactToMatch(match,minute,force){
  if(!match.tie||match.minute>=matchLength(match))return false;
  if(!force&&![45,52,61,66,72,75,76,78,85,91,106].includes(minute))return false;
  let changed=false;
  for(const [i,side] of match.sides.entries()){
    if(side.club===managedClub)continue;
    const other=match.sides[1-i];
    const margin=side.goals-other.goals+(i?-match.tie.lead:match.tie.lead);
    const short=side.onPitch.filter(Boolean).length<other.onPitch.filter(Boolean).length;
    const next=managerResponse(side.openingTactics,margin,minute,short,match.tie);
    if(Object.keys(tacticalOptions).every(key=>next[key]===side.tactics[key]))continue;
    side.tactics=next;
    changed=true;
    const reason=margin<0&&next.mentality==="Attacking"?"chasing a goal":short?"short-handed":
      margin>0&&next.mentality==="Defensive"?"protecting the lead":"adjusting to the score";
    const text=side.club+" · "+reason+" · "+tacticsSummary(next)+".";
    addMatchCommentary(match,"tactics",text);
    if(match.commentary)match.changes.push([matchClockMinute(match),text]);
  }
  return changed;
}

// Premier League regular-season close chase. Version each new match so a
// match already underway when this rule ships keeps its original simulation.
// During the second half a side trailing by exactly one can improve its share
// of chances by choosing Attacking; the total chance/goal hazard is unchanged.
// No adjustment to kickoff odds, other tactical ratings, or the final score.
const closeChaseVersion=1;
function closeChaseEnabledForMatch(leagueId,neutral,competition){
  return leagueId==="premier-league"&&!neutral&&competition==null;
}
function closeChaseShotMeans(match,leagueId){
  const [home,away]=match.sides;
  const h=home.mean,a=away.mean;
  if(match.closeChaseVersion!==closeChaseVersion||
    !closeChaseEnabledForMatch(leagueId,match.neutral,match.competition)||
    match.fixture?.competition||match.tie?.knockout||match.extraTime||
    match.minute<=matchHalfEnd(match)||match.minute>regulationMatchLength(match)||
    !Number.isFinite(h)||!Number.isFinite(a)||h<=0||a<=0)return [h,a];
  const difference=home.goals-away.goals;
  if(Math.abs(difference)!==1||
    match.sides[difference<0?0:1].tactics?.mentality!=="Attacking")return [h,a];
  const total=h+a,odds=h/a*(difference<0?1.30:1/1.30);
  const adjustedHome=total*odds/(1+odds);
  return [adjustedHome,total-adjustedHome];
}

// The goal hazard stays identical to goalSideForMinute. Sample an attempt first,
// then convert it with its own quality. The three quality factors average one.
function shotQuality(total){return bounded(.075+.014*total,.085,.17);}
function shotForMinute(home,away,duration,random=Math.random){
  const total=home+away;
  if(!total)return null;
  const goalRate=-Math.expm1(-total/duration);
  const quality=shotQuality(total);
  if(random()>=goalRate/quality)return null;
  const index=Number(random()>=home/total);
  const draw=random();
  const xg=quality*(draw<.4?.5:draw<.8?1:2);
  const goal=random()<xg;
  return {index,xg,goal,onTarget:goal||random()<.27};
}
// P1D: match statistics for new detailed regular league matches only.
// Calibration uses the opening seven-league sample, not a different goal model.
// Lower mean shot quality implies more attempts at the same scoring hazard.
const matchStatModelVersion=1;
const matchStatFoulFactors=Object.freeze({
  "premier-league":1.08,"la-liga":1.12,"bundesliga":1,"serie-a":1,
  "ligue-1":1.12,"championship":1,"segunda-division":1.25
});
function matchStatScope(leagueId,neutral,competition){
  return !neutral&&competition==null&&Object.hasOwn(matchStatFoulFactors,leagueId);
}
function matchStatFoulFactor(match,leagueId){
  return match.statModelVersion===matchStatModelVersion&&
    Number.isInteger(match.statSeed)&&match.statSeed>=0&&match.statSeed<=0xffffffff&&
    matchStatScope(leagueId,match.neutral,match.competition)&&
    !match.fixture?.competition&&!match.tie?.knockout&&!match.extraTime
    ?matchStatFoulFactors[leagueId]:null;
}
// Derive stat-only draws from the already sampled kickoff clock rolls. Each
// minute/channel has a separate stat draw; save/reload needs no RNG cursor.
// These draws never consume gameplay RNG (goals, cards, substitutions, market).
function matchStatHash(value){
  value=Math.imul(value^(value>>>16),0x7feb352d);
  value=Math.imul(value^(value>>>15),0x846ca68b);
  return (value^(value>>>16))>>>0;
}
function matchStatSeed(firstRoll,secondRoll){
  return matchStatHash((firstRoll*0x100000000)^matchStatHash(secondRoll*0x100000000));
}
function matchStatRandom(match,channel){
  return matchStatHash(match.statSeed^Math.imul(match.minute,0x9e3779b9)^Math.imul(channel+1,0x85ebca6b))/0x100000000;
}
// Sample a larger attempt distribution *conditional* on the existing sporting
// outcome. The original shot sampler supplies the scoring decision and side.
// A goal is always a shot. For a non-goal minute add an attempt with exactly
// the conditional mass needed for the new, lower mean chance quality. Sample
// xG with the appropriate Bayes weights given goal/miss; hence E[goals|xG]=xG,
// not decorative misses or fabricated xG. Goal/side and shared RNG are exact.
function calibratedMatchShot(match,original,home,away,duration,random=channel=>matchStatRandom(match,channel)){
  const total=home+away;
  if(!(total>0)||!(duration>0))return original;
  const goalRate=-Math.expm1(-total/duration),oldQuality=shotQuality(total);
  const oldAttempt=Math.min(1,goalRate/oldQuality);
  const scoring=oldAttempt*oldQuality;
  const quality=Math.max(oldQuality*.91,scoring);
  const attempt=Math.min(1,scoring/quality);
  if(!original&&!(oldAttempt<1&&random(0)<(attempt-oldAttempt)/(1-oldAttempt)))return null;
  const index=original?.index??Number(random(1)>=home/total);
  const goal=original?.goal??false;
  // Unconditional tier weights .4/.4/.2, factors .5/1/2, mean one.
  const first=goal ? .2 : .4*(1-.5*quality)/(1-quality);
  const second=goal ? .6 : first+.4;
  const roll=random(2),xg=quality*(roll<first ? .5 : roll<second ? 1 : 2);
  return {index,goal,xg,onTarget:goal||random(3)<.255};
}
function newMatchStats(){
  return {ball:0,shots:0,onTarget:0,xg:0,corners:0,fouls:0};
}
function ballControl(side){
  const t=side.tactics;
  return (t.style==="Possession"?9:t.style==="Counterattack"?-4:t.style==="Direct"?-3:0)
    +(t.press==="High press"?3:t.press==="Low block"?-4:0)+Math.log(Math.max(.15,side.mean))*5;
}
function trackMatchMinute(match,shot,foulFactor=null,original=shot,extraFouls=1){
  const [home,away]=match.sides;
  const share=bounded(50+ballControl(home)-ballControl(away),27,73);
  const ball=bounded(share+(Math.random()-.5)*60,0,100);
  for(const [i,side] of match.sides.entries()){
    const s=match.stats[i];
    s.ball+=i?100-ball:ball;
    if(Math.random()<(side.tactics.press==="High press"?.109:.088)*(foulFactor??extraFouls))s.fouls++;
    if(Math.random()<.026)s.corners++;
    if(shot?.index!==i)continue;
    s.shots++;s.xg+=shot.xg;s.onTarget+=Number(shot.onTarget);
    // Keep the baseline sporting RNG consumption for original attempts.
    // Newly sampled misses use stat-only randomness for their corner.
    if(!shot.goal&&(original?Math.random():matchStatRandom(match,4))<(foulFactor===null?.21:.20))s.corners++;
  }
}
function matchStatLines(match){
  const home=Math.round(match.stats[0].ball/(match.minute||1));
  return match.stats.map((s,i)=>[match.minute?(i?100-home:home):null,s.shots,s.onTarget,Number(s.xg.toFixed(2)),s.corners,s.fouls]);
}
// Regulation-time forecast, using the same one-goal-per-minute model at kickoff
// strength. No random draws, future events or substitutions enter the preview.
function matchForecast([home,away]){
  const n=97,p=-Math.expm1(-(home+away)/n),h=p*home/(home+away),a=p-h;
  let distribution=new Float64Array(2*n+1);
  distribution[n]=1;
  for(let minute=0;minute<n;minute++){
    const next=new Float64Array(2*n+1);
    for(let i=n-minute;i<=n+minute;i++){
      next[i+1]+=distribution[i]*h;
      next[i-1]+=distribution[i]*a;
      next[i]+=distribution[i]*(1-p);
    }
    distribution=next;
  }
  const win=Math.round(100*distribution.slice(n+1).reduce((x,y)=>x+y,0));
  const draw=Math.round(100*distribution[n]);
  return [win,draw,100-win-draw];
}

function performanceRating(p,margin,cleanSheet){
  const result=margin==null?0:margin>0?.23:margin<0?-.16:0;
  return bounded(6.4+result+.7*p.goals+.45*p.assists+(cleanSheet?.20:0)
    -.18*p.yellows-1.15*p.reds+.12*(p.saves??0)+(p.shotImpact??0),3,10);
}
function matchPlayerRatings(match,side){
  const end=match.extraTime?120:90;
  const players=new Map();
  function enter(player,minute){
    if(player)players.set(substitutionKey(player),{name:player.name,start:minute,end,goals:0,assists:0,yellows:0,reds:0,saves:0});
  }
  for(const player of side.lineup)enter(player,0);
  for(const sub of side.subs){
    const out=players.get(substitutionKey(sub.out));
    if(out)out.end=sub.minute;
    enter(sub.in,sub.minute);
  }
  for(const goal of match.events){
    if(goal.team!==side.club)continue;
    const scorer=players.get(substitutionKey(goal.scorer)),assist=players.get(substitutionKey(goal.assist));
    if(scorer)scorer.goals++;
    if(assist)assist.assists++;
  }
  for(const incident of match.incidents){
    if(incident.club!==side.club)continue;
    const player=[...players.values()].find(p=>p.name===incident.player);
    if(!player)continue;
    if(incident.type==="yellow")player.yellows++;
    else{
      player.end=Math.min(player.end,incident.minute);
      if(incident.type==="red")player.reds++;
    }
  }
  const against=match.sides.find(other=>other!==side).goals;
  return [...players].map(([key,p])=>{
    const minutes=p.end-p.start;
    p.saves=side.saves?.[key]??0;
    p.shotImpact=bounded(side.shotImpact?.[key]??0,-.35,.20);
    const rating=minutes>=10||p.goals||p.assists||p.reds?
      performanceRating(p,side.goals-against,against===0&&minutes>=60):null;
    return [p.name,rating==null?null:Number(rating.toFixed(2)),minutes];
  }).sort((a,b)=>b[1]-a[1]||b[2]-a[2]);
}
function matchAnalysis(match){
  const data={clubs:match.sides.map(s=>s.club),stats:matchStatLines(match),ratings:match.sides.map(side=>matchPlayerRatings(match,side))};
  if(match.sides.some(s=>s.club===managedClub)){
    data.plans=match.sides.map(s=>(s.startingFormation??s.formation)+" · "+tacticsSummary(s.openingTactics));
    data.read=tacticalRead(data.clubs,match.sides.map(s=>s.openingTactics));
    data.changes=match.changes;
  }
  return data;
}

// Explain an actual interaction in tacticalFactors, without attributing a goal to it.
function tacticalRead(clubs,plans){
  for(const [i,own] of plans.entries()){
    const other=plans[1-i],club=clubs[i],rival=clubs[1-i];
    if(own.style==="Counterattack"&&(other.line==="High line"||other.press==="High press"))
      return club+" had space to counter behind the "+rival+" press or defensive line.";
    if(own.style==="Direct"&&other.press==="High press")
      return club+" could bypass the high press from "+rival+" with direct passes.";
    if(own.style==="Possession"&&other.press==="High press")
      return rival+" pressed high to disrupt the short build-up from "+club+".";
    if(own.width==="Wide"&&other.width==="Narrow")
      return club+" had room on the wings against a narrow "+rival+" shape.";
    if(other.line==="Deep line"&&["Counterattack","Direct"].includes(own.style))
      return rival+" defended deep to limit runs in behind from "+club+".";
  }
  const press=plans.findIndex(t=>t.press==="High press");
  if(press>=0)return clubs[press]+" pressed high at the cost of extra fatigue.";
  const control=plans.findIndex(t=>t.style==="Possession");
  if(control>=0)return clubs[control]+" prioritised keeping the ball in the build-up.";
  const deep=plans.findIndex(t=>t.press==="Low block");
  if(deep>=0)return clubs[deep]+" traded attacking pressure for defensive cover with a low block.";
  return "";
}
