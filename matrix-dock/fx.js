// Visual effects: falling-number rain, burst of digits, title decode, glass sheen and tilt.
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  function digit() { return String(Math.random() * 10 | 0); }

  var rain = document.getElementById('rain'), rc = rain.getContext('2d');
  var fxc = document.getElementById('fx'), fc = fxc.getContext('2d');
  var drops = [], W = 0, H = 0, last = 0, SIZE = 17;
  function fit(c, ctx) {
    var dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function resize() {
    // phones resize when the address bar slides; only rebuild on real changes
    if (W === innerWidth && Math.abs(H - innerHeight) < 120) return;
    W = innerWidth; H = innerHeight;
    fit(rain, rc); fit(fxc, fc);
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
  function tick(t) {
    requestAnimationFrame(tick);
    if (document.hidden || calm.matches || t - last < 45) return;
    last = t;
    paint();
  }

  var bits = [], running = false;
  function step() {
    fc.clearRect(0, 0, innerWidth, innerHeight);
    bits = bits.filter(function (b) { return b.life > 0; });
    bits.forEach(function (b) {
      b.vy += .28; b.x += b.vx; b.y += b.vy; b.life--;
      fc.globalAlpha = Math.min(1, b.life / 30);
      fc.fillStyle = b.color;
      fc.font = 'bold ' + b.size + 'px ui-monospace,monospace';
      fc.fillText(b.ch, b.x, b.y);
    });
    running = bits.length > 0;
    if (running) requestAnimationFrame(step);
  }

  window.DockFX = {
    burst: function () {
      if (calm.matches) return;
      for (var i = 0; i < 70; i++) bits.push({
        x: innerWidth / 2, y: innerHeight / 3, vx: (Math.random() - .5) * 13, vy: -Math.random() * 11,
        life: 50 + Math.random() * 35, size: 13 + Math.random() * 14, ch: digit(),
        color: ['#39ff8f', '#d4ffe6', '#eeff7d', '#86f4ff', '#fff'][i % 5]
      });
      if (!running) { running = true; requestAnimationFrame(step); }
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
