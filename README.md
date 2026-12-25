# internal.ardis.lu

My landing page for internal services, heavily based on [homer](https://github.com/homer-dashboard/homer).

Code repository mirrors: [GitHub](https://github.com/ardislu/internal.ardis.lu), [Codeberg](https://codeberg.org/ardislu/internal.ardis.lu), [git.ardis.lu](https://git.ardis.lu/internal.ardis.lu)

## Setup

1. Clone the repo:

```
git clone https://github.com/ardislu/internal.ardis.lu
cd internal.ardis.lu
```

2. Create `.env` and `public/config.json`:

```
cp .env.example .env
cp config.example.json public/config.json
```

3. Set `SITE_HOST` in `.env` to the hostname.
    - Caddy expects a TLS certificate in `/etc/ssl/certs/$SITE_HOST.crt` and key in `/etc/ssl/private/$SITE_HOST.key`.

4. Start it up:

```
docker compose up -d
```

## Updating content

1. Edit `public/config.json` to set the content.
    - Set a service's `quick` to its position in Quick Access, starting at 1.
    - Add badges to a service with `"tags": ["public", "deprecated"]`. Supported tags are `offline`, `public`, and `deprecated`.

2. Restart:

```
docker compose restart
```

## Optimizing assets

### Fonts

Subset the shipped font files to only characters required by the page. The script will read `config.json` and create new subset font files from the full character sets located in `/fonts`.

```
npm ci --prefix fonts
node fonts/subset.js
```

### Images

After updating PNG or SVG files, optimize them:

```
oxipng -o max --strip safe -Z public/*.png
svgo --multipass --precision 5 public/logo.svg
```

See:
- [oxipng](https://github.com/oxipng/oxipng)
- [svgo](https://github.com/svg/svgo)

## Cache

Increment `cacheName` in `public/sw.js` only when the page, scripts, styles, manifest, fonts, or icons change.

Updates to `config.json` only do *not* require a `cacheName` bump.
