import { useEffect, useState } from "react";

/** A temporary preview URL for a chosen file, released when the file changes or the page closes. */
export function useObjectUrl(file) {
    const [url, setUrl] = useState("");

    useEffect(() => {
        if (!file) {
            setUrl("");
            return undefined;
        }
        const objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    return url;
}
