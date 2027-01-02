'use strict';
// Comparison copies of older main need the approved position fix (1 January 2027,
// existing careers included) and the step-up limit that came with it, so only
// other differences can show.
//   node tools/league-expansion/overlay-position-fix.cjs BASELINE_DIR
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),dir=path.resolve(process.argv[2]??root);
if(dir===root)throw Error('Name a separate comparison copy');
const strip=s=>s.replace(/\/\/ Portuguese, Dutch and MLS rows were released[\s\S]*?\n}\n/,'').replace('=> statedPrimaryPosition(player)','=> player.primaryPosition');
const now=fs.readFileSync(path.join(root,'team-sheet.js'),'utf8'),old=fs.readFileSync(path.join(dir,'team-sheet.js'),'utf8');
if(strip(now)!==strip(old))throw Error('team-sheet.js differs by more than the position fix');
fs.copyFileSync(path.join(root,'team-sheet.js'),path.join(dir,'team-sheet.js'));
fs.copyFileSync(path.join(root,'scouting/expansion-positions.js'),path.join(dir,'scouting/expansion-positions.js'));
const file=path.join(dir,'career.html'),html=fs.readFileSync(file,'utf8');
if(!html.includes('scouting/expansion-positions.js')){
  const next=html.replace(/"scouting\/primary-positions\.js[^"]*"/,m=>m+', "scouting/expansion-positions.js?v=c1"');
  if(next===html)throw Error('Script list changed');
  fs.writeFileSync(file,next);
}
const put=(name,change)=>{const target=path.join(dir,name),before=fs.readFileSync(target,'utf8'),after=change(before,fs.readFileSync(path.join(root,name),'utf8'));
  if(after===before)throw Error(name+' did not take the approved change');fs.writeFileSync(target,after);};
if(!fs.readFileSync(path.join(dir,'transfer-offers.js'),'utf8').includes('stepUpCeilingReached')){
  put('transfer-offers.js',(old,now)=>{const from=now.indexOf('// Moves and open bids from Portugal'),line='  if(stepUpCeilingReached(seller,ctx.club))return null;\n',start='function recruitmentScore(player,seller,ctx,kind="sale"){\n';
    const block=now.slice(from,now.indexOf(start));if(from<0||!block||!now.includes(start+line))throw Error('Step-up limit moved');return old.replace(start,()=>block+start+line);});
  put('market-expansion-policy.js',(old,now)=>old.replace('    perRun:{summer:6,january:3},',()=>/    \/\/ Every computer-club route[\s\S]*?perRun:\{summer:6,january:3\},/.exec(now)[0]));
}
// Buying clubs' own windows (P1B, 1 January 2027), also approved for existing careers.
if(!fs.readFileSync(path.join(dir,'transfer-offers.js'),'utf8').includes('function receivingWindowOpen')){
  const git=require('node:child_process').execFileSync,copy=name=>fs.copyFileSync(path.join(root,name),path.join(dir,name));
  // These two are copied whole, so they must not have differed before that change.
  for(const name of ['competitive-bids.js','outgoing.js']){
    if(fs.readFileSync(path.join(dir,name),'utf8')!==git('git',['show','6a45c20:'+name],{cwd:root,encoding:'utf8',maxBuffer:3e7}))throw Error(name+' differs by more than the window check');
    copy(name);}
  // P2D gives promoted clubs extra squad room from their own summer on. Older copies have only the ordinary limit.
  {const file=path.join(dir,'competitive-bids.js');let n=0;
    const next=fs.readFileSync(file,'utf8').replace(/cpuSquadLimit\((buyer|bid)\.club\)/g,()=>{n++;return '31';});
    if(n!==2||next.includes('cpuSquadLimit'))throw Error('Squad limit moved');fs.writeFileSync(file,next);}
  copy('la-liga-rules.js');
  put('transfer-offers.js',(old,now)=>{
    const block=/const summerMarketEnd=[\s\S]*?(?=const summerMarketMaxDays)/.exec(now)[0],swap=(text,from,to)=>{
      const next=text.replace(from,()=>to);if(next===text||!now.includes(to))throw Error('Window check moved: '+to.slice(0,60));return next;};
    let next=swap(old,/(\/\/ Portugal and the Netherlands closed[^\n]*\nconst pinnedSummerDeadline=[^\n]*\n)?const summerMarketEnd=[^\n]*\n/,block);
    next=swap(next,'offer.deadline<date)','offer.deadline<date||!receivingWindowOpen(offer.club,date))');
    next=swap(next,'if(open.some(o=>o.club===ctx.club))continue;','if(open.some(o=>o.club===ctx.club)||!receivingWindowOpen(ctx.club,date))continue;');
    next=swap(next,/      const closing=activeTransferWindow\(\)[^\n]*\n      const deadline=[^\n]*\n/,'      const deadline=[marketDatePlus(date,3),receivingWindowCloses(ctx.club)].sort()[0];\n');
    return swap(next,'ctx.pendingBidCount>=2)continue;','ctx.pendingBidCount>=2||!receivingWindowOpen(ctx.club,date))continue;');
  });
}
console.log('Approved fixes applied to',dir);
