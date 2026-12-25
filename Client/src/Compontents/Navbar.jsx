import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router";

import { accountLinks, isCurrentSection, mainLinks } from "../Helpers/navigation";
import { logout } from "../Redux/Slices/AuthSlice";
import Logo from "./Logo";
import MobileMenu from "./MobileMenu";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "./UserMenu";

function Navbar() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const { isLoggedIn, role, data } = useSelector((state) => state.auth);

    const isAdmin = isLoggedIn && role === "ADMIN";
    const links = mainLinks(isAdmin);
    const personal = accountLinks({ isAdmin, isGoogleAccount: data?.authProvider === "google" });

    async function handleLogout() {
        const response = await dispatch(logout());
        if (response?.payload?.success) navigate("/");
    }

    return (
        <header className="sticky top-0 z-40 border-b border-base-300/70 bg-base-100/85 backdrop-blur-md">
            <nav aria-label="Chính" className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:gap-2">
                <Logo />

                <ul className="ml-6 hidden items-center gap-1 lg:flex">
                    {links.map((link) => {
                        const current = isCurrentSection(pathname, link.to);
                        return (
                            <li key={link.to}>
                                <Link
                                    to={link.to}
                                    aria-current={current ? "page" : undefined}
                                    className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                                        current
                                            ? "bg-primary/12 text-primary"
                                            : "text-base-content/75 hover:bg-base-content/5 hover:text-base-content"
                                    }`}
                                >
                                    {link.label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>

                <div className="ml-auto flex items-center gap-1">
                    <ThemeToggle />
                    {isLoggedIn ? (
                        <UserMenu user={data} links={personal} onLogout={handleLogout} />
                    ) : (
                        <div className="hidden items-center gap-2 sm:flex">
                            <Link to="/login" className="btn btn-ghost">
                                Đăng nhập
                            </Link>
                            <Link to="/signup" className="btn btn-primary">
                                Đăng ký
                            </Link>
                        </div>
                    )}
                    <MobileMenu
                        links={links}
                        accountLinks={personal}
                        pathname={pathname}
                        isLoggedIn={isLoggedIn}
                        onLogout={handleLogout}
                    />
                </div>
            </nav>
        </header>
    );
}

export default Navbar;
