import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
const section=(name,start,end)=>{const s=read(name),a=s.indexOf(start),b=s.indexOf(end,a);assert(a>=0&&b>a);return s.slice(a,b);};
// Isolate the real roster, identity, planning and bidding functions from DOM boot.
// The formation/ability fixture is deliberately simple so we can vary cover.
const sandbox=vm.createContext({assert,console,structuredClone,publicScouting:[]});
vm.runInContext(`
 const europeanScouting=publicScouting;
 const careerRosters={},transferMarketState={externalRosters:{},cpuBidGroups:[]},leagueRosters={},secondTierRosters={},boundaryRosters={},promotionRosters={},laLigaPromotionRosters={},europeanClubData={},negotiatedSignings=new Map();
 const marketCanonicalClub=x=>x,valuationClub=x=>x,valuationKey=x=>String(x).normalize("NFD").replace(/\\p{M}/gu,"").toLowerCase(),validContractDate=x=>typeof x==="string";
 const realisticTransfers=()=>true,activeTransferWindow=()=>"january",marketWindowKey=()=>"2026:january",marketToday=()=>"2027-01-05",freeAgentClub={name:"Free agents"};
 const fitnessIdentity=p=>p.fitnessIdentityKey??p.id,marketAbilityRecord=(p,club)=>marketCpuRoster(club)[marketRosterPlayerIndex(marketCpuRoster(club),p)]??p;
 const marketArchiveClubs=new Map();
 // No audited opening catalogue here: exercise the archived roster fallback used by legacy saves.
 const p2ExternalEnabled=false,p2PrimaryRoster=()=>null,p2ExternalRoster=()=>null,p2HasPrimaryClub=()=>false,p2FilterExternalRoster=(club,roster)=>roster;
 let noCover=false, omitRole=false, noted=0;
 function recruitmentContext(club){return {club,roster:marketCpuRoster(club),needs:new Map()};}
 function cpuMatchPlan(club,roster){return {roles:["LB"],lineup:[roster.find(p=>p.transfermarktId==="811778")??null],formation:"test"};}
 function cpuRecruitmentPlan(ctx){
  if(ctx.needs.has("actual"))return ctx.needs.get("actual");
  const rows=ctx.roster.filter(p=>!omitRole||p.transfermarktId!=="811778").map(player=>({player,quality:player.transfermarktId==="811778"?{LB:85}:!noCover&&["51471","695659"].includes(player.transfermarktId)?{LB:84}:{},age:23}));
  // Use one explicit compatible backup even if source data changes.
  if(!noCover&&rows.length>1)rows.find(r=>r.player.transfermarktId!=="811778").quality.LB=84;
  const line=cpuMatchPlan(ctx.club,ctx.roster).lineup.map(p=>rows.find(r=>r.player===p)??null);
  const plan=buildRecruitmentPlan({rows,roles:["LB"],lineup:line,formation:"test",standard:85});
  ctx.needs.set("actual",plan);return plan;
 }
`,sandbox);
vm.runInContext(read("scouting/la-liga.js"),sandbox);
vm.runInContext(`for(const l of europeanScouting)for(const c of l.clubs)marketArchiveClubs.set(c.name,{...c,archiveKey:l.key});`,sandbox);
vm.runInContext(section("real-loans.js","function transferNameKey","function realLoanReturnForPlayer"),sandbox);
vm.runInContext(section("transfer-offers.js","const recruitBound","const recruitmentSkillCache"),sandbox);
vm.runInContext(section("transfer-offers.js","function marketExternalRoster","function transferComparisonKey"),sandbox);
vm.runInContext(section("competitive-bids.js","function pendingCpuBidGroups","function cpuBidClosing"),sandbox);
vm.runInContext(section("competitive-bids.js","function cpuBidPlayerKey","function playerChoiceScore"),sandbox);
vm.runInContext(section("competitive-bids.js","function cpuBidFloor","function finishManagedBidRace"),sandbox);
vm.runInContext(read("replacement-planning.js"),sandbox);
vm.runInContext(`
 const club="Real Madrid",p=marketCpuRoster(club).find(p=>p.transfermarktId==="811778");
 assert(p&&p.name==="Álvaro Carreras");
 assert.notEqual(marketCpuRoster(club)[0],marketCpuRoster(club)[0],"archive produces distinct objects");
 const info=managedReplacementAssessment(p,club);
 assert.equal(info.allowed,true,"untouched foreign roster must permit negotiations with sufficient cover");
 assert.equal(info.player,info.ctx.roster.find(r=>r.transfermarktId==="811778"));
 assert.equal(replacementAssessment(recruitmentContext(club),p).allowed,true,"cloned record resolves by identity");
 const group={id:"test-race",from:club,key:cpuBidPlayerKey(p,club),identity:fitnessIdentity(p,club),windowKey:marketWindowKey(),status:"pending",bids:[{club:"Arsenal",fee:50,status:"pending"}]};
 transferMarketState.cpuBidGroups.push(group);
 assert.equal(cpuBidFloor(p,club),50000000);
 assert.equal(replacementAssessment(recruitmentContext(club),p).blockType,"competition");
 assert.equal(managedReplacementAssessment(p,club).allowed,true,"own competing group excluded from cover projection");
 assert.doesNotMatch(replacementRefusalMessage(club,replacementAssessment(recruitmentContext(club),p)),/recruit cover/);
 group.status="expired";
 assert.equal(managedReplacementAssessment(p,club).allowed,true,"expired groups do not block");
 noCover=true;
 const blocked=managedReplacementAssessment(p,club);
 assert.equal(blocked.allowed,false);assert.equal(blocked.blockType,"cover");assert(blocked.preTargets.length);
 assert.match(replacementRefusalMessage(club,blocked),/recruit cover/);
 noCover=false;
 omitRole=true;
 const missing=managedReplacementAssessment(p,club);
 assert.equal(missing.blockType,"roster");assert.doesNotMatch(replacementRefusalMessage(club,missing),/another negotiation|recruit cover/);
 omitRole=false;
 marketExternalRoster(club,true);
 assert.equal(managedReplacementAssessment(p,club).allowed,true,"materialized foreign roster");
 careerRosters[club]=marketExternalRoster(club).map(r=>({...r}));
 assert.equal(managedReplacementAssessment(p,club).allowed,true,"managed-league roster");
 careerRosters[club].push({...p});
 assert.equal(managedReplacementAssessment(p,club).blockType,"roster","ambiguous ownership cannot sign");
 console.log("Transfer replacement regression passed: untouched foreign roster, clone, pending/expired bids, genuine cover, missing role, stored and domestic rosters, ambiguous identity.");
`,sandbox);
