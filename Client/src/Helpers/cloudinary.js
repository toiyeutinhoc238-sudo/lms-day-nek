/**
 * Asks Cloudinary for a modern format at the size actually displayed, instead of the original upload.
 * Other URLs are returned unchanged.
 */
export function optimizedImage(url, width) {
    if (!url?.includes("res.cloudinary.com") || !url.includes("/image/upload/")) return url;
    return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
