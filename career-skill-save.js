// Compact, lossless seasonal skill profiles. Expanded legacy saves also load.
const skillSaveKeys=["pace","finishing","passing","vision","dribbling","crossing","defending","positioning","physicality","heading","stamina","composure"];
const skillSaveKeeperKeys=["reflexes","handling","positioning","distribution","aerialCommand","oneOnOnes"];
function packSkillProfiles(profiles){
 return Object.fromEntries(Object.entries(profiles).map(([id,p])=>{
  const keys=p.role==="GK"?skillSaveKeeperKeys:skillSaveKeys;
  if(Object.keys(p).length!==4||Object.keys(p.attributes??{}).length!==keys.length||!keys.every(k=>Number.isFinite(p.attributes[k])))return [id,p];
  return [id,[p.role,p.potential,p.reviewed,...keys.map(k=>p.attributes[k])]];
 }));
}
function unpackSkillProfiles(profiles,codec){
 if(codec===undefined)return profiles;
 if(codec!==1||!profiles||typeof profiles!=="object"||Array.isArray(profiles))throw Error("Unsupported career skill profiles");
 return Object.fromEntries(Object.entries(profiles).map(([id,p])=>{
  if(!Array.isArray(p)){if(!p||typeof p!=="object")throw Error("Invalid skill profile");return [id,p];}
  const [role,potential,reviewed,...values]=p,keys=role==="GK"?skillSaveKeeperKeys:skillSaveKeys;
  if(typeof role!=="string"||values.length!==keys.length||!values.every(v=>Number.isFinite(v)&&v>=1&&v<=99)||!(potential===null||Number.isFinite(potential))||!(reviewed===null||Number.isInteger(reviewed)))throw Error("Invalid skill profile");
  return [id,{role,attributes:Object.fromEntries(keys.map((k,i)=>[k,values[i]])),potential,reviewed}];
 }));
}
