# Number System Converter – Computer Arithmetic Lab

Phòng thực hành Kiến trúc máy tính chạy hoàn toàn trên trình duyệt: React + TypeScript + Vite, CSS thuần, Lucide SVG; không backend, tài khoản, API hoặc CDN. Lora cho giao diện, JetBrains Mono cho số và phép tính; font được đóng gói cùng ứng dụng.

## Chạy local

Yêu cầu Node.js 22+ (đã kiểm tra bằng Node 24) và npm. Chỉ cần cài Chrome nếu chạy kiểm thử trình duyệt bằng `npm run test:e2e`.

```sh
git clone https://github.com/huwcih68/Number-System-Converter.git
cd Number-System-Converter
npm ci
npm run dev
```

Mở địa chỉ Vite in ra, mặc định `http://127.0.0.1:5173`. Sau khi cài dependency, có thể ngắt Internet và tiếp tục dùng server local. Font được đóng gói tại máy, không tải từ Google Fonts. Đây là ứng dụng local, không phải PWA đã cài service worker.

```sh
npm test             # Unit test engine
npm run typecheck    # TypeScript strict
npm run build        # Production → dist/
npm run preview      # Xem bản production trên local
npm run test:e2e     # Chạy sau npm run dev; dùng Chrome đã cài
```

E2E lưu ảnh trong `test-results/` (gitignored). Có thể đổi server bằng biến môi trường `LAB_URL`.

Repo chỉ giữ source, favicon, cấu hình, lockfile, README và các bài kiểm thử. `node_modules/`, `dist/`, ảnh tham khảo và kết quả kiểm thử không được đưa lên Git; `npm ci` cài dependency đúng lockfile, `npm run build` tự tạo lại `dist/`.

## Công cụ

- **Base Converter:** BIN/OCT/DEC/HEX hai chiều; phân số BigInt chính xác, số âm, tiền tố, precision 0–128 chữ số, phân nhóm, copy, mẫu, reset, giải thích phép chia/nhân/trọng số và nhóm bit.
- **Signed & Unsigned:** unsigned, sign-magnitude, bù 1, bù 2; DEC ↔ BIN, miền biểu diễn, overflow, ±0, bit editor và bảng đối chiếu.
- **Floating Point:** Binary16/32/64, FP8 E3M4/E4M3 và custom; decode bằng nhấn bit, hidden/explicit significand, bias, special exponents, bốn quy tắc rounding, sai số tuyệt đối/tương đối bằng phân số.
- **Arithmetic:** cộng, trừ borrow/bù 2, nhân bằng tích riêng; unsigned/signed, ba cách biểu diễn có dấu, kết quả đầy đủ hoặc fixed-width, carry/borrow/overflow/zero/negative.
- **Bit tools:** bù 1/bù 2/đảo bit, AND/OR/XOR/NOT/NAND/NOR/XNOR, LSL/LSR/ASL/ASR/ROL/ROR; mask BigInt, truth table, mô phỏng chuyển động bit.
- Light/dark, sidebar thu gọn, menu mobile, reduced motion; giữ dữ liệu từng workspace và tùy chọn bằng LocalStorage. Xóa dữ liệu site trong trình duyệt để khôi phục mặc định.

## Quy ước và giới hạn

- Dấu `.` là dấu phân cách phần lẻ; khoảng trắng và `_` dùng để phân nhóm. DEC nhận thêm ký pháp khoa học. Precision của base converter là **cắt cụt**, không làm tròn; `≈` báo còn phần dư.
- Tối đa 4096 ký tự đầu vào, bit editor số nguyên 2–256 bit; arithmetic/bitwise/shift 2–128 bit, tích đầy đủ tối đa 256 bit; shift count 0–1024. Tối đa 128 bước chi tiết, không ảnh hưởng kết quả cuối. Editor tự tăng độ rộng cho phần nguyên; giá trị cần hơn 256 bit vẫn chuyển đổi được nhưng không sửa qua editor. Phần lẻ nguồn dài hơn 128 chữ số được bảo vệ bằng editor chỉ đọc.
- DEC arithmetic là giá trị số; BIN/OCT/HEX là **mẫu bit** theo độ rộng và biểu diễn đã chọn. Kết quả BIN/OCT/HEX có độ rộng là mẫu bit lưu trữ, DEC là giá trị được giải mã. Unsigned full-precision subtraction âm hiển thị dấu `−`, vì unsigned không có mã âm.
- Carry/Borrow xét các mẫu bit unsigned, V xét miền kết quả signed; Z/N xét giá trị lưu. Trừ dùng Borrow riêng, không gán ngầm carry là not-borrow. Khi tràn sign-magnitude/bù 1, giữ các bit độ lớn thấp và dấu kết quả; giải thích trong UI. Nhân signed tính trị tuyệt đối, xác định dấu, rồi mã hóa lại.
- ASR luôn sao chép MSB; khi chọn unsigned chỉ thay đổi cách đọc DEC. ASL/LSL kiểm tra overflow theo miền đang chọn. Rotate đưa bit quay lại đầu kia, count tương đương modulo bit width.
- FP custom: sign 0 hoặc 1; exponent 2–11; fraction 1–112; tổng tối đa 128 bit; bias ±4096. Mặc định **nearest, ties to even**. IEEE-like dành exp=0 cho zero/subnormal và exp=all-1 cho Inf/NaN. FP8 preset là quy ước IEEE-like phục vụ bài tập, **không mặc định E4M3FN**.
- Custom explicit lưu cả integer bit trong trường significand (fraction bits ở UI là tổng số bit được lưu). All-finite dùng toàn bộ exponent, không có Inf/NaN. All-finite + hidden không có mã 0; đầu vào 0 báo lỗi, underflow về số hữu hạn nhỏ nhất. Không mô phỏng x87 pseudo-specials. Bit pattern explicit không chuẩn hóa vẫn được giải mã theo công thức đã cấu hình.
- Giá trị float hiển thị tối đa 128 chữ số thập phân; dạng phân số N/D bên dưới giữ giá trị chính xác, kể cả subnormal Binary64. Sai số tương đối không xác định khi đầu vào 0 hoặc kết quả đặc biệt. Infinity/NaN không có actual exponent hoặc significand hữu hạn.
- Animation phát lại trace đã tính, dùng CSS/WAAPI và có cleanup. Performance đo ở Chrome local, không bảo đảm FPS trên mọi thiết bị.

## Source

`src/engine/`: converter, signed, floatingPoint, arithmetic, complement, bitwise, shift, validation, types. `src/components.tsx`: UI và simulation dùng chung; `src/pages/`: các workspace; `src/styles.css`: token màu/font và responsive; `tests/`: kiểm thử bằng đáp án chuẩn độc lập, exhaustive Binary16 và đối chiếu DataView.
