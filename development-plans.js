// Optional individual plans. Plans shape only the existing annual skill review;
// no sessions, extra growth, fitness penalties, resets or positional retraining.
const trainingOptions={
 GK:{shot:{label:"Shot stopping",skills:["reflexes","oneOnOnes"]},handling:{label:"Handling & aerial command",skills:["handling","aerialCommand"]},distribution:{label:"Distribution & positioning",skills:["distribution","positioning"]}},
 DEF:{defending:{label:"Defending & positioning",skills:["defending","positioning"]},physical:{label:"Strength & aerial play",skills:["physicality","heading"]},delivery:{label:"Distribution & delivery",skills:["passing","crossing"]},mobility:{label:"Mobility & stamina",skills:["pace","stamina"]}},
 MID:{playmaking:{label:"Passing & vision",skills:["passing","vision"]},control:{label:"Ball control & composure",skills:["dribbling","composure"]},ballwinning:{label:"Ball winning & positioning",skills:["defending","positioning"]},engine:{label:"Physicality & stamina",skills:["physicality","stamina"]}},
 FWD:{finishing:{label:"Finishing & composure",skills:["finishing","composure"]},movement:{label:"Pace & dribbling",skills:["pace","dribbling"]},linkup:{label:"Link-up play",skills:["passing","vision"]},physical:{label:"Strength & aerial play",skills:["physicality","heading"]}}
};
const trainingLimit=100,trainingCooldown=28;
const trainingDateValid=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d));
const trainingDays=(a,b)=>trainingDateValid(a)&&trainingDateValid(b)?Math.max(0,Math.round((Date.parse(b)-Date.parse(a))/86400000)):0;
const trainingValid=(position,focus)=>Object.hasOwn(trainingOptions,position)&&(focus==="auto"||Object.hasOwn(trainingOptions[position],focus));
const trainingLabel=(position,focus)=>trainingOptions[position]?.[focus]?.label??"Balanced · automatic";
function trainingRestore(saved){
 const entries=saved?.version===1&&saved.plans&&typeof saved.plans==="object"?Object.entries(saved.plans):[];
 const valid=entries.filter(([id,p])=>typeof id==="string"&&p&&Number.isInteger(p.year)&&trainingValid(p.position,p.focus)&&trainingDateValid(p.lastDate)&&trainingDateValid(p.changed));
 return {version:1,plans:Object.fromEntries(valid.slice(-trainingLimit).map(([id,p])=>[id,{
   position:p.position,focus:p.focus,year:p.year,lastDate:p.lastDate,changed:p.changed,present:!!p.present,
   exposure:Object.fromEntries(Object.entries(p.exposure??{}).filter(([focus,n])=>focus!=="auto"&&trainingValid(p.position,focus)&&Number.isFinite(n)&&n>0).map(([focus,n])=>[focus,Math.min(366,Math.floor(n))])),
   monthly:p.monthly&&trainingDateValid(p.monthly.date)?{date:p.monthly.date,days:Math.max(0,Math.min(366,Number(p.monthly.days)||0))}:null,
   review:p.review&&Number.isInteger(p.review.year)&&Array.isArray(p.review.changes)?{year:p.review.year,days:Math.min(366,Math.max(0,Number(p.review.days)||0)),changes:p.review.changes.filter(e=>Array.isArray(e)&&typeof e[0]==="string"&&Number.isFinite(e[1])).slice(0,12),focuses:Array.isArray(p.review.focuses)?p.review.focuses.filter(f=>trainingValid(p.position,f)).slice(0,4):[]}:null
 }]))};
}
function trainingState(){return clubManagementState.training;}
function trainingToday(){return activeTransferWindow()==="summer"?marketToday():iso(simulationDate);}
function trainingRoster(){return new Map(managedPlayers().map(p=>[developmentIdentity(p,managedClub),p]));}
function trainingTotal(p){return Object.values(p?.exposure??{}).reduce((n,v)=>n+v,0);}
function trainingAdvanceState(state,{year,date,startDate,mode,reviewed,roster}){
 for(const [key,p] of Object.entries(state.plans)){
   const present=roster.has(key);
   if(p.year!==year){
     p.year=year;p.exposure={};p.lastDate=startDate;p.monthly=null;
     if(!present){delete state.plans[key];continue;}
   }
   const elapsed=trainingDays(p.lastDate,date);
   // Count only the days that passed while this plan was in force and its
   // player belonged to the managed squad. A departure stops further tracking.
   if(!reviewed&&mode!=="off"&&p.present&&p.focus!=="auto"&&elapsed){
     p.exposure[p.focus]=(p.exposure[p.focus]??0)+elapsed;
   }
   if(date>p.lastDate)p.lastDate=date;
   if(!present){p.focus="auto";p.present=false;}
   else p.present=true;
   if(!reviewed&&mode!=="off"&&(!p.monthly||p.monthly.date.slice(0,7)!==date.slice(0,7)))p.monthly={date,days:trainingTotal(p)};
   // Drop abandoned records without useful exposure; retain only current
   // year's exposure for departed players until the annual review.
   if(!present&&!trainingTotal(p))delete state.plans[key];
   if(!present&&reviewed)delete state.plans[key];
 }
 return state;
}
function trainingContext(){
 return {year:seasonYear,date:iso(simulationDate),startDate:seasonOpening.startDate,
   mode:clubManagementState.mode,reviewed:!!careerDevelopmentState.applied[seasonYear],roster:trainingRoster()};
}
function trainingUpdate(){
 const state=trainingState();if(!Object.keys(state.plans).length)return;
 trainingAdvanceState(state,trainingContext());
}
function trainingSaveState(){
 const state=trainingState();
 return Object.keys(state.plans).length?trainingAdvanceState(structuredClone(state),trainingContext()):state;
}
function trainingFocusForReview(identity,position,year){
 const p=trainingState().plans[identity];if(!p||p.year!==year||!trainingTotal(p)||p.position!==position)return null;
 const duration=Math.max(1,trainingDays(seasonOpening.startDate,iso(simulationDate)));
 const days=Math.min(duration,trainingTotal(p)),fraction=days/duration,weights={};
 for(const [focus,n] of Object.entries(p.exposure)){
   for(const key of trainingOptions[position]?.[focus]?.skills??[])weights[key]=(weights[key]??0)+Math.min(n,duration)/duration;
 }
 return {fraction,weights,days,focuses:Object.keys(p.exposure)};
}
function trainingRecordReview(identity,year,before,after,focus){
 const p=trainingState().plans[identity];if(!p)return;
 p.review={year,days:focus.days,focuses:focus.focuses,
   changes:Object.keys(after.attributes).map(k=>[k,Math.round((after.attributes[k]-before.attributes[k])*1000)/1000])};
}
async function trainingSetPlan(id,focus){
 if(clubManagementState.mode==="off")return "Enable Advisory or Active management to set a focus.";
 if(active||running)return "Pause between matches to change a development plan.";
 if(careerComplete())return "This career is complete.";
 const player=managedPlayers().find(p=>p.id===id);
 if(!player||!trainingValid(player.position,focus))return "Select a valid senior-squad player and focus.";
 const key=developmentIdentity(player,managedClub),state=trainingState(),previous=structuredClone(state);
 const current=state.plans[key],today=trainingToday();
 if((current?.focus??"auto")===focus)return null;
 if(focus!=="auto"&&current&&trainingDays(current.changed,today)<trainingCooldown)return "You can change to a new focus after "+(trainingCooldown-trainingDays(current.changed,today))+" more days. Balanced is always available.";
 trainingUpdate();
 let p=state.plans[key];
 if(!p){
   if(Object.keys(state.plans).length>=trainingLimit){clubManagementState.training=previous;return "This season's plan record limit has been reached.";}
   p=state.plans[key]={position:player.position,focus:"auto",year:seasonYear,lastDate:iso(simulationDate),changed:today,present:true,exposure:{},monthly:null,review:null};
 }
 p.focus=focus;p.changed=today;
 if(!await storeSeason()){clubManagementState.training=previous;return "Could not save the plan. Your previous preference is unchanged.";}
 return null;
}
function trainingViewPlayer(id){return managedPlayers().find(p=>p.id===id)??null;}
let trainingSelected=null;
function trainingSkillLabel(key){return ({oneOnOnes:"One-on-ones",aerialCommand:"Aerial command"})[key]??key[0].toUpperCase()+key.slice(1);}
function trainingReviewText(p){
 if(!p?.review)return "No focused annual skill review recorded yet.";
 const review=p.review,keys=new Set(review.focuses.flatMap(f=>trainingOptions[p.position]?.[f]?.skills??[]));
 const changes=review.changes.filter(([k])=>keys.has(k)).map(([k,v])=>trainingSkillLabel(k)+" "+(v>0?"+":"")+v.toFixed(2));
 return careerSeasonLabel(review.year)+" annual review · "+review.days+" focus days · "+(changes.join(" · ")||"No measured focus-skill change")+".";
}
function trainingRenderEditor(prefix,player){
 const root=document.getElementById(prefix+"-editor");root.hidden=!player;
 if(!player)return;
 const p=trainingState().plans[developmentIdentity(player,managedClub)],focus=p?.focus??"auto",select=document.getElementById(prefix+"-focus");
 select.replaceChildren(new Option("Balanced · automatic","auto"),...Object.entries(trainingOptions[player.position]??{}).map(([k,v])=>new Option(v.label,k)));
 select.value=focus;
 const disabled=clubManagementState.mode==="off"||Boolean(active||running)||careerComplete();
 select.disabled=disabled;document.getElementById(prefix+"-save").disabled=disabled;
 cmText(prefix+"-current",trainingLabel(player.position,focus));
 const days=p&&p.year===seasonYear?trainingTotal(p):0;
 const next=atEnd?"Next active season's annual review":"At the end of "+careerSeasonLabel(seasonYear);
 const monthly=p?.monthly&&p.year===seasonYear?"Last monthly check "+tcDate(p.monthly.date)+" · "+p.monthly.days+" focus days. ":"";
 cmText(prefix+"-progress",monthly+days+" focus days this season. Next skill review: "+next+". "+(clubManagementState.mode==="off"?"Tracking is paused. ":"")+(p&&focus!=="auto"&&trainingDays(p.changed,trainingToday())<trainingCooldown?"New focus available in "+(trainingCooldown-trainingDays(p.changed,trainingToday()))+" days; Balanced is always available.":""));
 cmText(prefix+"-review",trainingReviewText(p));
}
function trainingRender(){
 const state=trainingState(),rows=managedPlayers(),count=rows.filter(p=>Object.hasOwn(state.plans,developmentIdentity(p,managedClub))&&state.plans[developmentIdentity(p,managedClub)].focus!=="auto").length;
 cmText("cm-development-summary",clubManagementState.mode==="off"?"Plans paused":count?count+" individual focus"+(count===1?"":"es")+" active":"Balanced development");
 cmText("cm-training-academy",(generationState.academy?.length??0)+" academy prospects · Existing academy progression unchanged");
 const panel=document.getElementById("cm-training-panel");panel.hidden=clubManagementState.mode==="off";
 if(panel.hidden)return;
 const picker=document.getElementById("cm-training-player");
 picker.replaceChildren(...rows.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>new Option(p.name,p.id)));
 if(trainingSelected&&rows.some(p=>p.id===trainingSelected))picker.value=trainingSelected;
 else if(rows.length)trainingSelected=picker.value;
 trainingRenderEditor("cm-training",trainingViewPlayer(picker.value));
}
let trainingProfileId=null;
function trainingRenderProfile(player){
 const host=document.getElementById("profile-training");
 host.hidden=!player||clubManagementState.mode==="off";
 trainingProfileId=player?.id??null;
 if(!host.hidden)trainingRenderEditor("profile-training",player);
}
document.getElementById("cm-training-player").addEventListener("change",e=>{
 trainingSelected=e.target.value;trainingRenderEditor("cm-training",trainingViewPlayer(trainingSelected));cmText("cm-training-feedback","");
});
document.getElementById("cm-training-editor").addEventListener("submit",async e=>{
 e.preventDefault();const error=await trainingSetPlan(trainingSelected,document.getElementById("cm-training-focus").value);trainingRender();cmText("cm-training-feedback",error??"Development plan saved.");
});
document.getElementById("profile-training-editor").addEventListener("submit",async e=>{
 e.preventDefault();const error=await trainingSetPlan(trainingProfileId,document.getElementById("profile-training-focus").value);trainingRenderProfile(trainingViewPlayer(trainingProfileId));cmText("profile-training-feedback",error??"Development plan saved.");
});
