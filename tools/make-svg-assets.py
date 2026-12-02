"""Vẽ các asset còn thiếu (SVG) theo phong cách ảnh mẫu trong assets/:
khối phẳng bo tròn, không viền đen, bóng cùng tông lệch xuống dưới, điểm sáng trắng,
bóng đổ xanh băng nhạt trên tuyết. Ghi vào assets/game/.

Chạy:  python tools/make-svg-assets.py
"""
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'game')

NAVY = '#1D3557'
RED, RED_D = '#E8413F', '#C3302F'
GOLD, GOLD_D = '#FFC93C', '#F0A21A'
PINE, PINE_D = '#2A9D8F', '#1E756B'
SNOW, SNOW_SH, SNOW_EDGE = '#F4F9FD', '#D6E9F7', '#C9E1F3'
SHADOW = '#CFE3F3'
CHEEK = '#FFC2CC'


def svg(body, vb='0 0 200 200'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>'


def lump(x, y, s=1.0):
    """Cục tuyết nhỏ như trong ảnh mẫu."""
    return (f'<ellipse cx="{x}" cy="{y + 3 * s}" rx="{11 * s}" ry="{7 * s}" fill="{SNOW_SH}"/>'
            f'<ellipse cx="{x}" cy="{y}" rx="{10 * s}" ry="{6.5 * s}" fill="#fff"/>')


def snow_tile(inner):
    """Ô tuyết bo góc 512×512 giống ô mẫu."""
    base = (
        f'<rect x="6" y="6" width="500" height="500" rx="60" fill="{SNOW_EDGE}"/>'
        f'<rect x="14" y="12" width="484" height="484" rx="54" fill="{SNOW}"/>'
        '<path d="M14 120 Q90 90 170 130 T340 120 T498 140 V66 Q498 12 444 12 H68 Q14 12 14 66 Z" fill="#FAFCFF"/>'
        '<path d="M14 360 Q120 330 220 372 T498 360 V442 Q498 496 444 496 H68 Q14 496 14 442 Z" fill="#EDF5FC"/>'
        + lump(86, 92, 1.5) + lump(440, 80, 1.1) + lump(70, 300, 1.0) + lump(452, 430, 1.4) + lump(110, 446, 1.2) + lump(420, 250, 0.8)
    )
    return svg(base + inner, '0 0 512 512')


def write(name, content):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write(content)
    print('wrote', name)


# ---------- Ô đích: cờ đỏ ngôi sao trên ụ tuyết ----------
def star_path(cx, cy, r, ir=None):
    import math
    ir = ir or r * 0.48
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else ir
        pts.append(f'{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}')
    return 'M' + ' L'.join(pts) + ' Z'


goal = snow_tile(
    '<g transform="translate(256 424) scale(1.14) translate(-246 -424)">'
    # bóng + ụ tuyết
    f'<ellipse cx="246" cy="420" rx="120" ry="34" fill="{SHADOW}"/>'
    f'<path d="M130 418 Q140 360 200 362 Q230 330 270 352 Q330 346 350 412 Q300 430 240 428 Q170 430 130 418 Z" fill="{SNOW_SH}"/>'
    '<path d="M136 408 Q146 356 202 358 Q232 326 270 346 Q326 342 344 404 Q296 418 240 416 Q172 418 136 408 Z" fill="#fff"/>'
    # cán cờ
    f'<rect x="196" y="96" width="26" height="300" rx="13" fill="{NAVY}"/>'
    '<rect x="202" y="104" width="7" height="280" rx="3.5" fill="#3D5F8C"/>'
    f'<circle cx="209" cy="92" r="20" fill="{GOLD_D}"/><circle cx="209" cy="88" r="18" fill="{GOLD}"/><circle cx="203" cy="82" r="6" fill="#fff" opacity=".7"/>'
    # lá cờ
    f'<path d="M222 118 Q300 96 390 132 Q360 170 392 214 Q300 186 222 222 Z" fill="{RED_D}"/>'
    f'<path d="M222 112 Q300 90 388 124 Q356 162 388 204 Q300 176 222 212 Z" fill="{RED}"/>'
    '<path d="M234 124 Q296 106 360 128" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".35"/>'
    f'<path d="{star_path(296, 160, 34)}" fill="{GOLD_D}" stroke="{GOLD_D}" stroke-width="10" stroke-linejoin="round" transform="translate(0 4)"/>'
    f'<path d="{star_path(296, 160, 34)}" fill="{GOLD}" stroke="{GOLD}" stroke-width="10" stroke-linejoin="round"/>'
    '<ellipse cx="286" cy="146" rx="8" ry="5" fill="#fff" opacity=".7" transform="rotate(-30 286 146)"/>'
    # ụ tuyết phủ chân cán
    '<path d="M176 392 Q190 372 210 380 Q232 368 246 392 Q212 402 176 392 Z" fill="#fff"/>'
    '</g>'
)
write('goal.svg', goal)


# ---------- Nhân vật nhận quà ----------
def eyes(lx, rx, y, r=8):
    out = ''
    for x in (lx, rx):
        out += f'<circle cx="{x}" cy="{y}" r="{r}" fill="{NAVY}"/><circle cx="{x + r * 0.35}" cy="{y - r * 0.4}" r="{r * 0.38}" fill="#fff"/>'
    return out


def scarf(color, dark, y=128):
    return (f'<path d="M58 {y} Q100 {y + 22} 142 {y} L146 {y + 16} Q100 {y + 40} 54 {y + 16} Z" fill="{dark}"/>'
            f'<path d="M58 {y - 4} Q100 {y + 18} 142 {y - 4} L144 {y + 10} Q100 {y + 32} 56 {y + 10} Z" fill="{color}"/>'
            f'<path d="M118 {y + 12} L140 {y + 12} L146 {y + 52} Q136 {y + 58} 126 {y + 52} Z" fill="{dark}"/>'
            f'<path d="M118 {y + 8} L138 {y + 8} L142 {y + 46} Q133 {y + 51} 124 {y + 46} Z" fill="{color}"/>'
            f'<path d="M126 {y + 50} v8 M133 {y + 52} v8 M140 {y + 50} v8" stroke="{color}" stroke-width="4" stroke-linecap="round"/>')


polar_bear = svg(
    f'<ellipse cx="100" cy="186" rx="62" ry="11" fill="{SHADOW}"/>'
    # thân
    f'<ellipse cx="100" cy="148" rx="54" ry="42" fill="{SNOW_SH}"/>'
    '<ellipse cx="97" cy="144" rx="51" ry="39" fill="#fff"/>'
    # tay vẫy
    f'<ellipse cx="160" cy="98" rx="15" ry="22" fill="{SNOW_SH}" transform="rotate(30 160 98)"/>'
    '<ellipse cx="158" cy="96" rx="13" ry="20" fill="#fff" transform="rotate(30 158 96)"/>'
    # tai
    f'<circle cx="52" cy="38" r="22" fill="{SNOW_SH}"/><circle cx="50" cy="36" r="20" fill="#fff"/><circle cx="51" cy="38" r="10" fill="{CHEEK}"/>'
    f'<circle cx="148" cy="38" r="22" fill="{SNOW_SH}"/><circle cx="146" cy="36" r="20" fill="#fff"/><circle cx="147" cy="38" r="10" fill="{CHEEK}"/>'
    # đầu
    f'<ellipse cx="100" cy="82" rx="62" ry="54" fill="{SNOW_SH}"/>'
    '<ellipse cx="97" cy="78" rx="59" ry="51" fill="#fff"/>'
    '<ellipse cx="78" cy="48" rx="20" ry="9" fill="#fff" opacity=".9"/>'
    + scarf('#4D96FF', '#3477D9', 124) +
    # mõm
    '<ellipse cx="100" cy="100" rx="25" ry="19" fill="#EDF4FA"/>'
    f'<path d="M89 90 Q100 84 111 90 Q108 100 100 102 Q92 100 89 90 Z" fill="{NAVY}"/>'
    '<ellipse cx="96" cy="90" rx="4" ry="2.4" fill="#fff" opacity=".7"/>'
    f'<path d="M100 102 v6 M90 108 Q100 116 110 108" stroke="{NAVY}" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    + eyes(76, 124, 76) +
    f'<ellipse cx="62" cy="98" rx="10" ry="6" fill="{CHEEK}" opacity=".85"/><ellipse cx="138" cy="98" rx="10" ry="6" fill="{CHEEK}" opacity=".85"/>'
)
# polar-bear.svg: thay bằng PNG (tools/process-assets.py)

arctic_fox = svg(
    f'<ellipse cx="100" cy="186" rx="64" ry="11" fill="{SHADOW}"/>'
    # đuôi xù
    f'<path d="M140 176 Q196 168 186 112 Q178 84 158 96 Q172 130 134 150 Z" fill="{SNOW_SH}"/>'
    '<path d="M138 172 Q190 162 181 112 Q174 88 158 98 Q168 130 132 146 Z" fill="#fff"/>'
    # thân
    f'<ellipse cx="96" cy="150" rx="46" ry="38" fill="{SNOW_SH}"/>'
    '<ellipse cx="93" cy="146" rx="43" ry="35" fill="#fff"/>'
    # tai nhọn
    f'<path d="M36 70 L40 10 Q46 6 52 12 L84 46 Z" fill="{SNOW_SH}"/><path d="M38 66 L42 14 Q46 10 50 14 L80 46 Z" fill="#fff"/><path d="M46 50 L48 24 L66 44 Z" fill="{CHEEK}"/>'
    f'<path d="M164 70 L160 10 Q154 6 148 12 L116 46 Z" fill="{SNOW_SH}"/><path d="M162 66 L158 14 Q154 10 150 14 L120 46 Z" fill="#fff"/><path d="M154 50 L152 24 L134 44 Z" fill="{CHEEK}"/>'
    # đầu (má xù)
    f'<path d="M30 74 Q34 30 100 30 Q166 30 170 74 Q176 92 160 100 Q168 108 150 116 Q130 136 100 136 Q70 136 50 116 Q32 108 40 100 Q24 92 30 74 Z" fill="{SNOW_SH}"/>'
    '<path d="M30 70 Q34 26 98 26 Q162 26 166 70 Q172 88 156 96 Q164 104 146 112 Q128 130 98 130 Q68 130 50 112 Q32 104 40 96 Q24 88 30 70 Z" fill="#fff"/>'
    '<ellipse cx="74" cy="44" rx="18" ry="8" fill="#fff"/>'
    + scarf(PINE, PINE_D, 128) +
    # mõm nhọn
    '<path d="M78 92 Q100 82 122 92 Q114 116 100 120 Q86 116 78 92 Z" fill="#EDF4FA"/>'
    f'<ellipse cx="100" cy="104" rx="9" ry="6.5" fill="{NAVY}"/><ellipse cx="97" cy="102" rx="3.4" ry="2" fill="#fff" opacity=".7"/>'
    f'<path d="M92 114 Q100 120 108 114" stroke="{NAVY}" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    + eyes(72, 128, 78, 7.5) +
    f'<ellipse cx="56" cy="96" rx="9" ry="5.5" fill="{CHEEK}" opacity=".85"/><ellipse cx="144" cy="96" rx="9" ry="5.5" fill="{CHEEK}" opacity=".85"/>'
)
# arctic-fox.svg: thay bằng PNG (tools/process-assets.py)

mrs_claus = svg(
    f'<ellipse cx="100" cy="190" rx="60" ry="9" fill="{SHADOW}"/>'
    # vai áo
    f'<path d="M30 196 Q34 140 100 136 Q166 140 170 196 Z" fill="{RED_D}"/>'
    f'<path d="M34 192 Q38 142 100 138 Q162 142 166 192 Z" fill="{RED}"/>'
    '<path d="M70 140 Q100 160 130 140 L126 150 Q100 170 74 150 Z" fill="#fff"/>'
    # tóc búi
    '<circle cx="100" cy="26" r="22" fill="#E9F1F8"/><circle cx="97" cy="23" r="19" fill="#fff"/>'
    # tóc + mặt
    '<ellipse cx="100" cy="84" rx="58" ry="56" fill="#E9F1F8"/><ellipse cx="98" cy="80" rx="55" ry="53" fill="#fff"/>'
    '<ellipse cx="100" cy="94" rx="44" ry="42" fill="#F6C9AE"/><ellipse cx="98" cy="91" rx="42" ry="40" fill="#FFDCC6"/>'
    # mái tóc trước
    '<path d="M54 80 Q60 44 100 46 Q140 44 146 80 Q126 62 100 66 Q74 62 54 80 Z" fill="#fff"/>'
    # mũ đỏ nhỏ
    f'<path d="M66 50 Q100 18 134 50 Q100 40 66 50 Z" fill="{RED}"/>'
    '<path d="M62 52 Q100 34 138 52 Q138 60 132 60 Q100 46 68 60 Q62 60 62 52 Z" fill="#fff"/>'
    # kính tròn
    f'<circle cx="80" cy="94" r="14" fill="none" stroke="{GOLD_D}" stroke-width="4"/><circle cx="120" cy="94" r="14" fill="none" stroke="{GOLD_D}" stroke-width="4"/>'
    f'<path d="M94 94 h12" stroke="{GOLD_D}" stroke-width="4"/>'
    + eyes(80, 120, 95, 5.5) +
    f'<ellipse cx="66" cy="114" rx="9" ry="6" fill="{CHEEK}"/><ellipse cx="134" cy="114" rx="9" ry="6" fill="{CHEEK}"/>'
    '<ellipse cx="100" cy="110" rx="5" ry="4" fill="#F2A98E"/>'
    f'<path d="M86 120 Q100 132 114 120" stroke="{RED_D}" stroke-width="4" fill="none" stroke-linecap="round"/>'
)
# mrs-claus.svg: thay bằng PNG (tools/process-assets.py)

# ---------- Vật phẩm, biểu tượng ----------
gift = svg(
    f'<ellipse cx="100" cy="182" rx="66" ry="11" fill="{SHADOW}"/>'
    f'<rect x="38" y="82" width="124" height="96" rx="12" fill="{RED_D}"/>'
    f'<rect x="38" y="78" width="118" height="94" rx="12" fill="{RED}"/>'
    f'<rect x="28" y="62" width="144" height="34" rx="10" fill="{RED_D}"/>'
    '<rect x="28" y="58" width="138" height="32" rx="10" fill="#F25A57"/>'
    f'<rect x="88" y="58" width="24" height="120" fill="{GOLD_D}"/><rect x="88" y="58" width="19" height="116" fill="{GOLD}"/>'
    f'<path d="M100 60 Q64 18 52 40 Q46 60 100 60 Z" fill="{GOLD_D}"/><path d="M100 58 Q66 20 56 40 Q52 56 100 58 Z" fill="{GOLD}"/>'
    f'<path d="M100 60 Q136 18 148 40 Q154 60 100 60 Z" fill="{GOLD_D}"/><path d="M100 58 Q134 20 144 40 Q148 56 100 58 Z" fill="{GOLD}"/>'
    f'<circle cx="100" cy="58" r="11" fill="{GOLD_D}"/><circle cx="99" cy="56" r="9" fill="{GOLD}"/>'
    '<rect x="44" y="66" width="34" height="8" rx="4" fill="#fff" opacity=".45"/>'
    '<rect x="46" y="92" width="10" height="44" rx="5" fill="#fff" opacity=".3"/>'
)
# gift.svg: thay bằng PNG (tools/process-assets.py)

sp = star_path(100, 104, 82, 40)
star = svg(
    f'<path d="{sp}" fill="{GOLD_D}" stroke="{GOLD_D}" stroke-width="22" stroke-linejoin="round" transform="translate(0 7)"/>'
    f'<path d="{sp}" fill="{GOLD}" stroke="{GOLD}" stroke-width="22" stroke-linejoin="round"/>'
    '<ellipse cx="78" cy="78" rx="18" ry="10" fill="#fff" opacity=".65" transform="rotate(-35 78 78)"/>'
)
# star.svg: thay bằng PNG (tools/process-assets.py)
star_empty = svg(
    f'<path d="{sp}" fill="#C9DCEC" stroke="#C9DCEC" stroke-width="22" stroke-linejoin="round" transform="translate(0 7)"/>'
    f'<path d="{sp}" fill="#E6F0F9" stroke="#E6F0F9" stroke-width="22" stroke-linejoin="round"/>'
)
# star-empty.svg: thay bằng PNG (tools/process-assets.py)

hat = svg(
    f'<ellipse cx="100" cy="186" rx="70" ry="10" fill="{SHADOW}"/>'
    f'<path d="M40 160 Q50 70 112 34 Q146 18 160 44 Q140 40 126 54 Q150 100 160 160 Z" fill="{PINE_D}"/>'
    f'<path d="M40 156 Q50 68 110 32 Q142 16 156 40 Q138 36 124 50 Q146 98 154 156 Z" fill="{PINE}"/>'
    '<path d="M66 120 Q76 76 108 52" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".3"/>'
    f'<rect x="26" y="146" width="148" height="34" rx="17" fill="{SNOW_SH}"/><rect x="26" y="142" width="144" height="32" rx="16" fill="#fff"/>'
    f'<circle cx="162" cy="46" r="18" fill="{SNOW_SH}"/><circle cx="160" cy="43" r="16" fill="#fff"/>'
    f'<circle cx="74" cy="104" r="7" fill="{GOLD}"/><circle cx="112" cy="84" r="6" fill="{RED}"/>'
)
write('hat.svg', hat)

hoof = svg(
    f'<ellipse cx="100" cy="112" rx="70" ry="64" fill="{SNOW_SH}" opacity=".9"/>'
    '<path d="M92 50 Q60 46 56 96 Q54 150 84 156 Q96 150 94 110 Z" fill="#6E4329"/>'
    '<path d="M90 46 Q60 42 57 92 Q55 144 82 150 Q93 144 91 106 Z" fill="#8B5A3C"/>'
    '<path d="M108 50 Q140 46 144 96 Q146 150 116 156 Q104 150 106 110 Z" fill="#6E4329"/>'
    '<path d="M110 46 Q140 42 143 92 Q145 144 118 150 Q107 144 109 106 Z" fill="#8B5A3C"/>'
    '<ellipse cx="70" cy="70" rx="6" ry="11" fill="#fff" opacity=".25"/><ellipse cx="128" cy="70" rx="6" ry="11" fill="#fff" opacity=".25"/>'
)
write('hoof.svg', hoof)

lock = svg(
    f'<ellipse cx="100" cy="186" rx="60" ry="9" fill="{SHADOW}"/>'
    '<path d="M60 92 V66 A40 40 0 0 1 140 66 V92" stroke="#6FBDE6" stroke-width="20" fill="none"/>'
    '<path d="M60 88 V64 A40 40 0 0 1 140 64 V88" stroke="#A8DDF7" stroke-width="13" fill="none"/>'
    '<rect x="36" y="86" width="128" height="94" rx="22" fill="#6FBDE6"/>'
    '<rect x="36" y="82" width="124" height="90" rx="22" fill="#9ED8F5"/>'
    '<path d="M38 100 Q60 84 82 96 Q100 80 120 96 Q142 82 158 98 V104 Q36 104 38 100 Z" fill="#fff"/>'
    '<g stroke="#fff" stroke-width="6" stroke-linecap="round"><path d="M98 112 v44 M79 123 l38 22 M117 123 l-38 22"/></g>'
    '<rect x="44" y="110" width="10" height="44" rx="5" fill="#fff" opacity=".4"/>'
)
write('lock.svg', lock)

# ---------- Thẻ lệnh ----------
ARROW = 'M12 40 Q12 34 18 34 H50 V20 Q50 12 57 17 L89 45 Q94 50 89 55 L57 83 Q50 88 50 80 V66 H18 Q12 66 12 60 Z'
CARDS = {
    'right': (0, PINE, PINE_D),
    'left': (180, RED, RED_D),
    'up': (-90, '#4D96FF', '#2F74D6'),
    'down': (90, '#9B5DE5', '#7A3FC2'),
}


def hoof_pair(x, y):
    return (f'<ellipse cx="{x}" cy="{y}" rx="3.2" ry="5.2" fill="#fff" opacity=".9"/>'
            f'<ellipse cx="{x + 7.5}" cy="{y}" rx="3.2" ry="5.2" fill="#fff" opacity=".9"/>')


for name, (rot, col, dark) in CARDS.items():
    body = (
        f'<g transform="translate(0 5)"><g transform="rotate({rot} 50 50)"><path d="{ARROW}" fill="{dark}" stroke="{dark}" stroke-width="4" stroke-linejoin="round"/></g></g>'
        f'<g transform="rotate({rot} 50 50)"><path d="{ARROW}" fill="{col}" stroke="{col}" stroke-width="4" stroke-linejoin="round"/>'
        + hoof_pair(20, 46) + hoof_pair(36, 54) +
        '<path d="M20 40 H48 M58 25 L80 45" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".4" fill="none"/></g>'
    )
    write(f'card-{name}.svg', svg(body, '0 0 100 100'))

chimney = svg(
    # ống khói gạch giống nhà mẫu
    '<rect x="26" y="48" width="48" height="48" rx="3" fill="#9C4430"/>'
    '<rect x="26" y="48" width="44" height="46" rx="3" fill="#B85A43"/>'
    '<g stroke="#9C4430" stroke-width="2"><path d="M26 60 H70 M26 72 H70 M26 84 H70"/>'
    '<path d="M42 48 V60 M58 48 V60 M34 60 V72 M50 60 V72 M66 60 V72 M42 72 V84 M58 72 V84 M34 84 V94 M50 84 V94"/></g>'
    # miệng ống + tuyết phủ
    '<rect x="20" y="40" width="60" height="14" rx="4" fill="#9C4430"/><rect x="22" y="44" width="56" height="7" rx="2" fill="#3D2A1E"/>'
    f'<path d="M18 44 Q22 34 34 38 Q44 30 54 37 Q66 31 74 38 Q84 36 82 46 Q78 42 70 44 Q60 40 50 44 Q40 40 30 45 Q22 42 18 44 Z" fill="{SNOW_SH}"/>'
    '<path d="M18 42 Q22 32 34 36 Q44 28 54 35 Q66 29 74 36 Q84 34 82 43 Q78 39 70 41 Q60 37 50 41 Q40 37 30 42 Q22 39 18 42 Z" fill="#fff"/>'
    # hộp quà rơi vào
    f'<g transform="translate(50 18) rotate(-12)"><rect x="-13" y="-10" width="26" height="22" rx="3" fill="{RED_D}"/><rect x="-13" y="-12" width="25" height="21" rx="3" fill="{RED}"/>'
    f'<rect x="-3" y="-12" width="6" height="22" fill="{GOLD}"/><path d="M0 -12 Q-10 -24 -13 -17 Q-13 -12 0 -12 Q10 -24 13 -17 Q13 -12 0 -12" fill="{GOLD}"/></g>'
    f'<path d="M30 10 v8 M70 8 v8 M24 22 v6 M76 22 v6" stroke="{SNOW_SH}" stroke-width="3" stroke-linecap="round"/>'
, '8 -10 84 108')
write('card-chimney.svg', chimney)

# ---------- Ô xuất phát: bãi đỗ xe trượt (vệt trượt + vòng kẹo gậy), không phải nhà ----------
start = snow_tile(
    f'<ellipse cx="256" cy="262" rx="168" ry="150" fill="{SNOW_SH}"/>'
    '<ellipse cx="256" cy="254" rx="164" ry="146" fill="#EAF4FC"/>'
    f'<ellipse cx="256" cy="254" rx="150" ry="132" fill="none" stroke="{RED}" stroke-width="16" stroke-dasharray="34 22" stroke-linecap="round"/>'
    # vệt trượt tuyết chạy ra
    f'<path d="M150 214 H372 M150 296 H372" stroke="{SNOW_EDGE}" stroke-width="14" stroke-linecap="round"/>'
    '<path d="M150 210 H372 M150 292 H372" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'
    f'<path d="{star_path(256, 254, 30)}" fill="{GOLD_D}" stroke="{GOLD_D}" stroke-width="8" stroke-linejoin="round" transform="translate(0 4)"/>'
    f'<path d="{star_path(256, 254, 30)}" fill="{GOLD}" stroke="{GOLD}" stroke-width="8" stroke-linejoin="round"/>'
)
write('start.svg', start)
