# portfolio

my personal site, styled like a little desktop. almost everything you'd want to edit is in `config.js`.

- `assets/` has the music (and where banner.mp4 goes if you want your own wallpaper)
- `fx.js` vines, petals, fireflies, snow, wind
- `wall.js` the animated wallpaper (sky, clouds, stars, butterflies)
- `look.js` day/night + seasons (the choice is saved in the browser)
- `dock.js` the dock at the bottom
- `player.js` the music player in the menu bar, add tracks in `config.js`
- `terminal.js` the little terminal (dock icon or the ` key), reads from `config.js`
- certificates live in their own repo, see `certificates/`

adding a certificate: put the pdf + thumbnail in the certificates repo, then add a line to `certificates` in `config.js` (same id as the file name) and bump `certificateCount`.

## Deploying

Pushing to `main` runs `.github/workflows/deploy.yml`: it checks that every script `index.html` loads exists and parses, that `config.js` is sane (certificate count, track files), then publishes the site to GitHub Pages. Pull requests only run the checks. In the repo settings, Pages > Source has to be set to "GitHub Actions".
