var Look = (function () {
  var SEASONS = FX.seasons;
  var NAMES = { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" };

  var svg = function (inner) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
  };
  var ICONS = {
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>'),
    moon: svg('<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/>'),
    spring: svg('<ellipse cx="12" cy="6.6" rx="3" ry="4.2"/><ellipse cx="12" cy="6.6" rx="3" ry="4.2" transform="rotate(72 12 12)"/><ellipse cx="12" cy="6.6" rx="3" ry="4.2" transform="rotate(144 12 12)"/><ellipse cx="12" cy="6.6" rx="3" ry="4.2" transform="rotate(216 12 12)"/><ellipse cx="12" cy="6.6" rx="3" ry="4.2" transform="rotate(288 12 12)"/><circle cx="12" cy="12" r="1.3"/>'),
    summer: svg('<circle cx="8" cy="17" r="3.3"/><circle cx="16.5" cy="16" r="3.3"/><path d="M8 13.7C9 8 11.5 5 14.5 3.5M16.5 12.7C16 8.5 15.4 6 14.5 3.5M14.5 3.5c2.2-.8 4.2-.3 5.5 1"/>'),
    autumn: svg('<path d="M4 20C4 10.5 10 4 20 4c0 10-6.5 16-16 16Z"/><path d="M4 20 14 10"/><path d="M9.5 14.5 9 10.5M12.5 11.5l-.2-3.6"/>'),
    winter: svg('<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="M9.6 4.4 12 6.6l2.4-2.2M9.6 19.6 12 17.4l2.4 2.2"/>'),
    term: svg('<path d="m4.5 7.5 4.5 4.5-4.5 4.5M12.5 17.5h7"/>')
  };

  var state = {
    theme: document.documentElement.getAttribute("data-theme") === "day" ? "day" : "night",
    season: SEASONS.indexOf(document.documentElement.getAttribute("data-season")) > -1 ? document.documentElement.getAttribute("data-season") : "spring"
  };

  var themeBtn = document.getElementById("themeBtn");
  var seasonBtns = Array.prototype.slice.call(document.querySelectorAll(".season-btn"));
  var meta = document.querySelector('meta[name="theme-color"]');
  var vineTimer;

  function save() {
    try { localStorage.setItem("look", JSON.stringify(state)); } catch (e) {}
  }

  function paint() {
    var r = document.documentElement;
    r.setAttribute("data-theme", state.theme);
    r.setAttribute("data-season", state.season);
    if (meta) meta.setAttribute("content", state.theme === "day" ? "#EEF4E1" : "#051312");
    if (themeBtn) {
      themeBtn.innerHTML = state.theme === "day" ? ICONS.sun : ICONS.moon;
      var to = state.theme === "day" ? "night" : "day";
      themeBtn.setAttribute("aria-label", "Switch to " + to);
      themeBtn.title = "Switch to " + to;
    }
    seasonBtns.forEach(function (b) {
      var on = b.getAttribute("data-season") === state.season;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function refreshVines() {
    if (typeof pageVinesSvg === "undefined") return;
    pageVinesSvg.style.opacity = "0";
    clearTimeout(vineTimer);
    vineTimer = setTimeout(function () {
      buildPageVines();
      FX.windTargets([pageVinesSvg]);
      if (entered) requestAnimationFrame(function () { requestAnimationFrame(function () { FX.growVines(pageVinesSvg); }); });
      pageVinesSvg.style.opacity = "";
    }, 380);
  }

  function setTheme(t) {
    if (t !== "day" && t !== "night") return false;
    if (t === state.theme) return true;
    state.theme = t;
    paint(); FX.setMode({ theme: t }); save();
    return true;
  }

  function setSeason(s) {
    if (SEASONS.indexOf(s) < 0) return false;
    if (s === state.season) return true;
    state.season = s;
    paint(); FX.setMode({ season: s }); refreshVines(); save();
    return true;
  }

  function nextSeason() { return setSeason(SEASONS[(SEASONS.indexOf(state.season) + 1) % SEASONS.length]); }

  if (themeBtn) themeBtn.addEventListener("click", function () { setTheme(state.theme === "day" ? "night" : "day"); });

  var collapsed = window.matchMedia ? matchMedia("(max-width: 560px)") : { matches: false };
  seasonBtns.forEach(function (b) {
    b.innerHTML = ICONS[b.getAttribute("data-season")];
    b.title = NAMES[b.getAttribute("data-season")];
    b.setAttribute("aria-label", NAMES[b.getAttribute("data-season")]);
    b.addEventListener("click", function () {
      if (collapsed.matches && b.classList.contains("on")) nextSeason();
      else setSeason(b.getAttribute("data-season"));
    });
  });
  var tb = document.getElementById("termBtn");
  if (tb) tb.innerHTML = ICONS.term;

  paint();
  FX.windTargets([pageVinesSvg]);

  var lastX = null, down = false, lastY = window.pageYOffset || 0;
  document.addEventListener("pointerdown", function () { down = true; });
  document.addEventListener("pointerup", function () { down = false; });
  document.addEventListener("pointercancel", function () { down = false; lastX = null; });
  document.addEventListener("pointermove", function (e) {
    if (!entered || FX.reduce) return;
    if (lastX != null) {
      var dx = e.clientX - lastX;
      if (dx) FX.pushWind(dx * 0.0012 * (down ? 2.4 : 1), down ? 1.8 : 0.9);
    }
    lastX = e.clientX;
  });
  window.addEventListener("scroll", function () {
    var y = window.pageYOffset || 0;
    if (entered && !FX.reduce) FX.pushWind((y - lastY) * -0.0009, 0.6);
    lastY = y;
  }, { passive: true });

  return {
    get: function () { return { theme: state.theme, season: state.season }; },
    setTheme: setTheme, setSeason: setSeason, seasons: SEASONS
  };
})();
