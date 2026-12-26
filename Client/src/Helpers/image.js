/**
 * Shrinks a photo in the browser before it is uploaded: quicker to send from a phone, and small
 * enough to keep in the database. A picture the browser cannot read is sent as it is, and the
 * server decides.
 */
export async function shrinkImage(file, maxSide) {
    let bitmap;
    try {
        bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
        return file;
    }
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    // JPEG has no transparency: without a background, clear areas would turn black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    // A small original, such as a simple logo, is kept: re-encoding would only make it worse.
    if (!blob || (scale === 1 && file.size <= blob.size)) return file;
    return new File([blob], `${file.name.replace(/\.[^.]*$/, "") || "image"}.jpg`, { type: "image/jpeg" });
}
