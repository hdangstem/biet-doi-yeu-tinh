# HANDOFF — Biệt Đội Yêu Tinh Chỉ Đường

Cập nhật: 2026-12-02. Đặc tả: Claude Doc `https://claude.ai/artifact/YYbuQhYZ9aYm1W4FzySNnf` (§ = mục trong đặc tả). Quy ước kỹ thuật: `CLAUDE.md`.

## Tiến độ
Lộ trình mục 10: **bước 1 và 2 đã có code**, bước 3–4 chưa làm.

| Phần | Trạng thái | Đã kiểm chứng |
| --- | --- | --- |
| Bộ mô phỏng (đi từng bước, vật cản, ra lưới, hết thẻ, ống khói, kẹo gậy, vũng băng, vòng nguyệt quế ×2/×3 trong trình dịch, sao) | Xong | `node tests/sim.test.js` đạt |
| 10 màn 1-1 … 2-5 (JSON §7) | Xong | lời giải mẫu thắng, bằng độ dài ngắn nhất (BFS) |
| Chế độ bàn phím (mũi tên, O, Backspace, Delete, Space, R, H, N, M, K, C) | Xong | chơi thử trong trình duyệt |
| Gợi ý tăng dần (lần 2: dấu chân 1 ô; lần 3: nửa đường; H) + đường chấm khi hết thẻ | Xong | chơi thử |
| Nhận diện ArUco tự viết + hàng thẻ trực tiếp, khoá khi chạy, khung vùng đọc, đầu hàng trái/phải, màn hiệu chỉnh | Xong | `tests/aruco-test.html` 8/8; luồng camera giả. **Chưa thử webcam thật** |
| Trang in thẻ A4 (mã 15 cm, mặt sau biểu tượng to) | Xong | 5 mã trên trang in đọc lại đúng |
| Asset: ảnh mẫu của chủ dự án đã cắt/bo góc; asset còn thiếu vẽ SVG cùng phong cách | Xong | `tests/assets-sheet.html` |
| Rung chuông để chạy (micro, nhận diện chung + "Dạy chuông") | Xong | `tests/bell-test.html` 21/21 (âm tổng hợp; `#4` = chỉ chạy phần micro TV rất yếu). Micro TV bắt kém → **"vân tay phổ"**: Dạy chuông ghi hình dạng phổ nhô so với nền (24 dải 300–9000 Hz, đỉnh mỗi dải) qua đúng micro đó; nhận bằng tương quan + độ nhô, bỏ phiếu 8/20 khung. Nhận diện chung (chưa dạy) không bắt được chuông cầm tay yếu trong ồn — trên TV **phải Dạy chuông**. Chọn micro, số đo "giống %/nhô" trong Phòng Bà Noel. **Chưa thử lại trên TV** |
| Bản đồ Bắc Cực (bản rút gọn, vùng 3–5 khoá), Phòng Bà Noel (cài đặt, nhập/xuất JSON màn, xoá tiến độ) | Bản tối thiểu | chơi thử |
| Asset nhân vật/vật phẩm PNG: gấu trắng, cáo, Bà Noel (SpriteCook), quà + sao (ảnh chủ dự án, tách nền), sao rỗng | Xong | chơi thử, `tests/assets-sheet.html` |
| Hoạt hoạ: màn mở đầu có cảnh + chữ nảy; ô hiện lần lượt; cây/người tuyết đung đưa, khói ống khói, nhà đích phát sáng; xe nhún + bụi tuyết; quà bay vào ống khói, nhà nảy; đâm = rung bàn cờ + sao choáng; sao thắng ting từng cái; chế độ "Nhẹ nhàng" | Xong | chơi thử |
| Chế độ **giơ biển** (camera, mỗi bạn một vai; giơ 1 lần = 1 lệnh; bảng vai trên thanh trên cùng, biển đang giơ sáng lên; ⌫ bỏ lệnh cuối; phím V hoặc Phòng Bà Noel để bật) | Xong | luồng camera giả (`CameraCtl._feed`): 2 lần giơ = 2 lệnh, giơ khi đang chạy bị bỏ qua, thắng 2-1. **Chưa thử webcam thật** |
| Nhạc nền tự soạn (WebAudio): 'menu' 112 BPM, 'game' 88 BPM êm; duck khi giao quà/thắng/giọng đọc; âm lượng nhạc riêng; tự tắt khi bật nghe chuông | Xong | chơi thử (chưa nghe trên loa lớp) |
| Màn hình cảm ứng: bảng thẻ chữ thập + nút Chạy to + ⌫/✖ cạnh bàn cờ, nút gợi ý; ⚙ giữ ~1 giây mở Phòng Bà Noel (cả màn mở đầu/bản đồ); nút toàn màn hình (tự bật khi bấm "Bắt đầu"); sân khấu nới theo tỉ lệ màn hình 4:3…21:9 (không viền đen), vẽ khung camera bằng ngón tay | Xong | trình duyệt giả lập 16:9, 16:10, 4:3, 21:9. **Chưa thử trên màn cảm ứng thật** |

