// Applies the listener's saved accessibility choices before the page paints (no flash).
// Loaded in the <head> of every page. Settings are saved from profile.html.
(function () {
  try {
    var prefs = JSON.parse(localStorage.getItem("rhythm-haven-prefs") || "{}");
    var root = document.documentElement;
    if (prefs.text) root.setAttribute("data-text", prefs.text);       // "large" or "xlarge"
    if (prefs.contrast) root.setAttribute("data-contrast", "high");   // high-contrast colours
  } catch (error) {
    /* Storage blocked: the page simply uses the default look. */
  }
})();
