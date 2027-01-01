# Save Your Season

[Play Save Your Season](https://saveyourseason.com/)

Moved from GitHub Pages? [Recover existing browser careers](https://markfmyerss.github.io/save-your-season-recovery.html). Download each backup there and import it through My Saves on the new domain.

Save Your Season is a free browser-based football career simulator. Pick any of 178 clubs across the Premier League, La Liga, Bundesliga, Serie A, Ligue 1, Liga Portugal, Eredivisie, Championship or Segunda División and take over midseason in 2026/27. Your career opens from the latest published results and standings, then you play out the rest of the season and continue for up to 14 seasons, through 2039/40.

## Phase 6G private preview
All seven divisions run together on one career date, with full detailed simulation in the managed division and compact score-only simulation elsewhere. Open World (or League → World) to browse all seven leagues and saved seasons. Opening fixtures and scores for Germany, Italy and France come from [open-matchday](https://github.com/oladeeayo/open-matchday); squads are the existing November 2026 scouting snapshot. Starting budgets in these three countries are modeled from squad value, not actual club accounts. Domestic cups and dynamic European qualification are active. England and Spain now exchange clubs based on final standings and completed promotion playoffs; Germany, Italy and France retain fixed top-flight membership because their lower tiers are not modeled. Individual opening match-stat coverage is unavailable for the new divisions.

## What you can do

- Pick your formation, starting XI, and bench. Save the lineup to use it at kick-off. The calendar prompts you if you try to simulate with unsaved changes. Advance to the next fixture and kick off manually, or choose Continuous to keep simulating until paused (configured transfer-offer pauses and season boundaries still apply). A manually started match pauses at full time. Run matches at live or fast speed and review results, league tables, and player stats. Automatic substitutions adapt to score, positional fit and fatigue, using up to five players at three different opportunities from the saved bench. Match probabilities reward the quality and positional fit of the current XI, with reduced historical weighting after the first season. CPU lineups favor ability over old appearances, and fresh substitutes help maintain performance late in matches. No fixed club reputation bonuses are used. Upcoming fixtures across tracked competitions are coordinated for at least three calendar days between simulated matches where possible. In new 2026/27 live careers, official domestic league dates are reserved before moving unresolved matches; a short real-world rest period is not itself a reason to move a fixture. Same-day cup or UEFA conflicts may still require a simulation date. Completed games retain their original dates. Career fitness defaults to Balanced; Realistic is more demanding and Off preserves match-only fatigue. Players recover automatically between matches, with workload, role, age and accumulated minutes influencing condition. CPU clubs rotate where appropriate; your saved XI never changes automatically. Fitness is visible on the team sheet, squad, player profile and live match. Only simulated fixtures in tracked competitions contribute workload; no unplayed foreign-league fixtures are invented.
- Compete in the Champions League, Europa League or Conference League if your club qualifies. European matches share your domestic calendar and team sheet, but have separate 36-club league tables, branded knockout brackets, and goal/assist leaders. Generated European qualification uses base domestic slots, titleholder priority and two seasonal European Performance Spots (EPS); other associations’ fields remain fixed where possible. Existing careers that already advanced add missing competitions at their next rollover. National cup opening draws and final scores are refreshed on a dedicated scheduled job.
- Compete in the FA Cup and Carabao Cup in English careers, or Copa del Rey in Spanish careers. The initial 2026/27 draws begin with the confirmed FA Cup third round, Carabao Cup quarter-finals and Copa del Rey round of 32. Future seasons include generated entry rounds, branded knockout brackets with linked rounds, aggregate scores, separate goals and assist leaders, live extra time at the selected match speed and penalty shootouts, two-legged Carabao and Copa semi-finals, and European qualification priority for cup winners. Lower-tier squads use ESPN roster data and estimated ratings.
- Scout and shortlist players, negotiate transfer fees and wages, extend contracts and manage incoming and outgoing loans. New careers default to realistic transfers; manual transfers remain available in Transfer settings. Your existing career retains its selected transfer system.
- Open Career history at any point to view completed seasons, current results, titles, win percentage, top players and transfers, academy graduates, and downloadable career summary graphics. The bottom three Premier League and La Liga clubs drop into their playable second tier; the top two eligible lower-tier clubs and the playoff winner go up. Your club, squad, budget, transfers and history follow you into the new division. Future fixture calendars retain league-specific schedules. Tracked real-world loanees return to their parent clubs. Starting loans are unavailable for sale or extension at the borrower and return when the 2027 summer market opens on July 1 (including loans with June 30 contractual expiries); Premier League loan owners come from the current-club transfer register, with season-end dates used where exact expiries are unavailable.

Open Squad → Other clubs or select a club in the league table to inspect its current career roster. Player profiles are available for matched market records.

The Academy tab provides four fictional scouting prospects per annual intake, with estimated current ability and future potential. Prospects develop in the academy or may be promoted to the senior squad. At the beginning of subsequent summer windows, older players may retire based on age, position, minutes and contract circumstances. Tracked CPU clubs replenish depleted positions with fictional prospects, and inactive foreign-league players develop on neutral age-based assumptions rather than invented match statistics. Future academy intakes are calibrated to keep long-term squad quality competitive. CPU recruitment now evaluates position-specific first-team quality, credible cover, succession needs and youth upside against each club’s current squad standard. Established players may move to higher-level clubs at a premium when appropriate; budgets, rivalry safeguards and transfer-volume rules still apply. Existing historical records remain intact.

### Club management

Open **Club** for the board outlook, captains, squad roles, development focuses and club inbox. Advisory is the default; Off hides optional feedback, while Active makes expectations more visible. Goals and confidence provide feedback only: no new sackings or penalties. Automatic captains and general development remain available. Optional development focuses redistribute existing review opportunities, not bonus rating growth. The inbox summarizes actual simulation events and actionable transfer, loan and contract decisions without new mandatory pauses.

### Transfer centre

Use **Transfers → Transfer offers** for the inbox, loans and purchase options, squad listings and market watch. The centre shows the current window, budget, outstanding decisions and simulated deadlines. Competing bids for a player are grouped; previous offers can be filtered by window. Completed deals have recent/top rankings and incremental loading for longer careers.

In realistic mode, clubs compete for players within their available budgets. Player decisions consider prospective minutes, historical club stature, current competitiveness, European opportunities, wages, career stage and rivalries. Clubs can decline to release important players until they have suitable cover. CPU recruitment prioritizes genuine replacement and succession needs, including retirements and expiring loans, using formation-specific ability and squad depth. Negotiations can fail; no future sale income is spendable before completion.

Incoming and outgoing loans involving your club can have negotiated wage contributions, expected roles and optional purchase prices. An option is not an obligation: an agreed permanent contract and sufficient budget are required to exercise it. Season-long loans ordinarily end on 30 June, with returns on 1 July. Active agreements and time-limited options appear in the loan dashboard. Pending and completed deals, squad changes and agreed terms are saved within your career.

### Matchday

**Until next match** pauses at a briefing with the predicted lineups, recent tracked results, last meetings, fitness and availability warnings. The 90-minute forecast estimates the outcome at kickoff strength. It excludes later changes, extra time and shootouts. **Continuous** skips the pause.

During play, each simulated shot has a conversion probability. These sum to expected goals (xG). Possession, corners and fouls are simulated estimates. Completed matches for your club show both teams’ ratings, player of the match and a tactical review. New managed league reports also keep these details in season history. Old results and games already in progress retain their original records.

Computer managers have stable playing preferences that adapt to the matchup, league record, score, dismissals and aggregate leads. They use these even when your instructions are Balanced and when playing each other. These are simulated styles, independent of real-world manager changes. Run `node verify-matchday.mjs` to check tactical responses and scoring calibration.

The Team Sheet includes optional saved tactical instructions for mentality, pressing, build-up, defensive line and attacking width. Balanced is neutral; other choices have bounded attacking/defensive trade-offs and possible opponent counters. Pause a live match to apply match-only tactics, change formation or make substitutions from the available bench. Automatic substitutions remain the default.

Squad Stats separates complete available league goals/assists from simulated league appearances, starts, minutes, per-90 contributions, clean sheets, cards, and estimated match ratings for the managed club. Player profiles list recorded performance by season.

Optional injuries and discipline run in Balanced, Realistic, or Off mode from Career settings. Unavailable players receive temporary replacements at kick-off without changing the saved lineup; suspensions carry across domestic or the relevant European competition. Card and injury incidents appear in live commentary and managed match details.

Use **My Saves** to resume a career. Saves are stored in the browser where you created them. Export a career as a JSON backup (including its shortlist), then import the file on another browser or device. Imports create a separate career and never overwrite an existing save. Large save sections and completed-season history are stored losslessly in a compact format, with integrity checks. Existing saves and older JSON backups remain supported and automatically migrate when saved. Browser storage limits still apply, especially with multiple long careers on one device.


### Player development and opening ratings

New careers use independent simulation estimates based on club context, available selection information and a bounded secondary valuation signal. A small set of independently authored scouting assessments addresses established standout players. The opening model is separate from the career attribute, progression, aging and potential systems.

Potential V2 uses age, demonstrated ability and available senior selection evidence, with tightly bounded identity variation and 61 individually calibrated real-player ceilings. Yamal, Haaland and Mbappé are the three opening generational players. Tracked season development can adjust a ceiling modestly, while unobserved minutes do not count against players. Existing saves keep developed abilities and already-reviewed ceilings; untouched opening potential estimates are corrected on read. See [Potential calibration](POTENTIAL_REVIEW.md) for the methodology and reviewed ratings.

Optional local custom ratings: choose a CSV or JSON file on the club selection screen. CSV fields are club,name,birthDate,position,overall; JSON is an array of objects with the same fields. OVR must be 1–99, date YYYY-MM-DD, and position GK/DEF/MID/FWD (common specific roles also accepted). Matched ratings take precedence, and unmatched players keep independent defaults. Import only data you have permission to use. No file is uploaded or distributed by the site. The selected ratings persist in that career's local save and backups; existing careers are unchanged.

## How the site stays up to date

GitHub Actions checks fixtures and results for all seven playable leagues on hourly or more frequent schedules. An outstanding match is checked against ESPN's league scoreboard even if its primary feed has no score. Backup finals require the exact competition, local match date, home/away club IDs, final status and both scores; unknown reserve-team IDs are not guessed. Previously confirmed results cannot disappear silently. Each refresh reports pending past fixtures, and the Premier League job reports those more than four hours after kickoff. GitHub can start scheduled jobs late. If any domestic league still has an unconfirmed fixture in the preceding seven days, a new career starts on the earliest affected matchday with an explicit freshness notice. Older unresolved fixtures use isolated simulation dates without moving the rest of the real calendar.

European starting fixtures and results are checked every three hours from ESPN; knockout rounds are simulated after the live start. Separate jobs refresh under-21 market exclusions every six hours and Premier League simulation data weekly. New careers use the latest published snapshot. Existing careers retain their starting data and historical calendar policy, with late confirmations of managed-league rescheduled fixtures handled separately. Start a new save to receive the new live-calendar rules and latest results.

See [Roster snapshots and data sources](ROSTERS.md) for source coverage, estimates, and refresh instructions, or [GitHub Actions](https://github.com/markfmyerss/save-your-season/actions) for run history.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open `http://localhost:8000` in a browser. The site uses HTML, CSS, and JavaScript and runs without a build step.

Built by [markfm18](https://x.com/markfm18).

### Phase B: Liga Portugal and Eredivisie in new careers

New careers also simulate Liga Portugal and the Eredivisie, score-only, from real 2026/27 results. World shows their tables, fixtures and past seasons. Neither league can be managed, and each keeps the same 18 clubs every season. League positions decide European places: Portugal 2 Champions League, 2 Europa League and 1 Conference League; the Netherlands 1, 2 and 1. Cup and qualifying places are approximated from the table, and open places can add clubs. Performance spots rank seven countries. These careers use save version 8, which lists their leagues. Existing careers keep seven leagues and version 7.

### Phase B4: MLS in new careers

New careers can manage all 36 Liga Portugal and Eredivisie clubs, with the Taça de Portugal and the KNVB Cup played from the real 2026/27 last 16. Budgets, most wages, values and all contract dates are estimates. The divisions below are not simulated, so a club finishing in a relegation place stays up, and squad registration limits are not enforced. Older careers keep the leagues and cups they started with.

New careers also simulate MLS, score-only: the real 2027 Sprint Season fixtures, then the 34-match, five-division format from 2027/28, with playoffs and MLS Cup. Nobody can manage an MLS club, and MLS has no part in European places. These careers use save version 9. Careers started earlier keep their seven or nine leagues. Rules MLS has not confirmed are listed in `tools/league-expansion/PHASE-B4-MLS.md`. `refresh-mls.mjs` updates `mls-data.js` in the same hourly job.

### Private Phase 6D: domestic cups and UEFA qualification

All six domestic cups share the career calendar; the managed country's cup games use the detailed match engine, other countries use deterministic score-only results (no fictional individual statistics). For Germany and Italy the 2026/27 snapshot starts at the verified quarter-final/round-of-16 draw; France starts at the round of 64. In later seasons DFB-Pokal, Coppa Italia and Coupe de France begin with respectively 64, 44 and 64 clubs. Lower entrants use the 2026/27 pools and modeled strength; if an opponent has no available roster, a stable labeled fictional cup-only roster is used in detailed matches, never imported into the player market. No lower-division league data are constructed here.

European places now derive from all five final league tables, cup winners and UEFA titleholders. A 36-team field for each competition is generated with no overlap and no same tracked association league-phase fixtures. The opening 2026/27 fields remain unchanged. Subsequent seasons award two European Performance Spots to the top two of the five modeled associations, using UEFA's seasonal coefficient: main-phase wins/draws, league-position bonuses and knockout-stage bonuses divided by participating clubs, truncated to three decimals. EPS places go to the next eligible domestic finisher after titleholders and pass down vacated domestic places. The European pages display the provisional race and final awards; incomplete legacy records retain the previous allocation. France's fourth-place qualifying path remains modeled as a Europa League slot. Other domestic slots and cup pass-down follow league and cup outcomes; automatic titleholder promotions remove their lower entitlement. Untracked associations retain the verified opening fields where capacity permits, with explicit vacancy/displacement rules. Qualifying tournaments and the domestic standings of other associations are not simulated, so EPS is a five-association main-phase approximation rather than a full UEFA access-list replication. Each entrant has a stored qualification reason and coverage metadata. Where exact sporting dead heats affect places, score-only deciding fixtures are scheduled after the season; fair-play data are unavailable and last-resort deciders are modeled. Promotion playoffs for the playable lower tiers are covered in Phase 6F. Legacy saves already advanced retain prior cups and activate missing cups next season; no invented past results. Version 4 reads versions 1–3 and prevents loss on downgrade.

New cup data are a manual snapshot dated 20 December 2026. Refresh sources and any conditional draws before release. Phase 6D is private, not the published site. Browser/mobile and end-to-end storage gates are Phase 6H.


### Private Phase 6F: promotion and relegation

Seven active leagues, 142 clubs and 2,766 regular-season fixtures. England uses the new six-team Championship playoff (fifth–eighth single-match eliminators, two-legged semifinals, Wembley-style neutral final; semifinal reseeding is a modeled assumption until the detailed draw regulation is verified). Spain uses four eligible Segunda clubs and two-legged semifinals/final; after extra time, a tied aggregate favors the better regular-season finisher. Reserve clubs cannot promote or share a division with their senior side. If a senior club drops into Segunda, its reserve is forced below the modeled world; an explicitly labeled modeled vacancy admission uses a sourced real Primera Federación club, not invented third-tier match results. If the managed reserve is displaced, retain its season/career and stop at the untracked division boundary. Ordinary second-tier-to-third-tier relegation and lower divisions in Germany, Italy and France are deferred.

Managed-division playoff games are detailed, elsewhere score-only. Both playoffs must resolve before normal season rollover, and the new career save validates prior sporting movement and new membership. Old version 5 and earlier backups remain readable; the new version 6 envelope prevents older loaders silently stripping the movement state. The new primary fixture schedule, club roster partition and archives follow the destination division. Advanced imports with missing sporting history defer movements rather than fabricate scores. Dynamic European qualification continues independently.

The phase is private. Actual Chrome/mobile, long-term browser storage, and a fresh-source release audit remain required in 6H.


### Private Phase 6G: world browsing

World uses the selected league and saved season, not the managed club's current division, to display standings and fixtures. Switch among seven leagues, filter completed or upcoming matches by club, page through all results, and open available detailed reports, playoff brackets or current squads. A club's league history shows recorded season membership, points and rank, with links back to that league/season. Historical club links always inspect the current roster; historic squad snapshots and background individual match statistics are not fabricated. Actual promotion/relegation movement is displayed where saved. Untracked historic leagues are explicitly unavailable. The save format is unchanged (v6/world v5); no new persisted history or simulation state. World browsing pauses simulation.

Phase 6G remains private. Native desktop/mobile browser and storage acceptance are deferred to 6H.

### Phase 6H-1 private persistence candidate

Career saves and their shortlists now commit through IndexedDB rather than
large localStorage values. The same-origin legacy namespace is the migration
source; opening a valid legacy career copies it transactionally before removing
the unchanged old keys. Imports always create a distinct career. Exported
backups retain the portable version-1 wrapper. Save envelope v7 independently
encodes each completed managed season and background league-season; v1–v6
remain readable. A stale tab cannot overwrite or resurrect a committed career.
A rejected write halts advancement and keeps the last committed snapshot.
Rollover reload waits for the next-season commit; a failed rollover can retry
the exact prepared snapshot or export it. Browser storage can still be cleared
or evicted, so export regular backups. This is an isolated trial
(`phase6h1-trial:`), not a release.

### Phase 6H-2 summer transition integration

After the entire tracked football world has completed its season and playoffs, the next season opens automatically in July with the shared summer market still open until the managed club's own deadline (1 September in most leagues). Computer clubs only sign players while their own league's window is open; MLS dates are not published yet, so MLS clubs are not checked. League fixtures begin in August; domestic and European matches retain their scheduled competition dates. The summer advance control uses the same shared time and fixture engine as normal play and waits for storage commits, stopping at a managed match or a paused offer. If too few senior players remain after contracts expire, sign or promote players before kickoff. Promotion/relegation is resolved from actual tracked results, and a failed transition retains the last committed season for retry or recovery.

## Phase 2 opening catalogue (December 2026)

New careers use the audited `p2e6-opening-v3-positional` catalogue by default. It applies the reviewed forward ratings (`p2e6-opening-v2-forwards`) and the reviewed defender, midfielder and goalkeeper ratings to the frozen `p2e6-opening-v1` baseline; saves started on v1 or v2 keep that version. Coverage: 4,070 primary players across 142 clubs, plus 11 separately reviewed external recruitment candidates. Named external match-opponent coverage (1,927 projected entries, plus two previously reviewed loan players) is separate from recruitment eligibility. Anonymous lineup fillers are match-only, not recruitable. Ratings and values are estimates; conservative coverage deliberately leaves unverified identities out of recruitment. Existing saves retain their original opening data and catalogue marker (including legacy saves with no marker); there is no migration. Primary cutoff: 26 December 2026; external review through 27 December 2026.

Maintenance: see [tools/phase2/README.md](tools/phase2/README.md). The weekly debut compiler creates review drafts only; routine fixture/legacy-feed refreshes do not automatically change these pinned opening catalogues. Future catalogue revisions must preserve existing save versions.

## Phase 3 release

- **Simulation targets:** one-off calendar destinations retain the durable shared clock and configured transfer-offer pauses. A selected date is reached before kickoff. Deadline day is available for the next reachable deadline in the current season; next-summer runs stop at rollover.
- **Saved setups:** save up to eight named lineups and applied tactical instructions per career. Applying a setup is a single career commit; unavailable roster IDs are reconciled using the existing lineup rules. Setups persist in career exports and after season rollover; old saves start with none.
- **Compare players:** search the squad, recruitment catalogue or shortlist; compare current career OVR, estimated potential, role, age, value, wages and contract. Comparisons are session-only.
- **Squad planner:** explore formations, starter and unassigned reserve depth, positional fit, contract horizon, age and academy cover. Preview shortlisted players without signing or spending; the plan is advisory and does not affect the active XI.

### Verification
Run `node verify-simulation-targets.mjs` and `node verify-phase3-acceptance.cjs` for runtime checks using stubbed DOM and storage. Browser validation is separate.

## Phase 4 release candidate

- **Records and awards:** club records, observed unbeaten streaks, trophy cabinet and season rank/points-per-game chart use available saved league scores and competition winners. Individual tallies use recorded simulated league matches. Club and league awards use actual stored match grades; the managed division now stores CPU ratings prospectively. Legacy seasons with insufficient league-wide coverage explicitly withhold league-wide awards. Young awards require a known birth date. Other divisions remain score-only.
- **Football news:** per-season, filterable stories from recorded notable scorelines, league standings, completed transfers, cup winners, movement and club inbox/milestones. No generated rumors or retroactively fabricated statistics.

Run `node verify-phase34.cjs`, `node verify-phase34-season.cjs` and `node verify-phase4-acceptance.cjs` for Phase 4.
