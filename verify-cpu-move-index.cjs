'use strict';
// The indexed transfer-history lookup must return exactly what a full scan
// returns, in the same order, as history grows. Invented moves only.
const assert=require('node:assert/strict'),{makeContext}=require('./verify-career-runtime.cjs');
const x=makeContext('Arsenal',true,null,__dirname,'2027-01-20T18:00:00Z');
const r=JSON.parse(x.run(`JSON.stringify((()=>{
 const scan=player=>{
  const key=marketPlayerKey(player,player.club),legacyKey=valuationClub(player.originalClub??player.club)+":"+valuationKey(player.name);
  const identity=transfermarktIdentity(player),source=key.split(":")[0],legacySource=legacyKey.split(":")[0];
  return transferMarketState.cpuMoves.filter(move=>{
   if(player.fictional||move.player?.fictional)return sameLoanPlayer(player,move.player);
   if(identity){const otherId=move.transfermarktId!=null?String(move.transfermarktId):transfermarktIdentity(move.player);if(otherId)return identity===otherId;}
   if(move.key===key||move.key===legacyKey)return !move.player||sameLoanPlayer(player,move.player);
   const moveKey=String(move.key??"");
   return (moveKey.startsWith(source+":")||moveKey.startsWith(legacySource+":"))&&(/[ıİ]/.test(player.name)||/[ıİ]/.test(move.name??move.player?.name??""))&&sameLoanPlayer(player,move.player??{name:move.name,transfermarktId:move.transfermarktId});
  });
 };
 const people=marketPlayers.filter((p,i)=>i%7===0||/[ıİ]/.test(p.name)).map(p=>({...p}));
 const youth=Array.from({length:40},(_,i)=>({name:people[i].name,club:people[i].club,position:"MID",fictional:true,fitnessIdentityKey:"youth-"+i,id:"youth-"+i}));
 const clubs=[...new Set(people.map(p=>p.club))];let compared=0,matched=0,wrong=0;
 const compare=()=>{for(const p of [...people,...youth]){const a=scan(p),b=cpuMovesFor(p);compared++;matched+=a.length;if(a.length!==b.length||a.some((m,i)=>m!==b[i]))wrong++;}};
 compare();
 for(let round=0;round<4;round++){
  [...people,...youth].forEach((p,i)=>{if((i+round)%3)return;
   const to=clubs[(i*13+round)%clubs.length],player={...p},move={key:marketPlayerKey(p,p.club),name:p.name,player,originalClub:p.originalClub??p.club,transfermarktId:p.transfermarktId,from:p.club,to,fee:1,windowKey:"2027:summer",kind:"sale"};
   if(i%11===0){delete move.player;delete move.transfermarktId;move.name=p.name.replace(/ı/g,"i").replace(/İ/g,"I");move.key=valuationClub(p.club)+":"+valuationKey(move.name);}
   if(i%17===0){delete move.transfermarktId;move.player={name:p.name,birthDate:p.birthDate};}
   transferMarketState.cpuMoves.push(move);});
  compare();
 }
 const kept=transferMarketState.cpuMoves;transferMarketState.cpuMoves=kept.slice(0,50);compare();transferMarketState.cpuMoves=[];compare();
 return {history:kept.length,compared,matched,wrong};
})())`));
assert.equal(r.wrong,0,JSON.stringify(r));assert(r.matched>2000&&r.history>1000,JSON.stringify(r));
console.log(`PASS transfer-history index: ${r.compared} lookups match a full scan (${r.matched} moves, history of ${r.history}).`);
