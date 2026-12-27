// Phase 2 default for new careers. Persisted catalogue versions are immutable.
// A persisted version is authoritative over query parameters, including at rollover.
const p2PriorVersion=restoredSeason?.opening?.p2OpeningCatalogue;
const p2RequestedOpening=careerParams.get("opening");
const p2ExternalEnabled=restoredSeason?p2PriorVersion===p2ExternalData.version:canStartCareer&&p2RequestedOpening!=="p2e1"&&p2RequestedOpening!=="legacy";
const p2OpeningVersion=p2ExternalEnabled?p2ExternalData.version:p2OpeningData.version;
const p2OpeningEnabled=restoredSeason?p2PriorVersion===p2OpeningVersion:canStartCareer&&(p2ExternalEnabled||p2RequestedOpening==="p2e1");
if(restoredSeason?.opening?.p2OpeningCatalogue&&!p2OpeningEnabled)throw Error("This save needs its original opening catalogue version");
const p2Fold=s=>String(s??"").normalize("NFKD").replace(/\p{M}/gu,"").replace(/ı/g,"i").toLowerCase().replace(/[^a-z0-9]/g,"");
const p2ClubIndex=new Map(),p2KeyIndex=new Map(),p2NameIndex=new Map(),p2TmIndex=new Map();
function p2IndexName(name,entry){
 const k=p2Fold(name);if(!k)return;const rows=p2NameIndex.get(k)??[];if(!rows.includes(entry))rows.push(entry);p2NameIndex.set(k,rows);
}
function p2RegisterEntry(club,row,denied=false){
 const [key,name,position,birthDate,tm,aliases,overall,valueEur,priceSource,confidence,reserveAffiliation]=row;
 const e={club,key,name,position,birthDate,tm:tm==null?null:String(tm),aliases,overall,valueEur,priceSource,confidence,reserveAffiliation,denied};
 if(p2KeyIndex.has(key))throw Error("Duplicate P2 opening identity");
 p2KeyIndex.set(key,e);if(e.tm){const values=p2TmIndex.get(e.tm)??[];values.push(e);p2TmIndex.set(e.tm,values);}
 for(const n of [name,...aliases])p2IndexName(n,e);
 return e;
}
for(const [club,rows] of Object.entries(p2OpeningData.clubs)){
 const entries=rows.map(r=>p2RegisterEntry(club,r));if(entries.length<11||entries.filter(e=>e.position==="GK").length<2)throw Error("Incomplete P2 club "+club);
 p2ClubIndex.set(worldCanonicalClub(club),entries);
}
for(const [club,...row] of p2OpeningData.denied)p2RegisterEntry(club,row,true);
function p2HasPrimaryClub(club){return p2OpeningEnabled&&p2ClubIndex.has(worldCanonicalClub(club));}
function p2OpeningPlayer(e){
 return {id:e.tm?"tm-"+e.tm:"p2-"+e.key,name:e.name,position:e.position,birthDate:e.birthDate??null,
 ...(e.tm?{transfermarktId:e.tm}:{}),...(Number.isFinite(e.valueEur)&&e.valueEur>0?{valueEur:e.valueEur,p2PriceSource:e.priceSource}:{}),
 p2OpeningKey:e.key,p2Aliases:e.aliases,p2OpeningOverall:e.overall,p2RatingConfidence:e.confidence,verifiedSenior:true,
 ...(e.reserveAffiliation?{reserveAffiliation:e.reserveAffiliation}:{}),originalClub:e.club};
}
function p2PrimaryRoster(club){
 const rows=p2OpeningEnabled?p2ClubIndex.get(worldCanonicalClub(club)):null;
 return rows?rows.map(p2OpeningPlayer):null;
}
function p2PrimaryLeagueRosters(original){
 if(!p2OpeningEnabled)return original;
 return Object.fromEntries(Object.keys(original).map(c=>{
  const rows=p2PrimaryRoster(c);if(!rows)throw Error("No audited opening roster for "+c);return [c,rows];
 }));
}
function p2PrimaryMarketPlayers(leagueFor){
 if(!p2OpeningEnabled)return [];
 return [...p2ClubIndex].flatMap(([club,entries])=>entries.map(e=>({...p2OpeningPlayer(e),club,league:leagueFor(club),marketId:"p2-"+e.key})));
}
function p2IdentityTm(p){const id=p?.transfermarktId??(String(p?.id??"").startsWith("tm-")?String(p.id).slice(3):null);return id==null?null:String(id);}
function p2EntryMatches(p,e,allowUnknownBirth=false){
 if(!p?.name||p.fictional)return false;
 const tm=p2IdentityTm(p);if(tm&&e.tm&&tm===e.tm)return true;
 if(![e.name,...(e.aliases??[])].some(n=>p2Fold(n)===p2Fold(p.name)))return false;
 if(p.birthDate&&e.birthDate)return p.birthDate===e.birthDate;
 return allowUnknownBirth;
}
const p2LoanRows=p2OpeningData.reviewedLoans.map(r=>({...r,tm:r.tmId==null?null:String(r.tmId),birthDate:r.birth}));
function p2ReviewedLoanMatch(p){return p2OpeningEnabled?p2LoanRows.find(r=>p2EntryMatches(p,r,true)):null;}
function p2ReviewedLoanPlayer(r){
 return {id:r.tm?"tm-"+r.tm:"p2-"+r.personId,name:r.name,position:r.position,birthDate:r.birth,
 ...(r.tm?{transfermarktId:r.tm}:{}),...(r.valueEur?{valueEur:r.valueEur,p2PriceSource:"dated-proxy"}:{}),
 verifiedSenior:true,p2ReviewedPersonId:r.personId,p2OpeningOverall:r.overall,originalClub:r.currentClub};
}
function p2FilterExternalRoster(club,roster){
 if(!p2OpeningEnabled)return roster;
 if(p2HasPrimaryClub(club))return p2PrimaryRoster(club);
 const output=[],specials=new Set();
 for(const p of roster??[]){
  if(p.fictional){output.push(p);continue;}
  const loan=p2ReviewedLoanMatch(p);
  if(loan){
   // Registry-only unmodelled borrowers and stale/permanent registrations
   // cannot produce an extra active roster entry.
   if(loan.activeLoan&&!realLoanReturnForPlayer(p2ReviewedLoanPlayer(loan),club)&&loan.projection==="borrower-external-existing"&&worldCanonicalClub(loan.currentClub)===worldCanonicalClub(club)&&!specials.has(loan.personId)){
    output.push(p2ReviewedLoanPlayer(loan));specials.add(loan.personId);
   }
   continue;
  }
  const tm=p2IdentityTm(p);const sameName=p2NameIndex.get(p2Fold(p.name))??[];
  // Preserve distinct DOBs; when an external duplicate has no DOB, withhold
  // the uncertain alternate rather than reseed a primary person or a hold.
  // The prior exact-key Hugo López exclusion is club-scoped, not name-global.
  const matches=[...(tm?p2TmIndex.get(tm)??[]:[]),...sameName];
  if(matches.some(e=>e.key==="rcceltafortuna:hugolopez"&&worldCanonicalClub(club)!==e.club?Boolean(p.birthDate&&p.birthDate===e.birthDate):p2EntryMatches(p,e,true)))continue;
  output.push(p);
 }
 return output;
}
function p2InitialOverall(p){
 if(!p2OpeningEnabled||!p||p.fictional)return null;
 if(p2ExternalEnabled&&p.p2ExternalKey){const e=p2ExternalRecord(p);return e&&Number.isInteger(e.overall)?e.overall:null;}
 const key=p.p2OpeningKey,entry=key&&p2KeyIndex.get(key);
 if(entry&&!entry.denied&&p.name===entry.name&&p.position===entry.position&&p.birthDate===entry.birthDate)return entry.overall;
 const loan=p.p2ReviewedPersonId&&p2LoanRows.find(r=>r.personId===p.p2ReviewedPersonId);
 if(loan&&p.name===loan.name&&p.position===loan.position&&p.birthDate===loan.birth)return loan.overall;
 return null;
}
function p2MatchStartingLoan(club,name,tm){
 const entries=p2OpeningEnabled?p2ClubIndex.get(worldCanonicalClub(club)):null;
 if(!entries)return null;
 const e=entries.find(e=>(!tm||!e.tm||String(tm)===e.tm)&&p2EntryMatches({name,transfermarktId:tm},e,true));return e?p2OpeningPlayer(e):null;
}
function p2LoanCommitments(){
 if(!p2OpeningEnabled)return [];
 // The date is explicitly the game's estimated season-end convention, not
 // a claimed contractual day. Never create an unmodelled owner's roster.
 return p2LoanRows.filter(r=>r.activeLoan&&p2HasPrimaryClub(r.owner)).map(r=>({name:r.name,transfermarktId:r.tm,borrower:r.currentClub,parent:r.owner,
 expiry:r.end??"2027-06-30",estimatedExpiry:!r.end,player:p2ReviewedLoanPlayer(r),p2ReviewedPersonId:r.personId}));
}

