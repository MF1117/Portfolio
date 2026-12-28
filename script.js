var root = document.documentElement;

function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function escapeAttr(str) { return escapeHtml(str); }

function getAge(birthDateStr) {
  var birth = new Date(birthDateStr);
  var now = new Date();
  var age = now.getFullYear() - birth.getFullYear();
  var had = now.getMonth() > birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() >= birth.getDate());
  if (!had) age--;
  return age;
}

var shownName = null;
function setHeroName(name) {
  if (!name || name === shownName) return;
  shownName = name;
  var h = document.getElementById("heroName");
  h.setAttribute("aria-label", name);
  h.innerHTML = Array.from(name).map(function (c, i) {
    return '<span class="ch" aria-hidden="true" style="--i:' + i + '">' + escapeHtml(c) + "</span>";
  }).join("");
  document.title = name;
}

var STATUS_LABELS = { online: "Online", idle: "Idle", dnd: "Do Not Disturb", offline: "Offline" };

function buildAvatarUrl(u) {
  if (!u) return null;
  if (u.avatar) return "https://cdn.discordapp.com/avatars/" + u.id + "/" + u.avatar + ".png?size=128";
  return "https://cdn.discordapp.com/embed/avatars/0.png";
}

async function fetchPresence(discordId) {
  var dot = document.querySelector(".status-dot");
  var img = document.querySelector(".avatar-wrap img");
  var pill = document.getElementById("statusPill");

  if (!discordId) { if (pill) pill.textContent = "Discord not connected"; return; }

  try {
    var res = await fetch("https://api.lanyard.rest/v1/users/" + discordId);
    var json = await res.json();
    if (!json.success) throw new Error("lanyard: not found");
    var data = json.data;
    var status = data.discord_status || "offline";

    if (dot) { dot.classList.remove("online", "idle", "dnd", "offline"); dot.classList.add(status); }
    if (pill) pill.textContent = STATUS_LABELS[status] || status;
    if (img) img.src = buildAvatarUrl(data.discord_user);
    updateNowPlaying(data);
  } catch (e) {
    if (pill) pill.textContent = "Status unavailable";
  }
}

function updateNowPlaying(data) {
  var card = document.getElementById("nowPlaying");
  if (!card) return;
  if (data.listening_to_spotify && data.spotify) {
    var sp = data.spotify;
    document.getElementById("npArt").src = sp.album_art_url || "";
    document.getElementById("npSong").textContent = sp.song || "";
    document.getElementById("npArtist").textContent = sp.artist || "";
    card.href = sp.track_id ? "https://open.spotify.com/track/" + sp.track_id : "#";
    card.classList.add("show");
  } else {
    card.classList.remove("show");
  }
}

function renderHero() {
  setHeroName(CONFIG.displayName);
  document.getElementById("heroRole").textContent = CONFIG.role;
  fetchPresence(CONFIG.discordId);
}

var media = { video: null, hasVideo: false };

function initMedia() {
  var video = document.getElementById("pageBgVideo");
  var pageBg = document.getElementById("pageBg");
  media.video = video;

  var url = CONFIG.bannerUrl;
  var isVideo = !!url && /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);

  if (url && isVideo) {
    media.hasVideo = true;
    video.muted = true;
    video.src = url;
    video.addEventListener("error", function () {
      video.style.display = "none"; media.hasVideo = false;
    });
    video.play().catch(function () {});
  } else {
    video.style.display = "none";
    if (url) {
      var img = new Image();
      img.onload = function () {
        pageBg.style.backgroundImage = 'url("' + url + '")';
        pageBg.style.backgroundSize = "cover";
        pageBg.style.backgroundPosition = "center";
      };
      img.src = url;
    }
  }
}

function startMedia() {
  root.classList.add("entered-once");
  if (media.hasVideo) {
    media.video.muted = !CONFIG.videoSound;
    media.video.play().catch(function () {});
  }
  if (window.Player) Player.start();
}

function renderAbout() {
  document.getElementById("bioText").textContent = CONFIG.bio;
  var age = getAge(CONFIG.birthDate);
  var projectCount = CONFIG.work.filter(function (w) { return w.type === "project"; }).length;
  var certCount = CONFIG.certificateCount != null
    ? CONFIG.certificateCount
    : CONFIG.work.filter(function (w) { return w.type === "cert"; }).length;
  var stats = [
    { num: age, label: "Age" },
    { num: projectCount, label: projectCount === 1 ? "Project" : "Projects" },
    { num: certCount, label: certCount === 1 ? "Certificate" : "Certificates" }
  ];
  document.getElementById("statRow").innerHTML = stats.map(function (s) {
    return '<div class="stat"><span class="stat-num">' + s.num + '</span><span class="stat-label">' + s.label + "</span></div>";
  }).join("");
}

