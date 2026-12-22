// Completed-season history is immutable. Pack it once, losslessly, so routine
// saves do not repeat the compression work or discard historical match detail.
// This is deliberately independent of the save schema and accepts legacy JSON.
const legacyArchivePackingVersion="history-lz1";
const archivePackingVersion = "history-lz2";
const archivePackingLimit = 32 * 1024 * 1024;
const packedArchiveCache = new WeakMap();
function archiveChecksum(bytes){
  let hash=2166136261;
  for(const byte of bytes)hash=Math.imul(hash^byte,16777619);
  return (hash>>>0).toString(16);
}
function archiveBase64(bytes){
  let binary="";
  for(let start=0;start<bytes.length;start+=8192)
    binary+=String.fromCharCode(...bytes.subarray(start,start+8192));
  return btoa(binary);
}
// A BMP-only alphabet stores 15 bits per code unit; base64 needs 6 bits.
// The byte length is carried separately so the trailing partial unit is exact.
function archiveCompactText(bytes){
  let buffer=0,bits=0;const chunks=[],part=[];
  for(const byte of bytes){
    buffer=(buffer<<8)|byte;bits+=8;
    if(bits>=15){bits-=15;part.push(0x3000+((buffer>>>bits)&32767));buffer&=(1<<bits)-1;}
    if(part.length>=8192){chunks.push(String.fromCharCode(...part));part.length=0;}
  }
  if(bits)part.push(0x3000+(buffer<<(15-bits)));
  if(part.length)chunks.push(String.fromCharCode(...part));
  return chunks.join("");
}
function archiveReadCompactText(data,length){
  if(!Number.isInteger(length)||length<0||length>archivePackingLimit*2||data.length!==Math.ceil(length*8/15))
    throw Error("Invalid compact career data length");
  let buffer=0,bits=0,index=0;const bytes=new Uint8Array(length);
  for(let i=0;i<data.length;i++){
    const code=data.charCodeAt(i)-0x3000;
    if(code<0||code>32767)throw Error("Invalid compact career alphabet");
    buffer=(buffer<<15)|code;bits+=15;
    while(bits>=8&&index<length){bits-=8;bytes[index++]=(buffer>>>bits)&255;}
    buffer&=(1<<bits)-1;
  }
  if(index!==length||buffer!==0)throw Error("Incomplete compact career data");
  return bytes;
}
function packCareerData(codec,bytes){
  const packed=archivePackBytes(bytes);
  return {codec,size:bytes.length,packedSize:packed.length,checksum:archiveChecksum(bytes),data:archiveCompactText(packed)};
}
function unpackCareerData(record,legacyCodec){
  const packed=record.codec===legacyCodec?Uint8Array.from(atob(record.data),ch=>ch.charCodeAt(0)):
    archiveReadCompactText(record.data,record.packedSize);
  const bytes=archiveUnpackBytes(packed,record.size);
  if(archiveChecksum(bytes)!==record.checksum)throw Error("Career history integrity check failed");
  return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
}
function archivePackBytes(bytes){
  const last=new Int32Array(65536);last.fill(-1);
  const result=[];
  const hash=i=>(Math.imul(bytes[i],251)+Math.imul(bytes[i+1],31)+Math.imul(bytes[i+2],8191)+bytes[i+3])&65535;
  let i=0,literal=0;
  const flush=end=>{
    while(literal<end){
      const count=Math.min(128,end-literal);
      result.push(count-1);
      for(let p=0;p<count;p++)result.push(bytes[literal+p]);
      literal+=count;
    }
  };
  while(i+3<bytes.length){
    const key=hash(i),previous=last[key];last[key]=i;
    const distance=i-previous;
    let length=0;
    if(previous>=0&&distance<=65535){
      const max=Math.min(131,bytes.length-i);
      while(length<max&&bytes[previous+length]===bytes[i+length])length++;
    }
    if(length>=4){
      flush(i);
      result.push(128+length-4,distance&255,distance>>>8);
      for(let p=i+1;p<i+length&&p+3<bytes.length;p++)last[hash(p)]=p;
      i+=length;literal=i;
    }else i++;
  }
  flush(bytes.length);
  return Uint8Array.from(result);
}
function archiveUnpackBytes(packed,size){
  if(!Number.isInteger(size)||size<0||size>archivePackingLimit)throw Error("Invalid career history size");
  const out=new Uint8Array(size);
  let read=0,write=0;
  while(read<packed.length){
    const token=packed[read++];
    if(token<128){
      const count=token+1;
      if(read+count>packed.length||write+count>size)throw Error("Incomplete career history");
      out.set(packed.subarray(read,read+count),write);read+=count;write+=count;
    }else{
      const count=(token&127)+4;
      if(read+2>packed.length||write+count>size)throw Error("Invalid career history token");
      const distance=packed[read++]|(packed[read++]<<8);
      if(distance<1||distance>write)throw Error("Invalid career history reference");
      for(let i=0;i<count;i++){out[write]=out[write-distance];write++;}
    }
  }
  if(write!==size)throw Error("Incomplete career history");
  return out;
}
function packCareerArchive(archive){
  if(!archive)return undefined;
  const cached=packedArchiveCache.get(archive);if(cached)return cached;
  const json=JSON.stringify(archive),bytes=new TextEncoder().encode(json);
  if(bytes.length>archivePackingLimit)throw Error("Career history exceeds the supported size");
  const packed=packCareerData(archivePackingVersion,bytes);
  const stored=JSON.stringify(packed).length<json.length?packed:archive;
  packedArchiveCache.set(archive,stored);
  return stored;
}
function unpackCareerArchive(archive){
  if(archive==null||archive.codec===undefined)return archive;
  if(![archivePackingVersion,legacyArchivePackingVersion].includes(archive.codec)||typeof archive.data!=="string"||archive.data.length>archivePackingLimit*2)
    throw Error("Unsupported career history");
  const decoded=JSON.parse(unpackCareerData(archive,legacyArchivePackingVersion));
  if(!decoded||!Number.isInteger(decoded.year)||!Array.isArray(decoded.matches))throw Error("Invalid career history");
  if(archive.codec===archivePackingVersion)packedArchiveCache.set(decoded,archive);
  return decoded;
}

