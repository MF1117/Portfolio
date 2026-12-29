(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem("lite"); } catch (e) {}
  if (saved === "1") enable();

  function enable() {
    root.classList.add("lite");
    if (window.WallFps) WallFps(24);
    try { localStorage.setItem("lite", "1"); } catch (e) {}
  }

  function sample(ms, cb) {
    var n = 0, t0 = 0;
    function tick(t) {
      if (!t0) t0 = t;
      n++;
      if (t - t0 < ms) requestAnimationFrame(tick);
      else cb(n / ((t - t0) / 1000));
    }
    requestAnimationFrame(tick);
  }

  function check(tries) {
    sample(1500, function (fps) {
      if (document.hidden) return;
      if (fps < 40) {
        if (tries > 0) setTimeout(function () { check(tries - 1); }, 800);
        else enable();
      }
    });
  }

  function start() {
    if (root.classList.contains("lite")) return;
    var iv = setInterval(function () {
      if (document.body.classList.contains("entered")) {
        clearInterval(iv);
        setTimeout(function () { check(1); }, 2500);
      }
    }, 400);
  }
  window.Perf = { enable: enable, disable: function () { root.classList.remove("lite"); if (window.WallFps) WallFps(30); try { localStorage.removeItem("lite"); } catch (e) {} } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
