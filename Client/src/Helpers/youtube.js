const HOSTS = new Set([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "music.youtube.com",
    "youtube-nocookie.com",
    "www.youtube-nocookie.com",
]);
const ID = /^[A-Za-z0-9_-]{11}$/;

/** The video id in a YouTube address (watch, youtu.be, shorts, live or embed), or null. Same rules as the server's. */
export function youTubeId(address = "") {
    let url;
    try {
        const text = address.trim();
        url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    } catch {
        return null;
    }
    const [first, second] = url.pathname.split("/").filter(Boolean);
    let id = null;
    if (url.hostname === "youtu.be") id = first;
    else if (HOSTS.has(url.hostname)) {
        if (first === "watch") id = url.searchParams.get("v");
        else if (["embed", "shorts", "live", "v"].includes(first)) id = second;
    }
    return ID.test(id ?? "") ? id : null;
}

/** What to say when the YouTube player reports an error. The codes are from its API reference. */
export function youTubeProblem(code) {
    // YouTube does not keep these apart: a video that does not exist is reported as "not embeddable".
    if (code === 100 || code === 101 || code === 150) {
        return "YouTube không cho phát video này: link sai, video đã bị xóa hoặc để Riêng tư, hoặc chủ video đã tắt cho phép nhúng.";
    }
    return `Không phát được video YouTube (mã lỗi ${code}).`;
}

let api;

/** YouTube's IFrame Player API, fetched only when a page shows a YouTube video. */
export function loadYouTubeApi() {
    api ??= new Promise((resolve, reject) => {
        if (window.YT?.Player) {
            resolve(window.YT);
            return;
        }
        const script = document.createElement("script");
        const fail = () => {
            clearTimeout(timer);
            script.remove();
            // Forget the half-loaded API, so that the next attempt starts again.
            window.YT = undefined;
            api = undefined;
            reject(new Error("YouTube API"));
        };
        const timer = setTimeout(fail, 15_000);
        window.onYouTubeIframeAPIReady = () => {
            clearTimeout(timer);
            resolve(window.YT);
        };
        script.src = "https://www.youtube.com/iframe_api";
        script.onerror = fail;
        document.head.append(script);
    });
    return api;
}
