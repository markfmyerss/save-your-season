// Base modeled access profile; two seasonal EPS places are allocated separately.
const europeanAccessProfile={
  "premier-league":[4,2,1],"la-liga":[4,2,1],bundesliga:[4,2,1],
  "serie-a":[4,2,1],"ligue-1":[3,3,1]
};
function allocateEuropeanPlaces({rankings,cupWinners,titleholders,template,association,carry=template,performanceSpots=[]}){
  const keys=["champions","europa","conference"],assigned=new Set(),result=Object.fromEntries(keys.map(k=>[k,[]])),coverage={};
  const canonical=c=>c&&worldCanonicalClub(c);
  function put(key,club,reason,league=null){
    club=canonical(club);
    if(!club||assigned.has(club)||result[key].length>=36)return false;
    result[key].push({club,reason,league});assigned.add(club);return true;
  }
  for(const id of Object.keys(europeanAccessProfile)){
    coverage[id]={standings:Boolean(rankings[id]),cup:Boolean(cupWinners[id]),leagueCup:id==="premier-league"?Boolean(cupWinners.carabao):undefined};
  }
  function leagueSlots(key,slot){
    for(const [id,quota] of Object.entries(europeanAccessProfile)){
      const ranked=rankings[id],clubs=ranked??carry[key].filter(c=>association[canonical(c)]===id);
      let count=0;
      if(slot===1&&ranked&&put(key,cupWinners[id],"Domestic cup winner",id))count++;
      if(slot===2&&id==="premier-league"&&ranked&&put(key,cupWinners.carabao,"League cup winner",id))count++;
      for(const [i,club] of clubs.entries()){
        if(count>=quota[slot])break;
        if(put(key,club,ranked?"League position "+(i+1):"Untracked league carryover",id))count++;
      }
      if(count!==quota[slot])coverage[id]["vacant"+key]=quota[slot]-count;
    }
  }
  // First determine the domestic entitlement independently of European
  // titleholders. Promoting a holder out of a lower tournament removes that
  // lower entitlement rather than silently handing it to another club.
  leagueSlots("champions",0);leagueSlots("europa",1);leagueSlots("conference",2);
  function promote(key,club,reason){
    club=canonical(club);if(!club)return;
    const prior=keys.find(k=>result[k].some(r=>r.club===club));
    if(prior&&keys.indexOf(prior)<=keys.indexOf(key))return;
    if(prior){result[prior]=result[prior].filter(r=>r.club!==club);assigned.delete(club);}
    put(key,club,reason,association[club]??null);
  }
  promote("champions",titleholders.champions,"Champions League holder");
  promote("champions",titleholders.europa,"Europa League holder");
  promote("europa",titleholders.conference,"Conference League holder");
  // EPS goes to the next domestic finisher after automatic titleholders.
  // Unlike a titleholder's promotion, an EPS berth adds one place to the
  // association: any vacated domestic lower-tier place passes down.
  for(const id of new Set(performanceSpots)){
    if(!coverage[id])continue;
    const ranked=rankings[id];
    const candidates=ranked??keys.flatMap(k=>carry[k].filter(c=>association[canonical(c)]===id));
    const findPrior=club=>keys.find(k=>result[k].some(r=>r.club===canonical(club)));
    function fill(key,club,reason){
      const prior=findPrior(club);
      if(prior&&keys.indexOf(prior)<=keys.indexOf(key))return false;
      if(prior){result[prior]=result[prior].filter(r=>r.club!==canonical(club));assigned.delete(canonical(club));}
      if(!put(key,club,reason,id))throw Error("Unable to allocate performance spot: "+id);
      if(prior){
        const next=candidates.find(c=>!findPrior(c)||keys.indexOf(findPrior(c))>keys.indexOf(prior));
        if(next)fill(prior,next,ranked?"EPS pass-down · league position "+(ranked.indexOf(next)+1):"Modeled EPS carryover");
        else coverage[id]["vacant"+prior]=(coverage[id]["vacant"+prior]??0)+1;
      }
      return true;
    }
    const candidate=candidates.find(c=>findPrior(c)!=="champions");
    if(candidate)fill("champions",candidate,ranked?"European Performance Spot · league position "+(ranked.indexOf(candidate)+1):"Modeled EPS carryover");
    else coverage[id].vacantEPS=1;
  }
  // Protect each fixed foreign field unless an automatic entitlement forces
  // a vacancy or displacement. Only then use an explicitly modeled fallback.
  for(const key of keys)for(const club of template[key])if(!association[canonical(club)])put(key,club,"Fixed untracked association");
  for(const key of keys){
    const foreign=keys.flatMap(k=>template[k]).filter(c=>!association[canonical(c)]);
    for(const club of foreign)put(key,club,"Untracked vacancy replacement");
    // Qualifying-path coefficients are not simulated. If there is no fixed
    // outsider left, use the best remaining domestic finishing position;
    // ties rotate the association order by competition.
    const ids=Object.keys(europeanAccessProfile),offset=keys.indexOf(key);
    const vacancies=ids.flatMap((id,j)=>(rankings[id]??[]).map((club,i)=>({id,club,i,order:(j-offset+ids.length)%ids.length}))).sort((a,b)=>a.i-b.i||a.order-b.order);
    for(const {id,club,i} of vacancies)put(key,club,"Modeled vacancy · league position "+(i+1),id);
    if(result[key].length!==36)throw Error("Unable to fill European field: "+key);
  }
  return {fields:result,coverage,association};
}
function currentEuropeanAssociations(){
  const association={};
  for(const [club,id] of careerWorldMembership)if(worldUefaTopLeagues.includes(worldTopFlight(id)))association[worldCanonicalClub(club)]=worldTopFlight(id);
  for(const id of worldUefaTopLeagues){
    for(const row of runtimeLeagueProviders[id].openingData().table)association[worldCanonicalClub(row[0])]=id;
    for(const key of worldCupLeagueKeys[id])for(const club of domesticCupData[key].pool.map(cupName))association[worldCanonicalClub(club)]=id;
  }
  return association;
}
function currentEuropeanQualification(ranked){
  const rankings=worldUefaTopLeagues.includes(careerLeagueId)?{[careerLeagueId]:ranked.map(r=>r.club)}:{},association=currentEuropeanAssociations(),cupWinners={};
  for(const id of worldUefaTopLeagues){
    const state=seasonOpening.cups?.[worldCupLeagueKeys[id][0]];cupWinners[id]=state?.winner??null;
  }
  cupWinners.carabao=seasonOpening.cups?.carabao?.winner??null;
  for(const rec of careerWorld.current){
    if(rec.ledger.scores.some(s=>s===null))throw Error("Background qualification before season completion");
    if(worldUefaTopLeagues.includes(rec.ledger.leagueId))rankings[rec.ledger.leagueId]=worldRank(rec.ledger,rec.deciders).map(r=>r.club);
  }
  for(const [id,clubs] of Object.entries(rankings))for(const club of clubs)association[club]=id;
  // An already-completed pre-6D save cannot retroactively play a decider.
  // If an exact tie remained, keep that association's field rather than
  // treating a provisional display order as a verified sporting result.
  if(!seasonOpening.decidersPlanned){
    const finalists=europeanKeys.flatMap(k=>(seasonOpening[k]?.fixtures??[]).filter(r=>r[5]==="final").flatMap(r=>[r[1],r[2]]));
    if(leagueDecidingGroups(careerLeagueId,ranked,primaryLeagueMatches(),finalists).length)delete rankings[careerLeagueId];
    for(const r of careerWorld.current){
      const matches=worldLedgerFixtures(r.ledger).filter(f=>f.score).map(f=>[f.home,f.away,...f.score]);
      if(leagueDecidingGroups(r.ledger.leagueId,worldRank(r.ledger),matches,finalists).length)delete rankings[r.ledger.leagueId];
    }
  }
  const template=Object.fromEntries(europeanKeys.map(k=>[k,Object.keys(europeanCompetitions[k].data.clubs).map(worldCanonicalClub)]));
  const carry=Object.fromEntries(europeanKeys.map(k=>[k,seasonOpening[k]?.clubs??template[k]]));
  const performance=finalEuropeanPerformance();
  return {...allocateEuropeanPlaces({rankings,cupWinners,titleholders:Object.fromEntries(europeanKeys.map(k=>[k,seasonOpening[k]?.winner])),template,association,carry,performanceSpots:performance.awards}),performance};
}

