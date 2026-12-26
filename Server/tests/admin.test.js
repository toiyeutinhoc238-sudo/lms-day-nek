// What still has to work when the server cannot send email: the contact form and getting back into
// an account. Checked over real HTTP; no mail leaves this machine.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { fakes, PASSWORD, startTestServer } from './helpers.js';

const { default: User } = await import('../models/usermodel.js');

let server;
let admin;
let student;

before(async () => {
    server = await startTestServer();
    admin = await server.signUp('admin@client.test', { role: 'ADMIN' });
    student = await server.signUp('student@client.test');
});
after(async () => {
    await server.stop();
});

const withoutMail = async (work) => {
    const host = process.env.SMTP_HOST;
    delete process.env.SMTP_HOST;
    try {
        await work();
    } finally {
        process.env.SMTP_HOST = host;
    }
};

describe('contact messages', () => {
    const message = { name: 'Phụ huynh', email: 'parent@client.test', message: 'Xin chào\nthầy cô' };

    it('are kept for teachers even when no email can be sent', async () => {
        await withoutMail(async () => {
            const sent = fakes.mails.length;
            const response = await server.client().post('/api/v1/contact', { json: message });
            assert.equal(response.status, 200, response.body.message);
            assert.equal(fakes.mails.length, sent);
        });

        for (const who of [server.client(), student]) {
            assert.ok([401, 403].includes((await who.get('/api/v1/admin/messages')).status));
        }
        const list = await admin.get('/api/v1/admin/messages');
        assert.deepEqual(
            list.body.messages.map(({ name, email, message }) => ({ name, email, message })),
            [message]
        );

        const url = `/api/v1/admin/messages/${list.body.messages[0]._id}`;
        assert.equal((await student.delete(url)).status, 403);
        assert.equal((await admin.delete(url)).status, 200);
        assert.equal((await admin.delete(url)).status, 404);
    });
});

describe('getting back into an account', () => {
    const forgot = (email) => server.client().post('/api/v1/user/reset', { json: { email } });

    it('says plainly that email is not available, without saying who has an account', async () => {
        await withoutMail(async () => {
            const known = await forgot('student@client.test');
            const unknown = await forgot('nobody@client.test');
            assert.equal(known.status, 503);
            assert.deepEqual([unknown.status, unknown.body.message], [known.status, known.body.message]);
            assert.match(known.body.message, /thầy cô/);
        });
    });

    it('lets a teacher hand a student a link that works once', async () => {
        const link = (id, who = admin) => who.post(`/api/v1/user/admin/users/${id}/reset-link`);
        assert.equal((await link(student.userId, server.client())).status, 401);
        assert.equal((await link(student.userId, student)).status, 403);
        assert.equal((await link(admin.userId)).status, 403, 'not for another teacher');
        assert.equal((await link('000000000000000000000000')).status, 404);
        await User.create({ fullName: 'Google Person', email: 'g@client.test', authProvider: 'google', googleId: 'g-1' });
        const google = await User.findOne({ email: 'g@client.test' });
        assert.equal((await link(google.id)).status, 400);

        const made = await link(student.userId);
        assert.equal(made.status, 200);
        const [, token] = made.body.url.match(/^http:\/\/client\.test\/reset-password\/([a-f0-9]+)$/);

        const reset = (password) => server.client().post(`/api/v1/user/reset/${token}`, { json: { password } });
        assert.equal((await reset('Fresh-passw0rd')).status, 200);
        assert.equal((await reset('Other-passw0rd')).status, 400);
        const login = await server.client().post('/api/v1/user/login', {
            json: { email: 'student@client.test', password: 'Fresh-passw0rd' },
        });
        assert.equal(login.status, 200);
        assert.notEqual(PASSWORD, 'Fresh-passw0rd');
    });
});

describe('system status', () => {
    it('tells a teacher what the server can use, and nothing secret', async () => {
        // A new one: the reset above signed the first student out.
        const another = await server.signUp('another@client.test');
        assert.equal((await another.get('/api/v1/admin/status')).status, 403);
        const { body } = await admin.get('/api/v1/admin/status');
        assert.deepEqual(body.email, { configured: true, portMayBeBlocked: false });
        assert.equal(body.google.configured, true);
        assert.ok(!JSON.stringify(body).includes('smtp.test.invalid'));
    });
});
