"""Chuẩn hoá ảnh mẫu trong assets/ thành ảnh dùng trong game (assets/game/).

- Cắt bỏ lề nền khác màu quanh ô tuyết (đen, xanh đêm, xanh nhạt...), bo góc trong suốt.
- Thu về 384×384 px (đủ nét cho ô ~200 px trên TV 1080p) để app tải nhanh.
- Tạo thêm nhà mái xanh (nhà gấu trắng) bằng cách đổi màu phần mái đỏ.
- Xe trượt: cắt sát hình (đã có nền trong suốt).
- Quà, sao (ảnh mẫu có nền ô tuyết): tách nền theo độ bão hoà màu, lấp lỗ điểm sáng;
  sao rỗng = hình sao vàng đổi sang màu băng nhạt.
- Nhân vật SpriteCook (assets/generated/*-magenta.png, nền hồng phẳng): tách nền chroma key.

Cần: Pillow, numpy, scipy.

Chạy lại khi thay ảnh mẫu:  python tools/process-assets.py
"""
import colorsys
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'assets')
GEN = os.path.join(ROOT, 'assets', 'generated')
OUT = os.path.join(ROOT, 'assets', 'game')
SIZE = 384
RADIUS = 0.11  # bán kính bo góc / cạnh ô

TILES = {
    'ground': 'empty-snow-ground',
    'tree': 'a-round-cute-pine',
    'snowpile': 'a-soft-rounded-sn',
    'snowman': 'a-friendly-snowma',
    'house': 'a-cozy-small-hous',
    'workshop': 'a-cheerful-santa-',
    'ice': 'a-glossy-slippery',
    'candy': 'a-red-and-white-s',
}


def find(key):
    for f in os.listdir(SRC):
        if key in f and f.endswith('.png'):
            return os.path.join(SRC, f)
    raise FileNotFoundError(key)


def diff(a, b):
    return sum(abs(x - y) for x, y in zip(a[:3], b[:3]))


