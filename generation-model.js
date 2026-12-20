// Fictional players and career-local retirement decisions. Pure functions make
// the demographic balance reproducible and testable without altering real data.
const generationClamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function generationDraw(key,salt){
  // Mix each seed independently to avoid sequential prospect IDs sharing rolls.
  let hash=2166136261;
  for(const character of key+"|"+salt)hash=Math.imul(hash^character.charCodeAt(0),16777619);
  hash^=hash>>>16;hash=Math.imul(hash,0x7feb352d);hash^=hash>>>15;hash=Math.imul(hash,0x846ca68b);hash^=hash>>>16;
  return (hash>>>0)/4294967296;
}
const retirementBands={FWD:[33,38],MID:[34,39],DEF:[35,40],GK:[37,43]};
function retirementAgeLimit(position){return (retirementBands[position]??retirementBands.MID)[1];}
function retirementProbability({age,position,ability=.85,share=null,contractExpiring=false}){
  if(!Number.isFinite(age))return 0;
  const [first,last]=retirementBands[position]??retirementBands.MID;
  if(age<first)return 0;
  if(age>=last)return 1;
  const phase=(age-first)/(last-first);
  // Goalkeepers can last longer, but regular minutes should not outweigh
  // a substantial loss of ability. Keep the outfield model unchanged.
  const activity=share==null?0:(.5-generationClamp(share,0,1))*(position==="GK"?.08:.16);
  const current=Number.isFinite(ability)?ability:.85;
  const abilityEffect=position==="GK"
    ?generationClamp((.85-current)*(current<.85?.85:.55),-.18,.24)
    :-generationClamp((current-.85)*.18,-.06,.08);
  return generationClamp(.055+phase**1.45*.78+activity+(contractExpiring?.09:0)+abilityEffect,.025,.94);
}
function shouldRetirePlayer(player,seed){
  return generationDraw(seed,"retirement")<retirementProbability(player);
}
const generationNames={
  GB:[["Oliver","Ethan","Harry","Samuel","Oscar","Jacob","Noah","Freddie","Charlie","Isaac","Leo","Archie","Max","Alfie","Theo","Jude","Harvey","Callum","Dylan","Ellis"],["Bennett","Clarke","Morris","Harrison","Wright","Taylor","Hughes","Foster","Reed","Brooks","Palmer","Davies","Walsh","Morgan","Cooper","Hayes","Kerr","Walker","Parker","Ellis"]],
  ES:[["Álvaro","Hugo","Mateo","Pablo","Javier","Adrián","Diego","Nicolás","Marcos","Sergio","Iker","Unai","Alejandro","Iván","Mario","Lucas","Asier","Carlos","Gabriel","Raúl"],["Martín","Serrano","Vega","Romero","Navarro","Molina","Ortega","Vidal","Santos","Herrera","Marín","Cabrera","Rojas","Mateos","Medina","Prieto","Garrido","Cortés","Ramos","León"]],
  FR:[["Lucas","Louis","Amine","Gabriel","Noah","Mathis","Adam","Émile","Ilyes","Hugo","Rayan","Nassim","Kylian","Théo","Antoine","Léo","Maxime","Nolan","Jules","Sofiane"],["Laurent","Moreau","Diallo","Bernard","Petit","Garnier","Roux","Simon","Leroy","Fontaine","Dufour","Boucher","Traoré","Gomes","Lambert","Mbaye","Chevalier","Renaud","Mercier","Marchand"]],
  DE:[["Finn","Leon","Felix","Jonas","Lukas","Emil","Paul","Mats","Ben","Lennard","Anton","Jannik","Noah","Florian","Julian","Moritz","Timo","David","Can","Mika"],["Weber","Fischer","Wagner","Schäfer","Koch","Richter","Klein","Wolf","Scholz","Becker","Keller","Hoffmann","Vogel","Brandt","Neumann","Hartmann","Krüger","Seidel","Krause","Sommer"]],
  IT:[["Lorenzo","Matteo","Andrea","Luca","Tommaso","Alessandro","Nicolò","Giovanni","Marco","Edoardo","Leonardo","Gabriele","Davide","Pietro","Riccardo","Federico","Simone","Samuele","Filippo","Paolo"],["Rossi","Conti","Marino","Leone","Ricci","Costa","Moretti","Greco","Villa","Gallo","Ferri","Riva","Barone","Serra","Fontana","Lombardi","Mancini","Gentile","Bianchi","Romano"]],
  PT:[["João","Tiago","Gonçalo","Miguel","Daniel","Rafael","Afonso","Tomás","Rodrigo","Diogo","Duarte","Gabriel","André","Lucas","Hugo","Francisco","Pedro","Fábio","Bruno","Martim"],["Silva","Sousa","Ferreira","Pereira","Almeida","Costa","Ribeiro","Gomes","Lopes","Rocha","Martins","Mendes","Carvalho","Nunes","Pinto","Cardoso","Neves","Teixeira","Correia","Dias"]],
  NL:[["Daan","Liam","Finn","Sem","Milan","Jesse","Luuk","Thijs","Mees","Bram","Jens","Ruben","Joep","Mats","Niels","Timo","Lars","Cas","Ravi","Noah"],["de Vries","van Dijk","Bakker","Visser","Smit","de Jong","Bos","Mulder","Jansen","van Leeuwen","de Boer","Meijer","Peters","Hendriks","van den Berg","Vermeer","Willems","van der Meer","Dekker","van Vliet"]],
};
const generationRoles={GK:["GK"],DEF:["CB","CB","LB","RB"],MID:["DM","CM","CM","AM"],FWD:["LW","RW","ST","ST"]};
function chooseGeneration(list,seed,salt){return list[Math.floor(generationDraw(seed,salt)*list.length)];}
function youthProspect(seed,club,year,index,homeRegion,quality=.5,positionOverride=null,existingNames=new Set()){
  const identity=seed+"|"+club+"|"+year+"|"+index;
  const country=generationDraw(identity,"local")<.78?homeRegion:chooseGeneration(Object.keys(generationNames),identity,"nationality");
  const [first,last]=generationNames[country]??generationNames.GB;
  let name,tries=0;
  do{name=chooseGeneration(first,identity,"first"+tries)+" "+chooseGeneration(last,identity,"last"+tries);tries++;}
  while(existingNames.has(name)&&tries<500);
  if(existingNames.has(name)){const base=name;for(let extra=0;existingNames.has(name);extra++)name=base+" "+chooseGeneration(last,identity,"extra"+extra)+(extra>100?" "+extra:"");}
  const position=positionOverride??chooseGeneration(["GK","DEF","DEF","DEF","MID","MID","MID","FWD","FWD"],identity,"position");
  const primaryPosition=chooseGeneration(generationRoles[position],identity,"role");
  const age=16+Math.floor(generationDraw(identity,"age")*3);
  const birthDate=String(year-age)+"-"+String(1+Math.floor(generationDraw(identity,"month")*6)).padStart(2,"0")+"-"+String(1+Math.floor(generationDraw(identity,"day")*28)).padStart(2,"0");
  // The top tail is deliberately rare even at prestigious academies.
  const exceptional=generationDraw(identity,"exceptional")<.018+.033*quality;
  const ability=generationClamp(.645+.17*generationDraw(identity,"ability")+.065*quality+(age-16)*.012+(exceptional?.09:0),.60,.95);
  const potential=generationClamp(ability+.095+.27*generationDraw(identity,"potential")+.085*quality+(exceptional?.19:0),ability,1.46);
  const round=n=>Math.round(n*1000)/1000;
  return {name,position,primaryPosition,birthDate,nationality:country,academyClub:club,academyYear:year,
    academyAbility:round(ability),academyPotential:round(potential),fictional:true};
}
function youthPositionDeficits(roster){
  const targets={GK:2,DEF:7,MID:6,FWD:5};
  return Object.entries(targets).flatMap(([position,min])=>Array(Math.max(0,min-roster.filter(p=>p.position===position).length)).fill(position));
}
