import { useState } from "react";
import toast from "react-hot-toast";
import { BsArrowLeft, BsCloudArrowUp } from "react-icons/bs";
import { useDispatch } from "react-redux";
import { Navigate, useLocation, useNavigate } from "react-router";

import FileDrop from "../../Compontents/FileDrop";
import { TextAreaField, TextField } from "../../Compontents/FormFields";
import { useObjectUrl } from "../../Helpers/useObjectUrl";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { addCourseLectures } from "../../Redux/Slices/LectureSlice";

// Must not exceed MAX_VIDEO_UPLOAD_MB on the server.
const MAX_VIDEO_MB = Number(import.meta.env.VITE_MAX_VIDEO_UPLOAD_MB) || 50;

function AddCourseLectures() {
    const courseDetails = useLocation().state;
    const dispatch = useDispatch();
    const navigate = useNavigate();
    usePageTitle("Thêm bài giảng");

    const [userInput, setUserInput] = useState({ lecture: null, title: "", description: "" });
    const [progress, setProgress] = useState(null); // null while not uploading
    const videoSrc = useObjectUrl(userInput.lecture);

    if (!courseDetails?._id) return <Navigate to="/courses" replace />;

    const uploading = progress !== null;

    function handleInputChange({ target: { name, value } }) {
        setUserInput((current) => ({ ...current, [name]: value }));
    }

    function handleVideo(video) {
        if (video.size > MAX_VIDEO_MB * 1024 * 1024) {
            toast.error(`Video phải nhỏ hơn ${MAX_VIDEO_MB} MB`);
            return;
        }
        setUserInput((current) => ({ ...current, lecture: video }));
    }

    async function onFormSubmit(event) {
        event.preventDefault();
        if (!userInput.lecture || !userInput.title.trim() || !userInput.description.trim()) {
            toast.error("Vui lòng điền đầy đủ thông tin");
            return;
        }

        setProgress(0);
        const response = await dispatch(
            addCourseLectures({ ...userInput, id: courseDetails._id, onProgress: setProgress })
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

                    {videoSrc && (
                        <video
                            muted
                            src={videoSrc}
                            controls
                            controlsList="nodownload nofullscreen"
                            disablePictureInPicture
                            className="aspect-video w-full rounded-box bg-black"
                        />
                    )}
                    <FileDrop label="Chọn video bài giảng" accept="video/mp4,video/webm,video/quicktime" onFile={handleVideo}>
                        <span className="flex flex-col items-center gap-2 px-4 py-6 text-center">
                            <BsCloudArrowUp className="size-8 text-primary" aria-hidden="true" />
                            <span className="font-medium">
                                {videoSrc ? "Chọn video khác" : "Kéo thả hoặc bấm để chọn video"}
                            </span>
                            <span className="text-sm text-base-content/70">MP4, WebM hoặc MOV, tối đa {MAX_VIDEO_MB} MB</span>
                        </span>
                    </FileDrop>

                    {uploading && (
                        <progress className="progress progress-primary w-full" value={progress} max="100" />
                    )}
                    <button type="submit" disabled={uploading} className="btn btn-primary btn-block">
                        {uploading && <span className="loading loading-spinner loading-sm" />}
                        {uploading ? (progress < 100 ? `Đang tải lên ${progress}%` : "Đang xử lý...") : "Thêm bài giảng"}
                    </button>
                </form>
            </div>
        </section>
    );
}

export default AddCourseLectures;
