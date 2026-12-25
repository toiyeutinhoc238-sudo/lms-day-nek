import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

import AppError from '../utils/error.util.js';

export const UPLOAD_DIR = fileURLToPath(new URL('../uploads', import.meta.url));

const MEGABYTE = 1024 * 1024;

// Random names: two people uploading "avatar.png" at the same time must not overwrite each other.
const storage = multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
        cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
});

// Temporary files are removed once the response is finished, whether the request succeeded or not.
const removeTempFile = (req, res, next) => {
    const { file } = req;
    if (file) {
        res.once('close', () => {
            fs.rm(file.path, { force: true }).catch(() => {});
        });
    }
    next();
};

function singleUpload({ extensions, mimeType, maxBytes }) {
    const fileFilter = (_req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        if (!extensions.includes(extension) || !mimeType.test(file.mimetype)) {
            return cb(new AppError(`Định dạng tệp không được hỗ trợ. Chỉ chấp nhận: ${extensions.join(', ')}`, 400));
        }
        cb(null, true);
    };

    return (field) => [
        multer({ storage, fileFilter, limits: { fileSize: maxBytes(), files: 1, fields: 20 } }).single(field),
        removeTempFile,
    ];
}

/**
 * @uploadImage / @uploadVideo - Middleware to handle a single file upload using multer.
 */
export const uploadImage = singleUpload({
    extensions: ['.jpg', '.jpeg', '.png', '.webp'],
    mimeType: /^image\/(jpeg|png|webp)$/,
    maxBytes: () => 10 * MEGABYTE,
});

export const uploadVideo = singleUpload({
    extensions: ['.mp4', '.webm', '.mov'],
    mimeType: /^video\//,
    maxBytes: () => (Number(process.env.MAX_VIDEO_UPLOAD_MB) || 50) * MEGABYTE,
});
