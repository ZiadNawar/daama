/* Pre-paint theme selection, mirroring the PMS next-themes setup
   (attribute="class", persisted preference, first-visit default dark). */
(function () {
  try {
    var param = new URLSearchParams(window.location.search).get("theme");
    var stored = window.localStorage.getItem("daama-theme");
    var pref = [param, stored].find(function (value) {
      return value === "light" || value === "dark" || value === "system";
    }) || "dark";
    var dark =
      pref === "dark" ||
      (pref === "system" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    if (dark) document.documentElement.classList.add("dark");
  } catch (e) {
    document.documentElement.classList.add("dark");
  }
})();
