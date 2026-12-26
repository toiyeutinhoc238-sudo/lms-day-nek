import { v2 as cloudinary } from 'cloudinary';

import AppError from '../utils/error.util.js';
import fileStore from './fileStore.js';

const VARIABLES = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];

export const cloudinaryConfigured = () => VARIABLES.every((name) => process.env[name]);

let configured = false;

function getClient() {
    if (!configured) {
        cloudinary.config({
            cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
            api_key: process.env.CLOUDINARY_API_KEY,
            api_secret: process.env.CLOUDINARY_API_SECRET,
            secure: true,
        });
        configured = true;
    }
    return cloudinary;
}

async function upload(filePath, kind, options = {}) {
    // Without a Cloudinary account everything still works, from the database.
    if (!cloudinaryConfigured()) return fileStore.save(filePath, kind);
    try {
        const result = await getClient().uploader.upload(filePath, { folder: 'lms', ...options });
        return { public_id: result.public_id, secure_url: result.secure_url };
    } catch (error) {
        console.error('Cloudinary upload failed:', error?.message ?? error);
        throw new AppError('Tải tệp lên Cloudinary không thành công, vui lòng thử lại', 502);
    }
}

/**
 * @media - File storage: Cloudinary when it is configured, otherwise the database.
 * A file's public_id says where it is: `db:<id>` for the database, `yt:<id>` for a video on YouTube.
 */
const media = {
    uploadAvatar: (filePath) =>
        upload(filePath, 'avatar', { width: 250, height: 250, gravity: 'faces', crop: 'fill' }),
    uploadImage: (filePath) => upload(filePath, 'image'),
    // A lecture can take longer than the library's default of one minute.
    uploadVideo: (filePath) => upload(filePath, 'video', { resource_type: 'video', timeout: 10 * 60_000 }),
    // Best effort: a failed clean-up must not fail the request that triggered it.
    async destroy(publicId, resourceType = 'image') {
        // A YouTube video is not ours to delete.
        if (!publicId || publicId.startsWith('yt:')) return;
        try {
            if (publicId.startsWith('db:')) await fileStore.remove(publicId.slice(3));
            else if (cloudinaryConfigured()) {
                await getClient().uploader.destroy(publicId, { resource_type: resourceType });
            }
        } catch (error) {
            console.error(`Could not delete the file ${publicId}:`, error?.message ?? error);
        }
    },
};

export default media;
