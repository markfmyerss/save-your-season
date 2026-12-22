const reviewPage = document.querySelector("#view-review");
const reviewDownload = document.querySelector("#review-download");
const reviewPalette = clubBranding[managedClub] ?? ["", "#304563", "#ffffff"];
let displayedReview;

function reviewSeason(year, table, actual, simulated, historyAvailable) {
  const standings = [...table];
  if ((year===seasonYear?careerLeagueId:managedArchiveLeague(year))==="premier-league"&&!(year===seasonYear?seasonOpening.leagueDeciders:archiveForYear(year)?.leagueDeciders)) standings.sort(compareStanding);
  const place = standings.findIndex(row => row.club === managedClub);
  const games = actual.filter(isManagedFixture).map(([date, home, away, homeGoals, awayGoals]) => ({
    date, home, away, homeGoals, awayGoals, real:true,
    id:"real-" + clubBranding[home][0] + "-" + clubBranding[away][0],
  }));
  for (const [id, report] of simulated) {
    const score = /^(.*?) (\d+)–(\d+) (.+)$/.exec(report.label);
    if (!score) continue;
    const [, home, homeGoals, awayGoals, away] = score;
    if (home !== managedClub && away !== managedClub) continue;
    const eleven = report.lineups?.find(([club]) => club === managedClub)?.[1] ?? [];
    const sheet = report.teamSheets?.[managedClub] ?? report.teamSheet;
    games.push({
      id, date:report.date, home, away, homeGoals:Number(homeGoals), awayGoals:Number(awayGoals),
      events:report.events ?? [], players:[...eleven, ...(sheet?.subs ?? []).map(sub => sub.in)],
    });
  }
  games.sort((a, b) => a.date.localeCompare(b.date));
  const deciders=year===seasonYear?seasonOpening.leagueDeciders:archiveForYear(year)?.leagueDeciders;
  const resolved=Boolean(deciders&&(year!==seasonYear||seasonOpening.decidersPlanned)&&deciders.every(d=>d.order));
  const titleProvisional=(year===seasonYear?careerLeagueId:managedArchiveLeague(year))==="serie-a"&&place===0&&standings[1]?.points===standings[0]?.points&&!resolved;
  return {year, place:place + 1, record:standings[place], games, actual, historyAvailable,titleProvisional,complete:year!==seasonYear||atEnd};
}

function reviewScore(game) {
  return game.home + " " + game.homeGoals + "–" + game.awayGoals + " " + game.away;
}

function reviewClubScore(game) {
  return game.home === managedClub ? [game.homeGoals, game.awayGoals] : [game.awayGoals, game.homeGoals];
}

function reviewPlayerKey(name) {
  return statsIdentity(managedClub, name);
}

