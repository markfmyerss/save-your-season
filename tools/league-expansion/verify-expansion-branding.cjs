'use strict';
// Compare actual runtime against the already-published unbranded expansion.
const assert=require('node:assert/strict'),path=require('node:path');
const {makeContext}=require('../../verify-career-runtime.cjs');
const root=path.resolve(__dirname,'../..'),baseline=path.resolve(process.argv[2]);
const now='2026-12-30T18:00:00Z';
const current=makeContext('Arsenal',true,null,root,now),old=makeContext('Arsenal',true,null,baseline,now);
const read=(ctx,expr)=>JSON.parse(ctx.run('JSON.stringify('+expr+')'));
const clubs=read(current,'Object.values(expansionRelease.additionalMarketClubs).flat()');
assert.equal(clubs.length,66);assert.equal(new Set(clubs).size,66);
const snapshot='({themes:homeKitThemes,branding:clubBranding,crests:clubCrestUrls,players:marketPlayers.map(p=>[p.marketId,currentMarketClub(p),marketTransferAvailability(p)]),cups:[...domesticCupClubMap.keys()]})';
const before=read(old,snapshot),after=read(current,snapshot);
for(const field of ['themes','branding','crests']){
 for(const [club,value] of Object.entries(before[field]))if(!clubs.includes(club))assert.deepEqual(after[field][club],value,field+' changed: '+club);
}
assert.deepEqual(after.players,before.players);
assert.deepEqual(after.cups,before.cups);
for(const file of ['liga-portugal-a2a','eredivisie-a2b','mls-a2c']){
 const data=require('../../data/league-expansion/'+file+'.json').clubs;
 for(const [club,source] of Object.entries(data)){
  const kit=after.themes[club];
  assert.match(kit.base,/^#[0-9a-f]{6}$/i);assert.match(kit.trim,/^#[0-9a-f]{6}$/i);
  assert.match(kit.motif,/gradient\(/);assert(kit.opacity>0&&kit.opacity<=1);
  assert.deepEqual(after.branding[club],[source.abbreviation,kit.base,kit.trim]);
  assert.equal(after.crests[club],source.crest);
  const rendered=read(current,`(()=>{const c=${JSON.stringify(club)},p=marketPlayers.find(p=>currentMarketClub(p)===c),card=marketCard(p),deal=transferDealClub(c,'home');return [card.style.getPropertyValue('--card-club-bg'),card.style.getPropertyValue('--card-kit-pattern'),deal.style.getPropertyValue('--result-kit-base'),deal.style.getPropertyValue('--result-kit-pattern')]})()`);
  assert.deepEqual(rendered,[kit.base,kit.motif,kit.base,kit.motif],club);
 }
}
console.log('PASS all 66 expansion clubs: card and deal motifs, crest IDs, palette fallbacks; existing clubs, player catalogue and domestic cup identities unchanged');
