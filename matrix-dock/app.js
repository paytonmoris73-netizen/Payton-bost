(function () {
  'use strict';
  var api = window.DockBackend, FX = window.DockFX, TERMS = window.DOCK_TERMS, SITES = window.DOCK_SITES;
  var app = document.getElementById('app'), modal = document.getElementById('modal'), toasts = document.getElementById('toasts');
  var TOKEN = 'matrixdock.token', TIERS = { standard: 'Standard', pro: 'Pro', archer: 'Archer Matrix' };
  var STATUS = { pending: 'waiting', confirmed: 'confirmed', rejected: 'refused', cancelled: 'cancelled', refunded: 'refunded', done: 'given', active: 'active', paused: 'paused', ended: 'ended' };
  var S = null, token = read(), tab = 'shop', ownerView = 'requests';
  var mode = 'login', term = 'month', busy = false, snapshot = '', seenWaiting = null, seenUnlocks = null, shownPoints = 0, latest = 0, drawn = '';

  var MARK = '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#3ecf8e"/><path d="M9 8v11M16 13v11M23 8v7" stroke="#05140d" stroke-width="3" stroke-linecap="round"/><circle cx="9" cy="24" r="1.6" fill="#05140d"/><circle cx="23" cy="21" r="1.6" fill="#05140d"/></svg>';
  var PATHS = {
    shop: 'M4 8h16l-1 12H5zM9 8a3 3 0 0 1 6 0', mine: 'M4 6h16v12H4zM4 10h16', points: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
    history: 'M7 4h10v16l-2.5-1.5L12 20l-2.5-1.5L7 20zM10 9h4M10 13h4', sites: 'M14 5h5v5M19 5l-8 8M18 14v5H5V6h5', owner: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', check: 'M5 12.5l4.5 4.5L19 7.5'
  };
  // Simple original artwork for the snack and gift card tiles.
  var ARTS = { smarties: 'Candy', cookie: 'Cookie', chips: 'Chip bag', giftcard: 'Gift card', gift: 'Gift box' };
  var DRAW = {
    smarties: [['#f2777f', 38, 40], ['#e8b44c', 62, 32], ['#3ecf8e', 82, 46], ['#6fb7ff', 50, 60], ['#c79bff', 72, 64]]
      .map(function (c) { return '<ellipse cx="' + c[1] + '" cy="' + c[2] + '" rx="13" ry="11" fill="' + c[0] + '"/><ellipse cx="' + (c[1] - 4) + '" cy="' + (c[2] - 4) + '" rx="4" ry="2.5" fill="#fff" opacity=".55"/>'; }).join(''),
    cookie: '<circle cx="60" cy="48" r="32" fill="#c98f52"/><circle cx="60" cy="48" r="32" fill="none" stroke="#a9713a" stroke-width="3"/><g fill="#4a2b17"><circle cx="49" cy="36" r="5"/><circle cx="71" cy="42" r="4.5"/><circle cx="56" cy="56" r="5.5"/><circle cx="73" cy="63" r="4"/><circle cx="42" cy="54" r="3.5"/></g>',
    chips: '<path d="M38 16h44l-4 8 5 48-4 8H41l-4-8 5-48z" fill="#e8b44c"/><path d="M38 16h44l-4 8H42zM41 80h38l4-8H37z" fill="#c8902c"/><ellipse cx="60" cy="50" rx="16" ry="12" fill="#fff3cf"/><path d="M51 52q9-13 19-3-8 10-19 3z" fill="#e8a53a"/>',
    giftcard: '<rect x="24" y="24" width="72" height="48" rx="7" fill="#3ecf8e"/><path d="M46 24v48M24 46h72" stroke="#05140d" stroke-width="5"/><path d="M46 46c-18-4-16-20-6-16 5 2 6 9 6 16zm0 0c18-4 16-20 6-16-5 2-6 9-6 16z" fill="none" stroke="#05140d" stroke-width="4"/>',
    gift: '<rect x="32" y="40" width="56" height="40" rx="4" fill="#3ecf8e"/><rect x="28" y="30" width="64" height="14" rx="4" fill="#52dc9d"/><path d="M60 30v50" stroke="#05140d" stroke-width="7"/><path d="M60 30c-20-2-18-20-6-15 5 2 6 8 6 15zm0 0c20-2 18-20 6-15-5 2-6 8-6 15z" fill="none" stroke="#e8b44c" stroke-width="4"/>'
  };
  function art(name) { return '<div class="art"><svg viewBox="0 0 120 96" aria-hidden="true">' + (DRAW[name] || DRAW.gift) + '</svg></div>'; }
  function isTreat(x) { return x.category === 'treat'; }
  function plansOnly() { return S.items.filter(function (i) { return !isTreat(i); }); }
  function toHandOver(r) { return r.category === 'treat' && r.status === 'confirmed'; }
  function icon(name) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + PATHS[name] + '"/></svg>'; }
  function read() {
    try { return sessionStorage.getItem(TOKEN) || localStorage.getItem(TOKEN) || ''; } catch (e) { return ''; }
  }
  function keep(t, remember) {
    token = t;
    try {
      sessionStorage.removeItem(TOKEN); localStorage.removeItem(TOKEN);
      if (t) (remember ? localStorage : sessionStorage).setItem(TOKEN, t);
    } catch (e) { /* still signed in until the page closes */ }
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  // A symbol goes in front ($5); a word goes after (2 snacks, 1 snack).
  function priceText(c) {
    var unit = S.settings.currency, n = (c / 100).toFixed(c % 100 ? 2 : 0);
    if (!/[a-z]/i.test(unit)) return unit + n;
    return n + ' ' + (c === 100 ? unit.replace(/s$/i, '') : unit);
  }
  function money(c) { return esc(priceText(c)); }
  function when(d) { return new Date(d).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  var PER = { month: '/mo', year: '/yr', once: '' }, LENGTH = { month: '1 month', year: '1 year' };
  function isCash(m) { return /cash|money/i.test(m); }
  function expired(p) { return p.status === 'active' && Date.parse(p.endsAt) < Date.now(); }
  function day(d) { return new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
  function earns(tier, cents) { return Math.floor(cents / 100 * S.settings.pointsPerUnit * S.settings.mult[tier] + 1e-9); }
  function byId(list, id) { return list.find(function (x) { return x.id === id; }); }
  function isPending(r) { return r.status === 'pending'; }
  function hasMessage(p) { return !!p.userMsg; }
  function waitingCount() { return S.requests.filter(isPending).length + S.requests.filter(toHandOver).length + S.plans.filter(hasMessage).length; }
  function empty(t) { return '<div class="panel empty">' + t + '</div>'; }
  function toast(msg, bad) {
    var t = document.createElement('div');
    t.className = 'toast' + (bad ? ' bad' : '');
    t.textContent = msg;
    // an open <dialog> sits above everything, so show the message inside it
    (modal.open ? modal : toasts).appendChild(t);
    setTimeout(function () { t.style.opacity = 0; setTimeout(function () { t.remove(); }, 400); }, 2600);
    while (toasts.children.length > 2) toasts.firstChild.remove();
  }

  // ---------- server calls ----------
  function refresh(quiet) {
    if (!token) return Promise.resolve(showAuth());
    var asked = token, turn = ++latest;
    return api.call('state', {}, token).then(function (s) {
      if (asked !== token || turn !== latest) return;
      var first = !S, next = JSON.stringify(s);
      S = s;
      if (first && s.me.isOwner) tab = 'owner';
      if (s.me.isOwner) {
        var n = waitingCount();
        if (seenWaiting !== null && n > seenWaiting) { toast('New request just came in!'); }
        seenWaiting = n;
        var unlocks = s.requests.filter(function (r) { return r.kind === 'points'; });
        if (seenUnlocks !== null && unlocks.length > seenUnlocks) toast(unlocks[0].username + ' bought ' + unlocks[0].name + ' with points');
        seenUnlocks = unlocks.length;
      }
      if (quiet && next === snapshot) return;
      // don't yank the page out from under someone who is typing
      if (quiet && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && app.contains(document.activeElement)) return;
      snapshot = next;
      render(first || !quiet);
    }).catch(function (e) {
      if (asked !== token) return;
      if (/sign in again/i.test(e.message)) { signOutLocal(); toast(e.message, true); }
      else if (!quiet) { toast(e.message, true); if (!S) showRetry(); }
    });
  }

  // Runs one change, blocks double clicks, then reloads.
  function act(action, args, done) {
    if (busy) return Promise.resolve();
    busy = true;
    var ok = modal.querySelector('.btn.primary');
    if (ok) ok.disabled = true;
    return api.call(action, args, token).then(function (res) {
      if (modal.open) modal.close();
      if (done) done(res);
      return refresh(true);
    }).catch(function (e) {
      if (ok) ok.disabled = false;
      toast(e.message, true);
      return refresh(true);
    }).finally(function () { busy = false; });
  }

  // ---------- sign in ----------
  function showRetry() {
    app.innerHTML = '<div class="auth"><h1>OFFLINE</h1><p class="mut">Could not load the dock.</p><button class="btn primary" data-do="retry">Try again</button></div>';
  }
  function showAuth() {
    S = null;
    var up = mode === 'signup';
    document.body.classList.add('signed-out');
    var point = function (t) { return '<li>' + icon('check') + '<span>' + t + '</span></li>'; };
    app.innerHTML = '<div class="auth"><section class="intro">' + MARK + '<h1>' + esc(siteName()) + '</h1><p>Your plans, points and payments in one place.</p>' +
      '<ul>' + point('Choose a monthly or yearly plan') + point('Pay in person, then send your confirmation') + point('Earn points and use them to unlock plans') + '</ul></section>' +
      '<div class="authbox"><form class="panel" id="authForm" novalidate>' +
      '<div class="seg"><button type="button" data-do="mode" data-v="login" aria-pressed="' + !up + '">Sign in</button><button type="button" data-do="mode" data-v="signup" aria-pressed="' + up + '">Create account</button></div>' +
      '<label>Username<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required></label>' +
      '<label>Password<input name="password" type="password" autocomplete="' + (up ? 'new-password' : 'current-password') + '" maxlength="72" required></label>' +
      '<label class="check"><input type="checkbox" name="remember" checked> Keep me signed in</label>' +
      (up ? '<label class="check"><input type="checkbox" name="agreed"> I agree to the Terms of Service</label>' : '') +
      '<div class="err" role="alert"></div><button class="btn primary">' + (up ? 'Create my account' : 'Sign in') + '</button>' +
      (up ? '<p class="mut">Username: letters, numbers and _. Password: 6 or more characters.</p>' : '<p class="mut">Forgot your password? Ask the owner to reset it.</p>') + '</form>' +
      '<button class="link" data-do="terms">Read the Terms of Service</button>' +
      (api.online ? '' : '<p class="mut">Preview mode: everything is saved on this device only.</p>') +
      (api.storageOk() ? '' : '<p class="err">This browser is blocking storage, so new accounts will be lost when you close the page.</p>') + '</div></div>';
  }
  function submitAuth(form) {
    if (busy) return;
    busy = true;
    var f = form.elements, btn = form.querySelector('.btn.primary'), err = form.querySelector('.err');
    var remember = f.remember.checked;
    btn.disabled = true; err.textContent = '';
    api.call(mode, { username: f.username.value, password: f.password.value, agreed: !!(f.agreed && f.agreed.checked) }).then(function (res) {
      keep(res.token, remember);
      tab = 'shop'; ownerView = 'requests'; snapshot = ''; seenWaiting = null; seenUnlocks = null;
      return refresh().then(function () { if (S) { toast('Welcome, ' + S.me.username); } });
    }).catch(function (e) {
      err.textContent = e.message;
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
      btn.disabled = false;
    }).finally(function () { busy = false; });
  }
  function siteName() {
    try { return localStorage.getItem('matrixdock.name') || 'Matrix Dock'; } catch (e) { return 'Matrix Dock'; }
  }
  function signOutLocal() {
    keep('', false); S = null; snapshot = ''; mode = 'login'; shownPoints = 0; drawn = '';
    app.innerHTML = '';
    if (modal.open) modal.close();
    showAuth();
  }

  // ---------- page shell ----------
  function shell() {
    document.body.classList.remove('signed-out');
    if (app.querySelector('nav')) return;
    app.innerHTML = '<header><span class="brand">' + MARK + '<span class="logo"></span></span><span class="pill"><b>0</b> pts</span><button class="btn small" data-do="account"></button></header>' +
      '<nav aria-label="Main"></nav><div class="shell"><div id="banner"></div><main></main><footer><button class="link" data-do="terms">Terms of Service</button></footer></div>';
  }
  function renderNav() {
    var nav = app.querySelector('nav');
    var tabs = [['shop', 'Shop'], ['mine', 'Plans'], ['points', 'Points'], ['history', 'Orders'], ['sites', 'Sponsors']];
    if (S.me.isOwner) tabs.push(['owner', 'Dashboard', waitingCount()]);
    if (nav.querySelectorAll('button').length !== tabs.length) {
      nav.innerHTML = tabs.map(function (t) { return '<button data-do="tab" data-v="' + t[0] + '"></button>'; }).join('');
    }
    tabs.forEach(function (t) {
      var b = nav.querySelector('[data-v="' + t[0] + '"]');
      b.innerHTML = icon(t[0]) + '<span>' + t[1] + '</span>' + (t[2] ? '<span class="badge">' + t[2] + '</span>' : '');
      if (tab === t[0]) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  function render(animate) {
    if (!S) return;
    if (tab === 'owner' && !S.me.isOwner) tab = 'shop';
    shell();
    var moved = drawn !== tab;
    drawn = tab;
    animate = animate || moved;
    var y = moved ? 0 : scrollY, main = app.querySelector('main'), pts = app.querySelector('.pill b');
    app.querySelector('#banner').innerHTML = api.storageOk() ? '' : '<div class="panel banner">This browser is blocking storage, so nothing will be saved after you close the page.</div>';
    app.querySelector('.logo').textContent = document.title = S.settings.siteName;
    app.querySelector('header .btn').textContent = S.me.username;
    pts.textContent = S.me.points;
    if (shownPoints !== S.me.points) FX.count(pts, shownPoints, S.me.points);
    shownPoints = S.me.points;
    try { localStorage.setItem('matrixdock.name', S.settings.siteName); } catch (e) {}
    main.className = '';
    main.innerHTML = VIEWS[tab]();
    if (animate) { void main.offsetWidth; main.className = 'enter'; }
    renderNav();
    scrollTo(0, y);
  }

  // ---------- views ----------
  function requestRow(r, admin) {
    var id = esc(r.id), buttons = '';
    if (admin && r.status === 'pending') buttons = '<button class="btn primary small" data-do="confirm" data-id="' + id + '">Confirm</button><button class="btn small" data-do="modify" data-id="' + id + '">Modify</button><button class="btn danger small" data-do="reject" data-id="' + id + '">Refuse</button>';
    else if (admin && (r.status === 'confirmed' || r.status === 'done')) buttons = (toHandOver(r) ? '<button class="btn primary small" data-do="give" data-id="' + id + '">Mark given</button>' : '') +
      '<button class="btn danger small" data-do="refund" data-id="' + id + '">Refund</button>';
    else if (!admin && r.status === 'pending') buttons = '<button class="btn danger small" data-do="cancel" data-id="' + id + '">Cancel</button>';
    var paid = r.kind === 'points' ? r.points + ' points' + (isTreat(r) ? '' : ' · 1 month') : money(r.price) + PER[r.term] + ' · ' + (isCash(r.payMethod) ? '' : 'snack: ') + esc(r.payMethod);
    return '<div class="panel row"><div class="grow"><b>' + esc(r.name) + '</b>' + (admin ? ' · ' + esc(r.username) : '') + ' <span class="status ' + esc(r.status) + '">' + (toHandOver(r) ? (admin ? 'to hand over' : 'ready to collect') : STATUS[r.status]) + '</span><br>' +
      paid + (r.kind === 'money' ? ' · earns ' + r.points + ' pts' : '') +
      '<br><span class="mut">' + esc(r.code) + ' · ' + when(r.createdAt) + (admin ? ' · had ' + r.balanceAt + ' pts when sent' : '') + '</span>' +
      (r.proof ? '<span class="quote"><b>How they paid:</b> ' + esc(r.proof) + '</span>' : '') +
      (r.ownerMsg ? '<span class="quote"><b>Owner:</b> ' + esc(r.ownerMsg) + '</span>' : '') + '</div>' + buttons + '</div>';
  }
  function planRow(p, admin) {
    var id = esc(p.id);
    var button = admin ? '<button class="btn small" data-do="manage" data-id="' + id + '">Manage</button>'
      : p.status === 'ended' ? '' : '<button class="btn small" data-do="ask" data-id="' + id + '">' + (p.userMsg ? 'Edit message' : 'Ask for a change') + '</button>';
    var state = expired(p) ? 'ended' : p.status;
    return '<div class="panel row ' + (p.tier === 'archer' && state === 'active' ? 'aura' : '') + '"><div class="grow"><b>' + esc(p.name) + '</b>' + (admin ? ' · ' + esc(p.username) : '') + ' <span class="status ' + esc(state) + '">' + (expired(p) ? 'expired' : STATUS[p.status]) + '</span><br>' +
      '<span class="mut">' + TIERS[p.tier] + ' · ' + (p.term === 'year' ? 'yearly' : 'monthly') + ' · until ' + day(p.endsAt) + '</span>' +
      (p.userMsg ? '<span class="quote"><b>' + (admin ? 'They ask:' : 'You asked:') + '</b> ' + esc(p.userMsg) + '</span>' : '') +
      (p.ownerNote ? '<span class="quote"><b>Owner:</b> ' + esc(p.ownerNote) + '</span>' : '') + '</div>' + button + '</div>';
  }

  var VIEWS = {
    shop: function () {
      var items = plansOnly().filter(function (i) { return i.active; }), open = S.settings.shopOpen;
      var snacks = S.items.filter(function (i) { return i.active && isTreat(i); });
      var feat = function (t) { return '<li>' + icon('check') + '<span>' + t + '</span></li>'; };
      return '<section class="hero"><div><h1>Choose a plan</h1><p>Pay for a plan with cash or a snack, or use your points. Snacks and gift cards cost points.</p>' +
        (open ? '' : '<p class="status pending">The shop is closed right now</p>') + '</div>' +
        '<div class="seg term">' + [['month', 'Monthly'], ['year', 'Yearly']].map(function (t) {
          return '<button type="button" data-do="term" data-v="' + t[0] + '" aria-pressed="' + (term === t[0]) + '">' + t[1] + '</button>';
        }).join('') + '</div></section>' +
        (items.length ? '<div class="grid plans">' + items.map(function (i) {
          var price = term === 'year' ? i.priceYear : i.price, sold = term === 'month' || i.priceYear > 0;
          var short = i.pointsPrice - S.me.points, top = i.tier === 'archer';
          var until = S.plans.reduce(function (end, p) {
            return p.userId === S.me.id && p.name === i.name && p.status === 'active' && !expired(p) && p.endsAt > end ? p.endsAt : end;
          }, '');
          return '<article class="panel card' + (top ? ' top' : '') + '"><div class="tagline"><span class="tag ' + i.tier + '">' + TIERS[i.tier] + '</span>' + (top ? '<span class="best">Top plan</span>' : '') + '</div>' +
            '<h3>' + esc(i.name) + '</h3><p class="mut">' + esc(i.desc) + '</p>' +
            '<div class="price">' + (sold ? money(price) + '<small>' + PER[term] + '</small>' : '—') + '</div>' +
            '<ul class="feats">' + feat(sold ? 'Earns ' + earns(i.tier, price) + ' points' : 'Sold monthly only') +
            (sold ? feat((term === 'year' ? 'One year' : 'One month') + ' of access') : '') +
            (S.settings.weekly[i.tier] ? feat('+' + S.settings.weekly[i.tier] + ' points a week when you pay') : '') +
            (i.pointsPrice ? feat('Or ' + i.pointsPrice + ' points for a month') : '') + '</ul>' +
            (until ? '<p class="status active">✓ Unlocked until ' + day(until) + '</p>' : '') +
            '<div class="stack"><button class="btn primary" data-do="buy" data-id="' + esc(i.id) + '"' + (open && sold ? '' : ' disabled') + '>Get this plan</button>' +
            (i.pointsPrice ? '<button class="btn" data-do="buyPoints" data-id="' + esc(i.id) + '"' + (open && short <= 0 ? '' : ' disabled') + '>' +
              (short > 0 ? short + ' more points to unlock' : 'Unlock with points') + '</button>' : '') + '</div></article>';
        }).join('') + '</div>' : '<h2>Plans</h2>' + empty('No plans here yet.')) +
        (snacks.length ? '<h2 class="section">Snacks and gift cards</h2><div class="grid treats">' + snacks.map(function (i) {
          var short = i.pointsPrice - S.me.points;
          return '<article class="panel card treat">' + art(i.art) + '<h3>' + esc(i.name) + '</h3><p class="mut">' + esc(i.desc) + '</p>' +
            '<div class="stack"><div class="price">' + i.pointsPrice + '<small>points</small></div>' +
            '<button class="btn primary" data-do="buyPoints" data-id="' + esc(i.id) + '"' + (open && short <= 0 ? '' : ' disabled') + '>' +
              (short > 0 ? short + ' more points' : 'Get it') + '</button></div></article>';
        }).join('') + '</div>' : '');
    },
    mine: function () {
      var plans = S.plans.filter(function (p) { return p.userId === S.me.id; });
      return '<h2>My plans</h2>' + (plans.length ? plans.map(function (p) { return planRow(p, false); }).join('')
        : empty('You have no plans yet. Unlock one with points, or send a payment and it shows here once the owner confirms.<br><br><button class="btn primary" data-do="tab" data-v="shop">See plans</button>'));
    },
    points: function () {
      var me = S.me, days = S.settings.expiryDays;
      var goals = S.items.filter(function (i) { return i.active && i.pointsPrice; });
      var weekly = S.plans.filter(function (p) {
        return p.userId === me.id && p.status === 'active' && !p.byPoints && S.settings.weekly[p.tier] && p.nextPointsAt <= p.endsAt && !expired(p);
      });
      return '<div class="stats"><div class="panel stat"><div class="big">' + me.points + '</div>points stacked</div>' +
        '<div class="panel stat"><div class="big">' + (days ? days + 'd' : '∞') + '</div>' + (days ? 'how long new points last' : 'points never expire') +
        (me.nextExpiry ? '<br><span class="status pending">' + me.nextExpiry.amount + ' expire ' + when(me.nextExpiry.at) + '</span>' : '') + '</div></div>' +
        '<p class="code"><button class="btn" data-do="code">Enter a gift code</button></p>' +
        '<h2>Weekly points</h2>' + (weekly.length ? weekly.map(function (p) {
          return '<div class="panel row"><div class="grow">' + esc(p.name) + '<br><span class="mut">Next on ' + day(p.nextPointsAt) + '</span></div><b>+' + S.settings.weekly[p.tier] + '</b></div>';
        }).join('') : empty('Pay for a plan with cash or a snack to get points every week.')) +
        (goals.length ? '<h2>Your progress</h2>' + goals.map(function (i) {
          var pct = Math.min(100, Math.floor(me.points / i.pointsPrice * 100));
          return '<div class="panel row"><div class="grow"><b>' + esc(i.name) + '</b> · ' + i.pointsPrice + ' pts<div class="bar"><i style="width:' + pct + '%"></i></div></div><b>' + pct + '%</b></div>';
        }).join('') : '') +
        '<h2>Point history</h2>' + (S.history.length ? S.history.map(function (h) {
          return '<div class="panel row"><div class="grow">' + esc(h.reason) + '<br><span class="mut">' + when(h.createdAt) +
            (h.expiresAt && h.remaining > 0 ? (Date.parse(h.expiresAt) > Date.now() ? ' · expires ' : ' · expired ') + when(h.expiresAt) : '') + '</span></div><b>' + (h.delta > 0 ? '+' : '') + h.delta + '</b></div>';
        }).join('') : empty('No points yet.'));
    },
    sites: function () {
      return '<h2>Sponsors</h2><div class="grid">' + SITES.map(function (s) {
        return '<article class="panel card"><h3>' + esc(s.name) + '</h3><p class="mut">' + esc(s.note) + '</p>' +
          '<div class="stack"><a class="btn primary" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">Open</a></div></article>';
      }).join('') + '</div><p class="mut note">These open other people\'s websites in a new tab.</p>';
    },
    history: function () {
      var mine = S.requests.filter(function (r) { return r.userId === S.me.id; });
      return '<h2>My orders</h2>' + (mine.length ? mine.map(function (r) { return requestRow(r, false); }).join('') : empty('Nothing sent yet.'));
    },
    owner: function () {
      var sub = [['requests', 'Orders'], ['plans', 'Member plans'], ['shop', 'Edit shop'], ['members', 'Members'], ['settings', 'Settings']];
      return '<h2>Owner dashboard</h2><div class="filters">' + sub.map(function (s) {
        return '<button class="btn small" data-do="sub" data-v="' + s[0] + '" aria-pressed="' + (ownerView === s[0]) + '">' + s[1] + '</button>';
      }).join('') + '</div>' + OWNER[ownerView]();
    }
  };

  var OWNER = {
    requests: function () {
      var waiting = S.requests.filter(isPending).reverse(), asks = S.plans.filter(hasMessage);
      var hand = S.requests.filter(toHandOver).reverse();
      var done = S.requests.filter(function (r) { return !isPending(r) && !toHandOver(r); }).slice(0, 40);
      var cash = 0, snacks = {};
      S.requests.forEach(function (r) {
        if ((r.status !== 'confirmed' && r.status !== 'done') || r.kind !== 'money') return;
        if (isCash(r.payMethod)) cash += r.price; else snacks[r.payMethod] = (snacks[r.payMethod] || 0) + 1;
      });
      var breakdown = Object.keys(snacks).map(function (m) { return esc(m) + ' ×' + snacks[m]; }).join(' · ');
      return '<div class="stats"><div class="panel stat"><div class="big">' + waitingCount() + '</div>waiting for you</div><div class="panel stat"><div class="big">' + S.players.length + '</div>accounts</div><div class="panel stat"><div class="big">' + S.plans.filter(function (p) { return p.status === 'active' && !expired(p); }).length + '</div>active plans</div><div class="panel stat"><div class="big">' + money(cash) + '</div>cash collected' + (breakdown ? '<br><span class="mut">Snacks accepted: ' + breakdown + '</span>' : '') + '</div></div>' +
        '<h2>Waiting orders</h2>' + (waiting.length ? waiting.map(function (r) { return requestRow(r, true); }).join('') : empty('All caught up.')) +
        (hand.length ? '<h2>To hand over</h2>' + hand.map(function (r) { return requestRow(r, true); }).join('') : '') +
        (asks.length ? '<h2>Plan messages</h2>' + asks.map(function (p) { return planRow(p, true); }).join('') : '') +
        (done.length ? '<h2>Recent</h2>' + done.map(function (r) { return requestRow(r, true); }).join('') : '');
    },
    plans: function () {
      return '<h2>Member plans</h2>' + (S.plans.length ? S.plans.map(function (p) { return planRow(p, true); }).join('') : empty('No plans yet.'));
    },
    shop: function () {
      return '<h2>Items in the shop</h2>' + S.items.map(function (i) {
        return '<div class="panel row"><div class="grow"><b>' + esc(i.name) + '</b>' + (i.active ? '' : ' <span class="status">hidden</span>') + '<br><span class="mut">' + (isTreat(i) ? 'Snack or gift card' : TIERS[i.tier]) + ' · ' + (isTreat(i) ? i.pointsPrice + ' pts' : money(i.price) + '/mo') + (i.priceYear ? ' · ' + money(i.priceYear) + '/yr' : '') +
          (i.pointsPrice ? ' or ' + i.pointsPrice + ' pts' : '') + '</span></div><button class="btn small" data-do="item" data-id="' + esc(i.id) + '">Edit</button></div>';
      }).join('') + '<button class="btn primary" data-do="item">Add an item</button>';
    },
    members: function () {
      return '<h2>Members</h2>' + S.players.map(function (p) {
        var id = esc(p.id);
        return '<div class="panel row"><div class="grow"><b>' + esc(p.username) + '</b>' + (p.isOwner ? ' <span class="status confirmed">owner</span>' : '') + '<br><span class="mut">' + p.points + ' pts · joined ' + when(p.createdAt) + ' · ' + (p.signedAt ? 'signed terms ' + day(p.signedAt) : 'terms not signed yet') + '</span></div>' +
          '<button class="btn small" data-do="adjust" data-id="' + id + '">Points</button><button class="btn small" data-do="grant" data-id="' + id + '">Give plan</button>' +
          (p.id === S.me.id ? '' : '<button class="btn small" data-do="reset" data-id="' + id + '">New password</button><button class="btn danger small" data-do="drop" data-id="' + id + '">Delete</button>') + '</div>';
      }).join('');
    },
    settings: function () {
      var s = S.settings;
      var n = function (label, name, v, step) { return field(label, name, v, 'type="number" min="0" step="' + (step || 1) + '"'); };
      return '<h2>Settings</h2><form class="panel hero stack" id="settingsForm" novalidate><label class="check"><input type="checkbox" name="shopOpen"' + (s.shopOpen ? ' checked' : '') + '> Shop is open</label>' +
        field('Site name', 'siteName', s.siteName, 'maxlength="24"') + field('Price unit (snacks, $ …)', 'currency', s.currency, 'maxlength="6"') +
        field('Payment options (separate with commas)', 'payMethods', s.payMethods, 'maxlength="200"') +
        '<label>Payment instructions<textarea name="payNote" maxlength="300" rows="3">' + esc(s.payNote) + '</textarea></label>' +
        n('Points per 1 ' + esc(s.currency.replace(/s$/i, '')) + ' paid', 'pointsPerUnit', s.pointsPerUnit) + n('Days points last (0 = forever)', 'expiryDays', s.expiryDays) +
        n('Weekly points on Standard', 'weeklyStandard', s.weekly.standard) + n('Weekly points on Pro', 'weeklyPro', s.weekly.pro) + n('Weekly points on Archer Matrix', 'weeklyArcher', s.weekly.archer) +
        n('Standard points multiplier', 'standard', s.mult.standard, .1) + n('Pro points multiplier', 'pro', s.mult.pro, .1) + n('Archer Matrix points multiplier', 'archer', s.mult.archer, .1) +
        field('Gift code (empty = off)', 'giftCode', s.giftCode, 'maxlength="20" autocapitalize="characters"') + n('Points the gift code gives', 'giftPoints', s.giftPoints) +
        '<button class="btn primary">Save settings</button></form>';
    }
  };

  // ---------- pop-up forms ----------
  function field(label, name, value, attrs) { return '<label>' + label + '<input name="' + name + '" value="' + esc(value) + '" ' + (attrs || '') + '></label>'; }
  function area(label, name, value, hint) { return '<label>' + label + '<textarea name="' + name + '" rows="3" maxlength="300" placeholder="' + (hint || '') + '">' + esc(value) + '</textarea></label>'; }
  function select(label, name, options, chosen) {
    return '<label>' + label + '<select name="' + name + '">' + options.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(chosen) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select></label>';
  }
  function open(title, body, okLabel, onOk, extra) {
    modal.innerHTML = '<h3>' + title + '</h3><form novalidate>' + body + '<div class="actions">' + (extra || '') +
      '<button type="button" class="btn" data-do="close">Close</button>' + (okLabel ? '<button class="btn primary">' + okLabel + '</button>' : '') + '</div></form>';
    modal.querySelector('form').onsubmit = function (e) { e.preventDefault(); if (onOk) onOk(this.elements); };
    if (!modal.open) modal.showModal();
  }
  function sure(title, message, label, yes) { open(title, '<p>' + message + '</p>', label, yes); }
  // Number('') is 0, so send empty boxes as-is and let the check reject them
  function num(v) { return String(v).trim() === '' ? '' : Number(v); }
  function sent(res) { tab = 'history'; toast('Sent! Your code is ' + res.code); }

  function termsHtml() {
    return '<div class="terms"><p class="mut">Last updated ' + TERMS.updated + '</p>' + TERMS.sections.map(function (s) {
      return '<h4>' + esc(s[0]) + '</h4>' + s[1].map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
    }).join('') + '</div>';
  }
  // Shown inside the order form until the member has signed once.
  function signBox() {
    if (S.me.signedAt) return '<p class="mut small">You signed the Terms of Service on ' + day(S.me.signedAt) + '.</p>';
    return '<div class="sign"><details><summary>Read the Terms of Service</summary>' + termsHtml() + '</details>' +
      '<label>Sign here: type your username to agree<input name="signature" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="' + esc(S.me.username) + '"></label></div>';
  }
  function signature(f) { return f.signature ? f.signature.value : ''; }

  // ---------- clicks ----------
  var ACTIONS = {
    retry: function () { refresh(); },
    mode: function (el) { if (mode !== el.dataset.v) { mode = el.dataset.v; showAuth(); } },
    term: function (el) { term = el.dataset.v; render(false); },
    tab: function (el) { tab = el.dataset.v; render(true); },
    sub: function (el) { ownerView = el.dataset.v; render(true); },
    close: function () { modal.close(); },
    buy: function (el, id) {
      var i = byId(S.items, id), per = isTreat(i) ? 'once' : term, price = per === 'year' ? i.priceYear : i.price;
      var ways = S.settings.payMethods.split(',').map(function (m) { return m.trim(); }).filter(Boolean);
      open('Confirm: ' + esc(i.name) + ' · ' + money(price) + PER[per],
        '<p class="mut">' + esc(S.settings.payNote) + '</p>' +
        select('Cash or snack?', 'payMethod', ways.map(function (m) { return [m, m]; })) +
        area('Your payment confirmation', 'proof', '', 'e.g. Gave you cash at lunch on Monday') + signBox(),
        'Send to owner', function (f) {
          act('send_request', { itemId: id, kind: 'money', term: per, expectedCost: price, payMethod: f.payMethod.value, proof: f.proof.value, signature: signature(f) }, sent);
        });
    },
    buyPoints: function (el, id) {
      var i = byId(S.items, id);
      open((isTreat(i) ? 'Order ' : 'Unlock ') + esc(i.name), '<p>You have <b>' + S.me.points + '</b> points. This uses <b>' + i.pointsPrice + '</b>' + (isTreat(i) ? '. The owner hands it to you.' : ' and unlocks 1 month right away. Months unlocked with points earn no weekly points.') + '</p>' + signBox(),
        isTreat(i) ? 'Order now' : 'Unlock now', function (f) {
          act('send_request', { itemId: id, kind: 'points', expectedCost: i.pointsPrice, signature: signature(f) }, function () {
            tab = isTreat(i) ? 'history' : 'mine'; toast(i.name + (isTreat(i) ? ' ordered!' : ' unlocked!'));
          });
        });
    },
    cancel: function (el, id) { sure('Cancel request?', 'Any points you used come straight back.', 'Yes, cancel it', function () { act('cancel_request', { id: id }, function () { toast('Cancelled'); }); }); },
    ask: function (el, id) {
      var p = byId(S.plans, id);
      open('Manage ' + esc(p.name), area('Tell the owner what you want changed', 'message', p.userMsg, 'e.g. Please pause it, or upgrade me'), 'Send', function (f) {
        act('message_plan', { id: id, message: f.message.value }, function () { toast('Sent to the owner'); });
      });
    },
    confirm: function (el, id) {
      var r = byId(S.requests, id);
      var check = r.kind === 'points' ? 'They paid with ' + r.points + ' points.' :
        'Accept only if they really gave you ' + (isCash(r.payMethod) ? money(r.price) + ' in person.' : 'the snack (' + esc(r.payMethod) + ') in person.') + ' They get ' + r.points + ' points.';
      sure('Confirm ' + esc(r.name) + ' for ' + esc(r.username) + '?', check, 'Accept purchase', function () {
        act('decide_request', { id: id, decision: 'confirm', expectedItemId: r.itemId, expectedTerm: r.term }, function () { toast('Confirmed');  });
      });
    },
    give: function (el, id) { act('decide_request', { id: id, decision: 'give' }, function () { toast('Marked as given'); }); },
    reject: function (el, id) { sure('Refuse request?', 'They will see it as refused. Used points go back to them.', 'Refuse', function () { act('decide_request', { id: id, decision: 'reject' }, function () { toast('Refused'); }); }); },
    refund: function (el, id) { sure('Refund purchase?', 'This ends the plan and undoes the points. Give any money back yourself.', 'Refund', function () { act('decide_request', { id: id, decision: 'refund' }, function () { toast('Refunded'); }); }); },
    modify: function (el, id) {
      var r = byId(S.requests, id);
      var plan = r.kind === 'money' && byId(S.items, r.itemId)
        ? select('Item', 'itemId', S.items.filter(function (i) { return isTreat(i) === isTreat(r); }).map(function (i) { return [i.id, i.name]; }), r.itemId) + (isTreat(r) ? '' : select('Length', 'term', Object.keys(LENGTH).map(function (k) { return [k, LENGTH[k]]; }), r.term))
        : '<p class="mut">Plan: ' + esc(r.name) + '</p>';
      open('Modify ' + esc(r.code), plan + area('Message to ' + esc(r.username), 'message', r.ownerMsg), 'Save changes', function (f) {
        act('edit_request', { id: id, itemId: f.itemId ? f.itemId.value : r.itemId, term: f.term ? f.term.value : r.term, message: f.message.value }, function () { toast('Updated'); });
      });
    },
    manage: function (el, id) {
      var p = byId(S.plans, id);
      open(esc(p.name) + ' · ' + esc(p.username),
        (p.userMsg ? '<p class="quote">' + esc(p.userMsg) + '</p><label class="check"><input type="checkbox" name="handled" checked> Mark their message as handled</label>' : '') +
        select('Status', 'status', [['active', 'Active'], ['paused', 'Paused'], ['ended', 'Ended']], p.status) + area('Note they can see', 'note', p.ownerNote),
        'Save', function (f) {
          act('update_plan', { id: id, status: f.status.value, note: f.note.value, handled: !!(f.handled && f.handled.checked) }, function () { toast('Plan updated'); });
        });
    },
    grant: function (el, id) {
      var p = byId(S.players, id);
      if (!plansOnly().length) return toast('Add a plan to the shop first', true);
      open('Give a plan to ' + esc(p.username), select('Plan', 'itemId', plansOnly().map(function (i) { return [i.id, i.name]; })) + select('Length', 'term', Object.keys(LENGTH).map(function (k) { return [k, LENGTH[k]]; })), 'Give plan', function (f) {
        act('grant_plan', { userId: id, itemId: f.itemId.value, term: f.term.value }, function () { toast('Plan added'); });
      });
    },
    item: function (el, id) {
      var i = byId(S.items, id) || { id: '', name: '', category: 'treat', art: 'gift', tier: 'standard', price: 100, priceYear: 200, pointsPrice: 0, desc: '', active: true };
      open(i.id ? 'Edit item' : 'New item',
        field('Name', 'name', i.name, 'maxlength="40"') +
        select('Type', 'category', [['plan', 'Plan'], ['treat', 'Snack or gift card']], i.category) +
        select('Picture (snacks and gift cards)', 'art', Object.keys(ARTS).map(function (k) { return [k, ARTS[k]]; }), i.art || 'gift') +
        select('Level (plans only)', 'tier', Object.keys(TIERS).map(function (k) { return [k, TIERS[k]]; }), i.tier) +
        field('Price per month (plans only)', 'price', (i.price / 100).toFixed(2), 'type="number" min="0" step="0.01"') +
        field('Price per year (plans only, 0 = monthly only)', 'priceYear', (i.priceYear / 100).toFixed(2), 'type="number" min="0" step="0.01"') +
        field('Price in points (0 = not for points)', 'pointsPrice', i.pointsPrice, 'type="number" min="0"') +
        field('Description', 'desc', i.desc, 'maxlength="200"') +
        '<label class="check"><input type="checkbox" name="active"' + (i.active ? ' checked' : '') + '> Visible in the shop</label>',
        'Save', function (f) {
          var cents = function (v) { return num(v) === '' ? '' : Math.round(Number(v) * 100); };
          act('save_item', { item: { id: i.id, name: f.name.value, category: f.category.value, art: f.art.value, tier: f.tier.value, price: cents(f.price.value), priceYear: cents(f.priceYear.value), pointsPrice: num(f.pointsPrice.value), desc: f.desc.value, active: f.active.checked } }, function () { toast('Saved'); });
        }, i.id ? '<button type="button" class="btn danger" data-do="remove" data-id="' + esc(i.id) + '">Delete</button>' : '');
    },
    remove: function (el, id) {
      sure('Delete this from the shop?', 'Past orders and plans are kept. To just hide it, untick "Visible" instead.', 'Delete', function () { act('delete_item', { id: id }, function () { toast('Deleted'); }); });
    },
    terms: function () {
      open('Terms of Service', termsHtml(), '');
      modal.scrollTop = 0;
    },
    code: function () {
      open('Gift code', field('Type your code', 'code', '', 'maxlength="20" autocapitalize="characters" autocomplete="off"'), 'Get points', function (f) {
        act('use_code', { code: f.code.value }, function (res) { toast('+' + res.points + ' points!'); });
      });
    },
    drop: function (el, id) {
      var p = byId(S.players, id);
      sure('Delete ' + esc(p.username) + '?', 'This removes the account with its orders, plans and points. It cannot be undone.', 'Delete account', function () {
        act('delete_member', { userId: id }, function () { toast('Account deleted'); });
      });
    },
    adjust: function (el, id) {
      var p = byId(S.players, id);
      open('Points for ' + esc(p.username), field('Add (use a minus to remove)', 'delta', '', 'type="number"') + field('Reason', 'reason', '', 'maxlength="80"'), 'Apply', function (f) {
        act('adjust_points', { userId: id, delta: num(f.delta.value), reason: f.reason.value }, function () { toast('Points updated'); });
      });
    },
    reset: function (el, id) {
      var p = byId(S.players, id);
      open('New password for ' + esc(p.username), field('Temporary password (6+ characters)', 'password', '', 'maxlength="72" autocomplete="off"'), 'Set password', function (f) {
        act('reset_password', { userId: id, password: f.password.value }, function () { toast('Password changed'); });
      });
    },
    account: function () {
      open('Account: ' + esc(S.me.username), '<button type="button" class="btn" data-do="password">Change password</button>' +
        (S.ownerExists ? '' : '<button type="button" class="btn" data-do="claim">Owner code</button>') +
        '<button type="button" class="btn danger" data-do="signout">Sign out</button>', '');
    },
    claim: function () {
      open('Owner code', field('Enter the code', 'code', '', 'type="password" inputmode="numeric" autocomplete="off"'), 'Unlock', function (f) {
        act('claim_owner', { code: f.code.value }, function () { tab = 'owner'; toast('Owner panel unlocked'); });
      });
    },
    password: function () {
      open('Change password', field('Current password', 'current', '', 'type="password" autocomplete="current-password"') + field('New password', 'password', '', 'type="password" autocomplete="new-password" maxlength="72"'), 'Save', function (f) {
        act('change_password', { current: f.current.value, password: f.password.value }, function () { toast('Password changed'); });
      });
    },
    signout: function () {
      var t = token;
      signOutLocal();
      api.call('logout', {}, t).catch(function () {});
    }
  };

  // Submit forms from script: some embedded viewers silently block native form
  // submission. Pressing Enter also arrives here, as a click on the form's button.
  document.addEventListener('click', function (e) {
    var send = e.target.closest('form button:not([type="button"])');
    if (!send || send.disabled) return;
    e.preventDefault();
    send.form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-do]');
    if (el && !el.disabled) ACTIONS[el.dataset.do](el, el.dataset.id);
  });
  app.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target.elements;
    if (e.target.id === 'authForm') submitAuth(e.target);
    if (e.target.id === 'settingsForm') {
      if (document.activeElement) document.activeElement.blur();
      act('save_settings', { settings: {
        giftCode: f.giftCode.value, giftPoints: num(f.giftPoints.value), shopOpen: f.shopOpen.checked, siteName: f.siteName.value, currency: f.currency.value, payMethods: f.payMethods.value, payNote: f.payNote.value,
        pointsPerUnit: num(f.pointsPerUnit.value), expiryDays: num(f.expiryDays.value),
        mult: { standard: num(f.standard.value), pro: num(f.pro.value), archer: num(f.archer.value) },
        weekly: { standard: num(f.weeklyStandard.value), pro: num(f.weeklyPro.value), archer: num(f.weeklyArcher.value) }
      } }, function () { toast('Settings saved'); });
    }
  });

  // New requests and confirmations show up on their own.
  function poll() { if (token && S && !busy && !modal.open && !document.hidden) refresh(true); }
  setInterval(poll, api.online ? 12000 : 4000);
  addEventListener('storage', poll);
  document.addEventListener('visibilitychange', poll);

  refresh();
})();