function p2TransferProvenance(player){
 if(!p2OpeningEnabled||!player||!(player.p2OpeningKey||player.p2ReviewedPersonId||player.p2ExternalKey))return {};
 return Object.fromEntries(["p2OpeningKey","p2ExternalKey","p2ExternalMatchOnly","p2Aliases","p2ReviewedPersonId","p2OpeningOverall","p2RatingConfidence","p2PriceSource","verifiedSenior","reserveAffiliation","birthDate","transfermarktId","originalClub"].filter(k=>Object.hasOwn(player,k)).map(k=>[k,player[k]]));
}
// Before any runtime code can seed development from the old hand-built United snapshot.
if(p2OpeningEnabled&&!restoredSeason){
 const rows=p2PrimaryRoster(managedClub);if(!rows)throw Error("Missing primary opening squad");
 snapshot.clubs=[{id:managedClubId,name:managedClub}];
 snapshot.players=rows.map(p=>({...p,id:"career-"+p2Fold(p.name),currentClubId:managedClubId}));
}

// The external roster audit is unfinished. Its existing match/cup inputs may
// still simulate opponents in this *trial*, but cannot introduce unreviewed
// real players to a managed squad or the transfer market.
function p2TransferCandidate(p){
 if(!p2OpeningEnabled)return true;
 if(!p)return false;
 if(p.p2Anonymous||p.p2ExternalMatchOnly)return false;
 if(p.fictional)return !String(p.id??"").startsWith("cup-only-");
 if(p2ExternalEnabled&&p.p2ExternalKey){const e=p2ExternalRecord(p);return Boolean(e?.recruit&&Number.isInteger(e.overall));}
 if(!Number.isInteger(p2InitialOverall(p)))return false;
 return !p.p2ReviewedPersonId||Boolean(p.realLoanReturned);
}

