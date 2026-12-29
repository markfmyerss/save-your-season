/** Execute actual classic scripts in order under Node's VM. DOM and storage
 * are stubs, not claims of browser/IndexedDB validation. No network. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const dir=__dirname;
const clone=x=>JSON.parse(JSON.stringify(x));
class StubNode{
 constructor(){this.children=[];this.options=[];this.elements={namedItem:k=>new StubNode()};this.dataset={};this.style={setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]},getPropertyValue(k){return this[k]??String()}};this.classList={add(){},remove(){},toggle(){},contains(){return false}};this.value='';this.hidden=false;this.textContent='';this.attributes={};}
 get firstChild(){return this.children[0]??new StubNode()}get lastElementChild(){return this.children.at(-1)??new StubNode()}get parentElement(){return this.parentNode??this;}get selectedOptions(){return [{value:this.value,textContent:this.value}]}
 querySelector(){return new StubNode()}querySelectorAll(){return []}closest(){return this}matches(){return false}addEventListener(k,f){(this.listeners??={})[k]??=[];this.listeners[k].push(f)}removeEventListener(){}append(...n){this.children.push(...n)}prepend(...n){this.children.unshift(...n)}replaceChildren(...n){this.children=n}appendChild(n){this.append(n);return n}insertBefore(n){this.append(n)}insertCell(){const n=new StubNode();this.append(n);return n}insertRow(){return this.insertCell()}setAttribute(k,v){this.attributes[k]=v}removeAttribute(k){delete this.attributes[k]}getAttribute(k){return this.attributes[k]??null}hasAttribute(k){return k in this.attributes}focus(){}remove(){}after(){}before(){}replaceWith(){}click(){}scrollIntoView(){}getBoundingClientRect(){return {width:100,height:100,top:0,left:0,right:100,bottom:100}}}
function makeContext(club,optin=true,restored=null,sourceDir=dir){
 const html=fs.readFileSync(path.join(sourceDir,'career.html'),'utf8');
 const scripts=JSON.parse(html.match(/const careerRuntimeScripts=(\[[^\n]*?\]);/)[1]);
 const staticScripts=[...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map(x=>x[1]).filter(s=>!s.startsWith('career-bootstrap'));
 const inline=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(s=>s.includes('const snapshot ='));

 const nodes=new Map(),node=selector=>{if(!nodes.has(selector))nodes.set(selector,new StubNode());return nodes.get(selector);};
 const storage={getItem(){return null},setItem(){},removeItem(){}};
 const id='12345678-1234-1234-1234-123456789abc';
 const c=vm.createContext({console,URLSearchParams,URL,structuredClone,TextEncoder,TextDecoder,Intl,Date,Math,performance,crypto:require('crypto').webcrypto,
 location:{search:'?save='+id+(restored?'':'&club='+encodeURIComponent(club))+(!restored?'&setup=1&budget=realistic&fitness=balanced&availability=balanced&management=advisory&transfers=manual&offerPause=0&scope=next&speed=fast':''),hash:'#calendar',href:'http://localhost/career.html'},
 document:{querySelector:node,querySelectorAll:()=>[],getElementById:node,createElement:()=>new StubNode(),createTextNode:t=>t,createDocumentFragment:()=>new StubNode(),addEventListener(){},head:new StubNode(),body:new StubNode(),documentElement:new StubNode()},
 localStorage:storage,sessionStorage:storage,history:{replaceState(){}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>0,cancelAnimationFrame(){},addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false,addEventListener(){}}),navigator:{},MutationObserver:class{observe(){}disconnect(){}},ResizeObserver:class{observe(){}disconnect(){}},careerInitialRecord:restored?{raw:JSON.stringify(restored),decodedSave:restored,revision:'test',shortlist:[]}:null});
 c.window=c;c.globalThis=c;c.self=c;
 const run=(s,f='eval')=>vm.runInContext(s,c,{filename:f,timeout:30000});run(inline,'inline.html');
 const runFile=s=>{const f=s.split('?')[0];try{run(fs.readFileSync(path.join(sourceDir,f),'utf8'),f);}catch(e){throw Error('While loading '+f+': '+e.stack)}};
 for(const s of staticScripts)runFile(s);
 for(const s of scripts)runFile(s);
 return {c,run};
}

function make(club="Arsenal",restored=null,seed=12345){
 const {c,run}=makeContext(club,null,restored,dir);
 c.confirm=()=>true;c.location.reload=()=>{c.reloaded=true};c.Math=Object.create(Math);
 c.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 run('commitCareerRecord=async(id,revision,raw,list,meta)=>{globalThis.savedRaw=raw;globalThis.savedMeta=meta;globalThis.savedShortlist=list;globalThis.commitCount=(globalThis.commitCount??0)+1;return {revision:"vm-"+globalThis.commitCount,raw}}');
 return {c,run};
}
async function main(){
 const t=make('Arsenal',null,12345),r=t.run;
 r('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));');
 const roster=r('managedPlayers().length');assert(roster>11);
 console.log('BOOT',roster,r('iso(simulationDate)'));
 const presets=r('normalizeTacticalPresets([{name:"A",formation:"4-3-3",order:[null,"x"],tactics:{press:"High press"}},{name:"a",formation:"4-3-3",order:[]},{name:"B",formation:"bad",order:[]}])');
 assert.equal(presets.length,1);assert.equal(presets[0].tactics.press,"High press");
 r('tacticalPresets=[{name:"First XI",formation:savedTeamSheet.formation,order:reconciledOrder(savedTeamSheet.order,savedTeamSheet.formation,availableTeam()),tactics:normalizeTactics(null)}]');
 assert(await r('storeSeason()'));
 const save=clone(r('parseSeasonSave(savedRaw)'));
 assert.equal(save.tacticalPresets[0].name,'First XI');
 const re=make('Arsenal',save,12345);re.run('restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()');
 assert.equal(re.run('tacticalPresets[0].name'),'First XI');
 console.log('PRESET SAVE AND RELOAD');
 await r('loadScoutingData()');
 let search=clone(r('p3SearchEntries("Haaland")'));assert(search.some(p=>p.name.includes("Haaland")));
 t.c.k=search[0].key;const facts=clone(r('p3CompareMetrics(p3CompareEntry(k))'));assert.equal(facts.length,9);assert(+facts[4]>=85);console.log('MARKET COMPARE',facts);
 const own=clone(r('p3CompareMetrics(p3CompareEntry("own:"+managedPlayers()[0].id))'));assert.equal(own[0],"Arsenal");assert(+own[4]>50);console.log('OWN COMPARE',own);
 const plan=clone(r('p3PlannerRows("4-3-3",managedPlayers()).map(x=>({role:x.role,id:x.starter?.id,covers:x.covers.map(p=>p.id),rating:x.rating,priority:x.priority}))'));
 assert.equal(plan.length,11);assert.equal(new Set(plan.map(x=>x.id)).size,11);const starters=new Set(plan.map(x=>x.id));assert(plan.every(x=>x.covers.every(id=>!starters.has(id))));assert.equal(plan.filter(x=>x.role==="GK").length,1);
 console.log('PLANNER',plan.map(x=>[x.role,x.rating,x.covers.length,x.priority]));
 // Test actual preset save/apply listeners in stub UI; commit transaction mock.
 r('p3El("p3-preset-name").value="Second setup";');
 await r('p3El("p3-preset-save").listeners.click[0]()');
 assert.equal(r('tacticalPresets.length'),2);
 r('p3El("p3-preset-choice").value="Second setup"');
 await r('p3El("p3-preset-apply").listeners.click[0]()');
 assert(r('p3El("p3-preset-status").textContent.includes("applied")'));
 const original=JSON.stringify(r('savedTeamSheet'));r('renderPlayerComparison();renderSquadPlanner()');assert.equal(JSON.stringify(r('savedTeamSheet')),original);
 // CPU rating records now populated for both sides, without sim changes.
 r('globalThis.testMatch=createLeagueMatch("Manchester City","Liverpool");while(testMatch.minute<matchLength(testMatch))advanceFixtureMatch(testMatch);globalThis.testReport=matchAnalysis(testMatch)');
 assert.equal(r('testReport.ratings.length'),2); assert(r('testReport.ratings.every(r=>r.some(p=>Number.isFinite(p[1])))'));
 console.log('CPU RATING COVERAGE',r('testReport.ratings.map(x=>x.length)'));
 r('renderCareerRecords();renderFootballNews(true)');
 const initial=clone(r('p4RecordFrame()'));assert(initial.seasons.length===1);assert(initial.biggest);
 const news=clone(r('p4NewsFrame(seasonYear)'));assert(news.length>0&&news.every(x=>x.date<=r('iso(simulationDate)')));console.log('NEWS',news.length);
 const full=clone(r(`(()=>{const clubs=Array.from({length:20},(_,i)=>i===0?managedClub:"Test "+i),roles=formations["4-3-3"].lines.flat(),matches=[];
 for(const club of clubs)for(let m=0;m<6;m++){const lineup=roles.map((role,i)=>({name:club+" "+i,id:club+"-"+i}));matches.push({lineups:[[club,lineup]],teamSheets:{[club]:{formation:"4-3-3",subs:[]}},analysis:{clubs:[club],ratings:[lineup.map(p=>[p.name,7.5,90])]},events:[]});}
 return p4AwardSelection(p4ReportStats(matches,()=>({birthDate:"2007-01-01"})),2026,new Map(clubs.map(c=>[c,6])))})()`));
 assert(full.leagueCoverage);assert.equal(full.xi.flatMap(g=>g.players).length,11);assert(full.young);
 const award=clone(r('p4AwardSelection(p4ReportStats(p4Reports(seasonYear),p4Metadata(seasonYear)),seasonYear)'));assert(!award.leagueCoverage);
 // Real user's historical demo backup retained from preceding work, read-only.
 if(process.argv[2]){const wrap=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));t.c.importRaw=JSON.stringify(wrap.save);
 const decoded=clone(r('parseSeasonSave(importRaw)'));
 const h=make('Arsenal',decoded,12345);h.run('restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()');
 assert.equal(h.run('tacticalPresets.length'),0);
 const hist=clone(h.run('p4RecordFrame()'));assert.equal(hist.seasons.length,10);assert(hist.totals.length>20);assert(hist.longest>0);assert(hist.trophies.length>0);
 console.log('HISTORICAL RECORDS',hist.totals.length,hist.seasons.length,hist.longest,hist.trophies.length);
 const past=clone(h.run('p4AwardSelection(p4ReportStats(p4Reports(2034),p4Metadata(2034)),2034)'));assert(past.club);assert(!past.leagueCoverage);console.log('LEGACY AWARDS',past.club.name,past.eligible,past.leagueCoverage);
 const historyNews=clone(h.run('p4NewsFrame(2034)'));assert(historyNews.some(n=>n.kind==="Honours"));console.log('HISTORICAL NEWS',historyNews.length);
 }
 console.log('P3/P4 VM integration passed.');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={make};
