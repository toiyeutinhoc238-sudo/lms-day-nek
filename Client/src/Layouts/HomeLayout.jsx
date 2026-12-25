import { useState } from "react";
import { AiFillCloseCircle } from "react-icons/ai";
import { FiMenu } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import { logout } from "../Redux/Slices/AuthSlice.js";

function HomeLayout({ children }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { isLoggedIn, role } = useSelector((state) => state.auth);
    const [open, setOpen] = useState(false);

    const close = () => setOpen(false);

    async function handleLogout() {
        const response = await dispatch(logout());
        if (response?.payload?.success) navigate("/");
    }

    const buttonClass = "block text-center text-[1rem] px-3 py-2 font-semibold rounded-md w-full";

    return (
        <div className="min-h-[90vh]">
            <div className="drawer absolute left-0 z-50 w-fit">
                <input
                    id="my-drawer"
                    type="checkbox"
                    className="drawer-toggle"
                    checked={open}
                    onChange={(event) => setOpen(event.target.checked)}
                />
                <div className="drawer-content">
                    <label htmlFor="my-drawer" className="cursor-pointer relative" aria-label="Mở menu">
                        <FiMenu size="32px" className="font-bold text-white m-4" />
                    </label>
                </div>
                <div className="drawer-side">
                    <label htmlFor="my-drawer" className="drawer-overlay" aria-label="Đóng menu"></label>
                    <ul className="menu p-4 w-64 sm:w-80 h-full bg-base-200 text-base-content relative flex-nowrap">
                        <li className="w-fit absolute right-2 z-50">
                            <button onClick={close} aria-label="Đóng menu">
                                <AiFillCloseCircle size={24} />
                            </button>
                        </li>
                        <li>
                            <Link to="/" onClick={close}>Trang chủ</Link>
                        </li>
                        {isLoggedIn && role === "ADMIN" && (
                            <>
                                <li>
                                    <Link to="/admin/deshboard" onClick={close}>Bảng quản trị</Link>
                                </li>
                                <li>
                                    <Link to="/course/create" onClick={close}>Tạo khóa học mới</Link>
                                </li>
                            </>
                        )}
                        <li>
                            <Link to="/courses" onClick={close}>Tất cả khóa học</Link>
                        </li>
                        <li>
                            <Link to="/contact" onClick={close}>Liên hệ</Link>
                        </li>
                        <li>
                            <Link to="/about" onClick={close}>Giới thiệu</Link>
                        </li>

                        <li className="mt-auto">
                            <div className="w-full flex flex-col gap-2 hover:bg-transparent">
                                {isLoggedIn ? (
                                    <>
                                        <Link to="/user/profile" onClick={close} className={`${buttonClass} bg-blue-500`}>
                                            Hồ sơ
                                        </Link>
                                        <button onClick={handleLogout} className={`${buttonClass} bg-pink-600`}>
                                            Đăng xuất
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <Link to="/login" onClick={close} className={`${buttonClass} bg-blue-500`}>
                                            Đăng nhập
                                        </Link>
                                        <Link to="/signup" onClick={close} className={`${buttonClass} bg-pink-600`}>
                                            Đăng ký
                                        </Link>
                                    </>
                                )}
                            </div>
                        </li>
                    </ul>
                </div>
            </div>

            {children}
        </div>
    );
}

export default HomeLayout;
