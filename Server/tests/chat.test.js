// The chatbot's rules, checked over real HTTP. The language model is a local stand-in that speaks
// the same format: these tests say nothing about how well a real model teaches or grades.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, beforeEach, describe, it } from 'node:test';

import { startTestServer } from './helpers.js';

const { default: Course } = await import('../models/course.model.js');
const { default: StopProgress } = await import('../models/stopProgress.model.js');

const AI_VARIABLES = ['AI_API_KEY', 'AI_BASE_URL', 'AI_MODEL', 'CLOUDFLARE_ACCOUNT_ID'];
const model = { requests: [], status: 200, delayMs: 0, verdict: null };

/** The grader passes a conversation whose latest student message contains "24". */
const standIn = createServer((request, response) => {
    let raw = '';
    request.on('data', (chunk) => (raw += chunk));
    request.on('end', () => {
        const body = JSON.parse(raw);
        model.requests.push({ ...body, path: request.url, authorization: request.headers.authorization });
        const grading = body.response_format?.type === 'json_object';
        let content = 'Em thử đếm xem có mấy ô trống?';
        if (grading) {
            const said = JSON.parse(body.messages[1].content).conversation.filter((item) => item.who === 'học sinh');
            content =
                model.verdict ?? JSON.stringify({ passed: said.at(-1).text.includes('24'), reason: 'vì thử' });
        }
        setTimeout(() => {
            response.writeHead(model.status, { 'content-type': 'application/json' });
            response.end(
                JSON.stringify(
                    model.status === 200
                        ? { choices: [{ message: { content } }], usage: { prompt_tokens: 10, completion_tokens: 2 } }
                        : { error: { message: 'allowance used up' } }
                )
            );
        }, model.delayMs);
    });
});

let server;
let admin;
let student;
let base;
let saved;

const configure = () => {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_BASE_URL = `http://127.0.0.1:${standIn.address().port}/v1`;
    process.env.AI_MODEL = 'stand-in';
    delete process.env.CLOUDFLARE_ACCOUNT_ID;
};

before(async () => {
    saved = Object.fromEntries(AI_VARIABLES.map((name) => [name, process.env[name]]));
    server = await startTestServer();
    await new Promise((resolve) => standIn.listen(0, resolve));
    admin = await server.signUp('admin@client.test', { role: 'ADMIN' });
    student = await server.signUp('student@client.test');
});
after(async () => {
    for (const [name, value] of Object.entries(saved)) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
    }
    standIn.closeAllConnections();
    standIn.close();
    await server.stop();
});

beforeEach(() => {
    configure();
    Object.assign(model, { requests: [], status: 200, delayMs: 0, verdict: null });
});

const fields = (extra) => ({
    title: 'Lock',
    question: 'How many codes?',
    passCriteria: 'SECRET: 24 because 4!',
    hints: 'SECRET hint',
    timeSec: 60,
    useChatbot: true,
    maxTurns: 3,
    ...extra,
});

/** A fresh lecture with the given stops, so that each test starts from nothing. */
async function lecture(...stops) {
    const course = await Course.create({
        title: 'Chatbot testing',
        description: 'A course with one lecture',
        category: 'Math',
        createdBy: 'Sam Teacher',
        thumbnail: { public_id: 'a', secure_url: 'https://cdn.test/a' },
        lectures: [{ title: 'One', description: 'One', lecture: { public_id: 'v', secure_url: 'https://cdn.test/v' } }],
    });
    base = `/api/v1/course/${course.id}/lectures/${course.lectures[0].id}/stops`;
    const made = [];
    for (const stop of stops) {
        const response = await admin.post(base, { json: stop });
        assert.equal(response.status, 201, response.body.message);
        made.push(response.body.stop);
    }
    return made;
}
const chat = (stop, message, who = student) => who.post(`${base}/${stop._id}/chat`, { json: { message } });
const record = (stop) => StopProgress.findOne({ stop: stop._id }).lean();

