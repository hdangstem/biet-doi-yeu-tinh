/* Nghe tiếng chuông thật qua micro để bắt đầu chạy (giống phím Space).
 * Âm thanh chỉ phân tích trong bộ nhớ, không ghi lại, không gửi đi đâu.
 *
 * Nhận biết chuông:
 *  - Chuông cầm tay / chuông lắc có các đỉnh phổ hẹp, rất nổi ở dải 1,2–8 kHz và ngân lâu.
 *  - Giọng nói/hát của trẻ: năng lượng chủ yếu dưới 1 kHz, đỉnh rộng; tiếng vỗ tay: phổ phẳng, rất ngắn.
 *  - "Dạy chuông": cô rung chuông vài lần, app nhớ các tần số đặc trưng của đúng cái chuông đó
 *    -> sau đó chỉ nhận âm có đỉnh ở các tần số ấy (khó nhầm hơn nhiều).
 *  - Tạm điếc khi chính game đang phát âm thanh (chuông của game không tự kích hoạt).
 */
(function (root) {
  'use strict';
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('bdyt.bell.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('bdyt.bell.' + k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }
  };

  var FRAME_MS = 20;
  var BAND_LO = 1200, BAND_HI = 8000;   // dải tìm đỉnh chuông
  var LOW_LO = 100, LOW_HI = 1000;      // dải giọng nói
  var NEED_MS = 120;                    // đỉnh phải giữ ổn định ít nhất ~0,12 giây
  var COOLDOWN_MS = 2500;

  var ctx = null, analyser = null, srcNode = null, stream = null, timer = null;
  var buf = null, binHz = 0;
  var profile = store.get('profile', null); // { freqs: [Hz...] }
  var sensitivity = store.get('sensitivity', 0.5); // 0..1
  var floorDb = -90;       // mức nền (đỉnh dải cao) theo dõi chậm
  var streakMs = 0, streakBin = -1, lastTrigger = 0;
  var muteUntil = 0;
  var learning = null;
  var meter = { level: 0, score: 0, peakHz: 0 };

  var Bell = {
    onRing: null,      // gọi khi nghe thấy chuông
    onMeter: null,     // cập nhật đồng hồ mức âm (cho bảng cài đặt)
    enabled: false,
    isListening: function () { return !!timer; },
    start: start,
    stop: stop,
    attachSource: attachSource, // cho test: nối nguồn âm bất kỳ
    mute: function (ms) { muteUntil = Math.max(muteUntil, performance.now() + ms); },
    setSensitivity: function (v) { sensitivity = v; store.set('sensitivity', v); },
    getSensitivity: function () { return sensitivity; },
    profile: function () { return profile ? profile.freqs : []; },
    hasProfile: function () { return !!(profile && profile.freqs && profile.freqs.length); },
    clearProfile: function () { profile = null; store.set('profile', null); },
    learn: learn,
    meter: function () { return meter; },
    resume: function () { if (ctx && ctx.state === 'suspended') ctx.resume(); }
  };

  function ensureCtx(c) {
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      ctx = c || new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    if (!analyser) {
      analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.2;
      analyser.minDecibels = -110; analyser.maxDecibels = -10;
      buf = new Float32Array(analyser.frequencyBinCount);
      binHz = ctx.sampleRate / analyser.fftSize;
    }
    return ctx;
  }

  function start() {
    if (timer) return Promise.resolve();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('Trình duyệt không hỗ trợ micro'));
    return navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false
    }).then(function (s) {
      stream = s;
      ensureCtx();
      attachSource(ctx.createMediaStreamSource(s));
    });
  }
  /** Nối một nguồn âm (micro, hoặc âm tổng hợp khi test) vào bộ phân tích. Không phát ra loa. */
  function attachSource(node) {
    ensureCtx(node.context);
    if (srcNode) try { srcNode.disconnect(analyser); } catch (e) { /* bỏ qua */ }
    srcNode = node;
    node.connect(analyser);
    if (!timer) timer = setInterval(tick, FRAME_MS);
    Bell.enabled = true;
  }
  function stop() {
    clearInterval(timer); timer = null;
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
    if (srcNode) try { srcNode.disconnect(); } catch (e) { /* bỏ qua */ }
    srcNode = null;
    Bell.enabled = false;
  }

  function bandStats(lo, hi) {
    var a = Math.max(1, Math.floor(lo / binHz)), b = Math.min(buf.length - 1, Math.ceil(hi / binHz));
    var maxV = -Infinity, maxI = a, sumP = 0, vals = [];
    for (var i = a; i <= b; i++) {
      var v = buf[i];
      vals.push(v);
      sumP += Math.pow(10, v / 10);
      if (v > maxV) { maxV = v; maxI = i; }
    }
    vals.sort(function (x, y) { return x - y; });
    return { peak: maxV, peakBin: maxI, median: vals[vals.length >> 1], power: 10 * Math.log10(sumP / vals.length + 1e-20) };
  }
  /** Độ nổi của đỉnh quanh tần số f (so với trung vị lân cận ±300 Hz). */
  function prominenceAt(f) {
    var c = Math.round(f / binHz), w = Math.max(2, Math.round(f * 0.012 / binHz));
    var best = -Infinity;
    for (var i = c - w; i <= c + w; i++) if (buf[i] > best) best = buf[i];
    var r = Math.round(300 / binHz), vals = [];
    for (var j = c - r; j <= c + r; j++) if (j > 0 && j < buf.length && Math.abs(j - c) > w) vals.push(buf[j]);
    vals.sort(function (x, y) { return x - y; });
    return best - vals[vals.length >> 1];
  }

  function tick() {
    if (!analyser) return;
    analyser.getFloatFrequencyData(buf);
    var now = performance.now();
    var hi = bandStats(BAND_LO, BAND_HI);
    var lo = bandStats(LOW_LO, LOW_HI);
    var prom = hi.peak - hi.median;           // đỉnh hẹp nổi lên khỏi nền dải cao
    var above = hi.peak - floorDb;            // to hơn mức nền phòng
    var hfVsLf = hi.power - lo.power;         // chuông: dải cao không thua dải giọng nói

    // ngưỡng theo độ nhạy (0 = khó kích hoạt, 1 = rất nhạy)
    var needProm = 34 - sensitivity * 14;     // 34..20 dB
    var needAbove = 24 - sensitivity * 12;    // 24..12 dB

    var bellLike;
    if (Bell.hasProfile()) {
      var hits = 0;
      profile.freqs.forEach(function (f) { if (prominenceAt(f) > needProm - 6) hits++; });
      bellLike = hits >= Math.min(2, profile.freqs.length) && above > needAbove;
    } else {
      bellLike = prom > needProm && above > needAbove && hfVsLf > -8;
    }

    // theo dõi mức nền chậm (chỉ khi không có chuông)
    // (vẫn thích nghi rất chậm khi đang "giống chuông" để tiếng rít đều — quạt, máy chiếu — không kích hoạt mãi)
    if (!bellLike) floorDb = floorDb * 0.98 + hi.peak * 0.02;
    else floorDb = floorDb * 0.996 + hi.peak * 0.004;

    if (learning) collectLearn(hi, prom, above);

    var stable = streakBin < 0 || Math.abs(hi.peakBin - streakBin) <= Math.max(3, streakBin * 0.02) || Bell.hasProfile();
    if (bellLike && stable) { streakMs += FRAME_MS; if (streakBin < 0) streakBin = hi.peakBin; }
    else { streakMs = 0; streakBin = -1; }

    var score = Math.min(1, streakMs / NEED_MS);
    meter = { level: Math.max(0, Math.min(1, (above + 10) / 50)), score: score, peakHz: Math.round(hi.peakBin * binHz), prom: prom, above: above };
    if (Bell.onMeter) Bell.onMeter(meter);

    var muted = now < muteUntil || (root.speechSynthesis && root.speechSynthesis.speaking) || (root.Sfx && root.Sfx.busyUntil && now < root.Sfx.busyUntil);
    if (streakMs >= NEED_MS && !muted && now - lastTrigger > COOLDOWN_MS && !learning) {
      lastTrigger = now;
      streakMs = 0; streakBin = -1;
      if (Bell.onRing) Bell.onRing();
    }
  }

  // ---------- Dạy chuông ----------
  function learn(ms) {
    if (!timer) return Promise.reject(new Error('Micro chưa bật'));
    return new Promise(function (resolve) {
      learning = { hist: {}, frames: 0, resolve: resolve };
      setTimeout(finishLearn, ms || 4000);
    });
  }
  function collectLearn(hi, prom, above) {
    if (prom < 18 || above < 10) return;
    learning.frames++;
    // ghi lại các đỉnh nổi trong dải cao
    var a = Math.floor(BAND_LO / binHz), b = Math.ceil(BAND_HI / binHz);
    for (var i = a + 1; i < b; i++) {
      if (buf[i] > buf[i - 1] && buf[i] >= buf[i + 1] && buf[i] > hi.median + 18) {
        var key = Math.round(i * binHz / 20) * 20; // gộp theo 20 Hz
        learning.hist[key] = (learning.hist[key] || 0) + (buf[i] - hi.median);
      }
    }
  }
  function finishLearn() {
    var L = learning; learning = null;
    var entries = Object.keys(L.hist).map(function (k) { return [+k, L.hist[k]]; }).sort(function (x, y) { return y[1] - x[1]; });
    var freqs = [];
    entries.forEach(function (e) {
      if (freqs.length < 3 && freqs.every(function (f) { return Math.abs(f - e[0]) > 120; })) freqs.push(e[0]);
    });
    if (L.frames >= 5 && freqs.length) {
      profile = { freqs: freqs, learnedAt: Date.now() };
      store.set('profile', profile);
      L.resolve({ ok: true, freqs: freqs });
    } else {
      L.resolve({ ok: false, frames: L.frames });
    }
  }

  root.Bell = Bell;
})(this);
