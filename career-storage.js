// Career payload and lightweight library index share one atomic transaction.
// The legacy namespace determines the database: trials never read production.
const careerDatabaseName = legacySaveKey + ":durable-v1";
const careerBackupLimit = 96 * 1024 * 1024;
let careerDatabasePromise;
class CareerConflictError extends Error {
  constructor(){super("This career changed in another tab. Reopen it from My Saves.");this.name="CareerConflictError";}
}
function careerDatabase(){
  if(careerDatabasePromise)return careerDatabasePromise;
  careerDatabasePromise=new Promise((resolve,reject)=>{
    let request;
    try{request=indexedDB.open(careerDatabaseName,1);}catch(error){reject(error);return;}
    let abandoned=false;
    request.onupgradeneeded=()=>{
      request.result.createObjectStore("careers",{keyPath:"id"});
      request.result.createObjectStore("payloads",{keyPath:"id"});
    };
    request.onblocked=()=>{abandoned=true;reject(Error("Career storage is blocked by another tab"));};
    request.onerror=()=>reject(request.error??Error("Cannot open career storage"));
    request.onsuccess=()=>{
      const db=request.result;
      if(abandoned){db.close();return;}
      db.onversionchange=()=>{db.close();careerDatabasePromise=undefined;};
      resolve(db);
    };
  });
  careerDatabasePromise.catch(()=>{careerDatabasePromise=undefined;});
  return careerDatabasePromise;
}
function careerTransaction(db,mode,work){
  return new Promise((resolve,reject)=>{
    let tx,answer,failure;
    try{
      const names=["careers","payloads"];
      if(mode==="readwrite"){
        try{tx=db.transaction(names,mode,{durability:"strict"});}catch{tx=db.transaction(names,mode);}
      }else tx=db.transaction(names,mode);
      tx.oncomplete=()=>resolve(answer);
      tx.onabort=()=>reject(failure??tx.error??Error("Career transaction aborted"));
      tx.onerror=()=>{}; // request errors abort the transaction by default
      const fail=error=>{failure=error;try{tx.abort();}catch{reject(error);}};
      work(tx.objectStore("careers"),tx.objectStore("payloads"),v=>{answer=v;},fail);
    }catch(error){try{tx?.abort();}catch{}reject(error);}
  });
}
async function listCareerRecords(){
  const db=await careerDatabase();
  return careerTransaction(db,"readonly",(index,_payload,done)=>{const q=index.getAll();q.onsuccess=()=>done(q.result);});
}
async function getCareerRecord(id){
  if(!validCareerId(id))throw Error("Invalid career identity");
  const db=await careerDatabase();
  return careerTransaction(db,"readonly",(index,payload,done,fail)=>{
    const q=index.get(id);
    q.onsuccess=()=>{
      const meta=q.result, p=payload.get(id);
      p.onsuccess=()=>{
        const body=p.result;
        if(!meta&&!body){done(null);return;}
        if(!meta||!body||body.revision!==meta.revision||typeof body.raw!=="string"||!Array.isArray(body.shortlist)){fail(Error("Incomplete career record"));return;}
        done({...meta,raw:body.raw,shortlist:body.shortlist});
      };
    };
  });
}
function careerMetadata(save){
  return {club:save.managedClub??originalManagedClub,date:save.clock.date,complete:save.clock.atEnd,savedAt:Number(save.savedAt)||0};
}
function validateCareerShortlist(items){
  if(!Array.isArray(items)||items.length>100000||items.some(x=>typeof x!=="string"||x.length>4096))throw Error("Invalid shortlist");
  return [...new Set(items)];
}
async function commitCareerRecord(id,expectedRevision,raw,shortlist,meta){
  if(!validCareerId(id)||typeof raw!=="string"||raw.length>careerBackupLimit)throw Error("Invalid career payload");
  shortlist=validateCareerShortlist(shortlist);
  const db=await careerDatabase(),revision=crypto.randomUUID();
  const entry={id,revision,...meta};
  return careerTransaction(db,"readwrite",(index,payload,done,fail)=>{
    const q=index.get(id);
    q.onsuccess=()=>{
      if((q.result?.revision??null)!==expectedRevision){fail(new CareerConflictError());return;}
      try{payload.put({id,revision,raw,shortlist});index.put(entry);done({...entry,raw,shortlist});}catch(error){fail(error);}
    };
  });
}
async function removeCareerRecord(id,revision){
  const db=await careerDatabase();
  return careerTransaction(db,"readwrite",(index,payload,done,fail)=>{
    const q=index.get(id);
    q.onsuccess=()=>{
      if(!q.result||q.result.revision!==revision){fail(new CareerConflictError());return;}
      try{index.delete(id);payload.delete(id);done(true);}catch(error){fail(error);}
    };
  });
}
function legacyCareerRaw(id){
  try{return localStorage.getItem(careerStorageKey(id));}catch{return null;}
}
function readLegacyCareer(id,raw=legacyCareerRaw(id)){
  if(raw===null)return null;
  const save=parseSeasonSave(raw),meta=careerMetadata(save);
  const listRaw=localStorage.getItem(shortlistKey(id,meta.club));
  const shortlist=validateCareerShortlist(JSON.parse(listRaw??"[]"));
  return {id,raw,listRaw,shortlist,...meta};
}
function cleanLegacyCareer(record){
  // Never remove a changed source. An interrupted cleanup leaves a recoverable
  // copy rather than risking data loss. Changed legacy copies remain visible.
  try{
    const key=careerStorageKey(record.id),listKey=shortlistKey(record.id,record.club);
    if(localStorage.getItem(key)!==record.raw||localStorage.getItem(listKey)!==record.listRaw)return false;
    localStorage.removeItem(key);
    localStorage.removeItem(listKey);
    return true;
  }catch{return false;}
}
async function openStoredCareer(id){
  let record=await getCareerRecord(id);
  if(record)return {...record,decodedSave:parseSeasonSave(record.raw)};
  const legacy=readLegacyCareer(id);
  if(!legacy)return null;
  try{record=await commitCareerRecord(id,null,legacy.raw,legacy.shortlist,careerMetadata({managedClub:legacy.club,clock:{date:legacy.date,atEnd:legacy.complete},savedAt:legacy.savedAt}));}
  catch(error){
    if(error.name!=="CareerConflictError")throw error;
    record=await getCareerRecord(id);
    if(!record)throw error;
    parseSeasonSave(record.raw);
  }
  // A racing migration may have committed a different snapshot. Keep ours
  // untouched in that case; it can be exported from My Saves.
  if(record.raw===legacy.raw&&JSON.stringify(record.shortlist)===JSON.stringify(legacy.shortlist))cleanLegacyCareer(legacy);
  return {...record,decodedSave:parseSeasonSave(record.raw)};
}
function downloadCareerPayload(raw,shortlist,filename){
  const payload={format:"save-your-season-career",version:1,exportedAt:new Date().toISOString(),save:JSON.parse(raw),shortlist};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download=filename;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
