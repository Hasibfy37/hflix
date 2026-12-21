# HFlix 2.0 — GitHub Pages edition

A freshly rebuilt, dependency-free, responsive HTML/CSS/JavaScript web app. It is a personal discovery and viewing interface, not a video host. Only use sources and content you have authorization to view.

## Upgrade your existing GitHub Pages site

1. Unzip this package. Upload all the extracted files and folders into the root of your existing HFlix repository, replacing the old files when asked. Ensure index.html is at the repository root rather than inside another nested folder.
2. Keep GitHub **Settings > Pages > Deploy from a branch > main > / (root)**.
3. Commit and allow GitHub Pages to redeploy. Open your existing Pages URL and reload. If your browser has cached the old JavaScript, use a hard refresh or clear only the page cache (not site storage if you want to preserve history).
4. Navigate to Settings. Save your preferences, then revisit a title and choose a trusted authorized player.

The existing TMDB Worker is already configured in js/config.js. Its /3 metadata routes were checked live with your GitHub Pages origin. If you change your Pages domain or test locally, ensure the Worker CORS allowlist includes that exact origin. Localhost may not be allowed by your current Worker. Do not place a TMDB key inside the frontend.

## Playback modes — the sandbox error

The previous version always set an iframe sandbox attribute. The screenshot showed a provider explicitly refusing such a frame.

- **Compatibility (default):** the player is a standard cross-origin iframe, with no sandbox attribute. This addresses the specific sandbox attribute error. The app requests explicit Start playback on first use in a session. An external frame may show popups, ads or redirects, so only start a trusted provider when permitted to view its content.
- **Restricted (optional):** the iframe has restrictions that prevent many unwanted third-party actions, but a provider may reject it. Select Compatibility in Settings to resolve the particular sandbox refusal.
- Start/stop, provider switching, fullscreen, external player links and previous/next episode navigation are available.
- VidSrc.mov uses its published movie and TV iframe URL templates. VidSrc.to, VidSrc.cc and 2Embed are alternate adapters. Their availability and current compatibility are not guaranteed.
- VidSpeed and Custom are configurable HTTPS URL templates. Use only provider-approved embed templates with placeholders {id}, {season}, {episode}. VidSpeed is disabled until configured.
- External providers control video availability (including release dates, geographic restrictions, licensing), autoplay, advertisements, completion and playback position. This application cannot guarantee these. It does not bypass DRM or access controls.
- Where to watch links to TMDB's watch-provider page.

## OMDb and IMDb ratings

Open **Settings > IMDb ratings · OMDb**. Obtain your own authorized key from https://www.omdbapi.com/apikey.aspx, enter it, test connection, then Save settings. The key is stored only in your current browser session by default. Opt in to device storage if desired. Do not publish a key in the repo.

OMDb requests go over HTTPS and return genuine IMDb scores; missing values display a dash. Visible cards and episode rows use lazy rating requests with a concurrency cap; results are cached for up to a day to reduce API calls. Free plan limits still apply. TMDB ratings are separately labeled.

**Important:** Browser-stored keys are not true server secrets. They are accessible to the browser, developer tools and the OMDb requests. For a truly private key, add a rating endpoint to your existing Worker (keep your existing TMDB routes) and set the Worker secret OMDB_API_KEY. The optional Settings path must be e.g. /ratings/imdb/{imdbId}, returning JSON with imdbRating or rating. An example handler is below; integrate it into your existing Worker and preserve its origin allowlist, rather than replacing that Worker with this fragment.

```js
// Example inside the existing Worker's GET request handling,
// AFTER validating the Origin against your allowlist:
const match = new URL(request.url).pathname.match(/^\/ratings\/imdb\/(tt\d+)$/);
if (match) {
  if (!env.OMDB_API_KEY) return new Response("Rating service unavailable", {status: 503});
  const u = new URL("https://www.omdbapi.com/");
  u.searchParams.set("apikey", env.OMDB_API_KEY);
  u.searchParams.set("i", match[1]);
  const response = await fetch(u);
  const data = await response.json();
  return new Response(JSON.stringify({imdbRating: data.imdbRating || null}), {
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": request.headers.get("Origin"),
      "Vary": "Origin"
    }
  });
}
```

Only use the example after implementing your existing CORS validation, quota controls and authorization as appropriate. Do not reflect untrusted origins. A public GitHub Pages endpoint's URL is visible; protect quota at the Worker.

## Features
- Dynamic trending movie and series hero carousel, recommendations based on recent history and genres, refresh, acclaimed, anime shelves.
- Debounced title search, filter by type, genre and year, sorting, paginated discovery; anime includes Japanese animated movies and series. Search filters and combined anime sorting operate over loaded pages.
- Dedicated watch screen, responsive episodes, TMDB/IMDb score, episode release dates, current season selection, previous and next (including cross-season), canonical episode numbers.
- History for movies, series and anime with provider/date, resume last title/episode, delete individually or clear. Migrates previous HFlix v1 watch history when first opened. Exact playback timestamps are provider-dependent; cross-origin iframe progress is inaccessible to HFlix.
- My list, library JSON import/export (excludes OMDb credentials), cache clearing, settings reset, metadata and OMDb connection tests.
- Responsive safe area navigation, native smooth scrolling, lazy images, fallbacks, metadata cache, limited offline snapshot, accessible controls and reduced motion. Actual FPS depends on device and refresh rate.
- GitHub Pages hash routing, no build or installation needed, no third-party scripts in parent app.

## Local testing
Run `python3 -m http.server 8000` in the extracted folder. Visit http://localhost:8000. Local API requests may require allowing this origin on the Worker. The included snapshot is only used when live requests fail; it is not a static homepage.

## Validation
Metadata requests were checked against the existing Worker. Browser tests use real captured metadata, mock OMDb responses and mock provider iframes to verify compatibility/restricted attributes, navigation, and state. Real third-party video playback requires authorized live provider testing and cannot be guaranteed. No OMDb key was supplied, so actual user-key validity is untested.

This product uses the TMDB API but is not endorsed or certified by TMDB. Metadata and artwork remain the property of their respective owners.
