# relegation.watch
A no-build, static Bundesliga historical comparison site. No API key, account database, package installation or server required.

## Run locally
Open `index.html` in a browser with internet access. It retrieves and validates the same historical archive as the original working calculator. The snapshot is available immediately, but the historical calculations will not be displayed until every season passes validation. CSV upload is available under Methodology if the remote sources fail.

## Publish on GitHub Pages (noncommercial prototype)
1. Create a public repository at https://github.com/new, e.g. `relegationwatch`.
2. Before publishing, complete `impressum.html` and review the privacy notice and upstream dataset permissions. No personal details were invented. Do not publish the placeholder as a finished legal notice.
3. Upload `index.html`, `impressum.html` and `README.md` to the root (not inside a directory), commit to `main`.
4. Open Settings → Pages → Build and deployment → Deploy from a branch. Select `main`, `/ (root)`, Save.
5. Your URL will be `https://tonikkl.github.io/relegationwatch/`. A user-site repo called `YOUR-USERNAME.github.io` instead publishes at the root URL.

## Scope and maintenance
- 31 completed Bundesliga seasons (1995/96–2025/26); actual games played, 3/1/0 points, successful play-offs included. Full archive validation is mandatory. The historical boundary is min survivor points minus one; not a prediction.
- 18 current clubs; built-in 30 Nov 2026 snapshot. A current-season CSV from the same repo is attempted at startup and on refresh. If absent or stale, the dated snapshot is retained. The next-season membership, year range and playoff checks must be updated for 2027/28. No automatic multi-season rollover.
- No badges, ads, third-party fonts, tracking, cookies or external JS libraries. The project makes browser-side CSV requests to GitHub and DataHub.
- History data repository declares PDDL; upstream football-data.co.uk commercial permission remains unresolved. Source disclosure is not a clearance. Resolve before monetizing.
- GitHub Pages has restrictions on use as free business hosting. Use a suitable host (e.g. Cloudflare Pages, subject to its terms) if turning this into an advertising business. The same static files can move without code changes. AdSense requires site acceptance and applicable consent/privacy compliance; no revenue is guaranteed.