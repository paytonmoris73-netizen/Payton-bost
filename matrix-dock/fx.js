// Visual effects: falling-number rain, burst of digits, title decode, glass sheen and tilt.
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  function digit() { return String(Math.random() * 10 | 0); }

  var rain = document.getElementById('rain'), rc = rain.getContext('2d');
  var fxc = document.getElementById('fx'), fc = fxc.getContext('2d');
  var drops = [], W = 0, H = 0, last = 0, SIZE = 17;
  // The rain sits behind frosted glass, so it is drawn at 1x: a quarter of the pixels on sharp screens.
  function fit(c, ctx, max) {
    var dpr = Math.min(devicePixelRatio || 1, max);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function resize() {
    // phones resize when the address bar slides; only rebuild on real changes
    if (W === innerWidth && Math.abs(H - innerHeight) < 120) return;
    W = innerWidth; H = innerHeight;
    fit(rain, rc, 1); fit(fxc, fc, 1.5);
    drops = Array.from({ length: Math.ceil(W / SIZE) }, function () {
      return { y: Math.random() * H / SIZE, speed: .45 + Math.random() * .65 };
    });
    for (var i = 0; i < 90; i++) paint(); // start with a full screen, not an empty one
  }
  function paint() {
    rc.globalCompositeOperation = 'destination-out';
    rc.fillStyle = 'rgba(0,0,0,.075)';
    rc.fillRect(0, 0, W, H);
    rc.globalCompositeOperation = 'source-over';
    rc.font = 'bold ' + (SIZE - 2) + 'px ui-monospace,Menlo,Consolas,monospace';
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i], before = Math.floor(d.y);
      d.y += d.speed;
      if (Math.floor(d.y) !== before) {
        var y = Math.floor(d.y) * SIZE;
        rc.clearRect(i * SIZE, y - SIZE + 4, SIZE, SIZE);
        rc.fillStyle = Math.random() < .08 ? '#f0fff6' : '#2dff88';
        rc.fillText(digit(), i * SIZE + 3, y);
      }
      if (d.y * SIZE > H && Math.random() > .975) d.y = 0;
    }
  }
  var seen = 0, slow = 0;
  function tick(t) {
    requestAnimationFrame(tick);
    if (seen && !document.hidden && t - seen < 500) {
      slow = t - seen > 30 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 45) document.documentElement.classList.add('lite');
    }
    seen = t;
    if (document.hidden || calm.matches || t - last < 45) return;
    last = t;
    paint();
  }

  // One shared canvas for every burst. Movement follows real time, so it is
  // equally fast on 60Hz and 120Hz screens, and particles are capped.
  var bits = [], rings = [], running = false, prev = 0, MAX = 260;
  function step(t) {
    var dt = prev ? Math.min(3, (t - prev) / 16.7) : 1;
    prev = t;
    fc.clearRect(0, 0, innerWidth, innerHeight);
    fc.globalCompositeOperation = 'lighter';
    rings = rings.filter(function (r) { return r.life > 0; });
    rings.forEach(function (r) {
      r.life -= .03 * dt; r.size += r.grow * dt;
      if (r.life <= 0 || r.size <= 0) return;
      fc.globalAlpha = Math.max(0, r.life);
      fc.strokeStyle = r.color; fc.lineWidth = 2 + 7 * r.life;
      fc.beginPath(); fc.arc(r.x, r.y, r.size, 0, 6.284); fc.stroke();
    });
    bits = bits.filter(function (b) { return b.life > 0; });
    bits.forEach(function (b) {
      b.vy += .2 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; b.turn += b.spin * dt;
      fc.globalAlpha = Math.max(0, Math.min(1, b.life / 28));
      if (b.ch) {
        fc.fillStyle = b.color;
        fc.font = 'bold ' + b.size + 'px ui-monospace,monospace';
        fc.fillText(b.ch, b.x, b.y);
      } else { // a flying chain link
        fc.strokeStyle = b.color; fc.lineWidth = 3;
        fc.beginPath(); fc.ellipse(b.x, b.y, b.size * .62, b.size * .34, b.turn, 0, 6.284); fc.stroke();
      }
    });
    fc.globalAlpha = 1;
    fc.globalCompositeOperation = 'source-over';
    running = bits.length + rings.length > 0;
    if (running) requestAnimationFrame(step); else fc.clearRect(0, 0, innerWidth, innerHeight);
  }
  function go() { if (!running) { running = true; prev = 0; requestAnimationFrame(step); } }
  function spray(x, y, n, speed, colors, links) {
    n = Math.min(n, MAX - bits.length);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.284, v = speed * (.35 + Math.random() * .75);
      bits.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.5, life: 42 + Math.random() * 34,
        size: 13 + Math.random() * 12, ch: links && i % 4 === 0 ? '' : digit(),
        color: colors[i % colors.length], turn: a, spin: (Math.random() - .5) * .3
      });
    }
  }

  window.DockFX = {
    burst: function () {
      if (calm.matches) return;
      spray(innerWidth / 2, innerHeight / 3, 70, 11, ['#39ff8f', '#d4ffe6', '#eeff7d', '#86f4ff', '#fff']);
      go();
    },
    // Archer Matrix: shockwaves, green digits and broken chain links
    arch: function (x, y, strength) {
      if (calm.matches || document.hidden) return;
      var k = strength || 1;
      rings.push({ x: x, y: y, size: 20, grow: 11 * k + 3, life: 1, color: '#39ff8f' });
      rings.push({ x: x, y: y, size: 4, grow: 7 * k + 2, life: .85, color: '#0fbf5c' });
      spray(x, y, Math.round(90 * k), 8 + 8 * k, ['#39ff8f', '#12c964', '#b9ffd6', '#eeff7d'], true);
      go();
    },
    decode: function (el) {
      var word = el.textContent;
      if (calm.matches) return;
      var n = 0;
      var id = setInterval(function () {
        n += .4;
        el.textContent = word.split('').map(function (c, i) { return i < n || c === ' ' ? c : digit(); }).join('');
        if (n >= word.length || !el.isConnected) { clearInterval(id); el.textContent = word; }
      }, 35);
    },
    count: function (el, from, to) {
      if (calm.matches || from === to) return;
      var start = performance.now();
      (function frame(t) {
        var k = Math.min(1, Math.max(0, (t - start) / 700));
        el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1 && el.isConnected) requestAnimationFrame(frame);
      })(start);
    }
  };

  var tilted = null;
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !e.target.closest) return;
    var g = e.target.closest('.glass');
    var card = g && g.classList.contains('card') && !calm.matches ? g : null;
    if (tilted && tilted !== card) tilted.style.transform = '';
    tilted = card;
    if (!g) return;
    var r = g.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    g.style.setProperty('--mx', x + 'px');
    g.style.setProperty('--my', y + 'px');
    if (card) card.style.transform = 'perspective(900px) translateY(-6px) rotateX(' + ((.5 - y / r.height) * 5) + 'deg) rotateY(' + ((x / r.width - .5) * 5) + 'deg)';
  });
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(tick);
})();
