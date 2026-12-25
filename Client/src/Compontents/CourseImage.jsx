import { useState } from "react";
import { BsBook } from "react-icons/bs";

import { optimizedImage } from "../Helpers/cloudinary";

/** A course cover. A missing or broken picture becomes a coloured panel instead of a broken icon. */
function CourseImage({ src, width, alt = "", className = "", eager = false }) {
    const [failedSrc, setFailedSrc] = useState(null);

    if (!src || failedSrc === src) {
        return (
            <div
                role={alt ? "img" : "presentation"}
                aria-label={alt || undefined}
                className={`grid place-items-center bg-linear-to-br from-primary/25 via-primary/10 to-secondary/25 ${className}`}
            >
                <BsBook className="size-1/4 max-h-12 text-primary" aria-hidden="true" />
            </div>
        );
    }

    return (
        <img
            src={optimizedImage(src, width)}
            alt={alt}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            onError={() => setFailedSrc(src)}
            className={`object-cover ${className}`}
        />
    );
}

export default CourseImage;
