// Tactical instructions are bounded multipliers on the existing quality model.
// Neutral instructions are an exact identity: no changes to existing odds.
const tacticalOptions={
  mentality:["Balanced","Attacking","Defensive"],
  press:["Balanced","High press","Low block"],
  style:["Balanced","Possession","Direct","Counterattack"],
  line:["Balanced","High line","Deep line"],
  width:["Balanced","Wide","Narrow"]
};
function normalizeTactics(value){
  return Object.fromEntries(Object.entries(tacticalOptions).map(([key,options])=>[key,options.includes(value?.[key])?value[key]:options[0]]));
}
const neutralTactics=()=>normalizeTactics(null);
const tacticsAreNeutral=value=>Object.values(normalizeTactics(value)).every(v=>v==="Balanced");
let careerTactics=normalizeTactics(restoredSeason?.tactics);
function tacticalFactors(own,opponent){
  own=normalizeTactics(own);opponent=normalizeTactics(opponent);
  let attack=1,exposure=1;
  if(own.mentality==="Attacking"){attack*=1.11;exposure*=1.13;}
  if(own.mentality==="Defensive"){attack*=.86;exposure*=.86;}
  if(own.press==="High press"){attack*=1.035;exposure*=opponent.style==="Direct"||opponent.style==="Counterattack"?1.09:.96;}
  if(own.press==="Low block"){attack*=.95;exposure*=opponent.style==="Possession"?1.04:.94;}
  if(own.style==="Possession"){attack*=opponent.press==="High press"?.96:1.035;exposure*=opponent.press==="High press"?1.025:.99;}
  if(own.style==="Direct"){attack*=opponent.press==="High press"?1.07:opponent.line==="Deep line"?.95:.99;exposure*=1.025;}
  if(own.style==="Counterattack"){attack*=opponent.line==="High line"||opponent.press==="High press"?1.10:opponent.line==="Deep line"?.91:.97;exposure*=.99;}
  if(own.line==="High line"){attack*=1.035;exposure*=opponent.style==="Direct"||opponent.style==="Counterattack"?1.10:1.01;}
  if(own.line==="Deep line"){attack*=.96;exposure*=opponent.style==="Possession"?1.035:.95;}
  if(own.width==="Wide"){attack*=opponent.width==="Narrow"?1.06:1.015;exposure*=opponent.style==="Counterattack"?1.04:1.015;}
  if(own.width==="Narrow"){attack*=opponent.width==="Wide"?.97:1.025;exposure*=opponent.width==="Wide"?1.055:.98;}
  return {attack:bounded(attack,.79,1.23),exposure:bounded(exposure,.79,1.23)};
}
function tacticalGoalMeans(means,home,away){
  const a=tacticalFactors(home,away),b=tacticalFactors(away,home);
  return [bounded(means[0]*a.attack*b.exposure,.15,4.2),bounded(means[1]*b.attack*a.exposure,.15,4.2)];
}
function oppositionTactics(ownPlan,opponentPlan){
  if(tacticsAreNeutral(careerTactics))return neutralTactics();
  const own=ownPlan.attack/ownPlan.defence,other=opponentPlan.attack/opponentPlan.defence;
  if(own<other*.90)return normalizeTactics({mentality:"Defensive",press:"Low block",style:"Counterattack",line:"Deep line"});
  if(own>other*1.15)return normalizeTactics({mentality:"Attacking",press:"High press",style:"Possession",line:"High line"});
  return normalizeTactics({style:"Balanced"});
}
function matchTacticsForPlans(clubs,plans){
  const index=clubs.indexOf(managedClub);
  if(index<0)return plans.map(()=>neutralTactics());
  return plans.map((plan,i)=>i===index?{...careerTactics}:oppositionTactics(plan,plans[index]));
}
function tacticsSummary(value){
  const active=Object.values(normalizeTactics(value)).filter(v=>v!=="Balanced");
  return active.length?active.join(" · "):"Balanced";
}
function renderTacticsSettings(){
  const form=document.querySelector("#tactics-form");
  if(!form)return;
  for(const [key,value] of Object.entries(careerTactics))form.elements.namedItem(key).value=value;
  document.querySelector("#tactics-summary").textContent=tacticsSummary(careerTactics);
  for(const node of form.querySelectorAll("select,button"))node.disabled=Boolean(active||running);
}
function initializeTacticsUI(){
  const form=document.querySelector("#tactics-form");
  if(!form)return;
  form.addEventListener("submit",event=>{
    event.preventDefault();if(active||running)return;
    const before=careerTactics;careerTactics=normalizeTactics(Object.fromEntries(new FormData(form)));
    if(!storeSeason()){careerTactics=before;document.querySelector("#tactics-feedback").textContent="Tactics could not be saved.";}
    else document.querySelector("#tactics-feedback").textContent="Tactics saved for your next match.";
    renderTacticsSettings();
  });
  document.querySelector("#reset-tactics").addEventListener("click",()=>{
    if(active||running)return;
    for(const key of Object.keys(tacticalOptions))form.elements.namedItem(key).value="Balanced";
    // Reset is a draft until the explicit save action.
    document.querySelector("#tactics-feedback").textContent="Balanced instructions selected. Save tactics to apply them.";
  });
  renderTacticsSettings();
}
