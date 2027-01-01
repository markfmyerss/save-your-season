'use strict';
// Shared by the background-league tests: real career scripts in Node VM, with DOM
// and storage stubs, a seeded Math.random and the game's own start-up.
const assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),{makeContext}=require(path.join(root,'verify-career-runtime.cjs'));
const plain=x=>JSON.parse(JSON.stringify(x));
function career(club,restored=null,dir=root,seed=12345,now='2027-01-01T18:00:00Z'){
  const {c,run}=makeContext(club,true,restored,dir,now);
  c.confirm=()=>true;c.scrollTo=()=>{};c.location.reload=()=>{c.reloaded=true;};c.Math=Object.create(Math);
  c.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  run('commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;globalThis.commits=(globalThis.commits??0)+1;return {revision:"vm-"+commits,raw}}');
  run(quiet+'initializeSeason();'); // the game's own start-up, new or reopened
  return {c,run};
}
const quiet=`for(const name of ["renderCalendar","renderMatchdays","showFixture","updateLiveFixture","addReportToView","renderFitnessCalendar","renderFitnessSettings","renderMatchManagement","renderSimulationControls","renderMarketClubFilter","renderMarket","renderShortlist","renderValuationReview","renderSummerCalendarControls","renderMarketOfferNotice"])globalThis[name]=()=>{};
selectFixture=f=>{selectedFixture=f};renderStandings=(sorted=rankedStandings())=>sorted.findIndex(x=>x.club===managedClub)+1;
showDate=()=>{trainingUpdate();boardUpdate();month=new Date(Date.UTC(simulationDate.getUTCFullYear(),simulationDate.getUTCMonth(),1));newsUpdate();};`;
async function season(t,mode){
  const {c,run}=t;run(`simulationScope='continuous';matchSpeed.value='fast';transferMarketState.pause=false;simulationRunPurpose='continuous';transferMarketState.mode=${JSON.stringify(mode)};`);
  // Keep an unattended club's squad playable; the same call runs in both versions.
  for(let n=0;!run('atEnd');n++){if(n>25000)throw Error('Season did not finish: '+run('iso(simulationDate)+" squad "+managedPlayers().length+" ready "+managedSquadReady()'));run('(()=>{let n=0;while(!atEnd&&n<2){advanceSeason();n++}})()');}
  assert.equal(run('worldPending(careerWorld.current)'),false);
  assert(await run('automaticRolloverTask??finishSummerWindow()'),'Rollover refused');assert(c.reloaded);
  return c.savedRaw;
}
const stripped=raw=>{const s=JSON.parse(raw);delete s.savedAt;return JSON.stringify(s);};
// Nobody renews an unattended club's contracts, so expiries are off for long runs.
const unattended=t=>{t.run('expiringManagedPlayers=()=>[]');return t;};
// A temporary copy with the Phase C1 switch off: new careers as before C1, on version 9.
async function withoutPinnedCareers(use){
  const fs=require('node:fs'),dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'c1-off-'));
  try{
    for(const name of fs.readdirSync(root))if(!['.git','league-world.js'].includes(name))fs.symlinkSync(path.join(root,name),path.join(dir,name));
    const source=fs.readFileSync(path.join(root,'league-world.js'),'utf8'),off=source.replace('const pinnedCareersOpen=true;','const pinnedCareersOpen=false;');
    assert.notEqual(off,source,'Switch-off line moved');fs.writeFileSync(path.join(dir,'league-world.js'),off);
    return await use(dir);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
module.exports={withoutPinnedCareers,root,career,season,stripped,unattended,plain};
