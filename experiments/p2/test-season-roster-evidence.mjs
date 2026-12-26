/** Integration checks on local snapshot, no live network. */
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const [input,manifest,source]=process.argv.slice(2);
assert.ok(input&&manifest&&source);
const teams=JSON.parse(fs.readFileSync(manifest,'utf8'));
const team=teams.find(t=>t.club==='Birmingham City');
assert.equal(teams.find(t=>t.club==='RC Celta Fortuna').id,'131858');
assert.equal(teams.find(t=>t.club==='Real Sociedad II').id,'20983');
const fname=team.code+'-'+team.id+'.json';const original=JSON.parse(fs.readFileSync(path.join(source,fname),'utf8'));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'p2b2-tests-'));
const script=fileURLToPath(new URL('./extend-opening-evidence.mjs',import.meta.url));
const out=path.join(tmp,'out.json');
const find=d=>d.rows.find(r=>r.name==='Ryan Allsop'&&r.club==='Birmingham City');
function run(modify){
 const j=structuredClone(original);modify(j);
 fs.writeFileSync(path.join(tmp,fname),JSON.stringify(j));
 execFileSync(process.execPath,[script,input,manifest,tmp,out],{stdio:'ignore'});
 return JSON.parse(fs.readFileSync(out,'utf8'));
}
try{
 const baseline=run(()=>{});
 assert.equal(baseline.meta.espn.verified,1);assert.equal(find(baseline).currentUsage.starts,4);
 assert.equal(find(baseline).currentUsage.appearances,6);assert.equal(find(baseline).currentUsage.minutes,null);
 assert.equal(find(baseline).currentUsage.match,'provider-id');
 assert.equal(find(baseline).seasonPerformance.saves,19);
 assert.equal(find(baseline).modeledValue,true);assert.equal(find(baseline).sourceValue,null);
 for(const modify of [
  j=>{j.timestamp='2026-12-27T00:00:00Z';},
  j=>{j.team.id='999';},
  j=>{j.team.recordSummary='99-0-0';},
  j=>{j.season.displayName='2025-26 English League Championship';},
  j=>{j.athletes.push(j.athletes[0]);}
 ]){
  const d=run(modify);assert.equal(d.meta.espn.verified,0);assert.equal(find(d).currentUsage,null);
 }
 let d=run(j=>{j.athletes.find(a=>a.id==='134929').dateOfBirth='2000-01-01T00:00Z';});
 assert.equal(find(d).seasonRosterMatch,'conflicting-birth');assert.equal(find(d).currentUsage,null);
 d=run(j=>{j.athletes.find(a=>a.id==='134929').defaultTeam.$ref='https://example.invalid/teams/999?';});
 assert.equal(find(d).seasonRosterMatch,'source-context-mismatch');assert.equal(find(d).currentUsage,null);
 d=run(j=>{j.athletes.find(a=>a.id==='134929').statistics.splits.categories.flatMap(c=>c.stats).find(s=>s.name==='subIns').value=7;});
 assert.equal(find(d).currentUsage,null);
 d=run(j=>{j.athletes.find(a=>a.id==='134929').statistics.splits.categories.flatMap(c=>c.stats).find(s=>s.name==='subIns').value=0;});
 assert.equal(find(d).currentUsage.starts,6);
 console.log('P2B2 season roster reducer integration checks passed.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
