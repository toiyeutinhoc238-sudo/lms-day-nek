import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { fakes, startTestServer } from './helpers.js';

let server;

before(async () => {
    server = await startTestServer();
});
after(async () => {
    await server.stop();
});

describe('cross-site requests', () => {
    it('refuses state changes from an unknown origin', async () => {
        const browser = await server.signUp('victim@client.test');
        const forged = await browser.post('/api/v1/user/logout', {
            headers: { origin: 'https://attacker.example', 'content-type': 'application/x-www-form-urlencoded' },
            raw: '',
        });
        assert.equal(forged.status, 403);
        assert.equal(forged.body.message, 'Nguồn gửi yêu cầu không được phép');
    });

    it('allows the configured client', async () => {
        const response = await server.client().post('/api/v1/user/logout', {
            headers: { origin: 'http://client.test' },
        });
        assert.equal(response.status, 200);
        assert.equal(response.headers.get('access-control-allow-origin'), 'http://client.test');
        assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
    });

    it('sends security headers', async () => {
        const response = await server.client().get('/ping');
        assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
        assert.equal(response.headers.get('x-powered-by'), null);
    });
});

describe('errors', () => {
    it('answers JSON for unknown routes and broken bodies', async () => {
        const unknown = await server.client().get('/nope');
        assert.equal(unknown.status, 404);
        assert.equal(unknown.body.success, false);

        const broken = await server.client().post('/api/v1/user/login', {
            raw: '{"email":',
            headers: { 'content-type': 'application/json' },
        });
        assert.equal(broken.status, 400);
    });
});

describe('contact form', () => {
    it('escapes visitor input', async () => {
        const response = await server.client().post('/api/v1/contact', {
            json: { name: '<a href="x">Eve</a>', email: 'eve@client.test', message: '<img src=x>\nhello' },
        });
        assert.equal(response.status, 200);

        const mail = fakes.mails.at(-1);
        assert.equal(mail.replyTo, 'eve@client.test');
        assert.doesNotMatch(mail.html, /<a href|<img/);
        assert.match(mail.html, /&lt;img src=x&gt;<br \/>hello/);
    });
});

// Last on purpose: it uses up the limit for this process.
describe('rate limiting', () => {
    it('stops password guessing', async () => {
        delete process.env.DISABLE_RATE_LIMIT;
        const statuses = [];
        for (let attempt = 0; attempt < 22; attempt += 1) {
            const response = await server.client().post('/api/v1/user/login', {
                json: { email: 'victim@client.test', password: `guess-${attempt}` },
            });
            statuses.push(response.status);
        }
        assert.equal(statuses[0], 400);
        assert.equal(statuses.at(-1), 429);
    });
});
