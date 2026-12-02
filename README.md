# Biệt Đội Yêu Tinh Chỉ Đường — bản demo giai đoạn 1 + 2

Web app tĩnh, chạy offline trên Chrome/Edge, thiết kế cho màn hình 1920×1080 (tự co giãn).

## Chạy
- Mở `index.html` bằng Chrome (nhấp đúp). Không cần mạng, không cần cài gì.
- F11 để toàn màn hình trên TV.
- Nếu Chrome hỏi quyền camera mỗi lần mở từ file, có thể chạy máy chủ cục bộ:
  `python -m http.server 8765` rồi mở `http://localhost:8765`.

## Phím tắt (giáo viên)
| Phím | Việc |
| --- | --- |
| ← ↑ → ↓ | thêm thẻ Tuần Lộc (chế độ bàn phím) |
| O | thêm thẻ Ống Khói |
| Backspace / Delete | bỏ thẻ cuối / xoá cả hàng |
| Space hoặc rung chuông | khoá hàng thẻ và chạy (bật "Rung chuông để chạy" trong Phòng Bà Noel; test: `tests/bell-test.html`) |
| R | đặt lại xe (giữ hàng thẻ) |
| H | bật/tắt gợi ý |
| N / M | màn tiếp / về bản đồ |
| K | đổi bàn phím ⇄ camera |
| C | hiệu chỉnh camera |
| Ctrl+Shift+B | Phòng Bà Noel (cài đặt) |

## Cấu trúc
| File | Việc |
| --- | --- |
| `js/sim.js` | trình dịch + bộ mô phỏng + bộ giải BFS (không phụ thuộc DOM/camera) |
| `levels/*.json` | 10 màn 1-1 … 2-5, định dạng mục 7 (thêm trường `sample` = một lời giải mẫu, chỉ để test) |
| `js/levels-data.js` | gói tự sinh từ JSON — chạy `node tools/build-levels.js` sau khi sửa JSON |
| `js/aruco.js` | nhận diện ArUco tự viết, từ điển ArUco gốc 5×5 (tương thích OpenCV `DICT_ARUCO_ORIGINAL`) |
| `js/camera.js` | webcam, theo dõi ổn định (hiện sau ~0,3 s, mất sau ~0,5 s), sắp theo chiều ngang, khung vùng đọc, đầu hàng trái/phải |
| `js/app.js`, `js/sprites.js`, `js/audio.js`, `css/style.css` | giao diện, hình SVG tự vẽ, âm thanh WebAudio, giọng đọc |
| `assets/*.png` | ảnh mẫu gốc (giữ nguyên) |
| `assets/game/` | ảnh dùng trong game: ảnh mẫu đã cắt, bo góc, thu nhỏ (`tools/process-assets.py`) + ảnh vẽ thêm cùng phong cách (`tools/make-svg-assets.py`) |
| `print-cards.html` | trang in thẻ A4: mã 15 cm + biểu tượng góc; tuỳ chọn in mặt sau cho bé |

Mã thẻ: Lên 542 · Xuống 111 · Trái 699 · Phải 294 · Ống Khói 399 (khác nhau ≥ 10 bit ở mọi góc xoay).

## Test
- `node tests/sim.test.js` — mô phỏng: lời giải mẫu thắng, độ dài ngắn nhất, đâm / ra lưới / hết thẻ / quà rơi.
- Mở `tests/aruco-test.html` — nhận diện trên ảnh tổng hợp (nghiêng, phối cảnh, mờ, nhiễu, mã nhỏ/to, thẻ trùng mã).
