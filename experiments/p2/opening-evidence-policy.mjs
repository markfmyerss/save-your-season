/** P2B2 provisional confidence rules. These are evidence weights, NOT OVRs.
 * No club/league-name coefficient, no automatic ability bonus/penalty from selection,
 * no hard ceiling for elite players; calibration and default migration occur later.
 */
import {validDate} from './opening-evidence-index.mjs';
export const policyVersion='p2b2-confidence-v0.1';
const days=(from,to)=>validDate(from)&&validDate(to)?(Date.parse(to)-Date.parse(from))/86400000:null;
const unit=x=>Math.max(0,Math.min(1,x));
const round=x=>Math.round(x*1000)/1000;
const nonnegative=x=>Number.isFinite(x)&&x>=0;
export function recencyWeight(date,asOf,{halfLife=365,maxAge=540}={}){
 const age=days(date,asOf);
 return age===null||age<0||age>maxAge?0:2**(-age/halfLife);
}
const matchWeight=match=>({
 'provider-id':1,'club-name-birth':.95,'name-and-birth':.95,
 'club-name-or-reviewed-id-alias':.85,'club-name':.70,
 'reviewed-club-profile':.95
})[match]??0;
function valueSignal(row,asOf){
 const eligible=[];
 const admit=(x,quality,kind)=>{
  if(!x||!Number.isFinite(x.eur)||x.eur<=0||!validDate(x.date)||x.date>asOf||
   (x.captured!=null&&(!validDate(x.captured)||x.captured<x.date||x.captured>asOf)))return;
  const w=recencyWeight(x.date,asOf)*quality;
  if(w>0)eligible.push({eur:x.eur,date:x.date,source:x.source,kind,confidence:round(w),datePrecision:x.captured===x.date?'capture-date-not-confirmed-individual-update':'dated-valuation',ageDays:days(x.date,asOf)});
 };
 // Current bundled price is independently sourced only if it is not modeled or undated.
 if(!row.modeledValue&&!row.undatedValue)admit(row.sourceValue,row.sourceValue?.captured===row.sourceValue?.date?.slice(0,10)? .9:1,'dated-catalogue-price');
 // Same upstream market proxy; historical valuation does not give a second
 // vote in addition to a dated current one. Choose newest eligible record,
 // breaking equal dates in favor of the committed current catalogue.
 if(validDate(row.history?.window?.end)&&row.history.window.end<=asOf)
  admit(row.history.priorValue,.85*matchWeight(row.history.match),'dated-historical-price');
 eligible.sort((a,b)=>b.date.localeCompare(a.date)||Number(b.kind==='dated-catalogue-price')-Number(a.kind==='dated-catalogue-price'));
 return eligible[0]??null;
}
export function currentParticipation(u,asOf){
 if(!u)return {status:'unknown',confidence:0};
 // For minutes, use last observed fixture when verified; for roster totals use
 // retrieval date. A later retrieval is not suitable for an earlier cutoff.
 if(!validDate(u.asOf)||u.asOf>asOf)return {status:'unknown',confidence:0};
 if(u.windowEnd!=null&&(!validDate(u.windowEnd)||u.windowEnd>u.asOf))return {status:'unknown',confidence:0};
 const date=u.windowEnd??u.asOf;
 const minutes=nonnegative(u.minutes)?u.minutes:null;
 const starts=nonnegative(u.starts)?u.starts:null;
 const apps=nonnegative(u.appearances)?u.appearances:nonnegative(u.reportedAppearances)?u.reportedAppearances:null;
 if(minutes===null&&starts===null&&apps===null)return {status:'unknown',confidence:0};
 const positive=(minutes??0)>0||(starts??0)>0||(apps??0)>0;
 if(!positive)return {status:'reported-zero',confidence:0,date};
 // Participation proves playing experience, not quality. Even lots of starts
 // do not award rating points by themselves. No starter share calculated from
 // a current club denominator when transfers/injuries/tenure are not verified.
 const volume=Math.max(minutes===null?0:unit(minutes/720),
  starts===null?0:.85*unit(starts/8),apps===null?0:.6*unit(apps/16));
 const confidence=round(volume*matchWeight(u.match)*recencyWeight(date,asOf,{halfLife:300,maxAge:540}));
 return {status:'positive',confidence,date,minutes,starts,appearances:apps,source:u.source};
}
function historicalParticipation(history,asOf){
 if(!history||!validDate(history.window?.end)||history.window.end>asOf)return {status:'unknown',confidence:0};
 const candidates=[];
 for(const u of history.priorUsage??[]){
  if(!nonnegative(u.minutes)||u.minutes<=0||!validDate(u.last)||u.last>history.window.end)continue;
  const volume=unit(u.minutes/900);
  // Prior window is deliberately discounted. Preserve competition label for
  // reviewers, do not multiply by club reputation or blindly add tier bonuses.
  const confidence=round(.8*volume*matchWeight(history.match)*recencyWeight(u.last,asOf,{halfLife:300,maxAge:540}));
  if(confidence>0)candidates.push({status:'positive',confidence,date:u.last,minutes:u.minutes,appearances:u.appearances,competition:u.competition});
 }
 candidates.sort((a,b)=>b.confidence-a.confidence||b.date.localeCompare(a.date)||String(a.competition).localeCompare(String(b.competition)));
 // Max (not sum) avoids duplicate or partially overlapping provider observations.
 return candidates[0]??{status:'unknown',confidence:0};
}
export function assessOpeningEvidence(row,asOf){
 if(!validDate(asOf))throw Error('Invalid evidence cutoff');
 const valuation=valueSignal(row,asOf),current=currentParticipation(row.currentUsage,asOf),historical=historicalParticipation(row.history,asOf);
 const participationConfidence=Math.max(current.confidence,historical.confidence);
 const priced=valuation!==null;
 const band=!priced?(participationConfidence>0?'participation-only':'insufficient-evidence'):
  valuation.confidence<.4?'stale-price-review':
  valuation.confidence>=.55&&participationConfidence>=.35?'price-and-participation':'price-with-limited-participation';
 const review=[];
 if(!priced)review.push('no eligible individual valuation');
 if(valuation&&valuation.confidence<.55)review.push('dated value is weak or old');
 if(participationConfidence<.35)review.push('limited corroborating participation');
 if(current.status==='reported-zero')review.push('reported zero is not low ability');
 if(!validDate(row.birth)||row.birth>asOf)review.push('unknown birth date');
 if(row.position==='GK')review.push('keeper-specific quality review');
 if(current.status!=='positive'&&historical.status==='positive')review.push('availability or registration context needed');
 return {version:policyVersion,band,valuation,current,historical,participationConfidence,review};
}
