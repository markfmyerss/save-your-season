const openExtension = document.querySelector("#open-contract-extension");
const extensionForm = document.querySelector("#contract-extension");
const extensionYears = document.querySelector("#contract-extension-years");
const extensionWage = document.querySelector("#contract-extension-wage");
const extensionPreview = document.querySelector("#contract-extension-expiry");
const extensionStatus = document.querySelector("#contract-extension-status");

function resetContractExtension(player) {
  closeContractExtension();
  openExtension.hidden = !player || careerComplete() || Boolean(realWorldLoanInfo(player,managedClub)||activeIncomingLoanForPlayer(player));
  setExtensionStatus("");
}

function closeContractExtension() {
  openExtension.setAttribute("aria-expanded", "false");
  extensionForm.hidden = true;
}

function activeExtensionPlayer() {
  if (careerComplete()) return null;
  const [view, id] = location.hash.slice(1).split("/");
  const player = view === "squad-player" ? managedPlayerByProfileId(id) : null;
  return player && !realWorldLoanInfo(player,managedClub) && !activeIncomingLoanForPlayer(player) ? {player, profile:squadProfilePlayer(id)} : null;
}

function extensionExpiry(profile, years) {
  const today = iso(simulationDate);
  const currentExpiry = contractExpiryForOffers(playerContractEnd(profile));
  // When there is no usable expiry, add the selected term to the end of the current season.
  const seasonEnd = String(Number(today.slice(0, 4)) + Number(today.slice(5) > "06-30")) + "-06-30";
  const base = currentExpiry && currentExpiry >= today ? currentExpiry : seasonEnd;
  const [year, month, day] = base.split("-").map(Number);
  const endYear = year + years;
  const lastDay = new Date(Date.UTC(endYear, month, 0)).getUTCDate();
  return iso(new Date(Date.UTC(endYear, month - 1, Math.min(day, lastDay))));
}

function showExtensionPreview(profile) {
  extensionPreview.textContent = "New expiry · " + contractDateText(extensionExpiry(profile, Number(extensionYears.value)));
}

function setExtensionStatus(message) {
  extensionStatus.textContent = message;
  extensionStatus.hidden = !message;
}

openExtension.addEventListener("click", async () => {
  const hash = location.hash;
  const target = activeExtensionPlayer();
  if (!target) return;
  if (!extensionForm.hidden) {
    closeContractExtension();
    return;
  }

  if (!target.profile.careerContract && !target.profile.transfermarktId && !target.profile.promoted &&
      (marketValueState === "idle" || marketValueState === "loading")) {
    openExtension.disabled = true;
    setExtensionStatus("Loading current contract…");
    await loadMarketValues();
    openExtension.disabled = false;
    if (location.hash !== hash) return;
  }

  const current = activeExtensionPlayer();
  if (!current) return;
  extensionYears.value = "1";
  extensionWage.value = String(Math.round(careerMoney(playerWeeklyWage(current.profile).pounds)));
  showExtensionPreview(current.profile);
  setExtensionStatus("");
  extensionForm.hidden = false;
  openExtension.setAttribute("aria-expanded", "true");
  extensionYears.focus();
});

extensionYears.addEventListener("change", () => {
  const current = activeExtensionPlayer();
  if (current) showExtensionPreview(current.profile);
});

document.querySelector("#cancel-contract-extension").addEventListener("click", () => {
  closeContractExtension();
  openExtension.focus();
});

extensionForm.addEventListener("submit", async event => {
  event.preventDefault();
  const current = activeExtensionPlayer();
  if (extensionForm.hidden || !current) return;
  const {player, profile} = current;
  const years = Number(extensionYears.value);
  const weeklyGbp = careerPounds(Number(extensionWage.value));
  if (![1, 2, 3].includes(years) || !Number.isSafeInteger(weeklyGbp) || weeklyGbp < 1) {
    setExtensionStatus("Choose a term and enter a positive weekly wage.");
    return;
  }
  const previous = player.careerContract;
  const expiry = extensionExpiry(profile, years);
  player.careerContract = {expiry, weeklyGbp};
  if (!await autosaveCareerChange()) {
    if (previous) player.careerContract = previous;
    else delete player.careerContract;
    setExtensionStatus("The extension could not be saved. Reopen the career or check browser storage.");
    return;
  }
  renderContractFacts(activeExtensionPlayer().profile);
  closeContractExtension();
  openExtension.focus();
  setExtensionStatus("Contract extended to " + contractDateText(expiry) + " at " + weeklyWageText(weeklyGbp) + " per week.");
});
