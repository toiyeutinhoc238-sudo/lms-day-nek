# Hệ thống học trực tuyến (LMS)

Hệ thống quản lý học tập miễn phí, xây dựng bằng MERN, có đăng nhập Google, phân quyền học viên và quản trị viên, quản lý khóa học và bài giảng, triển khai thành một dịch vụ duy nhất trên Render.

## Tính năng

- Đăng ký, đăng nhập bằng email và mật khẩu hoặc **đăng nhập Google** (Google Identity Services / OAuth 2.0)
- Phân quyền **USER** (học viên) và **ADMIN** (quản trị viên), có **bảng quản trị** để cấp hoặc bỏ quyền quản trị và quản lý khóa học, bài giảng
- Tự cấp quyền quản trị cho các email khai trong biến `ADMIN_EMAILS`
- Bài giảng là video tải lên hoặc **link YouTube**, cả hai đều dừng được để hỏi học viên
- Bảng quản trị còn có hộp tin nhắn liên hệ, nút tạo liên kết đặt lại mật khẩu cho học viên và mục tình trạng hệ thống
- Danh mục khóa học có tìm kiếm (gõ không dấu cũng được), lọc theo danh mục và sắp xếp; mọi người dùng đã đăng nhập đều học miễn phí
- Giao diện **sáng và tối**: theo cài đặt của thiết bị, đổi được bằng nút trên thanh điều hướng và được ghi nhớ
- Dùng được từ điện thoại màn hình hẹp đến máy tính; mọi số liệu trên màn hình đều đếm từ dữ liệu thật
- Một Web Service duy nhất trên Render: Express phục vụ cả `/api/v1` và giao diện React đã build trên cùng một địa chỉ

**Công nghệ:** Node.js, Express 5, MongoDB (Mongoose 9), Google Auth Library, React 19, `@react-oauth/google`, Redux Toolkit, React Router 8, Vite 8, Tailwind CSS 4, DaisyUI 5.

**Trình duyệt hỗ trợ:** Chrome và Edge 111 trở lên, Firefox 128 trở lên, Safari 16.4 trở lên.

## Ảnh, video và email

Web chạy được ngay chỉ với MongoDB. Cloudinary và email là tùy chọn.

**Video YouTube.** Khi thêm bài giảng, chọn **Dán link YouTube**. Video phát thẳng từ YouTube nên không tốn dung lượng hay băng thông của web, và câu hỏi dừng video vẫn hoạt động. Cần biết:

