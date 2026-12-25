import { BsMoonStars, BsSun } from "react-icons/bs";

import { setTheme, useTheme } from "../Helpers/theme";

function ThemeToggle() {
    const dark = useTheme() === "dark";
    const label = dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";

    return (
        <button
            type="button"
            className="btn btn-ghost btn-circle"
            aria-label={label}
            title={label}
            onClick={() => setTheme(dark ? "light" : "dark")}
        >
            {dark ? <BsSun className="size-5" /> : <BsMoonStars className="size-5" />}
        </button>
    );
}

export default ThemeToggle;
