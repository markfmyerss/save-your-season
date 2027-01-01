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
 const file=ratingInput.files?.[0];if(!file)return;ratingReading=true;document.querySelector("#setup-start").disabled=true;ratingFeedback.textContent="Checking ratings…";
 try{if(file.size>2_000_000)throw Error("Ratings file is too large");selectedCustomRatings=parseCustomRatingText(await file.text());ratingFeedback.textContent=selectedCustomRatings.length+" ratings ready. Unmatched players use default ratings.";ratingClear.hidden=false;}
 catch(error){selectedCustomRatings=[];ratingClear.hidden=true;ratingFeedback.textContent="File not loaded. "+error.message;ratingInput.value="";}
 finally{ratingReading=false;document.querySelector("#setup-start").disabled=enteringCareer;}
});
ratingClear.addEventListener("click",()=>{selectedCustomRatings=[];ratingInput.value="";ratingClear.hidden=true;ratingFeedback.textContent="Default independent ratings selected.";});

function resetClubSelection() {
  enteringCareer = false;
  clubGrid.removeAttribute("aria-busy");
  clubGrid.querySelector("[data-selected]")?.removeAttribute("data-selected");
  careerFeedback.textContent = "";
}

const setupPage=document.querySelector("#career-setup"),setupForm=document.querySelector("#career-setup-form"),chooserPage=document.querySelector("#club-chooser"),setupFeedback=document.querySelector("#setup-feedback");
let setupClub=null,setupCard=null;
function syncSetupFields(){
 const custom=setupForm.elements.budget.value==="custom";
 const symbol=careerCurrencySymbols[setupForm.elements.currency.value];
 for(const label of setupForm.querySelectorAll("[data-setup-currency]"))label.textContent=symbol;
 document.querySelector("#setup-custom-budgets").hidden=!custom;
 for(const name of ["january","summer"])setupForm.elements[name].disabled=!custom;
 setupForm.elements.offerPause.disabled=setupForm.elements.transfers.value!=="realistic";
}
setupForm.addEventListener("change",syncSetupFields);
function openCareerSetup(club,card){
 if(enteringCareer)return;
 setupClub=club;setupCard=card;
 setupForm.reset();
 // Imported ratings are held in memory independently of the career settings.
 const league=careerStartLeague(club);
 setupForm.elements.currency.value=league.currency;
 document.querySelector("#setup-crest").replaceChildren(clubCrest(club));
 document.querySelector("#setup-league").textContent=league.name+" · 2026/27";
 document.querySelector("#setup-club").textContent=club;
 syncSetupFields();setupFeedback.textContent="";
 chooserPage.hidden=true;setupPage.hidden=false;
 window.scrollTo(0,0);document.querySelector("#career-setup-title").focus({preventScroll:true});
}
document.querySelector("#setup-back").addEventListener("click",()=>{
 if(enteringCareer||ratingReading)return;
 setupPage.hidden=true;chooserPage.hidden=false;setupCard?.focus();
});
setupForm.addEventListener("submit",event=>{
 event.preventDefault();if(!setupClub||enteringCareer||ratingReading)return;
 const fields=setupForm.elements;
 const params=new URLSearchParams({setup:"1",currency:fields.currency.value,budget:fields.budget.value,fitness:fields.fitness.value,availability:fields.availability.value,management:fields.management.value,transfers:fields.transfers.value,offerPause:fields.offerPause.checked?"1":"0",scope:fields.scope.value,speed:fields.speed.value});
 if(fields.budget.value==="custom"){
  for(const key of ["january","summer"]){
   const amount=fields[key].valueAsNumber;
   if(!Number.isFinite(amount)||amount<0||!Number.isSafeInteger(Math.round(amount*1e6))){setupFeedback.textContent="Enter a valid non-negative budget for both windows.";return;}
   params.set(key,String(amount));
  }
 }
 startCareer(setupClub,setupCard,params);
});
function startCareer(club, card, settings) {
  if (enteringCareer || ratingReading) return;
  const id=crypto.randomUUID();
  try{if(selectedCustomRatings.length)sessionStorage.setItem(customRatingKey(id),JSON.stringify(selectedCustomRatings));}
  catch{setupFeedback.textContent="Could not prepare the local ratings file. Please free some browser storage or use default ratings.";return;}
  enteringCareer = true;
  card.setAttribute("data-selected", "");
  clubGrid.setAttribute("aria-busy", "true");
  setupFeedback.textContent = "Opening " + club + "…";
  document.querySelector("#setup-start").disabled=true;
  const url=new URL(careerUrl(id,club),location.href);
  for(const [key,value] of settings)url.searchParams.set(key,value);
  location.assign(url.href);
}

