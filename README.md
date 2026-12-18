# GOBS: how to run and grow your site

## Folder map
- `site/` is everything that goes on Neocities
  - `*.html` are the pages. Nav, header and sidebar are built by `site.js`, so you edit them in one place.
  - `style.css`: colours are the variables at the top.
  - `site.js`: site name, tagline, menu, blinkies and music playlist are at the top.
  - `feed.json`: written by the sync (don't edit). `manual.json`: your hand-written entries.
  - `music/`, `img/`: your own files.
- `scripts/sync.mjs` + `.github/workflows/sync.yml`: the automatic feed sync.

## 1. Just want to see it? (no sync)
Upload the contents of `site/` to Neocities (drag the folder in the dashboard). Everything works except live feeds.

## 2. Turn on automatic sync
1. Make a GitHub repo and upload this whole folder to it (branch `main`).
2. On Neocities: Settings → API → copy your API key.
3. On GitHub: repo → Settings → Secrets and variables → Actions → New secret named `NEOCITIES_API_TOKEN`. Paste the key. It stays private and never appears in your code.
4. Actions tab → "sync-and-deploy" → Run workflow. After that it runs every 3 hours and on every push, and deploys to Neocities.

## What syncs
| Platform | Status |
|---|---|
| AniList | automatic: list updates (cover, score, progress), text posts, top 9 favourite characters |
| Letterboxd | automatic via public RSS: posters, stars, review text |
| Serializd, Backloggery | **not automatic.** I don't know of an official API or RSS feed for either. Add entries to `site/manual.json`, e.g. `{"platform":"backloggery","title":"Game","art":"","url":"https://...","date":"2026-12-18","rating":"","progress":"completed","text":"my thoughts"}` |
If a feed fails, the last saved data is kept.

## 3. Music
Put `.mp3` files in `site/music/` and list them in `C.tracks` in `site.js`. The player remembers your position between pages, but browsers may ask you to press play again after a page change.

## 4. Sound effects and cursor
SFX are generated in the browser (toggle in the sidebar). The bat cursor is an inline image in `style.css` (`html{cursor:...}`).

## 5. Guestbook
Giscus is free and uses GitHub Discussions: https://giscus.app. Fill in the form, then paste the `<script>` it generates into the `#comments` div in `guestbook.html`.

## Adding a page
Copy `graphics.html`, rename it, then add `["filename-without-html","menu name"]` to `C.pages`.
