import { v2 as cloudinary } from 'cloudinary';

import AppError from '../utils/error.util.js';

let configured = false;

function getClient() {
    if (!configured) {
        const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
        if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
            throw new AppError('Chức năng tải tệp lên chưa được cấu hình trên máy chủ', 503);
        }
        cloudinary.config({
            cloud_name: CLOUDINARY_CLOUD_NAME,
            api_key: CLOUDINARY_API_KEY,
            api_secret: CLOUDINARY_API_SECRET,
            secure: true,
        });
        configured = true;
    }
    return cloudinary;
}

async function upload(filePath, options = {}) {
    const client = getClient();
    try {
        const result = await client.uploader.upload(filePath, { folder: 'lms', ...options });
        return { public_id: result.public_id, secure_url: result.secure_url };
    } catch (error) {
        console.error('Cloudinary upload failed:', error?.message ?? error);
        throw new AppError('Tải tệp lên không thành công, vui lòng thử lại', 502);
    }
}

/**
 * @media - File storage on Cloudinary.
 */
const media = {
    uploadAvatar: (filePath) =>
        upload(filePath, { width: 250, height: 250, gravity: 'faces', crop: 'fill' }),
    uploadImage: (filePath) => upload(filePath),
    uploadVideo: (filePath) => upload(filePath, { resource_type: 'video' }),
    // Best effort: a failed clean-up must not fail the request that triggered it.
    async destroy(publicId, resourceType = 'image') {
        if (!publicId) return;
        try {
            await getClient().uploader.destroy(publicId, { resource_type: resourceType });
        } catch (error) {
            console.error(`Could not delete Cloudinary asset ${publicId}:`, error?.message ?? error);
        }
    },
};

export default media;
