// A secondary scoreboard can confirm a final even when the primary feed has
// neither a score nor a finished flag. Match by competition, local date, exact
// ESPN club IDs and home/away orientation; never infer a score from standings.
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const leagues=runInNewContext(readFileSync(new URL("./league-world.js",import.meta.url),"utf8")+
  "\nObject.fromEntries(worldActiveLeagues.map(id=>[id,[worldLeagueDefinition(id).espnCode,worldLeagueDefinition(id).timeZone]]))");
export const pairKey = ([,home,away]) => JSON.stringify([home,away]);
export const resultKey = ([date,home,away]) => JSON.stringify([date,home,away]);
export const validScore = score => Number.isSafeInteger(score) && score>=0 && score<=255;
const scoreNumber = value => value!==null && value!==undefined && String(value).trim()!=="" ? Number(value) : NaN;
const dateFor = (value,timeZone) => new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(value));
const order = (a,b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]) || a[2].localeCompare(b[2]);

export async function scoreboardFinals(league,candidates,teamIds,{now=Date.now(),fetchImpl=fetch,warn=console.warn,scoreboard=leagues[league]}={}) {
  // Only active leagues are known here; an unreleased league must pass its own
  // [ESPN code, time zone] explicitly.
  const [code,zone]=scoreboard??[];
  if(!code)throw Error("Unknown scoreboard league: "+league);
  const today=dateFor(now,zone),due=candidates.filter(row=>row[0]<=today);
  const boards=new Map(),results=new Map();
  for(const date of new Set(due.map(row=>row[0]))) {
    try {
      const response=await fetchImpl("https://site.api.espn.com/apis/site/v2/sports/soccer/"+code+"/scoreboard?dates="+date.replaceAll("-","")+"&limit=100",{signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw Error("HTTP "+response.status);
      boards.set(date,(await response.json()).events??[]);
    } catch(error) {warn("::warning::"+league+" backup scoreboard unavailable for "+date+" ("+error.message+")");}
  }
  for(const row of due) {
    const [date,home,away,...primaryScore]=row;
    const ids=[teamIds[home],teamIds[away]].map(id=>id==null?"":String(id));
    if(!ids[0]||!ids[1]||ids[0]===ids[1])continue;
    const matches=[];
    for(const event of boards.get(date)??[]) {
      const type=event.status?.type;
      if(!type?.completed||type.state!=="post"||type.name&&!["STATUS_FULL_TIME","STATUS_FINAL"].includes(type.name))continue;
      if(!Number.isFinite(Date.parse(event.date))||dateFor(event.date,zone)!==date)continue;
      const teams=event.competitions?.[0]?.competitors??[];
      if(teams.length!==2)continue;
      const selected=["home","away"].map((side,i)=>teams.find(t=>t.homeAway===side&&String(t.team?.id??t.id)===ids[i]));
      if(selected.some(t=>!t))continue;
      const scores=selected.map(t=>scoreNumber(t.score));
      if(scores.every(validScore))matches.push(scores);
    }
    if(matches.length!==1)continue;
    const score=matches[0];
    if(primaryScore.length===2&&primaryScore.every(validScore)&&primaryScore.some((n,i)=>n!==score[i])) {
      // The primary score is not final. Prefer the independently confirmed final.
      warn("::warning::"+league+" replacing stale unfinished primary score for "+date+" "+home+" v "+away);
    }
    results.set(resultKey(row),[date,home,away,...score]);
  }
  return results;
}

// For open-matchday feeds: retain previously verified results even if the
// primary source temporarily reverts to a scheduled fixture, then recover
// any other pending finals. All pairings are validated by the caller.
export async function completePendingFixtures(league,fixtures,realResults,priorResults,teamIds,options={}) {
  const finals=new Map(realResults.map(row=>[pairKey(row),row]));
  const prior=new Map(priorResults.map(row=>[pairKey(row),row]));
  if(finals.size!==realResults.length || new Set(fixtures.map(pairKey)).size!==fixtures.length)throw Error("Duplicate league fixture: "+league);
  const pending=[];
  for(const row of fixtures) {
    const key=pairKey(row);
    if(finals.has(key))throw Error("Duplicate scheduled and final fixture: "+key);
    if(prior.has(key))finals.set(key,prior.get(key));
    else pending.push(row);
  }
  if(priorResults.some(row=>!finals.has(pairKey(row))))throw Error("Feed removed a previously completed fixture: "+league);
  const recovered=options.offline?new Map():await scoreboardFinals(league,pending,teamIds,options);
  const remaining=pending.filter(row=>{
    const final=recovered.get(resultKey(row));
    if(!final)return true;
    finals.set(pairKey(row),final);
    return false;
  });
  const [,zone]=options.scoreboard??leagues[league];
  const today=dateFor(options.now??Date.now(),zone);
  const overdue=remaining.filter(row=>row[0]<today);
  if(overdue.length) (options.warn??console.warn)("::warning::"+league+" has "+overdue.length+" dated outstanding fixtures without confirmed finals: "+overdue.map(row=>row.join(" ")).join("; "));
  console.log(league+": "+recovered.size+" finals verified from backup scoreboard; "+overdue.length+" overdue fixtures remain unconfirmed.");
  return {fixtures:remaining.sort(order),realResults:[...finals.values()].sort(order)};
}
