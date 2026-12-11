import {readFile,writeFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
const local=name=>new URL(name,import.meta.url);
const market=runInNewContext((await readFile(local("market-values.js"),"utf8"))+"\n"+
  (await readFile(local("transfer-history.js"),"utf8"))+"\n({marketCsvRows,marketValueSource,moveClub,valuationKey})",{
  normalize:text=>String(text??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase(),
});
async function source(path,url){
  if(path)return readFile(path,"utf8");
  const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error("Loan source HTTP "+r.status);return r.text();
}
const [p,t]=await Promise.all([source(process.argv[2],market.marketValueSource),source(process.argv[3],new URL("transfers.csv",market.marketValueSource))]);
const players=market.marketCsvRows(p,["team","tm_id","full_name","date_of_birth"]);
const transfers=market.marketCsvRows(t,["tm_id","saison_id","fee_type","from_club","to_club","transfer_id"]);
const byId=new Map(players.filter(p=>p.tm_id&&p.team).map(p=>[String(Number(p.tm_id)),p]));
const loans=[];
for(const r of transfers){
  if(r.saison_id!=="2026"||!["loan","loan_fee"].includes(r.fee_type)||!r.tm_id||!r.from_club||!r.to_club)continue;
  const id=String(Number(r.tm_id)),player=byId.get(id);
  if(!player||market.moveClub(player.team)!==market.moveClub(r.to_club))continue;
  const superseded=transfers.some(other=>String(Number(other.tm_id))===id&&other.saison_id==="2026"
    &&market.moveClub(other.to_club)===market.moveClub(r.to_club)&&["permanent","free"].includes(other.fee_type)
    &&Number(other.transfer_id)>Number(r.transfer_id));
  if(superseded||loans.some(x=>x.transfermarktId===id))continue;
  loans.push({transfermarktId:id,name:r.player_name,borrower:player.team,parent:r.from_club,expiry:"2027-06-30",estimatedExpiry:true});
}
if(players.length<300||transfers.filter(r=>r.saison_id==="2026").length<100)throw Error("Unexpectedly incomplete Premier League source data.");
loans.sort((a,b)=>a.borrower.localeCompare(b.borrower)||a.name.localeCompare(b.name));
await writeFile(local("premier-starting-loans.js"),"// Generated from pl-catalogue verified current-club loan records. Season-end dates are game defaults when not provided.\nconst premierStartingLoans = "+JSON.stringify(loans)+";\n");
console.log(loans.length+" current Premier League loans matched to opening squads.");