let careerLibraryWarning="";
async function readCareers() {
  let records=[];
  careerLibraryWarning="";
  try{records=await listCareerRecords();}catch{careerLibraryWarning="Career storage is unavailable. Legacy copies can still be exported if accessible.";}
  const ids=new Set(records.map(r=>r.id)),careers=records.map(r=>({...r,source:"durable"}));
  try{
    for(let index=0;index<localStorage.length;index++){
      const key=localStorage.key(index),id=key===legacySaveKey?legacyCareerId:key?.startsWith(careerSavePrefix)?key.slice(careerSavePrefix.length):null;
      if(!validCareerId(id)||key!==careerStorageKey(id))continue;
      const raw=localStorage.getItem(key);if(raw===null)continue;
      try{careers.push({...readLegacyCareer(id,raw),source:"legacy",conflict:ids.has(id)});}
      catch{careers.push({id,raw,source:"legacy",conflict:ids.has(id),club:null,savedAt:0});}
    }
  }catch{careerLibraryWarning+=(careerLibraryWarning?" ":"")+"Legacy browser storage is unavailable.";}
  return careers.sort((a,b)=>b.savedAt-a.savedAt||(b.date??"").localeCompare(a.date??""));
}
async function deleteCareer(career){
  if(!window.confirm("Delete "+(career.club?"this "+career.club+" career":"this unreadable save")+"?"))return;
  try{
    if(career.source==="durable"){
      if(legacyCareerRaw(career.id)!==null)throw Error("A separate legacy copy remains. Export or delete that copy first.");
      await removeCareerRecord(career.id,career.revision);
    }else{
      if(localStorage.getItem(careerStorageKey(career.id))!==career.raw)throw new CareerConflictError();
      if(career.club){if(!cleanLegacyCareer(career))throw new CareerConflictError();}
      else localStorage.removeItem(careerStorageKey(career.id));
    }
    await renderSaves();
    savesFeedback.textContent="Career deleted."+(savesList.children.length?"":" Choose a club to start a new one.");
  }catch(error){savesFeedback.textContent=error.name==="CareerConflictError"?"This save changed in another tab. Reopen My Saves before deleting.":error.message||"The browser could not delete this save.";}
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
async function exportCareer(career){
  try{
    const record=career.source==="durable"?await getCareerRecord(career.id):readLegacyCareer(career.id);
    if(!record)throw Error("Save missing");
    const save=parseSeasonSave(record.raw),club=save.managedClub??originalManagedClub;
    downloadCareerPayload(record.raw,record.shortlist,"save-your-season-"+club.toLowerCase().replace(/[^a-z0-9]+/g,"-")+"-"+save.clock.date+".json");
    savesFeedback.textContent="Career backup downloaded. Keep it somewhere safe.";
  }catch{
    // Preserve access to the bytes even if validation failed; raw recovery is
    // not presented as a valid playable backup.
    try{
      const raw=career.source==="durable"?(await getCareerRecord(career.id))?.raw:legacyCareerRaw(career.id);
      if(typeof raw!=="string")throw Error();
      const url=URL.createObjectURL(new Blob([raw],{type:"application/json"})),link=document.createElement("a");
      link.href=url;link.download="save-your-season-unreadable-"+career.id+".json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      savesFeedback.textContent="Downloaded raw recovery data. This copy did not pass save validation.";
    }catch{savesFeedback.textContent="This career could not be exported.";}
  }
}

async function importCareerFile(file) {
  if (!file || importingCareer) return;
  importingCareer = true;
  importSaveButton.disabled = true;
  savesFeedback.textContent = "Checking career backup…";
  let raw, shortlist, club, meta;
  try {
    if (file.size > careerBackupLimit) throw new Error("Backup too large");
    const data = JSON.parse(await file.text());
    const wrapped = data?.format === careerBackupFormat;
    if (wrapped && data.version !== careerBackupVersion) throw new Error("Unsupported backup version");
    // Also accept an older raw career JSON backup. Never rewrite the compact league.
    raw = JSON.stringify(wrapped ? data.save : data);
    const save = parseSeasonSave(raw);
    club=save.managedClub??originalManagedClub;meta=careerMetadata(save);
    shortlist=validateCareerShortlist(wrapped?readBackupShortlist(data.shortlist):[]);
  } catch {
    savesFeedback.textContent = "This file is not a valid or supported Save Your Season career backup. No saves were changed.";
    importingCareer = false;importSaveButton.disabled = false;
    return;
  }
  try {
    let id;
    do{id=crypto.randomUUID();}while(legacyCareerRaw(id)!==null);
    await commitCareerRecord(id,null,raw,shortlist,meta);
    await renderSaves();
    savesFeedback.textContent=club+" career imported as a new save. Your existing saves are unchanged.";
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
  name.textContent = (career.club ?? "Unreadable save")+(career.source==="legacy"?(career.conflict?" · Separate legacy copy":" · Legacy save"):"");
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
    const resume = document.createElement(career.conflict||careerLibraryWarning&&career.source==="legacy"?"span":"a");
    resume.className = "save-link";
    if(!career.conflict&&!(careerLibraryWarning&&career.source==="legacy"))resume.href = careerUrl(career.id);
    resume.setAttribute("aria-label", "Open " + career.club + " career · " + dateText
      + (career.savedAt && Number.isFinite(savedAt.getTime()) ? " · Saved " + savedTimeFormat.format(savedAt) : ""));
    resume.append(clubCrest(career.club), details);
    row.append(resume);
  } else {
    row.append(details);
  }

  const controls = document.createElement("div");controls.className="save-entry-actions";
  {
    const download=document.createElement("button");
    download.type="button";download.className="saves-button save-export";download.textContent="Export";
    download.setAttribute("aria-label","Export "+(career.club??"unreadable")+" save");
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

let renderSavesSequence=0;
async function renderSaves() {
  const sequence=++renderSavesSequence;
  try {
    savesFeedback.textContent="Loading saved careers…";
    const careers = await readCareers();
    if(sequence!==renderSavesSequence)return;
    savesList.replaceChildren(...careers.map(saveListItem));
    savesFeedback.textContent = careerLibraryWarning||(careers.length ? "" : "No saved careers yet. Choose a club to start one.");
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
  document.querySelector("#setup-start").disabled=false;
  if (location.hash === "#my-saves") openSaves();
});

if(!pinnedCareersOpen)for(const id of Object.keys(worldScopedDefinitions))document.querySelector('#competition-choice [data-league="'+id+'"]')?.remove();
const leagueChoices = document.querySelectorAll("#competition-choice button");
function renderClubChoices(league) {
  resetClubSelection();
  for (const button of leagueChoices) button.setAttribute("aria-pressed", String(button.dataset.league === league));
  const definition = careerLeagueCatalog.bySelection(league) ?? careerPinnedCatalog.bySelection(league);
  const clubs = careerStartCatalog(definition?.id).clubsFor(definition?.id);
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
    if (!canStartCareerAt(club)) {
      const note = document.createElement("small");
      note.className = "club-choice-note";
      note.textContent = "Not available yet. " + (careerClubsOnHold[club] ?? "");
      name.append(note);arrow.remove();
      card.disabled = true;
      return card;
    }
    card.addEventListener("click", () => openCareerSetup(club, card));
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
