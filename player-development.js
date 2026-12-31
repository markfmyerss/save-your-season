const careerSkillModel=(()=>{
// Phase 3A research model. Pure functions, no career state, browser storage or RNG consumption.
const skills=["pace","finishing","passing","vision","dribbling","crossing","defending","positioning","physicality","heading","stamina","composure"];
const keeperSkills=["reflexes","handling","positioning","distribution","aerialCommand","oneOnOnes"];
// Role weights and starting shapes at roughly 80 OVR. Positioning means defensive positioning.
const roles={
  //  pac fin pas vis dri cro def pos phy hea sta com
  CB:[[10,0,7,0,0,0,25,20,15,12,3,8], [71,37,70,55,57,48,83,82,82,80,73,76]],
  FB:[[16,1,10,4,8,12,16,10,6,2,12,3],[83,51,74,71,76,80,79,77,72,63,85,73]],
  WB:[[17,4,10,7,12,15,9,6,4,1,12,3],[84,59,76,74,79,82,74,70,72,60,86,74]],
  DM:[[4,1,16,9,6,1,18,15,10,4,10,6],[70,56,82,77,74,62,81,82,80,73,82,80]],
  CM:[[5,5,20,17,11,3,7,6,5,1,12,8],[74,68,84,82,81,72,70,72,71,60,83,81]],
  AM:[[8,12,16,21,18,5,1,1,3,1,5,9],[77,77,83,85,84,76,43,49,64,57,76,82]],
  WM:[[15,8,12,10,15,16,3,3,4,1,9,4],[83,70,77,77,81,82,59,58,67,58,82,75]],
  WF:[[19,14,9,11,21,12,0,0,3,1,5,5],[86,77,76,78,85,79,37,43,67,58,75,79]],
  SS:[[10,19,12,16,17,3,0,0,5,3,5,10],[79,83,79,81,82,69,37,42,73,70,75,82]],
  ST:[[12,28,4,5,10,1,0,0,12,12,4,12],[79,85,68,69,77,56,32,38,79,79,74,82]],
  GK:[[26,18,20,10,13,13], [83,79,81,74,78,80]],
  // Broad roles are intentionally generic, not evidence of an exact position.
  DEF:[[11,0,8,2,4,5,22,16,11,8,8,5],[76,44,72,62,65,63,81,80,78,73,79,75]],
  MID:[[5,5,20,17,11,3,7,6,5,1,12,8],[74,68,84,82,81,72,70,72,71,60,83,81]],
  FWD:[[15,22,7,8,15,6,0,0,8,7,5,7],[82,81,73,73,81,68,35,40,73,69,75,81]]
};
const groups={LB:"FB",RB:"FB",LWB:"WB",RWB:"WB",LM:"WM",RM:"WM",LW:"WF",RW:"WF"};
function roleGroup(role){
  const key=groups[role]??role;
  if(!Object.hasOwn(roles,key))throw Error("Unknown role "+role);
  return key;
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const weighted=(weights,values)=>weights.reduce((sum,w,i)=>sum+w*values[i],0)/100;
// Leave headroom at the top: 95 OVR corresponds to a weighted 89, rather than
// forcing nearly every relevant skill to 95. Use the inverse for role ratings.
const targetScore=overall=>overall<=80?overall:80+(overall-80)*.60;
const displayScore=score=>clamp(Math.round(score<=80?score:80+(score-80)/.60),1,99);
function roleOverall(attributes,role){
  const keys=role==="GK"?keeperSkills:skills;
  const values=keys.map(key=>attributes[key]);
  if(!values.every(Number.isFinite))throw Error("Incompatible position");
  return displayScore(weighted(roles[roleGroup(role)][0],values));
}
function variation(id,key){
  let h=2166136261;
  for(const c of "attributes-v1/"+id+"/"+key)h=Math.imul(h^c.charCodeAt(0),16777619);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296*2-1;
}
function ageShape(age,keeper){
  if(age==null)return {};
  const mature=clamp((age-(keeper?26:23))/7,-1,1);
  const decline=clamp((age-(keeper?33:28))/8,0,1.5);
  return keeper?{positioning:2*mature,handling:mature,reflexes:-2*decline}:
    {pace:-12*decline-2*mature,stamina:-7*decline,dribbling:-3*decline,
     positioning:3*mature,composure:4*mature,vision:2*mature,physicality:2*mature};
}
// Find the smallest common shift of the weighted skills that restores the original OVR.
// Solve on integers at the end so even a capped 99 or a low-rated prospect rounds correctly.
function calibrate(raw,w,overall){
  const target=targetScore(overall);
  const at=shift=>raw.map((v,i)=>clamp(v+(w[i]?shift:0),1,99));
  let low=-150,high=150;
  for(let k=0;k<24;k++){
    const mid=(low+high)/2;
    if(weighted(w,at(mid))<target)low=mid;else high=mid;
  }
  const exact=at(high),values=exact.map(Math.round);
  for(let i=0;i<w.length&&displayScore(weighted(w,values))!==overall;i++){
    const dir=Math.sign(target-weighted(w,values));
    if(w[i]&&dir*(exact[i]-values[i])>0)values[i]+=dir;
  }
  if(displayScore(weighted(w,values))!==overall)throw Error("Calibration failed");
  return values;
}
// evidence is a dictionary of {skill: {delta, reliability, metric}}. Never treat missing observations as zeros.
function estimateAttributes({id,role,overall,age=null,height=null,evidence={}}){
  if(typeof id!=="string"||!id||!Number.isInteger(overall)||overall<1||overall>99)throw Error("Invalid identity or OVR");
  if(age!=null&&(!Number.isFinite(age)||age<13||age>70))throw Error("Invalid age");
  const group=roleGroup(role),[weights,shape]=roles[group];
  const keeper=group==="GK",keys=keeper?keeperSkills:skills;
  const offsets=ageShape(age,keeper),traits={};
  if(Number.isFinite(height)&&height>=145&&height<=215){
    const size=clamp((height-(keeper?190:182))/9,-1.8,1.8);
    if(keeper)offsets.aerialCommand=2*size;
    else offsets.heading=3.5*size;
  }
  const raw=keys.map((key,i)=>{
    const observation=evidence[key];
    const r=observation?.reliability??0;
    if(!Number.isFinite(r)||r<0||r>1||observation&&!Number.isFinite(observation.delta))throw Error("Invalid signal "+key);
    const signal=clamp(observation?.delta??0,-10,10)*r;
    const estimated=variation(id,key)*(1-r)*(keeper?4:6);
    traits[key]=r>0?observation.metric:"estimated";
    return shape[i]+(targetScore(overall)-80)*(weights[i]?1:.55)+(offsets[key]??0)+signal+estimated;
  });
  const values=calibrate(raw,weights,overall);
  return {attributes:Object.fromEntries(keys.map((key,i)=>[key,values[i]])),traits};
}
const roleWeights=Object.fromEntries(Object.entries(roles).map(([role,[w]])=>[role,[...w]]));

// Provisional career curves, in attribute points per full season.
// Earlier peaks for physical skills, later peaks for positioning and distribution.
// These are game design parameters to audit, not published player ratings.


const curveSettings={
  pace:[22,26,1.7,.85],stamina:[24,28,1.55,.68],physicality:[25,30,1.7,.62],
  dribbling:[24,29,1.5,.55],finishing:[26,31,1.55,.34],
  passing:[27,32,1.5,.29],vision:[28,33,1.45,.25],crossing:[26,31,1.4,.38],
  defending:[28,32,1.6,.36],positioning:[29,34,1.55,.22],heading:[26,32,1.4,.43],composure:[29,34,1.4,.25],
  reflexes:[26,31,1.65,.56],handling:[28,33,1.55,.32],distribution:[29,34,1.45,.24],
  aerialCommand:[29,34,1.5,.34],oneOnOnes:[27,32,1.55,.48]
};
const evoBound=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const evoRound=n=>Math.round(n*1000)/1000;
const evoWeight=role=>roleWeights[roleGroup(role)];
const evoKeys=role=>role==="GK"?keeperSkills:skills;
const evoScore=(attributes,role)=>evoKeys(role).reduce((s,key,i)=>s+attributes[key]*evoWeight(role)[i],0)/100;
const evoScoreTarget=overall=>overall<=80?overall:80+(overall-80)*.6;
const continuousSkillOverall=(attributes,role)=>{
  const score=evoScore(attributes,role);
  return evoBound(score<=80?score:80+(score-80)/.6,1,99);
};
function evoRandom(id,salt){
  let h=2166136261;
  for(const c of "career-skills-v1/"+id+"/"+salt){h=Math.imul(h^c.charCodeAt(0),16777619);}
  h=Math.imul(h^(h>>>16),0x7feb352d);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function interpolateCurve(value,curve,inverse=false){
  const x=inverse?1:0,y=1-x;
  const v=evoBound(value,curve[0][x],curve.at(-1)[x]);
  for(let i=1;i<curve.length;i++){
    const a=curve[i-1],b=curve[i];
    if(v<=b[x])return a[y]+(b[y]-a[y])*(v-a[x])/(b[x]-a[x]);
  }
  return curve.at(-1)[y];
}
// Real-player ceiling estimates: age and demonstrated current ability do most
// of the work. Identity variation is at most half a point in either direction.
function careerPotentialOverall(overall,age,position,identity,evidence={}){
  if(age==null||!Number.isFinite(age)||age<13||age>70)return null;
  const a=age-(position==="GK"?2:0);
  if(a>=29)return overall;
  const runway=interpolateCurve(a,[[13,10],[16,9.1],[18,7.6],[20,5.9],[22,4.3],[24,2.7],[26,1.35],[28,.35],[29,0]]);
  const readiness=evoBound((overall-72)/14,0,1)*Math.min(1.2,runway*.16);
  // Known senior exposure is a small corroborating signal, not a measure of
  // talent by itself. No deduction for an unavailable minutes feed.
  const exposure=Number.isFinite(evidence.seniorShare)&&a<=23&&overall>=76
    ?.6*evoBound((evidence.seniorShare-.55)/.4,0,1):0;
  const variation=(evoRandom(identity,"potential-v2")-.5)*Math.min(1,runway*.14);
  const baseline=Math.min(92,overall+Math.max(0,runway+readiness+exposure+variation));
  // The 93–94 band is reserved for separately reviewed exceptional real
  // prospects or for a rare, evidenced career breakthrough.
  const reviewed=Number.isFinite(evidence.reviewedCeiling)?evoBound(evidence.reviewedCeiling,52,94):null;
  const ceiling=reviewed==null?baseline:a<=26?reviewed:Math.min(reviewed,overall+Math.max(1,runway));
  return Math.max(overall,ceiling);
}
function revisedCareerPotential({before,after,potential,age,position,share,coverage,stalled,observed}){
  if(!Number.isFinite(potential))return potential;
  const a=age==null?null:age-(position==="GK"?3:0);
  if(a==null)return Math.max(after,potential);
  if(a>=29)return after;
  if(!observed||!Number.isFinite(share)||coverage<.5||a>24)return Math.max(after,potential);
  const gap=potential-after;
  // A productive young regular approaching their ceiling can earn a small
  // extra runway. No goals/assists criterion that would punish defenders.
  const breakout=share>=.72&&gap<=2.5&&(after-before>=.8||
    (a<=21&&gap<=.25&&after>=82));
  const stalledDevelopment=share<.20&&stalled>=2;
  const delta=breakout?.75:stalledDevelopment?-.5:0;
  return Math.max(after,Math.min(Math.max(94,potential),potential+delta));
}
function fitSkillTarget(raw,role,overall){
  const keys=evoKeys(role),weights=evoWeight(role),target=evoScoreTarget(overall);
  const at=shift=>Object.fromEntries(keys.map((key,i)=>[key,evoBound(raw[key]+(weights[i]?shift:0),1,99)]));
  let low=-150,high=150;
  for(let i=0;i<32;i++){
    const mid=(low+high)/2;
    if(evoScore(at(mid),role)<target)low=mid;else high=mid;
  }
  const attributes=Object.fromEntries(Object.entries(at((low+high)/2)).map(([k,v])=>[k,evoRound(v)]));
  // A value at a display rounding boundary may cross it during storage.
  // Preserve the original integer rating while keeping continuous error tiny.
  for(let i=0;i<4&&Math.round(continuousSkillOverall(attributes,role))!==Math.round(overall);i++){
    const direction=Math.sign(Math.round(overall)-Math.round(continuousSkillOverall(attributes,role)));
    for(const [j,k] of keys.entries())if(weights[j])attributes[k]=evoRound(evoBound(attributes[k]+direction*.001,1,99));
  }
  return attributes;
}
function initialSkillPath({identity,role,position,age,overall,potential,priorAttributes}){
  if(!identity||!Number.isFinite(overall)||overall<1||overall>99)throw Error("Invalid starting skill profile");
  const keys=evoKeys(role);
  const valid=priorAttributes&&keys.every(k=>Number.isFinite(priorAttributes[k])&&priorAttributes[k]>=1&&priorAttributes[k]<=99);
  const raw=valid?priorAttributes:estimateAttributes({id:identity,role,overall:Math.round(overall),age:age>=13&&age<=70?age:null}).attributes;
  const max=potential===undefined?careerPotentialOverall(overall,age,position,identity):potential;
  return {role,attributes:fitSkillTarget(raw,role,overall),potential:max==null?null:Math.max(overall,max),reviewed:null};
}
// Focus reallocation runs AFTER the existing seasonal caps, on integer
// thousandths. Each move conserves both raw attribute points and the weighted
// role score; only skills already growing/declining can participate.
function redistributeSkillFocus(before,balanced,role,focus){
  const fraction=evoBound(Number(focus?.fraction)||0,0,1);
  if(!fraction)return balanced;
  const keys=evoKeys(role),weights=evoWeight(role);
  const start=keys.map(k=>Math.round(before[k]*1000)),base=keys.map(k=>Math.round(balanced[k]*1000));
  const preference=keys.map(k=>evoBound(Number(focus?.weights?.[k])||0,0,1));
  const result=base.slice();
  const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
  for(const sign of [1,-1]){
    const magnitude=base.map((v,i)=>Math.max(0,(v-start[i])*sign));
    const used=magnitude.map(()=>0);
    const eligible=keys.map((_,i)=>i).filter(i=>weights[i]>0&&magnitude[i]>0);
    // Bounded reallocation only: no converting loss into gain, no training
    // a skill that would naturally be flat, no free zero-weight skill gain.
    const down=magnitude.map(v=>Math.min(Math.floor(v*.30*fraction),Math.floor(850*fraction)));
    const up=magnitude.map((v,i)=>Math.min(Math.floor(v*.45*fraction),Math.floor(850*fraction),sign>0?99000-base[i]:base[i]-1000));
    let budget=Math.floor(magnitude.reduce((s,n)=>s+n,0)*.25*fraction);
    const candidates=[];
    function add(vector){
      const gain=vector.reduce((s,[i,n])=>s+n*preference[i]*sign,0);
      const cost=vector.reduce((s,[,n])=>s+Math.max(0,n),0);
      if(gain>1e-9&&cost>0)candidates.push({vector,gain:gain/cost,cost});
    }
    for(let x=0;x<eligible.length;x++)for(let y=x+1;y<eligible.length;y++){
      const a=eligible[x],b=eligible[y];
      if(weights[a]===weights[b]){add([[a,1],[b,-1]]);add([[a,-1],[b,1]]);}
      for(let z=y+1;z<eligible.length;z++){
        const [i,j,k]=[a,b,eligible[z]].sort((m,n)=>weights[m]-weights[n]||m-n);
        const low=weights[j]-weights[i],high=weights[k]-weights[j];
        if(!low||!high)continue;
        const g=gcd(low,high),v=[[i,high/g],[j,-(low+high)/g],[k,low/g]];
        add(v);add(v.map(([p,n])=>[p,-n]));
      }
    }
    candidates.sort((a,b)=>b.gain-a.gain);
    for(const {vector,cost} of candidates){
      if(budget<cost)continue;
      // Per-skill caps relative to the balanced result, not repeatedly
      // compounded after each move. Also keep the sign of the natural delta.
      const steps=Math.floor(Math.min(budget/cost,...vector.map(([i,n])=>n>0?(up[i]-used[i])/n:(down[i]+used[i])/-n)));
      if(steps<=0)continue;
      for(const [i,n] of vector)used[i]+=n*steps;
      budget-=steps*cost;
    }
    used.forEach((v,i)=>result[i]+=v*sign);
  }
  return Object.fromEntries(keys.map((k,i)=>[k,result[i]/1000]));
}

function skillSeasonStep({state,identity,age,position,share,coverage=1,year,academy=false,earlyBreakthrough=true,focus=null}){
  const before=continuousSkillOverall(state.attributes,state.role);
  if(state.reviewed===year)return {state,overall:before,potential:state.potential,change:0};
  if(age==null||!Number.isFinite(age)||age<13||age>70){
    const next={...state,reviewed:year};
    return {state:next,overall:before,potential:next.potential,change:0};
  }
  const work=share==null?.55:evoBound(share,0,1);
  const usage=.18+.82*Math.sqrt(work),fraction=evoBound(coverage,.25,1);
  const path=.8+.4*evoRandom(identity,"growth"),keys=evoKeys(state.role);
  const maxPotential=state.potential??careerPotentialOverall(before,age,position,identity)??before;
  const effectiveAge=age-(position==="GK"?3:0);
  // Rare academy prospects get a bounded breakthrough path, not a higher rating at intake.
  // Existing abilities and potential are untouched; known low playing time still slows progress.
  const ceiling=academy&&effectiveAge<=26?evoBound((maxPotential-85)/8,0,1):0;
  const headroom=evoBound((maxPotential-before)/7,0,1);
  const runway=effectiveAge<=23?1:Math.max(0,(27-effectiveAge)/4);
  const opportunity=share==null? .85 : .25+.75*Math.sqrt(work);
  const breakthrough=ceiling*headroom*runway*opportunity;
  // Only a small, deterministic subset of generational outfield prospects
  // exhibit precocious growth. A ceiling is not a promise of this trajectory.
  const precocious=earlyBreakthrough&&academy&&position!=="GK"&&maxPotential>=92.5&&age<=21&&evoRandom(identity,"precocious")<.24;
  const earlyOpportunity=share==null?.85:evoBound((work-.20)/.65,0,1);
  const early=precocious?headroom*earlyOpportunity:0;
  const acceleration=1+2.0*breakthrough+4.0*early;
  const deltas=Object.fromEntries(keys.map(k=>{
    let [peak,plateau,growth,decline]=curveSettings[k];
    if(position==="GK"&&k==="positioning"){peak=30;plateau=35;}
    const value=state.attributes[k];
    const jitter=.94+.12*evoRandom(identity,k+":"+year);
    const progress=age<peak?growth*Math.sqrt(evoBound((peak-age)/5,.2,1))*usage*path*evoBound((100-value)/22,.15,1)*acceleration:0;
    const late=1+.20*evoBound(age-(position==="GK"?34:31),0,9);
    const loss=age>plateau?decline*Math.min(3.2,1+.16*(age-plateau-1))*late*(1.08-.16*work):0;
    return [k,(progress-loss)*fraction*jitter];
  }));
  // A breakout can create a teenage star, without allowing a 16–18-year-old
  // to exhaust the entire 94 ceiling in one or two reviews.
  const earlyCeiling=early>0?(age<=17?88:age===18?91:age===19?92:age===20?93:94):maxPotential;
  const upper=Math.max(before,Math.min(maxPotential,earlyCeiling,before+((effectiveAge<=23?2.7:effectiveAge<=27?1.6:.65)+2.1*breakthrough+2.3*early)*fraction));
  const lower=Math.max(Math.min(52,before),before-(effectiveAge>=35?4.5:3.3)*fraction);
  const at=(positive,negative)=>Object.fromEntries(keys.map(k=>[k,evoBound(state.attributes[k]+deltas[k]*(deltas[k]>=0?positive:negative),1,99)]));
  let attributes=at(1,1);
  // Scale only growth or only decline to enforce the aggregate limit without
  // flattening the individual trajectory of every attribute.
  for(const [limit,isUpper] of [[upper,true],[lower,false]]){
    const current=continuousSkillOverall(attributes,state.role);
    if(isUpper?current<=limit:current>=limit)continue;
    let lo=0,hi=1;
    for(let i=0;i<30;i++){
      const mid=(lo+hi)/2,test=at(isUpper?mid:1,isUpper?1:mid);
      const ovr=continuousSkillOverall(test,state.role);
      if(isUpper?ovr>limit:ovr<limit)hi=mid;else lo=mid;
    }
    attributes=at(isUpper?lo:1,isUpper?1:lo);
  }
  attributes=Object.fromEntries(keys.map(k=>[k,evoRound(attributes[k])]));
  const overall=continuousSkillOverall(attributes,state.role);
  // A lower ability floor is handled by limiting decline, including for
  // established low-rated players. Never manufacture growth below the floor.
  const potential=effectiveAge>=29?overall:Math.max(overall,maxPotential);
  const next={role:state.role,attributes:focus?redistributeSkillFocus(state.attributes,attributes,state.role,focus):attributes,potential,reviewed:year};
  return {state:next,overall,potential,change:overall-before};
}

return {roleGroup,skills,keeperSkills,interpolateCurve,careerPotentialOverall,revisedCareerPotential,initialSkillPath,skillSeasonStep,continuousSkillOverall};
})();
function trialDevelopmentCurve(position){
  return position==="GK"?goalkeeperDisplayCurve:outfieldDisplayCurve;
}
function trialPotentialAbility(ability,age,position,identity,evidence={}){
  const curve=trialDevelopmentCurve(position);
  const overall=careerSkillModel.interpolateCurve(ability,curve);
  const peak=careerSkillModel.careerPotentialOverall(overall,age,position,identity,evidence);
  return peak==null?null:Math.max(ability,developmentRound(careerSkillModel.interpolateCurve(peak,curve,true)));
}
// Independent scouting judgments, not externally sourced game ratings.
// Match both stable normalized player name and date of birth (transfers do
// not change a prospect's identity). 61 opening-player judgments were calibrated with the user.
const reviewedRealPotential=new Map([
  ["lamineyamal|2007-07-13",94],
  ["erlinghaaland|2000-07-21",93],
  ["kylianmbappe|1998-12-20",93],
  ["judebellingham|2003-06-29",92],
  ["florianwirtz|2003-05-03",92],
  ["jamalmusiala|2003-02-26",91],
  ["joaoneves|2004-09-27",92],
  ["honestahanor|2008-02-23",86],
  ["mikependers|2005-07-31",87],
  ["estevao|2007-04-24",91],
  ["paucubarsi|2007-01-22",92],
  ["desiredoue|2005-06-03",92],
  ["ardaguler|2005-02-25",90],
  ["yandiomande|2006-11-14",90],
  ["lukavuskovic|2007-02-24",90],
  ["nicopaz|2004-09-08",90],
  ["maxdowman|2009-12-31",90],
  ["endrick|2006-07-21",90],
  ["kenanyldz|2005-05-04",89],
  ["deanhuijsen|2005-04-14",89],
  ["warrenzaireemery|2006-03-08",89],
  ["lenyyoro|2005-11-13",88],
  ["ethannwaneri|2007-03-21",88],
  ["kobbiemainoo|2005-04-19",90],
  ["jeremyjacquet|2005-07-13",90],
  ["lennartkarl|2008-02-22",89],
  ["riongumoha|2008-08-29",89],
  ["ayyoubbouaddi|2007-10-02",89],
  ["francomastantuono|2007-08-14",88],
  ["geovanyquenda|2007-04-30",87],
  ["sennymayulu|2006-05-17",86],
  ["pedri|2002-11-25",92],
  ["nunomendes|2002-06-19",91],
  ["elliotanderson|2002-11-06",91],
  ["colepalmer|2002-05-06",90],
  ["hugoekitike|2002-06-20",90],
  ["joskogvardiol|2002-01-23",89],
  ["morganrogers|2002-07-26",89],
  ["rayancherki|2003-08-17",89],
  ["adamwharton|2004-02-06",88],
  ["bradleybarcola|2002-09-02",88],
  ["michaelolise|2001-12-12",92],
  ["williamsaliba|2001-03-24",92],
  ["khvichakvaratskhelia|2001-02-12",91],
  ["viniciusjunior|2000-07-12",91],
  ["bukayosaka|2001-09-05",90],
  ["moisescaicedo|2001-11-02",90],
  ["gianluigidonnarumma|1999-02-25",89],
  ["julianalvarez|2000-01-31",89],
  ["ryangravenberch|2002-05-16",89],
  ["jeremydoku|2002-05-27",88],
  ["joangarcia|2001-05-04",89],
  ["bartverbruggen|2002-08-18",89],
  ["jamestrafford|2002-10-10",88],
  ["robinroefs|2003-01-17",87],
  ["lucaschevalier|2001-11-06",87],
  ["sennelammens|2002-07-07",86],
  ["zionsuzuki|2002-08-21",86],
  ["giorgimamardashvili|2000-09-29",86],
  ["guillaumerestes|2005-03-11",85],
  ["jonasurbig|2003-08-08",85],
]);
function realPotentialEvidence(player,club){
  if(!player||player.fictional||player.p2Anonymous)return {};
  const birth=valuationBirthDate(player,club);
  const reviewedCeiling=birth?reviewedRealPotential.get(valuationKey(player.name)+"|"+birth):undefined;
  const source=player.originalClub??player.valuationSourceClub??club;
  const league=marketClubLeague(source);
  const seniorShare=seasonOpening.cpuSelection&&["Premier League","La Liga","Bundesliga","Serie A","Ligue 1"].includes(league)
    ?cpuPlayerProfile(player,source)?.[0]:null;
  return {reviewedCeiling,seniorShare};
}
function openingPotentialAbility(player,club,ability,age,identity){
  if(player.fictional&&Number.isFinite(player.academyPotential))return Math.max(ability,player.academyPotential);
  const row=typeof expansionPlayerRecord==="function"?expansionPlayerRecord(player):null;
  if(row)return Math.max(ability,developmentRound(careerSkillModel.interpolateCurve(row.expansion.potential,trialDevelopmentCurve(player.position),true)));
  return trialPotentialAbility(ability,age,player.position,identity,realPotentialEvidence(player,club));
}
// Keep the benefit of a corrected opening estimate on earlier saves without
// rewriting any player who already had a season of career development.
const openingPotentialRevision=2;
function marketDevelopmentPotential(player,club,entry,ability,openingAge,age,identity){
  if(player.fictional||entry?.[2]!=null)return entry?.[1]??openingPotentialAbility(player,club,ability,age??openingAge,identity);
  if(entry?.[5]===openingPotentialRevision&&entry[1]!=null)return entry[1];
  return openingPotentialAbility(player,club,ability,openingAge??age,identity);
}
function trialSkillPath(player,club,entry,age){
  const key=developmentIdentity(player,club),curve=trialDevelopmentCurve(player.position);
  const current=careerSkillModel.interpolateCurve(entry[0],curve);
  let role=primaryPosition(player,club)??player.position;
  try{careerSkillModel.roleGroup(role);}catch{role=player.position;}
  if(player.position==="GK")role="GK";
  else if(role==="GK")role=player.position;
  const stored=careerDevelopmentState.skillProfiles[key];
  if(stored){
    // A transfer or a changed team sheet must never reset natural skills.
    const keys=stored.role==="GK"?careerSkillModel.keeperSkills:careerSkillModel.skills;
    if((stored.role==="GK")===(player.position==="GK")&&keys.every(k=>Number.isFinite(stored.attributes?.[k])&&stored.attributes[k]>=1&&stored.attributes[k]<=99)){
      if(Math.abs(careerSkillModel.continuousSkillOverall(stored.attributes,stored.role)-current)<.06){
        const updatedPotential=entry[1]==null?stored.potential:Math.max(current,careerSkillModel.interpolateCurve(entry[1],curve));
        if(stored.potential!==updatedPotential){const updated={...stored,potential:updatedPotential};careerDevelopmentState.skillProfiles[key]=updated;return updated;}
        return stored;
      }
      role=stored.role;
    }
  }
  const potential=entry[1]==null?undefined:careerSkillModel.interpolateCurve(entry[1],curve);
  return careerSkillModel.initialSkillPath({identity:key,role,position:player.position,age,overall:current,potential,
    priorAttributes:stored?.attributes});
}
function trialDevelopmentSeasonStep({player,club,entry,age,share,coverage,year,observed=false}){
  const identity=developmentIdentity(player,club),curve=trialDevelopmentCurve(player.position);
  const state=trialSkillPath(player,club,entry,age);
  const focus=typeof trainingFocusForReview==="function"?trainingFocusForReview(identity,player.position,year):null;
  const result=careerSkillModel.skillSeasonStep({state,identity,age,position:player.position,share,coverage,year,academy:player.fictional===true||identity.startsWith("academy-"),focus});
  if(focus&&typeof trainingRecordReview==="function")trainingRecordReview(identity,year,state,result.state,focus);
  const ability=developmentRound(careerSkillModel.interpolateCurve(result.overall,curve,true));
  const stalled=player.fictional?(share!=null&&share<.20?(entry[4]??0)+1:0)
    :observed&&coverage>=.5?(Number.isFinite(share)&&share<.20?(entry[4]??0)+1:0):(entry[4]??0);
  const peak=player.fictional?result.potential:careerSkillModel.revisedCareerPotential({
    before:careerSkillModel.interpolateCurve(entry[0],curve),after:result.overall,potential:result.potential,
    age,position:player.position,share,coverage,stalled,observed});
  const potential=peak==null?null:Math.max(ability,developmentRound(careerSkillModel.interpolateCurve(peak,curve,true)));
  careerDevelopmentState.skillProfiles[identity]={...result.state,potential:peak};
  return {ability,potential,change:developmentRound(ability-entry[0]),stalled};
}
function renderCareerSkills(report,player,club){
  if(!player?.name)return;
  const key=developmentIdentity(player,club),entry=careerDevelopmentState.players[key];
  if(!entry)return;
  const age=calculatePlayerAge(valuationBirthDate(player,club),activeTransferWindow()==="summer"?marketToday():iso(simulationDate));
  const state=trialSkillPath(player,club,entry,age);
  const details=document.createElement("details");
  details.className="career-skills-trial";
  const heading=document.createElement("summary");
  heading.textContent="Career skill progression · OVR "+developmentDisplay(entry[0],player.position);
  const info=document.createElement("small");
  const last=state.reviewed==null?"Starting career profile":careerSeasonLabel(state.reviewed)+" review";
  info.textContent=last+(entry[1]!=null?" · Potential "+developmentDisplay(entry[1],player.position):"");
  const list=document.createElement("div");
  list.className="career-skills-grid";
  const labels={oneOnOnes:"One-on-ones",aerialCommand:"Aerial command"};
  for(const [k,v] of Object.entries(state.attributes)){
    const row=document.createElement("div"),name=document.createElement("span"),value=document.createElement("b");
    name.textContent=labels[k]??k[0].toUpperCase()+k.slice(1);
    value.textContent=Math.round(v);
    row.append(name,value);list.append(row);
  }
  details.append(heading,info,list);
  const position=report.querySelector(".scout-duel-evidence")??report.querySelector(".scout-grid");
  if(position)position.before(details);else report.append(details);
}

// Career-local ability and potential are simulation estimates, not published
// scouting ratings. Market values seed the starting point but never overwrite
// a player's developed ability. Compact records survive transfers and saves.
const developmentClamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const developmentRound=n=>Math.round(n*1000)/1000;
const developmentCeiling=1.52;
const existingDevelopment=restoredSeason?.development;
const newOpeningRatings=readOpeningRatingDraft();
const careerDevelopmentState={
  legacyBaseline:existingDevelopment?.legacyBaseline??Boolean(restoredSeason),
  openingRatingMode:restoredSeason?(["custom","independent-v1"].includes(existingDevelopment?.openingRatingMode)?existingDevelopment.openingRatingMode:"preserve"):(newOpeningRatings.length?"custom":"independent-v1"),
  customRatings:existingDevelopment?.customRatings??newOpeningRatings,
  players:existingDevelopment?.players??{},
  skillProfiles:existingDevelopment?.skillProfiles??{},
  openingSources:existingDevelopment?.openingSources??{},
  identityAliases:existingDevelopment?.identityAliases??{},
  applied:existingDevelopment?.applied??{},
  season:seasonYear,
  cups:existingDevelopment?.season===seasonYear?existingDevelopment.cups??{}:{},
  cupGames:existingDevelopment?.season===seasonYear?existingDevelopment.cupGames??{}:{},
};
function developmentRandom(identity,salt=""){
  let h=2166136261;
  for(const char of identity+":"+salt){h^=char.charCodeAt(0);h=Math.imul(h,16777619);}
  return (h>>>0)/4294967296;
}
function developmentAge(age,position){return age==null?null:age-(position==="GK"?3:0);}
function initialDevelopmentAbility(base,age,position,legacy=false){
  if(legacy||age==null)return developmentRound(developmentClamp(base,.60,developmentCeiling));
  const a=developmentAge(age,position);
  // Prices contain a resale premium for youngsters and a discount for older
  // players. Keep the adjustment small to preserve the calibrated league model.
  const adjustment=a<=19?-.045:a<=22?-.025:a<=25?-.01:a<=29?0:a<=33?.025:.035;
  return developmentRound(developmentClamp(base+adjustment,.60,developmentCeiling));
}
function initialDevelopmentPotential(ability,age,position,identity){
  if(age==null)return null;
  const a=developmentAge(age,position),variation=developmentRandom(identity,"potential");
  const room=a<=20?.035+.21*variation:a<=23?.025+.135*variation:
    a<=26?.012+.075*variation:a<=29?.006+.025*variation:0;
  return developmentRound(Math.min(developmentCeiling,ability+room));
}
// Presentation only. Keep the existing simulation ability scale untouched.
// Goalkeeper values are structurally lower than outfield values, so goalkeeper
// ratings use a positional display curve. Both preserve ordering within a role.
const outfieldDisplayCurve=[[.60,52],[.65,60],[.72,68],[.85,73],[.96,77],[1.04,80],[1.15,85],[1.25,89],[1.32,92],[1.42,96],[1.52,99]];
const goalkeeperDisplayCurve=[[.60,52],[.65,61],[.72,69],[.85,75],[.96,81],[1.04,84],[1.15,89],[1.25,93],[1.32,95],[1.42,97],[1.52,99]];
function developmentDisplay(rating,position){
  const curve=position==="GK"?goalkeeperDisplayCurve:outfieldDisplayCurve;
  const x=developmentClamp(rating,curve[0][0],curve.at(-1)[0]);
  for(let i=1;i<curve.length;i++){
    const [a,lo]=curve[i-1],[b,hi]=curve[i];
    if(x<=b)return Math.round(lo+(hi-lo)*(x-a)/(b-a));
  }
  return curve.at(-1)[1];
}
function playerAbilityBadge(player,club){
  const rating=developmentDisplay(playerImpact(player,club),player.position);
  const badge=document.createElement("span");
  badge.className="ability-badge";
  badge.title="Current ability: "+rating+" / 99";
  badge.setAttribute("aria-label","Ability "+rating+" out of 99");
  const label=document.createElement("small");label.textContent="OVR";
  const number=document.createElement("span");number.textContent=rating;
  badge.append(label,number);
  return badge;
}

function resolveDevelopmentIdentity(key){
  const aliases=careerDevelopmentState.identityAliases,seen=new Set();
  while(typeof aliases[key]==="string"&&aliases[key]!==key&&!seen.has(key)){
    seen.add(key);key=aliases[key];
  }
  return key;
}
function developmentIdentity(player,club){
  return resolveDevelopmentIdentity(fitnessIdentity(player,club));
}
function mergeLegacyDevelopmentAlias(marketKey,rosterKey){
  const state=careerDevelopmentState;
  marketKey=resolveDevelopmentIdentity(marketKey);rosterKey=resolveDevelopmentIdentity(rosterKey);
  if(marketKey===rosterKey)return false;
  // Preserve the already-displayed career profile, not the larger of two
  // ratings or a fresh estimate. A saved market alias represented this
  // exact player before the name-ownership correction.
  const preferred=state.players[marketKey],old=state.players[rosterKey];
  if(preferred&&Number.isFinite(preferred[0])){
    const entry=preferred.slice();
    if(Number.isFinite(old?.[2])&&(!Number.isFinite(entry[2])||old[2]>entry[2])){
      // Do not roll an annual review twice merely because its prior alias
      // had different match coverage.
      entry[2]=old[2];entry[3]=0;
    }
    state.players[rosterKey]=entry;
    if(state.skillProfiles[marketKey])state.skillProfiles[rosterKey]=state.skillProfiles[marketKey];
    else delete state.skillProfiles[rosterKey];
    if(state.openingSources[marketKey])state.openingSources[rosterKey]=state.openingSources[marketKey];
    else delete state.openingSources[rosterKey];
  }
  const cup=state.cups[marketKey],other=state.cups[rosterKey];
  if(cup){
    // These could be overlapping copies of the same player's cup records;
    // retain the greater recorded totals rather than counting them twice.
    state.cups[rosterKey]=other?[Math.max(cup[0],other[0]),Math.max(cup[1],other[1]),Math.max(cup[2],other[2]),...other.slice(3)]:cup;
  }
  delete state.players[marketKey];delete state.skillProfiles[marketKey];delete state.openingSources[marketKey];delete state.cups[marketKey];
  state.identityAliases[marketKey]=rosterKey;
  return true;
}
function developmentEntry(player,club,discoverAge=false){
  if(!player?.name)return null;
  const key=developmentIdentity(player,club);
  let entry=careerDevelopmentState.players[key];
  if(!entry){
    const age=calculatePlayerAge(valuationBirthDate(player,club),seasonOpening.startDate);
    const initial=initialDevelopmentAbility(marketBasedImpact(player,club),age,player.position,careerDevelopmentState.legacyBaseline);
    const {ability,source}=openingRatingForPlayer(player,club,initial,age);
    careerDevelopmentState.openingSources[key]=source;
    entry=careerDevelopmentState.players[key]=[ability,openingPotentialAbility(player,club,ability,age,key),null,0,0];
    if(!player.fictional&&entry[1]!=null)entry[5]=openingPotentialRevision;
  }else if(!player.fictional&&entry[2]==null&&entry[5]!==openingPotentialRevision){
    const openingAge=calculatePlayerAge(valuationBirthDate(player,club),seasonOpening.startDate);
    const age=openingAge??(discoverAge?calculatePlayerAge(valuationBirthDate(player,club),activeTransferWindow()==="summer"?marketToday():iso(simulationDate)):null);
    if(age!=null){
      entry[1]=openingPotentialAbility(player,club,entry[0],age,key);
      if(entry[1]!=null)entry[5]=openingPotentialRevision;
    }
  }else if(discoverAge&&entry[1]==null){
    const age=calculatePlayerAge(valuationBirthDate(player,club),activeTransferWindow()==="summer"?marketToday():iso(simulationDate));
    if(age!=null){
      entry[1]=openingPotentialAbility(player,club,entry[0],age,key);
      if(!player.fictional&&entry[1]!=null)entry[5]=openingPotentialRevision;
    }
  }
  return entry;
}
function playerDevelopmentAbility(player,club){
  return player?developmentEntry(player,club)?.[0]??marketBasedImpact(player,club):.60;
}
function developmentSeasonStep({ability,potential,age,position,share,minutes,goals,assists,coverage=1,identity,year,stalled=0}){
  const a=developmentAge(age,position);
  const confidence=developmentClamp(minutes/1800,0,1);
  const expected=({FWD:.4,MID:.23,DEF:.08})[position]??.2;
  // Goal contribution is useful evidence for outfield players only. Keeper
  // and defender development does not depend on scoring goals.
  const performance=position==="GK"||minutes<450?0:
    developmentClamp(((goals+.7*assists)/(minutes/90)-expected)*.026,-.012,.018)*confidence*(position==="DEF"?.45:1);
  const gameTime=share==null?null:developmentClamp(share,0,1);
  const path=developmentRandom(identity,"development-path");
  const annual=(developmentRandom(identity,"season-"+year)-.5)*.010;
  let change=0;
  let nextPotential=potential;
  let drought=gameTime!=null&&gameTime<.20?stalled+1:0;
  if(a==null){
    change=performance*.7+(gameTime==null?0:(gameTime-.45)*.006);
  }else if(a<=23){
    const room=Math.max(0,(potential??ability)-ability);
    const playing=gameTime==null?.55:.22+.78*gameTime;
    const rate=a<=20?.22+.18*path:.17+.15*path;
    change=room*rate*playing+performance+(annual*.6);
    // A youngster can stall, but one quiet season never destroys potential.
    if(drought>=2&&nextPotential!=null)nextPotential=Math.max(ability,nextPotential-.008);
    if(gameTime!=null&&gameTime>=.70&&performance>=.010&&nextPotential!=null)
      nextPotential=Math.min(developmentCeiling,nextPotential+.008);
  }else if(a<=27){
    const room=Math.max(0,(potential??ability)-ability);
    change=room*(.12+.12*path)*(gameTime==null?.6:gameTime)+performance*.7
      +(gameTime==null?0:(gameTime-.45)*.008)+annual;
  }else if(a<=30){
    change=-.003-.008*(1-path)+performance*.65+(gameTime==null?0:(gameTime-.5)*.010)+annual;
  }else{
    const decline=a<=33?.012+.017*(1-path):a<=36?.025+.023*(1-path):.040+.025*(1-path);
    change=-decline+performance*.42+(gameTime==null?0:(gameTime-.5)*.012)+annual;
  }
  change=developmentClamp(change*developmentClamp(coverage,.25,1),-.065,.065);
  let next=developmentClamp(ability+change,.60,developmentCeiling);
  if(a!=null&&a<=27&&nextPotential!=null&&next>ability)next=Math.min(next,Math.max(ability,nextPotential));
  // Potential means future achievable level, never lower than current ability.
  if(nextPotential!=null)nextPotential=developmentRound(Math.max(next, a!=null&&a>=30?next:nextPotential));
  next=developmentRound(next);
  return {ability:next,potential:nextPotential,change:developmentRound(next-ability),stalled:drought};
}
function developmentSaveState(nextYear){
  const state={...careerDevelopmentState,skillProfiles:packSkillProfiles(careerDevelopmentState.skillProfiles),skillProfileCodec:1};
  return nextYear&&nextYear!==state.season
    ?{...state,season:nextYear,cups:{},cupGames:{}}:state;
}
// Cup lineups are not stored in league reports. Maintain only season totals,
// independent of the fitness mode and without inventing foreign league minutes.
function recordCupDevelopment(match){
  if(match.developmentRecorded)return;
  match.developmentRecorded=true;
  for(const side of match.sides){
    const club=side.club,identities=new Map();
    careerDevelopmentState.cupGames[club]=(careerDevelopmentState.cupGames[club]??0)+1;
    const total=match.extraTime?120:90;
    for(const p of side.lineup??[])if(p)identities.set(substitutionKey(p),{p,start:0,end:total});
    for(const sub of side.subs??[]){
      const out=identities.get(substitutionKey(sub.out)),minute=developmentClamp(sub.minute??60,0,total);
      if(out)out.end=minute;
      if(sub.in)identities.set(substitutionKey(sub.in),{p:sub.in,start:minute,end:total});
    }
    for(const event of match.incidents??[])if(event.club===club&&event.type!=="yellow")
      for(const row of identities.values())if(fitnessIdentity(row.p,club)===event.key)row.end=Math.min(row.end,event.minute);
    const rows=new Map();
    for(const {p,start,end} of identities.values()){
      if(end<=start)continue;
      const key=developmentIdentity(p,club);
      developmentEntry(p,club);
      const row=careerDevelopmentState.cups[key]??=[0,0,0,club,p.name,p.position,valuationBirthDate(p,club)];
      row[0]+=end-start;row[3]=club;rows.set(substitutionKey(p),row);
    }
    for(const event of match.events??[])if(event.team===club){
      const goal=event.scorer&&rows.get(substitutionKey(event.scorer)),assist=event.assist&&rows.get(substitutionKey(event.assist));
      if(goal)goal[1]++;if(assist)assist[2]++;
    }
  }
}
function reviewDevelopmentPlayer(player,club,{age,share,minutes,goals,assists,games=0,domestic}){
  const key=developmentIdentity(player,club),entry=developmentEntry(player,club,true);
  if(!entry)return 0;
  if(entry[2]===seasonYear)return entry[3]??0;
  const cup=careerDevelopmentState.cups[key],cupGames=careerDevelopmentState.cupGames[club]??0;
  const totalMinutes=minutes+(cup?.[0]??0),totalGoals=goals+(cup?.[1]??0),totalAssists=assists+(cup?.[2]??0);
  const actualShare=domestic&&games>=6?developmentClamp(totalMinutes/Math.max(1,(games+cupGames)*90),0,1):share;
  // Live-start careers begin partway through 2026/27. Use the amount of
  // simulated season available; overseas domestic calendars are not modeled.
  const fullSeason=typeof careerLeagueDefinition==="undefined"?38:2*(careerLeagueDefinition.clubCount-1);
  const coverage=domestic?developmentClamp(games/fullSeason,.35,1):.65;
  const result=trialDevelopmentSeasonStep({player,club,entry,age,share:actualShare,coverage,year:seasonYear,observed:domestic&&games>=12});
  careerDevelopmentState.players[key]=[result.ability,result.potential,seasonYear,result.change,result.stalled,...(!player.fictional?[openingPotentialRevision]:[])];
  return result.change;
}
function finishDevelopmentReview(){
  if(careerDevelopmentState.applied[seasonYear])return;
  // Some lower-tier cup opponents have no published value or domestic roster.
  // Their tracked minutes still inform ability, without assigning a price.
  for(const [key,row] of Object.entries(careerDevelopmentState.cups)){
    if(careerDevelopmentState.players[key]?.[2]===seasonYear)continue;
    const [,,,club,name,position,birthDate]=row;
    const p={name,position,birthDate,fitnessIdentityKey:key};
    reviewDevelopmentPlayer(p,club,{age:calculatePlayerAge(birthDate,iso(simulationDate)),share:null,
      minutes:0,goals:0,assists:0,games:0,domestic:false});
  }
  let improved=0,declined=0,stable=0;
  for(const entry of Object.values(careerDevelopmentState.players)){
    if(entry[2]!==seasonYear)continue;
    if(entry[3]>=.005)improved++;else if(entry[3]<=-.005)declined++;else stable++;
  }
  careerDevelopmentState.applied[seasonYear]={improved,declined,stable};
  // Once the annual review is stored, only the resulting ratings are needed.
  careerDevelopmentState.cups={};careerDevelopmentState.cupGames={};
}
function renderDevelopmentReview(){
  const note=document.querySelector("#season-development-review"),review=careerDevelopmentState.applied[seasonYear];
  if(!note)return;
  note.hidden=!review;
  if(review)note.textContent="Player development review · "+review.improved+" improved · "+review.declined+" declined · "+review.stable+" stable";
}
function renderDevelopmentProfile(player,club){
  const panel=document.querySelector("#profile-development");
  panel.hidden=!player;
  if(!player)return;
  const entry=developmentEntry(player,club,true);
  if(!entry){panel.hidden=true;return;}
  const [ability,potential,year,change]=entry,rating=developmentDisplay(ability,player.position);
  document.querySelector("#profile-ability").textContent=rating+" / 99";
  const trend=document.querySelector("#profile-ability-trend");
  const points=rating-developmentDisplay(ability-change,player.position);
  trend.textContent=year==null?"Starting ability estimate":(points===0?"Stable":(points>0?"+":"")+points+" points")+" · "+careerSeasonLabel(year)+" review";
  const age=calculatePlayerAge(valuationBirthDate(player,club),activeTransferWindow()==="summer"?marketToday():iso(simulationDate));
  const a=developmentAge(age,player.position),label=document.querySelector("#profile-potential");
  if(player.fictional&&potential!=null&&a!=null&&a<29){const ceiling=developmentDisplay(potential,player.position);label.replaceChildren(document.createTextNode(String(ceiling)+" "),academyPotentialTag(ceiling));}
  else if(potential==null||a==null)label.textContent="Unknown";
  else if(a>=29||potential-ability<.015)label.textContent="Near peak / limited growth";
  else{
    const ceiling=developmentDisplay(potential,player.position);
    label.replaceChildren(document.createTextNode(String(ceiling)+" "),academyPotentialTag(ceiling));
  }
}
