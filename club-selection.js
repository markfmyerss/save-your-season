const clubGrid = document.querySelector("#club-grid");
const careerFeedback = document.querySelector("#career-feedback");
const savesDialog = document.querySelector("#saves-dialog");
const savesList = document.querySelector("#saves-list");
const savesFeedback = document.querySelector("#saves-feedback");
let enteringCareer = false;
let selectedCustomRatings=[];
const ratingInput=document.querySelector("#custom-ratings-file"),ratingClear=document.querySelector("#custom-ratings-clear"),ratingFeedback=document.querySelector("#custom-ratings-feedback");
let ratingReading=false;
document.querySelector("#custom-ratings-choose").addEventListener("click",()=>ratingInput.click());
ratingInput.addEventListener("change",async()=>{
 const file=ratingInput.files?.[0];if(!file)return;ratingReading=true;ratingFeedback.textContent="Checking ratings…";
 try{if(file.size>2_000_000)throw Error("Ratings file is too large");selectedCustomRatings=parseCustomRatingText(await file.text());ratingFeedback.textContent=selectedCustomRatings.length+" ratings ready. Unmatched players use default ratings.";ratingClear.hidden=false;}
 catch(error){selectedCustomRatings=[];ratingClear.hidden=true;ratingFeedback.textContent="File not loaded. "+error.message;ratingInput.value="";}
 finally{ratingReading=false;}
});
ratingClear.addEventListener("click",()=>{selectedCustomRatings=[];ratingInput.value="";ratingClear.hidden=true;ratingFeedback.textContent="Default independent ratings selected.";});

function resetClubSelection() {
  enteringCareer = false;
  clubGrid.removeAttribute("aria-busy");
  clubGrid.querySelector("[data-selected]")?.removeAttribute("data-selected");
  careerFeedback.textContent = "";
}

function startCareer(club, card) {
  if (enteringCareer || ratingReading) return;
  const id=crypto.randomUUID();
  try{if(selectedCustomRatings.length)sessionStorage.setItem(customRatingKey(id),JSON.stringify(selectedCustomRatings));}
  catch{careerFeedback.textContent="Could not prepare the local ratings file. Please free some browser storage or use default ratings.";return;}
  enteringCareer = true;
  card.setAttribute("data-selected", "");
  clubGrid.setAttribute("aria-busy", "true");
  careerFeedback.textContent = "Opening " + club + "…";
  location.assign(careerUrl(id, club));
}

function readCareers() {
  const careers = [];
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index);
    const id = key === legacySaveKey ? legacyCareerId
      : key?.startsWith(careerSavePrefix) ? key.slice(careerSavePrefix.length) : null;
    if (!validCareerId(id) || key !== careerStorageKey(id)) continue;
    const raw = localStorage.getItem(key);
    if (raw === null) continue;
    try {
      const save = parseSeasonSave(raw);
      careers.push({id, raw, club:save.managedClub ?? originalManagedClub, date:save.clock.date,
        complete:save.clock.atEnd, savedAt:Number(save.savedAt) || 0});
    } catch {
      careers.push({id, raw, club:null, savedAt:0});
    }
  }
  return careers.sort((a, b) => b.savedAt - a.savedAt || (b.date ?? "").localeCompare(a.date ?? ""));
}

function deleteCareer(career) {
  if (!window.confirm("Delete " + (career.club ? "this " + career.club + " career" : "this unreadable save") + "?")) return;
  try {
    const key = careerStorageKey(career.id);
    if (localStorage.getItem(key) !== career.raw) {
      renderSaves();
      savesFeedback.textContent = "This save changed in another tab. Review it before deleting.";
      return;
    }
    localStorage.removeItem(key);
    if (career.id !== legacyCareerId) localStorage.removeItem(shortlistKey(career.id, career.club));
    renderSaves();
    savesFeedback.textContent = "Career deleted." + (savesList.children.length ? "" : " Choose a club to start a new one.");
  } catch {
    savesFeedback.textContent = "The browser could not delete this save.";
  }
}

