/** The main pages, for the top bar, the phone menu and the footer. */
export function mainLinks(isAdmin) {
    return [
        { to: "/", label: "Trang chủ" },
        { to: "/courses", label: "Khóa học" },
        { to: "/about", label: "Giới thiệu" },
        { to: "/contact", label: "Liên hệ" },
        ...(isAdmin ? [{ to: "/admin/deshboard", label: "Quản trị" }] : []),
    ];
}

export function accountLinks({ isAdmin, isGoogleAccount }) {
    return [
        { to: "/user/profile", label: "Hồ sơ của tôi" },
        { to: "/user/editprofile", label: "Sửa hồ sơ" },
        ...(isGoogleAccount ? [] : [{ to: "/change-password", label: "Đổi mật khẩu" }]),
        ...(isAdmin ? [{ to: "/course/create", label: "Tạo khóa học mới" }] : []),
    ];
}

export function isCurrentSection(pathname, to) {
    if (to === "/") return pathname === "/";
    // A single course and its lectures belong to the course section.
    if (to === "/courses" && pathname.startsWith("/course/")) return true;
    return pathname.startsWith(to);
}