## Quyết định chính (và lý do)
- **Tự viết bộ nhận diện ArUco** thay vì js-aruco2/OpenCV.js: chạy offline, không phải tải thư viện ngoài. Từ điển ArUco gốc 5×5 (tương thích OpenCV `DICT_ARUCO_ORIGINAL`). Mã thẻ được chọn khác nhau ≥10 bit ở mọi góc xoay: Lên 542, Xuống 111, Trái 699, Phải 294, Ống Khói 399.
- **Không lọc theo tỉ lệ tô đen** trong detector (mã to gần camera chỉ còn viền mỏng sau ngưỡng thích nghi) — dựa vào kiểm tra tứ giác + giải mã bit.
- **Thứ tự hàng** tính theo góc nhìn của bé (lật gương ảnh camera); dải thẻ trên TV cùng chiều với hàng bé đứng.
- **Đánh giá thắng sau bước cuối**; sai chỉ do kết quả chạy; ống khói sai chỗ không dừng xe.
- **Vũng băng bị chặn khi trượt thêm**: xe đứng lại trên băng (không tính là đâm). Chưa có màn dùng băng — cần chủ dự án xác nhận khi làm 4-4.
- **Ô xuất phát là bãi đỗ xe trượt** (`start.svg`), **đích vùng 1 là nhà của bé** (`goalHouse` = `house.png`) — theo yêu cầu chủ dự án. Ảnh xưởng đồ chơi hiện không dùng trên bàn cờ.
- **Xe trượt nằm gọn trong 1 ô** (`SLEIGH_W = 1`); quay/lật theo hướng đi.
- **JSON màn có thêm trường `sample`** (một lời giải đúng) chỉ để test, app không dùng để chấm.
- **Chuông**: tạm điếc khi game đang phát âm (`Sfx.busyUntil`) hoặc đang đọc; cooldown 2,5 s; không kích hoạt khi mở cài đặt/hiệu chỉnh. Chuông ở màn chúc mừng = sang màn tiếp (giống Space).
- **Nhạc nền tự soạn, tổng hợp WebAudio** (không file, không bản quyền). **Tắt khi bật nghe chuông** vì micro dễ nghe nhầm tiếng glockenspiel. Giọng đọc chỉ bật khi Windows có giọng tiếng Việt.
- **Asset AI**: 3 nhân vật tạo bằng SpriteCook (model gemini-nano-banana-2.1, ảnh gấu của chủ dự án làm mẫu) trên nền hồng phẳng rồi tách nền cục bộ — bộ tách nền của SpriteCook làm hỏng ảnh có nền ô tuyết. Bản gốc ở `assets/generated/`. Tài khoản SpriteCook còn ~3 credit (mỗi ảnh 12).

## Việc tiếp theo (theo thứ tự)
1. **Thử chế độ giơ biển với webcam thật**: vẽ khung vùng đọc ngang tầm ngực/đầu để biển hạ xuống nằm ngoài khung; kiểm tra một lần giơ không bị tính 2 lần khi biển rung/bị che thoáng qua (nếu có, tăng thời gian khuất cho chế độ này, đang dùng chung HIDE_AFTER = 0,5 s trong `js/camera.js`).
2. **Nghe thử trên loa lớp**: chỉnh âm lượng nhạc mặc định (0,5) so với hiệu ứng; xem các bé có bị chuyển động làm phân tâm không (nếu có → "Nhẹ nhàng"). Asset còn là SVG tự vẽ (biểu tượng đơn giản, nên giữ SVG): `hat`, `hoof`, `lock`, `start`, `goal`, `card-*`.
2. **Thử trên lớp thật** (mục 10, bước 2): in thẻ (`print-cards.html`, tỉ lệ 100%), webcam 1080p cao 1,0–1,2 m, đọc 8 thẻ ở 3 m; chỉnh độ phân giải xử lý (1280/1920) và khung vùng đọc. Thử "Dạy chuông" với chuông thật, chỉnh độ nhạy. Ghi lại lỗi đọc sai/chậm.
3. **Vùng 3–5** (bước 3): màn 3-1 … 5-5 theo bảng §6; Láu Lỉnh (3-3/3-4/3-5: tráo/giấu/thêm thẻ — "lỗi" so với chương trình gốc của màn, nhưng sửa cách khác vẫn qua); thẻ Vòng Nguyệt Quế (đã có trong trình dịch, cần giao diện + thẻ in, mã 19/113); Túi Quà (mã 157: nạp túi bằng nhóm nhỏ trước, ô túi ở góc màn hình); Vòng Mở/Đóng (336/646). Thêm test cho từng luật mới.
4. **Bản đồ Bắc Cực đầy đủ + hành trình (playlist)** §6–7.
5. **Phòng Bà Noel đầy đủ** (bước 4): trình tạo màn (đặt ô, kiểm tra giải được bằng `Sim.solve`), hành trình kéo thả, ẩn/hiện màn, xuất QR, chế độ trẻ thiết kế (5-5), ghi âm giọng cô.
6. Nhỏ: bong bóng lời thoại đôi khi che huy hiệu số yêu tinh; cân nhắc nhạc nền miễn phí bản quyền; dùng ảnh xưởng đồ chơi ở màn mở đầu/bản đồ.

## Lưu ý khi tiếp tục
- Thư mục hiện tại là thư mục tạm của phiên; xoá phiên là mất file — nên chuyển sang thư mục cố định.
- Trình duyệt thử trong app chặn camera/micro: test bằng luồng giả (`canvas.captureStream`, `Bell.attachSource`) như đã làm.
- Chủ dự án đôi khi sửa file trực tiếp (ví dụ đã bỏ dòng ghi chú mã trên mặt thẻ in) — đọc lại trước khi sửa, không hoàn tác.
