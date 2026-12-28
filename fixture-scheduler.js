// Fixture dates are calendar days in UTC, not kickoff times.
const fixtureDayNumber = date => Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
const fixtureDateFromDay = day => new Date(day * 86400000).toISOString().slice(0,10);
const fixtureScheduleKey = row => JSON.stringify(row[3] == null ? ["league",row[1],row[2]] : [row[3],String(row[4])]);

// UEFA dates take priority, then domestic cups, then domestic leagues. Every
// club in a tracked fixture gets at least three calendar days between games
// where we can still move them. Already played/started matchdays are immovable.
function scheduleCareerFixtures({league, european, cups, realResults, current, origins = {}, isCompleted = () => false, newDraw = false, protectedLeagueKeys = null}) {
  const today = fixtureDayNumber(current);
  const occupied = new Map();
  const tieDates = new Map();
  const tieKey = row => row[6] ? JSON.stringify([row[3],row[6]]) : null;
  const fixtures = [
    ...european.map(row => ({row,priority:0})),
    ...cups.map(row => ({row,priority:1})),
    ...league.map(row => ({row,priority:2})),
  ];
  const book = (row, day, tracked=true) => {
    if(tracked && row[7]===1 && tieKey(row)) tieDates.set(tieKey(row),day);
    for (const raw of [row[1],row[2]]) {
      const club=typeof worldCanonicalClub==="function"?worldCanonicalClub(raw):raw;
      if (!occupied.has(club)) occupied.set(club,new Set());
      occupied.get(club).add(day);
    }
  };
  const isFree = (row, day, rest = 2) => [row[1],row[2]].every(raw => {
    const club=typeof worldCanonicalClub==="function"?worldCanonicalClub(raw):raw;
    const dates = occupied.get(club);
    if (!dates) return true;
    for (let offset=-rest;offset<=rest;offset++) if (dates.has(day+offset)) return false;
    return true;
  });
  for (const row of realResults) book(row,fixtureDayNumber(row[0]),false);
  const movable = [];
  for (const entry of fixtures) {
    const {row} = entry;
    const key = fixtureScheduleKey(row);
    // Preserve the original draw/round date so a later draw cannot cause
    // permanent or compounding drift when a previous conflict disappears.
    const known = Object.hasOwn(origins,key);
    origins[key] ??= row[0];
    const completed=isCompleted(row);
    // League rows include prior played fixtures, but continental and cup
    // rows have explicit completion records. Move genuinely unresolved
    // past competition fixtures so a late live start cannot skip a round.
    const overdueCompetition=row[3]!=null&&fixtureDayNumber(row[0])<today&&!completed;
    if ((!overdueCompetition&&fixtureDayNumber(row[0]) <= today && (!newDraw || known)) || completed) book(row,fixtureDayNumber(row[0]));
    else movable.push({...entry,key});
  }
  movable.sort((a,b) => a.priority-b.priority || origins[a.key].localeCompare(origins[b.key]) || a.key.localeCompare(b.key));
  let changed = false;
  const put = (row,day) => {
    const date = fixtureDateFromDay(day);
    if (date !== row[0]) { row[0]=date; changed=true; }
    book(row,day);
  };
  const place = ({row,key}) => {
    const firstLeg = row[7]===2 ? tieDates.get(tieKey(row)) : undefined;
    let day = Math.max(today+1, fixtureDayNumber(origins[key]), firstLeg === undefined ? -Infinity : firstLeg + 3);
    while (!isFree(row,day)) day++;
    put(row,day);
  };
  if (!protectedLeagueKeys) {
    for (const entry of movable) place(entry);
  } else {
    // In the live season, confirmed domestic dates take precedence over an
    // artificial rest buffer. Only a genuine same-day competition clash can
    // displace a confirmed league date. Reserve ALL remaining official dates
    // before inserting overdue or conflicted league games.
    for (const entry of movable.filter(e=>e.priority<2)) place(entry);
    const deferred = [];
    for (const entry of movable.filter(e=>e.priority===2)) {
      const {row,key} = entry, day=fixtureDayNumber(origins[key]);
      if (protectedLeagueKeys.has(key) && day>today && isFree(row,day,0)) put(row,day);
      else deferred.push(entry);
    }
    for (const entry of deferred) place(entry);
  }
  return changed;
}
