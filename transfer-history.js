const transferHistorySource = "https://raw.githubusercontent.com/oladeeayo/pl-catalogue/main/data/2026-27/transfers.csv";
let transferHistoryRequest;
const transferArchiveRequests = new Map();
let historyRender = 0;

function playerTransfermarktId(player) {
  if (player.transfermarktId) return player.transfermarktId;
  const club = valuationClub(player.club);
  const key = club + ":" + valuationKey(player.name);
  const alias = valuationAliases[key];
  return marketPlayerIds.get(key) ?? (alias ? marketPlayerIds.get(club + ":" + valuationKey(alias)) : null);
}

async function loadTransferHistory() {
  const response = await fetch(transferHistorySource, { signal:AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Transfer history data unavailable.");
  return marketCsvRows(await response.text(), ["tm_id", "from_club", "to_club", "saison_id"]);
}

function loadTransferArchive(key) {
  const path = key ? "scouting/" + key + "-history.txt?v=1" : "transfer-history-archive.txt?v=1";
  if (!transferArchiveRequests.has(path)) {
    const request = fetch(path, {signal:AbortSignal.timeout(15000)}).then(async response => {
      if (!response.ok) throw new Error("Historical archive unavailable.");
      const bytes = Uint8Array.from(atob((await response.text()).trim()), char => char.charCodeAt(0));
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      return new Response(stream).json();
    }).catch(error => {
      transferArchiveRequests.delete(path);
      throw error;
    });
    transferArchiveRequests.set(path, request);
  }
  return transferArchiveRequests.get(path);
}

// The two sources use different labels for the same clubs. Strip only standalone legal
// club designators (not meaningful names, reserve teams or youth age groups).
function moveClub(name) {
  const terms=String(name??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().split(/\s+/);
  const designators=new Set(["fc","afc","cf","sc","ac","as","rc","rcd","cd","sfc","sv","football","club"]);
  const key=terms.filter(t=>!designators.has(t)).join("");
  return ({
    westham:"westhamunited",manunited:"manchesterunited",manutd:"manchesterunited",manu:"manchesterunited",
    mancity:"manchestercity",nforest:"nottinghamforest",nottmforest:"nottinghamforest",
    wolves:"wolverhamptonwanderers",wolverhampton:"wolverhamptonwanderers",
    brighton:"brightonhovealbion",brightonandhovealbion:"brightonhovealbion",
    newcastle:"newcastleunited",spurs:"tottenhamhotspur",tottenham:"tottenhamhotspur",
    leeds:"leedsunited",ipswich:"ipswichtown",hull:"hullcity",coventry:"coventrycity",
    sheffieldutd:"sheffieldunited",qpr:"queensparkrangers",
    athletico:"atleticodemadrid",atleticomadrid:"atleticodemadrid",atlmadrid:"atleticodemadrid",
    athletic:"athleticbilbao",athleticclub:"athleticbilbao",bilbao:"athleticbilbao",celta:"celtavigo",celtadevigo:"celtavigo",
    espanyolbarcelona:"espanyol",realbetisbalompie:"realbetis",betis:"realbetis",
    deportivo:"deportivoacoruna",deportivolacoruna:"deportivoacoruna",deportivolacoruña:"deportivoacoruna",
    gironafc:"girona",parissg:"parissaintgermain",psg:"parissaintgermain",
    bayern:"bayernmunchen",bayernmunich:"bayernmunchen",inter:"intermilan",internazionale:"intermilan",
    sportingcp:"sportinglisbon",sportingclubedeportugal:"sportinglisbon",
    stoke:"stokecity",stokeu18:"stokecityu18",stokeu23:"stokecityu23",
  })[key]??key;
}
function movePair(row) {
  return [moveClub(row.from_club),moveClub(row.to_club)].join("|");
}
function moveSeason(row,iso="") {
  const season=String(row.saison_id??"").match(/^\d{4}/)?.[0];
  return season??(iso?String(Number(iso.slice(0,4))-Number(Number(iso.slice(5,7))<7)):"");
}
function moveDate(row) {
  for(const value of [row.transfer_date,row.date,row.fee_text]){
    const text=String(value??"");
    const iso=text.match(/\b(\d{4}-\d{2}-\d{2})\b/)?.[1];
    if(iso&&validContractDate(iso))return iso;
    const date=text.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if(date){const candidate=date[3]+"-"+date[2]+"-"+date[1];if(validContractDate(candidate))return candidate;}
  }
  return "";
}
function moveKind(row){
  return ({loan_fee:"loan",loan:"loan",end_loan:"end_loan",free:"free",permanent:"permanent",transfer:"permanent"})[row.fee_type]??"unknown";
}
function compatibleKinds(a,b){return a==="unknown"||b==="unknown"||a===b;}
function sameReportedFee(a,b){
  const x=Number(a.row.fee_eur),y=Number(b.row.fee_eur);
  if(!Number.isFinite(x)||!Number.isFinite(y)||!x||!y)return false;
  return Math.abs(x-y)<=Math.max(1000,Math.max(x,y)*.015);
}
function mergeMove(target,source){
  if(!target.iso&&source.iso)target.iso=source.iso;
  if(moveKind(target.row)==="unknown"&&moveKind(source.row)!=="unknown")target.row={...target.row,fee_type:source.row.fee_type};
  if(!Number(target.row.fee_eur)&&Number(source.row.fee_eur)>0&&moveKind(target.row)!=="free")
    target.row={...target.row,fee_eur:source.row.fee_eur};
  return target;
}
function playerMoves(rows,id,archive=[]){
  const byId=new Map(),moves=[],today=new Date().toISOString().slice(0,10);
  for(const row of rows){
    if(!row.tm_id||String(Number(row.tm_id))!==String(id)||!row.from_club||!row.to_club)continue;
    const iso=moveDate(row);if(iso>today)continue;
    const entry={row,iso},pair=movePair(row);
    const sameId=row.transfer_id&&byId.get(String(row.transfer_id));
    const exact=iso&&moves.find(m=>m.iso===iso&&movePair(m.row)===pair&&compatibleKinds(moveKind(m.row),moveKind(row)));
    const existing=sameId||exact;
    if(existing)mergeMove(existing,entry);
    else moves.push(entry);
    if(row.transfer_id)byId.set(String(row.transfer_id),existing||entry);
  }
  const archiveCounts=new Map();
  for(const [iso,from,to] of archive){
    if(!validContractDate(iso)||!from||!to)continue;
    const key=moveSeason({},iso)+"|"+movePair({from_club:from,to_club:to});
    archiveCounts.set(key,(archiveCounts.get(key)??0)+1);
  }
  for(const [iso,from,to,fee] of archive){
    if(!validContractDate(iso)||iso>today||!from||!to)continue;
    const year=Number(iso.slice(0,4))-Number(Number(iso.slice(5,7))<7);
    const row={saison_id:String(year),from_club:from,to_club:to,fee_eur:fee,fee_type:fee===0?"free":"unknown"};
    const entry={row,iso},pair=movePair(row);
    const same=moves.filter(m=>movePair(m.row)===pair);
    // First match the actual date, independent of season-label differences at June/July.
    let match=same.find(m=>m.iso===iso);
    if(!match){
      const seasonOnly=same.filter(m=>!m.iso&&moveSeason(m.row)===String(year));
      const feeMatch=seasonOnly.filter(m=>sameReportedFee(m,entry));
      if(seasonOnly.length===1&&(sameReportedFee(seasonOnly[0],entry)||(archiveCounts.get(String(year)+"|"+pair)??0)<=1))match=seasonOnly[0];
      else if(feeMatch.length===1)match=feeMatch[0];
    }
    if(!match){
      // Sources can differ by a day or two on announcement vs effective transfer date.
      const close=same.filter(m=>m.iso&&Math.abs(Date.parse(m.iso)-Date.parse(iso))<=2*86400000&&sameReportedFee(m,entry)&&moveKind(m.row)==="permanent");
      if(close.length===1)match=close[0];
    }
    if(match)mergeMove(match,entry);
    else moves.push(entry);
  }
  return moves.sort((a,b)=>Number(moveSeason(b.row,b.iso))-Number(moveSeason(a.row,a.iso))||b.iso.localeCompare(a.iso));
}

function reportedFee(row) {
  if (row.fee_type === "free") return "Free transfer";
  const amount = Number(row.fee_eur);
  if (Number.isFinite(amount) && amount > 0) {
    const pounds = amount * poundsPerEuro;
    return new Intl.NumberFormat("en-GB", {
      style:"currency", currency:careerCurrency, currencyDisplay:"narrowSymbol", notation:"compact", maximumFractionDigits:0,
    }).format(careerMoney(pounds));
  }
  return row.fee_type === "loan" || row.fee_type === "end_loan" ? "—" : "Undisclosed";
}

async function renderTransferHistory(player) {
  const token = ++historyRender;
  const status = document.querySelector("#history-status");
  const results = document.querySelector("#history-results");
  const source = document.querySelector("#history-source");
  results.replaceChildren();
  source.hidden = true;
  status.textContent = player ? "Loading transfer history…" : "Transfer history unavailable.";
  if (!player) return;
  const careerReturn=realLoanReturnForPlayer(player,player.club);
  const careerRows=cpuMovesFor(player).slice().reverse().map(move=>[move.date,move.from,move.to,move.kind==="release"?"Contract expired (career)":move.kind==="free-signing"?"Free transfer (career)":"Transfer (career)",move.fee?budgetLabel(move.fee):"—"]);
  careerRows.push(...careerLoanHistoryRows(player));
  if(careerReturn?.realLoanBorrower)careerRows.push([careerReturn.loanReturnDate??"2027-07-01",careerReturn.realLoanBorrower,careerReturn.club,"Loan return (career)","—"]);
  careerRows.sort((a,b)=>b[0].localeCompare(a[0]));
  const makeTable=()=>{
    const table=document.createElement("table"),header=table.insertRow();
    for(const label of ["Date / season","From","To","Move","Reported fee"]){const heading=document.createElement("th");heading.scope="col";heading.textContent=label;header.append(heading);}
    for(const cells of careerRows){const row=table.insertRow();for(const cell of cells)row.insertCell().textContent=cell;}
    return table;
  };
  const careerOnly=()=>{if(careerRows.length)results.replaceChildren(makeTable());};
  if(player.fictional){
    careerRows.push([player.academyYear+"-07-01","Academy",player.academyClub,"Youth graduate (career)","—"]);
    status.textContent="Fictional career player · Simulated transfer history";
    careerOnly();return;
  }
  if (!player.transfermarktId) await loadMarketValues();
  if (token !== historyRender) return;
  const id = playerTransfermarktId(player);
  if (!id) {
    status.textContent = "No verified Transfermarkt profile match.";
    careerOnly();return;
  }
  source.href = "https://www.transfermarkt.com/s/transfers/spieler/" + id;
  source.hidden = false;
  try {
    const [recent, archived] = await Promise.allSettled([
      player.archiveKey ? [] : (transferHistoryRequest ??= loadTransferHistory().catch(error => {
        transferHistoryRequest = null;
        throw error;
      })),
      loadTransferArchive(player.archiveKey),
    ]);
    if (token !== historyRender) return;
    if (archived.status === "rejected" && (player.archiveKey || recent.status === "rejected")) throw new Error("History unavailable.");
    const moves = playerMoves(recent.value ?? [], id, archived.value?.[id] ?? []);
    status.textContent = player.archiveKey
      ? (moves.length ? "Archived moves through July 6, 2026. See Transfermarkt for newer moves."
        : "No moves in the July 2026 archive. See Transfermarkt for full history.")
      : recent.status === "rejected" || archived.status === "rejected"
        ? "One source couldn’t load. Showing available records."
        : moves.length ? "" : "No moves in the available datasets.";
    if (!moves.length&&!careerRows.length) return;
    const table=makeTable();
    for (const {row,iso} of moves) {
      const year = Number(row.saison_id);
      const season = Number.isInteger(year) && year >= 1900 ? year + "/" + String(year + 1).slice(-2) : "—";
      const kind = ({loan:"Loan", end_loan:"Loan return", free:"Free transfer", loan_fee:"Loan"})[row.fee_type] ?? "Transfer";
      const cells = [iso || season,row.from_club,row.to_club,kind,reportedFee(row)];
      const line = table.insertRow();
      for (const cell of cells) line.insertCell().textContent = cell;
    }
    results.append(table);
  } catch {
    if (token === historyRender) {status.textContent = "Historical sources couldn’t load. Reopen this profile to retry.";careerOnly();}
  }
}
