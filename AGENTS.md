# AGENTS.md — Save Your Season

**Read this first (updated 1 January 2027).** The newest `START HERE` in [HANDOFF.md](HANDOFF.md) is the current status and next step. Where the older text below disagrees with it, HANDOFF.md wins. Current facts:

- New careers: 178 playable clubs in nine leagues, including Liga Portugal and Eredivisie. MLS runs in the background only. Save version 10, world version 8.
- Older careers keep the seven, nine or ten leagues they started with. Never lower a save version or weaken a test to make it pass.
- **Publishing to `main` needs the owner's explicit approval for that release.** Earlier approvals do not carry over.
- Work on `codex/league-expansion`. Fetch before pushing, never force-push, check for conflict markers, and update HANDOFF.md at each checkpoint. Another assistant may push to the same branch.
- Use official sources for league rules. Label anything unconfirmed as an assumption.
- Keep replies to the owner short and plain. He is usually on his phone.
- Tests: `tools/league-expansion/run-checks.sh quick|long|browser|all`.

Handoff for any coding assistant working in this repository. Last reconciled against public `main` at `d8ca62f` (30 December 2026, before this file was added). This is a maintainer guide, not a marketing page or a frozen specification. Read the current implementation and tests before changing behavior. If a documented decision conflicts with newer code, investigate the history and ask rather than guessing.

## 1. Product and owner expectations

