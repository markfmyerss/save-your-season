const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const path=require('node:path');
const root=process.env.FORWARD_REVIEW_TEST_ROOT??path.resolve(__dirname,'../..');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const baseData=read('p2-opening-data.js')+'\n'+read('p2-external-data.js');
// Independently recorded approved decisions from the seven review batches.
const approved=[
 ["parissaintgermain:desiredoue", 83, 86], // Désiré Doué
 ["fcbayernmunich:luisdiaz", 84, 86], // Luis Díaz
 ["liverpool:bradleybarcola", 84, 85], // Bradley Barcola
 ["galatasaray:rafaelleao", 83, 85], // Rafael Leão
 ["manchestercity:jeremydoku", 84, 85], // Jérémy Doku
 ["intermilan:marcusthuram", 82, 85], // Marcus Thuram
 ["liverpool:hugoekitike", 84, 85], // Hugo Ekitike
 ["acmilan:christianpulisic", 81, 84], // Christian Pulisic
 ["juventusfc:kenanyildiz", 81, 84], // Kenan Yıldız
 ["manchesterunited:matheuscunha", 84, 83], // Matheus Cunha
 ["manchesterunited:bryanmbeumo", 83, 83], // Bryan Mbeumo
 ["arsenal:kaihavertz", 83, 82], // Kai Havertz
 ["manchesterunited:benjaminsesko", 82, 80], // Benjamin Šeško
 ["astonvilla:nicolasjackson", 82, 84], // Nicolas Jackson
 ["arsenal:nonimadueke", 82, 80], // Noni Madueke
 ["brentford:kevinschade", 82, 79], // Kevin Schade
 ["manchesterunited:amad", 82, 79], // Amad
 ["sunderland:brianbrobbey", 82, 79], // Brian Brobbey
 ["asmonaco:folarinbalogun", 82, 79], // Folarin Balogun
 ["manchestercity:antoinesemenyo", 84, 85], // Antoine Semenyo
 ["fcbarcelona:anthonygordon", 84, 83], // Anthony Gordon
 ["liverpool:codygakpo", 84, 83], // Cody Gakpo
 ["realmadrid:yandiomande", 83, 84], // Yan Diomande
 ["chelsea:joaopedro", 83, 84], // João Pedro
 ["arsenal:viktorgyokeres", 83, 84], // Viktor Gyökeres
 ["westhamunited:jarrodbowen", 83, 84], // Jarrod Bowen
 ["fenerbahce:masongreenwood", 83, 83], // Mason Greenwood
 ["brentford:igorthiago", 83, 83], // Igor Thiago
 ["chelsea:pedroneto", 83, 82], // Pedro Neto
 ["manchestercity:ilimanndiaye", 83, 81], // Iliman Ndiaye
 ["asroma:donyellmalen", 83, 81], // Donyell Malen
 ["tottenhamhotspur:omarmarmoush", 82, 83], // Omar Marmoush
 ["parissaintgermain:ferrantorres", 82, 83], // Ferran Torres
 ["atleticodemadrid:alexbaena", 82, 83], // Álex Baena
 ["tottenhamhotspur:mohammedkudus", 82, 82], // Mohammed Kudus
 ["manchesterunited:marcusrashford", 82, 81], // Marcus Rashford
 ["sscnapoli:rasmushojlund", 82, 81], // Rasmus Højlund
 ["juventusfc:nickwoltemade", 82, 81], // Nick Woltemade
 ["acmilan:goncaloramos", 82, 81], // Gonçalo Ramos
 ["newcastleunited:harveybarnes", 82, 81], // Harvey Barnes
 ["crystalpalace:ismailasarr", 82, 80], // Ismaïla Sarr
 ["staderennaisfc:estebanlepaul", 82, 80], // Estéban Lepaul
 ["realmadrid:rodrygo", 81, 85], // Rodrygo
 ["borussiadortmund:serhouguirassy", 81, 85], // Serhou Guirassy
 ["atleticodemadrid:ademolalookman", 81, 84], // Ademola Lookman
 ["chelsea:estevao", 81, 79], // Estêvão
 ["parissaintgermain:maghnesakliouche", 81, 83], // Maghnes Akliouche
 ["crystalpalace:jeanphilippemateta", 81, 83], // Jean-Philippe Mateta
 ["tottenhamhotspur:savio", 81, 82], // Sávio
 ["sportingcp:luissuarez", 81, 82], // Luis Suárez
 ["newcastleunited:yoanewissa", 81, 82], // Yoane Wissa
 ["villarrealcf:albertomoleiro", 81, 81], // Alberto Moleiro
 ["afcbournemouth:elijuniorkroupi", 81, 81], // Eli Junior Kroupi
 ["arsenal:christostzolis", 81, 81], // Chrīstos Tzolīs
 ["realbetisbalompie:antony", 81, 81], // Antony
 ["realbetisbalompie:abdeezzalzouli", 81, 81], // Abde Ezzalzouli
 ["villarrealcf:georgesmikautadze", 81, 80], // Georges Mikautadze
 ["vfbstuttgart:jamieleweling", 81, 80], // Jamie Leweling
 ["afcbournemouth:evanilson", 81, 80], // Evanilson
 ["crystalpalace:jorgenstrandlarsen", 81, 80], // Jørgen Strand Larsen
 ["nottinghamforest:danndoye", 81, 80], // Dan Ndoye
 ["newcastleunited:matiasfernandezpardo", 81, 79], // Matias Fernandez-Pardo
 ["liverpool:victormunoz", 81, 79], // Víctor Muñoz
 ["newcastleunited:anthonyelanga", 81, 79], // Anthony Elanga
 ["brentford:dangoouattara", 81, 81], // Dango Ouattara
 ["nottinghamforest:liamdelap", 81, 79], // Liam Delap
 ["everton:thiernobarry", 81, 80], // Thierno Barry
 ["athleticbilbao:nicowilliams", 80, 85], // Nico Williams
 ["realsociedad:mikeloyarzabal", 80, 84], // Mikel Oyarzabal
 ["atleticodemadrid:jonathandavid", 80, 83], // Jonathan David
 ["fcbarcelona:karimadeyemi", 80, 83], // Karim Adeyemi
 ["realmadrid:brahimdiaz", 80, 83], // Brahim Díaz
 ["vfbstuttgart:denizundav", 80, 83], // Deniz Undav
 ["tottenhamhotspur:dominicsolanke", 80, 82], // Dominic Solanke
 ["besiktas:dusanvlahovic", 80, 82], // Dusan Vlahovic
 ["como1907:moisekean", 80, 82], // Moise Kean
 ["fcbayernmunich:sergegnabry", 80, 82], // Serge Gnabry
 ["besiktas:leandrotrossard", 80, 82], // Leandro Trossard
 ["rbleipzig:antonionusa", 80, 82], // Antonio Nusa
 ["rbleipzig:christophernkunku", 80, 81], // Christopher Nkunku
 ["juventusfc:randalkolomuani", 80, 81], // Randal Kolo Muani
 ["afcbournemouth:justinkluivert", 80, 81], // Justin Kluivert
 ["eintrachtfrankfurt:jonathanburkardt", 80, 81], // Jonathan Burkardt
 ["everton:jackgrealish", 80, 79], // Jack Grealish
 ["leedsunited:harrywilson", 80, 81], // Harry Wilson
 ["fulham:alexiwobi", 80, 79], // Alex Iwobi
 ["olympiquemarseille:igorpaixao", 80, 81], // Igor Paixão
 ["olympiquemarseille:aminegouiri", 80, 80], // Amine Gouiri
 ["atleticodemadrid:giulianosimeone", 80, 80], // Giuliano Simeone
 ["rcstrasbourgalsace:joaquinpanichelli", 80, 80], // Joaquín Panichelli
 ["intermilan:pioesposito", 80, 80], // Pio Esposito
 ["afcbournemouth:rayan", 80, 82], // Rayan
 ["nottinghamforest:igorjesus", 80, 80], // Igor Jesus
 ["brightonhovealbion:georginiorutter", 80, 80], // Georginio Rutter
 ["nottinghamforest:callumhudsonodoi", 80, 79], // Callum Hudson-Odoi
 ["newcastleunited:bazoumanatoure", 80, 79], // Bazoumana Touré
 ["1fckoln:saidelmala", 80, 79], // Said El Mala
 ["borussiadortmund:maximilianbeier", 80, 79], // Maximilian Beier
 ["tsg1899hoffenheim:fisnikasllani", 80, 79], // Fisnik Asllani
 ["atalantabc:nikolakrstovic", 80, 79], // Nikola Krstović
 ["everton:brennanjohnson", 80, 79], // Brennan Johnson
 ["leedsunited:noahokafor", 80, 79], // Noah Okafor
 ["leedsunited:dominiccalvertlewin", 80, 82], // Dominic Calvert-Lewin
 ["scfreiburg:yuitosuzuki", 80, 79], // Yuito Suzuki
 ["fulham:gonzalogarcia", 80, 78], // Gonzalo García
 ["atalantabc:jonathanrowe", 80, 78], // Jonathan Rowe
 ["brentford:keanelewispotter", 80, 78], // Keane Lewis-Potter
 ["newcastleunited:williamosula", 80, 77], // William Osula
 ["benfica:vangelispavlidis", 79, 83], // Vangelis Pavlidis
 ["bayer04leverkusen:patrikschick", 79, 83], // Patrik Schick
 ["atleticodemadrid:alexandersorloth", 79, 83], // Alexander Sørloth
 ["acffiorentina:pedrogoncalves", 79, 83], // Pedro Gonçalves
 ["bayer04leverkusen:moussadiaby", 79, 82], // Moussa Diaby
 ["olympiquelyon:loisopenda", 79, 82], // Loïs Openda
 ["galatasaray:leroysane", 79, 82], // Leroy Sané
 ["atalantabc:gianlucascamacca", 79, 81], // Gianluca Scamacca
 ["fcbarcelona:gabrieljesus", 79, 81], // Gabriel Jesus
 ["sscnapoli:davidneres", 79, 81], // David Neres
 ["juventusfc:franciscoconceicao", 79, 81], // Francisco Conceição
 ["asroma:matiassoule", 79, 81], // Matías Soulé
 ["juventusfc:nicogonzalez", 79, 81], // Nico González
 ["losclille:ayaseueda", 79, 81], // Ayase Ueda
 ["ogcnice:mohamedamoura", 79, 81], // Mohamed Amoura
 ["galatasaray:barisalperyilmaz", 79, 81], // Baris Alper Yilmaz
 ["sunderland:malickfofana", 79, 80], // Malick Fofana
 ["psveindhoven:ricardopepi", 79, 80], // Ricardo Pepi
 ["tottenhamhotspur:richarlison", 79, 80], // Richarlison
 ["vfbstuttgart:ermedindemirovic", 79, 80], // Ermedin Demirovic
 ["realbetisbalompie:troyparrott", 79, 80], // Troy Parrott
 ["asroma:santiagocastro", 79, 80], // Santiago Castro
 ["manchesterunited:joshuazirkzee", 79, 78], // Joshua Zirkzee
 ["chelsea:jamiegittens", 79, 78], // Jamie Gittens
 ["acmilan:omarihutchinson", 79, 78], // Omari Hutchinson
 ["liverpool:riongumoha", 79, 76], // Rio Ngumoha
 ["astonvilla:ibrahimmbaye", 79, 78], // Ibrahim Mbaye
 ["realsociedad:takefusakubo", 78, 80], // Takefusa Kubo
 ["bolognafc1909:riccardoorsolini", 78, 82], // Riccardo Orsolini
 ["asroma:paulodybala", 77, 82], // Paulo Dybala
 ["athleticbilbao:inakiwilliams", 78, 81], // Iñaki Williams
 ["fenerbahce:romelulukaku", 77, 81], // Romelu Lukaku
 ["braga:ricardohorta", 78, 81], // Ricardo Horta
 ["tsg1899hoffenheim:andrejkramaric", 76, 80], // Andrej Kramaric
 ["nottinghamforest:chriswood", 78, 80], // Chris Wood
 ["bolognafc1909:artemdovbyk", 78, 80], // Artem Dovbyk
 ["realbetisbalompie:cuchohernandez", 78, 80], // Cucho Hernández
 ["juventusfc:edonzhegrova", 76, 80], // Edon Zhegrova
 ["fcporto:santiagogimenez", 78, 79], // Santiago Gimenez
 ["rbleipzig:johanbakayoko", 78, 79], // Johan Bakayoko
 ["olympiacos:leonbailey", 78, 79], // Leon Bailey
 ["chelsea:dannywelbeck", 78, 79], // Danny Welbeck
 ["ajaxamsterdam:viktortsygankov", 78, 79], // Viktor Tsygankov
 ["benfica:dodilukebakio", 78, 79], // Dodi Lukébakio
 ["ipswichtown:daizenmaeda", 78, 79], // Daizen Maeda
 ["asmonaco:takumiminamino", 78, 79], // Takumi Minamino
 ["liverpool:federicochiesa", 77, 78], // Federico Chiesa
 ["benfica:jhonduran", 77, 78], // Jhon Durán
 ["realmadrid:endrick", 78, 78], // Endrick
 ["acffiorentina:francomastantuono", 78, 77], // Franco Mastantuono
 ["astonvilla:alejandrogarnacho", 78, 77], // Alejandro Garnacho
 ["tottenhamhotspur:mykhailomudryk", 78, 76], // Mykhailo Mudryk
 ["brightonhovealbion:evanferguson", 77, 76], // Evan Ferguson
 ["arsenal:maxdowman", 77, 73], // Max Dowman
 ["manchesterunited:shealacey", 74, 71], // Shea Lacey
 ["realmadrid:kylianmbappe", 92, 92], // Kylian Mbappé
 ["manchestercity:erlinghaaland", 92, 92], // Erling Haaland
 ["fcbarcelona:lamineyamal", 90, 91], // Lamine Yamal
 ["fcbayernmunich:harrykane", 90, 91], // Harry Kane
 ["realmadrid:viniciusjunior", 90, 90], // Vinicius Junior
 ["fcbayernmunich:michaelolise", 88, 90], // Michael Olise
 ["arsenal:bukayosaka", 89, 88], // Bukayo Saka
 ["parissaintgermain:ousmanedembele", 89, 89], // Ousmane Dembélé
 ["parissaintgermain:khvichakvaratskhelia", 88, 87], // Khvicha Kvaratskhelia
 ["intermilan:lautaromartinez", 88, 88], // Lautaro Martínez
 ["fcbarcelona:raphinha", 88, 90], // Raphinha
 ["atleticodemadrid:julianalvarez", 87, 87], // Julián Álvarez
 ["liverpool:alexanderisak", 87, 86], // Alexander Isak
 ["galatasaray:victorosimhen", 86, 86], // Victor Osimhen
 ["trabzonspor:mohamedsalah", 86, 85], // Mohamed Salah
].map(([key,rating,to])=>({key,rating,to}));
const source=read('p2-opening-catalogue.js');
const run=(code,{restored=false,version=null,query=null,canStartCareer=true,managedClub='Manchester United'}={})=>{
 const ctx=vm.createContext({restoredSeason:restored?{opening:version?{p2OpeningCatalogue:version}:{}}:null,
 careerParams:new URLSearchParams(query?{opening:query}:{}),canStartCareer,worldCanonicalClub:x=>x,
 snapshot:{},managedClub,managedClubId:1,realLoanReturnForPlayer:()=>false,domesticCupClubMap:new Map(),goalModelVersion:1});
 vm.runInContext(baseData+'\n'+read('market-expansion-policy.js')+'\n'+code,ctx);
 return vm.runInContext(`JSON.stringify({
 version:p2OpeningVersion,enabled:p2OpeningEnabled,external:p2ExternalEnabled,
 primary:[...p2KeyIndex.values()].map(e=>[e.key,e.position,e.overall,e.confidence,e.denied,p2InitialOverall(p2OpeningPlayer(e)),p2OpeningPlayer(e)]),
 externalRows:[...p2ExternalKeyIndex.values()].map(e=>[e.key,e.position,e.overall,e.confidence,false,p2InitialOverall(p2ExternalPlayer(e)),p2ExternalPlayer(e)]),
 managed:snapshot.players,primaryMarket:p2PrimaryMarketPlayers(()=> 'League'),externalMarket:p2ExternalMarketPlayers(),
 sourcePrimary:p2OpeningData,sourceExternal:p2ExternalData
 })`,ctx);
};
const prev=JSON.parse(run(source,{restored:true,version:'p2e6-opening-v1'})), fresh=JSON.parse(run(source,{restored:true,version:'p2e6-opening-v2-forwards'}));
assert.equal(prev.version,'p2e6-opening-v1');assert.equal(fresh.version,'p2e6-opening-v2-forwards');
const oldPreview=JSON.parse(run(source,{restored:true,version:'p2e1-opening-v1'}));
assert.equal(oldPreview.version,'p2e1-opening-v1');assert.equal(oldPreview.external,false);
assert.equal(JSON.parse(run(source,{query:'p2e1'})).version,'p2e1-opening-v1');
assert.equal(JSON.parse(run(source,{query:'legacy'})).enabled,false);
assert.equal(JSON.parse(run(source,{restored:true})).enabled,false);
const restored=JSON.parse(run(source,{restored:true,version:fresh.version,query:'legacy'}));
assert.deepEqual(restored.primary,fresh.primary);assert.deepEqual(restored.externalRows,fresh.externalRows);
assert.deepEqual(fresh.sourcePrimary,prev.sourcePrimary);assert.deepEqual(fresh.sourceExternal,prev.sourceExternal);
const allBefore=[...prev.primary,...prev.externalRows],allAfter=[...fresh.primary,...fresh.externalRows];
const map=new Map(approved.map(p=>[p.key,p]));assert.equal(map.size,178);
const raw=new Map([...Object.values(prev.sourcePrimary.clubs).flat().map(p=>[p[0],p[6]]),...prev.sourcePrimary.denied.map(p=>[p[1],p[7]]),...Object.values(prev.sourceExternal.clubs).flat().map(p=>[p.key,p.overall])]);
for(const row of allBefore){assert.ok(raw.has(row[0]));assert.equal(row[2],raw.get(row[0])??null,'frozen rating '+row[0]);}
const changed=new Set();
for(let i=0;i<allBefore.length;i++){
 const a=allBefore[i],b=allAfter[i],p=map.get(a[0]);
 assert.equal(a[0],b[0]);assert.equal(a[1],b[1]);assert.equal(a[4],b[4]);
 if(p){
  assert.equal(a[1],'FWD');assert.equal(a[2],p.rating);assert.equal(b[2],p.to);assert.equal(b[5],p.to);
  if(a[2]!==b[2]){changed.add(a[0]);assert.equal(b[3],'editorial-review');assert.deepEqual({...b[6],p2OpeningOverall:a[6].p2OpeningOverall,p2RatingConfidence:a[6].p2RatingConfidence},a[6]);}
  else assert.deepEqual(a,b);
 }else assert.deepEqual(a,b);
}
assert.equal(changed.size,154);
for(const p of approved){const b=allAfter.find(x=>x[0]===p.key);assert.ok(b);assert.equal(b[2],p.to);}
for(const player of [...fresh.primaryMarket,...fresh.externalMarket,...(fresh.managed??[])]){
 const p=map.get(player.p2OpeningKey??player.p2ExternalKey);
 if(p)assert.equal(player.p2OpeningOverall,p.to);
}
const check=(club,name,rating)=>{
 const result=JSON.parse(run(source,{managedClub:club}));assert.equal(result.managed.find(p=>p.name===name).p2OpeningOverall,rating);
};
check('Paris Saint-Germain','Désiré Doué',86);check('Aston Villa','Nicolas Jackson',84);check('Manchester United','Amad',79);check('Chelsea','Estêvão',79);
assert.throws(()=>run(source,{restored:true,version:'bad-version'}),/original opening catalogue/);
assert.equal(allBefore.length,allAfter.length);
console.log(JSON.stringify({catalogueRows:allAfter.length,reviewed:approved.length,changed:changed.size,up:approved.filter(p=>p.to>p.rating).length,down:approved.filter(p=>p.to<p.rating).length,freshVersion:fresh.version,legacyVersion:prev.version,forward85s:allAfter.filter(p=>!p[4]&&p[1]==='FWD'&&p[2]===85).length,forward86s:allAfter.filter(p=>!p[4]&&p[1]==='FWD'&&p[2]===86).length,checks:'all passed'}));