function careerHighlights(seasons, data) {
  const totals = new Map();
  const appearances = new Map();
  let bestWin;
  function credit(player, field) {
    if (!player) return;
    const key = reviewPlayerKey(player.name);
    if (!totals.has(key)) totals.set(key, {name:player.name, goals:0, assists:0});
    totals.get(key)[field]++;
  }
  for (const season of seasons) {
    for (const game of season.games) {
      const [gf, ga] = reviewClubScore(game);
      const margin = gf - ga;
      if (margin > 0 && (!bestWin || margin > bestWin.margin || (margin === bestWin.margin && gf > bestWin.gf))) {
        bestWin = {...game, year:season.year, margin, gf};
      }
      if (game.real) {
        const fixture = [game.date, game.home, game.away, game.homeGoals, game.awayGoals];
        for (const [team, scorer, assist] of data?.[JSON.stringify(fixture)] ?? []) {
          if (team !== managedClub) continue;
          credit({name:scorer[1]}, "goals");
          if (assist) credit({name:assist[1]}, "assists");
        }
        continue;
      }
      const contributions = new Map();
      for (const {team, scorer, assist} of game.events) {
        if (team !== managedClub) continue;
        credit(scorer, "goals");
        credit(assist, "assists");
        for (const player of [scorer, assist]) {
          if (!player) continue;
          const key = reviewPlayerKey(player.name);
          contributions.set(key, (contributions.get(key) ?? 0) + 1);
        }
      }
      const players = new Set([...game.players.filter(Boolean).map(player => reviewPlayerKey(player.name)), ...contributions.keys()]);
      for (const key of players) {
        if (!appearances.has(key)) appearances.set(key, []);
        appearances.get(key).push({date:game.date, contributions:contributions.get(key) ?? 0});
      }
    }
  }
  const scorer = reviewLeader(totals, "goals");
  const assister = reviewLeader(totals, "assists");
  const signings = [...negotiatedSignings.values()].filter(deal => deal.year !== finalSeasonYear || deal.window !== "summer")
    .map(deal => {
      const year = deal.year ?? 2026;
      const start = deal.date ?? (deal.window === "summer" ? year + 1 + "-07-01" : year + 1 + "-01-01");
      const played = (appearances.get(reviewPlayerKey(deal.player.name)) ?? []).filter(game => game.date >= start);
      return {...deal, played:played.length, contributions:played.reduce((sum, game) => sum + game.contributions, 0)};
    }).sort((a, b) => b.contributions - a.contributions || b.played - a.played || a.fee - b.fee
      || a.player.name.localeCompare(b.player.name));
  const signing = signings[0];
  const mostAppearances=[...appearances.entries()].sort((a,b)=>b[1].length-a[1].length)[0];
  const names=new Map(seasons.flatMap(s=>s.games.flatMap(g=>(g.players??[]).filter(Boolean).map(p=>[reviewPlayerKey(p.name),p.name]))));
  const biggestPurchase=[...negotiatedSignings.values()].sort((a,b)=>b.fee-a.fee)[0];
  const biggestSale=outgoingDeals.filter(d=>d.kind==="sale").sort((a,b)=>b.fee-a.fee)[0];
  return [
    {label:"Top scorer", name:scorer?.name ?? "No goals recorded", note:scorer ? scorer.goals + " goals" : ""},
    {label:"Top assister", name:assister?.name ?? "No assists recorded", note:assister ? assister.assists + " assists" : ""},
    {label:"Top signing", name:signing?.player.name ?? "No signings", note:signing
      ? signing.contributions + " G/A · " + signing.played + " apps · " + feeLabel(signing.fee) : ""},
    {label:"Best victory", name:bestWin ? reviewScore(bestWin) : "No wins recorded",
      note:bestWin ? format({day:"numeric",month:"short",year:"numeric"}).format(new Date(bestWin.date + "T00:00:00Z")) : "",
      game:bestWin},
    {label:"Most simulated league appearances",name:mostAppearances?names.get(mostAppearances[0])??mostAppearances[0]:"No appearances recorded",note:mostAppearances?mostAppearances[1].length+" apps":""},
    {label:"Biggest signing",name:biggestPurchase?.player.name??"No signings",note:biggestPurchase?feeLabel(biggestPurchase.fee):""},
    {label:"Biggest sale",name:biggestSale?.player.name??"No sales",note:biggestSale?budgetLabel(biggestSale.fee):""},
  ];
}

function reviewLeader(totals, field) {
  return [...totals.values()].filter(player => player[field] > 0).sort((a, b) =>
    b[field] - a[field] || a.name.localeCompare(b.name))[0];
}

function reviewRecordText({wins, draws, losses, played}) {
  return wins + "W · " + draws + "D · " + losses + "L · " + played + " played";
}