// Large, mutable sections are independently encoded. A section that has not
// changed since the previous autosave reuses its compressed bytes, including
// when the match clock ticks but rosters and historical results are unchanged.
const legacyCareerSectionCodec="career-section-lz1";
const careerSectionCodec="career-section-lz2";
const careerSectionKeys=["opening","league","transfers","development","fitness","availability","generations"];
const careerSectionCache=new Map();
function packCareerSection(key,value){
  if(!value||value.codec===careerSectionCodec)return value;
  if(value.codec===legacyCareerSectionCodec)value=unpackCareerSection(key,value);
  const json=JSON.stringify(value);
  if(json.length<64000)return value;
  const cached=careerSectionCache.get(key);
  if(cached?.json===json)return cached.value;
  const bytes=new TextEncoder().encode(json);
  if(bytes.length>archivePackingLimit)throw Error("Career section exceeds supported size");
  const packed=packCareerData(careerSectionCodec,bytes);
  const stored=JSON.stringify(packed).length<json.length?packed:value;
  // Cache only encoded sections, never a mutable original object.
  if(stored===packed)careerSectionCache.set(key,{json,value:packed});else careerSectionCache.delete(key);
  return stored;
}
function unpackCareerSection(key,value){
  if(value?.codec===undefined)return value;
  if(![careerSectionCodec,legacyCareerSectionCodec].includes(value.codec)||typeof value.data!=="string"||value.data.length>archivePackingLimit*2)
    throw Error("Unsupported career save section");
  const json=unpackCareerData(value,legacyCareerSectionCodec),decoded=JSON.parse(json);
  if(!decoded||typeof decoded!=="object"||Array.isArray(decoded))throw Error("Invalid career save section");
  if(value.codec===careerSectionCodec)careerSectionCache.set(key,{json,value});
  return decoded;
}
function packCareerSaveSections(save){
  return {...save,...Object.fromEntries(careerSectionKeys.filter(key=>Object.hasOwn(save,key)).map(key=>[key,packCareerSection(key,save[key])]))};
}
function unpackCareerSaveSections(save){
  const fields=[save?.archive,...careerSectionKeys.map(key=>save?.[key])];
  const declared=fields.reduce((sum,x)=>sum+(x?.codec&&Number.isFinite(x.size)?x.size:0),0);
  if(declared>archivePackingLimit*2)throw Error("Career exceeds the supported decoded size");
  return {...save,...Object.fromEntries(careerSectionKeys.filter(key=>Object.hasOwn(save,key)).map(key=>[key,unpackCareerSection(key,save[key])]))};
}

