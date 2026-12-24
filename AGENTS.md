# Development

Target only the latest Chromium release on desktop and mobile. Do not add polyfills or compatibility code for older versions or other browsers.

For local testing, run `python -m http.server 8765 --bind 127.0.0.1 --directory public` and open http://127.0.0.1:8765/.

Type-check the page and service worker separately because they use different browser globals.

```sh
tsc --noEmit --allowJs --checkJs --strict --noUncheckedIndexedAccess --target esnext --module esnext --lib esnext,dom,dom.iterable public/app.js
tsc --noEmit --allowJs --checkJs --strict --noUncheckedIndexedAccess --target esnext --module esnext --lib esnext,webworker public/sw.js
```