def tile_box(im):
    """Tìm khung ô tuyết: quét từ mép vào theo các đường giữa tới khi màu khác hẳn màu lề."""
    w, h = im.size
    px = im.load()
    bg = px[3, 3]
    thr = 16

    def scan(points):
        for i, (x, y) in enumerate(points):
            if diff(px[x, y], bg) > thr:
                return i
        return 0

    lefts, rights, tops, bottoms = [], [], [], []
    for t in (0.35, 0.5, 0.65):
        yy, xx = int(h * t), int(w * t)
        lefts.append(scan([(x, yy) for x in range(w // 3)]))
        rights.append(scan([(w - 1 - x, yy) for x in range(w // 3)]))
        tops.append(scan([(xx, y) for y in range(h // 3)]))
        bottoms.append(scan([(xx, h - 1 - y) for y in range(h // 3)]))
    l, r, t, b = min(lefts), min(rights), min(tops), min(bottoms)
    return l, t, w - r, h - b


def rounded(im):
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], radius=int(im.size[0] * RADIUS), fill=255)
    im = im.convert('RGBA')
    im.putalpha(mask)
    return im


def red_to_blue(im):
    """Đổi các điểm đỏ bão hoà (mái nhà) sang xanh dương, giữ nguyên gạch ống khói hơi nâu cam."""
    im = im.convert('RGBA')
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            # mái: đỏ thuần (hue gần 0), bão hoà cao; gạch ống khói có hue ~0.03–0.06 và tối hơn
            if (hh < 0.025 or hh > 0.97) and ss > 0.45 and vv > 0.55:
                nr, ng, nb = colorsys.hsv_to_rgb(0.58, ss * 0.85, vv * 0.88)
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
    return im


CUTOUTS = {'gift': 'a-red-gift-box', 'star': 'a-shiny-golden-yellow'}
KEYED = ['polar-bear', 'mrs-claus', 'arctic-fox']
SPRITE_MAX = 384


def save_sprite(im, name):
    im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox())
    im.thumbnail((SPRITE_MAX, SPRITE_MAX), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.png'), optimize=True)
    print(f'{name:10s} {im.size}')
    return im


def saturation_cutout(path):
    """Vật màu đậm (đỏ/vàng) trên ô tuyết nhạt: mặt nạ theo độ bão hoà, lấp lỗ điểm sáng trắng."""
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im).astype(float) / 255
    mx, mn = a[..., :3].max(-1), a[..., :3].min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-3)
    core = nd.binary_opening(sat > 0.36, iterations=2)
    lab, n = nd.label(core)
    sizes = nd.sum(core, lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, v in enumerate(sizes) if v > sizes.max() * 0.15])  # bỏ lấp lánh nhỏ
    keep = nd.binary_fill_holes(nd.binary_closing(keep, iterations=6))
    soft = np.clip((sat - 0.22) / 0.16, 0, 1)
    alpha = np.where(keep, 1.0, np.where(nd.binary_dilation(keep, iterations=3), soft, 0.0))
    alpha = np.asarray(Image.fromarray((alpha * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))) / 255
    alpha = np.maximum(alpha, nd.binary_erosion(keep, iterations=2))
    out = np.asarray(im).copy()
    out[..., 3] = (alpha * 255).astype('uint8')
    return Image.fromarray(out)


def magenta_key(path):
    """Nền hồng phẳng (#FF00C8) -> trong suốt; chỉ xoá vùng nền nối với mép ảnh; khử viền hồng."""
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.clip(((np.minimum(r, b) - g) - 60) / 90, 0, 1)  # 1 = nền
    lab, _ = nd.label(m > 0.5)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    outside = nd.binary_dilation(np.isin(lab, list(border)), iterations=1)
    alpha = np.where(outside, 1 - m, 1.0)
    alpha[~nd.binary_dilation(~outside, iterations=2)] = 0
    edge = nd.binary_dilation(outside, iterations=3)
    r = np.where(edge, np.minimum(r, g + 40), r)
    b = np.where(edge, np.minimum(b, g + 60), b)
    return Image.fromarray(np.dstack([r, g, b, alpha * 255]).clip(0, 255).astype('uint8'), 'RGBA')


def pale_star(star):
    """Sao chưa đạt: giữ độ sáng/bóng của sao vàng nhưng đổi sang xanh băng nhạt."""
    a = np.asarray(star).astype(float)
    lum = (0.3 * a[..., 0] + 0.59 * a[..., 1] + 0.11 * a[..., 2]) / 255
    lum = 0.55 + 0.45 * (lum - lum[a[..., 3] > 128].min()) / max(1e-3, np.ptp(lum[a[..., 3] > 128]))
    base = np.array([196, 214, 232])
    rgb = np.clip(base[None, None, :] * lum[..., None] * 1.05, 0, 255)
    return Image.fromarray(np.dstack([rgb, a[..., 3]]).astype('uint8'), 'RGBA')


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, key in TILES.items():
        im = Image.open(find(key)).convert('RGB')
        box = tile_box(im)
        if name == 'ground':
            # ảnh nền có lề xanh liền mép: cắt sâu vào trong và làm sáng để khớp nền tuyết của các ô vật thể
            box = (34, 34, im.size[0] - 34, im.size[1] - 34)
            im = Image.blend(im, Image.new('RGB', im.size, (247, 251, 255)), 0.45)
        side = max(box[2] - box[0], box[3] - box[1])
        crop = im.crop(box).resize((SIZE, SIZE), Image.LANCZOS)
        out = rounded(crop)
        out.save(os.path.join(OUT, name + '.png'), optimize=True)
        print(f'{name:9s} box={box} side={side}')
        if name == 'house':
            red_to_blue(out).save(os.path.join(OUT, 'house-blue.png'), optimize=True)
            print('house-blue')

    sl = Image.open(find('santa-s-slei')).convert('RGBA')
    bbox = sl.getchannel('A').point(lambda a: 255 if a > 10 else 0).getbbox()
    sl = sl.crop(bbox)
    sl.thumbnail((720, 720), Image.LANCZOS)
    sl.save(os.path.join(OUT, 'sleigh.png'), optimize=True)
    print('sleigh', sl.size)

    for name, key in CUTOUTS.items():
        im = save_sprite(saturation_cutout(find(key)), name)
        if name == 'star':
            save_sprite(pale_star(im), 'star-empty')
    for name in KEYED:
        save_sprite(magenta_key(os.path.join(GEN, name + '-magenta.png')), name)


if __name__ == '__main__':
    main()
