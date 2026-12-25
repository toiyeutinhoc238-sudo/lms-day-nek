import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import CourseCard from "../../Compontents/CourseCard";
import PageLoader from "../../Compontents/PageLoader";
import HomeLayout from "../../Layouts/HomeLayout";
import { getAllCourse } from "../../Redux/Slices/CourseSlice";

function CourseList() {
    const dispatch = useDispatch();
    const { courseData, status } = useSelector((state) => state.course);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");

    useEffect(() => {
        dispatch(getAllCourse());
    }, [dispatch]);

    const categories = useMemo(
        () => [...new Set(courseData.map((course) => course.category).filter(Boolean))].sort(),
        [courseData]
    );

    const visibleCourses = useMemo(() => {
        const term = search.trim().toLowerCase();
        return courseData.filter(
            (course) =>
                (!category || course.category === category) &&
                (!term ||
                    [course.title, course.description, course.createdBy].some((text) =>
                        text?.toLowerCase().includes(term)
                    ))
        );
    }, [courseData, search, category]);

    function renderCourses() {
        if (status === "loading" && !courseData.length) return <PageLoader label="Đang tải khóa học" />;

        if (status === "failed" && !courseData.length) {
            return (
                <div className="text-center space-y-4">
                    <p>Không tải được danh sách khóa học.</p>
                    <button className="btn btn-primary" onClick={() => dispatch(getAllCourse())}>
                        Thử lại
                    </button>
                </div>
            );
        }

        if (!visibleCourses.length) {
            return (
                <p className="text-center text-gray-300">
                    {courseData.length ? "Không có khóa học nào khớp với tìm kiếm." : "Chưa có khóa học nào."}
                </p>
            );
        }

        return (
            <div className="grid xl:grid-cols-3 md:grid-cols-2 grid-cols-1 mx-auto gap-16 text-center mb-10">
                {visibleCourses.map((course) => (
                    <CourseCard key={course._id} data={course} />
                ))}
            </div>
        );
    }

    return (
        <HomeLayout>
            <div className="min-h-[90vh] pt-12 flex flex-col gap-10 text-white">
                <h1 className="text-center text-3xl font-semibold px-4">
                    Khám phá các khóa học từ <span className="font-bold text-yellow-500">chuyên gia trong ngành</span>
                </h1>

                <div className="flex flex-col sm:flex-row gap-3 justify-center px-4">
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Tìm khóa học hoặc giảng viên..."
                        aria-label="Tìm khóa học"
                        className="input input-bordered bg-transparent w-full sm:w-96"
                    />
                    <select
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                        aria-label="Lọc theo danh mục"
                        className="select select-bordered w-full sm:w-56"
                    >
                        <option value="">Tất cả danh mục</option>
                        {categories.map((name) => (
                            <option key={name} value={name}>
                                {name}
                            </option>
                        ))}
                    </select>
                </div>

                {renderCourses()}
            </div>
        </HomeLayout>
    );
}

export default CourseList;
