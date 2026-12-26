import fs from 'node:fs';
import { buildRegistry, filterRealOpeningRows } from './senior-debut-eligibility.mjs';
const [candidatePath,auditPath,reviewPath,outDir] = process.argv.slice(2);
const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
const [candidate,audit,reviewed] = [candidatePath,auditPath,reviewPath].map(read);
const registry = buildRegistry(candidate,audit,reviewed);
const rows = filterRealOpeningRows(candidate.rows,registry);
const write = (name,value) => fs.writeFileSync(outDir+'/'+name,JSON.stringify(value,null,2)+'\n');
const clubs = {};
for (const r of candidate.rows) {
  clubs[r.club] ??= {club:r.club,league:r.league,source:0,eligible:0,eligibleGK:0};
  const c=clubs[r.club]; c.source++;
}
for (const r of rows) {clubs[r.club].eligible++; if(r.position==='GK')clubs[r.club].eligibleGK++;}
const coverage = Object.values(clubs).sort((a,b)=>a.eligible-b.eligible||a.club.localeCompare(b.club));
const eligibleKeys = new Set(rows.map(r=>r.key));
const pendingReview = audit.pending.filter(x=>!eligibleKeys.has(x.key));
const summary={sourceRows:candidate.rows.length,eligibleRows:rows.length,pendingRows:pendingReview.length,excludedEarlier:candidate.meta.excludedOpeningPlayers ?? [],clubs:coverage.length,
 manuallyVerified:reviewed.length,byLeague:{},clubsUnder11:coverage.filter(c=>c.eligible<11),
 clubsUnder2GK:coverage.filter(c=>c.eligibleGK<2),pending85Plus:candidate.rows.filter(r=>r.overall>=85&&!eligibleKeys.has(r.key)).map(r=>r.key),productionReady:false};
for (const c of coverage) {
  summary.byLeague[c.league]??={source:0,eligible:0,pending:0};
  const o=summary.byLeague[c.league];o.source+=c.source;o.eligible+=c.eligible;o.pending+=c.source-c.eligible;
}
write('senior-debut-eligibility.json',registry);
write('P2C3-senior-opening-candidate.json',{meta:{...candidate.meta,scope:'experimental senior-debut gated candidate, not production',seniorEligibilityVersion:registry.version,productionReady:false},summary,rows});
write('pending-senior-debut-review.json',pendingReview);
write('senior-debut-summary.json',summary);
console.log(JSON.stringify(summary,null,2));
