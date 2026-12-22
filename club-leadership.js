// Phase 5C: automatic/manual captaincy and optional, informational squad roles.
// No match, skill, transfer, morale, selection or finance modifiers.
const leadershipRecentLimit=10;
function leadershipRestore(saved){
 const validRef=r=>r&&typeof r.id==="string"&&typeof r.name==="string"?{id:r.id,name:r.name}:null;
 if(saved?.version!==1)return {version:1,captain:null,vice:null,roles:{},recent:[],pending:null,trackingSince:null};
 const captain=validRef(saved.captain),vice=validRef(saved.vice);
 const roles=Object.fromEntries(Object.entries(saved.roles??{}).filter(([id,r])=>typeof id==="string"&&leadershipRoleValid(r?.role)&&typeof r.since==="string").slice(0,100));
 return {version:1,captain,vice:vice?.id===captain?.id?null:vice,roles,
   recent:Array.isArray(saved.recent)?saved.recent.filter(r=>typeof r?.date==="string"&&typeof r.key==="string"&&Array.isArray(r.players)).slice(-leadershipRecentLimit):[],
   pending:saved.pending&&Array.isArray(saved.pending.players)?saved.pending:null,trackingSince:typeof saved.trackingSince==="string"?saved.trackingSince:null};
}
function leadershipState(){return clubManagementState.leadership;}
function leadershipSaveState(){
 const state=leadershipState(),ids=new Set(managedPlayers().map(p=>p.id));
 return {...state,roles:Object.fromEntries(Object.entries(state.roles).filter(([id])=>ids.has(id)))};
}
function leadershipDate(){return activeTransferWindow()==="summer"?marketToday():iso(simulationDate);}
function leadershipRows(){
 const state=leadershipState(),saved=savedTeamSheet.order??[];
 // A new career has an empty saved order until the first explicit lineup save.
 // Read the same effective automatic XI/bench as the team-sheet engine,
 // without materializing or mutating the manager's saved selection.
 const order=saved.length?saved:typeof reconciledOrder==="function"?reconciledOrder(saved,savedTeamSheet.formation,availableTeam()):saved;
 return managedPlayers().map(p=>{
   const age=calculatePlayerAge(valuationBirthDate(p,managedClub),leadershipDate());
   const signing=signedDealForCareerPlayer(p),loan=(transferMarketState.careerLoans??[]).find(l=>l.status==="active"&&(l.playerId===p.id||p.careerLoanId&&l.id===p.careerLoanId));
   const evidence=leadershipEvidence(state.recent,p.id,{today:leadershipDate()});
   // Opening membership is not an invented number of years of service.
   const slot=order.indexOf(p.id);
   return {id:p.id,name:p.name,player:p,age,slot,starter:slot>=0&&slot<firstBench,openingMember:!signing&&!loan&&!p.fictional,recentStarts:evidence.starts,loan};
 });
}
function leadershipAutoRole(row){
 const slot=row.slot??savedTeamSheet.order.indexOf(row.id);
 return slot>=0&&slot<firstBench?"starter":slot>=firstBench&&slot<firstReserve?"rotation":row.age!=null&&row.age<=22?"development":"reserve";
}
function leadershipRole(row){
 const manual=Object.hasOwn(leadershipState().roles,row.id)?leadershipState().roles[row.id]:null;
 if(row.loan&&leadershipRoleValid(row.loan.expectedRole))return {role:row.loan.expectedRole,source:"Agreed loan role",since:row.loan.date??null,locked:true};
 return manual?{...manual,source:"Assigned role"}:{role:leadershipAutoRole(row),source:"Automatic · saved team sheet"};
}
function leadershipFixtureKey(fixture){return [seasonYear,fixture.date,fixture.competition??"league",fixture.id??fixture.opponent].join("|");}
function leadershipBeginMatch(fixture){
 const state=leadershipState();
 if(clubManagementState.mode==="off"){state.pending=null;return;}
 const day=fixtureDayNumber(fixture.date),previous=state.recent.at(-1);
 state.pending={key:leadershipFixtureKey(fixture),date:fixture.date,restDays:previous?day-fixtureDayNumber(previous.date):99,
   players:managedPlayers().map(p=>({id:p.id,key:fitnessIdentity(p,managedClub),name:p.name,available:!availabilityCondition(p,managedClub,fixture.competition??null,day),fitness:careerFitnessValue(p,managedClub,day)}))};
}
function leadershipFinishMatch(match){
 const state=leadershipState(),p=state.pending;
 state.pending=null;
 if(clubManagementState.mode==="off"||!p||p.key!==leadershipFixtureKey(match.fixture)||state.recent.some(r=>r.key===p.key))return;
 const side=match.sides.find(s=>s.club===managedClub);
 if(!side)return;
 const duration=match.extraTime?120:90;
 const players=leadershipMatchRows({players:p.players,lineup:side.lineup??[],subs:side.subs??[],incidents:match.incidents??[],duration,club:managedClub,restDays:p.restDays});
 state.recent=[...state.recent,{key:p.key,date:p.date,players}].slice(-leadershipRecentLimit);
}
function leadershipModeChanged(mode,previousMode){
 // Starting a new tracking interval is intentional; do not retroactively evaluate
 // matches that took place while the optional system was disabled.
 if(mode==="off")leadershipState().pending=null;
 else if(previousMode==="off")leadershipState().trackingSince=leadershipDate();
}
async function leadershipSetPair(captainId,viceId){
 if(captainId&&captainId===viceId)return "Choose two different players, or use Automatic.";
 const state=leadershipState(),rows=leadershipRows();
 const ref=id=>{const p=rows.find(r=>r.id===id);return p?{id:p.id,name:p.name}:null;};
 const captain=ref(captainId),vice=ref(viceId);
 if(captainId&&!captain||viceId&&!vice)return "A selected player is no longer in the senior squad.";
 const before={captain:state.captain,vice:state.vice};
 state.captain=captain;state.vice=vice;
 if(!await storeSeason()){Object.assign(state,before);return "Could not save your choices. Your previous captaincy is unchanged.";}
 return null;
}
async function leadershipSetRole(id,value){
 const state=leadershipState(),row=leadershipRows().find(r=>r.id===id);
 if(clubManagementState.mode==="off"||!row||leadershipRole(row).locked)return "This role cannot be changed.";
 if(value!=="auto"&&!leadershipRoleValid(value))return "Select a valid squad role.";
 const previous=state.roles,ids=new Set(managedPlayers().map(p=>p.id)),roles=Object.fromEntries(Object.entries(previous).filter(([key])=>ids.has(key)));
 if(value==="auto")delete roles[id];
 else if(roles[id]?.role!==value)roles[id]={role:value,since:leadershipDate()};
 state.roles=roles;
 if(!await storeSeason()){state.roles=previous;return "Could not save the role. Your previous preference is unchanged.";}
 return null;
}
function leadershipCurrentPair(){return leadershipPair(leadershipRows(),leadershipState());}
let leadershipLiveSignature="";
function leadershipRenderMatch(match){
 const el=document.getElementById("cm-live-captain");
 if(!match){el.hidden=true;leadershipLiveSignature="";return;}
 const side=match.sides.find(s=>s.club===managedClub);
 const signature=JSON.stringify([leadershipFixtureKey(match.fixture),leadershipState().captain?.id,leadershipState().vice?.id,(side?.onPitch??[]).map(p=>p?.id)]);
 if(signature===leadershipLiveSignature)return;
 leadershipLiveSignature=signature;
 const rows=leadershipRows();
 const live=leadershipMatchCaptain(rows,leadershipState(),side?.onPitch??[]);
 el.hidden=!live.player;
 el.textContent=live.player?"Captain on pitch: "+live.player.name+(live.temporary?" · Deputising":""):"";
}
function leadershipSheetSummary(){
 const pair=leadershipCurrentPair(),el=document.getElementById("cm-sheet-captain");
 el.textContent=(pair.missingCaptain?"Captain vacancy":pair.captain?"Captain: "+pair.captain.name:"Captain: Automatic")+(pair.vice?" · Vice: "+pair.vice.name:"");
}
function leadershipSelectOptions(select,rows,first,selected,missing){
 select.replaceChildren();
 if(first)select.append(new Option(first,""));
 for(const row of rows.slice().sort((a,b)=>a.name.localeCompare(b.name)))select.append(new Option(row.name,row.id));
 if(missing){const opt=new Option(missing.name+" · no longer at club",missing.id);opt.disabled=true;select.append(opt);}
 select.value=selected??"";
}
function leadershipExpiry(row){
 const p=row.player;
 if(row.loan||realWorldLoanInfo(p,managedClub))return null;
 const contract=playerContractEnd(squadProfilePlayer(encodeURIComponent(p.id))??{...p,club:managedClub});
 const expiry=contract?.[0]?contractExpiryForOffers(contract):null;
 const days=expiry&&/^\d{4}-\d{2}-\d{2}$/.test(expiry)?(Date.parse(expiry)-Date.parse(leadershipDate()))/86400000:NaN;
 return Number.isFinite(days)&&days>=0&&days<=90?expiry:null;
}
function leadershipRoleDetails(row){
 const role=leadershipRole(row);
 const since=[role.since,leadershipState().trackingSince].filter(Boolean).sort().at(-1)??null,evidence=leadershipEvidence(leadershipState().recent,row.id,{since,today:leadershipDate()});
 const concern=(role.source!=="Automatic · saved team sheet")&&leadershipRoleConcern(role.role,evidence);
 return {role,evidence,concern};
}
let leadershipSelectedPlayer=null;
function leadershipRenderRole(rows){
 const picker=document.getElementById("cm-role-player"),row=rows.find(r=>r.id===picker.value);
 const select=document.getElementById("cm-role-value"),button=document.getElementById("cm-role-save");
 if(!row){select.disabled=button.disabled=true;cmText("cm-role-evidence","No player selected.");return;}
 leadershipSelectedPlayer=row.id;
 const {role,evidence,concern}=leadershipRoleDetails(row);
 select.disabled=button.disabled=role.locked;select.value=role.locked?role.role:Object.hasOwn(leadershipState().roles,row.id)?role.role:"auto";
 cmText("cm-role-current",leadershipRoles[role.role]+" · "+role.source);
 const evidenceText=evidence.matches?evidence.apps+" apps · "+evidence.starts+" starts · "+evidence.minutes+" min · "+evidence.available+" available matches"+(evidence.unavailable?" · "+evidence.unavailable+" missed through injury/suspension":""):"No tracked matches in this role yet.";
 cmText("cm-role-evidence",evidenceText+(concern?" · Below expected playing time.":evidence.available>=5&&evidence.opportunity>=300&&role.source!=="Automatic · saved team sheet"?" · No playing-time concern.":role.source!=="Automatic · saved team sheet"?" · More eligible match evidence needed.":""));
 const e=leadershipExpiry(row);cmText("cm-role-contract",e?"Contract expires "+tcDate(e)+".":"");
}
function leadershipRender(){
 const state=leadershipState(),rows=leadershipRows(),pair=leadershipPair(rows,state);
 cmText("cm-leadership-summary",pair.missingCaptain?"Captain vacancy · Choose a replacement":pair.captain?"Captain · "+pair.captain.name:"Captain · Automatic");
 cmText("cm-vice-summary",pair.vice?(pair.missingVice?"Acting vice-captain · ":"Vice-captain · ")+pair.vice.name:"No vice-captain available");
 const captain=document.getElementById("cm-captain"),vice=document.getElementById("cm-vice");
 leadershipSelectOptions(captain,rows,"Automatic",state.captain?.id,pair.missingCaptain?state.captain:null);
 leadershipSelectOptions(vice,rows,"Automatic",state.vice?.id,pair.missingVice?state.vice:null);
 const missing=[pair.missingCaptain?state.captain.name+" is no longer at the club; choose a new captain or Automatic.":"",pair.missingVice?state.vice.name+" is no longer at the club; choose a new vice-captain or Automatic.":""].filter(Boolean);
 cmText("cm-leadership-alert",missing.join(" "));
 const enabled=clubManagementState.mode!=="off";
 document.getElementById("cm-roles").hidden=!enabled;
 if(!enabled)return;
 const picker=document.getElementById("cm-role-player");
 leadershipSelectOptions(picker,rows,null,leadershipSelectedPlayer??pair.captain?.id??rows[0]?.id);
 if(!picker.value&&rows.length)picker.value=rows[0].id;
 leadershipRenderRole(rows);
 const concerns=rows.filter(r=>leadershipRoleDetails(r).concern);
 const expiries=rows.filter(r=>leadershipExpiry(r));
 cmText("cm-role-alert",[concerns.length?concerns.length+" playing-time concern"+(concerns.length===1?"":"s")+" ("+concerns.slice(0,3).map(r=>r.name).join(", ")+(concerns.length>3?", +"+(concerns.length-3)+" more":"")+")":"",expiries.length?expiries.length+" contract"+(expiries.length===1?"":"s")+" expiring within 90 days":""].filter(Boolean).join(" · ")||"No current role or contract concerns.");
}
document.getElementById("cm-leadership-form").addEventListener("submit",async e=>{
 e.preventDefault();const error=await leadershipSetPair(document.getElementById("cm-captain").value,document.getElementById("cm-vice").value);
 leadershipRender();cmText("cm-captain-feedback",error??"Captaincy saved.");
});
document.getElementById("cm-role-player").addEventListener("change",()=>{leadershipRenderRole(leadershipRows());cmText("cm-role-feedback","");});
document.getElementById("cm-role-form").addEventListener("submit",async e=>{
 e.preventDefault();const error=await leadershipSetRole(document.getElementById("cm-role-player").value,document.getElementById("cm-role-value").value);
 leadershipRender();cmText("cm-role-feedback",error??"Squad role saved.");
});
