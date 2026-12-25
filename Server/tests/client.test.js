import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

import express from 'express';

import './helpers.js'; // sets the environment the app needs

const { serveClient } = await import('../app.js');

let distDir;
let server;

const get = (url) => fetch(`http://127.0.0.1:${server.address().port}${url}`);

before(async () => {
    distDir = await mkdtemp(path.join(tmpdir(), 'lms-dist-'));
    await mkdir(path.join(distDir, 'assets'));
    await writeFile(path.join(distDir, 'index.html'), '<!doctype html><title>app</title>');
    await writeFile(path.join(distDir, 'favicon.svg'), '<svg/>');
    await writeFile(path.join(distDir, 'assets', 'index-abc123.js'), 'export {};');

    const app = express();
    serveClient(app, distDir);
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
});
after(async () => {
    server.closeAllConnections();
    server.close();
    await rm(distDir, { recursive: true, force: true });
});

describe('built client', () => {
    it('makes browsers check the page again on every visit', async () => {
        for (const url of ['/', '/index.html', '/courses']) {
            const response = await get(url);
            assert.equal(response.status, 200, url);
            assert.equal(response.headers.get('cache-control'), 'no-cache', url);
        }
    });

    it('lets browsers keep hashed assets and, for a day, other public files', async () => {
        const asset = await get('/assets/index-abc123.js');
        assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable');

        const icon = await get('/favicon.svg');
        assert.equal(icon.headers.get('cache-control'), 'public, max-age=86400');
    });

    it('does not answer a missing asset with the page', async () => {
        const response = await get('/assets/removed-by-a-deployment.js');
        assert.equal(response.status, 404);
    });
});
