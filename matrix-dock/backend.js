// Data layer. Both backends expose one method: call(action, args, token) -> Promise<data>.
// The preview backend mirrors the rules in supabase.sql — change them together.
(function () {
  'use strict';
  var KEY = 'matrixdock.db.v1';
  var OWNER_CODE = '320195'; // preview mode only; online mode keeps its code in the database
  var DAY = 864e5;
  var TIERS = ['standard', 'pro', 'archer'];
  var mem = null, storageOk = true;

  function fail(msg) { throw new Error(msg); }
  function now() { return new Date().toISOString(); }
  function uid() {
    var a = new Uint8Array(12);
    crypto.getRandomValues(a);
    return Array.from(a, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  // Preview-only password scrambling; real hashing (bcrypt) happens in supabase.sql.
  function hash(s) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var r = 0; r < 200; r++) for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i) + r;
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
  }

  function seed() {
    var p = function (id, name, tier, price, pointsPrice, desc) {
      return { id: id, name: name, tier: tier, price: price, pointsPrice: pointsPrice, desc: desc, active: true };
    };
    return {
      settings: {
        siteName: 'MATRIX DOCK', currency: 'snacks', pointsPerUnit: 100, expiryDays: 0, shopOpen: true,
        payNote: 'Give your snack at school, then tell us below what you gave and when.',
        payMethods: 'Chips, Smarties, Ice cream, Other',
        mult: { standard: 1, pro: 1.5, archer: 2 }
      },
      items: [
        p('standard', 'Standard', 'standard', 100, 500, 'The everyday plan.'),
        p('pro', 'Pro', 'pro', 200, 1000, 'More than Standard, and 1.5× points.'),
        p('archer', 'Archer Matrix', 'archer', 400, 2000, 'The top plan, with double points.')
      ],
      users: [], sessions: {}, requests: [], plans: [], ledger: []
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { storageOk = false; }
    return mem ? JSON.parse(mem) : seed();
  }
  function save(db) {
    mem = JSON.stringify(db);
    try { localStorage.setItem(KEY, mem); } catch (e) { storageOk = false; }
  }

  function live(l) { return !l.expiresAt || Date.parse(l.expiresAt) > Date.now(); }
  function balance(db, userId) {
    return db.ledger.reduce(function (n, l) { return n + (l.userId === userId && live(l) ? l.remaining : 0); }, 0);
  }
  function addPoints(db, userId, amount, reason, requestId) {
    var days = db.settings.expiryDays;
    db.ledger.push({
      id: uid(), userId: userId, delta: amount, remaining: amount, reason: reason, requestId: requestId || null,
      createdAt: now(), expiresAt: days > 0 ? new Date(Date.now() + days * DAY).toISOString() : null
    });
  }
  function note(db, userId, delta, reason) {
    db.ledger.push({ id: uid(), userId: userId, delta: delta, remaining: 0, reason: reason, createdAt: now(), expiresAt: null });
  }
  // Takes points from the lots that expire soonest (never-expiring ones last).
  function takePoints(db, userId, amount, reason) {
    var lots = db.ledger.filter(function (l) { return l.userId === userId && l.remaining > 0 && live(l); });
    lots.sort(function (a, b) {
      return (a.expiresAt || '9999').localeCompare(b.expiresAt || '9999') || a.createdAt.localeCompare(b.createdAt);
    });
    var left = amount;
    lots.forEach(function (l) { var t = Math.min(l.remaining, left); l.remaining -= t; left -= t; });
    if (amount - left > 0) note(db, userId, -(amount - left), reason);
  }

  function cleanName(u) {
    u = String(u || '').trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) fail('Username must be 3-20 letters, numbers or _');
    return u;
  }
  function cleanPass(p) {
    p = String(p || '');
    if (p.length < 6 || p.length > 72) fail('Password must be 6-72 characters');
    return p;
  }
  function int(v, min, max, label) {
    var n = v === '' || v == null ? NaN : Number(v);
    if (!Number.isInteger(n) || n < min || n > max) fail(label + ' must be a whole number from ' + min + ' to ' + max);
    return n;
  }
  function text(v, max) { return String(v == null ? '' : v).trim().slice(0, max); }
  function methods(s) { return String(s).split(',').map(function (m) { return m.trim(); }).filter(Boolean); }
  function earned(db, item) {
    return Math.floor(item.price / 100 * db.settings.pointsPerUnit * db.settings.mult[item.tier] + 1e-9);
  }

  function session(db, token) {
    var id = token && db.sessions[token];
    var u = id && db.users.find(function (x) { return x.id === id; });
    if (!u) fail('Please sign in again');
    return u;
  }
  function owner(db, token) {
    var u = session(db, token);
    if (!u.isOwner) fail('Owner only');
    return u;
  }
  function newSession(db, u) { var t = uid() + uid(); db.sessions[t] = u.id; return { token: t }; }
  function dropSessions(db, userId, keepToken) {
    Object.keys(db.sessions).forEach(function (t) { if (db.sessions[t] === userId && t !== keepToken) delete db.sessions[t]; });
  }
  function find(list, id, label) {
    var x = list.find(function (i) { return i.id === id; });
    if (!x) fail(label + ' not found');
    return x;
  }
  function addPlan(db, userId, item, requestId) {
    db.plans.push({ id: uid(), userId: userId, requestId: requestId || null, name: item.name, tier: item.tier, status: 'active', userMsg: '', ownerNote: '', createdAt: now() });
  }

  var actions = {
    signup: function (db, a) {
      var name = cleanName(a.username), pass = cleanPass(a.password);
      if (db.users.some(function (u) { return u.name === name.toLowerCase(); })) fail('That username is taken');
      var salt = uid();
      var u = { id: uid(), username: name, name: name.toLowerCase(), salt: salt, hash: hash(salt + pass), isOwner: false, fails: 0, lockedUntil: 0, createdAt: now() };
      db.users.push(u);
      return newSession(db, u);
    },
    login: function (db, a) {
      var u = db.users.find(function (x) { return x.name === String(a.username || '').trim().toLowerCase(); });
      if (u && u.lockedUntil > Date.now()) return { error: 'Too many tries. Wait 5 minutes.' };
      if (!u || u.hash !== hash(u.salt + String(a.password || ''))) {
        if (u && ++u.fails >= 8) { u.fails = 0; u.lockedUntil = Date.now() + 3e5; }
        return { error: 'Wrong username or password' };
      }
      u.fails = 0;
      return newSession(db, u);
    },
    logout: function (db, a, token) { delete db.sessions[token]; return {}; },
    state: function (db, a, token) {
      var me = session(db, token);
      var mine = function (x) { return me.isOwner || x.userId === me.id; };
      var named = function (x) {
        var u = db.users.find(function (y) { return y.id === x.userId; });
        return Object.assign({ username: u ? u.username : '?' }, x);
      };
      var newest = function (x, y) { return y.createdAt.localeCompare(x.createdAt); };
      var expiring = db.ledger.filter(function (l) { return l.userId === me.id && l.remaining > 0 && l.expiresAt && live(l); })
        .sort(function (x, y) { return x.expiresAt.localeCompare(y.expiresAt); })[0];
      return {
        me: { id: me.id, username: me.username, isOwner: me.isOwner, points: balance(db, me.id), nextExpiry: expiring ? { amount: expiring.remaining, at: expiring.expiresAt } : null },
        ownerExists: db.users.some(function (u) { return u.isOwner; }),
        settings: db.settings,
        items: db.items.filter(function (i) { return me.isOwner || i.active; }),
        requests: db.requests.filter(mine).map(named).sort(newest),
        plans: db.plans.filter(mine).map(named).sort(newest),
        history: db.ledger.filter(function (l) { return l.userId === me.id; }).sort(newest).slice(0, 50),
        players: me.isOwner ? db.users.map(function (u) { return { id: u.id, username: u.username, isOwner: u.isOwner, points: balance(db, u.id), createdAt: u.createdAt }; }) : []
      };
    },
    claim_owner: function (db, a, token) {
      var me = session(db, token);
      if (db.users.some(function (u) { return u.isOwner; })) return { error: 'This dock already has an owner' };
      if ((db.codeLockedUntil || 0) > Date.now()) return { error: 'Too many tries. Wait an hour.' };
      if (String(a.code || '').trim() !== OWNER_CODE) {
        db.codeFails = (db.codeFails || 0) + 1;
        if (db.codeFails >= 5) { db.codeFails = 0; db.codeLockedUntil = Date.now() + 36e5; }
        return { error: 'Wrong code' };
      }
      me.isOwner = true;
      return {};
    },
    change_password: function (db, a, token) {
      var me = session(db, token), pass = cleanPass(a.password);
      if (me.hash !== hash(me.salt + String(a.current || ''))) return { error: 'Current password is wrong' };
      me.hash = hash(me.salt + pass);
      dropSessions(db, me.id, token);
      return {};
    },

    // ---- members ----
    send_request: function (db, a, token) {
      var me = session(db, token);
      if (!db.settings.shopOpen) fail('The shop is closed right now');
      if (db.requests.filter(function (r) { return r.userId === me.id && r.status === 'pending'; }).length >= 5) fail('You already have 5 requests waiting');
      var item = db.items.find(function (i) { return i.id === a.itemId && i.active; });
      if (!item) fail('That plan is no longer available');
      var message = text(a.message, 300), proof = '', method = 'Points', cost;
      if (a.kind === 'money') {
        cost = item.price;
        method = text(a.payMethod, 40);
        proof = text(a.proof, 300);
        if (methods(db.settings.payMethods).indexOf(method) < 0) fail('Pick how you paid');
        if (proof.length < 3) fail('Tell us how and when you paid');
      } else if (a.kind === 'points') {
        cost = item.pointsPrice;
        if (!cost) fail('That plan cannot be bought with points');
      } else fail('Unknown choice');
      if (a.expectedCost !== cost) fail('The price changed. Please check it again');
      var r = { id: uid(), code: 'MD-' + uid().slice(0, 6).toUpperCase(), userId: me.id, itemId: item.id, name: item.name, tier: item.tier, kind: a.kind,
        price: a.kind === 'money' ? cost : 0, points: a.kind === 'money' ? earned(db, item) : cost,
        payMethod: method, proof: proof, message: message, status: 'pending', ownerMsg: '', balanceAt: balance(db, me.id), createdAt: now() };
      if (a.kind === 'points') {
        if (r.balanceAt < cost) fail('Not enough points yet');
        takePoints(db, me.id, cost, 'Bought with points: ' + item.name);
      }
      db.requests.push(r);
      return { code: r.code };
    },
    cancel_request: function (db, a, token) {
      var me = session(db, token), r = find(db.requests, a.id, 'Request');
      if (r.userId !== me.id) fail('Request not found');
      if (r.status !== 'pending') fail('This request can no longer be cancelled');
      r.status = 'cancelled';
      if (r.kind === 'points') addPoints(db, me.id, r.points, 'Points returned: ' + r.name);
      return {};
    },
    message_plan: function (db, a, token) {
      var me = session(db, token), p = find(db.plans, a.id, 'Plan');
      if (p.userId !== me.id) fail('Plan not found');
      if (p.status === 'ended') fail('This plan has ended');
      p.userMsg = text(a.message, 300);
      return {};
    },

    // ---- owner ----
    edit_request: function (db, a, token) {
      owner(db, token);
      var r = find(db.requests, a.id, 'Request');
      if (r.status !== 'pending') fail('Only waiting requests can be changed');
      if (a.itemId !== r.itemId) {
        if (r.kind === 'points') fail('Refuse a points request instead of swapping its plan');
        var item = find(db.items, a.itemId, 'Plan');
        r.itemId = item.id; r.name = item.name; r.tier = item.tier; r.price = item.price; r.points = earned(db, item);
      }
      r.ownerMsg = text(a.message, 300);
      return {};
    },
    decide_request: function (db, a, token) {
      owner(db, token);
      var r = find(db.requests, a.id, 'Request');
      if (a.decision === 'refund') {
        if (r.status !== 'confirmed') fail('Only confirmed requests can be refunded');
        r.status = 'refunded';
        db.plans.forEach(function (p) { if (p.requestId === r.id) { p.status = 'ended'; p.userMsg = ''; } });
        if (r.kind === 'points') addPoints(db, r.userId, r.points, 'Refund ' + r.code);
        else {
          // Take from this purchase's own points first, then from the rest of the balance.
          var left = r.points;
          db.ledger.filter(function (l) { return l.requestId === r.id && l.remaining > 0 && live(l); }).forEach(function (l) {
            var t = Math.min(l.remaining, left); l.remaining -= t; left -= t;
            note(db, r.userId, -t, 'Refund ' + r.code);
          });
          if (left > 0) takePoints(db, r.userId, left, 'Refund ' + r.code);
        }
        return {};
      }
      if (r.status !== 'pending') fail('This request is already ' + r.status);
      if (a.decision === 'confirm') {
        if (a.expectedItemId !== r.itemId) fail('This request changed. Check it again');
        r.status = 'confirmed';
        addPlan(db, r.userId, r, r.id);
        if (r.kind === 'money' && r.points > 0) addPoints(db, r.userId, r.points, 'Purchase ' + r.code, r.id);
      } else if (a.decision === 'reject') {
        r.status = 'rejected';
        if (r.kind === 'points') addPoints(db, r.userId, r.points, 'Points returned: ' + r.name);
      } else fail('Unknown choice');
      return {};
    },
    update_plan: function (db, a, token) {
      owner(db, token);
      var p = find(db.plans, a.id, 'Plan');
      if (['active', 'paused', 'ended'].indexOf(a.status) < 0) fail('Pick a status');
      p.status = a.status;
      p.ownerNote = text(a.note, 300);
      if (a.handled) p.userMsg = '';
      return {};
    },
    grant_plan: function (db, a, token) {
      owner(db, token);
      addPlan(db, find(db.users, a.userId, 'Member').id, find(db.items, a.itemId, 'Plan'));
      return {};
    },
    save_item: function (db, a, token) {
      owner(db, token);
      var x = a.item, name = text(x.name, 40);
      if (!name) fail('Name is required');
      if (TIERS.indexOf(x.tier) < 0) fail('Pick a level');
      var data = { name: name, tier: x.tier, price: int(x.price, 0, 1000000, 'Price (in cents)'), pointsPrice: int(x.pointsPrice, 0, 1000000, 'Points price'), desc: text(x.desc, 200), active: !!x.active };
      if (x.id) Object.assign(find(db.items, x.id, 'Plan'), data);
      else db.items.push(Object.assign({ id: uid() }, data));
      return {};
    },
    delete_item: function (db, a, token) {
      owner(db, token);
      db.items = db.items.filter(function (i) { return i.id !== a.id; });
      return {};
    },
    save_settings: function (db, a, token) {
      owner(db, token);
      var s = a.settings, mult = {};
      TIERS.forEach(function (k) {
        var m = s.mult[k] === '' || s.mult[k] == null ? NaN : Number(s.mult[k]);
        if (!(m >= 0 && m <= 10)) fail('Multipliers must be from 0 to 10');
        mult[k] = m;
      });
      var pay = methods(text(s.payMethods, 200));
      if (!pay.length) fail('Add at least one way to pay');
      db.settings = {
        siteName: text(s.siteName, 24) || 'MATRIX DOCK', currency: text(s.currency, 6) || 'snacks',
        pointsPerUnit: int(s.pointsPerUnit, 0, 1000, 'Points rate'), expiryDays: int(s.expiryDays, 0, 3650, 'Expiry days'),
        shopOpen: !!s.shopOpen, payNote: text(s.payNote, 300),
        payMethods: pay.map(function (m) { return m.slice(0, 40); }).join(', '), mult: mult
      };
      return {};
    },
    adjust_points: function (db, a, token) {
      owner(db, token);
      var u = find(db.users, a.userId, 'Member');
      var d = int(a.delta, -100000, 100000, 'Points');
      var reason = text(a.reason, 80) || 'Owner adjustment';
      if (d > 0) addPoints(db, u.id, d, reason); else if (d < 0) takePoints(db, u.id, -d, reason);
      return {};
    },
    reset_password: function (db, a, token) {
      owner(db, token);
      var u = find(db.users, a.userId, 'Member'), pass = cleanPass(a.password);
      u.hash = hash(u.salt + pass); u.fails = 0; u.lockedUntil = 0;
      dropSessions(db, u.id, token);
      return {};
    }
  };

  function checked(res) { if (res && res.error) throw new Error(res.error); return res; }

  var preview = {
    online: false,
    storageOk: function () { return storageOk; },
    call: function (action, args, token) {
      return new Promise(function (resolve) {
        var db = load();
        var res = actions[action](db, args || {}, token); // a throw leaves storage untouched
        if (action !== 'state') save(db);
        resolve(checked(res));
      });
    }
  };

  function online(url, key) {
    return {
      online: true,
      storageOk: function () { return true; },
      call: function (action, args, token) {
        var ctl = new AbortController();
        var timer = setTimeout(function () { ctl.abort(); }, 15000);
        var offline = function () { throw new Error('Cannot reach the server. Check your internet.'); };
        return fetch(url.replace(/\/+$/, '') + '/rest/v1/rpc/dock_api', {
          method: 'POST', signal: ctl.signal,
          headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: action, token: token || '', args: args || {} })
        }).then(function (r) {
          return r.json().catch(offline).then(function (body) {
            if (!r.ok) throw new Error(body.message || 'Server error');
            return checked(body);
          });
        }, offline).finally(function () { clearTimeout(timer); });
      }
    };
  }

  var cfg = window.DOCK_CONFIG || {};
  window.DockBackend = cfg.supabaseUrl && cfg.supabaseAnonKey ? online(cfg.supabaseUrl, cfg.supabaseAnonKey) : preview;
})();
