# P3A — Remaining player positions: findings and proposal

**2 January 2027, Claude. Measurement only.** No game file changed. Trials ran in `/tmp`. Base: main `a44af45`.

109 Portuguese, Dutch and MLS outfield players have only a broad position (defender, midfielder or forward). The game treats them as cover everywhere in that line, never as natural in a role. Computer managers pick natural players first, so good players can sit behind weaker ones.

## Method

- **Transfermarkt Datasets** `players.csv`, matched by ID, or by birth date and name.
- **ESPN starting line-ups:** 17,586 matches, August 2024 to January 2027, in 35 competitions (the first pass used this season only). Players are matched by ESPN ID. Two same-name matches were wrong and were thrown out (Mamadou Fall, Santiago Morales).
- **Web check** of 14 useful players with few or no line-ups; it settled 11.
- **Accuracy on players already known:** the line-ups name the right part of the pitch 96% of the time, and 99% when at least 70% of the evidence agrees. The exact role inside the line is right 82% of the time.
- A player's line is corrected only when Transfermarkt and his line-ups agree (5 starts or more), or a news report names the position (Aning).

## Result

| | Players |
| --- | --- |
| Exact role found, same broad position | 46 (42 proposed, 4 held back) |
| Broad position is wrong | 15 |
| Still unknown, stay as cover | 48 |

### Wrong broad position (15)

