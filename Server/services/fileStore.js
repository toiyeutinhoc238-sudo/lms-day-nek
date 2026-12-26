/**
 * Uploaded files kept in MongoDB (GridFS), for when no file service is configured. The database is
 * small on the free tier and also holds the students' records, so files have a limit of their own.
 */
import { createReadStream } from 'fs';
import { open, stat } from 'fs/promises';
import mongoose from 'mongoose';
import { pipeline } from 'stream/promises';

import AppError from '../utils/error.util.js';

const MEGABYTE = 1024 * 1024;

// What a file is, told from its first bytes rather than from what the sender claims.
const SIGNATURES = [
    ['image/jpeg', (head) => head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff],
    ['image/png', (head) => head.toString('latin1', 0, 8) === '\x89PNG\r\n\x1a\n'],
    ['image/webp', (head) => head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP'],
    ['video/webm', (head) => head.readUInt32BE(0) === 0x1a45dfa3],
    // MP4 and QuickTime share one layout, and browsers play both when told MP4.
    ['video/mp4', (head) => ['ftyp', 'moov', 'mdat', 'wide', 'free'].includes(head.toString('latin1', 4, 8))],
];

// Videos are already limited by the upload middleware; pictures are shrunk by the browser first.
const KINDS = {
    avatar: { family: 'image/', maxBytes: MEGABYTE },
    image: { family: 'image/', maxBytes: 4 * MEGABYTE },
    video: { family: 'video/', maxBytes: Infinity },
};

const files = () => mongoose.connection.db.collection('uploads.files');
const traffic = () => mongoose.connection.db.collection('traffic');
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' });
const megabytes = (bytes) => Math.ceil(bytes / MEGABYTE);

export const storageLimitBytes = () => (Number(process.env.FILE_STORAGE_LIMIT_MB) || 350) * MEGABYTE;

export async function storedBytes() {
    const [total] = await files()
        .aggregate([{ $group: { _id: null, bytes: { $sum: '$length' } } }])
        .toArray();
    return total?.bytes ?? 0;
}

// Render's free services allow 5 GB of outgoing traffic a month and are suspended altogether beyond
// it, so videos served from here stop well before that.
export const videoTrafficLimitBytes = () => (Number(process.env.VIDEO_TRAFFIC_LIMIT_GB) || 3) * 1024 * MEGABYTE;
const thisMonth = () => `video-${new Date().toISOString().slice(0, 7)}`;

export async function videoTrafficBytes() {
    const month = await traffic().findOne({ _id: thisMonth() });
    return month?.bytes ?? 0;
}

export const countVideoTraffic = (bytes) =>
    traffic().updateOne({ _id: thisMonth() }, { $inc: { bytes } }, { upsert: true });

async function typeOf(filePath) {
    const handle = await open(filePath, 'r');
    try {
        const head = Buffer.alloc(12);
        await handle.read(head, 0, head.length, 0);
        return SIGNATURES.find(([, matches]) => matches(head))?.[0] ?? null;
    } finally {
        await handle.close();
    }
}

const fileStore = {
    async save(filePath, kind) {
        const { family, maxBytes } = KINDS[kind];
        const contentType = await typeOf(filePath);
        if (!contentType?.startsWith(family)) {
            throw new AppError('Tệp không đúng định dạng hoặc đã bị hỏng', 400);
        }
        const { size } = await stat(filePath);
        if (size > maxBytes) {
            throw new AppError(`Ảnh quá lớn (tối đa ${megabytes(maxBytes)} MB)`, 413);
        }
        const used = await storedBytes();
        if (used + size > storageLimitBytes()) {
            throw new AppError(
                `Kho lưu tệp không còn đủ chỗ (đang dùng ${megabytes(used)}/${megabytes(storageLimitBytes())} MB). Hãy xóa bớt bài giảng, hoặc cấu hình Cloudinary để có thêm dung lượng.`,
                507
            );
        }

        const upload = bucket().openUploadStream(kind, { metadata: { contentType } });
        try {
            await pipeline(createReadStream(filePath), upload);
        } catch (error) {
            await upload.abort().catch(() => {});
            console.error('Could not store the file:', error.message);
            throw new AppError('Không lưu được tệp, vui lòng thử lại', 502);
        }
        const id = String(upload.id);
        return { public_id: `db:${id}`, secure_url: `/api/v1/files/${id}` };
    },

    async find(id) {
        if (!/^[a-f0-9]{24}$/i.test(id)) return null;
        return files().findOne({ _id: new mongoose.Types.ObjectId(id) });
    },

    /** `end` is the position after the last byte wanted. */
    read: (id, { start, end }) => bucket().openDownloadStream(id, { start, end }),

    remove: (id) => bucket().delete(new mongoose.Types.ObjectId(id)),
};

export default fileStore;
