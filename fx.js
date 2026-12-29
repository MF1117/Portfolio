(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var TAU = Math.PI * 2;
  var root = document.documentElement;

  var SEASONS = ["spring", "summer", "autumn", "winter"];
  var mode = {
    theme: root.getAttribute("data-theme") === "night" ? "night" : "day",
    season: SEASONS.indexOf(root.getAttribute("data-season")) > -1 ? root.getAttribute("data-season") : "spring"
  };

  var css = [
    ".sg{fill:none;stroke-linecap:round;stroke-linejoin:round;transition:stroke-dashoffset .17s linear}",
    "svg.go .sg{stroke-dashoffset:0!important}",
    ".fade{opacity:0;transition:opacity .7s ease var(--ld,0s)}",
    "svg.go .fade{opacity:1}",
    ".strand{will-change:transform;animation:sway var(--sw,8s) ease-in-out infinite alternate var(--sd,0s)}",
    "@keyframes sway{from{transform:rotate(calc(var(--sa,1.4deg)*-1))}to{transform:rotate(var(--sa,1.4deg))}}",
    ".lf{transform:scale(0);transform-box:fill-box;transform-origin:0% 50%;transition:transform 1s cubic-bezier(.3,1.4,.5,1) var(--ld,0s)}",
    "svg.go .lf{transform:scale(1)}",
    ".fl{transform-box:fill-box;transform-origin:0% 50%;animation:flutter var(--fd,5s) ease-in-out infinite alternate var(--fo,0s)}",
    "@keyframes flutter{from{transform:rotate(-3.5deg)}to{transform:rotate(3.5deg)}}",
    ".bloom{transform:scale(0) rotate(-40deg);transform-box:fill-box;transform-origin:50% 50%;transition:transform 1.2s cubic-bezier(.3,1.35,.5,1) var(--ld,0s)}",
    "svg.go .bloom{transform:scale(1) rotate(0)}",
    "@media (prefers-reduced-motion:reduce){.strand,.fl{animation:none!important;rotate:none!important}.sg,.lf,.bloom,.fade{transition:none!important}}"
  ].join("\n");
  var st = document.createElement("style");
  st.id = "fx-style"; st.textContent = css; document.head.appendChild(st);

  var PINKS = ["#ffd9e4", "#ffc6d7", "#ffb3ca", "#ff9db9", "#fbcfdc", "#ffe6ee", "#ffa9c2"];
  var SUMMER_LEAVES = ["#5fae3c", "#7cc24a", "#4c9a38", "#93d05a", "#3f8a2e"];
  var AUTUMN_LEAVES = ["#e2602a", "#f2b43c", "#c8372b", "#d9822b", "#b8431c", "#e8c04a"];
  var GRAV = { petal: 480, leaf: 380, snow: 200, fly: 40 };

  var cv, ctx, W = 0, H = 0, dpr = 1, parts = [], running = false, lastT = 0, T = 0, baseN = 0;
  var wind = 0, windMax = 1, windDur = 1;
  var bw = 0, windSvgs = [], windNodes = [], lastWind = null;

  var sprites = null;
  function glowSprite(rgb) {
    var c = document.createElement("canvas");
    c.width = c.height = 64;
    var g = c.getContext("2d");
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,235,1)");
    gr.addColorStop(0.12, "rgba(" + rgb + ",.95)");
    gr.addColorStop(0.35, "rgba(" + rgb + ",.32)");
    gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return c;
  }
  function getSprite(k) {
    if (!sprites) sprites = { g: glowSprite("200,255,110"), p: glowSprite("255,170,205"), a: glowSprite("255,190,90") };
    return sprites[k];
  }

  function kindNow() {
    if (mode.season === "winter") return "snow";
    if (mode.theme === "night") return "fly";
    if (mode.season === "summer" || mode.season === "autumn") return "leaf";
    return "petal";
  }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function make(x, y, burst, power) {
    var p = power || 1, k = kindNow();
    var o = {
      kind: k, x: x, y: y, s: 5,
      vx: burst ? rand(-300, 300) * p : rand(-10, 10),
      vy: burst ? rand(-380, -40) * p : rand(16, 42),
      rot: rand(0, TAU), vr: rand(-2.4, 2.4),
      fl: rand(0, TAU), fs: rand(1.5, 4),
      ph: rand(0, TAU), sw: rand(14, 38), sf: rand(0.5, 1.3),
      c: "#fff", a: 0.8,
      life: burst ? rand(1.4, 2.8) : Infinity, age: 0, burst: !!burst
    };
    if (k === "petal") {
      o.s = rand(4.5, 9.5); o.c = pick(PINKS); o.a = rand(0.5, 0.92);
    } else if (k === "leaf") {
      o.s = rand(5, 9); o.a = rand(0.7, 0.95); o.vr = rand(-1.8, 1.8);
      o.c = pick(mode.season === "autumn" ? AUTUMN_LEAVES : SUMMER_LEAVES);
    } else if (k === "snow") {
      o.s = rand(1.6, 4.2); o.a = rand(0.65, 0.95); o.sw = rand(10, 26); o.vr = 0;
      o.vy = burst ? o.vy * 0.6 : rand(22, 56);
    } else {
      o.s = burst ? rand(5, 9) : rand(7, 15);
      o.a = rand(0.65, 1); o.ha = rand(0, TAU); o.spd = rand(8, 26); o.fs = rand(0.8, 2.4);
      o.c = mode.season === "autumn" ? pick(["a", "a", "g"]) : mode.season === "summer" ? "g" : pick(["g", "g", "p"]);
      if (burst) { o.vx *= 0.5; o.vy *= 0.5; }
    }
    return o;
  }

  function fadeOf(p) { return p.burst ? Math.max(0, 1 - Math.pow(p.age / p.life, 2)) : 1; }

  function drawPetal(p) {
    var s = p.s;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(p.fl)));
    ctx.globalAlpha = p.a * fadeOf(p);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.bezierCurveTo(-s * 0.95, s * 0.35, -s * 0.85, -s * 0.95, -s * 0.2, -s);
    ctx.lineTo(0, -s * 0.76);
    ctx.lineTo(s * 0.2, -s);
    ctx.bezierCurveTo(s * 0.85, -s * 0.95, s * 0.95, s * 0.35, 0, s);
    ctx.fill();
    ctx.globalAlpha *= 0.55;
    ctx.fillStyle = "#ff7ea6";
    ctx.beginPath(); ctx.ellipse(0, s * 0.72, s * 0.16, s * 0.3, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawLeaf(p) {
    var s = p.s;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(p.fl)));
    ctx.globalAlpha = p.a * fadeOf(p);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.1);
    ctx.bezierCurveTo(s * 0.95, -s * 0.5, s * 0.8, s * 0.55, 0, s * 1.1);
    ctx.bezierCurveTo(-s * 0.8, s * 0.55, -s * 0.95, -s * 0.5, 0, -s * 1.1);
    ctx.fill();
    ctx.globalAlpha *= 0.4;
    ctx.strokeStyle = "rgba(40,20,10,.8)";
    ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s * 1.1); ctx.stroke();
    ctx.restore();
  }

  function drawSnow(p) {
    ctx.save();
    ctx.globalAlpha = p.a * fadeOf(p);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(110,140,185,.45)";
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawFly(p) {
    var b = 0.5 + 0.5 * Math.sin(p.fl);
    b = b * b * b;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, p.a * (0.1 + 0.9 * b)) * fadeOf(p);
    ctx.drawImage(getSprite(p.c), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
    ctx.restore();
  }

  function pushVineWind() {
    if (!windNodes.length) return;
    var v = Math.round((bw + wind / 300) * 100) / 100;
    if (v === lastWind) return;
    lastWind = v;
    for (var i = 0; i < windNodes.length; i++) {
      var n = windNodes[i];
      n.el.style.rotate = (v * n.k) + "deg";
    }
  }

  function frame(now) {
    if (!running) return;
    var dt = Math.min((now - lastT) / 1000, 0.05);
    lastT = now; T += dt;
    if (wind > 0) wind = Math.max(0, wind - windMax * dt / windDur);
    if (bw !== 0) { bw *= Math.exp(-dt * 1.5); if (Math.abs(bw) < 0.004) bw = 0; }
    pushVineWind();
    ctx.clearRect(0, 0, W, H);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      if (p.burst) {
        p.vy += GRAV[p.kind] * dt; p.vx *= 0.985; p.vx += (wind * 0.5 + bw * 140) * dt; p.age += dt;
        if (p.age > p.life) { parts.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
      } else if (p.kind === "fly") {
        p.ha += Math.sin(T * 0.6 + p.ph) * 1.3 * dt;
        p.x += (Math.cos(p.ha) * p.spd + bw * 46 + wind * 0.1) * dt;
        p.y += (Math.sin(p.ha) * p.spd * 0.6 - 2) * dt;
        if (p.x > W + 30) p.x = -20; else if (p.x < -30) p.x = W + 20;
        if (p.y > H + 30) p.y = -20; else if (p.y < -30) p.y = H + 20;
      } else {
        p.y += (p.vy - wind * 0.12) * dt;
        p.x += (p.vx + wind * (0.5 + p.s / 14) + bw * (60 + p.s * 7)) * dt + Math.sin(T * p.sf + p.ph) * p.sw * dt;
        if (p.y > H + 24) { p.y = -24; p.x = rand(-40, W); }
        if (p.x > W + 40) p.x = -30; else if (p.x < -50) p.x = W + 30;
      }
      p.rot += p.vr * dt; p.fl += p.fs * dt;
      if (p.kind === "petal") drawPetal(p);
      else if (p.kind === "leaf") drawLeaf(p);
      else if (p.kind === "snow") drawSnow(p);
      else drawFly(p);
    }
    requestAnimationFrame(frame);
  }

  function ambientCount() {
    var n = baseN || 24, k = kindNow();
    if (k === "snow") return Math.round(n * 2.2);
    if (k === "fly") return Math.round(n * 0.8);
    if (k === "leaf") return Math.round(n * 0.85);
    return n;
  }

  function respawn() {
    if (!ctx) return;
    parts = parts.filter(function (p) { return p.burst; });
    var n = ambientCount();
    for (var i = 0; i < n; i++) parts.push(make(rand(0, W), rand(0, H), false));
  }

  function startPetals(count) {
    cv = document.getElementById("fxCanvas");
    if (!cv || reduce) return;
    ctx = cv.getContext("2d");
    size();
    baseN = count || (document.documentElement.classList.contains("lite") ? 10 : window.innerWidth < 600 ? 16 : 30);
    var n = ambientCount();
    for (var i = 0; i < n; i++) parts.push(make(rand(0, W), rand(-H, H), false));
    running = true; lastT = performance.now();
    requestAnimationFrame(frame);
    window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) running = false;
      else if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(frame); }
    });
  }
  function burst(x, y, n, power) {
    if (reduce || !ctx) return;
    for (var i = 0; i < (n || 18); i++) parts.push(make(x, y, true, power));
  }
  function gust(power, dur) {
    if (reduce) return;
    windMax = wind = power; windDur = dur || 2;
  }
  function pushWind(imp, cap) {
    if (reduce || !running) return;
    cap = cap || 1;
    var n = bw + imp;
    if (n > cap) n = Math.max(bw, cap);
    else if (n < -cap) n = Math.min(bw, -cap);
    bw = n;
  }
  function windTargets(list) {
    windSvgs = list.filter(Boolean); lastWind = null; windNodes = [];
    windSvgs.forEach(function (svg) {
      var a = svg.querySelectorAll(".strand");
      for (var i = 0; i < a.length; i++) windNodes.push({ el: a[i], k: parseFloat(a[i].style.getPropertyValue("--wk")) || 0.4 });
      var b = svg.querySelectorAll(".fl");
      for (var j = 0; j < b.length; j++) windNodes.push({ el: b[j], k: 5 });
    });
  }

  function setMode(m) {
    if (m.theme) mode.theme = m.theme === "night" ? "night" : "day";
    if (m.season && SEASONS.indexOf(m.season) > -1) mode.season = m.season;
    respawn();
  }

  var NS = "http://www.w3.org/2000/svg";
  function el(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function f1(n) { return Math.round(n * 10) / 10; }

  var curSeason = "spring";

  var LEAF_PAL = {
    spring: [
      ["#2c5428", "#86bd5c", "#1f4021", "#5d9644"],
      ["#3a6a2a", "#a9cb64", "#2a4f22", "#74a44a"],
      ["#22492a", "#5d9a52", "#183a20", "#43783f"],
      ["#7a3c2c", "#d29270", "#5a2a22", "#a86a50"]
    ],
    summer: [
      ["#1f4a1f", "#5fae3c", "#153a18", "#3f8a2e"],
      ["#2b5a1e", "#86c244", "#1f4719", "#5a9a33"],
      ["#17401f", "#3f8f4a", "#10321a", "#2f7040"],
      ["#4a7a22", "#b5d94c", "#356018", "#8cb83a"]
    ],
    autumn: [
      ["#8a2a14", "#e2602a", "#6a1e10", "#b8431c"],
      ["#a8601a", "#f2b43c", "#864a12", "#cf8a26"],
      ["#7a1e1a", "#c8372b", "#5e1614", "#9c2a22"],
      ["#6b4a1a", "#c9a23a", "#4f3513", "#9a7a2a"]
    ]
  };
  LEAF_PAL.winter = LEAF_PAL.spring;

  var BARK0, BARK1, TIP, BARK0B;
  function setSeasonVars(s) {
    curSeason = s;
    if (s === "winter") { BARK0 = [46, 38, 36]; BARK1 = [84, 72, 66]; TIP = [112, 100, 94]; BARK0B = [62, 52, 48]; }
    else if (s === "autumn") { BARK0 = [52, 38, 30]; BARK1 = [86, 66, 48]; TIP = [138, 108, 62]; BARK0B = [74, 56, 40]; }
    else if (s === "summer") { BARK0 = [52, 38, 30]; BARK1 = [86, 66, 48]; TIP = [96, 140, 60]; BARK0B = [74, 56, 40]; }
    else { BARK0 = [52, 38, 30]; BARK1 = [86, 66, 48]; TIP = [112, 134, 66]; BARK0B = [74, 56, 40]; }
  }
  setSeasonVars(mode.season);

  function leafSymbol(id, gu, gl, len, wid, curl, pal) {
    var N = 18, up = [], lo = [], mid = [];
    for (var i = 0; i <= N; i++) {
      var t = i / N, x = t * len;
      var prof = Math.sin(Math.PI * Math.pow(t, 0.72)) * (1 - 0.28 * t);
      var w = wid * prof, cy = curl * t * t * len * 0.11;
      var tooth = (i % 2 && i > 1 && i < N - 1) ? wid * 0.09 : 0;
      up.push([x, cy - w - tooth]); lo.push([x, cy + w + tooth]); mid.push([x, cy]);
    }
    function poly(a) { return a.map(function (p) { return f1(p[0]) + " " + f1(p[1]); }).join(" L"); }
    var back = mid.slice().reverse();
    var upper = "M0 0 L" + poly(up) + " L" + poly(back) + "Z";
    var lower = "M0 0 L" + poly(lo) + " L" + poly(back) + "Z";
    var vein = "M0 0 L" + poly(mid.slice(1));
    var side = "";
    [0.22, 0.38, 0.54, 0.7].forEach(function (t) {
      var i2 = Math.round(t * N), j = Math.min(N - 1, i2 + 3);
      side += "M" + f1(mid[i2][0]) + " " + f1(mid[i2][1]) + " Q" + f1((mid[i2][0] + up[j][0]) / 2) + " " + f1(up[j][1] * 0.35 + mid[i2][1] * 0.65) + " " + f1(up[j][0] * 0.95 + mid[i2][0] * 0.05) + " " + f1(up[j][1] * 0.78 + mid[i2][1] * 0.22) + " ";
      side += "M" + f1(mid[i2][0]) + " " + f1(mid[i2][1]) + " Q" + f1((mid[i2][0] + lo[j][0]) / 2) + " " + f1(lo[j][1] * 0.35 + mid[i2][1] * 0.65) + " " + f1(lo[j][0] * 0.95 + mid[i2][0] * 0.05) + " " + f1(lo[j][1] * 0.78 + mid[i2][1] * 0.22) + " ";
    });
    return '<g id="' + id + '">' +
      '<path d="M-6 1 Q-3 0.6 1 0" stroke="#6b5a34" stroke-width="1.1" fill="none" stroke-linecap="round"/>' +
      '<path d="' + lower + '" fill="url(#' + gl + ')" stroke="' + pal.ol + '" stroke-width=".65" stroke-linejoin="round"/>' +
      '<path d="' + upper + '" fill="url(#' + gu + ')" stroke="' + pal.ol + '" stroke-width=".65" stroke-linejoin="round"/>' +
      '<path d="' + vein + '" stroke="' + pal.v1 + '" stroke-width=".85" fill="none"/>' +
      '<path d="' + side + '" stroke="' + pal.v2 + '" stroke-width=".5" fill="none"/>' +
      '</g>';
  }
  function grad(id, a, b) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
  }

  function blossomSymbol(id, pid) {
    var petals = "", rot0 = rand(0, 72);
    for (var k = 0; k < 5; k++) {
      var sx = rand(0.8, 1.1), sy = rand(0.78, 1.12), rr = rot0 + k * 72 + rand(-10, 10);
      petals += '<g transform="rotate(' + f1(rr) + ') scale(' + f1(sx) + ' ' + f1(sy) + ')">' +
        '<path d="M0 0 C-10 -4 -11.5 -17 -4.2 -22 L0 -18.2 L4.2 -22 C11.5 -17 10 -4 0 0Z" fill="url(#' + pid + 'pt)" fill-opacity=".97" stroke="rgba(190,80,120,.38)" stroke-width=".55"/>' +
        '<path d="M0 -2 L-1.6 -12 M0 -2 L1.8 -12.5 M0 -2 L0 -15" stroke="rgba(214,84,128,.32)" stroke-width=".45" fill="none"/></g>';
    }
    var stam = "", ns = 7 + Math.floor(rand(0, 5));
    for (var i = 0; i < ns; i++) {
      var a = rand(0, TAU), r = rand(5, 9.5);
      stam += '<path d="M0 0 Q' + f1(Math.cos(a) * r * 0.5 + rand(-1, 1)) + ' ' + f1(Math.sin(a) * r * 0.5) + ' ' + f1(Math.cos(a) * r) + ' ' + f1(Math.sin(a) * r) + '" stroke="#e9a1bb" stroke-width=".65" fill="none"/>' +
              '<circle cx="' + f1(Math.cos(a) * r) + '" cy="' + f1(Math.sin(a) * r) + '" r=".95" fill="' + (i % 3 ? "#e9c677" : "#b83d68") + '"/>';
    }
    return '<g id="' + id + '">' + petals + '<circle r="8.5" fill="url(#' + pid + 'cg)"/><circle r="2.2" fill="#d4507e" opacity=".8"/>' + stam + '</g>';
  }

  function cherrySymbol(id, pid) {
    var r1 = rand(4.6, 5.4), r2 = rand(4.2, 5.1);
    var x1 = -rand(5.5, 7.5), y1 = 12 + r1 * 0.9;
    var x2 = rand(5.5, 7.5), y2 = rand(13.5, 16) + r2 * 0.9;
    function berry(x, y, r) {
      return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" fill="url(#' + pid + 'cb)" stroke="rgba(60,6,20,.6)" stroke-width=".55"/>' +
        '<ellipse cx="' + f1(x - r * 0.3) + '" cy="' + f1(y - r * 0.35) + '" rx="' + f1(r * 0.28) + '" ry="' + f1(r * 0.16) + '" fill="#fff" opacity=".6" transform="rotate(-30 ' + f1(x - r * 0.3) + ' ' + f1(y - r * 0.35) + ')"/>';
    }
    return '<g id="' + id + '">' +
      '<path d="M0 0 Q' + f1(x1 * 0.2) + ' ' + f1(y1 * 0.35) + ' ' + f1(x1) + ' ' + f1(y1 - r1 * 0.7) + '" stroke="#6f8a3c" stroke-width=".95" fill="none" stroke-linecap="round"/>' +
      '<path d="M0 0 Q' + f1(x2 * 0.25) + ' ' + f1(y2 * 0.35) + ' ' + f1(x2) + ' ' + f1(y2 - r2 * 0.7) + '" stroke="#6f8a3c" stroke-width=".95" fill="none" stroke-linecap="round"/>' +
      berry(x1, y1, r1) + berry(x2, y2, r2) +
      '<circle r="1.2" fill="#5d7a30"/></g>';
  }

  function defs(pid) {
    var pal = LEAF_PAL[curSeason];
    var tone = curSeason === "autumn"
      ? { ol: "rgba(48,16,8,.55)", v1: "rgba(255,232,170,.55)", v2: "rgba(255,232,170,.28)" }
      : { ol: "rgba(14,32,12,.6)", v1: "rgba(235,245,180,.55)", v2: "rgba(235,245,180,.26)" };
    var out = '<defs>';
    if (curSeason === "winter") return out + '</defs>';
    for (var q = 0; q < 4; q++) out += grad(pid + "u" + q, pal[q][0], pal[q][1]) + grad(pid + "d" + q, pal[q][2], pal[q][3]);
    out += leafSymbol(pid + "lf0", pid + "u0", pid + "d0", 36, 11.5, 0.9, tone);
    out += leafSymbol(pid + "lf1", pid + "u1", pid + "d1", 32, 10, -0.7, tone);
    out += leafSymbol(pid + "lf2", pid + "u2", pid + "d2", 40, 12.5, 1.2, tone);
    out += leafSymbol(pid + "lf3", pid + "u3", pid + "d3", 28, 8.5, 0.5, tone);
    if (curSeason === "spring") {
      out += '<linearGradient id="' + pid + 'pt" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff6b99"/><stop offset=".4" stop-color="#ffb4cc"/><stop offset="1" stop-color="#fff0f4"/></linearGradient>' +
        '<radialGradient id="' + pid + 'cg"><stop offset="0" stop-color="#e8467f" stop-opacity=".75"/><stop offset="1" stop-color="#ff8fb2" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="' + pid + 'bd" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d94a7c"/><stop offset="1" stop-color="#ffb3ca"/></linearGradient>';
      for (var v = 0; v < 4; v++) out += blossomSymbol(pid + "bl" + v, pid);
      for (var b = 0; b < 2; b++)
        out += '<g id="' + pid + 'bu' + b + '"><ellipse cx="0" cy="-5" rx="' + f1(rand(2.8, 3.6)) + '" ry="' + f1(rand(5, 6.4)) + '" fill="url(#' + pid + 'bd)" stroke="rgba(170,55,95,.5)" stroke-width=".5"/><path d="M-2.8 0 Q0 -3.2 2.8 0Z" fill="#6a8f3e"/></g>';
    }
    if (curSeason === "summer") {
      out += '<radialGradient id="' + pid + 'cb" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ff7a7a"/><stop offset=".4" stop-color="#d4163a"/><stop offset="1" stop-color="#7a0b20"/></radialGradient>';
      out += cherrySymbol(pid + "ch0", pid) + cherrySymbol(pid + "ch1", pid);
    }
    return out + '</defs>';
  }

  function mix3(t, a, b, c) {
    var u, v;
    if (t < 0.55) { u = a; v = b; t = t / 0.55; } else { u = b; v = c; t = (t - 0.55) / 0.45; }
    return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(u[i] + (v[i] - u[i]) * t); }).join(",") + ")";
  }

  function walk(o) {
    var step = 8, pts = [[o.x, o.y, o.h]], h = o.h, d = 0, x = o.x, y = o.y;
    var ph = rand(0, 6), wl = rand(36, 70);
    var pull = o.grav === "down" ? Math.PI / 2 : o.grav === "up" ? -Math.PI / 2 : null;
    while (d < o.len) {
      h += rand(-o.drift, o.drift) + Math.sin(d / wl + ph) * o.wob;
      if (pull != null) h += o.pk * Math.sin(pull - h);
      if (o.hold) h += o.hold * Math.sin(o.h - h);
      x += Math.cos(h) * step; y += Math.sin(h) * step; d += step;
      pts.push([x, y, h]);
    }
    return pts;
  }

  function leaf(g, pid, x, y, ang, delay, sx, sy, variant) {
    var wrap = el("g", { transform: "translate(" + f1(x) + " " + f1(y) + ") rotate(" + f1(ang) + ") scale(" + f1(sx) + " " + f1(sy) + ")" });
    var lf = el("g", { "class": "lf" });
    lf.style.setProperty("--ld", f1(delay) + "s");
    var fl = el("g", { "class": Math.random() < 0.15 ? "fl" : "" });
    fl.style.setProperty("--fd", f1(rand(4, 7)) + "s");
    fl.style.setProperty("--fo", f1(-rand(0, 5)) + "s");
    fl.appendChild(el("use", { href: "#" + pid + "lf" + variant }));
    lf.appendChild(fl); wrap.appendChild(lf); g.appendChild(wrap);
  }

  function flower(g, pid, x, y, delay, sc, bud, rot, squash) {
    var r = rot != null ? rot : rand(0, 360);
    var wrap = el("g", { transform: "translate(" + f1(x) + " " + f1(y) + ") rotate(" + f1(r) + ") scale(" + f1(sc) + " " + f1(sc * (squash || 1)) + ")" });
    var b = el("g", { "class": "bloom" });
    b.style.setProperty("--ld", f1(delay) + "s");
    b.appendChild(el("use", { href: "#" + pid + (bud ? "bu" + Math.floor(Math.random() * 2) : "bl" + Math.floor(Math.random() * 4)) }));
    wrap.appendChild(b); g.appendChild(wrap);
  }

  function fruit(g, pid, x, y, delay, sc) {
    var wrap = el("g", { transform: "translate(" + f1(x) + " " + f1(y) + ") rotate(" + f1(rand(-14, 14)) + ") scale(" + f1(sc) + ")" });
    var b = el("g", { "class": "bloom" });
    b.style.setProperty("--ld", f1(delay) + "s");
    b.style.transformOrigin = "50% 0%";
    b.appendChild(el("use", { href: "#" + pid + "ch" + Math.floor(Math.random() * 2) }));
    wrap.appendChild(b); g.appendChild(wrap);
  }

  function fadeEl(node, delay) { node.setAttribute("class", (node.getAttribute("class") || "") + " fade"); node.style.setProperty("--ld", f1(delay) + "s"); return node; }

  function cluster(g, pid, x, y, heading, delay, count, withLeaves) {
    if (curSeason === "winter") return;
    var stalk = rand(6, 12), sx = x + Math.cos(heading) * stalk, sy = y + Math.sin(heading) * stalk;
    if (withLeaves) {
      var la0 = heading * 180 / Math.PI;
      leaf(g, pid, x, y, la0 + rand(55, 95), delay + 0.1, rand(0.5, 0.7), rand(0.55, 0.75), 3);
      leaf(g, pid, x, y, la0 - rand(55, 95), delay + 0.15, rand(0.45, 0.65), rand(0.5, 0.7), 3);
    }
    if (curSeason === "autumn") return;

    if (curSeason === "summer") {
      var ex0 = x + Math.cos(heading) * 5, ey0 = y + rand(7, 11);
      g.appendChild(fadeEl(el("path", { d: "M" + f1(x) + " " + f1(y) + " Q" + f1(x + Math.cos(heading) * 4) + " " + f1(y + 3) + " " + f1(ex0) + " " + f1(ey0), stroke: "#7e8c4e", "stroke-width": 1.3, fill: "none", "stroke-linecap": "round" }), delay));
      fruit(g, pid, ex0, ey0, delay + 0.3, rand(0.85, 1.25));
      if (count > 1 && Math.random() < 0.6) fruit(g, pid, ex0 + rand(-9, 9), ey0 + rand(1, 5), delay + 0.45, rand(0.7, 1.0));
      return;
    }

    g.appendChild(fadeEl(el("path", { d: "M" + f1(x) + " " + f1(y) + " L" + f1(sx) + " " + f1(sy), stroke: "#7e8c4e", "stroke-width": 1.5, fill: "none", "stroke-linecap": "round" }), delay));
    for (var i = 0; i < count; i++) {
      var spread = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2.1;
      var a = heading + spread + rand(-0.25, 0.25), l = rand(9, 17);
      var ex = sx + Math.cos(a) * l, ey = sy + Math.sin(a) * l + 2;
      var cx = sx + Math.cos(a) * l * 0.5, cy = sy + Math.sin(a) * l * 0.4;
      g.appendChild(fadeEl(el("path", { d: "M" + f1(sx) + " " + f1(sy) + " Q" + f1(cx) + " " + f1(cy) + " " + f1(ex) + " " + f1(ey), stroke: "#9bb06a", "stroke-width": 0.85, fill: "none", "stroke-linecap": "round" }), delay + 0.05));
      var side = Math.random() < 0.28;
      flower(g, pid, ex, ey, delay + 0.25 + i * 0.14, side ? rand(0.7, 0.95) : rand(0.75, 1.2), false, side ? a * 180 / Math.PI + 90 : null, side ? 0.5 : 1);
    }
    if (Math.random() < 0.7) {
      var ba = heading + rand(-1.1, 1.1);
      flower(g, pid, sx + Math.cos(ba) * 9, sy + Math.sin(ba) * 9 + 3, delay + 0.2, rand(0.8, 1.1), true, ba * 180 / Math.PI + 90);
    }
  }

  function grow(g, pid, o) {
    var winter = curSeason === "winter";
    var pts = walk(o);
    var n = pts.length, step = 8, total = (n - 1) * step;
    var speed = o.speed;
    var gO = el("g", {}), gM = el("g", {}), gH = el("g", {}), gS = el("g", {});
    g.appendChild(gO); g.appendChild(gM); g.appendChild(gH);
    if (winter) g.appendChild(gS);
    var c0 = o.depth ? BARK0B : BARK0;

    function dash(p, delay) {
      p.style.strokeDasharray = step + 0.6; p.style.strokeDashoffset = step + 0.6;
      p.style.transitionDelay = f1(delay) + "s";
    }

    for (var i = 1; i < n; i++) {
      var a = pts[i - 1], b = pts[i];
      var t = (i - 1) / (n - 1);
      var w = Math.max(0.9, o.w * Math.pow(1 - t, 0.82) + 0.7);
      var d = "M" + f1(a[0]) + " " + f1(a[1]) + " L" + f1(b[0]) + " " + f1(b[1]);
      var delay = o.delay + (i - 1) * step / speed;
      var layers = [[gO, w + 1.7, "#17100b"], [gM, w, mix3(t, c0, BARK1, TIP)]];
      if (w > 2.4) layers.push([gH, w * 0.26, "rgba(190,165,130,.26)"]);
      layers.forEach(function (ly) {
        var p = el("path", { d: d, "class": "sg", "stroke-width": f1(ly[1]) });
        p.style.stroke = ly[2];
        dash(p, delay);
        ly[0].appendChild(p);
      });
      if (w > 2.6 && i % 3 === 0 && Math.random() < 0.8) {
        var nx = -Math.sin(b[2]), ny = Math.cos(b[2]), off = rand(-w * 0.3, w * 0.3), ln = rand(1.2, 2.6);
        gH.appendChild(fadeEl(el("path", { d: "M" + f1(b[0] + nx * (off - ln)) + " " + f1(b[1] + ny * (off - ln)) + " L" + f1(b[0] + nx * (off + ln)) + " " + f1(b[1] + ny * (off + ln)), stroke: "rgba(205,185,150,.5)", "stroke-width": 0.8, fill: "none", "stroke-linecap": "round" }), delay + 0.2));
      }
      if (winter && w > 1.6 && Math.abs(Math.sin(b[2])) < 0.8) {
        var off2 = w * 0.42 + 0.3;
        var sp = el("path", { d: "M" + f1(a[0]) + " " + f1(a[1] - off2) + " L" + f1(b[0]) + " " + f1(b[1] - off2), "class": "sg", "stroke-width": f1(Math.max(1.3, w * 0.6)) });
        sp.style.stroke = "rgba(247,251,255,.97)";
        dash(sp, delay + 0.04);
        gS.appendChild(sp);
        if (w > 3 && Math.random() < 0.16) {
          gS.appendChild(fadeEl(el("circle", { cx: f1(b[0]), cy: f1(b[1] - w * 0.55), r: f1(w * rand(0.45, 0.7)), fill: "rgba(250,253,255,.98)" }), delay + 0.2));
        }
      }
    }

    if (!winter) {
      var every = curSeason === "summer" ? (o.depth ? 2 : 3) : curSeason === "autumn" ? (o.depth ? 4 : 5) : (o.depth ? 3 : 4);
      var side = Math.random() < 0.5 ? 1 : -1;
      var downA = o.grav === "down" ? Math.PI / 2 : o.grav === "up" ? -Math.PI / 2 : null;
      for (var j = 3; j < n; j += every) {
        if (curSeason === "autumn" && Math.random() < 0.3) { side *= -1; continue; }
        var pj = pts[j], dl = o.delay + (j * step) / speed + 0.25;
        var lead = pj[2] * 180 / Math.PI;
        var la = (lead + side * rand(38, 78)) * Math.PI / 180;
        if (downA != null) {
          var k = o.grav === "down" ? 0.3 : 0.15;
          la = Math.atan2(Math.sin(la) * (1 - k) + Math.sin(downA) * k, Math.cos(la) * (1 - k) + Math.cos(downA) * k);
        }
        var v = Math.random() < 0.18 ? 1 : (Math.random() < 0.3 ? 2 : 0);
        var base = rand(0.6, 1.15) * (o.depth ? 0.85 : 1);
        leaf(g, pid, pj[0], pj[1], la * 180 / Math.PI, dl, base, base * rand(0.8, 1.15), v);
        side *= -1;
        if (Math.random() < 0.3) {
          var b2 = rand(0.5, 0.9);
          leaf(g, pid, pj[0], pj[1], lead + side * rand(40, 80), dl + 0.1, b2, b2 * rand(0.8, 1.1), v);
        }
      }
    }

    if (curSeason === "spring" || curSeason === "summer") {
      for (var k2 = 6; k2 < n - 2; k2 += 5) {
        if (Math.random() > o.bloom * (o.depth ? 0.38 : 0.22)) continue;
        var pk = pts[k2], dd = o.delay + (k2 * step) / speed + 0.5;
        var sideDir = Math.random() < 0.5 ? 1 : -1;
        cluster(g, pid, pk[0], pk[1], pk[2] + sideDir * rand(0.6, 1.1), dd, 1 + Math.floor(Math.random() * 2), Math.random() < 0.4);
      }
    }

    var maxD = winter ? 3 : 2;
    if (o.depth < maxD && o.len > (o.depth && winter ? 38 : 70)) {
      var gap = (o.gap || Math.max(32, 54 / o.branchy)) * (winter ? 0.72 : 1), pos = o.len * 0.14 + rand(0, gap * 0.6);
      while (pos < o.len - 28) {
        var idx = Math.min(n - 1, Math.round(pos / step)), pb = pts[idx];
        var dir = Math.random() < 0.5 ? 1 : -1, hd = pb[2] + dir * rand(0.65, 1.05);
        var bg = o.grav === "none" ? "down" : o.grav;
        if (bg === "down" && Math.sin(hd) < 0.1) hd = pb[2] - dir * rand(0.65, 1.05);
        if (bg === "down" && Math.sin(hd) < 0.1) hd = Math.PI / 2 + rand(-0.5, 0.5);
        if (bg === "up" && Math.sin(hd) > -0.1) hd = -Math.PI / 2 + rand(-0.5, 0.5);
        var bw2 = Math.max(1.4, o.w * 0.45), bl = Math.max(26, Math.min(o.depth ? 70 : 140, o.len * rand(0.16, 0.34)));
        var bdel = o.delay + (idx * step) / speed + 0.04;
        gO.appendChild(fadeEl(el("circle", { cx: f1(pb[0]), cy: f1(pb[1]), r: f1(Math.max(1.8, bw2 * 0.95)), fill: "#17100b" }), bdel));
        gM.appendChild(fadeEl(el("circle", { cx: f1(pb[0]), cy: f1(pb[1]), r: f1(Math.max(1.1, bw2 * 0.62)), fill: mix3(idx / n, c0, BARK1, TIP) }), bdel));
        if (winter && Math.random() < 0.55) {
          gS.appendChild(fadeEl(el("circle", { cx: f1(pb[0]), cy: f1(pb[1] - bw2 * 0.9), r: f1(bw2 * rand(0.7, 1)), fill: "rgba(250,253,255,.98)" }), bdel + 0.15));
        }
        grow(g, pid, {
          x: pb[0], y: pb[1], h: hd, len: bl, w: bw2, delay: bdel,
          grav: bg, pk: 0.075, drift: 0.12, wob: 0.05,
          depth: o.depth + 1, bloom: Math.min(1, o.bloom * 1.1), speed: speed * 0.8, branchy: 1
        });
        pos += gap * rand(0.8, 1.3);
      }
    }

    if (!winter && o.bloom > 0.12 && (o.depth > 0 || o.tip)) {
      var tp = pts[n - 1], td = o.delay + total / speed + 0.45;
      cluster(g, pid, tp[0], tp[1], tp[2] + rand(-0.4, 0.4), td, o.depth ? 1 + Math.floor(Math.random() * 2) : 2, true);
    }
  }

  function buildVines(svg, w, h, strands, opts) {
    setSeasonVars((opts && opts.season) || mode.season);
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.innerHTML = "";
    svg.classList.remove("go");
    var pid = (svg.id || "v") + "-";
    svg.insertAdjacentHTML("afterbegin", defs(pid));
    strands.forEach(function (s, si) {
      var g = el("g", { "class": "strand" });
      g.style.transformOrigin = f1(s.x) + "px " + f1(s.y) + "px";
      g.style.setProperty("--sd", f1(-(si % 4) * 1.9) + "s");
      g.style.setProperty("--sw", f1(rand(6.5, 10)) + "s");
      g.style.setProperty("--sa", f1(s.sway || rand(0.9, 1.7)) + "deg");
      g.style.setProperty("--wk", s.len > 500 ? 0.35 : s.len > 200 ? 0.6 : 1);
      if (s.blur) { g.style.filter = "blur(" + s.blur + "px) brightness(.8)"; g.style.opacity = ".88"; }
      svg.appendChild(g);
      var heading = s.heading != null ? s.heading * Math.PI / 180 : (s.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      var grav = s.grav || (s.dir > 0 ? "down" : s.dir < 0 ? "up" : "none");
      grow(g, pid, {
        x: s.x, y: s.y, h: heading, len: s.len, w: s.w || 4.5, delay: s.delay || 0,
        grav: grav, pk: s.pk != null ? s.pk : 0.03, drift: s.drift != null ? s.drift : 0.07,
        wob: s.wob != null ? s.wob : 0.06, hold: s.hold || 0, gap: s.gap || 0, depth: 0,
        bloom: s.bloom == null ? 0.6 : s.bloom, speed: s.speed || 150,
        branchy: s.branchy || 1, tip: true
      });
    });
  }
  function growVines(svg) { svg.classList.add("go"); }

  window.FX = {
    reduce: reduce, rand: rand, seasons: SEASONS,
    startPetals: startPetals, burst: burst, gust: gust,
    buildVines: buildVines, growVines: growVines,
    setMode: setMode, pushWind: pushWind, windTargets: windTargets
  };
})();
