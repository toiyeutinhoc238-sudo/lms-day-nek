import { useEffect } from "react";

/** Names the browser tab after the page being shown. */
export function usePageTitle(title) {
    useEffect(() => {
        document.title = title ? `${title} · Học Trực Tuyến` : "Hệ thống học trực tuyến";
    }, [title]);
}
