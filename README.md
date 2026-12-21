# HFlix — Personal cinema

Original responsive, single-page HTML/CSS/JavaScript app. No build step, npm dependencies, accounts, or exposed API credentials. Use only with content you are authorized to stream.

## Deploy to GitHub Pages

1. Extract this ZIP; upload the **extracted files** (including `index.html`, `css/`, `js/`, `assets/`, and `.nojekyll`) into your repository root.
2. In GitHub, open **Settings → Pages → Build and deployment → Deploy from a branch**.
3. Choose your repository branch (usually `main`) and `/ (root)`, then Save.
4. Open the Pages URL. Hash routes such as `#explore` and `#watch/tv/123/1/2` deliberately avoid GitHub Pages 404s.

Your existing Cloudflare Worker is configured in `js/config.js`. Its live `/3` routes were verified against trending, search, discovery, genres, movie details and television seasons using the GitHub Pages origin `https://hasibfy37.github.io`. If you use a different Pages domain or local host, add that exact **origin** to the Worker's allowed CORS configuration. The tested Worker returned 403 for localhost. Do not add API keys to any frontend file.

### Local preview

Use a local HTTP server, not file://:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000. If the Worker blocks localhost, add the local origin in its CORS allowlist or use your deployed Pages URL. An initial metadata snapshot (live TMDB public results captured on 2026-12-21) provides a limited offline fallback; search and episode details still require the Worker unless previously cached. The live API always takes priority when cached results expire. The homepage is not hard-coded.

## Features and behavior

- **Home:** dynamic trending movie/TV data, rotating cinematic hero with pause/controls, top recommendations, critically acclaimed, anime and genre shelves, resume history, recommendation refresh.
- **Explore:** live paginated TMDB discovery, genre/year/content filters, popularity/rating/date/title sorts, and Load More.
- **Search:** debounced live results for movie/TV/anime and filtered results with sorting across loaded pages. More results may be loaded as needed. Anime searches and discovery include Japanese animated movies and TV series.
- **Watch:** dedicated hash-routed screen, never a modal. TV season picker, actual episode list, air dates, TMDB rating, previous/next (including adjacent seasons), direct episode navigation, responsive embedded player, provider selector, fullscreen and external player links. Clicking Start playback records the title; opening a poster alone does not.
- **History:** local-only movie, series and anime history with last opened season/episode, provider, date, resume and individual/all delete. Exact timestamps are provider-controlled because cross-origin embeds do not expose playback position to HFlix.
- **Help:** walkthroughs, FAQs, troubleshooting and attribution.
- **Accessibility:** labeled controls, semantic navigation, skip link, keyboard focus rings, reduced-motion support, lazy loading, image fallback, safe-area mobile layout. History is isolated to each browser/device.

## Providers

The main VidSrc.mov player URL scheme follows the provider's published documentation. VidSrc.to, VidSrc.cc and 2Embed have configurable alternative iframe adapters; domain availability and permissions may change. VidSpeed publicly reports its API disabled, so its button is disabled until valid HTTPS templates are entered in config.js. Templates may include `{id}`, `{season}`, and `{episode}`. Provider availability, ads, geographic restrictions, autoplay, video quality and full-screen behavior depend on the external host. HFlix uses sandboxed iframes to restrict popups and top-level navigation; some embeds may refuse sandboxing. The external player link is available as a user-initiated fallback. We have not opened or tested third-party copyrighted video streams.

## Genuine IMDb ratings

TMDB's `vote_average` is **TMDB**, not IMDb. The existing Worker returns TMDB ratings and IMDb IDs; no IMDb rating endpoint was found. IMDb scores are deliberately shown as **—** rather than using TMDB values mislabeled IMDb. The watch screen links to the IMDb title using real external IDs where available. Configure a legitimate backend provider to supply IMDb scores if desired:

```js
// Public configuration only, not a secret:
IMDB_RATING_PATH: "/ratings/imdb/{imdbId}"
```

The path must be served by your existing Worker and accept public IMDb title / episode IDs; return JSON such as `{"imdbRating":"8.8"}`. Store any authorized provider key in Cloudflare Worker secrets. When enabled, HFlix retrieves genuine ratings on visible poster cards, the hero, title details and episode lists. The UI treats absent scores as unavailable.

## Configuration

- `API_BASE_URL`: your Cloudflare Worker origin.
- `API_PREFIX`: verified `/3` TMDB proxy path.
- `CACHE_TTL`: local metadata expiry in milliseconds (default 30 minutes).
- `AUTOPLAY`: load provider iframe immediately on watch pages. Actual playback is controlled by browser/provider. Playback continues automatically across selected episodes once started.
- `IMDB_RATING_PATH`: optional genuine rating proxy; blank by default.
- `VIDSPEED_MOVIE_URL`, `VIDSPEED_TV_URL`: optional embed templates.

If the TMDB credential shared in a conversation is still active, rotate it in TMDB and update the private Worker secret. HFlix never includes the credential in HTML, JavaScript, or requests from the browser.

## File layout

```
index.html
.nojekyll
css/style.css
js/config.js
js/app.js
assets/logo.svg
assets/icons.svg
assets/fallback.svg
assets/catalog-cache.json
README.md
```

Metadata and images provided by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB. HFlix is not affiliated with IMDb or any external player service.

## Validation

The Worker metadata routes were checked live; Chromium smoke tests with the captured live API responses and mock player iframes passed home, hero controls, catalog filtering and pagination, live search, movie and series routes, provider switching, season and episode transitions, history persistence, deletion, player cleanup, and mobile layout without JavaScript exceptions. External streaming availability and browser-specific player restrictions are not guaranteed.
