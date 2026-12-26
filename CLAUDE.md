# Wedding site for Kristin and Jan

Static site for kristinogjan.no, deployed from `jaf111/wedding` to GitHub Pages. Site copy is written in Norwegian first, and the front page is translated to Polish and English. Code comments are in Norwegian.

## Layout

- `site/`: the published site. Plain HTML, CSS and JS with no build step.
- `site/i18n/` and `site/i18n.js`: translations of the front page and the script that applies them.
- `site/maps.js`: map links on the front page point to Google Maps and open in a new tab; on iPhone and iPad this script switches them to Apple Maps.
- `site/hotel.js`: the hotel discount code. It is stored reversed and base64-encoded so it cannot be searched, and is shown when the guest clicks "Vis rabattkode". Never write the code in plain text in the repo.
- `site/venue/`: 3D planner of låven at Lerflaten gård (Three.js r160 via an import map from jsDelivr). Not linked from the front page, and marked noindex.
- `scripts/`: `serve.ps1` (local preview), `check-telenor.ps1`, and the checks the pipeline runs.
- `.github/workflows/deploy.yml`: every push to `main` runs the checks, deploys and smoke tests the live address.

## Working rules

- **Stylesheet version:** bump `styles.css?v=N` whenever `site/styles.css` changes.
- **Commits:** stage only the files you changed (`git add site/venue` for planner work). Several sessions edit this repo, so run `git status` and `git fetch origin main` before editing and before pushing.
- **Commit email:** use the GitHub no-reply address set in the repo-local git config. Never push the local branch `backup-before-rewrite`.
- **Main branch:** force pushes and deletion are blocked by a ruleset.
- **Venue visuals:** do not publish untested 3D changes. Jan checks `http://localhost:4173/venue/` in their own browser and says when to publish.
- **Sources over guesses:** model the venue only from the venue's drawings, photos and video. When something is an estimate, say so in a code comment and to the user. Guessed details have been rejected before.

## Translations of the front page

The front page (`site/index.html`) is available in Norwegian, Polish and English. The venue planner is not translated.

- **Files:** `site/i18n/no-NB.json` (source), `site/i18n/pl-PL.json` and `site/i18n/en-GB.json`. All three have exactly the same keys.
- **How it works:** the Norwegian text stays in `index.html`, so the page works without JavaScript. Elements carry `data-i18n="key"` (text) or `data-i18n-aria-label="key"`, and `site/i18n.js` swaps in the chosen language. The page title and meta description use the keys `meta.title` and `meta.description`.
- **Language picker:** three buttons at the top right of the hero. The address alone decides the language: no parameter means Norwegian, `?lang=pl` Polish and `?lang=en` English. Clicking a button writes the parameter into the address (and removes it for Norwegian), so the address can be copied and sent to guests. Nothing is saved in the browser, and the browser language is ignored on purpose.
- **Rule: update every language in the same change.** Whenever front-page text is added, changed or removed, update `index.html`, `no-NB.json`, `pl-PL.json` and `en-GB.json` together, and bump `VERSION` in `i18n.js` and `i18n.js?v=N` in `index.html`. New text needs a `data-i18n` key. Never leave a translation for later.
- **Enforced by the pipeline:** `scripts/check_i18n.py` fails the deploy if the files have different keys, a text is empty, a key in the HTML is missing from the files, or the Norwegian HTML text differs from `no-NB.json`.
- **Not translated:** names of people and places (Bakke kirke, Lerflaten gård, Nidelva and so on).
- **Map labels:** text inside the SVG maps has little room. Keep translations short and check that they stay inside the map; `story.second.label` and `story.date.label` exist because the full Polish titles did not fit.
- **CSP:** the front page allows `script-src 'self'` and `connect-src 'self'` for this. Keep scripts in files; inline scripts are blocked.

## Environment (Windows)