function reviewElement(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function reviewReportHref(game, year) {
  return "#report/" + game.id + "/" + (year < seasonYear ? year : "") + "/review";
}

function reviewMatchList(season) {
  const detail = reviewElement("details", "", "panel review-match-list");
  detail.append(reviewElement("summary", careerSeasonLabel(season.year) + " match results"));
  if (!season.games.length) {
    detail.append(reviewElement("p", "Match history is unavailable for this season.", "source"));
    return detail;
  }
  const table = document.createElement("table");
  const header = table.createTHead().insertRow();
  for (const label of ["Date", "Match", "Outcome"]) {
    const cell = reviewElement("th", label);
    cell.scope = "col";
    header.append(cell);
  }
  const body = table.createTBody();
  for (const game of season.games) {
    const row = body.insertRow();
    setCells(row, [format({day:"numeric",month:"short"}).format(new Date(game.date + "T00:00:00Z"))]);
    const link = reviewElement("a", reviewScore(game));
    link.href = reviewReportHref(game, season.year);
    row.insertCell().append(link);
    const [gf, ga] = reviewClubScore(game);
    const outcome = gf > ga ? "Win" : gf < ga ? "Loss" : "Draw";
    const result = row.insertCell();
    result.textContent = outcome[0];
    result.setAttribute("aria-label", outcome);
  }
  detail.append(table);
  return detail;
}

async function renderCareerReview() {
  const seasons=[...historyYears().sort((a,b)=>a-b).map(year=>{
    const archive=archiveForYear(year),table=(historyTable(year)??[]).map(([club,played,wins,draws,losses,gf,ga,points])=>({club,played,wins,draws,losses,gf,ga,points}));
    const ownMatches=[...archivedReportsFor(year)].filter(([,match])=>match[4]?.some(([club])=>club===managedClub)||String(match[2]).includes(managedClub));
    return reviewSeason(year,table,archive?.realResults??[],ownMatches.map(([id])=>[id,archivedMatchReport(id,year)]),Boolean(archive));
  }),reviewSeason(seasonYear,rankedStandings(),seasonRealResults,reports,true)];
  const total = seasons.reduce((combined, {record}) => {
    if (record) for (const key of Object.keys(combined)) combined[key] += record[key];
    return combined;
  }, {wins:0, draws:0, losses:0, played:0});
  reviewPage.style.setProperty("--review-color", reviewPalette[1]);
  document.querySelector("#review-club").textContent = managedClub + " · " + reviewRecordText(total);
  document.querySelector("#review-title").textContent=careerComplete()?"Save Your Season Review":"Career history";
  const seasonTrophies=season=>{
    const opening=season.year===seasonYear?seasonOpening:archiveForYear(season.year),trophies=[];
    if(season.complete&&season.place===1&&!season.titleProvisional)trophies.push(worldLeagueDefinition(season.year===seasonYear?careerLeagueId:managedArchiveLeague(season.year)).name);
    for(const cup of Object.values(opening?.cups??{}))if(cup.winner===managedClub&&!isPromotionPlayoff(cup.key))trophies.push(cupConfigs[cup.key]?.label??cup.key);
    for(const key of europeanKeys)if(opening?.[key]?.winner===managedClub)trophies.push(europeanCompetitions[key].label);
    return trophies;
  };
  const graduates=generationState.market.filter(p=>p.academyClub===managedClub).length;
  const summary=[["Seasons completed",seasons.filter(s=>s.complete).length+"/"+(finalSeasonYear-2026+1)],["League win percentage",total.played?Math.round(1000*total.wins/total.played)/10+"%":"—"],["Trophies",seasons.reduce((n,x)=>n+seasonTrophies(x).length,0)],["Academy graduates",graduates]];
  document.querySelector("#review-career-summary").replaceChildren(...summary.map(([label,value])=>{const node=reviewElement("div","","panel review-legacy-stat");node.append(reviewElement("small",label,"source"),reviewElement("strong",String(value)));return node;}));
  document.querySelector("#review-records").replaceChildren(...seasons.map(season => {
    const card = reviewElement("article", "", "panel review-record");
    card.append(reviewElement("h3",careerSeasonLabel(season.year)+" · "+worldLeagueDefinition(season.year===seasonYear?careerLeagueId:managedArchiveLeague(season.year)).name));
    if (season.record) {
      card.append(reviewElement("strong", (season.complete?"Finished #":"Current #") + season.place + " · " + season.record.points + " pts"),
        reviewElement("p", reviewRecordText(season.record)),
        reviewElement("p", season.record.gf + " goals for · " + season.record.ga + " against", "source"));
    } else card.append(reviewElement("p", "Final standings unavailable."));
    const trophies=seasonTrophies(season);
    if(trophies.length)card.append(reviewElement("p","🏆 "+trophies.join(" · "),"source"));
    return card;
  }));
  document.querySelector("#review-results").replaceChildren(...seasons.map(reviewMatchList));
  const status = document.querySelector("#review-status");
  status.textContent = "Loading career highlights…";
  reviewDownload.disabled = true;
  displayedReview = null;
  let data;
  if (seasons.some(season => season.actual.length)) {
    try {
      data = await loadRealPlayerStats();
    } catch {
      // The available match reports still supply the simulated totals.
    }
  }
  if (location.hash !== "#review") return;
  const awards = careerHighlights(seasons, data);
  const incomplete = seasons.some(season => !season.historyAvailable
    || season.actual.filter(isManagedFixture).some(fixture => !data?.[JSON.stringify(fixture)]));
  status.textContent = (incomplete ? "Some starting player stats or older match results are unavailable. " : "")
    + "Top signing is ranked by goals plus assists after joining, then appearances and lower fee.";
  document.querySelector("#review-highlights").replaceChildren(...awards.map(({label, name, note, game}) => {
    const item = document.createElement("div");
    const value = document.createElement("dd");
    const title = reviewElement("strong", name);
    if (game) {
      const link = reviewElement("a", reviewClubScore(game).join("–"));
      link.href = reviewReportHref(game, game.year);
      link.setAttribute("aria-label", name + " match report");
      title.replaceChildren(link);
    }
    value.append(title);
    const opponent = game ? (game.home === managedClub ? game.away : game.home) : "";
    if (note) value.append(reviewElement("span", game ? opponent + " · " + note : note, "source"));
    item.append(reviewElement("dt", label), value);
    return item;
  }));
  displayedReview = {seasons, total, awards, incomplete};
  reviewDownload.disabled = false;
}

function reviewImage(review, portrait) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = portrait ? 1350 : 1080;
  const ctx = canvas.getContext("2d");
  const [, clubColor, trim] = reviewPalette;
  const width = canvas.width;
  const height = canvas.height;
  const background = ctx.createLinearGradient(120, 0, width, height);
  background.addColorStop(0, clubColor);
  background.addColorStop(0.36, "#18253b");
  background.addColorStop(0.78, "#0b1424");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#ffffff30";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, width - 64, height - 64);
  ctx.fillStyle = trim;
  ctx.fillRect(64, 67, 72, 6);

  function text(value, x, y, size, maxWidth, weight = 700, color = "#f4f5f9") {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + 'px "IBM Plex Sans Condensed", system-ui, sans-serif';
    ctx.fillText(value, x, y, maxWidth);
  }

  text("SAVE YOUR SEASON", 64, 130, 38, 952);
  text(managedClub, 64, portrait ? 246 : 218, 80, 952);
  text(reviewRecordText(review.total), 64, portrait ? 302 : 268, 33, 952, 600);
  // Long careers need a grid: the old one-row layout became unreadable.
  const long=review.seasons.length>4,columns=long?4:Math.max(1,review.seasons.length);
  const seasonY=portrait?350:296, gap=long?12:24, cardWidth=(952-gap*(columns-1))/columns;
  const cardHeight=long?(portrait?98:78):172;
  for(const [index,season] of review.seasons.entries()){
    const x=64+(index%columns)*(cardWidth+gap),y=seasonY+Math.floor(index/columns)*(cardHeight+gap);
    ctx.fillStyle="#0b1424d9";ctx.fillRect(x,y,cardWidth,cardHeight);ctx.fillStyle=trim;ctx.fillRect(x,y,cardWidth,4);
    text(careerSeasonLabel(season.year),x+12,y+(long?29:45),long?23:30,cardWidth-24);
    if(season.record){
      text((season.complete?"#":"Now #")+season.place+" · "+season.record.points+" pts",x+12,y+(long?56:101),long?25:42,cardWidth-24);
      if(!long)text(reviewRecordText(season.record),x+12,y+144,27,cardWidth-24,500,"#c7d5eb");
    }else text("Unavailable",x+12,y+(long?56:101),long?22:31,cardWidth-24);
  }
  const awardsY=long?seasonY+Math.ceil(review.seasons.length/columns)*(cardHeight+gap)+32:portrait?610:550;
  text("CAREER HIGHLIGHTS",64,awardsY,30,952);
  const awards=review.awards.slice(0,4);
  if(long){
    for(const [index,award] of awards.entries()){
      const x=64+(index%2)*482,y=awardsY+26+Math.floor(index/2)*(portrait?108:92);
      ctx.fillStyle="#0b1424aa";ctx.fillRect(x,y,470,portrait?98:82);
      text(award.label,x+12,y+24,20,446,600,"#c7d5eb");
      text(award.name,x+12,y+52,29,446);
      if(award.note)text(award.note,x+12,y+75,19,446,500,"#c7d5eb");
    }
  }else{
    const rowHeight=portrait?138:103;
    for(const [index,award] of awards.entries()){
      const y=awardsY+25+index*rowHeight;
      ctx.strokeStyle="#ffffff30";ctx.beginPath();ctx.moveTo(64,y);ctx.lineTo(1016,y);ctx.stroke();
      text(award.label,64,y+38,25,214,600,"#c7d5eb");text(award.name,290,y+40,39,726);
      if(award.note)text(award.note,290,y+76,26,726,500,"#c7d5eb");
    }
  }
  if (review.incomplete) text("Some older match or player data was unavailable.", 64, height - 58, 23, 680, 500, "#c7d5eb");
  ctx.textAlign = "right";
  text("built by: markfm18", width - 64, height - 58, 25, 240, 600, "#c7d5eb");
  return canvas;
}

reviewDownload.addEventListener("click", () => {
  if (!displayedReview) return;
  const status = document.querySelector("#review-share-status");
  status.hidden = true;
  const portrait = document.querySelector("#review-format").value === "portrait";
  reviewImage(displayedReview, portrait).toBlob(blob => {
    if (!blob) {
      status.textContent = "The image could not be generated. Try downloading it again.";
      status.hidden = false;
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "save-your-season-" + valuationKey(managedClub) + (portrait ? "-portrait.png" : "-square.png");
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }, "image/png");
});
