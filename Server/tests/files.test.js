// Uploads with no Cloudinary account: the real storage code on a throwaway database, over real HTTP.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import mongoose from 'mongoose';

import { PASSWORD, realMedia, startTestServer } from './helpers.js';

const { default: media } = await import('../services/media.js');
Object.assign(media, realMedia);
for (const name of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) delete process.env[name];

const api = '/api/v1/course';
let server;
let admin;

// The first bytes are what tell a file's kind; the rest only has to be recognisable.
const filled = (head, length) => {
    const bytes = Buffer.alloc(length, 0).map((_, index) => index % 251);
    Buffer.from(head).copy(bytes);
    return bytes;
};
const jpeg = (length = 3000) => filled([0xff, 0xd8, 0xff, 0xe0], length);
const mp4 = (length = 600_000) => filled([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d], length);

const form = (fields, field, bytes, filename, type) => {
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.append(key, value);
    data.append(field, new Blob([bytes], { type }), filename);
    return data;
};
const details = {
    title: 'Storing files here',
    description: 'A course whose files are in the database',
    category: 'Math',
    createdBy: 'Sam Teacher',
};
const cover = (bytes = jpeg()) => form(details, 'thumbnail', bytes, 'cover.jpg', 'image/jpeg');
const video = (bytes = mp4()) =>
    form({ title: 'One', description: 'First' }, 'lecture', bytes, 'one.mp4', 'video/mp4');

const download = async (url, headers = {}, method = 'GET') => {
    const response = await fetch(server.baseUrl + url, { method, headers });
    return { status: response.status, headers: response.headers, bytes: Buffer.from(await response.arrayBuffer()) };
};
const stored = () => mongoose.connection.db.collection('uploads.files').countDocuments();
const chunks = () => mongoose.connection.db.collection('uploads.chunks').countDocuments();

before(async () => {
    server = await startTestServer();
    admin = await server.signUp('admin@client.test', { role: 'ADMIN' });
});
after(async () => {
    await server.stop();
});

