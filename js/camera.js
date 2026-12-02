/* Camera + nhận diện liên tục (~10 lần/giây) + "hàng thẻ trực tiếp" ổn định.
 * Hình camera chỉ xử lý trong bộ nhớ trên laptop, không lưu, không gửi đi đâu.
 *
 * Toạ độ "góc nhìn của bé": camera đặt cạnh TV, quay về phía các bé, nên ảnh gốc bị ngược trái–phải
 * so với các bé. Ta lật ảnh (x' = 1 − x) để trái/phải khớp với cái các bé thấy trên TV.
 * Cài đặt "Đầu hàng" cho biết cây thông ở bên trái hay phải các bé; app đọc hàng từ phía đó.
 *
 * Hai cách dùng (app chọn): onRow = cả hàng thẻ đang thấy (chế độ xếp hàng);
 * onRaise = mỗi lần một thẻ MỚI hiện ra (bé giơ biển lên) — chế độ "giơ biển", mỗi bạn một vai.
 * Hạ biển khuất > HIDE_AFTER rồi giơ lại = một lần giơ mới.
 */
(function (root) {
  'use strict';
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('bdyt.cam.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('bdyt.cam.' + k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }
  };
  var cfg = Object.assign({ deviceId: '', flip: false, res: 1280, roi: { x: 0, y: 0, w: 1, h: 1 } }, store.get('cfg', {}));
  function saveCfg() { store.set('cfg', cfg); }

  var SHOW_AFTER = 300;   // thẻ phải được thấy liên tục ~0,3 giây mới hiện
  var HIDE_AFTER = 500;   // và chỉ biến mất sau khi khuất ~0,5 giây
  var MATCH_DIST = 0.07;  // khoảng cách ngang tối đa (tỉ lệ khung) để coi là cùng một thẻ giữa 2 khung

  var video = null, stream = null, running = false, timer = null;
  var work = document.createElement('canvas');
  var wctx = work.getContext('2d', { willReadFrequently: true });
  var head = 'left';
  var tracks = [], trackSeq = 0;
  var lastDetections = [], lastFrameMs = 0, fps = 0;
  var calib = null; // trạng thái màn hiệu chỉnh

  var Ctl = {
    onRow: null,
    onRaise: null,   // function (card, key): bé vừa giơ biển lên
    onStatus: null,
    isRunning: function () { return running; },
    // app.js đặt hàm này: true khi xe đang chạy (hàng thẻ đã khoá) -> quét thưa hơn để nhường CPU cho hoạt cảnh
    isBusy: null,
    setHead: function (h) { head = h; emitRow(); },
    start: start,
    stop: stop,
    openCalibration: openCalibration,
    _debug: function () { return { tracks: tracks, lastDetections: lastDetections, fps: fps, cfg: cfg }; },
    // cho test: đưa phát hiện giả (toạ độ góc nhìn của bé) vào bộ lọc như một khung camera
    _feed: function (dets, now) { updateTracks(dets, now); emitRow(); }
  };

  function start() {
    if (running) return Promise.resolve();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('Trình duyệt không hỗ trợ camera'));
    video = video || document.getElementById('cam-video');
    var constraints = { video: { width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false };
    if (cfg.deviceId) constraints.video.deviceId = { exact: cfg.deviceId };
    return navigator.mediaDevices.getUserMedia(constraints).catch(function (err) {
      if (cfg.deviceId) { cfg.deviceId = ''; saveCfg(); return navigator.mediaDevices.getUserMedia({ video: true, audio: false }); }
      throw err;
    }).then(function (s) {
      stream = s;
      video.srcObject = s;
      return video.play().catch(function () {});
    }).then(function () {
      running = true;
      tracks = [];
      loop();
      if (Ctl.onStatus) Ctl.onStatus();
    });
  }
  function stop() {
    running = false;
    clearTimeout(timer);
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
    if (Ctl.onStatus) Ctl.onStatus();
  }

  function loop() {
    if (!running) return;
    var t0 = performance.now();
    try { processFrame(t0); } catch (e) { console.error(e); }
    var spent = performance.now() - t0;
    lastFrameMs = spent;
    fps = fps * 0.8 + (1000 / Math.max(100, spent)) * 0.2;
    // ~10 hình/giây; khi xe đang chạy ~5 hình/giây (HIDE_AFTER 0,5 s vẫn chịu được một khung lỡ)
    var period = (Ctl.isBusy && Ctl.isBusy() && !calib) ? 200 : 100;
    timer = setTimeout(loop, Math.max(0, period - spent));
  }

  function processFrame(now) {
    if (!video || video.readyState < 2 || !video.videoWidth) return;
    var vw = video.videoWidth, vh = video.videoHeight;
    var W = Math.min(cfg.res, vw), H = Math.round(vh * W / vw);
    if (work.width !== W || work.height !== H) { work.width = W; work.height = H; }
    wctx.drawImage(video, 0, 0, W, H);
    var img = wctx.getImageData(0, 0, W, H);
    var found = Aruco.detect(img, { minSide: 12 });
    // Đổi sang toạ độ góc nhìn của bé (chuẩn hoá 0..1)
    var dets = [];
    found.forEach(function (f) {
      if (!f.card) return;
      var kx = cfg.flip ? f.center[0] / W : 1 - f.center[0] / W;
      var ky = f.center[1] / H;
      var corners = f.corners.map(function (c) { return [cfg.flip ? c[0] / W : 1 - c[0] / W, c[1] / H]; });
      var inRoi = kx >= cfg.roi.x && kx <= cfg.roi.x + cfg.roi.w && ky >= cfg.roi.y && ky <= cfg.roi.y + cfg.roi.h;
      dets.push({ card: f.card, id: f.id, x: kx, y: ky, corners: corners, inRoi: inRoi });
    });
    lastDetections = dets;
    updateTracks(dets.filter(function (d) { return d.inRoi; }), now);
    emitRow();
    if (calib) drawCalib();
  }

  /** Bộ lọc ổn định: thẻ chỉ hiện khi thấy liên tục, chỉ mất khi khuất đủ lâu. Cho phép nhiều bản cùng mã. */
  function updateTracks(dets, now) {
    var used = {}, raised = [];
    // ghép mỗi phát hiện với track gần nhất cùng loại thẻ
    var pairs = [];
    dets.forEach(function (d, di) {
      tracks.forEach(function (t, ti) {
        if (t.card !== d.card) return;
        var dist = Math.abs(t.x - d.x);
        if (dist < MATCH_DIST) pairs.push({ di: di, ti: ti, dist: dist });
      });
    });
    pairs.sort(function (a, b) { return a.dist - b.dist; });
    var detUsed = {};
    pairs.forEach(function (p) {
      if (detUsed[p.di] || used[p.ti]) return;
      detUsed[p.di] = used[p.ti] = true;
      var t = tracks[p.ti], d = dets[p.di];
      t.x = t.x * 0.4 + d.x * 0.6;
      t.lastSeen = now; t.hits++;
    });
    dets.forEach(function (d, di) {
      if (detUsed[di]) return;
      tracks.push({ key: 'c' + (++trackSeq), card: d.card, x: d.x, firstSeen: now, lastSeen: now, hits: 1, frames: 0, visible: false });
    });
    tracks.forEach(function (t) { t.frames++; });
    tracks = tracks.filter(function (t) {
      var gone = now - t.lastSeen;
      if (t.visible) return gone <= HIDE_AFTER;
      if (gone > 250) return false; // chưa kịp hiện đã mất -> bỏ
      // cần thấy ở phần lớn các khung gần nhất
      if (now - t.firstSeen >= SHOW_AFTER && t.hits >= t.frames * 0.6) { t.visible = true; raised.push(t); }
      return true;
    });
    raised.forEach(function (t) { if (Ctl.onRaise) Ctl.onRaise(t.card, t.key); });
  }

  function currentRow() {
    var vis = tracks.filter(function (t) { return t.visible; });
    vis.sort(function (a, b) { return head === 'left' ? a.x - b.x : b.x - a.x; });
    return vis.map(function (t) { return { key: t.key, card: t.card }; });
  }
  var lastSig = '';
  function emitRow() {
    var row = currentRow();
    var sig = row.map(function (r) { return r.key; }).join(',');
    if (sig === lastSig) return;
    lastSig = sig;
    if (Ctl.onRow) Ctl.onRow(row);
    if (calib && calib.opts.renderStrip) calib.opts.renderStrip(row);
  }

  // ---------- Màn hiệu chỉnh ----------
  function openCalibration(opts) {
    var canvas = document.getElementById('calib-canvas');
    var cctx = canvas.getContext('2d');
    video = video || document.getElementById('cam-video');
    calib = { opts: opts, canvas: canvas, ctx: cctx, drag: null };
    var vid = video;
    vid.style.transform = cfg.flip ? 'none' : 'scaleX(-1)';
    var sel = document.getElementById('cam-select');
    var headSel = document.getElementById('calib-head');
    var flip = document.getElementById('cam-flip');
    var res = document.getElementById('cam-res');
    headSel.value = opts.head || head;
    flip.checked = cfg.flip;
    res.value = String(cfg.res);
    headSel.onchange = function () { head = this.value; if (opts.onHead) opts.onHead(head); lastSig = ''; emitRow(); };
    flip.onchange = function () { cfg.flip = this.checked; saveCfg(); vid.style.transform = cfg.flip ? 'none' : 'scaleX(-1)'; tracks = []; };
    res.onchange = function () { cfg.res = +this.value; saveCfg(); };
    document.getElementById('roi-reset').onclick = function () { cfg.roi = { x: 0, y: 0, w: 1, h: 1 }; saveCfg(); drawCalib(); };
    document.getElementById('calib-done').onclick = function () {
      calib = null;
      if (opts.onDone) opts.onDone();
    };
    sel.onchange = function () {
      cfg.deviceId = this.value; saveCfg();
      stop(); start().then(drawCalib).catch(showErr);
    };
    // Kéo chuột để vẽ khung vùng đọc
    function norm(ev) {
      var r = canvas.getBoundingClientRect();
      return [Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height))];
    }
    // pointer events: chuột, bút và ngón tay (màn hình cảm ứng) đều vẽ được khung
    canvas.style.touchAction = 'none';
    canvas.onpointerdown = function (ev) {
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* bỏ qua */ }
      calib.drag = { a: norm(ev), b: norm(ev) };
    };
    canvas.onpointermove = function (ev) { if (calib && calib.drag) { calib.drag.b = norm(ev); drawCalib(); } };
    canvas.onpointercancel = function () { if (calib) { calib.drag = null; drawCalib(); } };
    canvas.onpointerup = function () {
      if (!calib || !calib.drag) return;
      var a = calib.drag.a, b = calib.drag.b;
      var r = { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) };
      if (r.w > 0.05 && r.h > 0.05) { cfg.roi = r; saveCfg(); tracks = []; }
      calib.drag = null; drawCalib();
    };
    function showErr(e) {
      cctx.clearRect(0, 0, canvas.width, canvas.height);
      cctx.fillStyle = '#fff'; cctx.font = '36px sans-serif';
      cctx.fillText('Không mở được camera: ' + (e && e.message || e), 40, 80);
      cctx.fillText('Hãy cho phép quyền camera trên thanh địa chỉ của Chrome.', 40, 130);
    }
    var ready = running ? Promise.resolve() : start();
    ready.then(function () {
      return navigator.mediaDevices.enumerateDevices();
    }).then(function (devs) {
      var cams = devs.filter(function (d) { return d.kind === 'videoinput'; });
      sel.innerHTML = cams.map(function (d, i) { return '<option value="' + d.deviceId + '">' + (d.label || ('Camera ' + (i + 1))) + '</option>'; }).join('');
      var cur = stream && stream.getVideoTracks()[0] && stream.getVideoTracks()[0].getSettings().deviceId;
      if (cur) sel.value = cur;
      drawCalib();
    }).catch(showErr);
    lastSig = ''; emitRow();
  }

  function drawCalib() {
    if (!calib) return;
    var c = calib.canvas, g = calib.ctx, W = c.width, H = c.height;
    g.clearRect(0, 0, W, H);
    // vùng ngoài khung đọc tô tối
    var r = cfg.roi;
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.fillRect(0, 0, W, r.y * H);
    g.fillRect(0, (r.y + r.h) * H, W, H - (r.y + r.h) * H);
    g.fillRect(0, r.y * H, r.x * W, r.h * H);
    g.fillRect((r.x + r.w) * W, r.y * H, W - (r.x + r.w) * W, r.h * H);
    g.strokeStyle = '#FFC93C'; g.lineWidth = 5; g.setLineDash([16, 10]);
    g.strokeRect(r.x * W, r.y * H, r.w * W, r.h * H);
    g.setLineDash([]);
    if (calib.drag) {
      var a = calib.drag.a, b = calib.drag.b;
      g.strokeStyle = '#8FD3F4'; g.lineWidth = 4;
      g.strokeRect(Math.min(a[0], b[0]) * W, Math.min(a[1], b[1]) * H, Math.abs(a[0] - b[0]) * W, Math.abs(a[1] - b[1]) * H);
    }
    // các mã đang thấy
    var row = currentRow(), orderByKey = {};
    row.forEach(function (e, i) { orderByKey[e.key] = i + 1; });
    lastDetections.forEach(function (d) {
      g.strokeStyle = d.inRoi ? '#3ccf6e' : '#E63946'; g.lineWidth = 5;
      g.beginPath();
      d.corners.forEach(function (p, i) { i ? g.lineTo(p[0] * W, p[1] * H) : g.moveTo(p[0] * W, p[1] * H); });
      g.closePath(); g.stroke();
      g.fillStyle = d.inRoi ? '#3ccf6e' : '#E63946';
      g.font = 'bold 28px sans-serif';
      g.fillText(labelOf(d.card), d.x * W - 40, Math.min(...d.corners.map(function (p) { return p[1]; })) * H - 10);
    });
    var found = document.getElementById('calib-found');
    found.innerHTML = row.map(function (e, i) {
      return '<div class="chip">' + (Sprites.CARD_ICONS[e.card] || '') + '<span>' + (i + 1) + '</span></div>';
    }).join('') || '<span style="opacity:.6">Chưa thấy thẻ nào trong khung.</span>';
    document.getElementById('calib-stats').textContent =
      'Khung xử lý: ' + work.width + '×' + work.height + ' · ' + lastFrameMs.toFixed(0) + ' ms/khung · ~' + fps.toFixed(1) + ' lần/giây · thấy ' + lastDetections.length + ' mã (' + lastDetections.filter(function (d) { return d.inRoi; }).length + ' trong khung)';
  }
  function labelOf(card) {
    return { up: 'Lên', down: 'Xuống', left: 'Trái', right: 'Phải', chimney: 'Ống khói' }[card] || card;
  }

  root.CameraCtl = Ctl;
})(this);
