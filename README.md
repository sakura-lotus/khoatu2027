# Khoá tu cho người Việt tại Nhật 2027

Trang web tĩnh (HTML/CSS/JS thuần, không cần build) giới thiệu khoá tu 1–3/5/2027 tại chùa Đại Ân, Saitama và nhận đăng ký. Trang đặt trên GitHub Pages. Đăng ký được gửi tới một Google Apps Script và ghi vào Google Sheet.

```
index.html          Trang thông tin
register.html       Trang đăng ký
assets/config.js    Cấu hình: URL của Apps Script (registrationEndpoint)
assets/favicon-*.png
photos/             Ảnh thật của các khoá tu (band-group, join-hall, reg-field, g1–g9)
apps-script/        Mã phía máy chủ: Code.gs, Content.gs (nội dung thư tiếng Việt), appsscript.json
```

## 1. Tạo nơi nhận đăng ký (Google Apps Script)

1. Tạo một Google Sheet mới, ví dụ "Đăng ký khoá tu 2027".
2. Tiện ích mở rộng (Extensions) → Apps Script. Dán nội dung `apps-script/Code.gs` vào `Code.gs`, và tạo thêm một tệp script tên `Content` rồi dán nội dung `apps-script/Content.gs` vào đó (chứa lời lẽ thư tiếng Việt). (Tuỳ chọn) dán `apps-script/appsscript.json` vào tệp kê khai.
3. Chọn hàm `setup`, bấm Chạy và cấp quyền.
4. Triển khai (Deploy) → Tạo bản triển khai mới → Ứng dụng web (Web app). Execute as: Me. Who has access: Anyone. Sao chép URL dạng `https://script.google.com/macros/s/.../exec`.
5. Mở URL đó trên trình duyệt. Nếu thấy `{"ok":true,"service":"registration"}` là chạy.

Khi sửa `Code.gs` sau này: Triển khai → Quản lý bản triển khai → bút chì → Phiên bản: Mới → Triển khai.

### Thư xác nhận gửi cho người đăng ký

Sau mỗi đăng ký, người đăng ký nhận một thư có bản sao thông tin của họ. Thư gửi từ tài khoản Google đã triển khai Apps Script, và khi người nhận trả lời thì thư về `sakuralotus-bcs@googlegroups.com`.

- Chạy lại `setup` một lần: script tạo tab `EmailTemplate` trong Sheet với nội dung tiếng Việt mặc định (ô A1 là tiêu đề, ô A2 là nội dung, có `{{name}}` và `{{summary}}`). Nếu tab này còn nội dung tiếng Anh mặc định cũ, `setup` tự thay bằng tiếng Việt.
- Toàn bộ thư, gồm cả tên các mục trong bản sao đăng ký, là tiếng Việt. Muốn đổi lời lẽ, sửa ô A1/A2 trong tab `EmailTemplate`; muốn quay về mặc định, chạy hàm `resetEmailTemplate`.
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

Hai trang đã có thẻ Open Graph (tiêu đề, mô tả, ảnh `assets/og-image.png` 1200x630), đã điền sẵn địa chỉ `https://sakura-lotus.github.io/khoatu2027/`. Nếu sau này đổi tên repo hoặc dùng tên miền riêng, sửa lại các dòng `og:url`, `og:image`, `twitter:image` trong hai file HTML (tìm theo địa chỉ cũ).

Các ứng dụng lưu bộ nhớ đệm bản xem trước. Nếu đã gửi link trước khi sửa, dùng Facebook Sharing Debugger để làm mới; LINE và Zalo thường tự cập nhật sau một thời gian hoặc khi dùng link có thêm `?v=2` ở cuối.

## Việc cần làm trước khi công bố

- Điền mục "Chủ đề" đang ghi "Sẽ thông báo" trong `index.html` khi đã có.
- Kiểm tra lại quyền sử dụng ảnh có gương mặt, nhất là trẻ em, trong `photos/`.
- Google Sheet chứa email, số điện thoại và thông tin sức khoẻ: chỉ chia sẻ cho Ban tổ chức. Nên có người duyệt trước khi mở công khai.
- Thử đăng ký một lần bằng thông tin giả và kiểm tra dòng mới trong Sheet.

## Cập nhật khi đã có bản cũ trên GitHub và Apps Script

1. Chép đè `index.html`, `register.html`, thư mục `photos/` và `assets/og-image.png`. Gói cập nhật này không kèm `assets/config.js`, nên tệp đó trên GitHub của anh chị được giữ nguyên (nó chứa địa chỉ Apps Script). Nếu dựng repo mới thì tạo `assets/config.js` theo mục 2.
2. Trong Apps Script: dán `Code.gs` mới, thêm tệp `Content` (từ `Content.gs`), chạy `setup`, rồi Triển khai → Quản lý bản triển khai → Phiên bản: Mới → Triển khai.
3. Google Sheet: biểu mẫu mới có các cột khác biểu mẫu cũ. Tab `Registrations` cũ vẫn giữ dữ liệu cũ; nên đổi tên tab cũ (ví dụ `Registrations-old`) trước khi chạy `setup` để script tạo tab mới với đúng các cột.
