import { useEffect, useState } from "react";
import { MdAutoDelete } from "react-icons/md";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import PageLoader from "../../Compontents/PageLoader";
import HomeLayout from "../../Layouts/HomeLayout";
import { deleteCourseLecture, getCourseLectures } from "../../Redux/Slices/LectureSlice";

function Displaylectures() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { state } = useLocation();
    const lectureState = useSelector((store) => store.lecture);
    const role = useSelector((store) => store.auth.role);
    const [currentVideo, setCurrentVideo] = useState(0);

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

    async function onLectureDelete(lectureId) {
        if (window.confirm("Are you sure you want to delete the lecture?")) {
            await dispatch(deleteCourseLecture({ courseId, lectureId }));
        }
    }

    const addLecture = () => navigate("/course/addlecture", { state: { ...state } });

    function renderContent() {
        if (status === "loading" && !lectures.length) return <PageLoader label="Loading lectures" />;

        if (status === "failed") {
            return (
                <div className="text-center space-y-4">
                    <p>{lectureState.error}</p>
                    <Link to="/courses" className="btn btn-primary">
                        Back to courses
                    </Link>
                </div>
            );
        }

        if (!lectures.length) {
            return (
                <div className="text-center space-y-4">
                    <p>This course has no lectures yet.</p>
                    {isAdmin && (
                        <button onClick={addLecture} className="btn btn-primary">
                            Add new lecture
                        </button>
                    )}
                </div>
            );
        }

        return (
            <div className="flex flex-col md:flex-row justify-center gap-10 w-full">
                <div className="space-y-5 md:w-[28rem] md:h-[35rem] p-2 rounded-lg shadow-[0_0_10px_black] overflow-y-auto">
                    <video
                        key={current.lecture?.secure_url}
                        src={current.lecture?.secure_url}
                        className="w-full max-h-96 rounded-tl-lg rounded-tr-lg bg-black"
                        preload="metadata"
                        controls
                        playsInline
                        disablePictureInPicture
                        controlsList="nodownload"
                    />
                    <div>
                        <h2>
                            <span className="text-yellow-500">Title: </span>
                            {current.title}
                        </h2>
                        <p>
                            <span className="text-yellow-500">Description: </span>
                            {current.description}
                        </p>
                    </div>
                </div>

                <div className="md:w-[28rem] md:h-[35rem] p-2 rounded-lg shadow-[0_0_10px_black] space-y-4 overflow-y-auto">
                    <div className="font-semibold text-xl text-yellow-500 flex items-center justify-between">
                        <p>Lectures list</p>
                        {isAdmin && (
                            <button onClick={addLecture} className="btn btn-primary btn-sm">
                                Add new lecture
                            </button>
                        )}
                    </div>
                    <ul className="space-y-2">
                        {lectures.map((lecture, position) => (
                            <li className="flex justify-between items-center gap-2" key={lecture._id}>
                                <button
                                    className={`text-left flex-1 px-2 py-1 rounded ${
                                        position === index ? "bg-base-300 text-yellow-500" : "hover:bg-base-200"
                                    }`}
                                    aria-current={position === index}
                                    onClick={() => setCurrentVideo(position)}
                                >
                                    Lecture {position + 1} : {lecture.title}
                                </button>
                                {isAdmin && (
                                    <button
                                        onClick={() => onLectureDelete(lecture._id)}
                                        aria-label={`Delete ${lecture.title}`}
                                        className="text-2xl hover:text-red-500"
                                    >
                                        <MdAutoDelete />
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        );
    }

    return (
        <HomeLayout>
            <div className="flex flex-col gap-10 items-center justify-center min-h-[90vh] py-10 text-white mx-[5%]">
                <h1 className="text-center text-2xl font-semibold text-yellow-500">Course Name: {state.title}</h1>
                {renderContent()}
            </div>
        </HomeLayout>
    );
}

export default Displaylectures;
