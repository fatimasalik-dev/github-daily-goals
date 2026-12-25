# Dailyship

A lightweight daily GitHub contribution and goals tracker. Add contributions
manually, set a daily target, and follow your streaks and activity history.
Data is saved in the browser's local storage and is not synced to GitHub.

## Run locally

Open `index.html` in a browser, or start a local web server from this directory:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Publish with GitHub Pages

The included GitHub Actions workflow deploys the site when changes are pushed
to `main`. In the repository settings, open **Pages** and select **GitHub
Actions** as the build and deployment source. Once the workflow succeeds, the
site is available at `https://<owner>.github.io/<repository>/`.

GitHub Pages availability for private repositories depends on the account's
plan and repository settings. If Pages is unavailable, make the repository
public or use a plan that supports private-repository Pages.
