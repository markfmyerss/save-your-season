/**
 * P2C experimental independent opening ability, NOT a game-runtime import.
 * Design calibration on the December 2026 evidence snapshot. Prices and
 * selection are evidence proxies, not objective player ratings.
 */
import {validDate} from '../opening-evidence-index.mjs';
export const candidateVersion='independent-v2-p2c2-v0.3';
export const round=x=>Math.round(x);
const clip=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const unit=x=>clip(x,0,1);
const interpolate=(x,knots)=>{
 if(x<=knots[0][0])return knots[0][1];
 for(let i=1;i<knots.length;i++){
  const [a,y]=knots[i-1],[b,z]=knots[i];
  if(x<=b)return y+(z-y)*(x-a)/(b-a);
 }return knots.at(-1)[1];
};
// Values in EUR million after removing a heuristic age/resale premium.
// Continuous log scale, no universal 85 ceiling. Upper estimates require review.
const priceKnots=[[.035,52],[.1,56],[.25,60],[.5,63],[1,67],[2,70],[4,73.5],[8,76],
 [15,78.5],[25,80],[40,82],[65,84],[100,86],[160,88],[240,90],[360,92.5],[500,94]];
const positionPrice={GK:2.2,DEF:1.12,MID:1,FWD:.92};
const ageValueFactor=[[15,.25],[17,.34],[19,.46],[20,.56],[21,.65],[22,.76],[23,.86],
 [24,.95],[25,1],[27,1],[28,1.06],[29,1.18],[30,1.34],[31,1.6],[32,1.94],[33,2.4],[34,3],[35,3.8],[36,4.6],[37,5.3],[39,6],[45,6]];
