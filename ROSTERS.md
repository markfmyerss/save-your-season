# Roster snapshots

Use an OpenFootballBase release as the input to a refresh. The browser can read
the resulting JSON files directly. The input and publishing command require
no sports data API account.

1. Download the OpenFootballBase data archive and extract its squad file for
   the season. Record the release URL and retain the upstream manifest.
2. Export the season's squad rows as a JSON array with DuckDB:
   `COPY (SELECT * FROM read_parquet('data/squad/2026-27.*.parquet')) TO 'rows.json' (FORMAT JSON, ARRAY true);`
3. Review recent moves and resolve conflicting player assignments in the
   candidate input. Use official club or league sources for corrections and
   retain their provenance. Review Manchester United's separate registration
   baseline before enabling the registration rules in the game.
4. Run `node refresh-rosters.mjs rows.json rosters 2026/27 YYYY-MM-DD RELEASE_URL`
   with the roster review date. Use a staging directory to preview a refresh.

The refresh requires the expected club count in each league and at least
11 entries per club. Conflicting player IDs stop publication. Passing these
checks establishes structural coverage. The source may still lag or omit
individual players.

The refresh writes a versioned snapshot and then replaces `latest.json`.
Older snapshots stay available. At save creation, store the snapshot ID along
with the game date and changes made during the simulation. On reload, resolve
the saved ID against its original file.

