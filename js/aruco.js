/* Nhận diện ArUco tự viết (không cần thư viện ngoài, chạy offline).
 * Từ điển: ArUco gốc 5×5 (giống js-aruco và OpenCV DICT_ARUCO_ORIGINAL), mã 7×7 ô gồm viền đen.
 * Mỗi hàng 5 bit mã hoá 2 bit dữ liệu (vị trí 1 và 3) bằng 4 "từ" Hamming; ID 0..1023.
 *
 * Quy trình: ảnh xám -> ngưỡng thích nghi (ảnh tích phân) -> gán nhãn vùng đen liên thông
 * -> bao lồi -> xấp xỉ tứ giác -> phép chiếu phối cảnh -> đọc 7×7 ô -> thử 4 góc xoay -> tra từ điển.
 */
(function (root) {
  'use strict';

  var WORDS = [[1, 0, 0, 0, 0], [1, 0, 1, 1, 1], [0, 1, 0, 0, 1], [0, 1, 1, 1, 0]];

  // Mã cho từng thẻ lệnh. Các mã được chọn để khác nhau ≥ 10 bit ở mọi góc xoay
  // và không mã nào khi xoay lại thành một mã hợp lệ khác.
  var CARD_IDS = {
    up: 542, down: 111, left: 699, right: 294, chimney: 399,
    // dành sẵn cho giai đoạn sau:
    repeat2: 19, repeat3: 113, bag: 157, loopOpen: 336, loopClose: 646
  };
  var ID_TO_CARD = {};
  Object.keys(CARD_IDS).forEach(function (k) { ID_TO_CARD[CARD_IDS[k]] = k; });

  /** Ma trận 5×5 bit (1 = trắng) của một ID. */
  function idToBits(id) {
    var m = [];
    for (var i = 0; i < 5; i++) m.push(WORDS[(id >> (8 - 2 * i)) & 3].slice());
    return m;
  }
  /** Ma trận 7×7 đầy đủ (0 = đen) gồm viền. */
  function markerMatrix(id) {
    var b = idToBits(id), m = [];
    for (var r = 0; r < 7; r++) {
      var row = [];
      for (var c = 0; c < 7; c++) row.push(r === 0 || c === 0 || r === 6 || c === 6 ? 0 : b[r - 1][c - 1]);
      m.push(row);
    }
    return m;
  }
  /** SVG của mã (kích thước theo đơn vị người gọi cho). */
  function markerSVG(id, size, unit) {
    var m = markerMatrix(id), s = size / 7, u = unit || '';
    var out = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + u + '" height="' + size + u + '" viewBox="0 0 7 7" shape-rendering="crispEdges">';
    out += '<rect width="7" height="7" fill="#fff"/>';
    for (var r = 0; r < 7; r++) for (var c = 0; c < 7; c++) if (!m[r][c]) out += '<rect x="' + c + '" y="' + r + '" width="1.02" height="1.02" fill="#000"/>';
    void s;
    return out + '</svg>';
  }

  function rotateCW(m) {
    var n = m.length, o = [];
    for (var r = 0; r < n; r++) { o.push([]); for (var c = 0; c < n; c++) o[r].push(m[n - 1 - c][r]); }
    return o;
  }
  function hamming(bits) {
    var d = 0;
    for (var i = 0; i < 5; i++) {
      var best = 9;
      for (var w = 0; w < 4; w++) {
        var s = 0;
        for (var j = 0; j < 5; j++) if (bits[i][j] !== WORDS[w][j]) s++;
        if (s < best) best = s;
      }
      d += best;
    }
    return d;
  }
  function bitsToId(bits) {
    var id = 0;
    for (var i = 0; i < 5; i++) { id = (id << 1) | bits[i][1]; id = (id << 1) | bits[i][3]; }
    return id;
  }

  // ---------- Hình học ----------
  function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
  function convexHull(pts) {
    pts.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var lower = [], upper = [], i;
    for (i = 0; i < pts.length; i++) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pts[i]) <= 0) lower.pop();
      lower.push(pts[i]);
    }
    for (i = pts.length - 1; i >= 0; i--) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pts[i]) <= 0) upper.pop();
      upper.push(pts[i]);
    }
    upper.pop(); lower.pop();
    return lower.concat(upper);
  }
  function d2(a, b) { var x = a[0] - b[0], y = a[1] - b[1]; return x * x + y * y; }
  function polyArea(p) {
    var s = 0;
    for (var i = 0; i < p.length; i++) { var j = (i + 1) % p.length; s += p[i][0] * p[j][1] - p[j][0] * p[i][1]; }
    return Math.abs(s) / 2;
  }
  function segDist(p, a, b) {
    var vx = b[0] - a[0], vy = b[1] - a[1];
    var t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / (vx * vx + vy * vy || 1);
    t = Math.max(0, Math.min(1, t));
    var x = a[0] + t * vx - p[0], y = a[1] + t * vy - p[1];
    return Math.sqrt(x * x + y * y);
  }
  /** Xấp xỉ bao lồi thành tứ giác; trả về null nếu hình không giống tứ giác. */
  function hullToQuad(h) {
    if (h.length < 4) return null;
    var cx = 0, cy = 0, i;
    for (i = 0; i < h.length; i++) { cx += h[i][0]; cy += h[i][1]; }
    cx /= h.length; cy /= h.length;
    var A = h[0], best = -1;
    for (i = 0; i < h.length; i++) { var dd = d2(h[i], [cx, cy]); if (dd > best) { best = dd; A = h[i]; } }
    var B = A; best = -1;
    for (i = 0; i < h.length; i++) { var db = d2(h[i], A); if (db > best) { best = db; B = h[i]; } }
    var C = null, D = null, maxP = 0, minN = 0;
    for (i = 0; i < h.length; i++) {
      var s = cross(A, B, h[i]);
      if (s > maxP) { maxP = s; C = h[i]; }
      if (s < minN) { minN = s; D = h[i]; }
    }
    if (!C || !D) return null;
    var q = [A, C, B, D];
    // luôn theo chiều kim đồng hồ trên ảnh (y hướng xuống), nếu không lưới đọc ra sẽ bị lật gương
    if (cross(q[0], q[1], q[2]) < 0) q = [A, D, B, C];
    // kiểm tra: mọi điểm bao lồi nằm gần cạnh tứ giác
    var side = Math.sqrt(polyArea(q));
    var tol = Math.max(2.5, side * 0.07);
    for (i = 0; i < h.length; i++) {
      var m = Infinity;
      for (var k = 0; k < 4; k++) m = Math.min(m, segDist(h[i], q[k], q[(k + 1) % 4]));
      if (m > tol) return null;
    }
    return q;
  }

  /** Ma trận chiếu phối cảnh từ hình vuông đơn vị (0..1) tới 4 góc q (theo thứ tự vòng). */
  function squareToQuad(q) {
    var x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1], x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1];
    var dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
    var dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    var a, b, c, d, e, f, g, h;
    if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) {
      a = x1 - x0; b = x2 - x1; c = x0; d = y1 - y0; e = y2 - y1; f = y0; g = 0; h = 0;
    } else {
      var den = dx1 * dy2 - dx2 * dy1;
      g = (dx3 * dy2 - dx2 * dy3) / den;
      h = (dx1 * dy3 - dx3 * dy1) / den;
      a = x1 - x0 + g * x1; b = x3 - x0 + h * x3; c = x0;
      d = y1 - y0 + g * y1; e = y3 - y0 + h * y3; f = y0;
    }
    // (u,v) -> (x,y): u dọc cạnh q0->q1, v dọc cạnh q0->q3
    return function (u, v) {
      var w = g * u + h * v + 1;
      return [(a * u + b * v + c) / w, (d * u + e * v + f) / w];
    };
  }

  /**
   * Tìm tất cả mã trong một khung hình.
   * @param {ImageData} img
   * @param {object} opts { minSide, maxDetections }
   * @returns [{id, card, corners:[[x,y]x4], center:[x,y], size}]
   */
  function detect(img, opts) {
    opts = opts || {};
    var w = img.width, h = img.height, data = img.data, n = w * h, i, x, y;
    var gray = new Uint8Array(n);
    for (i = 0; i < n; i++) gray[i] = (data[i * 4] * 77 + data[i * 4 + 1] * 150 + data[i * 4 + 2] * 29) >> 8;

    // Ảnh tích phân cho ngưỡng thích nghi
    var W1 = w + 1;
    var integ = new Float64Array(W1 * (h + 1));
    for (y = 0; y < h; y++) {
      var rowSum = 0;
      for (x = 0; x < w; x++) {
        rowSum += gray[y * w + x];
        integ[(y + 1) * W1 + x + 1] = integ[y * W1 + x + 1] + rowSum;
      }
    }
    var rad = opts.radius || Math.max(6, Math.round(Math.min(w, h) / 40));
    var C = opts.C || 7;
    var bin = new Uint8Array(n);
    for (y = 0; y < h; y++) {
      var y0 = Math.max(0, y - rad), y1 = Math.min(h, y + rad + 1);
      for (x = 0; x < w; x++) {
        var x0 = Math.max(0, x - rad), x1 = Math.min(w, x + rad + 1);
        var sum = integ[y1 * W1 + x1] - integ[y0 * W1 + x1] - integ[y1 * W1 + x0] + integ[y0 * W1 + x0];
        var mean = sum / ((x1 - x0) * (y1 - y0));
        bin[y * w + x] = gray[y * w + x] < mean - C ? 1 : 0;
      }
    }

    // Gán nhãn vùng liên thông (4 hướng), loang bằng ngăn xếp
    var labels = new Int32Array(n);
    var stack = new Int32Array(n);
    var comps = [];
    var minSide = opts.minSide || 14;
    var label = 0;
    for (var start = 0; start < n; start++) {
      if (!bin[start] || labels[start]) continue;
      label++;
      var sp = 0; stack[sp++] = start; labels[start] = label;
      var cnt = 0, minx = w, maxx = 0, miny = h, maxy = 0;
      while (sp) {
        var p = stack[--sp];
        var px = p % w, py = (p - px) / w;
        cnt++;
        if (px < minx) minx = px; if (px > maxx) maxx = px;
        if (py < miny) miny = py; if (py > maxy) maxy = py;
        if (px > 0 && bin[p - 1] && !labels[p - 1]) { labels[p - 1] = label; stack[sp++] = p - 1; }
        if (px < w - 1 && bin[p + 1] && !labels[p + 1]) { labels[p + 1] = label; stack[sp++] = p + 1; }
        if (py > 0 && bin[p - w] && !labels[p - w]) { labels[p - w] = label; stack[sp++] = p - w; }
        if (py < h - 1 && bin[p + w] && !labels[p + w]) { labels[p + w] = label; stack[sp++] = p + w; }
      }
      var bw = maxx - minx + 1, bh = maxy - miny + 1;
      if (bw < minSide || bh < minSide) continue;
      if (bw > w * 0.95 || bh > h * 0.95) continue;
      if (bw > bh * 4 || bh > bw * 4) continue;
      // Không lọc theo tỉ lệ tô đen: với mã to, ngưỡng thích nghi chỉ giữ lại viền mỏng.
      if (cnt < 2 * (bw + bh) * 0.5) continue;
      comps.push({ label: label, minx: minx, maxx: maxx, miny: miny, maxy: maxy, cnt: cnt });
    }

    var found = [];
    for (var ci = 0; ci < comps.length; ci++) {
      var cp = comps[ci], L = cp.label, pts = [];
      for (y = cp.miny; y <= cp.maxy; y++) {
        var base = y * w, xl = -1, xr = -1;
        for (x = cp.minx; x <= cp.maxx; x++) if (labels[base + x] === L) { xl = x; break; }
        if (xl < 0) continue;
        for (x = cp.maxx; x >= xl; x--) if (labels[base + x] === L) { xr = x; break; }
        pts.push([xl, y], [xl, y + 1], [xr + 1, y], [xr + 1, y + 1]);
      }
      var hull = convexHull(pts);
      var quad = hullToQuad(hull);
      if (!quad) continue;
      var res = readMarker(gray, w, h, quad);
      if (res) found.push(res);
    }
    return found;
  }

  function sampleGray(gray, w, h, x, y) {
    var xi = Math.min(w - 1, Math.max(0, x | 0)), yi = Math.min(h - 1, Math.max(0, y | 0));
    return gray[yi * w + xi];
  }

  function readMarker(gray, w, h, quad) {
    var map = squareToQuad(quad);
    var cells = [], mn = 255, mx = 0, r, c;
    var offs = [-0.22, 0, 0.22];
    for (r = 0; r < 7; r++) {
      cells.push([]);
      for (c = 0; c < 7; c++) {
        var s = 0;
        for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) {
          var pt = map((c + 0.5 + offs[a]) / 7, (r + 0.5 + offs[b]) / 7);
          s += sampleGray(gray, w, h, pt[0], pt[1]);
        }
        s /= 9;
        cells[r].push(s);
        if (s < mn) mn = s; if (s > mx) mx = s;
      }
    }
    if (mx - mn < 30) return null;
    var thr = (mn + mx) / 2;
    var bad = 0;
    for (r = 0; r < 7; r++) for (c = 0; c < 7; c++) {
      if ((r === 0 || c === 0 || r === 6 || c === 6) && cells[r][c] > thr) bad++;
    }
    if (bad > 1) return null;
    var bits = [];
    for (r = 1; r < 6; r++) { var row = []; for (c = 1; c < 6; c++) row.push(cells[r][c] > thr ? 1 : 0); bits.push(row); }
    // ô trong cùng phải có ít nhất 1 ô trắng
    for (var rot = 0; rot < 4; rot++) {
      if (hamming(bits) === 0) {
        var id = bitsToId(bits);
        // xoay thứ tự góc cho khớp góc trên-trái của mã
        var corners = quad.slice();
        for (var k = 0; k < rot; k++) corners.push(corners.shift());
        var cx = 0, cy = 0;
        quad.forEach(function (q) { cx += q[0]; cy += q[1]; });
        return { id: id, card: ID_TO_CARD[id] || null, corners: corners, center: [cx / 4, cy / 4], size: Math.sqrt(polyArea(quad)) };
      }
      bits = rotateCW(bits);
    }
    return null;
  }

  var Aruco = {
    detect: detect, idToBits: idToBits, markerMatrix: markerMatrix, markerSVG: markerSVG,
    CARD_IDS: CARD_IDS, ID_TO_CARD: ID_TO_CARD
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Aruco;
  else root.Aruco = Aruco;
})(this);
