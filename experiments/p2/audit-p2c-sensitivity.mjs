/** Price proxy sensitivity test; private offline evidence only. */
import fs from 'node:fs';import assert from 'node:assert/strict';import {estimateOpeningV2} from './opening-rating-v2-candidate.mjs';
const [evidenceFile,anchorsFile]=process.argv.slice(2);
const d=JSON.parse(fs.readFileSync(evidenceFile,'utf8')),anchors=new Map(JSON.parse(fs.readFileSync(anchorsFile,'utf8')).map(r=>[r.key,r]));
const date=d.meta.asOf;
const result=[];
for(const r of d.rows){
 const anchor=anchors.get(r.key)??null;const base=estimateOpeningV2(r,date,anchor);
 if(base.releaseHold||!base.normalizedEur||anchor)continue;
 const vals=[.8,1.2].map(f=>estimateOpeningV2({...r,evidence:{...r.evidence,valuation:{...r.evidence.valuation,eur:r.evidence.valuation.eur*f}}},date));
 assert.ok(vals[0].overall<=base.overall&&base.overall<=vals[1].overall,'Nonmonotone price perturbation '+r.key);
 result.push({key:r.key,position:r.position,league:r.league,low:vals[0].overall-base.overall,high:vals[1].overall-base.overall,baseConflict:base.priceConflict,transition:vals.some(v=>v.priceConflict!==base.priceConflict)});
}
const stat=rows=>({players:rows.length,within1:rows.filter(r=>Math.max(Math.abs(r.low),Math.abs(r.high))<=1).length,within2:rows.filter(r=>Math.max(Math.abs(r.low),Math.abs(r.high))<=2).length,transitions:rows.filter(r=>r.transition).length,maxMovement:Math.max(...rows.flatMap(r=>[Math.abs(r.low),Math.abs(r.high)]))});
console.log(JSON.stringify({assumption:'independently perturb eligible market price by ±20%; editorial anchors excluded, no production inference',total:stat(result),byPosition:Object.fromEntries(['GK','DEF','MID','FWD'].map(p=>[p,stat(result.filter(r=>r.position===p))])),transitionCases:result.filter(r=>r.transition).map(({key,low,high,baseConflict})=>({key,low,high,baseConflict}))},null,2));
