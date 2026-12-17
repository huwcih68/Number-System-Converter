# BitLab

Phòng thực hành Kiến trúc máy tính chạy hoàn toàn trên trình duyệt: React + TypeScript + Vite, CSS thuần, Lucide SVG;

## Chạy local

Yêu cầu Node.js 22+ (đã kiểm tra bằng Node 24) và npm. Chỉ cần cài Chrome nếu chạy kiểm thử trình duyệt bằng `npm run test:e2e`.

```sh
git clone https://github.com/huwcih68/Number-System-Converter.git bitlab
cd bitlab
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

## Thử nhanh các công cụ

### Chuyển đổi hệ cơ số

1. Chọn **Base Converter** ở thanh bên, nhập `87.625` vào ô **DEC**. Ô đang nhập là cơ số nguồn; các ô còn lại tự cập nhật.
2. Đối chiếu kết quả: **BIN** = `1010111.101`, **OCT** = `127.5`, **HEX** = `57.A`.
3. Bật **Show steps**, chọn cơ số đích trong **Conversion walkthrough** để xem các bước chuyển đổi.
4. Mở **Tùy chọn** để đổi precision hoặc bật phân nhóm chữ số. Thử DEC `0.1` với precision 8: BIN = `0.00011001`, có dấu `≈` vì phần lẻ bị cắt và vẫn còn dư.

Có thể nhập trực tiếp vào BIN, OCT hoặc HEX để đổi cơ số nguồn. Ví dụ HEX `A.F` tương ứng DEC `10.9375`. Nếu nhập BIN `102`, ứng dụng báo lỗi vì hệ nhị phân chỉ có chữ số `0` và `1`.

### Phân biệt giá trị và mẫu bit

Trong **Signed & Unsigned**, đặt độ rộng 8 bit và thử giá trị DEC `-42`:

| Biểu diễn | Mẫu bit 8 bit |
| --- | --- |
| Sign-magnitude | `10101010` |
| Bù 1 | `11010101` |
| Bù 2 | `11010110` |

Với 8 bit, unsigned có miền `0…255`, bù 2 có miền `-128…127`, còn sign-magnitude và bù 1 có miền `-127…127`. Chọn biểu diễn phù hợp trước khi đọc giá trị của một mẫu bit.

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

## Nhận diện

BitLab dùng dấu vi mạch “01” tại `public/favicon.svg`, đồng thời làm favicon và logo trong `src/Brand.tsx`. Wordmark dùng Lora Bold có sẵn; “Bit” theo màu BIN, “Lab” theo màu HEX và sắc đậm tương ứng ở light mode. CSS tại `src/styles.css` xử lý glow nhẹ, hover/focus và thu gọn sidebar, tôn trọng reduced motion, không chạy lặp.

## Source

`src/engine/`: converter, signed, floatingPoint, arithmetic, complement, bitwise, shift, validation, types. `src/components.tsx`: UI và simulation dùng chung; `src/pages/`: các workspace; `src/styles.css`: token màu/font và responsive; `tests/`: kiểm thử bằng đáp án chuẩn độc lập, exhaustive Binary16 và đối chiếu DataView. aaaaaaaa

