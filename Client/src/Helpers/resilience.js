import toast from "react-hot-toast";

const RELOADED_AT = "reloadedForNewVersion";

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
