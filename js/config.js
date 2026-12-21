/* Public configuration only. Never add a TMDB API key, bearer token or private credential here. */
window.HFLIX_CONFIG = {
  API_BASE_URL: "https://hflix-worker.hasibfy37.workers.dev",
  API_PREFIX: "/3",
  // Optional server-side endpoint on your worker, e.g. "/ratings/imdb/{imdbId}".
  // Must return an IMDb score as imdbRating, imdb_rating or rating (0–10).
  IMDB_RATING_PATH: "",
  // VidSpeed's public API currently says "API disabled". Add authorized embed templates if available.
  VIDSPEED_MOVIE_URL: "",
  VIDSPEED_TV_URL: "",
  AUTOPLAY: false,
  CACHE_TTL: 30 * 60 * 1000
};
