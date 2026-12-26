// P2A OFFLINE EXPERIMENT ONLY. No production imports.
// This model returns a provisional ability estimate, not a player assessment.
export const candidateVersion = 'p2a-v0.1';
const knots=[[0.1,54],[0.25,58],[0.5,62],[1,65],[2,68],[4,71],[8,74],[15,77],[25,79],[40,81],[65,83],[100,85],[160,87],[240,88]];
const clip=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const validShare=s=>Number.isFinite(s)&&s>=0&&s<=1+1e-9;
const validAge=a=>Number.isInteger(a)&&a>=14&&a<=50;
const positionFactor={GK:1.6,DEF:1.1,MID:1,FWD:.95};
const effectiveAge=(age,position)=>validAge(age)?age-(position==='GK'?3:0):null;
export function valueCurve(eur,position){
  if(!Number.isFinite(eur)||eur<=0||!Object.hasOwn(positionFactor,position))return null;
  const value=eur*positionFactor[position]/1e6;
  if(value<=knots[0][0])return knots[0][1];
  for(let i=1;i<knots.length;i++){
    const [a,x]=knots[i-1],[b,y]=knots[i];
    if(value<=b)return x+(y-x)*Math.log(value/a)/Math.log(b/a);
  }
  return knots.at(-1)[1];
}
function ageAdjustment(a){
  if(a===null)return 0;
  if(a<=18)return -3.5;
  if(a<=20)return -2.5;
  if(a<=22)return -1.5;
  if(a<=23)return -.5;
  if(a<=29)return 0;
  if(a<=32)return 1.5;
  if(a<=35)return 2.5;
  return 1.5;
}
export function estimateOpeningCandidate({value,modeled=false,share=null,age=null,position,tier,editor=null}){
  if(!Object.hasOwn(positionFactor,position))throw Error('Unsupported position');
  const a=effectiveAge(age,position);
  const shareSignal=validShare(share)?1.5*(clip(share,0,1)-.5):0;
  if(Number.isInteger(editor)&&editor>=52&&editor<=99)return {overall:editor,method:'existing editorial anchor',confidence:'review-existing-anchor',valueSignal:null,ageAdjustment:0,shareAdjustment:0,review:true};
  const measured=modeled?null:valueCurve(value,position);
  if(measured!==null){
    const adjust=ageAdjustment(a);
    const raw=measured+adjust+shareSignal;
    return {overall:Math.round(clip(raw,52,85)),method:'individual market proxy',confidence:'provisional',valueSignal:measured,ageAdjustment:adjust,shareAdjustment:shareSignal,review:raw>=85||a===null||a>=32||Math.abs(shareSignal)>.65};
  }
  // Unknown prices and club-budget allocations are not individual evidence.
  // The only league context permitted is broad competition tier for a prior.
  // Unknown age is deliberately neutral/conservative, not a prime-age assumption.
  const prior=tier===1?64:tier===2?63:62;
  const agePrior=a===null?0:a<=18?-3:a<=21?-1:a<=25?1:a<=32?3:a<=36?2:0;
  // With no individual price, even a regular selection is weak evidence and not
  // a justification for a high overall. Mark every such number for review.
  return {overall:Math.round(clip(prior+agePrior+shareSignal,52,69)),method:modeled?'modeled valuation ignored':'missing valuation prior',confidence:'low',valueSignal:null,ageAdjustment:agePrior,shareAdjustment:shareSignal,review:true};
}
