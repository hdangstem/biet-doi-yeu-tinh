/* Nhạc nền tự soạn, tổng hợp bằng WebAudio (không file, chạy offline, không bản quyền).
 * - 'menu': vui tươi, 112 BPM — chuông glockenspiel + bass gảy + lục lạc (màn mở đầu, bản đồ).
 * - 'game': êm dịu, 88 BPM — hộp nhạc rải hợp âm, nhỏ hơn (màn chơi: để bé tập trung, nghe rõ hiệu ứng).
 * Lên lịch trước bằng đồng hồ âm thanh (không theo khung hình) nên không lệch nhịp.
 * Nhạc đi qua Sfx.musicBus() (có âm lượng riêng + duck) và KHÔNG đánh dấu Sfx.busyUntil:
 * khi bật "rung chuông để chạy", app tắt nhạc ở màn chơi để micro không nghe nhầm.
 */
(function (root) {
  'use strict';
  var C = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // hợp âm: [gốc, quãng 3, quãng 5] (midi, quãng tám 4)
  function chord(name) {
    var minor = /m$/.test(name), root0 = C[name.replace(/m$/, '')] + 60;
    return [root0, root0 + (minor ? 3 : 4), root0 + 7];
  }

  var SONGS = {
    menu: {
      bpm: 112, gain: 0.9,
      chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'],
      // giai điệu: 8 nốt móc đơn / ô nhịp; 0 = nghỉ, -1 = ngân nốt trước
      melody: [
        76, 0, 79, 0, 76, 74, 72, 0,
        72, 0, 76, 0, 81, 0, 79, 0,
        77, 0, 76, 77, 81, 0, 77, 0,
        79, -1, -1, 77, 76, 0, 74, 0,
        76, 0, 79, 0, 84, 0, 79, 0,
        81, 0, 79, 76, 72, 0, 76, 0,
        74, 0, 77, 0, 81, 0, 79, 0,
        79, 0, 77, 0, 74, 0, 71, 0,
        72, 74, 76, 0, 77, 0, 81, 0,
        79, 0, 77, 76, 74, 0, 71, 0,
        76, 0, 79, 0, 83, 0, 79, 0,
        81, -1, -1, 0, 76, 0, 72, 0,
        77, 0, 81, 0, 84, 0, 81, 0,
        79, 0, 83, 0, 86, 0, 83, 0,
        84, -1, -1, 0, 79, 0, 76, 0,
        72, -1, -1, -1, 0, 0, 0, 0
      ],
      bells: true, bass: 'pluck', arp: false
    },
    game: {
      bpm: 88, gain: 0.55,
      chords: ['C', 'F', 'Am', 'G', 'C', 'F', 'Dm', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'C', 'C'],
      melody: [
        0, 0, 0, 0, 79, 0, 76, 0,
        77, -1, -1, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 76, 0, 72, 0,
        74, -1, -1, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 79, 0, 84, 0,
        81, -1, -1, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 77, 0, 74, 0,
        79, -1, -1, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 76, 0, 81, 0,
        77, -1, -1, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 79, 0, 76, 0,
        74, -1, -1, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 72, 0, 77, 0,
        79, -1, -1, 0, 74, 0, 71, 0,
        72, -1, -1, -1, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0
      ],
      bells: false, bass: 'soft', arp: true
    }
  };

  var current = null, enabled = true, timer = null;
  var step = 0, nextTime = 0, out = null, songGain = null;
  var LOOKAHEAD = 0.15, TICK_MS = 30;

  function voice(a, dest, f, t, dur, type, peak, attack) {
    var o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }
  // glockenspiel / hộp nhạc: sóng sin + bồi âm không hoà âm (âm sắc chuông kim loại nhỏ)
  function glock(a, dest, m, t, dur, k) {
    var f = mtof(m);
    voice(a, dest, f, t, dur, 'sine', 0.16 * k);
    voice(a, dest, f * 2.76, t, dur * 0.35, 'sine', 0.04 * k);
    voice(a, dest, f * 5.4, t, dur * 0.15, 'sine', 0.015 * k);
  }
  function jingle(a, dest, t, k) {
    var len = Math.floor(a.sampleRate * 0.09);
    var buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    var s = a.createBufferSource(); s.buffer = buf;
    var bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 7500; bp.Q.value = 1.2;
    var g = a.createGain(); g.gain.value = 0.05 * k;
    s.connect(bp); bp.connect(g); g.connect(dest); s.start(t);
  }

  function schedule(a, song, i, t) {
    var spb = 60 / song.bpm, e8 = spb / 2;
    var bar = Math.floor(i / 8) % song.chords.length, pos = i % 8;
    var ch = chord(song.chords[bar]);
    // giai điệu
    var m = song.melody[i % song.melody.length];
    if (m > 0) {
      var len = 1;
      while (song.melody[(i + len) % song.melody.length] === -1 && len < 8) len++;
      glock(a, songGain, m, t, Math.max(0.35, len * e8 * 1.6), song.arp ? 0.8 : 1);
    }
    // bass
    if (song.bass === 'pluck' && pos % 2 === 0) {
      var bm = (pos === 0 || pos === 4) ? ch[0] - 24 : ch[2] - 24;
      voice(a, songGain, mtof(bm), t, e8 * 1.8, 'triangle', 0.16, 0.005);
    } else if (song.bass === 'soft' && pos === 0) {
      voice(a, songGain, mtof(ch[0] - 24), t, spb * 3.6, 'sine', 0.13, 0.08);
    }
    // hợp âm đệm: menu = chặt nhẹ ở phách 2, 4; game = rải hộp nhạc
    if (song.arp) {
      var pat = [0, 1, 2, 1, 0 + 12, 1, 2, 1];
      var note = ch[pat[pos] % 3] + (pat[pos] >= 12 ? 12 : 0) + 12;
      glock(a, songGain, note, t, e8 * 2.2, 0.35);
    } else if (pos === 2 || pos === 6) {
      ch.forEach(function (n) { voice(a, songGain, mtof(n), t, e8 * 1.2, 'triangle', 0.035, 0.01); });
    }
    if (song.bells) jingle(a, songGain, t, (pos === 2 || pos === 6) ? 1 : 0.5);
  }

  function tick() {
    var a = Sfx.context(); if (!a || !current) return;
    var song = SONGS[current], e8 = 60 / song.bpm / 2;
    while (nextTime < a.currentTime + LOOKAHEAD) {
      schedule(a, song, step, nextTime);
      step = (step + 1) % (song.chords.length * 8);
      nextTime += e8;
    }
  }

  function stopNow(fade) {
    if (timer) { clearInterval(timer); timer = null; }
    if (songGain) {
      var a = Sfx.context(), g = songGain;
      g.gain.cancelScheduledValues(a.currentTime);
      g.gain.setValueAtTime(g.gain.value, a.currentTime);
      g.gain.linearRampToValueAtTime(0.0001, a.currentTime + (fade || 0.6));
      setTimeout(function () { try { g.disconnect(); } catch (e) { /* đã ngắt */ } }, (fade || 0.6) * 1000 + 200);
      songGain = null;
    }
  }

  var Music = {
    /** Chọn bài: 'menu' | 'game' | null (tắt). Gọi lại cùng bài thì không phát lại từ đầu. */
    play: function (name) {
      var want = enabled ? name : null;
      if (want === current && (timer || !want)) return;
      stopNow(0.8);
      current = want;
      if (!want) return;
      var a = Sfx.context(); if (!a) return;
      out = Sfx.musicBus();
      songGain = a.createGain();
      songGain.gain.setValueAtTime(0.0001, a.currentTime);
      songGain.gain.linearRampToValueAtTime(SONGS[want].gain, a.currentTime + 1.2);
      songGain.connect(out);
      step = 0; nextTime = a.currentTime + 0.1;
      tick();
      timer = setInterval(tick, TICK_MS);
    },
    setEnabled: function (on) {
      enabled = on;
      if (!on) { stopNow(0.4); current = null; }
    },
    current: function () { return current; },
    songs: SONGS
  };
  root.Music = Music;
})(this);
