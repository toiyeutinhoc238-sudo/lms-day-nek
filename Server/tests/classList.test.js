// Who may see a course, what the teacher sees about the class, deleting a student's data and
// reporting a chatbot reply, checked over real HTTP against a throwaway database.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { startTestServer } from './helpers.js';

const { default: ClassList } = await import('../models/classList.model.js');
const { default: Course } = await import('../models/course.model.js');
const { default: LessonStop } = await import('../models/lessonStop.model.js');
const { default: StopProgress } = await import('../models/stopProgress.model.js');

let server;
let admin;
let member;
let outsider;
let course;
let lectureId;
let stops;
let base;
let classUrl;

async function makeCourse() {
    return Course.create({
        title: 'Testing class lists',
        description: 'A course with one lecture',
        category: 'Engineering',
        createdBy: 'Sam Teacher',
        thumbnail: { public_id: 'a', secure_url: 'https://cdn.test/a' },
        lectures: [{ title: 'One', description: 'One', lecture: { public_id: 'v', secure_url: 'https://cdn.test/v' } }],
    });
}

before(async () => {
    server = await startTestServer();
    admin = await server.signUp('admin@client.test', { role: 'ADMIN' });
    member = await server.signUp('member@client.test');
    outsider = await server.signUp('outsider@client.test');

    course = await makeCourse();
    lectureId = course.lectures[0].id;
    base = `/api/v1/course/${course.id}/lectures/${lectureId}`;
    classUrl = `/api/v1/course/${course.id}/class`;
    stops = `${base}/stops`;
});
after(async () => {
    await server.stop();
});

const save = (students, restricted = true) => admin.put(classUrl, { json: { students, restricted } });

