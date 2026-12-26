// Lectures that stay on YouTube. Nothing here talks to YouTube or Cloudinary.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { v2 as cloudinary } from 'cloudinary';

import { youTubeId } from '../utils/youtube.js';
import { fakes, formWithFile, realMedia, startTestServer } from './helpers.js';

const api = '/api/v1/course';
const ID = 'M7lc1UVf-VE';
let server;
let admin;
let course;

const lecture = { title: 'From YouTube', description: 'A lecture that stays on YouTube' };

before(async () => {
    server = await startTestServer();
    admin = await server.signUp('admin@client.test', { role: 'ADMIN' });
    const fields = { title: 'Videos from elsewhere', description: 'Lectures on YouTube', category: 'Math', createdBy: 'Sam' };
    const created = await admin.post(api, { form: formWithFile(fields, 'thumbnail', 'cover.png', 'image/png') });
    course = created.body.course;
});
after(async () => {
    await server.stop();
});

describe('reading a YouTube address', () => {
    it('finds the video in every usual form', () => {
        for (const address of [
            `https://www.youtube.com/watch?v=${ID}`,
            `https://www.youtube.com/watch?feature=shared&v=${ID}&t=42s`,
            `https://youtu.be/${ID}?si=abc123`,
            `youtu.be/${ID}`,
            `  https://m.youtube.com/watch?v=${ID}  `,
            `https://www.youtube.com/shorts/${ID}`,
            `https://www.youtube.com/live/${ID}?feature=share`,
            `https://www.youtube.com/embed/${ID}`,
            `https://www.youtube-nocookie.com/embed/${ID}`,
        ]) {
            assert.equal(youTubeId(address), ID, address);
        }
    });

    it('refuses everything else', () => {
        for (const address of [
            '',
            'not a link',
            'https://example.com/watch?v=M7lc1UVf-VE',
            'https://youtube.com.example.com/watch?v=M7lc1UVf-VE',
            'https://www.youtube.com/watch?v=short',
            'https://www.youtube.com/@channel',
            'https://www.youtube.com/playlist?list=PL0123456789',
            'javascript:alert(1)',
        ]) {
            assert.equal(youTubeId(address), null, address);
        }
    });
});

describe('a lecture from a YouTube link', () => {
    it('stores the address without uploading anything', async () => {
        const uploads = fakes.uploads.length;
        const added = await admin.post(`${api}/${course._id}`, {
            form: formWithFile({ ...lecture, youtubeUrl: `https://youtu.be/${ID}?si=xyz` }),
        });

        assert.equal(added.status, 200, JSON.stringify(added.body));
        assert.equal(added.body.course.numberOfLectures, 1);
        assert.deepEqual(added.body.lectures[0].lecture, {
            public_id: `yt:${ID}`,
            secure_url: `https://www.youtube.com/watch?v=${ID}`,
        });
        assert.equal(fakes.uploads.length, uploads);
    });

    it('refuses a link to anything else', async () => {
        const refused = await admin.post(`${api}/${course._id}`, {
            json: { ...lecture, youtubeUrl: 'https://example.com/video' },
        });
        assert.equal(refused.status, 400);
        assert.equal(refused.body.message, 'Link YouTube không hợp lệ');
    });

    it('wants exactly one of a file and a link', async () => {
        const both = await admin.post(`${api}/${course._id}`, {
            form: formWithFile({ ...lecture, youtubeUrl: `https://youtu.be/${ID}` }, 'lecture', 'a.mp4', 'video/mp4'),
        });
        const neither = await admin.post(`${api}/${course._id}`, { json: lecture });

        assert.equal(both.status, 400);
        assert.equal(neither.status, 400);
        assert.equal(neither.body.message, 'Vui lòng chọn một video để tải lên, hoặc dán link YouTube');
    });

    it('is for teachers only', async () => {
        const student = await server.signUp('student@client.test');
        const refused = await student.post(`${api}/${course._id}`, {
            json: { ...lecture, youtubeUrl: `https://youtu.be/${ID}` },
        });
        assert.equal(refused.status, 403);
    });

    it('takes stop points like any other lecture', async () => {
        const listed = await admin.get(`${api}/${course._id}`);
        const { _id } = listed.body.lectures[0];
        const stop = await admin.post(`${api}/${course._id}/lectures/${_id}/stops`, {
            json: { title: 'Pause here', question: 'What did you see?', timeSec: 30 },
        });
        assert.equal(stop.status, 201, JSON.stringify(stop.body));
    });

    it('is never sent to Cloudinary for deleting', async () => {
        const asked = [];
        const original = cloudinary.uploader.destroy;
        const names = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
        for (const name of names) process.env[name] = 'test';
        cloudinary.uploader.destroy = async (publicId) => asked.push(publicId);
        try {
            await realMedia.destroy(`yt:${ID}`, 'video');
            await realMedia.destroy('lms/a-real-file', 'video');
        } finally {
            cloudinary.uploader.destroy = original;
            for (const name of names) delete process.env[name];
        }
        assert.deepEqual(asked, ['lms/a-real-file']);
    });
});

describe('the pages may show YouTube', () => {
    it('allows its player script and its privacy-enhanced player, and no other frame from YouTube', async () => {
        const response = await fetch(`${server.baseUrl}/ping`);
        const policy = response.headers.get('content-security-policy');
        const directive = (name) => policy.split(';').find((part) => part.trim().startsWith(`${name} `));

        assert.match(directive('script-src'), /https:\/\/www\.youtube\.com\/iframe_api/);
        assert.match(directive('frame-src'), /https:\/\/www\.youtube-nocookie\.com/);
        assert.doesNotMatch(directive('frame-src'), /www\.youtube\.com/);
        // YouTube refuses to play without a Referer.
        assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    });
});
