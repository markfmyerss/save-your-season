import {readFile, writeFile, mkdir} from "node:fs/promises";
import {join} from "node:path";
import {runInNewContext} from "node:vm";

const local = name => new URL(name, import.meta.url);
const cache = process.argv[2];
if (cache) await mkdir(cache, {recursive:true});
const [schedule, scouting] = await Promise.all(["la-liga-data.js","scouting/la-liga.js"].map(file => readFile(local(file),"utf8")));
const {realResults, clubs} = runInNewContext("const europeanScouting=[];\n" + scouting + "\n" + schedule
  + "\n({realResults:laLigaData.realResults, clubs:europeanScouting[0].clubs})");
const byName = new Map(clubs.map(club => [club.name, String(club.crestId)]));
const byId = new Map(clubs.map(club => [String(club.crestId), club.name]));
const madridDate = new Intl.DateTimeFormat("en-CA", {timeZone:"Europe/Madrid", year:"numeric", month:"2-digit", day:"2-digit"});
const espn = "https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/";
const destination = local("la-liga-match-details.json");
const {matches} = JSON.parse(await readFile(destination,"utf8").catch(error => {
  if (error.code !== "ENOENT") throw error;
  return '{"matches":{}}';
}));

async function fetchJson(name, endpoint) {
  const path = cache && join(cache, name + ".json");
  if (path) {
    const prior = await readFile(path,"utf8").catch(error => {
      if (error.code !== "ENOENT") throw error;
      return null;
    });
    if (prior) return JSON.parse(prior);
  }
  const response = await fetch(espn + endpoint, {signal:AbortSignal.timeout(20000)});
  if (!response.ok) throw new Error(endpoint + " returned HTTP " + response.status);
  const data = await response.json();
  if (path) await writeFile(path, JSON.stringify(data));
  return data;
}

function regulationMinutes(side, plays) {
  const roster = side.roster ?? [];
  const on = new Map(roster.filter(player => player.starter).map(player => [player.athlete.id, 0]));
  const played = new Map();
  const substitutionsIn = new Set();
  const substitutionsOut = new Set();
  const stop = (id, minute) => {
    played.set(id, (played.get(id) ?? 0) + minute - on.get(id));
    on.delete(id);
  };
  const dismissed = new Set();
  for (const play of plays) {
    if (String(play.team?.id) !== String(side.team?.id)) continue;
    const type = play.type?.id;
    if (type !== "76" && type !== "93") continue;
    const clock = /^(\d+)(?:'?\+\d+)?'$/.exec(play.clock?.displayValue ?? "");
    const [incoming, outgoing] = (play.participants ?? []).map(player => player.athlete?.id);
    if (!clock || !incoming) return null;
    const minute = Math.min(90, Number(clock[1]));
    if (type === "76") {
      if (!on.has(outgoing) || on.has(incoming) || dismissed.has(incoming) || minute < on.get(outgoing)) return null;
      stop(outgoing, minute);
      substitutionsOut.add(outgoing);
      substitutionsIn.add(incoming);
      on.set(incoming, minute);
    } else {
      if (on.has(incoming)) {
        if (minute < on.get(incoming)) return null;
        stop(incoming, minute);
      }
      dismissed.add(incoming);
    }
  }
  for (const [id] of on) stop(id, 90);
  const appeared = roster.filter(player => player.starter || player.subbedIn);
  if (appeared.length !== played.size || appeared.some(player =>
    !played.has(player.athlete.id) || (player.subbedOut && !substitutionsOut.has(player.athlete.id) && !dismissed.has(player.athlete.id))
    || (player.subbedIn && !substitutionsIn.has(player.athlete.id)))) return null;
  return appeared.map(({athlete}) => [athlete.id, athlete.displayName, played.get(athlete.id)]);
}

const boards = new Map();
async function loadMatch([date,home,away,hg,ag]) {
  const day = date.replaceAll("-","");
  if (!boards.has(day)) boards.set(day, fetchJson("day-"+day, "scoreboard?dates="+day));
  const board = await boards.get(day);
  const event = board.events.find(candidate => {
    if (!candidate.status?.type?.completed || madridDate.format(new Date(candidate.date)) !== date) return false;
    const sides = candidate.competitions?.[0]?.competitors ?? [];
    return [[home,hg,"home"],[away,ag,"away"]].every(([club,score,venue]) =>
      sides.some(side => side.homeAway === venue && String(side.team.id) === byName.get(club) && Number(side.score) === score));
  });
  if (!event) throw new Error("No matching final score");
  const report = await fetchJson("match-"+event.id, "summary?event="+event.id);
  const goalEvents = report.keyEvents?.filter(play => play.scoringPlay && !play.shootout) ?? [];
  const countByTeam = team => goalEvents.filter(goal => String(goal.team?.id) === byName.get(team)).length;
  let events = null;
  if (goalEvents.length === hg + ag && countByTeam(home) === hg && countByTeam(away) === ag) {
    events = goalEvents.filter(goal => goal.type?.id !== "97").map(goal => [
      byId.get(String(goal.team.id)), ...((goal.participants ?? []).map(({athlete}) => [athlete?.id,athlete?.displayName])),
    ]);
    if (!events.every(([, ...players]) => [1,2].includes(players.length) && players.every(([id,name])=>id&&name))) events = null;
  }
  const lineups = Object.fromEntries((report.rosters ?? []).map(side => {
    const club = byId.get(String(side.team?.id));
    const starters = (side.roster ?? []).filter(player => player.starter).map(player => [
      player.athlete?.id,player.athlete?.displayName,player.position?.abbreviation ?? "",
    ]);
    return [club, {formation:side.formation, starters, minutes:regulationMinutes(side, report.keyEvents ?? [])}];
  }).filter(([club, {formation,starters}]) => [home,away].includes(club) && typeof formation === "string"
    && /^\d(?:-\d){2,4}$/.test(formation) && formation.split("-").reduce((sum,n)=>sum+Number(n),0) === 10
    && starters.length === 11 && starters.every(([id,name])=>id&&name)));
  return {espnId:event.id, events, lineups};
}
const missing = realResults.filter(fixture => {
  const prior = matches[JSON.stringify(fixture)];
  return !prior?.events || Object.keys(prior.lineups ?? {}).length !== 2
    || Object.values(prior.lineups).some(lineup => lineup.minutes == null);
});
for (let i=0;i<missing.length;i+=6) {
  const batch=missing.slice(i,i+6);
  const results=await Promise.allSettled(batch.map(loadMatch));
  for (const [index,result] of results.entries()) {
    const fixture=batch[index];
    const key=JSON.stringify(fixture);
    if (result.status !== "fulfilled") {
      console.warn(fixture.slice(0,3).join(" · ")+": "+result.reason.message);
      continue;
    }
    const next=result.value;
    const prior=matches[key];
    for (const [club, lineup] of Object.entries(next.lineups)) {
      lineup.minutes ??= prior?.lineups?.[club]?.minutes ?? null;
    }
    matches[key]={espnId:next.espnId,events:next.events ?? prior?.events ?? null,
      lineups:{...prior?.lineups,...next.lineups}};
  }
}
const current = Object.fromEntries(realResults.flatMap(fixture => {
  const key=JSON.stringify(fixture);
  return matches[key] ? [[key,matches[key]]] : [];
}));
await writeFile(destination, JSON.stringify({matches:current})+"\n");
const values=Object.values(current);
console.log(`${values.filter(match=>match.events).length}/${realResults.length} verified scoring records; ${values.filter(match=>Object.keys(match.lineups).length===2).length}/${realResults.length} complete lineup pairs.`);
