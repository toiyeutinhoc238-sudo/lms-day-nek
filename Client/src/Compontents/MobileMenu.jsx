import { useRef } from "react";
import { BsList, BsXLg } from "react-icons/bs";
import { Link } from "react-router";

import { isCurrentSection } from "../Helpers/navigation";

/** The slide-in menu for narrow screens. A native dialog, so focus and Escape are handled. */
function MobileMenu({ links, accountLinks, pathname, isLoggedIn, onLogout }) {
    const dialog = useRef(null);
    const close = () => dialog.current.close();

    const item = (link) => (
        <li key={link.to}>
            <Link
                to={link.to}
                onClick={close}
                aria-current={isCurrentSection(pathname, link.to) ? "page" : undefined}
                className={isCurrentSection(pathname, link.to) ? "menu-active" : ""}
            >
                {link.label}
            </Link>
        </li>
    );

    return (
        <>
            <button
                type="button"
                className="btn btn-ghost btn-circle lg:hidden"
                aria-label="Mở menu"
                onClick={() => dialog.current.showModal()}
            >
                <BsList className="size-6" />
            </button>

            <dialog
                ref={dialog}
                aria-label="Menu"
                // The backdrop is part of the dialog element: a click on it targets the dialog itself.
                onClick={(event) => event.target === dialog.current && close()}
                className="ml-auto h-dvh max-h-dvh w-72 max-w-[85vw] border-l border-base-300 bg-base-100 text-base-content backdrop:bg-black/50"
            >
                <div className="flex min-h-full flex-col gap-2 p-4">
                    <div className="flex items-center justify-between">
                        <span className="font-bold">Menu</span>
                        <button type="button" className="btn btn-ghost btn-circle btn-sm" aria-label="Đóng menu" onClick={close}>
                            <BsXLg />
                        </button>
                    </div>

                    <ul className="menu w-full px-0">{links.map(item)}</ul>

                    <div className="mt-auto flex flex-col gap-2 border-t border-base-300 pt-3">
                        {isLoggedIn ? (
                            <>
                                <ul className="menu w-full px-0">{accountLinks.map(item)}</ul>
                                <button
                                    type="button"
                                    className="btn btn-outline btn-error"
                                    onClick={() => {
                                        close();
                                        onLogout();
                                    }}
                                >
                                    Đăng xuất
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/login" onClick={close} className="btn btn-outline btn-primary">
                                    Đăng nhập
                                </Link>
                                <Link to="/signup" onClick={close} className="btn btn-primary">
                                    Đăng ký
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </dialog>
        </>
    );
}

export default MobileMenu;