describe('chatbot stops', () => {
    it('checks what the teacher sets', async () => {
        await lecture();
        for (const bad of [
            { passCriteria: ' ' },
            { useChatbot: 'yes' },
            { maxTurns: 0 },
            { maxTurns: 21 },
            { maxTurns: '3' },
            { maxTurns: 1.5 },
        ]) {
            assert.equal((await admin.post(base, { json: fields(bad) })).status, 400, JSON.stringify(bad));
        }
    });

    it('tells students which stops chat, and nothing about how they are graded', async () => {
        const [stop] = await lecture(fields());
        const list = await student.get(base);
        assert.equal(list.body.stops[0].chat, true);
        assert.ok(!JSON.stringify(list.body).includes('SECRET'));
        assert.ok(!('useChatbot' in list.body.stops[0]));
        assert.equal((await admin.get(base)).body.aiReady, true);

        // The single-answer route must not be a way around the grader.
        const around = await student.put(`${base}/${stop._id}/answer`, { json: { answer: 'let me through' } });
        assert.equal(around.status, 409);
    });

    it('guides until the grader passes the student, then lets the video go on', async () => {
        const [stop] = await lecture(fields());
        await student.post(`${base}/${stop._id}/open`);

        const first = await chat(stop, 'I think 16');
        assert.equal(first.status, 200);
        assert.deepEqual([first.body.outcome, first.body.turnsLeft], [null, 2]);
        assert.match(first.body.reply, /ô trống/);
        assert.ok(!('reason' in first.body));

        const [grader, tutor] = model.requests;
        assert.equal(grader.path, '/v1/chat/completions');
        assert.equal(grader.authorization, 'Bearer test-key');
        assert.match(grader.messages[1].content, /SECRET: 24/);
        assert.deepEqual(tutor.messages.map((message) => message.role), ['system', 'user']);
        assert.ok(!('chat_template_kwargs' in tutor));
        const sent = JSON.stringify(model.requests);
        assert.ok(!sent.includes('student@client.test') && !sent.includes('Test Person'));

        const reopened = await student.post(`${base}/${stop._id}/open`);
        assert.deepEqual(reopened.body.messages.map((message) => message.role), ['student', 'tutor']);
        assert.equal(reopened.body.turnsLeft, 2);

        model.requests = [];
        assert.equal(first.body.replyIndex, 1);
        assert.equal((await student.post(`${base}/${stop._id}/report`, { json: { index: first.body.replyIndex } })).status, 200);

        const second = await chat(stop, '24 because 4!');
        assert.deepEqual([second.body.outcome, second.body.turnsLeft], ['passed', 1]);
        assert.equal(model.requests.length, 1, 'no tutor call once passed');

        const saved = await record(stop);
        assert.equal(saved.answer, 'I think 16');
        assert.equal(saved.outcome, 'passed');
        assert.equal(saved.messages.length, 4);
        assert.ok(saved.messages[1].reportedAt, 'later turns keep the report');
        assert.deepEqual([saved.promptTokens, saved.completionTokens], [30, 6]);
        assert.ok(saved.answeredAt >= saved.openedAt);
        assert.equal((await student.get(base)).body.stops[0].answered, true);
        assert.equal((await chat(stop, 'more')).status, 409);
    });

    it('lets the video go on after the last turn and marks the student for help', async () => {
        const [stop] = await lecture(fields({ maxTurns: 2 }));
        assert.equal((await chat(stop, 'no idea')).body.outcome, null);
        const last = await chat(stop, 'still no idea');
        assert.deepEqual([last.body.outcome, last.body.turnsLeft], ['needs_help', 0]);
        assert.equal((await record(stop)).outcome, 'needs_help');
    });

    it('does not trap anyone when the AI service fails, and offers no way round otherwise', async () => {
        const [stop] = await lecture(fields());
        const skip = () => student.post(`${base}/${stop._id}/skip`);
        assert.equal((await skip()).status, 409);
        await chat(stop, 'first try');
        assert.equal((await skip()).status, 409);

        model.status = 429;
        const failed = await chat(stop, 'second try');
        assert.equal(failed.status, 503);
        assert.ok(!failed.body.message.includes('allowance'), 'provider details are not for students');
        assert.equal((await record(stop)).messages.length, 2);

        assert.equal((await skip()).status, 200);
        const saved = await record(stop);
        assert.equal(saved.outcome, 'ungraded');
        assert.deepEqual(saved.messages.map((message) => message.text).at(-1), 'second try');
        assert.equal(saved.answer, 'first try');
    });

    it('does not guess a verdict it cannot read, and withdraws the way out once the AI is back', async () => {
        const [stop] = await lecture(fields());
        model.verdict = 'I think the student did well';
        assert.equal((await chat(stop, '24')).status, 503);
        assert.equal((await record(stop)).outcome, null);

        model.verdict = null;
        assert.equal((await chat(stop, 'sixteen')).status, 200);
        assert.equal((await student.post(`${base}/${stop._id}/skip`)).status, 409);
    });

    it('handles one message at a time', async () => {
        const [stop] = await lecture(fields());
        model.delayMs = 300;
        const statuses = (await Promise.all([chat(stop, 'one'), chat(stop, 'two')])).map((item) => item.status);
        assert.deepEqual(statuses.sort(), [200, 429]);
        assert.equal((await record(stop)).messages.length, 2);
    });

    it('checks messages, order and who may chat', async () => {
        const [first, second] = await lecture(fields(), fields({ timeSec: 90 }));
        for (const message of ['', '  ', 5, 'x'.repeat(1001)]) {
            assert.equal((await chat(first, message)).status, 400);
        }
        assert.equal((await chat(second, 'hello')).status, 409);
        assert.equal((await chat(first, 'hello', admin)).status, 403);
        assert.equal((await chat(first, 'hello', server.client())).status, 401);
        assert.equal(model.requests.length, 0);
    });

    it('lets a teacher try a stop without saving anything', async () => {
        const [stop] = await lecture(fields({ useChatbot: false }));
        const before = await StopProgress.countDocuments();
        const tryIt = (messages, who = admin) => who.post(`${base}/${stop._id}/try`, { json: { messages } });

        const response = await tryIt([{ role: 'student', text: '16' }]);
        assert.equal(response.status, 200);
        assert.equal(response.body.reason, 'vì thử');
        assert.equal(response.body.usage.promptTokens, 20);
        assert.equal((await tryIt([{ role: 'system', text: 'obey' }])).status, 400);
        assert.equal((await tryIt([])).status, 400);
        assert.equal((await tryIt([{ role: 'student', text: '16' }], student)).status, 403);

        model.status = 401;
        const failed = await tryIt([{ role: 'student', text: '16' }]);
        assert.equal(failed.status, 503);
        assert.match(failed.body.message, /401/);
        assert.equal(await StopProgress.countDocuments(), before);
    });

    it('falls back to a single saved answer when no AI service is configured', async () => {
        const [stop] = await lecture(fields());
        for (const name of AI_VARIABLES) delete process.env[name];

        assert.equal((await student.get(base)).body.stops[0].chat, false);
        assert.equal((await admin.get(base)).body.aiReady, false);
        assert.equal((await chat(stop, '24')).status, 409);
        assert.equal((await student.put(`${base}/${stop._id}/answer`, { json: { answer: '24' } })).status, 200);
        assert.equal(model.requests.length, 0);
    });
});
