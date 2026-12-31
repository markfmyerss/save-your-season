'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {makeContext}=require(path.join(root,'verify-career-runtime.cjs')),policy=require(path.join(root,'market-expansion-policy.js'));
const draft=JSON.parse(read('data/market-candidates/expansion-a4c-candidate.json'));
const {inactiveCheckout,inactiveCatalogue,inactiveWorld}=require('./a5-rehearsal.cjs');
const inactive=inactiveCheckout();
const defaultCtx=makeContext('Arsenal',true,null,inactive,'2026-12-30T18:00:00Z'),q=defaultCtx.run;
assert.equal(q('p2DefaultOpeningVersion'),'p2e6-opening-v3-positional');
assert.equal(q('p2CatalogueProfiles[marketExpansionPolicy.candidateVersion].selectable'),false);
assert.equal(q('activeMarketExpansion'),null);
defaultCtx.c.testDraft=draft;
assert.throws(()=>q('makeP2ExpansionProfile(testDraft)'),/inactive or unapproved release/);
assert.equal(q("careerMarketLeagueCatalog.clubs().length"),0);
assert.equal(q("expansionBudget('Philadelphia Union','january')"),undefined);
assert.equal(q("expansionRouteAllowed({},'Philadelphia Union','Arsenal')"),true); // old profile not changed
// Reject an attempt to request or restore the candidate in the actual profile
// selection script, without loading any of the real rehearsal rows.
const context=(restored,query)=>({restoredSeason:restored,careerParams:new URLSearchParams(query),
  canStartCareer:true,worldCanonicalClub:c=>c,managedClub:'Arsenal',managedClubId:1,snapshot:{}});
const catCode=read('p2-opening-data.js')+'\n'+read('p2-external-data.js')+'\n'+read('market-expansion-policy.js')+'\n'+inactiveCatalogue();
assert.throws(()=>vm.runInNewContext(catCode,context(null,{opening:policy.candidateVersion})),/not released/);
assert.throws(()=>vm.runInNewContext(catCode,context({opening:{p2OpeningCatalogue:policy.candidateVersion}},{})),/original opening catalogue version/);
// Fictional clubs, players & confirmations only. A temporary VM-only checkout
// exercises actual release-profile routing; no real readiness flags are set.
const version='p2-market-expansion-test-only',date='2027-01-15';
const manifest={schema:'sys-expansion-release-v1',baseVersion:policy.baseVersion,version,selectable:true,releaseApproved:true,
 currency:draft.currency,additionalMarketClubs:{'liga-portugal':[],mls:[]},externalPatch:{clubs:{}},clubFinance:{},approvedMlsDeals:[]};
for(const [league,n] of [['liga-portugal',18],['mls',30]]){
 for(let i=0;i<n;i++){
  const club='Fictional '+league+' '+i,rows=[];
  manifest.additionalMarketClubs[league].push(club);
  manifest.clubFinance[club]={leagueId:league,displayCurrency:league==='mls'?'USD':'EUR',releaseApproved:true,cpuRecruit:league!=='mls',
   ...(league==='mls'?{openingWalletGbpMillions:null,wageCapGbp:null,wageRoomGbp:null}:{approvedBudgetGbpMillions:{january:4,summer:10},wageCapGbp:20000,wageRoomGbp:10000})};
  for(let j=0;j<(i===0?24:1);j++){
   const position=j<3?'GK':j<11?'DEF':j<18?'MID':'FWD',role={GK:'GK',DEF:'CB',MID:'CM',FWD:'ST'}[position];
   const key='test-'+league+'-'+i+'-'+j,loan=j===1;
   const row={key,club,name:'Fictional '+key,birth:'2004-05-01',position,tm:null,aliases:[],overall:70,valueEur:2000000,
    confidence:'synthetic',recruit:!loan,kind:'expansion',contractExpiry:null,contractSource:null,expansion:{
     leagueId:league,role,potential:81,releaseApproved:true,registrationVerified:true,priceProposalPending:false,weeklyGbpReference:4000,
     wageReferenceKind:'model-only-game-wage',currentRightsVerified:true,currentContractVerified:true,activeLoan:loan,
     loanRestricted:loan,rightsClub:club,offseasonAndPriorityRightsResolved:true,
     ...(loan?{loan:{owner:'Fictional Parent',borrower:club,endExact:null}}:{})}};
   rows.push(row);
  }
  manifest.externalPatch.clubs[club]=rows;
 }
}
const seller='Fictional mls 0',first=manifest.externalPatch.clubs[seller][0];
manifest.approvedMlsDeals.push({personKey:first.key,date,fromLeague:'mls',toLeague:'premier-league',sellerClub:seller,buyerClub:'Arsenal',kind:'sale',
 player:{identityVerified:true,confirmedOn:date,activeLoan:false,offseasonAndPriorityRightsResolved:true,rightsClub:seller,sellerRightsVerified:true,currentContractVerified:true},
 sellerCoverConfirmed:true,playerConsent:true,mlsLeagueApproval:true,receiverRegistrationAllowed:true,dealTermsVerified:true});
