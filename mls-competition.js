// MLS as a background competition (Phase B4). It is deliberately separate from
// the European pair-index ledger: conferences, divisions, an uneven schedule and
// playoffs do not fit it. Score-only, never playable, no promotion, no UEFA.
// Career year 2026 holds the 2027 Sprint Season; 2027 onward is the split-year
// format MLS announced on 3 December 2026. Only world version 7 careers have it.
// Assumptions (not published by 1 January 2027) are listed in
// tools/league-expansion/PHASE-B4-MLS.md.
const mlsId="mls",mlsName="MLS",mlsRecordVersion=1;
const mlsDivisions=Object.freeze({
  Northeast:Object.freeze(["CF Montréal","New England Revolution","New York City FC","Philadelphia Union","Red Bull New York","Toronto FC"]),
  Southeast:Object.freeze(["Atlanta United FC","Charlotte FC","D.C. United","Inter Miami CF","Nashville SC","Orlando City SC"]),
  Central:Object.freeze(["Chicago Fire FC","FC Cincinnati","Columbus Crew","Sporting Kansas City","Minnesota United FC","St. Louis CITY SC"]),
  Northwest:Object.freeze(["Colorado Rapids","Portland Timbers","Real Salt Lake","Seattle Sounders FC","San Jose Earthquakes","Vancouver Whitecaps"]),
  Southwest:Object.freeze(["Austin FC","FC Dallas","Houston Dynamo FC","LAFC","LA Galaxy","San Diego FC"]),
});
const mlsClubs=Object.freeze(Object.values(mlsDivisions).flat());
const mlsClubIndex=new Map(mlsClubs.map((club,i)=>[club,i]));
// Conferences exist for the last time in the Sprint Season.
const mlsEast=new Set([...mlsDivisions.Northeast,...mlsDivisions.Southeast,"Chicago Fire FC","FC Cincinnati","Columbus Crew"]);
const mlsConferences=Object.freeze({Eastern:Object.freeze(mlsClubs.filter(c=>mlsEast.has(c))),Western:Object.freeze(mlsClubs.filter(c=>!mlsEast.has(c)))});
// Five balanced 34-round schedules sharing one set of hosts, two characters per
// match. Built by tools/league-expansion/build-mls-schedule.cjs.
const mlsScheduleCode="0123456789abcdefghijklmnopqrst";
const mlsScheduleTemplates=Object.freeze([
  "2l4g8s9pb5dieof6jhkam7n3qcr1t02031546879abdcfgheimjklnpqrtso071a3t8f94bicperg2k5lhmsndojq60n1l2b4856djepf7haicmoq3r9sktg3h5m647c8i90asdqgrjbk1ltneo2pf0315428a96b7cfeghdijknmlqrspto2q596e74adftg3i1j0l8mcnophrksb0p2j3s4e6r8m9kb1d5fngih7ocqlta1j3m5h7r9fa2cbe8kdl0nqo4p6sgti0421536b7a89degchfiljnmkqorpst1t4qa3bpcsdlemf5h0i7j9k2ngo6r80b2d3k5e6c7g8n9mf4lrohpaqis1tj0f1q4s6t75blcagoh2i9jek8mdpnr3103452879ba6chdgefkiljnmopsrtq0r2738anbtf1g9h4isjcl5m6odpkqe0o4j5i6l718t9hc3dpebgqkfm2nsra162c3iaqbde7hmj5kgl9o8p4rfs0tn0m194r5p637k82aecndtfogjihqbsl052341769ab8ecfdghklmjniptqsro396k8gc0d4e2hqirjplamfnbo1s7t50d1h2i3f4k5s6j7o9nagbrclp8qmte1c4ad9e0flg6h8ipj3kqmtn7obr5s26h7j819qaobfc5eki0lgn2p3rmsdt40k1n2f3o4b589eaid6gmhsjrlpq7tc5g607l8qbhc9d1e3faktm4oip2rnsj2t3d7p809oajbmcrfsg1hki4len6q50a1e264c5nd8gbifjqkol3pmrhs9t7376s8c92a5eifjhtkbm1n4olpgq0rd0g1p2r4l5o7db3ckhni6j8maqfset9243051697ba8dhfcgejilmnkotpsrq0213458697bacdehgfkjminlosqptr143250678ba9cedfhginjmlkorsqtp0125436a78b9fegdhcikjlmnpoqtrs12354098a7b6cgedfhkmlinjoqprts",
  "1t263f5o7480dlhki9jengpaqcrmsb031542769ab8degchfiljnmkptqsro0n273i64aqbhcperf5k8lgmdojs1t94e567o8t90c3g2ihjbkamsndpfqlr10p1n3m4c9kagbfdie8h2lro6q7sjt52031546879abecfdghklmjniopsrtq071q2d4s8g9ecbhai6j5ktl3mopnrf1h384l5i7pa2d9emfsgjnbocq6rkt00a63718nb5creogqhti4j9kdmfp2sl042153879ba6dcfghekiljnmqrspto16374g5s9hbmckepfai0j8ltnqo2rd2i6l7581anbrc0djgokfm4phq3s9te0d1c394r5e6j7laiftgbhskqn2o8pm0523418a96b7chdgefimjklnqorpst0b1a3s5p6k92d4fogrhqjcl8m7neti2j4q5n6s7c8fadb1eih0kgmtolp3r91p3h8m9ocad5flg6i7j0k2qbrnset40m2q4k586e7ga3bdf1ipjrl9nsohtc1034526b7a89cfeghdijknmlpqrtso0k2r8i9nc5dpf6g1h4j3leobqms7ta2f4j9qasbtd1e7h8ickol0m6n3pgr51l3k4b5m6h7raec9fjgiodp8q0s2tn0f2b8c94d6e3h7isjqk5lpm1noratg0g193o5h6t7kajbiclfnm2p4qer8sd2c4a6r8qb3dtekg9hmifjpl5n7o1s00o1j3d5g8s9pe2f4kblamcn6qirht71e2t607j9ma5blcsd8g3hniro4pkqf0r2l3t4859cndqebf7jhk1maoip6sg6c7d829faobpe0gmi1lhn4q5r3sktj143250697ba8fegdhckjminloqprts0213458697bacedfhginjmlkpoqtrs243051678ba9cgedfhkmlinjorsqtp1235406a78b9cdehgfikjlmnotpsrq01254398a7b6dhfcgejilmnkosqptr",
  "2d3f4q5h8s90aecli6kbm7nopgr1tj052341769ab8chdgefimjklnqorpst195i6l7c80asfjgrhqk2m4nbodp3te0f3t568mb1c9eijhkolgndp4q7ras21e2c4a60759mdtfngqhsipjbl3o8rk042153879ba6cfeghdijknmlqrspto0o1q3s4e6kbtd9f5gijcl8m2n7parh2t7r8g9fa5bpckdlhmi0jen3o4q6s10b1n2j3m4r586c7gepfohakql9sdti1034528a96b7ecfdghiljnmkptqsro0g2l6r7p8f9qa3bmc5dihtk1n4ojse16485e7kcng3ihl0mao2pfqbrdsjt90n1l374c6s9oagbid5e8fthkjqp2rm2031546b7a89degchfklmjniopsrtq0k1p92adb3creog6i4j8lhmfnsq5t70m1j2b4g9ed8fahnktl5oip6qcr3s7394l5m6t7182aocsergbh0ifjpkdnq2f3k5p819nbhcad4e7gjlrmso6qit00315426879abdcfghekiljnmpqrtso072r5s638cbdekf4gmi1j9ohpnqlta3i7o94aqb5cpd6h2j0kflem1r8sgtn1h3d4s7j8t9pe2flickam6ngobq0r50r2q4k5o6eanc3djf1g9h8i7ltpmsb1c386h7laibfgoj5mdn2pkqer9s0t40a274j8i9hbrd1emfsk5lpn6ocq3tg5n64a2c0dqebg1h7i9j3mtolp8rfsk0d1a2i3o5g74blf6jrk8nephqms9tc3h4b6j8q9kdpe0f7g2islamco1rnt50p1t26597d8najcbe3h4irkgmoqfsl1235406a78b9dhfcgejilmnkotpsrq2430518697bacdehgfikjlmnosqptr012543697ba8cedfhgkmlinjorsqtp02134598a7b6cgedfhinjmlkpoqtrs143250678ba9fegdhckjminloqprts",
  "2i3f567l9qbmepg1htjck8n4odras00315426879abdegchfimjklnqrspto2l3s4k8190bdcaeif5mtn6ojpgq7rh0a2q3o5e6r8g9ndlf7h4icjpktm1sb0f164s7kadc3e8g9jhlrn2obpmq5ti2031548a96b7dcfgheijknmlpqrtso0k192f486t75a3csdqgijblpneohrm3d5g6l7194bheofjirkamcp8q0s2tn1p2r3i4q80aebtc9djhmkfl5n7o6sg0421536b7a89ecfdghiljnmkptqsro0n1h2j384r5o9pcbdif6gmkqlaset74c7j8sa5bfd6e0hkm2ngolp3qir1t90b1a276e8t9oc5fngrihjql3mdp4sk103452879ba6cfeghdkiljnmopsrtq4e607cb5d8flg3hnisk2o1paqmr9tj0d1q2b5h7g9fascpeki4j3ltm6nor8073m4a5n6j8fbrdph2k1lgoiqcs9te1l6s7d8ma2cre3f4gohqi9j5nbpkt0052341769ab8chdgefklmjniqorpst1n375s6k8qgbh0ifjel9maocp2rdt40r4j5m7p9haiebf1g2kol8n3q6sdtc1j2t3k6h7o8n9eagbic0d4mspfqlr51t4l6cbpemfagqh8i0j9k5ndo2r3s70p264b598ianckd1e7fsjrlhmoq3tg0g1e2c3t58749maobli6kdnqphrfsj6382cnd9ergjhaipkbl0m7o4qfs1t50m3h4g5i7r9kaqb1cldte2foj8nsp61c2d395p64hsi7j0kglemfo8qbrnta0o8c92ajb3d5ftg6h7i1m4pnqerksl021345697ba8cdehgfjilmnkosqptr2430518697bacgedfhkjminlotpsrq0125436a78b9dhfcgeikjlmnpoqtrs12354098a7b6cedfhgkmlinjorsqtp143250678ba9fegdhcinjmlkoqprts",
  "0p6e92ascbd5gohkifj8l3m7nqr1t40421536b7a89chdgefklmjniqorpst1j3d4l8q9eanb5f7grhsick2o6pmt00f162r48597ga3cndqeijbltmophsk0g6s819mcadph7i4j5kfnbo2qlr3te203154769ab8ecfdghijknmlqrspto0o1c274b6k8ia5gmhtjql9nep3rfsd3h5g749qbpckdje2f1irl0m6nso8ta071t2l4c8s9naibde3f5jhkopgq6rm1034526879abdegchfimjklnopsrtq0a3t4g5o7k8fbhcld6epm1n2qir9sj1n2t6c90aebmfoh8isj3k5lgp4q7rd1e394k5i607p82crdlfngqmaohsbtj052341879ba6cfeghdkiljnmptqsro3m5e6r7lbtd4fsg2hni1j9kaocp8q00d1p2i384q9kajebf6lhmcnor5s7tg4r6l758ta2c0d9ihjpkbmfngo1q3se0k1q2d3s5n6j7obiemg9h4l8pfratc0315428a96b7dcfgheiljnmkpqrtso6h94adcpergbi0k8l5m2n3ojqfs1t70m1l263i5s7j8gc9dtekf4hqobparn2q4e5h718c9faob3ipj0kdlrmtn6sg0b3764c5d8eoflg1hai9jrpkqms2tn1a2c3f5p6t7d809hgjlemsn4oiqbrk0n2f4jagbrc3d1e8hmi7kqolp6s9t53k4s567r8n9ob1ftgih0jclamdp2qe1h2b5m63aqcsdie0fjkglpn7o4r8t90r194a7c8mbfg3h2i6jektodpnq5sl2j3o589pble7fag6k1m4ndqcrhs0ti021345678ba9cedfhgjilmnkotpsrq1432506a78b9dhfcgeikjlmnorsqtp0125438697bacgedfhkjminlpoqtrs243051697ba8cdehgfkmlinjosqptr12354098a7b6fegdhcinjmlkoqprts",
]);
const mlsIsSprint=year=>year===2026;
const mlsSeasonLabel=year=>mlsIsSprint(year)?"2027 Sprint":year+"/"+String(year+1).slice(2);
const mlsGroups=year=>mlsIsSprint(year)?mlsConferences:mlsDivisions;
const mlsGameCount=year=>mlsIsSprint(year)?210:510;
const mlsShift=(date,days)=>worldLedgerDate(worldLedgerDay(date)+days);
function mlsSaturday(year,month,earliest){const d=new Date(Date.UTC(year,month-1,earliest));d.setUTCDate(earliest+(6-d.getUTCDay()+7)%7);return d.toISOString().slice(0,10);}
// 22 Saturdays from mid-July to mid-December, no matches in January, then 12
// Saturdays ending on the last Saturday of April.
function mlsRoundDate(year,round){
  return round<22?mlsShift(mlsSaturday(year,7,15),round*7):mlsShift(mlsSaturday(year+1,4,24),(round-33)*7);
}
// [round, leg] order: one leg per Sprint round; two legs in the first two rounds
// from 2027/28.
const mlsPlayoffLegs=year=>mlsIsSprint(year)?[[0,0],[1,0],[2,0],[3,0]]:[[0,0],[0,1],[1,0],[1,1],[2,0],[3,0]];
function mlsPlayoffDates(year){
  if(mlsIsSprint(year))return ["2027-05-12","2027-05-16","2027-05-22","2027-05-29"];
  const first=mlsSaturday(year+1,5,1);return [0,4,7,11,15,21].map(n=>mlsShift(first,n));
}
const mlsRoundNames=year=>mlsIsSprint(year)?["Conference quarter-finals","Conference semi-finals","Conference finals","MLS Cup"]:["First round","Quarter-finals","Semi-finals","MLS Cup"];
function mlsGeneratedGames(year){
  const index=year-2027,template=mlsScheduleTemplates[index%mlsScheduleTemplates.length],games=[];
  for(let i=0;i<510;i++){
    const pair=[0,1].map(n=>mlsScheduleCode.indexOf(template[i*2+n]));if(index%2)pair.reverse();
    games.push({day:worldLedgerDay(mlsRoundDate(year,Math.floor(i/15))),home:pair[0],away:pair[1],score:null});
  }
  return games;
}
function newMlsSeason(year){
  worldSeasonYear(year);if(mlsIsSprint(year))throw Error("The Sprint Season needs its real fixtures");
  return {version:mlsRecordVersion,year,games:mlsGeneratedGames(year),real:[],playoffDates:mlsPlayoffDates(year).map(worldLedgerDay),playoffs:[]};
}
// The real Sprint Season. Unconfirmed matches from before the career starts get
// a free date; if none is left before the playoffs they are settled by simulation.
function openMlsSprint(source,startDate,strength){
  const settled=new Set(),games=[];
  for(const row of [...source.realResults,...source.fixtures]){
    const [date,home,away,hg,ag]=row,score=row.length===5&&date<=startDate?worldLedgerScore(hg,ag):null;
    games.push({day:worldLedgerDay(date),home:mlsClubIndex.get(home),away:mlsClubIndex.get(away),score});
  }
  const order=g=>[g.day,g.home,g.away];
  games.sort((a,b)=>order(a)[0]-order(b)[0]||a.home-b.home||a.away-b.away);
  games.forEach((g,i)=>{if(g.score)settled.add(i);});
  const now=worldLedgerDay(startDate),dates=mlsPlayoffDates(2026).map(worldLedgerDay),last=dates[0]-3;
  for(const g of games)if(!g.score&&g.day<now){
    const busy=new Set(games.filter(o=>o!==g&&[o.home,o.away].some(c=>c===g.home||c===g.away)).map(o=>o.day));
    for(let day=now+1;day<=last;day++)if(![-1,0,1].some(n=>busy.has(day+n))){g.day=day;break;}
  }
  const real=new Set(games.filter((g,i)=>settled.has(i)));
  games.sort((a,b)=>a.day-b.day||a.home-b.home||a.away-b.away);
  const record={version:mlsRecordVersion,year:2026,games,real:games.flatMap((g,i)=>real.has(g)?[i]:[]),playoffDates:dates,playoffs:[]};
  advanceMlsRecord(record,mlsShift(startDate,-1),strength);
  return validateMlsRecord(record);
}
function mlsEmptyRow(club){return {club,played:0,wins:0,draws:0,losses:0,gf:0,ga:0,points:0,awayGf:0,awayGa:0};}
// Points, wins, goal difference, goals, then away and home goals, in MLS's 2026
// order. Cards are not simulated, so that step is skipped. A fixed draw is last.
function mlsRankRows(rows,year){
  const draw=new Map(rows.map(r=>[r.club,worldRandom(r.club+":"+year+":mls-draw")()]));
  const keys=[r=>r.points,r=>r.wins,r=>r.gf-r.ga,r=>r.gf,r=>r.awayGf-r.awayGa,r=>r.awayGf,r=>(r.gf-r.awayGf)-(r.ga-r.awayGa),r=>r.gf-r.awayGf,r=>draw.get(r.club)];
  return rows.sort((a,b)=>{for(const key of keys){const d=key(b)-key(a);if(d)return d;}return a.club.localeCompare(b.club,"en-GB");});
}
function mlsTable(record,clubs=mlsClubs,within=false){
  const wanted=new Set(clubs.map(c=>mlsClubIndex.get(c))),rows=new Map([...wanted].map(i=>[i,mlsEmptyRow(mlsClubs[i])]));
  for(const {home,away,score} of record.games){
    if(!score||within&&!(wanted.has(home)&&wanted.has(away)))continue;
    for(const [club,gf,ga,isAway] of [[home,score[0],score[1],false],[away,score[1],score[0],true]]){
      const r=rows.get(club);if(!r)continue;
      r.played++;r.gf+=gf;r.ga+=ga;if(isAway){r.awayGf+=gf;r.awayGa+=ga;}
      if(gf>ga){r.wins++;r.points+=3;}else if(gf===ga){r.draws++;r.points++;}else r.losses++;
    }
  }
  const list=[...rows.values()];
  return list.some(r=>r.played)?mlsRankRows(list,record.year):list.sort((a,b)=>a.club.localeCompare(b.club,"en-GB"));
}
// Division places count only the ten divisional matches.
const mlsGroupTable=(record,group)=>mlsTable(record,mlsGroups(record.year)[group],!mlsIsSprint(record.year));
const mlsRegularComplete=record=>record.games.every(g=>g.score);
// Sprint: the top eight of each conference. Later: five division winners plus
// the next 11 clubs, all seeded by the single table.
function mlsQualifiers(record,table=mlsTable(record)){
  if(mlsIsSprint(record.year))return Object.keys(mlsConferences).map(g=>mlsGroupTable(record,g).slice(0,8).map(r=>r.club));
  const winners=new Set(Object.keys(mlsDivisions).map(g=>mlsGroupTable(record,g)[0].club)),order=table.map(r=>r.club);
  const rest=new Set(order.filter(c=>!winners.has(c)).slice(0,11));
  return [order.filter(c=>winners.has(c)||rest.has(c))];
}
function mlsFirstRound(record,table){
  const fields=mlsQualifiers(record,table);
  const seeds=mlsIsSprint(record.year)?[[1,8],[4,5],[2,7],[3,6]]:[[1,16],[8,9],[4,13],[5,12],[2,15],[7,10],[3,14],[6,11]];
  return fields.flatMap(f=>seeds.map(p=>p.map(n=>f[n-1])));
}
// One leg: [home, away] goals, then extra time, then penalties, when needed.
// For two legs the second carries both, and the aggregate has no away-goal rule.
function mlsTieWinner(legs){
  const last=legs.at(-1),[h,a]=last.result;let home=h,away=a;
  if(legs.length===2){home+=legs[0].result[1];away+=legs[0].result[0];}
  const level=home===away;
  if(last.result.length>2){if(!level)throw Error("Unneeded extra time");home+=last.result[2];away+=last.result[3];}
  else if(level)throw Error("Playoff tie without extra time");
  if(last.result.length>4){if(home!==away||last.result[4]===last.result[5])throw Error("Invalid playoff shoot-out");home+=last.result[4];away+=last.result[5];}
  if(home===away)throw Error("Undecided playoff tie");
  return home>away?last.home:last.away;
}
// Pairings, hosts and dates always follow from the table and earlier results.
// Only results are stored, so a save cannot hold an impossible bracket.
function mlsBracket(record){
  if(!mlsRegularComplete(record))return {rounds:[],champion:null,next:null};
  const table=mlsTable(record),rank=new Map(table.map((r,i)=>[r.club,i])),schedule=mlsPlayoffLegs(record.year),rounds=[];
  let pairs=mlsFirstRound(record,table),at=0,next=null;
  for(let step=0;step<schedule.length;){
    const round=schedule[step][0],legs=schedule.filter(s=>s[0]===round).length;
    const ties=pairs.map(pair=>{const [high,low]=pair.slice().sort((a,b)=>rank.get(a)-rank.get(b));return {clubs:[high,low],legs:[],winner:null};});
    for(let leg=0;leg<legs;leg++,step++)for(const tie of ties){
      const hosted=leg===legs-1,match={index:at,round,leg,date:worldLedgerDate(record.playoffDates[step]),home:tie.clubs[hosted?0:1],away:tie.clubs[hosted?1:0],result:record.playoffs[at]??null,first:leg?tie.legs[0]:null};
      if(!match.result)next??=match;tie.legs.push(match);at++;
    }
    for(const tie of ties)if(tie.legs.every(l=>l.result))tie.winner=mlsTieWinner(tie.legs);
    rounds.push({round,name:mlsRoundNames(record.year)[round],ties});
    if(ties.some(t=>!t.winner))return {rounds,champion:null,next};
    pairs=[];for(let i=0;i+1<ties.length;i+=2)pairs.push([ties[i].winner,ties[i+1].winner]);
  }
  return {rounds,champion:rounds.at(-1).ties[0].winner,next:null};
}
function mlsPlayoffResult(match,strength,year){
  const key="mls:"+year+":playoff:"+match.round+":"+match.leg+":"+match.home+":"+match.away,h=strength(match.home),a=strength(match.away);
  const result=worldScore(h,a,key,mlsId),twoLegs=!mlsIsSprint(year)&&match.round<2;
  if(twoLegs&&match.leg===0)return result;
  const before=match.first?.result??[0,0];
  if(result[0]+before[1]!==result[1]+before[0])return result;
  const random=worldRandom(key+":extra"),means=worldScoreMeans(h,a,mlsId);
  const extra=means.map(m=>worldPoisson(m/3,random));result.push(...extra);
  if(extra[0]!==extra[1])return result;
  const shoot=worldRandom(key+":penalties"),pens=[0,0];
  for(let kick=0;kick<5;kick++)for(const side of [0,1]){
    if(pens[side]+5-kick<pens[1-side]||pens[1-side]+5-kick-(side?1:0)<pens[side])continue;
    if(shoot()<.75)pens[side]++;
  }
  while(pens[0]===pens[1]){const kicks=[shoot()<.75,shoot()<.75];pens[0]+=Number(kicks[0]);pens[1]+=Number(kicks[1]);}
  result.push(...pens);return result;
}
function advanceMlsRecord(record,through,strength=null){
  if(!record)return 0;
  const limit=worldLedgerDay(through),cache=new Map();let changed=0;
  strength??=club=>worldClubStrength(club,true);
  const ability=c=>{if(!cache.has(c))cache.set(c,strength(c));return cache.get(c);};
  for(const g of record.games)if(!g.score&&g.day<=limit){
    const home=mlsClubs[g.home],away=mlsClubs[g.away];
    g.score=worldScore(ability(home),ability(away),"mls:"+record.year+":"+home+":"+away,mlsId);changed++;
  }
  if(record.playoffDates[0]>limit||!mlsRegularComplete(record))return changed;
  for(let match=mlsBracket(record).next;match&&worldLedgerDay(match.date)<=limit;match=mlsBracket(record).next){
    record.playoffs.push(mlsPlayoffResult(match,ability,record.year));changed++;
  }
  return changed;
}
const mlsSeasonComplete=record=>Boolean(mlsBracket(record).champion);
function validateMlsRecord(record,{complete=false,clockDate=null}={}){
  const year=worldSeasonYear(record?.year),sprint=mlsIsSprint(year),steps=mlsPlayoffLegs(year).length;
  if(record.version!==mlsRecordVersion||!Array.isArray(record.games)||record.games.length!==mlsGameCount(year)||!Array.isArray(record.real)||!Array.isArray(record.playoffs)
    ||!Array.isArray(record.playoffDates)||record.playoffDates.length!==steps)throw Error("Invalid MLS record");
  const low=worldLedgerDay(year+(sprint?1:0)+(sprint?"-02-01":"-07-01")),high=worldLedgerDay((year+1)+"-05-31"),clock=clockDate===null?null:worldLedgerDay(clockDate);
  const pairs=new Map(),days=new Set(),home=Array(30).fill(0),away=Array(30).fill(0),east=i=>mlsEast.has(mlsClubs[i]);let latest=0;
  for(const g of record.games){
    if(![g.home,g.away].every(i=>Number.isInteger(i)&&i>=0&&i<30)||g.home===g.away||!Number.isSafeInteger(g.day)||g.day<low||g.day>high)throw Error("Invalid MLS fixture");
    for(const c of [g.home,g.away]){const k=g.day+":"+c;if(days.has(k))throw Error("MLS club plays twice in a day");days.add(k);}
    const key=Math.min(g.home,g.away)+":"+Math.max(g.home,g.away);if(!pairs.has(key))pairs.set(key,[]);pairs.get(key).push(g.home);
    home[g.home]++;away[g.away]++;latest=Math.max(latest,g.day);
    if(g.score!==null){if(!Array.isArray(g.score)||g.score.length!==2)throw Error("Invalid MLS score");worldLedgerScore(...g.score);}
    if(clock!==null&&(g.score?g.day>clock:g.day<clock))throw Error("MLS result/clock mismatch");
  }
  const expected=sprint?7:17;
  if(home.some(n=>n!==expected)||away.some(n=>n!==expected))throw Error("Unbalanced MLS schedule");
  for(const [key,hosts] of pairs){
    const [a,b]=key.split(":").map(Number),rivals=Math.floor(a/6)===Math.floor(b/6);
    if(sprint?hosts.length!==1||east(a)!==east(b):hosts.length!==(rivals?2:1)||rivals&&hosts[0]===hosts[1])throw Error("Invalid MLS pairing");
  }
  if(new Set(record.real).size!==record.real.length||record.real.some(i=>!sprint||!record.games[i]?.score))throw Error("Invalid MLS real results");
  if(record.playoffDates.some((d,i)=>!Number.isSafeInteger(d)||d>high||d<=(i?record.playoffDates[i-1]:latest)))throw Error("Invalid MLS playoff dates");
  for(const r of record.playoffs){if(!Array.isArray(r)||![2,4,6].includes(r.length))throw Error("Invalid MLS playoff result");for(let i=0;i<r.length;i+=2)worldLedgerScore(r[i],r[i+1]);}
  if(record.playoffs.length&&!mlsRegularComplete(record))throw Error("MLS playoffs before the table is final");
  const bracket=mlsBracket(record),matches=bracket.rounds.flatMap(r=>mlsRoundMatches(r));
  if(record.playoffs.length!==matches.filter(m=>m.result).length)throw Error("Unknown MLS playoff result");
  if(matches.some(m=>m.result&&m.result.length>2&&!sprint&&m.round<2&&m.leg===0))throw Error("Extra time in a first leg");
  if(clock!==null&&matches.some(m=>m.result?worldLedgerDay(m.date)>clock:worldLedgerDay(m.date)<clock))throw Error("MLS playoff/clock mismatch");
  if(complete&&!bracket.champion)throw Error("Incomplete MLS season");
  return record;
}
const mlsRoundMatches=round=>round.ties[0].legs.flatMap((_,leg)=>round.ties.map(t=>t.legs[leg]));
// Save form: six characters per match (day, home, away, score), then the rest.
const mlsDigits=value=>{if(!Number.isInteger(value)||value<0||value>1295)throw Error("MLS value out of range");return value.toString(36).padStart(2,"0");};
function packMlsRecord(record){
  const base=worldLedgerDay(record.year+"-07-01");
  const games=record.games.map(g=>{
    if(g.score?.some(n=>n>34))throw Error("MLS score out of range");
    return mlsDigits(g.day-base)+g.home.toString(36)+g.away.toString(36)+(g.score?g.score.map(n=>n.toString(36)).join(""):"--");}).join("");
  return {version:record.version,year:record.year,games,real:record.real.slice(),playoffDates:record.playoffDates.slice(),playoffs:record.playoffs.map(r=>r.slice())};
}
function unpackMlsRecord(packed){
  if(!packed||Object.keys(packed).length!==6||packed.version!==mlsRecordVersion||typeof packed.games!=="string")throw Error("Unsupported MLS record");
  const year=worldSeasonYear(packed.year),base=worldLedgerDay(year+"-07-01");
  if(packed.games.length!==6*mlsGameCount(year)||!/^(?:[0-9a-z]{4}(?:--|[0-9a-y]{2}))+$/.test(packed.games))throw Error("Invalid MLS fixtures");
  const games=packed.games.match(/.{6}/g).map(s=>({day:base+parseInt(s.slice(0,2),36),home:parseInt(s[2],36),away:parseInt(s[3],36),score:s[4]==="-"?null:[parseInt(s[4],36),parseInt(s[5],36)]}));
  return {version:packed.version,year,games,real:packed.real,playoffDates:packed.playoffDates,playoffs:packed.playoffs};
}
const mlsSaveState=mls=>({current:packMlsRecord(mls.current),history:mls.history.map(packMlsRecord)});
function restoreMls(packed,year,clock){
  if(!packed||Object.keys(packed).length!==2||!Array.isArray(packed.history)||packed.history.length>year-2026)throw Error("Invalid MLS save");
  const current=validateMlsRecord(unpackMlsRecord(packed.current),{complete:clock.atEnd,clockDate:clock.date});
  if(current.year!==year)throw Error("Invalid MLS season");
  const history=packed.history.map((r,i)=>{const record=validateMlsRecord(unpackMlsRecord(r),{complete:true});if(record.year!==year-packed.history.length+i)throw Error("Invalid MLS archive years");return record;});
  if(history.length!==year-2026)throw Error("Missing MLS season");
  return {current,history};
}
function nextMlsSeason(mls,year){
  if(!mlsSeasonComplete(mls.current)||year!==mls.current.year+1)throw Error("MLS season incomplete");
  return {current:newMlsSeason(year),history:[...mls.history,mls.current]};
}
