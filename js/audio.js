/* Âm thanh tổng hợp bằng WebAudio (không cần file, chạy offline) + giọng đọc của trình duyệt.
 * Sơ đồ trộn:  sfxBus ─┐
 *              musicBus → duck ─┴→ master → loa
 * Thanh âm lượng giáo viên = master; nhạc nền có âm lượng riêng (musicBus); duck hạ nhạc khi có tiếng lớn.
 */
(function (root) {
  'use strict';
  var ctx = null, master = null, sfxBus = null, musicBus = null, duckBus = null;
  var volume = 0.7, musicVolume = 0.5;
  var voiceOn = true;

  // Thanh trượt 0..1 -> độ lợi: bình phương để thay đổi nghe đều trên cả hành trình thanh trượt
  function sliderGain(v) { v = Math.max(0, Math.min(1, v)); return v * v; }

  function ac() {
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = sliderGain(volume);
      // bộ nén nhẹ ở master: chống vỡ tiếng khi nhiều âm chồng nhau (lưới an toàn, không thay cho trộn)
      var limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6; limiter.knee.value = 6; limiter.ratio.value = 8;
      limiter.attack.value = 0.003; limiter.release.value = 0.2;
      master.connect(limiter); limiter.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master);
      duckBus = ctx.createGain(); duckBus.gain.value = 1; duckBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = sliderGain(musicVolume); musicBus.connect(duckBus);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function markBusy(endSec) {
    // báo cho bộ nghe chuông biết game đang phát tiếng (tránh tự kích hoạt)
    if (root.Sfx) root.Sfx.busyUntil = Math.max(root.Sfx.busyUntil || 0, performance.now() + endSec * 1000 + 500);
  }
  /** Hạ nhạc nền trong `dur` giây (tiếng giao quà, thắng, sai...). Tween trên bus riêng nên không đè thanh âm lượng nhạc. */
  function duck(dur, depth) {
    var a = ac(); if (!a) return;
    var t = a.currentTime, g = duckBus.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(depth || 0.3, t + 0.06);
    g.setValueAtTime(depth || 0.3, t + dur);
    g.linearRampToValueAtTime(1, t + dur + 0.45);
  }
  // biến thiên nhỏ cho âm lặp lại (tránh tiếng "máy" khi xe đi nhiều bước)
  function vary(f, cents) { return f * Math.pow(2, ((Math.random() * 2 - 1) * (cents || 30)) / 1200); }

  function tone(freq, start, dur, type, gain, slideTo, bus) {
    var a = ac(); if (!a) return;
    var t0 = a.currentTime + start;
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.3, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(bus || sfxBus);
    o.start(t0); o.stop(t0 + dur + 0.05);
    markBusy(start + dur);
  }
  function noise(start, dur, gain, hp, bus) {
    var a = ac(); if (!a) return;
    var t0 = a.currentTime + start;
    var len = Math.max(1, Math.floor(a.sampleRate * dur));
    var buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = a.createBufferSource(); s.buffer = buf;
    var f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 5000;
    var g = a.createGain(); g.gain.value = gain || 0.1;
    s.connect(f); f.connect(g); g.connect(bus || sfxBus);
    s.start(t0);
    markBusy(start + dur);
  }
  function bell(f, start, gain) {
    var k = gain || 1;
    tone(f, start, 1.2, 'sine', 0.25 * k);
    tone(f * 2.76, start, 0.5, 'sine', 0.08 * k);
    tone(f * 5.4, start, 0.25, 'sine', 0.04 * k);
  }
  var stepFlip = false;

  var Sfx = {
    // tiếng vó tuần lộc: hai nhịp "lóc cóc" xen kẽ, cao độ dao động nhẹ + lục lạc khẽ
    step: function () {
      stepFlip = !stepFlip;
      var f = vary(stepFlip ? 720 : 620);
      tone(f, 0, 0.09, 'triangle', 0.09, f * 0.7);
      noise(0.01, 0.12, 0.035, 6500);
    },
    slide: function () { tone(900, 0, 0.35, 'sine', 0.08, 1500); noise(0, 0.35, 0.03, 3000); },
    bell: function () { bell(1318, 0); bell(1760, 0.12); },
    deliver: function () { duck(1.2); tone(500, 0, 0.25, 'sine', 0.08, 1100); bell(1046, 0.2); bell(1318, 0.32); bell(1568, 0.44); },
    candy: function () { tone(1568, 0, 0.12, 'square', 0.05); tone(2093, 0.08, 0.18, 'square', 0.05); tone(2637, 0.16, 0.2, 'sine', 0.06); },
    oops: function () { duck(0.9); tone(520, 0, 0.18, 'triangle', 0.22, 330); tone(390, 0.18, 0.3, 'triangle', 0.2, 260); },
    bonk: function () { tone(180, 0, 0.18, 'sine', 0.3, 90); noise(0, 0.08, 0.06, 1500); },
    drop: function () { duck(0.9); tone(1200, 0, 0.5, 'sine', 0.12, 300); tone(160, 0.48, 0.15, 'triangle', 0.15); noise(0.48, 0.15, 0.05, 2000); },
    win: function () { duck(2.6, 0.15); [784, 988, 1175, 1568].forEach(function (f, i) { bell(f, i * 0.14); }); noise(0, 0.9, 0.04, 7000); },
    star: function (i) { var f = [1046, 1318, 1568][i] || 1568; bell(f, 0, 0.9); tone(f * 2, 0.02, 0.3, 'sine', 0.05); },
    lock: function () { tone(1400, 0, 0.08, 'square', 0.05); tone(1000, 0.06, 0.12, 'square', 0.05); noise(0, 0.1, 0.04, 4000); },
    thaw: function () { tone(500, 0, 0.3, 'sine', 0.08, 1000); },
    add: function () { var f = vary(880, 20); tone(f, 0, 0.08, 'triangle', 0.08); tone(f * 1.5, 0.05, 0.1, 'sine', 0.05); },
    pop: function () { tone(vary(660, 40), 0, 0.09, 'sine', 0.12, 1200); },
    whoosh: function () { noise(0, 0.4, 0.06, 1200); tone(300, 0, 0.35, 'sine', 0.04, 900); },
    setVolume: function (v) { volume = v; if (master) master.gain.value = sliderGain(v); },
    setMusicVolume: function (v) { musicVolume = v; if (musicBus) musicBus.gain.value = sliderGain(v); },
    unlock: function () { ac(); },
    // cho mô-đun nhạc nền
    context: function () { return ac(); },
    musicBus: function () { ac(); return musicBus; },
    duck: duck
  };

  // Giọng đọc: chỉ đọc khi có giọng tiếng Việt (tránh giọng tiếng Anh đọc sai).
  var viVoice = null;
  function pickVoice() {
    if (!root.speechSynthesis) return;
    var vs = root.speechSynthesis.getVoices();
    viVoice = vs.filter(function (v) { return /^vi/i.test(v.lang); })[0] || null;
  }
  if (root.speechSynthesis) {
    pickVoice();
    root.speechSynthesis.onvoiceschanged = pickVoice;
  }
  var Voice = {
    say: function (text) {
      if (!voiceOn || !root.speechSynthesis || !viVoice || !text) return;
      root.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.voice = viVoice; u.lang = viVoice.lang; u.rate = 0.9; u.pitch = 1.15;
      duck(Math.min(6, 0.5 + text.length * 0.07), 0.25); // nhạc nhỏ lại khi Bà Noel nói
      root.speechSynthesis.speak(u);
    },
    setOn: function (on) { voiceOn = on; if (!on && root.speechSynthesis) root.speechSynthesis.cancel(); },
    available: function () { return !!viVoice; }
  };

  root.Sfx = Sfx;
  root.Voice = Voice;
})(this);
