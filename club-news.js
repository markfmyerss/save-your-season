// Career-local inbox: current actions are derived, never persisted as pending.
// Historical observations are bounded and optional. No simulation or RNG changes.
const newsLimit=60,newsFactLimit=240;
const newsDateValid=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d));
const newsHrefValid=h=>typeof h==="string"&&/^#(?:offers(?:\/loans)?|deals|squad(?:\/academy)?|squad-player\/[^/]+\/roster|club-hub|team-sheet|review|calendar|cups(?:\/[a-z]+(?:\/\d{4})?)?|(?:champions|europa|conference)(?:\/\d{4})?)$/.test(h);
function newsValidEvent(e){return e&&typeof e.id==="string"&&e.id.length<=400&&newsDateValid(e.date)&&typeof e.kind==="string"&&typeof e.title==="string"&&typeof e.detail==="string"&&newsHrefValid(e.href);}
function newsRestore(saved){
 const valid=saved?.version===1,baseline=valid?saved.baseline:null;
 return {version:1,history:valid&&Array.isArray(saved.history)?saved.history.filter(newsValidEvent).slice(0,newsLimit).map(e=>({id:e.id,date:e.date,kind:e.kind.slice(0,64),title:e.title.slice(0,180),detail:e.detail.slice(0,600),href:e.href})):[],
 baseline:baseline&&Number.isInteger(baseline.year)&&Array.isArray(baseline.keys)&&Array.isArray(baseline.injuries)?{
   year:baseline.year,keys:baseline.keys.filter(k=>typeof k==="string"&&k.length<=400).slice(0,newsFactLimit),
   injuries:baseline.injuries.filter(i=>i&&typeof i.id==="string"&&Number.isFinite(i.until)&&typeof i.name==="string"&&newsHrefValid(i.href)).slice(0,100),
   availability:Boolean(baseline.availability),roster:Array.isArray(baseline.roster)?baseline.roster.filter(k=>typeof k==="string").slice(0,100):[]
 }:null};
}
function newsAdvance(state,frame){
 const next=newsRestore(state);
 if(frame.mode==="off"){next.baseline=null;return next;}
 const facts=frame.facts.filter(newsValidEvent).slice(0,newsFactLimit);
 const prior=next.baseline;
 const baseline={year:frame.year,keys:facts.map(e=>e.id),injuries:frame.injuries.slice(0,100),availability:frame.availability,roster:frame.roster.slice(0,100)};
 next.baseline=baseline;
 if(!prior)return next; // old saves and resuming Off: no invented historical arrivals.
 const old=new Set(prior.keys),known=new Set(next.history.map(e=>e.id)),events=[];
 for(const e of facts){
   // Joining a newly drawn competition or inheriting an opening round is not a qualification event.
   if(prior.year!==frame.year&&e.kind==="Competition")continue;
   if(!old.has(e.id)&&!known.has(e.id)){events.push(e);known.add(e.id);}
 }
 if(prior.availability&&frame.availability){
   const current=new Set(frame.injuries.map(i=>i.id)),roster=new Set(frame.roster);
   for(const i of prior.injuries)if(i.until<=frame.day&&roster.has(i.id)&&!current.has(i.id)){
     const id="recovery:"+i.id+":"+i.until;
     if(!known.has(id)){events.push({id,date:frame.date,kind:"Availability",title:i.name+" · Injury period ends",detail:"The recorded injury period has ended. Match fitness and suspensions still determine availability.",href:i.href});known.add(id);}
   }
 }
 // Stable newest-first order and IDs, with no expanding read/unread ledger.
 next.history=[...events.reverse(),...next.history].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,newsLimit);
 return next;
}
const newsPlayerHref=id=>"#squad-player/"+encodeURIComponent(id)+"/roster";
let newsCompetitionCache=null;
function newsCompetitions(){
 const states=[...europeanKeys.map(k=>seasonOpening[k]),...cupKeys.map(k=>seasonOpening.cups?.[k])];
 const stamp=seasonYear+"|"+states.map(c=>c?[c.fixtures.length,Object.keys(c.matches).length,c.winner??"",Object.values(c.ties??{}).filter(t=>t.winner).length].join(":"):"-").join("|");
 if(newsCompetitionCache?.stamp!==stamp)newsCompetitionCache={stamp,list:boardCompetitions()};
 return newsCompetitionCache.list;
}
function newsFrame(){
 const mode=clubManagementState.mode;
 if(mode==="off")return {mode};
 const date=marketToday(),year=seasonYear,players=managedPlayers(),facts=[];
 const add=(id,kind,title,detail,href,when=date)=>facts.push({id,date:when,kind,title,detail,href});
 // Only known, completed career transfers; undated legacy records stay in the original deal history.
 for(const d of transferDealRows(true).filter(r=>r.own&&r.dateKnown&&r.date<=date&&r.date>=seasonOpening.startDate).sort(compareRecentDeals).slice(0,100)){
   const kind=d.kind==="loan-return"?"Loan return":d.kind==="loan"?"Loan":d.side==="incoming"?"Signing":"Sale";
   const key=JSON.stringify([d.sequence,d.date,d.name,d.from,d.to,d.kind]);
   add("deal:"+key,"Transfer",kind+" · "+d.name,d.from+" → "+d.to+" · "+transferDealFee(d),"#deals",d.date);
 }
 // Accepted offers are already represented by their completed deal. Pending ones are live actions only.
 for(const o of transferMarketState.offers.filter(o=>["rejected","withdrawn","expired","player declined"].includes(o.status)&&o.date>=seasonOpening.startDate&&o.date<=date).slice(-70)){
   add("offer:"+o.id+":"+o.status,"Transfer offer",o.playerName+" · Offer "+o.status,o.club+" · "+(o.kind==="loan"?"Loan":"Permanent transfer"),"#offers");
 }
 const b=clubManagementState.board.current;
 if(b?.year===year){
   if(b.finalized&&b.league.status!=="Review paused")add("board-final:"+year,"Board","Season-end board review",b.goal.label+" · "+b.league.status+" · Confidence "+b.confidence+"/100","#club-hub",b.review.date);
   else if(!b.paused&&["Achieved","Not met"].includes(b.cup?.status))add("board-cup:"+year+":"+b.cup.key+":"+b.cup.status,"Board",b.cup.label+" objective "+b.cup.status.toLowerCase(),b.cup.reason,"#club-hub",b.review.date);
 }
 for(const c of newsCompetitions()){
   // Terminal states are mutually exclusive with advancement in this observation.
   const href=europeanKeys.includes(c.key)?"#"+c.key+"/"+year:"#cups/"+c.key+"/"+year,stage=c.names[c.stages[c.reached]];
   if(c.won)add("cup:"+year+":"+c.key+":won","Competition",c.label+" winners",managedClub+" have won the competition.",href);
   else if(c.eliminated)add("cup:"+year+":"+c.key+":out","Competition",c.label+" exit",managedClub+" have been eliminated"+(stage?" at the "+stage.toLowerCase()+" stage":"")+".",href);
   else if(c.reached>0&&stage)add("cup:"+year+":"+c.key+":"+c.reached,"Competition",c.label+" · "+stage,"Participation in this stage is confirmed.",href);
 }
 for(const y of [year,year+1])if(generationState.intakes[y]){
   const count=generationState.academy.filter(p=>p.id?.startsWith("academy-"+y+"-")).length;
   add("intake:"+y,"Academy","New academy intake",count?count+" prospects from this intake currently in the academy.":"Academy intake recorded. Review your prospects.","#squad/academy");
 }
 const prior=clubManagementState.news.baseline,retirementKeys=new Set(prior?.roster??[]);
 for(const id of prior?.keys??[])if(id.startsWith("retired:"))retirementKeys.add(id.slice(8,id.lastIndexOf(":")));
 for(const key of retirementKeys){
   const r=generationState.retired[key];
   if(r?.club===managedClub&&r.year>=year)add("retired:"+key+":"+r.year,"Retirement",r.name+" retires","Retirement recorded in the career.","#squad");
 }
 if(careerDevelopmentState.applied[year]){
   const reviewed=players.flatMap(p=>{
     const e=careerDevelopmentState.players[developmentIdentity(p,managedClub)];
     if(!e||e[2]!==year||!Number.isFinite(e[3]))return [];
     const change=developmentDisplay(e[0],p.position)-developmentDisplay(e[0]-e[3],p.position);
     return [{name:p.name,change}];
   });
   const notable=reviewed.filter(p=>Math.abs(p.change)>=2).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)).slice(0,4);
   add("development:"+year,"Development","Annual player development review",reviewed.length+" current squad players reviewed"+(notable.length?" · "+notable.map(p=>p.name+" "+(p.change>0?"+":"")+p.change+" OVR").join(" · "):". No changes of 2+ OVR among reviewed current players."),"#squad");
 }
 const availability=availabilityEnabled(),day=fitnessDay(),roster=players.map(p=>fitnessIdentity(p,managedClub));
 const injuries=availability?players.flatMap(p=>{const until=availabilityEntry(p,managedClub)?.injuryUntil??0;return until>day?[{id:fitnessIdentity(p,managedClub),name:p.name,until,href:newsPlayerHref(p.id)}]:[];}):[];
 return {mode,year,date,day,facts,injuries,availability,roster};
}
let newsCaptureWarned=false;
function newsSaveState(){
 // News is advisory: an unexpected source record must not block a career save.
 try{return newsAdvance(clubManagementState.news,newsFrame());}
 catch(error){if(!newsCaptureWarned){console.warn("Club news observation skipped",error);newsCaptureWarned=true;}return clubManagementState.news;}
}
function newsUpdate(){clubManagementState.news=newsSaveState();}
function newsDeadlineDays(date,today){return newsDateValid(date)&&newsDateValid(today)?Math.round((Date.parse(date)-Date.parse(today))/86400000):null;}
function newsActionsFrom({today,window,windowKey,offers,loans,contracts,complete=false,summerRollover=false}){
 if(complete)return [];
 const actions=[],groups=new Map();
 if(window){
   for(const o of offers){
     const days=newsDeadlineDays(o.deadline,today);
     if(o.status!=="pending"||o.windowKey!==windowKey||days===null||days<0)continue;
     const g=groups.get(o.playerId)??[];g.push(o);groups.set(o.playerId,g);
   }
   for(const [id,g] of groups){
     g.sort((a,b)=>a.deadline.localeCompare(b.deadline));
     actions.push({id:"offer:"+id,kind:"Transfer offer",title:g[0].playerName+" · "+g.length+(g.length===1?" offer":" offers"),detail:[...new Set(g.map(o=>o.club))].join(" · "),deadline:g[0].deadline,href:"#offers",count:g.length});
   }
   for(const l of loans){
     const days=newsDeadlineDays(l.optionDeadline,today);
     if(l.status==="option available"&&l.optionWindow===windowKey&&days!==null&&days>=0)
       actions.push({id:"loan:"+l.id,kind:"Purchase option",title:l.name+" · Purchase decision",detail:l.parentClub,deadline:l.optionDeadline,href:"#offers/loans",count:1});
   }
 }
 for(const p of contracts){
   const days=newsDeadlineDays(p.expiry,today);
   if(days!==null&&days<=90&&(days>=0||summerRollover))actions.push({id:"contract:"+p.id,kind:"Contract",title:p.name+(days<0?" · Recorded expiry passed":" · Contract expiring"),detail:days<0?"Still in your squad. Review renewal before the season changes.":"Review renewal on the player profile.",deadline:p.expiry,href:newsPlayerHref(p.id),count:1});
 }
 return actions.sort((a,b)=>a.deadline.localeCompare(b.deadline)||a.title.localeCompare(b.title));
}
function newsActions(){
 const window=activeTransferWindow(),today=marketToday(),complete=careerComplete();
 const contracts=complete?[]:managedPlayers().flatMap(p=>{
   if(activeIncomingLoanForPlayer(p)||realWorldLoanInfo(p,managedClub))return [];
   const expiry=contractExpiryForOffers(playerContractEnd(squadProfilePlayer(encodeURIComponent(p.id))));
   return expiry?[{id:p.id,name:p.name,expiry}]:[];
 });
 return newsActionsFrom({today,window,windowKey:marketWindowKey(),offers:window&&realisticTransfers()?pendingMarketOffers():[],loans:careerLoans(),contracts,complete,summerRollover:atEnd&&window==="summer"});
}
function newsRow(e,action=false){
 const a=cmNode("a","cm-news-row");a.href=e.href.startsWith("#squad-player/")&&!managedPlayerByProfileId(e.href.split("/")[1])?"#squad":e.href;
 const info=cmNode("span","cm-activity-info");
 info.append(cmNode("small","",e.kind+" · "+(action?tcDeadline(e.deadline):tcDate(e.date))),cmNode("strong","",e.title),cmNode("span","",e.detail));
 if(action)a.dataset.urgent=String(newsDeadlineDays(e.deadline,marketToday())<=7);
 a.append(info,cmNode("span","cm-arrow","→"));return a;
}
function newsRender(){
 const matches=[...results].filter(([date,result])=>result.score&&fixtures.some(f=>f.date===date)).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,4).map(([date,result])=>{
   const f=fixtures.find(f=>f.date===date);
   return {kind:"Match",date,title:managedClub+" · "+f.opponent,detail:"Result "+result.score+(result.outcome?" · "+result.outcome:""),href:"#calendar"};
 });
 const recent=document.getElementById("cm-recent-matches");recent.replaceChildren(...matches.map(e=>newsRow(e)));
 if(!matches.length)recent.append(cmNode("p","cm-empty","Completed matches will appear here."));
 const panel=document.getElementById("cm-news-panel"),off=clubManagementState.mode==="off";
 panel.hidden=off;
 document.getElementById("cm-news-off").hidden=!off;
 if(off)return;
 const actions=newsActions(),history=clubManagementState.news.history;
 cmText("cm-news-action-count",actions.length?actions.reduce((n,e)=>n+e.count,0)+" decisions to review":"No known deadlines needing attention");
 const list=document.getElementById("cm-news-actions");list.replaceChildren(...actions.map(e=>newsRow(e,true)));
 const news=document.getElementById("cm-news-items");news.replaceChildren(...history.slice(0,6).map(e=>newsRow(e)));
 if(!history.length)news.append(cmNode("p","cm-empty","New simulated club events will appear here as your career advances."));
 const earlier=document.getElementById("cm-news-earlier");earlier.hidden=history.length<=6;
 cmText("cm-news-earlier-label","Earlier news ("+Math.max(0,history.length-6)+")");
 document.getElementById("cm-news-archive").replaceChildren(...history.slice(6).map(e=>newsRow(e)));
}
