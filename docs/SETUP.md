# Cài đặt và triển khai Tet Gift Catalog

## 1. Tạo dự án Supabase

1. Mở [Supabase Dashboard](https://supabase.com/dashboard), chọn hoặc tạo một tổ chức dùng gói **Free**, rồi bấm **New project**.
2. Nhập tên dự án và đặt mật khẩu cơ sở dữ liệu. Ở **Region**, chọn **Southeast Asia (Singapore)** (`ap-southeast-1`) để giảm độ trễ khi truy cập từ Việt Nam. Bấm **Create new project** và chờ dự án sẵn sàng.

## 2. Tạo bảng và nạp dữ liệu mẫu

Trong dự án vừa tạo, mở **SQL Editor → New query**:

1. Sao chép toàn bộ nội dung [`supabase/schema.sql`](../supabase/schema.sql) vào trình soạn thảo và bấm **Run**. Đợi lệnh chạy thành công.
2. Mở truy vấn mới, dán toàn bộ nội dung [`supabase/seed.sql`](../supabase/seed.sql) và bấm **Run**. Tệp này nạp dữ liệu ban đầu cho catalog.

## 3. Tạo tài khoản quản trị và tắt đăng ký công khai

1. Vào **Authentication → Users → Add user**. Nếu có menu, chọn **Create new user**. Nhập email và mật khẩu cho một tài khoản quản trị, chọn **Auto Confirm User**, rồi tạo người dùng.
2. Vào **Authentication → Providers → Email → Allow new users to sign up**, chuyển sang **OFF** và lưu. Nếu giao diện không có tùy chọn tại đó, tìm **Allow new users to sign up** trong phần cấu hình chung của **Authentication**. Tài khoản đã tạo vẫn đăng nhập được.

Chỉ giữ tài khoản quản trị này trong danh sách người dùng: các chính sách RLS của dự án cấp quyền ghi cho vai trò `authenticated`, không giới hạn theo email hay ID người dùng.

## 4. Cấu hình `supabase-config.js`

Trong **Project Settings → API**, sao chép **Project URL** và **anon public key** của cùng dự án. Nếu dashboard tách mục API, xem **Data API** để lấy URL và **API Keys** để lấy khóa `anon` trong nhóm khóa cũ (`legacy`). Thay hai giá trị mẫu trong [`supabase-config.js`](../supabase-config.js):

```js
window.SUPABASE_CONFIG = {
  url: "https://YOUR_PROJECT.supabase.co",
  anonKey: "YOUR_ANON_KEY"
};
```

Có thể để khóa `anon` trong JavaScript phía trình duyệt: Row Level Security (RLS) cho phép khách đọc dữ liệu công khai nhưng không cho phép ghi nếu chưa đăng nhập. Khi chỉ có một tài khoản đã xác thực như ở bước 3, chỉ quản trị viên có thể ghi. Không đưa khóa `service_role` hoặc khóa `secret` vào frontend vì các khóa đó bỏ qua RLS.

## 5. Triển khai lên Cloudflare Pages

Trong [Cloudflare Dashboard](https://dash.cloudflare.com/), vào **Workers & Pages → Create application** và chọn một trong hai cách:

- **Kết nối Git:** Chọn **Pages → Connect to Git**, chọn kho mã nguồn và nhánh chứa cấu hình ở bước 4. Đặt **Framework preset** là `None`, để trống **Build command**, đặt **Build output directory** là `/` (thư mục gốc của repo), rồi chọn **Save and Deploy**.
- **Direct Upload:** Chọn **Get started → Drag and drop your files**. Tải lên một thư mục hoặc tệp ZIP với `index.html`, `admin.html`, `catalog-core.js`, `supabase-config.js`, `assets/` và `docs/SETUP.md` ngay ở gốc nội dung triển khai; giữ nguyên cấu trúc thư mục. Không cần bước build. Đặt tên dự án và chọn **Deploy site**.

Khi triển khai xong, mở địa chỉ `https://<ten-du-an>.pages.dev` mà Cloudflare cung cấp.

## 6. Kiểm tra nhanh sau khi triển khai

- [ ] Mở `/admin.html` và đăng nhập bằng email, mật khẩu đã tạo. Cloudflare Pages có thể tự chuyển `/admin.html` sang `/admin` và `/index.html` sang `/`.
- [ ] Đổi **Số Zalo** và **Hotline hiển thị**, bấm **Lưu thông tin**, rồi tải lại `/index.html` để kiểm tra số hiển thị và đích của liên kết Zalo.
- [ ] Bấm **Sửa** trên một hộp đang bán, chọn ảnh JPG, PNG hoặc WebP (tối đa 5 MB), rồi bấm **Lưu hộp quà**. Tải lại `/index.html` để xác nhận ảnh mới xuất hiện.
- [ ] Tắt công tắc của hộp đó để hộp chuyển sang **Tạm ẩn**. Tải lại `/index.html` để xác nhận hộp không còn hiển thị. Khôi phục dữ liệu thử nếu cần.
