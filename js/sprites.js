/* Hình tạm bằng SVG tự vẽ, phong cách flat. Mỗi hình viewBox 0 0 100 100.
 * Bảng màu (mục 4): tuyết #F7FBFF, băng #8FD3F4, đỏ #E63946, thông #2A9D8F, vàng #FFC93C, đêm #1D3557.
 */
(function (root) {
  'use strict';
  var C = { snow: '#F7FBFF', ice: '#8FD3F4', red: '#E63946', pine: '#2A9D8F', gold: '#FFC93C', navy: '#1D3557' };
  var svg = function (body, vb) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (vb || '0 0 100 100') + '">' + body + '</svg>'; };

  var S = {};
  S.tree = svg(
    '<ellipse cx="50" cy="90" rx="30" ry="6" fill="#dbe9f5"/>' +
    '<rect x="44" y="74" width="12" height="16" rx="3" fill="#8d5a3b"/>' +
    '<path d="M50 8 L78 46 H64 L84 76 H16 L36 46 H22 Z" fill="' + C.pine + '"/>' +
    '<path d="M50 8 L62 24 Q50 30 38 24 Z" fill="#fff"/>' +
    '<path d="M30 60 Q50 68 70 60" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>' +
    '<circle cx="40" cy="52" r="4" fill="' + C.red + '"/><circle cx="62" cy="66" r="4" fill="' + C.gold + '"/>');
  S.snowpile = svg(
    '<ellipse cx="50" cy="86" rx="40" ry="8" fill="#dbe9f5"/>' +
    '<path d="M10 84 Q14 50 38 52 Q44 30 64 40 Q88 42 90 84 Z" fill="#fff" stroke="' + C.ice + '" stroke-width="3"/>' +
    '<path d="M28 70 Q36 64 44 70 M56 62 Q64 56 72 62" stroke="' + C.ice + '" stroke-width="3" fill="none" stroke-linecap="round"/>');
  S.snowman = svg(
    '<ellipse cx="50" cy="92" rx="28" ry="5" fill="#dbe9f5"/>' +
    '<circle cx="50" cy="70" r="22" fill="#fff" stroke="' + C.ice + '" stroke-width="3"/>' +
    '<circle cx="50" cy="36" r="16" fill="#fff" stroke="' + C.ice + '" stroke-width="3"/>' +
    '<rect x="34" y="14" width="32" height="6" rx="2" fill="' + C.navy + '"/><rect x="40" y="2" width="20" height="14" rx="2" fill="' + C.navy + '"/>' +
    '<circle cx="44" cy="34" r="2.6" fill="' + C.navy + '"/><circle cx="56" cy="34" r="2.6" fill="' + C.navy + '"/>' +
    '<path d="M50 39 L62 42 L50 43 Z" fill="#f4a261"/>' +
    '<path d="M42 45 Q50 50 58 45" stroke="' + C.navy + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M34 52 Q50 58 66 52 L64 58 Q50 62 36 58 Z" fill="' + C.red + '"/><rect x="58" y="54" width="8" height="16" rx="3" fill="' + C.red + '"/>' +
    '<circle cx="50" cy="66" r="2.6" fill="' + C.navy + '"/><circle cx="50" cy="76" r="2.6" fill="' + C.navy + '"/>');
  S.candy = svg(
    '<path d="M42 88 V36 A14 14 0 0 1 70 36 V44" stroke="#fff" stroke-width="13" fill="none" stroke-linecap="round"/>' +
    '<path d="M42 88 V36 A14 14 0 0 1 70 36 V44" stroke="' + C.red + '" stroke-width="13" fill="none" stroke-linecap="round" stroke-dasharray="7 7"/>' +
    '<path d="M42 88 V36 A14 14 0 0 1 70 36 V44" stroke="' + C.navy + '" stroke-opacity=".15" stroke-width="15" fill="none" stroke-linecap="round"/>');
  S.ice = svg(
    '<path d="M14 30 Q30 10 60 16 Q90 22 88 52 Q86 84 52 86 Q16 88 12 60 Q8 42 14 30 Z" fill="' + C.ice + '" opacity=".85"/>' +
    '<path d="M30 34 L44 28 M58 64 L74 56 M36 66 L44 62" stroke="#fff" stroke-width="5" stroke-linecap="round"/>');
  S.workshop = svg(
    '<rect x="14" y="44" width="72" height="44" rx="4" fill="' + C.red + '"/>' +
    '<path d="M6 48 L50 14 L94 48 Z" fill="' + C.navy + '"/><path d="M6 48 L50 14 L94 48 L88 52 L50 22 L12 52 Z" fill="#fff"/>' +
    '<rect x="40" y="60" width="20" height="28" rx="3" fill="' + C.gold + '"/>' +
    '<rect x="20" y="56" width="14" height="12" rx="2" fill="' + C.ice + '"/><rect x="66" y="56" width="14" height="12" rx="2" fill="' + C.ice + '"/>' +
    '<path d="M44 72 h12 M50 66 v12" stroke="' + C.red + '" stroke-width="3"/>');
  S.flag = svg(
    '<ellipse cx="40" cy="90" rx="20" ry="5" fill="#dbe9f5"/>' +
    '<rect x="36" y="12" width="6" height="78" rx="3" fill="' + C.navy + '"/>' +
    '<path d="M42 14 L84 26 L42 40 Z" fill="' + C.red + '"/>' +
    '<path d="M60 22 l2.6 5.4 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="' + C.gold + '" transform="translate(-4 -1) scale(.95)"/>');
  function house(roof) {
    return svg(
      '<ellipse cx="50" cy="92" rx="38" ry="5" fill="#dbe9f5"/>' +
      '<rect x="62" y="14" width="12" height="26" fill="#b5523b"/><rect x="59" y="10" width="18" height="7" rx="2" fill="#fff"/>' +
      '<rect x="18" y="48" width="64" height="42" rx="3" fill="#f6d7a7"/>' +
      '<path d="M8 52 L50 18 L92 52 Z" fill="' + roof + '"/><path d="M8 52 Q18 46 26 52 Q36 46 46 52 Q56 46 66 52 Q76 46 84 52 Q90 48 92 52 L92 56 H8 Z" fill="#fff"/>' +
      '<rect x="42" y="64" width="16" height="26" rx="8" fill="#8d5a3b"/>' +
      '<rect x="24" y="60" width="12" height="12" rx="2" fill="' + C.gold + '"/><rect x="64" y="60" width="12" height="12" rx="2" fill="' + C.gold + '"/>');
  }
  S.house = house(C.red);
  S.houseBlue = house('#457b9d');
  S['polar-bear'] = svg(
    '<circle cx="28" cy="26" r="11" fill="#fff" stroke="#cfdde8" stroke-width="3"/><circle cx="72" cy="26" r="11" fill="#fff" stroke="#cfdde8" stroke-width="3"/>' +
    '<circle cx="50" cy="52" r="34" fill="#fff" stroke="#cfdde8" stroke-width="3"/>' +
    '<circle cx="38" cy="46" r="4" fill="' + C.navy + '"/><circle cx="62" cy="46" r="4" fill="' + C.navy + '"/>' +
    '<ellipse cx="50" cy="62" rx="12" ry="9" fill="#eef4f9"/><ellipse cx="50" cy="58" rx="5" ry="3.6" fill="' + C.navy + '"/>' +
    '<path d="M44 66 Q50 71 56 66" stroke="' + C.navy + '" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
    '<circle cx="30" cy="58" r="5" fill="#ffc4c4" opacity=".7"/><circle cx="70" cy="58" r="5" fill="#ffc4c4" opacity=".7"/>');
  S['arctic-fox'] = svg(
    '<path d="M18 12 L38 34 L22 44 Z M82 12 L62 34 L78 44 Z" fill="#fff" stroke="#cfdde8" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M14 40 Q50 10 86 40 Q84 76 50 90 Q16 76 14 40 Z" fill="#fff" stroke="#cfdde8" stroke-width="3"/>' +
    '<circle cx="36" cy="50" r="4" fill="' + C.navy + '"/><circle cx="64" cy="50" r="4" fill="' + C.navy + '"/>' +
    '<ellipse cx="50" cy="72" rx="5" ry="3.6" fill="' + C.navy + '"/>' +
    '<path d="M44 78 Q50 82 56 78" stroke="' + C.navy + '" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
    '<circle cx="28" cy="62" r="5" fill="#ffc4c4" opacity=".7"/><circle cx="72" cy="62" r="5" fill="#ffc4c4" opacity=".7"/>');
  S.gift = svg(
    '<rect x="16" y="38" width="68" height="50" rx="5" fill="' + C.red + '"/>' +
    '<rect x="10" y="28" width="80" height="16" rx="4" fill="#ff5d6c"/>' +
    '<rect x="44" y="28" width="12" height="60" fill="' + C.gold + '"/>' +
    '<path d="M50 28 Q30 4 24 20 Q22 30 50 28 Q70 4 76 20 Q78 30 50 28" fill="' + C.gold + '" stroke="#e0a800" stroke-width="2"/>');
  S.star = svg('<path d="M50 6 l13 27 30 4-22 21 5 30-26-14-26 14 5-30-22-21 30-4z" fill="' + C.gold + '" stroke="#e0a800" stroke-width="4" stroke-linejoin="round"/>');
  S.starEmpty = svg('<path d="M50 6 l13 27 30 4-22 21 5 30-26-14-26 14 5-30-22-21 30-4z" fill="#e6eef6" stroke="#c4d3e2" stroke-width="4" stroke-linejoin="round"/>');
  S.hat = svg(
    '<path d="M18 80 Q30 30 60 14 Q74 10 78 22 Q70 20 64 26 Q76 50 82 80 Z" fill="' + C.pine + '"/>' +
    '<rect x="12" y="74" width="76" height="14" rx="7" fill="#fff"/><circle cx="80" cy="22" r="9" fill="#fff"/>');
  S.hoof = svg(
    '<ellipse cx="38" cy="50" rx="13" ry="22" fill="#8d5a3b" transform="rotate(-10 38 50)"/>' +
    '<ellipse cx="64" cy="50" rx="13" ry="22" fill="#8d5a3b" transform="rotate(10 64 50)"/>');
  S.lock = svg(
    '<path d="M30 46 V32 A20 20 0 0 1 70 32 V46" stroke="' + C.navy + '" stroke-width="9" fill="none"/>' +
    '<rect x="20" y="44" width="60" height="46" rx="10" fill="' + C.ice + '" stroke="' + C.navy + '" stroke-width="5"/>' +
    '<path d="M50 54 v24 M40 60 l20 12 M60 60 l-20 12" stroke="#fff" stroke-width="5" stroke-linecap="round"/>');
  S.bell = svg(
    '<path d="M50 12 Q74 14 76 46 L80 70 H20 L24 46 Q26 14 50 12 Z" fill="' + C.gold + '" stroke="#e0a800" stroke-width="3"/>' +
    '<circle cx="50" cy="78" r="8" fill="#e0a800"/><path d="M28 30 Q20 46 24 62" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>' +
    '<path d="M38 8 Q50 0 62 8" stroke="' + C.red + '" stroke-width="6" fill="none" stroke-linecap="round"/>');
  S.camera = svg('<rect x="10" y="28" width="62" height="46" rx="10" fill="' + C.navy + '"/><path d="M72 44 L92 32 V70 L72 58 Z" fill="' + C.navy + '"/><circle cx="34" cy="51" r="10" fill="' + C.ice + '"/>');
  S.keyboard = svg('<rect x="6" y="26" width="88" height="50" rx="8" fill="' + C.navy + '"/>' +
    [0, 1, 2, 3, 4, 5].map(function (i) { return '<rect x="' + (14 + i * 13) + '" y="34" width="9" height="9" rx="2" fill="#fff"/>'; }).join('') +
    [0, 1, 2, 3, 4].map(function (i) { return '<rect x="' + (20 + i * 13) + '" y="48" width="9" height="9" rx="2" fill="#fff"/>'; }).join('') +
    '<rect x="26" y="62" width="48" height="8" rx="2" fill="#fff"/>');

  // Xe trượt + 2 tuần lộc, nhìn nghiêng, quay về bên PHẢI. Xoay/lật theo hướng đi.
  S.sleigh = svg(
    // tuần lộc 2 (sau)
    '<g transform="translate(78 30)">' + reindeer('#a0673f') + '</g>' +
    // tuần lộc 1 (trước)
    '<g transform="translate(120 34)">' + reindeer('#8d5a3b') + '</g>' +
    '<path d="M72 64 L100 56 M72 66 L140 60" stroke="' + C.gold + '" stroke-width="2.5"/>' +
    // xe
    '<path d="M8 78 Q4 90 16 90 H76 Q86 90 88 80" stroke="' + C.gold + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '<path d="M14 40 Q10 76 22 80 H66 Q80 80 82 60 L72 58 Q66 70 54 66 L34 62 Q30 40 14 40 Z" fill="' + C.red + '"/>' +
    '<path d="M16 46 Q22 44 28 50" stroke="' + C.gold + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
    // ông Noel
    '<circle cx="44" cy="38" r="12" fill="#ffd9b8"/>' +
    '<path d="M32 42 Q44 62 56 42 Q50 50 44 50 Q38 50 32 42 Z" fill="#fff"/>' +
    '<path d="M30 34 Q40 12 60 22 L64 30 Q48 26 30 34 Z" fill="' + C.red + '"/><circle cx="66" cy="31" r="5" fill="#fff"/><rect x="29" y="30" width="32" height="6" rx="3" fill="#fff"/>' +
    '<circle cx="48" cy="40" r="1.8" fill="' + C.navy + '"/>' +
    '<path d="M36 60 Q44 50 52 60 Z" fill="' + C.red + '"/>' +
    // bao quà
    '<circle cx="22" cy="40" r="10" fill="' + C.gold + '"/><rect x="16" y="26" width="14" height="10" rx="2" fill="' + C.pine + '"/>',
    '0 0 170 100');
  function reindeer(col) {
    return '<path d="M6 34 Q4 22 16 20 H34 Q42 20 42 30 L40 36 Z" fill="' + col + '"/>' +
      '<rect x="8" y="32" width="4" height="22" rx="2" fill="' + col + '"/><rect x="16" y="32" width="4" height="22" rx="2" fill="' + col + '"/>' +
      '<rect x="30" y="32" width="4" height="22" rx="2" fill="' + col + '"/><rect x="36" y="30" width="4" height="22" rx="2" fill="' + col + '"/>' +
      '<path d="M36 22 L44 6 Q50 2 52 10 L46 22 Z" fill="' + col + '"/>' +
      '<path d="M44 6 L40 -6 M44 6 L36 0 M48 4 L52 -8 M50 4 L58 -2" stroke="#6b4226" stroke-width="2.5" stroke-linecap="round"/>' +
      '<circle cx="53" cy="10" r="3.4" fill="#3d2a1e"/><circle cx="46" cy="9" r="1.6" fill="#fff"/>' +
      '<path d="M38 22 Q42 26 46 22" stroke="' + C.red + '" stroke-width="3" fill="none"/>';
  }

  // ---- Biểu tượng thẻ lệnh ----
  var CARD_STYLE = {
    up: { color: '#4D96FF', rot: -90 },
    down: { color: '#9B5DE5', rot: 90 },
    left: { color: C.red, rot: 180 },
    right: { color: C.pine, rot: 0 },
    chimney: { color: C.gold }
  };
  function arrowIcon(rot, color) {
    return svg(
      '<g transform="rotate(' + rot + ' 50 50)">' +
      '<path d="M14 40 H54 V22 L88 50 L54 78 V60 H14 Z" fill="' + color + '" stroke="' + C.navy + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<g fill="#fff" opacity=".9"><ellipse cx="24" cy="47" rx="3.6" ry="5.5"/><ellipse cx="32" cy="47" rx="3.6" ry="5.5"/>' +
      '<ellipse cx="40" cy="55" rx="3.6" ry="5.5"/><ellipse cx="48" cy="55" rx="3.6" ry="5.5"/></g>' +
      '</g>');
  }
  var chimneyIcon = svg(
    '<rect x="30" y="50" width="40" height="44" fill="#b5523b" stroke="' + C.navy + '" stroke-width="3"/>' +
    '<path d="M30 62 H70 M30 76 H70 M50 50 V62 M40 62 V76 M60 62 V76 M50 76 V94" stroke="' + C.navy + '" stroke-width="2" opacity=".5"/>' +
    '<rect x="24" y="42" width="52" height="12" rx="3" fill="#fff" stroke="' + C.navy + '" stroke-width="3"/>' +
    '<g transform="translate(34 2) scale(.32)">' +
    '<rect x="16" y="38" width="68" height="50" rx="5" fill="' + C.red + '" stroke="' + C.navy + '" stroke-width="6"/><rect x="44" y="38" width="12" height="50" fill="' + C.gold + '"/>' +
    '<path d="M50 38 Q30 14 24 30 Q22 40 50 38 Q70 14 76 30 Q78 40 50 38" fill="' + C.gold + '" stroke="' + C.navy + '" stroke-width="5"/></g>' +
    '<path d="M50 36 v4 M44 34 l2 4 M56 34 l-2 4" stroke="' + C.navy + '" stroke-width="3" stroke-linecap="round"/>');
  var CARD_ICONS = {
    up: arrowIcon(-90, CARD_STYLE.up.color),
    down: arrowIcon(90, CARD_STYLE.down.color),
    left: arrowIcon(180, CARD_STYLE.left.color),
    right: arrowIcon(0, CARD_STYLE.right.color),
    chimney: chimneyIcon
  };

  // ---- Asset ảnh (assets/game/): ảnh mẫu đã chuẩn hoá + ảnh vẽ thêm cùng phong cách ----
  // Hình SVG nội tuyến phía trên chỉ còn làm dự phòng nếu thiếu file.
  var BASE = (root.ASSET_BASE || '') + 'assets/game/';
  function img(file, alt) { return '<img src="' + BASE + file + '" alt="' + (alt || '') + '" draggable="false">'; }
  var FILES = {
    ground: 'ground.png', tree: 'tree.png', snowpile: 'snowpile.png', snowman: 'snowman.png',
    house: 'house.png', houseBlue: 'house-blue.png', workshop: 'start.svg', goalHouse: 'house.png', ice: 'ice.png', candy: 'candy.png',
    flag: 'goal.svg', sleigh: 'sleigh.png', 'polar-bear': 'polar-bear.png', 'arctic-fox': 'arctic-fox.png',
    mrsClaus: 'mrs-claus.png', gift: 'gift.png', star: 'star.png', starEmpty: 'star-empty.png', workshopArt: 'workshop.png',
    hat: 'hat.svg', hoof: 'hoof.svg', lock: 'lock.svg'
  };
  Object.keys(FILES).forEach(function (k) { S[k] = img(FILES[k], k); });
  ['up', 'down', 'left', 'right', 'chimney'].forEach(function (k) { CARD_ICONS[k] = img('card-' + k + '.svg', k); });
  // Ô vật thể là ảnh nguyên ô (đã có nền tuyết riêng)
  var FULL_TILES = { tree: 1, snowpile: 1, snowman: 1, house: 1, workshop: 1, ice: 1, candy: 1, flag: 1, goalHouse: 1 };
  var SLEIGH_ASPECT = 720 / 272;

  root.Sprites = { S: S, C: C, CARD_ICONS: CARD_ICONS, CARD_STYLE: CARD_STYLE, BASE: BASE, FULL_TILES: FULL_TILES, SLEIGH_ASPECT: SLEIGH_ASPECT };
})(this);
