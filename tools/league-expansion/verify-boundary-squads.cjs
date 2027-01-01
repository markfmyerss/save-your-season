'use strict';
// Approved Zaragoza and Cartagena squads in new careers. Older versions keep
// their original state; the clubs trade only once in a tracked league.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),{makeContext}=require(path.join(root,'verify-career-runtime.cjs')),now='2027-01-20T18:00:00Z';
const release=vm.runInNewContext(fs.readFileSync(path.join(root,'boundary-squads.js'),'utf8')+'\nboundarySquadRelease'),clubs=Object.keys(release.clubs);
const json=(x,e)=>JSON.parse(x.run('JSON.stringify('+e+')')),q=JSON.stringify;
assert.deepEqual(clubs.map(c=>release.clubs[c].length),[30,24]);
const x=makeContext('Real Madrid',true,null,root,now);
assert.equal(x.run('p2OpeningVersion'),'p2-market-expansion-v4-pinned');const listed=x.run('marketPlayers.length');
const look=(y,c)=>json(y,`marketCpuRoster(${q(c)}).map(p=>({name:p.name,position:p.position,ovr:developmentDisplay(playerImpact(p,${q(c)}),p.position),eur:careerValuationEur(p,${q(c)}),trade:p2TransferCandidate(p)}))`);
for(const c of clubs){
 const rows=look(x,c);assert.equal(rows.length,release.clubs[c].length);
 rows.forEach((r,i)=>{const s=release.clubs[c][i];assert.deepEqual([r.name,r.position,r.ovr,r.eur,r.trade],[s.name,s.position,s.overall,s.valueEur,false]);});
 assert.equal(x.run(`simulationSquad(${q(c)}).filter(p=>p.fictional).length`),0);assert.equal(x.run(`marketPlayers.filter(p=>p.club===${q(c)}).length`),0);
 x.run(`careerWorldMembership.set(${q(c)},"segunda-division")`);assert(look(x,c).every(r=>r.trade));
 assert.equal(x.run(`p2ExternalMarketPlayers().filter(p=>p.club===${q(c)}).length`),rows.length);x.run(`careerWorldMembership.delete(${q(c)})`);
}
// The same career without the new asset is the previous release, unchanged.
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sys-boundary-'));process.on('exit',()=>fs.rmSync(dir,{recursive:true,force:true}));
for(const n of fs.readdirSync(root))if(!['.git','boundary-squads.js','live-squad-data.js','career.html'].includes(n))fs.symlinkSync(path.join(root,n),path.join(dir,n));
fs.writeFileSync(path.join(dir,'career.html'),fs.readFileSync(path.join(root,'career.html'),'utf8').replace('"boundary-squads.js?v=1", ',''));
const write=events=>fs.writeFileSync(path.join(dir,'live-squad-data.js'),'const liveSquadData='+q({schema:1,events})+';');write([]);
const old=makeContext('Real Madrid',true,null,dir,now);assert.equal(old.run('p2OpeningVersion'),'p2-market-expansion-v2-positions');
assert.equal(old.run('marketPlayers.length'),listed-3); // three players approved for Phase C1assert.equal(old.run('marketCpuRoster("Real Zaragoza").length'),0);
// A save on the previous version keeps that version with the new asset present.
old.run('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));commitCareerRecord=async(i,r,raw)=>{globalThis.savedRaw=raw;return {revision:"t",raw}}');
(async()=>{
 assert(await old.run('storeSeason()'));const kept=makeContext('Real Madrid',true,json(old,'parseSeasonSave(savedRaw)'),root,now);
 assert.equal(kept.run('p2OpeningVersion'),'p2-market-expansion-v2-positions');assert.equal(kept.run('marketCpuRoster("Real Zaragoza").length'),0);
 // A reviewed real move of one of these players must not duplicate him or stop new careers.
 fs.copyFileSync(path.join(root,'boundary-squads.js'),path.join(dir,'boundary-squads.js'));fs.copyFileSync(path.join(root,'career.html'),path.join(dir,'career.html'));
 const s=release.clubs['Real Zaragoza'].find(r=>r.name==='Pau Sans');
 write([{id:'test:sans',key:'live:pausans',from:'Real Zaragoza',to:'Girona',kind:'permanent',effective:'2027-01-05',source:'https://example.test/x',reviewSource:'https://example.test/y',feeEur:1e6,newPlayer:['live:pausans',s.name,s.position,s.birth,s.tm,[],s.overall,s.valueEur,'bundled-opening','corroborated-proxy',null]}]);
 const moved=makeContext('Girona',true,null,dir,now);assert.equal(moved.run('liveSquadEvents.length'),1);
 assert.equal(moved.run("managedPlayers().filter(p=>p.name==='Pau Sans').length"),1);assert.equal(moved.run('marketCpuRoster("Real Zaragoza").length'),29);
 console.log('PASS boundary squads: 54 approved players in new careers, tradeable only in a tracked league; older versions unchanged; a real move does not duplicate a player.');
})().catch(e=>{console.error(e);process.exitCode=1;});