- No Node, npm or Python locally. Use Git Bash and PowerShell 5.1.
- `gh` is at `/c/Program Files/GitHub CLI/gh.exe`.
- `git fetch origin main` works; fetching all refs fails with "Filename too long".
- A large first push may need `git -c http.postBuffer=157286400 push origin main`.
- The home network's Telenor DNS blocked the domain while it was new. To check the live site regardless, use `curl --resolve kristinogjan.no:443:185.199.108.153 https://kristinogjan.no/...`.
- After perl or sed edits with non-ASCII text, run `iconv -f utf-8 -t utf-8 <file> >/dev/null` to confirm the file is still valid UTF-8.
- To get stills from a video without ffmpeg, use `Windows.Media.Editing.MediaComposition.GetThumbnailAsync` from PowerShell. Add the clip with `[System.Collections.Generic.ICollection[Windows.Media.Editing.MediaClip]].GetMethod('Add').Invoke($comp.Clips, @($clip))`.

## Venue planner (`site/venue/`)

Modules, one job each:

| File | Job |
|---|---|
| `config.js` | Room measures, table types, presets, areas, rentals and prices |
| `store.js` | State, and saving to `localStorage` and the URL hash |
| `stage.js` | Scene, lights, materials, shared helpers (`box`, `beam`, `drape`) |
| `room.js`, `ground.js` | Barn shell, trusses, drapes, yard and barn bridge |
| `fixed.js` | Fixed furniture and the venue's own details |
| `tables.js` | Tables, chairs and loose items |
| `looks/` | One file per named style, plus `validate.js` |
| `decor.js`, `places.js` | Style pieces and the named places they go |
| `added.js` | The "Dette er lagt til" list with quantities, prices and links |
| `panel.js`, `ui.js`, `camera.js`, `input.js` | Panel, views and pointer handling |

Things to know:

- **Coordinates:** x runs west (−15, lounge) to east (+15, barn door); z runs north (−5) to south (+5, stage and bar). The room is 30 × 10 m.
- **Saved state:** key `venue-layout-v3` and hash `#l3=<base64url JSON>`. Links and saved layouts from v2 were dropped on purpose in December 2026, when the default layouts were redone. From v3 on, old links must keep loading, so add new fields with safe defaults in `decode`.
- **CSP:** the page has a CSP meta tag with a hash for the import map. Recompute the hash if the import map text changes. No inline style attributes, and no `eval`.
- **Three.js API:** check that a method exists before using it (`setXZ` does not).
- **Styles:** the default is "Bart lokale", the venue as it stands. New styles are named looks made from inspiration images, each with a list of what it adds and where to buy it, cheapest first. A colour-picker editor was tried and rejected.
- **Assets:** textures and models under `assets/` are CC0 from Poly Haven and marked binary in `.gitattributes`.

## Facts about the venue

- **Tables:** round tables are 160 cm, 8 seats (up to 10); long tables are 5.4 or 7.2 m. The long-table depth of 60 cm is unconfirmed.
- **Chairs:** keep the wooden cross-back chairs, even though the venue's 2024 video shows black plastic chairs.
- **Place settings:** the venue sets cutlery and three glasses per seat, no plates.
- **North wall:** a narrow ledge in two parts, with two tall red-cushioned chairs between them, and tulle wrapped around the diagonal braces.
- **Rental prices (December 2026):** chair covers 25 kr each, red carpet 1,000 kr for 10 m, extra tablecloths 200 kr each, extra decorating day 5,000 kr, extra hours 500 kr per hour, table setting 100 kr per place, pink candyfloss machine 500 kr per day.
- **Sources:** https://lerflaten.no/laven-2/ (floor plan, example layouts, photos) and the venue's video `IMG_0906.mov`.

## Testing without a 3D preview

The in-app preview pane may not be able to draw WebGL. When that happens:

- Load the page and read the console. The only error should be the WebGL context error, which means every module parsed and linked.
- Test non-3D logic by importing modules that do not touch `stage.js` (for example `config.js` and `store.js`) from the page.
- Say plainly what was not seen, and ask Jan to check locally before publishing.
