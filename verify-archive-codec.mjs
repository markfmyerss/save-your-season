import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {randomBytes} from "node:crypto";
const context=vm.createContext({TextEncoder,TextDecoder,btoa,atob,Uint8Array,Int32Array,WeakMap});
vm.runInContext(readFileSync(new URL("./career-archive-codec.js",import.meta.url),"utf8"),context);
const {archivePackBytes,archiveUnpackBytes,packCareerArchive,unpackCareerArchive}=context;
for(const array of [new Uint8Array(),new Uint8Array([1]),new Uint8Array(200000).fill(250),randomBytes(200000),new TextEncoder().encode("José · Šeško · 孙兴慜 · ⚽".repeat(10000))]){
 const out=archiveUnpackBytes(archivePackBytes(array),array.length);
 assert.deepEqual(Buffer.from(out),Buffer.from(array));
}
const matches=Array.from({length:380},(_,i)=>[String(i), "2028-08-12","Manchester United 3–1 Arsenal", [["Manchester United", i%25, (i+3)%25, 25,"25′"]], [["Manchester United",Array.from({length:11},(_,j)=>(i+j)%25),"4-3-3",[[14,5,63]]]]]);
let archive;
for(let year=2026;year<=2038;year++)archive={year,matches:matches.map(row=>[...row.slice(0,1),year+row[1].slice(4),...row.slice(2)]),players:[[1,"João João"],[2,"Šeško"]],prior:archive};
const packed=packCareerArchive(archive);
assert.equal(packed.codec,"history-lz1");
assert.equal(JSON.stringify(unpackCareerArchive(packed)),JSON.stringify(archive));
assert.equal(packCareerArchive(archive),packed,"immutable history reused");
assert.equal(packCareerArchive(unpackCareerArchive(packed)),packed,"loaded bytes reused");
assert.throws(()=>unpackCareerArchive({...packed,data:packed.data.slice(0,-12)}));
assert.throws(()=>unpackCareerArchive({...packed,checksum:"bad"}));
assert.throws(()=>unpackCareerArchive({...packed,size:1e9}));
assert.equal(unpackCareerArchive(archive),archive,"old raw archives accepted");
console.log("Archive compression, Unicode, random bytes, integrity checks and legacy formats passed", {raw:JSON.stringify(archive).length,packed:JSON.stringify(packed).length});
