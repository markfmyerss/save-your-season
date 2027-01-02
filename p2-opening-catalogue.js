// Phase 2 default for new careers. Persisted catalogue versions are immutable.
// A persisted version is authoritative over query parameters, including at rollover.
const p2PriorVersion=restoredSeason?.opening?.p2OpeningCatalogue;
const p2RequestedOpening=careerParams.get("opening");
// Reviewed forward current-ability calibration, approved 2026-12-28.
// Stable catalogue keys with expected source rating guard; never match by name alone.
const p2ForwardReviewVersion="p2e6-opening-v2-forwards";
const p2ForwardReview=new Map([
 ["parissaintgermain:desiredoue",[83,86]], // Désiré Doué
 ["fcbayernmunich:luisdiaz",[84,86]], // Luis Díaz
 ["liverpool:bradleybarcola",[84,85]], // Bradley Barcola
 ["galatasaray:rafaelleao",[83,85]], // Rafael Leão
 ["manchestercity:jeremydoku",[84,85]], // Jérémy Doku
 ["intermilan:marcusthuram",[82,85]], // Marcus Thuram
 ["liverpool:hugoekitike",[84,85]], // Hugo Ekitike
 ["acmilan:christianpulisic",[81,84]], // Christian Pulisic
 ["juventusfc:kenanyildiz",[81,84]], // Kenan Yıldız
 ["manchesterunited:matheuscunha",[84,83]], // Matheus Cunha
 ["arsenal:kaihavertz",[83,82]], // Kai Havertz
 ["manchesterunited:benjaminsesko",[82,80]], // Benjamin Šeško
 ["astonvilla:nicolasjackson",[82,84]], // Nicolas Jackson
 ["arsenal:nonimadueke",[82,80]], // Noni Madueke
 ["brentford:kevinschade",[82,79]], // Kevin Schade
 ["manchesterunited:amad",[82,79]], // Amad
 ["sunderland:brianbrobbey",[82,79]], // Brian Brobbey
 ["asmonaco:folarinbalogun",[82,79]], // Folarin Balogun
 ["manchestercity:antoinesemenyo",[84,85]], // Antoine Semenyo
 ["fcbarcelona:anthonygordon",[84,83]], // Anthony Gordon
 ["liverpool:codygakpo",[84,83]], // Cody Gakpo
 ["realmadrid:yandiomande",[83,84]], // Yan Diomande
 ["chelsea:joaopedro",[83,84]], // João Pedro
 ["arsenal:viktorgyokeres",[83,84]], // Viktor Gyökeres
 ["westhamunited:jarrodbowen",[83,84]], // Jarrod Bowen
 ["chelsea:pedroneto",[83,82]], // Pedro Neto
 ["manchestercity:ilimanndiaye",[83,81]], // Iliman Ndiaye
 ["asroma:donyellmalen",[83,81]], // Donyell Malen
 ["tottenhamhotspur:omarmarmoush",[82,83]], // Omar Marmoush
 ["parissaintgermain:ferrantorres",[82,83]], // Ferran Torres
 ["atleticodemadrid:alexbaena",[82,83]], // Álex Baena
 ["manchesterunited:marcusrashford",[82,81]], // Marcus Rashford
 ["sscnapoli:rasmushojlund",[82,81]], // Rasmus Højlund
 ["juventusfc:nickwoltemade",[82,81]], // Nick Woltemade
 ["acmilan:goncaloramos",[82,81]], // Gonçalo Ramos
 ["newcastleunited:harveybarnes",[82,81]], // Harvey Barnes
 ["crystalpalace:ismailasarr",[82,80]], // Ismaïla Sarr
 ["staderennaisfc:estebanlepaul",[82,80]], // Estéban Lepaul
 ["realmadrid:rodrygo",[81,85]], // Rodrygo
 ["borussiadortmund:serhouguirassy",[81,85]], // Serhou Guirassy
 ["atleticodemadrid:ademolalookman",[81,84]], // Ademola Lookman
 ["chelsea:estevao",[81,79]], // Estêvão
 ["parissaintgermain:maghnesakliouche",[81,83]], // Maghnes Akliouche
 ["crystalpalace:jeanphilippemateta",[81,83]], // Jean-Philippe Mateta
 ["tottenhamhotspur:savio",[81,82]], // Sávio
 ["sportingcp:luissuarez",[81,82]], // Luis Suárez
 ["newcastleunited:yoanewissa",[81,82]], // Yoane Wissa
 ["villarrealcf:georgesmikautadze",[81,80]], // Georges Mikautadze
 ["vfbstuttgart:jamieleweling",[81,80]], // Jamie Leweling
 ["afcbournemouth:evanilson",[81,80]], // Evanilson
 ["crystalpalace:jorgenstrandlarsen",[81,80]], // Jørgen Strand Larsen
 ["nottinghamforest:danndoye",[81,80]], // Dan Ndoye
 ["newcastleunited:matiasfernandezpardo",[81,79]], // Matias Fernandez-Pardo
 ["liverpool:victormunoz",[81,79]], // Víctor Muñoz
 ["newcastleunited:anthonyelanga",[81,79]], // Anthony Elanga
 ["nottinghamforest:liamdelap",[81,79]], // Liam Delap
 ["everton:thiernobarry",[81,80]], // Thierno Barry
 ["athleticbilbao:nicowilliams",[80,85]], // Nico Williams
 ["realsociedad:mikeloyarzabal",[80,84]], // Mikel Oyarzabal
 ["atleticodemadrid:jonathandavid",[80,83]], // Jonathan David
 ["fcbarcelona:karimadeyemi",[80,83]], // Karim Adeyemi
 ["realmadrid:brahimdiaz",[80,83]], // Brahim Díaz
 ["vfbstuttgart:denizundav",[80,83]], // Deniz Undav
 ["tottenhamhotspur:dominicsolanke",[80,82]], // Dominic Solanke
 ["besiktas:dusanvlahovic",[80,82]], // Dusan Vlahovic
 ["como1907:moisekean",[80,82]], // Moise Kean
 ["fcbayernmunich:sergegnabry",[80,82]], // Serge Gnabry
 ["besiktas:leandrotrossard",[80,82]], // Leandro Trossard
 ["rbleipzig:antonionusa",[80,82]], // Antonio Nusa
 ["rbleipzig:christophernkunku",[80,81]], // Christopher Nkunku
 ["juventusfc:randalkolomuani",[80,81]], // Randal Kolo Muani
 ["afcbournemouth:justinkluivert",[80,81]], // Justin Kluivert
 ["eintrachtfrankfurt:jonathanburkardt",[80,81]], // Jonathan Burkardt
 ["everton:jackgrealish",[80,79]], // Jack Grealish
 ["leedsunited:harrywilson",[80,81]], // Harry Wilson
 ["fulham:alexiwobi",[80,79]], // Alex Iwobi
 ["olympiquemarseille:igorpaixao",[80,81]], // Igor Paixão
 ["afcbournemouth:rayan",[80,82]], // Rayan
 ["nottinghamforest:callumhudsonodoi",[80,79]], // Callum Hudson-Odoi
 ["newcastleunited:bazoumanatoure",[80,79]], // Bazoumana Touré
 ["1fckoln:saidelmala",[80,79]], // Said El Mala
 ["borussiadortmund:maximilianbeier",[80,79]], // Maximilian Beier
 ["tsg1899hoffenheim:fisnikasllani",[80,79]], // Fisnik Asllani
 ["atalantabc:nikolakrstovic",[80,79]], // Nikola Krstović
 ["everton:brennanjohnson",[80,79]], // Brennan Johnson
 ["leedsunited:noahokafor",[80,79]], // Noah Okafor
 ["leedsunited:dominiccalvertlewin",[80,82]], // Dominic Calvert-Lewin
 ["scfreiburg:yuitosuzuki",[80,79]], // Yuito Suzuki
 ["fulham:gonzalogarcia",[80,78]], // Gonzalo García
 ["atalantabc:jonathanrowe",[80,78]], // Jonathan Rowe
 ["brentford:keanelewispotter",[80,78]], // Keane Lewis-Potter
 ["newcastleunited:williamosula",[80,77]], // William Osula
 ["benfica:vangelispavlidis",[79,83]], // Vangelis Pavlidis
 ["bayer04leverkusen:patrikschick",[79,83]], // Patrik Schick
 ["atleticodemadrid:alexandersorloth",[79,83]], // Alexander Sørloth
 ["acffiorentina:pedrogoncalves",[79,83]], // Pedro Gonçalves
 ["bayer04leverkusen:moussadiaby",[79,82]], // Moussa Diaby
 ["olympiquelyon:loisopenda",[79,82]], // Loïs Openda
 ["galatasaray:leroysane",[79,82]], // Leroy Sané
 ["atalantabc:gianlucascamacca",[79,81]], // Gianluca Scamacca
 ["fcbarcelona:gabrieljesus",[79,81]], // Gabriel Jesus
 ["sscnapoli:davidneres",[79,81]], // David Neres
 ["juventusfc:franciscoconceicao",[79,81]], // Francisco Conceição
 ["asroma:matiassoule",[79,81]], // Matías Soulé
 ["juventusfc:nicogonzalez",[79,81]], // Nico González
 ["losclille:ayaseueda",[79,81]], // Ayase Ueda
 ["ogcnice:mohamedamoura",[79,81]], // Mohamed Amoura
 ["galatasaray:barisalperyilmaz",[79,81]], // Baris Alper Yilmaz
 ["sunderland:malickfofana",[79,80]], // Malick Fofana
 ["psveindhoven:ricardopepi",[79,80]], // Ricardo Pepi
 ["tottenhamhotspur:richarlison",[79,80]], // Richarlison
 ["vfbstuttgart:ermedindemirovic",[79,80]], // Ermedin Demirovic
 ["realbetisbalompie:troyparrott",[79,80]], // Troy Parrott
 ["asroma:santiagocastro",[79,80]], // Santiago Castro
 ["manchesterunited:joshuazirkzee",[79,78]], // Joshua Zirkzee
 ["chelsea:jamiegittens",[79,78]], // Jamie Gittens
 ["acmilan:omarihutchinson",[79,78]], // Omari Hutchinson
 ["liverpool:riongumoha",[79,76]], // Rio Ngumoha
 ["astonvilla:ibrahimmbaye",[79,78]], // Ibrahim Mbaye
 ["realsociedad:takefusakubo",[78,80]], // Takefusa Kubo
 ["bolognafc1909:riccardoorsolini",[78,82]], // Riccardo Orsolini
 ["asroma:paulodybala",[77,82]], // Paulo Dybala
 ["athleticbilbao:inakiwilliams",[78,81]], // Iñaki Williams
 ["fenerbahce:romelulukaku",[77,81]], // Romelu Lukaku
 ["braga:ricardohorta",[78,81]], // Ricardo Horta
 ["tsg1899hoffenheim:andrejkramaric",[76,80]], // Andrej Kramaric
 ["nottinghamforest:chriswood",[78,80]], // Chris Wood
 ["bolognafc1909:artemdovbyk",[78,80]], // Artem Dovbyk
 ["realbetisbalompie:cuchohernandez",[78,80]], // Cucho Hernández
 ["juventusfc:edonzhegrova",[76,80]], // Edon Zhegrova
 ["fcporto:santiagogimenez",[78,79]], // Santiago Gimenez
 ["rbleipzig:johanbakayoko",[78,79]], // Johan Bakayoko
 ["olympiacos:leonbailey",[78,79]], // Leon Bailey
 ["chelsea:dannywelbeck",[78,79]], // Danny Welbeck
 ["ajaxamsterdam:viktortsygankov",[78,79]], // Viktor Tsygankov
 ["benfica:dodilukebakio",[78,79]], // Dodi Lukébakio
 ["ipswichtown:daizenmaeda",[78,79]], // Daizen Maeda
 ["asmonaco:takumiminamino",[78,79]], // Takumi Minamino
 ["liverpool:federicochiesa",[77,78]], // Federico Chiesa
 ["benfica:jhonduran",[77,78]], // Jhon Durán
 ["acffiorentina:francomastantuono",[78,77]], // Franco Mastantuono
 ["astonvilla:alejandrogarnacho",[78,77]], // Alejandro Garnacho
 ["tottenhamhotspur:mykhailomudryk",[78,76]], // Mykhailo Mudryk
 ["brightonhovealbion:evanferguson",[77,76]], // Evan Ferguson
 ["arsenal:maxdowman",[77,73]], // Max Dowman
 ["manchesterunited:shealacey",[74,71]], // Shea Lacey
 ["fcbarcelona:lamineyamal",[90,91]], // Lamine Yamal
 ["fcbayernmunich:harrykane",[90,91]], // Harry Kane
 ["fcbayernmunich:michaelolise",[88,90]], // Michael Olise
 ["arsenal:bukayosaka",[89,88]], // Bukayo Saka
 ["parissaintgermain:khvichakvaratskhelia",[88,87]], // Khvicha Kvaratskhelia
 ["fcbarcelona:raphinha",[88,90]], // Raphinha
 ["liverpool:alexanderisak",[87,86]], // Alexander Isak
 ["trabzonspor:mohamedsalah",[86,85]], // Mohamed Salah
]);
// Approved position review (DEF, MID, GK). The previous forward-only catalogue remains immutable.
const p2PositionReviewVersion="p2e6-opening-v3-positional";
const p2PositionReview=new Map([
 ["arsenal:williamsaliba",["DEF",88,90]], // William Saliba
 ["parissaintgermain:achrafhakimi",["DEF",88,90]], // Achraf Hakimi
 ["parissaintgermain:nunomendes",["DEF",87,90]], // Nuno Mendes
 ["intermilan:alessandrobastoni",["DEF",87,89]], // Alessandro Bastoni
 ["arsenal:gabriel",["DEF",87,89]], // Gabriel
 ["manchestercity:joskogvardiol",["DEF",86,88]], // Joško Gvardiol
 ["fcbarcelona:juleskounde",["DEF",85,86]], // Jules Koundé
 ["fcbayernmunich:dayotupamecano",["DEF",85,86]], // Dayot Upamecano
 ["parissaintgermain:willianpacho",["DEF",84,87]], // Willian Pacho
 ["arsenal:jurrientimber",["DEF",84,86]], // Jurriën Timber
 ["realmadrid:marccucurella",["DEF",84,85]], // Marc Cucurella
 ["chelsea:reecejames",["DEF",84,85]], // Reece James
 ["arsenal:riccardocalafiori",["DEF",84,83]], // Riccardo Calafiori
 ["chelsea:maxencelacroix",["DEF",84,82]], // Maxence Lacroix
 ["tottenhamhotspur:janpaulvanhecke",["DEF",84,82]], // Jan Paul van Hecke
 ["realmadrid:trentalexanderarnold",["DEF",83,85]], // Trent Alexander-Arnold
 ["intermilan:federicodimarco",["DEF",83,85]], // Federico Dimarco
 ["borussiadortmund:nicoschlotterbeck",["DEF",83,85]], // Nico Schlotterbeck
 ["parissaintgermain:marquinhos",["DEF",83,85]], // Marquinhos
 ["manchestercity:marcguehi",["DEF",83,84]], // Marc Guehi
 ["tottenhamhotspur:mickyvandeven",["DEF",83,84]], // Micky van de Ven
 ["arsenal:pierohincapie",["DEF",83,84]], // Piero Hincapié
 ["tottenhamhotspur:pedroporro",["DEF",83,82]], // Pedro Porro
 ["manchesterunited:lisandromartinez",["DEF",83,81]], // Lisandro Martínez
 ["newcastleunited:malickthiaw",["DEF",83,82]], // Malick Thiaw
 ["fcbarcelona:ericgarcia",["DEF",83,82]], // Eric García
 ["manchestercity:matheusnunes",["DEF",83,81]], // Matheus Nunes
 ["fcbarcelona:paucubarsi",["DEF",82,85]], // Pau Cubarsí
 ["realmadrid:ibrahimakonate",["DEF",82,85]], // Ibrahima Konaté
 ["atleticodemadrid:cristianromero",["DEF",82,85]], // Cristian Romero
 ["juventusfc:bremer",["DEF",82,85]], // Bremer
 ["atleticodemadrid:davidhancko",["DEF",82,83]], // Dávid Hancko
 ["newcastleunited:lewishall",["DEF",82,83]], // Lewis Hall
 ["manchestercity:rayanaitnouri",["DEF",82,80]], // Rayan Aït-Nouri
 ["chelsea:levicolwill",["DEF",82,83]], // Levi Colwill
 ["brightonhovealbion:ferdikadioglu",["DEF",82,81]], // Ferdi Kadıoğlu
 ["fcbayernmunich:nathanielbrown",["DEF",82,81]], // Nathaniel Brown
 ["manchestercity:abdukodirkhusanov",["DEF",82,81]], // Abdukodir Khusanov
 ["atleticodemadrid:marcpubill",["DEF",82,81]], // Marc Pubill
 ["como1907:trevohchalobah",["DEF",82,81]], // Trevoh Chalobah
 ["bayer04leverkusen:jarellquansah",["DEF",82,83]], // Jarell Quansah
 ["intermilan:djedspence",["DEF",82,80]], // Djed Spence
 ["liverpool:jeremyjacquet",["DEF",82,83]], // Jérémy Jacquet
 ["fcbarcelona:gerardmartin",["DEF",82,79]], // Gerard Martín
 ["atleticodemadrid:alejandrogrimaldo",["DEF",81,85]], // Alejandro Grimaldo
 ["realmadrid:denzeldumfries",["DEF",81,84]], // Denzel Dumfries
 ["fcbayernmunich:jonathantah",["DEF",81,84]], // Jonathan Tah
 ["fcbarcelona:alejandrobalde",["DEF",81,84]], // Alejandro Balde
 ["atleticodemadrid:marcosllorente",["DEF",81,83]], // Marcos Llorente
 ["nottinghamforest:danielmunoz",["DEF",81,83]], // Daniel Muñoz
 ["realmadrid:deanhuijsen",["DEF",81,83]], // Dean Huijsen
 ["bayer04leverkusen:edmondtapsoba",["DEF",81,83]], // Edmond Tapsoba
 ["sportingcp:goncaloinacio",["DEF",81,83]], // Gonçalo Inácio
 ["fcbayernmunich:konradlaimer",["DEF",81,83]], // Konrad Laimer
 ["nottinghamforest:nikolamilenkovic",["DEF",81,82]], // Nikola Milenković
 ["asroma:evanndicka",["DEF",81,82]], // Evan Ndicka
 ["fcporto:jakubkiwior",["DEF",81,80]], // Jakub Kiwior
 ["parissaintgermain:ilyazabarnyi",["DEF",81,82]], // Ilya Zabarnyi
 ["juventusfc:pierrekalulu",["DEF",81,82]], // Pierre Kalulu
 ["liverpool:miloskerkez",["DEF",81,82]], // Milos Kerkez
 ["brightonhovealbion:lukavuskovic",["DEF",81,84]], // Luka Vušković
 ["astonvilla:ianmaatsen",["DEF",81,80]], // Ian Maatsen
 ["manchesterunited:lenyyoro",["DEF",81,80]], // Leny Yoro
 ["arsenal:cristhianmosquera",["DEF",81,80]], // Cristhian Mosquera
 ["brentford:michaelkayode",["DEF",81,80]], // Michael Kayode
 ["chelsea:marcopalestra",["DEF",81,80]], // Marco Palestra
 ["asroma:wesley",["DEF",81,80]], // Wesley
 ["newcastleunited:amardedic",["DEF",81,80]], // Amar Dedić
 ["bayer04leverkusen:gueladoue",["DEF",81,80]], // Guéla Doué
 ["crystalpalace:chrisrichards",["DEF",81,80]], // Chris Richards
 ["brentford:seppvandenberg",["DEF",81,80]], // Sepp van den Berg
 ["brightonhovealbion:maximdecuyper",["DEF",81,80]], // Maxim De Cuyper
 ["realbetisbalompie:natan",["DEF",81,79]], // Natan
 ["leedsunited:tarikmuharemovic",["DEF",81,80]], // Tarik Muharemović
 ["afcbournemouth:jameshill",["DEF",81,80]], // James Hill
 ["liverpool:ronaldaraujo",["DEF",80,83]], // Ronald Araújo
 ["sscnapoli:alessandrobuongiorno",["DEF",80,83]], // Alessandro Buongiorno
 ["manchesterunited:matthijsdeligt",["DEF",80,81]], // Matthijs de Ligt
 ["fcbayernmunich:minjaekim",["DEF",80,82]], // Min-jae Kim
 ["intermilan:manuelakanji",["DEF",80,82]], // Manuel Akanji
 ["astonvilla:pautorres",["DEF",80,82]], // Pau Torres
 ["fulham:antoneerobinson",["DEF",80,82]], // Antonee Robinson
 ["atleticodemadrid:robinlenormand",["DEF",80,82]], // Robin Le Normand
 ["manchesterunited:noussairmazraoui",["DEF",80,79]], // Noussair Mazraoui
 ["intermilan:johnstones",["DEF",80,81]], // John Stones
 ["tottenhamhotspur:destinyudogie",["DEF",80,81]], // Destiny Udogie
 ["tottenhamhotspur:marcossenesi",["DEF",80,81]], // Marcos Senesi
 ["fulham:joachimandersen",["DEF",80,81]], // Joachim Andersen
 ["rbleipzig:davidraum",["DEF",80,81]], // David Raum
 ["bayer04leverkusen:facundomedina",["DEF",80,81]], // Facundo Medina
 ["acmilan:mariogila",["DEF",80,81]], // Mario Gila
 ["juventusfc:jhonlucumi",["DEF",80,81]], // Jhon Lucumí
 ["manchesterunited:diogodalot",["DEF",80,79]], // Diogo Dalot
 ["chelsea:jorrelhato",["DEF",80,78]], // Jorrel Hato
 ["bayer04leverkusen:miguelgutierrez",["DEF",80,81]], // Miguel Gutiérrez
 ["rayovallecano:andreiratiu",["DEF",80,81]], // Andrei Rațiu
 ["sunderland:kevindanso",["DEF",80,81]], // Kevin Danso
 ["astonvilla:mattycash",["DEF",80,81]], // Matty Cash
 ["manchesterunited:patrickdorgu",["DEF",80,79]], // Patrick Dorgu
 ["brentford:elhadjimalickdiouf",["DEF",80,79]], // El Hadji Malick Diouf
 ["villarrealcf:renatoveiga",["DEF",80,79]], // Renato Veiga
 ["brightonhovealbion:matswieffer",["DEF",80,79]], // Mats Wieffer
 ["fcaugsburg:chrislainmatsima",["DEF",80,79]], // Chrislain Matsima
 ["acmilan:konidewinter",["DEF",80,79]], // Koni De Winter
 ["leedsunited:joerodon",["DEF",80,79]], // Joe Rodon
 ["villarrealcf:carlosromero",["DEF",80,79]], // Carlos Romero
 ["brentford:kristofferajer",["DEF",80,78]], // Kristoffer Ajer
 ["sunderland:traihume",["DEF",80,78]], // Trai Hume
 ["coventrycity:milanvanewijk",["DEF",80,78]], // Milan van Ewijk
 ["ipswichtown:leifdavis",["DEF",80,78]], // Leif Davis
 ["astonvilla:taylorharwoodbellis",["DEF",80,78]], // Taylor Harwood-Bellis
 ["fulham:ryansessegnon",["DEF",80,78]], // Ryan Sessegnon
 ["vfbstuttgart:ramonhendriks",["DEF",80,78]], // Ramon Hendriks
 ["realmadrid:edermilitao",["DEF",79,82]], // Éder Militão
 ["juventusfc:andreacambiaso",["DEF",79,83]], // Andrea Cambiaso
 ["athleticbilbao:danivivian",["DEF",79,82]], // Dani Vivian
 ["sscnapoli:giovannidilorenzo",["DEF",79,82]], // Giovanni Di Lorenzo
 ["fenerbahce:nathanake",["DEF",79,81]], // Nathan Aké
 ["asroma:gianlucamancini",["DEF",79,81]], // Gianluca Mancini
 ["sscnapoli:amirrrahmani",["DEF",79,81]], // Amir Rrahmani
 ["everton:jamestarkowski",["DEF",79,81]], // James Tarkowski
 ["galatasaray:wilfriedsingo",["DEF",79,81]], // Wilfried Singo
 ["asmonaco:vanderson",["DEF",79,81]], // Vanderson
 ["bayer04leverkusen:loicbade",["DEF",79,81]], // Loïc Badé
 ["intermilan:carlosaugusto",["DEF",79,81]], // Carlos Augusto
 ["liverpool:conorbradley",["DEF",79,80]], // Conor Bradley
 ["manchesterunited:lukeshaw",["DEF",79,80]], // Luke Shaw
 ["astonvilla:aaronwanbissaka",["DEF",79,80]], // Aaron Wan-Bissaka
 ["psveindhoven:serginodest",["DEF",79,80]], // Sergiño Dest
 ["rclens:jeanclairtodibo",["DEF",79,80]], // Jean-Clair Todibo
 ["acmilan:matteogabbia",["DEF",79,80]], // Matteo Gabbia
 ["galatasaray:davinsonsanchez",["DEF",79,80]], // Davinson Sánchez
 ["bolognafc1909:arthurtheate",["DEF",79,80]], // Arthur Theate
 ["chelsea:joshacheampong",["DEF",79,78]], // Josh Acheampong
 ["manchesterunited:aydenheaven",["DEF",79,76]], // Ayden Heaven
 ["manchestercity:vitorreis",["DEF",79,77]], // Vitor Reis
 ["realmadrid:antoniorudiger",["DEF",78,83]], // Antonio Rüdiger
 ["intermilan:benjaminpavard",["DEF",78,82]], // Benjamin Pavard
 ["athleticbilbao:aymericlaporte",["DEF",78,82]], // Aymeric Laporte
 ["fcbarcelona:joaocancelo",["DEF",78,82]], // João Cancelo
 ["deportivoacoruna:josemariagimenez",["DEF",77,81]], // José María Giménez
 ["fcbarcelona:andreaschristensen",["DEF",77,80]], // Andreas Christensen
 ["fenerbahce:milanskriniar",["DEF",78,80]], // Milan Skriniar
 ["acmilan:fikayotomori",["DEF",78,80]], // Fikayo Tomori
 ["atalantabc:odilonkossounou",["DEF",78,80]], // Odilon Kossounou
 ["atalantabc:raoulbellanova",["DEF",78,80]], // Raoul Bellanova
 ["asroma:nahuelmolina",["DEF",78,80]], // Nahuel Molina
 ["realmadrid:ferlandmendy",["DEF",75,80]], // Ferland Mendy
 ["parissaintgermain:lucasdigne",["DEF",78,80]], // Lucas Digne
 ["newcastleunited:fabianschar",["DEF",78,80]], // Fabian Schär
 ["newcastleunited:danburn",["DEF",78,80]], // Dan Burn
 ["tottenhamhotspur:andrewrobertson",["DEF",78,79]], // Andrew Robertson
 ["getafecf:danielcarvajal",["DEF",77,79]], // Daniel Carvajal
 ["valenciacf:josegaya",["DEF",75,79]], // José Gayà
 ["brightonhovealbion:lewisdunk",["DEF",78,79]], // Lewis Dunk
 ["eintrachtfrankfurt:robinkoch",["DEF",78,79]], // Robin Koch
 ["sslazio:nunotavares",["DEF",78,79]], // Nuno Tavares
 ["acmilan:pervisestupinan",["DEF",78,79]], // Pervis Estupiñán
 ["olympiquelyon:nicolastagliafico",["DEF",78,79]], // Nicolás Tagliafico
 ["rbleipzig:williorban",["DEF",78,79]], // Willi Orbán
 ["scfreiburg:matthiasginter",["DEF",77,79]], // Matthias Ginter
 ["udinesecalcio:davidalaba",["DEF",77,78]], // David Alaba
 ["wolverhamptonwanderers:kierantrippier",["DEF",75,77]], // Kieran Trippier
 ["burnley:kylewalker",["DEF",75,76]], // Kyle Walker
 ["fcbarcelona:pedri",["MID",89,91]], // Pedri
 ["parissaintgermain:vitinha",["MID",89,91]], // Vitinha
 ["realmadrid:judebellingham",["MID",89,91]], // Jude Bellingham
 ["arsenal:declanrice",["MID",88,90]], // Declan Rice
 ["realmadrid:federicovalverde",["MID",89,90]], // Federico Valverde
 ["fcbarcelona:rodri",["MID",89,88]], // Rodri
 ["chelsea:moisescaicedo",["MID",87,88]], // Moisés Caicedo
 ["parissaintgermain:joaoneves",["MID",86,89]], // João Neves
 ["arsenal:brunoguimaraes",["MID",87,88]], // Bruno Guimarães
 ["manchestercity:elliotanderson",["MID",87,88]], // Elliot Anderson
 ["chelsea:colepalmer",["MID",86,87]], // Cole Palmer
 ["tottenhamhotspur:sandrotonali",["MID",86,87]], // Sandro Tonali
 ["realmadrid:aurelientchouameni",["MID",86,87]], // Aurélien Tchouaméni
 ["liverpool:dominikszoboszlai",["MID",85,87]], // Dominik Szoboszlai
 ["manchestercity:enzofernandez",["MID",85,86]], // Enzo Fernández
 ["intermilan:nicolobarella",["MID",83,87]], // Nicolò Barella
 ["liverpool:alexismacallister",["MID",84,86]], // Alexis Mac Allister
 ["liverpool:ryangravenberch",["MID",84,86]], // Ryan Gravenberch
 ["manchestercity:rayancherki",["MID",84,86]], // Rayan Cherki
 ["arsenal:martinzubimendi",["MID",84,85]], // Martín Zubimendi
 ["manchestercity:philfoden",["MID",84,85]], // Phil Foden
 ["chelsea:morganrogers",["MID",84,85]], // Morgan Rogers
 ["fcbarcelona:ferminlopez",["MID",84,85]], // Fermín López
 ["fcbarcelona:daniolmo",["MID",83,85]], // Dani Olmo
 ["como1907:nicopaz",["MID",83,85]], // Nico Paz
 ["crystalpalace:adamwharton",["MID",83,84]], // Adam Wharton
 ["realmadrid:ardaguler",["MID",83,84]], // Arda Güler
 ["atleticodemadrid:pablobarrios",["MID",83,84]], // Pablo Barrios
 ["nottinghamforest:morgangibbswhite",["MID",84,83]], // Morgan Gibbs-White
 ["sscnapoli:kevindebruyne",["MID",84,82]], // Kevin De Bruyne
 ["borussiadortmund:felixnmecha",["MID",84,82]], // Felix Nmecha
 ["acmilan:lukamodric",["MID",83,82]], // Luka Modrić
 ["asroma:manukone",["MID",83,82]], // Manu Koné
 ["afcbournemouth:alexscott",["MID",83,81]], // Alex Scott
 ["tottenhamhotspur:mateusfernandes",["MID",83,81]], // Mateus Fernandes
 ["everton:jamesgarner",["MID",83,81]], // James Garner
 ["fcbayernmunich:joshuakimmich",["MID",82,86]], // Joshua Kimmich
 ["sscnapoli:scottmctominay",["MID",82,84]], // Scott McTominay
 ["realmadrid:eduardocamavinga",["MID",82,84]], // Eduardo Camavinga
 ["atalantabc:ederson",["MID",82,83]], // Éderson
 ["manchesterunited:youritielemans",["MID",82,83]], // Youri Tielemans
 ["vfbstuttgart:angelostiller",["MID",82,83]], // Angelo Stiller
 ["atleticodemadrid:mortenhjulmand",["MID",82,83]], // Morten Hjulmand
 ["manchestercity:nicooreilly",["MID",82,83]], // Nico O'Reilly
 ["manchesterunited:kobbiemainoo",["MID",82,84]], // Kobbie Mainoo
 ["manchesterunited:carlosbaleba",["MID",82,83]], // Carlos Baleba
 ["asmonaco:laminecamara",["MID",82,81]], // Lamine Camara
 ["manchestercity:ayyoubbouaddi",["MID",82,81]], // Ayyoub Bouaddi
 ["newcastleunited:nicogonzalez",["MID",82,81]], // Nico González
 ["1fsvmainz05:kaishusano",["MID",82,81]], // Kaishu Sano
 ["brightonhovealbion:yankubaminteh",["MID",82,80]], // Yankuba Minteh
 ["everton:kiernandewsburyhall",["MID",82,80]], // Kiernan Dewsbury-Hall
 ["como1907:martinbaturina",["MID",82,80]], // Martin Baturina
 ["brentford:mamadousangare",["MID",82,79]], // Mamadou Sangaré
 ["parissaintgermain:fabianruiz",["MID",81,85]], // Fabián Ruiz
 ["realmadrid:bernardosilva",["MID",81,84]], // Bernardo Silva
 ["parissaintgermain:warrenzaireemery",["MID",81,83]], // Warren Zaïre-Emery
 ["juventusfc:khephrenthuram",["MID",81,83]], // Khéphren Thuram
 ["atalantabc:charlesdeketelaere",["MID",81,83]], // Charles De Ketelaere
 ["arsenal:mikelmerino",["MID",81,83]], // Mikel Merino
 ["tottenhamhotspur:xavisimons",["MID",81,83]], // Xavi Simons
 ["intermilan:curtisjones",["MID",81,82]], // Curtis Jones
 ["tottenhamhotspur:conorgallagher",["MID",81,82]], // Conor Gallagher
 ["brentford:mikkeldamsgaard",["MID",81,82]], // Mikkel Damsgaard
 ["atleticodemadrid:kanginlee",["MID",81,82]], // Kang-in Lee
 ["arsenal:myleslewisskelly",["MID",81,80]], // Myles Lewis-Skelly
 ["brightonhovealbion:yasinayari",["MID",81,80]], // Yasin Ayari
 ["acmilan:diegomoreira",["MID",81,80]], // Diego Moreira
 ["everton:haydenhackney",["MID",81,80]], // Hayden Hackney
 ["newcastleunited:jacobramsey",["MID",81,80]], // Jacob Ramsey
 ["leedsunited:ethanampadu",["MID",81,80]], // Ethan Ampadu
 ["leedsunited:antonstach",["MID",81,80]], // Anton Stach
 ["afcbournemouth:tyleradams",["MID",81,80]], // Tyler Adams
 ["afcbournemouth:marcustavernier",["MID",81,80]], // Marcus Tavernier
 ["sunderland:enzolefee",["MID",81,80]], // Enzo Le Fée
 ["bayer04leverkusen:ibrahimmaza",["MID",81,79]], // Ibrahim Maza
 ["fcbarcelona:frenkiedejong",["MID",80,85]], // Frenkie de Jong
 ["intermilan:hakancalhanoglu",["MID",80,84]], // Hakan Çalhanoğlu
 ["juventusfc:manuellocatelli",["MID",80,83]], // Manuel Locatelli
 ["acmilan:adrienrabiot",["MID",80,83]], // Adrien Rabiot
 ["brightonhovealbion:kaorumitoma",["MID",80,81]], // Kaoru Mitoma
 ["sunderland:granitxhaka",["MID",80,82]], // Granit Xhaka
 ["tottenhamhotspur:jamesmaddison",["MID",80,82]], // James Maddison
 ["ipswichtown:exequielpalacios",["MID",80,82]], // Exequiel Palacios
 ["borussiadortmund:joeyveerman",["MID",80,82]], // Joey Veerman
 ["fcporto:alanvarela",["MID",80,82]], // Alan Varela
 ["newcastleunited:joelinton",["MID",80,81]], // Joelinton
 ["astonvilla:johnmcginn",["MID",80,81]], // John McGinn
 ["juventusfc:westonmckennie",["MID",80,81]], // Weston McKennie
 ["asmonaco:deniszakaria",["MID",80,81]], // Denis Zakaria
 ["juventusfc:papematarsarr",["MID",80,81]], // Pape Matar Sarr
 ["crystalpalace:quintentimber",["MID",80,81]], // Quinten Timber
 ["sportingcp:rodrigozalazar",["MID",80,81]], // Rodrigo Zalazar
 ["como1907:maximoperrone",["MID",80,81]], // Máximo Perrone
 ["fcbayernmunich:tombischof",["MID",80,79]], // Tom Bischof
 ["manchesterunited:masonmount",["MID",80,79]], // Mason Mount
 ["nottinghamforest:ibrahimsangare",["MID",80,79]], // Ibrahim Sangaré
 ["sunderland:habibdiarra",["MID",80,79]], // Habib Diarra
 ["intermilan:andydiouf",["MID",80,79]], // Andy Diouf
 ["brentford:yehoryarmolyuk",["MID",80,79]], // Yehor Yarmolyuk
 ["brightonhovealbion:diegogomez",["MID",80,79]], // Diego Gómez
 ["rbleipzig:neilelaynaoui",["MID",80,79]], // Neil El Aynaoui
 ["olympiquelyon:tylermorton",["MID",80,79]], // Tyler Morton
 ["sscnapoli:frankanguissa",["MID",79,84]], // Frank Anguissa
 ["sscnapoli:stanislavlobotka",["MID",79,84]], // Stanislav Lobotka
 ["fcbarcelona:gavi",["MID",79,83]], // Gavi
 ["athleticbilbao:oihansancet",["MID",79,82]], // Oihan Sancet
 ["tottenhamhotspur:rodrigobentancur",["MID",79,82]], // Rodrigo Bentancur
 ["manchestercity:mateokovacic",["MID",79,82]], // Mateo Kovačić
 ["fenerbahce:matteoguendouzi",["MID",79,82]], // Matteo Guendouzi
 ["besiktas:orkunkokcu",["MID",79,82]], // Orkun Kökçü
 ["astonvilla:leongoretzka",["MID",79,81]], // Leon Goretzka
 ["olympiquemarseille:pierreemilehojbjerg",["MID",79,81]], // Pierre-Emile Højbjerg
 ["olympiquelyon:corentintolisso",["MID",79,81]], // Corentin Tolisso
 ["ajaxamsterdam:julianbrandt",["MID",79,81]], // Julian Brandt
 ["sslazio:nicolorovella",["MID",79,81]], // Nicolò Rovella
 ["intermilan:piotrzielinski",["MID",79,81]], // Piotr Zieliński
 ["benfica:joaopalhinha",["MID",79,81]], // João Palhinha
 ["asmonaco:aleksandrgolovin",["MID",79,81]], // Aleksandr Golovin
 ["fenerbahce:marcoasensio",["MID",79,81]], // Marco Asensio
 ["galatasaray:gabrielsara",["MID",79,81]], // Gabriel Sara
 ["fulham:hugolarsson",["MID",79,81]], // Hugo Larsson
 ["bayer04leverkusen:aleixgarcia",["MID",79,81]], // Aleix García
 ["sslazio:davidefrattesi",["MID",79,81]], // Davide Frattesi
 ["como1907:samuelericci",["MID",79,80]], // Samuele Ricci
 ["chelsea:romeolavia",["MID",79,80]], // Roméo Lavia
 ["tottenhamhotspur:lucasbergvall",["MID",79,80]], // Lucas Bergvall
 ["benfica:georgiysudakov",["MID",79,80]], // Georgiy Sudakov
 ["vfbstuttgart:bilalelkhannouss",["MID",79,80]], // Bilal El Khannouss
 ["acmilan:alexissaelemaekers",["MID",79,80]], // Alexis Saelemaekers
 ["juventusfc:douglasluiz",["MID",79,80]], // Douglas Luiz
 ["nottinghamforest:xaverschlager",["MID",79,80]], // Xaver Schlager
 ["wolverhamptonwanderers:andre",["MID",79,80]], // André
 ["borussiadortmund:jobebellingham",["MID",79,78]], // Jobe Bellingham
 ["nottinghamforest:jamesmcatee",["MID",79,78]], // James McAtee
 ["tottenhamhotspur:archiegray",["MID",79,78]], // Archie Gray
 ["tottenhamhotspur:dejankulusevski",["MID",78,81]], // Dejan Kulusevski
 ["realbetisbalompie:isco",["MID",77,82]], // Isco
 ["juventusfc:teunkoopmeiners",["MID",78,81]], // Teun Koopmeiners
 ["fenerbahce:ngolokante",["MID",78,81]], // N'Golo Kanté
 ["atalantabc:franckkessie",["MID",78,81]], // Franck Kessié
 ["sevillafc:youssouffofana",["MID",78,81]], // Youssouf Fofana
 ["atleticodemadrid:koke",["MID",78,80]], // Koke
 ["westhamunited:edsonalvarez",["MID",78,80]], // Edson Álvarez
 ["borussiadortmund:marcelsabitzer",["MID",77,80]], // Marcel Sabitzer
 ["asroma:lorenzopellegrini",["MID",77,80]], // Lorenzo Pellegrini
 ["galatasaray:lucastorreira",["MID",77,80]], // Lucas Torreira
 ["genoacfc:mortenfrendrup",["MID",78,80]], // Morten Frendrup
 ["fcbayernmunich:lennartkarl",["MID",78,81]], // Lennart Karl
 ["clubbrugge:hansvanaken",["MID",78,80]], // Hans Vanaken
 ["realbetisbalompie:giovanilocelso",["MID",76,80]], // Giovani Lo Celso
 ["realbetisbalompie:daniceballos",["MID",76,79]], // Dani Ceballos
 ["galatasaray:ilkaygundogan",["MID",76,79]], // Ilkay Gündogan
 ["intermilan:henrikhmkhitaryan",["MID",78,79]], // Henrikh Mkhitaryan
 ["asroma:martenderoon",["MID",77,79]], // Marten de Roon
 ["bolognafc1909:lewisferguson",["MID",78,79]], // Lewis Ferguson
 ["westhamunited:tomassoucek",["MID",78,79]], // Tomás Soucek
 ["acffiorentina:nicolofagioli",["MID",78,79]], // Nicolò Fagioli
 ["manchesterunited:manuelugarte",["MID",78,79]], // Manuel Ugarte
 ["asroma:rodrigomora",["MID",78,79]], // Rodrigo Mora
 ["newcastleunited:lewismiley",["MID",78,79]], // Lewis Miley
 ["azalkmaar:keessmit",["MID",77,79]], // Kees Smit
 ["borussiadortmund:ethannwaneri",["MID",77,78]], // Ethan Nwaneri
 ["everton:christiannorgaard",["MID",77,78]], // Christian Nørgaard
 ["besiktas:wilfredndidi",["MID",77,78]], // Wilfred Ndidi
 ["brightonhovealbion:pascalgross",["MID",77,78]], // Pascal Groß
 ["eintrachtfrankfurt:mariogotze",["MID",76,78]], // Mario Götze
 ["liverpool:wataruendo",["MID",76,77]], // Wataru Endo
 ["benfica:claudioecheverri",["MID",75,76]], // Claudio Echeverri
 ["realmadrid:thibautcourtois",["GK",89,90]], // Thibaut Courtois
 ["manchestercity:gianluigidonnarumma",["GK",89,88]], // Gianluigi Donnarumma
 ["liverpool:alisson",["GK",88,87]], // Alisson
 ["arsenal:davidraya",["GK",86,89]], // David Raya
 ["borussiadortmund:gregorkobel",["GK",86,87]], // Gregor Kobel
 ["acmilan:mikemaignan",["GK",86,87]], // Mike Maignan
 ["fcporto:diogocosta",["GK",85,86]], // Diogo Costa
 ["fcbarcelona:joangarcia",["GK",84,85]], // Joan García
 ["asroma:milesvilar",["GK",84,85]], // Mile Svilar
 ["everton:jordanpickford",["GK",84,85]], // Jordan Pickford
 ["atalantabc:marcocarnesecchi",["GK",83,84]], // Marco Carnesecchi
 ["brightonhovealbion:bartverbruggen",["GK",82,84]], // Bart Verbruggen
 ["benfica:anatoliytrubin",["GK",82,83]], // Anatoliy Trubin
 ["parissaintgermain:lucaschevalier",["GK",82,83]], // Lucas Chevalier
 ["liverpool:giorgimamardashvili",["GK",82,83]], // Giorgi Mamardashvili
 ["fenerbahce:ederson",["GK",82,83]], // Ederson
 ["newcastleunited:lukashornicek",["GK",82,80]], // Lukáš Horníček
 ["coventrycity:carlrushworth",["GK",82,79]], // Carl Rushworth
 ["juventusfc:guglielmovicario",["GK",80,83]], // Guglielmo Vicario
 ["crystalpalace:deanhenderson",["GK",81,83]], // Dean Henderson
 ["fulham:berndleno",["GK",80,82]], // Bernd Leno
 ["brentford:caoimhinkelleher",["GK",80,82]], // Caoimhín Kelleher
 ["manchesterunited:sennelammens",["GK",80,82]], // Senne Lammens
 ["leedsunited:jamestrafford",["GK",80,81]], // James Trafford
 ["galatasaray:ugurcancakir",["GK",80,81]], // Ugurcan Çakir
 ["besiktas:alexandernubel",["GK",80,81]], // Alexander Nübel
 ["hullcity:konstantinostzolakis",["GK",81,79]], // Konstantinos Tzolakis
 ["ipswichtown:kjellscherpen",["GK",80,79]], // Kjell Scherpen
 ["chelsea:mikependers",["GK",80,78]], // Mike Penders
 ["realsociedad:alexremiro",["GK",79,83]], // Álex Remiro
 ["sscnapoli:alexmeret",["GK",78,82]], // Alex Meret
 ["afcbournemouth:micheledigregorio",["GK",79,82]], // Michele Di Gregorio
 ["realmadrid:andriylunin",["GK",79,82]], // Andriy Lunin
 ["nottinghamforest:matzsels",["GK",78,81]], // Matz Sels
 ["newcastleunited:nickpope",["GK",78,81]], // Nick Pope
 ["acffiorentina:daviddegea",["GK",79,81]], // David de Gea
 ["tsg1899hoffenheim:oliverbaumann",["GK",78,81]], // Oliver Baumann
 ["clubbrugge:yannsommer",["GK",78,81]], // Yann Sommer
 ["staderennaisfc:bricesamba",["GK",79,81]], // Brice Samba
 ["sportingcp:ruisilva",["GK",79,81]], // Rui Silva
 ["ajaxamsterdam:marcandreterstegen",["GK",77,80]], // Marc-André ter Stegen
 ["intermilan:ivanprovedel",["GK",76,80]], // Ivan Provedel
 ["bayer04leverkusen:markflekken",["GK",79,80]], // Mark Flekken
 ["manchestercity:geronimorulli",["GK",79,80]], // Gerónimo Rulli
 ["astonvilla:zionsuzuki",["GK",79,80]], // Zion Suzuki
 ["fcbayernmunich:jonasurbig",["GK",79,80]], // Jonas Urbig
 ["fctoulouse:guillaumerestes",["GK",78,80]], // Guillaume Restes
 ["juventusfc:kamilgrabara",["GK",79,80]], // Kamil Grabara
 ["bolognafc1909:lukaszskorupski",["GK",77,79]], // Lukasz Skorupski
 ["southampton:aaronramsdale",["GK",78,79]], // Aaron Ramsdale
 ["arsenal:kepaarrizabalaga",["GK",78,79]], // Kepa Arrizabalaga
 ["westhamunited:alphonseareola",["GK",78,79]], // Alphonse Areola
 ["wolverhamptonwanderers:josesa",["GK",77,79]], // José Sá
 ["fcbarcelona:dominiklivakovic",["GK",77,79]], // Dominik Livakovic
 ["getafecf:davidsoria",["GK",76,78]], // David Soria
 ["caosasuna:sergioherrera",["GK",76,78]], // Sergio Herrera
 ["westhamunited:madshermansen",["GK",76,78]], // Mads Hermansen
]);
// Each published version pins its own data sources, rating reviews, live-event
// eligibility and additional market membership. Extend with a new profile;
// never overwrite a prior version or silently opt a restored career into it.
function makeP2CatalogueProfile({version,external=false,forwards=false,positional=false,liveSquads=false,
 primaryData=p2OpeningData,externalData=p2ExternalData,additionalMarketClubs={},selectable=true,marketExpansion=null,expansionLiveLedger=null}){
 if(!external&&Object.keys(additionalMarketClubs).length)throw Error("Market expansion needs an external catalogue");
 const scope=Object.freeze(Object.fromEntries(Object.entries(additionalMarketClubs).map(([id,clubs])=>[id,Object.freeze(clubs.slice())])));
 return Object.freeze({version,external,forwards,positional,liveSquads,primaryData,externalData,additionalMarketClubs:scope,selectable,marketExpansion,expansionLiveLedger});
}
// A4C's marker is deliberately rejected by the live selector. A later
// owner-approved immutable release must register a different version here.
function makeP2ExpansionProfile(manifest,ledger=null,boundary=null){
 const marketExpansion=marketExpansionPolicy.prepareRelease(p2ExternalData,manifest);
 // Separate approval and an exact version pin are mandatory. The inactive
 // candidate ledger can never be consumed directly, including in a restored save.
 if(ledger!==null||manifest.liveSquads===true){
  if(manifest.liveSquads!==true||ledger?.schema!==1||ledger.active!==true||ledger.profile!==manifest.version||
     manifest.version.endsWith("-candidate")||!Array.isArray(ledger.events))throw Error("Expansion live ledger not approved for this version");
 }
 return makeP2CatalogueProfile({version:marketExpansion.version,external:true,forwards:true,positional:true,
  liveSquads:ledger!==null,expansionLiveLedger:ledger,externalData:boundary?withBoundarySquads(marketExpansion.externalData,boundary):marketExpansion.externalData,additionalMarketClubs:marketExpansion.additionalMarketClubs,marketExpansion});
}
// Third-tier Spanish clubs that can enter Segunda had no usable squad. Reviewed
// rows go into a new version only; saved careers keep the version they started on.
const p2BoundarySquadVersion="p2-market-expansion-v3-boundary";
// Phase C1: three approved players complete two squads, in a new version only.
const p2PinnedSquadVersion="p2-market-expansion-v4-pinned";
function p2PinnedSquadManifest(manifest){
 const clubs={...manifest.externalPatch.clubs};
 for(const [club,rows] of Object.entries(pinnedSquadAdditions.clubs)){if(!clubs[club])throw Error("Unknown club for approved additions: "+club);clubs[club]=[...clubs[club],...rows];}
 return {...manifest,version:p2PinnedSquadVersion,externalPatch:{...manifest.externalPatch,clubs}};
}
function withBoundarySquads(externalData,release){
 const clubs={...externalData.clubs};
 for(const [club,rows] of Object.entries(release.clubs)){if(clubs[club])throw Error("Boundary squad collision: "+club);clubs[club]=rows;}
 return {...externalData,clubs};
}
// Owner position correction; retain the original released catalogue for saved careers.
const p2ExpansionPositionVersion="p2-market-expansion-v2-positions";
function p2ExpansionPositionManifest(manifest){
 const club="Philadelphia Union",key="exp:tm:1009732";
 const rows=manifest.externalPatch.clubs[club];
 const original=rows.find(row=>row.key===key);
 if(!original||original.name!=="Cavan Sullivan"||original.position!=="MID"||original.expansion.role!=="AM")throw Error("Sullivan position review anchor mismatch");
 return {...manifest,version:p2ExpansionPositionVersion,externalPatch:{...manifest.externalPatch,clubs:{...manifest.externalPatch.clubs,
  [club]:rows.map(row=>row===original?{...row,expansion:{...row.expansion,role:"RM",positionReview:{primary:["RM","RW"],secondary:["LM","LW"]}}}:row)}}};
}
const p2CatalogueProfiles=Object.freeze(Object.fromEntries([
 makeP2CatalogueProfile({version:p2OpeningData.version}),
 makeP2CatalogueProfile({version:p2ExternalData.version,external:true}),
 makeP2CatalogueProfile({version:p2ForwardReviewVersion,external:true,forwards:true}),
 makeP2CatalogueProfile({version:p2PositionReviewVersion,external:true,forwards:true,positional:true,liveSquads:true}),
 makeP2CatalogueProfile({version:marketExpansionPolicy.candidateVersion,selectable:false}),
 ...(typeof expansionRelease==="undefined"?[]:[makeP2ExpansionProfile(expansionRelease,expansionReleaseLedger),makeP2ExpansionProfile(p2ExpansionPositionManifest(expansionRelease),{...expansionReleaseLedger,profile:p2ExpansionPositionVersion})]),
 ...(typeof boundarySquadRelease==="undefined"?[]:[makeP2ExpansionProfile({...p2ExpansionPositionManifest(expansionRelease),version:p2BoundarySquadVersion},{...expansionReleaseLedger,profile:p2BoundarySquadVersion},boundarySquadRelease)]),
 ...(typeof pinnedSquadAdditions==="undefined"||typeof boundarySquadRelease==="undefined"?[]:[makeP2ExpansionProfile(p2PinnedSquadManifest(p2ExpansionPositionManifest(expansionRelease)),{...expansionReleaseLedger,profile:p2PinnedSquadVersion},boundarySquadRelease)]),
].map(profile=>[profile.version,profile])));
const p2DefaultOpeningVersion=typeof expansionRelease==="undefined"?p2PositionReviewVersion:typeof boundarySquadRelease==="undefined"?p2ExpansionPositionVersion:typeof pinnedSquadAdditions==="undefined"?p2BoundarySquadVersion:p2PinnedSquadVersion;
const p2KnownPrior=typeof p2PriorVersion==="string"&&Object.hasOwn(p2CatalogueProfiles,p2PriorVersion)&&p2CatalogueProfiles[p2PriorVersion].selectable;
if(!restoredSeason&&p2RequestedOpening===marketExpansionPolicy.candidateVersion)throw Error('Expansion candidate is not released');
const p2OpeningVersion=restoredSeason?(p2KnownPrior?p2PriorVersion:p2OpeningData.version):
 canStartCareer&&p2RequestedOpening!=="p2e1"&&p2RequestedOpening!=="legacy"?p2DefaultOpeningVersion:p2OpeningData.version;
