import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { startTestServer } from './helpers.js';

const { default: Course } = await import('../models/course.model.js');
const { default: LessonStop } = await import('../models/lessonStop.model.js');
const { default: StopProgress } = await import('../models/stopProgress.model.js');

let server;
let admin;
let student;
let other;
let courseId;
let lectureId;
let base;

before(async () => {
    server = await startTestServer();
    admin = await server.signUp('admin@client.test', { role: 'ADMIN' });
    student = await server.signUp('student@client.test');
    other = await server.signUp('other@client.test');

    const course = await Course.create({
        title: 'Testing stop points',
        description: 'A course with one lecture',
        category: 'Engineering',
        createdBy: 'Sam Teacher',
        thumbnail: { public_id: 'a', secure_url: 'https://cdn.test/a' },
        lectures: [{ title: 'One', description: 'One', lecture: { public_id: 'v', secure_url: 'https://cdn.test/v' } }],
    });
    courseId = course.id;
    lectureId = course.lectures[0].id;
    base = `/api/v1/course/${courseId}/lectures/${lectureId}/stops`;
});
after(async () => {
    await server.stop();
});

const stop = (fields) => ({
    title: 'First stop',
    question: 'How many ways are there?',
    learningGoal: 'SECRET goal',
    passCriteria: 'SECRET criteria',
    hints: 'SECRET hints',
    timeSec: 60,
    reviewFromSec: 30,
    ...fields,
});

