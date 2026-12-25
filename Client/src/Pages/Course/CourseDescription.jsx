import { BsArrowLeft, BsPerson, BsPlayCircle } from "react-icons/bs";
import { useSelector } from "react-redux";
import { Link, Navigate, useLocation, useNavigate } from "react-router";

import CourseImage from "../../Compontents/CourseImage";
import { usePageTitle } from "../../Helpers/usePageTitle";

function CourseDescripition() {
    const location = useLocation();
    const { state } = location;
    const navigate = useNavigate();
    const { isLoggedIn } = useSelector((state) => state.auth);
    usePageTitle(state?.title);

    if (!state?._id) return <Navigate to="/courses" replace />;

    return (
        <section className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
            <Link to="/courses" className="btn btn-ghost btn-sm mb-6">
                <BsArrowLeft aria-hidden="true" /> Tất cả khóa học
            </Link>

            <div className="grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
                <div className="space-y-6">
                    <div>
                        {state.category && <span className="badge badge-soft badge-primary">{state.category}</span>}
                        <h1 className="mt-3 text-3xl leading-tight font-bold tracking-tight break-words sm:text-4xl">
                            {state.title}
                        </h1>
                        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-base-content/75">
                            <li className="flex items-center gap-2">
                                <BsPerson aria-hidden="true" /> Giảng viên: {state.createdBy}
                            </li>
                            <li className="flex items-center gap-2">
                                <BsPlayCircle aria-hidden="true" /> {state.numberOfLectures} bài giảng
                            </li>
                        </ul>
                    </div>

                    <div className="surface p-6">
                        <h2 className="text-lg font-semibold">Giới thiệu khóa học</h2>
                        <p className="mt-3 whitespace-pre-line break-words text-base-content/80">{state.description}</p>
                    </div>
                </div>

                <aside className="surface order-first overflow-hidden lg:sticky lg:top-24 lg:order-none">
                    <CourseImage
                        src={state.thumbnail?.secure_url}
                        width={800}
                        alt={`Ảnh bìa ${state.title}`}
                        className="aspect-video w-full"
                        eager
                    />
                    <div className="space-y-3 p-5">
                        {isLoggedIn ? (
                            <button
                                type="button"
                                className="btn btn-primary btn-block"
                                onClick={() => navigate("/course/displaylecture", { state: { ...state } })}
                            >
                                Xem bài giảng
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="btn btn-primary btn-block"
                                onClick={() => navigate("/login", { state: { from: location } })}
                            >
                                Đăng nhập để xem bài giảng
                            </button>
                        )}
                        <p className="text-center text-sm text-base-content/70">Miễn phí cho mọi tài khoản.</p>
                    </div>
                </aside>
            </div>
        </section>
    );
}

export default CourseDescripition;