// V7 writes completed seasons independently instead of compressing one growing
// recursive history. Legacy recursive lz1/lz2 records remain readable.
const careerArchiveChunksCodec="history-chunks-v1";
const careerArchiveYearCache=new WeakMap();
const careerHistoryChunkLimit=20;
const careerDecodedHistoryLimit=256*1024*1024;
function packCareerArchiveYears(archive){
  if(!archive)return undefined;
  const chunks=[], seen=new Set();
  for(let node=archive;node;node=node.prior){
    if(chunks.length>=careerHistoryChunkLimit||seen.has(node)||!Number.isInteger(node.year))throw Error("Invalid career archive chain");
    seen.add(node);
    let packed=careerArchiveYearCache.get(node);
    if(!packed){
      const {prior,...year}=node,bytes=new TextEncoder().encode(JSON.stringify(year));
      if(bytes.length>archivePackingLimit)throw Error("Completed season exceeds the supported size");
      packed=packCareerData(archivePackingVersion,bytes);
      careerArchiveYearCache.set(node,packed);
    }
    chunks.push(packed);
  }
  const stored={codec:careerArchiveChunksCodec,chunks};
  validateHistoryChunks(chunks,careerHistoryChunkLimit);
  return stored;
}
function validateHistoryChunks(chunks,max){
  if(!Array.isArray(chunks)||chunks.length>max||chunks.some(c=>!c||!Number.isInteger(c.size)||c.size<0||c.size>archivePackingLimit||typeof c.data!=="string"||c.data.length>archivePackingLimit*2)||chunks.reduce((n,c)=>n+c.size,0)>careerDecodedHistoryLimit)throw Error("Invalid career history chunks");
}
function unpackCareerArchiveYears(record){
  if(record?.codec!==careerArchiveChunksCodec)return unpackCareerArchive(record);
  validateHistoryChunks(record.chunks,careerHistoryChunkLimit);
  let prior,yearAfter=Infinity;const years=[];
  for(const chunk of record.chunks){
    if(chunk.codec!==archivePackingVersion)throw Error("Unsupported archive chunk");
    const year=JSON.parse(unpackCareerData(chunk,legacyArchivePackingVersion));
    if(!year||!Number.isInteger(year.year)||year.year>=yearAfter||!Array.isArray(year.matches)||Object.hasOwn(year,"prior"))throw Error("Invalid archive year");
    yearAfter=year.year;years.push(year);
  }
  for(let i=record.chunks.length-1;i>=0;i--){
    const chunk=record.chunks[i],year=years[i];
    const node=prior?{...year,prior}:year;
    careerArchiveYearCache.set(node,chunk);prior=node;
  }
  return prior;
}
const worldHistoryChunkCodec="world-history-chunks-v1";
const worldHistoryChunkCache=new WeakMap();
function packWorldHistoryChunks(records){
  const chunks=records.map(record=>{
    let packed=worldHistoryChunkCache.get(record);
    if(!packed){const bytes=new TextEncoder().encode(JSON.stringify(record));if(bytes.length>archivePackingLimit)throw Error("World history year too large");packed=packCareerData(careerSectionCodec,bytes);worldHistoryChunkCache.set(record,packed);}
    return packed;
  });
  validateHistoryChunks(chunks,140);
  return {codec:worldHistoryChunkCodec,chunks};
}
function unpackWorldHistoryChunks(value){
  if(value?.codec!==worldHistoryChunkCodec)return unpackCareerSection("world-history",value)?.records;
  validateHistoryChunks(value.chunks,140);
  return value.chunks.map(chunk=>{
    if(chunk.codec!==careerSectionCodec)throw Error("Unsupported world history chunk");
    const record=JSON.parse(unpackCareerData(chunk,legacyCareerSectionCodec));
    if(!record||typeof record!=="object"||Array.isArray(record))throw Error("Invalid world history record");
    worldHistoryChunkCache.set(record,chunk);
    return record;
  });
}
