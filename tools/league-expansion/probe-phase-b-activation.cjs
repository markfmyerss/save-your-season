'use strict';
// Phase B0, read only. Measures the current runtime and shows what breaks if a
// market league is simply relabelled "background". The relabelling happens in a
// temporary copy; nothing in this checkout is changed or activated.
//   node tools/league-expansion/probe-phase-b-activation.cjs SAVE.json [SAVE.json ...]
// Create saves with: P4_QA_OUTPUT=/tmp/save.json node verify-phase34-season.cjs
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),now='2026-12-30T18:00:00Z';
const {makeContext}=require(path.join(root,'verify-career-runtime.cjs'));
const files=process.argv.slice(2),short=e=>{const m=[...String(e.stack??e).matchAll(/(?:\w*Error): ([^\n]+)/g)].map(x=>x[1]);return m.at(-1)??String(e);};
const timed=f=>{const s=performance.now(),value=f();return {value,ms:Math.round(performance.now()-s)};};
const attempt=f=>{try{return f();}catch(e){return 'FAILS: '+short(e);}};
const openSave=(ctx,raw)=>{ctx.c.probeRaw=raw;return ctx.run('parseSeasonSave(probeRaw)');};

const temp=fs.mkdtempSync(path.join(os.tmpdir(),'phase-b-probe-'));
try{
  for(const name of fs.readdirSync(root))if(!['.git','league-world.js'].includes(name))fs.symlinkSync(path.join(root,name),path.join(temp,name));
  let source=fs.readFileSync(path.join(root,'league-world.js'),'utf8');
  for(const code of ['por.1','ned.1']){
    const next=source.replace('"'+code+'","market",true','"'+code+'","background",true');
    if(next===source)throw Error('Registry shape changed: '+code);
    source=next;
  }
  fs.writeFileSync(path.join(temp,'league-world.js'),source);

  const fresh=timed(()=>makeContext('Arsenal',true,null,root,now));
  const ctx=fresh.value;
  console.log('BASELINE new career load',fresh.ms+'ms','start',ctx.run('seasonOpening.startDate'),
    'leagues',ctx.run('worldActiveLeagues.length'),'playable clubs',ctx.run('careerClubs.length'),
    'background fixtures',ctx.run('careerWorld.current.reduce((n,r)=>n+r.ledger.days.length,0)'));
  const ledger=ctx.run('JSON.stringify(careerWorld.current.map(r=>[r.ledger.leagueId,JSON.stringify(r).length]))');
  console.log('BASELINE current ledger characters',ledger);
  for(const file of files){
    const raw=fs.readFileSync(file,'utf8'),parsed=timed(()=>openSave(ctx,raw)),save=parsed.value;
    const sections=Object.entries(JSON.parse(raw)).map(([k,v])=>[k,JSON.stringify(v)?.length??0]).sort((a,b)=>b[1]-a[1]).slice(0,5);
    console.log('BASELINE save',path.basename(file),'year',save.opening.year??2026,'catalogue',save.opening.p2OpeningCatalogue,
      'characters',raw.length,'parse',parsed.ms+'ms','largest',JSON.stringify(sections));
  }
  console.log('PROBE relabelled new career:',attempt(()=>{const c=makeContext('Arsenal',true,null,temp,now);return 'loads with '+c.run('careerWorld.current.length')+' background leagues';}));
  // Parse for real with the relabelled registry, using the save scripts the
  // club chooser loads. The same loader on the untouched registry is the control.
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const saveScripts=[...html.matchAll(/<script[^>]*src="([^"?]+)/g)].map(m=>m[1]).filter(f=>!f.startsWith('http'));
  const last=saveScripts.indexOf('career-clubs.js');
  const parserFor=dir=>{
    const c=vm.createContext({console,URLSearchParams,TextEncoder,TextDecoder,Intl,atob,btoa,localStorage:{getItem:()=>null,setItem(){},removeItem(){}}});
    c.window=c.self=c;vm.runInContext('const europeanScouting = [];',c); // inline in index.html
    for(const f of parserFiles)vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c,{filename:f});
    return raw=>{c.raw=raw;return vm.runInContext('(()=>{const s=parseSeasonSave(raw);return "opens, "+(1+s.world.current.length)+" leagues of "+worldActiveLeagues.length+" active";})()',c);};
  };
  const parserFiles=saveScripts.filter(f=>!/^(club-selection|season\.mjs|career-storage|touchline-ui)/.test(f));
  if(last<0)throw Error('Chooser no longer loads career-clubs.js');
  for(const [label,dir] of [['CONTROL unchanged registry',root],['PROBE relabelled registry',temp]]){
    const parse=attempt(()=>parserFor(dir));
    for(const file of files)console.log(label,path.basename(file)+':',typeof parse==='string'?parse:attempt(()=>parse(fs.readFileSync(file,'utf8'))));
  }
}finally{fs.rmSync(temp,{recursive:true,force:true});}
