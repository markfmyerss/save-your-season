// Opening real-world loan commitments, independent of player transfers negotiated during a career.
let startingLoanRegistryCache;
function canonicalLoanClub(name){
  const candidates=[...new Set([...Object.keys(clubBranding),...Object.keys(leagueRosters),...Object.keys(careerRosters),...Object.keys(europeanClubData)])];
  const parentName=String(name??"").replace(/\s+U21$/i,"");
  const alias={unionsaintgilloise:"unionstgilloise",atalantabc:"atalanta",bayer04leverkusen:"bayerleverkusen",
    staderennais:"rennes"}; // source spelling aliases below are normalized
  const key=moveClub(parentName);
  const wanted=alias[key]??key;
  return candidates.find(c=>moveClub(c)===wanted)??candidates.find(c=>moveClub(c)===key)??parentName;
}
function startingLoanRegistry(){
  if(startingLoanRegistryCache)return startingLoanRegistryCache;
  const loans=[];
  for(const raw of p2OpeningEnabled?liveSquadBaseLoans:premierStartingLoans){
    const borrower=canonicalLoanClub(raw.borrower),parent=canonicalLoanClub(raw.parent);
    const roster=leagueRosters[borrower]??simulationRosterSnapshot.squads[borrower]??[];
    const player=p2OpeningEnabled?p2MatchStartingLoan(borrower,raw.name,raw.transfermarktId):roster.find(p=>valuationKey(p.name)===valuationKey(raw.name))
      ??simulationRosterSnapshot.squads[borrower]?.find(p=>valuationKey(p.name)===valuationKey(raw.name));
    if(player)loans.push({...raw,borrower,parent,player:p2OpeningEnabled&&player.p2OpeningKey?player:{...player,id:"tm-"+raw.transfermarktId,transfermarktId:raw.transfermarktId}});
  }
  const spanish=europeanScouting.find(l=>l.key==="la-liga");
  const inputs=[...(spanish?.clubs??[]).map(c=>[c.name,c.players.map(([transfermarktId,name,position,birthDate,valueEur])=>({id:"tm-"+transfermarktId,transfermarktId,name,position,birthDate,valueEur,archiveKey:"la-liga"}))]),
    ...Object.entries(laLigaPromotionRosters)];
  for(const [club,roster] of inputs)for(const player of roster){
    const info=laLigaCapology({...player,club});
    if(!info?.loanExpiry)continue;
    const sourceParent=laLigaLoanParents[player.id]??laLigaLoanParents["tm-"+player.transfermarktId];
    if(!sourceParent)continue; // Never invent the owner of a loan.
    const borrower=canonicalLoanClub(club),parent=canonicalLoanClub(sourceParent);
    if(loans.some(l=>l.transfermarktId&&l.transfermarktId===player.transfermarktId))continue;
    const canonical=p2HasPrimaryClub(borrower)?p2MatchStartingLoan(borrower,player.name,player.transfermarktId):player;
    if(!canonical)continue;
    loans.push({name:canonical.name,transfermarktId:player.transfermarktId,borrower,parent,expiry:info.loanExpiry,estimatedExpiry:false,player:canonical});
  }
  if(p2OpeningEnabled){
    // Latest reviewed ledger supersedes matching source commitments, including the recall.
    for(let i=loans.length-1;i>=0;i--)if(liveSquadEdit(loans[i].player)?.registrationChanged||p2ReviewedLoanMatch(loans[i].player??loans[i]))loans.splice(i,1);
    loans.push(...p2LoanCommitments());
    for(const [key,edit] of liveSquadProjection?.edits??[]){
      const entry=p2KeyIndex.get(key);
      if(entry&&edit.loan)loans.push({...edit.loan,name:entry.name,transfermarktId:entry.tm,player:p2OpeningPlayer(entry)});
    }
  }
  return startingLoanRegistryCache=loans;
}
// Comparison only: don't rewrite valuationKey, statsIdentity, save keys or
// existing player's career attributes to normalize a display-name variant.
function transferNameKey(name){return valuationKey(String(name??"").replace(/[ıİ]/g,"i"));}
function transfermarktIdentity(player){
  const id=player?.transfermarktId??(String(player?.id??"").startsWith("tm-")?String(player.id).slice(3):null);
  return id==null||id===""?null:String(id);
}
function sameLoanPlayer(player,loan){
  if(!player?.name||!loan?.name)return false;
  // Fictional players can share ordinary names with other prospects or real
  // players. Their career identity, never a name match, determines ownership.
  if(player.fictional||loan.fictional)
    return Boolean(player.fictional&&loan.fictional&&player.fitnessIdentityKey&&player.fitnessIdentityKey===loan.fitnessIdentityKey);
  const a=transfermarktIdentity(player),b=transfermarktIdentity(loan);
  if(a&&b)return a===b;
  if(player.fitnessIdentityKey&&player.fitnessIdentityKey===loan.fitnessIdentityKey)return true;
  if(validContractDate(player.birthDate)&&validContractDate(loan.birthDate)&&player.birthDate!==loan.birthDate)return false;
  return transferNameKey(player.name)===transferNameKey(loan.name);
}
function marketRosterPlayerIndex(roster,player,buyback=null){
  if(!roster?.length||!player)return -1;
  if(buyback?.id){
    const i=roster.findIndex(p=>p.id===buyback.id);
    if(i>=0)return i;
  }
  const id=transfermarktIdentity(player);
  if(id&&!player.fictional){
    const exact=roster.flatMap((p,i)=>!p.fictional&&transfermarktIdentity(p)===id?[i]:[]);
    if(exact.length===1)return exact[0];
    if(exact.length>1)return -1;
  }
  const matches=roster.flatMap((p,i)=>sameLoanPlayer(p,player)?[i]:[]);
  return matches.length===1?matches[0]:-1;
}
// Index only identity candidates; sameLoanPlayer and the caller's club
// predicate still decide matches. Preserve array order (including ambiguous
// legacy name matches), and rebuild when returns are appended or restored.
function buildRealLoanIndex(rows){
  const byId=new Map(),byName=new Map(),byFitness=new Map(),byExpansionKey=new Map();
  const add=(map,key,index)=>{if(key!=null){const bucket=map.get(key);if(bucket)bucket.push(index);else map.set(key,[index]);}};
  rows.forEach((row,index)=>{
    if(row?.expansionLoanKey&&!byExpansionKey.has(row.expansionLoanKey))byExpansionKey.set(row.expansionLoanKey,row);
    if(!row?.name)return;
    add(byId,transfermarktIdentity(row),index);
    add(byName,transferNameKey(row.name),index);
    if(row.fitnessIdentityKey)add(byFitness,row.fitnessIdentityKey,index);
  });
  return {rows,length:rows.length,byId,byName,byFitness,byExpansionKey};
}
function indexedRealLoanMatch(index,player,predicate){
  if(!player?.name)return null;
  const candidates=new Set();
  for(const bucket of [index.byId.get(transfermarktIdentity(player)),index.byName.get(transferNameKey(player.name)),index.byFitness.get(player.fitnessIdentityKey)])
    if(bucket)for(const i of bucket)candidates.add(i);
  let first=Infinity;
  for(const i of candidates)if(i<first&&sameLoanPlayer(player,index.rows[i])&&predicate(index.rows[i]))first=i;
  return first===Infinity?null:index.rows[first];
}
let realLoanReturnIndexCache,startingLoanIndexCache,expansionLoanByKeyCache;
function realLoanReturnIndex(){
  const rows=seasonOpening.loanReturns??[];
  if(realLoanReturnIndexCache?.rows!==rows||realLoanReturnIndexCache.length!==rows.length)realLoanReturnIndexCache=buildRealLoanIndex(rows);
  return realLoanReturnIndexCache;
}
function realLoanReturnForExpansionKey(key){return realLoanReturnIndex().byExpansionKey.get(key)??null;}
function realLoanReturnForPlayer(player,club=player?.club){
  const id=player?.transfermarktId??(String(player?.id??"").startsWith("tm-")?String(player.id).slice(3):null);
  return indexedRealLoanMatch(realLoanReturnIndex(),player,r=>id&&r.transfermarktId||!club||[r.club,r.realLoanBorrower].some(c=>c&&moveClub(c)===moveClub(club)));
}
function startingRealLoanForPlayer(player,club){
  const rows=startingLoanRegistry();
  if(startingLoanIndexCache?.rows!==rows||startingLoanIndexCache.length!==rows.length)startingLoanIndexCache=buildRealLoanIndex(rows);
  return indexedRealLoanMatch(startingLoanIndexCache,player,l=>moveClub(l.borrower)===moveClub(club));
}
function expansionRealLoanForKey(key){
  const rows=expansionLoanCommitments();
  if(expansionLoanByKeyCache?.rows!==rows)expansionLoanByKeyCache={rows,byKey:new Map(rows.map(l=>[l.key,l]))};
  return expansionLoanByKeyCache.byKey.get(key);
}
function realWorldLoanInfo(player,club=player?.club??managedClub){
  if(!player||realLoanReturnForPlayer(player,club))return null;
  const expanded=typeof expansionPlayerRecord==="function"?expansionPlayerRecord(player):null;
  if(expanded&&expanded.club===worldCanonicalClub(club)&&expanded.expansion.loanRestricted){
   const reviewed=expansionRealLoanForKey(expanded.key);
   if(reviewed)return {name:player.name,borrower:club,parent:reviewed.parent,expiry:reviewed.expiry,estimatedExpiry:reviewed.estimatedExpiry};
   return {name:player.name,borrower:club,parent:expanded.expansion.loan?.owner??expanded.expansion.rightsClub,expiry:expanded.expansion.loan?.endExact??null,estimatedExpiry:false};
  }
  const known=startingRealLoanForPlayer(player,club);
  if(known)return known;
  if(liveSquadEdit(player)?.registrationChanged)return null;
  const reviewed=p2ReviewedLoanMatch(player);
  if(reviewed)return reviewed.activeLoan&&worldCanonicalClub(club)===worldCanonicalClub(reviewed.currentClub)?{name:reviewed.name,borrower:reviewed.currentClub,parent:reviewed.owner,expiry:reviewed.end??"2027-06-30",estimatedExpiry:!reviewed.end}:null;
  const cap=laLigaCapology({...player,club});
  return cap?.loanExpiry?{name:player.name,borrower:club,parent:null,expiry:cap.loanExpiry,estimatedExpiry:false}:null;
}
function realLoanClubChanged(club){return (seasonOpening.loanReturns??[]).some(r=>r.club===club||r.realLoanBorrower===club);}
function realLoanReturnLeague(player){
  const club=player.club;
  const league=worldClubLeagueName(club)??additionalMarketClubLeague(club);if(league)return league;
  if(worldBoundaryCandidates.includes(club)||worldReserveClub(club)&&seasonYear>2026)return "Primera Federación (untracked)";
  if(relegatedClubs.includes(club))return careerSecondTier;
  if(Object.hasOwn(careerRosters,club))return careerLeagueName;
  if(Object.hasOwn(leagueRosters,club))return premierLeagueName;
  return europeanClubs.get(club)?.league??(laLigaClubNames.has(club)?"La Liga":"Other clubs");
}
function syncRealLoanMarketRecords(){
  for(const returned of seasonOpening.loanReturns??[]){
    if(returned.realLoanBorrower&&shortlist.delete(marketKey({...returned,club:returned.realLoanBorrower})))shortlist.add(marketKey(returned));
    const stale=marketPlayers.filter(p=>sameLoanPlayer(p,returned)&&!p.realLoanReturned&&
      (moveClub(p.club)===moveClub(returned.realLoanBorrower??p.club)||Boolean(p.transfermarktId&&p.transfermarktId===returned.transfermarktId)));
    for(const p of stale){
      const index=marketPlayers.indexOf(p);if(index>=0)marketPlayers.splice(index,1);
      if(shortlist.has(marketKey(p))){shortlist.delete(marketKey(p));shortlist.add(marketKey(returned));}
    }
    if(p2TransferCandidate(returned)&&!marketPlayers.some(p=>p.realLoanReturned&&sameLoanPlayer(p,returned))){
      marketPlayers.push({...returned,league:realLoanReturnLeague(returned),marketId:returned.id??"loan-return-"+valuationKey(returned.name)});
    }
  }
  // Shortlist remapping is persisted atomically with the next career save.
}
// New-cohort opening loans end on their own reviewed dates. This is separate
// from settleStartingLoans(), which runs once in summer 2027 for all careers.
// The saved return record is the only marker, so a loan can settle just once.
function settleExpansionLoans(through){
  if(typeof expansionLoanCommitments!=="function")return false;
  const due=expansionLoanCommitments().filter(l=>l.expiry<=through&&!realLoanReturnForExpansionKey(l.key));
  if(!due.length)return false;
  const returns=seasonOpening.loanReturns??=[];
  for(const loan of due){
    const {borrower,parent}=loan,roster=marketExternalRoster(borrower,true)??[];
    const mine=p=>p.p2ExternalKey===loan.key,original=roster.find(mine)??p2ExternalPlayer(loan.row);
    const valueEur=careerValuationEur(original,borrower),day=new Date(loan.expiry+"T00:00:00Z");day.setUTCDate(day.getUTCDate()+1);
    const loanReturnDate=iso(day),returned={...original,p2ExternalMatchOnly:!loan.tracked,club:parent,originalClub:borrower,realLoanBorrower:borrower,realLoanReturned:true,
      expansionLoanKey:loan.key,...(loan.tracked?{}:{untrackedOwner:true}),contractLoanExpiry:loan.expiry,estimatedLoanExpiry:loan.estimatedExpiry,loanReturnDate,
      loanReturnWindow:loanReturnDate.slice(5,7)==="01"?(+loanReturnDate.slice(0,4)-1)+":january":(+loanReturnDate.slice(0,4)-1)+":summer",
      ...(valueEur?{valueEur}:{}),primaryPosition:primaryPosition(original,borrower)};
    delete returned.currentClubId;
    recordForcedReplacementDepartures(borrower,roster.filter(mine),"Loan expiry");
    for(let i=roster.length-1;i>=0;i--)if(mine(roster[i]))roster.splice(i,1);
    // An owner outside the modelled clubs never gets an invented squad.
    if(loan.tracked){
      const home=careerRosters[parent]??marketExternalRoster(parent,true);
      if(home&&!home.some(p=>sameLoanPlayer(p,returned)))home.push(returned);
      if(managedClub===parent&&!managedPlayers().some(p=>sameLoanPlayer(p,returned)))
        snapshot.players.push({...returned,id:"career-"+valuationKey(returned.name),currentClubId:managedClubId});
    }
    returns.push(returned);
  }
  reconcileSavedLineupForRosterChange();
  syncRealLoanMarketRecords();
  renderManagedDealSummaries();
  return true;
}
// Everything ending before today, or by 30 June once the season is over.
function expansionLoansThrough(){return atEnd?(seasonYear+1)+"-06-30":marketDatePlus(iso(simulationDate),-1);}
function openingLoanReturnDate(expiry){
  // Season-long June 30 loans end on summer-market opening day in the career.
  return expiry?.endsWith("-06-30")?expiry.slice(0,4)+"-07-01":expiry;
}
function migrateOpeningLoanDates(){
  let changed=false;
  for(const returned of seasonOpening.loanReturns??[]){
    if(returned.loanReturnDate?.endsWith("-06-30")){
      returned.contractLoanExpiry??=returned.loanReturnDate;
      returned.loanReturnDate=openingLoanReturnDate(returned.loanReturnDate);
      changed=true;
    }
  }
  return changed;
}
function settleStartingLoans(){
  if(!(seasonYear>2026||atEnd))return false;
  if(seasonOpening.realLoansSettled)return migrateOpeningLoanDates();
  const returns=seasonOpening.loanReturns??=[];
  for(const loan of startingLoanRegistry()){
    if(loan.expiry>"2027-08-14"||!loan.parent)continue;
    const old=returns.find(r=>sameLoanPlayer(r,loan));
    if(old){old.realLoanBorrower??=loan.borrower;old.contractLoanExpiry??=loan.expiry;old.loanReturnDate=openingLoanReturnDate(loan.expiry);old.realLoanReturned=true;old.originalClub??=loan.borrower;continue;}
    // Do not undo completed transfers in an older career that already used the former loan rules.
    if([...negotiatedSignings.values()].some(d=>sameLoanPlayer(d.player,loan)&&moveClub(d.player.club??loan.borrower)===moveClub(loan.borrower)))continue;
    if(transferMarketState.cpuMoves.some(m=>valuationKey(m.name)===valuationKey(loan.name)&&moveClub(m.from)===moveClub(loan.borrower)))continue;
    const borrower=loan.borrower,parent=loan.parent;
    const managedRecord=managedPlayers().find(p=>sameLoanPlayer(p,loan));
    if(managedRecord&&managedClub!==borrower&&managedClub!==parent)continue;
    const borrowRoster=careerRosters[borrower]??marketExternalRoster(borrower,true);
    const original=borrowRoster?.find(p=>sameLoanPlayer(p,loan))??(managedClub===borrower?managedRecord:null)??loan.player;
    if(!original||p2OpeningEnabled&&!Number.isInteger(p2InitialOverall(original)))continue;
    // Keep the opening valuation and identity across the ownership change.
    const valueEur=careerValuationEur(original,borrower);
    const returned={...original,id:loan.transfermarktId?"tm-"+loan.transfermarktId:original.id??"loan-"+valuationKey(original.name),
      ...(loan.transfermarktId?{transfermarktId:loan.transfermarktId}:{}),name:loan.name,club:parent,originalClub:borrower,
      realLoanBorrower:borrower,realLoanReturned:true,contractLoanExpiry:loan.expiry,loanReturnDate:openingLoanReturnDate(loan.expiry),...(valueEur?{valueEur}:{}),
      primaryPosition:primaryPosition(original,borrower)};
    delete returned.currentClubId;
    if(borrowRoster)recordForcedReplacementDepartures(borrower,borrowRoster.filter(p=>sameLoanPlayer(p,loan)),"Loan expiry");
    if(borrowRoster){for(let i=borrowRoster.length-1;i>=0;i--)if(sameLoanPlayer(borrowRoster[i],loan))borrowRoster.splice(i,1);}
    const parentRoster=careerRosters[parent]??marketExternalRoster(parent,true)??(transferMarketState.externalRosters[parent]??=[]);
    if(!parentRoster.some(p=>sameLoanPlayer(p,loan)))parentRoster.push(returned);
    returns.push(returned);
    if(managedClub===borrower&&managedRecord){
      const id="real-loan-parent:"+parent;
      if(!snapshot.clubs.some(c=>c.id===id))snapshot.clubs.push({id,name:parent});
      managedRecord.currentClubId=id;managedRecord.realLoanReturned=true;managedRecord.originalClub=borrower;
    }
    if(managedClub===parent&&!managedPlayers().some(p=>sameLoanPlayer(p,loan))){
      snapshot.players.push({...returned,id:"career-"+valuationKey(returned.name),currentClubId:managedClubId});
    }
  }
  seasonOpening.realLoansSettled=true;
  reconcileSavedLineupForRosterChange();
  syncRealLoanMarketRecords();
  if(scoutingReady){
    const items=[...marketLeague.options].map(o=>[o.value,o.textContent]);
    for(const p of marketPlayers.filter(p=>p.realLoanReturned))if(!items.some(([v])=>v===p.league))items.push([p.league,p.league]);
    populateLeagueMenu(items);renderMarketClubFilter();renderMarket();
  }
  renderManagedDealSummaries();
  return true;
}
