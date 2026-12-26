import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { BsArrowLeft, BsClock, BsPencil, BsQuestionCircle, BsTrash } from "react-icons/bs";
import { Navigate, useLocation, useNavigate } from "react-router";

import { TextAreaField, TextField } from "../../Compontents/FormFields";
import PageHeader from "../../Compontents/PageHeader";
import PageLoader from "../../Compontents/PageLoader";
import { EmptyState, ErrorState } from "../../Compontents/States";
import YouTubePlayer from "../../Compontents/YouTubePlayer";
import { errorMessage } from "../../Helpers/apiRequest";
import axiosInstance from "../../Helpers/axiosinstance";
import { formatTime, parseTime } from "../../Helpers/time";
import { useConfirm } from "../../Helpers/useConfirm";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { youTubeId } from "../../Helpers/youtube";

const EMPTY_FORM = {
    title: "",
    time: "",
    reviewFrom: "",
    question: "",
    learningGoal: "",
    passCriteria: "",
    hints: "",
    useChatbot: false,
    maxTurns: "6",
};

const toForm = (stop) => ({
    ...EMPTY_FORM,
    ...Object.fromEntries(
        ["title", "question", "learningGoal", "passCriteria", "hints"].map((field) => [field, stop[field] ?? ""])
    ),
    useChatbot: Boolean(stop.useChatbot),
    maxTurns: String(stop.maxTurns ?? 6),
    time: formatTime(stop.timeSec),
    reviewFrom: stop.reviewFromSec === null ? "" : formatTime(stop.reviewFromSec),
});

