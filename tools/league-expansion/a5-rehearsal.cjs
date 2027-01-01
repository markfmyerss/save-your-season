'use strict';
// Shared A5 test harness: the real inactive candidate with approvals that exist
// only in memory and in a temporary checkout copy. Never writes to the repo.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const policy=require(path.join(root,'market-expansion-policy.js'));
const draft=JSON.parse(read('data/market-candidates/expansion-a5-mls-candidate.json'));
assert.equal(draft.releaseApproved,false);assert.equal(draft.selectable,false);
const base=vm.runInNewContext(read('p2-external-data.js')+'\np2ExternalData');
function rehearsal(standard,sourceDraft=draft){
 assert.equal(sourceDraft.releaseApproved,false);assert.equal(sourceDraft.selectable,false);
 const m=structuredClone(sourceDraft);
 Object.assign(m,{schema:'sys-expansion-release-v1',version:'p2-market-expansion-test-only',releaseApproved:true,selectable:true,approvedMlsDeals:[],transferPathways:standard==='labeled-estimate'});
 if(standard)m.admissionStandard=standard;
 for(const f of Object.values(m.clubFinance)){
  f.releaseApproved=true;
  if(f.leagueId==='mls')continue;
  f.cpuRecruit=true;f.wageCapGbp=f.unapprovedWageCapReferenceGbp;f.wageRoomGbp=f.unapprovedWageRoomReferenceGbp;
  f.approvedBudgetGbpMillions={january:f.unapprovedBudgetReference.januaryGbpMillions,summer:f.unapprovedBudgetReference.summerGbpMillions};
 }
 // Owner's release budgets replace the draft references for the listed clubs.
 for(const [club,[january,summer]] of Object.entries(JSON.parse(read('tools/league-expansion/a5-release-budget-decision.json')).budgetsGbpMillions)){
  const f=m.clubFinance[club];assert(f&&f.leagueId!=='mls','Unknown budget club '+club);
  f.approvedBudgetGbpMillions={january,summer};
 }
 for(const row of Object.values(m.externalPatch.clubs).flat()){
  Object.assign(row.expansion,{releaseApproved:true,registrationVerified:!row.expansion.clubAnnouncement,priceProposalPending:false});
  row.recruit=policy.saleReady(row,standard);
 }
 return m;
}
// Test-only inactive variant of current runtime, preserving historical guards.
function inactiveWorld(){return read('league-world.js').replace(/"(por.1|ned.1|usa.1)","market",true/g,'"$1","market",false');}
function inactiveCatalogue(){return read('p2-opening-catalogue.js').replace(/^ .*typeof expansionRelease.*makeP2ExpansionProfile.*$/m,'').replace(/^const p2DefaultOpeningVersion=.*$/m,'const p2DefaultOpeningVersion=p2PositionReviewVersion; // Unchanged until an audited release.');}
// The A4A audit's figures were made before the 1 January 2027 player-data refresh.
// Real minutes move a few potentials by a point each week, so its replay reads the
// player data from that date (the C1 release). Every other test reads today's.
const auditPlayerData=['simulation-values.js','cpu-selection-data.js'],auditCommit='4225d1d0ea385676d06c214c0a97e1dd2b101de8';
function currentCheckout(){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sys-a4-'));
 process.on('exit',()=>fs.rmSync(tmp,{recursive:true,force:true}));
 for(const name of fs.readdirSync(root))if(name!=='.git')fs.symlinkSync(path.join(root,name),path.join(tmp,name));
 return tmp;
}
function auditCheckout({active=false}={}){
 const tmp=active?currentCheckout():inactiveCheckout();
 for(const name of auditPlayerData){
  const past=require('node:child_process').execFileSync('git',['show',auditCommit+':'+name],{cwd:root,maxBuffer:30*1024*1024});
  fs.rmSync(path.join(tmp,name));fs.writeFileSync(path.join(tmp,name),past);
 }
 return tmp;
}
function inactiveCheckout(){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sys-a5-'));
 process.on('exit',()=>fs.rmSync(tmp,{recursive:true,force:true}));
 for(const e of fs.readdirSync(root,{withFileTypes:true}))
  if(!['.git','p2-opening-catalogue.js','league-world.js','career.html','expansion-release.js','boundary-squads.js','pinned-squad-additions.js'].includes(e.name))fs.symlinkSync(path.join(root,e.name),path.join(tmp,e.name));
 fs.writeFileSync(path.join(tmp,'league-world.js'),inactiveWorld());
 fs.writeFileSync(path.join(tmp,'p2-opening-catalogue.js'),inactiveCatalogue());
 fs.writeFileSync(path.join(tmp,'career.html'),read('career.html').replace(/"expansion-release.js[^"]*", /,'').replace(/"boundary-squads.js[^"]*", /,'').replace(/"pinned-squad-additions.js[^"]*", /,''));
 return tmp;
}
function checkout(manifest,ledger=null){
 const tmp=inactiveCheckout();
 const swap=(s,a,b)=>{assert(s.includes(a),'Harness anchor missing: '+a);return s.replace(a,()=>b);};
 let world=inactiveWorld();for(const code of ['por.1','ned.1','usa.1'])world=swap(world,`"${code}","market",false`,`"${code}","market",true`);
 fs.writeFileSync(path.join(tmp,'league-world.js'),world);
 let cat=swap(inactiveCatalogue(),'const p2CatalogueProfiles=Object.freeze','const syntheticRelease='+JSON.stringify(manifest)+';\nconst syntheticLedger='+JSON.stringify(ledger)+';\nconst p2CatalogueProfiles=Object.freeze');
 const candidate='makeP2CatalogueProfile({version:marketExpansionPolicy.candidateVersion,selectable:false}),';
 cat=swap(cat,candidate,candidate+'\n makeP2ExpansionProfile(syntheticRelease,syntheticLedger),');
 cat=swap(cat,'const p2DefaultOpeningVersion=p2PositionReviewVersion','const p2DefaultOpeningVersion=syntheticRelease.version');
 fs.writeFileSync(path.join(tmp,'p2-opening-catalogue.js'),cat);
 return tmp;
}
module.exports={root,read,policy,draft,base,rehearsal,checkout,inactiveWorld,inactiveCatalogue,inactiveCheckout,auditCheckout};
