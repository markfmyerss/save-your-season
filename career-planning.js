// P3: career-local saved setups, read-only comparison and squad planning.
const p3El=(id)=>document.getElementById(id);
function p3Node(tag,text,cls){const node=document.createElement(tag);if(text!=null)node.textContent=String(text);if(cls)node.className=cls;return node;}
function p3Option(value,text){const option=p3Node("option",text);option.value=value;return option;}
function p3Link(text,href){const a=p3Node("a",text,"button");a.href=href;return a;}
const p3Today=()=>iso(simulationDate);
const p3Dash=x=>x==null||!Number.isFinite(x)?"—":String(x);
const p3PresetLimit=8;
function normalizeTacticalPresets(value){
  if(!Array.isArray(value))return [];
  const seen=new Set(),valid=[];
  for(const entry of value){
    const name=typeof entry?.name==="string"?entry.name.trim().slice(0,40):"";
    if(!name||seen.has(name.toLowerCase())||!Object.hasOwn(formations,entry.formation)||!Array.isArray(entry.order)||entry.order.length>150||
      entry.order.some(id=>id!==null&&(typeof id!=="string"||id.length>300))||new Set(entry.order.filter(Boolean)).size!==entry.order.filter(Boolean).length)continue;
    valid.push({name,formation:entry.formation,order:entry.order.slice(),tactics:normalizeTactics(entry.tactics)});
    seen.add(name.toLowerCase());if(valid.length===p3PresetLimit)break;
  }
  return valid;
}
let tacticalPresets=normalizeTacticalPresets(restoredSeason?.tacticalPresets);
function p3PresetBlocked(){return running||Boolean(active)||atEnd||preparingSeasonRollover||careerWriteInFlight||careerSaveFailed||blockedSeasonSave;}
function p3PresetStatus(text){p3El("p3-preset-status").textContent=text;}
function renderTacticalPresets(){
  const select=p3El("p3-preset-choice"),previous=select.value;
  select.replaceChildren(p3Option("","Choose preset"),...tacticalPresets.map(p=>p3Option(p.name,p.name+" · "+p.formation)));
  select.value=tacticalPresets.some(p=>p.name===previous)?previous:"";
  const blocked=p3PresetBlocked();
  for(const id of ["p3-preset-choice","p3-preset-name","p3-preset-save"])p3El(id).disabled=Boolean(blocked);
  p3El("p3-preset-apply").disabled=p3El("p3-preset-delete").disabled=Boolean(blocked||!select.value);
}
async function p3WritePresets(next,message){
  const before=tacticalPresets;tacticalPresets=normalizeTacticalPresets(next);
  if(!await storeSeason()){tacticalPresets=before;p3PresetStatus("Preset change could not be saved.");}
  else p3PresetStatus(message);
  renderTacticalPresets();
}
p3El("p3-preset-choice").addEventListener("change",renderTacticalPresets);
p3El("p3-preset-save").addEventListener("click",async()=>{
  if(p3PresetBlocked())return;
  const name=p3El("p3-preset-name").value.trim().slice(0,40);
  if(!name){p3PresetStatus("Enter a preset name.");return;}
  const existing=tacticalPresets.find(p=>p.name.toLowerCase()===name.toLowerCase());
  if(!existing&&tacticalPresets.length>=p3PresetLimit){p3PresetStatus("Eight presets are already saved. Delete one or overwrite it by name.");return;}
  if(existing&&!confirm("Replace preset "+existing.name+"?"))return;
  const roster=reconcileTeamOrder(),entry={name,formation:chosenFormation,order:reconciledOrder(teamOrder,chosenFormation,roster),tactics:normalizeTactics(careerTactics)};
  await p3WritePresets([...tacticalPresets.filter(p=>p!==existing),entry],"Saved "+name+". Your active lineup was not changed.");
  if(tacticalPresets.some(p=>p.name===name))p3El("p3-preset-choice").value=name;
  renderTacticalPresets();
});
p3El("p3-preset-delete").addEventListener("click",async()=>{
  const name=p3El("p3-preset-choice").value;if(p3PresetBlocked()||!name)return;
  if(!confirm("Delete "+name+"?"))return;
  await p3WritePresets(tacticalPresets.filter(p=>p.name!==name),"Preset deleted.");
});
p3El("p3-preset-apply").addEventListener("click",async()=>{
  const preset=tacticalPresets.find(p=>p.name===p3El("p3-preset-choice").value);
  if(p3PresetBlocked()||!preset)return;
  if(teamSheetHasDraft()&&!confirm("Replace the unsaved lineup with "+preset.name+"?"))return;
  const before={saved:savedTeamSheet,order:teamOrder.slice(),formation:chosenFormation,draft:manualLineupDraft,slot:selectedSlot,tactics:careerTactics};
  const roster=availableTeam(),missing=preset.order.filter(id=>id&&!roster.has(id)).length;
  const order=reconciledOrder(preset.order,preset.formation,roster);
  if(order.slice(0,firstBench).filter(Boolean).length<firstBench||roster.get(order[formations[preset.formation].lines.flat().indexOf("GK")])?.position!=="GK"){p3PresetStatus("Not enough eligible senior players for this preset.");return;}
  savedTeamSheet={formation:preset.formation,order};chosenFormation=preset.formation;teamOrder=order.slice();manualLineupDraft=false;selectedSlot=null;careerTactics=normalizeTactics(preset.tactics);
  if(!await storeSeason()){
    savedTeamSheet=before.saved;teamOrder=before.order;chosenFormation=before.formation;manualLineupDraft=before.draft;selectedSlot=before.slot;careerTactics=before.tactics;p3PresetStatus("Could not apply preset safely.");
  }else p3PresetStatus(preset.name+" applied for the next match."+(missing?" "+missing+" departed or unavailable roster slot(s) reconciled.":""));
  formationControl.value=chosenFormation;renderTeamSheet();renderTacticsSettings();renderTacticalPresets();
});
// Comparison identities stay in the current session. Recruitment and ratings
// reuse the same market records that the player profile uses.
const p3Compare=[null,null];let p3CompareSide=0;
function p3CompareEntry(key){
  if(!key)return null;
  if(key.startsWith("own:")){
    const real=managedPlayers().find(p=>p.id===key.slice(4));
    if(!real)return null;
    const player=squadProfilePlayer(encodeURIComponent(real.id));if(!player)return null;
    return {key,player,record:real,club:managedClub,href:"#squad-player/"+encodeURIComponent(real.id)};
  }
  if(!key.startsWith("market:"))return null;
  const player=marketPlayerById(key.slice(7));if(!player)return null;
  const club=currentMarketClub(player);if(club===retiredClub.name)return null;
  const owned=careerMarketPlayer(player);
  if(club===managedClub&&owned&&managedPlayers().some(p=>p.id===owned.id))return p3CompareEntry("own:"+owned.id);
  return {key,player,record:marketAbilityRecord(player,club),club,href:"#player/"+player.marketId};
}
function p3CompareMetrics(entry){
  const {player,record,club}=entry,facts=marketRatingFacts(player,club,new Map()),expiry=playerContractEnd(player)?.[0],wage=playerWeeklyWage(player).pounds;
  const age=calculatePlayerAge(valuationBirthDate(record,club),p3Today());
  return [club,marketPositionLabel({...record,club}),secondaryPosition(record,club)??"—",p3Dash(age),p3Dash(facts.overall),p3Dash(facts.potential),marketValueText(player),Number.isFinite(wage)?weeklyWageText(wage):"—",expiry?contractDateText(expiry):"—"];
}
function p3SearchEntries(query,shortlisted=false,limit=20){
  const q=valuationKey(String(query??"")),results=[],seen=new Set();
  const terms=String(query??"").trim().split(/\s+/).map(valuationKey).filter(Boolean);
  const matches=(name,club)=>terms.every(term=>valuationKey(name+" "+club).includes(term));
  const add=(key,name,club)=>{if(seen.has(key))return;seen.add(key);results.push({key,name,club});};
  if(!shortlisted)for(const p of managedPlayers())if(matches(p.name,managedClub))add("own:"+p.id,p.name,managedClub);
  if(!q&&!shortlisted)return results.slice(0,12);
  // Name-only terms can be rejected cheaply; club terms must use live ownership,
  // not the original scouting club, after CPU moves, sales or loan returns.
  const clubs=terms.length?[...new Set([...marketPlayers.map(p=>p.club),...snapshot.clubs.map(c=>c.name),
    ...transferMarketState.cpuMoves.map(m=>m.to),...(seasonOpening.loanReturns??[]).map(r=>r.club)].filter(Boolean))]
    .map(club=>valuationKey(marketCanonicalClub(club))):[];
  const nameTerms=terms.filter(term=>!clubs.some(club=>club.includes(term)));
  for(const p of marketPlayers){
    if(shortlisted&&!shortlist.has(marketKey(p)))continue;
    if(nameTerms.some(term=>!valuationKey(p.name).includes(term)))continue;
    const club=currentMarketClub(p);if(club===managedClub||club===retiredClub.name||!matches(p.name,club)||!p2TransferCandidate(p))continue;
    add("market:"+p.marketId,p.name,club);if(results.length>=limit)break;
  }
  return results.slice(0,limit);
}
function p3ChooseCompare(key,index=p3CompareSide){
  const entry=p3CompareEntry(key);if(!entry)return;
  if(p3Compare[1-index]===entry.key){p3El("p3-compare-status").textContent="Choose a different player for this side.";return;}
  p3Compare[index]=entry.key;p3CompareSide=p3Compare[0]&&!p3Compare[1]?1:index;
  renderPlayerComparison();
}
function renderPlayerComparison(){
  const sides=p3Compare.map(p3CompareEntry),metrics=sides.map(e=>e?p3CompareMetrics(e):[]);
  for(const [i,e] of sides.entries()){
    const header=p3El("p3-compare-player-"+i);header.replaceChildren(p3Node("strong",e?.player?.name??"Select player"),p3Node("small",e?.club??"","source"));
    if(e)header.append(p3Link("Profile",e.href));
    const button=p3El("p3-compare-side-"+i);button.setAttribute("aria-pressed",String(p3CompareSide===i));button.textContent=(p3CompareSide===i?"Selecting ":"Select ")+(i===0?"left":"right");
  }
  const labels=["Club","Position","Secondary","Age","Overall","Potential","Market value","Weekly wage","Contract end"];
  const body=p3El("p3-compare-rows");body.replaceChildren(...labels.map((label,i)=>{
    const tr=p3Node("tr"),th=p3Node("th",label);th.scope="row";tr.append(th,p3Node("td",metrics[0][i]??"—"),p3Node("td",metrics[1][i]??"—"));
    if([4,5].includes(i)&&metrics.every(m=>/^\d+$/.test(m[i]??""))&&metrics[0][i]!==metrics[1][i])tr.children[+metrics[0][i]>+metrics[1][i]?1:2].className="p34-better";
    return tr;
  }));
  renderCompareSearch();
}
function renderCompareSearch(){
  const query=p3El("p3-compare-query").value,only=p3El("p3-compare-shortlist").checked;
  const rows=p3SearchEntries(query,only);
  p3El("p3-compare-status").textContent=rows.length?(!query&&!only?"Showing your squad. Enter a name or club to search the market.":"Showing up to 20 matches."):"No matching players.";
  p3El("p3-compare-results").replaceChildren(...rows.map(p=>{
    const item=p3Node("button",p.name+" · "+p.club,"p34-search-result");item.type="button";item.disabled=p3Compare.includes(p.key);item.addEventListener("click",()=>p3ChooseCompare(p.key));return item;
  }));
}
for(const i of [0,1]){
  p3El("p3-compare-side-"+i).addEventListener("click",()=>{p3CompareSide=i;renderPlayerComparison();});
  p3El("p3-compare-clear-"+i).addEventListener("click",()=>{p3Compare[i]=null;p3CompareSide=i;renderPlayerComparison();});
}
p3El("p3-compare-query").addEventListener("input",renderCompareSearch);
p3El("p3-compare-shortlist").addEventListener("change",renderCompareSearch);
p3El("p3-profile-compare").addEventListener("click",()=>{
  const [view,id]=location.hash.slice(1).split("/");
  const key=view==="squad-player"?"own:"+worldDecode(id):"market:"+id;
  if(!p3CompareEntry(key))return;
  const entry=p3CompareEntry(key),already=p3Compare.indexOf(entry.key);
  const side=already>=0?already:!p3Compare[0]?0:!p3Compare[1]?1:p3CompareSide;
  p3Compare[side]=entry.key;p3CompareSide=1-side;location.hash="#compare";
});
// Formation depth uses the saved XI for the active shape, and a ranked
// positional-fit selection for alternatives. No planner operation changes the lineup.
let p3PlannerFormation=null,p3PlannerTargets={};
function p3PlannerRating(p){return developmentDisplay(playerImpact(p,managedClub),p.position);}
function p3PlannerStarting(formation,roster){
  const roles=formations[formation].lines.flat(),map=new Map(roster.map(p=>[p.id,p]));
  if(formation===savedTeamSheet.formation)return reconciledOrder(savedTeamSheet.order,formation,map).slice(0,11).map(id=>map.get(id));
  return pickCpuLineup(roster.slice().sort((a,b)=>p3PlannerRating(b)-p3PlannerRating(a)),roles,(p,r)=>playerRolePreference(p,managedClub,r)).lineup;
}
function p3PlannerRows(formation,roster){
  const roles=formations[formation].lines.flat(),xi=p3PlannerStarting(formation,roster),assigned=new Set(xi.filter(Boolean).map(p=>p.id));
  const average=xi.filter(Boolean).length?xi.filter(Boolean).reduce((n,p)=>n+p3PlannerRating(p),0)/xi.filter(Boolean).length:0;
  return roles.map((role,i)=>{
    const starter=xi[i],fit=playerRoleFit(starter,managedClub,role),rating=starter?p3PlannerRating(starter):null;
    const covers=roster.filter(p=>!assigned.has(p.id)&&playerRoleFit(p,managedClub,role)<=1).sort((a,b)=>playerRoleFit(a,managedClub,role)-playerRoleFit(b,managedClub,role)||p3PlannerRating(b)-p3PlannerRating(a));
    const contract=starter?playerContractEnd(squadProfilePlayer(encodeURIComponent(starter.id)))?.[0]:null;
    const expiry=contract?Math.round((Date.parse(contract.length===7?contract+"-01":contract)-Date.parse(p3Today()))/86400000):null;
    const age=starter?calculatePlayerAge(valuationBirthDate(starter,managedClub),p3Today()):null;
    const reasons=[];let priority=0;
    if(!starter||fit===2){priority+=5;reasons.push("No suitable starter");}else if(fit===1){priority+=2;reasons.push("Positional cover");}
    if(!covers.length){priority+=3;reasons.push("No reserve cover");}else if(covers[0]&&rating!=null&&rating-p3PlannerRating(covers[0])>=7){priority+=2;reasons.push("Depth quality gap");}
    if(rating!=null&&average-rating>=4){priority+=2;reasons.push("Below XI average");}
    if(age!=null&&age>=(role==="GK"?35:31)){priority++;reasons.push("Succession");}
    if(expiry!=null&&expiry>=0&&expiry<=365){priority+=2;reasons.push("Contract ends within a year");}
    const academy=generationState.academy.filter(p=>p.position===slotPosition[role]&&(p.primaryPosition===role||!p.primaryPosition||playerRoleFit(p,managedClub,role)<=1));
    return {role,i,starter,fit,rating,covers,age,expiry,academy,reasons,priority};
  });
}
function renderSquadPlanner(){
  const choice=p3El("p3-planner-formation");p3PlannerFormation??=savedTeamSheet.formation;
  if(!choice.options.length)choice.replaceChildren(...Object.keys(formations).map(f=>p3Option(f,f)));
  choice.value=p3PlannerFormation;
  const roster=managedPlayers(),rows=p3PlannerRows(p3PlannerFormation,roster),shortlisted=p3SearchEntries("",true,500).map(p=>p3CompareEntry(p.key)).filter(Boolean);
  const urgent=rows.slice().sort((a,b)=>b.priority-a.priority).filter(r=>r.priority>0).slice(0,4);
  p3El("p3-planner-priorities").replaceChildren(...(urgent.length?urgent.map(r=>p3Node("li",r.role+" · "+r.reasons.join(" · "))):[p3Node("li","No immediate priority flagged for this formation.")]));
  const targets=rows.map(r=>({r,entry:shortlisted.find(e=>e.key===p3PlannerTargets[p3PlannerFormation+":"+r.i]&&playerRoleFit(e.record,e.club,r.role)<=1)}));
  const projected=targets.map(({r,entry})=>entry?marketRatingFacts(entry.player,entry.club,new Map()).overall:r.rating).filter(Number.isFinite);
  const existing=rows.map(r=>r.rating).filter(Number.isFinite);
  const chosen=targets.filter(x=>x.entry);
  const values=chosen.map(({entry})=>playerMarketValueEur(entry.player)).filter(v=>Number.isFinite(v)&&v>0);
  const mean=xs=>xs.length===11?(xs.reduce((a,b)=>a+b,0)/11).toFixed(1):"—";
  const preview=p3El("p3-planner-preview");
  preview.replaceChildren(p3Node("strong","Prospective XI · "+chosen.length+" shortlisted target"+(chosen.length===1?"":"s")),
    p3Node("p","Average overall: "+mean(existing)+" → "+mean(projected)+(chosen.length?" · Estimated target market value: "+(values.length?feeLabel(values.reduce((a,b)=>a+b,0)*poundsPerEuro):"unavailable")+(values.length!==chosen.length?" (partial)":""):""),"source"));
  const body=p3El("p3-planner-rows");body.replaceChildren(...rows.map(r=>{
    const card=p3Node("article",null,"p34-depth-card"),head=p3Node("div",null,"p34-depth-head");
    head.append(p3Node("strong",r.role),p3Node("span",r.priority>=5?"High priority":r.priority>=2?"Review":"Covered",r.priority>=5?"p34-warning":"source"));card.append(head);
    const own=r.starter?p3Node("a",r.starter.name):p3Node("span","Vacant");if(r.starter)own.href="#squad-player/"+encodeURIComponent(r.starter.id);
    const starter=p3Node("div",null,"p34-depth-line");starter.append(p3Node("small","Starter","source"),own,p3Node("b",p3Dash(r.rating)));card.append(starter);
    for(const p of r.covers.slice(0,2)){const row=p3Node("div",null,"p34-depth-line"),link=p3Node("a",p.name);link.href="#squad-player/"+encodeURIComponent(p.id);row.append(p3Node("small","Cover","source"),link,p3Node("b",p3PlannerRating(p)));card.append(row);}
    if(!r.covers.length)card.append(p3Node("p","No unassigned suitable cover","source"));
    if(r.reasons.length)card.append(p3Node("p",r.reasons.join(" · "),"source"));
    if(r.academy.length)card.append(p3Node("p","Academy: "+r.academy.slice(0,2).map(p=>p.name).join(", "),"source"));
    const options=shortlisted.filter(e=>playerRoleFit(e.record,e.club,r.role)<=1),key=p3PlannerFormation+":"+r.i;
    const select=p3Node("select");select.setAttribute("aria-label","Preview shortlist target for "+r.role+" slot "+(r.i+1));select.replaceChildren(p3Option("","Preview shortlisted player"),...options.map(e=>p3Option(e.key,e.player.name+" · "+e.club)));
    const picked=options.find(e=>e.key===p3PlannerTargets[key]);select.value=picked?.key??"";
    select.disabled=!options.length;select.addEventListener("change",()=>{if(select.value){for(const k of Object.keys(p3PlannerTargets))if(p3PlannerTargets[k]===select.value)delete p3PlannerTargets[k];p3PlannerTargets[key]=select.value;}else delete p3PlannerTargets[key];renderSquadPlanner();});card.append(select);
    if(picked){const facts=marketRatingFacts(picked.player,picked.club,new Map()),diff=r.rating==null?null:facts.overall-r.rating;card.append(p3Node("p",picked.player.name+" · "+facts.overall+" OVR"+(diff==null?"":" · "+(diff>=0?"+":"")+diff+" vs starter")+" · "+marketValueText(picked.player),"p34-better"),p3Link("View player",picked.href));}
    return card;
  }));
}
p3El("p3-planner-formation").addEventListener("change",e=>{p3PlannerFormation=e.target.value;renderSquadPlanner();});
