// Two small effects: the number rain behind the sign-in screen, and counting point totals.
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var canvas = document.getElementById('rain'), ctx = canvas.getContext('2d');
  var drops = [], W = 0, H = 0, last = 0, SIZE = 18;
  function paint() {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,.08)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#3ecf8e';
    ctx.font = '13px ui-monospace,Menlo,monospace';
    drops.forEach(function (d, i) {
      var before = Math.floor(d.y);
      d.y += d.speed;
      if (Math.floor(d.y) !== before) ctx.fillText(String(Math.random() * 10 | 0), i * SIZE + 4, Math.floor(d.y) * SIZE);
      if (d.y * SIZE > H && Math.random() > .975) d.y = 0;
    });
  }
  function resize() {
    // phones resize when the address bar slides; only rebuild on real changes
    if (W === innerWidth && Math.abs(H - innerHeight) < 120) return;
    W = canvas.width = innerWidth;
    H = canvas.height = innerHeight;
    drops = Array.from({ length: Math.ceil(W / SIZE) }, function () {
      return { y: Math.random() * H / SIZE, speed: .2 + Math.random() * .3 };
    });
    for (var i = 0; i < 90; i++) paint();
  }
  function tick(t) {
    requestAnimationFrame(tick);
    // nothing to draw once someone is signed in
    if (document.hidden || calm.matches || t - last < 60 || !document.body.classList.contains('signed-out')) return;
    last = t;
    paint();
  }
  window.DockFX = {
    count: function (el, from, to) {
      if (calm.matches || from === to) return;
      var start = performance.now();
      (function frame(t) {
        var k = Math.min(1, Math.max(0, (t - start) / 500));
        el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1 && el.isConnected) requestAnimationFrame(frame);
      })(start);
    }
  };
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(tick);
})();
