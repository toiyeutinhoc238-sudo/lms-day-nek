// Shared test setup: a throwaway in-memory MongoDB and fake Cloudinary, SMTP and Razorpay.
// Nothing here talks to a real service.
import { existsSync } from 'fs';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';

Object.assign(process.env, {
    NODE_ENV: 'test',
    JWT_SECRET: 'test-only-secret',
    JWT_EXPIRY: '1h',
    FRONTEND_URL: 'http://client.test',
    CONTACT_US_EMAIL: 'admin@client.test',
    GOOGLE_CLIENT_ID: 'test-google-client-id',
    ADMIN_EMAILS: 'auto-admin@client.test',
    DISABLE_RATE_LIMIT: 'true',
    // Mail counts as set up; sending is faked below, and .invalid can never be reached anyway.
    SMTP_HOST: 'smtp.test.invalid',
});

const { createApp } = await import('../app.js');
const { default: googleAuth } = await import('../services/googleAuth.js');
const { default: media } = await import('../services/media.js');
const { default: mailer } = await import('../services/mailer.js');
const { default: User } = await import('../models/usermodel.js');

export const PASSWORD = 'Passw0rd!test';

export const fakes = {
    uploads: [],
    destroyed: [],
    mails: [],
    subscriptions: [],
    cancelled: [],
};

// For the test of the real file storage.
export const realMedia = { ...media };

let assetCounter = 0;
const fakeUpload = (kind) => async (filePath) => {
    assetCounter += 1;
    const public_id = `lms/${kind}-${assetCounter}`;
    fakes.uploads.push({ kind, filePath, existed: existsSync(filePath), public_id });
    return { public_id, secure_url: `https://cdn.test/${public_id}` };
};
media.uploadAvatar = fakeUpload('avatar');
media.uploadImage = fakeUpload('image');
media.uploadVideo = fakeUpload('video');
media.destroy = async (publicId, resourceType = 'image') => {
    if (publicId) fakes.destroyed.push({ publicId, resourceType });
};

mailer.send = async (mail) => {
    fakes.mails.push(mail);
};

googleAuth.verifyIdToken = async (credential) => {
    if (credential === 'invalid-token') {
        const { default: AppError } = await import('../utils/error.util.js');
        throw new AppError('Invalid or expired Google credential', 401);
    }
    const [googleId, email, fullName = 'Google User'] = credential.split('|');
    return {
        googleId,
        email,
        fullName,
        avatarUrl: 'https://lh3.googleusercontent.com/test-avatar',
    };
};

/** A tiny HTTP client that keeps the session cookie, like a browser would. */
function createClient(baseUrl) {
    let cookie = '';

    const request = async (method, path, { json, form, raw, headers = {} } = {}) => {
        const response = await fetch(baseUrl + path, {
            method,
            headers: {
                ...(cookie && { cookie }),
                ...(json !== undefined && { 'content-type': 'application/json' }),
                ...headers,
            },
            body: json !== undefined ? JSON.stringify(json) : (form ?? raw),
            signal: AbortSignal.timeout(10_000), // a request that never gets an answer is a failure
        });
        const [setCookie] = response.headers.getSetCookie();
        if (setCookie) cookie = setCookie.split(';')[0];

        const text = await response.text();
        let body = text;
        try {
            body = JSON.parse(text);
        } catch {
            // not JSON
        }
        return { status: response.status, body, headers: response.headers, setCookie };
    };

    return {
        get: (path, options) => request('GET', path, options),
        post: (path, options) => request('POST', path, options),
        put: (path, options) => request('PUT', path, options),
        patch: (path, options) => request('PATCH', path, options),
        delete: (path, options) => request('DELETE', path, options),
        get cookie() {
            return cookie;
        },
        set cookie(value) {
            cookie = value;
        },
    };
}

export function formWithFile(fields, field, filename, type) {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    if (field) form.append(field, new Blob([new Uint8Array([1, 2, 3, 4])], { type }), filename);
    return form;
}

export async function startTestServer() {
    const mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('lms-test'));
    await Promise.all(Object.values(mongoose.models).map((model) => model.init())); // build indexes

    const server = createApp().listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const client = () => createClient(baseUrl);

    /** Registers an account and returns a signed-in client. */
    const signUp = async (email, { role } = {}) => {
        const browser = client();
        const response = await browser.post('/api/v1/user/register', {
            json: { fullName: 'Test Person', email, password: PASSWORD },
        });
        if (response.status !== 201) throw new Error(`sign up failed: ${JSON.stringify(response.body)}`);
        if (role) await User.updateOne({ email }, { role });
        browser.userId = response.body.user._id;
        return browser;
    };

    const stop = async () => {
        server.closeAllConnections();
        server.close();
        await mongoose.disconnect();
        await mongo.stop();
    };

    return { client, signUp, stop, baseUrl };
}
