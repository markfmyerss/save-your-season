// Club hub with optional board tracking.
// Optional club news and live decision inbox.
const clubManagementModes={
 off:{label:"Off",detail:"Board and role tracking, individual focuses and club news are paused. Balanced development and captaincy remain available."},
 advisory:{label:"Advisory",detail:"Recommended. Board and squad-role information, optional development plans and club news without extra obligations."},
 active:{label:"Active",detail:"More prominent board objectives and progress. No extra simulation pauses or penalties."}
};
const clubManagementState={
 version:1,news:newsRestore(restoredSeason?.clubManagement?.news),training:trainingRestore(restoredSeason?.clubManagement?.training),leadership:leadershipRestore(restoredSeason?.clubManagement?.leadership),board:boardRestore(restoredSeason?.clubManagement?.board),mode:Object.hasOwn(clubManagementModes,restoredSeason?.clubManagement?.mode)?restoredSeason.clubManagement.mode:"advisory"
};
function clubManagementSaveState(news=newsSaveState()){return {...clubManagementState,news,leadership:leadershipSaveState(),training:trainingSaveState()};}
function cmNode(tag,cls,content){const n=document.createElement(tag);if(cls)n.className=cls;if(content!=null)n.textContent=content;return n;}
function cmText(id,value){document.getElementById(id).textContent=value;}
function cmUpdateMode(){
 const mode=clubManagementModes[clubManagementState.mode];
 for(const b of document.querySelectorAll("[data-cm-mode]"))b.setAttribute("aria-pressed",String(b.dataset.cmMode===clubManagementState.mode));
 cmText("cm-mode-label",mode.label);cmText("cm-mode-detail",mode.detail);cmText("cm-calendar-mode",mode.label);
}
async function cmSetMode(mode){
 if(!Object.hasOwn(clubManagementModes,mode)||mode===clubManagementState.mode)return;
 trainingUpdate();newsUpdate();
 const old=clubManagementState.mode,oldBoard=structuredClone(clubManagementState.board),oldLeadership=structuredClone(clubManagementState.leadership),oldTraining=structuredClone(clubManagementState.training),oldNews=structuredClone(clubManagementState.news);clubManagementState.mode=mode;
 leadershipModeChanged(mode,old);
 if(mode==="off"&&clubManagementState.board.current&&!clubManagementState.board.current.finalized)clubManagementState.board.current.paused=true;
 if(!await storeSeason()){clubManagementState.mode=old;clubManagementState.board=oldBoard;clubManagementState.leadership=oldLeadership;clubManagementState.training=oldTraining;clubManagementState.news=oldNews;cmUpdateMode();boardRender();leadershipRender();trainingRender();newsRender();cmText("cm-mode-feedback","Could not save the setting. Your previous preference is unchanged.");return;}
 cmUpdateMode();boardRender();leadershipRender();trainingRender();newsRender();cmText("cm-mode-feedback",clubManagementModes[mode].label+" management preference saved.");
}
function cmCurrentFixture(){
 if(atEnd)return null;
 return active?.fixture??nextManagedFixture??remainingManagedFixtures.find(f=>f.date>=iso(simulationDate)&&!results.has(f.date))??null;
}
function cmFixtureText(f){
 if(!f)return careerComplete()?"Career complete":activeTransferWindow()==="summer"&&atEnd?"Summer transfer window":"No upcoming fixture";
 return f.opponent+(f.home?" · Home":" · Away");
}
function renderClubManagement(){
 cmUpdateMode();cmText("cm-mode-feedback","");
 const f=cmCurrentFixture(),players=managedPlayers(),table=rankedStandings(),i=table.findIndex(r=>r.club===managedClub),standing=i>=0?table[i]:null;
 const offers=realisticTransfers()?pendingMarketOffers().filter(o=>o.deadline>=marketToday()).length:0,{active:loans,options}=tcLoanCounts();
 const unavailable=f&&availabilityEnabled()?players.filter(p=>availabilityCondition(p,managedClub,f.competition??null)):null;
 const hero=document.getElementById("cm-identity"),crest=document.getElementById("cm-crest");
 tlClubStyle(hero,managedClub,"--cm-kit");crest.replaceChildren(tlCrest(managedClub));
 cmText("cm-club-name",managedClub);cmText("cm-season",careerLeagueName+" · "+careerSeasonLabel(seasonYear)+" · "+seasonDateLabel());
 cmText("cm-rank",standing?.played?boardOrdinal(i+1):"—");
 cmText("cm-rank-detail",standing?standing.points+" pts · "+standing.played+" played":"League position unavailable");
 cmText("cm-squad-size",players.length);cmText("cm-squad-detail",unavailable?unavailable.length?unavailable.length+" unavailable for next fixture":"All available for next fixture":f?"Injury and discipline mode off":"Senior squad");
 cmText("cm-actions-count",offers+options);cmText("cm-actions-detail",offers+" offer"+(offers===1?"":"s")+" · "+options+" purchase option"+(options===1?"":"s"));
 cmText("cm-fixture",cmFixtureText(f));cmText("cm-fixture-date",f?tcDate(f.date):activeTransferWindow()==="summer"?"Review your summer recruitment":"");
 const fixtureCrest=document.getElementById("cm-fixture-crest");fixtureCrest.replaceChildren();fixtureCrest.hidden=!f;if(f)fixtureCrest.append(tlCrest(f.opponent));
 boardRender();
 leadershipRender();
 trainingRender();
 cmText("cm-transfer-summary",activeTransferWindow()?budgetLabel(budget)+" available · "+loans+" active loan"+(loans===1?"":"s"):"Window closed · "+loans+" active loan"+(loans===1?"":"s"));
 newsUpdate();newsRender();
}
for(const button of document.querySelectorAll("[data-cm-mode]"))button.addEventListener("click",()=>cmSetMode(button.dataset.cmMode));
cmUpdateMode();

const cmSettings=document.getElementById("cm-settings"),cmModeButton=document.getElementById("cm-mode-label");
cmModeButton.addEventListener("click",()=>{cmSettings.open=!cmSettings.open;if(cmSettings.open)cmSettings.scrollIntoView({block:"nearest",behavior:"auto"});});
cmSettings.addEventListener("toggle",()=>cmModeButton.setAttribute("aria-expanded",String(cmSettings.open)));
