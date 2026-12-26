import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BsArrowLeft, BsCloudArrowUp } from "react-icons/bs";
import { useDispatch } from "react-redux";
import { Navigate, useLocation, useNavigate } from "react-router";

import FileDrop from "../../Compontents/FileDrop";
import { TextAreaField, TextField } from "../../Compontents/FormFields";
import YouTubePlayer from "../../Compontents/YouTubePlayer";
import axiosInstance from "../../Helpers/axiosinstance";
import { useObjectUrl } from "../../Helpers/useObjectUrl";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { youTubeId, youTubeProblem } from "../../Helpers/youtube";
import { addCourseLectures } from "../../Redux/Slices/LectureSlice";

// Must not exceed MAX_VIDEO_UPLOAD_MB on the server.
const MAX_VIDEO_MB = Number(import.meta.env.VITE_MAX_VIDEO_UPLOAD_MB) || 50;

const SOURCES = [
    ["file", "Tải video lên"],
    ["youtube", "Dán link YouTube"],
];

function AddCourseLectures() {
    const courseDetails = useLocation().state;
    const dispatch = useDispatch();
    const navigate = useNavigate();
    usePageTitle("Thêm bài giảng");

    const [userInput, setUserInput] = useState({ lecture: null, title: "", description: "" });
    const [progress, setProgress] = useState(null); // null while not uploading
    const [unplayable, setUnplayable] = useState(false);
    const videoSrc = useObjectUrl(userInput.lecture);
    const [storage, setStorage] = useState(null);
    const [source, setSource] = useState("file");
    const [link, setLink] = useState("");
    const [problem, setProblem] = useState(null); // what the preview's player reported, and for which video
    const videoId = youTubeId(link);
    const linkProblem = problem && problem.videoId === videoId ? youTubeProblem(problem.code) : null;
    const fromYouTube = source === "youtube";

    useEffect(() => {
        let cancelled = false;
        axiosInstance
            .get("/admin/status")
            .then(({ data }) => {
                if (!cancelled) setStorage(data.files);
            })
            // Only advice: uploading works without it.
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    if (!courseDetails?._id) return <Navigate to="/courses" replace />;

    const uploading = progress !== null;

    function handleInputChange({ target: { name, value } }) {
        setUserInput((current) => ({ ...current, [name]: value }));
    }

    function handleVideo(video) {
        if (video.size > MAX_VIDEO_MB * 1024 * 1024) {
            toast.error(`Video phải nhỏ hơn ${MAX_VIDEO_MB} MB. Hãy xuất lại ở 720p, hoặc đăng lên YouTube rồi dán link.`);
            return;
        }
        setUnplayable(false);
        setUserInput((current) => ({ ...current, lecture: video }));
    }

    async function onFormSubmit(event) {
        event.preventDefault();
        const { title, description, lecture } = userInput;
        if (!title.trim() || !description.trim() || !(fromYouTube ? link.trim() : lecture)) {
            toast.error("Vui lòng điền đầy đủ thông tin");
            return;
        }
        if (fromYouTube && (!videoId || linkProblem)) {
            toast.error(linkProblem ?? "Link YouTube không hợp lệ");
            return;
        }

        setProgress(0);
        const video = fromYouTube ? { youtubeUrl: link.trim() } : { lecture };
        const response = await dispatch(
            addCourseLectures({ title, description, ...video, id: courseDetails._id, onProgress: setProgress })
        );
        setProgress(null);

        if (response?.payload?.success) navigate(-1);
    }

    return (
        <section className="mx-auto max-w-2xl px-4 py-8">
            <button type="button" className="btn btn-ghost btn-sm mb-4" onClick={() => navigate(-1)}>
                <BsArrowLeft aria-hidden="true" /> Quay lại
            </button>

            <div className="surface p-6 sm:p-8">
                <h1 className="text-2xl font-bold tracking-tight">Thêm bài giảng mới</h1>
                <p className="mt-1 text-sm text-base-content/70">Khóa học: {courseDetails.title}</p>

                <form noValidate onSubmit={onFormSubmit} className="mt-6 space-y-4">
                    <TextField
                        label="Tiêu đề bài giảng"
                        name="title"
                        type="text"
                        placeholder="Nhập tiêu đề bài giảng"
                        value={userInput.title}
                        onChange={handleInputChange}
                    />
                    <TextAreaField
                        label="Mô tả bài giảng"
                        name="description"
                        placeholder="Nhập mô tả bài giảng"
                        value={userInput.description}
                        onChange={handleInputChange}
                        className="h-32"
                    />

                    <fieldset disabled={uploading}>
                        <legend className="mb-1.5 text-sm font-medium">Video bài giảng</legend>
                        <div className="join w-full">
                            {SOURCES.map(([value, label]) => (
                                <input
                                    key={value}
                                    type="radio"
                                    name="source"
                                    className="btn join-item flex-1"
                                    aria-label={label}
                                    checked={source === value}
                                    onChange={() => setSource(value)}
                                />
                            ))}
                        </div>
                    </fieldset>

                    {fromYouTube ? (
                        <>
                            <TextField
                                label="Link YouTube"
                                name="youtubeUrl"
                                type="url"
                                placeholder="https://www.youtube.com/watch?v=..."
                                value={link}
                                onChange={(event) => setLink(event.target.value)}
                            />
                            {link.trim() && !videoId && (
                                <p role="alert" className="notice [--notice-colour:var(--color-warning)]">
                                    <span>Chưa nhận ra link YouTube. Hãy sao chép link bằng nút Chia sẻ của video.</span>
                                </p>
                            )}
                            {videoId && (
                                <YouTubePlayer
                                    key={videoId}
                                    videoId={videoId}
                                    title="Xem trước video YouTube"
                                    onError={(code) => setProblem({ videoId, code })}
                                />
                            )}
                            {linkProblem && (
                                <p role="alert" className="notice [--notice-colour:var(--color-error)]">
                                    <span>{linkProblem}</span>
                                </p>
                            )}
                            <p className="text-sm text-base-content/70">
                                Đặt video ở chế độ Công khai hoặc Không công khai và cho phép nhúng. Video phát từ
                                YouTube nên không tốn dung lượng của web. Học sinh vẫn mở được video trên YouTube, còn
                                câu hỏi dừng chỉ hiện khi xem trong web này.
                            </p>
                        </>
                    ) : (
                        <>
                            {videoSrc && (
                                <video
                                    muted
                                    src={videoSrc}
                                    onError={() => setUnplayable(true)}
                                    controls
                                    controlsList="nodownload nofullscreen"
                                    disablePictureInPicture
                                    className="aspect-video w-full rounded-box bg-black"
                                />
                            )}
                            {unplayable && (
                                <p role="alert" className="notice [--notice-colour:var(--color-warning)]">
                                    <span>
                                        Trình duyệt này không phát được video vừa chọn, nên học sinh cũng có thể không
                                        xem được. Hãy xuất lại dạng MP4 (H.264).
                                    </span>
                                </p>
                            )}
                            {storage?.provider === "database" && (
                                <p className="notice [--notice-colour:var(--color-warning)]">
                                    <span>
                                        Video tải lên đang được lưu trong cơ sở dữ liệu, chỉ đủ để chạy thử: mỗi tháng
                                        phát được {Math.round(storage.videoTraffic.limitBytes / 1024 ** 3)} GB
                                        {userInput.lecture &&
                                            `, tức khoảng ${Math.floor(storage.videoTraffic.limitBytes / userInput.lecture.size).toLocaleString("vi-VN")} lượt xem video này`}
                                        . Trước khi cho cả lớp học, hãy dán link YouTube hoặc cấu hình Cloudinary (miễn
                                        phí, xem README).
                                    </span>
                                </p>
                            )}
                            <FileDrop
                                label="Chọn video bài giảng"
                                accept="video/mp4,video/webm,video/quicktime"
                                onFile={handleVideo}
                            >
                                <span className="flex flex-col items-center gap-2 px-4 py-6 text-center">
                                    <BsCloudArrowUp className="size-8 text-primary" aria-hidden="true" />
                                    <span className="font-medium">
                                        {videoSrc ? "Chọn video khác" : "Kéo thả hoặc bấm để chọn video"}
                                    </span>
                                    <span className="text-sm text-base-content/70">
                                        MP4, WebM hoặc MOV, tối đa {MAX_VIDEO_MB} MB
                                    </span>
                                </span>
                            </FileDrop>
                            {uploading && (
                                <progress className="progress progress-primary w-full" value={progress} max="100" />
                            )}
                        </>
                    )}

                    <button type="submit" disabled={uploading} className="btn btn-primary btn-block">
                        {uploading && <span className="loading loading-spinner loading-sm" />}
                        {!uploading
                            ? "Thêm bài giảng"
                            : fromYouTube
                              ? "Đang thêm..."
                              : progress < 100
                                ? `Đang tải lên ${progress}%`
                                : "Đang xử lý..."}
                    </button>
                </form>
            </div>
        </section>
    );
}

export default AddCourseLectures;
