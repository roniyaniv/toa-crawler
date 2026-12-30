# ToA Crawler

A hex-crawl helper for the *Tomb of Annihilation* D&D 5e adventure. Each
"Crawl" simulates one day of travel through Chult: weather, a navigation
check (with the chance of getting lost), and encounter checks for morning,
afternoon and night, using the adventure's random encounter tables.

Rebuilt from the original tool at sometabletoptools.com/ToA-Crawler (by
[mjcadz](https://github.com/mjcadz)), recovered from a Wayback Machine capture.

Live site: https://roniyaniv.github.io/toa-crawler/

## Running locally

```bash
npm install
npm run dev       # http://localhost:5173/toa-crawler/
npm run build     # production build into dist/
npm run preview   # serve dist/ at http://localhost:4173/toa-crawler/
```

Icons load Font Awesome from a CDN, so they need an internet connection.

## Deployment

Every push to `main` builds the site and publishes it to GitHub Pages, using
`.github/workflows/deploy.yml`. Progress and errors appear in the repository's
Actions tab. The repository's Settings > Pages > Source must be "GitHub Actions".

To roll back, revert the bad commit and push; the site is then republished:

```bash
git revert <commit>
git push
```

If the repository is renamed, update `base` in `vite.config.js` to match.

## Layout

- `src/components/ToA.vue` – the crawler: options, dice rolls, results
- `src/components/BuefyDrop.vue`, `BuefyCardCollapse.vue` – dropdown and collapsible card
- `src/data/encounterTables.js` – d100 encounter tables per terrain
- `src/data/encounters.js` – encounter descriptions and sub-tables
- `src/data/treasureDrops.js` – the shared Treasure Drops table
- `src/assets/tomb.png` – header image

Built with Vite, Vue 2.7 and Buefy 0.9 (Bulma).

## Changes from the original

- Restored the missing 57–58 row of the Treasure Drops table, using the book's
  full wording from 5etools.
- Encounters that say to roll on Treasure Drops now do (the original only had
  the table for the Cyclops), with the right number of rolls.
- Fixed the Kamadans cub table, which never rolled.
- Removed the multi-tool site parts (landing page, router, analytics).

## Content note

The encounter text is copied from *Tomb of Annihilation* (© Wizards of the
Coast), and the original code has no license. If the header image is
*Tomb of Annihilation* art, it belongs to Wizards of the Coast too. The site
is published for personal, non-commercial use, without permission from the
rights holders. A `noindex` tag asks search engines not to list it, but anyone
with the address can open it.
