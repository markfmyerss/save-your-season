import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const ctx=vm.createContext({restoredSeason:null,seasonYear:2026,readOpeningRatingDraft:()=>[]});
vm.runInContext(fs.readFileSync(new URL("./player-development.js",import.meta.url),"utf8")+
  "\nthis.potentialAPI={model:careerSkillModel,reviewedRealPotential,trialPotentialAbility,developmentDisplay,outfieldDisplayCurve,goalkeeperDisplayCurve};",ctx);
const {model,reviewedRealPotential,trialPotentialAbility,developmentDisplay,outfieldDisplayCurve,goalkeeperDisplayCurve}=ctx.potentialAPI;
const f=model.careerPotentialOverall,revision=model.revisedCareerPotential;
assert.equal(f(80,null,"FWD","missing DOB"),null);
assert.equal(f(80,10,"FWD","invalid age"),null);
assert.equal(f(90,30,"FWD","mature"),90);
assert.equal(f(90,19,"FWD","yamal",{reviewedCeiling:94}),94);
assert.equal(f(93,19,"FWD","existing elite"),93);
assert.equal(reviewedRealPotential.get("lamineyamal|2007-07-13"),94);
assert.equal(f(92,26,"FWD","haaland",{reviewedCeiling:93}),93);
assert.equal(f(92,28,"FWD","mbappe",{reviewedCeiling:93}),93);
assert.equal(f(89,23,"MID","bellingham",{reviewedCeiling:92}),92);
assert.deepEqual([...reviewedRealPotential.entries()].filter(([,pot])=>pot>=93).map(([key])=>key).sort(),["erlinghaaland|2000-07-21","kylianmbappe|1998-12-20","lamineyamal|2007-07-13"]);
assert.equal(reviewedRealPotential.has("lamineyamal|2007-07-14"),false);
assert.equal(reviewedRealPotential.size,61);
for(const [key,pot] of [["judebellingham|2003-06-29",92],["florianwirtz|2003-05-03",92],["joaoneves|2004-09-27",92],["honestahanor|2008-02-23",86],["mikependers|2005-07-31",87],["ardaguler|2005-02-25",90]])assert.equal(reviewedRealPotential.get(key),pot);
for(const [key,pot] of [
  ["jamalmusiala|2003-02-26",91],["estevao|2007-04-24",91],["paucubarsi|2007-01-22",92],
  ["desiredoue|2005-06-03",92],["yandiomande|2006-11-14",90],["lukavuskovic|2007-02-24",90],
  ["nicopaz|2004-09-08",90],["maxdowman|2009-12-31",90],["endrick|2006-07-21",90],
  ["kenanyldz|2005-05-04",89],["deanhuijsen|2005-04-14",89],["warrenzaireemery|2006-03-08",89],
  ["lenyyoro|2005-11-13",88],["ethannwaneri|2007-03-21",88],
  ["kobbiemainoo|2005-04-19",90],["jeremyjacquet|2005-07-13",90],
  ["lennartkarl|2008-02-22",89],["riongumoha|2008-08-29",89],["ayyoubbouaddi|2007-10-02",89],
  ["francomastantuono|2007-08-14",88],["geovanyquenda|2007-04-30",87],["sennymayulu|2006-05-17",86],
  ["pedri|2002-11-25",92],["nunomendes|2002-06-19",91],["elliotanderson|2002-11-06",91],
  ["colepalmer|2002-05-06",90],["hugoekitike|2002-06-20",90],
  ["joskogvardiol|2002-01-23",89],["morganrogers|2002-07-26",89],["rayancherki|2003-08-17",89],
  ["adamwharton|2004-02-06",88],["bradleybarcola|2002-09-02",88],
  ["michaelolise|2001-12-12",92],["williamsaliba|2001-03-24",92],
  ["khvichakvaratskhelia|2001-02-12",91],["viniciusjunior|2000-07-12",91],
  ["bukayosaka|2001-09-05",90],["moisescaicedo|2001-11-02",90],
  ["gianluigidonnarumma|1999-02-25",89],["julianalvarez|2000-01-31",89],["ryangravenberch|2002-05-16",89],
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
])assert.equal(reviewedRealPotential.get(key),pot);
for(const position of ["GK","DEF","MID","FWD"]){
  const curve=position==="GK"?goalkeeperDisplayCurve:outfieldDisplayCurve;
  for(let age=16;age<=35;age++)for(let overall=55;overall<=99;overall++){
    const values=Array.from({length:20},(_,i)=>f(overall,age,position,"player-"+i));
    assert(values.every(x=>x>=overall&&x<=Math.max(overall,92)));
    assert(Math.max(...values)-Math.min(...values)<=1.00001);
    if(overall<99)assert(f(overall+1,age,position,"player-0")>=f(overall,age,position,"player-0"));
    const startingAbility=Math.round(model.interpolateCurve(overall,curve,true)*1000)/1000;
    const peak=trialPotentialAbility(startingAbility,age,position,"player-0");
    assert(peak>=startingAbility);
    assert(developmentDisplay(peak,position)>=developmentDisplay(startingAbility,position));
  }
}
const sample={before:84,after:85.3,potential:86,age:20,position:"DEF",share:.9,coverage:.8,stalled:0,observed:true};
assert.equal(revision(sample),86.75);
assert.equal(revision({...sample,share:.1,stalled:1}),86);
assert.equal(revision({...sample,share:.1,stalled:2}),85.5);
assert.equal(revision({...sample,observed:false,share:.1,stalled:2}),86);
assert.equal(revision({...sample,coverage:.35}),86);
assert.equal(revision({...sample,after:94,potential:94}),94);
assert.equal(revision({...sample,age:30}),sample.after);
assert.equal(revision({...sample,potential:null}),null);
console.log("PASS: bounded age/ability estimates, tiny identity variation, reviewed elite ceiling, and guarded annual revisions.");
