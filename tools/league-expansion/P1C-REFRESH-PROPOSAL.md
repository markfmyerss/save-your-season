# P1C — Live data refresh: findings and proposal

## Built and published, 1 January 2027 (owner approved both decisions)

Published to main the same day as `80256a9`, with owner approval. The first run on main (53194582315, by hand) passed in 19 seconds with nothing new to publish.

- **Shared refresh:** `refresh-results.mjs` runs nine steps: Premier League, its player stats, La Liga, its match details, Bundesliga/Serie A/Ligue 1, Championship/Segunda, Portugal/Netherlands, MLS, and the two cups.
- **Used by ten scheduled jobs:** the five league jobs, and, after their own work, Champions League, Europa/Conference, domestic cups, U21 eligibility and the January sync. The weekly player-data job is unchanged.
- **Faults:** a failing step puts its last good files back and the others carry on. HTTP 429, 5xx and timeouts are tried twice more, after 20 and 45 seconds.
- **New guard:** a refresh that loses a confirmed result or match record is refused.
- **Publishing:** `publish-results.sh` commits only the ten result files, once, and tries again if someone else pushed first. A job with its own data to publish can still make a second commit and build.
- **Red runs:** a short outage only warns. Wrong data, or an outage while games over a day old are unresolved, fails the run so GitHub reports it.
- **Run summary:** finals, latest date and past fixtures without a result, per league.
- **Same** schedules, permissions and queue. **Switch off:** revert the release; the scripts it calls are unchanged.

**Championship run by hand (approved):** run 53192386318 added the 12 results of 1 January (`ade0b2e`), and the site serves them. GitHub marked the run as failed, which exposed a fault in every refresh job:

- **Live check too impatient (fixed here):** it waited under a minute and then asked for a second build, which cancelled the first. Builds take a median of 46 seconds and up to 290. `verify-live-data.mjs` now waits up to about four minutes first.

**Tested:** new `verify-refresh-results.mjs` covers each source failing in turn, all failing, retries, lost results, nothing new, only result files committed, two runs close together and a push that arrives in between. A real run in a copy also passed. One older test, `verify-background-openings.mjs`, now expects the shared refresh instead of a separate job. **Not tested:** the shared step inside GitHub Actions, which only runs on main. Read the first run after release.

**Files for a release:** `refresh-results.mjs`, `publish-results.sh`, `verify-refresh-results.mjs`, `verify-live-data.mjs`, `tools/league-expansion/verify-background-openings.mjs`, `.github/actions/refresh-results/action.yml`, `AGENTS.md`, `.github/workflows/check-expansion-release.yml`, and in `.github/workflows/` the `refresh-` files for `league-start`, `la-liga`, `continental-leagues`, `second-tier-start`, `background-leagues`, `champions-league`, `european-competitions`, `domestic-cups`, `market-u21` and `live-squads`.

---

The original proposal follows, as written before the build.

**1 January 2027, Claude. Investigation only.** No workflow started or changed. Base: main `36ec326`. Measurements taken 20:02 to 20:05 UTC.

## Findings

1. **GitHub runs each schedule about three times a day, whatever it asks for.** Seven days of scheduled runs:

| Refresh | Asks for, per day | Got, per day | Average data age | Longest gap |
| --- | --- | --- | --- | --- |
| Premier League | 48 | 3.9 | 3.4 h | 10.9 h |
| La Liga | 48 | 3.7 | 3.4 h | 11.0 h |
| Bundesliga, Serie A, Ligue 1 | 24 | 3.0 | 4.6 h | 20.5 h |
| Championship, Segunda (since 28 December) | 24 | about 3 | 3.7 h | 9.2 h |
| Champions League | 8 | 3.0 | not measured | 10.8 h |

   More cron entries would not help: 48 a day gets barely more than 8. GitHub documents that schedules can be late or dropped under load.

2. **The Portugal, Netherlands and MLS refresh is not broken.** It was created at 12:33 UTC and had no scheduled run 7.5 hours later. Other refreshes waited 2.7 to 21 hours for their first run, and some early ones longer. All three manual runs passed, and its data is current.

3. **It matters today.** All 12 Championship games from 1 January were final, but the live site did not have them: the last run was at 12:59 UTC. A new career started now would simulate those games. The other eight leagues were complete.

4. **Failures were outside faults.** Four in ten days: HTTP 503 twice, 429 once, and a missing weekly file (404). Old data was kept each time. The scripts do not try again after a 503 or 429.

5. **No lost or overwritten updates.** All refreshes share one queue, and no run was cancelled in ten days. GitHub keeps only one waiting run in that queue, so starting several at once would cancel some.

6. **Weekly player-data retry:** first due 12:37 UTC on 2 January, probably hours late. Not checkable yet.

## Proposal

Each refresh file gets its own three or so runs a day, at different times. Together nine of them ran 167 times in seven days.

1. **Every scheduled refresh also updates all the league results.** One shared step runs the Premier League, La Liga, Bundesliga/Serie A/Ligue 1, Championship/Segunda, and Portugal/Netherlands/MLS/cups scripts. They took about 5 seconds in total in a test copy.
   Replaying last week's run times: average data age falls from 3.4 to 4.6 hours to about **1.2 hours**, and the longest gap from 9 to 20 hours to about **6.4 hours**.
2. **One source failing must not affect the rest.** Each script's files are kept only if it succeeds and its checks pass; otherwise the last good files stay.
3. **Try again once or twice** after a 429 or 503, with a short wait.
4. **One commit and one site build per run**, only when something changed. Same queue, same permissions, no new schedule or outside service.
5. **Show data age.** The run summary lists each league's latest final and any finished game still missing.
6. Leave the January sync's transfer requests, European, cup and weekly player-data timing as they are.

**Limit:** this cannot promise hourly updates. Only an outside timer could, and it would need a GitHub key stored with another company. Not recommended now.

**Tests before release:** each source failing in turn, all failing, no change, two runs close together, a push that meets a newer commit, bad data refused, and a comparison with today's scripts.

## Owner decisions

1. **Build the shared refresh on the branch?** Recommended: yes. Publishing is separate.
2. **Run the Championship refresh by hand now** to bring in today's 12 results? Recommended: yes. It commits only real scores to main, as the scheduled run will do later.
