var Wall = (function () {
  var cv = document.getElementById("wallCanvas");
  if (!cv) return null;
  var ctx = cv.getContext("2d");
  var sun = document.getElementById("sun");
  var hills = document.getElementById("hills");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var TAU = Math.PI * 2;
  var html = document.documentElement;

  var PAL = {
    day: {
      spring: { c1: [255, 255, 255], c2: [255, 214, 230], a: 1 },
      summer: { c1: [255, 255, 255], c2: [205, 228, 255], a: 1 },
      autumn: { c1: [255, 244, 230], c2: [250, 175, 140], a: 0.95 },
      winter: { c1: [248, 251, 255], c2: [190, 208, 226], a: 1 }
    },
    night: {
      spring: { c1: [150, 170, 215], c2: [60, 60, 110], a: 0.4 },
      summer: { c1: [130, 170, 200], c2: [40, 70, 100], a: 0.4 },
      autumn: { c1: [170, 150, 190], c2: [80, 50, 80], a: 0.4 },
      winter: { c1: [170, 190, 220], c2: [60, 80, 120], a: 0.44 }
    }
  };
  var WINGS = {
    spring: [["#ffc2d8", "#ff7fa9"], ["#fff2f6", "#f3b6cb"], ["#d9c6ff", "#a98be8"]],
    summer: [["#ffe58a", "#ffb43c"], ["#bfe3ff", "#6fb0ee"], ["#fff6d0", "#f2d36b"]],
    autumn: [["#ffb870", "#e2602a"], ["#ffd89a", "#d9822b"], ["#f3a08a", "#c8372b"]],
    winter: [["#ffffff", "#bcd2ea"]]
  };

  var W = 0, H = 0, dpr = 1, T = 0, last = 0, running = false;
  var theme = "night", season = "spring", nightMix = 1, nightTarget = 1;
  var clouds = [], stars = [], flies = [], shoot = null, nextShoot = rand(5, 9);
  var sprites = [];
  var mx = 0.5, my = 0.5, px = 0, py = 0, tx = 0, ty = 0, lastMove = -99, pxPix = 0, pyPix = 0;

  function makeSprite(pal) {
    var c = document.createElement("canvas");
    c.width = 480; c.height = 180;
    var g = c.getContext("2d");
    var n = 15;
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1);
      var r = 26 + Math.sin(t * Math.PI) * 38 * rand(0.7, 1.1);
      var x = 50 + t * 380 + rand(-10, 10);
      var y = 118 - Math.sin(t * Math.PI) * 34 * rand(0.7, 1.15) + rand(-6, 6);
      var k = Math.max(0, Math.min(1, (y - 60) / 90));
      var col = [0, 1, 2].map(function (j) { return Math.round(pal.c1[j] + (pal.c2[j] - pal.c1[j]) * k); }).join(",");
      var gr = g.createRadialGradient(x, y, r * 0.1, x, y, r);
      gr.addColorStop(0, "rgba(" + col + ",.95)");
      gr.addColorStop(0.55, "rgba(" + col + ",.55)");
      gr.addColorStop(1, "rgba(" + col + ",0)");
      g.fillStyle = gr;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    return c;
  }

  function buildSprites() {
    var pal = PAL[theme][season];
    sprites = [makeSprite(pal), makeSprite(pal), makeSprite(pal)];
  }

  function seed() {
    clouds = [];
    var n = W < 700 ? 6 : 10;
    for (var i = 0; i < n; i++) {
      var d = rand(0.25, 1);
      clouds.push({ d: d, x: rand(-300, W + 300), y: rand(0.04, 0.5) * H, s: 0.55 + d * 0.95, v: 5 + d * 13, a: 0.3 + d * 0.5, sp: i % 3 });
    }
    stars = [];
    for (var j = 0; j < 150; j++) stars.push({ x: Math.random(), y: Math.random() * 0.72, r: rand(0.4, 1.5), ph: rand(0, TAU), sp: rand(0.6, 2.2), glint: Math.random() < 0.08 });
    var fl = W < 900 ? 2 : 3;
    flies = [];
    for (var k = 0; k < fl; k++) flies.push({
      x: rand(0.3, 0.7) * W, y: rand(0.25, 0.65) * H, vx: 0, vy: 0, tx: W / 2, ty: H / 2, nt: 0,
      ph: rand(0, TAU), fs: rand(9, 13), s: rand(9, 13), wing: Math.floor(Math.random() * 3), bob: rand(0, TAU), vis: 0
    });
  }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    if (reduce) draw(0);
  }

  function readMode() {
    theme = html.getAttribute("data-theme") === "day" ? "day" : "night";
    var s = html.getAttribute("data-season");
    season = PAL.day[s] ? s : "spring";
    nightTarget = theme === "night" ? 1 : 0;
    buildSprites();
    if (reduce) { nightMix = nightTarget; draw(0); }
  }

  function wingPath(s, up) {
    ctx.beginPath();
    if (up) {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * 1.0, -s * 1.5, s * 2.0, -s * 0.9, s * 1.7, -s * 0.1);
      ctx.bezierCurveTo(s * 1.4, s * 0.35, s * 0.5, s * 0.25, 0, 0);
    } else {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * 1.2, s * 0.2, s * 1.5, s * 1.3, s * 0.7, s * 1.45);
      ctx.bezierCurveTo(s * 0.25, s * 1.5, 0, s * 0.8, 0, 0);
    }
    ctx.closePath();
  }

  function drawFly(f, alpha) {
    var pal = (WINGS[season] || WINGS.spring)[f.wing % (WINGS[season] || WINGS.spring).length];
    var flap = 0.2 + 0.8 * Math.abs(Math.sin(f.ph));
    var ang = Math.atan2(f.vy, f.vx) + Math.PI / 2;
    ctx.save();
    ctx.translate(f.x, f.y + Math.sin(f.bob) * 4);
    ctx.rotate(ang * 0.35);
    ctx.globalAlpha = alpha;
    var s = f.s;
    for (var side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.scale(side * flap, 1);
      var g = ctx.createLinearGradient(0, -s * 1.2, s * 1.8, s);
      g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
      ctx.fillStyle = g;
      wingPath(s, true); ctx.fill();
      wingPath(s, false); ctx.fill();
      ctx.strokeStyle = "rgba(80,30,60,.35)"; ctx.lineWidth = 0.7;
      wingPath(s, true); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "rgba(50,25,40,.85)";
    ctx.beginPath(); ctx.ellipse(0, s * 0.3, s * 0.16, s * 0.85, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    var moving = !reduce;
    if (moving) nightMix += (nightTarget - nightMix) * Math.min(1, dt * 1.6);

    if (nightMix > 0.02) {
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = 0.55 + 0.45 * Math.sin(T * s.sp + s.ph);
        ctx.globalAlpha = nightMix * tw * 0.9;
        ctx.fillStyle = "#fff";
        var sx = s.x * W + px * 6 * s.r, sy = s.y * H + py * 3 * s.r;
        ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, TAU); ctx.fill();
        if (s.glint) {
          ctx.globalAlpha *= 0.5; ctx.strokeStyle = "#fff"; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(sx - 5, sy); ctx.lineTo(sx + 5, sy); ctx.moveTo(sx, sy - 5); ctx.lineTo(sx, sy + 5); ctx.stroke();
        }
      }
      if (moving) {
        nextShoot -= dt;
        if (nextShoot < 0 && !shoot && nightMix > 0.8) {
          shoot = { x: rand(0.2, 0.9) * W, y: rand(0.04, 0.3) * H, vx: -rand(520, 760), vy: rand(220, 340), age: 0 };
          nextShoot = rand(7, 14);
        }
        if (shoot) {
          shoot.age += dt; shoot.x += shoot.vx * dt; shoot.y += shoot.vy * dt;
          var al = Math.max(0, 1 - shoot.age / 0.95);
          var len = 120;
          var nx = shoot.vx / Math.hypot(shoot.vx, shoot.vy), ny = shoot.vy / Math.hypot(shoot.vx, shoot.vy);
          var gr = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - nx * len, shoot.y - ny * len);
          gr.addColorStop(0, "rgba(255,255,255," + (0.95 * al * nightMix) + ")");
          gr.addColorStop(1, "rgba(255,255,255,0)");
          ctx.globalAlpha = 1; ctx.strokeStyle = gr; ctx.lineWidth = 1.8; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(shoot.x - nx * len, shoot.y - ny * len); ctx.stroke();
          if (shoot.age > 0.95) shoot = null;
        }
      }
    }

    var pal = PAL[theme][season];
    for (var c = 0; c < clouds.length; c++) {
      var cl = clouds[c], spr = sprites[cl.sp];
      if (moving) { cl.x += cl.v * dt; if (cl.x > W + 260) cl.x = -480 * cl.s; }
      ctx.globalAlpha = Math.min(1, cl.a * pal.a);
      ctx.drawImage(spr, cl.x + px * 26 * cl.d, cl.y + py * 8 * cl.d, 480 * cl.s, 180 * cl.s);
    }

    var flyOn = season !== "winter" ? 1 : 0;
    for (var b = 0; b < flies.length; b++) {
      var f = flies[b];
      var want = (1 - nightMix) * flyOn;
      f.vis += (want - f.vis) * Math.min(1, dt * 2);
      if (f.vis < 0.03) continue;
      if (moving) {
        f.nt -= dt;
        var near = T - lastMove < 3 && Math.hypot(mx * W - f.x, my * H - f.y) < 340;
        if (f.nt < 0) {
          f.nt = rand(1.6, 3.4);
          if (near && Math.random() < 0.6) { f.tx = mx * W + rand(-60, 60); f.ty = my * H + rand(-60, 40); }
          else {
            var narrow = W > 900;
            f.tx = narrow ? rand(0.3, 0.7) * W : rand(0.1, 0.9) * W;
            f.ty = rand(0.18, 0.7) * H;
          }
        }
        var dx = f.tx - f.x, dy = f.ty - f.y, dist = Math.hypot(dx, dy) || 1;
        var sp = Math.min(95, 28 + dist * 0.5);
        f.vx += ((dx / dist) * sp - f.vx) * Math.min(1, dt * 1.6) + Math.sin(T * 3 + f.bob) * 14 * dt;
        f.vy += ((dy / dist) * sp - f.vy) * Math.min(1, dt * 1.6) + Math.cos(T * 2.3 + f.bob) * 14 * dt;
        f.x += f.vx * dt; f.y += f.vy * dt;
        f.ph += f.fs * dt; f.bob += dt * 2.4;
      }
      drawFly(f, f.vis);
    }
    ctx.globalAlpha = 1;
  }

  var minGap = 1000 / 30;
  function frame(now) {
    if (!running) return;
    if (document.hidden || document.documentElement.classList.contains("intro-active") || now - last < minGap - 2) {
      requestAnimationFrame(frame); return;
    }
    var dt = Math.min((now - last) / 1000, 0.12);
    last = now; T += dt;
    px += (tx - px) * Math.min(1, dt * 3.2);
    py += (ty - py) * Math.min(1, dt * 3.2);
    var ax = Math.round(px * 100) / 100, ay = Math.round(py * 100) / 100;
    if (ax !== pxPix || ay !== pyPix) {
      pxPix = ax; pyPix = ay;
      if (sun) sun.style.transform = "translate(" + (-ax * 16) + "px," + (-ay * 8) + "px)";
      if (hills) hills.style.transform = "translate(" + (-ax * 12) + "px," + (-ay * 4) + "px) scale(1.04)";
    }
    draw(dt);
    requestAnimationFrame(frame);
  }

  document.addEventListener("pointermove", function (e) {
    mx = e.clientX / (W || 1); my = e.clientY / (H || 1);
    tx = (mx - 0.5) * 2; ty = (my - 0.5) * 2;
    lastMove = T;
  });
  window.WallFps = function (f) { minGap = 1000 / f; };
  window.addEventListener("resize", size);
  new MutationObserver(readMode).observe(html, { attributes: true, attributeFilter: ["data-theme", "data-season"] });

  size();
  readMode();
  nightMix = nightTarget;
  if (!reduce) {
    running = true; last = performance.now();
    requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) running = false;
      else if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    });
  }
  return { size: size };
})();
