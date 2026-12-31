'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),os=require('node:os');
const {execFileSync}=require('node:child_process'),root=path.resolve(__dirname,'../..'),dir=path.join(root,'data/league-expansion');
const draft=path.join(root,'data/market-candidates/expansion-a4c-candidate.json'), p=JSON.parse(fs.readFileSync(draft));
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f))),a=read('ratings-values-a3.json'),f=read('finance-a4a.json'),m=read('mls-policy-a4b.json');
const ctx=vm.createContext({});
for(const n of ['p2-opening-data.js','p2-external-data.js'])vm.runInContext(fs.readFileSync(path.join(root,n),'utf8'),ctx);
const [primary,external]=vm.runInContext('[p2OpeningData,p2ExternalData]',ctx);
const oldRows=Object.values(external.clubs).flat(),old=new Map(oldRows.map(r=>[r.key,r])),
 primaryRows=Object.values(primary.clubs).flat().concat(primary.denied.map(r=>r.slice(1))),primaryKeys=new Set(primaryRows.map(r=>r[0]));
assert.equal(p.releaseApproved,false);assert.equal(p.selectable,false);assert.equal(p.liveSquads,false);
assert.deepEqual(Object.fromEntries(Object.entries(p.additionalMarketClubs).map(([k,v])=>[k,v.length])),{'liga-portugal':18,eredivisie:18,mls:30});
assert.equal(p.currency.internal,'GBP');assert.equal(p.currency.gbpPerUsd,f.currency.gbpPerUsd);
const all=Object.values(p.externalPatch.clubs).flat(),keys=new Set(all.map(r=>r.key));
assert.equal(all.length,1465);assert.equal(keys.size,1465);
const amap=new Map(a.players.map(r=>[r.personKey,r])),fmap=new Map(f.players.map(r=>[r.personKey,r])),mmap=new Map(m.players.map(r=>[r.personKey,r]));
let reused=0,loans=0,proposals=0;
for(const r of all){
 const a=amap.get(r.key),f=fmap.get(r.key),x=r.expansion;
 assert(a&&f);assert.equal(r.club,a.club);assert.equal(r.name,a.name);assert.equal(r.birth,a.birthDate);assert.equal(r.position,a.position);
 assert.equal(r.tm,a.tmId);assert.equal(r.overall,a.overall);assert.equal(x.potential,a.potential);
 assert.equal(r.valueEur,a.valuation.eur);assert.equal(x.valueGbpReference,Math.round(r.valueEur*p.currency.gbpPerEur));
 assert.equal(x.weeklyGbpReference,f.wage.weeklyGbpReference);assert.equal(x.wageReferenceKind,f.wage.kind);
 assert.equal(r.recruit,false);assert.equal(x.releaseApproved,false);assert.equal(r.contractExpiry,null);
 assert.equal(x.contractExpiryExactReference,f.contract.expiryExact);assert.equal(x.contractExpiryMonthReference,f.contract.expiryMonth);
 assert.equal(x.loanRestricted,f.loanRestricted);assert.equal(x.rightsClub,f.rightsClub);
 if(f.loanRestricted){loans++;assert(x.loan);assert.equal(x.loan.endExact,a.loan.endExact??null);}
 if(x.existingKey){reused++;assert(old.has(r.key));assert.equal(r.key,x.existingKey);if(a.evidence.old?.reviewSource)assert.equal(r.overall,a.evidence.old.overall);}
 assert(!primaryKeys.has(r.key));
 if(x.priceProposalPending){proposals++;assert.notEqual(f.proposedValueEur,null);assert.equal(r.valueEur,f.a3ValueEur);}
 for(const reason of f.marketHoldReasons)assert(p.holdProfiles[x.holdProfile].includes(reason));
 if(x.leagueId==='mls'){assert(mmap.has(r.key));assert.deepEqual(x.observedDesignations,mmap.get(r.key).observedDesignations);}
}
assert.equal(reused,236);assert.equal(loans,20);assert.equal(proposals,9);
const withheld=p.externalPatch.withheldLegacyExternalKeys;
assert.equal(withheld.length,8);for(const key of withheld){assert(old.has(key));assert(!old.get(key).recruit);assert(!keys.has(key));}
const merged=Object.values(external.clubs).flat().filter(r=>!Object.hasOwn(p.externalPatch.clubs,r.club)).concat(all);
assert.equal(merged.length,new Set(merged.map(r=>r.key)).size);
const tm=merged.map(r=>r.tm).filter(Boolean);assert.equal(tm.length,new Set(tm).size);
for(const [club,c] of Object.entries(p.clubFinance)){
 assert(p.additionalMarketClubs[c.leagueId].includes(club));
 assert.equal(c.releaseApproved,false);assert.equal(c.cpuRecruit,false);assert.equal(c.openingWalletGbpMillions,null);
 assert.equal(c.wageCapGbp,null);assert.equal(c.wageRoomGbp,null);
 assert.equal(c.currentCashUsd,null);assert.equal(c.currentGamUsd,null);assert.equal(c.currentSalaryBudgetRoomUsd,null);
 assert.equal(c.ratedCount,p.externalPatch.clubs[club].length);
 if(c.leagueId==='mls'){assert.equal(c.unapprovedBudgetReference,null);assert.equal(c.unapprovedWageCapReferenceGbp,null);assert.equal(c.unapprovedWageRoomReferenceGbp,null);}
 else{assert(c.unapprovedBudgetReference.januaryGbpMillions>0);assert(c.unapprovedBudgetReference.summerGbpMillions>0);}
}
assert(Object.values(p.unverifiedDefaults).every(v=>v===false||v===null));
for(const [file,hash] of Object.entries(p.inputs)){
 const base=file.endsWith('.js')?root:dir;assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(base,file))).digest('hex'),hash,file);
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sys-a4c-'));
try {const target=path.join(tmp,'test.json');execFileSync(process.execPath,[path.join(__dirname,'build-a4c.cjs'),target]);assert(fs.readFileSync(target).equals(fs.readFileSync(draft)));}
finally {fs.rmSync(tmp,{recursive:true,force:true});}
console.log('PASS A4C data: 66 clubs; 1,465 held rows; 236 reused keys, 8 legacy match-only rows withheld; merged identity uniqueness; 20 loan holds; nine proposals not applied; USD/GBP references and no wallets; byte-identical replay');
