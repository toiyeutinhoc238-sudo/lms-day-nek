import { useState } from "react";
import { AiFillCloseCircle } from "react-icons/ai";
import { FiMenu } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import Footer from "../Compontents/Footer.jsx";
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
                    <label htmlFor="my-drawer" className="cursor-pointer relative" aria-label="Open menu">
                        <FiMenu size="32px" className="font-bold text-white m-4" />
                    </label>
                </div>
                <div className="drawer-side">
                    <label htmlFor="my-drawer" className="drawer-overlay" aria-label="Close menu"></label>
                    <ul className="menu p-4 w-64 sm:w-80 h-full bg-base-200 text-base-content relative flex-nowrap">
                        <li className="w-fit absolute right-2 z-50">
                            <button onClick={close} aria-label="Close menu">
                                <AiFillCloseCircle size={24} />
                            </button>
                        </li>
                        <li>
                            <Link to="/" onClick={close}>Home</Link>
                        </li>
                        {isLoggedIn && role === "ADMIN" && (
                            <>
                                <li>
                                    <Link to="/admin/deshboard" onClick={close}>Admin Dashboard</Link>
                                </li>
                                <li>
                                    <Link to="/course/create" onClick={close}>Create new course</Link>
                                </li>
                            </>
                        )}
                        <li>
                            <Link to="/courses" onClick={close}>All Courses</Link>
                        </li>
                        <li>
                            <Link to="/contact" onClick={close}>Contact Us</Link>
                        </li>
                        <li>
                            <Link to="/about" onClick={close}>About Us</Link>
                        </li>

                        <li className="mt-auto">
                            <div className="w-full flex flex-col gap-2 hover:bg-transparent">
                                {isLoggedIn ? (
                                    <>
                                        <Link to="/user/profile" onClick={close} className={`${buttonClass} bg-blue-500`}>
                                            Profile
                                        </Link>
                                        <button onClick={handleLogout} className={`${buttonClass} bg-pink-600`}>
                                            Logout
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <Link to="/login" onClick={close} className={`${buttonClass} bg-blue-500`}>
                                            Login
                                        </Link>
                                        <Link to="/signup" onClick={close} className={`${buttonClass} bg-pink-600`}>
                                            Signup
                                        </Link>
                                    </>
                                )}
                            </div>
                        </li>
                    </ul>
                </div>
            </div>

            {children}

            <Footer />
        </div>
    );
}

export default HomeLayout;
