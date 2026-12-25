import { Link } from "react-router";

function Logo() {
    return (
        <Link to="/" className="flex min-w-0 items-center gap-2 text-base font-bold tracking-tight sm:gap-2.5 sm:text-lg">
            <img src="/favicon.svg" alt="" width="36" height="36" className="size-8 shrink-0 sm:size-9" />
            <span className="truncate">Học Trực Tuyến</span>
        </Link>
    );
}

export default Logo;
