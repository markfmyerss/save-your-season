const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),os=require("node:os"),path=require("node:path");
const {makeContext}=require("./verify-career-runtime.cjs");
const read=name=>fs.readFileSync(path.join(__dirname,name),"utf8");
const {primary,external,model,ledger}=vm.runInNewContext(["p2-opening-data.js","p2-external-data.js","live-squad-model.js","live-squad-data.js"].map(read).join("\n")+"\n({primary:p2OpeningData,external:p2ExternalData,model:liveSquadModel,ledger:liveSquadData})");
const row=primary.clubs.Arsenal.find(p=>p[2]==="MID"&&p[3]);
const event={id:"test-permanent",key:row[0],from:"Arsenal",to:"Manchester United",kind:"permanent",effective:"2027-01-01",source:"https://example.test/confirmed",feeEur:10000000,expiry:"2031-06-30"};
const project=events=>model.project(primary,external,events);
assert.equal(project([event]).clubs.get("Arsenal").some(p=>p.row[0]===row[0]),false);
assert.equal(project([event]).clubs.get("Manchester United").filter(p=>p.row[0]===row[0]).length,1);
assert.equal(project([event]).fees.get("Arsenal"),1e7);
assert.throws(()=>project([event,event]),/Invalid live squad event/);
assert.throws(()=>project([{...event,from:"Liverpool"}]),/stale origin/);
assert.throws(()=>project([{...event,effective:"2027-01-32"}]),/Invalid live squad/);
const loan={...event,kind:"loan",parent:"Arsenal",feeEur:null,expiry:"2027-06-30"};
const recall={...event,id:"test-recall",from:"Manchester United",to:"Arsenal",kind:"recall",effective:"2027-01-08",feeEur:null,expiry:null};
assert.equal(project([loan]).edits.get(row[0]).loan.parent,"Arsenal");
assert.equal(project([loan,recall]).edits.get(row[0]).loan,null);
const release={...event,kind:"release",to:"Free agents",feeEur:null,expiry:null};
assert.equal(project([release]).outside.get("Free agents")[0].row[0],row[0]);
const ext=Object.values(external.clubs).flat().find(e=>Number.isInteger(e.overall)&&e.birth);
const moveExt={...event,id:"external",key:ext.key,from:ext.club,to:"Arsenal"};
assert(project([moveExt]).externalKeys.has(ext.key));
assert.equal(project([moveExt]).clubs.get("Arsenal").filter(p=>p.row[0]===ext.key).length,1);
// The real ledger must also open a brand-new career in the current release.
{const last=ledger.events.at(-1)?.effective??"2027-01-01",later=new Date(Date.parse(last)+30*864e5).toISOString();
 const fresh=makeContext("Arsenal",true,null,__dirname,later);
 assert.equal(fresh.run("liveSquadEvents.length"),ledger.events.length,"A new career must load every published transfer");
 // Same strict check as the sync, on the player list new careers use.
 model.project(primary,fresh.run("p2OpeningProfile.externalData"),ledger.events,fresh.run("worldCanonicalClub"));}
(async()=>{
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"sys-live-squads-"));
try{
 for(const name of fs.readdirSync(__dirname)){if(name!==".git"&&name!=="live-squad-data.js")fs.symlinkSync(path.join(__dirname,name),path.join(dir,name));}
 const write=events=>fs.writeFileSync(path.join(dir,"live-squad-data.js"),"const liveSquadData="+JSON.stringify({schema:1,events})+";");
 write([event]);
 const old=makeContext("Arsenal",true,null,dir,"2026-12-30T18:00:00Z");
 assert.equal(old.run("liveSquadEvents.length"),0);
 const fresh=makeContext("Arsenal",true,null,dir,"2027-01-20T18:00:00Z");
 const changed=makeContext("Manchester United",true,null,dir,"2027-01-20T18:00:00Z");
 const key=JSON.stringify(row[0]);
 assert.equal(fresh.run("liveSquadEvents.length"),1);
 assert.equal(fresh.run("p2PrimaryRoster('Arsenal').some(p=>p.p2OpeningKey==="+key+")"),false);
 assert.equal(changed.run("snapshot.players.filter(p=>p.p2OpeningKey==="+key+").length"),1);
 assert.equal(changed.run("marketPlayers.filter(p=>p.p2OpeningKey==="+key+").length"),1);
 assert.equal(changed.run("p2InitialOverall(snapshot.players.find(p=>p.p2OpeningKey==="+key+"))"),old.run("p2InitialOverall(p2PrimaryRoster('Arsenal').find(p=>p.p2OpeningKey==="+key+"))"));
 assert.equal(changed.run("sourcePlayerContractEnd(snapshot.players.find(p=>p.p2OpeningKey==="+key+"))[0]"),"2031-06-30");
 assert.equal(fresh.run("seasonOpening.liveSquadEvents.length"),1);
 assert.equal(fresh.run("liveSquadBudgetDelta('Arsenal')"),8.349);
 // Persisted prefix is authoritative even if the current ledger gets a new event.
 const restoredMock=vm.runInNewContext(read("p2-opening-data.js")+"\n"+read("p2-external-data.js")+"\n"+read("live-squad-model.js")+"\n"+read("live-squad-data.js")+"\n"+read("market-expansion-policy.js")+"\n"+read("p2-opening-catalogue.js")+"\n({events:liveSquadEvents,club:p2KeyIndex.get("+key+").club})",{restoredSeason:{opening:{p2OpeningCatalogue:"p2e6-opening-v3-positional",liveSquadEvents:[event]}},careerParams:new URLSearchParams(),canStartCareer:true,worldCanonicalClub:c=>c,managedClub:"Arsenal",snapshot:{},managedClubId:"arsenal"});
 assert.equal(restoredMock.club,"Manchester United");
 changed.run('initializeManagedSquad();initializeBudgets();queueMatchday(iso(simulationDate));commitCareerRecord=async(id,revision,raw)=>{globalThis.savedRaw=raw;return {revision:"test",raw}}');
 assert(await changed.run('storeSeason()'));
 const saved=JSON.parse(JSON.stringify(changed.run('parseSeasonSave(savedRaw)')));
 assert.equal(saved.opening.liveSquadEvents[0].id,event.id);
 write([]);
 const reopened=makeContext("Manchester United",true,saved,dir,"2027-01-25T18:00:00Z");
 reopened.run('restoreSeasonTransfers(restoredSeason);normalizeWorldRosterOwnership();reconcileSavedLineupForRosterChange();initializeBudgets()');
 assert.equal(reopened.run("managedPlayers().filter(p=>p.p2OpeningKey==="+key+").length"),1);
 assert.equal(reopened.run("liveSquadEvents[0].id"),event.id);
 const loanRuntime=(()=>{write([loan]);return makeContext("Manchester United",true,null,dir,"2027-01-20T18:00:00Z")})();
 assert.equal(loanRuntime.run("startingLoanRegistry().find(l=>l.player?.p2OpeningKey==="+key+")?.parent"),"Arsenal");
 console.log("PASS dated opening changes, player rating/market uniqueness, budget, contracts, loan registry, reviewed external move, pinned save prefix and failure gates");
}finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
