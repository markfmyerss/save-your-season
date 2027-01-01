'use strict';
// Builds the fixed schedule templates in mls-competition.js. Clubs are slots 0-29,
// six per division. Every template shares one set of hosts, so mirroring a season
// swaps the host of every single meeting. Seeded: the output is reproducible.
//   node tools/league-expansion/build-mls-schedule.cjs [count]
const code='0123456789abcdefghijklmnopqrst',div=i=>Math.floor(i/6);
let seed=20270101;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;let x=seed;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return (x>>>0)/4294967296;};
const int=n=>Math.floor(rnd()*n);
// Slots in the 34 rounds that hold first and second divisional meetings. Rounds
// 0-21 run from mid-July to mid-December, 22-33 from February to late April.
// One divisional matchday falls in each month from July to November, every year.
const first=[1,5,9,13,18],second=[29,30,31,32,33],others=[...Array(34).keys()].filter(r=>!first.includes(r)&&!second.includes(r));
// A legal starting point: 24 rounds between divisions and five inside them.
function start(){
  const inter=[],bits=[[0,0,1,1],[0,1,0,1],[0,0,1,1],[0,1,0,1],[0,1,1,0]];
  for(const cyc of [[0,1,2,3,4],[0,2,4,1,3]])for(let b=0;b<4;b++)for(let s=0;s<3;s++){const r=[];
    for(let e=0;e<5;e++)for(let i=0;i<3;i++)r.push([cyc[e]*6+(1-bits[(e+4)%5][b])*3+i,cyc[(e+1)%5]*6+bits[e][b]*3+(i+s)%3]);
    inter.push(r);}
  const inside=[];for(let r=0;r<5;r++){const m=[];for(let d=0;d<5;d++){const o=[0,...[0,1,2,3,4].map(i=>1+(i+r)%5)];for(let i=0;i<3;i++)m.push([d*6+o[i],d*6+o[5-i]]);}inside.push(m);}
  return {inter,inside};
}
const host=Array.from({length:30},()=>Array(30).fill(0)); // host[a][b]=1: a hosts the single (or first) meeting
function initialHosts(){for(let a=0;a<30;a++)for(let b=a+1;b<30;b++){const h=div(a)===div(b)?rnd()<.5:(a%6+b%6)%2===0;host[a][b]=+h;host[b][a]=+!h;}}
function venues(state){ // club x round: 1 home
  const v=Array.from({length:30},()=>new Int8Array(34)),put=(m,r,flip)=>{for(const [a,b] of m){const h=host[a][b]^flip;v[a][r]=h;v[b][r]=1-h;}};
  state.inter.forEach((m,i)=>put(m,others[i],0));state.inside.forEach((m,i)=>{put(m,first[i],0);put(state.inside[state.back[i]],second[i],1);});return v;
}
function cost(state){let c=0;for(const row of venues(state)){let run=1;for(let r=1;r<=34;r++){if(r<34&&row[r]===row[r-1])run++;else{c+=run>3?400*(run-3):run===3?12:run===2?1:0;run=1;}}
  for(const [a,b] of [[0,17],[17,34]]){let h=0;for(let r=a;r<b;r++)h+=row[r];c+=6*Math.max(0,Math.abs(2*h-(b-a))-3);}}
  return c;}
// Swap one alternating cycle of pairings between two rounds: both stay complete.
function swapCycle(x,y){const mx=new Map(),my=new Map();x.forEach((p,i)=>{mx.set(p[0],i);mx.set(p[1],i);});y.forEach((p,i)=>{my.set(p[0],i);my.set(p[1],i);});
  const from=int(30),xs=new Set(),ys=new Set();let c=from;do{const i=mx.get(c);xs.add(i);c=x[i][0]===c?x[i][1]:x[i][0];const j=my.get(c);ys.add(j);c=y[j][0]===c?y[j][1]:y[j][0];}while(c!==from);
  return [[...x.filter((_,i)=>!xs.has(i)),...y.filter((_,i)=>ys.has(i))],[...y.filter((_,i)=>!ys.has(i)),...x.filter((_,i)=>xs.has(i))]];}
function search(steps,hosts){
  let state={...start(),back:[0,1,2,3,4]},now=cost(state),best=now,keep=state,keepHost=host.map(r=>r.slice()),T=14;
  for(let n=0;n<steps;n++,T=14*(1-n/steps)+.15){
    const next={inter:state.inter.slice(),inside:state.inside.slice(),back:state.back.slice()};let undo=null;const q=rnd();
    if(hosts&&q<.45){ // reverse a directed four-club cycle: home totals are unchanged
      const a=int(30),c=int(30);if(a===c||div(a)!==div(c))continue;const d=int(5);if(d===div(a)){const x=a,y=c;host[x][y]^=1;host[y][x]^=1;undo=()=>{host[x][y]^=1;host[y][x]^=1;};}
      else{const b=d*6+int(6),e=d*6+int(6);if(b===e||!(host[a][b]&&host[b][c]&&host[c][e]&&host[e][a]))continue;
        const flip=()=>{for(const [x,y] of [[a,b],[b,c],[c,e],[e,a]]){host[x][y]^=1;host[y][x]^=1;}};flip();undo=flip;}
    }else if(q<.8){const i=int(24),j=int(24);if(i===j)continue;[next.inter[i],next.inter[j]]=swapCycle(next.inter[i],next.inter[j]);}
    else if(q<.9){const i=int(24),j=int(24);[next.inter[i],next.inter[j]]=[next.inter[j],next.inter[i]];}
    else if(q<.95){const i=int(5),j=int(5);if(i===j)continue;[next.inside[i],next.inside[j]]=swapCycle(next.inside[i],next.inside[j]);}
    else{const i=int(5),j=int(5);const l=rnd()<.5?next.inside:next.back;[l[i],l[j]]=[l[j],l[i]];}
    const c=cost(next);
    if(c<=now||rnd()<Math.exp((now-c)/T)){state=next;now=c;if(c<best){best=c;keep=state;keepHost=host.map(r=>r.slice());}}else undo?.();
  }
  if(hosts)keepHost.forEach((r,i)=>r.forEach((x,j)=>{host[i][j]=x;}));
  return {state:keep,cost:best};
}
function encode(state){const rounds=Array(34),put=(m,flip)=>m.map(([a,b])=>host[a][b]^flip?code[a]+code[b]:code[b]+code[a]).sort().join('');
  state.inter.forEach((m,i)=>{rounds[others[i]]=put(m,0);});state.inside.forEach((m,i)=>{rounds[first[i]]=put(m,0);rounds[second[i]]=put(state.inside[state.back[i]],1);});return rounds.join('');}
if(require.main===module){
  const count=Number(process.argv[2]??5),out=[];initialHosts();
  for(let t=0;t<count;t++){const r=search(t?900000:1600000,t===0);out.push(encode(r.state));
    const runs={};for(const row of venues(r.state)){let n=1;for(let i=1;i<=34;i++){if(i<34&&row[i]===row[i-1])n++;else{runs[n]=(runs[n]??0)+1;n=1;}}}console.error('template',t,'cost',r.cost,'runs',JSON.stringify(runs));}
  console.log(JSON.stringify(out));
}
