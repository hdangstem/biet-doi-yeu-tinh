/* Biệt Đội Yêu Tinh — Trình dịch + Bộ mô phỏng + Bộ giải
 * Không phụ thuộc DOM/camera: chạy được cả trong trình duyệt lẫn Node (để test).
 * Toạ độ: col tăng sang phải, row tăng xuống dưới, (0,0) là góc trên trái.
 */
(function (root) {
  'use strict';

  var DIRS = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0]
  };
  var BLOCKING = { tree: true, snowpile: true, snowman: true };

  // Thông tin thẻ lệnh. Thẻ Vòng Nguyệt Quế / Túi Quà để sẵn cho giai đoạn sau.
  var CARDS = {
    up: { kind: 'move', dir: 'up' },
    down: { kind: 'move', dir: 'down' },
    left: { kind: 'move', dir: 'left' },
    right: { kind: 'move', dir: 'right' },
    chimney: { kind: 'chimney' },
    repeat2: { kind: 'repeat', times: 2 },
    repeat3: { kind: 'repeat', times: 3 }
  };

  function key(c, r) { return c + ',' + r; }

  /** Chuẩn hoá dữ liệu màn thành dạng tra cứu nhanh. */
  function prepareLevel(level) {
    var tiles = {};
    (level.tiles || []).forEach(function (t) { tiles[key(t.col, t.row)] = t; });
    var deliver = (level.goals && level.goals.deliver) || [];
    var endAt = (level.goals && level.goals.endAt) || null;
    var collect = (level.stars && level.stars.collect) || [];
    return {
      src: level,
      cols: level.grid.cols,
      rows: level.grid.rows,
      start: level.start,
      tiles: tiles,
      deliver: deliver.map(function (d) { return key(d[0], d[1]); }),
      endAt: endAt ? key(endAt[0], endAt[1]) : null,
      candies: collect.map(function (d) { return key(d[0], d[1]); })
        .concat((level.tiles || []).filter(function (t) { return t.type === 'candy'; })
          .map(function (t) { return key(t.col, t.row); }))
        .filter(function (v, i, a) { return a.indexOf(v) === i; })
    };
  }

  function inGrid(L, c, r) { return c >= 0 && r >= 0 && c < L.cols && r < L.rows; }
  function tileAt(L, c, r) { return L.tiles[key(c, r)] || null; }
  function isBlocked(L, c, r) { var t = tileAt(L, c, r); return !!(t && BLOCKING[t.type]); }

  /**
   * Trình dịch: danh sách thẻ -> danh sách bước.
   * Mỗi bước nhớ chỉ số thẻ gốc để báo lỗi đúng "bạn thứ mấy".
   */
  function compile(cards) {
    var steps = [];
    var problems = [];
    for (var i = 0; i < cards.length; i++) {
      var info = CARDS[cards[i]];
      if (!info) { problems.push({ cardIndex: i, reason: 'unknown' }); continue; }
      if (info.kind === 'repeat') {
        var next = CARDS[cards[i + 1]];
        if (!next || next.kind === 'repeat') { problems.push({ cardIndex: i, reason: 'repeat-alone' }); continue; }
        for (var k = 0; k < info.times; k++) steps.push(stepFor(cards[i + 1], i + 1, i));
        i++; // thẻ sau đã được dùng
        continue;
      }
      steps.push(stepFor(cards[i], i, null));
    }
    return { steps: steps, problems: problems };
  }
  function stepFor(card, cardIndex, viaIndex) {
    var info = CARDS[card];
    if (info.kind === 'move') return { type: 'move', dir: info.dir, cardIndex: cardIndex, via: viaIndex };
    return { type: 'chimney', cardIndex: cardIndex, via: viaIndex };
  }

  /** Thử đi một bước từ (c,r) theo dir; xử lý vũng băng. */
  function tryMove(L, c, r, dir) {
    var d = DIRS[dir];
    var nc = c + d[0], nr = r + d[1];
    if (!inGrid(L, nc, nr)) return { ok: false, kind: 'edge', at: [nc, nr] };
    if (isBlocked(L, nc, nr)) return { ok: false, kind: 'obstacle', at: [nc, nr], obstacle: tileAt(L, nc, nr).type };
    var path = [[nc, nr]];
    var t = tileAt(L, nc, nr);
    if (t && t.type === 'ice') {
      // Trượt thêm 1 ô cùng hướng nếu được; nếu bị chặn thì đứng lại trên băng.
      var sc = nc + d[0], sr = nr + d[1];
      if (inGrid(L, sc, sr) && !isBlocked(L, sc, sr)) path.push([sc, sr]);
    }
    var last = path[path.length - 1];
    return { ok: true, c: last[0], r: last[1], path: path };
  }

  /**
   * Chạy chương trình. Trả về danh sách sự kiện để hoạt hoạ và kết quả.
   * Kết quả "sai" chỉ được xác định bằng kết quả chạy:
   *   crash (đâm vật cản) / edge (ra khỏi lưới) / incomplete (hết thẻ chưa xong).
   */
  function run(level, cards) {
    var L = prepareLevel(level);
    var prog = compile(cards);
    var c = L.start.col, r = L.start.row, facing = L.start.facing || 'right';
    var delivered = {}, candies = {}, events = [];
    var result = null;

    for (var s = 0; s < prog.steps.length; s++) {
      var st = prog.steps[s];
      if (st.type === 'move') {
        var m = tryMove(L, c, r, st.dir);
        facing = st.dir;
        if (!m.ok) {
          events.push({ type: 'crash', kind: m.kind, from: [c, r], toward: m.at, dir: st.dir, obstacle: m.obstacle, cardIndex: st.cardIndex, step: s });
          result = { status: m.kind === 'edge' ? 'edge' : 'crash', cardIndex: st.cardIndex, pos: [c, r], facing: facing };
          break;
        }
        var from = [c, r];
        m.path.forEach(function (p, idx) {
          events.push({ type: 'move', from: idx === 0 ? from : m.path[idx - 1], to: p, dir: st.dir, slide: idx > 0, cardIndex: st.cardIndex, step: s });
        });
        c = m.c; r = m.r;
        var k = key(c, r);
        if (L.candies.indexOf(k) >= 0 && !candies[k]) {
          candies[k] = true;
          events.push({ type: 'collect', at: [c, r], cardIndex: st.cardIndex, step: s });
        }
      } else if (st.type === 'chimney') {
        var kk = key(c, r);
        var t = tileAt(L, c, r);
        if (t && t.type === 'house' && L.deliver.indexOf(kk) >= 0 && !delivered[kk]) {
          delivered[kk] = true;
          events.push({ type: 'deliver', at: [c, r], resident: t.resident, cardIndex: st.cardIndex, step: s });
        } else {
          // Quà rơi xuống tuyết: nhắc nhẹ, xe vẫn chạy tiếp.
          events.push({ type: 'drop', at: [c, r], cardIndex: st.cardIndex, step: s });
        }
      }
    }

    var deliveredCount = Object.keys(delivered).length;
    var allDelivered = deliveredCount === L.deliver.length;
    var atEnd = !L.endAt || L.endAt === key(c, r);
    if (!result) {
      if (allDelivered && atEnd) result = { status: 'win', pos: [c, r], facing: facing };
      else result = { status: 'incomplete', pos: [c, r], facing: facing };
    }
    result.delivered = Object.keys(delivered);
    result.candies = Object.keys(candies);
    result.cardCount = cards.length;
    result.problems = prog.problems;
    if (result.status === 'win') result.stars = starsFor(L, result);

    events.push({ type: 'end', result: result });
    return { events: events, result: result, steps: prog.steps };
  }

  /** Sao: 1 = tới đích; 2 = nhặt đủ kẹo (giao quà đã là điều kiện thắng); 3 = số thẻ ≤ mục tiêu. */
  function starsFor(L, result) {
    var stars = 1;
    if (result.candies.length >= L.candies.length) stars = 2;
    var target = L.src.starTarget;
    if (stars === 2 && target && result.cardCount <= target) stars = 3;
    return stars;
  }

  /**
   * Bộ giải BFS: chương trình ngắn nhất từ trạng thái (c, r, đã giao).
   * Trả về { actions:[...], cells:[[c,r]...] } hoặc null nếu không giải được.
   * Chỉ dùng thẻ di chuyển + ống khói (đủ cho gợi ý và kiểm tra màn).
   */
  function solve(level, fromState) {
    var L = prepareLevel(level);
    var houses = L.deliver;
    var startC = fromState ? fromState.pos[0] : L.start.col;
    var startR = fromState ? fromState.pos[1] : L.start.row;
    var mask0 = 0;
    if (fromState && fromState.delivered) {
      fromState.delivered.forEach(function (k) { var i = houses.indexOf(k); if (i >= 0) mask0 |= (1 << i); });
    }
    var full = (1 << houses.length) - 1;
    var startKey = startC + ',' + startR + ',' + mask0;
    var prev = {}; prev[startKey] = null;
    var queue = [[startC, startR, mask0]];
    var goalKey = null;
    var dirs = ['right', 'down', 'left', 'up'];
    while (queue.length) {
      var cur = queue.shift();
      var c = cur[0], r = cur[1], mask = cur[2];
      var ck = c + ',' + r + ',' + mask;
      if (mask === full && (!L.endAt || L.endAt === key(c, r))) { goalKey = ck; break; }
      // ống khói
      var hi = houses.indexOf(key(c, r));
      if (hi >= 0 && !(mask & (1 << hi))) {
        var nm = mask | (1 << hi);
        var nk = c + ',' + r + ',' + nm;
        if (!(nk in prev)) { prev[nk] = { from: ck, action: 'chimney', path: [] }; queue.push([c, r, nm]); }
      }
      for (var i = 0; i < dirs.length; i++) {
        var m = tryMove(L, c, r, dirs[i]);
        if (!m.ok) continue;
        var k2 = m.c + ',' + m.r + ',' + mask;
        if (!(k2 in prev)) { prev[k2] = { from: ck, action: dirs[i], path: m.path }; queue.push([m.c, m.r, mask]); }
      }
    }
    if (goalKey === null) return null;
    var actions = [], cells = [];
    var k = goalKey;
    while (prev[k]) {
      actions.unshift(prev[k].action);
      cells.unshift(prev[k].path);
      k = prev[k].from;
    }
    var flat = [[startC, startR]];
    cells.forEach(function (p) { p.forEach(function (x) { flat.push(x); }); });
    return { actions: actions, cells: flat };
  }

  var Sim = { DIRS: DIRS, CARDS: CARDS, compile: compile, run: run, solve: solve, prepareLevel: prepareLevel, tryMove: tryMove };
  if (typeof module !== 'undefined' && module.exports) module.exports = Sim;
  else root.Sim = Sim;
})(this);
