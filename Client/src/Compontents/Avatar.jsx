import { useState } from "react";

import { optimizedImage } from "../Helpers/cloudinary";

const FALLBACK = "/default-avatar.svg";

/** A profile picture, replaced by the default one when there is none or it cannot be loaded. */
function Avatar({ src, size = 96, alt = "", className = "" }) {
    const [failedSrc, setFailedSrc] = useState(null);

    return (
        <img
            src={!src || failedSrc === src ? FALLBACK : optimizedImage(src, size)}
            alt={alt}
            // Google refuses some profile pictures when the page address is sent along.
            referrerPolicy="no-referrer"
            onError={() => setFailedSrc(src)}
            className={`shrink-0 rounded-full object-cover ${className}`}
        />
    );
}

export default Avatar;
