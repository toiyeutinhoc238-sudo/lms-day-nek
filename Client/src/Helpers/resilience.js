import { AxiosError } from "axios";
import toast from "react-hot-toast";

const RELOADED_AT = "reloadedForNewVersion";

// About as long as a server takes to start, with room to spare.
const GIVE_UP_AFTER = 90_000;
const WAITS = [2_000, 4_000, 8_000, 15_000];
const STARTING = "server-starting";

/** True when what came back, if anything did, was not written by our API. */
function notFromTheApi({ code, response }) {
    if (!response) return code !== "ERR_CANCELED";
    // The API always answers in JSON. A page is from the host in front of it.
    return typeof response.data !== "object" && [200, 429, 502, 503, 504].includes(response.status);
}

/**
 * A server that is starting or restarting answers again within about a minute. Reading is safe
 * to repeat, so ask again before showing an error. Writing is never repeated: it may have
 * arrived although its answer did not.
 */
export function retryWhileServerStarts(client) {
    client.interceptors.request.use((config) => {
        config.firstSentAt ??= Date.now();
        return config;
    });

    const retry = async (error) => {
        const { config } = error;
        const attempt = config?.attempt ?? 0;
        const repeat =
            config?.method === "get" &&
            notFromTheApi(error) &&
            navigator.onLine &&
            Date.now() - config.firstSentAt < GIVE_UP_AFTER;
        if (!repeat) {
            if (attempt) toast.dismiss(STARTING);
            throw error;
        }
        toast.loading("Máy chủ đang khởi động, vui lòng đợi…", { id: STARTING });
        await new Promise((resolve) => setTimeout(resolve, WAITS[Math.min(attempt, WAITS.length - 1)]));
        return client({ ...config, attempt: attempt + 1 });
    };

    client.interceptors.response.use((response) => {
        // A page with status 200 is the host saying "please wait", not data.
        if (typeof response.data !== "object") {
            const { config, request } = response;
            return retry(new AxiosError("Not an API response", "ERR_BAD_RESPONSE", config, request, response));
        }
        if (response.config.attempt) toast.dismiss(STARTING);
        return response;
    }, retry);
}

/**
 * After a deployment, a tab that was already open can ask for page files that no longer exist.
 * Load the new version once; if that does not help, the error screen is shown.
 */
export function recoverFromNewDeployment() {
    window.addEventListener("vite:preloadError", () => {
        try {
            const last = Number(sessionStorage.getItem(RELOADED_AT)) || 0;
            if (Date.now() - last < 30_000) return;
            sessionStorage.setItem(RELOADED_AT, String(Date.now()));
        } catch {
            return; // without storage there is no telling whether we would reload for ever
        }
        window.location.reload();
    });
}

export function reportConnection() {
    window.addEventListener("offline", () =>
        toast.error("Mất kết nối mạng", { id: "network", duration: Infinity })
    );
    window.addEventListener("online", () => toast.success("Đã có mạng trở lại", { id: "network" }));
}
