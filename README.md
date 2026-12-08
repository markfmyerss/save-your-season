# Save Your Season

[Play Save Your Season](https://markfmyerss.github.io/save-your-season/)

Save Your Season is a free browser-based football career simulator. Pick any of the 20 Premier League or 20 La Liga clubs and take over midseason in 2026/27. Your career opens from the latest published results and standings, then you play out the rest of the season and, if your club stays up, the 2027/28 season.

## What you can do

- Pick your formation, starting XI, and bench. Run matches at live or fast speed and review results, league tables, and player stats.
- Scout and shortlist players, negotiate transfer fees and wages, sell or loan out players, and renew contracts. Choose realistic or custom transfer budgets.
- Review your finished seasons with archived results and career summaries. At the La Liga rollover, Almería, Granada, and Girona enter the league, and tracked real-world loanees return to their parent clubs.

Use **My Saves** to resume a career. Saves are stored in the browser where you created them.

## How the site stays up to date

GitHub Actions checks Premier League and La Liga fixtures and results on hourly schedules. If the Premier League feed has a score but still marks the match unfinished, the importer checks ESPN for a matching final. The run summary shows the latest final and flags scored fixtures that remain unconfirmed four hours after kickoff. GitHub can start scheduled jobs late.

Separate jobs refresh under-21 market exclusions every six hours and Premier League simulation data weekly. New careers use the latest published snapshot. Existing careers retain their starting data, with late confirmations of rescheduled fixtures handled separately.

See [Roster snapshots and data sources](ROSTERS.md) for source coverage, estimates, and refresh instructions, or [GitHub Actions](https://github.com/markfmyerss/save-your-season/actions) for run history.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open `http://localhost:8000` in a browser. The site uses HTML, CSS, and JavaScript and runs without a build step.

Built by [markfm18](https://x.com/markfm18).