- Video để **Công khai** hoặc **Không công khai** và cho phép nhúng. Video **Riêng tư** không phát được.
- Chỉ dùng video của mình hoặc video được phép dùng.
- Học sinh có thể mở video trên YouTube và xem mà không bị dừng để hỏi.
- YouTube có thể chèn quảng cáo. Chủ video xóa hoặc ẩn video thì bài giảng không phát được nữa.
- Mạng chặn YouTube thì không xem được; web sẽ báo lỗi chứ không cho xem bỏ qua câu hỏi.
- Nếu web dành cho trẻ em, Google yêu cầu [khai báo với YouTube](https://support.google.com/youtube/answer/171780).

**Chưa cấu hình Cloudinary:** ảnh và video được lưu trong MongoDB, có hai giới hạn để web không bị đầy hay bị ngưng:

- Tổng dung lượng tệp tối đa 350 MB (gói MongoDB miễn phí có 512 MB, còn phải chứa bài làm của học sinh).
- Phát video tối đa 3 GB mỗi tháng. [Render miễn phí chỉ cho 5 GB băng thông mỗi tháng](https://render.com/pricing), vượt mà chưa gắn thẻ thì mọi dịch vụ bị tạm ngưng. Hết 3 GB thì video ngừng phát đến đầu tháng sau, phần còn lại vẫn chạy.

3 GB chỉ bằng khoảng 60 lượt xem một video 50 MB, **đủ để giáo viên chạy thử, không đủ cho một lớp**. Cho cả lớp thì dùng link YouTube hoặc Cloudinary.

**Cấu hình Cloudinary** (nên làm trước khi cho lớp xem video tải lên): video khi đó được phát thẳng từ Cloudinary, không tốn băng thông Render. [Gói miễn phí có 25 credit mỗi tháng, không cần thẻ](https://cloudinary.com/documentation/billing_and_plans) (1 credit là 1 GB lưu trữ hoặc 1 GB phát video).

1. Người lớn tạo tài khoản tại cloudinary.com.
2. Xem **Cloud name** trên **Dashboard**; mở **Settings** → **API Keys** để sao chép **API Key** và **API Secret**.
3. Trên Render, mở service → **Environment**, thêm `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, rồi lưu. Không đưa secret vào mã nguồn.

Tệp tải lên sau đó nằm ở Cloudinary. Tệp tải trước đó vẫn ở MongoDB, vẫn xem được và video đó vẫn tính vào 3 GB. Chưa có nút thay video: xóa bài giảng sẽ xóa luôn câu hỏi trong video của bài đó và không xem lại được kết quả, nên hãy cấu hình Cloudinary **trước khi soạn bài thật**.

Trang **Quản trị** cho biết đã dùng bao nhiêu dung lượng, bao nhiêu lưu lượng video, và dịch vụ nào chưa cấu hình.

**Email** dùng để gửi thư đặt lại mật khẩu và báo có tin nhắn liên hệ. Không có email thì:

- Tin nhắn từ trang Liên hệ vẫn hiện ở trang **Quản trị**.
- Học sinh quên mật khẩu nhờ giáo viên bấm **Đặt lại mật khẩu** trong bảng người dùng để lấy liên kết dùng một lần (hết hạn sau 15 phút).

[Render miễn phí chặn cổng SMTP 25, 465 và 587](https://render.com/changelog/free-web-services-will-no-longer-allow-outbound-traffic-to-smtp-ports): muốn gửi email từ đó, hãy chọn nhà cung cấp hỗ trợ cổng 2525 (cổng này không nằm trong danh sách bị chặn) và đặt `SMTP_PORT=2525`, hoặc nâng gói Render.

## Câu hỏi trong video

Video bài giảng có thể tự dừng để hỏi học viên. Mỗi câu hỏi nhận một câu trả lời được lưu nguyên văn, hoặc do chatbot AI chấm và gợi ý.

**Giáo viên (ADMIN):** mở bài giảng, bấm **Soạn điểm dừng và câu hỏi**. Phát video đến chỗ muốn hỏi, bấm **Lấy thời điểm đang xem**, nhập tiêu đề và câu hỏi. Muốn dùng chatbot thì đánh dấu **Dùng chatbot**, nhập **Tiêu chí đạt** (bắt buộc), cách gợi ý và số lượt tối đa; học viên không nhìn thấy các ô này. Mở bài giảng để thử: video vẫn dừng nhưng tua tự do, không lưu gì, và bạn thấy bộ chấm đánh giá ra sao.

**Học viên:** video dừng ở mỗi câu hỏi và không tua qua được cho đến khi hoàn thành. Câu trả lời đầu tiên được giữ, kèm giờ mở câu hỏi và giờ hoàn thành. Với chatbot, video chạy tiếp khi:

- bộ chấm thấy đã đạt (đúng kết quả và cách làm), hoặc
- hết số lượt tối đa (đánh dấu `needs_help`), hoặc
- dịch vụ AI đang lỗi và học viên chọn xem tiếp (đánh dấu `ungraded`).

**Xem kết quả:** ở bài giảng, bấm **Xem câu trả lời của học sinh**. Trang có tổng hợp từng điểm dừng, bảng từng học sinh, hội thoại đầy đủ và nút **Tải CSV**.

- Tên và email được che cho đến khi bật **Hiện tên học sinh**, để chiếu trên lớp được. File CSV theo đúng chế độ đang chọn. Tên học sinh tự viết trong câu trả lời thì không che được.
- Khóa học có danh sách lớp thì trang liệt kê cả học viên **Chưa làm** và **Chưa đăng ký**. Không có danh sách thì chỉ liệt kê người đã mở ít nhất một câu hỏi.
- Thời gian tính từ lúc mở câu hỏi đến lúc xong, gồm cả lúc ngồi nghĩ hay rời máy. Không ghi được thì để trống.
- File CSV mở được bằng Google Sheets. Nếu Excel dồn hết vào một cột, dùng **Dữ liệu → Từ văn bản/CSV** và chọn dấu phẩy.
- Xóa điểm dừng, bài giảng hay khóa học không xóa câu trả lời và hội thoại đã lưu.
- Muốn xóa dữ liệu của một học viên: mở bài làm của em đó, chọn **Xóa dữ liệu của học sinh này**. Thao tác xóa câu trả lời, hội thoại và thời gian của em trong cả khóa học, không khôi phục được.
- Việc chặn tua chỉ ở trên trình duyệt: người rành kỹ thuật vẫn có thể mở thẳng tệp video.

### Bật chatbot (miễn phí với Cloudflare Workers AI)

1. Tạo tài khoản Cloudflare (người lớn đứng tên), vào trang **Workers AI**, chọn **Use REST API**.
2. Chọn **Create a Workers AI API Token**, tạo rồi sao chép token. Sao chép luôn **Account ID** ở cùng trang.
3. Trên Render, mở service → **Environment**, thêm `CLOUDFLARE_ACCOUNT_ID` và `AI_API_KEY` (token vừa tạo), rồi lưu. Không đưa token vào mã nguồn.

Chưa có hai biến này thì web vẫn chạy, mỗi câu hỏi chỉ nhận một câu trả lời.

- Gói miễn phí cho 10.000 neuron mỗi ngày (tính lại lúc 7 giờ sáng giờ Việt Nam). Hết hạn mức thì chatbot báo lỗi chứ không tính tiền, miễn là tài khoản vẫn ở gói Workers Free. Ước tính được vài trăm lượt chat mỗi ngày, chưa đo thực tế.
- Mỗi tài khoản học viên gửi tối đa 10 tin mỗi phút và 100 tin mỗi ngày.
- Nội dung câu hỏi, ghi chú của giáo viên và hội thoại được gửi tới Cloudflare; tên và email học viên thì không. Theo [tài liệu của Cloudflare](https://developers.cloudflare.com/workers-ai/platform/data-usage/), nội dung không được dùng để huấn luyện mô hình.
- Chatbot có thể chấm hoặc gợi ý sai. Giáo viên nên thử từng câu hỏi trước khi cho học viên dùng, và cần sự đồng ý của phụ huynh với học viên chưa đủ tuổi.
- Muốn dùng dịch vụ khác nói cùng định dạng OpenAI thì đặt `AI_BASE_URL`, `AI_MODEL` và `AI_API_KEY`.

## Trước khi cho học sinh dùng

1. **Nơi để video.** Dùng link YouTube, hoặc cấu hình Cloudinary trước khi soạn bài thật (xem mục [Ảnh, video và email](#ảnh-video-và-email)).
2. **Danh sách lớp.** Ở trang bài giảng của khóa học, bấm **Danh sách lớp** và dán danh sách, mỗi dòng một email hoặc họ tên kèm email. Bật **Chỉ học sinh trong danh sách được xem** để người ngoài lớp không mở được bài giảng. Học viên tự đăng ký (hoặc đăng nhập Google) bằng đúng email đó.
   - Đăng ký bằng mật khẩu không xác minh email, nên người biết email của bạn cùng lớp có thể đăng ký trước. Kiểm tra cột **Tài khoản** nếu nghi ngờ.
   - Giới hạn này áp dụng trong web; ai có đường dẫn trực tiếp của tệp video (ở Cloudinary hay trong MongoDB) vẫn mở được.
3. **Quyền riêng tư.** Trang `/privacy` mô tả dữ liệu được lưu, ai xem được và gửi đi đâu. Đọc lại cho đúng với đơn vị của bạn trước khi dùng. Trang này không thay cho văn bản đồng ý của phụ huynh: với học viên dưới 18 tuổi, nên xin chữ ký đồng ý của phụ huynh và học viên.
4. **Báo cáo câu trả lời AI.** Học viên bấm **Báo cáo** dưới câu trả lời của trợ lý. Câu bị báo cáo hiện ở đầu trang **Quản trị** cho đến khi giáo viên bấm **Đã xem**. Web không gửi email hay thông báo, nên giáo viên cần vào xem thường xuyên.
5. **Người lớn chạy thử.** Tự làm một lượt bằng tài khoản học viên trên video thật, cả trên điện thoại, và thử chatbot với vài câu trả lời sai trước khi mở cho lớp.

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
| `CLOUDFLARE_ACCOUNT_ID`, `AI_API_KEY` | tùy chọn | Bật chatbot ở điểm dừng trong video (xem mục trên) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | nên có | Lưu ảnh và video trên Cloudinary thay vì MongoDB (xem mục trên) |
| `FILE_STORAGE_LIMIT_MB`, `VIDEO_TRAFFIC_LIMIT_GB` | tùy chọn | Giới hạn khi lưu trong MongoDB, mặc định `350` và `3` |
| `MAX_VIDEO_UPLOAD_MB` | tùy chọn | Kích thước tối đa một video, mặc định `50` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `CONTACT_US_EMAIL` | tùy chọn | Thư đặt lại mật khẩu và thư báo tin nhắn liên hệ |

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

- `npm --prefix Server test`: test API, đăng nhập, phân quyền và lưu tệp trên MongoDB tạm trong bộ nhớ. Trong lúc test, Cloudinary, email, Google và mô hình AI được thay bằng bản giả lập, nên không có gì gửi ra ngoài.
- `npm --prefix Client run lint` và `npm --prefix Client run build`