function LectureStops() {
    const { state } = useLocation();
    const navigate = useNavigate();
    usePageTitle("Điểm dừng trong video");

    const courseId = state?.course?._id;
    const lecture = state?.lecture;
    const url = `/course/${courseId}/lectures/${lecture?._id}/stops`;

    const videoRef = useRef(null);
    const formRef = useRef(null);
    const [load, setLoad] = useState({ status: "loading", stops: [] });
    const [attempt, setAttempt] = useState(0);
    const [form, setForm] = useState(EMPTY_FORM);
    const [editingId, setEditingId] = useState(null);
    const [saving, setSaving] = useState(false);
    const [confirm, confirmDialog] = useConfirm();

    useEffect(() => {
        if (!courseId || !lecture) return undefined;
        let cancelled = false;
        axiosInstance
            .get(url)
            .then(({ data }) => {
                if (!cancelled) setLoad({ status: "ready", stops: data.stops, aiReady: data.aiReady });
            })
            .catch((failure) => {
                if (cancelled) return;
                setLoad({ status: "failed", stops: [], error: errorMessage(failure, "Không tải được điểm dừng") });
            });
        return () => {
            cancelled = true;
        };
    }, [url, attempt, courseId, lecture]);

    if (!courseId || !lecture) return <Navigate to="/courses" replace />;

    const youtube = youTubeId(lecture.lecture?.secure_url);

    function handleChange({ target: { name, value, type, checked } }) {
        setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    }

    function fillFromVideo(field) {
        const time = formatTime(videoRef.current.currentTime);
        setForm((current) => ({ ...current, [field]: time }));
    }

    function reset() {
        setForm(EMPTY_FORM);
        setEditingId(null);
    }

    function edit(stop) {
        setEditingId(stop._id);
        setForm(toForm(stop));
        formRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // Read the list again rather than guess what the server now holds.
    const reload = () => setAttempt((value) => value + 1);

    async function onSubmit(event) {
        event.preventDefault();
        const timeSec = parseTime(form.time);
        const reviewFromSec = form.reviewFrom.trim() ? parseTime(form.reviewFrom) : null;
        const duration = videoRef.current.duration;

        if (!form.title.trim() || !form.question.trim()) {
            toast.error("Vui lòng nhập tiêu đề và câu hỏi");
            return;
        }
        if (timeSec === null || (form.reviewFrom.trim() && reviewFromSec === null)) {
            toast.error("Thời điểm phải có dạng phút:giây, ví dụ 9:12");
            return;
        }
        if (duration && timeSec > duration) {
            toast.error(`Video chỉ dài ${formatTime(duration)}`);
            return;
        }

        const maxTurns = Number(form.maxTurns);
        if (form.useChatbot && !form.passCriteria.trim()) {
            toast.error("Chatbot cần có tiêu chí đạt để chấm");
            return;
        }
        if (!Number.isInteger(maxTurns) || maxTurns < 1 || maxTurns > 20) {
            toast.error("Số lượt tối đa phải từ 1 đến 20");
            return;
        }

        const { title, question, learningGoal, passCriteria, hints, useChatbot } = form;
        const stop = { title, question, learningGoal, passCriteria, hints, useChatbot, maxTurns, timeSec, reviewFromSec };
        setSaving(true);
        try {
            const { data } = editingId
                ? await axiosInstance.put(`${url}/${editingId}`, stop)
                : await axiosInstance.post(url, stop);
            toast.success(data.message);
            reset();
            reload();
        } catch (failure) {
            toast.error(errorMessage(failure, "Chưa lưu được điểm dừng"));
        } finally {
            setSaving(false);
        }
    }

    async function onDelete(stop) {
        const agreed = await confirm({
            title: "Xóa điểm dừng?",
            message: `Video sẽ không dừng ở "${stop.title}" nữa. Câu trả lời học sinh đã gửi vẫn được giữ lại.`,
            confirmLabel: "Xóa điểm dừng",
            danger: true,
        });
        if (!agreed) return;
        try {
            const { data } = await axiosInstance.delete(`${url}/${stop._id}`);
            toast.success(data.message);
            if (editingId === stop._id) reset();
            reload();
        } catch (failure) {
            toast.error(errorMessage(failure, "Chưa xóa được điểm dừng"));
        }
    }

    function renderStops() {
        if (load.status === "loading") return <PageLoader label="Đang tải điểm dừng" />;
        if (load.status === "failed") {
            return <ErrorState title="Không tải được điểm dừng" message={load.error} onRetry={reload} />;
        }
        if (!load.stops.length) {
            return (
                <EmptyState
                    icon={BsQuestionCircle}
                    title="Video này chưa có điểm dừng"
                    message="Phát video đến chỗ muốn hỏi, bấm “Lấy thời điểm đang xem”, rồi viết câu hỏi."
                />
            );
        }
        return (
            <ol className="space-y-3">
                {load.stops.map((stop) => (
                    <li key={stop._id} className="surface flex items-start gap-3 p-4">
                        <span className="badge badge-primary badge-soft shrink-0 font-semibold">
                            {formatTime(stop.timeSec)}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="font-semibold break-words">{stop.title}</p>
                            {stop.useChatbot && <span className="badge badge-sm badge-secondary badge-soft">Chatbot AI</span>}
                            <p className="mt-1 whitespace-pre-line break-words text-sm text-base-content/75">
                                {stop.question}
                            </p>
                        </div>
                        <button
                            type="button"
                            className="btn btn-ghost btn-circle btn-sm"
                            onClick={() => edit(stop)}
                            aria-label={`Sửa ${stop.title}`}
                            title="Sửa"
                        >
                            <BsPencil />
                        </button>
                        <button
                            type="button"
                            className="btn btn-ghost btn-circle btn-sm text-error"
                            onClick={() => onDelete(stop)}
                            aria-label={`Xóa ${stop.title}`}
                            title="Xóa"
                        >
                            <BsTrash />
                        </button>
                    </li>
                ))}
            </ol>
        );
    }

    const timeField = (name, label, placeholder) => (
        <div className="space-y-1.5">
            <TextField
                label={label}
                name={name}
                placeholder={placeholder}
                inputMode="numeric"
                value={form[name]}
                onChange={handleChange}
            />
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => fillFromVideo(name)}>
                <BsClock aria-hidden="true" /> Lấy thời điểm đang xem
            </button>
        </div>
    );

    return (
        <section className="mx-auto max-w-6xl space-y-6 px-4 py-8">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
                <BsArrowLeft aria-hidden="true" /> Quay lại bài giảng
            </button>
            <PageHeader title="Điểm dừng trong video" subtitle={`${state.course.title} · ${lecture.title}`} />

            <div className="grid items-start gap-6 lg:grid-cols-2">
                <div className="space-y-4">
                    <div className="surface overflow-hidden lg:sticky lg:top-24">
                        {youtube ? (
                            <YouTubePlayer ref={videoRef} videoId={youtube} title={lecture.title} />
                        ) : (
                            <video
                                ref={videoRef}
                                src={lecture.lecture?.secure_url}
                                className="aspect-video w-full bg-black"
                                preload="metadata"
                                controls
                                playsInline
                                disablePictureInPicture
                                controlsList="nodownload"
                            />
                        )}
                    </div>
                    {renderStops()}
                </div>

                <form ref={formRef} noValidate onSubmit={onSubmit} className="surface scroll-mt-24 space-y-4 p-5">
                    <h2 className="text-xl font-semibold">{editingId ? "Sửa điểm dừng" : "Thêm điểm dừng"}</h2>
                    <TextField
                        label="Tiêu đề"
                        name="title"
                        maxLength={120}
                        placeholder="Ví dụ: Mật mã hộp khóa"
                        value={form.title}
                        onChange={handleChange}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                        {timeField("time", "Video dừng lúc", "9:12")}
                        {timeField("reviewFrom", "Xem lại từ (không bắt buộc)", "7:16")}
                    </div>
                    <TextAreaField
                        label="Câu hỏi hiện cho học sinh"
                        name="question"
                        maxLength={1000}
                        value={form.question}
                        onChange={handleChange}
                        className="h-28"
                    />

                    <fieldset className="space-y-4 rounded-box border border-base-300 p-4">
                        <legend className="px-2 text-sm font-semibold">Chatbot AI</legend>
                        <label className="flex items-start gap-3 text-sm font-medium">
                            <input
                                type="checkbox"
                                name="useChatbot"
                                className="checkbox checkbox-primary checkbox-sm"
                                checked={form.useChatbot}
                                onChange={handleChange}
                            />
                            Dùng chatbot để chấm và gợi ý ở điểm này
                        </label>
                        {load.status === "ready" && !load.aiReady && (
                            <p role="status" className="notice [--notice-colour:var(--color-warning)]">
                                Máy chủ chưa cấu hình dịch vụ AI, nên hiện học sinh chỉ gửi một câu trả lời.
                            </p>
                        )}
                        <p className="text-sm text-base-content/70">
                            Học sinh không nhìn thấy các ô bên dưới. Lưu xong, mở bài giảng để thử chatbot.
                        </p>
                        <TextField
                            label="Số lượt tối đa trước khi cho qua"
                            name="maxTurns"
                            type="number"
                            min={1}
                            max={20}
                            value={form.maxTurns}
                            onChange={handleChange}
                        />
                        <TextAreaField
                            label="Mục tiêu học tập"
                            name="learningGoal"
                            maxLength={1000}
                            value={form.learningGoal}
                            onChange={handleChange}
                            className="h-20"
                        />
                        <TextAreaField
                            label="Tiêu chí đạt"
                            name="passCriteria"
                            maxLength={2000}
                            value={form.passCriteria}
                            onChange={handleChange}
                            className="h-24"
                        />
                        <TextAreaField
                            label="Cách gợi ý khi học sinh chưa đạt"
                            name="hints"
                            maxLength={3000}
                            value={form.hints}
                            onChange={handleChange}
                            className="h-24"
                        />
                    </fieldset>

                    <div className="flex justify-end gap-2">
                        {editingId && (
                            <button type="button" className="btn" onClick={reset}>
                                Hủy sửa
                            </button>
                        )}
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            {saving && <span className="loading loading-spinner loading-sm" />}
                            {editingId ? "Lưu thay đổi" : "Thêm điểm dừng"}
                        </button>
                    </div>
                </form>
            </div>
            {confirmDialog}
        </section>
    );
}

export default LectureStops;
