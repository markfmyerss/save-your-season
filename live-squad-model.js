// Immutable real-world opening changes. This is deliberately separate from simulated deals.
const liveSquadModel=(()=>{
 const date=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
 const kinds=new Set(["permanent","free","loan","recall","release","contract"]);
 const clone=x=>JSON.parse(JSON.stringify(x));
 function project(primary,external,events,canonical=x=>x){
  const clubs=new Map(Object.entries(primary.clubs).map(([club,rows])=>[canonical(club),rows.map(row=>({row:clone(row),club:canonical(club),originalClub:canonical(club)}))]));
  const outside=new Map(), externalKeys=new Set(), all=new Map(), edits=new Map(), fees=new Map(), ids=new Set();
  for(const rows of clubs.values())for(const p of rows)all.set(p.row[0],p);
  for(const [club,rows] of Object.entries(external.clubs))for(const e of rows){
   if(all.has(e.key))throw Error("Duplicate opening identity "+e.key);
   const row=[e.key,e.name,e.position,e.birth,e.tm,e.aliases,e.overall,e.valueEur,"dated-proxy",e.confidence,null];
   all.set(e.key,{row,club:canonical(club),originalClub:canonical(club),external:true,entry:e});
  }
  let previous="";
  for(const ev of events){
   const {id,key,from,to,kind,effective,source,feeEur,expiry,parent}=ev;
   if(typeof id!=="string"||!id||ids.has(id)||!date(effective)||effective<"2027-01-01"||effective<previous||!kinds.has(kind)||typeof source!=="string"||!/^https:\/\//.test(source))throw Error("Invalid live squad event "+id);
   ids.add(id);previous=effective;
   if(feeEur!=null&&(!Number.isFinite(feeEur)||feeEur<0||feeEur>1e9))throw Error("Invalid fee "+id);
   if(expiry!=null&&(!date(expiry)||expiry<effective))throw Error("Invalid expiry "+id);
   let p=all.get(key);
   if(!p&&ev.newPlayer){
    const r=ev.newPlayer;
    if(!Array.isArray(r)||r.length!==11||r[0]!==key||typeof key!=="string"||!key.startsWith("live:")||typeof r[1]!=="string"||!r[1]||!["GK","DEF","MID","FWD"].includes(r[2])||!date(r[3])||r[3]>=effective||!/^\d+$/.test(String(r[4]))||!Array.isArray(r[5])||!Number.isInteger(r[6])||r[6]<40||r[6]>99||!Number.isFinite(r[7])||r[7]<=0||typeof ev.reviewSource!=="string"||!/^https:\/\//.test(ev.reviewSource)||primary.denied.some(d=>d[1]===key||d[5]!=null&&String(d[5])===String(r[4])||d[2]===r[1]&&d[4]===r[3])||[...all.values()].some(x=>String(x.row[4])===String(r[4])||x.row[1]===r[1]&&x.row[3]===r[3]))throw Error("New player requires unique reviewed identity, senior proof, rating and value "+id);
    if(clubs.has(canonical(from)))throw Error("New player cannot invent a departing primary registration "+id);
    p={row:clone(r),club:canonical(from),originalClub:canonical(from),external:true};all.set(key,p);
   }
   if(!p||p.club!==canonical(from)||!Number.isInteger(p.row[6]))throw Error("Unverified identity or stale origin "+id);
   if(typeof to!=="string"||!to.trim()||kind==="contract"&&from!==to||kind!=="contract"&&from===to||kind==="release"&&to!=="Free agents"||kind==="loan"&&(!parent||canonical(parent)!==canonical(from)))throw Error("Invalid destination "+id);
   if(kind==="contract"&&!expiry)throw Error("Contract change needs expiry "+id);
   const old=edits.get(key);
   const baseLoan=primary.reviewedLoans.find(r=>r.activeLoan&&(r.tmId!=null&&p.row[4]!=null&&String(r.tmId)===String(p.row[4])||r.name===p.row[1]&&r.birth===p.row[3]));
   if(kind==="recall"&&old?.loan?.parent!==to&&canonical(baseLoan?.owner)!==canonical(to)&&ev.confirmedParent!==to)throw Error("Recall parent not verified "+id);
   if(kind!=="contract"){
    if(p.external)externalKeys.add(key);
    else {const list=clubs.get(p.club)??outside.get(p.club);if(list)list.splice(list.indexOf(p),1);}
    p={...p,external:false,club:canonical(to)};
    const dest=clubs.get(p.club)??outside.get(p.club)??[];if(!clubs.has(p.club))outside.set(p.club,dest);
    dest.push(p);all.set(key,p);
    if(feeEur!=null){fees.set(canonical(from),(fees.get(canonical(from))??0)+feeEur);fees.set(p.club,(fees.get(p.club)??0)-feeEur);}
   }
   edits.set(key,{...old,event:ev,expiry:kind==="contract"?expiry:kind==="loan"?old?.expiry??null:expiry??null,
    loan:kind==="contract"?old?.loan??null:kind==="loan"?{parent:canonical(parent),borrower:canonical(to),expiry:expiry??"2027-06-30",estimatedExpiry:!expiry}:null,
    originalClub:p.originalClub,registrationChanged:kind!=="contract"||Boolean(old?.registrationChanged)});
   if(kind==="contract"&&p.external)throw Error("External contract needs separate review "+id);
  }
  for(const [club,list] of clubs){
   if(list.length<11||list.filter(p=>p.row[2]==="GK").length<2)throw Error("Incomplete updated squad "+club);
  }
  // A moved external identity must not be resurrected by its previous projection.
  return {clubs,outside,externalKeys,edits,fees};
 }
 return {project,date};
})();
