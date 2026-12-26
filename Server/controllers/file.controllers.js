import { Transform } from 'stream';
import { pipeline } from 'stream/promises';

import fileStore, { countVideoTraffic, videoTrafficBytes, videoTrafficLimitBytes } from '../services/fileStore.js';
import AppError from '../utils/error.util.js';

/**
 * @SERVE_FILE
 * A file kept in the database. Public, like a Cloudinary address. Video players ask for parts of a
 * file (Range), both to seek and, on some phones, to play at all.
 */
export const serveFile = async (req, res) => {
    const file = await fileStore.find(req.params.id);
    if (!file) throw new AppError('Không tìm thấy tệp', 404);

    const isVideo = file.metadata.contentType.startsWith('video/');
    if (isVideo && (await videoTrafficBytes()) >= videoTrafficLimitBytes()) {
        throw new AppError('Đã dùng hết lưu lượng phát video của tháng này', 503);
    }

    res.set({
        'Content-Type': file.metadata.contentType,
        'Accept-Ranges': 'bytes',
        // A new upload gets a new address, so what is at this one never changes.
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Cross-Origin-Resource-Policy': 'cross-origin',
    });

    let start = 0;
    let end = file.length - 1;
    const ranges = req.range(file.length, { combine: true });
    if (ranges === -1) {
        return res.status(416).set('Content-Range', `bytes */${file.length}`).end();
    }
    // Several ranges at once are rare; the whole file is a correct answer to them.
    if (Array.isArray(ranges) && ranges.type === 'bytes' && ranges.length === 1) {
        [{ start, end }] = ranges;
        res.status(206).set('Content-Range', `bytes ${start}-${end}/${file.length}`);
    }
    res.set('Content-Length', String(end - start + 1));
    if (req.method === 'HEAD') return res.end();

    let sent = 0;
    const counter = new Transform({
        transform(chunk, _encoding, done) {
            sent += chunk.length;
            done(null, chunk);
        },
    });
    try {
        await pipeline(fileStore.read(file._id, { start, end: end + 1 }), counter, res);
    } catch (error) {
        // A player drops a request as soon as it has what it needs.
        if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error('Could not send a file:', error.message);
        res.destroy();
    }
    if (isVideo && sent) {
        await countVideoTraffic(sent).catch((error) => console.error('Could not count video traffic:', error.message));
    }
};