describe('stop points', () => {
    let first;
    let second;

    it('lets only a teacher create them, and checks the input', async () => {
        assert.equal((await server.client().post(base, { json: stop() })).status, 401);
        assert.equal((await student.post(base, { json: stop() })).status, 403);

        for (const bad of [
            { title: '' },
            { question: { $ne: null } },
            { hints: 5 },
            { timeSec: '60' },
            { timeSec: -1 },
            { reviewFromSec: 60 },
            { title: 'x'.repeat(121) },
        ]) {
            assert.equal((await admin.post(base, { json: stop(bad) })).status, 400, JSON.stringify(bad));
        }
        assert.equal(await LessonStop.countDocuments(), 0);

        const later = await admin.post(base, { json: stop({ title: 'Second stop', timeSec: 120 }) });
        const earlier = await admin.post(base, { json: stop() });
        assert.equal(later.status, 201);
        assert.equal(earlier.status, 201);
        first = earlier.body.stop;
        second = later.body.stop;
    });

    it('never sends the teacher notes to a student', async () => {
        const forStudent = await student.get(base);
        assert.equal(forStudent.status, 200);
        assert.deepEqual(forStudent.body.stops.map((item) => item.title), ['First stop', 'Second stop']);
        assert.ok(forStudent.body.stops.every((item) => item.answered === false));
        assert.ok(!JSON.stringify(forStudent.body).includes('SECRET'));

        const forTeacher = await admin.get(base);
        assert.equal(forTeacher.body.stops[0].passCriteria, 'SECRET criteria');
        assert.equal((await server.client().get(base)).status, 401);
    });

    it('records when a question was opened, once', async () => {
        assert.equal((await student.post(`${base}/${first._id}/open`)).status, 200);
        const opened = await StopProgress.findOne({ user: student.userId }).lean();
        await student.post(`${base}/${first._id}/open`);
        const again = await StopProgress.findOne({ user: student.userId }).lean();

        assert.ok(opened.openedAt);
        assert.equal(again.openedAt.getTime(), opened.openedAt.getTime());
        assert.equal(again.answeredAt, null);
    });

    it('keeps the first answer, in order, per student', async () => {
        const skipped = await student.put(`${base}/${second._id}/answer`, { json: { answer: 'too early' } });
        assert.equal(skipped.status, 409);
        for (const answer of ['', '   ', 7, 'x'.repeat(2001)]) {
            const response = await student.put(`${base}/${first._id}/answer`, { json: { answer } });
            assert.equal(response.status, 400, String(answer).slice(0, 10));
        }

        assert.equal((await student.put(`${base}/${first._id}/answer`, { json: { answer: ' 24 ' } })).status, 200);
        assert.equal((await student.put(`${base}/${first._id}/answer`, { json: { answer: '99' } })).status, 200);
        assert.equal((await student.put(`${base}/${second._id}/answer`, { json: { answer: '120' } })).status, 200);

        const record = await StopProgress.findOne({ user: student.userId, stop: first._id }).lean();
        assert.equal(record.answer, '24');
        assert.equal(record.question, 'How many ways are there?');
        assert.ok(record.answeredAt >= record.openedAt);

        // The second question was never reported as opened, so no time is made up for it.
        const unopened = await StopProgress.findOne({ user: student.userId, stop: second._id }).lean();
        assert.equal(unopened.openedAt, null);

        assert.ok((await student.get(base)).body.stops.every((item) => item.answered));
        assert.ok((await other.get(base)).body.stops.every((item) => !item.answered));
    });

    it('leaves no records when the teacher previews', async () => {
        const total = await StopProgress.countDocuments();
        assert.equal((await admin.post(`${base}/${first._id}/open`)).status, 403);
        assert.equal((await admin.put(`${base}/${first._id}/answer`, { json: { answer: 'x' } })).status, 403);
        assert.equal(await StopProgress.countDocuments(), total);
    });

    it('shows a teacher, and only a teacher, what each student did', async () => {
        const url = base.replace(/stops$/, 'results');
        assert.equal((await server.client().get(url)).status, 401);
        assert.equal((await student.get(url)).status, 403);

        const { status, body } = await admin.get(url);
        assert.equal(status, 200);
        assert.deepEqual(body.stops.map((item) => item.title), ['First stop', 'Second stop']);
        assert.deepEqual(body.students.map((item) => item.email), ['student@client.test']);
        assert.equal(body.records.length, 2);
        assert.ok(!JSON.stringify(body).includes('SECRET'));
        assert.ok(!JSON.stringify(body).includes('password'));

        const answered = body.records.find((item) => item.stop === first._id);
        assert.equal(answered.answer, '24');
        assert.equal(answered.student, student.userId);
        assert.ok(answered.openedAt && answered.answeredAt);
        assert.equal(body.records.find((item) => item.stop === second._id).openedAt, null);
    });

    it('edits and deletes a stop, keeping what students wrote', async () => {
        const updated = await admin.put(`${base}/${first._id}`, {
            json: stop({ question: 'New wording?', reviewFromSec: null }),
        });
        assert.equal(updated.status, 200);
        assert.equal(updated.body.stop.reviewFromSec, null);
        assert.equal((await student.put(`${base}/${first._id}`, { json: stop() })).status, 403);
        assert.equal((await student.delete(`${base}/${first._id}`)).status, 403);

        assert.equal((await admin.delete(`${base}/${first._id}`)).status, 200);
        assert.equal((await admin.delete(`${base}/${first._id}`)).status, 404);

        const record = await StopProgress.findOne({ user: student.userId, stop: first._id }).lean();
        assert.equal(record.question, 'How many ways are there?');

        const results = await admin.get(base.replace(/stops$/, 'results'));
        const removed = results.body.stops.find((item) => item._id === first._id);
        assert.deepEqual([removed.removed, removed.question], [true, 'How many ways are there?']);
        assert.equal(results.body.records.length, 2);
    });

    it('answers 404 for a lecture that is not in the course, and drops stops with their lecture', async () => {
        const wrong = `/api/v1/course/${courseId}/lectures/${courseId}/stops`;
        assert.equal((await student.get(wrong)).status, 404);
        assert.equal((await admin.post(wrong, { json: stop() })).status, 404);

        assert.equal(await LessonStop.countDocuments(), 1);
        assert.equal((await admin.delete(`/api/v1/course/${courseId}/lectures/${lectureId}`)).status, 200);
        assert.equal(await LessonStop.countDocuments(), 0);
        assert.equal(await StopProgress.countDocuments(), 2);
    });
});