const p2OpeningProfile=p2CatalogueProfiles[p2OpeningVersion];
const p2OpeningEnabled=restoredSeason?p2KnownPrior:canStartCareer&&p2RequestedOpening!=="legacy";
if(restoredSeason?.opening?.p2OpeningCatalogue&&!p2OpeningEnabled)throw Error("This save needs its original opening catalogue version");
const p2ExternalEnabled=p2OpeningEnabled&&p2OpeningProfile.external;
const activeMarketExpansion=p2OpeningEnabled?p2OpeningProfile.marketExpansion:null;
function p2ExpansionPositionReview(player){
 if(!player||player.expansionProfileVersion!==activeMarketExpansion?.version)return null;
 return activeMarketExpansion?.records.get(player.p2ExternalKey??player.expansionKey)?.expansion.positionReview??null;
}
const p2PositionReviewEnabled=p2OpeningEnabled&&p2OpeningProfile.positional;
const p2ForwardReviewEnabled=p2OpeningEnabled&&p2OpeningProfile.forwards;
function p2HasEditorialReview(key){
 return (p2ForwardReviewEnabled&&p2ForwardReview.has(key))||(p2PositionReviewEnabled&&p2PositionReview.has(key));
}
function p2ReviewedOverall(key,position,overall){
 if(p2PositionReviewEnabled&&p2PositionReview.has(key)){
  const [expectedPosition,expected,revised]=p2PositionReview.get(key);
  if(position!==expectedPosition||overall!==expected)throw Error("Position review does not match frozen identity/rating: "+key);
  return revised;
 }
 if(!p2ForwardReviewEnabled||!p2ForwardReview.has(key))return overall;
 const [expected,revised]=p2ForwardReview.get(key);
 if(position!=="FWD"||overall!==expected)throw Error("Forward review does not match frozen identity/rating: "+key);
 return revised;
}
// Use the same coherent date as calendar.js (all active world fixture feeds).
// Old saves without the embedded prefix intentionally stay on their original catalogue.
const liveSquadStartDate=typeof liveSquadData==="undefined"?null:restoredSeason?null:coherentLiveStart(
 new Intl.DateTimeFormat("en-CA",{timeZone:careerStartLeague(managedClub)?.timeZone??"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()),
 [{fixtures:leagueFixtures},laLigaData,...Object.values(continentalLeagueData),...Object.values(secondTierLeagueData)]);
function pinnedOpeningEvents(){
 if(!p2OpeningEnabled||!p2OpeningProfile.liveSquads||typeof liveSquadData==="undefined")return [];
 const saved=restoredSeason?.opening?.liveSquadEvents??[];
 const scoped=p2OpeningProfile.expansionLiveLedger;
 if(!scoped){
  if(saved.some(e=>e.expansionProfile!==undefined))throw Error("Expansion event in older opening profile");
  return restoredSeason?saved:liveSquadData.events.filter(e=>e.effective<=liveSquadStartDate);
 }
 const through=restoredSeason?restoredSeason.opening.startDate:liveSquadStartDate;
 if(restoredSeason){
  const allowed=new Map(scoped.events.map(e=>[e.id,JSON.stringify(e)]));
  if(saved.some(e=>e.expansionProfile!==undefined&&allowed.get(e.id)!==JSON.stringify(e)||e.effective>through))
   throw Error("Save expansion prefix does not match approved ledger/date");
 }
 return liveSquadModel.expansionPrefix({profile:p2OpeningProfile.version,primary:p2OpeningProfile.primaryData,
  external:p2OpeningProfile.externalData,cohorts:p2OpeningProfile.additionalMarketClubs,
  primaryEvents:restoredSeason?saved.filter(e=>e.expansionProfile===undefined):liveSquadData.events,
  events:restoredSeason?saved.filter(e=>e.expansionProfile!==undefined):scoped.events,through,canonical:worldCanonicalClub});
}
const liveSquadEvents=pinnedOpeningEvents();
const liveSquadProjection=liveSquadEvents.length?liveSquadModel.project(p2OpeningProfile.primaryData,p2OpeningProfile.externalData,liveSquadEvents,worldCanonicalClub):null;
const liveSquadMovedOutside=new Map();
function liveSquadEdit(player){return liveSquadProjection?.edits.get(player?.p2OpeningKey??player?.p2ExternalKey)??null;}
function liveSquadBudgetDelta(club){return (liveSquadProjection?.fees.get(worldCanonicalClub(club))??0)*poundsPerEuro/1e6;}
const p2Fold=s=>String(s??"").normalize("NFKD").replace(/\p{M}/gu,"").replace(/ı/g,"i").toLowerCase().replace(/[^a-z0-9]/g,"");
const p2ClubIndex=new Map(),p2KeyIndex=new Map(),p2NameIndex=new Map(),p2TmIndex=new Map();
function p2IndexName(name,entry){
 const k=p2Fold(name);if(!k)return;const rows=p2NameIndex.get(k)??[];if(!rows.includes(entry))rows.push(entry);p2NameIndex.set(k,rows);
}
function p2RegisterEntry(club,row,denied=false){
 const [key,name,position,birthDate,tm,aliases,overall,valueEur,priceSource,confidence,reserveAffiliation]=row;
 const expanded=!denied?activeMarketExpansion?.records.get(key):null;
 if(expanded&&p2HasEditorialReview(key)){
  const old=(p2ExternalData.clubs[expanded.club]??[]).find(r=>r.key===key);
  if(!old||p2ReviewedOverall(old.key,old.position,old.overall)!==overall)throw Error("Expansion changed approved OVR: "+key);
 }
 const e={club,key,name,position,birthDate,tm:tm==null?null:String(tm),aliases,overall:denied||expanded?overall:p2ReviewedOverall(key,position,overall),valueEur,priceSource,confidence:!denied&&p2HasEditorialReview(key)?"editorial-review":confidence,reserveAffiliation,denied};
 if(p2KeyIndex.has(key))throw Error("Duplicate P2 opening identity");
 p2KeyIndex.set(key,e);if(e.tm){const values=p2TmIndex.get(e.tm)??[];values.push(e);p2TmIndex.set(e.tm,values);}
 for(const n of [name,...aliases])p2IndexName(n,e);
 return e;
}
for(const [club,rows] of (liveSquadProjection?[...liveSquadProjection.clubs].map(([club,players])=>[club,players.map(p=>p.row)]):Object.entries(p2OpeningProfile.primaryData.clubs))){
 const entries=rows.map(r=>p2RegisterEntry(club,r));if(entries.length<11||entries.filter(e=>e.position==="GK").length<2)throw Error("Incomplete P2 club "+club);
 p2ClubIndex.set(worldCanonicalClub(club),entries);
}
if(liveSquadProjection)for(const [club,players] of liveSquadProjection.outside)liveSquadMovedOutside.set(club,players.map(p=>p2RegisterEntry(club,p.row)));
for(const [club,...row] of p2OpeningProfile.primaryData.denied)p2RegisterEntry(club,row,true);
function p2HasPrimaryClub(club){return p2OpeningEnabled&&p2ClubIndex.has(worldCanonicalClub(club));}
function p2OpeningPlayer(e){
 const expanded=activeMarketExpansion?.records.get(e.key);
 return {id:e.tm?"tm-"+e.tm:"p2-"+e.key,name:e.name,position:e.position,birthDate:e.birthDate??null,
 ...(e.tm?{transfermarktId:e.tm}:{}),...(Number.isFinite(e.valueEur)&&e.valueEur>0?{valueEur:e.valueEur,p2PriceSource:expanded?"expansion-estimate":e.priceSource}:{}),
 p2OpeningKey:e.key,p2Aliases:e.aliases,p2OpeningOverall:e.overall,p2RatingConfidence:e.confidence,verifiedSenior:true,
 ...(expanded?{expansionProfileVersion:activeMarketExpansion.version,expansionKey:e.key,primaryPosition:expanded.expansion.role,modeledValue:true}:{}),
 ...(e.reserveAffiliation?{reserveAffiliation:e.reserveAffiliation}:{}),originalClub:liveSquadProjection?.edits.get(e.key)?.originalClub??e.club};
}
function p2PrimaryRoster(club){
 const rows=p2OpeningEnabled?p2ClubIndex.get(worldCanonicalClub(club)):null;
 return rows?rows.map(p2OpeningPlayer):null;
}
function p2PrimaryLeagueRosters(original){
 if(!p2OpeningEnabled)return original;
 return Object.fromEntries(Object.keys(original).map(c=>{
  const rows=p2PrimaryRoster(c);if(!rows)throw Error("No audited opening roster for "+c);return [c,rows];
 }));
}
function p2PrimaryMarketPlayers(leagueFor){
 if(!p2OpeningEnabled)return [];
 return [...p2ClubIndex,...liveSquadMovedOutside].flatMap(([club,entries])=>entries.filter(e=>!activeMarketExpansion?.records.has(e.key)||expansionPlayerRecord(p2OpeningPlayer(e))?.recruit).map(e=>({...p2OpeningPlayer(e),club,league:leagueFor(club),marketId:"p2-"+e.key})));
}
function p2IdentityTm(p){const id=p?.transfermarktId??(String(p?.id??"").startsWith("tm-")?String(p.id).slice(3):null);return id==null?null:String(id);}
function p2EntryMatches(p,e,allowUnknownBirth=false){
 if(!p?.name||p.fictional)return false;
 const tm=p2IdentityTm(p);if(tm&&e.tm&&tm===e.tm)return true;
 if(![e.name,...(e.aliases??[])].some(n=>p2Fold(n)===p2Fold(p.name)))return false;
 if(p.birthDate&&e.birthDate)return p.birthDate===e.birthDate;
 return allowUnknownBirth;
}
const p2LoanRows=p2OpeningProfile.primaryData.reviewedLoans.map(r=>({...r,tm:r.tmId==null?null:String(r.tmId),birthDate:r.birth}));
function p2ReviewedLoanMatch(p){if(liveSquadEdit(p)?.registrationChanged)return null;return p2OpeningEnabled?p2LoanRows.find(r=>p2EntryMatches(p,r,true)):null;}
function p2ReviewedLoanPlayer(r){
 return {id:r.tm?"tm-"+r.tm:"p2-"+r.personId,name:r.name,position:r.position,birthDate:r.birth,
 ...(r.tm?{transfermarktId:r.tm}:{}),...(r.valueEur?{valueEur:r.valueEur,p2PriceSource:"dated-proxy"}:{}),
 verifiedSenior:true,p2ReviewedPersonId:r.personId,p2OpeningOverall:r.overall,originalClub:r.currentClub};
}
function p2FilterExternalRoster(club,roster){
 if(!p2OpeningEnabled)return roster;
 if(p2HasPrimaryClub(club))return p2PrimaryRoster(club);
 const output=[],specials=new Set();
 for(const p of roster??[]){
  if(p.fictional){output.push(p);continue;}
  const loan=p2ReviewedLoanMatch(p);
  if(loan){
   // Registry-only unmodelled borrowers and stale/permanent registrations
   // cannot produce an extra active roster entry.
   if(loan.activeLoan&&!realLoanReturnForPlayer(p2ReviewedLoanPlayer(loan),club)&&loan.projection==="borrower-external-existing"&&worldCanonicalClub(loan.currentClub)===worldCanonicalClub(club)&&!specials.has(loan.personId)){
    output.push(p2ReviewedLoanPlayer(loan));specials.add(loan.personId);
   }
   continue;
  }
  const tm=p2IdentityTm(p);const sameName=p2NameIndex.get(p2Fold(p.name))??[];
  // Preserve distinct DOBs; when an external duplicate has no DOB, withhold
  // the uncertain alternate rather than reseed a primary person or a hold.
  // The prior exact-key Hugo López exclusion is club-scoped, not name-global.
  const matches=[...(tm?p2TmIndex.get(tm)??[]:[]),...sameName];
  if(matches.some(e=>e.key==="rcceltafortuna:hugolopez"&&worldCanonicalClub(club)!==e.club?Boolean(p.birthDate&&p.birthDate===e.birthDate):p2EntryMatches(p,e,true)))continue;
  output.push(p);
 }
 return output;
}
function p2InitialOverall(p){
 if(!p2OpeningEnabled||!p||p.fictional)return null;
 if(p2ExternalEnabled&&p.p2ExternalKey){const e=p2ExternalRecord(p);return e&&Number.isInteger(e.overall)?e.overall:null;}
 const key=p.p2OpeningKey,entry=key&&p2KeyIndex.get(key);
 if(entry&&!entry.denied&&p.name===entry.name&&p.position===entry.position&&p.birthDate===entry.birthDate)return entry.overall;
 const loan=p.p2ReviewedPersonId&&p2LoanRows.find(r=>r.personId===p.p2ReviewedPersonId);
 if(loan&&p.name===loan.name&&p.position===loan.position&&p.birthDate===loan.birth)return loan.overall;
 return null;
}
function p2MatchStartingLoan(club,name,tm){
 const entries=p2OpeningEnabled?p2ClubIndex.get(worldCanonicalClub(club)):null;
 if(!entries)return null;
 const e=entries.find(e=>(!tm||!e.tm||String(tm)===e.tm)&&p2EntryMatches({name,transfermarktId:tm},e,true));return e?p2OpeningPlayer(e):null;
}
function p2LoanCommitments(){
 if(!p2OpeningEnabled)return [];
 // The date is explicitly the game's estimated season-end convention, not
 // a claimed contractual day. Never create an unmodelled owner's roster.
 return p2LoanRows.filter(r=>r.activeLoan&&p2HasPrimaryClub(r.owner)&&!([...p2KeyIndex.values()].some(e=>liveSquadProjection?.edits.get(e.key)?.registrationChanged&&p2EntryMatches(p2OpeningPlayer(e),r,true)))).map(r=>({name:r.name,transfermarktId:r.tm,borrower:r.currentClub,parent:r.owner,
 expiry:r.end??"2027-06-30",estimatedExpiry:!r.end,player:p2ReviewedLoanPlayer(r),p2ReviewedPersonId:r.personId}));
}

function p2TransferProvenance(player){
 if(!p2OpeningEnabled||!player||!(player.p2OpeningKey||player.p2ReviewedPersonId||player.p2ExternalKey))return {};
 return Object.fromEntries([...(player.expansionProfileVersion?["primaryPosition","modeledValue"]:[]),"p2OpeningKey","p2ExternalKey","p2ExternalMatchOnly","p2Aliases","p2ReviewedPersonId","p2OpeningOverall","p2RatingConfidence","p2PriceSource","verifiedSenior","reserveAffiliation","birthDate","transfermarktId","originalClub","expansionProfileVersion","expansionKey"].filter(k=>Object.hasOwn(player,k)).map(k=>[k,player[k]]));
}
// Before any runtime code can seed development from the old hand-built United snapshot.
function p2OpenManagedSquad(rows){
 if(!rows?.length)throw Error("Missing primary opening squad");
 snapshot.clubs=[{id:managedClubId,name:managedClub}];
 snapshot.players=rows.map(p=>({...p,id:"career-"+p2Fold(p.name),currentClubId:managedClubId}));
 if(new Set(snapshot.players.map(p=>p.id)).size!==rows.length)throw Error("Duplicate opening squad identity");
}
const p2ManagesPinnedClub=typeof careerStartLeague==="function"&&worldLeagueIsPinned(careerStartLeague(managedClub)?.id);
if(p2OpeningEnabled&&!restoredSeason&&!p2ManagesPinnedClub)p2OpenManagedSquad(p2PrimaryRoster(managedClub));

// The external roster audit is unfinished. Its existing match/cup inputs may
// still simulate opponents in this *trial*, but cannot introduce unreviewed
// real players to a managed squad or the transfer market.
function p2TransferCandidate(p){
 if(p?.expansionProfileVersion){
  const row=expansionPlayerRecord(p);
  if(!row)return false; // no forged draft/foreign-version provenance
  // Once actually signed in the career, current ownership is resolved at
  // the transaction boundary rather than from the old opening registration.
  if(!row.recruit&&!p.careerContract&&!expansionLoanResolved(p))return false;
 }
 if(!p2OpeningEnabled)return true;
 if(!p||liveSquadEdit(p)?.event.outsideMarket===true)return false;
 if(p.p2Anonymous||p.p2ExternalMatchOnly)return false;
 if(p.fictional)return !String(p.id??"").startsWith("cup-only-");
 if(p2ExternalEnabled&&p.p2ExternalKey){const e=p2ExternalRecord(p);return Boolean((p2ExternalRecruit(e)||e?.kind==="boundary"&&p.careerContract||expansionLoanResolved(p))&&Number.isInteger(e?.overall));}
 if(!Number.isInteger(p2InitialOverall(p)))return false;
 return !p.p2ReviewedPersonId||Boolean(p.realLoanReturned);
}

// Separate evidence indexes, never merged into the authoritative primary index.
const p2ExternalClubIndex=new Map(),p2ExternalKeyIndex=new Map();
for(const [raw,baseRows] of Object.entries(p2OpeningProfile.externalData.clubs)){
 const retained=baseRows.filter(e=>!liveSquadProjection?.externalKeys.has(e.key));
 const rows=p2ForwardReviewEnabled?retained.map(e=>{
  // Expansion release rows are already reviewed, not raw v1 ratings.
  if(e.kind==="expansion"){
   if(!activeMarketExpansion?.records.has(e.key))throw Error("Unscoped expansion registration");
   if(p2HasEditorialReview(e.key)){
    const old=(p2ExternalData.clubs[raw]??[]).find(r=>r.key===e.key);
    if(!old||p2ReviewedOverall(old.key,old.position,old.overall)!==e.overall)throw Error("Expansion changed approved OVR: "+e.key);
   }
   return e;
  }
  const overall=p2ReviewedOverall(e.key,e.position,e.overall);
  return overall===e.overall?e:{...e,overall,confidence:"editorial-review"};
 }):retained;
 const club=worldCanonicalClub(raw);
 if(p2ClubIndex.has(club)||p2ExternalClubIndex.has(club))throw Error("External club identity collision: "+club);
 p2ExternalClubIndex.set(club,rows);
 for(const e of rows){if(p2ExternalKeyIndex.has(e.key)||p2KeyIndex.has(e.key))throw Error("External player key collision");p2ExternalKeyIndex.set(e.key,e);}
}
function p2ExternalRecord(p){
 const e=p2ExternalKeyIndex.get(p?.p2ExternalKey);
 return e&&p.name===e.name&&p.birthDate===e.birth&&p.position===e.position&&p2IdentityTm(p)===(e.tm??null)?e:null;
}
// All helpers are scoped to the save-pinned profile. An old career has no
// expansion clubs even if a future registry knows them.
function expansionClubPolicy(club){return marketExpansionPolicy.clubPolicy(activeMarketExpansion,worldCanonicalClub(club));}
function expansionPlayerRecord(player){
 const row=marketExpansionPolicy.rowPolicy(activeMarketExpansion,player),edit=liveSquadEdit(player);
 if(!row||!edit?.registrationChanged)return row;
 // The original approved evidence remains in records. A confirmed registration
 // is not evidence of a new contract term, wage or independently verified title.
 const current={...row,club:worldCanonicalClub(edit.event.to),contractExpiry:edit.expiry??null,contractSource:edit.expiry?edit.event.source:null,
  registrationChanged:true,
  expansion:{...row.expansion,rightsClub:edit.loan?.parent??null,loanRestricted:false,activeLoan:Boolean(edit.loan),loan:null,currentRightsVerified:false,currentContractVerified:Boolean(edit.expiry)}};
 // A recall ends the opening loan that withheld him; a new loan withholds him.
 current.recruit=edit.event.outsideMarket!==true&&(row.recruit||row.expansion.loanRestricted===true)&&marketExpansionPolicy.saleReady(current,activeMarketExpansion.admissionStandard);
 return current;
}
function expansionRouteStatus(player,seller,buyer,kind="sale"){
 seller=worldCanonicalClub(seller);buyer=worldCanonicalClub(buyer);
 if(!expansionClubPolicy(seller)&&!expansionClubPolicy(buyer))return {allowed:true,reason:null};
 const roster=typeof marketCpuRoster==="function"&&expansionClubPolicy(seller)?marketCpuRoster(seller):[];
 const index=player&&roster.length?marketRosterPlayerIndex(roster,player):-1;
 // The managed squad is the manager's own list, not a computer roster.
 const current=seller===worldCanonicalClub(managedClub??"")?player??null:index>=0?roster[index]:null;
 const date=marketToday();
 // Academy players and others who joined during the career have no opening row.
 const joinedInCareer=expansionUsesEstimates()&&Boolean(current)&&!current.expansionProfileVersion;
 const careerOwned=Boolean(current&&(joinedInCareer||expansionLoanResolved(current)||marketExpansionPolicy.isoDate(current.careerContract?.expiry)&&
  current.careerContract.expiry>=date)&&!realWorldLoanInfo(current,seller)&&!activeCareerLoanForMarketPlayer({...current,club:seller}));
 const buyerLeagueId=careerWorldMembership.get(buyer)??careerLeagueCatalog.leagueFor(buyer)?.id??expansionClubPolicy(buyer)?.leagueId??null;
 return marketExpansionPolicy.route(activeMarketExpansion,{player,seller,buyer,kind,date,careerOwned,buyerLeagueId,effectiveRow:expansionPlayerRecord(player),loans:careerManagesPinned});
}
function expansionRouteAllowed(player,seller,buyer,kind="sale"){return expansionRouteStatus(player,seller,buyer,kind).allowed;}
function expansionBudget(club,window){
 const c=worldCanonicalClub(club),yearly=seasonOpening.expansionFinances?.budgets.find(row=>row[0]===c);
 if(yearly&&expansionClubPolicy(c)?.cpuRecruit===true)return yearly[window==="january"?1:2];
 const base=marketExpansionPolicy.budget(activeMarketExpansion,c,window);
 return base!==undefined&&expansionClubPolicy(c)?.cpuRecruit===true&&window==="january"&&seasonYear===2026?Math.max(0,base+liveSquadBudgetDelta(c)):base;
}
function expansionWageScreen(club){
 const c=worldCanonicalClub(club),yearly=seasonOpening.expansionFinances?.wages.find(row=>row[0]===c);
 if(yearly&&expansionClubPolicy(c)?.cpuRecruit===true)return {wageCap:yearly[1],wageRoom:yearly[2]};
 return marketExpansionPolicy.wageScreen(activeMarketExpansion,c);
}
// Reviewed opening loans of the new cohorts, or an empty list for every
// published or verified-only profile. Owners are exact reviewed names.
let expansionLoanCommitmentCache;
function expansionLoanCommitments(){
 return expansionLoanCommitmentCache??=!expansionUsesEstimates()?[]:[...activeMarketExpansion.records.values()].filter(r=>r.expansion.loanRestricted&&!liveSquadProjection?.edits.get(r.key)?.registrationChanged).map(row=>{
  const clock=marketExpansionPolicy.loanClock(row),tracked=p2HasPrimaryClub(clock.owner)||Boolean(expansionClubPolicy(clock.owner));
  if(tracked!==clock.ownerTracked)throw Error("Loan owner is not a reviewed club: "+clock.owner);
  return {key:row.key,name:row.name,row,borrower:worldCanonicalClub(row.club),parent:worldCanonicalClub(clock.owner),tracked,expiry:clock.end,estimatedExpiry:clock.estimated};
 });
}
function expansionLoanReturn(player){
 const key=player?.p2ExternalKey;if(!activeMarketExpansion)return null;
 // A confirmed January loan returns through the shared opening-loan registry.
 if(!key)return player?.expansionKey&&liveSquadEdit(player)?.loan?realLoanReturnForPlayer(player,null):null;
 return (seasonOpening.loanReturns??[]).find(r=>r.expansionLoanKey===key)??null;
}
// Back at a modelled owner, so the opening loan no longer blocks him.
function expansionLoanResolved(player){const r=expansionLoanReturn(player);return Boolean(r&&!r.untrackedOwner&&expansionPlayerRecord(player));}
function expansionUsesEstimates(){return marketExpansionPolicy.usesEstimates(activeMarketExpansion);}
// Ageing, retirement and academy replacement only. MLS contract renewals,
// releases and incoming signings still need their own roster rules.
function expansionGenerationAllowed(club){return expansionLifecycleAllowed(club)||expansionUsesEstimates();}
function expansionLifecycleAllowed(club){
 const c=expansionClubPolicy(club);
 return !c||c.leagueId!=="mls"&&c.cpuRecruit===true;
}
function expansionClubCanReceive(club){
 const c=expansionClubPolicy(club);return !c||c.leagueId!=="mls"&&c.cpuRecruit===true||expansionMlsBuyer(club);
}
function expansionPathwaysActive(){return activeMarketExpansion?.transferPathways===true;}
function expansionMlsBuyer(club){return expansionPathwaysActive()&&expansionClubPolicy(club)?.leagueId==="mls";}
function expansionLocalUsd(player,pounds){
 if(!activeMarketExpansion||!player)return null;
 const club=player.marketId?currentMarketClub(player):player.club??managedClub;
 if(expansionClubPolicy(club)?.leagueId!=="mls")return null;
 return marketExpansionPolicy.usdDisplay(pounds,activeMarketExpansion);
}
function p2ExternalImpact(club){
 const tier=domesticCupClubMap.get(club)?.tier??4;
 return ({1:.92,2:.84,3:.76,4:.70,5:.65})[tier]??.65;
}
// Reviewed third-tier squads trade once their club plays in a tracked league.
function p2ExternalRecruit(e){
 return Boolean(e?.recruit||e?.kind==="boundary"&&typeof careerWorldMembership!=="undefined"&&careerWorldMembership.has(worldCanonicalClub(e.club)));
}
function p2ExternalPlayer(e){
 const club=worldCanonicalClub(e.club);
 return {id:e.tm?"tm-"+e.tm:"p2ext-"+e.key,name:e.name,position:e.position,birthDate:e.birth,
  ...(e.tm?{transfermarktId:e.tm}:{}),...(e.valueEur?{valueEur:e.valueEur,p2PriceSource:e.kind==="expansion"?"expansion-estimate":"dated-proxy"}:{}),
  ...(Number.isInteger(e.overall)?{p2OpeningOverall:e.overall}:{}),...(e.kind==="domestic"?{impact:p2ExternalImpact(club),impactVersion:goalModelVersion}:{}),
  p2ExternalKey:e.key,p2ExternalMatchOnly:e.kind!=="boundary"&&!e.recruit,...(e.kind==="boundary"?{modeledValue:true}:{}),p2Aliases:e.aliases,p2RatingConfidence:e.confidence,
  ...(e.kind==="expansion"?{expansionProfileVersion:activeMarketExpansion.version,expansionKey:e.key,primaryPosition:e.expansion.role,modeledValue:true}:{}),
  verifiedSenior:true,originalClub:club};
}
function p2ExternalMarketPlayers(leagueFor=()=>null){
 if(!p2ExternalEnabled)return [];
 return [...p2ExternalClubIndex].flatMap(([club,rows])=>rows.filter(p2ExternalRecruit).map(e=>({...p2ExternalPlayer(e),club,league:leagueFor(club)??"Other clubs",marketId:"p2ext-"+e.key})));
}
function p2ExternalRoster(club){
 if(!p2ExternalEnabled)return null;
 club=worldCanonicalClub(club);
 const rows=(p2ExternalClubIndex.get(club)??[]).map(p2ExternalPlayer).concat((liveSquadMovedOutside.get(club)??[]).map(p2OpeningPlayer));
 // These identities were kept out of the external projection; preserve only
 // explicit active reviewed borrower records, and never resurrect returned loans.
 for(const l of p2LoanRows)if(l.activeLoan&&!([...p2KeyIndex.values()].some(e=>liveSquadProjection?.edits.get(e.key)?.registrationChanged&&p2EntryMatches(p2OpeningPlayer(e),l,true)))&&l.projection==="borrower-external-existing"&&worldCanonicalClub(l.currentClub)===club){
  const p=p2ReviewedLoanPlayer(l);if(typeof realLoanReturnForPlayer!=="function"||!realLoanReturnForPlayer(p,club))rows.push(p); // none at the opening
 }
 return rows;
}
// Portuguese and Dutch squads are released in the external index, so a managed
// one opens here, from the same rows the club has in every other career.
if(p2OpeningEnabled&&!restoredSeason&&p2ManagesPinnedClub)p2OpenManagedSquad(p2ExternalRoster(managedClub));
function p2ExternalMatchRoster(club,roster){
 if(!p2ExternalEnabled||p2HasPrimaryClub(club))return roster;
 club=worldCanonicalClub(club);
 const rows=(roster??[]).filter(p=>!p.p2Anonymous&&(p.fictional&&!String(p.id??"").startsWith("cup-only-")||p2ExternalRecord(p)||Number.isInteger(p2InitialOverall(p))));
 const minimum={GK:2,DEF:5,MID:5,FWD:4};
 const natural={GK:["GK"],DEF:["CB","LB","RB"],MID:["CM","DM","AM"],FWD:["ST","LW","RW"]};
 const rated=rows.map(p=>p2ExternalRecord(p)?.overall).filter(Number.isInteger).sort((a,b)=>a-b);
 const counts=Object.fromEntries(Object.keys(minimum).map(pos=>[pos,rows.filter(p=>p.position===pos).length]));
 let sequence=0;
 function fill(position){
  const i=sequence++,role=natural[position][i%natural[position].length];
  const overall=rated.length?Math.max(45,rated[Math.floor(rated.length/2)]-5):null;
  const impact=overall==null?p2ExternalImpact(club):careerSkillModel.interpolateCurve(overall,trialDevelopmentCurve(position),true);
  rows.push({id:"cup-only-"+club+"-"+position+"-"+i,name:"Simulated "+position+" "+(i+1),position,primaryPosition:role,impact,impactVersion:goalModelVersion,fictional:true,p2Anonymous:true,p2ExternalMatchOnly:true,originalClub:club});
  counts[position]++;
 }
 for(const [position,n] of Object.entries(minimum))while(counts[position]<n)fill(position);
 while(rows.length<18)fill(["DEF","MID","FWD"][sequence%3]);
 return rows;
}
