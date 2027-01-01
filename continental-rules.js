// Table sporting criteria. Final deciding series are handled separately after
// the complete season; fair-play data remain unavailable.
const worldGoalDifference=r=>r.gf-r.ga;
const worldOverallOrder=(a,b)=>b.points-a.points||worldGoalDifference(b)-worldGoalDifference(a)||b.gf-a.gf||a.club.localeCompare(b.club);
function worldDomesticRank(id,rows,matches){
  if(id==="la-liga"||id==="segunda-division")return rankLaLiga(rows,matches,worldOverallOrder);
  if(id==="premier-league"){
    const groups=new Map();
    for(const r of [...rows].sort(worldOverallOrder)){const key=JSON.stringify([r.points,r.gf-r.ga,r.gf]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
    return [...groups.values()].flatMap(group=>{
      if(group.length<2)return group;
      const members=new Map(group.map(r=>[r.club,{p:0,away:0}])),pairs=new Set();
      for(const [h,a,hg,ag] of matches){if(!members.has(h)||!members.has(a))continue;const key=h+"|"+a;if(pairs.has(key))continue;pairs.add(key);members.get(h).p+=hg>ag?3:hg===ag?1:0;members.get(a).p+=ag>hg?3:ag===hg?1:0;members.get(a).away+=ag;}
      return pairs.size===group.length*(group.length-1)?group.sort((a,b)=>members.get(b.club).p-members.get(a.club).p||members.get(b.club).away-members.get(a.club).away||a.club.localeCompare(b.club)):group;
    });
  }
  if(id==="championship"){
    const groups=new Map(),awayGoals=new Map();
    for(const [h,a,hg,ag] of matches)awayGoals.set(a,(awayGoals.get(a)??0)+ag);
    for(const r of [...rows].sort(worldOverallOrder)){const key=JSON.stringify([r.points,r.gf-r.ga,r.gf]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
    return [...groups.values()].flatMap(group=>{
      if(group.length<2)return group;
      const mini=new Map(group.map(r=>[r.club,{p:0,gd:0,gf:0}])),pairs=new Set();
      for(const [h,a,hg,ag] of matches){if(!mini.has(h)||!mini.has(a))continue;const k=h+"|"+a;if(pairs.has(k))continue;pairs.add(k);const u=mini.get(h),v=mini.get(a);u.p+=hg>ag?3:hg===ag?1:0;v.p+=ag>hg?3:ag===hg?1:0;u.gd+=hg-ag;v.gd+=ag-hg;u.gf+=hg;v.gf+=ag;}
      if(pairs.size!==group.length*(group.length-1))return group;
      return group.sort((a,b)=>mini.get(b.club).p-mini.get(a.club).p||mini.get(b.club).gd-mini.get(a.club).gd||mini.get(b.club).gf-mini.get(a.club).gf||b.wins-a.wins||(awayGoals.get(b.club)??0)-(awayGoals.get(a.club)??0)||a.club.localeCompare(b.club));
    });
  }
  if(id==="liga-portugal"||id==="eredivisie")return rankPinnedLeague(id,rows,matches);
  if(!worldContinentalLeague(id))return [...rows].sort(worldOverallOrder);
  const groupBy=(list,key)=>{const m=new Map();for(const row of list){const k=key(row);if(!m.has(k))m.set(k,[]);m.get(k).push(row);}return [...m.values()];};
  const away=new Map(),awayWins=new Map();for(const [h,a,hg,ag] of matches){away.set(a,(away.get(a)??0)+ag);if(ag>hg)awayWins.set(a,(awayWins.get(a)??0)+1);}
  const pre=(a,b)=>b.points-a.points||(id==="serie-a"?0:worldGoalDifference(b)-worldGoalDifference(a))||(id==="bundesliga"?b.gf-a.gf:0);
  const same=r=>JSON.stringify([r.points,...(id==="serie-a"?[]:[worldGoalDifference(r)]),...(id==="bundesliga"?[r.gf]:[])]);
  return groupBy([...rows].sort(pre),same).flatMap(group=>{
    if(group.length===1)return group;
    const mini=new Map(group.map(r=>[r.club,{points:0,gd:0,gf:0,away:0}]));
    const pairings=new Set();
    for(const [h,a,hg,ag] of matches){
      if(!mini.has(h)||!mini.has(a))continue;
      const pair=JSON.stringify([h,a]);if(pairings.has(pair))continue;pairings.add(pair);
      const home=mini.get(h),visitor=mini.get(a);
      home.points+=hg>ag?3:hg===ag?1:0;visitor.points+=ag>hg?3:ag===hg?1:0;
      home.gd+=hg-ag;visitor.gd+=ag-hg;home.gf+=hg;visitor.gf+=ag;visitor.away+=ag;
    }
    const complete=pairings.size===group.length*(group.length-1);
    const diff=(a,b,k)=>mini.get(b.club)[k]-mini.get(a.club)[k];
    const fallback=worldOverallOrder;
    return group.sort((a,b)=>{
      if(!complete)return id==="ligue-1"?b.gf-a.gf||b.wins-a.wins||(awayWins.get(b.club)??0)-(awayWins.get(a.club)??0)||a.club.localeCompare(b.club):worldOverallOrder(a,b);
      if(id==="bundesliga")return diff(a,b,"gd")||diff(a,b,"away")||(away.get(b.club)??0)-(away.get(a.club)??0)||a.club.localeCompare(b.club);
      if(id==="ligue-1")return diff(a,b,"points")||diff(a,b,"gd")||b.gf-a.gf||b.wins-a.wins||(awayWins.get(b.club)??0)-(awayWins.get(a.club)??0)||a.club.localeCompare(b.club);
      return diff(a,b,"points")||diff(a,b,"gd")||fallback(a,b);
    });
  });
}
// Liga Portugal rules 2026/27, article 18: head-to-head points and goal
// difference, then goal difference, wins and goals. KNVB rules 2026/27: goal
// difference, goals, then head-to-head. Disciplinary points and lots are not
// tracked; an exact tie goes to the labelled modeled decider.
function rankPinnedLeague(id,rows,matches){
  const portugal=id==="liga-portugal",groups=new Map();
  for(const r of [...rows].sort(worldOverallOrder)){const key=JSON.stringify(portugal?[r.points]:[r.points,r.gf-r.ga,r.gf]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
  return [...groups.values()].flatMap(group=>{
    if(group.length<2)return group;
    const mini=new Map(group.map(r=>[r.club,{p:0,gd:0}])),pairs=new Set();
    for(const [h,a,hg,ag] of matches){
      if(!mini.has(h)||!mini.has(a))continue;
      const key=JSON.stringify([h,a]);if(pairs.has(key))continue;pairs.add(key);
      const home=mini.get(h),away=mini.get(a);
      home.p+=hg>ag?3:hg===ag?1:0;away.p+=ag>hg?3:ag===hg?1:0;home.gd+=hg-ag;away.gd+=ag-hg;
    }
    const complete=pairs.size===group.length*(group.length-1);
    return group.sort((a,b)=>{
      const direct=complete?mini.get(b.club).p-mini.get(a.club).p||mini.get(b.club).gd-mini.get(a.club).gd:0;
      return direct||(portugal?worldGoalDifference(b)-worldGoalDifference(a)||b.wins-a.wins||b.gf-a.gf:0)||a.club.localeCompare(b.club);
    });
  });
}
function worldRelegationCount(id){return id==="segunda-division"?4:id==="bundesliga"||id==="ligue-1"?2:3;}
function worldPromotionCount(id){return worldPromotionPairs[id]?3:0;}
function worldRoundDate(id,start,index){
  // Retain the English/Spanish calendar. Germany and France have 34 games
  // and a winter break; Italy also has an extra winter weekend.
  const day=new Date(start+"T00:00:00Z");
  if(worldSecondTier(id)){
    const midweeks=id==="championship"?[3,7,12,17,21,26,31,36]:[6,15,25,34];
    const prior=midweeks.filter(i=>i<index).length;
    const offset=midweeks.includes(index)?7*(index-prior-1)+3:7*(index-prior);
    day.setUTCDate(day.getUTCDate()+offset+(id==="segunda-division"&&index>=20?7:0));
    return day.toISOString().slice(0,10);
  }
  // Portugal pauses for one winter weekend, the Netherlands for two, as in 2026/27.
  const breaks=id==="liga-portugal"||id==="eredivisie"?Number(index>=4)+Number(index>=16)*(id==="eredivisie"?2:1)+Number(index>=28):worldContinentalLeague(id)?Number(index>=4)+Number(index>=15)*(id==="serie-a"?1:3)+Number(index>=28):Number(index>=4)+Number(index>=28);
  day.setUTCDate(day.getUTCDate()+7*(index+breaks));return day.toISOString().slice(0,10);
}

// A complete season may still leave a sporting dead heat. Resolve it only
// after the league/cup calendar is settled; no alphabetical qualification.
// Fair-play/coefficient data are unavailable, so the final fallback is a
// modeled score-only deciding series, explicitly labeled as such.
function leagueDecidingGroups(id,ranked,matches,uefaFinalists=[]){
  const groups=[],by=fn=>{const m=new Map();for(const r of ranked){const k=fn(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r);}return [...m.values()];};
  const mini=(rows,club)=>{
    const members=new Set(rows.map(r=>r.club));let p=0,gd=0,gfSum=0,away=0,allAway=0,awayWins=0;
    for(const [h,a,hg,ag] of matches){
      if(a===club){allAway+=ag;awayWins+=Number(ag>hg);}
      if(!members.has(h)||!members.has(a)||h!==club&&a!==club)continue;
      const gf=h===club?hg:ag,ga=h===club?ag:hg;
      p+=gf>ga?3:gf===ga?1:0;gd+=gf-ga;gfSum+=gf;if(a===club)away+=ag;
    }
    return {p,gd,gfSum,away,allAway,awayWins};
  };
  let title=null;
  if(id==="serie-a"&&ranked[0]?.points===ranked[1]?.points&&![ranked[0].club,ranked[1].club].some(c=>uefaFinalists.includes(c))){
    title=ranked.slice(0,2).map(r=>r.club);groups.push({clubs:title,kind:"Title playoff"});
  }
  for(const rows of by(r=>JSON.stringify(id==="serie-a"||id==="la-liga"||id==="segunda-division"||id==="liga-portugal"?[r.points]:id==="ligue-1"?[r.points,r.gf-r.ga]:[r.points,r.gf-r.ga,r.gf]))){
    if(rows.length<2)continue;
    const signatures=new Map();
    for(const r of rows){
      if(title?.includes(r.club))continue;
      const m=mini(rows,r.club),gd=r.gf-r.ga;
      const values=id==="bundesliga"?[m.gd,m.away,m.allAway]:id==="premier-league"?[m.p,m.away]:id==="championship"?[m.p,m.gd,m.gfSum,r.wins,m.allAway]:id==="ligue-1"?[m.p,m.gd,r.gf,r.wins,m.awayWins]:id==="liga-portugal"?[m.p,m.gd,gd,r.wins,r.gf]:[m.p,m.gd,gd,r.gf];
      const key=JSON.stringify(values);if(!signatures.has(key))signatures.set(key,[]);signatures.get(key).push(r.club);
    }
    for(const clubs of signatures.values()){
      if(clubs.length<2||!clubs.some(c=>ranked.findIndex(r=>r.club===c)<12||worldPromotionPairs[id]&&ranked.findIndex(r=>r.club===c)>=ranked.length-4))continue;
      groups.push({clubs,kind:id==="bundesliga"||id==="premier-league"?"Sporting dead-heat decider":"Modeled final tiebreak"});
    }
  }
  return groups;
}
function applyLeagueDeciders(rows,deciders=[]){
  const ranked=rows.slice();
  for(const decider of deciders.filter(d=>d.order)){
    const indices=ranked.flatMap((r,i)=>decider.clubs.includes(r.club)?[i]:[]);
    const group=new Map(indices.map(i=>[ranked[i].club,ranked[i]]));
    if(indices.length===decider.order.length)indices.forEach((i,j)=>ranked[i]=group.get(decider.order[j]));
  }
  return ranked;
}
function planLeagueDeciders(id,ranked,matches,date,uefaFinalists=[]){
  return leagueDecidingGroups(id,ranked,matches,uefaFinalists).map(({clubs,kind})=>{
    const games=[];
    // Multiway dead heats use a compact deciding round robin. Each match
    // is settled by penalties if drawn; dates are separated by 3 days.
    for(let i=0;i<clubs.length;i++)for(let j=i+1;j<clubs.length;j++){
      const day=fixtureDateFromDay(fixtureDayNumber(date)+3*(games.length+1));
      games.push({date:day,home:clubs[i],away:clubs[j]});
    }
    return {leagueId:id,clubs,kind,games};
  });
}
function advanceLeagueDeciders(deciders,date,year,strength=worldClubStrength){
  for(const d of deciders){
    if(d.order)continue;
    for(const g of d.games){
      if(g.result||g.date>date)continue;
      let [hg,ag]=worldScore(strength(g.home)*(d.kind==="Title playoff"?1:Math.pow(1.16/1.47,1/5.4)),strength(g.away),year+"|decider|"+d.leagueId+"|"+g.home+"|"+g.away);
      const shootout=hg===ag?simulateCupShootout(worldRandom(year+"|decider-pens|"+d.leagueId+"|"+g.home+"|"+g.away)):null;
      const winner=hg===ag?shootout[0]>shootout[1]?g.home:g.away:hg>ag?g.home:g.away;
      g.result={homeGoals:hg,awayGoals:ag,shootout,winner,scoreOnly:true};
    }
    if(d.games.every(g=>g.result)){
      const wins=new Map(d.clubs.map(c=>[c,0]));for(const g of d.games)wins.set(g.result.winner,wins.get(g.result.winner)+1);
      // If a modeled multiway series itself ties, use an isolated seeded draw,
      // not alphabetical order. This is not an official fair-play ranking.
      const tie=worldRandom(year+"|decider|"+d.leagueId+"|"+d.clubs.join("|"));
      const lots=new Map(d.clubs.map(c=>[c,tie()]));
      d.order=d.clubs.slice().sort((a,b)=>wins.get(b)-wins.get(a)||lots.get(b)-lots.get(a));
    }
  }
}
