import fs from 'node:fs';import assert from 'node:assert/strict';import {fold} from '../opening-evidence-index.mjs';
const root=process.argv[2]??'p2-work',dir=root+'/p2d2';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),write=(p,v)=>fs.writeFileSync(dir+'/'+p+'.json',JSON.stringify(v,null,2)+'\n');
const main=read(dir+'/P2D2-evidence.json'),g=read(dir+'/senior-debut-eligibility.json'),input=read(dir+'/all-intake-source-rows.json').rows,previous=read(root+'/p2d/alternate-covered-club-rows.json'),reg=read(dir+'/cpu-registration-review.json');
const player=new Map(main.rows.map(x=>[x.key,x])),clubs=new Set(main.rows.map(x=>x.club));
const admitted=new Set(Object.entries(g.admittedByClub).flatMap(([c,ns])=>ns.map(n=>c+':'+n)));
const held=new Set([...g.pendingKeys,...g.previouslyExcludedKeys]);
const alias=new Map(fs.readFileSync(dir+'/alias-review.tsv','utf8').trimEnd().split('\n').slice(1).map(line=>{const [k,canonicalKey,basis,source]=line.split('\t');return [k,{canonicalKey,basis,source:source||null}]}));
const registration=new Map([...reg.loans.map(r=>[r.key,{...r,kind:'confirmed-loan-parent-only'}]),...reg.transfers.map(r=>[r.key,{...r,kind:'confirmed-stale-registration'}])]);
const names=new Map();
for(const r of main.rows)if(r.birth)for(const n of new Set([r.name,...(r.aliases??[])].map(fold))) {const k=n+':'+r.birth;if(!names.has(k))names.set(k,new Set());names.get(k).add(r);}
const sourceAliases=new Map();for(const r of input){if(!sourceAliases.has(r.key))sourceAliases.set(r.key,[]);sourceAliases.get(r.key).push(r);}
for(const [key,x] of alias){const canonical=player.get(x.canonicalKey);assert(canonical);const rows=sourceAliases.get(key);assert(rows?.some(r=>r.club===canonical.club&&r.birth===canonical.birth&&r.birth));}
const decision=(r)=>{
 if(held.has(r.key))return {status:'hold-primary-key',canonicalKey:r.key,allowAlternateIntake:false};
 if(r.key==='manchesterunited:danielarmer')return {status:'hold-confirmed-pre-debut-alias',canonicalKey:'manchesterunited:danarmer',allowAlternateIntake:false};
 if(registration.has(r.key))return {status:registration.get(r.key).kind,registration:registration.get(r.key),canonicalKey:registration.get(r.key).canonicalKey??null,allowAlternateIntake:false};
 const p=player.get(r.key);
 if(p){const birthConflict=!!(r.birth&&p.birth&&r.birth!==p.birth),roleConflict=!!(r.position&&p.position!==r.position);
  return {status:birthConflict?'canonical-dob-conflict':roleConflict?'canonical-position-conflict':'canonical-exact-key',canonicalKey:p.key,allowAlternateIntake:false,birthConflict,roleConflict,canonicalBirth:p.birth,canonicalPosition:p.position,admittedPrimary:admitted.has(p.key)};}
 const a=alias.get(r.key);
 if(a&&r.birth===player.get(a.canonicalKey).birth&&r.club===player.get(a.canonicalKey).club){return {status:held.has(a.canonicalKey)?'hold-reviewed-alias':'reviewed-alias',...a,admittedPrimary:admitted.has(a.canonicalKey),allowAlternateIntake:false};}
 const n=r.birth?names.get(fold(r.name)+':'+r.birth):null;
 if(n?.size===1){const p=[...n][0];return {status:p.club===r.club?'exact-name-alias':'same-person-registration-review',canonicalKey:p.key,admittedPrimary:admitted.has(p.key),allowAlternateIntake:false};}
 if(clubs.has(r.club))return {status:'unmatched-covered-club-source-only',allowAlternateIntake:false};
 return {status:'external-not-yet-integrated',allowAlternateIntake:false};
};
const all=input.map(r=>({...r,...decision(r)}));
const previousDecisions=previous.map(r=>({...r,...decision(r)}));
const count=rows=>rows.reduce((acc,r)=>(acc[r.status]=(acc[r.status]??0)+1,acc),{});
const summary={asOf:main.meta.asOf,rawSourceRows:all.length,priorAlternateUniqueKeys:previousDecisions.length,previousAlternateDispositions:count(previousDecisions),allSourceDispositions:count(all),duplicateRegistrationLeads:all.filter(r=>r.status==='same-person-registration-review').map(r=>({source:r.source,key:r.key,primary:r.canonicalKey})),coveredClubDatedConflicts:all.filter(r=>r.status==='canonical-dob-conflict').map(r=>({source:r.source,key:r.key,alternateDOB:r.birth,primaryDOB:r.canonicalBirth,alternateId:r.id})),note:'Source-only dispositions and canonical projection, not a runtime gate. No fallback row is promoted by matching DOB/name alone. Primary-club projection uses complete primary approved roster.'};
write('all-intake-decisions',all);write('alternate-key-decisions',previousDecisions);write('reconciliation-summary',summary);
console.log(JSON.stringify({...summary,coveredClubDatedConflicts:summary.coveredClubDatedConflicts.length,duplicateRegistrationLeads:summary.duplicateRegistrationLeads.length},null,2));