function renderCards() {
  var wrap = document.getElementById("cards");
  if (!CONFIG.work.length) {
    wrap.innerHTML = '<p style="color:var(--text-muted)">Nothing logged yet.</p>';
    return;
  }
  wrap.innerHTML = CONFIG.work.map(function (item) {
    var hasLink = !!item.link;
    var isProject = item.type === "project";
    return '<div class="card' + (item.wall ? " wall" : "") + '">' +
      '<div class="card-top">' +
        '<span class="type-badge ' + (isProject ? "project" : "certificate") + '">' + (isProject ? "Project" : "Certificates") + "</span>" +
        (item.status ? '<span class="card-status">' + escapeHtml(item.status) + "</span>" : "") +
      "</div>" +
      '<h3 class="card-title">' + escapeHtml(item.title) + "</h3>" +
      '<p class="card-desc">' + escapeHtml(item.description) + "</p>" +
      (item.tags && item.tags.length ? '<div class="card-tags">' + item.tags.map(function (t) { return '<span class="tag">' + escapeHtml(t) + "</span>"; }).join("") + "</div>" : "") +
      (hasLink
        ? '<a class="card-link" href="' + escapeAttr(item.link) + '" target="_blank" rel="noopener">' + escapeHtml(item.linkLabel || "View") + "</a>"
        : '<span class="card-link disabled">No link yet</span>') +
    "</div>";
  }).join("");
}

var GITHUB_ICON = '<svg width="17" height="17" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';
var DISCORD_ICON = '<svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M2 3.5h12v7.5H6.5L4 13.5v-2.5H2z"/></svg>';
var MAIL_ICON = '<svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.5" y="3" width="13" height="10" rx="1.5"/><path d="M2 4l6 5 6-5"/></svg>';
var LINK_ICON = '<svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6.5 9.5 9.5 6.5M5 11 3.5 12.5a2 2 0 1 1-2.8-2.8L2.5 8m6-3 1.5-1.5a2 2 0 1 1 2.8 2.8L11.5 8"/></svg>';

function iconFor(label) {
  var l = label.toLowerCase();
  if (l === "github") return GITHUB_ICON;
  if (l === "discord") return DISCORD_ICON;
  if (l === "email") return MAIL_ICON;
  return LINK_ICON;
}

function renderContact() {
  var panel = document.getElementById("contactPanel");
  if (!CONFIG.contacts.length) {
    panel.innerHTML = '<p style="color:var(--text-muted); margin:0;">No contact methods listed yet.</p>';
    return;
  }
  panel.innerHTML = CONFIG.contacts.map(function (c) {
    return '<div class="contact-item">' + iconFor(c.label) +
      (c.url ? '<a href="' + escapeAttr(c.url) + '" target="_blank" rel="noopener">' + escapeHtml(c.value) + "</a>" : "<span>" + escapeHtml(c.value) + "</span>") +
    "</div>";
  }).join("");
}

function renderFooter() {
  document.getElementById("footerLine").textContent = "built by " + CONFIG.displayName + " · status synced live via Discord";
}

var pageVinesSvg, introVinesSvg;
var R = function (a, b) { return FX.rand(a, b); };

function buildPageVines() {
  var W = window.innerWidth, small = W < 560, h = small ? 220 : 290, strands = [];
  strands.push({ x: -30, y: small ? 4 : 8, heading: 1.5, len: W + 70, grav: "none", hold: 0.06, drift: 0.012, wob: 0.02,
    w: small ? 8 : 12, delay: 0, bloom: 0.85, speed: 420, gap: small ? 95 : 82, branchy: 1, sway: 0.1 });
  if (!small) strands.push({ x: W + 30, y: 22, heading: 178, len: W * 0.5, grav: "none", hold: 0.06, drift: 0.012, wob: 0.02,
    w: 7, delay: 0.4, bloom: 0.8, speed: 380, gap: 90, branchy: 1, sway: 0.1, blur: 1.1 });
  FX.buildVines(pageVinesSvg, W, h, strands);
}

function buildIntroVines() {
  var W = window.innerWidth, H = window.innerHeight, small = W < 600, strands = [];
  strands.push({ x: -14, y: -14, heading: small ? 62 : 30, len: small ? H * 0.8 : W * 0.6, grav: "down", pk: 0.012,
    w: small ? 8 : 11, delay: 0.25, bloom: 0.9, speed: 220, branchy: 0.75, sway: 0.4 });
  strands.push({ x: W + 14, y: H + 14, heading: small ? -118 : 210, len: small ? H * 0.7 : W * 0.55, grav: "up", pk: 0.012,
    w: small ? 8 : 10, delay: 0.9, bloom: 0.9, speed: 220, branchy: 0.75, sway: 0.4 });
  var nt = small ? 2 : 5;
  for (var i = 0; i < nt; i++)
    strands.push({ x: (i + 0.5) * (W / nt) + R(-30, 30), y: -8, dir: 1, len: R(H * 0.14, H * 0.3), w: R(3.6, 5), delay: R(0.4, 1.8),
      bloom: 0.7, speed: 150, blur: 1.3 });
  FX.buildVines(introVinesSvg, W, H, strands);
  requestAnimationFrame(function () { requestAnimationFrame(function () { FX.growVines(introVinesSvg); }); });
}

var introTarget = "", introTyped = false, entered = false, introReady = false;

