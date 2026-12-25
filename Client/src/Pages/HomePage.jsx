import { useEffect } from "react";
import { BsArrowRight, BsCameraVideo, BsGift, BsPhone, BsSearch, BsStars } from "react-icons/bs";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router";

import CourseCard, { CourseCardSkeleton } from "../Compontents/CourseCard";
import HeroArt from "../Compontents/HeroArt";
import { EmptyState, ErrorState } from "../Compontents/States";
import { SORT_OPTIONS, summarizeCourses } from "../Helpers/courses";
import { usePageTitle } from "../Helpers/usePageTitle";
import { getAllCourse } from "../Redux/Slices/CourseSlice";

const FEATURES = [
    {
        icon: BsCameraVideo,
        title: "Bài giảng video",
        text: "Mỗi khóa học gồm các bài giảng video, xem ngay trên trình duyệt.",
    },
    { icon: BsGift, title: "Học miễn phí", text: "Đăng nhập là xem được toàn bộ bài giảng, không cần thanh toán." },
    {
        icon: BsSearch,
        title: "Tìm kiếm nhanh",
        text: "Tìm theo tên khóa học hoặc giảng viên, gõ không dấu cũng được, và lọc theo danh mục.",
    },
    { icon: BsPhone, title: "Mọi thiết bị", text: "Giao diện co giãn theo màn hình, có chế độ sáng và tối." },
];

function HomePage() {
    usePageTitle("");
    const dispatch = useDispatch();
    const { isLoggedIn, role } = useSelector((state) => state.auth);
    const { courseData, status } = useSelector((state) => state.course);

    useEffect(() => {
        dispatch(getAllCourse());
    }, [dispatch]);

    const totals = summarizeCourses(courseData);
    const latest = [...courseData].sort(SORT_OPTIONS.newest.compare).slice(0, 3);
    const figures = [
        { label: "Khóa học", value: totals.courses },
        { label: "Bài giảng", value: totals.lectures },
        { label: "Danh mục", value: totals.categories.length },
    ];

    function renderLatest() {
        if (!courseData.length && status === "failed") {
            return <ErrorState title="Không tải được khóa học" onRetry={() => dispatch(getAllCourse())} />;
        }
        if (!courseData.length && status !== "succeeded") {
            return (
                <div role="status" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    <span className="sr-only">Đang tải khóa học</span>
                    <CourseCardSkeleton />
                    <CourseCardSkeleton />
                    <CourseCardSkeleton />
                </div>
            );
        }
        if (!courseData.length) {
            return (
                <EmptyState title="Chưa có khóa học nào" message="Khóa học mới sẽ xuất hiện tại đây.">
                    {isLoggedIn && role === "ADMIN" && (
                        <Link to="/course/create" className="btn btn-primary">
                            Tạo khóa học đầu tiên
                        </Link>
                    )}
                </EmptyState>
            );
        }
        return (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {latest.map((course) => (
                    <CourseCard key={course._id} data={course} heading="h3" />
                ))}
            </div>
        );
    }

    return (
        <>
            <section className="relative overflow-hidden">
                <div aria-hidden="true" className="grid-pattern absolute inset-0" />
                <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr]">
                    <div className="animate-fade-up text-center lg:text-left">
                        <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
                            <BsStars aria-hidden="true" /> Miễn phí khi đăng nhập
                        </p>
                        <h1 className="mt-6 text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl sm:leading-tight lg:text-[3.5rem] lg:leading-[1.18]">
                            Học qua{" "}
                            <span className="inline-block">
                                <span className="text-gradient">bài giảng video</span>,
                            </span>{" "}
                            <span className="inline-block">theo nhịp của bạn</span>
                        </h1>
                        <p className="mx-auto mt-5 max-w-xl text-lg text-base-content/75 lg:mx-0">
                            Chọn một khóa học trong danh mục, đăng nhập và xem bài giảng bất cứ lúc nào, trên máy tính
                            hay điện thoại.
                        </p>
                        <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
                            <Link to="/courses" className="btn btn-primary btn-lg">
                                Khám phá khóa học <BsArrowRight aria-hidden="true" />
                            </Link>
                            <Link
                                to={isLoggedIn ? "/user/profile" : "/signup"}
                                className="btn btn-lg border-base-300 bg-base-100"
                            >
                                {isLoggedIn ? "Hồ sơ của tôi" : "Đăng ký miễn phí"}
                            </Link>
                        </div>
                    </div>
                    <HeroArt />
                </div>
            </section>

            {totals.courses > 0 && (
                <section aria-label="Số liệu" className="mx-auto max-w-3xl px-4">
                    <dl className="surface grid grid-cols-3 divide-x divide-base-300 py-5 text-center">
                        {figures.map((figure) => (
                            <div key={figure.label} className="flex flex-col px-2">
                                <dt className="order-2 text-sm text-base-content/70">{figure.label}</dt>
                                <dd className="text-gradient text-3xl font-bold">{figure.value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            )}

            <section aria-labelledby="latest-heading" className="mx-auto max-w-6xl px-4 pt-14">
                <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                    <h2 id="latest-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
                        Khóa học mới nhất
                    </h2>
                    {courseData.length > 0 && (
                        <Link to="/courses" className="link link-hover link-primary font-medium">
                            Xem tất cả
                        </Link>
                    )}
                </div>
                {renderLatest()}
            </section>

            <section aria-labelledby="features-heading" className="mx-auto max-w-6xl px-4 pt-16">
                <h2 id="features-heading" className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
                    Học tập gọn gàng, dễ dùng
                </h2>
                <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {FEATURES.map((feature) => (
                        <li key={feature.title} className="surface p-5 transition duration-300 hover:-translate-y-1">
                            <span className="grid size-11 place-items-center rounded-field bg-linear-to-br from-primary/20 to-secondary/20 text-primary">
                                <feature.icon className="size-5" aria-hidden="true" />
                            </span>
                            <h3 className="mt-4 font-semibold">{feature.title}</h3>
                            <p className="mt-1.5 text-sm text-base-content/70">{feature.text}</p>
                        </li>
                    ))}
                </ul>
            </section>

            {!isLoggedIn && (
                <section className="mx-auto max-w-6xl px-4 pt-16">
                    <div className="rounded-box bg-linear-to-br from-primary to-secondary px-6 py-12 text-center text-primary-content">
                        <h2 className="text-2xl font-bold sm:text-3xl">Sẵn sàng bắt đầu?</h2>
                        <p className="mt-2">Tạo tài khoản để xem các bài giảng.</p>
                        <Link to="/signup" className="btn mt-6 border-0 bg-base-100 text-base-content">
                            Tạo tài khoản miễn phí
                        </Link>
                    </div>
                </section>
            )}
        </>
    );
}

export default HomePage;
