/* Owner prank: a harmless fake "virus" screen for the Omegle chat.
   Nothing here touches the visitor's computer: it is an on-page overlay with
   error windows and beeps that closes itself after ~9 seconds (Esc
   closes it early). The IP/city/ISP shown are the visitor's own, looked up
   from their browser and only ever displayed back to them; nothing is sent
   to the owner or stored. No real company names/logos and no phone numbers.
   kiwiFakeVirus({ visual: true, sound: true }) */
(function () {
  'use strict';
  if (window.kiwiFakeVirus) return;

  var RUN_MS = 9000;
  var END_MS = 6800;          // final blue crash screen
  var running = null;

  /* ── Visitor's own IP / location (prefetched so the prank starts instantly) ── */
  var GEO_KEY = 'kfv-geo';
  var geo = null;
  try { geo = JSON.parse(sessionStorage.getItem(GEO_KEY) || 'null'); } catch (_) {}
  function lookup() {
    if (geo || lookup.busy) return;
    lookup.busy = true;
    try {
      fetch('https://free.freeipapi.com/api/v1/json', { credentials: 'omit' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d || !d.ipAddress) return;
          geo = {
            ip: String(d.ipAddress),
            city: [d.cityName, d.regionName].filter(Boolean).join(', '),
            country: String(d.countryName || ''),
            isp: String(d.asnOrganization || '')
          };
          try { sessionStorage.setItem(GEO_KEY, JSON.stringify(geo)); } catch (_) {}
        })
        .catch(function () {})
        .then(function () { lookup.busy = false; });
    } catch (_) { lookup.busy = false; }
  }
  lookup();
  function where() {
    return geo || { ip: 'unknown', city: 'Unknown location', country: '', isp: 'Unknown ISP' };
  }

  var ERRORS = [
    'A fatal exception 0E has occurred at 0028:C0011E36.',
    'The instruction at 0x7c91b1fa referenced memory at 0x00000000. The memory could not be read.',
    'System32\\hal.dll is missing or corrupt.',
    'CRITICAL_PROCESS_DIED',
    'Kernel security check failure.',
    'Unable to verify system integrity. Files are being removed.',
    'Unknown process is accessing your webcam.',
    'Remote session started from an unknown device.',
    'Your passwords have been exported.',
    'Boot sector overwritten.'
  ];
  var FILES = [
    'Documents\\passwords.txt', 'Pictures\\IMG_0412.jpg', 'Pictures\\IMG_0413.jpg', 'Desktop\\notes.docx',
    'AppData\\Chrome\\Login Data', 'AppData\\Chrome\\Cookies', 'Documents\\school\\essay.docx',
    'Videos\\VID_2026.mp4', 'Downloads\\setup.exe', 'AppData\\Discord\\Local Storage', 'Pictures\\Screenshots'
  ];
  
  function rand(n) { return Math.floor(Math.random() * n); }
  function pick(list) { return list[rand(list.length)]; }
  function hex(n) { var s = ''; while (s.length < n) s += rand(16).toString(16).toUpperCase(); return s; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function icon(markup) { var d = el('span', 'ic'); d.innerHTML = markup; return d; }

  var X_ICON = '<svg viewBox="0 0 24 24" width="30" height="30"><circle cx="12" cy="12" r="11" fill="#d71a1a"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
  var WARN_ICON = '<svg viewBox="0 0 24 22" width="30" height="28"><path d="M12 1 23 21H1z" fill="#ffcc00" stroke="#8a6d00" stroke-width="1"/><path d="M12 8v6" stroke="#000" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17.5" r="1.4"/></svg>';
  var SHIELD = '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="#1b1b1b" d="M12 1 3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5z"/><path fill="#fff" d="M12 3.4v17.3c-3.9-1.3-6.8-5.4-6.8-9.7V6.4z"/></svg>';

  function css() {
    if (document.getElementById('kfv-style')) return;
    var s = document.createElement('style');
    s.id = 'kfv-style';
    s.textContent = [
      '#kfv{position:fixed;inset:0;z-index:2147483647;overflow:hidden;background:#000;font-family:"Segoe UI Variable","Segoe UI",system-ui,-apple-system,Arial,sans-serif;color:#1a1a1a;cursor:default;user-select:none;font-size:13px;-webkit-font-smoothing:antialiased}',
      '#kfv *{box-sizing:border-box}',
      '#kfv .ic{display:inline-flex;flex:none}',
      '#kfv .stage{position:absolute;inset:0}',
      '#kfv.jolt .stage{transform:translate(3px,-2px)}',
      '#kfv.tear .stage{clip-path:inset(0 0 0 0);filter:contrast(1.25) brightness(1.1)}',
      /* Windows 11 style dialog */
      '#kfv .w{position:absolute;background:#f3f3f3;border:1px solid rgba(0,0,0,.28);border-radius:8px;box-shadow:0 14px 40px rgba(0,0,0,.55);overflow:hidden;width:360px;animation:kfv-in .12s ease-out both}',
      '#kfv .w .tb{height:32px;display:flex;align-items:center;gap:8px;padding:0 0 0 12px;background:#fff;font-size:12px;color:#1a1a1a}',
      '#kfv .w .tb b{flex:1;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#kfv .w .tb em{font-style:normal;width:46px;height:32px;display:flex;align-items:center;justify-content:center;font-size:12px;color:#1a1a1a}',
      '#kfv .w .bd{display:flex;gap:14px;align-items:flex-start;padding:18px 18px 20px;background:#fff;font-size:13px;line-height:1.45}',
      '#kfv .w .ft{display:flex;justify-content:flex-end;gap:8px;padding:14px 18px;background:#f3f3f3;border-top:1px solid #e5e5e5}',
      '#kfv .w button{min-width:96px;height:32px;font:13px inherit;font-family:inherit;border:1px solid #d1d1d1;border-radius:4px;background:#fbfbfb;color:#1a1a1a}',
      '#kfv .w button.pri{background:#005fb8;border-color:#005fb8;color:#fff}',
      /* main alert with the visitor details */
      '#kfv .main{left:50%;top:50%;width:min(760px,96vw);transform:translate(-50%,-50%);z-index:50;animation:none;border:2px solid #c42b1c;box-shadow:0 0 0 1px rgba(0,0,0,.4),0 24px 80px rgba(0,0,0,.85)}',
      '#kfv .main .hd{background:#c42b1c;color:#fff;display:flex;align-items:center;gap:14px;padding:18px 26px;font-size:clamp(18px,2.6vw,26px);font-weight:600}',
      '#kfv .main .rows{background:#fff;padding:18px 26px 6px}',
      '#kfv .main .row{display:flex;gap:16px;align-items:baseline;padding:8px 0;border-bottom:1px solid #eee}',
      '#kfv .main .row span{width:clamp(90px,14vw,150px);flex:none;color:#666;font-size:clamp(13px,1.6vw,17px)}',
      '#kfv .main .row b{color:#b00000;font-size:clamp(20px,3.4vw,36px);font-weight:700;letter-spacing:-.3px;word-break:break-word;line-height:1.15}',
      '#kfv .main .msg{background:#fff;padding:10px 26px 6px;font-size:clamp(13px,1.6vw,16px);color:#333}',
      '#kfv .main .bar{height:8px;margin:10px 26px 6px;border-radius:4px;background:#e6e6e6;overflow:hidden}',
      '#kfv .main .bar i{display:block;height:100%;width:0;background:#c42b1c}',
      '#kfv .main .st{background:#fff;padding:0 26px 18px;font-size:12.5px;color:#666}',
      /* progress dialogs */
      '#kfv .prog .bd{display:block}',
      '#kfv .prog .bar{height:6px;margin:12px 0 8px;border-radius:3px;background:#e6e6e6;overflow:hidden}',
      '#kfv .prog .bar i{display:block;height:100%;width:0;background:#0f7b0f}',
      '#kfv .prog .fl{font-size:11.5px;color:#666;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      /* command windows */
      '#kfv .cmd{width:440px;height:230px;background:#0c0c0c;border-color:#3a3a3a;color:#cccccc;font:12px/1.4 Consolas,"Cascadia Mono","Courier New",monospace}',
      '#kfv .cmd .tb{background:#1f1f1f;color:#fff}',
      '#kfv .cmd .tb em{color:#fff}',
      '#kfv .cmd div.l{padding:0 10px;white-space:nowrap;overflow:hidden}',
      '#kfv .cmd div.l.r{color:#f14c4c}',
      /* blue crash screen at the end */
      '#kfv .crash{position:absolute;inset:0;z-index:100;background:#0078d7;color:#fff;padding:9vh 10vw;font-family:inherit}',
      '#kfv .crash .face{font-size:clamp(80px,13vw,160px);line-height:1;font-weight:300}',
      '#kfv .crash p{font-size:clamp(18px,2.4vw,28px);font-weight:300;line-height:1.35;max-width:900px;margin:4vh 0 3vh}',
      '#kfv .crash small{display:block;font-size:clamp(12px,1.2vw,15px);line-height:1.6;opacity:.95}',
      '@keyframes kfv-in{from{transform:scale(.96);opacity:0}to{transform:none;opacity:1}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function sounds(city) {
    var stop = function () {};
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        var ctx = new AC();
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
        var gain = ctx.createGain();
        gain.gain.value = 0.2;
        gain.connect(ctx.destination);
        var t = ctx.currentTime + 0.02, i, o;
        for (i = 0; i < 26; i++) {                       // alarm
          o = ctx.createOscillator();
          o.type = 'square';
          o.frequency.value = i % 2 ? 640 : 1000;
          o.connect(gain); o.start(t + i * 0.26); o.stop(t + i * 0.26 + 0.17);
        }
        for (i = 0; i < 18; i++) {                       // random error blips
          o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = 120 + Math.random() * 1800;
          var g = ctx.createGain(); g.gain.value = 0.12;
          o.connect(g); g.connect(ctx.destination);
          var at = t + Math.random() * 6.8;
          o.start(at); o.stop(at + 0.05 + Math.random() * 0.12);
        }
        // white-noise static bursts
        var buf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate), data = buf.getChannelData(0);
        for (i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        for (i = 0; i < 6; i++) {
          var n = ctx.createBufferSource(), ng = ctx.createGain();
          n.buffer = buf; ng.gain.value = 0.09;
          n.connect(ng); ng.connect(ctx.destination);
          n.start(t + 0.6 + i * 1.1 + Math.random() * 0.4);
        }
        stop = function () { try { ctx.close(); } catch (_) {} };
      }
    } catch (_) {}
    try {
      if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
        var text = 'Critical security alert. Your computer has been compromised.' +
          (city ? ' Your location is ' + city + '.' : '') + ' Do not turn off your computer.';
        var u = new SpeechSynthesisUtterance(text);
        u.rate = 0.95; u.pitch = 0.6;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
        var old = stop;
        stop = function () { old(); try { window.speechSynthesis.cancel(); } catch (_) {} };
      }
    } catch (_) {}
    return stop;
  }

  function close() {
    if (!running) return;
    var r = running;
    running = null;
    r.timers.forEach(clearTimeout);
    r.intervals.forEach(clearInterval);
    r.stopSound();
    document.removeEventListener('keydown', r.onKey, true);
    if (r.root && r.root.parentNode) r.root.parentNode.removeChild(r.root);
  }

  function place(node, w, h) {
    node.style.left = rand(Math.max(1, window.innerWidth - w)) + 'px';
    node.style.top = rand(Math.max(1, window.innerHeight - h)) + 'px';
  }
  function win(cls, title, iconMarkup, text, btns) {
    var w = el('div', 'w ' + (cls || ''));
    var tb = el('div', 'tb'); tb.append(el('b', null, title), el('em', null, '\u2715'));
    w.appendChild(tb);
    if (text != null) {
      var bd = el('div', 'bd');
      if (iconMarkup) bd.appendChild(icon(iconMarkup));
      bd.appendChild(el('div', null, text));
      var ft = el('div', 'ft');
      (btns || ['OK']).forEach(function (t, i) { ft.appendChild(el('button', i === 0 ? 'pri' : null, t)); });
      w.append(bd, ft);
    }
    return w;
  }

  var PROCS = ['explorer.exe', 'svchost.exe', 'lsass.exe', 'winlogon.exe', 'csrss.exe', 'dwm.exe', 'chrome.exe', 'RuntimeBroker.exe'];

  /* One random window per call. */
  function spawn(stage, r, me) {
    var kind = rand(100), node;
    if (kind < 38) {                                   // application / system error
      var proc = pick(PROCS);
      node = win('err', proc + ' - ' + pick(['Application Error', 'System Error', 'Bad Image']), X_ICON,
        Math.random() < 0.5 ? pick(ERRORS)
          : 'The instruction at 0x' + hex(8).toLowerCase() + ' referenced memory at 0x' + hex(8).toLowerCase() + '. The memory could not be ' + pick(['read', 'written']) + '.\n\nClick on OK to terminate the program.',
        ['OK']);
      node.querySelector('.bd div').style.whiteSpace = 'pre-line';
      place(node, 370, 200);
    } else if (kind < 50) {                            // cascade of the same error
      var x = rand(Math.max(1, window.innerWidth - 480)), y = rand(Math.max(1, window.innerHeight - 330));
      var msg = pick(ERRORS), pr = pick(PROCS);
      for (var i = 0; i < 6; i++) {
        (function (i) {
          r.timers.push(setTimeout(function () {
            if (running !== r || r.ended) return;
            var c = win('err', pr + ' - System Error', X_ICON, msg, ['OK']);
            c.style.left = (x + i * 22) + 'px'; c.style.top = (y + i * 22) + 'px';
            stage.appendChild(c);
          }, i * 60));
        })(i);
      }
      return;
    } else if (kind < 64) {                            // warning with Yes/No
      node = win('', 'Security warning', WARN_ICON, pick([
        'A remote device (' + (45 + rand(150)) + '.' + rand(256) + '.' + rand(256) + '.' + rand(256) + ') is controlling this computer.',
        'Camera is in use by an unknown application.',
        'Microphone access was granted to an unknown application.',
        'Saved passwords were exported from your browser.',
        'Firewall protection has been turned off by another program.'
      ]), ['Allow', 'Cancel']);
      place(node, 370, 200);
    } else if (kind < 80) {                            // upload / delete progress
      var del = Math.random() < 0.5;
      node = win('prog', del ? 'Deleting' : 'Uploading');
      var bd = el('div', 'bd');
      var bar = el('div', 'bar'), fill = el('i'); bar.appendChild(fill);
      var fl = el('div', 'fl', '');
      bd.append(el('div', null, del ? 'Deleting ' + (800 + rand(4000)) + ' items from C:\\Users' : 'Uploading ' + (800 + rand(4000)) + ' items to ' + (45 + rand(150)) + '.' + rand(256) + '.' + rand(256) + '.' + rand(256)), bar, fl);
      node.appendChild(bd);
      place(node, 370, 140);
      var p = 0;
      r.intervals.push(setInterval(function () {
        p = Math.min(100, p + 2 + rand(6)); fill.style.width = p + '%';
        fl.textContent = 'Name: ' + pick(FILES).split('\\').pop() + '    ' + p + '% complete';
      }, 90));
    } else {                                           // command window
      node = el('div', 'w cmd');
      var tb = el('div', 'tb'); tb.append(el('b', null, 'C:\\Windows\\System32\\cmd.exe'), el('em', null, '\u2715'));
      node.appendChild(tb);
      place(node, 450, 240);
      r.intervals.push(setInterval(function () {
        var bad = Math.random() < 0.25;
        node.appendChild(el('div', 'l' + (bad ? ' r' : ''), bad
          ? 'Access is denied. 0x' + hex(8)
          : 'Deleted file - C:\\Users\\' + pick(FILES)));
        while (node.childNodes.length > 15) node.removeChild(node.childNodes[1]);
      }, 70));
    }
    stage.appendChild(node);
  }

  function stamp() {
    var d = new Date(), h = d.getHours(), ap = h >= 12 ? 'PM' : 'AM';
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear() + ', ' + (h % 12 || 12) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + ' ' + ap;
  }

  window.kiwiFakeVirus = function (opts) {
    opts = opts || {};
    var visual = opts.visual !== false, sound = opts.sound !== false;
    if (running) return;
    lookup();
    var me = where();
    var r = { timers: [], intervals: [], stopSound: function () {}, root: null, onKey: null };
    running = r;
    if (sound) r.stopSound = sounds(geo ? me.city : '');
    r.timers.push(setTimeout(function () { if (running === r) close(); }, RUN_MS));
    if (!visual) return;
    css();

    var root = el('div'); root.id = 'kfv'; root.setAttribute('role', 'alert');
    var stage = el('div', 'stage');
    root.appendChild(stage);
    r.root = root;

    // Main alert: the visitor's own IP, location and provider, large.
    var main = el('div', 'w main');
    var hd = el('div', 'hd'); hd.append(icon(X_ICON), el('div', null, 'Your system has been compromised'));
    var rows = el('div', 'rows');
    [['IP address', me.ip], ['Location', me.city + (me.country ? ', ' + me.country : '')], ['Provider', me.isp], ['Time', stamp()]].forEach(function (pair) {
      var row = el('div', 'row'); row.append(el('span', null, pair[0]), el('b', null, pair[1])); rows.appendChild(row);
    });
    var bar = el('div', 'bar'), fill = el('i'); bar.appendChild(fill);
    var st = el('div', 'st', '');
    main.append(hd, rows, el('div', 'msg', 'Remote access is active on this device. Files, passwords and camera are being accessed.'), bar, st);
    main.querySelector('.hd .ic svg').setAttribute('width', 34);
    main.querySelector('.hd .ic svg').setAttribute('height', 34);
    stage.appendChild(main);
    document.body.appendChild(root);

    var pct = 0;
    r.intervals.push(setInterval(function () {
      pct = Math.min(99, pct + 1 + rand(2)); fill.style.width = pct + '%';
      st.textContent = 'Transferring data to remote host... ' + pct + '%';
    }, 70));

    // Windows open faster and faster.
    var delay = 420;
    (function tick() {
      if (running !== r || r.ended) return;
      spawn(stage, r, me);
      delay = Math.max(110, delay * 0.88);
      r.timers.push(setTimeout(tick, delay));
    })();

    // Occasional small jolt / contrast flicker, like a struggling display.
    r.intervals.push(setInterval(function () {
      root.classList.toggle('jolt', Math.random() < 0.18);
      root.classList.toggle('tear', Math.random() < 0.08);
    }, 120));

    // Ends on a blue crash screen, then disappears.
    r.timers.push(setTimeout(function () {
      if (running !== r) return;
      r.ended = true;
      r.intervals.forEach(clearInterval); r.intervals = [];
      root.className = '';
      var crash = el('div', 'crash');
      var pctEl = el('p', null, '');
      crash.append(el('div', 'face', ':('), el('p', null, 'Your PC ran into a problem and needs to restart. We\u2019re just collecting some error info, and then we\u2019ll restart for you.'), pctEl,
        el('small', null, 'Stop code: CRITICAL_PROCESS_DIED'));
      pctEl.style.margin = '0 0 3vh';
      var c = 0; pctEl.textContent = '0% complete';
      r.intervals.push(setInterval(function () { c = Math.min(100, c + 7 + rand(10)); pctEl.textContent = c + '% complete'; }, 120));
      root.appendChild(crash);
    }, END_MS));

    r.onKey = function (e) {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopPropagation();   // don't also end the chat
      close();
    };
    document.addEventListener('keydown', r.onKey, true);
  };
}());