const topLeagues=new Set(['premier-league','la-liga','bundesliga','serie-a','ligue-1']);
const secondLeagues=new Set(['championship','segunda-division']);
const archiveTop=new Set(['GB1','ES1','L1','IT1','FR1']);
const ageAt=(birth,asOf)=>{
 if(!validDate(birth)||!validDate(asOf)||birth>asOf)return null;
 const yrs=Number(asOf.slice(0,4))-Number(birth.slice(0,4))-(asOf.slice(5)<birth.slice(5)?1:0);
 return yrs>=14&&yrs<=50?yrs:null;
};
const effectiveAge=(age,position)=>age===null?null:age-(position==='GK'?2:0);
function tier(league){
 return topLeagues.has(league)?1:secondLeagues.has(league)?2:null;
}
const neutralTierPrior=[[16,58],[18,63],[20,67],[22,70],[24,72],[26,73.5],[32,73.5],[35,72.5],[38,71],[41,68],[45,65]];
const secondTierPrior=[[16,55],[18,60],[20,64],[22,67],[24,69],[26,70],[32,70],[35,69],[38,67],[41,64],[45,61]];
const neutralGlobalPrior=[[16,57],[18,62],[20,66],[22,69],[24,71],[26,73],[32,73],[35,72],[38,70],[41,67],[45,64]];
function agePrior(a,level){
 if(a===null)return level===1?70:level===2?67:69;
 return interpolate(a,level===1?neutralTierPrior:level===2?secondTierPrior:neutralGlobalPrior);
}
// This support influences only the experience/role prior when a price is
// missing. Zero/unknown is never a negative ability adjustment. Positive
// prior top-flight participation can prevent a relegated/transfer record
// being treated as someone who has never played top-flight football.
function exposurePrior(row,age,asOf){
 const level=tier(row.league),a=effectiveAge(age,row.position),e=row.evidence;
 const neutral=agePrior(a,level);
 const observed=u=>u?.status==='positive'&&validDate(u.date)&&u.date<=asOf&&Number.isFinite(u.confidence)?unit(u.confidence):0;
 const current=observed(e.current),historical=observed(e.historical);
 let support=Math.max(current,historical);
 // An earlier senior top-five competition is experience evidence, not a
 // current-club name boost. Lower-tier history does not prove top-flight ability.
 const priorTop=archiveTop.has(e.historical?.competition)&&historical>=.28;
 const experiencedLevel=level===1||priorTop?1:level;
 // Senior first-team participation is evidence about the applicable
 // experience prior, not a measured performance bonus. A very young regular
 // cannot be equated to an academy-only player. Keep the estimate wide.
 const observedSeniorBand=experiencedLevel===1?69:experiencedLevel===2?66:67;
 const experienced=Math.max(agePrior(a,experiencedLevel)+(a===null?1:a<23?3.5:3),observedSeniorBand);
 // No price: statistical prior only, never an "elite" inference.
 return {prior:neutral+support*(Math.max(neutral,experienced)-neutral),neutral,support,priorTop};
}
export function priceSignal(value,age,position){
 if(!Number.isFinite(value)||value<=0||!Object.hasOwn(positionPrice,position))return null;
 const effective=effectiveAge(age,position);
 const factor=effective===null?1:interpolate(effective,ageValueFactor);
 const normalized=value*positionPrice[position]*factor/1e6;
 const signal=interpolate(Math.log(normalized),priceKnots.map(([x,y])=>[Math.log(x),y]));
 return {signal,normalizedEur:normalized*1e6,ageFactor:factor,positionFactor:positionPrice[position]};
}
const identity=(row,a)=>a&&a.key===row.key&&a.name===row.name&&a.position===row.position&&a.birth===row.birth;
export function estimateOpeningV2(row,asOf,reviewedAnchor=null){
 if(!validDate(asOf))throw Error('Invalid opening cutoff');
 if(!Object.hasOwn(positionPrice,row.position)||!row.evidence)throw Error('Missing canonical evidence/position');
 if(reviewedAnchor&&!identity(row,reviewedAnchor))throw Error('Anchor identity mismatch: '+row.key);
 const reportedAge=ageAt(row.birth,asOf);
 const conflict=['conflicting-birth','ambiguous-id','ambiguous-name-birth','duplicate-opening-person','duplicate-opening-provider-id','ambiguous'].some(x=>row.historicalMatch===x||row.seasonRosterMatch===x);
 const impossibleBirth=validDate(row.birth)&&reportedAge===null;
 const releaseHold=conflict||impossibleBirth;
 const age=releaseHold?null:reportedAge;
 const a=effectiveAge(age,row.position),e=row.evidence;
 const prior=exposurePrior(releaseHold?{...row,evidence:{...e,current:{status:'unknown'},historical:{status:'unknown'}}}:row,age,asOf);
 // Trust only the P2B2 eligible valuation. Model-imputed or undated prices
 // must not be admitted as current source prices, even if a caller erred.
 const v=e.valuation;
 const validPrice=!releaseHold&&v&&validDate(v.date)&&v.date<=asOf&&Number.isFinite(v.confidence)&&v.confidence>0&&v.confidence<=1&&
   (v.kind==='dated-historical-price'||(v.kind==='dated-catalogue-price'&&!row.modeledValue&&!row.undatedValue));
 const signal=validPrice?priceSignal(v.eur,age,row.position):null;
 let raw,method,confidence,uncertainty,priceConflict=false;
 const review=[];
 if(releaseHold)review.push('identity or age conflict: hold for reconciliation; price and participation not used');
 if(signal){
  // Shrink weak/older prices modestly to a GLOBAL age prior, never to a
  // league-/club-specific base. Participation quality affects review width,
  // not points. Uncertainty is a design band, not a population confidence interval.
  const blend=.28*(1-v.confidence);
  raw=signal.signal*(1-blend)+agePrior(a,null)*blend;
  method=v.kind==='dated-historical-price'?'historical individual price proxy':'dated individual price proxy';
  confidence=v.confidence>=.55&&prior.support>=.35?'corroborated-proxy':v.confidence<.4?'weak-price-proxy':'limited-proxy';
  uncertainty=confidence==='corroborated-proxy'?3:confidence==='limited-proxy'?5:7;
  if(a!==null&&(a<=21||a>=33))uncertainty+=1;
  if(age===null){uncertainty+=1;review.push('age unknown');}
  if(row.position==='GK'){uncertainty+=1;review.push('GK price proxy requires role review');}
  if(raw>=85.5)review.push('elite assessment required');
  const reconcile=unit((prior.support-.30)/.50)*Math.max(0,prior.prior-3-raw);
  if(reconcile>0){
   // Continuous, monotone reconciliation toward the low end of a broad
   // experience prior. The first hard-switch experiment caused six-point
   // jumps from ±20% price changes; this bounded correction has no cliff.
   // This applies only to a low conflicting price, not an elite-club floor.
   priceConflict=true;raw+=reconcile;method='provisional price/exposure conflict prior';
   confidence='price-exposure-conflict';uncertainty=7+(row.position==='GK'?1:0);
   review.push('participation conflicts with low price proxy; broad provisional reconciliation');
  }
  // A cheap adult reserve goalkeeper's fee is not a reliable estimate
  // of his present ability. Apply a continuous, age-limited partial pull
  // toward the low end of a global role prior; do not use club, starts as
  // a performance metric, or the old rating. Youth and established high
  // price signals are unaffected. All such estimates remain provisional.
  if(row.position==='GK'&&age!==null){
   const adultWeight=.55*unit((age-22)/5);
   const keeperAdjustment=adultWeight*Math.max(0,agePrior(a,null)-5-raw);
   if(keeperAdjustment>0){
    raw+=keeperAdjustment;uncertainty=Math.max(uncertainty,7);
    if(!priceConflict){method='provisional adult goalkeeper low-price prior';confidence='limited-keeper-price-proxy';}
    review.push('adult GK low fee: provisional role-prior reconciliation');
   }
  }
  if(v.confidence<.55)review.push('old/weak price');
 }else{
  raw=prior.prior;method=prior.support>0?'provisional exposure/age prior':'provisional missing-evidence prior';
  confidence=prior.support>0?'participation-only':'insufficient-evidence';uncertainty=prior.support>=.5?6:8;
  review.push('no individual price: provisional only');
  if(age===null)review.push('age unknown');
  if(row.position==='GK')review.push('GK-specific assessment required');
  if(prior.priorTop)review.push('prior top-flight exposure retained');
 }
 const provisional=round(clip(raw,50,94));
 const proxy=priceConflict?round(clip(signal.signal*(1-.28*(1-v.confidence))+agePrior(a,null)*.28*(1-v.confidence),50,94)):provisional;
 if(reviewedAnchor){
  if(!Number.isInteger(reviewedAnchor.overall)||reviewedAnchor.overall<50||reviewedAnchor.overall>94||
     !reviewedAnchor.reason||!validDate(reviewedAnchor.reviewedAsOf)||reviewedAnchor.reviewedAsOf>asOf)throw Error('Bad anchor '+row.key);
  const width=Number.isInteger(reviewedAnchor.uncertainty)?clip(reviewedAnchor.uncertainty,3,8):3;
  return {overall:reviewedAnchor.overall,proxy,releaseHold,priceConflict,method:'provisional individual scouting assessment',confidence:'editorial-review',uncertainty:width,
   lower:clip(reviewedAnchor.overall-width,50,94),upper:clip(reviewedAnchor.overall+width,50,94),age,normalizedEur:signal?.normalizedEur??null,
   review:[...review,'individual assessment: review before release'],anchorReason:reviewedAnchor.reason};
 }
 return {overall:provisional,proxy,releaseHold,priceConflict,method,confidence,uncertainty,lower:clip(provisional-uncertainty,50,94),upper:clip(provisional+uncertainty,50,94),age,
  normalizedEur:signal?.normalizedEur??null,review,anchorReason:null};
}