// Backups carry the unmodified compact save and its separate shortlist.
// Import always allocates a fresh key; no existing career is ever overwritten.
const careerBackupFormat = "save-your-season-career";
const careerBackupVersion = 1;
const importSaveButton = document.querySelector("#import-save-button");
const importSaveFile = document.querySelector("#import-save-file");
let importingCareer = false;

function readBackupShortlist(raw) {
  if (raw == null) return [];
  const items = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (!Array.isArray(items) || !items.every(item => typeof item === "string")) {
    throw new Error("Invalid shortlist");
  }
  return [...new Set(items)];
}
function exportCareer(career) {
  try {
    const raw = localStorage.getItem(careerStorageKey(career.id));
    if (raw === null) throw new Error("Save missing");
    const save = parseSeasonSave(raw);
    const club = save.managedClub ?? originalManagedClub;
    const shortlist = readBackupShortlist(localStorage.getItem(shortlistKey(career.id, club)));
    const payload = {format:careerBackupFormat, version:careerBackupVersion, exportedAt:new Date().toISOString(),
      save:JSON.parse(raw), shortlist};
    const blob = new Blob([JSON.stringify(payload)], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "save-your-season-" + club.toLowerCase().replace(/[^a-z0-9]+/g,"-") + "-" + save.clock.date + ".json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    savesFeedback.textContent = "Career backup downloaded. Keep it somewhere safe.";
  } catch {
    savesFeedback.textContent = "This career could not be exported. It may have changed or become unreadable.";
  }
}

async function importCareerFile(file) {
  if (!file || importingCareer) return;
  importingCareer = true;
  importSaveButton.disabled = true;
  savesFeedback.textContent = "Checking career backup…";
  let raw, shortlist, club;
  try {
    if (file.size > 20 * 1024 * 1024) throw new Error("Backup too large");
    const data = JSON.parse(await file.text());
    const wrapped = data?.format === careerBackupFormat;
    if (wrapped && data.version !== careerBackupVersion) throw new Error("Unsupported backup version");
    // Also accept an older raw career JSON backup. Never rewrite the compact league.
    raw = JSON.stringify(wrapped ? data.save : data);
    const save = parseSeasonSave(raw);
    // Older backup files may contain a large uncompressed history. Preserve
    // the compact league and only migrate its immutable archive.
    const compact=JSON.parse(raw);
    if(save.archive&&!compact.archive?.codec){
      compact.archive=packCareerArchive(save.archive);
      raw=JSON.stringify(compact);
    }
    raw=JSON.stringify(packCareerSaveSections(JSON.parse(raw)));
    club = save.managedClub ?? originalManagedClub;
    shortlist = readBackupShortlist(wrapped ? data.shortlist : []);
  } catch {
    savesFeedback.textContent = "This file is not a valid or supported Save Your Season career backup. No saves were changed.";
    importingCareer = false;importSaveButton.disabled = false;
    return;
  }
  let id, saveKey, listKey;
  try {
    do { id = crypto.randomUUID(); saveKey = careerStorageKey(id); listKey = shortlistKey(id, club); }
    while (localStorage.getItem(saveKey) !== null || localStorage.getItem(listKey) !== null);
    // Write the two keys as one logical import; roll back only new keys on failure.
    localStorage.setItem(saveKey, raw);
    try {
      if (shortlist.length) localStorage.setItem(listKey, JSON.stringify(shortlist));
    } catch (error) {
      localStorage.removeItem(saveKey);
      localStorage.removeItem(listKey);
      throw error;
    }
    renderSaves();
    savesFeedback.textContent = club + " career imported as a new save. Your existing saves are unchanged.";
  } catch {
    savesFeedback.textContent = "This browser could not store the backup. It may be out of storage. Your existing saves are unchanged.";
  } finally {
    importingCareer = false;importSaveButton.disabled = false;
  }
}
importSaveButton.addEventListener("click", () => importSaveFile.click());
importSaveFile.addEventListener("change", async () => {
  const file = importSaveFile.files?.[0];
  importSaveFile.value = "";
  await importCareerFile(file);
});

const gameDateFormat = new Intl.DateTimeFormat("en-GB", {
  day:"numeric", month:"long", year:"numeric", timeZone:"UTC",
});
const savedTimeFormat = new Intl.DateTimeFormat("en-GB", {dateStyle:"medium", timeStyle:"short"});

function saveListItem(career) {
  const row = document.createElement("li");
  row.className = "save-entry";
  const details = document.createElement("span");
  details.className = "save-details";
  const name = document.createElement("strong");
  name.textContent = career.club ?? "Unreadable save";
  details.append(name);

  if (career.club) {
    const date = document.createElement("small");
    const dateText = gameDateFormat.format(new Date(career.date + "T00:00:00Z"));
    date.textContent = career.complete ? "Season complete · " + dateText : dateText;
    details.append(date);
    const savedAt = new Date(career.savedAt);
    if (career.savedAt && Number.isFinite(savedAt.getTime())) {
      const timestamp = document.createElement("small");
      timestamp.textContent = "Saved " + savedTimeFormat.format(savedAt);
      details.append(timestamp);
    }
    const resume = document.createElement("a");
    resume.className = "save-link";
    resume.href = careerUrl(career.id);
    resume.setAttribute("aria-label", "Open " + career.club + " career · " + dateText
      + (career.savedAt && Number.isFinite(savedAt.getTime()) ? " · Saved " + savedTimeFormat.format(savedAt) : ""));
    resume.append(clubCrest(career.club), details);
    row.append(resume);
  } else {
    row.append(details);
  }

  const controls = document.createElement("div");controls.className="save-entry-actions";
  if (career.club) {
    const download=document.createElement("button");
    download.type="button";download.className="saves-button save-export";download.textContent="Export";
    download.setAttribute("aria-label","Export "+career.club+" save");
    download.addEventListener("click",()=>exportCareer(career));
    controls.append(download);
  }
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "saves-button save-delete";
  remove.textContent = "Delete";
  remove.setAttribute("aria-label", "Delete " + (career.club ?? "unreadable") + " save");
  remove.addEventListener("click", () => deleteCareer(career));
  controls.append(remove);row.append(controls);
  return row;
}

function renderSaves() {
  try {
    const careers = readCareers();
    savesList.replaceChildren(...careers.map(saveListItem));
    savesFeedback.textContent = careers.length ? "" : "No saved careers yet. Choose a club to start one.";
  } catch {
    savesList.replaceChildren();
    savesFeedback.textContent = "Browser storage is unavailable.";
  }
}

function openSaves() {
  renderSaves();
  if (!savesDialog.open) savesDialog.showModal();
}

document.querySelector("#open-saves").addEventListener("click", openSaves);
savesDialog.addEventListener("close", () => {
  if (location.hash === "#my-saves") history.replaceState(null, "", location.pathname + location.search);
});
window.addEventListener("hashchange", () => {
  if (location.hash === "#my-saves") openSaves();
});
window.addEventListener("pageshow", () => {
  resetClubSelection();
  if (location.hash === "#my-saves") openSaves();
});

const leagueChoices = document.querySelectorAll("#competition-choice button");
function renderClubChoices(league) {
  resetClubSelection();
  for (const button of leagueChoices) button.setAttribute("aria-pressed", String(button.dataset.league === league));
  const clubs = careerClubs.filter(club => laLigaClubNames.has(club) === (league === "laliga"));
  clubGrid.replaceChildren(...clubs.map(club => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "club-choice";
    if (["Everton", "Liverpool", "Nottingham Forest"].includes(club)) card.dataset.crestOutline = "light";
    applyHomeKit(card, club, "--card-kit");
    const name = document.createElement("strong");
    name.textContent = club;
    const arrow = document.createElement("span");
    arrow.textContent = "→";
    arrow.setAttribute("aria-hidden", "true");
    card.append(clubCrest(club), name, arrow);
    card.addEventListener("click", () => startCareer(club, card));
    return card;
  }));
}
for (const button of leagueChoices) {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") !== "true") renderClubChoices(button.dataset.league);
  });
}
renderClubChoices("premier");
if (location.hash === "#my-saves") openSaves();
