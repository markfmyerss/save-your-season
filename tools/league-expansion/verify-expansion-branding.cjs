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
// Real January moves confirmed since that baseline may differ; every other player must not.
// So may the three players approved for Phase C1.
const moved=new Set([...read(current,'liveSquadData.events.map(e=>"p2-"+e.key)'),...read(current,'Object.values(pinnedSquadAdditions.clubs).flat().map(p=>"p2ext-"+p.key)')]),stay=rows=>rows.filter(([id])=>!moved.has(id)).sort(([a],[b])=>a<b?-1:1);
assert(before.players.length-stay(before.players).length<=moved.size);
assert.deepEqual(stay(after.players),stay(before.players));
// Phase C1 adds the lower-division opponents of two cups, and nothing else.
const added=new Set(read(current,'Object.values(pinnedCupData).flatMap(d=>Object.values(d.clubs).map(c=>worldCanonicalClub(cupName(c.id))))'));
assert.deepEqual(after.cups.filter(c=>before.cups.includes(c)),before.cups);assert(after.cups.every(c=>before.cups.includes(c)||added.has(c)));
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

// The same value formatter powers compact cards, full profiles and late
// asynchronous refreshes. Keep disclosure on details without reintroducing
// the suffix in compact cards when upstream valuations arrive.
(async()=>{
 const results=current.run(`(()=>{
   function valueNode(node){return node.className==='market-card-value'?node:node.children.map(valueNode).find(Boolean);}
   return ['Cihan Kahraman','Aaron Long'].map(name=>{
     const player=marketPlayers.find(p=>p.name===name);
     const card=valueNode(marketCard(player)),profile=document.createElement('span');
     profile.dataset.marketValue=player.marketId;
     return {card,profile,full:marketValueText(player),compact:marketValueText(player,false)};
   });
 })()`);
 for(const {card,full,compact} of results){
   assert.equal(full,compact+' (estimate)');
   assert.equal(card.textContent,compact);
 }
 const {c,run}=current;
 c.document.querySelectorAll=selector=>selector==='[data-market-value]'?results.flatMap(r=>[r.card,r.profile]):[];
 c.AbortSignal=AbortSignal;
 c.fetch=async()=>({ok:true,text:async()=>'market_value_eur,team,tm_id\n'});
 await run('fetchMarketValues()');
 for(const {card,profile,full,compact} of results){
   assert.equal(card.textContent,compact);
   assert.equal(profile.textContent,full);
 }
 assert(run("(()=>{const p=marketPlayers.find(p=>!p.modeledValue&&playerMarketValueEur(p));return marketValueText(p)===marketValueText(p,false)})()"));
 console.log('PASS estimate visibility for compact and detailed GBP/USD values, including asynchronous refresh');
})().catch(e=>{console.error(e);process.exitCode=1});
