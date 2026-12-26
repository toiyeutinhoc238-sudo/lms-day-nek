import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
    BsBook,
    BsCollectionPlay,
    BsPencilSquare,
    BsPeople,
    BsPlayCircle,
    BsPlusLg,
    BsSearch,
    BsShieldLock,
    BsTrash,
} from "react-icons/bs";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router";

import Avatar from "../../Compontents/Avatar";
import { RankedBars, SegmentedBar, StatTile } from "../../Compontents/Charts";
import ContactMessages from "../../Compontents/ContactMessages";
import CourseImage from "../../Compontents/CourseImage";
import PageHeader from "../../Compontents/PageHeader";
import ReportedReplies from "../../Compontents/ReportedReplies";
import ResetLinkDialog from "../../Compontents/ResetLinkDialog";
import { EmptyState, ErrorState } from "../../Compontents/States";
import SystemStatus from "../../Compontents/SystemStatus";
import { errorMessage } from "../../Helpers/apiRequest";
import axiosInstance from "../../Helpers/axiosinstance";
import { normalizeText, summarizeCourses } from "../../Helpers/courses";
import { ROLE_LABELS } from "../../Helpers/labels";
import { useConfirm } from "../../Helpers/useConfirm";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { deleteCourse, getAllCourse } from "../../Redux/Slices/CourseSlice";
import { getAllUsers, getStatsData, updateUserRole } from "../../Redux/Slices/StatSlice";

const tableSkeleton = (
    <div role="status" className="space-y-3 p-4">
        <span className="sr-only">Đang tải</span>
        <div className="skeleton h-10 w-full" />
        <div className="skeleton h-10 w-full" />
        <div className="skeleton h-10 w-full" />
    </div>
);

