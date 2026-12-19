// Separate branch acceptance runner. Runs a new temporary Chrome profile and
// loopback server using public data, never touches production or personal saves.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),withPreview=require("./with-preview.cjs");
const preload=`{const f=globalThis.fetch;globalThis.fetch=function(url,options){return f.call(this,String(url)==='https://raw.githubusercontent.com/oladeeayo/pl-catalogue/main/data/2026-27/players.csv'?'/5f/public-market-fixture.csv':url,options);};}`;
const ready=club=>`typeof storeSeason==="function"&&document.getElementById("managed-club-name")?.innerText===${JSON.stringify(club)}`;
const state=`({date:iso(simulationDate),minute:active?.minute,score:active&&matchScore(active),budget,players:snapshot.players,sheet:savedTeamSheet,active,market:transferMarketState,skills:careerDevelopmentState.skillProfiles})`;
withPreview(async({root,navigate,evaluate,until,command})=>{
 const out=path.join(root,"5f","final-browser-results");fs.mkdirSync(out,{recursive:true});
 const results=[];
 const shot=async name=>{const s=await command("Page.captureScreenshot",{format:"png",fromSurface:true,captureBeyondViewport:false});fs.writeFileSync(path.join(out,name+".png"),Buffer.from(s.data,"base64"));};
 const device=async(w,h,mobile)=>command("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile});
 const key=async()=>{const space={key:" ",code:"Space",windowsVirtualKeyCode:32,nativeVirtualKeyCode:32};await command("Input.dispatchKeyEvent",{type:"keyDown",...space,text:" ",unmodifiedText:" "});await command("Input.dispatchKeyEvent",{type:"keyUp",...space});};
 for(const [index,club] of ["Manchester United","CA Osasuna"].entries()){
  await device(1280,940,false);
  const id="ca7d420c-fde5-4f82-be32-00000000561"+index,old="/5f/final-baseline/site/career.html?save="+id,site="/5f/final-stage/site/career.html?save="+id;
  await navigate(old+"&club="+encodeURIComponent(club)+"#calendar",ready(club));
  await evaluate("(async()=>{await loadScoutingData();await loadMarketValues()})()");
  console.log(club,"opening baseline and saving active match");
  const before=await evaluate(`(()=>{reconcileSavedLineupForRosterChange();while(!active&&!atEnd)advanceSeason();if(!active)throw Error("No active match");while(active.minute<20)advanceSeason();if(!storeSeason())throw Error(seasonSaveError.textContent);return ${state};})()`);
  assert.equal(before.minute,20);
  // Both builds use identical production storage keys, in this isolated origin.
  await navigate(site+"#calendar",ready(club));await until("!!active&&active.minute===20");
  await evaluate("(async()=>{await loadScoutingData();await loadMarketValues()})()");
  const after=await evaluate(state);for(const k of Object.keys(before))assert.deepEqual(after[k],before[k],club+" migration "+k);console.log(club,"active match migration passed")
  assert.equal(await evaluate('clubManagementState.mode'),"advisory");
  await evaluate("showFixture(active.fixture,true)");
  assert(await evaluate('!!document.getElementById("cm-live-captain").textContent'));
  await evaluate('location.hash="#club-hub"');await until('!document.getElementById("view-club-hub").hidden&&document.getElementById("cm-club-name").textContent===managedClub');
  const board=await evaluate("structuredClone(clubManagementState.board.current)");
  assert(board.goal.target>=1&&board.goal.target<=20);
  assert.equal(await evaluate('document.querySelector(\'a[href="#club-hub"]\').getAttribute("aria-current")'),"page");
  // Real keyboard access to settings toggle and mode selection.
  await command("Page.bringToFront");
  await shot(index+"-initial-desktop");
  await evaluate('document.getElementById("cm-mode-label").focus()');
  assert(await evaluate('document.activeElement.id==="cm-mode-label"'));
  console.log(club,"keyboard focus",await evaluate('({hasFocus:document.hasFocus(),active:document.activeElement.id,settingsOpen:document.getElementById("cm-settings").open})'));
  await key();await until('document.getElementById("cm-settings").open');
  await evaluate('document.querySelector("[data-cm-mode=active]").focus()');
  assert(await evaluate('document.activeElement.dataset.cmMode==="active"'));
  await key();await until('clubManagementState.mode==="active"');
  assert.equal(await evaluate("clubManagementState.mode"),"active");
  assert.equal(await evaluate("clubManagementState.board.current.goal.target"),board.goal.target);
  await evaluate('document.querySelector("[data-cm-mode=advisory]").click();document.getElementById("cm-board-details").open=true');
  // Development settings deliberately lock during a match. Verify that gate,
  // then finish the resumed fixture normally before editing the training plan.
  assert(await evaluate('document.getElementById("cm-training-save").disabled'));
  await evaluate('while(active)advanceSeason();if(!storeSeason())throw Error(seasonSaveError.textContent);renderClubManagement()');
  assert(await evaluate('!active&&!document.getElementById("cm-training-save").disabled'));
  // Exercise captain, squad role, development plan and inbox action in one career.
  console.log(club,"keyboard settings and mid-match training lock passed");
  const management=await evaluate(`(()=>{let p=managedPlayers().find(p=>p.position==="FWD"&&!realWorldLoanInfo(p,managedClub)&&!activeIncomingLoanForPlayer(p));let v=managedPlayers().find(q=>q.id!==p.id&&q.position!=="GK");
     document.getElementById("cm-leadership-form").closest("details").open=true;
     document.getElementById("cm-captain").value=p.id;document.getElementById("cm-vice").value=v.id;document.getElementById("cm-leadership-form").requestSubmit();
     document.getElementById("cm-role-player").value=p.id;document.getElementById("cm-role-player").dispatchEvent(new Event("change"));document.getElementById("cm-role-value").value="key";document.getElementById("cm-role-form").requestSubmit();
     document.getElementById("cm-training-panel").open=true;document.getElementById("cm-roles").open=true;document.getElementById("cm-training-player").value=p.id;document.getElementById("cm-training-player").dispatchEvent(new Event("change"));document.getElementById("cm-training-focus").value="finishing";document.getElementById("cm-training-editor").requestSubmit();
     p.careerContract={expiry:marketDatePlus(marketToday(),10),weeklyGbp:50000};if(!storeSeason())throw Error(seasonSaveError.textContent);newsRender();
     return {id:p.id,captain:leadershipState().captain.id,role:leadershipState().roles[p.id]?.role,focus:trainingState().plans[developmentIdentity(p,managedClub)]?.focus,href:newsPlayerHref(p.id)};})()`);
  assert.equal(management.captain,management.id);assert.equal(management.role,"key");assert.equal(management.focus,"finishing");
  assert(await evaluate(`Array.from(document.querySelectorAll("#cm-news-actions a")).some(a=>a.getAttribute("href")===${JSON.stringify(management.href)})`));
  console.log(club,"checking captain, role, focus and inbox");
  await shot(index+"-desktop-hub");await device(390,844,true);
  const mobile=await evaluate(`({viewport:innerWidth,scroll:document.documentElement.scrollWidth,hub:document.getElementById("view-club-hub").getBoundingClientRect().width,overflow:Array.from(document.querySelectorAll("#view-club-hub .cm-card, #view-club-hub .cm-news-row")).filter(n=>n.getBoundingClientRect().width&&n.scrollWidth>n.clientWidth+2).map(n=>n.id||n.className)})`);
  console.log(club,"mobile geometry",JSON.stringify(mobile));
  await shot(index+"-mobile-hub");
  assert(mobile.scroll<=mobile.viewport+1,JSON.stringify(mobile));assert.deepEqual(mobile.overflow,[]);
  await evaluate('document.getElementById("cm-news-panel").scrollIntoView()');await shot(index+"-mobile-inbox");
  await device(1280,940,false);
  await evaluate(`location.hash=${JSON.stringify(management.href)}`);await until('!document.getElementById("view-player").hidden');assert(await evaluate('!document.getElementById("open-contract-extension").hidden'));
  await navigate(site+"#club-hub",ready(club));await until('!document.getElementById("view-club-hub").hidden');
  assert.equal(await evaluate("leadershipState().captain.id"),management.id);
  await evaluate('document.getElementById("cm-settings").open=true;document.querySelector("[data-cm-mode=off]").click()');assert(await evaluate('document.getElementById("cm-news-panel").hidden'));
  await navigate(site+"#club-hub",ready(club));await until('!document.getElementById("view-club-hub").hidden');assert.equal(await evaluate("clubManagementState.mode"),"off");
  await evaluate('document.getElementById("cm-settings").open=true;document.querySelector("[data-cm-mode=advisory]").click()');assert(await evaluate('!document.getElementById("cm-news-panel").hidden'));
  results.push({club,activeMatchPreserved:true,keyboardSettings:true,captainRolePlan:true,contractProfileRoute:true,modeReload:true,mobile});
  fs.writeFileSync(path.join(out,"browser-progress.json"),JSON.stringify({results},null,2)+"\n");console.log(club,"browser cases passed");
 }
 // Capacity trial uses actual compact save text repeated to projected length
 // (not a valid projected career; codec round-trip is separately verified).
 // The origin/profile is disposable. Preserve no real or other-origin data.
 // From the deliberately conservative 2039/40 codec stress projection.
 const projected=2936939;
 const quota=await evaluate(`(()=>{
  const current=localStorage.getItem(seasonSaveKey),n=${projected},stress=current.repeat(Math.ceil(n/current.length)).slice(0,n);localStorage.clear();
  const cases=[];const test=(label,key,value)=>{try{localStorage.setItem(key,value);const ok=localStorage.getItem(key)===value;cases.push({label,chars:value.length,ok});}catch(e){cases.push({label,chars:value.length,ok:false,error:e.name});}};
  test("single projected max-size career","phase5f-test-large",stress);
  test("additional short career","phase5f-test-current",current);
  test("second projected max-size career","phase5f-test-large-2",stress);
  localStorage.clear();return {cases,limitation:"size-matched actual save text, not a valid projected career; new isolated Chrome profile"};
 })()`);
 fs.writeFileSync(path.join(out,"browser-check.json"),JSON.stringify({results,quota},null,2)+"\n");console.log(JSON.stringify({results,quota},null,2));
 assert(quota.cases[0].ok,"Single long-career capacity stress failed; do not release without reviewing storage.");
},{preload}).catch(e=>{console.error(e);process.exitCode=1});
