const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const path=require('node:path');
const root=process.env.FORWARD_REVIEW_TEST_ROOT??path.resolve(__dirname,'../..');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const baseData=read('p2-opening-data.js')+'\n'+read('p2-external-data.js');
// Independently recorded decisions from all 18 non-forward review batches.
const approved=[
 ["arsenal:williamsaliba", "DEF", 88, 90], // William Saliba
 ["parissaintgermain:achrafhakimi", "DEF", 88, 90], // Achraf Hakimi
 ["parissaintgermain:nunomendes", "DEF", 87, 90], // Nuno Mendes
 ["intermilan:alessandrobastoni", "DEF", 87, 89], // Alessandro Bastoni
 ["arsenal:gabriel", "DEF", 87, 89], // Gabriel
 ["liverpool:virgilvandijk", "DEF", 87, 87], // Virgil van Dijk
 ["manchestercity:joskogvardiol", "DEF", 86, 88], // Joško Gvardiol
 ["manchestercity:rubendias", "DEF", 86, 86], // Rúben Dias
 ["fcbarcelona:juleskounde", "DEF", 85, 86], // Jules Koundé
 ["fcbayernmunich:dayotupamecano", "DEF", 85, 86], // Dayot Upamecano
 ["parissaintgermain:willianpacho", "DEF", 84, 87], // Willian Pacho
 ["arsenal:jurrientimber", "DEF", 84, 86], // Jurriën Timber
 ["realmadrid:marccucurella", "DEF", 84, 85], // Marc Cucurella
 ["chelsea:reecejames", "DEF", 84, 85], // Reece James
 ["arsenal:ezrikonsa", "DEF", 84, 84], // Ezri Konsa
 ["arsenal:riccardocalafiori", "DEF", 84, 83], // Riccardo Calafiori
 ["chelsea:maxencelacroix", "DEF", 84, 82], // Maxence Lacroix
 ["tottenhamhotspur:janpaulvanhecke", "DEF", 84, 82], // Jan Paul van Hecke
 ["realmadrid:trentalexanderarnold", "DEF", 83, 85], // Trent Alexander-Arnold
 ["intermilan:federicodimarco", "DEF", 83, 85], // Federico Dimarco
 ["borussiadortmund:nicoschlotterbeck", "DEF", 83, 85], // Nico Schlotterbeck
 ["parissaintgermain:marquinhos", "DEF", 83, 85], // Marquinhos
 ["manchestercity:marcguehi", "DEF", 83, 84], // Marc Guehi
 ["tottenhamhotspur:mickyvandeven", "DEF", 83, 84], // Micky van de Ven
 ["fcbayernmunich:alphonsodavies", "DEF", 83, 83], // Alphonso Davies
 ["nottinghamforest:murillo", "DEF", 83, 83], // Murillo
 ["arsenal:pierohincapie", "DEF", 83, 84], // Piero Hincapié
 ["tottenhamhotspur:pedroporro", "DEF", 83, 82], // Pedro Porro
 ["manchesterunited:lisandromartinez", "DEF", 83, 81], // Lisandro Martínez
 ["newcastleunited:malickthiaw", "DEF", 83, 82], // Malick Thiaw
 ["fcbarcelona:ericgarcia", "DEF", 83, 82], // Eric García
 ["manchestercity:matheusnunes", "DEF", 83, 81], // Matheus Nunes
 ["fcbarcelona:paucubarsi", "DEF", 82, 85], // Pau Cubarsí
 ["realmadrid:ibrahimakonate", "DEF", 82, 85], // Ibrahima Konaté
 ["atleticodemadrid:cristianromero", "DEF", 82, 85], // Cristian Romero
 ["juventusfc:bremer", "DEF", 82, 85], // Bremer
 ["atleticodemadrid:davidhancko", "DEF", 82, 83], // Dávid Hancko
 ["newcastleunited:tinolivramento", "DEF", 82, 82], // Tino Livramento
 ["newcastleunited:lewishall", "DEF", 82, 83], // Lewis Hall
 ["arsenal:benwhite", "DEF", 82, 82], // Ben White
 ["nottinghamforest:ousmanediomande", "DEF", 82, 82], // Ousmane Diomande
 ["manchestercity:rayanaitnouri", "DEF", 82, 80], // Rayan Aït-Nouri
 ["chelsea:levicolwill", "DEF", 82, 83], // Levi Colwill
 ["rbleipzig:castellolukeba", "DEF", 82, 82], // Castello Lukeba
 ["everton:jarradbranthwaite", "DEF", 82, 82], // Jarrad Branthwaite
 ["intermilan:yannbisseck", "DEF", 82, 82], // Yann Bisseck
 ["fcbayernmunich:josipstanisic", "DEF", 82, 82], // Josip Stanisic
 ["realmadrid:alvarocarreras", "DEF", 82, 82], // Álvaro Carreras
 ["newcastleunited:svenbotman", "DEF", 82, 82], // Sven Botman
 ["brightonhovealbion:ferdikadioglu", "DEF", 82, 81], // Ferdi Kadıoğlu
 ["fcbayernmunich:nathanielbrown", "DEF", 82, 81], // Nathaniel Brown
 ["manchestercity:abdukodirkhusanov", "DEF", 82, 81], // Abdukodir Khusanov
 ["atleticodemadrid:marcpubill", "DEF", 82, 81], // Marc Pubill
 ["como1907:trevohchalobah", "DEF", 82, 81], // Trevoh Chalobah
 ["afcbournemouth:adrientruffert", "DEF", 82, 82], // Adrien Truffert
 ["bayer04leverkusen:jarellquansah", "DEF", 82, 83], // Jarell Quansah
 ["intermilan:djedspence", "DEF", 82, 80], // Djed Spence
 ["liverpool:jeremyjacquet", "DEF", 82, 83], // Jérémy Jacquet
 ["fcbarcelona:gerardmartin", "DEF", 82, 79], // Gerard Martín
 ["atleticodemadrid:alejandrogrimaldo", "DEF", 81, 85], // Alejandro Grimaldo
 ["realmadrid:denzeldumfries", "DEF", 81, 84], // Denzel Dumfries
 ["fcbayernmunich:jonathantah", "DEF", 81, 84], // Jonathan Tah
 ["liverpool:jeremiefrimpong", "DEF", 81, 81], // Jeremie Frimpong
 ["fcbarcelona:alejandrobalde", "DEF", 81, 84], // Alejandro Balde
 ["atleticodemadrid:marcosllorente", "DEF", 81, 83], // Marcos Llorente
 ["nottinghamforest:danielmunoz", "DEF", 81, 83], // Daniel Muñoz
 ["realmadrid:deanhuijsen", "DEF", 81, 83], // Dean Huijsen
 ["bayer04leverkusen:edmondtapsoba", "DEF", 81, 83], // Edmond Tapsoba
 ["sportingcp:goncaloinacio", "DEF", 81, 83], // Gonçalo Inácio
 ["fcbayernmunich:konradlaimer", "DEF", 81, 83], // Konrad Laimer
 ["nottinghamforest:nikolamilenkovic", "DEF", 81, 82], // Nikola Milenković
 ["asroma:evanndicka", "DEF", 81, 82], // Evan Ndicka
 ["fcporto:jakubkiwior", "DEF", 81, 80], // Jakub Kiwior
 ["parissaintgermain:ilyazabarnyi", "DEF", 81, 82], // Ilya Zabarnyi
 ["juventusfc:pierrekalulu", "DEF", 81, 82], // Pierre Kalulu
 ["liverpool:miloskerkez", "DEF", 81, 82], // Milos Kerkez
 ["acmilan:strahinjapavlovic", "DEF", 81, 81], // Strahinja Pavlović
 ["brightonhovealbion:lukavuskovic", "DEF", 81, 84], // Luka Vušković
 ["atalantabc:giorgioscalvini", "DEF", 81, 81], // Giorgio Scalvini
 ["chelsea:wesleyfofana", "DEF", 81, 81], // Wesley Fofana
 ["fulham:calvinbassey", "DEF", 81, 81], // Calvin Bassey
 ["nottinghamforest:necowilliams", "DEF", 81, 81], // Neco Williams
 ["chelsea:malogusto", "DEF", 81, 81], // Malo Gusto
 ["astonvilla:ianmaatsen", "DEF", 81, 80], // Ian Maatsen
 ["manchesterunited:lenyyoro", "DEF", 81, 80], // Leny Yoro
 ["arsenal:cristhianmosquera", "DEF", 81, 80], // Cristhian Mosquera
 ["brentford:michaelkayode", "DEF", 81, 80], // Michael Kayode
 ["chelsea:marcopalestra", "DEF", 81, 80], // Marco Palestra
 ["asroma:wesley", "DEF", 81, 80], // Wesley
 ["newcastleunited:amardedic", "DEF", 81, 80], // Amar Dedić
 ["bayer04leverkusen:gueladoue", "DEF", 81, 80], // Guéla Doué
 ["crystalpalace:chrisrichards", "DEF", 81, 80], // Chris Richards
 ["brentford:seppvandenberg", "DEF", 81, 80], // Sepp van den Berg
 ["brightonhovealbion:maximdecuyper", "DEF", 81, 80], // Maxim De Cuyper
 ["realbetisbalompie:natan", "DEF", 81, 79], // Natan
 ["como1907:jacoboramon", "DEF", 81, 81], // Jacobo Ramón
 ["leedsunited:tarikmuharemovic", "DEF", 81, 80], // Tarik Muharemović
 ["afcbournemouth:jameshill", "DEF", 81, 80], // James Hill
 ["liverpool:ronaldaraujo", "DEF", 80, 83], // Ronald Araújo
 ["sscnapoli:alessandrobuongiorno", "DEF", 80, 83], // Alessandro Buongiorno
 ["manchesterunited:matthijsdeligt", "DEF", 80, 81], // Matthijs de Ligt
 ["fcbayernmunich:minjaekim", "DEF", 80, 82], // Min-jae Kim
 ["intermilan:manuelakanji", "DEF", 80, 82], // Manuel Akanji
 ["astonvilla:pautorres", "DEF", 80, 82], // Pau Torres
 ["fulham:antoneerobinson", "DEF", 80, 82], // Antonee Robinson
 ["atleticodemadrid:robinlenormand", "DEF", 80, 82], // Robin Le Normand
 ["manchesterunited:noussairmazraoui", "DEF", 80, 79], // Noussair Mazraoui
 ["intermilan:johnstones", "DEF", 80, 81], // John Stones
 ["tottenhamhotspur:destinyudogie", "DEF", 80, 81], // Destiny Udogie
 ["tottenhamhotspur:marcossenesi", "DEF", 80, 81], // Marcos Senesi
 ["fulham:joachimandersen", "DEF", 80, 81], // Joachim Andersen
 ["rbleipzig:davidraum", "DEF", 80, 81], // David Raum
 ["bayer04leverkusen:facundomedina", "DEF", 80, 81], // Facundo Medina
 ["manchesterunited:harrymaguire", "DEF", 80, 80], // Harry Maguire
 ["acmilan:mariogila", "DEF", 80, 81], // Mario Gila
 ["juventusfc:jhonlucumi", "DEF", 80, 81], // Jhon Lucumí
 ["parissaintgermain:lucashernandez", "DEF", 80, 80], // Lucas Hernández
 ["brentford:nathancollins", "DEF", 80, 80], // Nathan Collins
 ["afcbournemouth:antoniosilva", "DEF", 80, 80], // António Silva
 ["benfica:tomasaraujo", "DEF", 80, 80], // Tomás Araújo
 ["crystalpalace:tyrickmitchell", "DEF", 80, 80], // Tyrick Mitchell
 ["nottinghamforest:olaaina", "DEF", 80, 80], // Ola Aina
 ["sunderland:nordimukiele", "DEF", 80, 80], // Nordi Mukiele
 ["borussiadortmund:julianryerson", "DEF", 80, 80], // Julian Ryerson
 ["borussiadortmund:waldemaranton", "DEF", 80, 80], // Waldemar Anton
 ["manchesterunited:diogodalot", "DEF", 80, 79], // Diogo Dalot
 ["chelsea:jorrelhato", "DEF", 80, 78], // Jorrel Hato
 ["bayer04leverkusen:miguelgutierrez", "DEF", 80, 81], // Miguel Gutiérrez
 ["rayovallecano:andreiratiu", "DEF", 80, 81], // Andrei Rațiu
 ["sunderland:kevindanso", "DEF", 80, 81], // Kevin Danso
 ["astonvilla:mattycash", "DEF", 80, 81], // Matty Cash
 ["astonvilla:matteoruggeri", "DEF", 80, 80], // Matteo Ruggeri
 ["rbleipzig:maximeesteve", "DEF", 80, 80], // Maxime Estève
 ["everton:vitaliymykolenko", "DEF", 80, 80], // Vitaliy Mykolenko
 ["sunderland:danielballard", "DEF", 80, 80], // Daniel Ballard
 ["afcbournemouth:bafodediakite", "DEF", 80, 80], // Bafodé Diakité
 ["brightonhovealbion:pascalstruijk", "DEF", 80, 80], // Pascal Struijk
 ["leedsunited:gabrielgudmundsson", "DEF", 80, 80], // Gabriel Gudmundsson
 ["brightonhovealbion:olivierboscagli", "DEF", 80, 80], // Olivier Boscagli
 ["juventusfc:lloydkelly", "DEF", 80, 80], // Lloyd Kelly
 ["manchesterunited:patrickdorgu", "DEF", 80, 79], // Patrick Dorgu
 ["brentford:elhadjimalickdiouf", "DEF", 80, 79], // El Hadji Malick Diouf
 ["villarrealcf:renatoveiga", "DEF", 80, 79], // Renato Veiga
 ["brightonhovealbion:matswieffer", "DEF", 80, 79], // Mats Wieffer
 ["fcaugsburg:chrislainmatsima", "DEF", 80, 79], // Chrislain Matsima
 ["acmilan:konidewinter", "DEF", 80, 79], // Koni De Winter
 ["leedsunited:joerodon", "DEF", 80, 79], // Joe Rodon
 ["villarrealcf:carlosromero", "DEF", 80, 79], // Carlos Romero
 ["brentford:kristofferajer", "DEF", 80, 78], // Kristoffer Ajer
 ["sunderland:traihume", "DEF", 80, 78], // Trai Hume
 ["coventrycity:milanvanewijk", "DEF", 80, 78], // Milan van Ewijk
 ["ipswichtown:leifdavis", "DEF", 80, 78], // Leif Davis
 ["astonvilla:taylorharwoodbellis", "DEF", 80, 78], // Taylor Harwood-Bellis
 ["fulham:ryansessegnon", "DEF", 80, 78], // Ryan Sessegnon
 ["vfbstuttgart:ramonhendriks", "DEF", 80, 78], // Ramon Hendriks
 ["realmadrid:edermilitao", "DEF", 79, 82], // Éder Militão
 ["juventusfc:andreacambiaso", "DEF", 79, 83], // Andrea Cambiaso
 ["athleticbilbao:danivivian", "DEF", 79, 82], // Dani Vivian
 ["sscnapoli:giovannidilorenzo", "DEF", 79, 82], // Giovanni Di Lorenzo
 ["fenerbahce:nathanake", "DEF", 79, 81], // Nathan Aké
 ["asroma:gianlucamancini", "DEF", 79, 81], // Gianluca Mancini
 ["sscnapoli:amirrrahmani", "DEF", 79, 81], // Amir Rrahmani
 ["everton:jamestarkowski", "DEF", 79, 81], // James Tarkowski
 ["galatasaray:wilfriedsingo", "DEF", 79, 81], // Wilfried Singo
 ["asmonaco:vanderson", "DEF", 79, 81], // Vanderson
 ["bayer04leverkusen:loicbade", "DEF", 79, 81], // Loïc Badé
 ["intermilan:carlosaugusto", "DEF", 79, 81], // Carlos Augusto
 ["liverpool:conorbradley", "DEF", 79, 80], // Conor Bradley
 ["manchesterunited:lukeshaw", "DEF", 79, 80], // Luke Shaw
 ["astonvilla:aaronwanbissaka", "DEF", 79, 80], // Aaron Wan-Bissaka
 ["psveindhoven:serginodest", "DEF", 79, 80], // Sergiño Dest
 ["rclens:jeanclairtodibo", "DEF", 79, 80], // Jean-Clair Todibo
 ["acmilan:matteogabbia", "DEF", 79, 80], // Matteo Gabbia
 ["galatasaray:davinsonsanchez", "DEF", 79, 80], // Davinson Sánchez
 ["bolognafc1909:arthurtheate", "DEF", 79, 80], // Arthur Theate
 ["realmadrid:raulasencio", "DEF", 79, 79], // Raúl Asencio
 ["chelsea:joshacheampong", "DEF", 79, 78], // Josh Acheampong
 ["manchesterunited:aydenheaven", "DEF", 79, 76], // Ayden Heaven
 ["manchestercity:vitorreis", "DEF", 79, 77], // Vitor Reis
 ["realmadrid:antoniorudiger", "DEF", 78, 83], // Antonio Rüdiger
 ["intermilan:benjaminpavard", "DEF", 78, 82], // Benjamin Pavard
 ["athleticbilbao:aymericlaporte", "DEF", 78, 82], // Aymeric Laporte
 ["fcbarcelona:joaocancelo", "DEF", 78, 82], // João Cancelo
 ["deportivoacoruna:josemariagimenez", "DEF", 77, 81], // José María Giménez
 ["fcbarcelona:andreaschristensen", "DEF", 77, 80], // Andreas Christensen
 ["fenerbahce:milanskriniar", "DEF", 78, 80], // Milan Skriniar
 ["acmilan:fikayotomori", "DEF", 78, 80], // Fikayo Tomori
 ["atalantabc:odilonkossounou", "DEF", 78, 80], // Odilon Kossounou
 ["atalantabc:raoulbellanova", "DEF", 78, 80], // Raoul Bellanova
 ["asroma:nahuelmolina", "DEF", 78, 80], // Nahuel Molina
 ["realmadrid:ferlandmendy", "DEF", 75, 80], // Ferland Mendy
 ["parissaintgermain:lucasdigne", "DEF", 78, 80], // Lucas Digne
 ["newcastleunited:fabianschar", "DEF", 78, 80], // Fabian Schär
 ["newcastleunited:danburn", "DEF", 78, 80], // Dan Burn
 ["tottenhamhotspur:andrewrobertson", "DEF", 78, 79], // Andrew Robertson
 ["getafecf:danielcarvajal", "DEF", 77, 79], // Daniel Carvajal
 ["valenciacf:josegaya", "DEF", 75, 79], // José Gayà
 ["brightonhovealbion:lewisdunk", "DEF", 78, 79], // Lewis Dunk
 ["eintrachtfrankfurt:robinkoch", "DEF", 78, 79], // Robin Koch
 ["sslazio:nunotavares", "DEF", 78, 79], // Nuno Tavares
 ["acmilan:pervisestupinan", "DEF", 78, 79], // Pervis Estupiñán
 ["olympiquelyon:nicolastagliafico", "DEF", 78, 79], // Nicolás Tagliafico
 ["rbleipzig:williorban", "DEF", 78, 79], // Willi Orbán
 ["scfreiburg:matthiasginter", "DEF", 77, 79], // Matthias Ginter
 ["udinesecalcio:davidalaba", "DEF", 77, 78], // David Alaba
 ["wolverhamptonwanderers:kierantrippier", "DEF", 75, 77], // Kieran Trippier
 ["burnley:kylewalker", "DEF", 75, 76], // Kyle Walker
 ["fcbarcelona:pedri", "MID", 89, 91], // Pedri
 ["parissaintgermain:vitinha", "MID", 89, 91], // Vitinha
 ["realmadrid:judebellingham", "MID", 89, 91], // Jude Bellingham
 ["manchesterunited:brunofernandes", "MID", 89, 89], // Bruno Fernandes
 ["arsenal:declanrice", "MID", 88, 90], // Declan Rice
 ["realmadrid:federicovalverde", "MID", 89, 90], // Federico Valverde
 ["fcbarcelona:rodri", "MID", 89, 88], // Rodri
 ["chelsea:moisescaicedo", "MID", 87, 88], // Moisés Caicedo
 ["parissaintgermain:joaoneves", "MID", 86, 89], // João Neves
 ["fcbayernmunich:jamalmusiala", "MID", 87, 87], // Jamal Musiala
 ["arsenal:brunoguimaraes", "MID", 87, 88], // Bruno Guimarães
 ["liverpool:florianwirtz", "MID", 87, 87], // Florian Wirtz
 ["arsenal:martinodegaard", "MID", 87, 87], // Martin Ødegaard
 ["manchestercity:elliotanderson", "MID", 87, 88], // Elliot Anderson
 ["chelsea:colepalmer", "MID", 86, 87], // Cole Palmer
 ["tottenhamhotspur:sandrotonali", "MID", 86, 87], // Sandro Tonali
 ["realmadrid:aurelientchouameni", "MID", 86, 87], // Aurélien Tchouaméni
 ["liverpool:dominikszoboszlai", "MID", 85, 87], // Dominik Szoboszlai
 ["manchestercity:enzofernandez", "MID", 85, 86], // Enzo Fernández
 ["intermilan:nicolobarella", "MID", 83, 87], // Nicolò Barella
 ["liverpool:alexismacallister", "MID", 84, 86], // Alexis Mac Allister
 ["liverpool:ryangravenberch", "MID", 84, 86], // Ryan Gravenberch
 ["manchestercity:rayancherki", "MID", 84, 86], // Rayan Cherki
 ["arsenal:martinzubimendi", "MID", 84, 85], // Martín Zubimendi
 ["manchestercity:philfoden", "MID", 84, 85], // Phil Foden
 ["chelsea:morganrogers", "MID", 84, 85], // Morgan Rogers
 ["fcbarcelona:ferminlopez", "MID", 84, 85], // Fermín López
 ["fcbarcelona:daniolmo", "MID", 83, 85], // Dani Olmo
 ["como1907:nicopaz", "MID", 83, 85], // Nico Paz
 ["crystalpalace:adamwharton", "MID", 83, 84], // Adam Wharton
 ["realmadrid:ardaguler", "MID", 83, 84], // Arda Güler
 ["atleticodemadrid:pablobarrios", "MID", 83, 84], // Pablo Barrios
 ["arsenal:eberechieze", "MID", 84, 84], // Eberechi Eze
 ["nottinghamforest:morgangibbswhite", "MID", 84, 83], // Morgan Gibbs-White
 ["fcbayernmunich:aleksandarpavlovic", "MID", 83, 83], // Aleksandar Pavlovic
 ["astonvilla:boubacarkamara", "MID", 83, 83], // Boubacar Kamara
 ["sscnapoli:kevindebruyne", "MID", 84, 82], // Kevin De Bruyne
 ["borussiadortmund:felixnmecha", "MID", 84, 82], // Felix Nmecha
 ["acmilan:lukamodric", "MID", 83, 82], // Luka Modrić
 ["asroma:manukone", "MID", 83, 82], // Manu Koné
 ["afcbournemouth:alexscott", "MID", 83, 81], // Alex Scott
 ["tottenhamhotspur:mateusfernandes", "MID", 83, 81], // Mateus Fernandes
 ["everton:jamesgarner", "MID", 83, 81], // James Garner
 ["fcbayernmunich:joshuakimmich", "MID", 82, 86], // Joshua Kimmich
 ["sscnapoli:scottmctominay", "MID", 82, 84], // Scott McTominay
 ["realmadrid:eduardocamavinga", "MID", 82, 84], // Eduardo Camavinga
 ["atalantabc:ederson", "MID", 82, 83], // Éderson
 ["manchesterunited:youritielemans", "MID", 82, 83], // Youri Tielemans
 ["vfbstuttgart:angelostiller", "MID", 82, 83], // Angelo Stiller
 ["atleticodemadrid:mortenhjulmand", "MID", 82, 83], // Morten Hjulmand
 ["manchestercity:nicooreilly", "MID", 82, 83], // Nico O'Reilly
 ["manchesterunited:kobbiemainoo", "MID", 82, 84], // Kobbie Mainoo
 ["manchesterunited:carlosbaleba", "MID", 82, 83], // Carlos Baleba
 ["astonvilla:amadouonana", "MID", 82, 82], // Amadou Onana
 ["astonvilla:joaogomes", "MID", 82, 82], // João Gomes
 ["fcbayernmunich:ismaelsaibari", "MID", 82, 82], // Ismael Saibari
 ["asmonaco:laminecamara", "MID", 82, 81], // Lamine Camara
 ["manchestercity:ayyoubbouaddi", "MID", 82, 81], // Ayyoub Bouaddi
 ["newcastleunited:nicogonzalez", "MID", 82, 81], // Nico González
 ["1fsvmainz05:kaishusano", "MID", 82, 81], // Kaishu Sano
 ["brightonhovealbion:yankubaminteh", "MID", 82, 80], // Yankuba Minteh
 ["everton:kiernandewsburyhall", "MID", 82, 80], // Kiernan Dewsbury-Hall
 ["como1907:martinbaturina", "MID", 82, 80], // Martin Baturina
 ["astonvilla:johanmanzambi", "MID", 82, 82], // Johan Manzambi
 ["brentford:mamadousangare", "MID", 82, 79], // Mamadou Sangaré
 ["parissaintgermain:fabianruiz", "MID", 81, 85], // Fabián Ruiz
 ["realmadrid:bernardosilva", "MID", 81, 84], // Bernardo Silva
 ["parissaintgermain:warrenzaireemery", "MID", 81, 83], // Warren Zaïre-Emery
 ["juventusfc:khephrenthuram", "MID", 81, 83], // Khéphren Thuram
 ["atalantabc:charlesdeketelaere", "MID", 81, 83], // Charles De Ketelaere
 ["arsenal:mikelmerino", "MID", 81, 83], // Mikel Merino
 ["tottenhamhotspur:xavisimons", "MID", 81, 83], // Xavi Simons
 ["intermilan:curtisjones", "MID", 81, 82], // Curtis Jones
 ["tottenhamhotspur:conorgallagher", "MID", 81, 82], // Conor Gallagher
 ["brentford:mikkeldamsgaard", "MID", 81, 82], // Mikkel Damsgaard
 ["atleticodemadrid:kanginlee", "MID", 81, 82], // Kang-in Lee
 ["manchesterunited:andreysantos", "MID", 81, 81], // Andrey Santos
 ["intermilan:petarsucic", "MID", 81, 81], // Petar Sučić
 ["villarrealcf:papegueye", "MID", 81, 81], // Pape Gueye
 ["rbleipzig:christophbaumgartner", "MID", 81, 81], // Christoph Baumgartner
 ["arsenal:myleslewisskelly", "MID", 81, 80], // Myles Lewis-Skelly
 ["brightonhovealbion:yasinayari", "MID", 81, 80], // Yasin Ayari
 ["acmilan:diegomoreira", "MID", 81, 80], // Diego Moreira
 ["everton:haydenhackney", "MID", 81, 80], // Hayden Hackney
 ["newcastleunited:jacobramsey", "MID", 81, 80], // Jacob Ramsey
 ["leedsunited:ethanampadu", "MID", 81, 80], // Ethan Ampadu
 ["leedsunited:antonstach", "MID", 81, 80], // Anton Stach
 ["afcbournemouth:tyleradams", "MID", 81, 80], // Tyler Adams
 ["afcbournemouth:marcustavernier", "MID", 81, 80], // Marcus Tavernier
 ["sunderland:enzolefee", "MID", 81, 80], // Enzo Le Fée
 ["bayer04leverkusen:ibrahimmaza", "MID", 81, 79], // Ibrahim Maza
 ["fcbarcelona:frenkiedejong", "MID", 80, 85], // Frenkie de Jong
 ["intermilan:hakancalhanoglu", "MID", 80, 84], // Hakan Çalhanoğlu
 ["juventusfc:manuellocatelli", "MID", 80, 83], // Manuel Locatelli
 ["acmilan:adrienrabiot", "MID", 80, 83], // Adrien Rabiot
 ["brightonhovealbion:kaorumitoma", "MID", 80, 81], // Kaoru Mitoma
 ["sunderland:granitxhaka", "MID", 80, 82], // Granit Xhaka
 ["tottenhamhotspur:jamesmaddison", "MID", 80, 82], // James Maddison
 ["ipswichtown:exequielpalacios", "MID", 80, 82], // Exequiel Palacios
 ["borussiadortmund:joeyveerman", "MID", 80, 82], // Joey Veerman
 ["fcporto:alanvarela", "MID", 80, 82], // Alan Varela
 ["newcastleunited:joelinton", "MID", 80, 81], // Joelinton
 ["astonvilla:johnmcginn", "MID", 80, 81], // John McGinn
 ["juventusfc:westonmckennie", "MID", 80, 81], // Weston McKennie
 ["asmonaco:deniszakaria", "MID", 80, 81], // Denis Zakaria
 ["juventusfc:papematarsarr", "MID", 80, 81], // Pape Matar Sarr
 ["crystalpalace:quintentimber", "MID", 80, 81], // Quinten Timber
 ["sportingcp:rodrigozalazar", "MID", 80, 81], // Rodrigo Zalazar
 ["como1907:maximoperrone", "MID", 80, 81], // Máximo Perrone
 ["chelsea:valentinbarco", "MID", 80, 80], // Valentín Barco
 ["trabzonspor:fabinho", "MID", 80, 80], // Fabinho
 ["fulham:sanderberge", "MID", 80, 80], // Sander Berge
 ["crystalpalace:yeremypino", "MID", 80, 80], // Yeremy Pino
 ["bayer04leverkusen:maliktillman", "MID", 80, 80], // Malik Tillman
 ["sunderland:noahsadiki", "MID", 80, 80], // Noah Sadiki
 ["como1907:lucasdacunha", "MID", 80, 80], // Lucas Da Cunha
 ["losclille:hakonarnarharaldsson", "MID", 80, 80], // Hákon Arnar Haraldsson
 ["fcbayernmunich:tombischof", "MID", 80, 79], // Tom Bischof
 ["manchesterunited:masonmount", "MID", 80, 79], // Mason Mount
 ["nottinghamforest:ibrahimsangare", "MID", 80, 79], // Ibrahim Sangaré
 ["sunderland:habibdiarra", "MID", 80, 79], // Habib Diarra
 ["intermilan:andydiouf", "MID", 80, 79], // Andy Diouf
 ["brentford:yehoryarmolyuk", "MID", 80, 79], // Yehor Yarmolyuk
 ["brightonhovealbion:diegogomez", "MID", 80, 79], // Diego Gómez
 ["rbleipzig:neilelaynaoui", "MID", 80, 79], // Neil El Aynaoui
 ["olympiquelyon:tylermorton", "MID", 80, 79], // Tyler Morton
 ["sscnapoli:frankanguissa", "MID", 79, 84], // Frank Anguissa
 ["sscnapoli:stanislavlobotka", "MID", 79, 84], // Stanislav Lobotka
 ["fcbarcelona:gavi", "MID", 79, 83], // Gavi
 ["athleticbilbao:oihansancet", "MID", 79, 82], // Oihan Sancet
 ["tottenhamhotspur:rodrigobentancur", "MID", 79, 82], // Rodrigo Bentancur
 ["manchestercity:mateokovacic", "MID", 79, 82], // Mateo Kovačić
 ["fenerbahce:matteoguendouzi", "MID", 79, 82], // Matteo Guendouzi
 ["besiktas:orkunkokcu", "MID", 79, 82], // Orkun Kökçü
 ["astonvilla:leongoretzka", "MID", 79, 81], // Leon Goretzka
 ["olympiquemarseille:pierreemilehojbjerg", "MID", 79, 81], // Pierre-Emile Højbjerg
 ["olympiquelyon:corentintolisso", "MID", 79, 81], // Corentin Tolisso
 ["ajaxamsterdam:julianbrandt", "MID", 79, 81], // Julian Brandt
 ["sslazio:nicolorovella", "MID", 79, 81], // Nicolò Rovella
 ["intermilan:piotrzielinski", "MID", 79, 81], // Piotr Zieliński
 ["benfica:joaopalhinha", "MID", 79, 81], // João Palhinha
 ["asmonaco:aleksandrgolovin", "MID", 79, 81], // Aleksandr Golovin
 ["fenerbahce:marcoasensio", "MID", 79, 81], // Marco Asensio
 ["galatasaray:gabrielsara", "MID", 79, 81], // Gabriel Sara
 ["fulham:hugolarsson", "MID", 79, 81], // Hugo Larsson
 ["bayer04leverkusen:aleixgarcia", "MID", 79, 81], // Aleix García
 ["sslazio:davidefrattesi", "MID", 79, 81], // Davide Frattesi
 ["como1907:samuelericci", "MID", 79, 80], // Samuele Ricci
 ["chelsea:romeolavia", "MID", 79, 80], // Roméo Lavia
 ["tottenhamhotspur:lucasbergvall", "MID", 79, 80], // Lucas Bergvall
 ["benfica:georgiysudakov", "MID", 79, 80], // Georgiy Sudakov
 ["vfbstuttgart:bilalelkhannouss", "MID", 79, 80], // Bilal El Khannouss
 ["acmilan:alexissaelemaekers", "MID", 79, 80], // Alexis Saelemaekers
 ["juventusfc:douglasluiz", "MID", 79, 80], // Douglas Luiz
 ["nottinghamforest:xaverschlager", "MID", 79, 80], // Xaver Schlager
 ["wolverhamptonwanderers:andre", "MID", 79, 80], // André
 ["borussiadortmund:jobebellingham", "MID", 79, 78], // Jobe Bellingham
 ["nottinghamforest:jamesmcatee", "MID", 79, 78], // James McAtee
 ["tottenhamhotspur:archiegray", "MID", 79, 78], // Archie Gray
 ["tottenhamhotspur:dejankulusevski", "MID", 78, 81], // Dejan Kulusevski
 ["realbetisbalompie:isco", "MID", 77, 82], // Isco
 ["juventusfc:teunkoopmeiners", "MID", 78, 81], // Teun Koopmeiners
 ["fenerbahce:ngolokante", "MID", 78, 81], // N'Golo Kanté
 ["atalantabc:franckkessie", "MID", 78, 81], // Franck Kessié
 ["sevillafc:youssouffofana", "MID", 78, 81], // Youssouf Fofana
 ["atleticodemadrid:koke", "MID", 78, 80], // Koke
 ["westhamunited:edsonalvarez", "MID", 78, 80], // Edson Álvarez
 ["borussiadortmund:marcelsabitzer", "MID", 77, 80], // Marcel Sabitzer
 ["asroma:lorenzopellegrini", "MID", 77, 80], // Lorenzo Pellegrini
 ["galatasaray:lucastorreira", "MID", 77, 80], // Lucas Torreira
 ["genoacfc:mortenfrendrup", "MID", 78, 80], // Morten Frendrup
 ["fcbayernmunich:lennartkarl", "MID", 78, 81], // Lennart Karl
 ["clubbrugge:hansvanaken", "MID", 78, 80], // Hans Vanaken
 ["realbetisbalompie:giovanilocelso", "MID", 76, 80], // Giovani Lo Celso
 ["realbetisbalompie:daniceballos", "MID", 76, 79], // Dani Ceballos
 ["galatasaray:ilkaygundogan", "MID", 76, 79], // Ilkay Gündogan
 ["intermilan:henrikhmkhitaryan", "MID", 78, 79], // Henrikh Mkhitaryan
 ["asroma:martenderoon", "MID", 77, 79], // Marten de Roon
 ["bolognafc1909:lewisferguson", "MID", 78, 79], // Lewis Ferguson
 ["westhamunited:tomassoucek", "MID", 78, 79], // Tomás Soucek
 ["acffiorentina:nicolofagioli", "MID", 78, 79], // Nicolò Fagioli
 ["manchesterunited:manuelugarte", "MID", 78, 79], // Manuel Ugarte
 ["asroma:rodrigomora", "MID", 78, 79], // Rodrigo Mora
 ["newcastleunited:lewismiley", "MID", 78, 79], // Lewis Miley
 ["azalkmaar:keessmit", "MID", 77, 79], // Kees Smit
 ["borussiadortmund:ethannwaneri", "MID", 77, 78], // Ethan Nwaneri
 ["valenciacf:harveyelliott", "MID", 78, 78], // Harvey Elliott
 ["everton:christiannorgaard", "MID", 77, 78], // Christian Nørgaard
 ["besiktas:wilfredndidi", "MID", 77, 78], // Wilfred Ndidi
 ["brightonhovealbion:pascalgross", "MID", 77, 78], // Pascal Groß
 ["eintrachtfrankfurt:mariogotze", "MID", 76, 78], // Mario Götze
 ["liverpool:wataruendo", "MID", 76, 77], // Wataru Endo
 ["benfica:claudioecheverri", "MID", 75, 76], // Claudio Echeverri
 ["realmadrid:thibautcourtois", "GK", 89, 90], // Thibaut Courtois
 ["manchestercity:gianluigidonnarumma", "GK", 89, 88], // Gianluigi Donnarumma
 ["liverpool:alisson", "GK", 88, 87], // Alisson
 ["arsenal:davidraya", "GK", 86, 89], // David Raya
 ["borussiadortmund:gregorkobel", "GK", 86, 87], // Gregor Kobel
 ["acmilan:mikemaignan", "GK", 86, 87], // Mike Maignan
 ["atleticodemadrid:janoblak", "GK", 86, 86], // Jan Oblak
 ["fcporto:diogocosta", "GK", 85, 86], // Diogo Costa
 ["fcbarcelona:joangarcia", "GK", 84, 85], // Joan García
 ["asroma:milesvilar", "GK", 84, 85], // Mile Svilar
 ["everton:jordanpickford", "GK", 84, 85], // Jordan Pickford
 ["chelsea:emilianomartinez", "GK", 85, 85], // Emiliano Martínez
 ["athleticbilbao:unaisimon", "GK", 85, 85], // Unai Simón
 ["atalantabc:marcocarnesecchi", "GK", 83, 84], // Marco Carnesecchi
 ["brightonhovealbion:bartverbruggen", "GK", 82, 84], // Bart Verbruggen
 ["benfica:anatoliytrubin", "GK", 82, 83], // Anatoliy Trubin
 ["parissaintgermain:lucaschevalier", "GK", 82, 83], // Lucas Chevalier
 ["liverpool:giorgimamardashvili", "GK", 82, 83], // Giorgi Mamardashvili
 ["fenerbahce:ederson", "GK", 82, 83], // Ederson
 ["fcbayernmunich:manuelneuer", "GK", 82, 82], // Manuel Neuer
 ["sunderland:robinroefs", "GK", 82, 82], // Robin Roefs
 ["newcastleunited:lukashornicek", "GK", 82, 80], // Lukáš Horníček
 ["coventrycity:carlrushworth", "GK", 82, 79], // Carl Rushworth
 ["juventusfc:guglielmovicario", "GK", 80, 83], // Guglielmo Vicario
 ["crystalpalace:deanhenderson", "GK", 81, 83], // Dean Henderson
 ["fulham:berndleno", "GK", 80, 82], // Bernd Leno
 ["brentford:caoimhinkelleher", "GK", 80, 82], // Caoimhín Kelleher
 ["manchesterunited:sennelammens", "GK", 80, 82], // Senne Lammens
 ["leedsunited:jamestrafford", "GK", 80, 81], // James Trafford
 ["galatasaray:ugurcancakir", "GK", 80, 81], // Ugurcan Çakir
 ["besiktas:alexandernubel", "GK", 80, 81], // Alexander Nübel
 ["sscnapoli:vanjamilinkovicsavic", "GK", 81, 81], // Vanja Milinković-Savić
 ["como1907:robertsanchez", "GK", 81, 81], // Robert Sánchez
 ["parissaintgermain:matveysafonov", "GK", 80, 80], // Matvey Safonov
 ["afcbournemouth:dordepetrovic", "GK", 80, 80], // Đorđe Petrović
 ["rclens:robinrisser", "GK", 80, 80], // Robin Risser
 ["eintrachtfrankfurt:noahatubolu", "GK", 80, 80], // Noah Atubolu
 ["fcaugsburg:finndahmen", "GK", 80, 80], // Finn Dahmen
 ["losclille:berkeozer", "GK", 80, 80], // Berke Özer
 ["hullcity:konstantinostzolakis", "GK", 81, 79], // Konstantinos Tzolakis
 ["ipswichtown:kjellscherpen", "GK", 80, 79], // Kjell Scherpen
 ["chelsea:mikependers", "GK", 80, 78], // Mike Penders
 ["tottenhamhotspur:antoninkinsky", "GK", 80, 80], // Antonín Kinský
 ["realsociedad:alexremiro", "GK", 79, 83], // Álex Remiro
 ["sscnapoli:alexmeret", "GK", 78, 82], // Alex Meret
 ["afcbournemouth:micheledigregorio", "GK", 79, 82], // Michele Di Gregorio
 ["realmadrid:andriylunin", "GK", 79, 82], // Andriy Lunin
 ["nottinghamforest:matzsels", "GK", 78, 81], // Matz Sels
 ["newcastleunited:nickpope", "GK", 78, 81], // Nick Pope
 ["acffiorentina:daviddegea", "GK", 79, 81], // David de Gea
 ["tsg1899hoffenheim:oliverbaumann", "GK", 78, 81], // Oliver Baumann
 ["clubbrugge:yannsommer", "GK", 78, 81], // Yann Sommer
 ["staderennaisfc:bricesamba", "GK", 79, 81], // Brice Samba
 ["sportingcp:ruisilva", "GK", 79, 81], // Rui Silva
 ["ajaxamsterdam:marcandreterstegen", "GK", 77, 80], // Marc-André ter Stegen
 ["intermilan:ivanprovedel", "GK", 76, 80], // Ivan Provedel
 ["bayer04leverkusen:markflekken", "GK", 79, 80], // Mark Flekken
 ["manchestercity:geronimorulli", "GK", 79, 80], // Gerónimo Rulli
 ["astonvilla:zionsuzuki", "GK", 79, 80], // Zion Suzuki
 ["fcbayernmunich:jonasurbig", "GK", 79, 80], // Jonas Urbig
 ["fctoulouse:guillaumerestes", "GK", 78, 80], // Guillaume Restes
 ["juventusfc:kamilgrabara", "GK", 79, 80], // Kamil Grabara
 ["bolognafc1909:lukaszskorupski", "GK", 77, 79], // Lukasz Skorupski
 ["southampton:aaronramsdale", "GK", 78, 79], // Aaron Ramsdale
 ["arsenal:kepaarrizabalaga", "GK", 78, 79], // Kepa Arrizabalaga
 ["westhamunited:alphonseareola", "GK", 78, 79], // Alphonse Areola
 ["wolverhamptonwanderers:josesa", "GK", 77, 79], // José Sá
 ["fcbarcelona:dominiklivakovic", "GK", 77, 79], // Dominik Livakovic
 ["rbleipzig:maartenvandevoordt", "GK", 79, 79], // Maarten Vandevoordt
 ["trabzonspor:andreonana", "GK", 79, 79], // André Onana
 ["getafecf:davidsoria", "GK", 76, 78], // David Soria
 ["caosasuna:sergioherrera", "GK", 76, 78], // Sergio Herrera
 ["westhamunited:madshermansen", "GK", 76, 78], // Mads Hermansen
].map(([key,position,rating,to])=>({key,position,rating,to}));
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
const before=JSON.parse(run(source,{restored:true,version:'p2e6-opening-v2-forwards'}));
const fresh=JSON.parse(run(source));
assert.equal(fresh.version,'p2e6-opening-v3-positional');
const restored=JSON.parse(run(source,{restored:true,version:fresh.version,query:'legacy'}));
assert.deepEqual(fresh.primary,restored.primary);assert.deepEqual(fresh.externalRows,restored.externalRows);
assert.deepEqual(fresh.sourcePrimary,before.sourcePrimary);assert.deepEqual(fresh.sourceExternal,before.sourceExternal);
const allBefore=[...before.primary,...before.externalRows],allAfter=[...fresh.primary,...fresh.externalRows];
const map=new Map(approved.map(p=>[p.key,p]));assert.equal(map.size,473);
let changed=0,up=0,down=0;const byPosition={DEF:0,MID:0,GK:0};
assert.equal(allBefore.length,allAfter.length);
for(let i=0;i<allBefore.length;i++){
 const a=allBefore[i],b=allAfter[i],p=map.get(a[0]);
 assert.equal(a[0],b[0]);assert.equal(a[1],b[1]);assert.equal(a[4],b[4]);
 if(p){
  assert.equal(a[1],p.position);assert.notEqual(p.position,'FWD');
  assert.equal(a[2],p.rating);assert.equal(b[2],p.to);assert.equal(b[5],p.to);
  if(a[2]!==b[2]){
   changed++;byPosition[p.position]++;if(b[2]>a[2])up++;else down++;
   assert.equal(b[3],'editorial-review');
   assert.deepEqual({...b[6],p2OpeningOverall:a[6].p2OpeningOverall,p2RatingConfidence:a[6].p2RatingConfidence},a[6]);
  }else assert.deepEqual(a,b);
 }else assert.deepEqual(a,b);
}
assert.equal(changed,390);assert.deepEqual(byPosition,{DEF:164,MID:169,GK:57});
for(const p of approved){const b=allAfter.find(x=>x[0]===p.key);assert.ok(b);assert.equal(b[2],p.to);}
for(const player of [...fresh.primaryMarket,...fresh.externalMarket,...fresh.managed]){
 const p=map.get(player.p2OpeningKey??player.p2ExternalKey);
 if(p)assert.equal(player.p2OpeningOverall,p.to);
}
const check=(club,name,rating)=>{
 const result=JSON.parse(run(source,{managedClub:club}));assert.equal(result.managed.find(p=>p.name===name).p2OpeningOverall,rating);
};
check('Arsenal','David Raya',89);check('Manchester United','Kobbie Mainoo',84);
check('FC Barcelona','Pedri',91);check('Brighton & Hove Albion','Luka Vušković',84);
check('Leeds United','James Trafford',81);
for(const version of ['p2e1-opening-v1','p2e6-opening-v1','p2e6-opening-v2-forwards']){
 const restored=JSON.parse(run(source,{restored:true,version}));
 assert.equal(restored.enabled,true);assert.equal(restored.version,version);
}
assert.equal(JSON.parse(run(source,{query:'legacy'})).enabled,false);
assert.throws(()=>run(source,{restored:true,version:'bad-version'}),/original opening catalogue/);
const bands=Object.fromEntries(['DEF','MID','GK','FWD'].map(pos=>[pos,Object.fromEntries(Array.from({length:14},(_,i)=>[79+i,allAfter.filter(r=>!r[4]&&r[1]===pos&&r[2]===79+i).length]))]));
console.log(JSON.stringify({catalogueRows:allAfter.length,reviewed:approved.length,changed,up,down,byPosition,bands,version:fresh.version,checks:'all passed'}));