Source and license: the upstream release is
[OpenFootballBase](https://github.com/florentfougeres/OpenFootballBase-Data),
derived from Wikipedia (CC BY-SA 4.0) and Wikidata (CC0). Snapshots include
attribution and the available Wikipedia page revision for each row.

## Overseas scouting

The four overseas leagues use the November 19, 2026 Transfermarkt squad and
market-value snapshot compiled by [minmaxxxer](https://huggingface.co/datasets/minmaxxxer/transfermarkt-player-market-values-2026-11)
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The generator
maps the roster and valuation fields to the simulator's player format. It
uses ESPN's team directory for crest IDs and colors. The dated transfer
archive is from [Transfermarkt Datasets](https://github.com/dcaribou/transfermarkt-datasets).

Run `node refresh-european-scouting.mjs` to reproduce the committed files,
or pass a directory containing `transfermarkt.csv`, `historical-transfers.csv.gz`,
and the four ESPN `<league-code>-teams.json` listings to use local inputs.
Pass the publication date as the second argument for an updated snapshot.
The build validates league membership, roster coverage, goalkeeper coverage,
and player IDs before writing the scouting files. Update the source credit
on the Transfers page when publishing data from a new source.

### Overseas contract expiry

Run `python3 refresh-european-contracts.py INPUT_DIRECTORY` to rebuild the
contract lookup. Put the November roster CSV (`transfermarkt.csv`),
[dcaribou's players export](https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/players.csv.gz)
as `historical-players.csv.gz`, and the [Salary Sport expiry pages](https://salarysport.com/football/contracts-expiring/)
for 2026 through 2031 as `contractsYYYY.html` in that directory.

The exact-date archive is dated July 6, 2026. A date from it requires the same
Transfermarkt ID, birth date, and club, and a joining date within the archive's
coverage. Salary Sport matches use league, club, name, and age. When the
published month disagrees with the older record, the simulator displays the
published month and uses its last day for offers. Conflicting month reports
are left unresolved. Player profiles identify which source supplied the date.

## Premier League simulation refresh

The simulation workflow checks for squad, valuation, starts, minutes, and
formation updates every Tuesday after the upstream catalogue's weekly export.
Run `node refresh-simulation-values.mjs [players.csv] [fixtures.csv]` and
`node refresh-cpu-selection.mjs [cache-directory]` to reproduce the simulation
data. The cache can contain catalogue CSVs and ESPN match reports.

The workflow publishes both generated files together after validation. CPU
clubs use the refreshed squad in new seasons, with in-game moves layered on
top. Saved seasons keep their starting squads and ratings. United's selectable
squad uses its registration baseline. The transfer catalogue keeps its
separate player identifiers and update process.

### Fixed 2027/28 promotion cohort

`promotion-rosters.js` captures only the three selected Championship squads as of December 2, 2026.
Download the ESPN roster feed at
`https://site.api.espn.com/apis/site/v2/sports/soccer/eng.2/teams/{id}/roster?season=2026`
for IDs 369 (Middlesbrough), 380 (Wolves), and 371 (West Ham). Save the files as
`369.json`, `380.json`, and `371.json` in one directory. Use the July 2026
Transfermarkt player archive and the Salary Sport expiry tables listed above.
Run from the site directory.

```sh
python3 refresh-promotion-rosters.py path/to/rosters path/to/historical-players.csv.gz > promotion-rosters.js
```

The generator matches archived player records by name and birth date. Contract months
use current club, name, and age. Missing matches leave values and expiries unavailable.
The season rollover records the promotion cohort and its mutable squads in the save.

### Real goals and assists for Squad Stats

The live-start workflow runs `node refresh-player-stats.mjs` after refreshing
fixture results. The script matches ESPN's completed Premier League reports to
the published fixture date, participants, and score, checks the scoring event
count, and stores individual goals and reported assists. Own goals count toward
the score check but give no player attacking credit. A report that has yet to
arrive is retried on the next refresh. Pass an optional cache directory to reuse
downloaded scoreboard and match JSON while developing locally.

The browser reads this file on the Stats tab and uses only the fixtures recorded
as real results in the current season of the save. Simulated stats are compiled
from completed saved match reports.

### Weekly wages

`scouting/wages.js` uses Capology's 2026/27 gross fixed weekly estimates in GBP,
excluding bonuses. Its sources are the public Capology and Capology-attributed
FBref wage pages. The importer does not download either provider.

To refresh from reviewed figures, pass a JSON file with `asOf` (ISO date) and
`clubs`, keyed by the simulator's club names. Each club requires a `source`
URL and `players` pairs of `[name, grossWeeklyGbp]`.

```sh
node refresh-wages.mjs path/to/capology-snapshot.json
```

Player profiles and the Financial table show whether an amount comes from
Capology or from the game's fallback formula. Transfermarkt remains the source
for player market valuations.

### La Liga pilot

Open `la-liga-pilot.html` for the standalone season test. Run
`node refresh-la-liga.mjs` to refresh its 2026/27 dates and scores from
[open-matchday](https://github.com/oladeeayo/open-matchday). For an offline
refresh, pass a directory containing `results.csv` and `fixtures.csv`.
The importer checks the schedule against the 20 scouting squads, requires all
380 home-away pairings, and refuses to replace a snapshot if completed results
disappear. The pilot shows which date the source last reported a final.

Run `node refresh-la-liga-match-details.mjs [CACHE_DIRECTORY]` after refreshing
the calendar. It checks ESPN match reports against the published date, club
IDs, and score before recording goal credits and starting XIs in
`la-liga-match-details.json`. Goal credit excludes own goals. ESPN player IDs
remain distinct from Transfermarkt roster IDs.

`la-liga-finance.json` contains FC 27 opening budget inputs and reported
summer 2026 net balances in €m, keyed to the 20 scouting clubs. Negative
balances mean net spending. Opening budgets are game figures, and the net
balances are inputs for estimating January budgets. The same file records
reported incoming transfer fees in the 2024–26 La Liga winter windows from
the [Transfermarkt archive](https://github.com/dcaribou/transfermarkt-datasets).
A zero represents a top-flight window with no reported paid arrivals. A null
means the club played outside La Liga that season. Clubs without a top-flight
window in the archive use the average of the nine clubs promoted across those
three seasons.

### La Liga career inputs

Run `node refresh-la-liga-career.mjs` after updating the verified match
reports, finance inputs, or user-supplied Capology snapshot. It builds the
compact browser file with wages, expiries, and recent starter and formation
usage. La Liga screens display euros. Saves use the existing internal pound
representation so the negotiation and budget engines share the same units.

Almería, Granada, and Girona are the fixed 2027/28 entrants. To refresh
their rosters, collect ESPN 2026 Segunda roster JSON for club IDs 6832,
3747 and 9812 in a cache directory as `ID.json`, then run
`python3 refresh-promotion-rosters.py CACHE_DIRECTORY historical-players.csv.gz la-liga > la-liga-promotion-rosters.js`.

The supplied 2026/27 Capology screenshots provide contract dates and loan end
dates for matched Almería, Granada, and Girona players in
`la-liga-promotion-contracts.js`. Those screenshots show no wage amounts,
so profiles use the simulator’s labeled wage estimates.

Known 2026/27 real-world loans go back to their parent clubs at the
2027/28 rollover. The parent club mapping uses the [La Liga transfer register](https://www.laliga.com/en-ES/transfers/laliga-easports)
and club announcements. The simulator treats purchase options as unexercised
and lists returned players from clubs outside its roster coverage under
Other clubs in the transfer market.

The La Liga live-start workflow checks for fixture and result changes hourly.
New saves use the latest published snapshot. Existing saves keep their
starting data, with the usual exception for late confirmations of a fixture
that was moved and is still waiting to play.

## Phase 2 opening catalogue (December 2026)

New careers use the audited `p2e6-opening-v3-positional` catalogue by default. It applies the reviewed forward ratings (`p2e6-opening-v2-forwards`) and the reviewed defender, midfielder and goalkeeper ratings to the frozen `p2e6-opening-v1` baseline; saves started on v1 or v2 keep that version. Coverage: 4,070 primary players across 142 clubs, plus 11 separately reviewed external recruitment candidates. Named external match-opponent coverage (1,927 projected entries, plus two previously reviewed loan players) is separate from recruitment eligibility. Anonymous lineup fillers are match-only, not recruitable. Ratings and values are estimates; conservative coverage deliberately leaves unverified identities out of recruitment. Existing saves retain their original opening data and catalogue marker (including legacy saves with no marker); there is no migration. Primary cutoff: 26 December 2026; external review through 27 December 2026.

Maintenance: see [tools/phase2/README.md](tools/phase2/README.md). The weekly debut compiler creates review drafts only; routine fixture/legacy-feed refreshes do not automatically change these pinned opening catalogues. Future catalogue revisions must preserve existing save versions.

## January 2027 live squad changes

New default (positional-reviewed) careers project the immutable Phase 2 catalogue
through the **coherent opening fixture date**, not the wall-clock date. The
confirmed event prefix is embedded in the save and survives rollover/export;
older and already-started careers never import later announced transfers.
The audited opening keys, ability and valuation stay intact. Confirmed fees
adjust the modeled realistic January budget (unknown fees are not guessed;
custom budgets remain custom). Transfer income/spending before the start does
not appear as a simulated deal. Known contract end dates and active loan
parent/end dates are supported; an unspecified loan end uses the existing
estimated June 30 convention.

`refresh-live-squads.mjs` checks the global dated Transfermarkt archive and the
Premier League typed transfer feed every six hours, and compares current ESPN
registrations in all seven playable divisions during January/deadline week.
Automatic admissions require a unique known identity, a dated move, an
unambiguous typed transfer record, and destination registration corroboration
by name and birth date (and origin departure when modeled). The global archive
currently lacks a reliable loan/permanent field, so moves without the PL type
feed, ambiguous IDs, unknown players, contract renewals and releases lacking
complete evidence are held in the Actions review artifact rather than guessed.

The archive's own page says its updates have been paused since mid-July 2026, so
it is not expected to supply January moves. An optional second source
(API-Football, `transfer-source.mjs`, IDs in `api-football-clubs.json`) can
supply the date and type of a move that both ESPN rosters already show. It runs
only when `API_FOOTBALL_KEY` is passed to the workflow (on since 30 December
2026) and only from 1 January to 8 February 2027.
Without it, roster changes are held for review. Loan returns, conflicting types
and unclear names are always held. Test with `node verify-transfer-source.mjs`.

Portuguese and Dutch clubs (since 1 January 2027): with
`EXPANSION_WATCH: 'on'` the same job also compares all 36 squads, watch only.
Differences appear as `LIVE_SQUAD_REVIEW` lines and in `expansion-squad-review.json`;
none is added to the ledger by itself. MLS items stay in that file only. New
arrivals are judged against `data/league-expansion/january-baseline.json` (1 January).
In `live-squad-review-decisions.json`, `rejected` with a `key` and `club` ignores a
namesake at that club, and `known` silences one unchanged item.
Test with `node verify-january-watch.mjs`.

For a reviewed move, append to `live-squad-reviewed.json` an object:
`{"id":"unique-review-id","key":"existing-stable-catalogue-key","from":"Old club","to":"New club","kind":"permanent","effective":"2027-01-15","source":"https://official-confirmation.example","feeEur":null,"expiry":null}`.
Use exact canonical names; kinds: permanent, free, loan, recall, release,
contract. A loan requires `parent` (the originating owner); a recall requires
verified parent evidence. A release goes to `Free agents`; a contract change
keeps the same from/to and supplies expiry. Unknown incoming players need
reviewed senior evidence (`reviewSource`) and `newPlayer` in the primary row
format (key `live:<stable-id>`, name, position, DOB, Transfermarkt ID, aliases,
approved OVR, EUR valuation, value source, rating confidence, reserve
affiliation). The compiler refuses duplicate/denied identities and
incomplete primary squads. Never commit speculative deals or rewrite published
events. The workflow uploads held candidates as an artifact and only publishes
validated confirmed ledger changes. Use `node verify-live-squads.cjs` before
publishing. Preseason/older explicit catalogue variants remain unchanged.

### Owner review — January 1, 2027

Five verified registrations and one rejected identity are recorded in the reviewed
ledger and review decisions file. The manager inspected the sources directly; the
ESPN URLs in the ledger identify the original discrepancy, not independent proof
of the exact date or financial terms. Marc Domènech’s August 22 Mallorca loan to
Atlético Madrileño is an opening-baseline correction effective at the catalogue
cutoff, not a January transfer. Lorenzo Lucca’s December 30 loan is dated as
confirmed; the €30m purchase option is metadata only (not a completed deal or
an exercisable in-game option). Formose Mendy’s actual start date is unknown;
January 1 is the first verified observation and prevents backdating. Ogbene is a
loan return; N’Guessan joins Liverpool after his Brest loan, with the reported
September-agreed €5m fee recorded separately from January budget accounting.
Hugo López remains at FC Andorra; the specific Celta Fortuna discrepancy is
rejected. Existing careers use their saved event prefixes.

## Detailed positions and cups for Liga Portugal, Eredivisie and MLS

- `scouting/expansion-positions.js`: built by `tools/league-expansion/build-expansion-positions.cjs` from Transfermarkt Datasets `players.csv`. A role needs the released Transfermarkt ID, the same birth date and the same line in both sources. 1,216 of 1,448 outfield players have one. `build-lineup-positions.cjs` settles 123 more from a neighbouring Transfermarkt role or ESPN starting line-ups (`fetch-lineup-positions.mjs`); its line-up method matched known players, or their natural second role, 91% of the time. The other 109 count as cover in their own line. Evidence: `lineup-position-evidence.json`.
- `pinned-cup-data.js`: Taça de Portugal and KNVB Cup, built by `node refresh-pinned-cups.mjs` from ESPN. The KNVB last-16 draw is a reviewed entry in that script until ESPN lists it, and must match ESPN's confirmed winners. The Portuguese quarter-final and semi-final draw is in `domestic-cups.js`. It runs with the hourly background league refresh.


### Owner review — January 2, 2027

Seven independently verified roster discrepancies are recorded in the same
append-only reviewed ledger. Pitarch (December 29) and Satō (January 2) are
season loans; Arana is a permanent January 2 move; Arévalo returns to Stuttgart
on January 1. Hamache, Rente and Prpić are projected from January 2, their first
verified observation, not a claimed signing date. Rente's January 1 announcement
is retained as metadata: he leaves the supported recruitment market but his
identity and archived rating remain intact. Prpić's €7m optional purchase and
reported fee ranges for Hamache/Rente are metadata, not budget deductions or
credits. June contract months and parent contract years retain their reported
precision; no exact expiry day or permanent fee is fabricated. Existing careers
retain their saved event prefix. ESPN links identify the original discrepancies;
the owner separately verified the transaction details.
