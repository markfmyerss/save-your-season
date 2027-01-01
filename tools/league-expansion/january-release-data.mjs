// The one definition of what the live game loads for the new leagues. January
// tools read this, never the older inactive drafts. Read-only.
import {runInNewContext} from "node:vm";
import {read} from "../../live-squad-rosters.mjs";
export const RELEASE_VERSION="p2-market-expansion-v4-pinned";
export async function releasedExpansion(api){
 const src=(await Promise.all(["market-expansion-policy.js","expansion-release.js","boundary-squads.js","pinned-squad-additions.js"].map(read))).join("\n");
 const {policy,release,boundary,addedEspnIds}=runInNewContext(src+"\n({policy:marketExpansionPolicy,release:{...expansionRelease,externalPatch:{...expansionRelease.externalPatch,clubs:Object.fromEntries(Object.entries(expansionRelease.externalPatch.clubs).map(([club,rows])=>[club,[...rows,...(pinnedSquadAdditions.clubs[club]??[])]]))}},boundary:boundarySquadRelease,addedEspnIds:pinnedSquadAdditions.espnIds})",{structuredClone});
 const catalogue=await read("p2-opening-catalogue.js");
 if(release.releaseApproved!==true||!catalogue.includes('p2PinnedSquadVersion="'+RELEASE_VERSION+'"')||!/p2DefaultOpeningVersion=.*:p2PinnedSquadVersion;/.test(catalogue))throw Error("January tools do not match the released version");
 const {externalData,additionalMarketClubs}=policy.prepareRelease(api.p2ExternalData,release);
 return {version:RELEASE_VERSION,addedEspnIds,cohorts:additionalMarketClubs,clubs:release.externalPatch.clubs,external:{...externalData,clubs:{...externalData.clubs,...boundary.clubs}}};
}