describe('files kept in the database', () => {
    let course;

    it('creates a course, and serves its picture to anyone', async () => {
        const bytes = jpeg();
        // Called .png by the browser, but it is a JPEG: the content decides how it is served.
        const made = await admin.post(api, { form: form(details, 'thumbnail', bytes, 'cover.png', 'image/png') });
        assert.equal(made.status, 201, made.body.message);
        course = made.body.course;
        assert.match(course.thumbnail.secure_url, /^\/api\/v1\/files\/[a-f0-9]{24}$/);

        const picture = await download(course.thumbnail.secure_url);
        assert.equal(picture.status, 200);
        assert.equal(picture.headers.get('content-type'), 'image/jpeg');
        assert.match(picture.headers.get('cache-control'), /immutable/);
        assert.ok(picture.bytes.equals(bytes));
    });

    it('serves a lecture video in the parts a player asks for', async () => {
        const bytes = mp4();
        const added = await admin.post(`${api}/${course._id}`, { form: video(bytes) });
        assert.equal(added.status, 200, added.body.message);
        const url = added.body.lectures[0].lecture.secure_url;

        const whole = await download(url);
        assert.equal(whole.headers.get('content-type'), 'video/mp4');
        assert.equal(whole.headers.get('accept-ranges'), 'bytes');
        assert.ok(whole.bytes.equals(bytes));

        // Across the boundary between two stored chunks, the rest of the file, and the end of it.
        for (const [range, from, to] of [
            ['bytes=261000-262999', 261_000, 263_000],
            ['bytes=599990-', 599_990, 600_000],
            ['bytes=-5', 599_995, 600_000],
            ['bytes=0-1', 0, 2],
        ]) {
            const part = await download(url, { range });
            assert.equal(part.status, 206, range);
            assert.equal(part.headers.get('content-range'), `bytes ${from}-${to - 1}/600000`, range);
            assert.ok(part.bytes.equals(bytes.subarray(from, to)), range);
        }
        const past = await download(url, { range: 'bytes=700000-' });
        assert.equal(past.status, 416);
        assert.equal(past.headers.get('content-range'), 'bytes */600000');

        const head = await download(url, {}, 'HEAD');
        assert.equal(head.headers.get('content-length'), '600000');
        assert.equal(head.bytes.length, 0);
    });

    it('answers 404 for a file that is not there', async () => {
        for (const id of ['000000000000000000000000', 'not-an-id', '..%2F..%2Fapp.js']) {
            assert.equal((await download(`/api/v1/files/${id}`)).status, 404, id);
        }
    });

    it('refuses a file that is not what it claims to be, and keeps nothing', async () => {
        const before = await stored();
        const page = Buffer.from('<script>alert(1)</script>');
        assert.equal((await admin.post(api, { form: cover(page) })).status, 400);
        assert.equal((await admin.post(`${api}/${course._id}`, { form: video(jpeg()) })).status, 400);
        assert.equal(await stored(), before);
    });

    it('stops taking files before the database is full', async () => {
        process.env.FILE_STORAGE_LIMIT_MB = '1';
        try {
            const before = await stored();
            const response = await admin.post(`${api}/${course._id}`, { form: video(mp4(600_000)) });
            assert.equal(response.status, 507);
            assert.match(response.body.message, /không còn đủ chỗ/);
            assert.equal(await stored(), before);

            const status = await admin.get('/api/v1/admin/status');
            assert.equal(status.body.files.provider, 'database');
            assert.equal(status.body.files.limitBytes, 1024 * 1024);
            assert.ok(status.body.files.usedBytes > 600_000);
        } finally {
            delete process.env.FILE_STORAGE_LIMIT_MB;
        }
    });

    it('stops playing videos before the month\'s traffic can get the service suspended', async () => {
        const lectures = (await admin.get(`${api}/${course._id}`)).body.lectures;
        const url = lectures[0].lecture.secure_url;
        const used = async () => (await admin.get('/api/v1/admin/status')).body.files.videoTraffic.usedBytes;
        const counted = async (expected) => {
            // The count is written just after the last byte has gone.
            for (let attempt = 0; attempt < 50 && (await used()) !== expected; attempt += 1) {
                await new Promise((resolve) => setTimeout(resolve, 20));
            }
            assert.equal(await used(), expected);
        };

        const before = await used();
        await download(url, { range: 'bytes=0-999' });
        await counted(before + 1000);
        await download(url, {}, 'HEAD');
        await download(course.thumbnail.secure_url);
        await counted(before + 1000);

        process.env.VIDEO_TRAFFIC_LIMIT_GB = '0.000001';
        try {
            const refused = await download(url);
            assert.equal(refused.status, 503);
            assert.doesNotMatch(refused.headers.get('cache-control') ?? '', /immutable/);
            assert.equal((await download(course.thumbnail.secure_url)).status, 200, 'pictures still show');
        } finally {
            delete process.env.VIDEO_TRAFFIC_LIMIT_GB;
        }
        assert.equal((await download(url, { range: 'bytes=0-1' })).status, 206);
    });

    it('removes files with whatever used them', async () => {
        const oldCover = course.thumbnail.secure_url;
        const updated = await admin.put(`${api}/${course._id}`, { form: cover(jpeg(4000)) });
        assert.equal(updated.status, 200);
        assert.equal((await download(oldCover)).status, 404);

        const second = await admin.post(`${api}/${course._id}`, { form: video(mp4(1000)) });
        const [kept, removed] = second.body.lectures;
        assert.equal((await admin.delete(`${api}/${course._id}/lectures/${removed._id}`)).status, 200);
        assert.equal((await download(removed.lecture.secure_url)).status, 404);
        assert.equal((await download(kept.lecture.secure_url)).status, 200);

        assert.equal((await admin.delete(`${api}/${course._id}`)).status, 200);
        assert.equal(await stored(), 0);
        assert.equal(await chunks(), 0);
    });

    it('never loses a sign-up over its picture', async () => {
        const account = (email, bytes) =>
            server.client().post('/api/v1/user/register', {
                form: form({ fullName: 'New Person', email, password: PASSWORD }, 'avatar', bytes, 'me.jpg', 'image/jpeg'),
            });

        const tooBig = await account('big@client.test', jpeg(1024 * 1024 + 1));
        assert.equal(tooBig.status, 201);
        assert.match(tooBig.body.message, /chưa lưu được/);
        assert.equal(tooBig.body.user.avatar.secure_url, '/default-avatar.svg');
        assert.equal(await stored(), 0);

        const fine = await account('fine@client.test', jpeg());
        assert.equal(fine.body.message, 'Đăng ký tài khoản thành công');
        assert.equal((await download(fine.body.user.avatar.secure_url)).status, 200);
    });

    it('replaces an avatar, and leaves no old one behind', async () => {
        const browser = server.client();
        await browser.post('/api/v1/user/login', { json: { email: 'fine@client.test', password: PASSWORD } });
        const changed = await browser.put('/api/v1/user/update', {
            form: form({ fullName: 'New Person' }, 'avatar', jpeg(5000), 'new.jpg', 'image/jpeg'),
        });
        assert.equal(changed.status, 200);
        assert.equal(await stored(), 1);
    });
});
