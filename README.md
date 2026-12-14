# yash_vsk · Photographs

A read-only photo site. You publish by editing code; visitors can only look.
Plain HTML, CSS and JavaScript. No database, no build step.

## Files
- `config.js`: handle, bio, watermark text/opacity/size, image repo base URL
- `photos/manifest.js`: list of album files to load
- `photos/<slug>.js`: one album (a single photo or a slideshow)
- `photos/_template.js`: copy this to start a new album
- `index.html` (Home), `gallery.html`, `about.html`, `contact.html`: the pages
- `app.js`, `style.css`: shared by every page
- About text and contact links live in `config.js` (`ABOUT_TEXT`, `CONTACT`)

## Your folders
Name pictures `1.jpg`, `2.jpg` ... inside each folder of the image repo. If yours are not `.jpg`, change `IMAGE_EXTENSION` in `config.js`.
Each album file in `photos/` only needs `folder` and `count`. Add per-photo info with `details`.

## Add photos
1. Upload pictures to your **image repo** (e.g. `photo-gallery-pics`), one folder per album.
2. Copy `photos/_template.js` to `photos/<slug>.js`, fill in the details, remove the comment wrapper.
3. Add `"<slug>"` to `photos/manifest.js`.
4. Commit and push the site repo.

Set `IMAGE_REPO_BASE_URL` in `config.js` to your repo's jsDelivr URL:
`https://cdn.jsdelivr.net/gh/<user>/<repo>@main/`

## Watermark
Every photo is drawn to a canvas with the watermark in the top-left corner, so a saved image keeps it.
If an image host does not allow canvas access, a CSS overlay is used instead.
jsDelivr and GitHub raw links work with the canvas method.
Note: the original file in your image repo is public and unmarked. Anyone who finds that URL can get it.
For full protection, upload already-watermarked copies, or keep the repo private and use a different host.

## Details shown for each photo
title, description, date clicked, location, camera, settings (all optional), plus album caption, posting date and tags.
Photo-level fields override album-level ones.

## Controls
Click a tile to open. Arrow buttons, left/right keys or swipe to move. Esc or ✕ to close.
Each photo has a shareable link like `#goa-2026/2`.

## Navbar and footer
Both are built in `app.js` (top of the file) and appear on every page. Add a page by adding one line to `NAV_LINKS`.
