# Save Your Season

[Play Save Your Season](https://markfmyerss.github.io/save-your-season/)

Save Your Season is a free browser-based football career simulator. Pick any of the 20 Premier League or 20 La Liga clubs and take over midseason in 2026/27. Your career opens from the latest published results and standings, then you play out the rest of the season and, if your club stays up, the 2027/28, 2028/29 and 2029/30 seasons.

## What you can do

- Pick your formation, starting XI, and bench. Save the lineup to use it at kick-off. The calendar prompts you if you try to simulate with unsaved changes. Run matches at live or fast speed and review results, league tables, and player stats. Automatic substitutions adapt to score, positional fit and fatigue, using up to five players at three different opportunities from the saved bench. Match probabilities reward the quality and positional fit of the current XI, with reduced historical weighting after the first season. CPU lineups favor ability over old appearances, and fresh substitutes help maintain performance late in matches. No fixed club reputation bonuses are used. Upcoming fixtures across tracked competitions are coordinated for at least three calendar days between matches where possible, with UEFA and cup dates prioritized; completed games retain their original dates. In-match fatigue does not persist between fixtures.
- Compete in the Champions League, Europa League or Conference League if your club qualifies. European matches share your domestic calendar and team sheet, but have separate 36-club league tables, branded knockout brackets, and goal/assist leaders. Generated European qualification keeps the 2026/27 domestic association slots, with domestic title holders prioritized; other associations’ fields remain fixed. Existing careers that already advanced add missing competitions at their next rollover. National cup opening draws and final scores are refreshed on a dedicated scheduled job.
- Compete in the FA Cup and Carabao Cup in English careers, or Copa del Rey in Spanish careers. The initial 2026/27 draws begin with the confirmed FA Cup third round, Carabao Cup quarter-finals and Copa del Rey round of 32. Future seasons include generated entry rounds, branded knockout brackets with linked rounds, aggregate scores, separate goals and assist leaders, extra time and penalty shootouts, two-legged Carabao and Copa semi-finals, and European qualification priority for cup winners. Lower-tier squads use ESPN roster data and estimated ratings.
- Scout and shortlist players, negotiate transfer fees and wages, renew contracts, and manage outgoing offers. New careers default to realistic transfers: list players, receive club-generated sale and loan offers, counter or reject bids, and follow CPU-to-CPU deals across the Premier League, La Liga, Serie A, Bundesliga, Ligue 1 and other tracked European clubs, with additional summer recruitment rounds and priority for clubs that have made fewer signings. Manual transfers are preserved as an option for existing and new careers. Rival clubs demand higher fees, are more likely to reject low bids, and make fewer offers; local rivalries have smaller penalties than major ones. Choose realistic or custom transfer budgets. Market values are reviewed once at each season end using available simulation performances, age and club results, independently of paid fees. The summer calendar tracks the market date, transfer activity, offer deadlines, budget, and days remaining, and advances the preseason market in three-day steps. The summer window runs July 1–September 1, including the first weeks of the new season. Completed deals are separated by transfer window, and the branded transfer deals board ranks the most expensive or most recent moves.
- Review your finished seasons with archived results and career summaries. At the first La Liga rollover, Almería, Granada, and Girona enter the league. The three clubs relegated in 2026/27 return in 2028/29, and those relegated in 2027/28 return in 2029/30. Tracked real-world loanees return to their parent clubs. Starting loans are unavailable for sale or extension at the borrower and return when the 2027 summer market opens on July 1 (including loans with June 30 contractual expiries); Premier League loan owners come from the current-club transfer register, with season-end dates used where exact expiries are unavailable.

Use **My Saves** to resume a career. Saves are stored in the browser where you created them.

## How the site stays up to date

GitHub Actions checks Premier League and La Liga fixtures and results on hourly schedules. If the Premier League feed has a score but still marks the match unfinished, the importer checks ESPN for a matching final. The run summary shows the latest final and flags scored fixtures that remain unconfirmed four hours after kickoff. GitHub can start scheduled jobs late.

European starting fixtures and results are checked every three hours from ESPN; knockout rounds are simulated after the live start. Separate jobs refresh under-21 market exclusions every six hours and Premier League simulation data weekly. New careers use the latest published snapshot. Existing careers retain their starting data, with late confirmations of rescheduled fixtures handled separately.

See [Roster snapshots and data sources](ROSTERS.md) for source coverage, estimates, and refresh instructions, or [GitHub Actions](https://github.com/markfmyerss/save-your-season/actions) for run history.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open `http://localhost:8000` in a browser. The site uses HTML, CSS, and JavaScript and runs without a build step.

Built by [markfm18](https://x.com/markfm18).
