# Hệ thống học trực tuyến (LMS)

Hệ thống quản lý học tập miễn phí, xây dựng bằng MERN, có đăng nhập Google, phân quyền học viên và quản trị viên, quản lý khóa học và bài giảng, triển khai thành một dịch vụ duy nhất trên Render.

## Tính năng

- Đăng ký, đăng nhập bằng email và mật khẩu hoặc **đăng nhập Google** (Google Identity Services / OAuth 2.0)
- Phân quyền **USER** (học viên) và **ADMIN** (quản trị viên), có **bảng quản trị** để cấp hoặc bỏ quyền quản trị và quản lý khóa học, bài giảng
- Tự cấp quyền quản trị cho các email khai trong biến `ADMIN_EMAILS`
- Danh mục khóa học có tìm kiếm và lọc theo danh mục; mọi người dùng đã đăng nhập đều học miễn phí
- Một Web Service duy nhất trên Render: Express phục vụ cả `/api/v1` và giao diện React đã build trên cùng một địa chỉ

**Công nghệ:** Node.js, Express 5, MongoDB (Mongoose 9), Google Auth Library, React 19, `@react-oauth/google`, Redux Toolkit, React Router, Vite, Tailwind CSS, DaisyUI.

## Chạy thử nhanh

API:

```bash
cd Server
npm install
cp .env.example .env   # điền JWT_SECRET, MONGODB_URL, GOOGLE_CLIENT_ID, ADMIN_EMAILS
npm run dev            # http://localhost:5000
```

Giao diện web (mở terminal thứ hai):

```bash
cd Client
npm install
npm run dev            # http://localhost:5173
```

## Cấu hình (`Server/.env`)

| Biến | Khi nào cần | Tác dụng |
| --- | --- | --- |
| `JWT_SECRET` | luôn cần | Ký phiên đăng nhập. Dùng chuỗi ngẫu nhiên dài. |
| `MONGODB_URL` | khi chạy thật | Chuỗi kết nối MongoDB Atlas (gói miễn phí M0 dùng được) |
| `GOOGLE_CLIENT_ID` | đăng nhập Google | Google OAuth 2.0 Web Client ID |
| `ADMIN_EMAILS` | tùy chọn | Các email, cách nhau bằng dấu phẩy, được cấp quyền `ADMIN` khi đăng ký hoặc đăng nhập |
| `NODE_ENV` | chạy ở máy | `development` khi chạy ở máy; `production` trên Render |
| `PORT` | tùy chọn | Mặc định `5000` (Render tự đặt) |
| `FRONTEND_URL` | tùy chọn | Trên Render (một dịch vụ) được tự nhận từ `RENDER_EXTERNAL_URL` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | tải tệp lên | Tài khoản Cloudinary (có gói miễn phí) để lưu ảnh và video |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `CONTACT_US_EMAIL` | gửi email | Thư đặt lại mật khẩu và thư từ trang Liên hệ |

## Triển khai trên Render (gói miễn phí, một dịch vụ)

File `render.yaml` kèm theo triển khai cả giao diện và server trong một Web Service:

- **Lệnh build:** `npm --prefix Client install --include=dev && npm --prefix Client run build && npm --prefix Server install --omit=dev`
- **Lệnh chạy:** `npm --prefix Server start`
- **Đường dẫn kiểm tra hoạt động:** `/ping`

## Kiểm thử

- `npm --prefix Server test`: test API, đăng nhập và phân quyền trên MongoDB tạm trong bộ nhớ.
- `npm --prefix Client run lint` và `npm --prefix Client run build`
