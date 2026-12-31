// API-Football transfer rows -> dated, typed moves between known clubs.
// Pure functions: no network, no files. Anything unclear returns a reason to
// hold; nothing here confirms a deal, which still needs both ESPN rosters.
const fold=s=>String(s??"").replace(/[øØ]/g,"o").replace(/[łŁ]/g,"l").replace(/[đĐ]/g,"d").replace(/[ıİ]/g,"i").replace(/ß/g,"ss").replace(/[æÆ]/g,"ae").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
export const nameTokens=s=>fold(s).replace(/['’`]/g,"").replace(/[^a-z0-9.]+/g," ").replace(/\./g,". ").trim().split(/\s+/).filter(Boolean);
const plain=t=>t.replace(/\./g,"");
// "E. Martínez" matches Emiliano Martínez; full names may omit middle names.
export function sameName(provider,names){
 const a=nameTokens(provider);if(!a.length)return false;
 return names.some(name=>{
  const b=nameTokens(name).map(plain).filter(Boolean);if(!b.length)return false;
  if(a.map(plain).join("")===b.join(""))return true;
  if(/^[a-z]\.$/.test(a[0])&&a.length>1){
   const rest=a.slice(1).map(plain).filter(t=>t.length>1);
   return rest.length>0&&b.length>1&&b[0][0]===a[0][0]&&rest.every(t=>b.slice(1).includes(t));
  }
  const x=a.map(plain),shared=x.filter(t=>t.length>1&&b.includes(t)).length;
  return shared>=2&&(shared===x.length||shared===b.length)||x.length===1&&x[0].length>3&&b.includes(x[0]);
 });
}
const kinds=type=>{
 const t=fold(type).trim();
 if(t==="loan")return "loan";
 if(t==="return from loan"||t==="back from loan"||t==="end of loan")return "recall";
 if(t==="free agent"||t==="free"||t==="free transfer")return "free";
 if(t==="transfer"||/^[€£$]\s*\d/.test(t))return "permanent";
 return null;
};
const day=/^\d{4}-\d{2}-\d{2}$/;
export function movesFrom(response,since){
 return (response??[]).flatMap(p=>(p.transfers??[]).filter(m=>day.test(m.date??"")&&m.date>=since).map(m=>({
  date:m.date,playerId:p.player?.id??null,name:p.player?.name??"",from:m.teams?.out?.id??null,fromName:m.teams?.out?.name??null,to:m.teams?.in?.id??null,toName:m.teams?.in?.name??null,type:m.type??null,kind:kinds(m.type)})));
}
const gap=(a,b)=>Math.abs(Date.parse(a)-Date.parse(b))/864e5;
// people = catalogue names registered at the origin club, including the target.
export function classifyMove({names,others=[],fromId,toId,moves,opens}){
 const route=moves.filter(m=>m.from===fromId&&m.to===toId&&sameName(m.name,names));
 if(!route.length)return {hold:"Transfer source has no matching move yet"};
 if(new Set(route.map(m=>m.playerId)).size!==1)return {hold:"More than one source player matches this name and route"};
 if(others.some(o=>sameName(route[0].name,o)))return {hold:"Source name also matches another player at the origin club"};
 // The source often repeats one deal a few days apart. Keep the latest cluster.
 const sorted=[...route].sort((a,b)=>a.date.localeCompare(b.date)),last=sorted.at(-1).date;
 const cluster=sorted.filter(m=>gap(m.date,last)<=45),types=new Set(cluster.map(m=>m.kind));
 if(types.has(null)||types.size!==1)return {hold:"Transfer type is missing or conflicting in the source"};
 // Dates can be recorded a day early, so a 1 January move may read 31 December.
 // Registration cannot precede the window opening.
 return {kind:cluster[0].kind,effective:last<opens?opens:last,sourceDate:last,name:cluster[0].name,repeats:cluster.length};
}
