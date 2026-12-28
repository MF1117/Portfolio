var Player = (function () {
  var tracks = (CONFIG.tracks && CONFIG.tracks.length)
    ? CONFIG.tracks
    : (CONFIG.bgAudio ? [{ src: CONFIG.bgAudio, title: "lofi", artist: "" }] : []);

  var box = document.getElementById("player");
  var audio = document.getElementById("bgAudio");
  var none = {
    start: function () {}, play: function () {}, pause: function () {},
    next: function () {}, prev: function () {}, toggle: function () {},
    info: function () { return null; }, ok: false
  };
  if (!box || !audio || !tracks.length) {
    if (box) box.style.display = "none";
    return none;
  }

  var playBtn = document.getElementById("plPlay");
  var prevBtn = document.getElementById("plPrev");
  var nextBtn = document.getElementById("plNext");
  var titleBox = document.getElementById("plTitleBox");
  var titleEl = document.getElementById("plTitle");
  var artistEl = document.getElementById("plArtist");
  var prog = document.getElementById("plProg");

  var PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>';
  var PREV = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h2v14H6zM19 5.6v12.8a.8.8 0 0 1-1.25.66L9.5 12.66a.8.8 0 0 1 0-1.32l8.25-5.4A.8.8 0 0 1 19 5.6Z"/></svg>';
  var NEXT = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.6v12.8a.8.8 0 0 0 1.25.66l8.25-5.4a.8.8 0 0 0 0-1.32L6.25 5.94A.8.8 0 0 0 5 5.6Z"/></svg>';

  var vol = CONFIG.bgVolume == null ? 0.4 : CONFIG.bgVolume;
  var i = 0, playing = false, wanted = true, loaded = false, fadeT;

  audio.loop = tracks.length === 1;
  prevBtn.innerHTML = PREV; nextBtn.innerHTML = NEXT;
  if (tracks.length > 1) { prevBtn.hidden = false; nextBtn.hidden = false; }

  function fit() {
    titleEl.classList.remove("marq");
    var over = titleEl.offsetWidth - titleBox.clientWidth;
    if (over > 2) {
      titleBox.style.setProperty("--mq", -(over + 4) + "px");
      titleEl.classList.add("marq");
    }
  }

  function showInfo() {
    var t = tracks[i];
    titleEl.textContent = t.title || "untitled";
    artistEl.textContent = t.artist || "";
    artistEl.style.display = t.artist ? "" : "none";
    fit();
    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title || "", artist: t.artist || "" });
    }
  }

  function load(n) {
    i = (n + tracks.length) % tracks.length;
    audio.src = tracks[i].src;
    loaded = true;
    prog.style.transform = "scaleX(0)";
    showInfo();
  }

  function paint() {
    box.classList.toggle("playing", playing);
    playBtn.innerHTML = playing ? PAUSE : PLAY;
    playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    box.setAttribute("aria-label", (playing ? "Playing: " : "Paused: ") + (tracks[i].title || "track"));
  }

  function fadeTo(to, ms, done) {
    clearInterval(fadeT);
    var from = audio.volume, t0 = performance.now();
    fadeT = setInterval(function () {
      var p = Math.min(1, (performance.now() - t0) / ms);
      audio.volume = Math.max(0, Math.min(1, from + (to - from) * p));
      if (p >= 1) { clearInterval(fadeT); if (done) done(); }
    }, 50);
  }

  function play() {
    if (!loaded) load(i);
    wanted = true;
    audio.volume = 0;
    var pr = audio.play();
    var ok = function () { playing = true; paint(); fadeTo(vol, 3000); };
    var no = function () { playing = false; paint(); };
    if (pr && pr.then) pr.then(ok, no); else ok();
  }

  function pause() {
    wanted = false;
    playing = false; paint();
    fadeTo(0, 300, function () { audio.pause(); });
  }

  function toggle() { if (playing) pause(); else play(); }

  function step(d) {
    var was = playing;
    load(i + d);
    if (was) { audio.volume = vol; var pr = audio.play(); if (pr && pr.catch) pr.catch(function () {}); }
    else paint();
  }

  playBtn.addEventListener("click", function (e) { e.stopPropagation(); toggle(); });
  prevBtn.addEventListener("click", function () { step(-1); });
  nextBtn.addEventListener("click", function () { step(1); });

  audio.addEventListener("timeupdate", function () {
    if (audio.duration) prog.style.transform = "scaleX(" + (audio.currentTime / audio.duration).toFixed(4) + ")";
  });
  audio.addEventListener("ended", function () { if (tracks.length > 1) step(1); });
  audio.addEventListener("error", function () {
    if (!audio.getAttribute("src")) return;
    document.documentElement.classList.add("no-audio");
  });

  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(titleBox);

  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.setActionHandler("play", play);
      navigator.mediaSession.setActionHandler("pause", pause);
      if (tracks.length > 1) {
        navigator.mediaSession.setActionHandler("nexttrack", function () { step(1); });
        navigator.mediaSession.setActionHandler("previoustrack", function () { step(-1); });
      }
    } catch (e) {}
  }

  load(0);
  paint();

  return {
    ok: true,
    start: function () { if (wanted && !playing) play(); },
    play: play, pause: pause, toggle: toggle,
    next: function () { step(1); }, prev: function () { step(-1); },
    info: function () { return { title: tracks[i].title, artist: tracks[i].artist, playing: playing, count: tracks.length }; }
  };
})();
