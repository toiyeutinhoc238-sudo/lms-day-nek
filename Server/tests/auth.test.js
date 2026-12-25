import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, describe, it } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import mongoose from 'mongoose';

import { fakes, formWithFile, PASSWORD, startTestServer } from './helpers.js';

const api = '/api/v1/user';
let server;

before(async () => {
    server = await startTestServer();
});
after(async () => {
    await server.stop();
});

describe('registration and login', () => {
    it('creates an account and never returns secrets', async () => {
        const browser = await server.signUp('first@client.test');
        const me = await browser.get(`${api}/me`);

        assert.equal(me.status, 200);
        assert.equal(me.body.user.email, 'first@client.test');
        for (const key of ['password', 'forgotPasswordToken', 'forgotPasswordExpiry', 'passwordChangedAt']) {
            assert.ok(!(key in me.body.user), `${key} must not be exposed`);
        }
    });

    it('reports what is actually wrong', async () => {
        const browser = server.client();
        const missing = await browser.post(`${api}/register`, { json: {} });
        assert.equal(missing.status, 400);
        assert.equal(missing.body.message, 'Vui lòng nhập họ tên');
        assert.ok(!('stack' in missing.body));

        const weak = await browser.post(`${api}/register`, {
            json: { fullName: 'Weak Person', email: 'weak@client.test', password: 'password' },
        });
        assert.equal(weak.status, 400);
        assert.match(weak.body.message, /8–64 ký tự/);

        const duplicate = await browser.post(`${api}/register`, {
            json: { fullName: 'Test Person', email: 'FIRST@client.test', password: PASSWORD },
        });
        assert.equal(duplicate.status, 409);
    });

    it('rejects query operators in place of credentials', async () => {
        const response = await server.client().post(`${api}/login`, {
            json: { email: { $ne: null }, password: PASSWORD },
        });
        assert.equal(response.status, 400);
        assert.equal(response.setCookie, undefined);
    });

    it('logs in regardless of email case and logs out with a matching cookie', async () => {
        const browser = server.client();
        const login = await browser.post(`${api}/login`, {
            json: { email: ' First@Client.test ', password: PASSWORD },
        });
        assert.equal(login.status, 200);
        assert.match(login.setCookie, /HttpOnly/);

        const logout = await browser.post(`${api}/logout`);
        assert.match(logout.setCookie, /^token=;/);
        assert.equal((await browser.get(`${api}/me`)).status, 401);
    });

    it('answers 401 to a forged token and keeps running', async () => {
        const browser = server.client();
        browser.cookie = 'token=garbage';
        const response = await browser.get(`${api}/me`);

        assert.equal(response.status, 401);
        assert.equal((await server.client().get('/ping')).body, 'Pong');
    });

    it('gives uploads random names and removes the temporary file', async () => {
        const form = formWithFile(
            { fullName: 'Photo Person', email: 'photo@client.test', password: PASSWORD },
            'avatar', 'avatar.PNG', 'image/png'
        );
        const response = await server.client().post(`${api}/register`, { form });
        assert.equal(response.status, 201);

        const upload = fakes.uploads.at(-1);
        assert.ok(upload.existed);
        assert.doesNotMatch(upload.filePath, /avatar\.png$/i);
        assert.equal(response.body.user.avatar.public_id, upload.public_id);
        await sleep(100);
        assert.ok(!existsSync(upload.filePath), 'temporary file should be deleted');
    });

    it('uses a local default picture, also for accounts that stored the old shared one', async () => {
        const browser = server.client();
        const email = 'plain@client.test';
        const signUp = await browser.post(`${api}/register`, {
            json: { fullName: 'Plain Person', email, password: PASSWORD },
        });
        assert.equal(signUp.body.user.avatar.secure_url, '/default-avatar.svg');

        const users = mongoose.connection.collection('users');
        const shared = 'https://res.cloudinary.com/someone-else/image/upload/avatar.jpg';
        await users.updateOne({ email }, { $set: { avatar: { public_id: email, secure_url: shared } } });
        const legacy = await browser.get(`${api}/me`);
        assert.equal(legacy.body.user.avatar.secure_url, '/default-avatar.svg');

        const own = 'https://res.cloudinary.com/mine/image/upload/me.jpg';
        await users.updateOne({ email }, { $set: { avatar: { public_id: 'lms/me', secure_url: own } } });
        const uploaded = await browser.get(`${api}/me`);
        assert.equal(uploaded.body.user.avatar.secure_url, own);
    });

    it('refuses files that are not images', async () => {
        const form = formWithFile(
            { fullName: 'Script Person', email: 'script@client.test', password: PASSWORD },
            'avatar', 'payload.svg', 'image/svg+xml'
        );
        const response = await server.client().post(`${api}/register`, { form });
        assert.equal(response.status, 400);
        assert.match(response.body.message, /không được hỗ trợ/);
    });

    it('replaces an avatar only after the new one is uploaded', async () => {
        const browser = server.client();
        await browser.post(`${api}/login`, { json: { email: 'photo@client.test', password: PASSWORD } });
        const previous = fakes.uploads.at(-1).public_id;

        const form = formWithFile({ fullName: 'Renamed Person' }, 'avatar', 'new.jpg', 'image/jpeg');
        const response = await browser.put(`${api}/update`, { form });

        assert.equal(response.status, 200);
        assert.equal(response.body.user.fullName, 'renamed person');
        assert.deepEqual(fakes.destroyed.at(-1), { publicId: previous, resourceType: 'image' });
    });
});