function AdminDeshboard() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    usePageTitle("Quản trị");

    const currentUser = useSelector((state) => state.auth.data);
    const { statsStatus, allUsersCount, adminUsersCount, googleUsersCount, usersStatus, users } = useSelector(
        (state) => state.stat
    );
    const { courseData: courses, status: courseStatus } = useSelector((state) => state.course);
    const [updatingUserId, setUpdatingUserId] = useState(null);
    const [userSearch, setUserSearch] = useState("");
    const [confirm, confirmDialog] = useConfirm();
    const [resetLink, setResetLink] = useState(null);

    const load = useCallback(() => {
        // Independent requests, so they run in parallel.
        dispatch(getAllCourse());
        dispatch(getStatsData());
        dispatch(getAllUsers());
    }, [dispatch]);

    useEffect(() => {
        load();
    }, [load]);

    const totals = summarizeCourses(courses);
    // Figures from an earlier visit stay on screen while they are being refreshed.
    const statsReady = statsStatus === "succeeded" || allUsersCount > 0;
    const coursesReady = courseStatus === "succeeded" || courses.length > 0;

    const term = normalizeText(userSearch.trim());
    const visibleUsers = users.filter(
        (user) => !term || normalizeText(user.fullName).includes(term) || normalizeText(user.email).includes(term)
    );

    async function onCourseDelete(course) {
        const agreed = await confirm({
            title: "Xóa khóa học?",
            message: `"${course.title}" và toàn bộ bài giảng sẽ bị xóa vĩnh viễn.`,
            confirmLabel: "Xóa khóa học",
            danger: true,
        });
        if (agreed) {
            await dispatch(deleteCourse(course._id));
        }
    }

    async function onRoleToggle(user) {
        const nextRole = user.role === "ADMIN" ? "USER" : "ADMIN";
        const agreed = await confirm({
            title: "Đổi vai trò?",
            message: `Đổi vai trò của ${user.email} thành ${ROLE_LABELS[nextRole]}?`,
            confirmLabel: "Đổi vai trò",
        });
        if (!agreed) return;
        setUpdatingUserId(user._id);
        await dispatch(updateUserRole({ id: user._id, role: nextRole }));
        setUpdatingUserId(null);
    }

    async function onResetLink(user) {
        try {
            const { data } = await axiosInstance.post(`/user/admin/users/${user._id}/reset-link`);
            setResetLink({ url: data.url, email: user.email });
        } catch (failure) {
            toast.error(errorMessage(failure, "Chưa tạo được liên kết, hãy thử lại"));
        }
    }

    function renderOverview() {
        if (statsStatus === "failed" && !statsReady) {
            return <ErrorState title="Không tải được số liệu" onRetry={load} />;
        }
        return (
            <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatTile label="Người dùng" value={allUsersCount} icon={BsPeople} loading={!statsReady} />
                    <StatTile label="Quản trị viên" value={adminUsersCount} icon={BsShieldLock} loading={!statsReady} />
                    <StatTile label="Khóa học" value={totals.courses} icon={BsBook} loading={!coursesReady} />
                    <StatTile label="Bài giảng" value={totals.lectures} icon={BsPlayCircle} loading={!coursesReady} />
                </div>
                {statsReady && coursesReady && (
                    <div className="grid gap-4 lg:grid-cols-3">
                        <SegmentedBar
                            title="Cách đăng nhập"
                            parts={[
                                { name: "Google", value: googleUsersCount, slot: 1 },
                                {
                                    name: "Email và mật khẩu",
                                    value: Math.max(0, allUsersCount - googleUsersCount),
                                    slot: 2,
                                },
                            ]}
                        />
                        <SegmentedBar
                            title="Vai trò"
                            parts={[
                                { name: "Học viên", value: Math.max(0, allUsersCount - adminUsersCount), slot: 1 },
                                { name: "Quản trị viên", value: adminUsersCount, slot: 2 },
                            ]}
                        />
                        <RankedBars title="Khóa học theo danh mục" items={totals.categories} />
                    </div>
                )}
            </>
        );
    }

    function renderUsers() {
        if (!users.length && usersStatus === "failed") {
            return <ErrorState title="Không tải được danh sách người dùng" onRetry={() => dispatch(getAllUsers())} />;
        }
        if (!users.length && usersStatus !== "succeeded") return <div className="surface">{tableSkeleton}</div>;
        if (!visibleUsers.length) return <EmptyState icon={BsSearch} title="Không tìm thấy người dùng nào" />;

        return (
            <div className="surface overflow-x-auto">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Người dùng</th>
                            <th>Đăng nhập bằng</th>
                            <th>Vai trò</th>
                            <th>Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleUsers.map((user) => {
                            const isSelf = user._id === currentUser?._id;
                            const isAdmin = user.role === "ADMIN";
                            return (
                                <tr key={user._id}>
                                    <td>
                                        <div className="flex items-center gap-3">
                                            <Avatar src={user.avatar?.secure_url} size={80} className="size-10" />
                                            <div className="min-w-36">
                                                <p className="font-medium capitalize">{user.fullName}</p>
                                                <p className="text-sm text-base-content/70">{user.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td>{user.authProvider === "google" ? "Google" : "Email"}</td>
                                    <td>
                                        <span
                                            className={`badge whitespace-nowrap ${isAdmin ? "badge-soft badge-primary" : "badge-ghost"}`}
                                        >
                                            {ROLE_LABELS[user.role]}
                                        </span>
                                    </td>
                                    <td>
                                        {isSelf ? (
                                            <span className="text-sm text-base-content/70">Tài khoản của bạn</span>
                                        ) : (
                                            <div className="flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    disabled={updatingUserId === user._id}
                                                    onClick={() => onRoleToggle(user)}
                                                    className="btn btn-sm whitespace-nowrap border-base-300 bg-base-100"
                                                >
                                                    {isAdmin ? "Chuyển thành học viên" : "Cấp quyền quản trị"}
                                                </button>
                                                {!isAdmin && user.authProvider !== "google" && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onResetLink(user)}
                                                        aria-label={`Tạo liên kết đặt lại mật khẩu cho ${user.email}`}
                                                        className="btn btn-ghost btn-sm whitespace-nowrap"
                                                    >
                                                        Đặt lại mật khẩu
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        );
    }

    function renderCourses() {
        if (!courses.length && courseStatus === "failed") {
            return <ErrorState title="Không tải được danh sách khóa học" onRetry={() => dispatch(getAllCourse())} />;
        }
        if (!coursesReady) return <div className="surface">{tableSkeleton}</div>;
        if (!courses.length) {
            return <EmptyState title="Chưa có khóa học nào" message="Tạo khóa học đầu tiên để bắt đầu." />;
        }

        return (
            <div className="surface overflow-x-auto">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Khóa học</th>
                            <th>Danh mục</th>
                            <th>Giảng viên</th>
                            <th>Bài giảng</th>
                            <th>Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {courses.map((course) => (
                            <tr key={course._id}>
                                <td>
                                    <div className="flex items-center gap-3">
                                        <CourseImage
                                            src={course.thumbnail?.secure_url}
                                            width={160}
                                            className="h-12 w-20 shrink-0 rounded-lg"
                                        />
                                        <p className="min-w-44 font-medium">{course.title}</p>
                                    </div>
                                </td>
                                <td>{course.category}</td>
                                <td>{course.createdBy}</td>
                                <td>{course.numberOfLectures}</td>
                                <td>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            aria-label={`Xem bài giảng của ${course.title}`}
                                            title="Bài giảng"
                                            className="btn btn-ghost btn-square btn-sm"
                                            onClick={() => navigate("/course/displaylecture", { state: { ...course } })}
                                        >
                                            <BsCollectionPlay />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={`Sửa ${course.title}`}
                                            title="Sửa"
                                            className="btn btn-ghost btn-square btn-sm"
                                            onClick={() => navigate("/course/edit", { state: { ...course } })}
                                        >
                                            <BsPencilSquare />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={`Xóa ${course.title}`}
                                            title="Xóa"
                                            className="btn btn-ghost btn-square btn-sm text-error"
                                            onClick={() => onCourseDelete(course)}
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
        );
    }

    return (
        <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
            <PageHeader
                title="Bảng quản trị"
                subtitle="Tổng quan hệ thống, người dùng và khóa học."
                actions={
                    <Link to="/course/create" className="btn btn-primary">
                        <BsPlusLg aria-hidden="true" /> Tạo khóa học
                    </Link>
                }
            />

            <ReportedReplies />
            <ContactMessages />
            <SystemStatus />

            <section aria-label="Tổng quan" className="space-y-4">
                {renderOverview()}
            </section>

            <section aria-labelledby="users-heading" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 id="users-heading" className="text-2xl font-bold tracking-tight">
                        Phân quyền người dùng
                    </h2>
                    <div className="input w-full sm:w-72">
                        <BsSearch className="opacity-60" aria-hidden="true" />
                        <input
                            type="search"
                            value={userSearch}
                            onChange={(event) => setUserSearch(event.target.value)}
                            placeholder="Tìm theo tên hoặc email..."
                            aria-label="Tìm người dùng"
                            className="grow"
                        />
                    </div>
                </div>
                {renderUsers()}
            </section>

            <section aria-labelledby="courses-heading" className="space-y-4">
                <h2 id="courses-heading" className="text-2xl font-bold tracking-tight">
                    Danh sách khóa học
                </h2>
                {renderCourses()}
            </section>

            {confirmDialog}
            {resetLink && <ResetLinkDialog {...resetLink} onClose={() => setResetLink(null)} />}
        </div>
    );
}

export default AdminDeshboard;
