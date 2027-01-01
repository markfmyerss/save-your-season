'use strict';
// Second pass over the players build-expansion-positions.cjs leaves without a role.
//   node tools/league-expansion/build-lineup-positions.cjs players.csv LINEUP_DIR
// 1. Transfermarkt names a role in a neighbouring line: use the same flank in the
//    released line (left winger listed as MID = LM).
// 2. Otherwise ESPN's starting line-ups, 2026/27 in Portugal and the Netherlands and
//    2026 in MLS. What each formation slot means is learned from players whose role
//    is already sourced. Needs 3 starts, most of them in the released line, and a
//    clear lead; a wide midfielder needs 5 starts mostly on that flank.
// Nobody's released line or rating changes. Everyone else stays cover in his line.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),[csvFile,lineups]=process.argv.slice(2);
if(!lineups)throw Error('Usage: build-lineup-positions.cjs players.csv LINEUP_DIR');
const read=(file,name)=>{const c=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(root,file),'utf8')+';globalThis.out='+name,c);return JSON.parse(JSON.stringify(c.out));};
const release=read('expansion-release.js','expansionRelease'),sourced=read('scouting/expansion-positions.js','expansionPrimaryPositions');
const fold=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const line={CB:'DEF',LB:'DEF',RB:'DEF',DM:'MID',CM:'MID',AM:'MID',LM:'MID',RM:'MID',LW:'FWD',RW:'FWD',ST:'FWD'},roles=Object.keys(line);
const neighbour={'MID|Left Winger':'LM','MID|Right Winger':'RM','MID|Second Striker':'AM','FWD|Left Midfield':'LW','FWD|Right Midfield':'RW','FWD|Second Striker':'ST'};
const transfermarkt=new Map();
for(const row of fs.readFileSync(csvFile,'utf8').split('\n')){const id=/^"(\d+)"/.exec(row)?.[1],sub=/"(Left Winger|Right Winger|Second Striker|Left Midfield|Right Midfield)",/.exec(row)?.[1];if(id&&sub)transfermarkt.set(id,sub);}
const people=JSON.parse(fs.readFileSync(path.join(root,'data/league-expansion/identity-reconciliation-a2d.json'),'utf8')).people;
const espn=new Map(people.map(p=>[p.personKey,(p.espnIds??[]).map(String)])),starts=new Map(),names=new Map();
for(const league of ['por.1','ned.1','usa.1'])for(const [,,,id,name,slot,formation] of JSON.parse(fs.readFileSync(path.join(lineups,league+'.json'),'utf8'))){
  if(slot==='G')continue;
  if(!starts.has(id))starts.set(id,[]);starts.get(id).push(formation+'|'+slot);
  const k=fold(name);if(!names.has(k))names.set(k,new Set());names.get(k).add(id);
}
const players=Object.entries(release.additionalMarketClubs).flatMap(([league,clubs])=>clubs.flatMap(club=>release.externalPatch.clubs[club].filter(p=>p.position!=='GK').map(p=>{
  let ids=[...new Set([...(p.key.startsWith('exp:espn:')?[p.key.slice(9)]:[]),...(espn.get(p.key)??[])])].filter(id=>starts.has(id)),byId=ids.length>0;
  if(!byId){const hit=new Set([p.name,...p.aliases].flatMap(n=>[...(names.get(fold(n))??[])]));if(hit.size===1)ids=[...hit];}
  return {league,club,p,known:p.tm?sourced[p.tm]:undefined,byId,starts:ids.flatMap(id=>starts.get(id))};
})));
const slots=new Map(),learn=(x,w)=>{for(const s of x.starts){if(!slots.has(s))slots.set(s,Object.fromEntries(roles.map(r=>[r,0])));slots.get(s)[x.known]+=w;}};
const teachers=players.filter(x=>x.known&&x.byId);teachers.forEach(x=>learn(x,1));
function shares(x){
  const score=Object.fromEntries(roles.map(r=>[r,0]));
  for(const s of x.starts){const t=slots.get(s),n=t?Object.values(t).reduce((a,b)=>a+b,0):0;if(n>=5)for(const r of roles)score[r]+=t[r]/n;}
  const total=Object.values(score).reduce((a,b)=>a+b,0);if(!total)return null;
  for(const r of roles)score[r]/=total;return score;
}
function infer(x){
  if(x.starts.length<3)return null;
  const s=shares(x);if(!s)return null;
  const own=roles.filter(r=>line[r]===x.p.position).sort((a,b)=>s[b]-s[a]),inside=own.reduce((n,r)=>n+s[r],0);
  if(inside>=.5)return (s[own[0]]-s[own[1]])/inside>=.1?{role:own[0],share:s[own[0]]}:null;
  if(x.p.position==='MID'&&x.starts.length>=5)for(const [role,wing,back] of [['LM','LW','LB'],['RM','RW','RB']])
    if(roles.every(r=>s[r]<=s[wing])&&s[wing]>s[back])return {role,share:s[wing],wide:true};
  return null;
}
// Hold each known player out in turn.
const natural=(a,b)=>a===b||['LWRW','RWLW','CMDM','DMCM'].includes(a+b);let tested=0,exact=0,fits=0;
for(const x of teachers){learn(x,-1);const g=infer(x);learn(x,1);if(g&&!g.wide){tested++;exact+=g.role===x.known;fits+=natural(g.role,x.known);}}
const result={},evidence=[],summary={};
for(const x of players){
  if(x.known||!['DEF','MID','FWD'].includes(x.p.expansion.role))continue;
  const n=summary[x.league]??={players:0,transfermarkt:0,lineups:0,unresolved:0};n.players++;
  const near=x.p.tm?neighbour[x.p.position+'|'+transfermarkt.get(String(x.p.tm))]:null,g=near?{role:near}:infer(x);
  if(!g){n.unresolved++;evidence.push([x.p.key,x.p.name,x.club,x.p.position,null,x.starts.length]);continue;}
  if(line[g.role]!==x.p.position)throw Error('Line changed '+x.p.key);
  result[x.p.key]=g.role;n[near?'transfermarkt':'lineups']++;
  evidence.push([x.p.key,x.p.name,x.club,x.p.position,g.role,x.starts.length,near?'transfermarkt '+transfermarkt.get(String(x.p.tm)):'lineups '+g.share.toFixed(2)]);
}
const report={generatedFrom:'ESPN match reports to 1 January 2027; Transfermarkt Datasets players.csv',heldOut:{tested,exact:+(exact/tested).toFixed(3),exactOrNaturalSecondRole:+(fits/tested).toFixed(3)},summary,players:evidence};
fs.writeFileSync(path.join(__dirname,'lineup-position-evidence.json'),JSON.stringify(report,null,0).replaceAll('],[','],\n[')+'\n');
const file=path.join(root,'scouting/expansion-positions.js'),base=fs.readFileSync(file,'utf8').split('// Second pass')[0];
fs.writeFileSync(file,base+'// Second pass by tools/league-expansion/build-lineup-positions.cjs. Keyed by release key.\nconst expansionLineupPositions = '+JSON.stringify(result)+';\n');
console.log(JSON.stringify(report.heldOut),JSON.stringify(summary),Object.keys(result).length);
