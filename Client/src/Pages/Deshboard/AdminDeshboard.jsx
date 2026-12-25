import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Title, Tooltip } from "chart.js";
import { useEffect, useState } from "react";
import { Bar, Pie } from "react-chartjs-2";
import {
    BsBook,
    BsCollectionPlayFill,
    BsPencilSquare,
    BsPeopleFill,
    BsPersonBadge,
    BsShieldLockFill,
    BsTrash,
} from "react-icons/bs";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { ROLE_LABELS } from "../../Helpers/labels";
import HomeLayout from "../../Layouts/HomeLayout";
import { deleteCourse, getAllCourse } from "../../Redux/Slices/CourseSlice";
import { getAllUsers, getStatsData, updateUserRole } from "../../Redux/Slices/StatSlice";

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

// The defaults are meant for a light page: labels and grid lines vanish on ours.
ChartJS.defaults.color = "#d1d5db";
ChartJS.defaults.borderColor = "rgba(255, 255, 255, 0.12)";

const chartOptions = { maintainAspectRatio: false };
const barChartOptions = { ...chartOptions, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } };

const actionClass = "transition-all ease-in-out duration-300 text-xl py-2 px-3 rounded-md font-bold";

function StatCard({ label, value, icon }) {
    return (
        <div className="flex items-center justify-between p-5 gap-5 rounded-md shadow-md">
            <div className="flex flex-col items-center">
                <p className="font-semibold">{label}</p>
                <h3 className="text-4xl font-bold">{value}</h3>
            </div>
            {icon}
        </div>
    );
}

