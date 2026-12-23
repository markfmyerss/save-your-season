const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),withPreview=require('./with-phase6h2-preview.cjs');
const preload=`{const f=globalThis.fetch;globalThis.fetch=function(url,options){return f.call(this,String(url)==='https://raw.githubusercontent.com/oladeeayo/pl-catalogue/main/data/2026-27/players.csv'?'/public-market-fixture.csv':url,options);};}`;
const boot="(async()=>typeof careerBootPromise!=='undefined'&&await careerBootPromise&&typeof storeSeason==='function')()";
const id='ca7d420c-fde5-4f82-be32-0000000072a1',fresh='ca7d420c-fde5-4f82-be32-0000000072a2';
const baseline='/baseline/career.html?save='+id+'&club=Arsenal',candidate='/candidate/career.html?save='+id+'&club=Arsenal',newCareer='/candidate/career.html?save='+fresh+'&club=Arsenal';
const drive=`(()=>{reconcileSavedLineupForRosterChange();transferMarketState.mode='manual';transferMarketState.pause=false;simulationRunPurpose='continuous';let n=0;while(!atEnd&&(!active||active.fixture.competition||active.minute<20)){if(active&&active.fixture.competition){const row=isCupCompetition(active.fixture.competition)?allCupState(seasonOpening,active.fixture.competition).fixtures.find(r=>r[4]===active.fixture.id):null;while(active.minute+1<matchLength(active))advanceFixtureMatch(active,row);}advanceSeason();if(++n>10000)throw Error('no league match');}return {minute:active.minute,club:managedClub,competition:active.fixture.competition??null};})()`;
const state=`({minute:active.minute,score:matchScore(active),budget,club:managedClub,players:JSON.stringify(snapshot.players.map(p=>[p.id,p.currentClubId])),assist:active.assistModelVersion??null,stats:active.statModelVersion??null,discipline:active.disciplineModelVersion??null,close:active.closeChaseVersion??null,date:iso(simulationDate)})`;
withPreview(async({root,navigate,evaluate,until,command})=>{
 const out=path.join(root,'browser-results');fs.mkdirSync(out,{recursive:true});const result={cases:[]};const save=()=>fs.writeFileSync(path.join(out,'browser-check.json'),JSON.stringify(result,null,2));const pass=(label,data)=>{result.cases.push({label,...data});save();console.log(label)};
 const store=async()=>{await until('!careerWriteInFlight');assert(await evaluate('storeSeason()'));await until('!careerWriteInFlight');};
 const shot=async name=>{const s=await command('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(s.data,'base64'))};
 await navigate(baseline,boot);await evaluate('loadScoutingData()');await until('!careerWriteInFlight');await evaluate(drive);await store();
 const old=await evaluate(state);assert.equal(old.minute,20);assert.equal(old.assist,null);assert.equal(old.stats,null);assert.equal(old.discipline,null);assert.equal(old.close,null);
 await navigate(candidate,boot);await evaluate('loadScoutingData()');await until('!careerWriteInFlight');
 assert.deepEqual(await evaluate(state),old);pass('Existing active match preserved with exact score, roster, balance and legacy model versions');
 await store();
 await navigate(newCareer,boot);await evaluate('loadScoutingData()');await until('!careerWriteInFlight');await evaluate("careerAvailabilityState.mode='realistic'");await evaluate(drive);
 const current=await evaluate(state);assert.equal(current.minute,20);for(const k of ['assist','stats','discipline','close'])assert.equal(current[k],1,k);
 await store();await navigate(newCareer,boot);await until('!careerWriteInFlight');assert.deepEqual(await evaluate(state),current);pass('New Premier League match version markers, IndexedDB save and reload', {minute:current.minute});
 await shot('desktop-calendar');
 const expected={'premier-league':380,'la-liga':380,'bundesliga':306,'serie-a':380,'ligue-1':306,'championship':552,'segunda-division':462};let total=0;
 for(const [league,count] of Object.entries(expected)){await evaluate('location.hash='+JSON.stringify('#table/background/'+league+'/2026'));await until(`!document.querySelector("#view-table").hidden&&worldBrowseState.league===${JSON.stringify(league)}&&worldBrowseState.record!==null`);const data=await evaluate('({fixtures:worldBrowseState.record.fixtures.length,clubs:worldBrowseState.record.table.length,played:worldBrowseState.record.fixtures.filter(f=>f.score).length})');assert.equal(data.fixtures,count);assert(data.played>0);total+=count;}
 assert.equal(total,2766);pass('All seven world scopes open with 2,766 league fixtures');
 await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await shot('mobile-world');assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));await evaluate('location.hash="#club-hub"');await until('!document.getElementById("view-club-hub").hidden');await shot('mobile-hub');assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));pass('Mobile world and club hub render within viewport');
 result.complete=true;save();
},{preload}).catch(error=>{console.error(error);process.exitCode=1;});
