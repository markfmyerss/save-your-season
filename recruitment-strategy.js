// CPU squad planning uses positional ability and club standards, independently
// from the user's existing offer/loan-consent model.
const recruitmentClamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const starterSlots={GK:1,DEF:4,MID:3,FWD:3};
const desiredRoleSlots={GK:1,CB:2,LB:1,RB:1,LWB:1,RWB:1,DM:1,CM:2,AM:1,LW:1,RW:1,LM:1,RM:1,ST:1,SS:1};
function recruitmentSquadStandard(groups){
  const all=Object.values(groups).flat().map(p=>p.ovr).filter(Number.isFinite).sort((a,b)=>b-a);
  if(!all.length)return 72;
  // Best eleven rather than the whole roster: poor reserves must not lower
  // the club's aspirations. A median component limits a single superstar.
  const top=all.slice(0,11);
  return .75*top.reduce((n,x)=>n+x,0)/top.length+.25*top[Math.floor(top.length/2)];
}
function assessRecruitmentNeed(group,position,role,standard){
  const order=[...group].sort((a,b)=>b.ovr-a.ovr);
  const starters=starterSlots[position]??3;
  const matching=role?order.filter(p=>p.role===role):[];
  const useExact=role&&role!=="GK"&&matching.length>0;
  const slots=useExact?(desiredRoleSlots[role]??1):starters;
  const relevant=useExact?matching:order;
  const starter=relevant[Math.min(relevant.length-1,slots-1)];
  const cover=relevant[slots];
  const absent=role&&role!=="GK"&&matching.length===0;
  const starterFloor=standard-3,coverFloor=standard-8;
  const starterGap=absent?Math.max(.65,recruitmentClamp((starterFloor-(starter?.ovr??standard-11))/12)):recruitmentClamp((starterFloor-(starter?.ovr??standard-15))/10);
  const coverGap=recruitmentClamp((coverFloor-(cover?.ovr??standard-16))/10);
  const older=Boolean(starter&&starter.age!=null&&starter.age>=(position==="GK"?35:31));
  const numericalNeed=recruitmentClamp((({GK:3,DEF:8,MID:7,FWD:7})[position]-group.length+1)/5);
  return {starter,cover,starterFloor,coverFloor,starterGap,coverGap,older,numericalNeed,absent,
    need:recruitmentClamp(.45*starterGap+.28*coverGap+.17*numericalNeed+(older?.10:0))};
}
function assessRecruitmentCandidate({ovr,potential,age,standard,plan,budget,value,agePreference}){
  const prospect=age<=22&&potential>=standard-1&&potential-ovr>=5&&ovr>=standard-15;
  const starterTarget=Math.max(standard-4,(plan.starter?.ovr??standard-8)-1);
  const starter=ovr>=starterTarget&&(plan.starterGap>=.20||plan.absent||ovr>(plan.starter?.ovr??0)+1||plan.older&&age<=29);
  const cover=ovr>=standard-10&&(plan.coverGap>=.18||plan.numericalNeed>=.40||ovr>(plan.cover?.ovr??0)+1);
  // At strong clubs, a cheap low-quality player is not a genuine solution.
  // Junior high-upside exceptions are intentional and distinct from squad cover.
  if(!starter&&!cover&&!prospect)return null;
  const priority=starter?(.56+.34*plan.starterGap+(plan.older&&age<=29?.09:0)):cover?(.37+.30*plan.coverGap+.11*plan.numericalNeed):(.31+.14*plan.numericalNeed);
  const quality=recruitmentClamp((ovr-(standard-15))/18+.15);
  const upside=prospect?recruitmentClamp((potential-standard+6)/15):0;
  const ageFit=recruitmentClamp(1-Math.abs(age-agePreference)*.055,.25,1);
  const affordability=recruitmentClamp(budget/Math.max(1,value*1.45),0,1);
  const gain=starter?recruitmentClamp((ovr-(plan.starter?.ovr??standard-10)+4)/12):cover?recruitmentClamp((ovr-(plan.cover?.ovr??standard-12)+2)/13):upside;
  const score=.38*priority+.30*quality+.16*gain+.07*ageFit+.05*affordability+.04*upside;
  return {score,kind:starter?(plan.older&&age<=29?"Succession signing":"First-team upgrade"):cover?"Competitive squad depth":"High-potential prospect",starter,cover,prospect};
}
function establishedSellerPremium({buyerStandard,sellerStandard,buyerValue,sellerValue,contractDays,age,rivalry}){
  const stepUp=buyerStandard>=sellerStandard+3||buyerValue>=sellerValue*1.6;
  const contractWindow=contractDays!=null&&contractDays<=365;
  if(!stepUp&&!contractWindow)return null;
  if(rivalry==="major"&&!contractWindow)return null;
  return contractWindow?.08:age>=30?.13:.25;
}
