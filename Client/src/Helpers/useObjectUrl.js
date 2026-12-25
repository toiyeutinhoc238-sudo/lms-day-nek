import { useMemo, useSyncExternalStore } from "react";

/** The URL exists only while something is subscribed, so it is always released again. */
function createObjectUrlStore(file) {
    let url = "";
    return {
        subscribe(notify) {
            if (!file) return () => {};
            url = URL.createObjectURL(file);
            notify();
            return () => {
                URL.revokeObjectURL(url);
                url = "";
            };
        },
        getSnapshot: () => url,
    };
}

/** A temporary preview URL for a chosen file, released when the file changes or the page closes. */
export function useObjectUrl(file) {
    const store = useMemo(() => createObjectUrlStore(file), [file]);
    return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
