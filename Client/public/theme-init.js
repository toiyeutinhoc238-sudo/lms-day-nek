// Runs before the first paint, so a visitor who uses the dark theme never sees a white flash.
// Keep the theme names and colours in step with src/Helpers/theme.js.
(function () {
    var saved = null;
    try {
        saved = localStorage.getItem("theme");
    } catch {
        // storage is blocked: follow the system
    }
    var dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", dark ? "lms-dark" : "lms-light");
    var browserBar = document.querySelector('meta[name="theme-color"]');
    if (browserBar) browserBar.setAttribute("content", dark ? "#171a2f" : "#ffffff");
})();
