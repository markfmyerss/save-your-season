/**
 * P2B1 — pure identity resolver; no rating calculation, career mutation or network.
 * The catalogue club denotes the original opening-registration source, not the
 * active club. Only known provider IDs or unambiguous exact names are matched.
 */
export const version = 'opening-evidence-p2b1';
export const fold = value => String(value??'').normalize('NFD').replace(/\p{M}/gu,'')
 .toLowerCase().replace(/[øłđıß]/g,x=>({ø:'o',ł:'l',đ:'d',ı:'i',ß:'ss'})[x]).replace(/[^a-z0-9]/g,'');
export const validDate = date => typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&
 !Number.isNaN(Date.parse(date+'T00:00:00Z'))&&new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date;
export const personKey = (name,birth) => fold(name)&&validDate(birth)?fold(name)+':'+birth:null;
export const providerId = (value,provider) => {
 const s=String(value??''); return /^\d+(?:\.0+)?$/.test(s)&&Number.isSafeInteger(Number(s))&&Number(s)>0?provider+':'+Number(s):null;
};
export function multimap(rows,keys){
 const map=new Map();
 for(const row of rows)for(const key of new Set(keys(row).filter(Boolean))){
  if(!map.has(key))map.set(key,new Set());map.get(key).add(row);
 }
 return map;
}
const unique = set => set?.size===1?[...set][0]:null;
const conflictingDate = (a,b) => validDate(a)&&validDate(b)&&a!==b;
export function historicalResolver(profiles){
 const ids=multimap(profiles,p=>[providerId(p.id,'tm')]), people=multimap(profiles,p=>[personKey(p.name,p.birth)]);
 return (row,verifiedTmId=null)=>{
  const id=providerId(row.tmId??verifiedTmId,'tm');
  if(id){
   const matches=ids.get(id), match=unique(matches);
   if(matches?.size>1)return {status:'ambiguous-id',record:null};
   if(match) {
    if(conflictingDate(row.birth,match.birth))return {status:'conflicting-birth',record:null};
    return {status:'provider-id',record:match};
   }
   // An asserted ID that isn't in the archive is not permission to use an unrelated name.
   return {status:'id-not-in-archive',record:null};
  }
  const key=personKey(row.name,row.birth),matches=key&&people.get(key);
  const record=unique(matches);
  return {status:record?'name-and-birth':matches?.size>1?'ambiguous-name-birth':'unmatched',record};
 };
}
export function clubNameResolver(rows,clubKey=fold){
 const lookup=multimap(rows,r=>[r.name,...(r.aliases??[])].map(n=>clubKey(r.club)+':'+fold(n)).filter(k=>!k.endsWith(':')));
 return (club,names,birth=null)=>{
  const candidates=new Set();
  for(const name of names.filter(Boolean))for(const row of lookup.get(clubKey(club)+':'+fold(name))??[])candidates.add(row);
  const compatible=[...candidates].filter(r=>!conflictingDate(r.birth,birth));
  // Multiple rows with the same name stay ambiguous unless DOB uniquely identifies one.
  const exact=validDate(birth)?compatible.filter(r=>r.birth===birth):[];
  if(exact.length===1)return {status:'club-name-birth',record:exact[0]};
  if(compatible.length===1&&exact.length===0)return {status:'club-name',record:compatible[0]};
  return {status:candidates.size?'ambiguous-or-conflicting':'unmatched',record:null};
 };
}
export function datedFact(fact,asOf){
 return fact&&validDate(fact.date)&&validDate(asOf)&&fact.date<=asOf?fact:null;
}
const deepFreeze = value => {
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  for(const v of Object.values(value))deepFreeze(v);Object.freeze(value);
 }return value;
};
/** Expects canonical opening keys; does not derive them from active club or manager league.
 * Non-resolvable runtime rows stay unknown; future integration must provide a verified
 * original source key, with a persistent person ID where available.
 */
export function createOpeningEvidenceIndex(records){
 const keys=multimap(records,r=>[r.key]);
 return Object.freeze({get: key => {
  const record=unique(keys.get(key));return record?deepFreeze(structuredClone(record)):null;
 },size:[...keys.values()].filter(s=>s.size===1).length});
}
