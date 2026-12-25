import { useEffect, useMemo, useState } from "react";
import { BsSearch } from "react-icons/bs";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router";

import CourseCard, { CourseCardSkeleton } from "../../Compontents/CourseCard";
import PageHeader from "../../Compontents/PageHeader";
import { EmptyState, ErrorState } from "../../Compontents/States";
import { normalizeText, SORT_OPTIONS } from "../../Helpers/courses";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { getAllCourse } from "../../Redux/Slices/CourseSlice";

const GRID = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

function CourseList() {
    usePageTitle("Khóa học");
    const dispatch = useDispatch();
    const { courseData, status } = useSelector((state) => state.course);
    const isAdmin = useSelector((state) => state.auth.isLoggedIn && state.auth.role === "ADMIN");
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [sort, setSort] = useState("newest");

    useEffect(() => {
        dispatch(getAllCourse());
    }, [dispatch]);

    const categories = useMemo(
        () =>
            [...new Set(courseData.map((course) => course.category).filter(Boolean))].sort((a, b) =>
                a.localeCompare(b, "vi")
            ),
        [courseData]
    );

    const visibleCourses = useMemo(() => {
        const term = normalizeText(search.trim());
        return courseData
            .filter(
                (course) =>
                    (!category || course.category === category) &&
                    (!term ||
                        [course.title, course.description, course.createdBy, course.category].some((text) =>
                            normalizeText(text).includes(term)
                        ))
            )
            .sort(SORT_OPTIONS[sort].compare);
    }, [courseData, search, category, sort]);

    function clearFilters() {
        setSearch("");
        setCategory("");
    }

    function renderCourses() {
        if (!courseData.length && status === "failed") {
            return <ErrorState title="Không tải được danh sách khóa học" onRetry={() => dispatch(getAllCourse())} />;
        }

        if (!courseData.length && status !== "succeeded") {
            return (
                <div role="status" className={GRID}>
                    <span className="sr-only">Đang tải khóa học</span>
                    {Array.from({ length: 6 }, (_, index) => (
                        <CourseCardSkeleton key={index} />
                    ))}
                </div>
            );
        }

        if (!courseData.length) {
            return (
                <EmptyState title="Chưa có khóa học nào" message="Khóa học mới sẽ xuất hiện tại đây.">
                    {isAdmin && (
                        <Link to="/course/create" className="btn btn-primary">
                            Tạo khóa học đầu tiên
                        </Link>
                    )}
                </EmptyState>
            );
        }

        if (!visibleCourses.length) {
            return (
                <EmptyState
                    icon={BsSearch}
                    title="Không có khóa học nào khớp"
                    message="Hãy thử từ khóa khác hoặc bỏ bộ lọc."
                >
                    <button type="button" className="btn btn-primary" onClick={clearFilters}>
                        Xóa bộ lọc
                    </button>
                </EmptyState>
            );
        }

        return (
            <div className={GRID}>
                {visibleCourses.map((course) => (
                    <CourseCard key={course._id} data={course} />
                ))}
            </div>
        );
    }

    return (
        <section className="mx-auto max-w-6xl space-y-6 px-4 py-10">
            <PageHeader title="Khóa học" subtitle="Chọn một khóa học để xem nội dung và bài giảng." />

            <div className="flex flex-col gap-3 sm:flex-row">
                <div className="input w-full sm:flex-1">
                    <BsSearch className="opacity-60" aria-hidden="true" />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Tìm khóa học hoặc giảng viên..."
                        aria-label="Tìm khóa học"
                        className="grow"
                    />
                </div>
                <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value)}
                    aria-label="Sắp xếp"
                    className="select w-full sm:w-56"
                >
                    {Object.entries(SORT_OPTIONS).map(([value, option]) => (
                        <option key={value} value={value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>

            {categories.length > 0 && (
                <div role="group" aria-label="Lọc theo danh mục" className="flex flex-wrap gap-2">
                    {["", ...categories].map((name) => (
                        <button
                            key={name}
                            type="button"
                            aria-pressed={category === name}
                            onClick={() => setCategory(name)}
                            className={`btn btn-sm rounded-full ${
                                category === name ? "btn-primary" : "border-base-300 bg-base-100"
                            }`}
                        >
                            {name || "Tất cả"}
                        </button>
                    ))}
                </div>
            )}

            {courseData.length > 0 && (
                <p aria-live="polite" className="text-sm text-base-content/70">
                    Hiển thị {visibleCourses.length} / {courseData.length} khóa học
                </p>
            )}

            {renderCourses()}
        </section>
    );
}

export default CourseList;
