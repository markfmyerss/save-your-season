// Opening-round snapshot through 20 December 2026. Earlier rounds are not
// reconstructed. Lower-division pools are real 2026/27 entrants, not leagues.
// Real draw dates not yet announced are modeled round dates.
const continentalCupData=(()=>{
  const make=(key,id,groups,rounds)=>{
    const top=continentalLeagueData[id].table.map(r=>r[0]),clubs={},pool=[];
    for(const [tier,names] of [[1,top],...groups]){
      for(const name of names){clubs[name]={id:name,name,tier,code:name.replace(/[^A-Za-z]/g,"").slice(0,3).toUpperCase(),color:"#42566d",accent:"#ffffff"};pool.push(name);}
    }
    const rows={};
    for(const [stage,fixtures] of Object.entries(rounds)){
      rows[stage]=fixtures.map(([date,home,away,hg,ag,shootout],i)=>{
        if(!clubs[home]||!clubs[away])throw Error("Unknown cup club: "+home+" / "+away);
        return {id:"real-"+key+"-"+stage+"-"+i,date,home,away,hg,ag,...(shootout?{shootout,winner:shootout[0]>shootout[1]?home:away}:{})};
      });
    }
    return {clubs,pool,rounds:rows};
  };
  const dfb=make("dfb","bundesliga",[
    [2,"Eintracht Braunschweig|FC Energie Cottbus|VfL Osnabrück|SpVgg Greuther Fürth|VfL Bochum|FC St. Pauli|Arminia Bielefeld|Karlsruher SC|Hertha BSC|1. FC Nürnberg|1. FC Kaiserslautern|1. FC Heidenheim|SV Darmstadt 98|Holstein Kiel|Dynamo Dresden|VfL Wolfsburg|Hannover 96|1. FC Magdeburg".split("|")],
    [3,"Fortuna Düsseldorf|SV Wehen Wiesbaden|MSV Duisburg|SC Verl|FC Hansa Rostock|Würzburger Kickers|Rot-Weiss Essen|SG Sonnenhof Großaspach|Preußen Münster|1. FC Saarbrücken|FC Viktoria Köln|SV Waldhof Mannheim".split("|")],
    [4,"FC Erzgebirge Aue|SV Eintracht Trier|Hallescher FC|1. FC Phönix Lübeck|SSV Jeddeloh II|FC Carl Zeiss Jena|TSV 1860 München|SV Westfalia Rhynern|VSG Altglienicke".split("|")],
    [5,"SC St. Tönis 1910|Hamburg Eimsbütteler Ballspiel Club|TSV Schott Mainz|VfB Krieschow|Lüneburger SK Hansa|SV Hemelingen|Bahlinger SC".split("|")]
  ],{quarterfinals:[
    ["2027-02-02","Eintracht Frankfurt","SC Freiburg"],
    ["2027-02-03","FC Augsburg","FC Bayern Munich"],
    ["2027-02-09","Holstein Kiel","VfB Stuttgart"],
    ["2027-02-10","SV Darmstadt 98","RB Leipzig"]
  ]});
  const coppa=make("coppa","serie-a",[
    [2,"Cremonese|Hellas Verona|Pisa|Catanzaro|Palermo|Modena|Juve Stabia|Avellino|Mantova|Padova|Cesena|Carrarese|Sampdoria|Virtus Entella|Empoli|Südtirol|Vicenza|Arezzo|Benevento|Ascoli".split("|")],
    [3,"Potenza|Catania|Union Brescia|Ravenna".split("|")]
  ],{"round-of-16":[
    ["2026-12-01","Inter Milan","Genoa CFC",1,0],
    ["2026-12-15","Bologna FC 1909","Palermo",1,1,[3,2]],
    ["2026-12-02","Como 1907","Cremonese",0,2],
    ["2027-01-13","AC Milan","AC Monza"],
    ["2027-01-12","AS Roma","Hellas Verona"],
    ["2026-12-03","Juventus FC","US Sassuolo",2,1],
    ["2026-12-16","SSC Napoli","ACF Fiorentina",1,1,[5,6]],
    ["2027-01-26","Atalanta BC","Udinese Calcio"]
  ]});
  const f=[
    [19,"Nîmes Olympique","AS Cannes",1,1,[8,7]],
    [18,"OGC Nice","FC Toulouse",3,1],
    [19,"Stade de Reims","FC Rouen 1899",2,2,[5,3]],
    [18,"US Oberlauterbach","RC Strasbourg Alsace",0,8],
    [18,"FC Versailles","FC Nantes",3,0],
    [18,"Aviron Bayonnais","Angers SCO",3,0],
    [18,"Stade Bordelais","FC Lorient",1,5],
    [18,"Clermont Foot 63","Red Star FC",6,1],
    [18,"CA Pontarlier","AS Saint-Étienne",1,2],
    [19,"Les Ulis","Saint-Ouen-l'Aumône",1,0],
    [19,"FC Limonest Dardilly Saint-Didier","FC Annecy",1,1,[2,4]],
    [19,"Saint-Pryvé Saint-Hilaire","US Orléans",1,1,[3,1]],
    [19,"FC Chambly Oise","SAS Épinal",4,0],
    [19,"Montpellier HSC","La Tamponnaise",4,2],
    [20,"ES Thaon","Quevilly Rouen Métropole",2,1],
    [19,"FC Saint-Paul-en-Jarez","ESTAC Troyes",0,7],
    [19,"Racing Club France","Le Havre AC",1,2],
    [19,"Voltigeurs de Châteaubriant","Stade Brestois 29",0,1],
    [19,"US Cosne","AJ Auxerre",0,0,[4,5]],
    [19,"Lannion FC","Le Mans FC",0,2],
    [19,"Saint-Pierre de Milizac","Paris Saint-Germain",0,6],
    [20,"US Castanet","Olympique Marseille",0,5],
    [20,"Valenciennes FC","LOSC Lille",1,3],
    [20,"Olympique Lyon","AS Nancy-Lorraine",2,2,[4,1]],
    [20,"Paris FC","FC Sochaux-Montbéliard",2,3],
    [20,"Sablé-sur-Sarthe FC","Stade Rennais FC",0,6],
    [20,"US Pays de Saint-Omer","Racing Besançon",1,3],
    [20,"Riviera FC","AS Monaco",0,6],
    [20,"USM Endoume Catalans","Bourg-en-Bresse Péronnas",1,0],
    [20,"FC Bressuire","Les Genêts d'Anglet",2,3],
    [20,"FC Fleury 91","US Concarneau",1,2],
    [20,"RC Lens","US Reipertswiller",2,0]
  ];
  const knownTop=new Set(continentalLeagueData["ligue-1"].table.map(r=>r[0]));
  const tiers=[
    [2,"FC Nantes|Stade de Reims|Clermont Foot 63|Red Star FC|AS Saint-Étienne|FC Annecy|Montpellier HSC|AS Nancy-Lorraine|FC Sochaux-Montbéliard".split("|")],
    [3,"Nîmes Olympique|AS Cannes|FC Rouen 1899|FC Versailles|Aviron Bayonnais|Racing Club France|Voltigeurs de Châteaubriant|FC Limonest Dardilly Saint-Didier|US Orléans|Quevilly Rouen Métropole|Valenciennes FC|Bourg-en-Bresse Péronnas|FC Fleury 91|US Concarneau".split("|")],
    [4,"CA Pontarlier|FC Chambly Oise|SAS Épinal|ES Thaon|Saint-Pryvé Saint-Hilaire|Saint-Ouen-l'Aumône|Lannion FC|Saint-Pierre de Milizac|US Castanet|Sablé-sur-Sarthe FC|Riviera FC|Racing Besançon|Les Genêts d'Anglet".split("|")]
  ];
  const classified=new Set([...knownTop,...tiers.flatMap(x=>x[1])]);
  tiers.push([5,[...new Set(f.flatMap(r=>r.slice(1,3)))].filter(c=>!classified.has(c))]);
  const cdf=make("cdf","ligue-1",tiers,{"round-of-64":f.map(([d,...rest])=>["2026-12-"+d,...rest]),"round-of-32":[
    ["ES Thaon","Olympique Marseille"],["RC Strasbourg Alsace","Le Havre AC"],["Stade Brestois 29","Stade Rennais FC"],["FC Chambly Oise","AS Monaco"],
    ["Nîmes Olympique","Montpellier HSC"],["Saint-Pryvé Saint-Hilaire","FC Sochaux-Montbéliard"],["Les Genêts d'Anglet","FC Annecy"],["RC Lens","AJ Auxerre"],
    ["Les Ulis","FC Lorient"],["Aviron Bayonnais","OGC Nice"],["US Concarneau","Paris Saint-Germain"],["USM Endoume Catalans","Olympique Lyon"],
    ["Clermont Foot 63","Le Mans FC"],["Stade de Reims","FC Versailles"],["Racing Besançon","AS Saint-Étienne"],["LOSC Lille","ESTAC Troyes"]
  ].map(pair=>["2027-01-09",...pair])});
  return {dfb,coppa,cdf};
})();
Object.assign(domesticCupData,continentalCupData);