const base=vm.runInNewContext(read('p2-external-data.js')+'\np2ExternalData');
const approved=policy.prepareRelease(base,manifest);
assert.equal(approved.clubs.size,48);
const bad=structuredClone(manifest);bad.clubFinance[seller].cpuRecruit=true;assert.throws(()=>policy.prepareRelease(base,bad),/generic MLS wallet/);
const price=structuredClone(manifest);price.externalPatch.clubs[seller][0].expansion.priceProposalPending=true;assert.throws(()=>policy.prepareRelease(base,price),/unapproved or invalid registration/);
const badRights=structuredClone(manifest);badRights.externalPatch.clubs[seller][0].expansion.currentRightsVerified=false;assert.throws(()=>policy.prepareRelease(base,badRights),/unverified sale rights/);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sys-expansion-runtime-'));
try {
 for(const e of fs.readdirSync(inactive,{withFileTypes:true})){
  if(['.git','p2-opening-catalogue.js','league-world.js'].includes(e.name))continue;
  fs.symlinkSync(path.join(inactive,e.name),path.join(tmp,e.name));
 }
 fs.writeFileSync(path.join(tmp,'league-world.js'),inactiveWorld().replace('"por.1","market",false','"por.1","market",true').replace('"usa.1","market",false','"usa.1","market",true'));
 fs.writeFileSync(path.join(tmp,'p2-opening-catalogue.js'),inactiveCatalogue()
  .replace('const p2CatalogueProfiles=Object.freeze','const syntheticRelease='+JSON.stringify(manifest)+';\nconst p2CatalogueProfiles=Object.freeze')
  .replace('makeP2CatalogueProfile({version:marketExpansionPolicy.candidateVersion,selectable:false}),','makeP2CatalogueProfile({version:marketExpansionPolicy.candidateVersion,selectable:false}),\n makeP2ExpansionProfile(syntheticRelease),')
  .replace('const p2DefaultOpeningVersion=p2PositionReviewVersion','const p2DefaultOpeningVersion=syntheticRelease.version'));
 const {c,run}=makeContext('Arsenal',true,null,tmp,'2026-12-30T18:00:00Z');
 c.seller=seller;c.euroClub='Fictional liga-portugal 0';c.playerKey=first.key;
 run("simulationDate.setTime(Date.parse('2027-01-15T12:00:00Z'));");
 assert.equal(run('p2OpeningVersion'),version);
 assert.equal(run('careerMarketLeagueCatalog.clubs().length'),48);
 assert.equal(run('worldActiveLeagues.length'),7);
 assert.equal(run("worldLeagueDefinition('mls')"),null);
 assert.equal(run('p2ExternalRoster(seller).length'),24);
 assert.equal(run('clubRecruitBudget(seller)'),0);
 assert.equal(run('expansionWageScreen(seller).wageCap'),0);
 assert.equal(run('clubRecruitBudget(euroClub)'),4);
 assert.equal(run('expansionWageScreen(euroClub).wageRoom'),10000);
 assert.equal(run('p2OutgoingClubs().includes(seller)'),false);
 assert.equal(run('p2OutgoingClubs().includes(euroClub)'),true);
 run('const testPlayer=marketPlayers.find(p=>p.p2ExternalKey===playerKey);const testLoan=p2ExternalRoster(seller)[1];');
 assert.equal(run('p2TransferCandidate(testPlayer)'),true);
 assert.equal(run('p2TransferCandidate(testLoan)'),false);
 assert.equal(run('realWorldLoanInfo(testLoan,seller).expiry'),null);
 assert.equal(run('expansionRouteAllowed(testPlayer,seller,managedClub,"sale")'),true);
 assert.equal(run('expansionRouteAllowed(testPlayer,seller,euroClub,"sale")'),false);
 assert.equal(run('expansionRouteAllowed(testPlayer,seller,managedClub,"loan")'),false);
 assert.equal(run('expansionRouteAllowed(managedPlayers()[0],managedClub,seller,"sale")'),false);
 assert.equal(run('expansionLifecycleAllowed(seller)'),false);
 assert.equal(run('expansionLifecycleAllowed(euroClub)'),true);
 assert.equal(run('sourcePlayerContractEnd(testPlayer)'),null);
 assert.equal(run('sourcePlayerWeeklyWage(testPlayer).pounds'),4000);
 assert.equal(run('p2InitialOverall(testPlayer)'),70);
 assert.equal(run('developmentDisplay(openingPotentialAbility(testPlayer,seller,playerImpact(testPlayer,seller),22,developmentIdentity(testPlayer,seller)),testPlayer.position)'),81);
 assert(run('marketValueText(testPlayer)').includes('$'));
 assert.equal(run("expansionLocalUsd(testPlayer,1000000)"),1000000/draft.currency.gbpPerUsd);
 // Historical fee receipts do not magically create a generic MLS wallet.
 run("transferMarketState.cpuMoves.push({key:'fictional',name:'Fictional',from:seller,to:managedClub,fee:15,windowKey:marketWindowKey()});");
 assert.equal(run('remainingRecruitBudget(seller)'),0);
 run("simulationDate.setTime(Date.parse('2027-01-16T12:00:00Z'));");
 assert.equal(run('expansionRouteAllowed(testPlayer,seller,managedClub,"sale")'),false);
 // A prior saved version still selects the prior profile, even in a test
 // checkout with a separately registered synthetic expansion.
 const restored={opening:{p2OpeningCatalogue:policy.baseVersion}};
 assert.equal(vm.runInNewContext(catCode+'\np2OpeningVersion',context(restored,{})),policy.baseVersion);
} finally{fs.rmSync(tmp,{recursive:true,force:true});}
console.log('PASS A4C runtime: rejected candidate selection/restore; isolated fictional 48-club profile in actual runtime, seven world leagues, exact MLS outbound date gate, incoming and loan holds, GBP budget and USD display, reviewed development and no generic MLS wallet.');