// Separate evidence indexes, never merged into the authoritative primary index.
const p2ExternalClubIndex=new Map(),p2ExternalKeyIndex=new Map();
for(const [raw,rows] of Object.entries(p2ExternalData.clubs)){
 const club=worldCanonicalClub(raw);
 if(p2ClubIndex.has(club)||p2ExternalClubIndex.has(club))throw Error("External club identity collision: "+club);
 p2ExternalClubIndex.set(club,rows);
 for(const e of rows){if(p2ExternalKeyIndex.has(e.key)||p2KeyIndex.has(e.key))throw Error("External player key collision");p2ExternalKeyIndex.set(e.key,e);}
}
function p2ExternalRecord(p){
 const e=p2ExternalKeyIndex.get(p?.p2ExternalKey);
 return e&&p.name===e.name&&p.birthDate===e.birth&&p.position===e.position&&p2IdentityTm(p)===(e.tm??null)?e:null;
}
function p2ExternalImpact(club){
 const tier=domesticCupClubMap.get(club)?.tier??4;
 return ({1:.92,2:.84,3:.76,4:.70,5:.65})[tier]??.65;
}
function p2ExternalPlayer(e){
 const club=worldCanonicalClub(e.club);
 return {id:e.tm?"tm-"+e.tm:"p2ext-"+e.key,name:e.name,position:e.position,birthDate:e.birth,
  ...(e.tm?{transfermarktId:e.tm}:{}),...(e.valueEur?{valueEur:e.valueEur,p2PriceSource:"dated-proxy"}:{}),
  ...(Number.isInteger(e.overall)?{p2OpeningOverall:e.overall}:{}),...(e.kind==="domestic"?{impact:p2ExternalImpact(club),impactVersion:goalModelVersion}:{}),
  p2ExternalKey:e.key,p2ExternalMatchOnly:!e.recruit,p2Aliases:e.aliases,p2RatingConfidence:e.confidence,
  verifiedSenior:true,originalClub:club};
}
function p2ExternalMarketPlayers(){
 if(!p2ExternalEnabled)return [];
 return [...p2ExternalClubIndex].flatMap(([club,rows])=>rows.filter(e=>e.recruit).map(e=>({...p2ExternalPlayer(e),club,league:"Other clubs",marketId:"p2ext-"+e.key})));
}
function p2ExternalRoster(club){
 if(!p2ExternalEnabled)return null;
 club=worldCanonicalClub(club);
 const rows=(p2ExternalClubIndex.get(club)??[]).map(p2ExternalPlayer);
 // These identities were kept out of the external projection; preserve only
 // explicit active reviewed borrower records, and never resurrect returned loans.
 for(const l of p2LoanRows)if(l.activeLoan&&l.projection==="borrower-external-existing"&&worldCanonicalClub(l.currentClub)===club){
  const p=p2ReviewedLoanPlayer(l);if(!realLoanReturnForPlayer(p,club))rows.push(p);
 }
 return rows;
}
function p2ExternalMatchRoster(club,roster){
 if(!p2ExternalEnabled||p2HasPrimaryClub(club))return roster;
 club=worldCanonicalClub(club);
 const rows=(roster??[]).filter(p=>!p.p2Anonymous&&(p.fictional&&!String(p.id??"").startsWith("cup-only-")||p2ExternalRecord(p)||Number.isInteger(p2InitialOverall(p))));
 const minimum={GK:2,DEF:5,MID:5,FWD:4};
 const natural={GK:["GK"],DEF:["CB","LB","RB"],MID:["CM","DM","AM"],FWD:["ST","LW","RW"]};
 const rated=rows.map(p=>p2ExternalRecord(p)?.overall).filter(Number.isInteger).sort((a,b)=>a-b);
 const counts=Object.fromEntries(Object.keys(minimum).map(pos=>[pos,rows.filter(p=>p.position===pos).length]));
 let sequence=0;
 function fill(position){
  const i=sequence++,role=natural[position][i%natural[position].length];
  const overall=rated.length?Math.max(45,rated[Math.floor(rated.length/2)]-5):null;
  const impact=overall==null?p2ExternalImpact(club):careerSkillModel.interpolateCurve(overall,trialDevelopmentCurve(position),true);
  rows.push({id:"cup-only-"+club+"-"+position+"-"+i,name:"Simulated "+position+" "+(i+1),position,primaryPosition:role,impact,impactVersion:goalModelVersion,fictional:true,p2Anonymous:true,p2ExternalMatchOnly:true,originalClub:club});
  counts[position]++;
 }
 for(const [position,n] of Object.entries(minimum))while(counts[position]<n)fill(position);
 while(rows.length<18)fill(["DEF","MID","FWD"][sequence%3]);
 return rows;
}
