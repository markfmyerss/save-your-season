// Match-only changes. The saved team sheet and pre-match tactical instructions
// remain intact for the next fixture.
function managedLiveSide(){return active?.sides?.find(side=>side.club===managedClub)??null;}
function managementMinute(){return active?incidentMinute(active):0;}
function managementLimits(side){
  const minute=managementMinute(),max=active?.extraTime?6:5,windows=active?.extraTime?4:3;
  const used=new Set(side.subs.map(s=>s.minute));
  return {minute,max,windows,remaining:Math.max(0,max-side.subs.length),windowsLeft:Math.max(0,windows-used.size),canReplace:side.subs.length<max&&(used.size<windows||used.has(minute))};
}
function managementBench(side){
  const used=new Set(side.subs.flatMap(s=>[substitutionKey(s.in),substitutionKey(s.out)]));
  const onField=new Set(side.onPitch.filter(Boolean).map(substitutionKey));
  return side.bench.filter(p=>p&&!used.has(substitutionKey(p))&&!onField.has(substitutionKey(p)));
}
function managementEligibleBench(side,slot){
  return managementBench(side).filter(p=>(side.roles[slot]==="GK")===(p.position==="GK"));
}
function managementCanEdit(side){return Boolean(active&&side?.formation&&side.roles?.length&&side.bench&&!running&&active.minute<matchLength(active));}
function refreshManagedMatchMeans(){
  const plans=active.sides.map(side=>inPlayMatchPlan(side,managementMinute()));
  const [home,away]=active.sides;
  [home.mean,away.mean]=matchExpectedMeans(home.club,away.club,plans,active.neutral,active.competition);
}
async function managementCommit(message){
  const feedback=document.querySelector("#match-management-feedback");
  const saved=await storeSeason();
  showFixture(active.fixture,true);
  feedback.textContent=message+(saved?"":" · Applied for this tab, but the career could not be saved.");
}
async function manualMatchSubstitute(side,outSlot,inId){
  if(!managementCanEdit(side))return false;
  const limits=managementLimits(side);
  const outgoing=side.onPitch[outSlot],incoming=managementEligibleBench(side,outSlot).find(p=>String(substitutionKey(p))===String(inId));
  if(!limits.canReplace||!outgoing||!incoming)return false;
  side.manualSubs=true;
  side.onPitch[outSlot]=incoming;
  side.subs.push({in:incoming,out:outgoing,minute:limits.minute});
  refreshManagedMatchMeans();
  addMatchCommentary(active,"substitution",managedClub+" bring on "+incoming.name+" for "+outgoing.name+".");
  await managementCommit(incoming.name+" replaces "+outgoing.name+".");
  return true;
}
async function manualMatchTactics(side,formation,values){
  if(!managementCanEdit(side)||!Object.hasOwn(formations,formation))return false;
  side.tactics=normalizeTactics(values);
  if(side.formation!==formation){
    const onPitch=side.onPitch.filter(Boolean);
    const roles=formations[formation].lines.flat();
    const selected=pickCpuLineup(onPitch,roles,(p,role)=>playerRolePreference(p,side.club,role));
    side.onPitch=selected.lineup;side.roles=roles;side.formation=formation;
  }
  refreshManagedMatchMeans();
  const change=managedClub+" change their instructions to "+formation+" · "+tacticsSummary(side.tactics)+".";
  active.changes?.push([matchClockMinute(active),change]);
  addMatchCommentary(active,"tactics",change);
  await managementCommit("Match instructions applied. Your saved tactics are unchanged.");
  return true;
}
let renderedManagementSignature="";
function renderMatchManagement(){
  const section=document.querySelector("#match-management");
  if(!section)return;
  const side=managedLiveSide(),visible=Boolean(active&&selectedFixture===active.fixture&&side?.formation&&side.roles?.length);
  section.hidden=!visible;if(!visible){section.open=false;renderedManagementSignature="";document.querySelector("#match-management-feedback").textContent="";return;}
  const editable=managementCanEdit(side),limits=managementLimits(side);
  document.querySelector("#match-management-status").textContent=editable?
    limits.remaining+" substitution"+(limits.remaining===1?"":"s")+" remaining · "+limits.windowsLeft+" opportunities left":"Pause to make tactical changes or substitutions.";
  section.querySelector("summary").textContent="Match management · "+(side.manualSubs?"Manual substitutions":"Automatic substitutions");
  const form=document.querySelector("#live-tactics-form"),sub=document.querySelector("#live-substitute-form"),mode=document.querySelector("#live-substitution-mode");
  const signature=JSON.stringify([active.fixture.date,editable,side.formation,side.tactics,side.manualSubs,side.onPitch.map(substitutionKey),side.subs.length,limits.canReplace]);
  if(signature===renderedManagementSignature)return;
  renderedManagementSignature=signature;
  mode.value=side.manualSubs?"manual":"automatic";mode.disabled=!editable;
  form.elements.namedItem("formation").value=side.formation;
  for(const [key,value] of Object.entries(normalizeTactics(side.tactics)))form.elements.namedItem(key).value=value;
  for(const e of form.querySelectorAll("select,button"))e.disabled=!editable;
  const outgoing=sub.elements.namedItem("outgoing"),incoming=sub.elements.namedItem("incoming");
  outgoing.replaceChildren(...side.onPitch.flatMap((p,i)=>p&&managementEligibleBench(side,i).length?[selectOption(String(i),p.name+" · "+side.roles[i])]:[]));
  refreshManagementIncoming(side,editable,limits);
}
function refreshManagementIncoming(side,editable=managementCanEdit(side),limits=managementLimits(side)){
  const sub=document.querySelector("#live-substitute-form"),outgoing=sub.elements.namedItem("outgoing"),incoming=sub.elements.namedItem("incoming");
  incoming.replaceChildren(...(outgoing.options.length?managementEligibleBench(side,Number(outgoing.value)):[]).map(p=>selectOption(String(substitutionKey(p)),p.name+" · "+p.position)));
  const canSub=editable&&limits.canReplace&&outgoing.options.length>0&&incoming.options.length>0;
  for(const e of sub.querySelectorAll("select,button"))e.disabled=!canSub;
}
function initializeMatchManagement(){
  const mode=document.querySelector("#live-substitution-mode");
  document.querySelector("#live-substitute-form [name=outgoing]").addEventListener("change",()=>{const side=managedLiveSide();if(side)refreshManagementIncoming(side);});
  mode.addEventListener("change",async()=>{
    const side=managedLiveSide();if(!managementCanEdit(side))return;
    side.manualSubs=mode.value==="manual";
    await managementCommit(side.manualSubs?"Automatic tactical substitutions are off. Emergency injury replacements remain automatic.":"Automatic tactical substitutions are on.");
  });
  document.querySelector("#live-substitute-form").addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,side=managedLiveSide();
    if(!side||!await manualMatchSubstitute(side,Number(form.elements.namedItem("outgoing").value),form.elements.namedItem("incoming").value))
      document.querySelector("#match-management-feedback").textContent="That substitution is not available.";
  });
  document.querySelector("#live-tactics-form").addEventListener("submit",async event=>{
    event.preventDefault();const form=event.currentTarget,side=managedLiveSide();
    if(side)await manualMatchTactics(side,form.elements.namedItem("formation").value,Object.fromEntries(new FormData(form)));
  });
}
