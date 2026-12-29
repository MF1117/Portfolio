(function () {
  var box = document.getElementById("term");
  if (!box) return;
  var out = document.getElementById("termOut");
  var form = document.getElementById("termForm");
  var input = document.getElementById("termIn");
  var btn = document.getElementById("termBtn");
  var closeBtn = document.getElementById("termClose");
  var chips = document.getElementById("termChips");

  var user = String(CONFIG.displayName || "me").toLowerCase().replace(/\s+/g, "");
  var prompt = user + "@portfolio";
  document.getElementById("termTitle").textContent = prompt + ": ~";

  var hist = [], hi = 0, n = 0, greeted = false;

  function esc(s) { return escapeHtml(s); }
  function link(url, label) {
    if (!/^https?:\/\//i.test(url)) return esc(label || url);
    return '<a href="' + escapeAttr(url) + '" target="_blank" rel="noopener">' + esc(label || url) + "</a>";
  }

  function say(html, cls) {
    var d = document.createElement("div");
    d.className = "tl" + (cls ? " " + cls : "");
    d.style.setProperty("--n", n++);
    d.innerHTML = html === "" ? "&nbsp;" : html;
    out.appendChild(d);
  }
  function row(k, v) { say('<span class="k">' + esc(k) + '</span><span class="d">' + v + "</span>", "row"); }
  function bottom() { out.scrollTop = out.scrollHeight; }

  var C = {};

  C.help = function () {
    say("things you can type:");
    row("about", "a bit about me");
    row("projects", "stuff i've built");
    row("certs", "my aws certificates");
    row("contact", "where to find me");
    row("theme", "day | night");
    row("season", "spring | summer | autumn | winter");
    row("music", "play | pause | next");
    row("lite", "lite on / off, turns heavy effects down");
    row("clear", "wipe the screen");
  };

  C.about = function () {
    say(esc(CONFIG.bio));
    say("");
    var projects = CONFIG.work.filter(function (w) { return w.type === "project"; }).length;
    var certs = CONFIG.certificateCount != null ? CONFIG.certificateCount : CONFIG.work.filter(function (w) { return w.type === "cert"; }).length;
    row("age", String(getAge(CONFIG.birthDate)));
    row("projects", String(projects));
    row("certificates", String(certs));
  };

  C.projects = function () {
    var list = CONFIG.work.filter(function (w) { return w.type === "project"; });
    if (!list.length) { say("nothing here yet."); return; }
    list.forEach(function (p, idx) {
      if (idx) say("");
      say('<span class="k">▸ ' + esc(p.title) + "</span>" + (p.status ? ' <span class="d">[' + esc(p.status) + "]</span>" : ""));
      say(esc(p.description));
      if (p.tags && p.tags.length) say('<span class="d">' + esc(p.tags.join(", ")) + "</span>");
      if (p.link) say("→ " + link(p.link, p.linkLabel || p.link));
    });
  };

  C.certs = function () {
    var count = CONFIG.certificateCount != null ? CONFIG.certificateCount : CONFIG.work.filter(function (w) { return w.type === "cert"; }).length;
    var wall = CONFIG.work.filter(function (w) { return w.wall; })[0];
    say('<span class="k">' + count + " certificates earned</span>");
    if (wall && wall.description) say(esc(wall.description));
    if (CONFIG.certificatesUrl) say("→ " + link(CONFIG.certificatesUrl, "open the certificate wall"));
  };

  C.contact = function () {
    if (!CONFIG.contacts.length) { say("no contact info yet."); return; }
    CONFIG.contacts.forEach(function (c) {
      row(c.label.toLowerCase(), c.url ? link(c.url, c.value) : esc(c.value));
    });
  };

  C.whoami = function () { say(esc(CONFIG.displayName) + " — " + esc(CONFIG.role)); };
  C.ls = function () { say('<span class="k">about  projects  certs  contact</span>'); };
  C.date = function () { say(esc(new Date().toString())); };
  C.echo = function (a) { say(esc(a.join(" "))); };
  C.clear = function () { out.innerHTML = ""; };
  C.lite = function (a) {
    var on = (a[0] || "").toLowerCase();
    if (on === "off") { Perf.disable(); say("lite mode off"); }
    else { Perf.enable(); say("lite mode on, effects turned down"); }
  };
  C.exit = function () { close(); };

  C.theme = function (a) {
    var cur = Look.get().theme, want = (a[0] || "").toLowerCase();
    if (want === "toggle") want = cur === "day" ? "night" : "day";
    if (!want) { say("theme is " + cur + "  (try: theme " + (cur === "day" ? "night" : "day") + ")"); return; }
    if (!Look.setTheme(want)) { say('<span class="err">theme: expected day or night</span>'); return; }
    say("theme → " + want);
  };

  C.season = function (a) {
    var cur = Look.get().season, want = (a[0] || "").toLowerCase();
    if (!want) { say("season is " + cur + "  (spring | summer | autumn | winter)"); return; }
    if (!Look.setSeason(want)) { say('<span class="err">season: expected spring, summer, autumn or winter</span>'); return; }
    say("season → " + want);
  };

  C.music = function (a) {
    if (!Player.ok) { say("no music set up."); return; }
    var act = (a[0] || "").toLowerCase();
    if (act === "play") Player.play();
    else if (act === "pause" || act === "stop") Player.pause();
    else if (act === "next") Player.next();
    else if (act === "prev") Player.prev();
    var t = Player.info();
    var state = act === "play" ? "playing" : (act === "pause" || act === "stop") ? "paused" : (t.playing ? "playing" : "paused");
    say((state === "playing" ? "▶ " : "❚❚ ") + esc(t.title) + (t.artist ? ' <span class="d">— ' + esc(t.artist) + "</span>" : ""));
    if (!act) say('<span class="d">music play | pause | next</span>');
  };

  C.sudo = function () { say('<span class="err">nice try. you are not in the sudoers file.</span>'); };
  C.rm = function () { say('<span class="err">permission denied</span> <span class="d">(the vines would just grow back)</span>'); };
  C.cd = function () { say("nowhere to go, it's a one page site."); };
  C.vim = function () { say("you can't leave."); };

  var names = Object.keys(C);

  function run(raw) {
    var text = raw.trim();
    n = 0;
    say('<span class="ps">' + esc(prompt) + ':~$</span> ' + esc(text));
    if (!text) { bottom(); return; }
    hist.push(text); hi = hist.length;
    var parts = text.split(/\s+/), cmd = parts[0].toLowerCase();
    if (cmd === "clear") { C.clear(); return; }
    if (Object.prototype.hasOwnProperty.call(C, cmd)) C[cmd](parts.slice(1));
    else { say('<span class="err">command not found: ' + esc(cmd) + "</span>"); say('try <span class="k">help</span>'); }
    bottom();
  }

  function open() {
    box.classList.add("open");
    btn.setAttribute("aria-pressed", "true");
    if (!greeted) {
      greeted = true; n = 0;
      say('<span class="k">hey, i\'m ' + esc(CONFIG.displayName) + ".</span>");
      say('type <span class="k">help</span> to see what you can do, or tap one below.');
    }
    setTimeout(function () { input.focus({ preventScroll: true }); }, 60);
  }
  function close() {
    box.classList.remove("open");
    btn.setAttribute("aria-pressed", "false");
    input.blur();
  }
  function toggle() { if (box.classList.contains("open")) close(); else open(); }

  ["help", "about", "projects", "certs", "contact"].forEach(function (c) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "tchip"; b.textContent = c;
    b.addEventListener("click", function () { run(c); input.focus({ preventScroll: true }); });
    chips.appendChild(b);
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    run(input.value);
    input.value = "";
  });

  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (hi > 0) input.value = hist[--hi];
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (hi < hist.length - 1) input.value = hist[++hi];
      else { hi = hist.length; input.value = ""; }
    } else if (e.key === "Tab") {
      e.preventDefault();
      var v = input.value.toLowerCase();
      if (!v || v.indexOf(" ") > -1) return;
      var m = names.filter(function (x) { return x.indexOf(v) === 0; });
      if (m.length === 1) input.value = m[0] + " ";
    } else if (e.key === "Escape") {
      close();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
      e.preventDefault(); C.clear();
    }
  });

  btn.addEventListener("click", toggle);
  closeBtn.addEventListener("click", close);
  box.addEventListener("click", function (e) { if (e.target === out) input.focus({ preventScroll: true }); });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "`" || !entered || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    e.preventDefault(); toggle();
  });
})();
