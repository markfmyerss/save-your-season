const assert=require('node:assert/strict'),withPreview=require('./with-phase6h2-preview.cjs');
const preload=`{const f=globalThis.fetch;globalThis.fetch=function(url,options){return f.call(this,String(url)==='https://raw.githubusercontent.com/oladeeayo/pl-catalogue/main/data/2026-27/players.csv'?'/public-market-fixture.csv':url,options);};}`;
const boot="(async()=>typeof careerBootPromise!=='undefined'&&await careerBootPromise&&typeof storeSeason==='function')()";
const url='/candidate/career.html?save=ca7d420c-fde5-4f82-be32-0000000072a2&club=Manchester%20United#calendar';
const inspect=`(()=>{const rect=s=>{let e=document.querySelector(s),r=e.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]};return {width:innerWidth,scroll:document.documentElement.scrollWidth,nav:rect('.nav'),links:[...document.querySelectorAll('.nav>a')].map(a=>a.textContent),overflow:[...document.querySelectorAll('#career-nav-overflow a')].map(a=>a.textContent),control:rect('.calendar-control'),first:rect('.matchcard'),settings:rect('#mobile-calendar-settings'),live:rect('#broadcast-board')}})()`;
withPreview(async({navigate,evaluate,until,command,delay})=>{
 await navigate(url,boot);
 for(const width of [320,375,390,430,768,1024,1280]){
   await command('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<750});
   await delay(300);
   const r=await evaluate(inspect);console.log('LAYOUT',JSON.stringify(r));assert(r.scroll<=width+1);
   if(width<750){assert(r.first[1]<600);assert(r.settings[1]>r.first[1]);assert.equal(r.links.length+r.overflow.length,11);assert(r.nav[3]<50);}
   if(width===1280){assert.equal(r.links.length,11);assert.equal(r.overflow.length,0);assert.equal(r.settings[3],0);}
 }
 await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(300);
 await evaluate('document.querySelector("#career-nav-more summary").click()');assert(await evaluate('document.querySelector("#career-nav-more").open'));
 await evaluate('document.querySelector(\'#career-nav-overflow a[href="#table/background"]\').click()');
 await until('!document.querySelector("#view-table").hidden');assert(!await evaluate('document.querySelector("#career-nav-more").open'));
 await evaluate('location.hash="#calendar"');await until('!document.querySelector("#view-calendar").hidden');
 await evaluate('loadScoutingData()');await until('!careerWriteInFlight');
 await evaluate(`(()=>{reconcileSavedLineupForRosterChange();transferMarketState.mode='manual';transferMarketState.pause=false;simulationRunPurpose='continuous';let n=0;while(!atEnd&&(!active||active.minute<2)){advanceSeason();if(++n>10000)throw Error('no match');}return active.minute;})()`);
 await until('!document.querySelector("#broadcast-board").hidden');
 const r=await evaluate(inspect);console.log('LIVE',JSON.stringify(r));assert(r.live[1]+r.live[3]<844);assert(r.scroll<=391);
 console.log('Mobile navigation, calendar, desktop restoration and match board passed.');
},{preload}).catch(error=>{console.error(error);process.exitCode=1;});
