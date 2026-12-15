// Completed-season history is immutable. Pack it once, losslessly, so routine
// saves do not repeat the compression work or discard historical match detail.
// This is deliberately independent of the save schema and accepts legacy JSON.
const archivePackingVersion = "history-lz1";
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
  const packed={codec:archivePackingVersion,size:bytes.length,checksum:archiveChecksum(bytes),data:archiveBase64(archivePackBytes(bytes))};
  const stored=JSON.stringify(packed).length<json.length?packed:archive;
  packedArchiveCache.set(archive,stored);
  return stored;
}
function unpackCareerArchive(archive){
  if(archive==null||archive.codec===undefined)return archive;
  if(archive.codec!==archivePackingVersion||typeof archive.data!=="string"||archive.data.length>archivePackingLimit*2)
    throw Error("Unsupported career history");
  const packed=Uint8Array.from(atob(archive.data),ch=>ch.charCodeAt(0));
  const bytes=archiveUnpackBytes(packed,archive.size);
  if(archiveChecksum(bytes)!==archive.checksum)throw Error("Career history integrity check failed");
  const decoded=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  if(!decoded||!Number.isInteger(decoded.year)||!Array.isArray(decoded.matches))throw Error("Invalid career history");
  packedArchiveCache.set(decoded,archive);
  return decoded;
}
