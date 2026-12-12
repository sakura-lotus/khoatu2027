# Khoá tu mùa Xuân 2027 cho người Việt tại Nhật

Trang web tĩnh (HTML/CSS/JS thuần, không cần build) giới thiệu khoá tu 1–3/5/2027 tại chùa Đại Ân, Saitama và nhận đăng ký. Trang đặt trên GitHub Pages. Đăng ký được gửi tới một Google Apps Script và ghi vào Google Sheet.

```
index.html          Trang thông tin
register.html       Trang đăng ký
assets/config.js    Cấu hình: URL của Apps Script (registrationEndpoint)
assets/favicon-*.png
photos/             6 ảnh minh hoạ (thay bằng ảnh thật cùng tên)
apps-script/        Mã phía máy chủ: Code.gs, appsscript.json
```

## 1. Tạo nơi nhận đăng ký (Google Apps Script)

1. Tạo một Google Sheet mới, ví dụ "Đăng ký khoá tu 2027".
2. Tiện ích mở rộng (Extensions) → Apps Script. Dán nội dung `apps-script/Code.gs` vào `Code.gs`. (Tuỳ chọn) dán `apps-script/appsscript.json` vào tệp kê khai.
3. Chọn hàm `setup`, bấm Chạy và cấp quyền.
4. Triển khai (Deploy) → Tạo bản triển khai mới → Ứng dụng web (Web app). Execute as: Me. Who has access: Anyone. Sao chép URL dạng `https://script.google.com/macros/s/.../exec`.
5. Mở URL đó trên trình duyệt. Nếu thấy `{"ok":true,"service":"registration"}` là chạy.

Khi sửa `Code.gs` sau này: Triển khai → Quản lý bản triển khai → bút chì → Phiên bản: Mới → Triển khai.

### Thư xác nhận gửi cho người đăng ký

Sau mỗi đăng ký, người đăng ký nhận một thư có bản sao thông tin của họ. Thư gửi từ tài khoản Google đã triển khai Apps Script, và khi người nhận trả lời thì thư về `sakuralotus-bcs@googlegroups.com`.

- Chạy lại `setup` một lần: script tạo tab `EmailTemplate` trong Sheet (ô A1 là tiêu đề, ô A2 là nội dung, có `{{name}}` và `{{summary}}`).
- Thay nội dung tiếng Anh mặc định bằng nội dung tiếng Việt trong `apps-script/email-template.vi.txt`.
- Chỉnh các hằng số đầu `Code.gs` nếu cần: `SEND_CONFIRMATION` (tắt/bật), `MAX_CONFIRMATIONS_PER_DAY` (mặc định 80, vì Gmail thường giới hạn khoảng 100 thư mỗi ngày), `REPLY_TO_EMAIL`.
- Sau khi sửa, tạo bản triển khai mới. Lần đầu có thể Google hỏi cấp thêm quyền gửi thư.
- Thư thường vào hộp thư rác lần đầu; trang đã nhắc người đăng ký kiểm tra thư rác.

## 2. Cấu hình trang

Mở `assets/config.js` và dán URL vào `registrationEndpoint`:

```js
window.SITE_CONFIG = {
  registrationEndpoint: 'https://script.google.com/macros/s/.../exec'
};
```

URL này là địa chỉ công khai, không phải bí mật. Không đưa mật khẩu hoặc khoá API vào repo.

## 3. Đưa lên GitHub Pages

1. Tạo repo trên GitHub, đẩy toàn bộ thư mục này lên nhánh `main`.
2. Settings → Pages → Build and deployment → Source: "Deploy from a branch", Branch: `main`, thư mục `/ (root)` → Save.
3. Sau 1–2 phút trang có tại `https://<tài-khoản>.github.io/<tên-repo>/`.

Nếu chưa điền `registrationEndpoint`, form vẫn mở được nhưng khi gửi sẽ hiện thông báo kèm nút sao chép thông tin để gửi qua email.

## Xem trước khi chia sẻ link (Facebook, Zalo, LINE...)

Hai trang đã có thẻ Open Graph (tiêu đề, mô tả, ảnh `assets/og-image.png` 1200x630). Địa chỉ ảnh bắt buộc là đường dẫn đầy đủ, nên sau khi biết địa chỉ GitHub Pages, chạy một lần:

```sh
./set-site-url.sh https://<tài-khoản>.github.io/<tên-repo>/
```

Rồi commit và push. Nếu không chạy lệnh này, thẻ vẫn chứa địa chỉ giữ chỗ `YOUR-ACCOUNT` và ảnh sẽ không hiện.

Các ứng dụng lưu bộ nhớ đệm bản xem trước. Nếu đã gửi link trước khi sửa, dùng Facebook Sharing Debugger để làm mới; LINE và Zalo thường tự cập nhật sau một thời gian hoặc khi dùng link có thêm `?v=2` ở cuối.

## Việc cần làm trước khi công bố

- Điền các mục đang ghi "Sẽ thông báo" trong `index.html`: chủ đề, chi phí, hạn đăng ký.
- Thay 6 ảnh trong `photos/` bằng ảnh thật và bỏ nhãn "Ảnh minh hoạ".
- Google Sheet chứa email, số điện thoại và thông tin sức khoẻ: chỉ chia sẻ cho Ban tổ chức. Nên có người duyệt trước khi mở công khai.
- Thử đăng ký một lần bằng thông tin giả và kiểm tra dòng mới trong Sheet.
