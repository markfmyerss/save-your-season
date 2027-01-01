// Confirmed transfers must never stop a new career loading. Invented moves only.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync,mkdtempSync,readdirSync,symlinkSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {loadLiveSquadInputs,loadReleaseReplay} from "./live-squad-rosters.mjs";
const {makeContext}=createRequire(import.meta.url)("./verify-career-runtime.cjs");
const root=fileURLToPath(new URL(".",import.meta.url)),api=await loadLiveSquadInputs(),{replay}=await loadReleaseReplay(api);
const dir=mkdtempSync(join(tmpdir(),"sys-release-replay-"));
try{
 for(const n of readdirSync(root))if(![".git","live-squad-data.js"].includes(n))symlinkSync(join(root,n),join(dir,n));
 const opens=events=>{writeFileSync(join(dir,"live-squad-data.js"),"const liveSquadData="+JSON.stringify({schema:1,events})+";");
  try{assert.equal(makeContext("Liverpool",true,null,dir,"2027-01-20T18:00:00Z").run("liveSquadEvents.length"),events.length);return true;}catch(e){if(e.code==="ERR_ASSERTION")throw e;return false;}};
 const accepts=events=>{try{replay(events,"2027-01-13");return true;}catch(e){assert.match(e.message,/^New careers cannot load this move yet/);return false;}};
 const mid=api.p2OpeningData.clubs.Arsenal.find(p=>p[2]==="MID"&&p[3]),from=club=>api.p2ExternalData.clubs[club].find(e=>Number.isInteger(e.overall)&&e.birth&&e.overall>70);
 const move=(key,a,b,kind,more={})=>({id:"test:"+key+":"+b,key,from:a,to:b,kind,effective:"2027-01-05",source:"https://example.test/x",feeEur:kind==="permanent"?1e7:null,...(kind==="loan"?{parent:a}:{}),...more});
 const {expansionRelease}=createRequire(import.meta.url)("node:vm").runInNewContext(readFileSync(join(root,"expansion-release.js"),"utf8")+"\n({expansionRelease})");
 const mlsClub="LAFC",mls=expansionRelease.externalPatch.clubs[mlsClub].find(e=>!e.expansion.loanRestricted);assert(mls);
 const held=Object.values(expansionRelease.externalPatch.clubs).flat().find(e=>e.expansion.loanRestricted&&e.expansion.loan.clock.owner==="Wolverhampton Wanderers");assert(held);
 const porto=from("FC Porto"),cases=[
  ["none",[],true],
  ["playable permanent",[move(mid[0],"Arsenal","Chelsea","permanent")],true],
  ["playable loan",[move(mid[0],"Arsenal","Chelsea","loan")],true],
  ["to Ajax, permanent",[move(mid[0],"Arsenal","Ajax Amsterdam","permanent")],true],
  ["to Ajax, loan",[move(mid[0],"Arsenal","Ajax Amsterdam","loan")],true],
  ["to MLS",[move(mid[0],"Arsenal","LAFC","permanent")],true],
  ["loan from Porto",[move(porto.key,"FC Porto","Chelsea","loan")],true],
  ["recall of an opening loan to his owner",[move(held.key,held.club,held.expansion.loan.clock.owner,"recall",{confirmedParent:held.expansion.loan.clock.owner})],true],
  ["recall of an opening loan to another club",[move(held.key,held.club,"Chelsea","recall",{confirmedParent:"Chelsea"})],false],
  ["contract change at Porto",[move(porto.key,"FC Porto","FC Porto","contract",{expiry:"2030-06-30"})],false],
  ["loan with no return clock",[move(mid[0],"Arsenal","LAFC","loan",{expiry:"2027-12-31"})],false],
  ["from MLS",[move(mls.key,mlsClub,"Chelsea","permanent")],true]];
 for(const [name,events,ok] of cases){assert.equal(accepts(events),ok,name+" guard");assert.equal(opens(events),ok,name+" career");}
 console.log("PASS release replay: the sync guard matches real new-career loading for "+cases.length+" transfer types; unsupported ones are held.");
}finally{rmSync(dir,{recursive:true,force:true});}
