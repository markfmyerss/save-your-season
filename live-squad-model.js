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
   // Only explicit owner-reviewed corrections can precede January. A baseline
   // correction becomes visible at the audited cutoff, not a fictitious move date.
   const baselineCorrection=ev.dateBasis==="baseline-correction"&&ev.ownerReviewed===true&&date(ev.sourceDate)&&ev.sourceDate<=effective&&effective>=primary.cutoff;
   const datedCorrection=ev.dateBasis==="confirmed-pre-window"&&ev.ownerReviewed===true&&ev.sourceDate===effective&&effective>=primary.cutoff;
   if(typeof id!=="string"||!id||ids.has(id)||!date(effective)||(effective<"2027-01-01"&&!baselineCorrection&&!datedCorrection)||effective<previous||!kinds.has(kind)||typeof source!=="string"||!/^https:\/\//.test(source))throw Error("Invalid live squad event "+id);
   ids.add(id);previous=effective;
   if(feeEur!=null&&(!Number.isFinite(feeEur)||feeEur<0||feeEur>1e9))throw Error("Invalid fee "+id);
   if(ev.purchaseOptionEur!=null&&(kind!=="loan"||!Number.isFinite(ev.purchaseOptionEur)||ev.purchaseOptionEur<=0||ev.purchaseOptionEur>1e9))throw Error("Invalid purchase option "+id);
   if(expiry!=null&&(!date(expiry)||expiry<effective))throw Error("Invalid expiry "+id);
   if(ev.contractExpiryMonth!=null&&(!["permanent","free","recall","contract"].includes(kind)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(ev.contractExpiryMonth)||ev.contractExpiryMonth<effective.slice(0,7)))throw Error("Invalid contract month "+id);
   if(ev.parentContractYear!=null&&(kind!=="loan"||!Number.isInteger(ev.parentContractYear)||ev.parentContractYear<Number(effective.slice(0,4))))throw Error("Invalid parent contract year "+id);
   if(ev.outsideMarket===true&&(!ev.ownerReviewed||kind!=="permanent"||clubs.has(canonical(to))))throw Error("Invalid outside-market departure "+id);

   let p=all.get(key);
   if(!p&&ev.newPlayer){
    const r=ev.newPlayer;
    // The reviewed live record replaces the same person's third-tier row.
    if(Array.isArray(r))for(const [k,x] of all)if(x.entry?.kind==="boundary"&&x.club===canonical(from)&&(x.row[4]!=null&&String(x.row[4])===String(r[4])||x.row[1]===r[1]&&x.row[3]===r[3])){all.delete(k);externalKeys.add(k);}
    if(!Array.isArray(r)||r.length!==11||r[0]!==key||typeof key!=="string"||!key.startsWith("live:")||typeof r[1]!=="string"||!r[1]||!["GK","DEF","MID","FWD"].includes(r[2])||!date(r[3])||r[3]>=effective||!/^\d+$/.test(String(r[4]))||!Array.isArray(r[5])||!Number.isInteger(r[6])||r[6]<40||r[6]>99||!Number.isFinite(r[7])||r[7]<=0||typeof ev.reviewSource!=="string"||!/^https:\/\//.test(ev.reviewSource)||primary.denied.some(d=>d[1]===key||d[5]!=null&&String(d[5])===String(r[4])||d[2]===r[1]&&d[4]===r[3])||[...all.values()].some(x=>String(x.row[4])===String(r[4])||x.row[1]===r[1]&&x.row[3]===r[3]))throw Error("New player requires unique reviewed identity, senior proof, rating and value "+id);
    if(clubs.has(canonical(from)))throw Error("New player cannot invent a departing primary registration "+id);
    p={row:clone(r),club:canonical(from),originalClub:canonical(from),external:true};all.set(key,p);
   }
   if(!p||p.club!==canonical(from)||!Number.isInteger(p.row[6]))throw Error("Unverified identity or stale origin "+id);
   if(typeof to!=="string"||!to.trim()||kind==="contract"&&from!==to||kind!=="contract"&&from===to||kind==="release"&&to!=="Free agents"||kind==="loan"&&(!parent||canonical(parent)!==canonical(from)&&!baselineCorrection))throw Error("Invalid destination "+id);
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
    loan:kind==="contract"?old?.loan??null:kind==="loan"?{parent:canonical(parent),borrower:canonical(to),expiry:expiry??"2027-06-30",estimatedExpiry:!expiry,...(ev.purchaseOptionEur!=null?{purchaseOptionEur:ev.purchaseOptionEur}:{})}:null,
    originalClub:p.originalClub,registrationChanged:kind!=="contract"||Boolean(old?.registrationChanged)});
   if(kind==="contract"&&p.external)throw Error("External contract needs separate review "+id);
  }
  for(const [club,list] of clubs){
   if(list.length<11||list.filter(p=>p.row[2]==="GK").length<2)throw Error("Incomplete updated squad "+club);
  }
  // A moved external identity must not be resurrected by its previous projection.
  return {clubs,outside,externalKeys,edits,fees};
 }
 // Expansion events are scoped to one immutable catalogue, never added to
 // the published seven-league ledger. Compare the full financial effect before
 // collapsing a shared event; conflicting evidence must be reviewed.
 const order=(a,b)=>a.effective.localeCompare(b.effective)||a.id.localeCompare(b.id);
 const routeKey=e=>JSON.stringify([e.key,e.from,e.to,e.effective]);
 const sameMove=(a,b)=>routeKey(a)===routeKey(b)&&a.kind===b.kind&&(a.feeEur??null)===(b.feeEur??null)&&!a.expiry&&!b.expiry&&!a.newPlayer&&!b.newPlayer;
 function expansionEventId(e){return "expansion:"+[e.expansionProfile,e.key,e.effective,e.from,e.to].map(encodeURIComponent).join(":");}
 function expansionPrefix({profile,primary,external,cohorts,primaryEvents,events,through,canonical=x=>x}){
  if(typeof profile!=="string"||!profile||!date(through)||!Array.isArray(primaryEvents)||!Array.isArray(events))throw Error("Invalid expansion prefix");
  const scope=new Map(Object.entries(cohorts).flatMap(([league,clubs])=>clubs.map(c=>[canonical(c),league])));
  const primaryClubs=new Set(Object.keys(primary.clubs).map(canonical));
  const stable=new Map(Object.entries(primary.clubs).flatMap(([club,rows])=>rows.map(row=>[row[0],{club:canonical(club),row}])));
  for(const [club,rows] of Object.entries(external.clubs))if(scope.has(canonical(club)))for(const e of rows){
   if(stable.has(e.key))throw Error("Duplicate expansion stable key "+e.key);
   stable.set(e.key,{club:canonical(club),entry:e});
  }
  const validClub=c=>primaryClubs.has(c)||scope.has(c);
  const european=e=>validClub(e.from)&&validClub(e.to)&&(scope.has(e.from)||scope.has(e.to))&&scope.get(e.from)!=="mls"&&scope.get(e.to)!=="mls";
  const restricted=person=>{
   const x=person?.entry?.expansion;
   return !person||!Number.isInteger(person.row?.[6]??person.entry?.overall)||x?.loanRestricted||x?.activeLoan===true||
    x?.rightsClub&&canonical(x.rightsClub)!==person.club||
    person.row&&primary.reviewedLoans.some(l=>l.activeLoan&&(l.tmId!=null&&person.row[4]!=null&&String(l.tmId)===String(person.row[4])||l.name===person.row[1]&&l.birth===person.row[3]));
  };
  // Confirmed primary-ledger moves with a recruitment club. An opening loanee
  // can only go back to his recorded owner first; later moves then follow the
  // ordinary projection. Loans past the summer return day have no clock yet.
  const freed=new Set();
  const primaryRouteHeld=e=>{
   if(!["permanent","free","loan","recall","release"].includes(e.kind))return true;
   if(e.kind==="loan"&&e.expiry&&e.expiry>"2027-08-14")return true;
   const person=stable.get(e.key);
   if(e.newPlayer&&!person||freed.has(e.key)||!restricted(person))return !e.newPlayer&&!person;
   const x=person?.entry?.expansion,loan=person?.row&&primary.reviewedLoans.find(l=>l.activeLoan&&(l.tmId!=null&&person.row[4]!=null&&String(l.tmId)===String(person.row[4])||l.name===person.row[1]&&l.birth===person.row[3]));
   const owner=x?.loanRestricted?x.loan?.clock?.owner??x.rightsClub:loan?.owner;
   if(e.kind!=="recall"||!owner||canonical(owner)!==canonical(e.to))return true;
   freed.add(e.key);return false;
  };
  const byRoute=new Map(),ids=new Set(),combined=[];
  for(const e of primaryEvents){
   if(e.expansionProfile!==undefined)throw Error("Expansion event in primary prefix");
   if(e.effective>through)continue;
   if((scope.has(e.from)||scope.has(e.to))&&primaryRouteHeld(e))throw Error("Primary/expansion route needs separate review "+e.id);
   if(ids.has(e.id))throw Error("Duplicate primary event ID "+e.id);
   ids.add(e.id);combined.push(e);byRoute.set(routeKey(e),e);
  }
  const expansionRoutes=new Set();
  for(const e of events){
   const person=stable.get(e.key);
   if(e.expansionProfile!==profile||e.id!==expansionEventId(e)||!person||!european(e)||e.from===e.to||
      !["permanent","free"].includes(e.kind)||e.newPlayer||e.parent||e.expiry||e.confirmedParent||
      !date(e.effective)||e.effective<"2027-01-01"||!date(e.sourceDate)||e.sourceDate<"2026-12-31"||
      e.effective!==(e.sourceDate<"2027-01-01"?"2027-01-01":e.sourceDate)||
      e.source!=="https://www.api-football.com/"||!Array.isArray(e.registrationSources)||e.registrationSources.length!==2||
      e.registrationSources.some(u=>typeof u!=="string"||!u.startsWith("https://site.api.espn.com/"))||
      e.registrationSources[0]===e.registrationSources[1]||!/^\d+$/.test(String(e.espnId))||
      !Number.isSafeInteger(e.sourcePlayerId)||e.sourcePlayerId<=0||
      (e.feeEur!==null&&(!Number.isFinite(e.feeEur)||e.feeEur<0||e.feeEur>1e9))||e.kind==="free"&&e.feeEur!==0||
      restricted(person))throw Error("Ineligible expansion event "+e.id);
   const route=routeKey(e);
   if(expansionRoutes.has(route)||ids.has(e.id))throw Error("Duplicate expansion event "+e.id);
   expansionRoutes.add(route);
   if(e.effective>through)continue;
   const shared=byRoute.get(route);
   if(shared){if(!sameMove(shared,e))throw Error("Conflicting shared transfer "+e.id);continue;}
   ids.add(e.id);combined.push(e);
  }
  return combined.sort(order);
 }
 function projectExpansion(args){
  const events=expansionPrefix(args);
  return {events,...project(args.primary,args.external,events,args.canonical)};
 }
 return {project,date,expansionEventId,expansionPrefix,projectExpansion};
})();
