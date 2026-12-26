import { useEffect, useState } from "react";

import axiosInstance from "../Helpers/axiosinstance";

const number = (value) => value.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const megabytes = (bytes) => number(bytes / 1024 ** 2);
const gigabytes = (bytes) => number(bytes / 1024 ** 3);

/** What the server cannot do yet, and how much room is left for files, so nothing comes as a surprise. */
function SystemStatus() {
    const [status, setStatus] = useState(null);

    useEffect(() => {
        let cancelled = false;
        axiosInstance
            .get("/admin/status")
            .then(({ data }) => {
                if (!cancelled) setStatus(data);
            })
            // Only information: the dashboard works without it.
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    if (!status) return null;

    const { files, email, ai, google } = status;
    const notes = [];
    if (!email.configured) {
        notes.push(
            "Web chưa gửi được email. Học sinh quên mật khẩu cần bạn tạo liên kết đặt lại trong bảng người dùng bên dưới; tin nhắn liên hệ vẫn hiện ở trang này."
        );
    } else if (email.portMayBeBlocked) {
        notes.push("Render gói miễn phí chặn cổng email đang cấu hình. Đặt SMTP_PORT=2525 với nhà cung cấp hỗ trợ cổng này.");
    }
    if (!ai.configured) notes.push("Chatbot AI chưa bật: câu hỏi trong video chỉ nhận một câu trả lời.");
    if (!google.configured) notes.push("Đăng nhập bằng Google chưa bật.");

    const usesDatabase = files.provider === "database";
    if (!usesDatabase && !notes.length) return null;

    return (
        <section aria-labelledby="status-heading" className="surface space-y-3 p-5">
            <h2 id="status-heading" className="text-lg font-semibold">
                Tình trạng hệ thống
            </h2>
            {usesDatabase && (
                <div className="space-y-1">
                    <p className="text-sm">
                        Ảnh và video đang lưu trong cơ sở dữ liệu: <strong>{megabytes(files.usedBytes)}</strong> /{" "}
                        {megabytes(files.limitBytes)} MB
                    </p>
                    <progress
                        className="progress progress-primary w-full"
                        value={files.usedBytes}
                        max={files.limitBytes}
                        aria-label="Dung lượng lưu tệp đã dùng"
                    />
                    <p className="text-sm">
                        Lưu lượng phát video tháng này: <strong>{gigabytes(files.videoTraffic.usedBytes)}</strong> /{" "}
                        {gigabytes(files.videoTraffic.limitBytes)} GB. Hết thì video tạm ngừng phát, phần còn lại của web
                        vẫn chạy.
                    </p>
                    <p className="text-sm text-base-content/70">
                        Trước khi cả lớp xem video, hãy cấu hình Cloudinary (gói miễn phí), cách làm có trong README.
                    </p>
                </div>
            )}
            {notes.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-sm text-base-content/80">
                    {notes.map((note) => (
                        <li key={note}>{note}</li>
                    ))}
                </ul>
            )}
        </section>
    );
}

export default SystemStatus;
