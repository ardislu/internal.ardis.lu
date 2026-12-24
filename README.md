# internal.ardis.lu

My landing page for internal services, heavily based on [homer](https://github.com/homer-dashboard/homer).

## Setup

Create `public/config.json` from `config.example.json`, then start the server.

```sh
python -m http.server 8765 --bind 127.0.0.1 --directory public
```

Open http://127.0.0.1:8765/.

## Updating content

Edit `public/config.json` as required to set the cards on the landing page.
  - Set a service's `quick` to its position in Quick Access, starting at 1.
  - Add badges to a service with `"tags": ["public", "deprecated"]`. Supported tags are `offline`, `public`, and `deprecated`.

## Optimizing Assets

### Fonts

Subset the shipped font files to only characters required by the page. The script will read `config.json` and create new subset font files from the full character sets located in `/fonts`.

```sh
npm ci --prefix fonts
node fonts/subset.js
```

### Images

After replacing icons, optimize them:

```sh
oxipng -o max --strip safe -Z public/*.png
svgo --multipass --precision 5 public/logo.svg
```

See:
- [oxipng](https://github.com/oxipng/oxipng)
- [svgo](https://github.com/svg/svgo)

## Cache

Increment `cacheName` in `public/sw.js` when fonts or icons change. The service worker serves these files from cache and checks the network first for the page, scripts, styles, manifest and config.
