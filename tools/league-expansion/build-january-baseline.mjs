// ESPN athlete IDs at each Portuguese and Dutch club on 1 January 2027, so later
// arrivals can be noticed. Built once from a captured cache directory; do not
// rebuild it later in the window, or arrivals made before that day are hidden.
import {readFile,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {monitorInputs,parseRoster} from "./monitor-january-rosters.mjs";
const [cache,out="data/league-expansion/january-baseline.json"]=process.argv.slice(2),date="2027-01-01";
if(!cache)throw Error("Usage: node tools/league-expansion/build-january-baseline.mjs CACHE_DIR [output]");
const {clubs,version}=await monitorInputs(date),snapshot={},snapshotSeasons={};
for(const c of [...clubs.values()].filter(c=>["por.1","ned.1"].includes(c.code)).sort((a,b)=>a.club.localeCompare(b.club))){
 snapshot[c.club]=parseRoster(JSON.parse(await readFile(join(cache,"roster-"+c.espnId+".json"),"utf8")),c).map(a=>String(a.id)).sort();
 snapshotSeasons[c.club]=c.season;
}
await writeFile(out,JSON.stringify({schema:1,profile:version,active:false,date,source:"ESPN squad lists read 1 January 2027, 18:03 UTC",snapshotSeasons,snapshot})+"\n");
console.log(Object.keys(snapshot).length+" clubs, "+Object.values(snapshot).flat().length+" listed players");
