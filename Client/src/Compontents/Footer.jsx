import { Link } from "react-router";

import { mainLinks } from "../Helpers/navigation";
import Logo from "./Logo";

function Footer() {
    return (
        <footer className="mt-16 border-t border-base-300/70 bg-base-100/60">
            <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-6 sm:flex-row sm:justify-between">
                <Logo />
                <nav aria-label="Chân trang">
                    <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-base-content/75">
                        {[...mainLinks(false), { to: "/privacy", label: "Quyền riêng tư" }].map((link) => (
                            <li key={link.to}>
                                <Link to={link.to} className="hover:text-primary">
                                    {link.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>
        </footer>
    );
}

export default Footer;