| Player | Club | Rating | Listed as | Role | Evidence |
| --- | --- | --- | --- | --- | --- |
| Robinho | Académico de Viseu | 75/75 | FWD | **RB** | Transfermarkt and 13 starts |
| Gabriel Mec | FC Porto | 72/80 | FWD | **AM** | Transfermarkt and 11 starts |
| Kasey Bos | Excelsior | 71/76 | FWD | **LB** | Transfermarkt and 23 starts |
| Eric Da Silva Moreira | Excelsior | 68/74 | FWD | **RB** | Transfermarkt and 8 starts |
| Merijn Van De Wiel | NEC Nijmegen | 66/71 | MID | **CB** | Transfermarkt and 5 starts |
| Devid Eugene Bouah | SC Cambuur | 73/75 | MID | **RB** | Transfermarkt and 12 starts |
| Prince Aning | Telstar | 68/72 | MID | **LB** | [NH Nieuws](https://www.nhnieuws.nl/nieuws/361859/testspeler-fabiano-rust-beloond-met-contract-bij-telstar) |
| Patrick Brouwer | Telstar | 75/77 | FWD | **AM** | Transfermarkt and 51 starts; mixed roles |
| Joseph Rosales | Austin FC | 73/74 | MID | **LB** | Transfermarkt and 67 starts |
| Sean Zawadzki | Columbus Crew | 74/75 | MID | **CB** | Transfermarkt and 90 starts |
| Matti Peltola | D.C. United | 72/75 | DEF | **DM** | Transfermarkt and 50 starts |
| Justin Haak | LA Galaxy | 74/76 | MID | **CB** | Transfermarkt and 87 starts |
| Nectarios Triantis | Minnesota United FC | 71/75 | DEF | **CM** | Transfermarkt and 32 starts |
| Nicolás Fernández | New York City FC | 78/79 | MID | **ST** | Transfermarkt and 67 starts |
| Jacob Davis | Sporting Kansas City | 71/74 | MID | **RB** | Transfermarkt and 52 starts |

Ratings, potential and values do not change for any of them. The closest calls are Brouwer, Mec, Fernández, Rosales and Davis, whose line-ups are spread over two lines.

### Exact role, same broad position (42)

| Player | Club | Rating | Listed as | Role | Evidence |
| --- | --- | --- | --- | --- | --- |
| Rúben Pereira | Académico de Viseu | 70/70 | DEF | **CB** | 3 starts |
| Zakaria Kessary | Alverca | 66/72 | MID | **CM** | Transfermarkt |
| Mario Climent | Arouca | 69/72 | DEF | **LB** | 48 starts |
| Tomás Marqués | Braga | 70/76 | MID | **DM** | Transfermarkt |
| Daniel de La Cruz | CD Nacional | 69/73 | DEF | **RB** | 5 starts |
| Aymen Zouin | Casa Pia | 66/72 | FWD | **LW** | [RTP](https://www.rtp.pt/noticias/futebol-nacional/jovem-extremo-aymen-zouin-reforca-casa-pia-por-emprestimo-do-parma_d1760844) |
| Fabrício Andrade | Estoril | 69/71 | FWD | **RW** | Transfermarkt, 19 starts |
| Leny Meyer | FC Famalicão | 68/72 | DEF | **LB** | [A Bola](https://www.abola.pt/noticias/mercado-oficial-famalicao-contratou-internacional-jovem-suico-fa-de-joao-cancelo-2026061212125358528) |
| Mons Bassouamina | Marítimo | 69/69 | FWD | **ST** | 20 starts |
| Maurice Boakye | Marítimo | 69/73 | FWD | **ST** | [A Bola](https://www.abola.pt/noticias/mercado-oficial-maritimo-contrata-avancado-alemao-2026070710551902820) |
| Roland Galcik | Rio Ave | 71/73 | FWD | **RW** | 6 starts |
| Sorriso | Santa Clara | 71/77 | FWD | **RW** | [FotMob](https://www.fotmob.com/nb/players/1927888) |
| Miguel Maga | Vitória Guimarães | 71/74 | DEF | **RB** | Transfermarkt, 43 starts |
| Victor Andersson | Vitória Guimarães | 69/73 | FWD | **LW** | Transfermarkt, 7 starts |
| Yeimar Mosquera | Vitória Guimarães | 66/71 | DEF | **CB** | 7 starts |
| Bárány Donát | ADO Den Haag | 68/69 | FWD | **ST** | [YSscores](https://www.ysscores.com/en/player/1179041/Don%C3%A1t-B%C3%A1r%C3%A1ny) |
| Luka Reischl | ADO Den Haag | 67/71 | FWD | **ST** | 31 starts |
| Finn De Bruin | ADO Den Haag | 68/72 | MID | **CM** | 13 starts |
| Hessel De Wit | AZ Alkmaar | 67/73 | MID | **AM** | 17 starts |
| Nikolas Brandis | FC Groningen | 68/73 | DEF | **LB** | [Wikipedia](https://en.wikipedia.org/wiki/Nikolas_Brandis) |
| Bjorn Titulaer | FC Twente | 67/75 | DEF | **CB** | Transfermarkt |
| Tijme Wessels | Feyenoord Rotterdam | 68/75 | DEF | **CB** | [FR12](https://www.fr12.nl/tijme-wessels) |
| Mika Mármol | Feyenoord Rotterdam | 78/80 | DEF | **CB** | Transfermarkt, 61 starts |
| Amir Bouhamdi | PSV Eindhoven | 73/81 | FWD | **LW** | 16 starts |
| Rik Mulders | SC Cambuur | 70/71 | DEF | **RB** | 49 starts |
| Skye Vink | SC Cambuur | 68/74 | FWD | **ST** | 30 starts |
| Daan Visser | SC Cambuur | 68/72 | MID | **DM** | 11 starts |
| Ethan Apkakou | SC Cambuur | 67/73 | MID | **CM** | 9 starts |
| Thomas Verheydt | Willem II | 68/68 | FWD | **ST** | 18 starts |
| Anass Zarrouk | Willem II | 67/73 | MID | **CM** | 26 starts |
| Armin Culum | Willem II | 67/70 | FWD | **LW** | 10 starts |
| Will Reilly | Atlanta United FC | 68/71 | MID | **CM** | Transfermarkt, 16 starts |
| Dani Pereira | CF Montréal | 68/69 | MID | **CM** | Transfermarkt, 53 starts |
| Ted Ku-Dipietro | Colorado Rapids | 67/70 | MID | **AM** | Transfermarkt, 21 starts |
| Samuel Sarver | FC Dallas | 68/72 | FWD | **RW** | Transfermarkt, 5 starts |
| Cesar Abadia-Reda | Inter Miami CF | 65/71 | DEF | **LB** | Transfermarkt |
| Famara Camara | Nashville SC | 68/73 | MID | **DM** | [Nashville SC](https://www.nashvillesc.com/news/nashville-sc-acquires-famara-camara) |
| Cody Baker | New England Revolution | 67/72 | DEF | **RB** | Transfermarkt, 6 starts |
| Mijahir Jiménez | Red Bull New York | 67/73 | FWD | **ST** | [FotMob](https://www.fotmob.com/hi/players/1622640) |
| Jeong Sang-Bin | St. Louis CITY SC | 71/74 | FWD | **ST** | Transfermarkt, 40 starts |
| Mamadou Fall | St. Louis CITY SC | 67/70 | DEF | **CB** | Transfermarkt |
| Kwasi Poku | Vancouver Whitecaps | 66/70 | FWD | **ST** | [Whitecaps FC](https://www.whitecapsfc.com/news/vwfc-acquire-kwasi-poku) |

### Held back (4)

Matthew Arana (59), Thayllon (62), Santiago Morales (64) and Richard Chukwu (64). Computer managers prefer a natural player over better cover. With exact roles, Arana (59) started for Houston ahead of Guilherme Augusto (78), and Thayllon (62) for LAFC ahead of Jacob Shaffelburg (70).

### Still unknown (48)

Pedro Barcelos; Igor Milioransa; Ikker Julian (Transfermarkt LM, not confirmed by line-ups); Matheus França (Transfermarkt AM, not confirmed by line-ups); Flinto Augusto Patrão Da Costa; Gabi Pereira; Abdu Dafe; Emerson Vanga; Juvenal Augusto Gomes Correia; Afonso Vieira; Samuel Alves; Afonso Duarte; Tiago Duarte; Santi Verdi; Illaijh De Ruijter; Osman Turay; Guilliano Cairo (Transfermarkt CB, not confirmed by line-ups); Jesper Mosselaar; Kevin Van Burgsteden; Adam Tahaui; Bashan Leeon Enoh; Shuryjano Cornecion; Wiebe Kooistra; Wessel Van Der Goot; Fabiano Rust; Rojendro Oudsten (Transfermarkt CM, not confirmed by line-ups); Nigel Ogidi Nwankwo (Transfermarkt LM, not confirmed by line-ups); Ismael Mouhoul; Divano Iglesias; Julian Van Esdonk; Dylan Borso (Transfermarkt RW, not confirmed by line-ups); Sydney Wathuta (Transfermarkt CM, not confirmed by line-ups); Kevin Gbamblé; Richie Aman; Ademar Chavez (Transfermarkt AM, not confirmed by line-ups); Gilberto Rivera; Lovens Delinois; Daniel Sumalla; Kai Trewin (Transfermarkt DM, not confirmed by line-ups); Clovis Archange; Nicolás Rodríguez; Dennis Nelich; Palmer Ault; Tyson Pearce (Transfermarkt RB, not confirmed by line-ups); Antone Bossenberry; Adam Pearlman; Johnny Selemani; Emrick Fotsing. Highest rated: Shuryjano Cornecion 72/79, Adam Tahaui 71/76 and Kai Trewin 71/73, who really do play in several places.

## Effect on line-ups (Arsenal career, opening day)

- 14 of 66 Portuguese, Dutch and MLS line-ups change. No other league changes.
- Better players come in: Mármol (78) at Feyenoord, Robinho (75) at Académico, Brouwer (75) at Telstar, Zawadzki (74) at Columbus, Haak (74) at LA Galaxy, Triantis (71) at Minnesota, Davis (71) at Kansas City.
- Two MLS line-ups get slightly weaker (about 0.4): Camara (68) starts for Nashville ahead of Yazbek (73), and Montréal change formation. Cambuur drop 0.2.

## Also seen, not part of this step

- **Computer managers leave better cover on the bench.** In MLS, 50 of 330 starting places have usable cover rated at least 5 higher, and 15 at least 8 higher. Other leagues: 106 of 1,958 and 13. This is how line-ups are picked everywhere, so it needs its own proposal (P4B).
- **Birth date to check in P3B:** Bjorn Titulaer (FC Twente), 2008 in the game and 2007 on Transfermarkt.

## Proposal

1. Add the 42 exact roles. They are read when the game loads, so existing careers get them too, like the 1 January position fix.
2. Correct the 15 broad positions through a new opening version. **New careers only:** existing careers keep the squads they started with.
3. Leave 52 players as cover (48 unknown, 4 held back). Nothing is guessed.

**Acceptance:** ratings, potential and values unchanged; no player out of position everywhere; Cavan Sullivan's approved roles kept; original leagues' line-ups identical; old opening versions byte-identical; existing saves load; no save version change.
