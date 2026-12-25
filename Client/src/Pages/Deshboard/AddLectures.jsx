import { useState } from "react";
import toast from "react-hot-toast";
import { AiOutlineArrowLeft } from "react-icons/ai";
import { useDispatch } from "react-redux";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

import { useObjectUrl } from "../../Helpers/useObjectUrl";
import HomeLayout from "../../Layouts/HomeLayout";
import { addCourseLectures } from "../../Redux/Slices/LectureSlice";

// Must not exceed MAX_VIDEO_UPLOAD_MB on the server.
const MAX_VIDEO_MB = Number(import.meta.env.VITE_MAX_VIDEO_UPLOAD_MB) || 50;

function AddCourseLectures() {
    const courseDetails = useLocation().state;
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [userInput, setUserInput] = useState({ lecture: null, title: "", description: "" });
    const [progress, setProgress] = useState(null); // null while not uploading
    const videoSrc = useObjectUrl(userInput.lecture);

    if (!courseDetails?._id) return <Navigate to="/courses" replace />;

    const uploading = progress !== null;

    function handleInputChange({ target: { name, value } }) {
        setUserInput((current) => ({ ...current, [name]: value }));
    }

    function handleVideo({ target }) {
        const video = target.files[0];
        target.value = ""; // lets the same file be chosen again
        if (!video) return;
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
        <HomeLayout>
            <div className="min-h-[90vh] py-16 text-white flex flex-col items-center justify-center gap-10 mx-5 sm:mx-16 md:mx-20">
                <div className="flex flex-col gap-5 p-2 shadow-[0_0_10px_black] w-[80vw] md:w-96 rounded-lg">
                    <header className="flex items-center justify-center relative">
                        <button
                            type="button"
                            aria-label="Quay lại"
                            className="absolute left-2 text-2xl text-green-500"
                            onClick={() => navigate(-1)}
                        >
                            <AiOutlineArrowLeft />
                        </button>
                        <h1 className="text-xl text-yellow-500 font-semibold">Thêm bài giảng mới</h1>
                    </header>

                    <form noValidate onSubmit={onFormSubmit} className="flex flex-col gap-3">
                        <input
                            type="text"
                            name="title"
                            placeholder="Nhập tiêu đề bài giảng"
                            aria-label="Tiêu đề bài giảng"
                            onChange={handleInputChange}
                            className="bg-transparent px-3 py-1 border"
                            value={userInput.title}
                        />
                        <textarea
                            name="description"
                            placeholder="Nhập mô tả bài giảng"
                            aria-label="Mô tả bài giảng"
                            onChange={handleInputChange}
                            className="bg-transparent px-3 py-1 border resize-none overflow-y-auto h-36"
                            value={userInput.description}
                        />

                        {videoSrc && (
                            <video
                                muted
                                src={videoSrc}
                                controls
                                controlsList="nodownload nofullscreen"
                                disablePictureInPicture
                                className="w-full rounded-tl-lg rounded-tr-lg"
                            />
                        )}
                        <label
                            htmlFor="lecture"
                            className={`border flex items-center justify-center cursor-pointer font-semibold ${
                                videoSrc ? "py-2" : "h-48"
                            }`}
                        >
                            {videoSrc ? "Chọn video khác" : `Chọn video (tối đa ${MAX_VIDEO_MB} MB)`}
                        </label>
                        <input
                            type="file"
                            className="sr-only"
                            id="lecture"
                            name="lecture"
                            onChange={handleVideo}
                            accept="video/mp4,video/webm,video/quicktime"
                        />

                        {uploading && (
                            <progress className="progress progress-warning w-full" value={progress} max="100" />
                        )}
                        <button type="submit" disabled={uploading} className="btn btn-primary py-1 font-semibold text-lg">
                            {uploading ? (progress < 100 ? `Đang tải lên ${progress}%` : "Đang xử lý...") : "Thêm bài giảng"}
                        </button>
                    </form>
                </div>
            </div>
        </HomeLayout>
    );
}

export default AddCourseLectures;