[Save Your Season](https://saveyourseason.com/) is a free, browser-only football career simulator for football fans who want to take over a real club midseason, change its fortunes through team selection, tactics and recruitment, and see what happens over many seasons. The opening is 2026/27; the final season is 2039/40 (14 seasons inclusive). There are currently 178 playable clubs in nine divisions: Liga Portugal (18) and Eredivisie (18), added 1 January 2027, plus the original 142 in seven: Premier League (20), La Liga (20), Bundesliga (18), Serie A (20), Ligue 1 (18), Championship (24) and Segunda División (22). Real starting results and squads matter, but once a career begins it belongs to the player, not to a live external feed.

The feel is a compact, football-first management/broadcast dashboard: attractive enough to share screenshots, quick enough to simulate several seasons, credible enough that football knowledge helps. It is not a full accounting simulator, a recreation of a commercial game, or a requirement to manage every aspect of a club. Provide meaningful optional controls rather than making casual play tedious. Prioritize realistic trends, believable team sheets and transfers, transparent uncertainty, and a durable calendar over feature count. Never imply that estimated ratings, costs, forecasts, or fictional future results are official data.

**Working with the maintainer:** the established process is to investigate, agree on a plan, develop and test in a scoped checkpoint/preview, then publish when explicitly asked. "Publish" means deploy the approved work, not unrelated staged features. Carry forward decisions the owner already made. Don't silently reverse them for convenience. Small clearly requested fixes need not become a major redesign.

## 2. Architecture, development and publication

Plain HTML/CSS and classic browser JavaScript served statically by GitHub Pages from this repository (`markfmyerss/save-your-season`); custom domain `saveyourseason.com`. No package.json, bundler, application server or database service. Browser IndexedDB is the durable local save store. Keep scripts usable on the actual hosted origin, including paths and cache-busting query strings.

### File map

| Area | Main files |
| --- | --- |
| Club selection / settings before kickoff / My Saves | `index.html`, `club-selection.js`, `club-selection.css`, `career-settings.css`, `public-rating-input.js` |
| Career screen / initialization | `career.html`, `career-bootstrap.js`, `season-save.js`, `career-clubs.js`, `career-league.js` |
| Shared clock, live-start policy, results, reports | `calendar.js`, `live-start.js`, `fixture-scheduler.js`, `match-clock.js`, `season-archive.js`, `career-review.js` |
| Match / lineup / tactics | `team-sheet.js`, `match-model.js`, `matchday-model.js`, `matchday-ui.js`, `career-tactics.js`, `match-management.js`, `career-fitness.js`, `career-availability.js` |
| World and competitions | `league-world.js`, `world-season.js`, `world-league-ledger.js`, `world-browser.js`, `promotion-world.js`, `promotion-playoffs.js`, `domestic-cups.js`, `champions-league.js` (all UEFA competitions), `european-qualification.js`, `european-performance.js`, `continental-rules.js`, `la-liga-rules.js`, `knockout-bracket.js` |
| Recruitment and transfer economy | `transfer-market.js`, `transfer-offers.js`, `transfer-deals.js`, `transfer-centre.js`, `negotiations.js`, `negotiation-model.js`, `competitive-bids.js`, `recruitment-strategy.js`, `replacement-planning.js`, `player-preferences.js`, `career-loans.js`, `real-loans.js`, `outgoing.js`, `budgets.js`, `budget-history.js`, `dynamic-valuations.js`, `contract-extension.js`, `contract-lifecycle.js`, `cpu-contracts.js` |
| Ratings / players / academy | `p2-opening-data.js`, `p2-external-data.js`, `p2-opening-catalogue.js`, `independent-opening-ratings.js`, `player-development.js`, `career-profile-skills.js`, `career-generations.js`, `generation-model.js`, `club-squads.js`, `squad-stats.js` |
| Club management / planning / records | `board-model.js`, `club-board.js`, `club-leadership.js`, `leadership-model.js`, `development-plans.js`, `club-news.js`, `club-management.js`, `career-planning.js`, `career-records.js` |
| Persistence | `career-storage.js`, `career-archive-codec.js`, `career-skill-save.js`, `career-clubs.js`, `season-save.js`; both entry pages participate |
| Presentation | `touchline.css`, `touchline-ui.js`, `site-backdrop.css`, `club-branding.js`, `la-liga-branding.js`, `scouting/home-kit-themes.js`, `transfer-centre.css`, `club-management.css`, `career-expansion.css`, `career-profile-skills.css`; some base markup/styles are inline in career.html |

The runtime shares globals and depends on script order: `career.html` defines `careerRuntimeScripts`; `career-bootstrap.js` opens the saved record first, then loads those scripts serially before initializing. Do not reorder blindly or introduce asynchronous initialization races. When adding a necessary script, check both HTML entry points and test harnesses. Bump the relevant script/CSS cache suffix when releasing changed assets. Generated data are generally committed JS constants/JSON, not server requests from the player's browser.

### Live inputs and scheduled jobs

Start with [ROSTERS.md](ROSTERS.md) for source provenance, licenses, refresh commands and identity requirements. [README.md](README.md) describes user-visible features, and [POTENTIAL_REVIEW.md](POTENTIAL_REVIEW.md) records the complete reviewed potential methodology and 61 ratings. Prefer citing these rather than duplicating their lists; see the outdated-doc notes below.

- Real fixtures/scores: `league-data.js`, `la-liga-data.js`, `continental-league-data.js`, `second-tier-data.js`; PL catalogue/open-matchday and ESPN. `fixture-refresh.mjs` and the refreshers require exact competition, date, home/away IDs, final status and both scores before accepting ESPN backup finals. Never let confirmed results vanish because of an upstream outage. Real goal/assist credits from verified ESPN reports are in `player-stats-data.json` and `la-liga-match-details.json`; own goals don't earn individual credit.
- UEFA snapshots: `champions-data.js`, `europa-data.js`, `conference-data.js`. Cups: `domestic-cup-data.js` and `continental-cup-data.js`. The latter has manually reviewed continental cup opening data, not necessarily the same automated coverage as the first three cups.
- Player inputs: legacy PL roster/selection/valuation data (`league-rosters.js`, `simulation-values.js`, `cpu-selection-data.js`, `market-values.js`); overseas scouting modules, wages/contracts under `scouting/`, lower-tier ESPN rosters, and the frozen P2 catalogue (below). Real player identities, birth dates, clubs, observed minutes, market-value reports, documented contracts and actual transfer/fixture results are evidence, not identical to inferred OVRs. Wages from Capology are published estimates and fallback wages/expiry dates must be labeled estimates. Do not confuse provider IDs, invent exact dates, or imply full coverage.
- `refresh-health.mjs` reports coverage; `verify-live-data.mjs` compares published Pages data. Source refreshes are separate from the game simulation. Preserve provenance, validation, and existing production records.

All schedules are GitHub Actions UTC cron expressions under `.github/workflows/`; manual dispatch is supported. GitHub starts each one only about three times a day, whatever the cron says (measured 1 January 2027). So every scheduled refresh except the weekly simulation job also updates all league results, through `.github/actions/refresh-results` (`refresh-results.mjs`, `publish-results.sh`). Add a new league's results there, not in a separate job. Test: `node verify-refresh-results.mjs`.

| Workflow file | Cron | Main outputs |
| --- | --- | --- |
| `refresh-league-start.yml` | `13,43 * * * *` | PL dates/results + player goals/assists |
| `refresh-la-liga.yml` | `31,57 * * * *` | Spanish league snapshot, match details, career inputs |
| `refresh-continental-leagues.yml` | `17 * * * *` | Bundesliga, Serie A, Ligue 1 snapshots |
| `refresh-second-tier-start.yml` | `23 * * * *` | Championship and Segunda snapshots |
| `refresh-background-leagues.yml` | `49 * * * *` | Liga Portugal, Eredivisie, MLS, Taça de Portugal and KNVB Cup |
| `refresh-champions-league.yml` | `47 */3 * * *` | UCL data |
| `refresh-european-competitions.yml` | `53 */3 * * *` | UEL/UECL data |
| `refresh-domestic-cups.yml` | `21 2,8,14,20 * * *` | FA Cup, Carabao Cup, Copa del Rey |
| `refresh-market-u21.yml` | `23 */6 * * *` | PL under-21 eligibility exclusions |
| `refresh-simulation-data.yml` | `37 12 * * 2`, retry `37 12 * * 0,1,3-6` | Weekly PL squad values, lineups, starting loans and league/player-stat inputs. The daily retry does nothing unless the previous run failed |
| `refresh-live-squads.yml` | `11 */6 * * *` | Validated confirmed January transfer ledger; held-candidate review artifact |

See `tools/phase2/README.md` for the offline weekly-debut compiler. It creates drafts, does not deploy a catalogue, and its own documentation explicitly says there is no automatic scheduled intake configured. A weekly *legacy* PL simulation-data refresh is not an automatic revision of P2 ratings.

### Run, test and ship

```sh
git status --short --branch
git fetch origin
git pull --ff-only origin main
python3 -m http.server 8000
# Open http://localhost:8000/ (not file://)
```

Before pulling, report any dirty work or unpushed commits and obtain direction. Use a separate fresh checkout if needed, not reset/clean/force push. Scheduled Actions and other assistants can commit to main while you work. Fetch again before publishing and preserve their changes.

**Unpublished league expansion:** the owner requires the shared branch `codex/league-expansion`, not main. For that work follow the session-start fetch/ff-only pull, staged secret scan, incremental commit/push and handoff rules in [HANDOFF.md](HANDOFF.md). Never force-push or merge to main without explicit approval.

Tests are standalone Node scripts (modern Node supporting fetch, node:vm, etc.), not npm tests. Choose the relevant verification suite and run affected regression tests, e.g.:

```sh
node verify-match-model.mjs
node verify-matchday.mjs
node verify-match-clock.mjs
node verify-fixture-scheduler.mjs
node verify-live-sync.mjs
node verify-career-fitness.mjs
node verify-transfer-replacement.mjs
node verify-recruitment-strategy.mjs
node verify-generation-model.mjs
node verify-player-development.mjs
node verify-archive-codec.mjs
node verify-live-squads.cjs
node verify-simulation-targets.mjs
node verify-phase3-acceptance.cjs
node verify-phase34.cjs
node verify-phase34-season.cjs
node verify-phase4-acceptance.cjs
python3 tools/phase2/test-weekly-debut.py
```

These are targeted tests, many using Node VM and mock DOM/storage. They do not replace real browser tests. Verify desktop and narrow mobile, fresh and imported/old saves, reload during a match, completed transfer/loan, a window boundary, summer rollover (including league movement), and long-career history/export. Exercise actual IndexedDB behavior, storage failure and multiple tabs for persistence changes. For numerical adjustments compare seeded distributions, not isolated dramatic matches; investigate deviations before tuning again. Never modify tests merely to make a bad behavioral change pass.

For an approved release stage only relevant files, inspect the diff, commit and push main normally (no force). Verify the commit and Pages deployment on the custom domain, including actual served asset versions and a new career from the public site. Don't claim a native-browser test or successful deploy if you only ran VM tests or verified a Git commit. The Pages recovery URL in README is for exporting old-origin saves, not an alternative production homepage.

## 3. Simulation design and calibration

### The clock, matches and competitions

Keep one shared career date. `live-start.js` takes the earliest unresolved fixture in the last seven days across all seven leagues, so a live start cannot skip an unconfirmed result; the UI explains freshness. Older overdue fixtures get isolated simulation dates. `fixture-scheduler.js` normally seeks at least three calendar days between simulated fixtures, but protect official domestic league dates at new live starts (including legitimate short rest); move only unresolved conflicts as necessary. Completed/started matches cannot be rescheduled. Late confirmations apply only to eligible still-unplayed rescheduled live-start fixtures; never re-seed an advanced career. This was a specific owner-requested permanent fix after actual Manchester United dates diverged from the real calendar.

`match-model.js`: role-specific attack, defence, scorer and assist weights. Position-fit factors are 1 / .96 / .80. Quality elasticity is 1.8 (`goalModelVersion=2`); historical residual weighting is attenuated by games played and retained starters, maximum .65 initially and .40 for follow-on rating-table seasons in `calendar.js`. Historical goals per team-game seed the goal-mean anchor (fallback 1.4). Home/away multipliers 1.12/.88, bounded goals .15–4.2. These are tuned design parameters around measured opening goals, not published football constants. Do not add fixed club reputation advantages to match results: on-field quality, available players, positional fit and tactical trade-offs should matter. Club stature can influence **transfer decisions** but not give a club free goals.

`matchday-model.js` generates shots with conversion probabilities (sum = xG), possession/corners/fouls, estimated player grades, tactical analyses, stable adaptive CPU manager styles and 90-minute kickoff forecasts. These are simulated metrics and style preferences, not real manager analytics. Forecast excludes future substitutions, extra time and penalties. `career-tactics.js`/ `match-management.js`: optional mentality, pressing, build-up, defensive line and width; Balanced neutral; tactical effects bounded and counterable, saved vs match-only changes distinct. Automatic subs can use up to five players at three opportunities from the saved bench. The selected XI remains the owner's choice even when an unavailable player needs a kickoff substitute. Do not overwrite unsaved drafts or saved orders. Manual matches stop at full time, Until next match pauses for a briefing, Continuous runs until a configured pause or season boundary; live/fast speed must not change the sporting rules. Phase 3 date/deadline targets use the same clock.

The managed league has detailed match records; other six divisions run deterministic, seeded, score-only Poisson results in `world-season.js`. Background regular-league equal-strength home/away bases were fitted to two completed seasons plus opening 2026/27 results, accounting for strength spread (e.g. PL 1.45174/1.22868, Bundesliga 1.62069/1.33198); strength ratio exponent 2.7, ratio bounded .5–2, goal means .25–3.4. These are fitted model parameters, not observed goals themselves. Cups/deciders without league ID retain 1.47/1.16 bases. Don't synthesize detailed past/player statistics in score-only leagues, fabricate match events for real results, or couple background RNG to detailed play. Preserve completed reports including the actual historic player snapshots. If coverage is insufficient, withhold or label a statistic.

Domestic cups and all three UEFA competitions are active; see README for formats. England and Spain have actual sporting promotion/relegation between the modeled two tiers; lower tiers elsewhere and ordinary third-tier relegation are not included. Reserve restrictions and the labeled exceptional vacancy-admission boundary are important: don't invent a third-tier season. Cup-only fictional fallback squads are match-only. UEFA 36-club fields derive from modeled league outcomes, cups and titleholders. User explicitly requested realistic European Performance Spots rather than hard-coded five PL Champions League places. `european-performance.js` calculates two EPS each season using main-phase results, bonuses/participant and coefficient truncated to three decimals; `european-qualification.js` resolves allocations/displacements. Five-association approximation, not a complete UEFA qualifying tournament; see README Phase 6D qualifications. Preserve verified opening fields and titleholder rules.

### Recruitment, contracts and budget

Realistic transfers default on; manual remains a supported alternative. The engine weighs player role, likely minutes, wages, age, competitiveness, European opportunities, reputation and rivalry. Seller constraints include genuine cover and succession needs, not just willingness to take a fee. CPU recruitment uses formation-specific strength/depth/potential, realistic budgets, rivalry protection and volume rules; don't make it buy unnecessary players or sell a key player without cover. See `recruitment-strategy.js`, `replacement-planning.js` and `competitive-bids.js`. Pending bids, granted replacement funds and purchases must use real outstanding budgets; no imaginary future sale money. Example tuned rules in `negotiation-model.js`: £75m star threshold, regular share >= .65, limited minutes below .25, major rivalry offer multiplier .2 vs regional .6; normal starting minimum ratio .98 adjusted for age/value/contract/minutes and rivalry. These are authored gameplay heuristics, not measured probabilities. Maintain stable identity across offers, moves, loans, skill development and duplicate/alias handling.

Loans can negotiate wage split, expected role and optional future purchase; options are not obligations and require contract/budget. Standard June 30 expiry, July 1 return at summer open. Tracked genuine opening loans cannot be sold or extended by the borrower. Use sourced parent mapping, not assumptions; keep active options and completed deals in save. In-game deals move the player, record money and roster changes once; check identity, no duplicate events. Transfer-centre Completed Deals should stay collapsed until the owner completes a signing (not open automatically at window opening). User requested this specific behavior. Keep prior offer browsing and incremental loading for long careers.

Budgets are playable estimates, **not actual club cash or accounts**. `budget-history.js` uses historical 2024–26 PL January gross arrival fees, reported 2026 summer net transfer balance (sales minus spending), and FC 27 published opening budget inputs in EUR as a game-budget proxy, not as player ratings. `la-liga-finance.json` covers comparable Spanish inputs; overseas/boundary budgets are modeled from club/squad value. `budgets.js` blends .7 historical January average + .06 FC summer budget (floor and rounding), then .7 of this historical January estimate / .3 of a squad-value model. Model annual allocation = 12% of squad value, 75% summer / 25% January; trial January position modifier 1.25 or .75; follow-on summer factor 1.15 to .85 by finish. Summer blends .75 FC baseline / .25 modeled; January adds .1 of net summer balance, bounded .5–1.25x base. Floors/rounding are division-dependent (top-flight minimum £5m, second-tier £0.5m before rounding). These mixes, floors and finish modifiers are tuning choices, whereas historical fees and balances are source inputs. Internal money uses GBP (fees in pounds, budget ledger in millions); Spanish/continental UI presents euros where configured. Check unit conversions; leave unknown fees unknown rather than guessing. Custom budgets are the user's choice. Only confirmed completed fee events adjust realistic new-start January room, never custom budgets or existing careers. Preserve live summer wallet across rollover and complete pending sales before crediting their proceeds.

### Opening ratings, potential, development and academy

There are **three different concepts**: opening overall (current ability), attainable POT, and career-local evolved attributes/current OVR. A market valuation is not a rating and youth potential must not automatically inflate today's OVR. Initial independent estimation in `independent-opening-ratings.js` uses club context (elite 82, strong 79, other top-five 74, other 71), bounded observed selection share, age/experience and bounded valuation/legacy prior. Missing evidence is neutral where appropriate. Current default is the versioned reviewed P2 catalogue, not a fresh independent estimation of every player on every load. Its ratings are editorial/scouting judgments with data as evidence, not a public game's OVR scale downloaded wholesale. Keep confidence/source distinctions and leave unknown abilities unknown rather than admit unsupported players.

The owner personally reviewed opening forwards, then DEF/MID/GK ratings. Examples in `p2-opening-catalogue.js`: Jude Bellingham 91, David Raya 89, Gianluigi Donnarumma 88, James Trafford 81, Diogo Dalot 79. Do not rerate entire distributions by feel to fix one anomalous player. Work through positions and compare peer tiers; user wants control of the final editorial changes. Full mapping is the source of truth; examples here aren't a replacement for it.

Potential V2 is a continuous age/OVR-based ceiling with small evidence and identity variation rather than a large random draw. Only opening real-player generational cases: Yamal 94, Haaland 93, Mbappé 93; Bellingham/Pedri 92, Nuno Mendes 91. The owner rejected Pedri 93 to maintain that strict opening distinction. Read `POTENTIAL_REVIEW.md` for all 61 approved values and exact migration/adjustment rules. Don't confuse reviewed OVR with POT. Future career breakthroughs can legitimately be rare; ceiling isn't promised growth.

`player-development.js` estimates role-weighted attributes (12 outfield, six keeper) then evolves them with age curves, position, tracked minutes/coverage, potential, development focus and calibrated progression. Attribute estimates and curve coefficients are model choices, not measured individual skill scores. Compress score above OVR 80 internally (80 + .6 times the excess) and use the matching display mapping. Ensure market/profile/simulation all agree on career-local ability and potential. Untracked foreign minutes are unknown, not zero; neutral aging is intentional. Never reset developed players to opening ratings when transferring or moving across divisions. Club development focus redistributes existing opportunities, not added points.

`generation-model.js` / `career-generations.js`: four fictional academy prospects annually, seeded identity and local-region weighting, age 16–18; rare exceptional tail (probability .018 + .033 × academy quality). Position-based retirement age bands FWD 33–38, MID 34–39, DEF 35–40, GK 37–43, with probability depending on age, ability, minutes and expiring contracts. CPU depth deficits trigger youth replenishment. These are tuned assumptions for credible long-term squad quality/elite renewal, not observed player predictions. Distinguish fictional academy players from sourced real ones; keep position/age/roster coverage sustainable through 2039/40. Never add academy bonus OVR or invent appearances to fill a missing evidence gap.

### Fitness, availability and optional club management

`career-fitness.js`: Balanced default, Realistic harder, Off match-only fatigue. Compact per-player recent days/minutes plus acute/chronic fatigue recover lazily by date. Balanced recovery 7.4/day, chronic 1.1/day, 90-minute workload 23.5 and chronic load 4 (caps 40/14); Realistic 7/1, 25.5/5 (caps 62/18). GK workload .44x, high-demand roles 1.1x, older age bounded increase. Fitness lower bound 20, piecewise ability factor .70 at 20, .98 at 85, 1 at >=95. These are tuned game numbers, not actual medical metrics. Apply workload only to actually simulated tracked fixtures and minutes; recover in idle days/summer; CPU rotates as needed, never auto-change saved managed XI.

`career-availability.js`: independent optional injuries/discipline (Balanced default, Realistic, Off). Availability changes temporary match selection, not saved team sheet. Balanced per-side/minute base hazards injury .0015, yellow .017, straight red .00028; second-yellow weight .20. Realistic new detailed league games use league-specific calibrated discipline profiles (e.g. PL yellow .0225, red .00043, second-yellow .25; Segunda .0295/.00061/.27); injury .0033 base. Model coefficients are tuned against observed league discipline rates with cautious assumptions about definitions. Owner reported implausible bookings (three reds for one club); avoid over-booking and validate distribution, don't hard-cap genuinely rare events or change completed/in-progress games. Separate domestic and relevant European bans.

Board feedback defaults Advisory; Active highlights objectives, Off hides optional tracking. No new sackings, forced penalties or mandatory news pauses. Captains/roles and development are optional; club inbox reports actual events. Phase 4 news likewise uses real saved event evidence rather than inventing rumors.

## 4. Visual and UX rules

Use the existing Touchline design, not the old navy/red base styles that still appear earlier in HTML/CSS. `touchline.css` final green tokens: background #0e1713, panel #172822, line #355348, text #f0f5ee, muted #b2cbbd, lime accent #bce96d (ink #142513), chrome #111e19, raised #1c3028, control #233a31, focus #d6f39b, success #a6e3af, warning #f3d38c, danger #ffb2a0. Matte stadium green with restrained pitch markings and club color accents. Body IBM Plex Sans (400/500/600/700); display IBM Plex Sans Condensed (600/700), system fallbacks. Use tabular numerals on scores, tables and money. Rounded restrained cards: .65rem panel radius, .55rem cards, .35rem buttons, .3rem nav; consistent small gaps, readable hierarchy, avoid oversized controls and gratuitous panels. Existing site maximum width 76rem on chooser with responsive padding clamp(1rem,4vw,2.5rem); .75rem card gaps, .8rem card padding. Follow existing layout instead of introducing a new framework or a competing theme.

Club selection and transfer/player cards have club-specific home-kit-inspired CSS patterns, readable crest/name/rating, backed by `club-branding.js`, `la-liga-branding.js`, `scouting/home-kit-themes.js`. Chooser uses `--card-kit-base`, `--card-kit-ink`, `--card-kit-trim`, `--card-kit-pattern`; preserve recognizability and contrast, fallback tile when crest missing. Don't flatten all cards to generic colors or copy a proprietary interface. Preserve league/cup branding, correct team names and crest fallbacks.

Mobile is first-class: keep calendar and live match above the fold as far as practical, compact sim controls, a single main nav row with More overflow (`#career-nav-more`, `#career-nav-overflow`), move settings/fitness out of the main dashboard clutter. No obligatory horizontal scroll for league tables. Use `.standings-table-block` container query at max-width 680px in `touchline.css`: combine GF/GA, compact crest, short labels with full accessible names, keep all key figures (P/W/D/L, goals, GD, Pts) visible. The owner specifically asked that Bournemouth fit without clipping and standings/season screenshots be shareable; check at phone width in both managed and World tables. Other inherently wide views (detailed statistics/brackets) can have contained scroll. Settings card outline should align with existing surface, no odd floating boxes. Respect focus, keyboard navigation, native controls and reduced motion.

Use concise football language (squad, XI, clean sheet, transfer window, loan, matchday, fixture, table), British spelling where the UI already uses it, informative status/error messages, and explicit estimates/coverage labels. Avoid filler badges, generic AI copy, overpromising realism or redundant headings. Keep fixture/date/time and source labels near the relevant facts.

## 5. Confirmed owner choices and guardrails

The following are established from previous work/requests, not speculation about future preferences:

- Maintain a believable independent OVR and potential distribution. Strict three-player opening generational tier; positional ratings were reviewed in batches and approved before publication. Do not change them unilaterally.
- Default realistic transfer market, balanced fitness and discipline, but preserve optional manual/off modes; consolidate settings after choosing a club before starting, and in one Career Settings page thereafter rather than scattering toggles.
- Accurate live opening fixtures/results and January squad changes matter. Owner explicitly requested a review notification so they can independently verify ambiguous real transfers. Don't lower the proof bar to make the queue shorter.
- No permanent hard-coded PL fifth UCL place; use the EPS system. Real sporting promotion in tracked tiers rather than fixed promoted clubs.
- Keep mobile navigation compact and calendar visible; responsive table rather than horizontal scroll, within the existing palette and style. Completed deals collapsed until a signing, not merely opening the window.
- Owner requested removal of the Primera Federación recruitment filter (do not restore a misleading filter for an unmodeled competition). Boundary admissions/match opponents are distinct.
- Phase 3/4 enhancements (simulation targets, saved lineups/tactics, comparisons/planner, records/awards, news) were approved; challenge mode was explicitly deferred for now. Do not add it just because a feature brainstorm mentioned it.
- Owner expects preview/test/verification before explicit publication of major phases. Separate private expansion/checkpoint changes from approved public features.

**Ask first** before changing palette/layout identity or navigation patterns wholesale, reviewed ratings/potential, default realism settings, match/transfer/development/budget calibration in a material way, simulation horizon, playable league/competition or market admission coverage, save/catalogue formats or migration policy, source licensing/identity policy, the live approval gate, or deploying a different phase. This is a conservative handoff guardrail; the exact full set of rejected historical experiments isn't recoverable. If uncertain why a coefficient was chosen, describe it as existing tuned behavior and validate rather than inventing a rationale.

## 6. Compatibility contract: old careers are sacred

- **Versions 8 to 10 (current):** v8 careers have nine leagues, v9 add MLS, v10 add playable Portugal and the Netherlands with their cups. New careers write v10; v7, v8 and v9 careers keep writing their own version. Switch-off for new v10 careers: `pinnedCareersOpen` in `league-world.js`. The v7 text that follows is still right for seven-league careers.
- `career-clubs.js` exports `seasonSaveVersion=7`; `parseSeasonSave` reads versions 1–7 with validation. V4 adds cup/qualification records; v5 supports world/second-tier membership; v6 adds sporting movement validation and prevents older loaders silently stripping it; v7 independently compresses completed managed seasons and background league-seasons. Current world schema v5 (separate from save envelope). Never lower version numbers or conflate schema versions. Legacy v1 initially PL; restore/migrate using the specific existing paths. Advanced saves without historic coverage defer missing cups/movement rather than invent past results.
- `career-storage.js` uses IndexedDB `pl-transfer-simulator:season:durable-v1`, database version 1, stores `careers` and `payloads`; index, raw payload and shortlist commit in one transaction with expected revision. A stale tab must not overwrite, resurrect or delete a changed career. Legacy same-origin localStorage `pl-transfer-simulator:season` / suffixed per-save records migrate only after the new record commits and the old bytes are confirmed unchanged. Never clear old storage on failure, read production from a trial namespace, or implement an unapproved destructive migration.
- Backup wrapper is `{format:"save-your-season-career",version:1,...,save,shortlist}`, distinct from the v7 internal save. Imports create separate career IDs, not replace existing ones. Backup limit 96 MiB. Keep cross-origin recovery/export/import; domain transfer changed browser origin so old GitHub Pages saves need the linked recovery page. Preserve compression/integrity in `career-archive-codec.js` and `career-skill-save.js`, historical player snapshots, stable identity, shortlist, pending bids/agreements, active matches and settings. A rejected write stops advancement and preserves last committed snapshot; next-season navigation waits for commit. Retry/export prepared rollover state rather than rerolling.
- The opening catalogue is independently versioned: frozen primary `p2e1-opening-v1` in `p2-opening-data.js` (26 Dec); combined `p2e6-opening-v1` in `p2-external-data.js` (27 Dec review); then `p2e6-opening-v2-forwards`, then default `p2e6-opening-v3-positional`. The latter two are exact keyed overlays in `p2-opening-catalogue.js`, with checks for expected position/original OVR. Saved `opening.p2OpeningCatalogue` selects its original catalogue: never rebase it to latest. Explicit legacy and primary-only paths exist (`opening=legacy` / `p2e1` on new career). No marker means legacy, not the new default. Unknown catalogue version fails safely. Retain earlier data and routing when adding a new version. Current baseline covers 4,070 primary players/142 clubs plus 11 individually reviewed external recruits; 1,927 named external match-only projections plus two reviewed loans are not a general recruitment pool. Never make anonymous lineup fillers recruitable.
- Potential V2 is a deliberate, separate per-entry opening-potential migration: untouched estimates can correct on read; reviewed/developed ceilings and OVRs remain intact. Custom imported local ratings persist only in the chosen career and export; newer global ratings/catalogues must not supersede them. Preserve field names/identity matching and source attribution.
- January live squad sync only projects the confirmed ledger prefix effective on the **coherent opening fixture date** for new default positional-reviewed careers. Save embeds `opening.liveSquadEvents`; old saves without it retain no prefix, and later events do not enter an existing simulation. Retain the prefix through rollover/export. No retroactive simulated sale, fee or loan; only known fees affect realistic January budget, and old/explicit catalogue variants are unchanged.
- Test all changed migration paths with old raw/packed saves and backup wrappers; compare actual career state, active match, histories, player identities, money and future membership before/after. Merely bumping a version to silence errors is not compatibility.

## 7. Public-main status on 30 December 2026 (older; see HANDOFF.md for now)

Status as of the baseline commit, not a promise that any future private checkpoint is deployed. Public `main` is the publication branch; features below are present in its runtime and owner previously approved releases. This handoff did not independently perform live Pages/browser acceptance.

| README label | Actual status / correction |
| --- | --- |
| Phase 6G private preview (opening blurb) | Seven divisions, World browsing and shared clock are public-main behavior. November snapshot statement is legacy context; P2 reviewed catalogue is default (see below). |
| Private Phase 6D | Domestic cups, dynamic UEFA qualification, deciders are integrated. Later EPS implementation is live; cups for DE/IT/FR have manually sourced opening coverage. Warnings about modeled limits remain useful. |
| Private Phase 6F | England/Spain promotion and playoffs, reserve restrictions, destination-season membership are integrated. v6 is a historical format, not current writer. |
| Private Phase 6G | World browsing/history is integrated, without invented background player stats. |
| Phase 6H-1 private persistence candidate | IndexedDB, durable v7, stale-tab prevention, transaction failure recovery are integrated in production namespaces; the isolated `phase6h1-trial:` description is historical, not current runtime. |
| Phase 6H-2 | July entry / shared summer market / durable rollover is integrated. |
| Matchday, availability, club management | Public features. Recent Phase 1 calibration work improved realism and discipline; keep regressions targeted. |
| Phase 2 | Audited catalogue released and reviewed positionally. README corrected by `d8ca62f` to default v3. |
| Phase 3 | Released; eight saved setups, sim targets, comparison (session-only), advisory planner. |
| Phase 4 release candidate | Records/awards and football news are on main and were approved for publishing; subsequent record leaderboard/coverage-label polish is included. No retroactive fake league-wide awards. |

Other outdated documentation: ROSTERS.md's fixed 2027/28 PL and La Liga promotion-cohort passages describe earlier behavior, not sporting movement now; its Phase 2 section still says default `p2e6-opening-v1` (v3 is current). Its general source/refresh and January transfer sections remain useful. README's trial-only/private/6H acceptance language is historical; don't assume a test passed just because a feature shipped. The old fixed-promotion roster inputs still exist for legacy/coverage purposes. The README's weekly-debut wording means a manual compiler and review process, not verified unattended publishing. POTENTIAL_REVIEW.md remains authoritative for approved POTs; its stubbed-test caveat is about that review, not proof of a current runtime fault.

### January window — immediate priority

`cedb5b2` staged/published the versioned live squad sync; `71592fd` exposes held rows as machine-readable `LIVE_SQUAD_REVIEW <JSON>` log lines for the review-notification watcher. At `d8ca62f` `live-squad-data.js` schema 1 events and `live-squad-reviewed.json` are empty. January window has not opened yet. `refresh-live-squads.mjs` reads dated Transfermarkt archive and typed PL transfer feed and checks ESPN roster registrations in all seven leagues in January/deadline week (through 8 Feb in current code). Require a unique known identity, dated typed move, corroborated registration and applicable origin departure. Global archive alone lacks reliable loan/permanent field. Held candidates appear in `live-squad-review.json` artifact/logs; the watcher alerts the maintainer to independently verify. No personal notification/account details belong in this public file. Follow the exact reviewed-entry schema and evidence requirements in ROSTERS.md, including unknown fee/null, renewals, releases, recalls and approved new identities. Append only; never delete/rewrite confirmed events because a source feed changes or infer an unverifiable status. Run `node verify-live-squads.cjs` and verify publication. Confirm the scheduled job and watcher with the first actual held candidates; the empty ledger is not an end-to-end January test.

### Known limitations, regressions to watch, and unfinished work

- No verified new unresolved production bug was established during this documentation audit. Previously reported fixture misalignment, excessive red cards, early Completed Deals opening, mobile table clipping and Career Settings visual issues were addressed; regression-test these rather than describing them as still broken. Claude's `d8ca62f` repaired the fitness test sandbox (`initialCareerSettings`) and transfer-replacement test; both test files must be preserved. This handoff is based on code and history, not a fresh full test run.
- Data may be stale or incomplete despite scheduled checks. Monitor pending past fixtures/Pages validation and first real January transfers. Individual historical scores/stats have partial coverage (including overseas opening match details), historical CPU awards limited; label unknowns. Avoid retroactive fictional individual stats.
- German, Italian and French lower leagues, normal third-tier relegation, full UEFA access-list/qualifying rounds, complete overseas match stats and historic squad snapshots are not implemented in this public version. Some sporting tie-break/Championship playoff details are explicitly modeled assumptions (see README). Keep reserve boundary/fallback cases honest.
- **Superseded 1 January 2027: Portugal, the Netherlands and MLS are on main.** Older note: further league/competition expansion is being developed separately in staged checkpoints (recent A2A–A2D work, moving toward A3). The exact scope, status and acceptance of those unpublished checkpoints are not established by public main; recover the latest checkpoint and its plan, ask the maintainer if unclear, and do not merge/publish it incidentally. No expansion beyond the current seven leagues is claimed here.
- Continue reviewing future senior-debut drafts and uncertain ratings with owner approval. Preserve immutable catalogue versions; prioritize uncertain identities and newly eligible players instead of exhaustive irrelevant cup-tail audits. POT generic prospects can be reviewed individually as needed.
- Keep doing real native desktop/mobile, multi-season IndexedDB/storage, export/import, migration, market/roster and scheduled-data verification for future releases. Test actual cross-division promotions and summer contracts/loans; protect old and current saves. Challenge mode remains deferred. Do not infer an unapproved feature backlog from speculative brainstorming.

Where provenance is unavailable, say so. No passwords, tokens, private credentials, unpublished personal data, or speculative transfer details should be committed here or elsewhere in this public repo.
