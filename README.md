# Save Your Season

[Play Save Your Season](https://markfmyerss.github.io/save-your-season/)

Save Your Season is a free browser-based football career simulator. Pick any of the 20 Premier League or 20 La Liga clubs and take over midseason in 2026/27. Your career opens from the latest published results and standings, then you play out the rest of the season and, if your club stays up, up to 14 seasons, through 2039/40.

## What you can do

- Pick your formation, starting XI, and bench. Save the lineup to use it at kick-off. The calendar prompts you if you try to simulate with unsaved changes. Advance to the next fixture and kick off manually, or choose Continuous to keep simulating until paused (configured transfer-offer pauses and season boundaries still apply). A manually started match pauses at full time. Run matches at live or fast speed and review results, league tables, and player stats. Automatic substitutions adapt to score, positional fit and fatigue, using up to five players at three different opportunities from the saved bench. Match probabilities reward the quality and positional fit of the current XI, with reduced historical weighting after the first season. CPU lineups favor ability over old appearances, and fresh substitutes help maintain performance late in matches. No fixed club reputation bonuses are used. Upcoming fixtures across tracked competitions are coordinated for at least three calendar days between matches where possible, with UEFA and cup dates prioritized; completed games retain their original dates. Career fitness defaults to Balanced; Realistic is more demanding and Off preserves match-only fatigue. Players recover automatically between matches, with workload, role, age and accumulated minutes influencing condition. CPU clubs rotate where appropriate; your saved XI never changes automatically. Fitness is visible on the team sheet, squad, player profile and live match. Only simulated fixtures in tracked competitions contribute workload; no unplayed foreign-league fixtures are invented.
- Compete in the Champions League, Europa League or Conference League if your club qualifies. European matches share your domestic calendar and team sheet, but have separate 36-club league tables, branded knockout brackets, and goal/assist leaders. Generated European qualification keeps the 2026/27 domestic association slots, with domestic title holders prioritized; other associations’ fields remain fixed. Existing careers that already advanced add missing competitions at their next rollover. National cup opening draws and final scores are refreshed on a dedicated scheduled job.
- Compete in the FA Cup and Carabao Cup in English careers, or Copa del Rey in Spanish careers. The initial 2026/27 draws begin with the confirmed FA Cup third round, Carabao Cup quarter-finals and Copa del Rey round of 32. Future seasons include generated entry rounds, branded knockout brackets with linked rounds, aggregate scores, separate goals and assist leaders, live extra time at the selected match speed and penalty shootouts, two-legged Carabao and Copa semi-finals, and European qualification priority for cup winners. Lower-tier squads use ESPN roster data and estimated ratings.
- Scout and shortlist players, negotiate transfer fees and wages, extend contracts and manage incoming and outgoing loans. New careers default to realistic transfers; manual transfers remain available in Transfer settings. Your existing career retains its selected transfer system.
- Open Career history at any point to view completed seasons, current results, titles, win percentage, top players and transfers, academy graduates, and downloadable career summary graphics. At the first La Liga rollover, Almería, Granada, and Girona enter the league. The three clubs relegated in each season return two seasons later (the existing alternating promotion/relegation model); future fixture calendars retain their normal weekdays and months. Tracked real-world loanees return to their parent clubs. Starting loans are unavailable for sale or extension at the borrower and return when the 2027 summer market opens on July 1 (including loans with June 30 contractual expiries); Premier League loan owners come from the current-club transfer register, with season-end dates used where exact expiries are unavailable.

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

Optional local custom ratings: choose a CSV or JSON file on the club selection screen. CSV fields are club,name,birthDate,position,overall; JSON is an array of objects with the same fields. OVR must be 1–99, date YYYY-MM-DD, and position GK/DEF/MID/FWD (common specific roles also accepted). Matched ratings take precedence, and unmatched players keep independent defaults. Import only data you have permission to use. No file is uploaded or distributed by the site. The selected ratings persist in that career's local save and backups; existing careers are unchanged.

## How the site stays up to date

GitHub Actions checks Premier League and La Liga fixtures and results on hourly schedules. If the Premier League feed has a score but still marks the match unfinished, the importer checks ESPN for a matching final. The run summary shows the latest final and flags scored fixtures that remain unconfirmed four hours after kickoff. GitHub can start scheduled jobs late.

European starting fixtures and results are checked every three hours from ESPN; knockout rounds are simulated after the live start. Separate jobs refresh under-21 market exclusions every six hours and Premier League simulation data weekly. New careers use the latest published snapshot. Existing careers retain their starting data, with late confirmations of rescheduled fixtures handled separately.

See [Roster snapshots and data sources](ROSTERS.md) for source coverage, estimates, and refresh instructions, or [GitHub Actions](https://github.com/markfmyerss/save-your-season/actions) for run history.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open `http://localhost:8000` in a browser. The site uses HTML, CSS, and JavaScript and runs without a build step.

Built by [markfm18](https://x.com/markfm18).