describe('passwords', () => {
    it('signs out other sessions after a password change', async () => {
        const laptop = await server.signUp('change@client.test');
        await sleep(2100); // token timestamps have one second precision

        const phone = server.client();
        await phone.post(`${api}/login`, { json: { email: 'change@client.test', password: PASSWORD } });
        const changed = await phone.post(`${api}/change-password`, {
            json: { oldPassword: PASSWORD, newPassword: 'N3w-password!' },
        });

        assert.equal(changed.status, 200);
        assert.equal((await phone.get(`${api}/me`)).status, 200);
        assert.equal((await laptop.get(`${api}/me`)).status, 401);
    });

    it('resets a password once, through the emailed link', async () => {
        await server.signUp('reset@client.test');
        const browser = server.client();

        const request = await browser.post(`${api}/reset`, { json: { email: 'reset@client.test' } });
        assert.equal(request.status, 200);
        const [, token] = fakes.mails.at(-1).html.match(/http:\/\/client\.test\/reset-password\/([a-f0-9]+)/);

        // A rejected password used to crash the whole server.
        const weak = await browser.post(`${api}/reset/${token}`, { json: { password: 'x' } });
        assert.equal(weak.status, 400);
        const empty = await browser.post(`${api}/reset/${token}`, { json: {} });
        assert.equal(empty.status, 400);

        const done = await browser.post(`${api}/reset/${token}`, { json: { password: 'Fresh-passw0rd' } });
        assert.equal(done.status, 200);
        const again = await browser.post(`${api}/reset/${token}`, { json: { password: 'Other-passw0rd' } });
        assert.equal(again.status, 400);

        const login = await browser.post(`${api}/login`, {
            json: { email: 'reset@client.test', password: 'Fresh-passw0rd' },
        });
        assert.equal(login.status, 200);
    });

    it('does not reveal whether an email is registered', async () => {
        const sent = fakes.mails.length;
        const unknown = await server.client().post(`${api}/reset`, { json: { email: 'nobody@client.test' } });
        const known = await server.client().post(`${api}/reset`, { json: { email: 'reset@client.test' } });

        assert.equal(unknown.status, known.status);
        assert.equal(unknown.body.message, known.body.message);
        assert.equal(fakes.mails.length, sent + 1);
    });
});

describe('google sign-in and role management', () => {
    it('exposes the public google client id', async () => {
        const res = await server.client().get(`${api}/auth-config`);
        assert.equal(res.status, 200);
        assert.equal(res.body.googleClientId, 'test-google-client-id');
    });

    it('signs in a new google user and blocks local password login', async () => {
        const browser = server.client();
        const res = await browser.post(`${api}/google`, {
            json: { credential: 'gid-1|google-student@client.test|An' },
        });
        assert.equal(res.status, 200);
        assert.equal(res.body.user.role, 'USER');
        assert.equal(res.body.user.authProvider, 'google');
        assert.equal((await browser.get(`${api}/me`)).status, 200);

        const localLogin = await server.client().post(`${api}/login`, {
            json: { email: 'google-student@client.test', password: PASSWORD },
        });
        assert.equal(localLogin.status, 400);
        assert.match(localLogin.body.message, /đăng nhập bằng Google/);

        const invalid = await server.client().post(`${api}/google`, {
            json: { credential: 'invalid-token' },
        });
        assert.equal(invalid.status, 401);
    });

    it('auto-promotes ADMIN_EMAILS and lets admins manage roles', async () => {
        const adminBrowser = server.client();
        const adminRes = await adminBrowser.post(`${api}/google`, {
            json: { credential: 'gid-admin|auto-admin@client.test|Owner Admin' },
        });
        assert.equal(adminRes.status, 200);
        assert.equal(adminRes.body.user.role, 'ADMIN');

        const studentBrowser = await server.signUp('member@client.test');
        assert.equal((await studentBrowser.get(`${api}/admin/users`)).status, 403);

        const list = await adminBrowser.get(`${api}/admin/users`);
        assert.equal(list.status, 200);
        assert.ok(list.body.users.some((u) => u.email === 'member@client.test'));

        const promoted = await adminBrowser.patch(`${api}/admin/users/${studentBrowser.userId}/role`, {
            json: { role: 'ADMIN' },
        });
        assert.equal(promoted.status, 200);
        assert.equal(promoted.body.user.role, 'ADMIN');

        // Cannot demote oneself
        const selfDemote = await adminBrowser.patch(`${api}/admin/users/${adminRes.body.user._id}/role`, {
            json: { role: 'USER' },
        });
        assert.equal(selfDemote.status, 400);
    });
});
