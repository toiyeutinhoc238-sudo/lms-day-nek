# Hệ thống học trực tuyến (LMS)

Hệ thống quản lý học tập miễn phí, xây dựng bằng MERN, có đăng nhập Google, phân quyền học viên và quản trị viên, quản lý khóa học và bài giảng, triển khai thành một dịch vụ duy nhất trên Render.

## Tính năng

- Đăng ký, đăng nhập bằng email và mật khẩu hoặc **đăng nhập Google** (Google Identity Services / OAuth 2.0)
- Phân quyền **USER** (học viên) và **ADMIN** (quản trị viên), có **bảng quản trị** để cấp hoặc bỏ quyền quản trị và quản lý khóa học, bài giảng
- Tự cấp quyền quản trị cho các email khai trong biến `ADMIN_EMAILS`
- Danh mục khóa học có tìm kiếm (gõ không dấu cũng được), lọc theo danh mục và sắp xếp; mọi người dùng đã đăng nhập đều học miễn phí
- Giao diện **sáng và tối**: theo cài đặt của thiết bị, đổi được bằng nút trên thanh điều hướng và được ghi nhớ
- Dùng được từ điện thoại màn hình hẹp đến máy tính; mọi số liệu trên màn hình đều đếm từ dữ liệu thật
- Một Web Service duy nhất trên Render: Express phục vụ cả `/api/v1` và giao diện React đã build trên cùng một địa chỉ

**Công nghệ:** Node.js, Express 5, MongoDB (Mongoose 9), Google Auth Library, React 19, `@react-oauth/google`, Redux Toolkit, React Router 8, Vite 8, Tailwind CSS 4, DaisyUI 5.

**Trình duyệt hỗ trợ:** Chrome và Edge 111 trở lên, Firefox 128 trở lên, Safari 16.4 trở lên.

## Câu hỏi trong video

Video bài giảng có thể tự dừng để hỏi học viên. Chưa có AI chấm: câu trả lời được lưu lại nguyên văn.

**Giáo viên (ADMIN):** mở bài giảng, bấm **Soạn điểm dừng và câu hỏi**. Phát video đến chỗ muốn hỏi, bấm **Lấy thời điểm đang xem**, nhập tiêu đề và câu hỏi. Các ô mục tiêu, tiêu chí đạt và cách gợi ý được lưu sẵn cho chatbot sau này, học viên không nhìn thấy. Khi xem thử, video vẫn dừng nhưng tua tự do và không lưu gì.

**Học viên:** video dừng ở mỗi câu hỏi và không tua qua được cho đến khi gửi câu trả lời. Câu trả lời đầu tiên được giữ, kèm giờ mở câu hỏi và giờ trả lời.

- Trang để giáo viên đọc câu trả lời chưa có. Dữ liệu nằm trong bộ sưu tập `stopprogresses` của MongoDB.
- Xóa điểm dừng, bài giảng hay khóa học không xóa câu trả lời đã gửi.
- Việc chặn tua chỉ ở trên trình duyệt: người rành kỹ thuật vẫn có thể mở thẳng tệp video.

## Chạy thử nhanh

Cần Node.js 22.22 trở lên (khuyên dùng bản 24, ghi trong `.node-version`).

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
| `KEEP_ALIVE` | tùy chọn | Trên Render, mặc định bật: server tự gọi `/ping` mỗi 5 phút để gói miễn phí không ngủ. Đặt `false` để tắt |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | tải tệp lên | Tài khoản Cloudinary (có gói miễn phí) để lưu ảnh và video |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `CONTACT_US_EMAIL` | gửi email | Thư đặt lại mật khẩu và thư từ trang Liên hệ |

## Triển khai trên Render (gói miễn phí, một dịch vụ)

File `render.yaml` kèm theo triển khai cả giao diện và server trong một Web Service:

- **Lệnh build:** `npm --prefix Client ci --include=dev && npm --prefix Client run build && npm --prefix Server ci --omit=dev`
- **Lệnh chạy:** `npm --prefix Server start`
- **Đường dẫn kiểm tra hoạt động:** `/ping`

### Giảm gián đoạn trên gói miễn phí

Render cho service miễn phí ngủ sau 15 phút không có truy cập. Người vào sau đó phải chờ server khởi động, có khi gặp trang lỗi 502.

- Server tự gọi địa chỉ công khai của mình mỗi 5 phút để không ngủ. Một service chạy liên tục dùng tối đa 744 trong 750 giờ miễn phí mỗi tháng của workspace. Nếu workspace còn service miễn phí khác, hãy đặt `KEEP_ALIVE=false`: hết giờ thì Render tạm ngưng mọi service miễn phí đến đầu tháng sau.
- Khi server đang khởi động, trang đang mở tự thử tải lại dữ liệu, tối đa khoảng 2 phút, rồi mới báo lỗi. Thao tác ghi (đăng nhập, lưu, tải tệp lên) không tự lặp lại.

Hai cách trên không ngăn được việc Render khởi động lại service miễn phí bất cứ lúc nào. Muốn không còn gián đoạn do gói miễn phí, hãy nâng lên gói trả phí.

## Kiểm thử

- `npm --prefix Server test`: test API, đăng nhập và phân quyền trên MongoDB tạm trong bộ nhớ. Trong lúc test, Cloudinary, email và Google được thay bằng bản giả lập, nên không có gì gửi ra ngoài.
- `npm --prefix Client run lint` và `npm --prefix Client run build`
