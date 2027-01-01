// Regression: the team sheet uses the primary club colour, not a fixed red or the card trim.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname,file),"utf8");
function element() {
  const values = new Map();
  return {style:{setProperty:(key,value)=>values.set(key,value)},values,
    append(){},replaceChildren(){},setAttribute(){},addEventListener(){}};
}
const elements = new Map();
const document = {querySelector(selector) {
  if (!elements.has(selector)) elements.set(selector,element());
  return elements.get(selector);
},createElement:element};
const ctx = vm.createContext({document,managedClub:"",
  careerLeagueDefinition:{country:"England",tier:1},isSecondTierCareer:false,
  isPremierCareer:true,careerLeagueId:"premier-league"});
vm.runInContext("const europeanScouting = [];",ctx);
for(const file of ["scouting/la-liga.js","scouting/serie-a.js","scouting/bundesliga.js","scouting/ligue-1.js",
  "scouting/home-kit-themes.js","club-branding.js","second-tier-data.js","la-liga-branding.js"]) {
  vm.runInContext(read(file),ctx,{filename:file});
}
const clubs = vm.runInContext("Object.entries(clubBranding)",ctx);
assert(clubs.length >= 208);
const lum = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
  .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
  .reduce((v,c,i)=>v+c*[.2126,.7152,.0722][i],0);
for(const [club,[,primary]] of clubs) {
  ctx.managedClub=club;
  vm.runInContext("mountClubBranding()",ctx);
  const props = document.querySelector("#view-team-sheet").values;
  assert.equal(props.get("--kit-primary"),primary,club);
  const ink=props.get("--kit-ink");
  assert(["#000000","#FFFFFF"].includes(ink),club);
  const a=lum(primary), b=lum(ink);
  assert((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,club+" position contrast");
}
const html=read("career.html");
assert.match(html,/\.pitch-player \.sheet-role\{[^}]*background:var\(--kit-primary,#[0-9a-f]+\);color:var\(--kit-ink,#[0-9a-f]+\)/i);
assert.match(html,/\.pitch-player\[data-role="GK"\] \.sheet-role\{background:#f6d968;color:#1a230e\}/);
assert.match(html,/\.pitch-player\.cover-role \.sheet-role\{background:#c9e2fc;color:#122b48\}/);
assert.match(html,/\.pitch-player\.out-of-role \.sheet-role\{background:#ffc687;color:#3a210a\}/);
assert.match(html,/club-branding\.js\?v=team-sheet-colors1/);
console.log("PASS team-sheet primary colour and contrast for "+clubs.length+" club palettes; position-status styles preserved.");
