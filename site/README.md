# hums-corpus.org

Source for the Huron Musical Speech (HuMS) Corpus website, built with [Eleventy](https://www.11ty.dev/).
It lives in `site/` so the corpus files in `HuMS/` are untouched.

## Everyday edits

All content lives in `site/src/_data/`:

| File | What it holds |
|---|---|
| `about.yml` | Home page introduction, the three headline numbers, and the About text |
| `downloads.yml` | Download page: each corpus version, its release link and size |
| `people.yml` | Meet the Team list, in display order |
| `listen.yml` | Listen page: the example groups and their sound files |
| `customize.yml` | Customize page: which columns become checkbox filters, sliders and table columns; zip size limit |
| `site.json` | Site name, menu, footer (funding line, GitHub and lab links) |

Sample sounds and spectrograms for the Listen page are in `site/static/samples/`
(`<file>.wav` and `<file>.png`, copied from `HuMS/sounds/` and `HuMS/spectrograms/`).

## Customize page

The Customize page reads the corpus spreadsheet `HuMS/HuMS-Complete.csv` (turned into `/data/hums.json`
at build time), so updating that file and pushing to `main` also updates the website. Visitors' zips fetch sounds and
spectrograms straight from this repository's `HuMS/sounds/` and `HuMS/spectrograms/` folders on `main`,
so those paths must stay where they are.

## Build locally

    cd site
    npm install
    npm run serve     # preview at http://localhost:8080
    npm run build     # writes the site to site/_site/

## Deploying

A push to `main` that changes `site/` builds the site and deploys it with GitHub Actions
(`.github/workflows/deploy-site.yml`), using the `hums-deploy` AWS role (no stored keys).
Corpus-only commits don't trigger a deploy.

- `site/deploy-target` set to `test`: the site goes to https://hums-corpus.org/_test/index.html only.
- `site/deploy-target` set to `live`: the site replaces https://hums-corpus.org/, and any file in
  the bucket that the built site doesn't contain (including `_test/`) is removed. The run's
  summary lists what was removed.

Each run first saves a copy of the bucket as a downloadable artifact (kept 90 days).
