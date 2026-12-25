import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { fakes, formWithFile, startTestServer } from './helpers.js';

const api = '/api/v1/course';
const details = {
    title: 'Testing in practice',
    description: 'How to test a small web service',
    category: 'Engineering',
    createdBy: 'Sam Teacher',
};

let server;
let admin;
let student;
let courseId;

before(async () => {
    server = await startTestServer();
    admin = await server.signUp('admin@client.test', { role: 'ADMIN' });
    student = await server.signUp('student@client.test');
});
after(async () => {
    await server.stop();
});

const thumbnail = (fields = details) => formWithFile(fields, 'thumbnail', 'cover.png', 'image/png');
const lecture = (title = 'First lecture') =>
    formWithFile({ title, description: 'An introduction' }, 'lecture', 'intro.mp4', 'video/mp4');

describe('course management', () => {
    it('answers instead of hanging when the thumbnail is missing', async () => {
        const response = await admin.post(api, { json: details });
        assert.equal(response.status, 400);
        assert.match(response.body.message, /thumbnail/);
    });

    it('does not upload anything for invalid input', async () => {
        const uploads = fakes.uploads.length;
        const response = await admin.post(api, { form: thumbnail({ ...details, title: 'short' }) });

        assert.equal(response.status, 400);
        assert.equal(response.body.message, 'Title must be atleast 8 characters');
        assert.equal(fakes.uploads.length, uploads);
    });

    it('lets an admin create a course and add a lecture', async () => {
        const created = await admin.post(api, { form: thumbnail() });
        assert.equal(created.status, 201);
        courseId = created.body.course._id;

        const added = await admin.post(`${api}/${courseId}`, { form: lecture() });
        assert.equal(added.status, 200);
        assert.equal(added.body.course.numberOfLectures, 1);
        assert.equal(added.body.lectures.length, 1);

        const noVideo = await admin.post(`${api}/${courseId}`, { json: { title: 't', description: 'd' } });
        assert.equal(noVideo.status, 400);
    });

    it('lists courses publicly without lecture links', async () => {
        const response = await server.client().get(api);
        assert.equal(response.status, 200);
        assert.equal(response.body.courses.length, 1);
        assert.ok(!('lectures' in response.body.courses[0]));
    });

    it('forbids every management action to a normal user', async () => {
        const attempts = [
            student.post(api, { form: thumbnail() }),
            student.put(`${api}/${courseId}`, { json: { title: 'Defaced course' } }),
            student.delete(`${api}/${courseId}`),
            student.post(`${api}/${courseId}`, { form: lecture() }),
            student.delete(`${api}/${courseId}/lectures/${courseId}`),
            student.get('/api/v1/admin/stats/users'),
            student.get('/api/v1/user/admin/users'),
        ];
        for (const response of await Promise.all(attempts)) {
            assert.equal(response.status, 403);
        }
    });

    it('shows lectures to any signed-in user for free', async () => {
        assert.equal((await server.client().get(`${api}/${courseId}`)).status, 401);
        assert.equal((await admin.get(`${api}/${courseId}`)).status, 200);

        const response = await student.get(`${api}/${courseId}`);
        assert.equal(response.status, 200);
        assert.equal(response.body.lectures.length, 1);
    });

    it('updates allowed fields only and replaces the thumbnail', async () => {
        const previous = fakes.uploads.find((upload) => upload.kind === 'image').public_id;

        const response = await admin.put(`${api}/${courseId}`, {
            form: thumbnail({ title: 'Testing, second edition', numberOfLectures: '99' }),
        });

        assert.equal(response.status, 200);
        assert.equal(response.body.course.title, 'Testing, second edition');
        assert.equal(response.body.course.numberOfLectures, 1);
        assert.notEqual(response.body.course.thumbnail.public_id, previous);
        assert.ok(fakes.destroyed.some((asset) => asset.publicId === previous));
    });

    it('answers 404 or 400 for courses that do not exist', async () => {
        assert.equal((await admin.get(`${api}/64b000000000000000000000`)).status, 404);
        assert.equal((await admin.get(`${api}/not-an-id`)).status, 400);
        assert.equal((await admin.delete(`${api}/64b000000000000000000000`)).status, 404);
    });

    it('deletes the files along with lectures and courses', async () => {
        const second = await admin.post(`${api}/${courseId}`, { form: lecture('Second lecture') });
        const [first, last] = second.body.lectures;

        const removed = await admin.delete(`${api}/${courseId}/lectures/${first._id}`);
        assert.equal(removed.status, 200);
        assert.deepEqual(fakes.destroyed.at(-1), { publicId: first.lecture.public_id, resourceType: 'video' });

        const remaining = await admin.get(`${api}/${courseId}`);
        assert.deepEqual(remaining.body.lectures.map((item) => item._id), [last._id]);

        assert.equal((await admin.delete(`${api}/${courseId}`)).status, 200);
        assert.ok(fakes.destroyed.some((asset) => asset.publicId === last.lecture.public_id));
        assert.equal((await server.client().get(api)).body.courses.length, 0);
    });
});
