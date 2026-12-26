import { Link } from "react-router";

import PageHeader from "../Compontents/PageHeader";
import { usePageTitle } from "../Helpers/usePageTitle";

// Every statement here describes what the code does. Change this page when that changes.
const SECTIONS = [
    {
        title: "Hệ thống lưu gì",
        items: [
            "Tài khoản: họ tên, email, ảnh đại diện và mật khẩu đã được băm (không ai đọc lại được). Nếu đăng nhập bằng Google: tên, email, ảnh và mã tài khoản Google.",
            "Danh sách lớp: họ tên và email học sinh do giáo viên nhập.",
            "Khi học bài có câu hỏi trong video: lúc mở câu hỏi và lúc trả lời xong, câu trả lời, tin nhắn với trợ lý AI, kết quả chấm và các báo cáo về câu trả lời của AI.",
            "Biểu mẫu liên hệ: họ tên, email và nội dung bạn gửi, được giữ đến khi quản trị viên xóa; nếu web có cấu hình email thì nội dung cũng được gửi qua email.",
            "Nhật ký máy chủ: địa chỉ IP, thời gian, trang được gọi và loại trình duyệt.",
        ],
    },
    {
        title: "Ai xem được",
        items: [
            "Giáo viên và quản trị viên của hệ thống xem được tài khoản, câu trả lời và cuộc trò chuyện với trợ lý AI.",
            "Học sinh không xem được câu trả lời của nhau.",
            "Ảnh và video đã tải lên có địa chỉ riêng: ai có địa chỉ đó đều mở được, kể cả khi không đăng nhập.",
            "Video YouTube thì ai xem được tùy theo cài đặt của video đó trên YouTube.",
            "Giáo viên không đọc được mật khẩu, nhưng có thể tạo liên kết để học sinh đặt lại mật khẩu.",
        ],
    },
    {
        title: "Dịch vụ bên ngoài",
        note: "Hệ thống chạy trên dịch vụ của bên khác, máy chủ của họ có thể đặt ngoài Việt Nam.",
        items: [
            "Render chạy trang web. MongoDB lưu cơ sở dữ liệu, gồm cả ảnh và video; nếu web được cấu hình Cloudinary thì ảnh và video tải lên sau đó lưu ở Cloudinary.",
            "Trợ lý AI chạy trên một dịch vụ AI bên ngoài (mặc định là Cloudflare Workers AI). Dịch vụ này nhận câu hỏi, ghi chú của giáo viên và nội dung cuộc trò chuyện; hệ thống không gửi kèm tên hay email của học sinh.",
            "Một dịch vụ email, nếu được cấu hình, gửi thư đặt lại mật khẩu và thư liên hệ.",
            "Google, khi bạn chọn đăng nhập bằng Google. Nút đăng nhập của Google có thể đặt cookie riêng của Google.",
            "YouTube (của Google), khi bài giảng là video YouTube: trình duyệt của bạn tải video thẳng từ YouTube, nên Google nhận được địa chỉ IP và thông tin xem video. Web dùng chế độ tăng cường quyền riêng tư (youtube-nocookie.com): lượt xem này không được dùng để cá nhân hóa YouTube của bạn.",
        ],
    },
    {
        title: "Cookie",
        items: [
            "Một cookie giữ phiên đăng nhập. Lựa chọn giao diện sáng hay tối được lưu ngay trên trình duyệt của bạn.",
            "Hệ thống không tự đặt cookie quảng cáo hay công cụ theo dõi. Khi bạn xem video YouTube, YouTube có thể lưu dữ liệu riêng của họ trên trình duyệt.",
        ],
    },
    {
        title: "Lưu bao lâu, xóa thế nào",
        items: [
            "Dữ liệu học tập được giữ cho đến khi giáo viên xóa. Giáo viên xóa được toàn bộ dữ liệu của một học sinh trong một khóa học.",
            "Xóa khóa học thì danh sách lớp bị xóa theo, còn câu trả lời của học sinh vẫn được giữ.",
            "Bạn sửa được họ tên và ảnh đại diện trong trang Hồ sơ. Hệ thống chưa có nút tự xóa tài khoản: hãy gửi yêu cầu.",
        ],
    },
];

function Privacy() {
    usePageTitle("Quyền riêng tư");

    return (
        <article className="mx-auto max-w-3xl space-y-6 px-4 py-10">
            <PageHeader title="Quyền riêng tư" subtitle="Hệ thống thu thập gì về bạn, ai xem được và giữ bao lâu." />

            <p className="notice [--notice-colour:var(--color-info)]">
                <span>
                    Nếu bạn dưới 18 tuổi, hãy hỏi cha mẹ hoặc người giám hộ trước khi dùng. Trợ lý AI không phải người, có
                    thể trả lời sai; đừng gửi cho trợ lý thông tin cá nhân, và bấm “Báo cáo” nếu câu trả lời không phù
                    hợp.
                </span>
            </p>

            {SECTIONS.map((section) => (
                <section key={section.title} className="surface space-y-3 p-5">
                    <h2 className="text-xl font-semibold">{section.title}</h2>
                    {section.note && <p className="text-base-content/75">{section.note}</p>}
                    <ul className="list-disc space-y-2 pl-5 text-base-content/85">
                        {section.items.map((item) => (
                            <li key={item}>{item}</li>
                        ))}
                    </ul>
                </section>
            ))}

            <p>
                Muốn xem, sửa hoặc xóa dữ liệu của mình, hãy nói với thầy cô hoặc gửi yêu cầu qua{" "}
                <Link to="/contact" className="link link-primary">
                    trang Liên hệ
                </Link>
                .
            </p>
        </article>
    );
}

export default Privacy;
