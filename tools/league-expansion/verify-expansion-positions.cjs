'use strict';
// Portuguese, Dutch and MLS players must not be out of position everywhere.
//   node tools/league-expansion/verify-expansion-positions.cjs [SAVE.json made before the fix]
const assert=require('node:assert/strict'),fs=require('node:fs');
const {root,career,plain}=require('./background-career-harness.cjs');
function check(t,label){
  const r=plain(t.run(`(()=>{
    const roles=Object.keys(slotPosition),out={players:0,sourced:0,cover:0,stranded:[],lineups:[]};
    for(const clubs of Object.values(p2OpeningProfile.additionalMarketClubs))for(const club of clubs){
      const squad=marketCpuRoster(club);
      for(const p of squad){
        if(!p.expansionProfileVersion||p.position==="GK")continue;
        out.players++;
        const best=Math.min(...roles.filter(x=>slotPosition[x]===p.position).map(x=>playerRoleFit(p,club,x)));
        if(best===0)out.sourced++;else if(best===1)out.cover++;else out.stranded.push(p.name);
      }
      if(squad.length<15)continue;
      const plan=cpuMatchPlan(club),bad=plan.lineup.filter((p,i)=>!p||playerRoleFit(p,club,plan.roles[i])===2).length;
      if(bad>1)out.lineups.push(club+" "+bad);
    }
    return out;})()`));
  assert.deepEqual(r.stranded,[],label+': out of position everywhere');
  assert.deepEqual(r.lineups,[],label+': line-ups with more than one player out of position');
  assert(r.sourced>1300,label+': sourced roles missing');
  console.log('PASS '+label+':',r.players,'outfield players,',r.sourced,'with a sourced role,',r.cover,'cover in their own line');
}
check(career('Arsenal'),'new career');
// A player who joins another club keeps his role; an unknown role stays cover.
const t=career('Arsenal');
assert.deepEqual(plain(t.run(`(()=>{const p=marketCpuRoster("FC Porto").find(p=>p.name==="Jan Bednarek");const signed={...p,id:"market-signing-x",currentClubId:managedClubId};
  return [primaryPosition(signed,managedClub),playerRoleFit(signed,managedClub,"CB"),playerRoleFit(signed,managedClub,"ST"),
    playerRoleFit({name:"No source",position:"MID",primaryPosition:"MID"},"FC Porto","CM"),playerRoleFit({name:"No source",position:"MID",primaryPosition:"MID"},"FC Porto","ST")];})()`)),["CB",0,2,1,2]);
console.log('PASS signed and unsourced players');
// The line-up pass never moves a player out of his released line, and a signed player keeps it.
assert(t.run(`Object.entries(expansionLineupPositions).length>=100&&Object.entries(expansionLineupPositions).every(([key,role])=>{const row=activeMarketExpansion.records.get(key);return row&&slotPosition[role]===row.position&&!(row.tm&&Object.hasOwn(expansionPrimaryPositions,row.tm));})`));
assert.equal(t.run(`(()=>{const key=Object.keys(expansionLineupPositions)[0],row=activeMarketExpansion.records.get(key),p=marketCpuRoster(row.club).find(p=>p.expansionKey===key);return primaryPosition({...p,id:"market-signing-y"},managedClub)===expansionLineupPositions[key];})()`),true);
console.log('PASS line-up roles stay inside the released line');
if(process.argv[2])check(career(null,fs.readFileSync(process.argv[2],'utf8')),'existing career');
