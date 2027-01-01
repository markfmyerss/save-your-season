import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
// Shared server-side input and roster addressing; no new league is enabled here.
export const read=f=>readFile(new URL(f,import.meta.url),"utf8");
export async function loadLiveSquadInputs(){
 const vm=Object.create(null);vm.europeanScouting=[];vm.normalize=s=>String(s??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const base=await Promise.all(["p2-opening-data.js","p2-external-data.js","live-squad-model.js","live-squad-data.js","league-world.js","market-values.js","transfer-history.js","club-branding.js","second-tier-data.js","scouting/la-liga.js","scouting/bundesliga.js","scouting/serie-a.js","scouting/ligue-1.js"].map(read));
 return runInNewContext(base.join("\n")+"\n({p2OpeningData,p2ExternalData,liveSquadModel,liveSquadData,worldCanonicalClub,leagueDefinition,worldActiveLeagues,marketCsvRows,moveClub,valuationKey,clubCrestUrls,secondTierLeagueData,secondTierClubBranding,europeanScouting})",vm);
}
export function primaryRosterRegistry(api){
 const canon=api.worldCanonicalClub;
 const espn=new Map();
for(const [club,url] of Object.entries(api.clubCrestUrls))espn.set(canon(club),[api.leagueDefinition("premier-league").espnCode,/\/(\d+)\.png$/.exec(url)?.[1]]);
for(const [id,data] of Object.entries(api.secondTierLeagueData))for(const [club] of data.table)espn.set(canon(club),[api.leagueDefinition(id).espnCode,api.secondTierClubBranding[club]?.[3]]);
for(const l of api.europeanScouting)for(const c of l.clubs)espn.set(canon(c.name),[api.leagueDefinition(l.key)?.espnCode,c.crestId]);
// These reserve sides show the parent's crest, so the crest ID is not their team.
const reserveSides=new Map([["RC Celta Fortuna",["131858","Celta de Vigo"]],["Real Sociedad II",["20983","Real Sociedad"]]]);
for(const [club,[id]] of reserveSides)espn.set(canon(club),[api.leagueDefinition("segunda-division").espnCode,id]);
const sameClubSides=(a,b)=>[...reserveSides].some(([side,[,parent]])=>[canon(side),canon(parent)].every(c=>c===a||c===b)&&a!==b);
 return {espn,sameClubSides};
}
// New careers replay the confirmed ledger through the released expansion
// profile, which refuses some routes. Run that same replay before publishing,
// so an event that would stop new careers loading is held for review instead.
export async function loadReleaseReplay(api){
 const src=(await Promise.all(["market-expansion-policy.js","expansion-release.js","boundary-squads.js","pinned-squad-additions.js"].map(read))).join("\n");
 const {policy,release,boundary}=runInNewContext(src+"\n({policy:marketExpansionPolicy,release:{...expansionRelease,externalPatch:{...expansionRelease.externalPatch,clubs:Object.fromEntries(Object.entries(expansionRelease.externalPatch.clubs).map(([club,rows])=>[club,[...rows,...(pinnedSquadAdditions.clubs[club]??[])]]))}},boundary:boundarySquadRelease})",{structuredClone});
 const {externalData:base,additionalMarketClubs}=policy.prepareRelease(api.p2ExternalData,release),externalData={...base,clubs:{...base.clubs,...boundary.clubs}};
 const replay=(events,through)=>{
  const args={profile:release.version,primary:api.p2OpeningData,external:externalData,cohorts:additionalMarketClubs,primaryEvents:events,events:[],through,canonical:api.worldCanonicalClub};
  try{api.liveSquadModel.project(args.primary,args.external,api.liveSquadModel.expansionPrefix(args),args.canonical);}
  catch(e){throw Error("New careers cannot load this move yet; review needed ("+e.message+")");}
 };
 // The player list new careers really use, including Portugal, the Netherlands and MLS.
 return {replay,external:externalData};
}
