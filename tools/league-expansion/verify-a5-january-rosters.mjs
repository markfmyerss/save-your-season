import {exactRegistration} from "./january-transfer-evidence.mjs";
import assert from "node:assert/strict";
import {monitorInputs,parseRoster,detectRegistrationChanges,collectMonitor,defaultMlsRosterSeason} from "./monitor-january-rosters.mjs";
const now="2027-01-10",input=await monitorInputs(now);
const {clubs,people}=input;
assert.equal(clubs.size,208);assert.equal(people.size,5687);
assert.equal([...clubs.values()].filter(c=>c.expansion).length,66);
assert.equal(clubs.get("San Diego FC").providerId,25484);
assert.equal(clubs.get("San Diego FC").espnId,"22529");
assert.equal(clubs.get("RC Celta Fortuna").espnId,"131858");
assert.equal(clubs.get("Real Sociedad II").espnId,"20983");
assert.equal(clubs.get("San Diego FC").season,"2027");
assert.equal(defaultMlsRosterSeason("2026-12-31"),"2026");
assert.equal(defaultMlsRosterSeason("2027-01-01"),"2027");
assert.throws(()=>defaultMlsRosterSeason("2027-07-01"),/outside verified/);
assert.equal((await monitorInputs(now,"2026")).clubs.get("San Diego FC").season,"2026");
const rosters=new Map([...clubs.keys()].map(c=>[c,[]]));
let seq=90000000;
const athlete=p=>({id:p.espnId??String(++seq),fullName:p.name,dateOfBirth:p.birth+"T00:00Z"});
const byKey=new Map();
for(const p of people.values())if(rosters.has(p.club)&&p.birth){
 const a=athlete(p);rosters.get(p.club).push(a);byKey.set(p.key,a);
}
const envelope=(c,a)=>({team:{id:c.espnId},...(c.code==="usa.1"?{season:{year:2027,type:14628,name:"Sprint Season"}}:{}),athletes:a});
for(const [c,a] of rosters)assert.equal(parseRoster(envelope(clubs.get(c),a),clubs.get(c)),a);
const sd=clubs.get("San Diego FC"),sdData=envelope(sd,rosters.get(sd.club));
assert.throws(()=>parseRoster({...sdData,season:{year:2026,type:13830,name:"MLS Cup"}},sd),/season or competition mismatch/);
assert.throws(()=>parseRoster({...sdData,season:{year:2027,type:13830,name:"MLS Cup"}},sd),/season or competition mismatch/);
assert.throws(()=>parseRoster({...sdData,season:null},sd),/season or competition mismatch/);
// A mislabeled cached MLS roster is unavailable, never fresh corroboration.
const wrong=await collectMonitor({now,loadRoster:async c=>c.club===sd.club?{...sdData,season:{year:2026,type:13830,name:"MLS Cup"}}:envelope(c,rosters.get(c.club))});
assert.equal(wrong.report.checkedRosters,207);assert(wrong.report.failedClubs.includes(sd.club));
assert(!wrong.report.freshSnapshotClubs.includes(sd.club));
assert.throws(()=>parseRoster({team:{id:"wrong"},athletes:rosters.get("Benfica")},clubs.get("Benfica")),/mismatched/);
assert.throws(()=>parseRoster({team:{id:clubs.get("Benfica").espnId},athletes:[]},clubs.get("Benfica")),/Incomplete/);
assert.throws(()=>parseRoster({team:{id:clubs.get("Benfica").espnId},athletes:[...rosters.get("Benfica"),rosters.get("Benfica")[0]]},clubs.get("Benfica")),/duplicate/);
const snapshot=detectRegistrationChanges(input,rosters,{now});
assert.equal(snapshot.clubCount,208);
assert.equal(snapshot.checkedRosters,208);
const pick=(club,n=0)=>[...people.values()].filter(p=>p.club===club&&byKey.has(p.key)&&!snapshot.review.some(r=>r.key===p.key))[n];
const move=(from,to,n=0,keep=false)=>{
 const p=pick(from,n),a=byKey.get(p.key);
 if(!keep)rosters.get(from).splice(rosters.get(from).indexOf(a),1);
 if(to)rosters.get(to).push(a);
 return p;
};
const primaryToExpansion=move("Arsenal","Benfica");
const expansionToPrimary=move("Ajax Amsterdam","Arsenal");
const expansionToExpansion=move("FC Porto","San Diego FC");
const both=move("Sporting CP","Ajax Amsterdam",0,true);
const missing=move("Inter Miami CF",null);
const multi=move("PSV Eindhoven","Benfica");
rosters.get("FC Porto").push(byKey.get(multi.key));
const mismatch=move("FC Twente","Arsenal");
byKey.get(mismatch.key).fullName="Different Player";
const oldOnly=move("Arsenal","Chelsea",1);
const former=move("FC Dallas","LAFC");
former.formerListing="LAFC";
const noBirth=pick("Santa Clara");
delete byKey.get(noBirth.key).dateOfBirth;
const fresh={id:"999999999",fullName:"Unknown Footballer",dateOfBirth:"2005-01-20T00:00Z"};
rosters.get("San Diego FC").push(fresh);
const report=detectRegistrationChanges(input,rosters,{previous:snapshot,now});
const review=p=>report.review.find(r=>r.key===p.key);
for(const [p,to] of [[primaryToExpansion,"Benfica"],[expansionToPrimary,"Arsenal"],[expansionToExpansion,"San Diego FC"]]){
 assert.equal(review(p).to,to);assert.match(review(p).reason,/Registration change/);assert.equal(review(p).date,null);assert.deepEqual(review(p).changedClubs,[p.club,to]);
}
assert.match(review(both).reason,/Origin still/);assert.deepEqual(review(both).changedClubs,[]);
assert.match(review(missing).reason,/destination and status unknown/);assert.equal(review(missing).to,null);assert.deepEqual(review(missing).changedClubs,[]);
assert.match(review(multi).reason,/multiple possible/);
assert.match(review(mismatch).reason,/Identity conflict/);
assert.match(review(former).reason,/former-club/);assert.deepEqual(review(former).changedClubs,[]);
assert(!review(noBirth),"Same ESPN ID and exact name with no birth date is the same player");
{// The rule is narrow: names, other dates and the single reviewed ESPN error.
 const victor=[...people.values()].find(p=>p.espnId==="334029");assert.equal(victor.birth,"2004-10-22");
 const at=(p,club,more)=>{const lists=new Map([...rosters].map(([c,rows])=>[c,rows.filter(a=>String(a.id)!==p.espnId)]));
  lists.get(club).push({id:p.espnId,fullName:p.name,displayName:p.name,...more});
  return detectRegistrationChanges(input,lists,{previous:snapshot,now}).review.find(r=>r.key===p.key);};
 assert(!at(noBirth,noBirth.club,{}));
 assert.match(at(noBirth,noBirth.club,{fullName:"Somebody Else",displayName:"Somebody Else"}).reason,/Identity conflict/);
 assert.match(at(noBirth,noBirth.club,{dateOfBirth:"1990-01-01T00:00Z"}).reason,/Identity conflict/);
 assert(!at(victor,victor.club,{dateOfBirth:"1995-06-24T00:00Z"}));
 assert.match(at(victor,victor.club,{dateOfBirth:"1995-06-25T00:00Z"}).reason,/Identity conflict/);
 // Seen at a new club without a usable date: reported, never confirmed.
 const moved=at(victor,"Benfica",{dateOfBirth:"1995-06-24T00:00Z"});assert.equal(moved.to,"Benfica");
 const lists=new Map([...rosters].map(([c,rows])=>[c,rows.filter(a=>String(a.id)!==victor.espnId)]));lists.get("Benfica").push({id:victor.espnId,fullName:victor.name,displayName:victor.name,dateOfBirth:"1995-06-24T00:00Z"});
 assert.match(exactRegistration(moved,victor,input,lists).hold,/needs exact name, DOB/);}
assert(!review(oldOnly),"Primary-only transfers stay in the existing sync");
assert(report.unknown.some(x=>x.espnId===fresh.id));
assert.deepEqual(report,detectRegistrationChanges(input,rosters,{previous:snapshot,now}));
rosters.delete("FC Porto");
const partial=detectRegistrationChanges(input,rosters,{now});
assert.equal(partial.checkedRosters,207);
assert.match(partial.review.find(r=>r.key===expansionToExpansion.key).reason,/Origin roster unavailable/);
assert.deepEqual(partial.review.find(r=>r.key===missing.key).changedClubs,[]);
assert.equal(partial.active,false);
console.log("PASS A5.7a: 208 unique mappings, 5,684 baseline identities, all directions, missing/dual/ambiguous registrations, unknown listings, partial sources and stable reports.");