function AdminDeshboard() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const currentUser = useSelector((state) => state.auth.data);
    const { allUsersCount, adminUsersCount, googleUsersCount, totalCoursesCount, users } = useSelector(
        (state) => state.stat
    );
    const courses = useSelector((state) => state.course.courseData);
    const [updatingUserId, setUpdatingUserId] = useState(null);

    useEffect(() => {
        // Independent requests, so they run in parallel.
        dispatch(getAllCourse());
        dispatch(getStatsData());
        dispatch(getAllUsers());
    }, [dispatch]);

    const regularUsersCount = Math.max(0, allUsersCount - adminUsersCount);
    const localUsersCount = Math.max(0, allUsersCount - googleUsersCount);

    const roleData = {
        labels: ["Học viên", "Quản trị viên"],
        datasets: [
            {
                label: "Tài khoản theo vai trò",
                data: [regularUsersCount, adminUsersCount],
                backgroundColor: ["#eab308", "#22c55e"],
                borderColor: ["#eab308", "#22c55e"],
                borderWidth: 1,
            },
        ],
    };

    const providerData = {
        labels: ["Đăng nhập Google", "Email và mật khẩu", "Khóa học"],
        datasets: [
            {
                label: "Tổng quan hệ thống",
                data: [googleUsersCount, localUsersCount, totalCoursesCount || courses.length],
                backgroundColor: ["#3b82f6", "#f59e0b", "#10b981"],
            },
        ],
    };

    async function onCourseDelete(id) {
        if (window.confirm("Bạn có chắc muốn xóa khóa học này?")) {
            await dispatch(deleteCourse(id));
        }
    }

    async function onRoleToggle(user) {
        const nextRole = user.role === "ADMIN" ? "USER" : "ADMIN";
        if (!window.confirm(`Đổi vai trò của ${user.email} thành ${ROLE_LABELS[nextRole]}?`)) return;
        setUpdatingUserId(user._id);
        await dispatch(updateUserRole({ id: user._id, role: nextRole }));
        setUpdatingUserId(null);
    }

    return (
        <HomeLayout>
            <div className="min-h-[90vh] pt-16 flex flex-col gap-10 text-white">
                <h1 className="text-center text-3xl sm:text-5xl font-semibold text-yellow-500">Bảng quản trị</h1>

                <div className="grid md:grid-cols-2 gap-5 m-auto md:mx-10 px-4 md:px-0 w-full md:w-auto">
                    <div className="flex flex-col items-center gap-10 p-5 shadow-lg rounded-md min-w-0">
                        <div className="relative w-full h-80">
                            <Pie data={roleData} options={chartOptions} />
                        </div>
                        <div className="grid sm:grid-cols-2 gap-5">
                            <StatCard
                                label="Tổng người dùng"
                                value={allUsersCount}
                                icon={<BsPeopleFill className="text-yellow-500 text-5xl" />}
                            />
                            <StatCard
                                label="Quản trị viên"
                                value={adminUsersCount}
                                icon={<BsShieldLockFill className="text-green-500 text-5xl" />}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col items-center gap-10 p-5 shadow-lg rounded-md min-w-0">
                        <div className="relative w-full h-80">
                            <Bar data={providerData} options={barChartOptions} />
                        </div>
                        <div className="grid sm:grid-cols-2 gap-5">
                            <StatCard
                                label="Tài khoản Google"
                                value={googleUsersCount}
                                icon={<BsPersonBadge className="text-blue-400 text-5xl" />}
                            />
                            <StatCard
                                label="Tổng khóa học"
                                value={totalCoursesCount || courses.length}
                                icon={<BsBook className="text-emerald-400 text-5xl" />}
                            />
                        </div>
                    </div>
                </div>

                <div className="w-[90%] lg:w-[80%] self-center flex flex-col items-center justify-center gap-6">
                    <div className="flex w-full items-center justify-between gap-4">
                        <h2 className="text-2xl sm:text-3xl font-semibold">Phân quyền người dùng</h2>
                    </div>

                    <div className="overflow-x-auto w-full">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>STT</th>
                                    <th>Họ tên</th>
                                    <th>Email</th>
                                    <th>Đăng nhập bằng</th>
                                    <th>Vai trò</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((user, index) => {
                                    const isSelf = user._id === currentUser?._id;
                                    const isAdmin = user.role === "ADMIN";
                                    return (
                                        <tr key={user._id}>
                                            <td>{index + 1}</td>
                                            <td className="capitalize min-w-36">{user.fullName}</td>
                                            <td>{user.email}</td>
                                            <td>{user.authProvider === "google" ? "Google" : "Email"}</td>
                                            <td>
                                                <span
                                                    className={`badge font-semibold ${
                                                        isAdmin ? "badge-success" : "badge-warning"
                                                    }`}
                                                >
                                                    {ROLE_LABELS[user.role]}
                                                </span>
                                            </td>
                                            <td>
                                                <button
                                                    disabled={isSelf || updatingUserId === user._id}
                                                    onClick={() => onRoleToggle(user)}
                                                    className={`px-3 py-1 rounded text-sm font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                                        isAdmin
                                                            ? "bg-red-600 hover:bg-red-500"
                                                            : "bg-yellow-600 hover:bg-yellow-500"
                                                    }`}
                                                >
                                                    {isSelf ? "Tài khoản của bạn" : isAdmin ? "Chuyển thành học viên" : "Cấp quyền quản trị"}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="w-[90%] lg:w-[80%] self-center flex flex-col items-center justify-center gap-10 mb-10">
                    <div className="flex w-full items-center justify-between gap-4">
                        <h2 className="text-2xl sm:text-3xl font-semibold">Danh sách khóa học</h2>
                        <button
                            onClick={() => navigate("/course/create")}
                            className="w-fit bg-yellow-500 hover:bg-yellow-600 transition-all ease-in-out duration-300 rounded py-2 px-2 sm:px-4 font-semibold sm:text-lg cursor-pointer"
                        >
                            Tạo khóa học mới
                        </button>
                    </div>

                    <div className="overflow-x-auto w-full">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>STT</th>
                                    <th>Tiêu đề</th>
                                    <th>Danh mục</th>
                                    <th>Giảng viên</th>
                                    <th>Số bài giảng</th>
                                    <th>Mô tả</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {courses.map((course, index) => (
                                    <tr key={course._id}>
                                        <td>{index + 1}</td>
                                        <td className="min-w-40">{course.title}</td>
                                        <td>{course.category}</td>
                                        <td>{course.createdBy}</td>
                                        <td>{course.numberOfLectures}</td>
                                        <td className="min-w-64">
                                            <p className="line-clamp-2">{course.description}</p>
                                        </td>
                                        <td>
                                            <div className="flex items-center gap-4">
                                                <button
                                                    aria-label={`Xem bài giảng của ${course.title}`}
                                                    title="Bài giảng"
                                                    className={`${actionClass} bg-green-500 hover:bg-green-600`}
                                                    onClick={() =>
                                                        navigate("/course/displaylecture", { state: { ...course } })
                                                    }
                                                >
                                                    <BsCollectionPlayFill />
                                                </button>
                                                <button
                                                    aria-label={`Sửa ${course.title}`}
                                                    title="Sửa"
                                                    className={`${actionClass} bg-yellow-500 hover:bg-yellow-600`}
                                                    onClick={() => navigate("/course/edit", { state: { ...course } })}
                                                >
                                                    <BsPencilSquare />
                                                </button>
                                                <button
                                                    aria-label={`Xóa ${course.title}`}
                                                    title="Xóa"
                                                    className={`${actionClass} bg-red-500 hover:bg-red-600`}
                                                    onClick={() => onCourseDelete(course._id)}
                                                >
                                                    <BsTrash />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </HomeLayout>
    );
}

export default AdminDeshboard;
