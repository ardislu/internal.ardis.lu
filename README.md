# internal.ardis.lu

My landing page for internal services, heavily based on [homer](https://github.com/homer-dashboard/homer).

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

3. Set `SITE_HOST` in `.env` to the hostname. Caddy expects the TLS certificate in `/etc/ssl/certs/<hostname>.crt` and key in `/etc/ssl/private/<hostname>.key`.

4. Start it up:

```
docker compose up -d
```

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

Caddy lets browsers cache `config.json` for 24 hours and static files for a year. Config changes need no version bump. Offline clients use the last cached config.

Increment `cacheName` in `public/sw.js` when the page, scripts, styles, manifest, fonts or icons change. The service worker revalidates all files on installation and serves static files from its cache until the version changes.
