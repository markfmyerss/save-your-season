// Proof: a valid 2027/28-format season for any year.
const D={Northeast:['CF Montréal','New England Revolution','New York City FC','Philadelphia Union','Red Bull New York','Toronto FC'],Southeast:['Atlanta United FC','Charlotte FC','D.C. United','Inter Miami CF','Nashville SC','Orlando City SC'],Northwest:['Colorado Rapids','Portland Timbers','Real Salt Lake','Seattle Sounders FC','San Jose Earthquakes','Vancouver Whitecaps'],Southwest:['Austin FC','FC Dallas','Houston Dynamo FC','LAFC','LA Galaxy','San Diego FC'],Central:['Chicago Fire FC','FC Cincinnati','Columbus Crew','Sporting Kansas City','Minnesota United FC','St. Louis CITY SC']};
function season(year){const div=Object.values(D),div5=[],flip=year%2;
 for(let r=0;r<5;r++){const round=[];for(const c of div){const o=[0,...[1,2,3,4,5].map(i=>1+(i-1+r)%5)];for(let i=0;i<3;i++){let p=[c[o[i]],c[o[5-i]]];if((r+i)%2)p.reverse();round.push(p);}}div5.push(round);}
 const second=div5.map(r=>r.map(([h,a])=>[a,h]));
 // Two 5-cycles cover all ten division pairs; each round every division sends three clubs each way.
 const bits=[[0,0,1,1],[0,1,0,1],[0,0,1,1],[0,1,0,1],[0,1,1,0]],inter=[];
 for(const cyc of [[0,1,2,3,4],[0,2,4,1,3]])for(let b=0;b<4;b++)for(let s=0;s<3;s++){const round=[];for(let e=0;e<5;e++){const A=div[cyc[e]],B=div[cyc[(e+1)%5]],ha=1-bits[(e+4)%5][b],kb=bits[e][b];for(let i=0;i<3;i++){const x=ha*3+i,y=kb*3+(i+s)%3;const p=[A[x],B[y]];if((x+y+flip)%2)p.reverse();round.push(p);}}inter.push(round);}
 return {div5,second,inter,rounds:[...inter.slice(0,4),div5[0],...inter.slice(4,8),div5[1],...inter.slice(8,12),div5[2],...inter.slice(12,15),div5[3],...inter.slice(15,18),div5[4],...inter.slice(18),...second]};}
const cnt=(m,k)=>m.set(k,(m.get(k)??0)+1);const of={};for(const [d,l] of Object.entries(D))for(const c of l)of[c]=d;
const prev={};for(const y of [2027,2028,2029]){const s=season(y),h=new Map(),a=new Map(),pair=new Map(),hd=new Map();for(const r of s.rounds){if(r.length!==15||new Set(r.flat()).size!==30)throw Error('round');for(const [x,z] of r){cnt(h,x);cnt(a,z);cnt(pair,[x,z].sort().join('|'));if(of[x]!==of[z])cnt(hd,x+'|'+of[z]);}}
 const inn=[...pair].filter(([k])=>{const[x,z]=k.split('|');return of[x]===of[z]}),out=[...pair].filter(([k])=>{const[x,z]=k.split('|');return of[x]!==of[z]});
 const host=new Map();s.rounds.flat().forEach(([x,z])=>{if(of[x]!==of[z])host.set([x,z].sort().join('|'),x)});const swap=prev.h?[...host].every(([k,v])=>prev.h.get(k)!==v):'-';prev.h=host;
 // longest run of home or away games
 let run=0;for(const c of Object.keys(of)){let n=0,last='';for(const r of s.rounds){const t=r.some(p=>p[0]===c)?'H':'A';n=t===last?n+1:1;last=t;run=Math.max(run,n);}}
 console.log(y,'rounds',s.rounds.length,'matches',s.rounds.flat().length,'home',new Set(h.values()),'away',new Set(a.values()),'division pairs',inn.length,new Set(inn.map(x=>x[1])),'other pairs',out.length,new Set(out.map(x=>x[1])),'home per other division',new Set(hd.values()),'hosts alternate',swap,'longest home/away run',run);}
