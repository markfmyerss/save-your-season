/** Execute actual classic scripts in order under Node's VM. DOM and storage
 * are stubs, not claims of browser/IndexedDB validation. No network. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const dir=process.argv[2]||'p2-runtime';
const clone=x=>JSON.parse(JSON.stringify(x));
class StubNode{
 constructor(){this.children=[];this.options=[];this.dataset={};this.style={setProperty(){},removeProperty(){}};this.classList={add(){},remove(){},toggle(){},contains(){return false}};this.value='';this.hidden=false;this.textContent='';this.attributes={};}
 get firstChild(){return this.children[0]??new StubNode()}get lastElementChild(){return this.children.at(-1)??new StubNode()}get parentElement(){return this.parentNode??this;}get selectedOptions(){return [{value:this.value,textContent:this.value}]}
 querySelector(){return new StubNode()}querySelectorAll(){return []}closest(){return this}matches(){return false}addEventListener(){}removeEventListener(){}append(...n){this.children.push(...n)}prepend(...n){this.children.unshift(...n)}replaceChildren(...n){this.children=n}appendChild(n){this.append(n);return n}insertBefore(n){this.append(n)}insertCell(){const n=new StubNode();this.append(n);return n}insertRow(){return this.insertCell()}setAttribute(k,v){this.attributes[k]=v}removeAttribute(k){delete this.attributes[k]}getAttribute(k){return this.attributes[k]??null}hasAttribute(k){return k in this.attributes}focus(){}remove(){}after(){}before(){}replaceWith(){}click(){}scrollIntoView(){}getBoundingClientRect(){return {width:100,height:100,top:0,left:0,right:100,bottom:100}}}
function makeContext(club,optin=true,restored=null,sourceDir=dir){
 const html=fs.readFileSync(path.join(sourceDir,'career.html'),'utf8');
 const scripts=JSON.parse(html.match(/const careerRuntimeScripts=(\[[^\n]*?\]);/)[1]);
 const staticScripts=[...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map(x=>x[1]).filter(s=>!s.startsWith('career-bootstrap'));
 const inline=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(s=>s.includes('const snapshot ='));

 const nodes=new Map(),node=selector=>{if(!nodes.has(selector))nodes.set(selector,new StubNode());return nodes.get(selector);};
 const storage={getItem(){return null},setItem(){},removeItem(){}};
 const id='12345678-1234-1234-1234-123456789abc';
 const c=vm.createContext({console,URLSearchParams,URL,structuredClone,TextEncoder,TextDecoder,Intl,Date,Math,performance,crypto:require('crypto').webcrypto,
 location:{search:'?save='+id+(restored?'':'&club='+encodeURIComponent(club))+(optin?'&opening=p2e1':''),hash:'#calendar',href:'http://localhost/career.html'},
 document:{querySelector:node,querySelectorAll:()=>[],getElementById:node,createElement:()=>new StubNode(),createTextNode:t=>t,createDocumentFragment:()=>new StubNode(),addEventListener(){},head:new StubNode(),body:new StubNode(),documentElement:new StubNode()},
 localStorage:storage,sessionStorage:storage,history:{replaceState(){}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>0,cancelAnimationFrame(){},addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false,addEventListener(){}}),navigator:{},MutationObserver:class{observe(){}disconnect(){}},ResizeObserver:class{observe(){}disconnect(){}},careerInitialRecord:restored?{raw:JSON.stringify(restored),decodedSave:restored,revision:'test',shortlist:[]}:null});
 c.window=c;c.globalThis=c;c.self=c;
 const run=(s,f='eval')=>vm.runInContext(s,c,{filename:f,timeout:30000});run(inline,'inline.html');
 const runFile=s=>{const f=s.split('?')[0];try{run(fs.readFileSync(path.join(sourceDir,f),'utf8'),f);}catch(e){throw Error('While loading '+f+': '+e.stack)}};
 for(const s of staticScripts)runFile(s);
 for(const s of scripts)runFile(s);
 return {c,run};
}
(async()=>{
 const runResult=[];
 const choices=['Manchester United','Real Madrid','FC Bayern Munich','Inter Milan','Paris Saint-Germain','Wrexham','Real Valladolid'];
 const {run}=makeContext(choices[0]);
 const x=run('({enabled:p2OpeningEnabled,version:seasonOpening.p2OpeningCatalogue,players:managedPlayers().length,market:marketPlayers.filter(p=>p.p2OpeningKey).length,clubs:p2ClubIndex.size})');
 assert.equal(x.enabled,true);assert.equal(x.version,'p2e1-opening-v1');assert.equal(x.players,careerCount(run,choices[0]));assert.equal(x.market,4070);assert.equal(x.clubs,142);
 run('initializeManagedSquad()');
 const check=run(`(()=>{
  let total=0,formations=0,ratingMismatches=[],min=Infinity,gkMin=Infinity;
  for(const [club,entries] of p2ClubIndex){
   const roster=marketCpuRoster(club);total+=roster.length;min=Math.min(min,roster.length);gkMin=Math.min(gkMin,roster.filter(p=>p.position==="GK").length);
   if(roster.length!==entries.length)throw Error("Roster mismatch "+club);
   const plan=cpuMatchPlan(club,simulationSquad(club));if(plan.lineup.length!==11||plan.lineup.some(p=>!p)||plan.lineup[plan.roles.indexOf("GK")].position!=="GK")throw Error("Incomplete lineup "+club);
   formations++;
   for(const p of roster){const expected=p2InitialOverall(p),actual=developmentDisplay(playerImpact(p,club),p.position);if(expected!==actual)ratingMismatches.push([p.name,expected,actual]);}
  }
  const cache=new Map(),marketMismatch=marketPlayers.filter(p=>marketRatingFacts(p,p.club,cache).overall!==p.p2OpeningOverall).map(p=>p.name);
  return {total,formations,min,gkMin,ratingMismatches,marketMismatch,deniedLeaks:marketPlayers.filter(p=>p2KeyIndex.get(p.p2OpeningKey)?.denied).map(p=>p.name),managedDenied:managedPlayers().filter(p=>p2KeyIndex.get(p.p2OpeningKey)?.denied).map(p=>p.name)};
 })()`);console.log('ALL PRIMARY / CPU / MARKET',JSON.stringify(check));assert.equal(check.total,4070);assert.equal(check.formations,142);assert(check.min>=11&&check.gkMin>=2);assert.equal(check.ratingMismatches.length,0);assert.equal(check.marketMismatch.length,0);assert.equal(check.deniedLeaks.length,0);assert.equal(check.managedDenied.length,0);runResult.push(check);
 const anchors=run(`["Bukayo Saka","Federico Valverde","Elliot Anderson","Luca Gunter"].map(n=>{const p=marketPlayers.find(p=>p.name===n);return [p.name,p.club,marketRatingFacts(p,p.club,new Map()).overall]})`);console.log('ANCHORS',JSON.stringify(anchors));assert.deepEqual(clone(anchors.map(a=>a[2])),[89,89,87,66]);
 const before=run(`({
  reviewed:startingLoanRegistry().filter(r=>r.p2ReviewedPersonId).map(r=>[r.name,r.borrower,r.parent,r.estimatedExpiry]),
  excluded:marketPlayers.filter(p=>["Bradley Burrowes","Shim Mheuka","Shumaira Mheuka","Cathal McCarthy","Arnau Solà","Omar Richards"].includes(p.name)).length,
  noAlternate:p2FilterExternalRoster("Unmodelled club",[{name:"Dan Armer",birthDate:null,position:"DEF"},{name:"Daniel Armer",position:"DEF"},{name:"Bukayo Saka",position:"FWD"},{name:"Hugo López",birthDate:"1990-01-01"}]).map(p=>p.name),
  externalGate:p2TransferCandidate({name:"Example",position:"GK"}),
  rawExternalOffer:marketTransferAvailability({name:"Example",position:"GK",club:"Unknown"}).reason,
  borrower:p2FilterExternalRoster("Celtic",[{name:"Shim Mheuka",birthDate:"2007-10-20",position:"FWD"}])[0].name
 })`);console.log('LOAN / ALTERNATE GATES',JSON.stringify(before));assert.equal(before.reviewed.length,3);assert.equal(before.excluded,0);assert.deepEqual(clone(before.noAlternate),["Hugo López"]);assert.equal(before.externalGate,false);assert(before.rawExternalOffer.includes('audit'));assert.equal(before.borrower,'Shumaira Mheuka');
 // Verify actual market initialization cannot add the four raw overseas archives.
 await run('loadScoutingData()');const marketAfter=run('({all:marketPlayers.length,canonical:marketPlayers.filter(p=>p.p2OpeningKey).length,duplicates:new Set(marketPlayers.map(p=>p.marketId)).size})');console.log('MARKET AFTER LOAD',JSON.stringify(marketAfter));assert.equal(marketAfter.all,4070);assert.equal(marketAfter.duplicates,4070);
 for(const club of choices.slice(1)){
  const t=makeContext(club);
  t.run('initializeManagedSquad()');const result=t.run('({club:managedClub,league:careerLeagueId,count:managedPlayers().length,expected:p2PrimaryRoster(managedClub).length,valid:managedPlayers().every(p=>p.verifiedSenior),rating:managedPlayers().every(p=>developmentDisplay(playerImpact(p,managedClub),p.position)===p2InitialOverall(p)),lineup:recommendedTeamSheet().order.filter(Boolean).length})');
  console.log('MANAGED',JSON.stringify(result));assert.equal(result.club,club);assert.equal(result.count,result.expected);assert(result.valid&&result.rating&&result.lineup>=11);runResult.push(result);
 }
 // Non-opt-in path: actual original published roster and market, no P2 metadata.
 const legacy=makeContext(choices[0],false);const l=legacy.run('({enabled:p2OpeningEnabled,marker:seasonOpening.p2OpeningCatalogue,players:managedPlayers().length,canonical:marketPlayers.filter(p=>p.p2OpeningKey).length,raw:leagueRosters[managedClub].length,identity:p2PrimaryLeagueRosters(careerRosters)===careerRosters,externalIdentity:(()=>{const a=[];return p2FilterExternalRoster("Celtic",a)===a})()})');console.log('LEGACY',JSON.stringify(l));assert(!l.enabled&&!l.marker&&l.canonical===0&&l.identity&&l.externalIdentity);const baseline=makeContext(choices[0],false,null,'p2-source');
 const comparable='JSON.stringify({players:managedPlayers(),rosters:careerRosters,market:marketPlayers})';
 assert.equal(legacy.run(comparable),baseline.run(comparable));
 console.log('LEGACY BASELINE EXACT MATCH');
 // Real loan settlement for the three corroborated active loans, in isolation from legacy loans.
 const loanTest=makeContext(choices[0]);loanTest.run('initializeManagedSquad();startingLoanRegistryCache=startingLoanRegistry().filter(l=>l.p2ReviewedPersonId);atEnd=true');
 const settled=loanTest.run(`(()=>{const first=settleStartingLoans();const results=seasonOpening.loanReturns.map(p=>({name:p.name,club:p.club,count:careerRosters[p.club].filter(x=>sameLoanPlayer(x,p)).length,market:marketPlayers.filter(x=>sameLoanPlayer(x,p)).length,overall:p2InitialOverall(p),eligible:p2TransferCandidate(p),returnDate:p.loanReturnDate}));return {first,results,again:settleStartingLoans(),number:seasonOpening.loanReturns.length}})()`);
 console.log('REVIEWED LOAN RETURNS',JSON.stringify(settled));
 assert(settled.first&&!settled.again);assert.equal(settled.number,3);assert(settled.results.every(r=>r.count===1&&r.market===1&&r.eligible&&Number.isInteger(r.overall)&&r.returnDate==='2027-07-01'));
 // Capture actual save serialization at the storage boundary without touching IndexedDB.
 const saveTest=makeContext(choices[0]);
 saveTest.run('initializeManagedSquad();initializeBudgets();commitCareerRecord=async(id,revision,raw,list,meta)=>{globalThis.savedRaw=raw;return {revision:"vm-test",raw}}');
 const saved=await saveTest.run('storeSeason()');console.log('SAVE CAPTURE',saved,saveTest.run('typeof savedRaw'));
 if(saved){
  const decoded=saveTest.run('parseSeasonSave(savedRaw)');
  const resumed=makeContext(choices[0],false,clone(decoded));
  resumed.run('restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange()');
  const savedGate=resumed.run('({enabled:p2OpeningEnabled,marker:seasonOpening.p2OpeningCatalogue,count:managedPlayers().length})');
  console.log('RESTORED P2',JSON.stringify(savedGate));assert(savedGate.enabled&&savedGate.marker==='p2e1-opening-v1'&&savedGate.count===careerCount(run,choices[0]));
 }else throw Error('Save capture failed');
 const legacySave=makeContext(choices[0],false);
 legacySave.run('initializeManagedSquad();initializeBudgets();commitCareerRecord=async(id,revision,raw,list,meta)=>{globalThis.savedRaw=raw;return {revision:"vm-test",raw}}');
 assert(await legacySave.run('storeSeason()'));
 const legacyDecoded=legacySave.run('parseSeasonSave(savedRaw)');
 const legacyReload=makeContext(choices[0],true,clone(legacyDecoded));
 legacyReload.run('restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange()');
 assert.equal(legacyReload.run('p2OpeningEnabled'),false);
 assert.equal(legacyReload.run('JSON.stringify(managedPlayers())'),legacySave.run('JSON.stringify(managedPlayers())'));
 console.log('LEGACY SAVE RESTORE DOES NOT OPT IN');
 console.log("P2E1 runtime VM checks passed");
})().catch(e=>{console.error(e);process.exitCode=1});
function careerCount(run,club){return run('p2PrimaryRoster('+JSON.stringify(club)+').length')}
