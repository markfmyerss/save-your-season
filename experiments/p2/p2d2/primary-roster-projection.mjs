/** Offline pure P2D2 projection prototype; NEVER loaded by production.
 * Canonical catalogue supplies the whole real roster for managed-league clubs.
 * An alternate roster is comparison data, not a second registration source.
 * Unknown external clubs are deliberately not handled here.
 */
import {fold} from '../opening-evidence-index.mjs';
export const PRIMARY_PROJECTION_VERSION='p2d2-primary-2026-12-26';
export function createPrimaryProjection({candidate,registry,evidence}){
 const clubs=new Map(), byKey=new Map(evidence.rows.map(x=>[x.key,x])), eligible=new Set(Object.entries(registry.admittedByClub).flatMap(([c,ns])=>ns.map(n=>c+':'+n)));
 const denied=new Set([...registry.pendingKeys,...registry.previouslyExcludedKeys]);
 if(candidate.meta.cutoff!==registry.asOf||candidate.rows.length!==registry.sourceRows||eligible.size!==registry.admittedCount)throw Error('Mismatched opening catalogue');
 const seen=new Set();
 for(const r of candidate.rows){
  if(seen.has(r.key)||!byKey.has(r.key))throw Error('Duplicate or missing evidence '+r.key);seen.add(r.key);
  if(!clubs.has(r.club))clubs.set(r.club,[]);
  if(!eligible.has(r.key))continue;if(denied.has(r.key))throw Error('Contradictory eligibility '+r.key);
  const p=byKey.get(r.key);
  if(r.name!==p.name||r.birth!==p.birth||r.position!==p.position)throw Error('Canonical profile mismatch '+r.key);
  // Do not allow secondary ID, DOB, role, or valuation fields to override a row.
  // Future runtime integration should add financial and detailed position facts
  // from independently verified sources, not restore raw alternate metadata.
  clubs.get(r.club).push(Object.freeze({openingKey:r.key,name:r.name,position:r.position,birthDate:r.birth,openingOverall:r.overall,transfermarktId:p.tmId??null,espnId:p.espnId??null,verifiedSenior:true}));
 }
 if([...eligible].some(k=>!seen.has(k)))throw Error('Unexpected opening key');
 for(const [club,rows] of clubs){if(rows.length<11||rows.filter(r=>r.position==='GK').length<2)throw Error('Inadequate primary roster: '+club);Object.freeze(rows);}
 return Object.freeze({version:PRIMARY_PROJECTION_VERSION,has:club=>clubs.has(club),
  // Legacy branch must not mutate or rebuild any existing roster. New-career
  // callers need explicit version selection. An unknown club fails separately.
  project(club,originalRoster,mode){
   if(mode!==PRIMARY_PROJECTION_VERSION)return originalRoster;
   const rows=clubs.get(club);
   if(!rows)throw Error('External club requires separate verified projection');
   return rows.map(r=>({...r}));
  },
  sourceKeyFor(club,name){const p=clubs.get(club)?.filter(r=>fold(r.name)===fold(name));return p?.length===1?p[0].openingKey:null;}
 });
}
