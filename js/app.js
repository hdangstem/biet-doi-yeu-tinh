/* Biệt Đội Yêu Tinh Chỉ Đường — giao diện, hoạt hoạ, điều khiển bàn phím. */
(function () {
  'use strict';
  var S = Sprites.S, ICONS = Sprites.CARD_ICONS, CSTYLE = Sprites.CARD_STYLE;
  var $ = function (id) { return document.getElementById(id); };

  // ---------- Lưu trữ (bọc try/catch: chế độ ẩn danh có thể chặn) ----------
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('bdyt.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('bdyt.' + k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }
  };
  var settings = Object.assign({ mode: 'keyboard', head: 'left', speed: 600, stars: true, preview: false, voice: true, volume: 0.7, bell: false, music: true, musicVol: 0.5, motion: 'full', camStyle: 'row', autoFs: true }, store.get('settings', {}));
  var reducedMotion = function () {
    return settings.motion === 'calm' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  var progress = store.get('progress', {}); // { "1-1": 3, ... }
  function saveSettings() { store.set('settings', settings); }

  // ---------- Màn chơi ----------
  var levels = (window.LEVELS || []).slice();
  store.get('customLevels', []).forEach(function (l) { addLevel(l); });
  function addLevel(l) {
    var i = levels.findIndex(function (x) { return x.id === l.id; });
    if (i >= 0) levels[i] = l; else levels.push(l);
    levels.sort(function (a, b) { return a.id.localeCompare(b.id, undefined, { numeric: true }); });
  }

  // ---------- Co giãn sân khấu ----------
  // Sân khấu cơ sở 1920×1080. Màn hình khác tỉ lệ 16:9 (màn cảm ứng 16:10, 4:3, siêu rộng) thì nới chiều
  // rộng hoặc chiều cao của sân khấu cho khớp tỉ lệ (không viền đen), rồi co giãn vừa khít cửa sổ.
  var STAGE = { w: 1920, h: 1080 };
  function fit() {
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    if (!vw || !vh) return;
    var a = Math.max(4 / 3, Math.min(21 / 9, vw / vh));
    var w = a >= 16 / 9 ? Math.round(1080 * a) : 1920;
    var h = a >= 16 / 9 ? 1080 : Math.round(1920 / a);
    var st = $('stage');
    var changed = w !== STAGE.w || h !== STAGE.h;
    STAGE.w = w; STAGE.h = h;
    st.style.width = w + 'px'; st.style.height = h + 'px';
    st.style.setProperty('--sh', h + 'px');
    var s = Math.min(vw / w, vh / h);
    st.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
    if (changed) onStageResize();
  }
  function onStageResize() {
    if (!G || !G.level) return;
    fitBoard();
    renderStrip();
  }
  var fitQueued = false;
  function queueFit() {
    if (fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(function () { fitQueued = false; fit(); });
  }
  ['resize', 'orientationchange', 'pageshow'].forEach(function (t) { window.addEventListener(t, queueFit); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) { document.addEventListener(t, queueFit); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', queueFit);
  if (window.ResizeObserver) new ResizeObserver(queueFit).observe(document.documentElement);

  // ---------- Toàn màn hình ----------
  function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function enterFullscreen() {
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || isFullscreen()) return;
    try { var p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(function () {}); } catch (e) { /* bỏ qua */ }
  }
  function toggleFullscreen() {
    if (!isFullscreen()) { enterFullscreen(); return; }
    var ex = document.exitFullscreen || document.webkitExitFullscreen;
    if (ex) { try { var p = ex.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) { /* bỏ qua */ } }
  }

  // ---------- Tuyết rơi ----------
  (function makeSnow() {
    var box = $('snow');
    for (var i = 0; i < 70; i++) {
      var f = document.createElement('div');
      f.className = 'flake';
      var sz = 4 + Math.random() * 10;
      f.style.width = f.style.height = sz + 'px';
      f.style.left = (Math.random() * 100) + '%';
      f.style.opacity = 0.5 + Math.random() * 0.5;
      f.style.setProperty('--drift', (Math.random() * 160 - 80) + 'px');
      f.style.animationDuration = (8 + Math.random() * 10) + 's';
      f.style.animationDelay = (-Math.random() * 18) + 's';
      box.appendChild(f);
    }
  })();

  // ---------- Điều hướng màn hình ----------
  var screen = 'intro';
  function show(name) {
    screen = name;
    ['intro', 'map', 'game', 'calib'].forEach(function (n) { $('scr-' + n).classList.toggle('on', n === name); });
    updateMusic();
  }
  // Nhạc nền theo màn hình. Khi đang nghe chuông bằng micro thì tắt nhạc (chuông chạy được ở mọi màn hình,
  // nhạc có tiếng chuông glockenspiel dễ làm micro nghe nhầm).
  var musicHold = false; // tạm tắt (đang dạy chuông)
  function updateMusic() {
    if (!window.Music) return;
    var want = settings.bell || musicHold ? null : screen === 'intro' || screen === 'map' ? 'menu' : screen === 'game' ? 'game' : null;
    Music.play(want);
  }
  function applyMotion() { $('stage').classList.toggle('calm', reducedMotion()); }

  // ---------- Màn mở đầu: cảnh trang trí + chữ nảy ----------
  $('intro-art').innerHTML = '<div class="sparkle-trail"></div>' + S.sleigh;
  $('intro-deco').innerHTML =
    '<div class="deco workshop">' + S.workshopArt + '</div>' +
    '<div class="deco d-tree t1">' + S.tree + '</div>' +
    '<div class="deco d-tree t2">' + S.tree + '</div>' +
    '<div class="deco mrs"><div class="idle-wave">' + S.mrsClaus + '</div></div>' +
    '<div class="deco bear"><div class="idle-bob">' + S['polar-bear'] + '</div></div>' +
    '<div class="deco fox"><div class="idle-wave">' + S['arctic-fox'] + '</div></div>' +
    '<div class="deco snowman">' + S.snowman + '</div>';
  (function bounceTitle() {
    var el = $('intro-title'), k = 0;
    el.innerHTML = el.innerHTML.split('<br>').map(function (line) {
      return line.split('').map(function (ch) {
        return ch === ' ' ? ' ' : '<span class="ch" style="animation-delay:' + (0.2 + (k++) * 0.045).toFixed(2) + 's">' + ch + '</span>';
      }).join('');
    }).join('<br>');
  })();
  $('btn-start').onclick = function () { Sfx.unlock(); Sfx.bell(); if (settings.autoFs) enterFullscreen(); openMap(); };
  // Âm thanh chỉ mở được sau thao tác đầu tiên của người dùng (chính sách trình duyệt)
  ['keydown', 'pointerdown'].forEach(function (t) {
    document.addEventListener(t, function () { Sfx.unlock(); updateMusic(); }, { once: true });
  });

  function openMap() {
    cancelRun();
    renderMap();
    show('map');
  }
  var REGIONS = [
    { n: 1, name: 'Xưởng Đồ Chơi', idea: 'Trình tự, đổi hướng' },
    { n: 2, name: 'Làng Tuyết', idea: 'Giao quà' },
    { n: 3, name: 'Rừng Thông Người Tuyết', idea: 'Sửa lỗi' },
    { n: 4, name: 'Hồ Băng Lấp Lánh', idea: 'Vòng lặp' },
    { n: 5, name: 'Đêm Giao Quà', idea: 'Túi quà' }
  ];
  function renderMap() {
    var box = $('regions'); box.innerHTML = '';
    var visible = levels.filter(function (l) { return !l.hidden; });
    var nextId = (visible.find(function (l) { return !progress[l.id]; }) || {}).id;
    REGIONS.forEach(function (R, ri) {
      var lv = visible.filter(function (l) { return l.region === R.n; });
      var row = document.createElement('div');
      row.className = 'region' + (lv.length ? '' : ' locked');
      row.style.animationDelay = (ri * 0.08) + 's';
      row.innerHTML = '<div class="region-name">' + R.n + '. ' + R.name + '<small>' + R.idea + (lv.length ? '' : ' — sắp có') + '</small></div>';
      var nodes = document.createElement('div'); nodes.className = 'nodes';
      (lv.length ? lv : [1, 2, 3, 4, 5].map(function (i) { return { id: R.n + '-' + i, locked: true }; })).forEach(function (l) {
        var b = document.createElement('button');
        var st = progress[l.id] || 0;
        b.className = 'node' + (st ? ' done' : '') + (l.id === nextId ? ' next' : '');
        b.innerHTML = '<div>' + l.id + '</div>' + (settings.stars && !l.locked ? '<div class="stars">' + [1, 2, 3].map(function (i) { return i <= st ? S.star : S.starEmpty; }).join('') + '</div>' : '');
        if (!l.locked) b.onclick = function () { Sfx.unlock(); Sfx.pop(); startLevel(l.id); };
        nodes.appendChild(b);
      });
      row.appendChild(nodes);
      box.appendChild(row);
    });
  }

  // ---------- Trạng thái màn chơi ----------
  var G = {
    level: null, cell: 150, state: 'edit', // edit | running | won
    kbRow: [], liveRow: [], raiseRow: [], lockedRow: null, keySeq: 0,
    fails: 0, hintLevel: 0, runToken: 0, lastStop: null, sleighPos: null, facing: 'right'
  };

  function startLevel(id) {
    var L = levels.find(function (l) { return l.id === id; });
    if (!L) return;
    cancelRun();
    G.level = L; G.kbRow = []; G.raiseRow = []; G.lockedRow = null; G.fails = 0; G.hintLevel = 0; G.state = 'edit'; G.lastStop = null;
    $('lvl-id').textContent = L.id;
    $('lvl-name').textContent = L.name;
    $('elves-n').textContent = L.maxElves;
    $('win').classList.add('hidden');
    show('game');
    buildBoard();
    renderStrip();
    renderRoles();
    updateModeIndicator();
    setTimeout(function () { say(L.narration, true); }, 400);
  }

  // ---------- Bàn cờ ----------
  var boardEl = $('board');
  // Ô/vật thể hiện xong thì bỏ class pop-in: không giữ animation "fill: both" (và lớp GPU) suốt màn chơi
  boardEl.addEventListener('animationend', function (ev) {
    if (ev.animationName === 'tile-in') ev.target.classList.remove('pop-in');
  });
  var tileEls = {};
  var sleighEl, fxLayer, svgLayer;

  function cellXY(c, r) { return [c * G.cell, r * G.cell]; }
  var SLEIGH_W = 1; // xe trượt nằm gọn trong 1 ô
  function sleighXY(c, r) { return [(c - (SLEIGH_W - 1) / 2) * G.cell, r * G.cell]; }
  function buildBoard() {
    var L = G.level;
    var maxW = 1700, maxH = 680;
    G.cell = Math.floor(Math.min(maxW / L.grid.cols, maxH / L.grid.rows, 200));
    var W = G.cell * L.grid.cols, H = G.cell * L.grid.rows;
    boardEl.innerHTML = '';
    boardEl.style.width = W + 'px'; boardEl.style.height = H + 'px';
    tileEls = {};
    for (var r = 0; r < L.grid.rows; r++) for (var c = 0; c < L.grid.cols; c++) {
      var d = document.createElement('div');
      d.className = 'cell pop-in' + ((r + c) % 2 ? ' alt' : '');
      d.style.animationDelay = ((c + r) * 0.035) + 's';
      place(d, c, r);
      boardEl.appendChild(d);
    }
    // vị trí đích (endAt) -> nhà của bé (chưa cần thả quà ở vùng 1)
    if (L.goals && L.goals.endAt) addTile({ type: 'goalHouse', col: L.goals.endAt[0], row: L.goals.endAt[1] });
    (L.tiles || []).forEach(addTile);
    svgLayer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgLayer.setAttribute('class', 'board-svg');
    svgLayer.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svgLayer.style.width = W + 'px'; svgLayer.style.height = H + 'px';
    boardEl.appendChild(svgLayer);
    fxLayer = document.createElement('div'); fxLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    boardEl.appendChild(fxLayer);
    sleighEl = document.createElement('div');
    sleighEl.className = 'sleigh';
    sleighEl.innerHTML = '<div class="body"><div class="hop"><div class="bob">' + S.sleigh + '</div></div></div>';
    // Ảnh xe trượt nằm ngang (xe + 2 tuần lộc) nên rộng hơn 1 ô một chút
    sleighEl.style.width = (G.cell * SLEIGH_W) + 'px'; sleighEl.style.height = G.cell + 'px';
    var hopH = SLEIGH_W / Sprites.SLEIGH_ASPECT * 100;
    sleighEl.querySelector('.hop').style.cssText = 'position:absolute;left:0;width:100%;height:' + hopH + '%;top:' + ((100 - hopH) / 2 + 4) + '%';
    boardEl.appendChild(sleighEl);
    resetSleigh();
    fitBoard();
  }
  // Bàn cờ dựng theo kích thước cơ sở (tối đa 1700×680), rồi phóng to/thu nhỏ bằng transform cho vừa
  // khoảng giữa bảng thẻ cảm ứng (trái) và nút chạy (phải) — kích thước sân khấu thay đổi theo màn hình.
  function fitBoard() {
    if (!G.level || !boardEl) return;
    var wrap = $('board-wrap');
    var W = G.cell * G.level.grid.cols, H = G.cell * G.level.grid.rows;
    var side = 2 * 450; // bảng thẻ + nút chạy hai bên
    var availW = Math.max(400, (wrap.clientWidth || STAGE.w) - side);
    var availH = Math.max(300, (wrap.clientHeight || 712) - 40);
    var k = Math.min(availW / W, availH / H, 1.6);
    boardEl.style.transform = 'scale(' + k.toFixed(4) + ')';
  }
  function place(el, c, r, scale) {
    var s = scale || 1;
    var p = cellXY(c, r);
    el.style.left = (p[0] + G.cell * (1 - s) / 2) + 'px';
    el.style.top = (p[1] + G.cell * (1 - s) / 2) + 'px';
    el.style.width = el.style.height = (G.cell * s) + 'px';
  }
  function addTile(t) {
    var wrap = document.createElement('div');
    wrap.style.position = 'absolute'; wrap.style.isolation = 'isolate'; place(wrap, t.col, t.row); // quầng sáng z-index:-1 nằm trong ô này
    var sprite = t.type === 'house' ? (t.resident === 'polar-bear' ? S.houseBlue : S.house) : S[t.type];
    if (!sprite) return;
    // lớp ngoài: hiện ra (pop-in); lớp .tile: chuyển động nhàn rỗi (cây đung đưa, người tuyết lắc lư...)
    var extra = '';
    if (t.type === 'house' || t.type === 'goalHouse') extra = '<div class="smoke"><i></i><i></i><i></i></div>';
    if (t.type === 'goalHouse') extra = '<div class="goal-halo"></div>' + extra;
    if (t.type === 'candy') extra = '<div class="twinkle"></div>';
    wrap.className = 'pop-in';
    wrap.style.animationDelay = (0.15 + (t.col + t.row) * 0.035) + 's';
    wrap.innerHTML = '<div class="tile ' + t.type + (Sprites.FULL_TILES[t.type] ? ' full' : '') + '" style="animation-delay:' + (-Math.random() * 3).toFixed(2) + 's">' + sprite + '</div>' + extra;
    boardEl.appendChild(wrap);
    tileEls[t.col + ',' + t.row] = tileEls[t.col + ',' + t.row] || [];
    tileEls[t.col + ',' + t.row].push({ el: wrap, type: t.type, t: t });
  }

  function setSleigh(c, r, facing, instant) {
    G.sleighPos = [c, r]; G.facing = facing;
    if (instant) sleighEl.style.transition = 'none';
    var p = sleighXY(c, r);
    sleighEl.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    var rot = { right: 'none', left: 'scaleX(-1)', up: 'rotate(-90deg)', down: 'rotate(90deg)' }[facing] || 'none';
    sleighEl.querySelector('.body').style.transform = rot;
    if (instant) { void sleighEl.offsetWidth; sleighEl.style.transition = ''; }
  }
  function resetSleigh() {
    var L = G.level;
    setSleigh(L.start.col, L.start.row, L.start.facing || 'right', true);
    fxLayer.innerHTML = '';
    clearPaths();
    boardEl.querySelectorAll('.edge-flash,.hoof').forEach(function (e) { e.remove(); });
    Object.keys(tileEls).forEach(function (k) {
      tileEls[k].forEach(function (o) { o.el.style.visibility = ''; o.el.classList.remove('vanish'); });
    });
    document.documentElement.style.setProperty('--step', settings.speed + 'ms');
    updatePreview();
  }

  // ---------- Đường chấm (gợi ý / xem trước) ----------
  function clearPaths(cls) {
    if (!svgLayer) return;
    svgLayer.querySelectorAll(cls ? '.' + cls : 'polyline').forEach(function (e) { e.remove(); });
  }
  function drawPath(cells, cls) {
    if (!cells || cells.length < 2) return;
    var pts = cells.map(function (p) { return ((p[0] + 0.5) * G.cell) + ',' + ((p[1] + 0.5) * G.cell); }).join(' ');
    var pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    pl.setAttribute('points', pts);
    pl.setAttribute('class', cls);
    svgLayer.appendChild(pl);
  }
  function updatePreview() {
    clearPaths('path-preview');
    if (!settings.preview || !G.level || G.state !== 'edit') return;
    var row = currentCards();
    if (!row.length) return;
    var res = Sim.run(G.level, row);
    var cells = [[G.level.start.col, G.level.start.row]];
    res.events.forEach(function (e) { if (e.type === 'move') cells.push(e.to); });
    drawPath(cells, 'path-preview');
  }

  // ---------- Dải hàng thẻ ----------
  var slotsEl = $('slots');
  var cardEls = {}; // key -> element
  $('strip-head').innerHTML = S.tree;
  $('strip-lock').innerHTML = S.lock;
  $('elves-ic').innerHTML = S.hat;

  // Chế độ giơ biển: camera + mỗi bạn một vai; mỗi lần giơ biển thêm 1 lệnh vào cuối chương trình
  function raiseMode() { return settings.mode === 'camera' && settings.camStyle === 'raise'; }
  /** Chương trình đang soạn (chưa khoá): bàn phím / hàng thẻ camera / chuỗi lần giơ biển. */
  function inputRow() {
    if (settings.mode !== 'camera') return G.kbRow;
    return settings.camStyle === 'raise' ? G.raiseRow : G.liveRow;
  }
  function currentEntries() {
    if (G.lockedRow) return G.lockedRow;
    return inputRow();
  }
  function currentCards() { return currentEntries().map(function (e) { return e.card; }); }

  function stripGeometry(n, boxEl) {
    var stripW = (boxEl || $('strip')).clientWidth || 1846;
    var headW = 170;
    var avail = stripW - headW - 50;
    var gap = 22;
    var size = Math.min(186, Math.floor((avail - gap * (n - 1)) / n));
    return { size: size, gap: gap, headW: headW, stripW: stripW };
  }
  /** Vẽ dải thẻ vào boxEl/slotsEl (dùng chung cho màn chơi và màn hiệu chỉnh). */
  function renderStripInto(entries, slotsBox, boxEl, maxSlots, elsCache, headOnLeft, headEl, dirEl, lockEl) {
    var n = Math.max(maxSlots, entries.length, 1);
    var g = stripGeometry(n, boxEl);
    var total = n * g.size + (n - 1) * g.gap;
    var x0 = headOnLeft ? g.headW + 20 : g.stripW - g.headW - 20 - total;
    slotsBox.style.left = '0px'; slotsBox.style.right = '0px';
    if (headEl) { headEl.style.left = headOnLeft ? '14px' : ''; headEl.style.right = headOnLeft ? '' : '14px'; }
    if (lockEl) { lockEl.style.left = headOnLeft ? '40px' : ''; lockEl.style.right = headOnLeft ? '' : '40px'; }
    if (dirEl) {
      dirEl.textContent = headOnLeft ? '▶ ▶ ▶ ▶ ▶' : '◀ ◀ ◀ ◀ ◀';
      dirEl.style.left = (x0 + total / 2 - 100) + 'px';
    }
    var xFor = function (i) { return headOnLeft ? x0 + i * (g.size + g.gap) : x0 + total - g.size - i * (g.size + g.gap); };
    // ô trống (mũ yêu tinh mờ)
    slotsBox.querySelectorAll('.slot').forEach(function (e) { e.remove(); });
    for (var i = 0; i < n; i++) {
      var s = document.createElement('div');
      s.className = 'slot' + (i >= maxSlots ? ' over' : '');
      s.style.left = xFor(i) + 'px'; s.style.width = s.style.height = g.size + 'px';
      s.innerHTML = '<div class="ic">' + S.hat + '</div>';
      slotsBox.insertBefore(s, slotsBox.firstChild);
    }
    var seen = {};
    entries.forEach(function (e, idx) {
      seen[e.key] = true;
      var el = elsCache[e.key];
      if (!el) {
        el = document.createElement('div');
        el.className = 'card enter';
        el.innerHTML = '<div class="num"></div><div class="ic"></div>';
        el.querySelector('.ic').innerHTML = ICONS[e.card] || '';
        el.style.borderColor = (CSTYLE[e.card] || {}).color || '#ccc';
        elsCache[e.key] = el;
        slotsBox.appendChild(el);
        el.style.left = xFor(idx) + 'px';
        setTimeout(function () { el.classList.remove('enter'); }, 400);
      }
      el.style.left = xFor(idx) + 'px';
      el.style.width = el.style.height = g.size + 'px';
      el.querySelector('.num').textContent = idx + 1;
      el.dataset.index = idx;
      var allowed = !G.level || !G.level.allowedCards || G.level.allowedCards.indexOf(e.card) >= 0;
      el.classList.toggle('disallowed', !allowed);
    });
    Object.keys(elsCache).forEach(function (k) {
      if (!seen[k]) { elsCache[k].remove(); delete elsCache[k]; }
    });
  }
  function renderStrip() {
    if (!G.level) return;
    renderStripInto(currentEntries(), slotsEl, $('strip'), G.level.maxElves, cardEls, settings.head === 'left', $('strip-head'), $('strip-dir'), $('strip-lock'));
    $('strip').classList.toggle('locked', !!G.lockedRow);
    updatePreview();
    updateTouchUI();
  }
  function cardElAt(i) {
    var entries = currentEntries();
    return entries[i] ? cardEls[entries[i].key] : null;
  }
  function clearCardMarks() {
    Object.keys(cardEls).forEach(function (k) { cardEls[k].classList.remove('active', 'err', 'warn', 'done'); });
  }

  // ---------- Bà Noel nói ----------
  var bubbleTimer = null;
  function say(text, voiceOnly, ms) {
    Voice.say(text);
    if (voiceOnly) return;
    var b = $('bubble');
    b.innerHTML = '<div class="av">' + S.mrsClaus + '</div><span></span>';
    b.querySelector('span').textContent = text;
    b.classList.add('on');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { b.classList.remove('on'); }, ms || 3500);
  }
  function hideBubble() { $('bubble').classList.remove('on'); }
  var toastTimer = null;
  function toast(t) {
    var el = $('toast'); el.textContent = t; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }

  // ---------- Chạy chương trình ----------
  function sleep(ms, token) {
    return new Promise(function (res, rej) { setTimeout(function () { token === G.runToken ? res() : rej('cancel'); }, ms); });
  }
  function cancelRun() { G.runToken++; }

  function runProgram() {
    if (!G.level || G.state === 'running') return;
    if (G.state === 'won') return;
    var entries = inputRow().slice();
    if (!entries.length) { Sfx.oops(); say('Chưa có thẻ nào!', false, 1800); return; }
    Sfx.unlock();
    G.lockedRow = entries;
    G.state = 'running';
    Sfx.lock();
    var stripEl = $('strip');
    if (!reducedMotion()) stripEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.015,.97)', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
    resetSleigh();
    renderStrip();
    clearCardMarks();
    hideBubble();
    var cards = entries.map(function (e) { return e.card; });
    var res = Sim.run(G.level, cards);
    var token = ++G.runToken;
    play(res, token).catch(function (e) { if (e !== 'cancel') console.error(e); });
  }

  async function play(res, token) {
    var step = settings.speed;
    await sleep(350, token);
    var prevCard = -1;
    for (var i = 0; i < res.events.length; i++) {
      var e = res.events[i];
      if (e.cardIndex !== undefined && e.cardIndex !== prevCard) {
        if (prevCard >= 0 && cardElAt(prevCard)) { cardElAt(prevCard).classList.remove('active'); cardElAt(prevCard).classList.add('done'); }
        prevCard = e.cardIndex;
        var ce = cardElAt(e.cardIndex); if (ce) { ce.classList.remove('done'); ce.classList.add('active'); }
      }
      if (e.type === 'move') {
        sleighEl.classList.remove('moving'); void sleighEl.offsetWidth;
        sleighEl.classList.add('moving');
        puffs(G.sleighPos, e.dir, e.slide);
        setSleigh(e.to[0], e.to[1], e.dir);
        e.slide ? Sfx.slide() : Sfx.step();
        await sleep(step, token);
      } else if (e.type === 'collect') {
        (tileEls[e.at[0] + ',' + e.at[1]] || []).forEach(function (o) { if (o.type === 'candy') o.el.classList.add('vanish'); });
        Sfx.candy();
        sparkles(e.at, 3, 0.25);
        await sleep(200, token);
      } else if (e.type === 'deliver') {
        Sfx.deliver();
        deliverFx(e.at, e.resident);
        await sleep(step * 1.6, token);
      } else if (e.type === 'drop') {
        Sfx.drop();
        var dc = cardElAt(e.cardIndex); if (dc) dc.classList.add('warn');
        dropFx(e.at);
        await sleep(step * 1.4, token);
      } else if (e.type === 'crash') {
        await crashFx(e, token);
      } else if (e.type === 'end') {
        if (prevCard >= 0 && cardElAt(prevCard)) cardElAt(prevCard).classList.remove('active');
        await finish(e.result, token);
      }
    }
  }

  function fxAt(c, r, html, cls, scale, dy) {
    var d = document.createElement('div');
    d.className = 'fx ' + (cls || '');
    place(d, c, r, scale || 1);
    if (dy) d.style.top = (parseFloat(d.style.top) + dy * G.cell) + 'px';
    d.innerHTML = html;
    fxLayer.appendChild(d);
    return d;
  }
  function sparkles(at, n, delay) {
    for (var i = 0; i < n; i++) {
      var sp = fxAt(at[0], at[1], S.star, 'sparkle', 0.26);
      sp.style.left = (parseFloat(sp.style.left) + (Math.random() - 0.5) * G.cell * 0.9) + 'px';
      sp.style.top = (parseFloat(sp.style.top) + (Math.random() - 0.5) * G.cell * 0.9) + 'px';
      sp.style.animationDelay = ((delay || 0) + i * 0.12) + 's';
      autoRemove(sp, 1600 + i * 120 + (delay || 0) * 1000);
    }
  }
  function autoRemove(el, ms) { setTimeout(function () { el.remove(); }, ms); }
  // Bụi tuyết bay lên sau xe mỗi bước (nhỏ, nhanh: hiệu ứng mức "nhỏ")
  function puffs(from, dir, slide) {
    if (!from || reducedMotion()) return;
    var d = Sim.DIRS[dir] || [0, 0];
    for (var i = 0; i < (slide ? 2 : 3); i++) {
      var p = document.createElement('div');
      p.className = 'puff' + (slide ? ' ice' : '');
      var sz = G.cell * (0.12 + Math.random() * 0.1);
      var x = (from[0] + 0.5 - d[0] * 0.25) * G.cell + (Math.random() - 0.5) * G.cell * 0.4;
      var y = (from[1] + 0.72 - d[1] * 0.25) * G.cell + (Math.random() - 0.5) * G.cell * 0.2;
      p.style.cssText = 'width:' + sz + 'px;height:' + sz + 'px;left:' + (x - sz / 2) + 'px;top:' + (y - sz / 2) + 'px;animation-delay:' + (i * 0.06) + 's';
      fxLayer.appendChild(p);
      autoRemove(p, 900);
    }
  }
  // Rung bàn cờ: biên độ giảm dần (không rung ngẫu nhiên từng khung). Tắt khi chọn "Nhẹ nhàng".
  function boardShake(strength) {
    if (reducedMotion()) return;
    var a = 12 * (strength || 1), kf = [];
    for (var i = 0; i <= 8; i++) {
      var k = Math.pow(1 - i / 8, 2);
      kf.push({ transform: 'translate(' + (Math.sin(i * 2.1) * a * k).toFixed(1) + 'px,' + (Math.sin(i * 2.9) * a * 0.6 * k).toFixed(1) + 'px)' });
    }
    $('board').parentNode.animate(kf, { duration: 420, easing: 'linear' });
  }
  // Sao quay quanh đầu xe khi đâm (choáng)
  function dizzy(at) {
    var ring = fxAt(at[0], at[1], '', 'dizzy', 0.6, -0.32);
    ring.innerHTML = '<i>' + S.star + '</i><i>' + S.star + '</i><i>' + S.star + '</i>';
    autoRemove(ring, 1300);
  }
  // Squash & stretch: nén rồi bật lại vượt mức, dừng đúng kích thước gốc
  function squash(el) {
    if (!el || reducedMotion()) return;
    el.animate([
      { transform: 'scale(1,1)' }, { transform: 'scale(1.12,.86)', offset: 0.25 },
      { transform: 'scale(.94,1.08)', offset: 0.55 }, { transform: 'scale(1,1)' }
    ], { duration: 460, easing: 'ease-out' });
  }
  function deliverFx(at, resident) {
    // Quà bay vòng cung từ xe lên rồi rơi vào ống khói; nhà nảy lên; quà và người nhận hiện ra
    var g = fxAt(at[0], at[1], S.gift, 'fly-gift', 0.3, 0.05);
    var cx = G.cell * 0.15, up = -G.cell * 0.85, chim = -G.cell * 0.32;
    g.animate([
      { transform: 'translate(0,0) scale(.6) rotate(0)', opacity: 1 },
      { transform: 'translate(' + (cx * 0.6) + 'px,' + up + 'px) scale(1) rotate(-20deg)', offset: 0.5 },
      { transform: 'translate(' + cx + 'px,' + chim + 'px) scale(.35) rotate(10deg)', opacity: 1, offset: 0.9 },
      { transform: 'translate(' + cx + 'px,' + chim + 'px) scale(.1)', opacity: 0 }
    ], { duration: 560, easing: 'ease-in-out', fill: 'forwards' });
    autoRemove(g, 700);
    var token = G.runToken;
    setTimeout(function () {
      if (token !== G.runToken) return; // đã đặt lại xe
      (tileEls[at[0] + ',' + at[1]] || []).forEach(function (o) { squash(o.el.querySelector('.tile')); });
      var pop = fxAt(at[0], at[1], S.gift, 'gift-pop', 0.38, -0.36);
      void pop;
      sparkles(at, 5, 0);
      if (resident && S[resident]) {
        var r = fxAt(at[0], at[1], '<div class="resident" style="width:100%;height:100%">' + S[resident] + '</div>', 'gift-pop', 0.55, 0.22);
        r.style.left = (parseFloat(r.style.left) + G.cell * 0.36) + 'px';
      }
    }, 520);
  }
  function dropFx(at) {
    fxAt(at[0], at[1], S.gift, 'gift-drop', 0.34, 0.28);
  }
  async function crashFx(e, token) {
    var from = sleighXY(e.from[0], e.from[1]);
    var d = Sim.DIRS[e.dir];
    var bump = [from[0] + d[0] * G.cell * 0.32, from[1] + d[1] * G.cell * 0.32];
    var rot = sleighEl.style.transform;
    var anim = sleighEl.animate([
      { transform: 'translate(' + from[0] + 'px,' + from[1] + 'px)' },
      { transform: 'translate(' + bump[0] + 'px,' + bump[1] + 'px)', offset: 0.4 },
      { transform: 'translate(' + from[0] + 'px,' + from[1] + 'px)' }
    ], { duration: 520, easing: 'ease-out' });
    var b = sleighEl.querySelector('.body');
    b.style.transform = { right: 'none', left: 'scaleX(-1)', up: 'rotate(-90deg)', down: 'rotate(90deg)' }[e.dir];
    await sleep(220, token);
    Sfx.bonk();
    Sfx.oops();
    boardShake(0.8);
    dizzy(e.from);
    if (e.kind === 'obstacle') {
      (tileEls[e.toward[0] + ',' + e.toward[1]] || []).forEach(function (o) {
        o.el.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0)' }], { duration: 500, iterations: 2 });
      });
    } else {
      edgeFlash(e.from, e.dir);
    }
    sleighEl.classList.remove('moving'); sleighEl.classList.add('shake');
    await sleep(600, token);
    sleighEl.classList.remove('shake');
    void anim; void rot;
  }
  function edgeFlash(from, dir) {
    var L = G.level, W = L.grid.cols * G.cell, H = L.grid.rows * G.cell, t = 16;
    var f = document.createElement('div'); f.className = 'edge-flash';
    var c = from[0] * G.cell, r = from[1] * G.cell;
    if (dir === 'left') f.style.cssText = 'left:' + (-t) + 'px;top:' + r + 'px;width:' + t + 'px;height:' + G.cell + 'px';
    if (dir === 'right') f.style.cssText = 'left:' + W + 'px;top:' + r + 'px;width:' + t + 'px;height:' + G.cell + 'px';
    if (dir === 'up') f.style.cssText = 'left:' + c + 'px;top:' + (-t) + 'px;width:' + G.cell + 'px;height:' + t + 'px';
    if (dir === 'down') f.style.cssText = 'left:' + c + 'px;top:' + H + 'px;width:' + G.cell + 'px;height:' + t + 'px';
    boardEl.appendChild(f);
  }

  async function finish(result, token) {
    if (result.status === 'win') {
      G.state = 'won';
      Sfx.win();
      var stars = result.stars || 1;
      if (!progress[G.level.id] || progress[G.level.id] < stars) { progress[G.level.id] = stars; store.set('progress', progress); }
      await sleep(700, token);
      showWin(stars);
      return;
    }
    // Sai: chỉ xác định từ kết quả chạy
    G.fails++;
    G.lastStop = result;
    if (result.status === 'crash' || result.status === 'edge') {
      var ce = cardElAt(result.cardIndex);
      if (ce) ce.classList.add('err');
      say(result.status === 'crash' ? 'Ối! Bạn thứ ' + (result.cardIndex + 1) + ' ơi, đi vòng nhé!' : 'Ối! Bạn thứ ' + (result.cardIndex + 1) + ' đưa xe ra ngoài rồi!', false, 4500);
    } else {
      // Hết thẻ chưa tới đích: không thẻ nào sai. Vẽ đường ngắn nhất từ chỗ dừng.
      var sol = Sim.solve(G.level, result);
      if (sol) drawPath(sol.cells, 'path-hint');
      say('Còn thiếu mấy bước nhỉ?', false, 4500);
    }
    showAutoHint(result);
    await sleep(1400, token);
    // Tan băng: dải thẻ trở lại trực tiếp để cả lớp sửa hàng
    G.lockedRow = null;
    G.state = 'edit';
    updateTouchUI();
    Sfx.thaw();
    if (settings.mode === 'keyboard') {
      // giữ nguyên các thẻ (để bé nối thêm), nhưng thẻ lỗi vẫn nháy
    }
    var errIdx = (result.status === 'crash' || result.status === 'edge') ? result.cardIndex : -1;
    renderStrip();
    clearCardMarks();
    if (errIdx >= 0 && cardElAt(errIdx)) cardElAt(errIdx).classList.add('err');
  }

  // Gợi ý tăng dần: lần sai 2 -> dấu chân ô kế tiếp; lần 3+ -> nửa đường.
  function showAutoHint(result) {
    var lvl = G.fails >= 3 ? 2 : G.fails >= 2 ? 1 : 0;
    if (G.hintLevel > lvl) lvl = G.hintLevel;
    drawHint(result, lvl);
  }
  function drawHint(result, lvl) {
    boardEl.querySelectorAll('.hoof').forEach(function (e) { e.remove(); });
    if (lvl <= 0) return;
    var from = result || { pos: [G.level.start.col, G.level.start.row], delivered: [] };
    var sol = Sim.solve(G.level, from);
    if (!sol) return;
    var cells = sol.cells.slice(1);
    // bỏ trùng (ống khói không đổi ô)
    var uniq = [];
    cells.forEach(function (p) { var l = uniq[uniq.length - 1]; if (!l || l[0] !== p[0] || l[1] !== p[1]) uniq.push(p); });
    var count = lvl === 1 ? 1 : lvl === 2 ? Math.max(1, Math.ceil(uniq.length / 2)) : uniq.length;
    uniq.slice(0, count).forEach(function (p, i) {
      var h = document.createElement('div'); h.className = 'hoof';
      place(h, p[0], p[1], 0.42);
      h.style.animationDelay = (i * 0.15) + 's';
      h.innerHTML = S.hoof;
      boardEl.appendChild(h);
    });
  }
  function toggleHint() {
    if (!G.level || G.state === 'running') return;
    G.hintLevel = G.hintLevel >= 3 ? 0 : 3;
    var from = G.lastStop || null;
    drawHint(from, G.hintLevel);
    toast(G.hintLevel ? 'Gợi ý: bật' : 'Gợi ý: tắt');
  }

  function showWin(stars) {
    var w = $('win');
    $('win-stars').innerHTML = settings.stars ? [1, 2, 3].map(function (i, k) {
      return '<div class="s" style="animation-delay:' + (0.25 + k * 0.25) + 's">' + (i <= stars ? S.star : S.starEmpty) + '</div>';
    }).join('') : '';
    var residents = (G.level.tiles || []).filter(function (t) { return t.type === 'house' && t.resident; }).map(function (t) { return t.resident; });
    $('win-faces').innerHTML = '<div class="sleighface">' + S.sleigh + '</div>' + residents.map(function (r) { return '<div class="resident">' + S[r] + '</div>'; }).join('');
    $('btn-next').style.display = nextLevelId() ? '' : 'none';
    w.classList.remove('hidden');
    confetti();
    // mỗi ngôi sao "ting" đúng lúc nó nảy ra (khớp animation-delay 0.25 + k*0.25 s)
    if (settings.stars) [0, 1, 2].forEach(function (k) {
      if (k < stars) setTimeout(function () { if (G.state === 'won') Sfx.star(k); }, 250 + k * 250);
    });
    say('Giỏi quá! Cảm ơn các yêu tinh!', true);
  }
  function confetti() {
    var stage = $('stage');
    var cols = ['#E63946', '#FFC93C', '#2A9D8F', '#8FD3F4', '#fff'];
    for (var i = 0; i < 80; i++) {
      var d = document.createElement('div'); d.className = 'confetti';
      var sz = 10 + Math.random() * 18;
      d.style.width = d.style.height = sz + 'px';
      d.style.background = cols[i % cols.length];
      d.style.left = (STAGE.w / 2) + 'px'; d.style.top = (STAGE.h / 2) + 'px';
      stage.appendChild(d);
      var ang = Math.random() * Math.PI * 2, dist = 300 + Math.random() * 700;
      d.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: 'translate(' + Math.cos(ang) * dist + 'px,' + (Math.sin(ang) * dist + 300) + 'px) scale(.6)', opacity: 0 }
      ], { duration: 1600 + Math.random() * 900, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = (function (el) { return function () { el.remove(); }; })(d);
    }
  }
  function nextLevelId() {
    var vis = levels.filter(function (l) { return !l.hidden; });
    var i = vis.findIndex(function (l) { return l.id === G.level.id; });
    return vis[i + 1] ? vis[i + 1].id : null;
  }

  function resetCar() {
    if (!G.level) return;
    cancelRun();
    G.state = 'edit'; G.lockedRow = null;
    $('win').classList.add('hidden');
    resetSleigh();
    renderStrip();
    clearCardMarks();
    hideBubble();
    if (G.hintLevel) drawHint(null, G.hintLevel);
  }

  // ---------- Nhập bằng bàn phím ----------
  function kbAdd(card) {
    if (settings.mode !== 'keyboard' || G.state !== 'edit') return;
    if (G.level.allowedCards && G.level.allowedCards.indexOf(card) < 0) { Sfx.oops(); toast('Màn này chưa dùng thẻ đó'); return; }
    G.kbRow.push({ key: 'k' + (++G.keySeq), card: card });
    Sfx.add();
    clearCardMarks();
    renderStrip();
  }
  // Bỏ lệnh cuối / xoá hết: dùng cho bàn phím và chế độ giơ biển (hàng thẻ camera thì bé tự rút thẻ)
  function editableRow() { return settings.mode === 'keyboard' ? G.kbRow : raiseMode() ? G.raiseRow : null; }
  function kbPop() {
    var row = editableRow();
    if (!row || G.state !== 'edit' || !row.length) return;
    row.pop(); Sfx.pop(); clearCardMarks(); renderStrip();
  }
  function kbClear() {
    var row = editableRow();
    if (!row || G.state !== 'edit') return;
    row.length = 0; clearCardMarks(); renderStrip();
  }

  // ---------- Chế độ giơ biển (mỗi bạn một vai) ----------
  var ROLE_ORDER = ['left', 'right', 'up', 'down', 'chimney'];
  function roleCards() {
    var allowed = G.level && G.level.allowedCards;
    return ROLE_ORDER.filter(function (c) { return !allowed || allowed.indexOf(c) >= 0; });
  }
  function renderRoles() {
    var box = $('roles');
    var on = raiseMode() && !!G.level;
    box.classList.toggle('hidden', !on);
    if (!on) return;
    box.innerHTML = '<div class="hand">✋</div>' + roleCards().map(function (c) {
      return '<div class="role" data-card="' + c + '" style="border-color:' + ((CSTYLE[c] || {}).color || '#ccc') + '">' + (ICONS[c] || '') + '</div>';
    }).join('');
    updateHeldRoles();
  }
  // biển nào camera đang thấy (đang được giơ) thì sáng lên
  function updateHeldRoles() {
    if (!raiseMode()) return;
    var held = {};
    G.liveRow.forEach(function (e) { held[e.card] = true; });
    $('roles').querySelectorAll('.role').forEach(function (el) { el.classList.toggle('held', !!held[el.dataset.card]); });
  }
  function pingRole(card, bad) {
    var el = $('roles').querySelector('.role[data-card="' + card + '"]');
    if (!el) return;
    el.classList.remove('ping', 'nope'); void el.offsetWidth; el.classList.add(bad ? 'nope' : 'ping');
  }
  function raiseAdd(card) {
    if (!raiseMode() || screen !== 'game' || !G.level) return;
    if (!$('panel').classList.contains('hidden')) return;
    if (G.state !== 'edit') return; // đang chạy / đã thắng: hàng đã khoá, lần giơ này không tính
    if (G.level.allowedCards && G.level.allowedCards.indexOf(card) < 0) { Sfx.oops(); pingRole(card, true); toast('Màn này chưa dùng thẻ đó'); return; }
    G.raiseRow.push({ key: 'r' + (++G.keySeq), card: card });
    Sfx.add();
    pingRole(card);
    clearCardMarks();
    renderStrip();
  }
  function setCamStyle(style) {
    settings.camStyle = style; saveSettings();
    G.raiseRow = [];
    toast(style === 'raise' ? 'Giơ biển: mỗi bạn một vai' : 'Xếp hàng thẻ');
    renderRoles();
    updateModeIndicator();
    if (G.state !== 'running') { clearCardMarks(); renderStrip(); }
    syncPanel();
  }

  // ---------- Camera ----------
  function updateModeIndicator() {
    $('mode-ic').innerHTML = settings.mode === 'camera' ? S.camera : S.keyboard;
    var live = settings.mode === 'camera' && window.CameraCtl && CameraCtl.isRunning();
    $('mode-dot').classList.toggle('live', !!live);
    $('mode-ind').classList.toggle('raise', raiseMode());
    $('btn-undo').classList.toggle('hidden', !editableRow());
    updateTouchUI();
  }
  function setMode(mode) {
    settings.mode = mode; saveSettings();
    if (mode === 'camera') {
      if (!window.CameraCtl) { toast('Chưa có mô-đun camera'); settings.mode = 'keyboard'; }
      else {
        CameraCtl.start().then(function () { updateModeIndicator(); toast('Chế độ camera'); })
          .catch(function (err) { console.warn(err); toast('Không mở được camera — dùng bàn phím'); settings.mode = 'keyboard'; saveSettings(); updateModeIndicator(); renderStrip(); });
      }
    } else {
      toast('Chế độ bàn phím');
    }
    updateModeIndicator();
    renderRoles();
    if (G.state !== 'running') { clearCardMarks(); renderStrip(); }
    syncPanel();
  }
  if (window.CameraCtl) {
    CameraCtl.onRow = function (entries) {
      G.liveRow = entries;
      updateHeldRoles();
      if (screen === 'game' && settings.mode === 'camera' && settings.camStyle !== 'raise' && !G.lockedRow) renderStrip();
    };
    CameraCtl.onRaise = function (card) { raiseAdd(card); };
    CameraCtl.onStatus = updateModeIndicator;
    CameraCtl.isBusy = function () { return G.state === 'running'; };
    CameraCtl.setHead(settings.head);
  }
  function openCalibration() {
    if (!window.CameraCtl) return;
    cancelRun();
    var back = screen === 'calib' ? 'map' : screen;
    show('calib');
    $('panel').classList.add('hidden');
    CameraCtl.openCalibration({
      head: settings.head,
      renderStrip: function (entries) {
        renderStripInto(entries, $('calib-slots'), $('calib-strip-box'), 8, calibCardEls, settings.head === 'left');
      },
      onHead: function (h) { settings.head = h; saveSettings(); syncPanel(); },
      onDone: function () {
        if (back === 'game' && G.level) { show('game'); resetCar(); } else openMap();
        if (settings.mode === 'camera') CameraCtl.start().catch(function () {});
      }
    });
  }
  var calibCardEls = {};

  // ---------- Phòng Bà Noel ----------
  function syncPanel() {
    $('set-mode').value = settings.mode;
    $('set-camstyle').value = settings.camStyle;
    $('set-head').value = settings.head;
    $('set-speed').value = String(settings.speed);
    $('set-stars').value = settings.stars ? '1' : '0';
    $('set-preview').value = settings.preview ? '1' : '0';
    $('set-voice').value = settings.voice ? '1' : '0';
    $('set-vol').value = settings.volume;
    $('set-music').value = settings.music ? '1' : '0';
    $('set-music-vol').value = settings.musicVol;
    $('set-motion').value = settings.motion;
    $('set-autofs').value = settings.autoFs ? '1' : '0';
    $('music-note').textContent = settings.music && settings.bell ? '(tự tắt khi đang bật nghe chuông)' : '';
    if (window.Bell) {
      $('set-bell').value = settings.bell ? '1' : '0';
      $('set-bell-sens').value = Bell.getSensitivity();
      $('bell-note').textContent = settings.bell && !Bell.isListening() ? '(chưa mở được micro)' : '';
      fillBellMics();
      $('bell-profile').textContent = Bell.hasProfile() ? 'Đã nhớ chuông' + (Bell.hasFingerprint() ? ' (vân tay phổ)' : '') + ': ' + Bell.profile().join(', ') + ' Hz' : 'Chưa dạy — đang dùng nhận diện chung. Micro TV: nên dạy chuông';
    }
    $('voice-note').textContent = Voice.available() ? '' : '(máy chưa có giọng tiếng Việt — cài giọng "Vietnamese" trong Windows để bật)';
  }
  function togglePanel() {
    var p = $('panel');
    p.classList.toggle('hidden');
    if (!p.classList.contains('hidden')) syncPanel();
  }
  $('panel-close').onclick = togglePanel;
  $('btn-fs').onclick = toggleFullscreen;
  $('set-autofs').onchange = function () { settings.autoFs = this.value === '1'; saveSettings(); };
  $('set-mode').onchange = function () { setMode(this.value); };
  $('set-camstyle').onchange = function () { setCamStyle(this.value); };
  $('set-head').onchange = function () { settings.head = this.value; saveSettings(); if (window.CameraCtl) CameraCtl.setHead(settings.head); renderStrip(); };
  $('set-speed').onchange = function () { settings.speed = +this.value; saveSettings(); document.documentElement.style.setProperty('--step', settings.speed + 'ms'); };
  $('set-stars').onchange = function () { settings.stars = this.value === '1'; saveSettings(); };
  $('set-preview').onchange = function () { settings.preview = this.value === '1'; saveSettings(); updatePreview(); };
  $('set-voice').onchange = function () { settings.voice = this.value === '1'; saveSettings(); Voice.setOn(settings.voice); };
  $('set-vol').oninput = function () { settings.volume = +this.value; saveSettings(); Sfx.setVolume(settings.volume); };
  $('set-music').onchange = function () { settings.music = this.value === '1'; saveSettings(); Music.setEnabled(settings.music); updateMusic(); syncPanel(); };
  $('set-music-vol').oninput = function () { settings.musicVol = +this.value; saveSettings(); Sfx.setMusicVolume(settings.musicVol); };
  $('set-motion').onchange = function () { settings.motion = this.value; saveSettings(); applyMotion(); };
  $('btn-calib').onclick = openCalibration;
  $('btn-progress').onclick = function () { if (confirm('Xoá toàn bộ sao và tiến độ?')) { progress = {}; store.set('progress', progress); renderMap(); toast('Đã xoá tiến độ'); } };
  $('btn-import').onclick = function () { $('file-import').click(); };
  $('file-import').onchange = function () {
    var files = Array.prototype.slice.call(this.files);
    var custom = store.get('customLevels', []);
    Promise.all(files.map(function (f) { return f.text(); })).then(function (texts) {
      var n = 0;
      texts.forEach(function (t) {
        try {
          var data = JSON.parse(t);
          (Array.isArray(data) ? data : [data]).forEach(function (l) {
            if (!l.id || !l.grid || !l.start) throw new Error('thiếu id/grid/start');
            l.builtIn = false; addLevel(l);
            custom = custom.filter(function (x) { return x.id !== l.id; }); custom.push(l); n++;
          });
        } catch (e) { toast('File không hợp lệ: ' + e.message); }
      });
      store.set('customLevels', custom);
      if (n) { toast('Đã nhập ' + n + ' màn'); renderMap(); }
    });
    this.value = '';
  };
  $('btn-export').onclick = function () {
    if (!G.level) { toast('Hãy mở một màn trước'); return; }
    var blob = new Blob([JSON.stringify(G.level, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = G.level.id + '.json'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };
  Sfx.setVolume(settings.volume);
  Sfx.setMusicVolume(settings.musicVol);
  if (window.Music) Music.setEnabled(settings.music);
  Voice.setOn(settings.voice);
  applyMotion();

  // ---------- Nút bấm ----------
  $('btn-reset').onclick = resetCar;
  $('btn-undo').onclick = kbPop;
  $('btn-clear').onclick = kbClear;
  $('btn-hint').onclick = toggleHint;
  $('btn-go').onclick = function () { Sfx.unlock(); goAction(); };
  $('btn-map').onclick = openMap;
  $('btn-map2').onclick = openMap;
  $('btn-retry').onclick = resetCar;
  $('btn-next').onclick = function () { var n = nextLevelId(); if (n) startLevel(n); };
  // Đổi bàn phím ⇄ camera: nút của cô — phải giữ (bé chạm nhầm không đổi chế độ)
  holdButton($('mode-ind'), function () { setMode(settings.mode === 'camera' ? 'keyboard' : 'camera'); }, 'Giữ nút để đổi bàn phím ⇄ camera');

  // Hành động "chạy" dùng chung cho phím Space và tiếng chuông
  function goAction() {
    if (screen === 'intro') { $('btn-start').click(); return; }
    if (screen === 'map') { var nx = levels.find(function (l) { return !l.hidden && !progress[l.id]; }) || levels[0]; startLevel(nx.id); return; }
    if (screen !== 'game') return;
    if (G.state === 'won') { var n = nextLevelId(); if (n) startLevel(n); else openMap(); }
    else runProgram();
  }

  // ---------- Nghe chuông ----------
  if (window.Bell) {
    $('bell-ic').innerHTML = S.bell;
    Bell.onRing = function () {
      // đang mở cài đặt / hiệu chỉnh: chỉ hiện đồng hồ, không chạy
      if (!$('panel').classList.contains('hidden') || screen === 'calib') return;
      if (screen === 'game' && G.state === 'running') return;
      var ind = $('bell-ind'); ind.classList.remove('heard'); void ind.offsetWidth; ind.classList.add('heard');
      goAction();
    };
    Bell.onMeter = function (m) {
      $('bell-ring').style.boxShadow = '0 0 0 ' + Math.round(m.score * 14) + 'px rgba(255,201,60,.8)';
      if (!$('panel').classList.contains('hidden')) {
        $('bell-meter-lv').style.width = Math.round(m.level * 100) + '%';
        $('bell-meter-sc').style.width = Math.round(m.score * 100) + '%';
        var ti = Bell.trackInfo();
        $('bell-diag').textContent = (ti && ti.sampleRate ? Math.round(ti.sampleRate / 1000) + ' kHz · ' : '') +
          (m.match !== null ? 'giống chuông ' + Math.max(0, Math.round(m.match * 100)) + '% · nhô ' + m.matchLift.toFixed(1) + '/' + m.matchNeed.toFixed(1) + ' dB'
            : m.lift > 2 ? 'nghe ~' + m.peakHz + ' Hz, nhô ' + Math.round(m.lift) + '/' + Math.round(m.need) + ' dB' : 'yên lặng');
      }
    };
    ['keydown', 'pointerdown'].forEach(function (t) { document.addEventListener(t, function () { Bell.resume(); }); });
  }
  function setBell(on) {
    settings.bell = on; saveSettings();
    updateMusic();
    if (!window.Bell) return;
    if (on) {
      Bell.start().then(function () { $('bell-ind').classList.remove('hidden'); toast('Đang nghe chuông'); syncPanel(); })
        .catch(function (e) { console.warn(e); toast('Không mở được micro'); settings.bell = false; saveSettings(); syncPanel(); updateMusic(); });
    } else { Bell.stop(); $('bell-ind').classList.add('hidden'); }
  }
  function fillBellMics() {
    var sel = $('set-bell-mic');
    Bell.listDevices().then(function (ds) {
      sel.innerHTML = '<option value="">Micro mặc định</option>' + ds.filter(function (d) { return d.deviceId && d.deviceId !== 'default'; }).map(function (d, i) {
        return '<option value="' + d.deviceId + '">' + (d.label || ('Micro ' + (i + 1))).replace(/</g, '&lt;') + '</option>';
      }).join('');
      sel.value = Bell.getDevice();
      if (sel.value !== Bell.getDevice()) sel.value = '';
    }).catch(function () { /* bỏ qua */ });
  }
  $('set-bell-mic').onchange = function () {
    Bell.setDevice(this.value).then(function () { syncPanel(); if (Bell.isListening()) toast('Đã đổi micro'); })
      .catch(function () { toast('Không mở được micro này'); syncPanel(); });
  };
  $('set-bell').onchange = function () { setBell(this.value === '1'); };
  $('set-bell-sens').oninput = function () { Bell.setSensitivity(+this.value); };
  $('btn-bell-learn').onclick = function () {
    var btn = this;
    musicHold = true; updateMusic();
    var go = Bell.isListening() ? Promise.resolve() : Bell.start();
    go.then(function () {
      btn.disabled = true; btn.textContent = 'Đang nghe… rung chuông đi!';
      return Bell.learn(4000);
    }).then(function (r) {
      btn.disabled = false; btn.textContent = 'Bấm rồi rung chuông 4 giây';
      musicHold = false; updateMusic();
      toast(r.ok ? 'Đã nhớ tiếng chuông!' : 'Chưa nghe rõ chuông — lắc liên tục cả 4 giây, gần micro hơn');
      syncPanel();
    }).catch(function () { toast('Không mở được micro'); musicHold = false; updateMusic(); });
  };
  $('btn-bell-clear').onclick = function () { Bell.clearProfile(); syncPanel(); toast('Đã quên chuông — dùng nhận diện chung'); };

  // ---------- Phím tắt ----------
  document.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey && ev.shiftKey && (ev.key === 'B' || ev.key === 'b')) { ev.preventDefault(); togglePanel(); return; }
    if (ev.target && /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName) && ev.key !== 'Escape') return;
    if (!$('panel').classList.contains('hidden')) { if (ev.key === 'Escape') togglePanel(); return; }
    var k = ev.key;
    if (screen === 'intro') { if (k === 'Enter' || k === ' ') { ev.preventDefault(); $('btn-start').click(); } return; }
    if (screen === 'map') {
      if (k === 'Enter' || k === ' ' || k === 'n' || k === 'N') { ev.preventDefault(); var nx = levels.find(function (l) { return !l.hidden && !progress[l.id]; }) || levels[0]; startLevel(nx.id); }
      if (k === 'c' || k === 'C') openCalibration();
      return;
    }
    if (screen === 'calib') { if (k === 'Escape') $('calib-done').click(); return; }
    if (screen !== 'game') return;
    switch (k) {
      case 'ArrowUp': ev.preventDefault(); kbAdd('up'); break;
      case 'ArrowDown': ev.preventDefault(); kbAdd('down'); break;
      case 'ArrowLeft': ev.preventDefault(); kbAdd('left'); break;
      case 'ArrowRight': ev.preventDefault(); kbAdd('right'); break;
      case 'o': case 'O': kbAdd('chimney'); break;
      case 'Backspace': ev.preventDefault(); kbPop(); break;
      case 'Delete': kbClear(); break;
      case ' ': case 'Enter':
        ev.preventDefault();
        goAction();
        break;
      case 'r': case 'R': resetCar(); break;
      case 'h': case 'H': toggleHint(); break;
      case 'n': case 'N': var nn = nextLevelId(); if (nn) startLevel(nn); break;
      case 'm': case 'M': case 'Escape': openMap(); break;
      case 'k': case 'K': setMode(settings.mode === 'camera' ? 'keyboard' : 'camera'); break;
      case 'v': case 'V': setCamStyle(settings.camStyle === 'raise' ? 'row' : 'raise'); break;
      case 'c': case 'C': openCalibration(); break;
    }
  });

  // ---------- Nút cảm ứng ----------
  // Bảng thẻ: chạm = thêm thẻ (giống phím mũi tên / O)
  var padBtns = Array.prototype.slice.call(document.querySelectorAll('.pad-btn'));
  padBtns.forEach(function (b) {
    var card = b.dataset.card;
    b.innerHTML = ICONS[card] || '';
    b.style.borderColor = (CSTYLE[card] || {}).color || '#ccc';
    b.onclick = function () {
      Sfx.unlock(); kbAdd(card);
      b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap');
      setTimeout(function () { b.classList.remove('tap'); }, 120);
    };
  });
  $('btn-go').innerHTML = '<svg viewBox="0 0 100 100"><path d="M18 8 L92 50 L18 92 Z" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/></svg>';
  $('btn-hint').innerHTML = S.hoof;
  /** Hiện/ẩn và làm mờ nút cảm ứng theo chế độ nhập, thẻ của màn, trạng thái chạy. */
  function updateTouchUI() {
    if (!G || !G.level || !padBtns) return;
    var kb = settings.mode === 'keyboard';
    $('pad').classList.toggle('hidden', !kb);
    $('pad').classList.toggle('busy', G.state !== 'edit');
    padBtns.forEach(function (b) {
      var allowed = !G.level.allowedCards || G.level.allowedCards.indexOf(b.dataset.card) >= 0;
      b.classList.toggle('off', !allowed);
    });
    $('btn-go').classList.toggle('busy', G.state === 'running');
    $('btn-clear').classList.toggle('hidden', !editableRow());
  }
  /** Nút của cô: phải giữ ~1 giây mới chạy (bé chạm nhầm thì chỉ hiện nhắc). Chuột: nhấn giữ tương tự. */
  function holdButton(el, action, tip) {
    var HOLD_MS = 900, t0 = 0, raf = 0, fired = false;
    function stop() { cancelAnimationFrame(raf); raf = 0; el.classList.remove('holding'); el.style.removeProperty('--hold'); }
    function tick() {
      var p = Math.min(1, (performance.now() - t0) / HOLD_MS);
      el.style.setProperty('--hold', p.toFixed(3));
      if (p >= 1) { fired = true; stop(); Sfx.pop(); action(); return; }
      raf = requestAnimationFrame(tick);
    }
    el.addEventListener('pointerdown', function (ev) {
      if (ev.button > 0) return;
      ev.preventDefault();
      fired = false; t0 = performance.now(); el.classList.add('holding');
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* bỏ qua */ }
      raf = requestAnimationFrame(tick);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) {
      el.addEventListener(t, function () {
        if (!raf) return;
        stop();
        if (!fired && t === 'pointerup') toast(tip);
      });
    });
  }
  document.querySelectorAll('.gear-btn').forEach(function (b) {
    holdButton(b, function () { if ($('panel').classList.contains('hidden')) togglePanel(); }, 'Giữ nút ⚙ để mở Phòng Bà Noel');
  });
  document.querySelectorAll('.fs-btn').forEach(function (b) { b.onclick = toggleFullscreen; });
  // Chạm giữ trên màn cảm ứng không mở menu chuột phải (trừ ô nhập trong Phòng Bà Noel)
  document.addEventListener('contextmenu', function (ev) {
    if (!(ev.target && /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName))) ev.preventDefault();
  });

  // Khởi động
  fit();
  show('intro');
  if (settings.bell) setBell(true);
  if (settings.mode === 'camera' && window.CameraCtl) {
    CameraCtl.start().then(updateModeIndicator).catch(function () { settings.mode = 'keyboard'; updateModeIndicator(); });
  }
  // Cho test tự động
  window.__game = { G: G, startLevel: startLevel, runProgram: runProgram, goAction: goAction, settings: settings, kbAdd: kbAdd, resetCar: resetCar, setMode: setMode, setCamStyle: setCamStyle };
})();
