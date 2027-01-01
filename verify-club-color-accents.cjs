// UI-only verification of managed-club accents, match statistics and both goal sides.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=file=>fs.readFileSync(path.join(__dirname,file),"utf8");
function element(){
  const props=new Map(),classes=new Set();
  return {props,children:[],dataset:{},style:{setProperty:(key,value)=>props.set(key,value),getPropertyValue:key=>props.get(key)??""},
    classList:{add:(...names)=>names.forEach(n=>classes.add(n)),remove:(...names)=>names.forEach(n=>classes.delete(n)),contains:n=>classes.has(n)},
    append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute(){},addEventListener(){}};
}
const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)};
const document={querySelector:get,getElementById:get,createElement:element};
const ctx=vm.createContext({document,managedClub:"",careerLeagueDefinition:{country:"England",tier:1},isSecondTierCareer:false,
  isPremierCareer:true,careerLeagueId:"premier-league",setTimeout:()=>1,clearTimeout(){},matchClockMinute:()=>"30′"});
vm.runInContext("const europeanScouting=[];",ctx);
for(const file of ["scouting/la-liga.js","scouting/serie-a.js","scouting/bundesliga.js","scouting/ligue-1.js","scouting/home-kit-themes.js",
 "club-branding.js","second-tier-data.js","la-liga-branding.js","touchline-ui.js","matchday-ui.js"])vm.runInContext(read(file),ctx,{filename:file});
const clubs=vm.runInContext("clubBranding",ctx), palette=vm.runInContext("clubPrimaryPalette",ctx), pair=vm.runInContext("clubStatPalettes",ctx);
const lum=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((a,c,i)=>a+c*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
for(const [club,[,primary]] of Object.entries(clubs)){
  const p=palette(club);assert.equal(p.primary,primary);assert(contrast(p.primary,p.ink)>=4.5,club+" fill");
  assert(contrast(p.visible,"#233a31")>=4.5,club+" dark UI contrast");
  ctx.managedClub=club;vm.runInContext("mountClubBranding()",ctx);
  assert.equal(get("body").props.get("--managed-club-primary"),primary);
  assert.equal(get("body").props.get("--managed-club-accent"),p.visible);
  const row=element();ctx.tlCommentary(row,{kind:"goal",clock:"30′",text:"Goal for "+club+". A player."});
  assert.equal(row.props.get("--goal-primary"),primary,club+" goal feed");assert.equal(row.props.get("--goal-ink"),p.ink);
}
assert.equal(pair("Manchester United","Manchester City").away.primary,clubs["Manchester City"][1]);
const clash=pair("Manchester United","AFC Bournemouth");
assert.equal(clash.home.primary,clubs["Manchester United"][1]);assert.equal(clash.away.primary,clubs["AFC Bournemouth"][2]);assert.equal(clash.clash,false);
assert.equal(pair("unknown A","unknown B").clash,true);
const row=element();ctx.tlCommentary(row,{kind:"red",clock:"30′",text:"Red card."});assert.equal(row.props.size,0);
const stats=[[44,12,5,1.82,6,9],[56,16,8,2.14,8,11]];
ctx.renderMatchCentre("stats",null,{clubs:["Manchester United","Manchester City"],stats});
const panel=get("stats"),grid=panel.children[1];assert.equal(panel.props.get("--stat-home"),clubs["Manchester United"][1]);
assert.equal(panel.props.get("--stat-away"),clubs["Manchester City"][1]);assert.equal(grid.children.length,6);
assert.equal(grid.children[0].children[3].props.get("--share"),"44%");
const board=element(),scoreboard=element(),teams=[element(),element()],numbers=[element(),element()],venues=[element(),element()],label=element(),announcement=element();
teams.forEach((t,i)=>{t.querySelector=()=>venues[i];venues[i].dataset.venue=i?"Away":"Home";});
board.querySelector=s=>({".broadcast-scoreboard":scoreboard,"#broadcast-home-goals":numbers[0],"#broadcast-away-goals":numbers[1],
 ".broadcast-score-label":label,".broadcast-goal-announcement":announcement}[s]);
board.querySelectorAll=s=>s===".broadcast-team"?teams:s===".broadcast-venue"?venues:[...teams,...numbers];
const match={sides:[{club:"Manchester United",goals:0},{club:"Manchester City",goals:0}],events:[]};
ctx.tlScoreboardGoal(match,board);assert(!scoreboard.classList.contains("broadcast-goal-active"));
match.sides[0].goals++;ctx.tlScoreboardGoal(match,board);assert.equal(scoreboard.props.get("--goal-primary"),clubs["Manchester United"][1]);assert(teams[0].classList.contains("broadcast-goal-side"));
match.sides[1].goals++;ctx.tlScoreboardGoal(match,board);assert.equal(scoreboard.props.get("--goal-primary"),clubs["Manchester City"][1]);assert(teams[1].classList.contains("broadcast-goal-side"));assert(!teams[0].classList.contains("broadcast-goal-side"));
ctx.tlClearScoreboardGoal(board);assert(!scoreboard.classList.contains("broadcast-goal-active"));assert.equal(label.textContent,"Score");
const css=read("touchline.css"),html=read("career.html");
for(const pattern of [/standings tr\[data-managed\]\{background:color-mix\(in srgb,var\(--managed-club-primary/,/background-standings tr\[data-managed="true"\]\{background:color-mix\(in srgb,var\(--managed-club-primary/,/knockout-tie\[data-managed\]\{outline:1px solid var\(--managed-club-accent/,/squad-intro\{background:linear-gradient\(105deg,color-mix\(in srgb,var\(--managed-club-primary/,/pitch-player\[aria-pressed="true"\][^\n]*border-color:var\(--managed-club-accent/,/md-stat i\{[^\n]*var\(--stat-home/,/data-stat-clash="true"/,/broadcast-goal-number\{color:var\(--goal-accent/,/broadcast-event-icon\{background:var\(--goal-primary/])assert.match(css,pattern);
for(const file of ["club-branding.js","touchline-ui.js","matchday-ui.js"])assert(html.includes(file+"?v=club-accents1"));
assert(html.includes("touchline.css?v=table-legend1"));
assert(!html.includes('class="legend-managed"'));
assert(!css.includes(".legend-managed"));
for(const key of ["champions","europa","conference","relegation"])assert(html.includes('class="legend-'+key+'"'));
assert.doesNotMatch(css,/tr\[(?:data-managed|data-managed="true")\] td:nth-child\(2\)\{[^}]*box-shadow/);
assert.doesNotMatch(css,/#champions-table tr\.united td:nth-child\(2\)\{[^}]*box-shadow/);
assert.match(css,/#standings td:last-child\{font-weight:800;color:var\(--text\);background:transparent\}/);
assert.match(css,/#standings tr\[data-zone\] td:first-child\{border-left:3px solid var\(--rank-color,transparent\)/);
console.log("PASS club accents: "+Object.keys(clubs).length+" palettes, contrast, match-stat sides/clashes/shares, goal feed and both scoring sides, seven style hooks.");
