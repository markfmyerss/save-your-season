// P4: derived, read-only statistical records. No invented past results, awards
// or player ratings. Older archives retain their original evidence limitations.
function p4Reports(year){
  return year===seasonYear?[...reports.values()]:(archiveForYear(year)?.matches??[]).map(m=>archivedMatchReport(m[0],year,m)).filter(Boolean);
}
function p4Identity(player,club){return player?.id?club+"\u0000"+player.id:club+"\u0000name:"+statsNameKey(player?.name??"");}
function p4Metadata(year){
  const byId=new Map(),byClub=new Map();
  for(const [club,roster] of Object.entries(careerRosters))for(const p of roster)if(p.id)byClub.set(p4Identity(p,club),p);
  for(const p of snapshot.players)if(p.id)byId.set(p.id,p);
  for(const p of archiveForYear(year)?.squad??[])if(p.id)byId.set(p.id,{...byId.get(p.id),...p});
  return (player,club)=>{
    const row=(club===managedClub?byId.get(player.id):byClub.get(p4Identity(player,club)))??player;
    return {birthDate:row.birthDate??null,position:row.position??player.position??null};
  };
}
function p4ReportStats(matches,metadata){
  const players=new Map(),games=new Map(),ratedGames=new Map(),categories={GK:"GK",LB:"DEF",CB:"DEF",RB:"DEF",LWB:"DEF",RWB:"DEF",DM:"MID",CM:"MID",AM:"MID",LM:"MID",RM:"MID",LW:"FWD",RW:"FWD",ST:"FWD",SS:"FWD"};
  function entry(p,club){
    if(!p?.name)return null;
    const key=p4Identity(p,club);
    if(!players.has(key))players.set(key,{key,id:p.id,name:p.name,club,...metadata(p,club),goals:0,assists:0,apps:0,starts:0,ratingSum:0,ratingCount:0,roles:{}});
    return players.get(key);
  }
  for(const report of matches){
    if(!report)continue;
    for(const [club,lineup] of report.lineups??[]){
      games.set(club,(games.get(club)??0)+1);
      const sheet=report.teamSheets?.[club]??(club===managedClub?report.teamSheet:null),roles=formations[sheet?.formation]?.lines.flat(),appearance=new Map();
      const ratings=report.analysis?.ratings?.[report.analysis.clubs?.indexOf(club)],grades=new Map(ratings??[]);
      if(grades.size)ratedGames.set(club,(ratedGames.get(club)??0)+1);
      const add=(player,starter,role)=>{
        const p=entry(player,club);if(!p)return;
        if(!appearance.has(p.key)){appearance.set(p.key,p);p.apps++;p.starts+=Number(starter);}
        if(role){const group=categories[role];if(group)p.roles[group]=(p.roles[group]??0)+1;}
      };
      lineup.forEach((p,i)=>add(p,true,lineup.length===11?roles?.[i]:null));
      for(const sub of sheet?.subs??[])add(sub.in,false,null);
      for(const p of appearance.values()){const grade=grades.get(p.name);if(Number.isFinite(grade)&&grade>=0&&grade<=10){p.ratingSum+=grade;p.ratingCount++;}}
    }
    for(const event of report.events??[]){
      const scorer=entry(event.scorer,event.team);if(scorer)scorer.goals++;
      const assist=entry(event.assist,event.team);if(assist)assist.assists++;
    }
  }
  for(const p of players.values()){
    p.rating=p.ratingCount?p.ratingSum/p.ratingCount:null;
    p.group=Object.entries(p.roles).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0]??p.position;
  }
  return {players:[...players.values()],games,ratedGames};
}
function p4ExpectedRatedGames(year){
  const table=p4SeasonTable(year).table,real=year===seasonYear?seasonRealResults:archiveForYear(year)?.realResults??[];
  const counts=new Map(table.map(r=>[r.club,r.played]));
  for(const [,home,away] of real)for(const club of [home,away])if(counts.has(club))counts.set(club,Math.max(0,counts.get(club)-1));
  return counts;
}
function p4AwardSelection(stats,year,expected=p4ExpectedRatedGames(year)){
  const games=club=>Math.max(stats.games.get(club)??0,expected.get(club)??0);
  const eligible=stats.players.filter(p=>expected.has(p.club)&&p.ratingCount>=Math.max(3,Math.ceil(games(p.club)*.4))).sort((a,b)=>b.rating-a.rating||b.ratingCount-a.ratingCount||b.goals+b.assists-a.goals-a.assists||a.name.localeCompare(b.name));
  const own=eligible.filter(p=>p.club===managedClub);
  const young=own.filter(p=>{const age=calculatePlayerAge(p.birthDate,year+"-07-01");return age!=null&&age>=0&&age<23;});
  const leagueCoverage=expected.size>=10&&[...expected.keys()].every(club=>(stats.ratedGames.get(club)??0)>=Math.max(3,Math.ceil(games(club)*.6)));
  const xi=[];
  for(const [group,count] of [["GK",1],["DEF",4],["MID",3],["FWD",3]])xi.push({group,count,players:leagueCoverage?eligible.filter(p=>p.group===group).slice(0,count):[]});
  return {club:own[0],young:young[0],league:leagueCoverage?eligible[0]:null,leagueCoverage,xi,eligible:eligible.length};
}
function p4SeasonTable(year){
  const table=year===seasonYear?rankedStandings():(historyTable(year)??[]).map(([club,played,wins,draws,losses,gf,ga,points])=>({club,played,wins,draws,losses,gf,ga,points}));
  const id=year===seasonYear?careerLeagueId:managedArchiveLeague(year),index=table.findIndex(r=>r.club===managedClub);
  return {year,id,table,record:table[index],rank:index+1,complete:year!==seasonYear||atEnd};
}
function p4Trophies(info){
  const state=info.year===seasonYear?seasonOpening:archiveForYear(info.year),out=[];
  const tied=info.id==="serie-a"&&info.table[0]?.points===info.table[1]?.points&&!(state?.leagueDeciders?.length&&state.leagueDeciders.every(d=>d.order));
  if(info.complete&&info.rank===1&&!tied&&info.record?.played===2*(info.table.length-1))out.push(worldLeagueDefinition(info.id).name);
  for(const cup of Object.values(state?.cups??{}))if(cup.winner===managedClub&&!isPromotionPlayoff(cup.key))out.push(cupConfigs[cup.key]?.label??cup.key);
  for(const k of europeanKeys)if(state?.[k]?.winner===managedClub)out.push(europeanCompetitions[k].label);
  return out;
}
function p4Years(){return [...new Set([...historyYears(),seasonYear])].sort((a,b)=>a-b);}
function p4RecordFrame(){
  const totals=new Map(),years=p4Years(),seasons=[],trophies=[];let biggest=null,streak=0,longest=0;
  for(const year of years){
    const info=p4SeasonTable(year);seasons.push(info);
    for(const title of p4Trophies(info))trophies.push({year,title});
    const archive=archiveForYear(year),hasHistory=year===seasonYear||Boolean(archive);
    if(!hasHistory){streak=0;continue;}
    const stats=p4ReportStats(p4Reports(year),p4Metadata(year));
    for(const p of stats.players.filter(p=>p.club===managedClub)){
      const x=totals.get(p.key)??{name:p.name,goals:0,assists:0,apps:0};
      for(const field of ["goals","assists","apps"])x[field]+=p[field];
      totals.set(p.key,x);
    }
    const rec=worldBrowseRecord(info.id,year);
    const fixtures=(rec?.fixtures??[]).filter(f=>f.score&&(f.home===managedClub||f.away===managedClub));
    const completeCoverage=fixtures.length===(info.record?.played??-1);
    if(!completeCoverage)streak=0;
    for(const f of fixtures){
      if(!f.score||f.home!==managedClub&&f.away!==managedClub)continue;
      const [gf,ga]=f.home===managedClub?f.score:[f.score[1],f.score[0]],margin=gf-ga;
      if(margin>0&&(!biggest||margin>biggest.margin||margin===biggest.margin&&gf>biggest.gf))biggest={...f,margin,gf,year};
      if(completeCoverage){streak=margin>=0?streak+1:0;longest=Math.max(longest,streak); }
    }
    if(!completeCoverage)streak=0;
  }
  const deals=transferDealRows(true).filter(d=>d.kind==="sale"&&d.own&&d.fee>0);
  const maxDeal=side=>deals.filter(d=>d.side===side).sort((a,b)=>b.fee-a.fee)[0];
  return {totals:[...totals.values()],seasons,trophies,biggest,longest,purchase:maxDeal("incoming"),sale:maxDeal("outgoing")};
}
function p4Mini(label,value,note){
  const div=p3Node("article",null,"p34-stat");div.append(p3Node("small",label,"source"),p3Node("strong",value));if(note)div.append(p3Node("small",note,"source"));return div;
}
function p4RankList(players,field){
  const rows=players.filter(p=>p[field]>0).sort((a,b)=>b[field]-a[field]||a.name.localeCompare(b.name)).slice(0,10);
  return rows.length?rows.map((p,i)=>{const row=p3Node("li",null,"p34-rank-row");row.append(p3Node("span",String(i+1)+". "+p.name),p3Node("b",p[field]));return row;}):[p3Node("li","No recorded contributions yet.","source")];
}
function renderCareerRecords(){
  const frame=p4RecordFrame(),{totals,seasons,trophies,biggest,longest,purchase,sale}=frame;
  p3El("p4-record-summary").replaceChildren(
    p4Mini("Biggest league win",biggest?biggest.home+" "+biggest.score.join("–")+" "+biggest.away:"—",biggest?.date),
    p4Mini("Longest observed unbeaten run",longest?longest+" league matches":"—"),
    p4Mini("Record signing",purchase?purchase.name:"—",purchase?feeLabel(purchase.fee):null),
    p4Mini("Record sale",sale?sale.name:"—",sale?feeLabel(sale.fee):null));
  for(const field of ["goals","assists","apps"])p3El("p4-record-"+field).replaceChildren(...p4RankList(totals,field));
  p3El("p4-trophies-count").textContent=trophies.length+(trophies.length===1?" trophy":" trophies");
  p3El("p4-trophies").replaceChildren(...(trophies.length?trophies.slice().reverse().map(t=>p4Mini(t.title,careerSeasonLabel(t.year))):[p3Node("p","No trophies recorded yet.","source")]));
  // Explicit ranks plus comparable points-per-match bars handle leagues with
  // different lengths and preserve the live-versus-final distinction.
  p3El("p4-season-chart").replaceChildren(...seasons.map(s=>{
    const row=p3Node("div",null,"p34-chart-row"),heading=p3Node("div",null,"p34-chart-label");
    heading.append(p3Node("strong",careerSeasonLabel(s.year)),p3Node("small",worldLeagueDefinition(s.id)?.name??"League","source"));
    const value=s.record?.played?s.record.points/s.record.played:null,tracks=p3Node("div",null,"p34-chart-tracks");
    const track=(ratio,kind,label)=>{const t=p3Node("div",null,"p34-chart-track"),bar=p3Node("div",null,"p34-chart-bar "+kind);bar.style.width=Math.max(0,Math.min(1,ratio))*100+"%";t.setAttribute("aria-label",label);t.append(bar);return t;};
    const rankKnown=s.rank>0&&s.record?.played>0;
    tracks.append(track(rankKnown?(s.table.length-s.rank+1)/s.table.length:0,"p34-chart-rank",rankKnown?"Rank "+s.rank+" of "+s.table.length:"No rank yet"),
      track(value==null?0:value/3,"","Points per match "+(value?.toFixed(2)??"unavailable")));
    const labels=p3Node("div",null,"p34-chart-value");labels.append(p3Node("strong",rankKnown?"#"+s.rank+" / "+s.table.length:"—"),p3Node("small",(value==null?"—":value.toFixed(2)+" PPG")+(s.complete?"":" · live"),"source"));
    row.append(heading,tracks,labels);return row;
  }));
  const year=p3El("p4-award-season"),selected=Number(year.value);year.replaceChildren(...seasons.slice().reverse().map(s=>p3Option(s.year,careerSeasonLabel(s.year)+(s.complete?"":" · provisional"))));year.value=String(p4Years().includes(selected)?selected:seasonYear);
  renderSeasonAwards();
}
function renderSeasonAwards(){
  const year=Number(p3El("p4-award-season").value)||seasonYear,stats=p4ReportStats(p4Reports(year),p4Metadata(year)),awards=p4AwardSelection(stats,year);
  const award=(title,p)=>p4Mini(title,p?.name??"Not enough rated matches",p?p.club+" · "+p.rating.toFixed(2)+" rating · "+p.ratingCount+" rated apps":null);
  p3El("p4-awards").replaceChildren(award("Club player of the season",awards.club),award("Club young player (U23)",awards.young),award("League player of the season",awards.league));
  p3El("p4-team-award").replaceChildren(...(!awards.leagueCoverage?[p3Node("p","Team of the season is unavailable until all league clubs have enough recorded match ratings.","source")]:awards.xi.map(g=>{
    const node=p3Node("section",null,"p34-award-line");node.append(p3Node("strong",{GK:"Goalkeeper",DEF:"Defence",MID:"Midfield",FWD:"Attack"}[g.group]));
    for(const p of g.players)node.append(p4Mini(p.club,p.name,p.rating.toFixed(2)+" · "+p.ratingCount+" rated apps"));
    for(let i=g.players.length;i<g.count;i++)node.append(p3Node("span","Not enough evidence","source"));
    return node;
  })));
  p3El("p4-award-coverage").textContent=(year===seasonYear&&!atEnd?"Provisional · ":"")+awards.eligible+" eligible players with recorded match ratings. Awards require ≥3 rated matches and ≥40% of the club's simulated league match count; U23 is age on 1 July, only known birth dates. Starting real matches and score-only background leagues are excluded."+(awards.leagueCoverage?"":" League-wide awards require ratings in at least 60% of simulated matches for every club, and are unavailable for this partially recorded season.");
}
p3El("p4-award-season").addEventListener("change",renderSeasonAwards);
// World news is a deterministic projection of saved facts. No fabricated
// rumors, invented manager interviews, or subjective surprise claims.
function p4NewsFrame(year){
  const today=p3Today(),current=year===seasonYear,stories=[];
  const add=(date,kind,title,detail,href,real=false,dateLabel=null)=>{if(date&&date<=today)stories.push({date,kind,title,detail,href,real,dateLabel});};
  for(const id of worldBrowseLeagues()){
    const rec=worldBrowseRecord(id,year);if(!rec?.table?.length)continue;
    const league=worldBrowseName(id),href=worldPath(id,year),played=rec.fixtures.filter(f=>f.score);
    for(const f of played){
      const [h,a]=f.score;
      // High-scoring or emphatic results, not an unsupported claim about odds.
      if(Math.abs(h-a)<3&&h+a<6)continue;
      const winner=h>a?f.home:a>h?f.away:null;
      add(f.date,"Results",winner?winner+" win "+Math.max(h,a)+"–"+Math.min(h,a):"High-scoring draw",f.home+" "+h+"–"+a+" "+f.away+" · "+league,href,f.real);
    }
    if(rec.mls){
      const leader=rec.table[0],regular=rec.mls.games,final=rec.fixtures.filter(f=>f.round==="MLS Cup"&&f.score)[0];
      if(mlsRegularComplete(rec.mls))add(worldLedgerDate(Math.max(...regular.map(g=>g.day))),"Honours",leader.club+" win the Supporters’ Shield",leader.points+" points · best MLS regular-season record",href);
      else if(current&&leader.played>0)add(today,"Standings",leader.club+" lead "+league,leader.points+" points from "+leader.played+" matches",href);
      if(rec.bracket.champion&&final)add(final.date,"Honours",rec.bracket.champion+" win MLS Cup",final.home+" "+final.score.join("–")+" "+final.away+(final.note?" · "+final.note:""),href);
      continue;
    }
    const complete=rec.table.every(r=>r.played===2*(rec.table.length-1)),leader=rec.table[0],runner=rec.table[1];
    if(complete&&(!current||atEnd)){
      const date=played.at(-1)?.date??null;
      const unresolved=id==="serie-a"&&leader.points===runner?.points&&!(rec.deciders?.length&&rec.deciders.every(d=>d.order));
      if(!unresolved)add(date,"Honours",leader.club+" finish top of "+league,leader.points+" points · "+(runner?(leader.points-runner.points)+((leader.points-runner.points)===1?" point clear":" points clear"):"final standings"),href);
    }else if(current&&leader.played>0)add(today,"Standings",leader.club+" lead "+league,leader.points+" points from "+leader.played+" matches"+(runner?" · "+runner.club+" on "+runner.points+" pts":""),href);
  }
  for(const d of transferDealRows().filter(d=>d.dateKnown&&d.date>=year+"-07-01"&&d.date<=(year+1)+"-06-30"&&(d.own||d.fee>=20000000))){
    add(d.date,"Transfers",d.kind==="loan-return"?d.name+" returns":d.kind==="release"?d.name+" leaves "+d.from:d.kind==="loan"?d.name+" joins "+d.to+" on loan":d.name+" joins "+d.to,d.from+" → "+d.to+" · "+transferDealFee(d),"#deals");
  }
  const state=current?seasonOpening:archiveForYear(year);
  for(const [key,cup] of Object.entries(state?.cups??{})){
    if(!cup.winner||isPromotionPlayoff(key))continue;
    const final=cup.fixtures.filter(r=>r[5]==="final"&&cup.matches?.[r[4]]).at(-1);
    add(final?.[0],"Honours",cup.winner+" win "+(cupConfigs[key]?.label??key),"Domestic cup winner","#cups/"+key+(current?"":"/"+year),Boolean(cup.matches?.[final?.[4]]?.real));
  }
  for(const key of europeanKeys){
    const cup=state?.[key];if(!cup?.winner)continue;
    const final=cup.fixtures?.filter(r=>r[5]==="final"&&cup.matches?.[r[4]]).at(-1);
    add(final?.[0],"Honours",cup.winner+" win "+europeanCompetitions[key].label,"European cup winner","#"+key+(current?"":"/"+year),Boolean(cup.matches?.[final?.[4]]?.real));
  }
  const moves=worldMovementFor(year)??[];
  if(moves.length){
    const date=current?today:(year+1)+"-06-30";
    for(const m of moves)add(date,"Movement",m.club+(m.reason==="relegation"?" relegated":m.reason==="automatic"||m.reason==="playoff"?" promoted":" changes division"),(worldLeagueDefinition(m.from)?.name??m.from)+" → "+(worldLeagueDefinition(m.to)?.name??m.to),m.to&&careerWorldLeagues.includes(m.to)?worldPath(m.to,current?year:year+1):worldPath(m.from,year),false,"Season end · "+careerSeasonLabel(year));
  }
  if(current){
    for(const e of clubManagementState.news.history??[])if(e.date>=year+"-07-01")add(e.date,"Club",e.title,e.detail,e.href);
  }
  {
    let total=0,wins=0;
    for(const y of p4Years()){
      for(const r of p4Reports(y)){
        const score=worldDetailedScore(r.label);if(!score||score.home!==managedClub&&score.away!==managedClub)continue;
        total++;const won=score.home===managedClub?score.score[0]>score.score[1]:score.score[1]>score.score[0];if(won)wins++;
        if(y!==year)continue;
        if([25,50,100,200,300,400,500].includes(total))add(r.date,"Club",managedClub+" reach "+total+" recorded simulated league matches","Career milestone","#records");
        if(won&&[25,50,100,200,300].includes(wins))add(r.date,"Club",managedClub+" earn their "+wins+"th recorded simulated league win","Career milestone","#records");
      }
    }
  }
  const seen=new Set();return stories.filter(s=>{const k=[s.date,s.kind,s.title,s.detail].join("|");if(seen.has(k))return false;seen.add(k);return true;}).sort((a,b)=>b.date.localeCompare(a.date)||a.kind.localeCompare(b.kind)||a.title.localeCompare(b.title));
}
let p4NewsPage=0,p4NewsCache=null;
function renderFootballNews(reset=false){
  const year=p3El("p4-news-season"),current=Number(year.value);
  if(!year.options.length||!p4Years().includes(current)){year.replaceChildren(...p4Years().reverse().map(y=>p3Option(y,careerSeasonLabel(y))));year.value=String(seasonYear);}
  const chosen=Number(year.value),type=p3El("p4-news-kind").value,stamp=chosen+"|"+p3Today()+"|"+reports.size+"|"+transferDealRows().length;
  if(reset||p4NewsCache?.stamp!==stamp){p4NewsCache={stamp,stories:p4NewsFrame(chosen)};p4NewsPage=0;}
  const stories=p4NewsCache.stories.filter(s=>type==="all"||s.kind===type),pages=Math.max(1,Math.ceil(stories.length/24));p4NewsPage=Math.min(p4NewsPage,pages-1);
  p3El("p4-news-count").textContent=stories.length+(stories.length===1?" story":" stories")+" · Page "+(p4NewsPage+1)+" of "+pages;
  p3El("p4-news-prev").disabled=p4NewsPage===0;p3El("p4-news-next").disabled=p4NewsPage>=pages-1;
  p3El("p4-news-list").replaceChildren(...(stories.length?stories.slice(p4NewsPage*24,(p4NewsPage+1)*24).map(s=>{
    const a=p3Node("a",null,"p34-news-card");a.href=s.href;a.append(p3Node("small",(s.dateLabel??s.date)+" · "+s.kind+(s.real?" · Real opening result":""),"source"),p3Node("strong",s.title),p3Node("span",s.detail,"source"));return a;
  }):[p3Node("p","No recorded events match this filter yet.","source")]));
}
p3El("p4-news-season").addEventListener("change",()=>renderFootballNews(true));
p3El("p4-news-kind").addEventListener("change",()=>{p4NewsPage=0;renderFootballNews();});
p3El("p4-news-prev").addEventListener("click",()=>{p4NewsPage--;renderFootballNews();});
p3El("p4-news-next").addEventListener("click",()=>{p4NewsPage++;renderFootballNews();});
