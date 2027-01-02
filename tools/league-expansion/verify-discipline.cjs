'use strict';
// P2B: Portuguese and Dutch cards and fouls in Realistic league matches, and the
// yellow-card ban rules pinned to each season.
//   node verify-discipline.cjs [round-robins per league, default 3]
const assert=require('node:assert/strict');
const {career,plain}=require('./background-career-harness.cjs');
const rounds=Number(process.argv[2]??3),within=(x,low,high,note)=>assert(x>=low&&x<=high,`${note}: ${x.toFixed(3)} outside ${low} to ${high}`);
// Whole round-robins through the match engine, squads reset before each match.
const play=`careerAvailabilityState.mode=MODE;globalThis.fresh=structuredClone(careerAvailabilityState.players);globalThis.playRound=(context={})=>{const clubs=seasonTable.map(r=>r[0]),out=[];for(const h of clubs)for(const a of clubs)if(h!==a){careerAvailabilityState.players=structuredClone(fresh);const m=createLeagueMatch(h,a,false,context);while(m.minute<matchLength(m))advanceLeagueMatch(m);
  out.push(m.sides.map((s,i)=>{const e=m.incidents.filter(x=>x.club===s.club),n=t=>e.filter(x=>x.type===t).length;return [n("yellow"),n("red"),m.stats[i].fouls,s.goals];}));}return out;};`;
function rates(club,mode,n,context='{}'){
  const t=career(club,null,undefined,4321);t.run(play.replace('MODE',JSON.stringify(mode)));
  const rows=[];for(let i=0;i<n;i++)rows.push(...JSON.parse(t.run('JSON.stringify(playRound('+context+'))')));
  const mean=k=>rows.reduce((s,[h,a])=>s+h[k]+a[k],0)/rows.length;
  return {t,matches:rows.length,yellow:mean(0),red:mean(1),fouls:mean(2),goals:mean(3),threeReds:rows.flat().filter(r=>r[1]>=3).length/rows.length};
}
const portugal=rates('Benfica','realistic',rounds),dutch=rates('Ajax Amsterdam','realistic',rounds);
for(const [name,r,y,red,fouls] of [['Liga Portugal',portugal,4.7,[.24,.32],26.3],['Eredivisie',dutch,3.1,[.12,.18],21.8]]){
  const slack=rounds<6?.03:0; // rare events wander in a short run
  within(r.yellow,y*.95,y*1.05,name+' yellows');within(r.red,red[0]-slack,red[1]+slack,name+' reds');within(r.fouls,fouls*.95,fouls*1.05,name+' fouls');
  assert(r.threeReds<.002,name+' three reds for one side');
  console.log('PASS',name,r.matches,'matches: yellows',r.yellow.toFixed(2)+', reds',r.red.toFixed(2)+', fouls',r.fouls.toFixed(1)+', goals',r.goals.toFixed(2));
}
// Balanced, cups and matches saved before the change keep the generic settings.
const scope=plain(JSON.parse(portugal.t.run(`JSON.stringify((()=>{const factor=(m,mode)=>{m.availabilityMode=mode;return realisticDisciplineProfile(m,careerLeagueId)?.fouls??null;},[h,a]=seasonTable.map(r=>r[0]);
  const league=createLeagueMatch(h,a),cup=createLeagueMatch(h,a,false,{competition:"taca",stage:"semifinals"}),old=createLeagueMatch(h,a);delete old.disciplineModelVersion;
  return {league:factor(league,"realistic"),balanced:factor(league,"balanced"),cup:factor(cup,"realistic"),old:factor(old,"realistic"),shots:matchStatFoulFactor(createLeagueMatch(h,a),careerLeagueId)};})())`)));
assert.deepEqual(scope,{league:1.16,balanced:null,cup:null,old:null,shots:null});
console.log('PASS Realistic league matches only; shots, cups, Balanced and saved matches untouched');

// Bans after each yellow, from the real recording code.
function bansAt(club,version,competition,count,{late=()=>false,sentOff=()=>false}={}){
  const {run}=career(club);run(`careerAvailabilityState.mode="realistic";careerAvailabilityState.players={};${version===null?'delete seasonOpening.suspensionRules':'seasonOpening.suspensionRules='+version}`);
  const at=[];let before=0;
  for(let i=1;i<=count;i++){
    const events=[{type:'yellow',key:'p'},...(sentOff(i)?[{type:'red',key:'p',dismissal:'second-yellow'}]:[])];
    const now=Number(run(`recordMatchDiscipline({competition:${JSON.stringify(competition)},incidents:${JSON.stringify(events)}${late(i)?',afterQuarterFinals:true':''}});Object.values(careerAvailabilityState.players.p.bans).reduce((a,b)=>a+b,0)`));
    if(now>before)at.push(i);before=now;
  }
  return at;
}
assert.equal(career('Arsenal').run('seasonOpening.suspensionRules'),1);
assert.deepEqual(bansAt('Arsenal',1,'champions',10),[4,6,8,10]);
assert.deepEqual(bansAt('Benfica',1,null,16),[5,9,12,14]);
assert.deepEqual(bansAt('Ajax Amsterdam',1,null,13),[5,10,11,12,13]);
assert.deepEqual(bansAt('Arsenal',1,null,15),[5,10,15]);
for(const club of ['Benfica','Ajax Amsterdam','Arsenal']){assert.deepEqual(bansAt(club,null,null,15),[5,10,15]);assert.deepEqual(bansAt(club,null,'europa',9),[3,6,9]);}
// Three before the semi-finals are wiped; the ban from a fourth in the quarter-final is kept.
assert.deepEqual(bansAt('Arsenal',1,'champions',6,{late:i=>i>3}),[]);
assert.deepEqual(bansAt('Arsenal',1,'champions',7,{late:i=>i>4}),[4]);
// A second yellow brings the red-card ban and leaves the count at three.
assert.deepEqual(bansAt('Arsenal',1,'champions',5,{sentOff:i=>i===4}),[4,5]);
// Only semi-finals and finals carry the mark, and only in seasons with the new rules.
const {run}=career('Arsenal'),mark=()=>plain(JSON.parse(run('JSON.stringify(["league","quarter","semi","final"].map(stage=>createLeagueMatch("Arsenal","Liverpool",false,{competition:"champions",stage,id:"none"}).afterQuarterFinals??false))')));
assert.deepEqual(mark(),[false,false,true,true]);run('delete seasonOpening.suspensionRules');assert.deepEqual(mark(),[false,false,false,false]);
assert.throws(()=>run('suspensionRules(9)'),/suspension rules/);
console.log('PASS bans: UEFA 4, 6, 8 with the wipe; Portugal 5, 9, 12, 14; Netherlands 5, 10, 11+; older seasons unchanged');
