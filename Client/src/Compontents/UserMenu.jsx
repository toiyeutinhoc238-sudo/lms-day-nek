import { useEffect, useRef, useState } from "react";
import { BsBoxArrowRight } from "react-icons/bs";
import { Link } from "react-router";

import Avatar from "./Avatar";

function UserMenu({ user, links, onLogout }) {
    const [open, setOpen] = useState(false);
    const root = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (event) => {
            if (!root.current.contains(event.target)) setOpen(false);
        };
        const onKeyDown = (event) => {
            if (event.key === "Escape") setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    return (
        <div ref={root} className="relative">
            <button
                type="button"
                className="btn btn-ghost btn-circle"
                aria-label="Tài khoản của bạn"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
            >
                <Avatar src={user?.avatar?.secure_url} size={80} className="size-9 ring-2 ring-primary/40" />
            </button>

            {open && (
                <div className="surface animate-fade-up absolute right-0 z-50 mt-2 w-64 p-2">
                    <div className="border-b border-base-300 px-3 pt-1 pb-3">
                        <p className="truncate font-semibold capitalize">{user?.fullName}</p>
                        <p className="truncate text-sm text-base-content/70">{user?.email}</p>
                    </div>
                    <ul className="menu w-full px-0">
                        {links.map((link) => (
                            <li key={link.to}>
                                <Link to={link.to} onClick={() => setOpen(false)}>
                                    {link.label}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <button
                                type="button"
                                className="text-error"
                                onClick={() => {
                                    setOpen(false);
                                    onLogout();
                                }}
                            >
                                <BsBoxArrowRight /> Đăng xuất
                            </button>
                        </li>
                    </ul>
                </div>
            )}
        </div>
    );
}

export default UserMenu;
