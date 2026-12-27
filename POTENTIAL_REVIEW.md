# Potential V2 — draft scouting review (not published)

## Intent

Potential reflects an estimated attainable future ceiling, not a random growth allotment. The algorithm supports independently assessed real prospects and remains separate from opening ability (OVR).

- A continuous age curve gives younger players more growth time; goalkeeper estimates use a two-year adjustment.
- Current ability is the strongest signal of demonstrated talent. A modest bonus rewards precocity. The optional known opening top-five-league selection share can contribute at most 0.6 OVR; missing evidence is neutral.
- Name/identity-seeded variation is less than one point across the complete range, compared with the previous nine-point draw. Generic estimates are capped at 92 unless a player has already exceeded that overall.
- The 93–94 generational band requires a reviewed player assessment or a rare, observed career breakthrough. Individual assessments require matching normalized name and date of birth and are not copied from other video games.
- Dynamic potential is bounded: a tracked young senior regular nearing their ceiling may earn +0.75; two observed low-minute years may reduce the estimate by 0.5. Incomplete or unsimulated seasons cannot trigger these changes.
- Current overall and academy intake ceilings are unchanged. Existing real-player entries with no completed annual development review migrate when read, with a per-entry revision marker; prior reviewed careers keep their earned ceiling and attributes. Future reviews use the evidence-based adjustment. Profile, recruitment and market sorting use the same career ceiling.

## Draft reviewed ratings — not final

User identified Yamal, Haaland and Mbappé as the only generational real players at opening. Yamal remains 94; Haaland and Mbappé receive the previously proposed 93 each. Bellingham moves to 92 to respect that boundary. The thirty-six additional players in the user’s third through sixth review batches are confirmed at the values recorded below. Pedri was initially considered at 93 but the user chose 92, preserving the three-player generational band; Nuno Mendes was set at 91. Other individual values are provisional pending opinion.

| Player | Previous | Draft |
|---|---:|---:|
| Lamine Yamal | 91 | 94 |
| Erling Haaland | 92 | 93 |
| Kylian Mbappé | 92 | 93 |
| Jude Bellingham | 90 | 92 |
| Florian Wirtz | 88 | 92 |
| Jamal Musiala | 89 | 92 |
| João Neves | 90 | 92 |
| Honest Ahanor | 92 | 86 |
| Mike Penders | 90 | 87 |
| Estêvão | 90 | 92 |
| Pau Cubarsí | 88 | 91 |
| Désiré Doué | 86 | 91 |
| Arda Güler | 86 | 90 |
| Yan Diomande | 86 | 89 |
| Luka Vušković | 89 | 89 |
| Nico Paz | 89 | 90 |
| Max Dowman | 83 | 90 |
| Endrick | 86 | 90 |
| Kenan Yıldız | 87 | 89 |
| Dean Huijsen | 88 | 89 |
| Warren Zaïre-Emery | 89 | 89 |
| Leny Yoro | 84 | 88 |
| Ethan Nwaneri | 85 | 88 |
| Kobbie Mainoo | 85 | 90 |
| Jérémy Jacquet | 84 | 90 |
| Lennart Karl | 86 | 89 |
| Rio Ngumoha | 89 | 89 |
| Ayyoub Bouaddi | 86 | 89 |
| Franco Mastantuono | 82 | 88 |
| Geovany Quenda | 83 | 87 |
| Senny Mayulu | 89 | 86 |
| Pedri | 89 | 92 |
| Nuno Mendes | 88 | 91 |
| Elliot Anderson | 88 | 91 |
| Cole Palmer | 87 | 90 |
| Hugo Ekitike | 86 | 90 |
| Joško Gvardiol | 88 | 89 |
| Morgan Rogers | 85 | 89 |
| Rayan Cherki | 86 | 89 |
| Adam Wharton | 86 | 88 |
| Bradley Barcola | 85 | 88 |
| Michael Olise | 89 | 92 |
| William Saliba | 89 | 92 |
| Khvicha Kvaratskhelia | 89 | 91 |
| Vinicius Junior | 91 | 91 |
| Bukayo Saka | 89 | 90 |
| Moisés Caicedo | 88 | 90 |
| Gianluigi Donnarumma | 89 | 89 |
| Julián Álvarez | 88 | 89 |
| Ryan Gravenberch | 85 | 89 |
| Jérémy Doku | 86 | 88 |

Next review: confirm the original provisional assessments of Bellingham, Wirtz, Musiala, João Neves, Estêvão, Cubarsí, Doué, Güler, Diomande, Vušković, Ahanor and Penders. Do not treat these generic estimates as finalized editorial judgments.

## Validation from opening runtime

4,081 market records were checked. 2,199 POT values differed from the original model; zero opening OVRs changed. 104 unknown estimates remained unknown. None fell below OVR. The generational band changed from 0 to exactly 3 (Yamal, Haaland and Mbappé), verified across all 4,081 market records. The thirty-six newly user-reviewed ratings were separately verified in the full market. The full runtime smoke test verified matching Yamal market, profile and skill-path calculations, DOB mismatch rejection, old opening-entry migration, preservation of a reviewed save entry and save/reload stability. DOM and storage were stubbed in the runtime tests; live browser/IndexedDB deployment is not verified.
