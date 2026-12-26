import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BsArrowClockwise, BsArrowLeft, BsDownload, BsFlagFill, BsPeople } from "react-icons/bs";
import { Navigate, useLocation, useNavigate } from "react-router";

import PageHeader from "../../Compontents/PageHeader";
import PageLoader from "../../Compontents/PageLoader";
import RecordDialog from "../../Compontents/RecordDialog";
import { EmptyState, ErrorState } from "../../Compontents/States";
import { errorMessage } from "../../Helpers/apiRequest";
import axiosInstance from "../../Helpers/axiosinstance";
import {
    formatDuration,
    namedStudents,
    reportsIn,
    secondsOf,
    STATUS,
    statusOf,
    summarize,
    toCsv,
} from "../../Helpers/results";
import { formatTime } from "../../Helpers/time";
import { useConfirm } from "../../Helpers/useConfirm";
import { usePageTitle } from "../../Helpers/usePageTitle";

function LectureResults() {
    const { state } = useLocation();
    const navigate = useNavigate();
    usePageTitle("Câu trả lời của học sinh");

    const courseId = state?.course?._id;
    const lecture = state?.lecture;
    const url = `/course/${courseId}/lectures/${lecture?._id}/results`;

    const [load, setLoad] = useState({ status: "loading" });
    const [attempt, setAttempt] = useState(0);
    // Hidden until asked for: this page is meant to be safe to project in class.
    const [showNames, setShowNames] = useState(false);
    const [open, setOpen] = useState(null);
    const [confirm, confirmDialog] = useConfirm();

    useEffect(() => {
        if (!courseId || !lecture) return undefined;
        let cancelled = false;
        axiosInstance
            .get(url)
            .then(({ data }) => {
                if (!cancelled) setLoad({ status: "ready", data });
            })
            .catch((failure) => {
                if (cancelled) return;
                setLoad({ status: "failed", error: errorMessage(failure, "Không tải được kết quả") });
            });
        return () => {
            cancelled = true;
        };
    }, [url, attempt, courseId, lecture]);

    if (!courseId || !lecture) return <Navigate to="/courses" replace />;

    function reload() {
        setLoad({ status: "loading" });
        setAttempt((value) => value + 1);
    }

    async function removeRecords({ record, studentName }) {
        setOpen(null);
        const agreed = await confirm({
            title: "Xóa dữ liệu học tập?",
            message: `Mọi câu trả lời, cuộc trò chuyện và thời gian của ${studentName} trong khóa "${state.course.title}" (tất cả bài giảng) sẽ bị xóa vĩnh viễn.`,
            confirmLabel: "Xóa dữ liệu",
            danger: true,
        });
        if (!agreed) return;
        try {
            const { data } = await axiosInstance.delete(`/course/${courseId}/records/${record.student}`);
            toast.success(data.message);
            reload();
        } catch (failure) {
            toast.error(errorMessage(failure, "Chưa xóa được, hãy thử lại"));
        }
    }

    function download(data, students) {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([toCsv({ ...data, students })], { type: "text/csv;charset=utf-8" }));
        link.download = `ket-qua-${new Date().toLocaleDateString("sv-SE")}${showNames ? "" : "-an-ten"}.csv`;
        link.click();
        URL.revokeObjectURL(link.href);
    }

    function renderResults() {
        if (load.status === "loading") return <PageLoader label="Đang tải kết quả" />;
        if (load.status === "failed") {
            return <ErrorState title="Không tải được kết quả" message={load.error} onRetry={reload} />;
        }

        const { stops, records, hasClassList } = load.data;
        // With a class list there is something to show before anyone answers: who has not.
        if (!records.length && !(hasClassList && stops.length)) {
            return (
                <EmptyState
                    icon={BsPeople}
                    title="Chưa có học sinh nào trả lời"
                    message="Kết quả hiện ở đây khi học sinh đến điểm dừng đầu tiên. Bài giáo viên xem thử không được tính."
                />
            );
        }

        const students = namedStudents(load.data.students, showNames);
        const tokens = records.reduce((sum, record) => sum + record.promptTokens + record.completionTokens, 0);
        const find = (student, stop) =>
            records.find((record) => record.student === student._id && record.stop === stop._id);

        return (
            <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
                        <input
                            type="checkbox"
                            className="toggle toggle-primary toggle-sm"
                            checked={showNames}
                            onChange={(event) => setShowNames(event.target.checked)}
                        />
                        Hiện tên học sinh
                    </label>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => download(load.data, students)}>
                        <BsDownload aria-hidden="true" /> Tải CSV {showNames ? "(có tên)" : "(ẩn tên)"}
                    </button>
                </div>
                {!showNames && (
                    <p className="text-sm text-base-content/70">
                        Tên và email đang được che. Tên học sinh tự viết trong câu trả lời thì không che được.
                    </p>
                )}

                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {stops.map((stop) => {
                        const { counts, finished, seconds } = summarize(stop, records);
                        const notStarted =
                            hasClassList && !stop.removed
                                ? students.filter((student) => student.listed && !find(student, stop)).length
                                : 0;
                        return (
                            <li key={stop._id} className="surface space-y-2 p-4">
                                <p className="font-semibold break-words">
                                    {stop.timeSec !== null && <span className="text-primary">{formatTime(stop.timeSec)} </span>}
                                    {stop.title}
                                </p>
                                <p className="text-sm text-base-content/70">
                                    {finished} học sinh đã xong
                                    {seconds !== null && ` · trung vị ${formatDuration(seconds)}`}
                                </p>
                                <p className="flex flex-wrap gap-2">
                                    {Object.entries(STATUS)
                                        .filter(([status]) => counts[status] > 0)
                                        .map(([status, { label, badge }]) => (
                                            <span key={status} className={`badge badge-sm ${badge}`}>
                                                {label}: {counts[status]}
                                            </span>
                                        ))}
                                    {notStarted > 0 && (
                                        <span className="badge badge-sm badge-outline">Chưa làm: {notStarted}</span>
                                    )}
                                </p>
                            </li>
                        );
                    })}
                </ul>

                <div className="surface overflow-x-auto" tabIndex={0} role="region" aria-label="Kết quả từng học sinh">
                    <table className="table">
                        <thead>
                            <tr>
                                <th scope="col">Học sinh</th>
                                {stops.map((stop) => (
                                    <th scope="col" key={stop._id} className="min-w-32">
                                        {stop.title}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((student) => (
                                <tr key={student._id}>
                                    <th scope="row" className="font-medium">
                                        {student.name}
                                        {student.email && (
                                            <span className="block text-xs font-normal text-base-content/70">
                                                {student.email}
                                            </span>
                                        )}
                                        {!student.registered && (
                                            <span className="badge badge-sm badge-ghost">Chưa đăng ký</span>
                                        )}
                                        {hasClassList && !student.listed && (
                                            <span className="badge badge-sm badge-outline">Ngoài danh sách</span>
                                        )}
                                    </th>
                                    {stops.map((stop) => {
                                        const record = find(student, stop);
                                        if (!record) {
                                            return (
                                                <td key={stop._id} className="text-base-content/70">
                                                    Chưa làm
                                                </td>
                                            );
                                        }
                                        const { label, badge } = STATUS[statusOf(record)];
                                        const seconds = secondsOf(record);
                                        return (
                                            <td key={stop._id}>
                                                <button
                                                    type="button"
                                                    className={`badge cursor-pointer ${badge}`}
                                                    aria-label={`${label}: xem bài của ${student.name} ở ${stop.title}${reportsIn(record) ? ", có câu trả lời AI bị báo cáo" : ""}`}
                                                    onClick={() => setOpen({ record, stop, studentName: student.name })}
                                                >
                                                    {label}
                                                </button>
                                                {reportsIn(record) > 0 && (
                                                    <BsFlagFill className="ml-2 inline text-warning" aria-hidden="true" />
                                                )}
                                                {seconds !== null && (
                                                    <span className="block text-xs text-base-content/70">
                                                        {formatDuration(seconds)}
                                                    </span>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <p className="text-sm text-base-content/70">
                    {hasClassList
                        ? "Liệt kê học sinh trong danh sách lớp và những tài khoản ngoài danh sách đã mở câu hỏi."
                        : "Chỉ liệt kê học sinh đã mở ít nhất một câu hỏi."}{" "}
                    Thời gian tính từ lúc mở câu hỏi đến lúc xong, gồm
                    cả lúc ngồi nghĩ hay rời máy.
                    {tokens > 0 && ` Chatbot đã dùng ${tokens.toLocaleString("vi-VN")} token cho bài này.`}
                </p>
            </>
        );
    }

    return (
        <section className="mx-auto max-w-6xl space-y-6 px-4 py-8">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
                <BsArrowLeft aria-hidden="true" /> Quay lại
            </button>
            <PageHeader
                title="Câu trả lời của học sinh"
                subtitle={`${state.course.title} · ${lecture.title}`}
                actions={
                    <button type="button" className="btn btn-sm border-base-300 bg-base-100" onClick={reload}>
                        <BsArrowClockwise aria-hidden="true" /> Tải lại
                    </button>
                }
            />
            {renderResults()}
            {open && <RecordDialog {...open} onClose={() => setOpen(null)} onDelete={() => removeRecords(open)} />}
            {confirmDialog}
        </section>
    );
}

export default LectureResults;
