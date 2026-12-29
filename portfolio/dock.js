(function () {
  var dock = document.getElementById("dock");
  var inner = document.getElementById("dockIn");
  if (!dock) return;

  var SHIELD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 4.5 5.6v5.7c0 4.6 3.1 8.1 7.5 9.9 4.4-1.8 7.5-5.3 7.5-9.9V5.6Z"/><path d="m8.8 12.1 2.4 2.4 4.2-4.5"/></svg>';
  var NOTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>';
  var CAN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7h14l-1.2 13a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8Z"/><path d="M3.5 7h17M9.5 7V4.5h5V7M10 11v6M14 11v6"/></svg>';

  function find(label) {
    var l = label.toLowerCase();
    return CONFIG.contacts.filter(function (c) { return c.label.toLowerCase() === l; })[0];
  }

  function setLink(id, icon, url) {
    var a = document.getElementById(id);
    if (!a) return;
    a.innerHTML = icon;
    if (url) a.href = url; else a.style.display = "none";
  }

  var gh = find("github"), dc = find("discord");
  var firstProject = CONFIG.work.filter(function (w) { return w.type === "project" && w.link; })[0];
  setLink("dkGithub", GITHUB_ICON, gh && gh.url);
  setLink("dkDiscord", DISCORD_ICON, dc && dc.url);
  setLink("dkCerts", SHIELD, CONFIG.certificatesUrl);
  setLink("dkRepo", CODE_ICON, firstProject && firstProject.link);
  document.getElementById("dkMusic").innerHTML = NOTE;
  document.getElementById("dkTrash").innerHTML = CAN;

  var music = document.getElementById("dkMusic");
  var player = document.getElementById("player");
  if (!window.Player || !Player.ok) music.style.display = "none";
  music.addEventListener("click", function () { Player.toggle(); });
  function syncMusic() { music.classList.toggle("on", player.classList.contains("playing")); }
  new MutationObserver(syncMusic).observe(player, { attributes: true, attributeFilter: ["class"] });
  syncMusic();

  var term = document.getElementById("termBtn");
  function syncTerm() { term.classList.toggle("on", term.getAttribute("aria-pressed") === "true"); }
  new MutationObserver(syncTerm).observe(term, { attributes: true, attributeFilter: ["aria-pressed"] });

  var trash = document.getElementById("dkTrash");
  trash.addEventListener("click", function () {
    trash.classList.remove("shake"); void trash.offsetWidth; trash.classList.add("shake");
    var r = trash.getBoundingClientRect();
    FX.burst(r.left + r.width / 2, r.top, 22, 0.8);
  });

  var items = Array.prototype.slice.call(inner.querySelectorAll(".dk"));
  var fine = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (fine && !FX.reduce) {
    var raf = 0, mouseX = null;
    function apply() {
      raf = 0;
      items.forEach(function (it) {
        var r = it.getBoundingClientRect();
        var base = it.offsetWidth;
        var cx = r.left + r.width / 2;
        var s = 1;
        if (mouseX != null) {
          var d = Math.abs(mouseX - cx);
          s = 1 + 0.62 * Math.exp(-Math.pow(d / 78, 2));
        }
        it.style.setProperty("--ds", s.toFixed(3));
      });
    }
    inner.addEventListener("pointermove", function (e) {
      mouseX = e.clientX;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    inner.addEventListener("pointerleave", function () {
      mouseX = null;
      if (!raf) raf = requestAnimationFrame(apply);
    });
  }
})();