// Preserve association slots in the source league-phase draw wherever
// possible, including identical foreign entrants. Extra titleholders can
// require local swaps. Refuse a tracked-country intra-association fixture.
function assignEuropeanTemplateSlots(previous,entrants,association){
  const slots=previous.clubs.slice(),pool=new Set(entrants.map(r=>r.club)),mapped=new Map();
  const group=c=>association[c]??null;
  for(const c of slots)if(pool.has(c)){mapped.set(c,c);pool.delete(c);}
  for(const c of slots){
    if(mapped.has(c)||!group(c))continue;
    const next=[...pool].find(t=>group(t)===group(c));
    if(next){mapped.set(c,next);pool.delete(next);}
  }
  for(const c of slots)if(!mapped.has(c)){const next=pool.values().next().value;mapped.set(c,next);pool.delete(next);}
  const edges=previous.fixtures.map(r=>[r[1],r[2]]);
  const cost=()=>edges.reduce((n,[a,b])=>n+Number(Boolean(group(mapped.get(a)))&&group(mapped.get(a))===group(mapped.get(b))),0);
  let bad=cost();
  while(bad){
    let best=bad,swap=null;
    // Prefer the original assignment and any strictly improving pair swap.
    for(let i=0;i<slots.length;i++)for(let j=i+1;j<slots.length;j++){
      const a=slots[i],b=slots[j],x=mapped.get(a),y=mapped.get(b);
      if(group(x)===group(y))continue;
      mapped.set(a,y);mapped.set(b,x);const score=cost();mapped.set(a,x);mapped.set(b,y);
      if(score<best){best=score;swap=[a,b];}
    }
    if(!swap)break;
    const [a,b]=swap,x=mapped.get(a);mapped.set(a,mapped.get(b));mapped.set(b,x);bad=best;
  }
  // Dynamic EPS can change multiple association quotas, trapping pairwise
  // descent in a local minimum. Deterministic repair can cross plateaus.
  // Only rearrange the same 36 entrants; never relax country separation.
  if(bad){
    const baseline=new Map(mapped);
    let rng=0x9e3779b9;
    function random(){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)/4294967296;}
    for(let attempt=0;attempt<24&&bad;attempt++){
      for(const c of slots)mapped.set(c,baseline.get(c));
      bad=cost();
      for(let step=0;step<1800&&bad;step++){
        const conflicts=edges.filter(([a,b])=>group(mapped.get(a))&&group(mapped.get(a))===group(mapped.get(b)));
        const edge=conflicts[Math.floor(random()*conflicts.length)],a=edge[Math.floor(random()*2)],b=slots[Math.floor(random()*slots.length)];
        const x=mapped.get(a),y=mapped.get(b);
        if(group(x)===group(y))continue;
        mapped.set(a,y);mapped.set(b,x);
        const score=cost(),temperature=.25+1.5*(1-step/1800);
        if(score<=bad||random()<Math.exp((bad-score)/temperature))bad=score;
        else {mapped.set(a,x);mapped.set(b,y);}
      }
    }
    if(bad)throw Error("European fixture template could not resolve tracked association conflict");
  }
  return mapped;
}
