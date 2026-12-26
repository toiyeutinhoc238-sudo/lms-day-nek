import { useEffect, useState } from "react";
import { BsArrowLeft, BsArrowRight, BsCameraVideoOff, BsPeople, BsPlusLg, BsQuestionCircle, BsTrash } from "react-icons/bs";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useLocation, useNavigate } from "react-router";

import InteractiveVideo from "../../Compontents/InteractiveVideo";
import PageHeader from "../../Compontents/PageHeader";
import PageLoader from "../../Compontents/PageLoader";
import { EmptyState } from "../../Compontents/States";
import { useConfirm } from "../../Helpers/useConfirm";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { deleteCourseLecture, getCourseLectures } from "../../Redux/Slices/LectureSlice";

function Displaylectures() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { state } = useLocation();
    const lectureState = useSelector((store) => store.lecture);
    const role = useSelector((store) => store.auth.role);
    const [currentVideo, setCurrentVideo] = useState(0);
    const [confirm, confirmDialog] = useConfirm();
    usePageTitle(state?.title);

    const courseId = state?._id;

    useEffect(() => {
        if (courseId) dispatch(getCourseLectures(courseId));
    }, [dispatch, courseId]);

    if (!courseId) return <Navigate to="/courses" replace />;

    const isAdmin = role === "ADMIN";
    const isCurrentCourse = lectureState.courseId === courseId;
    const lectures = isCurrentCourse ? lectureState.lectures : [];
    const status = isCurrentCourse ? lectureState.status : "loading";
    // Stays in range after the last lecture in the list is deleted.
    const index = Math.min(currentVideo, Math.max(lectures.length - 1, 0));
    const current = lectures[index];

    async function onLectureDelete(lecture) {
        const agreed = await confirm({
            title: "Xóa bài giảng?",
            message: `"${lecture.title}", video và các câu hỏi trong video của bài này sẽ bị xóa vĩnh viễn. Kết quả của học sinh ở bài này sẽ không xem được nữa.`,
            confirmLabel: "Xóa bài giảng",
            danger: true,
        });
        if (agreed) await dispatch(deleteCourseLecture({ courseId, lectureId: lecture._id }));
    }

    const addLecture = () => navigate("/course/addlecture", { state: { ...state } });

    function renderContent() {
        if (status === "loading" && !lectures.length) return <PageLoader label="Đang tải bài giảng" />;

        if (status === "failed") {
            return (
                <EmptyState icon={BsCameraVideoOff} title="Không tải được bài giảng" message={lectureState.error}>
                    <Link to="/courses" className="btn btn-primary">
                        Về danh sách khóa học
                    </Link>
                </EmptyState>
            );
        }

        if (!lectures.length) {
            return (
                <EmptyState icon={BsCameraVideoOff} title="Khóa học này chưa có bài giảng">
                    {isAdmin && (
                        <button type="button" onClick={addLecture} className="btn btn-primary">
                            Thêm bài giảng mới
                        </button>
                    )}
                </EmptyState>
            );
        }

        return (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="surface overflow-hidden">
                    <InteractiveVideo
                        key={current._id}
                        src={current.lecture?.secure_url}
                        title={current.title}
                        courseId={courseId}
                        lectureId={current._id}
                        isAdmin={isAdmin}
                    />
                    <div className="space-y-3 p-5">
                        <p className="text-sm font-medium text-primary">
                            Bài {index + 1} / {lectures.length}
                        </p>
                        <h2 className="text-xl font-semibold break-words">{current.title}</h2>
                        <p className="whitespace-pre-line break-words text-base-content/75">{current.description}</p>
                        {isAdmin && (
                            <div className="flex flex-wrap gap-2">
                                <Link
                                    to="/course/stops"
                                    state={{ course: state, lecture: current }}
                                    className="btn btn-sm border-base-300 bg-base-100"
                                >
                                    <BsQuestionCircle aria-hidden="true" /> Soạn điểm dừng và câu hỏi
                                </Link>
                                <Link
                                    to="/course/results"
                                    state={{ course: state, lecture: current }}
                                    className="btn btn-sm border-base-300 bg-base-100"
                                >
                                    <BsPeople aria-hidden="true" /> Xem câu trả lời của học sinh
                                </Link>
                            </div>
                        )}
                        <div className="flex justify-between gap-2 pt-2">
                            <button
                                type="button"
                                className="btn btn-sm border-base-300 bg-base-100"
                                disabled={index === 0}
                                onClick={() => setCurrentVideo(index - 1)}
                            >
                                <BsArrowLeft aria-hidden="true" /> Bài trước
                            </button>
                            <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={index === lectures.length - 1}
                                onClick={() => setCurrentVideo(index + 1)}
                            >
                                Bài tiếp <BsArrowRight aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                </div>

                <aside className="surface p-3 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
                    <h2 className="px-2 py-2 font-semibold">Danh sách bài giảng</h2>
                    <ol className="space-y-1">
                        {lectures.map((lecture, position) => (
                            <li key={lecture._id} className="flex items-center gap-1">
                                <button
                                    type="button"
                                    aria-current={position === index ? "true" : undefined}
                                    onClick={() => setCurrentVideo(position)}
                                    className={`flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-field px-3 py-2 text-left text-sm ${
                                        position === index
                                            ? "bg-primary/12 font-semibold text-primary"
                                            : "hover:bg-base-content/5"
                                    }`}
                                >
                                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-base-content/10 text-xs font-bold">
                                        {position + 1}
                                    </span>
                                    <span className="min-w-0 break-words">{lecture.title}</span>
                                </button>
                                {isAdmin && (
                                    <button
                                        type="button"
                                        onClick={() => onLectureDelete(lecture)}
                                        aria-label={`Xóa ${lecture.title}`}
                                        title="Xóa"
                                        className="btn btn-ghost btn-circle btn-sm text-error"
                                    >
                                        <BsTrash />
                                    </button>
                                )}
                            </li>
                        ))}
                    </ol>
                </aside>
            </div>
        );
    }

    return (
        <section className="mx-auto max-w-6xl space-y-6 px-4 py-8">
            <Link to="/courses" className="btn btn-ghost btn-sm">
                <BsArrowLeft aria-hidden="true" /> Tất cả khóa học
            </Link>
            <PageHeader
                title={state.title}
                subtitle={state.createdBy && `Giảng viên: ${state.createdBy}`}
                actions={
                    isAdmin && (
                        <div className="flex flex-wrap gap-2">
                            <Link to="/course/class" state={{ course: state }} className="btn border-base-300 bg-base-100">
                                <BsPeople aria-hidden="true" /> Danh sách lớp
                            </Link>
                            {lectures.length > 0 && (
                                <button type="button" onClick={addLecture} className="btn btn-primary">
                                    <BsPlusLg aria-hidden="true" /> Thêm bài giảng
                                </button>
                            )}
                        </div>
                    )
                }
            />
            {renderContent()}
            {confirmDialog}
        </section>
    );
}

export default Displaylectures;