describe('class list', () => {
    let stop;

    it('reads what a teacher types or pastes, and names the line it cannot read', async () => {
        const response = await save(
            [
                '1\tNguyễn Văn An\tMember@Client.test',
                'Trần Thị Bình, binh@client.test',
                '',
                '  chi@client.test  ',
                'Lê Dũng <dung@client.test>',
                'An lần nữa; member@client.test',
                '2. Phạm Em em@client.test.',
            ].join('\r\n'),
            false
        );
        assert.equal(response.status, 200, response.body.message);
        assert.match(response.body.message, /bỏ 1 dòng trùng/);
        assert.deepEqual(
            response.body.students.map(({ name, email, registered }) => [name, email, registered]),
            [
                ['Nguyễn Văn An', 'member@client.test', true],
                ['Trần Thị Bình', 'binh@client.test', false],
                ['', 'chi@client.test', false],
                ['Lê Dũng', 'dung@client.test', false],
                ['Phạm Em', 'em@client.test', false],
            ]
        );

        for (const [text, line] of [
            ['a@client.test\nNguyễn Văn A', 2],
            ['a@client.test b@client.test', 1],
            ['\n\nhoten@localhost', 3],
        ]) {
            const bad = await save(text);
            assert.equal(bad.status, 400, text);
            assert.match(bad.body.message, new RegExp(`^Dòng ${line}:`));
        }
        assert.equal((await save(['a@client.test'])).status, 400);
        assert.equal((await save('a@client.test', 'yes')).status, 400);
        assert.equal((await save('  \n ')).status, 400, 'an empty list must not lock everyone out');
        assert.equal((await ClassList.findOne()).students.length, 5, 'a rejected list changes nothing');
    });

    it('is for teachers only, and never part of the public course list', async () => {
        for (const who of [server.client(), member]) {
            const expected = who === member ? 403 : 401;
            assert.equal((await who.get(classUrl)).status, expected);
            assert.equal((await who.put(classUrl, { json: { students: '', restricted: false } })).status, expected);
        }
        const publicList = await server.client().get('/api/v1/course');
        assert.ok(!JSON.stringify(publicList.body).includes('binh@client.test'));
        assert.equal((await admin.put('/api/v1/course/000000000000000000000000/class', { json: { students: '', restricted: false } })).status, 404);
    });

    it('opens the course to everyone signed in until the restriction is on, then to the list', async () => {
        const made = await admin.post(stops, {
            json: { title: 'Q', question: 'How many?', timeSec: 10 },
        });
        stop = made.body.stop;
        assert.equal((await outsider.get(`/api/v1/course/${course.id}`)).status, 200);
        assert.equal((await outsider.get(stops)).status, 200);

        assert.equal((await save('An, member@client.test')).status, 200);
        const studentCalls = (who) => [
            who.get(`/api/v1/course/${course.id}`),
            who.get(stops),
            who.post(`${stops}/${stop._id}/open`),
            who.put(`${stops}/${stop._id}/answer`, { json: { answer: '24' } }),
        ];
        for (const response of await Promise.all(studentCalls(outsider))) {
            assert.equal(response.status, 403);
            assert.match(response.body.message, /danh sách lớp/);
        }
        for (const path of ['chat', 'skip', 'report']) {
            assert.equal((await outsider.post(`${stops}/${stop._id}/${path}`, { json: { message: 'x', index: 0 } })).status, 403, path);
        }
        assert.equal(await StopProgress.countDocuments(), 0);

        for (const call of studentCalls(member)) assert.equal((await call).status, 200);
        assert.equal((await admin.get(`/api/v1/course/${course.id}`)).status, 200);
    });

    it('shows the teacher everyone on the list, and anyone else who answered', async () => {
        await save('An Danh Sách, member@client.test\nBình Chưa Đăng Ký, binh@client.test', false);
        await outsider.put(`${stops}/${stop._id}/answer`, { json: { answer: '16' } });

        const { body } = await admin.get(`${base}/results`);
        assert.equal(body.hasClassList, true);
        const byEmail = Object.fromEntries(body.students.map((student) => [student.email, student]));
        assert.deepEqual(
            [byEmail['member@client.test'].fullName, byEmail['member@client.test'].listed],
            ['An Danh Sách', true]
        );
        assert.deepEqual(
            [byEmail['binh@client.test'].registered, byEmail['binh@client.test'].listed],
            [false, true]
        );
        assert.ok(!byEmail['binh@client.test']._id.includes('binh'));
        assert.equal(byEmail['outsider@client.test'].listed, false);
        assert.equal(body.students.length, 3);
    });

    it('deletes everything one student did in the course, and nothing else', async () => {
        const elsewhere = await makeCourse();
        await StopProgress.create({ user: member.userId, stop: stop._id.replace(/.$/, (c) => (c === '0' ? '1' : '0')), course: elsewhere._id, lectureId: elsewhere.lectures[0]._id });
        const url = `/api/v1/course/${course.id}/records/${member.userId}`;

        assert.equal((await member.delete(url)).status, 403);
        const removed = await admin.delete(url);
        assert.deepEqual([removed.status, removed.body.deleted], [200, 1]);
        assert.equal(await StopProgress.countDocuments({ user: member.userId }), 1);
        assert.equal(await StopProgress.countDocuments({ course: course._id }), 1);
        assert.equal((await admin.delete(url)).status, 404);
    });

    it('lets a student report a chatbot reply, and a teacher see and clear it', async () => {
        await StopProgress.create({
            user: member.userId,
            stop: stop._id,
            course: course._id,
            lectureId,
            question: 'How many?',
            messages: [
                { role: 'student', text: 'sixteen' },
                { role: 'tutor', text: 'A rude reply' },
            ],
        });
        const report = (index, who = member) => who.post(`${stops}/${stop._id}/report`, { json: { index } });

        for (const index of [0, 2, 99]) assert.equal((await report(index)).status, 404, String(index));
        for (const index of [-1, '1', 1.5, 101, undefined]) assert.equal((await report(index)).status, 400, String(index));
        assert.equal((await report(1, outsider)).status, 404, 'only your own conversation');
        assert.equal((await report(1, admin)).status, 403);

        assert.equal((await report(1)).status, 200);
        const first = (await StopProgress.findOne({ user: member.userId, stop: stop._id }).lean()).messages[1].reportedAt;
        assert.equal((await report(1)).status, 200);
        const record = await StopProgress.findOne({ user: member.userId, stop: stop._id }).lean();
        assert.equal(record.messages[1].reportedAt.getTime(), first.getTime());

        const opened = await member.post(`${stops}/${stop._id}/open`);
        assert.equal(opened.body.messages[1].reported, true);
        assert.ok(!('reported' in opened.body.messages[0]));
        const results = await admin.get(`${base}/results`);
        assert.ok(results.body.records.some((item) => item.messages.some((message) => message.reported)));

        assert.equal((await member.get('/api/v1/course/reports')).status, 403);
        const list = await admin.get('/api/v1/course/reports');
        assert.equal(list.body.reports.length, 1);
        const [item] = list.body.reports;
        assert.deepEqual([item.reply, item.said, item.question], ['A rude reply', 'sixteen', 'How many?']);
        assert.deepEqual([item.course.title, item.lecture.title, item.stopTitle], ['Testing class lists', 'One', 'Q']);
        assert.ok(!JSON.stringify(list.body).includes('member@client.test'));

        const review = `/api/v1/course/reports/${item.record}/${item.index}`;
        assert.equal((await member.put(review)).status, 403);
        assert.equal((await admin.put(`/api/v1/course/reports/${item.record}/0`)).status, 404);
        assert.equal((await admin.put(review)).status, 200);
        assert.equal((await admin.get('/api/v1/course/reports')).body.reports.length, 0);
    });

    it('goes when the course is deleted, while the answers stay', async () => {
        const before = await StopProgress.countDocuments({ course: course._id });
        assert.equal((await admin.delete(`/api/v1/course/${course.id}`)).status, 200);
        assert.equal(await ClassList.countDocuments(), 0);
        assert.equal(await LessonStop.countDocuments({ course: course._id }), 0);
        assert.equal(await StopProgress.countDocuments({ course: course._id }), before);
    });
});
