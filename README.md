# Relegation Watch — beta

Static football statistics site. No build, backend, accounts, API keys, ads, analytics or location lookup service.

## Competitions

Bundesliga, Premier League, La Liga, Serie A, Ligue 1, plus the UEFA Champions League, Europa League and Conference League league phases.

- Five domestic leagues: repository-owned match archives and precomputed historical comparisons for every season from 1995/96 through 2025/26. All 155 domestic seasons (55,411 matches) were downloaded, validated and cached in the repository. Visitors download one compact comparison JSON for the selected league; no historical season CSVs are fetched during normal browsing. Results are compared after the same number of matches played, even across changes in league size. France's shortened 2019/20 season is supported. Survival is defined by next-season membership, including play-offs; points deductions are not included.
- UEFA: 36 clubs, top eight directly into the round of 16, 9–24 into knockout phase play-offs, 25–36 eliminated. Champions League includes both completed new-format seasons (288 matches). The Europa and Conference League historical boundaries are not yet available: no substitute/sample line is shown.
- Current tables: dated results snapshot in data/current.json, refreshed by the repository's scheduled job from open-matchday (every six hours). Visitors retrieve the latest repository snapshot on arrival or refresh; no direct upstream requests from the browser. Results are validated before replacing the snapshot. UEFA league-phase matches are limited to the applicable matchdays and scheduled end dates. Table tie-breakers are provisional (points, goal difference, goals scored, available UEFA away/win criteria); exact remaining ties share a rank, no administrative adjustments.
- English, Deutsch, Español, Italiano, Français. Local browser time zone and language inform the initial competition and language, without IP lookup or geolocation permission prompts. Explicit URL parameters and manual choices take precedence.
- History API navigation, per-club chart checkboxes, PNG and CSV exports. Domestic leagues default to the bottom three; UEFA defaults to clubs around the elimination cutoff.

## Development

Serve these files from a static HTTP server (e.g. `python -m http.server 8000`). GitHub Pages: Settings → Pages → deploy from main, root. The current build is a noncommercial prototype.

## Data maintenance

- `data/archive/<league>.json`: normalized match records, original source paths and SHA-256 hashes for all completed domestic seasons.
- `data/history/<league>.json`: validated team-season trajectories and historical boundaries, prepared from the archive. Champions League history is separately cached.
- `data/current.json`: the current-season match results for all eight competitions.
- `node scripts/update-data.mjs history`: build or revalidate historical caches, reusing local archives.
- `node scripts/update-data.mjs current`: update only current results.
- GitHub Actions refreshes current results every six hours, with optional manual archive rebuild. Failed source validation never overwrites a previously valid competition cache.
- A Pages deployment may lag behind automated commits; the browser can read the latest data directly from this repository's raw files. Historical comparisons are fetched lazily once per selected competition.

## Sources and rights

- Historical domestic CSVs: https://github.com/datasets/football-datasets (PDDL 1.0; upstream football-data.co.uk). Archived in data/archive; source CSV URLs and SHA-256 hashes are recorded per season.
- Current scores: https://github.com/oladeeayo/open-matchday (noncommercial terms, attribution required, upstream terms apply). We store only fixture dates, teams and scores, not betting odds or proprietary statistics.
- Historical Champions League: https://github.com/openfootball/champions-league (CC0); the 2024/25 and 2025/26 league phases are extracted and validated.
- UEFA regulations: https://www.uefa.com/uefachampionsleague/news/0268-12157d69ce2d-9f011c70f6fa-1000/

Commercial permissions for upstream sources remain unresolved. Review these, the legal notice requirement, privacy compliance and hosting terms before public/commercial launch. GitHub Pages is not intended as free commercial business hosting. The site does not collect user accounts or set its own cookies. External data hosts receive ordinary network request information.

## Known limitations

No season rollover yet; 2026/27 snapshots, roster changes and historical ranges need updating for the next season. No claim of mathematical survival/qualification probability; boundaries describe history only. Full domestic archive validation now runs in the repository job. The browser independently checks cached thresholds against the historical trajectories before displaying them. The live deployed site has not been visually browser-tested.