function makeMotes() {
  var box = document.getElementById("introMotes");
  var n = window.innerWidth < 600 ? 14 : 28, html = "";
  for (var i = 0; i < n; i++) {
    var sz = R(3, 7);
    html += '<span class="mote" style="left:' + R(0, 100).toFixed(1) + '%;top:' + R(55, 100).toFixed(1) + '%;width:' + sz.toFixed(1) +
      'px;height:' + sz.toFixed(1) + 'px;--md:' + R(10, 19).toFixed(1) + 's;--mo:-' + R(0, 16).toFixed(1) + 's;--mx:' + R(-70, 70).toFixed(0) + 'px"></span>';
  }
  box.innerHTML = html;
}

function typeIntroName() {
  var el = document.getElementById("introName");
  introTarget = introTarget || CONFIG.displayName;
  var i = 0;
  function step() {
    var full = introTarget;
    if (i <= full.length) { el.textContent = full.slice(0, i++); setTimeout(step, 95 + Math.random() * 80); }
    else introTyped = true;
  }
  setTimeout(step, 1500);
}

function runLoader() {
  var intro = document.getElementById("intro");
  var bar = document.getElementById("introBar"), msg = document.getElementById("introMsg");
  var msgs = [[0, "planting seeds…"], [0.3, "growing vines…"], [0.62, "blossoming…"], [0.92, "almost there…"]];
  var dur = FX.reduce ? 400 : 3000, t0 = null, last = -1;
  function tick(now) {
    if (t0 == null) t0 = now;
    var p = Math.min(1, (now - t0) / dur);
    var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    bar.style.transform = "scaleX(" + e.toFixed(3) + ")";
    for (var i = msgs.length - 1; i >= 0; i--) if (p >= msgs[i][0]) { if (i !== last) { msg.textContent = msgs[i][1]; last = i; } break; }
    if (p < 1) requestAnimationFrame(tick);
    else { introReady = true; intro.classList.add("ready"); }
  }
  setTimeout(function () { requestAnimationFrame(tick); }, FX.reduce ? 0 : 1300);
}

function enterSite(ev) {
  if (entered || !introReady) return;
  entered = true;
  var intro = document.getElementById("intro");
  var x = ev && ev.clientX != null ? ev.clientX : window.innerWidth / 2;
  var y = ev && ev.clientY != null ? ev.clientY : window.innerHeight / 2;

  intro.style.setProperty("--fx", x + "px");
  intro.style.setProperty("--fy", y + "px");
  intro.classList.add("flash");
  FX.burst(x, y, 80, 1.25);
  FX.gust(320, 3.2);
  startMedia();

  setTimeout(function () { intro.classList.add("open"); root.classList.remove("intro-active"); }, 120);
  setTimeout(function () { document.body.classList.add("entered"); startReveal(); }, 650);
  setTimeout(function () { FX.growVines(pageVinesSvg); }, 900);
  setTimeout(function () { intro.classList.add("gone"); }, 2300);
}

function skipIntro() {
  entered = true; introReady = true;
  document.getElementById("intro").classList.add("gone");
  root.classList.remove("intro-active");
  document.body.classList.add("entered");
  startMedia();
  FX.growVines(pageVinesSvg);
  startReveal();
}

function setupIntro() {
  var intro = document.getElementById("intro");
  if (CONFIG.intro === false) { skipIntro(); return; }
  root.classList.add("intro-active");
  if (CONFIG.introHint) document.getElementById("introHint").textContent = CONFIG.introHint;
  makeMotes();
  buildIntroVines();
  typeIntroName();
  runLoader();
  intro.addEventListener("click", enterSite);
  intro.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); enterSite(null); }
  });
  intro.focus({ preventScroll: true });
}

function startReveal() {
  var items = Array.from(document.querySelectorAll(".reveal"));
  if (!("IntersectionObserver" in window)) { items.forEach(function (e) { e.classList.add("in"); }); return; }
  var order = 0;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.style.transitionDelay = (order++ % 4) * 110 + "ms";
      en.target.classList.add("in");
      io.unobserve(en.target);
      setTimeout(function () { order = 0; }, 400);
    });
  }, { threshold: 0.12 });
  items.forEach(function (e) { io.observe(e); });
}

function setupInteractions() {
  document.addEventListener("pointermove", function (e) {
    var t = e.target.closest && e.target.closest(".hero, .panel, .card");
    if (!t) return;
    var r = t.getBoundingClientRect();
    t.style.setProperty("--mx", (e.clientX - r.left) + "px");
    t.style.setProperty("--my", (e.clientY - r.top) + "px");
  });
  document.addEventListener("click", function (e) {
    if (!entered || e.target.closest("#intro, .ui")) return;
    FX.burst(e.clientX, e.clientY, 8);
  });
  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      buildPageVines();
      if (entered) FX.growVines(pageVinesSvg);
    }, 250);
  });
}

pageVinesSvg = document.getElementById("pageVines");
introVinesSvg = document.getElementById("introVines");

renderHero();
renderAbout();
renderCards();
renderContact();
renderFooter();
initMedia();
buildPageVines();
FX.startPetals();
setupInteractions();
setupIntro();

if (CONFIG.discordId) {
  setInterval(function () { fetchPresence(CONFIG.discordId); }, 20000);
}
