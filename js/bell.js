/* Nghe tiếng chuông thật qua micro để bắt đầu chạy (giống phím Space).
 * Âm thanh chỉ phân tích trong bộ nhớ, không ghi lại, không gửi đi đâu.
 *
 * Nhận biết chuông:
 *  - Chuông cầm tay / chuông lắc có các đỉnh phổ hẹp, rất nổi ở dải 1,2–8 kHz và ngân lâu.
 *  - Giọng nói/hát của trẻ: năng lượng chủ yếu dưới 1 kHz, đỉnh rộng; tiếng vỗ tay: phổ phẳng, rất ngắn.
 *  - "Dạy chuông": cô rung chuông vài lần, app nhớ các tần số đặc trưng của đúng cái chuông đó
 *    -> sau đó chỉ nhận âm có đỉnh ở các tần số ấy (khó nhầm hơn nhiều).
 *  - Tạm điếc khi chính game đang phát âm thanh (chuông của game không tự kích hoạt).
 *  - Micro yếu (TV, micro xa): ngoài "đỉnh nổi trên nền phổ" còn dùng "độ nhô so với chính nền phòng":
 *    mỗi ô tần số có mức nền riêng theo dõi chậm; chuông làm vài dải hẹp (~120 Hz) ở 1,2–8 kHz nhô lên
 *    so với nền của chúng, trong khi các dải khác đứng yên -> bắt được cả tiếng chuông nhỏ hơn nền ồn chung.
 *  - "Vân tay phổ" (sau khi dạy chuông): chia 300–9000 Hz thành 24 dải, ghi lại hình dạng "phần nhô so với nền"
 *    của đúng cái chuông đó qua đúng micro đó (kể cả micro TV méo/cắt dải cao). Khi nghe: tính tương quan
 *    giữa hình dạng hiện tại và vân tay + độ nhô trung bình ở các dải của chuông. Không cần đỉnh nổi rõ.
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
  var SUB_HZ = 120;                     // bề rộng dải con khi so với nền
  var GAP_FRAMES = 2;                   // chuông lắc ngắt quãng: cho phép hụt 2 khung liên tiếp
  var FP_LO = 300, FP_HI = 9000, FP_N = 24; // dải "vân tay phổ"

  var ctx = null, analyser = null, srcNode = null, stream = null, timer = null;
  var buf = null, pw = null, baseDb = null, binHz = 0;
  var fpBands = null, fpNow = null, fpBase = null, fpEx = null; // vân tay: dải [a,b], mức hiện tại, nền, phần nhô (làm mượt)
  var deviceId = store.get('device', '');
  var trackInfo = null;
  var profile = store.get('profile', null); // { freqs: [Hz...] }
  var sensitivity = store.get('sensitivity', 0.5); // 0..1
  var floorDb = -90;       // mức nền (đỉnh dải cao) theo dõi chậm
  var streakMs = 0, streakBin = -1, missFrames = 0, likeMs = 0, lastTrigger = 0;
  var TPL_WIN = 20, TPL_NEED = 8;     // vân tay: trong 20 khung gần nhất (0,4 s) có ≥ 8 khung khớp
  var tplHist = [];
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
    profile: function () { return profile ? (profile.freqs && profile.freqs.length ? profile.freqs : profile.showFreqs || []) : []; },
    hasFingerprint: function () { return !!(profile && profile.tpl); },
    hasProfile: function () { return !!(profile && ((profile.freqs && profile.freqs.length) || profile.tpl)); },
    clearProfile: function () { profile = null; store.set('profile', null); },
    learn: learn,
    meter: function () { return meter; },
    resume: function () { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    getDevice: function () { return deviceId; },
    setDevice: setDevice,
    listDevices: listDevices,
    trackInfo: function () { return trackInfo; }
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
      pw = new Float64Array(buf.length);
      baseDb = null;
      binHz = ctx.sampleRate / analyser.fftSize;
      fpBands = [];
      for (var n = 0; n < FP_N; n++) {
        var f0 = FP_LO * Math.pow(FP_HI / FP_LO, n / FP_N), f1 = FP_LO * Math.pow(FP_HI / FP_LO, (n + 1) / FP_N);
        var a = Math.max(1, Math.floor(f0 / binHz)), b = Math.max(a, Math.min(buf.length - 1, Math.ceil(f1 / binHz) - 1));
        fpBands.push({ a: a, b: b, hz: Math.round(Math.sqrt(f0 * f1)), ok: f1 < ctx.sampleRate * 0.46 });
      }
      fpNow = new Float64Array(FP_N); fpBase = null; fpEx = new Float64Array(FP_N);
    }
    return ctx;
  }

  function start() {
    if (timer) return Promise.resolve();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('Trình duyệt không hỗ trợ micro'));
    var audio = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 };
    var want = deviceId;
    if (want) audio.deviceId = { exact: want };
    return navigator.mediaDevices.getUserMedia({ audio: audio, video: false }).catch(function (err) {
      if (!want) throw err;
      delete audio.deviceId;           // micro đã chọn không còn -> dùng micro mặc định
      return navigator.mediaDevices.getUserMedia({ audio: audio, video: false });
    }).then(function (s) {
      stream = s;
      var tr = s.getAudioTracks()[0], st = tr && tr.getSettings ? tr.getSettings() : {};
      trackInfo = { label: tr ? tr.label : '', deviceId: st.deviceId || '', sampleRate: st.sampleRate || 0 };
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
    trackInfo = null;
    Bell.enabled = false;
  }
  function setDevice(id) {
    deviceId = id || ''; store.set('device', deviceId);
    if (!stream) return Promise.resolve();
    stop();
    return start();
  }
  function listDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return Promise.resolve([]);
    return navigator.mediaDevices.enumerateDevices().then(function (ds) {
      return ds.filter(function (d) { return d.kind === 'audioinput'; });
    });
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

  /** So với nền riêng của từng ô tần số: chia [lo,hi] thành dải con ~120 Hz,
   *  trả về độ nhô lớn nhất, độ nhô trung vị (nhô "chung" — đổi âm lượng, tiếng xì xào) và vị trí. */
  function liftStats(lo, hi) {
    var a = Math.max(1, Math.floor(lo / binHz)), b = Math.min(buf.length - 1, Math.ceil(hi / binHz));
    var w = Math.max(2, Math.round(SUB_HZ / binHz)), lifts = [], best = -Infinity, bestBin = a, sp = 0, sb = 0;
    for (var s = a; s + w - 1 <= b; s += w) {
      var p = 0, q = 0;
      for (var i = s; i < s + w; i++) { p += pw[i]; q += Math.pow(10, baseDb[i] / 10); }
      sp += p; sb += q;
      var L = 10 * Math.log10((p + 1e-30) / (q + 1e-30));
      lifts.push(L);
      if (L > best) { best = L; bestBin = s + (w >> 1); }
    }
    lifts.sort(function (x, y) { return x - y; });
    return { max: best, median: lifts[lifts.length >> 1], bin: bestBin, total: 10 * Math.log10((sp + 1e-30) / (sb + 1e-30)) };
  }
  /** Độ nhô (so với nền riêng) lớn nhất quanh tần số f. */
  function liftAt(f) {
    var c = Math.round(f / binHz), w = Math.max(2, Math.round(f * 0.012 / binHz)), best = -Infinity;
    for (var i = c - w; i <= c + w; i++) if (i > 0 && i < buf.length && buf[i] - baseDb[i] > best) best = buf[i] - baseDb[i];
    return best;
  }

  function median(arr) { var v = Array.prototype.slice.call(arr).sort(function (x, y) { return x - y; }); return v[v.length >> 1]; }
  /** Cập nhật mức từng dải vân tay; trả về phần nhô so với nền đã trừ trung vị (bỏ thay đổi âm lượng chung). */
  function fpUpdate() {
    var n, x = [];
    for (n = 0; n < FP_N; n++) {
      // mức đỉnh của dải (không lấy trung bình: chuông là các vạch hẹp, trung bình sẽ làm loãng)
      var B = fpBands[n], p = 0;
      for (var i = B.a; i <= B.b; i++) if (pw[i] > p) p = pw[i];
      fpNow[n] = 10 * Math.log10(p + 1e-30);
    }
    if (!fpBase) fpBase = Float64Array.from(fpNow);
    // làm mượt ~0,15 s: chuông lắc kêu liên tục nên cộng dồn, vỗ tay/tiếng gõ chớp nhoáng bị pha loãng
    for (n = 0; n < FP_N; n++) fpEx[n] = fpEx[n] * 0.85 + (fpNow[n] - fpBase[n]) * 0.15;
    var valid = [];
    for (n = 0; n < FP_N; n++) if (fpBands[n].ok) valid.push(fpEx[n]);
    var m = median(valid);
    for (n = 0; n < FP_N; n++) x.push(fpBands[n].ok ? fpEx[n] - m : 0);
    return x;
  }
  /** So hình dạng hiện tại với vân tay: r = tương quan (−1..1), lift = độ nhô trung bình ở các dải của chuông (dB). */
  function fpMatch(x, tpl) {
    var n, idx = [], mx = 0, mt = 0;
    for (n = 0; n < FP_N; n++) if (fpBands[n].ok && tpl[n] !== null && tpl[n] !== undefined) idx.push(n);
    if (idx.length < 4) return { r: 0, lift: 0 };
    idx.forEach(function (k) { mx += x[k]; mt += tpl[k]; });
    mx /= idx.length; mt /= idx.length;
    var sxy = 0, sxx = 0, syy = 0, sw = 0, swx = 0;
    idx.forEach(function (k) {
      var dx = x[k] - mx, dy = tpl[k] - mt;
      sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
      var w = Math.max(0, tpl[k]); sw += w; swx += w * x[k];
    });
    return { r: sxy / Math.sqrt(sxx * syy + 1e-9), lift: sw > 0 ? swx / sw : 0 };
  }

  /** Độ nhô trung bình (có trọng số) của chính vân tay — cùng cách tính với fpMatch().lift. */
  function tplStrength(tpl) {
    var sw = 0, swx = 0;
    for (var n = 0; n < FP_N; n++) if (tpl[n] > 0) { sw += tpl[n]; swx += tpl[n] * tpl[n]; }
    return sw > 0 ? swx / sw : 0;
  }

  function tick() {
    if (!analyser) return;
    analyser.getFloatFrequencyData(buf);
    var now = performance.now(), i;
    for (i = 0; i < buf.length; i++) {
      if (!(buf[i] > -160)) buf[i] = -160;   // im lặng tuyệt đối trả về -Infinity
      pw[i] = Math.pow(10, buf[i] / 10);
    }
    if (!baseDb) baseDb = Float32Array.from(buf);
    var fx = fpUpdate();
    var tpl = profile && profile.tpl, fm = tpl ? fpMatch(fx, tpl) : null;
    var hl = liftStats(BAND_LO, BAND_HI);
    var ll = liftStats(LOW_LO, LOW_HI);
    var tonal = hl.max - Math.max(0, hl.median); // vài dải hẹp nhô lên, phần còn lại đứng yên
    var needLift = 15 - sensitivity * 9;          // 15..6 dB
    var hi = bandStats(BAND_LO, BAND_HI);
    var lo = bandStats(LOW_LO, LOW_HI);
    var prom = hi.peak - hi.median;           // đỉnh hẹp nổi lên khỏi nền dải cao
    var above = hi.peak - floorDb;            // to hơn mức nền phòng
    var hfVsLf = hi.power - lo.power;         // chuông: dải cao không thua dải giọng nói

    // ngưỡng theo độ nhạy (0 = khó kích hoạt, 1 = rất nhạy)
    var needProm = 34 - sensitivity * 14;     // 34..20 dB
    var needAbove = 24 - sensitivity * 12;    // 24..12 dB

    // dải giọng nói nhô lên nhiều hơn -> giọng nói/hát/vỗ tay chứ không phải chuông
    var notVoice = tonal > ll.max + 3;

    var bellLike, byLift = false, byTpl = false;
    if (fm) {
      // vân tay: hình dạng giống + có nhô thật ở các dải của chuông
      // r 0,8..0,5; độ nhô cần = 70%..20% độ nhô của chính chuông lúc dạy (tối thiểu 1 dB)
      var needTpl = Math.max(1, tplStrength(tpl) * (0.7 - sensitivity * 0.5));
      byTpl = fm.r > 0.8 - sensitivity * 0.3 && fm.lift > needTpl;
      bellLike = byTpl;
      if (profile.freqs && profile.freqs.length && !bellLike) {
        var h2 = 0;
        profile.freqs.forEach(function (f) { if (prominenceAt(f) > needProm - 6) h2++; });
        bellLike = h2 >= Math.min(2, profile.freqs.length) && above > needAbove;   // chuông to, rõ: như trước
      }
    } else if (Bell.hasProfile()) {
      var hits = 0;
      profile.freqs.forEach(function (f) { if (prominenceAt(f) > needProm - 6 || liftAt(f) > needLift + 4) hits++; });
      var byProm = above > needAbove;
      byLift = tonal > needLift && notVoice;
      bellLike = hits >= Math.min(2, profile.freqs.length) && (byProm || byLift);
    } else {
      byLift = tonal > needLift && notVoice;
      bellLike = (prom > needProm && above > needAbove && hfVsLf > -8) || byLift;
    }
    likeMs = bellLike ? likeMs + FRAME_MS : 0;

    // theo dõi mức nền chậm (chỉ khi không có chuông)
    // (vẫn thích nghi rất chậm khi đang "giống chuông" để tiếng rít đều — quạt, máy chiếu — không kích hoạt mãi)
    if (!bellLike) floorDb = floorDb * 0.98 + hi.peak * 0.02;
    else floorDb = floorDb * 0.996 + hi.peak * 0.004;
    // nền riêng từng ô: theo kịp nhanh khi yên; khi "giống chuông" thì gần như đứng yên,
    // trừ khi âm kéo dài đều quá ~1 giây (chuông thật tắt dần / lắc từng hồi, tiếng rít thì không)
    var k = learning ? 0 : !bellLike ? 0.03 : likeMs > 1000 ? 0.05 : 0.003;   // đang dạy: giữ nguyên nền
    for (i = 0; i < buf.length; i++) baseDb[i] += (buf[i] - baseDb[i]) * k;
    // nền vân tay: tăng chậm (~2,5 s) để tiếng chuông nhỏ không bị "nuốt" vào nền trước khi kịp nhận,
    // hạ nhanh để đuôi tiếng chuông trước không làm nền cao lên (bám theo lúc phòng yên nhất)
    // (lắc chuông thường kéo dài 1–2 s; chỉ âm "giống chuông" đều quá 2 s — quạt, máy chiếu — mới được nuốt vào nền)
    var kf = learning ? 0 : !bellLike ? 0.008 : likeMs > 2000 ? 0.1 : 0.002;
    // 3 s sau khi nghe thấy chuông: đuôi tiếng chuông còn ngân, không cho nền tăng theo
    if (now - lastTrigger < 3000 && likeMs <= 2000) kf = 0;
    for (i = 0; i < FP_N; i++) {
      var dv = fpNow[i] - fpBase[i];
      fpBase[i] += dv * (dv < 0 && !learning ? Math.max(kf, 0.05) : kf);
    }

    if (learning) collectLearn(hi, prom, above, tonal, notVoice, fx);

    // vân tay: đếm khung khớp trong cửa sổ trượt 0,4 s (chuông nhỏ làm độ giống dao động quanh ngưỡng,
    // đòi liên tục sẽ hay đứt chuỗi); vỗ tay/gõ quá ngắn để đủ 8 khung. Nhánh chuông to vẫn dùng chuỗi liên tục.
    var tplCnt = 0;
    if (fm) {
      tplHist.push(byTpl ? 1 : 0);
      if (tplHist.length > TPL_WIN) tplHist.shift();
      tplHist.forEach(function (v) { tplCnt += v; });
    } else tplHist.length = 0;
    var streakLike = bellLike && !byTpl;

    var stable = byLift || streakBin < 0 || Math.abs(hi.peakBin - streakBin) <= Math.max(3, streakBin * 0.02) || Bell.hasProfile();
    if (streakLike && stable) { streakMs += FRAME_MS; missFrames = 0; if (streakBin < 0) streakBin = hi.peakBin; }
    else if (streakMs > 0 && ++missFrames <= GAP_FRAMES) { /* hụt ngắn — giữ chuỗi */ }
    else { streakMs = 0; streakBin = -1; missFrames = 0; }

    var score = Math.min(1, Math.max(streakMs / NEED_MS, tplCnt / TPL_NEED));
    meter = {
      level: Math.max(0, Math.min(1, Math.max((above + 10) / 50, tonal / 30))), score: score,
      peakHz: Math.round((byLift ? hl.bin : hi.peakBin) * binHz), prom: prom, above: above,
      lift: tonal, voice: ll.max, need: needLift,
      match: fm ? fm.r : null, matchLift: fm ? fm.lift : null, matchNeed: fm ? needTpl : null
    };
    if (Bell.onMeter) Bell.onMeter(meter);

    var muted = now < muteUntil || (root.speechSynthesis && root.speechSynthesis.speaking) || (root.Sfx && root.Sfx.busyUntil && now < root.Sfx.busyUntil);
    if ((streakMs >= NEED_MS || tplCnt >= TPL_NEED) && !muted && now - lastTrigger > COOLDOWN_MS && !learning) {
      lastTrigger = now;
      streakMs = 0; streakBin = -1; tplHist.length = 0;
      if (Bell.onRing) Bell.onRing();
    }
  }

  // ---------- Dạy chuông ----------
  function learn(ms) {
    if (!timer) return Promise.reject(new Error('Micro chưa bật'));
    return new Promise(function (resolve) {
      learning = { hist: {}, frames: 0, fp: [], resolve: resolve };
      setTimeout(finishLearn, ms || 4000);
    });
  }
  function collectLearn(hi, prom, above, tonal, notVoice, fx) {
    // vân tay: giữ mọi khung, lúc kết thúc lấy nửa khung nhô nhiều nhất
    var mx = -Infinity;
    for (var n = 0; n < FP_N; n++) if (fpBands[n].ok && fx[n] > mx) mx = fx[n];
    learning.fp.push({ x: fx.slice(), score: mx });
    var loud = prom >= 18 && above >= 10;
    var weak = !loud && tonal >= 7 && notVoice;   // micro yếu: so với nền riêng từng ô
    if (!loud && !weak) return;
    learning.frames++;
    // ghi lại các đỉnh nổi trong dải cao
    var a = Math.floor(BAND_LO / binHz), b = Math.ceil(BAND_HI / binHz);
    for (var i = a + 1; i < b; i++) {
      if (buf[i] <= buf[i - 1] || buf[i] < buf[i + 1]) continue;
      var v = loud ? buf[i] - hi.median : buf[i] - baseDb[i];
      if (v > (loud ? 18 : 8)) {
        var key = Math.round(i * binHz / 20) * 20; // gộp theo 20 Hz
        learning.hist[key] = (learning.hist[key] || 0) + v;
      }
    }
  }
  /** Vân tay = trung bình nửa số khung "nhô" nhiều nhất trong lúc dạy (tiếng ồn tự triệt tiêu, chuông cộng dồn). */
  function buildTemplate(L) {
    var fr = L.fp.slice().sort(function (p, q) { return q.score - p.score; });
    fr = fr.slice(0, Math.max(10, fr.length >> 1));
    if (fr.length < 10) return null;
    var tpl = [], n;
    for (n = 0; n < FP_N; n++) {
      if (!fpBands[n].ok) { tpl.push(null); continue; }
      var sum = 0;
      fr.forEach(function (f) { sum += f.x[n]; });
      tpl.push(Math.round(sum / fr.length * 10) / 10);
    }
    var vals = tpl.filter(function (v) { return v !== null; });
    var top = Math.max.apply(null, vals);
    L.tplPeak = top - median(vals);
    if (L.tplPeak < 2) return null;   // không nghe thấy gì khác nền
    return tpl;
  }
  function finishLearn() {
    var L = learning; learning = null;
    var tpl = buildTemplate(L);
    var entries = Object.keys(L.hist).map(function (k) { return [+k, L.hist[k]]; }).sort(function (x, y) { return y[1] - x[1]; });
    var freqs = [];
    entries.forEach(function (e) {
      if (freqs.length < 3 && freqs.every(function (f) { return Math.abs(f - e[0]) > 120; })) freqs.push(e[0]);
    });
    if (tpl) {
      // tần số hiển thị: dải nhô nhiều nhất của vân tay (nếu không có đỉnh nổi rõ)
      if (!(L.frames >= 5 && freqs.length)) {
        freqs = [];
        tpl.map(function (v, n) { return [v, n]; }).filter(function (e) { return e[0] !== null; })
          .sort(function (p, q) { return q[0] - p[0]; }).slice(0, 3).forEach(function (e) { freqs.push(fpBands[e[1]].hz); });
        profile = { tpl: tpl, freqs: [], showFreqs: freqs, learnedAt: Date.now() };
      } else profile = { tpl: tpl, freqs: freqs, learnedAt: Date.now() };
      store.set('profile', profile);
      L.resolve({ ok: true, freqs: freqs, tpl: tpl });
    } else if (L.frames >= 5 && freqs.length) {
      profile = { freqs: freqs, learnedAt: Date.now() };
      store.set('profile', profile);
      L.resolve({ ok: true, freqs: freqs });
    } else {
      L.resolve({ ok: false, frames: L.frames, tplPeak: L.tplPeak });
    }
  }

  root.Bell = Bell;
})(this);
