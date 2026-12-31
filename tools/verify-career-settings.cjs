/** Execute actual classic scripts in order under Node's VM. DOM and storage
 * are stubs, not claims of browser/IndexedDB validation. No network. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const dir=path.resolve(__dirname,'..');
const clone=x=>JSON.parse(JSON.stringify(x));
class StubNode{
 constructor(){this.children=[];this.options=[];this.elements={namedItem:k=>new StubNode()};this.dataset={};this.style={setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]},getPropertyValue(k){return this[k]??''}};this.classList={add(){},remove(){},toggle(){},contains(){return false}};this.value='';this.hidden=false;this.textContent='';this.attributes={};}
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
 location:{search:'?save='+id+(restored?'':'&club='+encodeURIComponent(club))+(typeof optin==='string'?optin:''),hash:'#calendar',href:'http://localhost/career.html'},
 document:{querySelector:node,querySelectorAll:()=>[],getElementById:node,createElement:()=>new StubNode(),createTextNode:t=>t,createDocumentFragment:()=>new StubNode(),addEventListener(){},head:new StubNode(),body:new StubNode(),documentElement:new StubNode()},
 localStorage:storage,sessionStorage:storage,history:{replaceState(){}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>0,cancelAnimationFrame(){},addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false,addEventListener(){}}),navigator:{},scrollTo(){},MutationObserver:class{observe(){}disconnect(){}},ResizeObserver:class{observe(){}disconnect(){}},careerInitialRecord:restored?{raw:JSON.stringify(restored),decodedSave:restored,revision:'test',shortlist:[]}:null});
 c.window=c;c.globalThis=c;c.self=c;
 const run=(s,f='eval')=>vm.runInContext(s,c,{filename:f,timeout:30000});run(inline,'inline.html');
 const runFile=s=>{const f=s.split('?')[0];try{run(fs.readFileSync(path.join(sourceDir,f),'utf8'),f);}catch(e){throw Error('While loading '+f+': '+e.stack)}};
 for(const s of staticScripts)runFile(s);
 for(const s of scripts)runFile(s);
 return {c,run};
}
function make(club='Manchester United',restored=null,seed=12345,mode=null){
 const {c,run}=makeContext(club,mode,restored);
 c.Math=Object.create(Math);c.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 run('commitCareerRecord=async(id,revision,raw,list,meta)=>{globalThis.savedRaw=raw;globalThis.commitCount=(globalThis.commitCount??0)+1;return {revision:"vm-"+globalThis.commitCount,raw}}');
 return {c,run};
}

const params='&setup=1&budget=custom&january=55.5&summer=121&fitness=realistic&availability=off&management=active&transfers=manual&offerPause=0&scope=continuous&speed=fast';
const init=t=>t.run('initializeManagedSquad();initializeBudgets()');
const get=t=>clone(t.run('({fitness:careerFitnessState.mode,availability:careerAvailabilityState.mode,management:clubManagementState.mode,transfers:transferMarketState.mode,pause:transferMarketState.pause,budget:budgetPlan.mode,january:careerMoney(budgetPlan.january),summer:careerMoney(budgetPlan.summer),scope:simulationScope,speed:matchSpeed.value})'));
(async()=>{
 const defaults=make();init(defaults);const d=get(defaults);assert.equal(d.fitness,'balanced');assert.equal(d.availability,'balanced');assert.equal(d.management,'advisory');assert.equal(d.transfers,'realistic');assert.equal(d.pause,true);assert.equal(d.budget,'realistic');assert.equal(d.scope,'next');assert.equal(d.speed,'live');
 for(const club of ['Manchester United','Real Madrid']){
  const t=make(club,null,12345,params);init(t);
  const expected={fitness:'realistic',availability:'off',management:'active',transfers:'manual',pause:false,budget:'custom',january:55.5,summer:121,scope:'continuous',speed:'fast'};
  let actual=get(t);actual.january=+actual.january.toFixed(4);actual.summer=+actual.summer.toFixed(4);assert.deepEqual(actual,expected);
  assert(await t.run('storeSeason()'));
  const save=clone(t.run('parseSeasonSave(savedRaw)'));
  assert.equal(save.matchSpeed,'fast');assert.equal(save.simulationScope,'continuous');assert.equal(save.fitness.mode,'realistic');assert.equal(save.availability.mode,'off');
  // Conflicting URL parameters must be ignored on restored saves.
  const reopened=make(club,save,12345,'&setup=1&fitness=off&speed=live');
  reopened.run('restoreSeasonTransfers(restoredSeason);initializeBudgets()');
  actual=get(reopened);actual.january=+actual.january.toFixed(4);actual.summer=+actual.summer.toFixed(4);assert.deepEqual(actual,expected);
  await reopened.run('changeSimulationScope("next")');await reopened.run('changeMatchSpeed("live")');
  assert.equal(get(reopened).scope,'next');assert.equal(get(reopened).speed,'live');
  const savedAgain=clone(reopened.run('parseSeasonSave(savedRaw)'));assert.equal(savedAgain.matchSpeed,'live');assert.equal(savedAgain.simulationScope,'next');
  console.log('PASS: '+club+' setup, save, restore, currency conversion, and changed simulation preferences.');
 }
 const invalid=make('Manchester United',null,12345,'&setup=1&budget=custom&january=-1&summer=xyz&fitness=invalid&management=test&scope=weird&speed=weird');init(invalid);assert.deepEqual(get(invalid),d);
 assert(await defaults.run('storeSeason()'));const legacy=clone(defaults.run('parseSeasonSave(savedRaw)'));delete legacy.matchSpeed;
 const restoreLegacy=make('Manchester United',legacy,12345,params);restoreLegacy.run('restoreSeasonTransfers(restoredSeason);initializeBudgets()');assert.deepEqual(get(restoreLegacy),d);
 console.log('PASS: default, malformed setup, and legacy save restore.');
 // New display choices are saved independently of internal GBP balances.
 for(const [club,currency,rate,symbol] of [
  ['Manchester United','USD',0.7663851661465026,'$'],
  ['Manchester United','EUR',0.83490,'€'],
  ['Real Madrid','GBP',1,'£'],
 ]){
  const t=make(club,null,12345,params+'&currency='+currency);init(t);
  assert.equal(t.run('careerCurrency'),currency);
  assert.equal(t.run('careerCurrencySymbol'),symbol);
  assert.ok(Math.abs(t.run('budgetPlan.january')-55.5*rate)<1e-8);
  assert.ok(Math.abs(t.run('budgetPlan.summer')-121*rate)<1e-8);
  assert.equal(t.run('careerPounds(1000000)'),Math.round(rate*1000000));
  assert.equal(t.run('careerMoney(fromCareerMoney(55.5))').toFixed(6),'55.500000');
  assert(t.run('feeLabel(1000000)').startsWith(symbol));
  assert(t.run('budgetLabel(1)').startsWith(symbol));
  assert(t.run('weeklyWageText(10000)').startsWith(symbol));
  for(const name of ['Cihan Kahraman','Aaron Long']){
   t.c.testName=name;
   assert(t.run('marketValueText(marketPlayers.find(p=>p.name===testName),false)').startsWith(symbol));
   assert(t.run('marketValueText(marketPlayers.find(p=>p.name===testName))').endsWith(' (estimate)'));
  }
  assert(await t.run('storeSeason()'));
  const saved=clone(t.run('parseSeasonSave(savedRaw)'));
  assert.equal(saved.displayCurrency,currency);assert.ok(Math.abs(saved.transfers.plan.january-55.5*rate)<1e-8);
  const reopened=make(club,saved,12345,'&setup=1&currency=JPY');
  reopened.run('restoreSeasonTransfers(restoredSeason);initializeBudgets()');
  assert.equal(reopened.run('careerCurrency'),currency);
  assert.deepEqual(clone(reopened.run('budgetPlan')),saved.transfers.plan);
  assert(await reopened.run('storeSeason()'));
  assert.equal(reopened.run('parseSeasonSave(savedRaw).displayCurrency'),currency);
  console.log('PASS: '+club+' '+currency+' display preference and GBP-ledger persistence.');
 }
 assert.equal(restoreLegacy.run('careerDisplayCurrency'),null);
 invalid.c.invalidCurrencySave=JSON.stringify({...legacy,displayCurrency:'JPY'});
 assert.throws(()=>invalid.run('parseSeasonSave(invalidCurrencySave)'),/Invalid display currency/);

 const t=make();init(t);await t.run('storeSeason()');
 t.c.location.hash='#settings';await t.run('route()');
 assert.equal(t.c.document.querySelector('#view-settings').hidden,false);
 assert.equal(t.c.document.querySelector('#view-calendar').hidden,true);
 t.c.location.hash='#budgets';await t.run('route()');
 assert.equal(t.c.document.querySelector('#view-settings').hidden,true);
 assert.equal(t.c.document.querySelector('#view-budgets').hidden,false);
 console.log('PASS: settings and finance view routing.');
})().catch(e=>{console.error(e);process.exitCode=1})
