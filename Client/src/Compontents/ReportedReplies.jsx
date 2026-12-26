import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BsFlagFill } from "react-icons/bs";
import { Link } from "react-router";

import { errorMessage } from "../Helpers/apiRequest";
import axiosInstance from "../Helpers/axiosinstance";

/** Chatbot replies students reported, until a teacher marks them as seen. Nothing to show, nothing shown. */
function ReportedReplies() {
    const [load, setLoad] = useState({ status: "loading", reports: [] });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let cancelled = false;
        axiosInstance
            .get("/course/reports")
            .then(({ data }) => {
                if (!cancelled) setLoad({ status: "ready", reports: data.reports });
            })
            .catch(() => {
                if (!cancelled) setLoad({ status: "failed", reports: [] });
            });
        return () => {
            cancelled = true;
        };
    }, [attempt]);

    async function markSeen(report) {
        try {
            await axiosInstance.put(`/course/reports/${report.record}/${report.index}`);
            setLoad((current) => ({ ...current, reports: current.reports.filter((item) => item !== report) }));
        } catch (failure) {
            toast.error(errorMessage(failure, "Chưa đánh dấu được, hãy thử lại"));
        }
    }

    // A report nobody hears about is worse than an error on the page.
    if (load.status === "failed") {
        return (
            <p role="alert" className="notice [--notice-colour:var(--color-error)]">
                <span>Không tải được danh sách câu trả lời AI bị báo cáo.</span>
                <button type="button" className="btn btn-sm" onClick={() => setAttempt((value) => value + 1)}>
                    Thử lại
                </button>
            </p>
        );
    }
    if (!load.reports.length) return null;

    return (
        <section aria-labelledby="reports-heading" className="space-y-4">
            <h2 id="reports-heading" className="flex items-center gap-3 text-2xl font-bold tracking-tight">
                <BsFlagFill className="text-warning" aria-hidden="true" />
                Câu trả lời AI bị báo cáo ({load.reports.length})
            </h2>
            <ul className="space-y-3">
                {load.reports.map((report) => (
                    <li key={`${report.record}-${report.index}`} className="surface space-y-2 p-4">
                        <p className="text-sm text-base-content/70">
                            {report.course?.title ?? "Khóa học đã xóa"}
                            {report.lecture && ` · ${report.lecture.title}`} · {report.stopTitle} ·{" "}
                            {new Date(report.reportedAt).toLocaleString("vi-VN")}
                        </p>
                        <p className="font-medium break-words">{report.question}</p>
                        <p className="whitespace-pre-line break-words text-sm">
                            <strong>Học sinh viết:</strong> {report.said}
                        </p>
                        <p className="whitespace-pre-line break-words rounded-box bg-base-200 p-3 text-sm">
                            <strong>Trợ lý AI trả lời:</strong> {report.reply}
                        </p>
                        <div className="flex flex-wrap justify-end gap-2">
                            {report.course && report.lecture && (
                                <Link
                                    to="/course/results"
                                    state={{ course: report.course, lecture: report.lecture }}
                                    className="btn btn-sm border-base-300 bg-base-100"
                                >
                                    Xem kết quả bài này
                                </Link>
                            )}
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => markSeen(report)}>
                                Đã xem
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default ReportedReplies;
